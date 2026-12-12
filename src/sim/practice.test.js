import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createArena} from './arena.js';
import {createBall} from './ball.js';
import {createContact} from './contact.js';
import {createFollow} from './follow.js';
import {createLink} from './link.js';
import {practiceTarget} from './practice.js';
import {PROJECTILES} from './projectiles.js';
import {roundInput,TARGET,targetHit} from './rules.js';
import {launchOf,readShot,worldVelocity} from './shot.js';

const start={x:110,y:0,z:96},pin=Object.freeze({x:110,y:1.4,z:238.6});
function field({trees=[],colliders=[],shrubs=[],waterAt=()=>null,height=()=>0,prepare=true}={}) {
  const tile={key:'0,0',bounds:[0,0,256,256],colliders,meta:{vegetation:{list:trees}}};
  const arena=createArena({tiles:new Map([[tile.key,tile]]),tileAt:()=>tile,colliders:()=>colliders,
    plants:{shrubs:()=>shrubs},waterAt,groundAt:(x,z)=>({surface:'grass',y:height(x,z)})});
  if (prepare) arena.view.solids.update(start.x,start.z,true);
  return arena;
}

test('short practice preserves the pin and clears the stance, canopy, hedge, car and board width',()=>{
  const expected={x:110,y:0,z:132};
  assert.deepEqual(practiceTarget(field(),start,pin),expected);
  for (const options of [
    {trees:[{x:113,z:112,r:3,h:15}]},
    {shrubs:[{x:110,z:107,radius:1,height:1.5}]},
    {colliders:[{type:'cylinder',x:111,z:131,y0:0,y1:1,r:.08,kind:'pole'}]},
    {colliders:[{type:'prism',kind:'building',ring:[[108,92],[112,92],[112,94],[108,94]],y0:0,y1:6}]},
    {colliders:[{type:'prism',kind:'car',ring:[[109,110],[111,110],[111,115],[109,115]],y0:.1,y1:1.4}]},
    {height:(x,z)=>Math.hypot(x-110,z-110)<1?3:0},
    {waterAt:(x,z)=>Math.hypot(x-110,z-115)<3?{y:.4,depth:2}:null},
  ]) {
    const arena=field(options),target=practiceTarget(arena,start,pin);
    assert.ok(target && target.x!==expected.x,JSON.stringify(options));
    assert.deepEqual(practiceTarget(arena,start,pin),target);
    const camera=new THREE.PerspectiveCamera(60,16/9,.2,2000),follow=createFollow(camera,arena.view);
    follow.aim({...start,y:.02},Math.atan2(target.x-start.x,target.z-start.z),.02,false);
    const projected=new THREE.Vector3(target.x,target.y+1.5,target.z).project(camera);
    assert.ok(!follow.obscured && Math.abs(projected.x)<.1 && Math.abs(projected.y)<.9);
  }
  assert.equal(pin.z,238.6);
});

test('holdouts prefer shorter dry ground and refuse unknown, fully wooded or flooded starts',()=>{
  const island=field({waterAt:(x,z)=>Math.hypot(x-start.x,z-start.z)>16?{y:1}:null});
  assert.deepEqual(practiceTarget(island,start,pin),{x:110,y:0,z:110});
  for (const options of [{prepare:false},{trees:[{...start,h:12,r:6}]},{waterAt:()=>({y:1,depth:3})}]) {
    assert.equal(practiceTarget(field(options),start,pin),null);
  }
});

test('software launcher stays connected across landing and return, but fires only from a settled lie',()=>{
  const posts=[],host={postMessage:t=>posts.push(t),addEventListener(_,fn) {this.send=data=>fn({data});}};
  const arena=field(),p=PROJECTILES.golf,play=createBall(p,createContact(p,arena));
  const target={...TARGET,...practiceTarget(arena,start,pin)};
  const camera=new THREE.PerspectiveCamera(60,16/9,.2,2000),follow=createFollow(camera,arena.view);
  play.place(start.x,p.radius,start.z);follow.aim(play.state,0,p.radius,false);
  let controls,shots=0,landing=null,hit=false;
  const link=createLink(data=>{
    const shot=readShot(data);
    if (!controls.armed || !shot) return;
    play.launch(worldVelocity(launchOf(shot,p),0),++shots);follow.chase();set('moving');
  },host);
  function set(state,paused=false,hidden=false) {
    controls=roundInput(state,paused,hit,hidden);
    if (controls.connected) link.connect();else link.pause();
  }
  const fire=()=>host.send(JSON.stringify({type:'shot',motion:[0,3,10]}));
  for (const phase of ['setup','loading','arriving']) {set(phase);fire();}
  assert.equal(shots,0);assert.deepEqual(posts,[]);
  set('ready');set('ready',true);fire();set('ready',false,true);fire();set('ready');
  fire();fire();
  assert.equal(shots,1);
  while (play.moving) {
    play.update(1/60,s=>{
      if (s.bounces && !landing) landing={x:s.x,y:s.y,z:s.z,surface:s.surface};
      hit ||= targetHit(target,s.px,s.py,s.pz,s.x,s.y,s.z,p.radius);
    });
    follow.update(1/60,play.state,p.radius);
  }
  assert.ok(!hit && landing.z>start.z && landing.z<play.state.z);
  assert.equal(landing.surface,'turf');
  set('rest');fire();
  const s=play.state;
  play.place(s.x,s.y,s.z);follow.aim(s,0,p.radius,true);
  set('returning');
  while (follow.blending) {fire();follow.update(1/60,s,p.radius);}
  assert.equal(shots,1);
  set('ready');host.send({type:'shot',motion:[0,0,20]});assert.equal(shots,2);
  while (play.moving && !hit) play.update(1/60,q=>{
    hit ||= targetHit(target,q.px,q.py,q.pz,q.x,q.y,q.z,p.radius);
  });
  assert.ok(hit);
  set('moving');set('won');fire();set('setup');
  assert.equal(shots,2);
  assert.deepEqual(posts,['tracker:connect','tracker:pause','tracker:connect','tracker:pause']);
});
