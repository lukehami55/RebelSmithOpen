// Openings: a fence a path runs up to has a gate there, or at least a gap. Works on planned runs: panels crossed by a path become one.
import {segmentDistance} from './geometry.js';

const CROSS=(a,b,c,d)=>{
  const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],k=r[0]*s[1]-r[1]*s[0];
  if (Math.abs(k)<1e-9) return false;
  const t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/k,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/k;
  return t>=0 && t<=1 && u>=0 && u<=1;
};

/** Panels of `run` that a path crosses or ends at are taken out and noted as openings. */
export function openRun(run,ways) {
  if (!ways.length) return run;
  const cut=new Set();
  run.spans.forEach(({a,b},i)=>{
    for (const p of ways) for (let k=1;k<p.points.length && !cut.has(i);k++) {
      if (CROSS(a,b,p.points[k-1],p.points[k])) cut.add(i);
      // A way that stops at the fence leads to a gate in it.
      else if ((k===1 && segmentDistance(...p.points[0],a,b)<1.1) || (k===p.points.length-1 && segmentDistance(...p.points[k],a,b)<1.1)) cut.add(i);
    }
  });
  if (!cut.size) return run;
  const spans=run.spans.filter((_,i)=>!cut.has(i)),gates=run.gates.concat([...cut].map(i=>({a:run.spans[i].a,b:run.spans[i].b,open:true}))),on=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02;
  return {...run,spans,gates,posts:run.posts.filter(p=>spans.some(s=>on(s.a,p) || on(s.b,p))).map(p=>gates.some(g=>on(g.a,p) || on(g.b,p))?[p[0],p[1],true]:p)};
}
export function openGates(recipes,paths) {
  for (const r of recipes) if (/diamond|court|rink|dogPark|cage|playground|fence/.test(r.kind)) r.fences=r.fences.map(run=>{
    let w=Infinity,n=Infinity,e=-Infinity,s=-Infinity;
    for (const {a,b} of run.spans) {w=Math.min(w,a[0],b[0]);e=Math.max(e,a[0],b[0]);n=Math.min(n,a[1],b[1]);s=Math.max(s,a[1],b[1]);}
    // Backstops and boards are not walked through.
    if (run.style==='backstop' || r.kind==='cage') return run;
    return openRun(run,paths.filter(p=>!p.bridge && !p.sidewalk && p.box[0]<e+2 && p.box[2]>w-2 && p.box[1]<s+2 && p.box[3]>n-2));
  }).filter(run=>run.spans.length);
}
