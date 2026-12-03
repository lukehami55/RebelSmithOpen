// Reads driveways out of imagery. One cheapest-way field runs outward from every street over what
// looks paved; each home then walks it back from its best-paved wall. Needs no heights, no plan of
// the house and no street network, so it can run before either.
import {samples} from '../../../core/line.js';
import {overlaps} from '../../../data/geography.js';
import {createGrid,fillPolygon} from '../raster.js';
import {pavedOf,readEvidence} from '../evidence.js';
import {metres} from '../pixels.js';

// Half widths at which a way has surely reached each kind of street.
const HALF={primary:6,secondary:5.5,tertiary:4.6,unclassified:3.6,residential:3.8,living_street:3,service:2.2,unknown:1.8,trunk:6,track:1.6};
const ASIDE=[1,-1,0,0,1,-1,1,-1];
const COST={paved:.35,lawn:6},FULL=.6+1+.6+1+1+1+.6+1+.6;

export const isStreet=r=>!r.bridge && !r.tunnel && !r.link && !/motorway|trunk|track/.test(r.cls);

/** {cols,rows,w,n,paved:Float32Array,blocked,dist,from,label,roads} over the tile and its halo, 1 m cells. */
export function driveField(tile) {
  const {padded,vectors}=tile,evidence=readEvidence(tile),grid=createGrid(padded,1,Uint8Array),{cols,rows}=grid,[w,n]=padded,size=cols*rows;
  const blocked=grid.data,paved=new Float32Array(size).fill(.3),raw=new Float32Array(size).fill(.3);
  for (const b of vectors.nearBuildings) if ((b.minHeight ?? 0)<2 && b.area>12) fillPolygon(grid,[b.outer,...b.holes],1);
  for (const p of vectors.water) if (overlaps(p.box,padded)) fillPolygon(grid,[p.outer,...p.holes],1);
  if (evidence) {
    const px=metres(tile.imagery,padded),p={r:0,g:0,b:0,v:0};
    for (let r=0,i=0;r<rows;r++) for (let k=0;k<cols;k++,i++) {
      if (!px.known[i] || px.v[i]!==px.v[i]) {raw[i]=.4;continue;}
      p.r=px.r[i];p.g=px.g[i];p.b=px.b[i];p.v=px.v[i];
      raw[i]=pavedOf(p,evidence.stats(w+k+.5,n+r+.5));
    }
  }
  // Average over a drive's width: a front walk is too thin to look like one.
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    let s=0,t=0;
    if (r && k && r<rows-1 && k<cols-1) {
      const o=r*cols+k,u=o-cols,d=o+cols;
      paved[o]=(raw[u-1]*.6+raw[u]+raw[u+1]*.6+raw[o-1]+raw[o]+raw[o+1]+raw[d-1]*.6+raw[d]+raw[d+1]*.6)/FULL;
      continue;
    }
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {
      const x=k+i,y=r+j;
      if (x<0 || y<0 || x>=cols || y>=rows) continue;
      const g=i && j?.6:1;
      s+=raw[y*cols+x]*g;t+=g;
    }
    paved[r*cols+k]=s/t;
  }
  const dist=new Float32Array(size).fill(Infinity),from=new Int32Array(size).fill(-1),label=new Int16Array(size).fill(-1),roads=[];
  const queue=new Buckets();
  for (const road of vectors.roads) {
    if (!isStreet(road) || !overlaps(road.box,padded,8)) continue;
    const id=roads.push(road)-1,half=(road.width?Math.min(8,road.width/2):HALF[road.cls] ?? 3)-(road.service==='driveway'?.4:0);
    for (const p of samples(road.points,.8)) for (let o=-half;o<=half;o+=.7) {
      const k=Math.floor(p.x-p.dz*o-w),r=Math.floor(p.z+p.dx*o-n);
      if (k<0 || r<0 || k>=cols || r>=rows) continue;
      const i=r*cols+k;
      if (dist[i]===0 && roads[label[i]].service!=='driveway') continue;
      dist[i]=0;label[i]=id;queue.push(0,i);
    }
  }
  flow(queue,{cols,size,dist,from,label,paved,blocked});
  return {cols,rows,w,n,paved,raw,blocked,dist,from,label,roads,
    cell:(x,z)=>{const k=Math.floor(x-w),r=Math.floor(z-n);return k<0 || r<0 || k>=cols || r>=rows?-1:r*cols+k;},
    point:i=>[w+i%cols+.5,n+Math.floor(i/cols)+.5]};
}

function flow(queue,{cols,size,dist,from,label,paved,blocked}) {
  const step=Int32Array.of(1,-1,cols,-cols,cols+1,cols-1,-cols+1,-cols-1);
  for (let i;(i=queue.pop())>=0;) {
    const d=dist[i],x=i%cols;
    if (queue.at/20>d+.06) continue;
    for (let s=0;s<8;s++) {
      const j=i+step[s],side=ASIDE[s];
      if (j<0 || j>=size || side<0 && x===0 || side>0 && x===cols-1 || blocked[j]) continue;
      const q=1-paved[j],c=d+(COST.paved+COST.lawn*q*q)*(s<4?1:1.414);
      if (c<dist[j]-1e-5) {dist[j]=c;from[j]=i;label[j]=label[i];queue.push(Math.floor(c*20),j);}
    }
  }
}
/** Bucket queue over costs, coarse but exact enough for a way on pavement. Chains of cells, last in first out. */
let cells=new Int32Array(1<<18),links=new Int32Array(1<<18);
class Buckets {
  constructor() {this.head=new Int32Array(12000).fill(-1);this.at=0;this.n=0;}
  /** k: twentieths of cost. */
  push(k,i) {
    if (k>=12000) return;
    if (this.n===cells.length) {
      const a=new Int32Array(this.n*2),b=new Int32Array(this.n*2);
      a.set(cells);b.set(links);
      cells=a;links=b;
    }
    cells[this.n]=i;links[this.n]=this.head[k];this.head[k]=this.n++;
    if (k<this.at) this.at=k;
  }
  pop() {
    while (this.at<12000 && this.head[this.at]<0) this.at++;
    if (this.at>=12000) return -1;
    const e=this.head[this.at];
    this.head[this.at]=links[e];
    return cells[e];
  }
}

/** Places just outside a footprint: {i,x,z,nx,nz (outward)}. */
export function ringCells(field,outer,offsets=[1.2,2.2]) {
  const out=[];
  let area=0;
  outer.forEach(([x,z],i)=>{const [a,b]=outer[(i+1)%outer.length];area+=x*b-a*z;});
  const sign=area>0?1:-1;
  for (let e=0;e<outer.length;e++) {
    const [ax,az]=outer[e],[bx,bz]=outer[(e+1)%outer.length],l=Math.hypot(bx-ax,bz-az);
    if (l<.5) continue;
    const nx=(bz-az)/l*sign,nz=-(bx-ax)/l*sign;
    for (let s=Math.min(.5,l/2);s<l;s+=1) for (const o of offsets) {
      const x=ax+(bx-ax)*s/l+nx*o,z=az+(bz-az)*s/l+nz*o,i=field.cell(x,z);
      if (i>=0 && !field.blocked[i]) out.push({i,x,z,nx,nz,edge:e,along:s,length:l});
    }
  }
  return out;
}

/** Cells from i back to the street. */
export function walkBack(field,i) {
  const out=[];
  for (let k=i;k>=0 && out.length<600;k=field.from[k]) out.push(k);
  return out;
}
