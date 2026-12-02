import {MapSource} from './sources.js';
import {ElevationSource} from './elevation.js';
import {fetchNAIP,inferPavement,pixelSampler} from './refinement.js';
import {interpretVegetation,vegetationContext} from './canopy.js';
import {inferGroundFinish,inferSubstrateFinish} from './ground-finish.js';
import {inferRoofFinishes,inferRoofRidges} from './roof-evidence.js';
import {inferRecreationSurfaces} from './surface-evidence.js';
import {inferParkingMarkings} from './parking-marking-evidence.js';
import {inferParkingIslands} from './parking-evidence.js';
import {prepareRoads} from './roads.js';
import {compileCourtPlans} from './recreation-plan.js';
import {inferCourtAprons,inferCourtEndScreens,inferCourtFinishes} from './court-finish.js';
import {inferPlaygroundPlacement} from './playground-evidence.js';
import {adaptiveTerrainIndexBands} from './terrain-detail.js';
import {cornEvidence} from './crop-data.js';

const active=new Map();
const aerialQueue=[];
let aerialJobs=0;

function settleAerial(job) {
  job.aerialDone=true;
  if (job.baseDone && active.get(job.id)===job) active.delete(job.id);
}
function pumpAerial() {
  while (aerialJobs<2 && aerialQueue.length) {
    const job=aerialQueue.shift();
    if (job.context.signal.aborted) {settleAerial(job);continue;}
    aerialJobs++;
    refine(job).finally(()=>{
      aerialJobs--;
      settleAerial(job);
      pumpAerial();
    });
  }
}

function queueAerial(job) {
  if (!job || job.aerialQueued || job.context.signal.aborted) return;
  job.aerialQueued=true;
  aerialQueue.push(job);
  pumpAerial();
}

async function refine({id,vectorWork,bounds,origin,context}) {
  const imagery=fetchNAIP(bounds,origin,context);
  const cropSample=imagery.then(pixelSampler,()=>null);
  const crops=vectorWork.then(vectors=>cornEvidence(vectors,bounds,origin,context,cropSample)).then(corn=>{
    if (corn && !context.signal.aborted) postMessage({type:'crops',id,corn},[corn.cells.buffer]);
  }).catch(()=>{});
  try {
    const [crop,vectors]=await Promise.all([imagery,vectorWork]);
    context.signal.throwIfAborted();
    const result=inferPavement(vectors,bounds,crop);
    const sample=pixelSampler(crop);
    const location=vegetationContext(vectors,crop.bounds);
    const {canopies,clearTurf}=interpretVegetation(vectors,bounds,crop.bounds,sample,location);
    result.canopies=canopies;
    result.clearTurf=clearTurf;
    result.groundFinish=inferGroundFinish(vectors,bounds,crop.bounds,sample,location,canopies);
    result.substrateFinish=inferSubstrateFinish(vectors,bounds,crop.bounds,sample,location);
    result.surfaces=inferRecreationSurfaces(vectors,bounds,sample);
    result.playgrounds=inferPlaygroundPlacement(vectors,bounds,result.surfaces);
    result.parkingIslands=inferParkingIslands(vectors,bounds,sample);
    result.parkingMarkings=inferParkingMarkings(vectors,bounds,sample,result.parkingIslands);
    result.roofFinishes=inferRoofFinishes(vectors,bounds,sample);
    result.roofRidges=inferRoofRidges(vectors,bounds,sample);
    result.courtAprons=inferCourtAprons(vectors.courtPlans,bounds,sample);
    result.courtEndScreens=inferCourtEndScreens(result.courtAprons,sample);
    result.courtFinishes=inferCourtFinishes(vectors.courtPlans,bounds,sample);
    const transfer=[];
    if (clearTurf) transfer.push(clearTurf.mask.buffer);
    if (result.groundFinish) transfer.push(result.groundFinish.cells.buffer);
    if (result.substrateFinish) transfer.push(result.substrateFinish.cells.buffer);
    postMessage({type:'aerial',id,result},transfer);
  } catch (err) {
    if (!context.signal.aborted) postMessage({type:'aerial',id,error:err.message});
  } finally {
    await crops;
  }
}
let revision=0;
let map, elevation;
function newSources() {
  const current=revision;
  const count=(kind,bytes)=>postMessage({type:'bytes',revision:current,kind,bytes});
  map=new MapSource(count);
  elevation=new ElevationSource(count);
}
newSources();

async function load({id,bounds,origin,prefetch}) {
  const controller=new AbortController();
  const signal=controller.signal;
  const count=(kind,bytes)=>postMessage({type:'bytes',revision:Number(id.split(':')[0]),kind,bytes});
  const context={signal,count};
  const vectorWork=map.load(bounds,origin,context).then(vectors=>{
    vectors.roads=prepareRoads(vectors.roads);
    vectors.courtPlans=compileCourtPlans(vectors.courts);
    return vectors;
  });
  const job={id,vectorWork,bounds,origin,context,controller,baseDone:false,aerialDone:false};
  active.set(id,job);
  if (!prefetch) queueAerial(job);
  try {
    const [vectors,terrain]=await Promise.all([vectorWork,elevation.load(bounds,origin,context)]);
    if (signal.aborted) return;
    const terrainDetail=adaptiveTerrainIndexBands(terrain,vectors);
    postMessage({type:'base',id,vectors,terrain,terrainDetail},[terrain.heights.buffer,terrainDetail.indices.buffer]);
  } catch (err) {
    if (!signal.aborted) {
      postMessage({type:'failed',id,message:err.message});
      controller.abort();
      active.delete(id);
    }
  } finally {
    job.baseDone=true;
    if (job.aerialDone && active.get(id)===job) active.delete(id);
  }
}

self.onmessage=({data})=>{
  if (data.type === 'load') load(data);
  if (data.type === 'refine') queueAerial(active.get(data.id));
  if (data.type === 'cancel') {
    active.get(data.id)?.controller.abort();
    active.delete(data.id);
    const index=aerialQueue.findIndex(job=>job.id===data.id);
    if (index>=0) aerialQueue.splice(index,1);
  }
  if (data.type === 'reset') {
    for (const job of active.values()) job.controller.abort();
    active.clear();
    aerialQueue.length=0;
    revision++;
    newSources();
  }
};
