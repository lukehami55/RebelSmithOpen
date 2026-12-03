// Chooses pavement finishes from what the imagery shows of them: the age of asphalt on an 8 m lattice,
// asphalt or concrete for each drive, and concrete courts within lots. Output is a kit choice, not a colour.
import {SCALE,dropSmall,fromRing,intersect,polygonRegion,rectRegion,subtract,toPolygons,union} from './clip.js';
import {inside} from '../../data/geography.js';
import {samples} from '../../core/line.js';
import {hashPoint} from '../../core/rng.js';
import {contour,regionOfMask} from './contour.js';
import {createGrid,distanceTo,fillPolygon} from './raster.js';
import {readEvidence} from './evidence.js';
import {planService} from './lots/service.js';

const LATTICE=8,LEVELS=[.12,.38,.64,.9];

/** kind(x,z): 'road'|'parking'|'driveway'|other. Returns {age} byte map over bounds at size^2. */
export function readFinishes(imagery,bounds,size,kind) {
  const [w,n,e,s]=bounds,cols=Math.ceil((e-w)/LATTICE)+1,rows=Math.ceil((s-n)/LATTICE)+1;
  const age=new Float32Array(cols*rows).fill(-1),c=[0,0,0],evidence=imagery?readEvidence({imagery}):null;
  if (imagery) for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const road=[];
    for (let j=-1.5;j<=1.5;j++) for (let i=-1.5;i<=1.5;i++) {
      const x=w+k*LATTICE+i*3.4,z=n+r*LATTICE+j*3.4,t=kind(x,z);
      if (t!=='road' && t!=='parking') continue;
      const v=evidence.veg(x,z);
      if (v==null || v>.3 || !imagery.color(x,z,c)) continue;
      const l=c[0]*.3+c[1]*.59+c[2]*.11;
      if (l>50) road.push(l);
    }
    const mid=list=>list.sort((a,b)=>a-b)[list.length>>1];
    if (road.length>2) age[r*cols+k]=Math.max(0,Math.min(1,(mid(road)-72)/100));
  }
  spread(age,cols,rows,.5);
  const smooth=(src,k,r)=>{
    let sum=0,t=0;
    for (let j=-2;j<=2;j++) for (let i=-2;i<=2;i++) {const x=k+i,y=r+j;if (x<0 || y<0 || x>=cols || y>=rows) continue;const g=(3-Math.abs(i))*(3-Math.abs(j));sum+=src[y*cols+x]*g;t+=g;}
    return sum/t;
  };
  const level=new Float32Array(cols*rows);
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    level[r*cols+k]=LEVELS[Math.max(0,Math.min(3,Math.floor(smooth(age,k,r)*4)))];
  }
  const A=new Uint8Array(size*size),cell=(e-w)/size;
  for (let r=0;r<size;r++) for (let k=0;k<size;k++) {
    const u=(k+.5)*cell/LATTICE,v=(r+.5)*cell/LATTICE,i=Math.min(cols-2,Math.floor(u)),j=Math.min(rows-2,Math.floor(v)),a=u-i,b=v-j,o=j*cols+i;
    A[r*size+k]=Math.round(((level[o]*(1-a)+level[o+1]*a)*(1-b)+(level[o+cols]*(1-a)+level[o+cols+1]*a)*b)*255);
  }
  return {age:A};
}

const CONCRETE=new Set(['desert','highdesert','california','florida','texas','southeast','south','mountain','plains']);

/** Brightness of points over this picture's usual grey, the bright half's middle; null when too few show. */
function brightness(points,evidence) {
  const list=[];
  for (const [x,z] of points) {
    const v=evidence.veg(x,z),l=evidence.light(x,z);
    if (v!=null && l!=null && v<.5 && l>.4) list.push(l);
  }
  if (list.length<5) return null;
  list.sort((a,b)=>a-b);
  return list[Math.floor(list.length*.55)];
}

/** Splits drives into asphalt and concrete: one choice per planned drive, or per connected piece of any other. */
export function chooseDrives(region,imagery,area,tile=null) {
  const evidence=imagery?readEvidence({imagery}):null,usual=CONCRETE.has(area.biome),concrete=[],drives=tile?.drivePlan?.drives ?? [];
  let claimed=[];
  for (const d of drives) {
    const points=[];
    if (evidence) for (const p of samples(d.points,1)) for (const o of [-.7,0,.7]) points.push([p.x-p.dz*o,p.z+p.dx*o]);
    const l=evidence?brightness(points,evidence):null,odd=hashPoint(d.x,d.z,17)%100<22;
    d.finish=(l==null?usual!==odd:l>(usual?1.02:1.14))?'concrete':'asphalt';
    if (d.finish==='concrete') concrete.push(d.region);
    claimed.push(d.region);
  }
  const pale=concrete.length?intersect(union(...concrete),region):[];
  claimed=claimed.length?union(...claimed):[];
  const rest=claimed.length?subtract(region,claimed):region,more=[];
  for (const polygon of toPolygons(rest)) {
    const ring=polygon.outer.map(p=>[p.X/SCALE,p.Y/SCALE]),points=[];
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (const [x,z] of ring) {x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
    const step=Math.max(.8,Math.sqrt((x1-x0)*(z1-z0))/14);
    if (evidence) for (let z=z0+step/2;z<z1;z+=step) for (let x=x0+step/2;x<x1;x+=step) if (inside(x,z,ring)) points.push([x,z]);
    const l=evidence?brightness(points,evidence):null;
    if (l==null?usual:l>1.14) more.push(polygon.outer,...polygon.holes);
  }
  const all=union(pale,more);
  return {asphalt:all.length?subtract(region,all):region,concrete:all};
}

/** Concrete within lots: forecourts, and any broad bright court. The rest is asphalt. */
export function chooseLots(lots,tile) {
  if (!lots.length) return {asphalt:lots,concrete:[]};
  const courts=polygonRegion(planService(tile).forecourts),evidence=readEvidence(tile);
  let pale=courts;
  if (evidence) {
    const grid=createGrid(tile.bounds.map((v,i)=>i<2?v-24:v+24),1,Uint8Array),{cols,rows,bounds:[w,n]}=grid,lot=createGrid(grid.bounds,1,Uint8Array);
    fillPolygon(lot,lots.map(fromRing),1);
    let any=0;
    for (let i=0;i<grid.data.length;i++) {
      // Outside the lot counts as bright, so courts reach its edge.
      if (!lot.data[i]) {grid.data[i]=2;continue;}
      const x=w+i%cols+.5,z=n+Math.floor(i/cols)+.5,tone=evidence.tone(x,z);
      if (tone && tone.chroma<.15 && evidence.light(x,z)>1.2 && (evidence.veg(x,z) ?? 1)<.35) {grid.data[i]=1;any++;}
    }
    if (any>60) {
      // Lines, cars and worn patches are narrower than a poured court.
      const depth=distanceTo(grid,v=>v===0),core=Uint8Array.from(depth.data,(v,i)=>v>4.2 && grid.data[i]===1?1:0);
      if (core.some(Boolean)) {
        const back=distanceTo({...grid,data:core},v=>v===1),mask=Float32Array.from(back.data,(v,i)=>v<4.4 && grid.data[i]?1:0);
        pale=union(pale,dropSmall(regionOfMask(contour(mask,cols,rows,w,n,1)),130));
      }
    }
  }
  const concrete=intersect(intersect(pale,lots),rectRegion(tile.bounds));
  return {asphalt:concrete.length?subtract(lots,concrete):lots,concrete};
}

// Fill gaps from the nearest reading.
function spread(grid,cols,rows,fallback) {
  for (let pass=0;pass<10;pass++) {
    const src=grid.slice();
    for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
      if (src[r*cols+k]>=0) continue;
      let sum=0,t=0;
      for (const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]) {const x=k+i,y=r+j;if (x<0 || y<0 || x>=cols || y>=rows || src[y*cols+x]<0) continue;sum+=src[y*cols+x];t++;}
      if (t) grid[r*cols+k]=sum/t;
    }
  }
  for (let i=0;i<grid.length;i++) if (grid[i]<0) grid[i]=fallback;
}
