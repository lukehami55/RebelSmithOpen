// Reads what covers the open ground. Imagery, infrared and map evidence become a
// class and a condition per cell; kit materials are then laid from the classes.
// No pixel colour leaves this module.
import {createGrid,fillPolygon,distanceTo} from './raster.js';
import {overlaps} from '../../data/geography.js';

export const COVER=['lawn','dry','rough','forest','soil','gravel','sand','crop','mulch','marsh'];
export const CLASS=Object.fromEntries(COVER.map((name,i)=>[name,i+1]));
const UNKNOWN=0,SHADE=254,CANOPY=255;

/** Per-tile calibration against surfaces the map already identifies. */
function calibrate(imagery,bounds,isRoad) {
  const road=[],open=[],lum=[],c=[0,0,0],[w,n,e,s]=bounds;
  for (let z=n+2;z<s;z+=5) for (let x=w+2;x<e;x+=5) {
    const v=imagery.ndvi(x,z);
    if (v==null || !imagery.color(x,z,c)) continue;
    const l=c[0]*.3+c[1]*.59+c[2]*.11;
    if (isRoad(x,z)) road.push(v);else {open.push(v);lum.push(l);}
  }
  const q=(list,f,fallback)=>list.length>30?list.toSorted((a,b)=>a-b)[Math.floor(list.length*f)]:fallback;
  const paved=q(road,.35,-.02),green=Math.max(paved+.16,q(open,.9,.25));
  return {paved,green,bright:q(lum,.6,125)};
}

/**
 * tile: needs imagery, vectors, region. taken(x,z): true on pavement, water and buildings.
 * Returns {grid (Uint8 class per metre), condition (Uint8 0 parched .. 255 lush)} over bounds + pad.
 */
export function readCover(tile,bounds,step,{taken,isRoad}) {
  const {imagery,vectors,region}=tile;
  const grid=createGrid(bounds,step,Uint8Array),{cols,rows,data}=grid,[w,n]=bounds;
  const condition=new Uint8Array(cols*rows).fill(region.arid?90:150);
  const base=region.arid?CLASS.gravel:CLASS.lawn;
  if (!imagery) {data.fill(base);mapped(tile,grid,base);return {grid,condition};}
  const cal=calibrate(imagery,bounds,isRoad);
  const lum=new Float32Array(cols*rows),veg=new Float32Array(cols*rows),warm=new Float32Array(cols*rows),chroma=new Float32Array(cols*rows),c=[0,0,0];
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k,x=w+(k+.5)*step,z=n+(r+.5)*step,v=imagery.ndvi(x,z);
    if (v==null || !imagery.color(x,z,c)) {veg[i]=NaN;continue;}
    const max=Math.max(c[0],c[1],c[2]),min=Math.min(c[0],c[1],c[2]);
    lum[i]=c[0]*.3+c[1]*.59+c[2]*.11;
    veg[i]=(v-cal.paved)/(cal.green-cal.paved);
    warm[i]=(c[0]-c[2])/Math.max(30,max);
    chroma[i]=(max-min)/Math.max(30,max);
  }
  // Local roughness separates mown turf from crowns and meadow.
  const texture=new Float32Array(cols*rows),reach=Math.max(1,Math.round(1.5/step));
  for (let r=reach;r<rows-reach;r++) for (let k=reach;k<cols-reach;k++) {
    let m=0,q=0,t=0;
    for (let j=-reach;j<=reach;j++) for (let i=-reach;i<=reach;i++) {const l=lum[(r+j)*cols+k+i];m+=l;q+=l*l;t++;}
    texture[r*cols+k]=Math.sqrt(Math.max(0,q/t-(m/t)**2))/Math.max(40,m/t);
  }
  const woods=createGrid(bounds,step,Uint8Array),fields=createGrid(bounds,step,Uint8Array),marsh=createGrid(bounds,step,Uint8Array),beach=createGrid(bounds,step,Uint8Array),homes=createGrid(bounds,step,Uint8Array);
  const fill=(list,target,value=1)=>{for (const p of list) if (overlaps(p.box,bounds)) fillPolygon(target,[p.outer,...p.holes],value);};
  fill(vectors.woods,woods);fill(vectors.farmland,fields);fill(vectors.wetland,marsh);fill(vectors.sand,beach);
  fill(vectors.zones.filter(p=>p.subtype==='residential'),homes);
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k,x=w+(k+.5)*step,z=n+(r+.5)*step;
    if (taken(x,z)) {data[i]=UNKNOWN;continue;}
    const v=veg[i],l=lum[i];
    if (Number.isNaN(v)) {data[i]=base;continue;}
    condition[i]=Math.round(Math.max(0,Math.min(1,(v-.12)/.75))*255);
    if (beach.data[i]) {data[i]=CLASS.sand;continue;}
    if (marsh.data[i] && v>.2) {data[i]=CLASS.marsh;continue;}
    // Crowns hide what is under them; dark non-green cells are shade.
    if (v>.5 && l<cal.bright*.74 && (texture[i]>.1 || l<cal.bright*.6)) {data[i]=CANOPY;continue;}
    if (l<cal.bright*.45) {data[i]=SHADE;continue;}
    if (fields.data[i]) {data[i]=v>.3?CLASS.crop:CLASS.soil;continue;}
    if (v>.3) data[i]=texture[i]>.17 && !homes.data[i]?CLASS.rough:CLASS.lawn;
    else if (region.arid) data[i]=v>.17?CLASS.dry:warm[i]>.3?CLASS.soil:l>cal.bright*1.25 && warm[i]>.2?CLASS.sand:CLASS.gravel;
    else if (warm[i]>.14 && l>70) data[i]=v>.1 || warm[i]<.3?CLASS.dry:CLASS.soil;
    else data[i]=v>.16?CLASS.dry:l>cal.bright*1.35?CLASS.gravel:CLASS.soil;
  }
  inherit(grid,woods,base);
  majority(grid);
  return {grid,condition};
}

// Where no imagery answered, maps still say something.
function mapped(tile,grid,base) {
  const set=(list,value)=>{for (const p of list) if (overlaps(p.box,grid.bounds)) fillPolygon(grid,[p.outer,...p.holes],value);};
  set(tile.vectors.woods,CLASS.forest);set(tile.vectors.farmland,CLASS.crop);set(tile.vectors.wetland,CLASS.marsh);set(tile.vectors.sand,CLASS.sand);
}

// Ground under crowns and in shade takes the class around it; deep canopy is forest floor.
function inherit(grid,woods,base) {
  const {cols,rows,data,step}=grid;
  const depth=distanceTo(grid,v=>v!==CANOPY).data;
  const stack=[];
  for (let i=0;i<data.length;i++) if (data[i]!==UNKNOWN && data[i]<SHADE) stack.push(i);
  // Multi-source flood in distance order (cells are unit steps).
  let front=stack;
  while (front.length) {
    const next=[];
    for (const i of front) {
      const x=i%cols;
      for (const j of [x>0?i-1:-1,x<cols-1?i+1:-1,i-cols,i+cols]) {
        if (j<0 || j>=data.length || data[j]<SHADE) continue;
        data[j]=data[j]===CANOPY && (woods.data[j] && depth[j]>2 || depth[j]>5.5)?CLASS.forest:data[i];
        next.push(j);
      }
    }
    front=next;
  }
  for (let i=0;i<data.length;i++) if (data[i]>=SHADE) data[i]=data[i]===CANOPY?CLASS.forest:base;
}

// Two rounds of a 5x5 vote remove speckle and give areas a clean outline.
function majority(grid) {
  const {cols,rows}=grid,votes=new Uint8Array(16);
  for (let round=0;round<2;round++) {
    const src=grid.data.slice();
    for (let r=2;r<rows-2;r++) for (let k=2;k<cols-2;k++) {
      const i=r*cols+k;
      if (!src[i]) continue;
      votes.fill(0);
      let best=src[i];
      for (let j=-2;j<=2;j++) for (let q=-2;q<=2;q++) {const v=src[i+j*cols+q];if (v) votes[v]++;}
      for (let v=1;v<16;v++) if (votes[v]>votes[best]) best=v;
      grid.data[i]=best;
    }
  }
}

// Two RGBA weight maps plus condition, softened by a small blur so kits blend.
// A: lawn, dry, rough, forest.  B: soil, gravel, sand, crop.  Mulch and marsh fold into soil/forest+rough.
export function weightMaps({grid,condition},bounds,size) {
  const {bounds:[w,n],step,cols,rows,data}=grid,a=new Uint8Array(size*size*4),b=new Uint8Array(size*size*4),v=new Uint8Array(size*size);
  const cell=(bounds[2]-bounds[0])/size,channels=new Float32Array(8),R=2;
  const weight=[1,4,6,4,1];
  for (let r=0;r<size;r++) for (let k=0;k<size;k++) {
    const x=bounds[0]+(k+.5)*cell,z=bounds[1]+(r+.5)*cell,ci=Math.floor((x-w)/step),cj=Math.floor((z-n)/step);
    channels.fill(0);
    let total=0,wet=0,wt=0;
    for (let j=-R;j<=R;j++) for (let i=-R;i<=R;i++) {
      const q=ci+i,p=cj+j;
      if (q<0 || p<0 || q>=cols || p>=rows) continue;
      const cls=data[p*cols+q],g=weight[i+R]*weight[j+R];
      wet+=condition[p*cols+q]*g;wt+=g;
      if (!cls) continue;
      total+=g;
      if (cls<=8) channels[cls-1]+=g;
      else if (cls===CLASS.mulch) channels[4]+=g;
      else {channels[2]+=g*.7;channels[4]+=g*.3;}
    }
    const o=(r*size+k)*4;
    if (!total) {a[o]=255;total=0;}
    for (let t=0;t<4;t++) {if (total) {a[o+t]=Math.round(channels[t]/total*255);b[o+t]=Math.round(channels[t+4]/total*255);}}
    v[r*size+k]=wt?Math.round(wet/wt):150;
  }
  return {a,b,condition:v,size};
}
