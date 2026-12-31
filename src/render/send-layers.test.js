import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {sendLayers,sendPicture,sendRows} from './send-layers.js';

test('every byte of every size arrives once and in its place, no more at a time than asked for, and three does not send it again',async()=>{
  const depth=7,sizes=[4,2,1],mips=sizes.map(s=>({width:s,height:s,data:Uint8Array.from({length:s*s*4*depth},(_,i)=>i*7+s)}));
  const texture=new THREE.CompressedArrayTexture(mips,4,4,depth,THREE.RGBAFormat,THREE.UnsignedByteType),card=mips.map(m=>new Uint8Array(m.data.length)),handle={},bound=[];
  let begun=0,rests=0,now=0,most=0;
  const gl=new Proxy({},{get:(_,k)=>k}),renderer={getContext:()=>gl,properties:{get:t=>t===texture?{__webglTexture:handle}:{}},
    initTexture(t) {begun++;assert.equal(t.source.dataReady,false,'room only');},
    state:{activeTexture() {},pixelStorei() {},bindTexture(_,h) {bound.push(h);},texSubImage3D(_,l,x,y,z,w,h,n,f,t,data) {assert.equal(data.length,w*h*n*4);card[l].set(data,z*w*h*4);now+=data.length;most=Math.max(most,now);}}};
  await sendLayers(renderer,texture,{bytes:180,rest:async()=>{rests++;now=0;}});
  assert.deepEqual(card,mips.map(m=>m.data));
  assert.ok(most<=180);assert.equal(rests,3);assert.equal(begun,1);assert.ok(bound.every(h=>h===handle));
  assert.equal(texture.source.dataReady,true);
  // A layer larger than what is asked for goes alone.
  now=most=0;await sendLayers(renderer,texture,{bytes:1,rest:async()=>{now=0;}});assert.equal(most,84);
});

test('a table of whole numbers arrives row by row, and is let go of only when all of it is there',async()=>{
  const width=4,height=7,data=Uint32Array.from({length:width*4*height},(_,i)=>i),texture=new THREE.DataTexture(data,width,height,THREE.RGBAIntegerFormat,THREE.UnsignedIntType),card=new Uint32Array(data.length);
  let rests=0,gone=0;
  const own=()=>{gone++;assert.deepEqual(card,data);texture.image={data:null,width,height};texture.onUpdate=null;};
  texture.onUpdate=own;
  const gl=new Proxy({},{get:(_,k)=>k}),renderer={getContext:()=>gl,properties:{get:()=>({__webglTexture:1})},initTexture(t) {assert.equal(t.source.dataReady,false);t.onUpdate?.(t);},
    state:{activeTexture() {},pixelStorei() {},bindTexture() {},texSubImage2D(_,l,x,y,w,h,f,t,part) {assert.equal(part.length,w*h*4);card.set(part,y*w*4);}}};
  await sendRows(renderer,texture,{bytes:width*16*3,rest:async()=>{rests++;assert.equal(gone,0);}});
  assert.equal(gone,1);assert.equal(rests,2);assert.equal(texture.image.data,null);assert.equal(texture.onUpdate,null);
});

test('a decoded picture arrives in strips that touch and do not overlap, and nothing is left set for the next one',async()=>{
  const width=8,height=10,image={width,height},texture=new THREE.Texture(image),strips=[],set={};let rests=0,rooms=0,whole=0,alive=true;
  Object.assign(texture,{flipY:false,generateMipmaps:false});
  const gl=new Proxy({},{get:(_,k)=>k}),renderer={getContext:()=>gl,properties:{get:()=>alive?{__webglTexture:1}:{}},initTexture(t) {if (t.source.dataReady) whole++;else rooms++;},
    state:{activeTexture() {},bindTexture() {},pixelStorei(k,v) {set[k]=v;},texSubImage2D(_,l,x,y,w,h,f,t,from) {assert.equal(from,image);assert.equal(set.UNPACK_SKIP_ROWS,y);assert.equal(w,width);strips.push([y,h]);}}};
  const rest=async()=>{rests++;assert.equal(set.UNPACK_SKIP_ROWS,0);};
  await sendPicture(renderer,texture,{bytes:width*4*4,rest});
  assert.deepEqual(strips,[[0,4],[4,4],[8,2]]);assert.deepEqual([rests,rooms,whole],[2,1,0]);assert.equal(texture.source.dataReady,true);
  // Let go of while it is on its way: no more of it is sent.
  strips.length=0;await sendPicture(renderer,texture,{bytes:width*4*4,rest:async()=>{alive=false;}});assert.equal(strips.length,1);
  // One with sizes of its own to be made, or a small one, goes as three sends it.
  alive=true;texture.generateMipmaps=true;await sendPicture(renderer,texture,{bytes:9,rest});texture.generateMipmaps=false;await sendPicture(renderer,texture,{rest});assert.equal(whole,2);
});
