// Roadside components share the span kit's steel packet and the ground collision pass.
import {samples,project,dist} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {coveredMouth} from '../../data/roads.js';
import {SpanKit} from './span-kit.js';

const CONCRETE=[.36,.346,.32],SHADE=[.018,.021,.024],GALV=[.48,.5,.51];
const point=(p,o,h=0)=>[p.x-p.dz*o,p.y+h,p.z+p.dx*o];

// Only a daylight end gets a portal. Internal segment boundaries and cuts by
// the vector reader have no entrance. Never cut the terrain or a road above it.
export function tunnelEnds(way,tunnels,roads) {
  return [way.points[0],way.points.at(-1)].map((p,i)=>{
    const meets=r=>dist(r.points[0],p)<1.5 || dist(r.points.at(-1),p)<1.5;
    return !tunnels.some(r=>r!==way && meets(r)) && (roads.some(meets) ||
      (way.complete && (i?way.to===1:way.from===0)));
  });
}

function bore(kit,tile,way) {
  const portals=tunnelEnds(way,tile.vectors.tunnels,tile.vectors.roads);
  const half=Math.max(2.1,Math.min(14,(way.width || (way.cls==='motorway'?10:way.oneway?5:7.4))*.5));
  const path=samples(way.points,5),length=path.at(-1).s;
  if (length<4) return;
  const clear=way.cls==='service'?3.8:4.9;
  for (const p of path) {
    const reach=Math.min(portals[0]?p.s:Infinity,portals[1]?length-p.s:Infinity);
    p.y=tile.field.base(p.x,p.z)-Math.min(1,reach/24)*(clear+2);
  }
  // Continuous dark invert and lining below grade. The surface above remains intact.
  for (let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i];
    kit.beam(point(a,0,-.1),point(b,0,-.1),half*2,.18,SHADE);
    for (const side of [-1,1]) {
      const edge=p=>point(p,side*half,Math.min(clear/2,(tile.field.base(p.x,p.z)-p.y)/2));
      const h=Math.min(clear,tile.field.base(a.x,a.z)-a.y,tile.field.base(b.x,b.z)-b.y);
      if (h>.2) kit.beam(edge(a),edge(b),.22,h,SHADE);
    }
  }
  for (const [i,p] of [path[0],path.at(-1)].entries()) {
    if (!portals[i] || !kit.own(p.x,p.z) || !coveredMouth(way,i,tile.rawHeight,true)) continue;
    const sign=i?-1:1;
    const pos=(d,o,h)=>[p.x+sign*p.dx*d-p.dz*o,p.y+h,p.z+sign*p.dz*d+p.dx*o];
    // Recessed shadow behind the ring, a projecting coping and two splayed wings.
    // Leave a daylight sightline through a short underpass.
    if (length>60) kit.beam(pos(1.8,-half,clear/2-.2),pos(1.8,half,clear/2-.2),.18,clear+.5,SHADE);
    kit.beam(pos(.85,-half-.65,clear+.35),pos(.85,half+.65,clear+.35),2.45,.72,CONCRETE);
    kit.beam(pos(-.39,-half-.72,clear+.7),pos(-.39,half+.72,clear+.7),.28,.16,[.51,.49,.44]);
    for (const side of [-1,1]) {
      kit.beam(pos(-.3,side*(half+.3),clear/2-.35),pos(2,side*(half+.3),clear/2-.35),.62,clear+.7,CONCRETE);
      kit.beam(pos(-.3,side*(half+.3),.8),pos(-3.6,side*(half+1.5),.25),.4,2.1,CONCRETE);
      kit.post(pos(0,side*(half+.3),0),.32,p.y-.4,p.y+clear);
    }
  }
}

export function roadsideKind(edge,side,turn,drop) {
  if (edge.bridge || edge.tunnel || edge.curbed || edge.rank<4 || edge.roundabout) return null;
  // The left of a divided highway is already owned by the median planner.
  if (edge.oneway && side<0 && edge.freeway) return null;
  // The tag describes earthworks, not a rail. Only relax the drop threshold
  // on major routes, on the falling side. A panel needs both adjacent probes.
  const bank=edge.streetTags?.embankment==='yes' || edge.facts?.tags?.embankment==='yes';
  if (drop>2.2 || bank && edge.rank>=7 && drop>=1.5 ||
      (edge.rank>=5 || edge.rural) && turn*side<-.16) return 'guard';
  return null;
}

function protection(kit,tile,edge,obstacles) {
  if (edge.bridge || edge.curbed || edge.rank<4 || edge.roundabout || edge.length<15 ||
      !overlaps(edge.box,tile.bounds,edge.half+14)) return;
  const path=samples(edge.points,3.81),length=edge.length;
  // A bridge terminal already extends up to 15.2 m along its approach.
  const room=node=>node.edges.some(q=>q.edge.bridge)?16:node.edges.length>2?12:2;
  const start=room(edge.a),end=length-room(edge.b);
  const nearby=obstacles.filter(q=>overlaps(q.box,edge.box,edge.half+14));
  for (const side of edge.freeway && edge.oneway?[1]:[-1,1]) {
    const states=path.map((p,i)=>{
      if (p.s<start || p.s>end || !overlaps([p.x,p.z,p.x,p.z],tile.bounds,edge.half+28)) return null;
      const at=o=>[p.x-side*p.dz*(edge.half+o),p.z+side*p.dx*(edge.half+o)];
      const a=path[Math.max(0,i-2)],b=path[Math.min(path.length-1,i+2)];
      const fall=tile.rawHeight(...at(.5))-tile.rawHeight(...at(7));
      const kind=roadsideKind(edge,side,a.dx*b.dz-a.dz*b.dx,fall);
      if (!kind) return null;
      const [x,z]=at(1.1);
      if (tile.surfaceAt(x,z)!=='ground' || tile.clearance(x,z)<.45 ||
          nearby.some(g=>project(g.points,x,z)?.distance<4) ||
          tile.structures?.at(x,z)?.some(q=>q.d<q.edge.half+2)) return null;
      return {x,z,y:tile.height(x,z),kind};
    });
    panels(kit,states);
  }
}

// A noise barrier supplies its own alignment. Never offset a road centreline
// to guess where it is or duplicate it for the opposite carriageway.
function noiseWall(kit,tile,wall) {
  if (!overlaps(wall.box,tile.bounds,6)) return;
  const states=samples(wall.points,3.81).map(({x,z})=>{
    if (!overlaps([x,z,x,z],tile.bounds,6) || tile.surfaceAt(x,z)!=='ground' || tile.clearance(x,z)<.45) return null;
    return {x,z,y:tile.height(x,z),kind:'sound'};
  });
  panels(kit,states);
}

function panels(kit,states) {
  for (let i=1;i<states.length;i++) {
    const a=states[i-1],b=states[i];
    if (!a || a.kind!==b?.kind || Math.abs(a.y-b.y)>1.25) continue;
    const l=Math.hypot(b.x-a.x,b.z-a.z);
    if (l<2 || l>6) continue;
    const sound=a.kind==='sound',height=sound?4.2:.78;
    const P=(t,h)=>[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t+h,a.z+(b.z-a.z)*t];
    const along=(h,w,d,color)=>kit.beam(P(0,h),P(1,h),w,d,color);
    if (sound) {
      along(1.9,.2,4.5,CONCRETE);
      along(4.17,.29,.12,[.49,.47,.43]);
    } else {
      for (const h of [.53,.69]) along(h,.095,.155,GALV);
    }
    for (const t of sound?[0]:[0,.5]) kit.beam(P(t,-.3),P(t,height),sound?.34:.15,sound?.34:.17,sound?[.29,.28,.26]:[.19,.14,.1]);
    if (!kit.own((a.x+b.x)/2,(a.z+b.z)/2)) continue;
    const dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,w=sound?.17:.1;
    const foot=(q,k)=>[q.x-dz*w*k,q.z+dx*w*k];
    kit.colliders.push({type:'prism',kind:'wall',material:sound?'concrete':'metal',y0:Math.min(a.y,b.y)-.25,
      y1:Math.max(a.y,b.y)+height,ring:[foot(a,-1),foot(b,-1),foot(b,1),foot(a,1)]});
  }
}

export function roadside(tile) {
  const [w,n,e,s]=tile.bounds,{vectors:v}=tile;
  const kit=new SpanKit((x,z)=>x>=w && x<e && z>=n && z<s,tile.field.base);
  for (const r of v.tunnels ?? []) if (overlaps(r.box,tile.bounds,18)) bore(kit,tile,r);
  for (const wall of v.noiseBarriers ?? []) noiseWall(kit,tile,wall);
  const obstacles=[...v.guards ?? [],...v.barriers ?? [],...v.noiseBarriers ?? []].filter(q=>q.box && q.points?.length>1);
  for (const edge of tile.network.edges) protection(kit,tile,edge,obstacles);
  return {meshes:kit.packets(),colliders:kit.colliders};
}
