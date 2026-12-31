// The street engine runs once per block of the world lattice (512 m, fixed on the Earth with the frame) over the block and a halo, and every
// tile of the block reads the same answer: one street, one decision. A tile's map pieces reach 484 m past it (data/roads.js), so every tile of
// a block holds every piece over the block and its halo, and makes the same input.
import {lengthOf,pointAt,project} from '../../core/line.js';
import {osmOf,planned,tagsOf} from './osm.js';
import {engineReady,loadEngine,runEngine} from './engine.js';
import {readPlan} from './plan.js';
import {plannedSection} from './section.js';
import {decoded} from '../../data/decode-log.js';

export const BLOCK=512,HALO=160;
const KEEP=24,held=new Map();
let mode='old',url=null;
/** From the page (world/kits.js): the engine plans the streets; `?streets=old` keeps the old kit's lanes (the fallback). */
export function streetsMode(assetBase,options={}) {
  mode=options.streets==='old'?'old':'tags';
  url=new URL('streets/osm2streets-251002.wasm',assetBase).href;
}
export const streetsOn=()=>mode==='tags';
/** Loads the engine (once per worker) when streets are planned by it. */
export const streetsReady=()=>mode==='tags'?loadEngine(url):Promise.resolve(false);

/** The block a tile belongs to: [bx,bz]. */
export const blockOf=([w,n,e,s])=>[Math.floor((w+e)/2/BLOCK),Math.floor((n+s)/2/BLOCK)];

const signatureOf=t=>Object.keys(t).sort().map(k=>`${k}=${t[k]}`).join(';');
const signature=road=>signatureOf(tagsOf(road));

/** Which way an engine road runs along our piece: 1 the same, -1 against. */
function along(road,ref) {
  if (ref.length<2) return 1;
  const m=pointAt(road.points,lengthOf(road.points)/2),q=project(ref,m.x,m.z);
  return q && q.dx*m.dx+q.dz*m.dz<0?-1:1;
}

/** {lanes:Map(road id -> engine lanes along the piece), junctions:[{ring,kind,roads:[road ids]}], ms} of the tile's block. */
export function blockPlan(tile) {
  const [bx,bz]=blockOf(tile.bounds),key=`${tile.origin.centerLat},${tile.origin.centerLon}:${bx},${bz}`;
  if (held.has(key)) {const p=held.get(key);held.delete(key);held.set(key,p);return p;}
  const box=[bx*BLOCK-HALO,bz*BLOCK-HALO,(bx+1)*BLOCK+HALO,(bz+1)*BLOCK+HALO],t=performance.now();
  const lanes=new Map(),bySig=new Map(),junctions=[],out={lanes,bySig,junctions,box,ms:0,error:null,changed:new Map()};
  try {
    const {xml,ring,ways,changed}=osmOf(tile.vectors.roads,box,tile.origin);
    for (const [id,t] of changed) out.changed.set(id,signatureOf(t));
    if (ways.size) {
      const plan=readPlan(runEngine(xml,ring).json,tile.origin),ids=r=>[...new Set(r.ways.map(w=>ways.get(w)?.road.id).filter(Boolean))];
      for (const r of plan.roads) for (const w of r.ways) {
        const way=ways.get(w);
        if (!way || lanes.has(way.road.id)) continue;
        const sign=along(way.road,r.ref);
        const list=sign>0?r.lanes:r.lanes.map(l=>({...l,dir:-l.dir})).reverse();
        lanes.set(way.road.id,list);
        // The lanes follow from the tags alone: a piece the engine folded into a junction takes those of its likes.
        const sig=way.smoothed?signatureOf(way.tags):signature(way.road);
        if (!bySig.has(sig)) bySig.set(sig,list);
      }
      const roadsOf=new Map(plan.roads.map(r=>[r.id,ids(r)]));
      for (const j of plan.junctions.values()) if (j.ring.length>2 && j.kind!=='MapEdge') junctions.push({ring:j.ring,kind:j.kind,control:j.control,roads:[...new Set(j.roads.flatMap(id=>roadsOf.get(id) ?? []))]});
    }
  } catch (error) {out.error=String(error.message ?? error);}
  out.ms=Math.round(performance.now()-t);
  decoded('streets',key,out.ms); // the tools count blocks planned twice
  // Planned without what the road facts say it is this tile's own: its neighbours, and itself made again, plan it whole.
  if (!tile.degraded?.some(d=>/^(road facts|transportation)/.test(d))) held.set(key,out);
  if (held.size>KEEP) held.delete(held.keys().next().value);
  return out;
}

/** For network.js buildNetwork: the planned section of a piece, or null (not planned: the old kit's). */
export function planner(tile) {
  if (mode!=='tags' || !engineReady()) return null;
  const plan=blockPlan(tile);
  tile.streetPlan2=plan;
  return (road,base)=>{
    const lanes=plan.lanes.get(road.id) ?? (planned(road)?plan.bySig.get(plan.changed?.get(road.id) ?? signature(road)):null);
    return lanes?plannedSection(road,base,lanes):null;
  };
}
