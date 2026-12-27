// What a farmer leaves unplanted: the yards of homes and farmsteads, and the strip along a road that the county mows. Crop labels
// (16 m cells) and field outlines (older than the houses on them) know neither, so rows ran over lawns and verges.
import {project} from '../../core/line.js';
import {rectFrame} from '../recreation/geometry.js';
import {areaOf,corridor,fillet,fromRing,offset,open,polygonRegion,subtract,toPolygons,union} from '../ground/clip.js';
import {area,touches} from './layout.js';

/** Metres from a road's centre line to the edge of the field: half the usual 20 m right of way, more for highways. */
export const VERGE={motorway:20,trunk:15,primary:13,secondary:11,tertiary:10,unclassified:9.5,residential:9.5,living_street:8};
const FARM=/barn|farm|stable|sty|cowshed|greenhouse|silo|shed|garage|carport|industrial|warehouse|roof|service|hangar|storage/;
/** How far a yard reaches beyond the walls, metres. In orchards and vineyards the rows stand closer to the house. */
const YARD=26,GROVE=13,STEADING=11,HUT=4;
/** From here the lots of a street are one ground: what lies between their yards is garden, not a strip of field. */
const CLUSTER=6;

const sizeOf=b=>b.area || areaOf(polygonRegion([{outer:b.outer}]));
export const isHome=b=>{const a=sizeOf(b);return a>=55 && a<=700 && !FARM.test(b.kind ?? '') && !b.part;};

/** The ground one home keeps, square to the road before it: to the road in front, and to a back line that neighbours share. */
function yardOf(b,roads,reach) {
  const x=(b.box[0]+b.box[2])/2,z=(b.box[1]+b.box[3])/2;
  let road=null;
  for (const r of roads) {
    if (!touches(r.box,[x,z,x,z],36)) continue;
    const q=project(r.points,x,z);
    if (q && q.distance>4 && q.distance<36 && (!road || q.distance<road.distance)) road=q;
  }
  let ux,uz,ox=x,oz=z;
  if (road) {ox=road.x;oz=road.z;const d=road.distance;uz=(x-ox)/d;ux=-(z-oz)/d;} // u along the road, v away from it
  else {const f=rectFrame(b.outer);ux=f.ux;uz=f.uz;}
  const vx=uz,vz=-ux;
  let a=Infinity,c=-Infinity,p=Infinity,q=-Infinity;
  for (const [i,j] of b.outer) {
    const u=(i-ox)*ux+(j-oz)*uz,v=(i-ox)*vx+(j-oz)*vz;
    a=Math.min(a,u);c=Math.max(c,u);p=Math.min(p,v);q=Math.max(q,v);
  }
  a-=reach;c+=reach;
  if (road) {p=0;q=Math.ceil((q+reach)/6)*6;} else {p-=reach;q+=reach;}
  return [[a,p],[c,p],[c,q],[a,q]].map(([u,v])=>[ox+ux*u+vx*v,oz+uz*u+vz*v]);
}

/** {open,grove}: regions no crop grows on near `boxes`; grove where the crop is trees or vines. Null where nothing is near. */
export function setBack(tile,boxes) {
  const v=tile.vectors,near=(box,m)=>boxes.some(b=>touches(box,b,m));
  const roads=(v.roads ?? []).filter(r=>VERGE[r.cls] && !r.bridge && !r.tunnel && r.points?.length>1 && near(r.box ?? tile.bounds,30))
    .map(r=>r.box?r:{...r,box:tile.bounds});
  const built=(v.nearBuildings ?? v.buildings ?? []).filter(b=>b.outer?.length>2 && b.box && near(b.box,45));
  if (!roads.length && !built.length) return null;
  const verge=roads.flatMap(r=>corridor(r.points,VERGE[r.cls]*(r.link?.8:1))),huts=[],homes=[];
  for (const b of built) (isHome(b)?homes:huts).push(b);
  const steadings=huts.flatMap(b=>offset(polygonRegion([{outer:b.outer}]),sizeOf(b)<55?HUT:STEADING,{round:false}));
  const yards=(list,reach)=>union(...list.map(b=>polygonRegion([{outer:yardOf(b,roads,reach)}])));
  // Counted over all that is known around, so that a home by a tile's edge has the same neighbours from both sides.
  const middle=b=>[(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2],at=(v.built ?? homes).map(middle);
  const street=homes.filter(b=>{const [x,z]=middle(b);return at.filter(([a,c])=>Math.hypot(x-a,z-c)<90).length>CLUSTER;});
  const lots=reach=>homes.length?fillet(union(yards(homes,reach),street.length?fillet(yards(street,reach),24):[]),9):[];
  return {open:union(verge,steadings,lots(YARD)),grove:union(verge,steadings,lots(GROVE))};
}

/** The parts of a field left when what is set back is taken out of it, slivers dropped. [] where nothing is left. */
export function plantable(shape,cut) {
  const whole=polygonRegion([shape]),kept=subtract(whole,cut);
  if (areaOf(whole)-areaOf(kept)<1) return [shape];
  return toPolygons(open(kept,5)).map(p=>area(fromRing(p.outer),p.holes.map(fromRing)))
    .filter(p=>areaOf(polygonRegion([p]))>=700).map(p=>({...shape,...p}));
}
