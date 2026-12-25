import{e as w}from"./environment-Dwr4cosq.js";import{t as Ae,n as ft,u as mt,L as ue,c as ut,Y as ht,R as dt,ba as pt,ak as vt,aH as gt,bb as ce,I as wt,P as xt,af as bt,ay as fe,aE as yt,aw as Mt,D as At,V as Lt,ah as St,M as Tt,ad as zt,av as _t,i as Ft,aO as Et,h as kt,aP as Rt}from"./three.module-j9SvDO2U.js";import{s as Bt,d as Pe,g as qt}from"./season-shade-B3Cb3uwg.js";const Re=e=>(e%512+512)%512,Nt=e=>e-Math.floor(e),fa=(e,t)=>Nt(Re(Math.floor(e/3))*.754877666+Re(Math.floor(t/3))*.569840291),Oe=`
float lampTurn(vec2 at){vec2 q=mod(floor(at/3.),512.);return fract(q.x*.754877666+q.y*.569840291);}
// night: 0 day .. 1 night. A lamp starts weakly under a bright sky and reaches its strength as the eye opens.
float lampOn(float turn,float night){float from=.12+.56*turn;return smoothstep(from,from+.035,night)*mix(.62,1.,night);}
`,N=256,U=.75,Y=N*U,be=(e,t,a)=>{const[o,i,l,r]=e.bounds;return l>=t-28&&r>=a-28&&o<=t+Y+28&&i<=a+Y+28},Le=new Ae(new Uint8Array(4),1,1);Le.needsUpdate=!0;const te={localHeights:{value:Le},localBox:{value:new ft},localLeaves:w.uLeaf};function Ct(e,t,a,o,i){e.fill(0);const l=s=>Math.min(255,Math.max(0,Math.round(s-o))),r=[];for(const s of t){if(!s.shown||!be(s,a,i))continue;const u=s.meta?.vegetation?.list;let _=0;for(const c of s.colliders??[])if(c.kind==="tree"){const f=u?.[_++];if(!f||c.gone||f.gone||f.x!==c.x||f.z!==c.z||f.h<2)continue;const v=(f.x-a)/U-.5,x=(f.z-i)/U-.5,h=Math.min(14,f.r)/U;if(v+h<0||v-h>=N||x+h<0||x-h>=N||!(h>0))continue;const T=c.y0+.5;for(let z=Math.max(0,Math.ceil(x-h));z<=Math.min(N-1,x+h);z++)for(let L=Math.max(0,Math.ceil(v-h));L<=Math.min(N-1,v+h);L++){const k=((L-v)**2+(z-x)**2)/(h*h);if(k>1)continue;const F=(z*N+L)*4,S=Math.sqrt(1-k),y=l(T+f.h*(.63+.37*S));e[F+3]&&(!e[F+2]||e[F]>=y)||(e[F]=y,e[F+1]=l(T+f.h*(.63-.38*S)),e[F+2]=255,e[F+3]=255)}}else if(c.kind==="building"&&c.ring&&!c.gone&&!c.standin&&c.y1>o&&c.y1-c.y0>1){const f=c.box;if(f&&(f[2]<a||f[0]>=a+Y||f[3]<i||f[1]>=i+Y))continue;const v=c.ring,x=l(c.y1),h=l(c.y0);let T=f?.[1]??1/0,z=f?.[3]??-1/0;if(!f)for(const L of v)T=Math.min(T,L[1]),z=Math.max(z,L[1]);for(let L=Math.max(0,Math.ceil((T-i)/U-.5));L<N&&i+(L+.5)*U<z;L++){let k=0;const F=i+(L+.5)*U;for(let S=0,y=v[v.length-1];S<v.length;y=v[S++]){const M=v[S];y[1]>F!=M[1]>F&&(r[k++]=(y[0]+(F-y[1])*(M[0]-y[0])/(M[1]-y[1])-a)/U-.5)}if(k>2)r.length=k,r.sort((S,y)=>S-y);else if(k===2&&r[0]>r[1]){const S=r[1];r[1]=r[0],r[0]=S}for(let S=1;S<k;S+=2)for(let y=Math.max(0,Math.ceil(r[S-1]));y<N&&y<r[S];y++){const M=(L*N+y)*4,A=e[M+3]&&!e[M+2];e[M]=A?Math.max(e[M],x):x,e[M+1]=A?Math.min(e[M+1],h):h,e[M+2]=0,e[M+3]=255}}}}}function ma(e,t=!0){const a=te.localBox.value;if(a.set(0,0,0,0),!t)return null;const o=new Uint8Array(N*N*4),i=new Ae(o,N,N);i.generateMipmaps=!0,i.minFilter=mt,i.magFilter=ue,te.localHeights.value=i;let l=!0,r=-1,s=0;const u={updates:0,ms:0,worst:0},_=e.onTile((c,f)=>{(!f||be(f,a.x,a.z))&&(l=!0)});return{stats:u,update(c){const f=12*Math.round(c.x/12)-Y/2,v=12*Math.round(c.z/12)-Y/2,x=24*Math.round(c.y/24)-72;let h=0;for(const z of e.tiles.values())z.shown&&be(z,f,v)&&h++;if(!l&&h===s&&r===e.destroyed?.size&&f===a.x&&x===a.y&&v===a.z)return;s=h;const T=performance.now();l=!1,r=e.destroyed?.size,Ct(o,e.tiles.values(),f,x,v),a.set(f,x,v,1/Y),i.needsUpdate=!0,u.updates++,u.ms=performance.now()-T,u.worst=Math.max(u.worst,u.ms)},dispose(){_?.(),i.dispose(),te.localHeights.value===i&&(te.localHeights.value=Le,a.w=0)}}}const ua=`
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
`,He=`
float bHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}`,Dt=`
${He}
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
`,Pt=`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
`,Ot=`vWPos=(modelMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*objectNormal);
vTone=color*color;
`;let H=null;function Ht(){if(H)return H;const e=new Uint8Array(256*256);let t=2654435769;for(let a=0;a<e.length;a++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825)+1831565813|0,e[a]=(t^t>>>15)>>>0&255;return H=new Ae(e,256,256,ht),H.wrapS=H.wrapT=dt,H.magFilter=H.minFilter=ue,H.needsUpdate=!0,H}const It=`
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
`,ha=`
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
`,da=`
float wallWeather(float field,float streak,float foot,float head,float px) {
  float rain=smoothstep(.48,.91,streak)*(1.-smoothstep(.18,.65,px));
  float splash=1.-smoothstep(.02,.43+.47*field,foot);
  float drip=1.-smoothstep(.04,1.15+1.8*field,head);
  return 1.014+(field-.5)*.22-rain*(.051+.105*drip)-splash*(.10+.085*rain);
}
`,$t=`
float shopTrade(float id) {return bHash(vec2(mod(id,256.),71.));}
float shopLight(float id,float trade) {
  float shift=id>=256.?tenantLight(trade,true):tenantLight(.36+.64*trade,false);
  return mix(.07+.17*step(.74,trade),.89,shift);
}
`,Ut=`
if (vUV2.y<13. && gRough>.45 && uNight<1.) {
  float shade=1.-smoothstep(.01,.25,reflectedLight.directDiffuse.g);
  float bounce=shade*(1.-uNight)*(1.-smoothstep(2.,13.,vUV2.y))*smoothstep(.45,.68,gRough);
  reflectedLight.indirectDiffuse*=1.+bounce*vec3(.17,.105,.038);
}
`;function pa(e,{vertexPars:t="",vertexMain:a="",pars:o="",surface:i,afterLights:l="",options:r={},uniforms:s={}}){const u=new ut({vertexColors:!0,roughness:1,metalness:0,...r});u.name=e,u.onBeforeCompile=c=>{Object.assign(c.uniforms,s,te,{uBldgNoise:{value:Ht()}}),c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
`+Pt+t).replace("#include <color_vertex>","").replace("#include <color_pars_vertex>","").replace("#include <begin_vertex>",`#include <begin_vertex>
`+Ot+a),c.fragmentShader=c.fragmentShader.replace("#include <color_pars_fragment>",`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
${Oe}
${Dt}`).replace("#include <lights_pars_begin>",`#include <lights_pars_begin>
${o}`).replace("#include <color_fragment>",`
gRough=.8;gMetal=0.;gAO=1.;gSun=1.;gF0=.04;gEmissive=vec3(0.);gNm=vec3(0.,0.,1.);
gN=normalize(vWNrm);
#ifdef DOUBLE_SIDED
if (!gl_FrontFacing) gN=-gN;
#endif
gT=abs(gN.y)>.97?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),gN));
gB=cross(gN,gT);
diffuseColor.rgb=vTone;
${i}`).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRough;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMetal;").replace("#include <normal_fragment_maps>","normal=normalize((viewMatrix*vec4(normalize(gT*gNm.x+gB*gNm.y+gN*gNm.z),0.)).xyz);").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gEmissive;").replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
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
${e==="wall"||e==="facade"?Ut:""}
${l}`)},Bt(u,e==="roof"||e==="far"?"roof":/^(trim|detail|prop)/.test(e)?"thing":"wall");const _="bldg-"+e+"-9";return u.customProgramCacheKey=()=>_,u}const va=`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`,oe=896,G=896,me=16,I=512,Se=G+I,ye=(oe-I)/2,Ie=Array.from({length:8},()=>{const e=new pt(16777215,1,.01,.01);return e.name="uniform carrier",e}),P=Ie.map(e=>e.color),Wt={value:null},Gt=`
// Returns cover and ceiling height. Edges soften over one texel, then fade out at the rim of the map.
vec2 ceilingAt(sampler2D atlas,vec3 origin,vec2 point){
  vec2 at=point-origin.xy-${ye.toFixed(1)};
  float edge=max(abs(at.x-${I/2}.),abs(at.y-${I/2}.));
  if(edge>=${(I*.48).toFixed(1)}) return vec2(0.);
  vec2 s=textureLod(atlas,(at+vec2(0.,${G}.))/vec2(${G}.,${Se}.),0.).rg;
  // Keep the full bilinear footprint out to the first open texel. A
  // second steep smoothstep here made the bank end in a hard line.
  float cover=s.r*(1.-smoothstep(${(I*.38).toFixed(1)},${(I*.48).toFixed(1)},edge));
  return vec2(cover,s.g/max(s.r,.05)-512.+origin.z);
}`,$e=.12;function Vt(e,t,a=new Float32Array(9),o=0){const{x:i,z:l,ux:r,uz:s,reach:u}=t,_=t.lensY??t.y-(t.high??2.6)+.82;if(a.fill(u,o,o+9),!e?.colliders)return a;const c=u*.5;for(const f of e.colliders(i+r*c,l+s*c,c*1.17,!0)){if(f.gone||f.type!=="prism"||f.material==="glass"||f.y0>_||f.y1<_||!(f.kind==="building"||f.kind==="wall"||f.kind==="poolwall"))continue;const v=f.ring;for(let x=0,h=v.length-1;x<v.length;h=x++){const T=v[h],z=v[x],L=T[0]-i,k=T[1]-l,F=z[0]-T[0],S=z[1]-T[1],y=L*r+k*s,M=L*s-k*r,A=F*r+S*s,d=F*s-S*r;if(!(Math.max(y,y+A)<0||Math.min(y,y+A)>u||Math.min(M,M+d)>u*.3||Math.max(M,M+d)<-u*.3))for(let E=0;E<9;E++){const q=(E-4)*$e,R=(y*q-M)/(d-A*q);if(!(R>=0&&R<=1))continue;const B=y+A*R;B>=0&&B<a[o+E]&&(a[o+E]=B)}}}return a}const jt=`
${He}
${It}
${$t}
${Oe}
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
  gl_Position=vec4((vAt-field.xy)/${oe.toFixed(1)}*2.-1.,0.,1.);
}`,Kt=`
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
    float ahead=s*vPlace.w,ray=clamp(4.+x/(max(.1,ahead)*${$e}),0.,7.999);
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
}`;function ga({renderer:e,scene:t,world:a}){const o=new vt(G,Se,{count:2,type:gt,depthBuffer:!1,minFilter:ue,magFilter:ue,generateMipmaps:!1});ce.LTC_FLOAT_1=ce.LTC_HALF_1=o.textures[0],Wt.value=o.textures[0],ce.LTC_FLOAT_2=ce.LTC_HALF_2=o.textures[1],t.add(...Ie);const i={field:{value:new Lt},night:w.uNight,uHour:w.uHour},l=new wt().copy(new xt(1,1).rotateX(-Math.PI/2)),r=new bt({glslVersion:St,vertexShader:jt,fragmentShader:Kt,uniforms:i,depthTest:!1,depthWrite:!1,side:At,blending:Mt,blendEquation:yt,blendSrc:fe,blendDst:fe,blendSrcAlpha:fe,blendDstAlpha:fe,transparent:!0}),s=new Tt(l,r),u=new zt,_=new _t(-1,1,1,-1,0,1);s.frustumCulled=!1,u.add(s);const c=20;let f=0,v=null,x=null,h=0,T=0,z=!0,L=null,k=!0;function F(A){if(A<=f)return;f=Math.max(512,A*2);const d=v;v=new Float32Array(f*c),d&&v.set(d),x&&l.dispose(),k=!0,x=new Et(v,c,1),x.setUsage(kt),["place","tone","aim","stopsA","stopsB"].forEach((E,q)=>l.setAttribute(E,new Rt(x,4,q*4)))}F(1);const S=(A,d,E,q,R,B,O,V,j,C,g=0)=>{F(h+1),v.set([A,d,E,q,R[0]*B,R[1]*B,R[2]*B,O,V,j,C,g],h*c),v[++h*c-1]=-1},y=new Ft,M=(A,d,E,q)=>{o.viewport.set(A,d,E,q),o.scissor.set(A,d,E,q),o.scissorTest=!0};return{still(A){h=0;for(const d of A){const E=d.suite!=null?d.lobby?5:4:d.wall?3:d.road?2.25:d.throw?2:0;S(d.x,d.y,d.z,d.r,d.rgb,d.k,d.high,d.ux??0,d.uz??0,E,d.throw??0),d.suite!=null?v[h*c-8]=d.suite:d.turn!==void 0&&(v[h*c-1]=d.turn)}T=h,w.town.value=1-Math.exp(-h/70),k=!0},set shelter(A){L=A},update(A){const d=w.uNight.value>.02,E=d||P[6].r>.5||P[5].r>.004||w.uRain.value>0,q=Math.round(A.x/me)*me-oe/2,R=Math.round(A.z/me)*me-oe/2,B=Math.round(A.y/64)*64;E&&(i.field.value.set(q,R,B),P[2].setRGB(q,R,B));let O=0;if(E&&L&&(M(0,G,I,I),O=L.draw(e,o,q+ye,R+ye,B)?1:0),P[3].setRGB(d?1:0,O,P[3].b),M(0,0,G,G),!d){z||(z=!0,e.setRenderTarget(o),e.clear(),e.setRenderTarget(null));return}z=!1,h=T;for(const b of w.beams)S(b.x,b.y,b.z,b.reach,b.rgb,b.k,b.high??2.6,b.ux,b.uz,1),Vt(a,b,v,h*c-9);for(const b of w.glows)S(b.x,b.y,b.z,b.r,b.rgb,b.k,b.high??2,0,0,0);l.instanceCount=h,s.visible=h>0;const V=k?0:T;h>V&&(x.clearUpdateRanges(),x.addUpdateRange(V*c,(h-V)*c),x.needsUpdate=!0),k=!1;const{autoClear:j,toneMapping:C}=e,g=e.shadowMap.autoUpdate,p=e.getClearAlpha();e.getClearColor(y),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0),e.setRenderTarget(o),e.render(u,_),e.setRenderTarget(null),e.setClearColor(y,p),Object.assign(e,{autoClear:j,toneMapping:C}),e.shadowMap.autoUpdate=g}}}const wa=`
#if NUM_RECT_AREA_LIGHTS > 3
  ${Gt}
  float lampFilm = 0.0;
  vec3 lampLight( vec3 viewPoint, vec3 n, vec3 albedo ) {
    vec3 p = ( vec4( viewPoint, 0.0 ) * viewMatrix ).xyz + cameraPosition;
    vec2 at = ( p.xz - rectAreaLights[ 2 ].color.xy ) * ${(1/oe).toFixed(9)}, q = abs( at * 2.0 - 1.0 );
    float rim = 1.0 - smoothstep( .78, .97, max( q.x, q.y ) );
    if ( rim <= 0.0 ) return vec3( 0.0 );
    at.y *= ${(G/Se).toFixed(9)};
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
`,W=(e,t=0,a=1)=>Math.max(t,Math.min(a,e)),n=(e,t,a)=>{const o=W((a-e)/(t-e));return o*o*(3-2*o)},m=365,Ue=4.6,We=e=>Math.exp(-e*e/2)/2.5066,Ge=e=>{const t=1/(1+.2316419*Math.abs(e)),a=We(e)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return e>0?1-a:a},Yt=(e,t=0,a=Ue)=>{const o=(e-t)/a;return a*(We(o)+o*Ge(o))},Jt=e=>e>40.4?-124.1:e>34.5?-120.6-(e-34.5)*.6:-117.3-(e-32.5)*1.6,Xt=e=>e>41?-70.2+(e-41)*.6:e>35?-75.6+(e-35)*.9:e>30.5?-81.2+(e-30.5)*1.2:-80.1;function Be(e,t,a=0){const o=Math.cos(e*Math.PI/180),i=Math.max(0,(t-Jt(e))*o),l=Math.max(0,(Xt(e)-t)*o),r=Math.exp(-((i/3)**1.8)),s=Math.exp(-((l/1.5)**1.4)),u=n(0,3,i)*n(-102,-106,t),_=u*n(37,33.6,e),c=n(40.5,44,e),f=25.4-.8*(e-25.6)-.22*Math.max(0,e-43),v=17.2-.45*(e-34),x=f*(1-r)+v*r+u*2.6+_*2.6*(1-n(900,2100,a)*1.4)-s*c*2-a*(.0044+.0012*n(1500,2800,a)),h=(4.9+Math.max(0,e-25.4)*.62-s*(.6+2.6*n(30,40,e))+_*1.5-Math.min(2.6,a*8e-4))*(1-r)+(3.4+Math.max(0,e-33)*.21)*r,T=n(-101,-112,t)*n(39,45,e)*(1-.55*r);return{lat:e,lon:t,height:a,mean:x+3*T,swing:Math.max(2.2,h-3.4*T),late:30+r*18+s*6,rain:(1.15+.95*n(-96,-84,t)+.8*s+3.2*r*n(34,44,e)-.4*u)*(1+1.1*n(1500,3e3,a)*u)}}const Z=(e,t)=>e.mean+e.swing*Math.cos((t-172-e.late)/m*2*Math.PI),xa=e=>23.44*Math.sin(2*Math.PI*(e*m-80)/m)*Math.PI/180,Zt=9.2,ve=500,ge=-1500,we=17;function ae(e,t){const a=new Float32Array(m),o=[];let i=0;for(let l=-t;l<=t;l+=3){const r=Math.exp(-l*l*3.1/(t*t));o.push(r),i+=r}for(let l=0;l<m;l++){let r=0;for(let s=0;s<o.length;s++)r+=e[(l-t+s*3+m)%m]*o[s];a[l]=r/i}return a}function qe(e){const t=new Float32Array(m),a=new Float32Array(m),o=8-3.4*n(1800,2800,e.height);let i=0;for(let l=0;l<m*2;l++){const r=Z(e,l%m),s=1.9*e.rain*Ge((1.1-r)/Ue),u=2.2*Yt(r,.25,o)+.08*Math.min(i,21);i=Math.max(0,i+s-u),t[l%m]=i,a[l%m]=Math.max(1-Math.exp(-i/Zt),s/(s+u*.62+.02)*n(.15,.5,s))}return{swe:t,cover:ae(a,30)}}const xe=e=>n(.2,.75,1/(1+Math.exp(-e))),Qt=130,Ne=e=>{const t=W(e,.0025,.9975);return Math.log(t/(1-t))};function Ve(e,t,a=0){const o=Be(e,t,a),i=[],l=g=>(g%m+m)%m,r=196;for(let g=0;g<we;g++)i.push(qe(Be(e,t,a+ge+g*ve)).cover);const s=qe(o),u=new Float32Array(m),_=new Float32Array(m);let c=0;for(let g=0;g<m*2;g++){const p=Z(o,g%m);c=Math.max(0,c+Math.max(-9,-p-.6)*(p<0?1:2.3)),u[g%m]=.022*Math.sqrt(c),_[g%m]=n(.015,.16,u[g%m])}const f=ae(u,18),v=ae(_,21),x=n(2.3,9,o.mean-o.swing)*n(23,26.5,o.mean+o.swing),h=new Float32Array(m),T=n(2.5,3.3,o.rain);let z=0,L=0;for(let g=0;g<m*2;g++){const p=Z(o,g%m),b=.75*n(12,6,p)*(1-T),$=n(17,6.3,p);z+=(b-z)*(b>z?.02:.06),L+=($-L)*($>L?.3:.13),h[g%m]=W((z*(1-x)+L*x-.03)/.97)}const k=ae(h,15),F=-117.2-(e-33.5)*.62,S=n(F+.2,F-.6,t)*n(42,39.5,e)*n(0,5,o.mean-o.swing),y=n(24.5,28,o.mean+o.swing),M=13+y*(5+4*n(1.7,1.25,o.rain)),A=new Float32Array(m);let d=0;for(let g=0;g<m*2;g++){const p=Z(o,g%m);d=W(d+.05*n(M,M-7,p)-.045*n(M-6,M+1,p)),A[g%m]=W((d-.04)/.96)*(1-.7*T)*(1-S)}const E=ae(A,15),q=ea(o),R=o.mean-o.swing,B=n(-102,-105,t)*n(-118.5,-116.5,t)*n(37.5,36,e)*(1-n(1600,2300,a)),O=Math.max(n(13,19,R),.42*B*n(8.5,11.5,R)),V=297+2.2*(o.mean-10)+1.95*Math.max(0,R-3),j=132-3.1*(o.mean-10)-2.1*Math.max(0,R-3),C=(g,p)=>{const b=l(p),$=Math.floor(b),ne=b-$;return g[$]*(1-ne)+g[($+1)%m]*ne};return{climate:o,coldest:R,keep:O,at(g){const p=l(g*m),b=Z(o,p),$=C(s.swe,p),ne=C(s.cover,p),he=p>=r,ee=(D,X)=>n(j+D,j+X,he?p-m:p),se=(he?p:p+m)-V,Te=1-n(-47,47,se)*(1-ee(-38,38))*(1-O),Xe=n(-54,19,se)*(1-ee(-66,-34))*(1-O*.8)*(1-B*.4),Ze=ee(-50,-20)*(1-ee(-14,24))*(1-O*.85)*(1-B*.5),Qe=n(-32,34,se)*(1-.45*n(34,130,se))*(1-ee(-75,-25))*(1-O)*(1-B*.6),de=D=>C(i[D],p);let pe=a+ge+(we-1)*ve;for(let D=1;D<we;D++)if(de(D)>.5){const X=de(D-1);pe=a+ge+(D-1+W((.5-X)/Math.max(1e-4,de(D)-X)))*ve;break}const J=pe-a,re=Ne(ne),ze=Math.max(pe,a+500),_e=W(-re*J/(J*J+3600)+.004*3600/(J*J+3600),0,.02)*(1-n(300,900,Math.abs(J))),ie=xe(re),et=C(f,p),Fe=C(k,p),tt=Math.max(0,xe(Ne(C(s.cover,p-5)))-ie),at=W(n(.01,.9,ie)*(.1+.9*n(-9,2,b))+.75*tt*n(-2,4,b)),ot=n(330,440,p<r?p+m:p),nt=n(-97,-92,t)*n(38.5,34,e),st=C(E,p),Ee=S*n(325,375,p<r?p+m:p)*(1-(he?0:n(105,150,p))),le=(D,X,lt)=>D.map((ke,ct)=>ke+(X[ct]-ke)*lt),rt=le(le([.172,.16,.1],[.202,.176,.113],n(.6,1,Fe)),[.276,.239,.152],x),it=Ee>0?[.11,.135,.074]:le(le([.25,.205,.136],[.252,.181,.117],nt),[.22,.193,.14],ot*.7);return{phase:g,day:p,since:l(p-j+150)-150,tempC:b,rest:rt,wild:it,cured:Math.max(st,Ee),moss:T*(1-Te),field:q.at(p),snow:ie,snowDepth:$*.0042+ie*.04,snowBase:re,snowSlope:_e,snowLine:ze,autumn:Xe,leaf:Te,bloom:Ze,litter:Qe,dormant:Fe,hills:xe(Math.max(re+_e*300,(a+(t<-102?2e3:400)-ze)/Qt)),ice:C(v,p),iceDepth:et,wet:at,cold:n(3,-2,b)}}}}function ea(e){const t=s=>Z(e,(s%m+m)%m);let a=60,o=0,i=0;for(;a<150&&t(a)<14.5;)a++;for(o=a;o<290&&i<1650&&(o<220||t(o)>12.5);o++)i+=Math.min(17,Math.max(0,t(o)-10));o=Math.max(o,212);const l=Math.min(a+66,192),r=o+32;return{sown:a,ripe:o,cut:r,at(s){const u=n(r-9,r+9,s),_=n(a-24,a-4,s);return{grown:n(a+8,l,s)*(1-u),ripe:n(o-24,o+14,s),stubble:s>=200?u*(1-.35*n(325,435,s)):(1-.35*n(-40,70,s))*(1-_)}}}}function ta(e){const t=(a,o,i)=>{let l=.25,r=null;for(let s=a;s<=o;s+=2){const u=e.at(s/m),_=i(u)*(1-u.snow);_>l&&(l=_,r=s/m)}return r};return{spring:t(45,165,a=>a.bloom),autumn:t(240,350,a=>a.autumn*a.leaf**1.2)}}const je=["January","February","March","April","May","June","July","August","September","October","November","December"],Me=[0,31,59,90,120,151,181,212,243,273,304,334,365];function Ke(e){const t=(e%1+1)%1*m;let a=0;for(;a<11&&Me[a+1]<=t;)a++;return{index:a,name:je[a],day:Math.floor(t-Me[a])+1}}function Ye(e){const t=(e%1+1)%1*m;return t<35?"Midwinter":t<60?"Late winter":t<91?"Early spring":t<121?"Spring":t<152?"Late spring":t<181?"Early summer":t<213?"Midsummer":t<244?"Late summer":t<273?"Early autumn":t<304?"Autumn":t<335?"Late autumn":t<355?"Early winter":"Midwinter"}const Ce={winter:.055,spring:.345,summer:.54,autumn:.78,fall:.78};function ba(e){if(e==null||e==="")return null;const t=String(e).toLowerCase(),a=Number(t);if(Number.isFinite(a))return(a%1+1)%1;if(t in Ce)return Ce[t];const o=je.findIndex(i=>i.toLowerCase().startsWith(t.slice(0,3)));return o<0?null:(Me[o]+15)/m}const aa=.54;let Q=Ve(45,-93,260),De="",K=aa,Je=null;const oa=(e,t,a)=>{const o=Math.max(0,Math.min(1,(a-e)/(t-e)));return o*o*(3-2*o)};function ya(e,t,a=0){const o=`${e.toFixed(2)},${t.toFixed(2)},${Math.round(a/20)}`;return w.place.lat=e,w.place.lon=t,o!==De&&(De=o,Q=Ve(e,t,a),Je=null),na(K)}function na(e){K=(e%1+1)%1;const t=Q.at(K),a=Ke(K),o=Q.climate;return Pe(t)||qt(),w.uSnow.value=t.snow,w.uAutumn.value=t.autumn,w.uLeaf.value=t.leaf,w.uIce.value=t.ice,w.uBloom.value=t.bloom,w.uDormant.value=t.dormant,w.uLitter.value=t.litter,w.uDay.value=t.since,w.uMoss.value=t.moss,w.uRest.value.set(...t.rest),w.uWild.value.set(...t.wild,t.cured),w.uCrop.value.set(t.field.grown,t.field.ripe,t.field.stubble),Object.assign(w.season,{phase:K,month:a.index,label:`${a.name} ${a.day}`,name:Ye(K),tempC:t.tempC,height:o.height,rain:o.rain,snowDepth:t.snowDepth,ice:t.iceDepth,snowy:t.snow,warm:Q.keep}),P[4].setRGB(t.snowBase,t.snowSlope,o.height),w.season.lon=o.lon,w.season.thaw=t.wet,P[5].g=t.autumn,P[5].b=t.litter,sa(),P[6].setRGB(Math.max(t.snow,t.hills)>.002?1:0,t.snowLine,t.ice),P[7].setRGB(1-oa(13,18,t.tempC),t.iceDepth,t.dormant),t}const Ma=()=>K,Aa=()=>Je??=ta(Q);function sa(){const e=Math.max(w.weather.film,w.weather.damp*Math.max(0,1-2*w.uSnow.value));P[5].r=w.uWet.value=w.season.thaw+(1-w.season.thaw)*e}const La=e=>Pe(Q.at((e%1+1)%1)),Sa=e=>{const t=Ke(e);return{name:Ye(e),month:t.name,day:t.day}},ra={pond:1.15,lake:1,river:.34,stream:.55,canal:.8,bay:.5,ocean:0,pool:1.1,basin:1.15},Ta=[.8,1.15,1,.34,.55,.8,.5,0,1.1,1.15];function za(e,t=20,a=2,o=w.season){const i=ra[e]??.8;return Math.max(0,(o.ice??0)*i*(1+.12*Math.exp(-Math.max(0,t)/9))-.05*(1-Math.exp(-Math.max(0,t)/30))*Math.min(1.4,a/3)*(i<1?1.6:1))}export{xa as A,He as B,Ta as F,ua as L,ha as R,Gt as S,da as W,Aa as a,Sa as b,P as c,na as d,aa as e,ma as f,Ma as g,La as h,za as i,ya as j,Oe as k,te as l,pa as m,va as n,It as o,ba as p,$t as q,I as r,Wt as s,ga as t,sa as u,fa as v,oe as w,wa as x,Z as y,Be as z};
