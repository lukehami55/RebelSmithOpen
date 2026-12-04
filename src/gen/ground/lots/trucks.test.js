import test from 'node:test';
import assert from 'node:assert/strict';
import {parkRigs,planRigs,rigLots} from './trucks.js';
import {StallSet} from './stalls.js';

const lot={id:'l',name:'',outer:[[0,0],[200,0],[200,120],[0,120]],holes:[],box:[0,0,200,120]};
const tile=(places)=>({padded:[-64,-64,320,320],vectors:{parking:[lot],places,nearBuildings:[]}});

test('rig rows only where the lot serves trucks, long and slanted, the same in every tile',()=>{
  assert.equal(rigLots(tile([{category:'restaurant',name:'Diner',x:100,z:60}])).length,0);
  const t=tile([{category:'truck_gas_station',name:'Stop',x:100,z:160}]),plan={open:()=>true,set:new StallSet(),islands:[]};
  const rigs=planRigs(t,plan);
  assert.ok(rigs.length>=30,`${rigs.length}`);
  for (const p of rigs) {
    assert.ok(p.depth>20 && p.pitch>4 && p.angled);
    const lean=Math.abs(p.fx*p.ux+p.fz*p.uz);
    assert.ok(lean>.3 && lean<.6,`lean ${lean}`);
  }
  // Another tile's window over the same lot lays the same stalls.
  const again=planRigs({...t,padded:[100,-64,484,320]},{open:()=>true,set:new StallSet(),islands:[]});
  assert.deepEqual(again.map(p=>`${p.x.toFixed(2)},${p.z.toFixed(2)}`),rigs.map(p=>`${p.x.toFixed(2)},${p.z.toFixed(2)}`));
  const {data}=parkRigs(rigs,[0,0,256,256],()=>0);
  assert.ok(data.length>0 && data.length%12===0);
  assert.ok([...Array(data.length/12).keys()].every(k=>data[k*12+7]===11 || data[k*12+7]===12));
});
