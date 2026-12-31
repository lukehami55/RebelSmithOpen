// The pickup uses the game's engine, road and wind mix. Two independent sirens
// stay with their cars when the camera turns or one passes the other.
import {createAudio} from '../../game/audio.js';
import {clamp,damp} from '../../game/core/math.js';
import {createSoundtrack} from './soundtrack.js';
import {oneShot} from '../../game/audio/synth.js';

function siren(bus,second) {
  const ctx=bus.context,tone=ctx.createOscillator(),sweep=ctx.createOscillator(),depth=ctx.createGain(),level=ctx.createGain(),pan=ctx.createStereoPanner();
  // Run the pitch sweep on the audio clock, even on a slow frame.
  tone.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.16,.23,.04,.07])));
  tone.frequency.value=second?960:915;
  sweep.frequency.value=second?.38:.25;
  depth.gain.value=570; // cents either side of centre
  sweep.connect(depth).connect(tone.detune);
  level.gain.value=0;
  tone.connect(level).connect(pan).connect(bus);
  sweep.start();tone.start();
  return {
    car:null,
    update(ear,truck) {
      const c=this.car,t=ctx.currentTime;
      if (!c) {level.gain.setTargetAtTime(0,t,.12);return;}
      const x=c.x-ear.x,z=c.z-ear.z,d=Math.max(3,Math.hypot(x,z));
      const away=((c.vx-truck.vx)*x+(c.vz-truck.vz)*z)/d;
      tone.detune.setTargetAtTime(clamp(-5*away,-150,150),t,.08);
      pan.pan.setTargetAtTime(clamp((z*ear.fx-x*ear.fz)/d,-.85,.85),t,.05);
      level.gain.setTargetAtTime(.058/(1+d*.056),t,.12);
    },
  };
}

export function createSound({enabled=true}={}) {
  const audio=createAudio({enabled}),voices=[];
  let time=0,lastTruck=null,lastSpeed=0,gear=0,throttle=0,score,paused=false;
  function unlock() {
    if (!enabled) return;
    audio.unlock();
    if (audio.bus && !voices.length) {
      voices.push(siren(audio.bus,false),siren(audio.bus,true));
      score=createSoundtrack(audio.bus);
    }
  }
  /** before: the truck still stands with its engine off, and nothing is heard but the place and what goes on there. */
  function update(dt,game,camera,before=false) {
    if (paused || !audio.running) return;
    const {truck,cars}=game;
    const {speed,yaw,vx,vz}=truck,{x,y,z}=camera.position,m=camera.matrixWorld.elements;
    const listener={x,y,z,fx:-m[8],fz:-m[10]};
    if (lastTruck!==truck) {lastTruck=truck;gear=0;lastSpeed=speed;throttle=0;}
    time+=dt;
    // Shift up under load and hold that gear through small changes in speed.
    if (speed>13 && gear===0 || speed>23 && gear===1) gear++;
    if (speed<9 && gear===1 || speed<17 && gear===2) gear--;
    const accel=(speed-lastSpeed)/Math.max(.001,dt);
    lastSpeed=speed;
    throttle=damp(throttle,clamp(.38+accel*.13,0,1),7,dt);
    const rpm=clamp(speed*[360,217,153][gear]+throttle*450,850,5800);
    const slide=clamp(Math.abs(vx*Math.cos(yaw)-vz*Math.sin(yaw))/6,0,1);
    audio.update(dt,{mode:before?'stand':'drive',time,listener,speed,rpm,throttle,slide,vy:0,grounded:true,paved:true,surface:'road',
      quickStart:true,voice:'eight',carDistance:1,effort:0,town:.35,green:0});

    for (const v of voices) if (v.car && (v.car.wreck || !cars.includes(v.car))) v.car=null;
    for (const c of cars) if (c.kind==='police' && !c.wreck && !voices.some(v=>v.car===c)) {
      const free=voices.find(v=>!v.car);
      if (free) free.car=c;
    }
    for (const v of voices) v.update(listener,truck);
    if (!before) score.update(dt,game,listener);
  }
  function event(type,{x,y,z,speed=10,kind,k,car}={}) {
    const at=(sound,gain=1,rate=1)=>audio.play(sound,{x,y,z,gain,rate});
    switch (type) {
      case 'throw': audio.play('rustle',{gain:.65,rate:1.45});break;
      case 'deploy': at('bolt',1.2,.8);at('hard',.7);break;
      case 'spike': at('body',1.3,1.4);at('hiss',1.65,.75);break;
      case 'ram': at('crash',1.05,.85);at('thump',.85);break;
      case 'scrape': at('hard',.55,.68);at('body',.38,1.4);break;
      case 'buffet': at('thump',Math.min(.82,speed*.12),.75);break;
      case 'collision': at('crash',1.35,.72);at('glass',1.1,1.18);at('thump',1.2,.68);break;
      case 'roll': at('body',.85,.84);at('thump',.65);break;
      case 'spill': at('body',.9,1.25);at('hard',.9,.7);at('thump',.5,1.1);break;
      case 'strike': at('crash',1.35,.76);at('thump',1.45,.74);break;
      case 'landing': at('body',1.12,.72);at('thump',1.05,.85);break;
      case 'door_open': at('door_open',1.1);break;
      case 'door': at('door',1);break;
      case 'ignition': at('ignition',1);break;
      case 'alarm': at('alarm',.8);break;
      case 'horn': at('honk',.72,.94+speed*.008);break;
      case 'crash':
        if (car?.variant==='motorcycle') {at('hard',.9,.8);at('body',.6,1.2);break;}
        if (car) {at('crash',1.4,.82);at('glass',.85);break;}
        at(/fence|wood|tree/.test(kind)?'wood':/wall/.test(kind)?'wall':/pole/.test(kind)?'pole':'crash',clamp(speed/16,.12,.7));
        break;
      case 'collapse': at('crumble',1);at('glass',.6);break;
      case 'fuel': case 'explosion': audio.blast(x,y,z,{size:1.2,rate:.88,falling:.6});break;
      case 'glass': at('glass',.65);break;
      case 'thump': at('thump',k);break;
      case 'splash': at('splash',.8);break;
    }
  }
  // The engine and sirens fade out on pause. Give the title its own short
  // envelope on the same audio clock, cut on retry, route change or tab hide.
  let cue,boom;
  function replayBlast() {
    if (!cue || audio.muted || !audio.running) return;
    const ctx=cue.context;
    if (!boom) {
      const data=oneShot('boom',ctx.sampleRate);
      boom=ctx.createBuffer(1,data.length,ctx.sampleRate);
      boom.copyToChannel(data,0);
    }
    const source=ctx.createBufferSource(),volume=ctx.createGain();
    source.buffer=boom;source.playbackRate.value=.65;volume.gain.value=.28;
    source.connect(volume).connect(cue);
    source.start();
  }
  function setPaused(value) {
    cue?.disconnect();
    cue=null;
    paused=value;
    if (value) score?.pause();
    audio.setPaused(value);
  }
  function titleCue(result) {
    if (audio.muted || !audio.running) return;
    cue?.disconnect();
    const ctx=audio.bus.context,now=ctx.currentTime;
    cue=ctx.createGain();
    cue.connect(ctx.destination);
    function note(delay,from,to,peak,duration) {
      const tone=ctx.createOscillator(),env=ctx.createGain(),t=now+delay;
      tone.type='triangle';
      tone.frequency.setValueAtTime(from,t);
      tone.frequency.exponentialRampToValueAtTime(to,t+duration*.45);
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(peak,t+.018);
      env.gain.exponentialRampToValueAtTime(.0001,t+duration);
      tone.connect(env).connect(cue);
      tone.start(t);tone.stop(t+duration);
    }
    if (result==='replay') {
      note(0,78,390,.08,.55);
      note(.22,145,52,.15,.7);
    } else if (result==='lost') {
      note(.02,330,78,.07,.7);
      note(.4,112,38,.23,1.65);
      note(.4,164,73,.09,1.16);
    } else {
      note(.12,220,220,.085,.72);
      note(.27,330,330,.08,.8);
      note(.43,110,110,.15,1.6);
      note(.43,554,554,.065,1.2);
      note(.58,660,660,.05,1.26);
    }
  }
  return {unlock,update,event,setPaused,finish:titleCue,replay:()=>titleCue('replay'),replayBlast};
}
