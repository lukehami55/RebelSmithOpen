import {panOf} from './contact.js';

// One low-priority transfer at a time, only on demand from a playing frame.
// Some browsers advertise Opus but can't decode it in an Ogg container.
export function recordings(ctx,base='./assets/game/field/') {
  const clips=new Map(),failed=new Set(),controller=new AbortController();
  let pending=false,opus=true;
  async function load(name) {
    pending=true;
    try {
      for (const suffix of opus?['ogg','mp3']:['mp3']) {
        try {
          const r=await fetch(base+name+'.'+suffix,{signal:controller.signal,priority:'low'});
          if (!r.ok) continue;
          const b=await ctx.decodeAudioData(await r.arrayBuffer());
          if (!controller.signal.aborted) clips.set(name,b);
          return;
        } catch {
          if (controller.signal.aborted) return;
          if (suffix==='ogg') opus=false;
        }
      }
      failed.add(name);
    } finally {pending=false;}
  }
  function get(name) {
    if (!name) return;
    if (!pending && !clips.has(name) && !failed.has(name) && !controller.signal.aborted) load(name);
    return clips.get(name);
  }
  // The first hit cannot wait for a network round trip. Warm the short
  // effects in spare transfer slots, after the first audible frame.
  const effects=['shock','echo','shower','structure','pane','splinter','metal','shock2','echo2'];
  let next=0;
  function warm() {
    if (pending || next===effects.length) return;
    get(effects[next++]);
  }
  // A single live take per moving source. End the old one with a short
  // ramp when a tyre leaves the pavement, or the motor stops.
  function moving(slot,name,dest,gain,rate,set) {
    const v=slot.take,now=ctx.currentTime;
    if (v && (name!==v.name || gain<.001)) {
      set(v.g.gain,0,.023);v.s.stop(now+.14);
      slot.take=null;slot.nextTake=now+.14;
    }
    if (!name || gain<.001 || now<slot.nextTake) return false;
    if (!slot.take) {
      const buffer=get(name);
      if (!buffer) return false;
      const s=ctx.createBufferSource(),g=ctx.createGain(),period=periods[name];
      s.buffer=buffer;s.loop=true;s.playbackRate.value=rate;
      s.loopStart=(buffer.duration-period)/2;s.loopEnd=s.loopStart+period;
      g.gain.value=0;s.connect(g).connect(dest);
      s.onended=()=>{s.disconnect();g.disconnect();};
      s.start(now,s.loopStart+Math.random()*period);
      slot.take={name,s,g};
    }
    set(slot.take.g.gain,gain,.06);
    set(slot.take.s.playbackRate,rate,.055);
    return true;
  }
  return {get,warm,moving,peek:name=>clips.get(name),dispose() {controller.abort();clips.clear();}};
}

// Each bed has half a second of matching audio on both sides of the join.
// Keep the period exact even if the decoder leaves padding at either end.
const periods={dawn:36,cicadas:27,crickets:19.2,leaves:36,bare:37,traffic:39,roof:29,
  asphalt:4.08,joints:4.25,gravel:4.76,spray:1.7,quad:4.59};

export function soundField(ctx,bus,set) {
  const beds=[],calls=[];
  function strip(pool) {
    const gain=ctx.createGain(),pan=ctx.createStereoPanner();
    gain.gain.value=0;
    gain.connect(pan).connect(bus);
    const v={gain,pan};
    pool.push(v);
    return v;
  }
  function source(v,buffer,rate) {
    const s=ctx.createBufferSource();
    s.buffer=buffer;s.playbackRate.value=rate;
    s.connect(v.gain);
    v.s=s;
    return s;
  }
  function bed(name,buffer,volume,bearing,cutoff=0) {
    if (!buffer || volume<.001) return false;
    let v=beds.find(b=>b.name===name);
    if (!v) {
      v=beds.find(b=>!b.s);
      if (!v && beds.length>=5) return false;
      v ??=strip(beds);
      if (cutoff && !v.filter) {
        v.filter=ctx.createBiquadFilter();
        v.filter.type='lowpass';v.filter.Q.value=.55;
        v.gain.disconnect();v.gain.connect(v.filter).connect(v.pan);
      }
      const s=source(v,buffer,.98+Math.random()*.04);
      const period=periods[name];
      s.loop=true;s.loopStart=(buffer.duration-period)/2;s.loopEnd=s.loopStart+period;
      s.start(0,s.loopStart+Math.random()*period);
      v.name=name;
    }
    if (v.filter) set(v.filter.frequency,cutoff || 19000,.25);
    v.used=true;v.stop=0;
    set(v.gain.gain,volume,.55);
    set(v.pan.pan,bearing,.24);
    return true;
  }
  function call(buffer,point,volume,d,reach=68) {
    let v=calls.find(c=>!c.s);
    if (!v && calls.length>=2) return;
    v ??=strip(calls);
    const s=source(v,buffer,.97+Math.random()*.06);
    v.reach=reach;
    v.x=point.x;v.y=point.y;v.z=point.z;v.volume=volume;
    s.onended=()=>{s.disconnect();v.s=null;};
    s.start(ctx.currentTime+d/343);
    return true;
  }
  function update(eye,level) {
    for (const v of beds) {
      if (v.s && !v.used) {
        if (!v.stop) {set(v.gain.gain,0,.32);v.stop=ctx.currentTime+2.5;}
        if (ctx.currentTime>=v.stop) {v.s.stop();v.s.disconnect();v.s=null;v.name=null;}
      }
      v.used=false;
    }
    for (const v of calls) if (v.s) {
      const x=v.x-eye.x,z=v.z-eye.z,d=Math.hypot(x,v.y-eye.y,z);
      set(v.gain.gain,v.volume*level*Math.max(0,1-d/v.reach)**2,.1);
      set(v.pan.pan,panOf(eye,x,z,d),.06);
    }
  }
  return {bed,call,update};
}
