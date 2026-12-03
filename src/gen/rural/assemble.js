import {gradeAlong} from '../buildings/site.js';
import {drapeRunway,runwayHeight} from './runway-paint.js';
import {Paint} from '../recreation/builder.js';
import {MeshBuilder} from '../../core/packets.js';
import {assemble,surfaceAttributes} from '../recreation/assemble.js';
import {at,owns,rect} from './layout.js';


const plotPoint=(p,u)=>p.kind==='rural.veteranRow'?at(p.x,p.z,p.yaw,0,u):at(p.x,p.z,p.yaw,u,0);
function prepare(tile,p,trees) {
  if (!owns(tile.bounds,p.x,p.z)) return false;
  const ground=tile.height ?? tile.rawHeight;
  if (p.binRing) p.y=gradeAlong(tile,p.binRing).lo;
  if (p.waterBase) {
    const water=tile.water?.level(p.x,p.z);
    p.y=Number.isFinite(water)?Math.max(ground(p.x,p.z)-(p.h ?? .4)*.4,water):ground(p.x,p.z);
  }
  if (p.margin || p.aircraft) {
    const pts=p.burial?p.burial.map(u=>plotPoint(p,u)):p.foot?[...rect(p.x,p.z,p.yaw,...p.foot),[p.x,p.z]]:[[p.x,p.z]];
    for (const [x,z] of pts) {
      const surface=tile.surfaceAt?.(x,z) ?? 'ground';
      if (p.aircraft || p.onPad) {if (!['court','ground','parking'].includes(surface)) return false;}
      else if (surface!=='ground' || (tile.clearance?.(x,z) ?? 20)<p.margin) return false;
    }
    if (p.burial) {
      if (pts.some(([x,z])=>trees.some(t=>Math.abs(t.x-x)<Math.max(.32,t.radius*.12) && Math.hypot(t.x-x,t.z-z)<Math.max(.32,t.radius*.12)))) return false;
      const h=pts.map(q=>ground(...q));
      if (h.length>1) {
        const rise=h.at(-1)-h[0];
        if (h.some((y,i)=>Math.abs(y-h[0]-rise*i/(h.length-1))>.12)) return false;
        p.sy=rise/((h.length-1)*2.35);p.y=h[0]+rise/2;
      } else p.y=h[0];
    }
    if (p.foot && !p.aircraft && !p.onPad) {
      const heights=pts.map(([x,z])=>ground(x,z)),spread=Math.max(...heights)-Math.min(...heights);
      if (p.trellisRows || !p.open) {if (spread>Math.max(.75,p.sy ?? .65)*1.5) return false;}
      p.y=ground(p.x,p.z);
      if (p.rowBundle) {
        for (const v of [-.5,.5]) if (!['ground',undefined].includes(tile.surfaceAt?.(...at(p.x,p.z,p.yaw,0,p.sz*v)))) return false;
        const a=ground(...at(p.x,p.z,p.yaw,0,-p.sz/2)),b=ground(...at(p.x,p.z,p.yaw,0,p.sz/2));
        p.y=(a+b)/2;p.extra=(b-a)/Math.max(.01,p.sy);
      }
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
  // The launch is a walkable slab in the surface index. Bring its approach
  // flush with the lot, then carry the concrete over the lot's perimeter kerb
  // and below the waterline. The upper and lower joins taper over three metres.
  const floor=(u,v)=>{
    const [a,b]=at(x,z,yaw,u,v),dry=Math.max(0,Math.min(1,(v+.66*l)/3,(3-v)/3));
    return Math.max(g(a,b)+.034+.23*dry,level+.09-v*slope);
  };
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
  const runway=tile.field?new Paint({...tile,height:(x,z)=>runwayHeight(tile,x,z)},.035):null;
  const ramps=[],kept=recipes.map(r=>{
    const pieces=[];
    for (const original of r.pieces) {
      const p={...original};
      if (prepare(tile,p,trees)) pieces.push(p);
      else if (p.kind==='rural.veteranRow') for (const u of p.burial) {
        const [x,z]=plotPoint(p,u),stone={...p,x,z,yaw:p.yaw+Math.PI/2,kind:'rural.veteranTablet',sx:1,sy:1,sz:1,burial:[0]};
        if (prepare(tile,stone,trees)) pieces.push(stone);
      }
    }
    const q={...r,pieces};
    if(runway && r.kind==='runway'){for(const item of drapeRunway(r.paint,tile))runway.add(item);q.paint=[];}
    if (r.ramp) {const mesh=rampSurface(tile,r);if (mesh) ramps.push(mesh);}
    return q;
  });
  const out=assemble(kept,tile),ink=runway?.packet();if(ink)out.meshes.push(ink);
  // Wide airport markings already span many pixels. Preserve their surveyed
  // width in both orthographic overhead views and perspective cockpit views.
  for (const mesh of out.meshes) if (mesh.material==='recPaint') {
    const side=mesh.extra.aSide.array;
    for (let i=2;i<side.length;i+=3) if (Math.abs(side[i])>=.2) side[i]=0;
  }
  for (const r of kept) for (const p of r.pieces) {
    if (p.burial) for (const u of p.burial) {
      const [x,z]=plotPoint(p,u),row=p.kind==='rural.veteranRow',y=row?p.y+u*p.sy/p.sz:p.y;
      out.colliders.push({type:'prism',kind:p.kind,material:'stone',ring:rect(x,z,p.yaw+(row?Math.PI/2:0),p.kind==='rural.family'?1.4:p.kind.includes('veteran')?.33:.68,p.kind.includes('veteran')?.10:.36),y0:y-.14,y1:y+p.h});
    }
    if (p.trellisRows) for (const u of p.trellisRows===1?[0]:[-4.5,-1.5,1.5,4.5]) {
      const [x,z]=at(p.x,p.z,p.yaw,u*p.sx,0),y=p.y ?? tile.height(x,z);
      out.colliders.push({type:'prism',kind:'trellis',material:'wood',ring:rect(x,z,p.yaw,.35,p.sz),y0:y-.15,y1:y+p.sy});
    }
    if (p.bridgeLength) out.colliders.push({type:'prism',kind:'irrigation',material:'metal',ring:rect(p.x,p.z,p.yaw,.85,p.bridgeLength),y0:p.y+2.75-Math.abs(p.sy)*24,y1:p.y+3.92+Math.abs(p.sy)*24});
  }
  out.meshes.push(...ramps);return out;
}
