// What of a body is under the water, seen from above it: drawn after the water, bent by the surface (Snell), dimmed and
// tinted by the water between, and just in front of the surface in depth so the surface never hides it. The body's own
// material leaves that part out, so nothing is drawn twice. One pair of shader patches for any lit material.
import * as THREE from 'three';
import {env} from '../../render/environment.js';

// Per metre of path, by kind: how fast light dies in each channel (pools clear and blue, lakes green-brown).
const WATER={pool:[.45,.085,.05],ocean:[.5,.16,.14],bay:[.75,.42,.45],lake:[1.25,.82,1.05],pond:[1.6,1.1,1.6],river:[1.4,1.0,1.3],stream:[1.1,.8,1.0],canal:[1.6,1.1,1.5],basin:[1.4,1.0,1.4]};

const SNELL=/* glsl */`
uniform float uLevel,uWet;uniform vec3 uExtinct;
// Where on the surface the eye sees a point under it, by Snell's law (bisection on the horizontal distance).
vec3 bentAt(vec3 v){
  vec3 e=cameraPosition;float h=max(.01,e.y-uLevel),d=max(0.,uLevel-v.y);vec2 to=v.xz-e.xz;float D=length(to);
  if (D<1e-4 || d<1e-4) return vec3(v.x,uLevel,v.z);
  float lo=0.,hi=D;
  for (int i=0;i<12;i++){float x=.5*(lo+hi),f=x/sqrt(x*x+h*h)-1.333*(D-x)/sqrt((D-x)*(D-x)+d*d);if (f>0.) hi=x; else lo=x;}
  vec2 p=e.xz+to/D*(.5*(lo+hi));
  return vec3(p.x,uLevel,p.y);
}
`;

/** The body's own material: leaves out what lies under the surface while the eye is above it. */
export function dryPart(material,uniforms) {
  const before=material.onBeforeCompile;
  material.onBeforeCompile=(p,r)=>{
    before?.(p,r);
    Object.assign(p.uniforms,uniforms);
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nvarying float vDeep;uniform float uLevel,uWet;')
      .replace('#include <project_vertex>','#include <project_vertex>\nvDeep=uLevel-(modelMatrix*vec4(transformed,1.)).y;');
    p.fragmentShader=p.fragmentShader.replace('#include <common>','#include <common>\nvarying float vDeep;uniform float uLevel,uWet;')
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (uWet>.5 && vDeep>0. && cameraPosition.y>uLevel) discard;');
  };
  const key=material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey=()=>`${key?key():''}|dry`;
  return material;
}

/** A copy of the material that draws only the wet part, as seen through the surface. */
export function wetPart(material,uniforms) {
  const m=material.clone();
  Object.assign(m,{transparent:true,depthWrite:false,shadowSide:null});
  m.onBeforeCompile=p=>{
    Object.assign(p.uniforms,uniforms,{uTime:env.uTime});
    p.vertexShader=p.vertexShader.replace('#include <common>',`#include <common>\n${SNELL}\nuniform float uTime;varying vec3 vTrue,vSeen;varying float vPath;varying vec2 vFront;`)
      .replace('#include <project_vertex>',`
        vec4 wTrue=modelMatrix*vec4(transformed,1.);
        vTrue=wTrue.xyz;
        vec3 at=bentAt(vTrue);
        // The surface moves: what is seen through it sways with the depth.
        float sink=max(0.,uLevel-vTrue.y);
        at.xz+=vec2(sin(uTime*1.7+at.z*2.3),cos(uTime*1.3+at.x*2.1))*.012*min(1.,sink);
        vPath=distance(at,vTrue);
        // Seen along the bent ray, at the true distance, so the body keeps its own order in depth.
        vec3 eye=cameraPosition,dir=normalize(at-eye);
        vSeen=sink>0.?eye+dir*(distance(eye,at)+vPath/1.333):vTrue;
        vec4 mvPosition=viewMatrix*vec4(vSeen,1.);
        gl_Position=projectionMatrix*mvPosition;
        // In depth: just before the surface where the eye meets it, the deeper a hair further back.
        vec4 front=projectionMatrix*viewMatrix*vec4(at+normalize(eye-at)*(.035-.004*min(4.,vPath)),1.);
        vFront=front.zw;`);
    p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>\nuniform float uLevel,uWet;uniform vec3 uExtinct;varying vec3 vTrue,vSeen;varying float vPath;varying vec2 vFront;`)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        if (uWet<.5 || vTrue.y>uLevel || cameraPosition.y<uLevel) discard;
        gl_FragDepth=clamp(vFront.x/vFront.y*.5+.5,0.,1.);`)
      .replace('#include <opaque_fragment>',`
        {
          // Light comes down to it and back up to the surface; the surface itself reflects part.
          vec3 path=uExtinct*(vPath+max(0.,uLevel-vTrue.y)*.6);
          vec3 seen=exp(-path);
          float k=(seen.r+seen.g+seen.b)/3.,cosine=clamp(abs(normalize(cameraPosition-vSeen).y),0.,1.);
          float fresnel=.02+.98*pow(1.-cosine,5.);
          outgoingLight*=seen/max(.001,k);
          diffuseColor.a=k*(1.-fresnel);
        }
        #include <opaque_fragment>`);
  };
  const key=material.customProgramCacheKey?.bind(material);
  m.customProgramCacheKey=()=>`${key?key():''}|wet`;
  return m;
}

/** Shared state for one body: set(level, kind) while it is in water, clear() when not. The wet copies (meshes) are drawn only
 *  while it is in water: out of it they would draw nothing, at the cost of every vertex. */
export function waterline() {
  const uniforms={uLevel:{value:-1e9},uWet:{value:0},uExtinct:{value:new THREE.Vector3(...WATER.lake)}},meshes=[];
  return {uniforms,meshes,
    set(level,kind) {uniforms.uLevel.value=level;uniforms.uWet.value=1;uniforms.uExtinct.value.set(...(WATER[kind] ?? WATER.lake));for (const m of meshes) m.visible=true;},
    clear() {uniforms.uWet.value=0;uniforms.uLevel.value=-1e9;for (const m of meshes) m.visible=false;}};
}
