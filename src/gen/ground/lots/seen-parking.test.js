import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {carReader} from './car-reader.js';
import {seenParking} from './seen-parking.js';
import {parkCars} from '../parking.js';

const detection=(x,z,score=.8,angle=0)=>({x,z,score,angle});
const stall=(x,z)=>({x,z,fx:1,fz:0,occupancy:1});
function site(calls,ground=()=>'parking',color=()=>[178,71,72]) {
  return {parking:{stalls:[]},readCars:()=>calls,surfaceAt:ground,
    imagery:{color,ndvi:()=>0,blockAt:()=>({source:'naip'})}};
}

test('a measured row supplies unpainted stalls and replaces nearby guesses on either side of a seam',()=>{
  const points=[detection(.35,0),detection(-.1,.1,.65),detection(.1,3),detection(.2,6)];
  const guesses=[stall(-.7,0),stall(12,0)];
  const left=seenParking(site(points),guesses,[]),right=seenParking(site(points.toReversed()),guesses,[]);
  assert.equal(left.seen.length,3);
  assert.deepEqual(left.stalls,[guesses[1]]);
  assert.equal(left.rows.length,3);
  assert.ok(left.rows.every(p=>Math.abs(p.fx)===1&&p.pitch===3));
  const pack=(p,x)=>parkCars(p.stalls,[x,-128,x+256,128],()=>1,.46,null,p.seen);
  const L=pack(left,-256),R=pack(right,0);
  assert.equal(L.colliders.length,0);
  assert.equal(R.colliders.length,4);
  const data=R.instances[0].data;
  assert.ok(Math.abs(data[36]-.35)<1e-5&&data[44]>data[45]*4);
});

test('a car fits entirely on its drive and never through a wall or a post',()=>{
  const calls=[detection(0,0)];
  const count=tile=>seenParking(tile,[],[]).seen.length;
  assert.equal(count(site(calls,(x,z)=>Math.abs(z)<1.3?'driveway':'ground')),1);
  assert.equal(count(site(calls,(x,z)=>z<.8?'driveway':'ground')),0);
  assert.equal(count(site(calls,x=>x>1.6?'building':'parking')),0);
  const lot=site(calls);
  lot.buildingPlan={covers:[{posts:[[.6,0]]}]};
  assert.equal(count(lot),0);
  assert.equal(count(site(calls,()=>'ground')),0);
});

test('a road needs a legal bay and its direction of travel, even at a packed kerb',()=>{
  const tile=site([detection(1,0)],()=>'road'),bay={...stall(0,0),fx:-1,curb:true,park:7};
  assert.equal(seenParking(tile,[bay],[]).seen.length,0);
  const result=seenParking(tile,[bay],[bay]);
  assert.equal(result.seen[0].fx,-1);
  assert.equal(result.stalls.length,0);
  assert.equal(seenParking(site([detection(1,0,.9,Math.PI/2)],()=>'road'),[bay],[bay]).seen.length,0);
});

test('no detection leaves the original sparse demand draws alone',()=>{
  const stalls=[{...stall(2,3),occupied:false}];
  assert.equal(seenParking(site([]),stalls,[]).stalls,stalls);
});

test('the shipped reader skips missing evidence and restricts scalar execution to mapped lots',()=>{
  const bytes=readFileSync('public/assets/ground/parked-naip-1.bin');
  assert.ok(bytes.length<60000);
  const model=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length);
  assert.ok(WebAssembly.validate(new Uint8Array(model,4+bytes.readUInt32LE(0))));
  const read=carReader(model),scalar=carReader(model,null);
  assert.deepEqual(read({noParking:true},[]),[]);
  assert.deepEqual(read({},[]),[]);
  assert.deepEqual(scalar({vectors:{parking:[]},get imagery(){throw Error('unexpected read');}},[]),[]);
  const tile={vectors:{parking:[{}]},bounds:[0,0,256,256],
    surfaceAt:(x,z)=>Math.abs(x-50)<3&&Math.abs(z-50)<3?'parking':'ground',
    imagery:{blockAt:()=>null}};
  assert.deepEqual(read(tile,[]),[]);
  assert.deepEqual(scalar(tile,[]),[]);
});

test('a repeated crosswise row displaces inferred stripes, while a lone car does not',()=>{
  const bay={x:0,z:0,fx:0,fz:1,row:{}},tile=site([detection(0,0)]);
  tile.parking.stalls=[bay];
  assert.equal(seenParking(tile,[bay],[]).wrong.size,0);
  tile.readCars=()=>[detection(0,0),detection(0,3)];
  assert.ok(seenParking(tile,[bay],[]).wrong.has(bay));
  bay.kind='accessible';
  assert.equal(seenParking(tile,[bay],[]).wrong.size,0);
});
