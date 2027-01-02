import test from 'node:test';
import assert from 'node:assert/strict';
import {MapSource,RELEASE,UnknownSource} from './sources.js';

/** A map source on servers that answer as said: read(base,version) gives an HTTP status (200: it answers), catalogue() a name or throws. */
function source(status,catalogue) {
  const s=new MapSource(()=>{}),asked=[],bases=[];
  s.readTheme=async (theme,bbox,c,url,version)=>{
    const base=url.startsWith('https://tiles.')?0:1,code=status(base,version);
    asked.push(version);bases.push(base);
    if (code!==200) throw new Error(`${theme}: HTTP ${code}`);
    return {tiles:[{address:[14,0,0]}],errors:[],missing:[],version,zoom:14};
  };
  let catalogues=0;
  const real=globalThis.fetch;
  globalThis.fetch=async url=>{
    assert.match(String(url),/stac\.overturemaps\.org/);
    catalogues++;
    const name=catalogue?.();
    return name?new Response(JSON.stringify({latest:name})):new Response('',{status:429});
  };
  return {s,asked,bases,count:()=>catalogues,done:()=>{globalThis.fetch=real;}};
}
const context=()=>({signal:new AbortController().signal,count() {}}),NEXT='2099-01-01.0';
/** The waits between rounds are part of the rule, not of the test. */
const quick=async(t,f)=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let over=false;
  const job=f().finally(()=>{over=true;});
  job.catch(()=>{});
  while (!over) {t.mock.timers.tick(500);await new Promise(setImmediate);}
  return job;
};

test('the edition is the one the game names, and nobody is asked for it',async t=>{
  const {s,asked,count,done}=source(()=>200,()=>NEXT);
  t.after(done);
  assert.equal((await s.theme('transportation',[0,0,1,1],context())).version,RELEASE);
  assert.equal(await s.release(),RELEASE);
  assert.deepEqual([asked,count()],[[RELEASE],0]);
});
test('the store itself is asked first, and the address in front of it only when the store does not answer',async t=>{
  for (const [status,bases] of [[()=>200,[1]],[base=>base?503:200,[1,0]]]) {
    const {s,bases:tried,done}=source(status,()=>NEXT);
    t.after(done);
    assert.equal((await s.theme('buildings',[0,0,1,1],context())).version,RELEASE);
    done();
    assert.deepEqual(tried,bases);
  }
});
test('a server that is busy, or one mirror that lacks it, is no reason for another edition',async t=>{
  for (const status of [()=>503,()=>429,base=>base?404:503,base=>base?503:410]) {
    const {s,asked,count,done}=source(status,()=>NEXT);
    t.after(done);
    await assert.rejects(quick(t,()=>s.theme('transportation',[0,0,1,1],context())),UnknownSource);
    t.mock.timers.reset();done();
    assert.deepEqual([[...new Set(asked)],count()],[[RELEASE],0]);
  }
});
test('withdrawn from both mirrors it gives way to the one the catalogue names, for every theme after',async t=>{
  const {s,asked,count,done}=source((_,version)=>version===RELEASE?404:200,()=>NEXT);
  t.after(done);
  assert.equal((await quick(t,()=>s.theme('transportation',[0,0,1,1],context()))).version,NEXT);
  t.mock.timers.reset();
  const before=asked.length;
  assert.equal((await s.theme('buildings',[0,0,1,1],context())).version,NEXT);
  assert.deepEqual([asked.slice(before),count(),await s.knownRelease()],[[NEXT],1,NEXT]);
});
test('withdrawn, and the catalogue silent: unknown, and it is not asked by every tile',async t=>{
  const {s,count,done}=source(()=>404,null);
  t.after(done);
  await assert.rejects(quick(t,()=>s.theme('transportation',[0,0,1,1],context())),UnknownSource);
  const first=count();
  t.mock.timers.reset();
  await assert.rejects(quick(t,()=>s.theme('buildings',[0,0,1,1],context())),UnknownSource);
  assert.ok(first>0);
  assert.equal(count(),first);
});
