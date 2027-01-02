import test from 'node:test';
import assert from 'node:assert/strict';
import {MapWatch,better,mapless} from './map-outage.js';

const bare={degraded:['transportation: transportation: HTTP 503','buildings: buildings: no answer']},whole={degraded:[]};
const place=n=>new Set(Array.from({length:n},(_,i)=>`${i},0`));
function world(entries) {
  const w={tiles:new Map(entries),failed:new Map(),remade:[],remake(keys) {this.remade.push([...keys]);for (const k of keys) this.tiles.delete(k);}};
  return w;
}

test('only the lost street map makes a tile bare',()=>{
  assert.ok(mapless(bare));
  assert.ok(!mapless(whole) && !mapless({}));
  assert.ok(!mapless({degraded:['photographs','lidar','places: HTTP 500','road facts']}));
});

test('a tile made again is better with less missing, or with another photograph where there was none',()=>{
  assert.ok(better(['photographs: none'],['photographs: stand-in']));
  assert.ok(better(['photographs: none'],['photographs: no infrared']) && better(['photographs: no infrared'],['photographs: stand-in']));
  assert.ok(!better(['photographs: stand-in'],['photographs: no infrared']) && !better(['photographs: no infrared'],['photographs: no infrared']));
  assert.ok(!better(['photographs: stand-in'],['photographs: stand-in']));
  // By the block: the next service's photograph in place of the mosaic, and one right photograph of three.
  assert.ok(better(['photographs: mosaic 1, stand-in 3'],['photographs: stand-in 4']) && !better(['photographs: stand-in 4'],['photographs: mosaic 1, stand-in 3']));
  assert.ok(better(['photographs: stand-in 3'],['photographs: stand-in 2']) && !better(['photographs: stand-in 2'],['photographs: stand-in 2']));
  assert.ok(better(['photographs: mosaic 1'],['photographs: stand-in 1','photo dates']) && better(['photo dates'],[]) && !better([],['photo dates']) && !better(['photo dates'],['photo dates']));
  assert.ok(better(['photographs: stand-in','lidar'],['photographs: stand-in']));
  assert.ok(!better(['photographs: stand-in','lidar'],['road facts']));
});
test('an address is not entered on bare ground; one tile tries the map, and all are made again once it answers',()=>{
  const keys=place(20),w=world([...keys].map(k=>[k,bare])),watch=new MapWatch();
  const first=watch.update(w,keys,'3,0',1000);
  assert.ok(first.short && first.lost.length===20);
  assert.deepEqual(w.remade,[['3,0']],'the address itself is tried');
  // Under way: nothing more is dropped however long it takes.
  for (let t=2000;t<60000;t+=1000) watch.update(w,keys,'3,0',t);
  assert.equal(w.remade.length,1);
  // Still down: tried again, but not at once.
  w.tiles.set('3,0',bare);
  watch.update(w,keys,'3,0',61000);
  assert.equal(w.remade.length,1);
  watch.update(w,keys,'3,0',69500);
  assert.deepEqual(w.remade[1],['3,0']);
  // Back.
  w.tiles.set('3,0',whole);
  watch.update(w,keys,'3,0',72000);
  assert.equal(w.remade[2].length,19);
  for (const k of keys) w.tiles.set(k,whole);
  assert.deepEqual(watch.update(w,keys,'3,0',90000),{lost:[],short:false});
  assert.equal(w.remade.length,3);
});

test('tiles that keep failing for want of the map count too, those that fail for something else do not',()=>{
  const keys=place(20),w=world([]),watch=new MapWatch();
  for (const k of keys) w.failed.set(k,{count:2,message:'transportation: HTTP 503'});
  assert.ok(watch.update(w,keys,'3,0',0).short);
  for (const k of keys) w.failed.set(k,{count:2,message:'elevation: HTTP 503'});
  assert.ok(!watch.update(w,keys,'3,0',0).short);
  assert.deepEqual(w.remade,[]);
});

test('one street cut short at the edge does not hold the player up, but is asked for again',()=>{
  const keys=place(20),w=world([...keys].map(k=>[k,k==='9,0'?bare:whole])),watch=new MapWatch();
  assert.ok(!watch.update(w,keys,'3,0',10).short);
  assert.deepEqual(w.remade,[['9,0']]);
});
