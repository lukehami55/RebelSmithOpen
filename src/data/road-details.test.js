import test from 'node:test';
import assert from 'node:assert/strict';
import {RoadFacts} from './road-facts.js';
import {readWays,applyTunnelFacts} from './roads.js';
import {frameOf} from './frame.js';
import {roadFinish} from '../gen/roads/finish.js';

const {origin}=frameOf(40,-90);
async function joined(flags=[],extra={}) {
  const tags={class:'residential',sources:[{provider:'osm',record_id:'w42@1'}],road_flags:flags,...extra};
  const segment={id:'a',whole:true,kept:true,chains:[{points:[[0,0],[150,0]]}],tags};
  const v=readWays(new Map([['a',segment]]),origin,[-32,-32,256,256]);
  const facts=new RoadFacts();
  facts.trolleys=async()=>new Set();
  facts.bucket=async()=>({ways:new Map([[42,{tags:{tunnel:'yes',surface:'brick',embankment:'yes'}}]])});
  await facts.join(v.roads,origin,new AbortController().signal);
  applyTunnelFacts(v);
  return v;
}

test('a packed way can supply a bore without Overture tunnel flags or source_tags',async()=>{
  const {roads,tunnels}=await joined();
  assert.equal(roads.length,0);
  assert.equal(tunnels.length,1);
  assert.equal(tunnels[0].complete,true);
  assert.equal(tunnels[0].passage,false);
  assert.equal(tunnels[0].facts.tags.embankment,'yes');
  assert.equal(roadFinish(tunnels[0]),5);
});

test('a packed tunnel resolves a short passage without swallowing the rest of the way',async()=>{
  const {roads,tunnels}=await joined([{between:[.3,.7],values:['is_tunnel']}]);
  assert.deepEqual(roads.map(r=>[r.from,r.to]),[[0,.3],[.7,1]]);
  assert.deepEqual(tunnels.map(r=>[r.from,r.to]),[[.3,.7]]);
});

test('a mapped bridge is never turned into a tunnel by the way join',async()=>{
  const {roads,tunnels}=await joined([{values:['is_bridge']}]);
  assert.equal(roads.length,1);
  assert.equal(tunnels.length,0);
});
