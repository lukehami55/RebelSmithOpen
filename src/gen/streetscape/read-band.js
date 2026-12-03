import {pointAt} from '../../core/line.js';

// Compare chromaticity across one cross-section. Normalising by brightness keeps the
// comparison useful under tree shadow and in washed-out surveys.
const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
function chroma(c,bus) {
  const [r,g,b]=c,light=(r+g+b)/3+20;
  return bus?(r-g)/light:(Math.min(g-r,(g-b)*1.8)+(b-r)*.22)/light;
}
export function sampleBands(im,p,side,half,bike=true,bus=true) {
  const hits=[null,null];
  if (!im) return hits;
  const scratch=[],at=d=>im.color(p.x-p.dz*d*side,p.z+p.dx*d*side,scratch);
  const refs=[[],[]];
  for (const d of [0,.9,1.8]) {
    const c=at(d);
    if (c) {refs[0].push(chroma(c,false));refs[1].push(chroma(c,true));}
  }
  if (!refs[0].length) return hits;
  const bases=refs.map(median),start=[0,0],count=[0,0],step=.45;
  for (let d=.9;d<=half+3.65;d+=step) {
    const c=at(d);
    let ndvi;
    for (let k=0;k<2;k++) {
      if (k===1?!bus:!bike) continue;
      const v=c && chroma(c,k);
      const coloured=c && v>(k?.048:.042) && v-bases[k]>(k?.057:.045) &&
        (k?c[0]>c[2]+3:c[2]>c[0]*.88 && c[1]-c[0]>6 && (c[1]-c[0])/(c[1]-c[2]+5)>.59);
      if (coloured) ndvi??=im.ndvi(p.x-p.dz*d*side,p.z+p.dx*d*side) ?? 1;
      if (coloured && ndvi<(k?.18:.14)) {if (!count[k]) start[k]=d;count[k]++;continue;}
      const width=count[k]*step,centre=start[k]+(width-step)/2;
      if (count[k] && start[k]>.91 && width>=(k?1.6:.8) && width<=(k?4.85:2.85) && centre<=half+1.5 && (!hits[k] || width>hits[k].width)) {
        hits[k]={width,centre,inset:half-centre-width/2};
      }
      count[k]=0;
    }
  }
  return hits;
}

// An occupied parking lane has repeated car-sized breaks in colour or brightness.
export function clearShoulder(im,e,side,width,from=0,length=e.length) {
  if (!im) return false;
  const n=Math.min(64,Math.floor(length/2.5)),tones=[];
  const delta=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
  let known=0,breaks=0,last=null;
  for(let k=0;k<n;k++){
    const p=pointAt(e.points,from+length*(k+.5)/n),r=(e.half-width/2)*side,x=p.x-p.dz*r,z=p.z+p.dx*r,c=im.color(x,z);
    if(!c){tones.length=0;continue;}
    known++;
    tones.push(c);
    if (tones.length>6) tones.shift();
    for (let gap=2;gap<tones.length && (gap-1)*length/n<8;gap++) {
      const before=tones.at(-1-gap);
      if (delta(before,c)<17 && tones.slice(-gap,-1).every(mid=>delta(before,mid)>43)) return false;
    }
    if((im.ndvi(x,z) ?? 1)>.16 || last && c.some((v,i)=>Math.abs(v-last[i])>38)) breaks++;
    last=c;
  }
  return known>=6 && breaks<=known*.16;
}

