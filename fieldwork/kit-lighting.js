import * as THREE from '../vendor/three.module.js';
import {HDRLoader} from '../vendor/hdr-loader.js';

// GoAnywhere Quality Kit's late-afternoon art direction and solar calibration.
export const lightProfile={
  exposure:1.12,
  skyIntensity:1.24,
  environmentIntensity:.42,
  hemisphere:['#d3e4fa','#a6a08c',.92],
  sun:['#ffe3be',4.05],
  shadow:{radius:1.95,normalBias:.04,bias:-.0002},
  fogNear:105,
};
const bearing=Math.PI*11/12, elevation=(.571289-.5)*Math.PI;
const panoramaOffset=.637452-.5-bearing/(2*Math.PI);
export const sunlight=new THREE.Vector3(Math.cos(elevation)*Math.cos(bearing),Math.sin(elevation),
  Math.cos(elevation)*Math.sin(bearing));
export const fogColor=new THREE.Color('#c7d3e3');
const right=new THREE.Vector3(sunlight.z,0,-sunlight.x).normalize();
const up=new THREE.Vector3().crossVectors(sunlight,right).normalize();
const target=new THREE.Vector3();

const fallbackPanorama=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);
fallbackPanorama.needsUpdate=true;
export const skyUniforms={
  skyPhoto:{value:fallbackPanorama},
  skyReady:{value:0},
};

// Three r161 has no environmentRotation. Align the pixels once so the
// backdrop and the prefiltered environment see the same solar azimuth.
export function orientPanorama(texture,turns=panoramaOffset) {
  const {data,width,height}=texture.image;
  const step=((Math.round(width*turns)%width)+width)%width, channels=data.length/(width*height);
  const shifted=new data.constructor(data.length);
  const stride=width*channels, start=step*channels;
  for (let offset=0;offset<data.length;offset+=stride) {
    shifted.set(data.subarray(offset+start,offset+stride),offset);
    shifted.set(data.subarray(offset,offset+start),offset+stride-start);
  }
  texture.image.data=shifted;
  return texture;
}

export async function loadKitLighting(renderer,scene) {
  const hdr=orientPanorama(await new HDRLoader().loadAsync('./quality/late-afternoon.hdr'));
  hdr.mapping=THREE.EquirectangularReflectionMapping;
  hdr.wrapS=THREE.RepeatWrapping;
  hdr.needsUpdate=true;
  skyUniforms.skyPhoto.value=hdr;
  skyUniforms.skyReady.value=1;
  const prefilter=new THREE.PMREMGenerator(renderer);
  try {
    scene.environment=prefilter.fromEquirectangular(hdr).texture;
  } finally {
    prefilter.dispose();
  }
}

export function positionKitSun(sun,x,y,z,agl) {
  const reach=agl>25?230:120, camera=sun.shadow.camera;
  if (camera.right!==reach) {
    Object.assign(camera,{left:-reach,right:reach,top:reach,bottom:-reach});
    camera.updateProjectionMatrix();
  }
  const texel=(reach*2)/sun.shadow.mapSize.x;
  target.set(x,y,z);
  const u=Math.round(target.dot(right)/texel)*texel;
  const v=Math.round(target.dot(up)/texel)*texel;
  const depth=target.dot(sunlight);
  sun.target.position.copy(right).multiplyScalar(u).addScaledVector(up,v).addScaledVector(sunlight,depth);
  sun.position.copy(sun.target.position).addScaledVector(sunlight,800);
  sun.target.updateMatrixWorld();
}
