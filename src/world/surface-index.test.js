import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from './world.js';
import {buildSurfaceIndex,grassGround,sampleSurface} from './surface-index.js';

test('a razed triangle is no ground, never NaN', () => {
  const walk={material:'sidewalk',position:new Float32Array([0,1,0, 4,1,0, 0,1,4, 4,1,4]),index:new Uint32Array([0,2,1, 1,2,3])};
  const tile={index:buildSurfaceIndex([walk],[0,0,8,8]),packets:[walk],bounds:[0,0,8,8]};
  assert.equal(sampleSurface(tile,1,1).y,1);
  walk.onDeck=true;
  assert.equal(sampleSurface(tile,1,1).onDeck,true);
  assert.equal(sampleSurface(tile,1,1,Infinity,.6,'deck'),null);
  // world.raze fills a destroyed part's index with one corner: the cell still lists its triangles.
  walk.index.fill(walk.index[0]);
  assert.equal(sampleSurface(tile,1,1),null);
  assert.equal(sampleSurface(tile,3,3),null);
});

const triangle=(material,y)=>({material,position:new Float32Array([0,y,0, 8,y,0, 0,y,8]),index:new Uint32Array([0,1,2])});
function indexed(packets) {
  const bounds=[0,0,12,12];
  return {bounds,packets,index:buildSurfaceIndex(packets,bounds)};
}

test('each cell stays in mesh order, including multiple triangles and an intervening deck',()=>{
  const a=triangle('ground',1),deck=triangle('deck',3),b=triangle('ground',2);
  a.index=new Uint32Array([0,1,2,2,1,0]);
  const tile=indexed([a,triangle('unwalkable',5),deck,b]),{data,starts}=tile.index;
  for (let cell=0;cell<starts.length-1;cell++) {
    assert.deepEqual(Array.from(data.slice(starts[cell],starts[cell+1]),ref=>ref>>>22),[0,0,2,3]);
  }
  assert.equal(grassGround(tile,1,1),false);
  deck.index.fill(0);
  assert.equal(grassGround(tile,1,1),true);
  assert.equal(grassGround(indexed([triangle('deck',1)]),1,1),false);
});

test('grass matches the full surface at cell and triangle edges, holes and razed faces',()=>{
  const mesh=triangle('ground',2);
  mesh.index=new Uint32Array([0,0,0,0,1,2,2,1,0]);
  const tile=indexed([mesh]);
  assert.equal(tile.index.starts[1],2);
  for (const start of [3,6]) {
    mesh.index.fill(0,start,start+3);
    for (const x of [-.01,0,3.99999,4,4.0005,4.002,8,10,12]) {
      for (const z of [0,1,4,4.001,8,10,12]) {
        assert.equal(grassGround(tile,x,z),sampleSurface(tile,x,z)?.surface==='ground',x+','+z);
      }
    }
    assert.equal(grassGround(tile,4,4.0005),start===3);
  }
  assert.equal(grassGround(indexed([]),1,1),false);
});

test('grass clearance respects tile presence, distant terrain and destruction',()=>{
  const world=Object.assign(Object.create(World.prototype),{tiles:new Map(),destroyed:new Set()});
  const check=expected=>{
    assert.equal(world.groundAt(1,1)?.surface==='ground',expected);
    assert.equal(world.grassGround(1,1),expected);
  };
  check(false);
  world.distant={heightAt:()=>0};
  check(true);
  const mesh=triangle('ground',1);
  mesh.parts=[{id:'test',start:0,count:3}];
  const tile={...indexed([mesh]),group:{children:[]},colliders:[]};
  world.tiles.set('0,0',tile);
  check(true);
  assert.equal(world.destroy('test'),true);
  check(false);
  world.tiles.clear();
  check(true);
  world.distant.heightAt=()=>null;
  check(false);
});

test('a cell asked again answers from its kept sides as from its corners, also when ground goes and comes back',()=>{
  let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647;
  const mesh=(material,many)=>{const position=new Float32Array(many*9),index=new Uint32Array(many*3).map((_,i)=>i);
    for (let t=0;t<many;t++) {const x=random()*30-1,z=random()*30-1,y=random()*9;for (let c=0;c<3;c++) position.set([x+random()*7,y+random(),z+random()*7],t*9+c*3);}
    return {material,position,index};};
  const packets=[mesh('ground',90),mesh('deck',30),{...mesh('street',90),onDeck:true},mesh('curb',40)],bounds=[0,0,28,28],index=buildSurfaceIndex(packets,bounds),tile={bounds,packets,index};
  // A copy of the index has another number: asked once in each cell, it never has kept sides.
  const fresh=(...q)=>sampleSurface({bounds,packets,index:{...index,id:undefined}},...q);
  const spots=Array.from({length:400},()=>[random()*28,random()*28,random()<.3?Infinity:random()*10,.6,random()<.3?'deck':null]);
  const same=()=>{let hits=0;for (let k=0;k<3;k++) for (const q of spots) {const a=sampleSurface(tile,...q);assert.deepEqual(a,fresh(...q));if (a) hits++;}return hits;};
  const all=same(),whole=packets.map(p=>p.index.slice());
  for (const p of packets) for (let t=0;t<p.index.length;t+=6) p.index.fill(p.index[t],t,t+3);
  assert.ok(same()<all);
  packets.forEach((p,i)=>p.index.set(whole[i]));
  assert.equal(same(),all);
});
