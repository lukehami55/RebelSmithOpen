// Lots, each whole. A mapped lot is every piece of its outline the map tiles cut it into, joined by id: the same shape in
// every tile that touches it. Paving the map does not outline is grouped into pieces of its own, and a piece that runs on
// from a mapped lot is laid on that lot's grid.
import {extent,insidePolygon,overlaps} from '../../../data/geography.js';
import {evidenceOf} from '../../../world/feature-evidence.js';
import {fixedOf} from '../../../core/fixed.js';
import * as clip from '../clip.js';

const LEAST=220;

const areaOf=ring=>{let a=0;for (let i=0,j=ring.length-1;i<ring.length;j=i++) a+=(ring[j][0]+ring[i][0])*(ring[j][1]-ring[i][1]);return Math.abs(a)/2;};
const polygonsOf=region=>clip.toPolygons(region).map(p=>{const outer=clip.fromRing(p.outer);return {outer,holes:p.holes.map(clip.fromRing),box:extent(outer)};});
const boxOf=polys=>{
  const box=[Infinity,Infinity,-Infinity,-Infinity];
  for (const p of polys) for (let k=0;k<4;k++) box[k]=k<2?Math.min(box[k],p.box[k]):Math.max(box[k],p.box[k]);
  return box;
};
const areaOfPolys=polys=>polys.reduce((s,p)=>s+areaOf(p.outer)-p.holes.reduce((h,r)=>h+areaOf(r),0),0);

/** Mapped lots that reach the window, whole: [{key,id,mapped:true,polys:[{outer,holes,box}],box,area,whole}]. */
export function mappedLots(tile) {
  const v=tile.vectors,evidence=evidenceOf(tile),byId=new Map();
  const seen=new Set();
  for (const f of [...(v.parkingFar ?? []),...(v.parking ?? [])]) {
    if (seen.has(f)) continue;
    seen.add(f);
    const id=f.id ?? `@${f.box.map(Math.round).join(',')}`;
    if (!byId.has(id)) byId.set(id,[]);
    byId.get(id).push(f);
  }
  const out=[];
  for (const [id,pieces] of byId) {
    // The whole shape where the map tiles cut it; else every piece read, which for an uncut lot is all of it.
    const shape=evidence.shape(pieces[0]);
    const parts=shape.parts.length>1 || shape.box!==pieces[0].box?shape.parts:pieces;
    const polys=polygonsOf(clip.polygonRegion(parts.map(p=>({outer:p.outer,holes:p.holes ?? []})))).filter(p=>areaOf(p.outer)>12);
    if (!polys.length) continue;
    const box=boxOf(polys);
    if (!overlaps(box,tile.padded)) continue;
    out.push({key:`m:${id}`,id,mapped:true,polys,box,area:areaOfPolys(polys),whole:shape.whole!==false,
      surface:pieces.find(p=>p.surface)?.surface,name:pieces[0].name ?? '',capacity:pieces.find(p=>p.capacity)?.capacity ?? 0,
      accessible:pieces.find(p=>p.accessible!=null)?.accessible,lit:pieces.find(p=>p.lit)?.lit});
  }
  // The more particular first: a small lot drawn inside a larger one is its own.
  return out.sort((a,b)=>a.area-b.area || (a.key<b.key?-1:1));
}

/**
 * The mapped lots about a box: {key, inLot(x,z)}. A reading that a worker keeps for the next tile is made against these and filed under
 * their key: each tile's own list (mappedLots) ends with its window, and what was read first against one of them stood for all.
 */
export const lotsAbout=({parkingFar,parking=[]},[w,n,e,s],reach)=>{
  const box=[w-reach,n-reach,e+reach,s+reach],list=(parkingFar ?? parking).filter(p=>p.outer && overlaps(p.box,box));
  return {key:list.map(p=>`${p.id ?? ''}@${p.box.map(Math.round)}`).sort().join(';'),inLot:(x,z)=>list.some(p=>x>=p.box[0] && x<=p.box[2] && z>=p.box[1] && z<=p.box[3] && insidePolygon(x,z,p))};
};

/**
 * Paving the map does not call a lot: pieces of `region` (clip region of all lot paving) outside the mapped lots.
 * A piece that touches a mapped lot is that lot's (lot.more); the rest are lots of their own, keyed by where they lie on the Earth.
 */
export function seenLots(tile,region,mapped,skip=[]) {
  if (!region?.length) return [];
  const taken=mapped.length?clip.offset(clip.polygonRegion(mapped.flatMap(l=>l.polys)),.5,{round:false}):[];
  // Drives through unmapped paving part it into lots: each side of a drive is a lot of its own.
  const drives=[];
  for (const r of tile.vectors.roads ?? []) if (r.cls==='service' && r.service!=='parking_aisle' && !r.bridge && !r.tunnel && overlaps(r.box,tile.padded,8)) drives.push(clip.corridor(r.points,2.6));
  const rest=clip.dropSmall(clip.subtract(region,taken,...skip,...drives),LEAST*.3),out=[];
  for (const p of polygonsOf(rest)) {
    const area=areaOf(p.outer)-p.holes.reduce((h,r)=>h+areaOf(r),0);
    // A thin strip along a mapped lot is that lot drawn a little short: laid on its grid.
    const host=mapped.find(l=>overlaps(l.box,p.box,1.5) && touches(l,p));
    if (host && (area*2/perimeter(p.outer)<3.2 || area<LEAST)) {(host.more ??=[]).push(p);continue;}
    if (area<LEAST) continue;
    const [cx,cz]=fixedOf((p.box[0]+p.box[2])/2,(p.box[1]+p.box[3])/2,tile.origin);
    let key=`u:${Math.round(cx/4)},${Math.round(cz/4)}`;
    while (out.some(l=>l.key===key)) key+="'";
    out.push({key,mapped:false,polys:[p],box:p.box,area,whole:seenWhole(p.box,tile)});
  }
  return out;
}
/**
 * May an unmapped piece be planned from the photograph? Only where it lies inside this tile's own ground: no other tile
 * owns any of its stalls, so no other reading of its outline can disagree. Pieces that cross a tile's edge are laid along
 * the straight runs of their mapped drives (lots/grid.js driveRuns), the same in every tile.
 */
export function seenWhole([w,n,e,s],tile,margin=10) {
  const [bw,bn,be,bs]=tile.bounds;
  return w>bw+margin && n>bn+margin && e<be-margin && s<bs-margin;
}
const perimeter=ring=>ring.reduce((s,[x,z],i)=>{const [a,b]=ring[(i+1)%ring.length];return s+Math.hypot(a-x,b-z);},0);
function touches(lot,p) {
  for (const q of lot.polys) for (const ring of [q.outer]) for (const [x,z] of p.outer) {
    if (x<q.box[0]-1.5 || x>q.box[2]+1.5 || z<q.box[1]-1.5 || z>q.box[3]+1.5) continue;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [ax,az]=ring[j],[bx,bz]=ring[i],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz || 1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l));
      if (Math.hypot(ax+dx*t-x,az+dz*t-z)<1.5) return true;
    }
  }
  return false;
}
export {areaOf,polygonsOf};
