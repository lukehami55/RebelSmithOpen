// What the pictures say of ground no map outlines: figures of each metre of it, over a near and a wide patch round it,
// measured against what this part of the picture calls pavement and turf. Cells the map accounts for, and shade, say nothing.
import {overlaps} from '../../data/geography.js';
import {groundToneOf} from '../../world/evidence-ground.js';
import {SALT,kindOf} from '../water/kinds.js';
import {createGrid,distanceTo,fillPolygon,sampler} from './raster.js';
import {metres} from './pixels.js';

export const NEAR=2,WIDE=8,LATTICE=8;
const BANDS=['l','ll','veg','warm','chroma','fresh'],MASKS=['work','home','field','wood','park'];
const ZONES={industrial:0,commercial:0,retail:0,railway:0,port:0,depot:0,garages:0,brownfield:0,construction:0,works:0,quarry:0,landfill:0,aerodrome:0,airport:0,military:0};
export const YARD=/^(industrial|port|depot|aerodrome|airport|works|quarry|landfill)$/;

/** Sums over a window of (2r+1)^2 cells. With every>1 only cells on that lattice (row and column multiples) are given. */
export function boxSum(src,cols,rows,r,every=1) {
  const tmp=new Float32Array(src.length),out=new Float32Array(src.length);
  for (let j=0;j<rows;j++) {
    const o=j*cols;
    let s=0;
    for (let k=0;k<Math.min(cols,r);k++) s+=src[o+k];
    for (let i=0;i<cols;i++) {if (i+r<cols) s+=src[o+i+r];if (i-r-1>=0) s-=src[o+i-r-1];tmp[o+i]=s;}
  }
  // A row at a time: every column keeps its own sum.
  const sum=new Float64Array(cols);
  if (every>1) {
    // Each column's sum is its own: the columns asked for, summed as they always are.
    for (let k=0;k<Math.min(rows,r);k++) for (let i=0,o=k*cols;i<cols;i+=every) sum[i]+=tmp[o+i];
    for (let j=0;j<rows;j++) {
      const o=j*cols;
      if (j+r<rows) for (let i=0,q=o+r*cols;i<cols;i+=every) sum[i]+=tmp[q+i];
      if (j-r-1>=0) for (let i=0,q=o-(r+1)*cols;i<cols;i+=every) sum[i]-=tmp[q+i];
      if (j%every===0) for (let i=0;i<cols;i+=every) out[o+i]=sum[i];
    }
    return out;
  }
  for (let k=0;k<Math.min(rows,r);k++) for (let i=0,o=k*cols;i<cols;i++) sum[i]+=tmp[o+i];
  for (let j=0;j<rows;j++) {
    const o=j*cols;
    if (j+r<rows) for (let i=0,q=o+r*cols;i<cols;i++) sum[i]+=tmp[q+i];
    if (j-r-1>=0) for (let i=0,q=o-(r+1)*cols;i<cols;i++) sum[i]-=tmp[q+i];
    for (let i=0;i<cols;i++) out[o+i]=sum[i];
  }
  return out;
}

// Pavement is about as light as its picture or lighter. Where the grey of one is much darker than the whole of it, the picture is washed out and
// its grey was found in the shade: how green that looks says nothing of pavement.
const WASHED=.7;
/** The smooth figures of the picture (world/evidence-ground.js) on the grid: {paved,span,pave,cast,fresh,grey} as Float32Arrays; grey: paved where the picture is not washed out, or 0. */
export function pictureFields(ground,{cols,rows,step,bounds:[w,n]}) {
  const Q=LATTICE,w0=Math.floor(w/Q)*Q,n0=Math.floor(n/Q)*Q,qc=Math.ceil((w+cols*step-w0)/Q)+2,qr=Math.ceil((n+rows*step-n0)/Q)+2,N=6,nodes=new Float32Array(qc*qr*N),f={};
  for (let j=0;j<qr;j++) for (let i=0;i<qc;i++) {ground(w0+i*Q,n0+j*Q,f);nodes.set([f.paved,Math.max(.16,f.turf-f.paved),f.pave,f.cast,f.fresh ?? .02,f.pave<WASHED*f.photo?0:f.paved],(j*qc+i)*N);}
  const size=cols*rows,out=[0,1,2,3,4,5].map(()=>new Float32Array(size)),[A,B,C,D,E,G]=out;
  for (let r=0;r<rows;r++) {
    const v=(n+(r+.5)*step-n0)/Q,j=Math.floor(v),fz=v-j;
    for (let k=0;k<cols;k++) {
      const u=(w+(k+.5)*step-w0)/Q,i=Math.floor(u),fx=u-i,p=(j*qc+i)*N,q=p+qc*N,o=r*cols+k;
      const a=(1-fx)*(1-fz),b=fx*(1-fz),c=(1-fx)*fz,d=fx*fz;
      A[o]=nodes[p]*a+nodes[p+6]*b+nodes[q]*c+nodes[q+6]*d;B[o]=nodes[p+1]*a+nodes[p+7]*b+nodes[q+1]*c+nodes[q+7]*d;
      C[o]=nodes[p+2]*a+nodes[p+8]*b+nodes[q+2]*c+nodes[q+8]*d;D[o]=nodes[p+3]*a+nodes[p+9]*b+nodes[q+3]*c+nodes[q+9]*d;
      E[o]=nodes[p+4]*a+nodes[p+10]*b+nodes[q+4]*c+nodes[q+10]*d;G[o]=nodes[p+5]*a+nodes[p+11]*b+nodes[q+5]*c+nodes[q+11]*d;
    }
  }
  return {paved:out[0],span:out[1],pave:out[2],cast:out[3],fresh:out[4],grey:out[5]};
}

const spreads=new WeakMap(),DULL=50,GUESSED='naip without infrared';
/**
 * A picture without infrared through haze: lawn and asphalt are one grey in it, and it says nothing of ground no map outlines. (One had all its
 * greens but a tenth within 28 steps of 255; eighteen others, of nine places, within 70 to 150.)
 */
export function sayless(block) {
  if (!block?.rgb || block.source!==GUESSED) return false;
  if (!spreads.has(block)) {
    const h=new Uint32Array(256),d=block.rgb;
    let n=0,low=0,high=255;
    for (let i=0;i<d.length;i+=44) if (d[i+3]) {h[d[i+1]]++;n++;}
    for (let s=h[0];s<n*.05;) s+=h[++low];
    for (let s=h[255];s<n*.05;) s+=h[--high];
    spreads.set(block,high-low);
  }
  return spreads.get(block)<DULL;
}

export const FEATURES=['veg','vegWide','warm','warmWide','chroma','light','lightWide','rough','roughWide','fresh','freshWide','near','work','home','field','wood','park','arid','blind','shade','house','hall','coast','town','pave','lawn','yard','ndvi','greyNdvi'];
/**
 * grid: cells over the window (1 m near, 4 m far away), 1 where the map accounts for the ground. pavement: distance (m) to mapped pavement or buildings.
 * Returns {known Uint8 (a figure can be given), shade Uint8, at(i,out) -> features in the order of FEATURES}.
 */
export function readHard(tile,grid,pavement,{near:NEAR_=NEAR,wide:WIDE_=WIDE,every=1}={}) {
  const {imagery,vectors,region}=tile,{cols,rows,step,bounds:[w,n]}=grid,size=cols*rows;
  const fields=pictureFields(tile.groundTone ?? groundToneOf(imagery),grid),ok=new Float32Array(size),shade=new Uint8Array(size),bands=BANDS.map(()=>new Float32Array(size)),[L,LL,V,W,C,F]=bands;
  const px=metres(imagery,grid.bounds,step),mute=[...(imagery.blocks?.values?.() ?? [])].filter(sayless).map(b=>b.key.split(',').map(v=>v*512));
  const silent=i=>{const x=w+(i%cols+.5)*step,z=n+((i/cols|0)+.5)*step;return mute.some(([a,b])=>x>=a && x<a+512 && z>=b && z<b+512);};
  for (let i=0;i<size;i++) {
    const v=px.v[i];
    if (grid.data[i] || !px.known[i] || v!==v || mute.length && silent(i)) continue;
    const red=px.r[i],green=px.g[i],blue=px.b[i],l=red*.3+green*.59+blue*.11,max=Math.max(red,green,blue),top=Math.max(40,max),p=fields.pave[i];
    if (l<p*.5) {shade[i]=1;continue;}
    ok[i]=1;
    L[i]=l/p;LL[i]=(l/p)**2;V[i]=Math.max(-.6,Math.min(1.6,(v-fields.paved[i])/fields.span[i]));
    W[i]=(red-blue)/top;C[i]=(max-Math.min(red,green,blue))/top;F[i]=(green-red)/top-fields.cast[i];
  }
  // every: the caller reads cells of that lattice only (hard.js), so the window sums are given there alone.
  const near=bands.map(b=>boxSum(b,cols,rows,NEAR_,every));
  // The wide patch is asked for only where something might be paved.
  let wide=null;
  const nearN=boxSum(ok,cols,rows,NEAR_,every),wideN=boxSum(ok,cols,rows,WIDE_,every),masks=Object.fromEntries(MASKS.map(k=>[k,createGrid(grid.bounds,2,Uint8Array)]));
  const put=(list,mask)=>{for (const p of list ?? []) if (overlaps(p.box,grid.bounds)) fillPolygon(masks[mask],[p.outer,...(p.holes ?? [])],1);};
  put(vectors.zones?.filter(z=>z.kind in ZONES || /transport|military/.test(z.subtype ?? '')),'work');
  if (region.arid) for (const p of vectors.zones ?? []) if (YARD.test(p.kind) && overlaps(p.box,grid.bounds))
    fillPolygon(masks.work,[p.outer,...(p.holes ?? [])],2);
  put(vectors.zones?.filter(z=>z.kind==='residential'),'home');
  // The survey's fields may come late or not at all; the land cover of the map itself keeps their bare soil from passing for a yard.
  put(vectors.cropland,'field');put(vectors.farmland,'field');put(tile.cropBoundaries,'field');put(tile.ruralFarmland,'field');
  put(vectors.woods,'wood');put(vectors.land,'park');
  // Crop boundaries usually stop at the ditch, several metres short of the
  // road. A strip of bare stubble there looks very much like a gravel lot.
  const margin=masks.field.data.includes(1)?distanceTo(masks.field,1):null;
  const g=masks.work,maskAt=(m,o)=>m.data[(o/cols*step/2|0)*g.cols+((o%cols)*step/2|0)];
  // What stands round about: houses, halls, the sea, and how much of the country is built on.
  const coarse=(list,step=4)=>{const m=createGrid(grid.bounds,step,Uint8Array);for (const p of list) if (overlaps(p.box,grid.bounds)) fillPolygon(m,[p.outer,...(p.holes ?? [])],1);return m;};
  const away=m=>m.data.includes(1)?sampler(distanceTo(m,v=>v===1)):()=>999;
  const homes=vectors.nearBuildings ?? [],house=away(coarse(homes.filter(p=>p.area<420))),hall=away(coarse(homes.filter(p=>p.area>=700))),coast=away(coarse((vectors.water ?? []).filter(p=>SALT.has(kindOf(p))),8));
  const built=coarse((vectors.built ?? homes).map(p=>({...p,holes:[]})),8),town=sampler({...built,data:boxSum(Float32Array.from(built.data),built.cols,built.rows,6).map(v=>v/169)});
  let dark=null;
  const guess=(x,z)=>imagery.blockAt?.(Math.floor(x/512),Math.floor(z/512))?.source===GUESSED,rough=(s,i,n2)=>Math.sqrt(Math.max(0,s[1][i]/n2-(s[0][i]/n2)**2)),layers=MASKS.map(k=>masks[k]);
  return {ok,shade,veg:i=>near[2][i]/nearN[i],known:i=>nearN[i]>=Math.min(5,(2*NEAR_+1)**2/2),
    at(i,out=new Float32Array(FEATURES.length)) {
      wide??=bands.map(b=>boxSum(b,cols,rows,WIDE_,every));
      dark??=boxSum(Float32Array.from(shade),cols,rows,WIDE_,every);
      const m=nearN[i],q=wideN[i],a=near,b=wide;
      out[0]=a[2][i]/m;out[1]=b[2][i]/q;out[2]=a[3][i]/m;out[3]=b[3][i]/q;out[4]=a[4][i]/m;out[5]=Math.log(a[0][i]/m);out[6]=Math.log(b[0][i]/q);
      out[7]=rough(a,i,m);out[8]=rough(b,i,q);out[9]=a[5][i]/m;out[10]=b[5][i]/q;out[11]=Math.exp(-pavement[i]/12);
      for (let k=0;k<5;k++) out[12+k]=maskAt(layers[k],i);
      out[26]=out[12]===2?1:0;
      if (out[26]) out[12]=1; // keep the fitted model's work feature binary
      const x=w+(i%cols+.5)*step,z=n+((i/cols|0)+.5)*step;
      out[17]=region.arid?1:0;out[18]=guess(x,z)?1:0;
      out[19]=dark[i]/(dark[i]+q);out[20]=Math.exp(-house(x,z)/9);out[21]=Math.exp(-hall(x,z)/22);out[22]=Math.exp(-coast(x,z)/120);out[23]=town(x,z);out[24]=fields.pave[i]*Math.exp(out[5]);out[25]=fields.fresh[i]-fields.cast[i];
      // Its infrared as the picture has it, and what the picture's own pavement is taken to have here.
      out[27]=fields.paved[i]+out[0]*fields.span[i];out[28]=fields.grey[i];
      // A shed or barn can still have a real yard outside the field.
      if (margin && !out[12] && !out[13] && out[20]<.16 && out[21]<.35 && out[23]<.10 && maskAt(margin,i)<=14) out[14]=1;
      return out;
    }};
}
