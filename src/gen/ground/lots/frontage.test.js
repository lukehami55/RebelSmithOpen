import test from 'node:test';
import assert from 'node:assert/strict';
import {shopFrontages} from './frontage.js';
import {StallSet,corners,collide} from './stalls.js';
import {planAccessible,travelSpace,launchApproaches} from './plan.js';
import {bankCaps} from './bank-caps.js';
import {backFittedRows} from './backing.js';
import {rectRegion,areaOf} from '../clip.js';
import {extent} from '../../../data/geography.js';
import {parkRigs} from './trucks.js';
import {boatTrailer} from './trailer.js';
import {merge} from '../../../render/props-shapes.js';
import {planService,dressLane,dressForecourt} from './service.js';
import {pointAt} from '../../../core/line.js';
import {rectangle,reserved} from './storefront.js';

function scene(angle=0) {
  const c=Math.cos(angle),s=Math.sin(angle),at=(u,v)=>[u*c-v*s,u*s+v*c];
  const door={x:0,z:0,dirX:-s,dirZ:c};
  const ring=[at(-15,0),at(15,0),at(15,-12),at(-15,-12)];
  const b={id:'a',reg:{ring},f:{area:360},kind:'pad'};
  const roads=[14,32].map(v=>{
    const points=[at(-26,v),at(27,v)];
    return {cls:'service',points,box:extent(points)};
  });
  const tile={vectors:{roads},buildingPlan:{buildings:[b],frontage:[{id:'a',kind:'pad',door}]}};
  const photo=(x,z)=>{
    const u=x*c+z*s,v=-x*s+z*c;
    const stripe=Math.abs(u)<20 && Math.abs(u-Math.round(u/2.8)*2.8)<.21 &&
      (v>4.4 && v<10 || v>17.6 && v<28.4);
    return {L:stripe?168:120,ndvi:-.14};
  };
  return {tile,photo,door,at};
}
const service={forecourts:[]};
test('a parallel shoulder must clear both sides of a split service entrance',()=>{
  const edge=points=>({cls:'service',points,box:extent(points),half:5.5});
  const roads=[edge([[0,-45],[0,0]]),edge([[0,0],[2,10],[12,20]])];
  roads[0].a={edges:[{edge:{cls:'secondary'}}]};
  const blocked=travelSpace(roads,[-50,-50,50,50]);
  const bay={x:3.7,z:-14,kind:'parallel',fx:0,fz:1,ux:1,uz:0,pitch:2.3,depth:6};
  assert.ok(blocked(bay));
  assert.ok(blocked({...bay,x:6.7,z:5}));
  assert.ok(!blocked({...bay,x:7}));
  const curb={...roads[0],half:3.5};
  assert.ok(!travelSpace([curb],[-50,-50,50,50])(bay));
  assert.ok(blocked({...bay,kind:'',x:4.5,fx:1,fz:0,ux:0,uz:1}));
  assert.ok(!travelSpace(roads.map(r=>({...r,bridge:true})),[-50,-50,50,50])(bay));
});
test('a ramp reserves the reversing path behind the dry slab, leaving the next bank intact',()=>{
  const area=launchApproaches([{ramp:{x:2,z:0,yaw:Math.PI/2,l:24,w:8}}]);
  assert.ok(reserved(rectangle(-32,5,.8,.6,5,2),area));
  assert.ok(!reserved(rectangle(-32,12,.8,.6,5,2),area));
  assert.ok(!reserved(rectangle(-48,0,.8,.6,5,2),area));
});
test('a terminating double bank gets one rounded cap and keeps a flush footway at the shoulder',()=>{
  const row=(z,fz,shoulder=false)=>({lot:'lot|grid',aisle:shoulder?'lot|shoulder':'lot',
    stalls:Array.from({length:5},(_,k)=>({x:k*3,z,fx:0,fz,ux:1,uz:0,pitch:3,depth:5.4}))});
  const rows=[row(2.7,-1),row(-2.7,1),row(16,1,true)];
  const plan={rows,stalls:rows.flatMap(r=>r.stalls),hatches:[],islands:[]};
  const lot={key:'lot',polys:[{box:[-20,-25,25,25],outer:[[-20,-25],[25,-25],[25,25],[-20,25]],holes:[]}]};
  const paths=[{points:[[15,13],[15,23]]}];
  const caps=bankCaps(plan,[lot],paths,x=>x>=0,()=>true);
  assert.equal(caps.length,1);
  assert.equal(plan.walks.length,1);
  assert.ok(caps[0].ring.length>8 && caps[0].depth>10);
  assert.ok(plan.stalls.every(p=>!collide(corners(p),caps[0].ring) && !collide(corners(p),plan.walks[0].ring)));
  assert.deepEqual(bankCaps(plan,[lot],paths,()=>true,()=>false),[]);
  for (const p of rows[1].stalls) p.x-=2.7;
  const [nose,elbow]=bankCaps(plan,[lot],paths,x=>x>=0,()=>true);
  assert.ok(elbow && elbow.x<nose.x && elbow.z<0);
  assert.ok(elbow.ring.some(p=>nose.ring.includes(p)));
  assert.ok(plan.stalls.every(p=>!collide(corners(p),elbow.ring)));
});
test('both approaches of a rotated pump clear the protective noses and posts',()=>{
  const island={x:0,z:0,width:1.25,length:5,angle:1.15};
  const cover={kind:'fuel',outer:[[-10,-10],[10,-10],[10,10],[-10,10]],islands:[island]};
  const [court]=planService({buildingPlan:{covers:[cover]}}).forecourts,noses=[];
  const posts=dressForecourt(court,()=>true,()=>'parking',q=>noses.push(q));
  assert.equal(court.approaches.length,2);
  assert.equal(noses.length,2);
  assert.equal(posts.length,2);
  for (const lane of court.approaches) {
    assert.ok(lane.long>=island.length+10);
    assert.ok(noses.every(q=>!collide(lane.ring,q.ring)));
  }
});
test('rotated service aisles share a painted spine, empty spaces and a connected door landing',()=>{
  for (const angle of [0,1.34,-2.1]) {
    const {tile,photo,door}=scene(angle);
    const {banks,aprons}=shopFrontages(tile,service,photo,()=>true);
    assert.equal(banks.length,2);
    const rows=banks.flatMap(q=>q.rows),stalls=rows.flatMap(q=>q.stalls);
    assert.ok(rows.every(q=>q.stalls.length>=12));
    assert.ok(stalls.every(p=>!collide(corners(p,.01),aprons[0].ring)));
    for (const [k,p] of rows[1].stalls.entries()) {
      const q=rows[2].stalls[k];
      assert.ok(Math.abs(Math.hypot(q.x-p.x,q.z-p.z)-p.depth)<1e-6);
    }
    planAccessible({rows,set:new StallSet(stalls)},[{x:door.dirX*8,z:door.dirZ*8,reach:38}]);
    const access=stalls.filter(p=>p.kind==='accessible');
    assert.equal(access.length,2);
    assert.ok(access.every(p=>p.frontage===door));
    const h=stalls.find(p=>p.kind==='hatch');
    assert.ok(Math.abs(h.x*door.dirX+h.z*door.dirZ-h.depth/2-aprons[0].long)<1e-6);
    const regions={lots:rectRegion([-45,-45,45,45]),walk:[]};
    backFittedRows(regions,{plan:{aprons,rows:[]}});
    assert.ok(areaOf(regions.walk)>50);
    assert.ok(Math.abs(areaOf(regions.walk)+areaOf(regions.lots)-8100)<.1);
  }
});
test('an interruption across the entrance or a bare forecourt invalidates inferred rows',()=>{
  const {tile,photo}=scene();
  assert.deepEqual(shopFrontages(tile,service,()=>({L:130,ndvi:0}),()=>true),{banks:[],aprons:[]});
  assert.equal(shopFrontages(tile,service,photo,x=>Math.abs(x)>1).banks.length,0);
  tile.vectors.roads.pop();
  assert.equal(shopFrontages(tile,service,photo,()=>true).banks.length,1);
});
test('queue follows the inbound arm, excludes street storage and fits full cars at every wait',()=>{
  const way=(points,cls='service')=>({points,box:extent(points),cls});
  const roads=[way([[-15,3],[45,3]]),way([[-34,-10],[-15,3]]),way([[-34,-40],[-34,12]],'primary')];
  const ring=[[0,-12],[30,-12],[30,0],[0,0]];
  const tile={buildingPlan:{buildings:[{id:1,reg:{ring}}],frontage:[{id:1,driveThrough:{x:7,z:0,dirX:0,dirZ:1}}]},
    vectors:{roads,nearBuildings:[]},padded:[-50,-50,50,50]};
  const [lane]=planService(tile).lanes;
  assert.equal(lane.entry,roads[1]);
  assert.ok(lane.window>38 && lane.order<lane.window && lane.total>lane.window+20);
  const boxes=lane.waiting.map(s=>{
    const q=pointAt(lane.points,s);
    return rectangle(q.x,q.z,q.dx,q.dz,5.1,2.1).ring;
  });
  assert.ok(boxes.length>=5);
  assert.ok(boxes.every((r,k)=>r.every(([x])=>x>-31) && !boxes.slice(k+1).some(q=>collide(q,r))));
  dressLane(lane,()=>true,()=>true);
  assert.ok(lane.bypass.length>=2);
  roads.push({...way([[-34,-10],[42,3]]),service:'parking_aisle'});
  const [withAisle]=planService({...tile}).lanes;
  assert.deepEqual(withAisle.bypass,roads.at(-1).points);
  roads[0]={...way(roads[0].points.toReversed()),oneway:true};
  assert.equal(planService({...tile}).lanes.length,0);
});
test('a single owner places each tow combination with the trailer axle grounded and coupler at the bumper',()=>{
  const stalls=Array.from({length:30},(_,k)=>({kind:'tow',x:k*4+1,z:8,depth:12.4,pitch:4,ux:1,uz:0,fx:.5,fz:Math.sqrt(.75),occupied:true}));
  const height=(x,z)=>.006*x+.004*z;
  const result=parkRigs(stalls,[0,0,120,16],height);
  const {data,instances:[trailer],colliders}=result;
  assert.ok(trailer.count>0 && trailer.count<30);
  assert.equal(trailer.count,colliders.length);
  assert.equal(trailer.count*12,data.length);
  const geom=merge(boatTrailer());
  geom.computeBoundingBox();
  assert.ok(Math.abs(geom.boundingBox.min.y)<.01);
  for (let k=0;k<data.length;k+=12) {
    const [ax,y,az,yaw]=trailer.data.slice(k,k+4);
    assert.ok(Math.abs(y-height(ax,az))<.001);
    assert.ok(Math.abs(data[k+3]-yaw)<.001);
    assert.ok(Math.abs(Math.hypot(ax-data[k],az-data[k+2])-geom.boundingBox.max.z-2.76)<.04);
    const p=stalls.find(p=>Math.abs(p.x-(data[k]-p.fx*3.08))<.01);
    assert.ok(colliders[k/12].ring.every(([x,z])=>Math.abs((x-p.x)*p.fz-(z-p.z)*p.fx)<p.pitch*p.fz/2));
  }
  const count=(a,b)=>parkRigs(stalls,[a,0,b,16],height).data.length;
  assert.equal(count(0,60)+count(60,120),data.length);
  assert.equal(parkRigs(stalls,[0,0,120,16],x=>x*.3).instances.length,0);
});
test('turning space at a cross aisle and separate side stripes are part of the same shop',()=>{
  const {tile,photo}=scene();
  const points=[[-27,-34],[-27,35]];
  for (const p of tile.buildingPlan.buildings[0].reg.ring) if (p[1]<0) p[1]=-16;
  tile.vectors.roads.push({cls:'service',points,box:extent(points)});
  const read=(x,z)=>x<-18 && x>-24 && z<=-4 && Math.abs((z+4)/2.8-Math.round((z+4)/2.8))<.08?
    {L:170,ndvi:-.14}:photo(x,z);
  const {banks,aprons}=shopFrontages(tile,service,read,()=>true);
  const pair=banks.find(b=>b.turns),side=banks.find(b=>b.key.endsWith('|return1'));
  assert.equal(pair.turns.length,1);
  assert.ok(reserved(rectangle(-24,22,1,0,5,2),pair.turns));
  assert.ok(side.rows[0].stalls.length>=4);
  assert.ok(aprons.length>=3);
  assert.ok(!shopFrontages(tile,service,photo,()=>true).banks.some(q=>q.key.endsWith('|return1')));
});
