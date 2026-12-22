import{e as S}from"./environment-CslNUQe0.js";import{N as be,n as Ye,ah as Je,L as ce,c as Xe,T as Ze,W as Qe,b5 as et,ao as tt,az as at,b6 as se,I as ot,P as nt,ak as st,b7 as re,ax as rt,ay as it,D as lt,V as ct,al as ft,M as ht,ab as mt,am as ut,i as dt,aS as pt,h as vt,aT as gt}from"./three.module-BDt1qZaX.js";import{s as xt,d as Ee,g as wt}from"./season-shade-CMZajEl-.js";const C=256,W=.75,j=C*W,ve=(e,t,a)=>{const[o,r,f,n]=e.bounds;return f>=t-28&&n>=a-28&&o<=t+j+28&&r<=a+j+28},ye=new be(new Uint8Array(4),1,1);ye.needsUpdate=!0;const Z={localHeights:{value:ye},localBox:{value:new Ye},localLeaves:S.uLeaf};function bt(e,t,a,o,r){e.fill(0);const f=h=>Math.min(255,Math.max(0,Math.round(h-o))),n=[];for(const h of t){if(!h.shown||!ve(h,a,r))continue;const v=h.meta?.vegetation?.list;let k=0;for(const i of h.colliders??[])if(i.kind==="tree"){const s=v?.[k++];if(!s||i.gone||s.gone||s.x!==i.x||s.z!==i.z||s.h<2)continue;const p=(s.x-a)/W-.5,x=(s.z-r)/W-.5,m=Math.min(14,s.r)/W;if(p+m<0||p-m>=C||x+m<0||x-m>=C||!(m>0))continue;const E=i.y0+.5;for(let _=Math.max(0,Math.ceil(x-m));_<=Math.min(C-1,x+m);_++)for(let M=Math.max(0,Math.ceil(p-m));M<=Math.min(C-1,p+m);M++){const R=((M-p)**2+(_-x)**2)/(m*m);if(R>1)continue;const T=(_*C+M)*4,b=Math.sqrt(1-R),w=f(E+s.h*(.63+.37*b));e[T+3]&&(!e[T+2]||e[T]>=w)||(e[T]=w,e[T+1]=f(E+s.h*(.63-.38*b)),e[T+2]=255,e[T+3]=255)}}else if(i.kind==="building"&&i.ring&&!i.gone&&!i.standin&&i.y1>o&&i.y1-i.y0>1){const s=i.box;if(s&&(s[2]<a||s[0]>=a+j||s[3]<r||s[1]>=r+j))continue;const p=i.ring,x=f(i.y1),m=f(i.y0);let E=s?.[1]??1/0,_=s?.[3]??-1/0;if(!s)for(const M of p)E=Math.min(E,M[1]),_=Math.max(_,M[1]);for(let M=Math.max(0,Math.ceil((E-r)/W-.5));M<C&&r+(M+.5)*W<_;M++){let R=0;const T=r+(M+.5)*W;for(let b=0,w=p[p.length-1];b<p.length;w=p[b++]){const A=p[b];w[1]>T!=A[1]>T&&(n[R++]=(w[0]+(T-w[1])*(A[0]-w[0])/(A[1]-w[1])-a)/W-.5)}if(R>2)n.length=R,n.sort((b,w)=>b-w);else if(R===2&&n[0]>n[1]){const b=n[1];n[1]=n[0],n[0]=b}for(let b=1;b<R;b+=2)for(let w=Math.max(0,Math.ceil(n[b-1]));w<C&&w<n[b];w++){const A=(M*C+w)*4,y=e[A+3]&&!e[A+2];e[A]=y?Math.max(e[A],x):x,e[A+1]=y?Math.min(e[A+1],m):m,e[A+2]=0,e[A+3]=255}}}}}function jt(e,t=!0){const a=Z.localBox.value;if(a.set(0,0,0,0),!t)return null;const o=new Uint8Array(C*C*4),r=new be(o,C,C);r.generateMipmaps=!0,r.minFilter=Je,r.magFilter=ce,Z.localHeights.value=r;let f=!0,n=-1,h=0;const v={updates:0,ms:0,worst:0},k=e.onTile((i,s)=>{(!s||ve(s,a.x,a.z))&&(f=!0)});return{stats:v,update(i){const s=12*Math.round(i.x/12)-j/2,p=12*Math.round(i.z/12)-j/2,x=24*Math.round(i.y/24)-72;let m=0;for(const _ of e.tiles.values())_.shown&&ve(_,s,p)&&m++;if(!f&&m===h&&n===e.destroyed?.size&&s===a.x&&x===a.y&&p===a.z)return;h=m;const E=performance.now();f=!1,n=e.destroyed?.size,bt(o,e.tiles.values(),s,x,p),a.set(s,x,p,1/j),r.needsUpdate=!0,v.updates++,v.ms=performance.now()-E,v.worst=Math.max(v.worst,v.ms)},dispose(){k?.(),r.dispose(),Z.localHeights.value===r&&(Z.localHeights.value=ye,a.w=0)}}}const Kt=`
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
}`,yt=`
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
`,Mt=`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
`,At=`vWPos=(modelMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*objectNormal);
vTone=color*color;
`;let H=null;function Lt(){if(H)return H;const e=new Uint8Array(256*256);let t=2654435769;for(let a=0;a<e.length;a++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825)+1831565813|0,e[a]=(t^t>>>15)>>>0&255;return H=new be(e,256,256,Ze),H.wrapS=H.wrapT=Qe,H.magFilter=H.minFilter=ce,H.needsUpdate=!0,H}const St=`
uniform float uHour;
float tenantLight(float tenant,bool home) {
  float start=(home?5.4:6.)+tenant*2.2;
  float end=(home?21.:17.)+tenant*(home?2.8:5.);
  return smoothstep(start-.18,start+.18,uHour)*(1.-smoothstep(end-.18,end+.18,uHour));
}
`,Yt=`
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
`,Jt=`
float wallWeather(float field,float streak,float foot,float head,float px) {
  float rain=smoothstep(.48,.91,streak)*(1.-smoothstep(.18,.65,px));
  float splash=1.-smoothstep(.02,.43+.47*field,foot);
  float drip=1.-smoothstep(.04,1.15+1.8*field,head);
  return 1.014+(field-.5)*.22-rain*(.051+.105*drip)-splash*(.10+.085*rain);
}
`,Tt=`
float shopTrade(float id) {return bHash(vec2(mod(id,256.),71.));}
float shopLight(float id,float trade) {
  float shift=id>=256.?tenantLight(trade,true):tenantLight(.36+.64*trade,false);
  return mix(.07+.17*step(.74,trade),.89,shift);
}
`,Ft=`
if (vUV2.y<13. && gRough>.45 && uNight<1.) {
  float shade=1.-smoothstep(.01,.25,reflectedLight.directDiffuse.g);
  float bounce=shade*(1.-uNight)*(1.-smoothstep(2.,13.,vUV2.y))*smoothstep(.45,.68,gRough);
  reflectedLight.indirectDiffuse*=1.+bounce*vec3(.17,.105,.038);
}
`;function Xt(e,{vertexPars:t="",vertexMain:a="",pars:o="",surface:r,afterLights:f="",options:n={},uniforms:h={}}){const v=new Xe({vertexColors:!0,roughness:1,metalness:0,...n});v.name=e,v.onBeforeCompile=i=>{Object.assign(i.uniforms,h,Z,{uBldgNoise:{value:Lt()}}),i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
`+Mt+t).replace("#include <color_vertex>","").replace("#include <color_pars_vertex>","").replace("#include <begin_vertex>",`#include <begin_vertex>
`+At+a),i.fragmentShader=i.fragmentShader.replace("#include <color_pars_fragment>",`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
${yt}`).replace("#include <lights_pars_begin>",`#include <lights_pars_begin>
${o}`).replace("#include <color_fragment>",`
gRough=.8;gMetal=0.;gAO=1.;gSun=1.;gF0=.04;gEmissive=vec3(0.);gNm=vec3(0.,0.,1.);
gN=normalize(vWNrm);
#ifdef DOUBLE_SIDED
if (!gl_FrontFacing) gN=-gN;
#endif
gT=abs(gN.y)>.97?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),gN));
gB=cross(gN,gT);
diffuseColor.rgb=vTone;
${r}`).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRough;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMetal;").replace("#include <normal_fragment_maps>","normal=normalize((viewMatrix*vec4(normalize(gT*gNm.x+gB*gNm.y+gN*gNm.z),0.)).xyz);").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gEmissive;").replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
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
${e==="wall"||e==="facade"?Ft:""}
${f}`)},xt(v,e==="roof"||e==="far"?"roof":/^(trim|detail|prop)/.test(e)?"thing":"wall");const k="bldg-"+e+"-7";return v.customProgramCacheKey=()=>k,v}const Zt=`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`,ee=896,G=896,ie=16,$=512,Me=G+$,ge=(ee-$)/2,ke=Array.from({length:8},()=>{const e=new et(16777215,1,.01,.01);return e.name="uniform carrier",e}),P=ke.map(e=>e.color),_t={value:null},zt=`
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
}`,Be=.12;function Et(e,t,a=new Float32Array(9),o=0){const{x:r,z:f,ux:n,uz:h,reach:v}=t,k=t.lensY??t.y-(t.high??2.6)+.82;if(a.fill(v,o,o+9),!e?.colliders)return a;const i=v*.5;for(const s of e.colliders(r+n*i,f+h*i,i*1.17,!0)){if(s.gone||s.type!=="prism"||s.material==="glass"||s.y0>k||s.y1<k||!(s.kind==="building"||s.kind==="wall"||s.kind==="poolwall"))continue;const p=s.ring;for(let x=0,m=p.length-1;x<p.length;m=x++){const E=p[m],_=p[x],M=E[0]-r,R=E[1]-f,T=_[0]-E[0],b=_[1]-E[1],w=M*n+R*h,A=M*h-R*n,y=T*n+b*h,u=T*h-b*n;if(!(Math.max(w,w+y)<0||Math.min(w,w+y)>v||Math.min(A,A+u)>v*.3||Math.max(A,A+u)<-v*.3))for(let L=0;L<9;L++){const B=(L-4)*Be,N=(w*B-A)/(u-y*B);if(!(N>=0&&N<=1))continue;const F=w+y*N;F>=0&&F<a[o+L]&&(a[o+L]=F)}}}return a}const Rt=`
${Re}
${St}
${Tt}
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
}`,kt=`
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
}`;function Qt({renderer:e,scene:t,world:a}){const o=new tt(G,Me,{count:2,type:at,depthBuffer:!1,minFilter:ce,magFilter:ce,generateMipmaps:!1});se.LTC_FLOAT_1=se.LTC_HALF_1=o.textures[0],_t.value=o.textures[0],se.LTC_FLOAT_2=se.LTC_HALF_2=o.textures[1],t.add(...ke);const r={field:{value:new ct},night:S.uNight,uHour:S.uHour},f=new ot().copy(new nt(1,1).rotateX(-Math.PI/2)),n=new st({glslVersion:ft,vertexShader:Rt,fragmentShader:kt,uniforms:r,depthTest:!1,depthWrite:!1,side:lt,blending:it,blendEquation:rt,blendSrc:re,blendDst:re,blendSrcAlpha:re,blendDstAlpha:re,transparent:!0}),h=new ht(f,n),v=new mt,k=new ut(-1,1,1,-1,0,1);h.frustumCulled=!1,v.add(h);const i=20;let s=0,p=null,x=null,m=0,E=0,_=!0,M=null,R=!0;function T(y){if(y<=s)return;s=Math.max(512,y*2);const u=p;p=new Float32Array(s*i),u&&p.set(u),x&&f.dispose(),R=!0,x=new pt(p,i,1),x.setUsage(vt),["place","tone","aim","stopsA","stopsB"].forEach((L,B)=>f.setAttribute(L,new gt(x,4,B*4)))}T(1);const b=(y,u,L,B,N,F,l,g,q,D,U=0)=>{T(m+1),p.set([y,u,L,B,N[0]*F,N[1]*F,N[2]*F,l,g,q,D,U],m++*i)},w=new dt,A=(y,u,L,B)=>{o.viewport.set(y,u,L,B),o.scissor.set(y,u,L,B),o.scissorTest=!0};return{still(y){m=0;for(const u of y){const L=u.suite!=null?u.lobby?5:4:u.wall?3:u.road?2.25:u.throw?2:0;b(u.x,u.y,u.z,u.r,u.rgb,u.k,u.high,u.ux??0,u.uz??0,L,u.throw??0),u.suite!=null&&(p[m*i-8]=u.suite)}E=m,R=!0},set shelter(y){M=y},update(y){const u=S.uNight.value>.02,L=u||P[6].r>.5||P[5].r>.004||S.uRain.value>0,B=Math.round(y.x/ie)*ie-ee/2,N=Math.round(y.z/ie)*ie-ee/2,F=Math.round(y.y/64)*64;L&&(r.field.value.set(B,N,F),P[2].setRGB(B,N,F));let l=0;if(L&&M&&(A(0,G,$,$),l=M.draw(e,o,B+ge,N+ge,F)?1:0),P[3].setRGB(u?1:0,l,P[3].b),A(0,0,G,G),!u){_||(_=!0,e.setRenderTarget(o),e.clear(),e.setRenderTarget(null));return}_=!1,m=E;for(const z of S.beams)b(z.x,z.y,z.z,z.reach,z.rgb,z.k,z.high??2.6,z.ux,z.uz,1),Et(a,z,p,m*i-9);for(const z of S.glows)b(z.x,z.y,z.z,z.r,z.rgb,z.k,z.high??2,0,0,0);f.instanceCount=m,h.visible=m>0;const g=R?0:E;m>g&&(x.clearUpdateRanges(),x.addUpdateRange(g*i,(m-g)*i),x.needsUpdate=!0),R=!1;const{autoClear:q,toneMapping:D}=e,U=e.shadowMap.autoUpdate,K=e.getClearAlpha();e.getClearColor(w),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0),e.setRenderTarget(o),e.render(v,k),e.setRenderTarget(null),e.setClearColor(w,K),Object.assign(e,{autoClear:q,toneMapping:D}),e.shadowMap.autoUpdate=U}}}const ea=`
#if NUM_RECT_AREA_LIGHTS > 3
  ${zt}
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
    // A lamp is cut off at its lens. A fire is not (high over 60, env.glows): its light goes on up the wall over it and fades.
    float flame = smoothstep( 60., 90., high );
    float under = smoothstep( -.5 - 7.5 * flame, .7 + 2.5 * flame, above ) * ( 1.0 - smoothstep( 17.0, 25.0, above ) ) * ( 1.0 - smoothstep( high + 1.8, high + 4.5, above ) );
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
`,O=(e,t=0,a=1)=>Math.max(t,Math.min(a,e)),d=(e,t,a)=>{const o=O((a-e)/(t-e));return o*o*(3-2*o)},c=365,Ne=4.6,qe=e=>Math.exp(-e*e/2)/2.5066,Ce=e=>{const t=1/(1+.2316419*Math.abs(e)),a=qe(e)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return e>0?1-a:a},xe=(e,t=0,a=Ne)=>{const o=(e-t)/a;return a*(qe(o)+o*Ce(o))},Bt=e=>e>40.4?-124.1:e>34.5?-120.6-(e-34.5)*.6:-117.3-(e-32.5)*1.6,Nt=e=>e>41?-70.2+(e-41)*.6:e>35?-75.6+(e-35)*.9:e>30.5?-81.2+(e-30.5)*1.2:-80.1;function Se(e,t,a=0){const o=Math.cos(e*Math.PI/180),r=Math.max(0,(t-Bt(e))*o),f=Math.max(0,(Nt(e)-t)*o),n=Math.exp(-((r/3)**1.8)),h=Math.exp(-((f/1.5)**1.4)),v=d(0,3,r)*d(-102,-106,t),k=v*d(37,33.6,e),i=d(40.5,44,e),s=25.4-.8*(e-25.6)-.22*Math.max(0,e-43),p=17.2-.45*(e-34),x=s*(1-n)+p*n+v*2.6+k*2.6*(1-d(900,2100,a)*1.4)-h*i*2-a*(.0044+.0012*d(1500,2800,a)),m=(4.9+Math.max(0,e-25.4)*.62-h*(.6+2.6*d(30,40,e))+k*1.5-Math.min(2.6,a*8e-4))*(1-n)+(3.4+Math.max(0,e-33)*.21)*n;return{lat:e,lon:t,height:a,mean:x,swing:Math.max(2.2,m),late:30+n*18+h*6,rain:(1.15+.95*d(-96,-84,t)+.8*h+3.2*n*d(34,44,e)-.4*v)*(1+1.1*d(1500,3e3,a)*v)}}const J=(e,t)=>e.mean+e.swing*Math.cos((t-172-e.late)/c*2*Math.PI),qt=e=>23.44*Math.sin(2*Math.PI*(e*c-80)/c)*Math.PI/180;function Ct(e,t){const a=e*Math.PI/180;return 24/Math.PI*Math.acos(O(-Math.tan(a)*Math.tan(qt(t)),-1,1))}const Dt=5.5,me=500,ue=-1500,de=17;function le(e,t){const a=new Float32Array(c),o=[];let r=0;for(let f=-t;f<=t;f+=3){const n=Math.exp(-f*f*3.1/(t*t));o.push(n),r+=n}for(let f=0;f<c;f++){let n=0;for(let h=0;h<o.length;h++)n+=e[(f-t+h*3+c)%c]*o[h];a[f]=n/r}return a}function Te(e){const t=new Float32Array(c),a=new Float32Array(c);let o=0;for(let r=0;r<c*2;r++){const f=J(e,r%c),n=e.rain*Ce((1.6-f)/Ne),h=2.5*xe(f,1.2,4);o=Math.max(0,o+n-h),t[r%c]=o,a[r%c]=Math.max(1-Math.exp(-o/Dt),n/(n+h*.62+.02)*d(.15,.5,n)*.8)}return{swe:t,cover:le(a,30)}}const pe=e=>d(.04,.93,1/(1+Math.exp(-e))),Pt=130,Fe=e=>{const t=O(e,.0025,.9975);return Math.log(t/(1-t))};function De(e,t,a=0){const o=Se(e,t,a),r=[],f=l=>(l%c+c)%c,n=196;for(let l=0;l<de;l++)r.push(Te(Se(e,t,a+ue+l*me)).cover);const h=Te(o),v=new Float32Array(c),k=new Float32Array(c),i=new Float32Array(c),s=new Float32Array(c);let p=0,x=0,m=0;for(let l=0;l<c*2;l++){const g=J(o,l%c);p=Math.max(0,p+Math.max(-9,-g-.6)*(g<0?1:2.3)),v[l%c]=.022*Math.sqrt(p),k[l%c]=d(.015,.16,v[l%c])}const E=le(v,18),_=le(k,21),M=d(0,6,o.mean-o.swing)*d(23,26.5,o.mean+o.swing),R=new Float32Array(c);let T=0,b=0;for(let l=0;l<c*2;l++){const g=J(o,l%c);T=O(T+.1*d(1.5,-3,g)-.06*d(3.5,8,g)),b=O(b+.1*d(13,8,g)-.05*d(15,19,g)),R[l%c]=T*(1-M)+b*M}const w=le(R,15);for(let l=0;l<c;l++)x+=xe(J(o,l),5),i[l]=x;const A=O(x/1700,.22,1),y=Math.min(20,o.mean+o.swing-1);for(let l=0;l<c;l++){const g=(n+l)%c,q=J(o,g);l<250&&(m+=xe(y-q,0)*d(14,11.6,Ct(e,g/c))*(1+.5*d(8,2,q))),s[g]=m}const u=o.mean-o.swing,L=d(8.5,14,u),B=d(8,14,u),N=d(-102,-105,t)*d(-118.5,-116.5,t)*d(37.5,36,e)*(1-d(1600,2300,a)),F=(l,g)=>{const q=f(g),D=Math.floor(q),U=q-D,K=l[(D+1)%c];return D===n-1||D===c-1&&l===i?l[D]:l[D]*(1-U)+K*U};return{climate:o,coldest:u,keep:L,mild:B,at(l){const g=f(l*c),q=J(o,g),D=F(h.swe,g),U=F(h.cover,g),K=g>=n,z=F(i,g)/A,te=F(s,g),X=(I,ne)=>K?0:d(I,ne,z),Oe=1-d(205,520,te)*(1-X(170,430))*(1-L),$e=d(45,318,te)*(1-X(45,175))*(1-B*.8)*(1-N*.4),Ue=X(90,240)*(K?0:1-X(280,500))*(1-L*.85)*(1-N*.5),We=d(120,420,te)*(1-.3*d(500,1100,te))*(1-X(0,150))*(1-L)*(1-N*.6),fe=I=>F(r[I],g);let he=a+ue+(de-1)*me;for(let I=1;I<de;I++)if(fe(I)>.5){const ne=fe(I-1);he=a+ue+(I-1+O((.5-ne)/Math.max(1e-4,fe(I)-ne)))*me;break}const Y=he-a,ae=Fe(U),Ae=Math.max(he,a+500),Le=O(-ae*Y/(Y*Y+3600)+.004*3600/(Y*Y+3600),0,.02)*(1-d(300,900,Math.abs(Y))),oe=pe(ae),Ge=F(E,g),Ve=F(w,g),je=Math.max(0,pe(Fe(F(h.cover,g-5)))-oe),Ke=O(d(.01,.9,oe)*(.1+.9*d(-9,2,q))+.75*je*d(-2,4,q));return{phase:l,day:g,tempC:q,snow:oe,snowDepth:D*.0042+oe*.04,snowBase:ae,snowSlope:Le,snowLine:Ae,autumn:$e,leaf:Oe,bloom:Ue,litter:We,dormant:Ve,hills:pe(Math.max(ae+Le*300,(a+(t<-102?2e3:400)-Ae)/Pt)),ice:F(_,g),iceDepth:Ge,wet:Ke,cold:d(3,-2,q)}}}}const Pe=["January","February","March","April","May","June","July","August","September","October","November","December"],we=[0,31,59,90,120,151,181,212,243,273,304,334,365];function Ie(e){const t=(e%1+1)%1*c;let a=0;for(;a<11&&we[a+1]<=t;)a++;return{index:a,name:Pe[a],day:Math.floor(t-we[a])+1}}function He(e){const t=(e%1+1)%1*c;return t<35?"Midwinter":t<60?"Late winter":t<91?"Early spring":t<121?"Spring":t<152?"Late spring":t<181?"Early summer":t<213?"Midsummer":t<244?"Late summer":t<273?"Early autumn":t<304?"Autumn":t<335?"Late autumn":t<355?"Early winter":"Midwinter"}const _e={winter:.055,spring:.345,summer:.54,autumn:.78,fall:.78};function ta(e){if(e==null||e==="")return null;const t=String(e).toLowerCase(),a=Number(t);if(Number.isFinite(a))return(a%1+1)%1;if(t in _e)return _e[t];const o=Pe.findIndex(r=>r.toLowerCase().startsWith(t.slice(0,3)));return o<0?null:(we[o]+15)/c}const It=.54;let Q=De(45,-93,260),ze="",V=It;const Ht=(e,t,a)=>{const o=Math.max(0,Math.min(1,(a-e)/(t-e)));return o*o*(3-2*o)};function aa(e,t,a=0){const o=`${e.toFixed(2)},${t.toFixed(2)},${Math.round(a/20)}`;return o!==ze&&(ze=o,Q=De(e,t,a)),Ot(V)}function Ot(e){V=(e%1+1)%1;const t=Q.at(V),a=Ie(V),o=Q.climate;return Ee(t)||wt(),S.uSnow.value=t.snow,S.uAutumn.value=t.autumn,S.uLeaf.value=t.leaf,S.uIce.value=t.ice,S.uBloom.value=t.bloom,S.uDormant.value=t.dormant,S.uLitter.value=t.litter,Object.assign(S.season,{phase:V,month:a.index,label:`${a.name} ${a.day}`,name:He(V),tempC:t.tempC,height:o.height,rain:o.rain,snowDepth:t.snowDepth,ice:t.iceDepth,snowy:t.snow,warm:Q.keep}),P[4].setRGB(t.snowBase,t.snowSlope,o.height),S.season.lon=o.lon,S.season.thaw=t.wet,P[5].g=t.autumn,P[5].b=t.litter,$t(),P[6].setRGB(Math.max(t.snow,t.hills)>.002?1:0,t.snowLine,t.ice),P[7].setRGB(1-Ht(13,18,t.tempC),t.iceDepth,t.dormant),t}const oa=()=>V;function $t(){P[5].r=S.uWet.value=S.season.thaw+(1-S.season.thaw)*S.weather.film}const na=e=>Ee(Q.at((e%1+1)%1)),sa=e=>{const t=Ie(e);return{name:He(e),month:t.name,day:t.day}},Ut={pond:1.15,lake:1,river:.34,stream:.55,canal:.8,bay:.5,ocean:0,pool:1.1,basin:1.15},ra=[.8,1.15,1,.34,.55,.8,.5,0,1.1,1.15];function ia(e,t=20,a=2,o=S.season){const r=Ut[e]??.8;return Math.max(0,(o.ice??0)*r*(1+.12*Math.exp(-Math.max(0,t)/9))-.05*(1-Math.exp(-Math.max(0,t)/30))*Math.min(1.4,a/3)*(r<1?1.6:1))}export{ra as F,Kt as L,Yt as R,zt as S,Jt as W,sa as a,Ot as b,P as c,It as d,jt as e,oa as f,na as g,aa as h,ia as i,Xt as j,Zt as k,Z as l,St as m,Tt as n,$ as o,ta as p,Qt as q,ee as r,_t as s,ea as t,$t as u,qt as v};
