import {contains,extent,insidePolygon,overlaps,surfaceHeight} from './geography.js';
import {clipRing,segmentLimits,triangles} from './polygon-geometry.js';
import {spatialBins} from './spatial-bins.js';
import {waterLevel} from './water-levels.js';

const typeOrder={ocean:0,sea:0,lake:1,reservoir:1,lagoon:1,pond:2,basin:2,swimming_pool:2,river:3,canal:3,stream:5};
const precision=1e-7;
const between=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const cross=(ax,az,bx,bz)=>ax*bz-az*bx;
const equal=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<precision;
const edgeBox=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];

function compareBodies({p:a},{p:b}) {
  const rank=p=>typeOrder[p.kind] ?? typeOrder[p.subtype] ?? 4;
  return rank(a)-rank(b) || Number(b.source==='Overture')-Number(a.source==='Overture') ||
    String(a.id ?? '').localeCompare(String(b.id ?? '')) ||
    (a.box[0]-b.box[0] || a.box[1]-b.box[1] || a.box[2]-b.box[2] || a.box[3]-b.box[3]);
}

// Prefer the named kind of water body over overlapping detail such as a
// coastal stream. The ordered coverage also sets dock and seawall heights.
export function plannedWater(features,terrain,plan,ground=(x,z)=>surfaceHeight(terrain,x,z)) {
  return features.map(p=>({p,level:plan ? plan.get(p)?.level : waterLevel(p,terrain,ground)}))
    .filter(({level})=>Number.isFinite(level)).sort(compareBodies);
}

export const coveringWater=(bodies,x,z)=>
  bodies.find(({p})=>contains(p.box,x,z) && insidePolygon(x,z,p));

function area2(ring) {
  if (ring.length<3) return 0;
  const [x,z]=ring[0];
  let sum=0;
  for (let i=1;i<ring.length-1;i++) {
    const [a,b]=ring[i], [c,d]=ring[i+1];
    sum+=cross(a-x,b-z,c-x,d-z);
  }
  return sum;
}

function cleanRing(ring) {
  const clean=ring.filter((point,i)=>!equal(point,ring[(i+ring.length-1)%ring.length]));
  if (clean.length<3) return [];
  const area=area2(clean);
  if (Math.abs(area)<precision) return [];
  return area<0 ? clean.reverse() : clean;
}

function distances(a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  return point=>{
    const distance=cross(dx,dz,point[0]-a[0],point[1]-a[1])/length;
    return Math.abs(distance)<precision ? 0 : distance;
  };
}

function axes(ring) {
  return ring.map((point,i)=>distances(point,ring[(i+1)%ring.length]));
}

// All source rings have been triangulated, then clipped to the tile.
// Splitting convex pieces by mask edges preserves holes and the source union.
function subtractConvex(ring,mask) {
  if (mask.axes.some(distance=>ring.every(p=>distance(p)<=0)) ||
      axes(ring).some(distance=>mask.ring.every(p=>distance(p)<=0))) return [ring];
  const keep=[];
  for (const distance of mask.axes) {
    const wet=[],dry=[];
    let a=ring.at(-1),da=distance(a);
    for (const b of ring) {
      const db=distance(b);
      if (da*db<0) {
        const split=between(a,b,da/(da-db));
        wet.push(split);dry.push(split);
      }
      if (db>=0) wet.push(b);
      if (db<=0) dry.push(b);
      a=b;da=db;
    }
    const outside=cleanRing(dry);
    if (outside.length) keep.push(outside);
    ring=cleanRing(wet);
    if (!ring.length) break;
  }
  return keep;
}

export function waterSurfaceParts(bodies,bounds) {
  const occupied=spatialBins(bounds);
  const surfaces=[];
  for (const {p,level} of bodies) {
    const rings=[];
    const mayOverlap=surfaces.some(surface=>overlaps(p.box,surface.box));
    for (const tri of triangles(p)) {
      if (!overlaps(extent(tri),bounds)) continue;
      const ring=cleanRing(clipRing(tri,bounds));
      if (!ring.length) continue;
      const box=extent(ring);
      let pieces=[ring];
      for (const mask of mayOverlap ? occupied.over(box) : []) {
        if (!overlaps(box,mask.box)) continue;
        pieces=pieces.flatMap(piece=>subtractConvex(piece,mask));
        if (!pieces.length) break;
      }
      rings.push(...pieces);
    }
    if (!rings.length) continue;
    const box=[Infinity,Infinity,-Infinity,-Infinity];
    for (const ring of rings) {
      const bounds=extent(ring);
      occupied.add({box:bounds,ring,axes:axes(ring)},bounds);
      box[0]=Math.min(box[0],bounds[0]);
      box[1]=Math.min(box[1],bounds[1]);
      box[2]=Math.max(box[2],bounds[2]);
      box[3]=Math.max(box[3],bounds[3]);
    }
    surfaces.push({rings,box,level});
  }
  return surfaces;
}

// Return fractions on a segment where it crosses or coincides with another.
// Coincident endpoints matter when one observation has a denser vertex grid.
export function segmentIntersections(a,b,c,d) {
  const x=b[0]-a[0],z=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1];
  const cx=c[0]-a[0],cz=c[1]-a[1],length=Math.hypot(x,z);
  if (length<precision) return [];
  const determinant=cross(x,z,u,v);
  if (Math.abs(determinant)<precision*length) {
    if (Math.abs(cross(x,z,cx,cz))>precision*length) return [];
    return [(cx*x+cz*z)/(length*length),((d[0]-a[0])*x+(d[1]-a[1])*z)/(length*length)]
      .filter(f=>f>0 && f<1);
  }
  const across=cross(cx,cz,x,z)/determinant;
  if (across<0 || across>1) return [];
  const fraction=cross(cx,cz,u,v)/determinant;
  return fraction>=0 && fraction<1 ? [fraction] : [];
}

export function mappedShoreEdges(bodies,bounds) {
  const edges=[];
  const segments=spatialBins(bounds), coverage=spatialBins(bounds);
  for (const body of bodies) {
    const {p}=body;
    coverage.add(body,p.box);
    for (const [index,ring] of [p.outer,...p.holes].entries()) {
      const side=Math.sign(area2(ring))*(index===0?1:-1);
      for (let i=0;i<ring.length;i++) {
        const start=ring[i],end=ring[(i+1)%ring.length];
        if (!side || !overlaps(edgeBox(start,end),bounds,.01)) continue;
        const clip=segmentLimits(start,end,bounds);
        if (!clip) continue;
        const [a,b]=clip.map(t=>between(start,end,t));
        if (equal(a,b)) continue;
        const box=edgeBox(a,b);
        const edge={a,b,box,body,side};
        edges.push(edge);
        segments.add(edge,box,.01);
      }
    }
  }
  const shore=[];
  for (const edge of edges) {
    const {a,b,box,body,side}=edge;
    const cuts=[0,1];
    for (const other of segments.over(box)) {
      if (other.body===body || !overlaps(box,other.box,.01)) continue;
      cuts.push(...segmentIntersections(a,b,other.a,other.b));
    }
    cuts.sort((a,b)=>a-b);
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const nx=(b[1]-a[1])*side/length,nz=(a[0]-b[0])*side/length;
    for (let i=1;i<cuts.length;i++) {
      const interval=(cuts[i]-cuts[i-1])*length;
      if (interval<.001) continue;
      const [x,z]=between(a,b,(cuts[i]+cuts[i-1])*.5);
      const probe=Math.min(.01,interval*.2),dx=nx*probe,dz=nz*probe;
      if (coveringWater(coverage.at(x+dx,z+dz),x+dx,z+dz) ||
          coveringWater(coverage.at(x-dx,z-dz),x-dx,z-dz)!==body) continue;
      const start=between(a,b,cuts[i-1]),end=between(a,b,cuts[i]);
      shore.push({start,end,nx,nz,level:body.level,box:edgeBox(start,end)});
    }
  }
  return shore;
}
