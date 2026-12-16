// Finds tree crowns in aerial imagery. Trees are vegetation that is darker and
// rougher than mown grass and throws shadow; lawn and crops are smooth.
import {missingTap} from '../../data/imagery.js';
import {boxBlur,distanceInside,makeGrid,otsu} from './raster.js';

const STEP=.5;
// Logistic weights fitted to LiDAR canopy at four unlike places (bench/vegetation-measure.mjs reports the fit).
const MODEL={bias:.929,dark:2.233,veg:2.849,speck:-4.5,rough:-1.67,nir:-1.907,cast:-.695,shut:-.578,deep:-.23,local:1.304/40,plain:-289,even:-53.6,light:-1.2};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ramp=(v,a,b)=>clamp((v-a)/(b-a),0,1);

/** Read imagery into float layers over `box`. Cells with no photo have valid=0. */
export function sampleImagery(imagery,box,step=STEP) {
  const grid=makeGrid(box,step),{size,width,height}=grid;
  const out={grid,luma:new Float32Array(size),veg:new Float32Array(size),nir:new Float32Array(size),
    warm:new Float32Array(size),rgb:new Uint8Array(size*3),valid:new Uint8Array(size),infrared:false};
  if (imagery.blocks?.size && [...imagery.blocks.values()].every(b=>b.rgb && b.cir && b.size)) return sampleBlocks(imagery.blocks,grid,out);
  const c=[0,0,0];
  for (let j=0,k=0;j<height;j++) for (let i=0;i<width;i++,k++) {
    const x=grid.x(i),z=grid.z(j);
    if (!imagery.color(x,z,c)) continue;
    const [r,g,b]=c,sum=r+g+b+1;
    out.valid[k]=1;
    out.rgb[k*3]=r;out.rgb[k*3+1]=g;out.rgb[k*3+2]=b;
    out.luma[k]=.3*r+.59*g+.11*b;
    out.warm[k]=(r-b)/sum;
    const ndvi=imagery.ndvi(x,z);
    // Excess green stands in for NDVI where the infrared image failed.
    if (ndvi!=null) {out.veg[k]=ndvi;out.nir[k]=imagery.nir(x,z);out.infrared=true;}
    else {out.veg[k]=(2*g-r-b)/sum*2.2;out.nir[k]=g;}
  }
  return out;
}

// nir blurred at r=2 by segmentCanopy, for splitCrowns on the same layers.
const NIR_MEAN=new WeakMap();

// The same reading straight from the photograph blocks (as data/imagery.js imagerySampler interpolates them), each cell's
// colour and infrared taken in one look instead of three.
function sampleBlocks(blocks,grid,out) {
  const {width,height}=grid,{luma,veg,nir,warm,rgb:bytes,valid}=out;
  let bx=NaN,bz=NaN,held=null,rgb=null,cir=null,west=0,north=0,ku=0,kv=0,size=0;
  for (let j=0,k=0;j<height;j++) {
    const z=grid.z(j),cz=Math.floor(z/BLOCK);
    for (let i=0;i<width;i++,k++) {
      const x=grid.x(i),cx=Math.floor(x/BLOCK);
      if (cx!==bx || cz!==bz) {
        bx=cx;bz=cz;held=blocks.get(`${cx},${cz}`) ?? null;
        if (held) {const [w,n,e,s]=held.bounds;size=held.size;west=w;north=n;ku=size/(e-w);kv=size/(s-n);rgb=held.rgb;cir=held.cir;}
      }
      if (!held) continue;
      const u=(x-west)*ku-.5,v=(z-north)*kv-.5,ii=Math.floor(u),jj=Math.floor(v),a=u-ii,b=v-jj,o=(jj*size+ii)*4,q=o+size*4,c=1-a,d=1-b;
      if (held.masked && missingTap(rgb,o,q,a,b)) continue;
      const r=(rgb[o]*c+rgb[o+4]*a)*d+(rgb[q]*c+rgb[q+4]*a)*b,g=(rgb[o+1]*c+rgb[o+5]*a)*d+(rgb[q+1]*c+rgb[q+5]*a)*b,bl=(rgb[o+2]*c+rgb[o+6]*a)*d+(rgb[q+2]*c+rgb[q+6]*a)*b;
      const sum=r+g+bl+1;
      valid[k]=1;
      bytes[k*3]=r;bytes[k*3+1]=g;bytes[k*3+2]=bl;
      luma[k]=.3*r+.59*g+.11*bl;
      warm[k]=(r-bl)/sum;
      const ir=(cir[o]*c+cir[o+4]*a)*d+(cir[q]*c+cir[q+4]*a)*b,red=(cir[o+1]*c+cir[o+5]*a)*d+(cir[q+1]*c+cir[q+5]*a)*b;
      veg[k]=(ir-red)/(ir+red+1);nir[k]=ir;out.infrared=true;
    }
  }
  return out;
}
const BLOCK=512;

/** Per-cell tree score (0..1) and the tree mask. `farm` marks crop cells, `block` marks roofs/water/pavement (2 = never).
 *  figures(x,z): what the country round calls lawn, crown and shade, smooth in position (world/evidence-ground.js); else this window's own. */
export function segmentCanopy(layers,{farm=null,block=null,figures=null}={}) {
  const {grid,luma,veg,nir,valid,rgb}=layers,{width,height,size}=grid;
  const blur=(a,r,out)=>boxBlur(a,width,height,r,out);
  const vegMean=blur(veg,1),nirMean=blur(nir,2);
  NIR_MEAN.set(layers,nirMean);
  // Vegetation floor: split this photo's own NDVI histogram, inside sane limits.
  const field=figures && spread(grid,figures),floor=field?field.mean[0]:clamp(otsu(veg,-.35,.6).threshold,.07,.2);
  const flat_=v=>new Float32Array(size).fill(v),floorAt=field?field.at[0]:flat_(floor);
  const green=new Float32Array(size),lumaGreen=new Float32Array(size),squareGreen=new Float32Array(size),vigour=[];
  let photo=0,count=0,seen=0;
  for (let k=0;k<size;k++) if (valid[k]) {
    photo+=luma[k];count++;
    if (vegMean[k]>floorAt[k]*.7 && rgb[k*3+1]>=rgb[k*3]*.84) {
      green[k]=1;lumaGreen[k]=luma[k];squareGreen[k]=luma[k]*luma[k];
      if (!(k%5)) {if (field) seen++;else vigour.push(nirMean[k]);}
    }
  }
  if (!count || (field?seen:vigour.length)<20) return {mask:new Uint8Array(size),score:new Float32Array(size),floor,count,vegMean,rough:new Float32Array(size),lawn:120,bright:120};
  photo/=count;
  if (!field) vigour.sort((a,b)=>a-b);
  const bright=field?field.mean[3]:vigour[Math.floor(vigour.length*.7)],brightAt=field?field.at[3]:flat_(bright);
  // Roughness among vegetation only, so a kerb or wall beside a lawn does not count.
  // The horizontal pass reads the whole source into scratch before the
  // vertical pass writes its result. Reuse only private, last-use layers.
  const inPlace=(a,r)=>boxBlur(a,width,height,r,a);
  const n=blur(green,3),m=inPlace(lumaGreen,3),q=inPlace(squareGreen,3),rough=new Float32Array(size),soft=[];
  for (let k=0;k<size;k++) if (n[k]>.04) {
    const mean=Math.fround(m[k]/n[k]);
    rough[k]=Math.sqrt(Math.max(0,q[k]/n[k]-mean*mean))/(mean+18);
    if (!field && green[k] && rough[k]<.05 && !(k%3)) soft.push(mean);
  }
  // What lawn looks like here: the smooth part of the vegetation.
  if (!field) soft.sort((a,b)=>a-b);
  const lawn=field?field.mean[2]:soft.length>size*.0015?clamp(soft[Math.floor(soft.length*.5)],Math.max(88,photo*.75),165):clamp(photo*.95,90,150);
  // The three roughness sums are dead. Reuse their grids for the next
  // three work layers; nothing in the returned segmentation aliases them.
  const shade=n,lawnAt=field?field.at[2]:flat_(lawn),photoAt=field?field.at[1]:flat_(photo);
  for (let k=0;k<size;k++) shade[k]=valid[k] && (luma[k]<Math.min(58,photoAt[k]*.46) || nir[k]<brightAt[k]*.34)?1:0;
  // Grain at leaf scale: one hard edge (a wall's shadow on a lawn) adds little, a crown is grain all through.
  const near=blur(luma,1,m),grain=q;
  for (let k=0;k<size;k++) grain[k]=Math.abs(luma[k]-near[k])/(near[k]+18);
  const speck=inPlace(grain,3),tone=blur(luma,2),wide=blur(luma,8),cast=blur(shade,7),shut=inPlace(shade,1),score=new Float32Array(size),lush=[];
  if (!field) {
    for (let k=0;k<size;k+=5) if (vegMean[k]>floor) lush.push(vegMean[k]);
    lush.sort((a,b)=>a-b);
  }
  const fullAt=field?field.at[4]:flat_(lush.length?Math.max(floor+.05,lush[Math.floor(lush.length*.9)]):.4);
  for (let k=0;k<size;k++) {
    if (!green[k] || block?.[k]===2) continue;
    const dark=1-tone[k]/lawnAt[k];
    let s=1/(1+Math.exp(-(MODEL.bias+MODEL.dark*dark+MODEL.veg*vegMean[k]/fullAt[k]+MODEL.speck*Math.min(.06,speck[k])+MODEL.rough*Math.min(.2,rough[k])
      +MODEL.nir*nirMean[k]/brightAt[k]+MODEL.cast*cast[k]+MODEL.shut*shut[k]+MODEL.deep*Math.max(0,dark-.35)+MODEL.local*(tone[k]-wide[k])
      +MODEL.plain*Math.max(0,.0125-speck[k])+MODEL.even*Math.max(0,.05-rough[k])+MODEL.light*Math.max(0,.04-dark))));
    // Shaded grass is as green as a crown but dark in infrared.
    s*=ramp(vegMean[k],floorAt[k]*.75,floorAt[k]+.03)*ramp(nirMean[k]/brightAt[k],.36,.56);
    // Smooth and no darker than the lawns here: it is one.
    if (rough[k]<.045 && dark<.12) s*=.45;
    if (tone[k]>lawnAt[k]*1.2) s*=.6;
    if (farm?.[k]) s*=.5;
    score[k]=s;
  }
  const smooth=inPlace(score,2),mask=new Uint8Array(size);
  // Trim the blur's fringe: lit lawn beside a crown, and the shadow it throws.
  // Tone, wide and cast contributed to score for the last time above.
  const fine=near,fineNir=blur(nir,1,tone),fine2=wide;
  for (let k=0;k<size;k++) fine2[k]=luma[k]*luma[k];
  inPlace(fine2,1);
  for (let k=0;k<size;k++) fine2[k]=Math.sqrt(Math.max(0,fine2[k]-fine[k]*fine[k]))/(fine[k]+18);
  const flat=inPlace(fine2,1),shadow=cast;
  for (let k=0;k<size;k++) shadow[k]=valid[k] && nir[k]<brightAt[k]*.34?1:0;
  const rim=inPlace(shadow,2);
  for (let k=0;k<size;k++) {
    const fringe=fine[k]>lawnAt[k]*.9 && flat[k]<.034 || fineNir[k]<brightAt[k]*.34 || rim[k]>.1 && (fine[k]>lawnAt[k]*.8 || fineNir[k]<brightAt[k]*.5);
    mask[k]=smooth[k]>.5 && green[k] && !fringe?1:0;
  }
  tidyMask(mask,width,height);
  return {mask,score:smooth,floor,lawn,bright,count,vegMean,rough};
}

// Figures over the grid, on a 16 m lattice of the world with straight lines between.
function spread(grid,figures) {
  const Q=16,{width,height,size,step,w,n}=grid,w0=Math.floor(w/Q)*Q,n0=Math.floor(n/Q)*Q,cols=Math.ceil(width*step/Q)+2,rows=Math.ceil(height*step/Q)+2;
  const KEYS=['floor','photo','lawn','bright','full'],nodes=new Float32Array(cols*rows*5),at=KEYS.map(()=>new Float32Array(size)),mean=[0,0,0,0,0],out={};
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {figures(w0+i*Q,n0+j*Q,out);KEYS.forEach((k,t)=>{nodes[(j*cols+i)*5+t]=out[k];});}
  // Where each column falls between lattice nodes is the same on every row: worked out once. Each figure's mean still adds its cells in order.
  const left=new Int32Array(width),frac=new Float64Array(width);
  for (let c=0;c<width;c++) {const u=(w+(c+.5)*step-w0)/Q,i=Math.floor(u);left[c]=i*5;frac[c]=u-i;}
  for (let r=0,o=0;r<height;r++,o+=width) {
    const v=(n+(r+.5)*step-n0)/Q,j=Math.floor(v),b=v-j,d=1-b,row=j*cols*5;
    for (let t=0;t<5;t++) {
      const out=at[t],top=row+t,low=top+cols*5;
      let m=mean[t];
      for (let c=0;c<width;c++) {
        const a=frac[c],e=1-a,p=top+left[c],q=low+left[c];
        const y=(nodes[p]*e+nodes[p+5]*a)*d+(nodes[q]*e+nodes[q+5]*a)*b;
        out[o+c]=y;m+=y/size;
      }
      mean[t]=m;
    }
  }
  return {at,mean};
}

// Majority vote removes speckle and closes pinholes without moving edges much.
// The mean of nine 0/1 cells (edges clamped) is over a half exactly when five or more are set: counted in whole numbers,
// the same mask as thresholding the float box blur (the blur's rounding is far smaller than the 1/18 either side).
function tidyMask(mask,width,height) {
  if (width<2 || height<2) {
    for (let pass=0;pass<2;pass++) {
      const m=boxBlur(mask,width,height,1);
      for (let k=0;k<mask.length;k++) mask[k]=m[k]>.5?1:0;
    }
    return;
  }
  const row=new Uint8Array(mask.length),last=width-1;
  for (let pass=0;pass<2;pass++) {
    for (let j=0,o=0;j<height;j++,o+=width) {
      row[o]=mask[o]*2+mask[o+1];
      for (let i=1;i<last;i++) row[o+i]=mask[o+i-1]+mask[o+i]+mask[o+i+1];
      row[o+last]=mask[o+last-1]+mask[o+last]*2;
    }
    for (let j=0,o=0;j<height;j++,o+=width) {
      const up=j?o-width:o,down=j<height-1?o+width:o;
      for (let i=0;i<width;i++) mask[o+i]=row[up+i]+row[o+i]+row[down+i]>=5?1:0;
    }
  }
}

/**
 * Split the mask into crowns: [{x,z,radius,area,vigor,nir,luma,rgb,solitary,edge}].
 * Markers are local maxima of a relief mixing distance to the blob edge and
 * sunlit brightness; a priority flood then gives every cell to one crown.
 */
export function splitCrowns(layers,mask,{minRadius=1,typical=4,bright=0}={}) {
  const {grid,luma,veg,nir,rgb}=layers,{width,height,size,step}=grid;
  // An open field or clear lake has no peaks to find or flood.
  if (!mask.some(Boolean)) return {crowns:[],label:new Int32Array(size).fill(-1),depth:new Float32Array(size)};
  const inside=distanceInside(mask,width,height,step,30);
  const lit=boxBlur(NIR_MEAN.get(layers) ?? boxBlur(nir,width,height,2),width,height,2),wide=boxBlur(nir,width,height,8);
  boxBlur(wide,width,height,4,wide);
  const relief=lit;
  let cells=0;
  for (let k=0;k<size;k++) {
    if (!mask[k]) {relief[k]=0;continue;}
    cells++;
    const contrast=clamp((lit[k]-wide[k])/Math.max(18,wide[k]*.22),-1.2,1.2);
    relief[k]=Math.min(inside[k],typical)+contrast*typical*.42;
  }
  const seeds=[];
  for (let j=1;j<height-1;j++) for (let i=1;i<width-1;i++) {
    const k=j*width+i;
    if (!mask[k] || inside[k]<minRadius*.55) continue;
    // Isolated crowns need one seed; closed canopy is split at its usual spacing.
    const window=clamp(inside[k]*.7,1.5,typical*.75),r=Math.ceil(window/step);
    // The nearest first (always inside the window): most cells have a higher neighbour.
    let top=true;
    for (let b=-1;b<=1 && top;b++) for (let a=-1;a<=1;a++) {
      const q=k+b*width+a;
      if (relief[q]>relief[k] || (relief[q]===relief[k] && q<k)) {top=false;break;}
    }
    for (let b=-r;b<=r && top;b++) for (let a=-r;a<=r;a++) {
      if (a*a+b*b>r*r) continue;
      const y=j+b,x=i+a;
      if (x<0 || y<0 || x>=width || y>=height) continue;
      const q=y*width+x;
      if (relief[q]>relief[k] || (relief[q]===relief[k] && q<k)) {top=false;break;}
    }
    if (top) seeds.push(k);
  }
  // A cell is labelled before enqueueing it, so even a completely wooded
  // tile can never enqueue more entries than there are masked cells.
  const label=new Int32Array(size).fill(-1),heap=new MaxHeap(cells);
  seeds.forEach((k,s)=>{label[k]=s;heap.push(k,relief[k]);});
  while (heap.length) {
    const k=heap.pop(),s=label[k],home=seeds[s],hx=home%width,hy=(home-hx)/width,i=k%width,j=(k-i)/width;
    const take=q=>{
      if (q<0 || !mask[q] || label[q]>=0) return;
      const x=q%width,y=(q-x)/width,far=Math.hypot(x-hx,y-hy)*step;
      if (far>typical*2.6) return;
      label[q]=s;
      heap.push(q,relief[q]-far*.12);
    };
    take(i?k-1:-1);take(i<width-1?k+1:-1);take(j?k-width:-1);take(j<height-1?k+width:-1);
  }
  absorbSlivers(label,seeds.length,width,height,1.5/step);
  const acc=seeds.map(()=>({n:0,x:0,z:0,xx:0,xz:0,zz:0,veg:0,nir:0,luma:0,r:0,g:0,b:0,w:0,open:0,rim:0,edge:false}));
  for (let k=0;k<size;k++) {
    const s=label[k];
    if (s<0) continue;
    const a=acc[s],i=k%width,j=(k-i)/width,w=.25+Math.max(0,luma[k])/60;
    a.n++;a.x+=i;a.z+=j;a.veg+=veg[k];a.nir+=nir[k];a.luma+=luma[k];
    a.xx+=i*i;a.xz+=i*j;a.zz+=j*j;
    a.r+=rgb[k*3]*w;a.g+=rgb[k*3+1]*w;a.b+=rgb[k*3+2]*w;a.w+=w;
    if (!i || !j || i===width-1 || j===height-1) {a.edge=true;continue;}
    if (label[k-1]!==s) {a.rim++;if (!mask[k-1]) a.open++;}
    if (label[k+1]!==s) {a.rim++;if (!mask[k+1]) a.open++;}
    if (label[k-width]!==s) {a.rim++;if (!mask[k-width]) a.open++;}
    if (label[k+width]!==s) {a.rim++;if (!mask[k+width]) a.open++;}
  }
  const crowns=[];
  for (const a of acc) {
    if (!a.n) continue;
    const area=a.n*step*step,radius=Math.sqrt(area/Math.PI);
    if (radius<minRadius) continue;
    // Building shade beside a lawn: dark in infrared, with no lit crown anywhere.
    if (bright && a.nir/a.n<bright*.56 && a.luma/a.n<62 && radius<3) continue;
    // Principal axes of the footprint. Integer products before division keep the same answer in either tile's grid.
    // Scale one axis up and the other down, preserving area. A long fragment may be several trees.
    const xx=a.n*a.xx-a.x*a.x,zz=a.n*a.zz-a.z*a.z,xz=a.n*a.xz-a.x*a.z;
    const skew=Math.hypot(xx-zz,2*xz)/(xx+zz || 1);
    const aspect=1+clamp((skew-.06)*.48,0,.23),yaw=-.5*Math.atan2(2*xz,xx-zz);
    crowns.push({x:grid.w+(a.x/a.n+.5)*step,z:grid.n+(a.z/a.n+.5)*step,radius,area,aspect,yaw,vigor:a.veg/a.n,nir:a.nir/a.n,luma:a.luma/a.n,
      rgb:[a.r/a.w,a.g/a.w,a.b/a.w],solitary:a.rim?a.open/a.rim:1,edge:a.edge});
  }
  return {crowns,label,depth:inside};
}

// Give fragments too small to be a tree of their own to the crown they touch most.
function absorbSlivers(label,count,width,height,minCells) {
  const area=new Int32Array(count),limit=Math.PI*minCells*minCells;
  for (const s of label) if (s>=0) area[s]++;
  const touch=new Map(),meet=(a,b)=>{
    let m=touch.get(a);
    if (!m) touch.set(a,m=new Map());
    m.set(b,(m.get(b) ?? 0)+1);
  };
  for (let j=1;j<height;j++) for (let i=1;i<width;i++) {
    const k=j*width+i,s=label[k];
    if (s<0) continue;
    for (let e=0;e<2;e++) {
      const t=label[e?k-width:k-1];
      if (t<0 || t===s) continue;
      if (area[s]<limit) meet(s,t);
      if (area[t]<limit) meet(t,s);
    }
  }
  const into=Int32Array.from({length:count},(_,i)=>i);
  for (const [a,m] of [...touch].sort((x,y)=>area[x[0]]-area[y[0]])) {
    let best=-1,most=0;
    for (const [b,n] of m) if (n>most && b!==a) {most=n;best=b;}
    if (best<0) continue;
    let root=best;
    while (into[root]!==root) root=into[root];
    if (root===a || area[a]>=limit) continue;
    into[a]=root;area[root]+=area[a];
  }
  for (let k=0;k<label.length;k++) {
    let s=label[k];
    if (s<0) continue;
    while (into[s]!==s) s=into[s];
    label[k]=s;
  }
}

class MaxHeap {
  constructor(capacity) {this.keys=new Int32Array(capacity);this.rank=new Float32Array(capacity);this.length=0;}
  push(key,rank) {
    let i=this.length++;
    const {keys,rank:r}=this;
    while (i) {
      const p=(i-1)>>1;
      if (r[p]>=rank) break;
      keys[i]=keys[p];r[i]=r[p];i=p;
    }
    keys[i]=key;r[i]=rank;
  }
  pop() {
    const {keys,rank:r}=this,top=keys[0],key=keys[--this.length],rank=r[this.length],n=this.length;
    let i=0;
    for (;;) {
      let c=2*i+1;
      if (c>=n) break;
      if (c+1<n && r[c+1]>r[c]) c++;
      if (r[c]<=rank) break;
      keys[i]=keys[c];r[i]=r[c];i=c;
    }
    keys[i]=key;r[i]=rank;
    return top;
  }
}

/** Conifers reflect clearly less infrared and are darker and narrower than their broadleaf neighbours. 0..1. */
export function coniferLikelihood(crown,stats) {
  const nir=(stats.nir-crown.nir)/Math.max(12,stats.nirSpread),dark=(stats.luma-crown.luma)/Math.max(8,stats.lumaSpread);
  const [r,g,b]=crown.rgb,blue=clamp((b/(g+1)-.72)*3,-.5,.8);
  return clamp(.5+.28*nir+.14*dark+.2*blue-clamp((crown.radius-3.6)*.16,-.15,.5),0,1);
}

export function crownStats(crowns) {
  const spread=key=>{
    const v=crowns.map(c=>c[key]).sort((a,b)=>a-b),at=p=>v[Math.min(v.length-1,Math.floor(v.length*p))] ?? 0;
    return [at(.5),(at(.84)-at(.16))/2];
  };
  const [nir,nirSpread]=spread('nir'),[luma,lumaSpread]=spread('luma');
  return {nir,nirSpread,luma,lumaSpread};
}
