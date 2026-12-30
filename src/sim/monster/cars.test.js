import test from 'node:test';
import assert from 'node:assert/strict';
import {createCars} from './cars.js';

/** A garage of three decks with a car over a car on each, and the street beside it. */
function garage() {
  const parked=new Set(),own=new Set(),decks=new Set([3,6,9]);
  const make=(x,y,z)=>{const f={x,y,z,yaw:0,spec:{height:1.5},wear:[0,0,0,0],cell:{},garage:7};parked.add(f);return f;};
  const up=[3,6,9].map(y=>make(5,y,5)),street=make(5,0,14),beside=make(40,6,5);
  const fleet={parkedNear(x,z,r,visit) {for (const f of parked) if (Math.hypot(f.x-x,f.z-z)<r) visit(f);},
    take(f) {parked.delete(f);f.cell=null;const c={...f,wear:[0,0,0,0]};own.add(c);return c;},remove(c) {own.delete(c);},putBack(f) {f.cell={};parked.add(f);},forget() {}};
  const view={colliders:()=>[],groundAt:()=>({y:0}),floorAt:(x,z,y)=>({y:x<20 && z<10?Math.max(0,...[...decks].filter(d=>d<=y)):x>=20?6:0})};
  const wrecks={list:[],reset() {}},cars=createCars({fleet,view,wrecks,depth:()=>1});
  return {cars,parked,own,decks,up,street,beside,ring:[[0,0],[10,0],[10,10],[0,10]]};
}
const run=(cars,s)=>{for (let t=0;t<s;t+=1/60) cars.update(1/60);};

test('what is parked on a deck that comes down goes down with it and lies in the rubble; what is still carried stays',()=>{
  const g=garage();
  g.decks.delete(6);g.decks.delete(9);
  g.cars.unfloored({ring:g.ring,y:0});
  run(g.cars,4);
  assert.deepEqual([...g.parked].sort((a,b)=>a.y-b.y),[g.street,g.up[0],g.beside]);
  assert.equal(g.own.size,2);
  for (const c of g.own) assert.ok(c.y>=3 && c.y<8,String(c.y));
  assert.ok(Math.abs([...g.own][0].y-[...g.own][1].y)>.5,'one on the other, not one in the other');
});
test('they stand in their places again for the next round, and only those since a moment for a replay',()=>{
  const g=garage();
  g.decks.delete(9);g.cars.unfloored({ring:g.ring,y:0});run(g.cars,1);
  const n=g.cars.crushed;
  g.decks.clear();g.cars.unfloored({ring:g.ring,y:0});run(g.cars,1);
  assert.equal(g.own.size,3);
  g.cars.back(n);
  assert.equal(g.own.size,1);assert.equal(g.parked.size,4);
  g.cars.restore();
  assert.equal(g.own.size,0);assert.equal(g.parked.size,5);
});
