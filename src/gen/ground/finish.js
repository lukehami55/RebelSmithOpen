// Chooses pavement finishes (age of asphalt, asphalt or concrete drives) on an
// 8 m lattice from what the imagery shows of them. Output is a kit choice, not a colour.
import {SCALE,toPolygons} from './clip.js';
import {inside} from '../../data/geography.js';

const LATTICE=8,LEVELS=[.12,.38,.64,.9];

/** kind(x,z): 'road'|'parking'|'driveway'|other. Returns {age} byte map over bounds at size^2. */
export function readFinishes(imagery,bounds,size,kind) {
  const [w,n,e,s]=bounds,cols=Math.ceil((e-w)/LATTICE)+1,rows=Math.ceil((s-n)/LATTICE)+1;
  const age=new Float32Array(cols*rows).fill(-1),c=[0,0,0];
  if (imagery) for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const road=[];
    for (let j=-1.5;j<=1.5;j++) for (let i=-1.5;i<=1.5;i++) {
      const x=w+k*LATTICE+i*3.4,z=n+r*LATTICE+j*3.4,t=kind(x,z);
      if (t!=='road' && t!=='parking') continue;
      const v=imagery.ndvi(x,z);
      if (v==null || v>.16 || !imagery.color(x,z,c)) continue;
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

/** Splits drives into asphalt and concrete, one choice per connected drive. */
export function chooseDrives(region,imagery,area) {
  const asphalt=[],concrete=[],c=[0,0,0],usual=['desert','highdesert','california','florida','texas','southeast','south','mountain'].includes(area.biome);
  for (const polygon of toPolygons(region)) {
    const list=[],ring=polygon.outer.map(p=>[p.X/SCALE,p.Y/SCALE]);
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (const [x,z] of ring) {x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
    const step=Math.max(.8,Math.sqrt((x1-x0)*(z1-z0))/14);
    if (imagery) for (let z=z0+step/2;z<z1;z+=step) for (let x=x0+step/2;x<x1;x+=step) {
      if (!inside(x,z,ring)) continue;
      const v=imagery.ndvi(x,z);
      if (v==null || v>.14 || !imagery.color(x,z,c)) continue;
      const l=c[0]*.3+c[1]*.59+c[2]*.11;
      if (l>55) list.push(l);
    }
    list.sort((a,b)=>a-b);
    const bright=list.length>5?list[Math.floor(list.length*.55)]>146:usual;
    (bright?concrete:asphalt).push(polygon.outer,...polygon.holes);
  }
  return {asphalt,concrete};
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
