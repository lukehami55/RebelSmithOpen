import test from 'node:test';
import assert from 'node:assert/strict';
import {MapSource,UnknownSource} from './sources.js';
import {loadVectors} from './vectors.js';
import {UNKNOWN,agreedPhoto} from './imagery-store.js';
import {ElevationBlocks} from './elevation-blocks.js';
import {computeWorldOrigin,geoBounds} from './geography.js';

const context=(extra={})=>({signal:new AbortController().signal,count(){},...extra});
/** A map source whose tiles answer as `answers(call,x,y)` says. */
function source(answers) {
  const s=new MapSource(()=>{}),calls=[];
  s.releaseName='2026-01-01.0';
  s.readTheme=async (theme,bbox,c,url,version,retry)=>{
    const want=retry?.missing ?? [[2,1],[1,1],[1,0]],tiles=[],errors=[],missing=[],n=calls.push({theme,url,version,asked:want.length});
    for (const [x,y] of want) {
      if (answers(n,x,y)) tiles.push({address:[14,x,y]});else {missing.push([x,y]);errors.push(`${theme}: HTTP 503`);}
    }
    return {tiles,errors,missing,version,zoom:14};
  };
  return {s,calls};
}
// The waits between rounds are part of the rule, not of the test.
const quick=(t,f)=>{t.mock.timers.enable({apis:['setTimeout']});const job=f(),step=async()=>{for (let i=0;i<400;i++) {t.mock.timers.tick(500);await new Promise(setImmediate);}};return Promise.race([job,step().then(()=>job)]);};

test('what did not answer is asked for again, and only that',async t=>{
  const {s,calls}=source((n,x)=>n>2 || x===1);
  const out=await quick(t,()=>s.theme('transportation',[0,0,1,1],context()));
  assert.equal(out.missing.length,0);
  assert.deepEqual(calls.map(c=>c.asked),[3,1,1]);
  assert.deepEqual(out.tiles.map(q=>q.address.slice(1).join()),['1,0','1,1','2,1'],'in one order, whichever came first');
});
test('a theme that never answers whole is unknown, not partial',async t=>{
  const {s,calls}=source((n,x)=>x===1);
  await assert.rejects(quick(t,()=>s.theme('transportation',[0,0,1,1],context())),UnknownSource);
  assert.equal(new Set(calls.map(c=>c.version)).size,1,'another release is another world');
});
test('after the stated limit the partial answer is given, and says what it lacks',async t=>{
  const {s}=source((n,x)=>x===1);
  const out=await quick(t,()=>s.theme('transportation',[0,0,1,1],context({allow:true})));
  assert.deepEqual(out.missing,[[2,1]]);
  assert.ok(out.errors.length);
});
test('an archive whose header failed is opened afresh',async t=>{
  const {s}=source(()=>true);
  let n=0;
  const read=s.readTheme;
  s.readTheme=async (...a)=>{s.archives.set(a[3],'stale');if (++n<3) throw new Error('timed out');return read(...a);};
  await quick(t,()=>s.theme('buildings',[0,0,1,1],context()));
  assert.equal(s.archives.size,1);
});
test('no tile is made without its streets',async()=>{
  const origin=computeWorldOrigin(45,-93),bounds=[0,0,256,256],padded=[-64,-64,320,320];
  const map={theme:async name=>{if (name==='transportation') throw new UnknownSource('transportation: refused');return {tiles:[],errors:[],missing:[]};}};
  await assert.rejects(loadVectors(map,bounds,padded,origin,geoBounds(padded,origin),context()),/transportation/);
  const spare=await loadVectors(map,bounds,padded,origin,geoBounds(padded,origin),context({allow:true}));
  assert.ok(spare.errors.some(e=>/transportation/.test(e)));
});
test('a photograph that fails is unknown until it is given up',async()=>{
  const signal=new AbortController().signal,fail=async()=>{throw new Error('HTTP 500');};
  await assert.rejects(agreedPhoto('x',fail,signal),/500/);
  assert.equal(await agreedPhoto('x',fail,signal,()=>true),UNKNOWN);
  assert.equal(await agreedPhoto('empty',async()=>null,signal,()=>true),null,'nothing there is an answer');
});
test('ground comes from what is published, not from what answers first',async()=>{
  const origin=computeWorldOrigin(45,-93),calls=[];
  const blocks=new ElevationBlocks({seamless:async coords=>{calls.push('seamless');return new Float32Array(coords.length/2).fill(7);}},{stored:false});
  const b=await blocks.block(0,0,origin,new AbortController().signal);
  assert.equal(b.source,'seamless 1 m');
  assert.ok(Math.abs(b.heights[100]-7)<.01);
  await blocks.block(1,1,origin,new AbortController().signal);
  assert.equal(calls.length,1,'four blocks share a sheet');
});
