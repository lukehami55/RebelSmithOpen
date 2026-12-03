import {blue,pale,period} from './read.js';
import {clamp} from './geometry.js';
import {frame} from '../buildings/poly.js';

// A strip must agree along its length on three parallel traverses, with at
// least three bright gaps. Asphalt, shadows, pools and courts lack that repeat.
export function readBands(im,x,z,angles,mode='solar') {
  if (!im) return null;
  const scratch=[0,0,0],solar=mode==='solar',match=solar?fieldColour:pale;
  let found=0;
  for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) {
    const c=im.color(x+i*5.3,z+j*5.3,scratch);if (c && match(c)) found++;
  }
  if (found<5 || found>23) return null;
  let best=null;
  for (const angle of angles) {
    const f=frame(x,z,angle),profile=[],means=[];
    let coherent=0,strong=0,green=0,broken=0;
    for (let v=-25;v<=25;v++) {
      let hits=0,sum=0;
      for (const u of [-9,0,9]) {
        const px=x+u*f.c-v*f.s,pz=z+u*f.s+v*f.c,c=im.color(px,pz,scratch);if (!c) continue;
        if (match(c)) {hits++;if (solar && im.ndvi?.(px,pz)>.15) green++;}
        sum+=(c[0]+c[1])/2;
      }
      coherent+=hits===0 || hits===3?1:0;strong+=hits===3?1:0;
      if ((hits===1 || hits===2) && ++broken>10 || green>3 || strong>43) break;
      profile.push(hits/3);means.push(sum/3);
    }
    if (profile.length<51 || coherent<41 || strong<9 || strong>43 || green>3) continue;
    const pitch=period(profile,solar?4:6,solar?14:17);
    if (!pitch) continue;
    const dark=means.filter((_,i)=>profile[i]===1),gaps=means.filter((_,i)=>!profile[i]);
    const avg=a=>a.reduce((s,v)=>s+v,0)/Math.max(1,a.length);
    const contrast=(avg(gaps)-avg(dark))*(solar?1:-1);
    if (contrast<24) continue;
    const score=coherent+clamp(contrast/12,0,10);
    if (best && best.score>=score) continue;
    // Actual band centres, including phase. A fit across an edge loses its vote.
    const bands=[];
    for (let i=1;i<profile.length-1;) {
      if (profile[i]<2/3 || profile[i-1]>=2/3) {i++;continue;}
      let j=i+1;while (j<profile.length && profile[j]>=2/3) j++;
      if (j<profile.length && j-i>=2 && j-i<pitch) bands.push({v:(i+j-1)/2-25,width:j-i});
      i=j;
    }
    if (bands.length>=3) best={angle,score,bands,pitch,confidence:.86};
  }
  return best;
}
const fieldColour=c=>blue(c) || c[0]<88 && c[1]<97 && c[2]>c[0]-9 && c[2]>c[1]-12 && Math.max(...c)-Math.min(...c)<35;
export const directions=Array.from({length:12},(_,i)=>i*Math.PI/12);
export function bandLength(im,f,v,mode,limit=32) {
  const test=mode==='solar'?fieldColour:pale;
  let left=0,right=0;
  for (const sign of [-1,1]) for (let u=0;u<=limit;u+=1.4) {
    const c=im.color(...f.world(sign*u,v));if (!c || !test(c)) break;
    if (sign<0) left=u;else right=u;
  }
  return {u:(right-left)/2,length:left+right,left,right};
}
