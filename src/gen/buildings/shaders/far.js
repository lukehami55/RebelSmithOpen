// Distant shells. Colours arrive already multiplied by what the near materials average
// to at range; windows are a filtered grid so a wall keeps its brightness as it shrinks.
// uv: x bays, y storeys (below 0 is foundation). aFar: window width, height, sill as
// fractions of the bay and storey (0..1); w: kind/255 (0 plain, 1 windows in light casings, 2 roof, 3 panel, 4 windows in dark frames, 5 as 1 with round heads).
import * as THREE from 'three';
import {surfaceMaterial,WINDOW_LIGHT} from './common.js';

const PARS=/* glsl */`
varying vec2 vUV2;
varying vec4 vFar;
${WINDOW_LIGHT}
`;
const SURFACE=/* glsl */`
{
  float kind=floor(vFar.w*255.+.5),round_=step(4.5,kind);
  kind=mix(kind,1.,round_);
  gRough=kind>1.5 && kind<2.5?.93:.8;
  if (kind<1.5 || kind>2.5) diffuseColor.rgb=painted(vTone);
  if (kind>.5 && kind<1.5 || kind>3.5) {
    vec2 w=max(fwidth(vUV2),vec2(1e-4)),f=fract(vUV2);
    vec2 size=vFar.xy,lo=vec2((1.-size.x)*.5,vFar.z);
    vec2 c0=vec2(bStripe(vUV2.x,lo.x,lo.x+size.x,w.x),bStripe(vUV2.y,lo.y,lo.y+size.y,w.y));
    float inside=c0.x*c0.y*step(0.,vUV2.y);
    float t=clamp((f.y-lo.y-size.y)/.2+1.,0.,1.),chord=size.x*.5*sqrt(1.-t*t);
    float head=mix(1.,mix(1.-smoothstep(chord-w.x,chord+w.x,abs(f.x-.5)),.95,smoothstep(.2,.6,max(w.x,w.y))),round_);
    inside*=head;
    // Casing and frame take about a third of the opening.
    vec2 s2=kind>3.5?size*.96:size*vec2(.78,.84),l2=lo+(size-s2)*.5;
    float glass=bStripe(vUV2.x,l2.x,l2.x+s2.x,w.x)*bStripe(vUV2.y,l2.y,l2.y+s2.y,w.y)*step(0.,vUV2.y);
    glass*=mix(1.,1.-smoothstep(chord*.78-w.x,chord*.78+w.x,abs(f.x-.5)),round_*step(1e-3,t)*(1.-smoothstep(.2,.6,max(w.x,w.y))));
    diffuseColor.rgb=mix(diffuseColor.rgb,kind>3.5?vec3(.08):vec3(.5),inside*.55);
    vec2 room=floor(vUV2)+floor((vWPos.xz*uAnchor.xy+uAnchor.zw)*.05);
    // Pale blinds in some, dark rooms in others, settling to their mean as the grid shrinks.
    float cloth=mix(step(.62,bHash(room+3.7))*.13,.05,smoothstep(.2,.6,max(w.x,w.y)))*step(kind,1.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.063,.065)+cloth*vec3(1.,.97,.9),glass);
    gF0=mix(.04,.085,glass);
    gRough=mix(gRough,.2,glass*.8);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.25,.235),step(vUV2.y,-.02));
    float shift=tenantLight(bHash(floor(room*vec2(.33,1.))),kind<1.5);
    float lit=mix(step(.96,bHash(room)),step(.55,bHash(room)),shift);
    gEmissive=glass*lit*uNight*vec3(.18,.14,.095);
  }
}
`;
export const farMaterial=uniforms=>surfaceMaterial('far',{uniforms,options:{side:THREE.DoubleSide},
  vertexPars:'attribute vec4 aFar;\nvarying vec4 vFar;\nvarying vec2 vUV2;\n',
  vertexMain:'vFar=aFar;vUV2=uv;\n',pars:PARS,surface:SURFACE});
