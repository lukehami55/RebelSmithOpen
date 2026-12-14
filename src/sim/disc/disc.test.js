import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createBall} from '../ball.js';
import {groundOf} from '../projectiles.js';
import {launchOf,readShot} from '../shot.js';
import {golfDisc,discs,screenHeight,skipDisc} from './flight.js';
import {basketContact} from './basket.js';
import {layout,hole,scorecard} from './course.js';
import {withinUsCoverage} from '../../data/geography.js';

const env={ground:()=>({y:0,nx:0,ny:1,nz:0,kind:groundOf('grass')}),solid:()=>null,water:()=>null};
function throwDisc(profile,vz,options={},fps=60) {
  const disc=golfDisc();
  Object.assign(disc.flight,{profile,...options});
  const play=createBall(disc,env);
  play.place(0,1.2,0);play.launch({vx:0,vy:.12*vz,vz});
  let right=0,apex=0;
  while (play.moving) play.update(1/fps,s=>{
    right=Math.max(right,-s.x);apex=Math.max(apex,s.y);
    assert.ok(Math.abs(Math.hypot(...play.plane)-1)<1e-6);
  });
  return {...play.state,right,apex};
}
test('fast backhand turns right then fades left, opposite spin mirrors the line',()=>{
  const a=throwDisc(discs.driver,25),b=throwDisc(discs.driver,25,{hand:-1});
  assert.ok(a.right>1 && a.x>3 && a.carry>80 && a.carry<115 && a.apex<9);
  assert.ok(Math.abs(a.x+b.x)<1e-7 && Math.abs(a.z-b.z)<1e-7);
  assert.deepEqual(a,throwDisc(discs.driver,25,{},30));
});
test('rim profiles, nose and release angles affect flight without boosting speed',()=>{
  const d=throwDisc(discs.driver,27),p=throwDisc(discs.putter,27);
  assert.ok(d.carry>p.carry+15);
  const left=throwDisc(discs.mid,21,{hyzer:15}),right=throwDisc(discs.mid,21,{hyzer:-15});
  assert.ok(left.x>right.x+8);
  assert.ok(throwDisc(discs.mid,20,{nose:4}).apex>throwDisc(discs.mid,20,{nose:-3}).apex);
  assert.ok(throwDisc(discs.putter,7).carry<9);
});
test('screen contacts recover a measured release and the same unmeasured arc',()=>{
  const disc=golfDisc(),depth=3.35,launch={side:.8,up:2.5,forward:24};
  const height=disc.release+screenHeight(launch,depth,disc);
  const input={type:'shot',motion:[.8,2.5,24],height,depth,contactX:.8*depth/24,speed:Math.hypot(.8,2.5,24)};
  assert.ok(Math.abs(launchOf(readShot(input),disc).release-disc.release)<.001);
  const estimated=launchOf(readShot({...input,motion:null}),disc);
  assert.ok(Math.abs(estimated.up-2.5)<.04);
});
test('higher angular momentum reduces initial turn and delays the fade',()=>{
  const fast=throwDisc(discs.driver,24,{spinScale:1.25}),slow=throwDisc(discs.driver,24,{spinScale:.75});
  assert.ok(fast.right<slow.right && fast.carry>slow.carry);
});
test('shallow drives skip off hard surfaces and dig into sand',()=>{
  for (const [surface,skip] of [['concrete',true],['sand',false]]) {
    const s={vx:0,vz:13,vy:-1,bounces:1,spin:62};
    skipDisc(s,{nx:0,ny:1,nz:0,kind:groundOf(surface)},[0,1,0],discs.driver);
    assert.equal(s.vy>0,skip);
    assert.ok(Math.hypot(s.vy,s.vz)<=Math.hypot(13,1));
  }
});
test('a putt settles in the tray and stops the integrator',()=>{
  const disc=golfDisc(),play=createBall(disc,env);
  disc.flight.profile=discs.putter;
  play.place(0,1.2,0);play.launch({vx:0,vy:0,vz:7});
  while (play.moving) play.update(.05,s=>basketContact(s,{x:0,y:0,z:1.4},disc,play.plane)?.caught);
  assert.equal(play.state.end,'basket');assert.equal(play.state.y,.65);
  assert.equal(play.speed,0);
});
test('band, cage, pole and chain-outs deflect. Only a retained disc scores',()=>{
  function hit(y,vz=7,x=0) {
    const s={x,y,z:.6,px:x,py:y,pz:-.6,vx:0,vy:0,vz,spin:50};
    const result=basketContact(s,{x:0,y:0,z:0},golfDisc(),[0,1,0]);
    return {...result,v:s.vz};
  }
  for (const [h,part] of [[.3,'pole'],[.73,'tray'],[1.36,'band']]) {
    const r=hit(h);
    assert.equal(r.kind,part);assert.ok(!r.caught && r.v<0);
  }
  assert.equal(hit(1.1).caught,true);
  assert.equal(hit(1.1,23).caught,false);
  assert.equal(hit(1.1,12,.31).caught,false);
  assert.equal(hit(1.75).kind,undefined);
  assert.equal(hit(1.1,9,.5).kind,undefined);
});
test('generated rounds are repeatable, contained and keep fairways out of water',()=>{
  const site={lat:45,lon:-93};
  const lake={outer:[[-12,-300],[-12,300],[12,300],[12,-300]],box:[-12,-300,12,300]};
  const v={grounds:[],streams:[{points:[[-270,0],[270,0]],box:[-270,0,270,0]}],water:[lake],nearBuildings:[],parking:[],pitches:[],playgrounds:[],pools:[],roads:[],rails:[],paths:[]};
  const a=layout(site,v);
  assert.deepEqual(a,layout(site,v));
  assert.equal(a.length,18);
  assert.ok(a.every(h=>(h.start.lon+93)*(h.target.lon+93)>0));
  assert.ok(a.every(h=>[h.start,h.target].every(p=>Math.abs(p.lat-45)>.00007)));
  assert.ok(a.every((h,i)=>h.number===i+1 && h.length>40 && h.length<160));
  assert.deepEqual(scorecard(a,[2,4,3]),{total:9,par:9,score:'E'});
});
test('the shipped index has numbered playable routes and preserves mapped pars',()=>{
  const sites=JSON.parse(readFileSync(new URL('../../../public/disc-courses.json',import.meta.url)));
  assert.ok(sites.filter(c=>c.routes.length>=9).length>100);
  for (const c of sites) {
    assert.ok(withinUsCoverage(c.lat,c.lon));
    for (const [i,r] of c.routes.entries()) {
      const h=hole(r,i);
      assert.ok(h.length>10 && h.length<700 && h.number===i+1);
      assert.equal(h.estimated,!r.par);
      if (r.par) assert.equal(h.par,r.par);
    }
  }
});
