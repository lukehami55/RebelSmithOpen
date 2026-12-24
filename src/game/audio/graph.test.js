import test from 'node:test';
import assert from 'node:assert/strict';
import {createAudio} from '../audio.js';

// The whole graph on a stand-in for the browser's: every sound asked for has a recording behind it.
function fakeContext(started) {
  const param=()=>({value:0,setTargetAtTime(v) {assert.ok(Number.isFinite(v));this.value=v;},setValueAtTime(v) {this.value=v;},linearRampToValueAtTime(v) {this.value=v;}});
  const node=()=>({gain:param(),pan:param(),frequency:param(),Q:param(),playbackRate:param(),threshold:param(),ratio:param(),attack:param(),release:param(),knee:param(),connect(n) {return n;},disconnect() {}});
  return class {
    constructor() {this.sampleRate=8000;this.state='running';this.currentTime=0;this.destination=node();}
    createBuffer(c,n,rate) {const d=new Float32Array(n);return {duration:n/rate,length:n,getChannelData:()=>d};}
    createBufferSource() {return {...node(),start() {assert.ok(this.buffer?.duration>0,'a source without a recording');started.push(this);},stop() {}};}
    createOscillator() {return {...node(),start() {},stop() {}};}
    createGain() {return node();}createBiquadFilter() {return node();}createStereoPanner() {return node();}createDynamicsCompressor() {return node();}
    resume() {return Promise.resolve();}close() {return Promise.resolve();}
  };
}

test('driving among traffic, beside a train and with the drone up starts every loop with a recording behind it',()=>{
  const was=[globalThis.AudioContext,globalThis.Worker],started=[];
  globalThis.AudioContext=fakeContext(started);globalThis.Worker=undefined;
  try {
    const audio=createAudio({hour:()=>12});
    audio.unlock();
    const base={listener:{x:0,y:1.5,z:0,fx:0,fz:1},speed:12,rpm:3200,gear:2,throttle:.7,boosting:false,carDistance:0,slide:0,vy:0,effort:.3,altitude:0,droneDistance:4,droneOn:true,town:.5,green:.4,time:1,surface:'road',wet:0};
    const traffic=[{mode:'drive',x:4,y:0,z:9,v:10},{mode:'drive',type:'semi',trailer:{x:4,y:0,z:30},x:4,y:0,z:22,v:6}];
    const trip={x:25,y:0,z:0,head:305,start:100,end:600,speed:0,list:[{s:0,x:0,y:0,z:0},{s:610,x:610,y:0,z:0}]};
    for (const mode of ['drive','walk','fly']) for (let i=0;i<20;i++) audio.update(.1,{...base,mode,time:i*.1,gear:1+(i>>3),throttle:i%10/10,traffic,trains:{trip,length:88}});
    assert.ok(started.length>20);
    audio.dispose();
  } finally {[globalThis.AudioContext,globalThis.Worker]=was;}
});
