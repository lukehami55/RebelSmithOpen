// One local storm for the sky, ground, vehicles and listener. In clear weather its drops are hidden and no roof is asked about.
import * as THREE from 'three';
import {rng} from '../core/rng.js';
import {env} from './environment.js';
import {carried,SHELTER_GLSL,shelterMap} from './light-field.js';
import {shelteredAt} from './season-shelter.js';
import {updateWetness} from './season.js';

const move=(x,target,d)=>x<target?Math.min(target,x+d):Math.max(target,x-d);
const COUNT=5200;
// A periodic volume fixed in world space. Only the outer, transparent layer wraps as the viewer moves.
// The vertex lookup keeps the view out from under a canopy rainy, even with the listener inside.
function drops(scene) {
  const random=rng(1789),seed=Float32Array.from({length:COUNT*4},random);
  const geometry=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
  geometry.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));
  geometry.instanceCount=COUNT;
  const material=new THREE.ShaderMaterial({
    uniforms:{uRain:env.uRain,uNight:env.uNight,uTime:env.uTime,atlas:shelterMap,origin:{value:carried[2]},flags:{value:carried[3]}},
    transparent:true,depthWrite:false,fog:false,
    vertexShader:/* glsl */`
      attribute vec4 seed;
      uniform float uRain,uTime;
      uniform sampler2D atlas;
      uniform vec3 origin,flags;
      varying float opacity;
      varying vec2 streak;
      ${SHELTER_GLSL}
      void main(){
        vec3 box=vec3(36.,24.,36.),velocity=vec3(2.6,-11.-4.*seed.w,.85);
        vec3 rel=mod(seed.xyz*box+velocity*uTime-cameraPosition,box)-box*.5;
        float d=length(rel);
        opacity=uRain*smoothstep(.65,2.,d)*(1.-smoothstep(10.,17.5,d))*(1.-smoothstep(9.,12.,abs(rel.y)));
        if(flags.y>.5){
          vec3 p=cameraPosition+rel;
          vec2 roof=ceilingAt(atlas,origin,p.xz);
          opacity*=1.-roof.x*(1.-smoothstep(roof.y-.15,roof.y+.1,p.y));
        }
        vec3 along=mat3(viewMatrix)*velocity;
        vec2 side=normalize(vec2(-along.y,along.x)+vec2(1e-5));
        vec3 v=mat3(viewMatrix)*rel+along*position.y*.021;
        v.xy+=side*position.x*max(.012,d*.0026);
        streak=uv*2.-1.;
        gl_Position=projectionMatrix*vec4(v,1.);
      }`,
    fragmentShader:/* glsl */`
      uniform float uNight;
      varying float opacity;
      varying vec2 streak;
      void main(){
        float a=opacity*(1.-abs(streak.x))*(1.-streak.y*streak.y);
        gl_FragColor=vec4(vec3(.66,.8,.96)*mix(1.,.18,uNight),a*.42);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side:THREE.DoubleSide,forceSinglePass:true,
  });
  const mesh=new THREE.Mesh(geometry,material);
  Object.assign(mesh,{name:'rain',frustumCulled:false,renderOrder:12});
  scene.add(mesh);
  return mesh;
}

export function createWeather({scene,world,camera,relight}) {
  const state=env.weather;
  // Made with the place and hidden, so that its program is linked with all others and not by the first drop.
  let mesh=drops(scene),lastCloud=state.cloud,lastTown=env.town.value;
  mesh.visible=false;
  function update(dt,instant=false) {
    const storm=state.mode==='storm';
    // Into a town at night, or out of it: its glow on the cloud changes.
    if (env.uNight.value>.5 && Math.abs(env.town.value-lastTown)>.18) {lastTown=env.town.value;relight();}
    if (!storm && !state.cloud && !state.film && !env.uRain.value && !instant) return;
    // Clouds build before the first drops. Water remains in hollows after the front clears.
    const step=instant?Infinity:dt;
    state.cloud=move(state.cloud,+storm,step/(storm?4:7));
    const rain=env.uRain.value=move(env.uRain.value,storm?Math.max(0,(state.cloud-.25)/.75):0,step/2);
    state.film=move(state.film,rain,step/(rain>state.film?6:35));
    updateWetness();
    const p=camera.position,submerged=rain>0 && world.waterAt?.(p.x,p.z)?.y>p.y;
    state.shelter=rain>0 && (submerged || shelteredAt(world,p))?1:0;
    state.localRain=rain*(1-state.shelter);
    if (rain>0) mesh??=drops(scene);
    if (mesh) mesh.visible=rain>0 && !submerged;
    // Rebuilding the reflection probe is expensive. Bound the number of rebuilds and always finish at the exact endpoint.
    if (Math.abs(state.cloud-lastCloud)>=.095 || state.cloud!==lastCloud && (state.cloud===0 || state.cloud===1)) {
      lastCloud=state.cloud;
      relight();
    }
  }
  return {
    set(mode,instant=false) {state.mode=mode==='storm'?'storm':'clear';if (instant) update(0,true);},
    update,
    dispose() {
      if (!mesh) return;
      scene.remove(mesh);
      mesh.geometry.dispose();mesh.material.dispose();mesh=null;
    },
  };
}
