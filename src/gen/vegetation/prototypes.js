// Builds every plant prototype once: textures, geometry tiers, materials and the
// impostor atlas. Main thread.
import * as THREE from 'three';
import {createVegetationTextures} from './textures.js';
import {CROP_BEDS} from './crop-forms.js';
import {createCropMaterial,createFoliageDepth,createFoliageMaterial,createFoliagePrepass,createVegetationUniforms} from './materials.js';
import {createImpostorMaterial,createImpostorShadow} from './impostor.js';
import {bakeImpostors} from './atlas.js';
import {FORM_TINT,buildForm} from './forms.js';
import {FORM_SIZE,SHRUBS,TREES} from './species.js';
import {gainOf} from './calibration.js';

// [in0,in1,out0,out1] in metres for a 12 m tree (2 m for shrubs), stretched by size.
// Overlaps are wide and fixed: distance alone decides. 0 = no limit on that side.
// Chosen once at launch, never during play.
export const TIERS={
  high:{tree:{near:[0,0,24,38],mid:[24,38,78,112],far:[78,112,165,225],impostor:[165,225]},shrub:{near:[0,0,24,36],far:[24,36,190,260]}},
  balanced:{tree:{near:[0,0,16,26],mid:[16,26,46,70],far:[46,70,108,150],impostor:[108,150]},shrub:{near:[0,0,16,27],far:[16,27,150,210]}},
  low:{tree:{near:[0,0,11,19],mid:[11,19,32,50],far:[32,50,80,115],impostor:[80,115]},shrub:{near:[0,0,11,19],far:[11,19,100,145]}},
};
export const REFERENCE={tree:12,shrub:2};

function toGeometry(arrays) {
  const g=new THREE.BufferGeometry(),count=arrays.position.length/3,normal=new Int8Array(count*4);
  for (let k=0;k<count;k++) normal.set(arrays.normal.subarray(k*3,k*3+3),k*4);
  g.setAttribute('position',new THREE.BufferAttribute(arrays.position,3));
  g.setAttribute('normal',new THREE.BufferAttribute(normal,4,true));
  g.setAttribute('uv',new THREE.BufferAttribute(arrays.uv,2));
  g.setAttribute('vegRoot',new THREE.BufferAttribute(arrays.root,4));
  g.setAttribute('vegData',new THREE.BufferAttribute(arrays.data,4,false));
  g.setIndex(new THREE.BufferAttribute(arrays.index,1));
  return g;
}

/** Largest reach of the model: impostor frames must hold all of it. */
function extent(arrays) {
  let r=0,h=0;
  for (let k=0;k<arrays.position.length;k+=3) {
    r=Math.max(r,Math.hypot(arrays.position[k],arrays.position[k+2]));
    h=Math.max(h,arrays.position[k+1]);
  }
  return {r,h};
}

/**
 * -> {forms:{name:{group,height,reference,tiers:[{name,range,geometry,material,triangles}],shadow:{geometry,depth}}}, impostor, uniforms, textures, stats}
 */
export async function createVegetationPrototypes({renderer,uniforms=createVegetationUniforms(),base='assets/vegetation/',textureSize=512,quality='balanced',tiers=TIERS[quality]}={}) {
  const started=performance.now(),textures=await createVegetationTextures({size:textureSize,base}),painted=performance.now();
  const forms={},bake=[],stats={triangles:{}};
  for (const name of [...TREES,...SHRUBS]) {
    const group=TREES.includes(name)?'tree':'shrub',built=buildForm(name),[height]=FORM_SIZE[name];
    const crop=Object.hasOwn(CROP_BEDS,name.replace(/End$/,''));
    const reference=crop?height:REFERENCE[group],size=new THREE.Vector2(height,reference),list=[];
    for (const tier of ['near','mid','far']) {
      if (!built[tier] || !tiers[group][tier]) continue;
      const range=new THREE.Vector4(...tiers[group][tier]),wind=tier!=='far',prepass=group==='tree';
      if(crop && quality==='balanced'){
        if(tier==='near'){range.z=8;range.w=14;}
        if(tier==='far'){range.set(8,14,103,135);}
      }
      list.push({name:tier,range,geometry:toGeometry(built[tier]),triangles:built[tier].triangles,
        material:(crop?createCropMaterial:createFoliageMaterial)({textures,uniforms,size,range,wind,prepass,gain:gainOf(name,tier),spread:group==='tree'?FORM_SIZE[name][1]:0}),
        prepass:prepass?createFoliagePrepass({textures,uniforms,size,range,wind}):null});
    }
    stats.triangles[name]=Object.fromEntries(list.map(t=>[t.name,t.triangles]));
    forms[name]={name,group,height,radius:FORM_SIZE[name][1],reference,tiers:list,tint:FORM_TINT[name] ?? null,
      shadow:group==='shrub' && !crop?{geometry:list.at(-1).geometry,depth:createFoliageDepth({textures,uniforms})}:null};
    if (group==='tree') {
      const {r,h}=extent(built.near);
      bake.push({name,height:h,radius:r,reference:reference*h/height,geometry:list[0].geometry,gain:gainOf(name,'impostor')});
    }
  }
  const built=performance.now(),atlas=bakeImpostors(renderer,bake,textures);
  const impostor={index:atlas.index,atlas,range:new THREE.Vector2(...tiers.tree.impostor),
    material:createImpostorMaterial({atlas,uniforms,range:new THREE.Vector4(...tiers.tree.impostor,0,0)}),
    farMaterial:createImpostorMaterial({atlas,uniforms,range:new THREE.Vector4(),far:true}),shadow:createImpostorShadow({atlas,uniforms})};
  stats.ms={paint:painted-started,geometry:built-painted,bake:performance.now()-built};
  return {forms,impostor,uniforms,textures,stats,renderer,
    dispose() {
      textures.albedo.dispose();textures.surface.dispose();atlas.dispose();impostor.material.dispose();impostor.farMaterial.dispose();impostor.shadow.dispose();
      for (const f of Object.values(forms)) {f.shadow?.depth.dispose();for (const t of f.tiers) {t.geometry.dispose();t.material.dispose();t.prepass?.dispose();}}
    }};
}
