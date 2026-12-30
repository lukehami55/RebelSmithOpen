// The material every vehicle is drawn with: paint and body colours, lamps, wear, the painted skin and the cabin behind
// the glass, the dither between tiers, and snow on cars left standing.
import * as THREE from 'three';
import {SPECS} from './bodies.js';
import {formOf} from './specs.js';
import {cabinOf} from './cabin.js';
import {skinOf} from './paint.js';
import {SIZE} from './skin.js';
import {SKIN_EMISSIVE,SKIN_FRAGMENT,SKIN_PARS} from './skin-shader.js';
import {WEAR_FRAGMENT,WEAR_VERTEX} from './wear.js';
import {PLATE_PARS,plateUniforms} from './plates.js';
import {coatSheet,forgedOf,loadForged,sideSheet} from './forged.js';
import {env} from '../../render/environment.js';
import {localUniforms} from '../../render/local-sky.js';
import {seasonal} from '../../render/season-shade.js';
import {kin} from '../../render/kin.js';
import {RIDER_PARS,RIDER_POSE} from './rider-shader.js';

// The near bodies' flanks in one picture (forged.js), shared by all kinds. A strip is 384 x 128 places of 16 mm. And the box-shaped vehicles' coats.
const sheets=new Map();
const none=new THREE.DataTexture(new Uint8Array([128,128,255,255]),1,1);none.needsUpdate=true;
function textureOf(image) {
  if (!sheets.has(image)) {
    const t=new THREE.Texture(image);t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;sheets.set(image,t);
  }
  return sheets.get(image);
}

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
  // Which strip is this kind's: its number and how many there are, the middle of the car along it, how far out the flank stands. None: 0 strips.
  // A coat instead of a strip: its row, and how many there are, below nought.
  // uBowl: the reflector of an older head lamp, [out, up, how wide, half the housing's height].
  const uSide={value:none},uSideAt={value:new THREE.Vector4()},uBowl={value:new THREE.Vector4(0,0,1,1)};
  void loadForged().then(()=>{const own=forgedOf(type);if (own?.bowl) uBowl.value.fromArray(own.bowl);const coat=own?.coat && coatSheet(),at=coat?own.coat:own?.side,image=coat || sideSheet();if (!at || !image) return;uSide.value=textureOf(image);uSideAt.value.set(at[0],coat?-coat.height/288:image.height/128,at[1],at[2]);});
  return {uSide,uSideAt,uBowl,uSkin0:{value:sheet(0)},uSkin1:{value:sheet(1)},uReach:{value:layout.reach},uSecond:{value:new THREE.Vector3(...second)},
    uGrille:{value:new THREE.Vector4(mouth?mouth[2]:l0-(deep?.16:.1),mouth?mouth[3]:l1-.01,half,spec.bus?0:style)},
    // What the light runs along near by (skin-shader.js): the arches, the hood's two ridges, the shoulder's line, the cups behind the handles.
    ...reliefOf(spec,layout),
    // The lower intake (foot, head, half width); then what the head lamps are: 1 a day strip beside the bulbs, -1 clear glass over bowls.
    uLow:{value:new THREE.Vector4(intake?intake[2]:0,intake?intake[3]:0,intake?half*Math.max(intake[0],intake[1])+.01:0,lamp?.day?1:spec.old?-1:0)},
    uSeat:{value:new THREE.Vector3(seat.x,seat.y,seat.z)},
    uCabinA:{value:new THREE.Vector4(half*.89,Math.max(spec.clear+.08,seat.y-1.1),seat.high+.04,seat.foot)},
    uCabinB:{value:new THREE.Vector4(spec.back?(spec.back[0]*.4+spec.back[1]*.6):spec.rear+.075,spec.bus || spec.cargo || spec.panel || spec.tractor?1:spec.seats,seat.belt,spec.bus?0:spec.bed || spec.panel || spec.livery || spec.tall>1.6?2:1)},
    uArm:{value:new THREE.Vector2(...(spec.arm ?? [0,0]))},
    dispose() {this.uSkin0.value.dispose();this.uSkin1.value.dispose();}};
}
function reliefOf(spec,layout) {
  const form=formOf(spec),[a0,a1]=spec.axles,half=spec.width/2,[sf]=spec.screen,work=spec.panel || spec.cargo || spec.bus || spec.tractor,slope=(form.belt(a0-.1)-form.belt(a1+.2))/(a0-a1-.3);
  const soft=spec.old,truck=spec.bed || spec.spare,panes=spec.panes,own=panes.length && spec.doors?panes.at(-1)[0]+.06+(work?-.02:0):-99,back=panes.length>1 && spec.doors===2?panes.at(-2)[0]+(panes.length>2?.08:.22):-99;
  const v=(...q)=>({value:q.length>3?new THREE.Vector4(...q):new THREE.Vector3(...q)}),per=(k,u)=>{const [p0,q0,p1,q1]=layout.range[k];return u/SIZE/(k===0?p1-p0:p1-p0);};
  const [p0,q0,p1,q1]=layout.range[0],flank={value:new THREE.Vector2((2-p0/(p1-p0)*380)/SIZE,(2-q0/(q1-q0)*126)/SIZE)};
  return {uArch:v(a0,a1>spec.rear?a1:-99,spec.radius,spec.radius+.062+(spec.cladding || 0)),uFlank:flank,uHood:v(sf,spec.front,-spec.rear,truck?1:0),uRidge:v(half*(truck?.62:soft?.66:.6),half*(truck?.58:soft?.5:.36),work?0:truck?.014:soft?.0045:.0095),
    uCrease:v(form.belt(0)-(work?.12:truck?.1:.115),slope,work?.002:soft?.0045:truck?.006:.0085,spec.light && spec.lamp?Math.max(.1,spec.lamp.z*.7):.2),
    uGrip:v(own,back,(own>-99?form.belt(own):1)-.085,spec.clear+(form.belt(0)-spec.clear)*.3),uPerM:v(per(2,186),172/SIZE/(q1-q0),per(0,380),126/SIZE/(q1-q0))};
}
const HATCHES=new Set(['hatch','suv','minivan','cuvs','cuvm','cuvl']);
const SECOND={police:[.72,.73,.74],ambulance:[.5,.03,.03],bus:[.03,.12,.32]};

/** Vehicle surface material. `uniforms` {uViewer, uTime} are shared by every tier. family: of those that differ in their skin alone (render/kin.js). */
export function vehicleMaterial(uniforms,band,{wheel=false,skin=null,inside=false,motorcycle=false,family=null,parked=band,atlas=null}={}) {
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1,envMapIntensity:1});
  m.defines={...m.defines,...(wheel?{WHEEL:1}:{}),...(skin?{SKIN:1}:{}),...(skin && inside?{INTERIOR:1}:{})};
  // The street in the paint and the cabin behind the glass: Direct3D's compiler works on these for 5 to 30 s, on all others for 1 to 3.
  if (skin) m.userData.slowLink=true;
  if (atlas) {m.map=atlas;m.defines.PARK_ATLAS=1;}
  const uStanding={value:new THREE.Vector4(...parked)};
  const uBand={value:new THREE.Vector4(...band)},{dispose,...own}=skin ?? {};
  void dispose;
  if (family && skin) kin(m,family,own);
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,plateUniforms,{uBand,uStanding,uNight:env.uNight,uFilm:env.uWet,uShower:env.uRain,uSalt:env.uSnow});
    Object.assign(shader.uniforms,own,localUniforms);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 aColor;attribute vec3 aSurf;attribute vec4 aPaint;attribute vec4 aLights;attribute vec4 aWear;attribute vec2 aEdge;
      uniform vec3 uViewer;uniform float uTime;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;
      #ifdef SKIN
      attribute vec2 aSkin;varying vec2 vSkin;varying vec3 vEye;varying float vWho;varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;varying vec2 vTail;
      uniform vec2 uArm;uniform vec4 uPlateGround;varying float vPlateSeed; // whole steps, the same at every corner: 'flat' would cost a geometry shader for every car on Direct3D
      #endif
      uniform float uNight;
      ${WEAR_VERTEX}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vBody=aColor;vPaint=aPaint.rgb;vSurf=aSurf.xy/255.;vWear=aWear;vAt=position;vEdge=aEdge;
      #ifndef WHEEL
      transformed=wearCrush(transformed,aEdge,aWear);
      #endif
      vec3 centre=instanceMatrix[3].xyz;
      #ifdef WHEEL
      if (aPaint.w<0.) {centre=aWear.xyz;vWear.xyz=vec3(0.);}
      #endif
      vDist=distance((modelMatrix*vec4(centre,1.)).xyz,uViewer);
      vStand=aPaint.w<0.?aPaint.w:floor(aPaint.w)/256.;
      float kind=aSurf.z,blink=smoothstep(-.25,.25,sin(uTime*8.6));
      // Optional work fittings share the lamp tag channel and body draw.
      if (kind>8.5 && kind<9.5) {
        if (fract(abs(vStand))<.55) transformed=vec3(0.);
        kind=0.;
      }
      // A box on the roof, a bicycle behind: on the few whose number comes up.
      if (kind>11.5 && kind<14.5) {
        float own=floor(fract(abs(vStand))*256.+.5);
        if (kind<12.5?mod(own,17.)!=5.:mod(own,41.)!=9.) transformed=vec3(0.);
        kind=0.;
      }
      #ifdef SKIN
      if (kind>10.5 && kind<11.5) { // the front plate, where the state has one
        if (uPlateGround.w<.5) transformed=vec3(0.);
        kind=0.;
      }
      // By paint and age, which stay with a car: the same letters parked and taken.
      vPlateSeed=floor(4096.*fract(sin(dot(aPaint.rgb,vec3(127.1,311.7,74.7))+(aPaint.w<0.?floor((-aPaint.w-1.)*256.+.5):floor(aPaint.w))*1.713)*43758.547));
      #endif
      float left=step(aLights.z,-.5)*step(-2.5,aLights.z)+step(1.5,aLights.z)*step(aLights.z,2.5),right=step(.5,aLights.z)*step(aLights.z,2.5);
      #ifdef SKIN
      float out_=clamp(aLights.z*2.-5.,0.,1.); // a school bus that stands: its arm swings out as this goes from 0 to 1
      if (kind>17.5) {vec2 rel=transformed.xz-uArm;float a=out_*1.5708;transformed.xz=uArm+vec2(rel.x*cos(a)-rel.y*sin(a),rel.x*sin(a)+rel.y*cos(a));}
      #endif
      float flash=step(2.5,aLights.z),beat=step(.0,sin(uTime*11.)*sin(uTime*37.));
      // Tail lamps burn with the low beams, not with day lamps. By day a brake lamp has the sun to beat.
      vec2 rear=vec2(smoothstep(.45,.9,aLights.x)*(.3+.35*(1.-uNight)),aLights.y*(1.15+.75*(1.-uNight)));
      vGlow=kind<.5?vec3(0.):kind<1.5?vec3(1.,.93,.82)*5.*aLights.x:kind<2.5?vec3(1.,.008,.006)*(rear.x+rear.y):
        kind<3.5?vec3(1.,.3,.01)*1.7*blink*left:kind<4.5?vec3(1.,.3,.01)*1.7*blink*right:kind<5.5?vec3(1.,.97,.92)*2.2*aLights.w:
        kind<6.5?aColor.rgb*vec3(1.,.5,.3)*.9*aLights.x:kind<7.5?vec3(.02,.1,1.)*6.*flash*beat:kind<8.5?vec3(1.,.01,.02)*5.*flash*(1.-beat):vec3(1.,.008,.006)*1.25*rear.y;
      #ifdef SKIN
      if (kind>14.5) vGlow=kind>17.5 && kind<18.5?vec3(0.):vec3(1.,.012,.006)*(3.+3.*(1.-uNight))*step(.02,out_)*smoothstep(-.15,.15,sin(uTime*6.6)*(mod(kind,2.)<.5 && kind<17.5 || kind>18.5 && kind<19.5?1.:-1.));
      vSkin=aSkin;vWho=aPaint.w<0.?aPaint.w:fract(aPaint.w)*2.;vLamp=vec4(aLights.x,aLights.y,blink*left,blink*right);vReverse=aLights.w;vTail=rear;
      vFacing=mat3(modelMatrix)*mat3(instanceMatrix);vEye=(uViewer-(modelMatrix*instanceMatrix)[3].xyz)*vFacing;
      #endif`);
    if (skin) shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      if (aSurf.z>17.5) {float a=clamp(aLights.z*2.-5.,0.,1.)*1.5708;objectNormal.xz=vec2(objectNormal.x*cos(a)-objectNormal.z*sin(a),objectNormal.x*sin(a)+objectNormal.z*cos(a));}`);
    if (motorcycle) shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\n'+RIDER_PARS)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+RIDER_POSE)
      .replace('transformed=wearCrush(transformed,aEdge,aWear);','transformed=bikePoint;vWear.xyz=vec3(0.);');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform vec4 uBand,uStanding;uniform float uNight,uFilm,uShower,uSalt;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;float seasonCar=0.;
      #ifdef SKIN
      varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;varying vec2 vTail;
      ${SKIN_PARS}
      ${PLATE_PARS}
      #endif
      ${WEAR_FRAGMENT}`)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec4 lodBand=vStand<0.?uStanding:uBand;
      if (dither>=clamp((vDist-lodBand.x)/(lodBand.y-lodBand.x),0.,1.) || dither<clamp((vDist-lodBand.z)/(lodBand.w-lodBand.z),0.,1.)) discard;`)
      .replace('#include <color_fragment>',`vec3 base=vBody.rgb*vBody.rgb;
      #ifdef PARK_ATLAS
      // The map chunk has read the atlas. Its alpha carries the paint weight.
      if (vMapUv.y>.5 && vMapUv.x>.25 && vMapUv.x<.5 && length(vMapUv*vec2(4.,2.)-vec2(1.5,1.5))>.465) discard;
      diffuseColor=vec4(diffuseColor.rgb+vPaint*diffuseColor.a,1.);
      #else
      diffuseColor.rgb=mix(base,vPaint*base,vBody.a);
      #endif
      float bodyRough=vSurf.x,bodyMetal=vSurf.y;
      float age=floor((vStand<0.?-vStand-1.:vStand)*256.+.5)/256.,film=max(uFilm,uShower*.7);
      #ifdef WHEEL
      // Spokes smear into a disc before they can strobe.
      float rim=1.-smoothstep(.6,.69,length(vAt.yz));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.108,.112),rim*vWear.x);
      bodyRough=mix(bodyRough,.55,rim*vWear.x);bodyMetal*=1.-.6*rim*vWear.x;
      float rubber=1.-rim,alloy=rim*step(.3,bodyMetal)*smoothstep(.05,.2,base.g)*(1.-vWear.x);
      diffuseColor.rgb*=1.+.55*alloy;bodyMetal=mix(bodyMetal,.42,alloy);bodyRough=mix(bodyRough,.3,alloy);
      { // Near by: grooves and sipes in the tread, ribs and moulded letters on the wall, the steel of the disc behind the spokes.
        float rr=length(vAt.yz),turn=atan(vAt.y,vAt.z),pw=max(fwidth(rr),fwidth(vAt.x)),still=(1.-vWear.x)*(1.-smoothstep(12.,24.,vDist));
        if (still>0.) {
          float crisp=clamp(1.3-pw/.012,0.,1.)*still,tread=smoothstep(.972,.99,rr);
          float ring=smoothstep(.02+pw,.02-pw,abs(abs(vAt.x)-.09))+smoothstep(.013+pw,.013-pw,abs(abs(vAt.x)-.19));
          float cut=smoothstep(.36,.42,abs(fract(turn*11.14+abs(vAt.x)*2.6)-.5))*step(.105,abs(vAt.x))*.75;
          float groove=max(min(ring,1.),cut)*tread;
          diffuseColor.rgb*=1.-.72*groove*crisp;
          float wall=(1.-tread)*step(.72,rr)*step(.2,abs(vAt.x));
          float letters=step(.795,rr)*step(rr,.875)*step(.42,fract(turn*1.2732))*step(.3,fract(turn*13.4))*step(.25,fract(sin(floor(turn*26.8)*78.2)*43.7));
          float rib=smoothstep(.006+pw,.006-pw,abs(rr-.925))+smoothstep(.004+pw,.004-pw,abs(rr-.75));
          diffuseColor.rgb+=vec3(.022)*wall*crisp*min(1.,letters+rib);
          bodyRough=mix(bodyRough,.62,wall*crisp*min(1.,letters+rib));
          if (rr<.6 && vAt.x<.02) { // the disc: turned steel, its hat and vents
            float vent=smoothstep(.035,.02,abs(fract(turn*3.82+rr*3.)-.5)*rr)*step(.36,rr);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.265,.26)*(.8+.2*sin(rr*190.)*clamp(1.-pw/.01,0.,1.))*(rr<.3?.35:1.)*(1.-.4*vent),still*step(rr,.57));
            bodyRough=mix(bodyRough,.38,still);bodyMetal=mix(bodyMetal,.75,still);
          }
        }
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.078,.069),rubber*(.22+.3*age)*(.6+.4*smoothstep(.95,.99,length(vAt.yz))));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.088,.074),rim*(.05+.2*age)*(1.-.7*film));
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
        float dust=(.28+.72*age)*(1.-smoothstep(line-.34,line+.28,vAt.y));
        if (dust>.001) {
          float band=sin(vAt.z*6.+age*33.+vAt.x*4.)*.12;
          dust=min(.85,dust*closeUp*(.42+band+.13*uSalt)*mix(1.4,.8,smoothstep(.2,.5,vAt.y))*(1.+.7*smoothstep(.12,.5,dot(diffuseColor.rgb,vec3(.333))))); // it shows most on a light car
          vec3 soil=mix(vec3(.15,.125,.1),vec3(.34,.32,.28),uSalt)*(1.-.5*film);
          diffuseColor.rgb=mix(diffuseColor.rgb,soil,dust);
          bodyRough=mix(bodyRough,.82,dust);
          bodyMetal*=1.-dust;
        }
        bodyRough=mix(bodyRough,.19,film*closeUp*.34);
      }
      if (dot(vWear,vWear)>1e-6) wearSurface(vAt,vEdge,vWear,pane,diffuseColor.rgb,bodyRough,bodyMetal);
      // Far off a whole mirror housing is one spot on the screen: there it spreads the sun instead of flashing as it passes its image.
      bodyRough=max(bodyRough,(pane?.17:bodyMetal>.5?.5:.2)*smoothstep(35.,110.,vDist));
      #endif`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      #ifdef INTERIOR
      if (vDist<27.) { // the relief worked out with the skin turns the light, the mesh stays as it is
        vec3 at=-vViewPosition,ax=dFdx(at),ay=dFdy(at),r1=cross(ay,normal),r2=cross(normal,ax);
        float det=dot(ax,r1),hx=dFdx(skinRise),hy=dFdy(skinRise);
        vec3 lean=sign(det)*(hx*r1+hy*r2)/max(abs(det),1e-9);
        float steep=length(lean);
        normal=normalize(normal-lean*(1.-smoothstep(.9,2.2,steep)));
      }
      #endif
      #ifdef SKIN
      if (sideOn>0.) { // two that look away from each other have no middle: there the mesh's own stays, or one pixel of NaN would black out the bloom
        vec3 turned=mix(normal,normalize((viewMatrix*vec4(vFacing*sideLean,0.)).xyz),sideOn);
        if (dot(turned,turned)>.01) normal=normalize(turned);
      }
      #endif`)
      // A flank seen edge on throws the sun back hundreds of times as bright as anything about it; within a pixel, from afar, that would flash for a frame.
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(80.,2.5,smoothstep(20.,90.,vDist))));')
      .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
      {
        float up=inverseTransformDirection(normal,viewMatrix).y;
        #ifdef WHEEL
        // Behind the spokes it is a cave, and what looks up of a tyre has the arch over it.
        float hid=1.-(1.-.68*rim*(1.-smoothstep(-.04,.19,vAt.x)))*(1.-.6*rubber*smoothstep(0.,.7,up));irradiance*=1.-hid;radiance*=1.-hid;
        #else
        // Upright sheet metal looks half at the ground, and the ground beside a car is dark: under a grey sky the shoulder is bright, the
        // door half of it, the sill a fifth. In sunshine the ground throws light back up. The light of the sky comes by the probe: irradiance.
        float low=1.-smoothstep(.15,1.,vAt.y),dull=1.;
        #if NUM_DIR_LIGHTS > 0
        dull=1.-.45*smoothstep(.2,1.5,dot(directionalLights[0].color,vec3(.333)));
        #endif
        irradiance*=mix(1.,mix(.58,.31,low),(1.-smoothstep(-.05,.62,up))*dull);
        #endif
      }
      #if defined(SKIN) && defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
      radiance*=1.-paneOwn;iblIrradiance*=1.-paneOwn;
      if (paintDome.r>=0.) { // the paint under the lacquer sees the same street, blurred
        vec3 to=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
        radiance=mix(radiance,mirrorOf(to,radiance,paintDome,paintSunny,paintSun,paintSlide,1.),1.-smoothstep(90.,150.,vDist));
      }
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
  m.customProgramCacheKey=()=>'game-vehicle-32'+(atlas?'p':'')+(wheel?'w':'')+(skin?'s':'')+(skin && inside?'i':'')+(motorcycle?'m':'');
  return m;
}
