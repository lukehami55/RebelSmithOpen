// Measured trees and roofs for one tile, from the public USGS 3DEP point clouds. Runs in a worker.
//
//   const lidar=new LidarSource({assetBase});            // URL of the app's assets/ directory
//   const result=await lidar.load(bounds,origin,{signal,buildings,groundHeight,maxBytes});
//   result: null where no project covers the tile, otherwise {project,year,canopies,roofs,stats}
import {groundGlow} from './glow.js';
import {compute} from '../evidence-work.js';
import {sharedRead} from '../requests.js';
import {decodeIndex,projectsAt,verticalUnit} from './coverage.js';
import {mercatorFrame,grow} from './frame.js';
import {geoBounds} from '../geography.js';
import {HierarchyCache,readOptional,selectNodes,walkHierarchy} from './ept.js';
import {loadLaz} from './laz.js';
import {applyDatum,classProfile,gatherPoints} from './points.js';
import {rasterFootprints} from './footprints.js';
import {wiresOf} from './wires.js';
import {canopyModel,cellFor,measureCrowns,segmentCrowns,treePoints} from './canopy.js';
import {towerSurvey} from './tower-survey.js';
import {measureRoof} from './roofs.js';
import {ledgeGrid,ledgesOf} from './ledges.js';
import {uprightProfile} from './profile.js';
import {playProfile} from './play.js';
import {smallRoofs} from './sheds.js';
import {pumpRoofs} from './pumps.js';
import {stepPoints} from './step-points.js';
import {venueCells} from './venue.js';
import {decoded} from '../decode-log.js';
import {breathe} from '../../world/turns.js';

/** Crowns whose centre lies in the tile are kept; this margin lets edge crowns be seen whole. */
const CANOPY_PAD=10;
/** Roof returns are used this far out when the nodes already hold them. */
const ROOF_PAD=48;
/** Yards of homes near the edge reach this far over it. */
const SHED_PAD=26;
const CONCURRENCY=6;
const SOFT_BYTES=2.8e6;
const CACHE_POINTS=1.6e6; // 19 bytes each, in every worker
const FEET=.3048006;

export class LidarSource {
  constructor({assetBase='/assets/',decoder}={}) {
    const href=globalThis.location?.href;
    this.base=new URL('lidar/',new URL(assetBase.replace(/\/?$/,'/'),href)).href;
    this.index=null;
    this.decoder=decoder ?? null;
    this.hierarchy=new HierarchyCache();
    this.nodes=new Map(); // url -> decoded node, oldest first
    this.nodePoints=0;
    this.pending=new Map();
  }

  ready() {
    this.indexJob??=fetch(this.base+'index.bin').then(async response=>{
      if (!response.ok) throw new Error(`LiDAR index HTTP ${response.status}`);
      return this.index=decodeIndex(await response.arrayBuffer());
    }).catch(error=>{this.indexJob=null;throw error;});
    return this.indexJob;
  }

  decoding() {
    this.decodeJob??=Promise.resolve(this.decoder ?? loadLaz(()=>import('laz-perf/lib/worker/laz-perf.js'),this.base+'laz-perf.wasm'))
      .catch(error=>{this.decodeJob=null;throw error;});
    return this.decodeJob;
  }

  async load(bounds,origin,{signal=new AbortController().signal,buildings=[],worship=[],upright=[],play=[],pumps=[],venues=[],groundHeight=null,maxBytes=6e6,limit,debug=false}={}) {
    const stats={ms:{},bytes:0,hierarchyBytes:0,requests:0,nodes:0,cached:0,points:0,tried:[]},began=performance.now();
    const since=from=>Math.round(performance.now()-from);
    const index=this.index ?? await this.ready();
    signal.throwIfAborted();
    const geo=geoBounds(bounds,origin),frame=mercatorFrame(bounds,origin),candidates=projectsAt(index,...frame.center);
    if (!candidates.length) return null;
    const decoding=this.decoding();
    decoding.catch(()=>{});
    const plan=await this.choose(candidates,bounds,frame,groundHeight,signal,stats,maxBytes,geo,limit);
    if (!plan) return null;
    const {project}=plan;
    let t=performance.now();
    stats.ms.decode=0;
    const decoded=await this.fetchNodes(project,plan.chosen,await decoding,signal,stats,maxBytes,geo,limit);
    stats.ms.nodes=since(t);
    if (!decoded.length) return null;
    const result=await compute(signal,pause=>this.interpret(project,decoded,bounds,frame,buildings,groundHeight,stats,debug,{worship,upright,play,pumps},pause));
    if (result && venues.length) result.venues=await this.venues(venues,project,bounds,origin,groundHeight,await decoding,signal,stats,limit);
    stats.ms.total=since(began);
    return result;
  }

  /** Stadiums asked about by their box: {[id]: heights on a lattice}. A lost one leaves the kit to the map. See venue.js. */
  async venues(list,project,bounds,origin,groundHeight,decode,signal,stats,limit) {
    const out={},[w,n,e,s]=bounds,level=groundHeight?.((w+e)/2,(n+s)/2);
    for (const {id,box} of list) try {
      const t=performance.now(),geo=geoBounds(box,origin),frame=mercatorFrame(box,origin),plan=await this.plan(project,box,frame,groundHeight && (()=>level),signal,stats,3.2e6,geo,limit);
      if (!plan) continue;
      const decoded=await this.fetchNodes(project,plan.chosen,decode,signal,stats,3.2e6,geo,limit);
      out[id]=await compute(signal,()=>venueCells(decoded,frame,box,stats.datum));
      stats.ms.venues=Math.round(performance.now()-t);
    } catch (error) {signal.throwIfAborted();stats.venues=String(error.message ?? error);}
    return out;
  }

  /** The survey for this ground and which of its nodes to read, or null where there is none. */
  async choose(candidates,bounds,frame,groundHeight,signal,stats,maxBytes,geo,limit) {
    // Try the best projects until one really has points here: the coverage cells are coarse at a survey's edge.
    let plan=null;
    for (const project of candidates.slice(0,4)) {
      const t=performance.now();
      // Another survey must not stand in because this one was slow (it throws): that would be another wood.
      const next=await this.plan(project,bounds,frame,groundHeight,signal,stats,maxBytes,geo,limit);
      stats.ms.hierarchy=(stats.ms.hierarchy ?? 0)+Math.round(performance.now()-t);
      if (next) {
        stats.tried.push(`${project.name}: ${next.density.toFixed(2)} pts/m2, ${(next.coverage*100).toFixed(0)}% of tile`);
        if (!plan || next.coverage>plan.coverage+.15) plan=next;
        if (plan.coverage>.85 && plan.density>.5) break;
      }
    }
    return plan && plan.chosen.length && plan.coverage>=.1?plan:null;
  }

  /**
   * Sends for the survey of ground whose exact heights are still on their way, and decodes it. coarse(): a promise of a height function
   * good to a few metres; it only says which nodes load() will want. What load() reads is chosen by it, from the true heights, as ever.
   */
  async ahead(bounds,origin,{signal,coarse,maxBytes=6e6,limit}) {
    const stats={ms:{decode:0},bytes:0,hierarchyBytes:0,requests:0,nodes:0,cached:0,tried:[]};
    const [index,groundHeight]=await Promise.all([this.index ?? this.ready(),coarse()]);
    signal.throwIfAborted();
    const geo=geoBounds(bounds,origin),frame=mercatorFrame(bounds,origin),candidates=projectsAt(index,...frame.center);
    if (!candidates.length) return stats;
    const [decode,plan]=await Promise.all([this.decoding(),this.choose(candidates,bounds,frame,groundHeight,signal,stats,maxBytes,geo,limit)]);
    if (plan) await this.fetchNodes(plan.project,plan.chosen,decode,signal,stats,maxBytes,geo,limit);
    return stats;
  }

  async plan(project,bounds,frame,groundHeight,signal,stats,maxBytes,geo,limit) {
    const box=frame.box(grow(bounds,CANOPY_PAD));
    const base=groundHeight?groundHeight((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2):NaN;
    // Both units, always: what this tile finds must not depend on what an earlier tile settled (the reader's history).
    const zRange=Number.isFinite(base)?[1,FEET].map(u=>[(base-25)/u,(base+80)/u]):null;
    const nodes=await walkHierarchy(project,box,frame.kx,key=>this.hierarchy.read(project,key,signal,bytes=>{
      stats.hierarchyBytes+=bytes;
      stats.requests++;
    },geo,limit),{zRange});
    const ground=groundHeight && ((mx,my)=>groundHeight(frame.toX(mx),frame.toZ(my)));
    return {project,...selectNodes(nodes,box,frame.kx,{ground,maxBytes:Math.min(SOFT_BYTES,maxBytes*.9)})};
  }

  /** Decoded nodes, most useful first; stops early rather than pass the byte budget. */
  async fetchNodes(project,chosen,decode,signal,stats,maxBytes,geo,limit) {
    const out=[],queue=[];
    let failure=null,planned=0;
    for (const node of chosen) if (planned+node.count*5<=maxBytes) {queue.push(node);planned+=node.count*5;}
    const worker=async ()=>{
      for (let node;(node=queue.shift());) {
        const url=nodeUrl(project,node.key),kept=this.nodes.get(url);
        if (kept) {
          this.nodes.delete(url);
          this.nodes.set(url,kept);
          out.push(kept);
          stats.cached++;
          continue;
        }
        try {
          const fresh=await sharedRead(this.pending,url,signal,async shared=>{
            const buffer=await readOptional(url,shared,response=>this.body(response,maxBytes),geo,limit);
            if (!buffer) return null;
            const value=await compute(shared,()=>{
              const t=performance.now(),points=decode(buffer),ms=performance.now()-t;
              stats.ms.decode+=ms;
              decoded('laz',url.slice(-40),ms);
              return {...points,bytes:buffer.byteLength};
            });
            this.keep(url,value);
            return value;
          });
          if (!fresh) continue;
          stats.bytes+=fresh.bytes;
          stats.requests++;
          out.push(fresh);
        } catch (error) {
          signal.throwIfAborted();
          failure=error;
        }
      }
    };
    await Promise.all(Array.from({length:CONCURRENCY},worker));
    if (failure) throw failure;
    stats.nodes=out.length;
    stats.ms.decode=Math.round(stats.ms.decode);
    // A stable order makes the result independent of network timing.
    return out.sort((a,b)=>a.x0-b.x0 || a.y0-b.y0 || a.count-b.count);
  }

  /** The file, or null when it would pass the budget (some sizes are only guessed beforehand). */
  async body(response,limit) {
    if (!(Number(response.headers.get('content-length'))>limit)) return response.arrayBuffer();
    await response.body?.cancel();
    return null;
  }

  keep(url,node) {
    this.nodes.set(url,node);
    this.nodePoints+=node.count;
    for (const [old,value] of this.nodes) {
      if (this.nodePoints<=(this.most ?? CACHE_POINTS) || old===url) break;
      this.nodes.delete(old);
      this.nodePoints-=value.count;
    }
  }

  /** In pieces: between them the worker hears its messages and a tile wanted sooner may take its turn (stats.ms.interpret counts work only). */
  async interpret(project,decoded,bounds,frame,buildings,groundHeight,stats,debug,asked={},pause=breathe) {
    let t=performance.now(),spent=0;
    const rest=async()=>{spent+=performance.now()-t;await pause();t=performance.now();};
    const result=await this.read(project,decoded,bounds,frame,buildings,groundHeight,stats,debug,asked,rest);
    stats.ms.interpret=Math.round(spent+performance.now()-t);
    return result;
  }
  async read(project,decoded,bounds,frame,buildings,groundHeight,stats,debug,{worship=[],upright=[],play=[],pumps=[]},rest) {
    const roofBox=grow(bounds,ROOF_PAD),canopyBox=grow(bounds,CANOPY_PAD);
    const asks=worship.length?new Set(worship):null,noise=asks?[]:null;
    const points=gatherPoints(decoded,frame,roofBox,noise);
    if (points.n<60) return null;
    const datum=applyDatum(points,roofBox,groundHeight,verticalUnit(project.verticalCrs),project.verifiedMetres);
    const footprints=rasterFootprints(buildings,roofBox);
    const profile=classProfile(points,footprints.at);

    const {members,ledges,vehicles,inside}=surveyCells(points,roofBox,footprints,profile,buildings,bounds);
    await rest();
    const roofs={},tops=new Float64Array(buildings.length).fill(NaN),absent=[];
    buildings.forEach((building,k)=>{
      const [w,n,e,s]=building.box,cx=(w+e)/2,cz=(n+s)/2;
      const roof=measureRoof(points,members[k],building,datum.base(cx,cz),profile);
      if (roof?.absent) absent.push(building.id);
      else if (roof) {
        tops[k]=Math.max(roof.p95,roof.ridge);
        if (cx>=bounds[0] && cx<bounds[2] && cz>=bounds[1] && cz<bounds[3]) {
          if (asks?.has(building.id)) roof.peaks=towerSurvey(points,noise,building,roof,footprints.at,k);
          const strips=ledgesOf(ledges,building,roof);
          if (strips) roof.ledges=strips;
          roofs[building.id]=roof;
        }
      }
    });

    await rest();
    const density=inside/((bounds[2]-bounds[0])*(bounds[3]-bounds[1])),cell=cellFor(density);
    const picked=treePoints(points,profile,footprints,k=>tops[k]);
    const model=canopyModel(points,picked,canopyBox,cell);
    const canopies=measureCrowns(model,segmentCrowns(model),points,picked,footprints)
      .filter(c=>c.x>=bounds[0] && c.x<bounds[2] && c.z>=bounds[1] && c.z<bounds[3])
      .map(c=>({...c,ground:datum.base(c.x,c.z)}))
      .sort((a,b)=>a.x-b.x || a.z-b.z);
    Object.assign(stats,{points:points.n,density:+density.toFixed(2),cell,classes:profile.histogram,
      trusted:{vegetation:profile.vegetation,buildings:profile.buildings},absentBuildings:absent,
      datum:{mode:datum.mode,unit:datum.unit,offset:datum.offset,mad:datum.mad,groundClassified:datum.classified}});
    await rest();
    // Tall structures asked about by place: {[id]: profile}. See profile.js.
    const towers={};
    for (const u of upright) {
      const found=uprightProfile(points,[u.x,u.z],u.reach,datum.base(u.x,u.z));
      if (found) towers[u.id]=found;
    }
    // Playgrounds asked about by outline: {[id]: what stands on them}. See play.js.
    const grounds={};
    const roofed=(x,z)=>footprints.at(x,z)>=0 || footprints.at(x+1,z)>=0 || footprints.at(x-1,z)>=0 || footprints.at(x,z+1)>=0 || footprints.at(x,z-1)>=0;
    for (const p of play) {const found=playProfile(points,p.ring,density,roofed);if (found) grounds[p.id]=found;}
    // Garden sheds and the like behind the homes.
    const sheds=buildings.some(b=>b.area>60 && b.area<700)?smallRoofs(points,footprints.at,grow(bounds,SHED_PAD),density):[];
    // Roofs over the pumps of the filling stations asked about.
    const canopy=pumpRoofs(points,footprints.at,pumps,roofBox,density,buildings);
    // Overhead wires along the streets (props: where a pole line runs).
    const wires=wiresOf(points,footprints,bounds);
    const glow=groundGlow(points,roofBox,(x,z)=>footprints.at(x,z)>=0);
    const steps=stepPoints(points,groundHeight,footprints.at,datum,bounds);
    return {project:project.name,year:project.year || null,canopies,roofs,towers,grounds,sheds,pumps:canopy,wires,vehicles,steps,glow,stats,...(debug?{model,points}:{})};
  }
}

const nodeUrl=(project,key)=>`${project.url}ept-data/${key}.laz`;

/**
 * What stands on open ground at a vehicle's height, by the metre: car-height returns (0.8-2.4 m above ground), trailer-height
 * returns (2.8-4.6 m) and returns from the ground itself, counted per cell outside buildings and, where the survey classifies
 * vegetation, outside it. Lots read parked rows from it (gen/ground/lots). brush: whatever stands 1 to 3.4 m high (over a guard rail), plants too: where that
 * is nothing over bare ground no thicket grows (gen/vegetation/wood-edge.js). rise: the highest return .4 to 4.6 m up, in decimetres, plants
 * too: the shrubs and small trees of a front yard (gen/vegetation/front-yard.js). high: what stands 3.4 to 30 m high, wires left out as far as the
 * survey names them: where that is nothing stands no tree (gen/vegetation/fuse.js); top: the highest return from brush and small trees (1 to 9 m),
 * in decimetres. {bounds, step, cols, rows, car, tall, bare, brush, rise, high, top}
 */
// Reuse one footprint lookup per point for roof membership, the exterior
// survey and parking evidence. Only the vehicle layers leave this worker.
export function surveyCells(points,box,footprints,profile,buildings,bounds) {
  const [w,n,e,s]=box,cols=Math.ceil(e-w),rows=Math.ceil(s-n);
  const layer=()=>new Uint8Array(cols*rows),car=layer(),tall=layer(),bare=layer(),brush=layer(),rise=layer(),high=layer(),top=layer();
  const members=buildings.map(()=>[]),ledges=ledgeGrid(buildings,box);
  const [left,north,right,south]=bounds;
  let inside=0;
  for (let i=0;i<points.n;i++) {
    const x=points.x[i],z=points.z[i],at=footprints.at(x,z);
    if (x>=left && x<right && z>=north && z<south) inside++;
    if (at>=0) {members[at].push(i);continue;}
    const h=points.hag[i],c=points.cls[i];
    if (!(h<30)) continue;
    const k=Math.floor(x-w),j=Math.floor(z-n);
    if (k<0 || j<0 || k>=cols || j>=rows) continue;
    const o=j*cols+k;
    if (h>=3.4 && !(c>=13 && c<=16) && high[o]<255) high[o]++;
    if (h>=1 && h<9 && !(c>=13 && c<=16)) top[o]=Math.max(top[o],Math.round(h*10));
    if (!(h<4.6 || ledges && h<=6)) continue;
    if (h>=1 && h<3.4 && brush[o]<255) brush[o]++;
    if (h>=.4 && h<4.6) rise[o]=Math.max(rise[o],Math.round(h*10));
    if (profile.vegetation && c>=3 && c<=5) continue;
    if (ledges && h>=3 && (c<2 || c===6)) ledges.data[o]=Math.max(ledges.data[o],Math.round(h*10));
    if (h<.35) {if (bare[o]<255) bare[o]++;}
    else if (h>=.8 && h<=2.4) {if (car[o]<255) car[o]++;}
    else if (h>=2.8 && h<4.6) {if (tall[o]<255) tall[o]++;}
  }
  return {vehicles:{bounds:box,step:1,cols,rows,car,tall,bare,brush,rise,high,top},members,ledges,inside};
}
