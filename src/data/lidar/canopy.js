// Canopy height model and individual crowns.
import {linearCells} from './linear.js';
const LOW=2,HIGH=45;

/** Which points are tree returns. `roofTop(index)` is a building's height above ground, NaN when unknown. */
export function treePoints(points,profile,footprints,roofTop) {
  const picked=[],bridge=bridgeDecks(points);
  for (let i=0;i<points.n;i++) {
    const h=points.hag[i],c=points.cls[i];
    if (h<LOW || h>HIGH) continue;
    const green=c>=3 && c<=5;
    if (profile.vegetation?!green:!(green || c<=1 || c===12 || c>=23 && c<40 || c>=64)) continue;
    if (bridge && points.hag[i]<bridge(points.x[i],points.z[i])+4.5) continue; // rails and traffic on a deck
    const building=footprints.near(points.x[i],points.z[i]);
    // Branches over a roof count only when they clearly clear it.
    if (building>=0 && !(h>roofTop(building)+1.5)) continue;
    picked.push(i);
  }
  return dropLinear(points,picked,footprints);
}

/**
 * Remove wires, and wall or eave returns that miss their footprint: within 2.5 m all their neighbours lie along one
 * line, and (away from buildings) nothing hangs near the ground. Crowns and hedges are wider than that.
 */
export function dropLinear(points,picked,footprints) {
  if (picked.length<6) return picked;
  let w=Infinity,n=Infinity,e=-Infinity,s=-Infinity;
  for (const i of picked) {
    w=Math.min(w,points.x[i]);e=Math.max(e,points.x[i]);
    n=Math.min(n,points.z[i]);s=Math.max(s,points.z[i]);
  }
  const cols=Math.floor(e-w)+1,rows=Math.floor(s-n)+1;
  if (cols*rows>4e6) return picked;
  const linear=new Uint8Array(cols*rows),cellOf=i=>Math.floor(points.z[i]-n)*cols+Math.floor(points.x[i]-w);
  linearCells(points,picked,w,n,cols,rows,5,(i,j,h,vary,mx,mz)=>{
    if (h>4 && vary<2.2 && h-2*vary>3 || footprints?.beside(w+mx,n+mz)>=0) linear[j*cols+i]=1;
  });
  return picked.filter(i=>!linear[cellOf(i)]);
}

/** Deck height above the bare earth near class 17 returns: the ground model runs underneath. */
function bridgeDecks(points) {
  const decks=new Map(),key=(x,z)=>Math.floor(x/2)*65537+Math.floor(z/2);
  for (let i=0;i<points.n;i++) if (points.cls[i]===17) {
    for (let a=-2;a<3;a++) for (let b=-2;b<3;b++) {
      const k=key(points.x[i]+a*2,points.z[i]+b*2);
      if (!(decks.get(k)>=points.hag[i])) decks.set(k,points.hag[i]);
    }
  }
  return decks.size?(x,z)=>decks.get(key(x,z)) ?? -99:null;
}

export const cellFor=density=>density>=4?.5:density>=1.4?.75:1;

/** {cols,rows,cell,box,height,hits}: highest return per cell, each return spread over a footprint-sized disc. */
export function canopyModel(points,picked,box,cell) {
  const cols=Math.ceil((box[2]-box[0])/cell),rows=Math.ceil((box[3]-box[1])/cell);
  const raw=new Float32Array(cols*rows),hits=new Uint16Array(cols*rows);
  const spreadRadius=.32,offsets=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
  for (const i of picked) {
    const h=points.hag[i];
    for (let q=0;q<5;q++) {
      const a=Math.floor((points.x[i]+offsets[q][0]*spreadRadius-box[0])/cell),b=Math.floor((points.z[i]+offsets[q][1]*spreadRadius-box[1])/cell);
      if (a<0 || b<0 || a>=cols || b>=rows) continue;
      const c=b*cols+a;
      if (h>raw[c]) raw[c]=h;
      if (!q) hits[c]++;
    }
  }
  return {cols,rows,cell,box,height:fillPits(raw,cols,rows),hits};
}

/** Close single-cell gaps and replace returns that fell deep through a crown. */
export function fillPits(source,cols,rows,passes=2) {
  let height=source;
  const around=new Float32Array(8);
  for (let pass=0;pass<passes;pass++) {
    const next=height.slice();
    for (let j=1;j<rows-1;j++) for (let i=1;i<cols-1;i++) {
      const c=j*cols+i;
      let n=0,peak=0;
      for (let b=-cols;b<=cols;b+=cols) for (let a=-1;a<2;a++) {
        const h=height[c+a+b];
        if ((a || b) && h>0) {around[n++]=h;if (h>peak) peak=h;}
      }
      // Most cells cannot be pits even at the maximum neighbouring
      // height. Sort only the remaining short lists in the scratch buffer.
      if (n<5 || height[c]>=peak*.62) continue;
      for (let q=1;q<n;q++) {
        const h=around[q];
        let k=q;
        while (k>0 && around[k-1]>h) {around[k]=around[k-1];k--;}
        around[k]=h;
      }
      const mid=around[n>>1];
      if (height[c]<mid*.62) next[c]=mid;
    }
    height=next;
  }
  return height;
}

export function smooth(source,cols,rows,passes) {
  let a=source.slice(),b=new Float32Array(a.length);
  for (let pass=0;pass<passes;pass++) {
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
      const c=j*cols+i;
      b[c]=.5*a[c]+.25*((i?a[c-1]:0)+(i<cols-1?a[c+1]:0));
    }
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
      const c=j*cols+i;
      a[c]=.5*b[c]+.25*((j?b[c-cols]:0)+(j<rows-1?b[c+cols]:0));
    }
  }
  return a;
}

// Crown sizes for open-grown and forest trees of either leaf type. Radius in metres for a height in metres.
export const searchRadius=h=>Math.min(4.2,1+.085*h);
export const crownLimit=h=>Math.min(9.5,1.6+.32*h);

class Heap {
  constructor() {this.key=[];this.value=[];}
  get size() {return this.key.length;}
  push(key,value) {
    let i=this.key.length;
    this.key.push(key);
    this.value.push(value);
    for (;i;) {
      const p=i-1>>1;
      if (this.key[p]>=key) break;
      this.key[i]=this.key[p];
      this.value[i]=this.value[p];
      i=p;
    }
    this.key[i]=key;
    this.value[i]=value;
  }
  pop() {
    const top=this.value[0],key=this.key.pop(),value=this.value.pop(),n=this.key.length;
    if (n) {
      let i=0;
      for (;;) {
        let child=2*i+1;
        if (child>=n) break;
        if (child+1<n && this.key[child+1]>this.key[child]) child++;
        if (this.key[child]<=key) break;
        this.key[i]=this.key[child];
        this.value[i]=this.value[child];
        i=child;
      }
      this.key[i]=key;
      this.value[i]=value;
    }
    return top;
  }
}

/** Label crowns: local maxima in a height-dependent window, flooded downhill, shallow saddles merged. */
export function segmentCrowns({cols,rows,cell,height}) {
  const soft=smooth(height,cols,rows,Math.max(1,Math.round(1/(cell*cell)))),label=new Int32Array(cols*rows).fill(-1);
  const seeds=[];
  for (let j=1;j<rows-1;j++) for (let i=1;i<cols-1;i++) {
    const c=j*cols+i,h=soft[c];
    if (h<2.2 || height[c]<=0) continue;
    const radius=searchRadius(height[c])/cell,reach=Math.ceil(radius);
    let top=true;
    // The eight neighbours first (those inside the window): most cells have a higher one. The same test, sooner answered.
    for (let b=-1;b<=1 && top;b++) for (let a=-1;a<=1;a++) {
      if (a*a+b*b>radius*radius) continue;
      const q=c+b*cols+a;
      if (soft[q]>h || soft[q]===h && q<c) {top=false;break;}
    }
    for (let b=Math.max(0,j-reach);top && b<=Math.min(rows-1,j+reach);b++) for (let a=Math.max(0,i-reach);a<=Math.min(cols-1,i+reach);a++) {
      if ((a-i)**2+(b-j)**2>radius*radius) continue;
      const q=b*cols+a;
      if (soft[q]>h || soft[q]===h && q<c) {top=false;break;}
    }
    if (top) {label[c]=seeds.length;seeds.push({c,i,j,h:height[c],soft:h});}
  }
  const heap=new Heap(),saddle=new Map(),size=new Float64Array(seeds.length).fill(1);
  for (const seed of seeds) heap.push(seed.soft,seed.c);
  const dx=[-1,1,0,0],dz=[0,0,-1,1];
  while (heap.size) {
    const c=heap.pop(),own=label[c],seed=seeds[own],i=c%cols,j=(c-i)/cols;
    const limit=crownLimit(seed.h)/cell,floor=Math.max(LOW-.4,seed.h*.28);
    for (let side=0;side<4;side++) {
      const a=i+dx[side],b=j+dz[side];
      if (a<0 || b<0 || a>=cols || b>=rows) continue;
      const q=b*cols+a;
      if (label[q]>=0) {
        if (label[q]!==own) {
          const key=own<label[q]?own*1e6+label[q]:label[q]*1e6+own,low=Math.min(soft[c],soft[q]);
          if (low>(saddle.get(key) ?? 0)) saddle.set(key,low);
        }
        continue;
      }
      if (height[q]<floor || soft[q]>soft[c]+.35 || (a-seed.i)**2+(b-seed.j)**2>limit*limit) continue;
      label[q]=own;
      size[own]++;
      heap.push(soft[q],q);
    }
  }
  // Two tops with almost no dip between them are one broad crown.
  const parent=seeds.map((_,k)=>k),find=k=>{while (parent[k]!==k) k=parent[k]=parent[parent[k]];return k;};
  for (const [key,low] of [...saddle].sort((a,b)=>b[1]-a[1] || a[0]-b[0])) {
    let p=find(Math.floor(key/1e6)),q=find(key%1e6);
    if (p===q) continue;
    if (seeds[p].soft<seeds[q].soft) [p,q]=[q,p];
    const apart=Math.hypot(seeds[p].i-seeds[q].i,seeds[p].j-seeds[q].j)*cell;
    const limit=crownLimit(seeds[p].h);
    if (low<.93*seeds[q].soft || apart>limit*.8 || (size[p]+size[q])*cell*cell>Math.PI*limit*limit*.8) continue;
    parent[q]=p;
    size[p]+=size[q];
  }
  for (let c=0;c<label.length;c++) if (label[c]>=0) label[c]=find(label[c]);
  joinBroad({cols,rows,cell},label,seeds,saddle,find,parent);
  return {label,seeds};
}

/** Widest an old tree grown in the open gets, by its height. */
export const broadLimit=h=>Math.min(13,1.8+.54*h);
/** How far the parts of a round crown stand from its middle, against those of a disc of the same area: 1 a disc, 1.22 three trees, 1.5 two. */
const ROUND=1.09;
/**
 * An old oak or maple in the open is wider than tall and has many tops, some with a deep dip between. Tops that hang together and fill one
 * disc between them are one such crown; two or three trees side by side never do.
 */
function joinBroad({cols,cell},label,seeds,saddle,find,parent) {
  const parts=new Map(),links=new Map();
  for (let c=0;c<label.length;c++) {
    const k=label[c];
    if (k<0) continue;
    let p=parts.get(k);
    if (!p) parts.set(k,p={k,n:0,x:0,z:0,s:0});
    const x=(c%cols)*cell,z=Math.floor(c/cols)*cell;
    p.n++;p.x+=x;p.z+=z;p.s+=x*x+z*z;
  }
  for (const [key,low] of saddle) {
    const p=find(Math.floor(key/1e6)),q=find(key%1e6);
    if (p===q || low<.66*Math.min(seeds[p].soft,seeds[q].soft)) continue;
    for (const [a,b] of [[p,q],[q,p]]) {if (!links.has(a)) links.set(a,new Set());links.get(a).add(b);}
  }
  const gone=new Set();let joined=false;
  for (const p of [...parts.values()].filter(p=>seeds[p.k].h>=8).sort((a,b)=>seeds[b.k].soft-seeds[a.k].soft || a.k-b.k)) {
    if (gone.has(p.k) || !links.has(p.k)) continue;
    const h=seeds[p.k].h,limit=broadLimit(h),most=Math.PI*limit*limit,near=[],seen=new Set([p.k]),px=p.x/p.n,pz=p.z/p.n;
    for (const queue=[p.k];queue.length;) for (const q of links.get(queue.shift()) ?? []) {
      const o=parts.get(q);
      if (seen.has(q) || gone.has(q) || !o || seeds[q].h<h*.5) continue;
      seen.add(q);
      const d=Math.hypot(o.x/o.n-px,o.z/o.n-pz);
      if (d<limit*1.25) {near.push({o,d});queue.push(q);}
    }
    near.sort((a,b)=>a.d-b.d || a.o.k-b.o.k);
    // Nearest first; the most of them that still make a disc.
    let {n,x,z,s}=p,take=0;
    near.forEach(({o},i)=>{
      n+=o.n;x+=o.x;z+=o.z;s+=o.s;
      const area=n*cell*cell,spread=s/n-(x/n)**2-(z/n)**2;
      if (area<most && spread<ROUND*area/(2*Math.PI)) take=i+1;
    });
    for (const {o} of near.slice(0,take)) {gone.add(o.k);parent[o.k]=p.k;joined=true;}
  }
  if (joined) for (let c=0;c<label.length;c++) if (label[c]>=0) label[c]=find(label[c]);
}

/**
 * Crowns as [{x,z,height,radius,density,area}] (x,z is the crown's weighted centre). Rejects poles, wires, vehicles
 * and, where the project leaves buildings unclassified, smooth single-return surfaces (sheds, missing footprints).
 */
export function measureCrowns(model,segments,points,picked,footprints) {
  const {cols,rows,cell,box,height,hits}=model,{label,seeds}=segments;
  const crowns=new Map();
  const of=k=>{
    let crown=crowns.get(k);
    if (!crown) crowns.set(k,crown={k,cells:0,weight:0,x:0,z:0,xx:0,zz:0,xz:0,top:0,points:0,multi:0,hag:[],gap:0,onRoof:0,beside:0,rough:0,pairs:0});
    return crown;
  };
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const c=j*cols+i,k=label[c];
    if (k<0) continue;
    const crown=of(k),h=height[c],x=box[0]+(i+.5)*cell,z=box[1]+(j+.5)*cell,w=Math.max(0,h-.25*seeds[k].h);
    crown.cells++;
    crown.gap+=Number(!hits[c]);
    if (footprints) {
      crown.onRoof+=Number(footprints.at(x,z)>=0);
      crown.beside+=Number(footprints.beside(x,z)>=0);
    }
    crown.weight+=w;
    crown.x+=w*x;crown.z+=w*z;
    crown.xx+=x*x;crown.zz+=z*z;crown.xz+=x*z;
    crown.mx=(crown.mx ?? 0)+x;crown.mz=(crown.mz ?? 0)+z;
    crown.top=Math.max(crown.top,h);
    // Second differences are near zero on a roof and large on foliage.
    if (i && i<cols-1 && label[c-1]===k && label[c+1]===k) {crown.rough+=Math.abs(height[c-1]+height[c+1]-2*h);crown.pairs++;}
    if (j && j<rows-1 && label[c-cols]===k && label[c+cols]===k) {crown.rough+=Math.abs(height[c-cols]+height[c+cols]-2*h);crown.pairs++;}
  }
  for (const i of picked) {
    const a=Math.floor((points.x[i]-box[0])/cell),b=Math.floor((points.z[i]-box[1])/cell);
    if (a<0 || b<0 || a>=cols || b>=rows) continue;
    const k=label[b*cols+a];
    if (k<0) continue;
    const crown=of(k);
    crown.points++;
    crown.multi+=Number(points.nr[i]>1);
    crown.hag.push(points.hag[i]);
  }
  const habits=habitOf(crowns,model,label);
  const out=[];
  for (const crown of crowns.values()) {
    const area=crown.cells*cell*cell;
    if (!crown.weight || area<3 || crown.points<4) continue;
    const n=crown.cells,mx=crown.mx/n,mz=crown.mz/n;
    const a=crown.xx/n-mx*mx,b=crown.zz/n-mz*mz,c=crown.xz/n-mx*mz,root=Math.sqrt(((a-b)/2)**2+c*c);
    const wide=Math.sqrt(Math.max(0,(a+b)/2+root)),thin=Math.sqrt(Math.max(0,(a+b)/2-root));
    if (wide>3.2*Math.max(thin,.3) && thin<1) continue; // wires, fences, rails
    crown.hag.sort((p,q)=>p-q);
    const top=crown.hag[Math.max(0,crown.hag.length-1-Math.floor(crown.hag.length*.01))];
    const multi=crown.multi/crown.points,roughness=crown.pairs?crown.rough/crown.pairs:1;
    if (top<2.5 || top>HIGH) continue;
    if (multi<.12 && roughness<.28 && area>9) continue; // a hard surface
    if (top>5 && area<6 && multi<.3) continue; // masts and lamp posts
    const deep=crown.hag[Math.floor(crown.hag.length*.9)]-crown.hag[Math.floor(crown.hag.length*.1)];
    if (area<12 && top>4 && deep<Math.min(1.3,top*.16)) continue; // a wire: nothing hangs below it
    if (area<14 && crown.beside>crown.cells*.4 && multi<.34) continue; // eaves, railings, walls
    if (crown.onRoof>crown.cells*.7 || crown.onRoof>crown.cells*.4 && multi<.45) continue; // rooftop plant
    if (top<4.2 && multi<.12 && roughness<.45 && area<32) continue; // vans, sheds, awnings
    if (area<6 && multi<.1 && roughness<1) continue; // vehicles, signs
    const low=crown.hag[Math.floor(crown.hag.length*.05)];
    // How low its boughs come. From above few beams reach the lowest: the twentieth part of the returns lies metres over them in a closed crown.
    const hang=crown.hag[Math.floor(crown.hag.length*.015)];
    // Keep one bit of structural evidence for leaf-off street trees. A
    // wire or eave can be tall but lacks a deep, spreading set of returns.
    const branching=top>=7 && area>=12 && thin>=.85 && wide<2.3*thin &&
      crown.points>=15 && multi>=.5 && roughness>=.65 && deep>=Math.max(1.8,top*.21);
    out.push({x:crown.x/crown.weight,z:crown.z/crown.weight,height:top,radius:Math.sqrt(area/Math.PI),
      ...(branching?{branching:true}:{}),
      density:Math.min(1,Math.max(.15,.35*(1-crown.gap/crown.cells)+.65*Math.min(1,crown.points/area/1.6))),
      crownBase:Math.min(top*.7,low),hang:Math.min(top*.7,hang),area,habit:habits.get(crown.k)});
  }
  return out;
}

/**
 * How each crown is built, for telling needles from leaves (gen/vegetation/kind.js), both without a scale: the mean height of its cells
 * over its top (a cone .5, a dome .8), and the share of its returns that come from pulses which met more than one branch.
 */
function habitOf(crowns,{height},label) {
  const sums=new Map(),out=new Map();
  for (let c=0;c<label.length;c++) if (label[c]>=0) sums.set(label[c],(sums.get(label[c]) ?? 0)+height[c]);
  for (const crown of crowns.values()) {
    const hag=Float32Array.from(crown.hag).sort(),n=hag.length;
    if (!n) continue;
    const top=Math.max(1,hag[n-1-Math.floor(n*.01)]);
    out.set(crown.k,[sums.get(crown.k)/crown.cells/top,crown.multi/crown.points].map(v=>Math.round(v*1000)/1000));
  }
  return out;
}
