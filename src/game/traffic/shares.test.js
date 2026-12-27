import test from 'node:test';
import assert from 'node:assert/strict';
import {pickType} from './demand.js';
import {placeMix,stateMix} from './shares.js';
import {parkedBody} from '../vehicles/specs.js';
import {rng} from '../../core/rng.js';

const PICKUP=/^pickup/,CAR=/^(sedan|sedann|hatch|coupe)$/;
const share=(re,state,lane)=>{const R=rng(9),road={cls:'secondary',speed:13,length:20,count:1,index:0,...lane};let n=0,all=0;
  for (let i=0;i<9000;i++) {const t=pickType(road,12,R,false,true,stateMix(state));if (/truck|semi|rig|bus|police|ambulance|motorcycle/.test(t)) continue;all++;if (re.test(t)) n++;}return n/all;};

test('pickups: more in the plains and the country, few in a big city of the northeast; cars the other way round',()=>{
  const plains=share(PICKUP,'ND',{density:3}),country=share(PICKUP,'ND',{density:.1}),nation=share(PICKUP,'',{density:3}),city=share(PICKUP,'NJ',{density:44});
  assert.ok(country>plains && plains>nation*1.4 && city<nation*.45,`${country} ${plains} ${nation} ${city}`);
  assert.ok(country<.6 && city>.02);
  assert.ok(share(CAR,'NJ',{density:44})>share(CAR,'ND',{density:.1})*1.6);
});
test('every state has its row, a freeway past a town carries the region, and no place means the nation',()=>{
  for (const s of 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ')) assert.equal(stateMix(s).length,4,s);
  assert.deepEqual(stateMix(''),[1,1,1,1]);
  assert.deepEqual(placeMix(3,true),[1,1,1,1]);
  assert.ok(placeMix(0,true)[2]>1);
});
test('a parked pickup gives its stall to a shorter car where pickups are few, and to nothing longer where they are many',()=>{
  let few=0,many=0;
  for (let i=0;i<4000;i++) {const u=(i*.6180339)%1;if (PICKUP.test(parkedBody('pickup',u,.5))) few++;if (PICKUP.test(parkedBody('pickup',u,1.7))) many++;assert.equal(PICKUP.test(parkedBody('suv',u,1.7)),false);}
  assert.ok(Math.abs(few/4000-.5)<.04 && many===4000,`${few} ${many}`);
});
test('heavy vehicles by road and hour: close to the counts of the national tables, buses rare, school buses and refuse only when they run',()=>{
  const count=(lane,h,weekend,re)=>{const R=rng(4),road={speed:14,length:60,width:3.3,count:1,index:0,...lane};let n=0;for (let i=0;i<30000;i++) if (re.test(pickType(road,h,R,weekend))) n++;return n/300;};
  const city={cls:'primary',density:44},land={cls:'primary',density:.1,speed:24},free={cls:'motorway',freeway:true,density:5,speed:29},SINGLE=/^(truck|garbage)$/,TWO=/^(semi|rig)$/;
  assert.ok(count(city,11,false,SINGLE)>2 && count(city,11,false,SINGLE)<5 && count(city,11,false,TWO)<4);
  assert.ok(count(city,17.5,false,SINGLE)<count(city,10,false,SINGLE) && count(city,11,true,SINGLE)<count(city,11,false,SINGLE)*.6);
  assert.ok(count(land,11,false,TWO)>6 && count(free,3,false,TWO)>count(free,11,false,TWO)*1.5);
  assert.ok(count({...city,busStops:2},11,false,/^bus$/)<3 && count(city,11,false,/^bus$/)<1);
  assert.ok(count(city,11,false,/^garbage$/)<.4 && count(city,11,true,/^garbage$/)===0 && count(city,21,false,/^garbage$/)===0);
  assert.ok(count(city,7.5,false,/^schoolbus$/)<1.2 && count(city,7.5,false,/^schoolbus$/)>.2 && count(city,11,false,/^schoolbus$/)===0 && count(city,7.5,true,/^schoolbus$/)===0);
  assert.ok(count(city,11,false,/^ambulance$/)<.2);
});
