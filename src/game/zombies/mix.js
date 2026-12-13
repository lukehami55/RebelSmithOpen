import {CUES} from './cues.js';

// Only request the sound reel when Zombies has been selected. Decoding
// stays off the main thread. Each session owns its graph and voice budget.
let loading;
export function warmReel() {
  return loading ??= fetch(new URL('./last-light.mp3',import.meta.url))
    .then(r=>{if(!r.ok) throw new Error(r.statusText);return r.arrayBuffer();})
    .catch(()=>{loading=null;return null;});
}

export function createMix(audio,synthesize) {
  const voices=new Map(),backup=new Map();
  let reel=null,decoding=false,closed=false,score=null;
  const active=()=>!closed && audio.running && audio.bus && !audio.muted;
  function warm() {
    if(!audio.bus || decoding || closed) return;
    decoding=true;
    const ctx=audio.bus.context;
    warmReel().then(raw=>raw && !closed?ctx.decodeAudioData(raw.slice(0)):null)
      .then(data=>{if(!closed) reel=data;}).catch(()=>{ /* Synth fallback. */ });
  }
  warm();
  function remove(source) {
    const v=voices.get(source);
    if(!v) return;
    source.onended=null;source.stop();source.disconnect();v.level.disconnect();v.stereo.disconnect();
    voices.delete(source);
  }
  function play(kind,gain,pan=0,rate=1,priority=1) {
    if(!active()) return false;
    const bus=audio.bus,ctx=bus.context;
    const span=reel && CUES[kind];
    let buffer=reel;
    if(!span) {
      const alt=({intro:'clear',howl:'groan',brute:'snarl',escape:'station',lost:'alarm',
        relay:'bonus',depot:'bonus',evac:'alarm',pickup:'bonus',buy:'bonus',down:'impact',
        revive:'station',dusk:'strings',pursuit:'strings'})[kind] || kind;
      if(!backup.has(alt)) {
        const data=synthesize(alt,ctx.sampleRate);
        if(!data.length) return false;
        const b=ctx.createBuffer(1,data.length,ctx.sampleRate);
        b.copyToChannel(data,0);backup.set(alt,b);
      }
      buffer=backup.get(alt);
    }
    if(voices.size>=20) {
      const replace=[...voices].find(([,v])=>v.priority<priority);
      if(!replace) return true;
      remove(replace[0]);
    }
    const source=ctx.createBufferSource(),level=ctx.createGain(),stereo=ctx.createStereoPanner();
    source.buffer=buffer;source.playbackRate.value=rate;
    level.gain.value=gain;stereo.pan.value=Math.max(-1,Math.min(1,pan));
    const music=['dusk','pursuit','drum'].includes(kind);
    if(!score){score=ctx.createGain();score.connect(bus);}
    source.connect(level).connect(stereo).connect(music?score:bus);
    if(priority>=3) {
      const g=score.gain,now=ctx.currentTime;
      g.cancelScheduledValues(now);g.setTargetAtTime(.21,now,.03);
      g.setTargetAtTime(1,now+Math.min(2,span?.[1] || .7),.38);
    }
    voices.set(source,{level,stereo,priority});
    source.onended=()=>remove(source);
    if(span) source.start(0,span[0],span[1]);else source.start();
    return true;
  }
  function stop() {
    for(const source of voices.keys()) remove(source);
    score?.disconnect();score=null;
  }
  return {warm,play,stop,get reel(){return reel;},dispose(){
    closed=true;stop();backup.clear();reel=null;
  }};
}
