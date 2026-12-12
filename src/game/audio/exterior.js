import {noiseSource} from './synth.js';
import {passingTraffic} from './contact.js';
import {createPlaces} from './places.js';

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
  const places=createPlaces(world,hour),traffic={},cars=[],layers={};
  const drops=()=>patter(ctx.sampleRate);
  const pan=()=>{
    const p=ctx.createStereoPanner?.() ?? ctx.createGain();
    p.connect(bus);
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
    c.active=!!v.car;
    set(c.motor.g.gain,v.engine);set(c.road.g.gain,v.tyre);
    if (!c.active) return;
    set(c.motor.s.playbackRate,v.pitch,.045);set(c.f.frequency,v.hz);
    if (c.p.pan) set(c.p.pan,v.pan,.045);
  }
  function update(dt,eye,st) {
    const m=places(dt,eye,st),{rail,motor,shop,water,rain}=m,t=st.time;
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
    layer('rain',rain*.29,0,3100,.55);
    if (rain || layers.drops) layer('drops',rain*.53,0,1450,.65,buffer('drops',drops));
    return rain;
  }
  return {bus,update};
}
