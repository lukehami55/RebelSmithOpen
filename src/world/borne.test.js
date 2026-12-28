import test from 'node:test';
import assert from 'node:assert/strict';
import {Borne} from './borne.js';
import {Reveal} from './reveal.js';
import {Instancer} from '../render/instancer.js';
import {parkedPackets} from '../game/vehicles/parked.js';

const mesh=packet=>({visible:false,userData:{packet}});
function setup() {
  const cars=new Set(),fleet={addPacket(p) {const list=[p.name];list.forEach(c=>cars.add(c));return list;},removePacket(list) {list.forEach(c=>cars.delete(c));}};
  const world={tiles:new Map(),radius:640,distant:{dirty:false},near:{again() {}},instancer:new Instancer({add() {},remove() {}},{},{'car.parked':parkedPackets(()=>fleet)})};
  world.reveal=new Reveal(world);world.borne=new Borne(world);
  const tile=(tx,bears,on)=>{const t={key:`${tx},0`,tx,tz:0,shown:false,meta:{garages:{bears}},group:{visible:false,children:[mesh({}),...on.map(id=>mesh({on:id}))]},
    instances:[{kind:'car.parked',count:1,name:`lot ${tx}`},...on.map(id=>({kind:'car.parked',count:1,name:`deck ${tx}`,on:id}))]};world.tiles.set(t.key,t);return t;};
  return {world,tile,cars,r:world.reveal};
}
const deck=t=>t.group.children[1].visible;

test('decks and their cars wait for the garage a neighbour makes, and go with it',()=>{
  const {tile,cars,r}=setup(),part=tile(0,[],['b:1']),owner=tile(1,['b:1'],['b:1']),other=tile(2,[],['b:2']);
  r.show(part);r.show(other);
  assert.deepEqual([...cars].sort(),['lot 0','lot 2']);
  assert.equal(deck(part),false);assert.equal(part.group.children[0].visible,true);
  r.show(owner);
  assert.deepEqual([...cars].sort(),['deck 0','deck 1','lot 0','lot 1','lot 2'],'in the same frame, on every tile');
  assert.ok(deck(part) && deck(owner) && !deck(other),'another garage is still to come');
  r.hide(owner);
  assert.deepEqual([...cars].sort(),['lot 0','lot 2']);
  assert.equal(deck(part),false);
  r.show(owner);r.hide(part);
  assert.deepEqual([...cars].sort(),['deck 1','lot 1','lot 2']);
  r.show(part);
  assert.ok(cars.has('deck 0') && deck(part),'its garage stands already');
});

test('a tile made anew in the place of the garage\'s takes its decks along',()=>{
  const {world,tile,cars,r}=setup(),part=tile(0,[],['b:1']),owner=tile(1,['b:1'],['b:1']);
  r.show(part);r.show(owner);
  world.tiles.delete(owner.key);world.borne.went(owner);world.instancer.remove(owner.key); // world.drop
  assert.equal(cars.has('deck 0') || deck(part),false);
  r.show(tile(1,['b:1'],['b:1']));
  assert.ok(cars.has('deck 0') && deck(part));
});
