import {gradeAlong} from '../buildings/site.js';
import {Bins} from '../ground/lots/stalls.js';
import {spaceOf} from '../../world/clearance.js';
import {MeshBuilder} from '../../core/packets.js';
import {assemble,surfaceAttributes} from '../recreation/assemble.js';
import {at,owns,rect} from './layout.js';
import {launchSlab,wearLaunch} from '../water/launch.js';

const plotPoint=(p,u)=>p.kind==='rural.veteranRow'?at(p.x,p.z,p.yaw,0,u):at(p.x,p.z,p.yaw,u,0);
const LOW=/edge(Light|Blue|Amber)|thresholdLight|tieDown|duneFence/,AFLOAT=/rubble|armour|\.cap$|jettyLight/;
const boxOf=p=>{const c=Math.cos(p.yaw ?? 0),s=Math.sin(p.yaw ?? 0),[hu,hv]=p.foot?[p.foot[0]/2,p.foot[1]/2]:p.box ?? [p.r ?? .2,p.r ?? .2];return {x:p.x,z:p.z,ux:c,uz:-s,hu,hv};};
/** Asks before it places: ground of the right kind, nothing that ranks above in the way, no step or slope it cannot take. */
function prepare(tile,p,trees,space) {
  // A part of a row goes where its row does.
  if (!p.part && !owns(tile.bounds,p.x,p.z)) return false;
  const ground=tile.height ?? tile.rawHeight;
  if (p.binRing) p.y=gradeAlong(tile,p.binRing).lo;
  if (p.waterBase) {
    const water=tile.water?.level(p.x,p.z);
    p.y=Number.isFinite(water)?Math.max(ground(p.x,p.z)-(p.h ?? .4)*.4,water):ground(p.x,p.z);
  }
  if (p.kind.startsWith('veg:') || p.rowBundle || p.trellisRows) return row(tile,p,space,ground,trees);
  if (p.burial) {
    const pts=p.burial.map(u=>plotPoint(p,u)),h=pts.map(q=>ground(...q));
    if (pts.some(([x,z])=>{for (const t of trees.near(x,z,4)) if (Math.hypot(t.x-x,t.z-z)<Math.max(.32,t.radius*.12)) return true;return false;})) return false;
    if (pts.some(([x,z])=>space.blocker('grave',{x,z,r:.34}))) return false;
    if (h.length>1) {
      const rise=h.at(-1)-h[0];
      if (h.some((y,i)=>Math.abs(y-h[0]-rise*i/(h.length-1))>.12)) return false;
      p.sy=rise/((h.length-1)*2.35);p.y=h[0]+rise/2;
    } else p.y=h[0];
    for (const [x,z] of pts) space.claim('grave',{x,z,r:.34},{id:p.kind});
    return true;
  }
  if (AFLOAT.test(p.kind) || p.binRing) return true;
  if (p.bridgeLength) {
    const a=at(p.x,p.z,p.yaw,0,-p.bridgeLength/2),b=at(p.x,p.z,p.yaw,0,p.bridgeLength/2),first=ground(...a),last=ground(...b);
    p.y=(first+last)/2+(p.sy-1)*3.8;
    p.sy=(last-first)/48;
    return true;
  }
  const kind=p.aircraft?'aircraft':'equipment',shape=p.ring?{ring:p.ring}:boxOf(p),tall=Math.max(.3,p.h ?? 1),low=LOW.test(p.kind);
  if (space.blocker(kind,shape,{owner:p.owner ?? '',y1:tall,...(low?{on:[...FIRM,'road'],road:0,soft:0}:p.onPad?{on:['court','ground'],road:.4,soft:.1}:{})})) return false;
  if (p.foot && !p.aircraft && !p.onPad) {
    const heights=[...rect(p.x,p.z,p.yaw,...p.foot),[p.x,p.z]].map(([x,z])=>ground(x,z));
    if (!p.open && Math.max(...heights)-Math.min(...heights)>Math.max(.75,p.sy ?? .65)*1.5) return false;
    p.y=ground(p.x,p.z);
  }
  if (!p.open) space.claim(kind,shape,{id:p.kind,owner:p.owner ?? '',y1:tall});
  return true;
}
// A long bed that cannot stand whole, for the lie of the land or for something on it, stands in halves and quarters as far as it can.
const SHORT=3.4;
function parts(tile,p,trees,space,out) {
  const [w,l]=p.foot;
  // A pole or a surveyed crown in one row need not cost four rows.
  // Split the supports and canopy about the very same trellis roots.
  if (p.trellisRows===4 || p.kind==='veg:vineyard') {
    const support=p.trellisRows===4;
    for (const u of [-4.5,-1.5,1.5,4.5]) {
      const [x,z]=at(p.x,p.z,p.yaw,u*p.sx,0);
      const q={...p,x,z,part:true,foot:[p.sx*3*.55,l],kind:support?p.kind.slice(0,-5):'veg:vineyardEnd'};
      if (support) {q.trellisRows=1;q.sx=1;}
      if (prepare(tile,q,trees,space)) out.push(q);
      else if (!support) parts(tile,q,trees,space,out);
    }
    return;
  }
  if (l<SHORT*2) return;
  for (const side of [-.25,.25]) {
    const [x,z]=at(p.x,p.z,p.yaw,0,side*l/.98),q={...p,x,z,part:true,sz:p.sz/2,foot:[w,l/2]};
    if (prepare(tile,q,trees,space)) out.push(q);else parts(tile,q,trees,space,out);
  }
}
const FIRM=['ground','hard','gravel','dirt','parking','court'];
// Rows are many: their ends, corners and middle are asked, and whatever is on record there.
function row(tile,p,space,ground,trees) {
  const [w,l]=p.foot ?? [p.r*2,p.r*2];
  for (const [u,v] of [[0,0],[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5],[0,-.5],[0,.5]]) {
    const [x,z]=at(p.x,p.z,p.yaw,u*w,v*l);
    if ((tile.surfaceAt?.(x,z) ?? 'ground')!=='ground' || (tile.clearance?.(x,z) ?? 20)<.6) return false;
  }
  if (space.standing('crop',boxOf(p))) return false;
  for (const t of trees.near(p.x,p.z,12)) {
    const dx=t.x-p.x,dz=t.z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    // Low returns inside woody blocks are the planting itself. The
    // vegetation pass also excludes these returns below 3.2 metres.
    if ((p.trellisRows || p.kind.startsWith('veg:vineyard') || !p.foot) && t.height<3.2) continue;
    if (Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-w/2),Math.max(0,Math.abs(dx*s+dz*c)-l/2))<t.radius*.75) return false;
  }
  if (!p.foot) return true;
  const a=ground(...at(p.x,p.z,p.yaw,0,-l/2)),b=ground(...at(p.x,p.z,p.yaw,0,l/2)),side=ground(...at(p.x,p.z,p.yaw,w/2,0))-ground(...at(p.x,p.z,p.yaw,-w/2,0));
  if (Math.abs(side)>Math.max(.3,w*.16)) return false;
  p.y=(a+b)/2;
  if (p.rowBundle) p.extra=(b-a)/Math.max(.01,p.sy);
  // A bed of plants lies level: on a slope it is let down to its lower end and stands that much deeper at the other.
  else if (Math.abs(b-a)>Math.max(.45,(p.h ?? 1)*.5)) return false;
  else p.y-=Math.abs(b-a)*.35;
  return true;
}
export function rampSurface(tile,r) {
  const {x,z,yaw,l,w,slope,lanes}=r.ramp,g=tile.height;
  const water=tile.water?.level(x,z),level=Number.isFinite(water)?water:g(x,z);
  // Match the approach to the finished lot. Widen only the top of the
  // slab so the turn-in does not push the sides through the dock or bollards.
  const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const half=v=>w/2+Math.min(1.1,w*.16)*ease((-v/l-.53)/.13);
  const floor=(u,v)=>{
    const [a,b]=at(x,z,yaw,u,v),base=g(a,b);
    const plane=level-v*slope,join=ease((v+.66*l)/Math.min(5,.3*l));
    return base+.026+Math.max(0,plane-base)*join;
  };
  const mesh=new MeshBuilder('recSurface'),n=Math.ceil(l/.72),grooves=[];
  const vtx=(u,v)=>{const p=at(x,z,yaw,u,v);return [p[0],floor(u,v),p[1]];};
  for (let i=0;i<n;i++) {
    const a=-.66*l+l*i/n,b=a+l/n;
    if (!owns(tile.bounds,...at(x,z,yaw,0,(a+b)/2))) continue;
    launchSlab(mesh,vtx,half,a,b,r.ramp);
    // Narrow transverse grooves follow the ramp through the waterline.
    if (i>0) for (let lane=0;lane<lanes;lane++) {
      const u=-w/2+lane*w/lanes+.18,end=u+w/lanes-.36;
      const corners=[vtx(u,a+.04),vtx(end,a+.04),vtx(end,a),vtx(u,a)];
      grooves.push(mesh.count);corners.forEach(p=>p[1]+=.008);mesh.quad(...corners);
    }
  }
  const packet=mesh.packet();if (!packet) return null;
  Object.assign(packet,surfaceAttributes('concrete',mesh.count));
  // Damp concrete darkens progressively through the splash zone.
  for (let i=0;i<mesh.count;i++) {
    const wet=ease((level+.42-packet.position[i*3+1])/.55);
    for (let k=i*3;k<i*3+3;k++) packet.color[k]*=1-.19*wet;
  }
  for (const i of grooves) for (let k=i*3;k<(i+4)*3;k++) packet.color[k]*=.72;
  wearLaunch(packet,r.ramp,level);
  return packet;
}
const AIR=/^(runway|taxiway|taxilane|helipad|apron)$/;
export function assembleRural(tile,recipes) {
  const trees=new Bins(12),space=spaceOf(tile);
  for (const t of tile.lidar?.canopies ?? []) if (t.radius>1.6) trees.add(t);
  const ramps=[],kept=recipes.map(r=>{
    const pieces=[];
    for (const original of r.pieces) {
      const p={...original};
      if (prepare(tile,p,trees,space)) pieces.push(p);
      else if (p.foot && (p.trellisRows===4 || p.kind.startsWith('veg:') || p.rowBundle)) {if (owns(tile.bounds,p.x,p.z)) parts(tile,p,trees,space,pieces);}
      else if (p.kind==='rural.veteranRow') for (const u of p.burial) {
        const [x,z]=plotPoint(p,u),stone={...p,x,z,yaw:p.yaw+Math.PI/2,kind:'rural.veteranTablet',sx:1,sy:1,sz:1,burial:[0]};
        if (prepare(tile,stone,trees,space)) pieces.push(stone);
      }
    }
    // Airfields are painted with the streets (paint-air.js).
    const q={...r,pieces,...(AIR.test(r.kind)?{paint:[]}:{})};
    if (r.dock) {
      const [a,b]=r.dock.points,l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,shape={x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,ux:(b[0]-a[0])/l,uz:(b[1]-a[1])/l,hu:l/2,hv:r.dock.width/2};
      if (space.standing('dock',shape,{gap:.6,y0:-2})) delete q.dock;else space.claim('dock',shape,{id:r.dock.id,owner:r.dock.id,y0:-3,y1:2.5});
    }
    if (r.ramp) {const mesh=rampSurface(tile,r);if (mesh) ramps.push(mesh);}
    return q;
  });
  const out=assemble(kept,tile);
  for (const r of kept) for (const p of r.pieces) {
    if (p.burial) for (const u of p.burial) {
      const [x,z]=plotPoint(p,u),row=p.kind==='rural.veteranRow',y=row?p.y+u*p.sy/p.sz:p.y;
      out.colliders.push({type:'prism',kind:p.kind,id:`r:grave:${Math.round(x*10)},${Math.round(z*10)}`,material:'stone',ring:rect(x,z,p.yaw+(row?Math.PI/2:0),p.kind==='rural.family'?1.4:p.kind.includes('veteran')?.33:.68,p.kind.includes('veteran')?.10:.36),y0:y-.14,y1:y+p.h});
    }
    if (p.trellisRows) for (const u of p.trellisRows===1?[0]:[-4.5,-1.5,1.5,4.5]) {
      const [x,z]=at(p.x,p.z,p.yaw,u*p.sx,0),y=p.y ?? tile.height(x,z);
      out.colliders.push({type:'prism',kind:'trellis',id:`r:trellis:${Math.round(x*10)},${Math.round(z*10)}`,material:'wood',ring:rect(x,z,p.yaw,.35,p.sz),y0:y-.15,y1:y+p.sy});
    }
    if (p.bridgeLength) out.colliders.push({type:'prism',kind:'irrigation',id:`r:pivot:${Math.round(p.x*10)},${Math.round(p.z*10)}`,material:'metal',ring:rect(p.x,p.z,p.yaw,.85,p.bridgeLength),y0:p.y+2.75-Math.abs(p.sy)*24,y1:p.y+3.92+Math.abs(p.sy)*24});
  }
  out.meshes.push(...ramps);return out;
}
