// WebAudio: layered engine, tyres, wind, rotors, footsteps, weapons, crashes and ambience.
// Everything is synthesised locally. Starts on the first user gesture.
import {FIRES,KINDS,engineBlend,engineSet,hornLoop,motorLoop,oneShot,pink,rotorLoop} from './audio/synth.js';
import {footstepKind,panOf,tyreMix} from './audio/contact.js';
import {createExterior} from './audio/exterior.js';
import {clamp,lerp,smoothstep} from './core/math.js';

const GAIN={magOut:.5,magIn:.62,tap:.4,bolt:.62,draw:.34,holster:.32,door_open:.5,glass:.6,crumble:1.25,crackle:.5,thump:.8,timber:.7,zap:.5,rustle:.4,splash:.75,gasp:.5,stroke:.4,shot:.62,dry:.4,reload:.42,rocket:.75,boom:1.15,incoming:.5,crash:.8,wood:.7,pole:.6,wall:.8,land:.75,ping:.3,thud:.3,stone:.35,hard:.34,grass:.36,gravel:.36,step_wood:.36,step_dirt:.35,step_sand:.32,step_ice:.31,water:.4,door:.55,ignition:.6,body:.6,honk:.5,bump:.5,hiss:.3,tick:.3,confirm:.4,chirp1:.1,chirp2:.09,chirp3:.09};
const VOICE={four:[1.5,.62,.8],six:[1.22,.72,.9],eight:[1,1,1],diesel:[.52,.95,.55]}; // pitch, level, brightness
const REACH={glass:170,crumble:950,crackle:75,thump:190,timber:150,zap:90,rustle:40,splash:130,door_open:30,shot:260,boom:900,rocket:320,incoming:700,crash:190,wood:150,pole:150,wall:170,honk:130,ping:70,thud:60,stone:60,body:60};

export function createAudio({enabled=true,master=.8,world,hour}={}) {
  let ctx=null,N=null,under=0,muted=!enabled,paused=false,level=master,shares={engine:1,around:1};
  const buffers=new Map(),listener={x:0,y:0,z:0,fx:0,fz:1},voices=new Set();
  let birdAt=2,surfaceName='road',engineOn=false,startUp=0,pull=0,lastGear=1,shifting=0,letGo=9;
  const blendNow=[];
  const tyres={};
  const buffer=(key,make)=>{
    if (!buffers.has(key)) {const d=make(),b=ctx.createBuffer(1,d.length,ctx.sampleRate);b.getChannelData(0).set(d);buffers.set(key,b);}
    return buffers.get(key);
  };
  function loop(buf,dest) {const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;const g=ctx.createGain();g.gain.value=0;s.connect(g);g.connect(dest);s.start(0,Math.random()*buf.duration);return {s,g};}
  const filter=(type,f,q=.7)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b;};
  function build() {
    const out=ctx.createGain(),comp=ctx.createDynamicsCompressor(),limit=ctx.createDynamicsCompressor(),game=ctx.createGain(),motor=ctx.createGain(),around=ctx.createGain(),muffle=filter('lowpass',20000,.4);
    comp.threshold.value=-18;comp.ratio.value=2.4;comp.attack.value=.015;comp.release.value=.25;
    limit.threshold.value=-3;limit.knee.value=0;limit.ratio.value=20;limit.attack.value=.002;limit.release.value=.1;
    game.connect(muffle).connect(comp).connect(limit).connect(out).connect(ctx.destination);
    out.gain.value=0;
    // The player's own machine and everything else, each with a volume of its own.
    motor.connect(game);around.connect(game);
    const rate=ctx.sampleRate,noise=buffer('pink',()=>pink(rate,7.3));
    // Engine: overrun and load layers through a shared cabin filter, plus a sub layer.
    const eng=ctx.createGain(),tone=filter('lowpass',900,.6),body=filter('peaking',180,1);
    body.gain.value=5;
    eng.connect(body).connect(tone).connect(motor);
    const intakeF=filter('bandpass',420,1.1),intakeSrc=loop(noise,intakeF);
    intakeF.connect(motor);
    const whistleF=filter('bandpass',2600,9),whistle=loop(noise,whistleF);
    whistleF.connect(motor);
    const tyreF=filter('bandpass',420,.5),roll=loop(noise,tyreF);
    tyreF.connect(around);
    const gritF=filter('highpass',1500,.5),grit=loop(noise,gritF);
    gritF.connect(around);
    const sq1=filter('bandpass',900,14),sq2=filter('bandpass',1650,18),squeal=loop(noise,sq1);
    squeal.g.connect(sq2);
    const sqOut=ctx.createGain();sqOut.gain.value=5;
    squeal.g.disconnect();squeal.g.connect(sq1);squeal.g.connect(sq2);sq1.connect(sqOut);sq2.connect(sqOut);sqOut.connect(around);
    const windF=filter('lowpass',700,.4),wind=loop(noise,windF);
    windF.connect(around);
    const nitroF=filter('bandpass',1100,.6),nitro=loop(noise,nitroF);
    nitroF.connect(motor);
    const rotorF=filter('lowpass',2400,.5),rotor=loop(buffer('rotor',()=>rotorLoop(rate)),rotorF);
    rotorF.connect(motor);
    const horn=loop(buffer('horn',()=>hornLoop(rate)),motor);
    buffer('on',()=>motorLoop(rate));
    const exterior=createExterior({ctx,game:around,loop,filter,set,buffer,buffers,world,hour});
    // Ambience: breeze and distant traffic.
    const breezeF=filter('bandpass',520,.35),breeze=loop(noise,breezeF);
    breezeF.connect(exterior.bus);
    const townF=filter('lowpass',150,.5),town=loop(noise,townF);
    townF.connect(exterior.bus);
    N={muffle,out,game,motor,around,eng,tone,cylinders:null,intakeF,intakeSrc,whistleF,whistle,tyreF,roll,gritF,grit,sq1,sq2,squeal,windF,wind,nitroF,nitro,rotorF,rotor,horn,breeze,town,exterior};
    apply();
  }
  const set=(param,v,t=.06)=>param.setTargetAtTime(v,ctx.currentTime,t);
  function apply() {if (N) {set(N.out.gain,muted?0:level*level*1.25,.05);set(N.game.gain,paused?0:1,.05);set(N.motor.gain,shares.engine**2,.05);set(N.around.gain,shares.around**2,.05);}}
  // Long sounds take tens of milliseconds to render: a worker makes them all before they are needed.
  let worker=null;
  /** The engine starts once its recordings are there: a tenth of a second after the first touch. */
  function fireUp() {
    if (!N || N.cylinders || !buffers.has('enginePops')) return;
    N.cylinders=FIRES.map((_,i)=>[0,1].map(l=>loop(buffers.get(`engine${i}${l}`),N.eng)));N.pops=loop(buffers.get('enginePops'),N.eng);
  }
  const renderHere=()=>{for (const [key,data] of engineSet(ctx.sampleRate)) buffer(key,()=>data);fireUp();};
  function render() {
    try {
      worker=new Worker(new URL('./audio/synth-worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data:{key,data}})=>{if (!ctx) return;const b=ctx.createBuffer(1,data.length,ctx.sampleRate);b.getChannelData(0).set(data);buffers.set(key,b);if (key==='enginePops') fireUp();};
      const first=['shot','boom','crash','crumble','glass','timber','crackle','splash'];
      worker.postMessage({rate:ctx.sampleRate,kinds:[...first,...KINDS.filter(k=>!first.includes(k) && k in GAIN)]});
    } catch {worker=null;renderHere();}
  }
  function unlock() {
    try {
      if (!ctx) {const C=globalThis.AudioContext ?? globalThis.webkitAudioContext;if (!C) return;ctx=new C();build();render();}
      if (ctx.state==='suspended') ctx.resume().catch(()=>{});
    } catch {ctx=null;}
  }
  /** Play a one-shot; with x,y,z it is placed in the world. */
  function play(kind,{gain=1,rate=1,x=null,y=0,z=0}={}) {
    if (!ctx || ctx.state!=='running' || muted || paused || voices.size>26 || !(kind in GAIN)) return;
    const variant=Math.random()*3|0,key=kind+variant;
    if (worker && !buffers.has(key)) return; // still being rendered
    const s=ctx.createBufferSource();
    s.buffer=buffer(key,()=>oneShot(kind,ctx.sampleRate,variant));
    s.playbackRate.value=rate*(.96+Math.random()*.08);
    const g=ctx.createGain();
    let v=GAIN[kind]*gain,tail=g;
    if (x!==null) {
      const dx=x-listener.x,dy=y-listener.y,dz=z-listener.z,d=Math.hypot(dx,dy,dz),reach=REACH[kind] ?? 60;
      if (d>reach) return;
      v*=Math.pow(1-d/reach,1.5)/(1+d*.035);
      const pan=ctx.createStereoPanner(),lp=filter('lowpass',lerp(15000,700,clamp(d/reach*1.2,0,1)),.5);
      // Right of facing (fx,fz) is (-fz,fx).
      pan.pan.value=panOf(listener,dx,dz,d);
      g.connect(lp).connect(pan);tail=pan;
    }
    g.gain.value=v;
    s.connect(g);tail.connect(x!==null?N.exterior.bus:N.around);
    voices.add(s);
    s.onended=()=>{voices.delete(s);tail.disconnect();};
    s.start(x!==null?ctx.currentTime+Math.min(.9,Math.hypot(x-listener.x,z-listener.z)/343):0);
  }
  function footstep(w) {
    if (!w.grounded || w.swimming) return;
    const kind=footstepKind(w),gain=clamp(.45+w.speed*.1,.4,1.1);
    play(kind,{gain:kind==='water'?gain*.7:gain,rate:w.steps%2 ? .97 : 1.03});
  }
  /** state: see index.js soundState(). */
  function update(dt,st) {
    if (!ctx || !N) return;
    Object.assign(listener,st.listener);
    const drive=st.mode==='drive',speed=st.speed;
    if (drive && !engineOn) {engineOn=true;startUp=st.quickStart?1:0;}
    if (!drive) engineOn=false;
    startUp=Math.min(1,startUp+dt/1.1);
    const [pitch,loud,bright]=VOICE[st.voice] ?? VOICE.eight,rpm=st.rpm,fire=rpm/60*4*pitch,asked=clamp(st.throttle+(st.boosting?.4:0),0,1),near=st.carDistance<40?1-st.carDistance/40:0,run=(drive && !st.dead?1:near*.0)*smoothstep(.4,1,startUp);
    const inside=st.inCar?.75:1,revs=clamp((rpm-800)/6000,0,1);
    // A shift lifts the load off for a moment; letting go at high revs leaves fuel to pop in the pipes.
    if (st.gear!==lastGear) {if (st.gear>0 && lastGear>0) shifting=.17;lastGear=st.gear;}
    shifting=Math.max(0,shifting-dt);
    const was=pull;
    pull+=((shifting>0?.08:asked)-pull)*(1-Math.exp(-dt*(asked>pull?14:9)));
    letGo=pull<was-.004 && was>.45?0:letGo+dt;
    const load=pull,shares8=engineBlend(clamp(fire,20,900),blendNow),on=Math.sin(load*1.5708),off=Math.cos(load*1.5708);
    if (N.cylinders) {
      N.cylinders.forEach(([shut,open],i)=>{
        const w=shares8[i];
        if (w>0) {const k=clamp(fire/FIRES[i],.25,3);set(shut.s.playbackRate,k,.03);set(open.s.playbackRate,k,.03);}
        set(shut.g.gain,run*loud*inside*w*off*(.17+.1*revs),.04);set(open.g.gain,run*loud*inside*w*on*(.2+.2*revs),.04);
      });
      set(N.pops.s.playbackRate,clamp(fire/FIRES[2],.5,1.6),.05);
      set(N.pops.g.gain,st.voice===undefined || st.voice==='eight'?run*inside*off*smoothstep(.34,.62,revs)*(1-smoothstep(.25,1.3,letGo))*.3:0,.04);
    }
    set(N.tone.frequency,(520+revs*2100+load*(1500+revs*4200))*(st.inCar?.4:1)*bright);
    set(N.intakeSrc.g.gain,run*load*revs*.28);set(N.intakeF.frequency,260+revs*900);
    set(N.whistle.g.gain,run*load*smoothstep(.3,.9,revs)*.35);set(N.whistleF.frequency,1500+revs*3600);
    tyreMix(st,tyres);
    set(N.roll.g.gain,tyres.roll);set(N.tyreF.frequency,tyres.hz);
    set(N.grit.g.gain,tyres.grit);set(N.gritF.frequency,tyres.cut);
    set(N.squeal.g.gain,tyres.squeal,.05);
    set(N.sq1.frequency,820+st.slide*160+Math.sin(st.time*23)*30);set(N.sq2.frequency,1580+st.slide*240+Math.sin(st.time*17)*50);
    const windy=drive?smoothstep(10,60,speed)*.5*(st.inCar?.6:1):st.mode==='fly'?smoothstep(5,50,speed)*.42:smoothstep(3,30,Math.abs(st.vy))*.3;
    set(N.wind.g.gain,windy);set(N.windF.frequency,420+speed*26);
    set(N.nitro.g.gain,st.boosting && drive?.5:0,st.boosting?.03:.15);
    set(N.rotor.g.gain,st.mode==='fly'?(st.rotor ?? 1)*(.1+.05*clamp(st.effort,0,1)):st.droneDistance<30 && st.droneOn?(st.rotor ?? 1)*.05*(1-st.droneDistance/30):0,.15);
    set(N.rotor.s.playbackRate,.86+.3*st.effort+speed*.0035,.1);
    set(N.horn.g.gain,st.horn && drive?.24:0,.012);
    const calm=1-smoothstep(4,20,drive?speed:0)*.8,high=st.mode==='fly'?smoothstep(10,80,st.altitude):0;
    set(N.breeze.g.gain,(.1+.05*Math.sin(st.time*.23)+.04*Math.sin(st.time*.61)+high*.1)*calm,.5);
    set(N.town.g.gain,(.22+.3*st.town)*calm,.8);
    const rain=muted || paused?0:N.exterior.update(dt,listener,st);
    birdAt-=dt;
    if (birdAt<0) {
      birdAt=1.4+Math.random()*5;
      if (st.green>.25 && high<.6 && calm>.5 && rain<.35) {
        const a=Math.random()*6.28,r=14+Math.random()*25;
        play('chirp'+(1+(Math.random()*3|0)),{gain:1.6*st.green,rate:.9+Math.random()*.3,x:listener.x+Math.cos(a)*r,y:listener.y+4,z:listener.z+Math.sin(a)*r});
      }
    }
    if (drive && st.surface!==surfaceName) {
      if (speed>3 && (surfaceName==='curb' || st.surface==='curb')) play('thud',{gain:clamp(speed/14,.4,1.4)});
      surfaceName=st.surface;
    }
  }
  return {
    unlock,play,footstep,update,
    /** Continuous sounds from a mode share the same pause, limiter and volume as the engine. */
    get bus() {return N?.around;},
    get muted() {return muted;},
    setMuted(v) {muted=v;apply();},
    toggleMute() {muted=!muted;if (!muted) unlock();apply();return muted;},
    setPaused(v) {paused=v;apply();},
    /** 0 in air, 1 under water: everything dull and close. */
    setUnder(v) {if (!N || v===under) return;under=v;set(N.muffle.frequency,v?420:20000,v?.04:.09);},
    setLevel(v) {level=clamp(v,0,1);apply();},
    /** engine, around: 0 to 1 of the master volume. */
    setShares(v) {for (const k in shares) shares[k]=clamp(v[k] ?? 1,0,1);apply();},
    get running() {return ctx?.state==='running';},
    dispose() {worker?.terminate();ctx?.close().catch(()=>{});ctx=null;N=null;},
  };
}
