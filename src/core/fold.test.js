import test from 'node:test';
import assert from 'node:assert/strict';
import {cutNear,fold,foldNear,spread,tuck,unfold} from './fold.js';

// Boxes as the kits emit them, with a lone triangle and a fan here and there.
function sample(boxes,{Index=Uint16Array}={}) {
  const p=[],n=[],c=[],e=[],ix=[];
  let s=7;
  const r=()=>(s=Math.imul(s,1103515245)+12345>>>0)/4294967296;
  for (let b=0;b<boxes;b++) {
    const x=r()*256,y=r()*30,z=r()*256,a=Math.round(r()*3),corners=[0,1,2,3,4,5,6,7].map(k=>[x+(k&1)*.3,y+(k>>1&1)*2,z+(k>>2)*.1]);
    for (const [q,nx,ny,nz] of [[[0,1,3,2],0,0,-32767],[[4,6,7,5],0,0,32767],[[0,2,6,4],-32767,0,0],[[1,5,7,3],32767,0,0],[[2,3,7,6],0,32767,0]]) {
      const base=p.length/3;
      for (const k of q) {p.push(...corners[k]);n.push(nx,ny,nz);c.push(200,180,a*40);e.push(a,110);}
      if (b%7===3) ix.push(base,base+2,base+1,base,base+3,base+2);else ix.push(base,base+1,base+2,base,base+2,base+3);
    }
    if (b%11===5) {const base=p.length/3;for (let k=0;k<5;k++) {p.push(x,y+k,z);n.push(0,32767,0);c.push(9,9,9);e.push(1,2);}ix.push(base,base+1,base+2,base,base+2,base+3,base,base+3,base+4);}
  }
  return {material:'bldgDetail',fade:[70,110],position:new Float32Array(p),normal:new Int16Array(n),color:new Uint8Array(c),index:Index.from(ix),extra:{aTrim:{array:new Float32Array(e),itemSize:2,normalized:false}},bounds:[0,0,0,256,32,256],lod:'near'};
}
const same=(a,b)=>{
  for (const k of ['position','normal','color','index']) {assert.equal(a[k].constructor,b[k].constructor,k);assert.deepEqual(a[k],b[k],k);}
  assert.deepEqual(a.extra,b.extra);
};

test('unfolds to the same numbers',()=>{
  for (const Index of [Uint16Array,Uint32Array]) {
    const p=sample(400,{Index}),f=fold(p);
    assert.ok(f);
    assert.ok(f.runs instanceof Uint16Array && f.loose instanceof Uint16Array);
    same({...p,...unfold(f)},p);
    const full=p.position.byteLength+p.normal.byteLength+p.color.byteLength+p.index.byteLength+p.extra.aTrim.array.byteLength;
    const held=f.corner.byteLength+f.which.byteLength+f.runs.byteLength+f.spans.byteLength+f.loose.byteLength+f.shared.reduce((n,s)=>n+s.array.byteLength,0);
    assert.ok(held<full*.45,`${held} of ${full}`);
  }
});
test('large folded meshes keep vertex references past 65535',()=>{
  const p=sample(3600,{Index:Uint32Array}),f=fold(p);
  assert.ok(f.runs.at(-1)>65535 && f.loose.some(v=>v>65535));
  same({...p,...unfold(f)},p);
});
test('leaves alone what would not pay, what casts shadows and what is always drawn',()=>{
  assert.equal(fold(sample(3)),null);
  const always={...sample(400),fade:undefined},casts={...sample(400),castShadow:true},near=sample(400);
  foldNear([always,casts,near]);
  assert.ok(!always.folded && !casts.folded && near.folded);
  assert.equal(near.index.length,0);
  const p=sample(400);
  spread(near);
  same(near,p);
  tuck(near);
  assert.equal(near.position.length,0);
});

test('cuts a large packet by place: every triangle once, in the same order, with its owner',()=>{
  const p=sample(2000),half=Math.floor(p.index.length/6)*3;
  p.parts=[{id:'a',start:0,count:half},{id:'b',start:half,count:p.index.length-half}];
  const cut=cutNear(p),key=(q,i)=>[0,1,2].map(k=>{const v=q.index[i+k]*3;return [q.position[v],q.position[v+1],q.position[v+2],q.normal[v],q.color[v+2],q.extra.aTrim.array[v/3*2]].join();}).join('|'),owner=(q,i)=>q.parts.find(r=>i>=r.start && i<r.start+r.count)?.id;
  assert.ok(cut.length>6);
  const want=new Map(),list=q=>{for (let i=0;i<q.index.length;i+=3) {const k=key(q,i)+owner(q,i);want.set(k,(want.get(k) ?? 0)+(q===p?1:-1));}};
  list(p);
  cut.forEach(list);
  assert.ok([...want.values()].every(v=>v===0));
  for (const q of cut) for (let i=0;i<q.position.length;i++) assert.ok(q.position[i]>=q.bounds[i%3] && q.position[i]<=q.bounds[i%3+3]);
  const packets=[p,{material:'street',position:new Float32Array(9),index:new Uint16Array(3)}];
  foldNear(packets);
  assert.equal(packets[1].material,'street');
  assert.equal(packets.length,cut.length+1);
});
