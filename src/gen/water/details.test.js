import test from 'node:test';
import assert from 'node:assert/strict';
import {Build,PATTERN} from '../recreation/builder.js';
import {assembleDock,planDocks,seeDock,seeMarina} from './docks.js';
import {planDocks as mappedDocks} from '../recreation/plan-park.js';
import {CODE} from './kinds.js';
import {ashore} from '../../data/piers.js';
import {boatGeometry,boatLid} from './prototypes.js';

test('an overwater walk following a line pier uses its deck and preserves nearby approaches',()=>{
  const pier={kind:'pier',box:[0,0,0,50],width:3,points:[[0,0],[0,50]]};
  const water={outer:[[-60,-1],[60,-1],[60,75],[-60,75]],holes:[]};
  const way={...pier,cls:'footway'};
  const approach={...way,points:[[0,-40],[0,30]],box:[0,-40,0,30]};
  const side={...way,points:[[1.6,0],[1.6,50]],box:[1.6,0,1.6,50]};
  const crossing={...way,points:[[-1,25],[1,25]],box:[-1,25,1,25]};
  const keep=[approach,side,crossing,{...way,bridge:true},{...way,tunnel:true},{...way,cls:'service'}];
  assert.deepEqual(ashore([way,...keep],[pier],[water]),keep);
  assert.deepEqual(ashore([way],[pier],[]),[way]);
});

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

test('the marina scan abandons empty transects but follows a measured line to its end',()=>{
  let reads=0;
  const p={x:0,z:0,nx:0,nz:1};
  const image=bright=>({color(x,z,c){reads++;c.fill(bright(x,z)?185:55);return c;},ndvi:()=>0});
  assert.equal(seeMarina(image(()=>false),p,55),null);
  assert.equal(reads,5*5*18);
  const berth=seeMarina(image((x,z)=>Math.abs(x-1)<6 && z<=54),p,55);
  assert.equal(berth.angle,0);
  assert.equal(berth.length,54);
});

test('mapped floating piers and marina walks stay low and retain berths inside coastal water',()=>{
  const marina={kind:'marina',outer:[[-1,-4],[98,-4],[98,4],[-1,4]]};
  const tile={padded:[-120,-120,120,120],vectors:{nearBuildings:[],sites:[marina]}};
  const plan={distance:()=>-4,kindAt:()=>CODE.ocean,fetch:()=>120};
  const read=opts=>{
    tile.mappedDocks=[{kind:'pier',id:7,points:[[0,0],[86,0]],width:3,...opts}];
    return planDocks(tile,plan)[0];
  };
  assert.equal(read({}).marina,true);
  assert.equal(read({}).rail,false);
  assert.equal(read({publicWalk:true}).rail,true);
  marina.holes=[[[-.5,-3],[90,-3],[90,3],[-.5,3]]];
  assert.equal(read({}).style,'ocean');
  assert.equal(read({floating:true}).rise,.42);
  assert.equal(read({floating:true}).rail,false);
});

test('a mapped deck absorbs duplicate outlines and centrelines but keeps side fingers',()=>{
  const tile={padded:[-120,-120,120,120],vectors:{nearBuildings:[]},mappedDocks:[
    {id:1,kind:'pier',width:4,points:[[0,1],[0,30]]},
    {id:2,kind:'pier',width:4,outer:[[-1,2],[1,2],[1,25],[-1,25]]},
    {id:3,kind:'pier',width:4,outer:[[-2,0],[2,0],[2,31],[-2,31]]},
    {id:4,kind:'dock',width:1,points:[[0,7],[12,7]]},
  ]};
  const plan={distance:()=>-4,kindAt:()=>CODE.lake,fetch:()=>120};
  assert.deepEqual(planDocks(tile,plan).map(d=>d.id),['dock:3','dock:4']);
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

test('mapped pier surfaces survive the recreation plan without changing the structure or triangle count',()=>{
  const tile={bounds:[-100,-100,100,100],padded:[-120,-120,120,120],height:()=>-2,
    vectors:{nearBuildings:[],water:[{box:[-120,-120,120,120]}]}};
  const plan={distance:()=>-4,bed:()=>-2,level:()=>0,kindAt:()=>CODE.ocean,fetch:()=>120};
  for (const geometry of [{type:2,points:[[0,0],[86,0]]},{type:3,outer:[[0,0],[0,86],[4,86],[4,0]]}]) {
    let positions;
    for (const [surface,material,pattern] of [['wood','wood',PATTERN.planks],['steel','metal',PATTERN.metal],['concrete:plates','concrete',PATTERN.stone]]) {
      tile.vectors.decks=[{...geometry,surface,id:42,profile:'deck',kind:'pier',width:4}];
      tile.mappedDocks=mappedDocks(tile).map(r=>r.dock);
      const [dock]=planDocks(tile,plan);
      assert.equal(dock.style,'ocean');
      assert.equal(dock.rail,true);
      const build=new Build(),solids=[];
      assembleDock(dock,{tile,plan,build,put(){},collide:c=>solids.push(c)});
      assert.equal(build.b[0],pattern);
      assert.equal(solids.find(q=>q.kind==='dock').material,material);
      if (geometry.outer) assert.equal(build.t[1],build.t[3]);
      if (positions) assert.deepEqual(build.p,positions);
      positions=build.p;
    }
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
