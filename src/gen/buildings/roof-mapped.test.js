import test from 'node:test';
import assert from 'node:assert/strict';
import {frame} from './poly.js';
import {heightAt,ridgeOf,solid,mappedProfile} from './roof.js';
import {designHouse,designTownhouse} from './houseplan.js';
import {apartmentSolids} from './apartment.js';
import {blockPitch,deckLevel,measuredPitch,withDeck} from './massroof.js';

function house(b,extra={}) {
  const f=frame(32,-12,0),local=[[-8,-5],[8,-5],[8,5],[-8,5]];
  return {b,f,reg:{frame:f,local,ring:local.map(pt=>f.world(...pt)),orthogonal:true,box:[-8,-5,8,5]},
    area:160,noGarage:true,old:false,style:{roofCode:0},front:1,massing:{storeys:2,mapped:0},
    random:()=>.25,district:{pitch:.4,hip:.9,over:.4,group:'northeast'},model:{front:'gable',porch:'stoop'},
    tile:{},lift:.2,finish:{flatChance:0,hip:true},...extra};
}

test('mapped gables keep the stated ridge height, compass and orientation over district habits',()=>{
  const b={roofShape:'gabled',roofHeight:2.4,height:8.4,roofOrientation:'across'};
  const d=designHouse(house(b)),s=d.solids[0];
  assert.equal(d.solids.length,1);
  assert.equal(s.axis,'v');
  assert.equal(s.planes.length,2);
  assert.ok(Math.abs(ridgeOf(s)-s.eave-2.4)<1e-6);
  assert.ok(Math.abs(ridgeOf(s)+.2-b.height)<1e-6);
  const n=designHouse(house({...b,roofDirection:0}));
  assert.equal(n.axis,'u');
  const flat=designTownhouse(house({roofShape:'flat'}));
  assert.ok(flat.solids.every(o=>o.type==='flat'));
  assert.ok(flat.doors.length>0);
});

test('a mapped single slope descends in world space, including a rotated wing',()=>{
  const b={roofShape:'skillion',roofDirection:90,roofHeight:1.5},wing={rect:[-5,-3,5,3],rot:Math.PI/6};
  const f=frame(0,0,Math.PI/3);
  const profile=mappedProfile(b,'shed',f,wing,.4,3.1);
  const s=solid({...wing,eave:3,...profile});
  assert.ok(heightAt(s,...f.local(-2,0))>heightAt(s,...f.local(2,0)));
  assert.ok(Math.abs(ridgeOf(s)-4.5)<1e-6);
});

test('apartments and civic walls share mapped roofs without overriding reliable survey planes or spanning courtyards',()=>{
  const p=house({roofShape:'hipped',roofHeight:2.1,height:9,levels:2});
  assert.equal(apartmentSolids(p).solids[0].planes.length,4);
  const q=measuredPitch(p,0);
  assert.ok(Math.abs(q.eave-6.9)<1e-6);
  assert.ok(Math.abs(ridgeOf(q.solids[0])-9)<1e-6);
  p.obs={good:true,flat:true,eave:6.5};
  assert.equal(measuredPitch(p,0),null);
  assert.equal(apartmentSolids(p).solids,null);
  p.obs=null;p.b.holes=[[[0,0],[1,0],[1,1],[0,1]]];
  assert.equal(measuredPitch(p,0),null);
  assert.equal(apartmentSolids(p).solids,null);
  p.b={roofShape:'flat'};p.finish.flatChance=1;
  assert.equal(apartmentSolids(p).solids,null);
});

// An office 30 by 16 m whose returns lie on two slopes that meet over the long axis, or on one deck.
function office({storeys=4,rise=4,eave=13,...extra}={}) {
  const f=frame(0,0,0),local=[[-15,-8],[15,-8],[15,8],[-15,8]],k=rise/8,half=v=>[[-15,Math.min(0,v)],[15,Math.min(0,v)],[15,Math.max(0,v)],[-15,Math.max(0,v)]];
  const planes=[8,-8].map(v=>({poly:half(v),area:240,n:200,a:0,b:-Math.sign(v)*k,c:eave+rise}));
  return {b:{},f,kind:'office',reg:{frame:f,local,ring:local,orthogonal:true,box:[-15,-8,15,8]},area:480,style:{roofCode:0},massing:{storeys},district:{pitch:.4},
    finish:{form:'punched',roof:{code:0}},random:()=>.25,obs:{good:true,flat:false,pitch:Math.atan(k)*180/Math.PI,ground:0,eave,ridge:eave+rise,planes,axis:'u'},...extra};
}
test('a surveyed pitch is built over an office of six storeys or fewer, on walls of the surveyed height',()=>{
  const pitch=blockPitch(office(),0);
  assert.ok(Math.abs(pitch.eave-13)<.7);
  assert.ok(Math.abs(Math.max(...pitch.solids.map(ridgeOf))-17)<.8);
});
test('towers, flat decks, courtyards, modelled parts and slopes that explain nothing keep the flat roof',()=>{
  assert.equal(blockPitch(office({storeys:9}),0),null);
  assert.equal(blockPitch(office({b:{holes:[[[0,0],[2,0],[2,2]]]}}),0),null);
  assert.equal(blockPitch(office({parts:[{}]}),0),null);
  const flat=office();flat.obs.flat=true;
  assert.equal(blockPitch(flat,0),null);
  // Said to be pitched, but the returns lie on one level.
  const deck=office();deck.obs.planes=deck.obs.planes.map(q=>({...q,b:0,c:14}));
  assert.equal(blockPitch(deck,0),null);
});
test('the roof of a hall is cut level at a wide deck the survey saw, and a plain gable is left as it is',()=>{
  // k: rise of the slopes, which meet the deck d metres from the axis.
  const hall=(k,d,top)=>{
    const p=office(),band=(a,b)=>[[-15,a],[15,a],[15,b],[-15,b]];
    p.obs.planes=[[-8,-d,k],[-d,0,0],[0,d,0],[d,8,-k]].filter(([a,b])=>b>a).map(([a,b,m])=>({poly:band(a,b),area:30*(b-a),n:99,a:0,b:m,c:top+Math.abs(m)*d}));
    return p;
  };
  const gable=hall(.5,0,17),whole=measuredPitch(gable,0);
  assert.equal(withDeck(gable,0,whole),whole);
  // Two slopes of 30 degrees that are nearer to some cut roof than to the one drawn: no even piece seen, no deck.
  const low=measuredPitch(hall(.3,0,15.4),0);
  assert.equal(withDeck(gable,0,low),low);
  const deck=hall(1.5,5,16),before=measuredPitch(hall(.5,0,17),0),after=withDeck(deck,0,before);
  assert.ok(after.deck);
  assert.ok(Math.max(...after.solids.map(ridgeOf))<16.3 && after.eave<=before.eave);
});
test('a wide deck up on a roof is told from slopes that run on to a ridge',()=>{
  const across=level=>Array.from({length:160},(_,k)=>{const v=(k+.5)/10-8;return [0,v,level(Math.abs(v)),1];});
  assert.equal(deckLevel(across(v=>17-v/2),13,17),null,'a gable');
  assert.equal(deckLevel(across(v=>14-v/8),13,14),null,'too low to say');
  const y=deckLevel(across(v=>Math.min(16,13+(8-v)*.9)),13,19);
  assert.ok(Math.abs(y-16)<.2,`deck at ${y}`);
});
