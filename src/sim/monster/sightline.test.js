import test from 'node:test';
import assert from 'node:assert/strict';
import {bench} from './flyer/bench.js';
import {createRound} from './round.js';
import {FLIGHT} from './flyer/figure.js';
import {ENOUGH,costOf,lostFor,momentsOf} from './sightline.js';

/** A fall from {0,0,0} along +z, over open ground. */
function fall() {
  const b=bench({houses:false}),at={x:0,y:0,z:0};
  return {b,at,moments:momentsOf(b.giant.course(at,0),0,FLIGHT(null).lies(at,0))};
}
/** An eye at (x,y,z) and a wall [x,z0,z1,height] across x between it and the fall: is the way to a part over or past it? */
const past=(eye,[wx,z0,z1,high])=>([x,y,z])=>{const k=(wx-eye[0])/(x-eye[0]);if (!(k>0 && k<1)) return true;const h=eye[1]+(y-eye[1])*k,d=eye[2]+(z-eye[2])*k;return h>high || d<z0 || d>z1;};

test('in the open nothing of a fall is lost, and all of it is as long as the fall and the look at where it lies',()=>{
  const {moments}=fall();
  assert.equal(lostFor(moments,()=>true),0);
  const all=lostFor(moments,()=>false);assert.ok(all>6.5 && all<8,`${all}`);
});
test('a house that hides only where it comes to rest is found out before it leaps: from behind it seconds are lost, from further round none',()=>{
  const {moments}=fall(),wall=[50,10,90,30];
  const behind=lostFor(moments,past([100,25,40],wall)),beside=lostFor(moments,past([60,25,-70],[50,10,90,30])),over=lostFor(moments,past([100,120,40],wall));
  assert.ok(behind>3,`behind ${behind}`);assert.ok(beside<=ENOUGH,`beside ${beside}`);assert.ok(over<behind,`from above ${over}`);
  // The leap over its roof is seen: it is the end that is lost.
  assert.ok(behind<5.5,`behind ${behind}`);
});
test('what it comes down on hides it until that is gone, and no longer',()=>{
  const {moments}=fall(),falls=lostFor(moments,(p,down)=>!down?true:down>1),stands=lostFor(moments,(p,down)=>!down);
  assert.ok(falls>.5 && falls<1,`${falls}`);assert.ok(stands>3,`${stands}`);
});
test('seen again it is looked at as it stands, too: a deck that leaves only its head free hides it until it leaps',()=>{
  const {b,at}=fall(),lies=FLIGHT(null).lies(at,0),path=b.giant.course(at,0),{y}=path[0],over=p=>p[1]>y+6 || p[2]>12;
  assert.ok(lostFor(momentsOf(path,0,lies),over)<1);assert.ok(lostFor(momentsOf(path,0,lies,{stands:1.2}),over)>1);
  assert.equal(lostFor(momentsOf(path,0,lies,{stands:1.2}),p=>p[1]>y-3 || p[2]>12),0);
});
test('a rough look at a fall finds the same as a close one, with half the questions',()=>{
  const {b,at}=fall(),lies=FLIGHT(null).lies(at,0),path=b.giant.course(at,0);
  for (const [eye,wall] of [[[100,25,40],[50,10,90,30]],[[60,25,-70],[50,10,90,30]],[[100,30,0],[50,-60,90,60]]]) {
    const asks=[0,0],[fine,rough]=[false,true].map((r,i)=>lostFor(momentsOf(path,0,lies,{rough:r}),p=>{asks[i]++;return past(eye,wall)(p);}));
    assert.ok(Math.abs(fine-rough)<=.75,`${fine} and ${rough}`);assert.ok(asks[1]<asks[0]*.7,`${asks}`);
  }
});
test('a moment behind a corner costs a place nothing, and the longer the more',()=>{
  assert.equal(costOf(ENOUGH),0);assert.ok(costOf(1)>.1);assert.ok(costOf(3.6)>costOf(1.5));assert.ok(costOf(60)<=.9);
});
test('the way it is asked about is the way it falls',()=>{
  const {b}=fall(),r=createRound({length:b.length,minutes:3,random:b.random,emit() {}});
  b.giant.begin(b.way,r);r.start();r.state='reel';b.giant.reel();b.run(6,()=>{});
  const yaw=1.1,path=b.giant.course({...b.giant.at,...b.giant.foot},yaw),lift=path[0].y-b.giant.foot.y;let was=0;
  b.giant.topple(yaw);
  for (const p of path.slice(1)) {
    b.run(p.t-was,()=>{});was=p.t;const {x,y,z}=b.giant.at,off=Math.hypot(x-p.x,y+lift-p.y,z-p.z);
    assert.ok(off<4,`${off.toFixed(1)} m beside it after ${p.t.toFixed(1)} s`);
  }
  assert.ok(path.some(p=>p.y-path[0].y>25),'it leaps');
});
