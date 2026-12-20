// The way it comes: from far out, through the widest streets there are, over low houses where the streets do not go its way,
// round the tallest towers, and out of the water where there is some. Worked out on a raster about the place to protect. Pure.
import {lengthOf,roundCorners,samples,tidy} from '../../core/line.js';

export const CELL=8;
/** Half the raster, metres: it starts at REACH from the pin and stops STOP short of it. */
const HALF=840,REACH=760,STOP=46,N=Math.ceil(HALF*2/CELL);
/** What a metre costs: the widest street 1, open land a little more, houses much more, a tower next to never. */
const OPEN=1.9,WATER=1.75,LOW=3.4,MID=6.5,TALL=15,SUPER=70;
/** A way that goes over fewer buildings than ENOUGH is looked for again drawn ever more to houses and less to streets: BOLDER, 0…1. LEAST: a shed is none. NEARER: only this close to the place; it comes in by the street. ASHORE: and by then it is out of the water. LONGEST: no bolder way is a longer walk. WAVES: how much of the last stretch out there has to be water for it to come out of it. */
const ENOUGH=8,BOLDER=[.45,.7,.85,1],LEAST=3.2,NEARER=430,ASHORE=560,LONGEST=960,WAVES=.3;
/** Lower than this is stepped through. */
const LOWEST=13;
const ofHeight=h=>h>70?SUPER:h>30?TALL:MID;
const ofRoad=w=>w>=18?.95:w>=12?1:w>=9?1.2:w>=7?1.45:1.75;

const at=v=>Math.floor((v+HALF)/CELL),centre=i=>(i+.5)*CELL-HALF;
/** Cells whose middle lies in a ring (holes out), a row at a time. */
function fill(outer,holes,visit) {
  const rings=[outer,...holes ?? []];
  let z0=Infinity,z1=-Infinity;
  for (const p of outer) {z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}
  for (let j=Math.max(0,at(z0));j<=Math.min(N-1,at(z1));j++) {
    const z=centre(j),cuts=[];
    for (const ring of rings) for (let i=0,k=ring.length-1;i<ring.length;k=i++) {
      const a=ring[k],b=ring[i];
      if ((a[1]>z)!==(b[1]>z)) cuts.push(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]));
    }
    cuts.sort((a,b)=>a-b);
    for (let q=0;q+1<cuts.length;q+=2) for (let i=Math.max(0,Math.ceil((cuts[q]+HALF)/CELL-.5));i<N && centre(i)<=cuts[q+1];i++) visit(j*N+i);
  }
}

/**
 * The ground about the pin as it would be to walk: {cost, wet}. roads {points,width}, water {outer,holes}, buildings {outer,height}.
 * bold 0…1: how little it cares for streets and for wading on, and how much it likes a low house.
 */
export function terrain({roads=[],water=[],buildings=[]},bold=0) {
  const houses=LOW+(.6-LOW)*bold,out=c=>Math.hypot(centre(c%N),centre((c-c%N)/N)),near=c=>out(c)<NEARER;
  const cost=new Float32Array(N*N).fill(OPEN),wet=new Uint8Array(N*N),built=new Float32Array(N*N);
  for (const w of water) fill(w.outer,w.holes,c=>{cost[c]=WATER+(out(c)<ASHORE?bold*7:0);wet[c]=1;});
  for (const b of buildings) {
    const k=b.height>LOWEST?ofHeight(b.height):LOW;
    // A thing this wide brushes what stands beside it: a tall one's cost spreads a cell about it.
    fill(b.outer,null,c=>{built[c]=Math.max(built[c],k);if (k>=MID) for (const d of [-1,1,-N,N]) if (c+d>=0 && c+d<N*N) built[c+d]=Math.max(built[c+d],k*.3);});
    // Smaller than a cell is something all the same.
    const x=b.outer.reduce((s,p)=>s+p[0],0)/b.outer.length,z=b.outer.reduce((s,p)=>s+p[1],0)/b.outer.length,i=at(x),j=at(z);
    if (i>=0 && j>=0 && i<N && j<N) built[j*N+i]=Math.max(built[j*N+i],k);
  }
  for (let c=0;c<N*N;c++) if (built[c]) cost[c]=built[c]===Math.fround(LOW) && near(c)?houses:Math.max(cost[c],built[c]);
  for (const r of roads) {
    const street=ofRoad(r.width);
    for (const p of samples(r.points,CELL*.6)) {
      const i=at(p.x),j=at(p.z);
      if (i<0 || j<0 || i>=N || j>=N) continue;
      const c=j*N+i,k=near(c)?street+(OPEN-street)*bold:street;
      // A street between towers is still a street, only tighter.
      cost[c]=Math.min(cost[c],k+built[c]*.12);
    }
  }
  return {cost,wet};
}

/** Cost of getting from the pin to every cell, and the way back. */
function flood(cost) {
  const far=new Float64Array(N*N).fill(Infinity),from=new Int32Array(N*N).fill(-1),heap=[],o=at(0)*N+at(0);
  const push=(c,d)=>{let i=heap.length;heap.push([d,c]);while (i) {const p=(i-1)>>1;if (heap[p][0]<=heap[i][0]) break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}};
  const pop=()=>{
    const top=heap[0],last=heap.pop();
    if (heap.length) {
      heap[0]=last;
      for (let i=0;;) {let k=i*2+1;if (k>=heap.length) break;if (k+1<heap.length && heap[k+1][0]<heap[k][0]) k++;if (heap[k][0]>=heap[i][0]) break;[heap[k],heap[i]]=[heap[i],heap[k]];i=k;}
    }
    return top;
  };
  far[o]=0;push(o,0);
  while (heap.length) {
    const [d,c]=pop();
    if (d>far[c]) continue;
    const i=c%N,j=(c-i)/N;
    for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) {
      if (!a && !b || i+a<0 || j+b<0 || i+a>=N || j+b>=N) continue;
      const q=c+b*N+a,next=d+(cost[c]+cost[q])/2*CELL*(a && b?Math.SQRT2:1);
      if (next<far[q]) {far[q]=next;from[q]=c;push(q,next);}
    }
  }
  return {far,from};
}

/**
 * {path:[[x,z],...] from where it comes to a little short of the pin, length, from:'water'|'street'|'land'}.
 * Its start is as far out as the stage allows; of all the ways in, one that is easy, long enough to fight along and good to look at.
 */
export function planApproach(features) {
  let plan=planWith(features,0),over=inTheWay(plan.path,features.buildings);
  // A boulevard past a town is a walk and no more: where that is all it would be, it leaves the street for the houses.
  // Out of the water it goes on coming, though, wherever there is water: nothing shows its size as well.
  for (const bold of BOLDER) {
    if (over>=ENOUGH) break;
    const next=planWith(features,bold),count=inTheWay(next.path,features.buildings);
    if (count>over && next.length<LONGEST && (plan.from!=='water' || next.from==='water')) {plan=next;over=count;}
  }
  return plan;
}

/** How many buildings a way goes over, within its own half width. */
export function inTheWay(path,buildings=[]) {
  const line=samples(path,6),near=new Set();
  for (const p of line) for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) near.add((at(p.z)+j)*N+at(p.x)+i);
  let count=0;
  for (const b of buildings) if (b.height>=LEAST && b.outer.some(([x,z])=>near.has(at(z)*N+at(x)) && line.some(p=>Math.hypot(x-p.x,z-p.z)<9.5))) count++;
  return count;
}

function planWith(features,bold) {
  const {cost,wet}=terrain(features,bold),{far,from}=flood(cost);
  let best=null;
  for (const radius of [REACH,REACH-90]) for (let k=0;k<72;k++) {
    const a=k/72*Math.PI*2,x=Math.sin(a)*radius,z=Math.cos(a)*radius,c=at(z)*N+at(x);
    if (!Number.isFinite(far[c])) continue;
    // How much of the last stretch out there is water: it wades ashore.
    let sea=0;
    for (let r=radius;r>radius-200;r-=20) if (wet[at(Math.cos(a)*r)*N+at(Math.sin(a)*r)]) sea+=.1;
    const score=far[c]/radius-(sea>=WAVES?1.6+Math.min(.9,sea)*1.5:0)-radius/REACH*.35;
    if (!best || score<best.score) best={score,c,sea};
  }
  const cells=[];
  for (let c=best.c;c>=0;c=from[c]) cells.push([centre(c%N),centre((c-c%N)/N)]);
  const afloat=best.sea>=WAVES && cells.slice(0,8).some(([x,z])=>wet[at(z)*N+at(x)]);
  cells[cells.length-1]=[0,0];
  // Off the raster's steps: string it, round it as something that size turns.
  let line=tidy(cells,CELL*.9);
  for (let pass=0;pass<2;pass++) line=tidy(line,CELL*.9);
  line=roundCorners(line,46,6);
  // It stops where it can reach the place.
  const path=[];
  for (const p of line) {if (Math.hypot(p[0],p[1])<STOP && path.length>1) break;path.push(p);}
  const first=best.c,onStreet=cost[first]<1.5 && !wet[first];
  return {path,length:lengthOf(path),from:afloat?'water':onStreet?'street':'land'};
}

/** The way as it is walked: where it is after s metres, and which way it faces. */
export function createWay(path) {
  const run=[0];
  for (let i=1;i<path.length;i++) run.push(run[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  const length=run.at(-1);
  const point=s=>{
    const d=Math.max(0,Math.min(length,s));
    let lo=1,hi=path.length-1;
    while (lo<hi) {const m=(lo+hi)>>1;if (run[m]<d) lo=m+1;else hi=m;}
    const t=(d-run[lo-1])/(run[lo]-run[lo-1] || 1),a=path[lo-1],b=path[lo];
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  };
  return {length,point,at(d) {
    // Before its start and past its end it keeps the heading it has there.
    const s=Math.max(0,Math.min(length,d)),[x,z]=point(s),a=point(s-14),b=point(s+14),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz) || 1;
    return {x,z,dx:dx/l,dz:dz/l,yaw:Math.atan2(dx,dz)};
  }};
}

/** How near a footprint comes to the way and where it is first met. stations: [{s,x,z}] along it; r: the footprint's own reach. */
export function approachOf(stations,ring,r,x,z,wide=8.5) {
  let gap=Infinity,s=0,met=false;
  for (const p of stations) {
    const least=Math.hypot(x-p.x,z-p.z)-r;
    if (least>Math.min(gap,400) || met && least>wide) continue;
    const d=gapOf(ring,p.x,p.z);
    if (!met && d<gap) s=p.s;
    gap=Math.min(gap,d);
    if (d<wide) met=true;
  }
  return {gap,s};
}
/** Metres from a point to a footprint, 0 inside it. */
function gapOf(ring,x,z) {
  let best=Infinity,inside=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[j],[bx,bz]=ring[i],ux=bx-ax,uz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1)));
    best=Math.min(best,Math.hypot(x-ax-ux*t,z-az-uz*t));
    if (bz>z!==az>z && x<(ax-bx)*(z-bz)/(az-bz)+bx) inside=!inside;
  }
  return inside?0:best;
}
