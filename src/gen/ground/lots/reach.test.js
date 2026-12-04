import test from 'node:test';
import assert from 'node:assert/strict';
import {carReach} from './reach.js';

const tile=(extra={})=>({padded:[-64,-64,320,320],vectors:{roads:[],paths:[],parking:[],...extra}});
const box=pts=>{const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];};
const road=(points,service='')=>({cls:'service',service,points,box:box(points),width:6});
const walk=(points,sidewalk=false)=>({cls:'footway',points,box:box(points),sidewalk});
// A row of n stalls nosed north (aisle to the south), from x0 along z.
const row=(x0,z,n)=>{const r={};return Array.from({length:n},(_,k)=>({x:x0+k*2.75,z,fx:0,fz:-1,ux:1,uz:0,pitch:2.75,depth:5.5,row:r}));};
const paved=([a,b,c,d])=>(x,z)=>x>=a && x<c && z>=b && z<d;

test('a row on paving a drive reaches is kept; one on a plaza no road reaches is not',()=>{
  const cars=carReach(tile({roads:[road([[0,140],[200,140]])]}),paved([0,100,200,145]));
  assert.equal(cars.keep(row(20,110,8)).length,8);
  const plaza=carReach(tile({roads:[road([[0,10],[200,10]])]}),paved([0,100,200,145]));
  assert.equal(plaza.keep(row(20,110,8)).length,0);
});

test('a walk across the way in cuts it off; a sidewalk along a street does not',()=>{
  const roads=[road([[0,140],[200,140]])];
  assert.equal(carReach(tile({roads,paths:[walk([[0,130],[200,130]])]}),paved([0,100,200,145])).keep(row(20,110,8)).length,0);
  assert.equal(carReach(tile({roads,paths:[walk([[0,136],[200,136]],true)]}),paved([0,100,200,145])).keep(row(20,110,8)).length,8);
  // A sidewalk deep in a campus, far from any street, is not crossed.
  assert.equal(carReach(tile({roads,paths:[walk([[0,124],[200,124]],true)]}),paved([0,100,200,145])).keep(row(20,110,8)).length,0);
});

test('a row that starts in a mapped lot ends with it, and nothing stands on a walk',()=>{
  const lot={outer:[[0,90],[40,90],[40,130],[0,130]],holes:[],box:[0,90,40,130]};
  const cars=carReach(tile({parking:[lot]}),()=>true);
  const kept=cars.keep(row(20,110,12));
  assert.ok(kept.length>=7 && kept.every(p=>p.x<42),`${kept.length}`);
  const on=carReach(tile({parking:[lot],paths:[walk([[25,100],[25,120]])]}),()=>true).keep(row(4,110,6));
  assert.ok(on.length===6 || on.every(p=>Math.abs(p.x-25)>1.4));
});
