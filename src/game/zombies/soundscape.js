import {createMix} from './mix.js';
import {CUES} from './cues.js';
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
  const mix=createMix(audio,cue),{play}=mix;
  const swings=new Set(),landed=new Set(),powers=[];
  let heartbeat=0,groan=0,round=0,step=-1,breath=0,boot=-1;
  let measure=0,beat=0,drum=0,bar=0,seconds=0;
  let perks=0,tick=-1,countdown=false,last=null,listener=null,introWait=0;
  let rescue=null,stage=0,crackle=0;
  const vary=()=>.94+Math.random()*.12;
  function rotor(bus) {
    const ctx=bus.context,source=ctx.createBufferSource(),level=ctx.createGain(),pan=ctx.createStereoPanner();
    source.buffer=mix.reel;
    const [at,duration]=CUES.rotor;
    source.loop=true;source.loopStart=at+.5;source.loopEnd=at+duration-.5;
    level.gain.value=0;source.connect(level).connect(pan).connect(bus);source.start(0,source.loopStart);
    return {level,pan,stop(){source.stop();source.disconnect();level.disconnect();pan.disconnect();}};
  }
  function stop() {mix.stop();rescue?.stop();rescue=null;}
  function reset() {
    stop();swings.clear();landed.clear();powers.length=0;
    stage=crackle=round=perks=groan=measure=beat=drum=bar=seconds=heartbeat=breath=0;
    last=listener=null;tick=step=boot=-1;countdown=false;introWait=0;
  }
  function spatial(kind,where,volume,rate,priority=1) {
    if(!listener) return false;
    const x=where.x-listener.x,z=where.z-listener.z,d=Math.max(1,Math.hypot(x,z));
    const pan=(z*Math.sin(listener.yaw)-x*Math.cos(listener.yaw))/d;
    const behind=(x*Math.sin(listener.yaw)+z*Math.cos(listener.yaw))/d<0;
    return play(kind,volume*(behind?.84:1)/(1+d*.15),pan*.91,rate,priority);
  }
  function discharge(gun,remote) {
    const kind=['spark','arc','nova'][gun];
    return remote?spatial(kind,remote,.65,vary()*.94):play(kind,[.49,.53,.64][gun],.035,vary(),2);
  }
  function foley(stage) {
    const kind={magOut:'rack',magIn:'seat',tap:'tick',bolt:'seat',draw:'rack',holster:'rack',lock:'click',dry:'click'}[stage];
    return kind && play(kind,stage==='lock'?.18:.31,.12,stage==='draw'?.81:vary());
  }
  function update(dt,session,pose,steps) {
    mix.warm();
    if (!dt || !audio.running || !audio.bus || audio.muted) {stop();return;}
    listener=pose;
    const {state,player,remote}=session;
    const op=state.operation,other=state.players[1-session.slot];
    const now={hp:player.hp,armor:player.armor,kills:player.kills,points:player.points,
      mate:other?.hp,gun:player.gun,over:state.over};
    if(last) {
      if(state.over && !last.over) {
        stop();play(op?.won?'escape':'lost',.53,0,1,4);
      } else if(!state.over) {
        if((!player.hp && last.hp) || (!now.mate && last.mate)) play('down',.46,0,1,3);
        if((!last.hp && player.hp) || (!last.mate && now.mate)) play('revive',.36,0,1,3);
        if(last.armor>player.armor) play('plate',.48,0,vary(),2);
        else if(last.hp>player.hp) play('wound',.56,0,vary(),2);
        if(now.kills>last.kills) play('kill',.35,0,vary(),2);
        else if(now.points>last.points && now.points-last.points<=20) play('tick',.24,0,1.1*vary(),2);
        if((now.points<last.points || now.gun!==last.gun) && player.perks===perks) play('buy',.28,0,vary(),2);
      }
    }
    last=now;
    if(state.over) return;
    if(steps!==boot && boot>=0 && !pose.air && player.hp) play('boot',.13,steps%2?.13:-.13,vary(),0);
    boot=steps;
    const wreck=op?.bays?.[2];
    if(wreck && (crackle-=dt)<=0 && distance(wreck,pose)<25) {
      spatial('fire',wreck,.53,vary(),0);crackle=2.48;
    }
    const next=op?Number(linked(op))+Number(op.depot)+Number(op.called):0;
    if(next>stage) play(['','relay','depot','evac'][next],.34,0,1,3);
    stage=next;
    if(op?.called && mix.reel) {
      rescue ??= rotor(audio.bus);
      const site=op.sites[2],t=1-op.flight/SITES[2].duration;
      const p={x:site.x+Math.sin(site.yaw)*110*t*t,z:site.z+Math.cos(site.yaw)*110*t*t};
      const now=audio.bus.context.currentTime,range=distance(p,pose);
      rescue.level.gain.setTargetAtTime(.28/(1+range*.046),now,.15);
      rescue.pan.pan.setTargetAtTime(((p.z-pose.z)*Math.sin(pose.yaw)-(p.x-pose.x)*Math.cos(pose.yaw))/(range+9),now,.1);
    } else if(rescue) {rescue.stop();rescue=null;}
    // The audio context can unlock on the first playable frame. Allow the
    // stereo reel to finish decoding before resorting to the local cue.
    if(!round && state.round===1 && state.delay>4 && !mix.reel) introWait+=dt;
    else introWait=0;
    if (round!==state.round && (!introWait || introWait>=1)) {
      round=state.round;
      play(round>1?'clear':'intro',.39,0,1,3);measure=4.5;
    }
    if(!round) return;
    if(state.delay && seconds!==Math.ceil(state.delay)) {
      seconds=Math.ceil(state.delay);
      if(seconds<=3) play('click',.29,0,.8+(3-seconds)*.12);
    }
    if (countdown && !state.delay) {
      play('alarm',.34,0,.94+Math.random()*.09,3);
      if (redShift(round)) {play('snarl',.31,-.7,.61);play('snarl',.25,.75,.85);}
    }
    countdown=state.delay>0;
    const dial=player.tuning?Math.floor(player.tuning*6):-1;
    if (dial>=0 && dial!==tick) play('static',.18,0,.75+(.12*dial)%1);
    if (player.perks&~perks) play('station',.38,0,1,3);
    tick=dial;perks=player.perks;
    state.powers.forEach((t,i)=>{
      if(t>(powers[i] || 0)) play('pickup',.29,0,.91+i*.11,3);
      powers[i]=t;
    });
    if(player.hp>0 && player.hp<=35 && (breath-=dt)<=0) {
      play('breath',.29,0,vary());breath=1.63;
    }
    if (player.hp<=35 && (heartbeat-=dt)<=0) {
      play('pulse',.27);heartbeat=player.hp?.74:1.05;
    }
    if (remote && !remote.air && session.state.players[1-session.slot].hp) {
      const foot=Math.floor(remote.phase*2);
      if (step!==foot && step>=0) spatial('boot',remote,.35,vary());
      step=foot;
    }
    let closest=null,range=27;
    const current=new Set();
    function voice(e,kind,volume) {
      spatial(kind,e,volume,e.brute?.82:.81+(e.id%7)*.059);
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
      voice(closest,closest.brute?'brute':closest.id%3?'groan':'howl',.54);
      groan=1+Math.random()*1.2+range*.045;
    }
    // Keep the score sparse until the pack gets close. Breathing and the
    // critical-health heartbeat have priority over percussion.
    if ((measure-=dt)<=0) {
      play(range<15?'pursuit':'dusk',closest?.14:.086,0,[1,.944,1,1.059][bar++%4],0);
      measure=6.25;
    }
    if (range<13 && player.hp>35 && (drum-=dt)<=0) {
      const pressure=1-range/13;
      play('drum',(.06+.12*pressure)*(beat%4===0?1:.64),0,beat%4===3?1.5:1,0);
      drum=(.6-.21*pressure)*[1,1,1.5,.5][beat++%4];
    }
  }
  return {update,reset,play,discharge,foley,dispose(){stop();mix.dispose();}};
}
