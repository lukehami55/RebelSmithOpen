import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Mender,unseen} from './mend.js';
import {better} from './map-outage.js';
import {photosOwed} from '../data/tile-source.js';
import {patient} from '../data/patience.js';

const tile=(tx,tz,degraded=['lidar'])=>({key:`${tx},${tz}`,tx,tz,degraded,shown:true,colliders:[],packets:[],bounds:[tx*256,tz*256,tx*256+256,tz*256+256]});
function world(tiles) {
  const sent=[],w={tiles:new Map(tiles.map(t=>[t.key,t])),pending:new Map(),queue:[],fresh:null,focus:[0,0],view:{},quick:false,epoch:1,sent,kept:[],put:[],
    workers:Array.from({length:6},()=>({postMessage:m=>sent.push(m)})),keep(d) {this.kept.push(d.key);},
    exchange(t,d) {this.put.push(d.key);this.tiles.set(d.key,{...t,degraded:d.degraded});}};
  return w;
}
const whole=m=>({type:'tile',mend:true,key:m.key,tx:m.tx,tz:m.tz,degraded:[],meshes:[]});

test('a tile that lost its survey is made again when nothing else is wanted, and put in only out of sight',()=>{
  const w=world([tile(0,0),tile(2,0),tile(1,0,[])]);
  let seen=true;
  const m=new Mender(w,{unseenBy:()=>!seen});
  m.update(0);
  assert.equal(w.sent.length,0,'not at once');
  for (let i=0;i<3;i++) w.pending.set(`5,${i}`,{});
  m.update(10000);
  assert.equal(w.sent.length,0,'others first');
  w.pending.clear();
  m.update(11000);m.update(11001);
  assert.deepEqual(w.sent.map(s=>[s.type,s.key,s.mend]),[['load','0,0',['lidar']]],'one to try, the nearest');
  m.receive(whole(w.sent[0]));
  m.update(12000);
  assert.deepEqual(w.put,[],'kept in hand while it is looked at');
  assert.equal(w.sent.length,2,'and the others are asked for');
  seen=false;
  m.update(12001);
  assert.deepEqual(w.put,['0,0']);
  m.receive(whole(w.sent[1]));m.update(12002);
  assert.deepEqual(w.put,['0,0','2,0']);
  m.update(99999);
  assert.equal(w.sent.length,2,'nothing left to do');
});

test('a game that has planned on the town keeps it as it stands: held, nothing is put in or asked for, and a new place lets go',()=>{
  const w=world([tile(0,0),tile(2,0)]),m=new Mender(w,{unseenBy:()=>true});
  assert.equal(m.hopeful,true);
  m.update(0);m.update(10000);
  assert.equal(w.sent.length,1);
  m.held=true;
  m.receive(whole(w.sent[0]));
  for (let t=10001;t<90000;t+=500) m.update(t);
  assert.deepEqual(w.put,[]);assert.equal(w.sent.length,1);
  m.held=false;m.update(90001);
  assert.deepEqual(w.put,['0,0'],'what came meanwhile was kept in hand');
  m.held=true;m.reset();
  assert.equal(m.held,false);
  m.count.failed=1;
  assert.equal(m.hopeful,false,'the service has nothing new: no longer waited for');
  const on=(...marks)=>new Mender(world(marks.map((d,i)=>tile(2*i,0,d)))).hopeful;
  assert.equal(on(['photographs: stand-in','photo dates'],['photographs: stand-in']),false,'on the pictures of the next service nothing is missing');
  assert.equal(on(['photographs: stand-in'],['photographs: stand-in','1 m survey']),true);assert.equal(on(['photographs: no infrared']),true);
  assert.equal(on(['photographs: stand-in 4']),false);assert.equal(on(['photographs: mosaic 1, stand-in 3']),true);
});
test('a street made without its facts or from the blurred mosaic is another street: it is made again while others are still coming',()=>{
  for (const [what,at] of [['road facts',1],['photographs: mosaic 1, stand-in 3',1],['photographs: none 2',1],['photographs: stand-in 4',0],['crop labels',0]]) {
    const w=world([tile(0,0,[what])]),m=new Mender(w,{unseenBy:()=>true});
    for (let i=0;i<3;i++) w.pending.set(`5,${i}`,{});
    m.update(0);m.update(10000);
    assert.equal(w.sent.length,at,what);
  }
});
test('one so far off or so well hidden that nobody can tell is put in while the camera stands still, one in plain view is not',()=>{
  const w=world([tile(0,0,['photographs: no infrared']),tile(4,0,['photographs: no infrared'])]),m=new Mender(w,{unseenBy:()=>false});
  w.reveal={slight:t=>t.tx===4};
  m.update(0);m.update(10000);
  m.receive(whole(w.sent[0]));m.update(10001);
  m.receive(whole(w.sent.at(-1)));
  for (let t=10002;t<10010;t++) m.update(t);
  assert.deepEqual(w.put,['4,0']);
  assert.deepEqual([m.report().hand,m.report().owing],[1,1]);
  m.atOnce=true; // a tool whose camera never turns
  m.update(10010);
  assert.deepEqual(w.put,['4,0','0,0']);
  assert.equal(m.report().owing,0);
});

test('while the service is silent it is asked ever more rarely, another tile each time',()=>{
  const w=world([tile(0,0),tile(1,0)]),m=new Mender(w,{unseenBy:()=>true}),at=[];
  m.update(0);
  for (let t=0,real=performance.now();t<600000;t+=500) {
    m.update(real+t);
    if (w.sent.length>at.length) {
      at.push(t);
      m.receive({type:'failed',mend:true,key:w.sent.at(-1).key,message:'still without lidar'});
      m.rest+=t; // the message came at this time
    }
  }
  assert.ok(at.length>=6 && at.length<=10,`${at}`);
  assert.ok(at[2]-at[1]>at[1]-at[0]);
  assert.notEqual(w.sent[0].key,w.sent[1].key);
  assert.deepEqual(w.put,[]);
});

for (const what of ['homes table','1 m survey']) test(`a tile without its ${what} comes before every other loss`,()=>{
  const w=world([tile(0,0),tile(3,0,[what])]),m=new Mender(w,{unseenBy:()=>true});
  for (let i=0;i<8;i++) w.pending.set(`5,${i}`,{});
  m.update(0);m.update(7000);m.update(7001);
  assert.deepEqual(w.sent.map(s=>[s.type,s.key]),[['load','3,0']],'and wait for no quiet moment');
});

test('a tile the last visit kept without its 1 m survey gets its walls only where nobody sees them come',()=>{
  const w=world([tile(0,0,['1 m survey'])]);
  let seen=true;
  const m=new Mender(w,{unseenBy:()=>!seen});
  m.update(0);m.update(7000);
  m.receive(whole(w.sent[0]));
  for (let t=7001;t<200000;t+=5000) m.update(t);
  assert.deepEqual(w.put,[],'however long it is looked at');
  seen=false;m.update(200001);
  assert.deepEqual(w.put,['0,0']);
});

test('a tile the player changed is left alone, and one left behind goes to the shelf',()=>{
  const hurt=tile(0,0),t=tile(1,0);
  hurt.colliders=[{gone:true}];
  const w=world([hurt,t]),m=new Mender(w,{unseenBy:()=>false});
  m.update(0);m.update(9000);m.update(9001);
  assert.deepEqual(w.sent.map(s=>s.key),['1,0']);
  m.receive(whole(w.sent[0]));
  w.tiles.delete('1,0');
  m.update(9002);
  assert.deepEqual([w.kept,w.put],[['1,0'],[]]);
});

test('a parked car that traffic took over does not keep a street without its survey',()=>{
  const t=tile(0,0),w=world([t]),m=new Mender(w,{unseenBy:()=>false});
  t.colliders=[{gone:true,kind:'car'},{gone:true,taken:true,kind:'prop'}];
  m.update(0);m.update(9000);
  assert.deepEqual(w.sent.map(s=>s.key),['0,0']);
});

test('better is less missing, and nothing new missing',()=>{
  assert.ok(better(['lidar','places: HTTP 500'],['places: no answer']));
  assert.ok(!better(['lidar'],['lidar']) && !better(['lidar','rural'],['road facts']));
});

test('out of the picture means the shadows too',()=>{
  const camera=new THREE.PerspectiveCamera(60,16/9,.1,4000);
  camera.position.set(0,2,0);camera.updateMatrixWorld(); // looks to -z
  const packets=[{bounds:[0,0,0,10,12,10]}];
  assert.ok(!unseen(camera,[-128,-600,128,-344],packets));
  assert.ok(unseen(camera,[-128,344,128,600],packets));
  assert.ok(!unseen(camera,[-128,20,128,276],packets,{x:0,y:.5,z:.87}),'just behind the eye, the sun behind it: its shadow reaches into view');
  assert.ok(unseen(camera,[-128,20,128,276],packets,{x:0,y:.5,z:-.87}),'the sun ahead: its shadow falls away');
  assert.ok(!unseen(camera,[-128,-128,128,128],packets),'the tile the eye stands in');
});

test('time spent on our own work is not waiting for the service',()=>{
  let tick,busy=true;
  const ask=()=>patient(new AbortController().signal,45000,{busy:()=>busy,every:f=>{tick=f;return null;},stop(){}});
  let p=ask();
  for (let i=0;i<160;i++) tick();
  assert.ok(!p.signal.aborted,'80 s in line on a busy machine');
  busy=false;
  for (let i=0;i<89;i++) tick();
  assert.ok(!p.signal.aborted);
  tick();
  assert.ok(p.signal.aborted && p.signal.reason.name==='TimeoutError');
  p=ask();busy=true;
  for (let i=0;i<270;i++) tick();
  assert.ok(p.signal.aborted,'but not for ever');
});

test('the ground, whose buffers claim every height, does not keep a tile in the picture',()=>{
  const camera=new THREE.PerspectiveCamera(60,16/9,.1,4000);
  camera.position.set(0,2,0);camera.updateMatrixWorld();
  const t=tile(0,2),w=world([t]);
  t.packets=[{bounds:[0,-500,512,256,9000,768]}];w.view=camera;w.light={x:0,y:.7,z:-.7};w.groundAt=()=>({y:0});
  assert.ok(new Mender(w).hidden(t),'behind the eye');
  w.tiles.set('0,-2',Object.assign(tile(0,-2),{packets:t.packets}));
  assert.ok(!new Mender(w).hidden(w.tiles.get('0,-2')),'before it');
});
test('ground made in a hurry is asked for again by the game itself until every photograph is there, and is then the whole tile',()=>{
  const hurried=photosOwed([{late:true},{late:true},{source:'naip'},{source:'naip'}]),t=tile(0,0,hurried),w=world([t]),m=new Mender(w,{unseenBy:()=>true});
  assert.deepEqual(hurried,['photographs: in a hurry 2']);
  for (let i=0;i<3;i++) w.pending.set(`5,${i}`,{}); // others are still being made
  m.update(0);m.update(10000);
  assert.deepEqual(w.sent.map(s=>[s.type,s.key,s.mend]),[['load','0,0',hurried]]);
  // One of the two came: that is worth having, and it goes on.
  m.receive({...whole(w.sent[0]),degraded:photosOwed([{late:true},{source:'naip'},{source:'naip'},{source:'naip'}])});
  m.update(10001);m.update(10002);m.update(20000);
  assert.deepEqual(w.sent.at(-1).mend,['photographs: in a hurry 1']);
  m.receive(whole(w.sent.at(-1)));m.update(20001);
  assert.deepEqual(w.put,['0,0','0,0']);
  assert.deepEqual([w.tiles.get('0,0').degraded,m.report().owing,w.sent.length],[[],0,2]);
});
