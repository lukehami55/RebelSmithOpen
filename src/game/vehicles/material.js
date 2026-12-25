// The material every vehicle is drawn with: paint and body colours, lamps, wear, the painted skin and the cabin behind
// the glass, the dither between tiers, and snow on cars left standing.
import * as THREE from 'three';
import {SPECS} from './bodies.js';
import {cabinOf} from './cabin.js';
import {skinOf} from './paint.js';
import {SIZE} from './skin.js';
import {SKIN_EMISSIVE,SKIN_FRAGMENT,SKIN_PARS} from './skin-shader.js';
import {WEAR_FRAGMENT,WEAR_VERTEX} from './wear.js';
import {PLATE_PARS,plateUniforms} from './plates.js';
import {env} from '../../render/environment.js';
import {seasonal} from '../../render/season-shade.js';
import {kin} from '../../render/kin.js';
import {RIDER_PARS,RIDER_POSE} from './rider-shader.js';

/** A kind of vehicle's skin as two textures and the numbers its shader needs. */
export function skinUniforms(type) {
  const spec=SPECS[type],{data,layout}=skinOf(type),n=SIZE*SIZE*4,sheet=k=>{
    const t=new THREE.DataTexture(data.subarray(k*n,(k+1)*n),SIZE,SIZE);
    t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
    return t;
  };
  const [l0,l1]=spec.light,half=spec.width/2,deep=spec.bed || spec.cargo || spec.tractor,style={none:0,bars:1,mesh:2,chrome:3}[spec.grille] ?? 1;
  const seat=cabinOf(spec);
  // Negative means civilian. The spare components identify the cargo panel
  // or the hatch's lamp and glass datums without splitting the instance list.
  const hatch=HATCHES.has(type),{mouth,intake,tails,lamp}=spec;
  const garnish=tails && tails.y[1]-tails.y[0]<.2?(tails.y[0]+tails.y[1])/2+.067:spec.tail[1];
  const second=SECOND[spec.livery] ?? (spec.panel?[-2,0,0]:hatch?[-3,garnish,spec.back[1]]:[-1,0,0]);
  return {uSkin0:{value:sheet(0)},uSkin1:{value:sheet(1)},uReach:{value:layout.reach},uSecond:{value:new THREE.Vector3(...second)},
    uGrille:{value:new THREE.Vector4(mouth?mouth[2]:l0-(deep?.16:.1),mouth?mouth[3]:l1-.01,half,spec.bus?0:style)},
    // The lower intake (foot, head, half width); then what the head lamps are: 1 a day strip beside the bulbs, -1 clear glass over bowls.
    uLow:{value:new THREE.Vector4(intake?intake[2]:0,intake?intake[3]:0,intake?half*Math.max(intake[0],intake[1])+.01:0,lamp?.day?1:spec.old?-1:0)},
    uSeat:{value:new THREE.Vector3(seat.x,seat.y,seat.z)},
    uCabinA:{value:new THREE.Vector4(half*.89,Math.max(spec.clear+.08,seat.y-1.1),seat.high+.04,seat.foot)},
    uCabinB:{value:new THREE.Vector4(spec.back?(spec.back[0]*.4+spec.back[1]*.6):spec.rear+.075,spec.bus || spec.cargo || spec.panel || spec.tractor?1:spec.seats,seat.belt,spec.bus?0:spec.bed || spec.panel || spec.livery || spec.tall>1.6?2:1)},
    dispose() {this.uSkin0.value.dispose();this.uSkin1.value.dispose();}};
}
const HATCHES=new Set(['hatch','suv','minivan','cuvs','cuvm','cuvl']);
const SECOND={police:[.72,.73,.74],ambulance:[.5,.03,.03],bus:[.03,.12,.32]};

/** Vehicle surface material. `uniforms` {uViewer, uTime} are shared by every tier. family: of those that differ in their skin alone (render/kin.js). */
export function vehicleMaterial(uniforms,band,{wheel=false,skin=null,inside=false,motorcycle=false,family=null}={}) {
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1,envMapIntensity:1});
  m.defines={...m.defines,...(wheel?{WHEEL:1}:{}),...(skin?{SKIN:1}:{}),...(skin && inside?{INTERIOR:1}:{})};
  const uBand={value:new THREE.Vector4(...band)},{dispose,...own}=skin ?? {};
  void dispose;
  if (family && skin) kin(m,family,own);
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,plateUniforms,{uBand,uNight:env.uNight,uFilm:env.uWet,uShower:env.uRain,uSalt:env.uSnow});
    Object.assign(shader.uniforms,own);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 aColor;attribute vec3 aSurf;attribute vec4 aPaint;attribute vec4 aLights;attribute vec4 aWear;attribute vec2 aEdge;
      uniform vec3 uViewer;uniform float uTime;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;
      #ifdef SKIN
      attribute vec2 aSkin;varying vec2 vSkin;varying vec3 vEye;varying float vWho;varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;varying vec2 vTail;
      uniform vec4 uPlateGround;varying float vPlateSeed; // whole steps, the same at every corner: 'flat' would cost a geometry shader for every car on Direct3D
      #endif
      uniform float uNight;
      ${WEAR_VERTEX}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vBody=aColor;vPaint=aPaint.rgb;vSurf=aSurf.xy/255.;vWear=aWear;vAt=position;vEdge=aEdge;
      #ifndef WHEEL
      transformed=wearCrush(transformed,aEdge,aWear);
      #endif
      vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);
      vStand=aPaint.w<0.?aPaint.w:floor(aPaint.w)/256.;
      float kind=aSurf.z,blink=smoothstep(-.25,.25,sin(uTime*8.6));
      // Optional work fittings share the lamp tag channel and body draw.
      if (kind>8.5 && kind<9.5) {
        if (fract(abs(vStand))<.55) transformed=vec3(0.);
        kind=0.;
      }
      #ifdef SKIN
      if (kind>10.5) { // the front plate, where the state has one
        if (uPlateGround.w<.5) transformed=vec3(0.);
        kind=0.;
      }
      // By paint and age, which stay with a car: the same letters parked and taken.
      vPlateSeed=floor(4096.*fract(sin(dot(aPaint.rgb,vec3(127.1,311.7,74.7))+(aPaint.w<0.?floor((-aPaint.w-1.)*256.+.5):floor(aPaint.w))*1.713)*43758.547));
      #endif
      float left=step(aLights.z,-.5)*step(-2.5,aLights.z)+step(1.5,aLights.z)*step(aLights.z,2.5),right=step(.5,aLights.z)*step(aLights.z,2.5);
      float flash=step(2.5,aLights.z),beat=step(.0,sin(uTime*11.)*sin(uTime*37.));
      // Tail lamps burn with the low beams, not with day lamps. By day a brake lamp has the sun to beat.
      vec2 rear=vec2(smoothstep(.45,.9,aLights.x)*(.3+.35*(1.-uNight)),aLights.y*(1.15+.75*(1.-uNight)));
      vGlow=kind<.5?vec3(0.):kind<1.5?vec3(1.,.93,.82)*5.*aLights.x:kind<2.5?vec3(1.,.008,.006)*(rear.x+rear.y):
        kind<3.5?vec3(1.,.3,.01)*1.7*blink*left:kind<4.5?vec3(1.,.3,.01)*1.7*blink*right:kind<5.5?vec3(1.,.97,.92)*2.2*aLights.w:
        kind<6.5?aColor.rgb*vec3(1.,.5,.3)*.9*aLights.x:kind<7.5?vec3(.02,.1,1.)*6.*flash*beat:kind<8.5?vec3(1.,.01,.02)*5.*flash*(1.-beat):vec3(1.,.008,.006)*1.25*rear.y;
      #ifdef SKIN
      vSkin=aSkin;vWho=aPaint.w<0.?aPaint.w:fract(aPaint.w)*2.;vLamp=vec4(aLights.x,aLights.y,blink*left,blink*right);vReverse=aLights.w;vTail=rear;
      #ifdef INTERIOR
      vFacing=mat3(modelMatrix)*mat3(instanceMatrix);vEye=(uViewer-(modelMatrix*instanceMatrix)[3].xyz)*vFacing;
      #endif
      #endif`);
    if (motorcycle) shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\n'+RIDER_PARS)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+RIDER_POSE)
      .replace('transformed=wearCrush(transformed,aEdge,aWear);','transformed=bikePoint;vWear.xyz=vec3(0.);');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform vec4 uBand;uniform float uNight,uFilm,uShower,uSalt;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;float seasonCar=0.;
      #ifdef SKIN
      varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;varying vec2 vTail;
      ${SKIN_PARS}
      ${PLATE_PARS}
      #endif
      ${WEAR_FRAGMENT}`)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if (dither>=clamp((vDist-uBand.x)/(uBand.y-uBand.x),0.,1.) || dither<clamp((vDist-uBand.z)/(uBand.w-uBand.z),0.,1.)) discard;`)
      .replace('#include <color_fragment>',`vec3 base=vBody.rgb*vBody.rgb;
      diffuseColor.rgb=mix(base,vPaint*base,vBody.a);
      float bodyRough=vSurf.x,bodyMetal=vSurf.y;
      float age=floor((vStand<0.?-vStand-1.:vStand)*256.+.5)/256.,film=max(uFilm,uShower*.7);
      #ifdef WHEEL
      // Spokes smear into a disc before they can strobe.
      float rim=1.-smoothstep(.6,.69,length(vAt.yz));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.108,.112),rim*vWear.x);
      bodyRough=mix(bodyRough,.55,rim*vWear.x);bodyMetal*=1.-.6*rim*vWear.x;
      float rubber=1.-rim;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.063,.053,.044),rubber*age*.32);
      diffuseColor.rgb*=1.-.32*film*rubber;
      bodyRough=mix(bodyRough,.41,rubber*film);
      if (vWear.w>.001) {float m=0.;wearSurface(vAt*.4,vec2(0.),vec4(0.,0.,0.,vWear.w),false,diffuseColor.rgb,bodyRough,m);}
      #else
      bool pane=vBody.a<.01 && vSurf.x<.09 && vBody.r<.2;
      #ifdef SKIN
      ${SKIN_FRAGMENT}
      pane=pane || skinGlass>.5 || skinLamp>.5;
      #endif
      seasonCar=step(vStand,-.5)*(.6+.4*fract(-vStand*7.));
      if (!pane && vDist<90.) {
        // Road spray gathers on sills and rear panels. Salt dries pale,
        // while fresh rain darkens dirt and sharpens paint reflections.
        float closeUp=1.-smoothstep(48.,90.,vDist);
        float line=.48+.30*age+.19*max(0.,-vEdge.x);
        float dust=age*(1.-smoothstep(line-.34,line+.28,vAt.y));
        if (dust>.001) {
          float band=sin(vAt.z*6.+age*33.+vAt.x*4.)*.12;
          dust*=closeUp*(.27+band+.13*uSalt);
          vec3 soil=mix(vec3(.12,.089,.064),vec3(.34,.32,.28),uSalt)*(1.-.5*film);
          diffuseColor.rgb=mix(diffuseColor.rgb,soil,dust);
          bodyRough=mix(bodyRough,.82,dust);
          bodyMetal*=1.-dust;
        }
        bodyRough=mix(bodyRough,.19,film*closeUp*.34);
      }
      if (dot(vWear,vWear)>1e-6) wearSurface(vAt,vEdge,vWear,pane,diffuseColor.rgb,bodyRough,bodyMetal);
      #endif`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=bodyRough;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=bodyMetal;')
      .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance=vGlow;
      #ifdef SKIN
      totalEmissiveRadiance+=skinGlow;
      #endif
      totalEmissiveRadiance*=(1.-smoothstep(.2,.5,wearBurn(vWear.w)))*(1.+uNight*.8);
      #ifdef SKIN
      ${SKIN_EMISSIVE}
      #endif`);
  };
  if (!wheel) seasonal(m,'car'); // parked cars only: seasonCar
  m.customProgramCacheKey=()=>'game-vehicle-13'+(wheel?'w':'')+(skin?'s':'')+(skin && inside?'i':'')+(motorcycle?'m':'');
  return m;
}
