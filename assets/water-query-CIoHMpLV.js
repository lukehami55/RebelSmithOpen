import{i as Ke}from"./geometry-CVbISfgX.js";import{e as R}from"./environment-Cx2QV0hX.js";import{U as se}from"./three.module-PmlRc11C.js";import{s as Ye,d as ke,g as Je}from"./season-shade-BurGkFlj.js";import{aT as be,b0 as Qe,y as et,H as ce,c as tt,aK as at,R as ot,bU as nt,bu as st,aO as rt,I as it,P as lt,br as ct,bV as re,bB as ft,bC as ut,D as dt,V as mt,bs as ht,M as pt,bj as vt,a5 as gt,C as wt,bR as xt,aZ as bt,ab as yt}from"./three.core-BDfypNqH.js";const C=256,W=.75,j=C*W,ve=(e,t,a)=>{const[o,s,r,n]=e.bounds;return r>=t-28&&n>=a-28&&o<=t+j+28&&s<=a+j+28},ye=new be(new Uint8Array(4),1,1);ye.needsUpdate=!0;const J={localHeights:{value:ye},localBox:{value:new Qe},localLeaves:R.uLeaf};function Mt(e,t,a,o,s){e.fill(0);const r=f=>Math.min(255,Math.max(0,Math.round(f-o))),n=[];for(const f of t){if(!f.shown||!ve(f,a,s))continue;const c=f.meta?.vegetation?.list;let E=0;for(const i of f.colliders??[])if(i.kind==="tree"){const l=c?.[E++];if(!l||i.gone||l.gone||l.x!==i.x||l.z!==i.z||l.h<2)continue;const u=(l.x-a)/W-.5,x=(l.z-s)/W-.5,d=Math.min(14,l.r)/W;if(u+d<0||u-d>=C||x+d<0||x-d>=C||!(d>0))continue;const k=i.y0+.5;for(let T=Math.max(0,Math.ceil(x-d));T<=Math.min(C-1,x+d);T++)for(let L=Math.max(0,Math.ceil(u-d));L<=Math.min(C-1,u+d);L++){const _=((L-u)**2+(T-x)**2)/(d*d);if(_>1)continue;const M=(T*C+L)*4,w=Math.sqrt(1-_),y=r(k+l.h*(.63+.37*w));e[M+3]&&(!e[M+2]||e[M]>=y)||(e[M]=y,e[M+1]=r(k+l.h*(.63-.38*w)),e[M+2]=255,e[M+3]=255)}}else if(i.kind==="building"&&i.ring&&!i.gone&&!i.standin&&i.y1>o&&i.y1-i.y0>1){const l=i.box;if(l&&(l[2]<a||l[0]>=a+j||l[3]<s||l[1]>=s+j))continue;const u=i.ring,x=r(i.y1),d=r(i.y0);let k=l?.[1]??1/0,T=l?.[3]??-1/0;if(!l)for(const L of u)k=Math.min(k,L[1]),T=Math.max(T,L[1]);for(let L=Math.max(0,Math.ceil((k-s)/W-.5));L<C&&s+(L+.5)*W<T;L++){let _=0;const M=s+(L+.5)*W;for(let w=0,y=u[u.length-1];w<u.length;y=u[w++]){const S=u[w];y[1]>M!=S[1]>M&&(n[_++]=(y[0]+(M-y[1])*(S[0]-y[0])/(S[1]-y[1])-a)/W-.5)}if(_>2)n.length=_,n.sort((w,y)=>w-y);else if(_===2&&n[0]>n[1]){const w=n[1];n[1]=n[0],n[0]=w}for(let w=1;w<_;w+=2)for(let y=Math.max(0,Math.ceil(n[w-1]));y<C&&y<n[w];y++){const S=(L*C+y)*4,A=e[S+3]&&!e[S+2];e[S]=A?Math.max(e[S],x):x,e[S+1]=A?Math.min(e[S+1],d):d,e[S+2]=0,e[S+3]=255}}}}}function aa(e,t=!0){const a=J.localBox.value;if(a.set(0,0,0,0),!t)return null;const o=new Uint8Array(C*C*4),s=new be(o,C,C);s.generateMipmaps=!0,s.minFilter=et,s.magFilter=ce,J.localHeights.value=s;let r=!0,n=-1,f=0;const c={updates:0,ms:0,worst:0},E=e.onTile((i,l)=>{(!l||ve(l,a.x,a.z))&&(r=!0)});return{stats:c,update(i){const l=12*Math.round(i.x/12)-j/2,u=12*Math.round(i.z/12)-j/2,x=24*Math.round(i.y/24)-72;let d=0;for(const T of e.tiles.values())T.shown&&ve(T,l,u)&&d++;if(!r&&d===f&&n===e.destroyed?.size&&l===a.x&&x===a.y&&u===a.z)return;f=d;const k=performance.now();r=!1,n=e.destroyed?.size,Mt(o,e.tiles.values(),l,x,u),a.set(l,x,u,1/j),s.needsUpdate=!0,c.updates++,c.ms=performance.now()-k,c.worst=Math.max(c.worst,c.ms)},dispose(){E?.(),s.dispose(),J.localHeights.value===s&&(J.localHeights.value=ye,a.w=0)}}}const oa=`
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
`,Re=`
float bHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}`,At=`
${Re}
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
`,Lt=`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
`,St=`vWPos=(modelMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*objectNormal);
vTone=color*color;
`;let H=null;function Tt(){if(H)return H;const e=new Uint8Array(256*256);let t=2654435769;for(let a=0;a<e.length;a++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825)+1831565813|0,e[a]=(t^t>>>15)>>>0&255;return H=new be(e,256,256,at),H.wrapS=H.wrapT=ot,H.magFilter=H.minFilter=ce,H.needsUpdate=!0,H}const Ft=`
uniform float uHour;
float tenantLight(float tenant,bool home) {
  float start=(home?5.4:6.)+tenant*2.2;
  float end=(home?21.:17.)+tenant*(home?2.8:5.);
  return smoothstep(start-.18,start+.18,uHour)*(1.-smoothstep(end-.18,end+.18,uHour));
}
`,na=`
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
`,sa=`
float wallWeather(float field,float streak,float foot,float head,float px) {
  float rain=smoothstep(.48,.91,streak)*(1.-smoothstep(.18,.65,px));
  float splash=1.-smoothstep(.02,.43+.47*field,foot);
  float drip=1.-smoothstep(.04,1.15+1.8*field,head);
  return 1.014+(field-.5)*.22-rain*(.051+.105*drip)-splash*(.10+.085*rain);
}
`,_t=`
float shopTrade(float id) {return bHash(vec2(mod(id,256.),71.));}
float shopLight(float id,float trade) {
  float shift=id>=256.?tenantLight(trade,true):tenantLight(.36+.64*trade,false);
  return mix(.07+.17*step(.74,trade),.89,shift);
}
`,Et=`
if (vUV2.y<13. && gRough>.45 && uNight<1.) {
  float shade=1.-smoothstep(.01,.25,reflectedLight.directDiffuse.g);
  float bounce=shade*(1.-uNight)*(1.-smoothstep(2.,13.,vUV2.y))*smoothstep(.45,.68,gRough);
  reflectedLight.indirectDiffuse*=1.+bounce*vec3(.17,.105,.038);
}
`;function ra(e,{vertexPars:t="",vertexMain:a="",pars:o="",surface:s,afterLights:r="",options:n={},uniforms:f={}}){const c=new tt({vertexColors:!0,roughness:1,metalness:0,...n});c.name=e,c.onBeforeCompile=i=>{Object.assign(i.uniforms,f,J,{uBldgNoise:{value:Tt()}}),i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
`+Lt+t).replace("#include <color_vertex>","").replace("#include <color_pars_vertex>","").replace("#include <begin_vertex>",`#include <begin_vertex>
`+St+a),i.fragmentShader=i.fragmentShader.replace("#include <color_pars_fragment>",`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
${At}`).replace("#include <lights_pars_begin>",`#include <lights_pars_begin>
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
${e==="wall"||e==="facade"?Et:""}
${r}`)},Ye(c,e==="roof"||e==="far"?"roof":/^(trim|detail|prop)/.test(e)?"thing":"wall");const E="bldg-"+e+"-7";return c.customProgramCacheKey=()=>E,c}const ia=`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`,ee=896,G=896,ie=16,$=512,Me=G+$,ge=(ee-$)/2,ze=Array.from({length:8},()=>{const e=new nt(16777215,1,.01,.01);return e.name="uniform carrier",e}),P=ze.map(e=>e.color),kt={value:null},Rt=`
// Returns cover and ceiling height. Edges soften over one texel, then fade out at the rim of the map.
vec2 ceilingAt(sampler2D atlas,vec3 origin,vec2 point){
  vec2 at=point-origin.xy-${ge.toFixed(1)};
  float edge=max(abs(at.x-${$/2}.),abs(at.y-${$/2}.));
  if(edge>=${($*.48).toFixed(1)}) return vec2(0.);
  vec2 s=textureLod(atlas,(at+vec2(0.,${G}.))/vec2(${G}.,${Me}.),0.).rg;
  // Keep the full bilinear footprint out to the first open texel. A
  // second steep smoothstep here made the bank end in a hard line.
  float cover=s.r*(1.-smoothstep(${($*.38).toFixed(1)},${($*.48).toFixed(1)},edge));
  return vec2(cover,s.g/max(s.r,.05)-512.+origin.z);
}`,Be=.12;function zt(e,t,a=new Float32Array(9),o=0){const{x:s,z:r,ux:n,uz:f,reach:c}=t,E=t.lensY??t.y-(t.high??2.6)+.82;if(a.fill(c,o,o+9),!e?.colliders)return a;const i=c*.5;for(const l of e.colliders(s+n*i,r+f*i,i*1.17,!0)){if(l.gone||l.type!=="prism"||l.material==="glass"||l.y0>E||l.y1<E||!(l.kind==="building"||l.kind==="wall"||l.kind==="poolwall"))continue;const u=l.ring;for(let x=0,d=u.length-1;x<u.length;d=x++){const k=u[d],T=u[x],L=k[0]-s,_=k[1]-r,M=T[0]-k[0],w=T[1]-k[1],y=L*n+_*f,S=L*f-_*n,A=M*n+w*f,m=M*f-w*n;if(!(Math.max(y,y+A)<0||Math.min(y,y+A)>c||Math.min(S,S+m)>c*.3||Math.max(S,S+m)<-c*.3))for(let F=0;F<9;F++){const B=(F-4)*Be,N=(y*B-S)/(m-A*B);if(!(N>=0&&N<=1))continue;const v=y+A*N;v>=0&&v<a[o+F]&&(a[o+F]=v)}}}return a}const Bt=`
${Re}
${Ft}
${_t}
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
  if (aim.z>1.5) {
    // A street arm points *across* the road. Hold the long axis along
    // the kerb and limit spill behind the head. Reuse the unused beam
    // stops for the projection and falloff of each fixed lens.
    bool road=aim.z==2.25;
    if (road) at=vec2(aim.y,-aim.x)*q.x*place.w+aim.xy*(aim.w+q.y*place.w*.68);
    vStopsA.xyz=vec3(road?1./.68:1.,max(place.w*(road?.40:.55),aim.w*.6),max(place.w*(road?.19:.28),aim.w*.6));
  }
  vAt=place.xz+at;
  gl_Position=vec4((vAt-field.xy)/${ee.toFixed(1)}*2.-1.,0.,1.);
}`,Nt=`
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
    float s=dot(-to,vAim.xy),x=dot(-to,vec2(vAim.y,-vAim.x)),t=vAim.w;
    float q=length(vec2((s-t)*vStopsA.x,x))/vPlace.w;
    if (q>=1.) discard;
    float along=s>t?vStopsA.y:vStopsA.z,across=vPlace.w*.49+max(0.,s)*.3;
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
    float ahead=s*vPlace.w,ray=clamp(4.+x/(max(.1,ahead)*${Be}),0.,7.999);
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
}`;function la({renderer:e,scene:t,world:a}){const o=new st(G,Me,{count:2,type:rt,depthBuffer:!1,minFilter:ce,magFilter:ce,generateMipmaps:!1});se.LTC_FLOAT_1=se.LTC_HALF_1=o.textures[0],kt.value=o.textures[0],se.LTC_FLOAT_2=se.LTC_HALF_2=o.textures[1],t.add(...ze);const s={field:{value:new mt},night:R.uNight,uHour:R.uHour},r=new it().copy(new lt(1,1).rotateX(-Math.PI/2)),n=new ct({glslVersion:ht,vertexShader:Bt,fragmentShader:Nt,uniforms:s,depthTest:!1,depthWrite:!1,side:dt,blending:ut,blendEquation:ft,blendSrc:re,blendDst:re,blendSrcAlpha:re,blendDstAlpha:re,transparent:!0}),f=new pt(r,n),c=new vt,E=new gt(-1,1,1,-1,0,1);f.frustumCulled=!1,c.add(f);const i=20;let l=0,u=null,x=null,d=0,k=0,T=!0,L=null,_=!0;function M(A){if(A<=l)return;l=Math.max(512,A*2);const m=u;u=new Float32Array(l*i),m&&u.set(m),x&&r.dispose(),_=!0,x=new xt(u,i,1),x.setUsage(bt),["place","tone","aim","stopsA","stopsB"].forEach((F,B)=>r.setAttribute(F,new yt(x,4,B*4)))}M(1);const w=(A,m,F,B,N,v,h,b,q,D,U=0)=>{M(d+1),u.set([A,m,F,B,N[0]*v,N[1]*v,N[2]*v,h,b,q,D,U],d++*i)},y=new wt,S=(A,m,F,B)=>{o.viewport.set(A,m,F,B),o.scissor.set(A,m,F,B),o.scissorTest=!0};return{still(A){d=0;for(const m of A){const F=m.suite!=null?m.lobby?5:4:m.wall?3:m.road?2.25:m.throw?2:0;w(m.x,m.y,m.z,m.r,m.rgb,m.k,m.high,m.ux??0,m.uz??0,F,m.throw??0),m.suite!=null&&(u[d*i-8]=m.suite)}k=d,_=!0},set shelter(A){L=A},update(A){const m=R.uNight.value>.02,F=m||P[6].r>.5||P[5].r>.004||R.uRain.value>0,B=Math.round(A.x/ie)*ie-ee/2,N=Math.round(A.z/ie)*ie-ee/2,v=Math.round(A.y/64)*64;F&&(s.field.value.set(B,N,v),P[2].setRGB(B,N,v));let h=0;if(F&&L&&(S(0,G,$,$),h=L.draw(e,o,B+ge,N+ge,v)?1:0),P[3].setRGB(m?1:0,h,P[3].b),S(0,0,G,G),!m){T||(T=!0,e.setRenderTarget(o),e.clear(),e.setRenderTarget(null));return}T=!1,d=k;for(const z of R.beams)w(z.x,z.y,z.z,z.reach,z.rgb,z.k,z.high??2.6,z.ux,z.uz,1),zt(a,z,u,d*i-9);for(const z of R.glows)w(z.x,z.y,z.z,z.r,z.rgb,z.k,z.high??2,0,0,0);r.instanceCount=d,f.visible=d>0;const b=_?0:k;d>b&&(x.clearUpdateRanges(),x.addUpdateRange(b*i,(d-b)*i),x.needsUpdate=!0),_=!1;const{autoClear:q,toneMapping:D}=e,U=e.shadowMap.autoUpdate,Z=e.getClearAlpha();e.getClearColor(y),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0),e.setRenderTarget(o),e.render(c,E),e.setRenderTarget(null),e.setClearColor(y,Z),Object.assign(e,{autoClear:q,toneMapping:D}),e.shadowMap.autoUpdate=U}}}const ca=`
#if NUM_RECT_AREA_LIGHTS > 3
  ${Rt}
  float lampFilm = 0.0;
  vec3 lampLight( vec3 viewPoint, vec3 n, vec3 albedo ) {
    vec3 p = ( vec4( viewPoint, 0.0 ) * viewMatrix ).xyz + cameraPosition;
    vec2 at = ( p.xz - rectAreaLights[ 2 ].color.xy ) * ${(1/ee).toFixed(9)}, q = abs( at * 2.0 - 1.0 );
    float rim = 1.0 - smoothstep( .78, .97, max( q.x, q.y ) );
    if ( rim <= 0.0 ) return vec3( 0.0 );
    at.y *= ${(G/Me).toFixed(9)};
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
`,O=(e,t=0,a=1)=>Math.max(t,Math.min(a,e)),g=(e,t,a)=>{const o=O((a-e)/(t-e));return o*o*(3-2*o)},p=365,Ne=4.6,qe=e=>Math.exp(-e*e/2)/2.5066,Ce=e=>{const t=1/(1+.2316419*Math.abs(e)),a=qe(e)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return e>0?1-a:a},we=(e,t=0,a=Ne)=>{const o=(e-t)/a;return a*(qe(o)+o*Ce(o))},qt=e=>e>40.4?-124.1:e>34.5?-120.6-(e-34.5)*.6:-117.3-(e-32.5)*1.6,Ct=e=>e>41?-70.2+(e-41)*.6:e>35?-75.6+(e-35)*.9:e>30.5?-81.2+(e-30.5)*1.2:-80.1;function Se(e,t,a=0){const o=Math.cos(e*Math.PI/180),s=Math.max(0,(t-qt(e))*o),r=Math.max(0,(Ct(e)-t)*o),n=Math.exp(-((s/3)**1.8)),f=Math.exp(-((r/1.5)**1.4)),c=g(0,3,s)*g(-102,-106,t),E=c*g(37,33.6,e),i=g(40.5,44,e),l=25.4-.8*(e-25.6)-.22*Math.max(0,e-43),u=17.2-.45*(e-34),x=l*(1-n)+u*n+c*2.6+E*2.6*(1-g(900,2100,a)*1.4)-f*i*2-a*(.0044+.0012*g(1500,2800,a)),d=(4.9+Math.max(0,e-25.4)*.62-f*(.6+2.6*g(30,40,e))+E*1.5-Math.min(2.6,a*8e-4))*(1-n)+(3.4+Math.max(0,e-33)*.21)*n;return{lat:e,lon:t,height:a,mean:x,swing:Math.max(2.2,d),late:30+n*18+f*6,rain:(1.15+.95*g(-96,-84,t)+.8*f+3.2*n*g(34,44,e)-.4*c)*(1+1.1*g(1500,3e3,a)*c)}}const K=(e,t)=>e.mean+e.swing*Math.cos((t-172-e.late)/p*2*Math.PI),Dt=e=>23.44*Math.sin(2*Math.PI*(e*p-80)/p)*Math.PI/180;function Pt(e,t){const a=e*Math.PI/180;return 24/Math.PI*Math.acos(O(-Math.tan(a)*Math.tan(Dt(t)),-1,1))}const It=5.5,de=500,me=-1500,he=17;function le(e,t){const a=new Float32Array(p),o=[];let s=0;for(let r=-t;r<=t;r+=3){const n=Math.exp(-r*r*3.1/(t*t));o.push(n),s+=n}for(let r=0;r<p;r++){let n=0;for(let f=0;f<o.length;f++)n+=e[(r-t+f*3+p)%p]*o[f];a[r]=n/s}return a}function Te(e){const t=new Float32Array(p),a=new Float32Array(p);let o=0;for(let s=0;s<p*2;s++){const r=K(e,s%p),n=e.rain*Ce((1.6-r)/Ne),f=2.5*we(r,1.2,4);o=Math.max(0,o+n-f),t[s%p]=o,a[s%p]=Math.max(1-Math.exp(-o/It),n/(n+f*.62+.02)*g(.15,.5,n)*.8)}return{swe:t,cover:le(a,30)}}const pe=e=>g(.04,.93,1/(1+Math.exp(-e))),Ht=130,Fe=e=>{const t=O(e,.0025,.9975);return Math.log(t/(1-t))};function De(e,t,a=0){const o=Se(e,t,a),s=[],r=h=>(h%p+p)%p,n=196;for(let h=0;h<he;h++)s.push(Te(Se(e,t,a+me+h*de)).cover);const f=Te(o),c=new Float32Array(p),E=new Float32Array(p),i=new Float32Array(p),l=new Float32Array(p);let u=0,x=0,d=0;for(let h=0;h<p*2;h++){const b=K(o,h%p);u=Math.max(0,u+Math.max(-9,-b-.6)*(b<0?1:2.3)),c[h%p]=.022*Math.sqrt(u),E[h%p]=g(.015,.16,c[h%p])}const k=le(c,18),T=le(E,21),L=g(0,6,o.mean-o.swing)*g(23,26.5,o.mean+o.swing),_=new Float32Array(p);let M=0,w=0;for(let h=0;h<p*2;h++){const b=K(o,h%p);M=O(M+.1*g(1.5,-3,b)-.06*g(3.5,8,b)),w=O(w+.1*g(13,8,b)-.05*g(15,19,b)),_[h%p]=M*(1-L)+w*L}const y=le(_,15);for(let h=0;h<p;h++)x+=we(K(o,h),5),i[h]=x;const S=O(x/1700,.22,1),A=Math.min(20,o.mean+o.swing-1);for(let h=0;h<p;h++){const b=(n+h)%p,q=K(o,b);h<250&&(d+=we(A-q,0)*g(14,11.6,Pt(e,b/p))*(1+.5*g(8,2,q))),l[b]=d}const m=o.mean-o.swing,F=g(8.5,14,m),B=g(8,14,m),N=g(-102,-105,t)*g(-118.5,-116.5,t)*g(37.5,36,e)*(1-g(1600,2300,a)),v=(h,b)=>{const q=r(b),D=Math.floor(q),U=q-D,Z=h[(D+1)%p];return D===n-1||D===p-1&&h===i?h[D]:h[D]*(1-U)+Z*U};return{climate:o,coldest:m,keep:F,mild:B,at(h){const b=r(h*p),q=K(o,b),D=v(f.swe,b),U=v(f.cover,b),Z=b>=n,z=v(i,b)/S,te=v(l,b),Y=(I,ne)=>Z?0:g(I,ne,z),$e=1-g(205,520,te)*(1-Y(170,430))*(1-F),Ue=g(45,318,te)*(1-Y(45,175))*(1-B*.8)*(1-N*.4),We=Y(90,240)*(Z?0:1-Y(280,500))*(1-F*.85)*(1-N*.5),Ge=g(120,420,te)*(1-.3*g(500,1100,te))*(1-Y(0,150))*(1-F)*(1-N*.6),fe=I=>v(s[I],b);let ue=a+me+(he-1)*de;for(let I=1;I<he;I++)if(fe(I)>.5){const ne=fe(I-1);ue=a+me+(I-1+O((.5-ne)/Math.max(1e-4,fe(I)-ne)))*de;break}const X=ue-a,ae=Fe(U),Ae=Math.max(ue,a+500),Le=O(-ae*X/(X*X+3600)+.004*3600/(X*X+3600),0,.02)*(1-g(300,900,Math.abs(X))),oe=pe(ae),Ve=v(k,b),je=v(y,b),Ze=Math.max(0,pe(Fe(v(f.cover,b-5)))-oe),Xe=O(g(.01,.9,oe)*(.1+.9*g(-9,2,q))+.75*Ze*g(-2,4,q));return{phase:h,day:b,tempC:q,snow:oe,snowDepth:D*.0042+oe*.04,snowBase:ae,snowSlope:Le,snowLine:Ae,autumn:Ue,leaf:$e,bloom:We,litter:Ge,dormant:je,hills:pe(Math.max(ae+Le*300,(a+(t<-102?2e3:400)-Ae)/Ht)),ice:v(T,b),iceDepth:Ve,wet:Xe,cold:g(3,-2,q)}}}}const Pe=["January","February","March","April","May","June","July","August","September","October","November","December"],xe=[0,31,59,90,120,151,181,212,243,273,304,334,365];function Ie(e){const t=(e%1+1)%1*p;let a=0;for(;a<11&&xe[a+1]<=t;)a++;return{index:a,name:Pe[a],day:Math.floor(t-xe[a])+1}}function He(e){const t=(e%1+1)%1*p;return t<35?"Midwinter":t<60?"Late winter":t<91?"Early spring":t<121?"Spring":t<152?"Late spring":t<181?"Early summer":t<213?"Midsummer":t<244?"Late summer":t<273?"Early autumn":t<304?"Autumn":t<335?"Late autumn":t<355?"Early winter":"Midwinter"}const _e={winter:.055,spring:.345,summer:.54,autumn:.78,fall:.78};function fa(e){if(e==null||e==="")return null;const t=String(e).toLowerCase(),a=Number(t);if(Number.isFinite(a))return(a%1+1)%1;if(t in _e)return _e[t];const o=Pe.findIndex(s=>s.toLowerCase().startsWith(t.slice(0,3)));return o<0?null:(xe[o]+15)/p}const Ot=.54;let Q=De(45,-93,260),Ee="",V=Ot;const $t=(e,t,a)=>{const o=Math.max(0,Math.min(1,(a-e)/(t-e)));return o*o*(3-2*o)};function ua(e,t,a=0){const o=`${e.toFixed(2)},${t.toFixed(2)},${Math.round(a/20)}`;return o!==Ee&&(Ee=o,Q=De(e,t,a)),Ut(V)}function Ut(e){V=(e%1+1)%1;const t=Q.at(V),a=Ie(V),o=Q.climate;return ke(t)||Je(),R.uSnow.value=t.snow,R.uAutumn.value=t.autumn,R.uLeaf.value=t.leaf,R.uIce.value=t.ice,R.uBloom.value=t.bloom,R.uDormant.value=t.dormant,R.uLitter.value=t.litter,Object.assign(R.season,{phase:V,month:a.index,label:`${a.name} ${a.day}`,name:He(V),tempC:t.tempC,height:o.height,rain:o.rain,snowDepth:t.snowDepth,ice:t.iceDepth,snowy:t.snow,warm:Q.keep}),P[4].setRGB(t.snowBase,t.snowSlope,o.height),R.season.lon=o.lon,R.season.thaw=t.wet,P[5].g=t.autumn,P[5].b=t.litter,Wt(),P[6].setRGB(Math.max(t.snow,t.hills)>.002?1:0,t.snowLine,t.ice),P[7].setRGB(1-$t(13,18,t.tempC),t.iceDepth,t.dormant),t}const da=()=>V;function Wt(){P[5].r=R.uWet.value=R.season.thaw+(1-R.season.thaw)*R.weather.film}const ma=e=>ke(Q.at((e%1+1)%1)),ha=e=>{const t=Ie(e);return{name:He(e),month:t.name,day:t.day}},Gt={pond:1.15,lake:1,river:.34,stream:.55,canal:.8,bay:.5,ocean:0,pool:1.1,basin:1.15},pa=[.8,1.15,1,.34,.55,.8,.5,0,1.1,1.15];function Vt(e,t=20,a=2,o=R.season){const s=Gt[e]??.8;return Math.max(0,(o.ice??0)*s*(1+.12*Math.exp(-Math.max(0,t)/9))-.05*(1-Math.exp(-Math.max(0,t)/30))*Math.min(1.4,a/3)*(s<1?1.6:1))}const jt=1.6,Zt=.015;function Xt(e,[t,a],o,s){if(!e?.level)return null;const{size:r,step:n,level:f,shore:c,kind:E,flow:i,names:l}=e,u=Math.max(0,Math.min(r-1.0001,(o-t)/n)),x=Math.max(0,Math.min(r-1.0001,(s-a)/n)),d=Math.floor(u),k=Math.floor(x),T=u-d,L=x-k,_=k*r+d,M=[_,_+1,_+r,_+r+1],w=[(1-T)*(1-L),T*(1-L),(1-T)*L,T*L];let y=0,S=0,A=0,m=0,F=0,B=0,N=0;for(let v=0;v<4;v++)y+=c[M[v]]*w[v],Number.isNaN(f[M[v]])||(S+=f[M[v]]*w[v],A+=w[v]),m+=i[M[v]*2]*w[v],F+=i[M[v]*2+1]*w[v],E[M[v]]&&w[v]>N&&(N=w[v],B=E[M[v]]);return A<1e-5?null:{y:S/A,distance:y/10,kind:l[B]??"pond",flowX:m/40,flowZ:F/40}}function Oe(e,t,a){for(const o of e?.pools??[])if(t>=o.box[0]&&t<=o.box[2]&&a>=o.box[1]&&a<=o.box[3]&&Ke(t,a,o.ring))return o;return null}function va(e){return{waterAt(t,a){const o=e.tileAt(t,a),s=o?.meta.waterBodies;if(!s)return null;const r=Oe(s,t,a)??Kt(e,o,t,a);if(r){const i=e.groundAt(t,a,r.y-.45);return{y:r.y,depth:Math.max(.05,i?Math.min(r.depth+.4,r.y-i.y):r.depth),kind:"pool",flowX:0,flowZ:0,pool:!0}}const n=Xt(s,o.bounds,t,a);if(!n||n.distance>jt)return null;const f=e.groundAt(t,a,n.y-.5),c=f?n.y-f.y:0;if(c<Zt)return null;const E=Math.max(0,Vt(n.kind,-n.distance,c)-Math.hypot(n.flowX,n.flowZ)*.3);return{y:n.y,depth:c,kind:n.kind,flowX:n.flowX,flowZ:n.flowZ,pool:!1,ice:E}}}}function Kt(e,t,a,o){const[s,r,n,f]=t.bounds,c=24;if(a-s>c&&n-a>c&&o-r>c&&f-o>c)return null;for(const[E,i]of[[-c,0],[c,0],[0,-c],[0,c]]){const l=e.tileAt(a+E,o+i);if(!l||l===t)continue;const u=Oe(l.meta.waterBodies,a,o);if(u)return u}return null}export{pa as F,oa as L,na as R,Rt as S,sa as W,Xt as a,ha as b,P as c,Ut as d,Ot as e,aa as f,da as g,ma as h,Vt as i,ua as j,ca as k,J as l,Dt as m,ra as n,ia as o,fa as p,Ft as q,_t as r,kt as s,$ as t,Wt as u,la as v,ee as w,va as x};
