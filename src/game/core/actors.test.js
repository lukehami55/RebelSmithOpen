import test from 'node:test';
import assert from 'node:assert/strict';
import {createActors} from './actors.js';

const row=(x,z)=>[x,5,z,.3,1,1,1,2,.5,.5,.5,1];
function world() {
  const tile=()=>({bounds:[0,0,256,256],instances:[{kind:'boat.canoe',count:3,data:new Float32Array([...row(10,10),...row(40,12),...row(80,30)])}],
    colliders:[[10,10],[40,12],[80,30]].map(([x,z])=>({kind:'boat',instance:{kind:'boat.canoe'},x,z,ring:[[x-1,z-1],[x+1,z-1],[x+1,z+1],[x-1,z+1]]}))});
  const rebuilt=[],w={tiles:new Map([['0,0',tile()]]),instancer:{prototypes:{'boat.canoe':{}},dirty:new Set(),fresh:new Set(),rebuild:k=>rebuilt.push(k)},rebuilt,fresh() {const t=tile();w.tiles.set('0,0',t);return t;}};
  return w;
}

test('taking a static thing hides it, drops its collider, and is remembered when the tile returns',()=>{
  const w=world(),actors=createActors(w),got=actors.take('boat.canoe',40.2,12.1);
  assert.equal(got.row[0],40);
  assert.equal(actors.take('boat.canoe',40,12),null,'one thing is taken once');
  assert.deepEqual(w.rebuilt,['boat.canoe'],'redrawn in the same frame');
  let t=w.tiles.get('0,0');
  assert.equal(t.instances[0].data[12+4],0);
  assert.deepEqual(t.colliders.map(c=>Boolean(c.gone)),[false,true,false]);
  t=w.fresh();
  assert.equal(actors.audit(40,12,50).length,2,'a fresh tile would draw it and block with it');
  actors.apply(t);
  assert.deepEqual(actors.audit(40,12,50),[]);
  assert.ok(actors.giveBack(got.key));
  assert.equal(t.instances[0].data[12+4],1);
  assert.ok(t.colliders.every(c=>!c.gone));
  actors.take('boat.canoe',10,10);actors.clear();
  assert.equal(actors.size,0);
});

test('bodies come from every holder, and one thing held twice is a fault',()=>{
  const actors=createActors({tiles:new Map()}),a={x:0,y:0,z:0},b={x:.1,y:0,z:0};
  actors.join('land',(x,z,r,push)=>push(a));
  actors.join('boats',(x,z,r,push)=>push(b));
  assert.equal(actors.near(0,0,5).length,2);
  assert.deepEqual(actors.near(0,0,5,{except:a}),[b]);
  assert.deepEqual(actors.near(0,0,5,{without:'boats'}),[a]);
  assert.equal(actors.audit(0,0,5)[0].what,'held twice');
});
