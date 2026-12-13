import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';

const PAVED=['sidewalk','hard','patio'];
const front=(x,z,ux,uz,s,d)=>[x+ux*s-uz*d,z+uz*s+ux*d];

// Protect the paths people actually follow, in addition to retaining a
// continuous 1.9 m strip alongside the group. A court or parking surface
// isn't evidence for a pedestrian terrace.
function available(put,x,z,ux,uz,hu,hv,out) {
  const {tile,space}=put;
  if (!space.known(x,z) || !PAVED.includes(tile.surfaceAt(x,z))) return false;
  const r=Math.hypot(hu,hv);
  for (const l of tile.landings ?? []) {
    const dx=x-l.x,dz=z-l.z,s=dx*l.ux+dz*l.uz;
    if (s> -r && s<2.6+r && Math.abs(dz*l.ux-dx*l.uz)<1.35+r) return false;
  }
  for (const stop of tile.walkPlan?.pads ?? []) {
    if (stop.sign && Math.hypot(x-stop.sign.x,z-stop.sign.z)<10+r) return false;
  }
  for (const p of tile.vectors?.paths ?? []) {
    if (p.bridge || p.tunnel || !p.points || p.box && !overlaps(p.box,[x,z,x,z],r+2)) continue;
    const q=project(p.read ?? p.points,x,z);
    if (!q) continue;
    const u=q.x-x,v=q.z-z;
    if (Math.abs(u*ux+v*uz)<hu+.95 && Math.abs(v*ux-u*uz)<hv+.95) return false;
  }
  const [cx,cz]=front(x,z,ux,uz,0,out*(hv+1));
  const corridor={x:cx,z:cz,ux,uz,hu:hu+.5,hv:.95};
  if (space.blocker('furniture',corridor,{on:[...PAVED,'path'],road:0,y1:2.1})) return false;
  const h=tile.height(x,z);
  return [-hu,hu].every(a=>[-hv,hv].every(b=>Math.abs(tile.height(...front(x,z,ux,uz,a,b))-h)<.065));
}

// A mapped capacity counts bicycles, not steel hoops. On a wide
// paved apron, fit a row perpendicular to the kerb, two bikes per
// hoop. Where the row cannot fit, retain the original single stand.
export function rackGroup(put,x,z,yaw,capacity) {
  if (!(capacity>2)) return false;
  const ux=Math.cos(yaw),uz=-Math.sin(yaw),pitch=1.12,angle=yaw+Math.PI/2;
  for (let n=Math.min(6,Math.ceil(capacity/2));n>=2;n--) {
    const hu=n*pitch/2;
    if (!available(put,x,z,ux,uz,hu,1,-1) && !available(put,x,z,ux,uz,hu,1,1)) continue;
    const row=Array.from({length:n},(_,i)=>front(x,z,ux,uz,pitch*(i-(n-1)*.5),0));
    if (!row.every(([a,b])=>put.own(a,b) && put.fits('bikerack',a,b,angle,{on:PAVED}))) continue;
    for (const at of row) put.place('bikerack',at,angle,{},.2,1);
    return true;
  }
  return false;
}

// Keep a surveyed hydrant in the furnishing strip on a paved block
// when a continuous walk remains behind it. Inferred ones stay on turf.
export function hydrantOnWalk(put,x,z,yaw) {
  return put.tile.surfaceAt(x,z)==='sidewalk' &&
    available(put,x,z,Math.cos(yaw),-Math.sin(yaw),.38,.3,-1) &&
    put.fits('hydrant',x,z,yaw,{on:PAVED,soft:0}) &&
    put.place('hydrant',[x,z],yaw,{},.16,.8);
}

export function sidewalkGroups(put) {
  const {tile}=put;
  let count=0;
  for (const p of tile.buildingPlan?.buildings ?? []) {
    if (!p.dining) continue;
    for (const {x,z,ux,uz} of p.dining) {
      const yaw=Math.atan2(-uz,ux);
      if (!put.clear(x,z,1.65) || !available(put,x,z,ux,uz,1.03,.47,1) ||
          !put.fits('cafe',x,z,yaw,{on:PAVED})) continue;
      if (put.place('cafe',[x,z],yaw,{},0)) {
        const h=tile.height(x,z);
        put.colliders.push({kind:'furniture',type:'prism',y0:h-.09,y1:h+.87,instance:{kind:'cafe'},
          ring:[[-1,-.39],[1,-.39],[1,.39],[-1,.39]].map(([a,b])=>front(x,z,ux,uz,a,b))});
        count++;
      }
    }
  }
  // A short curbside rest area only at a busy, wide landing. Face the
  // bench inward and fit both items before committing either one.
  for (const l of tile.landings ?? []) {
    if (!(l.line?.edge?.density>2.5) || !l.line.edge.curbed) continue;
    const ux=l.uz,uz=-l.ux,yaw=Math.atan2(-uz,ux);
    for (const side of [1,-1]) {
      const [x,z]=front(l.x,l.z,ux,uz,side*4.85,1.02);
      if (!put.clear(x,z,3.2) || !available(put,x,z,ux,uz,1.67,.45,1)) continue;
      const seat=front(x,z,ux,uz,-side*.54,0),bin=front(x,z,ux,uz,side*1.11,0);
      if (!put.fits('bench',...seat,yaw,{on:PAVED}) || !put.fits('bin',...bin,yaw,{on:PAVED})) continue;
      put.place('bench',seat,yaw,{},.4,1);
      put.place('bin',bin,yaw,{},.3,1);
      break;
    }
  }
  return count;
}
