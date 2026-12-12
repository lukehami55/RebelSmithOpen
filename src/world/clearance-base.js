// What a tile's clearance record holds before any kit places anything: mapped, graded and planned
// things that every tile seeing a spot knows alike. Streets, lots, drives, walks, courts, water and
// footprints are surfaces and are asked of tile.surfaceAt.
import {samples,project} from '../core/line.js';
import {overlaps} from '../data/geography.js';
import {recreationPlan} from '../gen/recreation/index.js';
import {deckBoxes,docksOf} from '../gen/water/docks.js';
import {planLandmarks} from '../gen/landmarks/index.js';

const DECK_DEPTH=1.5,HEADROOM=6;
const box=(x,z,ux,uz,hu,hv)=>({x,z,ux,uz,hu,hv});
/** One box per stretch of a line. */
export function lineBoxes(points,half,step=8) {
  const list=samples(points,step),out=[];
  for (let i=1;i<list.length;i++) {
    const a=list[i-1],b=list[i],l=Math.hypot(b.x-a.x,b.z-a.z);
    if (l>.05) out.push(box((a.x+b.x)/2,(a.z+b.z)/2,(b.x-a.x)/l,(b.z-a.z)/l,l/2,half));
  }
  return out;
}

export function baseClaims(tile,space) {
  const area=tile.bounds.map((v,i)=>i<2?v-24:v+24),ground=(x,z)=>tile.height?.(x,z) ?? 0;
  const within=(x,z,r=0)=>x>area[0]-r && x<area[2]+r && z>area[1]-r && z<area[3]+r;
  const attempt=f=>{try {f();} catch (error) {(tile.clearanceErrors ??=[]).push(String(error.stack ?? error));}};
  // Decks overhead: what is tall may not stand beneath, what is low may.
  attempt(()=>{
    for (const e of tile.structures?.edges ?? []) if (overlaps(e.box,area,e.half+2)) for (const b of lineBoxes(e.points,e.half+.6)) {
      if (!within(b.x,b.z,8)) continue;
      const q=project(e.points,b.x,b.z),y=tile.structures.yAt(e,q.s)-ground(b.x,b.z);
      space.claim('deck',b,{id:e.id,y0:y-DECK_DEPTH,y1:Math.max(y+HEADROOM,1)});
    }
  });
  attempt(()=>{
    for (const r of tile.vectors.rails ?? []) if (overlaps(r.box,area,4) && !r.tunnel) for (const b of lineBoxes(r.points,2.6)) if (within(b.x,b.z,8)) space.claim('track',b,{id:r.id,y0:r.bridge?3:-1,y1:r.bridge?12:6});
  });
  space.solids(tile.groundSolids);
  // Headroom over drives, walks and paths: branches, shrubs and beds keep clear (ranks below 'way').
  attempt(()=>{
    for (const d of tile.drivePlan?.drives ?? []) for (const b of lineBoxes(d.points,(d.width ?? 3)/2+.25,6)) if (within(b.x,b.z,8)) space.claim('way',b,{id:'drive',y0:0,y1:3.6,owner:'way'});
    for (const l of tile.walkPlan?.lines ?? []) if (!l.crossing) for (const b of lineBoxes(l.points,l.half+.2,6)) if (within(b.x,b.z,8)) space.claim('way',b,{id:l.kind,y0:0,y1:2.5,owner:'way'});
  });
  // Doors, and the step outside them.
  for (const f of tile.buildingPlan?.frontage ?? []) for (const [d,w] of [[f.door,.75],[f.garage,1.6],...(f.doors ?? []).map(d=>[d,.75])]) {
    if (!d || !within(d.x,d.z)) continue;
    const reach=Math.max(1.6,(d.stoop?.reach ?? 0)+1);
    space.claim('door',box(d.x+d.dirX*reach/2,d.z+d.dirZ*reach/2,d.dirX,d.dirZ,reach/2,Math.max(w,(d.width ?? 0)/2)),{id:f.id,y0:-1,y1:2.4,owner:`b:${f.id}`});
  }
  // Playing grounds, their fences, gates and equipment.
  attempt(()=>{
    for (const r of recreationPlan(tile).recipes) {
      const owner=`r:${r.kind}:${r.id}`;
      for (const g of r.regions ?? []) if (/field|court|diamond|track|rink|golf|playground|arena|lane|pad|skate|pool/.test(r.kind) && g.outer.some(([x,z])=>within(x,z))) space.claim('field',{ring:g.outer},{id:owner,owner,y1:2.5});
      if (r.kind==='field' && r.outline?.outer.some(([x,z])=>within(x,z))) space.claim('field',{ring:r.outline.outer},{id:owner,owner,y1:2.5});
      for (const run of r.fences ?? []) {
        for (const {a,b} of run.spans) if (within(...a)) for (const q of lineBoxes([a,b],.12,40)) space.claim('fence',q,{id:owner,owner,y1:run.height ?? 1.5});
        for (const {a,b} of run.gates) if (within(...a)) for (const q of lineBoxes([a,b],1.4,40)) space.claim('gate',q,{id:owner,owner,y1:2});
      }
      for (const p of r.pieces ?? []) if (within(p.x,p.z) && !/Marker|\.base$|mound/.test(p.kind)) space.claim('play',p.box?box(p.x,p.z,Math.cos(p.yaw ?? 0),-Math.sin(p.yaw ?? 0),p.box[0],p.box[1]):{x:p.x,z:p.z,r:Math.max(.15,p.r ?? .3)},{id:owner,owner,y1:p.h ?? 1.5});
    }
  });
  // Docks, with the gangway's landing on the bank.
  attempt(()=>{
    for (const d of docksOf(tile)) for (const b of deckBoxes(d)) if (within(b.x,b.z,b.hu+b.hv)) space.claim('dock',{...b,hu:b.hu+.9,hv:b.hv+.35},{id:d.id,owner:d.id,y0:-3,y1:2.5});
  });
  // Towers, masts and tanks, and the standing things planned with the lots.
  attempt(()=>{for (const q of planLandmarks(tile).values()) {const r=q.recipe;space.claim('tower',{x:q.x,z:q.z,r:r.type==='legs'?r.radius*1.15:r.shaft ?? r.radius ?? 1.5},{id:q.f.id,y0:-2,y1:r.height ?? 20});}});
  for (const c of tile.buildingPlan?.covers ?? []) for (const [x,z] of c.posts ?? []) if (within(x,z)) space.claim('building',{x,z,r:.35},{id:c.id,y1:5,owner:`b:${c.id}`});
  // Keep the pump approaches clear even if a canopy falls just outside this tile.
  for (const c of tile.buildingPlan?.covers ?? []) for (const i of c.islands ?? []) {
    const reach=i.length/2+6;
    if (within(i.x,i.z,reach+4)) space.claim('queue',box(i.x,i.z,Math.cos(i.angle),Math.sin(i.angle),reach,3.9),{id:c.id,y1:4.5,owner:`b:${c.id}`});
  }
  for (const q of tile.parking?.lamps ?? []) if (within(q.x,q.z)) space.claim('lamp',{x:q.x,z:q.z,r:.35},{id:'lot',y1:9,owner:'lot'});
  for (const q of tile.parking?.furniture ?? []) if (within(q.x,q.z)) space.claim('lotFixture',{x:q.x,z:q.z,r:q.radius ?? .3},{id:q.kind,owner:'lot'});
  for (const q of tile.parking?.stalls ?? []) if (within(q.x,q.z)) space.claim('stall',box(q.x,q.z,q.fx,q.fz,q.depth/2-.1,q.pitch/2-.1),{id:'stall',owner:'lot',y1:2});
}
