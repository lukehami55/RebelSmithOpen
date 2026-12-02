import * as THREE from '../vendor/three.module.js';

// Tile widths come from the source scans, with the smaller aggregate repeat
// used on roofs. Mean linear reflectance keeps evidence-driven colors intact.
const finishes={
  grass:{name:'grass-ground',meters:2.51,luma:.1223,relief:.49,strength:.81,mask:'1.0-clamp(vSurface.x,0.0,1.0)'},
  asphalt:{name:'asphalt',meters:2.1,luma:.0607,relief:.26,strength:.57,mask:'1.0'},
  soil:{name:'soil',meters:1.1,luma:.1043,relief:.27,strength:.55,mask:'1.0'},
  wall:{name:'siding',meters:1.57,luma:.052,relief:.31,strength:.58,mask:'step(vSurface.x,-1.5)'},
  roof:{name:'roof',meters:.6,luma:.0609,relief:.28,strength:.45,mask:'1.0'},
};

const neutral=new THREE.DataTexture(new Uint8Array([128,128,230,255]),1,1);
neutral.needsUpdate=true;
const scans=new Map();
const scanReliefEnabled={value:1};

function scan(name) {
  if (scans.has(name)) return scans.get(name);
  const uniforms={scanAlbedo:{value:neutral},scanRelief:{value:neutral},scanReady:{value:0}};
  scans.set(name,uniforms);
  if (typeof document==='undefined') return uniforms;
  const loader=new THREE.TextureLoader();
  const kinds=['albedo','surface'];
  Promise.allSettled(kinds.map(kind=>loader.loadAsync(`./quality/${name}-${kind}.webp`))).then(results=>{
    if (results.some(result=>result.status!=='fulfilled')) {
      for (const result of results) result.value?.dispose();
      return;
    }
    const [albedo,relief]=results.map(result=>result.value);
    for (const texture of [albedo,relief]) {
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
      texture.anisotropy=4;
    }
    albedo.colorSpace=THREE.SRGBColorSpace;
    uniforms.scanAlbedo.value=albedo;
    uniforms.scanRelief.value=relief;
    uniforms.scanReady.value=1;
  });
  return uniforms;
}

const scanFrame=`
mat3 materialFrame(vec3 x,vec3 y,vec3 n,vec2 u,vec2 v) {
  vec3 right=cross(y,n),up=cross(n,x);
  vec3 t=right*u.x+up*v.x,b=right*u.y+up*v.y;
  float span=inversesqrt(max(max(dot(t,t),dot(b,b)),1e-12));
  return mat3(t*span,b*span,n);
}
`;

export function qualityScan(mode) {
  const finish=finishes[mode];
  if (!finish) return null;
  const uniforms=scan(finish.name);
  const sidewalk=mode==='asphalt';
  const concrete=sidewalk?scan('concrete'):null;
  return shader=>{
    Object.assign(shader.uniforms,uniforms,{scanReliefEnabled});
    if (sidewalk) Object.assign(shader.uniforms,{
      concreteAlbedo:concrete.scanAlbedo,concreteRelief:concrete.scanRelief,concreteReady:concrete.scanReady,
    });
    const vertical=mode==='wall',slope=mode==='roof';
    if (slope) shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying vec3 vRoofNormal;').replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvRoofNormal=normalize(mat3(modelMatrix)*normal);');
    const coordinates=vertical?'vec2(-vSurface.x-2.0,vSurface.y)':slope?
      'vec2(dot(vGround.xz,roofAlong),-dot(vGround.xz,roofFall)/max(abs(vRoofNormal.y),.35))':'vec2(vGround.x,-vGround.z)';
    const roofAxes=slope?`
      vec2 roofFall=length(vRoofNormal.xz)>.015?normalize(vRoofNormal.xz):vec2(0.0,1.0);
      vec2 roofAlong=vec2(roofFall.y,-roofFall.x);`:'';
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      uniform sampler2D scanAlbedo,scanRelief;
      uniform float scanReady,scanReliefEnabled;
      ${sidewalk?'uniform sampler2D concreteAlbedo,concreteRelief; uniform float concreteReady;':''}
      #if __VERSION__ >= 300
        #define sampleFinish(tex,uv,dx,dy) textureGrad(tex,uv,dx,dy)
      #else
        #define sampleFinish(tex,uv,dx,dy) texture2D(tex,uv)
      #endif
      ${slope?'varying vec3 vRoofNormal;':''}
      ${scanFrame}`).replace('#include <color_fragment>',`
      #include <color_fragment>
      ${roofAxes}
      ${sidewalk?'bool castConcrete=vSurface.y<-1.5;':''}
      vec2 finishUV=${coordinates}/${sidewalk?`(castConcrete?1.8:${finish.meters.toFixed(3)})`:finish.meters.toFixed(3)};
      float finishFade=${finish.mask};
      vec2 finishDx=dFdx(finishUV),finishDy=dFdy(finishUV);
      finishFade*=${sidewalk?'(castConcrete?concreteReady:scanReady)':'scanReady'}*(1.0-smoothstep(.15,.69,length(abs(finishDx)+abs(finishDy))));
      vec3 scannedRelief=vec3(.5,.5,1.0);
      if (finishFade>.001) {
        vec3 scannedAlbedo;
        ${sidewalk?'if (!castConcrete) {':''}
          scannedAlbedo=sampleFinish(scanAlbedo,finishUV,finishDx,finishDy).rgb/${finish.luma};
          if (scanReliefEnabled>.5) scannedRelief=sampleFinish(scanRelief,finishUV,finishDx,finishDy).rgb;
        ${sidewalk?'}':''}
        ${sidewalk?`if (castConcrete) {
          scannedAlbedo=sampleFinish(concreteAlbedo,finishUV,finishDx,finishDy).rgb/.4817;
          if (scanReliefEnabled>.5) scannedRelief=sampleFinish(concreteRelief,finishUV,finishDx,finishDy).rgb;
        }`:''}
        float scanTone=dot(scannedAlbedo,vec3(.2126,.7152,.0722));
        diffuseColor.rgb*=mix(vec3(1.0),clamp(mix(vec3(scanTone),scannedAlbedo,.22),.46,1.78),
          finishFade*${finish.strength});
      }
      `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,clamp(scannedRelief.b,.62,1.0),finishFade*.56*scanReliefEnabled);
      `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 finishRight=-dFdx(vViewPosition),finishUp=-dFdy(vViewPosition);
      if (scanReliefEnabled>.5 && finishFade>.001) {
        vec2 finishNormal=(scannedRelief.rg*2.0-1.0)*${finish.relief}*finishFade;
        normal=normalize(materialFrame(finishRight,finishUp,normal,finishDx,finishDy)*vec3(finishNormal,1.0));
      }
      `);
  };
}

export function tuneSurfaceDetail(frameMs) {
  if (frameMs>44) scanReliefEnabled.value=0;
  else if (frameMs<32) scanReliefEnabled.value=1;
}

export function loadedSurfaceScans() {
  return [...scans].filter(([,uniforms])=>uniforms.scanReady.value).map(([name])=>name);
}
