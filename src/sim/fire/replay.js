// The best throw of a round, told again from beside the house: the fires as they were, the same water on the same line, and what it
// did. Only the fires' strength is put back; nothing that burned down is raised again.
import {clamp} from '../../game/core/math.js';

/** What a landed throw was worth telling about: {killed,cooled,embers}, the home's harm 0..1 and whether that was its last fire. Pure. */
export const worthOf=({killed,cooled,embers},{harm=0,last=false,danger=false}={})=>killed*2+cooled*1.6+embers*1.1+(last?3+4*harm:0)+(danger?4:0);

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

/** Plays one clip: calls launch once, sets the fires, and moves the camera. Done after a few seconds. */
export function createPlayback(clip,{blaze,view,leaves,launch}) {
  const {hit,flight,v}=clip,LEAD=.15,TAIL=3,total=LEAD+flight+TAIL,now=blaze.seats.map(s=>s.fire),pace=Math.hypot(v.vx,v.vz) || 1;
  let t=0,thrown=false;
  const set=list=>blaze.seats.forEach((s,i)=>{if (!s.unit.lost) s.fire=list[i];});
  set(clip.before);
  // Beside the line of the water and out from the wall, wherever the view of it is freest.
  let best=null;
  const l=Math.hypot(hit.nx,hit.nz),ax=l>.4?hit.nx/l:-v.vx/pace,az=l>.4?hit.nz/l:-v.vz/pace;
  for (const turn of [.75,-.75,1.05,-1.05,.4,-.4]) for (const up of [.12,.32,.6]) {
    const c=Math.cos(turn),s=Math.sin(turn),dx=ax*c-az*s,dz=ax*s+az*c,h=Math.hypot(1,up),want=15;
    const from={x:hit.x+ax*.8,y:hit.y+.8,z:hit.z+az*.8},stop=view.raycast(from.x,from.y,from.z,dx/h,up/h,dz/h,want,{});
    let free=Math.min(want,(stop?.t ?? want)-.7);
    for (let r=2;r<free;r+=1.2) if (leaves(from.x+dx/h*r,from.y+up/h*r,from.z+dz/h*r)) {free=r-1;break;}
    const worth=free-Math.abs(up-.32)*3-Math.abs(Math.abs(turn)-.75)*2;
    if (!best || worth>best.worth) best={worth,free:Math.max(3.5,free),dx:dx/h,dy:up/h,dz:dz/h,from};
  }
  const look={x:clip.p.x,y:clip.p.y,z:clip.p.z};
  return {
    get progress() {return clamp(t/total,0,1);},
    /** The water came down again. */
    land() {set(clip.after);},
    /** Returns {dt, done}: dt is slowed around the burst. */
    step(real,camera,bomb) {
      const near=Math.abs(t-LEAD-flight)<.45,dt=real*(near?.38:.78);
      t+=dt;
      if (!thrown && t>=LEAD) {thrown=true;launch();}
      const goal=bomb?{x:hit.x+(bomb.x-hit.x)*.45,y:hit.y+(bomb.y-hit.y)*.45,z:hit.z+(bomb.z-hit.z)*.45}:hit,k=1-Math.exp(-real*(t<.1?60:5));
      look.x+=(goal.x-look.x)*k;look.y+=(goal.y-look.y)*k;look.z+=(goal.z-look.z)*k;
      const d=best.free*(1-.16*clamp(t/total,0,1)),drift=(t/total-.5)*1.1;
      camera.position.set(best.from.x+best.dx*d-best.dz*drift,best.from.y+best.dy*d+.2,best.from.z+best.dz*d+best.dx*drift);
      if (camera.fov!==50) {camera.fov=50;camera.updateProjectionMatrix();}
      camera.lookAt(look.x,look.y,look.z);camera.updateMatrixWorld();
      return {dt,done:t>=total};
    },
    restore() {set(now);},
  };
}
