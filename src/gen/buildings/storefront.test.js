import test from 'node:test';
import assert from 'node:assert/strict';
import {shopOpening} from './storefront.js';
import {stripForm,walkRing,DEPTH} from './stripfront.js';
import {ringEdges} from './flat.js';
import {frame} from './poly.js';
import {joinStreet} from './blockface.js';

test('a shop front opens the wall between its piers and keeps the door where its walk leads',()=>{
  for (let k=0;k<60;k++) for (const w of [3.2,4.6,6,9]) for (const s of [1.1,w/2,w-1.1]) {
    const q=shopOpening({s0:10,s1:10+w,s:10+s,width:1.1},{seed:k*977,old:k%2>0});
    if (!q) {assert.ok(w<3.3);continue;}
    assert.equal(q.d,10+s);
    assert.ok(q.in0>10-.01 && q.in1<10+w+.01 && q.in0<=q.d-q.dw/2 && q.in1>=q.d+q.dw/2);
    assert.ok(q.d-q.m0>=q.in0-.01 && q.d+q.m1<=q.in1+.01 && q.depth<1.36);
  }
});

test('a covered walk is walked under: the shell stands back behind its posts, inside the outline',()=>{
  const ring=[[0,0],[50,0],[50,18],[0,18]],p={seed:0,front:1,b:{},f:{year:1975,area:900},reg:{ring,frame:frame(25,9,0)}},edges=ringEdges(ring,p),e=edges.find(q=>q.role==='front');
  assert.notEqual(stripForm(p,e,edges,{floor:0,top:5,grade:()=>0}),'steps');
  // Neither on a slope, nor where the ends run askew.
  assert.equal(stripForm(p,e,edges,{floor:0,top:5,grade:s=>s*.04}),'steps');
  const inner=walkRing(ring,e);
  assert.ok(inner.every(([x,z],i)=>Math.abs(x-ring[i][0])<1e-6 && Math.abs(Math.abs(z-ring[i][1])-(i===e.i || i===(e.i+1)%4?DEPTH:0))<1e-6 && z>=-1e-6 && z<=18+1e-6));
});

test('a low shop beside a street of shops joins it; one with pumps, a drive-through or a lawn does not',()=>{
  const side=(o={})=>[0,1,2,3].map(i=>({nx:i===0?1:i===2?-1:0,nz:i===1?1:i===3?-1:0,len:12,width:12,party:0,green:.1,lot:false,street:i===1?{d:6,weight:1,score:1}:null,...i===1?o:{}}));
  const shop=(x,kind,o={},f={},rest={})=>{const r={kind,front:kind==='mainstreet'?1:undefined,b:{},f:{x,z:0,area:300,height:5,levels:0,kind:'',lot:{parking:0},...f},...rest};r.face={sides:side(o),chain:[r]};return r;};
  const row=[0,12,24,36].map(x=>shop(x,'mainstreet')),near=shop(-18,'pad'),far=shop(200,'pad'),lawn=shop(-18,'pad',{green:.8}),pumps=shop(-18,'pad',{},{},{biz:{fuel:true}}),tall=shop(-18,'office',{},{levels:9});
  joinStreet([...row,near,far,lawn,pumps,tall]);
  assert.deepEqual([near,far,lawn,pumps,tall].map(r=>r.kind),['mainstreet','pad','pad','pad','office']);
  assert.equal(near.front,1);
});
