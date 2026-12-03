import {Build,COLOURS,PATTERN} from '../recreation/builder.js';
import {contains,overlaps} from '../../data/geography.js';
import {samples} from '../../core/line.js';
import {boundsOf,insideShape,ringDistance} from '../recreation/geometry.js';
import {Sink} from '../buildings/mesh.js';
import {lettering} from '../buildings/signs.js';
import {assemble} from '../recreation/assemble.js';
import {spaceOf} from '../../world/clearance.js';
import {at,ringOf} from './recipe.js';

// A yard's service lanes are often drawn across pavement the kit fills: nothing is stood in one.
function inLane(tile,p) {
  const ring=ringOf(p),box=boundsOf(ring),shape={outer:ring,holes:[]};
  for (const e of tile.network?.edges ?? []) {
    if (e.bridge || !overlaps(e.box,box,2)) continue;
    for (const q of samples(e.points,1.6)) {
      if (q.x<box[0]-1.2 || q.x>box[2]+1.2 || q.z<box[1]-1.2 || q.z>box[3]+1.2) continue;
      if (insideShape(q.x,q.z,shape) || ringDistance(q.x,q.z,ring)<1.1) return true;
    }
  }
  return false;
}
// What stands on the yard is on record before anything later is put there; parts of one yard were fitted to each other.
const YARD='industry',LOOSE=/^(dropLine|rtg|crane|conveyor|platform|island|ramp|canopy|shelter|basinDeck|clarifier|aeration|digester|pile|windrow)$/;
const footOf=p=>({x:p.x,z:p.z,ux:Math.sin(p.yaw),uz:Math.cos(p.yaw),hu:p.l/2,hv:p.w/2});
function clear(tile,p,space) {
  if (p.key==='dropLine') return true;
  if ((p.slot || /^(busBay|breaker|switchBank|portal|transformer|controlHouse|mast|padGear)$/.test(p.key)) && inLane(tile,p)) return false;
  if (!p.rail && !p.station && !LOOSE.test(p.key) && space.blocker(p.slot?'stand':'equipment',footOf(p),{owner:YARD,y1:p.h,...(p.slot?{}:{road:.3,soft:0,on:['court','ground','hard','gravel','dirt']})})) return false;
  if (p.key==='rtg') return ringOf(p).every(([x,z])=>!['water','building'].includes(tile.surfaceAt?.(x,z)));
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
  // Every box of a stack has a body of its own.
  if (p.detail && p.key!=='container') return;
  const block=(u,v,w,l,b,t)=>{
    const [x,z]=at(p.x,p.z,p.yaw,u,v);
    sink.colliders.push({type:'prism',kind:p.kind,material:p.station?'concrete':'metal',ring:ringOf({...p,x,z,w,l}),y0:y+b,y1:y+t});
  };
  if (p.key==='pile' || p.key==='windrow') {
    for (let i=0;i<5;i++) {
      const r=(1-i/5)*.50,c=p.key==='windrow'?.6:1;
      const ring=Array.from({length:12},(_,j)=>{const a=j*Math.PI/6;return at(p.x,p.z,p.yaw,p.w*r*Math.cos(a),
        p.l*(r*c*Math.sin(a)+(1-c)*Math.sign(Math.sin(a))*.5));});
      sink.colliders.push({type:'prism',kind:p.kind,ring,y0:y+p.h*i/5-.2,y1:y+p.h*(i+1)/5,material:'stone'});
    }
    return;
  }
  if (p.key==='rtg') {
    for (const u of [-.45,.45]) for (const v of [-.46,.46]) block(u*p.w,v*p.l,2,4,-.18,p.h);
    return;
  }
  if (p.key==='aeration') {
    for (const side of [-1,1]) {block(side*p.w*.486,0,p.w*.025,p.l,-2.3,.4);block(0,side*p.l*.494,p.w,.33,-2.3,.4);}
    for (const v of [-.25,0,.25]) block(0,p.l*v,p.w,.4,.25,.52);
    return;
  }
  if (p.key==='clarifier') {
    for (let i=0;i<24;i++) {
      const a=2*Math.PI*i/24,b=a+2*Math.PI/24,ring=[[a,.5],[b,.5],[b,.477],[a,.477]].map(([t,r])=>at(p.x,p.z,p.yaw,Math.sin(t)*p.w*r,Math.cos(t)*p.l*r));
      sink.colliders.push({type:'prism',kind:p.kind,ring,y0:y-2,y1:y+.39,material:'concrete'});
    }
    block(0,p.l*.24,1,p.l*.5,1.42,1.64);return;
  }
  if (p.key==='basinDeck') return block(0,0,p.w,p.l,-1.8,p.h);
  if (p.key==='canopy' || p.key==='pipeRack') {
    for (const v of [-.34,.34]) block(0,p.l*v,.23,.27,-.08,p.h-.25);
    block(0,0,p.w,p.l,p.h-.34,p.h);
  } else if (p.key==='portal' || p.key==='busBay') {
    for (const u of [-.45,.45]) for (const v of p.key==='portal'?[0]:[-.42,.42]) block(p.w*u,p.l*v,.34,.34,-.18,p.h);
  } else if (p.key==='crane') block(0,0,2,2,-.3,p.h);
  else if (p.key==='digester') sink.colliders.push({type:'cylinder',kind:p.kind,material:'concrete',x:p.x,z:p.z,r:p.w*.5,y0:y-.5,y1:y+p.h});
  else if (p.key==='ramp') {
    for (let i=0;i<6;i++) block(0,p.l*((i+.5)/6-.5),p.w,p.l/6,-.25,p.h*(i+1)/6);
  } else if (p.key==='shelter') {
    block(p.w*.43,0,.10,p.l,-.12,p.h);block(0,0,p.w,p.l,p.h-.16,p.h);
  } else if (p.key==='stationSign') {
    for (const v of [-.38,.38]) block(0,p.l*v,.1,.1,-.16,p.h);
    block(0,0,p.w,p.l,p.h-.56,p.h);
  } else if (p.key!=='truck') block(0,0,p.w,p.l,p.rail?p.key==='container'?0:1.05:p.dy?0:-.12,p.h);
}
export function assembleIndustry(tile,parts,fences=[]) {
  const sink=new Sink(),height=tile.height ?? tile.rawHeight,counts={},clearance=new Map(),space=spaceOf(tile);
  for (const p of parts) {
    const owner=p.basePart ?? p;
    if (!contains(tile.bounds,p.x,p.z) && !space.known(owner.x,owner.z)) continue;
    if (!clearance.has(owner)) {
      const free=clear(tile,owner,space);
      clearance.set(owner,free);
      if (free && !owner.rail && !owner.detail) {
        if (owner.key==='rtg') {for (const u of [-.45,.45]) for (const v of [-.46,.46]) {const [x,z]=at(owner.x,owner.z,owner.yaw,u*owner.w,v*owner.l);space.claim('equipment',{x,z,r:2.1},{id:'rtg',owner:YARD,y1:owner.h});}}
        else space.claim(owner.slot?'stand':owner.station?'equipment':'equipment',owner.key==='crane'?{x:owner.x,z:owner.z,r:1.6}:footOf(owner),{id:owner.key,owner:YARD,y1:owner.key==='canopy'?1:owner.h});
      }
    }
    if (!contains(tile.bounds,p.x,p.z) || !clearance.get(owner)) continue;
    const water=p.water && tile.surfaceAt?.(p.x,p.z)==='water'?tile.waterLevel?.(p.x,p.z):null;
    let base=Number.isFinite(water)?water-.31:height(p.x,p.z),sy=p.sy;
    if (owner.graded) {
      const d=owner.l*.32,a=height(...at(owner.x,owner.z,owner.yaw,0,-d)),b=height(...at(owner.x,owner.z,owner.yaw,0,d));
      const slope=(b-a)/(2*d);
      if (Math.abs(slope)>.09) continue;
      const v=(p.x-owner.x)*Math.sin(owner.yaw)+(p.z-owner.z)*Math.cos(owner.yaw);
      base=(a+b)/2+v*slope;if (p.graded) sy=slope*p.sz;
    }
    if (p.key==='dropLine' && p.from) {
      const a=height(...p.from)+p.rim,b=height(...p.to)+p.attachment;
      base=(a+b)/2;sy=(b-a)/36;
    }
    const y=(p.y ?? base)+(p.dy ?? 0);
    if (!Number.isFinite(y)) continue;
    sink.instance(p.kind,p.x,y,p.z,p.yaw,p.sx,sy,p.sz,p.variant,p.tint);
    const from=sink.colliders.length;
    solid(sink,p,y);
    // What falls together has one name.
    for (const c of sink.colliders.slice(from)) c.id=`i:${owner.key}:${Math.round(owner.x*10)},${Math.round(owner.z*10)}${p.key==='container' && p.dy?`,${Math.round(p.dy)}`:''}`;
    counts[p.key]=(counts[p.key] ?? 0)+1;
    if (p.key==='stationSign' && p.name) for (const s of [-1,1]) {
      const face=(u,h,d)=>{const [x,z]=at(p.x,p.z,p.yaw,s*(.082+d),-s*u);return [x,y+h,z];};
      lettering(sink,face,0,1.99,.24,p.name,[.83,.84,.81],2.31,.002,.059);
    }
  }
  const out=sink.output();
  if (fences.length) {
    for (const f of fences) f.spans=f.spans.filter(({a,b})=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return l>.05 && !space.blocker('fence',{x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,ux:(b[0]-a[0])/l,uz:(b[1]-a[1])/l,hu:l/2,hv:.06},{owner:YARD});});
    const fence=assemble([{id:'switchyard',kind:'industry',fences,paint:[],pieces:[]}],tile);
    const wire=new Build(220);
    for (const f of fences) for (const {a,b} of f.spans) {
      const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
      if (!contains(tile.bounds,x,z) || /road|driveway/.test(tile.surfaceAt?.(x,z) ?? '')) continue;
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(a[1]-b[1])/len,nz=(b[0]-a[0])/len;
      const end=(q,t)=>[q[0]+nx*t*.24,height(...q)+f.height+t*.31,q[1]+nz*t*.24];
      wire.bar(end(a,0),end(a,1.1),.021,COLOURS.galv,PATTERN.metal);
      for (const t of [.35,.68,1]) wire.bar(end(a,t),end(b,t),.012,COLOURS.galv,PATTERN.metal);
      const mid=end([x,z],.7);wire.bar([mid[0]-.055,mid[1]-.065,mid[2]],[mid[0]+.055,mid[1]+.065,mid[2]],.012,COLOURS.galv,PATTERN.metal);
    }
    const strands=wire.packet('recBuild');if (strands) out.meshes.push(strands);
    out.meshes.push(...fence.meshes);out.instances.push(...fence.instances);out.colliders.push(...fence.colliders);
  }
  return {...out,meta:{counts}};
}
