import test from 'node:test';
import assert from 'node:assert/strict';
import {createGroundMaterials} from '../render/ground-materials.js';
import {World} from './world.js';

test('fine grass classes match full cover through tile and palette changes without reading turf',()=>{
  const ground=createGroundMaterials({}),tiles=new Map(),region={arid:false};
  const world=Object.assign(Object.create(World.prototype),{ground,tiles,region});
  const size=8,plane=size*size*4,data=new Uint8Array(4*plane);
  const tile={cover:{bounds:[0,0,4,4],size,data}};
  for (let i=0;i<size*size;i++) {
    const k=i%8,o=i*4;
    data[o+(k<4?0:plane)+k%4]=255;
    data[o+plane*2]=150;
    data[o+plane*2+1]=i===7?0:255;
    data[o+plane*2+2]=i===8?0:i===16?135:255;
  }
  assert.equal(world.grassClass(.25,.25),0);
  tiles.set('0,0',tile);
  const turf=ground.turf;
  for (const palette of ['default','desert']) {
    ground.setRegion(palette);
    region.arid=palette==='desert';
    const expected=[];
    for (let j=0;j<16;j++) for (let i=0;i<16;i++) {
      const x=i/4+.125,z=j/4+.125;
      expected.push([x,z,world.coverAt(x,z)?.class ?? 0]);
    }
    ground.turf=()=>assert.fail('fine cover calculated a tint');
    for (const [x,z,cls] of expected) assert.equal(world.grassClass(x,z),cls);
    assert.deepEqual(Array.from({length:8},(_,k)=>world.grassClass(.25+k*.5,.25)),[1,6,2,3,0,region.arid?4:0,0,0]);
    assert.equal(world.grassClass(.25,1.25),8);
    ground.turf=turf;
  }
  tiles.clear();
  assert.equal(world.grassClass(.25,.25),0);
});
