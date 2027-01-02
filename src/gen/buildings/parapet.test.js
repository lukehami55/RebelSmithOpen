import test from 'node:test';
import assert from 'node:assert/strict';
import {parapet,parapetPieces} from './parapet.js';
import {WALL} from './style.js';
import {Sink} from './mesh.js';

const E={F:(s,y,o)=>[s,y,o]};
const front=o=>({look:'plain',code:WALL.brick,colour:[.4,.2,.15],trim:[.8,.78,.7],rise:0,crest:false,paneled:false,...o});
const draw=(f,o)=>{
  const sink=new Sink(),done=parapet(sink,E,0,o.w ?? 8,f,{y0:4.4,top:7.6,seed:1,bays:[[0,o.w ?? 8]],...o}),P=[];
  for (const b of sink.buffers.values()) for (let i=0;i<b.count;i++) P.push([b.p[i*3],b.p[i*3+1],b.p[i*3+2]]);
  return {done,P};
};

test('the pieces over a shop come as often as on photographs, by what the wall is of',()=>{
  const N=6000,bare={};
  for (const [name,code,want] of [['brick',WALL.brick,{lights:.14,panel:.23,course:.45,corbel:.14,stone:.23,caps:.23}],['plaster',WALL.stucco,{lights:.21,panel:.05,course:.37}],['boards',WALL.batten,{course:.17}]]) {
    const n={};let none=0;
    for (let s=0;s<N;s++) {const q=parapetPieces({code},s*7919);let any=0;for (const [k,v] of Object.entries(q)) if (v) {n[k]=(n[k] ?? 0)+1;any=1;}if (!any) none++;}
    for (const k of new Set([...Object.keys(want),...Object.keys(n)])) assert.ok(Math.abs((n[k] ?? 0)/N-(want[k] ?? 0))<.025,`${name} ${k} ${n[k]/N}`);
    bare[name]=none/N;
  }
  // Counted: nothing at all on .23 of the brick, .47 of the plaster and .83 of the other fronts.
  assert.ok(Math.abs(bare.brick-.23)<.07 && Math.abs(bare.plaster-.47)<.05 && Math.abs(bare.boards-.83)<.03,JSON.stringify(bare));
});

test('they stay on their wall, between the sign and the crown, and off a wall too low for them',()=>{
  const seen=new Set();
  for (let seed=0;seed<160;seed++) for (const look of ['plain','pier','bracket','stucco']) for (const [w,top] of [[4,5.6],[8,7.6],[22,9.4]]) {
    const {done,P}=draw(front({look,code:look==='stucco'?WALL.stucco:WALL.brick}),{seed,w,top});
    for (const k of Object.keys(done)) seen.add(k);
    for (const [s,y,o] of P) {
      assert.ok(s>=-.05 && s<=w+.05 && y>=4.3 && o<.3,`${look} ${seed} ${[s,y,o]}`);
      if (!done.caps) assert.ok(y<top-.2,`${look} ${seed} in the crown at ${y} of ${top}`);
    }
  }
  assert.deepEqual([...seen].sort(),['caps','corbel','course','lights','panel','stone']);
  for (let seed=0;seed<50;seed++) assert.equal(draw(front({}),{seed,top:5.1}).P.length,0);
  // Clear of the small panel some crowns have at 1.15 m under the edge.
  for (let seed=0;seed<80;seed++) for (const look of ['plain','pier','stonefront']) {const {done,P}=draw(front({look,paneled:true}),{seed});if (!done.caps) for (const q of P) assert.ok(q[1]<7.6-1.15,`${look} ${seed} ${q[1]}`);}
  // The blocks of a corbel row hang from a band that runs over all of them.
  let rows=0;
  for (let seed=0;seed<200;seed++) {const {done,P}=draw(front({}),{seed});if (!done.corbel) continue;rows++;const low=Math.max(...P.filter(q=>Math.abs(q[2]-.11)<1e-4).map(q=>q[1])),on=P.filter(q=>Math.abs(q[2]-.13)<1e-4 && Math.abs(q[1]-low)<1e-4).map(q=>q[0]);assert.ok(Math.min(...on)<.5 && Math.max(...on)>7.5,`${seed} ${on}`);}
  assert.ok(rows>10);
  // No high brick wall is left bare, of plaster half are.
  const bare=(code,look)=>{let n=0;for (let seed=0;seed<400;seed++) n+=!Object.values(draw(front({code,look}),{seed,top:7.8}).done).some(Boolean);return n/400;};
  assert.equal(bare(WALL.brick,'pier'),0);assert.ok(Math.abs(bare(WALL.stucco,'stucco')-.5)<.1);
  for (const look of ['adobe','mission','deco']) assert.equal(draw(front({look}),{}).done,null);
});
