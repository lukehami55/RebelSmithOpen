import test from 'node:test';
import assert from 'node:assert/strict';
import {junctionArms} from './regions.js';
import {excludeSoil} from './pavement.js';
import {chooseLots} from './lots/finish.js';
import {areaOf,rectRegion} from './clip.js';

test('aisles join each other but do not round a through street into a parking entrance',()=>{
  const arm=(cls,service)=>({edge:{cls,service}});
  const a=arm('primary'),b=arm('primary'),c=arm('service','parking_aisle'),d=arm('service'),e=arm('service','driveway');
  assert.deepEqual(junctionArms([a,b,c,e]),[a,b]);
  assert.deepEqual(junctionArms([a,b,d]),[a,b,d]);
  assert.deepEqual(junctionArms([c,c,d]),[c,c,d]);
});

test('a patch of warm soil interrupts inferred paving while isolated colour and mapped access survive',()=>{
  const paving=new Uint8Array(21*21).fill(1),soil=new Uint8Array(paving.length),mapped=soil.slice();
  for (let z=5;z<16;z++) for (let x=5;x<16;x++) soil[z*21+x]=1;
  mapped[10*21+10]=soil[0]=1;
  excludeSoil(paving,soil,mapped,21,21);
  assert.equal(paving[0],1);
  assert.equal(paving[10*21+10],1);
  assert.equal(paving[10*21+11],0);
});

test('unsealed parking has one finish per point, clipped to actual parking and excluding holes',()=>{
  const box=[0,0,20,20],ring=(a,b)=>[[a,a],[b,a],[b,b],[a,b]];
  const parking=[{box,outer:ring(0,20),holes:[ring(5,15)],surface:'fine_gravel'},
    {box,outer:ring(0,10),holes:[],surface:'dirt'}];
  const tile={vectors:{parking,roads:[],built:[]},padded:box,bounds:box};
  const f=chooseLots(rectRegion(box),tile);
  assert.equal(areaOf(f.gravel),225);
  assert.equal(areaOf(f.dirt),100);
  assert.equal(areaOf(f.asphalt),75);
  assert.equal(areaOf(f.concrete),0);
});
