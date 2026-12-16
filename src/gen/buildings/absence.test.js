import test from 'node:test';
import assert from 'node:assert/strict';
import {footprintYear} from '../../data/building-footprints.js';
import {confirmedGone} from './absence.js';

const box=[505,10,519,24],ring=([w,n,e,s])=>[[w,n],[e,n],[e,s],[w,s]];
const b={id:'a',outer:ring(box),holes:[],box};

test('only outline updates date Overture footprints, never release or height dates',()=>{
  const records=[{property:'',update_time:'2018-02-01T00:00:00Z'},
    {property:'/properties/height',update_time:'2025-01-02'},
    {property:'/geometry',update_time:'2022-03-04'}];
  assert.equal(footprintYear(JSON.stringify(records)),2022);
  assert.equal(footprintYear(records.reverse()),2022);
  assert.equal(footprintYear('[{"version":"2023-06-18"}]'),null);
  assert.equal(footprintYear('bad'),null);
});

test('a fresh footprint can postdate both surveys',()=>{
  const tile={lidar:{year:2021},imagery:{year:2020,ndvi:()=>.45,color:()=>[75,120,72]}};
  assert.equal(confirmedGone({...b,sourceYear:2023},tile),false);
  assert.equal(confirmedGone({...b,sourceYear:2019},tile),true);
});

test('dry grass on a block boundary is read the same way in either tile',()=>{
  for (const tx of [1,2]) {
    const imagery={blockAt:()=>({source:'naip'}),
      ndvi:(x,z)=>z<30?.18:z<300?.005:.39,
      color:(x,z,out)=>Object.assign(out,z<30?[143,145,113]:[130,130,130])};
    const tile={tx,lidar:{year:2017},imagery};
    assert.equal(confirmedGone(b,tile),true);
    assert.equal(tile.decisions['absent|a'],true);
  }
});

test('missing bands, a partial photo or a grassy courtyard cannot erase a roof',()=>{
  const imagery={color:()=>[130,130,130],ndvi:()=>.5};
  const tile={lidar:{year:2017},imagery};
  imagery.blockAt=x=>x?{source:'basemap'}:{source:'naip'};
  assert.equal(confirmedGone(b,tile),false);
  imagery.blockAt=x=>x?null:{source:'naip'};
  assert.equal(confirmedGone(b,tile),false);
  imagery.blockAt=()=>({source:'naip'});
  imagery.ndvi=(x,z)=>x>506 && x<518 && z>11 && z<23?.5:-.05;
  assert.equal(confirmedGone({...b,holes:[ring([506,11,518,23])]},tile),false);
});
