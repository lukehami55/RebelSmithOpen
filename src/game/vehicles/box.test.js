// Nothing of a vehicle stands out of the box its numbers give, at any level of detail: a corner thrown far out, or a triangle
// of which the shader folds only some corners away, is a spike across the picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readForged} from './forged.js';
import {buildBody,SPECS} from './bodies.js';
import {splitDoor} from './doors.js';
import {parkedShell} from './parked-shell.js';

const file=readFileSync(new URL('../../../public/assets/game/cars-r13.bin',import.meta.url));
readForged(file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
const HAND=.1;
// What is meant to stand further out: {side,up,back,front} beyond the width without mirrors, the height, the ends.
const MORE={pickup:{back:.18},pickupn:{back:.18},boxy:{back:.18},semi:{back:.4,up:.3,front:.36},rig:{up:.3}};
const mirror=s=>s.tractor || s.cargo || s.bus?.42:.35;
/** The fittings the vehicle shader folds away together (material.js): work roof, front plate, roof box, bicycle rack. */
const fold=k=>k===9?1:k===11?2:k===12?3:k===13 || k===14?4:0;

function check(name,type,P,I,K) {
  const s=SPECS[type],m=MORE[type] ?? {},end=s.end ?? s.front-s.length;
  const low=[-s.width/2-mirror(s),-HAND,Math.min(end,s.front-s.length)-(m.back ?? HAND)],high=[s.width/2+mirror(s),s.tall+(m.up ?? HAND),s.front+(m.front ?? HAND)];
  for (let v=0;v*3<P.length;v++) {
    if (K && fold(K[v*3+2])>1) continue; // a roof box and a rack are more than the car, and only some carry them
    for (let a=0;a<3;a++) {const q=P[v*3+a];if (!(q>=low[a] && q<=high[a])) assert.fail(`${name}: corner ${v} at ${[0,1,2].map(k=>P[v*3+k].toFixed(2))}, box ${low.map(n=>n.toFixed(2))} to ${high.map(n=>n.toFixed(2))}`);}
  }
  for (let t=0;t<I.length;t+=3) {
    assert.ok(I[t]*3<P.length && I[t+1]*3<P.length && I[t+2]*3<P.length,`${name}: triangle ${t/3} names a corner that is not there`);
    if (K) assert.ok(fold(K[I[t]*3+2])===fold(K[I[t+1]*3+2]) && fold(K[I[t]*3+2])===fold(K[I[t+2]*3+2]),`${name}: triangle ${t/3} is folded away in part`);
  }
}

for (const type of Object.keys(SPECS)) test(`${type}: every body, door and hull stays in its box`,()=>{
  for (const tier of ['near','mid','low','far']) {const S=buildBody(type,tier);check(`${type} ${tier}`,type,S.p,S.i,S.s);}
  const doors=splitDoor(type);
  for (const part of ['door','body']) if (doors?.[part]?.p) check(`${type} ${part}`,type,doors[part].p,doors[part].i,doors[part].s);
  const hull=parkedShell(type,SPECS[type]),P=hull.attributes.position.array,I=hull.index.array;
  assert.ok(P.length>99 && I.length>99);
  check(`${type} hull`,type,P,I,null);
});
