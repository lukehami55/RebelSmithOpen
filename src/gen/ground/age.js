// How worn pavement looks: one step of the kit's scale for each street and each mapped lot, read over the whole of it,
// eased together where they meet. Elsewhere the smooth field of the country round. No patch begins at a tile's edge.
import {overlaps} from '../../data/geography.js';
import {samples} from '../../core/line.js';
import {decide,evidenceOf} from '../../world/feature-evidence.js';
import {groundToneOf} from '../../world/evidence-ground.js';
import {readRoads,readingStretch} from '../roads/network.js';
import {corridor,fromRing} from './clip.js';
import {createGrid,fillPolygon} from './raster.js';

const STEP=2,PAD=20,LEVELS=[.14,.38,.62,.86],HALF={motorway:9,trunk:8,primary:8,secondary:7.5,tertiary:6.5,residential:5.5,unclassified:5.5,service:4};
const RANK=Object.fromEntries(Object.keys(HALF).map((name,i)=>[name,i]));
// Only four finishes are rendered. Counting their boundaries gives the
// same upper median as sorting every pixel, in constant space.
const bin=l=>l<97?0:l<122?1:l<147?2:3;
function middle(counts,n) {
  let k=n>>1;
  for (let i=0;i<3;i++) {
    if (k<counts[i]) return LEVELS[i];
    k-=counts[i];
  }
  return LEVELS[3];
}
const grey=(r,g,b)=>{const max=Math.max(r,g,b);return (max-Math.min(r,g,b))/Math.max(30,max)<.2;};

// A street's age is as fine as its photograph: the middle of its own readings, not one of four steps, so that no two streets of a town
// are quite alike and none is a step darker than the next for two shades of grey.
const levelOf=l=>Math.max(.08,Math.min(.92,.14+(l-85)*.0096));
function streetLevel(tile,road) {
  const {imagery}=tile,counts=new Uint16Array(256),c=[0,0,0];
  let n=0;
  for (const p of samples(readingStretch(road.read ?? road.points),4)) for (let o=-1.5;o<=1.5;o+=1.5) {
    if (!imagery.color(p.x-p.dz*o,p.z+p.dx*o,c)) continue;
    const l=c[0]*.3+c[1]*.59+c[2]*.11;
    if (l>55 && grey(c[0],c[1],c[2])) {counts[Math.min(255,l|0)]++;n++;}
  }
  if (n<=8) return null;
  let l=0;
  for (let k=n>>1;k>=counts[l];l++) k-=counts[l];
  // Grip and suspension read the same age. Keep this measurement
  // independent of any cosmetic finish on the street material.
  return decide(tile,'age',`${road.id}:${Math.round(road.box[0])},${Math.round(road.box[1])}`,levelOf(l));
}

/** Byte map of age over bounds at size^2. */
export function pavementAge(tile,bounds,size,aggregate=null) {
  const out=new Uint8Array(size*size).fill(120),{imagery,vectors}=tile;
  if (!imagery) return out;
  const area=bounds.map((v,i)=>i<2?v-PAD:v+PAD),grid=createGrid(area,STEP,Float32Array),{cols,rows,data,bounds:[w,n]}=grid,ground=groundToneOf(imagery),q={};
  // Start on the background reading and overwrite it with the measured
  // corridors and lots. This grid is also the first blur buffer.
  for (let r=0;r<rows;r+=4) for (let k=0;k<cols;k+=4) {
    const a=Math.max(.1,Math.min(.9,(ground(w+k*STEP,n+r*STEP,q).pave-72)/100));
    for (let j=r;j<Math.min(rows,r+4);j++) for (let i=k;i<Math.min(cols,k+4);i++) data[j*cols+i]=a;
  }
  const known=readRoads(vectors.roads,tile.padded);
  for (const road of vectors.roads.filter(r=>HALF[r.cls] && r.cls!=='service' && overlaps(r.box,area,12) && known.has(r)).sort((a,b)=>RANK[b.cls]-RANK[a.cls] || (String(a.id)<String(b.id)?-1:1))) {
    const v=streetLevel(tile,road);
    const through=aggregate && (road.cls==='motorway' || road.cls==='trunk') && !road.bridge && !road.tunnel;
    if (v==null && !through) continue;
    const rings=corridor(road.points,HALF[road.cls]+3,{cap:'butt'}).map(fromRing);
    if (v!=null) fillPolygon(grid,rings,v);
    if (through) fillPolygon(aggregate,rings,218);
  }
  const evidence=evidenceOf(tile);
  for (const lot of vectors.parking) {
    if (!overlaps(lot.box,area)) continue;
    const counts=[0,0,0,0];
    let count=0;
    for (const p of evidence.samples(lot,{inset:1.5})) if (p.l>50 && grey(p.r,p.g,p.b)) {counts[bin(p.l)]++;count++;}
    if (count<12) continue;
    fillPolygon(grid,[lot.outer,...(lot.holes ?? [])],decide(tile,'age',`${lot.id}:${Math.round(lot.box[0])},${Math.round(lot.box[1])}`,middle(counts,count)));
  }
  // Two pavements meet over a few metres.
  const a=data,b=new Float32Array(a.length);
  for (let pass=0;pass<2;pass++) {
    for (const [src,dst,dx,dz] of [[a,b,1,0],[b,a,0,1]]) for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
      let s=0;
      // Away from the edges no tap is held in: the same five, in the same order, without the clamps.
      const d=dx+dz*cols,o=r*cols+k;
      if (r-2*dz>=0 && r+2*dz<rows && k-2*dx>=0 && k+2*dx<cols) {s+=src[o-2*d];s+=src[o-d];s+=src[o];s+=src[o+d];s+=src[o+2*d];}
      else for (let t=-2;t<=2;t++) s+=src[Math.max(0,Math.min(rows-1,r+dz*t))*cols+Math.max(0,Math.min(cols-1,k+dx*t))];
      dst[o]=s/5;
    }
  }
  const cell=(bounds[2]-bounds[0])/size;
  for (let r=0;r<size;r++) for (let k=0;k<size;k++) {
    const u=(bounds[0]+(k+.5)*cell-w)/STEP-.5,v=(bounds[1]+(r+.5)*cell-n)/STEP-.5,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,o=j*cols+i;
    out[r*size+k]=Math.round(((a[o]*(1-f)+a[o+1]*f)*(1-g)+(a[o+cols]*(1-f)+a[o+cols+1]*f)*g)*255);
  }
  return out;
}
