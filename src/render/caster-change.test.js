import test from 'node:test';
import assert from 'node:assert/strict';
import {joinChanges,servedBy,within} from './caster-change.js';

// Sun in the south-west at 40 degrees; axes as sun.js makes them.
const norm=v=>{const l=Math.hypot(v.x,v.y,v.z);return {x:v.x/l,y:v.y/l,z:v.z/l};};
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const e=40*Math.PI/180,direction=norm({x:-Math.cos(e)*.7,y:Math.sin(e),z:Math.cos(e)*.7});
const right=norm(cross({x:0,y:1,z:0},direction)),top=norm(cross(direction,right)),light={right,top,direction};
const dot=(a,[x,y,z])=>a.x*x+a.y*y+a.z*z;
// A map about a point, as sun.js places it (texel snapping left out).
const map=(half,size,at)=>{const far=Math.min(half*2+900,half*3+450);return {half,texel:half*2/size,far,x:dot(right,at),y:dot(top,at),w:dot(direction,at),owed:false};};
const focus=[0,2,0],near=map(38,2048,focus),mid=map(150,2048,focus),wide=map(520,2048,focus);

test('a change next to the player is answered for by the nearest map alone',()=>{
  const house=[6,5,4,8];
  assert.equal(within(mid,house,light),true);
  assert.equal(servedBy(near,house,light,mid.texel),true);
  assert.equal(servedBy(mid,house,light,wide.texel),true);
});

test('a change past the nearest map is the middle map\'s, not the widest',()=>{
  const house=[90,5,-40,8];
  assert.equal(servedBy(near,house,light,mid.texel),false);
  assert.equal(within(mid,house,light),true);
  assert.equal(servedBy(mid,house,light,wide.texel),true);
});

test('a change outside a map is not in it',()=>{
  assert.equal(within(mid,[400,5,0,10],light),false);
  assert.equal(within(wide,[400,5,0,10],light),true);
});

test('a tall caster near the edge, or a low sun, needs the next map',()=>{
  // Its shadow falls far behind it along the light: past the nearest map's depth.
  assert.equal(servedBy(near,[4,40,0,40],light,mid.texel),false);
  const low=norm({x:-1,y:.03,z:0}),r2=norm(cross({x:0,y:1,z:0},low)),t2=norm(cross(low,r2));
  assert.equal(servedBy(near,[2,3,0,2],{right:r2,top:t2,direction:low},mid.texel),false);
});

test('a map still owing a redraw answers for nothing',()=>{
  assert.equal(servedBy({...near,owed:true},[6,5,4,8],light,mid.texel),false);
});

test('changes join: anywhere wins, spheres add up',()=>{
  assert.equal(joinChanges(false,false),false);
  assert.equal(joinChanges([1,2,3,4],true),true);
  assert.equal(joinChanges(true,[1,2,3,4]),true);
  assert.deepEqual(joinChanges([1,2,3,4],[5,6,7,8]),[1,2,3,4,5,6,7,8]);
  assert.deepEqual(joinChanges(undefined,[5,6,7,8]),[5,6,7,8]);
  assert.deepEqual(joinChanges([],false),false);
});
