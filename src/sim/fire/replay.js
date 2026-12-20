// The best throw of a round, told again from beside the house: the fires as they were, the same water on the same line, and what it
// did. Only the fires' strength is put back; nothing that burned down is raised again.
import {clamp} from '../../game/core/math.js';

/** What a landed throw was worth telling about: {killed,cooled,embers}, the home's harm 0..1 and whether that was its last fire. Pure. */
export const worthOf=({killed,cooled,embers},{harm=0,last=false,danger=false}={})=>killed*2+cooled*1.6+embers*1.1+(last?3+4*harm:0)+(danger?1:0);

export function createHighlights(blaze) {
  const kept=[];
  return {
    /** What burns now, as a throw leaves the hand. */
    still:()=>blaze.seats.map(s=>s.fire),
    note(clip) {kept.push(clip);kept.sort((a,b)=>b.worth-a.worth);if (kept.length>8) kept.pop();},
    /** The best whose home still stands. */
    get clip() {return kept.find(c=>!c.unit?.lost) ?? null;},
  };
}

/** The way a camera at c looks: at the hit, turned toward the water while it flies but never so far that the fire leaves the picture. Pure. */
export function aimAt(c,hit,water=null,out={}) {
  const way=p=>{const x=p.x-c.x,y=p.y-c.y,z=p.z-c.z,l=Math.hypot(x,y,z) || 1;return [x/l,y/l,z/l];},a=way(hit),b=water?way(water):a;
  const apart=Math.acos(clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1)),f=apart<.01 || apart>2.6?0:Math.min(.45,.24/apart),k=apart<.01?1:Math.sin(apart);
  const p=apart<.01?1:Math.sin((1-f)*apart)/k,q=apart<.01?0:Math.sin(f*apart)/k;
  return Object.assign(out,{x:a[0]*p+b[0]*q,y:a[1]*p+b[1]*q,z:a[2]*p+b[2]*q});
}
/** Where to film a throw from: beside the line of the water, out from the wall, with neither leaves nor the player's own bucket in the way. */
export function cameraFor(hit,v,{view,leaves,bucket=null}) {
  const l=Math.hypot(hit.nx,hit.nz),pace=Math.hypot(v.vx,v.vz) || 1,ax=l>.4?hit.nx/l:-v.vx/pace,az=l>.4?hit.nz/l:-v.vz/pace,want=15;
  const from={x:hit.x+ax*.8,y:hit.y+.8,z:hit.z+az*.8};
  let best=null;
  for (const turn of [.75,-.75,1.05,-1.05,.4,-.4,.1,1.3,-1.3]) for (const up of [.12,.32,.6,.9]) {
    const c=Math.cos(turn),s=Math.sin(turn),h=Math.hypot(1,up),dx=(ax*c-az*s)/h,dy=up/h,dz=(ax*s+az*c)/h,stop=view.raycast(from.x,from.y,from.z,dx,dy,dz,want,{});
    let free=Math.min(want,(stop?.t ?? want)-.7);
    for (let r=2;r<free;r+=.8) if (leaves(from.x+dx*r,from.y+dy*r,from.z+dz*r)) {free=r-1.6;break;}
    let shut=0;
    for (const d of [free,free*.84]) for (const side of [-1.8,-.6,.6,1.8]) { // what else the picture takes in from there, either side of its middle
      const x=from.x+dx*d-dz*side*.4,y=from.y+dy*d+.2,z=from.z+dz*d+dx*side*.4,tx=hit.x-dz*side*2.2-x,ty=hit.y-y,tz=hit.z+dx*side*2.2-z,n=Math.hypot(tx,ty,tz) || 1;
      for (let r=0;r<n-2;r+=.7) if (leaves(x+tx/n*r,y+ty/n*r,z+tz/n*r)) {shut+=r<6?2:1;break;}
    }
    // A roof or a wall close before the lens would be half the picture.
    const cx=from.x+dx*free,cy=from.y+dy*free+.2,cz=from.z+dz*free,yaw=Math.atan2(hit.x-cx,hit.z-cz),tilt=Math.atan2(hit.y-cy,Math.hypot(hit.x-cx,hit.z-cz));
    let near=0;
    for (const a of [-.6,-.35,-.12,.12,.35,.6]) for (const b of [-.32,-.2,-.08]) {
      const q=Math.cos(tilt+b),t=view.raycast(cx,cy,cz,Math.sin(yaw+a)*q,Math.sin(tilt+b),Math.cos(yaw+a)*q,free*.62,{ground:false})?.t;
      if (t!==undefined) near+=1-.5*t/(free*.62);
    }
    shut+=near*.7;
    if (bucket) { // its rails would fill the foreground
      const x=bucket.x-from.x-dx*free,y=bucket.y-.6-from.y-dy*free,z=bucket.z-from.z-dz*free,d=Math.hypot(x,y,z),ahead=-(x*dx+y*dy+z*dz);
      if (d<3 || ahead>0 && ahead<free+1 && ahead>d*Math.cos(Math.min(1.2,.62+1.8/d))) shut+=d<9?8:3;
    }
    const worth=Math.max(0,free)-Math.abs(up-.32)*3-Math.abs(Math.abs(turn)-.75)*2-shut*1.1;
    if (!best || worth>best.worth) best={worth,free:Math.max(3.5,free),dx,dy,dz,from};
  }
  return best;
}

/** Plays one clip: calls launch once, sets the fires, and moves the camera. Done after a few seconds. */
export function createPlayback(clip,{blaze,view,leaves,bucket,launch}) {
  const {hit,flight,v}=clip,LEAD=.15,TAIL=3,total=LEAD+flight+TAIL,now=blaze.seats.map(s=>s.fire),best=cameraFor(hit,v,{view,leaves,bucket}),way={};
  let t=0,thrown=false,look=null;
  const set=list=>blaze.seats.forEach((s,i)=>{if (!s.unit.lost) s.fire=list[i];});
  set(clip.before);
  return {
    get progress() {return clamp(t/total,0,1);},
    /** The water came down again. */
    land() {set(clip.after);},
    /** Returns {dt, done}: dt is slowed around the burst. */
    step(real,camera,bomb) {
      const near=Math.abs(t-LEAD-flight)<.45,dt=real*(near?.38:.78);
      t+=dt;
      if (!thrown && t>=LEAD) {thrown=true;launch();}
      const d=best.free*(1-.16*clamp(t/total,0,1)),drift=(t/total-.5)*1.1,c=camera.position;
      c.set(best.from.x+best.dx*d-best.dz*drift,best.from.y+best.dy*d+.2,best.from.z+best.dz*d+best.dx*drift);
      aimAt(c,hit,bomb ?? (thrown?null:clip.p),way);
      if (!look) look={...way};
      const k=1-Math.exp(-real*5);
      for (const i of ['x','y','z']) look[i]+=(way[i]-look[i])*k;
      if (camera.fov!==50) {camera.fov=50;camera.updateProjectionMatrix();}
      camera.lookAt(c.x+look.x,c.y+look.y,c.z+look.z);camera.updateMatrixWorld();
      return {dt,done:t>=total};
    },
    restore() {set(now);},
  };
}
