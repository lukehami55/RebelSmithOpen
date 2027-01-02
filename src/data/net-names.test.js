import test from 'node:test';
import assert from 'node:assert/strict';

// The network worker itself, with a service whose one name is out of order.
test('a piece of the street map that one name of its bucket refuses or never brings is asked of the other, and comes',async t=>{
  const every=globalThis.setInterval;
  globalThis.self={};globalThis.setInterval=(...a)=>every(...a).unref();
  const awake=every(()=>{},1000); // the service that never answers holds nothing open
  t.after(()=>{clearInterval(awake);globalThis.setInterval=every;});
  let bad=null,how=503;
  const asked=[],real=globalThis.fetch;
  t.after(()=>{globalThis.fetch=real;});
  globalThis.fetch=(url,{signal})=>{
    const {host}=new URL(url);
    asked.push(host);
    if (host!==bad) return Promise.resolve(new Response('piece',{status:206}));
    if (how!=='never') return Promise.resolve(new Response('busy',{status:how}));
    return new Promise((_,fail)=>signal.addEventListener('abort',()=>fail(signal.reason)));
  };
  await import('./net-worker.js');
  const {byName}=await import('./net-queue.js'),{overtureUrl}=await import('./sources.js');
  const url=overtureUrl('2026-12-16.0','base'),answers=new Map(),port={postMessage(m) {if (!m.sent) answers.get(m.id)?.(m);}};
  globalThis.self.onmessage({data:{type:'client',port}});
  let id=0;
  const ask=(range,limit)=>new Promise(done=>{answers.set(++id,done);port.onmessage({data:{id,url,range,geo:null,rank:0,limit,keep:true,whole:false,elsewhere:false}});});
  for (const [what,limit] of [[503,8000],['never',300]]) for (let i=0;i<4;i++) {
    const range=`bytes=${what==='never'?9e6+i*5000:i*5000}-${i*5000+4999}`;
    how=what;bad=new URL(byName(url,range)).host;asked.length=0;
    const answer=await ask(range,limit);
    assert.equal(answer.status,206,`${what}: ${answer.error}`);
    assert.equal(asked.length,2,asked.join());
    assert.equal(asked[0],bad);assert.notEqual(asked[1],bad);
  }
});
