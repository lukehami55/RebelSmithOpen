import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDecks} from './decks.js';
import {DEPTH} from '../roads/structures.js';

function span(bounds,skew=0,base=()=>0,surfaceAt) {
  const edge={id:'span',points:[[-21,0],[21,0]],length:42,box:[-21,0,21,0],half:5,rank:6,cls:'secondary',bridge:true};
  const height=x=>8+x*.025;
  const joint=(x,dx,end)=>({edge,x,z:0,dx,dz:0,k:skew,end,loose:false});
  const joints=new Map([[edge,{a:joint(-21,1,'a'),b:joint(21,-1,'b')}]]);
  const structures={edges:[edge],height:(e,x)=>height(x),yAt:(e,s)=>height(s-21),near:()=>[],extension:()=>null};
  const result=buildDecks({bounds,padded:[-64,-64,64,64],joints,surfaceAt},structures,{base});
  return result.meshes.find(m=>m.material==='bridgeSteel');
}

test('a bearing seat requires an exposed bank, away from roads and water',()=>{
  const bounds=[-40,-20,40,20],bank=x=>Math.abs(x)>21?8:0;
  const bare=span(bounds).position.length;
  assert.ok(span(bounds,0,bank,()=>'ground').position.length>bare);
  for (const kind of ['road','water','path']) assert.equal(span(bounds,0,bank,()=>kind).position.length,bare);
});

test('skew joint seals face up and drainage faces both ways without reducing the headroom',()=>{
  const mesh=span([-40,-20,40,20],.32);
  assert.ok(mesh.castShadow && mesh.receiveShadow);
  let seals=0,inside=0,outside=0,ends=0;
  for (let i=0;i<mesh.position.length;i+=3) {
    const [x,y,z]=mesh.position.slice(i,i+3),h=y-8-.025*x;
    assert.ok(h>=-DEPTH-.001 && h<=.87);
    if (mesh.color[i]===240) ends++;
    if (mesh.color[i]!==15) continue;
    if (Math.abs(z)<4.95) {
      assert.ok(mesh.normal[i+1]>32000 && Math.abs(h-.019)<.001);
      seals++;
    } else if (z*mesh.normal[i+2]<0) inside++;
    else outside++;
  }
  assert.ok(seals && inside && outside && ends);
});

test('splitting a deck over two tiles preserves all pour joints, terminals and scuppers once',()=>{
  const whole=span([-40,-20,40,20]),a=span([-40,-20,0,20]),b=span([0,-20,40,20]);
  const vertices=m=>Array.from({length:m.position.length/3},(_,i)=>m.position.slice(i*3,i*3+3).join(',')+':'+m.color[i*3]);
  assert.deepEqual([...vertices(a),...vertices(b)].sort(),vertices(whole).sort());
});
