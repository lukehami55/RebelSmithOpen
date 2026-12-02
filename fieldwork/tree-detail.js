import {Box3,DynamicDrawUsage,Group,InstancedBufferAttribute,InstancedMesh,Sphere,Vector4} from '../vendor/three.module.js';

const transitionMaterials=new WeakMap();
const bandUniforms={artist:{value:new Vector4()},procedural:{value:new Vector4()}};

export function treeDetailBands(distance,closeScale,artist) {
  const near=artist?Math.min(30,distance*closeScale*.72):distance*closeScale;
  const middle=distance*(artist?1.48:1.95);
  return [near*.74,near*1.24,middle*.84,middle*1.17];
}

function fadeMaterial(source,level,artist) {
  const type=artist?'artist':'procedural';
  let variants=transitionMaterials.get(source);
  if (!variants) transitionMaterials.set(source,variants=new Map());
  const key=`tree-distance-${type}-${level}`;
  if (variants.has(key)) return variants.get(key);
  const material=source.clone();
  material.customProgramCacheKey=()=>`${source.customProgramCacheKey()}-${key}`;
  material.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer);
    shader.uniforms.treeBands=bandUniforms[type];
    const band=['vec2(0.0,nearMix)','vec2(nearMix,middleMix)','vec2(middleMix,1.0)'][level];
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      `#include <common>\nflat varying vec2 treeCoverage; uniform vec4 treeBands;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float treeRange=distance(cameraPosition,(modelMatrix*instanceMatrix[3]).xyz);
        float nearMix=1.0-smoothstep(treeBands.x,treeBands.y,treeRange);
        float middleMix=1.0-smoothstep(treeBands.z,treeBands.w,treeRange);
        treeCoverage=${band};`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>\nflat varying vec2 treeCoverage;`)
      .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        if (treeCoverage.y<=treeCoverage.x) discard;
        if (treeCoverage.x>0.0 || treeCoverage.y<1.0) {
          float door=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
          if (door<treeCoverage.x || door>=treeCoverage.y) discard;
        }`);
  };
  variants.set(key,material);
  return material;
}

function instanceTier(asset,level,capacity) {
  const artist=Boolean(asset.qualityTiers);
  const canopy=[asset.canopy,asset.canopyMid,asset.canopyFar][level];
  const trunk=[asset.trunk,asset.trunkMid,asset.trunkFar][level];
  const leaf=[asset.nearLeaf,asset.leaf,asset.distantLeaf][level];
  const specs=asset.qualityTiers?.[level] ?? [
    {geometry:trunk,material:level===0?asset.bark:asset.distantBark,tint:'bark'},
    {geometry:canopy,material:leaf,tint:'leaves',crown:true},
  ];
  const matrix=new InstancedBufferAttribute(new Float32Array(capacity*16),16).setUsage(DynamicDrawUsage);
  const parts=specs.map(({geometry,material,tint,crown})=>{
    const mesh=new InstancedMesh(geometry,fadeMaterial(material,level,artist),capacity);
    mesh.instanceMatrix=matrix;
    mesh.instanceColor=new InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(DynamicDrawUsage);
    mesh.castShadow=level===0 || artist && level===1;
    mesh.receiveShadow=true;
    mesh.count=0;
    mesh.visible=false;
    Object.assign(mesh.userData,{treeTier:level,treeCrowns:crown,treeArt:artist});
    return {mesh,tint};
  });
  return {parts,matrix,count:0,box:new Box3(),sphere:new Sphere()};
}

function upload(attribute,count) {
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,count*attribute.itemSize);
  attribute.needsUpdate=true;
}

// A spatial batch keeps cheap culling. Each occupied detail tier has a
// compact instance list, so one close tree cannot promote the whole batch.
export function treeDetailGroup(asset,placements,stats) {
  const group=new Group();
  const tiers=new Array(3), levels=new Uint8Array(placements.length).fill(4);
  Object.assign(group.userData,stats,{treeCount:placements.length});

  function rebuild(level) {
    let tier=tiers[level], count=0;
    tier?.box.makeEmpty();
    for (const [i,placement] of placements.entries()) {
      if (!(levels[i] & 1<<level)) continue;
      if (!tier) {
        tier=tiers[level]=instanceTier(asset,level,placements.length);
        group.add(...tier.parts.map(({mesh})=>mesh));
      }
      tier.matrix.array.set(placement.matrix,count*16);
      for (const {mesh,tint} of tier.parts) mesh.instanceColor.array.set(placement[tint],count*3);
      tier.box.union(placement.bounds);
      count++;
    }
    if (!tier) return;
    const {parts,matrix,box,sphere}=tier;
    tier.count=count;
    if (count) box.getBoundingSphere(sphere);
    for (const {mesh} of parts) {
      mesh.count=count;
      mesh.visible=count>0;
      if (!count) continue;
      mesh.boundingBox=box;
      mesh.boundingSphere=sphere;
      upload(mesh.instanceColor,count);
    }
    if (count) upload(matrix,count);
  }

  rebuild(2);
  group.userData.updateTreeInstances=(camera,distance,rangeLimit)=>{
    const far=tiers[2];
    const bands=bandUniforms[asset.qualityTiers?'artist':'procedural'].value;
    const [nearStart,nearEnd,middleStart,middleEnd]=bands;
    // Include a margin around both crossfades so a moving camera still has
    // both meshes between instance-list refreshes.
    const margin=11;
    const allFar=far.count===placements.length && far.box.distanceToPoint(camera)>=middleEnd+margin;
    if (allFar) {
      let changed=false;
      for (const {mesh} of far.parts) {
        mesh.visible=far.count>0 && far.box.distanceToPoint(camera)<rangeLimit;
        if (mesh.castShadow) {mesh.castShadow=false;changed=true;}
      }
      return changed;
    }
    let changed=0;
    for (const [i,{matrix}] of placements.entries()) {
      const current=levels[i];
      const range=Math.hypot(camera.x-matrix[12],camera.y-matrix[13],camera.z-matrix[14]);
      const level=Number(range<nearEnd+margin) |
        (range>nearStart-margin && range<middleEnd+margin ? 2:0) |
        (range>middleStart-margin ? 4:0);
      if (level===current) continue;
      levels[i]=level;
      changed|=current^level;
    }
    for (let level=0;level<tiers.length;level++) if ((changed>>level)&1) rebuild(level);
    let shadow=Boolean(changed&(asset.qualityTiers?7:1));
    if (asset.qualityTiers) {
      const cast=far.count>0 && far.box.distanceToPoint(camera)<Math.max(112,distance*1.75);
      for (const {mesh} of far.parts) {
        mesh.visible=far.count>0 && far.box.distanceToPoint(camera)<rangeLimit;
        if (mesh.castShadow!==cast) {mesh.castShadow=cast;shadow=true;}
      }
    }
    return shadow;
  };
  return group;
}

export function updateTreeDetail(root,cameraPosition,distance=115,closeScale=1,rangeLimit=Infinity) {
  bandUniforms.artist.value.fromArray(treeDetailBands(distance,closeScale,true));
  bandUniforms.procedural.value.fromArray(treeDetailBands(distance,closeScale,false));
  let shadowChanged=false;
  root.traverseVisible(group=>{
    if (group.userData.updateTreeInstances?.(cameraPosition,distance,rangeLimit)) shadowChanged=true;
  });
  return shadowChanged;
}

export function visibleTreeDetail(root) {
  const trees=[0,0,0], triangles=[0,0,0], batches=[0,0,0], artistTrees=[0,0,0];
  let mappedLeafType=0,mappedTreeDimensions=0;
  root.traverseVisible(mesh=>{
    mappedLeafType+=mesh.userData.mappedLeafType ?? 0;
    mappedTreeDimensions+=mesh.userData.mappedTreeDimensions ?? 0;
    const level=mesh.userData.treeTier;
    if (level===undefined) return;
    if (mesh.userData.treeCrowns) {
      trees[level]+=mesh.count;
      if (mesh.userData.treeArt) artistTrees[level]+=mesh.count;
    }
    triangles[level]+=(mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)*mesh.count/3;
    batches[level]++;
  });
  return {trees,triangles,batches,artistTrees,mappedLeafType,mappedTreeDimensions};
}
