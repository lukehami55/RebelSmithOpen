import{e as h}from"./environment-ChF6lM4V.js";import{U as le}from"./three.module-D50BcjCa.js";import{a as Ae,l as bt,t as Ce,C as he,k as yt,s as Mt,m as je,g as At}from"./local-sky-CRqdntRj.js";import{t as Ge,Y as Se,fL as St,u as kt,bq as Lt,c as Tt,R as Rt,L as be,fn as Et,ac as _t,aJ as Nt,I as Ft,P as qt,ae as Ct,ay as ce,aG as Bt,av as It,D as Pt,V as Dt,ag as Ot,M as $t,aa as Ht,aw as Ut,i as Wt,aQ as jt,h as Gt,aR as Vt}from"./three.core-DSq6A77I.js";const Be=e=>(e%512+512)%512,Jt=e=>e-Math.floor(e),Ea=(e,t)=>Jt(Be(Math.floor(e/3))*.754877666+Be(Math.floor(t/3))*.569840291),Ve=`
float lampTurn(vec2 at){vec2 q=mod(floor(at/3.),512.);return fract(q.x*.754877666+q.y*.569840291);}
// night: 0 day .. 1 night. A lamp starts weakly under a bright sky and reaches its strength as the eye opens.
float lampOn(float turn,float night){float from=.12+.56*turn;return smoothstep(from,from+.035,night)*mix(.62,1.,night);}
`,Kt=e=>`
vec3 uneven(vec3 c,vec2 p,float px,float much) {
  float v=(${e}(p*.13+3.)-.5)*.85+(${e}(p*.61+17.)-.5)*.65;
  if (px<.25) v+=(${e}(p*2.7+29.)-.5)*.4*(1.-smoothstep(.1,.25,px));
  return c*(1.+v*much)*mix(vec3(1.),v<0.?vec3(.98,1.,.97):vec3(1.03,1.,.95),min(1.,abs(v)*5.*much));
}
`,ke={key:"",patch:null},Yt=()=>ke.key,Xt=(e,t)=>{ke.patch?.(e,t)};globalThis.rebelLook=ke;const Zt=`
#if defined( USE_LIGHT_PROBES ) && defined( RE_IndirectDiffuse ) && ! defined( SHADED )
#define SHADED
{
  float open = dot( shGetIrradianceAt( vec3( 0.0, 1.0, 0.0 ), lightProbe ), vec3( .2126, .7152, .0722 ) ) * RECIPROCAL_PI;
  float here = dot( reflectedLight.indirectDiffuse, vec3( .2126, .7152, .0722 ) ) / max( dot( material.diffuseColor, vec3( .2126, .7152, .0722 ) ), 1e-3 );
  #ifdef SHADE_CROWN
    float hidden = mix( .6, 1.0, smoothstep( .2, 1.1, here / max( open, 1e-4 ) ) );
  #else
    float hidden = mix( .54, 1.0, smoothstep( .25, .88, here / max( open, 1e-4 ) ) );
  #endif
  reflectedLight.indirectDiffuse *= hidden; reflectedLight.indirectSpecular *= mix( hidden, 1.0, .5 );
}
#endif
`,Je=Ae.has("walls"),Ke=new Ge(new Uint8Array([255]),1,1,Se);Ke.needsUpdate=!0;const Ye=Je?{uPanes:{value:Ke}}:{};Je&&typeof document<"u"&&new St().load("./assets/buildings/panes.webp",e=>{Object.assign(e,{format:Se,wrapS:Lt,generateMipmaps:!0,minFilter:kt,flipY:!1}),e.needsUpdate=!0,Ye.uPanes.value=e});const _a=`
uniform sampler2D uPanes;
uniform float localTrees;
vec4 paneStreet(vec3 ray,float lift) {
  // It stands some 20 m off: it slides past as one walks along, and is one row of trees for all the windows of a wall.
  vec2 at=vWPos.xz*uAnchor.xy+uAnchor.zw;
  float turn=atan(ray.x,ray.z)+dot(at,gT.xz)/21.,rise=asin(clamp(ray.y+lift,-1.,1.))*57.29578;
  // Few trees about: they stand far off, a low line under the sky. None (desert, plains): the line of the land and what is built on it.
  float tall=mix(6.,1.3,smoothstep(.015,.11,localTrees)),near=smoothstep(-6.,-12.,rise),over=smoothstep(35.,44.,rise*tall);
  // Points that lie apart on the wall see it from another place, and in another direction: far off both are more than a point of the photograph.
  float lod=log2(max(1e-6,length(fwidth(normalize(vWPos-cameraPosition)))+length(fwidth(vWPos))/21.)*900.);
  vec2 uv=vec2(turn*.3183099,.5*clamp((46.-rise*(rise>0.?tall:1.3))/60.,.004,.99));
  float share=localLeaves>.02?textureLod(uPanes,uv,lod).r:0.;
  if (localLeaves<.98) share=mix(textureLod(uPanes,uv+vec2(0.,.5),lod).r,share,localLeaves);
  share*=share;
  return vec4(mix(share*mix(vec3(.93,1.02,.86),vec3(1.),smoothstep(.1,.5,share)),vec3(1.),max(near,over)),near);
}
`,Xe=`
float bHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}`,Qt=`
${Xe}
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
${Kt("bNoise")}
// Stable per-pixel threshold for distance dithering.
float bDither(vec2 p) {return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
`,ea=`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
`,ta=`vWPos=(modelMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*objectNormal);
vTone=color*color;
`;let O=null;function aa(){if(O)return O;const e=new Uint8Array(256*256);let t=2654435769;for(let o=0;o<e.length;o++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825)+1831565813|0,e[o]=(t^t>>>15)>>>0&255;return O=new Ge(e,256,256,Se),O.wrapS=O.wrapT=Rt,O.magFilter=O.minFilter=be,O.needsUpdate=!0,O}const oa=`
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
`,Na=`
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
`,Fa=`
float wallWeather(float field,float streak,float foot,float head,float px) {
  float rain=smoothstep(.48,.91,streak)*(1.-smoothstep(.18,.65,px));
  float splash=1.-smoothstep(.02,.43+.47*field,foot);
  float drip=1.-smoothstep(.04,1.15+1.8*field,head);
  return 1.014+(field-.5)*.22-rain*(.051+.105*drip)-splash*(.10+.085*rain);
}
`,sa=`
float shopTrade(float id) {return bHash(vec2(mod(id,256.),71.));}
float shopLight(float id,float trade) {
  float shift=id>=256.?tenantLight(trade,true):tenantLight(.36+.64*trade,false);
  return mix(.07+.17*step(.74,trade),.89,shift);
}
`,na=`
if (vUV2.y<13. && gRough>.45 && uNight<1. && !streetLit()) {
  float shade=1.-smoothstep(.01,.25,reflectedLight.directDiffuse.g);
  float bounce=shade*(1.-uNight)*(1.-smoothstep(2.,13.,vUV2.y))*smoothstep(.45,.68,gRough);
  reflectedLight.indirectDiffuse*=1.+bounce*vec3(.17,.105,.038);
}
`;function qa(e,{vertexPars:t="",vertexMain:o="",pars:a="",surface:f,afterLights:l="",options:r={},uniforms:n={}}){const z=new Tt({vertexColors:!0,roughness:1,metalness:0,...r});z.name=e,z.onBeforeCompile=p=>{Object.assign(p.uniforms,n,bt,Ye,{uBldgNoise:{value:aa()}}),p.vertexShader=p.vertexShader.replace("#include <common>",`#include <common>
`+ea+t).replace("#include <color_vertex>","").replace("#include <color_pars_vertex>","").replace("#include <begin_vertex>",`#include <begin_vertex>
`+ta+o),p.fragmentShader=p.fragmentShader.replace("#include <color_pars_fragment>",`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
// Pale walls under the street camera (core/look.js TONES); brick and dark paint are as they were.
vec3 painted(vec3 c) {return c${Ce.paint===1?"":`*mix(1.,${Ce.paint.toFixed(3)},smoothstep(.1,.4,dot(c,vec3(.2126,.7152,.0722))))`};}
${Ve}
${Qt}${he?yt+(a.includes("uniform vec4 localBox")?"":`uniform vec4 localBox;
`):""}`).replace("#include <lights_pars_begin>",`#include <lights_pars_begin>
${a}`).replace("#include <color_fragment>",`
gRough=.8;gMetal=0.;gAO=1.;gSun=1.;gF0=.04;gEmissive=vec3(0.);gNm=vec3(0.,0.,1.);
gN=normalize(vWNrm);
#ifdef DOUBLE_SIDED
if (!gl_FrontFacing) gN=-gN;
#endif
gT=abs(gN.y)>.97?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),gN));
gB=cross(gN,gT);
diffuseColor.rgb=vTone;
${f}`).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRough;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMetal;").replace("#include <normal_fragment_maps>","normal=normalize((viewMatrix*vec4(normalize(gT*gNm.x+gB*gNm.y+gN*gNm.z),0.)).xyz);").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gEmissive;").replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
material.specularColor=vec3(gF0);
material.specularColorBlended=mix(vec3(gF0),diffuseColor.rgb,metalnessFactor);`).replace("#include <lights_fragment_maps>",`if (gRough>.45 && gMetal<.3) {
#if defined( RE_IndirectSpecular )
  radiance+=irradiance*RECIPROCAL_PI;
#endif
} else {
#include <lights_fragment_maps>
}`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
${he?"float porchSees=porchShare(vWPos,gN,localBox);gAO*=porchSees;":""}
reflectedLight.directDiffuse*=gSun;reflectedLight.directSpecular*=gSun;
reflectedLight.indirectDiffuse*=gAO${he?"*porchGlow(porchSees,diffuseColor.rgb)":""};reflectedLight.indirectSpecular*=gAO;
${e==="wall"||e==="facade"?na:""}
${Ae.has("shade")?Zt:""}// (What a room gets of the day is read next: it must know of the hidden sky.)
${l}`),Xt(p,"bldg."+e)},Mt(z,e==="roof"||e==="far"?"roof":/^(trim|detail|prop)/.test(e)?"thing":"wall");const g="bldg-"+e+"-10";return z.customProgramCacheKey=()=>g+Yt(),z}const Ca=Ae.has("walls"),Ba=`
float lapShade(float y,float e,float thick,float w) {
#if NUM_DIR_LIGHTS > 0
  vec3 l=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
  return bStripe(y,.99-clamp(thick*max(0.,dot(l,gB))/max(.08,dot(l,gN))/e,0.,.6),.99,w);
#else
  return 0.;
#endif
}
`,Ia=`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`,Pa=`
const vec2 BRICKS=vec2(.213,.0762),JOINT=vec2(.0493,.1378);   // one brick with its joints in metres; what a joint takes of it
vec2 brickLie(vec2 p,float px,float seed) {
  p.y+=(bNoise(vec2(p.x*.42,p.y*.9)+seed*5.)-.5)*.014;
  if (px<.012) p+=(vec2(bNoise(p*vec2(41.,23.)),bNoise(p*vec2(17.,53.)+7.))-.5)*.007*(1.-smoothstep(.006,.012,px));
  return p;
}
vec3 brickFace(vec2 id,float seed,float apart,float burnt) {
  float a=bHash(id+seed*13.),b=bHash(id*1.7+4.+seed*9.),g=a+b-1.,r=fract(a*37.)-.5;
  return max(vec3(.25),1.+g*apart*vec3(1.12,.95,.75))*mix(vec3(1.),vec3(1.02,.9,.82),r*2.*min(1.,apart*3.))*(fract(b*53.)<burnt?mix(vec3(.42,.48,.58),vec3(.8,.83,.88),fract(a*91.)):vec3(1.));
}
// One course: brick and head joints, and brick again.
vec3 brickCourse(float x,float row,float w,float seed,float apart,float burnt,vec3 base,vec3 mortar) {
  float q=x/BRICKS.x+.5*mod(row,2.)+(bHash(vec2(row,seed*7.))-.5)*.09,id=floor(q),f=q-id,over=max(0.,.5-min(f,1.-f)/max(w,1e-3));
  vec3 c=brickFace(vec2(id,row),seed,apart,burnt);
  if (over>0.) c=mix(c,brickFace(vec2(f>.5?id+1.:id-1.,row),seed,apart,burnt),over);
  return mix(base*c,mortar,bLine(q,JOINT.x*(.8+.5*bHash(vec2(id+floor(f+.5),row+seed*3.))),w));
}
float brickJoint(vec2 p,vec2 w,float seed) {
  float y=p.y/BRICKS.y,row=floor(y);
  return 1.-(1.-bLine(p.x/BRICKS.x+.5*mod(row,2.)+(bHash(vec2(row,seed*7.))-.5)*.09,JOINT.x,w.x))*(1.-bLine(y,JOINT.y,w.y));
}
vec3 brickwork(vec2 p,vec2 fw,vec3 wall,float seed,out float joint,out float sunk) {
  vec2 w=fw/BRICKS;
  float load=bHash(vec2(seed*151.,2.)),mason=bHash(vec2(seed*83.,6.)),lime=smoothstep(.36,.55,dot(wall,vec3(.333)));   // lime: painted over, joints and all
  float apart=mix(.22,.5,load)*(1.-.85*lime),burnt=max(0.,bHash(vec2(seed*47.,8.))-.45)*.2*(1.-lime);
  vec3 mortar=mix(mason<.88?vec3(.46,.42,.36):vec3(.15,.145,.14),wall*1.25,lime>.5?.9:mason<.5?.12:mason<.88?.55:.1);
  vec3 base=max(wall*.3,(wall-.13*mortar)/.87)*(1.+.38*burnt);
  // Bricks are told apart as long as a pixel is no taller than one; where it takes in part of the next course it has that much of its light.
  float y=p.y/BRICKS.y,row=floor(y),f=y-row,over=max(0.,.5-min(f,1.-f)/max(w.y,1e-3)),k=1.-smoothstep(.6,1.4,max(w.x*1.2,w.y));
  vec3 c=mix(base*(1.-.38*burnt),mortar,JOINT.x);
  if (k>0.) {
    vec3 n=brickCourse(p.x,row,w.x,seed,apart,burnt,base,mortar);
    if (over>0.) n=mix(n,brickCourse(p.x,f>.5?row+1.:row-1.,w.x,seed,apart,burnt,base,mortar),over);
    c=mix(c,n,k);
  }
  float bed=bLine(y,JOINT.y,w.y);
  c=mix(c,mortar,bed);
  joint=brickJoint(p,w,seed);sunk=0.;
#if NUM_DIR_LIGHTS > 0
  // The joint lies some 6 mm back: from the sun's side the brick throws its edge over it.
  vec3 l=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
  vec2 s=clamp(vec2(dot(l,gT),dot(l,gB))/max(.15,dot(l,gN))*.006,vec2(-.02),vec2(.02));
  sunk=mix(joint*(1.-brickJoint(p+s,w,seed)),JOINT.y*min(1.,abs(s.y)/.0105),smoothstep(.25,.7,w.y));
#endif
  return c;
}
`,ae=896,j=896,ze=16,$=512,Le=j+$,ye=(ae-$)/2,Ze=Array.from({length:10},()=>{const e=new Et(16777215,1,.01,.01);return e.name="uniform carrier",e}),N=Ze.map(e=>e.color),ra={value:null},ia=`
// Returns cover and ceiling height. Edges soften over one texel, then fade out at the rim of the map.
vec2 ceilingAt(sampler2D atlas,vec3 origin,vec2 point){
  vec2 at=point-origin.xy-${ye.toFixed(1)};
  float edge=max(abs(at.x-${$/2}.),abs(at.y-${$/2}.));
  if(edge>=${($*.48).toFixed(1)}) return vec2(0.);
  vec2 s=textureLod(atlas,(at+vec2(0.,${j}.))/vec2(${j}.,${Le}.),0.).rg;
  // Keep the full bilinear footprint out to the first open texel. A
  // second steep smoothstep here made the bank end in a hard line.
  float cover=s.r*(1.-smoothstep(${($*.38).toFixed(1)},${($*.48).toFixed(1)},edge));
  return vec2(cover,s.g/max(s.r,.05)-512.+origin.z);
}`,Qe=.12;function la(e,t,o=new Float32Array(9),a=0){const{x:f,z:l,ux:r,uz:n,reach:z}=t,g=t.lensY??t.y-(t.high??2.6)+.82;if(o.fill(z,a,a+9),!e?.colliders)return o;const p=z*.5;for(const b of e.colliders(f+r*p,l+n*p,p*1.17,!0)){if(b.gone||b.type!=="prism"||b.material==="glass"||b.y0>g||b.y1<g||!(b.kind==="building"||b.kind==="wall"||b.kind==="poolwall"))continue;const F=b.ring;for(let k=0,M=F.length-1;k<F.length;M=k++){const y=F[M],w=F[k],q=y[0]-f,H=y[1]-l,D=w[0]-y[0],T=w[1]-y[1],C=q*r+H*n,S=q*n-H*r,B=D*r+T*n,I=D*n-T*r;if(!(Math.max(C,C+B)<0||Math.min(C,C+B)>z||Math.min(S,S+I)>z*.3||Math.max(S,S+I)<-z*.3))for(let v=0;v<9;v++){const m=(v-4)*Qe,x=(C*m-S)/(I-B*m);if(!(x>=0&&x<=1))continue;const A=C+B*x;A>=0&&A<o[a+v]&&(o[a+v]=A)}}}return o}const ca=`
${Xe}
${oa}
${sa}
${Ve}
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
  gl_Position=vec4((vAt-field.xy)/${ae.toFixed(1)}*2.-1.,0.,1.);
}`,za=`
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
    float ahead=s*vPlace.w,ray=clamp(4.+x/(max(.1,ahead)*${Qe}),0.,7.999);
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
}`;function Da({renderer:e,scene:t,world:o}){const a=new _t(j,Le,{count:2,type:Nt,depthBuffer:!1,minFilter:be,magFilter:be,generateMipmaps:!1});le.LTC_FLOAT_1=le.LTC_HALF_1=a.textures[0],ra.value=a.textures[0],le.LTC_FLOAT_2=le.LTC_HALF_2=a.textures[1],t.add(...Ze);const f={field:{value:new Dt},night:h.uNight,uHour:h.uHour},l=new Ft().copy(new qt(1,1).rotateX(-Math.PI/2)),r=new Ct({glslVersion:Ot,vertexShader:ca,fragmentShader:za,uniforms:f,depthTest:!1,depthWrite:!1,side:Pt,blending:It,blendEquation:Bt,blendSrc:ce,blendDst:ce,blendSrcAlpha:ce,blendDstAlpha:ce,transparent:!0}),n=new $t(l,r),z=new Ht,g=new Ut(-1,1,1,-1,0,1);n.frustumCulled=!1,z.add(n);const p=20,b=(v,m)=>{e.setRenderTarget(a),e.compile?.(v,m),e.setRenderTarget(null)};let F=null,k=0,M=null,y=null,w=0,q=0,H=!0,D=null,T=!0;function C(v){if(v<=k)return;k=Math.max(512,v*2);const m=M;M=new Float32Array(k*p),m&&M.set(m),y&&l.dispose(),T=!0,y=new jt(M,p,1),y.setUsage(Gt),["place","tone","aim","stopsA","stopsB"].forEach((x,A)=>l.setAttribute(x,new Vt(y,4,A*4)))}C(1),b(z,g);const S=(v,m,x,A,L,R,P,G,V,E,d=0)=>{C(w+1),M.set([v,m,x,A,L[0]*R,L[1]*R,L[2]*R,P,G,V,E,d],w*p),M[++w*p-1]=-1},B=new Wt,I=(v,m,x,A)=>{a.viewport.set(v,m,x,A),a.scissor.set(v,m,x,A),a.scissorTest=!0};return{still(v){w=0;for(const m of v){const x=m.suite!=null?m.lobby?5:4:m.wall?3:m.road?2.25:m.throw?2:0;S(m.x,m.y,m.z,m.r,m.rgb,m.k,m.high,m.ux??0,m.uz??0,x,m.throw??0),m.suite!=null?M[w*p-8]=m.suite:m.turn!==void 0&&(M[w*p-1]=m.turn)}q=w,h.town.value=1-Math.exp(-w/70),T=!0},set shelter(v){D=v,v?.link?.(b)},bounce(v){return F=v({renderer:e,world:o,target:a,place:N[8]}),F},update(v){const m=h.uNight.value>.02,x=m||N[6].r>.5||N[5].r>.004||h.uRain.value>0,A=Math.round(v.x/ze)*ze-ae/2,L=Math.round(v.z/ze)*ze-ae/2,R=Math.round(v.y/64)*64;x&&(f.field.value.set(A,L,R),N[2].setRGB(A,L,R));let P=0;if(x&&D&&(I(0,j,$,$),P=D.draw(e,a,A+ye,L+ye,R)?1:0),N[3].setRGB(m?1:0,P,N[3].b),I(0,0,j,j),!m){H||(H=!0,e.setRenderTarget(a),e.clear(),e.setRenderTarget(null));return}H=!1,w=q;for(const u of h.beams)S(u.x,u.y,u.z,u.reach,u.rgb,u.k,u.high??2.6,u.ux,u.uz,1),la(o,u,M,w*p-9);for(const u of h.glows)S(u.x,u.y,u.z,u.r,u.rgb,u.k,u.high??2,0,0,0);l.instanceCount=w,n.visible=w>0;const G=T?0:q;w>G&&(y.clearUpdateRanges(),y.addUpdateRange(G*p,(w-G)*p),y.needsUpdate=!0),T=!1;const{autoClear:V,toneMapping:E}=e,d=e.shadowMap.autoUpdate,c=e.getClearAlpha();e.getClearColor(B),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0),e.setRenderTarget(a),e.render(z,g),e.setRenderTarget(null),e.setClearColor(B,c),Object.assign(e,{autoClear:V,toneMapping:E}),e.shadowMap.autoUpdate=d}}}const Oa=`
#if NUM_RECT_AREA_LIGHTS > 3
  ${ia}
  float lampFilm = 0.0;
  vec3 lampLight( vec3 viewPoint, vec3 n, vec3 albedo ) {
    vec3 p = ( vec4( viewPoint, 0.0 ) * viewMatrix ).xyz + cameraPosition;
    vec2 at = ( p.xz - rectAreaLights[ 2 ].color.xy ) * ${(1/ae).toFixed(9)}, q = abs( at * 2.0 - 1.0 );
    float rim = 1.0 - smoothstep( .78, .97, max( q.x, q.y ) );
    if ( rim <= 0.0 ) return vec3( 0.0 );
    at.y *= ${(j/Le).toFixed(9)};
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
`,fa=22.5,ma=-125,Ie=2.5,Pe=[".................zzzygzzzzzzz......","..........e99b206rbaad47a331765101.....000100000000......","........zzzzzzzzzzzzea8b42bsulljb6150009xk49630000085300a80000000000b81000000012000000000000000010000000000000000000020000000000......","....zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzog6c13dqwmqomg43001lzl79pl20001pzlbb674000038510000000000000510056000012000000000000000000000000ce7700000169......",".5105wzzzzzztzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzyzzzzzzzzzzzzzzzzzzzzzyzzyzzqqwvyy806owxxsf1002i74ajqj800005jbch540000011103onrzg000umts7520000000176400000010028810000000047730000000030000000000006ad400000003....",".s651stzzzxulskpuzzzzzzztzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzyuyzzzzzzzvh88fnuzzjpl911057clqvtg10000009mlog10000323ekkg00000104eifa00000004d871000002166360000000001781000002101895000000005124000000000....","e14begtzzqf5kd82kmnlzvpfzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzonpsxwxzzzzzzzzzzzzzzzzzwenpvzzzzzzrkb69pzyzzzwi20000esuxyx7000001fpyyuf000000jtgrk80000007koue270000fpnmtp10000004cgi50000000148i90000000019e4001004203016000000025ninc6000019b...","srqgajnsornkzzzzzxzzzzzzzzzzzzzzzzzzzzzzztzzzzzzzzzzzzzzzzzzzzzzpuzzzzzzzzzzzzzzzzzzzzzzxptwzzzzzzzzzehvzzzzzzzzxi000jyzzzzzu1000itxzzzyu1000exzzzy80000008ovzvna00004flzzzvq00007tyxyvuk10004irsxwg100000067hg300000018ipp900000028hsn400000007eor800000004ajlc00000005..","22000ezzzl00xzzzwuxvsxywzzzwsszzzzzzzzzzscgkmstzzzzzwtzzzzzzzzzzubqtoqxzzzzzztjkpyzzzzzzwluyzzzzzzzzxmpuyzzzzzzz81168fpyzzzs400003nyzzzzy1000isyzzzzx0000ixzzzzt7000007kxzzo00000006iml600000002qwsl10000018.juuh0000003dwrso00000029ewze000000057mo5000000000ga400000000048200000000","020128xxf9001500005swj00wzxnoepzzywpzzzoe1zzzyyzzzzzkfptsrwzzzzztalvptxzzzzzrfoyzxzzzzzzmlrywtsyzzzzy65hwvyzzzzzyd001etzzzzzo10002izzzzzs3000iwzzzzy500000enzzwq1000008gzzxr0000005dzzzw3000008gvzyf70000034...pzsd00000001zzzwa0001278zzza00000000kzzc00000002","0100004pne01bmb000691100zzyvk4lzd8gzzzsi00bwpf1pzzzz600yzlfzzzzzzrzzzzzzzzzzwmszyyzzzzzzyicuwyzzzzzzzo0mvyzzzzzzz601dmtzzzzzz2007fqzzzzzm00085izzzxs7000002szzzz5000856x.........."].map(e=>e.match(/\.|[0-9a-z]{12}/g).map(t=>t==="."?null:Array.from(t,o=>parseInt(o,36)/35))),pe=[15,46,74,105,135,166,196,227,258,288,319,349],ee=365;function da(e,t){const o=(e-fa)/Ie-.5,a=(t-ma)/Ie-.5,f=Array(12).fill(0);let l=0;if(!(o>-1&&o<Pe.length&&a>-1&&a<24))return null;for(let r=Math.floor(o)-1;r<=Math.floor(o)+2;r++)for(let n=Math.floor(a)-1;n<=Math.floor(a)+2;n++){const z=Pe[r]?.[n],g=Math.hypot(r-o,n-a),p=z?Math.max(0,1-g/1.5)**2+1e-6*Math.max(0,4-g):0;if(p){l+=p;for(let b=0;b<12;b++)f[b]+=p*z[b]}}return l?f.map(r=>r/l):null}function De(e,t){const o=(t%ee+ee)%ee;let a=11;for(;a>=0&&pe[a]>o;)a--;const f=(a+12)%12,l=(a+1)%12,r=pe[f]-(a<0?ee:0),n=pe[l]+(a===11?ee:0),z=(o-r)/(n-r),g=z*z*(3-2*z);return e[f]*(1-g)+e[l]*g}const W=(e,t=0,o=1)=>Math.max(t,Math.min(o,e)),s=(e,t,o)=>{const a=W((o-e)/(t-e));return a*a*(3-2*a)},i=365,et=4.6,tt=e=>Math.exp(-e*e/2)/2.5066,at=e=>{const t=1/(1+.2316419*Math.abs(e)),o=tt(e)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return e>0?1-o:o},ua=(e,t=0,o=et)=>{const a=(e-t)/o;return o*(tt(a)+a*at(a))},ha=e=>e>40.4?-124.1:e>34.5?-120.6-(e-34.5)*.6:-117.3-(e-32.5)*1.6,pa=e=>e>41?-70.2+(e-41)*.6:e>35?-75.6+(e-35)*.9:e>30.5?-81.2+(e-30.5)*1.2:-80.1;function Oe(e,t,o=0){const a=Math.cos(e*Math.PI/180),f=Math.max(0,(t-ha(e))*a),l=Math.max(0,(pa(e)-t)*a),r=Math.exp(-((f/3)**1.8)),n=Math.exp(-((l/1.5)**1.4)),z=s(0,3,f)*s(-102,-106,t),g=z*s(37,33.6,e),p=s(40.5,44,e),b=25.4-.8*(e-25.6)-.22*Math.max(0,e-43),F=17.2-.45*(e-34),k=b*(1-r)+F*r+z*2.6+g*2.6*(1-s(900,2100,o)*1.4)-n*p*2-o*(.0044+.0012*s(1500,2800,o)),M=(4.9+Math.max(0,e-25.4)*.62-n*(.6+2.6*s(30,40,e))+g*1.5-Math.min(2.6,o*8e-4))*(1-r)+(3.4+Math.max(0,e-33)*.21)*r,y=s(-101,-112,t)*s(39,45,e)*(1-.55*r);return{lat:e,lon:t,height:o,mean:k+3*y,swing:Math.max(2.2,M-3.4*y),late:30+r*18+n*6,rain:(1.15+.95*s(-96,-84,t)+.8*n+3.2*r*s(34,44,e)-.4*z)*(1+1.1*s(1500,3e3,o)*z)}}const Z=(e,t)=>e.mean+e.swing*Math.cos((t-172-e.late)/i*2*Math.PI),$a=e=>23.44*Math.sin(2*Math.PI*(e*i-80)/i)*Math.PI/180,va=9.2,ve=500,ge=-1500,we=17;function te(e,t){const o=new Float32Array(i),a=[];let f=0;for(let l=-t;l<=t;l+=3){const r=Math.exp(-l*l*3.1/(t*t));a.push(r),f+=r}for(let l=0;l<i;l++){let r=0;for(let n=0;n<a.length;n++)r+=e[(l-t+n*3+i)%i]*a[n];o[l]=r/f}return o}function $e(e){const t=new Float32Array(i),o=new Float32Array(i),a=8-3.4*s(1800,2800,e.height);let f=0;for(let l=0;l<i*2;l++){const r=Z(e,l%i),n=1.9*e.rain*at((1.1-r)/et),z=2.2*ua(r,.25,a)+.08*Math.min(f,21);f=Math.max(0,f+n-z),t[l%i]=f,o[l%i]=Math.max(1-Math.exp(-f/va),n/(n+z*.62+.02)*s(.15,.5,n))}return{swe:t,cover:te(o,30)}}const xe=e=>s(.2,.75,1/(1+Math.exp(-e))),ga=130,He=e=>{const t=W(e,.0025,.9975);return Math.log(t/(1-t))};function ot(e,t,o=0){const a=Oe(e,t,o),f=[],l=d=>(d%i+i)%i,r=196;for(let d=0;d<we;d++)f.push($e(Oe(e,t,o+ge+d*ve)).cover);const n=$e(a),z=new Float32Array(i),g=new Float32Array(i);let p=0;for(let d=0;d<i*2;d++){const c=Z(a,d%i);p=Math.max(0,p+Math.max(-9,-c-.6)*(c<0?1:2.3)),z[d%i]=.022*Math.sqrt(p),g[d%i]=s(.015,.16,z[d%i])}const b=te(z,18),F=te(g,21),k=s(2.3,9,a.mean-a.swing)*s(23,26.5,a.mean+a.swing),M=new Float32Array(i),y=s(2.5,3.3,a.rain);let w=0,q=0;for(let d=0;d<i*2;d++){const c=Z(a,d%i),u=.75*s(12,6,c)*(1-y),U=s(17,6.3,c);w+=(u-w)*(u>w?.02:.06),q+=(U-q)*(U>q?.3:.13),M[d%i]=W((w*(1-k)+q*k-.03)/.97)}const H=te(M,15),D=-117.2-(e-33.5)*.62,T=s(D+.2,D-.6,t)*s(42,39.5,e)*s(0,5,a.mean-a.swing),C=s(24.5,28,a.mean+a.swing),S=13+C*(5+4*s(1.7,1.25,a.rain)),B=new Float32Array(i);let I=0;for(let d=0;d<i*2;d++){const c=Z(a,d%i);I=W(I+.05*s(S,S-7,c)-.045*s(S-6,S+1,c)),B[d%i]=W((I-.04)/.96)*(1-.7*y)*(1-T)}const v=te(B,15),m=wa(a),x=da(e,t),A=(d,c)=>{const u=x?s(.06,.7,De(x,d)):c;return Math.max(u,.95*T*s(125,165,d)*(1-s(300,335,d)))},L=a.mean-a.swing,R=s(-102,-105,t)*s(-118.5,-116.5,t)*s(37.5,36,e)*(1-s(1600,2300,o)),P=Math.max(s(13,19,L),.42*R*s(8.5,11.5,L)),G=297+2.2*(a.mean-10)+1.95*Math.max(0,L-3),V=132-3.1*(a.mean-10)-2.1*Math.max(0,L-3),E=(d,c)=>{const u=l(c),U=Math.floor(u),oe=u-U;return d[U]*(1-oe)+d[(U+1)%i]*oe};return{climate:a,coldest:L,keep:P,at(d){const c=l(d*i),u=Z(a,c),U=E(n.swe,c),oe=E(n.cover,c),fe=c>=r,J=(_,X)=>s(V+_,V+X,fe?c-i:c),se=(fe?c:c+i)-G,Te=1-s(-47,47,se)*(1-.96*J(-36,18)-.04*J(12,46))*(1-P),lt=s(-54,19,se)*(1-J(-66,-34))*(1-P*.8)*(1-R*.4),ct=J(-54,-28)*(1-J(-24,6))*(1-P*.85)*(1-R*.5),zt=s(-42,22,se)*(1-.45*s(34,130,se))*(1-J(-75,-25))*(1-P)*(1-R*.6),me=_=>E(f[_],c);let de=o+ge+(we-1)*ve;for(let _=1;_<we;_++)if(me(_)>.5){const X=me(_-1);de=o+ge+(_-1+W((.5-X)/Math.max(1e-4,me(_)-X)))*ve;break}const Y=de-o,ne=He(oe),Re=Math.max(de,o+500),Ee=W(-ne*Y/(Y*Y+3600)+.004*3600/(Y*Y+3600),0,.02)*(1-s(300,900,Math.abs(Y))),re=xe(ne),ft=E(b,c),_e=E(H,c),ue=A(c,_e),Ne=_e*(x?.45+.55*Math.min(1,De(x,c)/.12):1),mt=Math.max(0,xe(He(E(n.cover,c-5)))-re),dt=W(s(.01,.9,re)*(.1+.9*s(-9,2,u))+.75*mt*s(-2,4,u)),ut=s(330,440,c<r?c+i:c),ht=s(-97,-92,t)*s(38.5,34,e),pt=Math.max(E(v,c)*(1-.7*J(-58,-26))*(x?.15+.85*Math.min(1,ue/.35):1),x?.85*s(.4,.85,ue)*(1-T):0),Fe=T*s(325,375,c<r?c+i:c)*(1-(fe?0:s(105,150,c))),ie=(_,X,wt)=>_.map((qe,xt)=>qe+(X[xt]-qe)*wt),vt=ie(ie([.172,.16,.1],[.202,.176,.113],s(.6,1,Ne)),[.276,.239,.152],k),gt=Fe>0?[.11,.135,.074]:ie(ie([.25,.205,.136],[.252,.181,.117],ht),[.22,.193,.14],ut*.7);return{phase:d,day:c,parch:ue,since:l(c-V+150)-150,tempC:u,rest:vt,wild:gt,cured:Math.max(pt,Fe),moss:y*(1-Te),field:m.at(c),snow:re,snowDepth:U*.0042+re*.04,snowBase:ne,snowSlope:Ee,snowLine:Re,autumn:lt,leaf:Te,bloom:ct,litter:zt,dormant:Ne,hills:xe(Math.max(ne+Ee*300,(o+(t<-102?2e3:400)-Re)/ga)),ice:E(F,c),iceDepth:ft,wet:dt,cold:s(3,-2,u)}}}}function wa(e){const t=n=>Z(e,(n%i+i)%i);let o=60,a=0,f=0;for(;o<150&&t(o)<14.5;)o++;for(a=o;a<290&&f<1650&&(a<220||t(a)>12.5);a++)f+=Math.min(17,Math.max(0,t(a)-10));a=Math.max(a,212);const l=Math.min(o+66,192),r=a+32;return{sown:o,ripe:a,cut:r,at(n){const z=s(r-9,r+9,n),g=s(o-24,o-4,n);return{grown:s(o+8,l,n)*(1-z),ripe:s(a-24,a+14,n),stubble:n>=200?z*(1-.35*s(325,435,n)):(1-.35*s(-40,70,n))*(1-g)}}}}function xa(e){const t=(o,a,f)=>{let l=.25,r=null;for(let n=o;n<=a;n+=2){const z=e.at(n/i),g=f(z)*(1-z.snow);g>l&&(l=g,r=n/i)}return r};return{spring:t(45,165,o=>o.bloom),autumn:t(240,350,o=>o.autumn*o.leaf**1.2)}}const st=["January","February","March","April","May","June","July","August","September","October","November","December"],Me=[0,31,59,90,120,151,181,212,243,273,304,334,365];function nt(e){const t=(e%1+1)%1*i;let o=0;for(;o<11&&Me[o+1]<=t;)o++;return{index:o,name:st[o],day:Math.floor(t-Me[o])+1}}function rt(e){const t=(e%1+1)%1*i;return t<35?"Midwinter":t<60?"Late winter":t<91?"Early spring":t<121?"Spring":t<152?"Late spring":t<181?"Early summer":t<213?"Midsummer":t<244?"Late summer":t<273?"Early autumn":t<304?"Autumn":t<335?"Late autumn":t<355?"Early winter":"Midwinter"}const Ue={winter:.055,spring:.345,summer:.54,autumn:.78,fall:.78};function Ha(e){if(e==null||e==="")return null;const t=String(e).toLowerCase(),o=Number(t);if(Number.isFinite(o))return(o%1+1)%1;if(t in Ue)return Ue[t];const a=st.findIndex(f=>f.toLowerCase().startsWith(t.slice(0,3)));return a<0?null:(Me[a]+15)/i}const ba=.54;let Q=ot(45,-93,260),We="",K=ba,it=null;const ya=(e,t,o)=>{const a=Math.max(0,Math.min(1,(o-e)/(t-e)));return a*a*(3-2*a)};function Ua(e,t,o=0){const a=`${e.toFixed(2)},${t.toFixed(2)},${Math.round(o/20)}`;return h.place.lat=e,h.place.lon=t,a!==We&&(We=a,Q=ot(e,t,o),it=null),Ma(K)}function Ma(e){K=(e%1+1)%1;const t=Q.at(K),o=nt(K),a=Q.climate;return je(t)||At(),h.uSnow.value=t.snow,h.uAutumn.value=t.autumn,h.uLeaf.value=t.leaf,h.uIce.value=t.ice,h.uBloom.value=t.bloom,h.uDormant.value=t.dormant,h.uLitter.value=t.litter,h.uDay.value=t.since,h.uMoss.value=t.moss,h.uRest.value.set(...t.rest,t.parch),h.uWild.value.set(...t.wild,t.cured),h.uCrop.value.set(t.field.grown,t.field.ripe,t.field.stubble),Object.assign(h.season,{phase:K,month:o.index,label:`${o.name} ${o.day}`,name:rt(K),tempC:t.tempC,height:a.height,rain:a.rain,snowDepth:t.snowDepth,ice:t.iceDepth,snowy:t.snow,warm:Q.keep}),N[4].setRGB(t.snowBase,t.snowSlope,a.height),h.season.lon=a.lon,h.season.thaw=t.wet,N[5].g=t.autumn,N[5].b=t.litter,Aa(),N[6].setRGB(Math.max(t.snow,t.hills)>.002?1:0,t.snowLine,t.ice),N[7].setRGB(1-ya(13,18,t.tempC),t.iceDepth,t.dormant),t}const Wa=()=>K,ja=()=>it??=xa(Q);function Aa(){const e=Math.max(h.weather.film,h.weather.damp*Math.max(0,1-2*h.uSnow.value));N[5].r=h.uWet.value=h.season.thaw+(1-h.season.thaw)*e}const Ga=e=>je(Q.at((e%1+1)%1)),Va=e=>{const t=nt(e);return{name:rt(e),month:t.name,day:t.day}},Sa={pond:1.15,lake:1,river:.34,stream:.55,canal:.8,bay:.5,ocean:0,pool:1.1,basin:1.15},Ja=[.8,1.15,1,.34,.55,.8,.5,0,1.1,1.15];function Ka(e,t=20,o=2,a=h.season){const f=Sa[e]??.8;return Math.max(0,(a.ice??0)*f*(1+.12*Math.exp(-Math.max(0,t)/9))-.05*(1-Math.exp(-Math.max(0,t)/30))*Math.min(1.4,o/3)*(f<1?1.6:1))}export{Oa as A,Pa as B,Zt as C,Z as D,Oe as E,Ja as F,$a as G,Ve as L,_a as P,Na as R,ia as S,Kt as U,Fa as W,ja as a,Va as b,N as c,Ma as d,ba as e,Wa as f,Ga as g,Ua as h,Ka as i,qa as j,Ca as k,Ba as l,Je as m,Ia as n,oa as o,Ha as p,sa as q,Xt as r,ra as s,Yt as t,Aa as u,$ as v,Da as w,Ea as x,ae as y,Xe as z};
