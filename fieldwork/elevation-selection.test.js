import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chooseElevation} from './elevation-selection.js';

const active=()=>new AbortController().signal;
const fill=(record,label,heights)=>{
  record.heights.set(heights);
  record.used.push(label);
};
const pending=signal=>new Promise((_,reject)=>{
  signal.throwIfAborted();
  signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
});

test('a fast complete fine survey avoids requesting a coarse survey',async()=>{
  const answer=await chooseElevation(2,active(),record=>fill(record,'1 m',[151,152]),
    ()=>assert.fail('coarse survey should not start'),{coarseDelay:60});
  assert.deepEqual([...answer.heights],[151,152]);
  assert.deepEqual(answer.used,['1 m']);
});

test('a complete fallback ends the fine wait and cancels the unfinished read',async()=>{
  let surveySignal;
  const result=await chooseElevation(2,active(),(record,signal)=>{
    surveySignal=signal;
    record.heights[0]=300;
    return pending(signal);
  },record=>fill(record,'≈10 m',[17,18]),{coarseDelay:0,fineWindow:0});
  assert.equal(surveySignal.aborted,true);
  assert.deepEqual([...result.heights],[17,18]);
  assert.deepEqual(result.used,['≈10 m']);
  assert.match(result.errors[0],/preference window/);
});

test('fine coverage that finishes during the fallback window stays preferred',async()=>{
  let release;
  const waiting=new Promise(resolve=>{release=resolve;});
  const result=await chooseElevation(2,active(),async record=>{
    await waiting;
    fill(record,'1 m',[527,529]);
  },record=>{
    fill(record,'≈10 m',[529,528]);
    release();
  },{coarseDelay:0,fineWindow:200});
  assert.deepEqual([...result.heights],[527,529]);
  assert.deepEqual(result.used,['1 m']);
});

test('coarser coverage fills only the holes in a finished fine survey',async()=>{
  const result=await chooseElevation(3,active(),record=>fill(record,'1 m',[49,NaN,51]),record=>
    fill(record,'≈10 m',[46,50,NaN]),{coarseDelay:0,fineWindow:0});
  assert.deepEqual([...result.heights],[49,50,51]);
  assert.deepEqual(result.used,['1 m','≈10 m']);
});

test('a reset cancels both active survey reads',async()=>{
  const parent=new AbortController();
  const reads=[];
  let started;
  const both=new Promise(resolve=>{started=resolve;});
  const read=(_,signal)=>{
    reads.push(signal);
    if (reads.length===2) started();
    return pending(signal);
  };
  const terrain=chooseElevation(2,parent.signal,read,read,{coarseDelay:0});
  await both;
  parent.abort();
  await assert.rejects(terrain,{name:'AbortError'});
  assert.ok(reads.every(signal=>signal.aborted));
});
