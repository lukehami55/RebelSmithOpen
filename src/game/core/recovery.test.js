import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecovery} from './recovery.js';

const car=(speed,upY=1)=>({state:{x:0,y:0,z:0,speed,upY}});
test('repair at walking speed or inverted, never while driving or falling fast upright',()=>{
  for (const [speed,upY,allowed] of [[0,1,true],[2,1,true],[2.01,1,false],[30,.1,false],[18,-.1,true],[8,-1,true]]) {
    const v=car(speed,upY),r=createRecovery();
    r.update(v,.1);
    assert.equal(r.request(v)===null,allowed);
  }
});
test('a rejected press does not consume recovery and repeated repairs need a pause',()=>{
  const v=car(20),r=createRecovery();
  assert.ok(r.request(v));
  v.state.speed=0;
  assert.equal(r.request(v),null);
  assert.ok(r.request(v));
  r.update(v,1);
  assert.ok(r.request(v));
  r.update(v,.51);
  assert.equal(r.request(v),null);
});
test('a bouncing car can be stuck, movement or a different car breaks confinement',()=>{
  const v=car(4),r=createRecovery();
  for(let i=0;i<30;i++) {v.state.y+=.4;r.update(v,.1);}
  assert.ok(r.request(v));
  for(let i=0;i<30;i++) {v.state.x=i%2*.3;r.update(v,.1);}
  assert.ok(r.request(car(4)));
  assert.equal(r.request(v),null);
});
