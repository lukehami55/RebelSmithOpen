import * as THREE from '../vendor/three.module.js';

export function assembleTreeForms(models,forms) {
  return forms.map((form,index)=>{
    const asset=models[index], treeBounds=new THREE.Box3();
    const tiers=form.map((parts,level)=>parts.map(({position,normal,uv,index:indices},part)=>{
      const isCrown=part===1;
      const material=isCrown?(level===0?asset.nearLeaf:asset.leaf):(level===0?asset.bark:asset.distantBark);
      if (isCrown) {
        const [w,s,e,n]=material.map.userData.sprayBounds;
        for (let i=0;i<uv.length;i+=2) {
          uv[i]=.008+.484*(w+(e-w)*uv[i]);
          uv[i+1]=s+(n-s)*uv[i+1];
        }
      }
      const geometry=new THREE.BufferGeometry()
        .setAttribute('position',new THREE.BufferAttribute(position,3))
        .setAttribute('normal',new THREE.BufferAttribute(normal,3))
        .setAttribute('uv',new THREE.BufferAttribute(uv,2))
        .setIndex(new THREE.BufferAttribute(indices,1));
      geometry.computeBoundingBox();
      treeBounds.union(geometry.boundingBox);
      return {geometry,material,tint:isCrown?'leaves':'kitBark',crown:isCrown};
    }));
    return {index,tiers,treeBounds};
  });
}

export function loadProceduralTreeArt(models) {
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./ez-tree.worker.js',import.meta.url),{type:'module'});
    const timer=setTimeout(()=>{worker.terminate();reject(new Error('Tree geometry timed out'));},3500);
    const finish=()=>{
      clearTimeout(timer);
      worker.terminate();
    };
    worker.onerror=()=>{
      finish();
      reject(new Error('Tree geometry worker unavailable'));
    };
    worker.onmessage=({data:{forms,error}})=>{
      finish();
      if (error) {reject(new Error(error));return;}
      try {resolve(assembleTreeForms(models,forms));} catch (error) {reject(error);}
    };
    worker.postMessage(models.map(asset=>({height:asset.height,radii:asset.crownRadii})));
  });
}

async function jsonAsset(name) {
  const response=await fetch(`./quality/${name}.json`,{signal:AbortSignal.timeout(12000)});
  if (!response.ok) throw new Error('Tree mesh unavailable');
  return response.json();
}

function reducedGeometry({position,normal,uv,index}) {
  return new THREE.BufferGeometry()
    .setAttribute('position',new THREE.Float32BufferAttribute(position,3))
    .setAttribute('normal',new THREE.Int16BufferAttribute(normal,3,true))
    .setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    .setIndex(new THREE.Uint16BufferAttribute(index,1));
}

// Increase coverage inside the authored crown envelope. All distance
// models retain the same stem, colour material and outer crown dimensions.
function fillCrown(geometry) {
  geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  const pos=geometry.attributes.position;
  for (let i=0;i+3<pos.count;i+=4) {
    let cx=0,cy=0,cz=0;
    for (let j=i;j<i+4;j++) {cx+=pos.getX(j)*.25;cy+=pos.getY(j)*.25;cz+=pos.getZ(j)*.25;}
    for (let j=i;j<i+4;j++) pos.setXYZ(j,
      THREE.MathUtils.clamp(cx+1.71*(pos.getX(j)-cx),min.x,max.x),
      THREE.MathUtils.clamp(cy+1.71*(pos.getY(j)-cy),min.y,max.y),
      THREE.MathUtils.clamp(cz+1.71*(pos.getZ(j)-cz),min.z,max.z));
  }
}
function combineParts(parts) {
  const count=parts.reduce((total,g)=>total+g.attributes.position.count,0);
  const position=new Float32Array(count*3),normal=new Int16Array(count*3),uv=new Float32Array(count*2);
  const index=new Uint16Array(parts.reduce((total,g)=>total+g.index.count,0));
  let start=0,face=0;
  for (const [part,geometry] of parts.entries()) {
    const {attributes}=geometry;
    const offsetX=part===1?.5:0,offsetY=part===2?.5:0;
    position.set(attributes.position.array,start*3);
    normal.set(attributes.normal.array,start*3);
    for (let i=0;i<attributes.uv.count;i++) {
      uv[(start+i)*2]=offsetX+.03125+THREE.MathUtils.clamp(attributes.uv.getX(i),0,1)*.4375;
      uv[(start+i)*2+1]=offsetY+.03125+THREE.MathUtils.clamp(attributes.uv.getY(i),0,1)*.4375;
    }
    for (const vertex of geometry.index.array) index[face++]=start+vertex;
    start+=attributes.position.count;
  }
  return new THREE.BufferGeometry()
    .setAttribute('position',new THREE.BufferAttribute(position,3))
    .setAttribute('normal',new THREE.BufferAttribute(normal,3,true))
    .setAttribute('uv',new THREE.BufferAttribute(uv,2))
    .setIndex(new THREE.BufferAttribute(index,1));
}

async function loadForm(index,asset,loader) {
  const [data,lods,map]=await Promise.all([jsonAsset(`tree-${index}`),jsonAsset(`tree-lods-${index}`),
    loader.loadAsync(`./quality/tree-${index}-finish.webp`)]);
  const geometryLoader=new THREE.BufferGeometryLoader();
  const full=data.map(part=>geometryLoader.parse(part));
  full[1].computeBoundingBox();
  const crown=full[1].boundingBox;
  const rx=Math.max(-crown.min.x,crown.max.x),rz=Math.max(-crown.min.z,crown.max.z);
  const fit=[asset.crownRadii[0]/rx,asset.bounds.max.y/crown.max.y,asset.crownRadii[1]/rz];
  const treeBounds=new THREE.Box3();
  map.flipY=false;
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const material=new THREE.MeshLambertMaterial({map,alphaTest:.29,side:THREE.DoubleSide});
  material.customProgramCacheKey=()=> 'authored-foliage-transmission';
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.079,.112,.059);');
  };
  const tiers=[full,...lods.map(parts=>parts.map(reducedGeometry))].map(parts=>{
    fillCrown(parts[1]);
    const geometry=combineParts(parts).scale(...fit);
    geometry.computeBoundingBox();
    treeBounds.union(geometry.boundingBox);
    return [{geometry,material,tint:'artistLeaves',crown:true}];
  });
  return {index,tiers,treeBounds};
}

export async function loadTreeArt(models) {
  const loader=new THREE.TextureLoader();
  const results=await Promise.allSettled(models.slice(0,3).map((asset,index)=>loadForm(index,asset,loader)));
  return results.flatMap(result=>result.status==='fulfilled'?[result.value]:[]);
}
