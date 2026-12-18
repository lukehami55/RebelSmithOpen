// Builds every plant prototype once: textures, geometry tiers, materials and the
// impostor atlas. Main thread.
import * as THREE from 'three';
import {createVegetationTextures} from './textures.js';
import {TREE_REFERENCE} from './glsl.js';
import {CROP_BEDS} from './crop-forms.js';
import {LAYER} from './layers.js';
import {createFoliageDepth,createFoliageMaterial,createFoliagePrepass,createVegetationUniforms} from './materials.js';
import {createImpostorMaterial,createImpostorShadow} from './impostor.js';
import {bakeImpostors} from './atlas.js';
import {FORM_TINT,buildForm} from './forms.js';
import {FORM_SIZE,SHRUBS,TREES} from './species.js';
import {coverOf,gainOf,growOf} from './calibration.js';

// Metres for a 12 m tree (2 m for shrubs), stretched by size; chosen once at launch, never during play. A plant is drawn whole to `full`,
// then its cards thin out (glsl.js vegGrown); each stretch between `cuts` draws only the cards that can still be seen there, from one index.
// `out`: the model folds away while the impostor, already standing from `impostor`, takes over. Solid lumps and crops keep two models.
export const TIERS={
  high:{tree:{full:24,cuts:[36,54,78],out:[102,120],impostor:[88,102]},shrub:{full:20,cuts:[34,60],out:[190,260],near:[0,0,24,36],far:[24,36,190,260]}},
  balanced:{tree:{full:17,cuts:[26,40,56],out:[72,84],impostor:[60,72]},shrub:{full:14,cuts:[24,44],out:[150,210],near:[0,0,16,27],far:[16,27,150,210]}},
  low:{tree:{full:12,cuts:[18,28,40],out:[52,61],impostor:[43,52]},shrub:{full:10,cuts:[17,32],out:[100,145],near:[0,0,11,19],far:[11,19,100,145]}},
};
export const REFERENCE={tree:TREE_REFERENCE,shrub:2};
const THIN=1.6,LEAST={tree:.05,shrub:.16};
/** How a model thins: distance of full detail, how fast, least share kept. A cone of boughs keeps every main bough to its hand-over. */
const thinOf=(name,group,t)=>/^(spruce|fir|cypress)$/.test(name)?{full:t.full*1.15,thin:1,least:.3}:{full:t.full,thin:THIN,least:LEAST[group]};
const keepAt=(d,{full,thin,least})=>Math.min(1,Math.max(least,(full/Math.max(d,full))**thin));
// Conifers are cones of strips: rather than widen few boughs, they hand over to their impostor sooner, which draws them truly.
const CONES={high:{cuts:[34,50],out:[76,90],impostor:[64,76]},balanced:{cuts:[26,38],out:[54,64],impostor:[45,54]},low:{cuts:[18,28],out:[40,47],impostor:[33,40]}};
const tiersOf=(tiers,name)=>/^(spruce|fir|cypress)$/.test(name)?{...tiers.tree,...CONES[Object.keys(TIERS).find(k=>TIERS[k]===tiers) ?? 'balanced']}:tiers.tree;

function toGeometry(arrays) {
  const g=new THREE.BufferGeometry(),count=arrays.position.length/3,normal=new Int8Array(count*4);
  for (let k=0;k<count;k++) normal.set(arrays.normal.subarray(k*3,k*3+3),k*4);
  g.setAttribute('position',new THREE.BufferAttribute(arrays.position,3));
  g.setAttribute('normal',new THREE.BufferAttribute(normal,4,true));
  g.setAttribute('uv',new THREE.BufferAttribute(arrays.uv,2));
  g.setAttribute('vegRoot',new THREE.BufferAttribute(arrays.root,4));
  g.setAttribute('vegData',new THREE.BufferAttribute(arrays.data,4,false));
  g.setAttribute('vegRank',new THREE.BufferAttribute(arrays.rank ?? new Float32Array(count),1));
  g.setIndex(new THREE.BufferAttribute(arrays.index,1));
  return g;
}
/** The same model drawing only its first `n` triangles. */
function prefix(whole,n) {
  const g=new THREE.BufferGeometry();
  for (const key of Object.keys(whole.attributes)) g.setAttribute(key,whole.getAttribute(key));
  g.setIndex(new THREE.BufferAttribute(whole.index.array.subarray(0,n*3),1));
  return g;
}
/** Triangles with rank below `k`: ranks are sorted. */
function below(ranks,k) {
  let lo=0,hi=ranks.length;
  while (lo<hi) {const m=(lo+hi)>>1;if (ranks[m]<k) lo=m+1;else hi=m;}
  return lo;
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
    const group=TREES.includes(name)?'tree':'shrub',built=buildForm(name),[height]=FORM_SIZE[name],t=group==='tree'?tiersOf(tiers,name):tiers[group];
    const crop=Object.hasOwn(CROP_BEDS,name.replace(/End$/,''));
    const reference=crop?height:REFERENCE[group],size=new THREE.Vector2(height,reference),list=[],prepass=group==='tree',spread=group==='tree'?FORM_SIZE[name][1]:0;
    // range: where lod.js draws it; fade: what the shader fades by (in0,in1,out0,out1; 0 none).
    const tier=(tierName,range,geometry,triangles,detail=new THREE.Vector4(),{wind=true,field=false,fade=range}={})=>list.push({name:tierName,range,geometry,triangles,
      material:createFoliageMaterial({textures,uniforms,size,range:fade,detail,wind,prepass,field,gain:gainOf(name,'far'),spread}),
      prepass:prepass?createFoliagePrepass({textures,uniforms,size,range:fade,detail,wind}):null});
    if (built.far) {
      // Two models, cross-faded.
      for (const which of ['near','far']) {
        const range=new THREE.Vector4(...t[which]);
        if (crop && quality==='balanced') which==='near'?range.set(0,0,8,16):range.set(8,16,74,145);
        // The trellis stays visible from above. Keep its leaves through
        // the drone's footprint, including shorter, less vigorous vines.
        if (name.startsWith('vineyard') && which==='far') {range.z=320;range.w=420;}
        tier(which,range,toGeometry(built[which]),built[which].triangles,new THREE.Vector4(0,0,0,which==='far'?1:0),{wind:which==='near',field:crop && which==='far'});
        if (name.startsWith('vineyard') && which==='far') {
          const far=list.at(-1);
          far.strips=[0,-1,1].map(side=>vineStrips(far.geometry,side));
        }
      }
    } else {
      const whole=toGeometry(built.near),{ranks}=built.near,how=thinOf(name,group,t),detail=new THREE.Vector4(how.full,how.thin,growOf(name),how.least),stops=[0,...t.cuts,t.out[1]];
      for (let i=1;i<stops.length;i++) {
        const keep=keepAt(stops[i-1],how)*1.28,n=Math.min(ranks.length,below(ranks,keep+1e-4));
        const last=i===stops.length-1,range=new THREE.Vector4(stops[i-1],stops[i-1],stops[i],stops[i]);
        tier(i===1?'near':`d${stops[i-1]}`,range,i===1?whole:prefix(whole,n),n,detail,{fade:new THREE.Vector4(0,0,last?t.out[0]:0,last?t.out[1]:0)});
      }
    }
    stats.triangles[name]=Object.fromEntries(list.map(t=>[t.name,t.triangles]));
    forms[name]={name,group,height,radius:FORM_SIZE[name][1],reference,tiers:list,tint:FORM_TINT[name] ?? null,
      shadow:group==='shrub' && !crop?{geometry:list[Math.min(1,list.length-1)].geometry,depth:createFoliageDepth({textures,uniforms})}:null};
    if (group==='tree') {
      const {r,h}=extent(built.near);
      // Baked as the model stands midway through the hand-over, thinned as it is there.
      const keep=keepAt((t.impostor[0]+t.out[1])/2,thinOf(name,group,t));
      bake.push({name,height:h,radius:built.far?r:r*1.04+.25,reference:reference*h/height,geometry:list[0].geometry,gain:gainOf(name,'impostor'),keep:built.far?1:keep,grow:built.far?0:growOf(name)});
    }
  }
  const built=performance.now(),atlas=bakeImpostors(renderer,bake,textures);
  atlas.fades=bake.map(f=>new THREE.Vector4(...tiersOf(tiers,f.name).impostor,coverOf(f.name),0));
  const impostor={index:atlas.index,atlas,range:new THREE.Vector2(...tiers.tree.impostor),
    material:createImpostorMaterial({atlas,uniforms,range:new THREE.Vector4()}),
    farMaterial:createImpostorMaterial({atlas,uniforms,range:new THREE.Vector4(),far:true}),shadow:createImpostorShadow({atlas,uniforms})};
  stats.ms={paint:painted-started,geometry:built-painted,bake:performance.now()-built};
  return {forms,impostor,uniforms,textures,stats,renderer,
    dispose() {
      textures.albedo.dispose();textures.surface.dispose();atlas.dispose();impostor.material.dispose();impostor.farMaterial.dispose();impostor.shadow.dispose();
      for (const f of Object.values(forms)) {f.shadow?.depth.dispose();for (const t of f.tiers) {
        t.geometry.dispose();t.material.dispose();t.prepass?.dispose();
        for (const strip of t.strips ?? []) strip.dispose();
      }}
    }};
}

// A ridge seen from above needs both roof faces. Seen from one side it
// needs that wall and its roof. Keep the original winding, UVs and normals.
export function vineStrips(full,side=0) {
  const g=new THREE.BufferGeometry(),{normal,vegData}=full.attributes;
  for (const [key,attribute] of Object.entries(full.attributes)) g.setAttribute(key,attribute);
  g.setIndex(new THREE.BufferAttribute(full.index.array.filter(i=>
    side?side*normal.getX(i)>0:vegData.getX(i)===LAYER.cropMass_vineyard),1));
  return g;
}
