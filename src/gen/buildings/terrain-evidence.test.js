import assert from 'node:assert/strict';
import {test} from 'node:test';
import {doubtfulTallRoof,geologicalFootprint,terrainEvidence} from './terrain-evidence.js';

const outer=[[0,0],[36,0],[36,26],[0,26]],box=[0,0,36,26];
const footprint={outer,box,holes:[],height:0,levels:0,kind:''};

test('an untyped footprint on a mapped landform does not get a deep building foundation',()=>{
  const grade=(x,z)=>87+x+z*.65,terrain=terrainEvidence(footprint,grade,[{outer,box}]);
  assert.ok(terrain.relief>20);
  assert.equal(geologicalFootprint(footprint,terrain),true);
  assert.equal(geologicalFootprint({...footprint,height:7,kind:'house'},terrain),false);
  assert.equal(geologicalFootprint(footprint,terrain,{roofShare:.71,roofCoverage:.78}),false);
  assert.equal(geologicalFootprint(footprint,terrainEvidence(footprint,grade)),false);
});

test('weak high returns on a hillside do not override a low mapped building',()=>{
  const terrain={relief:26},returns={ridge:37,localHeight:5,roofShare:.05,groundShare:.52,roofCoverage:.22,confidence:.36};
  assert.equal(doubtfulTallRoof(returns,terrain,{height:6}),true);
  assert.equal(doubtfulTallRoof({...returns,roofShare:.82,roofCoverage:.67},terrain,{}),false);
  assert.equal(doubtfulTallRoof(returns,{relief:2},{}),false);
  assert.equal(doubtfulTallRoof(returns,terrain,{levels:11}),false);
});
