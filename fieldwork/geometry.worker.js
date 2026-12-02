import {compactSurfaceAttributes,packMeshes} from './mesh-packet.js';
import {buildingsMesh,polygonsMeshes,terrainMesh} from './mesh.js';
import {buildRecreation,buildTransportation,refineParking,refineRecreation,refineTransportation} from './scene-kits.js';
import {buildPlaygroundDetails} from './playground-kit.js';
import {landmarkMesh} from './landmark-mesh.js';

// Only the renderer needs actual materials. These tags identify the shared
// renderer-side materials when the finished geometry reaches the scene.
const materials={terrain:'terrain',land:'land',soil:'soil',roads:'roads',water:'water',landmarks:'landmarks',
  tankCoating:'tankCoating',court:'court',walls:'walls',roofs:'roofs',windows:'windows',courtMarkings:'courtMarkings',fenceScreen:'fenceScreen'};

function sendMeshResult(started,objects,roles,details) {
  const {records,transfer}=packMeshes(objects);
  postMessage({records,roles,details,elapsedMs:performance.now()-started},transfer);
}

function parkingLayoutDetails(layouts,objects) {
  return [...layouts].map(([lotIndex,{meshes,...counts}])=>[lotIndex,meshes.map(mesh=>objects.indexOf(mesh)),counts]);
}

self.onmessage=({data:{kind,terrain,terrainDetail,features,waterPlan,evidence,baseline}})=>{
  const started=performance.now();
  try {
    if (kind==='terrain') {
      const mesh=terrainMesh(terrain,materials.terrain,features,terrainDetail);
      sendMeshResult(started,[mesh],{terrainMesh:0},mesh.userData.terrainDetail);
      return;
    }

    if (kind==='buildings' || kind==='aerial roof forms') {
      const {meshes,roof,windowMeshes,...coverage}=buildingsMesh(features,terrain,materials,evidence);
      if (kind==='aerial roof forms' && ![...coverage.roofDetails.values()].some(detail=>detail.ridgeEvidence?.changed)) {
        sendMeshResult(started,[],null,coverage);
        return;
      }
      for (const mesh of meshes) mesh.castShadow=mesh.receiveShadow=true;
      sendMeshResult(started,meshes,{roof:meshes.indexOf(roof)},coverage);
      return;
    }

    if (kind==='surfaces') {
      const surfaces=polygonsMeshes(features,terrain,materials,waterPlan);
      for (const mesh of surfaces) {
        mesh.receiveShadow=true;
        if (mesh.userData.shoreBank) compactSurfaceAttributes(mesh);
      }
      sendMeshResult(started,surfaces);
      return;
    }

    if (kind==='transportation') {
      const {objects,baseRoad,baseStreet,streetDetails,parkingLayouts}=buildTransportation({terrain,features,materials});
      const layouts=parkingLayoutDetails(parkingLayouts,objects);
      sendMeshResult(started,objects,{baseRoad:objects.indexOf(baseRoad),baseStreet:objects.indexOf(baseStreet)},{streetDetails,layouts});
      return;
    }

    if (kind==='recreation') {
      const {objects,courtSurface,courtDetails,courtSpans}=buildRecreation({terrain,features,materials});
      sendMeshResult(started,objects,{courtSurface:objects.indexOf(courtSurface)},{courtDetails,courtSpans});
      return;
    }

    if (kind==='landmarks') {
      const {mesh,fenceMesh,tankMesh,rendered,withheld,utilityContacts}=landmarkMesh(features,terrain,materials.landmarks,waterPlan,materials.fenceScreen,materials.tankCoating);
      const objects=[mesh,fenceMesh,tankMesh].filter(Boolean);
      for (const object of objects) compactSurfaceAttributes(object);
      sendMeshResult(started,objects,null,{rendered,withheld,utilityContacts});
      return;
    }

    if (kind==='aerial parking') {
      const {objects,layouts}=refineParking({terrain,features,materials},evidence);
      sendMeshResult(started,objects,null,parkingLayoutDetails(layouts,objects));
      return;
    }

    if (kind==='aerial ground') {
      const group=refineRecreation({terrain,features,materials},evidence);
      sendMeshResult(started,group?.children ?? [],null,group?.userData ?? {});
      return;
    }

    if (kind==='playgrounds' || kind==='aerial playgrounds') {
      const details=[...buildPlaygroundDetails({terrain,features,materials},evidence,baseline).values()];
      sendMeshResult(started,details.map(p=>p.mesh),null,details.map(p=>p.record));
      return;
    }

    if (kind!=='aerial roads') throw Error('Unknown mesh job');
    const transport=refineTransportation({terrain,features,materials},{roads:evidence},'analysis');
    if (!transport) {
      sendMeshResult(started,[]);
      return;
    }
    const {objects}=transport;
    const roles=Object.fromEntries(['after','highlight','street'].map(key=>[key,objects.indexOf(transport[key])]));
    sendMeshResult(started,objects,roles,transport.changedRoads);
  } catch (error) {
    postMessage({error:error.message});
  }
};
