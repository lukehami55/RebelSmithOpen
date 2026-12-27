import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';

const road=(cls,facts)=>({id:'a',points:[[0,128],[256,128]],cls,service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'Elm Street',box:[0,128,256,128],facts});
const homes=[];
for (let i=0;i<10;i++) for (const z of [108,140]) homes.push({box:[10+i*24,z,22+i*24,z+8],area:96});
const width=(roads,built,imagery=null)=>buildNetwork(roads,imagery,built,[0,0,256,256],{tile0:[0,0],scale:1}).edges[0];

test('a street whose photograph has not come is laid as wide as its like are where one has',()=>{
  const counted=width([road('residential',{tags:{lanes:'2'}})],homes);
  assert.ok(counted.half>=4 && counted.half<=4.75,`a counted street in town ${counted.half}`);
  const country=width([road('tertiary')],[]);
  assert.ok(country.rural && country.half<=4.3,`a country road ${country.half}`);
});
