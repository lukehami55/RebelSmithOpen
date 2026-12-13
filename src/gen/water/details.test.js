import test from 'node:test';
import assert from 'node:assert/strict';
import {Build,PATTERN} from '../recreation/builder.js';
import {assembleDock,seeDock} from './docks.js';
import {boatGeometry,boatLid} from './prototypes.js';

test('a waterline stays level across pile lengths without staining the dry approach',()=>{
  const tile={bounds:[-30,-30,30,30],padded:[-40,-40,40,40],height:()=>1};
  const plan={distance:x=>6-x,bed:x=>1-x*.18,level:()=>1},piles=[];
  assembleDock({x:0,z:0,points:[[0,0],[26,0]],width:4,rise:2.4,mapped:true,style:'ocean'},
    {tile,plan,build:new Build(),put:p=>piles.push(p),collide(){}});
  const wet=piles.filter(q=>q.kind==='water.pile' && q.x>6.2);
  assert.ok(wet.length>=4);
  for (const p of wet) assert.ok(Math.abs(p.y-p.variant-1)<1e-6);
  for (const p of piles.filter(q=>q.kind==='water.pile' && q.x<=6.2)) assert.equal(p.variant,0);
});

test('public pier posts mark only the bank, in either mapping direction, leaving the route open',()=>{
  const tile={bounds:[-30,-30,30,30],height:()=>0};
  const plan={distance:x=>4-x,bed:()=>-2,level:()=>0};
  for (const points of [[[0,0],[22,0]],[[22,0],[0,0]]]) for (const publicWalk of [true,false]) {
    const posts=[];
    assembleDock({x:0,z:0,points,width:4,rise:.75,mapped:true,publicWalk,style:'public'},
      {tile,plan,build:new Build(),put(){},collide(c){if (c.type==='cylinder') posts.push(c);}});
    assert.equal(posts.length,publicWalk?2:0);
    for (const p of posts) assert.ok(p.x<3 && Math.abs(p.z)-p.r>1.5);
  }
});

test('dark open water needs no infrared or side samples in the narrow pier search',()=>{
  let reads=0;
  const image={color(x,z,c) {reads++;c.fill(55);return c;},ndvi() {assert.fail('too dark for a bright core');}};
  assert.equal(seeDock(image,{x:0,z:0,nx:0,nz:1}),null);
  assert.equal(reads,27*5*3*3); // offsets, angles, misses, core samples
});

test('pier skins match the deck finish without extra geometry',()=>{
  const tile={bounds:[-30,-30,30,30],height:()=>-2};
  const plan={distance:()=>-1,bed:()=>-2,level:()=>0};
  let positions;
  for (const [style,top,side] of [['plain',PATTERN.planks,PATTERN.timber],['metal',PATTERN.metal,PATTERN.metal],['concrete',PATTERN.stone,PATTERN.stone]]) {
    const build=new Build();
    assembleDock({x:0,z:0,points:[[0,0],[10,0]],width:2,rise:.45,style},{tile,plan,build,put(){},collide(){}});
    assert.ok(build.count>0);
    if (positions) assert.deepEqual(build.p,positions);
    positions=build.p;
    for (let i=0;i<build.count;i++) assert.equal(build.b[2*i],build.n[3*i+1]>.9?top:side);
  }
});

test('water-exclusion geometry is independent of hull and lid request order',()=>{
  const a=boatLid('runabout');
  assert.ok(a.index.count>0);
  const before=a.attributes.position.array.slice();
  a.attributes.position.array.fill(0);
  assert.deepEqual(boatLid('runabout').attributes.position.array,before);
  boatGeometry('runabout');
  assert.deepEqual(boatLid('runabout').attributes.position.array,before);
  assert.equal(boatLid('pontoon'),null);
});

test('pile, cattail and lily details fit the original triangle allowances',()=>{
  for (const [name,limit] of [['pile',184],['reeds',386],['lily',160]]) {
    const g=boatGeometry(name);
    assert.ok(g.index.count/3<=limit,name);
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite),name);
  }
});
