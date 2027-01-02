// The recordings of a getaway (public/assets/game/getaway): running feet, the alarm, the pickup's door and start, the motorcycles. Each stands at a
// place in the world: how loud it is, from which side and at what pitch follows from where the ear is, for as long as it sounds. A file that is
// missing is not heard, and nothing waits for it. Without a context (before the first touch of the page) nothing happens at all.
import {clamp} from '../../game/core/math.js';

export const TAKES={grass:3,pave:3,road:3,spill:3,fall:3,roll:3,crash:2,alarm:0,door:0,door_open:0,ignition:0,tourer:0,yelp:0,skate:0};
export const FILES=Object.entries(TAKES).flatMap(([name,n])=>n?Array.from({length:n},(_,k)=>name+k):[name]);
const SOUND=343;
/** What is left of a sound at a distance. */
export const falloff=metres=>1/(1+.035*metres);

/** fetching(url) gives an ArrayBuffer; random: for the choice of the take and its pitch. */
export function createRecordings({base='assets/game/getaway/',fetching=get,random=Math.random}={}) {
  const raw=new Map(),clips=new Map(),live=new Set(),last={};
  let asked=null,open=FILES.length,ear=null,started=0;
  /** Ask for the files, once. Settles in any case. */
  function load() {
    return asked ??= Promise.all(FILES.map(name=>fetching(base+name+'.ogg').then(data=>{raw.set(name,data);},()=>{open--;})));
  }
  /** Make what has come ready to be heard; to be called now and then while the place loads. */
  function decode(ctx) {
    for (const [name,data] of raw) {
      raw.delete(name);
      // (The callback form as well as the promise: older engines know only the first.)
      new Promise((done,fail)=>{ctx.decodeAudioData(data,done,fail)?.then?.(done,fail);}).then(clip=>{clips.set(name,clip);},()=>{}).finally(()=>{open--;});
    }
  }
  /** One of a sound's takes, never the same twice running. */
  function take(name) {
    const n=TAKES[name];
    if (!n) return name;
    let k=Math.floor(random()*n);
    if (k===last[name]) k=(k+1)%n;
    last[name]=k;
    return name+k;
  }
  function place(voice,ctx,first) {
    const {x,y,z}=voice.at,dx=x-ear.x,dy=y-ear.y,dz=z-ear.z,d=Math.hypot(dx,dy,dz),t=ctx.currentTime;
    // Pitch by how fast it comes or goes, heard, not stepped: the ear itself moves with the truck.
    const away=voice.d===undefined || !ear.dt?0:clamp((d-voice.d)/ear.dt,-60,60);
    voice.d=d;voice.away+=(away-voice.away)*(first?1:.16);
    voice.level=voice.gain*falloff(d);voice.pitch=voice.rate*SOUND/(SOUND+voice.away);voice.pan=d<.5?0:clamp((dz*ear.fx-dx*ear.fz)/Math.max(2,d),-.85,.85);
    if (first) {voice.volume.gain.setValueAtTime(voice.ease?0:voice.level,t);voice.source.playbackRate.setValueAtTime(voice.pitch,t);voice.side.pan.setValueAtTime(voice.pan,t);}
    if (!first || voice.ease) {
      voice.volume.gain.setTargetAtTime(voice.level,t,voice.ease || .06);voice.source.playbackRate.setTargetAtTime(voice.pitch,t,.06);voice.side.pan.setTargetAtTime(voice.pan,t,.05);
    }
  }
  /** Start a sound at a place; `at` is read as long as it sounds. {gain, rate, loop, ease: seconds to come in}. */
  function start(bus,name,at,{gain=1,rate=1,loop=false,ease=0,far=260}={}) {
    const file=take(name),clip=clips.get(file);
    if (!clip || !bus || !ear || Math.hypot(at.x-ear.x,at.z-ear.z)>far) return null;
    const ctx=bus.context,source=ctx.createBufferSource(),volume=ctx.createGain(),side=ctx.createStereoPanner();
    const voice={name,file,at,gain,rate,loop,ease,source,volume,side,away:0,n:++started};
    source.buffer=clip;source.loop=loop;
    source.connect(volume).connect(side).connect(bus);
    place(voice,ctx,true);
    source.onended=()=>{live.delete(voice);side.disconnect();};
    source.start(ctx.currentTime+(loop || voice.d<10?0:voice.d/SOUND));
    voice.since=ctx.currentTime;
    live.add(voice);
    return voice;
  }
  /** Let one die away within `time` seconds. */
  function stop(voice,time=.08) {
    if (!voice || voice.ending) return;
    voice.ending=true;live.delete(voice);
    const t=voice.source.context.currentTime;
    voice.volume.gain.cancelScheduledValues(t);voice.volume.gain.setTargetAtTime(0,t,time/3);
    try {voice.source.stop(t+time*1.6);} catch {}
  }
  return {
    load,decode,start,stop,live,
    /** Nothing more to wait for. */
    get settled() {return open<=0;},
    has:name=>clips.has(TAKES[name]?name+0:name),
    seconds:name=>clips.get(name)?.duration ?? 0,
    /** Every picture: where the ear is, {x,y,z,fx,fz}, and the step. */
    update(listener,dt) {
      ear={...listener,dt};
      for (const voice of live) place(voice,voice.source.context,false);
    },
    /** All of it, at once: a pause, another look, the way out. */
    silence(time=.05) {for (const voice of [...live]) stop(voice,time);ear=null;},
  };
}
const get=url=>fetch(new URL(url,document.baseURI),{signal:AbortSignal.timeout?.(12000)}).then(r=>{if (!r.ok) throw new Error(r.status);return r.arrayBuffer();});
