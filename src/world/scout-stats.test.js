import test from 'node:test';
import assert from 'node:assert/strict';
import {createScoutStats} from './scout-stats.js';

const fakePort=()=>{const sent=[];return {sent,onmessage:null,postMessage(m) {sent.push(m);}};};

test('scout stats: asks waiting are counted in, out on answer or cancel, and nothing asked or answered changes',()=>{
  let t=0;const stats=createScoutStats({now:()=>t}),port=fakePort(),seen=[];
  const watched=stats.watch('photos',port);
  watched.onmessage=e=>seen.push(e.data);
  port.onmessage({data:{id:1,bx:0}});port.onmessage({data:{id:2,bx:1}});port.onmessage({data:{id:3,bx:2}});
  assert.equal(stats.open.photos.size,3);
  watched.postMessage({id:1,block:'b'});
  port.onmessage({data:{cancel:2}});
  assert.equal(stats.open.photos.size,1);
  assert.deepEqual(seen,[{id:1,bx:0},{id:2,bx:1},{id:3,bx:2},{cancel:2}],'every message reaches the server as it came');
  assert.deepEqual(port.sent,[{id:1,block:'b'}],'every answer leaves as it was given');
  stats.late(0,20,95);stats.late(95,20,116);
  t=1000;
  const r=stats.read();
  assert.equal(r.busyMs,75,'lateness over 2 ms counts as work');
  assert.deepEqual(r.waiting,{photos:1,lidar:0,crowns:0});
  assert.equal(r.asked.photos,3);assert.equal(r.mostWaiting.photos,3);
  assert.equal(r.samples.length,1);
});
