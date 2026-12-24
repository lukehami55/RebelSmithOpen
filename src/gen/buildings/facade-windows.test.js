import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {glassOf,panesNear} from './facade-windows.js';

test('the glass lies where the shader paints it',()=>{
  const glsl=readFileSync(new URL('./shaders/facade.js',import.meta.url),'utf8');
  for (const line of ['r=vec4(bay*.5-.62,bay*.5+.62,.82,2.3);if (bay>3.4) {r.x=bay*.5-.95;r.y=bay*.5+.95;mullions=2.;}','r=vec4(bay*.14,bay*.86,.86,min(2.65,floorH-.5));mullions=max(1.,floor(bay*.72/1.2+.5));reveal=.18;',
    'r=vec4(-.01,bay+.01,.92,min(2.75,floorH-.55));mullions=max(1.,floor(bay/1.5+.5));reveal=.1;','r=vec4(.2,bay-.2,0.,floorH);mullions=max(1.,floor((bay-.4)/1.4+.5));reveal=.28;','r=vec4(bay*.09,bay*.91,.75,floorH-.45);mullions=max(2.,floor(bay/1.1+.5));reveal=.2;',
    'r=vec4(bay*.5-.85,bay*.5+.85,.62,2.2);mullions=2.;','r=vec4(bay*.5-.95,bay*.5+.95,.03,2.25);mullions=2.;','r.w=min(r.w,floorH-.12);']) assert.ok(glsl.includes(line),line);
  assert.deepEqual(glassOf(0,3,3.2).r,[.88,2.12,.82,2.3]);
  for (const s of [6,9,10]) assert.equal(glassOf(s,3,3.5),null,'no glass in a deck, a walkway, a stadium');
});
// A wall 12 m long, four bays of 3 m, ten floors of 3.5 m, facing -z, seen as the two triangles of its quad.
const P=[[0,5,0],[-12,5,0],[-12,40,0],[0,40,0]],UV=[[0,0],[4,0],[4,35],[0,35]],EX=[3.5,35,3,1*256+9];
const all=(x,y,z,r)=>[[0,1,2],[0,2,3]].flatMap(t=>panesNear(t.map(i=>P[i]),t.map(i=>UV[i]),EX,x,y,z,r));
test('every pane of a wall once, none past its edges',()=>{
  const l=all(-6,20,-3,60);
  assert.equal(l.length,4*10*2);
  assert.equal(new Set(l.map(p=>[p.x,p.y].map(v=>v.toFixed(2)).join())).size,l.length);
  assert.ok(l.every(p=>p.x<0 && p.x>-12 && p.y>5 && p.y<40 && Math.abs(p.z)<1e-9 && Math.abs(p.n[2])>.99));
});
test('only what is in reach, with a room that has a floor below and a ceiling above it',()=>{
  const l=all(-6,12,-2,5);
  assert.ok(l.length>4 && l.length<20);
  for (const p of l) {assert.ok(p.d<=5);const [a,b,f,c]=p.room;assert.ok(a<-p.w/2+.6 && b>p.w/2-.6 && f<-p.h/2 && c>p.h/2-.4);}
});
