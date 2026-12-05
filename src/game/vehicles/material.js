// The material every vehicle is drawn with: paint and body colours, lamps, wear, the painted skin and the cabin behind
// the glass, the dither between tiers, and snow on cars left standing.
import * as THREE from 'three';
import {SPECS} from './bodies.js';
import {skinOf} from './paint.js';
import {SIZE} from './skin.js';
import {SKIN_EMISSIVE,SKIN_FRAGMENT,SKIN_PARS} from './skin-shader.js';
import {WEAR_FRAGMENT,WEAR_VERTEX} from './wear.js';
import {env} from '../../render/environment.js';
import {seasonal} from '../../render/season-shade.js';

/** A kind of vehicle's skin as two textures and the numbers its shader needs. */
export function skinUniforms(type) {
  const spec=SPECS[type],{data,layout}=skinOf(type),n=SIZE*SIZE*4,sheet=k=>{
    const t=new THREE.DataTexture(data.subarray(k*n,(k+1)*n),SIZE,SIZE);
    t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
    return t;
  };
  const [l0,l1]=spec.light,half=spec.width/2,deep=spec.bed || spec.cargo || spec.tractor,style={none:0,bars:1,mesh:2,chrome:3}[spec.grille] ?? 1,[sf,sh]=spec.screen,last=spec.panes[0] ?? [0,0];
  const belt=spec.panes.length?spec.belt.reduce((s,[z,y])=>Math.abs(z)<.9?Math.max(s,y):s,spec.belt[1][1]):1;
  return {uSkin0:{value:sheet(0)},uSkin1:{value:sheet(1)},uReach:{value:layout.reach},uSecond:{value:new THREE.Vector3(...(SECOND[spec.livery] ?? [-1,0,0]))},
    uGrille:{value:new THREE.Vector4(l0-(deep?.16:.1),l1-.01,half,spec.bus?0:style)},
    uCabinA:{value:new THREE.Vector4(half*.86,spec.clear+.1,spec.height-.07,spec.bus?sf-.2:sf-.22)},
    uCabinB:{value:new THREE.Vector4(spec.back?(spec.back[0]*.4+spec.back[1]*.6):last[0]-.35,spec.bus?0:spec.cargo || spec.panel || spec.tractor?1:spec.doors===1?2:spec.seats,belt,spec.bus?0:1)},
    dispose() {this.uSkin0.value.dispose();this.uSkin1.value.dispose();}};
}
const SECOND={police:[.72,.73,.74],ambulance:[.5,.03,.03],bus:[.03,.12,.32]};

/** Vehicle surface material. `uniforms` {uViewer, uTime} are shared by every tier. */
export function vehicleMaterial(uniforms,band,{wheel=false,skin=null,inside=false}={}) {
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1,envMapIntensity:1});
  m.defines={...m.defines,...(wheel?{WHEEL:1}:{}),...(skin?{SKIN:1}:{}),...(skin && inside?{INTERIOR:1}:{})};
  const uBand={value:new THREE.Vector4(...band)};
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{uBand,uNight:env.uNight});
    if (skin) {const {dispose,...own}=skin;void dispose;Object.assign(shader.uniforms,own);}
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 aColor;attribute vec3 aSurf;attribute vec4 aPaint;attribute vec4 aLights;attribute vec4 aWear;attribute vec2 aEdge;
      uniform vec3 uViewer;uniform float uTime;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;
      #ifdef SKIN
      attribute vec2 aSkin;varying vec2 vSkin;varying vec3 vEye;varying float vWho;varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;
      #endif
      ${WEAR_VERTEX}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vBody=aColor;vPaint=aPaint.rgb;vSurf=aSurf.xy/255.;vWear=aWear;vAt=position;vEdge=aEdge;
      #ifndef WHEEL
      transformed=wearCrush(transformed,aEdge,aWear);
      #endif
      vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);
      vStand=step(aPaint.w,-.5)*(.6+.4*fract(-aPaint.w*7.));
      float kind=aSurf.z,blink=smoothstep(-.25,.25,sin(uTime*8.6));
      float left=step(aLights.z,-.5)*step(-2.5,aLights.z)+step(1.5,aLights.z)*step(aLights.z,2.5),right=step(.5,aLights.z)*step(aLights.z,2.5);
      float flash=step(2.5,aLights.z),beat=step(.0,sin(uTime*11.)*sin(uTime*37.));
      vGlow=kind<.5?vec3(0.):kind<1.5?vec3(1.,.93,.82)*5.*aLights.x:kind<2.5?vec3(1.,.008,.006)*(.3*aLights.x+1.15*aLights.y):
        kind<3.5?vec3(1.,.3,.01)*1.7*blink*left:kind<4.5?vec3(1.,.3,.01)*1.7*blink*right:kind<5.5?vec3(1.,.97,.92)*2.2*aLights.w:
        kind<6.5?aColor.rgb*vec3(1.,.5,.3)*.9*aLights.x:kind<7.5?vec3(.02,.1,1.)*6.*flash*beat:vec3(1.,.01,.02)*5.*flash*(1.-beat);
      #ifdef SKIN
      vSkin=aSkin;vWho=aPaint.w;vLamp=vec4(aLights.x,aLights.y,blink*left,blink*right);vReverse=aLights.w;
      #ifdef INTERIOR
      vFacing=mat3(modelMatrix)*mat3(instanceMatrix);vEye=(uViewer-(modelMatrix*instanceMatrix)[3].xyz)*vFacing;
      #endif
      #endif`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform vec4 uBand;uniform float uNight;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;float seasonCar=0.;
      #ifdef SKIN
      varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;
      ${SKIN_PARS}
      #endif
      ${WEAR_FRAGMENT}`)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if (dither>=clamp((vDist-uBand.x)/(uBand.y-uBand.x),0.,1.) || dither<clamp((vDist-uBand.z)/(uBand.w-uBand.z),0.,1.)) discard;`)
      .replace('#include <color_fragment>',`vec3 base=vBody.rgb*vBody.rgb;
      diffuseColor.rgb=mix(base,vPaint*base,vBody.a);
      float bodyRough=vSurf.x,bodyMetal=vSurf.y;
      #ifdef WHEEL
      // Spokes smear into a disc before they can strobe.
      float rim=1.-smoothstep(.6,.69,length(vAt.yz));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.108,.112),rim*vWear.x);
      bodyRough=mix(bodyRough,.55,rim*vWear.x);bodyMetal*=1.-.6*rim*vWear.x;
      if (vWear.w>.001) {float m=0.;wearSurface(vAt*.4,vec2(0.),vec4(0.,0.,0.,vWear.w),false,diffuseColor.rgb,bodyRough,m);}
      #else
      bool pane=vBody.a<.01 && vSurf.x<.09 && vBody.r<.2;
      #ifdef SKIN
      ${SKIN_FRAGMENT}
      pane=pane || skinGlass>.5 || skinLamp>.5;
      #endif
      seasonCar=vStand;
      if (dot(vWear,vWear)>1e-6) wearSurface(vAt,vEdge,vWear,pane,diffuseColor.rgb,bodyRough,bodyMetal);
      #endif`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=bodyRough;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=bodyMetal;')
      .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance=vGlow;
      #ifdef SKIN
      totalEmissiveRadiance+=skinGlow;
      #endif
      totalEmissiveRadiance*=(1.-smoothstep(.2,.5,vWear.w))*(1.+uNight*.8);
      #ifdef SKIN
      ${SKIN_EMISSIVE}
      #endif`);
  };
  if (!wheel) seasonal(m,'car'); // parked cars only: seasonCar
  m.customProgramCacheKey=()=>'game-vehicle-3'+(wheel?'w':'')+(skin?'s':'')+(skin && inside?'i':'');
  return m;
}
