// Age on pavement: patches, sealed cracks and oil on lots, joints in poured drives and forecourts.
import {hashPoint,rng} from '../../../core/rng.js';
import {samples} from '../../../core/line.js';
import {orientedBox,frame as makeFrame} from '../../buildings/poly.js';

const PATCH=[.082,.082,.085],SEAL=[.05,.05,.052],OIL=[.085,.083,.08],JOINT=[.17,.165,.155],CELL=34;

export function paintWear(paint,plan,bounds,concrete=()=>false) {
  if (!plan) return;
  const seen=new Map();
  for (const p of plan.stalls) {
    const k=`${Math.floor(p.x/CELL)},${Math.floor(p.z/CELL)}`;
    if (!seen.has(k)) seen.set(k,p);
    if (!p.kind && hashPoint(p.x,p.z,71)%4===0 && !concrete(p.x,p.z)) {
      const r=rng(hashPoint(p.x,p.z,72)),f=-p.depth*.5+1.5+r()*.8,q=(r()-.5)*.5,a=.28+r()*.3,ring=[];
      for (let i=0;i<7;i++) ring.push([f+Math.cos(i*.9)*a*(.8+r()*.4),q+Math.sin(i*.9)*a*(.6+r()*.4)]);
      paint.polygon([p.x,p.z],p.fx,p.fz,ring,OIL);
    }
  }
  // One bay of some lots was cut and filled, or its cracks were sealed, squared to its rows.
  for (const [k,p] of seen) {
    const [i,j]=k.split(',').map(Number),r=rng(hashPoint(i*CELL,j*CELL,73)),x=(i+.2+r()*.6)*CELL,z=(j+.2+r()*.6)*CELL;
    const all=(list)=>list.every(([a,b])=>plan.open(a,b) && !concrete(a,b));
    if (r()<.34) {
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
  for (const d of drives) {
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
