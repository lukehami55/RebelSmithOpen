// Read: ball diamonds nobody mapped. A skinned infield is a pale, lifeless disc or wedge of dirt alone on grass; it counts only
// when the shape of an infield fits it well and turf lies all round, as it never does about a lot, a yard or a building site.
import {overlaps} from '../../data/geography.js';
import {boxesOverlap,makeFrame,rectFrame,ringMayTouchBox} from './geometry.js';
import {components,patch} from './evidence.js';
import {fitInfield,soilCells} from './fit-diamond.js';
import {mown,playGround} from './find-goals.js';
import {lifeless} from './find-courts.js';
import {kth} from './read-rink.js';
import {oncePerPicture} from '../ground/pixels.js';

const CELL=96,EDGE=34,STEP=1,SHIFT=Math.round(CELL/STEP);

/** Bare patches whose middle lies in one world cell, and how green the turf of the cell is: from the picture alone. */
function bareIn(tile,ci,cj,store=null) {
  const f=makeFrame((ci+.5)*CELL,(cj+.5)*CELL,1,0),p=patch(tile,f,CELL/2+EDGE,CELL/2+EDGE,STEP,store && {store,shift:SHIFT,ci,cj});
  if (!p) return {green:0,list:[]};
  const {cols,rows,lum,rgb,ndvi,n}=p,mask=new Uint8Array(n),turf=[],pale=[];
  for (let o=0;o<n;o+=5) {if (ndvi[o]>.1 || rgb[o*3+1]>rgb[o*3]*1.03) {turf.push(ndvi[o]);pale.push(lum[o]);}}
  if (turf.length<n*.08) return {green:0,list:[]};
  const dead=lifeless(tile,f.x,f.z);
  // The middle values a sort would give, found without sorting: neither list holds NaN (a cell not seen has no colour and is not
  // counted), and a 0 for a -0 changes nothing below.
  const green=kth(turf,turf.length>>1),light=kth(pale,pale.length>>1);
  for (let o=0;o<n;o++) if (ndvi[o]<Math.min(Math.max(.14,dead),green-.06) && (lum[o]>light+12 || ndvi[o]<green-.11 && lum[o]>light+2) && rgb[o*3]-rgb[o*3+2]>10 && rgb[o*3]>rgb[o*3+1]*.98) mask[o]=1;
  const list=[];
  for (const c of components(mask,cols,rows,STEP,{min:190,diagonal:false,origin:[-p.hu,-p.hv]})) {
    if (c.area>2900 || c.short<11 || c.long>64 || c.long>c.short*2.1 || c.fill<.42) continue;
    const [x,z]=f.at(c.u,c.v);
    if (Math.floor(x/CELL)===ci && Math.floor(z/CELL)===cj) list.push({x,z,u:c.u,v:c.v,ux:c.ux,uz:c.uz,area:c.area,long:c.long,short:c.short});
  }
  return {green,list};
}
/** Bare patches alone on turf whose middle lies in one world cell: [{x,z,area,long,short}]. */
/** store: samples shared by the cells of one search (evidence.js patch). */
export function dirtIn(tile,ci,cj,ground,store=null) {
  const f=makeFrame((ci+.5)*CELL,(cj+.5)*CELL,1,0),reach=CELL/2+EDGE+1,out=[],{green,list}=oncePerPicture(tile.imagery,`dirt ${ci},${cj}`,[f.x-reach,f.z-reach,f.x+reach,f.z+reach],()=>bareIn(tile,ci,cj,store));
  for (const c of list) {
    const {x,z}=c;
    if (!ground.clear(x,z,4)) continue;
    let grass=0,all=0;
    for (let k=0;k<40;k++) for (const d of [3,7]) {
      const a=k/40*Math.PI*2,q=f.at(c.u+Math.cos(a)*c.ux*(c.long/2+d)-Math.sin(a)*c.uz*(c.short/2+d),c.v+Math.cos(a)*c.uz*(c.long/2+d)+Math.sin(a)*c.ux*(c.short/2+d)),v=tile.imagery.ndvi(...q);
      all++;if (v!=null && v>Math.max(.02,green-.1) && ground.clear(...q,.5)) grass++;
    }
    if (grass>all*.7) out.push({x,z,area:c.area,long:c.long,short:c.short});
  }
  return out;
}

/** The outline a diamond would have been mapped with, or null where no infield fits. */
export const outlineOf=(tile,blob)=>oncePerPicture(tile.imagery,`infield ${blob.x},${blob.z},${blob.long},${blob.short},${blob.area}`,[blob.x-150,blob.z-150,blob.x+150,blob.z+150],()=>traceOf(tile,blob));
function traceOf(tile,blob) {
  let best=null;
  const around=[{outer:makeFrame(blob.x,blob.z,1,0).rect(-62,-62,62,62),holes:[]}];
  for (let k=0;k<16;k++) {
    const a=k/16*Math.PI*2,bx=Math.cos(a),bz=Math.sin(a),back=Math.max(11,blob.short*.5),corner={x:blob.x-bx*back,z:blob.z-bz*back,bx,bz},cells=soilCells(tile,around,corner);
    if (!cells) continue;
    const fit=fitInfield(cells.cells,{most:blob.long<46?25:32});
    if (fit && (!best || fit.q>best.fit.q)) best={fit,corner};
  }
  if (!best || best.fit.q<1.15) return null;
  const {fit,corner}=best,px=-corner.bz,pz=corner.bx,c=Math.cos(fit.turn),s=Math.sin(fit.turn),bx=corner.bx*c+px*s,bz=corner.bz*c+pz*s,home=[corner.x+corner.bx*fit.d+px*fit.e,corner.z+corner.bz*fit.d+pz*fit.e],a0=Math.atan2(bz,bx),R=Math.max(44,fit.disc+fit.arc+14);
  // Of disc and dirt much the same size.
  const disc=Math.PI*fit.arc*fit.arc*(fit.grass?.7:.85);
  if (blob.area<disc*.42 || blob.area>disc*1.5) return null;
  const outer=[[home[0]-bx*2,home[1]-bz*2]];
  for (let k=0;k<=10;k++) {const t=a0-Math.PI/4+Math.PI/2*k/10;outer.push([home[0]+Math.cos(t)*R,home[1]+Math.sin(t)*R]);}
  return outer;
}

/** Pseudo pitches near a tile, none over a known one. */
export function findDiamonds(tile,known,reach=110) {
  const ground=tile.imagery && playGround(tile);
  if (!ground) return [];
  const [w,n,e,s]=tile.bounds.map((v,i)=>i<2?v-reach:v+reach),frames=known.map(p=>rectFrame(p.outer)),out=[],store=new Map();
  for (let j=Math.floor(n/CELL);j*CELL<s;j++) for (let i=Math.floor(w/CELL);i*CELL<e;i++) {
    // An infield's middle lies in the cell and on a ground: a cell no ground reaches holds none.
    const cell=[i*CELL,j*CELL,(i+1)*CELL,(j+1)*CELL];
    if (!ground.grounds.some(p=>overlaps(p.box,cell) && ringMayTouchBox(p.outer,cell))) continue;
    for (const blob of dirtIn(tile,i,j,ground,store)) {
      const f=makeFrame(blob.x,blob.z,1,0,blob.short/2,blob.short/2);
      if (frames.some(k=>boxesOverlap(k,f,1)) || !mown(tile,f,blob.long/2+14,blob.long/2+14,(u,v)=>Math.hypot(u,v)>blob.long/2+3,.1)) continue;
      const outer=outlineOf(tile,blob);
      if (!outer) continue;
      const xs=outer.map(q=>q[0]),zs=outer.map(q=>q[1]);
      out.push({id:`dirt ${Math.round(blob.x)},${Math.round(blob.z)}`,kind:'pitch',outer,holes:[],box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],name:'',source:'seen',sport:'baseball',surface:'',lit:false,hoops:0,equipment:'',ref:'',covered:false});
    }
  }
  return out;
}
