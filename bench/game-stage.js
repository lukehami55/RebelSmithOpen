// Renderer, sky and sun for the game bench. The real render kit replaces this.
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';

export function createStage(canvas) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.72;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.15,2500);
  const sun=new THREE.DirectionalLight(0xfff1dc,3.6),dir=new THREE.Vector3(.45,.62,.38).normalize();
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:320});
  sun.shadow.bias=-.0003;sun.shadow.normalBias=.04;
  scene.add(sun,sun.target);
  const sky=new Sky();
  sky.scale.setScalar(2000);
  const u=sky.material.uniforms;
  u.turbidity.value=3;u.rayleigh.value=1.4;u.mieCoefficient.value=.004;u.mieDirectionalG.value=.8;u.sunPosition.value.copy(dir);
  scene.add(sky);
  scene.fog=new THREE.Fog(0xb9c9d6,250,1100);
  // A simple painted environment: sky gradient over ground, enough for reflections.
  const pmrem=new THREE.PMREMGenerator(renderer),envScene=new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,24),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{uSun:{value:dir}},
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;uniform vec3 uSun;void main(){vec3 d=normalize(v);float h=d.y;
      vec3 sky=mix(vec3(.75,.84,.95),vec3(.16,.34,.72),pow(max(h,0.),.55)),ground=mix(vec3(.2,.21,.17),vec3(.12,.13,.1),-h);
      vec3 c=mix(ground,sky,smoothstep(-.02,.04,h));float cl=smoothstep(.55,.8,sin(d.x*7.+sin(d.z*5.)*1.6)*.5+.5)*smoothstep(.05,.3,h)*.5;c=mix(c,vec3(1.),cl);
      c+=vec3(8.,7.2,6.)*pow(max(dot(d,uSun),0.),400.);gl_FragColor=vec4(c,1.);}`})));
  scene.environment=pmrem.fromScene(envScene,.01,.1,100).texture;
  scene.environmentIntensity=.85;
  const size=()=>{const w=innerWidth,h=innerHeight;renderer.setPixelRatio(1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
  addEventListener('resize',size);size();
  const texel=120/2048;
  return {renderer,scene,camera,sun,
    frame(focus) {
      const x=Math.round(focus.x/texel)*texel,z=Math.round(focus.z/texel)*texel;
      sun.target.position.set(x,focus.y,z);sun.position.set(x,focus.y,z).addScaledVector(dir,140);
      sun.target.updateMatrixWorld();
      sky.position.copy(camera.position);
    }};
}
