import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {createHighlight,createPlayback,trackHighlight} from './highlight.js';
import {recap} from './recap.js';

test('the best incident retains a bounded lead-in, plays once per viewing and never rewinds the chase',()=>{
  const anchors=[],recording=createHighlight(p=>anchors.push(p));
  const cruiser={kind:'police',variant:'suv',x:1,y:0,z:0,yaw:0,side:1,speed:22};
  const truck={kind:'truck',x:1,y:0,z:12,yaw:0};
  const game={truck,cars:[cruiser],strips:[],health:77};
  for (let i=0;i<600;i++) {
    cruiser.z+=.4;truck.z+=.4;
    if (i===100) recording.mark('spike',{car:cruiser,speed:22});
    if (i===130) {cruiser.exploded=true;recording.mark('explosion',{car:cruiser,speed:20});}
    if (i===400) recording.mark('ram',{car:cruiser,speed:24});
    recording.record(1/60,game);
  }
  const clip=recording.clip;
  assert.equal(anchors.length,2);
  assert.ok(clip.frames.length>85 && clip.frames.length<=102);
  assert.ok(clip.frames[0].cars[0].z<clip.spot.z && clip.frames.at(-1).cars[0].z>clip.spot.z);
  const before=JSON.stringify(game);
  for (let i=0;i<2;i++) {
    const playback=createPlayback(clip);
    let blasts=0,shot,first;
    for (let j=0;j<500 && !shot?.done;j++) {
      shot=playback.step(1/60,e=>{blasts++;assert.notEqual(e.car,cruiser);});
      first ??= shot.focus;
      assert.equal(shot.focus,first);
      shot.focus.leftTrack={};
    }
    assert.ok(shot.done);
    assert.equal(blasts,1);
  }
  assert.equal(JSON.stringify(game),before);
});

test('replay chooses the unobstructed side for the entire clip without moving its saved camera',()=>{
  const car={x:0,y:0,z:0},frames=Array.from({length:31},(_,i)=>({
    time:i/30,truck:{...car,id:1},cars:[{...car,id:2}],strips:[],
  }));
  const clip={frames,subject:2,heading:0,orbit:1,at:.6};
  const playback=createPlayback(clip,{view:{raycast:()=>null},env:{leaves:x=>x>4}});
  let shot;
  do {shot=playback.step(.05,assert.fail);assert.equal(shot.orbit,-1);} while (!shot.done);
  assert.equal(clip.orbit,1);
});

test('the replay camera frames the subject and pulls in ahead of a wall',()=>{
  const camera=new PerspectiveCamera(60,1.6,.2,3000);
  const shot={focus:{x:5,y:4,z:8,side:-1},heading:1,progress:.5};
  trackHighlight(camera,{raycast:()=>({t:6})},shot);
  const eye=new Vector3(5,5.2,8);
  assert.ok(eye.distanceTo(camera.position)<6);
  const p=new Vector3(5,5,8).project(camera);
  assert.ok(Math.abs(p.x)<1e-6 && Math.abs(p.y)<1e-6);
});

test('recaps reward accurate clean escapes and distinguish chain reactions from direct hits',()=>{
  const game={health:100,progress:1,score:6,result:'won',stats:{throws:5,hits:5,civilians:0,streak:5}};
  const clean=recap(game,790);
  assert.equal(clean.grade,'S');
  assert.equal(clean.accuracy,'100%');
  game.stats.civilians=1;
  assert.ok(recap(game,790).points<clean.points);
  assert.notEqual(recap(game,790).grade,'S');
  game.stats.throws=10;
  assert.equal(recap(game,790).accuracy,'50%');
  game.stats={throws:0,hits:0,civilians:0,streak:0};
  assert.equal(recap(game,790).accuracy,'—');
  assert.equal(recap({...game,progress:.5,result:'lost',health:0},790).grade,'D');
});
