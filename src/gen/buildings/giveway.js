// Outlines and streets that claim the same ground, settled before anything is planned: a passage through a block opens
// its ground floor, and an outline traced over a street gives way at the curb.
import {area,cleanRing,edgeDistance,inside,nearestOnLine} from './poly.js';
import {corridor,fromRing,intersect,areaOf,open,polygonRegion,subtract,toPolygons,union} from '../ground/clip.js';
import {extent,overlaps} from '../../data/geography.js';

// Least half width of the pavement of a street, curb included.
const HALF={motorway:5.4,trunk:4.8,primary:4.8,secondary:4.6,tertiary:4.2,unclassified:3.3,residential:3.4,living_street:2.9};
const PASSAGE_HALF=2.9,SPREAD={motorway:8,trunk:7.6,primary:8,secondary:7.6,tertiary:6.6,unclassified:4.4,residential:4.7,living_street:3.7};
const polygons=region=>toPolygons(region).map(p=>{const outer=fromRing(p.outer);return {outer,holes:p.holes.map(fromRing),box:extent(outer),area:Math.abs(area(outer))};});
function through(b,points) {
  let n=0;
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],l=Math.hypot(bx-ax,bz-az),k=Math.max(1,Math.ceil(l));
    for (let j=0;j<k;j++) n+=Number(inside(ax+(bx-ax)*(j+.5)/k,az+(bz-az)*(j+.5)/k,b.outer))*l/k;
  }
  return n;
}

/** A shelter drawn in the roadway stands at its side. */
function stepAside(b,roads) {
  const cx=(b.box[0]+b.box[2])/2,cz=(b.box[1]+b.box[3])/2;
  let best=null;
  for (const r of roads) {const h=nearestOnLine(cx,cz,r.points),reach=SPREAD[r.cls] ?? 4;if (h && h.d<reach+3 && (!best || h.d-reach<best.h.d-best.reach)) best={h,reach};}
  if (!best) return;
  const {h,reach}=best,nx=-h.tz,nz=h.tx,side=(cx-h.x)*nx+(cz-h.z)*nz<0?-1:1,deep=Math.max(...b.outer.map(([x,z])=>reach+.7-((x-h.x)*nx+(z-h.z)*nz)*side));
  if (deep<=0 || deep>9) return;
  const move=([x,z])=>[x+nx*side*deep,z+nz*side*deep];
  b.outer=b.outer.map(move);b.holes=b.holes.map(q=>q.map(move));b.box=extent(b.outer);
}

// A lane between two buildings keeps a car's width. What runs on into a building is no reason to cut it.
function shave(b,lanes) {
  const beside=lanes.filter(r=>{
    let deep=0,close=false;
    for (let i=1;i<r.points.length;i++) {
      const [ax,az]=r.points[i-1],[bx,bz]=r.points[i],k=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/1.5));
      for (let j=0;j<=k;j++) {
        const x=ax+(bx-ax)*j/k,z=az+(bz-az)*j/k;
        if (x<b.box[0]-2 || z<b.box[1]-2 || x>b.box[2]+2 || z>b.box[3]+2) continue;
        const d=edgeDistance(x,z,b.outer);
        if (d<1.3) close=true;
        else if (inside(x,z,b.outer)) deep++;
      }
    }
    return close && !deep;
  });
  if (!beside.length) return;
  const whole=polygonRegion([b]),rest=polygons(open(subtract(whole,...beside.map(r=>corridor(r.points,1.25,{cap:'butt'}))),.3));
  if (rest.length!==1 || rest[0].area>b.area-.4 || rest[0].area<b.area*.85) return;
  Object.assign(b,{outer:cleanRing(rest[0].outer,.08),holes:rest[0].holes,box:rest[0].box,area:rest[0].area});
}

/** Two buildings on one spot: the larger outline gives way to the one drawn within it, and to a smaller one it runs into. */
export function partOverlaps(b,built) {
  if (b.parts?.length || b.area<200) return null;
  const A=b.area,inner=[];
  for (const o of built ?? []) {
    if (!o.outer || o.id===undefined || o.id===(b.family ?? b.id) || o.solid===false || !overlaps(o.box,b.box)) continue;
    const a=Math.abs(area(o.outer));
    if (a<45 || a>A*.85) continue;
    // Neighbours that only touch are the common case: something of the smaller must lie well inside the larger.
    const deep=([x,z])=>x>b.box[0] && z>b.box[1] && x<b.box[2] && z<b.box[3] && inside(x,z,b.outer) && edgeDistance(x,z,b.outer)>1;
    if (!o.outer.some(deep) && !deep([(o.box[0]+o.box[2])/2,(o.box[1]+o.box[3])/2])) continue;
    const shared=areaOf(intersect(polygonRegion([{outer:o.outer}]),polygonRegion([{outer:b.outer}])));
    if (shared>12 && shared>a*.2) inner.push(o);
  }
  if (!inner.length || inner.length>24) return null;
  const rest=polygons(open(subtract(polygonRegion([b]),...inner.map(o=>polygonRegion([{outer:o.outer}]))),.4)).sort((p,q)=>q.area-p.area)[0];
  return rest && rest.area>A*.3?rest:null;
}
/** Changes the footprint records in place: `passages` and `grounds`, or a smaller outline. Returns those that vanish. */
export function settleFootprints(tile) {
  const roads=tile.vectors.roads.filter(r=>!r.bridge && !(r.level>0) && (r.passage || HALF[r.cls] && !r.link || r.cls==='service' && r.service!=='driveway')),gone=new Set();
  for (const b of new Set([...tile.vectors.nearBuildings ?? [],...tile.vectors.buildings])) {
    if (b.apart || (b.minHeight ?? 0)>2 || b.part || /^(roof|canopy)$/.test(b.kind)) continue;
    b.apart=true;
    const rest=partOverlaps(b,tile.vectors.built);
    if (rest) Object.assign(b,{outer:cleanRing(rest.outer,.08),holes:rest.holes,box:rest.box,area:rest.area});
  }
  if (!roads.length) return gone;
  for (const b of new Set([...tile.vectors.nearBuildings ?? [],...tile.vectors.buildings])) {
    if (b.settled || (b.minHeight ?? 0)>2 || /^(roof|canopy)$/.test(b.kind)) continue;
    b.settled=true;
    const near=roads.filter(r=>overlaps(r.box,b.box,6));
    if (!near.length) continue;
    const whole=polygonRegion([b]),tunnels=near.filter(r=>r.passage && through(b,r.points)>3);
    // Rows inside a car park are its own floors, not a way through.
    if (/^(parking|garage|garages)$/.test(b.kind) && tunnels.length) {for (const r of tunnels) r.passage=false;tunnels.length=0;}
    if (tunnels.length && b.area>60) {
      const cut=intersect(union(...tunnels.map(r=>corridor(r.points,PASSAGE_HALF,{cap:'square'}))),whole);
      b.passages=polygons(cut).filter(p=>p.area>6);b.ways=tunnels.map(r=>r.points);
      if (b.passages.length) b.grounds=polygons(open(subtract(b.grounds?union(polygonRegion(b.grounds)):whole,cut),.4)).filter(p=>p.area>4);
    }
    const streets=near.filter(r=>!r.passage && HALF[r.cls]),lanes=near.filter(r=>r.cls==='service' && !r.passage);
    if (lanes.length && !b.parts) shave(b,lanes);
    if (!streets.length) continue;
    if (b.area<60 && !b.parts) {stepAside(b,streets);continue;}
    if (b.parts) {
      // Street level only: what is drawn raised may cross a street.
      const road=union(...streets.map(r=>corridor(r.points,HALF[r.cls],{cap:'butt'})));
      for (const p of [...b.parts.filter(p=>!(p.minHeight>2.5) && !(p.minLevel>0)),b]) {
        const all=polygonRegion([p]),cut=areaOf(intersect(all,road));
        if (cut<1 || cut>p.area*.5) continue;
        const rest=polygons(open(subtract(all,road),.3)).sort((m,n)=>n.area-m.area)[0];
        if (rest?.area>2) Object.assign(p,{outer:cleanRing(rest.outer,.08),holes:rest.holes,box:rest.box,area:rest.area});
      }
      continue;
    }
    const over=intersect(union(...streets.map(r=>corridor(r.points,HALF[r.cls],{cap:'butt'}))),whole),share=areaOf(over)/Math.max(1,b.area);
    if (share<.004 || areaOf(over)<1.5) continue;
    if (share>.6) {gone.add(b);continue;}
    const rest=polygons(open(subtract(whole,over),.5)).sort((p,q)=>q.area-p.area)[0];
    if (!rest || rest.area<12) {gone.add(b);continue;}
    b.outer=cleanRing(rest.outer,.08);b.holes=rest.holes;b.box=extent(b.outer);b.area=Math.abs(area(b.outer));
  }
  // A traced outline that is mostly street is no building.
  if (gone.size) for (const key of ['buildings','nearBuildings']) if (tile.vectors[key]) tile.vectors[key]=tile.vectors[key].filter(b=>!gone.has(b));
  return gone;
}
