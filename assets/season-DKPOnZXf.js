import{e as u}from"./environment-C03O3gkz.js";import{U as ce}from"./three.module-B80r5_s9.js";import{a as Se,l as At,t as Ce,C as pe,k as St,s as kt,m as Ge,g as Lt}from"./local-sky-BFWVw77i.js";import{w as Ve,a0 as ke,fL as Tt,x as Et,bq as Rt,g as _t,R as Nt,L as ye,fn as Ft,af as qt,aK as Bt,b as Ct,P as It,ah as Pt,aA as ze,aI as Dt,d as Ot,e as $t,V as Ht,aj as jt,M as Ut,ad as Wt,ay as Gt,C as Vt,aQ as Kt,D as Jt,aR as Yt}from"./three.core-ETNCTeBJ.js";const Ie=e=>(e%512+512)%512,Xt=e=>e-Math.floor(e),Fa=(e,t)=>Xt(Ie(Math.floor(e/3))*.754877666+Ie(Math.floor(t/3))*.569840291),Ke=`
float lampTurn(vec2 at){vec2 q=mod(floor(at/3.),512.);return fract(q.x*.754877666+q.y*.569840291);}
// night: 0 day .. 1 night. A lamp starts weakly under a bright sky and reaches its strength as the eye opens.
float lampOn(float turn,float night){float from=.12+.56*turn;return smoothstep(from,from+.035,night)*mix(.62,1.,night);}
`,Zt=e=>`
vec3 uneven(vec3 c,vec2 p,float px,float much) {
  float v=(${e}(p*.13+3.)-.5)*.85+(${e}(p*.61+17.)-.5)*.65;
  if (px<.25) v+=(${e}(p*2.7+29.)-.5)*.4*(1.-smoothstep(.1,.25,px));
  return c*(1.+v*much)*mix(vec3(1.),v<0.?vec3(.98,1.,.97):vec3(1.03,1.,.95),min(1.,abs(v)*5.*much));
}
`,Le={key:"",patch:null},Qt=()=>Le.key,ea=(e,t)=>{Le.patch?.(e,t)};globalThis.rebelLook=Le;const ta=`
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
`,Je=Se.has("walls"),Ye=new Ve(new Uint8Array([255]),1,1,ke);Ye.needsUpdate=!0;const Xe=Je?{uPanes:{value:Ye}}:{};Je&&typeof document<"u"&&new Tt().load("./assets/buildings/panes.webp",e=>{Object.assign(e,{format:ke,wrapS:Rt,generateMipmaps:!0,minFilter:Et,flipY:!1}),e.needsUpdate=!0,Xe.uPanes.value=e});const qa=`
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
`,Ze=`
float bHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}`,aa=`
${Ze}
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
${Zt("bNoise")}
// Stable per-pixel threshold for distance dithering.
float bDither(vec2 p) {return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
`,oa=`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
`,sa=`vWPos=(modelMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*objectNormal);
vTone=color*color;
`;let O=null;function na(){if(O)return O;const e=new Uint8Array(256*256);let t=2654435769;for(let o=0;o<e.length;o++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825)+1831565813|0,e[o]=(t^t>>>15)>>>0&255;return O=new Ve(e,256,256,ke),O.wrapS=O.wrapT=Nt,O.magFilter=O.minFilter=ye,O.needsUpdate=!0,O}const ra=`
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
`,Ba=`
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
`,Ca=`
float brickMottle(vec2 p,float px,float seed) {
  float near=1.-smoothstep(.1,.34,px);
  float a=bNoise(vec2(p.x*.62,p.y*2.3)+seed*23.)-.5,b=near>0.?bNoise(vec2(p.x*2.7,p.y*6.1)+seed*37.)-.5:0.;
  return 1.+a*.2*(1.-smoothstep(.3,1.1,px))+b*.27*near;
}
`,Ia=`
float wallWeather(float field,float streak,float foot,float head,float px) {
  float rain=smoothstep(.48,.91,streak)*(1.-smoothstep(.18,.65,px));
  float splash=1.-smoothstep(.02,.43+.47*field,foot);
  float drip=1.-smoothstep(.04,1.15+1.8*field,head);
  return 1.014+(field-.5)*.22-rain*(.051+.105*drip)-splash*(.10+.085*rain);
}
`,ia=`
float shopTrade(float id) {return bHash(vec2(mod(id,256.),71.));}
float shopLight(float id,float trade) {
  float shift=id>=256.?tenantLight(trade,true):tenantLight(.36+.64*trade,false);
  return mix(.07+.17*step(.74,trade),.89,shift);
}
`,la=`
if (vUV2.y<13. && gRough>.45 && uNight<1. && !streetLit()) {
  float shade=1.-smoothstep(.01,.25,reflectedLight.directDiffuse.g);
  float bounce=shade*(1.-uNight)*(1.-smoothstep(2.,13.,vUV2.y))*smoothstep(.45,.68,gRough);
  reflectedLight.indirectDiffuse*=1.+bounce*vec3(.17,.105,.038);
}
`;function Pa(e,{vertexPars:t="",vertexMain:o="",pars:a="",surface:f,afterLights:i="",options:r={},uniforms:n={}}){const c=new _t({vertexColors:!0,roughness:1,metalness:0,...r});c.name=e,c.onBeforeCompile=d=>{Object.assign(d.uniforms,n,At,Xe,{uBldgNoise:{value:na()}}),d.vertexShader=d.vertexShader.replace("#include <common>",`#include <common>
`+oa+t).replace("#include <color_vertex>","").replace("#include <color_pars_vertex>","").replace("#include <begin_vertex>",`#include <begin_vertex>
`+sa+o),d.fragmentShader=d.fragmentShader.replace("#include <color_pars_fragment>",`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
// Pale walls under the street camera (core/look.js TONES); brick and dark paint are as they were.
vec3 painted(vec3 c) {return c${Ce.paint===1?"":`*mix(1.,${Ce.paint.toFixed(3)},smoothstep(.1,.4,dot(c,vec3(.2126,.7152,.0722))))`};}
${Ke}
${aa}${pe?St+(a.includes("uniform vec4 localBox")?"":`uniform vec4 localBox;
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
${pe?"float porchSees=porchShare(vWPos,gN,localBox);gAO*=porchSees;":""}
reflectedLight.directDiffuse*=gSun;reflectedLight.directSpecular*=gSun;
reflectedLight.indirectDiffuse*=gAO${pe?"*porchGlow(porchSees,diffuseColor.rgb)":""};reflectedLight.indirectSpecular*=gAO;
${e==="wall"||e==="facade"?la:""}
${Se.has("shade")?ta:""}// (What a room gets of the day is read next: it must know of the hidden sky.)
${i}`),ea(d,"bldg."+e)},kt(c,e==="roof"||e==="far"?"roof":/^(trim|detail|prop)/.test(e)?"thing":"wall");const g="bldg-"+e+"-10";return c.customProgramCacheKey=()=>g+Qt(),c}const Da=Se.has("walls"),Oa=`
float lapShade(float y,float e,float thick,float w) {
#if NUM_DIR_LIGHTS > 0
  vec3 l=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
  return bStripe(y,.99-clamp(thick*max(0.,dot(l,gB))/max(.08,dot(l,gN))/e,0.,.6),.99,w);
#else
  return 0.;
#endif
}
`,$a=`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`,Ha=`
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
`,oe=896,W=896,fe=16,$=512,Te=W+$,Me=(oe-$)/2,Qe=Array.from({length:10},()=>{const e=new Ft(16777215,1,.01,.01);return e.name="uniform carrier",e}),T=Qe.map(e=>e.color),ca={value:null},za=`
// Returns cover and ceiling height. Edges soften over one texel, then fade out at the rim of the map.
vec2 ceilingAt(sampler2D atlas,vec3 origin,vec2 point){
  vec2 at=point-origin.xy-${Me.toFixed(1)};
  float edge=max(abs(at.x-${$/2}.),abs(at.y-${$/2}.));
  if(edge>=${($*.48).toFixed(1)}) return vec2(0.);
  vec2 s=textureLod(atlas,(at+vec2(0.,${W}.))/vec2(${W}.,${Te}.),0.).rg;
  // Keep the full bilinear footprint out to the first open texel. A
  // second steep smoothstep here made the bank end in a hard line.
  float cover=s.r*(1.-smoothstep(${($*.38).toFixed(1)},${($*.48).toFixed(1)},edge));
  return vec2(cover,s.g/max(s.r,.05)-512.+origin.z);
}`,et=.12;function fa(e,t,o=new Float32Array(9),a=0){const{x:f,z:i,ux:r,uz:n,reach:c}=t,g=t.lensY??t.y-(t.high??2.6)+.82;if(o.fill(c,a,a+9),!e?.colliders)return o;const d=c*.5;for(const w of e.colliders(f+r*d,i+n*d,d*1.17,!0)){if(w.gone||w.type!=="prism"||w.material==="glass"||w.y0>g||w.y1<g||!(w.kind==="building"||w.kind==="wall"||w.kind==="poolwall"))continue;const E=w.ring;for(let k=0,M=E.length-1;k<E.length;M=k++){const y=E[M],x=E[k],q=y[0]-f,H=y[1]-i,D=x[0]-y[0],R=x[1]-y[1],B=q*r+H*n,S=q*n-H*r,C=D*r+R*n,I=D*n-R*r;if(!(Math.max(B,B+C)<0||Math.min(B,B+C)>c||Math.min(S,S+I)>c*.3||Math.max(S,S+I)<-c*.3))for(let v=0;v<9;v++){const m=(v-4)*et,b=(B*m-S)/(I-C*m);if(!(b>=0&&b<=1))continue;const A=B+C*b;A>=0&&A<o[a+v]&&(o[a+v]=A)}}}return o}const ma=`
${Ze}
${ra}
${ia}
${Ke}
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
}`,da=`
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
    float ahead=s*vPlace.w,ray=clamp(4.+x/(max(.1,ahead)*${et}),0.,7.999);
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
}`;function ja({renderer:e,scene:t,world:o}){const a=new qt(W,Te,{count:2,type:Bt,depthBuffer:!1,minFilter:ye,magFilter:ye,generateMipmaps:!1});ce.LTC_FLOAT_1=ce.LTC_HALF_1=a.textures[0],ca.value=a.textures[0],ce.LTC_FLOAT_2=ce.LTC_HALF_2=a.textures[1],t.add(...Qe);const f={field:{value:new Ht},night:u.uNight,uHour:u.uHour},i=new Ct().copy(new It(1,1).rotateX(-Math.PI/2)),r=new Pt({glslVersion:jt,vertexShader:ma,fragmentShader:da,uniforms:f,depthTest:!1,depthWrite:!1,side:$t,blending:Ot,blendEquation:Dt,blendSrc:ze,blendDst:ze,blendSrcAlpha:ze,blendDstAlpha:ze,transparent:!0}),n=new Ut(i,r),c=new Wt,g=new Gt(-1,1,1,-1,0,1);n.frustumCulled=!1,c.add(n);const d=20,w=(v,m)=>{e.setRenderTarget(a),e.compile?.(v,m),e.setRenderTarget(null)};let E=null,k=0,M=null,y=null,x=0,q=0,H=!0,D=null,R=!0;function B(v){if(v<=k)return;k=Math.max(512,v*2);const m=M;M=new Float32Array(k*d),m&&M.set(m),y&&i.dispose(),R=!0,y=new Kt(M,d,1),y.setUsage(Jt),["place","tone","aim","stopsA","stopsB"].forEach((b,A)=>i.setAttribute(b,new Yt(y,4,A*4)))}B(1),w(c,g);const S=(v,m,b,A,L,_,P,G,V,N,h=0)=>{B(x+1),M.set([v,m,b,A,L[0]*_,L[1]*_,L[2]*_,P,G,V,N,h],x*d),M[++x*d-1]=-1},C=new Vt,I=(v,m,b,A)=>{a.viewport.set(v,m,b,A),a.scissor.set(v,m,b,A),a.scissorTest=!0};return{still(v){x=0;for(const m of v){const b=m.suite!=null?m.lobby?5:4:m.wall?3:m.road?2.25:m.throw?2:0;S(m.x,m.y,m.z,m.r,m.rgb,m.k,m.high,m.ux??0,m.uz??0,b,m.throw??0),m.suite!=null?M[x*d-8]=m.suite:m.turn!==void 0&&(M[x*d-1]=m.turn)}q=x,u.town.value=1-Math.exp(-x/70),R=!0},set shelter(v){D=v,v?.link?.(w)},bounce(v){return E=v({renderer:e,world:o,target:a,place:T[8]}),E.link?.(w),E},update(v){const m=u.uNight.value>.02,b=m||T[6].r>.5||T[5].r>.004||u.uRain.value>0,A=Math.round(v.x/fe)*fe-oe/2,L=Math.round(v.z/fe)*fe-oe/2,_=Math.round(v.y/64)*64;b&&(f.field.value.set(A,L,_),T[2].setRGB(A,L,_));let P=0;if(b&&D&&(I(0,W,$,$),P=D.draw(e,a,A+Me,L+Me,_)?1:0),T[3].setRGB(m?1:0,P,T[3].b),I(0,0,W,W),!m){H||(H=!0,e.setRenderTarget(a),e.clear(),e.setRenderTarget(null));return}H=!1,x=q;for(const p of u.beams)S(p.x,p.y,p.z,p.reach,p.rgb,p.k,p.high??2.6,p.ux,p.uz,1),fa(o,p,M,x*d-9);for(const p of u.glows)S(p.x,p.y,p.z,p.r,p.rgb,p.k,p.high??2,0,0,0);i.instanceCount=x,n.visible=x>0;const G=R?0:q;x>G&&(y.clearUpdateRanges(),y.addUpdateRange(G*d,(x-G)*d),y.needsUpdate=!0),R=!1;const{autoClear:V,toneMapping:N}=e,h=e.shadowMap.autoUpdate,z=e.getClearAlpha();e.getClearColor(C),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0),e.setRenderTarget(a),e.render(c,g),e.setRenderTarget(null),e.setClearColor(C,z),Object.assign(e,{autoClear:V,toneMapping:N}),e.shadowMap.autoUpdate=h}}}const Ua=`
#if NUM_RECT_AREA_LIGHTS > 3
  ${za}
  float lampFilm = 0.0;
  vec3 lampLight( vec3 viewPoint, vec3 n, vec3 albedo ) {
    vec3 p = ( vec4( viewPoint, 0.0 ) * viewMatrix ).xyz + cameraPosition;
    vec2 at = ( p.xz - rectAreaLights[ 2 ].color.xy ) * ${(1/oe).toFixed(9)}, q = abs( at * 2.0 - 1.0 );
    float rim = 1.0 - smoothstep( .78, .97, max( q.x, q.y ) );
    if ( rim <= 0.0 ) return vec3( 0.0 );
    at.y *= ${(W/Te).toFixed(9)};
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
`,ha=22.5,ua=-125,Pe=2.5,De=[".................zzzygzzzzzzz......","..........e99b206rbaad47a331765101.....000100000000......","........zzzzzzzzzzzzea8b42bsulljb6150009xk49630000085300a80000000000b81000000012000000000000000010000000000000000000020000000000......","....zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzog6c13dqwmqomg43001lzl79pl20001pzlbb674000038510000000000000510056000012000000000000000000000000ce7700000169......",".5105wzzzzzztzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzyzzzzzzzzzzzzzzzzzzzzzyzzyzzqqwvyy806owxxsf1002i74ajqj800005jbch540000011103onrzg000umts7520000000176400000010028810000000047730000000030000000000006ad400000003....",".s651stzzzxulskpuzzzzzzztzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzyuyzzzzzzzvh88fnuzzjpl911057clqvtg10000009mlog10000323ekkg00000104eifa00000004d871000002166360000000001781000002101895000000005124000000000....","e14begtzzqf5kd82kmnlzvpfzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzonpsxwxzzzzzzzzzzzzzzzzzwenpvzzzzzzrkb69pzyzzzwi20000esuxyx7000001fpyyuf000000jtgrk80000007koue270000fpnmtp10000004cgi50000000148i90000000019e4001004203016000000025ninc6000019b...","srqgajnsornkzzzzzxzzzzzzzzzzzzzzzzzzzzzzztzzzzzzzzzzzzzzzzzzzzzzpuzzzzzzzzzzzzzzzzzzzzzzxptwzzzzzzzzzehvzzzzzzzzxi000jyzzzzzu1000itxzzzyu1000exzzzy80000008ovzvna00004flzzzvq00007tyxyvuk10004irsxwg100000067hg300000018ipp900000028hsn400000007eor800000004ajlc00000005..","22000ezzzl00xzzzwuxvsxywzzzwsszzzzzzzzzzscgkmstzzzzzwtzzzzzzzzzzubqtoqxzzzzzztjkpyzzzzzzwluyzzzzzzzzxmpuyzzzzzzz81168fpyzzzs400003nyzzzzy1000isyzzzzx0000ixzzzzt7000007kxzzo00000006iml600000002qwsl10000018.juuh0000003dwrso00000029ewze000000057mo5000000000ga400000000048200000000","020128xxf9001500005swj00wzxnoepzzywpzzzoe1zzzyyzzzzzkfptsrwzzzzztalvptxzzzzzrfoyzxzzzzzzmlrywtsyzzzzy65hwvyzzzzzyd001etzzzzzo10002izzzzzs3000iwzzzzy500000enzzwq1000008gzzxr0000005dzzzw3000008gvzyf70000034...pzsd00000001zzzwa0001278zzza00000000kzzc00000002","0100004pne01bmb000691100zzyvk4lzd8gzzzsi00bwpf1pzzzz600yzlfzzzzzzrzzzzzzzzzzwmszyyzzzzzzyicuwyzzzzzzzo0mvyzzzzzzz601dmtzzzzzz2007fqzzzzzm00085izzzxs7000002szzzz5000856x.........."].map(e=>e.match(/\.|[0-9a-z]{12}/g).map(t=>t==="."?null:Array.from(t,o=>parseInt(o,36)/35))),ve=[15,46,74,105,135,166,196,227,258,288,319,349],ee=365;function pa(e,t){const o=(e-ha)/Pe-.5,a=(t-ua)/Pe-.5,f=Array(12).fill(0);let i=0;if(!(o>-1&&o<De.length&&a>-1&&a<24))return null;for(let r=Math.floor(o)-1;r<=Math.floor(o)+2;r++)for(let n=Math.floor(a)-1;n<=Math.floor(a)+2;n++){const c=De[r]?.[n],g=Math.hypot(r-o,n-a),d=c?Math.max(0,1-g/1.5)**2+1e-6*Math.max(0,4-g):0;if(d){i+=d;for(let w=0;w<12;w++)f[w]+=d*c[w]}}return i?f.map(r=>r/i):null}function Oe(e,t){const o=(t%ee+ee)%ee;let a=11;for(;a>=0&&ve[a]>o;)a--;const f=(a+12)%12,i=(a+1)%12,r=ve[f]-(a<0?ee:0),n=ve[i]+(a===11?ee:0),c=(o-r)/(n-r),g=c*c*(3-2*c);return e[f]*(1-g)+e[i]*g}const U=(e,t=0,o=1)=>Math.max(t,Math.min(o,e)),s=(e,t,o)=>{const a=U((o-e)/(t-e));return a*a*(3-2*a)},l=365,tt=4.6,at=e=>Math.exp(-e*e/2)/2.5066,ot=e=>{const t=1/(1+.2316419*Math.abs(e)),o=at(e)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return e>0?1-o:o},va=(e,t=0,o=tt)=>{const a=(e-t)/o;return o*(at(a)+a*ot(a))},ga=e=>e>40.4?-124.1:e>34.5?-120.6-(e-34.5)*.6:-117.3-(e-32.5)*1.6,wa=e=>e>41?-70.2+(e-41)*.6:e>35?-75.6+(e-35)*.9:e>30.5?-81.2+(e-30.5)*1.2:-80.1;function $e(e,t,o=0){const a=Math.cos(e*Math.PI/180),f=Math.max(0,(t-ga(e))*a),i=Math.max(0,(wa(e)-t)*a),r=Math.exp(-((f/3)**1.8)),n=Math.exp(-((i/1.5)**1.4)),c=s(0,3,f)*s(-102,-106,t),g=c*s(37,33.6,e),d=s(40.5,44,e),w=25.4-.8*(e-25.6)-.22*Math.max(0,e-43),E=17.2-.45*(e-34),k=w*(1-r)+E*r+c*2.6+g*2.6*(1-s(900,2100,o)*1.4)-n*d*2-o*(.0044+.0012*s(1500,2800,o)),M=(4.9+Math.max(0,e-25.4)*.62-n*(.6+2.6*s(30,40,e))+g*1.5-Math.min(2.6,o*8e-4))*(1-r)+(3.4+Math.max(0,e-33)*.21)*r,y=s(-101,-112,t)*s(39,45,e)*(1-.55*r);return{lat:e,lon:t,height:o,mean:k+3*y,swing:Math.max(2.2,M-3.4*y),late:30+r*18+n*6,rain:(1.15+.95*s(-96,-84,t)+.8*n+3.2*r*s(34,44,e)-.4*c)*(1+1.1*s(1500,3e3,o)*c)}}const Z=(e,t)=>e.mean+e.swing*Math.cos((t-172-e.late)/l*2*Math.PI),Wa=e=>23.44*Math.sin(2*Math.PI*(e*l-80)/l)*Math.PI/180,xa=9.2,ge=500,we=-1500,xe=17;function te(e,t){const o=new Float32Array(l),a=[];let f=0;for(let i=-t;i<=t;i+=3){const r=Math.exp(-i*i*3.1/(t*t));a.push(r),f+=r}for(let i=0;i<l;i++){let r=0;for(let n=0;n<a.length;n++)r+=e[(i-t+n*3+l)%l]*a[n];o[i]=r/f}return o}function He(e){const t=new Float32Array(l),o=new Float32Array(l),a=8-3.4*s(1800,2800,e.height);let f=0;for(let i=0;i<l*2;i++){const r=Z(e,i%l),n=1.9*e.rain*ot((1.1-r)/tt),c=2.2*va(r,.25,a)+.08*Math.min(f,21);f=Math.max(0,f+n-c),t[i%l]=f,o[i%l]=Math.max(1-Math.exp(-f/xa),n/(n+c*.62+.02)*s(.15,.5,n))}return{swe:t,cover:te(o,30)}}const be=e=>s(.2,.75,1/(1+Math.exp(-e))),ba=130,je=e=>{const t=U(e,.0025,.9975);return Math.log(t/(1-t))};function st(e,t,o=0){const a=$e(e,t,o),f=[],i=h=>(h%l+l)%l,r=196;for(let h=0;h<xe;h++)f.push(He($e(e,t,o+we+h*ge)).cover);const n=He(a),c=new Float32Array(l),g=new Float32Array(l);let d=0;for(let h=0;h<l*2;h++){const z=Z(a,h%l);d=Math.max(0,d+Math.max(-9,-z-.6)*(z<0?1:2.3)),c[h%l]=.022*Math.sqrt(d),g[h%l]=s(.015,.16,c[h%l])}const w=te(c,18),E=te(g,21),k=s(2.3,9,a.mean-a.swing)*s(23,26.5,a.mean+a.swing),M=new Float32Array(l),y=s(2.5,3.3,a.rain);let x=0,q=0;for(let h=0;h<l*2;h++){const z=Z(a,h%l),p=.75*s(12,6,z)*(1-y),j=s(17,6.3,z);x+=(p-x)*(p>x?.02:.06),q+=(j-q)*(j>q?.3:.13),M[h%l]=U((x*(1-k)+q*k-.03)/.97)}const H=te(M,15),D=-117.2-(e-33.5)*.62,R=s(D+.2,D-.6,t)*s(42,39.5,e)*s(0,5,a.mean-a.swing),B=s(24.5,28,a.mean+a.swing),S=13+B*(5+4*s(1.7,1.25,a.rain)),C=new Float32Array(l);let I=0;for(let h=0;h<l*2;h++){const z=Z(a,h%l);I=U(I+.05*s(S,S-7,z)-.045*s(S-6,S+1,z)),C[h%l]=U((I-.04)/.96)*(1-.7*y)*(1-R)}const v=te(C,15),m=ya(a),b=pa(e,t),A=(h,z)=>{const p=b?s(.06,.7,Oe(b,h)):z;return Math.max(p,.95*R*s(125,165,h)*(1-s(300,335,h)))},L=a.mean-a.swing,_=s(-102,-105,t)*s(-118.5,-116.5,t)*s(37.5,36,e)*(1-s(1600,2300,o)),P=Math.max(s(13,19,L),.42*_*s(8.5,11.5,L)),G=297+2.2*(a.mean-10)+1.95*Math.max(0,L-3),V=132-3.1*(a.mean-10)-2.1*Math.max(0,L-3),N=(h,z)=>{const p=i(z),j=Math.floor(p),se=p-j;return h[j]*(1-se)+h[(j+1)%l]*se};return{climate:a,coldest:L,keep:P,at(h){const z=i(h*l),p=Z(a,z),j=N(n.swe,z),se=N(n.cover,z),me=z>=r,K=(F,X)=>s(V+F,V+X,me?z-l:z),ne=(me?z:z+l)-G,Ee=1-s(-47,47,ne)*(1-.96*K(-36,18)-.04*K(12,46))*(1-P),ft=s(-54,19,ne)*(1-K(-66,-34))*(1-P*.8)*(1-_*.4),mt=K(-54,-28)*(1-K(-24,6))*(1-P*.85)*(1-_*.5),dt=s(-42,22,ne)*(1-.45*s(34,130,ne))*(1-K(-75,-25))*(1-P)*(1-_*.6),de=F=>N(f[F],z);let he=o+we+(xe-1)*ge;for(let F=1;F<xe;F++)if(de(F)>.5){const X=de(F-1);he=o+we+(F-1+U((.5-X)/Math.max(1e-4,de(F)-X)))*ge;break}const Y=he-o,re=je(se),Re=Math.max(he,o+500),_e=U(-re*Y/(Y*Y+3600)+.004*3600/(Y*Y+3600),0,.02)*(1-s(300,900,Math.abs(Y))),ie=be(re),ht=N(w,z),Ne=N(H,z),ue=A(z,Ne),Fe=Ne*(b?.45+.55*Math.min(1,Oe(b,z)/.12):1),ut=Math.max(0,be(je(N(n.cover,z-5)))-ie),pt=U(s(.01,.9,ie)*(.1+.9*s(-9,2,p))+.75*ut*s(-2,4,p)),vt=s(330,440,z<r?z+l:z),gt=s(-97,-92,t)*s(38.5,34,e),wt=Math.max(N(v,z)*(1-.7*K(-58,-26))*(b?.15+.85*Math.min(1,ue/.35):1),b?.85*s(.4,.85,ue)*(1-R):0),qe=R*s(325,375,z<r?z+l:z)*(1-(me?0:s(105,150,z))),le=(F,X,yt)=>F.map((Be,Mt)=>Be+(X[Mt]-Be)*yt),xt=le(le([.172,.16,.1],[.202,.176,.113],s(.6,1,Fe)),[.276,.239,.152],k),bt=qe>0?[.11,.135,.074]:le(le([.25,.205,.136],[.252,.181,.117],gt),[.22,.193,.14],vt*.7);return{phase:h,day:z,parch:ue,since:i(z-V+150)-150,tempC:p,rest:xt,wild:bt,cured:Math.max(wt,qe),moss:y*(1-Ee),field:m.at(z),snow:ie,snowDepth:j*.0042+ie*.04,snowBase:re,snowSlope:_e,snowLine:Re,autumn:ft,leaf:Ee,bloom:mt,litter:dt,dormant:Fe,hills:be(Math.max(re+_e*300,(o+(t<-102?2e3:400)-Re)/ba)),ice:N(E,z),iceDepth:ht,wet:pt,cold:s(3,-2,p)}}}}function ya(e){const t=n=>Z(e,(n%l+l)%l);let o=60,a=0,f=0;for(;o<150&&t(o)<14.5;)o++;for(a=o;a<290&&f<1650&&(a<220||t(a)>12.5);a++)f+=Math.min(17,Math.max(0,t(a)-10));a=Math.max(a,212);const i=Math.min(o+66,192),r=a+32;return{sown:o,ripe:a,cut:r,at(n){const c=s(r-9,r+9,n),g=s(o-24,o-4,n);return{grown:s(o+8,i,n)*(1-c),ripe:s(a-24,a+14,n),stubble:n>=200?c*(1-.35*s(325,435,n)):(1-.35*s(-40,70,n))*(1-g)}}}}function Ma(e){const t=(o,a,f)=>{let i=.25,r=null;for(let n=o;n<=a;n+=2){const c=e.at(n/l),g=f(c)*(1-c.snow);g>i&&(i=g,r=n/l)}return r};return{spring:t(45,165,o=>o.bloom),autumn:t(240,350,o=>o.autumn*o.leaf**1.2)}}const nt=["January","February","March","April","May","June","July","August","September","October","November","December"],Ae=[0,31,59,90,120,151,181,212,243,273,304,334,365];function rt(e){const t=(e%1+1)%1*l;let o=0;for(;o<11&&Ae[o+1]<=t;)o++;return{index:o,name:nt[o],day:Math.floor(t-Ae[o])+1}}function it(e){const t=(e%1+1)%1*l;return t<35?"Midwinter":t<60?"Late winter":t<91?"Early spring":t<121?"Spring":t<152?"Late spring":t<181?"Early summer":t<213?"Midsummer":t<244?"Late summer":t<273?"Early autumn":t<304?"Autumn":t<335?"Late autumn":t<355?"Early winter":"Midwinter"}const Ue={winter:.055,spring:.345,summer:.54,autumn:.78,fall:.78};function Ga(e){if(e==null||e==="")return null;const t=String(e).toLowerCase(),o=Number(t);if(Number.isFinite(o))return(o%1+1)%1;if(t in Ue)return Ue[t];const a=nt.findIndex(f=>f.toLowerCase().startsWith(t.slice(0,3)));return a<0?null:(Ae[a]+15)/l}const Aa=.54;let Q=st(45,-93,260),We="",J=Aa,lt=null;const Sa=(e,t,o)=>{const a=Math.max(0,Math.min(1,(o-e)/(t-e)));return a*a*(3-2*a)};let ct={snow:0,snowBase:-9,snowSlope:0,hills:0,height:0},ae=0;function Va(e){ae=e,zt()}function zt(){const{snow:e,snowBase:t,snowSlope:o,hills:a,height:f}=ct;let i=t;if(ae>.002){let r=0,n=1;for(let g=0;g<18;g++){const d=(r+n)/2;d*d*(3-2*d)<Math.min(.995,ae)?r=d:n=d}const c=.2+.55*r;i=Math.max(t,Math.log(c/(1-c)))}u.uSnow.value=Math.max(e,ae),T[4].setRGB(i,o,f),T[6].r=Math.max(e,a,ae)>.002?1:0}function Ka(e,t,o=0){const a=`${e.toFixed(2)},${t.toFixed(2)},${Math.round(o/20)}`;return u.place.lat=e,u.place.lon=t,a!==We&&(We=a,Q=st(e,t,o),lt=null),ka(J)}function ka(e){J=(e%1+1)%1;const t=Q.at(J),o=rt(J),a=Q.climate;return Ge(t)||Lt(),u.uAutumn.value=t.autumn,u.uLeaf.value=t.leaf,u.uIce.value=t.ice,u.uBloom.value=t.bloom,u.uDormant.value=t.dormant,u.uLitter.value=t.litter,u.uDay.value=t.since,u.uMoss.value=t.moss,u.uRest.value.set(...t.rest,t.parch),u.uWild.value.set(...t.wild,t.cured),u.uCrop.value.set(t.field.grown,t.field.ripe,t.field.stubble),Object.assign(u.season,{phase:J,month:o.index,label:`${o.name} ${o.day}`,name:it(J),tempC:t.tempC,height:a.height,rain:a.rain,snowDepth:t.snowDepth,ice:t.iceDepth,snowy:t.snow,warm:Q.keep}),ct={snow:t.snow,snowBase:t.snowBase,snowSlope:t.snowSlope,hills:t.hills,height:a.height},u.season.lon=a.lon,u.season.thaw=t.wet,T[5].g=t.autumn,T[5].b=t.litter,T[6].setRGB(0,t.snowLine,t.ice),zt(),La(),T[7].setRGB(1-Sa(13,18,t.tempC),t.iceDepth,t.dormant),t}const Ja=()=>J,Ya=()=>lt??=Ma(Q);function La(){const e=Math.max(u.weather.film,u.weather.damp*Math.max(0,1-2*u.uSnow.value));T[5].r=u.uWet.value=u.season.thaw+(1-u.season.thaw)*e,u.uPools.value=Math.min(e>0||u.season.thaw>0?1:0,Math.max(u.weather.pools,.5*Math.min(e,u.weather.damp),.4*u.season.thaw))}const Xa=e=>Ge(Q.at((e%1+1)%1)),Za=e=>{const t=rt(e);return{name:it(e),month:t.name,day:t.day}},Ta={pond:1.15,lake:1,river:.34,stream:.55,canal:.8,bay:.5,ocean:0,pool:1.1,basin:1.15},Qa=[.8,1.15,1,.34,.55,.8,.5,0,1.1,1.15];function eo(e,t=20,o=2,a=u.season){const f=Ta[e]??.8;return Math.max(0,(a.ice??0)*f*(1+.12*Math.exp(-Math.max(0,t)/9))-.05*(1-Math.exp(-Math.max(0,t)/30))*Math.min(1.4,o/3)*(f<1?1.6:1))}export{Fa as A,Ha as B,Ze as C,Ua as D,ta as E,oe as F,Z as G,$e as H,Wa as I,Ke as L,Ca as M,qa as P,Te as R,za as S,Zt as U,Ia as W,Ya as a,Za as b,T as c,ka as d,Aa as e,Ja as f,Xa as g,Ka as h,eo as i,Qa as j,Pa as k,Va as l,Da as m,Oa as n,Je as o,Ga as p,$a as q,Ba as r,ca as s,ra as t,La as u,ia as v,ea as w,Qt as x,$ as y,ja as z};
