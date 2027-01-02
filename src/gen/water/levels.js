// The height of the water surface on an 8 m lattice. Every value depends only on
// survey cells within 50 m, so adjoining tiles agree without talking to each other:
// flattened lakes come out level, rivers follow their fall, dams keep their step.
import {insideShape} from '../recreation/geometry.js';
import {AROUND,barriers,fallsInSurvey,weld} from './steps.js';

export const LATTICE=8;
const SPREAD=5;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

// What lies round a node as far as POOL cells is seen whole by every tile that uses the node.
const POOL=5,HIGH=10,LEDGE=4,LIP=20;
/**
 * Where water falls ten metres and more, spray and a filled-in survey stand before it as a cone, and the cone is not water: the pool lies
 * as low there as it does a little way out. And what the survey plainly has up with the upper river is not the pool's, whatever side of
 * the line it is on; but a ledge below a mapped weir is no upper river: that lies across the line from it. Returns [[node, level]...].
 */
function pools({raw,weight,out,size,falls,mapped,parted}) {
  const list=new Float32Array((POOL*2+1)**2),changed=[],raised=new Map();
  for (let r=POOL;r<size-POOL;r++) for (let c=POOL;c<size-POOL;c++) {
    const o=r*size+c;
    if (!(weight[o]>.5) || Number.isNaN(out[o]) || !falls(o)) continue;
    let n=0,lo=Infinity,hi=-Infinity;
    for (let j=-POOL;j<=POOL;j++) for (let i=-POOL;i<=POOL;i++) {const k=o+j*size+i;if (weight[k]>.5) {const y=raw[k];list[n++]=y;if (y<lo) lo=y;if (y>hi) hi=y;}}
    if (n<10 || hi-lo<HIGH || mapped(o,LATTICE*1.5)) continue;
    const s=list.subarray(0,n).sort();
    lo=s[Math.floor((n-1)*.08)];hi=s[Math.floor((n-1)*.92)];
    const d=hi-lo;
    if (d<HIGH) continue;
    if (raw[o]>hi-d*.25) {
      if (out[o]>=hi-d*.5) continue;
      let least=Infinity,joined=true;
      if (mapped(o,POOL*LATTICE+4)) for (let j=-POOL;j<=POOL;j++) for (let i=-POOL;i<=POOL;i++) {
        const k=o+j*size+i,u=i*i+j*j;
        if (u>least || !(weight[k]>.5) || raw[k]<=s[n-1]-d*.1) continue;
        const own=!parted(o,k);
        joined=u<least?own:joined || own;least=u;
      }
      if (joined) raised.set(o,hi-d*.5);
      continue;
    }
    if (out[o]<=lo || out[o]>lo+d*.5 || mapped(o,POOL*LATTICE+4)) continue;
    // Less and less to where the upper water is out of sight.
    let near=Infinity;
    for (let j=-POOL;j<=POOL;j++) for (let i=-POOL;i<=POOL;i++) {const k=o+j*size+i;if (weight[k]>.5 && raw[k]>lo+d*.5) near=Math.min(near,Math.hypot(i,j));}
    changed.push([o,out[o]+(lo-out[o])*(1-smooth(POOL-1.5,POOL+.5,near))]);
  }
  // One reading up by itself is a rock in the pool.
  for (const [o,high] of raised) {
    let company=0;
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {const k=o+j*size+i;if (k!==o && (raised.has(k) || out[k]>=high)) company++;}
    if (company>1) changed.push([o,raw[o]]);
  }
  return changed;
}

// Puts the first n of a short list in rising order.
function rise(a,n) {
  for (let i=1;i<n;i++) {
    const v=a[i];
    let j=i-1;
    while (j>=0 && a[j]>v) {a[j+1]=a[j];j--;}
    a[j+1]=v;
  }
}

/**
 * dem {bounds,side,step,heights}; mask: Uint8 on the same lattice, kind code of each water node; core: 1 well inside water.
 * flats: [{outer,holes,box}] small bodies wholly inside the window; sea: level of salt water; salt, rivers, still: Sets of codes.
 * bars: lines that part the water (steps.js); falls: Set of the codes of water that may fall where no line is mapped.
 * spare: lines across the water, a list of pieces each, for where none is found (lines.js).
 * Returns {bars, found: the lines the survey alone shows, sample(x,z) -> level or NaN, steep(x,z) -> [dy/dx, dy/dz], values, size}.
 */
export function waterLevels(dem,mask,core,{flats=[],sea=0,salt=new Set(),rivers=new Set(),still=new Set(),bars=null,falls=null,spare=[]}={}) {
  const {bounds:[w,n],side,step,heights}=dem,ratio=Math.round(LATTICE/step),size=Math.floor((side-1)/ratio)+1;
  const raw=new Float32Array(size*size),weight=new Float32Array(size*size),rough=new Float32Array(size*size),salty=new Float32Array(size*size),runs=new Float32Array(size*size),stands=new Float32Array(size*size),use=new Float64Array(128),edge=new Float64Array(128);
  for (let r=0;r<size;r++) for (let c=0;c<size;c++) {
    let brine=0,total=0,river=0,lake=0,firm=0,loose=0;
    for (let j=-ratio/2;j<=ratio/2;j++) for (let i=-ratio/2;i<=ratio/2;i++) {
      const x=c*ratio+i,z=r*ratio+j;
      if (x<0 || z<0 || x>=side || z>=side) continue;
      const o=z*side+x;
      if (!mask[o]) continue;
      total++;
      if (salt.has(mask[o])) brine++; else if (rivers.has(mask[o])) river++; else if (still.has(mask[o])) lake++;
      if (core[o]) use[firm++]=heights[o];else edge[loose++]=heights[o];
    }
    const good=firm>2;
    if (!good) for (let k=0;k<loose;k++) use[firm++]=edge[k];
    if (!firm) continue;
    rise(use,firm);
    const o=r*size+c;
    raw[o]=use[Math.floor((firm-1)*.3)];
    weight[o]=good?1:.12;
    rough[o]=use[Math.floor((firm-1)*.85)]-use[Math.floor((firm-1)*.15)];
    salty[o]=brine/total;runs[o]=river/total;stands[o]=lake/total;
  }
  let found=[],own=null;
  const mapped=bars;
  if (falls?.size) {
    const use=new Uint8Array(size*size);
    let lo=Infinity,hi=-Infinity;
    for (let r=0;r<size;r++) for (let c=0;c<size;c++) if (weight[r*size+c]>.5 && falls.has(mask[Math.min(side-1,r*ratio)*side+Math.min(side-1,c*ratio)])) {const y=raw[r*size+c];use[r*size+c]=1;if (y<lo) lo=y;if (y>hi) hi=y;}
    if (hi-lo>1) found=fallsInSurvey({raw,use,size,at:(c,r)=>[w+c*LATTICE,n+r*LATTICE],near:(x,z)=>Boolean(bars?.near(x,z,36)),dry:(c,r)=>{const o=Math.min(side-1,r*ratio)*side+Math.min(side-1,c*ratio);return mask[o]?NaN:heights[o];}});
    // No further off than a neighbour may see too: what it finds reaches some 31 m past its edge.
    // (One piece alone is no answer: at the rim of what is in sight here it may be a boulder to the neighbour, who sees round it.)
    const seen=found.map(([a,b])=>[(a[0]+b[0])/2,(a[1]+b[1])/2]),shown=([[[x,z]]])=>seen.filter(p=>Math.hypot(p[0]-x,p[1]-z)<32).length>1;
    found.push(...spare.filter(l=>!shown(l.slice(l.length>>1))).flat());
    if (found.length) {weld(found);own=barriers(found);bars=barriers([...(mapped?.lines ?? []),...found]);}
  }
  const out=new Float32Array(size*size).fill(NaN),WIDE=2*SPREAD+1,cut=new Uint8Array(WIDE*WIDE),fade=new Float64Array(WIDE*WIDE),lips=new Map(),middle=(a,n)=>{rise(a,n);return a[n>>1];};
  for (let j=-SPREAD,k=0;j<=SPREAD;j++) for (let i=-SPREAD;i<=SPREAD;i++) fade[k++]=Math.exp(-(i*i+j*j)/7);
  for (let r=0;r<size;r++) for (let c=0;c<size;c++) {
    const o=r*size+c;
    // Readings beside the bank hold bank, so they count only where there is nothing better.
    let least=0;
    const px=w+c*LATTICE,pz=n+r*LATTICE,far=mapped?.near(px,pz,SPREAD*LATTICE+4),by=own?.near(px,pz,AROUND*LATTICE*1.5),
      lines=far?mapped.round(px,pz,SPREAD*LATTICE):null,ours=by?own.round(px,pz,AROUND*LATTICE):null,
      parted=far || by?(x,z)=>far && lines.parts(px,pz,w+x*LATTICE,n+z*LATTICE)?2:by && Math.abs(x-c)<=AROUND && Math.abs(z-r)<=AROUND && ours.parts(px,pz,w+x*LATTICE,n+z*LATTICE)?3:0:null;
    // What is seen from here, firm readings (core) before loose ones, and what lies beyond a line.
    let count=0,firm=0,nearest=Infinity,nearFirm=Infinity;
    const cutOff=[0,0],cutFirm=[0,0];
    for (let j=-SPREAD,k=0;j<=SPREAD;j++) for (let i=-SPREAD;i<=SPREAD;i++,k++) {
      const x=c+i,z=r+j;
      cut[k]=1;
      if (x<0 || z<0 || x>=size || z>=size || !weight[z*size+x]) continue;
      const sure=weight[z*size+x]>.5,d=i*i+j*j;
      const line=parted?.(x,z);
      if (line) {cutOff[line-2]++;if (sure) cutFirm[line-2]++;cut[k]=line;continue;}
      cut[k]=0;count++;if (d<nearest) nearest=d;
      if (sure) {firm++;if (d<nearFirm) nearFirm=d;}
    }
    if (!count) continue;
    if (firm) {least=.5;nearest=nearFirm;}
    // The level here: the lower part of the closest readings.
    const gather=(kind,sure,reach)=>{
      let m=0;
      for (let j=-SPREAD,k=0;j<=SPREAD;j++) for (let i=-SPREAD;i<=SPREAD;i++,k++) if (cut[k]===kind && i*i+j*j<=reach) {const q=(r+j)*size+c+i;if (!sure || weight[q]>.5) use[m++]=raw[q];}
      return m;
    };
    let m=gather(0,firm,Math.max(5,nearest+3));
    rise(use,m);
    const lower=use[Math.floor((m-1)*.25)];
    // Beside a step the survey's own slope reaches some way into either side: above it the higher readings are the water, below it the lower.
    let near=lower,lip=NaN;
    if (cutOff[0]+cutOff[1]) {
      // (On a ledge between a mapped weir and a fall over rock the nearer edge, that of the fall, tells above from below.)
      // Above the weir the weir does.
      const above=cutOff[0]>0 && cutOff[1]>0 && middle(use,gather(0,firm,Infinity))>middle(use,gather(2,cutFirm[0],Infinity))+.35;
      const line=cutOff[1] && !above?1:0,other=middle(use,gather(line+2,cutFirm[line],Infinity)),about=AROUND*AROUND*2;
      m=gather(0,firm,far && !line?Infinity:about);
      let d=m?middle(use,m)-other:0,part=d>0?.75:.2;
      // Under a low weir, with water far below in sight: that lies past a fall too far off to have a say here, and is none of this.
      const deep=far && !line && d<0 && falls?.size && m?use[Math.floor((m-1)*.92)]-use[Math.floor((m-1)*.08)]:0;
      if (deep>LEDGE) {
        // (Many times as far below as the weir is high, or it is the weir's own pool, with a ledge in it.)
        const n=gather(0,firm,Math.max(about,nearest)),y=middle(use,n);
        if (other-y<LEDGE && deep>(other-y)*6) {d=y-other;m=n;part=.5;} else {m=gather(0,firm,Infinity);rise(use,m);}
      }
      if (Math.abs(d)>.35) near=use[Math.floor((m-1)*part)];
      // The river comes to the edge of a fall at one height all along it: that of what lies level above it, not of the slope the survey has beside it.
      if (line && d>2 && own.near(px,pz,LATTICE*1.5)) {
        m=gather(0,firm,LIP);rise(use,m);
        // (And not that of the river above the next fall upstream.)
        while (m>1 && use[m-1]>near+Math.max(.6,d*.35)) m--;
        const least=other+(use[Math.floor((m-1)*.92)]-other)*.85;
        let k=0;
        while (k<m-1 && use[k]<least) k++;
        // Where most of them lie.
        for (let i=k,best=0;i<m;i++) {
          let sum=0,t=0;
          for (let j=k;j<m;j++) {const g=Math.exp(-((use[j]-use[i])**2)/.45);sum+=use[j]*g;t+=g;}
          if (t>best) {best=t;lip=Math.fround(sum/t);}
        }
        lips.set(o,lip);
      }
    }
    let sum=0,total=0,noise=0,brine=0,river=0,lake=0,g0=0;
    for (let j=-SPREAD,q=0;j<=SPREAD;j++) for (let i=-SPREAD;i<=SPREAD;i++,q++) {
      const k=(r+j)*size+c+i;
      if (cut[q] || weight[k]<=least) continue;
      const d=raw[k]-near,g=fade[q]*weight[k];
      noise+=rough[k]*g;brine+=salty[k]*g;river+=runs[k]*g;lake+=stands[k]*g;g0+=g;
      const b=g*Math.exp(-d*d/.45);
      sum+=raw[k]*b;total+=b;
    }
    let y=lip===lip?lip:total?sum/total:near;
    noise/=g0;brine/=g0;river/=g0;lake/=g0;
    // The sea stands at one height, whatever the survey's day and make.
    // A river below it was flown at low tide: it meets the sea level, not down a step.
    const tide=y<sea?brine+river:brine;
    if (tide>.3 && Math.abs(y-sea)<2.6) y+=(sea-y)*smooth(.3,.95,tide);
    // Where the survey holds sea floor instead of a surface, the sea stands over it. A lake or pond on low ground is no sea.
    const bottom=Math.max(brine,y<sea && y>sea-40?smooth(.45,1.1,noise)*(1-lake):0);
    if (y<sea+1.6 || brine>.9) y+=(sea-y)*bottom;
    out[o]=y;
  }
  // Two shelves of an edge run into each other, unless the survey shows a step of its own.
  for (const [o,y] of lips) {
    if (out[o]!==y) continue; // (the sea has it)
    let sum=0,t=0;
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {const v=lips.get(o+j*size+i);if (Math.abs(v-y)<2) {sum+=v;t++;}}
    out[o]=sum/t;
  }
  if (falls?.size) {
    const at=o=>[w+o%size*LATTICE,n+Math.floor(o/size)*LATTICE];
    for (const [o,y] of pools({raw,weight,out,size,falls:o=>falls.has(mask[Math.min(side-1,Math.floor(o/size)*ratio)*side+Math.min(side-1,o%size*ratio)]),
      mapped:(o,d)=>Boolean(mapped?.near(...at(o),d)),parted:(o,k)=>mapped.parts(...at(o),...at(k))})) out[o]=y;
  }
  // Small bodies are level throughout.
  for (const body of flats) {
    if (bars?.lines.some(l=>l.some(p=>insideShape(p[0],p[1],body)))) continue;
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
        const x=c+i,z=r+j,v=x<0 || z<0 || x>=size || z>=size || mapped?.parts(w+c*LATTICE,n+r*LATTICE,w+x*LATTICE,n+z*LATTICE)?NaN:src[z*size+x];
        if (!Number.isNaN(v)) {sum+=v;t++;}
      }
      if (t) out[r*size+c]=sum/t;
    }
  }
  // Beside a line only the nodes on one's own side count.
  const split=bars?new Uint8Array(size*size):null;
  if (bars) for (let r=0;r<size;r++) for (let c=0;c<size;c++) if (bars.near(w+(c+.5)*LATTICE,n+(r+.5)*LATTICE,LATTICE*.75)) split[r*size+c]=1;
  const inside=new Map(),local=new Map(),about=(kept,cell,i,j,r)=>{
    let lines=kept.get(cell);
    if (!lines) kept.set(cell,lines=bars.round(w+(i+.5)*LATTICE,n+(j+.5)*LATTICE,r));
    return lines;
  };
  const mine=(x,z,i,j)=>{
    const cell=j*size+i;
    let sum=0,t=0,best=Infinity,held=NaN,lines=about(inside,cell,i,j,LATTICE*.5+.01);
    // The cell's own corners settle it nearly always; only a point shut off from them looks further.
    for (let q=j;q<=j+1;q++) for (let p=i;p<=i+1;p++) {
      const y=out[q*size+p],nx=w+p*LATTICE,nz=n+q*LATTICE;
      if (p>=size || q>=size || Number.isNaN(y) || Math.abs(nx-x)>=LATTICE || Math.abs(nz-z)>=LATTICE || lines.parts(x,z,nx,nz)) continue;
      const g=(1-Math.abs(nx-x)/LATTICE)*(1-Math.abs(nz-z)/LATTICE);
      sum+=y*g;t+=g;
    }
    if (t>.02) return sum/t;
    sum=t=0;lines=about(local,cell,i,j,LATTICE*3);
    for (let q=j-2;q<=j+3;q++) for (let p=i-2;p<=i+3;p++) {
      if (p<0 || q<0 || p>=size || q>=size || Number.isNaN(out[q*size+p])) continue;
      const nx=w+p*LATTICE,nz=n+q*LATTICE,g=(1-Math.abs(nx-x)/LATTICE)*(1-Math.abs(nz-z)/LATTICE),near=Math.abs(nx-x)<LATTICE && Math.abs(nz-z)<LATTICE,d=Math.hypot(nx-x,nz-z);
      if ((!near && (t>.02 || d>=best)) || lines.parts(x,z,nx,nz)) continue;
      if (near) {sum+=out[q*size+p]*g;t+=g;}
      if (d<best) {best=d;held=out[q*size+p];}
    }
    return t>.02?sum/t:held;
  };
  const sample=(x,z)=>{
    const u=Math.max(0,Math.min(size-1.0001,(x-w)/LATTICE)),v=Math.max(0,Math.min(size-1.0001,(z-n)/LATTICE)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*size+i;
    if (split?.[o]) return mine(x,z,i,j);
    let sum=0,t=0;
    const add=(y,g)=>{if (!Number.isNaN(y)) {sum+=y*g;t+=g;}};
    add(out[o],(1-a)*(1-b));add(out[o+1],a*(1-b));add(out[o+size],(1-a)*b);add(out[o+size+1],a*b);
    return t>1e-6?sum/t:NaN;
  };
  // Does a line run through the cell of a point? Where none does at either end of 4 m, none lies between.
  const cellOf=(x,z)=>Math.max(0,Math.min(size-2,Math.floor((z-n)/LATTICE)))*size+Math.max(0,Math.min(size-2,Math.floor((x-w)/LATTICE)));
  return {bars,found,sample,values:out,size,steep(x,z) {
    const e=4,cut=split?split[cellOf(x,z)]:0,on=(p,q)=>split && (cut || split[cellOf(p,q)]) && bars.parts(x,z,p,q)?sample(x,z):sample(p,q),a=on(x+e,z),b=on(x-e,z),c=on(x,z+e),d=on(x,z-e);
    return Number.isNaN(a+b+c+d)?[0,0]:[(a-b)/(2*e),(c-d)/(2*e)];
  }};
}
