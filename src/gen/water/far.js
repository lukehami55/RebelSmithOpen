// Water seen from afar: sheets at one level with their own outline, and the far terrain let down beneath them, so that
// a shore is the map's and not where coarse ground happens to cross the sheet.
import {createGrid,distanceTo,fillPolygon} from '../ground/raster.js';
import {intersect,polygonRegion,rectRegion} from '../ground/clip.js';
import {meshRegion} from '../ground/mesh.js';
import {CODE,MOVING,SALT,kindOf,seaLevel} from './kinds.js';
import {surveyedLevel} from './still.js';

const REACH=90,DIP=9,LIP=.15,MANY=6000,LAP=6;
const at=(list,f)=>list[Math.min(list.length-1,Math.floor(list.length*f))];

/** One level for a body, or a function of place where it falls. cells: [[x,z,height]]; edge: heights along its shore. Pure. */
export function farLevel(cells,kind,lon,edge=[]) {
  const values=cells.map(c=>c[2]).sort((a,b)=>a-b);
  if (!values.length) return null;
  // The elevation source carries sea floors: what is salt, or mostly below zero, is the sea.
  const even=at(values,.75)-at(values,.1)<3;
  if (SALT.has(kind) && at(values,.4)<4 || !even && at(values,.4)<-1) return {flat:seaLevel(lon)};
  // A reservoir flown when it was low stands at its shore from afar too, or it would rise as one comes near.
  if (edge.length && !MOVING.has(kind)) {
    const y=surveyedLevel(values,edge,{dug:kind==='basin'});
    if (y!==null && y>at(values,.3)+1) return {flat:y};
  }
  if (even) return {flat:at(values,.3)};
  return {at(x,z) {
    let near=cells.filter(c=>Math.abs(c[0]-x)<REACH && Math.abs(c[1]-z)<REACH).map(c=>c[2]);
    if (near.length<3) near=cells.slice().sort((p,q)=>Math.hypot(p[0]-x,p[1]-z)-Math.hypot(q[0]-x,q[1]-z)).slice(0,5).map(c=>c[2]);
    near.sort((a,b)=>a-b);
    return at(near,.3);
  }};
}

function shoreHeights(ring,heightAt) {
  let round=0;
  for (let i=0;i<ring.length;i++) round+=Math.hypot(ring[(i+1)%ring.length][0]-ring[i][0],ring[(i+1)%ring.length][1]-ring[i][1]);
  const pace=Math.max(12,round/60),out=[];
  let due=pace/2;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for (;due<l;due+=pace) out.push(heightAt(a[0]+(b[0]-a[0])*due/l,a[1]+(b[1]-a[1])*due/l));
    due-=l;
  }
  return out.filter(Number.isFinite);
}

/**
 * list: water polygons; heightAt: the far terrain; tone(p,x,z,out[3]) -> hue, pale, mats of a body at a point.
 * Returns {sheet:{position,index,tone}, sink(x,z,y) -> ground height, near(x,z) -> water lies there}.
 */
export function farWater(list,bounds,heightAt,{lon,step,tone}) {
  const [w,n]=bounds,size=bounds[2]-w,cell=size/8,G=16,
    // A hand past the patch's edge, so that no crack shows where two sheets meet.
    wide=bounds.map((v,i)=>i<2?v-cell:v+cell),window=rectRegion(bounds.map((v,i)=>i<2?v-LAP:v+LAP)),position=[],index=[],tones=[],q=[0,0,0];
  const wet=createGrid(bounds,step,Uint8Array),levels=createGrid(bounds,step,Float32Array);
  for (const p of list) {
    const grid=createGrid(bounds,G,Uint8Array),cells=[],kind=kindOf(p);
    fillPolygon(grid,[p.outer,...p.holes],1);
    for (let i=0;i<grid.data.length;i++) if (grid.data[i]) {const x=w+(i%grid.cols+.5)*G,z=n+(Math.floor(i/grid.cols)+.5)*G;cells.push([x,z,heightAt(x,z)]);}
    const level=farLevel(cells,kind,lon,kind==='lake' && cells.length>=12?shoreHeights(p.outer,heightAt):[]);
    if (!level) continue;
    const y=(x,z)=>level.flat ?? level.at(x,z);
    const mask=createGrid(bounds,step,Uint8Array);
    fillPolygon(mask,[p.outer,...p.holes],1);
    if (level.flat!==undefined) {for (let i=0;i<mask.data.length;i++) if (mask.data[i]) {wet.data[i]=1;levels.data[i]=level.flat;}}
    else {
      // A falling river: its level on a coarse lattice, laid into the cells.
      const C=48,memo=new Map(),key=(i,j)=>{const k=i*4096+j;if (!memo.has(k)) memo.set(k,level.at(w+(i+.5)*C,n+(j+.5)*C));return memo.get(k);};
      for (let i=0;i<mask.data.length;i++) if (mask.data[i]) {wet.data[i]=1;levels.data[i]=key(Math.floor((i%mask.cols)*step/C),Math.floor(Math.floor(i/mask.cols)*step/C));}
    }
    const put=(x,z)=>{position.push(x,y(x,z),z);tone(p,x,z,q);tones.push(Math.round(Math.max(0,Math.min(2,q[0]))*127.5),Math.round(Math.max(0,Math.min(1,q[1]))*255),Math.round(q[2]),CODE[kind]);};
    if (p.outer.length+p.holes.reduce((a,h)=>a+h.length,0)<MANY) {
      // A sheet of its own (it laps its neighbours): no vertex every 2 m along a shore kilometres off.
      const mesh=meshRegion(intersect(polygonRegion([p]),window),wide,cell,{joint:false}),o=position.length/3;
      for (let k=0;k<mesh.p.length;k+=2) put(mesh.p[k],mesh.p[k+1]);
      for (const i of mesh.i) index.push(o+i);
      continue;
    }
    // Outlines past all measure are laid in cells, merged along rows.
    for (let r=0;r<grid.rows;r++) for (let c=0;c<grid.cols;c++) if (grid.data[r*grid.cols+c]) {
      let across=1;
      while (c+across<grid.cols && grid.data[r*grid.cols+c+across]) across++;
      const x=w+c*G,z=n+r*G,o=position.length/3;
      put(x,z);put(x+across*G,z);put(x,z+G);put(x+across*G,z+G);
      index.push(o,o+2,o+1,o+1,o+2,o+3);
      c+=across;
    }
  }
  const out={sheet:{position:new Float32Array(position),index:new Uint32Array(index),tone:new Uint8Array(tones)},sink:(x,z,y)=>y,near:()=>false};
  if (!index.length) return out;
  const far=distanceTo(wet,v=>v===1),{cols,rows}=wet;
  // The level of the water nearest each dry cell, carried ashore.
  let lv=levels.data;
  const known=wet.data.slice();
  for (let pass=0;pass<Math.ceil(80/step);pass++) {
    const src=known.slice(),from=lv.slice();
    let grew=false;
    for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
      const o=r*cols+c;
      if (src[o]) continue;
      for (const k of [c?o-1:-1,c<cols-1?o+1:-1,r?o-cols:-1,r<rows-1?o+cols:-1]) if (k>=0 && src[k]) {lv[o]=from[k];known[o]=1;grew=true;break;}
    }
    if (!grew) break;
  }
  const index_=(x,z)=>Math.max(0,Math.min(rows-1,Math.floor((z-n)/step)))*cols+Math.max(0,Math.min(cols-1,Math.floor((x-w)/step)));
  out.near=(x,z)=>wet.data[index_(x,z)]===1;
  out.sink=(x,z,y,reach)=>{
    const o=index_(x,z);
    if (wet.data[o]) return Math.min(y,lv[o]-DIP);
    // Land stays land, whatever the coarse survey made of a low shore: the drop to the bed is steep, so the sheet's own outline is the shore.
    return known[o] && far.data[o]<reach?Math.max(y,lv[o]+LIP):y;
  };
  return out;
}
