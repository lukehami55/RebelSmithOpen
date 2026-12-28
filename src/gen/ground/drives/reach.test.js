import test from 'node:test';
import assert from 'node:assert/strict';
import {planDrives} from './plan.js';
import {drivewayStalls} from '../parking.js';
import {Outline} from './apron.js';
import {corridor,union} from '../clip.js';
import {project,samples} from '../../../core/line.js';

// A home on a street along z=100, its garage behind it; an alley along z=160 where `alley` says so. Nothing to read in a picture.
const ring=(x,z,w,d)=>({outer:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],box:[x,z,x+w,z+d],area:w*d,holes:[]});
const way=(id,z,service='')=>({id,cls:service?'service':'residential',service,points:[[-60,z],[316,z]],box:[-60,z,316,z],length:376,half:service?2:4,name:''});
function plan({alley=false,wide=14,face=1,x=120}={}) {
  const house={id:'home',kind:'house',...ring(x+3-wide/2,112,wide,9)},garage={id:'garage',kind:'garage',...ring(x,140,6,6)},edges=[way('street',100),...(alley?[way('alley',160,'alley')]:[])];
  const door={x:x+3,z:face>0?146:140,dirX:0,dirZ:face,width:2.74},f={id:'garage',kind:'garage',garage:door,garages:[door]};
  const t={bounds:[0,0,256,256],padded:[-64,-64,320,320],origin:null,imagery:null,vectors:{nearBuildings:[house,garage],buildings:[house,garage],roads:edges,water:[],streams:[],paths:[],pools:[],parking:[],land:[]},buildingPlan:{frontage:[f],byId:new Map([['garage',f]])}};
  return {door,house,...planDrives(t,edges,new Outline(union(...edges.map(e=>corridor(e.points,e.half)))))};
}
test('a garage no drive can be seen to gets a way to the alley its door looks at',()=>{
  const {drives,door}=plan({alley:true});
  assert.equal(drives.length,1);
  assert.equal(drives[0].edge.id,'alley');
  assert.ok(project(drives[0].points,door.x,door.z).distance<.5,'it begins at the door');
});
test('a garage behind the house is led round it to the street, never through it, and not at all where houses close the way',()=>{
  for (const x of [60,120,160]) {
    const {drives,house}=plan({face:-1,x});
    assert.equal(drives.length,1);
    for (const p of samples(drives[0].points,.5)) assert.ok(p.x<house.box[0]-1 || p.x>house.box[2]+1 || p.z>house.box[3]+1 || p.z<house.box[1]-1,`${p.x} ${p.z}`);
  }
  assert.equal(plan({face:-1,wide:60,x:100}).drives.length,0);
});
test('a car on a drive keeps its mirrors off walls and walks, moves over for them, or is not there',()=>{
  const drive=(id,x)=>({id,home:true,kind:'garage',x,z:0,house:3,points:[[x,0],[x,30]]});
  const count=clear=>{let n=0,moved=0;for (let k=0;k<400;k++) for (const s of drivewayStalls([drive(k,k*31.7)],(x,z)=>Math.abs(x-k*31.7)<1.8 && z>0,null,(x,z)=>clear(x-k*31.7,z))) {n++;moved+=Math.abs(s.x-k*31.7)>.01;for (const r of [-1.05,1.05]) for (const f of [-2.3,0,2.5]) assert.ok(clear(s.x-k*31.7+r,s.z+f));}return [n,moved];};
  const [free]=count(()=>true),[beside,moved]=count(x=>x<.93),[none]=count(x=>x<.2);
  assert.ok(free>150);assert.equal(beside,free,'a wall .93 m from the middle: moved over');assert.equal(moved,beside);assert.equal(none,0);
});
