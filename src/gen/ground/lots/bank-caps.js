// A broad bank narrows into a curved shoulder. Finish its paired heads
// together, with the nose returning along the last two dividers. Where
// the lot rim itself turns inward, close a single row with a shorter cap.
import {corners,collide} from './stalls.js';
import {project} from '../../../core/line.js';
import {insideAny} from './grid.js';
import {rectangle} from './storefront.js';

function cap(x,z,ux,uz,width,depth,lot) {
  const ring=[],r=Math.min(1.6,width*.48,depth*.48);
  for (let i=0;i<4;i++) {
    const u=(i===0 || i===3?1:-1)*(width/2-r),v=(i<2?1:-1)*(depth/2-r);
    for (let k=0;k<=4;k++) {
      const t=(4*i+k)*Math.PI/8,a=u+Math.cos(t)*r,b=v+Math.sin(t)*r;
      ring.push([x+a*ux-b*uz,z+a*uz+b*ux]);
    }
  }
  return {x,z,fx:-uz,fz:ux,width,depth,ring,lot,fill:'grass',planted:true};
}

// With staggered heads the shorter bank leaves an alcove. Return the
// kerb into it as a second convex piece sharing the flat back of the
// nose. The pavement union removes the seam before building the kerb.
function turnBack(nose,a,b,step) {
  const {ux,uz,head:[x,z]}=a;
  const sign=Math.sign((b.tail[1]-z)*ux-(b.tail[0]-x)*uz);
  const join=sign>0?nose.ring[9]:nose.ring[10];
  const height=sign*((join[1]-z)*ux-(join[0]-x)*uz);
  const at=(u,v)=>[join[0]+u*ux+sign*uz*(height-v),join[1]+u*uz-sign*ux*(height-v)];
  const ring=[join,at(0,.18)],r=Math.min(.85,step*.45);
  for (const side of [-1,1]) for (let k=0;k<=4;k++) {
    const t=(side<0?-.5:0)*Math.PI+k*Math.PI/8;
    ring.push(at(-step+r-r*Math.cos(t),(side<0?.18+r:height-r)+r*Math.sin(t)));
  }
  const [cx,cz]=at(-step/2,height/2);
  return {...nose,x:cx,z:cz,width:step,depth:height-.18,ring:sign>0?ring.reverse():ring,planted:false};
}

export function bankCaps(plan,lots,paths,open,clear) {
  const caps=[],{rows,stalls,islands}=plan;
  if (!rows.some(r=>r.aisle?.endsWith?.('|shoulder'))) return caps;
  const ends=rows.flatMap(row=>row.stalls.length<4?[]:[-1,1].map(sign=>{
    const p=row.stalls.at(sign<0?0:-1),[a,b,c,d]=corners(p);
    const [tail,head]=sign<0?[a,b]:[d,c];
    return {row,p,tail,head,ux:p.ux*sign,uz:p.uz*sign};
  }));
  const add=(q,join=null)=>{
    if (!open(q.x,q.z) || !q.ring.every(([x,z])=>clear(x,z) && open(x,z))) return false;
    if (stalls.some(p=>Math.hypot(q.x-p.x,q.z-p.z)<15 && collide(q.ring,corners(p)))) return false;
    if ([...islands,...caps,...plan.hatches,...(plan.walks ?? [])].some(i=>i!==join && collide(i.ring,q.ring))) return false;
    caps.push(q);
    return true;
  };
  for (const lot of lots) {
    const single=ends.filter(e=>e.row.aisle===lot.key+'|shoulder');
    if (!single.length) continue;
    const double=ends.filter(e=>e.row.lot?.startsWith(lot.key+'|') &&
      single.some(q=>Math.hypot(q.p.x-e.p.x,q.p.z-e.p.z)<30));
    for (const a of double) for (const b of double) {
      if (a===b || a.p.fx*b.p.fx+a.p.fz*b.p.fz>-.93 || a.ux*b.ux+a.uz*b.uz<.96) continue;
      const {ux,uz,head:[x,z]}=a,dx=x-b.head[0],dz=z-b.head[1];
      const step=dx*ux+dz*uz;
      if (step<0 || Math.abs(dx*uz-dz*ux)>1 || Math.hypot(dx,dz)>5) continue;
      for (const width of [3.6,2.5,1.6]) {
        const u=width/2+.22;
        const nose=cap(x+ux*u,z+uz*u,ux,uz,width,10.1,lot.key);
        if (!add(nose)) continue;
        if (step>=1.4) add(turnBack(nose,a,b,step),nose);
        break;
      }
    }
    for (const e of single) {
      const {ux,uz,tail,head}=e;
      const x=(head[0]+tail[0])/2,z=(head[1]+tail[1])/2;
      // A footway terminating in the aisle needs a flush passage beside
      // the last divider. Follow its bearing through the entire bay.
      for (const p of paths) {
        if (p.bridge || p.tunnel || p.points.length<2) continue;
        const h=project(p.points,x+ux*1.5,z+uz*1.5);
        if (h.distance>1.2 || Math.abs(h.dx*ux+h.dz*uz)>.35 ||
            Math.min(...[p.points[0],p.points.at(-1)].map(([a,b])=>Math.hypot(a-tail[0],b-tail[1])))>4) continue;
        const walk=rectangle(h.x,h.z,h.dx,h.dz,5.4,1.8);
        if (!open(h.x,h.z) || stalls.some(s=>Math.hypot(s.x-h.x,s.z-h.z)<10 && collide(walk.ring,corners(s))) ||
            [...islands,...caps,...plan.hatches,...(plan.walks ?? [])].some(i=>collide(i.ring,walk.ring))) continue;
        (plan.walks??=[]).push(walk);
      }
      // The head steps back, but the aisle continues. A crossing takes
      // precedence over a raised return, including its receiving end.
      if (insideAny(lot.polys,head[0]+ux*3.5,head[1]+uz*3.5) ||
          !insideAny(lot.polys,tail[0]+ux*3.5,tail[1]+uz*3.5)) continue;
      const nearPath=paths.some(p=>!p.bridge && !p.tunnel && project(p.points,x,z).distance<12);
      if (!nearPath) continue;
      for (const width of [1.9,1.2]) {
        const u=width/2+.28;
        if (add(cap(x+ux*u,z+uz*u,ux,uz,width,4.65,lot.key))) break;
      }
    }
  }
  return caps;
}
