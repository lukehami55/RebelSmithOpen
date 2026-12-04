// The bed of open water beyond the shore band. From above the water there is opaque and the bed is never drawn; from
// below it is the floor the swimmer sees going down into the murk. Main thread.
import * as THREE from 'three';

/** 1 while the eye is under the surface: set by game/water/underwater.js. */
export const eyeUnder={value:0};

export function deepBedMaterial() {
  const m=new THREE.MeshLambertMaterial({color:'#ffffff'});
  m.onBeforeCompile=p=>{
    p.uniforms.uUnder=eyeUnder;
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nuniform float uUnder;varying vec3 vBed;')
      .replace('#include <project_vertex>','#include <project_vertex>\nvBed=(modelMatrix*vec4(transformed,1.)).xyz;\nif (uUnder<.5) gl_Position=vec4(2.,2.,2.,0.);');
    p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vBed;
      float bHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      {
        // Soft silt with ripples and darker organic patches; the same colour as the shore band's bed far off.
        vec2 w=vBed.xz;
        float broad=bNoise(w*.07)*.6+bNoise(w*.21+3.)*.4,ripple=.5+.5*sin(dot(w,vec2(.8,.6))*3.1+bNoise(w*.5)*4.);
        diffuseColor.rgb=mix(vec3(.105,.085,.058),vec3(.07,.062,.045),smoothstep(.35,.75,broad))*(.9+.14*ripple);
      }`);
  };
  m.customProgramCacheKey=()=>'water-deep-bed';
  return m;
}
