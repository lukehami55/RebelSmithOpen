import test from 'node:test';
import assert from 'node:assert/strict';
import {computeWorldOrigin,geoBounds,toGeo} from './geography.js';
import {loadVectors,applyGarages} from './vectors.js';
import {layoutOf} from '../gen/garages/build.js';
import {regularize} from '../gen/buildings/regularize.js';

const origin=computeWorldOrigin(45,-93),owned=[0,0,256,256],padded=[-64,-64,320,320];
const ring=[[225,30],[275,30],[275,65],[225,65]];
const feature=(parking,id,outer)=>({type:3,tags:{id,class:'parking'},raw:{parking,'parking:levels':'4'},
  geom:[{outer:outer.map(p=>toGeo(...p,origin)),holes:[]}]});

test('a multi-storey polygon without a building supplies one deck across a tile boundary',async()=>{
  const a=feature('multi-storey','p',ring),b=feature('rooftop','q',ring.map(([x,z])=>[x-90,z]));
  const source={theme:async name=>({errors:[],tiles:name==='base'?[{land_use:[a],infrastructure:[a,b]}]:[]})};
  const load=(box,pad)=>loadVectors(source,box,pad,origin,geoBounds(pad,origin),{signal:new AbortController().signal,count(){}});
  const left=await load(owned,padded),right=await load([256,0,512,256],[192,-64,576,320]);
  assert.equal(left.buildings.length,1);
  assert.equal(right.buildings.length,0);
  const [g]=left.buildings;
  assert.equal(g.kind,'parking');
  assert.equal(g.id,right.nearBuildings[0].id);
  assert.equal(left.parking.length+left.parkingFar.length,0);
  const lay=layoutOf({b:g,reg:regularize(g.outer)},{vectors:left,height:()=>0});
  assert.equal(lay.g.levels,4);
});

test('deck footprints respect existing uses, through streets, courtyards and mapped floor counts',()=>{
  function run(kind,options={},roads=[]) {
    const box=[225,30,275,65],g={id:'x',outer:ring,holes:[],box,parking:'multi-storey',levels:4,...options};
    const buildings=kind===null?[]:[{id:'b',outer:ring,holes:[],box,kind,levels:3,area:1750}];
    const out={nearBuildings:buildings.map(b=>({...b})),buildings,garages:[g],built:[],roads,returned:buildings.length};
    applyGarages(out,owned,padded);
    return out.buildings;
  }
  for (const kind of ['retail','office','hospital','house']) assert.equal(run(kind)[0].kind,kind);
  assert.equal(run('')[0].kind,'parking');
  assert.equal(run('')[0].levels,3);
  assert.equal(run(null,{holes:[ring]}).length,0);
  assert.equal(run(null,{parking:'rooftop'}).length,0);
  assert.equal(run(null,{},[{cls:'primary',box:[200,39,290,41],points:[[200,40],[290,40]]}]).length,0);
});
