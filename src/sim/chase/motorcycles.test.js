import test from 'node:test';
import assert from 'node:assert/strict';
import {createPursuit} from './pursuit.js';
import {LAID,slide} from './motorcycles.js';
import {routeFrom} from './route.js';

const straight=width=>({length:4000,at:s=>({x:0,z:s,dx:0,dz:1,width})});
const chance=seed=>()=>((seed=seed*16807%2147483647)/2147483647);
const bikesOf=game=>game.cars.filter(c=>c.variant==='motorcycle');

function until(game,found,limit=60) {
  for (let i=0;i<limit*60 && !game.result;i++) {
    game.update(1/60);
    const hit=found();
    if (hit) return hit;
  }
  return null;
}

test('motorcycle officers join every chase, swing from side to side and lean into it',()=>{
  const game=createPursuit({route:straight(11),random:chance(7)});
  const bike=until(game,()=>bikesOf(game)[0]);
  assert.ok(bike);
  let low=Infinity,high=-Infinity,agree=0,leaning=0,most=0,jump=0,roll=bike.roll,yaw=bike.yaw;
  for (let i=0;i<60*14 && !bike.wreck && !game.result;i++) {
    game.update(1/60);
    if (bike.wreck) break;
    low=Math.min(low,bike.side);high=Math.max(high,bike.side);
    const turn=(bike.yaw-yaw)*60;yaw=bike.yaw;
    if (Math.abs(bike.roll)>.05 && Math.abs(turn)>.05) {leaning++;if (bike.roll*turn<0) agree++;}
    most=Math.max(most,Math.abs(bike.roll));jump=Math.max(jump,Math.abs(bike.roll-roll));roll=bike.roll;
  }
  assert.ok(high-low>2.5,`it keeps to ${low.toFixed(1)}..${high.toFixed(1)}`);
  assert.ok(leaning>60 && agree>leaning*.8,`${agree} of ${leaning} lean into the turn`);
  assert.ok(most>.15 && most<.75 && jump<.09,`lean ${most.toFixed(2)}, step ${jump.toFixed(3)}`);
});

test('a bend is leaned into on the inside',()=>{
  // Turning toward +x: left of the driver, so the top tips to +x, a negative roll.
  const points=[];
  for (let i=0;i<=60;i++) points.push({x:90-90*Math.cos(i/60*Math.PI/1.2)+i*0,z:90*Math.sin(i/60*Math.PI/1.2)+260,width:9});
  let sum=0,n=0;
  for (let seed=11;seed<23;seed++) {
    const game=createPursuit({route:routeFrom([{x:0,z:0,width:9},{x:0,z:200,width:9},...points]),random:chance(seed)});
    for (let i=0;i<60*30 && !game.result;i++) {
      game.update(1/60);
      for (const b of bikesOf(game)) if (!b.wreck && b.s>300 && b.s<460) {sum+=b.roll;n++;}
    }
  }
  assert.ok(n>20 && sum/n<-.03,`mean lean ${(sum/n).toFixed(3)} over ${n}`);
});

test('strips are ridden round most of the time, and a motorcycle is a narrower target than a car',()=>{
  const down={motorcycle:0,car:0},met={motorcycle:0,car:0};
  for (let seed=3;seed<15;seed++) {
    const game=createPursuit({route:straight(9),random:chance(seed*77)});
    const known=new Set();
    for (let i=0;i<60*70 && !game.result;i++) {
      if (i%75===0) game.throwStrip({x:.5,y:.45,speed:14});
      game.update(1/60);
      for (const s of game.strips) if (s.deployed) for (const c of game.cars) if (c.kind==='police' && !c.wreck && c.s>s.s-3 && c.s<s.s) {
        const id=c.variant==='motorcycle'?'motorcycle':'car',key=c;
        if (!known.has(key)) {known.add(key);met[id]++;}
      }
      for (const c of game.cars) if (c.kind==='police' && c.wreck && !c.counted) {c.counted=true;down[c.variant==='motorcycle'?'motorcycle':'car']++;}
    }
  }
  assert.ok(met.motorcycle>6,`only ${met.motorcycle} met a strip`);
  assert.ok(down.motorcycle>0,'none ever goes down');
  const share=k=>down[k]/met[k];
  assert.ok(share('motorcycle')<share('car'),`motorcycle ${JSON.stringify([down,met])}`);
});

test('a spiked motorcycle lies down and skids; the officer rolls clear and gets up',()=>{
  const events=[],game=createPursuit({route:straight(10),random:chance(22),emit:(type,e)=>events.push({type,car:e.car})});
  const bike=until(game,()=>bikesOf(game).find(b=>b.age>1.5 && !b.wreck && game.truck.s-b.s<20));
  assert.ok(bike);
  const score=game.score,strip={s:bike.s+1.2,side:bike.side,x:bike.x,y:0,z:bike.z+1.2,start:{x:bike.x,y:0,z:bike.z},end:{x:bike.x,y:0,z:bike.z+1.2},yaw:0,width:3.1,age:1,flight:.4,deployed:true};
  bike.known=new Map([[strip,false]]);
  game.strips.push(strip);
  assert.ok(until(game,()=>bike.wreck,1));
  assert.equal(game.score,score+1);
  assert.ok(events.some(e=>e.type==='spill' && e.car===bike));
  assert.ok(!events.some(e=>e.type==='roll' && e.car===bike),'it does not roll over like a car');
  const {rider}=bike;
  assert.equal(rider.act,'spill');
  let gone=0,fast=rider.speed,last={x:rider.x,z:rider.z},step=0,low=0;
  for (let i=0;i<60*9 && rider.act!=='idle' && !game.result;i++) {
    if (i%40===0) game.throwStrip(); // keep the others off the truck
    game.update(1/60);
    step=Math.max(step,Math.hypot(rider.x-last.x,rider.z-last.z));
    gone+=Math.hypot(rider.x-last.x,rider.z-last.z);last={x:rider.x,z:rider.z};
    low=Math.max(low,Math.abs(bike.roll));
  }
  // By now the chase may be far down the road.
  for (let i=0;i<60*4;i++) slide(bike,1/60,{ground:()=>0,obstacle:()=>null,emit() {},route:straight(10),cars:[],truck:game.truck});
  assert.equal(rider.act,'idle',`${rider.t} ${game.result} ${game.truck.s}`);
  assert.ok(gone>6 && step<=fast/60*1.4,`${gone.toFixed(1)} m, largest step ${step.toFixed(2)}`);
  assert.ok(Math.abs(rider.side)>3.4,`lies ${rider.side.toFixed(1)} from the middle`);
  assert.ok(Math.hypot(rider.x-bike.x,rider.z-bike.z)>1.2,'clear of the machine');
  assert.ok(Math.abs(Math.abs(bike.roll)-LAID)<.02 && bike.speed===0 && low<LAID+.02);
});

test('nobody drives over an officer on the ground',()=>{
  for (const seed of [5,9,31,44]) {
    const game=createPursuit({route:straight(10),random:chance(seed)});
    for (let i=0;i<60*70 && !game.result;i++) {
      if (i%60===0) game.throwStrip({x:.5,y:.45,speed:14});
      game.update(1/60);
      for (const r of game.riders) for (const c of [game.truck,...game.cars]) {
        if (c.wreck || c.rider===r || r.t<.5 && r.act==='spill') continue;
        assert.ok(Math.abs(c.s-r.s)>1.4 || Math.abs(c.side-r.side)>1.05,`seed ${seed}: ${c.variant ?? c.kind} ${(c.s-r.s).toFixed(1)} ${(c.side-r.side).toFixed(1)} ${r.act}`);
      }
    }
  }
});

test('two at once are two strips; with nobody near the line a strip lands where it was thrown',()=>{
  const game=createPursuit({route:straight(12),random:()=>.45});
  game.update(1);
  const eye={x:game.truck.x,z:game.truck.z-1.4};
  game.cars.length=0;
  const ray=(dx)=>{const l=Math.hypot(dx,1);return {...eye,dx:dx/l,dz:-1/l};};
  for (const dx of [-.5,-.25,0,.25,.5]) assert.ok(game.throwStrip({x:.5,y:.45,speed:12,ray:ray(dx)}));
  assert.equal(game.strips.length,5);
  const at=game.strips.map(s=>s.end.x-eye.x);
  for (let i=1;i<5;i++) assert.ok(at[i]>at[i-1]+.4,at.map(v=>v.toFixed(2)).join(' '));
  assert.ok(Math.abs(at[2])<.05 && Math.abs(at[0]+at[4])<1,at.join(' '));
});

test('the truck waits at the kerb through the opening; the first cruiser comes when called',()=>{
  const route=straight(10),lead=60;
  const game=createPursuit({route,lead,opening:true,random:()=>.45});
  game.update(3);
  assert.ok(game.held && game.truck.speed===0 && game.truck.s===lead && game.score===0 && !game.throwStrip({}));
  const [patrol]=game.cars.filter(c=>c.kind==='police');
  assert.ok(patrol.speed===0 && patrol.s<3);
  game.call();
  game.update(game.arrival);
  assert.ok(patrol.s>lead-24 && patrol.speed<4,`${patrol.s.toFixed(1)} ${patrol.speed.toFixed(1)}`);
  game.go();
  assert.ok(game.throwStrip({}));
  game.update(3);
  assert.ok(game.truck.speed>10 && game.truck.s>lead+15 && patrol.speed>8);
});
