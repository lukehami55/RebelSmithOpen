import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Turns} from './turns.js';
import {madeUpTile,rehearse} from './rehearsal.js';

test('every kit builds the made-up town, so that all of them have been met',{timeout:120000},async()=>{
  const {loadEngine}=await import('../gen/streets2/engine.js');
  await loadEngine(await readFile(new URL('../../public/assets/streets/osm2streets-251002.wasm',import.meta.url)));
  const {kits}=await import('./kits.js'),{groundSteps}=await import('../gen/ground/index.js'),called=[],turns=new Turns();
  // As in the worker, but an error is not kept quiet here.
  const watched=kits.map(kit=>({...kit,generate:kit.generate && (tile=>{const part=kit.generate(tile);called.push([kit.name,(part.meshes?.length ?? 0)+(part.instances?.length ?? 0)]);return part;})}));
  let made=null;
  assert.equal(await rehearse({kits:watched,turns,steps:groundSteps,over:()=>false,finish(meshes,tile) {made={meshes,tile};}}),true);
  assert.deepEqual(called.map(([name])=>name),kits.filter(k=>k.generate).map(k=>k.name));
  const out=Object.fromEntries(called);
  for (const name of ['buildings','yards','vegetation','props','streetscape','recreation']) assert(out[name]>0,name+' makes nothing');
  assert(made.meshes.length>20);
  assert(made.tile.parking.stalls.length>20);
  assert.equal(turns.running,null);
});
test('a real place ends it within one piece, and the turn is given back',async()=>{
  const turns=new Turns(),log=[];
  let asked=false;
  const busy=ms=>{for (const t=performance.now();performance.now()-t<ms;);};
  const kits=[{name:'one',plan() {busy(45);log.push('one');asked=true;}},{name:'two',plan() {log.push('two');}}];
  assert.equal(await rehearse({kits,turns,steps:function* () {log.push('ground');},over:()=>asked,finish() {log.push('finish');}}),false);
  assert.deepEqual(log,['one']);
  assert.equal(turns.running,null);
});
test('a tile that has its sources goes first',async()=>{
  const turns=new Turns(),log=[];
  let real=null;
  const kits=[{name:'one',plan() {log.push('one');for (const t=performance.now();performance.now()-t<45;);real=turns.take({tx:0,tz:0}).then(()=>{log.push('real');turns.give(turns.running);});}},{name:'two',plan() {log.push('two');}}];
  await rehearse({kits,turns,steps:function* () {return {meshes:[]};},over:()=>false,finish() {}});
  await real;
  assert.deepEqual(log,['one','real','two']);
});
test('the town is the same every time, and all of its names are its own',()=>{
  const a=madeUpTile(),b=madeUpTile();
  assert.deepEqual(a.vectors,b.vectors);
  assert.deepEqual(a.imageBlocks[0].rgb,b.imageBlocks[0].rgb);
  for (const list of Object.values(a.vectors)) if (Array.isArray(list)) for (const {id} of list) if (id!==undefined) assert.match(String(id),/^rehearsal-/);
});
