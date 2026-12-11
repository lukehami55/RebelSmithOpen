import test from 'node:test';
import assert from 'node:assert/strict';
import {readCover,CLASS} from './cover.js';

test('a narrow straw verge stays dry between pavement and irrigated turf on either side of a tile edge',()=>{
  const vectors={woods:[],farmland:[],wetland:[],sand:[],zones:[]};
  const imagery={
    color(x,z,out) {
      const c=z<0?[110,112,114]:z<5?[163,148,119]:[99,135,83];
      for (let i=0;i<3;i++) out[i]=c[i];
      return out;
    },
    ndvi:(x,z)=>z<0?-.35:z<5?-.04:.35,nir:(x,z)=>z<0?60:z<5?151:210,
  };
  const tile={vectors,imagery,region:{arid:false},evidence:{tone:(x,z,out)=>{out.turf=.1;}}};
  const sample=w=>{
    const {grid,condition}=readCover(tile,[w,-24,w+80,40],1,{taken:(x,z)=>z<0});
    const at=z=>(z+24)*grid.cols-w;
    assert.equal(grid.data[at(2)],CLASS.lawn);
    assert.ok(condition[at(2)]<100);
    assert.ok(condition[at(20)]>190);
    return Array.from({length:20},(_,i)=>condition[at(i)]);
  };
  assert.deepEqual(sample(-24),sample(-56));
});
