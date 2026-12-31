// Ask the same map and use the same connectors as the world builder. A street
// crossing a bridge, even at a shared vertex, is not necessarily a turn.
import {computeWorldOrigin,geoBounds,toWorld,withinUsCoverage} from '../../data/geography.js';
import {MapSource} from '../../data/sources.js';
import {loadSegments,readWays} from '../../data/roads.js';
import {dist,project} from '../../core/line.js';

// Full carriageway widths, following gen/roads/network.js before aerial imagery.
const WIDTH={motorway:15.2,trunk:12.4,primary:13.2,secondary:12,tertiary:10.8,unclassified:8.4,
  residential:9,living_street:7.2,service:6};
const widthOf=r=>r.width ?? (r.link?7.2:r.oneway && r.cls==='residential'?6.8:r.service==='alley'?4.8:WIDTH[r.cls]);
const drivable=r=>WIDTH[r.cls] && !r.construction && !r.disused && !r.passage &&
  r.service!=='driveway' && r.service!=='parking_aisle' && widthOf(r)>=3;

function snap(roads,x,z,label) {
  let best=null;
  for (const road of roads) {
    const q=project(road.points,x,z);
    if (!q || q.distance>150) continue;
    // A pin in a parking lot usually means the street rather than a service lane.
    const score=q.distance+(road.cls==='service'?18:0);
    if (!best || score<best.score) best={road,s:q.s,score};
  }
  if (!best) throw new Error('Move the '+label+' pin within 150 m of a driveable street.');
  return best;
}

// Insert both pins into their actual edges, including when they share an
// edge. Only a named map joint can lead from one street to another.
function connect(roads,pins) {
  const joints=new Map();
  const node=point=>({point,edges:[],from:[],cost:Infinity});
  for (const road of roads) {
    const cuts=pins.filter(p=>p.road===road).sort((a,b)=>a.s-b.s);
    const keys=new Map(road.joints.map(j=>[j.i,j.key]));
    const join=(a,b)=>{
      const length=dist(a.point,b.point),cost=length*(road.cls==='service'?2:1);
      if (road.oneway!==-1) {a.edges.push({next:b,road,cost});b.from.push({prev:a,road});}
      if (road.oneway!==1) {b.edges.push({next:a,road,cost});a.from.push({prev:b,road});}
    };
    let prev=null,s=0;
    for (let i=0;i<road.points.length;i++) {
      const point=road.points[i],key=keys.get(i);
      let here=joints.get(key);
      if (!here || dist(here.point,point)>3) {
        here=node(point);
        if (key && !joints.has(key)) joints.set(key,here);
      }
      if (prev) {
        const a=road.points[i-1],length=dist(a,point);
        while (cuts.length && cuts[0].s<s+length-.01) {
          const pin=cuts.shift(),t=(pin.s-s)/length;
          pin.node=node([a[0]+(point[0]-a[0])*t,a[1]+(point[1]-a[1])*t]);
          join(prev,pin.node);
          prev=pin.node;
        }
        s+=length;
        join(prev,here);
      }
      while (cuts.length && cuts[0].s<=s+.01) cuts.shift().node=here;
      prev=here;
    }
  }
}

// A* with a small sorted frontier. Keep just the winning polyline when the
// search ends, so a long chase doesn't retain an entire city's street graph.
function search(start,end) {
  const open=[start];
  start.cost=0;
  while (open.length) {
    const at=open.pop();
    at.closed=true;
    if (at===end) {
      const path=[];
      for (let n=end;n;n=n.prev) {
        const [x,z]=n.point,r=n.road;
        path.push(r?{x,z,width:widthOf(r),oneway:Boolean(r.oneway),bridge:Boolean(r.bridge)}:{x,z});
      }
      return path.reverse();
    }
    for (const {next,road,cost} of at.edges) {
      if (next.closed || at.cost+cost>=next.cost) continue;
      if (Number.isFinite(next.cost)) open.splice(open.indexOf(next),1);
      next.cost=at.cost+cost;
      next.rank=next.cost+dist(next.point,end.point);
      next.prev=at;next.road=road;
      let lo=0,hi=open.length;
      while (lo<hi) {
        const mid=(lo+hi)>>1;
        if (open[mid].rank>next.rank) lo=mid+1;else hi=mid;
      }
      open.splice(lo,0,next);
    }
  }
  return null;
}

// How the road runs on beyond a pin, for as far as it does so without a sharp turn: whoever joins the chase comes along it, and the truck
// drives away on it. (x,z): the way it comes from; links(node): [{next,road}], what can be driven from there.
const BEYOND=110;
function runOn(start,{x,z},links) {
  const points=[],seen=new Set([start]);
  let at=start,dx=start.point[0]-x,dz=start.point[1]-z,left=BEYOND;
  while (left>.5) {
    let best=null;
    const l=Math.hypot(dx,dz) || 1;
    for (const {next,road} of links(at)) {
      const px=next.point[0]-at.point[0],pz=next.point[1]-at.point[1],d=Math.hypot(px,pz);
      if (seen.has(next) || d<.01) continue;
      const turn=(px*dx+pz*dz)/(d*l);
      if (turn>.64 && (!best || turn>best.turn)) best={next,road,turn,d,px,pz};
    }
    if (!best) break;
    const {next,road,d,px,pz}=best,k=Math.min(1,left/d);
    points.push({x:at.point[0]+px*k,z:at.point[1]+pz*k,road});
    seen.add(next);left-=d;at=next;dx=px;dz=pz;
  }
  return {points,length:BEYOND-Math.max(0,left)};
}

/** The way from pin to pin. path[0].lead: metres of road before the start, at the head of it; path.at(-1).tail: past the finish. */
export function pathOnRoads(ways,x,z) {
  const roads=ways.filter(drivable),a=snap(roads,0,0,'start'),b=snap(roads,x,z,'finish');
  connect(roads,[a,b]);
  const path=search(a.node,b.node);
  if (!path || path.length<2) return path;
  const of=r=>({width:widthOf(r),oneway:Boolean(r.oneway),bridge:Boolean(r.bridge)});
  // Each stretch of road is described at its far end, as in the path itself.
  const after=runOn(b.node,path.at(-2),n=>n.edges),before=runOn(a.node,path[1],n=>n.from.map(({prev,road})=>({next:prev,road})));
  if (after.length>=1) {
    path.push(...after.points.map(({x,z,road})=>({x,z,...of(road)})));
    path.at(-1).tail=after.length;
  }
  if (before.length>=1) {
    const {points}=before;
    Object.assign(path[0],of(points[0].road));
    path.unshift(...points.map(({x,z},i)=>({x,z,...(points[i+1]?of(points[i+1].road):{})})).reverse());
    path[0].lead=before.length;
  }
  return path;
}

// Moving a pin usually reuses the same survey tiles. Keep only a handful of
// decoded tiles in memory once play starts, even for a long route.
const source=new MapSource(()=>{});
source.tiles.count=8;
export async function loadPath(start,target,signal) {
  signal.throwIfAborted();
  if (![start,target].every(p=>p && withinUsCoverage(p.lat,p.lon))) throw new Error('Choose both pins in the lower 48 states.');
  const origin=computeWorldOrigin(start.lat,start.lon),[x,z]=toWorld(target.lat,target.lon,origin);
  if (Math.hypot(x,z)>8050) throw new Error('Keep the start and finish pins within 8 km of each other.');
  const context={signal,count() {}};
  // Nearby turns first. If a river, freeway or incomplete map segment gets
  // in the way, expand the search and follow cut ways into neighbouring tiles.
  for (const pad of [500,1600]) {
    const bounds=[Math.min(0,x)-pad,Math.min(0,z)-pad,Math.max(0,x)+pad,Math.max(0,z)+pad];
    let data;
    try {
      data=await loadSegments(source,bounds,origin,geoBounds(bounds,origin),context,{whole:pad>500});
    } catch (error) {
      signal.throwIfAborted();
      throw new Error('Unable to load the street map. Check the connection and try again.',{cause:error});
    }
    const {roads}=readWays(data.segments,origin,bounds),path=pathOnRoads(roads,x,z);
    if (path) return path;
  }
  throw new Error('No connected road route found nearby. Try moving a pin to another street.');
}
