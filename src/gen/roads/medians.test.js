import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {medianDecks,medianPavement,planMedians} from './medians.js';

const box=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
const road=(id,points,extra={})=>({id,points,cls:'motorway',service:'',link:false,oneway:1,bridge:false,level:0,surface:'',name:'',width:15,box:box(points),...extra});
// A freeway in three pieces each way, its carriageways 19 m apart, the middle piece on a bridge; a street passes beneath.
const freeway=(gap=19)=>[road('e1',[[-400,0],[-30,0]]),road('e2',[[-30,0],[34,0]],{bridge:true,level:1}),road('e3',[[34,0],[400,0]]),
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
      assert.ok(Math.abs(z+9.5)<.15,`middle at ${z}`);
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
test('a crossing at grade opens it',()=>{
  const roads=[...freeway().filter(r=>!r.bridge && r.id!=='s').map(r=>r.id==='e1'?road('e1',[[-400,0],[34,0]]):r.id==='w3'?road('w3',[[40,-19],[-400,-19]]):r),road('x',[[150,-60],[150,60]],{cls:'secondary',oneway:0,width:10})];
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
