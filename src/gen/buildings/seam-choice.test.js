import test from 'node:test';
import assert from 'node:assert/strict';
import {frame} from './poly.js';
import {kindOf} from './classify.js';
import {chooseEntry} from './houseplan.js';
import {rng} from '../../core/rng.js';

const near={touching:0,bigger:0,medianArea:110,count:8},zone={residential:1};
const home=o=>({area:110,len:13,wid:8.5,fill:1,verts:4,levels:0,dense:true,near,zone,region:{biome:'northeast'},road:{},...o});
const ROOFS=[undefined,{good:true,flat:true,eave:9.8,ridge:9.9},{good:true,flat:false,eave:5.6,ridge:9.2}];

test('a home is the same kind of home whichever roof its tile has measured',()=>{
  for (const mapped of [0,5,8.6,9.8]) for (const newEngland of [true,false]) {
    const kinds=new Set(ROOFS.map(seen=>kindOf(home({newEngland,seen,height:seen?.ridge ?? mapped}),mapped)));
    assert.equal(kinds.size,1,`${mapped} ${newEngland}: ${[...kinds]}`);
  }
});

test('three flats stand in old New England streets, not under every tall roof of the Northeast',()=>{
  assert.equal(kindOf(home({newEngland:true,height:9.8}),9.8),'tripledecker');
  assert.equal(kindOf(home({newEngland:false,height:9.8}),9.8),'house');
  assert.equal(kindOf(home({newEngland:true,height:8.6}),8.6),'house');
});

test('door and garage do not hang on how often the house drew before',()=>{
  const run={u0:0,v0:10,ru:1,rv:0,nu:0,nv:1,len:14,reach:10};
  for (let seed=1;seed<40;seed++) {
    const at=calls=>{
      const random=rng(seed);
      for (let k=0;k<calls;k++) random();
      const e=chooseEntry([run],{tile:{},f:frame(0,0,0),area:150,drives:[],random,seed,tall:seed%2===0,old:false});
      return [e.door?.s,e.garage?.s,e.garage?.w];
    };
    assert.deepEqual(at(0),at(5));
  }
});
