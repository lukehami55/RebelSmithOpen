import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from './world.js';

/** As much of a world as help() looks at. */
function world({missed=6,awaited=20,helpers=4}={}) {
  const w=Object.create(World.prototype),post=[],worker=i=>({i,postMessage(m) {post.push([i,m.type,m.key]);}});
  const only=new Set(Array.from({length:awaited},(_,i)=>`${i},0`));
  Object.assign(w,{workers:Array.from({length:6},(_,i)=>worker(i)),core:6,helpers,missed,helped:false,settings:{type:'reset'},tiles:new Map(),pending:new Map(),leaving:[],cancels:[],told:{},
    generation:{enlist(n) {for (let i=0;i<n;i++) w.workers.push(worker(6+i));},dismiss() {this.asked=(this.asked ?? 0)+1;}}});
  return {w,only,post};
}
test('helpers come once, and only when more tiles must be made than there are workers',()=>{
  const {w,only}=world();
  w.help(true,only);
  assert.equal(w.workers.length,10);
  assert.equal(w.told,null); // they have not heard where the player is
  w.help(true,only);
  assert.equal(w.workers.length,10);
  for (const o of [{missed:5},{awaited:6},{helpers:0}]) {const {w,only}=world(o);w.help(true,only);assert.equal(w.workers.length,6);}
  const few=world({awaited:8});
  few.w.help(true,few.only);
  assert.equal(few.w.workers.length,8);
  const play=world();
  play.w.help(false,null);
  assert.equal(play.w.workers.length,6);
});
test('when nobody waits any more they get to finish a tile they build, and nothing else',()=>{
  const {w,only,post}=world();
  w.help(true,only);
  w.pending.set('1,0',{key:'1,0',worker:7,stage:'build',tx:1,tz:0,at:0});
  w.pending.set('2,0',{key:'2,0',worker:8,stage:'fetch',tx:2,tz:0,at:0});
  w.pending.set('3,0',{key:'3,0',worker:2,stage:'fetch',tx:3,tz:0,at:0});
  w.leaving.push({key:'4,0',worker:9,at:0},{key:'5,0',worker:1,at:0});
  w.help(false,null);
  assert.deepEqual([...w.pending.keys()],['1,0','3,0']);
  assert.deepEqual(post,[[8,'cancel','2,0'],[9,'cancel','4,0']]);
  assert.deepEqual(w.leaving.map(l=>l.worker),[1]);
  assert.equal(w.generation.asked,1);
});
