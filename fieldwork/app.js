import * as THREE from '../vendor/three.module.js';
import {createRendererWithFallback} from './renderer.js';
import {computeWorldOrigin, overlaps, searchAddress, surfaceHeight, toGeo, withinUsCoverage, wrapLongitude} from './geography.js';
import {ChunkStream,boundsFor,chunkAt,chunkKey} from './chunks.js';
import {createFlightMenu} from './flight-menu.js';
import {createGamepadInput,DRONE_SPRINT_MULTIPLIER} from './gamepad.js';
import {launchPhase} from './launch-area.js';
import {baseKits,groupLandmarks,refineParking,refineTransportation,refineVegetation,refineRecreation} from './scene-kits.js';
import {terrainMesh} from './mesh.js';
import {updateTreeDetail,visibleTreeDetail} from './tree-detail.js';
import {loadProceduralTreeArt,loadTreeArt} from './quality-trees.js';
import {flightContact,sweepDrone} from './flight-collision.js';
import {loadedSurfaceScans,tuneSurfaceDetail} from './quality-materials.js';
import {setTerrainDetail,terrainIndexBands} from './terrain-detail.js';
import {advanceTerrainHandoff,estimateTerrainContinuation,fullyMeasured,hasMeasuredNeighbor,startTerrainHandoff} from './terrain-continuity.js';
import {setWindowDetail} from './building-detail.js';
import {StandingWaterLevels} from './water-levels.js';
import {createGroundCover} from './ground-cover.js';
import {createCornCover} from './corn-cover.js';
import {buildTerrainFinish,showTerrainFinish} from './terrain-finish.js';
import {groundFinishNames,groundFinishSpacing,substrateFinishNames} from './ground-finish.js';
import {buildSurfaceFinishes,showSurfaceFinishes} from './surface-finish-kit.js';
import {buildPlaygroundDetails} from './playground-kit.js';
import {atmosphere,makeMaterials,treeAssets} from './materials.js';
import {fogColor,lightProfile,loadKitLighting,positionKitSun} from './kit-lighting.js';
import {createGeometryJobs} from './geometry-jobs.js';
import {splitBaseRoad} from './road-comparison.js';
import {restoreMeshes} from './mesh-packet.js';
import {createWaterReflection} from './water-reflection.js';
import {roadConnectionCounts} from './roads.js';
import {hasParkingEvidence} from './parking-layout.js';
import {addAuditMetadata,auditLink,auditPoseInCoverage,readAuditPose} from './visual-audit.js';

const $=id=>document.getElementById(id);
const all=selector=>[...document.querySelectorAll(selector)];
const places={
  zachary:{name:'Zachary Playfield',lat:45.0358835,lon:-93.4235244},
  plymouth:{name:'Plymouth Creek Playfield',lat:45.0228345,lon:-93.4638345},
  tulsa:{name:'Kendall-Whittier Park',lat:36.1538925,lon:-95.9536921},
};
const params=new URLSearchParams(location.search);
const viewport=$('viewport');
let graphics;
try {graphics=createRendererWithFallback($('scene'));}
catch (error) {
  $('gate-title').textContent='WebGL is unavailable';
  $('gate-detail').textContent='Enable hardware acceleration or try another browser.';
  $('gate-progress').hidden=true;
  $('gate-location').hidden=true;
  $('flight-menu-button').hidden=true;
  throw error;
}
const {renderer,canvas}=graphics;
const maxPixelRatio=Math.min(devicePixelRatio,1.65);
let pixelRatio=maxPixelRatio;
renderer.setPixelRatio(pixelRatio);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=lightProfile.exposure;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;

const scene=new THREE.Scene();
scene.fog=new THREE.Fog(fogColor,lightProfile.fogNear,965);
const camera=new THREE.PerspectiveCamera(59,1,.22,2550);
camera.rotation.order='YXZ';
const sky=atmosphere();
scene.add(sky);
let kitLightingState='Loading';
loadKitLighting(renderer,scene).then(()=>{kitLightingState='Active';dirty();}).catch(error=>{
  kitLightingState=error.message;
});
const hemi=new THREE.HemisphereLight(...lightProfile.hemisphere);
const sun=new THREE.DirectionalLight(...lightProfile.sun);
sun.castShadow=true;
sun.shadow.mapSize.set(1536,1536);
sun.shadow.camera.left=-187;
sun.shadow.camera.right=187;
sun.shadow.camera.top=187;
sun.shadow.camera.bottom=-187;
sun.shadow.camera.near=20;
sun.shadow.camera.far=1600;
Object.assign(sun.shadow,lightProfile.shadow);
scene.add(hemi,sun,sun.target);
const models=treeAssets(), materials=makeMaterials();
const rampMaterial=source=>{
  const material=source.clone();
  material.onBeforeCompile=source.onBeforeCompile;
  material.customProgramCacheKey=source.customProgramCacheKey;
  material.alphaHash=true;
  return material;
};
const analysisColor=new THREE.MeshBasicMaterial({color:'#ffc073',side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
const meshMaterials={...materials,analysis:analysisColor};
const geometryJobs=createGeometryJobs(()=>new Worker(new URL('./geometry.worker.js',import.meta.url),{type:'module'}));
const shared=new Set(models.flatMap(m=>[m.canopy,m.canopyMid,m.canopyFar,m.trunk,m.trunkMid,m.trunkFar]));
let treeArtPending=true;
const treeArtDeadline=performance.now()+1400;
let worldTreeModels;
loadProceduralTreeArt(models).catch(()=>loadTreeArt(models)).then(forms=>{
  for (const {index,tiers,treeBounds} of forms) {
    const asset=models[index];
    asset.qualityTiers=tiers;
    asset.qualityBounds=asset.bounds.clone().union(treeBounds);
    for (const tier of tiers) for (const {geometry} of tier) shared.add(geometry);
  }
}).finally(()=>{treeArtPending=false;});
const root=new THREE.Group();
scene.add(root);
const groundCover=createGroundCover();
const cornCover=createCornCover();
scene.add(groundCover.group,cornCover.group);
const waterReflection=createWaterReflection(renderer,scene,sky,groundCover.group,materials.water.uniforms);
const motion=new THREE.Vector3(), altitudeStep=new THREE.Vector3();
let lastFlightContact=null;
const keys=new Set();
const gate=$('world-gate');
const controller=createGamepadInput();
const menu=createFlightMenu(canvas,()=>keys.clear());
const tasks=[];
const aerialTasks=[];
let aerialTurn=false;
const fades=new Set();
const terrainReady=new Map();
let measuredDatum=false, continuityDirty=false, continuityQueue=[];
const continuations=new Map(), terrainHandoffs=new Map();
let continuityWindow='';
const continuationCover={land:[],woods:[]};
const waterLevels=new StandingWaterLevels();
const worker=new Worker(new URL('./data.worker.js',import.meta.url),{type:'module'});
let started=performance.now(), origin, mode='flyover', comparison='refined', yaw=0, pitch=0, eyeTarget=false;
let initialized=false, launchKeys=[], lastStats=0, lastFrame=0, shadowDirty=true, shadowRenderedAt=-Infinity, searchController;
let frameEstimate=17, lastQuality=0, lastResolution=0, qualityRange=930;
let graphicsLost=false;
let drag=null;
let metric, raf=0;
const formatTime=ms=>ms == null ? '—' : `${(ms/1000).toFixed(2)} s`;
const bytesText=bytes=>bytes<1024 ? `${bytes} B` : bytes<1048576 ? `${(bytes/1024).toFixed(1)} KiB` : `${(bytes/1048576).toFixed(2)} MiB`;

const stream=new ChunkStream(worker,null,{
  base:(data,item)=>{
    item.missingTerrain=data.terrain.missing===data.terrain.heights.length;
    continuityDirty=true;
    if (item.missingTerrain && !data.vectors.sources.length) {
      item.failed=true;
      metric.issues.add('Neither terrain nor mapped features could be loaded for a nearby chunk.');
      return;
    }
    tasks.push({item,data,step:0});
  },
  aerial:(data,item)=>{
    if (data.error) {
      item.aerial='unavailable';
      metric.issues.add(`NAIP: ${data.error}`);
    } else {
      item.aerial='interpreted';
      item.inference=data.result;
      if (item.terrainWithheld) {item.aerialApplied=true;return;}
      const evidence=data.result;
      const steps=[evidence.roads.length && ['aerial roads',installAerialRoads],
        (evidence.canopies?.length || evidence.clearTurf) && ['aerial vegetation',installAerialVegetation],
        (evidence.groundFinish || evidence.substrateFinish) && ['aerial terrain finish',installAerialTerrainFinish],
        (evidence.surfaces?.length || evidence.courtAprons?.length) && ['aerial ground',installAerialGround],
        evidence.playgrounds?.length && ['aerial playgrounds',installAerialPlaygrounds],
        (evidence.parkingIslands?.length || evidence.parkingMarkings?.length) && ['aerial parking',installAerialParking],
        evidence.roofRidges?.length && ['aerial roof forms',installAerialRoofForms],
        evidence.roofFinishes?.length && ['aerial roofs',installAerialRoofs],
        evidence.courtFinishes?.length && ['aerial court finishes',installAerialCourtFinishes]].filter(Boolean);
      if (steps.length) aerialTasks.push({item,steps,index:0});
      else item.aerialApplied=true;
    }
  },
  crops:({corn},item)=>{item.corn=corn;},
  bytes:({kind,bytes})=>{metric.bytes[kind]=(metric.bytes[kind] ?? 0)+bytes;},
  error:(data,item)=>{
    metric.issues.add(data?.message ?? String(data));
    if (item) {item.failed=true;item.missingTerrain=true;continuityDirty=true;return;}
    if (!initialized) showGate('failed');
  },
  drop:item=>{
    terrainReady.delete(item.key);
    releaseContinuation(item.key);
    terrainHandoffs.delete(item.key);
    continuityDirty=true;
    geometryJobs.cancel(item.id);
    fades.delete(item);
    item.fadeMaterials?.forEach(m=>m.dispose());
    if (!item.group) return;
    item.group.traverse(m=>{
      if (m.geometry && !shared.has(m.geometry)) m.geometry.dispose();
      if (m.isInstancedMesh) m.dispose();
    });
    root.remove(item.group);
    shadowDirty=true;
  },
});

function ground(x,z) {
  const key=chunkKey(...chunkAt(x,z));
  const tile=terrainReady.get(key) ?? continuations.get(key)?.terrain;
  return tile ? surfaceHeight(tile,x,z) : null;
}

function releaseContinuation(key) {
  const entry=continuations.get(key);
  if (!entry) return;
  root.remove(entry.mesh);
  entry.mesh.geometry.dispose();
  continuations.delete(key);
}

function installTerrain(item,now) {
  const {key,terrain,terrainMesh:mesh}=item;
  const estimate=continuations.get(key)?.terrain;
  releaseContinuation(key);
  if (initialized && estimate) {
    const position=mesh.geometry.attributes.position;
    const handoff=startTerrainHandoff(estimate,terrain,position.array,now);
    mesh.frustumCulled=false;
    position.setUsage(THREE.DynamicDrawUsage);
    position.needsUpdate=true;
    terrainHandoffs.set(key,{mesh,handoff});
    terrainReady.set(key,handoff.display);
  } else terrainReady.set(key,terrain);
  continuityDirty=true;
  if (!initialized && key===launchKeys[0]) setView(mode,true);
}

function updateTerrainHandoffs(now) {
  const changed=terrainHandoffs.size>0;
  for (const [key,{mesh,handoff}] of terrainHandoffs) {
    const settled=advanceTerrainHandoff(handoff,now);
    mesh.geometry.attributes.position.needsUpdate=true;
    if (!settled) continue;
    mesh.geometry.boundingSphere=null;
    mesh.frustumCulled=true;
    terrainReady.set(key,handoff.survey);
    terrainHandoffs.delete(key);
    continuityDirty=true;
  }
  return changed;
}

function updateTerrainContinuity() {
  const wantedKeys=initialized ? [...stream.wanted.keys()].join('|') : '';
  if (continuityDirty || wantedKeys!==continuityWindow) {
    continuityWindow=wantedKeys;
    continuityDirty=false;
    const items=[...stream.chunks.values()];
    const known=items.filter(item=>fullyMeasured(item.terrain) && item.terrainMesh && !terrainHandoffs.has(item.key));
    const measured=known.map(item=>item.terrain);
    const signature=known.map(item=>item.id).sort().join('|');
    measuredDatum ||= measured.length>0;
    const targets=new Map();
    for (const item of items) {
      if (!item.missingTerrain || !measuredDatum) continue;
      item.terrainWithheld=true;
      terrainReady.delete(item.key);
      if (item.group?.visible) {item.group.visible=false;shadowDirty=true;}
      targets.set(item.key,item.bounds);
    }
    if (initialized && measured.length) {
      for (const [key,[cx,cz]] of stream.wanted) {
        if (!terrainReady.has(key) && !targets.has(key)) targets.set(key,boundsFor(cx,cz));
      }
    }
    for (const [key,bounds] of targets) if (!hasMeasuredNeighbor(bounds,measured)) targets.delete(key);
    for (const key of continuations.keys()) if (!targets.has(key)) releaseContinuation(key);
    continuityQueue=Array.from(targets,([key,bounds])=>({key,bounds,signature,measured}))
      .filter(({key})=>continuations.get(key)?.signature!==signature);
  }
  const {x,y,z}=camera.position;
  let index=-1, nearest=Infinity;
  for (const [i,{key,bounds:[w,n,e,s]}] of continuityQueue.entries()) {
    const gap=Math.hypot(Math.max(w-x,0,x-e),Math.max(n-z,0,z-s));
    if (gap>=nearest || gap>200 && !stream.chunks.get(key)?.missingTerrain) continue;
    index=i;
    nearest=gap;
  }
  if (index<0) return false;
  const [{key,bounds,measured,signature}]=continuityQueue.splice(index,1);
  const terrain=estimateTerrainContinuation(bounds,measured);
  if (!terrain) return false;
  releaseContinuation(key);
  const mesh=terrainMesh(terrain,materials.terrain,continuationCover,terrainIndexBands(terrain.side));
  const gap=Math.hypot(nearest,Math.max(0,y-surfaceHeight(terrain,x,z)));
  setTerrainDetail(mesh,gap,.65);
  root.add(mesh);
  continuations.set(key,{terrain,mesh,signature});
  if (!initialized && key===launchKeys[0]) setView(mode,true);
  return true;
}

function dirty() {
  shadowDirty=true;
}

function setView(view, reposition=false) {
  mode=view;
  eyeTarget=false;
  if (reposition || view==='flyover') {
    camera.position.x=118;
    camera.position.z=146;
    yaw=.61;
    pitch=-.45;
  }
  if (view==='flyover') camera.position.y=(ground(camera.position.x,camera.position.z) ?? 0)+106;
  if (view==='overhead') {
    if (reposition) {camera.position.x=0;camera.position.z=0;}
    camera.position.y=(ground(camera.position.x,camera.position.z) ?? 0)+290;
    yaw=0;
    pitch=-Math.PI/2+.001;
  }
  if (view==='eye') {
    eyeTarget=true;
    if (Math.abs(pitch)>.18) pitch=-.045;
  }
  for (const id of ['flyover','eye','overhead']) $(id).setAttribute('aria-pressed',String(id===view));
  dirty();
}

const gateMessages={
  building:['Building your location…','Preparing terrain and aerial detail.'],
  'no-imagery':['Aerial imagery unavailable','Usable NAIP imagery could not be loaded for this starting area. You can open the map-only view.'],
  'no-features':['No reliable aerial detail','NAIP imagery was available, but it did not reveal features we could rebuild confidently. You can open the map-only view.'],
  delayed:['Aerial detail is still loading','You can open the map-only view now. Reconstruction will continue in the background.'],
  failed:['This location could not be built','The starting terrain could not be loaded. Choose another location or try this one again.'],
};

function showGate(phase) {
  const estimated=phase.startsWith('flat-') && stream.chunks.get(launchKeys[0])?.terrainWithheld===true;
  if (gate.dataset.phase===phase && gate.dataset.estimated===String(estimated) && !gate.hidden) return;
  gate.hidden=false;
  gate.dataset.phase=phase;
  gate.dataset.estimated=String(estimated);
  const flat=phase.startsWith('flat-');
  const aerial=flat?phase.slice(5):phase;
  const [title,detail]=gateMessages[aerial] ?? [];
  $('gate-title').textContent=flat ? 'Measured elevation unavailable' : title;
  $('gate-detail').textContent=flat ?
    `The viewer can open with ${estimated?'incomplete terrain coverage':'flat ground'}. ${aerial==='ready'?'Aerial reconstruction is available.':detail}` : detail;
  $('gate-progress').hidden=phase!=='building';
  $('open-map-only').hidden=!flat && !['no-imagery','no-features','delayed'].includes(phase);
  $('open-map-only').textContent=estimated ? 'Continue with estimated ground' : flat ? 'Continue on flat ground' : 'Open map-only view';
  canvas.inert=true;
  if (phase!=='building' && !menu.opened) gate.querySelector('button:not([hidden])')?.focus({preventScroll:true});
}

// A landmark opening uses nearby mapped courts and park context to frame
// the same local geometry that is available during ordinary flight.
function frameNearbyTower() {
  const item=stream.chunks.get(launchKeys[0]);
  const vectors=item?.data?.vectors;
  const tower=item?.renderedLandmarks?.find(f=>f.kind==='water_tower' && f.tankDiameter);
  if (!tower || !vectors) return;
  const [x,z]=tower.anchor ?? [(tower.box[0]+tower.box[2])*.5,(tower.box[1]+tower.box[3])*.5];
  const nearby=(vectors.courtPlans ?? []).map(p=>p.center).filter(([a,b])=>Math.hypot(a-x,b-z)<165);
  if (nearby.length<2) return;
  const average=axis=>nearby.reduce((sum,p)=>sum+p[axis],0)/nearby.length;
  const tx=average(0),tz=average(1),range=Math.hypot(x-tx,z-tz);
  if (range<20) return;
  const dx=(x-tx)/range,dz=(z-tz)/range;
  const setback=Math.max(36,Math.min(63,tower.tankDiameter*1.78));
  const px=x+((dx+dz)*Math.SQRT1_2)*setback,pz=z+((dz-dx)*Math.SQRT1_2)*setback;
  const grade=ground(px,pz);
  if (grade==null) return;
  const targetX=tx-dx*23,targetZ=tz-dz*23;
  const y=Math.max(grade+46,(ground(x,z) ?? grade)+tower.height+14);
  camera.position.set(px,y,pz);
  yaw=Math.atan2(px-targetX,pz-targetZ);
  pitch=Math.min(-.51,Math.atan2((ground(targetX,targetZ) ?? grade)-y,Math.hypot(px-targetX,pz-targetZ)));
}

let replayAudit=null, pendingAudit=null;

function openFlight() {
  if (initialized || !stream.chunks.get(launchKeys[0])?.complete) return;
  if (replayAudit) {
    const {x,z,height,heading,pitch:angle}=replayAudit;
    camera.position.set(x,(ground(x,z) ?? 0)+height,z);
    yaw=heading;
    pitch=angle;
    camera.rotation.set(pitch,yaw,0,'YXZ');
    replayAudit=null;
  } else if (params.get('view')==='landmark') frameNearbyTower();
  initialized=true;
  metric.first=performance.now()-started;
  gate.hidden=true;
  canvas.inert=false;
  if (!menu.opened) canvas.focus({preventScroll:true});
  shadowDirty=true;
}

function updateLaunch(now) {
  if (initialized || gate.dataset.phase==='failed') return;
  const phase=launchPhase(launchKeys.map(key=>stream.chunks.get(key)),now-started);
  if (phase==='ready') openFlight();
  else showGate(phase);
}

$('open-map-only').addEventListener('click',openFlight);

function launch(place, preset='', audit=null) {
  worldTreeModels=undefined;
  searchController?.abort();
  menu.close();
  $('search-status').textContent='';
  $('results').hidden=true;
  $('search').querySelector('button').disabled=false;
  $('highlight').checked=false;
  origin=computeWorldOrigin(place.lat,place.lon,place.name);
  replayAudit=auditPoseInCoverage(audit,origin)?audit:null;
  pendingAudit?.reject(new Error('This location changed before the capture'));
  pendingAudit=null;
  comparison=replayAudit?.comparison ?? 'refined';
  for (const button of all('[data-layer]')) button.setAttribute('aria-pressed',String(button.dataset.layer===comparison));
  keys.clear();
  drag=null;
  tasks.length=0;
  aerialTasks.length=0;
  aerialTurn=false;
  fades.clear();
  started=performance.now();
  initialized=false;
  metric={first:null,refined:null,bytes:{vector:0,elevation:0,aerial:0},frames:[],longFrames:0,maxFrame:0,popIn:0,
    issues:new Set(),assemblyFrames:0,assemblyTotal:0,assemblyMax:0,assemblyPeak:null,
    workerBuilds:0,workerMax:0,workerPeak:null,workerFallbacks:0,viewFrames:0,shadowPasses:0};
  shadowRenderedAt=-Infinity;
  waterLevels.reset();
  waterReflection.reset();
  groundCover.reset();
  cornCover.reset();
  stream.reset(origin);
  for (const key of continuations.keys()) releaseContinuation(key);
  terrainHandoffs.clear();
  continuityWindow='';
  measuredDatum=false;
  continuityDirty=false;
  continuityQueue=[];
  setView('flyover',true);
  if (replayAudit) {
    camera.position.x=replayAudit.x;
    camera.position.z=replayAudit.z;
  }
  const [cx,cz]=chunkAt(camera.position.x,camera.position.z);
  launchKeys=[chunkKey(cx,cz),chunkKey(cx,cz-1),chunkKey(cx-1,cz)];
  $('location').textContent=place.name;
  $('coords').textContent=`${place.lat.toFixed(5)}, ${place.lon.toFixed(5).replace('-','−')}`;
  showGate('building');
  canvas.inert=true;
  all('[data-place]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.place===preset)));
  stream.update(camera.position.x,camera.position.z,{priority:launchKeys,now:started});
}

function shadowCaster(object) {
  return object.visible && (object.castShadow || object.children.some(shadowCaster));
}

function readMeshBuild(task,name) {
  const packet=task.meshJob.data;
  task.meshJob=null;
  if (packet.error) {
    metric.workerFallbacks++;
    metric.issues.add(`Background geometry ${name}: ${packet.error}`);
    return null;
  }
  metric.workerBuilds++;
  if (packet.elapsedMs>metric.workerMax) {
    metric.workerMax=packet.elapsedMs;
    metric.workerPeak=name;
  }
  return packet;
}

function readMeshRoles(packet) {
  const objects=restoreMeshes(packet.records,meshMaterials);
  const roles=Object.fromEntries(Object.entries(packet.roles ?? {}).map(([key,index])=>[key,objects[index] ?? null]));
  return {objects,...roles};
}

function readParkingLayouts(records,objects) {
  return new Map(records.map(([lotIndex,indices,counts])=>[lotIndex,{...counts,meshes:indices.map(i=>objects[i])}]));
}

function playgroundPayload(kind,{terrain,features}) {
  const landmarks=features.landmarks.filter(f=>f.kind==='playground' || f.profile==='play-equipment');
  const local=key=>(features[key] ?? []).filter(f=>landmarks.some(p=>overlaps(f.box,p.box,6+(f.width ?? 0)*.5)));
  return {kind,terrain,features:{landmarks,roads:local('roads'),buildings:local('buildings'),
    parking:local('parking'),courts:local('courts'),water:local('water')}};
}

function readPlaygroundPacket(packet) {
  const objects=restoreMeshes(packet.records,meshMaterials);
  const playgrounds=new Map(packet.details.map((record,i)=>[record.id,{record,mesh:objects[i]}]));
  return {objects,playgrounds};
}

function stageBase(now) {
  const position=tasks.findIndex(({item,meshJob,step})=>stream.chunks.get(item.key)!==item ||
    !terrainHandoffs.has(item.key) && (item.terrainWithheld || (!meshJob || meshJob.ready) &&
      (baseKits[step][0]!=='vegetation' || !treeArtPending || now>=treeArtDeadline)));
  if (position===-1) return false;
  const task=tasks[position];
  const {item,data}=task;
  if (stream.chunks.get(item.key)!==item) {tasks.splice(position,1);return false;}
  const {terrain,vectors}=data;
  if (!item.group) {
    if (item.missingTerrain && measuredDatum) item.terrainWithheld=true;
    item.group=new THREE.Group();
    item.terrain=terrain;
    item.data=data;
    const waterPlan=item.terrainWithheld?null:waterLevels.plan(vectors.water,terrain);
    item.kitInput={terrain,terrainDetail:data.terrainDetail,features:vectors,materials,models,waterPlan};
    root.add(item.group);
    item.group.visible=!item.terrainWithheld;
    for (const message of [...terrain.errors,...vectors.errors]) metric.issues.add(message);
  }
  if (item.terrainWithheld) {
    geometryJobs.cancel(item.id);
    item.complete=true;
    item.baseReadyMs=performance.now()-started;
    tasks.splice(position,1);
    return 'withheld terrain';
  }
  const [name,kit]=baseKits[task.step];
  if (name==='vegetation') {
    worldTreeModels ??= models.map(asset=>({...asset}));
    item.kitInput.models=worldTreeModels;
  }
  let result;
  const hasPlaygrounds=name==='playgrounds' && vectors.landmarks.some(f=>f.kind==='playground' || f.profile==='play-equipment');
  const hasLandmarks=name==='landmarks' && vectors.landmarks.length>0;
  if (name==='terrain') {
    if (!task.meshJob) {
      const {naturalGround,land,woods}=vectors;
      task.meshJob=geometryJobs.submit(item.id,{kind:name,terrain,terrainDetail:data.terrainDetail,
        features:data.terrainDetail?{naturalGround,land,woods}:vectors});
      return name;
    }
    const packet=readMeshBuild(task,name);
    if (packet) {
      result=readMeshRoles(packet);
      const mesh=result.terrainMesh;
      mesh.userData.terrainDetail=packet.details;
      mesh.geometry.setDrawRange(0,packet.details.ranges[0].count);
    }
  } else if (name==='buildings' && vectors.buildings.length) {
    if (!task.meshJob) {
      const {buildings,roads,courts,water,parking}=vectors;
      task.meshJob=geometryJobs.submit(item.id,{kind:name,terrain,features:{buildings,roads,courts,water,parking}});
      return name;
    }
    const packet=readMeshBuild(task,name);
    if (packet) {
      const {objects,roof}=readMeshRoles(packet);
      result={objects,roof,windowMeshes:objects.filter(mesh=>mesh.userData.windowDetail),...packet.details};
    }
  } else if (name==='recreation' && vectors.courtPlans.length) {
    if (!task.meshJob) {
      task.meshJob=geometryJobs.submit(item.id,{kind:name,terrain,features:{courtPlans:vectors.courtPlans}});
      return name;
    }
    const packet=readMeshBuild(task,name);
    if (packet) result={...readMeshRoles(packet),...packet.details};
  } else if (name==='surfaces' || name==='transportation' || hasPlaygrounds || hasLandmarks) {
    if (!task.meshJob) {
      const {parking,courts,courtPlans,water,roads,crossings,buildings,landmarks}=vectors;
      const waterPlan=item.kitInput.waterPlan;
      const shoreline=name==='surfaces' && water.length ? {
        buildings:buildings.map(({outer,holes,box})=>({outer,holes,box})),
        roads:roads.map(({stations,points,width,bridge})=>({points:stations ?? points,width,bridge})),
        landmarks:landmarks.filter(f=>f.profile==='deck' || ['seawall','retaining_wall','breakwater','beach','plaza'].includes(f.kind)),
        woods:vectors.woods,land:vectors.land,
      } : {};
      const payload=name==='surfaces' ? {features:{parking,courts,courtPlans,water,...shoreline},waterPlan} :
        hasLandmarks ? {features:{landmarks,water,roads,courts,buildings},waterPlan} :
          {features:{roads,rails:vectors.rails,crossings,buildings,water,parking,courts,
            landmarks:landmarks.filter(f=>f.profile==='deck' || f.profile==='barrier' ||
              ['traffic_signals','street_lamp','floodlight'].includes(f.kind))}};
      task.meshJob=geometryJobs.submit(item.id,hasPlaygrounds?playgroundPayload(name,item.kitInput):{kind:name,terrain,...payload});
      return name;
    }
    const packet=readMeshBuild(task,name);
    if (packet && hasPlaygrounds) {
      const {objects,playgrounds:basePlaygrounds}=readPlaygroundPacket(packet);
      result={objects,basePlaygrounds};
    } else if (packet && hasLandmarks) {
      const {objects}=readMeshRoles(packet);
      result=groupLandmarks(objects,packet.details.rendered,packet.details.withheld,packet.details.utilityContacts);
    } else if (packet) {
      result=readMeshRoles(packet);
      if (name==='transportation') {
        const {streetDetails,layouts}=packet.details;
        result.streetDetails=streetDetails;
        result.parkingLayouts=readParkingLayouts(layouts,result.objects);
      }
    }
  }
  result ??=task.iterator ?? kit(item.kitInput);
  if (result.next) {
    task.iterator=result;
    const step=result.next();
    if (!step.done) return name;
    task.iterator=null;
    result=step.value;
  }
  const {objects,...results}=result;
  if (objects.length) {
    const target=name==='playgrounds'?item.landmarkMesh:item.group;
    if (target!==item.group && !target.parent) item.group.add(target);
    target.add(...objects);
  }
  if (name==='surfaces') {
    item.waterMesh=objects.find(mesh=>mesh.material===materials.water);
    item.shoreBank=objects.find(mesh=>mesh.userData.shoreBank)?.userData.shoreBank;
  }
  Object.assign(item,results);
  if (results.parkingLayouts) item.activeParkingTurf=[...results.parkingLayouts.values()].flatMap(layout=>layout.turf);
  if (name==='buildings') item.baseBuildings=objects;
  if (results.streetDetails) item.junctionFootprints=results.streetDetails.flatMap(record=>record.footprints ?? []);
  if (name==='terrain') installTerrain(item,now);
  const loadFactor=THREE.MathUtils.clamp(26/frameEstimate,.6,1);
  for (const mesh of results.windowMeshes ?? []) setWindowDetail(mesh,camera.position,loadFactor);
  if (results.landmarkMesh) results.landmarkMesh.visible=$('show-landmarks').checked;
  task.step++;
  if (task.step===baseKits.length) {
    item.complete=true;
    item.baseReadyMs=performance.now()-started;
    if (initialized) metric.popIn++;
    tasks.splice(position,1);
  }
  if (item.group.visible && objects.some(shadowCaster)) shadowDirty=true;
  return name;
}

function stageAerial(now) {
  const position=aerialTasks.findIndex(({item,meshJob})=>item.failed || item.terrainWithheld || stream.chunks.get(item.key)!==item ||
    item.complete && (!meshJob || meshJob.ready));
  if (position===-1) return false;
  const task=aerialTasks[position], {item}=task;
  if (item.failed || stream.chunks.get(item.key)!==item) {
    aerialTasks.splice(position,1);
    return false;
  }
  if (item.terrainWithheld) {
    geometryJobs.cancel(item.id);
    item.aerialApplied=true;
    aerialTasks.splice(position,1);
    return 'withheld aerial detail';
  }
  const [name,install]=task.steps[task.index];
  let packet;
  if (name==='aerial roads' || name==='aerial parking' || name==='aerial playgrounds' || name==='aerial ground' ||
      name==='aerial roof forms') {
    if (!task.meshJob) {
      const {terrain,features:{roads,crossings,parking,landmarks,courtPlans}}=item.kitInput;
      let payload={kind:name,terrain};
      if (name==='aerial playgrounds') {
        const baseline=new Map(Array.from(item.basePlaygrounds,([id,{record}])=>[id,{record}]));
        payload={...playgroundPayload(name,item.kitInput),evidence:item.inference.playgrounds,baseline};
      } else if (name==='aerial ground') {
        const {surfaces,courtAprons,courtEndScreens}=item.inference;
        payload.features={courtPlans:courtAprons?.length ? courtPlans:[],landmarks:landmarks.filter(f=>f.kind==='fence' || f.kind==='playground'),
          roads:courtEndScreens?.length ? roads.map(({box,stations})=>({box,stations})):[]};
        payload.evidence={surfaces,courtAprons,courtEndScreens};
      } else if (name==='aerial roof forms') {
        const {buildings,courts,water,parking}=item.kitInput.features;
        Object.assign(payload,{features:{buildings,roads,courts,water,parking},evidence:item.inference.roofRidges});
      } else if (name==='aerial parking') {
        const {buildings,water,courts}=item.kitInput.features;
        payload.features={parking,roads,buildings,water,courts,
          landmarks:landmarks.filter(f=>f.kind==='street_lamp' || f.kind==='floodlight')};
        payload.evidence={islands:item.inference.parkingIslands ?? [],lines:item.inference.parkingMarkings ?? []};
      } else Object.assign(payload,{features:{roads,crossings,parking,landmarks:landmarks.filter(f=>f.kind==='traffic_signals')},evidence:item.inference.roads});
      task.meshJob=geometryJobs.submit(item.id,payload);
      return name;
    }
    packet=readMeshBuild(task,name);
  }
  const changed=install(item,now,packet);
  task.index++;
  if (changed) {
    item.refinementBuilt=true;
    metric.refined ??=performance.now()-started;
    showComparison(item);
  }
  if (task.index===task.steps.length) {
    aerialTasks.splice(position,1);
    item.aerialApplied=true;
  }
  return name;
}

function stageScene(now) {
  const begin=performance.now();
  let built;
  if (initialized) {
    // Give controls a render opportunity between mesh jobs. Alternate queues
    // when both are ready so a long run of new chunks cannot starve refinement.
    if (aerialTurn) {
      built=stageAerial(now);
      if (built) aerialTurn=false;
    }
    if (!built) {
      built=stageBase(now);
      if (built) aerialTurn=true;
      else if (!aerialTurn) built=stageAerial(now);
    }
  } else {
    const baseBuilt=stageBase(now);
    const aerialBuilt=stageAerial(now);
    built=[baseBuilt,aerialBuilt].filter(Boolean).join(' + ');
  }
  if (built) {
    const duration=performance.now()-begin;
    metric.assemblyFrames++;
    metric.assemblyTotal+=duration;
    if (duration>metric.assemblyMax) {
      metric.assemblyMax=duration;
      metric.assemblyPeak=built;
    }
  }
  for (const item of fades) {
    const blend=Math.min(1,(now-item.fadeStart)/360);
    item.refined.before.material.opacity=1-blend;
    item.refined.after.material.opacity=blend;
    if (blend<1) continue;
    finishFade(item);
  }
  return Boolean(built);
}

function installAerialRoads(item,now,packet) {
  let transport;
  if (!packet) transport=refineTransportation(item.kitInput,item.inference,analysisColor);
  else if (packet.roles) transport={...readMeshRoles(packet),changedRoads:packet.details};
  if (!transport) return false;
  transport.before=splitBaseRoad(item.baseRoad,transport.changedRoads);
  if (transport.before) item.group.add(transport.before);
  item.group.add(...transport.objects);
  item.refined=transport;
  if (transport.before && initialized && comparison==='refined') {
    item.fadeMaterials=[rampMaterial(materials.roads),rampMaterial(materials.roads)];
    [transport.before.material,transport.after.material]=item.fadeMaterials;
    item.fadeStart=now;
    fades.add(item);
  }
  return true;
}

function installAerialVegetation(item) {
  item.refinedTrees=refineVegetation(item.kitInput,item.inference);
  if (!item.refinedTrees) return false;
  item.group.add(item.refinedTrees);
  return true;
}

function installAerialTerrainFinish(item) {
  if (!item.terrainMesh) return false;
  item.terrainFinish=buildTerrainFinish(item.terrainMesh,item.inference.groundFinish,item.inference.substrateFinish);
  return true;
}

function installAerialGround(item,now,packet) {
  let group;
  if (!packet) group=refineRecreation(item.kitInput,item.inference);
  else if (packet.records.length) {
    group=new THREE.Group();
    group.add(...restoreMeshes(packet.records,meshMaterials));
    Object.assign(group.userData,packet.details);
  }
  if (!group) return false;
  item.refinedSurfaces=group;
  item.group.add(group);
  if (group.children.some(object=>object.castShadow)) shadowDirty=true;
  return true;
}

function installAerialParking(item,now,packet) {
  const {parkingIslands=[],parkingMarkings=[]}=item.inference;
  const evidence={islands:parkingIslands,lines:parkingMarkings};
  const result=packet ? readMeshRoles(packet) : refineParking(item.kitInput,evidence);
  let replaced=false;
  item.parkingMarkings=parkingMarkings.length;
  for (const [index,layout] of item.parkingLayouts ?? []) {
    layout.hasEvidence=hasParkingEvidence(item.kitInput.features.parking[index],evidence);
    replaced ||= layout.hasEvidence;
  }
  if (!result.objects.length && !replaced) return false;
  item.refinedParkingLayouts=packet?readParkingLayouts(packet.details,result.objects):result.layouts;
  item.refinedParking=new THREE.Group();
  item.refinedParking.add(...result.objects);
  item.group.add(item.refinedParking);
  if (result.objects.some(shadowCaster)) shadowDirty=true;
  return true;
}

function installAerialRoofForms(item,now,packet) {
  if (!packet) return false;
  const {roofDetails,roofSpans}=packet.details;
  item.observedRoofRidges=[...roofDetails.values()].filter(detail=>detail.ridgeEvidence);
  if (!packet.records.length) return false;
  const {objects,roof}=readMeshRoles(packet);
  const windowMeshes=objects.filter(mesh=>mesh.userData.windowDetail);
  const loadFactor=THREE.MathUtils.clamp(26/frameEstimate,.6,1);
  for (const mesh of windowMeshes) setWindowDetail(mesh,camera.position,loadFactor);
  item.refinedBuildings={objects,roof,roofSpans,roofDetails,windowMeshes,buildingContacts:packet.details.buildingContacts};
  item.group.add(...objects);
  return true;
}

function installAerialRoofs(item) {
  const {roof,roofSpans}=item.refinedBuildings ?? item;
  item.roofFinishes=buildSurfaceFinishes('roof',roof,roofSpans,item.inference.roofFinishes);
  return Boolean(item.roofFinishes);
}

function installAerialCourtFinishes(item) {
  item.courtFinishes=buildSurfaceFinishes('court',item.courtSurface,item.courtSpans,item.inference.courtFinishes);
  return Boolean(item.courtFinishes);
}

function installAerialPlaygrounds(item,now,packet) {
  const refined=packet?readPlaygroundPacket(packet).playgrounds:
    buildPlaygroundDetails(item.kitInput,item.inference.playgrounds,item.basePlaygrounds);
  if (!refined.size) return false;
  item.refinedPlaygrounds=refined;
  // A chunk with no base landmarks may already own an empty group.
  if (!item.landmarkMesh.parent) item.group.add(item.landmarkMesh);
  for (const {mesh} of refined.values()) {
    mesh.visible=false;
    item.landmarkMesh.add(mesh);
  }
  return true;
}

function finishFade(item) {
  fades.delete(item);
  item.fadeMaterials.forEach(m=>m.dispose());
  item.fadeMaterials=null;
  item.refined.before.material=materials.roads;
  item.refined.after.material=materials.roads;
  showComparison(item);
}

function showComparison(item) {
  const showRefined=comparison==='refined';
  showTerrainFinish(item.terrainFinish,showRefined);
  showSurfaceFinishes(item.roofFinishes,showRefined);
  if (item.refinedBuildings) {
    for (const obj of item.baseBuildings) {
      if (obj.visible===showRefined && obj.castShadow) shadowDirty=true;
      obj.visible=!showRefined;
    }
    for (const obj of item.refinedBuildings.objects) {
      if (obj.visible!==showRefined && obj.castShadow) shadowDirty=true;
      obj.visible=showRefined;
    }
  }
  showSurfaceFinishes(item.courtFinishes,showRefined);
  for (const [id,{mesh}] of item.refinedPlaygrounds ?? []) {
    const base=item.basePlaygrounds.get(id)?.mesh;
    const changed=mesh.visible!==showRefined || base?.visible===showRefined;
    mesh.visible=showRefined;
    if (base) base.visible=!showRefined;
    if (changed) shadowDirty=true;
  }
  if (item.refinedParking) item.refinedParking.visible=showRefined;
  if (item.parkingLayouts) {
    const active=[];
    for (const layout of item.parkingLayouts.values()) {
      const visible=!showRefined || !layout.hasEvidence;
      if (visible) active.push(...layout.turf);
      for (const mesh of layout.meshes) {
        if (mesh.castShadow && mesh.visible!==visible) shadowDirty=true;
        mesh.visible=visible;
      }
    }
    if (showRefined) for (const layout of item.refinedParkingLayouts?.values() ?? []) active.push(...layout.turf);
    const previous=item.activeParkingTurf;
    if (!previous || previous.length!==active.length || active.some((island,i)=>island!==previous[i])) {
      item.activeParkingTurf=active;
    }
  }
  if (item.refinedTrees) {
    const changed=item.refinedTrees.visible!==showRefined || item.baseTrees.visible===showRefined;
    item.baseTrees.visible=!showRefined;
    item.refinedTrees.visible=showRefined;
    if (changed) shadowDirty=true;
  }
  if (item.refinedSurfaces) {
    const visible=showRefined && $('show-landmarks').checked;
    if (item.refinedSurfaces.visible!==visible && item.refinedSurfaces.children.some(object=>object.castShadow)) shadowDirty=true;
    item.refinedSurfaces.visible=visible;
  }
  if (!item.refined) return;
  const {before,after,highlight,street}=item.refined;
  if (street) {
    street.visible=showRefined;
    if (item.baseStreet) item.baseStreet.visible=!showRefined;
  }
  if (before) before.visible=!showRefined || fades.has(item);
  after.visible=showRefined;
  if (highlight) highlight.visible=showRefined && $('highlight').checked;
}

function moveDrone(delta) {
  const hit=(x,y,z)=>{
    const [col,row]=chunkAt(x,z);
    const tiles=[];
    // An object may sit on the far side of a chunk boundary, while still
    // intersecting the drone. Only consult neighbors near that edge.
    for (const [a,b] of [chunkAt(x-.3,z-.3),chunkAt(x+.3,z+.3),[col,row],
      chunkAt(x-.3,z+.3),chunkAt(x+.3,z-.3)]) {
      const tile=stream.chunks.get(chunkKey(a,b));
      if (tile && !tiles.includes(tile)) tiles.push(tile);
    }
    return flightContact(x,y,z,ground,tiles,comparison==='refined');
  };
  const contact=sweepDrone(camera.position,delta,hit);
  if (contact) lastFlightContact=contact;
}

function controls(dt,now,pad) {
  const [x,z]=[camera.position.x,camera.position.z];
  motion.set(0,0,0);
  lastFlightContact=null;
  const handled=menu.handlePad(pad,gate);
  if (initialized && !handled && !menu.opened) {
    yaw-=pad.lookX*2.25*dt;
    pitch=THREE.MathUtils.clamp(pitch-pad.lookY*1.62*dt,-1.564,1.4);
    motion.set(pad.moveX+Number(keys.has('d') || keys.has('arrowright'))-Number(keys.has('a') || keys.has('arrowleft')),
      pad.vertical+Number(keys.has(' '))-Number(keys.has('shift')),
      pad.moveZ+Number(keys.has('s') || keys.has('arrowdown'))-Number(keys.has('w') || keys.has('arrowup')));
    if (motion.lengthSq()) {
      const sprint=mode==='flyover' && pad.sprint;
      const speed=+$('speed').value*(sprint ? DRONE_SPRINT_MULTIPLIER : 1);
      motion.clampLength(0,1).multiplyScalar(speed*dt).applyAxisAngle(THREE.Object3D.DEFAULT_UP,yaw);
      if (motion.y) eyeTarget=false;
      moveDrone(motion);
      const [lat,lon]=toGeo(camera.position.x,camera.position.z,origin);
      if (!withinUsCoverage(lat,wrapLongitude(lon))) {
        camera.position.x=x;
        camera.position.z=z;
      }
    }
  }
  camera.rotation.set(pitch,yaw,0,'YXZ');
  stream.update(camera.position.x,camera.position.z,{
    vx:(camera.position.x-x)/dt,vz:(camera.position.z-z)/dt,
    forwardX:-Math.sin(yaw),forwardZ:-Math.cos(yaw),priority:initialized?[]:launchKeys,now,
  });
}

function constrainAltitude(elevation,dt) {
  if (elevation==null) return;
  if (eyeTarget) {
    const descent=(elevation+1.72-camera.position.y)*(1-Math.exp(-dt*7.6));
    if (Math.abs(descent)>.002) moveDrone(altitudeStep.set(0,descent,0));
  }
  camera.position.y=THREE.MathUtils.clamp(camera.position.y,elevation+1.67,elevation+850);
}

function landmarkRecords(tile) {
  const equipment=new Map(tile.basePlaygrounds);
  if (comparison==='refined') {
    for (const [id,detail] of tile.refinedPlaygrounds ?? []) equipment.set(id,detail);
  }
  return [...(tile.renderedLandmarks ?? []),...Array.from(equipment.values(),detail=>detail.record)];
}

function landInventory(tiles) {
  const rendered=new Map(), pending=new Map();
  let withheldStreetFixtures=0;
  for (const tile of tiles) {
    for (const feature of landmarkRecords(tile)) {
      const identity=feature.id && feature.id!=='0' ? feature.id : feature.box.map(Math.round).join(',');
      rendered.set(`${feature.source}/${feature.kind}/${identity}`,feature);
    }
    for (const [name,count] of Object.entries(tile.data.vectors.unmodeledLandmarks ?? {})) {
      pending.set(name,(pending.get(name) ?? 0)+count);
    }
    withheldStreetFixtures+=Object.values(tile.withheldStreetFixtures ?? {}).reduce((sum,count)=>sum+count,0);
  }
  return {
    rendered:rendered.size,
    types:Object.fromEntries(Object.entries(Object.groupBy([...rendered.values()],feature=>feature.kind))
      .map(([name,features])=>[name,features.length])),
    representative:[...rendered.values()].filter(feature=>feature.representative).length,
    withheldStreetFixtures,
    terrainFittedEntrances:[...rendered.values()].filter(feature=>feature.terrainFittedEntrance).length,
    detailedDecks:[...rendered.values()].filter(feature=>feature.deckDetails).length,
    mappedWireFences:[...rendered.values()].filter(feature=>feature.fenceFabric==='mapped').length,
    representativeWireFences:[...rendered.values()].filter(feature=>feature.fenceFabric==='representative').length,
    towerFootprints:[...rendered.values()].filter(feature=>feature.replacesBuilding!=null).length,
    duplicateDockLines:tiles.reduce((sum,tile)=>sum+(tile.data.vectors.duplicateDockLines ?? 0),0),
    discoveredOnly:Object.fromEntries([...pending].sort((a,b)=>b[1]-a[1])),
  };
}

function snapshot() {
  const tiles=[...stream.chunks.values()].filter(c=>c.group);
  const drawn=tiles.filter(t=>!t.terrainWithheld);
  const central=stream.chunks.get(stream.focus);
  const sum=Object.values(metric.bytes).reduce((a,b)=>a+b,0);
  const sorted=metric.frames.toSorted((a,b)=>a-b);
  const roadConnections=tiles.filter(t=>t.complete).map(t=>roadConnectionCounts(t.data.vectors.roads,t.bounds));
  const cover=groundCover.group.visible?groundCover.group.children:[];
  const parkingKits=drawn.flatMap(tile=>[
    ...Array.from(tile.parkingLayouts?.values() ?? []).filter(layout=>layout.meshes.some(mesh=>mesh.visible)),
    ...(tile.refinedParking?.visible?tile.refinedParkingLayouts.values():[]),
  ]);
  return {
    location:origin.name, coordinates:[origin.centerLat,origin.centerLon],
    activeChunks:tiles.length, completedChunks:tiles.filter(t=>t.complete).length,
    mapped: Object.fromEntries(['roads','parking','courts','water','woods','trees'].map(layer=>
      [layer,tiles.reduce((n,c)=>n+c.data.vectors[layer].length,0)])),
    elevation:continuations.has(stream.focus) ? central?.missingTerrain ? 'estimated terrain continuation' : 'estimated terrain while loading' :
      terrainHandoffs.has(stream.focus) ? 'terrain resolving to survey' : terrainReady.get(stream.focus)?.elevation ?? '—',
    elevationMissing:central?.terrain?.missing,
    continuationChunks:continuations.size,
    pendingTerrainPreviews:[...continuations.keys()].filter(key=>!stream.chunks.get(key)?.missingTerrain).length,
    terrainHandoffChunks:terrainHandoffs.size,
    withheldTerrainChunks:tiles.length-drawn.length,
    footprintsReturned:tiles.reduce((n,c)=>n+c.data.vectors.returned,0),
    footprintsRendered:drawn.reduce((n,c)=>n+(c.rendered ?? 0)+
      (c.renderedLandmarks ?? []).filter(feature=>feature.replacesBuilding!=null).length,0),
    sources:central?.data?.vectors.sources ?? [], landmarks:landInventory(drawn),
    kits:{
      markedCrossings:new Set(tiles.flatMap(tile=>(tile.streetDetails ?? []).filter(r=>r.kind==='marked crossing').map(r=>r.id))).size,
      pavementJoins:roadConnections.reduce((sum,r)=>sum+r.joins,0),
      unpaintedJunctions:roadConnections.reduce((sum,r)=>sum+r.junctions,0),
      roundedJunctions:new Set(drawn.flatMap(t=>(t.streetDetails ?? []).filter(r=>r.kind==='rounded junction').map(r=>r.id))).size,
      raisedCurbSections:tiles.reduce((n,t)=>n+(t.streetDetails ?? []).filter(r=>r.kind==='raised curb').length,0),
      corridorRoads:new Set(drawn.flatMap(t=>(t.streetDetails ?? []).filter(r=>r.kind==='corridor paint').map(r=>r.id))).size,
      surfaceRail:new Set(drawn.flatMap(t=>(t.streetDetails ?? []).filter(r=>r.kind==='rail track').map(r=>r.id))).size,
      fittedBridges:new Set(drawn.flatMap(t=>(t.streetDetails ?? []).filter(r=>r.kind==='fitted bridge').map(r=>r.id))).size,
      representativeParkingSegments:parkingKits.reduce((sum,layout)=>sum+layout.segments,0),
      imageryAlignedParkingLots:parkingKits.filter(layout=>layout.imageryAligned).length,
      representativeParkingIslands:parkingKits.reduce((sum,layout)=>sum+layout.islands,0),
      representativeParkingLamps:parkingKits.reduce((sum,layout)=>sum+layout.lamps,0),
      equippedCourts:tiles.reduce((n,t)=>n+(t.courtDetails ?? []).length,0),
      gradedCourts:tiles.reduce((n,t)=>n+(t.courtDetails ?? []).filter(c=>c.gradeFitted).length,0),
      mappedPlayEquipment:tiles.reduce((n,t)=>n+Array.from(t.basePlaygrounds?.values() ?? [])
        .filter(({record})=>record.placement==='Mapped equipment point').length,0),
      sharedWaterBodies:new Set(tiles.flatMap(t=>[...(t.kitInput?.waterPlan?.values() ?? [])]
        .map(r=>r.key).filter(Boolean))).size,
      fittedShoreMetres:Math.round(tiles.reduce((sum,t)=>sum+(t.shoreBank?.fittedMetres ?? 0),0)),
      drapedShoreMetres:Math.round(tiles.reduce((sum,t)=>sum+(t.shoreBank?.drapedMetres ?? 0),0)),
      terrainTriangles:tiles.reduce((n,t)=>n+(t.group.visible?t.terrainMesh?.geometry.drawRange.count/3 || 0:0),0),
      nearGrassClumps:cover.reduce((n,mesh)=>n+(mesh.userData.groundCover==='grass'?mesh.count:0),0),
      midGrassClumps:cover.reduce((n,mesh)=>n+(mesh.userData.groundCover==='midGrass'?mesh.count:0),0),
      aerialGrassClumps:cover.reduce((n,mesh)=>n+(mesh.userData.groundCover==='aerialGrass'?mesh.count:0),0),
      corn:cornCover.info(),
      cornClassifiedCells:tiles.reduce((n,t)=>n+(t.corn?.classified ?? 0),0),
      cornMappedCells:tiles.reduce((n,t)=>n+(t.corn?.mapped ?? 0),0),
      representativeCropCells:tiles.reduce((n,t)=>n+(t.corn?.representative ?? 0),0),
      nearRoughGrassClumps:cover.reduce((n,mesh)=>n+(mesh.userData.roughGrass?mesh.count:0),0),
      nearUnderstoryPlants:cover.reduce((n,mesh)=>n+(mesh.userData.groundCover==='understory'?mesh.count:0),0),
      nearStones:cover.reduce((n,mesh)=>n+(mesh.userData.groundCover==='stone'?mesh.count:0),0),
      mappedNaturalGround:tiles.reduce((n,t)=>n+(t.data.vectors.naturalGround?.length ?? 0),0),
      mappedUnderstoryPlants:cover.reduce((n,mesh)=>n+(mesh.userData.mappedCount ?? 0),0),
      detailedFacades:tiles.reduce((n,t)=>n+(t.detailedFacades ?? 0),0),
      activeWindowTriangles:tiles.reduce((n,t)=>n+(t.group.visible ?
        (t.windowMeshes ?? []).reduce((sum,mesh)=>sum+mesh.geometry.drawRange.count/3,0) : 0),0),
      representativeEntries:tiles.reduce((n,t)=>n+(t.facadeDetails ?
        [...t.facadeDetails.values()].filter(record=>record.entryPoint).length : 0),0),
      compoundRoofs:tiles.reduce((n,t)=>n+(t.compoundRoofs ?? 0),0),
      fittedHipRoofs:tiles.reduce((n,t)=>n+(t.fittedHipRoofs ?? 0),0),
      mappedRoofProfiles:tiles.reduce((n,t)=>n+Array.from(t.roofDetails?.values() ?? []).filter(r=>r.profile).length,0),
      modeledRoofEaves:tiles.reduce((n,t)=>n+Array.from(t.roofDetails?.values() ?? []).filter(r=>r.eaveDepth).length,0),
      representativeResidentialForms:tiles.reduce((n,t)=>n+(t.residentialForms?.size ?? 0),0),
    },
    courtAprons:drawn.reduce((n,t)=>n+(t.refinedSurfaces?.userData.courtAprons ?? 0),0),
    courtEndScreens:drawn.reduce((n,t)=>n+(t.refinedSurfaces?.userData.courtEndScreens ?? 0),0),
    parkingMarkings:drawn.reduce((total,item)=>total+(item.parkingMarkings ?? 0),0),
    buildingRelease:central?.data?.vectors.buildingRelease,
    buildingCoverage:Object.fromEntries(['overture','parts','supplemental','merged','replacedParents'].map(key=>
      [key,tiles.reduce((total,item)=>total+(item.data.vectors.coverage?.[key] ?? 0),0)])),
    firstFlyableMs:metric.first, firstRefinementMs:metric.refined, sourceBytes:sum, bytes:{...metric.bytes},
    frameP95Ms:sorted[Math.floor((sorted.length-1)*.95)] ?? null,
    longFrames:metric.longFrames, maxFrameMs:metric.maxFrame, chunkInsertions:metric.popIn,
    viewFrames:metric.viewFrames,shadowPasses:metric.shadowPasses,
    assembly:{frames:metric.assemblyFrames,meanMs:metric.assemblyFrames ? metric.assemblyTotal/metric.assemblyFrames : null,
      maxMs:metric.assemblyFrames ? metric.assemblyMax : null,peak:metric.assemblyPeak},
    backgroundAssembly:{completed:metric.workerBuilds,maxMs:metric.workerMax,peak:metric.workerPeak,fallbacks:metric.workerFallbacks},
    waterReflections:waterReflection.stats(),treeDetail:visibleTreeDetail(root),surfaceScans:loadedSurfaceScans(),
    issues:[...metric.issues], ...readRefinement(drawn),
  };
}

function readRefinement(tiles) {
  const inferred=tiles.filter(item=>item.refined).map(item=>item.inference);
  const edited=inferred.reduce((n,p)=>n+p.edited,0);
  return {
    refinedRoads:inferred.reduce((n,p)=>n+p.roads.length,0),
    refinedPaths:inferred.reduce((n,p)=>n+p.roads.filter(road=>road.walk).length,0),
    refinedEdges:edited,
    meanConfidence:edited?inferred.reduce((n,p)=>n+p.edited*p.meanConfidence,0)/edited:null,
    meanEdgeShiftM:edited?inferred.reduce((n,p)=>n+p.edited*p.meanAdjustment,0)/edited:null,
    maxEdgeShiftM:Math.max(0,...inferred.map(p=>p.maxAdjustment)),
    aerialInterpreted:tiles.filter(t=>t.aerial==='interpreted').length,
    aerialApplied:tiles.filter(t=>t.aerial==='interpreted' && t.aerialApplied).length,
    inferredCanopies:tiles.reduce((n,t)=>n+(t.refinedTrees?.userData.canopyPlacements ?? 0),0),
    fittedCrownShapes:tiles.reduce((n,t)=>n+(t.refinedTrees?.userData.fittedCrownShapes ?? 0),0),
    observedCrownTones:tiles.reduce((n,t)=>n+(t.refinedTrees?.userData.observedCrownTones ?? 0),0),
    clearedRepresentativeTrees:tiles.reduce((n,t)=>n+(t.refinedTrees?.userData.cleared ?? 0),0),
    inferredSurfaces:tiles.reduce((n,t)=>n+(t.refinedSurfaces ? t.inference.surfaces.length : 0),0),
    inferredGrassArea:finishArea(tiles,'groundFinish',groundFinishNames),
    inferredSubstrateArea:finishArea(tiles,'substrateFinish',substrateFinishNames),
    inferredParkingIslands:tiles.reduce((n,t)=>n+(t.refinedParking ? t.inference.parkingIslands.length : 0),0),
    inferredInfieldPatches:tiles.reduce((n,t)=>n+(t.refinedSurfaces ?
      t.inference.surfaces.filter(surface=>surface.role==='ballfield').length : 0),0),
    fittedBallfieldLayouts:tiles.reduce((n,t)=>n+(t.refinedSurfaces?.userData.ballfieldLayouts ?? 0),0),
    fittedBallfieldBackstops:tiles.reduce((n,t)=>n+(t.refinedSurfaces?.userData.ballfieldBackstops ?? 0),0),
    inferredRoofFinishes:tiles.reduce((n,t)=>n+(t.roofFinishes?.rendered ?? 0),0),
    inferredRoofRidges:tiles.reduce((n,t)=>n+(t.observedRoofRidges?.length ?? 0),0),
    rebuiltRoofForms:tiles.reduce((n,t)=>n+(t.observedRoofRidges?.filter(detail=>detail.ridgeEvidence.changed).length ?? 0),0),
    inferredCourtFinishes:tiles.reduce((n,t)=>n+(t.courtFinishes?.rendered ?? 0),0),
    fittedPlaygrounds:tiles.reduce((n,t)=>n+(t.refinedPlaygrounds?.size ?? 0),0),
    aerialUnavailable:tiles.filter(t=>t.aerial==='unavailable').length,
  };
}

function finishArea(tiles,field,classes) {
  return classes.map((_,i)=>groundFinishSpacing**2*
    tiles.reduce((n,t)=>n+(t.terrainFinish ? t.inference[field]?.counts[i] ?? 0 : 0),0));
}

function updateDiagnostics() {
  const p=snapshot();
  $('refinement').textContent=comparison==='base' ? 'Showing map-based geometry with representative detail. Aerial reconstruction continues.' :
    p.refinedRoads || p.inferredCanopies || p.clearedRepresentativeTrees || p.inferredSurfaces || p.inferredGrassArea.some(Boolean) || p.inferredSubstrateArea.some(Boolean) || p.inferredParkingIslands || p.inferredRoofFinishes || p.inferredCourtFinishes ?
      `${p.refinedRoads-p.refinedPaths} roads and ${p.refinedPaths} paths refined · ${p.inferredCanopies} canopy placements · ${p.clearedRepresentativeTrees} representative trees cleared · ${p.inferredSurfaces} ground patches · ${p.inferredParkingIslands} parking islands · ${p.inferredRoofFinishes} roof and ${p.inferredCourtFinishes} court finishes` :
    'Checking nearby aerial imagery for pavement and vegetation.';
  $('highlight').disabled=comparison==='base' || !p.refinedRoads;
  const y=ground(camera.position.x,camera.position.z);
  const summary=[
    ['Altitude above ground',y==null?'—':`${(camera.position.y-y).toFixed(1)} m`],
    ['Chunks active',p.activeChunks],
    ['Time to flyable',formatTime(p.firstFlyableMs)],['First image refinement',formatTime(p.firstRefinementMs)],
    ['Terrain source',p.elevation],['Footprints rendered',`${p.footprintsRendered} / ${p.footprintsReturned}`],
    ['Estimated terrain continuations',p.continuationChunks],
    ['Estimated terrain while awaiting survey',p.pendingTerrainPreviews],
    ['Terrain tiles blending into survey',p.terrainHandoffChunks],
    ['Chunks with scene features withheld for missing elevation',p.withheldTerrainChunks],
    ['Overture release',p.buildingRelease ?? '—'],
    ['Buildings from Overture',p.buildingCoverage.overture],['Mapped building parts',p.buildingCoverage.parts],
    ['Additional OpenFreeMap buildings',p.buildingCoverage.supplemental],
    ['Mapped landmarks rendered',p.landmarks.rendered],
    ['Building footprints rendered as water towers',p.landmarks.towerFootprints],
    ['Marked crossings',p.kits.markedCrossings],['Raised curb sections',p.kits.raisedCurbSections],
    ['Matched pavement joins',p.kits.pavementJoins],['Rounded junctions',p.kits.roundedJunctions],
    ['Roads with representative lane paint',p.kits.corridorRoads],
    ['Mapped surface rail alignments rendered',p.kits.surfaceRail],['Mapped bridge spans fitted',p.kits.fittedBridges],
    ['Citygen parking stripes',p.kits.representativeParkingSegments],['Image-aligned Citygen layouts',p.kits.imageryAlignedParkingLots],
    ['Parking paint observations used for fitting',p.parkingMarkings],
    ['Representative parking islands',p.kits.representativeParkingIslands],['Representative parking lamps',p.kits.representativeParkingLamps],
    ['Junctions with centerline clearance',p.kits.unpaintedJunctions],
    ['Courts with representative detail',p.kits.equippedCourts],
    ['Court pads fitted to terrain',p.kits.gradedCourts],
    ['Equipment at mapped playground points',p.kits.mappedPlayEquipment],
    ['Buildings with representative window geometry',p.kits.detailedFacades],
    ['Window triangles in visible chunks',p.kits.activeWindowTriangles],
    ['Representative entries fitted to street and terrain',p.kits.representativeEntries],
    ['Irregular footprints with fitted hip roofs',p.kits.fittedHipRoofs],
    ['Additional roof profiles built from mapped shapes',p.kits.mappedRoofProfiles],
    ['Pitched roofs with representative eaves',p.kits.modeledRoofEaves],
    ['Representative house forms guided by nearby map features',p.kits.representativeResidentialForms],
    ['Terrain triangles',p.kits.terrainTriangles],
    ['Close-range trees',p.treeDetail.trees[0]],
    ['Tree triangles selected',p.treeDetail.triangles.reduce((sum,n)=>sum+n,0)],
    ['Representative tree forms guided by mapped foliage type',p.treeDetail.mappedLeafType],
    ['Trees using mapped height or crown width',p.treeDetail.mappedTreeDimensions],
    ['Near-range grass clumps',p.kits.nearGrassClumps],
    ['Mid-range grass clumps',p.kits.midGrassClumps],
    ['Drone-height grass clumps',p.kits.aerialGrassClumps],
    ['Near corn stalks',p.kits.corn.stalks],
    ['Corn cells classified by USDA Cropland Data Layer',p.kits.cornClassifiedCells],
    ['Corn cells supported by mapped crop tags',p.kits.cornMappedCells],
    ['Representative corn in farmland with NAIP vegetation evidence',p.kits.representativeCropCells],
    ['Near-range coarse grass clumps',p.kits.nearRoughGrassClumps],
    ['Representative plants within mapped woodland or scrub',p.kits.mappedUnderstoryPlants],
    ['Representative plants guided by NAIP canopy',p.kits.nearUnderstoryPlants-p.kits.mappedUnderstoryPlants],
    ['Mapped natural ground records in active chunks',p.kits.mappedNaturalGround],
    ['Near-range representative stones',p.kits.nearStones],
    ['Standing water bodies sharing a terrain estimate',p.kits.sharedWaterBodies],
    ['Shoreline fitted to water level, metres',p.kits.fittedShoreMetres],
    ['Shoreline following measured ground, metres',p.kits.drapedShoreMetres],
    ['Rendered water reflection passes',p.waterReflections.passes],
    ['Original HDR sky loaded',sky.material.uniforms.skyReady.value ? 'Yes':'Fallback'],
    ['Quality Kit lighting and reflections',kitLightingState],
    ['Dock entrances fitted to terrain',p.landmarks.terrainFittedEntrances],
    ['Mapped decks with modeled construction',p.landmarks.detailedDecks],
    ['Mapped wire fences',p.landmarks.mappedWireFences],
    ['Mapped sports fences with representative wire',p.landmarks.representativeWireFences],
    ['Duplicate pier and dock lines removed',p.landmarks.duplicateDockLines],
    ['Landmarks with estimated appearance',p.landmarks.representative],
    ['Street fixtures without clear placement',p.landmarks.withheldStreetFixtures],
    ['Paved alignments refined',p.refinedRoads],['Paved paths refined',p.refinedPaths],['Canopy placements',p.inferredCanopies],
    ['Representative trees cleared on open turf',p.clearedRepresentativeTrees],
    ['Canopy shapes fitted from NAIP',p.fittedCrownShapes],
    ['Canopy tones guided by NAIP',p.observedCrownTones],
    ['Recreation surfaces classified from NAIP',p.inferredSurfaces],
    ...groundFinishNames.map((name,i)=>['NAIP '+name+' evidence, m²',p.inferredGrassArea[i]]),
    ...substrateFinishNames.map((name,i)=>['NAIP '+name+' appearance evidence, m²',p.inferredSubstrateArea[i]]),
    ['Parking islands inferred from NAIP',p.inferredParkingIslands],
    ['Ballfields with soil geometry inferred from NAIP',p.inferredInfieldPatches],
    ['Representative diamonds fitted to map and NAIP evidence',p.fittedBallfieldLayouts],
    ['Representative backstops fitted behind supported diamonds',p.fittedBallfieldBackstops],
    ['Representative court end fences supported by NAIP lines',p.courtEndScreens],
    ['Representative roof finishes guided by NAIP',p.inferredRoofFinishes],
    ['Roof ridge directions supported by NAIP',p.inferredRoofRidges],
    ['Roof forms rebuilt using the supported direction',p.rebuiltRoofForms],
    ['Court finish colors guided by NAIP',p.inferredCourtFinishes],
    ['Representative playground placements guided by NAIP',p.fittedPlaygrounds],
    ['NAIP crops analyzed',p.aerialInterpreted],['Data received',bytesText(p.sourceBytes)],
    ['Frame time p95',p.frameP95Ms==null?'—':`${p.frameP95Ms.toFixed(1)} ms`],
    ['Frames > 50 ms',p.longFrames],['Chunk insertions',p.chunkInsertions],
  ];
  $('stats').replaceChildren(...summary.flatMap(([name,value])=>{
    const dt=document.createElement('dt'), dd=document.createElement('dd');
    dt.textContent=name;dd.textContent=value;return [dt,dd];
  }));
  const items=entries=>Object.entries(entries).map(([name,count])=>`${name.replaceAll('_',' ')} (${count})`);
  $('landmark-types').textContent=items(p.landmarks.types).join(' · ') || 'No additional landmarks rendered nearby.';
  const missing=items(p.landmarks.discoveredOnly).slice(0,8);
  $('landmark-pending').textContent=missing.length ? `Mapped observations without models include ${missing.join(', ')}.` : '';
  $('source-issues').textContent=p.issues.slice(0,3).join(' · ');
}

function resize() {
  const {clientWidth:w,clientHeight:h}=viewport;
  if (!w || !h) return;
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewport);
resize();

let lastShadowX=Infinity,lastShadowZ=Infinity,lastShadowY=Infinity;
function adaptView(now,altitude) {
  tuneSurfaceDetail(frameEstimate);
  const loadFactor=THREE.MathUtils.clamp(26/frameEstimate,.6,1);
  const range=THREE.MathUtils.clamp((650+altitude*2.15)*loadFactor,490,1430);
  qualityRange=THREE.MathUtils.lerp(qualityRange,range,.24);
  scene.fog.far=qualityRange+55;
  scene.fog.near=Math.min(qualityRange*.52,lightProfile.fogNear+110+altitude*1.4);
  const {x,z}=camera.position;
  const cutoff=qualityRange+85;
  for (const {mesh,terrain:{bounds:[w,n,e,s]}} of continuations.values()) {
    const dx=Math.max(w-x,0,x-e), dz=Math.max(n-z,0,z-s);
    mesh.visible=dx*dx+dz*dz<=cutoff*cutoff;
    if (mesh.visible) setTerrainDetail(mesh,Math.hypot(dx,dz,altitude),.65*loadFactor);
  }
  for (const item of stream.chunks.values()) {
    const [west,north,east,south]=item.bounds;
    const dx=Math.max(west-x,0,x-east);
    const dz=Math.max(north-z,0,z-south);
    const inRange=dx*dx+dz*dz<=cutoff*cutoff;
    if (!item.group) continue;
    const visible=inRange && !item.terrainWithheld;
    if (item.terrainMesh && visible) setTerrainDetail(item.terrainMesh,Math.hypot(dx,dz,altitude),loadFactor);
    if (visible) {
      const buildings=comparison==='refined' && item.refinedBuildings || item;
      for (const mesh of buildings.windowMeshes ?? []) if (setWindowDetail(mesh,camera.position,loadFactor)) shadowDirty=true;
    }
    if (item.group.visible!==visible) {
      item.group.visible=visible;
      shadowDirty=true;
    }
  }
  if (updateTreeDetail(root,camera.position,80*loadFactor,.82,qualityRange+25)) shadowDirty=true;
  const shadowSide=frameEstimate>46?1024:frameEstimate<23?2048:frameEstimate<29?1536:sun.shadow.mapSize.x;
  if (shadowSide!==sun.shadow.mapSize.x) {
    sun.shadow.map?.dispose();
    sun.shadow.map=null;
    sun.shadow.mapSize.set(shadowSide,shadowSide);
    shadowDirty=true;
  }

  if (now-lastResolution<2600 || !initialized || menu.opened) return;
  lastResolution=now;
  const scale=frameEstimate>64 ? -.25 : frameEstimate>29 ? -.14 : frameEstimate<16 ? .12 : 0;
  const target=THREE.MathUtils.clamp(pixelRatio+scale,.55,maxPixelRatio);
  if (Math.abs(target-pixelRatio)<.03) return;
  pixelRatio=target;
  renderer.setPixelRatio(pixelRatio);
  resize();
}

function render(now) {
  if (graphicsLost) return;
  const elapsed=lastFrame ? now-lastFrame : 17;
  const dt=Math.max(.001,Math.min(elapsed/1000,.06));
  lastFrame=now;
  const pad=controller.read();
  if (viewport.dataset.controller!==String(pad.connected)) viewport.dataset.controller=String(pad.connected);
  if (initialized && !menu.opened && !document.hidden) {
    frameEstimate=THREE.MathUtils.lerp(frameEstimate,Math.min(elapsed,90),.08);
    metric.frames.push(elapsed);
    if (metric.frames.length>800) metric.frames.shift();
    if (elapsed>50) metric.longFrames++;
    metric.maxFrame=Math.max(metric.maxFrame,elapsed);
  }

  controls(dt,now,pad);
  const handingOff=updateTerrainHandoffs(now);
  const sceneWork=stageScene(now);
  const continued=updateTerrainContinuity();
  updateLaunch(now);

  if (initialized) {
    const {x,z}=camera.position;
    const elevation=ground(x,z);
    constrainAltitude(elevation,dt);
    const y=elevation ?? 0;
    groundCover.update(x,z,camera.position.y-y,now,(a,b)=>{
      const item=stream.chunks.get(chunkKey(...chunkAt(a,b)));
      return item?.terrainWithheld || terrainHandoffs.has(item?.key) ? undefined : item;
    },comparison==='refined',frameEstimate);
    cornCover.update(x,z,camera.position.y-y,now,comparison==='refined'?[...stream.chunks.values()]:[],([w,n,e,s])=>{
      const tiles=new Set();
      for (const a of [w,e-.0001]) for (const b of [n,s-.0001]) {
        const item=stream.chunks.get(chunkKey(...chunkAt(a,b)));
        if (item?.corn) tiles.add(item);
      }
      return tiles;
    },frameEstimate);
    if (now-lastQuality>220) {adaptView(now,camera.position.y-y);lastQuality=now;}
    sky.position.copy(camera.position);
    materials.time.value=now/1000;
    const shadowMoved=Math.hypot(x-lastShadowX,z-lastShadowZ)>(camera.position.y-y>25?12:5) || Math.abs(y-lastShadowY)>6;
    // Coalesce new caster batches and movement when rendering is already behind.
    // Keep the previous light projection until its replacement has been drawn.
    const shadowInterval=frameEstimate>58?1100:frameEstimate>33?frameEstimate*6:0;
    const shadowAge=now-shadowRenderedAt;
    const busyFrame=sceneWork || continued || handingOff;
    const refreshShadows=(shadowDirty || shadowMoved) && shadowAge>=shadowInterval &&
      (!busyFrame || shadowAge>=Math.max(1300,shadowInterval*2));
    if (refreshShadows) {
      positionKitSun(sun,x,y,z,camera.position.y-y);
      lastShadowX=x;lastShadowZ=z;lastShadowY=y;
    }
    waterReflection.update(camera,[...stream.chunks.values()],{now,frameEstimate,paused:menu.opened || document.hidden,
      sceneChanged:busyFrame || refreshShadows,busy:busyFrame || refreshShadows});
    if (refreshShadows) {
      renderer.shadowMap.needsUpdate=true;
      shadowRenderedAt=now;
      shadowDirty=false;
      metric.shadowPasses++;
    }
    renderer.render(scene,camera);
    metric.viewFrames++;
    if (pendingAudit) finishAuditFrame();
  }
  if (menu.opened && !$('panel-diagnostics').hidden && now-lastStats>400) {
    updateDiagnostics();
    lastStats=now;
  }
  raf=requestAnimationFrame(render);
}

function currentAuditPose() {
  const {x,y,z}=camera.position;
  return {x,z,height:y-(ground(x,z) ?? 0),heading:yaw,pitch,comparison};
}

function captureAudit() {
  if (!initialized || graphicsLost) return Promise.reject(new Error('Open a location before capturing'));
  if (pendingAudit) return Promise.reject(new Error('A capture is already running'));
  return new Promise((resolve,reject)=>{
    pendingAudit={resolve,reject};
    setTimeout(()=>{
      if (pendingAudit?.reject!==reject) return;
      pendingAudit=null;
      reject(new Error('The renderer did not return a frame'));
    },6500);
  });
}

function finishAuditFrame() {
  const {resolve,reject}=pendingAudit;
  pendingAudit=null;
  try {
    const pose=currentAuditPose(), stats=snapshot();
    const image=document.createElement('canvas');
    image.width=canvas.width;
    image.height=canvas.height+52;
    const context=image.getContext('2d');
    context.drawImage(canvas,0,0);
    context.fillStyle='#141b20';
    context.fillRect(0,canvas.height,image.width,52);
    context.fillStyle='#f1f6f4';
    context.font='14px system-ui, sans-serif';
    const [lat,lon]=toGeo(pose.x,pose.z,origin);
    context.fillText(`Fieldwork 3D   ${lat.toFixed(6)}, ${wrapLongitude(lon).toFixed(6)}   ${pose.height.toFixed(1)} m AGL   ${pose.comparison}`,12,canvas.height+20,image.width-24);
    const {nearGrassClumps,midGrassClumps,aerialGrassClumps,representativeParkingSegments,imageryAlignedParkingLots}=stats.kits;
    context.fillText(`Grass clumps ${nearGrassClumps} near / ${midGrassClumps} mid / ${aerialGrassClumps} aerial   ·   Citygen stripes ${representativeParkingSegments}   ·   ${imageryAlignedParkingLots} image-aligned lots`,12,canvas.height+40,image.width-24);
    const metadata={
      timestamp:new Date().toISOString(),
      replay:auditLink(location.href,origin,pose),
      pose,
      frame:{width:canvas.width,height:canvas.height,fov:camera.fov,pixelRatio},
      bundle:[...document.scripts].map(script=>script.src).find(src=>src.includes('/assets/index-')) ?? null,
      stats,
    };
    image.toBlob(blob=>blob ? addAuditMetadata(blob,metadata).then(resolve,reject) :
      reject(new Error('The rendered image could not be saved')),'image/png');
  } catch (error) {reject(error);}
}

canvas.addEventListener('pointerdown',e=>{
  if (e.button!==0 || !initialized || menu.opened) return;
  canvas.focus({preventScroll:true});
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
});
canvas.addEventListener('pointermove',e=>{
  if (drag?.id!==e.pointerId) return;
  yaw-=(e.clientX-drag.x)*.004;
  pitch=THREE.MathUtils.clamp(pitch-(e.clientY-drag.y)*.004,-1.564,1.4);
  drag.x=e.clientX;drag.y=e.clientY;
});
canvas.addEventListener('lostpointercapture',()=>{drag=null;});
canvas.addEventListener('fieldworkgraphicslost',()=>{
  graphicsLost=true;
  cancelAnimationFrame(raf);
  showGate('failed');
  $('gate-title').textContent='Graphics context lost';
  $('gate-detail').textContent='Reload the viewer to restore flight.';
  $('gate-location').hidden=true;
});

const movements=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift']);
window.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();
  if (key==='escape' && !e.repeat) {
    e.preventDefault();
    menu.toggle();
    return;
  }
  if (!initialized || menu.opened || e.target.closest?.('input,textarea,[contenteditable]') ||
      (key===' ' && e.target.closest?.('button,summary'))) return;
  if (movements.has(key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    keys.add(key);
  }
  if (!e.repeat && key==='e' && !e.metaKey && !e.ctrlKey && !e.altKey) setView('eye');
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
for (const b of all('[data-move]')) {
  b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.move);});
  b.addEventListener('lostpointercapture',()=>keys.delete(b.dataset.move));
}
for (const id of ['flyover','eye','overhead']) $(id).onclick=()=>{setView(id);menu.close();};
$('speed').oninput=()=>{$('speed-label').textContent=`${$('speed').value} m/s`;};
let pinMap;
const pinPanel=$('pin-panel'), pinControl=$('show-pin-map');
pinControl.onclick=async()=>{
  if (!pinPanel.hidden) {
    pinMap?.close();
    pinControl.setAttribute('aria-expanded','false');
    return;
  }
  pinControl.disabled=true;
  try {
    if (!pinMap) {
      const {createPinMap}=await import('./pin-map.js');
      pinMap=createPinMap(pinPanel,place=>{launch(place);storeLocation(place);});
    }
    if (!menu.opened || $('panel-location').hidden) return;
    const [lat,lon]=toGeo(camera.position.x,camera.position.z,origin);
    pinMap.open(lat,lon);
    pinControl.setAttribute('aria-expanded','true');
    pinPanel.querySelector('canvas').focus();
  } catch (error) {
    $('search-status').textContent='The pin map could not open. You can enter an address or coordinates.';
  } finally {
    pinControl.disabled=false;
  }
};
$('menu').addEventListener('close',()=>{
  pinMap?.close();
  pinControl.setAttribute('aria-expanded','false');
});
const formatCoordinates=place=>`${place.lat.toFixed(6)},${place.lon.toFixed(6)}`;
function storeLocation(place,preset) {
  const url=new URL(location.href);
  if (preset) {url.searchParams.set('site',preset);url.searchParams.delete('at');}
  else {url.searchParams.set('at',formatCoordinates(place));url.searchParams.delete('site');}
  history.replaceState(null,'',url);
}
for (const b of all('[data-place]')) b.onclick=()=>{
  launch(places[b.dataset.place],b.dataset.place);
  storeLocation(places[b.dataset.place],b.dataset.place);
};
for (const b of all('[data-layer]')) b.onclick=()=>{
  comparison=b.dataset.layer;
  for (const c of all('[data-layer]')) c.setAttribute('aria-pressed',String(c.dataset.layer===comparison));
  for (const item of fades) finishFade(item);
  for (const item of stream.chunks.values()) showComparison(item);
  updateDiagnostics();
};
$('show-landmarks').onchange=()=>{
  for (const item of stream.chunks.values()) {
    if (item.landmarkMesh) item.landmarkMesh.visible=$('show-landmarks').checked;
    if (item.refinedSurfaces) item.refinedSurfaces.visible=comparison==='refined' && $('show-landmarks').checked;
  }
  dirty();
};
$('highlight').onchange=()=>{for (const item of stream.chunks.values()) showComparison(item);};
$('copy-stats').onclick=async()=>{
  const button=$('copy-stats');
  try {await navigator.clipboard.writeText(JSON.stringify(snapshot(),null,2));button.textContent='Copied';}
  catch {button.textContent='Clipboard unavailable';}
  setTimeout(()=>{button.textContent='Copy diagnostics';},1400);
};
$('capture-audit').onclick=async()=>{
  const button=$('capture-audit');
  button.disabled=true;
  try {
    const blob=await captureAudit();
    const url=URL.createObjectURL(blob);
    const anchor=document.createElement('a');
    anchor.href=url;
    anchor.download='fieldwork-audit-'+Date.now()+'.png';
    anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    button.textContent='Audit saved';
  } catch (error) {button.textContent=error.message;}
  button.disabled=false;
  setTimeout(()=>{button.textContent='Save visual audit';},2200);
};
$('copy-view').onclick=async()=>{
  const button=$('copy-view');
  try {
    if (!initialized) throw new Error('Open a location first');
    await navigator.clipboard.writeText(auditLink(location.href,origin,currentAuditPose()));
    button.textContent='View link copied';
  } catch (error) {button.textContent=error.message;}
  setTimeout(()=>{button.textContent='Copy view link';},2200);
};
$('search').addEventListener('submit',async e=>{
  e.preventDefault();
  const query=$('query').value.trim();
  if (!query) return;
  searchController?.abort();
  const controller=new AbortController();
  searchController=controller;
  const button=e.currentTarget.querySelector('button');
  button.disabled=true;
  $('results').hidden=true;
  $('search-status').textContent='Searching…';
  try {
    const matches=await searchAddress(query,controller.signal);
    if (controller.signal.aborted) return;
    const navigate=place=>{launch(place);storeLocation(place);};
    if (matches.length===1 && !matches[0].approximate) {navigate(matches[0]);return;}
    $('search-status').textContent=matches[0]?.approximate ? 'Choose an approximate match or enter coordinates.' :
      matches.length ? 'Select a result' : 'No U.S. result. Try coordinates or include the city and state.';
    const list=$('results');
    list.replaceChildren(...matches.map(place=>{
      const option=document.createElement('button');
      option.type='button';
      option.textContent=place.name;
      option.onclick=()=>navigate(place);
      return option;
    }));
    list.hidden=!matches.length;
  } catch (error) {
    if (!controller.signal.aborted) $('search-status').textContent=error.message;
  } finally {
    if (searchController===controller) button.disabled=false;
  }
});

const initial=params.get('at')?.split(',').map(Number);
const site=Object.hasOwn(places,params.get('site'))?params.get('site'):'plymouth';
launch(initial?.length===2 && withinUsCoverage(...initial) ?
  {lat:initial[0],lon:initial[1],name:initial.join(', ')}:places[site],initial?'':site,readAuditPose(params.get('audit')));
raf=requestAnimationFrame(render);

if (params.has('qa')) {
  window.fieldworkQA={
    snapshot,
    captureAudit,
    pose:({x,z,agl,heading,pitch:angle})=>{
      camera.position.set(x,(ground(x,z) ?? 0)+agl,z);
      yaw=-heading*Math.PI/180;
      pitch=angle*Math.PI/180;
      eyeTarget=false;
      dirty();
    },
    hud:hidden=>{$('flight-menu-button').hidden=hidden;},
    camera:()=>({x:camera.position.x,z:camera.position.z,y:camera.position.y,yaw,pitch}),
    height:ground,
    lastFlightContact:()=>lastFlightContact,
    chunks:()=>[...stream.chunks.values()].map(({key,complete,aerialApplied,prefetch})=>
      ({key,complete:Boolean(complete),aerialApplied:Boolean(aerialApplied),prefetch:Boolean(prefetch)})),
    landmarks:()=>[...stream.chunks.values()].flatMap(landmarkRecords),
    construction:()=>[...stream.chunks.values()].flatMap(item=>[
      ...(item.streetDetails ?? []),...(item.courtDetails ?? []),...landmarkRecords(item),
      ...((comparison==='refined'?item.refinedBuildings?.roofDetails:item.roofDetails)?.values() ?? item.roofDetails?.values() ?? []),
    ]),
    surfacePatches:()=>[...stream.chunks.values()].flatMap(item=>item.refinedSurfaces ? item.inference.surfaces : []),
    nearbyBuildings:(radius=60)=>[...stream.chunks.values()].flatMap(item=>(item.renderedFootprints ?? []).filter(p=>{
      const [w,n,e,s]=p.box;
      return Math.hypot(Math.max(w,0,-e),Math.max(n,0,-s))<=radius;
    }).map(p=>({id:p.id,source:p.source,part:p.part,box:p.box,roofShape:p.roofShape,
      representativeForm:item.residentialForms?.get(p.id)}))),
    motionStatsReset:()=>{
      metric.frames.length=0;metric.longFrames=0;metric.maxFrame=0;metric.popIn=0;
      metric.assemblyFrames=0;metric.assemblyTotal=0;metric.assemblyMax=0;metric.assemblyPeak=null;
      metric.workerBuilds=0;metric.workerMax=0;metric.workerPeak=null;metric.workerFallbacks=0;
      metric.viewFrames=0;metric.shadowPasses=0;
    },
    edits:()=>[...stream.chunks.values()].flatMap(item=>item.refined ? item.inference.roads.flatMap(({id,records})=>{
      const road=item.data.vectors.roads.find(r=>r.id===id);
      return records.map(([i,left,right,leftScore,rightScore])=>({point:road.stations[i],next:road.stations[i+1],name:road.name,kind:road.kind,
        edgeConfidence:[leftScore,rightScore],
        shift:Math.max(Math.abs(left-road.width*.5),Math.abs(right-road.width*.5))}));
    }):[]),
  };
}
