// A main street address does not make every exposed wall a shop. Keep the
// contact intervals from the block survey and evaluate access per edge.
import {overlaps} from '../../data/geography.js';
import {ringEdges} from './flat.js';
import {theatreName,bankFront} from './landmark-fronts.js';

export const touchesWall=(p,e,a,b)=>p.contacts?.[e.i]?.some(([lo,hi])=>a<hi-.04 && b>lo+.04);

export function venueOf(p) {
  if (p.b.area<260 || p.parts || p.b.parts?.length) return false;
  const venue=/^(theatre|theater|cinema|theatre_venue|movie_theater|performing_arts_theater)$/;
  if (venue.test(p.b.kind)) return true;
  // One that has the name and the size of a hall, with no other business in it.
  if (p.b.kind==='entertainment' && theatreName(p) && !p.biz?.tenants?.length) return true;
  return /^(entertainment|commercial|civic|public|building|yes|)$/.test(p.b.kind) &&
    /\b(theat(?:er|re)|cinema|playhouse|auditorium)\b/i.test(p.b.name) &&
    !!p.biz?.tenants?.some(t=>venue.test(t.place?.category) && t.place.confidence>=.65);
}

// Short doorway approaches and long parallel walks are different signals.
// A crossing or a path behind the wall cannot activate the whole frontage.
function walkAccess(e,paths) {
  let along=0,entry=null;
  for (const path of paths) {
    const pts=path.points;
    for (let i=1;i<pts.length;i++) {
      const x=pts[i-1][0]-e.b[0],z=pts[i-1][1]-e.b[1],dx=pts[i][0]-pts[i-1][0],dz=pts[i][1]-pts[i-1][1];
      const s=x*e.rx+z*e.rz,r=x*e.nx+z*e.nz,u=dx*e.rx+dz*e.rz,v=dx*e.nx+dz*e.nz;
      if (Math.abs(v)>.55*Math.abs(u)) {
        if (path.sidewalk || Math.abs(v)<1.8) continue;
        const t=v>0?0:1,d=r+v*t,at=s+u*t;
        if ((t?i===pts.length-1:i===1) && d>=-.45 && d<1.6 && at>1 && at<e.len-1) entry=at;
        continue;
      }
      const lo=Math.max(0,Math.min(s,s+u)),hi=Math.min(e.len,Math.max(s,s+u));
      if (hi<=lo) continue;
      const gap=r+v*((lo+hi)*.5-s)/u;
      if (gap>.65 && gap<8) along+=(hi-lo)*(path.sidewalk?1:1.25);
    }
  }
  return {walk:along>=e.len*.52,entry};
}

export function readPublicWalls(p,face,paths) {
  if (face?.contacts) p.contacts=face.contacts;
  const venue=venueOf(p),bank=!venue && bankFront(p),one=venue || bank;
  const close=paths.filter(t=>t.points?.length>1 && !t.bridge && !t.tunnel && !t.crossing && !t.steps &&
    (!t.box || overlaps(p.b.box,t.box,9)));
  let best=null;
  for (const e of ringEdges(p.reg.ring,p)) {
    if (e.len<3 || e.role==='other') continue;
    const {walk,entry}=walkAccess(e,close),side=face?.sides[e.side],street=side?.street;
    const setback=street?.d ?? Infinity,service=street?.cls==='service' && !side.lot;
    const party=(p.contacts?.[e.i]??[]).reduce((a,[lo,hi])=>a+hi-lo,0)/e.len;
    const score=(entry!=null?4:0)+(walk?2:0)+(street?.weight>.5 && setback<22?setback<14?2:1:0)
      +(e.role==='front'?1:0)-(service?3:0)-party*6;
    if (party>.68 || service && score<1 && !p.biz?.tenants?.length) (p.frontUses??={})[e.i]='closed';
    else if (score>=3 && (walk || entry!=null) && party<.18) (p.frontUses??={})[e.i]='public';
    if (!one || e.len<5 || party>.35 || service) continue;
    const s=Math.min(e.len-2.4,Math.max(2.4,entry??e.len/2));
    if (touchesWall(p,e,s-2.2,s+2.2)) continue;
    const rank=score+Math.min(1,e.len/18);
    if (!best || rank>best.rank) best={rank,e,s};
  }
  if (best) {
    const {e,s}=best,[x,z]=e.at(s);
    p.auditorium={edge:e.i,s,...bank && {bank}};
    p.door={x,z,s,width:2.4,dirX:e.nx,dirZ:e.nz};
    // Unmeasured, single-level halls need headroom for the auditorium.
    // Never add floors to meet this fallback or override a surveyed roof.
    if (venue && !p.obs && !p.b.height && !p.b.levels && !p.massing.mapped && p.massing.storeys===1)
      p.massing.height=Math.max(p.massing.height,Math.min(10,5+Math.sqrt(p.b.area)*.15));
  }
}
