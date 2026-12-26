// Ground nobody paves. A grey cliff, a scree or a cut reads as pavement from above, and now and then a map's outline of a lot runs up one.
// Judged by the slope of the ground round about, not at a spot: a loading bank or a kerbed step within a yard stays what it is.
import {insidePolygon} from '../../data/geography.js';
import {createGrid} from './raster.js';
import {boxSum} from './hard-read.js';

const STEP=4,REACH=3,OWN=.27,STEEP=.4,SHARE=.4; // metres a cell; cells round about; rise to the metre: at the spot, of a hillside; how much of what lies about is one
/** height(x,z) -> (x,z)=>is this a hillside; null where the whole box has none. */
export function hillsides(height,bounds) {
  if (!height) return null;
  const grid=createGrid(bounds.map((v,i)=>i<2?v-REACH*STEP:v+REACH*STEP),STEP,Float32Array),{cols,rows,bounds:[w,n]}=grid,h=new Float32Array((cols+1)*(rows+1));
  for (let r=0;r<=rows;r++) for (let c=0;c<=cols;c++) h[r*(cols+1)+c]=height(w+c*STEP,n+r*STEP);
  const steep=new Float32Array(cols*rows);
  let any=false;
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
    const o=r*(cols+1)+c,a=h[o],b=h[o+1],d=h[o+cols+1],e=h[o+cols+2],g=grid.data[r*cols+c]=Math.hypot(b+e-a-d,d+e-a-b)/(2*STEP);
    if (g>STEEP) {steep[r*cols+c]=1;any=true;}
  }
  if (!any) return null;
  const share=boxSum(steep,cols,rows,REACH),least=SHARE*(2*REACH+1)**2;
  any=false;
  const on=new Uint8Array(cols*rows);
  for (let o=0;o<on.length;o++) if (grid.data[o]>OWN && share[o]>=least) {on[o]=1;any=true;}
  if (!any) return null;
  return (x,z)=>{const c=Math.floor((x-w)/STEP),r=Math.floor((z-n)/STEP);return c>=0 && r>=0 && c<cols && r<rows && on[r*cols+c]===1;};
}
/** Does a mapped lot lie on a slope no car could stand on, taken over the whole of it? */
export function onSlope({outer,holes=[],box:[w,n,e,s]},height) {
  const step=Math.max(4,Math.sqrt((e-w)*(s-n))/12);
  let all=0,steep=0;
  for (let z=n+step/2;z<s;z+=step) for (let x=w+step/2;x<e;x+=step) {
    if (!insidePolygon(x,z,{outer,holes})) continue;
    const g=Math.hypot(height(x+5,z)-height(x-5,z),height(x,z+5)-height(x,z-5))/10;
    if (!Number.isFinite(g)) continue;
    all++;
    if (g>STEEP) steep++;
  }
  return all>2 && steep>all*.5;
}
/** Takes such lots off the map, for every kit alike. */
export function dropLots(vectors,height) {
  const gone=new Set((vectors.parkingFar ?? vectors.parking ?? []).filter(p=>p.outer && p.box && onSlope(p,height)));
  if (!gone.size) return vectors;
  for (const list of ['parking','parkingFar']) if (vectors[list]) vectors[list]=vectors[list].filter(p=>!gone.has(p));
  return vectors;
}
