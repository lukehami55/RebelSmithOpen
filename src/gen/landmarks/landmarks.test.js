import test from 'node:test';
import {tankText,lettered,radiusAt,layTank} from './tank-name.js';
import assert from 'node:assert/strict';
import {uprightProfile} from '../../data/lidar/profile.js';
import {spansOf} from '../../data/landmarks.js';
import {planWaterTower,planUpright} from './plan.js';
import {buildLandmarks,planLandmarks,uprights} from './index.js';
import {discNear} from './read.js';
import {Sink} from '../buildings/mesh.js';
import {rng} from '../../core/rng.js';

/** Synthetic returns: [x,z,height]. */
function cloud(list) {
  const n=list.length,p={n,x:new Float32Array(n),z:new Float32Array(n),hag:new Float32Array(n),cls:new Uint8Array(n).fill(1)};
  list.forEach(([x,z,h],i)=>{p.x[i]=x;p.z[i]=z;p.hag[i]=h;});
  return p;
}
function tower({R,H,bow,legs=0,stem=0,wall=false},at=[0,0]) {
  const r=rng(7),out=[];
  for (let k=0;k<900;k++) {
    const a=r()*Math.PI*2,q=Math.sqrt(r())*R;
    out.push([at[0]+Math.cos(a)*q,at[1]+Math.sin(a)*q,H-bow+bow*Math.sqrt(1-(q/R)**2)]);
  }
  for (let k=0;k<legs*30;k++) {const a=(k%legs)/legs*Math.PI*2;out.push([at[0]+Math.cos(a)*R*.97,at[1]+Math.sin(a)*R*.97,r()*(H-bow)]);}
  if (stem) for (let k=0;k<90;k++) {const a=r()*Math.PI*2;out.push([at[0]+Math.cos(a)*stem,at[1]+Math.sin(a)*stem,r()*(H-bow)]);}
  if (wall) for (let k=0;k<900;k++) {const a=r()*Math.PI*2;out.push([at[0]+Math.cos(a)*R,at[1]+Math.sin(a)*R,r()*(H-bow)]);}
  return cloud(out);
}
const feature=o=>({id:'n1',kind:'water_tower',profile:'upright',type:1,point:[0,0],box:[0,0,0,0],name:'',color:'',tags:{},...o});
const typeOf=(points,at=[0,0])=>{const p=uprightProfile(points,at,30,0);return planWaterTower(feature(),{top:p.top,radius:p.radius,bow:p.bow,core:p.core,legs:p.legs,ring:p.ring,stem:p.stem,confidence:1});};

test('a profile finds height, width and axis even when the mapped point is off',()=>{
  const p=uprightProfile(tower({R:9,H:46,bow:8,legs:6},[2,-3]),[0,0],30,0);
  assert.ok(Math.abs(p.top-46)<.6);
  assert.ok(Math.abs(p.radius-9)<.6);
  assert.ok(Math.hypot(p.x-2,p.z+3)<.6);
  assert.ok(Math.abs(p.bow-8)<2);
});

test('legs, stems, columns and standpipes are told apart',()=>{
  assert.equal(typeOf(tower({R:9,H:46,bow:8,legs:6})).type,'legs');
  assert.equal(typeOf(tower({R:14,H:45,bow:9})).type,'column');
  assert.equal(typeOf(tower({R:8,H:40,bow:6,stem:1.6})).type,'pedestal');
  assert.equal(typeOf(tower({R:8,H:26,bow:1,wall:true})).type,'standpipe');
});

test('a name is lettered only where the map gives a place name',()=>{
  const o={top:40,radius:8,confidence:.5};
  assert.equal(planWaterTower(feature({name:'Cedar Rapids Water Tower'}),o).text,'CEDAR RAPIDS');
  assert.equal(planWaterTower(feature({name:'Water Tower #2'}),o).text,'');
  assert.equal(planWaterTower(feature(),o).text,'');
});

test('spans join neighbours along a line',()=>{
  const towers=[[0,0],[200,4],[400,-2]],lines=[{points:[[-50,0],[600,0]],voltage:230000,cables:3}];
  assert.deepEqual(spansOf(towers[1],towers,lines).spans.map(q=>q[0]).sort((a,b)=>a-b),[0,400]);
  assert.equal(spansOf(towers[0],towers,lines).spans.length,1);
  assert.equal(spansOf([0,90],[...towers,[0,90]],lines).spans.length,0);
});

test('every landmark kind builds finite, owned geometry once',()=>{
  const kinds=['water_tower','silo','storage_tank','chimney','cooling_tower','communication_tower','mobile_phone_tower','communication_mast','wind_turbine','flagpole','billboard','transmission_tower'];
  const landmarks=kinds.map((kind,i)=>feature({id:'k'+i,kind,point:[-100+i*18,10],box:[-100+i*18,10,-100+i*18,10],spans:kind==='transmission_tower'?[[240,10]]:undefined}));
  landmarks.push(feature({id:'again',point:[-99,10],box:[-99,10,-99,10]}));
  const tile={bounds:[-128,-128,128,128],vectors:{landmarks,buildings:[],nearBuildings:[]},height:()=>0,imagery:null,lidar:{towers:{},canopies:[{x:-100,z:10,height:38,radius:4},{x:0,z:90,height:12,radius:4}]},region:{warm:false}};
  const sink=new Sink(),structures=[],out=buildLandmarks(sink,tile,structures);
  assert.equal(out.length,kinds.length);
  assert.equal(new Set(structures.map(s=>s.id)).size,kinds.length);
  assert.equal(tile.lidar.canopies.length,1);
  const {meshes,instances,colliders}=sink.output();
  for (const m of meshes) {
    assert.ok(m.position.every(Number.isFinite),m.material);
    for (const p of m.parts) assert.ok(p.count%3===0 && p.start+p.count<=m.index.length);
  }
  assert.ok(colliders.every(c=>c.id && c.material));
  assert.ok(instances.some(p=>/^bldgWire/.test(p.kind)));
  assert.ok(planLandmarks(tile).size===kinds.length);
  assert.ok(uprights(landmarks).length>=9);
  for (const kind of kinds.slice(1)) assert.ok(planUpright(feature({kind,point:[0,0]}),{radius:null,top:null,confidence:0}).height>0,kind);
});

test('a pale disc is found away from the mapped point, and nothing is found on plain ground',()=>{
  const im={color:(x,z,c)=>{const v=Math.hypot(x-8,z+6)<9?225:70;c[0]=c[1]=c[2]=v;return c;},ndvi:()=>0};
  const d=discNear(im,0,0);
  assert.ok(d && Math.hypot(d.x-8,d.z+6)<3 && Math.abs(d.r-9)<2.5);
  assert.equal(discNear({color:(x,z,c)=>{c[0]=c[1]=c[2]=90;return c;},ndvi:()=>0},0,0),null);
});

test('a tank carries the town it serves, and nothing when nobody knows',()=>{
  assert.equal(tankText({operator:'City of West Branch',town:'Iowa City'}),'WEST BRANCH');
  assert.equal(tankText({name:'Water Tower',town:'Saint Cloud'}),'ST CLOUD');
  assert.equal(tankText({name:'Dublin Water Tower #2'}),'DUBLIN');
  assert.equal(tankText({operator:'Acme Utilities Inc',town:'Ames'}),'AMES');
  assert.equal(tankText({}),'');
});
test('letters stay on the side of the tank',()=>{
  const profile=[[1,0],[5,3],[6,5],[6,6],[5,8],[0,9]],[lo,hi]=lettered(profile);
  assert.ok(lo>2 && hi<9 && hi-lo>2);
  assert.ok(Math.abs(radiusAt(profile,5.5)-6)<1e-9);
  const long=layTank('BROOKLYN PARK',{room:13,tall:4});
  assert.equal(long.lines.length,2);
});
