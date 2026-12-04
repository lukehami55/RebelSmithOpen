// Which way to face: along whichever line has things to break, best where each one broken makes the next one breakable.
// Read off the same sizes and the same growth as the throw itself. Pure.
import {segmentHit} from '../../game/physics/shapes.js';
import {grown,limitOf} from './size.js';

const TURNS=96,normal={nx:0,ny:0,nz:0};
/** How far along a line a thing is met by a disc of half width w, or Infinity. */
export function distanceTo(t,x,z,s,c,w,reach) {
  const dx=t.x-x,dz=t.z-z,along=dx*s+dz*c,off=dx*c-dz*s;
  if (t.c && t.c.ring) {
    if (Math.abs(off)>t.reach+w) return Infinity;
    let best=Infinity;
    for (const side of w>.3?[-w,0,w]:[0]) {
      const ax=x+c*side,az=z-s*side,y=(t.c.y0+t.c.y1)/2,k=segmentHit(t.c,ax,y,az,ax+s*reach,y,az+c*reach,1,normal);
      if (k>0) best=Math.min(best,k*reach); // one it already stands in is not in the way
    }
    return best;
  }
  const r=t.crown?.cone?Math.max(t.r,t.crown.r*.5):t.r; // a fir is as wide as its boughs
  return Math.abs(off)<r+w && along>0?Math.max(0,along-r):Infinity;
}
/**
 * things: [{x,z,r,reach,need,solid,c?}]. A throw of this power width, half as wide as `half`, from x,z that carries about `reach` metres.
 * -> {yaw, score, breaks, beyond, free}: beyond counts what could not have been broken from the hand; free is how far it
 * goes before something stops it.
 */
export function bestHeading(things,{x,z,width,reach,half=width/2,prefer=null}) {
  const list=things.filter(t=>Math.hypot(t.x-x,t.z-z)<reach+t.reach),start=limitOf(width);
  let best=null;
  for (let k=0;k<TURNS;k++) {
    const yaw=k/TURNS*Math.PI*2-Math.PI,s=Math.sin(yaw),c=Math.cos(yaw),line=[];
    for (const t of list) {
      const d=distanceTo(t,x,z,s,c,half+(t.need>start && t.solid?0:.24),reach);
      if (d<reach) line.push({t,d});
    }
    line.sort((a,b)=>a.d-b.d);
    let now=width,score=0,breaks=0,beyond=0,free=reach;
    for (const {t,d} of line) {
      const limit=limitOf(now),fades=1-.75*d/reach;
      if (t.need<=limit) {
        if (d<1 || t.type==='fixed') continue; // behind the hand by the time it is seen
        breaks++;
        score+=(.15+t.need/limit)*fades;
        if (t.need>start) {beyond++;score+=1.2*fades;}
        now=grown(now,t.need);
      } else if (t.solid) {free=d;if (breaks) score+=.25*fades;break;}
    }
    // Room to fly counts too, and so does not turning about.
    const open=Math.min(1,free/(reach*.4)),worth=score*(.25+.75*open)+open*.8+(prefer===null?0:.45*Math.cos(yaw-prefer));
    if (!best || worth>best.worth) best={yaw,worth,score,breaks,beyond,free};
  }
  return best;
}
