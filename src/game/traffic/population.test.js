import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from './lanes.js';
import {createPopulation} from './population.js';
import {rng} from '../../core/rng.js';

// A town of streets the player has just come upon, where every sight line costs `ray` ms and shows nothing.
function town(t,ray) {
  let now=0,rays=0;
  t.mock.method(performance,'now',()=>now);
  const lanes=[];
  for (let k=0;k<40;k++) lanes.push({id:`l${k}`,points:[[-300,0,k*14-280],[300,0,k*14-280]],width:3.6,speed:13,control:'none',next:[],cls:'primary'});
  const index=createLaneIndex(),cars=[],made=[];
  index.refresh({lanes});
  const population=createPopulation({index,cars,camera:{position:{x:0,y:2,z:0}},world:{colliders:()=>[]},fleet:{parkedNear() {}},R:rng(5),hour:()=>17,cap:()=>280,stats:{seeded:0},
    rigOf:()=>4.6,make(lane,s) {const at=index.at(lane,s,{}),car={lane,s,len:4.6,x:at.x,y:at.y,z:at.z,mode:'drive'};cars.push(car);lane.cars.push(car);made.push(lane.id);},
    drop() {},visible() {rays++;now+=ray;return false;},SIM:740,SEEN:604});
  let frame=0;
  return {cars,step(dt) {const a=now,b=rays;frame++;population.tick(dt,0,0,frame===1?100:101);return {ms:now-a,rays:rays-b};}};
}

test('streets that come within reach fill over the frames, none of which waits for more than a few cars',t=>{
  const {cars,step}=town(t,.4);
  let worst=0;
  for (let k=0;k<600;k++) worst=Math.max(worst,step(1/30).ms);
  assert.ok(cars.length>60,`${cars.length} cars after 20 s`);
  // One car's sight lines may run past the time limit; a street of them may not.
  assert.ok(worst<=1.5+2*4*.4+1e-9,`worst frame ${worst} ms`);
});

test('a slow frame does no more filling than a quick one, and the streets are as full after twenty seconds',t=>{
  const quick=town(t,.4);
  for (let k=0;k<600;k++) quick.step(1/30);
  const slow=town(t,.4);
  let worst=0;
  for (let k=0;k<200;k++) worst=Math.max(worst,slow.step(.1).ms);
  assert.ok(worst<=1.5+2*4*.4+1e-9,`worst slow frame ${worst} ms`);
  assert.ok(Math.abs(slow.cars.length-quick.cars.length)<quick.cars.length*.25,`${slow.cars.length} against ${quick.cars.length}`);
});
