import test from 'node:test';
import assert from 'node:assert/strict';
import {computeWorldOrigin,toGeo} from '../../data/geography.js';
import {clearPads,padsOf} from './pad.js';

const origin=computeWorldOrigin(44.917,-93.205),at=(x,z)=>{const [lat,lon]=toGeo(x,z,origin);return {lat,lon};};
const holes=[{start:at(100,100),target:at(100,150)}];
const row=(x,z,sy=1)=>[x,0,z,0,1,sy,1,0,1,1,1,0];
const tile=()=>{
  const list=[{x:101,z:98,r:4,h:14,species:'spruce'},{x:107,z:100,r:4,h:20,species:'oak'},{x:100.5,z:124,r:4,h:14,species:'spruce'},{x:100.2,z:150.4,r:3,h:9,species:'oak'}];
  return {bounds:[0,0,256,256],meta:{vegetation:{list}},
    instances:[{kind:'veg:spruce',count:2,data:Float32Array.from([...row(101,98),...row(100.5,124)])},{kind:'veg:oak',count:2,data:Float32Array.from([...row(107,100),...row(100.2,150.4)])},
      {kind:'veg:shrub',count:2,data:Float32Array.from([...row(100.3,102,4),...row(112,102)])},{kind:'lamp',count:1,data:Float32Array.from(row(100,100))}],
    colliders:list.map(t=>({type:'cylinder',kind:'tree',x:t.x,z:t.z,r:.3}))};
};
test('a pad lies from behind the tee to where the disc is away, and another about the basket',()=>{
  const [tee,basket]=padsOf(holes,origin).map(p=>p.map(v=>Math.round(v*10)/10));
  assert.deepEqual(tee,[100,96.4,100,106]);
  assert.deepEqual(basket,[100,148.8,100,151.2]);
});
test('what hangs or stands in a pad goes, drawn and solid; what is high above it or beside the fairway stays',()=>{
  const t=tile();
  assert.equal(clearPads(t,padsOf(holes,origin)),3);
  assert.deepEqual(t.meta.vegetation.list.map(q=>!!q.gone),[true,false,false,true]);
  assert.deepEqual(t.colliders.map(q=>!!q.gone),[true,false,false,true]);
  const drawn=p=>[p.data[5],p.data[17]].map(Boolean);
  assert.deepEqual(t.instances.slice(0,3).map(drawn),[[false,true],[true,false],[false,true]]);
  assert.equal(t.instances[3].data[5],1);
});
test('a tile without a pad is left alone',()=>{
  const t={...tile(),bounds:[512,512,768,768]};
  assert.equal(clearPads(t,padsOf(holes,origin)),0);
  assert.ok(t.colliders.every(c=>!c.gone));
});
