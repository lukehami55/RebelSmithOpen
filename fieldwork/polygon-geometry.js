import {ShapeUtils,Vector2} from '../vendor/three.module.js';

const vec=([x,z])=>new Vector2(x,z);
export function triangles(p) {
  const outer=p.outer.map(vec), holes=p.holes.map(h=>h.map(vec));
  const faces=ShapeUtils.triangulateShape(outer,holes);
  const points=[...outer,...holes.flat()];
  return faces.map(face=>face.map(i=>[points[i].x,points[i].y]));
}

export function clipRing(points, bounds) {
  let ring=points;
  for (const [axis,value,sign] of [[0,bounds[0],1],[0,bounds[2],-1],[1,bounds[1],1],[1,bounds[3],-1]]) {
    if (!ring.length) break;
    const result=[];
    let a=ring.at(-1), da=(a[axis]-value)*sign;
    for (const b of ring) {
      const db=(b[axis]-value)*sign;
      if ((da>=0)!==(db>=0)) {
        const t=da/(da-db), p=a.map((value,i)=>value+(b[i]-value)*t);
        p[axis]=value;
        result.push(p);
      }
      if (db>=0) result.push(b);
      a=b;
      da=db;
    }
    ring=result;
  }
  return ring;
}

export function segmentLimits(a,b,bounds) {
  let start=0,end=1;
  for (const [axis,min,max] of [[0,bounds[0],bounds[2]],[1,bounds[1],bounds[3]]]) {
    const step=b[axis]-a[axis];
    if (Math.abs(step)<1e-6) {
      if (a[axis]<min || a[axis]>=max) return null;
      continue;
    }
    const p=(min-a[axis])/step, q=(max-a[axis])/step;
    start=Math.max(start,Math.min(p,q));
    end=Math.min(end,Math.max(p,q));
  }
  return start<end ? [start,end] : null;
}
