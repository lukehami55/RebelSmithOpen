import test from 'node:test';
import assert from 'node:assert/strict';
import {Reveal} from './reveal.js';
import {PerspectiveCamera} from 'three';
import {StreamStats} from './stream-stats.js';

const mesh=()=>({visible:true,frustumCulled:true,castShadow:false,userData:{packet:{}},geometry:{attributes:{position:{array:new Float32Array(300000)}},index:{array:new Uint16Array(9)},boundingSphere:{center:{x:0,y:0,z:0},radius:1},range:[0,Infinity],setDrawRange(a,b) {this.range=[a,b];}}});
function setup(tx) {
  const tile={key:`${tx},0`,tx,tz:0,shown:false,instances:[],source:{},group:{visible:false,children:[mesh(),mesh(),mesh()]}},added=[],again=[];
  const world={tiles:new Map([[tile.key,tile]]),radius:640,quick:false,view:null,instancer:{add:k=>added.push(k)},near:{warm() {},again:t=>again.push(t)},distant:{dirty:false}};
  return {tile,world,added,again,r:new Reveal(world)};
}
const at=(tile,gap)=>tile.tx*256-gap;

test('a rapid approach preempts staging and counts only replacements in the camera frustum',()=>{
  const {tile,world,r}=setup(0);
  world.view=new PerspectiveCamera(65,1,1,500);
  world.instancer.remove=()=>{};
  world.view.position.set(128,4,270);
  world.view.updateMatrixWorld();
  world.stream=new StreamStats();
  world.stream.firstControlMs=100;
  world.stream.startTime=0;
  for (const m of tile.group.children) {
    m.geometry.drawRange={count:Infinity};
    m.geometry.index.count=9;
    m.userData.packet.bounds=[120,0,90,150,20,130];
    m.castShadow=true;
  }
  r.update(-820,0,false);
  r.update(-770,0,false);
  assert.ok(r.staging);
  r.update(128,270,false);
  assert.equal(r.staging,null);
  assert.equal(tile.shown,true);
  const stats=world.stream.report();
  assert.deepEqual([stats.visible,stats.near,stats.shadowChanges,stats.changes[0].triangles],[1,1,1,9]);
  r.hide(tile);
  world.view.rotation.y=Math.PI;
  world.view.updateMatrixWorld();
  r.show(tile);
  assert.equal(world.stream.report().visible,1);
});

test('a tile ahead is sent to the card bit by bit and shown only where tiles come at rest',()=>{
  const {tile,world,added,again,r}=setup(10);
  r.update(at(tile,1100),0,true);
  assert.equal(r.staging,null,'too far to bother');
  for (let k=0;k<12;k++) {
    r.update(at(tile,850),0,true);
    assert.equal(tile.shown,false);
    assert.ok(tile.group.children.every(m=>!m.visible || m.geometry.range[1]===0),'nothing of it is drawn');
  }
  assert.equal(tile.sent1,true);
  assert.deepEqual(again,[tile],'its close detail, hidden with the rest, is looked at anew');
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

test('the far country stands for a tile until all it draws with is ready, but not for ever nor under the player',()=>{
  const {tile,world,r}=setup(10);
  let ready=false;
  world.fitted=()=>ready;
  for (let k=0;k<4;k++) r.update(at(tile,850),0,true);
  assert.equal(r.staging,null,'sending it would draw it');
  r.update(at(tile,250),0,true);
  assert.equal(tile.shown,false);
  ready=true;
  r.update(at(tile,250),0,true);
  assert.equal(tile.shown,true);
  const b=setup(10);
  b.world.fitted=()=>false;
  b.r.update(at(b.tile,250),0,true);
  assert.equal(b.tile.shown,false);
  b.tile.metAt-=4000;
  b.r.update(at(b.tile,250),0,true);
  assert.equal(b.tile.shown,true,'a driver that never answers');
  const d=setup(10);
  d.world.fitted=()=>false;
  d.r.update(at(d.tile,650),0,true);d.tile.metAt-=4000;
  d.r.update(at(d.tile,650),0,true);
  assert.equal(Boolean(d.tile.ready),false,'far off there is more time');
  d.tile.metAt-=5000;d.r.update(at(d.tile,650),0,true);
  assert.equal(d.tile.ready,true);
  const c=setup(10);
  c.world.fitted=()=>false;
  c.r.update(at(c.tile,20),0,true);
  assert.equal(c.tile.shown,true,'the player is about to stand on it');
});
