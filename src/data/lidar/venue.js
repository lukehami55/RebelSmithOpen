// The survey of a whole stadium: heights of the highest and the lowest returns on a lattice. A bowl is wider than a tile and what a tile
// reads of its buildings ends a little past its edge, so the tile that builds it asks for the rest here (gen/venues).
import {gatherPoints} from './points.js';

const STEP=1.5;
/** decoded: nodes over the box; datum: how the tile's own points were brought to its ground. -> {x0,z0,step,cols,rows,top,low,hard} */
export function venueCells(decoded,frame,box,datum) {
  const points=gatherPoints(decoded,frame,box),[w,n,e,s]=box,cols=Math.ceil((e-w)/STEP),rows=Math.ceil((s-n)/STEP),shift=Number.isFinite(datum.offset)?datum.offset:0;
  if (points.n<400) return null;
  const top=new Float32Array(cols*rows).fill(NaN),low=new Float32Array(cols*rows).fill(NaN);
  for (let i=0;i<points.n;i++) {
    if (points.cls[i]===7 || points.cls[i]>=13 && points.cls[i]<=16) continue;
    const k=Math.min(rows-1,Math.floor((points.z[i]-n)/STEP))*cols+Math.min(cols-1,Math.floor((points.x[i]-w)/STEP)),y=points.y[i]*datum.unit-shift;
    if (!(y<=top[k])) top[k]=y;
    if (!(y>=low[k])) low[k]=y;
  }
  return {x0:w,z0:n,step:STEP,cols,rows,top,low};
}
