import test from 'node:test';
import assert from 'node:assert/strict';
import {readCover,inherit,CLASS} from './cover.js';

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

test('under crowns that close over a street the ground is grass where somebody mows, and forest floor in a wood',()=>{
  const cols=40,rows=20,make=()=>({cols,rows,step:1,bounds:[0,0,cols,rows],data:new Uint8Array(cols*rows).fill(255)}),none={data:new Uint8Array(cols*rows)},wood={data:new Uint8Array(cols*rows).fill(1)},rest=()=>CLASS.lawn,mid=10*cols+20;
  const lay=(woods,kept,gaps=[0,12,28])=>{const g=make();for (const c of gaps) for (let r=0;r<rows;r++) g.data[r*cols+c]=CLASS.lawn;inherit(g,woods,rest,kept);return g.data[mid];};
  assert.equal(lay(none,()=>2),CLASS.lawn);
  assert.equal(lay(none,()=>0),CLASS.forest);
  assert.equal(lay(wood,()=>2),CLASS.forest);
  // A wood that no map shows, behind the gardens: its edge is mown, its inside is not.
  assert.equal(lay(none,()=>2,[0]),CLASS.forest);
  // A park: grass near its lawns, forest floor where there is no open ground.
  assert.equal(lay(none,()=>1),CLASS.lawn);
  assert.equal(lay(none,()=>1,[]),CLASS.forest);
  assert.equal(lay(none,()=>2,[]),CLASS.forest);
  // Bare ground at the rim does not spread under the crowns of what is kept.
  const g=make();for (let r=0;r<rows;r++) g.data[r*cols]=CLASS.soil;inherit(g,none,rest,()=>2);
  assert.deepEqual([1,5].map(k=>g.data[10*cols+k]),[CLASS.soil,CLASS.lawn]);
});
