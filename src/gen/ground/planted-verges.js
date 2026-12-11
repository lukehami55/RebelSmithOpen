import {distanceTo} from './raster.js';

// Irrigated strips can be the only green on a dry block. The crown reader
// often masks an entire strip, leaving it to inherit the gravel beside it.
// Only recover patches with both visible green and infrared, and a core of
// fairly even, sunlit foliage. A lone bush or a dark shadow is not turf.
export function plantedVerges(grid,classes,{isRoad,surfaceAt,woods,fields,beach,marsh,veg,span,paved,fresh,lum,bright}) {
  if (!isRoad && !surfaceAt) return;
  const {cols,rows,bounds:[w,n],data}=grid;
  const pavement=new Uint8Array(data.length),green=new Uint8Array(data.length);
  let any=false;
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k;
    if (!data[i]) {
      const x=w+k+.5,z=n+r+.5,kind=surfaceAt?.(x,z);
      if (kind==='sidewalk' || kind==='road' || kind==='parking' || kind==='driveway' || !kind && isRoad?.(x,z)) pavement[i]=1;
      continue;
    }
    if (woods.data[i] || fields.data[i] || beach.data[i] || marsh.data[i] || data[i]===classes.forest) continue;
    const v=veg[i]*span[i]+paved[i];
    if (!(v>.15 && veg[i]>.5 && fresh[i]>.01 && lum[i]>.36*bright[i])) continue;
    green[i]=v>.22 && fresh[i]>.035 && lum[i]>.5*bright[i]?2:1;
    any=true;
  }
  if (!any) return;
  const distance=distanceTo({...grid,data:pavement},1).data;
  const finish=new Uint8Array(data.length);
  for (let r=2;r<rows-2;r++) for (let k=2;k<cols-2;k++) {
    const i=r*cols+k;
    if (!green[i] || distance[i]>7) continue;
    let count=0,core=0;
    for (let j=-2;j<=2;j++) for (let h=-2;h<=2;h++) {
      const q=i+j*cols+h;
      if (!green[q]) continue;
      count++;
      if (green[q]===2 && Math.abs(lum[i]-lum[q])<.16*bright[i]) core++;
    }
    if (count>=10 && core>=5) finish[i]=Math.min(244,174+core*6);
  }
  return finish;
}
