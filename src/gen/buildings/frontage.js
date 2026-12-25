// The point that first reached the street in the search may be either corner of a
// garage. The fitted strip, several metres out from the eave, is a better centre.
import {SIDE} from './roof.js';
import {ringEdges} from './flat.js';
import {inside} from './poly.js';
import {flatBays} from './flats.js';

/** Project the approach into wall coordinates (s along the wall, out in front). */
export function approach(hint,x,z,nx,nz) {
  if (!hint?.strong || !(hint.points?.length>=2) || hint.length<4) return null;
  const [a,b]=hint.points,dx=a[0]-x,dz=a[1]-z,out=dx*nx+dz*nz,dot=nx*hint.dirX+nz*hint.dirZ;
  if (dot<.6 || out< -3 || out>7) return null;
  const along=Math.min(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.max(0,(3.5-out)/dot));
  return {s:(dx+hint.dirX*along)*nz-(dz+hint.dirZ*along)*nx,out,dot};
}

/** On a corner, a drive running squarely into a wall on the other street
 * outweighs which street passes closest. A back alley is not the front. */
export function driveFront(reg,side,hint) {
  if (!hint?.strong || hint.length<5 || hint.edge<.35 || hint.road?.service || !/^(residential|living_street|unclassified)$/.test(hint.road?.cls)) return side;
  const f=reg.frame,[u,v]=f.localDir(hint.dirX,hint.dirZ),i=Math.abs(u)>Math.abs(v)?u>0?0:2:v>0?1:3;
  if (i%2===side%2 || Math.max(Math.abs(u),Math.abs(v))<.9) return side;
  const [nx,nz]=f.dir(...SIDE[i]),ring=reg.ring;
  for (let k=0;k<ring.length;k++) {
    const [x,z]=ring[k],[a,b]=ring[(k+1)%ring.length],len=Math.hypot(a-x,b-z);
    if (len<5 || (b-z)*nx-(a-x)*nz<.94*len) continue;
    const h=approach(hint,a,b,(b-z)/len,(x-a)/len);
    if (h && h.dot>.86 && h.out>-.5 && h.out<4 && h.s>1.3 && h.s<len-1.3) return i;
  }
  return side;
}

// A pinched throat or a car obscuring one end alone cannot rule out a double.
export const singleLane=h=>h.house<=3.3 && h.street<=3.9 && h.edge>.6;

/** Leave room for the jambs and for an entry on at least one side of a lone wall. */
export function bayCentre(len,w,s,lone) {
  const margin=w/2+.5,room=lone?w/2+2.4:margin;
  const low=s<len/2?margin:room,high=len-(s<len/2?room:margin);
  return low>high?null:Math.max(low,Math.min(high,s));
}

export const mainFront=edges=>edges.filter(e=>e.role==='front').sort((a,b)=>b.len-a.len)[0];

// Look for a lane running alongside a wall, including a long rear wall.
// An unnamed service way needs sustained close contact. A signed queue
// can be a little further out. Neither may reach through another wing.
const service=new WeakMap();
/** The service ways of a tile and whether each is a mapped queue, sorted out once. */
function serviceWays(roads) {
  if (!roads) return [];
  let list=service.get(roads);
  if (!list) service.set(roads,list=roads.filter(r=>r.cls==='service' && !r.tunnel && !r.bridge && r.points?.length).map(r=>({r,queue:/^drive[-_ ]?thr(ough|u)$/.test(r.service ?? '')})));
  return list;
}
export function pickupWindow(p,roads,branded) {
  const box=p.b?.box,ways=serviceWays(roads).filter(({r,queue})=>(queue || branded && !(r.service && r.service!=='service' || r.name)) &&
    !(r.box && box && (r.box[0]>box[2]+7 || r.box[2]<box[0]-7 || r.box[1]>box[3]+7 || r.box[3]<box[1]-7)));
  if (!ways.length && !branded) return null;
  const edges=ringEdges(p.reg.ring,p).filter(e=>e.role!=='front' && e.len>3.5 && e.facing>.85);
  const at=(e,s)=>({...anchor(e,s),side:e.side,edge:e.i});
  let best=null;
  for (const {r,queue} of ways) {
    for (const e of edges) {
      let support=0,weight=0,centre=0,distance=0;
      for (let i=1;i<r.points.length;i++) {
        const [x,z]=r.points[i-1],[u,v]=r.points[i],dx=u-x,dz=v-z;
        const ds=dx*e.rx+dz*e.rz,dn=dx*e.nx+dz*e.nz;
        if (Math.abs(ds)<.1 || Math.abs(dn)>.32*Math.abs(ds)) continue;
        const a=(x-e.b[0])*e.rx+(z-e.b[1])*e.rz,b=a+ds;
        const lo=Math.max(0,Math.min(a,b)),hi=Math.min(e.len,Math.max(a,b)),s=(lo+hi)/2;
        if (hi<=lo) continue;
        const gap=(x-e.b[0])*e.nx+(z-e.b[1])*e.nz+dn*(s-a)/ds;
        if (gap<1.35 || gap>(queue?6.4:5.1)) continue;
        const w=(hi-lo)/(1+Math.abs(gap-2.5)+Math.abs(dn/ds)*4);
        support+=hi-lo;weight+=w;centre+=s*w;distance+=gap*w;
      }
      if (support<(queue?3:6)) continue;
      const s=Math.max(1.75,Math.min(e.len-1.75,centre/weight)),score=weight+(queue?20:0);
      if ((!best || score>best.score) && ![1,2.5,4].some(d=>inside(...e.at(s,d),p.reg.ring))) best={score,window:{...at(e,s),laneGap:distance/weight}};
    }
  }
  if (best) {
    const w=best.window;
    if (p.brand==='chickfila' && w.laneGap>=1.75 && w.laneGap<=3.8) {
      const e=edges.find(q=>q.i===w.edge);
      w.outerGap=secondLane(e,w,roads,p.reg.ring);
    }
    return w;
  }
  if (!branded) return null;
  const side=edges.filter(e=>e.role==='side').sort((a,b)=>(p.lots?.[a.side] ?? 0)-(p.lots?.[b.side] ?? 0) || b.len-a.len)[0];
  return side?at(side,side.len/2):null;
}

// A second mapped queue must run parallel over the whole pickup bay.
// A single wide road, a crossing aisle and a bend are not double lanes.
function secondLane(e,w,roads,ring) {
  let outer=Infinity;
  for (const r of roads) {
    if (r.cls!=='service' || r.bridge || r.tunnel || !/^drive[-_ ]?thr(ough|u)$/.test(r.service ?? '')) continue;
    for (let i=1;i<r.points?.length;i++) {
      const [x,z]=r.points[i-1],[a,b]=r.points[i],dx=a-x,dz=b-z;
      const ds=dx*e.rx+dz*e.rz,dn=dx*e.nx+dz*e.nz;
      if (Math.abs(ds)<7 || Math.abs(dn)>.15*Math.abs(ds)) continue;
      const s=(x-w.x)*e.rx+(z-w.z)*e.rz;
      if (Math.min(s,s+ds)>-3.5 || Math.max(s,s+ds)<3.5) continue;
      const gap=(x-w.x)*e.nx+(z-w.z)*e.nz-s*dn/ds;
      if (gap-w.laneGap<2.75 || gap-w.laneGap>4.1 || gap>=outer) continue;
      if (![w.s-3.8,w.s,w.s+3.8].some(t=>[gap-1.5,gap,gap+1.4].some(d=>inside(...e.at(t,d),ring)))) outer=gap;
    }
  }
  return Number.isFinite(outer)?outer:undefined;
}

// The sign, the lobby and the end of the walk share one complete ground-floor bay.
export function lobbyBay(p,e,n) {
  const s=p.door?.s;
  return s==null?Math.floor(n/2):Math.max(0,Math.min(n-1,Math.floor(s*n/e.len)));
}

function anchor(e,s,path=null) {
  const [x,z]=e.at(s);
  return {x,z,dirX:e.nx,dirZ:e.nz,s,path};
}

export function lobbyDoor(p,paths) {
  const e=mainFront(ringEdges(p.reg.ring,p));
  if (!e || e.len<3.5 || p.b.minHeight>=1.5 || p.massing.height<=9) return null;
  const n=Math.max(1,Math.round(e.len/(p.finish.residential?5.2:4.6)));
  const target=pathAt(p,e,paths,1.3),i=lobbyBay({door:target},e,n);
  return {...anchor(e,(i+.5)*e.len/n,target.path),width:Math.min(3.6,e.len/n-1.1)};
}

export const apartmentBays=(p,len)=>Math.max(1,Math.round((len-.6)/(3.7+.1*(p.seed%8))));

export function apartmentDoor(p,paths) {
  const e=mainFront(ringEdges(p.reg.ring,p));
  if (!e || e.len<5) return null;
  // Where the walls have stairs of their own, one of them; else anywhere on the front.
  const halls=p.flats?flatBays(p.flats,e.len).filter(b=>b.kind==='hall'):[];
  if (halls.length) return nearestDoor(p,e,paths,halls.map(b=>({s:b.s,width:2.2})));
  const n=apartmentBays(p,e.len),w=(e.len-.6)/n;
  return nearestDoor(p,e,paths,Array.from({length:n},(_,i)=>({s:.3+(i+.5)*w,width:2.2})));
}

// Choose an actual shop door, never the middle of the display between two shops.
export function nearestDoor(p,e,paths,doors) {
  if (!doors.length) return null;
  const target=pathAt(p,e,paths,.8);
  const {s,width}=doors.reduce((a,b)=>Math.abs(a.s-target.s)<=Math.abs(b.s-target.s)?a:b);
  return {...anchor(e,s,Math.abs(s-target.s)<3?target.path:null),width};
}

// The office occupies a short strip of the warehouse front, with one glazed
// entrance and the remaining bays used for windows.
export function warehouseOffice(p,e,paths) {
  const w=Math.min(e.len-1,10),n=Math.max(2,Math.round(w/2.4)),offset=w/(2*n);
  const target=paths?pathAt(p,e,paths,1.5):p.door;
  const s0=target?.path || !paths && target?.s!=null?Math.max(.5,Math.min(e.len-w-.5,target.s-offset)):(p.seed&1)?.5:e.len-w-.5;
  const s=s0+offset;
  return {w,n,s0,door:{...anchor(e,s,Math.abs(s-target?.s)<3?target.path:null),width:1.9}};
}

/** A footpath that ends at the shop is a better clue than the middle of its
 * frontage. Keep the whole portal, including its cheeks, on the same wall. */
// Keep the span of an actual dining-room display beside the entrance.
// Furniture is decided later, once paving, landings and obstacles exist.
export function diningBay(p,e,t,door,width,a,b) {
  if (!t?.food || !(t.place?.confidence>=.7) || p.driveThrough) return;
  const gap=Math.max(1.22,width/2+.52);
  const left=door-gap-a,right=b-door-gap;
  if (Math.max(left,right)<2.5) return;
  const s=right>=left?door+gap+1.25:door-gap-1.25;
  const [x,z]=e.at(s,.91);
  (p.dining ??= []).push({x,z,ux:e.rx,uz:e.rz});
}

export function shopDoor(p,paths) {
  const box=p.kind==='bigbox',e=mainFront(ringEdges(p.reg.ring,p));
  if (!e || e.len<=(box?14:5)) return null;
  const margin=box?Math.min(e.len*.18,10)+1:Math.min(e.len*.21,4)+.4;
  let door=pathAt(p,e,paths,margin);
  if (!door.path && p.brand==='walgreens' && e.len>=15) {
    // Set the tower at the open corner, favouring a second street or
    // parking over a party wall. A mapped entrance walk wins.
    const edges=ringEdges(p.reg.ring,p),n=edges.length;
    const exposure=q=>q.len<4 || q.role==='front'?-1:(p.corner?.includes(q.side)?2:0)+(p.lots?.[q.side] ?? 0);
    const a=exposure(edges[(e.i+1)%n]),b=exposure(edges[(e.i+n-1)%n]);
    const offset=Math.min(4.9,e.len*.19+.4);
    if (Math.max(a,b)>=0) door=anchor(e,a>b?offset:e.len-offset);
  }
  if (!box) diningBay(p,e,p.biz?.anchor,door.s,Math.min(8,Math.max(4,e.len*.3)),.7,e.len-.7);
  return door;
}

function pathAt(p,e,paths,margin) {
  let s=e.len/2,best=Infinity,path=null;
  for (const q of paths ?? []) {
    if (q.bridge || q.crosswalk || q.sidewalk || q.indoor || q.cls==='cycleway' || !q.points || q.points.length<2) continue;
    if (q.box && p.b && (q.box[0]>p.b.box[2]+5 || q.box[2]<p.b.box[0]-5 || q.box[1]>p.b.box[3]+5 || q.box[3]<p.b.box[1]-5)) continue;
    for (const end of [0,q.points.length-1]) {
      const [x,z]=q.points[end],dx=x-e.b[0],dz=z-e.b[1],out=dx*e.nx+dz*e.nz,t=dx*e.rx+dz*e.rz;
      if (out< -1 || out>3 || t<margin || t>e.len-margin) continue;
      const [a,b]=q.points[end?end-1:1],len=Math.hypot(a-x,b-z),dot=((a-x)*e.nx+(b-z)*e.nz)/(len || 1);
      if (dot<.65) continue;
      const cost=Math.abs(out)+2*(1-dot)+Math.abs(t/e.len-.5);
      if (cost<best) {s=t;best=cost;path=[x,z];}
    }
  }
  return anchor(e,s,path);
}
