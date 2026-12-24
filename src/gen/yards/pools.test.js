import test from 'node:test';
import assert from 'node:assert/strict';
import {detectPools,poolBlobs} from './pools.js';
import {blockerIndex,readHouses,readLots} from './read.js';

const box=(id,x0,z0,x1,z1)=>({id,outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[],box:[x0,z0,x1,z1],area:(x1-x0)*(z1-z0),minHeight:0});
// Colours as the aerial surveys show them: red, green, blue, near infrared.
const GRASS=[108,122,92,168],WATER=[92,176,190,40],HAZE=[96,122,124,84],TARP=[58,112,196,170],SHADE=[34,42,54,30],PAVING=[176,172,164,170];
/** One row of houses on a street north of them, with things painted in their back yards: [x,z,half length,half width,colour]. */
function tile(things,{biome='california',zones=[],state=null}={}) {
  const homes=[-60,-30,0,30].map((x,k)=>box(`h${k}`,x-7,-30,x+7,-18)),paint=(x,z)=>things.find(([a,b,u,v])=>Math.abs(x-a)<u && Math.abs(z-b)<v)?.[4] ?? GRASS;
  return {key:'0,0',bounds:[-128,-128,128,128],padded:[-192,-192,192,192],region:{biome},housing:{at:()=>({state})},
    imagery:{color(x,z,c) {const p=paint(x,z);c[0]=p[0];c[1]=p[1];c[2]=p[2];return true;},nir:(x,z)=>paint(x,z)[3],ndvi(x,z) {const p=paint(x,z);return (p[3]-p[0])/(p[3]+p[0]+1);}},
    vectors:{nearBuildings:homes,buildings:homes,roads:[{cls:'residential',points:[[-200,-44],[200,-44]],box:[-200,-44,200,-44],width:8}],paths:[],rails:[],water:[],pitches:[],parking:[],playgrounds:[],golf:[],pools:[],land:[],landmarks:[],zones}};
}
const pools=t=>detectPools(t,readLots(readHouses(t),blockerIndex(t)));
const poolAt=(x,z)=>[[x,z,7,5,PAVING],[x,z,4.5,2.25,WATER]].reverse();

test('a pool in a paved yard is found once, where it lies and as long as it is',()=>{
  const found=pools(tile(poolAt(0,-4)));
  assert.equal(found.length,1);
  assert.ok(Math.hypot(found[0].x,found[0].z+4)<.6,`${found[0].x},${found[0].z}`);
  assert.ok(Math.abs(found[0].long-9)<1.6 && Math.abs(found[0].short-4.5)<1.6,`${found[0].long} x ${found[0].short}`);
  assert.equal(found[0].house.id,'h2');
});

test('blue tarps and cast shadow are not water',()=>{
  assert.equal(pools(tile([[0,-4,4,2.5,TARP]])).length,0);
  assert.equal(pools(tile([[0,-10,6,4,SHADE]])).length,0);
  assert.equal(pools(tile([])).length,0);
});

test('nothing among shops and works, nor where the map already has water',()=>{
  const trade={kind:'industrial',...box('z',-128,-128,128,128)},homes={kind:'residential',...box('r',-128,-128,128,128)};
  assert.equal(pools(tile(poolAt(0,-4),{zones:[trade]})).length,0);
  assert.equal(pools(tile(poolAt(0,-4),{zones:[trade,homes]})).length,1);
  const t=tile(poolAt(0,-4));
  t.vectors.pools=[box('p',-4,-6,4,-2)];
  assert.equal(pools(t).length,0);
});

test('screen rooms stand over hazed water in Florida alone',()=>{
  // Hard by the back wall, its colour dulled by the screen.
  const things=[[0,-13,4,2.25,HAZE],[0,-13,6,4,PAVING]];
  for (const b of pools(tile(things,{biome:'southeast',state:12}))) assert.equal(b.caged,true);
  for (const b of pools(tile(poolAt(0,-4),{state:12}))) assert.equal(b.caged,false);
  for (const b of pools(tile(things,{state:6}))) assert.equal(b.caged,false);
});

test('what is found does not hang on the tile it is seen from',()=>{
  const a=tile(poolAt(0,-4)),b={...a,bounds:[-64,-128,192,128],padded:[-128,-192,256,192]},houses=t=>readLots(readHouses(t),blockerIndex(t));
  const look=t=>poolBlobs(t,houses(t)).map(q=>[q.x,q.z,q.score].map(v=>v.toFixed(3)).join()).sort();
  assert.deepEqual(look(a),look(b));
});
