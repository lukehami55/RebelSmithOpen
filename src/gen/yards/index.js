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
import {blockerIndex,readHouses,readYard} from './read.js';
import {findSeers,shareLots} from './seams.js';
import {detectPools} from './pools.js';
import {seenSheds} from './sheds.js';
import {planFences} from './fences.js';
import {planFrontFences} from './front-fences.js';
import {collection,planKerbDay} from './kerb-day.js';
import {planYard,stepsWithPools} from './plan.js';
import {assembleYards} from './assemble.js';
import {farmFences} from '../farm/plan.js';
import {buildFarmFence} from '../farm/build.js';
import {spaceOf} from '../../world/clearance.js';

const PAVED=new Set(['road','parking','driveway','sidewalk','path','water','court','pool']),cache=new WeakMap();
export function yardPlan(tile) {
  if (!cache.has(tile)) cache.set(tile,make(tile));
  return cache.get(tile);
}

function make(tile) {
  const rec=recreationRegions(tile),blocked=blockerIndex(tile,rec),houses=findSeers(tile,readHouses(tile)),pools=new Map(),stray=[];
  for (const blob of detectPools(tile,houses)) {
    let best=null;
    for (const h of houses) {
      const [u,v]=h.frame.local(blob.x,blob.z),d=Math.hypot(Math.max(0,Math.abs(u)-h.frame.hu),Math.max(0,Math.abs(v)-h.frame.hv));
      // A pool in front of a house belongs to the one behind.
      const cost=d+(u>h.frame.hu?14:0);
      if (d<26 && (!best || cost<best.cost)) best={cost,h};
    }
    if (!best || blocked(blob.x,blob.z)?.kind==='road') {stray.push(blob);continue;}
    const list=pools.get(best.h) ?? [];
    if (list.length<2 && !(list.length && blob.area<12)) {list.push(blob);pools.set(best.h,list);best.h.hasPool=blob.caged?'caged':true;}
  }
  const lots=shareLots(tile,houses,blocked,h=>pools.get(h) ?? []),sheds=seenSheds(tile,houses.filter(h=>h.mine)),surveyed=Boolean(tile.lidar?.sheds) && (tile.lidar.stats?.density ?? 0)>=1;
  const recipes=[],[w,n,e,s]=tile.bounds,own=p=>p.x>=w && p.x<e && p.z>=n && p.z<s;
  for (const h of houses) {
    if (!h.mine) continue;
    // Next door reads other returns than this tile: in a yard of both, a shed is the affair of the tile it stands in.
    const joint=h.seers!==lots.home,shed=sheds.get(h);
    const avoid=tile.vectors.nearBuildings.filter(b=>(b.minHeight ?? 0)<2 && overlaps(b.box,h.building.box,26)).map(b=>({outer:b.outer,holes:[]})),blobs=pools.get(h) ?? [];
    for (const b of blobs) b.apron=readApron(tile,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>[b.x+b.ux*p*b.long/2-b.uz*q*b.short/2,b.z+b.uz*p*b.long/2+b.ux*q*b.short/2]),4.5);
    recipes.push(planYard(h,readYard(tile,h),blobs,{region:tile.region,blocked,avoid,surfaceAt:tile.surfaceAt,attached:Boolean(tile.buildingPlan),shed:joint && shed && !own(shed)?null:shed,surveyed:joint?Boolean(tile.lidar):surveyed,joint}));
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
    // Nobody fences a dock or a bulkhead off from the house.
    if (tile.water?.distance(x,z)<7) return true;
    // Only pavement under the panel's middle opens it: a walk or a drive beside a fence leaves it whole (a panel that only clips
    // the edge of a drive is taken out where it is built, panel by panel along its own line).
    if (tile.surfaceAt) for (const [a,b] of [[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]]) if (PAVED.has(tile.surfaceAt(x+a,z+b))) return true;
    return hard.some(g=>x>g.box[0] && x<g.box[2] && z>g.box[1] && z<g.box[3] && insideShape(x,z,g));
  };
  const room=points=>spaceOf(tile).runs('fence',points,{half:.07,step:.35,least:1.6,gap:.12,y1:1.6,owner:'yards'});
  const front=()=>planFrontFences(houses,tile,{room,year:h=>tile.housing?.at(h.frame.x,h.frame.z)?.year});
  const fences=()=>planFences(houses,tile.region,{shared:lots,bounds:tile.bounds,year:h=>tile.housing?.at(h.frame.x,h.frame.z)?.year,skip,room:tile.surfaceAt?room:null});
  // Pieces that ended up in a fence line or a pool give way.
  for (const r of recipes) r.pieces=r.pieces.filter(p=>p.kind.startsWith('site.') || !hard.some(g=>g.kind==='pool' && depthInside(p.x,p.z,g)>0));
  const summary={houses:houses.length,pools:[...pools.values()].reduce((s,l)=>s+l.length,0),stray:stray.length,
    decks:recipes.reduce((s,r)=>s+r.decks.length,0),cages:recipes.reduce((s,r)=>s+r.cages.length,0),patios:regions.filter(g=>g.kind==='patio').length};
  // Where attached slabs and decks of other kits should keep out.
  const claims=regions.filter(g=>g.kind==='pool').map(g=>({kind:g.kind,outer:g.outer}));
  return {recipes,regions,fences,front,houses,summary,claims};
}

export const yardRegions=tile=>yardPlan(tile).regions.filter(g=>overlaps(boundsOf(g.outer),tile.padded));

export function yardPads(tile) {
  return yardPlan(tile).recipes.filter(r=>r.pools.length && r.outline).map(r=>({outline:r.outline,plane:planeOf(tile.rawHeight,r.outline.outer,0),ease:2.5}));
}

const farmRecipe=(tile,farm)=>({kind:'farm',id:tile.key,regions:[],paint:[],pieces:[],fences:[],
  build(kit) {farm.forEach((f,index)=>buildFarmFence(f,kit,{owner:`r:farm:${tile.key}`,index}));}});

export function generateYards(tile) {
  const plan=yardPlan(tile),fences=plan.fences(),front=plan.front();
  if (tile.surfaceAt) {
    // Lines first, then what stands within them: all of a piece on its own ground, clear of doors, porches and fences.
    const space=spaceOf(tile);
    for (const run of [...fences,...front.runs.map(r=>r.run)]) for (const {a,b} of run.spans) {
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (l>.05 && space.known((a[0]+b[0])/2,(a[1]+b[1])/2)) space.claim('fence',{x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,ux:(b[0]-a[0])/l,uz:(b[1]-a[1])/l,hu:l/2,hv:.08},{id:'yard fence',owner:'yards',y1:run.height});
    }
    const stands=(r,p)=>{
      const s=tile.surfaceAt(p.x,p.z);
      if (p.kind==='yard.driveHoop' || p.kind==='yard.cart') {
        if (s!=='ground') return false;
        if (p.kind==='yard.driveHoop' && tile.surfaceAt(p.x+Math.sin(p.yaw)*1.5,p.z+Math.cos(p.yaw)*1.5)!=='driveway') return false;
      } else if (['road','parking','driveway','sidewalk','path','water','building'].includes(s)) return false;
      if (p.y!==undefined || !space.known(p.x,p.z)) return true;
      const owner=`yard:${r.id}`,shape=p.box?{x:p.x,z:p.z,ux:Math.cos(p.yaw ?? 0),uz:-Math.sin(p.yaw ?? 0),hu:p.box[0],hv:p.box[1]}:{x:p.x,z:p.z,r:Math.max(.15,p.r ?? .2)};
      if (space.surface('furniture',shape,{on:['ground','court'],road:0}) || space.standing('furniture',shape,{gap:.06,y0:.1,y1:p.h ?? 1,owner})) return false;
      // Broad things are dug into a gentle slope and kept off a steep one.
      if (p.box && !p.follows && p.box[0]>.6) {
        const h=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>tile.height(p.x+shape.ux*shape.hu*a-shape.uz*shape.hv*b,p.z+shape.uz*shape.hu*a+shape.ux*shape.hv*b)),low=Math.min(...h),fall=Math.max(...h)-low;
        if (fall>(p.seen?.9:.5)) return false;
        if (fall>.12) p.y=low+fall*.2;
      }
      space.claim('furniture',shape,{id:p.kind,owner,y1:p.h ?? 1});
      return true;
    };
    // Sheds stand close to the fence, and the fence line is only an estimate: one that was measured moves a step before it is given up.
    const [w,n,e,s]=tile.bounds,nudged=(r,p)=>{
      const {x,z}=p;
      for (const d of [.5,1,1.5]) for (let k=0;k<8;k++) {
        const a=x+Math.cos(k*Math.PI/4)*d,b=z+Math.sin(k*Math.PI/4)*d;
        if (a>=w && a<e && b>=n && b<s && stands(r,Object.assign(p,{x:a,z:b}))) return true;
      }
      return false;
    };
    for (const r of plan.recipes) r.pieces=stepsWithPools(r.pieces.filter(p=>stands(r,p) || Boolean(p.seen) && nudged(r,p)));
  }
  // Hedges are planted by the vegetation kit, which runs later.
  tile.frontHedges=front.hedges;
  const day=tile.surfaceAt?planKerbDay(plan.houses,tile,spot=>spaceOf(tile).standing('furniture',spot,{gap:.08,y1:1})):[];
  for (const r of plan.recipes) if (day.length && r.house && collection(r.house)) r.pieces=r.pieces.filter(p=>p.kind!=='yard.cart');
  // Last of all lines, those between the country roads and the land: they stop at whatever stands there.
  const farm=tile.farmFences=farmFences(tile);
  const out=assembleYards([...plan.recipes,...(farm.length?[farmRecipe(tile,farm)]:[]),...day.map(({home,pieces},i)=>({kind:'kerb',id:`${tile.key}:${i}`,home,regions:[],paint:[],pieces,fences:[]})),...front.runs.map(({home,run},i)=>({kind:'front',id:`${tile.key}:${i}`,home,regions:[],paint:[],pieces:[],fences:[run]})),{kind:'fences',id:tile.key,regions:[],paint:[],pieces:[],fences}],tile);
  out.meta={...out.meta,...plan.summary,fenced:plan.houses.filter(h=>h.fenced).length};
  return out;
}

