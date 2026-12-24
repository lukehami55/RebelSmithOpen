// What a block on fire sounds like from the bucket: the deep breath of the fire itself, the siren on the way, the diesel, water, the
// people across the street, and a score that tightens as the fire grows. All of it made here; the one-shots are the game's own.
import {createAudio} from '../../game/audio.js';
import {pink} from '../../game/audio/synth.js';
import {clamp} from '../../game/core/math.js';

const STEP=60/104/4; // sixteenths at 104 to the minute
// Two bars of four chords in D minor: root of the bass, and the three notes above it, in semitones from D.
const CHORDS=[[0,[0,3,7]],[-4,[-4,0,3]],[3,[3,7,10]],[-2,[-2,2,5]]];
const note=n=>146.83*2**(n/12);

/** Sounds no other mode has, worked out once when sound starts. */
function kit(ctx) {
  const rate=ctx.sampleRate,tau=Math.PI*2;
  function sample(seconds,fn) {
    const b=ctx.createBuffer(1,Math.round(rate*seconds),rate),a=b.getChannelData(0);
    for (let i=0;i<a.length;i++) {const t=i/rate;a[i]=fn(t,i)*Math.min(1,t*400,(seconds-t)*60);}
    return b;
  }
  const drum=sample(.8,t=>Math.tanh(1.5*Math.sin(tau*(46*t+1.9*(1-Math.exp(-38*t)))))*Math.exp(-5.2*t)+(Math.random()-.5)*.35*Math.exp(-60*t));
  const taiko=sample(.6,t=>Math.sin(tau*(92*t+1.3*(1-Math.exp(-30*t))))*Math.exp(-8*t)*.9+(Math.random()-.5)*.25*Math.exp(-45*t));
  let last=0;
  const shaker=sample(.11,t=>{const n=Math.random()-.5,h=n-last;last=n;return h*Math.exp(-42*t);});
  const loop=ctx.createBuffer(1,rate*7,rate);
  loop.getChannelData(0).set(pink(rate,7));
  // A crowd over the road: two dozen voices on an open vowel, each sliding up in its own time, and their hands.
  const cheer=ctx.createBuffer(1,Math.round(rate*2.9),rate),out=cheer.getChannelData(0);
  for (let v=0;v<22;v++) {
    const high=v%3!==0,f0=(high?270:140)*(1+Math.random()*.45),from=Math.random()*.45,long=1.1+Math.random()*1.1,f1=(high?900:680)*(.9+Math.random()*.25),f2=(high?1450:1150)*(.9+Math.random()*.2),level=.5+Math.random()*.5,wob=4+Math.random()*3;
    let ph=Math.random(),a1=0,a2=0,b1=0,b2=0;
    const r1=Math.exp(-Math.PI*120/rate),c1=2*r1*Math.cos(tau*f1/rate),r2=Math.exp(-Math.PI*150/rate),c2=2*r2*Math.cos(tau*f2/rate);
    for (let i=Math.floor(from*rate),n=Math.min(out.length,Math.floor((from+long)*rate));i<n;i++) {
      const t=i/rate-from,u=t/long,env=Math.min(1,t*9)*(1-u)**.8;
      ph+=f0*(1+.28*Math.sin(Math.min(1,u*1.7)*Math.PI*.6)+.02*Math.sin(tau*wob*t))/rate;
      const pulse=(1-2*(ph%1))*.5+(Math.random()-.5)*.35;
      const p=pulse*.06+c1*a1-r1*r1*a2;a2=a1;a1=p;
      const q=pulse*.045+c2*b1-r2*r2*b2;b2=b1;b1=q;
      out[i]+=(p+q)*env*level*.1;
    }
  }
  for (let k=0;k<70;k++) {
    const at=Math.floor((.25+Math.random()*2.1)*rate),level=.05+Math.random()*.1;
    let h=0;
    for (let i=0;i<rate*.03 && at+i<out.length;i++) {const n=Math.random()-.5;h+=(n-h)*.5;out[at+i]+=(n-h)*Math.exp(-i/rate*170)*level*3;}
  }
  let most=0;
  for (const s of out) most=Math.max(most,Math.abs(s));
  for (let i=0;i<out.length;i++) out[i]=out[i]/most*.9*Math.min(1,(out.length-i)/rate*3);
  return {drum,taiko,shaker,loop,cheer};
}

export function createSound({enabled=true}={}) {
  const audio=createAudio({enabled});
  let N=null,paused=false,time=0,tension=0,step=0,nextAt=0,cue=null,alarm=0;
  function unlock() {
    if (!enabled) return;
    audio.unlock();
    if (N || !audio.bus) return;
    const ctx=audio.bus.context,K=kit(ctx),gain=(v=0,to=audio.bus)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g;};
    const filter=(type,f,q=.7,to)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(to);return b;};
    const loop=(to,rate=1)=>{const s=ctx.createBufferSource();s.buffer=K.loop;s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(0,Math.random()*6);return s;};
    const roar=gain(),roll=gain(),hiss=gain(),pan=ctx.createStereoPanner();
    pan.connect(audio.bus);roar.disconnect();roar.connect(pan);roll.disconnect();roll.connect(pan);
    loop(filter('lowpass',150,.6,roar),.5);loop(filter('bandpass',430,.5,roll),.8);loop(filter('highpass',3800,.4,hiss));
    // The siren: a slow wail, two horns a little apart.
    const wail=gain(),tone=ctx.createOscillator(),sweep=ctx.createOscillator(),depth=ctx.createGain(),soft=filter('lowpass',1900,.5,wail);
    tone.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.3,.28,.09,.1])));
    tone.frequency.value=640;sweep.frequency.value=.17;depth.gain.value=620;sweep.connect(depth).connect(tone.detune);tone.connect(soft);sweep.start();tone.start();
    const music=gain();
    N={ctx,K,roar,roll,hiss,pan,wail,music};
  }
  const set=(p,v,t=.2)=>p.setTargetAtTime(v,N.ctx.currentTime,t);
  function hit(buffer,at,level,rate=1) {const s=N.ctx.createBufferSource(),g=N.ctx.createGain();s.buffer=buffer;s.playbackRate.value=rate;g.gain.value=level;s.connect(g).connect(N.music);s.start(at);}
  function voice(f,at,long,level,type='sawtooth',cut=700,to=N.music) {
    const o=N.ctx.createOscillator(),g=N.ctx.createGain(),b=N.ctx.createBiquadFilter();
    o.type=type;o.frequency.value=f;b.type='lowpass';b.frequency.setValueAtTime(cut*1.9,at);b.frequency.exponentialRampToValueAtTime(cut*.6,at+long);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+Math.min(.04,long*.3));g.gain.exponentialRampToValueAtTime(.0004,at+long);
    o.connect(b).connect(g).connect(to);o.start(at);o.stop(at+long+.02);
  }
  /** The score, a few steps ahead of the clock: drums and bass first, then shaker, then strings on top as the fire grows. */
  function score(k) {
    const now=N.ctx.currentTime;
    if (nextAt<now-.3) nextAt=now+.05;
    while (nextAt<now+.16) {
      const s=step%16,bar=Math.floor(step/16),[root,chord]=CHORDS[(bar>>1)%4],at=nextAt;
      if (s===0 || k>.3 && s===10 || k>.65 && s===6) hit(N.K.drum,at,.62);
      if (k>.22 && (s===4 || s===12)) hit(N.K.taiko,at,.3+.2*k,s===12?1.12:1);
      if (k>.6 && (s===14 || s===15) && bar%2) hit(N.K.taiko,at,.3,1.3);
      if (k>.4 && s%2===0) hit(N.K.shaker,at,s%4===2?.3:.16);
      if (s%(k>.5?2:4)===0) voice(note(root-24+(s===6 && k>.7?12:0)),at,STEP*(k>.5?1.7:3.2),.15+.07*k,'sawtooth',240+500*k);
      if (s===0 && bar%2===0) for (const n of chord) {voice(note(n),at,STEP*30,.022+.03*k,'sawtooth',560+900*k);voice(note(n)*1.004,at,STEP*30,.02+.026*k,'sawtooth',560+900*k);}
      if (k>.72 && s%4===0) voice(note(chord[(s/4)%3]+12),at,STEP*2.4,.05,'square',1500);
      step++;nextAt+=STEP;
    }
  }
  /**
   * ear: camera; heat: how much burns near, and where; siren 0..1; engine: {speed, lift}; k: how tense 0..1; playing: the score runs.
   */
  function update(dt,{camera,heat,x,z,siren=0,speed=0,lift=0,k=0,playing=true,hiss=0}) {
    if (paused || !audio.running) return;
    if (!N) unlock();
    time+=dt;
    const {x:ex,y,z:ez}=camera.position,m=camera.matrixWorld.elements,ear={x:ex,y,z:ez,fx:-m[8],fz:-m[10]};
    audio.update(dt,{mode:'drive',time,listener:ear,speed,rpm:720+speed*150+lift*520,throttle:clamp(.08+speed*.04+lift*.25,0,.6),slide:0,grounded:true,paved:true,surface:'road',quickStart:true,voice:'diesel',carDistance:1,effort:0,town:.25,green:0,inCar:true});
    if (!N) return;
    tension+=(k-tension)*Math.min(1,dt*.5);
    const loud=1-Math.exp(-heat*.3),d=Math.hypot(x-ex,z-ez) || 1;
    set(N.roar.gain,.85*loud);set(N.roll.gain,.32*loud*(.86+.14*Math.sin(time*3.1)*Math.sin(time*1.7)));set(N.hiss.gain,.05*hiss,.1);
    set(N.pan.pan,clamp(((z-ez)*ear.fx-(x-ex)*ear.fz)/d,-.6,.6));
    set(N.wail.gain,.045*siren,.5);
    set(N.music.gain,playing?.34:0,playing?.6:.25);
    if (playing) score(tension);
    if (alarm>0) alarm-=dt;
  }
  const at=(kind,e,gain=1,rate=1)=>audio.play(kind,{x:e.x,y:e.y,z:e.z,gain,rate});
  const near=(kind,gain=1,rate=1)=>audio.play(kind,{gain,rate});
  function cheer(k=1) {
    if (!N || paused || audio.muted) return;
    const s=N.ctx.createBufferSource(),g=N.ctx.createGain(),f=N.ctx.createBiquadFilter();
    s.buffer=N.K.cheer;s.playbackRate.value=.95+Math.random()*.1;g.gain.value=.2*k;f.type='lowpass';f.frequency.value=3600;
    s.connect(f).connect(g).connect(audio.bus);s.start();
  }
  /** The world's own events, and the round's. */
  function event(type,e={}) {
    switch (type) {
      case 'throw': near('splash',.5,1.5);near('rustle',.8,.7);break;
      case 'burst': at('splash',e,1.5,.72);at('boom',e,.2,1.7);at('thump',e,1,.7);break;
      case 'steam': at('hiss',e,2.6*Math.min(1.3,e.k),.62);break;
      case 'light': at('crackle',e,1.7,.8);break;
      case 'crackle': at('crackle',e,.7+.6*e.k);break;
      case 'lost': at('timber',e,1.5,.75);at('boom',e,.35,.7);break;
      case 'collapse': at('crumble',e,1.1);at('timber',e,1.1);at('glass',e,.6);break;
      case 'boom': audio.blast(e.x,e.y ?? 0,e.z,{size:1.2,rate:.85,falling:.5});at('crash',e,.9);break;
      case 'glass': at('glass',e,.9);break;
      case 'ember': near('tick',.9,1.5);break;
      case 'warn': if (alarm<=0) {alarm=1.2;chime([[0,12],[.13,7]],.06);}break;
      case 'jet': at('hiss',e,3,.45);at('pole',e,1);at('splash',e,1.3,.6);break;
      case 'out': chime([[0,12],[.09,19]],.05);break;
      case 'saved': chime([[0,12],[.11,16],[.22,19]],.07);cheer(.8);break;
      case 'thump': at('thump',e,e.k);break;
      case 'splash': at('splash',e,.7);break;
      case 'honk': near('honk',.9,.62);break;
    }
  }
  function chime(list,level) {
    if (!N || paused || audio.muted) return;
    const now=N.ctx.currentTime;
    for (const [t,n] of list) voice(note(n+12),now+t,.5,level,'triangle',2600,audio.bus);
  }
  /** The end: a chord that rises or one that sinks, and the street. */
  function finish(good) {
    if (!N || audio.muted) return;
    cue?.disconnect();cue=N.ctx.createGain();cue.gain.value=1;cue.connect(N.ctx.destination);
    const now=N.ctx.currentTime;
    for (const [t,n,l] of good?[[0,-10,1.1],[.16,-3,1],[.32,2,1],[.5,6,2],[.5,9,2],[.5,14,2],[.5,-22,2.2]]:[[0,-2,1.2],[.35,-5,1.3],[.7,-9,2.2],[.7,-12,2.4],[.7,-24,2.4]]) voice(note(n),now+t,l,.075,'triangle',2200,cue);
  }
  return {unlock,update,event,cheer,finish,play:audio.play,
    setPaused(v) {paused=v;if (v) {cue?.disconnect();cue=null;}audio.setPaused(v);},
    get running() {return audio.running;}};
}
