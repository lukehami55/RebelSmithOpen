import {Box3,BufferAttribute,BufferGeometry,Mesh,Vector3} from '../vendor/three.module.js';

export function compactSurfaceAttributes(mesh) {
  const {geometry}=mesh;
  const normals=geometry.getAttribute('normal');
  if (normals && !normals.normalized) {
    const packed=Int16Array.from(normals.array,value=>Math.round(value*32767));
    geometry.setAttribute('normal',new BufferAttribute(packed,3,true));
  }
  const colors=geometry.getAttribute('color');
  if (colors && !colors.normalized) {
    const packed=Uint16Array.from(colors.array,value=>Math.round(Math.min(1,Math.max(0,value))*65535));
    geometry.setAttribute('color',new BufferAttribute(packed,3,true));
  }
}

export function packMeshes(meshes) {
  const transfer=[];
  const records=meshes.map(mesh=>{
    const attributes=Object.fromEntries(Object.entries(mesh.geometry.attributes).map(([name,attribute])=>{
      const {array,itemSize,normalized}=attribute;
      transfer.push(array.buffer);
      return [name,{array,itemSize,normalized}];
    }));
    const index=mesh.geometry.index?.array;
    if (index) transfer.push(index.buffer);
    const {windowDetail,roadSpans,waterPlanes,shoreBank}=mesh.userData;
    const box=windowDetail && mesh.geometry.boundingBox;
    return {attributes,index,material:mesh.material,receiveShadow:mesh.receiveShadow,castShadow:mesh.castShadow,
      drawRange:mesh.geometry.drawRange,windowDetail,bounds:box ? [box.min.toArray(),box.max.toArray()] : null,
      roadSpans,waterPlanes,shoreBank};
  });
  return {records,transfer};
}

export function restoreMeshes(records,materials) {
  return records.map(({attributes,index,material,receiveShadow,castShadow,drawRange,windowDetail,bounds,roadSpans,waterPlanes,shoreBank})=>{
    const geometry=new BufferGeometry();
    for (const [name,{array,itemSize,normalized}] of Object.entries(attributes)) {
      geometry.setAttribute(name,new BufferAttribute(array,itemSize,normalized));
    }
    if (index) geometry.setIndex(new BufferAttribute(index,1));
    if (drawRange) geometry.setDrawRange(drawRange.start,drawRange.count);
    if (bounds) geometry.boundingBox=new Box3(new Vector3(...bounds[0]),new Vector3(...bounds[1]));
    const mesh=new Mesh(geometry,materials[material]);
    mesh.receiveShadow=receiveShadow;
    mesh.castShadow=castShadow;
    if (windowDetail) mesh.userData.windowDetail=windowDetail;
    if (roadSpans) mesh.userData.roadSpans=roadSpans;
    if (waterPlanes) mesh.userData.waterPlanes=waterPlanes;
    if (shoreBank) mesh.userData.shoreBank=shoreBank;
    return mesh;
  });
}
