// Age on pavement: patches and sealed cracks on lots, joints in poured drives and forecourts.
import {roadLook} from '../../../core/roadlook.js';
import {hashPoint,rng} from '../../../core/rng.js';
import {anchorOf,toAnchor,fromAnchor} from '../../../core/anchor.js';
import {samples} from '../../../core/line.js';
import {orientedBox,frame as makeFrame} from '../../buildings/poly.js';

const PATCH=[.082,.082,.085],SEAL=[.05,.05,.052],JOINT=[.17,.165,.155],CELL=34;

export function paintWear(paint,plan,bounds,concrete=()=>false) {
  if (!plan) return;
  const seen=new Map(),a=anchorOf(plan.origin);
  for (const p of plan.stalls) {
    const k=toAnchor(p.x,p.z,a).map(v=>Math.floor(v/CELL)).join();
    if (!seen.has(k)) seen.set(k,p);
  }
  // One bay of some lots was cut and filled, or its cracks were sealed, squared to its rows.
  for (const [k,p] of seen) {
    const [i,j]=k.split(',').map(Number),r=rng(hashPoint(i*CELL,j*CELL,73)),[x,z]=fromAnchor((i+.2+r()*.6)*CELL,(j+.2+r()*.6)*CELL,a);
    const all=(list)=>list.every(([a,b])=>plan.open(a,b) && !concrete(a,b));
    if (r()<.16) {
      const w=1.2+r()*2.4,l=2+r()*5,at=(u,v)=>[x+p.ux*u+p.fx*v,z+p.uz*u+p.fz*v];
      if (all([at(0,0),at(l,0),at(l,w),at(0,w)])) paint.polygon([x,z],p.ux,p.uz,[[0,0],[l,0],[l,w],[0,w]],PATCH);
    }
    for (let n=0;n<2;n++) if (r()<.5) {
      let a=r()*6.28,px=x+(r()-.5)*20,pz=z+(r()-.5)*20;
      const line=[[px,pz]];
      for (let s=0;s<7;s++) {a+=(r()-.5)*.9;px+=Math.cos(a)*1.7;pz+=Math.sin(a)*1.7;line.push([px,pz]);}
      if (all(line)) paint.ribbon(line,0,.055,SEAL);
    }
  }
}

/** Joints across concrete drives and over forecourts. */
export function paintJoints(paint,drives,courts,onDrive,open) {
  paint.level='walk';
  if (!roadLook('worn')) for (const d of drives) {
    if (d.apron && d.street>=4.4 && d.edge?.curbed && d.at?.depth) {
      const {x,z,ux,uz,tx,tz,depth}=d.at,cross=Math.abs(tx*uz-tz*ux);
      // Saw cuts parallel to the actual curb, clipped to driveway surface.
      if (cross>.6) for (const a of [.18,depth-.08]) {
        const px=x-ux*a,pz=z-uz*a,w=d.street/(2*cross)-.1;
        let reach=0;
        while (reach+.2<=w && onDrive(px+tx*(reach+.2),pz+tz*(reach+.2)) &&
          onDrive(px-tx*(reach+.2),pz-tz*(reach+.2))) reach+=.2;
        if (reach>.8) paint.polygon([px,pz],tx,tz,[[-reach,-.016],[reach,-.016],[reach,.016],[-reach,.016]],JOINT);
      }
    }
    if (d.finish!=='concrete') continue;
    const half=Math.max(d.house,d.street)/2+.3;
    for (const p of samples(d.points,1)) {
      if (Math.round(p.s)%3 || p.s<.5) continue;
      // Only as far to each side as the drive runs here.
      let l=0,r=0;
      while (l<half && onDrive(p.x-p.dz*-(l+.2),p.z+p.dx*-(l+.2))) l+=.2;
      while (r<half && onDrive(p.x-p.dz*(r+.2),p.z+p.dx*(r+.2))) r+=.2;
      if (l+r>1.4) paint.polygon([p.x,p.z],p.dx,p.dz,[[-.011,-l],[.011,-l],[.011,r],[-.011,r]],JOINT);
    }
    if (d.house>4.4) for (const p of samples(d.points,1.5)) if (onDrive(p.x,p.z) && onDrive(p.x+p.dx*1.4,p.z+p.dz*1.4)) paint.polygon([p.x,p.z],p.dx,p.dz,[[0,-.01],[1.5,-.01],[1.5,.01],[0,.01]],JOINT);
  }
  paint.level=null;
  for (const c of courts) {
    const o=orientedBox(c.outer),f=makeFrame(o.cx,o.cz,o.angle);
    for (const [len,off,turn] of [[o.w,o.d,0],[o.d,o.w,1]]) for (let v=-off/2+3.7;v<off/2-1;v+=3.7) {
      const line=[];
      for (let u=-len/2+.2;u<=len/2-.2;u+=1.2) {const q=turn?f.world(v,u):f.world(u,v);if (open(...q)) line.push(q);}
      for (let i=1;i<line.length;i++) if (Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])<1.4) {
        const dx=(line[i][0]-line[i-1][0])/1.2,dz=(line[i][1]-line[i-1][1])/1.2;
        paint.polygon(line[i-1],dx,dz,[[0,-.012],[1.2,-.012],[1.2,.012],[0,.012]],JOINT);
      }
    }
  }
}
