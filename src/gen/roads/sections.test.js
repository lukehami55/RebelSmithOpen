import test from 'node:test';
import assert from 'node:assert/strict';
import {sectionAt,sidesAt} from './sections.js';
import {surveyedLanes} from './lane-count.js';
import {locate} from '../../data/roads.js';

const edge=extra=>({points:[[0,0],[200,0]],length:200,half:7,lanes:[2,2],centre:3.4,laneWidth:3.1,oneway:false,rank:6,curbed:true,...extra});

test('a section runs kerb to kerb without gaps or overlaps',()=>{
  for (const e of [edge(),edge({oneway:true,lanes:[3,0],centre:0,half:6.5,freeway:true}),edge({lanes:[1,1],centre:0,half:5.6})]) {
    const {left,right,parts}=sectionAt(e,100);
    assert.equal(parts[0].from.toFixed(2),(-left).toFixed(2));
    assert.equal(parts.at(-1).to.toFixed(2),right.toFixed(2));
    for (let i=1;i<parts.length;i++) assert.ok(Math.abs(parts[i].from-parts[i-1].to)<.06,JSON.stringify(parts));
    assert.equal(parts.filter(p=>p.kind==='lane').length,e.lanes[0]+e.lanes[1]);
  }
});

test('a taper eases from the neighbour to its own sides',()=>{
  const e=edge({taperA:{reach:40,lo:-7,hi:10.6}});
  assert.deepEqual(sidesAt(e,0).map(v=>+v.toFixed(2)),[7,10.6]);
  assert.deepEqual(sidesAt(e,50),[7,7]);
  const [,mid]=sidesAt(e,20);
  assert.ok(mid>7 && mid<10.6);
});

test('surveyed counts: one-way, odd two-way, forward and backward',()=>{
  assert.deepEqual(surveyedLanes({oneway:1,facts:{lanes:3}}).lanes,[3,0]);
  const odd=surveyedLanes({oneway:0,facts:{lanes:5}});
  assert.deepEqual([odd.lanes,odd.centre],[[2,2],true]);
  assert.deepEqual(surveyedLanes({oneway:0,facts:{lanes:3,fwd:2,back:1}}).lanes,[2,1]);
  assert.deepEqual(surveyedLanes({oneway:-1,facts:{lanes:3,fwd:2,back:1}}).lanes,[3,0]);
  assert.deepEqual(surveyedLanes({oneway:0,facts:{hpms:{lanes:4,ft:2}}}).lanes,[2,2]);
  assert.equal(surveyedLanes({oneway:0,facts:{}}),null);
});

test('a cut stretch of a long way is found on the whole from shared connectors',()=>{
  const tags={connectors:JSON.stringify([{connector_id:'a',at:.2},{connector_id:'b',at:.3},{connector_id:'c',at:.9}])};
  const chain={points:[[0,0],[3000,0]],head:[1,0],tail:[-1,0]},known=new Map([['a',[1000,0]],['b',[2000,0]]]);
  const at=locate(chain,tags,known);
  assert.ok(Math.abs(at(1000)-.2)<1e-9 && Math.abs(at(2500)-.35)<1e-9);
  assert.equal(locate(chain,tags,new Map([['a',[1000,0]]])),null);
});
