// What becomes of a street when a file of its survey does not come.
import test from 'node:test';
import assert from 'node:assert/strict';
import {RoadFacts} from './road-facts.js';
import {assumeLanes} from '../gen/roads/network.js';
import {surveyedLanes} from '../gen/roads/lane-count.js';

const origin={centerLat:35.2271,centerLon:-80.8431,mPerDegLat:111000,mPerDegLon:90700},signal=new AbortController().signal;
const street=(cls,extra={})=>({id:cls,osm:7,cls,points:[[0,0],[0,100]],box:[0,0,0,100],oneway:0,...extra});
const survey={ways:new Map([[7,{tags:{highway:'primary',lanes:'4'},hpms:null}]]),nodes:[],islands:[]};
const facts=()=>{
  const f=new RoadFacts();
  f.bucket=()=>survey;f.pave.bucket=()=>f.pave.empty; // held already: no promise
  f.trolleys=async()=>new Set([7]);
  return f;
};
const no=async()=>{throw new Error('HTTP 504');};

test('the lanes stand though the pavement inventory or the list of wires is lost',async()=>{
  for (const [name,lose] of [['pavement facts',f=>{f.pave.bucket=no;}],['trolley wires',f=>{f.trolleys=no;}]]) {
    const f=facts(),r=street('primary');
    lose(f);
    assert.deepEqual(await f.join([r],origin,signal),[name]);
    assert.deepEqual(surveyedLanes(r).lanes,[2,2],name);
  }
  assert.deepEqual(await facts().join([street('primary')],origin,signal),[]);
});

test('without its lanes a main street in town is not one lane each way, and a survey that came is not overruled',async()=>{
  const f=facts(),town=Array.from({length:12},(_,i)=>({area:600,box:[10,i*8,30,i*8+6]}));
  f.bucket=no;
  const roads=[street('primary'),street('secondary',{oneway:1}),street('residential'),street('primary',{link:true})];
  assert.deepEqual(await f.join(roads,origin,signal),['road facts']);
  assumeLanes(roads,town);
  assert.deepEqual(roads.map(r=>surveyedLanes(r)?.lanes ?? null),[[2,2],[2,0],null,null]);
  const country=[street('primary')];
  assumeLanes(country,[]);
  assert.equal(surveyedLanes(country[0]),null);
  const told=[street('primary',{facts:{known:{osm:true},lanes:2}})];
  assumeLanes(told,town);
  assert.deepEqual(surveyedLanes(told[0]).lanes,[1,1]);
});

test('a file is asked for again, and a tile given up does not take it from the others',async t=>{
  const real=globalThis.fetch;
  t.after(()=>{globalThis.fetch=real;});
  let asked=0;
  globalThis.fetch=async(url,{signal,cache})=>{
    asked++;
    await new Promise((done,fail)=>{setTimeout(done,20);signal?.addEventListener('abort',()=>fail(signal.reason));});
    return asked===1?new Response('',{status:504}):(assert.equal(cache,'reload'),new Response('{"shards":[]}'));
  };
  const f=new RoadFacts(),gone=new AbortController(),first=f.bucket(1,1,gone.signal),second=f.bucket(2,2,signal);
  first.catch(()=>{});
  setTimeout(()=>gone.abort(),5);
  await assert.rejects(first);
  assert.equal((await second).ways.size,0);
  assert.equal(asked,2);
});
