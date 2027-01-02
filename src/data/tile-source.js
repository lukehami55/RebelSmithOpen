// Everything a generator may read about one tile. See docs/ARCHITECTURE.md.
import {MapSource} from './sources.js';
import {ElevationSource} from './elevation.js';
import {ImagerySource,imagerySampler,BLOCK} from './imagery.js';
import {ElevationBlocks,blockSampler} from './elevation-blocks.js';
import {loadVectors} from './vectors.js';
import {netHint} from './net.js';
import {homesIn,housingFor} from './housing.js';
import {awaited,wantedSoon} from './hurry.js';
import {assumeLanes,densityAlong,readRoads,readingStretch} from '../gen/roads/network.js';
import {sightPlaces} from '../gen/roads/passing.js';
import {structureBoxes} from '../gen/roads/structures.js';
import {venueAsks} from '../gen/venues/find.js';
import {computeWorldOrigin,geoBounds,toGeo} from './geography.js';
import {regionAt} from '../core/region.js';
import {hashPoint} from '../core/rng.js';
import {CropSource} from './crop-data.js';
import {RoadFacts,addSurveyed} from './road-facts.js';
import {applyTunnelFacts} from './roads.js';
import {FeatureSource,createEvidence} from '../world/feature-evidence.js';
import {loadExposure} from '../gen/water/exposure.js';
import {freshBays,loadStill} from '../gen/water/still.js';
import {dropLots} from '../gen/ground/hillside.js';
import {FINE_REACH,fineIn,readFine,steps} from './survey-fine.js';

export const TILE=256, HALO=64, DEM_STEP=2;
const PATIENCE=1000,AGAIN=15000; // ms the lines of an open road wait for ground past the window; of a tile made again
export const tileBounds=(tx,tz)=>[tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE];

/**
 * The photographs a tile is still owed, by kind and number of blocks: ['photographs: mosaic 1, stand-in 2'], or [] where each is the one
 * every visit should read. Each kind is named, for a street read from the blurred mosaic is another street than one read from the next
 * service's photograph: the tile made again with that is the better one (world/map-outage.js).
 */
export function photosOwed(images,lost=0) {
  const n={none:lost};
  for (const b of images) if (b?.late || b?.standin) {const k=b.late?'in a hurry':b.source==='basemap'?'mosaic':b.source==='naip without infrared'?'no infrared':'stand-in';n[k]=(n[k] ?? 0)+1;}
  const kinds=Object.entries(n).filter(([,c])=>c).map(([k,c])=>`${k} ${c}`);
  return kinds.length?[`photographs: ${kinds.join(', ')}`]:[];
}

/** Bilinear lattice sampler. The lattice is globally aligned, so neighbours agree on shared edges. */
export function latticeSampler({bounds:[w,n],side,step,heights}) {
  return (x,z)=>{
    const u=Math.min(side-1.0001,Math.max(0,(x-w)/step)),v=Math.min(side-1.0001,Math.max(0,(z-n)/step));
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*side+i;
    return (heights[o]*(1-a)+heights[o+1]*a)*(1-b)+(heights[o+side]*(1-a)+heights[o+side+1]*a)*b;
  };
}

export class TileSource {
  constructor({onBytes=()=>{}}={}) {
    this.map=new MapSource(onBytes);
    this.elevation=new ElevationBlocks(new ElevationSource(onBytes));
    this.imagery=new ImagerySource();
    this.features=new FeatureSource(this.map,this.imagery);
    this.crops=new CropSource(this.map,this.imagery,this.features);
    this.roadFacts=new RoadFacts();
  }

  /** The street map of a tile alone, as firstLanes (gen/roads/first-lanes.js) reads it. */
  async streets(tx,tz,origin,signal) {
    const bounds=tileBounds(tx,tz),padded=[bounds[0]-HALO,bounds[1]-HALO,bounds[2]+HALO,bounds[3]+HALO];
    const [vectors,housing]=await Promise.all([loadVectors(this.map,bounds,padded,origin,geoBounds(padded,origin),{signal,count(){},forGeo:geoBounds(bounds,origin)}),homesIn(housingFor(padded,origin,signal),signal).catch(()=>null)]);
    if ((await this.roadFacts.join(vectors.roads,origin,signal)).includes('road facts')) assumeLanes(vectors.roads,vectors.nearBuildings);
    const [lat,lon]=toGeo((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2,origin);
    return {key:`${tx},${tz}`,tx,tz,bounds,padded,origin,vectors,housing,region:regionAt(lat,lon),decisions:{}};
  }

  /** early(partial): called once streets and ground are known, while pictures are still on the way. again: the tile stands already, made without something (world/mend.js). */
  async load(tx,tz,origin,signal,{early=null,allow=false,markets=false,again=false}={}) {
    const bounds=tileBounds(tx,tz),padded=[bounds[0]-HALO,bounds[1]-HALO,bounds[2]+HALO,bounds[3]+HALO];
    const geo=geoBounds(bounds,origin),context={signal,count(){},allow,markets,forGeo:geo},began=performance.now(),took={};
    // Which source the tile waited for.
    const lap=(name,job)=>job.then(v=>{took[name]=Math.round(performance.now()-began);return v;});
    const side=(TILE+2*HALO)/DEM_STEP+1;
    const blocks=new Map(),lost=new Set(),want=(bx,bz)=>{
      const key=`${bx},${bz}`;
      if (blocks.has(key)) return;
      netHint(this.imagery.geoOf(bx,bz,origin),geo);
      // Imagery is evidence only: a block that cannot be had is no reason to fail the tile (rules 2 and 3).
      // null: there is none; thrown: unsettled, so the tile is made again out of sight.
      const job=this.imagery.block(bx,bz,origin,signal,{again,box:bounds}).catch(()=>{signal.throwIfAborted();lost.add(key);return null;});
      job.catch(()=>{}); // a cancelled tile may never await it
      blocks.set(key,job);
    };
    for (let bz=Math.floor(padded[1]/BLOCK);bz<=Math.floor((padded[3]-.01)/BLOCK);bz++)
      for (let bx=Math.floor(padded[0]/BLOCK);bx<=Math.floor((padded[2]-.01)/BLOCK);bx++) want(bx,bz);
    let homesLost=false,exposureLost=false;
    const homes=lap('homes',housingFor(padded,origin,signal));
    homes.catch(()=>{});
    // The facts of the streets here are asked for at once: which map tile each street reads is known only once the map is.
    this.roadFacts.ahead(geo,signal).catch(()=>{});
    const started=this.features.start(padded,origin,signal);
    started.catch(()=>{});
    const [vectors,terrain]=await Promise.all([
      lap('maps',loadVectors(this.map,bounds,padded,origin,geoBounds(padded,origin),context)),
      lap('elevation',this.elevation.window(padded,origin,side,signal,allow)),
    ]);
    // A roof crossing an edge must be read whole by either side, including the neighbour's part.
    for (const {box:[w,n,e,s]} of vectors.nearBuildings) for (let bz=Math.floor(n/BLOCK);bz<=Math.floor(s/BLOCK);bz++) for (let bx=Math.floor(w/BLOCK);bx<=Math.floor(e/BLOCK);bx++) want(bx,bz);
    // A lot is planned whole from the photograph over all of it (gen/ground/lots/grid.js): every tile it reaches holds that photograph.
    // So is a parking aisle or drive whose rows are read whole along it.
    // Parking aisles side by side are read as one lot, which may reach further than the window.
    for (const {cls,service,box:[w,n,e,s]} of vectors.roads) if (cls==='service' && service!=='driveway' && e-w<420 && s-n<420 && (m=>w<padded[2]+m && e>padded[0]-m && n<padded[3]+m && s>padded[1]-m)(service==='parking_aisle'?300:20)) for (let bz=Math.floor((n-12)/BLOCK);bz<=Math.floor((s+12)/BLOCK);bz++) for (let bx=Math.floor((w-12)/BLOCK);bx<=Math.floor((e+12)/BLOCK);bx++) want(bx,bz);
    for (const {box:[w,n,e,s]} of vectors.parkingFar ?? []) if (e-w<720 && s-n<720 && w<padded[2] && e>padded[0] && n<padded[3] && s>padded[1]) for (let bz=Math.floor(n/BLOCK);bz<=Math.floor(s/BLOCK);bz++) for (let bx=Math.floor(w/BLOCK);bx<=Math.floor(e/BLOCK);bx++) want(bx,bz);
    // Streets are read at their middle, which can lie in the next block.
    for (const road of readRoads(vectors.roads,padded)) if (road.cls!=='service') for (const [x,z] of readingStretch(road.read ?? road.points)) want(Math.floor(x/BLOCK),Math.floor(z/BLOCK));
    const lattice={bounds:padded,side,step:DEM_STEP,heights:terrain.heights};
    freshBays(vectors.water,lattice);
    early?.({bounds,origin,vectors,crops:this.crops,rawHeight:latticeSampler(lattice),lattice});
    // Whether a step is a wall or a bank (gen/walls): an extra. It has until all the evidence is read (settle, below); without it nothing is walled, and the tile is made again.
    const reach=bounds.map((v,i)=>i<2?v-FINE_REACH:v+FINE_REACH),fine=steps(lattice,vectors,reach)?readFine(this.elevation.survey,terrain.source,reach,origin,signal):Promise.resolve(null);
    fine.catch(()=>{});
    // Lanes, widths and traffic: an extra, settled once per map tile; its wait overlaps the photographs'.
    // Static files (assets/roads): the same every visit. Unread, the tile is made on what its streets' class says and made again later.
    const factsLost=new Set();
    const facts=Promise.all([this.roadFacts.join(vectors.roads,origin,signal).then(lost=>{for (const n of lost) factsLost.add(n);if (lost.includes('road facts')) assumeLanes(vectors.roads,vectors.nearBuildings);applyTunnelFacts(vectors,latticeSampler(lattice));}),this.roadFacts.points(geoBounds(padded.map((v,i)=>i<2?v-64:v+64),origin),origin,signal).then(p=>{vectors.surveyed=p;addSurveyed(vectors,p.nodes);})])
      .catch(error=>{signal.throwIfAborted();factsLost.add('road facts');return null;});
    facts.catch(()=>{}); // cancelled while the spans are read, nobody awaits it
    const exposure=loadExposure(vectors,bounds,origin,signal).catch(error=>{signal.throwIfAborted();if (!allow) throw error;exposureLost=true;return null;});
    exposure.catch(()=>{});
    const gathering=this.features.gather({vectors,padded,origin,started,signal}).catch(error=>{signal.throwIfAborted();if (!allow) throw error;return {coarse:new Map(),shapes:new Map(),around:null,lost:true};});
    gathering.catch(()=>{});
    const still=gathering.then(f=>loadStill(vectors,f.shapes,padded,origin,signal,this.elevation.survey));
    still.catch(()=>{});
    // A deck is graded from abutment to abutment, so the ground under the whole of it is read.
    // How far a driver sees along an open road says where it may be passed on (gen/roads/passing.js), which takes ground from past the
    // window. Nothing waits for it here: the lines are painted late, and take the ground that is known by then (sight, below).
    const places=sightPlaces(vectors.roads,padded,road=>densityAlong(readingStretch(road.read ?? road.points),vectors.built)<.6);
    const seen=places.length?this.elevation.under(places,origin,signal,allow):null;
    // So is the ground under a whole stadium, which one tile builds.
    const spans=[padded,...venueAsks({vectors,bounds}).map(v=>v.box),...structureBoxes([...vectors.roads,...vectors.rails,...vectors.paths],padded).map(box=>box.map((v,i)=>i<2?v-44:v+44))];
    for (const box of spans) for (const [sx,sz] of this.elevation.sheetsUnder(box)) netHint(this.elevation.geoOf(sx,sz,origin),geo);
    const under=(await lap('spans',Promise.all(spans.map(box=>this.elevation.cover(box,origin,signal,allow))))).flat(),far=blockSampler([...new Set(under)]);
    dropLots(vectors,far);
    await lap('facts',facts);
    const images=await lap('photos',Promise.all(blocks.values())),imagery=imagerySampler(images),features=await lap('features',gathering);
    const dem={bounds:padded,side,step:DEM_STEP,heights:terrain.heights,source:terrain.source,errors:terrain.errors,missing:terrain.missing,fine:null};
    const [lat,lon]=toGeo((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2,origin);
    const sight=seen && (()=>Promise.race([seen.done.then(()=>seen.lost),new Promise(done=>setTimeout(done,again?AGAIN:PATIENCE,true))]).then(late=>{
      if (late) degraded.push('ground along the road');
      return blockSampler([...new Set([...under,...seen.all])]);
    }));
    // What was made without a source that did not answer, or on another in its place: it is made again, out of sight, when the source
    // does. Where the right photograph is not to be had at all it is not: made again, it would read the same (lacks says so).
    const [water]=await Promise.all([still,exposure]);
    const housing=await homesIn(homes,signal,{near:()=>wantedSoon(`${tx},${tz}`,bounds),again}).catch(()=>{signal.throwIfAborted();homesLost=true;return null;});
    const degraded=[...vectors.errors,...(homesLost?['homes table']:[]),...(exposureLost?['water exposure']:[]),...factsLost,...(terrain.late?['elevation in a hurry']:[]),...photosOwed(images,lost.size),...(water.lost?['water levels']:[]),...(features.lost?['photo mosaic']:[])];
    const lacks=[...new Set(images.map(b=>!b?'photographs (none)':b.degraded && !b.standin && !b.late?'photographs (mosaic)':'').filter(Boolean))];
    // Called before anything is built, when nothing else is waited for.
    const settle=async()=>{
      dem.fine=await fineIn(fine,signal,{now:awaited,near:()=>wantedSoon(`${tx},${tz}`,bounds),again}).catch(()=>{signal.throwIfAborted();degraded.push('1 m survey');return null;});
    };
    return {key:`${tx},${tz}`,tx,tz,took,settle,degraded,lacks,photos:[...new Set(images.map(b=>b?`${b.source} ${b.from}`:'none'))].join(' '),bounds,padded,origin,seed:hashPoint((tx+(origin.tile0?.[0] ?? 0))*64,(tz+(origin.tile0?.[1] ?? 0))*64,7),region:regionAt(lat,lon,terrain.heights[(side*side-1)/2]),
      vectors,crops:this.crops,dem,rawHeight:latticeSampler(dem),far,sight,imageryBlock:images.find(b=>b?.key===`${Math.floor(tx*TILE/BLOCK)},${Math.floor(tz*TILE/BLOCK)}`) ?? null,
      imageBlocks:images,imagery,evidence:createEvidence({imagery,...features,height:far}),decisions:{},exposure:await exposure,still:water,housing};
  }
}

export {computeWorldOrigin};
