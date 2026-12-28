// The grounds somebody is paid to keep: those of a school, a college, a hospital, a church, a cemetery, and a park in as far as it is laid out.
// There the mower goes under the trees and up to the walls. Such places have wild corners too, and a big park its woods: what counts is
// ground a few steps from a paved walk or a building.
import {insidePolygon,overlaps} from '../../data/geography.js';
import {createGrid,distanceTo,fillPolygon,fillRegion} from './raster.js';
import {corridor} from './clip.js';

const PLACES=/^(education|medical|cemetery|religious)$/,GREENS=/^(park|garden|village_green|grass|recreation_ground|cemetery|flowerbed)$/;
export const TENDED=20,QUAD=42;   // metres from a walk or a wall; on a campus or round a hospital, but for a mapped wood
const TRAIL=/gravel|dirt|unpaved|ground|earth|wood|grass|mud|sand/;

/** Outlines of the grounds that are kept, as the map has them. */
export const keptGrounds=v=>[...(v.zones ?? []).filter(p=>PLACES.test(p.subtype)),...(v.land ?? []).filter(p=>GREENS.test(p.kind))];
/** A walk laid out for people on foot, rather than a trail. */
export const laidWalk=p=>!TRAIL.test(p.surface ?? '') && (/^(footway|pedestrian|steps)$/.test(p.cls) || Boolean(p.sidewalk));

/** Uint8 per cell of `grid`: 1 on tended ground; null where there is none. Decided from what lies within QUAD metres. */
export function tendedAt(tile,grid) {
  const {vectors:v}=tile,{bounds,step}=grid,list=keptGrounds(v).filter(p=>p.outer && p.box && overlaps(p.box,bounds));
  if (step>4 || !list.length) return null;
  const out=createGrid(bounds,step,Uint8Array),near=createGrid(bounds,step,Uint8Array),far=createGrid(bounds,step,Uint8Array);
  for (const p of list) fillPolygon(out,[p.outer,...(p.holes ?? [])],1);
  for (const p of list) if (/^(education|medical)$/.test(p.subtype)) fillPolygon(out,[p.outer,...(p.holes ?? [])],2);
  for (const p of v.woods ?? []) if (p.outer && p.box && overlaps(p.box,bounds)) fillPolygon(far,[p.outer],1);
  let any=false;
  for (const p of v.paths ?? []) if (laidWalk(p) && p.points.length>1 && overlaps(p.box,bounds)) {fillRegion(near,corridor(p.points,Math.max(1,step)),1);any=true;}
  for (const b of v.nearBuildings ?? []) if (b.outer && !(b.area<30) && overlaps(b.box,bounds)) {fillPolygon(near,[b.outer],1);any=true;}
  if (!any) return null;
  const off=distanceTo(near,1).data;
  for (let i=0;i<out.data.length;i++) out.data[i]=out.data[i] && off[i]<=(out.data[i]>1 && !far.data[i]?QUAD:TENDED)?1:0;
  return out.data;
}
/** The ground a point belongs to: {kind:'college'|'school'|'medical'|'park',id}, or null. */
export function groundsOf(vectors) {
  const list=[...(vectors.zones ?? []).filter(p=>/^(education|medical)$/.test(p.subtype)).map(p=>({p,kind:p.subtype==='medical'?'medical':/^(university|college)$/.test(p.kind)?'college':'school'})),
    ...(vectors.land ?? []).filter(p=>p.kind==='park').map(p=>({p,kind:'park'}))];
  return (x,z)=>{
    for (const {p,kind} of list) if (x>=p.box[0] && x<=p.box[2] && z>=p.box[1] && z<=p.box[3] && insidePolygon(x,z,p)) return {kind,id:String(p.id)};
    return null;
  };
}
