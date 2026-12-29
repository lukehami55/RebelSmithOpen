// How wide a walk of a campus, a hospital or a park is laid. The map seldom says; a crew that clears snow with a truck pours 2.4 m and more.
// The photograph chooses the size where a walk crosses lawn: its pale band against the green either side, measured at half the step between
// the two. One width to a stretch; a stretch looks a little way into the next, so that sizes do not jump.
import {lengthOf,pointAt,samples,slice} from '../../core/line.js';
import {pixelReader} from '../ground/pixels.js';

export const WIDTHS=[1.8,2.1,2.4,2.7,3,3.3,3.6,4.2,4.8,5.4,6];
const STRETCH=36,OVER=12,STEP=3,ACROSS=8,FINE=.5,LEAST=4,STEPS=30,SHADE=30,END=5;
// An edge is a ramp a metre and a half long in the picture; grass lies so much darker that half the brightness is a little outside the slab.
const BLUR=.5;
const USUAL={college:2.4,medical:2.4,park:2.4,school:1.8};
// Where two walks run together the band of both is read: a little below the middle one is the walk's own.
const slim=list=>list.sort((a,b)=>a-b)[Math.floor(list.length*.35)];
const SPOTS=Math.round(ACROSS/FINE),SIDE=7,row=new Float64Array(2*SPOTS+1),few=new Float64Array(SIDE);
/** The middle one of the first or last few of the row. */
function lawn(from) {
  for (let i=0;i<SIDE;i++) {const q=row[from+i];let j=i;while (j>0 && few[j-1]>q) {few[j]=few[j-1];j--;}few[j]=q;}
  return few[SIDE>>1];
}
/** Metres from the palest spot to where the row climbs over `half`, going `step`; -1 where it does not. */
function edge(k,step,half) {
  for (let j=k;j+step>=0 && j+step<row.length;j+=step) if (row[j+step]>half) return ((j-k)*step+(half-row[j])/(row[j+step]-row[j] || 1))*FINE;
  return -1;
}

/** {width, dark} of the pale band across a line at one spot, or null where the sides are not green or the band does not lie on the line. */
export function bandAt(read,{x,z,dx,dz}) {
  // Read as far as it takes to say no: the middle and one side first, then the other side, then what lies between.
  const n=SPOTS,look=(a,b)=>{for (let j=a;j<=b;j++) {const q=read(x-dz*(j-n)*FINE,z+dx*(j-n)*FINE);if (q===null) return false;row[j]=q;}return true;};
  if (!look(n-4,n+4) || !look(0,SIDE-1)) return null;
  // The palest spot near the line, and what lies some way out on either side.
  let low=Infinity,k=0;
  for (let j=n-3;j<=n+3;j++) {const q=(row[j-1]+2*row[j]+row[j+1])/4;if (q<low) {low=q;k=j;}}
  const left=lawn(0);
  if (left-low<STEPS || !look(row.length-SIDE,row.length-1)) return null;
  const right=lawn(row.length-SIDE);
  if (right-low<STEPS || !look(SIDE,n-5) || !look(n+5,row.length-SIDE-1)) return null;
  const a=edge(k,-1,(low+left)/2),b=edge(k,1,(low+right)/2);
  return a<0 || b<0?null:{width:a+b,dark:low};
}
/** Concrete is pale in every channel, grass and shade in one at most: the least of the three, turned over. (The infrared picture is the blurred one.) */
export const darkness=px=>(x,z)=>px.colour(x,z)?255-Math.min(px.r,px.g,px.b):null;
/** Stretches of a walk: [{points,half}], each decided from what lies along it alone, so every tile that lays it lays it the same. */
export function layWidths(points,groundAt,imagery,plain) {
  const length=lengthOf(points),n=Math.max(1,Math.round(length/STRETCH)),out=[],px=imagery && pixelReader(imagery),read=px && darkness(px);
  for (let i=0;i<n;i++) {
    const part=n>1?slice(points,length*i/n,length*(i+1)/n):points,list=[],m=pointAt(part,lengthOf(part)/2),look=n>1?slice(points,Math.max(0,length*i/n-OVER),Math.min(length,length*(i+1)/n+OVER)):points,usual=USUAL[groundAt(m.x,m.z)?.kind] ?? 0;
    if (px && usual) for (const p of samples(look,STEP)) {
      // At its ends a walk opens into the next one, and is no wider for it.
      if (length>4*END && points.some((q,i)=>(i===0 || i===points.length-1) && Math.hypot(p.x-q[0],p.z-q[1])<END)) continue;
      const b=bandAt(read,p);if (b) list.push(b);
    }
    // Under trees only a part of the slab is lit: what the sunny sections say counts.
    const sunny=list.length?list.map(b=>b.dark).sort((a,b)=>a-b)[list.length>>2]+SHADE:0,lit=list.filter(b=>b.dark<=sunny).map(b=>b.width);
    const w=lit.length>=LEAST?slim(lit)-BLUR:null,width=w===null?usual || 2*plain:WIDTHS.reduce((b,k)=>Math.abs(k-w)<Math.abs(b-w)?k:b),last=out.at(-1);
    if (last && last.half===width/2) last.points.push(...part.slice(1));else out.push({points:part.slice(),half:width/2,seen:w});
  }
  return out;
}
