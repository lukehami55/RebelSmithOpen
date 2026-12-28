import test from 'node:test';
import assert from 'node:assert/strict';
import {makeFrame} from './geometry.js';
import {infieldTemplate,planDiamond,rubberOf} from './plan-diamond.js';
import {readDiamond} from './read-diamond.js';
import {backstop,choosePlate} from './locate-plate.js';

function field(angle,grass) {
  const f=makeFrame(21,-37,Math.cos(angle),Math.sin(angle));
  const base=grass?27.43:18.29,arc=grass?29:18;
  const pitch={sport:grass?'baseball':'softball',id:8,holes:[],
    outer:[[-11,-5],[49,-65],[81,-41],[98,0],[83,44],[50,63],[-11,6]].map(p=>f.at(...p))};
  const dirt=(x,z)=>infieldTemplate(...f.local(x,z),{base,arc,grass,foul:2})===1;
  const tile={vectors:{pitches:[pitch]},imagery:{color:(x,z,c=[])=>Object.assign(c,dirt(x,z)?[180,134,100]:[89,117,80]),
    ndvi:(x,z)=>dirt(x,z)?.02:.36}};
  return {f,tile,pitch,base};
}

for (const grass of [true,false]) test('locate a rotated '+(grass?'grass':'skinned')+' infield behind a clipped corner',()=>{
  const {f,tile,pitch,base}=field(grass?2.19:-.63,grass);
  const obs=readDiamond(tile,pitch);
  assert.ok(obs?.sure);
  assert.equal(obs.grass,grass);
  assert.equal(obs.base,base);
  assert.ok(Math.hypot(...f.local(...obs.home))<3);
  assert.ok(obs.bx*f.ux+obs.bz*f.uz>Math.cos(5*Math.PI/180));
  assert.ok(planDiamond(obs,pitch).regions.length);
});

test('no guessed skin from a polygon, vacant lawn or a straight dirt strip',()=>{
  const {tile,pitch}=field(.21,true);
  assert.equal(readDiamond({},pitch),null);
  for (const band of [0,12]) {
    const bare=z=>Math.abs(z)<band;
    tile.imagery={color:(x,z,c=[])=>Object.assign(c,bare(z)?[202,179,128]:[70,105,70]),ndvi:(x,z)=>bare(z)?.03:.46};
    assert.equal(readDiamond(tile,pitch),null);
  }
});

test('a round bare pad alone gives no direction',()=>{
  const {f,tile,pitch}=field(.04,false),[a,b]=f.at(17,0);
  const dirt=(x,z)=>Math.hypot(x-a,z-b)<19;
  tile.imagery={color:(x,z,c=[])=>Object.assign(c,dirt(x,z)?[180,126,95]:[70,105,70]),ndvi:(x,z)=>dirt(x,z)?.01:.39};
  assert.equal(readDiamond(tile,pitch),null);
});

test('isolated base and mound cutouts keep wear without a skinned arc',()=>{
  const {f,tile,pitch,base}=field(.14,true),h=base*Math.SQRT1_2;
  const cuts=[[0,0],[h,-h],[h,h],[2*h,0],[rubberOf(base),0]].map(p=>f.at(...p));
  const dirt=(x,z)=>cuts.some(([u,v])=>Math.hypot(x-u,z-v)<2.2);
  tile.imagery={color:(x,z,c=[])=>Object.assign(c,dirt(x,z)?[180,126,95]:[70,105,70]),ndvi:(x,z)=>dirt(x,z)?.01:.39};
  const obs=readDiamond(tile,pitch);
  assert.equal(obs?.worn?.length,5);
  const plan=planDiamond(obs,pitch);
  assert.equal(plan.regions.length+plan.pieces.length+plan.fences.length,0);
  assert.ok(plan.paint.every(p=>p.worn));
});

test('a narrow laser backstop breaks a photo tie, a wall of returns cannot',()=>{
  const grid={bounds:[-30,-30,30,30],cols:60,rows:60,step:1,tall:new Uint8Array(3600)};
  const right={home:[0,0],bx:1,bz:0,score:2},wrong={home:[0,0],bx:0,bz:1,score:2.02};
  for (let j=26;j<=34;j++) grid.tall[j*60+22]=1;
  assert.equal(backstop(grid,right),1);
  const tile={lidar:{vehicles:grid}},pitch={outer:[[0,0],[10,0],[0,10]]};
  assert.equal(choosePlate(tile,pitch,[wrong,right]),right);
  assert.equal(choosePlate(tile,pitch,[]),null);
  grid.tall.fill(1);
  assert.equal(backstop(grid,right),0);
  assert.equal(choosePlate(tile,pitch,[wrong,right]),wrong);
});

test('three neighbours favour a plate at the shared hub only in a close fit',()=>{
  const at=(id,x,z)=>({id,sport:'softball',outer:makeFrame(x,z,1,0).rect(-38,-38,38,38)});
  const pitch=at(1,47,47),tile={vectors:{pitches:[pitch,at(2,47,-47),at(3,-47,47),at(4,-47,-47)]}};
  const right={home:[7,7],score:2},wrong={home:[77,77],score:2.04};
  assert.equal(choosePlate(tile,pitch,[wrong,right]),right);
  wrong.score=2.4;
  assert.equal(choosePlate(tile,pitch,[wrong,right]),wrong);
});
