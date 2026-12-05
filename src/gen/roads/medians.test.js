import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {carriageLanes,medianDecks,medianPavement,planMedians} from './medians.js';

const box=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
const road=(id,points,extra={})=>({id,points,cls:'motorway',service:'',link:false,oneway:1,bridge:false,level:0,surface:'',name:'',width:15,box:box(points),...extra});
const all=(list,extra)=>list.map(r=>r.cls==='motorway'?{...r,...extra}:r);
// A freeway of three lanes a side in three pieces each way, its carriageways 15 m apart (a 4 m median between the lanes), the middle piece on a bridge; a street passes beneath.
const freeway=(gap=15,extra={})=>[road('e1',[[-400,0],[-30,0]]),road('e2',[[-30,0],[34,0]],{bridge:true,level:1}),road('e3',[[34,0],[400,0]]),
  road('w1',[[400,-gap],[40,-gap]]),road('w2',[[40,-gap],[-26,-gap]],{bridge:true,level:1}),road('w3',[[-26,-gap],[-400,-gap]]),
  road('s',[[0,-200],[0,200]],{cls:'secondary',oneway:0,width:10})];

test('one barrier runs the whole pair, over the bridge and its joints',()=>{
  const {runs}=planMedians(buildNetwork(freeway()));
  assert.equal(runs.length,2,'each carriageway builds its half');
  for (const r of runs) {
    assert.equal(r.kind,'barrier');
    assert.ok(r.length>740,`${r.length}`);
    for (const p of r.list) {
      const z=p.z-p.dx*p.o;
      assert.ok(Math.abs(z+7.5)<.15,`middle at ${z}`);
    }
    for (let i=1;i<r.list.length;i++) assert.ok(Math.hypot(r.list[i].x-r.list[i-1].x,r.list[i].z-r.list[i-1].z)<3.6);
  }
});
test('decks and pavement reach the middle from both sides',()=>{
  const m=planMedians(buildNetwork(freeway()));
  assert.equal(medianDecks(m).size,2);
  assert.ok(medianPavement(m).length>0);
});
test('a wide grass median carries nothing',()=>assert.equal(planMedians(buildNetwork(freeway(30))).runs.length,0));
// Two lanes a side 22 m apart: a 14.7 m grass median, under the 15 m of US practice.
const twoLane=(gap=22,extra={})=>all(freeway(gap),{width:11,...extra});
test('a median under 15 m between the travelled ways gets cable in its grass, ending at the bridges',()=>{
  const {runs}=planMedians(buildNetwork(twoLane()));
  assert.ok(runs.length>=2 && runs.every(r=>r.kind==='cable'),runs.map(r=>r.kind).join());
  for (const r of runs) for (const p of r.list) assert.ok(!p.over);
  assert.equal(medianPavement({runs}).length,0);
  assert.equal(planMedians(buildNetwork(twoLane(26))).runs.length,0);
});
test('the width comes from the counted lanes, not the pavement read',()=>{
  // The same lanes counted, the pavement read wider or narrower: the same decision.
  const a=planMedians(buildNetwork(twoLane(22,{facts:{tags:{lanes:'2'}}}))),b=planMedians(buildNetwork(twoLane(22,{width:16,facts:{tags:{lanes:'2'}}})));
  assert.deepEqual(a.runs.map(r=>r.kind),b.runs.map(r=>r.kind));
  assert.equal(carriageLanes({facts:{hpms:{lanes:6,ft:2,dirLanes:3}}}),3);
  assert.equal(carriageLanes({facts:{tags:{lanes:'4'}},lanes:[2,0]}),4);
});
test('a barrier the inventory or the map names is built whatever the width',()=>{
  const wide=twoLane(34,{facts:{hpms:{median:7}}});
  assert.ok(planMedians(buildNetwork(wide)).runs.some(r=>r.kind==='barrier'));
  const guards=[{kind:'guard_rail',points:[[-400,-17],[400,-17]],box:[-400,-17,400,-17]}];
  const {runs}=planMedians(buildNetwork(twoLane(34)),null,guards);
  assert.ok(runs.length && runs.every(r=>r.kind==='guard'));
});
test('a crossing at grade opens it',()=>{
  const roads=[...freeway().filter(r=>!r.bridge && r.id!=='s').map(r=>r.id==='e1'?road('e1',[[-400,0],[34,0]]):r.id==='w3'?road('w3',[[40,-15],[-400,-15]]):r),road('x',[[150,-60],[150,60]],{cls:'secondary',oneway:0,width:10})];
  const {runs}=planMedians(buildNetwork(roads));
  assert.equal(runs.length,4);
  for (const r of runs) for (const p of r.list) assert.ok(Math.abs(p.x-150)>5);
});
test('tiles plan the same middle',()=>{
  const a=planMedians(buildNetwork(freeway()),[-64,-64,320,320]),b=planMedians(buildNetwork(freeway()),[192,-64,576,320]);
  const at=(m,x)=>m.runs.map(r=>r.list.find(p=>p.dx>0 && Math.abs(p.x-x)<1.6)).filter(Boolean)[0];
  const p=at(a,250),q=at(b,250);
  assert.ok(p && q && Math.abs(p.x-q.x)<1e-6 && Math.abs(p.o-q.o)<1e-6);
});
