// The height of the water surface on an 8 m lattice. Every value depends only on
// survey cells within 50 m, so adjoining tiles agree without talking to each other:
// flattened lakes come out level, rivers follow their fall, dams keep their step.
import {insideShape} from '../recreation/geometry.js';

export const LATTICE=8;
const SPREAD=5;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/**
 * dem {bounds,side,step,heights}; mask: Uint8 on the same lattice, kind code of each water node; core: 1 well inside water.
 * flats: [{outer,holes,box}] small bodies wholly inside the window; sea: level of salt water; salt: Set of codes.
 * Returns {sample(x,z) -> level or NaN, steep(x,z) -> [dy/dx, dy/dz], values, size}.
 */
export function waterLevels(dem,mask,core,{flats=[],sea=0,salt=new Set()}={}) {
  const {bounds:[w,n],side,step,heights}=dem,ratio=Math.round(LATTICE/step),size=Math.floor((side-1)/ratio)+1;
  const raw=new Float32Array(size*size),weight=new Float32Array(size*size),rough=new Float32Array(size*size),salty=new Float32Array(size*size);
  for (let r=0;r<size;r++) for (let c=0;c<size;c++) {
    const list=[],edge=[];
    let brine=0,total=0;
    for (let j=-ratio/2;j<=ratio/2;j++) for (let i=-ratio/2;i<=ratio/2;i++) {
      const x=c*ratio+i,z=r*ratio+j;
      if (x<0 || z<0 || x>=side || z>=side) continue;
      const o=z*side+x;
      if (!mask[o]) continue;
      total++;
      if (salt.has(mask[o])) brine++;
      (core[o]?list:edge).push(heights[o]);
    }
    const use=list.length>2?list:[...list,...edge];
    if (!use.length) continue;
    use.sort((a,b)=>a-b);
    const o=r*size+c;
    raw[o]=use[Math.floor((use.length-1)*.3)];
    weight[o]=list.length>2?1:.12;
    rough[o]=use[Math.floor((use.length-1)*.85)]-use[Math.floor((use.length-1)*.15)];
    salty[o]=brine/total;
  }
  const out=new Float32Array(size*size).fill(NaN);
  for (let r=0;r<size;r++) for (let c=0;c<size;c++) {
    const o=r*size+c;
    // Readings beside the bank hold bank, so they count only where there is nothing better.
    let least=0;
    const found=[];
    for (let j=-SPREAD;j<=SPREAD;j++) for (let i=-SPREAD;i<=SPREAD;i++) {
      const x=c+i,z=r+j;
      if (x<0 || z<0 || x>=size || z>=size || !weight[z*size+x]) continue;
      found.push([i*i+j*j,raw[z*size+x],weight[z*size+x]>.5]);
    }
    if (!found.length) continue;
    const firm=found.filter(f=>f[2]),use=firm.length?firm:found;
    if (firm.length) least=.5;
    // The level here: the lower part of the closest readings.
    use.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
    const close=use.filter(f=>f[0]<=Math.max(5,use[0][0]+3)).map(f=>f[1]).sort((a,b)=>a-b),near=close[Math.floor((close.length-1)*.25)];
    let sum=0,total=0,noise=0,brine=0,g0=0;
    for (let j=-SPREAD;j<=SPREAD;j++) for (let i=-SPREAD;i<=SPREAD;i++) {
      const x=c+i,z=r+j;
      if (x<0 || z<0 || x>=size || z>=size) continue;
      const k=z*size+x;
      if (weight[k]<=least) continue;
      const d=raw[k]-near,g=Math.exp(-(i*i+j*j)/7)*weight[k];
      noise+=rough[k]*g;brine+=salty[k]*g;g0+=g;
      const b=g*Math.exp(-d*d/.45);
      sum+=raw[k]*b;total+=b;
    }
    let y=total?sum/total:near;
    noise/=g0;brine/=g0;
    // The sea stands at one height, whatever the survey's day and make.
    if (brine>.3 && Math.abs(y-sea)<2.6) y+=(sea-y)*smooth(.3,.95,brine);
    // Where the survey holds sea floor instead of a surface, the sea stands over it.
    const bottom=Math.max(brine,y<sea && y>sea-40?smooth(.45,1.1,noise):0);
    if (y<sea+1.6 || brine>.9) y+=(sea-y)*bottom;
    out[o]=y;
  }
  // Small bodies are level throughout.
  for (const body of flats) {
    const list=[],[x0,z0,x1,z1]=body.box;
    for (let j=Math.max(0,Math.floor((z0-n)/step));j<=Math.min(side-1,Math.ceil((z1-n)/step));j++)
      for (let i=Math.max(0,Math.floor((x0-w)/step));i<=Math.min(side-1,Math.ceil((x1-w)/step));i++)
        if (mask[j*side+i] && insideShape(w+i*step,n+j*step,body)) list.push(heights[j*side+i]);
    if (!list.length) continue;
    list.sort((a,b)=>a-b);
    const level=list[Math.floor((list.length-1)*.3)];
    for (let r=Math.max(0,Math.floor((z0-n)/LATTICE)-1);r<=Math.min(size-1,Math.ceil((z1-n)/LATTICE)+1);r++)
      for (let c=Math.max(0,Math.floor((x0-w)/LATTICE)-1);c<=Math.min(size-1,Math.ceil((x1-w)/LATTICE)+1);c++) out[r*size+c]=level;
  }
  // Land just beyond reach takes a neighbour's value, so interpolation stays sane at the rim.
  for (let pass=0;pass<3;pass++) {
    const src=out.slice();
    for (let r=0;r<size;r++) for (let c=0;c<size;c++) if (Number.isNaN(src[r*size+c])) {
      let sum=0,t=0;
      for (const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const x=c+i,z=r+j,v=x<0 || z<0 || x>=size || z>=size?NaN:src[z*size+x];
        if (!Number.isNaN(v)) {sum+=v;t++;}
      }
      if (t) out[r*size+c]=sum/t;
    }
  }
  const sample=(x,z)=>{
    const u=Math.max(0,Math.min(size-1.0001,(x-w)/LATTICE)),v=Math.max(0,Math.min(size-1.0001,(z-n)/LATTICE)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*size+i;
    let sum=0,t=0;
    const add=(y,g)=>{if (!Number.isNaN(y)) {sum+=y*g;t+=g;}};
    add(out[o],(1-a)*(1-b));add(out[o+1],a*(1-b));add(out[o+size],(1-a)*b);add(out[o+size+1],a*b);
    return t>1e-6?sum/t:NaN;
  };
  return {sample,values:out,size,steep(x,z) {
    const e=4,a=sample(x+e,z),b=sample(x-e,z),c=sample(x,z+e),d=sample(x,z-e);
    return Number.isNaN(a+b+c+d)?[0,0]:[(a-b)/(2*e),(c-d)/(2*e)];
  }};
}
