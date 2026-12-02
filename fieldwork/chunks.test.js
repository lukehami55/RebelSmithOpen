import test from 'node:test';
import assert from 'node:assert/strict';
import {ChunkStream} from './chunks.js';

function streamHarness() {
  const messages=[],dropped=[];
  const worker={postMessage:message=>messages.push(message)};
  const stream=new ChunkStream(worker,{},{
    base:(_,item)=>{item.complete=true;},
    error:(_,item)=>{item.failed=true;},
    drop:item=>dropped.push(item.id),
  });
  stream.reset({});
  const resolve=()=>{
    for (const id of stream.pending.keys()) stream.receive({type:'base',id});
  };
  return {stream,messages,dropped,resolve};
}

test('fast flight starts the next row early and promotes its aerial jobs on arrival',()=>{
  const {stream,messages,resolve}=streamHarness();
  stream.update(-176,0);
  resolve();
  stream.update(-176,0,{vx:85,forwardX:1,forwardZ:0,now:1000});
  const ahead=messages.filter(message=>message.prefetch);
  assert.equal(ahead.length,3);
  assert.ok(ahead.every(({bounds})=>bounds[0]===768));
  assert.equal(messages.filter(m=>m.type==='refine').length,0);
  resolve();
  stream.update(257,0,{vx:85,forwardX:1,forwardZ:0,now:6095});
  const promoted=messages.filter(m=>m.type==='refine');
  assert.deepEqual(new Set(promoted.map(m=>m.id)),new Set(ahead.map(m=>m.id)));
  assert.ok(ahead.every(({id})=>stream.chunks.get(id.split(':')[1]).complete));
  assert.ok(stream.pending.size<=3);
});

test('a diagonal approach includes the next outside corner and drops it on a reversal',()=>{
  const {stream,messages,resolve}=streamHarness();
  stream.update(30,30);
  resolve();
  stream.update(30,30,{vx:60,vz:60,now:1000});
  const corner=messages.find(message=>message.prefetch && message.id.includes(':2,2:'));
  assert.ok(corner);
  stream.update(35,35,{vx:-8,vz:-8,now:1200});
  assert.ok(messages.some(m=>m.type==='cancel' && m.id===corner.id));
  assert.ok(!stream.chunks.has('2,2'));
});

test('a brief turn back reuses only settled chunks and expires them within the memory budget',()=>{
  const {stream,messages,dropped,resolve}=streamHarness();
  stream.update(255,0,{now:1000});
  resolve();
  const settled=stream.chunks.get('-1,0');
  settled.aerialApplied=true;
  const unfinished=stream.chunks.get('-1,1');
  stream.update(257,0,{vx:25,now:1200});
  assert.equal(stream.chunks.get('-1,0'),settled);
  assert.ok(dropped.includes(unfinished.id));
  stream.update(255,0,{vx:-25,now:2300});
  assert.equal(stream.chunks.get('-1,0'),settled);
  assert.equal(messages.filter(m=>m.type==='load' && m.id.includes(':-1,0:')).length,1);
  stream.update(257,0,{now:3000});
  stream.update(257,0,{now:6901});
  assert.ok(!stream.chunks.has('-1,0'));
  assert.ok(stream.chunks.size<=15);
});
