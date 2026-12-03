// Streets and walls settled against each other. A drive or aisle drawn too close to a wall moves over, as the pavement
// really lies; what runs on inside a building (a ramp, a garage, rows drawn before it was built) carries no lanes there.
import {lengthOf,samples,tidy} from '../../core/line.js';
import {laneOffsets} from './offsets.js';
import {isMinor} from './network.js';
import {wallIndex} from './walls.js';
export {wallIndex};

const CELL=24,MOST=3.2,DEEP=1.4,HALFWAY=4;
export const ROOM=1.06; // from a lane's middle to a wall

/** Street-level outlines of the planned buildings: walls where they will stand. */
export function standingRings(tile) {
  const plan=tile.buildingPlan?.buildings;
  if (!plan) return tile.vectors.nearBuildings.filter(b=>(b.minHeight ?? 0)<2.6).flatMap(b=>(b.grounds ?? [b]).map(q=>q.outer));
  const steps=(tile.buildingPlan.frontage ?? []).flatMap(f=>(f.doors ?? [f.door]).filter(d=>d?.stoop?.reach>.4).map(d=>{
    const w=1.5,r=d.stoop.reach,q=(a,b)=>[d.x+d.dirX*a-d.dirZ*b,d.z+d.dirZ*a+d.dirX*b];
    return [q(0,-w),q(r,-w),q(r,w),q(0,w)];
  }));
  const posts=(tile.buildingPlan.covers ?? []).filter(c=>c.kind!=='fuel').flatMap(c=>c.posts.map(([x,z])=>[[x-.2,z-.2],[x+.2,z-.2],[x+.2,z+.2],[x-.2,z+.2]]));
  return steps.concat(posts,plan.filter(p=>p.kind!=='canopy' || p.parts).filter(p=>(p.b.minHeight ?? 0)<2.6).flatMap(p=>p.parts?p.parts.solids.filter(s=>s.y0<2.2 && s.y1>.5 && !s.seating).map(s=>s.ring):[p.reg.ring]));
}

const carries=e=>!(e.service==='driveway' || e.cls==='track' || e.cls==='unknown' || e.length<.8 || e.bridge);
const needOf=e=>{const {forward,backward}=laneOffsets(e);return Math.max(...forward,...backward,0)+ROOM;};

/** Moves minor streets off the walls and marks what lies inside buildings: edge.indoor [[s0,s1]...], edge.single. */
export function fitToBuildings(network,tile) {
  const rings=standingRings(tile);
  if (!rings.length) return;
  const wall=wallIndex(rings),[w,n,e,s]=tile.padded,near=edge=>edge.box[0]<e && edge.box[2]>w && edge.box[1]<s && edge.box[3]>n;
  // A long street runs on past this window: its lanes end at the walls known there too.
  const beyond=(tile.vectors.built ?? []).filter(b=>b.outer && b.solid && b.area>160 && !(b.box[0]>w && b.box[2]<e && b.box[1]>n && b.box[3]<s)).map(b=>b.outer),farWall=beyond.length?wallIndex(beyond):()=>null;
  const clear=(x,z,need)=>{
    const o=[x,z];
    for (let k=0;k<5;k++) {
      const q=wall(x,z);
      if (!q || q.d>=need-.01) break;
      if (q.d<-DEEP) return o;
      x+=q.nx*(need-q.d);z+=q.nz*(need-q.d);
    }
    const far=Math.hypot(x-o[0],z-o[1]),q=wall(x,z);
    // No better place nearby: halfway between two walls, or where it was.
    if (far>MOST || q && q.d<Math.min(need,wall(...o)?.d ?? need)-.05) return o;
    return [x,z];
  };
  // For lane builders: a point moved clear of walls, if that is a small step.
  network.clear=(x,z)=>x<w || x>e || z<n || z>s?[x,z]:clear(x,z,ROOM);
  const edges=network.edges.filter(q=>near(q)),moved=new Map();
  for (const node of network.nodes.values()) {
    if (node.x<w || node.x>e || node.z<n || node.z>s || !node.edges.length) continue;
    if (!node.edges.every(({edge})=>isMinor(edge) && !edge.bridge) || !node.edges.some(({edge})=>carries(edge))) continue;
    const need=Math.max(...node.edges.filter(({edge})=>carries(edge)).map(({edge})=>Math.min(needOf(edge),3))),[x,z]=clear(node.x,node.z,need);
    if (Math.hypot(x-node.x,z-node.z)<.1) continue;
    moved.set(node,[x-node.x,z-node.z]);
    node.x=x;node.z=z;
  }
  for (const edge of edges) {
    const ends=[moved.get(edge.a),moved.get(edge.b)];
    if (!carries(edge) || edge.passage) {
      if (ends[0] || ends[1]) ease(edge,ends);
      continue;
    }
    const minor=isMinor(edge) && !(edge.level>0);
    if (minor) {
      const need=needOf(edge),list=samples(edge.points,2.5),put=list.map(p=>p.x<w || p.x>e || p.z<n || p.z>s?[0,0]:(q=>[q[0]-p.x,q[1]-p.z])(clear(p.x,p.z,need)));
      put[0]=ends[0] ?? [0,0];put[put.length-1]=ends[1] ?? [0,0];
      if (put.some(d=>Math.hypot(...d)>.12)) {
        // No faster sideways than one in three.
        const step=lengthOf(edge.points)/(list.length-1)*.45;
        for (const dir of [1,-1]) for (let k=dir>0?1:list.length-2;k>0 && k<list.length-1;k+=dir) {
          const a=put[k-dir],d=[put[k][0]-a[0],put[k][1]-a[1]],l=Math.hypot(...d),ha=Math.hypot(...a),hb=Math.hypot(...put[k]);
          if (l>step && hb<ha) put[k]=[put[k][0]+(a[0]-put[k][0])*(1-step/l),put[k][1]+(a[1]-put[k][1])*(1-step/l)];
        }
        edge.points=tidy(list.map((p,k)=>[p.x+put[k][0],p.z+put[k][1]]),.12);
        fresh(edge);
      }
      // Walls on both sides leave one lane's width.
      const tight=samples(edge.points,3).filter(p=>{const q=wall(p.x,p.z);return q && q.d>0 && q.d<need-.2;}).length;
      if (tight*3>Math.max(4,edge.length*.12) && !edge.oneway) edge.single=true;
    }
    if (edge.passage) continue;
    const runs=[];
    let from=null,last=0;
    for (const p of samples(edge.points,1)) {
      const out=p.x<w || p.x>e || p.z<n || p.z>s,q=out?farWall(p.x,p.z):wall(p.x,p.z),inside=q && q.d<(out?-HALFWAY:minor?.35:-.5);
      if (inside) {from??=p.s;last=p.s;}
      else if (from!==null && p.s-last>5) {runs.push([from,last]);from=null;}
    }
    if (from!==null) runs.push([from,last]);
    const real=runs.filter(([a,b])=>b-a>2.2);
    if (real.length) edge.indoor=real.map(([a,b])=>[Math.max(0,a-1.2),Math.min(edge.length,b+1.2)]);
  }
}
function fresh(edge) {
  edge.length=lengthOf(edge.points);
  edge.box=edge.points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
}
/** Ends that moved take the line with them over its first few metres. */
function ease(edge,[a,b]) {
  const total=edge.length,out=samples(edge.points,3).map(p=>{
    const ka=a?Math.max(0,1-p.s/12):0,kb=b?Math.max(0,1-(total-p.s)/12):0;
    return [p.x+(a?a[0]*ka:0)+(b?b[0]*kb:0),p.z+(a?a[1]*ka:0)+(b?b[1]*kb:0)];
  });
  edge.points=tidy(out,.1);
  fresh(edge);
}
/** Stretches of an edge between s0 and s1 that lie in the open. */
export function openRuns(edge,s0,s1) {
  if (!edge.indoor) return [[s0,s1]];
  const out=[];
  let at=s0;
  for (const [a,b] of edge.indoor) {
    if (b<=at) continue;
    if (a>at) out.push([at,Math.min(a,s1)]);
    at=Math.max(at,b);
    if (at>=s1) break;
  }
  if (at<s1) out.push([at,s1]);
  return out.filter(([a,b])=>b-a>3);
}

/** Distance test for fences: true where a lane passes within reach. */
export function laneNear(network,[w,n,e,s]) {
  const bins=new Map();
  for (const edge of network.edges) {
    if (!carries(edge) || edge.box[0]>e+4 || edge.box[2]<w-4 || edge.box[1]>s+4 || edge.box[3]<n-4) continue;
    const reach=needOf(edge)+.1;
    for (let i=1;i<edge.points.length;i++) {
      const a=edge.points[i-1],b=edge.points[i],q={a,b,reach};
      for (let z=Math.floor((Math.min(a[1],b[1])-reach)/CELL);z<=Math.floor((Math.max(a[1],b[1])+reach)/CELL);z++) for (let x=Math.floor((Math.min(a[0],b[0])-reach)/CELL);x<=Math.floor((Math.max(a[0],b[0])+reach)/CELL);x++) {
        const k=`${x},${z}`;
        if (!bins.has(k)) bins.set(k,[]);
        bins.get(k).push(q);
      }
    }
  }
  return (x,z)=>(bins.get(`${Math.floor(x/CELL)},${Math.floor(z/CELL)}`) ?? []).some(({a,b,reach})=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1)));
    return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<reach;
  });
}
