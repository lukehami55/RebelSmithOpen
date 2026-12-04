// Lane graph with fast lookups, rebuilt when the resident network changes. Pure.
import {curveSpeed} from './idm.js';

export function createLaneIndex() {
  let source=null,count=-1,version=0,rebuilt=0;
  const byId=new Map(),list=[],cells=new Map(),junctions=new Map();
  const CELL=64;
  const key=(x,z)=>Math.floor(x/CELL)*73856093^Math.floor(z/CELL)*19349663;

  function prepare(raw) {
    const p=raw.points,n=p.length,cum=new Float64Array(n);
    for (let i=1;i<n;i++) cum[i]=cum[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][2]-p[i-1][2]);
    const length=cum[n-1],limit=new Float64Array(n).fill(raw.speed);
    for (let i=1;i<n-1;i++) {
      // Turn over at least 4 m either side, so noise in the points is not a bend.
      let a=i-1,b=i+1;
      while (a>0 && cum[i]-cum[a]<4) a--;
      while (b<n-1 && cum[b]-cum[i]<4) b++;
      const ux=p[i][0]-p[a][0],uz=p[i][2]-p[a][2],vx=p[b][0]-p[i][0],vz=p[b][2]-p[i][2],l=Math.hypot(ux,uz)*Math.hypot(vx,vz);
      if (l<.01) continue;
      const turn=Math.abs(Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz)),k=turn/((cum[b]-cum[a])/2 || 1);
      limit[i]=Math.min(limit[i],Math.max(3,curveSpeed(k)));
    }
    for (let i=n-2;i>=0;i--) limit[i]=Math.min(limit[i],Math.sqrt(limit[i+1]**2+2*1.9*(cum[i+1]-cum[i])));
    return {...raw,points:p,cum,length,limit,raw,cars:[],nextLanes:null,prevLanes:[],isLink:raw.junction!==undefined && raw.junction!==null};
  }
  function enter(lane) {
    if (lane.isLink) {
      if (!junctions.has(lane.junction)) junctions.set(lane.junction,[]);
      junctions.get(lane.junction).push(lane);
    }
    let last=null;
    for (const q of lane.points) {
      const k=key(q[0],q[2]);
      if (k===last) continue;
      last=k;
      if (!cells.has(k)) cells.set(k,new Set());
      cells.get(k).add(lane);
    }
  }
  function leave(lane) {
    if (lane.isLink) {
      const links=junctions.get(lane.junction),i=links?.indexOf(lane) ?? -1;
      if (i>=0) links.splice(i,1);
      if (links && !links.length) junctions.delete(lane.junction);
    }
    for (const q of lane.points) {
      const k=key(q[0],q[2]),set=cells.get(k);
      if (set?.delete(lane) && !set.size) cells.delete(k);
    }
  }
  /** Refresh from world.network; cheap when nothing changed. Returns true when rebuilt. */
  function refresh(network) {
    const lanes=network?.lanes ?? [];
    if (lanes===source && lanes.length===count && network.version===version) return false;
    source=lanes;count=lanes.length;version=network?.version;
    // Most of the network stood before: only what came or went is worked out.
    const old=new Map(byId);
    byId.clear();list.length=0;
    for (const raw of lanes) {
      if (!raw.points || raw.points.length<2) continue;
      const before=old.get(raw.id),kept=before && before.raw===raw,lane=kept?before:prepare(raw);
      if (kept) old.delete(raw.id);
      lane.nextLanes=null;lane.prevLanes=[];
      byId.set(raw.id,lane);list.push(lane);
      if (!kept) enter(lane);
    }
    for (const lane of old.values()) leave(lane);
    for (const lane of list) {
      lane.nextLanes=(lane.next ?? []).map(id=>byId.get(id)).filter(Boolean);
      for (const n of lane.nextLanes) n.prevLanes.push(lane);
    }
    for (const links of junctions.values()) for (const l of links) l.conflicts=null;
    rebuilt++;
    return true;
  }
  /** Position and heading at s metres along a lane. */
  function at(lane,s,out) {
    const {cum,points}=lane,n=cum.length;
    let lo=0,hi=n-1;
    while (hi-lo>1) {const m=lo+hi>>1;if (cum[m]<=s) lo=m; else hi=m;}
    const a=points[lo],b=points[hi],d=cum[hi]-cum[lo] || 1,t=(s-cum[lo])/d;
    out.x=a[0]+(b[0]-a[0])*t;out.y=a[1]+(b[1]-a[1])*t;out.z=a[2]+(b[2]-a[2])*t;
    out.dx=(b[0]-a[0])/d;out.dz=(b[2]-a[2])/d;out.i=lo;
    return out;
  }
  const limitAt=(lane,s)=>{
    const {cum,limit}=lane;
    let lo=0,hi=cum.length-1;
    while (hi-lo>1) {const m=lo+hi>>1;if (cum[m]<=s) lo=m; else hi=m;}
    const t=(s-cum[lo])/(cum[hi]-cum[lo] || 1);
    return limit[lo]+(limit[hi]-limit[lo])*Math.max(0,Math.min(1,t));
  };
  /** Metres along a lane of the point on it nearest (x,z), searched about a guess. */
  function project(lane,x,z,guess=0) {
    const {points:p,cum}=lane;
    let lo=0,hi=p.length-1;
    while (hi-lo>1) {const m=lo+hi>>1;if (cum[m]<=guess) lo=m; else hi=m;}
    let best=Infinity,s=guess;
    for (let i=Math.max(1,lo-12);i<Math.min(p.length,lo+14);i++) {
      const ux=p[i][0]-p[i-1][0],uz=p[i][2]-p[i-1][2],l=ux*ux+uz*uz || 1,t=Math.max(0,Math.min(1,((x-p[i-1][0])*ux+(z-p[i-1][2])*uz)/l)),d=(x-p[i-1][0]-ux*t)**2+(z-p[i-1][2]-uz*t)**2;
      if (d<best) {best=d;s=cum[i-1]+Math.sqrt(l)*t;}
    }
    return s;
  }
  /** Links of the same junction whose paths cross or merge with this one. */
  function conflicts(link) {
    if (link.conflicts) return link.conflicts;
    const out=[],from=link.prevLanes[0],to=link.nextLanes[0];
    for (const o of junctions.get(link.junction) ?? []) {
      if (o===link || (from && o.prevLanes[0]===from)) continue;
      if (to && o.nextLanes[0]===to) {out.push({link:o,merge:true});continue;}
      let near=Infinity;
      for (const p of link.points) for (const q of o.points) near=Math.min(near,(p[0]-q[0])**2+(p[2]-q[2])**2);
      if (near<2.4*2.4) out.push({link:o,merge:false});
    }
    return link.conflicts=out;
  }
  function nearby(x,z,r) {
    const out=new Set();
    for (let i=-Math.ceil(r/CELL);i<=Math.ceil(r/CELL);i++) for (let j=-Math.ceil(r/CELL);j<=Math.ceil(r/CELL);j++)
      for (const lane of cells.get(key(x+i*CELL,z+j*CELL)) ?? []) out.add(lane);
    return out;
  }
  /** Nearest point on any lane within r: {lane,s,x,y,z,d,dx,dz} or null. */
  function nearest(x,z,r=30,filter=null) {
    let best=null;
    for (const lane of nearby(x,z,r)) {
      if (filter && !filter(lane)) continue;
      const {points:p,cum}=lane;
      for (let i=1;i<p.length;i++) {
        const ux=p[i][0]-p[i-1][0],uz=p[i][2]-p[i-1][2],l=ux*ux+uz*uz || 1,t=Math.max(0,Math.min(1,((x-p[i-1][0])*ux+(z-p[i-1][2])*uz)/l)),qx=p[i-1][0]+ux*t,qz=p[i-1][2]+uz*t,d=Math.hypot(x-qx,z-qz);
        if (d<(best?.d ?? r)) {const h=Math.sqrt(l);best={lane,s:cum[i-1]+h*t,x:qx,y:p[i-1][1]+(p[i][1]-p[i-1][1])*t,z:qz,d,dx:ux/h,dz:uz/h};}
      }
    }
    return best;
  }
  return {byId,list,refresh,at,limitAt,conflicts,nearby,nearest,junctions,prepare,project,get rebuilt() {return rebuilt;}};
}
