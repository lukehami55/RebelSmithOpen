// How wide a walk of a campus, a hospital or a park is laid. The map seldom says; a crew that clears snow with a truck pours 2.4 m and more.
// The photograph chooses the size where a walk crosses lawn: its pale band against the green either side, measured at half the step between
// the two. One width to a stretch; a stretch looks a little way into the next, so that sizes do not jump.
import {lengthOf,pointAt,samples,slice} from '../../core/line.js';
import {pixelReader} from '../ground/pixels.js';

export const WIDTHS=[1.8,2.1,2.4,2.7,3,3.3,3.6,4.2,4.8,5.4,6];
const STRETCH=36,OVER=12,STEP=2,ACROSS=8,FINE=.25,LEAST=5,STEPS=30,SHADE=30;
// An edge is a ramp a metre and a half long in the picture; grass lies so much darker that half the brightness is a little outside the slab.
const BLUR=.5;
const USUAL={college:2.4,medical:2.4,park:2.4,school:1.8};
const mid=list=>list.sort((a,b)=>a-b)[list.length>>1];

/** {width, dark} of the pale band across a line at one spot, or null where the sides are not green or the band does not lie on the line. */
export function bandAt(read,{x,z,dx,dz}) {
  const n=Math.round(ACROSS/FINE),v=[];
  for (let j=-n;j<=n;j++) {const q=read(x-dz*j*FINE,z+dx*j*FINE);if (q===null) return null;v.push(q);}
  // The palest metre near the line, and what lies some way out on either side.
  let low=Infinity,k=0;
  for (let j=n-6;j<=n+6;j++) {const q=(v[j-1]+v[j]+v[j+1])/3;if (q<low) {low=q;k=j;}}
  const side=(from,to)=>mid(v.slice(from,to)),left=side(0,Math.round(n*.45)),right=side(v.length-Math.round(n*.45),v.length);
  const cross=(step,green)=>{
    const half=(low+green)/2;
    for (let j=k;j+step>=0 && j+step<v.length;j+=step) if (v[j+step]>half) return Math.abs(j+(half-v[j])/(v[j+step]-v[j] || 1)*step-k)*FINE;
    return null;
  };
  if (left-low<STEPS || right-low<STEPS) return null;
  const a=cross(-1,left),b=cross(1,right);
  return a===null || b===null?null:{width:a+b,dark:low};
}
/** Concrete is pale in every channel, grass and shade in one at most: the least of the three, turned over. (The infrared picture is the blurred one.) */
export const darkness=px=>(x,z)=>px.colour(x,z)?255-Math.min(px.r,px.g,px.b):null;
/** Stretches of a walk: [{points,half}], each decided from what lies along it alone, so every tile that lays it lays it the same. */
export function layWidths(points,groundAt,imagery,plain) {
  const length=lengthOf(points),n=Math.max(1,Math.round(length/STRETCH)),out=[],px=imagery && pixelReader(imagery),read=px && darkness(px);
  for (let i=0;i<n;i++) {
    const part=n>1?slice(points,length*i/n,length*(i+1)/n):points,list=[],m=pointAt(part,lengthOf(part)/2),look=n>1?slice(points,Math.max(0,length*i/n-OVER),Math.min(length,length*(i+1)/n+OVER)):points,usual=USUAL[groundAt(m.x,m.z)?.kind] ?? 0;
    if (px && usual) for (const p of samples(look,STEP)) {const b=bandAt(read,p);if (b) list.push(b);}
    // Under trees only a part of the slab is lit: what the sunny sections say counts.
    const sunny=list.length?list.map(b=>b.dark).sort((a,b)=>a-b)[list.length>>2]+SHADE:0,lit=list.filter(b=>b.dark<=sunny).map(b=>b.width);
    const w=lit.length>=LEAST?mid(lit)-BLUR:null,width=w===null?usual || 2*plain:WIDTHS.reduce((b,k)=>Math.abs(k-w)<Math.abs(b-w)?k:b),last=out.at(-1);
    if (last && last.half===width/2) last.points.push(...part.slice(1));else out.push({points:part.slice(),half:width/2,seen:w});
  }
  return out;
}
