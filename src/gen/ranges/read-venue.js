// Read: a venue's outfield as the picture shows it. Targets are round, pale, grey nets on the turf; bunkers are sand; the turf
// itself is laid in two greens. Read cell by cell of the world (32 m), each cell the same whichever tile looks, so the shapes of
// neighbouring tiles meet.
import {overlaps} from '../../data/geography.js';
import {areaOf,boundsOf,insideShape,makeFrame,meet,ringArea} from '../recreation/geometry.js';
import {components,patch} from '../recreation/evidence.js';
import {cellShapes} from '../golf/outline.js';
import {oncePerPicture} from '../ground/pixels.js';

// A cell and its edge stay inside a tile's photograph wherever a target in it could reach the tile (64 m halo).
const CELL=32,EDGE=16,STEP=1;

function cellOf(tile,ci,cj,outfield) {
  const f=makeFrame((ci+.5)*CELL,(cj+.5)*CELL,1,0),p=patch(tile,f,CELL/2+EDGE,CELL/2+EDGE,STEP);
  if (!p) return null;
  const {cols,rows,rgb,lum,ndvi,n}=p,origin=[f.x-p.hu,f.z-p.hv],inside=new Uint8Array(n),greens=[];
  for (let o=0;o<n;o++) {const x=origin[0]+(o%cols+.5)*STEP,z=origin[1]+(Math.floor(o/cols)+.5)*STEP;if (insideShape(x,z,outfield)) {inside[o]=1;if (rgb[o*3+1]>rgb[o*3]*1.06) greens.push(lum[o]);}}
  if (greens.length<200) return {targets:[],sand:[],light:[]};
  greens.sort((a,b)=>a-b);
  // Two greens: the level halfway between the darker and the lighter quarter, where they differ enough to be two.
  const mid=greens[greens.length>>1],lo=greens[Math.floor(greens.length*.2)],hi=greens[Math.floor(greens.length*.8)],split=hi-lo>12?(lo+hi)/2:Infinity;
  const grey=new Uint8Array(n),dark=new Uint8Array(n),sand=new Uint8Array(n),light=new Uint8Array(n);
  for (let o=0;o<n;o++) {
    if (!inside[o]) continue;
    const r=rgb[o*3],g=rgb[o*3+1],b=rgb[o*3+2],max=Math.max(r,g,b),sat=(max-Math.min(r,g,b))/(max+1);
    // A net is grey, as light as the turf or lighter: no colour, and not the warmth of sand.
    if (sat<.13 && lum[o]>mid+18 || sat<.12 && b>=r*.85 && lum[o]>mid-6) grey[o]=1;
    // A small target's cup seen from above is a dark round spot: its net throws a shadow into it.
    else if (sat<.35 && lum[o]<mid-22) dark[o]=1;
    else if (r>g*.98 && r>b*1.1 && lum[o]>mid+30) sand[o]=1;
    else if (g>r*1.06 && lum[o]>split) light[o]=1;
  }
  const own=(x,z)=>Math.floor(x/CELL)===ci && Math.floor(z/CELL)===cj,field={cols,rows,step:STEP,origin},square={outer:[[ci*CELL,cj*CELL],[(ci+1)*CELL,cj*CELL],[(ci+1)*CELL,(cj+1)*CELL],[ci*CELL,(cj+1)*CELL]],holes:[]};
  // The shadow of a pole or a cable crosses a net as a thin dark line: close such gaps before judging shapes.
  close(grey,inside,cols,rows);
  // Pale grey and round is a target's net; pale and not round is white sand.
  const targets=[];
  for (const c of components(grey,cols,rows,STEP,{min:14,diagonal:false,origin})) {
    // Sand is warm; a net is neutral or cool.
    let rs=0,bs=0;
    for (const o of c.cells) {rs+=rgb[o*3];bs+=rgb[o*3+2];}
    if (c.area>=22 && c.area<1500 && c.fill>.6 && c.long<c.short*1.35 && bs>rs*.93) {if (own(c.u,c.v)) targets.push({x:c.u,z:c.v,r:Math.max(Math.sqrt(c.area/Math.PI),c.long/2)});}
    else for (const o of c.cells) sand[o]=1;
  }
  for (const c of components(dark,cols,rows,STEP,{min:6,diagonal:false,origin})) {
    if (c.area<60 && c.fill>.6 && c.long<c.short*1.4 && own(c.u,c.v) && !targets.some(t=>Math.hypot(t.x-c.u,t.z-c.v)<t.r+4)) targets.push({x:c.u,z:c.v,r:Math.max(2.6,c.long/2+.8),small:true});
  }
  close(light,inside,cols,rows);
  // Poles and cables seen from above are bright thin lines, no bunker.
  const shapesOf=(mask,r)=>components(mask,cols,rows,STEP,{min:20,diagonal:false,origin}).filter(c=>c.short>2.5 && c.fill>.3).flatMap(c=>cellShapes(c.cells,field,r)).flatMap(s=>meet(s,square)).filter(s=>areaOf(s)>15);
  return {targets,sand:shapesOf(sand,1.2),light:shapesOf(light,5).filter(s=>areaOf(s)>60).map(s=>({...s,holes:(s.holes ?? []).filter(h=>Math.abs(ringArea(h))>250)}))};
}

/** Morphological closing by one cell (4-neighbour), within the outfield. */
function close(mask,inside,cols,rows) {
  const grow=new Uint8Array(mask.length),at=(i,j)=>i>=0 && j>=0 && i<cols && j<rows?mask[j*cols+i]:0;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {const o=j*cols+i;grow[o]=inside[o] && (mask[o] || at(i-1,j) || at(i+1,j) || at(i,j-1) || at(i,j+1))?1:0;}
  const g=(i,j)=>i>=0 && j>=0 && i<cols && j<rows?grow[j*cols+i]:1;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {const o=j*cols+i;mask[o]=grow[o] && g(i-1,j) && g(i+1,j) && g(i,j-1) && g(i,j+1)?1:0;}
}

/** -> {targets:[{x,z,r}], sand:[shapes], light:[shapes]} or null without a picture. */
export function readOutfield(tile,venue) {
  if (!tile.imagery) return null;
  const outfield={outer:venue.outfield.outer,holes:[]},[w,n,e,s]=boundsOf(outfield.outer),out={targets:[],sand:[],light:[]};
  let seen=0;
  for (let j=Math.floor(n/CELL);j*CELL<s;j++) for (let i=Math.floor(w/CELL);i*CELL<e;i++) {
    // Every cell a target touching this tile could stand in, all of it in the tile's own photograph: the tiles it straddles see it alike.
    if (!overlaps([i*CELL,j*CELL,(i+1)*CELL,(j+1)*CELL],tile.bounds,16)) continue;
    const box=[i*CELL-EDGE,j*CELL-EDGE,(i+1)*CELL+EDGE,(j+1)*CELL+EDGE],c=oncePerPicture(tile.imagery,`outfield ${venue.id} ${i},${j}`,box,()=>cellOf(tile,i,j,outfield));
    if (!c) continue;
    seen++;
    for (const k of Object.keys(out)) out[k].push(...c[k]);
  }
  return seen?out:null;
}
