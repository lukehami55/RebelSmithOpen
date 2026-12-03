// Bakes every tree form's near model into an impostor atlas: one array layer per
// form, AZIMUTHS x ELEVATIONS frames, colour and object-space normal + occlusion.
import * as THREE from 'three';

export const AZIMUTHS=8;
export const ELEVATIONS=[0,.35,.75,1.25];
const FRAME=128;

const vertex=`
precision highp float;
in vec3 position;in vec3 normal;in vec2 uv;in vec4 vegData;
uniform mat4 projectionMatrix;uniform mat4 viewMatrix;
out vec3 vUvw;out vec3 vN;out vec2 vTone;
void main() {
  vUvw=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);vN=normal;vTone=vec2(vegData.y,vegData.w)/255.;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`;
const fragment=`
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;uniform float uMode;
in vec3 vUvw;in vec3 vN;in vec2 vTone;
out vec4 colour;
void main() {
  vec4 t=texture(uAlbedo,vec3(vUvw.xy,floor(vUvw.z+.5)));
  // As the near tier draws it (glsl.js): sprays seen edge-on thin out.
  vec2 x=dFdx(vUvw.xy),y=dFdy(vUvw.xy);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  if (t.a<.5+step(.1,vUvw.z-floor(vUvw.z+.5))*.7*smoothstep(.78,.36,turned)) discard;
  colour=uMode<.5?vec4(sqrt(t.rgb),1.):vec4(normalize(vN)*.5+.5,vTone.x);
}`;
const copyVertex='in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
// 2x2 resolve weighted by coverage; clear texels take the mean so filtering has no rim.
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
  if (uMean.a<.5) colour.a=w*.25;
}`;

/** forms: [{name,height,radius,reference,geometry}] -> {albedo, normal, forms:[Vector4], gain:[], index:{name:i}} */
export function bakeImpostors(renderer,forms,textures) {
  const width=AZIMUTHS*FRAME,height=ELEVATIONS.length*FRAME,depth=forms.length;
  const target=()=>{
    const t=new THREE.WebGLArrayRenderTarget(width,height,depth,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});
    t.texture.anisotropy=1;
    return t;
  };
  const albedo=target(),normal=target();
  const big=()=>new THREE.WebGLRenderTarget(width*2,height*2,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  const colourTarget=big(),normalTarget=big();
  const material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,
    uniforms:{uAlbedo:{value:textures.albedo},uMode:{value:0}}});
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
    for (const [mode,out] of [[0,colourTarget],[1,normalTarget]]) {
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
          out.viewport.set(a*FRAME*2,row*FRAME*2,FRAME*2,FRAME*2);
          out.scissor.set(a*FRAME*2,row*FRAME*2,FRAME*2,FRAME*2);
          out.scissorTest=true;
          renderer.setRenderTarget(out);
          renderer.render(scene,camera);
        }
      });
    }
    copy.uniforms.uCover.value=colourTarget.texture;
    const mean=form.mean ?? [.4,.5,.28];
    for (const [source,out,m] of [[colourTarget,albedo,[...mean,0]],[normalTarget,normal,[.5,.75,.5,.7]]]) {
      copy.uniforms.uSource.value=source.texture;
      copy.uniforms.uMean.value.set(...m);
      renderer.setRenderTarget(out,layer);
      renderer.render(flat,flatCamera);
    }
  });
  renderer.setRenderTarget(saved.target);
  renderer.setClearColor(saved.clear,saved.alpha);
  renderer.autoClear=saved.auto;
  renderer.shadowMap.autoUpdate=saved.shadows;
  renderer.toneMapping=saved.tone;
  colourTarget.dispose();normalTarget.dispose();material.dispose();copy.dispose();full.geometry.dispose();
  return {albedo:albedo.texture,normal:normal.texture,targets:[albedo,normal],index:Object.fromEntries(forms.map((f,i)=>[f.name,i])),
    forms:forms.map((f,i)=>new THREE.Vector4(f.height,f.radius,f.reference,i)),gain:forms.map(f=>new THREE.Vector3(...(f.gain ?? [1,1,1]))),
    dispose() {albedo.dispose();normal.dispose();}};
}
