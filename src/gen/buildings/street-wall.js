// The street wall: how far a stretch of street is lined with buildings that stand on one line at the walk, on this side and over the way, and how
// much of that lining trades. Walls on one line with shops in them are a shopping street whatever the zone, a gap in the drawn outlines, a car
// park next door or the shade of the trees says of a single building. Pure: records with their faces in, shares and kinds out.
import {recipeById} from '../brands/catalogue.js';
import {premisesTrade} from './premises.js';
import {floorHeight,floorsIn} from './floors.js';

const HALF=60,CELL=50;
/** Outlines this near are drawn of walls that touch, m. */
const TOUCH=1.5;
const CONVERTS=/^(house|rowhouse|townhouse|tripledecker|apartment|civic|pad|retail|strip|office|warehouse|midrise)$/;
/** What the map calls by a use that has its own building is left at that. */
const OWN_USE=/^(house|detached|bungalow|cabin|villa|farm|static_caravan|church|cathedral|chapel|mosque|synagogue|temple|religious|school|university|college|kindergarten|education|hospital|government|public|civic|post_office|courthouse|townhall|fire_station|museum|library|stadium|grandstand|parking|garage|garages|carport|shed|shelter|pavilion|kiosk|hut|roof|canopy|hangar|barn|silo|storage_tank|dormitory|transportation|train_station|bus_station|station|terminal|industrial|warehouse|factory)$/;
const HOMES=/^(semidetached_house|semi|terrace|duplex|residential)$/;
const HOUSES=/^(house|rowhouse|townhouse|tripledecker|apartment|midrise)$/;
const HALL=/\b(theat(?:er|re)|cinema|playhouse)\b/i;
/** A theatre or cinema by its own name, and large, long and high enough to have a hall in it. A height nobody knows is not enough. */
export const isHall=(name,area,long,height)=>HALL.test(name ?? '') && area>=330 && area<=2600 && long>=26 && height>=6.6 && height<=30;
/** Shops for certain, or a counter in something that is no home. */
const trades=r=>r.kind==='mainstreet' || !/^(church|school)$/.test(r.kind) && r.face.trade>=(r.kind==='house'?.75:.45);

function covered(spans) {
  let sum=0,end=-HALF;
  for (const [a,b] of spans.sort((p,q)=>p[0]-q[0])) if (b>end) {sum+=b-Math.max(a,end);end=b;}
  return sum/(2*HALF);
}
/**
 * Gives every side that looks on a street `lined`: {same, all, own}, shares of the 120 m about it taken up by walls of trading buildings:
 * by others on its own line, by those and the ones across the street, and by the building itself.
 */
export function readStreetWall(records) {
  const grid=new Map(),list=[];
  for (const r of records) {
    if (r.b.part || !r.face || r.f.area<36) continue;
    for (const s of r.face.sides) {
      s.lined=null;
      if (!s.street || s.street.d>30 || s.len<3 || s.party>s.len*.8) continue;
      const q={r,s,on:trades(r)},k=Math.floor(s.x/CELL)*4099+Math.floor(s.z/CELL);
      list.push(q);
      if (q.on) if (grid.has(k)) grid.get(k).push(q);else grid.set(k,[q]);
    }
  }
  for (const {r,s,on} of list) {
    const d=s.street.d,cx=Math.floor(s.x/CELL),cz=Math.floor(s.z/CELL),same=[],over=[];
    for (let a=-2;a<3;a++) for (let b=-2;b<3;b++) for (const q of grid.get((cx+a)*4099+cz+b) ?? []) {
      if (q.r===r) continue;
      const dot=q.s.nx*s.nx+q.s.nz*s.nz;
      if (Math.abs(dot)<.95) continue;
      const dx=q.s.x-s.x,dz=q.s.z-s.z,u=dz*s.nx-dx*s.nz,o=dx*s.nx+dz*s.nz,half=q.s.width/2,lo=Math.max(-HALF,u-half),hi=Math.min(HALF,u+half),slack=Math.abs(u)*.04;
      if (hi<=lo) continue;
      if (dot>0?Math.abs(o)<3+slack:Math.abs(o-2*d)<7+slack && Math.abs(q.s.street.d-d)<8) (dot>0?same:over).push([lo,hi]);
    }
    const own=on?Math.min(1,s.width/(2*HALF)):0,mine=covered(same);
    s.lined={same:mine,all:mine+covered(over),own};
  }
}
const atWalk=s=>Boolean(s?.lined && s.street.weight>.5 && s.street.d<24 && !s.lot && s.party<s.len*.6);
/** A side in the wall of a shopping street. */
export const shopSide=s=>atWalk(s) && s.lined.same>=.25 && s.lined.all>=.45 && s.lined.all+s.lined.own>=.6;
/** Less of a wall will do for a block that surely trades and has something close beside it. */
const looseSide=s=>atWalk(s) && s.lined.same>=.12 && s.lined.all+s.lined.own>=.5;

/** A front of a shop's breadth at the walk of a main road. */
const mainFront=s=>s?.street.weight>1 && s.street.d<=16 && s.width>=10 && !s.lot && s.green<.4 && s.party<s.len*.5+1;

/**
 * A counter, a zone and a flat roof make no shopping street. A building taken for one of a row of shops that stands by itself, with hardly another
 * shop about and little of its street lined by trading buildings, is a business on a lot of its own when it is low, or stands back from the street,
 * or has a pitched roof. One of the old blocks of two storeys and more that stands at the walk stays, alone or not, and so does a front of a shop's
 * breadth at the walk of a main road, however low. `was`: the kinds before the rows were settled.
 */
export function leaveRows(records,was) {
  readStreetWall(records);
  const rows=records.filter(r=>r.kind==='mainstreet' && !r.b.part),about=({f},most)=>{let n=-1;for (const q of rows) if (Math.hypot(q.f.x-f.x,q.f.z-f.z)<70 && ++n>most) return false;return true;};
  const out=rows.filter(r=>{
    const {f,face:F}=r;
    if (!F || F.run>1 || !(f.near.gap>3) || f.levels>=2) return false;
    let best=null;
    for (const s of F.sides) if (s.lined && (!best || s.lined.all>best.lined.all)) best=s;
    return !(best?.lined.all>=.35) && !mainFront(best) && about(r,2) && (f.height>0 && f.height<8 || !best || best.street.d>17 || f.seen?.good && !f.seen.flat);
  });
  for (const r of out) {
    const k=was.get(r) ?? 'mainstreet',pitched=r.f.seen?.good && !r.f.seen.flat;
    r.kind=/^(mainstreet|garage|barn)$/.test(k) || k==='house' && !pitched || k==='warehouse' && r.face.trade>=.75?r.f.area<620?'pad':'retail':k;
    r.front=null;r.left=true;
  }
}
const PUBLIC=/fire|police|post_office|library|school|college|church|worship|government|community|court|museum|theat|cinema|hall|health|medical|clinic|hospital/;
/** What left the rows with a business in it is a shop on a lot of its own, not a public building or an office without a shop window. */
export function reopen(r) {
  const t=r.biz?.tenants ?? [];
  if (!r.left || !/^(civic|office)$/.test(r.kind) || r.publicUse || r.campus || r.parts || OWN_USE.test(r.f.kind) || !t.length || t.some(q=>PUBLIC.test(q.place?.category ?? '') || !(q.place?.confidence>=.75))) return;
  r.kind=r.f.area<620?'pad':'retail';
}

/** Share of a side's width where the outline stands up to it: an L about a yard has a wall there on one wing only. */
export function flush(r,s) {
  const ring=r.reg.ring,at=p=>s.x*s.nx+s.z*s.nz-p[0]*s.nx-p[1]*s.nz;
  let sum=0;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length];
    if (at(a)<1.6 && at(b)<1.6) sum+=Math.abs((b[1]-a[1])*s.nx-(b[0]-a[0])*s.nz);
  }
  return sum/Math.max(1,s.width);
}
const CARE=/(^|_)(clinic|dentist|doctor|dental|medical_center|urgent_care|post_office)(_|$)/;
/**
 * Whether a building that stands by itself is filled by the one business in it, of a trade that has a building of its own (a bank, a clinic, a post
 * office, a chain's eating house): no row of shop fronts then. Close beside a neighbour or wall to wall it is a front of the street like any other.
 */
export function ownHouse(r) {
  const t=r.biz?.tenants?.length===1?r.biz.tenants[0]:null,q=t?.place;
  if (!q || !(r.f.near.gap>3) || r.face?.run>1) return false;
  const chain=t.brand?recipeById(t.brand):null;
  return Boolean(premisesTrade(q) || q.confidence>=.75 && (CARE.test(q.category ?? '') || chain?.match && chain.food));
}
/** The bank, clinic or post office that is the only business known in a building of a row, or null: it has the whole front, with one door. */
export function soleCounter(p) {
  const T=p.biz?.tenants ?? [],q=T.length===1 && T[0].place;
  return q && p.b.area<=1200 && (premisesTrade(q)?.type==='bank' || q.confidence>=.75 && CARE.test(q.category ?? ''))?T[0]:null;
}
/** Whether that one is a bank: its street floor is a wall with openings, not glass from pier to pier. */
export const soleBank=p=>{const t=soleCounter(p);return Boolean(t) && premisesTrade(t.place)?.type==='bank';};
/** The side on which a building that was taken for something else belongs to the shops of its street, or -1. */
export function wallFront(r) {
  const {f,face:F}=r;
  if (!F || !CONVERTS.test(r.kind) || r.b.part || r.campus || r.worship || r.wharf || r.storage || r.salesOffice || r.biz?.fuel || OWN_USE.test(f.kind)) return -1;
  if (f.area<60 || f.area>(r.kind==='strip'?2600:4200) || f.parts && f.area>1500 || f.year>1975) return -1;
  if ((f.levels || Math.round((f.height || 0)/3.7))>5) return -1;
  // A theatre belongs to its street as a shop does, whatever roof its hall has.
  const brand=r.biz?.anchor?.brand?recipeById(r.biz.anchor.brand):null,hall=isHall(r.b.name,f.area,f.len,f.height),sure=F.trade>=.75 || hall;
  // A lane to a window, or bays, need room beside the building.
  if (brand && (brand.fuel || (brand.drive || brand.bays) && f.near.gap>3)) return -1;
  // A chain looks like itself, in a row as on its own lot; and what touches no neighbour is left what it was taken for alone: of the buildings judged
  // by eye nearly every one wrongly made a shop of the row stood free. A theatre
  // is known by its name and its size, and often has a lane beside it.
  if (brand?.match || ownHouse(r) || !(hall || F.run>1 || f.near.gap<=TOUCH)) return -1;
  // A large or high block that shares no wall is no shop of the row because one stands close by: something must be sold there for certain.
  if (!sure && F.run<2 && (f.area>900 || (f.levels || floorsIn(f.height || 0,floorHeight('mainstreet')))>2)) return -1;
  // A home among shops stays a home: under a pitched roof, in a zone of homes, or by itself with nothing known to be sold there.
  if (!sure && (f.zone.residential || HOMES.test(f.kind) || f.seen?.good && !f.seen.flat || F.trade<.3 && f.near.gap>4)) return -1;
  // Among homes the wall alone says little: a terrace stands at the walk as shops do, wall to wall. There must be a counter in it, or it is one flat
  // block of a shop's size that is part of no terrace; and in either case paving up to the front.
  const home=HOUSES.test(r.kind);
  // One that touches nothing is a shop of the wall only under a roof the survey saw flat and without a car park of its own: under a gable, or with cars
  // about it, as many were homes and roadside businesses as shops.
  if (f.near.gap>.5 && F.run<2 && !(f.seen?.good && f.seen.flat && !(f.lot.parking>.3))) return -1;
  if (home && !sure && !(/^(house|townhouse|apartment)$/.test(r.kind) && F.run<3 && f.area>=130 && f.seen?.good && f.seen.flat)) return -1;
  const block=sure && f.near.gap<=4 && (f.seen?.good?f.seen.flat:f.area>320);
  // Something must say that no yard lies before it: a flat roof the survey saw, a wall against the next building, or paving up to the front.
  const shut=f.seen?.good && f.seen.flat || f.near.gap<=.5;
  let best=-1,most=0;
  F.sides.forEach((s,i)=>{
    if (!(shopSide(s) || block && looseSide(s)) || s.width<3.6 || (home || !shut) && s.green>=.4 || flush(r,s)<.6) return;
    const v=s.lined.all+.3*s.street.weight;
    if (v>most) {most=v;best=i;}
  });
  return best;
}
/** Gives every building in the street wall of a shopping street to its shops. What is found counts when its neighbours are asked, once. */
export function joinWall(records) {
  for (let k=0;k<2;k++) {
    readStreetWall(records);
    for (const [r,i] of records.map(r=>[r,wallFront(r)]).filter(q=>q[1]>=0)) {
      r.kind='mainstreet';r.front=i;r.zero=true;
      if (!r.f.parts) r.parts=null;
    }
  }
}
