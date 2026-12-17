import {boxSum} from './hard-read.js';
import {distanceTo} from './raster.js';

// Irrigated strips can be the only green on a dry block. The crown reader
// often masks an entire strip, leaving it to inherit the gravel beside it.
// Only recover patches with both visible green and infrared, and a core of
// fairly even, sunlit foliage. A lone bush or a dark shadow is not turf.
export function plantedVerges(grid,classes,{isRoad,surfaceAt,woods,fields,beach,marsh,veg,span,paved,fresh,lum,bright}) {
  if (!isRoad && !surfaceAt) return;
  const {cols,rows,bounds:[w,n],data}=grid;
  const pavement=new Uint8Array(data.length),green=new Uint8Array(data.length);
  const edges=new Uint8Array(data.length),parcel=new Uint8Array(data.length);
  let any=false;
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k;
    if (!data[i]) {
      const x=w+k+.5,z=n+r+.5,kind=surfaceAt?.(x,z);
      if (kind==='sidewalk' || kind==='road' || kind==='parking' || kind==='driveway' || !kind && isRoad?.(x,z)) pavement[i]=1;
      edges[i]=kind==='sidewalk'?1:kind==='road'?2:0;
      continue;
    }
    if (woods.data[i] || fields.data[i] || beach.data[i] || marsh.data[i]) continue;
    // A shaded parcel can still have strong infrared support. Use it
    // only across a sidewalk, never to repaint the shaded parcel.
    edges[i]=data[i]===classes.forest?4:3;
    const v=veg[i]*span[i]+paved[i];
    if (v>.22 && veg[i]>.6 && lum[i]<.6*bright[i]) parcel[i]=1;
    if (!(v>.15 && veg[i]>.5 && fresh[i]>.01 && lum[i]>.36*bright[i])) continue;
    green[i]=v>.22 && fresh[i]>.035 && lum[i]>.5*bright[i]?2:1;
    if (green[i]===2) parcel[i]=1;
    any=true;
  }
  const bracketed=edges.includes(1) && edges.includes(2);
  if (!any && !bracketed) return;
  const distance=distanceTo({...grid,data:pavement},1).data;
  const finish=new Uint8Array(data.length);
  for (let r=2;r<rows-2;r++) for (let k=2;k<cols-2;k++) {
    const i=r*cols+k;
    if (edges[i]!==3 || !green[i] || distance[i]>7) continue;
    let count=0,core=0;
    for (let j=-2;j<=2;j++) for (let h=-2;h<=2;h++) {
      const q=i+j*cols+h;
      if (!green[q]) continue;
      count++;
      if (green[q]===2 && Math.abs(lum[i]-lum[q])<.16*bright[i]) core++;
    }
    if (count>=10 && core>=5) finish[i]=Math.min(244,174+core*6);
  }
  // The lawn behind a sidewalk cannot by itself identify a planted
  // verge. Require infrared in the strip, above both bare earth and
  // half the local pavement-to-turf contrast.
  const ndvi=i=>veg[i]*span[i]+paved[i];
  function offsetStrip(road,step,width) {
    // If continuous bright pavement occupies the entire mapped strip,
    // register the same width at the photo kerb. Never search a yard for
    // green beyond a dry strip or jump over an intervening driveway.
    if (width<4 || width>8 || !(ndvi(road)<-.025)) return false;
    for (let j=1;j<=width;j++) {
      const q=road+j*step;
      if (!(ndvi(q)<-.02 && Math.abs(ndvi(q)-ndvi(road))<.055 && lum[q]>bright[q])) return false;
    }
    let leaves=0;
    for (let j=width+1;j<=2*width;j++) {
      const q=road+j*step;
      if (!edges[q] || edges[q]===2) return false;
      if (ndvi(q)>.22 && veg[q]>.6 && fresh[q]>.035) leaves++;
    }
    return leaves>=3;
  }
  // A one- or two-metre lawn has too little area for the square core
  // test. Follow that same strip instead. In deep shade, bridge only
  // visibly green cells to a run with reliable infrared, stopping at cuts.
  function narrow(i,step,a,b) {
    if (a+b>3 || !(fresh[i]>.07 && (ndvi(i)>.15 || lum[i]<.7*bright[i]))) return false;
    const along=Math.abs(step)===1?cols:1;
    let hits=0;
    for (const dir of [along,-along]) for (let j=1;j<=7;j++) {
      const q=i+j*dir;
      if (edges[q]!==3 || edges[q-a*step]!==2 || edges[q+b*step]!==1 || !(fresh[q]>.07)) break;
      if (ndvi(q)>.18 && veg[q]>.5 && ++hits>=4) return true;
    }
    return false;
  }
  if (bracketed) {
    const lawn=boxSum(parcel,cols,rows,3);
    const steps=[1,-1,cols,-cols];
    for (let r=18;r<rows-18;r++) for (let k=18;k<cols-18;k++) {
      const i=r*cols+k;
      if (edges[i]!==3 || finish[i] || distance[i]>6) continue;
      for (const step of steps) {
        let a=1,b=1;
        while (a<=11 && edges[i-a*step]===3) a++;
        if (a>11 || edges[i-a*step]!==2) continue;
        while (a+b<=12 && edges[i+b*step]===3) b++;
        if (a+b>12 || edges[i+b*step]!==1) continue;
        if (narrow(i,step,a,b)) {finish[i]=204;break;}
        if (!(ndvi(i)>.15 && veg[i]>.5) && !offsetStrip(i-a*step,step,a+b-1)) continue;
        while (b<15 && edges[i+b*step]===1) b++;
        if (edges[i+b*step]>=3 && lawn[i+(b+3)*step]>=16) {finish[i]=173;break;}
      }
    }
  }
  return finish;
}
