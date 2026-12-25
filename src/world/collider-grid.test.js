import test from 'node:test';
import assert from 'node:assert/strict';
import {colliderGrid,refiled} from './collider-grid.js';
import {rng} from '../core/rng.js';

test('a grid brought up to date holds, bin by bin and in the same order, what one made anew holds',()=>{
  const R=rng(9),bounds=[0,0,256,256],one=()=>({type:'cylinder',x:R()*280-12,z:R()*280-12,r:R()<.1?20:.5});
  const list=Array.from({length:900},one),spill=new Set(Array.from({length:12},one));
  let grid=colliderGrid(list,spill,bounds);
  for (let turn=0;turn<400;turn++) {
    const what=R();
    if (what<.7) for (let k=0;k<R()*14;k++) list.push(one());
    if (what>.3) for (let k=0;k<R()*9 && list.length;k++) list.splice(Math.floor(R()*list.length),1);
    if (R()<.15) spill.add(one());
    if (R()<.1) spill.delete([...spill][0]);
    if (R()<.05) list.push(...list.splice(3,5));
    if (R()<.03) list.splice(0,300);
    if (R()<.05 && list.length) {const c=list[Math.floor(R()*list.length)];c.x=R()*250;c.box=null;}
    // As the world asks it to: no colliders reach in, none at all.
    const from=turn%50===49?undefined:spill;
    grid=refiled(grid,list,from,bounds);
    const anew=colliderGrid(list,from,bounds);
    for (let k=0;k<256;k++) assert.deepEqual(grid[k] ?? [],anew[k] ?? [],`turn ${turn}, bin ${k}`);
    assert.deepEqual(grid.own,anew.own);
  }
  assert.equal(refiled(null,[],undefined,bounds).every(b=>b===null),true);
});
