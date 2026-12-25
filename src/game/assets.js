// Model loading with the decoders the kept assets need (meshopt, KTX2).
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import * as THREE from 'three';

export function createAssets(renderer,{base='assets/game/'}={}) {
  const root=new URL(base,document.baseURI).href;
  // Own copy of the transcoder: the loader's default URL breaks under Vite's dependency optimiser.
  const ktx2=new KTX2Loader().setTranscoderPath(root+'basis/').detectSupport(renderer);
  const loader=new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
  const cache=new Map();
  return {
    renderer,
    load(name) {
      if (!cache.has(name)) cache.set(name,loader.loadAsync(root+name).catch(e=>{console.warn(`game asset ${name}: ${e.message}`);return null;}));
      return cache.get(name);
    },
    dispose() {ktx2.dispose();},
  };
}

/** Copy a mesh's geometry into plain float position, normal and uv, baked by a matrix. */
export function bakedGeometry(mesh,matrix) {
  const src=mesh.geometry,out=new THREE.BufferGeometry();
  for (const [name,size] of [['position',3],['normal',3],['uv',2]]) {
    const a=src.attributes[name],n=src.attributes.position.count,f=new Float32Array(n*size);
    if (a) for (let i=0;i<n;i++) {f[i*size]=a.getX(i);f[i*size+1]=a.getY(i);if (size===3) f[i*size+2]=a.getZ(i);}
    out.setAttribute(name,new THREE.BufferAttribute(f,size));
  }
  const n=src.attributes.position.count;
  out.setIndex(src.index?new THREE.BufferAttribute(Uint32Array.from(src.index.array),1):new THREE.BufferAttribute(Uint32Array.from({length:n},(_,i)=>i),1));
  if (!src.attributes.normal) out.computeVertexNormals();
  out.applyMatrix4(matrix);
  if (matrix.determinant()<0) {const ix=out.index.array;for (let t=0;t<ix.length;t+=3) {const q=ix[t+1];ix[t+1]=ix[t+2];ix[t+2]=q;}}
  return out;
}
