// How strongly the ground sends the laser's light back. The light is infrared and the laser's own: turf returns much of it and asphalt
// little, in the shade of a tree as in the sun, where a photograph shows both as one dark grey.
export const GLOW_STEP=2;
const LEAST=40;

/**
 * Mean strength of the ground returns in cells of 2 m, or null: {bounds,step,cols,rows,mean Uint16,seen Uint8}. Only pulses that met
 * nothing on their way: what comes through a crown has left most of its light there. Units differ from survey to survey, and every
 * flight line has its own gain: the lines are set to the one with most points by the cells both have seen. roofed(x,z): under a roof.
 */
export function groundGlow(points,box,roofed) {
  if (!points.it) return null;
  const [w,n,e,s]=box,cols=Math.ceil((e-w)/GLOW_STEP),rows=Math.ceil((s-n)/GLOW_STEP),size=cols*rows,lines=new Map();
  for (let i=0;i<points.n;i++) {
    const h=points.hag[i],x=points.x[i],z=points.z[i];
    if (points.nr[i]!==1 || !(h>-.35 && h<.35) || !points.it[i] || roofed(x,z)) continue;
    const c=Math.floor((x-w)/GLOW_STEP),r=Math.floor((z-n)/GLOW_STEP);
    if (c<0 || r<0 || c>=cols || r>=rows) continue;
    let line=lines.get(points.line[i]);
    if (!line) lines.set(points.line[i],line={sum:new Float64Array(size),seen:new Uint16Array(size),n:0});
    line.sum[r*cols+c]+=points.it[i];line.seen[r*cols+c]++;line.n++;
  }
  const [first,...rest]=[...lines].sort((a,b)=>b[1].n-a[1].n || a[0]-b[0]).map(l=>l[1]);
  if (!first) return null;
  const sum=first.sum.slice(),seen=first.seen.slice();
  for (const line of rest) {
    const ratio=[];
    for (let o=0;o<size;o++) if (line.seen[o] && first.seen[o]) ratio.push(first.sum[o]/first.seen[o]/(line.sum[o]/line.seen[o]));
    if (ratio.length<LEAST) continue;
    const gain=ratio.sort((a,b)=>a-b)[ratio.length>>1];
    for (let o=0;o<size;o++) {sum[o]+=line.sum[o]*gain;seen[o]+=line.seen[o];}
  }
  const mean=new Uint16Array(size),count=new Uint8Array(size);
  for (let o=0;o<size;o++) if (seen[o]) {mean[o]=Math.max(1,Math.min(65535,Math.round(sum[o]/seen[o])));count[o]=Math.min(255,seen[o]);}
  return {bounds:box,step:GLOW_STEP,cols,rows,mean,seen:count};
}
