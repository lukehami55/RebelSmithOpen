import test from 'node:test';
import assert from 'node:assert/strict';
import {planRails,profile,stretches} from './plan.js';
import {generateRails} from './index.js';
import {buildNetwork} from '../roads/network.js';
import {areaOf} from '../ground/clip.js';

const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const rail=(id,points,extra={})=>({id,points,kind:'standard_gauge',bridge:false,level:0,box:box(points),...extra});
const street={id:'s',points:[[100,-200],[100,400]],cls:'secondary',service:'',link:false,oneway:0,bridge:false,level:0,name:'Main',box:[100,-200,100,400]};
const tile=(tx,rails,far=()=>50)=>({bounds:[tx*256,0,tx*256+256,256],padded:[tx*256-64,-64,tx*256+320,320],far,rawHeight:far,vectors:{rails},surfaceAt:x=>Math.abs(x-100)<6?'road':'ballast',height:()=>50});
const lattice={bounds:[-64,-64],side:193,step:2};

test('a level crossing is found once per street, whatever the number of tracks',()=>{
  const t=tile(0,[rail('a',[[-300,100],[600,100]]),rail('b',[[-300,104.3],[600,104.3]])]),plan=planRails(t,buildNetwork([street]));
  assert.equal(plan.crossings.length,1);
  assert.equal(plan.crossings[0].at.length,2);
  // Two beds side by side make one wide bed.
  assert.ok(areaOf(plan.region)>384*9 && areaOf(plan.region)<900*12);
});

test('the grade is even over rough ground and level across a bridge',()=>{
  const far=x=>50+Math.sin(x)*.5-(x>140 && x<170?6:0),line=[[-300,100],[135,100]],over=[[135,100],[175,100]],rest=[[175,100],[600,100]];
  const t=tile(0,[rail('a',line),rail('b',over,{bridge:true}),rail('c',rest)],far),{tracks:[track]}=planRails(t,buildNetwork([]));
  for (let i=1;i<track.list.length;i++) {
    const a=track.list[i-1],b=track.list[i];
    assert.ok(Math.abs(b.y-a.y)/(b.s-a.s)<.035,`${a.x}: ${(b.y-a.y)/(b.s-a.s)}`);
  }
  assert.ok(track.list.filter(p=>p.x>145 && p.x<165).every(p=>p.bridge && p.y>48.5));
});

test('neighbouring tiles lay the same track',()=>{
  const far=(x,z)=>50+Math.sin(x/9)+z*.01,lines=[rail('a',[[-500,40],[-120,60],[130,120],[420,130],[900,90]])];
  const [a,b]=[0,1].map(k=>planRails(tile(k,lines,far),buildNetwork([])).tracks[0].list);
  let shared=0;
  for (const p of a) for (const q of b) if (Math.hypot(p.x-q.x,p.z-q.z)<.02 && p.x>200 && p.x<312) {shared++;assert.ok(Math.abs(p.y-q.y)<.004,`${p.y} ${q.y}`);}
  assert.ok(shared>25,`${shared}`);
});

test('the ground is cut to the bed, and streets rise flush with the rails',()=>{
  const t=tile(0,[rail('a',[[-300,100],[600,100]])],(x,z)=>50+(z-100)*.1),plan=planRails(t,buildNetwork([street])),out=new Float32Array(193*193);
  for (let j=0;j<193;j++) for (let i=0;i<193;i++) out[j*193+i]=50+(-64+j*2-100)*.1;
  plan.grade(out,lattice);
  const at=(x,z)=>out[Math.round((z+64)/2)*193+Math.round((x+64)/2)],y=plan.tracks[0].list[60].y;
  assert.ok(Math.abs(at(200,102)-(y-.42))<.02);
  assert.ok(Math.abs(at(100,100)-(y+.155))<.03);
  assert.ok(Math.abs(at(200,112)-51.2)<1e-5);
});

test('ties and ballast stop at the street; panels and gates stand there instead',()=>{
  const t=tile(0,[rail('a',[[-300,100],[600,100]])]),plan=planRails(t,buildNetwork([street])),out=generateRails(t,plan,{base:()=>50});
  const ties=out.instances.find(p=>p.kind==='rail.ties'),gates=out.instances.find(p=>p.kind==='rail.gate');
  assert.ok(ties.count>80);
  for (let k=0;k<ties.count;k++) assert.ok(Math.abs(ties.data[k*12]-100)>6);
  assert.equal(gates.count,2);
  assert.ok(out.meshes.some(m=>m.material==='railPanel'));
  assert.equal(stretches([{a:1},{a:0},{a:1},{a:1}],p=>p.a).length,1);
  assert.equal(typeof profile,'function');
});
