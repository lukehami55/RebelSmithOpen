// Getting in and out: to the door, door open, in, door shut, engine. Short, and never blocks for long.
import {clamp,damp} from './core/math.js';

export function createTransit({garage,walker,character,rig,audio,events}) {
  let now=null;
  const spot={x:0,y:0,z:0},closing=[];
  const at=v=>({x:v.state.x,y:v.state.y,z:v.state.z});
  return {
    get busy() {return now!==null;},
    stop() {now=null;for (const c of closing) c.v.door=0;closing.length=0;},
    /** hooks: seated() when the body is in, look() when the camera may follow. */
    enter(v,hooks) {
      now={v,hooks,t:0,x:walker.state.x,z:walker.state.z,opened:false,in:false,looked:false,shut:false};
    },
    /** The driver stepped out of v. */
    leave(v,{fast=false}={}) {
      if (fast || !v.entry && !v.hero) return;
      v.door=1.12;
      audio.play('door_open',at(v));
      closing.push({v,t:0});
    },
    update(dt) {
      for (let i=closing.length-1;i>=0;i--) {
        const c=closing[i];
        c.t+=dt;
        if (c.t>.75) {c.v.door=0;audio.play('door',at(c.v));closing.splice(i,1);}
      }
      if (!now) return;
      const n=now,w=walker.state,v=n.v;
      n.t+=dt;
      garage.doorSpot(v,spot);
      if (!n.in) { // walk the last step and face the seat
        const far=Math.hypot(spot.x-w.x,spot.z-w.z),k=far>3?1:1-Math.exp(-9*dt);
        w.x+=(spot.x-w.x)*k;w.z+=(spot.z-w.z)*k;
        if (far<3) w.y=damp(w.y,Math.max(w.y-.4,spot.y),8,dt);
        w.vx=w.vz=0;
        character.facing=character.facing+clamp(Math.atan2(Math.sin(v.heading()-character.facing),Math.cos(v.heading()-character.facing)),-6*dt,6*dt);
      }
      if (!n.opened && n.t>.12) {n.opened=true;v.door=1.12;audio.play('door_open',at(v));}
      if (!n.looked && n.t>.42) {n.looked=true;n.hooks.look();}
      if (!n.in && n.t>.58) {n.in=true;n.hooks.seated();events.emit('boarded',{vehicle:v});}
      if (!n.shut && n.t>.82) {n.shut=true;v.door=0;audio.play('door',at(v));}
      if (n.t>1.0) {if (!v.wrecked) audio.play('ignition',{gain:.8,rate:v.spec.voice==='diesel'?.7:v.spec.voice==='four'?1.15:1});now=null;}
    },
  };
}
