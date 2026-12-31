// Builds every plant prototype once: textures, geometry tiers, materials and the
// impostor atlas. The grown trees (kinds.js) share one geometry, one table of models and one set of tiers. Main thread.
import * as THREE from 'three';
import {createVegetationTextures} from './textures.js';
import {TREE_REFERENCE} from './glsl.js';
import {CROP_BEDS} from './crop-forms.js';
import {SHADOWED,WOOD_STAYS,createFoliageDepth,createGroveDepth,createFoliageMaterial,createFoliagePrepass,createVegetationUniforms} from './materials.js';
import {createImpostorMaterial,createImpostorShadow} from './impostor.js';
import {createAtlas} from './atlas.js';
import {createGroves} from './grove.js';
import {sendRows} from '../../render/send-layers.js';
import {BUSHES,LOW} from './bushes.js';
import {GROWN,KINDS,roster} from './kinds.js';
import {LAYER} from './layers.js';
import {FORM_TINT,buildForm} from './forms.js';
import {FORM_SIZE,SHRUBS,TREES} from './species.js';
import {coverOf,gainOf,growOf} from './calibration.js';

// Metres for a 12 m tree (2 m for shrubs), stretched by size; chosen once at launch, never during play. A plant is drawn whole to `full`,
// then its cards thin out (glsl.js vegGrown); each stretch between `cuts` draws only the cards that can still be seen there, from one index.
// `out`: the model folds away while the impostor, already standing from `impostor`, takes over: while a quarter of the twigs is left. With fewer,
// the branch cards alone make the crown, and its far picture is the better likeness. (Not so without High's finer screen: there the picture
// would stand larger than it was taken, and the model stays until it does not.) Solid lumps and crops keep two models.
export const TIERS={
  high:{tree:{full:46,cuts:[56,68,82],out:[86,100],impostor:[74,86]},shrub:{full:20,cuts:[34,60],out:[190,260],near:[0,0,24,36],far:[24,36,190,260]},bush:{full:20,cuts:[26,36,58],out:[180,245]}},
  balanced:{tree:{full:28,cuts:[35,45,58],out:[72,84],impostor:[60,72]},shrub:{full:14,cuts:[24,44],out:[150,210],near:[0,0,16,27],far:[16,27,150,210]},bush:{full:17,cuts:[22,31,52],out:[140,195]}},
  low:{tree:{full:20,cuts:[25,32,42],out:[52,61],impostor:[43,52]},shrub:{full:10,cuts:[17,32],out:[100,145],near:[0,0,11,19],far:[11,19,100,145]},bush:{full:14,cuts:[19,28],out:[95,135]}},
};
export const REFERENCE={tree:TREE_REFERENCE,shrub:2};
// Bushes thin as the shrubs that are not grown do, down to their branch cards.
const THIN={tree:2.15,shrub:1.6,bush:2.1},LEAST={tree:.05,shrub:.16,bush:.1};
/** How a model thins: distance of full detail, how fast, least share kept. */
const thinOf=(group,t)=>({full:t.full,thin:THIN[group],least:LEAST[group]});
const keepAt=(d,{full,thin,least})=>Math.min(1,Math.max(least,(full/Math.max(d,full))**thin));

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
 * -> {forms:{name:{group,height,reference,tiers:[{name,range,geometry,material,triangles}],shadow:{geometry,depth},models?}}, grove, impostor, uniforms, textures, stats}
 */
export async function createVegetationPrototypes({renderer,uniforms=createVegetationUniforms(),base='assets/vegetation/',textureSize=512,quality='balanced',tiers=TIERS[quality]}={}) {
  const started=performance.now(),[{trees:grove,bushes},textures]=await Promise.all([createGroves({quality}),createVegetationTextures({renderer,size:textureSize,base})]),painted=performance.now();
  // (The trees' table is 29 MB: not in one frame.)
  if (renderer) for (const {corners} of [grove,bushes]) await sendRows(renderer,corners);
  const forms={},stats={triangles:{}},t=tiers.tree,how=thinOf('tree',t);
  // Baked as the model stands midway through the hand-over, thinned as it is there.
  const handover=keepAt((t.impostor[0]+t.out[1])/2,how),reference=REFERENCE.tree,baked={};
  // (Of the grown ones a small one comes to its hand-over in any stretch: all of them know where it is.)
  const stretches=(group,ranks,geometry,make,thin=group,everywhere=false)=>{
    const t=tiers[group],how=thinOf(thin,t),stops=[0,...t.cuts,t.out[1]];
    for (let i=1;i<stops.length;i++) {
      const last=i===stops.length-1,range=new THREE.Vector4(stops[i-1],stops[i-1],stops[i],stops[i]),n=ranks(keepAt(stops[i-1],how));
      make(i===1?'near':`d${stops[i-1]}`,range,geometry(n,i===1),n,how,new THREE.Vector4(0,0,...(last || everywhere?t.out:[0,0])));
    }
  };
  const pulled=(grove,group,thin,forms)=>{
    const list=[];
    stretches(group,keep=>grove.quadsAt(keep,forms),n=>grove.geometry(n),(name,range,geometry,n,how,fade)=>{
      const detail=new THREE.Vector4(how.full,how.thin,0,how.least),size=new THREE.Vector2(grove.reference,grove.reference);
      list.push({name,range,geometry,triangles:n*2,material:createFoliageMaterial({textures,uniforms,size,range:fade,detail,prepass:true,grove}),prepass:createFoliagePrepass({textures,uniforms,size,range:fade,detail,grove}),
        // Bare (glsl.js BARE_SHARE): from the same table, with the thin wood that stays longer; and its trunk and limbs, without the leaves.
        twigs:{geometry:grove.geometry(grove.quadsAt(Math.min(1,keepAt(range.x,how)*WOOD_STAYS),forms,'twigs')),material:createFoliageMaterial({textures,uniforms,size,range:fade,detail,grove,twigs:true})},
        bark:{geometry:grove.geometry(grove.quadsAt(keepAt(range.x,how),forms,'bark')),material:createFoliageMaterial({textures,uniforms,size,range:fade,detail,grove,bark:true})}});
    },thin,true);
    return list;
  };
  const shared=pulled(grove,'tree','tree',null),low=n=>LOW.has(n),high=n=>!LOW.has(n),depth=createGroveDepth({textures,uniforms,grove:bushes});
  const [garden,shrubs]=[low,high].map(which=>({tiers:pulled(bushes,'bush','bush',which),shadow:{geometry:bushes.geometry(bushes.quadsAt(SHADOWED/1.28,which)),depth}}));
  for (const name of [...TREES,...SHRUBS]) {
    const group=TREES.includes(name)?'tree':'shrub',[height,radius]=FORM_SIZE[name];
    if (KINDS[name]) {
      forms[name]={name,group,height,radius,reference,tiers:shared,tint:null,shadow:null,models:grove.of[name],grove};
      stats.triangles[name]=Object.fromEntries(shared.map(t=>[t.name,t.triangles]));
      continue;
    }
    if (BUSHES[name]) {
      const own=LOW.has(name)?garden:shrubs;
      forms[name]={name,group,height,radius,reference:bushes.reference,tiers:own.tiers,tint:(BUSHES[name].tint ?? [1,1,1]).map(v=>v*1.2),shadow:own.shadow,models:bushes.of[name],grove:bushes};
      stats.triangles[name]=Object.fromEntries(own.tiers.map(t=>[t.name,t.triangles]));
      continue;
    }
    const built=buildForm(name),t=tiers[group],crop=Object.hasOwn(CROP_BEDS,name.replace(/End$/,''));
    const size=new THREE.Vector2(height,crop?height:REFERENCE[group]),list=[],prepass=group==='tree',spread=group==='tree'?radius:0;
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
      }
    } else {
      const whole=toGeometry(built.near),{ranks}=built.near;
      stretches(group,keep=>Math.min(ranks.length,below(ranks,keep*1.28+1e-4)),(n,all)=>all?whole:prefix(whole,n),
        (tierName,range,geometry,n,how,fade)=>tier(tierName,range,geometry,n,new THREE.Vector4(how.full,how.thin,growOf(name),how.least),{fade}));
    }
    stats.triangles[name]=Object.fromEntries(list.map(t=>[t.name,t.triangles]));
    forms[name]={name,group,height,radius,reference:size.y,tiers:list,tint:FORM_TINT[name] ?? null,
      shadow:group==='shrub' && !crop?{geometry:list[Math.min(1,list.length-1)].geometry,depth:createFoliageDepth({textures,uniforms})}:null};
    if (group==='tree') {
      const {r,h}=extent(built.near);
      baked[name]={height:h,radius:r*1.04+.25,geometry:list[0].geometry,keep:handover,dye:FORM_TINT[name]};
    }
  }
  const soft=quality!=='high',built=performance.now(),atlas=createAtlas(renderer,{room:TREES.length-GROWN.length+roster(quality).length,textures,grove}),fade=name=>[...t.impostor,coverOf(name)];
  const spec=(name,{height,radius,...rest})=>({name,height,radius,reference:reference*height/FORM_SIZE[name][0],gain:gainOf(name,'impostor'),fade:fade(name),grow:growOf(name),...rest});
  // The trees that are not grown have a layer each from the start.
  const others=Object.keys(baked),index=Object.fromEntries(atlas.add(others.map(n=>spec(n,baked[n]))).map((layer,i)=>[others[i],layer]));
  const impostor={atlas,index,range:new THREE.Vector2(...t.impostor),
    /** Layers for these grown models, baked now. */
    bake:models=>atlas.add(models.map(m=>{const {form,h,r}=grove.models[m];return spec(form,{height:h,radius:r*1.02+.2,model:m,keep:1,bough:[LAYER['bough_'+KINDS[form].leaf],KINDS[form].spray*2]});})),
    material:createImpostorMaterial({atlas,uniforms,range:new THREE.Vector4(),soft}),
    twigMaterial:createImpostorMaterial({atlas,uniforms,range:new THREE.Vector4(...t.out,0,0),twigs:true}),
    farMaterial:createImpostorMaterial({atlas,uniforms,range:new THREE.Vector4(),far:true,soft}),shadow:createImpostorShadow({atlas,uniforms,textures})};
  stats.ms={paint:painted-started,geometry:built-painted,bake:performance.now()-built};
  return {forms,grove,bushes,impostor,uniforms,textures,stats,renderer,
    dispose() {
      textures.albedo.dispose();textures.surface.dispose();textures.flecks?.dispose();atlas.dispose();grove.dispose();bushes.dispose();impostor.material.dispose();impostor.twigMaterial.dispose();impostor.farMaterial.dispose();impostor.shadow.dispose();
      for (const f of Object.values(forms)) {f.shadow?.depth.dispose();for (const t of f.tiers) {t.geometry.dispose();t.material.dispose();t.prepass?.dispose();for (const part of [t.twigs,t.bark]) {part?.geometry.dispose();part?.material.dispose();}}}
    }};
}
