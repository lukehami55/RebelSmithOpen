// Fence runs as data: a run is a list of evenly spaced posts and the panels between them.
import {lineDistance} from './geometry.js';

/** Panel length and look of every fence in the kits. */
export const FENCES={
  chain:{panel:3,height:1.2},
  wood:{panel:2.4,height:1.83},
  vinyl:{panel:2.4,height:1.83},
  picket:{panel:2.4,height:1.07},
  block:{panel:4.8,height:1.83},
  iron:{panel:2.4,height:1.37},
  rail:{panel:2.6,height:1.1},
  backstop:{panel:3,height:5.5},
  cage:{panel:3,height:3.6},
};

/**
 * points: polyline. gate {at 0..1 of the whole run, width}. skip(x,z) -> true leaves that panel out.
 * -> {style,height,colour,spans:[{a,b}] per panel,posts:[[x,z,terminal]],gates:[{a,b}]} or null.
 */
export function runFence({points,style='chain',height=FENCES[style].height,colour='galv',gate=null,skip=null,minimum=1.2}) {
  const spec=FENCES[style],spans=[],gates=[],ends=new Map();
  let total=0;
  const lengths=[];
  for (let i=1;i<points.length;i++) {const l=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);lengths.push(l);total+=l;}
  if (total<minimum) return null;
  const openAt=gate?[total*gate.at-gate.width/2,total*gate.at+gate.width/2]:null;
  const at=s=>{
    for (let i=0;i<lengths.length;i++) {
      if (s<=lengths[i] || i===lengths.length-1) {const t=lengths[i]?s/lengths[i]:0,a=points[i],b=points[i+1];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
      s-=lengths[i];
    }
    return points.at(-1);
  };
  // Corners and gate jambs are hard stops; panels divide evenly between them.
  const stops=[0];
  let run=0;
  for (let i=0;i<lengths.length-1;i++) {run+=lengths[i];stops.push(run);}
  stops.push(total);
  if (openAt && openAt[0]>.4 && openAt[1]<total-.4) stops.push(...openAt);
  stops.sort((a,b)=>a-b);
  for (let k=1;k<stops.length;k++) {
    const s0=stops[k-1],s1=stops[k],l=s1-s0;
    if (l<.15) continue;
    if (openAt && Math.abs(s0-openAt[0])<.01 && Math.abs(s1-openAt[1])<.01) {gates.push({a:at(s0),b:at(s1)});continue;}
    const n=Math.max(1,Math.round(l/spec.panel));
    for (let i=0;i<n;i++) {
      const a=at(s0+l*i/n),b=at(s0+l*(i+1)/n);
      if (skip?.((a[0]+b[0])/2,(a[1]+b[1])/2)) continue;
      spans.push({a,b,s:s0+l*i/n,terminalA:i===0,terminalB:i===n-1});
    }
  }
  if (!spans.length) return null;
  const note=(p,terminal)=>{const key=`${Math.round(p[0]*20)},${Math.round(p[1]*20)}`,e=ends.get(key);if (e) e[2]=e[2] || terminal;else ends.set(key,[p[0],p[1],terminal]);};
  spans.forEach((s,i)=>{
    const gapBefore=i===0 || spans[i-1].b[0]!==s.a[0] || spans[i-1].b[1]!==s.a[1],gapAfter=i===spans.length-1 || spans[i+1].a[0]!==s.b[0] || spans[i+1].a[1]!==s.b[1];
    note(s.a,s.terminalA || gapBefore);note(s.b,s.terminalB || gapAfter);
  });
  return {style,height,colour,spans,posts:[...ends.values()],gates};
}

/** A skip test: true within `reach` of any of these polylines. */
export const nearLines=(lines,reach)=>(x,z)=>lines.some(l=>lineDistance(x,z,l)<reach);
