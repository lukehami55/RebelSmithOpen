import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlaces} from './places.js';
import {createExterior,patter} from './exterior.js';

const eye={x:254,y:1.5,z:32,fx:0,fz:1};

test('a shop across a tile boundary follows footfall, removal and unloading',()=>{
  const f={kind:'retail',id:'s',door:{x:258,z:32}},home={kind:'house',door:{x:254,z:32}};
  let tile={meta:{buildings:{frontage:[home,f]}}},hour=13;
  const world={tileAt:x=>x>=256?tile:null,groundAt:()=>({y:0}),destroyed:new Set()};
  const read=createPlaces(world,()=>hour),shop=()=>read(.25,eye,{}).shop;
  const day=shop().level;
  assert.ok(day>0 && shop().pan<0);
  hour=21;
  assert.ok(shop().level>0 && shop().level<day);
  hour=2;
  assert.equal(shop().level,0);
  hour=13;world.destroyed.add('b:s');
  assert.equal(shop().level,0);
  world.destroyed.clear();
  assert.equal(read(.25,{...eye,y:50},{}).shop.level,0);
  assert.equal(shop().level,day);
  tile=null;
  assert.equal(shop().level,0);
});

test('the bank follows water direction, suppresses pools and ice, and throttles water lookups',()=>{
  let calls=0;
  const water={y:0,depth:3,ice:0},read=createPlaces({waterAt(x){calls++;return x<252?water:null;}});
  const bank=read(.01,eye,{}).water;
  assert.ok(bank.pan>0 && bank.level>0);
  assert.ok(read(.01,{...eye,fz:-1},{}).water.pan<0);
  assert.equal(calls,17);
  water.ice=.05;
  assert.equal(read(.25,eye,{}).water.level,0);
  water.ice=0;water.pool=true;
  assert.equal(read(.25,eye,{}).water.level,0);
  water.pool=false;
  assert.equal(read(.01,{...eye,x:1200},{}).water.level,0);
});

test('empty tracks are quiet, a stopped train idles, and wheel noise follows the tail',()=>{
  const trip={x:295,y:0,z:32,head:305,start:100,end:600,speed:10,list:[{s:0,x:0,y:0,z:32},{s:610,x:610,y:0,z:32}]};
  const trains={trip,length:88},read=createPlaces(),sample=()=>read(.016,eye,{trains});
  assert.ok(sample().motor.pan<0 && sample().rail.level>sample().motor.level);
  trip.speed=0;
  assert.ok(sample().motor.level>0 && sample().rail.level===0);
  trip.speed=10;trip.x=195;trip.head=205;
  assert.ok(sample().motor.pan>0 && sample().rail.pan>0);
  trains.trip=null;
  assert.equal(sample().motor.level+sample().rail.level,0);
});

test('the cabin and overhead decks damp exterior audio even in clear weather',()=>{
  let height=0;
  const read=createPlaces({groundAt:()=>({y:height,surface:'road'})}),mix=st=>({...read(.25,eye,st)});
  const clear=mix({}),inside=mix({inCar:true}),shelter=mix({shelter:1});
  assert.ok(inside.gain<clear.gain && inside.cutoff<shelter.cutoff && shelter.cutoff<clear.cutoff);
  assert.equal(mix({rain:.3,shelter:.6}).rain,.3,'local rain is already sheltered');
  height=8;
  assert.equal(mix({}).cutoff,shelter.cutoff);
  assert.equal(read(.25,{...eye,y:9.5},{}).cutoff,clear.cutoff);
});

test('rain, shelter and recovery reuse a bounded graph and fade inactive voices to silence',()=>{
  const param=()=>({value:0}),node=()=>({gain:param(),pan:param(),frequency:param(),connect(n){return n;}});
  const ctx={sampleRate:24000,createGain:node,createStereoPanner:node};
  const sources=[],buffers=new Map([['pink','noise'],['on','engine']]);
  const kit=createExterior({ctx,game:node(),filter:node,buffers,buffer:(key,make)=>{
    if (!buffers.has(key)) buffers.set(key,make());
    return buffers.get(key);
  },set:(p,v)=>{assert.ok(Number.isFinite(v));p.value=v;},loop:(source,to)=>{
    const v={source,to,s:{playbackRate:param()},g:node()};
    sources.push(v);return v;
  }});
  const update=st=>kit.update(.016,eye,{time:2,...st});
  update({});
  assert.equal(sources.length,0);
  update({rain:1,wet:.1});
  assert.equal(sources.length,2);
  assert.ok(sources.every(v=>v.g.gain.value>0));
  const data=buffers.get('drops');
  assert.deepEqual(data,patter(ctx.sampleRate));
  assert.ok(data.some(v=>Math.abs(v)>.1) && data.every(v=>Math.abs(v)<1));
  update({rain:0,wet:1,shelter:1});
  assert.ok(sources.every(v=>!v.g.gain.value));
  for (let i=0;i<50;i++) {
    const traffic=Array.from({length:60},(_,k)=>({mode:'drive',x:eye.x+k-30,z:eye.z,y:0,v:12}));
    update({rain:1,wet:.8,traffic});
  }
  assert.equal(sources.length,9,'two rain loops, one wash, three motor/tread pairs');
  assert.equal(sources.filter(v=>v.source==='engine' && v.g.gain.value>0).length,3);
  update({});
  assert.ok(sources.every(v=>!v.g.gain.value));
});
