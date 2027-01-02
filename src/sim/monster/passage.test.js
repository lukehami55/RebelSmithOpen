import test from 'node:test';
import assert from 'node:assert/strict';
import {PACES,dearness,planned} from './passage.js';

/** Streets 24 m wide between blocks of 66 m, the houses on them 18 to 210 m high. */
const block=(x,z)=>{const i=Math.floor(x/90),j=Math.floor(z/90),u=x-i*90,v=z-j*90;return u>12 && u<78 && v>12 && v<78?18+(((i*73856093 ^ j*19349663)>>>0)%9)*24:0;};
const about=(x,z,r)=>{let y=0;for (let a=-r;a<=r;a+=5) for (let b=-r;b<=r;b+=5) y=Math.max(y,block(x+a,z+b));return y;};
const need=(x,z)=>about(x,z,5)+9,tight=(x,z)=>block(x,z)+4;
function flown({film,seconds},v0) {
  const dt=1/60;let last=film.at(0),v={x:v0.x,y:v0.y,z:v0.z},fast=0,hard=0;
  for (let t=dt;t<=seconds+.5;t+=dt) {
    const p=film.at(Math.min(t,seconds)),w={x:(p.x-last.x)/dt,y:(p.y-last.y)/dt,z:(p.z-last.z)/dt};
    hard=Math.max(hard,Math.hypot(w.x-v.x,w.y-v.y,w.z-v.z)/dt);fast=Math.max(fast,Math.hypot(w.x,w.y,w.z));
    assert.ok(p.y>block(p.x,p.z),`in a house at ${t.toFixed(1)} s`);v=w;last=p;
  }
  return {fast,hard,last};
}
test('along a street it stays low; across the blocks it goes over, and is never in a house',()=>{
  const low=planned({from:{x:0,y:22,z:4},to:{x:2,y:24,z:170},need,tight});
  assert.ok(low.lift<4,`climbs ${low.lift}`);flown(low,{x:0,y:0,z:0});
  for (const to of [{x:180,y:26,z:95},{x:-92,y:20,z:180},{x:270,y:30,z:-85}]) {const p=planned({from:{x:0,y:22,z:4},to,need,tight}),{last}=flown(p,{x:0,y:0,z:0});assert.ok(Math.hypot(last.x-to.x,last.y-to.y,last.z-to.z)<.01);}
});
test('taken out of a flight it goes on from it without a jump in speed',()=>{
  const v={x:0,y:3,z:17},p=planned({from:{x:0,y:26,z:-10},to:{x:0,y:24,z:170},v,need,tight,pace:PACES.quick}),{hard,fast}=flown(p,v);
  assert.ok(hard<95,`pull ${hard}`);assert.ok(fast<PACES.quick.most*1.5,`${fast}`);
});
test('the speed it left with is what it was then: the helicopter goes on changing it while it flies',()=>{
  const v={x:14,y:2,z:9},{film,seconds}=planned({from:{x:0,y:26,z:-10},to:{x:0,y:24,z:170},v,need,tight});
  let last=film.at(0),fast=0;
  for (let t=1/30;t<seconds;t+=1/30) {const p=film.at(t);for (const i of ['x','y','z']) v[i]=(p[i]-last[i])*30;fast=Math.max(fast,Math.hypot(v.x,v.y,v.z));last=p;}
  assert.ok(fast<80,`${fast} m/s`);
});
test('it goes round the monster and not through it',()=>{
  const flat=()=>9,m={x:0,z:60},off=(x,z)=>Math.hypot(x-m.x,z-m.z)<40?82:9,p=planned({from:{x:0,y:20,z:-30},to:{x:0,y:20,z:150},need:off,tight:flat});
  for (let t=0;t<=p.seconds;t+=.1) {const q=p.film.at(t);assert.ok(Math.hypot(q.x-m.x,q.z-m.z)>36 || q.y>72,`${t}`);}
});
test('it does not fly over its head, where the picture would be straight down',()=>{
  // Roofs so high all about that over the monster is no higher than anywhere else.
  const m={x:0,z:60},over=()=>100,from={x:0,y:31,z:-30},to={x:10,y:96,z:150},near=p=>{let d=1e9;for (let t=0;t<=p.seconds;t+=.1) {const q=p.film.at(t);if (q.y>40) d=Math.min(d,Math.hypot(q.x-m.x,q.z-m.z));}return d;};
  assert.ok(near(planned({from,to,need:over,tight:over,worth:()=>0}))<20);
  const round=near(planned({from,to,need:over,tight:over,worth:p=>dearness(p,m,40,true)}));assert.ok(round>45,`${round}`);
  assert.equal(dearness({x:0,y:20,z:60},m,40,true),0,'low before it is not over it');
});
test('rather over its head than out of its sight, and no roof edge is cut on the way up to a place over it',()=>{
  const m={x:0,z:0};assert.ok(dearness({x:0,y:400,z:0},m,40,true)<dearness({x:90,y:40,z:0},m,40,false)-1);
  // A tower with a stand just within its near edge, and a short way there.
  for (const [y,h,edge] of [[130,120,34],[130,120,35],[90,80,35]]) {
    const roof=(x,z)=>z>edge?h:0,p=planned({from:{x:0,y:20,z:0},to:{x:0,y,z:40},need:(x,z)=>roof(x,z)+9,tight:(x,z)=>roof(x,z)+4});
    for (let t=0;t<=p.seconds;t+=.05) {const q=p.film.at(t);assert.ok(q.y>roof(q.x,q.z)+3,`${h} ${t} ${q.y}`);}
  }
});
test('where every way round loses sight of the monster it is flown higher, and only there',()=>{
  const flat=()=>9,from={x:0,y:20,z:-60},to={x:0,y:20,z:60},wall=p=>p.y<27?2.4:0,open=planned({from,to,need:flat,tight:flat,worth:()=>0}),hid=planned({from,to,need:flat,tight:flat,worth:wall});
  assert.ok(open.lift<4 && open.bow.length===2);assert.ok(hid.bow[2]>0 && hid.film.at(hid.seconds/2).y>27,JSON.stringify(hid.bow));
  // Worked out again with nothing but the bow that was chosen, it is the same way.
  const again=planned({from,to,need:flat,tight:flat,bows:[hid.bow]});assert.ok(Math.abs(again.film.at(again.seconds/2).y-hid.film.at(hid.seconds/2).y)<1);
});
test('a way is fixed once it is planned: the speed it was asked with may change after that, as it does while it is flown',()=>{
  const v={x:9,y:2,z:-6},ask=v=>planned({from:{x:0,y:26,z:-10},to:{x:0,y:24,z:170},v,need:()=>9,pace:PACES.quick}),still=ask({...v}).film,live=ask(v).film;
  for (let t=0;t<still.seconds;t+=.1) {Object.assign(v,{x:v.x*1.3,y:v.y*1.3,z:v.z*1.3});assert.deepEqual(live.at(t),still.at(t));}
});
