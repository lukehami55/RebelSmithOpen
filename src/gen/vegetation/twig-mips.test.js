import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from '../../core/rng.js';
import {KIND,twig} from './sprays.js';
import {linesOn,twigLevels} from './twig-mips.js';

const SIZE=128,share=m=>m.reduce((n,v)=>n+v,0)/m.length/255;
const linesOf=leaf=>{const k=KIND[leaf],m=twig(k,rng(31));return linesOn(m.p,m.a,(x,y)=>[.5+x/k.span*.98,1-y/k.span*.98-.012]);};
const mask=cover=>new Uint8Array(SIZE*SIZE).fill(Math.round(cover*255));
/** Texels with something on them that hang together with the lowest one. */
function joined(level,size) {
  const on=[...level.keys()].filter(i=>level[i]>40),seen=new Set([on.at(-1)]),next=[on.at(-1)];
  while (next.length) {const i=next.pop(),x=i%size,y=(i-x)/size;for (let b=-1;b<2;b++) for (let a=-1;a<2;a++) {const j=(y+b)*size+x+a;if (x+a>=0 && x+a<size && level[j]>40 && !seen.has(j)) {seen.add(j);next.push(j);}}}
  return seen.size/on.length;
}
test('every smaller picture of a bare twig covers as much of the card, in lines that hang together',()=>{
  for (const leaf of ['maple','elm','oak']) {
    const lines=linesOf(leaf),levels=twigLevels(lines,mask(.05),SIZE);
    assert.deepEqual(levels.map(l=>Math.sqrt(l.length)),[64,32]);
    levels.forEach(l=>{
      assert.ok(Math.abs(share(l)-.05)<.006,`${leaf}: ${share(l)}`);
      assert.ok(joined(l,Math.sqrt(l.length))>.9,`${leaf} falls apart`);
      assert.ok(Math.max(...l)>180,`${leaf} is haze`);
    });
  }
});
test('no fork is thicker than what bears it',()=>{
  const lines=linesOf('maple');
  for (const l of lines) if (l.rank>0 && l.a[1]<.95) assert.ok(lines.some(o=>o!==l && Math.hypot(o.b[0]-l.a[0],o.b[1]-l.a[1])<1e-6 && o.rank>=l.rank*.99),'a stick that springs from nothing, or from a thinner one');
});
