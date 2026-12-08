import test from 'node:test';
import assert from 'node:assert/strict';
import {aadtOf,decodeBucket,hpmsOf,metres,osmFacts,parkingOf,runAt,sidesOf,turnsOf,wayTurnOf} from './road-facts.js';

test('surveyors\' words become numbers, and nonsense becomes nothing',()=>{
  assert.deepEqual(osmFacts({lanes:'3','lanes:forward':'2',width:'12 m',sidewalk:'both'}),{lanes:3,fwd:2,width:12,walks:['yes','yes'],sidewalk:'both'});
  assert.equal(metres("40'").toFixed(2),'12.19');
  assert.equal(metres('wide'),undefined);
  assert.deepEqual(osmFacts({lanes:'2;3'}),{lanes:2});
  assert.deepEqual(osmFacts({lanes:'0'}),{});
  assert.equal(osmFacts({maxspeed:'35 mph'}).speed.toFixed(2),'15.65');
});

test('each side is read on its own, and both schemes of parking',()=>{
  assert.deepEqual(sidesOf({sidewalk:'left'},'sidewalk'),['yes','no']);
  assert.deepEqual(sidesOf({'sidewalk:both':'separate','sidewalk:right':'no'},'sidewalk'),['separate','no']);
  assert.deepEqual(sidesOf({'cycleway:right':'lane'},'cycleway'),[undefined,'lane']);
  assert.deepEqual(parkingOf({'parking:both':'lane','parking:left:orientation':'diagonal'}),['diagonal','parallel']);
  assert.deepEqual(parkingOf({'parking:lane:right':'no_stopping','parking:lane:left':'parallel'}),['parallel','no']);
});

test('turn lanes read left to right, a one-way street\'s turn:lanes is forward',()=>{
  assert.deepEqual(turnsOf('left|through|through;right'),[['left'],['through'],['through','right']]);
  assert.deepEqual(turnsOf('left||'),[['left'],['none'],['none']]);
  const f=osmFacts({oneway:'yes',lanes:'3','turn:lanes':'left|through|right'});
  assert.deepEqual(f.turns.forward,[['left'],['through'],['right']]);
  assert.equal(osmFacts({'lanes:both_ways':'1',lanes:'5'}).both,1);
});

test('a bucket decodes to ways, points and islands, and a way across sections reads the nearest run',()=>{
  const body={o:[{highway:'primary',lanes:'4'},{highway:'crossing'}],h:[[3,2,4,2,3.4,2,4.9,null,null,null,null,null,null,20000,55,40]],
    w:[[100,0,0],[5,0,[[0,0,1000,0,0],[1000,0,2000,0,0]]]],n:[10,20,1,5,5,1],i:[[1,[0,0,100,0,0,100]]]};
  const b=decodeBucket(body,2000,3000);
  assert.equal(b.ways.get(100).hpms.lanes,4);
  assert.equal(b.ways.get(105).hpms.length,2);
  assert.equal(b.nodes.length,2);
  assert.ok(Math.abs(b.nodes[1].at[1]-b.nodes[0].at[1]-5e-6)<1e-9);
  assert.equal(b.islands[0].ring.length,3);
  const h=hpmsOf(body.h[0]);
  assert.equal(h.dir,.55);
  assert.equal(aadtOf({oneway:1},h),11000);
  assert.equal(aadtOf({oneway:0},h),20000);
  const runs=[{a:[45,-93],b:[45,-92.99],h:'west'},{a:[45,-92.99],b:[45,-92.98],h:'east'}];
  assert.equal(runAt(runs,45.0001,-92.985),'east');
  assert.equal(runAt(runs,44.9999,-92.995),'west');
});

test('a way turns in its middle where one run says so and none says otherwise', () => {
  assert.equal(wayTurnOf([{h:{turnL:3}},{h:{}},{h:null}]),'centre');
  assert.equal(wayTurnOf([{h:{turnL:3}},{h:{turnL:4}}]),undefined);
  assert.equal(wayTurnOf([{h:{turnL:3,median:3}}]),undefined);
  assert.equal(wayTurnOf([{h:{}},{h:{}}]),undefined);
});
