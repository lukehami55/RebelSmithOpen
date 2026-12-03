import {gradeAlong} from '../buildings/site.js';
import {MeshBuilder} from '../../core/packets.js';
import {assemble,surfaceAttributes} from '../recreation/assemble.js';
import {at,owns,rect} from './layout.js';


function prepare(tile,p,trees) {
  if (!owns(tile.bounds,p.x,p.z)) return false;
  const ground=tile.height ?? tile.rawHeight;
  if (p.binRing) p.y=gradeAlong(tile,p.binRing).lo;
  if (p.waterBase) {
    const water=tile.water?.level(p.x,p.z);
    p.y=Number.isFinite(water)?Math.max(ground(p.x,p.z)-(p.h ?? .4)*.4,water):ground(p.x,p.z);
  }
  if (p.margin || p.aircraft) {
    const pts=p.burial?[-p.burial,0,p.burial].map(u=>at(p.x,p.z,p.yaw,u,0)):p.foot?[...rect(p.x,p.z,p.yaw,...p.foot),[p.x,p.z]]:[[p.x,p.z]];
    for (const [x,z] of pts) {
      const surface=tile.surfaceAt?.(x,z) ?? 'ground';
      if (p.aircraft || p.onPad) {if (!['court','ground','parking'].includes(surface)) return false;}
      else if (surface!=='ground' || (tile.clearance?.(x,z) ?? 20)<p.margin) return false;
    }
    if (p.burial) {
      if (pts.some(([x,z])=>trees.some(t=>Math.abs(t.x-x)<t.radius*.8 && Math.hypot(t.x-x,t.z-z)<t.radius*.8))) return false;
      const h=pts.map(q=>ground(...q));if (Math.max(...h)-Math.min(...h)>(p.kind==='rural.markerRow'?.10:.22)) return false;
      p.y=Math.min(...h);
    }
    if (p.foot && !p.aircraft && !p.onPad) {
      const heights=pts.map(([x,z])=>ground(x,z)),spread=Math.max(...heights)-Math.min(...heights);
      if (spread>Math.max(.45,p.sy ?? .65)*1.15) return false;
      p.y=Math.min(ground(p.x,p.z),Math.min(...heights)+.09);
    }
  }
  if (p.bridgeLength) {
    const a=at(p.x,p.z,p.yaw,0,-p.bridgeLength/2),b=at(p.x,p.z,p.yaw,0,p.bridgeLength/2);
    const first=ground(...a),last=ground(...b);
    p.y=(first+last)/2+(p.sy-1)*3.8;
    p.sy=(last-first)/48;
  }
  return true;
}
function rampSurface(tile,r) {
  const {x,z,yaw,l,w,slope,lanes}=r.ramp,g=tile.height;
  const water=tile.water?.level(x,z),level=Number.isFinite(water)?water:g(x,z);
  const floor=(u,v)=>{const [a,b]=at(x,z,yaw,u,v);return Math.max(g(a,b)+.034,level+.09-v*slope);};
  const mesh=new MeshBuilder('recSurface'),n=Math.ceil(l/.72),grooves=[];
  const vtx=(u,v)=>{const p=at(x,z,yaw,u,v);return [p[0],floor(u,v),p[1]];};
  for (let i=0;i<n;i++) {
    const a=-.66*l+l*i/n,b=a+l/n;
    if (!owns(tile.bounds,...at(x,z,yaw,0,(a+b)/2))) continue;
    mesh.quad(vtx(-w/2,b),vtx(w/2,b),vtx(w/2,a),vtx(-w/2,a));
    // Narrow transverse grooves follow the ramp through the waterline.
    if (i>0) for (let lane=0;lane<lanes;lane++) {
      const u=-w/2+lane*w/lanes+.18,end=u+w/lanes-.36;
      const corners=[vtx(u,a+.04),vtx(end,a+.04),vtx(end,a),vtx(u,a)];
      grooves.push(mesh.count);corners.forEach(p=>p[1]+=.008);mesh.quad(...corners);
    }
  }
  const packet=mesh.packet();if (!packet) return null;
  Object.assign(packet,surfaceAttributes('concrete',mesh.count));
  for (const i of grooves) for (let k=i*3;k<(i+4)*3;k++) packet.color[k]*=.72;
  return packet;
}
export function assembleRural(tile,recipes) {
  const trees=(tile.lidar?.canopies ?? []).filter(t=>t.radius>1.6);
  const ramps=[],kept=recipes.map(r=>{
    const q={...r,pieces:r.pieces.map(p=>({...p})).filter(p=>prepare(tile,p,trees))};
    if (r.ramp) {const mesh=rampSurface(tile,r);if (mesh) ramps.push(mesh);}
    return q;
  });
  const out=assemble(kept,tile);
  for (const r of kept) for (const p of r.pieces) {
    if (p.burial) for (const u of [-p.burial,0,p.burial]) {const [x,z]=at(p.x,p.z,p.yaw,u,0);out.colliders.push({type:'prism',kind:p.kind,material:'stone',ring:rect(x,z,p.yaw,p.kind==='rural.familyRow'?1.4:.68,.36),y0:p.y-.14,y1:p.y+p.h});}
    if (p.trellisRows) for (const u of [-4.5,-1.5,1.5,4.5]) {
      const [x,z]=at(p.x,p.z,p.yaw,u*p.sx,0),y=p.y ?? tile.height(x,z);
      out.colliders.push({type:'prism',kind:'trellis',material:'wood',ring:rect(x,z,p.yaw,.35,p.sz),y0:y-.15,y1:y+p.sy});
    }
    if (p.bridgeLength) out.colliders.push({type:'prism',kind:'irrigation',material:'metal',ring:rect(p.x,p.z,p.yaw,.85,p.bridgeLength),y0:p.y+2.75-Math.abs(p.sy)*24,y1:p.y+3.92+Math.abs(p.sy)*24});
  }
  out.meshes.push(...ramps);return out;
}
