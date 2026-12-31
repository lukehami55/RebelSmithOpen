// The way to a main door. The map draws few walks to the doors of schools, churches, halls, clinics and shops, and without one a door opened onto
// grass. Where a lot or a drive runs along the front, a walk lies between it and the wall. Any other such door gets a landing, and from it one straight walk, or one with a single turn, to the nearest floor before it: a walk, the kerb of a lot
// or a drop-off, or the street. A door whose floor is there already is left as it is, and so is one that nothing lies near.
import {corridor} from '../ground/clip.js';
import {project} from '../../core/line.js';

const HOME=/^(house|mobilehome|rowhouse|townhouse|tripledecker|garage|shed|barn|silo|parking|canopy)$/,BROAD=/^(school|civic|church|hotel|tower|office|midrise|bigbox)$/;
// Metres. A door at a tile's far side and the end of its walk both lie inside what every tile that shows the walk can see.
const REACH=30,OUT=3,TURN=4,STRIP=3.6,PACE=2,SLIM=5.5;
/** Whose walk the drive planner lays (ground/drives/plan.js). */
export const isHome=f=>HOME.test(f.kind);
const at=([x,z],ux,uz,d)=>[x+ux*d,z+uz*d];

/** Where a line from a to b first meets a walk ({points, half}): metres from a, or Infinity. */
function meets(lines,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);let best=Infinity;
  for (const {points} of lines) for (let i=1;i<points.length;i++) {
    const [p,q]=[points[i-1],points[i]],ex=q[0]-p[0],ez=q[1]-p[1],d=dx*ez-dz*ex;
    if (Math.abs(d)<1e-9) continue;
    const t=((p[0]-a[0])*ez-(p[1]-a[1])*ex)/d,u=((p[0]-a[0])*dz-(p[1]-a[1])*dx)/d;
    if (t>=0 && t<=1 && u>=0 && u<=1) best=Math.min(best,t*l);
  }
  return best;
}
/** A container, a row of lockers, a shelter: too slim to have rooms one walks up to. */
function slim(ring) {
  let area=0,long=0;
  for (let i=0;i<(ring?.length ?? 0);i++) {const p=ring[i],q=ring[(i+1)%ring.length];area+=p[0]*q[1]-q[0]*p[1];long=Math.max(long,Math.hypot(q[0]-p[0],q[1]-p[1]));}
  return long>0 && Math.abs(area)/2<long*SLIM;
}
/** The stretch of a wall a door stands in: metres to its two corners, against and along the way right of the door. */
function wallAt(ring,d) {
  for (let i=0;i<(ring?.length ?? 0);i++) {
    const p=ring[i],q=ring[(i+1)%ring.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]) || 1,u=[(q[0]-p[0])/l,(q[1]-p[1])/l];
    if (Math.abs(u[0]*d.dirX+u[1]*d.dirZ)>.1 || Math.abs((d.x-p[0])*u[1]-(d.z-p[1])*u[0])>.6) continue;
    const s=(d.x-p[0])*u[0]+(d.z-p[1])*u[1];
    if (s<0 || s>l) continue;
    return u[0]*-d.dirZ+u[1]*d.dirX>0?[s,l-s]:[l-s,s];
  }
  return [0,0];
}
/**
 * frontage: of the building plan; ringOf(f): the outline of its building; lines: the walks laid ({points, half}); floors, walls: drives/apron.js Outline of what cars use, and of what stops a walk.
 * streets: of floors, the streets alone. height(x,z) -> [{points, half}], landing first where there is one.
 */
export function doorWays(frontage,{lines=[],floors,streets=floors,walls,height=()=>0,ringOf=()=>null}) {
  const out=[];
  for (const f of frontage ?? []) {
    if (isHome(f)) continue;
    // To a store or a hangar a walk comes from the street, not across its yard.
    const thin=slim(ringOf(f)),store=f.kind==='warehouse',half=BROAD.test(f.kind)?1.3:.9;
    for (const d of f.doors?.length?f.doors:f.door?[f.door]:[]) {
      if (d.path) continue; // it says where its walk goes
      const a=[d.x,d.z],n=[d.dirX,d.dirZ],near=lines.filter(l=>!l.box || l.box[0]<d.x+REACH && l.box[2]>d.x-REACH && l.box[1]<d.z+REACH && l.box[3]>d.z-REACH);
      if (near.some(l=>project(l.points,d.x+n[0],d.z+n[1]).distance<l.half)) continue;
      const free=(p,q)=>!walls?.enter(p,q),level=(p,q)=>Math.abs(height(...p)-height(...q))<.6+.11*Math.hypot(q[0]-p[0],q[1]-p[1]);
      // From p along u: how far to a floor.
      const ray=(p,u,most)=>{
        const q=at(p,...u,most),car=floors?.enter(p,q),yard=store && car && !(streets.enter(p,q)?.t<car.t+.01),walk=meets(near,p,q);
        return !car?walk:yard && walk>car.t*most?Infinity:Math.min(car.t*most,walk);
      };
      // A kerb close by: a walk along the wall, as far to either side as the kerb goes with it.
      const right=[-n[1],n[0]],kerb=s=>{const p=at(at(a,...right,s),...n,.25),q=floors?.enter(p,at(p,...n,STRIP));return q?q.t*STRIP+.25:0;},first=kerb(0);
      if (first && !store && !thin) {
        const wall=wallAt(ringOf(f),d),side=(way,room)=>{let s=0,wide=first;while (s+PACE<=room) {const w=kerb(way*(s+PACE));if (!w) break;s+=PACE;wide=Math.max(wide,w);}return [room-s<PACE?room:s,wide];};
        const [l,a0]=side(-1,wall[0]),[m,a1]=side(1,wall[1]),wide=Math.max(a0,a1)+.4;
        if (l+m>4) {out.push({points:[at(at(a,...right,-l),...n,wide/2),at(at(a,...right,m),...n,wide/2)],half:wide/2});continue;}
      }
      const start=at(a,...n,.25),ahead=ray(start,n,REACH);let best=null;
      if (ahead<=REACH && free(start,at(start,...n,Math.max(.1,ahead-.3)))) best={cost:ahead,points:[a,at(start,...n,ahead+.4)]};
      const b=at(a,...n,OUT);
      if (ahead>OUT+1 && free(start,b)) for (const s of [-1,1]) {
        const u=[-n[1]*s,n[0]*s],far=ray(b,u,REACH-OUT);
        if (far<=REACH-OUT && OUT+far+TURN<(best?.cost ?? Infinity) && free(b,at(b,...u,Math.max(.1,far-.3)))) best={cost:OUT+far+TURN,points:[a,b,at(b,...u,far+.4)]};
      }
      if (!best || thin && best.cost>STRIP || !best.points.slice(1).every((q,i)=>level(best.points[i],q))) continue;
      // Broad at the door, where people stand; no landing where the lot begins before it would end.
      if (best.cost>OUT) out.push({points:[a,at(a,...n,2.2)],half:half+1.1});
      out.push({points:best.points,half});
    }
  }
  return out;
}
/** The same as rings for the ground stage. */
export const doorWayRegions=ways=>ways.map(w=>corridor(w.points,w.half,{cap:'butt'}));
