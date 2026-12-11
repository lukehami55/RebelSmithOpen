// Raw evidence of parking ground on world-fixed 64 m chunks: what is hard, and where it is brighter or darker than
// what lies round it. A chunk depends on pictures and mapped shapes only, so every tile makes the same one, and a
// worker that has made it keeps it for the next tile.
import {insidePolygon,overlaps} from '../../../data/geography.js';
import {createGrid,distanceTo,fillPolygon} from '../raster.js';
import {readEvidence,toneOf} from '../evidence.js';
import {pixelReader} from '../pixels.js';
import {photosUnder} from './grid.js';
import {localContrast} from './local.js';

export const CHUNK=64,STEP=.5,FINE=CHUNK/STEP;
const MARGIN=6,KEEP=160,HALF={motorway:7.5,trunk:7,primary:6.5,secondary:6,tertiary:5,residential:4.4,unclassified:4.2,living_street:3.6};
const store=new Map();

/** What a tile knows that bears on parking, shared by all its chunks. */
export function lotField(tile) {
  if (tile.lotField) return tile.lotField;
  // What a tile made of partial sources works out is its own; only whole knowledge is kept for others.
  const evidence=readEvidence(tile),{vectors}=tile,place=tile.origin && !tile.degraded?.length?`${tile.origin.centerLat},${tile.origin.centerLon}`:null,own=new Map();
  let missing=false;
  const streets=vectors.roads.filter(r=>!r.bridge && r.cls!=='service' && r.cls!=='unknown' && r.cls!=='track'),ways=vectors.roads.filter(r=>!r.bridge && r.cls==='service' && r.service!=='driveway');
  const solid=vectors.built?.length?vectors.built.filter(b=>b.solid!==false && b.outer):vectors.nearBuildings ?? [];
  const lots=vectors.parkingFar ?? vectors.parking ?? [],sites=(vectors.pitches ?? []).concat(vectors.playgrounds ?? []);
  // A chunk's contrast and paving also read the margin in neighbouring blocks.
  const sourceAt=(cx,cz)=>photosUnder(tile.imagery?.blocks,[cx*CHUNK-MARGIN,cz*CHUNK-MARGIN,(cx+1)*CHUNK+MARGIN,(cz+1)*CHUNK+MARGIN]);
  const out={place,partial:false},pixels=tile.imagery?pixelReader(tile.imagery):null;
  const make=(cx,cz)=>{
    const box=[cx*CHUNK,cz*CHUNK,(cx+1)*CHUNK,(cz+1)*CHUNK],wide=box.map((v,i)=>i<2?v-MARGIN:v+MARGIN);
    // Parking shows near lanes and lots the map knows, and before large buildings.
    const likely=overlaps2(ways,box,34) || overlaps2(lots,box,20) || solid.some(b=>b.area>380 && overlaps(b.box,box,46));
    if (!evidence || !likely) return null;
    const grid=createGrid(wide,1,Uint8Array),block=createGrid(wide,1,Uint8Array),{cols,rows,data}=grid,[w,n]=wide;
    for (const b of solid) if (overlaps(b.box,wide)) fillPolygon(block,[b.outer],1);
    for (const p of sites) if (overlaps(p.box,wide)) fillPolygon(block,[p.outer],1);
    for (const r of streets) if (overlaps(r.box,wide,9)) stroke(block,r.points,r.width?r.width/2:HALF[r.cls] ?? 4.2);
    // Inside a mapped lot the map has said it is paving: only what is green is not (islands, verges), whatever the photo's tint.
    const mapped=createGrid(wide,1,Uint8Array);
    for (const l of lots) if (overlaps(l.box,wide)) fillPolygon(mapped,[l.outer,...(l.holes ?? [])],1);
    let any=0;
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
      const o=j*cols+i;
      if (block.data[o]) continue;
      const x=w+i+.5,z=n+j+.5,s=evidence.stats(x,z);
      if (!pixels.at(x,z) || pixels.v!==pixels.v) {missing=true;continue;}
      const v=(pixels.v-s.paved)/(s.green-s.paved);
      if (!(v<.2)) continue;
      const tone=toneOf(pixels.r,pixels.g,pixels.b,s.cast);
      if (tone.chroma<.2 && tone.warm<.17 || v<.06 || mapped.data[o] && v<.12) {data[o]=1;any++;}
    }
    if (any<400) return null;
    // Cars are holes a person wide; crowns are wider.
    const out=distanceTo(grid,1).data,closed=new Uint8Array(cols*rows),hard=new Uint8Array(CHUNK*CHUNK);
    for (let k=0;k<closed.length;k++) if (out[k]<=1.6 && !block.data[k]) closed[k]=1;
    const back=distanceTo({...grid,data:closed},0);
    for (let j=0;j<CHUNK;j++) for (let i=0;i<CHUNK;i++) hard[j*CHUNK+i]=back.data[(j+MARGIN)*cols+i+MARGIN]>.5?1:0;
    return {hard,contrast:contrastOf(tile.imagery,wide,closed,cols),blocked:block.data,cols};
  };
  // This tile's own short way to what it has already asked for.
  const asked=new Map();
  let lastX=NaN,lastZ=NaN,last=null;
  const chunk=(cx,cz)=>{
    if (cx===lastX && cz===lastZ) return last;
    const key=(cx+16384)*32768+cz+16384;
    let c=asked.get(key);
    if (c===undefined) asked.set(key,c=seek(cx,cz));
    lastX=cx;lastZ=cz;
    return last=c;
  };
  const seek=(cx,cz)=>{
    const key=`${place}|${sourceAt(cx,cz)}|${cx},${cz}`;
    if (own.has(key)) return own.get(key);
    if (place && store.has(key)) return store.get(key);
    missing=false;
    const made=make(cx,cz),held=place && !missing?store:own;
    if (missing) out.partial=true;
    if (held.size>=KEEP) held.delete(held.keys().next().value);
    held.set(key,made);
    return made;
  };
  const hard=(x,z)=>{const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK),c=chunk(cx,cz);return c?c.hard[Math.floor(z-cz*CHUNK)*CHUNK+Math.floor(x-cx*CHUNK)]:0;};
  /** Window of the contrast lattice: {bounds, cols, rows, data (NaN where not parking ground), any}. */
  const window=(w,n,size)=>{
    const cols=size/STEP,data=new Float32Array(cols*cols).fill(NaN),k=CHUNK/STEP;
    let any=0;
    for (let cz=w2c(n);cz*CHUNK<n+size;cz++) for (let cx=w2c(w);cx*CHUNK<w+size;cx++) {
      const c=chunk(cx,cz);
      if (!c) continue;
      for (let j=0;j<k;j++) {
        const r=(cz*CHUNK-n)/STEP+j;
        if (r<0 || r>=cols) continue;
        const q0=(cx*CHUNK-w)/STEP,row=(j>>1)*CHUNK,{hard,contrast}=c;
        for (let i=Math.max(0,-q0),end=Math.min(k,cols-q0);i<end;i++) if (hard[row+(i>>1)]) {data[r*cols+q0+i]=contrast[j*k+i];any++;}
      }
    }
    return {bounds:[w,n,w+size,n+size],cols,rows:cols,data,any};
  };
  // Straight mapped lines round a place, squared: [{angle, weight 0..1}], strongest first.
  const walls=[...lots.map(p=>[...p.outer,p.outer[0]]),...ways.map(r=>r.points),...solid.filter(b=>b.area>380).map(b=>[...b.outer,b.outer[0]])];
  const lines=([x,z],reach)=>{
    const bins=new Float64Array(180),sums=new Float64Array(180);
    for (const ring of walls) for (let i=1;i<ring.length;i++) {
      const [ax,az]=ring[i-1],[bx,bz]=ring[i],l=Math.hypot(bx-ax,bz-az);
      if (l<14 || Math.abs((ax+bx)/2-x)>reach || Math.abs((az+bz)/2-z)>reach) continue;
      let a=Math.atan2(bz-az,bx-ax)%(Math.PI/2);
      if (a<0) a+=Math.PI/2;
      const k=Math.min(179,Math.floor(a/(Math.PI/2)*180));
      bins[k]+=l;sums[k]+=l*a;
    }
    const out=[];
    for (let k=0;k<180;k++) if (bins[k]>30) out.push({angle:sums[k]/bins[k],weight:bins[k]/160});
    return out.sort((a,b)=>b.weight-a.weight);
  };
  return tile.lotField=Object.assign(out,{hard,window,chunk,lines,sourceAt,lots});
}
const w2c=v=>Math.floor(v/CHUNK);
const overlaps2=(list,box,m)=>list.some(r=>overlaps(r.box,box,m) && (r.outer?insidePolygon((box[0]+box[2])/2,(box[1]+box[3])/2,r) || ringNear(r.outer,box,m):lineNear(r.points,box,m)));
function lineNear(points,[w,n,e,s],m) {
  for (let i=1;i<points.length;i++) if (segmentMeets(points[i-1],points[i],w-m,n-m,e+m,s+m)) return true;
  return false;
}
const ringNear=(ring,box,m)=>lineNear([...ring,ring[0]],box,m);
function segmentMeets([ax,az],[bx,bz],w,n,e,s) {
  let t0=0,t1=1;
  for (const [p,q] of [[ax-bx,ax-w],[bx-ax,e-ax],[az-bz,az-n],[bz-az,s-az]]) {
    if (p===0) {if (q<0) return false;continue;}
    const t=q/p;
    if (p<0) t0=Math.max(t0,t);else t1=Math.min(t1,t);
  }
  return t0<=t1;
}
function stroke(grid,points,half) {
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],l=Math.hypot(bx-ax,bz-az) || 1,ux=(bx-ax)/l,uz=(bz-az)/l,a=.5+half*.6;
    fillPolygon(grid,[[[ax-ux*a-uz*half,az-uz*a+ux*half],[bx+ux*a-uz*half,bz+uz*a+ux*half],[bx+ux*a+uz*half,bz+uz*a-ux*half],[ax-ux*a+uz*half,az-uz*a-ux*half]]],1);
  }
}

/** 128 x 128 cells of half a metre of local contrast. */
function contrastOf(imagery,[w,n],on,side) {
  const k=side/STEP,lum=new Float32Array(k*k),use=new Uint8Array(k*k),p=pixelReader(imagery);
  for (let j=0;j<k;j++) for (let i=0;i<k;i++) {
    if (!on[(j>>1)*side+(i>>1)] || !p.colour(w+(i+.5)*STEP,n+(j+.5)*STEP)) continue;
    lum[j*k+i]=(p.r+p.g+p.b)/3;use[j*k+i]=1;
  }
  const all=localContrast(lum,use,k,k),out=new Float32Array(FINE*FINE),o=MARGIN/STEP;
  for (let j=0;j<FINE;j++) out.set(all.subarray((j+o)*k+o,(j+o)*k+o+FINE),j*FINE);
  return out;
}
