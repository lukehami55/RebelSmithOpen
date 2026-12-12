import"./clip-wide-xS-W2vKu.js";import{e as k}from"./environment-Clpbquvg.js";import{U as ne}from"./three.module-DUGFOUgp.js";import{s as Ke,d as Ee,g as Ye}from"./season-shade-fvB8KE5Z.js";import{aP as xe,aY as Je,s as Qe,v as le,J as et,aG as tt,R as at,bO as ot,bk as nt,aK as st,I as rt,P as it,bL as lt,bP as se,bi as ct,bj as ft,D as ut,V as mt,bE as dt,M as ht,b8 as pt,a1 as vt,i as gt,bM as wt,aV as xt,a7 as bt}from"./three.core-DU-lzdqr.js";const P=256,U=.75,K=P*U,pe=(e,t,a)=>{const[o,s,r,n]=e.bounds;return r>=t-28&&n>=a-28&&o<=t+K+28&&s<=a+K+28},be=new xe(new Uint8Array(4),1,1);be.needsUpdate=!0;const Z={localHeights:{value:be},localBox:{value:new Je},localLeaves:k.uLeaf};function yt(e,t,a,o,s){e.fill(0);const r=f=>Math.min(255,Math.max(0,Math.round(f-o))),n=[];for(const f of t){if(!f.shown||!pe(f,a,s))continue;const c=f.meta?.vegetation?.list;let A=0;for(const i of f.colliders??[])if(i.kind==="tree"){const l=c?.[A++];if(!l||i.gone||l.gone||l.x!==i.x||l.z!==i.z||l.h<2)continue;const v=(l.x-a)/U-.5,x=(l.z-s)/U-.5,u=Math.min(14,l.r)/U;if(v+u<0||v-u>=P||x+u<0||x-u>=P||!(u>0))continue;const R=i.y0+.5;for(let y=Math.max(0,Math.ceil(x-u));y<=Math.min(P-1,x+u);y++)for(let F=Math.max(0,Math.ceil(v-u));F<=Math.min(P-1,v+u);F++){const L=((F-v)**2+(y-x)**2)/(u*u);if(L>1)continue;const m=(y*P+F)*4,b=Math.sqrt(1-L),z=r(R+l.h*(.63+.37*b));e[m+3]&&(!e[m+2]||e[m]>=z)||(e[m]=z,e[m+1]=r(R+l.h*(.63-.38*b)),e[m+2]=255,e[m+3]=255)}}else if(i.kind==="building"&&i.ring&&!i.gone&&!i.standin&&i.y1>o&&i.y1-i.y0>1){const l=i.ring,v=r(i.y1),x=r(i.y0);let u=1/0,R=-1/0;for(const y of l)u=Math.min(u,y[1]),R=Math.max(R,y[1]);for(let y=Math.max(0,Math.ceil((u-s)/U-.5));y<P&&s+(y+.5)*U<R;y++){n.length=0;const F=s+(y+.5)*U;for(let L=0,m=l.at(-1);L<l.length;m=l[L++]){const b=l[L];m[1]>F!=b[1]>F&&n.push((m[0]+(F-m[1])*(b[0]-m[0])/(b[1]-m[1])-a)/U-.5)}n.sort((L,m)=>L-m);for(let L=1;L<n.length;L+=2)for(let m=Math.max(0,Math.ceil(n[L-1]));m<P&&m<n[L];m++){const b=(y*P+m)*4,z=e[b+3]&&!e[b+2];e[b]=z?Math.max(e[b],v):v,e[b+1]=z?Math.min(e[b+1],x):x,e[b+2]=0,e[b+3]=255}}}}}function ta(e,t=!0){const a=Z.localBox.value;if(a.set(0,0,0,0),!t)return null;const o=new Uint8Array(P*P*4),s=new xe(o,P,P);s.generateMipmaps=!0,s.minFilter=Qe,s.magFilter=le,Z.localHeights.value=s;let r=!0,n=-1,f=0;const c={updates:0,ms:0,worst:0},A=e.onTile((i,l)=>{(!l||pe(l,a.x,a.z))&&(r=!0)});return{stats:c,update(i){const l=12*Math.round(i.x/12)-K/2,v=12*Math.round(i.z/12)-K/2,x=24*Math.round(i.y/24)-72;let u=0;for(const y of e.tiles.values())y.shown&&pe(y,l,v)&&u++;if(!r&&u===f&&n===e.destroyed?.size&&l===a.x&&x===a.y&&v===a.z)return;f=u;const R=performance.now();r=!1,n=e.destroyed?.size,yt(o,e.tiles.values(),l,x,v),a.set(l,x,v,1/K),s.needsUpdate=!0,c.updates++,c.ms=performance.now()-R,c.worst=Math.max(c.worst,c.ms)},dispose(){A?.(),s.dispose(),Z.localHeights.value===s&&(Z.localHeights.value=be,a.w=0)}}}const aa=`
uniform sampler2D localHeights;
uniform vec4 localBox;
uniform float localLeaves;
float localFade(vec2 uv){
  vec2 edge=abs(uv-.5);
  return 1.-smoothstep(.35,.485,max(edge.x,edge.y));
}
// Trace a broad cone. Near hits have sharper edges than distant ones.
// Return occlusion by walls and foliage separately for different tints.
vec2 localBlock(vec3 p,vec3 ray){
  if (localBox.w==0. || ray.y<-.38 || ray.y>.96) return vec2(0.);
  vec2 uv=(p.xz-localBox.xz)*localBox.w;
  float fade=localFade(uv);
  if (fade<=0.) return vec2(0.);
  vec2 hit=vec2(0.);
  float travel=1.85;
  for (int i=0;i<9;i++){
    vec2 q=uv+ray.xz*(localBox.w*travel);
    vec4 t=textureLod(localHeights,q,max(0.,float(i)*.32-.7));
    vec3 h=t.rgb/max(.002,t.a);
    float y=p.y-localBox.y+ray.y*travel;
    float span=min(h.r-y,y-h.g);
    float weight=smoothstep(-.8,.9,span)*smoothstep(.06,.74,t.a)*localFade(q);
    hit=max(hit,weight*vec2(1.-h.b,h.b));
    travel*=1.54;
  }
  return hit*fade;
}
vec3 localTint(vec2 hit){
  return mix(mix(vec3(1.),vec3(.105,.19,.105),hit.y*(.29+.71*localLeaves)),vec3(.22,.21,.20),hit.x);
}
`,ke=`
float bHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}`,Mt=`
${ke}
// Value noise from one bilinear fetch of a table of random bytes.
uniform sampler2D uBldgNoise;
float bNoise(vec2 p) {
  vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return textureLod(uBldgNoise,(i+f+.5)/256.,0.).r;
}
// Box filtered band [a,b].
float bBand(float x,float a,float b,float w) {
  w=max(w,1e-5);
  return clamp((x-a)/w+.5,0.,1.)-clamp((x-b)/w+.5,0.,1.);
}
// Filtered periodic line: 1 inside width t of each integer boundary.
float bLine(float x,float t,float w) {
  float s=fract(x+.5)-.5;
  return mix(bBand(s,-t*.5,t*.5,w),t,smoothstep(.35,.75,w));
}
// Filtered band [a,b] of a unit period; stays alias free while it fades to its mean.
float bStripe(float x,float a,float b,float w) {
  float f=fract(x);
  float c=bBand(f,a,b,w)+bBand(f,a-1.,b-1.,w)+bBand(f,a+1.,b+1.,w);
  return mix(c,b-a,smoothstep(.35,.8,w));
}
// Stable per-pixel threshold for distance dithering.
float bDither(vec2 p) {return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
`,At=`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
`,Lt=`vWPos=(modelMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*objectNormal);
vTone=color*color;
`;let O=null;function St(){if(O)return O;const e=new Uint8Array(256*256);let t=2654435769;for(let a=0;a<e.length;a++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825)+1831565813|0,e[a]=(t^t>>>15)>>>0&255;return O=new xe(e,256,256,tt),O.wrapS=O.wrapT=at,O.magFilter=O.minFilter=le,O.needsUpdate=!0,O}const Tt=`
uniform float uHour;
float tenantLight(float tenant,bool home) {
  float start=(home?5.4:6.)+tenant*2.2;
  float end=(home?21.:17.)+tenant*(home?2.8:5.);
  return smoothstep(start-.18,start+.18,uHour)*(1.-smoothstep(end-.18,end+.18,uHour));
}
`,oa=`
void shadeReveal(inout vec3 albedo,vec2 front,vec2 back,vec2 lo,vec2 hi) {
  vec2 over=back-clamp(back,lo,hi);
  vec2 fraction=abs(over)/max(abs(back-front),vec2(.00001));
  float inner=1.-clamp(max(fraction.x,fraction.y),0.,1.);
  vec2 side=fraction.x>fraction.y?vec2(-sign(over.x),0.):vec2(0.,-sign(over.y));
  gNm=normalize(vec3(side,.17));
  float contact=smoothstep(.52,1.,inner);
  albedo*=(.96+.12*side.y)*(1.-.16*contact);
  gAO=.92-.24*inner-.12*contact;
  gSun=1.-.36*contact;
}
`,na=`
float wallWeather(float field,float streak,float foot,float head,float px) {
  float rain=smoothstep(.48,.91,streak)*(1.-smoothstep(.18,.65,px));
  float splash=1.-smoothstep(.02,.43+.47*field,foot);
  float drip=1.-smoothstep(.04,1.15+1.8*field,head);
  return 1.014+(field-.5)*.22-rain*(.051+.105*drip)-splash*(.10+.085*rain);
}
`,Ft=`
float shopTrade(float id) {return bHash(vec2(mod(id,256.),71.));}
float shopLight(float id,float trade) {
  float shift=id>=256.?tenantLight(trade,true):tenantLight(.36+.64*trade,false);
  return mix(.07+.17*step(.74,trade),.89,shift);
}
`;function sa(e,{vertexPars:t="",vertexMain:a="",pars:o="",surface:s,afterLights:r="",options:n={},uniforms:f={}}){const c=new et({vertexColors:!0,roughness:1,metalness:0,...n});c.name=e,c.onBeforeCompile=i=>{Object.assign(i.uniforms,f,Z,{uBldgNoise:{value:St()}}),i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
`+At+t).replace("#include <color_vertex>","").replace("#include <color_pars_vertex>","").replace("#include <begin_vertex>",`#include <begin_vertex>
`+Lt+a),i.fragmentShader=i.fragmentShader.replace("#include <color_pars_fragment>",`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
${Mt}`).replace("#include <lights_pars_begin>",`#include <lights_pars_begin>
${o}`).replace("#include <color_fragment>",`
gRough=.8;gMetal=0.;gAO=1.;gSun=1.;gF0=.04;gEmissive=vec3(0.);gNm=vec3(0.,0.,1.);
gN=normalize(vWNrm);
#ifdef DOUBLE_SIDED
if (!gl_FrontFacing) gN=-gN;
#endif
gT=abs(gN.y)>.97?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),gN));
gB=cross(gN,gT);
diffuseColor.rgb=vTone;
${s}`).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRough;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMetal;").replace("#include <normal_fragment_maps>","normal=normalize((viewMatrix*vec4(normalize(gT*gNm.x+gB*gNm.y+gN*gNm.z),0.)).xyz);").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gEmissive;").replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
material.specularColor=vec3(gF0);
material.specularColorBlended=mix(vec3(gF0),diffuseColor.rgb,metalnessFactor);`).replace("#include <lights_fragment_maps>",`if (gRough>.45 && gMetal<.3) {
#if defined( RE_IndirectSpecular )
  radiance+=irradiance*RECIPROCAL_PI;
#endif
} else {
#include <lights_fragment_maps>
}`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
reflectedLight.directDiffuse*=gSun;reflectedLight.directSpecular*=gSun;
reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO;
${r}`)},Ke(c,e==="roof"||e==="far"?"roof":/^(trim|detail|prop)/.test(e)?"thing":"wall");const A="bldg-"+e+"-7";return c.customProgramCacheKey=()=>A,c}const ra=`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`,J=896,W=896,re=16,$=512,ye=W+$,ve=(J-$)/2,Re=Array.from({length:8},()=>{const e=new ot(16777215,1,.01,.01);return e.name="uniform carrier",e}),D=Re.map(e=>e.color),_t={value:null},Et=`
// Returns cover and ceiling height. Edges soften over one texel, then fade out at the rim of the map.
vec2 ceilingAt(sampler2D atlas,vec3 origin,vec2 point){
  vec2 at=point-origin.xy-${ve.toFixed(1)};
  float edge=max(abs(at.x-${$/2}.),abs(at.y-${$/2}.));
  if(edge>=${($*.48).toFixed(1)}) return vec2(0.);
  vec2 s=textureLod(atlas,(at+vec2(0.,${W}.))/vec2(${W}.,${ye}.),0.).rg;
  float cover=smoothstep(.15,.75,s.r)*(1.-smoothstep(${($*.38).toFixed(1)},${($*.48).toFixed(1)},edge));
  return vec2(cover,s.g/max(s.r,.05)-512.+origin.z);
}`,ze=.12;function kt(e,t,a=new Float32Array(9),o=0){const{x:s,z:r,ux:n,uz:f,reach:c}=t,A=t.lensY??t.y-(t.high??2.6)+.82;if(a.fill(c,o,o+9),!e?.colliders)return a;const i=c*.5;for(const l of e.colliders(s+n*i,r+f*i,i*1.17,!0)){if(l.gone||l.type!=="prism"||l.material==="glass"||l.y0>A||l.y1<A||!(l.kind==="building"||l.kind==="wall"||l.kind==="poolwall"))continue;const v=l.ring;for(let x=0,u=v.length-1;x<v.length;u=x++){const R=v[u],y=v[x],F=R[0]-s,L=R[1]-r,m=y[0]-R[0],b=y[1]-R[1],z=F*n+L*f,S=F*f-L*n,d=m*n+b*f,E=m*f-b*n;if(!(Math.max(z,z+d)<0||Math.min(z,z+d)>c||Math.min(S,S+E)>c*.3||Math.max(S,S+E)<-c*.3))for(let T=0;T<9;T++){const N=(T-4)*ze,B=(z*N-S)/(E-d*N);if(!(B>=0&&B<=1))continue;const w=z+d*B;w>=0&&w<a[o+T]&&(a[o+T]=w)}}}return a}const Rt=`
${ke}
${Tt}
${Ft}
in vec3 position;
in vec4 place;in vec4 tone;in vec4 aim;
in vec4 stopsA;in vec4 stopsB;
flat out vec4 vStopsA;flat out vec4 vStopsB;
uniform vec3 field;uniform float night;
out vec2 vAt;out vec4 vTone;flat out vec4 vPlace;flat out vec4 vAim;
void main() {
  vTone=vec4(tone.rgb*night,tone.a);vPlace=place;vAim=aim;
  // The store's own window shader sets its hours. The first unused
  // beam-stop component carries the same suite number for these cards.
  if (aim.z>3.5) {
    float k=shopLight(stopsA.x,shopTrade(stopsA.x));
    if (aim.z>4.5) k=mix(.38,.93,tenantLight(shopTrade(stopsA.x),true));
    vTone.rgb*=k;
  }
  vStopsA=stopsA;vStopsB=stopsB;
  vec2 q=position.xz*2.;
  // A beam's card runs from the bumper forward; a lamp's is centred beneath it; an aimed lamp's about where it is aimed.
  vec2 at=aim.z>1.5?aim.xy*aim.w+q*place.w:aim.z>0.?vec2(aim.y,-aim.x)*q.x*place.w*.3+aim.xy*(q.y*.5+.5)*place.w:q*place.w;
  vAt=place.xz+at;
  gl_Position=vec4((vAt-field.xy)/${J.toFixed(1)}*2.-1.,0.,1.);
}`,zt=`
precision highp float;
in vec2 vAt;in vec4 vTone;flat in vec4 vPlace;flat in vec4 vAim;
flat in vec4 vStopsA;flat in vec4 vStopsB;
float stopAt(int i){return i==0?vAim.w:i<=4?vStopsA[i-1]:vStopsB[i-5];}
uniform vec3 field;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {
  vec2 to=vPlace.xz-vAt;
  float d=length(to),w;
  if (vAim.z>1.5) {
    // Aimed: brightest where it is pointed, long ahead, short behind, and a little spill at the foot of the pole.
    float s=dot(-to,vAim.xy),x=dot(-to,vec2(vAim.y,-vAim.x)),t=vAim.w,q=distance(vAt,vPlace.xz+vAim.xy*t)/vPlace.w;
    if (q>=1.) discard;
    float along=s>t?max(vPlace.w*.55,t*.6):max(vPlace.w*.28,t*.6),across=vPlace.w*.49+max(0.,s)*.3;
    q=1.-q*q;
    vec2 delta=vec2((s-t)/along,x/across);
    w=(exp(-dot(delta,delta))+.12*exp(-d*d/(vTone.w*vTone.w*.4)))*q*q;
    // A wall fixture has no rear lobe. Fade over one texel at the threshold.
    if (vAim.z>2.5) w*=smoothstep(-.65,.35,s);
  } else if (vAim.z>0.) {
    // Two overlapping lobes, brightest some metres out, under the dipped cut-off. Never narrower than the map can hold.
    float s=dot(-to,vAim.xy)/vPlace.w,x=dot(-to,vec2(vAim.y,-vAim.x));
    if (s<0. || s>1.) discard;
    float wide=1.4+s*5.2;
    vec2 lobes=(x+vec2(-.65,.65))/wide;
    vec2 light=exp(-lobes*lobes);
    w=(light.x+light.y)*.5*smoothstep(.01,.13,s)*pow(1.-s,1.5)*1.25;
    // Keep the wall lit. Blend visibility (not range) at the edges of doorways.
    float ahead=s*vPlace.w,ray=clamp(4.+x/(max(.1,ahead)*${ze}),0.,7.999);
    int i=int(ray);
    vec2 blocked=smoothstep(vec2(.22),vec2(1.05),ahead-vec2(stopAt(i),stopAt(i+1)));
    w*=1.-mix(blocked.x,blocked.y,fract(ray));
  } else {
    float q=d/vPlace.w;
    if (q>=1.) discard;
    // Falls as the square of the distance to the lens, windowed to end softly.
    float e=d/vTone.w;
    q=1.-q*q;
    w=q*q/(1.+e*e*(.55+.3*e));
  }
  float l=(vTone.r+vTone.g+vTone.b)/3.*w;
  outA=vec4(vTone.rgb*w,l*(vPlace.y-field.z));
  outB=vec4(to/max(d,.01)*l,d*l,l*vTone.w);
}`;function ia({renderer:e,scene:t,world:a}){const o=new nt(W,ye,{count:2,type:st,depthBuffer:!1,minFilter:le,magFilter:le,generateMipmaps:!1});ne.LTC_FLOAT_1=ne.LTC_HALF_1=o.textures[0],_t.value=o.textures[0],ne.LTC_FLOAT_2=ne.LTC_HALF_2=o.textures[1],t.add(...Re);const s={field:{value:new mt},night:k.uNight,uHour:k.uHour},r=new rt().copy(new it(1,1).rotateX(-Math.PI/2)),n=new lt({glslVersion:dt,vertexShader:Rt,fragmentShader:zt,uniforms:s,depthTest:!1,depthWrite:!1,side:ut,blending:ft,blendEquation:ct,blendSrc:se,blendDst:se,blendSrcAlpha:se,blendDstAlpha:se,transparent:!0}),f=new ht(r,n),c=new pt,A=new vt(-1,1,1,-1,0,1);f.frustumCulled=!1,c.add(f);const i=20;let l=0,v=null,x=null,u=0,R=0,y=!0,F=null;function L(S){if(S<=l)return;l=Math.max(512,S*2);const d=v;v=new Float32Array(l*i),d&&v.set(d),x?.dispose?.(),x=new wt(v,i,1),x.setUsage(xt),["place","tone","aim","stopsA","stopsB"].forEach((E,T)=>r.setAttribute(E,new bt(x,4,T*4)))}L(1);const m=(S,d,E,T,N,B,w,h,M,q,C=0)=>{L(u+1),v.set([S,d,E,T,N[0]*B,N[1]*B,N[2]*B,w,h,M,q,C],u++*i)},b=new gt,z=(S,d,E,T)=>{o.viewport.set(S,d,E,T),o.scissor.set(S,d,E,T),o.scissorTest=!0};return{still(S){u=0;for(const d of S){const E=d.suite!=null?d.lobby?5:4:d.wall?3:d.throw?2:0;m(d.x,d.y,d.z,d.r,d.rgb,d.k,d.high,d.ux??0,d.uz??0,E,d.throw??0),d.suite!=null&&(v[u*i-8]=d.suite)}R=u},set shelter(S){F=S},update(S){const d=k.uNight.value>.02,E=d||D[6].r>.5||D[5].r>.004||k.uRain.value>0,T=Math.round(S.x/re)*re-J/2,N=Math.round(S.z/re)*re-J/2,B=Math.round(S.y/64)*64;E&&(s.field.value.set(T,N,B),D[2].setRGB(T,N,B));let w=0;if(E&&F&&(z(0,W,$,$),w=F.draw(e,o,T+ve,N+ve,B)?1:0),D[3].setRGB(d?1:0,w,D[3].b),z(0,0,W,W),!d){y||(y=!0,e.setRenderTarget(o),e.clear(),e.setRenderTarget(null));return}y=!1,u=R;for(const _ of k.beams)m(_.x,_.y,_.z,_.reach,_.rgb,_.k,_.high??2.6,_.ux,_.uz,1),kt(a,_,v,u*i-9);for(const _ of k.glows)m(_.x,_.y,_.z,_.r,_.rgb,_.k,_.high??2,0,0,0);r.instanceCount=u,x.clearUpdateRanges(),x.addUpdateRange(0,u*i),x.needsUpdate=!0;const{autoClear:h,toneMapping:M}=e,q=e.shadowMap.autoUpdate,C=e.getClearAlpha();e.getClearColor(b),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0),e.setRenderTarget(o),e.render(c,A),e.setRenderTarget(null),e.setClearColor(b,C),Object.assign(e,{autoClear:h,toneMapping:M}),e.shadowMap.autoUpdate=q}}}const la=`
#if NUM_RECT_AREA_LIGHTS > 3
  ${Et}
  float lampFilm = 0.0;
  vec3 lampLight( vec3 viewPoint, vec3 n, vec3 albedo ) {
    vec3 p = ( vec4( viewPoint, 0.0 ) * viewMatrix ).xyz + cameraPosition;
    vec2 at = ( p.xz - rectAreaLights[ 2 ].color.xy ) * ${(1/J).toFixed(9)}, q = abs( at * 2.0 - 1.0 );
    float rim = 1.0 - smoothstep( .78, .97, max( q.x, q.y ) );
    if ( rim <= 0.0 ) return vec3( 0.0 );
    at.y *= ${(W/ye).toFixed(9)};
    vec4 a = textureLod( ltc_1, at, 0.0 );
    float l = ( a.r + a.g + a.b ) / 3.0;
    if ( l < .0015 ) return vec3( 0.0 );
    vec4 b = textureLod( ltc_2, at, 0.0 ) / l;
    vec3 wn = ( vec4( n, 0.0 ) * viewMatrix ).xyz;
    float above = a.a / l + rectAreaLights[ 2 ].color.z - p.y;
    // Lamps are cut off upward: what stands higher than the lens gets none of it.
    // Nor what lies well below the ground the lamps stand on: the road under a bridge, the floor under a deck lamp.
    float high = b.w;
    float under = smoothstep( -.5, .7, above ) * ( 1.0 - smoothstep( 17.0, 25.0, above ) ) * ( 1.0 - smoothstep( high + 1.8, high + 4.5, above ) );
    if ( rectAreaLights[3].color.y > .5 && above > .5 ) {
      vec2 roof = ceilingAt(ltc_1, rectAreaLights[2].color, p.xz);
      under *= 1. - roof.x * smoothstep(.15,.7,roof.y-p.y) * smoothstep(.3,1.,p.y+above-roof.y);
    }
    vec3 to = normalize( vec3( b.x * b.z, max( above, .5 ), b.y * b.z ) );
    // Where pools pile up (a lit field, a lot under many heads) the eye takes them in as a film does: a soft shoulder, never white, the hue kept.
    float most = max( a.r, max( a.g, a.b ) ), over = max( 0.0, most - .7 );
    a.rgb *= ( .7 + over / ( 1.0 + over * .9 ) ) / max( most, .7 );
    // A small bounce off the pavement picks out curb faces and people under a lamp.
    // Keep the pool underfoot unchanged and limit headlight glare on walls.
    float wrap = .16 + .09 * ( 1.0 - abs( wn.y ) );
    float diffuse = max( 0.0, mix( dot( wn, to ), 1.0, wrap ) ) / max( .41, to.y * .84 + .16 );
    // Stretched wet highlights follow the field's weighted bearing. Use the receiver's
    // perturbed normal and leave the specular term off protected and snow-covered paving.
    float streak = 0.;
    if (lampFilm > .004) {
      vec3 reflected = reflect(normalize(p-cameraPosition),wn);
      float along = clamp(dot(reflected,to),0.,1.);
      // Slopes aligned with the eye admit a longer range of angles.
      // Keep the cross-street lobe tight so the pool breaks into streaks.
      float side = reflected.x*to.z-reflected.z*to.x;
      float core = clamp(along-.68*side*side,0.,1.);
      streak = lampFilm * smoothstep(.65,.95,wn.y) * (.049*pow(along,11.)+.37*pow(core,47.));
    }
    // The film reflects the source before the light reaches the asphalt.
    return a.rgb * rim * under * (diffuse * albedo + streak);
  }
#endif
`,H=(e,t=0,a=1)=>Math.max(t,Math.min(a,e)),g=(e,t,a)=>{const o=H((a-e)/(t-e));return o*o*(3-2*o)},p=365,Be=4.6,Ne=e=>Math.exp(-e*e/2)/2.5066,qe=e=>{const t=1/(1+.2316419*Math.abs(e)),a=Ne(e)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return e>0?1-a:a},ge=(e,t=0,a=Be)=>{const o=(e-t)/a;return a*(Ne(o)+o*qe(o))},Bt=e=>e>40.4?-124.1:e>34.5?-120.6-(e-34.5)*.6:-117.3-(e-32.5)*1.6,Nt=e=>e>41?-70.2+(e-41)*.6:e>35?-75.6+(e-35)*.9:e>30.5?-81.2+(e-30.5)*1.2:-80.1;function Le(e,t,a=0){const o=Math.cos(e*Math.PI/180),s=Math.max(0,(t-Bt(e))*o),r=Math.max(0,(Nt(e)-t)*o),n=Math.exp(-((s/3)**1.8)),f=Math.exp(-((r/1.5)**1.4)),c=g(0,3,s)*g(-102,-106,t),A=c*g(37,33.6,e),i=g(40.5,44,e),l=25.4-.8*(e-25.6)-.22*Math.max(0,e-43),v=17.2-.45*(e-34),x=l*(1-n)+v*n+c*2.6+A*2.6*(1-g(900,2100,a)*1.4)-f*i*2-a*(.0044+.0012*g(1500,2800,a)),u=(4.9+Math.max(0,e-25.4)*.62-f*(.6+2.6*g(30,40,e))+A*1.5-Math.min(2.6,a*8e-4))*(1-n)+(3.4+Math.max(0,e-33)*.21)*n;return{lat:e,lon:t,height:a,mean:x,swing:Math.max(2.2,u),late:30+n*18+f*6,rain:(1.15+.95*g(-96,-84,t)+.8*f+3.2*n*g(34,44,e)-.4*c)*(1+1.1*g(1500,3e3,a)*c)}}const V=(e,t)=>e.mean+e.swing*Math.cos((t-172-e.late)/p*2*Math.PI),qt=e=>23.44*Math.sin(2*Math.PI*(e*p-80)/p)*Math.PI/180;function Pt(e,t){const a=e*Math.PI/180;return 24/Math.PI*Math.acos(H(-Math.tan(a)*Math.tan(qt(t)),-1,1))}const Ct=5.5,ue=500,me=-1500,de=17;function ie(e,t){const a=new Float32Array(p),o=[];let s=0;for(let r=-t;r<=t;r+=3){const n=Math.exp(-r*r*3.1/(t*t));o.push(n),s+=n}for(let r=0;r<p;r++){let n=0;for(let f=0;f<o.length;f++)n+=e[(r-t+f*3+p)%p]*o[f];a[r]=n/s}return a}function Se(e){const t=new Float32Array(p),a=new Float32Array(p);let o=0;for(let s=0;s<p*2;s++){const r=V(e,s%p),n=e.rain*qe((1.6-r)/Be),f=2.5*ge(r,1.2,4);o=Math.max(0,o+n-f),t[s%p]=o,a[s%p]=Math.max(1-Math.exp(-o/Ct),n/(n+f*.62+.02)*g(.15,.5,n)*.8)}return{swe:t,cover:ie(a,30)}}const he=e=>g(.04,.93,1/(1+Math.exp(-e))),Dt=130,Te=e=>{const t=H(e,.0025,.9975);return Math.log(t/(1-t))};function Pe(e,t,a=0){const o=Le(e,t,a),s=[],r=h=>(h%p+p)%p,n=196;for(let h=0;h<de;h++)s.push(Se(Le(e,t,a+me+h*ue)).cover);const f=Se(o),c=new Float32Array(p),A=new Float32Array(p),i=new Float32Array(p),l=new Float32Array(p);let v=0,x=0,u=0;for(let h=0;h<p*2;h++){const M=V(o,h%p);v=Math.max(0,v+Math.max(-9,-M-.6)*(M<0?1:2.3)),c[h%p]=.022*Math.sqrt(v),A[h%p]=g(.015,.16,c[h%p])}const R=ie(c,18),y=ie(A,21),F=g(0,6,o.mean-o.swing)*g(23,26.5,o.mean+o.swing),L=new Float32Array(p);let m=0,b=0;for(let h=0;h<p*2;h++){const M=V(o,h%p);m=H(m+.1*g(1.5,-3,M)-.06*g(3.5,8,M)),b=H(b+.1*g(13,8,M)-.05*g(15,19,M)),L[h%p]=m*(1-F)+b*F}const z=ie(L,15);for(let h=0;h<p;h++)x+=ge(V(o,h),5),i[h]=x;const S=H(x/1700,.22,1),d=Math.min(20,o.mean+o.swing-1);for(let h=0;h<p;h++){const M=(n+h)%p,q=V(o,M);h<250&&(u+=ge(d-q,0)*g(14,11.6,Pt(e,M/p))*(1+.5*g(8,2,q))),l[M]=u}const E=o.mean-o.swing,T=g(8.5,14,E),N=g(8,14,E),B=g(-102,-105,t)*g(-118.5,-116.5,t)*g(37.5,36,e)*(1-g(1600,2300,a)),w=(h,M)=>{const q=r(M),C=Math.floor(q),_=q-C,Q=h[(C+1)%p];return C===n-1||C===p-1&&h===i?h[C]:h[C]*(1-_)+Q*_};return{climate:o,coldest:E,keep:T,mild:N,at(h){const M=r(h*p),q=V(o,M),C=w(f.swe,M),_=w(f.cover,M),Q=M>=n,He=w(i,M)/S,ee=w(l,M),X=(I,oe)=>Q?0:g(I,oe,He),$e=1-g(205,520,ee)*(1-X(170,430))*(1-T),Ue=g(45,318,ee)*(1-X(45,175))*(1-N*.8)*(1-B*.4),We=X(90,240)*(Q?0:1-X(280,500))*(1-T*.85)*(1-B*.5),Ge=g(120,420,ee)*(1-.3*g(500,1100,ee))*(1-X(0,150))*(1-T)*(1-B*.6),ce=I=>w(s[I],M);let fe=a+me+(de-1)*ue;for(let I=1;I<de;I++)if(ce(I)>.5){const oe=ce(I-1);fe=a+me+(I-1+H((.5-oe)/Math.max(1e-4,ce(I)-oe)))*ue;break}const j=fe-a,te=Te(_),Me=Math.max(fe,a+500),Ae=H(-te*j/(j*j+3600)+.004*3600/(j*j+3600),0,.02)*(1-g(300,900,Math.abs(j))),ae=he(te),je=w(R,M),Ve=w(z,M),Xe=Math.max(0,he(Te(w(f.cover,M-5)))-ae),Ze=H(g(.01,.9,ae)*(.1+.9*g(-9,2,q))+.75*Xe*g(-2,4,q));return{phase:h,day:M,tempC:q,snow:ae,snowDepth:C*.0042+ae*.04,snowBase:te,snowSlope:Ae,snowLine:Me,autumn:Ue,leaf:$e,bloom:We,litter:Ge,dormant:Ve,hills:he(Math.max(te+Ae*300,(a+(t<-102?2e3:400)-Me)/Dt)),ice:w(y,M),iceDepth:je,wet:Ze,cold:g(3,-2,q)}}}}const Ce=["January","February","March","April","May","June","July","August","September","October","November","December"],we=[0,31,59,90,120,151,181,212,243,273,304,334,365];function De(e){const t=(e%1+1)%1*p;let a=0;for(;a<11&&we[a+1]<=t;)a++;return{index:a,name:Ce[a],day:Math.floor(t-we[a])+1}}function Ie(e){const t=(e%1+1)%1*p;return t<35?"Midwinter":t<60?"Late winter":t<91?"Early spring":t<121?"Spring":t<152?"Late spring":t<181?"Early summer":t<213?"Midsummer":t<244?"Late summer":t<273?"Early autumn":t<304?"Autumn":t<335?"Late autumn":t<355?"Early winter":"Midwinter"}const Fe={winter:.055,spring:.345,summer:.54,autumn:.78,fall:.78};function ca(e){if(e==null||e==="")return null;const t=String(e).toLowerCase(),a=Number(t);if(Number.isFinite(a))return(a%1+1)%1;if(t in Fe)return Fe[t];const o=Ce.findIndex(s=>s.toLowerCase().startsWith(t.slice(0,3)));return o<0?null:(we[o]+15)/p}const It=.54;let Y=Pe(45,-93,260),_e="",G=It;const Ot=(e,t,a)=>{const o=Math.max(0,Math.min(1,(a-e)/(t-e)));return o*o*(3-2*o)};function fa(e,t,a=0){const o=`${e.toFixed(2)},${t.toFixed(2)},${Math.round(a/20)}`;return o!==_e&&(_e=o,Y=Pe(e,t,a)),Ht(G)}function Ht(e){G=(e%1+1)%1;const t=Y.at(G),a=De(G),o=Y.climate;return Ee(t)||Ye(),k.uSnow.value=t.snow,k.uAutumn.value=t.autumn,k.uLeaf.value=t.leaf,k.uIce.value=t.ice,k.uBloom.value=t.bloom,k.uDormant.value=t.dormant,k.uLitter.value=t.litter,Object.assign(k.season,{phase:G,month:a.index,label:`${a.name} ${a.day}`,name:Ie(G),tempC:t.tempC,height:o.height,rain:o.rain,snowDepth:t.snowDepth,ice:t.iceDepth,snowy:t.snow,warm:Y.keep}),D[4].setRGB(t.snowBase,t.snowSlope,o.height),k.season.lon=o.lon,k.season.thaw=t.wet,D[5].g=t.autumn,D[5].b=t.litter,$t(),D[6].setRGB(Math.max(t.snow,t.hills)>.002?1:0,t.snowLine,t.ice),D[7].setRGB(1-Ot(13,18,t.tempC),t.iceDepth,t.dormant),t}const ua=()=>G;function $t(){D[5].r=k.uWet.value=k.season.thaw+(1-k.season.thaw)*k.weather.film}const ma=e=>Ee(Y.at((e%1+1)%1)),da=e=>{const t=De(e);return{name:Ie(e),month:t.name,day:t.day}},Ut={pond:1.15,lake:1,river:.34,stream:.55,canal:.8,bay:.5,ocean:0,pool:1.1,basin:1.15},ha=[.8,1.15,1,.34,.55,.8,.5,0,1.1,1.15];function Wt(e,t=20,a=2,o=k.season){const s=Ut[e]??.8;return Math.max(0,(o.ice??0)*s*(1+.12*Math.exp(-Math.max(0,t)/9))-.05*(1-Math.exp(-Math.max(0,t)/30))*Math.min(1.4,a/3)*(s<1?1.6:1))}function Gt(e,t,a){let o=!1;for(let s=0,r=a.length-1;s<a.length;r=s++){const n=a[s],f=a[r],c=n[0],A=n[1],i=f[0],l=f[1];A>t!=l>t&&e<(i-c)*(t-A)/(l-A)+c&&(o=!o)}return o}const jt=1.6,Vt=.015;function Xt(e,[t,a],o,s){if(!e?.level)return null;const{size:r,step:n,level:f,shore:c,kind:A,flow:i,names:l}=e,v=Math.max(0,Math.min(r-1.0001,(o-t)/n)),x=Math.max(0,Math.min(r-1.0001,(s-a)/n)),u=Math.floor(v),R=Math.floor(x),y=v-u,F=x-R,L=R*r+u,m=[L,L+1,L+r,L+r+1],b=[(1-y)*(1-F),y*(1-F),(1-y)*F,y*F];let z=0,S=0,d=0,E=0,T=0,N=0,B=0;for(let w=0;w<4;w++)z+=c[m[w]]*b[w],Number.isNaN(f[m[w]])||(S+=f[m[w]]*b[w],d+=b[w]),E+=i[m[w]*2]*b[w],T+=i[m[w]*2+1]*b[w],A[m[w]]&&b[w]>B&&(B=b[w],N=A[m[w]]);return d<1e-5?null:{y:S/d,distance:z/10,kind:l[N]??"pond",flowX:E/40,flowZ:T/40}}function Oe(e,t,a){for(const o of e?.pools??[])if(t>=o.box[0]&&t<=o.box[2]&&a>=o.box[1]&&a<=o.box[3]&&Gt(t,a,o.ring))return o;return null}function pa(e){return{waterAt(t,a){const o=e.tileAt(t,a),s=o?.meta.waterBodies;if(!s)return null;const r=Oe(s,t,a)??Zt(e,o,t,a);if(r){const i=e.groundAt(t,a,r.y-.45);return{y:r.y,depth:Math.max(.05,i?Math.min(r.depth+.4,r.y-i.y):r.depth),kind:"pool",flowX:0,flowZ:0,pool:!0}}const n=Xt(s,o.bounds,t,a);if(!n||n.distance>jt)return null;const f=e.groundAt(t,a,n.y-.5),c=f?n.y-f.y:0;if(c<Vt)return null;const A=Math.max(0,Wt(n.kind,-n.distance,c)-Math.hypot(n.flowX,n.flowZ)*.3);return{y:n.y,depth:c,kind:n.kind,flowX:n.flowX,flowZ:n.flowZ,pool:!1,ice:A}}}}function Zt(e,t,a,o){const[s,r,n,f]=t.bounds,c=24;if(a-s>c&&n-a>c&&o-r>c&&f-o>c)return null;for(const[A,i]of[[-c,0],[c,0],[0,-c],[0,c]]){const l=e.tileAt(a+A,o+i);if(!l||l===t)continue;const v=Oe(l.meta.waterBodies,a,o);if(v)return v}return null}export{ha as F,aa as L,oa as R,Et as S,na as W,Xt as a,da as b,D as c,Ht as d,It as e,ta as f,ua as g,ma as h,Wt as i,fa as j,la as k,Z as l,qt as m,sa as n,ra as o,ca as p,Tt as q,Ft as r,_t as s,$ as t,$t as u,ia as v,J as w,pa as x};
