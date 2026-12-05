import test from 'node:test';
import assert from 'node:assert/strict';
import {stopArms} from './control.js';

const node={x:0,z:0};
// Four arms: east (edge leaves the node), west (edge arrives), north, south.
const arm=(dx,dz,out)=>({edge:{half:4},dir:[dx,dz],out,enters:true,inner:false});
const E=arm(1,0,true),W=arm(-1,0,false),N=arm(0,-1,true),S=arm(0,1,false),arms=[E,W,N,S];

test('a mapped stop on an approach stops that approach only', () => {
  const got=stopArms(node,arms,[{kind:'stop',point:[-9,1.5],tags:{}}]);
  assert.deepEqual([...got],[W]);
  assert.equal(stopArms(node,arms,[]),null);
});
test('a stop on the junction node takes its direction; stop=all stops all', () => {
  assert.deepEqual([...stopArms(node,arms,[{kind:'stop',point:[0,0],tags:{direction:'backward'}}])].sort(),[E,N].sort());
  assert.equal(stopArms(node,arms,[{kind:'stop',point:[1,0],tags:{stop:'all'}}]).size,4);
});
