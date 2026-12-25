// The look of surfaces, laid over the shaders that are there (surface-look.js). lay(look, want): want names the parts, e.g. 'grain,relief,sheen'.
//   grain   single stones on paving, in true size and true contrast, averaged by the card over what a pixel covers and by nothing else
//   relief  the slopes of the same stones, blades and pebbles, so that a low sun picks them out
//   rough   light thrown back unevenly by a rough surface: bright with the sun behind the eye, dull against it (Oren and Nayar)
//   sheen   paving pales toward the horizon
//   scans   lawn, gravel, wood floor, mulch and earth from scans in their own colours, dormant turf from dormant turf
//   leaves  fallen leaves with the shape of leaves
//   gloss   the worn tops of the stones shine toward a sun ahead, and single faces glint
//   paint   road paint lies on the stones: their grain shows in it and it goes from their tops first
//   slabs   concrete as dull, as warm and as stained as it is
//   walls   the grain of brick, block, stucco and shingle, and the dirt that rain draws down a wall
//   blades  grass blades that differ, dark at the root, lit through from behind
import * as THREE from 'three';
import {grainArray,layer,stones} from './grain.js';
let made=globalThis.lookGrain,cooked=globalThis.lookCooked;
const swap=(s,a,b)=>{if (!s.includes(a)) {console.error('look: not found '+a.slice(0,80));return s;}return s.replace(a,()=>b);};
const fl=v=>Number(v).toFixed(4);
async function cook(base) {
  const get=async f=>new Uint8Array(await (await fetch(base+f)).arrayBuffer()),n=1024;
  const array=(data,per,srgb=false)=>{const t=new THREE.DataArrayTexture(data,n,n,data.length/(n*n*per));
    Object.assign(t,{format:per===4?THREE.RGBAFormat:THREE.RGFormat,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy:16,unpackAlignment:1,colorSpace:srgb?THREE.SRGBColorSpace:THREE.NoColorSpace,needsUpdate:true});return t;};
  const [a,b,c,d,size]=await Promise.all([get('surf.bin'),get('slope.bin'),get('litter.bin'),get('litterslope.bin'),(await fetch(base+'surf.json')).json()]);
  return {surf:array(a,4,true),slope:array(b,2),litter:array(c,4),litterSlope:array(d,4),size};
}
export async function lay(look,want,{base='/tex/'}={}) {
  const on=new Set(want.split(',')),has=k=>on.has(k),V=globalThis.lookSet ?? {};
  if (!made || V.remake) made=globalThis.lookGrain=grainArray([layer(stones({stone:5.5,mm:2,seed:3,pale:.5}))],1024);
  if (!cooked || V.recook) cooked=globalThis.lookCooked=await cook(base);
  const G={grain:1.05,relief:.32,sheen:.15,rough:.3,turf:1,turfRelief:.7,glint:6,gloss:1,shine:.7,stone:-1,bias:1,leaf:.55,...V};
  look.patch=(program,name)=>{
    if (name.startsWith('ground.') && !/paint|wear/.test(name)) ground(program,has,G,name.slice(7));
    if (name==='ground.paint' && has('paint')) paint(program,G);
    if (name==='grass') blades(program,has,G);
    if ((name==='bldg.wall' || name==='bldg.roof') && has('walls')) walls(program,G,name);
  };
}

const PARS=(G,size)=>/* glsl */`
uniform mediump sampler2DArray lookGrain,lookSurf,lookTilt,lookLitter,lookLitterTilt;
vec2 lookSlope=vec2(0.);float lookLeafy=0.,lookGlint=0.;
// Turned, so that no row of the picture runs with a street.
const mat2 LT=mat2(.921,.389,-.389,.921);
// A scan beside itself, turned, in patches with ragged edges: never two at once but on the edge between, or both would grey each other out.
vec3 lookScan(vec2 n,float layer,float size,out vec2 tilt){
  float k=smoothstep(.45,.55,gNoise(n*.41+layer*9.)*.8+.2*gNoise(n*3.1+layer));
  vec2 dx=gDx/size*${fl(G.bias)},dy=gDy/size*${fl(G.bias)};
  vec3 c=vec3(0.);tilt=vec2(0.);
  if (k<.99) {vec3 u=vec3(LT*n/size,layer);c+=(1.-k)*textureGrad(lookSurf,u,LT*dx,LT*dy).rgb;tilt+=(1.-k)*((textureGrad(lookTilt,u,LT*dx,LT*dy).rg-.498)*4.*LT);}
  if (k>.01) {const mat2 M=mat2(-.53,.848,-.848,-.53);vec3 u=vec3(M*n/size+.37,layer);c+=k*textureGrad(lookSurf,u,M*dx,M*dy).rgb;tilt+=k*((textureGrad(lookTilt,u,M*dx,M*dy).rg-.498)*4.*M);}
  return c*4.;
}
const float LSIZE[10]=float[10](${size.map(s=>fl(s.size)).join()});
// Leaves as they lie: share is how much of the ground they hide, 0 to 1. Each has its own rank, so more of them come where the wind has left more.
void lookLeaves(inout vec3 albedo,vec2 n,float share){
  if (share<.004) return;
  float px=max(length(gDx),length(gDy)),drift=gNoise(n*.8+5.)*.6+gNoise(n*2.9+3.)*.4;
  float thick=smoothstep(.3,.62,share+.5*(drift-.5)),thin=clamp(share*(.25+1.5*drift)/.2,0.,1.4);
  vec2 q=LT*n/2.4,dx=LT*gDx/2.4,dy=LT*gDy/2.4;
  float old=smoothstep(.08,.5,seasonDormant()),soft=mix(.02,.5,smoothstep(.02,.12,px));
  vec4 c=vec4(0.);vec2 t=vec2(0.);
  if (thick<.99) {vec4 b=textureGrad(lookLitterTilt,vec3(q,0.),dx,dy);c=textureGrad(lookLitter,vec3(q,0.),dx,dy)*smoothstep(-soft,soft,thin-b.b);t=(b.rg-.498)*4.*smoothstep(-soft,soft,thin-b.b);}
  if (thick>.01) {vec2 r=q.yx*vec2(1.,-1.)+.31;vec4 b=textureGrad(lookLitterTilt,vec3(r,1.),dx.yx*vec2(1.,-1.),dy.yx*vec2(1.,-1.)),d=textureGrad(lookLitter,vec3(r,1.),dx.yx*vec2(1.,-1.),dy.yx*vec2(1.,-1.));vec2 s=(b.rg-.498)*4.;c=mix(c,d,thick);t=mix(t,vec2(-s.y,s.x),thick);}
  vec3 leaf=c.rgb*.5*2.;leaf=mix(leaf,vec3(dot(leaf,vec3(.35,.5,.15)))*vec3(1.16,.98,.74),old*.5)*${fl(G.leafLight ?? .62)};
  albedo=albedo*(1.-c.a)+leaf;lookLeafy=c.a;
  lookSlope=lookSlope*(1.-c.a)+t*LT*${fl(G.leaf)};
}
`;
// The share of plain diffuse light a rough surface sends to this eye.
const ROUGH=(G,s2)=>/* glsl */`{
  vec3 V=normalize(vViewPosition),L=directionalLights[0].direction,U=nonPerturbedNormal;
  float nl=max(.05,dot(U,L)),nv=max(.03,dot(U,V)),s=dot(L,V)-nl*nv,t=s>0.?max(nl,nv):1.;
  float s2=${s2},A=1.-.5*s2/(s2+.33),B=.45*s2/(s2+.09);
  // Seen from above on an ordinary day as before; only the way it leans changes.
  reflectedLight.directDiffuse*=clamp((A+B*s/t)/(A+.18*B),.35,2.2);
}`;

function ground(program,has,G,kind) {
  Object.assign(program.uniforms,{lookGrain:{value:made},lookSurf:{value:cooked.surf},lookTilt:{value:cooked.slope},lookLitter:{value:cooked.litter},lookLitterTilt:{value:cooked.litterSlope}});
  let f=program.fragmentShader;
  const paved=/^(street|lot|driveAsphalt)$/.test(kind),slab=/^(concrete|driveConcrete|gutter|apron)$/.test(kind),soft=kind==='ground';
  f=swap(f,'#include <lights_pars_begin>','#include <lights_pars_begin>\n'+PARS(G,cooked.size));
  const END='diffuseColor.rgb*=f<1.?mix(near,flatColor,f):flatColor;';
  if (paved && (has('grain') || has('relief'))) {
    f=f.replace(/if \(stony>0\.\) near\*=.*?;\r?\n/,'near*=1.;\n').replace(/near=flatColor\*\(stony>0\..*?;\r?\n/,'near=flatColor;\n');
    f=swap(f,END,`${END}
    ${kind==='driveAsphalt'?'':'if (vFinish<.5 || vFinish>5.5)'}
    {
      // Where tyres have polished it or fines have filled it the grain lies low; beside that it stands open.
      float open=smoothstep(.25,.75,gNoise(n*.37+13.)*.55+gNoise(n*1.3+5.)*.45),worn=${kind==='driveAsphalt'?'.6':'mix(.7,1.1,age)'}*mix(.62,1.15,open);
      ${G.stone<0?`vec4 g=textureGrad(lookGrain,vec3(LT*n/2.048,0.),LT*gDx/2.048*${fl(G.bias)},LT*gDy/2.048*${fl(G.bias)});vec3 lit=1.+(g.r*4.-1.)*vec3(1.05,1.,.92)+(g.a-.0085)*${fl(G.glint)}*vec3(1.,.97,.9)*mix(.4,1.2,open);lookGlint=g.a;vec2 tilt=(g.gb-.5)*6.07*LT;`
    :`vec2 tilt;vec3 lit=lookScan(n,${fl(G.stone)},LSIZE[${G.stone|0}],tilt);`}
      ${has('grain')?`diffuseColor.rgb*=max(vec3(.12),1.+(lit-1.)*${fl(G.grain)}*worn);`:''}
      ${has('relief')?`lookSlope=tilt*worn*${fl(G.relief)};`:''}
    }`);
  }
  if (slab && has('slabs')) {
    f=swap(f,END,`{
      // As it lies in the street: a quarter of the light, a little tan, each pour its own, darker where water stands and feet go.
      vec2 tilt;vec3 grit;
      #ifdef GROUND_CURB
        vec2 kx=gDx,ky=gDy;gDx=dFdx(vUv);gDy=dFdy(vUv);grit=lookScan(vUv,2.,LSIZE[2],tilt);gDx=kx;gDy=ky;tilt=vec2(0.);
      #else
        grit=lookScan(n,2.,LSIZE[2],tilt);
      #endif
      float blot=gNoise(n*.9+3.)*.5+gNoise(n*2.3+8.)*.3+gNoise(n*6.1)*.2,damp=smoothstep(.55,.8,gNoise(n*.37+19.)*.6+gNoise(n*1.7+4.)*.4);
      flatColor*=vec3(.80,.765,.735)*${fl(G.slab ?? 1)};
      near=flatColor*(1.+(grit-1.)*1.2)*mix(.86,1.12,blot)*(1.-vec3(.2,.19,.2)*damp);f=0.;
      lookSlope=tilt*.35;slope=vec3(0.,0.,1.);
    }
    ${END}`);
  }
  if (soft && has('scans')) {
    f=swap(f,'vec3 grown=blades*A.x',`{
      vec2 t;lookSlope=vec2(0.);
      float turfy=A.x+A.y+A.z+B.w,k=${fl(G.turf)};
      if (turfy*green>.02) {
        // Straw and green stand side by side, tuft by tuft, not mixed to olive.
        float straw=smoothstep(-.12,.12,gRest*1.05-.02-(gNoise(n*5.3)*.45+gNoise(n*1.9)*.35+gNoise(n*14.)*.2)*.95);
        vec3 c=vec3(0.);vec2 a=vec2(0.);
        if (straw<.99) {c+=(1.-straw)*lookScan(n,3.,LSIZE[3],t);a+=t*(1.-straw);}
        if (straw>.01) {c+=straw*lookScan(n,4.,LSIZE[4],t);a+=t*straw;}
        blades=worn=1.+(c-1.)*k;lookSlope+=a*turfy*green*${fl(G.turfRelief)};
      }
      if (A.w+needle>.02) {litter=lookScan(n,6.,LSIZE[6],t);lookSlope+=t*min(1.,A.w+needle)*(1.-bed)*.8;}
      if (bed>.02) {litter=mix(litter,lookScan(n,7.,LSIZE[7],t),bed);lookSlope+=t*bed*.8;}
      if (B.y>.02) {grit=lookScan(n,5.,LSIZE[5],t);lookSlope+=t*B.y*.9;}
      if (B.x+bare>.02) {float stony=smoothstep(.35,.6,gNoise(n*1.3+3.)*.6+gNoise(n*4.7)*.4);vec3 e=mix(lookScan(n,8.,LSIZE[8],t),lookScan(n,5.,LSIZE[5],t),stony);e*=.8+.4*gNoise(n*2.3+7.);grit=mix(e,grit,B.y/max(.01,B.y+B.x+bare));lookSlope+=t*min(1.,B.x+bare)*.7;}
      slope=vec3(0.,0.,1.);
    }
    vec3 grown=blades*A.x`);
    // The older relief is read by one of these; what it gave is taken from the scans above.
    f=f.replace(/slope=detailSlope\(\w,1\.55,0\.\)[^;]*;\s*slope\.xy\*=[^;]*;/,'');
  }
  if (kind==='gravelYard' && has('scans')) f=swap(f,END,`{vec2 t;vec3 c=lookScan(n,5.,LSIZE[5],t);near=flatColor*(1.+(c-1.)*(1.13-.58*packed));lookSlope=t*(1.-.5*packed);slope=vec3(0.,0.,1.);f=0.;}\n${END}`);
  if (paved && kind!=='driveAsphalt' && has('scans')) f=swap(f,'near*=mix(vec3(1.),detail(n,1.27,2.),relief);','{vec2 t;vec3 c=lookScan(n,5.,LSIZE[5]*.8,t);near*=1.+(c-1.)*relief;lookSlope=t*relief*.8;}');
  if (has('leaves')) {
    if (soft) f=swap(f,'leafLay(near,w,max(length(gDx),length(gDy))*.7+1e-4,gLitter);leafLay(flatColor,w,1.,gLitter);','if (f<1.) {vec2 n=w*uAnchor.xy+uAnchor.zw;lookLeaves(near,n,gLitter*.8);}leafLay(flatColor,w,1.,gLitter);');
    f=swap(f,'#include <lights_lambert_fragment>',THREE.ShaderChunk.lights_lambert_fragment.replace(/leafLay\(diffuseColor\.rgb,sAt\.xz,sPx,/g,'lookLeaves(diffuseColor.rgb,sAt.xz*uAnchor.xy+uAnchor.zw,.8*').replace('#if defined( SEASON ) && defined( SEASON_LIVE )','vec3 lookBase=normal;\n#if defined( SEASON ) && defined( SEASON_LIVE )')
      +`\n${soft?'':'if (lookLeafy>.01) {vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);normal=normalize(mix(normal,nonPerturbedNormal,lookLeafy)-tx*lookSlope.x*lookLeafy-tz*lookSlope.y*lookLeafy);}'}\n`);
  }
  f=swap(f,'normal=normalize(normal+(tx*groundSlope.x-tz*groundSlope.y)*.55);','normal=normalize(normal+(tx*groundSlope.x-tz*groundSlope.y)*.55-tx*lookSlope.x-tz*lookSlope.y);');
  if (has('rough')) f=swap(f,'#include <lights_fragment_end>','#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n'+ROUGH(G,fl(G.rough*(soft?1:.12)))+'\n#endif');
  if (has('gloss') && !soft) f=swap(f,'#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    {
      // What the sun gives here, shadows and all, is in the diffuse light already; the same light off tops as smooth as an eggshell.
      vec3 V=normalize(vViewPosition),L=directionalLights[0].direction,H=normalize(V+L),U=nonPerturbedNormal;
      float nl=max(.02,dot(U,L)),nv=max(.04,dot(U,V)),nh=dot(U,H),a2=${fl((G.shine)**4)},d=nh*nh*(a2-1.)+1.,vh=1.-max(0.,dot(V,H));
      float k=a2/(d*d)*(.04+.96*vh*vh*vh*vh*vh)/(2.*mix(2.*nl*nv,nl+nv,${fl(G.shine**2)}));
      vec3 sun=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.02));
      reflectedLight.directDiffuse+=min(sun,vec3(8.))*k*${fl(G.gloss*(slab?.35:.6))}*(1.-lookLeafy);
    }
    #endif`);
  if (has('sheen') && !soft) f=swap(f,'#include <opaque_fragment>',SHEEN(G,paved));
  program.fragmentShader=f;
}
const SHEEN=(G,paved)=>`
    #if NUM_RECT_AREA_LIGHTS > 6
    {
      // Aslant one sees the stones' polished tops and none of the pits, and they throw the low sky back.
      vec3 eye=(vec4(normalize(vViewPosition),0.)*viewMatrix).xyz,ray=vec3(-eye.x,max(.02,eye.y),-eye.z);
      float az=rectAreaLights[3].color.z,al=.5+.5*dot(normalize(ray.xz+1e-5),vec2(cos(az),sin(az)));
      vec3 sky=mix(rectAreaLights[0].color,rectAreaLights[1].color,al*al);
      if (localBox.w>0. && length(vViewPosition)<68.) sky*=mix(vec3(1.),localTint(localBlock(vGround,normalize(ray))),1.-smoothstep(42.,68.,length(vViewPosition)));
      float c=1.-clamp(eye.y,0.,1.),F=${fl(G.sheen)}*c*c*c*c*c*(1.-min(1.,roadFilm));
      sky=mix(vec3(dot(sky,vec3(.2126,.7152,.0722))),sky,.2);outgoingLight=outgoingLight*(1.+1.6*F)+sky*F*.6;
    }
    #endif
    #include <opaque_fragment>`;

function blades(program,has,G) {
  if (!has('blades')) return;
  let v=program.vertexShader,f=program.fragmentShader;
  v=swap(v,'(1.+.32*grassDetail*(grassHash(grassXZ*3.1)-.5))','(1.+.8*grassDetail*(grassHash(grassXZ*3.1)-.5))');
  v=swap(v,'mix(vec3(.59,.65,.6),vec3(1.29,1.22,1.09),grassTip)','mix(vec3(.42,.46,.42),vec3(1.42,1.34,1.16),grassTip)');
  v=swap(v,'grassLean*grassDetail*(.09+.18*grassTall)','grassLean*grassDetail*(.22+.3*grassRand)');
  // As thin as a blade of grass is.
  v=swap(v,'uWidth*.017*grassThick','uWidth*.0105*grassThick');
  f=swap(f,'#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    {
      // Toward the sun the light comes through the blades, yellower than it went in.
      float through=max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction));
      reflectedLight.directDiffuse*=mix(vec3(.94),vec3(1.7,1.75,.95),through*through*through);
    }
    #endif`);
  program.vertexShader=v;program.fragmentShader=f;
}

function walls(program,G,name) {
  Object.assign(program.uniforms,{lookGrain:{value:made},lookSurf:{value:cooked.surf}});
  let f=swap(program.fragmentShader,'#include <common>','#include <common>\nuniform mediump sampler2DArray lookGrain,lookSurf;');
  const at='gNm=normalize(gNm);\n}',i=f.lastIndexOf(at);
  if (i<0) {console.error('look: no surface end in '+name);return;}
  // Sampled in metres on the face itself: granules on shingles, sand in brick, render and block, and next to none on painted boards.
  const roof=name==='bldg.roof';
  f=f.slice(0,i)+`{
    vec3 g=texture(lookGrain,vec3(p/${roof?'1.6':'1.25'}+seed,0.)).rgb,c=texture(lookSurf,vec3(p/2.4+seed*3.,2.)).rgb*4.;
    float much=${roof?'code<.5?.95:code<1.5?.4:code<2.5?.05:code<3.5?.12:1.':'code>.5 && code<1.5?.45:code>1.5 && code<2.5?.3:code>3.5 && code<4.5?.6:code>7.5 && code<10.5?.4:.07'};
    diffuseColor.rgb*=max(vec3(.2),(1.+(g.r*4.-1.)*much)*(1.+(c-1.)*min(1.,much*1.6)));
    gNm.xy-=(g.gb-.5)*3.*much;
  }`+f.slice(i);
  program.fragmentShader=f;
}

function paint(program,G) {
  program.uniforms.lookGrain={value:made};
  let f=swap(program.fragmentShader,'#include <common>','#include <common>\nuniform mediump sampler2DArray lookGrain;vec2 lookSlope=vec2(0.);');
  f=f.replace(/float coverage=\.92;[\s\S]*?coverage\*=mix\(1\.,\.52/,()=>`
        const mat2 LT=mat2(.921,.389,-.389,.921);
        vec4 g=texture(lookGrain,vec3(LT*n/2.048,0.));
        // Tyres and ploughs take it off the tops of the stones; on some stretches half of it has gone, and never in soft clouds.
        float worn=smoothstep(.35,.8,pNoise(n*.35)*.5+pNoise(n*1.9+3.)*.5),edge=mix(.02,.3,smoothstep(.002,.03,px));
        float coverage=.97-.75*smoothstep(1.55-edge-.75*worn,1.55+edge-.75*worn,g.r*4.);
        diffuseColor.rgb*=max(.3,1.+(g.r*4.-1.)*.42);
        lookSlope=(g.gb-.5)*6.07*LT*.35;
        coverage*=mix(1.,.52`);
  f=swap(f,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);normal=normalize(normal-tx*lookSlope.x-tz*lookSlope.y);}`);
  program.fragmentShader=f;
}
