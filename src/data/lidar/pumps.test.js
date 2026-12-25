import test from 'node:test';
import assert from 'node:assert/strict';
import {pumpRoofs} from './pumps.js';
import {foundPumpRoofs} from '../../gen/buildings/stations.js';

const BOX=[-60,-60,60,60];
/** Returns every half metre from what `top(x,z)` says stands there, 0 for ground. */
function survey(top) {
  const x=[],z=[],hag=[];
  for (let i=0;i<240;i++) for (let j=0;j<240;j++) {
    const u=-60+i*.5+((i*7+j*13)%10)*.03,v=-60+j*.5+((i*3+j*5)%10)*.03,h=top(u,v,i*31+j*17);
    x.push(u);z.push(v);hag.push(h);
  }
  return {n:x.length,x,z,hag};
}
const turned=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a)];
const asked=[{id:'s',x:18,z:4}],none=()=>-1;

test('finds a turned pump roof, its size and its direction',()=>{
  const a=.4,p=survey((x,z,k)=>{const [u,v]=turned(x-5,z+3,a);return Math.abs(u)<14 && Math.abs(v)<4.5?5.4+(k%5)*.03:0;});
  const [r,...rest]=pumpRoofs(p,none,asked,BOX,4);
  assert.equal(rest.length,0);
  assert.ok(Math.abs(r.long-28)<1.2 && Math.abs(r.short-9)<1.2,`${r.long} x ${r.short}`);
  assert.ok(Math.hypot(r.x-5,r.z+3)<.5);
  assert.ok(Math.abs(Math.abs(r.ux*Math.cos(a)+r.uz*Math.sin(a))-1)<.01);
});
test('a tree, a truck, a mapped shop and a hall are none',()=>{
  const in_=(x,z,w,d)=>Math.abs(x)<w/2 && Math.abs(z)<d/2;
  assert.deepEqual(pumpRoofs(survey((x,z,k)=>in_(x,z,14,14) && k%3?4+(k%37)*.1:0),none,asked,BOX,4),[]);
  assert.deepEqual(pumpRoofs(survey((x,z)=>in_(x,z,16,2.6)?4.1:0),none,asked,BOX,4),[]);
  assert.deepEqual(pumpRoofs(survey((x,z)=>in_(x,z,24,10)?5:0),(x,z)=>in_(x,z,24,10)?0:-1,asked,BOX,4),[]);
  assert.deepEqual(pumpRoofs(survey((x,z)=>in_(x,z,60,50)?6:0),none,asked,BOX,4),[]);
  assert.deepEqual(pumpRoofs(survey((x,z)=>in_(x,z,24,10)?5:0),none,[],BOX,4),[]);
});
test('a found roof joins the buildings once, in the tile of its middle, and needs a shop or the record itself',()=>{
  const box=(x,z,w,d,id)=>({id,kind:'retail',outer:[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],box:[x-w/2,z-d/2,x+w/2,z+d/2],area:w*d,holes:[]});
  const make=(bounds,shops,place=[18,4])=>({bounds,lidar:{roofs:{},pumps:[{id:'s',x:5,z:0,ux:1,uz:0,long:28,short:9,top:5.2,fill:1}]},
    vectors:{places:[{id:'s',x:place[0],z:place[1],category:'gas_station',confidence:.95,name:'Shell',brand:'Shell',kinds:[]}],buildings:[...shops],nearBuildings:[...shops]}});
  const shop=box(5,20,18,10,'shop'),t=make([0,-128,256,128],[shop]);
  foundPumpRoofs(t);foundPumpRoofs(t);
  assert.equal(t.vectors.buildings.length,2);assert.equal(t.vectors.nearBuildings.length,2);
  const next=make([-256,-128,0,128],[shop]);foundPumpRoofs(next);
  assert.equal(next.vectors.buildings.length,1);assert.equal(next.vectors.nearBuildings.length,2);
  const bare=make([0,-128,256,128],[],[40,4]);foundPumpRoofs(bare);assert.equal(bare.vectors.buildings.length,0);
  const direct=make([0,-128,256,128],[]);direct.vectors.places[0].x=8;foundPumpRoofs(direct);assert.equal(direct.vectors.buildings.length,1);
  // The outline of the shop is drawn a few metres short of its roof.
  const short=make([0,-128,256,128],[box(5,9.5,28,10,'wide')]);short.lidar.roofs.wide={ridge:5.3};foundPumpRoofs(short);assert.equal(short.vectors.buildings.length,1);
});
test('a pump roof mapped in one outline with its shop is taken out of it',()=>{
  // The shop 14 x 10 at 3.6 m, the roof over the pumps 16 x 10 at 5.2 m beside it.
  const at=(x,z)=>x>-14 && x<16 && Math.abs(z)<5?0:-1,all={id:'both',outer:[[-14,-5],[16,-5],[16,5],[-14,5]],holes:[],box:[-14,-5,16,5],area:300,kind:''};
  const [r,...rest]=pumpRoofs(survey((x,z)=>at(x,z)<0?0:x<0?3.6:5.2),at,[{id:'s',x:-5,z:1}],BOX,4,[all]);
  assert.equal(rest.length,0);assert.equal(r.within,'both');assert.ok(Math.abs(r.x-8)<.8 && Math.abs(r.long-16)<1.2,`${r.x} ${r.long}`);
  assert.deepEqual(pumpRoofs(survey((x,z)=>at(x,z)<0?0:4.8),at,[{id:'s',x:-5,z:1}],BOX,4,[all]),[],'a flat shop is no pump roof');
  const t={bounds:[-128,-128,128,128],lidar:{roofs:{},pumps:[r]},vectors:{places:[{id:'s',x:-5,z:1,category:'gas_station',confidence:.95,name:'Shell',brand:'Shell',kinds:[]}],buildings:[all],nearBuildings:[all]}};
  foundPumpRoofs(t);
  assert.equal(t.vectors.buildings.length,2);
  assert.ok(Math.abs(all.area-140)<16 && all.box[2]<1.2,`${all.area} ${all.box}`);
});
