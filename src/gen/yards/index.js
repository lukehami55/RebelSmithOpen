// Yard kit: what stands around houses. No parcels are known; see read.js.
//
//   yardRegions(tile)    [{kind:'patio'|'poolDeck'|'pool', outer, holes, finish}], a partition that also avoids
//                        recreation regions. Lowest priority: streets, drives and walks may be cut out of it.
//   yardPads(tile)       level pads for grade.applyPads
//   generateYards(tile)  {meshes, instances, colliders, meta}
// Uses tile.buildingPlan.frontage when present (plan buildings before asking for regions).
import {overlaps} from '../../data/geography.js';
import {areaOf,boundsOf,cut,depthInside,grow,insideShape,ringDistance,segmentDistance} from '../recreation/geometry.js';
import {recreationPlan,recreationRegions} from '../recreation/index.js';
import {readApron} from '../recreation/plan-pool.js';
import {planeOf} from '../recreation/grade.js';
import {blockerIndex,detectPools,lineEvidence,readHouses,readLots,readYard} from './read.js';
import {planFences} from './fences.js';
import {planYard} from './plan.js';
import {assembleYards} from './assemble.js';

const PAVED=new Set(['road','parking','driveway','sidewalk','path','water','court','pool']),cache=new WeakMap();
export function yardPlan(tile) {
  if (!cache.has(tile)) cache.set(tile,make(tile));
  return cache.get(tile);
}

function make(tile) {
  const rec=recreationRegions(tile),blocked=blockerIndex(tile,rec),houses=readLots(readHouses(tile),blocked),pools=new Map(),stray=[];
  for (const blob of detectPools(tile)) {
    let best=null;
    for (const h of houses) {
      const [u,v]=h.frame.local(blob.x,blob.z),d=Math.hypot(Math.max(0,Math.abs(u)-h.frame.hu),Math.max(0,Math.abs(v)-h.frame.hv));
      // A pool in front of a house belongs to the one behind.
      const cost=d+(u>h.frame.hu?14:0);
      if (d<26 && (!best || cost<best.cost)) best={cost,h};
    }
    if (!best || blocked(blob.x,blob.z)?.kind==='road') {stray.push(blob);continue;}
    const list=pools.get(best.h) ?? [];
    if (list.length<2 && !(list.length && blob.area<12)) {list.push(blob);pools.set(best.h,list);best.h.hasPool=true;}
  }
  const recipes=[],own=tile.bounds.map((v,i)=>i<2?v-26:v+26);
  for (const h of houses) {
    if (!overlaps(boundsOf(h.building.outer),own)) continue;
    const avoid=tile.vectors.nearBuildings.filter(b=>(b.minHeight ?? 0)<2 && overlaps(b.box,h.building.box,26)).map(b=>({outer:b.outer,holes:[]})),blobs=pools.get(h) ?? [];
    for (const b of blobs) b.apron=readApron(tile,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>[b.x+b.ux*p*b.long/2-b.uz*q*b.short/2,b.z+b.uz*p*b.long/2+b.ux*q*b.short/2]),4.5);
    recipes.push(planYard(h,readYard(tile,h),blobs,{region:tile.region,blocked,avoid,surfaceAt:tile.surfaceAt,attached:Boolean(tile.buildingPlan)}));
  }
  // One partition across neighbours; pools before decks before patios.
  const rank={pool:0,poolDeck:1,patio:2},kept=[],regions=[];
  const list=recipes.flatMap(r=>r.regions.map(g=>({r,g,box:boundsOf(g.outer)}))).sort((a,b)=>rank[a.g.kind]-rank[b.g.kind] || (a.r.id<b.r.id?-1:1));
  const recBoxes=rec.map(g=>({g,box:boundsOf(g.outer)}));
  for (const {g,box} of list) {
    const others=[...recBoxes,...kept].filter(k=>overlaps(k.box,box)).map(k=>k.g),parts=others.length && g.kind!=='pool'?cut(g,...others):[{outer:g.outer,holes:g.holes ?? []}];
    for (const p of parts) if (areaOf(p)>.8) {const q={kind:g.kind,outer:p.outer,holes:p.holes,finish:g.finish};kept.push({g:q,box:boundsOf(p.outer)});regions.push(q);}
  }
  // Shared grounds have their own fence: no lot line runs through one, beside one or round one a second time.
  const shared=recreationPlan(tile).recipes.filter(r=>r.kind==='pool' || r.kind==='court' || r.kind==='diamond' || r.kind==='fence' || r.kind==='dogPark' || r.kind==='arena' || r.kind==='cage');
  const standing=shared.flatMap(r=>r.fences.flatMap(f=>f.spans.map(s=>({...s,box:boundsOf([s.a,s.b])}))));
  const commons=recreationPlan(tile).recipes.filter(r=>r.kind==='pool' && r.outline).flatMap(r=>grow({outer:r.outline.outer,holes:[]},4)).map(g=>({...g,box:boundsOf(g.outer)}));
  const doubled=(x,z)=>standing.some(s=>x>s.box[0]-2.6 && x<s.box[2]+2.6 && z>s.box[1]-2.6 && z<s.box[3]+2.6 && segmentDistance(x,z,s.a,s.b)<2.6) ||
    commons.some(g=>x>g.box[0] && x<g.box[2] && z>g.box[1] && z<g.box[3] && insideShape(x,z,g));
  // A building whose ground holds a shared pool is not a house with a back yard.
  for (const h of houses) if (commons.some(g=>ringDistance(h.frame.x,h.frame.z,g.outer)<22)) h.shared=true;
  const hard=regions.filter(g=>g.kind!=='patio').map(g=>({...g,box:boundsOf(g.outer)}));
  const skip=(x,z)=>{
    const e=blocked(x,z);
    if (e && e.kind!=='path') return true;
    if (doubled(x,z)) return true;
    // A panel reaches a little either side of its middle.
    if (tile.surfaceAt) for (const [a,b] of [[0,0],[.95,0],[-.95,0],[0,.95],[0,-.95]]) if (PAVED.has(tile.surfaceAt(x+a,z+b))) return true;
    return hard.some(g=>x>g.box[0] && x<g.box[2] && z>g.box[1] && z<g.box[3] && insideShape(x,z,g));
  };
  const fences=()=>planFences(houses,tile.region,{evidence:(a,b)=>lineEvidence(tile,a,b),skip});
  // Pieces that ended up in a fence line or a pool give way.
  for (const r of recipes) r.pieces=r.pieces.filter(p=>p.kind.startsWith('site.') || !hard.some(g=>g.kind==='pool' && depthInside(p.x,p.z,g)>0));
  const summary={houses:houses.length,pools:[...pools.values()].reduce((s,l)=>s+l.length,0),stray:stray.length,
    decks:recipes.reduce((s,r)=>s+r.decks.length,0),cages:recipes.reduce((s,r)=>s+r.cages.length,0),patios:regions.filter(g=>g.kind==='patio').length};
  // Where attached slabs and decks of other kits should keep out.
  const claims=regions.filter(g=>g.kind==='pool').map(g=>({kind:g.kind,outer:g.outer}));
  return {recipes,regions,fences,houses,summary,claims};
}

export const yardRegions=tile=>yardPlan(tile).regions.filter(g=>overlaps(boundsOf(g.outer),tile.padded));

export function yardPads(tile) {
  return yardPlan(tile).recipes.filter(r=>r.pools.length && r.outline).map(r=>({outline:r.outline,plane:planeOf(tile.rawHeight,r.outline.outer,0),ease:2.5}));
}

export function generateYards(tile) {
  const plan=yardPlan(tile),fences=plan.fences();
  // The finished ground decides last: nothing stands in a street, a lot or somebody's drive.
  for (const r of plan.recipes) if (tile.surfaceAt) r.pieces=r.pieces.filter(p=>{
    const s=tile.surfaceAt(p.x,p.z);
    return p.kind==='yard.driveHoop'?s==='ground':p.kind==='yard.cart'?s!=='road' && s!=='sidewalk':!['road','parking','driveway','sidewalk','path','water'].includes(s);
  });
  const out=assembleYards([...plan.recipes,{kind:'fences',id:tile.key,regions:[],paint:[],pieces:[],fences}],tile);
  out.meta={...out.meta,...plan.summary,fenced:plan.houses.filter(h=>h.fenced).length};
  return out;
}

