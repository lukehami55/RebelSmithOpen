// Bakes near models into an impostor atlas: one array layer for each individual that stands anywhere near (there is room for all,
// each is made when the first of it is planted), AZIMUTHS x ELEVATIONS frames: colour + cover, and the object-space normal (octahedral), depth toward the
// frame's camera (so the impostor can correct parallax between frames) and occlusion; and of the tree bare the share of the sky its wood and
// twigs hide, and in a second channel its limbs alone.
import {WINTER} from './model.js';
import * as THREE from 'three';
import {BARE_GROWN,BARE_KEEP,BARE_SHARE,LEAF_COVER,SPRAY,TWIG_COVER,TWIG_FILL,WIRE} from './glsl.js';
import {PULL} from './grove.js';
import {LEAF_FULL,SHARE} from './materials.js';

export const AZIMUTHS=8;
export const ELEVATIONS=[0,.35,.75,1.25];
export const FRAME=128;
/** Depth is kept as a share of half the form's diagonal. */
export const spanOf=f=>Math.hypot(f.height*.5,f.radius);

const vertexOf=grown=>`
precision highp float;precision highp int;
${grown?PULL.replace('vec2 pullSize;','vec2 pullSize;uniform int uModel;')+SHARE:'in vec3 position;in vec3 normal;in vec2 uv;in vec4 vegData;in vec4 vegRoot;in float vegRank;'}
uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform vec4 uView;uniform vec2 uThin;
uniform float uBare;uniform float uPixel;out float vWire;
${WIRE}${BARE_GROWN}out vec3 vUvw;out vec3 vN;out vec2 vTone;out float vDepth;${grown?'out vec2 vNeedle;':''}
void main() {
  ${grown?`vegKindOf(uModel);vegPull(uModel);
  // The branches only a bare tree shows (model.js winterWood).
  if (pullRank>=${WINTER}-.001) {if (uBare<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}pullRank-=${WINTER};}
  // Bare, as the near model is drawn (materials.js): twigs turned to the eye, thin wood as faint as it is thin.
  if (uBare>0.) vegTurnTwigs(uModel,uView.xyz*200.);else vegBend(uModel,true);
  vegRibbon(uView.xyz*200.);vWire=1.;
  if (uBare>0. && (pullFlags&2)!=0) {vec3 off=pullPosition-pullRoot.xyz;float r=length(off);vec2 w=vegWire(r,uPixel);pullPosition=pullRoot.xyz+off*(w.x/max(r,1e-4));vWire=w.y;}
  vNeedle=vec2(pullNeedles?1.:0.,pullSalt);`:'vWire=1.;'}
  vUvw=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);vN=normal;vTone=vec2(vegData.y,vegData.w)/255.;
  // The model as it stands where the impostor takes over (glsl.js vegGrown at that distance): the two then share one outline.
  float k=uThin.x*1.28,s=smoothstep(0.,1.,(k-vegRank)/(k*.22+.002));
  if (vegData.w>127.5 && vegRoot.w>=.9) s*=pow(uThin.x,-uThin.y);
  ${grown?`float own=vegData.w>127.5 && vegRoot.w>=.9?vegShare(uThin.x,1.,1.)*(uBare>0.?1.:1.+${LEAF_FULL}):1.;`:''}
  // Bare, the same cards are let go as in the near tier (materials.js STAND).
  if (uBare>0. && vegData.w>127.5 && vegRoot.w>=.9) s*=smoothstep(0.,1.,(${grown?BARE_SHARE:BARE_KEEP}-fract(sin(dot(vegRoot.xyz,vec3(7.13,3.31,5.77)))*4375.5453))/.15);
  ${grown?'':'if (uBare>0. && vegData.w>127.5 && vegRoot.w>=.9) s=vegBareGrown(s);'}
  vec3 p=vegRoot.w>.5?${grown?'vegAbout(mix(vegRoot.xyz,position,own),own,s)':'mix(vegRoot.xyz,position,s)'}:position;
  vDepth=dot(p-vec3(0.,uView.w,0.),uView.xyz);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const fragmentOf=grown=>`
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;uniform sampler2DArray uSurface;uniform float uMode;uniform float uSpan;uniform vec3 uDye;
in vec3 vUvw;in vec3 vN;in vec2 vTone;in float vDepth;in float vWire;
${grown?'in vec2 vNeedle;\n'+SPRAY+LEAF_COVER+TWIG_FILL:''}${TWIG_COVER}vec2 octahedral(vec3 n) {
  n/=abs(n.x)+abs(n.y)+abs(n.z);
  vec2 q=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);
  return q*.5+.5;
}
out vec4 colour;
void main() {
  vec4 t=texture(uAlbedo,vec3(vUvw.xy,floor(vUvw.z+.5)),-2.);
  // Bare: of a leaf card only its twigs, wood whole. Twigs are far thinner than a texel here, so each card hides its share of what is behind
  // it (glsl.js SHED has the same share) and the cards multiply, in any order (the blending below): nothing is cut.
  if (uMode>1.5) {
    bool card=vTone.y>.5;
    float hides=card?vegTwigCover(texture(uSurface,vec3(vUvw.xy,floor(vUvw.z+.5))).a,vegFoot(vUvw.xy)):vWire;
    // Limbs apart from twigs: what is not much thinner than a pixel. Far off they are drawn dark and sharp, the twigs as a haze.
    colour=vec4(hides,card?0.:hides*smoothstep(.3,.8,vWire),0.,hides);
    return;
  }
  // As the near tier draws it (glsl.js): sprays seen edge-on thin out.
  vec2 x=dFdx(vUvw.xy),y=dFdy(vUvw.xy);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  ${grown?`// Each of the four samples of a texel is all leaf or none, as often as leaves fill it.
  if (vTone.y>.5) {
    vec2 q=fract((gl_FragCoord.xy+vNeedle.y*97.)*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);
    float dot4=fract((q.x+q.y)*q.x),cover=vegLeafCover(t.a,vUvw.xy,step(.1,vUvw.z-floor(vUvw.z+.5)),vNeedle.x,.5);
    if (cover<mix(.5,dot4,max(vegFine(vUvw.xy,vNeedle.x),.35))) discard;
  }`:''}
  ${grown?'if (false':'if (t.a<.5+step(.1,vUvw.z-floor(vUvw.z+.5))*.7*smoothstep(.78,.36,turned)'}) discard;
  float first=0.,held=1.;
  ${grown?`// Which leaves lie first and which last (sprays.js), as far as a texel still tells: how much of sun and sky finds each (glsl.js LIGHT).
  // And a whole twig is held to the sun or edge-on to it: from afar that is most of the light and dark in a crown (a: each its own).
  if (vTone.y>.5) held=.65+.7*vNeedle.y,first=.5-clamp((texture(uSurface,vec3(vUvw.xy,floor(vUvw.z+.5)),-2.).b-.2)*1.25,0.,1.);`:''}
  vec3 c=t.rgb*uDye;c*=mix(vec3(1.),c/max(max(c.r,max(c.g,c.b)),1e-3),max(0.,-first)*.7); // (what lies deep is lit through leaves)
  colour=uMode<.5?vec4(sqrt(c*(held*max(.04,1.+3.2*first))),1.):vec4(octahedral(normalize(vN)),clamp(.5+.5*vDepth/uSpan,0.,1.),clamp(vTone.x*(1.+1.6*first),0.,1.));
}`;
const copyVertex='in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
// 2x2 resolve weighted by coverage.
const copyFragment=`
precision highp float;
uniform sampler2D uSource;uniform sampler2D uCover;uniform vec4 uMean;
in vec2 vUv;out vec4 colour;
void main() {
  vec2 px=.5/vec2(textureSize(uSource,0));
  vec4 sum=vec4(0.);float w=0.;vec2 plain=vec2(0.);
  for (int k=0;k<4;k++) {
    vec2 q=vUv+px*vec2(float(k&1)*2.-1.,float(k>>1)*2.-1.);
    float a=texture(uCover,q).a;
    vec4 s=texture(uSource,q);sum+=s*a;w+=a;plain+=s.rg;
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
  // CRISP: read back, a texel is mixed with those about it twice over, by its own filter and by the pixel's. Each is set off from its neighbours
  // by as much beforehand, so that light and dark from leaf to leaf come out as strong as the model has them (measured at 1, 2 and 4 pixels).
  if (uMean.a==0. && w>0.) {
    vec4 wide=vec4(0.);
    for (int k=0;k<36;k++) {vec2 q=vUv+px*(vec2(k%6,k/6)*2.-5.);wide+=vec4(texture(uSource,q).rgb,1.)*texture(uCover,q).a;}
    vec3 c=sum.rgb/w;c=min(max(1.9*c-.9*wide.rgb/wide.a,c*.15),1.);
    float a=clamp(w*.375-wide.a/72.,0.,1.);
    colour=vec4(c*a,a);
  }
  if (uMean.a<-.5) colour=vec4(plain*.25,0.,1.);
}`;

/**
 * room: layers. -> {albedo,normal,bare,forms:[Vector4],gain:[],fades:[],add(list)}: the arrays hold a place for every layer from the start,
 * so shaders and textures never change; add bakes [{height,radius,reference,gain,fade:[from,to,cover],keep,grow, geometry | model}] and gives
 * their layers. keep, grow: the model's thinning where its impostor comes in.
 */
export function createAtlas(renderer,{room,textures,grove=null}) {
  const width=AZIMUTHS*FRAME,height=ELEVATIONS.length*FRAME,make=(k,format)=>{
    const t=new THREE.WebGLArrayRenderTarget(width/k,height/k,room,{depthBuffer:false,format,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});
    t.texture.anisotropy=1;
    return t;
  };
  // Light over a crown changes more slowly than its outline: half the size.
  const albedo=make(1,THREE.RGBAFormat),normal=make(2,THREE.RGBAFormat),bare=make(1,THREE.RGFormat),targets=[albedo,normal,bare];
  const atlas={albedo:albedo.texture,normal:normal.texture,bare:bare.texture,targets,used:0,room,
    forms:Array.from({length:room},(_,i)=>new THREE.Vector4(1,1,12,i)),gain:Array.from({length:room},()=>new THREE.Vector3(1,1,1)),fades:Array.from({length:room},()=>new THREE.Vector4(1,2,1,0)),
    // The branch whose outline its shadow is made of: layer in the vegetation textures (-1 none), metres.
    boughs:Array.from({length:room},()=>new THREE.Vector2(-1,1)),
    add(list) {
      if (!list.length) return [];
      if (atlas.used+list.length>room) throw new Error('impostor atlas is full');
      const first=atlas.used;atlas.used+=list.length;
      list.forEach((f,i)=>{
        atlas.forms[first+i].set(f.height,f.radius,f.reference,first+i);atlas.gain[first+i].set(...(f.gain ?? [1,1,1]));atlas.fades[first+i].set(...f.fade,0);atlas.boughs[first+i].set(...(f.bough ?? [-1,1]));
      });
      // New individuals come in all through a visit: what draws them is kept, or its shaders would be linked again for each, with the page waiting.
      bake(renderer,list,first,{targets,textures,width,height},kit??=bakeKit(textures,grove));
      return list.map((_,i)=>first+i);
    },
    dispose() {for (const t of targets) t.dispose();kit?.dispose();kit=null;}};
  let kit=null;
  return atlas;
}

function bakeKit(textures,grove) {
  const shared={uAlbedo:{value:textures.albedo},uSurface:{value:textures.surface},uMode:{value:0},uView:{value:new THREE.Vector4()},uSpan:{value:1},uThin:{value:new THREE.Vector2(1,0)},uBare:{value:0},uPixel:{value:.05},uDye:{value:new THREE.Vector3(1,1,1)},uModel:{value:0},...grove?.uniforms};
  const materialOf=grown=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:vertexOf(grown),fragmentShader:fragmentOf(grown),side:THREE.DoubleSide,
    uniforms:shared,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor});
  const plain=materialOf(false),grown=grove?materialOf(true):null,whole=grove?.geometry(grove.quadsAt(2));
  const copy=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:copyVertex,fragmentShader:copyFragment,depthTest:false,depthWrite:false,
    uniforms:{uSource:{value:null},uCover:{value:null},uMean:{value:new THREE.Vector4()}}});
  const scene=new THREE.Scene(),mesh=new THREE.Mesh(new THREE.BufferGeometry(),plain),camera=new THREE.OrthographicCamera();
  mesh.frustumCulled=false;
  scene.add(mesh);
  const flat=new THREE.Scene(),full=new THREE.Mesh(new THREE.PlaneGeometry(2,2),copy),flatCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  full.frustumCulled=false;
  flat.add(full);
  return {shared,plain,grown,whole,copy,scene,mesh,camera,flat,flatCamera,dispose() {plain.dispose();grown?.dispose();whole?.dispose();copy.dispose();full.geometry.dispose();}};
}
function bake(renderer,forms,first,{targets:[albedo,normal,bare],textures,width,height},{shared,plain,grown,whole,copy,scene,mesh,camera,flat,flatCamera}) {
  const big=()=>new THREE.WebGLRenderTarget(width*2,height*2,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  const colourTarget=big(),normalTarget=big();
  shared.uAlbedo.value=textures.albedo;shared.uSurface.value=textures.surface;
  const saved={target:renderer.getRenderTarget(),clear:renderer.getClearColor(new THREE.Color()).clone(),alpha:renderer.getClearAlpha(),auto:renderer.autoClear,
    shadows:renderer.shadowMap.autoUpdate,tone:renderer.toneMapping};
  renderer.shadowMap.autoUpdate=false;
  renderer.toneMapping=THREE.NoToneMapping;
  renderer.autoClear=false;
  forms.forEach((form,k)=>{
    const layer=first+k,material=form.model!==undefined?grown:plain;
    // The mips of the whole array are made once, with the last of the list.
    for (const t of [albedo,normal,bare]) t.texture.generateMipmaps=k===forms.length-1;
    mesh.geometry=form.model!==undefined?whole:form.geometry;mesh.material=material;
    shared.uModel.value=form.model ?? 0;
    shared.uThin.value.set(form.keep ?? 1,form.grow ?? 0);
    // What is green by its tint alone (a cactus) has to show it here: the far shader tells leaf from wood by colour.
    if (form.dye) shared.uDye.value.fromArray(form.dye).divideScalar(Math.max(...form.dye));else shared.uDye.value.setScalar(1);
    const draw=(mode,out)=>{
      shared.uMode.value=mode;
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
          shared.uView.value.set(Math.cos(angle)*Math.cos(e),Math.sin(e),Math.sin(angle)*Math.cos(e),form.height*.5);
          shared.uSpan.value=spanOf(form);shared.uPixel.value=r/FRAME;
          out.viewport.set(a*FRAME*2,row*FRAME*2,FRAME*2,FRAME*2);
          out.scissor.set(a*FRAME*2,row*FRAME*2,FRAME*2,FRAME*2);
          out.scissorTest=true;
          renderer.setRenderTarget(out);
          material.uniformsNeedUpdate=true;
          renderer.render(scene,camera);
        }
      });
    };
    draw(0,colourTarget);draw(1,normalTarget);
    const mean=form.mean ?? [.4,.5,.28],resolve=(source,cover,out,m)=>{
      copy.uniforms.uSource.value=source.texture;
      copy.uniforms.uCover.value=cover.texture;
      copy.uniforms.uMean.value.set(...m);
      copy.uniformsNeedUpdate=true;
      renderer.setRenderTarget(out,layer);
      renderer.render(flat,flatCamera);
    };
    resolve(colourTarget,colourTarget,albedo,[...mean,0]);
    resolve(normalTarget,colourTarget,normal,[.5,.5,.5,.7]);
    Object.assign(material,{blending:THREE.CustomBlending,transparent:true,depthTest:false,depthWrite:false});shared.uBare.value=1;
    draw(2,normalTarget);
    Object.assign(material,{blending:THREE.NormalBlending,transparent:false,depthTest:true,depthWrite:true});shared.uBare.value=0;
    resolve(normalTarget,normalTarget,bare,[0,0,0,-1]);
  });
  renderer.setRenderTarget(saved.target);
  renderer.setClearColor(saved.clear,saved.alpha);
  renderer.autoClear=saved.auto;
  renderer.shadowMap.autoUpdate=saved.shadows;
  renderer.toneMapping=saved.tone;
  copy.uniforms.uSource.value=copy.uniforms.uCover.value=null;
  colourTarget.dispose();normalTarget.dispose();
}
