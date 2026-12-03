// Reads what covers the open ground. Imagery, infrared and map evidence become a
// class and a condition per cell; kit materials are then laid from the classes.
// No pixel colour leaves this module.
import {createGrid,fillPolygon,distanceTo} from './raster.js';
import {overlaps} from '../../data/geography.js';
import {canopyOf} from '../vegetation/read.js';

export const COVER=['lawn','dry','rough','forest','soil','gravel','sand','crop','mulch','marsh'];
export const CLASS=Object.fromEntries(COVER.map((name,i)=>[name,i+1]));
const UNKNOWN=0,SHADE=254,CANOPY=255;

/** Per-tile calibration against surfaces the map already identifies. */
function calibrate(imagery,bounds,isRoad,known=null) {
  const road=[],open=[],lum=[],cast=[],c=[0,0,0],[w,n,e,s]=bounds;
  const paving=(x,z,v,l)=>{road.push(v);if (l>60) cast.push((c[1]-c[0])/Math.max(40,c[0],c[1]));};
  for (const [x,z] of known ?? []) {
    const v=imagery.ndvi(x,z);
    if (v!=null && imagery.color(x,z,c)) paving(x,z,v,c[0]*.3+c[1]*.59+c[2]*.11);
  }
  for (let z=n+2;z<s;z+=known?4:5) for (let x=w+2;x<e;x+=known?4:5) {
    const v=imagery.ndvi(x,z);
    if (v==null || !imagery.color(x,z,c)) continue;
    const l=c[0]*.3+c[1]*.59+c[2]*.11;
    if (isRoad?.(x,z)) paving(x,z,v,l);else {open.push(v);lum.push(l);}
  }
  const q=(list,f,fallback)=>list.length>30?Float64Array.from(list).sort()[Math.floor(list.length*f)]:fallback;
  const paved=q(road,.35,-.02),green=Math.max(paved+.16,q(open,.9,.25));
  // Roads are grey: their tint is the photo's own cast.
  return {paved,green,bright:q(lum,.6,125),cast:Math.max(-.06,Math.min(.06,q(cast,.5,0)))};
}

/**
 * Calibration that neighbouring tiles share: read in a 128 m window round each tile corner (inside every
 * neighbour's halo) and blended between corners, so one lawn is never two colours across a tile edge.
 */
function cornerCalibration(tile,[w,n,e,s]) {
  const roads=[],{imagery,vectors}=tile,near=(x,z)=>x>w-70 && x<e+70 && z>n-70 && z<s+70;
  for (const r of vectors.roads ?? []) {
    if (r.bridge || r.tunnel || !r.points) continue;
    for (let i=1;i<r.points.length;i++) {
      const [ax,az]=r.points[i-1],[bx,bz]=r.points[i],l=Math.hypot(bx-ax,bz-az),k=Math.max(1,Math.ceil(l/4));
      for (let q=0;q<k;q++) {const x=ax+(bx-ax)*q/k,z=az+(bz-az)*q/k;if (near(x,z)) roads.push([x,z]);}
    }
  }
  const window=(cx,cz)=>calibrate(imagery,[cx-62,cz-62,cx+62,cz+62],null,roads.filter(([x,z])=>Math.abs(x-cx)<62 && Math.abs(z-cz)<62));
  const c=[window(w,n),window(e,n),window(w,s),window(e,s)],keys=Object.keys(c[0]),out={};
  return (x,z)=>{
    const a=Math.max(0,Math.min(1,(x-w)/(e-w))),b=Math.max(0,Math.min(1,(z-n)/(s-n)));
    for (const k of keys) out[k]=(c[0][k]*(1-a)+c[1][k]*a)*(1-b)+(c[2][k]*(1-a)+c[3][k]*a)*b;
    return out;
  };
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
  if (!imagery) {data.fill(base);mapped(tile,grid,base,condition);return {grid,condition};}
  const inner=tile.bounds,shared=step<=1.01 && inner?cornerCalibration(tile,inner):null,whole=shared?null:calibrate(imagery,bounds,isRoad);
  const calAt=shared ?? (()=>whole);
  const lum=new Float32Array(cols*rows),veg=new Float32Array(cols*rows),warm=new Float32Array(cols*rows),fresh=new Float32Array(cols*rows),c=[0,0,0];
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k,x=w+(k+.5)*step,z=n+(r+.5)*step,v=imagery.ndvi(x,z);
    if (v==null || !imagery.color(x,z,c)) {veg[i]=NaN;continue;}
    const max=Math.max(c[0],c[1],c[2]),cal=calAt(x,z);
    lum[i]=c[0]*.3+c[1]*.59+c[2]*.11;
    veg[i]=(v-cal.paved)/(cal.green-cal.paved);
    warm[i]=(c[0]-c[2])/Math.max(30,max);
    fresh[i]=(c[1]-c[0])/Math.max(40,max)-cal.cast;
  }
  // Local roughness separates mown turf from crowns and meadow.
  const texture=new Float32Array(cols*rows),reach=Math.max(1,Math.round(1.5/step));
  for (let r=reach;r<rows-reach;r++) for (let k=reach;k<cols-reach;k++) {
    let m=0,q=0,t=0;
    for (let j=-reach;j<=reach;j++) for (let i=-reach;i<=reach;i++) {const l=lum[(r+j)*cols+k+i];m+=l;q+=l*l;t++;}
    texture[r*cols+k]=Math.sqrt(Math.max(0,q/t-(m/t)**2))/Math.max(40,m/t);
  }
  // Near tiles share the plant kit's crown reading; the coarse far field judges by tone alone.
  const canopy=step<=1.01 && tile.surfaceAt?canopyOf(tile):null,yard=tile.buildingDistance ?? null;
  const woods=createGrid(bounds,step,Uint8Array),fields=createGrid(bounds,step,Uint8Array),marsh=createGrid(bounds,step,Uint8Array),beach=createGrid(bounds,step,Uint8Array),homes=createGrid(bounds,step,Uint8Array);
  const fill=(list,target,value=1)=>{for (const p of list) if (overlaps(p.box,bounds)) fillPolygon(target,[p.outer,...p.holes],value);};
  fill(vectors.woods,woods);fill(vectors.farmland,fields);if (tile.ruralFarmland) fill(tile.ruralFarmland,fields);fill(vectors.wetland,marsh);fill(vectors.sand,beach);
  fill(vectors.zones.filter(p=>/residential|commercial|education|medical|recreation|park/.test(p.subtype)),homes);
  // Agricultural cover uses the existing leaf, stubble and soil finishes. The stock
  // crop finish imposes a compass-aligned 12 m tramline on every field.
  for (const o of tile.ruralCrops??[]) {
    fillPolygon(fields,[o.shape.outer,...(o.shape.holes??[])],fieldCode(o));
  }
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k,x=w+(k+.5)*step,z=n+(r+.5)*step;
    if (taken(x,z)) {data[i]=UNKNOWN;continue;}
    const v=veg[i],l=lum[i],cal=calAt(x,z);
    if (Number.isNaN(v) && fields.data[i]<2) {data[i]=base;continue;}
    // Watered turf is both leafy in infrared and greener than it is red; straw is neither.
    condition[i]=Math.round(Math.max(0,Math.min(1,.5*ramp(v,.3,.82)+.5*ramp(fresh[i],-.07,.075)))*255);
    if (beach.data[i]) {data[i]=CLASS.sand;continue;}
    if (marsh.data[i] && v>.2) {data[i]=CLASS.marsh;continue;}
    if (fields.data[i]) {
      const code=fields.data[i];
      data[i]=code===1?(v>.22?CLASS.lawn:CLASS.soil):fieldClass(code);
      if(code>=2)condition[i]=fieldCondition[code];
      continue;
    }
    // Crowns hide what is under them; dark non-green cells are shade.
    if (canopy) {
      const q=canopy.grid.index(x,z);
      if (q>=0 && canopy.seg.mask[q]) {data[i]=CANOPY;continue;}
      // The rim of a crown and the shade it throws tell nothing of the turf.
      if (q>=0 && (canopy.seg.score[q]>.36 || rim(canopy,x,z))) {data[i]=SHADE;continue;}
    } else if (v>.5 && l<cal.bright*.74 && (texture[i]>.1 || l<cal.bright*.6)) {data[i]=CANOPY;continue;}
    if (l<cal.bright*.45) {data[i]=SHADE;continue;}
    // In dry country only watered ground is lawn; a greyish green yard is stone with brush.
    if (v>.3 && !(region.arid && (v<.36 || condition[i]<58))) data[i]=texture[i]>.15 && !homes.data[i] && (!yard || yard(x,z)>24)?CLASS.rough:CLASS.lawn;
    else if (region.arid) data[i]=v>.17?CLASS.dry:warm[i]>.3?CLASS.soil:l>cal.bright*1.25 && warm[i]>.2?CLASS.sand:CLASS.gravel;
    else if (warm[i]>.14 && l>70) data[i]=v>.1 || warm[i]<.3?CLASS.dry:CLASS.soil;
    else data[i]=v>.16?CLASS.dry:l>cal.bright*1.35?CLASS.gravel:CLASS.soil;
  }
  // Behind a beach bare ground is dune, whatever the region's soil.
  if (vectors.sand.some(p=>overlaps(p.box,bounds))) {
    const r=Math.max(1,Math.round(24/step)),coast=box(box(Float32Array.from(beach.data),cols,rows,r),cols,rows,r);
    for (let i=0;i<data.length;i++) if (coast[i]>.002 && (data[i]===CLASS.soil || data[i]===CLASS.gravel)) data[i]=CLASS.sand;
  }
  margins(grid,region.arid);
  settle(grid,condition);
  inherit(grid,woods,base);
  majority(grid);
  return {grid,condition};
}

function rim({grid,seg},x,z) {
  for (const [a,b] of [[1.6,0],[-1.6,0],[0,1.6],[0,-1.6],[1.1,1.1],[-1.1,1.1],[1.1,-1.1],[-1.1,-1.1]]) {const q=grid.index(x+a,z+b);if (q>=0 && seg.mask[q]) return true;}
  return false;
}
const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};

// Pixels beside walls and paving mix both: bare readings there are not believed unless they go on.
function margins({data,cols,rows,step},arid) {
  if (arid || step>1.01) return;
  const src=data.slice(),R=2;
  for (let r=R;r<rows-R;r++) for (let k=R;k<cols-R;k++) {
    const i=r*cols+k,v=src[i];
    if (v!==CLASS.soil && v!==CLASS.gravel && v!==CLASS.dry && v!==CLASS.sand) continue;
    let edge=false,same=0;
    for (let j=-R;j<=R;j++) for (let q=-R;q<=R;q++) {const t=src[i+j*cols+q];if (!t) edge=true;else if (t>=CLASS.dry && t!==CLASS.rough && t!==CLASS.forest && t<SHADE) same++;}
    if (edge && same<17) data[i]=SHADE;
  }
}

// Condition is read only where the turf itself is in the light; under crowns, in shade and on
// paving it continues from around. A patch then has soft, natural edges instead of the photo's.
function settle({data,cols,rows,step},condition) {
  const R=Math.max(1,Math.round(2.4/step)),n=cols*rows;
  let sum=new Float32Array(n),w=new Float32Array(n);
  for (let i=0;i<n;i++) if (data[i]>0 && data[i]<SHADE) {sum[i]=condition[i];w[i]=1;}
  const first=[box(sum,cols,rows,R),box(w,cols,rows,R)],far=[box(box(sum,cols,rows,R*4),cols,rows,R*4),box(box(w,cols,rows,R*4),cols,rows,R*4)];
  for (let i=0;i<n;i++) {
    const a=first[1][i],b=far[1][i],k=Math.min(1,a*3);
    const near=a>.001?first[0][i]/a:0,wide=b>.0005?far[0][i]/b:140;
    condition[i]=Math.round(near*k+wide*(1-k));
  }
  for (let pass=0;pass<1;pass++) box(Float32Array.from(condition),cols,rows,Math.max(1,R-1)).forEach((v,i)=>{condition[i]=v;});
}
function box(src,cols,rows,r) {
  const tmp=new Float32Array(src.length),out=new Float32Array(src.length),n=2*r+1;
  for (let j=0;j<rows;j++) {
    const o=j*cols;
    let s=0;
    for (let k=-r;k<=r;k++) s+=src[o+Math.min(cols-1,Math.max(0,k))];
    for (let i=0;i<cols;i++) {tmp[o+i]=s/n;s+=src[o+Math.min(cols-1,i+r+1)]-src[o+Math.max(0,i-r)];}
  }
  for (let i=0;i<cols;i++) {
    let s=0;
    for (let k=-r;k<=r;k++) s+=tmp[Math.min(rows-1,Math.max(0,k))*cols+i];
    for (let j=0;j<rows;j++) {out[j*cols+i]=s/n;s+=tmp[Math.min(rows-1,j+r+1)*cols+i]-tmp[Math.max(0,j-r)*cols+i];}
  }
  return out;
}

// Where no imagery answered, maps still say something.
const fieldCondition=[0,0,218,65,40,111];
const fieldClass=code=>code===3?CLASS.soil:code===4?CLASS.dry:CLASS.lawn;
function fieldCode({crop,dormant}){
  if(crop==='bare' || crop==='vineyard' && dormant)return 3;
  if(crop==='grain' || crop==='hay')return 4;
  return crop==='cotton' || crop==='sorghum'?5:2;
}
function mapped(tile,grid,base,condition) {
  const set=(list,value)=>{for (const p of list) if (overlaps(p.box,grid.bounds)) fillPolygon(grid,[p.outer,...p.holes],value);};
  set(tile.vectors.woods,CLASS.forest);set(tile.vectors.farmland,CLASS.lawn);if (tile.ruralFarmland) set(tile.ruralFarmland,CLASS.lawn);const fields=createGrid(grid.bounds,grid.step,Uint8Array);
  for(const o of tile.ruralCrops??[])fillPolygon(fields,[o.shape.outer,...(o.shape.holes??[])],fieldCode(o));
  for(let i=0;i<fields.data.length;i++)if(fields.data[i]){
    const code=fields.data[i];grid.data[i]=fieldClass(code);condition[i]=fieldCondition[code];
  }
  set(tile.vectors.wetland,CLASS.marsh);set(tile.vectors.sand,CLASS.sand);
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
        data[j]=data[j]===CANOPY && (woods.data[j] && depth[j]>2 || depth[j]>3.6)?CLASS.forest:data[i];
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
