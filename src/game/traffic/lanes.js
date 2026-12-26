// Lane graph with fast lookups, rebuilt when the resident network changes. Pure.
import {curveSpeed} from './idm.js';
import {laneOf} from './shapes.js';

// A tile coming or going changes only its own lanes and those that run into them: the index is brought up to date by
// what changed (incremental), never rebuilt from every lane, and the result is exactly the full rebuild's (lanes.test.js):
// the same lanes kept or made anew, nextLanes and prevLanes in the same order, the same cells, junctions and conflicts,
// and heal's bridges kept while they hold. full: the full rebuild, for tests and A/B.
/** Unit heading at each vertex of a line of [x,y,z] (flat [x0,z0,x1,z1...]): the mean of the segments either side, points on one spot
 *  counting as one vertex; at an end, its segment's. */
export function tangentsOf(points) {
  const n=points.length,T=new Float64Array(n*2),same=(i,j)=>Math.hypot(points[i][0]-points[j][0],points[i][2]-points[j][2])<1e-6;
  const unit=(a,b)=>{const dx=points[b][0]-points[a][0],dz=points[b][2]-points[a][2],l=Math.hypot(dx,dz);return [dx/l,dz/l];};
  for (let i=0;i<n;i++) {
    let a=i,b=i;
    while (a>0 && same(a-1,i)) a--;
    while (b<n-1 && same(b+1,i)) b++;
    // The neighbouring vertices that stand elsewhere.
    const p=a>0?a-1:-1,q=b<n-1?b+1:-1;
    let x=0,z=0;
    if (p>=0) {const u=unit(p,i);x+=u[0];z+=u[1];}
    if (q>=0) {const v=unit(i,q);x+=v[0];z+=v[1];}
    const l=Math.hypot(x,z);
    if (l>1e-9) {T[i*2]=x/l;T[i*2+1]=z/l;} else T[i*2]=1;
  }
  return T;
}

export function createLaneIndex({full=false}={}) {
  let source=null,count=-1,version=0,rebuilt=0;
  const byId=new Map(),list=[],cells=new Map(),junctions=new Map();
  const CELL=64;
  const key=(x,z)=>Math.floor(x/CELL)*73856093^Math.floor(z/CELL)*19349663;
  // Incremental state: the prepared lane for each entry of `source` (null where it has too few points), who names each id
  // in its next (refs), heal's bridges since the last refresh (gaps), and the lanes heal has yet to look at (healable).
  let prep=[];
  const refs=new Map(),gaps=[],across=[],healable=new Set(),touched=new Set();
  const mark=lane=>{if (lane.isLink) touched.add(lane.junction);};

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
    return laneOf({...raw,points:p,cum,length,limit,raw,cars:[],nextLanes:null,prevLanes:[],isLink:raw.junction!==undefined && raw.junction!==null});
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
    const was=source ?? [];
    source=lanes;count=lanes.length;version=network?.version;
    rebuilt++;
    // Heal's bridges are taken out while the lanes are linked again, and put back after where they still hold.
    const held=gaps.splice(0);
    touched.clear();
    // The ways across a divided street (heal.js) are all taken out and looked for again.
    for (const [lane,link,o] of across.splice(0)) {
      lane.nextLanes=lane.nextLanes.filter(l=>l!==link);o.prevLanes=o.prevLanes.filter(l=>l!==link);
      const links=junctions.get(link.junction),i=links?.indexOf(link) ?? -1;
      if (i>=0) links.splice(i,1);
      if (links && !links.length) junctions.delete(link.junction);
    }
    for (const [lane,link,o] of held) {
      lane.nextLanes=lane._base ?? lane.nextLanes;mark(lane);
      const k=o.prevLanes.lastIndexOf(link ?? lane);
      if (k>=0) o.prevLanes.splice(k,1);
    }
    const fresh=full?rebuild(lanes):update(was,lanes);
    keep(held);
    wake(fresh);
    return true;
  }
  /** Lanes that came may be what an open end near them runs on into: those heal looked at without finding anything are looked
   *  at again (heal looks 50 m about an end, within the cells about it). */
  function wake(fresh) {
    if (!fresh.length) return;
    const near=new Set();
    for (const lane of fresh) for (const q of lane.points) {const i=Math.floor(q[0]/CELL),j=Math.floor(q[2]/CELL);for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) near.add(key((i+a)*CELL,(j+b)*CELL));}
    for (const k of near) for (const lane of cells.get(k) ?? []) if (lane.bridged!==undefined && !lane.nextLanes.length) {lane.bridged=undefined;healable.add(lane);}
  }
  /** A bridge stands while both its ends do and its lane has still nothing after it; one that cannot is let go, and its lane
   *  is looked at again by heal. */
  function keep(held) {
    for (const g of held) {
      const [lane,link,o]=g,here=byId.get(lane.id)===lane;
      if (here && byId.get(o.id)===o && !lane.nextLanes.length && !lane.prevLanes.includes(o)) {
        lane.nextLanes=[link ?? o];o.prevLanes.push(link ?? lane);gaps.push(g);
      } else if (here) {lane.bridged=undefined;healable.add(lane);}
    }
  }
  /** The full rebuild: every lane gone through. Most of the network stood before: only what came or went is prepared. */
  function rebuild(lanes) {
    const old=new Map(byId),fresh=[];
    byId.clear();list.length=0;
    for (const raw of lanes) {
      if (!raw.points || raw.points.length<2) continue;
      const before=old.get(raw.id),kept=before && before.raw===raw,lane=kept?before:prepare(raw);
      if (kept) old.delete(raw.id); else fresh.push(lane);
      lane.nextLanes=null;lane.prevLanes=[];
      byId.set(raw.id,lane);list.push(lane);
      if (!kept) enter(lane);
    }
    for (const lane of old.values()) leave(lane);
    for (const lane of list) {
      // The world's own list of what follows, as it is now: it gives a link a new one when the lane it runs into comes.
      lane.next=lane.raw.next;
      lane.nextLanes=(lane.next ?? []).map(id=>byId.get(id)).filter(Boolean);
      for (const n of lane.nextLanes) n.prevLanes.push(lane);
    }
    for (const links of junctions.values()) for (const l of links) l.conflicts=null;
    return fresh;
  }
  /** Brought up to date by what changed between two lists of the world's lanes. The world's lanes keep their order (a map's
   * order: an id set again keeps its place, one taken out and set again goes to the end), so the two are walked side by side. */
  function update(was,lanes) {
    const now=new Array(lanes.length),gone=[],away=new Map(),moved=[],fresh=[];
    let i=0,j=0;
    for (;i<was.length && j<lanes.length;i++) {
      const a=was[i],b=lanes[j];
      if (a===b) {now[j++]=prep[i];continue;}
      if (a.id===b.id) {if (prep[i]) gone.push(prep[i]);now[j++]=undefined;continue;} // set again in its place: made anew
      if (prep[i]) away.set(a.id,prep[i]); // out of its place: gone, unless it comes back at the end as it was
    }
    for (;i<was.length;i++) if (prep[i]) away.set(was[i].id,prep[i]);
    for (;j<lanes.length;j++) {
      const back=away.get(lanes[j].id);
      if (back && back.raw===lanes[j]) {away.delete(lanes[j].id);now[j]=back;moved.push(back);} else now[j]=undefined;
    }
    for (const lane of away.values()) gone.push(lane);
    const dirty=new Set();
    for (const lane of gone) {
      leave(lane);mark(lane);
      if (byId.get(lane.id)===lane) byId.delete(lane.id);
      unlink(lane);
      for (const id of lane._named ?? []) refs.get(id)?.delete(lane);
      for (const l of refs.get(lane.id) ?? []) dirty.add(l);
    }
    for (const lane of moved) {unlink(lane);dirty.add(lane);}
    // New lanes, prepared and entered in the order they stand.
    list.length=0;
    for (j=0;j<lanes.length;j++) {
      let lane=now[j];
      if (lane===undefined) {
        const raw=lanes[j];
        lane=now[j]=raw.points && raw.points.length>=2?prepare(raw):null;
        if (lane) {fresh.push(lane);byId.set(raw.id,lane);enter(lane);mark(lane);dirty.add(lane);for (const l of refs.get(raw.id) ?? []) dirty.add(l);}
      }
      if (lane) {lane._at=list.length;list.push(lane);}
    }
    prep=now;
    // A lane whose next the world added to, or gave anew (a link whose lane came), is worked out again.
    for (const lane of list) {const n=lane.raw.next;if (n!==lane._of || (n?.length ?? 0)!==(lane._named?.length ?? 0)) dirty.add(lane);}
    const order=[...dirty].filter(l=>byId.get(l.id)===l).sort((a,b)=>a._at-b._at);
    for (const lane of order) unlink(lane);
    for (const lane of order) {
      for (const id of lane._named ?? []) refs.get(id)?.delete(lane);
      const ids=lane.next=lane.raw.next ?? [];
      lane._of=lane.raw.next;lane._named=ids.slice();
      for (const id of ids) {let set=refs.get(id);if (!set) refs.set(id,set=new Set());set.add(lane);}
      lane.nextLanes=lane._base=ids.map(id=>byId.get(id)).filter(Boolean);
      mark(lane);
      for (const n of lane.nextLanes) {
        // Into its place among those before it, in the order the lanes stand.
        const p=n.prevLanes;
        let k=p.length;
        while (k>0 && p[k-1]._at>lane._at) k--;
        p.splice(k,0,lane);
        mark(n);
      }
      healable.add(lane);
    }
    // Not only the junctions touched: a link also minds those of the junctions about it (conflicts). Worked out again when next asked for.
    if (touched.size || order.length || gone.length) for (const links of junctions.values()) for (const l of links) l.conflicts=null;
    return fresh;
  }
  /** Out of the prevLanes of the lanes it ran into. */
  function unlink(lane) {
    for (const n of lane._base ?? []) {
      const p=n.prevLanes;
      for (let k=p.length-1;k>=0;k--) if (p[k]===lane) p.splice(k,1);
      mark(n);
    }
  }
  /** The segment of a lane that s falls in: the binary search's answer, which is the one lo with (lo 0 or cum[lo]<=s) and
   * (lo the last segment or cum[lo+1]>s). Asked again near where it was last asked (a car frame to frame, a path walked
   * forward), so the last answer and the one after it are tried first. */
  function segment(lane,s) {
    const cum=lane.cum,last=cum.length-2;
    let h=lane._seg ?? 0;
    if (h>last) h=0;
    if ((h===0 || cum[h]<=s) && (h===last || cum[h+1]>s)) return h;
    h++;
    if (h<=last && cum[h]<=s && (h===last || cum[h+1]>s)) return lane._seg=h;
    let lo=0,hi=last+1;
    while (hi-lo>1) {const m=lo+hi>>1;if (cum[m]<=s) lo=m; else hi=m;}
    return lane._seg=lo;
  }
  /** Position and heading at s metres along a lane. */
  function at(lane,s,out) {
    const {cum,points}=lane,lo=segment(lane,s),hi=lo+1;
    const a=points[lo],b=points[hi],d=cum[hi]-cum[lo] || 1,t=(s-cum[lo])/d;
    out.x=a[0]+(b[0]-a[0])*t;out.y=a[1]+(b[1]-a[1])*t;out.z=a[2]+(b[2]-a[2])*t;
    out.dx=(b[0]-a[0])/d;out.dz=(b[2]-a[2])/d;out.i=lo;
    return out;
  }
  /** The same, with the heading eased from vertex to vertex (each vertex's the mean of its two segments'), so a car posed from it turns
   *  smoothly through a vertex instead of at it. */
  function smoothAt(lane,s,out) {
    at(lane,s,out);
    const T=lane.tangents??=tangentsOf(lane.points),lo=out.i,hi=Math.min(lo+1,lane.points.length-1),{cum}=lane;
    const t=Math.max(0,Math.min(1,(s-cum[lo])/((cum[hi]-cum[lo]) || 1))),x=T[lo*2]*(1-t)+T[hi*2]*t,z=T[lo*2+1]*(1-t)+T[hi*2+1]*t,l=Math.hypot(x,z);
    if (l>1e-6) {out.dx=x/l;out.dz=z/l;}
    return out;
  }
  const limitAt=(lane,s)=>{
    const {cum,limit}=lane,lo=segment(lane,s),hi=lo+1;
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
  /** Links whose paths cross or merge with this one: those of the same junction, and those of a junction drawn over it (a crossing
   *  the map keeps as several nodes a few metres apart). till: metres along the other after which it is clear of this path. */
  const goesTo=(a,b)=>{for (let l=a.nextLanes[0],k=0;l && k<3;l=l.nextLanes?.[0],k++) if (l===b || l.nextLanes?.includes(b)) return true;return false;};
  const boxOf=l=>{
    if (l.box) return l.box;
    const b=[Infinity,-Infinity,Infinity,-Infinity];
    for (const p of l.points) {b[0]=Math.min(b[0],p[0]);b[1]=Math.max(b[1],p[0]);b[2]=Math.min(b[2],p[2]);b[3]=Math.max(b[3],p[2]);}
    return l.box=b;
  };
  function conflicts(link) {
    if (link.conflicts) return link.conflicts;
    const a=boxOf(link),apart=o=>{const b=boxOf(o);return b[0]>a[1]+2.4 || b[1]<a[0]-2.4 || b[2]>a[3]+2.4 || b[3]<a[2]-2.4;};
    const clear=o=>{
      if (apart(o)) return -1;
      let till=-1;
      for (let j=0;j<o.points.length;j++) {const q=o.points[j];for (const p of link.points) if ((p[0]-q[0])**2+(p[2]-q[2])**2<2.4*2.4 && !(Math.abs(p[1]-q[1])>2)) {till=o.cum[j]+1.5;break;}}
      return till;
    };
    const out=[],from=link.prevLanes[0],to=link.nextLanes[0];
    for (const o of junctions.get(link.junction) ?? []) {
      if (o===link || (from && o.prevLanes[0]===from)) continue;
      if (to && o.nextLanes[0]===to) {out.push({link:o,merge:true});continue;}
      const till=clear(o);
      if (till>=0) out.push({link:o,merge:false,till});
    }
    const mid=link.points[link.points.length>>1];
    for (const o of link.junction===undefined || link.length<2?[]:nearby(mid[0],mid[2],20)) {
      if (!o.isLink || o.junction===link.junction || o.junction===undefined) continue;
      const till=clear(o);
      if (till>=0 && !goesTo(link,o) && !goesTo(o,link)) out.push({link:o,merge:false,till,beyond:true});
    }
    return link.conflicts=out;
  }
  /** Lanes with a point in the cells about (x,z), each once, in the order first met (as a set would hold them). A stamp on
   * the lane, not a set: the pool asks for some ten thousand lanes at once. */
  let stamp=0;
  function nearby(x,z,r) {
    const out=[],now=++stamp,n=Math.ceil(r/CELL);
    for (let i=-n;i<=n;i++) for (let j=-n;j<=n;j++) {
      const set=cells.get(key(x+i*CELL,z+j*CELL));
      if (set) for (const lane of set) if (lane._near!==now) {lane._near=now;out.push(lane);}
    }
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
  /** Lanes heal must look at, in the order they stand (null: all of them), handed over once. */
  function toHeal() {
    if (full) return null;
    const out=[...healable].filter(l=>byId.get(l.id)===l).sort((a,b)=>a._at-b._at);
    healable.clear();
    return out;
  }
  return {byId,list,refresh,at,smoothAt,limitAt,conflicts,nearby,nearest,junctions,prepare,project,gaps,across,toHeal,full,get rebuilt() {return rebuilt;}};
}
