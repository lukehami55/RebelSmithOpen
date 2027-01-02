// What the fight sounds like from the helicopter: the game's own rotor, wind and breaking town, the monster's voice and weight, the
// town's sirens, the score, and a warning tone of its own for each spot that opens.
import {createAudio} from '../../game/audio.js';
import {createScore} from './score.js';
import {VOICES,voice} from './voice.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const GAIN={roar:1,call:.85,pain:.8,grunt:.6,inhale:.75,fire:.7,step:.95,fall:1.25,gun:.5,hit:.8,crack:.7,slow:.4,shriek:.95,beat:.5,gale:.85};

/** A town's warning siren: two horns that climb and sink together, far off. */
function siren(bus) {
  const ctx=bus.context,out=ctx.createGain(),lp=ctx.createBiquadFilter(),list=[];
  out.gain.value=0;lp.type='lowpass';lp.frequency.value=1150;lp.connect(out).connect(bus);
  for (const f of [1,1.195]) {const o=ctx.createOscillator(),g=ctx.createGain();o.type='sawtooth';g.gain.value=.5;o.connect(g).connect(lp);o.start();list.push([o,f]);}
  let t=0;
  return (dt,level)=>{
    t+=dt;
    const u=(t%11)/11,k=u<.3?u/.3:u<.62?1:Math.max(0,1-(u-.62)/.38),hz=170+265*(1-(1-k)**2);
    for (const [o,f] of list) o.frequency.setTargetAtTime(hz*f,ctx.currentTime,.08);
    out.gain.setTargetAtTime(level*(.2+.8*k),ctx.currentTime,.2);
  };
}

export function createSound({enabled=true}={}) {
  const audio=createAudio({enabled}),buffers=new Map(),ear={x:0,y:0,z:0,fx:0,fz:1};
  let score=null,wail=null,queue=[],paused=false,own=null,time=0;
  function unlock() {
    if (!enabled) return;
    audio.unlock();
    if (!audio.bus || score) return;
    score=createScore(audio.bus);wail=siren(audio.bus);
    own=audio.bus.context.createGain();own.gain.value=.9;
    const press=audio.bus.context.createDynamicsCompressor();
    press.threshold.value=-14;press.ratio.value=5;press.release.value=.25;
    own.connect(press).connect(audio.bus);
    queue=[...VOICES];
    make();
  }
  // Made one at a time between frames: each is a few hundredths of a second of sums.
  function make() {
    const kind=queue.shift();
    if (!kind) return;
    const ctx=audio.bus.context,rate=24000,d=voice(kind,rate),b=ctx.createBuffer(1,d.length,rate);
    b.copyToChannel(d,0);buffers.set(kind,b);
    setTimeout(make,60);
  }
  /** One of the monster's voices at a place (or everywhere without one). Sound takes its time over the distance, a little of it. */
  function say(kind,{at=null,gain=1,rate=1,delay=0}={}) {
    const b=buffers.get(kind);
    if (!b || audio.muted || paused || !audio.running) return;
    const ctx=audio.bus.context,s=ctx.createBufferSource(),g=ctx.createGain();
    s.buffer=b;s.playbackRate.value=rate*(.97+Math.random()*.06);
    let v=GAIN[kind]*gain,wait=delay,tail=g;
    if (at) {
      const dx=at.x-ear.x,dz=at.z-ear.z,d=Math.hypot(dx,(at.y ?? ear.y)-ear.y,dz),p=ctx.createStereoPanner(),lp=ctx.createBiquadFilter();
      v*=1/(1+(d/210)**1.6);wait+=Math.min(.45,d/700);
      p.pan.value=clamp((dz*ear.fx-dx*ear.fz)/Math.max(8,d),-.7,.7);lp.type='lowpass';lp.frequency.value=clamp(14000*Math.exp(-d/330),900,14000);
      g.connect(lp).connect(p);tail=p;
    }
    g.gain.value=v;s.connect(g);tail.connect(own);
    s.onended=()=>tail.disconnect();
    s.start(ctx.currentTime+wait);
  }
  /** A clear two-note call from above: this is open now. */
  function cue(up=true) {
    if (!audio.running || audio.muted || paused) return;
    const ctx=audio.bus.context,now=ctx.currentTime;
    for (const [k,f] of up?[[0,587],[.13,880]]:[[0,440]]) {
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,now+k);g.gain.linearRampToValueAtTime(up?.13:.06,now+k+.015);g.gain.exponentialRampToValueAtTime(.0001,now+k+(up?.55:.25));
      o.connect(g).connect(audio.bus);o.start(now+k);o.stop(now+k+.6);
    }
  }
  return {
    unlock,say,cue,
    /** The game's own breaking town. */
    event(type,{x,y,z,speed=10,kind,n=4,height=8,size=8}={}) {
      const at=(sound,gain=1,rate=1)=>audio.play(sound,{x,y,z,gain,rate});
      switch (type) {
        case 'collapse': at('crumble',clamp(.8+height*.03,.9,2.2),clamp(1.02-height*.006,.6,1));at('boom',clamp(height*.03,.2,1.1),.62);if (height>7) at('glass',.8,.9);break;
        case 'fuel': case 'explosion': audio.blast(x,y,z,{size:1.4,rate:.85});break;
        case 'glass': at('glass',clamp(.3+n*.1,.4,1.2));break;
        case 'crash': at(/wood|tree|fence/.test(kind)?'wood':/wall|stone|brick|concrete/.test(kind)?'wall':/pole/.test(kind)?'pole':'crash',clamp(speed/12,.15,.9));break;
        case 'fell': at('timber',1);break;
        case 'splash': at('splash',1.2,.6);break;
      }
    },
    /** mix: {on,heat,open,last,siren 0..1,ride 0..1,height}. */
    update(dt,camera,mix) {
      if (paused || !audio.running) return;
      time+=dt;
      const p=camera.position,m=camera.matrixWorld.elements,l=Math.hypot(m[8],m[10]) || 1;
      Object.assign(ear,{x:p.x,y:p.y,z:p.z,fx:-m[8]/l,fz:-m[10]/l});
      audio.update(dt,{mode:'fly',time,listener:ear,speed:4+26*mix.ride,rpm:0,throttle:0,slide:0,grounded:false,surface:'road',carDistance:999,droneDistance:999,effort:mix.rotor===0?0:.35+.5*mix.ride,altitude:mix.height ?? 40,town:.25,green:.1,vy:0});
      score?.update(mix);
      wail?.(dt,.05*(mix.siren ?? 0));
    },
    finish(won) {if (!audio.muted && audio.running) score?.finish(won);},
    quiet() {score?.stop();},
    setPaused(v) {paused=v;if (v) score?.stop();audio.setPaused(v);},
  };
}
