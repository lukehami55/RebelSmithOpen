import test from 'node:test';
import assert from 'node:assert/strict';
import {ashore} from './piers.js';
const box=(x0,z0,x1,z1)=>({outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[],box:[x0,z0,x1,z1]}),way=(id,points,more={})=>({id,points,box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],...more});
test('what runs along a pier over water goes, what is ashore or a bridge stays',()=>{
  const pier={...box(0,0,20,200),kind:'pier'},sea=box(-500,50,500,900);
  const out=ashore([way('wharf',[[10,40],[10,190]]),way('street',[[-80,10],[90,10]]),way('span',[[10,60],[10,180]],{bridge:true})],[pier],[sea]);
  assert.deepEqual(out.map(r=>r.id),['street','span']);
});
