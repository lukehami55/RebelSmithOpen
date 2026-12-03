import {contains} from '../../data/geography.js';
import {Sink} from '../buildings/mesh.js';
import {lettering} from '../buildings/signs.js';
import {assemble} from '../recreation/assemble.js';
import {at,ringOf} from './recipe.js';

function clear(tile,p) {
  const [[ax,az],[bx,bz]]=[at(p.x,p.z,p.yaw,0,-p.l*.45),at(p.x,p.z,p.yaw,0,p.l*.45)];
  const deck=p.key==='platform' || p.key==='island' || p.key==='ramp';
  const footprint=deck?[[ax,az],[p.x,p.z],[bx,bz]]:[[ax,az],[p.x,p.z],[bx,bz],...ringOf(p)];
  for (const [x,z] of footprint) {
    const s=tile.surfaceAt?.(x,z);
    if (s==='building' || s==='road' || s==='pool' || s==='water' && !p.water ||
      !p.station && !p.rail && /^(path|sidewalk|curb|ballast)$/.test(s ?? '')) return false;
  }
  return true;
}
function solid(sink,p,y) {
  if (p.detail) return;
  const block=(u,v,w,l,b,t)=>{
    const [x,z]=at(p.x,p.z,p.yaw,u,v);
    sink.colliders.push({type:'prism',kind:p.kind,material:p.station?'concrete':'metal',ring:ringOf({...p,x,z,w,l}),y0:y+b,y1:y+t});
  };
  if (p.key==='basinDeck') return block(0,0,p.w,p.l,-1.8,p.h);
  if (p.key==='canopy' || p.key==='pipeRack') {
    for (const v of [-.34,.34]) block(0,p.l*v,.23,.27,-.08,p.h-.25);
    block(0,0,p.w,p.l,p.h-.34,p.h);
  } else if (p.key==='portal' || p.key==='busBay') {
    for (const u of [-.45,.45]) for (const v of p.key==='portal'?[0]:[-.42,.42]) block(p.w*u,p.l*v,.34,.34,-.18,p.h);
  } else if (p.key==='crane') block(0,0,2,2,-.3,p.h);
  else if (p.key==='clarifier' || p.key==='digester') sink.colliders.push({type:'cylinder',kind:p.kind,material:'concrete',x:p.x,z:p.z,r:p.w*.5,y0:y-.5,y1:y+p.h});
  else if (p.key==='ramp') {
    for (let i=0;i<6;i++) block(0,p.l*((i+.5)/6-.5),p.w,p.l/6,-.25,p.h*(i+1)/6);
  } else if (p.key==='shelter') {
    block(p.w*.43,0,.10,p.l,-.12,p.h);block(0,0,p.w,p.l,p.h-.16,p.h);
  } else if (p.key==='stationSign') {
    for (const v of [-.38,.38]) block(0,p.l*v,.1,.1,-.16,p.h);
    block(0,0,p.w,p.l,p.h-.56,p.h);
  } else if (p.key!=='truck') block(0,0,p.w,p.l,p.rail?1.05:-.12,p.h*(p.stack ?? 1));
}
export function assembleIndustry(tile,parts,fences=[]) {
  const sink=new Sink(),height=tile.height ?? tile.rawHeight,counts={},clearance=new Map();
  for (const p of parts) {
    if (!contains(tile.bounds,p.x,p.z)) continue;
    const owner=p.basePart ?? p;
    if (!clearance.has(owner)) clearance.set(owner,clear(tile,owner));
    if (!clearance.get(owner)) continue;
    const water=p.water && tile.surfaceAt?.(p.x,p.z)==='water'?tile.waterLevel?.(p.x,p.z):null;
    let base=Number.isFinite(water)?water-.31:height(p.x,p.z),sy=p.sy;
    if (owner.graded) {
      const d=owner.l*.32,a=height(...at(owner.x,owner.z,owner.yaw,0,-d)),b=height(...at(owner.x,owner.z,owner.yaw,0,d));
      const slope=(b-a)/(2*d);
      if (Math.abs(slope)>.09) continue;
      const v=(p.x-owner.x)*Math.sin(owner.yaw)+(p.z-owner.z)*Math.cos(owner.yaw);
      base=(a+b)/2+v*slope;if (p.graded) sy=slope*p.sz;
    }
    const y=(p.y ?? base)+(p.dy ?? 0);
    if (!Number.isFinite(y)) continue;
    sink.instance(p.kind,p.x,y,p.z,p.yaw,p.sx,sy,p.sz,p.variant,p.tint);
    solid(sink,p,y);counts[p.key]=(counts[p.key] ?? 0)+1;
    if (p.key==='stationSign' && p.name) for (const s of [-1,1]) {
      const face=(u,h,d)=>{const [x,z]=at(p.x,p.z,p.yaw,s*(.082+d),-s*u);return [x,y+h,z];};
      lettering(sink,face,0,1.99,.24,p.name,[.83,.84,.81],2.31,.002,.059);
    }
  }
  const out=sink.output();
  if (fences.length) {
    const fence=assemble([{id:'switchyard',kind:'industry',fences,paint:[],pieces:[]}],tile);
    out.meshes.push(...fence.meshes);out.instances.push(...fence.instances);out.colliders.push(...fence.colliders);
  }
  return {...out,meta:{counts}};
}
