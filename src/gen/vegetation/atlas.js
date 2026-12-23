// Bakes every tree form's near model into an impostor atlas: one array layer per
// form, AZIMUTHS x ELEVATIONS frames: colour + cover, and the object-space normal (octahedral), depth toward the
// frame's camera (so the impostor can correct parallax between frames) and occlusion; and of the tree bare the share of the sky its wood and
// twigs hide (one channel).
import * as THREE from 'three';
import {BARE_GROWN,BARE_KEEP,TWIG_COVER} from './glsl.js';

export const AZIMUTHS=8;
export const ELEVATIONS=[0,.35,.75,1.25];
export const FRAME=128;
/** Depth is kept as a share of half the form's diagonal. */
export const spanOf=f=>Math.hypot(f.height*.5,f.radius);

const vertex=`
precision highp float;
in vec3 position;in vec3 normal;in vec2 uv;in vec4 vegData;in vec4 vegRoot;in float vegRank;
uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform vec4 uView;uniform vec2 uThin;
uniform float uBare;
${BARE_GROWN}out vec3 vUvw;out vec3 vN;out vec2 vTone;out float vDepth;
void main() {
  vUvw=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);vN=normal;vTone=vec2(vegData.y,vegData.w)/255.;
  // The model as it stands where the impostor takes over (glsl.js vegGrown at that distance): the two then share one outline.
  float k=uThin.x*1.28,s=smoothstep(0.,1.,(k-vegRank)/(k*.22+.002));
  if (vegData.w>127.5 && vegRoot.w>=.9) s*=pow(uThin.x,-uThin.y);
  // Bare, the same cards are let go as in the near tier (materials.js STAND).
  if (uBare>0. && vegData.w>127.5 && vegRoot.w>=.9) s*=smoothstep(0.,1.,(${BARE_KEEP}-fract(sin(dot(vegRoot.xyz,vec3(7.13,3.31,5.77)))*4375.5453))/.15);
  if (uBare>0. && vegData.w>127.5 && vegRoot.w>=.9) s=vegBareGrown(s);
  vec3 p=vegRoot.w>.5?mix(vegRoot.xyz,position,s):position;
  vDepth=dot(p-vec3(0.,uView.w,0.),uView.xyz);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const fragment=`
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;uniform sampler2DArray uSurface;uniform float uMode;uniform float uSpan;
in vec3 vUvw;in vec3 vN;in vec2 vTone;in float vDepth;
${TWIG_COVER}vec2 octahedral(vec3 n) {
  n/=abs(n.x)+abs(n.y)+abs(n.z);
  vec2 q=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);
  return q*.5+.5;
}
out vec4 colour;
void main() {
  vec4 t=texture(uAlbedo,vec3(vUvw.xy,floor(vUvw.z+.5)));
  // Bare: of a leaf card only its twigs, wood whole. Twigs are far thinner than a texel here, so each card hides its share of what is behind
  // it (glsl.js SHED has the same share) and the cards multiply, in any order (the blending below): nothing is cut.
  if (uMode>1.5) {
    colour=vec4(vTone.y>.5?vegTwigCover(texture(uSurface,vec3(vUvw.xy,floor(vUvw.z+.5))).a,vegFoot(vUvw.xy)):1.);
    return;
  }
  // As the near tier draws it (glsl.js): sprays seen edge-on thin out.
  vec2 x=dFdx(vUvw.xy),y=dFdy(vUvw.xy);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  if (t.a<.5+step(.1,vUvw.z-floor(vUvw.z+.5))*.7*smoothstep(.78,.36,turned)) discard;
  colour=uMode<.5?vec4(sqrt(t.rgb),1.):vec4(octahedral(normalize(vN)),clamp(.5+.5*vDepth/uSpan,0.,1.),vTone.x);
}`;
const copyVertex='in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
// 2x2 resolve weighted by coverage.
const copyFragment=`
precision highp float;
uniform sampler2D uSource;uniform sampler2D uCover;uniform vec4 uMean;
in vec2 vUv;out vec4 colour;
void main() {
  vec2 px=.5/vec2(textureSize(uSource,0));
  vec4 sum=vec4(0.);float w=0.;
  for (int k=0;k<4;k++) {
    vec2 q=vUv+px*vec2(float(k&1)*2.-1.,float(k>>1)*2.-1.);
    float a=texture(uCover,q).a;
    sum+=texture(uSource,q)*a;w+=a;
  }
  colour=w>0.?sum/w:uMean;
  // Normals off the leaves are those of the leaves nearest, so filtering at an edge never brings in a sky-facing normal.
  if (w==0. && uMean.a>.5) {
    vec4 near=vec4(0.);float n=0.;
    for (int k=0;k<16;k++) {
      vec2 q=vUv+px*2.*vec2(cos(float(k)*.3927),sin(float(k)*.3927))*(1.+float(k&3));
      float a=texture(uCover,q).a;
      near+=texture(uSource,q)*a;n+=a;
    }
    if (n>0.) colour=near/n;
    // ...but not their depth: off the leaves the impostor's parallax read must not move (impostor.js vegRead), or it finds the
    // edge leaves again outside the crown, a ragged second outline.
    colour.z=.5;
  }
  // Colour is kept premultiplied by its cover, so filtering never brings in what lies outside the leaves.
  if (uMean.a<.5) colour=vec4(sum.rgb*.25,w*.25);
  if (uMean.a<-.5) colour=vec4(w*.25);
}`;

/** forms: [{name,height,radius,reference,geometry,keep,grow}] -> {albedo, normal, bare, forms:[Vector4], gain:[], index:{name:i}}. keep, grow: the model's thinning where its impostor comes in. */
export function bakeImpostors(renderer,forms,textures) {
  const width=AZIMUTHS*FRAME,height=ELEVATIONS.length*FRAME,depth=forms.length;
  const target=()=>{
    const t=new THREE.WebGLArrayRenderTarget(width,height,depth,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});
    t.texture.anisotropy=1;
    return t;
  };
  const albedo=target(),normal=target(),bare=new THREE.WebGLArrayRenderTarget(width,height,depth,{depthBuffer:false,format:THREE.RedFormat,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});
  const big=()=>new THREE.WebGLRenderTarget(width*2,height*2,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  const colourTarget=big(),normalTarget=big();
  const material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,
    uniforms:{uAlbedo:{value:textures.albedo},uSurface:{value:textures.surface},uMode:{value:0},uView:{value:new THREE.Vector4()},uSpan:{value:1},uThin:{value:new THREE.Vector2(1,0)},uBare:{value:0}},
    blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor});
  const copy=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:copyVertex,fragmentShader:copyFragment,depthTest:false,depthWrite:false,
    uniforms:{uSource:{value:null},uCover:{value:null},uMean:{value:new THREE.Vector4()}}});
  const scene=new THREE.Scene(),mesh=new THREE.Mesh(forms[0].geometry,material),camera=new THREE.OrthographicCamera();
  mesh.frustumCulled=false;
  scene.add(mesh);
  const flat=new THREE.Scene(),full=new THREE.Mesh(new THREE.PlaneGeometry(2,2),copy),flatCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  full.frustumCulled=false;
  flat.add(full);
  const saved={target:renderer.getRenderTarget(),clear:renderer.getClearColor(new THREE.Color()).clone(),alpha:renderer.getClearAlpha(),auto:renderer.autoClear,
    shadows:renderer.shadowMap.autoUpdate,tone:renderer.toneMapping};
  renderer.shadowMap.autoUpdate=false;
  renderer.toneMapping=THREE.NoToneMapping;
  renderer.autoClear=false;
  forms.forEach((form,layer)=>{
    mesh.geometry=form.geometry;
    material.uniforms.uThin.value.set(form.keep ?? 1,form.grow ?? 0);
    const draw=(mode,out)=>{
      material.uniforms.uMode.value=mode;
      out.scissorTest=false;
      out.viewport.set(0,0,width*2,height*2);
      renderer.setRenderTarget(out);
      renderer.setClearColor(0x000000,0);
      renderer.clear();
      ELEVATIONS.forEach((e,row)=>{
        for (let a=0;a<AZIMUTHS;a++) {
          const angle=a/AZIMUTHS*Math.PI*2,r=form.radius,h=Math.cos(e)*form.height*.5+Math.sin(e)*r,reach=form.height+form.radius*2;
          camera.left=-r;camera.right=r;camera.top=h;camera.bottom=-h;camera.near=.1;camera.far=reach*3;
          camera.updateProjectionMatrix();
          camera.position.set(Math.cos(angle)*Math.cos(e)*reach,form.height*.5+Math.sin(e)*reach,Math.sin(angle)*Math.cos(e)*reach);
          camera.lookAt(0,form.height*.5,0);
          material.uniforms.uView.value.set(Math.cos(angle)*Math.cos(e),Math.sin(e),Math.sin(angle)*Math.cos(e),form.height*.5);
          material.uniforms.uSpan.value=spanOf(form);
          out.viewport.set(a*FRAME*2,row*FRAME*2,FRAME*2,FRAME*2);
          out.scissor.set(a*FRAME*2,row*FRAME*2,FRAME*2,FRAME*2);
          out.scissorTest=true;
          renderer.setRenderTarget(out);
          renderer.render(scene,camera);
        }
      });
    };
    draw(0,colourTarget);draw(1,normalTarget);
    const mean=form.mean ?? [.4,.5,.28],resolve=(source,cover,out,m)=>{
      copy.uniforms.uSource.value=source.texture;
      copy.uniforms.uCover.value=cover.texture;
      copy.uniforms.uMean.value.set(...m);
      renderer.setRenderTarget(out,layer);
      renderer.render(flat,flatCamera);
    };
    resolve(colourTarget,colourTarget,albedo,[...mean,0]);
    resolve(normalTarget,colourTarget,normal,[.5,.5,.5,.7]);
    Object.assign(material,{blending:THREE.CustomBlending,transparent:true,depthTest:false,depthWrite:false});material.uniforms.uBare.value=1;
    draw(2,normalTarget);
    Object.assign(material,{blending:THREE.NormalBlending,transparent:false,depthTest:true,depthWrite:true});material.uniforms.uBare.value=0;
    resolve(normalTarget,normalTarget,bare,[0,0,0,-1]);
  });
  renderer.setRenderTarget(saved.target);
  renderer.setClearColor(saved.clear,saved.alpha);
  renderer.autoClear=saved.auto;
  renderer.shadowMap.autoUpdate=saved.shadows;
  renderer.toneMapping=saved.tone;
  colourTarget.dispose();normalTarget.dispose();material.dispose();copy.dispose();full.geometry.dispose();
  return {albedo:albedo.texture,normal:normal.texture,bare:bare.texture,targets:[albedo,normal,bare],index:Object.fromEntries(forms.map((f,i)=>[f.name,i])),
    forms:forms.map((f,i)=>new THREE.Vector4(f.height,f.radius,f.reference,i)),gain:forms.map(f=>new THREE.Vector3(...(f.gain ?? [1,1,1]))),
    dispose() {albedo.dispose();normal.dispose();bare.dispose();}};
}
