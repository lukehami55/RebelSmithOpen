import {clamp,smoothstep} from '../../game/core/math.js';

// An eight-bar A minor figure. Each bar gives the bass, two sustained voices
// and a pickup note in semitones above A. The last bar leads back through E.
const BARS=[[0,3,7,12],[0,3,10,7],[-4,3,8,7],[-4,0,3,8],
  [-7,0,5,3],[-4,0,3,7],[-2,2,7,10],[-5,-1,2,7]];
const STEP=30/128; // eighths at 128 bpm

// Short instruments, built once on unlock. A falling drum head, bowed fifths,
// clipped bass, a high pluck and a band of noise for the metal percussion.
function instruments(ctx) {
  const rate=24000,tau=2*Math.PI,s=Math.sin,e=Math.exp;
  function sample(seconds,fn) {
    const b=ctx.createBuffer(1,Math.round(rate*seconds),rate),a=b.getChannelData(0);
    for (let i=0;i<a.length;i++) {
      const t=i/rate;
      a[i]=fn(t)*Math.min(1,t*500,(seconds-t)*80);
    }
    return b;
  }
  const kick=sample(.73,t=>{
    const p=tau*(53*t+2.3*(1-e(-53*t)));
    return e(-7*t)*Math.tanh(1.15*s(p)+.53*s(p*2.1)+.34*s(p*3.24));
  });
  const bass=sample(.43,t=>{
    const p=tau*55*t;
    return Math.tanh(1.7*s(p)+s(2*p)+.7*s(3*p)*e(-7*t))*e(-6*t);
  });
  const strings=sample(3.1,t=>{
    const p=tau*220*t+.11*s(30*t);
    return (s(p)+.74*s(p*1.007)+.57*s(p*2.003)+.39*s(3*p)+.27*s(p*4.02)+.19*s(p*5.98))*t*e(-2.2*t);
  });
  const pluck=sample(.48,t=>{
    const p=tau*110*t;
    return Math.tanh(1.25*s(p)+.8*s(2*p)+.6*s(3.01*p)+.4*s(4*p)+.35*s(5.02*p))*Math.min(1,t*42)*e(-10*t);
  });
  let previous=0;
  const metal=sample(.22,t=>{
    const n=Math.random()-.5,h=n-previous;
    previous=n;
    return h*e(-29*t);
  });
  let noise=0;
  const snare=sample(.64,t=>{
    noise=.77*noise+.5*(Math.random()-.5);
    return .58*s(tau*(126*t+.68*(1-e(-58*t))))*e(-16*t)+noise*e(-9*t);
  });
  return {kick,bass,strings,pluck,metal,snare};
}

export function createSoundtrack(bus) {
  const ctx=bus.context,kit=instruments(ctx),music=ctx.createGain(),active=new Set();
  const radio=ctx.createStereoPanner(),level=ctx.createGain();
  music.gain.value=0;music.connect(bus);
  level.connect(radio).connect(bus);

  // dispatch.mp3 contains only original synth speech and generated squelch.
  // Piper en_US-ljspeech-medium, trained on the public-domain LJ Speech dataset:
  // https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD
  // Eight narrowband calls, each in a 2.25 s slot. No runtime voice service.
  let calls,transmitter=null,nextCall=0,line=0,finalCall=false;
  fetch(new URL('./dispatch.mp3',import.meta.url)).then(r=>r.arrayBuffer())
    .then(data=>ctx.decodeAudioData(data)).then(buffer=>{calls=buffer;}).catch(()=>{});

  let next=0,step=0,truck=null;
  function play(sample,when,volume,semitones=0,pan=0) {
    const source=ctx.createBufferSource(),amp=ctx.createGain();
    source.buffer=sample;source.playbackRate.value=2**(semitones/12);
    amp.gain.value=volume;
    source.connect(amp);
    if (pan) {
      const p=ctx.createStereoPanner();
      p.pan.value=pan;amp.connect(p).connect(music);
    } else amp.connect(music);
    active.add(source);
    source.onended=()=>active.delete(source);
    source.start(when);
  }
  function beat(t,heat,finale) {
    const i=step%8,bar=Math.floor(step/8)%BARS.length,[root,low,high,pickup]=BARS[bar];
    const drive=smoothstep(.13,.85,heat),top=finale?1:smoothstep(.45,1,heat)*.65;
    if (!i) {
      play(kit.strings,t,.105,low,-.58);
      play(kit.strings,t,.09,high,.58);
      if (top>0) play(kit.strings,t,.085*top,root-12);
    }
    if (i===0 || i===3 || i===6 || (i===5 && bar%2)) play(kit.bass,t,i?.094:.126,root);
    if (!i || i===5 || (i===3 && bar%2)) play(kit.kick,t,.079+.16*drive);
    if (i===4 || (finale && i===7)) {
      play(kit.snare,t,.164*drive);
      play(kit.snare,t+.13,.056*drive,-7,.36);
    }
    if (drive>0 && i%2) play(kit.metal,t,.044*drive,i===7?-5:0,i===7?-.42:.42);
    if (top>0 && (i===1 || i===3 || i===7 || finale)) {
      const pitch=i===7?pickup:i%2?high:low;
      play(kit.pluck,t,.076*top,pitch,i%2?-.35:.35);
      if (finale && i%2) play(kit.pluck,t+.5*STEP,.047,root,.38);
    }
    if (finale && i%2) play(kit.metal,t+.5*STEP,.04,4,-.35);
    step++;
  }
  function dispatch(dt,game,ear,now) {
    nextCall-=dt;
    if (game.finale && !finalCall && nextCall<7) nextCall=Math.min(nextCall,.25);
    if (calls && !transmitter && nextCall<=0 && game.focus) {
      const source=ctx.createBufferSource();
      source.buffer=calls;source.connect(level);
      transmitter={car:game.focus,source};
      const index=game.finale && !finalCall?7:line;
      if (index===7) finalCall=true;
      else line=line===6?1:line+1;
      source.start(now,index*2.25,2.25);
      source.onended=()=>{if (transmitter?.source===source) transmitter=null;};
      nextCall=12+Math.random()*6;
    }
    if (transmitter) {
      const {car}=transmitter,x=car.x-ear.x,z=car.z-ear.z,d=Math.max(4,Math.hypot(x,z));
      radio.pan.setTargetAtTime(clamp((z*ear.fx-x*ear.fz)/d,-.8,.8),now,.055);
      level.gain.setTargetAtTime(.32/(1+d*.017),now,.08);
    }
  }
  function pause() {
    const now=ctx.currentTime;
    // Silence the tails before dropping pending notes or the current call.
    music.gain.setTargetAtTime(0,now,.002);
    level.gain.setTargetAtTime(0,now,.002);
    for (const source of active) source.stop(now+.01);
    active.clear();transmitter?.source.stop(now+.01);transmitter=null;
    next=0;
  }
  function update(dt,game,ear) {
    if (game.truck!==truck) {
      pause();
      truck=game.truck;step=line=0;nextCall=1.6;finalCall=false;
    }
    const now=ctx.currentTime;
    dispatch(dt,game,ear,now);
    music.gain.setTargetAtTime(transmitter ? .56 : .83,now,.13);
    // Queue to the audio clock. After a stall, skip the gap instead of
    // playing a burst of missed notes on the next rendered frame.
    if (next<now) next=now+.01;
    while (next<now+.35) {
      beat(next,game.finale?1:game.intensity ?? 0,game.finale);
      next+=STEP;
    }
  }
  return {update,pause};
}
