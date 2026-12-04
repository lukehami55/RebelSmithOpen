// Read: where a mapped outline really lies. Outlines are traced by hand over old photographs and are often a few metres off what
// the survey shows now. The outline is kept in shape and slid, a metre at a time and then finer, to where its inside is most alike
// and least like a ring of ground just outside it. Only a clear gain moves it; the same outline over the same picture moves alike
// in every tile.
import {boundsOf,grow,insideShape} from './geometry.js';
import {oncePerPicture} from '../ground/pixels.js';

const shiftRing=(ring,dx,dz)=>ring.map(([x,z])=>[x+dx,z+dz]);

function samples(shape,step) {
  const [x0,z0,x1,z1]=boundsOf(shape.outer),inside=[],ring=[],edge=grow(shape,1.6)[0]?.outer ?? shape.outer;
  for (let z=z0+step/2;z<z1;z+=step) for (let x=x0+step/2;x<x1;x+=step) if (insideShape(x,z,shape)) inside.push([x,z]);
  for (let i=0;i<edge.length;i++) {
    const a=edge[i],b=edge[(i+1)%edge.length],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step));
    for (let k=0;k<n;k++) ring.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);
  }
  return {inside,ring};
}

/** {dx,dz,gain} that best fits the outline to the picture, within `reach` metres; {0,0,0} when nothing is clearly better. */
export function fitShift(tile,id,shape,reach=6) {
  if (!tile.imagery) return {dx:0,dz:0,gain:0};
  const [x0,z0,x1,z1]=boundsOf(shape.outer),box=[x0-reach-3,z0-reach-3,x1+reach+3,z1+reach+3];
  return oncePerPicture(tile.imagery,`shift ${id} ${shape.outer.length} ${shape.outer[0]}`,box,()=>{
    const area=(x1-x0)*(z1-z0),step=Math.max(.8,Math.sqrt(area)/18),{inside,ring}=samples(shape,step),c=[0,0,0];
    if (inside.length<12) return {dx:0,dz:0,gain:0};
    const look=(list,dx,dz)=>list.map(([x,z])=>tile.imagery.color(x+dx,z+dz,c)?[c[0],c[1],c[2],(tile.imagery.ndvi(x+dx,z+dz) ?? 0)*200]:null).filter(Boolean);
    const score=(dx,dz)=>{
      const a=look(inside,dx,dz),b=look(ring,dx,dz);
      if (a.length<inside.length*.8 || b.length<ring.length*.8) return -Infinity;
      const mid=[0,1,2,3].map(k=>a.map(p=>p[k]).sort((p,q)=>p-q)[a.length>>1]),d=p=>Math.hypot(p[0]-mid[0],p[1]-mid[1],p[2]-mid[2],p[3]-mid[3]);
      const din=a.reduce((s,p)=>s+d(p),0)/a.length,dout=b.reduce((s,p)=>s+d(p),0)/b.length;
      return dout-din;
    };
    const here=score(0,0);
    let best={dx:0,dz:0,s:here};
    for (let dz=-reach;dz<=reach;dz+=1) for (let dx=-reach;dx<=reach;dx+=1) {const s=score(dx,dz);if (s>best.s) best={dx,dz,s};}
    for (const d of [.5,.25]) {const o=best;for (const [a,b] of [[d,0],[-d,0],[0,d],[0,-d]]) {const s=score(o.dx+a,o.dz+b);if (s>best.s) best={dx:o.dx+a,dz:o.dz+b,s};}}
    // A move must buy a clear gain over the outline as mapped.
    return best.s>here*1.15+4?{dx:best.dx,dz:best.dz,gain:best.s-here}:{dx:0,dz:0,gain:0};
  });
}

/** The outline moved to where the picture puts it. */
export function fitted(tile,p,reach) {
  const {dx,dz}=fitShift(tile,`${p.kind}:${p.id}`,{outer:p.outer,holes:p.holes ?? []},reach);
  if (!dx && !dz) return p;
  const outer=shiftRing(p.outer,dx,dz),holes=(p.holes ?? []).map(h=>shiftRing(h,dx,dz));
  return {...p,outer,holes,box:boundsOf(outer),shifted:[dx,dz]};
}
