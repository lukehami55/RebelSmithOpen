import test from 'node:test';
import assert from 'node:assert/strict';
import {Reveal} from './reveal.js';

const mesh=()=>({visible:true,frustumCulled:true,castShadow:false,userData:{packet:{}},geometry:{attributes:{position:{array:new Float32Array(300000)}},index:{array:new Uint16Array(9)},boundingSphere:{center:{x:0,y:0,z:0},radius:1},range:[0,Infinity],setDrawRange(a,b) {this.range=[a,b];}}});
function setup(tx) {
  const tile={key:`${tx},0`,tx,tz:0,shown:false,instances:[],source:{},group:{visible:false,children:[mesh(),mesh(),mesh()]}},added=[];
  const world={tiles:new Map([[tile.key,tile]]),radius:640,quick:false,view:null,instancer:{add:k=>added.push(k)},near:{warm() {}},distant:{dirty:false}};
  return {tile,world,added,r:new Reveal(world)};
}
const at=(tile,gap)=>tile.tx*256-gap;

test('a tile ahead is sent to the card bit by bit and shown only where tiles come at rest',()=>{
  const {tile,world,added,r}=setup(10);
  r.update(at(tile,1100),0,true);
  assert.equal(r.staging,null,'too far to bother');
  for (let k=0;k<12;k++) {
    r.update(at(tile,850),0,true);
    assert.equal(tile.shown,false);
    assert.ok(tile.group.children.every(m=>!m.visible || m.geometry.range[1]===0),'nothing of it is drawn');
  }
  assert.equal(tile.sent1,true);
  r.update(at(tile,700),0,true);
  assert.equal(tile.shown && tile.group.visible && world.castersDirty && world.distant.dirty,true);
  assert.ok(tile.group.children.every(m=>m.visible && m.geometry.range[1]===Infinity));
  assert.deepEqual(added,[tile.key]);
});
test('one that is suddenly near is shown whole at once, however far it had come',()=>{
  const {tile,r}=setup(10);
  for (let k=0;k<3;k++) r.update(at(tile,850),0,true);
  assert.ok(r.staging);
  r.show(tile);
  assert.ok(tile.group.children.every(m=>m.visible && m.frustumCulled && m.geometry.range[1]===Infinity));
  r.update(at(tile,200),0,true);
  assert.ok(tile.group.children.every(m=>m.visible));
  const b=setup(10);
  b.r.update(at(b.tile,250),0,true);
  assert.equal(b.tile.shown,true);
});
