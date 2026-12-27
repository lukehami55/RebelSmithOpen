import{e as x}from"./environment--j7FIgHN.js";import{U as ce}from"./three.module-B4jCdsIR.js";import{s as ut,d as Oe,g as mt}from"./season-shade-B2gUCjIe.js";import{t as Ae,n as ht,u as dt,L as me,c as pt,Y as vt,R as gt,fn as xt,ah as wt,aH as bt,I as yt,P as Mt,ac as At,ay as fe,aF as Lt,av as St,D as Tt,V as kt,ae as zt,M as Ft,aa as _t,aw as Et,i as Rt,aO as Bt,h as Nt,aP as qt}from"./three.core-BmV_rPPg.js";const Be=e=>(e%512+512)%512,Ct=e=>e-Math.floor(e),pa=(e,t)=>Ct(Be(Math.floor(e/3))*.754877666+Be(Math.floor(t/3))*.569840291),$e=`
float lampTurn(vec2 at){vec2 q=mod(floor(at/3.),512.);return fract(q.x*.754877666+q.y*.569840291);}
// night: 0 day .. 1 night. A lamp starts weakly under a bright sky and reaches its strength as the eye opens.
float lampOn(float turn,float night){float from=.12+.56*turn;return smoothstep(from,from+.035,night)*mix(.62,1.,night);}
`,D=256,V=.75,X=D*V,be=(e,t,a)=>{const[o,i,c,r]=e.bounds;return c>=t-28&&r>=a-28&&o<=t+X+28&&i<=a+X+28},Le=new Ae(new Uint8Array(4),1,1);Le.needsUpdate=!0;const ae={localHeights:{value:Le},localBox:{value:new ht},localLeaves:x.uLeaf};function Dt(e,t,a,o,i){e.fill(0);const c=s=>Math.min(255,Math.max(0,Math.round(s-o))),r=[];for(const s of t){if(!s.shown||!be(s,a,i))continue;const m=s.meta?.vegetation?.list;let z=0;for(const l of s.colliders??[])if(l.kind==="tree"){const u=m?.[z++];if(!u||l.gone||u.gone||u.x!==l.x||u.z!==l.z||u.h<2)continue;const w=(u.x-a)/V-.5,L=(u.z-i)/V-.5,p=Math.min(14,u.r)/V;if(w+p<0||w-p>=D||L+p<0||L-p>=D||!(p>0))continue;const b=l.y0+.5;for(let v=Math.max(0,Math.ceil(L-p));v<=Math.min(D-1,L+p);v++)for(let T=Math.max(0,Math.ceil(w-p));T<=Math.min(D-1,w+p);T++){const R=((T-w)**2+(v-L)**2)/(p*p);if(R>1)continue;const F=(v*D+T)*4,S=Math.sqrt(1-R),y=c(b+u.h*(.63+.37*S));e[F+3]&&(!e[F+2]||e[F]>=y)||(e[F]=y,e[F+1]=c(b+u.h*(.63-.38*S)),e[F+2]=255,e[F+3]=255)}}else if(l.kind==="building"&&l.ring&&!l.gone&&!l.standin&&l.y1>o&&l.y1-l.y0>1){const u=l.box;if(u&&(u[2]<a||u[0]>=a+X||u[3]<i||u[1]>=i+X))continue;const w=l.ring,L=c(l.y1),p=c(l.y0);let b=u?.[1]??1/0,v=u?.[3]??-1/0;if(!u)for(const T of w)b=Math.min(b,T[1]),v=Math.max(v,T[1]);for(let T=Math.max(0,Math.ceil((b-i)/V-.5));T<D&&i+(T+.5)*V<v;T++){let R=0;const F=i+(T+.5)*V;for(let S=0,y=w[w.length-1];S<w.length;y=w[S++]){const A=w[S];y[1]>F!=A[1]>F&&(r[R++]=(y[0]+(F-y[1])*(A[0]-y[0])/(A[1]-y[1])-a)/V-.5)}if(R>2)r.length=R,r.sort((S,y)=>S-y);else if(R===2&&r[0]>r[1]){const S=r[1];r[1]=r[0],r[0]=S}for(let S=1;S<R;S+=2)for(let y=Math.max(0,Math.ceil(r[S-1]));y<D&&y<r[S];y++){const A=(T*D+y)*4,q=e[A+3]&&!e[A+2];e[A]=q?Math.max(e[A],L):L,e[A+1]=q?Math.min(e[A+1],p):p,e[A+2]=0,e[A+3]=255}}}}}function va(e,t=!0){const a=ae.localBox.value;if(a.set(0,0,0,0),!t)return null;const o=new Uint8Array(D*D*4),i=new Ae(o,D,D);i.generateMipmaps=!0,i.minFilter=dt,i.magFilter=me,ae.localHeights.value=i;let c=!0,r=-1,s=0;const m={updates:0,ms:0,worst:0},z=e.onTile((l,u)=>{(!u||be(u,a.x,a.z))&&(c=!0)});return{stats:m,update(l){const u=12*Math.round(l.x/12)-X/2,w=12*Math.round(l.z/12)-X/2,L=24*Math.round(l.y/24)-72;let p=0;for(const v of e.tiles.values())v.shown&&be(v,u,w)&&p++;if(!c&&p===s&&r===e.destroyed?.size&&u===a.x&&L===a.y&&w===a.z)return;s=p;const b=performance.now();c=!1,r=e.destroyed?.size,Dt(o,e.tiles.values(),u,L,w),a.set(u,L,w,1/X),i.needsUpdate=!0,m.updates++,m.ms=performance.now()-b,m.worst=Math.max(m.worst,m.ms)},dispose(){z?.(),i.dispose(),ae.localHeights.value===i&&(ae.localHeights.value=Le,a.w=0)}}}const ga=`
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
`,Pt=e=>`
vec3 uneven(vec3 c,vec2 p,float px,float much) {
  float v=(${e}(p*.13+3.)-.5)*.85+(${e}(p*.61+17.)-.5)*.65;
  if (px<.25) v+=(${e}(p*2.7+29.)-.5)*.4*(1.-smoothstep(.1,.25,px));
  return c*(1.+v*much)*mix(vec3(1.),v<0.?vec3(.98,1.,.97):vec3(1.03,1.,.95),min(1.,abs(v)*5.*much));
}
`,Se={key:"",patch:null},Ot=()=>Se.key,$t=(e,t)=>{Se.patch?.(e,t)};globalThis.rebelLook=Se;const He=`
float bHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}`,Ht=`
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
${Pt("bNoise")}
// Stable per-pixel threshold for distance dithering.
float bDither(vec2 p) {return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
`,It=`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
`,Ut=`vWPos=(modelMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*objectNormal);
vTone=color*color;
`;let U=null;function Wt(){if(U)return U;const e=new Uint8Array(256*256);let t=2654435769;for(let a=0;a<e.length;a++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825)+1831565813|0,e[a]=(t^t>>>15)>>>0&255;return U=new Ae(e,256,256,vt),U.wrapS=U.wrapT=gt,U.magFilter=U.minFilter=me,U.needsUpdate=!0,U}const Gt=`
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
`,xa=`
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
`,wa=`
float wallWeather(float field,float streak,float foot,float head,float px) {
  float rain=smoothstep(.48,.91,streak)*(1.-smoothstep(.18,.65,px));
  float splash=1.-smoothstep(.02,.43+.47*field,foot);
  float drip=1.-smoothstep(.04,1.15+1.8*field,head);
  return 1.014+(field-.5)*.22-rain*(.051+.105*drip)-splash*(.10+.085*rain);
}
`,Vt=`
float shopTrade(float id) {return bHash(vec2(mod(id,256.),71.));}
float shopLight(float id,float trade) {
  float shift=id>=256.?tenantLight(trade,true):tenantLight(.36+.64*trade,false);
  return mix(.07+.17*step(.74,trade),.89,shift);
}
`,jt=`
if (vUV2.y<13. && gRough>.45 && uNight<1. && !streetLit()) {
  float shade=1.-smoothstep(.01,.25,reflectedLight.directDiffuse.g);
  float bounce=shade*(1.-uNight)*(1.-smoothstep(2.,13.,vUV2.y))*smoothstep(.45,.68,gRough);
  reflectedLight.indirectDiffuse*=1.+bounce*vec3(.17,.105,.038);
}
`;function ba(e,{vertexPars:t="",vertexMain:a="",pars:o="",surface:i,afterLights:c="",options:r={},uniforms:s={}}){const m=new pt({vertexColors:!0,roughness:1,metalness:0,...r});m.name=e,m.onBeforeCompile=l=>{Object.assign(l.uniforms,s,ae,{uBldgNoise:{value:Wt()}}),l.vertexShader=l.vertexShader.replace("#include <common>",`#include <common>
`+It+t).replace("#include <color_vertex>","").replace("#include <color_pars_vertex>","").replace("#include <begin_vertex>",`#include <begin_vertex>
`+Ut+a),l.fragmentShader=l.fragmentShader.replace("#include <color_pars_fragment>",`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
${$e}
${Ht}`).replace("#include <lights_pars_begin>",`#include <lights_pars_begin>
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
${e==="wall"||e==="facade"?jt:""}
${c}`),$t(l,"bldg."+e)},ut(m,e==="roof"||e==="far"?"roof":/^(trim|detail|prop)/.test(e)?"thing":"wall");const z="bldg-"+e+"-10";return m.customProgramCacheKey=()=>z+Ot(),m}const ya=`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`,ne=896,K=896,ue=16,W=512,Te=K+W,ye=(ne-W)/2,Ie=Array.from({length:10},()=>{const e=new xt(16777215,1,.01,.01);return e.name="uniform carrier",e}),O=Ie.map(e=>e.color),Kt={value:null},Yt=`
// Returns cover and ceiling height. Edges soften over one texel, then fade out at the rim of the map.
vec2 ceilingAt(sampler2D atlas,vec3 origin,vec2 point){
  vec2 at=point-origin.xy-${ye.toFixed(1)};
  float edge=max(abs(at.x-${W/2}.),abs(at.y-${W/2}.));
  if(edge>=${(W*.48).toFixed(1)}) return vec2(0.);
  vec2 s=textureLod(atlas,(at+vec2(0.,${K}.))/vec2(${K}.,${Te}.),0.).rg;
  // Keep the full bilinear footprint out to the first open texel. A
  // second steep smoothstep here made the bank end in a hard line.
  float cover=s.r*(1.-smoothstep(${(W*.38).toFixed(1)},${(W*.48).toFixed(1)},edge));
  return vec2(cover,s.g/max(s.r,.05)-512.+origin.z);
}`,Ue=.12;function Jt(e,t,a=new Float32Array(9),o=0){const{x:i,z:c,ux:r,uz:s,reach:m}=t,z=t.lensY??t.y-(t.high??2.6)+.82;if(a.fill(m,o,o+9),!e?.colliders)return a;const l=m*.5;for(const u of e.colliders(i+r*l,c+s*l,l*1.17,!0)){if(u.gone||u.type!=="prism"||u.material==="glass"||u.y0>z||u.y1<z||!(u.kind==="building"||u.kind==="wall"||u.kind==="poolwall"))continue;const w=u.ring;for(let L=0,p=w.length-1;L<w.length;p=L++){const b=w[p],v=w[L],T=b[0]-i,R=b[1]-c,F=v[0]-b[0],S=v[1]-b[1],y=T*r+R*s,A=T*s-R*r,q=F*r+S*s,$=F*s-S*r;if(!(Math.max(y,y+q)<0||Math.min(y,y+q)>m||Math.min(A,A+$)>m*.3||Math.max(A,A+$)<-m*.3))for(let M=0;M<9;M++){const d=(M-4)*Ue,_=(y*d-A)/($-q*d);if(!(_>=0&&_<=1))continue;const E=y+q*_;E>=0&&E<a[o+M]&&(a[o+M]=E)}}}return a}const Xt=`
${He}
${Gt}
${Vt}
${$e}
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
  gl_Position=vec4((vAt-field.xy)/${ne.toFixed(1)}*2.-1.,0.,1.);
}`,Zt=`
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
    float ahead=s*vPlace.w,ray=clamp(4.+x/(max(.1,ahead)*${Ue}),0.,7.999);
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
}`;function Ma({renderer:e,scene:t,world:a}){const o=new wt(K,Te,{count:2,type:bt,depthBuffer:!1,minFilter:me,magFilter:me,generateMipmaps:!1});ce.LTC_FLOAT_1=ce.LTC_HALF_1=o.textures[0],Kt.value=o.textures[0],ce.LTC_FLOAT_2=ce.LTC_HALF_2=o.textures[1],t.add(...Ie);const i={field:{value:new kt},night:x.uNight,uHour:x.uHour},c=new yt().copy(new Mt(1,1).rotateX(-Math.PI/2)),r=new At({glslVersion:zt,vertexShader:Xt,fragmentShader:Zt,uniforms:i,depthTest:!1,depthWrite:!1,side:Tt,blending:St,blendEquation:Lt,blendSrc:fe,blendDst:fe,blendSrcAlpha:fe,blendDstAlpha:fe,transparent:!0}),s=new Ft(c,r),m=new _t,z=new Et(-1,1,1,-1,0,1);s.frustumCulled=!1,m.add(s);const l=20,u=(M,d)=>{e.setRenderTarget(o),e.compile?.(M,d),e.setRenderTarget(null)};let w=null,L=0,p=null,b=null,v=0,T=0,R=!0,F=null,S=!0;function y(M){if(M<=L)return;L=Math.max(512,M*2);const d=p;p=new Float32Array(L*l),d&&p.set(d),b&&c.dispose(),S=!0,b=new Bt(p,l,1),b.setUsage(Nt),["place","tone","aim","stopsA","stopsB"].forEach((_,E)=>c.setAttribute(_,new qt(b,4,E*4)))}y(1),u(m,z);const A=(M,d,_,E,C,I,G,B,g,h,N=0)=>{y(v+1),p.set([M,d,_,E,C[0]*I,C[1]*I,C[2]*I,G,B,g,h,N],v*l),p[++v*l-1]=-1},q=new Rt,$=(M,d,_,E)=>{o.viewport.set(M,d,_,E),o.scissor.set(M,d,_,E),o.scissorTest=!0};return{still(M){v=0;for(const d of M){const _=d.suite!=null?d.lobby?5:4:d.wall?3:d.road?2.25:d.throw?2:0;A(d.x,d.y,d.z,d.r,d.rgb,d.k,d.high,d.ux??0,d.uz??0,_,d.throw??0),d.suite!=null?p[v*l-8]=d.suite:d.turn!==void 0&&(p[v*l-1]=d.turn)}T=v,x.town.value=1-Math.exp(-v/70),S=!0},set shelter(M){F=M,M?.link?.(u)},bounce(M){return w=M({renderer:e,world:a,target:o,place:O[8]}),w},update(M){const d=x.uNight.value>.02,_=d||O[6].r>.5||O[5].r>.004||x.uRain.value>0,E=Math.round(M.x/ue)*ue-ne/2,C=Math.round(M.z/ue)*ue-ne/2,I=Math.round(M.y/64)*64;_&&(i.field.value.set(E,C,I),O[2].setRGB(E,C,I));let G=0;if(_&&F&&($(0,K,W,W),G=F.draw(e,o,E+ye,C+ye,I)?1:0),O[3].setRGB(d?1:0,G,O[3].b),$(0,0,K,K),!d){R||(R=!0,e.setRenderTarget(o),e.clear(),e.setRenderTarget(null));return}R=!1,v=T;for(const k of x.beams)A(k.x,k.y,k.z,k.reach,k.rgb,k.k,k.high??2.6,k.ux,k.uz,1),Jt(a,k,p,v*l-9);for(const k of x.glows)A(k.x,k.y,k.z,k.r,k.rgb,k.k,k.high??2,0,0,0);c.instanceCount=v,s.visible=v>0;const B=S?0:T;v>B&&(b.clearUpdateRanges(),b.addUpdateRange(B*l,(v-B)*l),b.needsUpdate=!0),S=!1;const{autoClear:g,toneMapping:h}=e,N=e.shadowMap.autoUpdate,H=e.getClearAlpha();e.getClearColor(q),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0),e.setRenderTarget(o),e.render(m,z),e.setRenderTarget(null),e.setClearColor(q,H),Object.assign(e,{autoClear:g,toneMapping:h}),e.shadowMap.autoUpdate=N}}}const Aa=`
#if NUM_RECT_AREA_LIGHTS > 3
  ${Yt}
  float lampFilm = 0.0;
  vec3 lampLight( vec3 viewPoint, vec3 n, vec3 albedo ) {
    vec3 p = ( vec4( viewPoint, 0.0 ) * viewMatrix ).xyz + cameraPosition;
    vec2 at = ( p.xz - rectAreaLights[ 2 ].color.xy ) * ${(1/ne).toFixed(9)}, q = abs( at * 2.0 - 1.0 );
    float rim = 1.0 - smoothstep( .78, .97, max( q.x, q.y ) );
    if ( rim <= 0.0 ) return vec3( 0.0 );
    at.y *= ${(K/Te).toFixed(9)};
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
`,j=(e,t=0,a=1)=>Math.max(t,Math.min(a,e)),n=(e,t,a)=>{const o=j((a-e)/(t-e));return o*o*(3-2*o)},f=365,We=4.6,Ge=e=>Math.exp(-e*e/2)/2.5066,Ve=e=>{const t=1/(1+.2316419*Math.abs(e)),a=Ge(e)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return e>0?1-a:a},Qt=(e,t=0,a=We)=>{const o=(e-t)/a;return a*(Ge(o)+o*Ve(o))},ea=e=>e>40.4?-124.1:e>34.5?-120.6-(e-34.5)*.6:-117.3-(e-32.5)*1.6,ta=e=>e>41?-70.2+(e-41)*.6:e>35?-75.6+(e-35)*.9:e>30.5?-81.2+(e-30.5)*1.2:-80.1;function Ne(e,t,a=0){const o=Math.cos(e*Math.PI/180),i=Math.max(0,(t-ea(e))*o),c=Math.max(0,(ta(e)-t)*o),r=Math.exp(-((i/3)**1.8)),s=Math.exp(-((c/1.5)**1.4)),m=n(0,3,i)*n(-102,-106,t),z=m*n(37,33.6,e),l=n(40.5,44,e),u=25.4-.8*(e-25.6)-.22*Math.max(0,e-43),w=17.2-.45*(e-34),L=u*(1-r)+w*r+m*2.6+z*2.6*(1-n(900,2100,a)*1.4)-s*l*2-a*(.0044+.0012*n(1500,2800,a)),p=(4.9+Math.max(0,e-25.4)*.62-s*(.6+2.6*n(30,40,e))+z*1.5-Math.min(2.6,a*8e-4))*(1-r)+(3.4+Math.max(0,e-33)*.21)*r,b=n(-101,-112,t)*n(39,45,e)*(1-.55*r);return{lat:e,lon:t,height:a,mean:L+3*b,swing:Math.max(2.2,p-3.4*b),late:30+r*18+s*6,rain:(1.15+.95*n(-96,-84,t)+.8*s+3.2*r*n(34,44,e)-.4*m)*(1+1.1*n(1500,3e3,a)*m)}}const ee=(e,t)=>e.mean+e.swing*Math.cos((t-172-e.late)/f*2*Math.PI),La=e=>23.44*Math.sin(2*Math.PI*(e*f-80)/f)*Math.PI/180,aa=9.2,ve=500,ge=-1500,xe=17;function oe(e,t){const a=new Float32Array(f),o=[];let i=0;for(let c=-t;c<=t;c+=3){const r=Math.exp(-c*c*3.1/(t*t));o.push(r),i+=r}for(let c=0;c<f;c++){let r=0;for(let s=0;s<o.length;s++)r+=e[(c-t+s*3+f)%f]*o[s];a[c]=r/i}return a}function qe(e){const t=new Float32Array(f),a=new Float32Array(f),o=8-3.4*n(1800,2800,e.height);let i=0;for(let c=0;c<f*2;c++){const r=ee(e,c%f),s=1.9*e.rain*Ve((1.1-r)/We),m=2.2*Qt(r,.25,o)+.08*Math.min(i,21);i=Math.max(0,i+s-m),t[c%f]=i,a[c%f]=Math.max(1-Math.exp(-i/aa),s/(s+m*.62+.02)*n(.15,.5,s))}return{swe:t,cover:oe(a,30)}}const we=e=>n(.2,.75,1/(1+Math.exp(-e))),oa=130,Ce=e=>{const t=j(e,.0025,.9975);return Math.log(t/(1-t))};function je(e,t,a=0){const o=Ne(e,t,a),i=[],c=g=>(g%f+f)%f,r=196;for(let g=0;g<xe;g++)i.push(qe(Ne(e,t,a+ge+g*ve)).cover);const s=qe(o),m=new Float32Array(f),z=new Float32Array(f);let l=0;for(let g=0;g<f*2;g++){const h=ee(o,g%f);l=Math.max(0,l+Math.max(-9,-h-.6)*(h<0?1:2.3)),m[g%f]=.022*Math.sqrt(l),z[g%f]=n(.015,.16,m[g%f])}const u=oe(m,18),w=oe(z,21),L=n(2.3,9,o.mean-o.swing)*n(23,26.5,o.mean+o.swing),p=new Float32Array(f),b=n(2.5,3.3,o.rain);let v=0,T=0;for(let g=0;g<f*2;g++){const h=ee(o,g%f),N=.75*n(12,6,h)*(1-b),H=n(17,6.3,h);v+=(N-v)*(N>v?.02:.06),T+=(H-T)*(H>T?.3:.13),p[g%f]=j((v*(1-L)+T*L-.03)/.97)}const R=oe(p,15),F=-117.2-(e-33.5)*.62,S=n(F+.2,F-.6,t)*n(42,39.5,e)*n(0,5,o.mean-o.swing),y=n(24.5,28,o.mean+o.swing),A=13+y*(5+4*n(1.7,1.25,o.rain)),q=new Float32Array(f);let $=0;for(let g=0;g<f*2;g++){const h=ee(o,g%f);$=j($+.05*n(A,A-7,h)-.045*n(A-6,A+1,h)),q[g%f]=j(($-.04)/.96)*(1-.7*b)*(1-S)}const M=oe(q,15),d=na(o),_=o.mean-o.swing,E=n(-102,-105,t)*n(-118.5,-116.5,t)*n(37.5,36,e)*(1-n(1600,2300,a)),C=Math.max(n(13,19,_),.42*E*n(8.5,11.5,_)),I=297+2.2*(o.mean-10)+1.95*Math.max(0,_-3),G=132-3.1*(o.mean-10)-2.1*Math.max(0,_-3),B=(g,h)=>{const N=c(h),H=Math.floor(N),k=N-H;return g[H]*(1-k)+g[(H+1)%f]*k};return{climate:o,coldest:_,keep:C,at(g){const h=c(g*f),N=ee(o,h),H=B(s.swe,h),k=B(s.cover,h),he=h>=r,Y=(P,Q)=>n(G+P,G+Q,he?h-f:h),se=(he?h:h+f)-I,ke=1-n(-47,47,se)*(1-.96*Y(-36,18)-.04*Y(12,46))*(1-C),Ze=n(-54,19,se)*(1-Y(-66,-34))*(1-C*.8)*(1-E*.4),Qe=Y(-54,-28)*(1-Y(-24,6))*(1-C*.85)*(1-E*.5),et=n(-42,22,se)*(1-.45*n(34,130,se))*(1-Y(-75,-25))*(1-C)*(1-E*.6),de=P=>B(i[P],h);let pe=a+ge+(xe-1)*ve;for(let P=1;P<xe;P++)if(de(P)>.5){const Q=de(P-1);pe=a+ge+(P-1+j((.5-Q)/Math.max(1e-4,de(P)-Q)))*ve;break}const Z=pe-a,re=Ce(k),ze=Math.max(pe,a+500),Fe=j(-re*Z/(Z*Z+3600)+.004*3600/(Z*Z+3600),0,.02)*(1-n(300,900,Math.abs(Z))),ie=we(re),tt=B(u,h),_e=B(R,h),at=Math.max(0,we(Ce(B(s.cover,h-5)))-ie),ot=j(n(.01,.9,ie)*(.1+.9*n(-9,2,N))+.75*at*n(-2,4,N)),nt=n(330,440,h<r?h+f:h),st=n(-97,-92,t)*n(38.5,34,e),rt=B(M,h)*(1-.7*Y(-58,-26)),Ee=S*n(325,375,h<r?h+f:h)*(1-(he?0:n(105,150,h))),le=(P,Q,ct)=>P.map((Re,ft)=>Re+(Q[ft]-Re)*ct),it=le(le([.172,.16,.1],[.202,.176,.113],n(.6,1,_e)),[.276,.239,.152],L),lt=Ee>0?[.11,.135,.074]:le(le([.25,.205,.136],[.252,.181,.117],st),[.22,.193,.14],nt*.7);return{phase:g,day:h,since:c(h-G+150)-150,tempC:N,rest:it,wild:lt,cured:Math.max(rt,Ee),moss:b*(1-ke),field:d.at(h),snow:ie,snowDepth:H*.0042+ie*.04,snowBase:re,snowSlope:Fe,snowLine:ze,autumn:Ze,leaf:ke,bloom:Qe,litter:et,dormant:_e,hills:we(Math.max(re+Fe*300,(a+(t<-102?2e3:400)-ze)/oa)),ice:B(w,h),iceDepth:tt,wet:ot,cold:n(3,-2,N)}}}}function na(e){const t=s=>ee(e,(s%f+f)%f);let a=60,o=0,i=0;for(;a<150&&t(a)<14.5;)a++;for(o=a;o<290&&i<1650&&(o<220||t(o)>12.5);o++)i+=Math.min(17,Math.max(0,t(o)-10));o=Math.max(o,212);const c=Math.min(a+66,192),r=o+32;return{sown:a,ripe:o,cut:r,at(s){const m=n(r-9,r+9,s),z=n(a-24,a-4,s);return{grown:n(a+8,c,s)*(1-m),ripe:n(o-24,o+14,s),stubble:s>=200?m*(1-.35*n(325,435,s)):(1-.35*n(-40,70,s))*(1-z)}}}}function sa(e){const t=(a,o,i)=>{let c=.25,r=null;for(let s=a;s<=o;s+=2){const m=e.at(s/f),z=i(m)*(1-m.snow);z>c&&(c=z,r=s/f)}return r};return{spring:t(45,165,a=>a.bloom),autumn:t(240,350,a=>a.autumn*a.leaf**1.2)}}const Ke=["January","February","March","April","May","June","July","August","September","October","November","December"],Me=[0,31,59,90,120,151,181,212,243,273,304,334,365];function Ye(e){const t=(e%1+1)%1*f;let a=0;for(;a<11&&Me[a+1]<=t;)a++;return{index:a,name:Ke[a],day:Math.floor(t-Me[a])+1}}function Je(e){const t=(e%1+1)%1*f;return t<35?"Midwinter":t<60?"Late winter":t<91?"Early spring":t<121?"Spring":t<152?"Late spring":t<181?"Early summer":t<213?"Midsummer":t<244?"Late summer":t<273?"Early autumn":t<304?"Autumn":t<335?"Late autumn":t<355?"Early winter":"Midwinter"}const De={winter:.055,spring:.345,summer:.54,autumn:.78,fall:.78};function Sa(e){if(e==null||e==="")return null;const t=String(e).toLowerCase(),a=Number(t);if(Number.isFinite(a))return(a%1+1)%1;if(t in De)return De[t];const o=Ke.findIndex(i=>i.toLowerCase().startsWith(t.slice(0,3)));return o<0?null:(Me[o]+15)/f}const ra=.54;let te=je(45,-93,260),Pe="",J=ra,Xe=null;const ia=(e,t,a)=>{const o=Math.max(0,Math.min(1,(a-e)/(t-e)));return o*o*(3-2*o)};function Ta(e,t,a=0){const o=`${e.toFixed(2)},${t.toFixed(2)},${Math.round(a/20)}`;return x.place.lat=e,x.place.lon=t,o!==Pe&&(Pe=o,te=je(e,t,a),Xe=null),la(J)}function la(e){J=(e%1+1)%1;const t=te.at(J),a=Ye(J),o=te.climate;return Oe(t)||mt(),x.uSnow.value=t.snow,x.uAutumn.value=t.autumn,x.uLeaf.value=t.leaf,x.uIce.value=t.ice,x.uBloom.value=t.bloom,x.uDormant.value=t.dormant,x.uLitter.value=t.litter,x.uDay.value=t.since,x.uMoss.value=t.moss,x.uRest.value.set(...t.rest),x.uWild.value.set(...t.wild,t.cured),x.uCrop.value.set(t.field.grown,t.field.ripe,t.field.stubble),Object.assign(x.season,{phase:J,month:a.index,label:`${a.name} ${a.day}`,name:Je(J),tempC:t.tempC,height:o.height,rain:o.rain,snowDepth:t.snowDepth,ice:t.iceDepth,snowy:t.snow,warm:te.keep}),O[4].setRGB(t.snowBase,t.snowSlope,o.height),x.season.lon=o.lon,x.season.thaw=t.wet,O[5].g=t.autumn,O[5].b=t.litter,ca(),O[6].setRGB(Math.max(t.snow,t.hills)>.002?1:0,t.snowLine,t.ice),O[7].setRGB(1-ia(13,18,t.tempC),t.iceDepth,t.dormant),t}const ka=()=>J,za=()=>Xe??=sa(te);function ca(){const e=Math.max(x.weather.film,x.weather.damp*Math.max(0,1-2*x.uSnow.value));O[5].r=x.uWet.value=x.season.thaw+(1-x.season.thaw)*e}const Fa=e=>Oe(te.at((e%1+1)%1)),_a=e=>{const t=Ye(e);return{name:Je(e),month:t.name,day:t.day}},fa={pond:1.15,lake:1,river:.34,stream:.55,canal:.8,bay:.5,ocean:0,pool:1.1,basin:1.15},Ea=[.8,1.15,1,.34,.55,.8,.5,0,1.1,1.15];function Ra(e,t=20,a=2,o=x.season){const i=fa[e]??.8;return Math.max(0,(o.ice??0)*i*(1+.12*Math.exp(-Math.max(0,t)/9))-.05*(1-Math.exp(-Math.max(0,t)/30))*Math.min(1.4,a/3)*(i<1?1.6:1))}export{ee as A,He as B,Ne as C,La as D,Ea as F,ga as L,xa as R,Yt as S,Pt as U,wa as W,za as a,_a as b,O as c,la as d,ra as e,va as f,ka as g,Fa as h,Ra as i,Ta as j,$e as k,ae as l,ba as m,ya as n,Gt as o,Sa as p,Vt as q,$t as r,Kt as s,Ot as t,ca as u,W as v,Ma as w,pa as x,ne as y,Aa as z};
