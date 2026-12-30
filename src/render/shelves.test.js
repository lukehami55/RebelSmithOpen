import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Shelves,lay,layoutOf} from './shelves.js';

/** A card that keeps what it is sent. */
function card() {
  const buffers=new Map(),bound={};
  let made=0;
  const gl={TRIANGLES:4,FLOAT:5126,INT:5124,UNSIGNED_INT:5125,COPY_WRITE_BUFFER:1,ARRAY_BUFFER:2,ELEMENT_ARRAY_BUFFER:3,STATIC_DRAW:0,buffers,draws:[],pointers:[],
    createBuffer:()=>++made,createVertexArray:()=>({}),bindVertexArray(v) {bound.array=v;},deleteVertexArray() {},deleteBuffer(b) {buffers.delete(b);},
    bindBuffer(t,b) {bound[t]=b;},bufferData(t,n) {buffers.set(bound[t],new Uint8Array(n));},bufferSubData(t,at,data) {buffers.get(bound[t]).set(data,at);},
    enableVertexAttribArray() {},vertexAttribPointer(...a) {gl.pointers.push(a);},drawElements(m,n,t,at) {gl.draws.push([n,at]);}};
  return gl;
}
/** One upright strip of n quads whose corners say where they are. */
function mesh(look,n,seed) {
  const g=new THREE.BufferGeometry(),P=new Float32Array(n*12),N=new Int16Array(n*12),C=new Uint8Array(n*16),I=new Uint16Array(n*6);
  for (let v=0;v<n*4;v++) {P.set([seed,v,-v],v*3);N.set([v,seed,-1],v*3);C.set([v&255,seed,2,3],v*4);}
  for (let q=0;q<n;q++) I.set([0,1,2,2,1,3].map(k=>k+q*4),q*6);
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));g.setAttribute('color',new THREE.BufferAttribute(C,4,true));
  g.setIndex(new THREE.BufferAttribute(I,1));
  return {geometry:g,look,arrays:[1,2],turn:0,quiet:0,shelf:null,waits:false,shut:false,seed};
}
const run=(shelves,k=2000)=>{for (let i=0;i<k;i++) shelves.tick();};
function check(gl,m) {
  const {shelf,geometry:g}=m,b=gl.buffers.get(shelf.corners).buffer,ix=new Uint32Array(gl.buffers.get(shelf.index).buffer),{stride}=shelf.layout,D=new DataView(b);
  for (let k=0;k<g.index.count;k+=97) {
    const v=g.index.array[k],o=ix[m.start+k]*stride;
    assert.deepEqual([D.getFloat32(o,true),D.getFloat32(o+4,true),D.getFloat32(o+8,true)],[m.seed,v,-v]);
    assert.deepEqual([D.getInt16(o+12,true),D.getInt16(o+14,true),D.getInt16(o+16,true),D.getInt16(o+18,true)],[v,m.seed,-1,32767]);
    assert.deepEqual([D.getUint8(o+20),D.getUint8(o+21)],[v&255,m.seed]);
  }
}

test('meshes that stand still are copied corner for corner, look by look, and their own buffers let go of',()=>{
  const gl=card(),shelves=new Shelves({getContext:()=>gl},()=>true),all=[];
  let freed=0;
  for (let k=0;k<30;k++) {const m=mesh('ab'[k%2],600,k);m.geometry.addEventListener('dispose',()=>{assert.ok(m.releasing);freed++;});all.push(m);}
  for (const m of all) shelves.offer(m);
  run(shelves);
  assert.equal(shelves.shelves.size,1);
  assert.ok(all.every(m=>m.shelf && !m.waits));
  assert.equal(freed,30);
  for (const m of all) check(gl,m);
  // One look's lie together.
  const starts=[...all].sort((a,b)=>a.start-b.start).map(m=>m.look).join('');
  assert.match(starts,/^(a+b+|b+a+)$/);
});

test('the card is told of four short numbers or bytes where there are three, and of no more than there are elsewhere',()=>{
  const gl=card(),shelves=new Shelves({getContext:()=>gl},()=>true),all=Array.from({length:30},(_,k)=>mesh('a',600,k));
  for (const m of all) shelves.offer(m);
  run(shelves);
  shelves.arrays(all[0].shelf,{getAttributes:()=>({position:{location:0,type:0},normal:{location:1,type:0},color:{location:2,type:0}})});
  assert.deepEqual(gl.pointers,[[0,3,5126,false,24,0],[1,4,5122,true,24,12],[2,4,5121,true,24,20]]);
});

test('what changes while it is copied, or later, is not drawn from a shelf; a shelf nobody lies on goes',()=>{
  const gl=card(),shelves=new Shelves({getContext:()=>gl},()=>true),all=Array.from({length:30},(_,k)=>mesh('a',600,k));
  for (const m of all) shelves.offer(m);
  while (!shelves.making?.next) shelves.tick();
  all[0].turn++;shelves.drop(all[1]);
  run(shelves);
  assert.equal(all[0].shelf,null);assert.equal(all[1].shelf,null);
  assert.equal(all.filter(m=>m.shelf).length,28);
  for (const m of all) shelves.drop(m);
  assert.equal(shelves.shelves.size,0);assert.equal(gl.buffers.size,0);assert.equal(shelves.stats.bytes,0);
});

test('what is left on a shelf mostly empty moves to the next one',()=>{
  const gl=card(),shelves=new Shelves({getContext:()=>gl},()=>true),first=Array.from({length:30},(_,k)=>mesh('a',600,k)),then=Array.from({length:30},(_,k)=>mesh('b',600,k+100));
  for (const m of first) shelves.offer(m);
  run(shelves);
  const [old]=shelves.shelves;
  for (const m of first.slice(0,20)) shelves.drop(m);
  for (const m of then) shelves.offer(m);
  run(shelves);
  for (const m of [...then]) shelves.drop(m),m.turn++,shelves.offer(m);
  run(shelves);
  assert.ok(!shelves.shelves.has(old));
  for (const m of [...first.slice(20),...then]) check(gl,m);
});

test('few are left as they are, and what cannot be copied is not asked again',()=>{
  const gl=card(),shelves=new Shelves({getContext:()=>gl},()=>true),m=mesh('a',600,1),odd=mesh('a',600,2);
  shelves.offer(m);run(shelves);
  assert.equal(shelves.shelves.size,0);
  odd.geometry.attributes.color.array=null; // sent, and not kept here
  shelves.offer(odd);
  assert.ok(odd.shut && !odd.waits);
  assert.equal(layoutOf(m.geometry),layoutOf(mesh('b',3,4).geometry));
});

test('a kind of which there is little gets a small shelf in time, and the next of its layout takes its meshes along',()=>{
  const gl=card(),shelves=new Shelves({getContext:()=>gl},()=>true),all=[];
  for (let round=0;round<5;round++) {
    const more=[0,1,2].map(k=>mesh('ab'[k%2],60,round*3+k));
    for (const m of more) shelves.offer(m);
    run(shelves,300);
    assert.ok(more.every(m=>!m.shelf),'not at once: more may come');
    run(shelves,700);
    all.push(...more);
    assert.equal(shelves.shelves.size,1);
    assert.equal(shelves.stats.bytes,[...shelves.shelves][0].size);
    for (const m of all) {assert.ok(m.shelf && !m.waits);check(gl,m);}
  }
  // One of a look alone gains nothing there.
  const one=mesh('c',60,99);
  shelves.offer(one);run(shelves);
  assert.equal(one.shelf,null);
});

test('a layout with much waiting does not keep another from its turn',()=>{
  const gl=card(),shelves=new Shelves({getContext:()=>gl},()=>true),few=[1,2].map(k=>{const m=mesh('f',60,k);m.geometry.deleteAttribute('color');return m;});
  for (const m of few) shelves.offer(m);
  for (let k=0;k<200;k++) {for (let i=0;i<4;i++) shelves.offer(mesh('a',600,k*4+i));run(shelves,20);}
  assert.ok(few.every(m=>m.shelf));
});

test('corners laid down in words are those laid down one number at a time',()=>{
  const n=50,at=2,stride=9;
  for (const Kind of [Float32Array,Int16Array,Uint16Array,Int8Array,Uint8Array,Uint8ClampedArray]) for (const size of [1,2,3,4]) for (const off of [0,1]) {
    const wide=Kind.BYTES_PER_ELEMENT,all=new Kind((n+1)*size),from=all.subarray(off*size,(n+off)*size),fourth=size===3 && Kind!==Float32Array?Kind===Int16Array?32767:Kind===Int8Array?127:1:null;
    for (let i=0;i<all.length;i++) all[i]=(i*37%251-(Kind===Float32Array || Kind===Int16Array || Kind===Int8Array?125:0))*(wide===1?.5:1.5);
    const words=new Uint32Array(n*stride+8),plain=new Uint32Array(n*stride+8),to=new Kind(plain.buffer);
    const could=lay({size,Kind,fourth},from,words,at,stride,n);
    for (let v=0;v<n;v++) {const o=(at+v*stride)*4/wide;for (let c=0;c<size;c++) to[o+c]=from[v*size+c];if (fourth!==null) to[o+3]=fourth;}
    assert.equal(could || size*wide%4>0 || from.byteOffset%4>0,true);
    assert.deepEqual(words,could?plain:new Uint32Array(n*stride+8),`${Kind.name} ${size} ${off}`);
  }
});

test('three corners in one spot stand for a shelf: the same layout, drawn once, nothing kept but two small buffers',()=>{
  const gl=card(),shelves=new Shelves({getContext:()=>gl},()=>true),program={getAttributes:()=>({position:{location:0,type:0},normal:{location:1,type:0},color:{location:2,type:0}})},all=Array.from({length:30},(_,k)=>mesh('a',600,k));
  for (const m of all) shelves.offer(m);
  run(shelves);
  shelves.arrays(all[0].shelf,program);
  const real=gl.pointers.splice(0);
  const made=gl.buffers.size,layout=layoutOf(mesh('a',3,1).geometry);gl.draws.length=0;
  shelves.speck(layout,program);shelves.speck(layout,{...program});
  assert.deepEqual(gl.pointers,[...real,...real]);assert.deepEqual(gl.draws,[[3,0],[3,0]]);
  assert.equal(gl.buffers.size,made+2);assert.equal(shelves.shelves.size,1);
});
