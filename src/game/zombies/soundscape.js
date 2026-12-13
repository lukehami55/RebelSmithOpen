import {SITES,linked,distance} from './operation.js';
import {redShift} from './survival.js';
// Short, locally synthesized cues routed through the game's master controls.
const TAU=Math.PI*2;
// Felt hammers, slightly stretched partials and a second detuned string.
// The radio plays a short answer to the descending round-end phrase.
const melodies={
  clear:[[0,146.83,.39],[.06,440,.26],[.47,349.23,.25],[.94,329.63,.28],[1.41,138.59,.42],[1.46,293.66,.26]],
  station:[[0,293.66,.42],[.12,349.23,.42],[.24,440,.39],[.42,587.33,.37]],
};
export function cue(kind,rate) {
  const samples=new Float32Array(Math.round(rate*({pulse:.45,alarm:3.1,snarl:.48,groan:1.4,bonus:1.05,drum:.83,strings:3.8,
    clear:3.6,station:1.75,static:.18,impact:.39,fire:2.8}[kind])));
  let phase=0,breath=0;
  if (melodies[kind]) {
    for (const [at,hz,gain] of melodies[kind]) {
      const start=Math.round(rate*at);
      for(let i=start;i<samples.length;i++) {
        const t=(i-start)/rate,a=t*TAU*hz;
        const body=.55*Math.sin(a)+.35*Math.sin(a*1.003)+.16*Math.sin(a*2.011)+.12*Math.sin(a*4.08)*Math.exp(-8*t);
        samples[i]+=body*gain*Math.min(1,t*155,(samples.length-i)/(.36*rate))*Math.exp(-2.3*t);
      }
    }
    return samples;
  }
  for (let i=0;i<samples.length;i++) {
    const t=i/rate,u=i/samples.length;
    if (kind==='fire') {
      const grain=Math.random()*2-1;
      breath+=.034*(grain-breath);
      phase=Math.random()<9/rate?.83:phase*Math.exp(-125/rate);
      samples[i]=Math.tanh(breath*1.5+grain*(.035+phase))*Math.min(1,u*60,(1-u)*60);
    } else if (kind==='static') {
      const noise=Math.random()*2-1;
      breath+=(noise-breath)*.32;
      phase+=TAU*(470+790*u*u)/rate;
      samples[i]=(.43*breath+.18*noise+.18*Math.sin(phase))*Math.sin(Math.PI*u)**.7;
    } else if (kind==='impact') {
      breath+=(Math.random()*2-1-breath)*.11;
      phase+=TAU*(48+65*Math.exp(-37*t))/rate;
      const thud=Math.sin(phase)*.64+breath;
      samples[i]=Math.tanh(thud)*Math.exp(-12*t)*Math.min(1,t*260)*(1-u);
    } else if (kind==='pulse') {
      const beat=t<.17?t:t-.17;
      samples[i]=Math.sin(TAU*beat*(76-68*beat))*Math.exp(-beat*25)*(t<.17?1:.61);
    } else if (kind==='bonus') {
      for (const [delay,hz] of [[0,440],[.095,659.26],[.2,880]]) {
        const s=t-delay;
        if (s>=0) samples[i]+=.55*(Math.sin(TAU*hz*s)+.18*Math.sin(TAU*hz*s*2.02))*Math.exp(-6.8*s)*(1-u);
      }
    } else if (kind==='drum') {
      phase+=TAU*(54+90*Math.exp(-33*t))/rate;
      samples[i]=Math.sin(phase)*Math.exp(-6.3*t)*(1-u);
    } else if (kind==='strings') {
      phase+=TAU*(110+.54*Math.sin(4.5*t))/rate;
      samples[i]=(.37*Math.sin(phase)+.22*Math.sin(phase*1.006)+.19*Math.sin(phase*1.498)
        +.12*Math.sin(phase*3.005)+.055*Math.sin(phase*6.03)) * Math.sin(Math.PI*u)**1.4;
    } else if (kind==='alarm') {
      // Two distant, slightly detuned horns, with a falling tail.
      phase+=TAU*(84+8*Math.sin(Math.PI*u)-15*u*u)/rate;
      samples[i]=(.48*Math.sin(phase)+.3*Math.sin(phase*1.49)+.14*Math.sin(phase*3.02))
        *Math.min(1,t*5)*(1-u)**1.6;
    } else {
      const fast=kind==='snarl';
      breath+=(Math.random()*2-1-breath)*.18;
      phase+=TAU*((fast?139:84)+26*Math.sin(Math.PI*u)-u*32+7*Math.sin(t*51)+breath*23)/rate;
      const throat=Math.tanh(2*Math.sin(phase)+.73*Math.sin(phase*.49));
      const rasp=.32*Math.sin(phase*4.1+throat)+.24*Math.sin(phase*7.03)+breath*1.45;
      const env=Math.min(1,t*(fast?40:5))*(1-u)**.8*(.78+.22*Math.sin(t*24));
      samples[i]=Math.tanh(.5*throat+rasp*(.62+.38*throat))*env;
    }
  }
  return samples;
}

export function createSoundscape(audio) {
  const buffers=new Map(),voices=new Set(),swings=new Set();
  let heartbeat=0,groan=0,round=0,step=-1;
  let measure=0,beat=0,drum=0,bar=0;
  let perks=0,tick=-1,countdown=false;
  const landed=new Set();
  const powers=[];
  function play(kind,gain,pan=0,rate=1) {
    if (voices.size>=8) return;
    const bus=audio.bus,ctx=bus.context;
    if (!buffers.has(kind)) {
      const data=cue(kind,ctx.sampleRate);
      const buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);
      buffer.copyToChannel(data,0);buffers.set(kind,buffer);
    }
    const source=ctx.createBufferSource(),level=ctx.createGain(),stereo=ctx.createStereoPanner();
    source.buffer=buffers.get(kind);source.playbackRate.value=rate;
    level.gain.value=gain;stereo.pan.value=pan;
    source.connect(level).connect(stereo).connect(bus);
    voices.add(source);
    source.onended=()=>{voices.delete(source);stereo.disconnect();};
    source.start();
  }
  let rescue=null,stage=0,crackle=0;
  function rotor(bus) {
    const ctx=bus.context,source=ctx.createBufferSource(),level=ctx.createGain(),pan=ctx.createStereoPanner();
    const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);
    let wind=0;
    for(let i=0;i<data.length;i++) {
      const t=i/ctx.sampleRate,blade=.5+.5*Math.sin(TAU*17*t+.12*Math.sin(TAU*4*t));
      wind=.87*wind+.13*(Math.random()*2-1);
      data[i]=(.14+.85*blade**4)*(.45*Math.sin(TAU*68*t)+wind)+.09*Math.sin(TAU*216*t);
    }
    source.buffer=buffer;source.loop=true;
    level.gain.value=0;source.connect(level).connect(pan).connect(bus);source.start();
    return {level,pan,stop(){source.stop();pan.disconnect();}};
  }
  function stop() {for (const s of voices) s.stop();voices.clear();rescue?.stop();rescue=null;}
  function update(dt,session,pose) {
    if (!dt || !audio.running || !audio.bus || audio.muted) {stop();return;}
    const {state,player,remote}=session;
    const op=state.operation;
    const wreck=op?.bays?.[2];
    if(wreck && !state.over && (crackle-=dt)<=0) {
      const d=distance(wreck,pose);
      if(d<25) {
        const pan=((wreck.z-pose.z)*Math.sin(pose.yaw)-(wreck.x-pose.x)*Math.cos(pose.yaw))/(d+1);
        play('fire',.54*(1-d/25),pan,.93+Math.random()*.12);
        crackle=2.52;
      }
    }
    const next=op?Number(linked(op))+Number(op.depot)+Number(op.called)+Number(op.won):0;
    if(next>stage) play('bonus',.23,0,.8+next*.12);
    stage=next;
    if(op?.called && !state.over) {
      rescue ??= rotor(audio.bus);
      const site=op.sites[2],t=1-op.flight/SITES[2].duration;
      const p={x:site.x+Math.sin(site.yaw)*110*t*t,z:site.z+Math.cos(site.yaw)*110*t*t};
      const now=audio.bus.context.currentTime,range=distance(p,pose);
      rescue.level.gain.setTargetAtTime(.34/(1+range*.046),now,.15);
      rescue.pan.pan.setTargetAtTime(((p.z-pose.z)*Math.sin(pose.yaw)-(p.x-pose.x)*Math.cos(pose.yaw))/(range+9),now,.1);
    } else if(rescue) {rescue.stop();rescue=null;}
    if (round!==state.round) {
      round=state.round;
      if (round>1) play('clear',.38);
      else {play('alarm',.22);landed.clear();}
    }
    if (countdown && !state.delay) {
      play('alarm',.24,0,.88+Math.random()*.13);
      if (redShift(round)) {play('snarl',.31,-.7,.61);play('snarl',.25,.75,.85);}
    }
    countdown=state.delay>0;
    const dial=player.tuning?Math.floor(player.tuning*6):-1;
    if (dial>=0 && dial!==tick) play('static',.18,0,.75+(.12*dial)%1);
    if (player.perks&~perks) play('station',.38);
    tick=dial;perks=player.perks;
    if (state.over) return;
    state.powers.forEach((t,i)=>{
      if(t>(powers[i] || 0)) play('bonus',.22,0,1+i*.11);
      powers[i]=t;
    });
    if (player.hp<=35 && (heartbeat-=dt)<=0) {
      play('pulse',.27);heartbeat=player.hp?.74:1.05;
    }
    if (remote && !remote.air && session.state.players[1-session.slot].hp) {
      const foot=Math.floor(remote.phase*2);
      if (step!==foot && step>=0) audio.play('hard',{x:remote.x,y:remote.y,z:remote.z,rate:.9+Math.random()*.16,gain:.6});
      step=foot;
    }
    let closest=null,range=27;
    const current=new Set();
    function voice(e,kind,volume) {
      const x=e.x-pose.x,z=e.z-pose.z,d=Math.max(1,Math.hypot(x,z));
      const pan=(z*Math.sin(pose.yaw)-x*Math.cos(pose.yaw))/d;
      play(kind,volume/(1+d*.18),pan*.9,e.brute?.57:.75+(e.id%7)*.06);
    }
    for (const e of state.enemies) {
      if (e.fall!==null) {
        if (e.fall>.49 && !landed.has(e.id)) {
          landed.add(e.id);
          if (distance(e,pose)<18) voice(e,'impact',.53);
        }
        continue;
      }
      const d=Math.hypot(e.x-pose.x,e.z-pose.z);
      if (d<range) {range=d;closest=e;}
      if (e.victim>=0 && d<8) {
        current.add(e.id);
        if (!swings.has(e.id)) voice(e,'snarl',.34);
      }
    }
    swings.clear();for (const id of current) swings.add(id);
    for (const id of landed) if (!state.enemies.some(e=>e.id===id)) landed.delete(id);
    if (closest && (groan-=dt)<=0) {
      voice(closest,'groan',.39);
      groan=1+Math.random()*1.2+range*.045;
    }
    // Keep the score sparse until the pack gets close. Breathing and the
    // critical-health heartbeat have priority over percussion.
    if ((measure-=dt)<=0) {
      play('strings',closest?.102:.053,0,[1,.944,.75,.89][bar++%4]);
      measure=2.84;
    }
    if (range<13 && player.hp>35 && (drum-=dt)<=0) {
      const pressure=1-range/13;
      play('drum',(.06+.12*pressure)*(beat%4===0?1:.64),0,beat%4===3?1.5:1);
      drum=(.6-.21*pressure)*[1,1,1.5,.5][beat++%4];
    }
  }
  return {update,dispose:stop};
}
