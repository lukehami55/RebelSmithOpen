// Every tile is planned alone, so a yard two tiles can see must come out the same in both, or its fence stops at the seam. A house is
// planned from what all the tiles that see it surely have: homes, streets and the photograph up to KNOWN metres past each of them. The
// laser survey is not among that: each tile reads its own share of the returns, so only yards that lie in one tile are judged by it.
import {overlaps} from '../../data/geography.js';
import {readLots,REACH} from './read.js';
import {joinRears,linesOf,lotLines} from './lots.js';

/** Buildings, streets and outlines are whole to 64 m past a tile's edge. */
export const KNOWN=60;
const HOME=1<<4,NEAR=24;

/** Which of the nine tiles round here have a hand in this yard, as bits (HOME: this one). */
export function seersOf(h,bounds,pools=[]) {
  const {frame:f}=h,ring=f.rect(-f.hu-REACH.rear-2,-f.hv-REACH.side-2,f.hu+REACH.side,f.hv+REACH.side+2),box=[f.x-NEAR,f.z-NEAR,f.x+NEAR,f.z+NEAR],size=bounds[2]-bounds[0];
  const take=(x,z,r=0)=>{box[0]=Math.min(box[0],x-r);box[1]=Math.min(box[1],z-r);box[2]=Math.max(box[2],x+r);box[3]=Math.max(box[3],z+r);};
  for (const p of ring) take(...p);
  for (const p of pools) take(p.x,p.z,p.long/2+6);
  let bits=0;
  for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) if (overlaps(box,shifted(bounds,i,j,size))) bits|=1<<(j+1)*3+i+1;
  return bits;
}
/** Before anything else is read: which homes this tile has a hand in. */
export function findSeers(tile,houses) {
  for (const h of houses) {h.seers=seersOf(h,tile.bounds);h.mine=Boolean(h.seers & HOME);}
  return houses;
}
const shifted=([w,n,e,s],i,j,size)=>[w+i*size,n+j*size,e+i*size,s+j*size];
/** What all of these tiles have. */
function commonBox(bits,bounds) {
  const box=[-Infinity,-Infinity,Infinity,Infinity],size=bounds[2]-bounds[0];
  for (let k=0;k<9;k++) if (bits>>k&1) {
    const [w,n,e,s]=shifted(bounds,k%3-1,Math.floor(k/3)-1,size);
    box[0]=Math.max(box[0],w-KNOWN);box[1]=Math.max(box[1],n-KNOWN);box[2]=Math.min(box[2],e+KNOWN);box[3]=Math.min(box[3],s+KNOWN);
  }
  return box;
}

/**
 * The lots of a tile, read once for every group of tiles that shares some of its yards. poolsOf(h) -> its pools.
 * Gives every house h.seers and its lot (readLots); plan(weigh) lays the lines and has the yards weighed.
 */
export function shareLots(tile,houses,blocked,poolsOf=()=>[]) {
  const worlds=new Map(),look=linesOf(tile);
  // A pool can lie further out than the yard it was given to.
  for (const h of houses) if (poolsOf(h).length) h.seers=seersOf(h,tile.bounds,poolsOf(h));
  const world=bits=>{
    let w=worlds.get(bits);
    if (w) return w;
    const box=commonBox(bits,tile.bounds),real=houses.filter(h=>overlaps(h.building.box,box)),list=readLots(real,blocked,box);
    worlds.set(bits,w={bits,box,list,by:new Map(list.map((c,k)=>[real[k],c])),lots:null,seen:look(bits===HOME)});
    return w;
  };
  for (const h of houses) {
    // One no fence or pool of which reaches this tile is only a neighbour here.
    h.mine=Boolean(h.seers & HOME);
    const w=world(h.seers|HOME),c=w.by.get(h);
    if (!c) {h.mine=false;h.sides={'-1':{reach:REACH.side*.75,house:null,kind:'open'},'1':{reach:REACH.side*.75,house:null,kind:'open'}};h.rear=15;h.rearKind='open';h.rearRoad=h.past=null;h.rearFirm=false;continue;}
    for (const k of ['sides','rear','rearKind','rearRoad','past','rearFirm','rearAt','behind']) h[k]=c[k];
    h.sides=Object.fromEntries(Object.entries(c.sides).map(([s,q])=>[s,{...q,house:q.house?.self ?? null}]));
  }
  const laid=bits=>{const w=world(bits);if (!w.lots) {w.lots=lotLines(w.list);joinRears(w.list,w.lots);}return w;};
  return {houses,home:HOME,
    /** weigh(world,wanted) judges the wanted homes of a world. -> {corners,sides} as lotLines gives them, for the homes that count here. */
    plan(weigh) {
      const groups=new Map(),mine=houses.filter(h=>h.mine);
      for (const h of mine) {const l=groups.get(h.seers);if (l) l.push(h);else groups.set(h.seers,[h]);}
      for (const [bits,l] of groups) {
        const w=laid(bits),wanted=l.map(h=>Object.assign(w.by.get(h),{hasPool:h.hasPool,shared:h.shared}));
        weigh(w,wanted);
        l.forEach((h,k)=>{for (const q of ['closed','signs']) h[q]=wanted[k][q];});
      }
      // A line belongs to all who share it, the homes behind it too: one reading of it for all of them.
      const corners=new Map(),sides=new Map(),behind=h=>h.behind?.self?.seers ?? 0;
      for (const h of mine) {
        const own=laid(h.seers).by.get(h);
        for (const s of [-1,1]) {
          const key=own.sides[s].key,n=h.sides[s].house,pair=key.includes('|');
          h.sides[s].key=key;
          if (sides.has(key)) continue;
          const bits=h.seers|behind(h)|(pair?n.seers|behind(n):0),w=laid(bits).lots.sides.has(key)?laid(bits):laid(h.seers),line=w.lots.sides.get(key);
          sides.set(key,{...line,houses:line.houses.map(c=>c.self)});corners.set(key,w.lots.corners.get(key));
        }
        const a=corners.get(h.sides['-1'].key),b=corners.get(h.sides['1'].key);
        h.rearLine=Math.hypot(b[0]-a[0],b[1]-a[1])<3?null:{a,b};
      }
      return {corners,sides};
    }};
}

/** The part of a straight run that lies in the box, its ends on the box's edges; null when none does. */
export function within([a,b],[w,n,e,s]) {
  let t0=0,t1=1;
  const dx=b[0]-a[0],dz=b[1]-a[1];
  // A post on the seam belongs to the tile east or south of it.
  for (const [p,d,lo,hi] of [[a[0],dx,w+1e-4,e+1e-4],[a[1],dz,n+1e-4,s+1e-4]]) {
    if (Math.abs(d)<1e-9) {if (p<lo || p>hi) return null;continue;}
    const k=(lo-p)/d,m=(hi-p)/d;
    t0=Math.max(t0,Math.min(k,m));t1=Math.min(t1,Math.max(k,m));
  }
  return t1-t0<1e-6?null:[t0>0?[a[0]+dx*t0,a[1]+dz*t0]:a,t1<1?[a[0]+dx*t1,a[1]+dz*t1]:b];
}
