import test from 'node:test';
import assert from 'node:assert/strict';
import * as clip from '../ground/clip.js';
import {planLandings} from './landings.js';

const line={x:0,z:0,dx:1,dz:0,left:3,right:3,edge:{link:true,oneway:true}};
const street=clip.rectRegion([-30,-3,30,3]);
const trail=points=>({points,half:1.4,kind:'path',path:{surface:'paved'}});
const plan=(paths,pave=street,c=line)=>clip.union(...planLandings([c],pave,[],paths).walks);
const has=(r,x,z)=>clip.areaOf(clip.intersect(r,clip.rectRegion([x-.1,z-.1,x+.1,z+.1])))>.02;

test('a split trail receives one curved concrete landing with a throat through the verge',()=>{
  const road=clip.polygonRegion([{outer:[[-20,-3],[20,-3],[20,8],[8,5],[4,3.5],[0,3],[-4,3.5],[-8,5],[-20,8]]}]);
  const paths=[-1,1].map(sign=>trail([[0,6.5],[4*sign,7],[8*sign,8.5],[15*sign,10]]));
  const walk=clip.subtract(plan(paths,road),road);
  assert.equal(clip.toPolygons(walk).length,1);
  assert.ok(has(walk,0,3.2) && has(walk,0,6.5));
  for (const sign of [-1,1]) {
    assert.ok(has(walk,7*sign,9));
    assert.ok(!has(walk,7*sign,5) && !has(walk,11*sign,9));
  }
  assert.deepEqual(plan(paths,road),plan(paths.toReversed(),road));
});

test('a terminal trail gets a bounded square end and no invented continuation',()=>{
  const path=trail([[0,4.5],[22,4.5]]);
  const walk=plan([path]);
  assert.ok(has(walk,7,4.5) && has(walk,-2,5.7));
  assert.ok(!has(walk,-5,4.5) && !has(walk,0,-4));
  assert.ok(!has(plan([path],street,{...line,edge:{}}),7,4.5));
});

test('a trail clipped by the flare reconnects on both sides without a spur to the bypass',()=>{
  const paths=[trail([[-12,7],[0,1.5],[12,7]]),trail([[-12,12],[12,12]])];
  const walk=plan(paths);
  for (const x of [-7,0,7]) assert.ok(has(walk,x,4.5));
  assert.ok(!has(walk,0,10));
});

test('missing, transverse and unpaved trails give no evidence for a concrete run',()=>{
  assert.equal(plan([]).length,0);
  const path=trail([[-15,5],[15,5]]);
  for (const w of [{...path,path:{surface:'gravel'}},{...path,crossing:true},trail([[0,4],[0,20]])]) {
    assert.ok(!has(plan([w]),6,5));
  }
  const divided=clip.union(street,clip.rectRegion([-30,5,30,8]));
  assert.ok(!has(plan([trail([[-10,9],[10,9]])],divided),0,4));
});

test('a slip refuge still has a passage when the outer approach has no trail',()=>{
  const island={form:'channelising',outer:[[-8,-1],[8,-1],[8,1],[-8,1]]};
  const pave=clip.subtract(clip.rectRegion([-20,-7,20,7]),clip.polygonRegion([island]));
  const lines=[-4,4].map(z=>({...line,z}));
  const out=planLandings(lines,pave,[island],[]);
  assert.equal(out.islands.length,2);
  const walk=clip.union(...out.walks);
  assert.ok(has(walk,0,0) && !has(walk,0,8));
});
