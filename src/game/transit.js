// Getting in and out: to the door, door open, in, door shut, engine. Short, and never blocks for long.
export function createTransit({garage,walker,audio,events,world=null}) {
  let now=null;
  const spot={x:0,y:0,z:0},closing=[];
  /** How far the driver's door can swing before it meets something. */
  function swing(v) {
    const yaw=v.heading(),c=Math.cos(yaw),s=Math.sin(yaw),w=v.spec.width/2-.1,f=(v.spec.eye?.[2] ?? 0)+.1;
    const t=world?.raycast?.(v.state.x+c*w+s*f,v.state.y+.1,v.state.z-s*w+c*f,c,0,-s,1.25,{ground:false});
    return t?Math.max(.18,1.12*Math.max(0,Math.min(1,(t.t-.15)/1.1))):1.12;
  }
  /** Which side somebody stands on: 1 the driver's, -1 the other. */
  function sideOf(v,x,z) {const yaw=v.heading();return (x-v.state.x)*Math.cos(yaw)-(z-v.state.z)*Math.sin(yaw)>=-.3?1:-1;}
  const at=v=>({x:v.state.x,y:v.state.y,z:v.state.z});
  return {
    get busy() {return now!==null;},
    stop() {if (now) now.v.door=0;walker.approach=null;walker.state.doorFacing=null;now=null;for (const c of closing) c.v.door=0;closing.length=0;},
    /** hooks: seated() when the body is in, look() when the camera may follow. */
    enter(v,hooks) {
      for (let i=closing.length-1;i>=0;i--) if (closing[i].v===v) closing.splice(i,1);
      now={v,hooks,side:sideOf(v,walker.state.x,walker.state.z),t:0,approaching:0,opened:false,in:false,looked:false,shut:false};
    },
    /** The driver stepped out of v. */
    leave(v,{fast=false}={}) {
      if (fast || !v.entry && !v.hero) return;
      v.door=sideOf(v,walker.state.x,walker.state.z)>0?swing(v):0;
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
      // Hit, burnt or driven off before they were in: they stay where they stand.
      if (!n.in && (v.wrecked || v.state.speed>4 || n.approaching>4)) {now=null;walker.approach=null;w.doorFacing=null;v.door=0;n.hooks.lost?.();return;}
      garage.doorSpot(v,spot,n.side);
      if (!n.looked) {
        // Use normal capsule motion and stride while walking round a bumper.
        // Do not start the camera transition until the door is within reach.
        const far=Math.hypot(spot.x-w.x,spot.z-w.z),yaw=v.heading(),c=Math.cos(yaw),s=Math.sin(yaw);
        const side=((spot.x-w.x)*c-(spot.z-w.z)*s)*n.side;
        walker.approach=spot;
        if (side>.26 && far>1) {
          spot.x=w.x+side*c*n.side;spot.z=w.z-side*s*n.side;
        }
        n.approaching+=dt;
        // Let the character blend its final step into a turn at the door.
        // Updating facing directly fights the gait's travel heading.
        w.doorFacing=far<.65?yaw-n.side*Math.PI/2:null;
        if (far>.65 || n.t>.38 && (far>.4 || w.speed>.48)) return;
      }
      n.t+=dt;
      if (!n.opened && n.t>.12) {n.opened=true;if (n.side>0) v.door=swing(v);audio.play('door_open',at(v));}
      if (!n.looked && n.t>.42) {n.looked=true;walker.approach=null;w.vx=w.vz=w.speed=0;n.hooks.look();}
      if (!n.in && n.t>.58) {n.in=true;w.doorFacing=null;n.hooks.seated();events.emit('boarded',{vehicle:v});}
      if (!n.shut && n.t>.82) {n.shut=true;v.door=0;audio.play('door',at(v));}
      if (n.t>1.0) {if (!v.wrecked) audio.play('ignition',{gain:.8,rate:v.spec.voice==='diesel'?.7:v.spec.voice==='four'?1.15:1});now=null;}
    },
  };
}
