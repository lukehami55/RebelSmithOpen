import test from 'node:test';
import assert from 'node:assert/strict';
import {pavementAge} from './age.js';
import {createGrid} from './raster.js';

test('aggregate changes across highway and local pavement without changing wear bytes',()=>{
  const bounds=[0,0,48,48],mask=createGrid(bounds,1,Uint8Array);
  for (const cls of ['unclassified','motorway']) {
    const tile={imagery,vectors:{roads:[road(1,cls,-20,70)],parking:[]}};
    assert.deepEqual(pavementAge(tile,bounds,48,mask),pavementAge(tile,bounds,48));
    assert.equal(mask.data[24*48+24],cls==='motorway'?218:0);
  }
});

const imagery={ndvi:()=>0,color(x,z,c){c.fill(132);return c;}};
const road=(id,cls,x0,x1)=>({id,cls,points:[[x0,24],[x1,24]],box:[x0,24,x1,24]});
const read=(roads,w=0)=>{
  const tile={imagery,vectors:{roads,parking:[]}};
  const age=pavementAge(tile,[w,0,w+48,48],48);
  return x=>age[(24*48)+x-w];
};

test('measured wear survives way splits, tile overlaps and road class changes',()=>{
  const whole=read([road(1,'trunk',-28,100)]);
  const split=[road(2,'motorway',-28,32),road(3,'motorway',32,100)];
  const west=read(split),east=read(split,24),local=read([road(4,'unclassified',-28,100)]);
  for (let x=24;x<48;x++) {
    assert.equal(west(x),east(x));
    assert.equal(west(x),whole(x));
    assert.equal(local(x),west(x));
  }
});

test('aerial finish bins preserve the upper median and reject coloured outliers',()=>{
  const lot={id:4,box:[0,0,48,48],outer:[[0,0],[48,0],[48,48],[0,48]]};
  for (const [l,expected] of [[96,.14],[97,.38],[121,.38],[122,.62],[146,.62],[147,.86]]) {
    const samples=Array.from({length:12},(_,i)=>({r:100,g:100,b:100,l:i%2?l:76}));
    samples.push({r:0,g:100,b:0,l:65});
    const tile={imagery,evidence:{samples:()=>samples},vectors:{roads:[],parking:[lot]}};
    const age=pavementAge(tile,[0,0,48,48],48);
    assert.equal(age[24*48+24],Math.round(expected*255));
  }
});
