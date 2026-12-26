import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createLaneIndex} from './lanes.js';
import {heal} from './heal.js';
import {drive,indexCars,chooseNext,mustWait,gently} from './driver.js';
import {planTurn} from './turnround.js';
import {createTraffic} from '../traffic.js';
import {SPECS} from '../vehicles/specs.js';
import {rng} from '../../core/rng.js';

const line=(a,b,n=12)=>Array.from({length:n+1},(_,k)=>[a[0]+(b[0]-a[0])*k/n,0,a[1]+(b[1]-a[1])*k/n]);
const spec={front:2.4,rear:-2.4};
let uid=0;
const car=(lane,s,v,more={})=>({id:++uid,lane,prev:null,next:null,s,v,a:0,len:4.8,spec,style:1,stopped:0,wait:0,think:99,turn:0,latT:0,latTime:1,latFrom:0,mode:'drive',...more});

test('the turn in the road stays between the kerbs, ends in the other lane and is given up where there is no room',()=>{
  for (const type of ['hatch','sedann','cuvl','suv']) {
    const s=SPECS[type],near=-1.95,far=5.35,path=planTurn(s,{across:3.4,near,far});
    assert.ok(path,`${type} turns in a street of two lanes`);
    const end=path.at(-1);
    assert.ok(Math.abs(end.u-3.4)<.45 && end.t>Math.PI-.1);
    for (let k=1;k<path.length;k++) {
      const p=path[k-1],q=path[k];
      assert.ok(Math.hypot(q.a-p.a,q.u-p.u)<.42,'no jumps');
      // The end that leads never goes further over a kerb than it stood.
      const e=q.gear>0?s.front:s.end,u=q.u+Math.sin(q.t)*e;
      assert.ok(u<far+1.05 && u>near-1.05,`${type} ${u}`);
    }
  }
  assert.equal(planTurn(SPECS.pickupn,{across:3.4,near:-1.2,far:3.6}),null);
});

test('nobody drives into a turn whose street is not there while another way is open',()=>{
  const lanes=[{id:'a',points:line([0,0],[60,0]),speed:12,width:3.4,next:['s','r'],control:'none'},
    {id:'s',points:line([60,0],[70,0]),speed:12,width:3.4,next:['b'],junction:'j',turn:'s'},{id:'r',points:line([60,0],[66,6]),speed:6,width:3.4,next:['gone'],junction:'j',turn:'r'},
    {id:'b',points:line([70,0],[200,0]),speed:12,width:3.4,next:[]}],index=createLaneIndex();
  index.refresh({lanes});
  const R=rng(3),a=index.byId.get('a');
  for (let k=0;k<200;k++) assert.equal(chooseNext({lane:a},R).id,'s');
});

test('two crossings drawn a few metres apart mind each other, and a car past the place they cross holds nobody',()=>{
  // The left turn of one node runs over the straight of the next.
  const lanes=[{id:'a',points:line([-60,0],[0,0]),speed:12,width:3.4,next:['as'],control:'none'},{id:'as',points:line([0,0],[24,0]),speed:12,width:3.4,next:['a2'],junction:'one',turn:'s'},{id:'a2',points:line([24,0],[90,0]),speed:12,width:3.4,next:[]},
    {id:'b',points:line([12,-60],[12,-8]),speed:12,width:3.4,next:['bs'],control:'none'},{id:'bs',points:line([12,-8],[12,14]),speed:12,width:3.4,next:['b2'],junction:'two',turn:'s'},{id:'b2',points:line([12,14],[12,80]),speed:12,width:3.4,next:[]}],index=createLaneIndex();
  index.refresh({lanes});
  const L=id=>index.byId.get(id),me=car(L('a'),57,2,{next:L('as')}),found=index.conflicts(L('as'));
  assert.deepEqual(found.map(c=>[c.link.id,c.beyond]),[['bs',true]]);
  const on=car(L('bs'),6,3,{next:L('b2')});
  indexCars([me,on]);
  assert.ok(mustWait(me,L('as'),index,0),'waits for one in its way');
  on.s=on.len+found[0].till+.5;indexCars([me,on]);
  assert.ok(!mustWait(me,L('as'),index,0),'but not for one that is through');
});

test('a gap too small for comfort opens gently, one that closes is braked for in earnest',()=>{
  assert.equal(gently(-8,20,{gap:6,v:20,who:{a:0}}),-3);
  assert.ok(gently(-8.5,20,{gap:12,v:8,who:{a:0}})<-7);
  assert.ok(gently(-8.5,20,{gap:9,v:19,who:{a:-7}})<-7,'he brakes hard himself');
  assert.equal(gently(-2,20,{gap:6,v:20}),-2);
});

test('a lane that ends beside another closes with it like a zip: all get through, none touch',()=>{
  const lanes=[{id:'x:0/f0',points:line([0,0],[300,0],60),speed:13,width:3.4,next:['z'],control:'none'},{id:'y:0/f0',points:line([0,3.4],[150,3.4],30),speed:13,width:3.4,next:['g'],control:'none'},
    {id:'z',points:line([300,0],[3000,0],300),speed:13,width:3.4,next:[]}],index=createLaneIndex();
  index.refresh({lanes});
  const x=index.byId.get('x:0/f0'),y=index.byId.get('y:0/f0');
  // heal's bridge into the side of the lane that runs on.
  const g=Object.assign(index.prepare({id:'gap',points:line([150,3.4],[172,0],8),speed:13,width:3.4,next:[]}),{isLink:true,temp:true,turn:'s',nextLanes:[x],prevLanes:[y],cars:[],entry:172});
  y.nextLanes=[g];x.prevLanes.push(g);
  const cars=[];
  for (let k=0;k<5;k++) {cars.push(car(x,130-k*17,11,{next:index.byId.get('z')}),car(y,122-k*17,11,{next:g}));}
  for (let i=0;i<30*60;i++) {
    indexCars(cars);
    for (const c of cars) drive(c,1/30,index,i/30,()=>.5,null);
    const at=cars.map(c=>index.at(c.lane,Math.max(0,c.s-c.len/2),{}));
    for (let a=0;a<cars.length;a++) for (let b=a+1;b<cars.length;b++) assert.ok(Math.abs(at[a].x-at[b].x)>4.4 || Math.abs(at[a].z-at[b].z)>1.7,`${i}: ${cars[a].id} and ${cars[b].id} touch at ${at[a].x}`);
  }
  assert.ok(cars.every(c=>c.lane.id==='z'),`${cars.filter(c=>c.lane.id!=='z').length} left behind`);
});

test('a road shut in front of them: drivers wait a little, then turn round and go back, and others go round a van at the kerb',()=>{
  const camera=new THREE.PerspectiveCamera(60,1.7,.1,3000);
  camera.position.set(0,30,60);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const lanes=[{id:'e0',points:line([-1300,1.7],[-300,1.7],80),speed:12,width:3.4,cls:'residential',next:['e:0/f0']},{id:'e:0/f0',points:line([-300,1.7],[300,1.7],80),speed:12,width:3.4,cls:'residential',aadt:9000,next:['e1']},{id:'e1',points:line([300,1.7],[1300,1.7],80),speed:12,width:3.4,cls:'residential',next:[]},
    {id:'w0',points:line([1300,-1.7],[300,-1.7],80),speed:12,width:3.4,cls:'residential',next:['e:0/b0']},{id:'e:0/b0',points:line([300,-1.7],[-300,-1.7],80),speed:12,width:3.4,cls:'residential',aadt:9000,next:['w1']},{id:'w1',points:line([-300,-1.7],[-1300,-1.7],80),speed:12,width:3.4,cls:'residential',next:[]}];
  const world={network:{lanes,version:1},groundAt:()=>({y:0,surface:'road'}),colliders:()=>[],ready:()=>true,source:{tiles:new Map()}};
  const fleet={add:o=>({...o,lights:{},lamps:[0,0,0,0],wear:new Float32Array(4),door:0,steer:0,wheelAngle:0}),remove(){},hourly:()=>[],parkedNear(){}};
  const traffic=createTraffic({camera,world,fleet,events:{emit(){}},hour:()=>16,burner:{state:()=>({lit:0,after:0})}});
  let turned=0,passed=0,longest=0;
  const were=new Set(),by=new Set();
  for (let i=0;i<30*240;i++) {
    if (i===900) traffic.block(20,0,0,5,120);
    traffic.update(1/30,i/30,{});
    for (const [c] of traffic.turns.turns) if (!were.has(c)) {were.add(c);turned++;}
    for (const c of traffic.cars) {if (c.pass && c.past && !by.has(c)) {by.add(c);passed++;}if (i>900 && Math.hypot(c.x,c.z)<140) longest=Math.max(longest,c.stuck);}
  }
  assert.ok(turned>=2,`${turned} turned round`);
  assert.ok(passed>=1,`${passed} went by a van`);
  assert.ok(longest<120,`somebody stood ${longest} s`);
  traffic.dispose();
});

test('who turns left between two carriageways goes on across them, not left again and round in the box',()=>{
  const at=(id,a,b,more)=>({id,points:line(a,b,2),speed:12,width:3.4,next:[],control:'none',...more});
  const lanes=[at('from',[0,30],[0,6],{next:['turn']}),at('turn',[0,6],[8,0],{next:['mid/f0'],junction:'one',turn:'l'}),
    at('along',[-60,0],[-8,0],{next:['in']}),at('in',[-8,0],[8,0],{next:['mid/f0'],junction:'one',turn:'s'}),
    at('mid/f0',[8,0],[10,0],{next:['left'],right:'mid/f1'}),at('mid/f1',[8,3.4],[10,3.4],{next:['on'],left:'mid/f0'}),
    at('left',[10,0],[18,-8],{next:['up'],junction:'two',turn:'l'}),at('on',[10,3.4],[26,3.4],{next:['out'],junction:'two',turn:'s'}),
    at('up',[18,-8],[18,-90]),at('out',[26,3.4],[120,3.4])],index=createLaneIndex(),R=rng(5),net={lanes,version:1};
  index.refresh(net);heal(index);
  const L=id=>index.byId.get(id),mid=L('mid/f0'),over=mid.nextLanes.find(l=>l.turn==='s');
  assert.equal(over.nextLanes[0],L('out'));
  assert.ok(index.conflicts(over).some(c=>c.link===L('on') && c.merge),'minds the lane beside');
  for (let k=0;k<60;k++) {
    assert.equal(chooseNext({lane:mid,prev:L('turn')},R),over);
    assert.equal(chooseNext({lane:mid,prev:L('in')},R),L('left'),'the street\'s own left lane turns left');
  }
  // Found again after the lanes changed, once, and the same one.
  net.version++;index.refresh(net);assert.equal(mid.nextLanes.length,1);heal(index);
  assert.deepEqual(mid.nextLanes,[L('left'),over]);assert.equal(L('out').prevLanes.filter(l=>l===over).length,1);
});
