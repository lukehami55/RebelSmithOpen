// WebAudio: layered engine, tyres, wind, rotors, footsteps, weapons, crashes and ambience.
// Made while the place loads (prepare), silent and suspended; started on the first gesture. Outdoor recordings join after play begins.
import {FIRES,KINDS,LOOPS,engineBlend,engineSet,oneShot} from './audio/synth.js';
import {footstepKind,nextStep,panOf,stepPeriod,tyreMix} from './audio/contact.js';
import {createExterior} from './audio/exterior.js';
import {clamp,lerp,smoothstep} from './core/math.js';

const GAIN={magOut:.5,magIn:.62,tap:.4,bolt:.62,draw:.34,holster:.32,door_open:.5,glass:.6,crumble:1.25,crackle:.5,thump:.8,timber:.7,zap:.5,rustle:.4,splash:.75,gasp:.5,stroke:.4,shot:.62,dry:.4,reload:.42,rocket:.75,boom:1.15,crack:1.1,roll:.95,thunder:1.25,patter:.5,alarm:.4,incoming:.5,crash:.8,wood:.7,pole:.6,wall:.8,land:.75,ping:.3,thud:.3,stone:.35,hard:.34,grass:.36,gravel:.36,step_wood:.36,step_dirt:.35,step_sand:.32,step_ice:.31,water:.4,door:.55,ignition:.6,body:.6,honk:.5,bump:.5,hiss:.3,tick:.3,confirm:.4,chirp1:.1,chirp2:.09,chirp3:.09};
const VOICE={four:[1.5,.62,.8],six:[1.22,.72,.9],eight:[1,1,1],diesel:[.52,.95,.55]}; // pitch, level, brightness
const REACH={glass:170,crumble:950,crackle:75,thump:190,timber:150,zap:90,rustle:40,splash:130,door_open:30,shot:260,boom:1700,crack:420,roll:4200,thunder:9000,patter:110,alarm:240,rocket:320,incoming:700,crash:190,wood:150,pole:150,wall:170,honk:130,ping:70,thud:60,stone:60,body:60};
// How soon a sound weakens with distance (the rest: .035 a metre), and how soon the air takes its top off, in metres.
const FALL={boom:.018,roll:.0038,crack:.05,thunder:.0005},AIR={boom:98,roll:88,crack:95,thunder:800};
/** Seconds a sound is on its way: a blast 600 m off is heard 1.7 s after it is seen. */
export const travel=d=>d/343;

// The recorded layer shares the synthesized attack's position, air filter,
// propagation time and limiter. Keep the pitched pressure wave underneath.
const layers={crumble:['structure',.8],glass:['pane',.82],timber:['splinter',.72],
  wood:['splinter',.37],crash:['metal',.6],pole:['metal',.38],patter:['shower',.77],
  boom:['shock',.64],roll:['echo',.77]};

export function createAudio({enabled=true,master=.8,world,hour}={}) {
  // awake: a gesture has been there. Until then the context is suspended and no source started: a browser complains of each.
  let ctx=null,N=null,awake=false,asked=0,given=false,under=0,muted=!enabled,paused=false,level=master,shares={engine:1,around:1};
  const buffers=new Map(),listener={x:0,y:0,z:0,fx:0,fz:1},voices=new Set();
  let birdAt=2,town=.4,heard={t:-9,x:0,z:0},surfaceName='road',engineOn=false,startUp=0,pull=0,lastGear=1,shifting=0,letGo=9;
  const blendNow=[];
  const tyres={},steps={};
  let blastTake=0;
  const buffer=(key,make)=>{
    if (!buffers.has(key)) {const d=make(),b=ctx.createBuffer(1,d.length,ctx.sampleRate);b.getChannelData(0).set(d);buffers.set(key,b);}
    return buffers.get(key);
  };
  function loop(buf,dest) {const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;const g=ctx.createGain();g.gain.value=0;s.connect(g);g.connect(dest);if (awake) begin(s); else held.push(s);return {s,g};}
  const held=[],begin=s=>s.start(0,Math.random()*s.buffer.duration);
  const filter=(type,f,q=.7)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b;};
  function build() {
    const out=ctx.createGain(),comp=ctx.createDynamicsCompressor(),limit=ctx.createDynamicsCompressor(),game=ctx.createGain(),motor=ctx.createGain(),around=ctx.createGain(),muffle=filter('lowpass',20000,.4);
    comp.threshold.value=-18;comp.ratio.value=2.4;comp.attack.value=.015;comp.release.value=.25;
    limit.threshold.value=-3;limit.knee.value=0;limit.ratio.value=20;limit.attack.value=.002;limit.release.value=.1;
    game.connect(muffle).connect(comp).connect(limit).connect(out).connect(ctx.destination);
    out.gain.value=0;
    // The player's own machine and everything else, each with a volume of its own.
    motor.connect(game);around.connect(game);
    const ready=key=>buffer(key,()=>LOOPS[key](ctx.sampleRate)),noise=ready('pink');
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
    const rotorF=filter('lowpass',2400,.5),rotor=loop(ready('rotor'),rotorF);
    rotorF.connect(motor);
    const horn=loop(ready('horn'),motor);
    ready('on');
    const exterior=createExterior({ctx,game:around,loop,filter,set,buffer,buffers,world,hour});
    // Ambience: breeze and distant traffic.
    const breezeF=filter('bandpass',520,.35),breeze=loop(noise,breezeF);
    breezeF.connect(exterior.ambience);
    const townF=filter('lowpass',150,.5),town=loop(noise,townF);
    townF.connect(exterior.ambience);
    N={muffle,out,game,motor,around,eng,tone,cylinders:null,intakeF,intakeSrc,whistleF,whistle,tyreF,roll,gritF,grit,sq1,sq2,squeal,windF,wind,nitroF,nitro,rotorF,rotor,horn,breeze,town,exterior};
    globalThis.document?.addEventListener('visibilitychange',apply);
    apply();
  }
  const set=(param,v,t=.06)=>param.setTargetAtTime(v,ctx.currentTime,t);
  function apply() {if (N) {set(N.out.gain,muted?0:level*level*1.25,.05);set(N.game.gain,paused || globalThis.document?.hidden?0:1,.05);set(N.motor.gain,shares.engine**2,.05);set(N.around.gain,shares.around**2,.05);}}
  // Long sounds take tens of milliseconds to render: a worker makes them all before they are needed.
  let worker=null;
  /** The engine starts once its recordings are there: a tenth of a second after the first touch. */
  function fireUp() {
    if (!N || N.cylinders || !buffers.has('enginePops')) return;
    N.cylinders=FIRES.map((_,i)=>[0,1].map(l=>loop(buffers.get(`engine${i}${l}`),N.eng)));N.pops=loop(buffers.get('enginePops'),N.eng);
  }
  const renderHere=()=>{for (const [key,data] of engineSet(ctx.sampleRate)) buffer(key,()=>data);fireUp();};
  function hire() {
    if (worker) return;
    worker=new Worker(new URL('./audio/synth-worker.js',import.meta.url),{type:'module'});
    const own=worker;
    worker.onmessage=({data:{key,data,done}})=>{
      // All made: its compiled code and memory are the page's again.
      if (done) {own.terminate();if (worker===own) worker=null;return;}
      if (!ctx || buffers.has(key)) return;const b=ctx.createBuffer(1,data.length,ctx.sampleRate);b.getChannelData(0).set(data);buffers.set(key,b);if (key==='enginePops') fireUp();
    };
  }
  function render() {
    try {
      hire();
      const first=['shot','boom','crash','crumble','glass','timber','crackle','splash'];
      worker.postMessage({rate:ctx.sampleRate,kinds:[...first,...KINDS.filter(k=>!first.includes(k) && k in GAIN)]});
    } catch {worker=null;renderHere();}
  }
  const Context=()=>globalThis.AudioContext ?? globalThis.webkitAudioContext;
  function open() {ctx=new (Context())();if (!awake) ctx.suspend?.()?.catch?.(()=>{});}
  const undo=()=>{worker?.terminate();ctx?.close?.()?.catch?.(()=>{});worker=ctx=N=null;asked=0;held.length=0;buffers.clear();};
  /** What the first gesture would have to wait for, a step at a time: the context (a tenth of a second on some machines), its loops (by the
   *  worker), the graph. True when nothing is left. */
  function prepare() {
    if (given || N || !Context()) return true;
    try {
      if (!ctx) open();
      else if (!asked) {
        asked=performance.now();
        try {hire();worker.postMessage({rate:ctx.sampleRate,loops:Object.keys(LOOPS)});} catch {worker=null;given=true;}
      }
      else if (Object.keys(LOOPS).every(k=>buffers.has(k))) build();
      else if (performance.now()-asked>20000) given=true; // the first gesture makes them itself
    } catch {undo();given=true;}
    return given || Boolean(N);
  }
  function unlock() {
    if (!Context()) return;
    const first=!awake;
    awake=true;
    try {
      if (!ctx) open();
      if (!N) build();
      if (first) {for (const s of held.splice(0)) begin(s);render();}
      // (Asked for also while the suspending may still be under way: the state says 'running' until it is.)
      if (first || ctx.state==='suspended') ctx.resume().catch(()=>{});
    } catch {undo();awake=false;}
  }
  /** Play a one-shot; with x,y,z it is placed in the world. */
  function play(kind,{gain=1,rate=1,x=null,y=0,z=0,later=0,variant=Math.random()*3|0,most=26,dull=0,attack=1,returns=1,shoe=null,material=kind,layer=layers[material]}={}) {
    if (!awake || !ctx || ctx.state!=='running' || muted || paused || voices.size>most || !(kind in GAIN)) return;
    const key=kind+variant,recorded=shoe || kind==='door' && N.exterior.mix?.door;
    if (!recorded && worker && !buffers.has(key)) return; // still being rendered
    const s=ctx.createBufferSource();
    s.buffer=recorded || buffer(key,()=>oneShot(kind,ctx.sampleRate,variant));
    s.playbackRate.value=rate*(.96+Math.random()*.08);
    const g=ctx.createGain();
    let v=GAIN[kind]*gain,tail=g;
    if (x!==null) {
      const dx=x-listener.x,dy=y-listener.y,dz=z-listener.z,d=Math.hypot(dx,dy,dz),reach=REACH[kind] ?? 60;
      if (!(d<=reach)) return; // nor what is at no place at all
      v*=Math.pow(1-d/reach,1.5)/(1+d*(FALL[kind] ?? .035));later+=travel(d);
      const pan=ctx.createStereoPanner(),lp=filter('lowpass',Math.min(dull || 20000,AIR[kind]?240+14800*Math.exp(-d/AIR[kind]):lerp(15000,700,clamp(d/reach*1.2,0,1))),.5);
      // Right of facing (fx,fz) is (-fz,fx).
      pan.pan.value=panOf(listener,dx,dz,d);
      g.connect(lp).connect(pan);tail=pan;
    }
    const take=layer && gain>=.35 && voices.size<most && N.exterior.clips?.peek(layer[0]);
    const at=later?ctx.currentTime+later:0;
    function start(node,weight) {
      if (weight===1) node.connect(g);
      else {
        const trim=ctx.createGain();
        trim.gain.value=weight;
        node.connect(trim).connect(g);
      }
      voices.add(node);
      node.onended=()=>{voices.delete(node);if (!--playing) tail.disconnect();};
      if (shoe) node.start(at,(shoe.duration-6*stepPeriod)/2+variant*stepPeriod,stepPeriod);
      else node.start(at);
    }
    let playing=take?2:1;
    g.gain.value=v;
    if (attack<1) {
      g.gain.setValueAtTime(v*attack,at || ctx.currentTime);
      g.gain.linearRampToValueAtTime(v*lerp(.53,1,attack),(at || ctx.currentTime)+.08);
    }
    // Near the source the roll recedes behind the falling fragments.
    // At range the scattered low returns are most of what reaches us.
    if (returns<1) g.gain.setTargetAtTime(v*returns,at+1.1,1.05);
    tail.connect(x!==null?N.exterior.bus:N.around);
    const send=N.exterior.mix?.send;
    if (send && (x!==null || /^(hard|grass|gravel|land|step_)/.test(kind))) tail.connect(send);
    if (take) {
      const grain=ctx.createBufferSource();
      grain.buffer=take;grain.playbackRate.value=s.playbackRate.value;
      start(grain,layer[1]);
    }
    start(s,take?Math.sqrt(1-layer[1]**2):1);
  }
  /**
   * A blast as it is heard from here: the crack near by, the thump, the roll that goes on far off, its echoes off the walls of a
   * town, and what falls down after it. size 1: a rocket. Too near, the ears close for a moment.
   */
  function blast(x,y,z,{size=1,rate=1,falling=1}={}) {
    if (!awake || !ctx || !N) return;
    // A car that goes up is told of twice, by its tank and by its body: one blast.
    const now=ctx.currentTime;
    if (now-heard.t<.12 && Math.hypot(heard.x-x,heard.z-z)<4) return;
    heard={t:now,x,z};
    const d=Math.hypot(x-listener.x,y-listener.y,z-listener.z),at={x,y,z,most:44},go=travel(d);
    // Larger charges move more air and leave a slower tail.
    rate*=clamp(1/Math.sqrt(size),.9,1.15);
    // A close double transient can outrun the compressor attack. Leave
    // headroom for the crack without ducking the later debris and roll.
    const attack=lerp(.18,.85,smoothstep(0,39,d));
    // Pair independent field takes in a different order each time. If
    // the alternate has not arrived yet, use the first take or synthesis.
    const bank=N.exterior.clips;
    blastTake=(blastTake+1+Math.floor(Math.random()*3))%4;
    const shock=blastTake&1 && bank?.peek('shock2')?'shock2':'shock';
    const echo=blastTake&2 && bank?.peek('echo2')?'echo2':'echo';
    const far=smoothstep(65,360,d);
    play('crack',{...at,gain:Math.min(1.3,size)*(1+.65*clamp((60-d)/50,0,1))*attack,rate:rate*1.02});
    play('boom',{...at,gain:size*1.1,attack,rate,later:.023,layer:[shock,.59]});
    play('roll',{...at,gain:size*(.54+.58*far),returns:smoothstep(12,255,d),rate:rate*(.91+Math.random()*.14),later:.085,layer:[echo,.71-.24*far]});
    // Walls send it back: more of them the closer the town is built, later the further off they stand.
    for (let k=0,n=voices.size>26?1:Math.round(1+town*4+Math.random());k<n;k++) {
      const a=Math.random()*6.283,off=(22+k*34+Math.random()*30)*(1.5-.7*town);
      play(k%2?'boom':'crack',{x:x+Math.cos(a)*off,y,z:z+Math.sin(a)*off,gain:size*(.5+.3*town)*Math.pow(.66,k),rate:rate*(.8+Math.random()*.12),later:off/343*1.2+.03,dull:1500-k*220,most:36,layer:null});
    }
    if (d<100 && falling) {
      play('patter',{...at,gain:falling*Math.min(1.4,size),later:.9+Math.random()*.4,rate:.85+Math.random()*.3});
      for (let k=0;k<4;k++) {const a=Math.random()*6.283,o=3+Math.random()*9;play(Math.random()<.6?'stone':'thud',{x:x+Math.cos(a)*o,y,z:z+Math.sin(a)*o,gain:.5+Math.random()*.7,later:1.1+Math.random()*2.6,rate:.7+Math.random()*.4});}
    }
    const near=clamp((26-d)/20,0,1)*Math.min(1.2,size);
    if (near>.05 && !under && !paused && !muted) {
      const g=N.exterior.ambience.gain,t=now+go;
      if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
      else g.cancelScheduledValues?.(t);
      g.setTargetAtTime(1-.88*Math.min(1,near),t,.018);
      g.setTargetAtTime(1,t+.38,.54);
    }
  }
  /** Lightning struck at {x,z}, `far` metres off: the ear has it when it has come that way. */
  function thunder({x,z,far}) {
    play('thunder',{x,y:listener.y+200,z,gain:1+.5*smoothstep(1800,600,far),rate:lerp(1.02,.8,smoothstep(900,5000,far)),attack:lerp(1,.2,smoothstep(800,3500,far)),most:44,layer:null});
  }
  function footstep(w) {
    if (!w.grounded || w.swimming || !N || muted || paused || !level || !shares.around || globalThis.document?.hidden) return;
    const kind=footstepKind(w),variant=nextStep(steps[kind] ??= {last:-1});
    const shoe=N.exterior.clips?.get('sole-'+kind);
    const weight=kind==='grass'?.55:kind==='water'?.83:1;
    const gain=weight*clamp(.44+w.speed*.105,.42,1.02)*(.87+.26*Math.random());
    play(kind,{shoe,variant,gain:gain*(shoe?.74:.48),rate:w.steps%2?.976:1.024,later:Math.random()*.026});
  }
  /** state: see index.js soundState(). */
  function update(dt,st) {
    if (!awake || !ctx || !N) return;
    Object.assign(listener,st.listener);town=clamp(st.town ?? .4,0,1);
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
      // A paired exterior/cabin idle measured about 15 dBA apart. The
      // cabin filter already takes out about 3 dB. Release under load.
      const coast=(1-smoothstep(.13,.42,revs))*(1-load);
      const idle=world?(1+1.1*coast)*(st.inCar?1-.77*coast:1):1;
      N.cylinders.forEach(([shut,open],i)=>{
        const w=shares8[i];
        if (w>0) {const k=clamp(fire/FIRES[i],.25,3);set(shut.s.playbackRate,k,.03);set(open.s.playbackRate,k,.03);}
        set(shut.g.gain,run*loud*idle*inside*w*off*(.17+.1*revs),.04);set(open.g.gain,run*loud*inside*w*on*(.2+.2*revs),.04);
      });
      set(N.pops.s.playbackRate,clamp(fire/FIRES[2],.5,1.6),.05);
      set(N.pops.g.gain,st.voice===undefined || st.voice==='eight'?run*inside*off*smoothstep(.34,.62,revs)*(1-smoothstep(.25,1.3,letGo))*.3:0,.04);
    }
    set(N.tone.frequency,(520+revs*1700+load*(1300+revs*1900))*(st.inCar?.4:1)*bright);
    set(N.intakeSrc.g.gain,run*load*revs*.28);set(N.intakeF.frequency,260+revs*900);
    set(N.whistle.g.gain,run*load*smoothstep(.3,.9,revs)*.35);set(N.whistleF.frequency,1500+revs*3600);
    const visible=!muted && !paused && !globalThis.document?.hidden && level>0;
    const clips=N.exterior.clips;
    tyreMix(st,tyres);
    if (clips && world && visible && shares.around &&
        clips.moving(tyres,tyres.takeName,N.around,(tyres.roll+tyres.grit)*.84*inside,.7+.48*clamp(speed/22,0,1),set)) {
      tyres.roll*=.74;tyres.grit*=.45;
    }
    set(N.roll.g.gain,tyres.roll);set(N.tyreF.frequency,tyres.hz);
    set(N.grit.g.gain,tyres.grit);set(N.gritF.frequency,tyres.cut);
    set(N.squeal.g.gain,tyres.squeal,.05);
    set(N.sq1.frequency,820+st.slide*160+Math.sin(st.time*23)*30);set(N.sq2.frequency,1580+st.slide*240+Math.sin(st.time*17)*50);
    // The weather's own wind: none in a car but the gusts against it.
    const gale=clamp(((st.wind ?? 1)-1.2)/1.5,0,1)*(.75+.25*Math.sin(st.time*.53)+.14*Math.sin(st.time*1.27+2));
    const windy=gale*(st.inCar?.09:.3)*(1-.5*(st.shelter ?? 0))+(drive?smoothstep(10,60,speed)*.5*(st.inCar?.6:1):st.mode==='fly'?smoothstep(5,50,speed)*.42:smoothstep(3,30,Math.abs(st.vy))*.3);
    set(N.wind.g.gain,windy);set(N.windF.frequency,420+speed*26);
    set(N.nitro.g.gain,st.boosting && drive?.5:0,st.boosting?.03:.15);
    const spin=st.rotor ?? 1,thrust=clamp(st.effort,0,1);
    const rotor=st.mode==='fly'?spin*(.1+.05*thrust):st.droneDistance<30 && st.droneOn?spin*.05*(1-st.droneDistance/30):0;
    const pitchRotor=.86+.3*thrust+speed*.0035;
    let quad=false;
    if (world && visible && shares.engine && (rotor || N.rotor.take)) {
      if (!clips) N.exterior.prepare();
      quad=clips?.moving(N.rotor,'quad',N.motor,rotor*1.03,pitchRotor*(.65+.35*spin),set);
    }
    set(N.rotor.g.gain,rotor*(quad?.52:1),.15);
    set(N.rotor.s.playbackRate,pitchRotor,.1);
    set(N.horn.g.gain,st.horn && drive?.24:0,.012);
    const calm=1-smoothstep(4,20,drive?speed:0)*.8,high=st.mode==='fly'?smoothstep(10,80,st.altitude):0;
    const audible=visible && shares.around>0,still=st.wind<1?.35+.65*st.wind:1; // fog: hardly a breath
    const rain=audible?N.exterior.update(dt,listener,st):0,field=N.exterior.mix;
    set(N.breeze.g.gain,(field?.breeze ?? 1)*still*(.1+.05*Math.sin(st.time*.23)+.04*Math.sin(st.time*.61)+high*.1)*calm,.5);
    set(N.town.g.gain,(field?.town ?? 1)*(.22+.3*st.town)*calm,.8);
    birdAt-=dt;
    if (birdAt<0) {
      birdAt=1.4+Math.random()*5;
      if (audible && field?.chirps!==false && st.green>.25 && high<.6 && calm>.5 && rain<.35) {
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
    prepare,unlock,play,blast,thunder,footstep,update,
    /** Where the ear is, for a mode without update(). */
    listen(ear) {
      Object.assign(listener,ear);
      if (awake && !muted && !paused && level*shares.around && !globalThis.document?.hidden) {
        N?.exterior.prepare();N?.exterior.clips?.warm();
      }
    },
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
    get running() {return awake && ctx?.state==='running';},
    dispose() {globalThis.document?.removeEventListener('visibilitychange',apply);N?.exterior.dispose();worker?.terminate();ctx?.close().catch(()=>{});ctx=null;N=null;given=true;awake=false;},
  };
}
