import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deckParking,roofDemand} from './occupancy.js';
import {parkCar} from './build.js';
import {rng} from '../../core/rng.js';
import {SPECS,TYPES,parkedBody} from '../../game/vehicles/specs.js';
const familyOf=t=>[...new Set(Array.from({length:200},(_,i)=>parkedBody(t,(i+.5)/200)))];

const pixels=gray=>({colour(x,z){this.r=this.g=this.b=gray(x,z);return true;}});
test('sparse joints leave the upper deck quiet, clustered vehicle contrast increases demand',()=>{
  const joints=pixels((x,z)=>Math.abs(z-3)<.23?65:180);
  const busy=pixels((x,z)=>Math.abs(z)<2 && Math.abs(x%3)<1.8?46:180);
  assert.ok(roofDemand(joints,0,0)<.1);
  const shadow=pixels(x=>x<0?65:180);
  assert.ok(roofDemand(shadow,0,0)<.1);
  assert.ok(roofDemand(busy,0,0)>roofDemand(null,0,0));
  assert.equal(roofDemand({colour:()=>false},0,0),roofDemand(null,0,0));
});
test('the same parked bodies and colours survive an independent split across a deck',()=>{
  function sample(xs,k) {
    const at=deckParking({});
    return xs.map(x=>{const r=at(x,16,k,k===3);return r?[r(),r(),r(),r()]:null;});
  }
  const xs=Array.from({length:80},(_,i)=>i*2.6-80);
  for (const k of [-1,0,1,2,3]) assert.deepEqual(sample(xs,k),[...sample(xs.slice(0,31),k),...sample(xs.slice(31),k)]);
  assert.notDeepEqual(sample(xs,1),sample(xs,2));
});

test('covered floors favour short walks and low decks without changing the roof survey',()=>{
  const g={levels:5,u0:0,u1:90,v0:0,v1:35,flat:false},sample=deckParking({},g);
  function count(k,u,top=false) {
    let n=0;
    for (let i=0;i<2000;i++) if (sample(i*40,12,k,top,{u,v:10})) n++;
    return n;
  }
  assert.ok(count(0,10)>count(0,45)+40);
  assert.ok(count(0,10)>count(3,10)+220);
  assert.equal(count(4,10,true),count(4,45,true));
});

test('both parking directions clear the guard wall and sit on the sloped slab',()=>{
  const W=(u,v,y)=>[u,y,v],f={dir:(u,v)=>[u,v]},random=rng(120);
  let car;
  const sink={instance:(...a)=>{car=a;},colliders:[]};
  for (const spine of [true,false]) for (const fv of [1,-1]) for (let i=0;i<200;i++) {
    parkCar(sink,W,f,{u:0,v:0,y:5,fv,lean:.05,spine},4,random);
    const [,x,y,z,yaw,,,,body]=car,nose=Math.sign(Math.cos(yaw))*fv;
    assert.ok(Math.abs(y-5-.05*x)<1e-7);
    assert.ok(Math.abs(Math.tan(car.at(-1))*Math.cos(yaw)-.05)<1e-7);
    for (const type of familyOf(TYPES[body])) {
      const s=SPECS[type],front=z*fv+(nose>0?s.front:-s.rear),rear=z*fv+(nose>0?s.rear:-s.front);
      assert.ok(front<(spine?2.43:2.65) && rear> -2.65);
    }
  }
});
