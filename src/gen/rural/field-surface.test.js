import test from 'node:test';
import assert from 'node:assert/strict';
import {area,boxRing} from './layout.js';
import {fieldSurface} from './field-surface.js';
import {planField} from './plan-field.js';

const shape=area(boxRing([-70,-90,70,90]),[boxRing([30,20,42,36])]);
const field={id:1,shape,crop:'corn',yaw:37*Math.PI/180,across:.78,growth:.94};
function tile(bounds) {
  const t={bounds,vectors:{},imagery:{color:(x,z)=>z>40?[118,116,73]:[68,104,62]}};
  t.fieldSurface=fieldSurface(t,[field]);
  return t;
}

test('crop vigor follows local evidence and true parcel edges across both owners',()=>{
  const left=tile([-64,-64,0,64]),right=tile([0,-64,64,64]);
  for (let z=-55;z<55;z++) assert.equal(left.fieldSurface.at(0,z),right.fieldSurface.at(0,z));
  const {at}=right.fieldSurface;
  assert.ok(at(20,60)<at(20,12));
  assert.ok(at(29,25)<at(20,25));
  assert.equal(at(32,25),0);
  assert.equal(fieldSurface(left,[{...field,dormant:true}]),null);
});

test('annual rows share the painted pitch and phase, respecting trunk channels and clipped ends',()=>{
  const bounds=[-64,-64,64,64],t=tile(bounds),size=128,plane=size*size*4,data=new Uint8Array(plane*4);
  data.fill(155,plane,plane*3);data.set([71,96,37],plane*3);
  t.fieldSurface.mark({data,bounds,size});
  assert.deepEqual([...data.slice(3*plane,3*plane+3)],[71,96,37]);
  const pieces=planField({...field,box:bounds},t).pieces;
  assert.ok(pieces.some(p=>p.kind.endsWith('End')));
  assert.ok(new Set(pieces.map(p=>p.variant)).size>10);
  for (const p of pieces) {
    const offset=((Math.floor(p.z)+64)*size+Math.floor(p.x)+64)*4+plane*3;
    if (!data[offset+1]) continue;
    const yaw=data[offset]*Math.PI/180,pitch=data[offset+1]/100;
    assert.equal(yaw,p.yaw);assert.equal(pitch,.78);
    const u=(p.x*Math.cos(yaw)-p.z*Math.sin(yaw))/pitch-(p.kind.endsWith('End')?0:.5);
    assert.ok(Math.abs(u-Math.round(u))<1e-8);
    assert.ok(p.variant>=-3 && p.variant<=-1);
  }
});
