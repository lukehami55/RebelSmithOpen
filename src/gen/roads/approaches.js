import {pointAt,samples,slice} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {corridor,fillet,intersect,offset,polygonRegion,subtract,union} from '../ground/clip.js';

// A long private drive can look like a parking lot in a gap between tree
// crowns. Require grass on BOTH sides at several stations, not just one
// edge against an otherwise open apron. A mapped parking area still wins.
function enclosedDrive(e,imagery) {
  if (!imagery?.ndvi || e.service!=='driveway' || e.length<40 || e.oneway ||
      e.bridge || e.width || e.facts?.width || e.facts?.lanes>2 || e.half<2.6) return false;
  const stations=samples(e.points,5).slice(2,-2);
  let enclosed=0;
  for (const p of stations) {
    const base=imagery.ndvi(p.x,p.z);
    if (base==null || base>.08) continue;
    const grass=r=>imagery.ndvi(p.x-p.dz*r,p.z+p.dx*r)>Math.max(.055,base+.15);
    if ([-1,1].every(side=>[4,5,6,7].some(d=>grass(side*d)))) enclosed++;
  }
  return enclosed>=Math.max(4,stations.length*.45);
}

export function fitApproaches(edges,nodes,imagery,box) {
  for (const e of edges) {
    if (box && !overlaps(e.box,box,35)) continue;
    if (enclosedDrive(e,imagery)) {
      e.privateRun=true;
      e.half=Math.min(e.half,3.1);
    }
    if (e.freeway && !e.bridge && !e.link && e.oneway && imagery?.color && imagery.ndvi)
      e.verge=readVerge(e,imagery,box);
  }
  for (const n of nodes.values()) {
    // A circulating service street entering a through street. Exclude
    // parking stalls, private drives and junctions between public roads.
    const arms=n.edges.filter(({edge:e})=>e.cls!=='unknown' && e.service!=='driveway' && e.service!=='parking_aisle');
    const street=arms.filter(({edge:e})=>e.rank>=4);
    const access=arms.filter(({edge:e})=>e.cls==='service' && !e.service);
    if (street.length!==2 || !access.length || arms.length!==street.length+access.length ||
        arms.some(({edge:e})=>e.bridge || e.link || e.freeway || e.roundabout || e.level)) continue;
    const [a,b]=street.map(({edge:e,out})=>pointAt(e.points,out?0:e.length));
    if (Math.abs(a.dx*b.dx+a.dz*b.dz)<.86) continue;
    let radius=0;
    for (const {edge:e,out} of access) {
      const p=pointAt(e.points,out?0:e.length);
      if (Math.abs(a.dx*p.dz-a.dz*p.dx)<.65) continue;
      // A pavement reading along a service loop includes the pump
      // forecourt or parked cars. Only the circulating lanes meet the
      // street. Leave wider surveyed and multi-lane entrances alone.
      if (!e.width && !e.facts?.width && !(e.facts?.lanes>2) && e.half>(e.oneway?2.8:4.2)) {
        e.accessShape={middle:e.half};
        e.half=e.oneway?2.8:4.2;
      }
      radius=Math.max(radius,Math.min(e.half,Math.max(2,e.length*.24)));
    }
    if (radius) n.accessRadius=radius;
  }
  for (const e of edges) {
    if (e.accessShape) {
      for (const end of ['a','b']) if (e[end].accessRadius) e.accessShape[end]=e.half;
    }
    if (!e.privateRun) continue;
    e.accessShape={middle:e.half};
    for (const end of ['a','b']) {
      const others=e[end].edges.map(q=>q.edge).filter(o=>o!==e);
      if (!others.length) continue;
      if (others.every(o=>o.service==='driveway')) {
        // A return loop is sometimes split into a long measured arc
        // and a short closing chord too short for a width reading.
        const [a,b]=others;
        if (others.length===2 && a.osm && a.osm===b.osm && !a.width && !b.width &&
            !a.facts?.width && !b.facts?.width && (a.a===b.b && a.b===b.a || a.a===b.a && a.b===b.b)) {
          if (!a.measured && b.measured) a.half=b.half;
          if (!b.measured && a.measured) b.half=a.half;
        }
        e.accessShape[end]=Math.min(e.half,Math.max(...others.map(o=>o.half)));
      } else e.accessShape[end]=e.half+1.25;
    }
  }
}

// Smoothstep has zero slope at both ends. A narrow mouth can therefore
// expand into a wide forecourt without a step at the next mapped piece.
export function accessCorridor(edge) {
  const {middle,a=middle,b=middle}=edge.accessShape;
  const reach=Math.min(edge.length/2,16),left=[],right=[];
  for (const p of samples(edge.points,1)) {
    const d=Math.min(p.s,edge.length-p.s),u=Math.min(1,d/reach);
    const h=middle+((p.s<edge.length/2?a:b)-middle)*(1-u*u*(3-2*u));
    left.push([p.x+p.dz*h,p.z-p.dx*h]);
    right.push([p.x-p.dz*h,p.z+p.dx*h]);
  }
  return polygonRegion([{outer:[...left,...right.reverse()]}]);
}

// Mask only photo-inferred parking. Round the driveway into any joined
// service pavement, retaining a small return instead of a square cut.
export function reserveDrives(seen,edges,box) {
  if (!seen.length) return seen;
  const masks=[];
  for (const e of edges) {
    if (!e.privateRun || !overlaps(e.box,box,12)) continue;
    const neighbours=[];
    for (const n of [e.a,e.b]) for (const {edge:o,out} of n.edges) {
      if (o===e || o.bridge) continue;
      neighbours.push(corridor(slice(out?o.points:o.points.toReversed(),0,14),o.half));
    }
    const lane=accessCorridor(e);
    const keep=union(lane,...neighbours);
    const returns=neighbours.length?intersect(subtract(fillet(keep,3),keep),offset(union(...neighbours),3)):[];
    masks.push(subtract(corridor(e.points,e.half+5),...neighbours,returns));
  }
  return masks.length?subtract(seen,...masks):seen;
}

// Sample the outside of the carriageway only. A broad, fairly uniform
// vegetated strip in full light is consistent with mown grass. Deep
// shadow, canopy texture, development or missing coverage ends the strip.
function readVerge(e,imagery,box) {
  const rows=[],rgb=[];
  for (const p of samples(e.points,6)) {
    if (box && (p.x<box[0]-32 || p.x>box[2]+32 || p.z<box[1]-32 || p.z>box[3]+32)) continue;
    let width=0,misses=0;
    for (let d=3;d<=18;d+=1.5) {
      const levels=[];
      for (const along of [-2,0,2]) {
        const x=p.x-p.dz*(e.half+d)+p.dx*along,z=p.z+p.dx*(e.half+d)+p.dz*along;
        // Dry and mown grass often has a weak infrared response.
        if (!(imagery.ndvi(x,z)>.055)) continue;
        const c=imagery.color(x,z,rgb);
        if (c && c[1]>90) levels.push(c[1]);
      }
      if (levels.length<2 || Math.max(...levels)-Math.min(...levels)>44) {
        if (width ? ++misses>1 : d>=7.5) break;
      } else {width=d;misses=0;}
    }
    rows.push({...p,width});
  }
  return rows;
}

export function freewayVerge(edges,box) {
  const strips=[];
  for (const e of edges) {
    if (!e.verge?.length || !overlaps(e.box,box,34)) continue;
    const at=(p,d)=>[p.x-p.dz*(e.half+d),p.z+p.dx*(e.half+d)];
    for (let i=1;i<e.verge.length;i++) {
      const a=e.verge[i-1],b=e.verge[i];
      if (Math.min(a.width,b.width)<7.5 || b.s-a.s>10) continue;
      strips.push({outer:[at(a,0),at(a,a.width),at(b,b.width),at(b,0)]});
    }
  }
  return polygonRegion(strips);
}
