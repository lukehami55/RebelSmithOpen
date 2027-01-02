import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isGone,MapSource,overtureUrl,RELEASE,UnknownSource} from './sources.js';

/** A map source on a server that answers as said: status(version,n), n its how many-eth question, gives an HTTP status (200: it answers), catalogue() a name or throws. */
function source(status,catalogue) {
  const s=new MapSource(()=>{}),asked=[];
  s.readTheme=async (theme,bbox,c,url,version)=>{
    asked.push(version);
    assert.equal(url,overtureUrl(version,theme));
    const code=status(version,asked.length);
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
  return {s,asked,count:()=>catalogues,done:()=>{globalThis.fetch=real;}};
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
test('a server that is busy, or that refuses once, is no reason for another edition',async t=>{
  for (const status of [()=>503,()=>429,(_,n)=>n===2?404:503]) {
    const {s,asked,count,done}=source(status,()=>NEXT);
    t.after(done);
    await assert.rejects(quick(t,()=>s.theme('transportation',[0,0,1,1],context())),UnknownSource);
    t.mock.timers.reset();done();
    assert.deepEqual([[...new Set(asked)],count()],[[RELEASE],0]);
  }
});
test('withdrawn it gives way to the one the catalogue names, for every theme after',async t=>{
  const {s,asked,count,done}=source(version=>version===RELEASE?404:200,()=>NEXT);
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
test('every reader has the address from the one place that names it: the world, the start map, the places',async t=>{
  const S3='https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/';
  assert.equal(overtureUrl(RELEASE,'buildings'),`${S3}${RELEASE}/buildings.pmtiles`);
  const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
  for (const f of ['../ui/map.js','../ui/place-worker.js']) assert.ok(!/overturemaps\.org|amazonaws/.test(read(f)) && /overtureUrl\(release,/.test(read(f)),f);
  assert.ok(!/['"`]https:\/\/tiles\.overturemaps/.test(read('./sources.js')));
  // A whole read of a theme, down to the requests: nobody else is asked.
  const hosts=[],real=globalThis.fetch;
  t.after(()=>{globalThis.fetch=real;});
  globalThis.fetch=async url=>{hosts.push(new URL(url).host);return new Response('',{status:503});};
  await assert.rejects(quick(t,()=>new MapSource(()=>{}).theme('buildings',[-88.2,41.7,-88.19,41.71],context())),UnknownSource);
  assert.ok(hosts.length);
  assert.deepEqual([...new Set(hosts)],[new URL(S3).host]);
});
test('only a server that says there is no such file counts as one that lacks it',()=>{
  for (const m of ['HTTP 404','transportation: HTTP 410','Bad response code: 403']) assert.ok(isGone(new Error(m)),m);
  for (const m of ['HTTP 503','14/4103/5410: HTTP 500','The service did not answer in time']) assert.ok(!isGone(new Error(m)),m);
});
