import {offsetLine,samples,slice} from '../../core/line.js';

// The centre refuge displaces opposing lanes only over the tapered entry throat.
export function flareAt(e,s) {
  const distance=Math.min(e.flareA?s:Infinity,e.flareB?e.length-s:Infinity);
  const t=Math.max(0,1-distance/Math.min(24,e.length*.65));
  return (e.oneway?.48:1.12)*t*t*(3-2*t);
}
export function laneLine(edge,points,offset,start=0,reverse=false) {
  if (edge.oneway || !edge.flareA && !edge.flareB) return offsetLine(points,offset);
  return samples(points,1.7).map(p=>{
    const s=start+p.s,r=offset+Math.sign(offset)*flareAt(edge,reverse?edge.length-s:s);
    return [p.x-p.dz*r,p.z+p.dx*r];
  });
}
export function flaredMouth(edge,end) {
  const line=end==='a'?edge.points:edge.points.toReversed(),reach=Math.min(24,edge.length*.65),left=[],right=[];
  for (const p of samples(slice(line,0,reach),1.5)) {
    const r=edge.half+flareAt(edge,end==='a'?p.s:edge.length-p.s);
    left.push([p.x+p.dz*r,p.z-p.dx*r]);right.push([p.x-p.dz*r,p.z+p.dx*r]);
  }
  return [...left,...right.reverse()];
}
