import{e as T}from"./environment-genmw1Vo.js";import{N as be,n as Qe,ah as et,L as ce,c as tt,T as at,W as ot,b5 as nt,ar as st,aB as rt,b6 as se,I as it,P as lt,ak as ct,am as re,aA as ft,aq as ht,D as mt,V as ut,an as dt,M as pt,ab as vt,ao as gt,i as wt,aU as xt,h as bt,aV as yt}from"./three.module-N9gZn8Gn.js";import{s as Mt,d as ke,g as At}from"./season-shade-DQu-EP7C.js";const Se=e=>(e%512+512)%512,Lt=e=>e-Math.floor(e),Qt=(e,t)=>Lt(Se(Math.floor(e/3))*.754877666+Se(Math.floor(t/3))*.569840291),Be=`
float lampTurn(vec2 at){vec2 q=mod(floor(at/3.),512.);return fract(q.x*.754877666+q.y*.569840291);}
// night: 0 day .. 1 night. A lamp starts weakly under a bright sky and reaches its strength as the eye opens.
float lampOn(float turn,float night){float from=.12+.56*turn;return smoothstep(from,from+.035,night)*mix(.62,1.,night);}
`,D=256,W=.75,j=D*W,ve=(e,t,a)=>{const[o,s,c,n]=e.bounds;return c>=t-28&&n>=a-28&&o<=t+j+28&&s<=a+j+28},ye=new be(new Uint8Array(4),1,1);ye.needsUpdate=!0;const Q={localHeights:{value:ye},localBox:{value:new Qe},localLeaves:T.uLeaf};function St(e,t,a,o,s){e.fill(0);const c=l=>Math.min(255,Math.max(0,Math.round(l-o))),n=[];for(const l of t){if(!l.shown||!ve(l,a,s))continue;const d=l.meta?.vegetation?.list;let _=0;for(const r of l.colliders??[])if(r.kind==="tree"){const i=d?.[_++];if(!i||r.gone||i.gone||i.x!==r.x||i.z!==r.z||i.h<2)continue;const p=(i.x-a)/W-.5,g=(i.z-s)/W-.5,u=Math.min(14,i.r)/W;if(p+u<0||p-u>=D||g+u<0||g-u>=D||!(u>0))continue;const S=r.y0+.5;for(let F=Math.max(0,Math.ceil(g-u));F<=Math.min(D-1,g+u);F++)for(let M=Math.max(0,Math.ceil(p-u));M<=Math.min(D-1,p+u);M++){const E=((M-p)**2+(F-g)**2)/(u*u);if(E>1)continue;const k=(F*D+M)*4,b=Math.sqrt(1-E),w=c(S+i.h*(.63+.37*b));e[k+3]&&(!e[k+2]||e[k]>=w)||(e[k]=w,e[k+1]=c(S+i.h*(.63-.38*b)),e[k+2]=255,e[k+3]=255)}}else if(r.kind==="building"&&r.ring&&!r.gone&&!r.standin&&r.y1>o&&r.y1-r.y0>1){const i=r.box;if(i&&(i[2]<a||i[0]>=a+j||i[3]<s||i[1]>=s+j))continue;const p=r.ring,g=c(r.y1),u=c(r.y0);let S=i?.[1]??1/0,F=i?.[3]??-1/0;if(!i)for(const M of p)S=Math.min(S,M[1]),F=Math.max(F,M[1]);for(let M=Math.max(0,Math.ceil((S-s)/W-.5));M<D&&s+(M+.5)*W<F;M++){let E=0;const k=s+(M+.5)*W;for(let b=0,w=p[p.length-1];b<p.length;w=p[b++]){const A=p[b];w[1]>k!=A[1]>k&&(n[E++]=(w[0]+(k-w[1])*(A[0]-w[0])/(A[1]-w[1])-a)/W-.5)}if(E>2)n.length=E,n.sort((b,w)=>b-w);else if(E===2&&n[0]>n[1]){const b=n[1];n[1]=n[0],n[0]=b}for(let b=1;b<E;b+=2)for(let w=Math.max(0,Math.ceil(n[b-1]));w<D&&w<n[b];w++){const A=(M*D+w)*4,y=e[A+3]&&!e[A+2];e[A]=y?Math.max(e[A],g):g,e[A+1]=y?Math.min(e[A+1],u):u,e[A+2]=0,e[A+3]=255}}}}}function ea(e,t=!0){const a=Q.localBox.value;if(a.set(0,0,0,0),!t)return null;const o=new Uint8Array(D*D*4),s=new be(o,D,D);s.generateMipmaps=!0,s.minFilter=et,s.magFilter=ce,Q.localHeights.value=s;let c=!0,n=-1,l=0;const d={updates:0,ms:0,worst:0},_=e.onTile((r,i)=>{(!i||ve(i,a.x,a.z))&&(c=!0)});return{stats:d,update(r){const i=12*Math.round(r.x/12)-j/2,p=12*Math.round(r.z/12)-j/2,g=24*Math.round(r.y/24)-72;let u=0;for(const F of e.tiles.values())F.shown&&ve(F,i,p)&&u++;if(!c&&u===l&&n===e.destroyed?.size&&i===a.x&&g===a.y&&p===a.z)return;l=u;const S=performance.now();c=!1,n=e.destroyed?.size,St(o,e.tiles.values(),i,g,p),a.set(i,g,p,1/j),s.needsUpdate=!0,d.updates++,d.ms=performance.now()-S,d.worst=Math.max(d.worst,d.ms)},dispose(){_?.(),s.dispose(),Q.localHeights.value===s&&(Q.localHeights.value=ye,a.w=0)}}}const ta=`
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
}`,Tt=`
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
`,zt=`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
`,Ft=`vWPos=(modelMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*objectNormal);
vTone=color*color;
`;let H=null;function _t(){if(H)return H;const e=new Uint8Array(256*256);let t=2654435769;for(let a=0;a<e.length;a++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825)+1831565813|0,e[a]=(t^t>>>15)>>>0&255;return H=new be(e,256,256,at),H.wrapS=H.wrapT=ot,H.magFilter=H.minFilter=ce,H.needsUpdate=!0,H}const Et=`
uniform float uHour;
// At dusk one household after another puts a light on. who: 0..1, steady for a room.
float duskLight(float who,float night) {
  float from=.06+.5*fract(who*7.31);
  return smoothstep(from,from+.05,night)*mix(.75,1.,night);
}
float tenantLight(float tenant,bool home) {
  float start=(home?5.4:6.)+tenant*2.2;
  float end=(home?21.:17.)+tenant*(home?2.8:5.);
  return smoothstep(start-.18,start+.18,uHour)*(1.-smoothstep(end-.18,end+.18,uHour));
}
`,aa=`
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
`,oa=`
float wallWeather(float field,float streak,float foot,float head,float px) {
  float rain=smoothstep(.48,.91,streak)*(1.-smoothstep(.18,.65,px));
  float splash=1.-smoothstep(.02,.43+.47*field,foot);
  float drip=1.-smoothstep(.04,1.15+1.8*field,head);
  return 1.014+(field-.5)*.22-rain*(.051+.105*drip)-splash*(.10+.085*rain);
}
`,kt=`
float shopTrade(float id) {return bHash(vec2(mod(id,256.),71.));}
float shopLight(float id,float trade) {
  float shift=id>=256.?tenantLight(trade,true):tenantLight(.36+.64*trade,false);
  return mix(.07+.17*step(.74,trade),.89,shift);
}
`,Bt=`
if (vUV2.y<13. && gRough>.45 && uNight<1.) {
  float shade=1.-smoothstep(.01,.25,reflectedLight.directDiffuse.g);
  float bounce=shade*(1.-uNight)*(1.-smoothstep(2.,13.,vUV2.y))*smoothstep(.45,.68,gRough);
  reflectedLight.indirectDiffuse*=1.+bounce*vec3(.17,.105,.038);
}
`;function na(e,{vertexPars:t="",vertexMain:a="",pars:o="",surface:s,afterLights:c="",options:n={},uniforms:l={}}){const d=new tt({vertexColors:!0,roughness:1,metalness:0,...n});d.name=e,d.onBeforeCompile=r=>{Object.assign(r.uniforms,l,Q,{uBldgNoise:{value:_t()}}),r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
`+zt+t).replace("#include <color_vertex>","").replace("#include <color_pars_vertex>","").replace("#include <begin_vertex>",`#include <begin_vertex>
`+Ft+a),r.fragmentShader=r.fragmentShader.replace("#include <color_pars_fragment>",`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
${Be}
${Tt}`).replace("#include <lights_pars_begin>",`#include <lights_pars_begin>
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
${e==="wall"||e==="facade"?Bt:""}
${c}`)},Mt(d,e==="roof"||e==="far"?"roof":/^(trim|detail|prop)/.test(e)?"thing":"wall");const _="bldg-"+e+"-9";return d.customProgramCacheKey=()=>_,d}const sa=`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`,ee=896,G=896,ie=16,U=512,Me=G+U,ge=(ee-U)/2,qe=Array.from({length:8},()=>{const e=new nt(16777215,1,.01,.01);return e.name="uniform carrier",e}),I=qe.map(e=>e.color),Rt={value:null},qt=`
// Returns cover and ceiling height. Edges soften over one texel, then fade out at the rim of the map.
vec2 ceilingAt(sampler2D atlas,vec3 origin,vec2 point){
  vec2 at=point-origin.xy-${ge.toFixed(1)};
  float edge=max(abs(at.x-${U/2}.),abs(at.y-${U/2}.));
  if(edge>=${(U*.48).toFixed(1)}) return vec2(0.);
  vec2 s=textureLod(atlas,(at+vec2(0.,${G}.))/vec2(${G}.,${Me}.),0.).rg;
  // Keep the full bilinear footprint out to the first open texel. A
  // second steep smoothstep here made the bank end in a hard line.
  float cover=s.r*(1.-smoothstep(${(U*.38).toFixed(1)},${(U*.48).toFixed(1)},edge));
  return vec2(cover,s.g/max(s.r,.05)-512.+origin.z);
}`,Ne=.12;function Nt(e,t,a=new Float32Array(9),o=0){const{x:s,z:c,ux:n,uz:l,reach:d}=t,_=t.lensY??t.y-(t.high??2.6)+.82;if(a.fill(d,o,o+9),!e?.colliders)return a;const r=d*.5;for(const i of e.colliders(s+n*r,c+l*r,r*1.17,!0)){if(i.gone||i.type!=="prism"||i.material==="glass"||i.y0>_||i.y1<_||!(i.kind==="building"||i.kind==="wall"||i.kind==="poolwall"))continue;const p=i.ring;for(let g=0,u=p.length-1;g<p.length;u=g++){const S=p[u],F=p[g],M=S[0]-s,E=S[1]-c,k=F[0]-S[0],b=F[1]-S[1],w=M*n+E*l,A=M*l-E*n,y=k*n+b*l,v=k*l-b*n;if(!(Math.max(w,w+y)<0||Math.min(w,w+y)>d||Math.min(A,A+v)>d*.3||Math.max(A,A+v)<-d*.3))for(let z=0;z<9;z++){const B=(z-4)*Ne,q=(w*B-A)/(v-y*B);if(!(q>=0&&q<=1))continue;const R=w+y*q;R>=0&&R<a[o+z]&&(a[o+z]=R)}}}return a}const Ct=`
${Re}
${Et}
${kt}
${Be}
in vec3 position;
in vec4 place;in vec4 tone;in vec4 aim;
in vec4 stopsA;in vec4 stopsB;
flat out vec4 vStopsA;flat out vec4 vStopsB;
uniform vec3 field;uniform float night;
out vec2 vAt;out vec4 vTone;flat out vec4 vPlace;flat out vec4 vAim;
void main() {
  // The last beam stop of a lamp that stands still carries its turn (lamp-hours.js); headlamps, fires and shops go by the night alone.
  bool beam=aim.z>.5 && aim.z<1.5;
  vTone=vec4(tone.rgb*(beam || stopsB.w<0.?night:lampOn(stopsB.w,night)),tone.a);vPlace=place;vAim=aim;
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
}`,Dt=`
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
    float ahead=s*vPlace.w,ray=clamp(4.+x/(max(.1,ahead)*${Ne}),0.,7.999);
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
}`;function ra({renderer:e,scene:t,world:a}){const o=new st(G,Me,{count:2,type:rt,depthBuffer:!1,minFilter:ce,magFilter:ce,generateMipmaps:!1});se.LTC_FLOAT_1=se.LTC_HALF_1=o.textures[0],Rt.value=o.textures[0],se.LTC_FLOAT_2=se.LTC_HALF_2=o.textures[1],t.add(...qe);const s={field:{value:new ut},night:T.uNight,uHour:T.uHour},c=new it().copy(new lt(1,1).rotateX(-Math.PI/2)),n=new ct({glslVersion:dt,vertexShader:Ct,fragmentShader:Dt,uniforms:s,depthTest:!1,depthWrite:!1,side:mt,blending:ht,blendEquation:ft,blendSrc:re,blendDst:re,blendSrcAlpha:re,blendDstAlpha:re,transparent:!0}),l=new pt(c,n),d=new vt,_=new gt(-1,1,1,-1,0,1);l.frustumCulled=!1,d.add(l);const r=20;let i=0,p=null,g=null,u=0,S=0,F=!0,M=null,E=!0;function k(y){if(y<=i)return;i=Math.max(512,y*2);const v=p;p=new Float32Array(i*r),v&&p.set(v),g&&c.dispose(),E=!0,g=new xt(p,r,1),g.setUsage(bt),["place","tone","aim","stopsA","stopsB"].forEach((z,B)=>c.setAttribute(z,new yt(g,4,B*4)))}k(1);const b=(y,v,z,B,q,R,N,f,x,C,P=0)=>{k(u+1),p.set([y,v,z,B,q[0]*R,q[1]*R,q[2]*R,N,f,x,C,P],u*r),p[++u*r-1]=-1},w=new wt,A=(y,v,z,B)=>{o.viewport.set(y,v,z,B),o.scissor.set(y,v,z,B),o.scissorTest=!0};return{still(y){u=0;for(const v of y){const z=v.suite!=null?v.lobby?5:4:v.wall?3:v.road?2.25:v.throw?2:0;b(v.x,v.y,v.z,v.r,v.rgb,v.k,v.high,v.ux??0,v.uz??0,z,v.throw??0),v.suite!=null?p[u*r-8]=v.suite:v.turn!==void 0&&(p[u*r-1]=v.turn)}S=u,E=!0},set shelter(y){M=y},update(y){const v=T.uNight.value>.02,z=v||I[6].r>.5||I[5].r>.004||T.uRain.value>0,B=Math.round(y.x/ie)*ie-ee/2,q=Math.round(y.z/ie)*ie-ee/2,R=Math.round(y.y/64)*64;z&&(s.field.value.set(B,q,R),I[2].setRGB(B,q,R));let N=0;if(z&&M&&(A(0,G,U,U),N=M.draw(e,o,B+ge,q+ge,R)?1:0),I[3].setRGB(v?1:0,N,I[3].b),A(0,0,G,G),!v){F||(F=!0,e.setRenderTarget(o),e.clear(),e.setRenderTarget(null));return}F=!1,u=S;for(const L of T.beams)b(L.x,L.y,L.z,L.reach,L.rgb,L.k,L.high??2.6,L.ux,L.uz,1),Nt(a,L,p,u*r-9);for(const L of T.glows)b(L.x,L.y,L.z,L.r,L.rgb,L.k,L.high??2,0,0,0);c.instanceCount=u,l.visible=u>0;const f=E?0:S;u>f&&(g.clearUpdateRanges(),g.addUpdateRange(f*r,(u-f)*r),g.needsUpdate=!0),E=!1;const{autoClear:x,toneMapping:C}=e,P=e.shadowMap.autoUpdate,K=e.getClearAlpha();e.getClearColor(w),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0),e.setRenderTarget(o),e.render(d,_),e.setRenderTarget(null),e.setClearColor(w,K),Object.assign(e,{autoClear:x,toneMapping:C}),e.shadowMap.autoUpdate=P}}}const ia=`
#if NUM_RECT_AREA_LIGHTS > 3
  ${qt}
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
    return a.rgb * rim * under * (diffuse * 1.5 * albedo + streak);
  }
#endif
`,$=(e,t=0,a=1)=>Math.max(t,Math.min(a,e)),h=(e,t,a)=>{const o=$((a-e)/(t-e));return o*o*(3-2*o)},m=365,Ce=4.6,De=e=>Math.exp(-e*e/2)/2.5066,Pe=e=>{const t=1/(1+.2316419*Math.abs(e)),a=De(e)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return e>0?1-a:a},we=(e,t=0,a=Ce)=>{const o=(e-t)/a;return a*(De(o)+o*Pe(o))},Pt=e=>e>40.4?-124.1:e>34.5?-120.6-(e-34.5)*.6:-117.3-(e-32.5)*1.6,It=e=>e>41?-70.2+(e-41)*.6:e>35?-75.6+(e-35)*.9:e>30.5?-81.2+(e-30.5)*1.2:-80.1;function Te(e,t,a=0){const o=Math.cos(e*Math.PI/180),s=Math.max(0,(t-Pt(e))*o),c=Math.max(0,(It(e)-t)*o),n=Math.exp(-((s/3)**1.8)),l=Math.exp(-((c/1.5)**1.4)),d=h(0,3,s)*h(-102,-106,t),_=d*h(37,33.6,e),r=h(40.5,44,e),i=25.4-.8*(e-25.6)-.22*Math.max(0,e-43),p=17.2-.45*(e-34),g=i*(1-n)+p*n+d*2.6+_*2.6*(1-h(900,2100,a)*1.4)-l*r*2-a*(.0044+.0012*h(1500,2800,a)),u=(4.9+Math.max(0,e-25.4)*.62-l*(.6+2.6*h(30,40,e))+_*1.5-Math.min(2.6,a*8e-4))*(1-n)+(3.4+Math.max(0,e-33)*.21)*n,S=h(-101,-112,t)*h(39,45,e)*(1-.55*n);return{lat:e,lon:t,height:a,mean:g+3*S,swing:Math.max(2.2,u-3.4*S),late:30+n*18+l*6,rain:(1.15+.95*h(-96,-84,t)+.8*l+3.2*n*h(34,44,e)-.4*d)*(1+1.1*h(1500,3e3,a)*d)}}const J=(e,t)=>e.mean+e.swing*Math.cos((t-172-e.late)/m*2*Math.PI),Ot=e=>23.44*Math.sin(2*Math.PI*(e*m-80)/m)*Math.PI/180;function Ht(e,t){const a=e*Math.PI/180;return 24/Math.PI*Math.acos($(-Math.tan(a)*Math.tan(Ot(t)),-1,1))}const $t=9.2,me=500,ue=-1500,de=17;function le(e,t){const a=new Float32Array(m),o=[];let s=0;for(let c=-t;c<=t;c+=3){const n=Math.exp(-c*c*3.1/(t*t));o.push(n),s+=n}for(let c=0;c<m;c++){let n=0;for(let l=0;l<o.length;l++)n+=e[(c-t+l*3+m)%m]*o[l];a[c]=n/s}return a}function ze(e){const t=new Float32Array(m),a=new Float32Array(m),o=8-3.4*h(1800,2800,e.height);let s=0;for(let c=0;c<m*2;c++){const n=J(e,c%m),l=1.9*e.rain*Pe((1.1-n)/Ce),d=2.2*we(n,.25,o)+.08*Math.min(s,21);s=Math.max(0,s+l-d),t[c%m]=s,a[c%m]=Math.max(1-Math.exp(-s/$t),l/(l+d*.62+.02)*h(.15,.5,l))}return{swe:t,cover:le(a,30)}}const pe=e=>h(.2,.75,1/(1+Math.exp(-e))),Ut=130,Fe=e=>{const t=$(e,.0025,.9975);return Math.log(t/(1-t))};function Ie(e,t,a=0){const o=Te(e,t,a),s=[],c=f=>(f%m+m)%m,n=196;for(let f=0;f<de;f++)s.push(ze(Te(e,t,a+ue+f*me)).cover);const l=ze(o),d=new Float32Array(m),_=new Float32Array(m),r=new Float32Array(m),i=new Float32Array(m);let p=0,g=0,u=0;for(let f=0;f<m*2;f++){const x=J(o,f%m);p=Math.max(0,p+Math.max(-9,-x-.6)*(x<0?1:2.3)),d[f%m]=.022*Math.sqrt(p),_[f%m]=h(.015,.16,d[f%m])}const S=le(d,18),F=le(_,21),M=h(0,6,o.mean-o.swing)*h(23,26.5,o.mean+o.swing),E=new Float32Array(m),k=h(2.5,3.3,o.rain);let b=0,w=0;for(let f=0;f<m*2;f++){const x=J(o,f%m);b+=((.72*h(10,5,x)+.28*h(3,-3,x))*(1-k)-b)*.09,w=$(w+.1*h(13,8,x)-.05*h(15,19,x)),E[f%m]=$((b-.03)/.97)*(1-M)+w*M}const A=le(E,15);for(let f=0;f<m;f++)g+=we(J(o,f),5),r[f]=g;const y=$(g/1700,.22,1),v=Math.min(20,o.mean+o.swing-1);for(let f=0;f<m;f++){const x=(n+f)%m,C=J(o,x);f<250&&(u+=we(v-C,0)*h(14,11.6,Ht(e,x/m))*(1+.5*h(8,2,C))),i[x]=u}const z=o.mean-o.swing,B=h(8.5,14,z),q=h(8,14,z),R=h(-102,-105,t)*h(-118.5,-116.5,t)*h(37.5,36,e)*(1-h(1600,2300,a)),N=(f,x)=>{const C=c(x),P=Math.floor(C),K=C-P,L=f[(P+1)%m];return P===n-1||P===m-1&&f===r?f[P]:f[P]*(1-K)+L*K};return{climate:o,coldest:z,keep:B,mild:q,at(f){const x=c(f*m),C=J(o,x),P=N(l.swe,x),K=N(l.cover,x),L=x>=n,We=N(r,x)/y,te=N(i,x),Z=(O,ne)=>L?0:h(O,ne,We),Ge=1-h(185,520,te)*(1-Z(170,430))*(1-B),Ve=h(18,262,te)*(1-Z(45,175))*(1-q*.8)*(1-R*.4),je=Z(90,240)*(L?0:1-Z(280,500))*(1-B*.85)*(1-R*.5),Ke=h(120,420,te)*(1-.3*h(500,1100,te))*(1-Z(0,150))*(1-B)*(1-R*.6),fe=O=>N(s[O],x);let he=a+ue+(de-1)*me;for(let O=1;O<de;O++)if(fe(O)>.5){const ne=fe(O-1);he=a+ue+(O-1+$((.5-ne)/Math.max(1e-4,fe(O)-ne)))*me;break}const Y=he-a,ae=Fe(K),Ae=Math.max(he,a+500),Le=$(-ae*Y/(Y*Y+3600)+.004*3600/(Y*Y+3600),0,.02)*(1-h(300,900,Math.abs(Y))),oe=pe(ae),Ye=N(S,x),Je=N(A,x),Xe=Math.max(0,pe(Fe(N(l.cover,x-5)))-oe),Ze=$(h(.01,.9,oe)*(.1+.9*h(-9,2,C))+.75*Xe*h(-2,4,C));return{phase:f,day:x,tempC:C,snow:oe,snowDepth:P*.0042+oe*.04,snowBase:ae,snowSlope:Le,snowLine:Ae,autumn:Ve,leaf:Ge,bloom:je,litter:Ke,dormant:Je,hills:pe(Math.max(ae+Le*300,(a+(t<-102?2e3:400)-Ae)/Ut)),ice:N(F,x),iceDepth:Ye,wet:Ze,cold:h(3,-2,C)}}}}function Wt(e){const t=(a,o,s)=>{let c=.25,n=null;for(let l=a;l<=o;l+=2){const d=e.at(l/m),_=s(d)*(1-d.snow);_>c&&(c=_,n=l/m)}return n};return{spring:t(45,165,a=>a.bloom),autumn:t(240,350,a=>a.autumn*Math.sqrt(a.leaf))}}const Oe=["January","February","March","April","May","June","July","August","September","October","November","December"],xe=[0,31,59,90,120,151,181,212,243,273,304,334,365];function He(e){const t=(e%1+1)%1*m;let a=0;for(;a<11&&xe[a+1]<=t;)a++;return{index:a,name:Oe[a],day:Math.floor(t-xe[a])+1}}function $e(e){const t=(e%1+1)%1*m;return t<35?"Midwinter":t<60?"Late winter":t<91?"Early spring":t<121?"Spring":t<152?"Late spring":t<181?"Early summer":t<213?"Midsummer":t<244?"Late summer":t<273?"Early autumn":t<304?"Autumn":t<335?"Late autumn":t<355?"Early winter":"Midwinter"}const _e={winter:.055,spring:.345,summer:.54,autumn:.78,fall:.78};function la(e){if(e==null||e==="")return null;const t=String(e).toLowerCase(),a=Number(t);if(Number.isFinite(a))return(a%1+1)%1;if(t in _e)return _e[t];const o=Oe.findIndex(s=>s.toLowerCase().startsWith(t.slice(0,3)));return o<0?null:(xe[o]+15)/m}const Gt=.54;let X=Ie(45,-93,260),Ee="",V=Gt,Ue=null;const Vt=(e,t,a)=>{const o=Math.max(0,Math.min(1,(a-e)/(t-e)));return o*o*(3-2*o)};function ca(e,t,a=0){const o=`${e.toFixed(2)},${t.toFixed(2)},${Math.round(a/20)}`;return o!==Ee&&(Ee=o,X=Ie(e,t,a),Ue=null),jt(V)}function jt(e){V=(e%1+1)%1;const t=X.at(V),a=He(V),o=X.climate;return ke(t)||At(),T.uSnow.value=t.snow,T.uAutumn.value=t.autumn,T.uLeaf.value=t.leaf,T.uIce.value=t.ice,T.uBloom.value=t.bloom,T.uDormant.value=t.dormant,T.uLitter.value=t.litter,Object.assign(T.season,{phase:V,month:a.index,label:`${a.name} ${a.day}`,name:$e(V),tempC:t.tempC,height:o.height,rain:o.rain,snowDepth:t.snowDepth,ice:t.iceDepth,snowy:t.snow,warm:X.keep}),I[4].setRGB(t.snowBase,t.snowSlope,o.height),T.season.lon=o.lon,T.season.thaw=t.wet,I[5].g=t.autumn,I[5].b=t.litter,Kt(),I[6].setRGB(Math.max(t.snow,t.hills)>.002?1:0,t.snowLine,t.ice),I[7].setRGB(1-Vt(13,18,t.tempC),t.iceDepth,t.dormant),t}const fa=()=>V,ha=()=>Ue??=Wt(X);function Kt(){I[5].r=T.uWet.value=T.season.thaw+(1-T.season.thaw)*T.weather.film}const ma=e=>ke(X.at((e%1+1)%1)),ua=e=>{const t=He(e);return{name:$e(e),month:t.name,day:t.day}},Yt={pond:1.15,lake:1,river:.34,stream:.55,canal:.8,bay:.5,ocean:0,pool:1.1,basin:1.15},da=[.8,1.15,1,.34,.55,.8,.5,0,1.1,1.15];function pa(e,t=20,a=2,o=T.season){const s=Yt[e]??.8;return Math.max(0,(o.ice??0)*s*(1+.12*Math.exp(-Math.max(0,t)/9))-.05*(1-Math.exp(-Math.max(0,t)/30))*Math.min(1.4,a/3)*(s<1?1.6:1))}export{Ot as A,Re as B,da as F,ta as L,aa as R,qt as S,oa as W,ha as a,ua as b,I as c,jt as d,Gt as e,ea as f,fa as g,ma as h,pa as i,ca as j,Be as k,Q as l,na as m,sa as n,Et as o,la as p,kt as q,U as r,Rt as s,ra as t,Kt as u,Qt as v,ee as w,ia as x,J as y,Te as z};
