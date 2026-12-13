import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createMix} from './mix.js';
import {createSoundscape,cue} from './soundscape.js';
import {CUES} from './cues.js';
import {survivor} from './arsenal.js';
import {STATIONS} from './radio.js';
import {SITES} from './operation.js';
import {POWERS} from './survival.js';
import {siteArt,perkArt,powerArt,shopArt,plates} from './insignia.js';

test('stencil coverage and the locally packaged audio reel stay in sync',()=>{
  for(const [list,items] of [[siteArt,SITES],[perkArt,STATIONS],[powerArt,POWERS],[shopArt,Array(6)]]) {
    assert.equal(list.length,items.length);
    assert.equal(new Set(list).size,list.length);
    assert.ok(list.every(k=>plates[k]?.startsWith('M')));
  }
  const bytes=readFileSync(new URL('./last-light.mp3',import.meta.url));
  let end=0;
  for(const [at,duration] of Object.values(CUES)) {
    assert.ok(at>=end && duration>0);end=at+duration;
  }
  // The generator writes a constant 128 kbps MP3 at 32 kHz.
  assert.ok(Math.abs(bytes.length/16000-end)<.3);
});

function setup(t) {
  const starts=[],active=new Set(),old=globalThis.fetch;
  globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(512)});
  t.after(()=>{globalThis.fetch=old;});
  const param=()=>({value:0,setTargetAtTime(){},cancelScheduledValues(){}});
  const node=()=>({connect:n=>n,disconnect(){},pan:param(),gain:param()});
  const context={sampleRate:24000,currentTime:10,createGain:node,createStereoPanner:node,
    decodeAudioData:async()=>({duration:83}),
    createBufferSource:()=>({...node(),playbackRate:param(),start(...args){
      starts.push(Object.keys(CUES).find(k=>CUES[k][0]===args[1]));active.add(this);
    },stop(){active.delete(this);}})};
  return {audio:{running:true,bus:{context}},starts,active};
}

test('priority cues displace ambient voices under pressure, and mute and disposal silence the mix',async t=>{
  const {audio,active,starts}=setup(t),mix=createMix(audio,cue);
  await new Promise(resolve=>setImmediate(resolve));
  for(let i=0;i<24;i++) mix.play('boot',.3,0,1,0);
  assert.equal(active.size,20);
  mix.play('revive',.4,0,1,3);
  assert.equal(active.size,20);
  assert.equal(starts.at(-1),'revive');
  audio.muted=true;assert.equal(mix.play('alarm',1),false);
  mix.dispose();assert.equal(active.size,0);
  audio.muted=false;assert.equal(mix.play('alarm',1),false);
});

test('playback follows confirmed state, plays each ending once, and resets on retry',async t=>{
  const {audio,active,starts}=setup(t),track=createSoundscape(audio);
  await new Promise(resolve=>setImmediate(resolve));
  const player=survivor(),ally=survivor(),state={round:1,delay:6,enemies:[],players:[player,ally],powers:[0,0,0]};
  const frame=()=>track.update(.016,{state,player,slot:0},{x:0,y:0,z:0,yaw:0},0);
  frame();frame();assert.deepEqual(starts,['intro']);
  state.delay=0;frame();
  ally.hp=0;frame();ally.hp=70;frame();
  player.kills=1;player.points=100;frame();frame();
  state.over=true;frame();frame();
  assert.deepEqual(starts,['intro','alarm','down','revive','kill','lost']);
  track.reset();assert.equal(active.size,0);
  state.over=false;state.delay=6;frame();
  assert.equal(starts.at(-1),'intro');
  state.over=true;state.operation={won:true};frame();frame();
  assert.equal(starts.at(-1),'escape');
  audio.muted=true;frame();assert.equal(active.size,0);
  track.dispose();
});

test('a cold audio context still plays the opening theme once decoding finishes',async t=>{
  const {audio,starts}=setup(t),track=createSoundscape(audio);
  const player=survivor(),state={round:1,delay:6,enemies:[],players:[player],powers:[0,0,0]};
  const frame=()=>track.update(.05,{state,player,slot:0},{x:0,y:0,z:0,yaw:0},0);
  frame();
  assert.deepEqual(starts,[]);
  await new Promise(resolve=>setImmediate(resolve));
  frame();frame();
  assert.deepEqual(starts,['intro']);
  track.dispose();
});
