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
  facts.pave.bucket=async()=>null;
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

test('a wider bridge crossing keeps a daylight road only when terrain lacks sustained cover',()=>{
  const make=(id,points,tags)=>[id,{id,whole:true,kept:true,chains:[{points}],tags}];
  const read=height=>{
    const road=make('road',[[-50,0],[50,0]],{class:'primary',road_flags:[{between:[.25,.75],values:['is_tunnel']}]});
    const bridge=make('deck',[[0,-15],[0,15]],{class:'primary',road_flags:[{values:['is_bridge']}]});
    const v=readWays(new Map([road,bridge]),origin,[-60,-60,60,60]);
    applyTunnelFacts(v,height);
    return v;
  };
  const open=read(x=>10+x*.05);
  assert.equal(open.tunnels.length,0);
  assert.ok(open.roads.some(r=>r.passage && !r.tunnel));
  assert.equal(read(x=>Math.abs(x)<16?20:10).tunnels.length,1);
});

test('a short tunnel beneath a mapped rail deck stays open between daylight approaches',()=>{
  const make=(id,points,tags)=>[id,{id,whole:true,kept:true,chains:[{points}],tags}];
  const road=make('road',[[-40,0],[40,0]],{class:'primary',road_flags:[{between:[.375,.625],values:['is_tunnel']}]});
  const read=points=>readWays(new Map([road,make('rail',points,{subtype:'rail',class:'standard_gauge',rail_flags:[{values:['is_bridge']}]})]),origin,[-50,-50,50,50]);
  const v=read([[0,-8],[0,8]]);
  assert.equal(v.tunnels.length,0);
  assert.equal(v.roads.length,3);
  assert.equal(v.roads[1].passage,true);
  v.roads[1].facts={tags:{tunnel:'yes'}};
  applyTunnelFacts(v);
  assert.equal(v.tunnels.length,0);
  assert.equal(read([[-10,1],[10,1]]).tunnels.length,1);
});
