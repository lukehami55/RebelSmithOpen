import test from 'node:test';
import assert from 'node:assert/strict';
import {densityOf,flowOf,hourShare,pickType} from './demand.js';
import {rng} from '../../core/rng.js';

const lane=o=>({cls:'residential',speed:11,length:100,count:1,index:0,density:3,...o});

test('a day adds up, and rush hour is busier than the small hours',()=>{
  for (const kind of ['urban','freeway','rural','local']) {
    let sum=0;
    for (let h=0;h<24;h+=.25) sum+=hourShare(h,kind)*.25;
    assert.ok(Math.abs(sum-1)<.02,`${kind} ${sum}`);
    assert.ok(hourShare(17.5,kind)>hourShare(3.5,kind)*6);
  }
});

test('a suburban street is nearly empty; a freeway flows in every lane at night',()=>{
  const street=flowOf(lane(),12);
  assert.ok(street<15 && street>1,`street ${street} an hour`);
  const fwy=lane({cls:'motorway',freeway:true,speed:29,count:3,index:1,oneway:true});
  const night=flowOf(fwy,23);
  assert.ok(night>250,`freeway at 11 pm ${night} an hour a lane`);
  assert.ok(densityOf(fwy,23)*1000>2.5,`${densityOf(fwy,23)*1000} a km`);
  assert.ok(flowOf(fwy,17.5)>1000);
  // Surveyed volume wins.
  assert.ok(Math.abs(flowOf({...fwy,aadt:120000},12)-120000/3*hourShare(12,'freeway')*1)<120000/3*.06);
});

test('the mix: few trucks on homes streets, more on freeways at night',()=>{
  const R=rng(5),count=(l,h)=>{let n=0;for (let k=0;k<4000;k++) if (/semi|truck/.test(pickType(l,h,R))) n++;return n/4000;};
  assert.ok(count(lane(),12)<.03);
  assert.ok(count(lane({cls:'motorway',freeway:true,speed:29}),2)>.14);
});
