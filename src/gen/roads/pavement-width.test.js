import test from 'node:test';
import assert from 'node:assert/strict';
import {colourSides,pavementHalf} from './pavement-width.js';
import {buildNetwork} from './network.js';

const line=[[0,0],[140,0]];
// Asphalt to `half`, then lawn; a tree throws its shade over a third of the right side.
const street=(half,verge=[96,122,70],plants=.4)=>({
  color(x,z,c=[0,0,0]) {const v=z>2 && x%30<9?[50,56,66]:Math.abs(z)<half?[118,118,120]:verge;[c[0],c[1],c[2]]=v;return c;},
  ndvi:(x,z)=>Math.abs(z)<half?0:plants});

test('the colour of the pavement ends at the kerb, shade or not',()=>{
  const [l,r]=colourSides(line,street(6.5));
  assert.ok(Math.abs(l-6.5)<=.3,`${l}`);
  assert.ok(Math.abs(r-6.5)<=.3,`${r}`);
  assert.equal(colourSides(line,null),null);
  assert.deepEqual(colourSides(line,street(40)),[null,null]);
});

test('a width is believed where plants and colour agree, or where nothing grows',()=>{
  assert.ok(Math.abs(pavementHalf(line,street(6.5),6.8)-6.6)<.4);
  assert.equal(pavementHalf(line,street(6.5),10.5),null);
  assert.ok(Math.abs(pavementHalf(line,street(6.5,[200,180,150],.02),null)-6.5)<=.3);
  assert.equal(pavementHalf(line,street(6.5),null),null);
});

test('a main road of two lanes on wide pavement keeps the pavement; a dry verge does not widen one',()=>{
  const half=(im,cls='secondary')=>buildNetwork([{id:'r',cls,points:line,joints:[],box:[0,0,140,0],facts:{lanes:2,tags:{lanes:'2'}}}],im,[]).edges[0].half;
  assert.ok(Math.abs(half(street(6.5))-6.5)<=.5,`${half(street(6.5))}`);
  assert.ok(half(street(4,[190,170,140],.02))<=4.6,`${half(street(4,[190,170,140],.02))}`);
});
