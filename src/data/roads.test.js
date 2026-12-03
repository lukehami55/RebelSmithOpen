import test from 'node:test';
import assert from 'node:assert/strict';
import {clipLine,dividePieces,loadSegments,readWays,withJoints} from './roads.js';
import {lengthOf} from '../core/line.js';

const tags=extra=>({id:'s',subtype:'road',class:'motorway',connectors:JSON.stringify([{connector_id:'aaaa-1',at:0},{connector_id:'bbbb-2',at:.5},{connector_id:'cccc-3',at:1}]),...extra});

test('only the part of a way that is a bridge becomes one',()=>{
  const pieces=dividePieces('s',tags({road_flags:JSON.stringify([{between:[.4,.6],values:['is_bridge']}]),level_rules:JSON.stringify([{value:1,between:[.4,.6]}])}),[[0,0],[1000,0]]);
  assert.deepEqual(pieces.map(p=>[p.bridge,p.level,Math.round(lengthOf(p.points))]),[[false,0,400],[true,1,200],[false,0,400]]);
  // Consecutive pieces share the joint between them, and the connector on the deck survives.
  assert.equal(pieces[0].joints.at(-1).key,pieces[1].joints[0].key);
  assert.equal(pieces[1].joints.length,3);
});

test('a one-way rule with other conditions is not a one-way street',()=>{
  const [plain]=dividePieces('s',tags({access_restrictions:JSON.stringify([{access_type:'denied',when:{heading:'backward',during:'Mo-Fr'}}])}),[[0,0],[100,0]]);
  const [one]=dividePieces('s',tags({access_restrictions:JSON.stringify([{access_type:'denied',when:{heading:'backward'}}])}),[[0,0],[100,0]]);
  assert.equal(plain.oneway,0);
  assert.equal(one.oneway,1);
});

test('joints land on a near vertex or make one',()=>{
  const {points,joints}=withJoints([[0,0],[50,0],[100,0]],[{s:50.3,key:'near'},{s:70,key:'new'}]);
  assert.equal(points.length,4);
  assert.deepEqual(joints.map(j=>points[j.i]),[[50,0],[70,0]]);
});

test('clipped halves of a line meet exactly once on a seam',()=>{
  const line=[[45,-93.02],[45,-92.98]],west=clipLine(line,[-93.1,44.9,-93,45.1]),east=clipLine(line,[-93,44.9,-92.9,45.1]);
  assert.deepEqual(west[0].at(-1),[45,-93]);
  assert.deepEqual(east[0][0],[45,-93]);
});

test('a way cut by a map tile border is completed from the next tile',async()=>{
  const origin={centerLat:45,centerLon:-93,mPerDegLat:111131,mPerDegLon:78846},n=2**14;
  const X=lon=>(lon+180)/360*n,Y=lat=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n;};
  const y=Math.floor(Y(45)),x0=Math.floor(X(-93)),edge=(x0+1)/n*360-180,line=[[45,edge-.004],[45,edge+.004]];
  const feature={type:2,tags:tags({road_flags:JSON.stringify([{between:[.7,.8],values:['is_bridge']}])}),geom:[line]};
  const make=x=>({address:[14,x,y],segment:[feature]}),asked=[];
  const source={theme:async (_,box)=>{const x=Math.floor(X((box[0]+box[2])/2));asked.push(x);return {tiles:[make(x)],errors:[]};}};
  const ex=(edge+93)*origin.mPerDegLon,window=[ex-220,-100,ex-60,100],context={signal:new AbortController().signal};
  const geo=[-93+window[0]/origin.mPerDegLon,44.999,-93+window[2]/origin.mPerDegLon,45.001];
  const {segments}=await loadSegments(source,window,origin,geo,context);
  assert.deepEqual(asked,[x0,x0+1]);
  assert.ok(segments.get('s').whole);
  const {roads}=readWays(segments,origin,window);
  assert.equal(roads.filter(r=>r.bridge).length,1);
});
