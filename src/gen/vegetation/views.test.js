import test from 'node:test';
import assert from 'node:assert/strict';
import {crossings,viewsOf} from './views.js';
import {beneath,overgrown} from './wood-edge.js';
import {makeGrid} from './raster.js';
import {shrubSeed} from './species.js';

const street=(points,cls='residential')=>({cls,points}),house=(x,z)=>({box:[x-6,z-5,x+6,z+5],area:120,minHeight:0});

test('the ground between a house and its streets stays open, that behind it does not',()=>{
  const at=viewsOf({roads:[street([[0,0],[200,0]])],nearBuildings:[house(100,35)]},[0,0,200,200]);
  for (const [x,z] of [[100,20],[92,8],[112,4]]) assert.ok(at(x,z),`${x},${z}`);
  for (const [x,z] of [[100,60],[150,20],[40,10]]) assert.ok(!at(x,z),`${x},${z}`);
  // At a corner both faces are looked at.
  const both=viewsOf({roads:[street([[0,0],[200,0]]),street([[60,-50],[60,200]])],nearBuildings:[house(100,35)]},[0,0,200,200]);
  assert.ok(both(75,35) && both(100,15));
  // Nobody looks at a house from a freeway or a farm track.
  assert.ok(!viewsOf({roads:[street([[0,0],[200,0]],'motorway')],nearBuildings:[house(100,35)]},[0,0,200,200])(100,20));
});

test('the corners of a crossing stay open, the joint between two pieces of one street is none',()=>{
  const cross=[street([[0,0],[50,0]]),street([[50,0],[100,0]]),street([[50,0],[50,60]])];
  assert.deepEqual(crossings(cross),[[50,0]]);
  assert.deepEqual(crossings(cross.slice(0,2)),[]);
  const at=viewsOf({roads:cross,nearBuildings:[]},[0,-100,100,100]);
  assert.ok(at(60,12) && !at(75,20));
});

test('trees that stand apart on mown grass get no brush, a wood does, and among houses only a closed one',()=>{
  const grid=makeGrid([0,0,80,80],.5),n=grid.size,photo=(crown,green)=>{
    const seg={mask:new Uint8Array(n),vegMean:new Float32Array(n),rough:new Float32Array(n)};
    for (let j=0,k=0;j<grid.height;j++) for (let i=0;i<grid.width;i++,k++) {seg.mask[k]=crown(grid.x(i),grid.z(j))?1:0;seg.vegMean[k]=green;}
    return {grid,seg};
  };
  const rim={ox:-1,oz:0},park=photo((x,z)=>Math.hypot(x%10-5,z%10-5)<3.6,.2),wood=photo((x,z)=>x>30 && !(x%8<3 && z%8<3),.02),shut=photo(x=>x>30,.2);
  assert.ok(beneath(park,32,40,rim).lawn>.3 && beneath(wood,32,40,rim).lawn===0);
  const tile=homes=>({bounds:[0,0,80,80],vectors:{roads:[],nearBuildings:homes,zones:[],land:[],pitches:[]}});
  assert.ok(!overgrown(tile([]),park)(32,40,rim));
  assert.ok(overgrown(tile([]),wood)(32,40,rim));
  assert.ok(!overgrown(tile([house(44,62)]),wood)(32,40,rim));
  assert.ok(overgrown(tile([house(44,62)]),shut)(32,40,rim));
});

test('the vines and shoots of a wood edge turn before the crowns, a third of the vines scarlet',()=>{
  const seeds=Array.from({length:200},(_,i)=>shrubSeed('vine',(i+.5)/200)),red=seeds.filter(s=>Math.floor(s)===2).length;
  assert.ok(red>60 && red<76 && seeds.every(s=>s%1<.46 && s>=2));
  assert.ok(shrubSeed('mantle',.99)%1<.8 && Math.floor(shrubSeed('mantle',.99))===3);
});
