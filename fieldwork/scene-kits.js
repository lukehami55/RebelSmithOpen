import {Color,Group} from '../vendor/three.module.js';
import {MeshBuffer,terrainMesh,buildingsMeshSteps,roadMesh,polygonsMeshes,treeMeshes,inferredTreeMeshes,highlightMesh,parkingMarkingMesh,parkingIslandMeshes,parkingIslandLift} from './mesh.js';
import {landmarkMesh,reconstructedSurfaceMesh,appendSportFence,appendLotLamp} from './landmark-mesh.js';
import {buildStreetDetails} from './street-kit.js';
import {buildRecreationDetails} from './recreation-kit.js';
import {buildBallfieldDetails} from './ballfield-kit.js';
import {buildPlaygroundDetails} from './playground-kit.js';
import {roadWidths} from './road-widths.js';
import {buildJunctionAprons} from './road-junctions.js';
import {extent,overlaps,surfaceHeight} from './geography.js';
import {segmentLimits} from './polygon-geometry.js';
import {courtGrade} from './court-grade.js';
import {hasParkingEvidence,planParkingLayout} from './parking-layout.js';
import {hasCorridorPaint} from './roads.js';
import {buildBridgeSpans,buildRailTracks} from './transport-structures.js';

function buildParkingLayouts({features,terrain,materials},evidence=null) {
  const layouts=new Map();
  for (const [lotIndex,lot] of (features.parking ?? []).entries()) {
    if (evidence && !hasParkingEvidence(lot,evidence)) continue;
    const {lines,islands,lamps,imageryAligned}=planParkingLayout(lot,features,terrain.bounds,evidence);
    const paint=parkingMarkingMesh(lines,terrain,materials,!imageryAligned);
    const buffer=new MeshBuffer();
    const ground=(x,z)=>surfaceHeight(terrain,x,z)+parkingIslandLift;
    for (const lamp of lamps) appendLotLamp(buffer,lamp,ground);
    const fixtures=buffer.mesh(materials.landmarks);
    if (fixtures) fixtures.castShadow=true;
    const meshes=[paint,...parkingIslandMeshes(islands,terrain,materials),fixtures].filter(Boolean);
    for (const mesh of meshes) mesh.receiveShadow=true;
    if (meshes.length) layouts.set(lotIndex,{meshes,segments:lines.length,islands:islands.length,lamps:lamps.length,turf:islands,imageryAligned});
  }
  return layouts;
}

export function refineParking(input,evidence) {
  const {terrain,materials}=input;
  const layouts=buildParkingLayouts(input,evidence);
  const objects=[...parkingIslandMeshes(evidence.islands,terrain,materials),
    ...Array.from(layouts.values(),entry=>entry.meshes).flat()].filter(Boolean);
  for (const mesh of objects) mesh.receiveShadow=true;
  return {objects,layouts};
}

export function buildTransportation(input) {
  const {features,terrain,materials}=input;
  const bridges=buildBridgeSpans(features.roads,terrain,materials.landmarks);
  const rail=buildRailTracks(features.rails ?? [],terrain,materials.landmarks);
  const roads=roadMesh(features.roads.filter(road=>!bridges.built.has(road.id)),terrain,materials.roads,null,features.parking);
  if (roads) roads.receiveShadow=true;
  const {mesh,records}=buildStreetDetails(input);
  const junctions=buildJunctionAprons(input);
  const parkingLayouts=buildParkingLayouts(input);
  return {objects:[roads,mesh,junctions.mesh,bridges.mesh,rail.mesh,...Array.from(parkingLayouts.values(),entry=>entry.meshes).flat()].filter(Boolean),
    baseRoad:roads,baseStreet:mesh,streetDetails:[...records,...junctions.records,...bridges.records,...rail.records],parkingLayouts};
}

export function groupLandmarks(objects,renderedLandmarks,withheldStreetFixtures,utilityContacts) {
  const group=new Group();
  if (objects.length) group.add(...objects);
  return {objects:objects.length?[group]:[],landmarkMesh:group,renderedLandmarks,withheldStreetFixtures,utilityContacts};
}

export function buildRecreation(input) {
  const {objects,records,courtSurface,courtSpans}=buildRecreationDetails(input);
  return {objects,courtDetails:records,courtSurface,courtSpans};
}

// Input to each kit: the retained geometry and elevations for one streamed
// chunk in metres (east +x, south +z, up +y), shared materials and models.
// Output: owned scene objects, named results for comparison and diagnostics.
export const baseKits=Object.entries({
  terrain({terrain,terrainDetail,features,materials}) {
    const ground=terrainMesh(terrain,materials.terrain,features,terrainDetail);
    return {objects:[ground], terrainMesh:ground};
  },
  *buildings({terrain,features,materials}) {
    const {meshes,...coverage}=yield* buildingsMeshSteps(features,terrain,materials,6);
    for (const mesh of meshes) mesh.castShadow=mesh.receiveShadow=true;
    return {objects:meshes,...coverage};
  },
  transportation:buildTransportation,
  surfaces({terrain,features,materials,waterPlan}) {
    const objects=polygonsMeshes(features,terrain,materials,waterPlan);
    for (const mesh of objects) mesh.receiveShadow=true;
    return {objects};
  },
  recreation:buildRecreation,
  landmarks(input) {
    const {terrain,features,materials,waterPlan}=input;
    const {mesh,fenceMesh,tankMesh,rendered,withheld,utilityContacts}=landmarkMesh(features,terrain,materials.landmarks,waterPlan,materials.fenceScreen,materials.tankCoating);
    return groupLandmarks([mesh,fenceMesh,tankMesh].filter(Boolean),rendered,withheld,utilityContacts);
  },
  playgrounds(input) {
    const basePlaygrounds=buildPlaygroundDetails(input);
    return {objects:Array.from(basePlaygrounds.values(),detail=>detail.mesh),basePlaygrounds};
  },
  vegetation({terrain,features,models}) {
    const group=new Group();
    const {meshes}=treeMeshes(features,terrain,models);
    for (const mesh of meshes) group.add(mesh);
    return {objects:[group],baseTrees:group};
  },
});

export function refineTransportation(input,evidence,analysisColor) {
  if (!evidence.roads.length) return null;
  const {terrain,features,materials}=input;
  const byId=new Map(features.roads.map(road=>[road.id,road]));
  const changes=new Map();
  for (const {id,records} of evidence.roads) {
    const road=byId.get(id);
    if (!road) continue;
    changes.set(id,roadWidths(road,records));
  }
  if (!changes.size) return null;
  const affected=features.roads.filter(road=>changes.has(road.id));
  const after=roadMesh(affected,terrain,materials.roads,changes,input.features.parking);
  if (!after) return null;
  const changedRoads=[...after.userData.roadSpans.keys()];
  const highlight=highlightMesh(affected,terrain,changes,analysisColor);
  const street=input.features.crossings?.length || input.features.landmarks?.some(f=>f.kind==='traffic_signals') ||
    input.features.roads.some(road=>road.curbSides?.length || hasCorridorPaint(road)) ?
    buildStreetDetails(input,changes).mesh : null;
  const objects=[after,highlight,street].filter(Boolean);
  for (const mesh of objects) mesh.receiveShadow=mesh!==highlight;
  return {objects,after,highlight,street,changedRoads};
}

export function refineVegetation({terrain,features,models},evidence) {
  const {clearTurf,canopies}=evidence;
  if (!canopies?.length && !clearTurf) return null;
  const reconstructed=canopies?.length ? inferredTreeMeshes(features,terrain,models,canopies) : [];
  const {meshes,cleared}=treeMeshes(features,terrain,models,{clearTurf,canopies:reconstructed.length ? canopies : []});
  if (!reconstructed.length && !cleared) return null;
  const group=new Group();
  for (const mesh of [...meshes,...reconstructed]) group.add(mesh);
  group.userData.canopyPlacements=reconstructed.reduce((sum,group)=>sum+group.userData.treeCount,0);
  group.userData.fittedCrownShapes=reconstructed.reduce((sum,mesh)=>sum+(mesh.userData.fittedCrownShapes ?? 0),0);
  group.userData.observedCrownTones=reconstructed.reduce((sum,mesh)=>sum+(mesh.userData.observedCrownTones ?? 0),0);
  group.userData.cleared=cleared;
  return group;
}

function sharedApronHeight(terrain,outline,plans) {
  const box=extent(outline.outer);
  const grades=plans.filter(plan=>overlaps(box,plan.outline.box)).flatMap(plan=>{
    const grade=courtGrade(plan,terrain);
    return grade?[{ring:plan.outline.outer,height:grade.height}]:[];
  });
  const ground=(x,z)=>surfaceHeight(terrain,x,z)+.106;
  if (!grades.length) return ground;
  return (x,z)=>{
    const base=ground(x,z);
    let nearest=1.8,height=base;
    for (const grade of grades) for (const [i,[a,b]] of grade.ring.entries()) {
      const [u,v]=grade.ring[(i+1)%grade.ring.length],dx=u-a,dz=v-b;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz || 1)));
      const p=a+dx*t,q=b+dz*t,d=Math.hypot(x-p,z-q);
      if (d>=nearest) continue;
      nearest=d;
      const weight=1-d/1.8;
      const edge=grade.height(p,q)-ground(p,q);
      height=Math.max(base-.049,base+weight*weight*edge);
    }
    return height;
  };
}

export function refineRecreation({terrain,features,materials},evidence) {
  if (!evidence.surfaces?.length && !evidence.courtAprons?.length) return null;
  const group=new Group();
  for (const [ballfield,patches] of Map.groupBy(evidence.surfaces ?? [],patch=>patch.role==='ballfield')) {
    const mesh=reconstructedSurfaceMesh(patches,features,terrain,ballfield?materials.soil:materials.land);
    if (mesh) group.add(mesh);
    if (ballfield) {
      const details=buildBallfieldDetails(terrain,materials,patches,features.landmarks);
      for (const object of details.objects) group.add(object);
      group.userData.ballfieldLayouts=details.layouts;
      group.userData.ballfieldBackstops=details.backstops;
    }
  }
  if (evidence.courtAprons?.length) {
    const buffer=new MeshBuffer(), coating=new Color('#53746a');
    for (const polygon of evidence.courtAprons) buffer.draped(polygon,terrain.bounds,
      sharedApronHeight(terrain,polygon,features.courtPlans ?? []),coating,1.8);
    const mesh=buffer.mesh(materials.court);
    if (mesh) {
      mesh.receiveShadow=true;
      group.add(mesh);
      group.userData.courtAprons=evidence.courtAprons.length;
    }
  }
  if (evidence.courtEndScreens?.length) {
    const frames=new MeshBuffer(),screens=new MeshBuffer(true);
    const fences=(features.landmarks ?? []).filter(feature=>feature.kind==='fence');
    let count=0;
    for (const {points} of evidence.courtEndScreens) {
      const box=extent(points);
      if (fences.some(fence=>overlaps(fence.box,box,1.5))) continue;
      const padded=box.map((value,i)=>value+(i<2?-1.25:1.25));
      const crossesRoute=(features.roads ?? []).some(road=>overlaps(road.box,box,2) &&
        road.stations.slice(1).some((end,i)=>segmentLimits(road.stations[i],end,padded)));
      if (crossesRoute) continue;
      if (appendSportFence(frames,screens,points,terrain,3.05)) count++;
    }
    const frame=frames.mesh(materials.landmarks), screen=screens.mesh(materials.fenceScreen);
    if (frame) {frame.castShadow=frame.receiveShadow=true;group.add(frame);}
    if (screen) {screen.receiveShadow=true;group.add(screen);}
    group.userData.courtEndScreens=count;
  }
  return group.children.length?group:null;
}
