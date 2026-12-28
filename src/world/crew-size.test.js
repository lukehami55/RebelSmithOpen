import test from 'node:test';
import assert from 'node:assert/strict';
import {crewSize,snug,chipOf,SNUG,TILES} from './crew-size.js';

const mac='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',pc='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
test('a tab on an ARM chip has room for the compiled code of fewer builders',()=>{
  assert.equal(crewSize({cores:16,agent:pc,chip:'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)'}).tiles,TILES);
  assert.equal(crewSize({cores:16,agent:mac,chip:'ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Max)'}).tiles,SNUG);
  assert.equal(crewSize({cores:12,agent:pc,chip:'ANGLE (Qualcomm, Snapdragon X Elite Adreno, D3D11)'}).tiles,SNUG);
  assert.ok(snug('',mac) && !snug('',pc) && !snug('ANGLE (Intel, Intel(R) Iris(R) Xe)',pc));
});
test('few cores, little memory and a number asked for go before it',()=>{
  assert.equal(crewSize({cores:4,agent:mac}).tiles,2);
  assert.equal(crewSize({cores:2,agent:pc}).tiles,2);
  assert.equal(crewSize({cores:16,memory:4,agent:pc}).tiles,3);
  assert.equal(crewSize({cores:16,memory:4,agent:mac}).tiles,3);
  assert.equal(crewSize({cores:16,agent:mac,crew:6}).tiles,6);
  assert.deepEqual([4,7,8].map(cores=>crewSize({cores}).distance),[1,1,2]);
  assert.equal(crewSize({cores:16,agent:mac}).distance,1);
});
test('no renderer, no name',()=>{
  assert.equal(chipOf(null),'');
  assert.equal(chipOf({getContext:()=>({getExtension:()=>null})}),'');
  assert.equal(chipOf({getContext:()=>({getExtension:()=>({UNMASKED_RENDERER_WEBGL:1}),getParameter:()=>'Apple M5'})}),'Apple M5');
});
