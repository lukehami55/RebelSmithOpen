// Still water: sky reflection with gentle ripples, depth tint and a soft edge.
import * as THREE from 'three';

export function createWaterMaterial(time) {
  const material=new THREE.MeshStandardMaterial({color:'#16241f',roughness:.06,metalness:0,envMapIntensity:1.15,transparent:true,opacity:.94});
  material.onBeforeCompile=program=>{
    program.uniforms.time=time;
    program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGround;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvGround=(modelMatrix*vec4(transformed,1.)).xyz;');
    program.fragmentShader=program.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vGround;uniform float time;
      vec2 wave(vec2 p,vec2 d,float k,float s){float a=dot(p,d)*k+time*s;return d*cos(a);}
      vec2 ripple(vec2 p){
        vec2 q=p+vec2(sin(p.y*.11+time*.2),cos(p.x*.13-time*.17))*.9;
        vec2 n=wave(q,vec2(.8,.6),1.7,1.1)*.5+wave(q,vec2(-.6,.8),2.9,1.6)*.34+wave(q,vec2(.28,-.96),4.7,2.2)*.2+
          wave(q,vec2(-.94,-.34),8.3,3.1)*.11+wave(q,vec2(.5,.87),13.1,4.1)*.06;
        return n;
      }`).replace('#include <normal_fragment_maps>',`
      {
        float r=length(vViewPosition);
        vec2 s=ripple(vGround.xz)*.035*(1.-smoothstep(25.,170.,r)*.93);
        vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);
        normal=normalize(normal+tx*s.x+tz*s.y);
      }`);
  };
  material.customProgramCacheKey=()=>'water';
  material.name='water';
  return material;
}
