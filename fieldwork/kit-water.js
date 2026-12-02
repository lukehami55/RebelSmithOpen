import * as THREE from '../vendor/three.module.js';

// Adapted from GoAnywhere Quality Kit js/landcover.js (MIT).
export const lakeRippleGLSL=`
vec2 lakePacketHash(vec2 cell){
    vec3 p=fract(vec3(cell.x,cell.y,cell.x+cell.y)*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+vec3(31.7,17.1,29.3));
    return fract(vec2((p.x+p.y)*p.z,(p.x+p.z)*p.y));
  }
  void lakePacketNoise(vec2 p,out vec2 value,out vec2 dx,out vec2 dz){
    vec2 cell=floor(p),f=fract(p);
    vec2 u=f*f*f*(f*(f*6.-15.)+10.);
    vec2 du=30.*f*f*(f*(f-2.)+1.);
    vec2 a=lakePacketHash(cell),b=lakePacketHash(cell+vec2(1.,0.));
    vec2 c=lakePacketHash(cell+vec2(0.,1.)),d=lakePacketHash(cell+vec2(1.,1.));
    value=mix(mix(a,b,u.x),mix(c,d,u.x),u.y)*2.-1.;
    dx=mix(b-a,d-c,u.y)*du.x*2.;
    dz=mix(c-a,d-b,u.x)*du.y*2.;
  }
  float lakeBandFilter(float phase){
    vec2 footprint=vec2(dFdx(phase),dFdy(phase));
    float width=max(abs(footprint.x),abs(footprint.y));
    // Gaussian footprint integration, then remove the band before Nyquist.
    return exp2(-.18*dot(footprint,footprint))*(1.-smoothstep(.8,2.4,width));
  }
  vec2 lakeBandSlope(vec2 q,vec2 qdx,vec2 qdz,vec3 packet,vec2 direction,float frequency,float slope,float drift,inout float variance){
    vec2 d=normalize(direction);
    float phase=dot(q,d)*frequency+drift;
    // Derivative of height=packet.x*(slope/frequency)*sin(phase).
    vec2 gradient=vec2(dot(qdx,d),dot(qdz,d));
    float visible=lakeBandFilter(phase),height=slope/frequency;
    variance+=.5*(slope*slope*packet.x*packet.x*dot(gradient,gradient)+height*height*dot(packet.yz,packet.yz))*(1.-visible*visible);
    return (gradient*(slope*packet.x*cos(phase))+packet.yz*(height*sin(phase)))*visible;
  }

vec2 lakeRipples(vec2 p,float t,out float lakeUnresolvedVariance,out float packetAmplitude) {
  vec2 packetX=vec2(-.068,.152),packetZ=vec2(.083,.037);
  vec2 domain=vec2(dot(p,packetX),dot(p,packetZ))+vec2(t*.018,-t*.012);
  float packetWidth=max(length(dFdx(domain)),length(dFdy(domain)));
  float packetVisible=1.-smoothstep(.2,.75,packetWidth);
  vec2 noise,noiseX,noiseZ;lakePacketNoise(domain,noise,noiseX,noiseZ);
  vec2 packetDx=(noiseX*packetX.x+noiseZ*packetZ.x)*packetVisible;
  vec2 packetDz=(noiseX*packetX.y+noiseZ*packetZ.y)*packetVisible;
  noise*=packetVisible;
  vec2 q=p+noise*2.2;
  vec2 qdx=vec2(1.+packetDx.x*2.2,packetDx.y*2.2);
  vec2 qdz=vec2(packetDz.x*2.2,1.+packetDz.y*2.2);
  float packetLevel=clamp((noise.y+.55)/1.1,0.,1.);
  packetAmplitude=packetLevel*packetLevel*(3.-2.*packetLevel);
  float packetDerivative=6.*packetLevel*(1.-packetLevel)/1.1;
  vec3 packet=vec3(packetAmplitude,packetDerivative*packetDx.y,packetDerivative*packetDz.y);
  lakeUnresolvedVariance=0.;
  vec2 g=lakeBandSlope(q,qdx,qdz,packet,vec2(.91,.41),.42,.004,t*.12+2.4,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(.83,.55),.78,.009,-t*.21+4.2,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(.98,.18),1.31,.016,-t*.31+.7,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(.78,.63),3.17,.011,-t*.52+1.8,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(.98,-.12),7.11,.007,-t*.91+4.1,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(.86,.51),13.7,.003,-t*1.27+5.6,lakeUnresolvedVariance);
  g+=lakeBandSlope(q,qdx,qdz,packet,vec2(-.36,.93),.18,.001,t*.055+2.9,lakeUnresolvedVariance);
  return g;
}
`;

export function kitLakeMaterial(time) {
  const material=new THREE.MeshPhysicalMaterial({name:'Quality Kit lake water',color:0x1a3832,metalness:0,
    roughness:.12,clearcoat:.2,clearcoatRoughness:.2,envMapIntensity:2.8,specularIntensity:1,side:THREE.DoubleSide});
  const uniforms={time,reflectionMap:{value:null},reflectionMatrix:{value:new THREE.Matrix4()},
    reflectionHeight:{value:0},reflectionStrength:{value:0}};
  material.uniforms=uniforms;
  material.customProgramCacheKey=()=> 'quality-kit-physical-lake';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec3 bankData;
      varying vec3 lakeWorld,lakeBank;
      varying vec2 lakeShelfData;
      varying vec4 lakeMirror;
      uniform mat4 reflectionMatrix;`)
      .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
        lakeWorld=(modelMatrix*vec4(transformed,1.)).xyz;
        lakeShelfData=uv;
        lakeBank=bankData;
        lakeMirror=reflectionMatrix*vec4(lakeWorld,1.);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 lakeWorld,lakeBank;
      varying vec2 lakeShelfData;
      varying vec4 lakeMirror;
      uniform sampler2D reflectionMap;
      uniform float time,reflectionHeight,reflectionStrength;
      ${lakeRippleGLSL}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float variance,packet;
        vec2 g=lakeRipples(lakeWorld.xz,time,variance,packet);
        float grade=clamp(lakeBank.z,0.,1.);
        float nearBank=lakeShelfData.x;
        float shelf=mix(7.5,3.3,grade);
        float shallows=1.-smoothstep(.25,shelf,nearBank+(packet-.5)*.72);
        vec3 lakeBottom=mix(vec3(.077,.082,.035),vec3(.112,.085,.047),grade);
        diffuseColor.rgb=mix(diffuseColor.rgb,lakeBottom,(.76+.24*packet)*shallows);
        float baseAlpha=roughnessFactor*roughnessFactor;
        roughnessFactor=min(roughnessFactor+.035,pow(baseAlpha*baseAlpha+min(variance,.002),.25));
        g*=mix(.59,1.16,smoothstep(.6,10.,nearBank));
        vec3 lakeNormal=normalize(vec3(-g.x,1.,-g.y));
        normal=normalize(mat3(viewMatrix)*lakeNormal);
        vec3 eye=normalize(cameraPosition-lakeWorld);
        vec3 lakeRay=reflect(-eye,lakeNormal);
        float approach=dot(lakeRay.xz,lakeBank.xy);
        float rayHeight=(nearBank+.4)*max(.0,lakeRay.y)/max(.12,approach);
        float bankHeight=.38+3.*grade;
        float bankShade=smoothstep(.16,.84,approach)*(1.-smoothstep(.18,bankHeight+.25,rayHeight))
          *(1.-smoothstep(5.,22.,nearBank))*mix(.24,.72,grade);`)
      .replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
        #ifdef USE_CLEARCOAT
          clearcoatNormal=normal;
        #endif`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        reflectedLight.indirectSpecular*=1.-bankShade;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect*=1.-bankShade;
        #endif
        if (reflectionStrength>.006 && lakeMirror.w>.01) {
          vec2 mirrorUv=lakeMirror.xy/lakeMirror.w*.5+.5+g*vec2(.10,.16);
          vec2 inside=min(mirrorUv,1.-mirrorUv);
          float edge=smoothstep(.008,.072,min(inside.x,inside.y));
          float plane=1.-smoothstep(.09,.34,abs(lakeWorld.y-reflectionHeight));
          float fresnel=.020+.98*pow(1.-clamp(dot(lakeNormal,eye),0.,1.),5.);
          vec3 mirrorLight=texture2D(reflectionMap,mirrorUv).rgb;
          reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,mirrorLight*fresnel,
            edge*plane*reflectionStrength);
        }`);
  };
  return material;
}
