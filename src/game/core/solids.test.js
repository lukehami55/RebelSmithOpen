import test from 'node:test';
import assert from 'node:assert/strict';
import {createSolids} from './solids.js';
import {packSolid} from '../physics/solid.js';
import {foldNear} from '../../core/fold.js';
import {STRIDE} from '../../core/packets.js';
import {NearDetail} from '../../world/near.js';
import {World} from '../../world/world.js';

const BOUNDS=[0,0,256,256];
/** Two walls or two railings across the way, one behind the other: a's at x, b's 20 m on, n strips each. */
function pair(material,x,n,more) {
  const position=[],normal=[],color=[],index=[];
  for (const at of [x,x+20]) for (let k=0;k<n;k++) {
    const b=position.length/3,z=100+k*20/n,e=z+20/n;
    position.push(at,0,z,at,0,e,at,3,e,at,3,z);
    for (let i=0;i<4;i++) {normal.push(32767,0,0);color.push(9,9,9);}
    index.push(b,b+1,b+2,b,b+2,b+3);
  }
  return {material,position:new Float32Array(position),normal:new Int16Array(normal),color:new Uint8Array(color),index:new Uint16Array(index),bounds:[x,0,100,x+20,3,120],parts:[{id:'a',start:0,count:n*6},{id:'b',start:n*6,count:n*6}],...more};
}
/** A tile as its worker sends it, with the index of its solid triangles. */
function sent() {
  const packets=[pair('bldgWall',60,4),pair('bldgDetail',62,450,{fade:[70,110]})];
  foldNear(packets);
  assert.ok(packets[1].folded);
  return structuredClone({packets,solid:packSolid(packets,BOUNDS)});
}
function setup() {
  const listeners=[],world={tiles:new Map(),destroyed:new Set(),quick:false,groundAt:()=>({y:-50}),colliders:()=>[],onTile:f=>{listeners.push(f);},
    mesh:packet=>({userData:{packet},visible:false,frustumCulled:true,geometry:{index:{addUpdateRange() {}},setDrawRange() {},dispose() {}}})};
  const near=new NearDetail(world),solids=createSolids(world);
  return {world,solids,
    put(made) {
      const tile={key:'0,0',tx:0,tz:0,bounds:BOUNDS,packets:made.packets,solid:made.solid,colliders:[],instances:[],meta:{},source:{},group:{children:[],add(m) {this.children.push(m);},remove(m) {this.children.splice(this.children.indexOf(m),1);}}};
      tile.fading=near.entries(tile);
      for (const id of world.destroyed) World.prototype.raze.call(world,tile,id);
      world.tiles.set(tile.key,tile);
      for (const f of listeners) f('add',tile);
      return tile;
    },
    take(tile) {world.tiles.delete(tile.key);near.leave(tile);for (const f of listeners) f('remove',tile);},
    destroy(id) {world.destroyed.add(id);for (const t of world.tiles.values()) World.prototype.raze.call(world,t,id);},
    /** The eye goes to x: detail comes out or is put away. */
    go(x) {for (let k=0;k<3;k++) near.update(x,110,{x,y:1,z:110});solids.update(x,110,true);},
    /** Where a shot along the way from x=30 strikes, thing by thing. */
    strikes() {
      const out=[];
      for (let x=30;;) {const h=solids.raycast(x,1,110.2,1,0,0,100,{ground:false});if (!h) return out;out.push([Math.round(h.x),h.material]);x=h.x+.01;}
    }};
}
const ALL=[[60,'bldgWall'],[62,'bldgDetail'],[80,'bldgWall'],[82,'bldgDetail']],LEFT=ALL.slice(2);

test('what is struck before its close detail is out is not met when that comes out, and what stands is',()=>{
  const s=setup(),tile=s.put(sent());
  assert.ok(tile.packets[1].folded && !tile.packets[1].open);
  assert.deepEqual(s.strikes(),[ALL[0],ALL[2]],'in the frame it comes, by the index that came with it');
  s.go(-300);
  s.destroy('a');
  assert.deepEqual(s.strikes(),[LEFT[0]]);
  s.go(40);
  assert.deepEqual(s.strikes(),LEFT);
});
test('struck while its close detail is out, it stays away when that is put away and comes out again',()=>{
  const s=setup();
  s.put(sent());
  s.go(40);
  assert.deepEqual(s.strikes(),ALL);
  s.destroy('a');
  assert.deepEqual(s.strikes(),LEFT);
  s.go(-300);s.go(40);
  assert.deepEqual(s.strikes(),LEFT);
});
test('a tile that comes back is met as it was left, from the shelf and made anew',()=>{
  for (const out of [false,true]) {
    const s=setup(),made=sent(),tile=s.put(made);
    if (out) s.go(40);
    s.destroy('a');
    s.take(tile);
    assert.deepEqual(s.strikes(),[]);
    const back=s.put(made); // the very packets it stood with
    assert.deepEqual(s.strikes().filter(h=>h[1]==='bldgWall'),[LEFT[0]]);
    s.go(40);
    assert.deepEqual(s.strikes(),LEFT);
    s.take(back);
    s.put(sent()); // as its worker or the disk has it: whole, and its index too
    s.go(40);
    assert.deepEqual(s.strikes(),LEFT);
  }
});
test('leaves that hold one back are those of shrubs and hedges; under a tree the way is free',()=>{
  const s=setup(),tile=s.put(sent()),plant=(form,x,size)=>{const data=new Float32Array(STRIDE);data.set([x,0,40,0,size,size,size]);return {kind:'veg:'+form,count:1,data};};
  tile.instances=[plant('maple',40,1),plant('thicket',80,1)];
  assert.equal(s.solids.brush(41,40,1.6),0);
  assert.ok(s.solids.brush(80.2,40,1.6)>.5);
  assert.equal(s.solids.brush(80.2,40,4),0);
});
