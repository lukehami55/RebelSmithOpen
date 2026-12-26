import {noiseSource} from './synth.js';
import {passingTraffic} from './contact.js';
import {createPlaces} from './places.js';

// Six uneven exhaust pulses per cycle. Integer cycles and harmonics keep
// the sample periodic, including the slow variation between revolutions.
export function dieselLoop(rate) {
  const data=new Float32Array(rate),bank=[1,.92,.88,.97,.91,.95],tau=Math.PI*2;
  for (let i=0;i<rate;i++) {
    const phase=i/rate*72,t=phase%1,a=bank[Math.floor(phase)%6];
    const pulse=Math.exp(-5.8*t)*Math.sin(tau*t*1.32);
    const knock=Math.exp(-13*t)*Math.sin(tau*t*7)*Math.sin(tau*t*2);
    const load=.94+.06*Math.sin(tau*i/rate*3);
    data[i]=load*(.31*Math.sin(phase*tau)+.16*Math.sin(phase*tau*2)+a*(.9*pulse+.29*knock));
  }
  const mean=data.reduce((s,x)=>s+x,0)/rate;
  for (let i=0;i<rate;i++) data[i]-=mean;
  return data;
}

// Short irregular impacts above the continuous rain wash. The quiet ends
// of the buffer meet at zero, and no per-drop nodes or timers are needed.
export function patter(rate) {
  const data=new Float32Array(Math.round(rate*3.7)),random=noiseSource(518);
  const n=Math.round(rate*.012);
  for (let i=0;i<440;i++) {
    const start=Math.floor((data.length-n)*(.5+.5*random())),gain=.24+.19*random();
    let low=0;
    for (let j=0;j<n;j++) {
      const decay=1-j/n;
      low+=.52*(random()-low);
      data[start+j]+=low*gain*decay*decay*decay;
    }
  }
  return data;
}

// Only outdoor sounds pass through the windows. The game bus still handles
// pausing, underwater filtering and master volume for every layer.
export function createExterior({ctx,game,loop,filter,set,buffer,buffers,world,hour}) {
  const tone=filter('lowpass',18000),bus=ctx.createGain(),noise=buffers.get('pink');
  bus.connect(tone).connect(game);
  // Keep pressure, debris and other direct events on the unattenuated path.
  const ambience=ctx.createGain();
  ambience.connect(bus);
  const places=createPlaces(world,hour),traffic={},cars=[],layers={};
  let field,clips,loading=false,closed=false;
  function prepare() {
    if (loading || !ctx.decodeAudioData || ctx.state!=='running') return;
    loading=true;
    import('./recordings.js').then(({recordings})=>{
      if (closed) return;
      clips=recordings(ctx);
      if (world) return import('./field.js').then(({createField})=>{
        if (!closed) field=createField({ctx,bus:ambience,world,hour,set,clips});
      });
    }).catch(()=>{}); // All continuous and impact sounds have synthesis.
  }
  const drops=()=>patter(ctx.sampleRate);
  const pan=()=>{
    const p=ctx.createStereoPanner?.() ?? ctx.createGain();
    p.connect(ambience);
    return p;
  };
  function layer(key,gain,bearing,hz,q,source=noise,rate=1) {
    let v=layers[key];
    if (!v && gain>0) {
      const p=pan(),f=filter('bandpass',hz,q);
      f.connect(p);
      v=layers[key]={...loop(source,f),p};
      v.s.playbackRate.value=rate;
    }
    if (!v || !gain && !v.active) return;
    v.active=gain>0;
    set(v.g.gain,gain,.09);
    if (v.active && v.p.pan) set(v.p.pan,bearing,.07);
  }
  function vehicle(v,i) {
    let c=cars[i];
    if (!c && v.car) {
      const p=pan(),f=filter('bandpass',v.hz,.6);
      f.connect(p);
      c=cars[i]={p,f,motor:loop(buffers.get('on'),p),road:loop(noise,f)};
    }
    if (!c || !v.car && !c.active) return;
    if (!c.reflected && field?.mix.send) {c.p.connect(field.mix.send);c.reflected=true;}
    c.active=!!v.car;
    // A dry 12 m/s pass at 7 m rises about 13 dBA above the background
    // (250 ms windows). Cap very close passes before the shared limiter.
    const trim=v.takeName==='spray'?10.5:v.takeName==='gravel'?9.5:v.takeName==='joints'?15:12.5;
    const tread=clips?.moving(c,v.takeName,c.p,Math.min(1.55,v.tyre*trim),v.treadRate,set);
    set(c.motor.g.gain,v.engine*2.7);set(c.road.g.gain,v.tyre*(tread?.8:2.9));
    if (v.diesel && !c.diesel) {
      c.diesel=loop(buffer('traffic-diesel',()=>dieselLoop(ctx.sampleRate)),c.p);
      const air=filter('bandpass',3700,.55);
      air.connect(c.p);c.air=loop(noise,air);
    }
    if (c.diesel) {
      set(c.diesel.g.gain,v.diesel);
      set(c.air.g.gain,v.air,.026);
      if (v.diesel) set(c.diesel.s.playbackRate,v.pitch,.075);
    }
    if (v.trailer && !c.axle) {
      const p=pan(),f=filter('bandpass',940,.65);
      f.connect(p);c.axle={...loop(noise,f),p};
    }
    if (c.axle) {
      set(c.axle.g.gain,v.trailer);
      if (v.trailer && c.axle.p.pan) set(c.axle.p.pan,v.trailerPan,.05);
    }
    if (!c.active) return;
    set(c.motor.s.playbackRate,v.pitch,.045);set(c.f.frequency,v.hz);
    if (c.p.pan) set(c.p.pan,v.pan,.045);
  }
  function update(dt,eye,st) {
    const m=places(dt,eye,st),{rail,motor,shop,water,rain}=m,t=st.time;
    if (dt>0) prepare();
    field?.update(dt,eye,st,m);
    clips?.warm();
    set(tone.frequency,m.cutoff,.1);set(bus.gain,m.gain,.1);
    passingTraffic(st.traffic,eye,traffic,dt,world,st.wet);
    layer('wash',traffic.gain*.45,traffic.pan,780,.55);
    traffic.voices.forEach(vehicle);
    // Narrow steel resonance in pairs, a slow wash at the bank and the
    // steady ventilation fan at a trading shop. Reuse the mixer buffers.
    const phase=((st.trains?.trip?.head ?? 0)%14.2)/10;
    const joints=Math.exp(-phase*12)+(phase>.23?Math.exp((.23-phase)*12):0);
    layer('diesel',motor.level*.2,motor.pan,115,.6,buffers.get('on'),.67);
    layer('rail',rail.level*(.13+.68*joints),rail.pan,1420,7);
    layer('water',water.level*(.19+.07*Math.sin(t*2.6)+.045*Math.sin(t*4.1)),water.pan,910,.45);
    layer('fan',shop.level*.135,shop.pan,185,.75,buffers.get('rotor'),.72);
    const outside=field?.mix.roof?rain*.34:rain;
    layer('rain',outside*.29,0,3100,.55);
    if (rain || layers.drops) layer('drops',outside*.53,0,1450,.65,buffer('drops',drops));
    return rain;
  }
  return {bus,ambience,update,prepare,get clips() {return clips;},get mix() {return field?.mix;},
    dispose() {closed=true;clips?.dispose();}};
}
