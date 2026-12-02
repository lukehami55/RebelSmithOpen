// Measures scene.environment as a six-direction ambient cube by lighting six white
// texels with three's own Lambert, so it matches whatever the renderer does.
import * as THREE from 'three';

const AXES=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];

/** Fills uniforms.uSky with irradiance (before the diffuse BRDF) for +x,-x,+y,-y,+z,-z. */
export function measureAmbient(renderer,scene,uniforms) {
  const target=new THREE.WebGLRenderTarget(6,1,{type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false});
  const stage=new THREE.Scene(),camera=new THREE.OrthographicCamera(0,6,1,0,-1,1),geometry=new THREE.BufferGeometry(),position=[],normal=[],index=[];
  AXES.forEach((n,i)=>{
    position.push(i,0,0,i+1,0,0,i+1,1,0,i,1,0);
    for (let k=0;k<4;k++) normal.push(...n);
    index.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
  });
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  geometry.setIndex(index);
  const material=new THREE.MeshLambertMaterial({color:0xffffff});
  stage.environment=scene.environment;
  stage.environmentIntensity=scene.environmentIntensity ?? 1;
  stage.environmentRotation.copy(scene.environmentRotation);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.frustumCulled=false;
  stage.add(mesh);
  const saved=[renderer.getRenderTarget(),renderer.toneMapping,renderer.shadowMap.autoUpdate],pixels=new Float32Array(24);
  renderer.toneMapping=THREE.NoToneMapping;
  renderer.shadowMap.autoUpdate=false;
  renderer.setRenderTarget(target);
  renderer.render(stage,camera);
  renderer.readRenderTargetPixels(target,0,0,6,1,pixels);
  renderer.setRenderTarget(saved[0]);
  renderer.toneMapping=saved[1];
  renderer.shadowMap.autoUpdate=saved[2];
  for (let i=0;i<6;i++) uniforms.uSky.value[i].set(pixels[i*4],pixels[i*4+1],pixels[i*4+2]).multiplyScalar(Math.PI);
  target.dispose();geometry.dispose();material.dispose();
  return uniforms.uSky.value;
}
