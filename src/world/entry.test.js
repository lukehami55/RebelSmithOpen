import test from 'node:test';
import assert from 'node:assert/strict';
import {besideStart,cameraAt,entryTiles,guessStart,lookOf,NEAR,NOTICE,sizeInPicture,waitedFor} from './entry.js';
import {etaOf,needOf,outOfView,UNSHOWN} from './arrival.js';
import {Reveal} from './reveal.js';

const box=(x,z)=>[x*256,z*256,x*256+256,z*256+256],flat=()=>0;
const about=(r=3)=>{const list=[];for (let z=-r;z<=r;z++) for (let x=-r;x<=r;x++) list.push(`${x},${z}`);return list;};
// Standing in the middle of tile 0,0 and looking south (+z), as the first view does.
const start={x:128,z:128,yaw:0},eye=cameraAt({x:128,y:27,z:100,yaw:0,pitch:-.2},60,16/9);

test('a block takes more of the picture the nearer it is, and none behind the eye',()=>{
  const near=sizeInPicture(eye,box(0,1),0,8),far=sizeInPicture(eye,box(0,3),0,8);
  assert.ok(near>far && far>0,`${near} ${far}`);
  assert.equal(sizeInPicture(eye,box(0,-2),0,8),0);
  // About the eye itself: all of the lower picture, not a mirrored scrap of it.
  assert.ok(sizeInPicture(eye,box(0,0),0,8)>.3);
});

test('what must stand: all that is near, and ahead what is large in the picture',()=>{
  const need=entryTiles(about(),start,[eye],flat);
  for (const key of ['0,0','1,0','-1,0','0,-1','0,1']) assert.ok(need.has(key),key);
  assert.ok(!need.has('0,-3') && !need.has('0,-2') && !need.has('3,0'));
  assert.ok(need.size<about().length/2,`${need.size}`);
  // A tower far ahead is seen for what it is; ground nobody knows yet is waited for.
  assert.ok(!need.has('0,3'));
  assert.ok(entryTiles(about(),start,[eye],flat,(x,z)=>x===0 && z===3?180:-Infinity).has('0,3'));
  assert.ok(entryTiles(about(),start,[eye],(x,z)=>z<-300?NaN:0).has('0,-3'));
});

test('the first view orders the work of someone at rest, and nothing once they move',()=>{
  const look=lookOf(start,60,16/9),at={x:128,z:128,look};
  assert.equal(outOfView(box(0,2),look,384),false);
  assert.equal(outOfView(box(0,-2),look,384),true);
  assert.equal(outOfView(box(0,-1),look,NEAR-20),false);
  // Whatever the way it looks, a tile straight ahead is in the picture and one straight behind is not.
  for (let i=0;i<24;i++) {
    const yaw=i*Math.PI/12,l=lookOf({...start,yaw},60,16/9),put=d=>{const x=128+Math.sin(yaw)*d,z=128+Math.cos(yaw)*d;return [x-60,z-60,x+60,z+60];};
    assert.equal(outOfView(put(500),l,440),false,`${yaw}`);assert.equal(outOfView(put(-500),l,440),true,`${yaw}`);
  }
  for (const f of [etaOf,needOf]) {
    assert.equal(f(box(0,-2),at)-f(box(0,-2),{x:128,z:128}),UNSHOWN);
    assert.equal(f(box(0,2),at),f(box(0,2),{x:128,z:128}));
    assert.equal(f(box(0,-2),{...at,vx:12,vz:0}),f(box(0,-2),{x:128,z:128,vx:12,vz:0}));
  }
});

test('the probable start: on the nearest street with the address on the right, not on a drive or a motorway',()=>{
  const lines=[{k:0,flat:[-50,3,50,3]},{k:4,flat:[-900,30,900,30]},{k:1,flat:[-200,60,200,60]}],home={x:0,z:0};
  const p=guessStart(lines,home);
  assert.equal(p.z,60);
  // Facing yaw (x sin, z cos), the right hand is (-cos, sin): the address lies there.
  assert.ok(-Math.cos(p.yaw)*(0-p.x)+Math.sin(p.yaw)*(0-p.z)>0);
  const other=guessStart(lines.map(l=>({...l,flat:[...l.flat].map((v,i)=>i&1?-v:v)})),home);
  assert.ok(-Math.cos(other.yaw)*(0-other.x)+Math.sin(other.yaw)*(0-other.z)>0);
  const oneWay=[1,-1].map(one=>guessStart(lines.map(l=>({...l,one})),home).yaw);
  assert.deepEqual(oneWay.map(y=>Math.round(Math.sin(y))),[1,-1]);
  assert.equal(guessStart([],home),null);
});

test('a tile that came late takes its place only where nobody can tell, near only when it must',()=>{
  const world={late:new Set(['0,1','0,2','0,5']),radius:768,quick:false,view:eye,player:{vx:0,vz:0},groundAt:()=>({y:0}),mend:{hidden:()=>true}},r=new Reveal(world);
  const tile=(x,z)=>({key:`${x},${z}`,bounds:box(x,z),packets:[{bounds:[0,0,0,0,7,0]}]});
  assert.ok(sizeInPicture(eye,box(0,1),-2,8)>NOTICE);
  assert.equal(r.at(tile(0,1),250),false);
  assert.equal(r.at(tile(0,1),200),true);
  assert.equal(r.at(tile(1,1),250),true); // not late: as ever
  assert.equal(r.unnoticed(tile(0,1),250,1e5),false);
  assert.equal(r.unnoticed(tile(1,1),250,1e5),true);
  assert.equal(r.unnoticed(tile(0,5),700,1e5),true); // small
  assert.equal(r.unnoticed({...tile(0,-2),key:'0,2'},300,1e5),true); // behind
  world.mend.hidden=()=>false; // its shadow falls into the picture
  assert.equal(r.unnoticed({...tile(0,-2),key:'0,2'},300,1e5),false);
  world.player={vx:40,vz:0};
  assert.equal(r.unnoticed(tile(0,1),250,1e5),false);
  assert.equal(r.at(tile(0,1),235),true); // six seconds away
  world.player={vx:58,vz:0};
  assert.equal(r.rushed,false); // on the way down to the start
  world.stream={active:true};
  assert.equal(r.rushed,true); // in the air
});

test('a late tile in full view of someone who stands still goes in after ten seconds; on the move it goes on waiting',()=>{
  const r=new Reveal({player:{vx:0,vz:0}}),tile={},other={plainAt:1000};
  assert.equal(r.long(tile,1000),false);
  assert.equal(r.long(tile,10900),false);
  assert.equal(r.long(tile,11100),true);
  assert.equal(r.long(other,11200),false,'one at a time');
  assert.equal(r.long(other,13200),true);
  r.world.player.vx=14;
  assert.equal(r.long(tile,12000),false);
  r.world.player.vx=0;
  assert.equal(r.long(tile,13000),false,'and counts anew');
  assert.equal(r.long(tile,23100),true);
});

test('the one that waited goes in by a fade, no nearer than before, and at once when the eye turns away',t=>{
  const make=()=>{
    const world={late:new Set(['0,1']),tiles:new Map(),radius:768,quick:false,view:eye,player:{vx:0,vz:0},groundAt:()=>({y:0}),mend:{hidden:()=>true}},r=new Reveal(world);
    const tile={key:'0,1',tx:0,tz:1,bounds:box(0,1),sent1:true,instances:[],group:{children:[]},packets:[{bounds:[0,0,0,0,7,0]}]};
    world.tiles.set(tile.key,tile);return {r,world,tile};
  };
  let now=5000;t.mock.method(performance,'now',()=>now);
  const {r,tile}=make(),z=1*256-250; // 250 m before its edge
  for (;now<14900;now+=200) r.update(128,z);
  assert.ok(!tile.shown);
  for (;now<16000;now+=200) r.update(128,z);
  assert.ok(tile.shown && tile.melting>0);
  const turned=make();
  now=20000;turned.r.update(128,z);assert.ok(!turned.tile.shown);
  turned.world.view=eye.clone();turned.world.view.rotation.y+=Math.PI;turned.world.view.updateMatrixWorld();
  now+=200;turned.r.update(128,z);
  assert.ok(turned.tile.shown && !turned.tile.melting);
});

test('a tile that has to go in in full view has what stood for it melt away; one nobody sees goes in at once',()=>{
  const world={late:new Set(['0,1','0,-2']),tiles:new Map(),radius:768,quick:false,view:eye,player:{vx:0,vz:0},groundAt:()=>({y:0}),mend:{hidden:()=>true}},r=new Reveal(world);
  const tile=(x,z)=>({key:`${x},${z}`,bounds:box(x,z),instances:[],group:{children:[]},packets:[{bounds:[0,0,0,0,7,0]}]}),seen=tile(0,1),unseen=tile(0,-2);
  r.show(seen);r.show(unseen);
  assert.ok(seen.shown && seen.melting>0);
  assert.ok(unseen.shown && !unseen.melting);
  assert.equal(world.late.size,0);
});

test('what lies close by but out of the first view is made in the same go, and waited for only a moment',()=>{
  const need=entryTiles(about(),start,[eye],flat),beside=besideStart(about(),start,need,300);
  const gap=k=>{const [x,z]=k.split(',').map(Number),b=box(x,z);return Math.hypot(Math.max(b[0]-128,0,128-b[2]),Math.max(b[1]-128,0,128-b[3]));};
  for (const k of about()) assert.equal(need.has(k) || beside.has(k),need.has(k) || gap(k)<300,k);
  for (const k of beside) assert.ok(!need.has(k) && gap(k)>NEAR,k);
  const near=besideStart(about(),{x:20,z:20},new Set(['0,0']),300);
  assert.ok(near.has('1,0') && near.has('-1,-1') && !near.has('0,0') && !near.has('3,0'));
  const made=new Set(['a']),stands=k=>made.has(k),need2=new Set(['a','b']),more=new Set(['c']);
  let w=waitedFor(need2,more,stands,0,1000,2000);
  assert.deepEqual(w,{over:false,since:0}); // its clock does not run before the others stand
  made.add('b');
  w=waitedFor(need2,more,stands,w.since,5000,2000);
  assert.deepEqual(w,{over:false,since:5000});
  assert.equal(waitedFor(need2,more,stands,w.since,6999,2000).over,false);
  assert.equal(waitedFor(need2,more,stands,w.since,7000,2000).over,true);
  made.add('c');
  assert.equal(waitedFor(need2,more,stands,w.since,5100,2000).over,true);
  assert.equal(waitedFor(need2,new Set(),stands,0,9,2000).over,true); // nothing beside: no wait at all
});
