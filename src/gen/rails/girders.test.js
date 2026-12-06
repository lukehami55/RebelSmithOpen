import {test} from 'node:test';
import assert from 'node:assert/strict';
import {girderSpans} from '../roads/spans.js';
import {railGirders} from './girders.js';
import {SpanKit} from '../roads/span-kit.js';

// Streets beneath as [from,to] stretches of the bridge: no bent there.
const under=(...roads)=>s=>roads.some(([a,b])=>s>a && s<b)?0:1;

test('a railway over a divided highway stands on bents in the median and beyond the shoulders, on deck girders',()=>{
  const spans=girderSpans(64,under([3.5,12.5],[17.2,29.2],[34,47],[50,60]));
  const bents=spans.slice(1).map(([a])=>a);
  assert.ok(spans.every(([,,form])=>form==='deck'));
  assert.ok(bents.some(s=>s>29.2 && s<34),'a bent in the median');
  for (const s of bents) assert.ok(![[3.5,12.5],[17.2,29.2],[34,47],[50,60]].some(([a,b])=>s>a && s<b));
  assert.ok(Math.max(...spans.map(([a,b])=>b-a))<=34);
});

test('only a gap no bent can shorten takes a truss',()=>{
  const spans=girderSpans(90,under([15,75]));
  assert.deepEqual(spans.filter(([,,f])=>f==='truss').length,1);
  assert.ok(spans.filter(([,,f])=>f==='deck').every(([a,b])=>b-a<=34));
  assert.ok(girderSpans(40,under()).every(([,,f])=>f==='deck'));
});

test('girders are built from end to end, and every bent stands clear of the street beneath',()=>{
  const pts=[];
  for (let s=0;s<=60;s+=3) pts.push({x:s,z:0,y:8,dx:1,dz:0,s});
  const road={points:[[30,-50],[30,50]],half:6,box:[30,-50,30,50]};
  const kit=new SpanKit(()=>true,()=>0,{roads:[road]}),colliders=[];
  const spans=railGirders(kit,{id:'t',pts,length:60,left:2.85,right:2.85,rail:true},{colliders});
  assert.equal(spans[0][0],0);assert.equal(spans.at(-1)[1],60);
  for (const [s] of spans.slice(1)) assert.ok(Math.abs(s-30)>6.5);
  assert.ok(kit.colliders.some(c=>c.kind==='pier'));
  assert.ok(colliders.some(c=>c.kind==='girder'));
});

test('a long viaduct stands on piers about every 30 m, with a longer span only where nothing may stand',async ()=>{
  const {viaductSpans}=await import('../roads/spans.js');
  const all=viaductSpans(300,()=>1);
  assert.equal(all.length,10);assert.ok(all.every(([a,b,f])=>Math.abs(b-a-30)<1e-9 && f==='deck'));
  const over=viaductSpans(300,s=>s<130 || s>175?1:0),long=over.map(([a,b])=>b-a);
  assert.ok(Math.max(...long)>40 && Math.max(...long)<100 && over.every(([,,f])=>f==='deck'),String(long));
});
test('a long viaduct mapped from ground to ground rises at its grade to street clearance, and is only ever raised',async ()=>{
  const {liftViaduct}=await import('./plan.js');
  const pts=Array.from({length:134},(_,i)=>({s:i*3,y:.04,ground:0})),L=399;
  assert.ok(liftViaduct(pts,L,'light_rail',null));
  assert.ok(pts[0].y<.1 && pts.at(-1).y<.3);
  assert.ok(Math.abs(pts[67].y-8)<1e-6,'clears a street in the middle');
  for (let i=1;i<pts.length;i++) assert.ok(Math.abs(pts[i].y-pts[i-1].y)<=.05*3+1e-9,'no steeper than its grade');
  const high=Array.from({length:134},(_,i)=>({s:i*3,y:12,ground:0}));
  assert.equal(liftViaduct(high,L,'light_rail',null),false);
});
