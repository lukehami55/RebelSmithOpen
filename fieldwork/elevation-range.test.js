import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ElevationSource} from './elevation.js';
import {elevationBytes,elevationRange,rangeReadQueue} from './elevation-range.js';

const url='https://example.test/terrain.tif';
const signal=new AbortController().signal;
const request={Range:'bytes=2-5'};

test('3DEP accepts validated ranges and browser responses with unexposed Content-Range',async t=>{
  const response=t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array([4,5]),{
    status:206,headers:{'Content-Range':'bytes 2-3/4'},
  }));
  const amounts=[];
  const count=(kind,n)=>amounts.push([kind,n]);
  const tail=await elevationRange(url,request,signal,count);
  assert.deepEqual(new Uint8Array(await tail.getData()),new Uint8Array([4,5]));

  response.mock.mockImplementation(async()=>new Response(new Uint8Array([1,2,3,4]),{status:206}));
  const hiddenRange=await elevationRange(url,request,signal,count);
  assert.equal((await hiddenRange.getData()).byteLength,4);
  assert.deepEqual(amounts,[['elevation',2],['elevation',4]]);
});

test('3DEP rejects incorrect or unbounded replies before passing them into the TIFF decoder',async t=>{
  let bodyCancelled=false;
  const response=t.mock.method(globalThis,'fetch',async()=>new Response(new ReadableStream({
    cancel(){bodyCancelled=true;},
  }),{status:200}));
  await assert.rejects(elevationRange(url,request,signal,()=>{}),/HTTP 200/);
  assert.equal(bodyCancelled,true);

  response.mock.mockImplementation(async()=>new Response(new Uint8Array(4),{
    status:206,headers:{'Content-Range':'bytes 0-3/16'},
  }));
  await assert.rejects(elevationRange(url,request,signal,()=>{}),/different byte range/);

  response.mock.mockImplementation(async()=>new Response(new Uint8Array(3),{status:206}));
  await assert.rejects(elevationRange(url,request,signal,()=>{}),/incomplete/);
});

test('3DEP recovers a transient HTTP failure and a short range with one retry each',async t=>{
  for (const first of [new Response(null,{status:503}),new Response(new Uint8Array(3),{status:206})]) {
    const attempts=[];
    const fetch=t.mock.method(globalThis,'fetch',async (url,options)=>{
      attempts.push(options);
      return attempts.length===1 ? first : new Response(new Uint8Array([2,3,4,5]),{
        status:206,headers:{'Content-Range':'bytes 2-5/16','Content-Length':'4'},
      });
    });
    const amounts=[];
    const result=await elevationRange(url,request,signal,(_,bytes)=>amounts.push(bytes));
    assert.deepEqual(new Uint8Array(await result.getData()),new Uint8Array([2,3,4,5]));
    assert.equal(attempts.length,2);
    assert.ok(attempts.every(options=>options.headers.Range===request.Range));
    assert.deepEqual(attempts.map(options=>options.cache),['default','reload']);
    assert.deepEqual(amounts,first.status===503?[4]:[3,4]);
    fetch.mock.restore();
  }
});

test('3DEP respects extended Retry-After and cancels a waiting retry',async t=>{
  let calls=0;
  const f=t.mock.method(globalThis,'fetch',async()=>{
    calls++;
    return new Response(null,{status:429,headers:{'Retry-After':'5'}});
  });
  await assert.rejects(elevationRange(url,request,signal,()=>{}),/429/);
  assert.equal(calls,1);
  const controller=new AbortController();
  f.mock.mockImplementation(async()=>{
    calls++;
    queueMicrotask(()=>controller.abort());
    return new Response(null,{status:503});
  });
  await assert.rejects(elevationRange(url,request,controller.signal,()=>{}),{name:'AbortError'});
  assert.equal(calls,2);
});

test('elevation catalog reads retry a transport interruption within one deadline',async t=>{
  let calls=0;
  t.mock.method(globalThis,'fetch',async()=>{
    if (++calls===1) throw new TypeError('Failed to fetch');
    return new Response('[]');
  });
  const amounts=[];
  const bytes=await elevationBytes(url,{signal,count:(kind,n)=>amounts.push([kind,n])},3000);
  assert.equal(new TextDecoder().decode(bytes),'[]');
  assert.equal(calls,2);
  assert.deepEqual(amounts,[['elevation',2]]);
});

test('the per-worker limit covers range bodies and skips canceled jobs',async()=>{
  const queue=rangeReadQueue(2);
  const pending=[],seen=[];
  const read=n=>()=>new Promise(resolve=>{seen.push(n);pending.push(resolve);});
  const one=queue(signal,read(1)),two=queue(signal,read(2));
  const controller=new AbortController();
  const dropped=queue(controller.signal,read(3));
  let begin;
  const began=new Promise(resolve=>{begin=resolve;});
  const four=queue(signal,()=>{
    begin();
    return read(4)();
  });
  await Promise.resolve();
  assert.deepEqual(seen,[1,2]);
  controller.abort();
  await assert.rejects(dropped,{name:'AbortError'});
  pending[0]();
  await one;
  await began;
  assert.deepEqual(seen,[1,2,4]);
  pending[1]();pending[2]();
  await Promise.all([two,four]);
});

test('a failed overview window falls back to the primary survey window',async t=>{
  const source=new ElevationSource(()=>{});
  const reference={},overview={};
  t.mock.method(source,'image',async()=>({reference,overview}));
  const heights=new Float32Array([NaN]);
  const read=t.mock.method(source,'rasterWindow',async (image,_,coordinates,output)=>{
    if (image===overview) throw new Error('overview data unavailable');
    output[0]=240;
    return 1;
  });
  assert.equal(await source.raster(url,[0,0],heights,signal),1);
  assert.deepEqual(read.mock.calls.map(({arguments:args})=>args[0]),[overview,reference]);
  assert.equal(heights[0],240);
});
