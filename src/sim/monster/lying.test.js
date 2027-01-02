import test from 'node:test';
import assert from 'node:assert/strict';
import {OFF,PAST,overIt,roomTo} from './lying.js';
import {PACES,planned} from './passage.js';

// It lies along x, its back 20 m up, an arm flung out to the side.
const body=[{ax:-30,ay:9,az:0,bx:30,by:9,bz:0,r:11},{ax:10,ay:5,az:0,bx:16,by:4,bz:34,r:5}];

test('a place inside it has less than no room, and one beside it as much as there is',()=>{
  assert.ok(roomTo(body,{x:0,y:12,z:2})<0);
  assert.ok(roomTo(body,{x:16,y:6,z:36})<0);
  assert.equal(Math.round(roomTo(body,{x:0,y:9,z:-40})),29);
  assert.equal(roomTo([],{x:0,y:0,z:0}),Infinity);
});
test('a way from one side of it to the other, with low places at either end, never comes near it',()=>{
  const high=overIt(body),roof=()=>9,need=(x,z)=>Math.max(roof(x,z),high(x,z));
  for (const [from,to] of [[{x:0,y:14,z:-62},{x:0,y:14,z:-32}],[{x:-4,y:12,z:-60},{x:13,y:12,z:72}],[{x:70,y:20,z:30},{x:-20,y:12,z:42}]]) {
    assert.ok(roomTo(body,to)>=OFF);
    const {film}=planned({from,to,need,tight:need,pace:PACES.quick});
    let least=Infinity;for (let t=0;t<=film.seconds;t+=.05) least=Math.min(least,roomTo(body,film.at(t)));
    assert.ok(least>PAST*.7,`${least.toFixed(1)} m`);
  }
});
