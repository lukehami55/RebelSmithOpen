import test from 'node:test';
import assert from 'node:assert/strict';
import {furnitureKinds} from './props-furniture.js';
import {poleKinds} from './props-poles.js';
import {merge} from './props-shapes.js';
import {Placer} from '../gen/props/place.js';

test('furniture and lamps fit their original triangle budgets, including shelter glazing',()=>{
  const make=(parts,range,castShadow=true)=>({geometry:merge(parts),range,castShadow});
  const all={...furnitureKinds(make),...poleKinds(make)};
  for (const [kind,budget] of Object.entries({hydrant:237,bench:236,bin:240,planter:228,shelter:440,'mailbox.cluster':201,
    'utility.cabinet':132,'utility.transformer':204,'lamp.street':434,'lamp.highway':350,'lamp.residential':368,'lamp.flood':386})) {
    const parts=all[kind].parts ?? [all[kind]];
    let count=0;
    for(const {geometry:g} of parts) {
      count+=g.attributes.position.count/3;
      for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite),kind);
      const n=g.attributes.normal;
      for(let i=0;i<n.count;i++) assert.ok(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.99,kind);
    }
    assert.ok(count<=budget,kind);
  }
  const [frame,glass]=all.shelter.parts;
  assert.equal(glass.castShadow,false);
  assert.equal(glass.range,frame.range);
  const uv=frame.geometry.attributes.uv;
  assert.ok(uv.array.some((v,i)=>i%2 && v===5),'shelter has a night light');
});

test('a placed fixture samples grade once, shares its local finish and respects explicit tint',()=>{
  let reads=0;
  const put=new Placer({bounds:[0,0,256,256],height:()=>{reads++;return 2;},surfaceAt:()=> 'ground'});
  for(const [x,options] of [[10,{}],[15,{}],[20,{tint:[.5,.25,1]}]]) put.place('bench',[x,10],0,options);
  const [{data}]=put.rows.packets();
  assert.equal(reads,3);
  assert.deepEqual(data.slice(8,11),data.slice(20,23));
  assert.deepEqual([...data.slice(32,35)],[.5,.25,1]);
  assert.equal(put.colliders[0].y0,data[1]-.3);
  assert.ok(put.clear(22,10,2));
  assert.ok(!put.clear(21.9,10,2));
});
