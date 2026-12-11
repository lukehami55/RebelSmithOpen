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

test('a band the photograph alone finds across one carriageway of a divided leg is no crosswalk unless its twin is crossed (42nd Pl)',async ()=>{
  const {dropLoneBands}=await import('./control.js');
  const node={x:0,z:0},other={x:14,z:0};
  const leg=(seenNorth,crossSouth)=>[
    {node,arm:{edge:{oneway:1},leaves:true,enters:false,dir:[0,-1],crosswalk:seenNorth,seen:seenNorth?{}:null}},
    {node:other,arm:{edge:{oneway:1},leaves:false,enters:true,dir:[0,-1],crosswalk:crossSouth,seen:null}}];
  const lone=leg(true,false);dropLoneBands(lone);
  assert.equal(lone[0].arm.crosswalk,false);
  const both=leg(true,true);dropLoneBands(both);
  assert.equal(both[0].arm.crosswalk,true);
  // A two-way leg is one arm: its band spans the road and stays.
  const two=[{node,arm:{edge:{oneway:0},leaves:true,enters:true,dir:[0,-1],crosswalk:true,seen:{}}}];dropLoneBands(two);
  assert.equal(two[0].arm.crosswalk,true);
});
