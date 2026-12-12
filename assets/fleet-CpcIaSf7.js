import{S as rt,P as If,W as Pf}from"./three.module-BrC14cga.js";import{b7 as zf,aH as ba,aL as as,r as $e,i as e1,b8 as or,b9 as Lf,b as Pt,b3 as Es,b6 as ss,ba as Ff,bb as Nf,h as Nt,V as fe,aT as yt,b4 as Ss,bc as Of,Z as Io,D as Hf,aX as at,bd as Uf,a as oo,A as rn,be as Gf,bf as Wf,bg as Qf,bh as Bc,M as je,y as Uo,z as ht,aM as rs,o as Ts,R as gr,bi as At,Y as t1,g as Re,bj as Vf,m as Oe,Q as ks,E as Mi,B as vr,C as Ht,aV as ns,bk as Ic,bl as Pc,a_ as nr,b5 as nn,bm as zc,bn as jf,bo as qf,c as lt,F as Je,aR as o1,k as Yt,I as wn,ad as Rs,bp as B0,bq as Yf,br as ir,aG as Fa,S as Lo,bs as _n,bt as Kf,bu as Xf,bv as Dr,aY as Qe,bw as Zf,a5 as hi,s as Gt,_ as mr,aa as ln,bx as Er,by as yn,aj as An,bz as a1,bA as Jf,w as Lc,aF as va,aD as br,bB as _f,bC as ui,bD as s1,bE as $f,bF as e5,bG as t5,G as Na,J as o5,K as a5,X as s5,b0 as Si,aZ as Fc,bH as r5,aW as sa,ah as n5,bI as P1,bJ as I0,bK as Bs,bL as r1,a4 as Oa,ac as i5,aS as Ci,bM as z1,aU as P0}from"./three.core-Brm4BWDD.js";import{k as l5,l as ga,R as Hi,e as Ye,m as Nc,L as c5,c as Ui,d as f5,n as d5,F as h5,o as u5,q as p5}from"./water-query-CjreuDnn.js";import{m as n1}from"./BufferGeometryUtils-DIVPG0U9.js";import{S as Ne}from"./packets-Bw0wcdxO.js";import{L as L1,r as Zt,O as g5,z as Dt,A as Aa,D as i1,E as Ue,G as mt,H as es,I as cn,J as Oc,K as Is,M as fn,N as ko,P as v5,Q as dn,R as Ya,U as Kt,V as m5,F as xa,W as z0,X as b5,C as x5,h as w5}from"./settings-Bl4RQi9W.js";import{e as y5}from"./earcut-B3NWpltw.js";import"./mvt-tags-CRcQTc6o.js";import{K as Hc}from"./index-xEHdscPY.js";import{r as A5,a as M5,e as S5,i as C5,b as Gi,T as Zs,s as D5,c as F1}from"./world-Dnd5Fena.js";import{c as L0,e as Ka,h as hs,d as Wi,s as E5}from"./math-BQTE1j3f.js";class T5 extends zf{constructor(t){super(t),this.type=ba}parse(t){const n=function(A,B){switch(A){case 1:throw new Error("THREE.HDRLoader: Read Error: "+(B||""));case 2:throw new Error("THREE.HDRLoader: Write Error: "+(B||""));case 3:throw new Error("THREE.HDRLoader: Bad File Format: "+(B||""));default:case 4:throw new Error("THREE.HDRLoader: Memory Error: "+(B||""))}},h=function(A,B,E){B=B||1024;let N=A.pos,z=-1,R=0,I="",D=String.fromCharCode.apply(null,new Uint16Array(A.subarray(N,N+128)));for(;0>(z=D.indexOf(`
`))&&R<B&&N<A.byteLength;)I+=D,R+=D.length,N+=128,D=String.fromCharCode.apply(null,new Uint16Array(A.subarray(N,N+128)));return-1<z?(A.pos+=R+z+1,I+D.slice(0,z)):!1},d=function(A){const B=/^#\?(\S+)/,E=/^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/,L=/^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/,N=/^\s*FORMAT=(\S+)\s*$/,z=/^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/,R={valid:0,string:"",comments:"",programtype:"RGBE",format:"",gamma:1,exposure:1,width:0,height:0};let I,D;for((A.pos>=A.byteLength||!(I=h(A)))&&n(1,"no header found"),(D=I.match(B))||n(3,"bad initial token"),R.valid|=1,R.programtype=D[1],R.string+=I+`
`;I=h(A),I!==!1;){if(R.string+=I+`
`,I.charAt(0)==="#"){R.comments+=I+`
`;continue}if((D=I.match(E))&&(R.gamma=parseFloat(D[1])),(D=I.match(L))&&(R.exposure=parseFloat(D[1])),(D=I.match(N))&&(R.valid|=2,R.format=D[1]),(D=I.match(z))&&(R.valid|=4,R.height=parseInt(D[1],10),R.width=parseInt(D[2],10)),R.valid&2&&R.valid&4)break}return R.valid&2||n(3,"missing format specifier"),R.valid&4||n(3,"missing image size specifier"),R},u=function(A,B,E){const L=B;if(L<8||L>32767||A[0]!==2||A[1]!==2||A[2]&128)return new Uint8Array(A);L!==(A[2]<<8|A[3])&&n(3,"wrong scanline width");const N=new Uint8Array(4*B*E);N.length||n(4,"unable to allocate buffer space");let z=0,R=0;const I=4*L,D=new Uint8Array(4),T=new Uint8Array(I);let W=E;for(;W>0&&R<A.byteLength;){R+4>A.byteLength&&n(1),D[0]=A[R++],D[1]=A[R++],D[2]=A[R++],D[3]=A[R++],(D[0]!=2||D[1]!=2||(D[2]<<8|D[3])!=L)&&n(3,"bad rgbe scanline format");let O=0,U;for(;O<I&&R<A.byteLength;){U=A[R++];const q=U>128;if(q&&(U-=128),(U===0||O+U>I)&&n(3,"bad scanline data"),q){const te=A[R++];for(let ge=0;ge<U;ge++)T[O++]=te}else T.set(A.subarray(R,R+U),O),O+=U,R+=U}const J=L;for(let q=0;q<J;q++){let te=0;N[z]=T[q+te],te+=L,N[z+1]=T[q+te],te+=L,N[z+2]=T[q+te],te+=L,N[z+3]=T[q+te],z+=4}W--}return N},p=function(A,B,E,L){const N=A[B+3],z=Math.pow(2,N-128)/255;E[L+0]=A[B+0]*z,E[L+1]=A[B+1]*z,E[L+2]=A[B+2]*z,E[L+3]=1},g=function(A,B,E,L){const N=A[B+3],z=Math.pow(2,N-128)/255;E[L+0]=or.toHalfFloat(Math.min(A[B+0]*z,65504)),E[L+1]=or.toHalfFloat(Math.min(A[B+1]*z,65504)),E[L+2]=or.toHalfFloat(Math.min(A[B+2]*z,65504)),E[L+3]=or.toHalfFloat(1)},v=new Uint8Array(t);v.pos=0;const m=d(v),b=m.width,y=m.height,w=u(v.subarray(v.pos),b,y);let C,M,S;switch(this.type){case as:S=w.length/4;const A=new Float32Array(S*4);for(let E=0;E<S;E++)p(w,E*4,A,E*4);C=A,M=as;break;case ba:S=w.length/4;const B=new Uint16Array(S*4);for(let E=0;E<S;E++)g(w,E*4,B,E*4);C=B,M=ba;break;default:throw new Error("THREE.HDRLoader: Unsupported type: "+this.type)}return{width:b,height:y,data:C,header:m.string,gamma:m.gamma,exposure:m.exposure,type:M,colorSpace:e1,minFilter:$e,magFilter:$e,generateMipmaps:!1,flipY:!0}}setDataType(t){return this.type=t,this}}const N1={road:1,lot:2,walk:3,roof:4,thing:5,land:6,wall:7,car:8,bank:9,paint:10,deck:11,marks:12};function Ho(e,t){return e.defines={...e.defines,SEASON:N1[t]??N1.thing},e.needsUpdate=!0,Nc(e)}const F0=`
float snHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float snNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(snHash(i),snHash(i+vec2(1,0)),f.x),mix(snHash(i+vec2(0,1)),snHash(i+vec2(1,1)),f.x),f.y);}
// How readily a spot holds snow, 0..1; px: metres to a pixel.
float snowField(vec2 w,float px){
  float broad=px<9.?mix(snNoise(w*.085+13.),.5,smoothstep(2.5,9.,px)):.5;
  if (px>1.6) return .5+(broad-.5)*.55;
  float mid=mix(snNoise(w*.41+3.),.5,smoothstep(.5,1.6,px)),fine=px<.22?mix(snNoise(w*2.3),.5,smoothstep(.07,.22,px)):.5;
  return broad*.5+mid*.32+fine*.18;
}
// lie: how much snow lies at this height; up: the world normal's y; steep: the slope that sheds it.
float snowCover(float lie,float field,float up,float steep){
  if (lie<=0.) return 0.;
  float k=smoothstep(.3,.58,lie*1.36-.2+(field-.5)*(1.05-.35*lie));
  return k*smoothstep(steep-.14,steep+.16,up+(field-.5)*.22);
}
vec3 snowTone(vec2 w,float dirt){
  return mix(vec3(.79,.825,.87),vec3(.235,.22,.2),dirt);
}
`,k5={uSnow:Ye.uSnow,uAutumn:Ye.uAutumn,uLeaf:Ye.uLeaf,uIce:Ye.uIce,uBloom:Ye.uBloom,uWet:Ye.uWet,uLitter:Ye.uLitter,uDormant:Ye.uDormant},R5=`uniform float uSnow,uAutumn,uLeaf,uIce,uBloom,uWet,uLitter,uDormant;
${F0}`,B5=`
float seasonEdge=99.; // metres in from the edge of the paving, where a material knows it
#if NUM_RECT_AREA_LIGHTS > 6 && defined( SEASON_LEAN )
${F0}
// Summer (season-variants.js): what each function gives while nothing lies; the season block (SEASON_APPLY) is not compiled.
float snowShelter(vec3 p){return 0.;}
float snowOpen(vec3 p){return 0.;}
float snowLie(vec3 p){return 0.;}
vec3 seasonWet(){return rectAreaLights[5].color;}
float seasonDormant(){return rectAreaLights[7].color.z;}
void snowLay(inout vec3 albedo,inout float rough,float cover,vec3 p,float dirt){}
void leafLay(inout vec3 albedo,vec2 w,float px,float share){}
#elif NUM_RECT_AREA_LIGHTS > 6
${F0}
#define SEASON_LIVE
// 0 under open sky, 1 under a roof: canopies, porches, decks, bridges (season-shelter.js draws them into the light field's map).
float snowShelter(vec3 p){
  if (rectAreaLights[3].color.y<.5) return 0.;
  vec2 at=p.xz-rectAreaLights[2].color.xy-${l5.toFixed(1)};
  if (min(at.x,at.y)<1. || max(at.x,at.y)>${(ga-1).toFixed(1)}) return 0.;
  vec4 s=textureLod(ltc_1,vec2(at.x*${(1/(Hi-ga)).toFixed(9)},(${(Hi-ga).toFixed(1)}+at.y)*${(1/Hi).toFixed(9)}),0.);
  if (s.r<.05) return 0.;
  float under=s.g/s.r-512.+rectAreaLights[2].color.z;
  return smoothstep(.15,.75,s.r)*(1.-smoothstep(under-.75,under-.3,p.y))*(1.-smoothstep(${(ga*.38).toFixed(1)},${(ga*.48).toFixed(1)},max(abs(at.x-${(ga/2).toFixed(1)}),abs(at.y-${(ga/2).toFixed(1)}))));
}
// How much lies at this height under open sky.
float snowOpen(vec3 p){
  if (rectAreaLights[6].color.x<.5) return 0.;
  vec3 a=rectAreaLights[4].color;
  float odds=max(a.x+a.y*(p.y-a.z),(p.y-rectAreaLights[6].color.y)/130.);
  return smoothstep(.04,.93,1./(1.+exp(-odds)));
}
float snowLie(vec3 p){
  float lie=snowOpen(p);
  return lie>0.?lie*(1.-snowShelter(p)):0.;
}
vec3 seasonWet(){return rectAreaLights[5].color;}
// How brown the lawns are, 0..1: not the trees' autumn (a mild wet winter keeps turf green, the South's grass browns at frost).
float seasonDormant(){return rectAreaLights[7].color.z;}
// Snow laid over what is there. near: no farther than sparkle can be seen.
void snowLay(inout vec3 albedo,inout float rough,float cover,vec3 p,float dirt){
  if (cover<=0.) return;
  vec3 tone=snowTone(p.xz,dirt);
  float d=distance(p,cameraPosition);
  if (d<22. && dirt<.4) {
    // Crystals that face the eye just so; which ones changes as the eye moves.
    vec3 q=p*46.,eye=normalize(cameraPosition-p);
    float g=snHash(floor(q.xz)+floor(q.y)*17.),turn=fract(g*7.13+dot(eye,vec3(3.1,5.7,4.3))*1.7);
    tone*=1.+(1.-dirt*2.5)*step(.965,g)*smoothstep(.35,.0,abs(turn-.5))*1.1*(1.-smoothstep(9.,22.,d));
  }
  albedo=mix(albedo,tone,cover);
  rough=mix(rough,.82,cover);
}
// Leaves lying loose: rare specks of three colours near, their mean far off.
void leafLay(inout vec3 albedo,vec2 w,float px,float share){
  if (share<=.002) return;
  // Under lying snow they are not seen.
  share*=1.-smoothstep(.05,.35,snowOpen(vec3(w.x,cameraPosition.y,w.y)));
  if (share<=.002) return;
  vec3 mean=vec3(.21,.105,.032);
  float far=smoothstep(.03,.12,px);
  if (far<1.) {
    vec2 q=w*9.+vec2(snNoise(w*3.1),snNoise(w*3.1+9.))*2.2,id=floor(q);
    vec2 f=fract(q)-.5;
    float h=snHash(id),on=step(1.-share,h)*smoothstep(.46,.34,length(f*vec2(1.,1.5)));
    vec3 leaf=h*31.-floor(h*31.)<.4?vec3(.27,.115,.028):fract(h*31.)<.75?vec3(.3,.19,.045):vec3(.13,.07,.03);
    albedo=mix(albedo,leaf,on*(1.-far));
  }
  albedo=mix(albedo,mean,share*.55*far);
}
#endif
`,O1=e=>`
#if defined( SEASON ) && defined( SEASON_LIVE )
// No snow anywhere in sight, nothing wet or lying: the same for every pixel, so all of it is passed by at once (most of the year).
#if SEASON < 4 || SEASON == 9
if (rectAreaLights[6].color.x>=.5 || rectAreaLights[5].color.x>.004 || rectAreaLights[5].color.z>.004)
#else
if (rectAreaLights[6].color.x>=.5)
#endif
{
  vec3 sAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition,sN=(vec4(nonPerturbedNormal,0.)*viewMatrix).xyz;
  // Every screen derivative here, before any branch: inside one, a block of pixels that its edge cuts has none to give (black dots along the edge).
  vec3 sDx=dFdx(-vViewPosition),sDy=dFdy(-vViewPosition);
  float sPx=max(length((vec4(sDx,0.)*viewMatrix).xz),length((vec4(sDy,0.)*viewMatrix).xz))*.7+1e-4;
  float sLie=snowLie(sAt);
  vec3 sWet=seasonWet();
  #if SEASON < 4 || SEASON == 9
  if (sLie>0. || sWet.x>.004 || sWet.z>.004)
  #else
  if (sLie>0.)
  #endif
  {
    float sField=snowField(sAt.xz,sPx),sCover=0.,sDirt=0.,sRough=${e?"roughnessFactor":"1."};
    #if SEASON == 1 || SEASON == 2
      // Plowed: bare wheel ways with a film of salt, what the blade left along the edge, and thin packed snow on some stretches.
      float sEdge=seasonEdge+(sField-.5)*(SEASON == 2?1.5:.9)+(snNoise(sAt.xz*.13+2.)-.5)*.6;
      float sHeld=snowCover(sLie,sField,sN.y,.4),sSide=smoothstep(SEASON == 2?1.6:.95,SEASON == 2?.4:.15,sEdge)*smoothstep(.12,.5,sLie);
      float sPacked=smoothstep(.5,.78,snNoise(sAt.xz*.019+5.)*.75+sField*.25)*(SEASON == 2?.55:.38);
      float sNew=sHeld*(1.-smoothstep(.15,.6,sLie))*.5;
      sCover=max(max(sSide,sNew),sPacked*sHeld*smoothstep(.32,.62,sField+.06));
      sDirt=mix(.25,.55,smoothstep(.2,.9,sSide))*(.7+.6*sField);
      diffuseColor.rgb*=mix(1.,.7,sWet.x*(.55+.45*sField));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.215,.205),.26*sLie*(1.-sWet.x*.75)*(.6+.8*sField));
      if (sWet.z>.004 && sLie<.35) leafLay(diffuseColor.rgb,sAt.xz,sPx,sWet.z*(.015+.5*smoothstep(1.5,.0,seasonEdge)*smoothstep(.3,.65,snNoise(sAt.xz*.06+31.)))*(1.-sCover));
    #elif SEASON == 3
      // Shovelled, by some more than others.
      float sCare=smoothstep(.4,.6,snNoise(sAt.xz*.043+71.));
      float sHeld=snowCover(sLie,sField,sN.y,.4);
      sCover=sHeld*mix(smoothstep(.5,.72,sField)*.75,.94,sCare*smoothstep(.1,.5,sLie));
      sDirt=.1+.16*sField;
      diffuseColor.rgb*=mix(1.,.72,sWet.x*(1.-sCover));
      if (sWet.z>.004 && sLie<.35) leafLay(diffuseColor.rgb,sAt.xz,sPx,sWet.z*.16*smoothstep(.35,.7,snNoise(sAt.xz*.06+31.))*(1.-sCover));
    #elif SEASON == 9
      // Curb and gutter: the bank the plow leaves.
      sCover=snowCover(sLie,.5+(sField-.5)*.7,sN.y,-.2)*smoothstep(.16,.42,sField+sLie*.3);
      sDirt=(.12+.5*smoothstep(.35,.75,snNoise(sAt.xz*1.3+7.)))*(.7+.6*sField);
      diffuseColor.rgb*=mix(1.,.7,sWet.x);
      if (sWet.z>.004 && sLie<.35) leafLay(diffuseColor.rgb,sAt.xz,sPx,sWet.z*.42*smoothstep(.3,.65,snNoise(sAt.xz*.06+31.))*(1.-sCover)*smoothstep(.6,.9,sN.y));
    #elif SEASON == 4
      sCover=snowCover(sLie,.5+(sField-.5)*.75+.07,sN.y,.46);
    #elif SEASON == 6
      sCover=snowCover(sLie,sField,sN.y,.4);
    #elif SEASON == 11
      // Decks, docks, platforms: trodden.
      sCover=snowCover(sLie,sField-.04,sN.y,.5);sDirt=.04;
    #elif SEASON == 7
      sCover=snowCover(sLie,.5,sN.y,.8);
    #elif SEASON == 8
      sCover=seasonCar<.1?0.:snowCover(clamp(sLie*(.5+.7*seasonCar),0.,1.),.5+(sField-.5)*.5,sN.y,.42);
    #elif SEASON == 12
      diffuseColor.a*=1.-snowCover(sLie,sField,1.,.4);
    #elif SEASON == 10
      // Paint goes under with the road it is on.
      diffuseColor.a*=1.-.8*max(snowCover(sLie,sField,1.,.4)*(1.-smoothstep(.15,.6,sLie))*.5,smoothstep(.5,.78,snNoise(sAt.xz*.019+5.)*.75+sField*.25)*.38*snowCover(sLie,sField,1.,.4)*smoothstep(.32,.62,sField+.06));
      diffuseColor.a*=1.-.22*sLie;
    #else
      sCover=snowCover(sLie,.5+(sField-.5)*.5,sN.y,.62);
    #endif
    #if SEASON != 10 && SEASON != 12
    // The lumps' slope: taken where the lie begins it may be nothing to go by, so anything wild is let go.
    float sH=sField*.05*(1.-smoothstep(.03,.12,sPx)),sHx=dFdx(sH),sHy=dFdy(sH);
    sHx=abs(sHx)<.02?sHx:0.;sHy=abs(sHy)<.02?sHy:0.;
    if (sCover>0.) {
      snowLay(diffuseColor.rgb,sRough,sCover,sAt,clamp(sDirt,0.,1.));
      // Snow fills the grain under it and has a soft surface of its own.
      // Its soft lumps, bumped from the same field by screen derivatives: no more noise to look up.
      vec3 sN0=nonPerturbedNormal;
      if (sPx<.12) {
        vec3 r1=cross(sDy,sN0),r2=cross(sN0,sDx);
        float det=dot(sDx,r1);
        sN0=normalize(abs(det)*sN0-sign(det)*(sHx*r1+sHy*r2));
      }
      normal=normalize(mix(normal,sN0,sCover));
      ${e?"roughnessFactor=sRough;metalnessFactor*=1.-sCover;":""}
    }
    #endif
  }
}
#elif defined( SEASON ) && defined( SEASON_LEAN ) && NUM_RECT_AREA_LIGHTS > 6 && SEASON != 10 && SEASON != 12
// Summer: never taken (lean is only drawn with no snow in sight), but while a branch may change the normal the compiler treats it as
// the full build does, to the last bit (without it one pixel in a million differed by one step).
if (rectAreaLights[6].color.x>=.5) normal=normalize(mix(normal,nonPerturbedNormal,.5));
#endif
`,I5=`
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  {
    DirectionalLight directionalLight = directionalLights[ 0 ];
    getDirectionalLightInfo( directionalLight, directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
      if ( receiveShadow ) directLight.color *= cascadedShadow();
    #endif
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }
#endif
`,P5=`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
  // Fixed 3x3 tent over hardware-filtered taps: no per-pixel noise, so nothing crawls. The maps have no mip levels: taps at level 0 read
  // the same, and with no screen derivative in them the branches below are real (only the maps a pixel needs are read).
  float steadyShadow( sampler2DShadow map, vec2 size, float bias, vec4 coord ) {
    vec3 p = coord.xyz / coord.w;
    p.z += bias;
    if ( p.z > 1.0 ) return 1.0;
    vec2 t = 1.0 / size;
    float s = 0.0;
    s += textureLod( map, vec3( p.xy + t * vec2( -.95, -.95 ), p.z ), 0.0 ) + textureLod( map, vec3( p.xy + t * vec2( .95, -.95 ), p.z ), 0.0 );
    s += textureLod( map, vec3( p.xy + t * vec2( -.95, .95 ), p.z ), 0.0 ) + textureLod( map, vec3( p.xy + t * vec2( .95, .95 ), p.z ), 0.0 );
    s += 2.0 * textureLod( map, p, 0.0 );
    return s / 6.0;
  }
  float cascadeInset( vec4 c ) {
    vec2 q = abs( c.xy / c.w * 2.0 - 1.0 );
    return max( q.x, q.y );
  }
  float cascadedShadow() {
    float a = cascadeInset( vDirectionalShadowCoord[ 0 ] );
    float b = cascadeInset( vDirectionalShadowCoord[ 1 ] );
    float c = cascadeInset( vDirectionalShadowCoord[ 2 ] );
    float near = smoothstep( .80, .97, a ), mid = smoothstep( .82, .97, b ), far = smoothstep( .72, .97, c );
    // Past a map's depth (away from the sun: sun.js keeps it one box deep) the next map answers.
    near = max( near, smoothstep( .955, .995, vDirectionalShadowCoord[ 0 ].z / vDirectionalShadowCoord[ 0 ].w ) );
    mid = max( mid, smoothstep( .955, .995, vDirectionalShadowCoord[ 1 ].z / vDirectionalShadowCoord[ 1 ].w ) );
    float s0 = 1.0, s1 = 1.0, s2 = 1.0;
    if ( near < 1.0 ) s0 = steadyShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, vDirectionalShadowCoord[ 0 ] );
    if ( near > 0.0 && mid < 1.0 ) s1 = steadyShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, vDirectionalShadowCoord[ 1 ] );
    if ( near > 0.0 && mid > 0.0 && far < 1.0 ) s2 = steadyShadow( directionalShadowMap[ 2 ], directionalLightShadows[ 2 ].shadowMapSize, directionalLightShadows[ 2 ].shadowBias, vDirectionalShadowCoord[ 2 ] );
    return mix( s0, mix( s1, mix( s2, 1.0, far ), mid ), near );
  }
#endif
`,z5=`
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec3 vHazeKeep;
  varying vec3 vHazeAdd;
  #if NUM_DIR_LIGHTS > 0 && NUM_RECT_AREA_LIGHTS > 3
    uniform vec3 ambientLightColor;
    struct RectAreaLight { vec3 color; vec3 position; vec3 halfWidth; vec3 halfHeight; };
    uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
  #endif
#endif
`,L5=`
#ifdef USE_FOG
{
  #if NUM_DIR_LIGHTS > 0 && NUM_RECT_AREA_LIGHTS > 3
    vec3 toward = ambientLightColor, highAway = rectAreaLights[ 0 ].color, highToward = rectAreaLights[ 1 ].color;
    vec2 sun = vec2( cos( rectAreaLights[ 3 ].color.z ), sin( rectAreaLights[ 3 ].color.z ) );
  #else
    vec3 toward = fogColor, highAway = fogColor, highToward = fogColor;
    vec2 sun = vec2( 1.0, 0.0 );
  #endif
  float d = length( mvPosition.xyz );
  vec3 dir = ( vec4( mvPosition.xyz / max( d, 1e-4 ), 0.0 ) * viewMatrix ).xyz;
  float climb = dir.y * d;
  float thick = fogDensity * d * ( abs( climb ) < 1.0 ? 1.0 : ( 1.0 - exp( -climb / 620.0 ) ) * 620.0 / climb );
  vec3 through = exp( -max( 0.0, thick ) * vec3( .76, .98, 1.32 ) ) * ( 1.0 - smoothstep( 9500.0, 13400.0, d ) );
  float facing = .5 + .5 * dot( normalize( dir.xz + 1e-5 ), normalize( sun + 1e-5 ) );
  facing *= facing;
  vHazeKeep = through;
  vHazeAdd = mix( mix( fogColor, toward, facing ), mix( highAway, highToward, facing ), smoothstep( .0, .17, dir.y ) ) * ( 1.0 - through );
}
#endif
`,F5=`
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying vec3 vHazeKeep;
  varying vec3 vHazeAdd;
  vec3 hazeOver( vec3 colour, vec3 toward, vec3 highAway, vec3 highToward, vec2 sun ) { return colour * vHazeKeep + vHazeAdd; }
#endif
`;function N5(){if(rt.userInstalled)return;rt.userInstalled=!0;const e=rt.lights_fragment_begin,t=e.indexOf("#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )"),o=e.indexOf("#pragma unroll_loop_end",t),a=e.indexOf("#endif",o)+6;rt.lights_fragment_begin=e.slice(0,t)+I5+e.slice(a),rt.shadowmap_pars_fragment+=P5,rt.lights_fragment_begin=rt.lights_fragment_begin.replace("vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );","vec3 irradiance = vec3( 0.0 );"),rt.lights_pars_begin+=`
#define HAS_SUN
${c5}${B5}`,rt.lights_physical_fragment=O1(!0)+rt.lights_physical_fragment,rt.lights_lambert_fragment=O1(!1)+rt.lights_lambert_fragment;const s=rt.lights_fragment_begin.indexOf("#if ( NUM_RECT_AREA_LIGHTS > 0 )"),r=rt.lights_fragment_begin.indexOf("#if defined( RE_IndirectDiffuse )");rt.lights_fragment_begin=rt.lights_fragment_begin.slice(0,s)+`
#if NUM_RECT_AREA_LIGHTS > 3 && defined( RE_Direct )
  if ( rectAreaLights[ 3 ].color.x > 0.0 ) reflectedLight.directDiffuse += lampLight( geometryPosition, geometryNormal ) * BRDF_Lambert( material.diffuseColor );
#endif
`+rt.lights_fragment_begin.slice(r),rt.lights_fragment_maps=rt.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );",""),rt.tonemapping_pars_fragment=rt.tonemapping_pars_fragment.replace("color = ACESOutputMat * color;","color = ACESOutputMat * color; { float most = max( color.r, max( color.g, color.b ) ), least = min( color.r, min( color.g, color.b ) ); color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.26 - .26 * clamp( ( most - least ) / max( most, 1e-3 ), 0.0, 1.0 ) ); color = mix( color, dot( color, vec3( .2126, .7152, .0722 ) ) * vec3( .76, .95, 1.62 ), .42 * smoothstep( 1.25, 1.7, toneMappingExposure ) * ( 1.0 - smoothstep( .03, .3, most ) ) * ( 1.0 - smoothstep( .15, .6, ( color.r - color.b ) / max( most, 1e-3 ) ) ) ); }"),rt.fog_pars_vertex=`
#ifdef USE_FOG
 varying vec3 vHaze;
#endif
`,rt.fog_vertex=`
#ifdef USE_FOG
 vHaze = mvPosition.xyz;
#endif
`,rt.fog_pars_fragment=`
#ifdef USE_FOG
  varying vec3 vHaze;
  uniform vec3 fogColor;
  uniform float fogDensity;
  // Air takes blue out of what lies behind it and puts the light of the sky in that direction in its place: far hills
  // turn to the sky they stand before, never past it.
  vec3 hazeOver( vec3 colour, vec3 toward, vec3 highAway, vec3 highToward, vec2 sun ) {
    float d = length( vHaze );
    vec3 dir = ( vec4( vHaze / max( d, 1e-4 ), 0.0 ) * viewMatrix ).xyz;
    // Extinction thins with height above the viewer, so flights look out over it.
    float climb = dir.y * d;
    float thick = fogDensity * d * ( abs( climb ) < 1.0 ? 1.0 : ( 1.0 - exp( -climb / 620.0 ) ) * 620.0 / climb );
    // Where the drawn country ends the air closes over it.
    vec3 through = exp( -max( 0.0, thick ) * vec3( .76, .98, 1.32 ) ) * ( 1.0 - smoothstep( 9500.0, 13400.0, d ) );
    float facing = .5 + .5 * dot( normalize( dir.xz + 1e-5 ), normalize( sun + 1e-5 ) );
    facing *= facing;
    vec3 haze = mix( mix( fogColor, toward, facing ), mix( highAway, highToward, facing ), smoothstep( .0, .17, dir.y ) );
    return colour * through + haze * ( 1.0 - through );
  }
#endif
`,rt.fog_fragment="",rt.opaque_fragment+=`
#ifdef USE_FOG
  #if defined( HAS_SUN ) && NUM_DIR_LIGHTS > 0 && NUM_RECT_AREA_LIGHTS > 3
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, ambientLightColor, rectAreaLights[ 0 ].color, rectAreaLights[ 1 ].color, vec2( cos( rectAreaLights[ 3 ].color.z ), sin( rectAreaLights[ 3 ].color.z ) ) );
  #else
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, fogColor, fogColor, fogColor, vec2( 1.0, 0.0 ) );
  #endif
#endif
`}const pi=Io.degToRad,H1=Io.radToDeg,O5=10.2,io=(e,t,o)=>{const a=Math.max(0,Math.min(1,(o-e)/(t-e)));return a*a*(3-2*a)},Ko=(e,t,o)=>e.map((a,s)=>a+(t[s]-a)*o),Qi=[[-90,[.0052,.0082,.0175],[.0165,.0185,.0275],[.0165,.0185,.0275]],[-14,[.006,.0098,.0215],[.0185,.0215,.034],[.034,.03,.037]],[-8,[.011,.019,.046],[.032,.036,.062],[.17,.085,.062]],[-4,[.028,.05,.115],[.085,.082,.115],[.52,.23,.115]],[0,[.08,.138,.285],[.205,.19,.225],[.98,.45,.18]],[4,[.145,.23,.42],[.37,.325,.31],[1.45,.75,.33]],[10,[.2,.32,.6],[.5,.48,.47],[1.3,.92,.6]],[20,[.23,.38,.72],[.6,.62,.64],[1.02,.92,.78]],[90,[.24,.41,.78],[.62,.66,.72],[.95,.92,.86]]],U1=[[-5,[1,.42,.18],0],[0,[1,.46,.2],.36],[3,[1,.56,.29],1.5],[8,[1,.7,.45],2.35],[16,[1,.83,.65],2.95],[30,[1,.93,.82],3.3],[40,[1,.95,.86],3.4],[90,[1,.96,.9],3.5]],G1={colour:[.6,.73,1],strength:.62};function Or(e,t,o){let a=1;for(;a<e.length-1&&e[a][0]<t;)a++;const s=e[a-1],r=e[a],n=Math.max(0,Math.min(1,(t-s[0])/(r[0]-s[0])));return Array.isArray(s[o])?Ko(s[o],r[o],n):s[o]+(r[o]-s[o])*n}const H5=e=>{const t=e*365;return 12.15+.85*io(60,92,t)*(1-io(288,320,t))};function U5(e,t=40,o=f5()){const a=d5(o),s=pi(t),r=pi((e-H5(o))*15),n=Math.sin(s)*Math.sin(a)+Math.cos(s)*Math.cos(a)*Math.cos(r),i=Math.asin(n),l=Math.atan2(Math.sin(r),Math.cos(r)*Math.sin(s)-Math.tan(a)*Math.cos(s))+Math.PI;return{elevation:H1(i),azimuth:H1(l)%360}}const Vi=(e,t)=>{const o=pi(e),a=pi(t);return new fe(Math.cos(o)*Math.sin(a),Math.sin(o),-Math.cos(o)*Math.cos(a))};function G5(e){const{data:t,width:o,height:a}=e.image,s=t instanceof Uint16Array,r=(d,u,p)=>{const g=t[(u*o+d)*4+p];return s?or.fromHalfFloat(g):g};let n=-1,i=0,l=0;for(let d=0;d<a/2;d+=2)for(let u=0;u<o;u+=2){const p=r(u,d,0)+r(u,d,1)+r(u,d,2);p>n&&(n=p,i=u,l=d)}const c=(i+.5)/o*Math.PI*2,f=(d,u,p,g)=>{const v=[];for(let b=Math.floor((.5-g/180)*a);b<(.5-p/180)*a;b++)for(let y=0;y<o;y+=3){let w=Math.abs(y/o*Math.PI*2-d);w=Math.min(w,Math.PI*2-w),w<=u&&v.push([r(y,b,0),r(y,b,1),r(y,b,2)].map(C=>Math.min(4,C)))}v.sort((b,y)=>y[2]/(y[0]+.01)-b[2]/(b[0]+.01));const m=v.slice(Math.floor(v.length*.08),Math.ceil(v.length*.6));return[0,1,2].map(b=>m.reduce((y,w)=>y+w[b],0)/Math.max(1,m.length))},h=c+Math.PI>Math.PI*2?c-Math.PI:c+Math.PI;return{elevation:(.5-(l+.5)/a)*Math.PI,columnAzimuth:c,peak:n,toward:f(c,.8,.4,4),away:f(h,1.4,.4,4),highToward:f(c,.8,7,12),highAway:f(h,1.4,7,12)}}const W5=`
uniform sampler2D map;uniform float turn,day,night,dusk,limit,white;
uniform vec3 sun,moon,zenith,away,toward,lowAway,lowToward,highAway,highToward;
float sHash(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 skyColour(vec3 d){
  float a=atan(d.z,d.x)+turn,up=max(d.y,.004);
  vec2 uv=vec2(fract(a*.15915494+.5),asin(clamp(up,-1.,1.))*.31830989+.5);
  vec3 p=min(texture2D(map,uv).rgb,vec3(limit));
  // The photograph's blue leans to violet and is thinner than a clear sky's.
  p=max(p+vec3(-.1,.035,.08)*max(0.,p.b-p.r),0.);
  float t=clamp(.5+.5*dot(normalize(d.xz+1e-5),normalize(sun.xz+1e-5)),0.,1.);
  // Where the photograph is white rather than blue there is cloud.
  float cloud=(1.-smoothstep(1.02,1.75,p.b/max(p.r,.01)))*smoothstep(.02,.16,d.y),body=clamp(dot(min(p,vec3(1.6)),vec3(.333)),0.,1.6);
  float rise=pow(clamp(1.-up,0.,1.),3.2),near=t*t;
  vec3 air=mix(zenith,mix(away,toward,near*.95),rise);
  float disc=max(0.,dot(d,sun));
  air+=toward*(pow(disc,90.)*.55+pow(disc,9.)*.12)*dusk;
  vec3 lit=mix(away*1.05,toward*1.25,pow(t,1.5))*(.42+.5*body);
  vec3 late=mix(air,lit,cloud*.82*(1.-night*.35));
  vec3 c=mix(late,p,day);
  // The same air the distance is drawn through (chunks.js), so the country ends in the sky it stands before.
  vec3 haze=mix(mix(lowAway,lowToward,t*t),mix(highAway,highToward,t*t),smoothstep(0.,.17,d.y));
  c=mix(haze,c,smoothstep(-.005,.13,d.y));
  return c;
}`;async function Bv(e,t,{url:o,hour:a=O5,lat:s=40}){const r=await new T5().setDataType(ba).loadAsync(o);r.mapping=Lf,r.minFilter=r.magFilter=$e,r.generateMipmaps=!1;const n=G5(r),i=n.columnAzimuth-Math.PI;N5();const l=()=>new fe,c={map:{value:r},turn:{value:0},day:{value:1},night:{value:0},dusk:{value:0},limit:{value:12},white:{value:0},sun:{value:l()},moon:{value:l()},zenith:{value:l()},away:{value:l()},toward:{value:l()},lowAway:{value:l()},lowToward:{value:l()},highAway:{value:l()},highToward:{value:l()}},f="varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0);gl_Position=p.xyww;}",h=B=>new yt({side:Ss,depthWrite:!1,fog:!1,uniforms:c,vertexShader:f,fragmentShader:W5+B}),d=new Pt(new Es(1,48,24),h(`
    varying vec3 vDir;
    void main(){
      vec3 d=normalize(vDir),c=skyColour(d);
      if (night>.02) {
        // Stars sit on a fixed lattice of directions; their size never falls under a pixel, so they hold still.
        vec3 q=d*58.,id=floor(q),f=fract(q)-.5;
        float h=sHash(id),px=max(length(fwidth(q)),1e-4);
        vec3 o=vec3(sHash(id+7.1),sHash(id+13.7),sHash(id+3.3))-.5;
        float r=length(f-o*.6),size=max(.035,px*.75);
        float star=step(.9,h)*smoothstep(size,size*.25,r)*(.25+.75*fract(h*91.7))*min(1.,.035/px*1.6);
        c+=vec3(.85,.92,1.)*star*.5*night*smoothstep(.03,.3,d.y);
        float m=dot(d,moon),edge=max(fwidth(m),1e-6);
        float face=smoothstep(.99992-edge,.99992+edge,m);
        c=mix(c,vec3(.95,.97,1.)*(.75+.25*sHash(floor(d*900.))),face*night);
        c+=vec3(.25,.32,.45)*pow(max(0.,m),900.)*.25*night;
      }
      float glow=dot(d,sun),rim=max(fwidth(glow),1e-6);
      c+=toward*9.*smoothstep(.99988-rim,.99988+rim,glow)*dusk*step(0.,sun.y+.03);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`));d.frustumCulled=!1,d.renderOrder=1e3,t.add(d);const u=new ss,p=new Pt(new Es(1,32,16),h(`
    varying vec3 vDir;
    void main(){
      vec3 d=normalize(vDir),c=min(skyColour(vec3(d.x,abs(d.y),d.z)),vec3(6.));
      vec3 ground=mix(away,zenith,.4)*mix(vec3(.34,.35,.29),vec3(.82,.84,.87),white);
      gl_FragColor=vec4(mix(ground,c,smoothstep(-.06,.02,d.y)),1.);
    }`));p.frustumCulled=!1,u.add(p);const g=new If(e),v=new Ff,m=new Nf(16777215,1);v.intensity=1,t.add(v,m);let b=null;const y=[];{const{data:B,width:E,height:L}=r.image,N=(z,R,I)=>Math.min(6,or.fromHalfFloat(B[(R*E+z)*4+I]));for(let z=8;z<L;z+=24)for(let R=8;R<E;R+=24)y.push({e:(.5-(z+.5)/L)*Math.PI,a:((R+.5)/E-.5)*Math.PI*2,p:[N(R,z,0),N(R,z,1),N(R,z,2)]})}const w=new Array(9).fill(0),C=new fe;let M=0;function S(B){const E=v.sh.coefficients;for(const I of E)I.set(0,0,0);let L=0;const N=B.sun.x,z=B.sun.z,R=Math.hypot(N,z)||1;for(const I of y){const D=Math.cos(I.e),T=I.a-B.turn;C.set(D*Math.cos(T),Math.sin(I.e),D*Math.sin(T));let W;if(I.e<0)W=[.255,.255,.21].map((O,U)=>(O+([.7,.725,.76][U]-O)*M)*(B.day+(1-B.day)*(B.away[U]*.5+B.zenith[U])*.9));else{const O=Math.max(0,Math.min(1,.5+.5*(Math.cos(T)*N+Math.sin(T)*z)/R)),U=Math.pow(Math.max(0,1-C.y),3.2),J=(1-io(1.02,1.75,I.p[2]/Math.max(I.p[0],.01)))*io(.02,.16,C.y),q=Math.min(1.6,(I.p[0]+I.p[1]+I.p[2])/3),te=Ko(B.zenith,Ko(B.away,B.toward,O*O*.95),U),ge=Ko(B.away.map(ne=>ne*1.05),B.toward.map(ne=>ne*1.25),Math.pow(O,1.5)).map(ne=>ne*(.42+.5*q));W=Ko(Ko(te,ge,J*.82),I.p,B.day)}Of.getBasisAt(C,w);for(let O=0;O<9;O++)E[O].x+=w[O]*W[0]*D,E[O].y+=w[O]*W[1]*D,E[O].z+=w[O]*W[2]*D;L+=D}for(const I of E)I.multiplyScalar(4*Math.PI/L)}const A={dome:d,info:n,texture:r,probe:v,sun:new fe,light:{direction:new fe,colour:new Nt,intensity:0},environment:null,hour:a,night:0,exposure:1,ambient:1,setHour(B,E=s){A.hour=(B%24+24)%24,s=E;const L=U5(A.hour,s),N=L.elevation,z=io(9,26,N),R=1-io(-12,-3,N),I=io(-9,-1,N)*(1-io(14,30,N)),D=Vi(N,L.azimuth),T=Vi(38,(L.azimuth+165)%360),W={sun:D,day:z,zenith:Or(Qi,N,1),away:Or(Qi,N,2),toward:Or(Qi,N,3),turn:i-Math.atan2(D.z,D.x)};c.turn.value=W.turn,c.day.value=z,c.night.value=R,c.dusk.value=I,c.sun.value.copy(D),c.moon.value.copy(T),c.zenith.value.set(...W.zenith),c.away.value.set(...W.away),c.toward.value.set(...W.toward),A.sun.copy(D);const O=ne=>Ko(W.zenith,ne,.55),U=[Ko(W.away,n.away,z),Ko(W.toward,n.toward,z)],J=[Ko(O(W.away),n.highAway,z),Ko(O(W.toward),n.highToward,z)];c.lowAway.value.set(...U[0]),c.lowToward.value.set(...U[1]),c.highAway.value.set(...J[0]),c.highToward.value.set(...J[1]),t.fog?.color.setRGB(...U[0]),m.color.setRGB(...U[1]),Ui[3].b=Math.atan2(D.z,D.x),Ui[0].setRGB(...J[0]),Ui[1].setRGB(...J[1]);const q=Or(U1,N,2),te=N>-3.5;A.light.direction.copy(te?Vi(Math.max(N,5),L.azimuth):T),te?A.light.colour.setRGB(...Or(U1,N,1)):A.light.colour.setRGB(...G1.colour),A.light.intensity=te?q:G1.strength*io(-3.5,-9,N),A.night=R,A.exposure=1+.2*(1-io(4,18,N))+.7*(1-io(-9,5,N)),A.ambient=1+.95*(1-io(0,22,N))+2.9*R,M=c.white.value=Ye.uSnow.value*(.75+.25*Ye.uSnow.value),A.exposure*=1-.13*M*io(0,20,N)-.28*M*R,A.ambient*=1-.3*M*R,Ye.uNight.value=1-io(-5,4,N),Ye.uSun.value.copy(A.light.direction),Ye.uSunColor.value.copy(A.light.colour),S(W),c.limit.value=6;const ge=b;b=g.fromScene(u,0,.1,10),c.limit.value=12,t.environment=A.environment=b.texture,ge?.dispose()}};return A.setHour(a,s),A}const to={list:[],right:null,top:null,toward:null,version:0};function Q5(e,t,o,a=null){Object.assign(to,{list:e,right:t,top:o,toward:a}),to.version++}const N0=()=>to.version;function V5(){to.version++}const j5=()=>to.toward;function Js(e,t,o,a){const{list:s,right:r,top:n,toward:i}=to;if(!r)return 0;const l=e*r.x+t*r.y+o*r.z,c=e*n.x+t*n.y+o*n.z,f=i?e*i.x+t*i.y+o*i.z:NaN;for(let h=0;h<s.length;h++){const d=s[h],u=d.half+a;if(!(Math.abs(l-d.x)>u||Math.abs(c-d.y)>u||f+a<d.w-d.behind))return h}return s.length}function q5(){const e=to.list.at(-1);return e?[e.x,e.y]:[NaN,NaN]}function _r(e=[]){const t=to.list;for(let o=0;o<t.length;o++)e[o*2]=t[o].x,e[o*2+1]=t[o].y;return e[6]=to.version,e}function Uc(e,t,o=null){let a=0;e.onBeforeShadow=(s,r,n,i)=>{a=e.count;let l=0;for(;l<to.list.length&&to.list[l].light.shadow.camera!==i;)l++;l===to.list.length&&(l=-1);const c=l<0?null:t();!c?.counts||c.at[6]!==to.version||!(Math.hypot(to.list[l].x-c.at[l*2],to.list[l].y-c.at[l*2+1])<c.room)||(e.count=o?o(l)?a:0:Math.min(a,c.counts[l]))},e.onAfterShadow=()=>{e.count=a}}const Y5=6,K5=.79,X5=.95,lr=(e,t,o,a)=>e.x*t+e.y*o+e.z*a;function Gc(e,t){return e===!0||t===!0?!0:e?.length?t?.length?e.concat(t):e:t?.length?t:!1}function Z5(e,[t,o,a,s],{right:r,top:n,direction:i}){const l=lr(r,t,o,a),c=lr(n,t,o,a),f=lr(i,t,o,a),h=e.half+s+e.texel*3,d=e.w+e.half+450;return Math.abs(l-e.x)<=h&&Math.abs(c-e.y)<=h&&f-s<=d&&f+s>=d-e.far}function W1(e,[t,o,a,s],{right:r,top:n,direction:i},l=0){const c=i.y;if(e.owed||!(c>.05))return!1;const f=lr(r,t,o,a),h=lr(n,t,o,a),d=lr(i,t,o,a),u=K5*e.half-s-3*(l+e.texel);return Math.abs(f-e.x)>u||Math.abs(h-e.y)>u?!1:d-(s+Y5)/c-s*Math.sqrt(1/(c*c)-1)>=e.w+e.half+450-X5*e.far}const Q1={low:[[34,1024],[130,1024],[420,1024]],balanced:[[38,2048],[150,2048],[520,2048]],high:[[42,4096],[170,4096],[640,4096]]},J5=[1,1,3],_5=64;function Iv(e,t,o="balanced",a=[1,.95,.86],s=3.4){const r=Q1[o]??Q1.balanced;t=t.clone();const n=new fe,i=new fe,l=()=>{n.crossVectors(Math.abs(t.y)>.99?new fe(0,0,1):new fe(0,1,0),t).normalize(),i.crossVectors(t,n).normalize()};l();const c=r.map(([p,g],v)=>{const m=new Hf(new Nt(...a),v===0?s:1e-6);m.castShadow=!0,m.shadow.mapSize.set(g,g);const b=m.shadow.camera;return b.left=b.bottom=-p,b.right=b.top=p,b.near=1,b.far=Math.min(p*2+900,p*3+450),m.shadow.bias=-4e-5-12e-5*v,m.shadow.normalBias=p*2/g*1.35,m.shadow.autoUpdate=!1,m.shadow.needsUpdate=!0,e.add(m,m.target),{light:m,half:p,size:g,texel:p*2/g,x:NaN,y:NaN,w:NaN,again:0,behind:b.far-p-450,far:b.far,drawn:-1e9,stale:[],owed:!1}});Q5(c,n,i,t);const f=new fe,h={right:n,top:i,direction:t};let d=0;const u=(p,g,v,m)=>{Object.assign(p,{x:g,y:v,w:m,drawn:d,owed:!1}),p.stale.length=0,p.light.target.position.set(0,0,0).addScaledVector(n,g).addScaledVector(i,v).addScaledVector(t,m),p.light.position.copy(p.light.target.position).addScaledVector(t,p.half+450),p.light.target.updateMatrixWorld(),p.light.updateMatrixWorld(),p.light.shadow.needsUpdate=!0};return{cascades:c,direction:t,set(p,g,v){t.copy(p),l();for(const[m,b]of c.entries())b.light.color.copy(g),m===0&&(b.light.intensity=v),b.x=b.y=b.w=NaN;V5()},update(p,g,...v){d++;const m=v.reduce(Gc,!1),b=m===!0,y=m||null;c.forEach((w,C)=>{f.copy(p).addScaledVector(g,w.half*(C===0?.45:.4));const M=w.texel*(C===0?1:C===1?8:32),S=Math.round(f.dot(n)/M)*M,A=Math.round(f.dot(i)/M)*M,B=Math.round(f.dot(t)/24)*24,E=S!==w.x||A!==w.y||B!==w.w;if(Math.hypot(S-w.x,A-w.y)<M*1.6||(w.again=3),C===0||E||b||w.again){w.again&&w.again--,u(w,S,A,B);return}const L=c.slice(0,C);if(y)for(let N=0;N<y.length;N+=4){const z=y.slice(N,N+4);Z5(w,z,h)&&(L.some(R=>W1(R,z,h,w.texel))?w.stale.push(z):w.owed=!0)}!w.owed&&w.stale.some(N=>!L.some(z=>W1(z,N,h,w.texel)))&&(w.owed=!0),(w.owed&&d-w.drawn>=J5[C]||w.stale.length>_5)&&u(w,S,A,B)})},dispose(){for(const{light:p}of c)e.remove(p,p.target),p.dispose()}}}function $5(e,t,o){if(!o?.mPerDegLat)return[e,t];const a=o.centerLat-t/o.mPerDegLat;return[(o.centerLon+e/o.mPerDegLon)*111320*Math.cos(a*Math.PI/180),-a*110574]}const ed=[["GeoPlatformNAIP","https://imagery.geoplatform.gov/iipp/rest/services/NAIP/NAIP_plus/ImageServer/exportImage"],["USGSNAIPImagery","https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage"],["USGSNAIPPlus","https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage"]].map(([e,t])=>({name:e,url:t}));ed[0].name;new Hc("mosaic pictures",{count:32,of:e=>e.width*e.height*4});const O0=[["#1f4e8c","#4c5157","#c8281e","#1f4e8c","#f0b323","#c8281e"],["#5b4636","#4a4d4c","#2f6b3c","#2f6b3c","#c9b48a","#8a5a33"],["#3d4348","#54585c","#1b87a8","#35a0bd","#8fc442","#e07b24"],["#e8e6e0","#565b61","#6b3fa0","#6b3fa0","#36a6a0","#f2c230"],["#20573a","#4c5157","#d4a11e","#c2532a","#d4a11e","#20573a"],["#9a1f2b","#4a4d52","#23478f","#9a1f2b","#e3ded2","#23478f"],["#29568f","#50555a","#3f9ad0","#29568f","#66b245","#f0b323"],["#b4a58c","#5a5750","#a9552f","#7d8f63","#b4a58c","#5f7a86"],["#22262a","#22262a","#22262a","#22262a","#22262a","#22262a"],["#1d4a36","#1d4a36","#1d4a36","#1d4a36","#1d4a36","#1d4a36"],["#5d4a38","#5d4a38","#5d4a38","#5d4a38","#5d4a38","#5d4a38"],["#8e959a","#9aa0a4","#a7adb0","#b9bec0","#9aa0a4","#8e959a"],["#7a6a55","#50504c","#d8862b","#9c3b28","#d8b26a","#2f6f6a"],["#2b2f34","#54585c","#c9d02f","#d7432f","#35a0bd","#f0862a"],["#efe9dc","#5a5f63","#2f9e96","#e2b23a","#e2b23a","#d8572f"],["#17324f","#4c5157","#e0a526","#1c7a4f","#e0a526","#1c7a4f"],["#31363b","#55595d","#2757a8","#d7342c","#f2c61f","#2757a8"],["#7c8288","#55595d","#e36f1e","#e36f1e","#6bb5d8","#2b3136"],["#e8e6e0","#565b61","#e8e6e0","#e8e6e0","#e8e6e0","#eae8e2"],["#565b61","#565b61","#6b3fa0","#6b3fa0","#565b61","#6b3fa0"]],Wc=e=>[1,3,5].map(t=>{const o=parseInt(e.slice(t,t+2),16)/255;return o<=.04045?o/12.92:((o+.055)/1.055)**2.4}),td={acrylic:0,asphalt:1,concrete:2,pavers:3,brick:4,flagstone:5,soil:6,chips:7,rubber:8,sand:9,turf:10,mown:11,gravel:12,wood:13,tile:14,fairway:15,putting:16,teebox:17},he=(e,t)=>{const o=Wc(e),a=o[0]*.21+o[1]*.72+o[2]*.07,s=.5+.22*Math.min(1,Math.max(0,(.16-a)/.14)),r=t==="acrylic"||t==="rubber"?.16:.06;return{rgb:o.map(n=>(n+(a-n)*r)*s),code:td[t]}};he("#4e7a5c","acrylic"),he("#729a7d","acrylic"),he("#33553f","acrylic"),he("#3d62a0","acrylic"),he("#5f8fb4","acrylic"),he("#94463c","acrylic"),he("#5d5387","acrylic"),he("#3f7f80","acrylic"),he("#80837f","acrylic"),he("#a58e6b","acrylic"),he("#56575a","asphalt"),he("#a9a59b","concrete"),he("#e6e2d8","concrete"),he("#c2b59c","concrete"),he("#9a8570","pavers"),he("#8b5443","brick"),he("#9c9080","flagstone"),he("#9a9080","gravel"),he("#8a6a4a","wood"),he("#5c7263","soil"),he("#a2573a","soil"),he("#c3ad88","soil"),he("#e0d2b6","soil"),he("#a4694a","soil"),he("#8c6b4f","soil"),he("#8a6a48","chips"),he("#b59a76","chips"),he("#c8b48e","sand"),he("#a8998a","gravel"),he("#34363a","rubber"),he("#3c6aa0","rubber"),he("#4c7a50","rubber"),he("#8e4338","rubber"),he("#4f86b0","rubber"),he("#cdb68a","rubber"),he("#a88f6c","rubber"),he("#3f8484","rubber"),he("#3a7a2e","turf"),he("#5c9f37","fairway"),he("#3d6a34","turf"),he("#2f5530","turf"),he("#5b8a3f","turf"),he("#2c8a7e","turf"),he("#a8322a","turf"),he("#d6b22a","turf"),he("#2f5fa8","turf"),he("#e2e2da","turf"),he("#d4702a","turf"),he("#6a4a9a","turf"),he("#1e2022","turf"),he("#97503f","rubber"),he("#3a3b3e","rubber"),he("#40618f","rubber"),he("#8a7158","soil"),he("#d8c9a3","sand"),he("#d3bd92","sand"),he("#93b066","putting"),he("#819a52","fairway"),he("#8a9f59","fairway"),he("#788a4a","mown"),he("#8aa45a","teebox"),he("#8f8c84","asphalt"),he("#7fc4cf","tile"),he("#4d3c2c","soil"),he("#5a3f2c","chips"),he("#b3b1a8","tile");const Lt=Wc,od=e=>111132.92-559.82*Math.cos(2*e)+1.175*Math.cos(4*e),ad=e=>111412.84*Math.cos(e)-93.5*Math.cos(3*e),ji=new WeakMap;function sd(e){if(!e?.mPerDegLon)return{sx:1,sz:1,ox:0,oz:0};if(ji.has(e))return ji.get(e);const t=(e.band??Math.floor(e.centerLat)+.5)*Math.PI/180,o=ad(t),a=od(t),s={sx:o/e.mPerDegLon,sz:a/e.mPerDegLat,ox:e.centerLon*o,oz:-e.centerLat*a};return ji.set(e,s),s}function rd(e,t=8192){const o=sd(e),a=s=>s-Math.floor(s/t)*t;return[o.sx,o.sz,a(o.ox),a(o.oz)]}const nd=e=>Float64Array.from({length:e},(t,o)=>1/(2*o));nd(1024);const $n={galv:Lt("#9aa0a2"),black:Lt("#1d1f21"),green:Lt("#1d3d2d"),white:Lt("#dcdad3"),cedar:Lt("#8f6d4f"),weathered:Lt("#857a6d"),brown:Lt("#7d6046"),tan:Lt("#b8a58a"),block:Lt("#a79a88"),stucco:Lt("#c2ad8d"),timber:Lt("#7c6248"),concrete:Lt("#9c978c"),coping:Lt("#b9b1a1"),tile:Lt("#2f7f95"),pool:Lt("#86b9c0"),bronze:Lt("#463a2e")},id=.62;for(const e of Object.keys($n))$n[e]=$n[e].map(t=>t*id);const ld=["none","pond","lake","river","stream","canal","bay","ocean","pool","basin"];Object.fromEntries(ld.map((e,t)=>[e,t]));const cd=["none","mud","beach","marsh","rock","wall","lawn","quay","bare","wild"];Object.fromEntries(cd.map((e,t)=>[e,t]));$n.galv.map(e=>e*1.25);const Mn=e=>Lt(e).map(t=>t*.62);Mn("#e8e6de");Mn("#d6b120");Mn("#a9a395");Mn("#8a8478");Mn("#f2f5f8");const ra=e=>Lt(e).map(t=>t*.62);ra("#d8d5ce");ra("#2b3640");ra("#3a3f44");ra("#a9a59b");ra("#1f4f8f");ra("#4a5056");ra("#eeeeea");ra("#6c7276");ra("#fff1d6");ra("#ff7a3c");ra("#f4f4ee");const fd=e=>e<=.04045?e/12.92:((e+.055)/1.055)**2.4,Fs=e=>[1,3,5].map(t=>fd(parseInt(e.slice(t,t+2),16)/255)),ot=e=>e.trim().split(/\s+/).map(Fs);ot("#e3e0d8 #d9d4c7 #d6cdb8 #cfcabd #c8bfa9 #bfb39a #b9b4a6 #b8bdb9 #a9a89f #a69a86 #9aa39b #93a0a3 #8f9290 #8a8478 #7f8b8f #6f7678"),ot("#5d6a70 #57604f #6e4f43 #74695a #4e5a63 #7c8a80 #8c7a63 #4a5e4c #4d6a8a #8a3f36 #55595d #7a5a3f #c9ad62 #6b7f9a #6a5444"),ot("#8a6a4f #7a5c45 #6b5444 #5e4a3c #9a7b5c #7d6a58 #7d7a72 #8c8778 #6f4a3a #74604e"),ot("#e6dccd #e2d6c1 #dfd3c3 #d9c8ab #d8c7b5 #d1bfa6 #cdb994 #c9b8a0 #c4ae8f #bda98d"),ot("#c9a27a #bd9468 #d0ad88 #b98a63 #c4a283 #a97f5c #cdb08f #b59a78"),ot("#efe6d6 #e9dfcb #e6d9c6 #e4d3b0 #e3cdb3 #dccdb5 #d8cbb6 #cfd0c4"),ot("#7f5446 #855848 #7d5144 #8f6552 #7b5b4e #805546 #94705e #785a50"),ot("#927c66 #8a7562 #9a8570 #7f7162"),ot("#c6b9a0 #cfc4ae #b9ad98 #bfb29a #c9bda9 #b3a48b"),ot("#8f877a #9a8d7b #7d776d #a3998a #85807a"),ot("#c9c0ae #b9ad98 #d6cfc1 #a89c88 #bdb6a8 #9f9a92 #d9d2c4 #b3a48b"),ot("#b9b6ab #9fa5a4 #c8c2b2 #7f8b91 #a8a08f #8d4a3c #6f7c73 #c9c4b6"),ot("#7a3a30 #8b8478 #d9d4c7"),ot("#8e9294 #666a6e #b4b5b1 #5a5f64 #9c978c"),ot("#3d4c57 #4f5a5e #5f6f78 #35414a #6f7a78"),ot("#b3ada2 #a7a39b #b8b2a6"),ot("#8d8a84 #9a968e #7f7d79");ot("#3a393a #454140 #4a4744 #4d4640 #54504c #575049 #5e564d #66594c #6a6158 #54585c #5f5a58 #4f4238 #746d64 #7f7870 #6d5f50 #424b54 #3f4a43 #633f37"),ot("#a2674a #9a6b50 #8c5a44 #ab7a5c #95705a #8f8274 #9b8069 #8a7a6c #a58a70 #7e776f #c9a994 #c2a08a #d0b8a4 #b99a86 #b3a394 #5f4638 #6f5140"),ot("#8f9391 #6c7072 #4a4f50 #a5a59d #7a3f34 #3f5a4c #55626b #b5b2a6 #34599c #8c3a34 #4a6f9c #2f6b4a #6d4a38 #b0a48a"),ot("#d8d6d0 #c9c7c1 #b5b2ab #a9a7a0 #94918a"),ot("#8f8a82 #7f7d79 #6b6963 #a39a8b #56544f");ot("#f0eee8 #ebe8e0 #e6e2d8 #f3f2ee");ot("#4b4640 #5a4f45 #3c3f42 #6a5f50");ot("#5e2a27 #2c3a4a #3b463c #3a322b #553a2a #1f2326 #6a4030 #3b5057 #4a2d2a #d9d5cb");ot("#26302f #2d3a48 #4a2b28 #3a3f3a #2a2a2c");ot("#7a2e26 #2e4a62 #3d5a44 #8a5a2b #3a3d42 #6a4a5a #a0702e #2f5f66");const Qc="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'-.+/#!abcdefghijklmnopqrstuvwxyz,:@",Jt={columns:9,rows:9,cell:96},dd={A:.72,B:.72,C:.72,D:.72,E:.67,F:.61,G:.78,H:.72,I:.28,J:.56,K:.72,L:.61,M:.83,N:.72,O:.78,P:.67,Q:.78,R:.72,S:.67,T:.61,U:.72,V:.67,W:.94,X:.67,Y:.67,Z:.61,"&":.72,"'":.24,"-":.33,".":.28,"+":.58,"/":.28,"#":.56,"!":.33,a:.56,b:.61,c:.56,d:.61,e:.56,f:.33,g:.61,h:.61,i:.28,j:.28,k:.56,l:.28,m:.89,n:.61,o:.61,p:.61,q:.61,r:.39,s:.56,t:.33,u:.61,v:.56,w:.78,x:.56,y:.56,z:.5,",":.28,":":.33,"@":.98},hd=e=>e===" "?.28:dd[e]??.56;function Pv(e,t=.06){const o=1.3888888888888888,a=o/.8,s=[];let r=0;for(const n of String(e)){const i=hd(n)*o,l=Qc.indexOf(n);if(l>=0){const c=l%Jt.columns,f=Math.floor(l/Jt.columns),h=r+i/2;s.push({x0:h-a/2,x1:h+a/2,y0:-.18*a,y1:.82*a,u0:c/Jt.columns,u1:(c+1)/Jt.columns,v0:1-(f+1)/Jt.rows,v1:1-f/Jt.rows})}r+=i+t*o}return{width:Math.max(0,r-t*o),quads:s}}"#e9e7e0 #d9dcd9 #dfe6ea #bcd0dc #9fbccb #c9d4c2 #a9bfae #e0d6bf #cbb998 #b9bcbc #8fa0aa #d9c9b4".split(" ").map(Fs);Fs("#a9adad");new Hc("far heights",{bytes:11e6});const qi=1.5;function ud({data:e,size:t,bounds:o},a,s){const r=(o[2]-o[0])/t,n=(a-o[0])/r,i=(s-o[1])/r,l=Math.max(0,Math.min(t-1,Math.floor(n))),c=Math.max(0,Math.min(t-1,Math.floor(i))),f=t*t*4,h=(c*t+l)*4;if(e.length<f*4)return{bed:-qi,trunk:null,edge:4};const d=v=>{const m=Math.max(0,Math.min(t-2,Math.floor(n-.5))),b=Math.max(0,Math.min(t-2,Math.floor(i-.5))),y=Math.max(0,Math.min(1,n-.5-m)),w=Math.max(0,Math.min(1,i-.5-b)),C=(M,S)=>e[v+(S*t+M)*4];return(C(m,b)*(1-y)+C(m+1,b)*y)*(1-w)+(C(m,b+1)*(1-y)+C(m+1,b+1)*y)*w},u=f*3+h,p=e[u+2];let g=null;if(p>0){const v=o[0]+(l+.5)*r+(e[u]-128)/32,m=o[1]+(c+.5)*r+(e[u+1]-128)/32;g={d:Math.hypot(a-v,s-m),r:((p-1)%51+1)/20,kind:Math.floor((p-1)/51)+1}}return{bed:d(f*3+3)/255*2*qi-qi,trunk:g,edge:(d(f*2+2)-128)/32}}const hn={value:new at(1,1,0,0)},zv=e=>hn.value.set(...rd(e)),wa={default:{lush:[.112,.142,.052],parched:[.25,.215,.115],rough:[.098,.112,.042],forest:[.09,.071,.042],soil:[.135,.1,.066],gravel:[.27,.25,.22],sand:[.43,.38,.28],crop:[.085,.125,.032],bed:[.098,.062,.04]},desert:{lush:[.12,.148,.055],parched:[.25,.2,.12],rough:[.2,.165,.1],forest:[.18,.135,.09],soil:[.27,.19,.125],gravel:[.33,.265,.2],sand:[.44,.35,.24],crop:[.1,.13,.04],bed:[.33,.235,.165]},southeast:{lush:[.105,.142,.048],parched:[.22,.2,.095],rough:[.09,.115,.038],forest:[.138,.085,.048],soil:[.23,.115,.066],gravel:[.28,.25,.21],sand:[.46,.41,.32],crop:[.085,.125,.03],bed:[.135,.07,.036]},florida:{lush:[.112,.148,.05],parched:[.24,.22,.12],rough:[.1,.125,.045],forest:[.123,.099,.054],soil:[.2,.17,.12],gravel:[.34,.32,.28],sand:[.55,.5,.41],crop:[.09,.13,.035],bed:[.13,.078,.045]},california:{lush:[.115,.145,.052],parched:[.27,.215,.11],rough:[.22,.18,.09],forest:[.131,.099,.057],soil:[.2,.15,.1],gravel:[.29,.26,.22],sand:[.45,.39,.29],crop:[.09,.125,.035],bed:[.115,.074,.047]},northwest:{lush:[.092,.135,.046],parched:[.2,.185,.09],rough:[.075,.11,.036],forest:[.072,.062,.038],soil:[.1,.077,.052],gravel:[.23,.22,.2],sand:[.38,.35,.28],crop:[.08,.12,.032],bed:[.07,.044,.03]},mountain:{lush:[.115,.142,.056],parched:[.245,.21,.12],rough:[.15,.145,.075],forest:[.123,.091,.054],soil:[.2,.15,.1],gravel:[.3,.27,.235],sand:[.4,.34,.25],crop:[.09,.125,.035],bed:[.125,.085,.055]}};wa.highdesert=wa.desert;wa.south=wa.southeast;wa.hawaii=wa.florida;wa.plains=wa.mountain;const pd=e=>wa[e]??wa.default,V1=["lush","parched","rough","forest","soil","gravel","sand","crop","bed"],gd=`
varying vec3 vGround;
uniform vec4 uAnchor;
uniform mediump sampler2DArray cover;
uniform vec4 coverBox; // west, north, 1/width, 1/height
uniform vec3 pal[9];   // lush parched rough forest soil gravel sand crop bed
uniform float coverMarks; // texels across, 0 where the cover has no marks layer
uniform mediump sampler2DArray detailColor;
uniform mediump sampler2DArray detailNormal;
vec2 gDx,gDy;float gNear;
float gHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x),mix(gHash(i+vec2(0,1)),gHash(i+vec2(1,1)),f.x),f.y);}
float gFbm(vec2 p){return gNoise(p)*.55+gNoise(p*2.13+7.1)*.29+gNoise(p*4.31+3.7)*.16;}
vec4 coverAt(vec2 w,float layer){return texture(cover,vec3((w-coverBox.xy)*coverBox.zw,layer));}
// Two rotated scales of a layer, mixed by slow noise, hide the repeat. Gradients
// are explicit so a layer can be skipped where it does not show.
vec3 detail(vec2 w,float scale,float layer){
  float k=smoothstep(.36,.64,gNoise(w*.23+layer*9.));
  vec3 a=vec3(0.),b=vec3(0.);
  if (k<.99) a=textureGrad(detailColor,vec3(w/scale,layer),gDx/scale,gDy/scale).rgb;
  if (k>.01) {
    mat2 m=mat2(.809,-.588,.588,.809);
    b=textureGrad(detailColor,vec3(m*w/(scale*1.63)+.37,layer),m*gDx/(scale*1.63),m*gDy/(scale*1.63)).rgb;
  }
  vec3 c=mix(a,b,k);
  c*=c*4.;
  return mix(vec3(dot(c,vec3(.3,.59,.11))),c,.4);
}
vec3 detailSlope(vec2 w,float scale,float layer){return gNear>0.?textureGrad(detailNormal,vec3(w/scale,layer),gDx/scale,gDy/scale).xyz*2.-1.:vec3(0.,0.,1.);}
`,j1={ground:{range:[70,240],body:`
    // Break class outlines with blade-scale noise so kits interlock instead of blurring.
    vec2 j=w;
    if (f<1.) j+=(vec2(gNoise(w*1.7),gNoise(w*1.7+31.))-.5)*1.1*(1.-f);
    vec4 A=coverAt(j,0.),B=coverAt(j,1.),C=coverAt(w,2.);
    float macro=gFbm(w*.06),patchy=gNoise(w*.31+5.)*.66+gNoise(w*.71+12.)*.34,broad=gNoise(w*.017+17.);
    float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.)));
    A/=total;B/=total;
    // Dry patches: the read condition shifted by noise at three scales, so their edges wander like real ones.
    float wet=clamp(C.r*1.1-.03+(patchy-.5)*.3+(macro-.5)*.2,0.,1.);
    vec3 turf=mix(pal[1],mix(mix(pal[1],pal[0],.62)*vec3(1.04,1.,.9),pal[0],smoothstep(.42,.8,wet)),smoothstep(.12,.5,wet));
    #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
    // Dormant: turf goes to straw through autumn and greens again in spring, the dry patches first (grass.js does the same to the blades).
    // Cool-season turf stays green well after the trees turn: it goes dormant only late, after hard frost.
    float gDormant=smoothstep(.55,1.,seasonDormant()+(.5-wet)*.25);
    turf=mix(turf,mix(pal[1],turf,.3)*vec3(1.04,.96,.84),gDormant*.75);
    #endif
    // Dormant turf: straw with living tufts through it, down to the grain of the tufts where that can be seen.
    vec3 dryTurf=mix(pal[1],turf,.5);
    if (A.y>.02) {
      float fine=1.-smoothstep(45.,130.,range),tuft=gNoise(w*.23+4.)*.55+mix(.5,gNoise(w*1.15+8.)*.6+gNoise(w*3.3)*.4,fine)*.45;
      dryTurf=mix(pal[1]*vec3(.94,.95,.97),turf,.24+.52*smoothstep(.3,.72,tuft));
    }
    // Finer grain only where something uses it.
    float clump=.5,strawy=0.;
    if (A.z+A.w>.02 || coverMarks>0. && range<150.) {
      clump=gNoise(w*.8+2.)*.64+gNoise(w*1.9+9.)*.36;
      clump=mix(.5,clump,max(1.-smoothstep(105.,150.,range),smoothstep(.02,.08,A.z+A.w)));
    }
    if (A.z>.02) strawy=smoothstep(.45,.75,gNoise(w*.19+9.)*.62+gNoise(w*.44+3.)*.38);
    vec3 cLawn=turf*mix(.88,1.12,macro)*mix(.94,1.06,broad),cDry=dryTurf*mix(.86,1.1,macro);
    vec3 cRough=mix(mix(pal[2],pal[0],wet*.3),pal[1]*.8,strawy*.42*(1.15-wet))*mix(.72,1.2,clump)*mix(.92,1.08,broad);
    vec3 cForest=mix(mix(pal[3],pal[2],.22)*1.2,pal[2]*.86,.12+.62*smoothstep(.4,.72,clump))*mix(.82,1.16,patchy);
    vec3 cSoil=pal[4]*mix(.82,1.14,patchy),cGravel=pal[5]*mix(.88,1.1,patchy)*mix(.95,1.05,macro),cSand=pal[6]*mix(.9,1.07,macro),cCrop=pal[7]*mix(.85,1.15,macro)*mix(vec3(1.24,1.12,1.),vec3(.76,.9,.98),wet);
    // Rows lie as the field does: its turn is kept where pavement keeps its age.
    if (B.w>.02) {
      float turn=C.g*3.2044,along=w.x*cos(turn)-w.y*sin(turn),fine=max(abs(gDx.x)+abs(gDy.x),abs(gDx.y)+abs(gDy.y));
      cCrop=mix(cCrop,pal[4],(.5+.5*sin(along*8.27))*.55*(1.-smoothstep(.12,.34,fine)))*(1.-.16*smoothstep(.93,.99,sin(along*.5236))*(1.-smoothstep(.6,2.,fine)));
    }
    // Mowing leaves faint stripes; each lawn its own way.
    if (A.x>.3 && range<70.) {
      vec2 lawn=w/38.,id=floor(lawn),at=fract(lawn);
      float a=gHash(id+11.)*3.1416,s=dot(w,vec2(cos(a),sin(a)))*2.9,edge=at.x*(1.-at.x)*at.y*(1.-at.y)*16.;
      cLawn*=1.+.045*sin(s)*smoothstep(.1,.5,edge)*smoothstep(.35,.7,wet)*(1.-smoothstep(28.,66.,range))*step(.4,gHash(id+5.));
    }
    // Where the last drawn trees end, a wood is its crowns seen from far off, not its floor.
    if (A.w>.02 && range>1700.) {
      vec3 gCrowns=mix(vec3(.05,.08,.026),pal[2]*.62,.3);
      #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
      // The same season as the drawn crowns before it: turned, then grey-brown wood as the leaves lie.
      gCrowns=mix(mix(gCrowns,vec3(.085,.055,.022),seasonWet().y*.65),vec3(.052,.046,.04),seasonWet().z*.55);
      #endif
      cForest=mix(cForest,gCrowns*mix(.78,1.2,macro),smoothstep(1700.,2600.,range));
    }
    flatColor=cLawn*A.x+cDry*A.y+cRough*A.z+cForest*A.w+cSoil*B.x+cGravel*B.y+cSand*B.z+cCrop*B.w;
    float bed=0.,bare=0.,feet=0.,needle=0.,under=0.;
    if (coverMarks>0.) {
      float px=max(length(gDx),length(gDy)),edgeD=(C.b*255.-128.)/32.;
      // Planting beds: mulch with a cut edge.
      float bd=coverAt(w,3.).a*3.-1.5;
      if (bd>-.6 && range<150.) bd+=(gNoise(w*3.1)-.5)*.14;
      bed=smoothstep(-max(.035,px*.7),max(.035,px*.7),bd);
      if (range<150.) {
        float close=1.-smoothstep(105.,150.,range);
        // Along curbs and walks: a thin trodden line, then turf that leans over it.
        if (edgeD<.45) bare=smoothstep(.3,.02,edgeD+(gNoise(w*5.3)-.5)*.2)*(A.x+A.y+A.z*.6)*close*.42;
        // Round every trunk: what falls there, what is spread there, and the shade at its foot.
        vec2 tx=(w-coverBox.xy)*coverBox.zw*coverMarks;
        ivec2 ij=ivec2(clamp(floor(tx),vec2(0.),vec2(coverMarks-1.)));
        vec4 m=texelFetch(cover,ivec3(ij,3),0);
        float code=floor(m.b*255.+.5);
        if (code>0.) {
          vec2 centre=(vec2(ij)+.5)/(coverBox.zw*coverMarks)+coverBox.xy+(floor(m.rg*255.+.5)-128.)/32.,rim=min(tx-4.,coverMarks-4.-tx);
          float d=distance(w,centre),kind=floor((code-1.)/51.),r=(mod(code-1.,51.)+1.)*.05,inTile=smoothstep(0.,.8,min(rim.x,rim.y))*close;
          under=exp(-max(0.,d-.4)*.5)*smoothstep(min(3.7,r+1.5),min(3.7,r+1.5)-1.,d)*inTile;
          // Past r*1.6+.6 no outline, lip or chip reaches (each term below is zero there): their noise is not worked out.
          if (d<r*1.6+.6) {
          vec2 spoke=normalize(w-centre+1e-4);
          // Spread by hand: a lobed, uneven outline, a soft lip where turf leans over it, and chips kicked out onto the grass.
          float ragged=r*(1.+(kind>3.5?.26:.5)*(gNoise(spoke*1.6+centre*3.)-.5)+(kind>3.5?.1:0.)*(gNoise(spoke*4.3+centre*7.)-.5))+(gNoise(w*2.6)-.5)*(kind>3.5?.12:.34);
          float soft=kind>3.5?.09:kind<.5?.1:.34*r;
          float ring=smoothstep(ragged+soft,ragged-soft,d)*inTile;
          if (kind>3.5) bed=max(bed,max(ring,smoothstep(.72,.86,gNoise(w*9.)*.6+gNoise(w*23.)*.4)*smoothstep(ragged+.45,ragged+.05,d)*inTile*.85));
          else if (kind>2.5) needle=ring*.86;
          else if (kind>1.5) {bare=max(bare,ring*.5);feet=ring*.6;}
          else if (kind>.5) bare=max(bare,ring*.8);
          else bare=max(bare,ring*.35);
          }
          // Contact: the ground darkens into the foot.
          flatColor*=1.-.5*exp(-max(0.,d-.16)*3.2)*inTile;
        }
      }
      flatColor=mix(flatColor,mix(pal[3]*1.15,cSoil,.35),feet);
      flatColor=mix(flatColor,cSoil*.82,bare);
      flatColor=mix(flatColor,pal[3]*vec3(1.42,1.16,.95)*mix(.85,1.15,clump),needle);
      flatColor=mix(flatColor,pal[8]*mix(.8,1.18,clump),bed);
      // The edge is cut a little below the turf.
      flatColor*=1.-.3*smoothstep(.12,.0,abs(bd))*(1.-smoothstep(20.,60.,range));
    }
    if (f<1.) {
      vec3 blades=vec3(1.),worn=vec3(1.),litter=vec3(1.),grit=vec3(1.),grain=vec3(1.);
      float green=(1.-bed)*(1.-needle)*(1.-bare);
      if (A.x+A.y+A.z+B.w>.02) blades=detail(w,1.55,0.);
      if (A.y+A.z>.02) worn=mix(blades,detail(w,2.4,1.),.6);
      if (A.w+bed+needle>.02) litter=detail(w,1.7,4.);
      if (B.x+B.y+bare>.02) grit=detail(w,1.9,2.);
      if (B.z>.02) grain=detail(w,2.2,3.);
      vec3 grown=blades*A.x+worn*(A.y+A.z)+litter*A.w+grit*(B.x+B.y)+grain*B.z+blades*B.w;
      grown=mix(mix(mix(grown,grit,bare),litter,needle),litter,bed);
      near=flatColor*grown;
      slope=detailSlope(w,1.55,0.)*(A.x+A.y+A.z+B.w)*green+detailSlope(w,1.9,2.)*(A.w+B.x+B.y+B.z+1.-green);
    }
    #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
    // Fallen leaves: thick under crowns and in woods, a few blown across open lawn.
    float gLitter=seasonWet().z*clamp(.07+.65*under+.55*A.w+.3*A.z,0.,1.);
    if (gLitter>.002) {leafLay(near,w,max(length(gDx),length(gDy))*.7+1e-4,gLitter);leafLay(flatColor,w,1.,gLitter);}
    #endif`},street:{range:[90,300],body:`
    vec4 C=coverAt(w,2.);
    float age=C.g,drift=gFbm(w*.035);
    seasonEdge=(128.-C.b*255.)/32.;
    float tone=mix(.058,.2,smoothstep(.1,.9,age))*mix(.92,1.08,drift);
    flatColor=mix(vec3(1.,.985,.955),vec3(1.,.972,.925),smoothstep(.6,.9,age))*tone;
    if (f<1.) {
      near=flatColor*detail(w,1.15,5.)*mix(.92,1.08,gFbm(w*2.3))*mix(.93,1.05,gFbm(w*.31+11.));
      slope=detailSlope(w,1.15,5.)*vec3(.55,.55,1.);
    }`},lot:{range:[90,300],body:`
    vec4 C=coverAt(w,2.);
    float age=C.g,drift=gFbm(w*.045+5.);
    seasonEdge=(128.-C.b*255.)/32.;
    float tone=mix(.064,.19,smoothstep(.1,.9,age))*mix(.9,1.1,drift);
    flatColor=vec3(1.,.985,.96)*tone;
    if (f<1.) {
      near=flatColor*detail(w,1.2,5.)*mix(.93,1.05,smoothstep(.2,.8,gFbm(w*.27+3.)));
      // Where engines stood: a few soft drips, never an outline.
      if (range<75.) {
        vec2 spot=w/2.7,id=floor(spot);
        float pick=gHash(id+41.);
        if (pick>.84) {
          vec2 at=(fract(spot)-.3-.4*vec2(gHash(id+7.),gHash(id+19.)))*2.7;
          float d=length(at*vec2(1.,.8))+(gNoise(w*5.1)-.5)*.16;
          near*=1.-.17*(pick-.84)*6.2*smoothstep(.62,.05,d)*(1.-smoothstep(25.,75.,range));
        }
      }
      slope=detailSlope(w,1.2,5.)*vec3(.55,.55,1.);
    }`},driveAsphalt:{range:[80,260],body:`
    flatColor=vec3(1.,.985,.96)*mix(.07,.1,gFbm(w*.06))*mix(.94,1.05,gFbm(w*.5));
    if (f<1.) {near=flatColor*detail(w,1.1,5.);slope=detailSlope(w,1.1,5.)*vec3(.5,.5,1.);}`},driveConcrete:{range:[80,260],body:`
    flatColor=vec3(1.,.98,.94)*mix(.31,.4,gFbm(w*.06))*mix(.94,1.04,gFbm(w*.5));
    if (f<1.) {near=flatColor*mix(vec3(1.),detail(w,2.4,6.),.85);slope=detailSlope(w,2.4,6.)*vec3(.4,.4,1.);}`},apron:{range:[90,300],body:`
    float stain=gFbm(w*.021+9.);
    flatColor=vec3(1.,.982,.945)*mix(.25,.37,gFbm(w*.05+2.))*mix(.8,1.04,smoothstep(.3,.62,stain))*mix(.95,1.04,gFbm(w*.5));
    if (f<1.) {
      near=flatColor*mix(vec3(1.),detail(w,2.4,6.),.85)*mix(.94,1.04,gFbm(w*1.9));
      vec2 slab=abs(fract(w/6.1)-.5)*6.1,wide=max(abs(gDx)+abs(gDy),vec2(.004));
      vec2 line=smoothstep(wide*1.2+.012,wide*.2,3.05-slab);
      near*=1.-.34*max(line.x,line.y)*(1.-smoothstep(30.,90.,range));
      slope=detailSlope(w,2.4,6.)*vec3(.4,.4,1.);
    }`},gravelYard:{range:[70,240],body:`
    float worn=gFbm(w*.07+3.);
    flatColor=mix(pal[5]*.86,pal[4]*1.05,.28*smoothstep(.45,.7,worn))*mix(.84,1.1,gFbm(w*.33))*mix(.94,1.06,gNoise(w*.017));
    if (f<1.) {near=flatColor*detail(w,1.9,2.)*mix(.9,1.08,gNoise(w*4.7));slope=detailSlope(w,1.9,2.);}`},dirtYard:{range:[70,240],body:`
    float track=gFbm(w*.09+7.);
    flatColor=mix(pal[4],pal[5]*.8,.35*smoothstep(.42,.68,track))*mix(.84,1.12,gFbm(w*.27));
    if (f<1.) {near=flatColor*detail(w,2.1,2.)*mix(.9,1.08,gFbm(w*1.3));slope=detailSlope(w,2.1,2.)*vec3(.8,.8,1.);}`},concrete:{range:[70,240],body:`
    float tone=mix(.36,.46,gFbm(w*.12));
    flatColor=vec3(1.,.975,.93)*tone;
    if (f<1.) {
      near=flatColor*mix(.94,1.04,gFbm(w*1.7))*mix(vec3(1.),detail(w,2.2,6.),.8);
      slope=detailSlope(w,2.2,6.)*vec3(.4,.4,1.);
    }`},gutter:{range:[60,200],body:`
    flatColor=vec3(1.,.975,.93)*mix(.26,.33,gFbm(w*.2));
    if (f<1.) {
      near=flatColor*mix(.92,1.05,gFbm(w*2.1))*mix(vec3(1.),detail(w,2.,6.),.8);
      slope=detailSlope(w,2.,6.)*vec3(.4,.4,1.);
    }`},ballast:{range:[60,220],body:`
    flatColor=vec3(1.,.96,.9)*mix(.15,.2,gFbm(w*.3));
    if (f<1.) {near=flatColor*detail(w,.95,2.)*mix(.85,1.1,gNoise(w*6.));slope=detailSlope(w,.95,2.);}`},trail:{range:[60,200],body:`
    flatColor=vec3(1.,.985,.96)*mix(.075,.115,gFbm(w*.1+4.));
    if (f<1.) {near=flatColor*detail(w,1.1,5.);slope=detailSlope(w,1.1,5.)*vec3(.6,.6,1.);}`},bed:{range:[60,200],body:`
    vec4 A=coverAt(w,0.),B=coverAt(w,1.);
    float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.))),patchy=gFbm(w*.31+5.);
    B/=total;
    flatColor=mix(vec3(.085,.078,.052),pal[6]*.82*B.z+pal[5]*.62*B.y+pal[4]*.72*B.x,clamp(B.x+B.y+B.z,0.,1.))*mix(.8,1.12,patchy);
    if (f<1.) near=flatColor*detail(w,2.,B.z>.5?3.:2.);`}},vd=new Set(["apron","gravelYard","dirtYard","ballast","concrete","gutter","trail","driveAsphalt","driveConcrete"]),md={street:"road",deck:"road",lot:"lot",apron:"lot",driveAsphalt:"walk",driveConcrete:"walk",sidewalk:"walk",concrete:"walk",trail:"walk",curb:"bank",gutter:"bank",gravelYard:"land",dirtYard:"land",ballast:"land",ground:"land",bed:"land"},bd=`
    float shoreD=(coverAt(w,2.).a*255.-128.)/16.;
    if (shoreD<5.) {
      float damp=1.-smoothstep(.1,1.5+gFbm(w*.35)*2.2,shoreD);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.53,.5),damp);
      // A thin line of drift where the water last stood.
      diffuseColor.rgb*=1.-.28*smoothstep(.2,.0,abs(shoreD-1.1-(gNoise(w*.6)-.5)*1.3))*smoothstep(.42,.6,gNoise(w*2.3));
    }`,q1=e=>e.replace(/\b(gNoise|gFbm|detail|detailSlope)\(w\b/g,"$1(n").replace(/\bw\/(38|2\.7|6\.1)\./g,"n/$1.").replace("dot(w,vec2","dot(n,vec2").replace("along=w.x*cos(turn)-w.y*sin(turn)","along=n.x*cos(turn)-n.y*sin(turn)"),xd=e=>`
  {
    vec2 w=vGround.xz,n=w*uAnchor.xy+uAnchor.zw;
    float range=length(vViewPosition),f=smoothstep(${j1[e].range.map(t=>t.toFixed(1)).join(",")},range);
    gDx=dFdx(w);gDy=dFdy(w);gNear=1.-smoothstep(14.,60.,range);
    vec3 near=vec3(.2),flatColor=vec3(.2),slope=vec3(0.,0.,1.);
    ${q1(j1[e].body)}
    diffuseColor.rgb*=f<1.?mix(near,flatColor,f):flatColor;
    ${e==="ground"||e==="bed"?q1(bd):""}
    groundSlope=slope.xy*gNear;
  }
`;function Vc(e,t){e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vGround;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vGround=(modelMatrix*vec4(transformed,1.)).xyz;`),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
${gd}
vec2 groundSlope=vec2(0.);`).replace("#include <map_fragment>",xd(t)).replace("#include <normal_fragment_maps>",`
      {
        vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);
        normal=normalize(normal+(tx*groundSlope.x-tz*groundSlope.y)*.55);
      }`)}function Lv(e){const t=new Map,o=new Uf(new Uint8Array([255,0,0,0,0,0,0,0,150,110,0,255]),1,1,3);o.needsUpdate=!0;const a={uAnchor:hn,detailColor:{value:e.color},detailNormal:{value:e.normal},pal:{value:V1.map(()=>new fe)}};function s(i,l){const c={...a,cover:{value:l?.cover??o},coverMarks:{value:l?.cover?.image?.depth>3?l.cover.image.width:0},coverBox:{value:l?new at(l.bounds[0],l.bounds[1],1/(l.bounds[2]-l.bounds[0]),1/(l.bounds[3]-l.bounds[1])):new at(0,0,1,1)}},f=new oo;i==="curb"&&(f.polygonOffset=!0,f.polygonOffsetFactor=-1,f.polygonOffsetUnits=-2);const h=i==="curb"||i==="sidewalk"?"concrete":i==="deck"?"street":i;f.onBeforeCompile=u=>{Object.assign(u.uniforms,c),Vc(u,h)};const d=md[i];return d&&Ho(f,d),f.customProgramCacheKey=()=>`ground:${h}`,f.name=`ground.${i}`,f}const r=new oo({vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6});r.onBeforeCompile=i=>{i.uniforms.uAnchor=hn,i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vGround;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vGround=(modelMatrix*vec4(transformed,1.)).xyz;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
      varying vec3 vGround;
      uniform vec4 uAnchor;
      float pHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float pNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pHash(i),pHash(i+vec2(1,0)),f.x),mix(pHash(i+vec2(0,1)),pHash(i+vec2(1,1)),f.x),f.y);}`).replace("#include <color_fragment>",`#include <color_fragment>
      {
        float r=length(vViewPosition);
        vec2 n=vGround.xz*uAnchor.xy+uAnchor.zw;
        float wear=pNoise(n*7.)*.5+pNoise(n*23.)*.3+pNoise(n*.35)*.2;
        diffuseColor.a*=mix(.92,smoothstep(.16,.36,wear)*.9,1.-smoothstep(12.,45.,r));
        diffuseColor.a*=1.-smoothstep(420.,640.,r);
        // Filled cracks and patches darken what is under them; they are not paint.
        float top=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
        diffuseColor.a*=mix(1.,mix(.7,.3,smoothstep(.06,.078,top)),1.-smoothstep(.1,.15,top));
        diffuseColor.rgb*=.78;
      }`)},Ho(r,"paint"),r.customProgramCacheKey=()=>"ground:paint",r.name="ground.paint";let n=null;return A5("wear")&&(n=new rn({vertexColors:!0,transparent:!0,depthWrite:!1,fog:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6,blending:Bc,blendEquation:Qf,blendSrc:Wf,blendDst:Gf}),n.onBeforeCompile=i=>{i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
varying float vRange;`).replace("#include <project_vertex>",`#include <project_vertex>
vRange=-mvPosition.z;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
varying float vRange;`).replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.a*=.7*(1.-smoothstep(150.,260.,vRange));`)},n.customProgramCacheKey=()=>"ground:wear",n.name="ground.wear"),{paint:r,wear:n,uniforms:a,turf(i,l){const c=a.pal.value.map(g=>[g.x,g.y,g.z]),f=(g,v,m)=>{const b=Math.max(0,Math.min(1,(m-g)/(v-g)));return b*b*(3-2*b)},h=(g,v,m)=>g.map((b,y)=>b+(v[y]-b)*m),d=Math.max(0,Math.min(1,i*1.1-.03)),u=h(c[1],c[0],.62).map((g,v)=>g*[1.04,1,.9][v]),p=h(c[1],h(u,c[0],f(.42,.8,d)),f(.12,.5,d));return l===1?h(c[1],p,.3):l===2?h(h(c[2],c[0],d*.3),c[1].map(g=>g*.8),.16*(1.15-d)):l===3?h(c[3],c[2],.2):p},coverAt(i,l,c,f=!1){const{data:h,size:d,bounds:u}=i,p=(u[2]-u[0])/d,g=d*d*4,v=Math.max(0,Math.min(d-1,Math.floor((l-u[0])/p))),b=(Math.max(0,Math.min(d-1,Math.floor((c-u[1])/p)))*d+v)*4,y=b+g,w=y+g;if(h[w+2]<128||h[y+3]>127&&h[w+1]<253)return null;const C=Math.max(0,Math.min(d-1.001,(l-u[0])/p-.5)),M=Math.max(0,Math.min(d-1.001,(c-u[1])/p-.5)),S=Math.floor(C),A=Math.floor(M),B=C-S,E=M-A,L=(A*d+S)*4,N=L+4,z=L+d*4,R=z+4,I=(1-B)*(1-E),D=B*(1-E),T=(1-B)*E,W=B*E,O=ie=>h[L+ie]*I+h[N+ie]*D+h[z+ie]*T+h[R+ie]*W;let U=0,J=-1;for(let ie=0;ie<8;ie++){const we=O((ie<4?0:g)+ie%4);we>U&&(U=we,J=ie)}const q=this.turf(O(g*2)/255,J);let te=[1,6,2,3,0,f?4:0,0,5][J]??0;const{bed:ge,trunk:ne,edge:Ee}=ud(i,l,c);if(ge>-.05||Ee<.16)te=0;else if(ne){const ie=[0,.12,.8,.5,.75,.97][ne.kind]*ne.r;ne.d<ie?te=0:(te===1||te===6)&&ne.d<ie+.42&&ne.kind!==5&&(te=7)}return te===1&&Ee<.3&&(te=8),{tint:q,class:te}},setRegion(i){const l=pd(i);V1.forEach((c,f)=>a.pal.value[f].set(...l[c]))},get(i,l){const c=vd.has(i)||i==="curb"||i==="sidewalk",f=`${i}|${c?"":l?.key??"none"}`;return t.has(f)||t.set(f,s(i,c?null:l)),t.get(f)},release(i){for(const[l,c]of t)l.endsWith(`|${i.key}`)&&(c.dispose(),t.delete(l))}}}const Rt=256;function wd(){const e=[];let t=7;const o=()=>(t=t*16807%2147483647,t/2147483647);for(let u=0;u<64;u++){const p=1.6+20*o()**1.7,g=(o()-.5)*2.5,v=Math.round(Math.cos(g)*p),m=Math.round(Math.sin(g)*p);(v||m)&&e.push({kx:v,kz:m,amp:Math.hypot(v,m)**-1.45,phase:o()*6.283})}const a=new Float32Array(Rt*Rt),s=new Float32Array(Rt*Rt),r=new Float32Array(Rt*Rt),n=Math.PI*2/Rt,i=Float32Array.from({length:Rt*4},(u,p)=>Math.sin(p*n/4));for(const u of e)for(let p=0;p<Rt;p++)for(let g=0;g<Rt;g++){const v=Math.round((u.kx*g+u.kz*p+u.phase/n)*4),m=(v%(Rt*4)+Rt*4)%(Rt*4),b=i[m],y=i[(m+Rt)%(Rt*4)],w=p*Rt+g;r[w]+=b*u.amp,a[w]+=y*u.amp*u.kx,s[w]+=y*u.amp*u.kz}let l=0,c=0;for(let u=0;u<r.length;u++)l+=a[u]*a[u]+s[u]*s[u],c+=r[u]*r[u];l=Math.sqrt(l/r.length/2),c=Math.sqrt(c/r.length);const f=new Uint8Array(Rt*Rt*4),h=u=>Math.max(0,Math.min(255,Math.round(127.5+u*127.5)));for(let u=0;u<r.length;u++)f[u*4]=h(a[u]/l/3.2),f[u*4+1]=h(s[u]/l/3.2),f[u*4+2]=h(r[u]/c/3),f[u*4+3]=255;const d=new rs(f,Rt,Rt);return Object.assign(d,{wrapS:gr,wrapT:gr,minFilter:Ts,magFilter:$e,generateMipmaps:!0,anisotropy:4}),d.needsUpdate=!0,d}const Xa={mirror:{value:null},mirrorMatrix:{value:new je},mirrorY:{value:0},mirrorOn:{value:0}};let yd=null;const Ad=()=>yd??={waves:{value:wd()}},Yi=(e,t)=>`${e}[10](${t.map(o=>o.toFixed(3)).join(",")})`,Md=[1,1.6,1.1,1.5,1,1.3,.8,.45,.2,1.1],Sd=[.8,.36,.8,.5,.4,.42,.95,1.25,.22,.25],Cd=`
varying vec3 vGround;
#ifndef FAR_WATER
varying vec4 vBody,vMotion,vRimA,vRimB;
#endif
varying vec4 vTone;
uniform float time;
uniform vec4 uAnchor;
uniform sampler2D waves;
#ifdef WATER_MIRROR
uniform sampler2D mirror;uniform mat4 mirrorMatrix;uniform float mirrorY,mirrorOn;
#endif
// Blue, green, brown; each paler where the water carries silt.
vec3 wTone(vec2 t){
  vec3 c=t.x<1.?mix(vec3(.011,.034,.046),vec3(.026,.050,.037),t.x):mix(vec3(.026,.050,.037),vec3(.060,.054,.031),t.x-1.);
  return c*mix(.5,2.3,t.y);
}
const float wExtinct[10]=${Yi("float",Md)};
const float wWind[10]=${Yi("float",Sd)};
const float wFreeze[10]=${Yi("float",h5)};
float wIce=0.,wIceSnow=0.;
vec4 wBody,wMove;vec2 wLeaf=vec2(.5);float wSlack,wFoam,wSpread,wMat,wFine;
// One explicit level for every lookup, so a layer that cannot be seen can be skipped outright.
vec4 wT(vec2 uv,float scale){return textureLod(waves,uv,max(0.,wFine-log2(scale)));}
vec2 wSlope;
float wHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wHash(i),wHash(i+vec2(1,0)),f.x),mix(wHash(i+vec2(0,1)),wHash(i+vec2(1,1)),f.x),f.y);}
vec2 wRot(vec2 p,float c,float s){return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
vec2 wLayer(vec2 p,float scale,vec2 drift){return (wT(p/scale+drift*time,scale).xy*2.-1.)*3.2;}
// Two phases of the same pattern carried by the current, cross-faded, so it streams without stretching.
vec2 wCarried(vec2 p,float scale,vec2 flow,vec2 drift){
  float span=3.2,a=fract(time/span),b=fract(time/span+.5);
  return mix(wLayer(p-flow*(a-.5)*span,scale,drift),wLayer(p-flow*(b-.5)*span+scale*.37,scale,drift),abs(a*2.-1.));
}
// Torn foam at three unrelated scales, carried by the current.
float wLace(vec2 p,vec2 flow){
  float span=2.6,a=fract(time/span),b=fract(time/span+.5);
  vec2 u=p-flow*(a-.5)*span*1.6,v=p-flow*(b-.5)*span*1.6+3.7;
  float x=wT(u/3.7,3.7).z*.4+wT(wRot(u,.6,.8)/9.1,9.1).z*.35+wT(wRot(u,.28,-.96)/29.,29.).z*.25;
  float y=wT(v/3.7,3.7).z*.4+wT(wRot(v,.6,.8)/9.1,9.1).z*.35+wT(wRot(v,.28,-.96)/29.,29.).z*.25;
  return mix(x,y,abs(a*2.-1.));
}
#ifndef FAR_WATER
float wRimAt(int i){i=i&7;return i<4?vRimA[i]:vRimB[i-4];}
#endif
`,Dd=`
  {
    float range=length(vViewPosition);
    #ifdef FAR_WATER
      wBody=vec4(9.,-60.,floor(vTone.w*255.+.5),1.);wMove=vec4(0.);
    #else
      wBody=vBody;wMove=vMotion;
    #endif
    int code=int(clamp(wBody.z+.5,0.,9.));
    vec2 p=vGround.xz,foot=vec2(length(dFdx(p)),length(dFdy(p)));
    #if NUM_RECT_AREA_LIGHTS > 7
    {
      // Ice in metres as season.js iceAt has it: thickest by the shore, none on the sea, little on running water.
      float k=wFreeze[code],off0=max(0.,-wBody.y),deep=max(.1,wBody.x),depth=rectAreaLights[7].color.y;
      #ifdef FAR_WATER
      off0=60.;deep=3.;
      #endif
      float thick=depth*k*(1.+.12*exp(-off0/9.))-.05*(1.-exp(-off0/30.))*min(1.4,deep/3.)*(k<1.?1.6:1.)-length(wMove.xy)*.3;
      float px0=max(foot.x,foot.y),rag=mix(snNoise(p*.09+3.)*.6+snNoise(p*.43)*.4,.5,smoothstep(2.,12.,px0));
      wIce=smoothstep(.0,.03,thick+(rag-.5)*.05);
      if (wIce>0.) wIceSnow=snowCover(snowLie(vGround),snowField(p,px0),1.,.4)*smoothstep(.04,.12,thick);
    }
    #endif
    float wide=max(max(foot.x,foot.y),1e-4),thin=max(min(foot.x,foot.y),1e-4),px=exp2(mix(log2(thin),log2(wide),.6)),off=-wBody.y;
    wFine=log2(px*256.);
    // Wind builds with fetch and drops in the lee of the bank.
    float gust=wT(p/190.+time*vec2(.0035,.0012),190.).z*.5+wT(wRot(p,.77,.64)/437.-time*vec2(.0011,.0016),437.).z*.5;
    // Beyond the horizon of detail the gust pattern settles too, so its repeat is never seen.
    gust=mix(gust,.5,smoothstep(420.,1500.,range));
    float amp=wWind[code]*mix(.42,1.,smoothstep(.0,.55,wBody.w))*mix(.5,1.,smoothstep(0.,22.,off))*mix(.55,1.35,smoothstep(.3,.72,gust));
    vec2 flow=wMove.xy;
    float pace=length(flow);
    vec2 q=wRot(p,.8,.6);
    vec2 s=vec2(0.);
    float near=1.-smoothstep(60.,190.,range),mid_=1.-smoothstep(130.,400.,range),big=1.-smoothstep(170.,640.,range);
    #ifndef FAR_WATER
    if (near>0.) {
      vec2 fine=pace>.04?wCarried(p,2.1,flow,vec2(.05,.018)):wLayer(p,2.1,vec2(.16,.055));
      vec2 mid=pace>.04?wCarried(q,5.3,wRot(flow,.8,.6),vec2(.02,.03)):wLayer(q,5.3,vec2(.075,.06));
      s+=(fine*.052+mid*.05)*near;
    }
    if (mid_>0.) s+=wLayer(wRot(p,.94,-.34),17.,vec2(.028,.013))*.038*mid_;
    if (big>0.) s+=(wLayer(q,53.,vec2(.011,.008))+wLayer(wRot(p,-.36,.93),89.,vec2(.007,-.009)))*.017*big*mix(.4,1.5,gust);
    #endif
    s*=amp*(1.-wIce);
    s*=1.+wMove.z*2.2;
    // Slope lost to the pixel or to distance comes back as roughness.
    float lost=.0027*smoothstep(.1,.7,px/.5)+.0025*smoothstep(.1,.7,px/1.3)+.0015*smoothstep(.1,.7,px/4.)+.0007*smoothstep(.1,.7,px/15.);
    lost=max(lost,(1.-near)*.0052+(1.-mid_)*.0015+(1.-big)*.0007)*amp*amp;
    wSpread=sqrt(lost)*2.2;
    // Breakers: crests roll in, steepen and spill.
    wFoam=0.;
    wMat=0.;
    #ifndef FAR_WATER
    #ifndef DEEP_WATER
    float beach=wMove.w;
    vec2 toShore=vec2(dFdx(wBody.y),dFdy(wBody.y)),gx=dFdx(p),gy=dFdy(p);
    if (beach>.02 && off>-10.) {
      float bend=wT(p/131.,131.).z;
      float phase=off/12.5+time*.145+bend*.75,crest=fract(phase),set=textureLod(waves,vec2(floor(phase)*.137,p.x*.004+p.y*.003),0.).z;
      float zone=smoothstep(29.,15.,off)*smoothstep(-1.,3.,off),lace=wT(p/5.3+time*.012,5.3).z*.42+wT(wRot(p,.6,.8)/1.9-time*.02,1.9).z*.36+wT(wRot(p,.28,-.96)/.83+time*.03,.83).z*.26*near+.13*(1.-near);
      float spill=smoothstep(.0,.05,crest)*(1.-smoothstep(.06,mix(.22,.75,smoothstep(26.,4.,off)),crest));
      wFoam=beach*zone*spill*smoothstep(.5,.68,lace+spill*.26)*smoothstep(.25,.5,set)*(1.-smoothstep(260.,620.,range)*.65);
      float det=gx.x*gy.y-gx.y*gy.x;
      if (abs(det)>1e-9) {
        vec2 grad=vec2(toShore.x*gy.y-toShore.y*gx.y,toShore.y*gx.x-toShore.x*gy.x)/det;
        s+=clamp(grad,-1.2,1.2)*beach*zone*(smoothstep(.0,.06,crest)-smoothstep(.86,1.,crest)*.6-.12)*.16;
      }
    }
    if (wMove.z>.01) wFoam=max(wFoam,min(.8,wMove.z)*smoothstep(.47,.7,wLace(p,flow)+wMove.z*.07)*mix(1.,.6,smoothstep(120.,420.,range)));
    #endif
    // A breath of foam where waves lap an open shore.
    if (wBody.x<.3 && near>0.) wFoam=max(wFoam,near*.55*amp*smoothstep(.4,.9,wBody.w)*smoothstep(.17,.02,abs(wBody.x-.05-.035*sin(time*1.3+gust*21.)))*smoothstep(.46,.62,wT(p/1.3+time*.03,1.3).z));
    // Floating plants: rafts with ragged rims that fray into specks and lie still. The outline comes from noise at four
    // unrelated scales, so neither the mesh nor the reading shows; each scale settles to its mean with distance.
    if (vTone.z>.012) {
      vec2 pa=p*uAnchor.xy+uAnchor.zw; // fixed on the Earth (render/anchor.js)
      float broad=wNoise(pa*.031)*.5+wNoise(pa*.083+7.)*.32+wNoise(pa*.21+3.)*.18,fray=mix(.5,wNoise(pa*.74+11.)*.6+wNoise(pa*2.1)*.4,1.-smoothstep(.2,1.2,px));
      float speck=px<.3?mix(wNoise(pa*7.3+5.)*.55+wNoise(pa*19.)*.45,.5,smoothstep(.03,.3,px)):.5;
      float field=vTone.z+(broad-.5)*1.15+(fray-.5)*.42,soft=.05+.2*smoothstep(.15,2.5,px);
      float raft=smoothstep(.5-soft,.5+soft,field+(speck-.5)*.2);
      // Loose leaves round the rafts.
      float loose=smoothstep(.22,.5,field)*smoothstep(.6,.72,speck)*(1.-smoothstep(.04,.25,px));
      wMat=max(raft*mix(.8,1.,smoothstep(.3,.62,speck)),loose*.75)*smoothstep(.012,.1,vTone.z);
      wLeaf=vec2(speck,broad*.6+fray*.4);
      s*=1.-wMat*.9;
    }
    #endif
    wFoam*=1.-wIce;wMat*=1.-wIce;
    wSlope=s;
    vec3 tx=(viewMatrix*vec4(1.,0.,0.,0.)).xyz,tz=(viewMatrix*vec4(0.,0.,1.,0.)).xyz,up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
    // Of the unseen facets, those leaning toward the eye show: the mean normal leans with them.
    vec3 eye=normalize(vViewPosition),flat_=normalize(eye-up*dot(eye,up)+1e-5);
    float graze=1.-abs(dot(eye,up));
    normal=normalize(up-tx*s.x-tz*s.y+flat_*wSpread*.8*graze*graze);
    if (!gl_FrontFacing) normal=-normal;
    float body=wBody.x;
    #ifndef FAR_WATER
      vec3 tone=wTone(vTone.xy);
      // Shallow water over sand is paler; stirred-up water off a beach is greener.
      tone=mix(tone,tone*1.5+vec3(.012,.022,.016),(1.-smoothstep(.2,2.4,body))*step(0.,body)*(code==2 || code>5?1.:.2));
      if (code==7) tone=mix(tone,vec3(.05,.085,.072),smoothstep(60.,4.,off)*.6);
      tone*=mix(.86,1.12,gust);
      if (wMat>0.) tone=mix(tone,mix(mix(vec3(.07,.112,.028),vec3(.128,.172,.045),smoothstep(.3,.7,wLeaf.x)),vec3(.145,.145,.06),smoothstep(.5,.72,wLeaf.y)*.55),wMat);
      diffuseColor.rgb=mix(tone,vec3(.74,.77,.78),wFoam);
    #else
      // Far out the sky is nearly all that is seen of it: every water takes one colour before the outer ring, which knows none, begins.
      diffuseColor.rgb=mix(wTone(mix(vTone.xy,vec2(.5,.2),smoothstep(700.,2700.,range)))*mix(.86,1.12,gust),vec3(.098,.145,.04),vTone.z*.5);
    #endif
  }
`,Ed=`
  vec3 geometryNormal=normal,geometryViewDir=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
  roughnessFactor=mix(min(.42,sqrt(roughness*roughness+wSpread*wSpread*.35)),.9,max(wFoam,wMat));
  vec3 irradiance=getAmbientLightIrradiance(ambientLightColor),radiance=vec3(0.),sunColor=vec3(0.);
  #if defined( USE_LIGHT_PROBES )
    irradiance+=getLightProbeIrradiance(lightProbe,geometryNormal);
  #endif
  #if NUM_DIR_LIGHTS > 0
  {
    vec3 l=directionalLights[0].direction,h=normalize(l+geometryViewDir);
    sunColor=directionalLights[0].color;
    float nl=saturate(dot(geometryNormal,l)),nh=saturate(dot(geometryNormal,h)),lh=saturate(dot(l,h)),a=roughnessFactor*roughnessFactor,a2=a*a,d=nh*nh*(a2-1.)+1.;
    float f=.02+.98*pow(clamp(1.-lh,0.,1.),5.);
    // GGX with the Karis visibility approximation.
    reflectedLight.directSpecular=sunColor*(nl*f*a2*RECIPROCAL_PI/(d*d)/(4.*max(.1,lh*lh)*(a+.5)));
    reflectedLight.directDiffuse=sunColor*diffuseColor.rgb*(nl*RECIPROCAL_PI);
  }
  #endif
`,Td=`
  {
    vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
    vec3 bounce=reflect(-geometryViewDir,geometryNormal),world=(vec4(bounce,0.)*viewMatrix).xyz;
    // A facet that would look down sees another wave, which shows the sky low down.
    world.y=sqrt(world.y*world.y+.0009);
    world=normalize(world);
    bounce=normalize((viewMatrix*vec4(world,0.)).xyz);
    radiance=getIBLRadiance(bounce,bounce,max(.15,roughnessFactor*.8));
    vec3 amb=irradiance*RECIPROCAL_PI;
    #ifndef FAR_WATER
    {
      float range=length(vViewPosition),flatLen=length(world.xz),el=world.y/max(flatLen,1e-3);
      float turn=atan(world.z,world.x)*1.2732395;
      if (turn<0.) turn+=8.;
      int i=int(turn);
      float rim=mix(wRimAt(i),wRimAt(i+1),fract(turn));
      rim*=rim;
      // Nothing to do where the reflected ray clears the tallest crown.
      if (rim>.002 && el<rim*1.6+.03+wSpread && range<610.) {
        vec2 land=vGround.xz+world.xz/max(flatLen,1e-3)*min(260.,9./max(rim,.01));
        float crown=wT(land/57.,57.).z*.65+wT(land/19.,19.).z*.35,top=rim*mix(.45,1.35,crown);
        float soft=.012+wSpread*.5+top*.12;
        float band=smoothstep(top+soft,top-soft,el)*(1.-smoothstep(330.,610.,range));
        vec3 trees=mix(vec3(.026,.036,.018),vec3(.05,.062,.034),crown)*(amb*2.2+sunColor*.16);
        radiance=mix(radiance,trees,band*.88*(1.-wFoam));
      }
    }
    #endif
    #if defined(WATER_MIRROR) && !defined(FAR_WATER)
    {
      // Ripples smear the mirror image mostly toward the eye.
      float range=length(vViewPosition),hold=mirrorOn*(1.-smoothstep(.12,.5,abs(vGround.y-mirrorY)))*(1.-smoothstep(260.,520.,range))*(1.-wFoam);
      if (hold>.01) {
        vec4 m=mirrorMatrix*vec4(vGround,1.);
        vec2 uv=m.xy/m.w+wSlope*vec2(.35,.85)*min(1.,9./range+.12);
        vec3 seen=texture2D(mirror,clamp(uv,.002,.998)).rgb;
        radiance=mix(radiance,seen,hold);
      }
    }
    #endif
    float cosine=saturate(dot(geometryNormal,geometryViewDir)),fresnel=.02+.98*pow(1.-cosine,5.)/(1.+wSpread*3.);
    if (!gl_FrontFacing) fresnel=.12;
    fresnel*=(1.-wFoam)*(1.-wMat*.85);
    vec3 gleam=radiance*fresnel+reflectedLight.directSpecular*(1.-wFoam);
    vec3 scatter=reflectedLight.directDiffuse+amb*diffuseColor.rgb;
    float haze=1.;
    #if !defined(FAR_WATER) && !defined(DEEP_WATER)
      int code=int(clamp(wBody.z+.5,0.,9.));
      float off=-wBody.y,beach=wMove.w;
      float slant=sqrt(1.-.56*(1.-cosine*cosine));
      haze=1.-exp(-wExtinct[code]*max(0.,wBody.x)*(.55+.75/slant));
      haze=max(haze,max(smoothstep(17.,27.,off),max(wFoam,wMat*.96)));
      float edge=smoothstep(.0,.075,wBody.x);
      if (beach>.02) {
        // Swash: a thin sheet that climbs the sand and slides back.
        vec2 p=vGround.xz;
        float lag=wT(p/37.,37.).z*5.,run=1.6+1.9*sin(time*.97+lag)+.9*sin(time*.41+lag*2.);
        float sheet=smoothstep(0.,.8,run+off);
        float lip=smoothstep(.55,.12,abs(run+off-.3))*smoothstep(.36,.6,wT(p/1.3+time*.015,1.3).z*.45+wT(p/4.7,4.7).z*.35+wT(wRot(p,.6,.8)/.6,.6).z*.2);
        edge=max(edge,sheet*beach*smoothstep(-8.6,-6.,off));
        wFoam=max(wFoam,lip*beach*.8);
        haze=max(haze,lip*beach*.7);
        scatter=mix(scatter,(reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.01))+amb)*vec3(.74,.77,.78),lip*beach*.8);
      }
      float cover=(1.-(1.-fresnel)*(1.-haze));
      diffuseColor.a=cover*edge;
      wSlack=max(cover,.02);
    #else
      wSlack=1.;
    #endif
    // Reflection sits on the surface whatever shows through it.
    totalWater=(gleam+scatter*haze*(1.-fresnel))/wSlack;
    if (wIce>0.) {
      // Black ice where it is new, grey where it is old and white where snow lies on it; it holds the sky dully.
      vec2 p=vGround.xz;
      float crack=1.-smoothstep(.0,.035,abs(snNoise(p*.35)-.5))*(1.-smoothstep(.1,1.,length(fwidth(p))));
      vec3 albedo=mix(vec3(.045,.06,.07),vec3(.2,.23,.25),smoothstep(.3,.8,snNoise(p*.05)))*mix(.7,1.,crack);
      albedo=mix(albedo,snowTone(p,.04),wIceSnow);
      vec3 sunLit=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.002));
      vec3 iceLit=albedo*(sunLit+amb)+radiance*mix(.06,.01,wIceSnow);
      totalWater=mix(totalWater,iceLit,wIce);
      #if !defined(FAR_WATER) && !defined(DEEP_WATER)
      diffuseColor.a=mix(diffuseColor.a,1.,wIce);
      wSlack=1.;
      #endif
    }
  }
`;function jc(e,{far:t=!1,deep:o=!1,mirror:a=!1}={}){const s=new Uo({color:"#ffffff",roughness:.07,metalness:0,envMapIntensity:1,transparent:!t&&!o,side:ht}),r={time:e,uAnchor:hn,...Ad(),...a?Xa:{}};return a&&(s.defines={...s.defines,WATER_MIRROR:""}),t&&(s.defines={...s.defines,FAR_WATER:""}),o&&(s.defines={...s.defines,DEEP_WATER:""}),s.onBeforeCompile=n=>{Object.assign(n.uniforms,r),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
      varying vec3 vGround;
      #ifndef FAR_WATER
      attribute vec4 aBody,aMotion,aRimA,aRimB;
      varying vec4 vBody,vMotion,vRimA,vRimB;
      #endif
      attribute vec4 aTone;varying vec4 vTone;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
      vGround=(modelMatrix*vec4(transformed,1.)).xyz;
      vTone=vec4(aTone.x*2.,aTone.yzw);
      #ifndef FAR_WATER
      vBody=aBody;vMotion=aMotion;vRimA=aRimA;vRimB=aRimB;
      #endif`),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
${Cd}`).replace("#include <normal_fragment_maps>",Dd).replace("#include <roughnessmap_fragment>","float roughnessFactor=roughness;").replace("#include <lights_physical_fragment>","").replace("#include <lights_fragment_begin>",Ed).replace("#include <lights_fragment_maps>","").replace("#include <lights_fragment_end>",`vec3 totalWater;
${Td}`).replace("#include <opaque_fragment>",`outgoingLight=totalWater;
#include <opaque_fragment>`)},s.customProgramCacheKey=()=>`water${t?"-far":o?"-deep":""}${a?"-mirror":""}`,s.name=t?"water.far":o?"water.deep":"water",s.userData.far=t?null:()=>jc(e,{far:!0}),s}const kd=.003;function Fv({renderer:e,scene:t,camera:o,world:a,skip:s=()=>[],scale:r=.5,reach:n=700}){const i=new Re,l=new At(4,4,{type:ba,samples:2}),c=new t1,f=new Vf,h=new fe(0,1,0),d=new fe,u=new at,p=new at,g=new fe,v=new fe,m=new je().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);let b=null,y=0;Xa.mirror.value=l.texture;function w(){o.getWorldDirection(g);const C=Math.hypot(g.x,g.z)||1;for(const M of[0,6,14,28,50,85,130,190])for(const S of M?[0,.35,-.35]:[0]){const A=Math.cos(S),B=Math.sin(S),E=(g.x*A-g.z*B)/C,L=(g.x*B+g.z*A)/C,N=a.waterAt?.(o.position.x+E*M,o.position.z+L*M);if(N&&!N.pool)return N.y}return null}return{target:l,update(){--y<0&&(y=12,b=w());const C=b!==null&&o.position.y>b+.15&&o.position.y<b+90;if(Xa.mirrorOn.value=C?1:0,!C)return;e.getDrawingBufferSize(i);const M=Math.max(4,Math.round(i.x*r)),S=Math.max(4,Math.round(i.y*r));(l.width!==M||l.height!==S)&&l.setSize(M,S);const A=o.position;c.copy(o,!1),c.far=n,c.position.set(A.x,2*b-A.y,A.z),o.getWorldDirection(v),v.y=-v.y,c.up.set(0,1,0).applyQuaternion(o.quaternion),c.up.y=-c.up.y,c.up.negate(),c.lookAt(d.copy(c.position).add(v)),c.updateMatrixWorld(),c.updateProjectionMatrix(),Xa.mirrorMatrix.value.copy(m).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse),Xa.mirrorY.value=b,f.setFromNormalAndCoplanarPoint(h,d.set(A.x,b,A.z)).applyMatrix4(c.matrixWorldInverse),p.set(f.normal.x,f.normal.y,f.normal.z,f.constant);const B=c.projectionMatrix.elements;u.set((Math.sign(p.x)+B[8])/B[0],(Math.sign(p.y)+B[9])/B[5],-1,(1+B[10])/B[14]),p.multiplyScalar(2/p.dot(u)),B[2]=p.x,B[6]=p.y,B[10]=p.z+1-kd,B[14]=p.w;const E=[],L=R=>{R?.visible&&(R.visible=!1,E.push(R))};for(const R of s())L(R);t.traverse(R=>{R.isMesh&&R.visible&&/^water(\.|$)/.test(R.material.name??"")&&L(R)});const N=e.shadowMap.autoUpdate,z=e.getRenderTarget();e.shadowMap.autoUpdate=!1,Xa.mirrorOn.value=0,e.setRenderTarget(l),e.clear(),e.render(t,c),e.setRenderTarget(z),e.shadowMap.autoUpdate=N,Xa.mirrorOn.value=1;for(const R of E)R.visible=!0},dispose(){Xa.mirrorOn.value=0,l.dispose()}}}const ze=0,pe=1,ae=2,Ot=3,Xe=4,Xt=5,ar=6,_o=7,H0=8,Os=e=>new fe(...e),Y1=new fe(0,1,0),Rd=e=>typeof e=="string"?{c:e}:e;class ho{constructor(){this.parts=[]}add(t,o){const{c:a="#ffffff",s=0,m:r=ze}=Rd(o),n=new Nt(a),i=t.attributes.position.count,l=new Float32Array(i*3),c=new Float32Array(i*2);for(let f=0;f<i;f++)l[f*3]=n.r,l[f*3+1]=n.g,l[f*3+2]=n.b,c[f*2]=s,c[f*2+1]=r;for(const f of Object.keys(t.attributes))f!=="position"&&f!=="normal"&&t.deleteAttribute(f);return t.attributes.normal||t.computeVertexNormals(),t.setAttribute("color",new Oe(l,3)),t.setAttribute("uv",new Oe(c,2)),t.index||t.setIndex([...Array(i).keys()]),this.parts.push(t),this}place(t,o=0,a=0,s=0,r=0,n=0,i=0){return t.applyMatrix4(new je().compose(new fe(o,a,s),new ks().setFromEuler(new Mi(r,n,i)),new fe(1,1,1)))}box(t,o,a,s,r,n,i,{rx:l=0,ry:c=0,rz:f=0}={}){return this.add(this.place(new vr(t,o,a),s,r,n,l,c,f),i)}post(t,o,a,s,r,n,i=8,l=r){return this.add(this.place(new Ht(l,r,s,i),t,o+s/2,a),n)}disc(t,o,a,s,r,n=20){return this.add(this.place(new ns(s,n),t,o,a,-Math.PI/2),r)}ball(t,o,a,s,r,n=8,i=6,l=1){const c=new Es(s,n,i);return c.scale(1,l,1),this.add(this.place(c,t,o,a),r)}bar(t,o,a,s,r=6,n=!1){const i=Os(t),l=Os(o),c=l.clone().sub(i),f=c.length(),h=new Ht(a,a,f,r,1,!n);return h.applyMatrix4(new je().compose(i.add(l).multiplyScalar(.5),new ks().setFromUnitVectors(Y1,c.divideScalar(f)),new fe(1,1,1))),this.add(h,s)}beam(t,o,a,s,r){const n=Os(t),i=Os(o),l=i.clone().sub(n),c=l.length(),f=l.clone().divideScalar(c),h=new fe().crossVectors(Y1,f);h.lengthSq()<1e-6&&h.set(1,0,0),h.normalize();const d=new fe().crossVectors(f,h),u=new vr(a,s,c);return u.applyMatrix4(new je().makeBasis(h,d,f).setPosition(n.add(i).multiplyScalar(.5))),this.add(u,r)}tube(t,o,a,{n:s=6,steps:r=t.length*3,closed:n=!1}={}){return this.add(new Ic(new Pc(t.map(Os),n),r,o,s,n),a)}torus(t,o,a,s,r,n,{n:i=6,m:l=20,flat:c=!0}={}){return this.add(this.place(new nr(s,r,i,l),t,o,a,c?Math.PI/2:0),n)}lathe(t,o,a=16,s=0,r=0,n=0){return this.add(this.place(new nn(t.map(i=>new Re(...i)),a),s,r,n),o)}plate(t,o,a,s,r,n,{holes:i=[],ry:l=0,rx:c=0}={}){const f=new zc(t.map(d=>new Re(...d)));for(const d of i)f.holes.push(new jf(d.map(u=>new Re(...u))));const h=new qf(f,{depth:o,bevelEnabled:!1,curveSegments:8});return h.translate(0,0,-o/2),this.add(this.place(h,a,s,r,c,l),n)}sheet(t,o,a,{inner:s=null}={}){const r=t.length,n=t[0].length,i=(f,h)=>Os(t[Math.max(0,Math.min(r-1,f))][Math.max(0,Math.min(n-1,h))]),l=(f,h)=>{const d=i(f+1,h).sub(i(f-1,h)),u=i(f,h+1).sub(i(f,h-1)),p=new fe().crossVectors(u,d);if(p.lengthSq()<1e-9){const g=f<r/2?f+1:f-1;p.crossVectors(i(g,h+1).sub(i(g,h-1)),i(g+1,h).sub(i(g-1,h)))}return p.normalize()},c=f=>{const h=[],d=[],u=[];for(let g=0;g<r;g++)for(let v=0;v<n;v++){const m=l(g,v),b=i(g,v);f&&b.addScaledVector(m,-o),h.push(b.x,b.y,b.z),d.push(...f?[-m.x,-m.y,-m.z]:[m.x,m.y,m.z])}for(let g=0;g+1<r;g++)for(let v=0;v+1<n;v++){const m=g*n+v,b=m+1,y=m+n,w=y+1;u.push(...f?[m,y,b,b,y,w]:[m,b,y,b,w,y])}const p=new lt;return p.setAttribute("position",new Je(h,3)),p.setAttribute("normal",new Je(d,3)),p.setIndex(u),p};return this.add(c(!1),s??a),this.add(c(!0),a),this}build(){const t=n1(this.parts);return t.computeBoundingSphere(),this.parts=[],t}}const K1=[.8,.45],Bd=`
vec3 flagWave(vec3 p,float yaw,float t){
  float r=max(p.x,0.);
  if (r<=0.) return p;
  // Turn the cloth about its pole so it streams downwind, whatever way the piece was set.
  float th=atan(-${K1[1].toFixed(3)},${K1[0].toFixed(3)})-yaw,c=cos(th),s=sin(th);
  vec3 q=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);
  float phase=yaw*3.7,g=.75+.25*sin(t*.7+phase);
  float wave=sin(t*7.3-r*9.+phase)*.55+sin(t*11.1-r*14.+phase*1.3)*.25;
  q+=vec3(s,0.,c)*wave*r*.16*g;
  q.y-=r*r*.06*(1.-g);
  return q;
}`,Id=`
float kHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float kNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kHash(i),kHash(i+vec2(1,0)),f.x),mix(kHash(i+vec2(0,1)),kHash(i+vec2(1,1)),f.x),f.y);}
// Coverage of a stroke of half width w at distance d, never thinner than a pixel: it pales instead.
float kInk(float d,float w,float px){float e=max(w,px*.7);return clamp((e-abs(d))/max(px,1e-4)+.5,0.,1.)*min(1.,w/e);}
float kBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
`;function Pd(){const e=new Uo({roughness:.15,metalness:0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),t={uIce:Ye.uIce,uSnow:Ye.uSnow};return e.onBeforeCompile=o=>{Object.assign(o.uniforms,t),o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 aRink;uniform float uIce;varying vec4 vRink;varying vec2 vLocal;varying vec3 vAt;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        vRink=aRink;vLocal=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;
        // Ice thickens as it freezes; with none at all there is nothing to draw.
        transformed.y+=uIce*.04;
        if (uIce<.002) transformed=vec3(0.,-1e5,0.);`),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
${Id}
uniform float uIce,uSnow;varying vec4 vRink;varying vec2 vLocal;varying vec3 vAt;`).replace("#include <color_fragment>",`
      float kRough=.14;
      {
        vec2 q=vLocal,w=vAt.xz;
        float px=max(length(fwidth(q)),1e-4),hu=vRink.x,hv=vRink.y,rr=vRink.z,code=floor(vRink.w+.001),seed=fract(vRink.w);
        float pond=step(3.5,code),lines=code-4.*pond;
        float edge=-kBox(q,vec2(hu,hv),rr);
        // Freezes from the edges in, in patches; a pond freezes last in its middle.
        float n=kNoise(w*.17+seed*13.)*.6+kNoise(w*.6)*.25+.15*clamp(1.-edge/8.,0.,1.);
        if (uIce*1.25-.12<n+.02*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;
        // Ice over a pale floor: grey blue, clouded by scratches; snow dust thickest against the boards.
        vec3 ice=vec3(.44,.52,.57);
        float scratch=kNoise(vec2(dot(w,vec2(.8,.6))*1.3,dot(w,vec2(-.6,.8))*9.))*.5+kNoise(w*2.7)*.5;
        scratch=mix(scratch,.5,smoothstep(.04,.2,px));
        ice=mix(ice,vec3(.66,.71,.74),scratch*.45);
        kRough=mix(.06,.32,scratch);
        if (lines>.5 && pond<.5) {
          float k=min(1.,hu/30.5),goal=hu-3.35*k,blue=7.62*k,face=goal-6.1*k,dot2=6.7*min(1.,hv/12.95),R=4.57*min(1.,hv/12.95);
          vec3 red=vec3(.42,.035,.03),navy=vec3(.03,.08,.3);
          float au=abs(q.x),av=abs(q.y);
          float r=kInk(q.x,.15,px)*mix(1.,.55,step(.5,fract(q.y*.5))*step(1.5,lines));   // centre line, dashed on a full sheet
          r=max(r,kInk(au-goal,.025,px)*step(av,hv-1.));
          float b=kInk(au-blue,.15,px)*step(1.5,lines);
          // Circles: centre in blue, end zones in red with their hash marks, the dots between.
          b=max(b,kInk(length(q)-R,.025,px)*step(1.5,lines));
          vec2 c=vec2(au-face,av-dot2);
          r=max(r,kInk(length(c)-R,.025,px)*step(1.5,lines));
          r=max(r,(1.-smoothstep(.3-px,.3+px,length(c)))*step(1.5,lines));
          r=max(r,(1.-smoothstep(.3-px,.3+px,length(vec2(au-(blue-1.5),av-dot2))))*step(1.5,lines));
          // Goal crease: a light blue half disc on the goal line, ringed red.
          vec2 g=vec2(goal-au,q.y);
          float crease=step(0.,g.x)*(1.-smoothstep(1.83-px,1.83+px,length(g)));
          ice=mix(ice,vec3(.22,.38,.62),crease*.7);
          r=max(r,kInk(length(g)-1.83,.025,px)*step(0.,g.x));
          ice=mix(ice,navy,b*.9);ice=mix(ice,red,r*.9);
        }
        // The sheet is cleared: snow lies only in a drift against the boards and as a little dust where skates threw it.
        float dust=uSnow*(.04+.75*(1.-smoothstep(0.,1.2,edge)))*(.6+.6*kNoise(w*1.9));
        ice=mix(ice,vec3(.78,.81,.86),clamp(dust,0.,.9));
        kRough=mix(kRough,.8,clamp(dust,0.,1.));
        diffuseColor.rgb=ice;
      }`).replace("#include <roughnessmap_fragment>","float roughnessFactor=kRough;")},e.customProgramCacheKey=()=>"rec-rink",e.name="rink",e}const zd=`
float rHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x),mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x),f.y);}
float rFbm(vec2 p){return rNoise(p)*.55+rNoise(p*2.17+5.2)*.3+rNoise(p*4.6+1.7)*.15;}
float rBand(float x,float a,float b,float w){w=max(w,1e-5);return clamp((x-a)/w+.5,0.,1.)-clamp((x-b)/w+.5,0.,1.);}
// Filtered line of relative width t at each integer; fades to its mean when too small to see.
float rLine(float x,float t,float w){float s=fract(x+.5)-.5;return mix(rBand(s,-t*.5,t*.5,w),t,smoothstep(.35,.8,w));}
// Fine grain that disappears before it can shimmer.
float rFine(vec2 p,float px){return px>.5?.5:mix(rNoise(p),.5,smoothstep(.22,.5,px));}
`,Ld=()=>{const e=[];for(const t of O0)for(const o of t)e.push(new fe(...Lt(o)));return e};function Tr(e,t,{vertexPars:o="",vertex:a="",pars:s="",color:r="",rough:n="",uniforms:i={}}){e.onBeforeCompile=c=>{Object.assign(c.uniforms,i),c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
${o}`).replace("#include <begin_vertex>",`#include <begin_vertex>
${a}`),c.fragmentShader=c.fragmentShader.replace("#include <common>",`#include <common>
${zd}
${s}
float gRough=.8,gMetal=0.;vec3 gBump=vec3(0.),gGlow=vec3(0.);`).replace("#include <color_fragment>",r).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRough;").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gGlow;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMetal;").replace("#include <normal_fragment_maps>","normal=normalize(normal+(viewMatrix*vec4(gBump,0.)).xyz);")},e.customProgramCacheKey=()=>"rec-"+t,e.name=t;const l={piece:"thing",build:"thing",surface:"land",paint:"marks"}[t];return l?Ho(e,l):e}function qc(){const e={uScheme:{value:Ld()},uNight:Ye.uNight,uTime:Ye.uTime};return Tr(new Uo({vertexColors:!0}),"piece",{uniforms:e,vertexPars:`attribute vec2 aVariant;uniform vec3 uScheme[${O0.length*6}];uniform float uTime;varying vec3 vTone;varying float vClass;varying vec3 vLocal;
${Bd}`,vertex:`
      vTone=color;vClass=uv.y;vLocal=position;
      #ifdef USE_INSTANCING
      if (uv.y>7.5) transformed=flagWave(transformed,atan(-instanceMatrix[0].z,instanceMatrix[0].x),uTime);
      #endif
      if (uv.x>.5) vTone=uScheme[int(clamp(aVariant.x,0.,${O0.length-1}.)+.5)*6+int(uv.x-.5)];
      #ifdef USE_INSTANCING_COLOR
      vTone*=instanceColor;
      #endif`,pars:"varying vec3 vTone;varying float vClass;varying vec3 vLocal;uniform float uNight;",color:`
      {
        float px=fwidth(vLocal.x)+fwidth(vLocal.y)+fwidth(vLocal.z);
        float broad=rNoise(vLocal.xz*2.1+vLocal.y*1.7);
        vec3 c=mix(vTone,vec3(dot(vTone,vec3(.3,.6,.1))),.12)*(.93+.14*broad)*.74;
        if (vClass<.5) {gRough=.62;}
        else if (vClass<1.5) {gRough=.42;gMetal=.35;}
        else if (vClass<2.5) {gRough=.36;c*=.97+.06*broad;}
        else if (vClass<3.5) {
          float g=rFine(vec2((vLocal.x+vLocal.z)*3.,vLocal.y*70.+vLocal.x*40.*step(abs(vLocal.y),-1.)),px*40.);
          float b=rFine(vec2(vLocal.x*55.,vLocal.z*55.+vLocal.y*3.),px*40.);
          c*=.84+.18*g+.14*b;gRough=.86;
        }
        else if (vClass<4.5) {gRough=.9;}
        else if (vClass<5.5) {c*=.86+.28*rFine(vLocal.xz*31.+vLocal.y*23.,px*22.);gRough=.94;}
        else if (vClass<6.5) {gRough=.8;}
        else if (vClass<7.5) {gRough=.25;gGlow=vTone*uNight*vec3(3.4,3.2,2.8);}  // lamp glass
        else {gRough=.9;}                                                    // flag cloth
        // Contact grime just above the ground.
        c*=mix(.72,1.,smoothstep(-.02,.22,vLocal.y));
        diffuseColor.rgb=c;
      }`})}function Yc({instanced:e=!1}={}){const t=new Uo({transparent:!0,depthWrite:!1,side:ht,vertexColors:!1});return Tr(t,e?"fabric-i":"fabric",{vertexPars:e?"attribute vec2 aVariant;varying vec3 vNet;":"attribute float aPattern;varying vec3 vNet,vNetAt,vNetN;varying float vFar;",vertex:e?`
      { vec3 sx=vec3(instanceMatrix[0].xyz),sy=vec3(instanceMatrix[1].xyz);
        vNet=vec3(uv.x*length(sx),uv.y*length(sy),floor(aVariant.x+.5)); }`:`
      vNet=vec3(uv,aPattern);vNetAt=(modelMatrix*vec4(position,1.)).xyz;vNetN=normalize(mat3(modelMatrix)*objectNormal);
      float far=distance(vNetAt,cameraPosition);
      // Range netting stands forty metres tall and is seen from as far as the tiles go.
      vFar=aPattern>6.5?1.-smoothstep(1900.,2600.,far):1.-smoothstep(255.,355.,far);`,pars:"varying vec3 vNet;"+(e?"":"varying vec3 vNetAt,vNetN;varying float vFar;"),color:`
      {
        float kind=floor(vNet.z+.5);
        vec2 p=vNet.xy;
        float cell=kind<.5?.055:kind<1.5?.045:kind<2.5?.12:kind<3.5?.018:kind<4.5?.06:kind<5.5?.02:kind<6.5?.115:.028;
        float wire=kind<.5?.1:kind<1.5?.16:kind<2.5?.045:kind<3.5?.2:kind<4.5?.08:kind<5.5?.5:kind<6.5?.15:.1;
        vec2 q=kind<.5?vec2(p.x+p.y,p.x-p.y)*.7071/cell:p/cell;
        vec2 w=fwidth(q);
        float a=1.-(1.-rLine(q.x,wire,w.x))*(1.-rLine(q.y,wire,w.y));
        vec3 tone=kind<.5?vec3(.42,.44,.45):kind<1.5?vec3(.02):kind<2.5?vec3(.85):kind<3.5?vec3(.025):kind<4.5?vec3(.03):kind<5.5?vec3(.02,.07,.045):kind<6.5?vec3(.012):vec3(.055,.058,.055);
        if (kind>6.5) {
          // Range netting: inch-square knotted mesh of dark twine, a heavier rope every 6 m up it. Seen along its length the
          // strands close up (a pane seen at a slant covers more), so a net reads as dark mesh near and as a haze far off.
          vec2 r=p/vec2(30.,6.1),rw=fwidth(r);
          a=max(a,max(rLine(r.x,.0008,rw.x),rLine(r.y,.004,rw.y)));
          ${e?"":"float c=abs(dot(normalize(cameraPosition-vNetAt),normalize(vNetN)));a=1.-pow(1.-a,1./max(c,.4));"}
          a=min(a,.48);
        }
        else if (kind>5.5) a=rLine(q.x,wire,w.x); else if (kind>4.5) a=.9;
        gRough=kind>6.5?.95:.55;gMetal=kind<.5?.4:0.;
        diffuseColor=vec4(tone,a${e?"":"*vFar"});
      }`})}function Kc(){return Tr(new Uo({vertexColors:!0}),"build",{uniforms:{uSnow:Ye.uSnow,uIce:Ye.uIce,uNight:Ye.uNight},vertexPars:"attribute vec2 aBuild;uniform float uSnow,uIce;varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;",vertex:"vTone=color*color;vUvM=uv;vBuild=aBuild;if (aBuild.x>11.5) {float k=smoothstep(.04,.55,min(uSnow,uIce*1.4));transformed.y-=2.2*(1.-k);}vAt=(modelMatrix*vec4(transformed,1.)).xyz;",pars:"varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;uniform float uNight;",color:`
      {
        if (vBuild.y>0.) {
          float k=1.-smoothstep(vBuild.y*.72,vBuild.y,distance(vAt,cameraPosition));
          if (k<1. && k<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard;
        }
        float code=floor(vBuild.x+.5);
        vec2 p=vUvM;
        float px=max(fwidth(p.x),fwidth(p.y));
        vec3 c=vTone*(.94+.12*rNoise(p*.8+vAt.xz*.21));
        gRough=.7;
        if (code<.5) {}
        else if (code<1.5) {                               // vertical boards
          float b=p.x/.14;
          float id=floor(b),gap=rLine(b,.07,fwidth(b));
          c*=.82+.3*rHash(vec2(id,7.));
          c*=.88+.24*rFine(vec2(p.x*60.,p.y*2.2),px*45.);
          c*=1.-.62*gap;
          c*=mix(.72,1.,smoothstep(0.,.35,p.y));
          gRough=.9;
        } else if (code<2.5) {                             // concrete block
          vec2 q=p/vec2(.4,.2);
          q.x+=.5*mod(floor(q.y),2.);
          vec2 w=fwidth(q);
          float joint=max(rLine(q.x,.03,w.x),rLine(q.y,.06,w.y));
          c*=.93+.14*rHash(floor(q));
          c*=.93+.14*rFine(p*34.,px*28.);
          c*=1.-.3*joint;
          gRough=.95;
        } else if (code<3.5) {                             // vinyl: wide boards, smooth
          float b=p.x/.19;
          c*=1.-.28*rLine(b,.05,fwidth(b));
          gRough=.42;
        } else if (code<4.5) {gRough=.4;gMetal=.45;}       // galvanised
        else if (code<5.5) {                               // stone or concrete edge
          c*=.86+.28*rFine(p*26.,px*22.);
          c*=1.-.3*rLine(p.x/.6,.02,fwidth(p.x/.6));
          gRough=.85;
        } else if (code<6.5) {                             // planks running along uv.y, joints along x
          float b=p.x/.145;
          c*=.8+.34*rHash(vec2(floor(b),3.));
          c*=.88+.24*rFine(vec2(p.x*55.,p.y*2.4),px*40.);
          c*=1.-.7*rLine(b,.06,fwidth(b));
          gRough=.85;
        } else if (code<7.5) {                             // waterline tile
          vec2 q=p/.15,w=fwidth(q);
          c*=.8+.4*rHash(floor(q));
          c=mix(c,vec3(.55,.6,.6),max(rLine(q.x,.06,w.x),rLine(q.y,.06,w.y))*.7);
          gRough=.2;
        } else if (code<8.5) {                             // rough timber
          c*=.8+.35*rFine(vec2(p.x*3.,p.y*60.),px*45.);
          gRough=.92;
        } else if (code>12.5) {                            // lamp panel, sign face: lit after dark
          gRough=.35;gGlow=vTone*uNight*2.6;
        } else if (code>11.5) {                            // banked snow
          c=vec3(.78,.81,.86)*(.86+.2*rFine(vAt.xz*9.,px*9.))*(.92+.1*rNoise(vAt.xz*.8));
          gRough=.95;
        } else if (code>10.5) {                            // dasher boards: panel seams, puck marks low down
          c*=1.-.45*rLine(p.x/2.44,.006,fwidth(p.x/2.44));
          float puck=smoothstep(.62,.8,rNoise(vec2(p.x*3.1,p.y*7.)))*smoothstep(.85,.25,p.y)*smoothstep(.12,.3,px*0.+p.y);
          c*=1.-.35*puck*smoothstep(.08,.02,px);
          gRough=.45;
        } else if (code>9.5) {                             // clipped turf
          c*=.72+.5*rFine(vAt.xz*38.,px*38.);c*=.82+.34*rFbm(vAt.xz*1.6);
          gRough=.97;
        } else {                                           // stucco
          c*=.93+.14*rFine(p*24.,px*20.);
          gRough=.95;
        }
        diffuseColor.rgb=c;
      }`})}function Fd(){return Tr(new Uo({vertexColors:!0,roughness:1}),"surface",{vertexPars:"varying vec3 vTone,vAt;varying vec2 vKind;",vertex:"vTone=color*color;vKind=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;",pars:"varying vec3 vTone,vAt;varying vec2 vKind;",color:`
      {
        vec2 w=vAt.xz;
        float px=max(sqrt(length(dFdx(w))*length(dFdy(w)))*1.3,1e-4),code=floor(vKind.x+.5);
        float broad=rFbm(w*.13+vKind.y),mid=rFbm(w*.9+vKind.y);
        vec3 c=vTone;
        gRough=.9;
        if (code<0.) {                                    // curb ramp: ten rows of flat-topped domes per 61 cm module
          vec2 panel=vec2(-1.-vKind.x,vKind.y),cell=panel/.061;
          vec2 d=(fract(cell)-.5)*.061,fw=fwidth(panel);
          float r=length(d),aa=max(.0005,.5*max(fw.x,fw.y)),fade=1.-smoothstep(.006,.017,aa);
          float top=1.-smoothstep(.006-aa,.006+aa,r),base=1.-smoothstep(.013-aa,.013+aa,r);
          float rim=1.-smoothstep(.017-aa,.017+aa,r);
          vec2 q=panel/.61;
          float joint=max(rLine(q.x,.012,fwidth(q.x)),rLine(q.y,.012,fwidth(q.y)));
          c*=(.92+.1*mid)*(1.-.58*joint)*(1.+fade*(.17*top-.14*(base-top)-.42*(rim-base)));
          // Rotate the radial slope into the walk's world frame using the local UV gradients.
          vec2 dx=dFdx(w),dy=dFdy(w),g=vec2(dot(d,dFdx(panel)),dot(d,dFdy(panel)));
          float det=dx.x*dy.y-dx.y*dy.x;
          vec2 radial=vec2(g.x*dy.y-g.y*dx.y,g.y*dx.x-g.x*dy.x)*sign(det)/max(abs(det),1e-10);
          gBump=vec3(radial.x,0.,radial.y)*(.7*fade*(base-top)/max(r,.001));
          gRough=.73-.22*top*fade;
        } else if (code<.5) {                             // acrylic court
          c*=.92+.14*broad;c*=.95+.1*rFine(w*46.,px*46.);
          c*=1.-.1*smoothstep(.62,.8,mid)*broad;
          gRough=.82;
        } else if (code<1.5) {                            // asphalt
          c*=.84+.26*broad;c*=.8+.4*rFine(w*55.,px*55.);
          float crack=smoothstep(.02,.0,abs(rFbm(w*.23+9.)-.5))*smoothstep(.3,.02,px);
          c*=1.-.35*crack;
        } else if (code<2.5) {                            // concrete, 1.5 m joints
          vec2 q=w/1.5,f=fwidth(q);
          c*=.9+.16*broad;c*=.95+.1*rFine(w*38.,px*38.);
          c*=1.-.35*max(rLine(q.x,.012,f.x),rLine(q.y,.012,f.y));
        } else if (code<3.5) {                            // pavers
          vec2 q=w/vec2(.3,.15);q.x+=.5*mod(floor(q.y),2.);
          vec2 f=fwidth(q);float fade=smoothstep(.9,.3,max(f.x,f.y));
          c*=mix(1.,.82+.36*rHash(floor(q)),fade);
          c*=1.-.45*max(rLine(q.x,.05,f.x),rLine(q.y,.08,f.y));
          c*=.92+.14*broad;
        } else if (code<4.5) {                            // brick
          vec2 q=w/vec2(.21,.105);q.x+=.5*mod(floor(q.y),2.);
          vec2 f=fwidth(q);float fade=smoothstep(.9,.3,max(f.x,f.y));
          c*=mix(1.,.78+.44*rHash(floor(q)),fade);
          c=mix(c,vec3(.3,.28,.25),max(rLine(q.x,.06,f.x),rLine(q.y,.1,f.y))*.7);
        } else if (code<5.5) {                            // flagstone
          vec2 q=w*1.35,id=floor(q),best=vec2(9.);vec2 pick=id;
          for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++) {
            vec2 g=id+vec2(float(i),float(j)),o=g+.15+.7*vec2(rHash(g),rHash(g+17.3));
            float d=distance(q,o);
            if (d<best.x) {best.y=best.x;best.x=d;pick=g;} else best.y=min(best.y,d);
          }
          float far=smoothstep(.12,.5,px);
          c*=mix(.8+.4*rHash(pick),1.,far);
          c*=1.-.5*(1.-smoothstep(.03,.07,best.y-best.x))*(1.-far);
        } else if (code<6.5) {                            // raked soil
          c*=.88+.2*broad;c*=.9+.2*mid;c*=.86+.28*rFine(w*42.,px*42.);c*=.93+.14*rFine(w*8.,px*8.);
          gRough=.97;
        } else if (code<7.5) {                            // wood chips
          mat2 m=mat2(.82,-.57,.57,.82);
          float a=rFine(w*vec2(44.,15.),px*40.),b=rFine(m*w*vec2(14.,41.),px*38.),d=rFine(m*m*w*vec2(36.,17.)+7.,px*34.),e=rFine(w*6.3,px*7.);
          float top=max(a,max(b,d));
          c*=.42+.78*top+.22*e;c*=.84+.3*mid;
          gRough=1.;gBump=vec3(a-b,0.,b-d)*.55*smoothstep(.05,.008,px);
        } else if (code<8.5) {                            // poured rubber
          float s=rFine(w*95.,px*95.);
          c*=.9+.12*broad;c*=.84+.32*s;c*=.94+.1*rFine(w*7.,px*7.);
          gRough=.92;
        } else if (code<9.5) {                            // sand
          c*=.9+.16*broad;c*=.9+.2*rFine(w*52.,px*52.);c*=.92+.14*rFine(w*9.,px*9.);
          gBump=vec3(rFbm(w*4.)-.5,0.,rFbm(w*4.+31.)-.5)*.35*smoothstep(.12,.02,px);
          gRough=1.;
        } else if (code<10.5) {                           // synthetic turf
          c*=.9+.16*mid;c*=.7+.6*rFine(w*70.,px*70.);c*=.9+.2*rFine(w*13.,px*13.);
        } else if (code<11.5) {                           // mown grass
          c*=.88+.2*broad;c*=.8+.4*rFine(w*34.,px*34.);c*=.92+.14*mid;
        } else if (code<12.5) {                           // gravel
          float s=rFine(w*30.,px*30.);
          c*=.68+.6*s;c*=.9+.16*broad;gRough=1.;
        } else if (code<13.5) {                           // deck boards
          // Boards lie across the way a walk runs, where that is given.
          float way=abs(vKind.y-.4)<.002?1.5708:vKind.y,b=dot(w,vec2(cos(way),sin(way)))/.145;
          c*=.82+.32*rHash(vec2(floor(b),3.))*smoothstep(1.,.3,fwidth(b))+.16*smoothstep(.3,1.,fwidth(b));
          c*=1.-.6*rLine(b,.06,fwidth(b));
        } else if (code<14.5) {c*=.95+.1*mid;gRough=.3;}
        else {                                            // close-mown turf, striped along its own direction
          vec2 dir=vec2(cos(vKind.y),sin(vKind.y)),across=vec2(-dir.y,dir.x);
          float width=code<15.5?5.2:code<16.5?1.5:2.1,u=dot(w,across)/width,fade=smoothstep(.9,.25,fwidth(u));
          float s=smoothstep(-.12,.12,abs(fract(u)-.5)-.25)*2.-1.;
          if (code>15.5 && code<16.5) {float t=dot(w,dir)/width;s=(s+(smoothstep(-.12,.12,abs(fract(t)-.5)-.25)*2.-1.))*.5;}
          c*=1.+s*fade*(code<15.5?.085:.06);
          float blade=rFine(w*(code<15.5?46.:88.),px*(code<15.5?46.:88.));
          c*=.9+.2*blade;c*=.91+.12*broad;c*=.95+.1*mid;
          gRough=.95;
        }
        diffuseColor.rgb=c;
      }`})}function Nd(){return Tr(new Uo({vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),"paint",{vertexPars:"attribute vec3 aSide;varying vec3 vTone,vAt;varying float vWear,vCover,vSoft;",vertex:`
      vTone=color*color;vWear=uv.x;vAt=(modelMatrix*vec4(position,1.)).xyz;vCover=1.;vSoft=uv.y;
      float hw=abs(aSide.z);
      if (hw>0.) {
        float d=distance(vAt,cameraPosition);
        vec3 v=(vAt-cameraPosition)/max(d,.01),s=vec3(aSide.x,0.,aSide.y);
        float seen=length(s-dot(s,v)*v),need=.62*d/(projectionMatrix[1][1]*540.)/max(.07,seen),e=min(max(hw,need),hw*9.);
        transformed+=s*sign(aSide.z)*(e-hw);
        vCover=hw/e*(1.-smoothstep(420.,700.,d));
      }`,pars:"varying vec3 vTone,vAt;varying float vWear,vCover,vSoft;",color:`
      {
        float px=length(fwidth(vAt.xz));
        float n=rFbm(vAt.xz*1.7)*.6+rFine(vAt.xz*37.,px*37.)*.4;
        // Chalk on grass breaks up; court paint barely does. A fixed world pattern, fading to its mean.
        float keep=vWear<=0.?1.:mix(smoothstep(vWear-.25,vWear+.1,n),1.-vWear*.35,smoothstep(.1,.5,px));
        if (vWear>0. && keep<.3) discard;
        diffuseColor=vec4(vTone*(.94+.1*n),vCover);
        // Trodden patches thin out raggedly toward their rim.
        if (vSoft>.001) {float m=rFbm(vAt.xz*2.3);diffuseColor=vec4(vTone*(.8+.4*rFine(vAt.xz*23.,px*23.)),clamp((1.-vSoft)*(.55+.9*m),0.,1.)*(1.-smoothstep(300.,480.,distance(vAt,cameraPosition))));}
        gRough=.85;
      }`})}function Od(e={}){const t={uTime:e.uTime??e.time??{value:0}};return Tr(new Uo({roughness:.06,metalness:0}),"pool",{uniforms:t,vertexPars:"attribute vec4 aLaneFrame;attribute vec4 aLaneSize;varying vec4 vLane;varying vec4 vLaneSize;varying vec3 vAt;varying vec2 vPool;",vertex:"vAt=(modelMatrix*vec4(position,1.)).xyz;vPool=uv;vLane=aLaneFrame;vLaneSize=aLaneSize;",pars:"varying vec3 vAt;varying vec2 vPool;varying vec4 vLane;varying vec4 vLaneSize;uniform float uTime;",color:`
      {
        vec2 w=vAt.xz;
        float t=uTime*.35,px=length(fwidth(w));
        vec2 s=vec2(rNoise(w*1.9+t)+rNoise(w*4.3-t*1.3)*.5,rNoise(w*1.9+37.-t)+rNoise(w*4.3+11.+t*1.2)*.5)-.75;
        s*=smoothstep(.5,.04,px);
        vec3 eye=normalize(vAt-cameraPosition);
        vec3 down=refract(eye,normalize(vec3(s.x*.05,1.,s.y*.05)),.75);
        float depth=mix(.5,vPool.y,smoothstep(0.,3.2,vPool.x));
        vec2 f=w+down.xz/max(.18,-down.y)*depth;
        vec2 q=f/.3,g=fwidth(q);
        float grout=max(rLine(q.x,.05,g.x),rLine(q.y,.05,g.y));
        vec3 tile=vec3(.50,.70,.74)*(.96+.08*rHash(floor(q))*smoothstep(1.,.3,max(g.x,g.y)));
        tile=mix(tile,vec3(.62,.78,.8),grout*.5);
        vec2 axis=vLaneSize.zw,delta=f-w;
        vec2 lane=vLane.xy+vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x))/max(1.,vLaneSize.y));
        if(vLane.w>0. && lane.y>-.48 && lane.y<vLane.w-.52){
          float across=abs(fract(lane.y+.5)-.5);
          float end=vLaneSize.x-abs(lane.x);
          float aa=max(.012,fwidth(lane.y)*.55);
          float stripe=1.-smoothstep(vLane.z*.5-aa,vLane.z*.5+aa,across);
          float tee=(1.-smoothstep(.085,.165,abs(end-1.8)))*(1.-smoothstep(.44,.55,across*vLaneSize.y));
          tile=mix(tile,vec3(.080,.18,.24),.78*max(stripe*smoothstep(1.7,1.9,end),tee));
        }
        float path=depth/max(.2,-down.y)+depth;
        vec3 c=tile*exp(-vec3(.62,.115,.055)*path*1.25);
        // Sun through ripples
        vec2 bend=vec2(rNoise(f*1.3+3.),rNoise(f*1.3+21.))*1.4;
        float k1=abs(rNoise(f*3.1+bend+t)-.5),k2=abs(rNoise(f*3.7-bend-t*1.1+9.)-.5);
        float web=smoothstep(.16,.0,k1)*.6+smoothstep(.13,.0,k2)*.5;
        c*=.96+.17*web*smoothstep(.25,.03,px);
        c*=mix(.62,1.,smoothstep(0.,.35,vPool.x));
        diffuseColor.rgb=c*.95;
        gRough=.07;
        gBump=vec3(s.x,0.,s.y)*.045;
        #if NUM_RECT_AREA_LIGHTS > 7
        {
          // Closed for the season: a cover pulled over, and whatever has fallen on it.
          float shut=rectAreaLights[7].color.x;
          if (shut>.01) {
            vec3 tarp=vec3(.03,.075,.06)*(.85+.3*rFbm(w*.7))*mix(1.,.7,smoothstep(.6,.9,rFbm(w*1.9+4.)));
            float lie=snowCover(snowLie(vAt),snowField(w,px),1.,.4);
            tarp=mix(tarp,snowTone(w,.06),lie);
            diffuseColor.rgb=mix(diffuseColor.rgb,tarp,shut);
            gRough=mix(gRough,.85,shut);gBump*=1.-shut;
          }
        }
        #endif
      }`})}function Nv({uniforms:e={}}={}){return{recSurface:Fd(),recPaint:Nd(),recBuild:Kc(),recFabric:Yc(),recPool:Od(e),recRink:Pd()}}const Hd="fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))";function Sn(e,t){const o=e.onBeforeCompile;e.onBeforeCompile=(s,r)=>{o?.(s,r),s.uniforms.dissolve={value:t},s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
varying float vDissolve;uniform float dissolve;`).replace("#include <project_vertex>",`#include <project_vertex>
        {
          vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
          vDissolve=1.-smoothstep(dissolve*.72,dissolve,distance(at,cameraPosition));
          if (vDissolve<=0.) gl_Position=vec4(2.,2.,2.,0.);
        }`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
varying float vDissolve;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
if (vDissolve<1. && vDissolve<=${Hd}) discard;`)};const a=e.customProgramCacheKey?.bind(e);return e.customProgramCacheKey=()=>`${a?a():""}|dissolve`,e}const X1=75,Ud=125,Z1=64,Pn=44,Gd=6e3;function Wd(e){if(e.count<4)return[e];const t=new Map,{data:o}=e;for(let n=0;n<e.count;n++){const i=Math.floor(o[n*Ne]/Z1)*8192+Math.floor(o[n*Ne+2]/Z1);t.has(i)||t.set(i,[]),t.get(i).push(n)}const a=o.slice(0,e.count*Ne),s=[];let r=0;for(const n of t.values()){const i=r;for(const l of n)o.set(a.subarray(l*Ne,(l+1)*Ne),r++*Ne);s.push({...e,count:n.length,data:o.subarray(i*Ne,r*Ne)})}return s}class Qd extends Map{add(t){return this.set(t,!0),this}at(t,o,a,s,r){const n=this.get(t);n!==!0&&(n?n.push(o,a,s,r):this.set(t,[o,a,s,r]))}}const J1=new o1,Vd=new je;function Ki(e,t,o,a){const s=e.prototypes?.[t],r=Math.max(Math.abs(o[a+4]),Math.abs(o[a+5]),Math.abs(o[a+6]));!s?.tall||s.wire||!Number.isFinite(r)||!e.fresh.at?e.fresh.add(t):e.fresh.at(t,o[a],o[a+1],o[a+2],s.tall*r+.5)}class Ov{constructor(t,o,a={}){this.scene=t,this.prototypes=o,this.external=a,this.tiles=new Map,this.kinds=new Map,this.missing=new Set,this.dirty=new Set,this.fresh=new Qd,this.eye=null,this.sorted=null,this.view=!0,this.seen=null,this.unprimed=Object.keys(o)}add(t,o,a){const s=[];for(const r of o){const n=Object.entries(this.external).find(([l])=>r.kind.startsWith(l))?.[1];if(n){n.add(t,r,a);continue}if(!this.prototypes[r.kind]){this.missing.has(r.kind)||(this.missing.add(r.kind),console.warn("No prototype for",r.kind));continue}const i=this.prototypes[r.kind].range;for(const l of i&&i<600?Wd(r):[r]){const c=[1/0,1/0,-1/0,-1/0],f=[1/0,-1/0,0];for(let d=0;d<l.count;d++){const u=d*Ne,p=l.data[u],g=l.data[u+2],v=l.data[u+1];c[0]=Math.min(c[0],p),c[1]=Math.min(c[1],g),c[2]=Math.max(c[2],p),c[3]=Math.max(c[3],g),v>-5e4&&(f[0]=Math.min(f[0],v),f[1]=Math.max(f[1],v)),f[2]=Math.max(f[2],Math.abs(l.data[u+4]),Math.abs(l.data[u+5]),Math.abs(l.data[u+6]))}const h={...l,box:c,ys:f,near:!0,y:l.data[1]};this.eye&&(h.near=this.reach(h)<X1),s.push(h),this.packetChanged(h)}this.dirty.add(r.kind)}this.tiles.set(t,s)}packetChanged({kind:t,box:o,ys:a,count:s}){if(!s)return;const r=this.prototypes[t]?.tall,n=[(o[0]+o[2])/2,(a[0]+a[1])/2,(o[1]+o[3])/2,Math.hypot(o[2]-o[0],a[1]-a[0],o[3]-o[1])/2+(r??0)*a[2]+.5];!r||this.prototypes[t].wire||!n.every(Number.isFinite)?this.fresh.add(t):this.fresh.at(t,...n)}remove(t){for(const o of this.tiles.get(t)??[])this.dirty.add(o.kind),this.packetChanged(o);this.tiles.delete(t);for(const o of new Set(Object.values(this.external)))o.remove(t)}reach({kind:t,box:o}){const a=this.prototypes[t].range;if(!a)return-1/0;const s=Math.max(o[0]-this.eye[0],0,this.eye[0]-o[2]),r=Math.max(o[1]-this.eye[1],0,this.eye[1]-o[3]);return Math.hypot(s,r)-a}update(t){const{x:o,z:a}=t.position;if(!this.eye||Math.hypot(o-this.eye[0],a-this.eye[1])>12){this.eye=[o,a];for(const n of this.tiles.values())for(const i of n){const l=this.reach(i),c=i.near?l<Ud:l<X1;c!==i.near&&(i.near=c,this.dirty.add(i.kind))}}this.sort();for(let n=0;n<4&&this.unprimed.length;n++){const i=this.unprimed.pop();this.kinds.has(i)||this.dirty.add(i)}const s=performance.now()+2.2;let r=8;for(const n of this.dirty){if(!r--||r<7&&performance.now()>s)break;this.dirty.delete(n),this.rebuild(n)}this.look(t)}look(t){t.updateMatrixWorld();const o=this.seen?.m??new Float64Array(32);o.set(t.matrixWorldInverse.elements),o.set(t.projectionMatrix.elements,16),this.seen={camera:t,m:o},J1.setFromProjectionMatrix(Vd.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse));for(const a of this.kinds.values()){const s=a.seen,r=a.packets;if(!r)continue;let n=s.dirty;for(let l=0;l<r.length;l++){const c=r[l].sphere,f=!this.view||!c||J1.intersectsSphere(c)?1:0;f!==s.shown[l]&&(s.shown[l]=f,n=!0)}if(!n)continue;s.dirty=!1;let i=0;for(let l=0;l<r.length;l++)if(s.shown[l]){const{at:c,count:f}=r[l];s.matrix.array.set(a.matrix.array.subarray(c*16,(c+f)*16),i*16),s.color.array.set(a.color.array.subarray(c*3,(c+f)*3),i*3),s.variant.array.set(a.variant.array.subarray(c*2,(c+f)*2),i*2),i+=f}s.count=i;for(const l of a.meshes)l.count=i;for(const l of[s.matrix,s.color,s.variant])l.clearUpdateRanges(),l.addUpdateRange(0,Math.max(1,i)*l.itemSize),l.needsUpdate=!0}}sees(t){const o=this.seen;if(!this.view||o?.camera!==t)return!1;const a=t.matrixWorldInverse.elements,s=t.projectionMatrix.elements;for(let r=0;r<16;r++)if(a[r]!==o.m[r]||s[r]!==o.m[16+r])return!1;return!0}wholeFor(t,o){const a=t.geometry;let s=!1;const r=()=>{const c=o();t.instanceMatrix=c.matrix,t.instanceColor=c.color,a.attributes.aVariant=c.variant,t.count=c.count,s=!0},n=()=>{if(!s)return;const c=o().seen;t.instanceMatrix=c.matrix,t.instanceColor=c.color,a.attributes.aVariant=c.variant,t.count=c.count,s=!1},i=t.onBeforeShadow,l=t.onAfterShadow;t.onBeforeShadow=function(...c){r(),i.apply(this,c)},t.onAfterShadow=function(...c){l.apply(this,c),n()},t.onBeforeRender=(c,f,h)=>{this.sees(h)||r()},t.onAfterRender=n}sort(){const[t,o]=q5(),a=N0(),s=this.sorted;if(!Number.isFinite(t))return;const r=s?Math.hypot(t-s.x,o-s.y):1/0;if(!(s&&s.version===a&&r<Pn*.7)){this.sorted={x:t,y:o,version:a};for(const[n,i]of this.kinds)i.heavy&&(this.dirty.add(n),(r>Pn||s?.version!==a)&&this.fresh.add(n))}}rebuild(t){const o=[];let a=0;for(const d of this.tiles.values())for(const u of d)u.kind===t&&u.near&&(o.push(u),a+=u.count);const s=this.prototypes[t],r=s.parts??[s];let n=this.kinds.get(t);if(!n||n.capacity<a){if(n)for(const m of n.meshes)this.scene.remove(m),m.dispose();const d=Math.ceil(Math.max(32,a)*1.5),u=new Yt(new Float32Array(d*16),16),p=new Yt(new Float32Array(d*3),3),g=new Yt(new Float32Array(d*2),2),v={matrix:new Yt(new Float32Array(d*16),16),color:new Yt(new Float32Array(d*3),3),variant:new Yt(new Float32Array(d*2),2),count:0,shown:null,dirty:!0};s.tall??=Math.max(...r.map(m=>(m.geometry.computeBoundingSphere(),m.geometry.boundingSphere.radius+m.geometry.boundingSphere.center.length())))*1.6,n={capacity:d,matrix:u,color:p,variant:g,seen:v,count:0,casts:r.some(m=>m.castShadow),triangles:r.reduce((m,b)=>m+(b.castShadow?(b.geometry.index?.count??b.geometry.attributes.position.count)/3:0),0),meshes:r.map(m=>{const b=new wn(m.geometry.clone(),m.material,1);b.geometry.setAttribute("aVariant",v.variant);for(const[y,w]of[["wholeMatrix",u],["wholeColor",p],["wholeVariant",g]])b.geometry.setAttribute(y,w);return b.instanceMatrix=v.matrix,b.instanceColor=v.color,Object.assign(b,{frustumCulled:!1,castShadow:!!m.castShadow,receiveShadow:!0,matrixAutoUpdate:!1,renderOrder:m.renderOrder??0}),m.castShadow&&Uc(b,()=>this.kinds.get(t)),this.wholeFor(b,()=>this.kinds.get(t)),this.scene.add(b),b})},this.kinds.set(t,n)}const i=n.matrix.array,l=n.color.array,c=n.variant.array;let f=0;if(n.counts=null,n.heavy=n.casts&&a*n.triangles>Gd,n.heavy){const d=[0,0,0,0];for(const u of o){const[p,g,v,m]=u.box,b=Math.hypot(v-p,m-g)/2+s.tall+Pn;u.map=Js((p+v)/2,u.y,(g+m)/2,b),d[u.map]+=u.count}o.sort((u,p)=>u.map-p.map),Object.assign(n,{counts:[d[0],d[0]+d[1],d[0]+d[1]+d[2]],at:_r(n.at),room:Pn-4})}for(const d of o){if(d.at=f,f+=d.count,d.sphere!==void 0)continue;const[u,p,g,v]=d.box,[m,b,y]=d.ys,w=Math.hypot(g-u,b-m,v-p)/2+s.tall*Math.max(1,y)*1.42+.5;d.sphere=[u,p,g,v,m,b,w].every(Number.isFinite)?new Rs(new fe((u+g)/2,(m+b)/2,(p+v)/2),w):null}f=0,n.packets=o,n.seen.shown=new Uint8Array(o.length),n.seen.dirty=!0;for(const{data:d,count:u}of o)for(let p=0;p<u;p++,f++){const g=p*Ne,v=d[g+4],m=d[g+5],b=d[g+6],y=Math.cos(d[g+3]),w=Math.sin(d[g+3]),C=f*16;i[C]=y*(s.wire?1:v),i[C+1]=0,i[C+2]=-w*(s.wire?1:v),i[C+3]=0,i[C+4]=0,i[C+5]=s.wire?1:m,i[C+6]=0,i[C+7]=0,i[C+8]=w*b,i[C+9]=s.wire?m:0,i[C+10]=y*b,i[C+11]=0,i[C+12]=d[g],i[C+13]=d[g+1],i[C+14]=d[g+2],i[C+15]=1,l[f*3]=d[g+8],l[f*3+1]=d[g+9],l[f*3+2]=d[g+10],c[f*2]=d[g+7],c[f*2+1]=d[g+11]}n.count=a;const h=this.fresh.get(t);this.fresh.delete(t)&&(this.changed=Gc(this.changed,h));for(const d of n.meshes)d.visible=a>0;for(const d of[n.matrix,n.color,n.variant])d.clearUpdateRanges(),d.addUpdateRange(0,a*d.itemSize),d.needsUpdate=!0}hide(t,o,a){for(const s of this.tiles.values())for(const r of s)if(r.kind===t)for(let n=0;n<r.count;n++){const i=n*Ne;if(Math.abs(r.data[i]-o)<.02&&Math.abs(r.data[i+2]-a)<.02)return Ki(this,t,r.data,i),r.data[i+4]=r.data[i+5]=r.data[i+6]=0,this.dirty.add(t),!0}return!1}hideWithin(t,{ring:o,y0:a,y1:s}){let r=1/0,n=1/0,i=-1/0,l=-1/0;for(const[f,h]of o)r=Math.min(r,f),n=Math.min(n,h),i=Math.max(i,f),l=Math.max(l,h);const c=.7;for(const f of this.tiles.get(t)??[])for(let h=0;h<f.count;h++){const d=h*Ne,u=f.data[d],p=f.data[d+1],g=f.data[d+2];if(u<r-c||u>i+c||g<n-c||g>l+c||p<a-1||p>s+6||!f.data[d+5])continue;let v=!1,m=1/0;for(let b=0,y=o.length-1;b<o.length;y=b++){const[w,C]=o[y],[M,S]=o[b],A=M-w,B=S-C,E=Math.max(0,Math.min(1,((u-w)*A+(g-C)*B)/(A*A+B*B||1)));C>g!=S>g&&u<(M-w)*(g-C)/(S-C)+w&&(v=!v),m=Math.min(m,Math.hypot(u-w-A*E,g-C-B*E))}!v&&m>c||(Ki(this,f.kind,f.data,d),f.data[d+4]=f.data[d+5]=f.data[d+6]=0,this.dirty.add(f.kind))}}changedAt(t,o,a=0){Ki(this,t,o,a)}stats(){return Object.fromEntries([...this.kinds].map(([t,o])=>[t,o.count]))}}const jd={value:0};function qd(){const e=new oo({color:"#ffffff"});return e.onBeforeCompile=t=>{t.uniforms.uUnder=jd,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
uniform float uUnder;varying vec3 vBed;`).replace("#include <project_vertex>",`#include <project_vertex>
vBed=(modelMatrix*vec4(transformed,1.)).xyz;
if (uUnder<.5) gl_Position=vec4(2.,2.,2.,0.);`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
      varying vec3 vBed;
      float bHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+vec2(1,1)),f.x),f.y);}`).replace("#include <color_fragment>",`#include <color_fragment>
      {
        // Soft silt with ripples and darker organic patches; the same colour as the shore band's bed far off.
        vec2 w=vBed.xz;
        float broad=bNoise(w*.07)*.6+bNoise(w*.21+3.)*.4,ripple=.5+.5*sin(dot(w,vec2(.8,.6))*3.1+bNoise(w*.5)*4.);
        diffuseColor.rgb=mix(vec3(.105,.085,.058),vec3(.07,.062,.045),smoothstep(.35,.75,broad))*(.9+.14*ripple);
      }`)},e.customProgramCacheKey=()=>"water-deep-bed",e}const it={c:"#eeeae0",s:7,m:ae},st={c:"#f5f0df",m:ae},Ge={c:"#273138",m:ae},Ce={c:"#bbc4c2",m:pe},Fo={c:"#e0e3dd",m:pe},vt={c:"#b08458",m:Ot},ta={c:"#968d79",m:Xe},Ps={c:"#eddec4",m:ae},Di={c:"#a98b65",m:ae},ts={c:"#5e7d87",m:pe},Ei={c:"#254961",m:ae},Xc={c:"#8b9daa",s:7,m:Xe},Yd=e=>({c:e,m:_o});function un(e,t,o,a){const s=new lt;s.setAttribute("position",new Je(t.flat(),3)),s.setIndex(o),s.computeVertexNormals(),e.add(s,a)}function Cn(e,t,o,a,s=0){const r=e.parts.length,n=t[0].length;for(let i=0;i<n;i++){const l=[],c=[];for(const f of t){const h=l.length;l.push(f[i],f[(i+1)%n]),h&&c.push(h-2,h-1,h,h-1,h+1,h)}un(e,l,c,o[i])}if(s){const i=e.parts.slice(r),l=new fe,c=new fe;for(let f=0;f<n;f++){const h=i[(f+n-1)%n].attributes.normal,d=i[f].attributes.normal;for(let u=0;u<t.length;u++){l.fromBufferAttribute(h,u*2+1),c.fromBufferAttribute(d,u*2);const p=l.clone().add(c).normalize();l.lerp(p,s).normalize(),c.lerp(p,s).normalize(),h.setXYZ(u*2+1,l.x,l.y,l.z),d.setXYZ(u*2,c.x,c.y,c.z)}}}for(const[i,l]of[[t[0],!0],[t.at(-1),!1]]){const c=B0.triangulateShape(i.map(([f,h])=>new Re(f,h)),[]);un(e,i,c.flatMap(f=>l?f.reverse():f),a)}}function ls(e,t,o,{deck:a=st,inner:s=null,floor:r=.12,rail:n=Ge,stripe:i=Ei,liner:l=st,boot:c=o}={}){const f=t[0][0],h=t.at(-1)[0],d=t.map(([p,g,v,m,b,y=s?.85:.35,w=s?r:v])=>{const C=(p-f)/(h-f),M=-m,S=v-M,A=Io.smoothstep(C,.55,1)*Math.min((h-f)*.081,S*.52),B=(W,O)=>[W,O,p-A*Math.pow(Math.max(0,(v-O)/S),1.55)],E=Math.min(.032,S*.073),L=Math.max(-E,M+S*.12),N=M+(L-M)*.55,z=Math.max(w,M+S*.26),R=Io.clamp((z-N)/(v-N),0,1),I=Math.min(g*y*.9,(b*.98+(g*.98-b*.98)*R)*.93),D=b+(g-b)*.16,T=[B(b*.97,N),B(D,L),B(D+(g-D)*E/(v-L),L+E),B(g*.986,v-E*1.8),B(g,v-E*.65),B(g*.988,v),B(g*y,v+E*.24),B(I,z)];return[B(0,M),...T,...T.slice().reverse().map(([W,O,U])=>[-W,O,U])]}),u=[c,c,i,o,n,n,a,l];return Cn(e,d,[...u,s??a,...u.slice().reverse()],o),(e.lids??=[]).push(d.map(p=>{(p.length-1)/2;const g=p[7];return[Math.abs(g[0]),g[1]-.012,g[2]]}).filter(p=>p[0]>.02)),d}function ei(e,t,o,a=.006){const[s,r,n]=e[3].map((i,l)=>i+(e[4][l]-i)*o);return[t*(s+a),r,n]}function et(e,t,o,{x:a=0,side:s=o,bevel:r=.17,soften:n=.64}={}){const i=t.map(([l,c,f,h,d=0])=>{const u=h-f;return[[-.78*c,f],[.78*c,f],[c,f+u*r],[c*.96,h-u*r],[c*(1-r),h],[-c*(1-r),h],[-c*.96,h-u*r],[-c,f+u*r]].map(([p,g])=>[a+d+p,g,l])});Cn(e,i,[s,s,s,o,o,o,s,s],o,n)}function Bt(e,t,o,a,s=Fo,r=5){e.bar(t,o,a,s,r,!0)}function uo(e,t,o,a=Fo,s=5){const r=t.map(h=>new fe(...h)),n=[],i=[];let l=new fe(0,1,0);const c=r[1].clone().sub(r[0]).normalize();Math.abs(l.dot(c))>.9&&l.set(1,0,0);for(let h=0;h<r.length;h++){const d=r[Math.min(r.length-1,h+1)].clone().sub(r[Math.max(h-1,0)]).normalize();l.addScaledVector(d,-l.dot(d)).normalize();const u=new fe().crossVectors(d,l);for(let p=0;p<s;p++){const g=p*2*Math.PI/s,v=h*s,m=(p+1)%s;n.push(r[h].clone().addScaledVector(l,o*Math.cos(g)).addScaledVector(u,o*Math.sin(g)).toArray()),h&&i.push(v-s+p,v-s+m,v+p,v-s+m,v+m,v+p)}}const f=(r.length-1)*s;for(let h=1;h<s-1;h++)i.push(0,h+1,h,f,f+h,f+h+1);un(e,n,i,a)}function xr(e,t,o,a,s=1){e.box(.079*s,.036*s,.21*s,t,o+.018*s,a,Fo),e.box(.054*s,.057*s,.085*s,t,o+.055*s,a,Fo),e.beam([t,o+.09*s,a-.14*s],[t,o+.09*s,a+.14*s],.048*s,.038*s,Fo)}function Ti(e,t,o,a,s=.15){e.torus(t,o,a,s,.016,Ge,{n:4,m:12,flat:!1});for(const r of[.35,2.79,4.71])Bt(e,[t,o,a+.024],[t+s*Math.cos(r),o+s*Math.sin(r),a],.012,Ce,4)}function zs(e,t,o,a,s=.5){function r(n,i){const l=n.map(([f,h,d,u,p])=>{const g=h/2,v=a+d,m=a+u,b=p;return[[-g+b,m],[-g,m+b],[-g,v-b],[-g+b,v],[g-b,v],[g,v-b],[g,m+b],[g-b,m]].map(([y,w])=>[t+y,o+f,w])}),c=e.parts.length;Cn(e,l.map(f=>f.map(([h,d,u])=>[h,-u,d])),Array(8).fill(i),i,.9);for(const f of e.parts.slice(c))f.rotateX(-Math.PI/2)}r([[-.14,s*.87,.18,-.2,.065],[-.09,s,.24,-.23,.09],[-.036,s,.24,-.23,.09],[0,s*.9,.21,-.21,.08]],Ps),r([[-.035,s*.89,-.135,-.255,.045],[.12,s,-.15,-.29,.045],[.32,s*.97,-.19,-.32,.045],[.37,s*.79,-.22,-.3,.033]],Ps)}function l1(e,t,o,a,s=1){const r=(n,i,l=i)=>et(e,n.map(([c,f,h,d])=>[o+c*s,f*s,a+h*s,a+d*s]),i,{x:t,side:l});r([[-.3,.12,.28,.61],[-.22,.21,.23,.72],[.04,.22,.24,.76],[.19,.15,.28,.63]],Ge);for(const n of[-1,1])un(e,[[-.21,.206,.39],[.04,.215,.41],[.04,.215,.445],[-.21,.206,.425]].map(([i,l,c])=>[t+n*l*s,a+c*s,o+i*s]),[0,1,2,0,2,3],Ce);r([[-.17,.065,-.37,.24],[.08,.093,-.46,.35],[.15,.07,-.24,.3]],Ge),r([[-.26,.05,-.51,-.38],[-.06,.084,-.54,-.35],[.19,.027,-.47,-.4]],Ge),e.box(.34*s,.032*s,.47*s,t,a-.31*s,o-.055*s,Ge),r([[-.17,.015,-.72,-.49],[.025,.018,-.59,-.48]],Ge);for(let n=0;n<3;n++){const i=n*2.094;e.box(.09*s,.14*s,.04*s,t+.08*s*Math.sin(i),a-.45*s+.08*s*Math.cos(i),o-.27*s,Ce,{rz:-i,ry:.4})}e.box(.18*s,.25*s,.21*s,t,a+.22*s,o+.2*s,Ce)}function cr(e,t,o,a,s){const r=(n,i)=>n.map((l,c)=>l+(i[c]-l)*.14);un(e,[t,o,r(o,a),r(t,s)],[0,1,2,0,2,3],ts),uo(e,[t,s,a,o],.021,Ce,5),e.beam(t,o,.028,.027,Ge)}function c1(e,t,o,a){for(const s of[-1,1])e.box(.09,.04,.15,s*t,o,a,Fo),e.box(.073,.05,.1,s*t,o+.034,a,Yd(s<0?"#337b65":"#bb4737"))}function Zc(e,t,o){for(const a of[-1,1]){const s=t.map(([r,n,i])=>[a*r,n+o,i]);uo(e,s,.019),t.forEach(([r,n,i],l)=>{l%2===0&&Bt(e,[a*r,n,i],s[l],.016)})}}function Kd(e,t,o,a){et(e,[[t-.2,o*.44,a-.09,a],[t-.12,o*.5,a-.11,a],[t+.24,o*.5,a-.13,a]],st);for(let s=-2;s<=2;s++)e.box(o*.165,.018,.32,s*o*.175,a+.01,t+.025,vt)}function Xd(e,t,o,a){const s=r=>o.map((n,i)=>(i===0?t:1)*(n+(a[i]-n)*r));for(const[r,n]of[[.12,.3],[.4,.79]])e.beam(s(r),s(n),.012,.027,Ce)}function Zd(e){const t=ls(e,[[-2.67,.92,.48,.3,.83,.53,.43],[-2.47,1.07,.56,.34,.94,.58,.28],[-2.23,1.12,.59,.35,.98,.85,.14],[-1.3,1.17,.63,.36,1.02,.88,.14],[-.12,1.17,.72,.37,.99,.88,.14],[.68,1.1,.79,.35,.9,.74,.24],[1.2,.99,.84,.29,.76,.7,.28],[1.56,.896,.856,.243,.65,.7,.31],[1.85,.79,.86,.19,.54,.67,.35],[2.12,.651,.859,.134,.407,.58,.43],[2.35,.51,.85,.07,.29,.46,.54],[2.68,.31,.84,-.03,.16,.3,.83],[2.88,.17,.832,-.108,.075,.3,.83],[3.08,.018,.82,-.22,.008,.3,.82]],it,{inner:ta});for(const o of[-1,1]){zs(e,o*.5,.83,-.35,.55),e.post(o*.5,.14,-.35,.57,.09,Ce,5),e.box(.55,.061,.215,o*.5,.394,.12,ta),et(e,[[.45,.31,.17,.67],[.74,.32,.23,.84],[.99,.27,.36,.76]],st,{x:o*.59}),cr(e,[o*1.08,.74,-.5],[o*1.02,.79,.63],[o*.91,1.15,.43],[o*.99,.82,-.42]),cr(e,[o*1.02,.79,.63],[o*.24,.83,.91],[o*.23,1.23,.61],[o*.91,1.15,.43]),et(e,[[1,.145,.38,.52],[1.5,.155,.39,.53],[1.89,.106,.45,.56]],Ps,{x:o*.45,side:Di}),uo(e,t.slice(1,-3).map(r=>ei(r,o,.18,.009)),.018,st,4);const a=ei(t[6],1,.67,.013),s=ei(t[7],1,.68,.013);Xd(e,o,a,s),xr(e,o*.98,.59,-2.22,.85)}e.box(1.48,.1,.3,0,.35,-1.53,st),zs(e,0,.81,-2,1.74),e.box(1.59,.57,.4,0,.425,-2,st),e.beam([.5,.76,.62],[.5,1.1,.21],.12,.12,Ge),Ti(e,.5,1.1,.2),Zc(e,[[.93,.84,1.2],[.68,.86,1.96],[.37,.85,2.55]],.12),c1(e,.27,.85,2.62);for(const o of[-1,1])e.box(.53,.1,.37,o*.68,.245,-2.8,vt);l1(e,0,-2.82,.29,.9)}function Jd(e){const t=ls(e,[[-2.22,.82,.4,.21,.78,.66,.35],[-1.93,.91,.43,.25,.84,.83,.25],[-1.47,.96,.46,.27,.87,.86,.12],[-.45,.975,.46,.28,.87,.86,.12],[.48,.94,.48,.26,.81,.84,.12],[.78,.91,.5,.23,.75,.8,.47],[1.37,.76,.55,.17,.56,.76,.48],[1.7,.626,.58,.122,.42,.75,.51],[2.02,.44,.61,.06,.27,.72,.55],[2.25,.278,.631,-.006,.159,.63,.595],[2.44,.135,.644,-.086,.07,.54,.626],[2.59,.016,.65,-.19,.008,.42,.65]],{c:"#a6ada4",s:7,m:1},{inner:ta,rail:Ce,stripe:Ce,liner:Ce});for(const o of[-1,1])for(const a of[.29,.61])uo(e,t.slice(0,-1).map(s=>ei(s,o,a)),.016,Ce,5);e.box(.83,.18,.27,0,.57,-1.27,ta),e.post(0,.27,-1.75,.46,.07,Ce,8),zs(e,.06,.86,-1.75,.48),et(e,[[-1.22,.24,.13,.87],[-1.04,.29,.13,1],[-.73,.24,.14,.83]],it,{x:.16}),cr(e,[-.09,.86,-.79],[.41,.86,-.79],[.37,1.14,-.94],[-.06,1.14,-.94]),e.beam([.16,.91,-1.11],[.16,1.23,-1.26],.09,.1,Ge),Ti(e,.16,1.23,-1.26,.135),e.box(.42,.36,1.42,-.64,.306,-.34,Ce),et(e,[[-1.08,.17,.476,.51],[-.92,.215,.476,.516],[.32,.21,.476,.516],[.4,.16,.476,.508]],ta,{x:-.64}),e.box(.82,.024,.57,0,.496,1.29,ta).box(.12,.015,.034,0,.52,1.12,Ce),Bt(e,[-.35,.58,1.23],[-.35,.64,2.06],.026,Ge),e.box(.14,.12,.29,-.35,.64,1.27,Ge);for(const o of[-1,1])xr(e,o*.79,.426,-2,.75),e.post(o*.86,.43,-1.48,.07,.044,Ge,7);l1(e,0,-2.33,.24,.82)}function _d(e){for(const o of[-.91,.91]){const a=[[0,-3.38],[.313,-3.38],[.328,2.57],[.27,2.97],[.14,3.31],[0,3.54]],s=new nn(a.map(r=>new Re(...r)),12);s.rotateX(Math.PI/2).translate(o,.008,0),e.add(s,Ce);for(const r of[-2,-.2,1.68])e.box(.31,.28,.16,o,.407,r,Ce)}et(e,[[-3.34,1.13,.51,.61],[-3.23,1.265,.49,.61],[2.76,1.265,.49,.61],[3.06,1.12,.51,.61]],ta,{side:Ce});const t=(o,a)=>{const s=a[0]-o[0],r=a[1]-o[1],n=Math.hypot(s,r),i=(c,f,h=0)=>[o[0]+s*c+h*r/n,f,o[1]+r*c-h*s/n],l=Math.ceil(n/1.4);e.beam(i(0,.735),i(1,.735),.032,.028,Ce),e.beam(i(0,1.26),i(1,1.26),.041,.04,Ce);for(let c=0;c<l;c++){const f=Math.min(.09/n,.1),h=c/l+f,d=(c+1)/l-f,u=[i(h,.717,.018),i(d,.717,.018),i(h,.99,.018),i(d,.99,.018),i(h,1.025,.026),i(d,1.025,.026),i(h,1.055,.018),i(d,1.055,.018)],p=new lt;p.setAttribute("position",new Je(u.flat(),3)),p.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7]),p.computeVertexNormals(),e.add(p,it),e.beam(i(c/l,.615),i(c/l,1.26),.04,.042,Ce)}};for(const o of[-1,1]){const a=o*1.17;t([a,-2.65],[a,-.24]),t([a,.43],[a,2.13]),t([a,2.13],[o*1.01,2.53]),t([o*1.01,2.53],[o*.32,2.6]),t([a,-2.65],[o*.92,-2.83]),t([o*.92,-2.83],[o*.36,-2.83]);for(const[r,n]of[[a,-.24],[o*.32,2.6]])e.box(.043,.65,.043,r,.945,n,Ce);if(o<0){for(const r of[.71,1.2])e.beam([a+.07,r,-.25],[a+.13,r,-.84],.031,.034,Ce);e.box(.031,.51,.034,a+.13,.955,-.84,Ce),e.box(.065,.053,.075,a+.03,1.16,.43,Ge)}const s=o<0?.63:.94;e.box(.48,.48,1.64,o*.83,.85,s+.72,st),et(e,[[s-.11,.18,1.08,1.15],[s,.26,1.06,1.17],[s+1.37,.26,1.06,1.17],[s+1.48,.19,1.09,1.17]],Ps,{x:o*.84,side:Di}),et(e,[[s,.045,1.09,1.36],[s+.11,.082,1.08,1.43],[s+1.28,.082,1.08,1.43],[s+1.43,.049,1.1,1.37]],Ps,{x:o*1.04});for(const[r,n,i]of[[-1.54,-2.49,2.34],[-1.54,-.62,2.43],[-1.54,.3,2.32]])e.bar([o*1.16,1.23,r],[o*1.17,i,n],.023,Ce,5)}et(e,[[-2.56,1.05,2.3,2.36],[-2.43,1.2,2.31,2.42],[-1.6,1.21,2.39,2.51],[-.66,1.21,2.35,2.49],[.39,1.14,2.27,2.37]],Xc),et(e,[[-.68,.32,.61,1.35],[-.4,.37,.61,1.46],[-.15,.28,.61,1.29]],st,{x:.69}),Ti(e,.7,1.38,-.7),zs(e,.7,1.19,-1.05,.52),e.post(.7,.61,-1.05,.47,.08,Ce,6),zs(e,-.39,1.1,-2.29,1.1),e.box(.98,.39,.47,-.39,.804,-2.29,st),l1(e,0,-3.32,.31,.87),c1(e,.98,.63,2.69)}function $d(e){ls(e,[[-4.48,1.29,.92,.46,1.16,.79,.88],[-4.22,1.5,.99,.53,1.34,.84,.98],[-3.66,1.62,1.05,.65,1.44,.83,1.01],[-1.57,1.69,1.16,.68,1.43,.83,1.01],[.12,1.67,1.36,.62,1.32,.78,1.02],[1.62,1.51,1.47,.53,1.13,.64,1.39],[2.85,1.19,1.53,.39,.82,.73,1.55],[3.4,.986,1.573,.286,.64,.72,1.59],[3.92,.76,1.6,.17,.45,.67,1.62],[4.36,.53,1.613,.055,.277,.59,1.626],[4.74,.31,1.61,-.07,.14,.48,1.62],[4.96,.17,1.599,-.188,.072,.42,1.603],[5.16,.027,1.58,-.32,.011,.35,1.58]],it,{inner:ta}),Kd(e,-4.96,2.54,.41),e.box(2.41,.35,.52,0,.67,-4.64,st),zs(e,-.15,1.83,-4.18,1.98),e.box(1.86,.72,.48,-.15,1.36,-4.1,st),et(e,[[.51,1.19,1.18,1.71],[.58,1.41,1.11,1.96],[1.45,1.29,1.3,1.92],[2.37,.99,1.44,1.79],[3.44,.54,1.52,1.68]],st);for(const t of[-1,1])et(e,[[-2.05,.09,1.13,1.43,t*1.41],[-1.62,.15,1.13,1.61,t*1.38],[-.42,.15,1.18,1.83,t*1.35],[.63,.15,1.24,1.93,t*1.28]],st),cr(e,[t*1.37,1.85,.56],[t*.62,1.98,1.23],[t*.56,3.37,.4],[t*1.27,3.3,-.25]),cr(e,[t*1.42,1.48,-1.91],[t*1.37,1.85,.56],[t*1.27,3.3,-.25],[t*1.29,3.24,-1.36]),e.beam([t*1.4,1.14,-2.67],[t*1.25,3.31,-1.91],.13,.16,st),e.beam([t*1.641,.91,-.11],[t*1.536,1.03,1.18],.035,.14,ts),e.beam([t*1.528,1.04,1.27],[t*1.419,1.1,1.88],.035,.11,ts),xr(e,t*1.38,1.01,-4);cr(e,[-.62,1.98,1.23],[.62,1.98,1.23],[.56,3.37,.4],[-.56,3.37,.4]),et(e,[[-2.54,1.11,3.31,3.37],[-2.29,1.36,3.27,3.43],[-.36,1.37,3.31,3.51],[.6,1.09,3.35,3.46]],st,{side:Ei}),et(e,[[-.9,.27,3.43,3.58],[-.62,.39,3.44,3.65],[-.24,.27,3.45,3.56]],st),zs(e,.6,2.28,.1,.6),e.box(.55,1.15,.46,.6,1.595,.1,st),et(e,[[.44,.27,1.69,2.43],[.64,.31,1.78,2.51],[.82,.24,1.89,2.31]],Ge,{x:.61}),e.box(1.32,.13,.85,.5,1.805,.46,ta),e.box(.74,.18,.32,-.39,1.33,-3.74,st),Ti(e,.6,2.55,.58),Zc(e,[[1.62,1.34,-.05],[1.4,1.49,1.96],[.91,1.57,3.47],[.43,1.61,4.46],[.06,1.59,4.99]],.44),c1(e,.38,1.63,4.51),et(e,[[2.47,.36,1.76,1.8],[2.83,.33,1.73,1.78]],ts)}const eh={c:"#626363",m:6},th={c:"#252c31",m:4},ti={c:"#444b4d",m:4},oh={c:"#c2b29a",m:4},gi={c:"#a97048",m:3};function ah(e){const t=[[-1.52,.38,-.13,.14,.145,.12,.17],[-1.21,.55,-.29,.19,.16,.23,.646],[-.99,.575,-.31,.22,.17,.255,.91],[-.71,.59,-.33,.23,.18,.23,1],[-.44,.592,-.34,.25,.18,.205,.975],[-.13,.585,-.33,.26,.19,.18,.92],[.15,.574,-.31,.28,.25,.21,.94],[.42,.56,-.28,.31,.49,.27,1.03],[.68,.526,-.23,.34,.6,.28,.91],[.92,.477,-.16,.37,.59,.24,.735],[1.16,.398,-.09,.39,.54,.2,.61],[1.492,.163,-.057,.331,.36,.076,.399],[1.55,.003,.037,.321,.325,.001,.331]],o=t.map(([n,i,l,c,f,h,d])=>{const u=c-.065,p=Math.max(-.032,l+.04),g=Io.smoothstep(n,.39,1.54),v=(S,A)=>[S,A,n-.19*g*((c-A)/(c-l))**2*(A<c?1:0)],m=f+(.745-f)*Io.smoothstep(n,-.98,-.11)*(1-Io.smoothstep(n,.15,.87)),b=Io.smoothstep(n,.19,.87),y=Io.lerp(m+(.105-.095*g)*Io.smoothstep(n,-1.38,-.23),u+.046,b),w=Io.lerp(m,c+.105*(1-g),b),C=Io.lerp(m,d-.038*(1-g),b),M=[v(.77*i,l+(p-l)*.49),v(.89*i,p),v(.9*i,p+.027),v(i,u-.025),v(i*.995,u),v(i*.94,y),v(i*.81,w),v(Math.min(h+.022,i*.74),C),v(h,Math.max(d-.06*(1-g),m+.012)),v(h*.8,d)];return[v(0,l),...M,...M.slice().reverse().map(([S,A,B])=>[-S,A,B])]}),a=[st,st,Ei,st,Ge,it,it,eh,Ge,it],s=e.parts.length;Cn(e,o,[...a,it,...a.slice().reverse()],st,.78);const r=new Nt(it.c);for(const n of[7,8,12,13]){const{uv:i,color:l}=e.parts[s+n].attributes;for(let c=0;c<t.length;c++)if(t[c][0]>=.68)for(const f of[2*c,2*c+1])i.setX(f,7),l.setXYZ(f,r.r,r.g,r.b)}et(e,[[-1.17,.09,.63,.71],[-1.02,.205,.85,.995],[-.84,.247,.94,1.135],[-.44,.204,.96,1.15],[-.18,.165,.92,1.11],[.07,.13,.92,1.08],[.22,.065,.956,1.045]],th,{bevel:.32,soften:1}),et(e,[[.04,.105,.94,1.23],[.16,.195,.94,1.32],[.33,.18,.955,1.29],[.58,.095,.9,1.025]],it,{side:Ge}),e.box(.17,.077,.018,0,1.239,.056,ts,{rx:-.15});for(const n of[-1,1])e.bar([n*.1,1.29,.12],[n*.215,1.49,.07],.022,Ce,5),Bt(e,[n*.21,1.49,.07],[n*.31,1.48,-.005],.03,Ge,6),e.bar([n*.25,1,.43],[n*.415,1.065,.38],.023,Ge,5),e.add(new Es(1,7,3).scale(.1,.057,.067).translate(n*.414,1.087,.383),Ge),e.beam([n*.359,1.085,.321],[n*.47,1.092,.321],.01,.051,ts)}function sh(e,t,o,a,s){for(const r of[-1,1])uo(e,[[r*o,a,t],[-r*o*.82,a+.016,t+s],[r*o*.62,a+.012,t+2*s]],.009,Ge,4)}function rh(e){ls(e,[[-1.64,.016,.19,-.08,.009,.4,.19],[-1.25,.19,.16,.045,.14,.6,.19],[-.75,.3,.16,.1,.24,.64,.215],[-.53,.345,.17,.12,.28,.58,.24],[-.39,.356,.175,.12,.29,.72,.056],[-.13,.36,.18,.125,.29,.84,.032],[.26,.35,.19,.12,.28,.79,.035],[.5,.355,.2,.158,.336,.53,.068],[.7,.352,.257,.164,.331,.85,.289],[.95,.322,.255,.122,.305,.8,.28],[1.17,.255,.192,.074,.22,.55,.24],[1.64,.014,.245,-.096,.007,.38,.25]],it,{deck:it,inner:it,liner:it,rail:it,stripe:Ge,boot:it});const t=[[.2,.189,-.53],[.26,.197,-.39],[.306,.203,-.13],[.282,.213,.26],[.177,.222,.5],[.113,.226,.59]];for(const a of[-1,1])uo(e,t.map(([s,r,n])=>[s*a,r,n]),.021,Ge,5);for(const[a,s,r]of[[-.53,.2,.189],[.59,.113,.226]])Bt(e,[-s,r,a],[s,r,a],.021,Ge,5);et(e,[[-.33,.17,.041,.065],[-.18,.21,.034,.063],[.03,.18,.036,.059]],ti),e.box(.36,.15,.052,0,.14,-.34,ti,{rx:-.25});for(const a of[-1,1])e.beam([a*.185,.192,.3],[a*.14,.206,.47],.061,.035,ti);for(const a of[-1,1])uo(e,[[a*.175,.293,.73],[-a*.155,.294,.87],[a*.13,.276,1.015]],.009,Ge,4);const o=new Ht(.146,.155,.025,12).scale(1,1,1.45).translate(0,.223,-.83);e.add(o,Ge)}function nh(e){ls(e,[[-1.62,.17,.071,.045,.16,.68,.076],[-1.46,.31,.077,.069,.285,.74,.081],[-1.03,.38,.084,.077,.35,.74,.092],[-.25,.4,.085,.078,.37,.74,.094],[.48,.38,.087,.07,.35,.74,.097],[.98,.31,.096,.04,.27,.74,.106],[1.37,.18,.13,-.013,.14,.7,.146],[1.62,.025,.18,-.087,.012,.6,.185]],it,{deck:st,rail:it,stripe:it,boot:it}),et(e,[[-1.36,.2,.078,.1],[-1.17,.31,.083,.104],[-.35,.34,.09,.108],[.38,.3,.091,.108],[.56,.22,.094,.104]],ti);for(const t of[-1,1])for(let o=0;o<6;o++)e.beam([t*.048,.11,-1.06+o*.23],[t*.275,.11,-.98+o*.23],.012,.008,ta);sh(e,.66,.204,.112,.19),e.box(.055,.014,.14,0,.109,-.005,Ge),et(e,[[-1.38,.012,-.24,-.055],[-1.28,.018,-.29,-.06],[-1.05,.012,-.07,-.058]],Ge)}function ih(e){ls(e,[[-2.44,.018,.5,-.065,.009,.44,.48],[-2.12,.151,.4,.042,.084,.68,.24],[-1.55,.33,.33,.112,.22,.88,.048],[-.8,.434,.3,.155,.33,.91,.035],[0,.46,.29,.17,.36,.91,.033],[.78,.437,.3,.15,.33,.91,.035],[1.53,.373,.34,.235,.352,.88,.046],[1.79,.332,.365,.228,.315,.84,.064],[2.12,.15,.42,.034,.084,.68,.26],[2.44,.016,.53,-.08,.008,.44,.51]],it,{deck:vt,inner:gi,rail:vt,liner:gi,stripe:it,boot:it});for(const[t,o]of[[-1.5,.29],[1.2,.35]]){for(const a of[-.13,.13])e.box(o*2,.04,.045,0,.357,t+a,vt);for(let a=-2;a<=2;a++)e.box(o*.29,.025,.24,a*o*.34,.365,t,ta)}for(const[t,o]of[[-.89,.377],[-.37,.392],[.36,.392],[.9,.377]]){const a=[[0,.044,t],[o*.65,.053,t],[o*.84,.107,t],[o,.277,t]];for(const s of[-1,1])uo(e,a.map(([r,n,i])=>[s*r,n,i]),.012,Di,4)}for(const[t,o]of[[-1.5,.3],[1.2,.35]])for(const a of[-1,1])e.box(.036,.09,.22,a*(o-.038),.321,t,vt);e.beam([-.422,.274,0],[.422,.274,0],.079,.033,vt)}function _1(e,t=!0){ls(e,[[-1.83,.45,.39,.09,.34,.78,.32],[-1.57,.57,.36,.15,.46,.81,.074],[-.95,.68,.335,.19,.54,.87,.063],[-.22,.72,.34,.2,.58,.87,.06],[.5,.69,.36,.18,.54,.85,.062],[1.09,.56,.405,.135,.42,.82,.072],[1.51,.34,.452,.063,.22,.76,.17],[1.84,.023,.52,-.06,.011,.3,.5]],it,{deck:vt,inner:gi,rail:vt,liner:vt,stripe:st});for(const[o,a,s]of[[-1.24,.57,.3],[-.15,.665,.36],[.92,.545,.32]]){e.box(a*2,.046,.245,0,s-.023,o,vt);for(const r of[-1,1])e.beam([r*a*.7,.107,o],[r*a*.85,s-.048,o],.055,.084,vt)}e.box(.92,.048,.15,0,.258,-.62,vt),et(e,[[-.31,.18,.355,.39],[-.24,.215,.355,.405],[-.06,.21,.355,.405],[.01,.18,.355,.39]],Ps,{side:Di});for(const o of[-1,1])e.post(o*.69,.335,-.52,.061,.029,Ce,6),e.torus(o*.69,.43,-.52,.037,.01,Ce,{n:4,m:8,flat:!1}),t&&(Bt(e,[o*.33,.34,-1.41],[o*.32,.38,.63],.021,vt,7),et(e,[[.62,.021,.36,.4],[.77,.063,.36,.4],[1.17,.071,.36,.387],[1.26,.05,.36,.38]],vt,{x:o*.32}))}function lh(e){ls(e,[[-3.98,.73,.68,.13,.47,.7,.69],[-3.49,1.04,.7,.35,.72,.68,.72],[-3.21,1.13,.72,.44,.82,.64,.39],[-2.36,1.28,.74,.55,.98,.61,.39],[-1.53,1.34,.77,.66,1.02,.55,.42],[-.94,1.35,.8,.72,1.03,.46,.81],[.25,1.31,.83,.73,.98,.5,.86],[1.55,1.12,.88,.61,.81,.54,.92],[2.72,.76,.94,.38,.5,.46,.97],[3.55,.37,1,.14,.22,.46,1.02],[4.1,.023,1.06,-.13,.011,.36,1.06]],it,{inner:vt,stripe:Ei}),et(e,[[-.94,.037,-1.01,-.38],[-.62,.107,-1.04,-.46],[.45,.08,-.85,-.48],[.78,.032,-.57,-.46]],Ge),et(e,[[-3.53,.024,-.77,-.08],[-3.22,.036,-.66,-.11]],Ge),et(e,[[-1.4,.83,.73,1.25],[-1.14,.94,.73,1.36],[.13,.91,.79,1.38],[1.12,.75,.85,1.29],[1.91,.49,.89,1.09],[2.2,.3,.92,.98]],st);for(const a of[-1,1]){e.beam([a*.929,1.18,-1.03],[a*.906,1.19,.05],.025,.105,ts),e.beam([a*.882,1.19,.19],[a*.773,1.13,.94],.024,.1,ts),et(e,[[-3.23,.145,.71,1.36],[-2.84,.22,.68,1.43],[-1.64,.22,.72,1.43]],vt,{x:a*.7,side:st});const s=[[.87,.76,-3.69],[1.22,.74,-2.36],[1.31,.8,-.48],[1.08,.91,1.58],[.62,.99,2.99],[.12,1.06,3.92]];uo(e,s.map(([r,n,i])=>[a*r,n+.44,i]),.012,Fo,4);for(const[r,n,i]of s)Bt(e,[a*r,n,i],[a*r,n+.44,i],.014,Ce,4);xr(e,a*.79,.72,-3.62,.8),e.post(a*.99,.777,-1.32,.08,.086,Ce,8,.052),e.post(a*.99,.857,-1.32,.045,.052,Fo,8,.084);for(const r of[-.107,0,.107])e.box(.012,.011,1.24,a*.7+r,1.435,-2.29,gi)}e.box(.71,.032,.47,0,1.39,-.93,vt),e.box(.67,.3,.045,0,1.09,-1.412,vt),Bt(e,[0,.56,-3.6],[.1,1.16,-2.92],.039,vt,6),Bt(e,[.1,1.16,-2.92],[.42,1.49,-2.5],.018,Ce,6),Bt(e,[0,1.34,.42],[0,9.46,.32],.052,Ce,8),Bt(e,[0,2.12,.42],[0,2.21,-2.64],.049,Ce);const o=[[-2.7,.045],[-2.42,.11],[-2.04,.1],[-2,.1],[-1.54,.155],[-1.12,.125],[-1.08,.125],[-.65,.169],[-.25,.15],[-.21,.15],[.31,.178]].map(([a,s])=>Array.from({length:8},(r,n)=>{const i=n*Math.PI/4;return[s*Math.cos(i),2.2+s*(1+Math.sin(i))*(1+(a+2.7)*.071),a]}));for(const[a,s]of o.slice(0,-1).entries()){const r=[2,5,8].includes(a)?oh:Xc;Cn(e,[s,o[a+1]],Array(8).fill(r),r,.8)}for(const a of[[0,.72,-3.82],[0,1.06,4.01]])Bt(e,a,[0,9.43,.32],.011,Fo,4);Bt(e,[0,1.21,3.94],[0,8.86,.58],.042,Ps,6);for(const a of[-1,1]){const s=[a*.73,5.09,.37];Bt(e,[0,5.14,.37],s,.025,Ce,5),uo(e,[[a*1.26,.85,.24],s,[0,9.36,.32]],.011,Fo,4)}}const U0={c:"#82705e",s:7,m:3},$1={c:"#eee9de",s:7,m:4},el={c:"#bea983",m:4};function ch(e){e.post(0,0,0,.966,.113,U0,9,.106),e.post(0,.966,0,.024,.119,Ge,14,.114),e.post(0,.99,0,.01,.114,Ce,14,.037),e.post(0,.908,0,.025,.116,Ce,9)}function fh(e){const o=[[0,-.25],[.13,-.224],[.215,-.165],[.252,-.09],[.265,.013],[.263,.085],[.251,.16],[.222,.229],[.183,.277],[.124,.318],[.067,.343],[0,.35]],a={c:"#ede9d7",s:7,m:2},s={c:"#be563a",m:2},r=o.map(i=>new Re(...i)),n=new nn(r,28);for(const[i,l,c]of[[0,3,Ge],[3,6,a],[6,8,s],[8,11,a]]){const f=new nn(r.slice(i,l+1),28);for(let h=0;h<=28;h++)for(let d=i;d<=l;d++){const u=h*r.length+d,p=n.attributes.normal;f.attributes.normal.setXYZ(h*(l-i+1)+d-i,p.getX(u),p.getY(u),p.getZ(u))}e.add(f,c)}e.torus(0,.386,0,.047,.012,Fo,{n:6,m:16,flat:!1})}function dh(e){for(const s of[-1.45,1.45]){for(const r of[-2.2,2.2])e.box(.091,3.18,.091,s,.1,r,Ce),e.box(.43,.048,.43,s,-1.47,r,Ce),e.box(.115,.07,.115,s,1.665,r,Ge),Bt(e,[s,-.43,r],[s,.31,r*.6],.031,Ce,4),Bt(e,[s,.28,r],[s*.47,.25,r],.035,Ce,5);e.box(.095,.11,4.48,s,.21,0,Ce),e.box(.15,.105,4.32,s*.43,.255,0,Ge,{rz:Math.sign(s)*.19})}for(const s of[-2.2,2.2])e.box(2.97,.12,.1,0,.021,s,Ce);const t=1.54,o=1.28,a=2.2;e.box(.15,.21,.23,1.46,o,a,Ge),e.add(new nr(.37,.023,4,16).rotateY(Math.PI/2).translate(t,o,a),Ce);for(let s=0;s<3;s++){const r=2.094*s;Bt(e,[t,o,a],[t,o+.37*Math.sin(r),a+.37*Math.cos(r)],.015,Ce,4)}Bt(e,[t,o,a+.32],[t+.12,o,a+.32],.022,Ge,5)}function hh(e){const t=[[-1.6,2.78],[-1.46,2.96],[-1.19,3.1],[-.77,3.19],[0,3.235],[.77,3.19],[1.19,3.1],[1.46,2.96],[1.6,2.78]];for(const s of[-2.2,2.2])for(const r of[-1,1]){const n=r*1.425;e.post(n,1.54,s,1.17,.039,Ce,8),e.post(n,1.56,s,.1,.065,Ce,8),Bt(e,[n,2.37,s],[r*1.13,3.025,s],.024,Ce,6)}for(const s of[-3.14,-2.2,0,2.2,3.14])uo(e,t.map(([r,n])=>[r,n-.087,s]),.026,Ce,6);for(const s of[-1.49,0,1.49])e.box(.052,.054,6.4,s,s===0?3.105:2.68,0,Ce);function o(s){const r=s.flat(2),n=[],i=s[0].length;for(let c=0;c<s.length-1;c++)for(let f=0;f<i-1;f++){const h=c*i+f;n.push(h,h+i,h+1,h+1,h+i,h+i+1)}const l=new lt;l.setAttribute("position",new Je(r,3)),l.setIndex(n),l.computeVertexNormals(),e.add(l,$1)}const a=Array.from({length:13},(s,r)=>6.6*(r/12-.5));o(a.map(s=>t.map(([r,n])=>[r,n-.027*Math.cos(s*Math.PI/2.2)**2,s])));for(const s of[-1,1]){const r=Array.from({length:49},(n,i)=>{const l=6.6*(i/48-.5),c=2.57+.045*Math.cos(i*Math.PI/4);return[[s*1.6,2.78-.027*Math.cos(l*Math.PI/2.2)**2,l],[s*1.603,c,l]]});o(r),uo(e,r.map(n=>n[1]),.009,$1,3)}}function uh(e){const t={c:"#304146",m:2};for(const o of[-.77,.77])e.box(.56,.39,2.19,o,-.005,0,t),e.box(.108,.21,2.36,o,.241,0,U0);for(let o=0;o<14;o++)e.box(.163,.059,2.4,(o-6.5)*.17,.399,0,o%4===1?U0:vt);for(const o of[-1.16,1.16])e.box(2.38,.134,.08,0,.324,o,vt);for(const o of[-1.155,1.155]){e.box(.09,.134,2.25,o,.324,0,vt);for(const a of[-.75,.75]){const s=new Yf(.065,.26,3,8).rotateX(Math.PI/2);e.add(s.translate(o*1.034,.305,a),Ge)}}for(const o of[-.225,.225])uo(e,[[o,.427,.83],[o,.74,.83],[o,.84,.92],[o,.84,1.13],[o,.74,1.27],[o,-.53,1.27]],.023,Fo,6);for(const o of[-.37,-.1,.17,.44])Bt(e,[-.225,o,1.27],[.225,o,1.27],.024,Ce,5);xr(e,.98,.43,-.94),xr(e,-.98,.43,.77,.86);for(let o=0;o<3;o++){const a=new nr(.095+o*.019,.01,4,12).rotateX(Math.PI/2).scale(1,1,1.42);e.add(a.translate(.79,.438,-.68),el)}uo(e,[[.8,.45,-.83],[.89,.45,-.92],[.98,.49,-.97]],.011,el,5)}const f1={runabout:Zd,pontoon:_d,fishing:Jd,rowboat:_1,jetski:ah,kayak:rh,canoe:ih,paddleboard:nh,sailboat:lh,cruiser:$d,rowed:e=>_1(e,!1),pile:ch,lift:dh,canopy:hh,raft:uh,buoy:fh,stone(e){const t=new ir(1,4),o=t.attributes.position,a=new Map;e.add(t,{c:"#9e9585",s:7,m:Xt});const s=t.attributes.color,r=new Nt("#766f63"),n=new Nt("#c8bdab"),i=[];for(let f=0;f<o.count;f++){const h=o.getX(f),d=o.getY(f),u=o.getZ(f),p=.94+.09*Math.sin(3*h+2*d-.7*u)+.065*Math.sin(4*u-3*d)+.033*Math.cos(6*h+4*u),g=Math.min(d*p,.72+.17*h-.19*u);o.setXYZ(f,h*p*.91+.15*d,g*.59-.12*h+.035*u,u*p*.69+.09*h*d);const v=.5+.5*Math.sin(19*d+8*h+2*Math.sin(3*u+2*h)),m=r.clone().lerp(n,.16*v+.28*v**6);s.setXYZ(f,m.r,m.g,m.b);const b=[h,d,u].map(y=>Math.round(y*1e5)).join(",");i.push(b),a.has(b)||a.set(b,new fe)}t.computeVertexNormals();const l=t.attributes.normal,c=new fe;for(let f=0;f<l.count;f++)a.get(i[f]).add(c.fromBufferAttribute(l,f));for(let f=0;f<l.count;f++)c.fromBufferAttribute(l,f).lerp(a.get(i[f]).normalize(),.88).normalize(),l.setXYZ(f,c.x,c.y,c.z)},reeds(e){tl(e,34,.62,1.5,.02,"#46561f","#76803a",3);for(let t=0;t<7;t++){const o=t*2.4,a=.12+.35*(t*37%10/10),s=Math.cos(o)*a,r=Math.sin(o)*a;e.post(s,1.25,r,.24,.017,{c:"#573b22",m:ze},5),e.bar([s*.9,0,r*.9],[s,1.5,r],.006,{c:"#7d8446",m:ze},3)}},cordgrass(e){tl(e,42,.8,.95,.018,"#566326","#8e8a4a",3)},lily(e){for(let t=0;t<9;t++){const o=t*2.39996,a=.16+.2*Math.sqrt(t)*.95,s=.15+.07*(t*53%10/10),r=new ns(s,10,.3,Math.PI*2-.5);r.applyMatrix4(new je().makeRotationX(-Math.PI/2).premultiply(new je().makeRotationY(o*1.7)).premultiply(new je().makeTranslation(Math.cos(o)*a,.004*t%.015,Math.sin(o)*a))),e.add(r,{c:t%3?"#4d7a35":"#5f8a3e",m:ze})}for(let t=0;t<5;t++)e.ball(.2+Math.cos(t*1.257)*.05,.07,.1+Math.sin(t*1.257)*.05,.045,{c:"#efe6ea",m:ze},4,2,1.4);e.ball(.2,.08,.1,.035,{c:"#e7bd4c",m:ze},5,4)}};function tl(e,t,o,a,s,r,n,i){const l=[],c=[],f=[],h=new Nt(r),d=new Nt(n);for(let p=0;p<t;p++){const g=p*2.39996,v=o*Math.sqrt((p+.5)/t),m=Math.cos(g)*v,b=Math.sin(g)*v,y=a*(.62+.38*(p*71%17/17)),w=.18+.3*(p*29%11/11),C=g+p,M=l.length/3;for(let S=0;S<=i;S++){const A=S/i,B=w*A*A*y*.6,E=s*(1-A*.92),L=m+Math.cos(C)*B,N=b+Math.sin(C)*B,z=h.clone().lerp(d,A);if(l.push(L-Math.sin(C)*E,y*A,N+Math.cos(C)*E,L+Math.sin(C)*E,y*A,N-Math.cos(C)*E),c.push(z.r,z.g,z.b,z.r,z.g,z.b),S<i){const R=M+S*2;f.push(R,R+1,R+2,R+1,R+3,R+2)}}}const u=new lt;u.setAttribute("position",new Je(l,3)),u.setAttribute("normal",new Je(l.flatMap((p,g)=>g%3===0?[p*.5,.86,l[g+2]*.5]:[]),3)),u.setIndex(f),e.add(u,{c:"#ffffff",m:ze}),e.parts.at(-1).setAttribute("color",new Je(c,3))}const ph={runabout:420,pontoon:460,fishing:420,rowboat:420,jetski:420,kayak:420,canoe:420,paddleboard:420,sailboat:560,cruiser:560,pile:340,lift:300,canopy:460,raft:300,buoy:200,stone:150,reeds:150,cordgrass:150,lily:110},ol=new Set(["runabout","pontoon","fishing","rowboat","jetski","kayak","canoe","paddleboard","sailboat","cruiser"]);function gh(e){const t=new ho;return f1[e](t),t.build()}function vh(e){const t=new ho;f1[e](t);const o=(t.lids??[]).filter(n=>n.length>1),a=[],s=[];for(const n of o){const i=a.length/3;for(const[l,c,f]of n)a.push(-l,c,f,l,c,f);for(let l=0;l+1<n.length;l++){const c=i+l*2;s.push(c,c+2,c+1,c+1,c+2,c+3)}}if(!s.length)return null;const r=new lt;return r.setAttribute("position",new Je(a,3)),r.setIndex(s),r}function mh(e){return Sn(new rn({colorWrite:!1,side:ht}),e)}function bh(e){const t=qc(),o=t.onBeforeCompile;return t.side=ht,t.onBeforeCompile=(a,s)=>{o(a,s),a.uniforms.uFloat=e,a.fragmentShader=a.fragmentShader.replace("diffuseColor.rgb=c;",`
      if (vClass>.5 && vClass<1.5 && vTone.b>1.85*vTone.r && vTone.g>1.5*vTone.r) {
        gRough=.115;gMetal=.78;c=mix(c,vec3(.31,.39,.42),.44);
      }
      if (vClass>4.5 && vClass<5.5) {
        vec2 grain=vec2(vLocal.x*.7+vLocal.z,vLocal.y-vLocal.x*.45);
        float mica=rFine(grain*116.,px*85.);
        c*=.77+.45*mica;
        c+=vec3(.075,.072,.065)*smoothstep(.62,.83,mica);
      }
      if (vClass>5.5 && vClass<6.5) {
        float pitch=(vLocal.z+.25*abs(vLocal.x))/.075;
        c*=1.-.4*rLine(pitch,.23,fwidth(pitch))*(1.-smoothstep(.28,.55,vLocal.z));
        gRough=mix(.82,.36,smoothstep(.28,.68,vLocal.z));
      }
      diffuseColor.rgb=c;`),a.vertexShader=a.vertexShader.replace("attribute vec2 aVariant;","attribute vec2 aVariant;uniform float uFloat;").replace("vTone*=instanceColor;","vTone=uv.x>6.5?color*instanceColor:color;").replace("if (uv.x>.5) vTone=","if (uv.x>.5 && uv.x<6.5) vTone=").replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        #ifdef USE_INSTANCING
        if (uv.y==5.) {
          float lean=.23*mod(floor(aVariant.x+.5),3.);
          objectNormal=normalize(vec3(normal.x,normal.y-lean*normal.x,normal.z));
        }
        #endif`).replace("#include <project_vertex>",`
        #ifdef USE_INSTANCING
        if (uv.y==5.) transformed.x+=transformed.y*.23*mod(floor(aVariant.x+.5),3.);
        if (aVariant.y>0.) {
          float seed=instanceMatrix[3].x*.37+instanceMatrix[3].z*.53,k=aVariant.y;
          float roll=sin(uFloat*1.13+seed)*.028*k,pitch=sin(uFloat*.83+seed*1.7)*.016*k;
          transformed.y+=sin(uFloat*.95+seed*.6)*.035*k+transformed.x*roll+transformed.z*pitch;
          transformed.x-=transformed.y*roll;
        }
        #endif
        #include <project_vertex>`)},t.customProgramCacheKey=()=>"water-float",t}function Hv(e){const t=new Map,o={};for(const a of Object.keys(f1)){const s=ph[a];if(!s)continue;t.has(s)||t.set(s,Sn(bh(e),s));const r=gh(a),n=/runabout|pontoon|fishing|cruiser|sailboat|canopy/.test(a),i=ol.has(a)?vh(a):null;i&&!t.has("lid"+s)&&t.set("lid"+s,mh(s)),o[`${ol.has(a)?"boat":"water"}.${a}`]=i?{parts:[{geometry:r,material:t.get(s),castShadow:n},{geometry:i,material:t.get("lid"+s),castShadow:!1,renderOrder:.5}],range:s}:{geometry:r,material:t.get(s),range:s,castShadow:n}}return o}function Uv(e,{mirror:t=!1}={}){return{waterDock:Ho(Kc(),"deck"),waterDeep:jc(e,{deep:!0,mirror:t}),bedDeep:qd(),poolShell:new oo({color:"#8fb9c2"})}}var xh=(()=>{const e=new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),t=new Float32Array([0,0,2,0,0,2]),o=new lt;return o.setAttribute("position",new Oe(e,3)),o.setAttribute("uv",new Oe(t,2)),o})(),Go=class G0{static get fullscreenGeometry(){return xh}constructor(t="Pass",o=new ss,a=new mr){this.name=t,this.renderer=null,this.scene=o,this.camera=a,this.screen=null,this.rtt=!0,this.needsSwap=!0,this.needsDepthBlit=!1,this.needsDepthTexture=!1,this.enabled=!0}get renderToScreen(){return!this.rtt}set renderToScreen(t){if(this.rtt===t){const o=this.fullscreenMaterial;o!==null&&(o.needsUpdate=!0),this.rtt=!t}}set mainScene(t){}set mainCamera(t){}setRenderer(t){this.renderer=t}isEnabled(){return this.enabled}setEnabled(t){this.enabled=t}get fullscreenMaterial(){return this.screen!==null?this.screen.material:null}set fullscreenMaterial(t){let o=this.screen;o!==null?o.material=t:(o=new Pt(G0.fullscreenGeometry,t),o.frustumCulled=!1,this.scene===null&&(this.scene=new ss),this.scene.add(o),this.screen=o)}getFullscreenMaterial(){return this.fullscreenMaterial}setFullscreenMaterial(t){this.fullscreenMaterial=t}getDepthTexture(){return null}setDepthTexture(t,o=Dr){}render(t,o,a,s,r){throw new Error("Render method not implemented!")}setSize(t,o){}initialize(t,o,a){}dispose(){for(const t of Object.keys(this)){const o=this[t];(o instanceof At||o instanceof Lc||o instanceof hi||o instanceof G0)&&this[t].dispose()}this.fullscreenMaterial!==null&&this.fullscreenMaterial.dispose()}},wh=class extends Go{constructor(){super("ClearMaskPass",null,null),this.needsSwap=!1}render(e,t,o,a,s){const r=e.state.buffers.stencil;r.setLocked(!1),r.setTest(!1)}},yh=`#ifdef COLOR_WRITE
#include <common>
#include <dithering_pars_fragment>
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
#endif
#ifdef DEPTH_WRITE
#include <packing>
#ifdef GL_FRAGMENT_PRECISION_HIGH
uniform highp sampler2D depthBuffer;
#else
uniform mediump sampler2D depthBuffer;
#endif
float readDepth(const in vec2 uv){
#if DEPTH_PACKING == 3201
return unpackRGBAToDepth(texture2D(depthBuffer,uv));
#else
return texture2D(depthBuffer,uv).r;
#endif
}
#endif
#ifdef USE_WEIGHTS
uniform vec4 channelWeights;
#endif
uniform float opacity;varying vec2 vUv;void main(){
#ifdef COLOR_WRITE
vec4 texel=texture2D(inputBuffer,vUv);
#ifdef USE_WEIGHTS
texel*=channelWeights;
#endif
gl_FragColor=opacity*texel;
#ifdef COLOR_SPACE_CONVERSION
#include <colorspace_fragment>
#endif
#include <dithering_fragment>
#else
gl_FragColor=vec4(0.0);
#endif
#ifdef DEPTH_WRITE
gl_FragDepth=readDepth(vUv);
#endif
}`,d1="varying vec2 vUv;void main(){vUv=position.xy*0.5+0.5;gl_Position=vec4(position.xy,1.0,1.0);}",Ah=class extends yt{constructor(){super({name:"CopyMaterial",defines:{COLOR_SPACE_CONVERSION:"1",DEPTH_PACKING:"0",COLOR_WRITE:"1"},uniforms:{inputBuffer:new Qe(null),depthBuffer:new Qe(null),channelWeights:new Qe(null),opacity:new Qe(1)},blending:Er,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:yh,vertexShader:d1}),this.depthFunc=Jf}get inputBuffer(){return this.uniforms.inputBuffer.value}set inputBuffer(e){const t=e!==null;this.colorWrite!==t&&(t?this.defines.COLOR_WRITE=!0:delete this.defines.COLOR_WRITE,this.colorWrite=t,this.needsUpdate=!0),this.uniforms.inputBuffer.value=e}get depthBuffer(){return this.uniforms.depthBuffer.value}set depthBuffer(e){const t=e!==null;this.depthWrite!==t&&(t?this.defines.DEPTH_WRITE=!0:delete this.defines.DEPTH_WRITE,this.depthTest=t,this.depthWrite=t,this.needsUpdate=!0),this.uniforms.depthBuffer.value=e}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}get colorSpaceConversion(){return this.defines.COLOR_SPACE_CONVERSION!==void 0}set colorSpaceConversion(e){this.colorSpaceConversion!==e&&(e?this.defines.COLOR_SPACE_CONVERSION=!0:delete this.defines.COLOR_SPACE_CONVERSION,this.needsUpdate=!0)}get channelWeights(){return this.uniforms.channelWeights.value}set channelWeights(e){e!==null?(this.defines.USE_WEIGHTS="1",this.uniforms.channelWeights.value=e):delete this.defines.USE_WEIGHTS,this.needsUpdate=!0}setInputBuffer(e){this.uniforms.inputBuffer.value=e}getOpacity(e){return this.uniforms.opacity.value}setOpacity(e){this.uniforms.opacity.value=e}},Jc=class extends Go{constructor(e,t=!0){super("CopyPass"),this.fullscreenMaterial=new Ah,this.needsSwap=!1,this.renderTarget=e,e===void 0&&(this.renderTarget=new At(1,1,{minFilter:$e,magFilter:$e,stencilBuffer:!1,depthBuffer:!1}),this.renderTarget.texture.name="CopyPass.Target"),this.autoResize=t}get resize(){return this.autoResize}set resize(e){this.autoResize=e}get texture(){return this.renderTarget.texture}getTexture(){return this.renderTarget.texture}setAutoResizeEnabled(e){this.autoResize=e}render(e,t,o,a,s){this.fullscreenMaterial.inputBuffer=t.texture,e.setRenderTarget(this.renderToScreen?null:this.renderTarget),e.render(this.scene,this.camera)}setSize(e,t){this.autoResize&&this.renderTarget.setSize(e,t)}initialize(e,t,o){o!==void 0&&(this.renderTarget.texture.type=o,o!==Fa?this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1":e!==null&&e.outputColorSpace===Lo&&(this.renderTarget.texture.colorSpace=Lo))}},al=new Nt,h1=class extends Go{constructor(e=!0,t=!0,o=!1){super("ClearPass",null,null),this.needsSwap=!1,this.color=e,this.depth=t,this.stencil=o,this.overrideClearColor=null,this.overrideClearAlpha=-1}setClearFlags(e,t,o){this.color=e,this.depth=t,this.stencil=o}getOverrideClearColor(){return this.overrideClearColor}setOverrideClearColor(e){this.overrideClearColor=e}getOverrideClearAlpha(){return this.overrideClearAlpha}setOverrideClearAlpha(e){this.overrideClearAlpha=e}render(e,t,o,a,s){const r=this.overrideClearColor,n=this.overrideClearAlpha,i=e.getClearAlpha(),l=r!==null,c=n>=0;l?(e.getClearColor(al),e.setClearColor(r,c?n:i)):c&&e.setClearAlpha(n),e.setRenderTarget(this.renderToScreen?null:t),e.clear(this.color,this.depth,this.stencil),l?e.setClearColor(al,i):c&&e.setClearAlpha(i)}},Mh=class extends Go{constructor(e,t){super("MaskPass",e,t),this.needsSwap=!1,this.clearPass=new h1(!1,!1,!0),this.inverse=!1}set mainScene(e){this.scene=e}set mainCamera(e){this.camera=e}get inverted(){return this.inverse}set inverted(e){this.inverse=e}get clear(){return this.clearPass.enabled}set clear(e){this.clearPass.enabled=e}getClearPass(){return this.clearPass}isInverted(){return this.inverted}setInverted(e){this.inverted=e}render(e,t,o,a,s){const r=e.getContext(),n=e.state.buffers,i=this.scene,l=this.camera,c=this.clearPass,f=this.inverted?0:1,h=1-f;n.color.setMask(!1),n.depth.setMask(!1),n.color.setLocked(!0),n.depth.setLocked(!0),n.stencil.setTest(!0),n.stencil.setOp(r.REPLACE,r.REPLACE,r.REPLACE),n.stencil.setFunc(r.ALWAYS,f,4294967295),n.stencil.setClear(h),n.stencil.setLocked(!0),this.clearPass.enabled&&(this.renderToScreen?c.render(e,null):(c.render(e,t),c.render(e,o))),this.renderToScreen?(e.setRenderTarget(null),e.render(i,l)):(e.setRenderTarget(t),e.render(i,l),e.setRenderTarget(o),e.render(i,l)),n.color.setLocked(!1),n.depth.setLocked(!1),n.stencil.setLocked(!1),n.stencil.setFunc(r.EQUAL,1,4294967295),n.stencil.setOp(r.KEEP,r.KEEP,r.KEEP),n.stencil.setLocked(!0)}};function Sh(e,t){const o=e.getContext();if(t<=0||typeof o.renderbufferStorageMultisample!="function")return 0;const a=o.getParameter(o.MAX_SAMPLES),s=Math.min(t,a);if(s<=0)return 0;const r=o.getParameter(o.RENDERBUFFER_BINDING),n=o.createRenderbuffer();try{return o.bindRenderbuffer(o.RENDERBUFFER,n),o.renderbufferStorageMultisample(o.RENDERBUFFER,s,o.RGBA8,1,1),s}catch{return 0}finally{o.bindRenderbuffer(o.RENDERBUFFER,r),o.deleteRenderbuffer(n)}}var Xi=1/1e3,Ch=1e3,Dh=class{constructor(){this.startTime=performance.now(),this.previousTime=0,this.currentTime=0,this._delta=0,this._elapsed=0,this._fixedDelta=1e3/60,this.timescale=1,this.useFixedDelta=!1,this._autoReset=!1}get autoReset(){return this._autoReset}set autoReset(e){typeof document<"u"&&document.hidden!==void 0&&(e?document.addEventListener("visibilitychange",this):document.removeEventListener("visibilitychange",this),this._autoReset=e)}get delta(){return this._delta*Xi}get fixedDelta(){return this._fixedDelta*Xi}set fixedDelta(e){this._fixedDelta=e*Ch}get elapsed(){return this._elapsed*Xi}update(e){this.useFixedDelta?this._delta=this.fixedDelta:(this.previousTime=this.currentTime,this.currentTime=(e!==void 0?e:performance.now())-this.startTime,this._delta=this.currentTime-this.previousTime),this._delta*=this.timescale,this._elapsed+=this._delta}reset(){this._delta=0,this._elapsed=0,this.currentTime=performance.now()-this.startTime}getDelta(){return this.delta}getElapsed(){return this.elapsed}handleEvent(e){document.hidden||(this.currentTime=performance.now()-this.startTime)}dispose(){this.autoReset=!1}},Eh=class{constructor(e=null,{depthBuffer:t=!0,stencilBuffer:o=!1,multisampling:a=0,frameBufferType:s=Fa}={}){this.renderer=null,this.inputBuffer=this.createBuffer(t,o,s,a),this.outputBuffer=this.inputBuffer.clone(),this.copyPass=new Jc,this.depthRenderTarget=null,this.passes=[],this.timer=new Dh,this.autoRenderToScreen=!0,this.setRenderer(e)}get stableDepthTexture(){return this.depthRenderTarget===null?null:this.depthRenderTarget.depthTexture}get multisampling(){return this.inputBuffer.samples}set multisampling(e){const t=this.renderer===null?e:Sh(this.renderer,e);this.multisampling!==t&&(this.inputBuffer.samples=t,this.outputBuffer.samples=t,this.inputBuffer.dispose(),this.outputBuffer.dispose())}getTimer(){return this.timer}getRenderer(){return this.renderer}setRenderer(e){if(this.renderer=e,e!==null){const t=e.getSize(new Re),o=e.getContext().getContextAttributes().alpha,a=this.inputBuffer.texture.type;a===Fa&&e.outputColorSpace===Lo&&(this.inputBuffer.texture.colorSpace=Lo,this.outputBuffer.texture.colorSpace=Lo,this.inputBuffer.dispose(),this.outputBuffer.dispose());const s=this.multisampling;this.multisampling=s,e.autoClear=!1,this.setSize(t.width,t.height);for(const r of this.passes)r.initialize(e,o,a)}}replaceRenderer(e,t=!0){const o=this.renderer,a=o.domElement.parentNode;return this.setRenderer(e),t&&a!==null&&(a.removeChild(o.domElement),a.appendChild(e.domElement)),o}createDepthTexture(){const e=new _n;e.name="EffectComposer.InputDepth",this.inputBuffer.stencilBuffer?(e.format=Kf,e.type=Xf):e.type=as;const t=new _n;t.format=e.format,t.type=e.type,t.name="EffectComposer.OutputDepth";const o=new _n;o.format=e.format,o.type=e.type,o.name="EffectComposer.StableDepth",this.inputBuffer.depthTexture=e,this.outputBuffer.depthTexture=t,this.inputBuffer.dispose(),this.outputBuffer.dispose();const{width:a,height:s}=this.inputBuffer;this.depthRenderTarget=new At(a,s,{depthBuffer:!0,stencilBuffer:this.inputBuffer.stencilBuffer,depthTexture:o})}blitDepthBuffer(e){const t=this.renderer,o=this.depthRenderTarget,a=t.properties,s=t.getContext();t.setRenderTarget(o);const r=a.get(e).__webglFramebuffer,n=a.get(o).__webglFramebuffer,i=e.stencilBuffer?s.DEPTH_BUFFER_BIT|s.STENCIL_BUFFER_BIT:s.DEPTH_BUFFER_BIT;s.bindFramebuffer(s.READ_FRAMEBUFFER,r),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,n),s.blitFramebuffer(0,0,e.width,e.height,0,0,o.width,o.height,i,s.NEAREST),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),t.setRenderTarget(null)}deleteDepthTexture(){const e=this.stableDepthTexture;for(const t of this.passes)t.getDepthTexture()===e&&t.setDepthTexture(null);this.depthRenderTarget!==null&&(this.depthRenderTarget.dispose(),this.depthRenderTarget=null),this.inputBuffer.depthTexture!==null&&(this.inputBuffer.depthTexture.dispose(),this.inputBuffer.depthTexture=null),this.outputBuffer.depthTexture!==null&&(this.outputBuffer.depthTexture.dispose(),this.outputBuffer.depthTexture=null)}createBuffer(e,t,o,a){const s=this.renderer,r=s===null?new Re:s.getDrawingBufferSize(new Re),n=new At(r.width,r.height,{minFilter:$e,magFilter:$e,samples:a,stencilBuffer:t,depthBuffer:e,type:o});return o===Fa&&s!==null&&s.outputColorSpace===Lo&&(n.texture.colorSpace=Lo),n.texture.name="EffectComposer.Buffer",n.texture.generateMipmaps=!1,n}setMainScene(e){for(const t of this.passes)t.mainScene=e}setMainCamera(e){for(const t of this.passes)t.mainCamera=e}addPass(e,t){const o=this.passes,a=this.renderer,s=a.getDrawingBufferSize(new Re),r=a.getContext().getContextAttributes().alpha,n=this.inputBuffer.texture.type;if(e.renderer=a,e.setSize(s.width,s.height),e.initialize(a,r,n),this.autoRenderToScreen&&(o.length>0&&(o[o.length-1].renderToScreen=!1),e.renderToScreen&&(this.autoRenderToScreen=!1)),t!==void 0?o.splice(t,0,e):o.push(e),this.autoRenderToScreen&&(o[o.length-1].renderToScreen=!0),e.needsDepthTexture||this.depthRenderTarget!==null)if(this.depthRenderTarget===null){this.createDepthTexture();for(const i of o)i.setDepthTexture(this.stableDepthTexture)}else e.setDepthTexture(this.stableDepthTexture)}removePass(e){const t=this.passes,o=t.indexOf(e);if(o!==-1&&t.splice(o,1).length>0){const r=this.stableDepthTexture;if(r!==null){const n=(l,c)=>l||c.needsDepthTexture;t.reduce(n,!1)||(e.getDepthTexture()===r&&e.setDepthTexture(null),this.deleteDepthTexture())}this.autoRenderToScreen&&o===t.length&&(e.renderToScreen=!1,t.length>0&&(t[t.length-1].renderToScreen=!0))}}removeAllPasses(){const e=this.passes;this.deleteDepthTexture(),e.length>0&&(this.autoRenderToScreen&&(e[e.length-1].renderToScreen=!1),this.passes=[])}render(e){const t=this.renderer,o=this.copyPass;let a=this.inputBuffer,s=this.outputBuffer,r,n=!1;e===void 0&&(this.timer.update(),e=this.timer.getDelta());for(const i of this.passes)if(i.enabled){if(i.render(t,a,s,e,n),i.needsDepthBlit&&this.depthRenderTarget!==null&&this.blitDepthBuffer(a),i.needsSwap){if(n){o.renderToScreen=i.renderToScreen;const l=t.getContext(),c=t.state.buffers.stencil;c.setFunc(l.NOTEQUAL,1,4294967295),o.render(t,a,s,e,n),c.setFunc(l.EQUAL,1,4294967295)}r=a,a=s,s=r}i instanceof Mh?n=!0:i instanceof wh&&(n=!1)}}setSize(e,t,o){const a=this.renderer,s=a.getSize(new Re);(e===void 0||t===void 0)&&(e=s.width,t=s.height),(s.width!==e||s.height!==t)&&a.setSize(e,t,o);const r=a.getDrawingBufferSize(new Re);this.inputBuffer.setSize(r.width,r.height),this.outputBuffer.setSize(r.width,r.height),this.depthRenderTarget!==null&&this.depthRenderTarget.setSize(r.width,r.height);for(const n of this.passes)n.setSize(r.width,r.height)}reset(){this.dispose(),this.autoRenderToScreen=!0}dispose(){for(const e of this.passes)e.dispose();this.deleteDepthTexture(),this.inputBuffer.dispose(),this.outputBuffer.dispose(),this.copyPass.dispose(),this.timer.dispose(),this.passes=[],Go.fullscreenGeometry.dispose()}},Ha={NONE:0,DEPTH:1,CONVOLUTION:2},qe={FRAGMENT_HEAD:"FRAGMENT_HEAD",FRAGMENT_MAIN_UV:"FRAGMENT_MAIN_UV",FRAGMENT_MAIN_IMAGE:"FRAGMENT_MAIN_IMAGE",VERTEX_HEAD:"VERTEX_HEAD",VERTEX_MAIN_SUPPORT:"VERTEX_MAIN_SUPPORT"},Th=class{constructor(){this.shaderParts=new Map([[qe.FRAGMENT_HEAD,null],[qe.FRAGMENT_MAIN_UV,null],[qe.FRAGMENT_MAIN_IMAGE,null],[qe.VERTEX_HEAD,null],[qe.VERTEX_MAIN_SUPPORT,null]]),this.defines=new Map,this.uniforms=new Map,this.blendModes=new Map,this.extensions=new Set,this.attributes=Ha.NONE,this.varyings=new Set,this.uvTransformation=!1,this.readDepth=!1,this.colorSpace=e1}},Zi=!1,sl=class{constructor(e=null){this.originalMaterials=new Map,this.material=null,this.materials=null,this.materialsBackSide=null,this.materialsDoubleSide=null,this.materialsFlatShaded=null,this.materialsFlatShadedBackSide=null,this.materialsFlatShadedDoubleSide=null,this.setMaterial(e),this.meshCount=0,this.replaceMaterial=t=>{if(t.isMesh){let o;if(t.material.flatShading)switch(t.material.side){case ht:o=this.materialsFlatShadedDoubleSide;break;case Ss:o=this.materialsFlatShadedBackSide;break;default:o=this.materialsFlatShaded;break}else switch(t.material.side){case ht:o=this.materialsDoubleSide;break;case Ss:o=this.materialsBackSide;break;default:o=this.materials;break}this.originalMaterials.set(t,t.material),t.isSkinnedMesh?t.material=o[2]:t.isInstancedMesh?t.material=o[1]:t.material=o[0],++this.meshCount}}}cloneMaterial(e){if(!(e instanceof yt))return e.clone();const t=e.uniforms,o=new Map;for(const s in t){const r=t[s].value;r.isRenderTargetTexture&&(t[s].value=null,o.set(s,r))}const a=e.clone();for(const s of o)t[s[0]].value=s[1],a.uniforms[s[0]].value=s[1];return a}setMaterial(e){if(this.disposeMaterials(),this.material=e,e!==null){const t=this.materials=[this.cloneMaterial(e),this.cloneMaterial(e),this.cloneMaterial(e)];for(const o of t)o.uniforms=Object.assign({},e.uniforms),o.side=ln;t[2].skinning=!0,this.materialsBackSide=t.map(o=>{const a=this.cloneMaterial(o);return a.uniforms=Object.assign({},e.uniforms),a.side=Ss,a}),this.materialsDoubleSide=t.map(o=>{const a=this.cloneMaterial(o);return a.uniforms=Object.assign({},e.uniforms),a.side=ht,a}),this.materialsFlatShaded=t.map(o=>{const a=this.cloneMaterial(o);return a.uniforms=Object.assign({},e.uniforms),a.flatShading=!0,a}),this.materialsFlatShadedBackSide=t.map(o=>{const a=this.cloneMaterial(o);return a.uniforms=Object.assign({},e.uniforms),a.flatShading=!0,a.side=Ss,a}),this.materialsFlatShadedDoubleSide=t.map(o=>{const a=this.cloneMaterial(o);return a.uniforms=Object.assign({},e.uniforms),a.flatShading=!0,a.side=ht,a})}}render(e,t,o){const a=e.shadowMap.enabled;if(e.shadowMap.enabled=!1,Zi){const s=this.originalMaterials;this.meshCount=0,t.traverse(this.replaceMaterial),e.render(t,o);for(const r of s)r[0].material=r[1];this.meshCount!==s.size&&s.clear()}else{const s=t.overrideMaterial;t.overrideMaterial=this.material,e.render(t,o),t.overrideMaterial=s}e.shadowMap.enabled=a}disposeMaterials(){if(this.material!==null){const e=this.materials.concat(this.materialsBackSide).concat(this.materialsDoubleSide).concat(this.materialsFlatShaded).concat(this.materialsFlatShadedBackSide).concat(this.materialsFlatShadedDoubleSide);for(const t of e)t.dispose()}}dispose(){this.originalMaterials.clear(),this.disposeMaterials()}static get workaroundEnabled(){return Zi}static set workaroundEnabled(e){Zi=e}},Va=-1,Ji=class extends a1{constructor(e=null,t=Va,o=Va,a=1){super(),e!==null&&this.addEventListener("change",()=>e.setSize(this.baseSize.width,this.baseSize.height)),this.baseSize=new Re(1,1),this.preferredSize=new Re(t,o),this.target=this.preferredSize,this.s=a,this.effectiveSize=new Re,this.addEventListener("change",()=>this.updateEffectiveSize()),this.updateEffectiveSize()}updateEffectiveSize(){const e=this.baseSize,t=this.preferredSize,o=this.effectiveSize,a=this.scale;t.width!==Va?o.width=t.width:t.height!==Va?o.width=Math.round(t.height*(e.width/Math.max(e.height,1))):o.width=Math.round(e.width*a),t.height!==Va?o.height=t.height:t.width!==Va?o.height=Math.round(t.width/Math.max(e.width/Math.max(e.height,1),1)):o.height=Math.round(e.height*a)}get width(){return this.effectiveSize.width}set width(e){this.preferredWidth=e}get height(){return this.effectiveSize.height}set height(e){this.preferredHeight=e}getWidth(){return this.width}getHeight(){return this.height}get scale(){return this.s}set scale(e){this.s!==e&&(this.s=e,this.preferredSize.setScalar(Va),this.dispatchEvent({type:"change"}))}getScale(){return this.scale}setScale(e){this.scale=e}get baseWidth(){return this.baseSize.width}set baseWidth(e){this.baseSize.width!==e&&(this.baseSize.width=e,this.dispatchEvent({type:"change"}))}getBaseWidth(){return this.baseWidth}setBaseWidth(e){this.baseWidth=e}get baseHeight(){return this.baseSize.height}set baseHeight(e){this.baseSize.height!==e&&(this.baseSize.height=e,this.dispatchEvent({type:"change"}))}getBaseHeight(){return this.baseHeight}setBaseHeight(e){this.baseHeight=e}setBaseSize(e,t){(this.baseSize.width!==e||this.baseSize.height!==t)&&(this.baseSize.set(e,t),this.dispatchEvent({type:"change"}))}get preferredWidth(){return this.preferredSize.width}set preferredWidth(e){this.preferredSize.width!==e&&(this.preferredSize.width=e,this.dispatchEvent({type:"change"}))}getPreferredWidth(){return this.preferredWidth}setPreferredWidth(e){this.preferredWidth=e}get preferredHeight(){return this.preferredSize.height}set preferredHeight(e){this.preferredSize.height!==e&&(this.preferredSize.height=e,this.dispatchEvent({type:"change"}))}getPreferredHeight(){return this.preferredHeight}setPreferredHeight(e){this.preferredHeight=e}setPreferredSize(e,t){(this.preferredSize.width!==e||this.preferredSize.height!==t)&&(this.preferredSize.set(e,t),this.dispatchEvent({type:"change"}))}copy(e){this.s=e.scale,this.baseSize.set(e.baseWidth,e.baseHeight),this.preferredSize.set(e.preferredWidth,e.preferredHeight),this.dispatchEvent({type:"change"})}static get AUTO_SIZE(){return Va}},We={ADD:0,ALPHA:1,AVERAGE:2,COLOR:3,COLOR_BURN:4,COLOR_DODGE:5,DARKEN:6,DIFFERENCE:7,DIVIDE:8,DST:9,EXCLUSION:10,HARD_LIGHT:11,HARD_MIX:12,HUE:13,INVERT:14,INVERT_RGB:15,LIGHTEN:16,LINEAR_BURN:17,LINEAR_DODGE:18,LINEAR_LIGHT:19,LUMINOSITY:20,MULTIPLY:21,NEGATION:22,NORMAL:23,OVERLAY:24,PIN_LIGHT:25,REFLECT:26,SATURATION:27,SCREEN:28,SOFT_LIGHT:29,SRC:30,SUBTRACT:31,VIVID_LIGHT:32},kh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Rh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return mix(dst,src,src.a*opacity);}",Bh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=(dst.rgb+src.rgb)*0.5;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Ih="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(b.xy,a.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Ph="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=dst.rgb,b=src.rgb;vec3 c=mix(step(0.0,b)*(1.0-min(vec3(1.0),(1.0-a)/max(b,1e-9))),vec3(1.0),step(1.0,a));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",zh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=dst.rgb,b=src.rgb;vec3 c=step(0.0,a)*mix(min(vec3(1.0),a/max(1.0-b,1e-9)),vec3(1.0),step(1.0,b));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Lh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=min(dst.rgb,src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Fh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=abs(dst.rgb-src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Nh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb/max(src.rgb,1e-9);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Oh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb-2.0*dst.rgb*src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Hh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=min(dst.rgb,1.0);vec3 b=min(src.rgb,1.0);vec3 c=mix(2.0*a*b,1.0-2.0*(1.0-a)*(1.0-b),step(0.5,b));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Uh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=step(1.0,dst.rgb+src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Gh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(b.x,a.yz));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Wh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(1.0-src.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Qh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=src.rgb*max(1.0-dst.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Vh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(dst.rgb,src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",jh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=clamp(src.rgb+dst.rgb-1.0,0.0,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",qh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=min(dst.rgb+src.rgb,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Yh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=clamp(2.0*src.rgb+dst.rgb-1.0,0.0,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Kh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(a.xy,b.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Xh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb*src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Zh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(1.0-abs(1.0-dst.rgb-src.rgb),0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Jh="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return mix(dst,src,opacity);}",_h="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=2.0*src.rgb*dst.rgb;vec3 b=1.0-2.0*(1.0-src.rgb)*(1.0-dst.rgb);vec3 c=mix(a,b,step(0.5,dst.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",$h="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 src2=2.0*src.rgb;vec3 c=mix(mix(src2,dst.rgb,step(0.5*dst.rgb,src.rgb)),max(src2-1.0,vec3(0.0)),step(dst.rgb,src2-1.0));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",eu="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=min(dst.rgb*dst.rgb/max(1.0-src.rgb,1e-9),1.0);vec3 c=mix(a,src.rgb,step(1.0,src.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",tu="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(a.x,b.y,a.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",ou="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb-min(dst.rgb*src.rgb,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",au="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 src2=2.0*src.rgb;vec3 d=dst.rgb+(src2-1.0);vec3 w=step(0.5,src.rgb);vec3 a=dst.rgb-(1.0-src2)*dst.rgb*(1.0-dst.rgb);vec3 b=mix(d*(sqrt(dst.rgb)-dst.rgb),d*dst.rgb*((16.0*dst.rgb-12.0)*dst.rgb+3.0),w*(1.0-step(0.25,dst.rgb)));vec3 c=mix(a,b,w);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",su="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return src;}",ru="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(dst.rgb-src.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",nu="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=mix(max(1.0-min((1.0-dst.rgb)/(2.0*src.rgb),1.0),0.0),min(dst.rgb/(2.0*(1.0-src.rgb)),1.0),step(0.5,src.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",iu=new Map([[We.ADD,kh],[We.ALPHA,Rh],[We.AVERAGE,Bh],[We.COLOR,Ih],[We.COLOR_BURN,Ph],[We.COLOR_DODGE,zh],[We.DARKEN,Lh],[We.DIFFERENCE,Fh],[We.DIVIDE,Nh],[We.DST,null],[We.EXCLUSION,Oh],[We.HARD_LIGHT,Hh],[We.HARD_MIX,Uh],[We.HUE,Gh],[We.INVERT,Wh],[We.INVERT_RGB,Qh],[We.LIGHTEN,Vh],[We.LINEAR_BURN,jh],[We.LINEAR_DODGE,qh],[We.LINEAR_LIGHT,Yh],[We.LUMINOSITY,Kh],[We.MULTIPLY,Xh],[We.NEGATION,Zh],[We.NORMAL,Jh],[We.OVERLAY,_h],[We.PIN_LIGHT,$h],[We.REFLECT,eu],[We.SATURATION,tu],[We.SCREEN,ou],[We.SOFT_LIGHT,au],[We.SRC,su],[We.SUBTRACT,ru],[We.VIVID_LIGHT,nu]]),lu=class extends a1{constructor(e,t=1){super(),this._blendFunction=e,this.opacity=new Qe(t)}getOpacity(){return this.opacity.value}setOpacity(e){this.opacity.value=e}get blendFunction(){return this._blendFunction}set blendFunction(e){this._blendFunction=e,this.dispatchEvent({type:"change"})}getBlendFunction(){return this.blendFunction}setBlendFunction(e){this.blendFunction=e}getShaderCode(){return iu.get(this.blendFunction)}},_c=class extends a1{constructor(e,t,{attributes:o=Ha.NONE,blendFunction:a=We.NORMAL,defines:s=new Map,uniforms:r=new Map,extensions:n=null,vertexShader:i=null}={}){super(),this.name=e,this.renderer=null,this.attributes=o,this.fragmentShader=t,this.vertexShader=i,this.defines=s,this.uniforms=r,this.extensions=n,this.blendMode=new lu(a),this.blendMode.addEventListener("change",l=>this.setChanged()),this._inputColorSpace=e1,this._outputColorSpace=An}get inputColorSpace(){return this._inputColorSpace}set inputColorSpace(e){this._inputColorSpace=e,this.setChanged()}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e,this.setChanged()}set mainScene(e){}set mainCamera(e){}getName(){return this.name}setRenderer(e){this.renderer=e}getDefines(){return this.defines}getUniforms(){return this.uniforms}getExtensions(){return this.extensions}getBlendMode(){return this.blendMode}getAttributes(){return this.attributes}setAttributes(e){this.attributes=e,this.setChanged()}getFragmentShader(){return this.fragmentShader}setFragmentShader(e){this.fragmentShader=e,this.setChanged()}getVertexShader(){return this.vertexShader}setVertexShader(e){this.vertexShader=e,this.setChanged()}setChanged(){this.dispatchEvent({type:"change"})}setDepthTexture(e,t=Dr){}update(e,t,o){}setSize(e,t){}initialize(e,t,o){}dispose(){for(const e of Object.keys(this)){const t=this[e];(t instanceof At||t instanceof Lc||t instanceof hi||t instanceof Go)&&this[e].dispose()}}},cu=`#include <common>
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
#ifdef RANGE
uniform vec2 range;
#elif defined(THRESHOLD)
uniform float threshold;uniform float smoothing;
#endif
varying vec2 vUv;void main(){vec4 texel=texture2D(inputBuffer,vUv);float l=luminance(texel.rgb);float mask=1.0;
#ifdef RANGE
float low=step(range.x,l);float high=step(l,range.y);mask=low*high;
#elif defined(THRESHOLD)
mask=smoothstep(threshold,threshold+smoothing,l);
#endif
#ifdef COLOR
gl_FragColor=texel*mask;
#else
gl_FragColor=vec4(l*mask);
#endif
}`,fu=class extends yt{constructor(e=!1,t=null){super({name:"LuminanceMaterial",defines:{THREE_REVISION:yn.replace(/\D+/g,"")},uniforms:{inputBuffer:new Qe(null),threshold:new Qe(0),smoothing:new Qe(1),range:new Qe(null)},blending:Er,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:cu,vertexShader:d1}),this.colorOutput=e,this.luminanceRange=t}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get threshold(){return this.uniforms.threshold.value}set threshold(e){this.smoothing>0||e>0?this.defines.THRESHOLD="1":delete this.defines.THRESHOLD,this.uniforms.threshold.value=e}getThreshold(){return this.threshold}setThreshold(e){this.threshold=e}get smoothing(){return this.uniforms.smoothing.value}set smoothing(e){this.threshold>0||e>0?this.defines.THRESHOLD="1":delete this.defines.THRESHOLD,this.uniforms.smoothing.value=e}getSmoothingFactor(){return this.smoothing}setSmoothingFactor(e){this.smoothing=e}get useThreshold(){return this.threshold>0||this.smoothing>0}set useThreshold(e){}get colorOutput(){return this.defines.COLOR!==void 0}set colorOutput(e){e?this.defines.COLOR="1":delete this.defines.COLOR,this.needsUpdate=!0}isColorOutputEnabled(e){return this.colorOutput}setColorOutputEnabled(e){this.colorOutput=e}get useRange(){return this.luminanceRange!==null}set useRange(e){this.luminanceRange=null}get luminanceRange(){return this.uniforms.range.value}set luminanceRange(e){e!==null?this.defines.RANGE="1":delete this.defines.RANGE,this.uniforms.range.value=e,this.needsUpdate=!0}getLuminanceRange(){return this.luminanceRange}setLuminanceRange(e){this.luminanceRange=e}},du=class extends Go{constructor({renderTarget:e,luminanceRange:t,colorOutput:o,resolutionScale:a=1,width:s=Ji.AUTO_SIZE,height:r=Ji.AUTO_SIZE,resolutionX:n=s,resolutionY:i=r}={}){super("LuminancePass"),this.fullscreenMaterial=new fu(o,t),this.needsSwap=!1,this.renderTarget=e,this.renderTarget===void 0&&(this.renderTarget=new At(1,1,{depthBuffer:!1}),this.renderTarget.texture.name="LuminancePass.Target");const l=this.resolution=new Ji(this,n,i,a);l.addEventListener("change",c=>this.setSize(l.baseWidth,l.baseHeight))}get texture(){return this.renderTarget.texture}getTexture(){return this.renderTarget.texture}getResolution(){return this.resolution}render(e,t,o,a,s){const r=this.fullscreenMaterial;r.inputBuffer=t.texture,e.setRenderTarget(this.renderToScreen?null:this.renderTarget),e.render(this.scene,this.camera)}setSize(e,t){const o=this.resolution;o.setBaseSize(e,t),this.renderTarget.setSize(o.width,o.height)}initialize(e,t,o){o!==void 0&&o!==Fa&&(this.renderTarget.texture.type=o,this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}},rl=class extends Go{constructor(e,t="inputBuffer"){super("ShaderPass"),this.fullscreenMaterial=e,this.input=t}setInput(e){this.input=e}render(e,t,o,a,s){const r=this.fullscreenMaterial.uniforms;t!==null&&r!==void 0&&r[this.input]!==void 0&&(r[this.input].value=t.texture),e.setRenderTarget(this.renderToScreen?null:o),e.render(this.scene,this.camera)}initialize(e,t,o){o!==void 0&&o!==Fa&&(this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}},hu=class extends Go{constructor(e,t,o=null){super("RenderPass",e,t),this.needsSwap=!1,this.needsDepthBlit=!0,this.clearPass=new h1,this.overrideMaterialManager=o===null?null:new sl(o),this.ignoreBackground=!1,this.skipShadowMapUpdate=!1,this.selection=null}set mainScene(e){this.scene=e}set mainCamera(e){this.camera=e}get renderToScreen(){return super.renderToScreen}set renderToScreen(e){super.renderToScreen=e,this.clearPass.renderToScreen=e}get overrideMaterial(){const e=this.overrideMaterialManager;return e!==null?e.material:null}set overrideMaterial(e){const t=this.overrideMaterialManager;e!==null?t!==null?t.setMaterial(e):this.overrideMaterialManager=new sl(e):t!==null&&(t.dispose(),this.overrideMaterialManager=null)}getOverrideMaterial(){return this.overrideMaterial}setOverrideMaterial(e){this.overrideMaterial=e}get clear(){return this.clearPass.enabled}set clear(e){this.clearPass.enabled=e}getSelection(){return this.selection}setSelection(e){this.selection=e}isBackgroundDisabled(){return this.ignoreBackground}setBackgroundDisabled(e){this.ignoreBackground=e}isShadowMapDisabled(){return this.skipShadowMapUpdate}setShadowMapDisabled(e){this.skipShadowMapUpdate=e}getClearPass(){return this.clearPass}render(e,t,o,a,s){const r=this.scene,n=this.camera,i=this.selection,l=n.layers.mask,c=r.background,f=e.shadowMap.autoUpdate,h=this.renderToScreen?null:t;i!==null&&n.layers.set(i.getLayer()),this.skipShadowMapUpdate&&(e.shadowMap.autoUpdate=!1),(this.ignoreBackground||this.clearPass.overrideClearColor!==null)&&(r.background=null),this.clearPass.enabled&&this.clearPass.render(e,t),e.setRenderTarget(h),this.overrideMaterialManager!==null?this.overrideMaterialManager.render(e,r,n):e.render(r,n),n.layers.mask=l,r.background=c,e.shadowMap.autoUpdate=f}},$c={COLOR:2},uu={DISABLED:0},_s={LOW:0,MEDIUM:1,HIGH:2,ULTRA:3},no={LINEAR:0,REINHARD:1,REINHARD2:2,REINHARD2_ADAPTIVE:3,OPTIMIZED_CINEON:5,CINEON:5,ACES_FILMIC:6,AGX:7,NEUTRAL:8},pu=`varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;
#if EDGE_DETECTION_MODE != 0
varying vec2 vUv2;varying vec2 vUv3;varying vec2 vUv4;varying vec2 vUv5;
#endif
#if EDGE_DETECTION_MODE == 1
#include <common>
#endif
#if EDGE_DETECTION_MODE == 0 || PREDICATION_MODE == 1
#ifdef GL_FRAGMENT_PRECISION_HIGH
uniform highp sampler2D depthBuffer;
#else
uniform mediump sampler2D depthBuffer;
#endif
float readDepth(const in vec2 uv){
#if DEPTH_PACKING == 3201
return unpackRGBAToDepth(texture2D(depthBuffer,uv));
#else
return texture2D(depthBuffer,uv).r;
#endif
}vec3 gatherNeighbors(){float p=readDepth(vUv);float pLeft=readDepth(vUv0);float pTop=readDepth(vUv1);return vec3(p,pLeft,pTop);}
#elif PREDICATION_MODE == 2
uniform sampler2D predicationBuffer;vec3 gatherNeighbors(){float p=texture2D(predicationBuffer,vUv).r;float pLeft=texture2D(predicationBuffer,vUv0).r;float pTop=texture2D(predicationBuffer,vUv1).r;return vec3(p,pLeft,pTop);}
#endif
#if PREDICATION_MODE != 0
vec2 calculatePredicatedThreshold(){vec3 neighbours=gatherNeighbors();vec2 delta=abs(neighbours.xx-neighbours.yz);vec2 edges=step(PREDICATION_THRESHOLD,delta);return PREDICATION_SCALE*EDGE_THRESHOLD*(1.0-PREDICATION_STRENGTH*edges);}
#endif
#if EDGE_DETECTION_MODE != 0
uniform sampler2D inputBuffer;
#endif
void main(){
#if EDGE_DETECTION_MODE == 0
const vec2 threshold=vec2(DEPTH_THRESHOLD);
#elif PREDICATION_MODE != 0
vec2 threshold=calculatePredicatedThreshold();
#else
const vec2 threshold=vec2(EDGE_THRESHOLD);
#endif
#if EDGE_DETECTION_MODE == 0
vec3 neighbors=gatherNeighbors();vec2 delta=abs(neighbors.xx-vec2(neighbors.y,neighbors.z));vec2 edges=step(threshold,delta);if(dot(edges,vec2(1.0))==0.0){discard;}gl_FragColor=vec4(edges,0.0,1.0);
#elif EDGE_DETECTION_MODE == 1
float l=luminance(texture2D(inputBuffer,vUv).rgb);float lLeft=luminance(texture2D(inputBuffer,vUv0).rgb);float lTop=luminance(texture2D(inputBuffer,vUv1).rgb);vec4 delta;delta.xy=abs(l-vec2(lLeft,lTop));vec2 edges=step(threshold,delta.xy);if(dot(edges,vec2(1.0))==0.0){discard;}float lRight=luminance(texture2D(inputBuffer,vUv2).rgb);float lBottom=luminance(texture2D(inputBuffer,vUv3).rgb);delta.zw=abs(l-vec2(lRight,lBottom));vec2 maxDelta=max(delta.xy,delta.zw);float lLeftLeft=luminance(texture2D(inputBuffer,vUv4).rgb);float lTopTop=luminance(texture2D(inputBuffer,vUv5).rgb);delta.zw=abs(vec2(lLeft,lTop)-vec2(lLeftLeft,lTopTop));maxDelta=max(maxDelta.xy,delta.zw);float finalDelta=max(maxDelta.x,maxDelta.y);edges.xy*=step(finalDelta,LOCAL_CONTRAST_ADAPTATION_FACTOR*delta.xy);gl_FragColor=vec4(edges,0.0,1.0);
#elif EDGE_DETECTION_MODE == 2
vec4 delta;vec3 c=texture2D(inputBuffer,vUv).rgb;vec3 cLeft=texture2D(inputBuffer,vUv0).rgb;vec3 t=abs(c-cLeft);delta.x=max(max(t.r,t.g),t.b);vec3 cTop=texture2D(inputBuffer,vUv1).rgb;t=abs(c-cTop);delta.y=max(max(t.r,t.g),t.b);vec2 edges=step(threshold,delta.xy);if(dot(edges,vec2(1.0))==0.0){discard;}vec3 cRight=texture2D(inputBuffer,vUv2).rgb;t=abs(c-cRight);delta.z=max(max(t.r,t.g),t.b);vec3 cBottom=texture2D(inputBuffer,vUv3).rgb;t=abs(c-cBottom);delta.w=max(max(t.r,t.g),t.b);vec2 maxDelta=max(delta.xy,delta.zw);vec3 cLeftLeft=texture2D(inputBuffer,vUv4).rgb;t=abs(c-cLeftLeft);delta.z=max(max(t.r,t.g),t.b);vec3 cTopTop=texture2D(inputBuffer,vUv5).rgb;t=abs(c-cTopTop);delta.w=max(max(t.r,t.g),t.b);maxDelta=max(maxDelta.xy,delta.zw);float finalDelta=max(maxDelta.x,maxDelta.y);edges*=step(finalDelta,LOCAL_CONTRAST_ADAPTATION_FACTOR*delta.xy);gl_FragColor=vec4(edges,0.0,1.0);
#endif
}`,gu=`uniform vec2 texelSize;varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;
#if EDGE_DETECTION_MODE != 0
varying vec2 vUv2;varying vec2 vUv3;varying vec2 vUv4;varying vec2 vUv5;
#endif
void main(){vUv=position.xy*0.5+0.5;vUv0=vUv+texelSize*vec2(-1.0,0.0);vUv1=vUv+texelSize*vec2(0.0,-1.0);
#if EDGE_DETECTION_MODE != 0
vUv2=vUv+texelSize*vec2(1.0,0.0);vUv3=vUv+texelSize*vec2(0.0,1.0);vUv4=vUv+texelSize*vec2(-2.0,0.0);vUv5=vUv+texelSize*vec2(0.0,-2.0);
#endif
gl_Position=vec4(position.xy,1.0,1.0);}`,vu=class extends yt{constructor(e=new Re,t=$c.COLOR){super({name:"EdgeDetectionMaterial",defines:{THREE_REVISION:yn.replace(/\D+/g,""),LOCAL_CONTRAST_ADAPTATION_FACTOR:"2.0",EDGE_THRESHOLD:"0.1",DEPTH_THRESHOLD:"0.01",PREDICATION_MODE:"0",PREDICATION_THRESHOLD:"0.01",PREDICATION_SCALE:"2.0",PREDICATION_STRENGTH:"1.0",DEPTH_PACKING:"0"},uniforms:{inputBuffer:new Qe(null),depthBuffer:new Qe(null),predicationBuffer:new Qe(null),texelSize:new Qe(e)},blending:Er,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:pu,vertexShader:gu}),this.edgeDetectionMode=t}set depthBuffer(e){this.uniforms.depthBuffer.value=e}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}setDepthBuffer(e,t=Dr){this.depthBuffer=e,this.depthPacking=t}get edgeDetectionMode(){return Number(this.defines.EDGE_DETECTION_MODE)}set edgeDetectionMode(e){this.defines.EDGE_DETECTION_MODE=e.toFixed(0),this.needsUpdate=!0}getEdgeDetectionMode(){return this.edgeDetectionMode}setEdgeDetectionMode(e){this.edgeDetectionMode=e}get localContrastAdaptationFactor(){return Number(this.defines.LOCAL_CONTRAST_ADAPTATION_FACTOR)}set localContrastAdaptationFactor(e){this.defines.LOCAL_CONTRAST_ADAPTATION_FACTOR=e.toFixed("6"),this.needsUpdate=!0}getLocalContrastAdaptationFactor(){return this.localContrastAdaptationFactor}setLocalContrastAdaptationFactor(e){this.localContrastAdaptationFactor=e}get edgeDetectionThreshold(){return Number(this.defines.EDGE_THRESHOLD)}set edgeDetectionThreshold(e){this.defines.EDGE_THRESHOLD=e.toFixed("6"),this.defines.DEPTH_THRESHOLD=(e*.1).toFixed("6"),this.needsUpdate=!0}getEdgeDetectionThreshold(){return this.edgeDetectionThreshold}setEdgeDetectionThreshold(e){this.edgeDetectionThreshold=e}get predicationMode(){return Number(this.defines.PREDICATION_MODE)}set predicationMode(e){this.defines.PREDICATION_MODE=e.toFixed(0),this.needsUpdate=!0}getPredicationMode(){return this.predicationMode}setPredicationMode(e){this.predicationMode=e}set predicationBuffer(e){this.uniforms.predicationBuffer.value=e}setPredicationBuffer(e){this.uniforms.predicationBuffer.value=e}get predicationThreshold(){return Number(this.defines.PREDICATION_THRESHOLD)}set predicationThreshold(e){this.defines.PREDICATION_THRESHOLD=e.toFixed("6"),this.needsUpdate=!0}getPredicationThreshold(){return this.predicationThreshold}setPredicationThreshold(e){this.predicationThreshold=e}get predicationScale(){return Number(this.defines.PREDICATION_SCALE)}set predicationScale(e){this.defines.PREDICATION_SCALE=e.toFixed("6"),this.needsUpdate=!0}getPredicationScale(){return this.predicationScale}setPredicationScale(e){this.predicationScale=e}get predicationStrength(){return Number(this.defines.PREDICATION_STRENGTH)}set predicationStrength(e){this.defines.PREDICATION_STRENGTH=e.toFixed("6"),this.needsUpdate=!0}getPredicationStrength(){return this.predicationStrength}setPredicationStrength(e){this.predicationStrength=e}setSize(e,t){this.uniforms.texelSize.value.set(1/e,1/t)}},mu=`#define sampleLevelZeroOffset(t, coord, offset) texture2D(t, coord + offset * texelSize)
#if __VERSION__ < 300
#define round(v) floor(v + 0.5)
#endif
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
uniform lowp sampler2D areaTexture;uniform lowp sampler2D searchTexture;uniform vec2 texelSize;uniform vec2 resolution;varying vec2 vUv;varying vec4 vOffset[3];varying vec2 vPixCoord;void movec(const in bvec2 c,inout vec2 variable,const in vec2 value){if(c.x){variable.x=value.x;}if(c.y){variable.y=value.y;}}void movec(const in bvec4 c,inout vec4 variable,const in vec4 value){movec(c.xy,variable.xy,value.xy);movec(c.zw,variable.zw,value.zw);}vec2 decodeDiagBilinearAccess(in vec2 e){e.r=e.r*abs(5.0*e.r-5.0*0.75);return round(e);}vec4 decodeDiagBilinearAccess(in vec4 e){e.rb=e.rb*abs(5.0*e.rb-5.0*0.75);return round(e);}vec2 searchDiag1(const in vec2 texCoord,const in vec2 dir,out vec2 e){vec4 coord=vec4(texCoord,-1.0,1.0);vec3 t=vec3(texelSize,1.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;++i){if(!(coord.z<float(MAX_SEARCH_STEPS_DIAG_INT-1)&&coord.w>0.9)){break;}coord.xyz=t*vec3(dir,1.0)+coord.xyz;e=texture2D(inputBuffer,coord.xy).rg;coord.w=dot(e,vec2(0.5));}return coord.zw;}vec2 searchDiag2(const in vec2 texCoord,const in vec2 dir,out vec2 e){vec4 coord=vec4(texCoord,-1.0,1.0);coord.x+=0.25*texelSize.x;vec3 t=vec3(texelSize,1.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;++i){if(!(coord.z<float(MAX_SEARCH_STEPS_DIAG_INT-1)&&coord.w>0.9)){break;}coord.xyz=t*vec3(dir,1.0)+coord.xyz;e=texture2D(inputBuffer,coord.xy).rg;e=decodeDiagBilinearAccess(e);coord.w=dot(e,vec2(0.5));}return coord.zw;}vec2 areaDiag(const in vec2 dist,const in vec2 e,const in float offset){vec2 texCoord=vec2(AREATEX_MAX_DISTANCE_DIAG,AREATEX_MAX_DISTANCE_DIAG)*e+dist;texCoord=AREATEX_PIXEL_SIZE*texCoord+0.5*AREATEX_PIXEL_SIZE;texCoord.x+=0.5;texCoord.y+=AREATEX_SUBTEX_SIZE*offset;return texture2D(areaTexture,texCoord).rg;}vec2 calculateDiagWeights(const in vec2 texCoord,const in vec2 e,const in vec4 subsampleIndices){vec2 weights=vec2(0.0);vec4 d;vec2 end;if(e.r>0.0){d.xz=searchDiag1(texCoord,vec2(-1.0,1.0),end);d.x+=float(end.y>0.9);}else{d.xz=vec2(0.0);}d.yw=searchDiag1(texCoord,vec2(1.0,-1.0),end);if(d.x+d.y>2.0){vec4 coords=vec4(-d.x+0.25,d.x,d.y,-d.y-0.25)*texelSize.xyxy+texCoord.xyxy;vec4 c;c.xy=sampleLevelZeroOffset(inputBuffer,coords.xy,vec2(-1,0)).rg;c.zw=sampleLevelZeroOffset(inputBuffer,coords.zw,vec2(1,0)).rg;c.yxwz=decodeDiagBilinearAccess(c.xyzw);vec2 cc=vec2(2.0)*c.xz+c.yw;movec(bvec2(step(0.9,d.zw)),cc,vec2(0.0));weights+=areaDiag(d.xy,cc,subsampleIndices.z);}d.xz=searchDiag2(texCoord,vec2(-1.0,-1.0),end);if(sampleLevelZeroOffset(inputBuffer,texCoord,vec2(1,0)).r>0.0){d.yw=searchDiag2(texCoord,vec2(1.0),end);d.y+=float(end.y>0.9);}else{d.yw=vec2(0.0);}if(d.x+d.y>2.0){vec4 coords=vec4(-d.x,-d.x,d.y,d.y)*texelSize.xyxy+texCoord.xyxy;vec4 c;c.x=sampleLevelZeroOffset(inputBuffer,coords.xy,vec2(-1,0)).g;c.y=sampleLevelZeroOffset(inputBuffer,coords.xy,vec2(0,-1)).r;c.zw=sampleLevelZeroOffset(inputBuffer,coords.zw,vec2(1,0)).gr;vec2 cc=vec2(2.0)*c.xz+c.yw;movec(bvec2(step(0.9,d.zw)),cc,vec2(0.0));weights+=areaDiag(d.xy,cc,subsampleIndices.w).gr;}return weights;}float searchLength(const in vec2 e,const in float offset){vec2 scale=SEARCHTEX_SIZE*vec2(0.5,-1.0);vec2 bias=SEARCHTEX_SIZE*vec2(offset,1.0);scale+=vec2(-1.0,1.0);bias+=vec2(0.5,-0.5);scale*=1.0/SEARCHTEX_PACKED_SIZE;bias*=1.0/SEARCHTEX_PACKED_SIZE;return texture2D(searchTexture,scale*e+bias).r;}float searchXLeft(in vec2 texCoord,const in float end){vec2 e=vec2(0.0,1.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;++i){if(!(texCoord.x>end&&e.g>0.8281&&e.r==0.0)){break;}e=texture2D(inputBuffer,texCoord).rg;texCoord=vec2(-2.0,0.0)*texelSize+texCoord;}float offset=-(255.0/127.0)*searchLength(e,0.0)+3.25;return texelSize.x*offset+texCoord.x;}float searchXRight(vec2 texCoord,const in float end){vec2 e=vec2(0.0,1.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;++i){if(!(texCoord.x<end&&e.g>0.8281&&e.r==0.0)){break;}e=texture2D(inputBuffer,texCoord).rg;texCoord=vec2(2.0,0.0)*texelSize.xy+texCoord;}float offset=-(255.0/127.0)*searchLength(e,0.5)+3.25;return-texelSize.x*offset+texCoord.x;}float searchYUp(vec2 texCoord,const in float end){vec2 e=vec2(1.0,0.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;++i){if(!(texCoord.y>end&&e.r>0.8281&&e.g==0.0)){break;}e=texture2D(inputBuffer,texCoord).rg;texCoord=-vec2(0.0,2.0)*texelSize.xy+texCoord;}float offset=-(255.0/127.0)*searchLength(e.gr,0.0)+3.25;return texelSize.y*offset+texCoord.y;}float searchYDown(vec2 texCoord,const in float end){vec2 e=vec2(1.0,0.0);for(int i=0;i<MAX_SEARCH_STEPS_INT;i++){if(!(texCoord.y<end&&e.r>0.8281&&e.g==0.0)){break;}e=texture2D(inputBuffer,texCoord).rg;texCoord=vec2(0.0,2.0)*texelSize.xy+texCoord;}float offset=-(255.0/127.0)*searchLength(e.gr,0.5)+3.25;return-texelSize.y*offset+texCoord.y;}vec2 area(const in vec2 dist,const in float e1,const in float e2,const in float offset){vec2 texCoord=vec2(AREATEX_MAX_DISTANCE)*round(4.0*vec2(e1,e2))+dist;texCoord=AREATEX_PIXEL_SIZE*texCoord+0.5*AREATEX_PIXEL_SIZE;texCoord.y=AREATEX_SUBTEX_SIZE*offset+texCoord.y;return texture2D(areaTexture,texCoord).rg;}void detectHorizontalCornerPattern(inout vec2 weights,const in vec4 texCoord,const in vec2 d){
#if !defined(DISABLE_CORNER_DETECTION)
vec2 leftRight=step(d.xy,d.yx);vec2 rounding=(1.0-CORNER_ROUNDING_NORM)*leftRight;rounding/=leftRight.x+leftRight.y;vec2 factor=vec2(1.0);factor.x-=rounding.x*sampleLevelZeroOffset(inputBuffer,texCoord.xy,vec2(0,1)).r;factor.x-=rounding.y*sampleLevelZeroOffset(inputBuffer,texCoord.zw,vec2(1,1)).r;factor.y-=rounding.x*sampleLevelZeroOffset(inputBuffer,texCoord.xy,vec2(0,-2)).r;factor.y-=rounding.y*sampleLevelZeroOffset(inputBuffer,texCoord.zw,vec2(1,-2)).r;weights*=clamp(factor,0.0,1.0);
#endif
}void detectVerticalCornerPattern(inout vec2 weights,const in vec4 texCoord,const in vec2 d){
#if !defined(DISABLE_CORNER_DETECTION)
vec2 leftRight=step(d.xy,d.yx);vec2 rounding=(1.0-CORNER_ROUNDING_NORM)*leftRight;rounding/=leftRight.x+leftRight.y;vec2 factor=vec2(1.0);factor.x-=rounding.x*sampleLevelZeroOffset(inputBuffer,texCoord.xy,vec2(1,0)).g;factor.x-=rounding.y*sampleLevelZeroOffset(inputBuffer,texCoord.zw,vec2(1,1)).g;factor.y-=rounding.x*sampleLevelZeroOffset(inputBuffer,texCoord.xy,vec2(-2,0)).g;factor.y-=rounding.y*sampleLevelZeroOffset(inputBuffer,texCoord.zw,vec2(-2,1)).g;weights*=clamp(factor,0.0,1.0);
#endif
}void main(){vec4 weights=vec4(0.0);vec4 subsampleIndices=vec4(0.0);vec2 e=texture2D(inputBuffer,vUv).rg;if(e.g>0.0){
#if !defined(DISABLE_DIAG_DETECTION)
weights.rg=calculateDiagWeights(vUv,e,subsampleIndices);if(weights.r==-weights.g){
#endif
vec2 d;vec3 coords;coords.x=searchXLeft(vOffset[0].xy,vOffset[2].x);coords.y=vOffset[1].y;d.x=coords.x;float e1=texture2D(inputBuffer,coords.xy).r;coords.z=searchXRight(vOffset[0].zw,vOffset[2].y);d.y=coords.z;d=round(resolution.xx*d+-vPixCoord.xx);vec2 sqrtD=sqrt(abs(d));float e2=sampleLevelZeroOffset(inputBuffer,coords.zy,vec2(1,0)).r;weights.rg=area(sqrtD,e1,e2,subsampleIndices.y);coords.y=vUv.y;detectHorizontalCornerPattern(weights.rg,coords.xyzy,d);
#if !defined(DISABLE_DIAG_DETECTION)
}else{e.r=0.0;}
#endif
}if(e.r>0.0){vec2 d;vec3 coords;coords.y=searchYUp(vOffset[1].xy,vOffset[2].z);coords.x=vOffset[0].x;d.x=coords.y;float e1=texture2D(inputBuffer,coords.xy).g;coords.z=searchYDown(vOffset[1].zw,vOffset[2].w);d.y=coords.z;d=round(resolution.yy*d-vPixCoord.yy);vec2 sqrtD=sqrt(abs(d));float e2=sampleLevelZeroOffset(inputBuffer,coords.xz,vec2(0,1)).g;weights.ba=area(sqrtD,e1,e2,subsampleIndices.x);coords.x=vUv.x;detectVerticalCornerPattern(weights.ba,coords.xyxz,d);}gl_FragColor=weights;}`,bu="uniform vec2 texelSize;uniform vec2 resolution;varying vec2 vUv;varying vec4 vOffset[3];varying vec2 vPixCoord;void main(){vUv=position.xy*0.5+0.5;vPixCoord=vUv*resolution;vOffset[0]=vUv.xyxy+texelSize.xyxy*vec4(-0.25,-0.125,1.25,-0.125);vOffset[1]=vUv.xyxy+texelSize.xyxy*vec4(-0.125,-0.25,-0.125,1.25);vOffset[2]=vec4(vOffset[0].xz,vOffset[1].yw)+vec4(-2.0,2.0,-2.0,2.0)*texelSize.xxyy*MAX_SEARCH_STEPS_FLOAT;gl_Position=vec4(position.xy,1.0,1.0);}",xu=class extends yt{constructor(e=new Re,t=new Re){super({name:"SMAAWeightsMaterial",defines:{MAX_SEARCH_STEPS_INT:"16",MAX_SEARCH_STEPS_FLOAT:"16.0",MAX_SEARCH_STEPS_DIAG_INT:"8",MAX_SEARCH_STEPS_DIAG_FLOAT:"8.0",CORNER_ROUNDING:"25",CORNER_ROUNDING_NORM:"0.25",AREATEX_MAX_DISTANCE:"16.0",AREATEX_MAX_DISTANCE_DIAG:"20.0",AREATEX_PIXEL_SIZE:"(1.0 / vec2(160.0, 560.0))",AREATEX_SUBTEX_SIZE:"(1.0 / 7.0)",SEARCHTEX_SIZE:"vec2(66.0, 33.0)",SEARCHTEX_PACKED_SIZE:"vec2(64.0, 16.0)"},uniforms:{inputBuffer:new Qe(null),searchTexture:new Qe(null),areaTexture:new Qe(null),resolution:new Qe(t),texelSize:new Qe(e)},blending:Er,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:mu,vertexShader:bu})}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get searchTexture(){return this.uniforms.searchTexture.value}set searchTexture(e){this.uniforms.searchTexture.value=e}get areaTexture(){return this.uniforms.areaTexture.value}set areaTexture(e){this.uniforms.areaTexture.value=e}setLookupTextures(e,t){this.searchTexture=e,this.areaTexture=t}get orthogonalSearchSteps(){return Number(this.defines.MAX_SEARCH_STEPS_INT)}set orthogonalSearchSteps(e){const t=Math.min(Math.max(e,0),112);this.defines.MAX_SEARCH_STEPS_INT=t.toFixed("0"),this.defines.MAX_SEARCH_STEPS_FLOAT=t.toFixed("1"),this.needsUpdate=!0}setOrthogonalSearchSteps(e){this.orthogonalSearchSteps=e}get diagonalSearchSteps(){return Number(this.defines.MAX_SEARCH_STEPS_DIAG_INT)}set diagonalSearchSteps(e){const t=Math.min(Math.max(e,0),20);this.defines.MAX_SEARCH_STEPS_DIAG_INT=t.toFixed("0"),this.defines.MAX_SEARCH_STEPS_DIAG_FLOAT=t.toFixed("1"),this.needsUpdate=!0}setDiagonalSearchSteps(e){this.diagonalSearchSteps=e}get diagonalDetection(){return this.defines.DISABLE_DIAG_DETECTION===void 0}set diagonalDetection(e){e?delete this.defines.DISABLE_DIAG_DETECTION:this.defines.DISABLE_DIAG_DETECTION="1",this.needsUpdate=!0}isDiagonalDetectionEnabled(){return this.diagonalDetection}setDiagonalDetectionEnabled(e){this.diagonalDetection=e}get cornerRounding(){return Number(this.defines.CORNER_ROUNDING)}set cornerRounding(e){const t=Math.min(Math.max(e,0),100);this.defines.CORNER_ROUNDING=t.toFixed("4"),this.defines.CORNER_ROUNDING_NORM=(t/100).toFixed("4"),this.needsUpdate=!0}setCornerRounding(e){this.cornerRounding=e}get cornerDetection(){return this.defines.DISABLE_CORNER_DETECTION===void 0}set cornerDetection(e){e?delete this.defines.DISABLE_CORNER_DETECTION:this.defines.DISABLE_CORNER_DETECTION="1",this.needsUpdate=!0}isCornerRoundingEnabled(){return this.cornerDetection}setCornerRoundingEnabled(e){this.cornerDetection=e}setSize(e,t){const o=this.uniforms;o.texelSize.value.set(1/e,1/t),o.resolution.value.set(e,t)}},nl="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQCAYAAACm53kpAAAAeElEQVRYR+2XSwqAMAxEJ168ePEqwRSKhIIiuHjJqiU0gWE+1CQdApcVAMUAuARaMGCX1MIL/Ow13++9lW2s3mW9MWvsnWc/2fvGygwPAN4E8QzAA4CXAB6AHjG4JTHYI1ey3pcx6FHnEfhLDOIBKAmUBK6/ANUDTlROXAHd9EC1AAAAAElFTkSuQmCC",il="data:image/png;base64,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",wu="uniform sampler2D weightMap;varying vec2 vOffset0;varying vec2 vOffset1;void movec(const in bvec2 c,inout vec2 variable,const in vec2 value){if(c.x){variable.x=value.x;}if(c.y){variable.y=value.y;}}void movec(const in bvec4 c,inout vec4 variable,const in vec4 value){movec(c.xy,variable.xy,value.xy);movec(c.zw,variable.zw,value.zw);}void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){vec4 a;a.x=texture2D(weightMap,vOffset0).a;a.y=texture2D(weightMap,vOffset1).g;a.wz=texture2D(weightMap,uv).rb;vec4 color=inputColor;if(dot(a,vec4(1.0))>=1e-5){bool h=max(a.x,a.z)>max(a.y,a.w);vec4 blendingOffset=vec4(0.0,a.y,0.0,a.w);vec2 blendingWeight=a.yw;movec(bvec4(h),blendingOffset,vec4(a.x,0.0,a.z,0.0));movec(bvec2(h),blendingWeight,a.xz);blendingWeight/=dot(blendingWeight,vec2(1.0));vec4 blendingCoord=blendingOffset*vec4(texelSize,-texelSize)+uv.xyxy;color=blendingWeight.x*texture2D(inputBuffer,blendingCoord.xy);color+=blendingWeight.y*texture2D(inputBuffer,blendingCoord.zw);}outputColor=color;}",yu="varying vec2 vOffset0;varying vec2 vOffset1;void mainSupport(const in vec2 uv){vOffset0=uv+texelSize*vec2(1.0,0.0);vOffset1=uv+texelSize*vec2(0.0,1.0);}",Au=class extends _c{constructor({blendFunction:e=We.SRC,preset:t=_s.MEDIUM,edgeDetectionMode:o=$c.COLOR,predicationMode:a=uu.DISABLED}={}){super("SMAAEffect",wu,{vertexShader:yu,blendFunction:e,attributes:Ha.CONVOLUTION|Ha.DEPTH,uniforms:new Map([["weightMap",new Qe(null)]])});let s,r;arguments.length>1&&(s=arguments[0],r=arguments[1],arguments.length>2&&(t=arguments[2]),arguments.length>3&&(o=arguments[3])),this.renderTargetEdges=new At(1,1,{depthBuffer:!1}),this.renderTargetEdges.texture.name="SMAA.Edges",this.renderTargetWeights=this.renderTargetEdges.clone(),this.renderTargetWeights.texture.name="SMAA.Weights",this.uniforms.get("weightMap").value=this.renderTargetWeights.texture,this.clearPass=new h1(!0,!1,!1),this.clearPass.overrideClearColor=new Nt(0),this.clearPass.overrideClearAlpha=1,this.edgeDetectionPass=new rl(new vu),this.edgeDetectionMaterial.edgeDetectionMode=o,this.edgeDetectionMaterial.predicationMode=a,this.weightsPass=new rl(new xu);const n=new Zf;n.onLoad=()=>{const i=new hi(s);i.name="SMAA.Search",i.magFilter=Gt,i.minFilter=Gt,i.generateMipmaps=!1,i.needsUpdate=!0,i.flipY=!0,this.weightsMaterial.searchTexture=i;const l=new hi(r);l.name="SMAA.Area",l.magFilter=$e,l.minFilter=$e,l.generateMipmaps=!1,l.needsUpdate=!0,l.flipY=!1,this.weightsMaterial.areaTexture=l,this.dispatchEvent({type:"load"})},n.itemStart("search"),n.itemStart("area"),s!==void 0&&r!==void 0?(n.itemEnd("search"),n.itemEnd("area")):typeof Image<"u"&&(s=new Image,r=new Image,s.addEventListener("load",()=>n.itemEnd("search")),r.addEventListener("load",()=>n.itemEnd("area")),s.src=nl,r.src=il),this.applyPreset(t)}get edgesTexture(){return this.renderTargetEdges.texture}getEdgesTexture(){return this.edgesTexture}get weightsTexture(){return this.renderTargetWeights.texture}getWeightsTexture(){return this.weightsTexture}get edgeDetectionMaterial(){return this.edgeDetectionPass.fullscreenMaterial}get colorEdgesMaterial(){return this.edgeDetectionMaterial}getEdgeDetectionMaterial(){return this.edgeDetectionMaterial}get weightsMaterial(){return this.weightsPass.fullscreenMaterial}getWeightsMaterial(){return this.weightsMaterial}setEdgeDetectionThreshold(e){this.edgeDetectionMaterial.edgeDetectionThreshold=e}setOrthogonalSearchSteps(e){this.weightsMaterial.orthogonalSearchSteps=e}applyPreset(e){const t=this.edgeDetectionMaterial,o=this.weightsMaterial;switch(e){case _s.LOW:t.edgeDetectionThreshold=.15,o.orthogonalSearchSteps=4,o.diagonalDetection=!1,o.cornerDetection=!1;break;case _s.MEDIUM:t.edgeDetectionThreshold=.1,o.orthogonalSearchSteps=8,o.diagonalDetection=!1,o.cornerDetection=!1;break;case _s.HIGH:t.edgeDetectionThreshold=.1,o.orthogonalSearchSteps=16,o.diagonalSearchSteps=8,o.cornerRounding=25,o.diagonalDetection=!0,o.cornerDetection=!0;break;case _s.ULTRA:t.edgeDetectionThreshold=.05,o.orthogonalSearchSteps=32,o.diagonalSearchSteps=16,o.cornerRounding=25,o.diagonalDetection=!0,o.cornerDetection=!0;break}}setDepthTexture(e,t=Dr){this.edgeDetectionMaterial.depthBuffer=e,this.edgeDetectionMaterial.depthPacking=t}update(e,t,o){this.clearPass.render(e,this.renderTargetEdges),this.edgeDetectionPass.render(e,t,this.renderTargetEdges),this.weightsPass.render(e,this.renderTargetEdges,this.renderTargetWeights)}setSize(e,t){this.edgeDetectionMaterial.setSize(e,t),this.weightsMaterial.setSize(e,t),this.renderTargetEdges.setSize(e,t),this.renderTargetWeights.setSize(e,t)}dispose(){const{searchTexture:e,areaTexture:t}=this.weightsMaterial;e!==null&&t!==null&&(e.dispose(),t.dispose()),super.dispose()}static get searchImageDataURL(){return nl}static get areaImageDataURL(){return il}},Mu=`#include <packing>
#define packFloatToRGBA(v) packDepthToRGBA(v)
#define unpackRGBAToFloat(v) unpackRGBAToDepth(v)
uniform lowp sampler2D luminanceBuffer0;uniform lowp sampler2D luminanceBuffer1;uniform float minLuminance;uniform float deltaTime;uniform float tau;varying vec2 vUv;void main(){float l0=unpackRGBAToFloat(texture2D(luminanceBuffer0,vUv));
#if __VERSION__ < 300
float l1=texture2DLodEXT(luminanceBuffer1,vUv,MIP_LEVEL_1X1).r;
#else
float l1=textureLod(luminanceBuffer1,vUv,MIP_LEVEL_1X1).r;
#endif
l0=max(minLuminance,l0);l1=max(minLuminance,l1);float adaptedLum=l0+(l1-l0)*(1.0-exp(-deltaTime*tau));gl_FragColor=(adaptedLum==1.0)?vec4(1.0):packFloatToRGBA(adaptedLum);}`,Su=class extends yt{constructor(){super({name:"AdaptiveLuminanceMaterial",defines:{MIP_LEVEL_1X1:"0.0"},uniforms:{luminanceBuffer0:new Qe(null),luminanceBuffer1:new Qe(null),minLuminance:new Qe(.01),deltaTime:new Qe(0),tau:new Qe(1)},extensions:{shaderTextureLOD:!0},blending:Er,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:Mu,vertexShader:d1})}set luminanceBuffer0(e){this.uniforms.luminanceBuffer0.value=e}setLuminanceBuffer0(e){this.uniforms.luminanceBuffer0.value=e}set luminanceBuffer1(e){this.uniforms.luminanceBuffer1.value=e}setLuminanceBuffer1(e){this.uniforms.luminanceBuffer1.value=e}set mipLevel1x1(e){this.defines.MIP_LEVEL_1X1=e.toFixed(1),this.needsUpdate=!0}setMipLevel1x1(e){this.mipLevel1x1=e}set deltaTime(e){this.uniforms.deltaTime.value=e}setDeltaTime(e){this.uniforms.deltaTime.value=e}get minLuminance(){return this.uniforms.minLuminance.value}set minLuminance(e){this.uniforms.minLuminance.value=e}getMinLuminance(){return this.uniforms.minLuminance.value}setMinLuminance(e){this.uniforms.minLuminance.value=e}get adaptationRate(){return this.uniforms.tau.value}set adaptationRate(e){this.uniforms.tau.value=e}getAdaptationRate(){return this.uniforms.tau.value}setAdaptationRate(e){this.uniforms.tau.value=e}},Cu=class extends Go{constructor(e,{minLuminance:t=.01,adaptationRate:o=1}={}){super("AdaptiveLuminancePass"),this.fullscreenMaterial=new Su,this.needsSwap=!1,this.renderTargetPrevious=new At(1,1,{minFilter:Gt,magFilter:Gt,depthBuffer:!1}),this.renderTargetPrevious.texture.name="Luminance.Previous";const a=this.fullscreenMaterial;a.luminanceBuffer0=this.renderTargetPrevious.texture,a.luminanceBuffer1=e,a.minLuminance=t,a.adaptationRate=o,this.renderTargetAdapted=this.renderTargetPrevious.clone(),this.renderTargetAdapted.texture.name="Luminance.Adapted",this.copyPass=new Jc(this.renderTargetPrevious,!1)}get texture(){return this.renderTargetAdapted.texture}getTexture(){return this.renderTargetAdapted.texture}set mipLevel1x1(e){this.fullscreenMaterial.mipLevel1x1=e}get adaptationRate(){return this.fullscreenMaterial.adaptationRate}set adaptationRate(e){this.fullscreenMaterial.adaptationRate=e}render(e,t,o,a,s){this.fullscreenMaterial.deltaTime=a,e.setRenderTarget(this.renderToScreen?null:this.renderTargetAdapted),e.render(this.scene,this.camera),this.copyPass.render(e,this.renderTargetAdapted)}},Du=`#include <tonemapping_pars_fragment>
uniform float whitePoint;
#if TONE_MAPPING_MODE == 2 || TONE_MAPPING_MODE == 3
uniform float middleGrey;
#if TONE_MAPPING_MODE == 3
uniform lowp sampler2D luminanceBuffer;
#else
uniform float averageLuminance;
#endif
vec3 Reinhard2ToneMapping(vec3 color){color*=toneMappingExposure;float l=luminance(color);
#if TONE_MAPPING_MODE == 3
float lumAvg=unpackRGBAToFloat(texture2D(luminanceBuffer,vec2(0.5)));
#else
float lumAvg=averageLuminance;
#endif
float lumScaled=(l*middleGrey)/max(lumAvg,1e-6);float lumCompressed=lumScaled*(1.0+lumScaled/(whitePoint*whitePoint));lumCompressed/=(1.0+lumScaled);return clamp(lumCompressed*color,0.0,1.0);}
#elif TONE_MAPPING_MODE == 4
#define A 0.15
#define B 0.50
#define C 0.10
#define D 0.20
#define E 0.02
#define F 0.30
vec3 Uncharted2Helper(const in vec3 x){return((x*(A*x+C*B)+D*E)/(x*(A*x+B)+D*F))-E/F;}vec3 Uncharted2ToneMapping(vec3 color){color*=toneMappingExposure;return clamp(Uncharted2Helper(color)/Uncharted2Helper(vec3(whitePoint)),0.0,1.0);}
#endif
void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
#if TONE_MAPPING_MODE == 2 || TONE_MAPPING_MODE == 3
outputColor=vec4(Reinhard2ToneMapping(inputColor.rgb),inputColor.a);
#elif TONE_MAPPING_MODE == 4
outputColor=vec4(Uncharted2ToneMapping(inputColor.rgb),inputColor.a);
#else
outputColor=vec4(toneMapping(inputColor.rgb),inputColor.a);
#endif
}`,Eu=class extends _c{constructor({blendFunction:e=We.SRC,adaptive:t=!1,mode:o=t?no.REINHARD2_ADAPTIVE:no.AGX,resolution:a=256,maxLuminance:s=4,whitePoint:r=s,middleGrey:n=.6,minLuminance:i=.01,averageLuminance:l=1,adaptationRate:c=1}={}){super("ToneMappingEffect",Du,{blendFunction:e,uniforms:new Map([["luminanceBuffer",new Qe(null)],["maxLuminance",new Qe(s)],["whitePoint",new Qe(r)],["middleGrey",new Qe(n)],["averageLuminance",new Qe(l)]])}),this.renderTargetLuminance=new At(1,1,{minFilter:Ts,depthBuffer:!1}),this.renderTargetLuminance.texture.generateMipmaps=!0,this.renderTargetLuminance.texture.name="Luminance",this.luminancePass=new du({renderTarget:this.renderTargetLuminance}),this.adaptiveLuminancePass=new Cu(this.luminancePass.texture,{minLuminance:i,adaptationRate:c}),this.uniforms.get("luminanceBuffer").value=this.adaptiveLuminancePass.texture,this.resolution=a,this.mode=o}get mode(){return Number(this.defines.get("TONE_MAPPING_MODE"))}set mode(e){if(this.mode===e)return;const o=yn.replace(/\D+/g,"")>=168?"CineonToneMapping(texel)":"OptimizedCineonToneMapping(texel)";switch(this.defines.clear(),this.defines.set("TONE_MAPPING_MODE",e.toFixed(0)),e){case no.LINEAR:this.defines.set("toneMapping(texel)","LinearToneMapping(texel)");break;case no.REINHARD:this.defines.set("toneMapping(texel)","ReinhardToneMapping(texel)");break;case no.CINEON:case no.OPTIMIZED_CINEON:this.defines.set("toneMapping(texel)",o);break;case no.ACES_FILMIC:this.defines.set("toneMapping(texel)","ACESFilmicToneMapping(texel)");break;case no.AGX:this.defines.set("toneMapping(texel)","AgXToneMapping(texel)");break;case no.NEUTRAL:this.defines.set("toneMapping(texel)","NeutralToneMapping(texel)");break;default:this.defines.set("toneMapping(texel)","texel");break}this.adaptiveLuminancePass.enabled=e===no.REINHARD2_ADAPTIVE,this.setChanged()}getMode(){return this.mode}setMode(e){this.mode=e}get whitePoint(){return this.uniforms.get("whitePoint").value}set whitePoint(e){this.uniforms.get("whitePoint").value=e}get middleGrey(){return this.uniforms.get("middleGrey").value}set middleGrey(e){this.uniforms.get("middleGrey").value=e}get averageLuminance(){return this.uniforms.get("averageLuminance").value}set averageLuminance(e){this.uniforms.get("averageLuminance").value=e}get adaptiveLuminanceMaterial(){return this.adaptiveLuminancePass.fullscreenMaterial}getAdaptiveLuminanceMaterial(){return this.adaptiveLuminanceMaterial}get resolution(){return this.luminancePass.resolution.width}set resolution(e){const t=Math.max(0,Math.ceil(Math.log2(e))),o=Math.pow(2,t);this.luminancePass.resolution.setPreferredSize(o,o),this.adaptiveLuminanceMaterial.mipLevel1x1=t}getResolution(){return this.resolution}setResolution(e){this.resolution=e}get adaptive(){return this.mode===no.REINHARD2_ADAPTIVE}set adaptive(e){this.mode=e?no.REINHARD2_ADAPTIVE:no.REINHARD2}get adaptationRate(){return this.adaptiveLuminanceMaterial.adaptationRate}set adaptationRate(e){this.adaptiveLuminanceMaterial.adaptationRate=e}get distinction(){return console.warn(this.name,"distinction was removed."),1}set distinction(e){console.warn(this.name,"distinction was removed.")}update(e,t,o){this.adaptiveLuminancePass.enabled&&(this.luminancePass.render(e,t),this.adaptiveLuminancePass.render(e,null,null,o))}initialize(e,t,o){this.adaptiveLuminancePass.initialize(e,t,o)}},Tu=`#include <common>
#include <packing>
#include <dithering_pars_fragment>
#define packFloatToRGBA(v) packDepthToRGBA(v)
#define unpackRGBAToFloat(v) unpackRGBAToDepth(v)
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
#if DEPTH_PACKING == 3201
uniform lowp sampler2D depthBuffer;
#elif defined(GL_FRAGMENT_PRECISION_HIGH)
uniform highp sampler2D depthBuffer;
#else
uniform mediump sampler2D depthBuffer;
#endif
uniform vec2 resolution;uniform vec2 texelSize;uniform float cameraNear;uniform float cameraFar;uniform float aspect;uniform float time;varying vec2 vUv;vec4 sRGBToLinear(const in vec4 value){return vec4(mix(pow(value.rgb*0.9478672986+vec3(0.0521327014),vec3(2.4)),value.rgb*0.0773993808,vec3(lessThanEqual(value.rgb,vec3(0.04045)))),value.a);}float readDepth(const in vec2 uv){
#if DEPTH_PACKING == 3201
float depth=unpackRGBAToDepth(texture2D(depthBuffer,uv));
#else
float depth=texture2D(depthBuffer,uv).r;
#endif
#if defined(USE_LOGARITHMIC_DEPTH_BUFFER) || defined(LOG_DEPTH)
float d=pow(2.0,depth*log2(cameraFar+1.0))-1.0;float a=cameraFar/(cameraFar-cameraNear);float b=cameraFar*cameraNear/(cameraNear-cameraFar);depth=a+b/d;
#elif defined(USE_REVERSED_DEPTH_BUFFER)
depth=1.0-depth;
#endif
return depth;}float getViewZ(const in float depth){
#ifdef PERSPECTIVE_CAMERA
return perspectiveDepthToViewZ(depth,cameraNear,cameraFar);
#else
return orthographicDepthToViewZ(depth,cameraNear,cameraFar);
#endif
}vec3 RGBToHCV(const in vec3 RGB){vec4 P=mix(vec4(RGB.bg,-1.0,2.0/3.0),vec4(RGB.gb,0.0,-1.0/3.0),step(RGB.b,RGB.g));vec4 Q=mix(vec4(P.xyw,RGB.r),vec4(RGB.r,P.yzx),step(P.x,RGB.r));float C=Q.x-min(Q.w,Q.y);float H=abs((Q.w-Q.y)/(6.0*C+EPSILON)+Q.z);return vec3(H,C,Q.x);}vec3 RGBToHSL(const in vec3 RGB){vec3 HCV=RGBToHCV(RGB);float L=HCV.z-HCV.y*0.5;float S=HCV.y/(1.0-abs(L*2.0-1.0)+EPSILON);return vec3(HCV.x,S,L);}vec3 HueToRGB(const in float H){float R=abs(H*6.0-3.0)-1.0;float G=2.0-abs(H*6.0-2.0);float B=2.0-abs(H*6.0-4.0);return clamp(vec3(R,G,B),0.0,1.0);}vec3 HSLToRGB(const in vec3 HSL){vec3 RGB=HueToRGB(HSL.x);float C=(1.0-abs(2.0*HSL.z-1.0))*HSL.y;return(RGB-0.5)*C+HSL.z;}FRAGMENT_HEAD void main(){FRAGMENT_MAIN_UV vec4 color0=texture2D(inputBuffer,UV);vec4 color1=vec4(0.0);FRAGMENT_MAIN_IMAGE color0.a=clamp(color0.a,0.0,1.0);gl_FragColor=color0;
#ifdef ENCODE_OUTPUT
#include <colorspace_fragment>
#endif
#include <dithering_fragment>
}`,ku="uniform vec2 resolution;uniform vec2 texelSize;uniform float cameraNear;uniform float cameraFar;uniform float aspect;uniform float time;varying vec2 vUv;VERTEX_HEAD void main(){vUv=position.xy*0.5+0.5;VERTEX_MAIN_SUPPORT gl_Position=vec4(position.xy,1.0,1.0);}",Ru=class extends yt{constructor(e,t,o,a,s=!1){super({name:"EffectMaterial",defines:{THREE_REVISION:yn.replace(/\D+/g,""),DEPTH_PACKING:"0",ENCODE_OUTPUT:"1"},uniforms:{inputBuffer:new Qe(null),depthBuffer:new Qe(null),resolution:new Qe(new Re),texelSize:new Qe(new Re),cameraNear:new Qe(.3),cameraFar:new Qe(1e3),aspect:new Qe(1),time:new Qe(0)},blending:Er,toneMapped:!1,depthWrite:!1,depthTest:!1,dithering:s}),e&&this.setShaderParts(e),t&&this.setDefines(t),o&&this.setUniforms(o),this.copyCameraSettings(a)}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get depthBuffer(){return this.uniforms.depthBuffer.value}set depthBuffer(e){this.uniforms.depthBuffer.value=e}get depthPacking(){return Number(this.defines.DEPTH_PACKING)}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}setDepthBuffer(e,t=Dr){this.depthBuffer=e,this.depthPacking=t}setShaderData(e){this.setShaderParts(e.shaderParts),this.setDefines(e.defines),this.setUniforms(e.uniforms),this.setExtensions(e.extensions)}setShaderParts(e){return this.fragmentShader=Tu.replace(qe.FRAGMENT_HEAD,e.get(qe.FRAGMENT_HEAD)||"").replace(qe.FRAGMENT_MAIN_UV,e.get(qe.FRAGMENT_MAIN_UV)||"").replace(qe.FRAGMENT_MAIN_IMAGE,e.get(qe.FRAGMENT_MAIN_IMAGE)||""),this.vertexShader=ku.replace(qe.VERTEX_HEAD,e.get(qe.VERTEX_HEAD)||"").replace(qe.VERTEX_MAIN_SUPPORT,e.get(qe.VERTEX_MAIN_SUPPORT)||""),this.needsUpdate=!0,this}setDefines(e){for(const t of e.entries())this.defines[t[0]]=t[1];return this.needsUpdate=!0,this}setUniforms(e){for(const t of e.entries())this.uniforms[t[0]]=t[1];return this}setExtensions(e){this.extensions={};for(const t of e)this.extensions[t]=!0;return this}get encodeOutput(){return this.defines.ENCODE_OUTPUT!==void 0}set encodeOutput(e){this.encodeOutput!==e&&(e?this.defines.ENCODE_OUTPUT="1":delete this.defines.ENCODE_OUTPUT,this.needsUpdate=!0)}isOutputEncodingEnabled(e){return this.encodeOutput}setOutputEncodingEnabled(e){this.encodeOutput=e}get time(){return this.uniforms.time.value}set time(e){this.uniforms.time.value=e}setDeltaTime(e){this.uniforms.time.value+=e}adoptCameraSettings(e){this.copyCameraSettings(e)}copyCameraSettings(e){e&&(this.uniforms.cameraNear.value=e.near,this.uniforms.cameraFar.value=e.far,e instanceof t1?this.defines.PERSPECTIVE_CAMERA="1":delete this.defines.PERSPECTIVE_CAMERA,this.needsUpdate=!0)}setSize(e,t){const o=this.uniforms;o.resolution.value.set(e,t),o.texelSize.value.set(1/e,1/t),o.aspect.value=e/t}static get Section(){return qe}};function ll(e,t,o){for(const a of t){const s="$1"+e+a.charAt(0).toUpperCase()+a.slice(1),r=new RegExp("([^\\.])(\\b"+a+"\\b)","g");for(const n of o.entries())n[1]!==null&&o.set(n[0],n[1].replace(r,s))}}function Bu(e,t,o){let a=t.getFragmentShader(),s=t.getVertexShader();const r=a!==void 0&&/mainImage/.test(a),n=a!==void 0&&/mainUv/.test(a);if(o.attributes|=t.getAttributes(),a===void 0)throw new Error(`Missing fragment shader (${t.name})`);if(n&&(o.attributes&Ha.CONVOLUTION)!==0)throw new Error(`Effects that transform UVs are incompatible with convolution effects (${t.name})`);if(!r&&!n)throw new Error(`Could not find mainImage or mainUv function (${t.name})`);{const i=/\w+\s+(\w+)\([\w\s,]*\)\s*{/g,l=o.shaderParts;let c=l.get(qe.FRAGMENT_HEAD)||"",f=l.get(qe.FRAGMENT_MAIN_UV)||"",h=l.get(qe.FRAGMENT_MAIN_IMAGE)||"",d=l.get(qe.VERTEX_HEAD)||"",u=l.get(qe.VERTEX_MAIN_SUPPORT)||"";const p=new Set,g=new Set;if(n&&(f+=`	${e}MainUv(UV);
`,o.uvTransformation=!0),s!==null&&/mainSupport/.test(s)){const b=/mainSupport *\([\w\s]*?uv\s*?\)/.test(s);u+=`	${e}MainSupport(`,u+=b?`vUv);
`:`);
`;for(const y of s.matchAll(/(?:varying\s+\w+\s+([\S\s]*?);)/g))for(const w of y[1].split(/\s*,\s*/))o.varyings.add(w),p.add(w),g.add(w);for(const y of s.matchAll(i))g.add(y[1])}for(const b of a.matchAll(i))g.add(b[1]);for(const b of t.defines.keys())g.add(b.replace(/\([\w\s,]*\)/g,""));for(const b of t.uniforms.keys())g.add(b);g.delete("while"),g.delete("for"),g.delete("if"),t.uniforms.forEach((b,y)=>o.uniforms.set(e+y.charAt(0).toUpperCase()+y.slice(1),b)),t.defines.forEach((b,y)=>o.defines.set(e+y.charAt(0).toUpperCase()+y.slice(1),b));const v=new Map([["fragment",a],["vertex",s]]);ll(e,g,o.defines),ll(e,g,v),a=v.get("fragment"),s=v.get("vertex");const m=t.blendMode;if(o.blendModes.set(m.blendFunction,m),r){t.inputColorSpace!==null&&t.inputColorSpace!==o.colorSpace&&(h+=t.inputColorSpace===Lo?`color0 = sRGBTransferOETF(color0);
	`:`color0 = sRGBToLinear(color0);
	`),t.outputColorSpace!==An?o.colorSpace=t.outputColorSpace:t.inputColorSpace!==null&&(o.colorSpace=t.inputColorSpace);const b=/MainImage *\([\w\s,]*?depth[\w\s,]*?\)/;h+=`${e}MainImage(color0, UV, `,(o.attributes&Ha.DEPTH)!==0&&b.test(a)&&(h+="depth, ",o.readDepth=!0),h+=`color1);
	`;const y=e+"BlendOpacity";o.uniforms.set(y,m.opacity),h+=`color0 = blend${m.blendFunction}(color0, color1, ${y});

	`,c+=`uniform float ${y};

`}if(c+=a+`
`,s!==null&&(d+=s+`
`),l.set(qe.FRAGMENT_HEAD,c),l.set(qe.FRAGMENT_MAIN_UV,f),l.set(qe.FRAGMENT_MAIN_IMAGE,h),l.set(qe.VERTEX_HEAD,d),l.set(qe.VERTEX_MAIN_SUPPORT,u),t.extensions!==null)for(const b of t.extensions)o.extensions.add(b)}}var cl=class extends Go{constructor(e,...t){super("EffectPass"),this.fullscreenMaterial=new Ru(null,null,null,e),this.listener=o=>this.handleEvent(o),this.effects=[],this.setEffects(t),this.skipRendering=!1,this.minTime=1,this.maxTime=Number.POSITIVE_INFINITY,this.timeScale=1}set mainScene(e){for(const t of this.effects)t.mainScene=e}set mainCamera(e){this.fullscreenMaterial.copyCameraSettings(e);for(const t of this.effects)t.mainCamera=e}get encodeOutput(){return this.fullscreenMaterial.encodeOutput}set encodeOutput(e){this.fullscreenMaterial.encodeOutput=e}get dithering(){return this.fullscreenMaterial.dithering}set dithering(e){const t=this.fullscreenMaterial;t.dithering=e,t.needsUpdate=!0}setEffects(e){for(const t of this.effects)t.removeEventListener("change",this.listener);this.effects=e.sort((t,o)=>o.attributes-t.attributes);for(const t of this.effects)t.addEventListener("change",this.listener)}updateMaterial(){const e=new Th;let t=0;for(const n of this.effects)if(n.blendMode.blendFunction===We.DST)e.attributes|=n.getAttributes()&Ha.DEPTH;else{if((e.attributes&n.getAttributes()&Ha.CONVOLUTION)!==0)throw new Error(`Convolution effects cannot be merged (${n.name})`);Bu("e"+t++,n,e)}let o=e.shaderParts.get(qe.FRAGMENT_HEAD),a=e.shaderParts.get(qe.FRAGMENT_MAIN_IMAGE),s=e.shaderParts.get(qe.FRAGMENT_MAIN_UV);const r=/\bblend\b/g;for(const n of e.blendModes.values())o+=n.getShaderCode().replace(r,`blend${n.blendFunction}`)+`
`;(e.attributes&Ha.DEPTH)!==0?(e.readDepth&&(a=`float depth = readDepth(UV);

	`+a),this.needsDepthTexture=this.getDepthTexture()===null):this.needsDepthTexture=!1,e.colorSpace===Lo&&(a+=`color0 = sRGBToLinear(color0);
	`),e.uvTransformation?(s=`vec2 transformedUv = vUv;
`+s,e.defines.set("UV","transformedUv")):e.defines.set("UV","vUv"),e.shaderParts.set(qe.FRAGMENT_HEAD,o),e.shaderParts.set(qe.FRAGMENT_MAIN_IMAGE,a),e.shaderParts.set(qe.FRAGMENT_MAIN_UV,s);for(const[n,i]of e.shaderParts)i!==null&&e.shaderParts.set(n,i.trim().replace(/^#/,`
#`));this.skipRendering=t===0,this.needsSwap=!this.skipRendering,this.fullscreenMaterial.setShaderData(e)}recompile(){this.updateMaterial()}getDepthTexture(){return this.fullscreenMaterial.depthBuffer}setDepthTexture(e,t=Dr){this.fullscreenMaterial.depthBuffer=e,this.fullscreenMaterial.depthPacking=t;for(const o of this.effects)o.setDepthTexture(e,t)}render(e,t,o,a,s){for(const r of this.effects)r.update(e,t,a);if(!this.skipRendering||this.renderToScreen){const r=this.fullscreenMaterial;r.inputBuffer=t.texture,r.time+=a*this.timeScale,e.setRenderTarget(this.renderToScreen?null:o),e.render(this.scene,this.camera)}}setSize(e,t){this.fullscreenMaterial.setSize(e,t);for(const o of this.effects)o.setSize(e,t)}initialize(e,t,o){this.renderer=e;for(const a of this.effects)a.initialize(e,t,o);this.updateMaterial(),o!==void 0&&o!==Fa&&(this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}dispose(){super.dispose();for(const e of this.effects)e.removeEventListener("change",this.listener),e.dispose()}handleEvent(e){switch(e.type){case"change":this.recompile();break}}};function Mt(e){return e&&e.__esModule?e.default:e}class Iu extends lt{boundingSphere=new Rs;constructor(){super(),this.setAttribute("position",new Oe(new Float32Array([-1,-1,3,-1,-1,3]),2)),this.setAttribute("uv",new Oe(new Float32Array([0,0,2,0,0,2]),2))}computeBoundingSphere(){}}const Pu=new Iu,zu=new mr;class Za{constructor(t){this._mesh=new Pt(Pu,t),this._mesh.frustumCulled=!1}render(t){t.render(this._mesh,zu)}get material(){return this._mesh.material}set material(t){this._mesh.material=t}dispose(){this._mesh.material.dispose(),this._mesh.geometry.dispose()}}const pn=6,Lu=4,Fu={uniforms:{sceneDepth:{value:null},levels:{value:[]},baseSize:{value:new Re}},depthWrite:!1,depthTest:!1,vertexShader:`
    void main() {
        gl_Position = vec4(position, 1.0);
    }`,fragmentShader:`
    #define DEPTH_MIP_LEVELS ${pn}
    uniform highp sampler2D sceneDepth;
    uniform vec4 levels[DEPTH_MIP_LEVELS];
    uniform vec2 baseSize;
    void main() {
        ivec2 atlasTexel = ivec2(gl_FragCoord.xy);
        float depth = 0.0;
        for (int level = DEPTH_MIP_LEVELS - 1; level >= 0; level--) {
            ivec2 texel = atlasTexel - ivec2(levels[level].xy);
            if (any(lessThan(texel, ivec2(0))) || any(greaterThanEqual(texel, ivec2(levels[level].zw)))) {
                continue;
            }
            // Level k + 1 texel (x, y) keeps level k texel (2x + (y & 1 ^ 1), 2y + (x & 1 ^ 1)).
            for (int below = level - 1; below >= -1; below--) {
                ivec2 belowSize = below < 0 ? ivec2(baseSize) : ivec2(levels[max(below, 0)].zw);
                texel = min(2 * texel + ivec2((texel.y & 1) ^ 1, (texel.x & 1) ^ 1), belowSize - 1);
            }
            depth = texelFetch(sceneDepth, texel, 0).x;
            break;
        }
        gl_FragColor = vec4(depth, 0.0, 0.0, 1.0);
    }`};class Nu{constructor(){this.levels=Array.from({length:pn},()=>new at),this.baseSize=new Re,this.target=null,this.quad=new Za(new yt(Fu))}resize(t,o){if(t=Math.max(1,Math.floor(t)),o=Math.max(1,Math.floor(o)),this.target&&this.baseSize.x===t&&this.baseSize.y===o)return;this.baseSize.set(t,o);let a=t,s=o,r=0;for(let l=0;l<pn;l++)a=Math.max(1,a>>1),s=Math.max(1,s>>1),l===0?this.levels[l].set(0,0,a,s):(this.levels[l].set(r,this.levels[0].w,a,s),r+=a);const n=Math.max(this.levels[0].z,r),i=this.levels[0].w+this.levels[1].w;this.target?.dispose(),this.target=new At(n,i,{type:as,format:br,minFilter:Gt,magFilter:Gt,depthBuffer:!1,generateMipmaps:!1})}update(t,o,a,s){this.resize(a,s);const r=this.quad.material.uniforms;r.sceneDepth.value=o,r.levels.value=this.levels,r.baseSize.value=this.baseSize,t.setRenderTarget(this.target),this.quad.render(t)}dispose(){this.target?.dispose(),this.target=null,this.quad.dispose()}}const Ou={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},sceneNormal:{value:null},projMat:{value:new je},viewMat:{value:new je},projViewMat:{value:new je},projectionMatrixInv:{value:new je},viewMatrixInv:{value:new je},cameraPos:{value:new fe},resolution:{value:new Re},biasAdjustment:{value:new Re},time:{value:0},samples:{value:[]},bluenoise:{value:null},distanceFalloff:{value:1},radius:{value:5},near:{value:.1},far:{value:1e3},ortho:{value:!1},screenSpaceRadius:{value:!1},frame:{value:0},depthMipAtlas:{value:null},depthMipLevels:{value:[]}},depthWrite:!1,depthTest:!1,vertexShader:`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1);
}`,fragmentShader:`
    #define SAMPLES 16
    #define FSAMPLES 16.0
uniform sampler2D sceneDiffuse;
uniform highp sampler2D sceneNormal;
uniform highp sampler2D sceneDepth;
uniform mat4 projectionMatrixInv;
uniform mat4 viewMatrixInv;
uniform mat4 projMat;
uniform mat4 viewMat;
uniform mat4 projViewMat;
uniform vec3 cameraPos;
uniform vec2 resolution;
uniform vec2 biasAdjustment;
uniform float time;
uniform vec3[SAMPLES] samples;
uniform float radius;
uniform float distanceFalloff;
uniform float near;
uniform float far;
uniform float frame;
uniform bool ortho;
uniform bool screenSpaceRadius;
uniform sampler2D bluenoise;
#ifdef DEPTH_MIP
uniform highp sampler2D depthMipAtlas;
uniform vec4 depthMipLevels[${pn}];
#endif
    varying vec2 vUv;
    highp float linearize_depth(highp float d, highp float zNear,highp float zFar)
    {
        return (zFar * zNear) / (zFar - d * (zFar - zNear));
    }
    highp float linearize_depth_ortho(highp float d, highp float nearZ, highp float farZ) {
      return nearZ + (farZ - nearZ) * d;
    }
    highp float linearize_depth_log(highp float d, highp float nearZ,highp float farZ) {
      float depth = pow(2.0, d * log2(farZ + 1.0)) - 1.0;
      float a = farZ / (farZ - nearZ);
      float b = farZ * nearZ / (nearZ - farZ);
      float linDepth = a + b / depth;
      /*return ortho ? linearize_depth_ortho(
        linDepth,
        nearZ,
        farZ
      ) :linearize_depth(linDepth, nearZ, farZ);*/
       #ifdef ORTHO

       return linearize_depth_ortho(d, nearZ, farZ);

        #else
        return linearize_depth(linDepth, nearZ, farZ);
        #endif
    }

    vec3 getWorldPosLog(vec3 posS) {
      vec2 uv = posS.xy;
      float z = posS.z;
      float nearZ =near;
      float farZ = far;
      float depth = pow(2.0, z * log2(farZ + 1.0)) - 1.0;
      float a = farZ / (farZ - nearZ);
      float b = farZ * nearZ / (nearZ - farZ);
      float linDepth = a + b / depth;
      vec4 clipVec = vec4(uv, linDepth, 1.0) * 2.0 - 1.0;
      vec4 wpos = projectionMatrixInv * clipVec;
      return wpos.xyz / wpos.w;
    }
    float depthToClipZ(float depth) {
      #ifdef REVERSEDEPTH
        return depth;
      #else
        return depth * 2.0 - 1.0;
      #endif
    }
    bool isBackgroundDepth(float depth) {
      #ifdef REVERSEDEPTH
        return depth == 0.0;
      #else
        return depth == 1.0;
      #endif
    }
    vec3 getWorldPos(float depth, vec2 coord) {
      #ifdef LOGDEPTH
        #ifndef ORTHO
          return getWorldPosLog(vec3(coord, depth));
        #endif
      #endif
      #ifdef ORTHO
        float z = depthToClipZ(depth);
        vec4 clipSpacePosition = vec4(coord * 2. - 1., z, 1.);
        vec4 viewSpacePosition = projectionMatrixInv * clipSpacePosition;
        viewSpacePosition.xyz /= viewSpacePosition.w;
        return viewSpacePosition.xyz;
      #else
        vec2 ndc = coord * 2. - 1.;
        float ndcZ = depthToClipZ(depth);
        mat4 Q = projectionMatrixInv;
        vec3 view = vec3(Q[0][0] * ndc.x + Q[3][0], Q[1][1] * ndc.y + Q[3][1], Q[3][2]);
        float invW = 1. / (Q[2][3] * ndcZ + Q[3][3]);
        return view * invW;
      #endif
  }

  vec3 computeNormal(vec3 worldPos, vec2 vUv) {
    ivec2 p = ivec2(vUv * resolution);
    float c0 = texelFetch(sceneDepth, p, 0).x;
    float l2 = texelFetch(sceneDepth, p - ivec2(2, 0), 0).x;
    float l1 = texelFetch(sceneDepth, p - ivec2(1, 0), 0).x;
    float r1 = texelFetch(sceneDepth, p + ivec2(1, 0), 0).x;
    float r2 = texelFetch(sceneDepth, p + ivec2(2, 0), 0).x;
    float b2 = texelFetch(sceneDepth, p - ivec2(0, 2), 0).x;
    float b1 = texelFetch(sceneDepth, p - ivec2(0, 1), 0).x;
    float t1 = texelFetch(sceneDepth, p + ivec2(0, 1), 0).x;
    float t2 = texelFetch(sceneDepth, p + ivec2(0, 2), 0).x;

    float dl = abs((2.0 * l1 - l2) - c0);
    float dr = abs((2.0 * r1 - r2) - c0);
    float db = abs((2.0 * b1 - b2) - c0);
    float dt = abs((2.0 * t1 - t2) - c0);

    vec3 ce = getWorldPos(c0, vUv).xyz;

    vec3 dpdx = (dl < dr) ? ce - getWorldPos(l1, (vUv - vec2(1.0 / resolution.x, 0.0))).xyz
                          : -ce + getWorldPos(r1, (vUv + vec2(1.0 / resolution.x, 0.0))).xyz;
    vec3 dpdy = (db < dt) ? ce - getWorldPos(b1, (vUv - vec2(0.0, 1.0 / resolution.y))).xyz
                          : -ce + getWorldPos(t1, (vUv + vec2(0.0, 1.0 / resolution.y))).xyz;

    return normalize(cross(dpdx, dpdy));
}

mat3 makeRotationZ(float theta) {
	float c = cos(theta);
	float s = sin(theta);
	return mat3(c, - s, 0,
			s,  c, 0,
			0,  0, 1);
  }

void main() {
      vec4 diffuse = texture2D(sceneDiffuse, vUv);
      float depth = texture2D(sceneDepth, vUv).x;
      if (isBackgroundDepth(depth)) {
        gl_FragColor = vec4(vec3(1.0), 1.0);
        return;
      }
      vec3 worldPos = getWorldPos(depth, vUv);
      #ifdef HALFRES
        vec3 normal = texture2D(sceneNormal, vUv).rgb;
      #else
        vec3 normal = computeNormal(worldPos, vUv);
      #endif
      vec4 noise = texture2D(bluenoise, gl_FragCoord.xy / 128.0);
      vec2 harmoniousNumbers = vec2(
        1.618033988749895,
        1.324717957244746
      );
      noise.rg += harmoniousNumbers * frame;
      noise.rg = fract(noise.rg);
        vec3 helperVec = vec3(0.0, 1.0, 0.0);
        if (dot(helperVec, normal) > 0.99) {
          helperVec = vec3(1.0, 0.0, 0.0);
        }
        vec3 tangent = normalize(cross(helperVec, normal));
        vec3 bitangent = cross(normal, tangent);
        mediump mat3 tbn = mat3(tangent, bitangent, normal) *  makeRotationZ( noise.r * 3.1415962 * 2.0) ;

      mediump float occluded = 0.0;
      mediump float totalWeight = 0.0;
      float radiusToUse = screenSpaceRadius ? distance(
        worldPos,
        getWorldPos(depth, vUv +
          vec2(radius, 0.0) / resolution)
      ) : radius;
      float distanceFalloffToUse =screenSpaceRadius ?
          radiusToUse * distanceFalloff
      : radiusToUse * distanceFalloff * 0.2;
      float bias = (min(
        0.1,
        distanceFalloffToUse * 0.1
      ) / near) * fwidth(length(worldPos)) / radiusToUse;
      bias = biasAdjustment.x + biasAdjustment.y * bias;
      mediump float offsetMove = noise.g;
      mediump float offsetMoveInv = 1.0 / FSAMPLES;
      float farTimesNear = far * near;
      float farMinusNear = far - near;
      
      for(int i = 0; i < SAMPLES; i++) {
        mediump vec3 sampleDirection = tbn * samples[i];

        float moveAmt = fract(offsetMove);
        offsetMove += offsetMoveInv;
        vec3 samplePos = worldPos + radiusToUse * moveAmt * sampleDirection;
        vec4 offset = projMat * vec4(samplePos, 1.0);
        offset.xyz /= offset.w;
        offset.xy = offset.xy * 0.5 + 0.5;
        #ifndef REVERSEDEPTH
        offset.z = offset.z * 0.5 + 0.5;
        #endif
        
        // Every sample reads depth (clamped on screen) and off-screen ones are dropped with a
        // select, not a branch, so the compiler can issue all depth reads up front.
        bool insideScreen = all(greaterThan(offset.xyz * (1.0 - offset.xyz), vec3(0.0)));
        {
          vec2 sampleUv = clamp(offset.xy, 0.0, 1.0);
          #ifdef DEPTH_MIP
          // Far samples read a coarser depth level (see DepthMipAtlas.js) to stay in cache.
          vec2 screenDelta = (offset.xy - vUv) * resolution;
          int mipLevel = int(clamp(
            floor(0.5 * log2(max(dot(screenDelta, screenDelta), 1.0))) - ${Lu}.0,
            0.0,
            ${pn}.0
          ));
          float sampleDepth;
          if (mipLevel == 0) {
            sampleDepth = textureLod(sceneDepth, sampleUv, 0.0).x;
          } else {
            vec4 level = depthMipLevels[mipLevel - 1];
            ivec2 texel = min(ivec2(sampleUv * level.zw), ivec2(level.zw) - 1);
            sampleDepth = texelFetch(depthMipAtlas, ivec2(level.xy) + texel, 0).x;
          }
          #else
          float sampleDepth = textureLod(sceneDepth, sampleUv, 0.0).x;
          #endif

          /*#ifdef LOGDEPTH
          float distSample = linearize_depth_log(sampleDepth, near, far);
      #else
          #ifdef ORTHO
              float distSample = near + farMinusNear * sampleDepth;
          #else
              float distSample = (farTimesNear) / (far - sampleDepth * farMinusNear);
          #endif
      #endif*/
      #ifdef REVERSEDEPTH
          float distSample = -getWorldPos(sampleDepth, offset.xy).z;
      #else
        #ifdef ORTHO
          float distSample = near + sampleDepth * farMinusNear;
        #else
          #ifdef LOGDEPTH
              float distSample = linearize_depth_log(sampleDepth, near, far);
          #else
              float distSample = (farTimesNear) / (far - sampleDepth * farMinusNear);
          #endif
        #endif
      #endif
      
      #ifdef REVERSEDEPTH
          float distWorld = -samplePos.z;
      #else
        #ifdef ORTHO
          float distWorld = near + offset.z * farMinusNear;
        #else
          float distWorld = (farTimesNear) / (far - offset.z * farMinusNear);
        #endif
      #endif
          
          mediump float rangeCheck = smoothstep(0.0, 1.0, distanceFalloffToUse / (abs(distSample - distWorld)));
          vec2 diff = gl_FragCoord.xy - floor(offset.xy * resolution);
          occluded += insideScreen ? rangeCheck * float(distSample != distWorld) * float(sampleDepth != depth) * step(distSample + bias, distWorld) * step(
            1.0,
            dot(diff, diff)
          ) : 0.0;
          
          totalWeight += insideScreen ? 1.0 : 0.0;
        }
      }
      float occ = clamp(1.0 - occluded / (totalWeight == 0.0 ? 1.0 : totalWeight), 0.0, 1.0);
      gl_FragColor = vec4(occ, 0.5 + 0.5 * normal);
}`},Hu={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},tDiffuse:{value:null},transparencyDWFalse:{value:null},transparencyDWTrue:{value:null},transparencyDWTrueDepth:{value:null},transparencyAware:{value:!1},projMat:{value:new je},viewMat:{value:new je},projectionMatrixInv:{value:new je},resolution:{value:new Re},color:{value:new fe(0,0,0)},blueNoise:{value:null},downsampledDepth:{value:null},time:{value:0},intensity:{value:5},renderMode:{value:0},gammaCorrection:{value:!1},ortho:{value:!1},near:{value:.1},far:{value:1e3},screenSpaceRadius:{value:!1},radius:{value:0},distanceFalloff:{value:1},fog:{value:!1},fogExp:{value:!1},fogDensity:{value:0},fogNear:{value:1/0},fogFar:{value:1/0},colorMultiply:{value:!0},aoTones:{value:0}},depthWrite:!1,depthTest:!1,vertexShader:`
		varying vec2 vUv;
		void main() {
			vUv = uv;
			gl_Position = vec4(position, 1);
		}`,fragmentShader:`
		uniform sampler2D sceneDiffuse;
    uniform highp sampler2D sceneDepth;
    uniform highp sampler2D downsampledDepth;
    uniform highp sampler2D transparencyDWFalse;
    uniform highp sampler2D transparencyDWTrue;
    uniform highp sampler2D transparencyDWTrueDepth;
    uniform sampler2D tDiffuse;
    uniform sampler2D blueNoise;
    uniform vec2 resolution;
    uniform vec3 color;
    uniform mat4 projectionMatrixInv;
    uniform float intensity;
    uniform float renderMode;
    uniform float near;
    uniform float far;
    uniform float aoTones;
    uniform bool gammaCorrection;
    uniform bool ortho;
    uniform bool screenSpaceRadius;
    uniform bool fog;
    uniform bool fogExp;
    uniform bool colorMultiply;
    uniform bool transparencyAware;
    uniform float fogDensity;
    uniform float fogNear;
    uniform float fogFar;
    uniform float radius;
    uniform float distanceFalloff;
    varying vec2 vUv;
    highp float linearize_depth(highp float d, highp float zNear,highp float zFar)
    {
        return (zFar * zNear) / (zFar - d * (zFar - zNear));
    }
    highp float linearize_depth_ortho(highp float d, highp float nearZ, highp float farZ) {
      return nearZ + (farZ - nearZ) * d;
    }
    highp float linearize_depth_log(highp float d, highp float nearZ,highp float farZ) {
      float depth = pow(2.0, d * log2(farZ + 1.0)) - 1.0;
      float a = farZ / (farZ - nearZ);
      float b = farZ * nearZ / (nearZ - farZ);
      float linDepth = a + b / depth;
      return ortho ? linearize_depth_ortho(
        linDepth,
        nearZ,
        farZ
      ) :linearize_depth(linDepth, nearZ, farZ);
    }
    vec3 getWorldPosLog(vec3 posS) {
        vec2 uv = posS.xy;
        float z = posS.z;
        float nearZ =near;
        float farZ = far;
        float depth = pow(2.0, z * log2(farZ + 1.0)) - 1.0;
        float a = farZ / (farZ - nearZ);
        float b = farZ * nearZ / (nearZ - farZ);
        float linDepth = a + b / depth;
        vec4 clipVec = vec4(uv, linDepth, 1.0) * 2.0 - 1.0;
        vec4 wpos = projectionMatrixInv * clipVec;
        return wpos.xyz / wpos.w;
      }
      float depthToClipZ(float depth) {
        #ifdef REVERSEDEPTH
          return depth;
        #else
          return depth * 2.0 - 1.0;
        #endif
      }
      bool isBackgroundDepth(float depth) {
        #ifdef REVERSEDEPTH
          return depth == 0.0;
        #else
          return depth == 1.0;
        #endif
      }
      vec3 getWorldPos(float depth, vec2 coord) {
        #ifdef LOGDEPTH
          #ifndef ORTHO
            return getWorldPosLog(vec3(coord, depth));
          #endif
        #endif
      //  }
        #ifdef ORTHO
          float z = depthToClipZ(depth);
          vec4 clipSpacePosition = vec4(coord * 2. - 1., z, 1.);
          vec4 viewSpacePosition = projectionMatrixInv * clipSpacePosition;
          viewSpacePosition.xyz /= viewSpacePosition.w;
          return viewSpacePosition.xyz;
        #else
          vec2 ndc = coord * 2. - 1.;
          float ndcZ = depthToClipZ(depth);
          mat4 Q = projectionMatrixInv;
          vec3 view = vec3(Q[0][0] * ndc.x + Q[3][0], Q[1][1] * ndc.y + Q[3][1], Q[3][2]);
          float invW = 1. / (Q[2][3] * ndcZ + Q[3][3]);
          return view * invW;
        #endif
    }
  
    vec3 computeNormal(vec3 worldPos, vec2 vUv) {
      ivec2 p = ivec2(vUv * resolution);
      float c0 = texelFetch(sceneDepth, p, 0).x;
      float l2 = texelFetch(sceneDepth, p - ivec2(2, 0), 0).x;
      float l1 = texelFetch(sceneDepth, p - ivec2(1, 0), 0).x;
      float r1 = texelFetch(sceneDepth, p + ivec2(1, 0), 0).x;
      float r2 = texelFetch(sceneDepth, p + ivec2(2, 0), 0).x;
      float b2 = texelFetch(sceneDepth, p - ivec2(0, 2), 0).x;
      float b1 = texelFetch(sceneDepth, p - ivec2(0, 1), 0).x;
      float t1 = texelFetch(sceneDepth, p + ivec2(0, 1), 0).x;
      float t2 = texelFetch(sceneDepth, p + ivec2(0, 2), 0).x;
  
      float dl = abs((2.0 * l1 - l2) - c0);
      float dr = abs((2.0 * r1 - r2) - c0);
      float db = abs((2.0 * b1 - b2) - c0);
      float dt = abs((2.0 * t1 - t2) - c0);
  
      vec3 ce = getWorldPos(c0, vUv).xyz;
  
      vec3 dpdx = (dl < dr) ? ce - getWorldPos(l1, (vUv - vec2(1.0 / resolution.x, 0.0))).xyz
                            : -ce + getWorldPos(r1, (vUv + vec2(1.0 / resolution.x, 0.0))).xyz;
      vec3 dpdy = (db < dt) ? ce - getWorldPos(b1, (vUv - vec2(0.0, 1.0 / resolution.y))).xyz
                            : -ce + getWorldPos(t1, (vUv + vec2(0.0, 1.0 / resolution.y))).xyz;
  
      return normalize(cross(dpdx, dpdy));
  }

#ifdef NEURAL_UPSAMPLE
    __N8AO_NEURAL_UPSAMPLE__
#endif
    #include <common>
    #include <dithering_pars_fragment>
    void main() {
        //vec4 texel = texture2D(tDiffuse, vUv);//vec3(0.0);
        vec4 sceneTexel = texture2D(sceneDiffuse, vUv);
        float depth = texture2D(sceneDepth, vUv).x;
        #ifdef HALFRES 
        vec4 texel = vec4(0.0);
        if (isBackgroundDepth(depth)) {
            texel = vec4(1.0, 0.0, 0.0, 1.0);
        } else {
        vec3 worldPos = getWorldPos(depth, vUv);
        vec3 normal = computeNormal(getWorldPos(depth, vUv), vUv);
       // vec4 texel = texture2D(tDiffuse, vUv);
       // Find closest depth;
       float totalWeight = 0.0;
       float radiusToUse = screenSpaceRadius ? distance(
        worldPos,
        getWorldPos(depth, vUv +
          vec2(radius, 0.0) / resolution)
      ) : radius;
      float distanceFalloffToUse =screenSpaceRadius ?
          radiusToUse * distanceFalloff
      : distanceFalloff;
#ifdef NEURAL_UPSAMPLE
        texel = vec4(neuralUpsample(worldPos, normal), 0.0, 0.0, 1.0);
#else
        ivec2 halfSize = textureSize(tDiffuse, 0);
        ivec2 base = min(ivec2(vUv * resolution * 0.5), halfSize - 1);
        for(int x = -1; x <= 1; x++) {
            for(int y = -1; y <= 1; y++) {
                ivec2 p = clamp(base + ivec2(x, y), ivec2(0), halfSize - 1);
                // Half-res depth and normals describe the half-res pixel's center.
                vec2 pUv = (vec2(p) + 0.5) / vec2(halfSize);
                float sampleDepth = texelFetch(downsampledDepth,p, 0).x;
                vec4 sampleInfo = texelFetch(tDiffuse, p, 0);
                // The AO target keeps only the normal's x and y (its alpha is the accumulation
                // weight), so z is rebuilt facing the camera.
                vec2 normalXY = sampleInfo.gb * 2.0 - 1.0;
                vec3 normalSample = vec3(normalXY, sqrt(max(1.0 - dot(normalXY, normalXY), 0.0)));
                vec3 worldPosSample = getWorldPos(sampleDepth, pUv);
                float tangentPlaneDist = abs(dot(worldPosSample - worldPos, normal));
                float rangeCheck = exp(-1.0 * tangentPlaneDist * (1.0 / distanceFalloffToUse)) * max(dot(normal, normalSample), 0.0);
                float weight = rangeCheck;
                totalWeight += weight;
                texel += sampleInfo * weight;
            }
        }
        if (totalWeight == 0.0) {
            texel = texture2D(tDiffuse, vUv);
        } else {
            texel /= totalWeight;
        }
#endif
    }
        #else
        vec4 texel = texture2D(tDiffuse, vUv);
        #endif

        #ifdef LOGDEPTH
        texel.r = clamp(texel.r, 0.0, 1.0);
        if (texel.r == 0.0) {
          texel.r = 1.0;
        }
        #endif
     
        float finalAo = pow(texel.r, intensity);
        if (aoTones > 0.0) {
            finalAo = ceil(finalAo * aoTones) / aoTones;
        }
        float fogFactor = 0.0;
        if (fog) {
            float fogDepth = -getWorldPos(depth, vUv).z;
            if (fogExp) {
                fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDepth * fogDepth );
            } else {
                fogFactor = smoothstep( fogNear, fogFar, fogDepth );
            }
        }
        if (transparencyAware) {
            float transparencyDWOff = texture2D(transparencyDWFalse, vUv).a;
            float transparencyDWOn = texture2D(transparencyDWTrue, vUv).a;
            float adjustmentFactorOff = transparencyDWOff;
            float depthSample = texture2D(sceneDepth, vUv).r;
            float trueDepthSample = texture2D(transparencyDWTrueDepth, vUv).r;
            float adjustmentFactorOn = (1.0 - transparencyDWOn) * (
                trueDepthSample == depthSample ? 1.0 : 0.0
            );
            float adjustmentFactor = max(adjustmentFactorOff, adjustmentFactorOn);
            finalAo = mix(finalAo, 1.0, adjustmentFactor);
        }
        finalAo = mix(finalAo, 1.0, fogFactor);
        vec3 aoApplied = color * mix(vec3(1.0), sceneTexel.rgb, float(colorMultiply));
        if (renderMode == 0.0) {
            gl_FragColor = vec4( mix(sceneTexel.rgb, aoApplied, 1.0 - finalAo), sceneTexel.a);
        } else if (renderMode == 1.0) {
            gl_FragColor = vec4( mix(vec3(1.0), aoApplied, 1.0 - finalAo), sceneTexel.a);
        } else if (renderMode == 2.0) {
            gl_FragColor = vec4( sceneTexel.rgb, sceneTexel.a);
        } else if (renderMode == 3.0) {
            if (vUv.x < 0.5) {
                gl_FragColor = vec4( sceneTexel.rgb, sceneTexel.a);
            } else if (abs(vUv.x - 0.5) < 1.0 / resolution.x) {
                gl_FragColor = vec4(1.0);
            } else {
                gl_FragColor = vec4( mix(sceneTexel.rgb, aoApplied, 1.0 - finalAo), sceneTexel.a);
            }
        } else if (renderMode == 4.0) {
            if (vUv.x < 0.5) {
                gl_FragColor = vec4( sceneTexel.rgb, sceneTexel.a);
            } else if (abs(vUv.x - 0.5) < 1.0 / resolution.x) {
                gl_FragColor = vec4(1.0);
            } else {
                gl_FragColor = vec4( mix(vec3(1.0), aoApplied, 1.0 - finalAo), sceneTexel.a);
            }
        }
        #include <dithering_fragment>
        if (gammaCorrection) {
            gl_FragColor = sRGBTransferOETF(gl_FragColor);
        }
    }
    `},Uu={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},tDiffuse:{value:null},projMat:{value:new je},viewMat:{value:new je},projectionMatrixInv:{value:new je},viewMatrixInv:{value:new je},cameraPos:{value:new fe},resolution:{value:new Re},time:{value:0},r:{value:5},blueNoise:{value:null},radius:{value:12},worldRadius:{value:5},index:{value:0},poissonDisk:{value:[]},distanceFalloff:{value:1},near:{value:.1},far:{value:1e3},screenSpaceRadius:{value:!1}},depthWrite:!1,depthTest:!1,vertexShader:`
		varying vec2 vUv;
		void main() {
			vUv = uv;
			gl_Position = vec4(position, 1.0);
		}`,fragmentShader:`
		uniform sampler2D sceneDiffuse;
    uniform highp sampler2D sceneDepth;
    uniform sampler2D tDiffuse;
    uniform sampler2D blueNoise;
    uniform mat4 projectionMatrixInv;
    uniform mat4 viewMatrixInv;
    uniform vec2 resolution;
    uniform float r;
    uniform float radius;
     uniform float worldRadius;
    uniform float index;
     uniform float near;
     uniform float far;
     uniform float distanceFalloff;
    uniform bool screenSpaceRadius;
    varying vec2 vUv;

    highp float linearize_depth(highp float d, highp float zNear,highp float zFar)
    {
        highp float z_n = 2.0 * d - 1.0;
        return 2.0 * zNear * zFar / (zFar + zNear - z_n * (zFar - zNear));
    }
    highp float linearize_depth_log(highp float d, highp float nearZ,highp float farZ) {
     float depth = pow(2.0, d * log2(farZ + 1.0)) - 1.0;
     float a = farZ / (farZ - nearZ);
     float b = farZ * nearZ / (nearZ - farZ);
     float linDepth = a + b / depth;
     return linearize_depth(linDepth, nearZ, farZ);
   }
   highp float linearize_depth_ortho(highp float d, highp float nearZ, highp float farZ) {
     return nearZ + (farZ - nearZ) * d;
   }
   float depthToClipZ(float depth) {
     #ifdef REVERSEDEPTH
       return depth;
     #else
       return depth * 2.0 - 1.0;
     #endif
   }
   bool isBackgroundDepth(float depth) {
     #ifdef REVERSEDEPTH
       return depth == 0.0;
     #else
       return depth == 1.0;
     #endif
   }
   vec3 getWorldPosLog(vec3 posS) {
     vec2 uv = posS.xy;
     float z = posS.z;
     float nearZ =near;
     float farZ = far;
     float depth = pow(2.0, z * log2(farZ + 1.0)) - 1.0;
     float a = farZ / (farZ - nearZ);
     float b = farZ * nearZ / (nearZ - farZ);
     float linDepth = a + b / depth;
     vec4 clipVec = vec4(uv, linDepth, 1.0) * 2.0 - 1.0;
     vec4 wpos = projectionMatrixInv * clipVec;
     return wpos.xyz / wpos.w;
   }
    vec3 getWorldPos(float depth, vec2 coord) {
     #ifdef LOGDEPTH
      #ifndef ORTHO
          return getWorldPosLog(vec3(coord, depth));
      #endif
     #endif
        
        #ifdef ORTHO
          float z = depthToClipZ(depth);
          vec4 clipSpacePosition = vec4(coord * 2. - 1., z, 1.);
          vec4 viewSpacePosition = projectionMatrixInv * clipSpacePosition;
          viewSpacePosition.xyz /= viewSpacePosition.w;
          return viewSpacePosition.xyz;
        #else
          vec2 ndc = coord * 2. - 1.;
          float ndcZ = depthToClipZ(depth);
          mat4 Q = projectionMatrixInv;
          vec3 view = vec3(Q[0][0] * ndc.x + Q[3][0], Q[1][1] * ndc.y + Q[3][1], Q[3][2]);
          float invW = 1.0 / (Q[2][3] * ndcZ + Q[3][3]);
          return view * invW;
        #endif
    }

#ifdef NEURAL_DENOISE
    __N8AO_NEURAL_DENOISE__

    vec3 neuralSafeNormalize(vec3 value, vec3 fallback) {
        float lengthSquared = dot(value, value);
        return lengthSquared > 1e-12 ? value * inversesqrt(lengthSquared) : fallback;
    }

    mat3 neuralLocalFrame(vec3 inputNormal) {
        vec3 frameNormal = neuralSafeNormalize(inputNormal, vec3(0.0, 0.0, 1.0));
        vec3 helper = abs(frameNormal.z) < 0.999
            ? vec3(0.0, 0.0, 1.0)
            : vec3(0.0, 1.0, 0.0);
        vec3 tangent = neuralSafeNormalize(
            cross(helper, frameNormal),
            vec3(1.0, 0.0, 0.0)
        );
        vec3 bitangent = cross(frameNormal, tangent);
        return transpose(mat3(tangent, bitangent, frameNormal));
    }
#endif

    #include <common>
    #define NUM_SAMPLES __N8AO_DENOISE_SAMPLES__
    uniform vec2 poissonDisk[NUM_SAMPLES];
    void main() {
        const float pi = 3.14159;
        vec2 texelSize = vec2(1.0 / resolution.x, 1.0 / resolution.y);
        vec2 uv = vUv;
        vec4 data = texture2D(tDiffuse, vUv);
        float occlusion = data.r;
        float baseOcc = data.r;
        vec3 normal = data.gba * 2.0 - 1.0;
        float count = 1.0;
        float d = texture2D(sceneDepth, vUv).x;
        if (isBackgroundDepth(d)) {
          gl_FragColor = data;
          return;
        }
        vec3 worldPos = getWorldPos(d, vUv);
        float size = radius;
        float angle;
#ifdef NEURAL_DENOISE
        // The neural material is only bound for denoise iteration two.
        angle = texture2D(blueNoise, gl_FragCoord.xy / 128.0).z * PI2;
#else
        if (index == 0.0) {
             angle = texture2D(blueNoise, gl_FragCoord.xy / 128.0).w * PI2;
        } else if (index == 1.0) {
             angle = texture2D(blueNoise, gl_FragCoord.xy / 128.0).z * PI2;
        } else if (index == 2.0) {
             angle = texture2D(blueNoise, gl_FragCoord.xy / 128.0).y * PI2;
        } else {
             angle = texture2D(blueNoise, gl_FragCoord.xy / 128.0).x * PI2;
        }
#endif

        mat2 rotationMatrix = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
        float radiusToUse = screenSpaceRadius ? distance(
          worldPos,
          getWorldPos(d, vUv +
            vec2(worldRadius, 0.0) / resolution)
        ) : worldRadius;
        float distanceFalloffToUse =screenSpaceRadius ?
        radiusToUse * distanceFalloff
    : radiusToUse * distanceFalloff * 0.2;

        float invDistance = (1.0 / distanceFalloffToUse);
#ifdef NEURAL_DENOISE
        vec3 neuralNormal = neuralSafeNormalize(normal, vec3(0.0, 0.0, 1.0));
        float neuralInverseRadius = 1.0 / max(radiusToUse, 1e-6);
        float neuralInverseDistance = 1.0 / max(distanceFalloffToUse, 1e-6);
        // View direction in the center's tangent frame, as in training.
        vec3 neuralView = neuralLocalFrame(normal)
            * neuralSafeNormalize(-worldPos, vec3(0.0, 0.0, 1.0));
        float neuralLogRadius = log(max(worldRadius, 1e-6));
        float neuralLogFalloff = log(max(distanceFalloff, 1e-6));
        // Queries come from the center's first-pass AO, which is known before the tap loop.
        float neuralToken[NEURAL_TOKEN_WIDTH];
        neuralEncodeCenter(float[6](
            baseOcc,
            neuralLogRadius,
            neuralLogFalloff,
            neuralView.x,
            neuralView.y,
            neuralView.z
        ), neuralToken);
        float neuralQueries[NEURAL_QUERY_WIDTH];
        neuralMakeQueries(neuralToken, neuralQueries);
        float neuralSummary[NEURAL_QUERY_WIDTH] = NEURAL_ZERO_SUMMARY;
        float neuralDenominator[NEURAL_QUERY_COUNT] = NEURAL_ZERO_DENOMINATOR;
#endif
        for(int i = 0; i < NUM_SAMPLES; i++) {
            vec2 offset = (rotationMatrix * poissonDisk[i]) * texelSize * size;
            vec4 dataSample = texture2D(tDiffuse, uv + offset);
            float occSample = dataSample.r;
            vec3 normalSample = dataSample.gba * 2.0 - 1.0;
            float dSample = texture2D(sceneDepth, uv + offset).x;
            vec3 worldPosSample = getWorldPos(dSample, uv + offset);
            float tangentPlaneDist = abs(dot(worldPosSample - worldPos, normal));
            float rangeCheck = float(!isBackgroundDepth(dSample)) * exp(-1.0 * tangentPlaneDist * invDistance ) * max(dot(normal, normalSample), 0.0);
            occlusion += occSample * rangeCheck;
            count += rangeCheck;
#ifdef NEURAL_DENOISE
            if (!isBackgroundDepth(dSample)) {
                vec3 neuralDelta = worldPosSample - worldPos;
                float neuralHeight = dot(neuralDelta, neuralNormal);
                neuralEncodeTap(float[5](
                    sqrt(max(dot(neuralDelta, neuralDelta) - neuralHeight * neuralHeight, 0.0))
                        * neuralInverseRadius,
                    neuralHeight * neuralInverseRadius,
                    dot(neuralSafeNormalize(normalSample, vec3(0.0, 0.0, 1.0)), neuralNormal),
                    occSample,
                    tangentPlaneDist * neuralInverseDistance
                ), neuralToken);
                neuralAttend(neuralToken, neuralQueries, neuralSummary, neuralDenominator);
            }
#endif
        }
        if (count > 0.0) {
          occlusion /= count;
        }
        occlusion = clamp(occlusion, 0.0, 1.0);
        if (occlusion == 0.0) {
          occlusion = 1.0;
        }
#ifdef NEURAL_DENOISE
        // The center token sees the final bilateral AO and is attended to last.
        neuralEncodeCenter(float[6](
            occlusion,
            neuralLogRadius,
            neuralLogFalloff,
            neuralView.x,
            neuralView.y,
            neuralView.z
        ), neuralToken);
        neuralAttend(neuralToken, neuralQueries, neuralSummary, neuralDenominator);
        occlusion = clamp(occlusion + neuralHead(neuralSummary, neuralDenominator), 0.0, 1.0);
#endif
        gl_FragColor = vec4(occlusion, 0.5 + 0.5 * normal);
    }
    `};var e2={};e2=JSON.parse('{"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[0.43783164,0.390473098,-0.366750836,0.457545847,1.24783957,0.00699784793],"globalFeatureInverseStandardDeviation":[10.7762499,1.88629949,1.64968634,3.29934478,3.21772695,4.03633451],"globalFeatureMean":[0.919787943,-0.511195958,0.0420053862,-0.00501916651,0.605369925,0.619415224],"globalWeights":[-0.498237908,0.00670673652,0.00152060343,0.00128561188,0.00402788538,0.00678816251,-0.0771772712,-0.0279826578,0.0977897272,0.00205942709,-0.0353725255,-0.182206243,0.190576792,-0.0336237699,-0.00070780341,0.0742666349,0.173491925,0.145801112,-0.329374939,-0.0119222291,-0.0662056282,0.0013825919,0.00677041663,0.0263287611,0.0992663652,0.0201859679,0.0383115783,-0.000026359543,-0.00154593715,-0.0176638458,0.0704428256,0.0043666712,0.0124633005,-0.0001957161,0.0172951035,0.0125593673],"headBias":[-0.18811132,0.0948965773,-0.150786236,-0.428572297,-0.00361282472,-0.0960760415],"headWeights":[-0.349779695,-0.677614272,-3.78093934,1.48417652,1.78316295,0.60994488,-0.288706988,0.444337457,-3.04828668,0.999919236,0.297454536,2.67425728,1.08167505,-0.211544037,1.94777036,-2.04720473,-1.61533034,-1.81531906,-0.268871456,-1.20682883,0.586696744,0.227941558,1.23713028,-0.84190625,0.180674821,0.381884187,0.599859357,0.418890119,-0.745973527,0.140275851,0.912337899,-0.469980091,-1.29117024,-0.33387661,-0.44176051,-0.569980681,-0.0321310423,-0.940412164,1.12141001,0.311931401,-0.0938786566,-0.372619629,-0.846192956,1.06840897,0.411292642,-0.28959462,0.549422562,0.665704966,-1.43473649,-0.926213086,-3.85320234,2.13647246,4.16946936,2.28430319,0.588012576,0.62458235,0.94133085,-0.169601411,0.492336214,-0.474020123,1.69022059,-0.638055801,-1.68348992,-1.15128028,-2.47793055,-1.34734607,0.529119134,-1.73358035,0.523224115,-0.403759301,3.13058639,0.303418279,-0.56067276,-1.78167748,-2.9246037,1.78488731,2.90296459,0.368824869,0.331644475,0.83219707,-0.573884368,-0.00551610626,-0.354529232,1.12002647,0.302889019,0.321854949,-2.37430382,-0.667644799,-1.48869014,-0.385823399,0.0377837978,-1.04985082,1.54539227,0.000523873721,2.00845528,-0.349108458,-0.870733619,-0.272413194,-1.36521316,1.2990303,1.95638001,-0.188038722,2.37597728,-0.85083878,4.10536909,-2.24729896,-2.61444163,-2.2991221,0.985709906,-0.822150469,1.76610732,0.471102774,-0.672168076,2.13004088,-2.19398046,1.77379632,-2.80547023,0.770871639,0.179960966,0.744262457,-0.174077839,-2.23472333,-0.768576086,1.2851423,0.0923231766,3.01212621,-3.76283717,0.036338076,-1.36663747,1.42400813,-0.524636805,1.24904919,3.52172256,0.470047891,4.02753925,-2.8899672,-0.43113178,-1.76285839,1.62054408,0.93694371,-0.310192972,-0.37270534,-0.217828333,-1.79468119],"headWidth":6,"keyProjectionWeights":[-3.33902812,-0.536267698,2.01714158,1.52569818,0.234675318,-0.0199190751,-0.522996366,0.777009666,-2.96427703,-1.68269777,-1.74668443,-1.21742725,-0.149665803,-0.253768742,-0.130375057,-2.44589424,2.78267646,0.564957738,-0.106041111,1.34391129,2.39121079,-1.09815037,-0.0162310768,-0.94102025,0.592346966,-0.877611339,0.822100461,-0.396209598,1.37087905,0.662701786,-0.33238855,1.07927334,1.17617404,2.15566349,0.447210789,-1.01478684],"name":"frame-invariant-w6-10m","outputBias":-0.000645435241,"outputWeights":[-0.372818261,-0.117125496,-0.0229131225,0.205260545,0.0575807579,0.0352538787],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[0.975692391,-0.855476856,-2.6112597,-1.33616245,0.3828471,3.75650811,-3.08311939,-0.183637097,0.799926639,5.05472469,-0.380684286,1.42757761,-0.550761044,-0.420882851,-2.77289224,0.530017316,0.332260936,6.08533239,-0.96134764,-0.0830586925,-3.43319321,1.98897922,0.527699769,10.3556395,3.0345726,-3.55960488,-1.13525546,-3.76720428,1.21770573,12.4426403,-2.60355425,-2.64093018,0.656545401,4.99599934,1.86864853,-6.22469091,-1.83889711,-0.437748134,0.187218606,4.74110746,2.51226878,8.91660213,-3.11046505,-0.588799357,-0.207253695,2.83699632,0.271253496,18.6212864,1.72839391,-1.38337183,1.96843684,-2.33901262,2.90269828,-1.4839524,-1.8591361,2.04251933,1.77161074,5.4193306,-1.36599183,-3.14757466,-0.182765603,1.29674315,-1.05521429,2.25401402,-0.206811205,-0.963144422,5.71507502,-5.14344263,-0.273849398,-4.3076787,6.69000673,3.99203897,0.315123528,-1.32465971,-3.10114861,-0.0378758125,1.19637573,4.44451952,-3.18032098,1.86546385,-2.12358069,4.2800293,-0.502741039,2.31843925,-6.06618166,2.66684651,4.63418913,9.45241642,-1.13186729,-1.45928359,4.54390574,-3.34962153,4.75198603,-6.77375507,2.47302985,12.7788935,3.34261918,-0.862356305,-1.74229538,-4.1722517,1.20036793,11.4210844,-0.552534938,0.389627963,3.99119306,2.24200583,-0.331534415,-5.28202963,0.189935967,0.173227698,2.12633395,0.24529539,-0.0643746853,3.959975,2.03217721,-1.84745824,0.705346525,-1.83792317,0.959801376,-2.78693771,1.99272621,-1.12983501,1.57759488,-5.68606377,0.390426129,1.56775129,-4.77044725,1.86877048,-1.27339029,8.22656536,-2.00721741,4.65022182,-0.240057006,-1.57647789,0.402640164,1.49630237,1.89653265,-2.45852304,1.37989998,-3.74320769,2.44625449,-2.83335567,6.08127356,-1.23896909],"summaryQueries":[0.105387516,0.454028875,-0.430081159,-0.00702179037,0.264354616,-0.228132203,-0.205108106,-0.776229739,-0.466881812,-0.23857826,0.0964843929,-0.13933751,-0.360518366,-0.146551028,0.245282218,0.021966394,0.156582892,-0.213874325,-0.596480668,-0.122390099,0.559692681,-0.455402851,-0.391503394,0.411942124],"supportedAOSamples":[4,64],"supportedDenoiseSamples":[2,16],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[0.804488063,0.790003598,2.48642254,10.2363062,0.122284018],"tapFeatureMean":[0.467297286,0.156966567,0.804100096,0.919606507,1.74726188],"tapFeatureVersion":5,"tapInputBias":[0.0971546993,-0.196101248,-0.284570098,-0.523338139,0.00586045114,0.0224223025],"tapInputWeights":[0.00661610765,-0.472614795,-0.0546437837,-0.533988655,-1.52223134,-3.41688681,10.5672903,-0.0541227944,0.0142248608,-3.16285706,-0.262887836,-0.757909834,0.036780443,-0.0345010608,-2.91157413,-0.578761101,0.264023542,0.585413754,-0.157820433,-1.02857625,0.0244998131,0.0972569212,0.384179115,0.0317516029,-1.87528634,-2.34754252,11.6873474,-0.0754929557,-0.0365382731,-3.03491616],"tokenWidth":6,"valueProjectionWeights":[1.72991586,0.549711049,-3.3594563,-2.85523748,0.253419191,-1.82095242,1.27579415,0.107942834,-2.52012038,-1.24624097,-0.0739918947,1.59550142,0.0109700505,-0.268934995,0.866448998,0.158989862,0.0336840302,1.64906037,0.925075948,0.61349386,-3.0673039,-2.29413342,0.776243091,-0.186843738,0.648555934,-0.561347127,0.0298922714,-0.641319573,0.356067508,1.07836664,-0.447507739,-0.293157369,0.91070205,0.472602487,-1.01833785,0.504232585],"viewFeatures":true}');var t2={};t2=JSON.parse('{"aoCountFeature":true,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[-0.23487520217895508,0.48950883746147156,-0.30546849966049194,0.3173615634441376,0.40140286087989807,0.13670527935028076],"globalFeatureInverseStandardDeviation":[10.773446083068848,1.9641679525375366,1.6521402597427368,3.2980902194976807,3.2336764335632324,4.083446502685547,2.738823413848877],"globalFeatureMean":[0.9217362403869629,-0.4923144578933716,0.025043003261089325,-0.005237828008830547,0.6033159494400024,0.6232529282569885,2.4497241973876953],"globalWeights":[0.0254850871860981,-0.005317260976880789,-0.007180850952863693,-0.011134599335491657,0.16255147755146027,0.09508438408374786,-0.03838718682527542,-0.3525480031967163,-0.0013057778123766184,-0.16403229534626007,-0.0007288795313797891,0.037009816616773605,-0.009373570792376995,-0.01332339271903038,0.014168626628816128,-0.017612656578421593,-0.03153218328952789,-0.06766011565923691,0.0719003677368164,0.15814851224422455,0.0037323313299566507,-0.07866669446229935,0.06905446946620941,0.19048629701137543,0.02467098832130432,0.16497652232646942,-0.14165738224983215,0.09195740520954132,-0.35943859815597534,0.008146993815898895,0.0015961445169523358,0.0015487642958760262,0.01159310806542635,0.06655143946409225,0.005057391710579395,0.018260549753904343,0.033460550010204315,0.02979891747236252,0.0037130878772586584,0.04297925531864166,0.17526447772979736,0.009302761405706406],"headBias":[-0.49185827374458313,0.01934732310473919,0.0871024876832962,-0.21218806505203247,-0.602699875831604,-0.12136935442686081],"headWeights":[1.1111266613006592,-0.22586572170257568,0.7198730707168579,-1.0440499782562256,0.6581113338470459,-0.5818682909011841,-0.6787620186805725,-0.23400487005710602,1.6469072103500366,0.49851536750793457,-0.30568569898605347,-0.9663941264152527,0.5640100836753845,0.6568309664726257,-1.4944493770599365,-0.6121277809143066,0.026223815977573395,1.0962004661560059,-0.2954123020172119,-0.7416629195213318,-1.0015654563903809,0.1011672243475914,-0.2750880718231201,0.18900208175182343,1.8824331760406494,-0.26637592911720276,1.5055253505706787,-1.4948325157165527,0.7318506240844727,0.6958283185958862,-2.680665969848633,0.649141788482666,-0.4300307631492615,2.736664295196533,-2.1459434032440186,-0.18622294068336487,-0.15705765783786774,0.1756553202867508,-0.8836584687232971,-1.3167157173156738,0.48064854741096497,0.24636563658714294,0.8171942830085754,-0.96866375207901,-0.12311527878046036,0.08907859772443771,1.195731520652771,-0.6010469794273376,-0.31442177295684814,0.06256319582462311,-1.1403552293777466,1.0083950757980347,-0.576816201210022,-0.25378674268722534,0.6654301285743713,0.16491831839084625,-0.6477665305137634,-0.08394690603017807,-1.187951922416687,2.8633618354797363,-1.0537290573120117,-0.6821820735931396,-0.27677592635154724,-0.4933861494064331,0.21415925025939941,-0.6251292824745178,1.0035784244537354,0.8126304745674133,1.3597149848937988,-0.7649092674255371,1.516508936882019,-1.4109125137329102,-0.7758139967918396,-0.0921848714351654,-0.44705119729042053,0.5487695932388306,-0.3681693375110626,-0.3481566309928894,-3.7185323238372803,1.2142832279205322,-0.9279266595840454,2.0219886302948,0.7140060663223267,2.4866034984588623,2.372790575027466,-0.6958968639373779,0.3724961578845978,-0.9226368069648743,-1.1621181964874268,-1.0456132888793945,-0.3726767897605896,-0.6010353565216064,-0.5882084369659424,0.04617524892091751,-1.1128591299057007,-0.7252252697944641,0.13949793577194214,0.21132798492908478,-0.0711992084980011,-0.9696488380432129,0.810234785079956,-0.2613503932952881,-1.744551420211792,-1.3586777448654175,0.23254269361495972,2.1415467262268066,-1.0351390838623047,1.022532343864441,1.313363790512085,0.4526016414165497,-0.748141348361969,-1.034693956375122,0.25396692752838135,-0.07268429547548294,0.5651341676712036,0.349802166223526,0.82906174659729,-0.6540957689285278,1.0928452014923096,-0.6196309924125671,-2.2302732467651367,0.3302135467529297,-2.3436026573181152,2.132598876953125,-0.9235839247703552,-0.6759827136993408,2.1004369258880615,-1.3787437677383423,1.6141383647918701,-3.3350090980529785,3.1086294651031494,0.2884121239185333,0.6482406854629517,-0.13405828177928925,0.6876323819160461,1.7825440168380737,-0.6432068943977356,-0.7366701364517212,0.15928620100021362,1.4169843196868896,0.14321061968803406,-0.9000707268714905,-1.8254214525222778,0.9403988122940063],"headWidth":6,"keyProjectionWeights":[1.968758225440979,0.06029555946588516,1.6496589183807373,0.1969003528356552,0.5812652707099915,-0.49263983964920044,-1.4162286520004272,0.6467267870903015,0.9389017820358276,-0.5666568279266357,0.09210626035928726,0.0154453469440341,1.9790271520614624,-0.6524197459220886,0.3852829337120056,-1.0139862298965454,1.4543485641479492,-1.4742259979248047,0.8402373790740967,-1.6299901008605957,0.5867784023284912,0.180627703666687,0.055871233344078064,-0.4523128867149353,-0.5280774235725403,1.2441636323928833,-1.3873804807662964,0.446940541267395,-1.6125956773757935,0.6829583644866943,-0.19958287477493286,0.5077139139175415,1.8004628419876099,-1.0888164043426514,-2.082960844039917,1.764892339706421],"name":"low-end-ao4-8-taps2-8-w6-10m","outputBias":-0.00394976744428277,"outputWeights":[0.09832457453012466,-0.1482764333486557,-0.08873635530471802,-0.403469443321228,-0.07190576940774918,0.09040576219558716],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[-0.7426049709320068,-0.5719303488731384,-3.193450927734375,-0.9577654600143433,0.40415704250335693,-6.56830358505249,-1.1922619342803955,2.4809250831604004,1.2940878868103027,3.264608383178711,-3.5458452701568604,1.3190993070602417,0.7067117691040039,0.32265281677246094,3.1459200382232666,-2.2284884452819824,1.82660710811615,-2.1711184978485107,-2.0983083248138428,-1.545684814453125,-0.24569042026996613,0.03336392343044281,-0.7557753324508667,-4.336874008178711,0.7772427201271057,1.1340705156326294,0.39808061718940735,-0.6557901501655579,-0.717821478843689,0.36376991868019104,-4.532812595367432,2.2300631999969482,-2.299959421157837,-0.1159333810210228,-1.139514684677124,2.038274049758911,-2.1567769050598145,-1.2255606651306152,-2.2613525390625,-0.06955213844776154,0.686713695526123,-2.4105632305145264,1.5480830669403076,0.08907312154769897,2.8444554805755615,0.7416970729827881,-0.2882023751735687,-0.07773427665233612,1.5392664670944214,1.045050024986267,1.26668119430542,-0.4849325120449066,0.35273799300193787,-0.03617783635854721,-0.13010932505130768,-1.1637448072433472,0.429253488779068,0.06385817378759384,0.2689800560474396,-1.339846134185791,-0.4639604985713959,1.805208683013916,0.8485044836997986,0.4042709171772003,-2.134558916091919,0.14060381054878235,0.7928856015205383,-0.014814537018537521,-0.7591497898101807,-0.09340336173772812,0.33959105610847473,0.3742930293083191,-1.9727059602737427,-0.8598183393478394,-1.752785086631775,0.2700415551662445,1.018426537513733,-2.5465080738067627,0.39994364976882935,-0.2866238057613373,1.853872537612915,-0.18617753684520721,0.3271365165710449,-0.4264972507953644,0.15499892830848694,0.7698414325714111,-2.9017550945281982,-0.3716241717338562,-0.46667245030403137,0.051073987036943436,0.25917312502861023,-0.4696865975856781,-1.3365131616592407,0.13455919921398163,0.09333230555057526,-0.7994267344474792,-1.4478063583374023,1.7429078817367554,0.47980016469955444,0.34636157751083374,-1.822554588317871,-1.5870182514190674,-0.9792371988296509,-0.2771056294441223,-3.4887828826904297,0.16184262931346893,0.11151053011417389,0.016441740095615387,0.4298795163631439,-0.012944431975483894,-2.3875114917755127,0.1880328208208084,-0.6474562883377075,-2.384657621383667,0.10586823523044586,0.09706966578960419,2.174907922744751,0.2628093659877777,-0.39121437072753906,0.8147315382957458,-0.21277876198291779,-0.3848346173763275,2.1808743476867676,-0.6166099309921265,1.595718502998352,0.0595792680978775,-0.6556687951087952,-1.1998558044433594,-1.393308401107788,0.17007943987846375,0.4996064305305481,0.14873987436294556,0.3305904269218445,0.3763549327850342,2.4247405529022217,-0.1099848523736,-0.4249989688396454,-1.2989078760147095,-0.6244494318962097,-0.6966514587402344,-3.378746509552002,-0.09526723623275757,0.9617002606391907,0.18756191432476044],"summaryQueries":[-1.3059139251708984,0.4513107240200043,-2.322615385055542,-0.4083015024662018,0.5291218757629395,-0.4556257128715515,-1.1942349672317505,0.32890892028808594,-0.21246710419654846,0.02615520730614662,0.20038092136383057,-0.6428561210632324,-0.34424054622650146,-0.26338937878608704,-0.0962071642279625,-0.018075427040457726,1.3589818477630615,-0.06518024206161499,-0.22449712455272675,0.1584227979183197,-0.4284190237522125,-0.6464412808418274,-0.17804966866970062,-0.6673154830932617],"supportedAOSamples":[4,8],"supportedDenoiseSamples":[2,8],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[0.8376936316490173,0.8167747855186462,2.484034538269043,10.07677173614502,0.11785588413476944],"tapFeatureMean":[0.46911320090293884,0.15568889677524567,0.8032788038253784,0.9206308126449585,1.809395432472229],"tapFeatureVersion":5,"tapInputBias":[0.5654292702674866,0.7262413501739502,-1.026995301246643,-0.14545153081417084,0.08620049804449081,-0.32537832856178284],"tapInputWeights":[0.017292853444814682,0.769314169883728,-0.2591651678085327,-0.15575125813484192,0.7818280458450317,-0.8210893869400024,0.4458440840244293,-0.06454126536846161,0.030049528926610947,-0.8847028017044067,-0.10588371008634567,-7.126821517944336,0.036367520689964294,0.034571573138237,-1.8666346073150635,-2.680792808532715,2.527808666229248,0.06735005229711533,-0.004615016747266054,1.3495070934295654,-0.0020523848943412304,-2.1540005207061768,-0.04858970269560814,-0.7296149730682373,-1.3557016849517822,-1.03042733669281,-0.8479847311973572,-0.07003267109394073,-0.9329867959022522,-2.451733350753784],"tokenWidth":6,"valueProjectionWeights":[0.8635621070861816,-0.3634067177772522,1.4282466173171997,-0.16784507036209106,0.8722880482673645,-0.7474117279052734,-1.572554349899292,0.011807848699390888,0.14296934008598328,0.8244637250900269,-0.1024855449795723,0.3010793924331665,0.21295760571956635,-0.36780381202697754,1.778749942779541,0.27103766798973083,-0.1235288754105568,0.37399497628211975,1.1257693767547607,-0.9169410467147827,3.380439043045044,0.12439541518688202,-0.1989397555589676,-0.15462400019168854,1.5927190780639648,0.41355714201927185,-0.569654643535614,0.8420050144195557,-0.8163355588912964,0.333870530128479,1.0588184595108032,-1.1987265348434448,0.4775378108024597,-0.05230499058961868,1.1195310354232788,-0.7227171063423157],"viewFeatures":true}');var o2={};o2=JSON.parse('{"aoCountFeature":false,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[0.3415367603302002,0.4082188010215759,-0.16684558987617493,-0.09623096138238907,0.40162110328674316,0.6870759725570679],"globalFeatureInverseStandardDeviation":[14.32778263092041,1.884121298789978,1.652080774307251,3.365184783935547,3.1075286865234375,4.699100494384766],"globalFeatureMean":[0.9555400013923645,-0.5114423036575317,0.04568067193031311,0.001569038606248796,0.5547776818275452,0.6745914220809937],"globalWeights":[-0.22830034792423248,-0.051094744354486465,-0.344512015581131,0.007089327555149794,-0.043348051607608795,-0.09276396036148071,-0.05486375093460083,0.18106424808502197,0.1694583147764206,-0.023197153583168983,0.09547806531190872,0.05922706425189972,-0.15566955506801605,0.0845736637711525,0.11941134184598923,-0.01296475250273943,-0.09078185260295868,-0.4673057794570923,-0.07078322023153305,0.03164277970790863,0.02300436422228813,0.007936311885714531,0.031124748289585114,0.6225715279579163,0.1750756949186325,0.10866374522447586,0.08524356782436371,0.00658439751714468,-0.0668456107378006,-0.13015305995941162,0.3342185914516449,0.1907544583082199,0.20439626276493073,-0.018428325653076172,0.18159537017345428,0.22900885343551636],"halfResolution":true,"headBias":[-0.11416810005903244,0.07964055985212326,-0.06806863099336624,0.0038501343224197626,0.040354009717702866,0.06674038618803024],"headWeights":[-0.4640994369983673,0.018926702439785004,-0.13533449172973633,-0.22938643395900726,0.009525771252810955,-0.3001689016819,0.02202548086643219,0.2453767955303192,0.2933403551578522,0.24952922761440277,-0.7516289949417114,-0.01392917800694704,0.9657450914382935,1.0238590240478516,-0.36432692408561707,-0.06545613706111908,-0.16991490125656128,-0.4894498586654663,-0.3495199680328369,-0.6644460558891296,0.053451452404260635,-0.14739912748336792,0.14740459620952606,1.1581701040267944,-0.9495205879211426,0.30856919288635254,-0.8731852769851685,-0.5671781897544861,0.13287201523780823,-0.2512269616127014,1.2776426076889038,-0.07583127170801163,0.8658038973808289,0.6850570440292358,-0.47873616218566895,0.5940101146697998,-0.3332737684249878,0.5447549819946289,-0.559345543384552,-0.4433456063270569,-0.08191245049238205,-0.4857386350631714,0.235487699508667,-0.7909494042396545,0.661185622215271,-0.09463835507631302,0.4860266149044037,0.06314943730831146,-0.9830819964408875,0.06097106263041496,-0.3883771300315857,-1.0524128675460815,-0.0041238171979784966,-0.5205481052398682,-0.12415190041065216,0.1452372521162033,0.023789944127202034,1.2265452146530151,-0.43104827404022217,-0.2516288161277771,0.15755632519721985,0.11786606907844543,0.20667603611946106,-1.383582353591919,-0.1548992246389389,-0.26000967621803284,0.9690282940864563,-0.5563746094703674,0.43293341994285583,0.9071518778800964,0.69586580991745,0.49070027470588684,0.7428987622261047,-0.08652815222740173,0.7734517455101013,0.4622238278388977,-0.40358197689056396,-0.156002014875412,-0.7825685739517212,-0.23884020745754242,-0.5168832540512085,-0.5263991355895996,0.47761040925979614,0.6888848543167114,1.8525972366333008,0.40238267183303833,-0.10582409799098969,-1.480552315711975,1.047361135482788,-0.19110719859600067,-1.2935211658477783,0.14398373663425446,-0.24178177118301392,0.9450215101242065,-1.0469677448272705,-0.36496612429618835,0.15291893482208252,-0.23055820167064667,0.32076141238212585,-0.0033461370039731264,0.08584912866353989,-0.028479479253292084,-0.7471737265586853,-0.05064994469285011,0.3379823863506317,-0.25828948616981506,-0.6537284851074219,-0.694736123085022,0.4832485318183899,0.840389609336853,-0.45775526762008667,0.10633621364831924,-0.06729532778263092,-0.48524561524391174,0.08653950691223145,-0.44572219252586365,-0.10908707976341248,-0.03414439037442207,0.4199244976043701,1.0342738628387451,0.7314791679382324,-0.13269861042499542,0.4169081747531891,0.5329394340515137,0.0542592778801918,0.1498338282108307,-1.1465983390808105,0.09329517930746078,-0.9296138286590576,-1.5018470287322998,0.35964053869247437,-0.13306088745594025,0.21683169901371002,0.001978742890059948,-0.003005517413839698,0.08595708012580872,0.10927268117666245,0.14567796885967255,0.4596860706806183,-0.017128631472587585,0.4522404074668884,0.40431687235832214,-0.2267376035451889,-0.15480786561965942],"headWidth":6,"keyProjectionWeights":[1.0743968486785889,-0.31522753834724426,-0.13789422810077667,-0.6588653326034546,-0.07561295479536057,-0.9335454702377319,-0.01487213745713234,-1.3802809715270996,0.8195410370826721,1.102952241897583,-0.8498378396034241,0.706190288066864,-1.966288447380066,1.1210136413574219,-0.5516120791435242,-1.0897433757781982,1.0223802328109741,-1.3140889406204224,0.20167534053325653,0.9976780414581299,0.4491519331932068,-0.40820834040641785,0.8151915669441223,-0.7031775116920471,-0.23721280694007874,0.008917578496038914,-1.076572060585022,0.03306635841727257,-0.2085762768983841,-0.43795111775398254,0.09096845239400864,0.8193746209144592,0.09645097702741623,-0.5284878015518188,-0.6070249676704407,0.952181339263916],"name":"halfres-r24-w6-10m","outputBias":-0.001141887973062694,"outputWeights":[-0.08033348619937897,-0.11312445253133774,0.05444560572504997,0.05276890844106674,-0.06606808304786682,0.07891061902046204],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[-0.8364990949630737,-3.0233566761016846,-0.3442854583263397,-1.083615779876709,1.6908210515975952,-0.9886903166770935,1.1950870752334595,0.6742460131645203,-0.6858260035514832,1.6143404245376587,3.0980851650238037,4.898868560791016,0.5032519102096558,-2.0328736305236816,0.0007768122013658285,-0.1973840743303299,2.993817090988159,-0.18793244659900665,-0.6154602766036987,-1.5944818258285522,0.3907843828201294,2.5655364990234375,-1.063948631286621,1.5036771297454834,-1.1844741106033325,-1.8838146924972534,0.6615119576454163,0.5850620269775391,-3.0083751678466797,0.9452061057090759,1.6498812437057495,-0.04793442785739899,-0.6147639155387878,-4.572556018829346,5.464226722717285,1.0062377452850342,0.6215742826461792,-0.7856212854385376,0.41761279106140137,0.1742991805076599,-1.1416757106781006,0.5232507586479187,1.8533458709716797,-0.46134254336357117,-0.436107337474823,0.508152186870575,2.248513698577881,1.1985458135604858,0.44868004322052,-0.4089008867740631,0.447164386510849,0.03767639771103859,0.8541422486305237,0.5278031826019287,0.561639130115509,-1.3058439493179321,0.24192160367965698,0.24033910036087036,0.5725159645080566,1.3959643840789795,-1.3122018575668335,0.684934675693512,0.3693007230758667,-0.02337006852030754,-0.002009764313697815,0.2245292216539383,1.8006508350372314,-0.9181729555130005,0.7256668210029602,-0.5521589517593384,-0.770067572593689,0.5162780284881592,-0.0628119558095932,-0.3567149341106415,0.4567009210586548,-0.09375373274087906,-1.1909592151641846,0.2829681932926178,0.3646962642669678,-0.35244184732437134,-0.7048134803771973,0.274361789226532,1.7396624088287354,0.9223706126213074,-0.07499420642852783,-0.06437613070011139,0.07612618058919907,-0.35587361454963684,-0.9122102856636047,0.38134026527404785,0.00507856672629714,-0.47192129492759705,-0.17764882743358612,-0.5668477416038513,1.3999978303909302,0.4975797235965729,-0.2864972651004791,0.28085026144981384,0.1488514244556427,-0.5350532531738281,-0.4610328674316406,0.3033447265625,1.2363266944885254,-0.5562520027160645,-0.666741132736206,-0.12524576485157013,0.530405580997467,0.3076270520687103,-0.25928106904029846,0.20386068522930145,0.11411076039075851,0.356564998626709,-1.474789023399353,-0.0022542462684214115,0.769967794418335,-0.21853111684322357,-0.16907602548599243,1.2655582427978516,2.348046064376831,0.9514631628990173,-0.002333088079467416,0.2552780508995056,0.07524729520082474,0.3060106039047241,-1.007356882095337,0.39073076844215393,-0.3431692123413086,-0.7208309769630432,-0.07652191072702408,0.8514524698257446,1.5842790603637695,0.7932853102684021,-0.49217814207077026,0.11068519949913025,0.4871797263622284,0.05158176273107529,1.0105245113372803,0.7907965779304504,-0.16744866967201233,0.20696884393692017,-1.7004191875457764,0.5724795460700989,-0.28956687450408936,-0.38299575448036194],"summaryQueries":[-0.6831215620040894,0.6311867833137512,-0.8240194320678711,-0.21020881831645966,0.37452322244644165,0.7811359763145447,-0.8128119111061096,-0.037001919001340866,0.6393308043479919,-0.30988550186157227,-0.293872594833374,-0.6090259552001953,-0.42756932973861694,0.12270799279212952,0.09413067996501923,0.13644303381443024,0.6673937439918518,-0.06420466303825378,-0.04550953954458237,0.7849200963973999,0.11615078151226044,-0.8335475325584412,-0.18970483541488647,-0.8479589223861694],"supportedAOSamples":[4,64],"supportedDenoiseSamples":[2,16],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[1.129726529121399,1.0906636714935303,3.25871205329895,13.365403175354004,0.169048473238945],"tapFeatureMean":[0.393989235162735,0.02706373855471611,0.8846182823181152,0.9539855718612671,0.9779379367828369],"tapFeatureVersion":5,"tapInputBias":[-0.05968135967850685,0.40128645300865173,0.3676106631755829,0.43632081151008606,0.2667112648487091,-0.28360697627067566],"tapInputWeights":[0.1367875188589096,-0.11661709100008011,-0.3707384467124939,-0.08733858168125153,1.951775312423706,-2.295248031616211,3.7642486095428467,-0.14622488617897034,0.2124585211277008,-1.09938383102417,0.27411553263664246,-0.9121370315551758,0.2122669517993927,0.15696923434734344,-4.478344917297363,-3.043544054031372,1.72374427318573,-0.17449459433555603,0.22755563259124756,-1.3451639413833618,0.16430269181728363,-0.37391841411590576,-0.014916449785232544,-0.625052809715271,-1.0245423316955566,-0.9597188234329224,1.5213099718093872,0.1632615476846695,-0.42775213718414307,-0.5722843408584595],"tokenWidth":6,"valueProjectionWeights":[-0.5791106224060059,-0.5383517742156982,-0.42644476890563965,0.8547752499580383,0.13658058643341064,-0.6452930569648743,-0.34030798077583313,0.16021066904067993,-1.0805267095565796,0.5308062434196472,0.2891160547733307,-0.295070081949234,-0.30386441946029663,0.5528252124786377,0.3455732464790344,-0.6142981648445129,-0.011208402924239635,-0.3313365876674652,1.2750017642974854,-0.15464529395103455,0.45798465609550476,0.015851326286792755,-1.2394341230392456,1.51675283908844,0.7760326862335205,-1.568787693977356,0.698053240776062,0.8221307992935181,-0.3420703709125519,0.5127549171447754,-0.6207800507545471,0.027017507702112198,0.4534338414669037,-0.22769692540168762,-0.43250134587287903,0.6465526223182678],"viewFeatures":true}');var a2={};a2=JSON.parse('{"aoCountFeature":true,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[-0.3198130428791046,0.4621964693069458,0.11979507654905319,-0.3362836241722107,-0.03246693313121796,0.36117494106292725],"globalFeatureInverseStandardDeviation":[13.75318431854248,1.9015464782714844,1.5972281694412231,3.3482253551483154,3.1128716468811035,4.714102745056152,2.82527494430542],"globalFeatureMean":[0.9555054903030396,-0.5014526844024658,0.02391631156206131,0.002844449831172824,0.5547052025794983,0.6744586825370789,2.4688093662261963],"globalWeights":[-0.011659174226224422,0.03575826436281204,0.0659068375825882,-0.005945529788732529,0.09485199302434921,0.7067717909812927,-0.013656503520905972,0.10924661159515381,-0.0021182671189308167,0.0011400303337723017,-0.0005970761412754655,-0.014494558796286583,-0.05558965355157852,-0.009519142098724842,0.13093283772468567,-0.0008799858624115586,-0.06892896443605423,0.006082552019506693,-0.021069327369332314,-0.008815400302410126,-0.031907256692647934,1.0449752807617188,-0.06077992171049118,0.018840966746211052,-0.0030590512324124575,-0.02545272558927536,-0.06604462116956711,-0.01738095097243786,-0.3082149922847748,-0.12470187246799469,-0.3938072621822357,-0.006867499090731144,-0.0894615650177002,-0.1576204150915146,-0.06304008513689041,-0.02727997489273548,-0.09531105309724808,0.16344937682151794,-0.0011814470635727048,-0.11285676062107086,-0.20248013734817505,0.007925343699753284],"halfResolution":true,"headBias":[-0.005491150077432394,0.09067370742559433,0.38472336530685425,0.3219999670982361,-0.3463800251483917,0.1648607850074768],"headWeights":[0.12697002291679382,1.486151933670044,-0.6321180462837219,1.0358647108078003,0.19681382179260254,1.0987634658813477,-2.400468349456787,2.185788869857788,0.3948235809803009,-0.07627931237220764,1.1911675930023193,2.200221300125122,0.6626771092414856,-0.37286797165870667,-1.6102510690689087,0.040450505912303925,-0.7545972466468811,-2.2289867401123047,1.1527806520462036,-0.26928940415382385,0.6136049032211304,-1.1754579544067383,-0.4376399517059326,-0.5459316372871399,0.0010903991060331464,0.6588382124900818,-0.34718120098114014,-0.37239518761634827,0.024124285206198692,0.6609070301055908,-0.710561990737915,0.21747325360774994,0.6900713443756104,0.4795707166194916,0.3859097361564636,0.06570284813642502,0.3022500276565552,0.011044642888009548,-0.07519306242465973,-0.217575803399086,-0.7890531420707703,-0.7999507188796997,0.5893385410308838,-0.840714693069458,-0.12399818748235703,0.07027088850736618,0.12362434715032578,0.1724563091993332,-0.16638433933258057,0.479497492313385,-0.1266680806875229,0.07807710021734238,0.19778770208358765,0.9826390147209167,0.0045632487162947655,-0.9945358037948608,0.4166831076145172,-0.6617562174797058,0.435362845659256,-0.4251214265823364,0.042026881128549576,1.0004266500473022,-0.42482319474220276,0.10521756112575531,-0.6241959929466248,-0.08027149736881256,-0.029701415449380875,-0.001538985874503851,-0.032443657517433167,0.20462368428707123,0.01400839164853096,-0.07756165415048599,-0.35733434557914734,-0.07182656973600388,-0.03510478883981705,-0.03367917984724045,-0.6418298482894897,-0.16706225275993347,0.009849101305007935,0.7374500632286072,-1.7371770143508911,-0.9573900103569031,-1.595025897026062,-0.32510197162628174,0.21796202659606934,-0.061913639307022095,-0.04327717050909996,0.4143458902835846,1.2904736995697021,0.38356146216392517,-0.568250834941864,0.1093679741024971,0.6875637173652649,-0.020610814914107323,0.5238576531410217,0.7289501428604126,-0.09038779139518738,0.7243658900260925,-0.5790347456932068,-0.05818081647157669,-0.21121671795845032,0.2240002304315567,-0.5271614193916321,-0.6503554582595825,0.13784991204738617,0.083452507853508,0.20016145706176758,0.17993955314159393,0.08826418966054916,0.4003436863422394,-0.104472815990448,-0.17553770542144775,-0.38760995864868164,0.03262068331241608,0.8973648548126221,-0.4956895112991333,0.23113630712032318,0.2059357762336731,0.16896586120128632,-0.4677483141422272,0.21322685480117798,-0.19283628463745117,0.4886004626750946,0.2877121567726135,0.229716956615448,-0.4374759793281555,0.43165263533592224,-0.14368227124214172,-0.8074246048927307,0.03832073509693146,0.8028852343559265,-0.4065983295440674,-0.9018722772598267,0.5889996290206909,1.1141420602798462,-0.8406279683113098,-0.581637442111969,1.268032431602478,0.21262231469154358,-0.0448884479701519,-0.5887182354927063,0.20177946984767914,-0.4357456862926483,-0.7045614123344421],"headWidth":6,"keyProjectionWeights":[0.3196025788784027,0.41115787625312805,0.5520728826522827,1.5160213708877563,-0.1650206744670868,-0.6802523136138916,-0.6249227523803711,-0.8044249415397644,0.8723970651626587,-0.1537444293498993,0.978257954120636,0.5356707572937012,0.38293805718421936,-0.7429642081260681,-0.14657729864120483,-0.8046625256538391,0.5713147521018982,-1.272758960723877,-0.8102282881736755,0.2579136788845062,1.8006619215011597,-3.361179828643799,-0.12005804479122162,-0.5009894967079163,-1.1810256242752075,-0.3583584427833557,-0.0739733874797821,0.15955999493598938,0.40309274196624756,-0.37445375323295593,0.3187107741832733,0.6644556522369385,-0.07355386018753052,-1.1062809228897095,0.08947483450174332,0.08639319241046906],"name":"halfres-lowend-ao4-8-taps2-8-r24-w6-10m","outputBias":-0.008064254187047482,"outputWeights":[0.05921441689133644,-0.11912118643522263,0.12144560366868973,0.07663485407829285,-0.15401549637317657,0.08530080318450928],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[0.9439855813980103,0.2634672522544861,-2.798868179321289,1.28986394405365,0.015298767015337944,-1.0957112312316895,0.22253455221652985,-0.9855132102966309,-0.11677511036396027,-0.7050121426582336,-0.5463969111442566,0.36258527636528015,0.404987096786499,0.8095003366470337,-0.3161497712135315,1.5516482591629028,0.3189839720726013,-0.519627571105957,-0.43169212341308594,-2.062901020050049,2.0220491886138916,-2.6193349361419678,-0.5738628506660461,-0.007839156314730644,0.20730368793010712,0.3266517221927643,1.0123913288116455,1.2757887840270996,0.7285013794898987,-1.5216072797775269,-0.18242749571800232,-0.1601787954568863,-0.3352344334125519,1.1276977062225342,0.22801077365875244,-0.19539566338062286,-0.14803293347358704,-2.357962131500244,-2.9891157150268555,0.5116599202156067,-0.505539059638977,-0.28880056738853455,0.14494404196739197,-0.9457935690879822,-2.6363792419433594,-0.03499924764037132,-0.20277877151966095,-0.40832045674324036,0.7324828505516052,0.5909420251846313,0.05086839199066162,0.7301332354545593,0.4303695857524872,0.016722282394766808,-0.8610791563987732,-1.8339946269989014,1.310667634010315,-1.5207628011703491,-0.009985758922994137,0.4485096335411072,-0.04359700158238411,-0.6340705156326294,2.8351168632507324,-0.012090243399143219,0.48313698172569275,-0.5672005414962769,0.2623421251773834,-1.9412641525268555,-4.415369033813477,1.308350920677185,0.34898725152015686,-1.304937720298767,-0.7426295876502991,0.9071046113967896,1.6402188539505005,-0.8991245031356812,-0.5255399346351624,0.2967768609523773,0.17994362115859985,1.6290701627731323,-1.4749226570129395,-0.3682224154472351,0.053420890122652054,-0.5845384001731873,0.8563029170036316,-1.2358616590499878,-0.5046566724777222,0.7880385518074036,0.25138530135154724,0.05738065391778946,-0.46602511405944824,-0.43377381563186646,0.24630382657051086,-0.9830443859100342,0.1665915995836258,0.6318179965019226,-0.5698667168617249,-1.0392647981643677,1.8079851865768433,0.24400252103805542,0.3969854414463043,0.0694936141371727,-0.2979617416858673,-0.1347111314535141,0.014600541442632675,0.20383712649345398,0.4279293417930603,-0.056503064930438995,-0.12996114790439606,-1.782130241394043,-0.10443630814552307,1.2110345363616943,-0.0820847675204277,-0.36476296186447144,0.39254459738731384,0.09328363090753555,-2.6527786254882812,0.05625227466225624,0.027634616941213608,-1.1020320653915405,0.29280638694763184,0.6204910278320312,-1.8372011184692383,0.5345343947410583,0.11145419627428055,0.40972527861595154,0.26381367444992065,0.40174195170402527,0.5196073651313782,-1.3149847984313965,0.133244127035141,-0.14544466137886047,0.18221737444400787,-0.2907179594039917,2.59808611869812,1.2028559446334839,0.16173136234283447,-0.04112636297941208,-0.577499508857727,-0.349185585975647,0.9895521998405457,0.07286140322685242,0.13262540102005005,0.728203296661377],"summaryQueries":[-0.6004841923713684,0.4441118538379669,-0.5248870849609375,-0.4831331670284271,0.3529265820980072,0.4784294664859772,-0.26624274253845215,0.47364991903305054,0.20335544645786285,-0.34292635321617126,0.2609531283378601,-0.9677605628967285,-0.5737055540084839,0.28534114360809326,0.161922886967659,0.3595702052116394,0.8298744559288025,-0.25901392102241516,-0.26474785804748535,0.6882280111312866,0.2539561688899994,-0.7672181725502014,-0.335147887468338,-0.7452542185783386],"supportedAOSamples":[4,8],"supportedDenoiseSamples":[2,8],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[1.1515717506408691,1.0871944427490234,3.143930435180664,12.819302558898926,0.16889989376068115],"tapFeatureMean":[0.4169483482837677,0.027962181717157364,0.8749999403953552,0.9536586403846741,1.0255751609802246],"tapFeatureVersion":5,"tapInputBias":[0.19159507751464844,0.6269030570983887,0.6338620781898499,0.5564900636672974,0.35316258668899536,-0.2602163851261139],"tapInputWeights":[0.896274209022522,-6.723811626434326,-0.5586385726928711,0.18324045836925507,1.0927767753601074,0.07140769809484482,5.00568151473999,-0.27998945116996765,-0.13933396339416504,1.2269103527069092,0.6970008611679077,-5.501674175262451,0.18685966730117798,0.044365085661411285,-1.9498289823532104,0.12290377169847488,-0.9575690627098083,0.41391539573669434,0.32891175150871277,-1.7544350624084473,-3.2326886653900146,5.646435737609863,-0.16970933973789215,-0.040028393268585205,-1.3030297756195068,-5.924145221710205,-0.22688867151737213,-0.05720207467675209,0.27684393525123596,-2.4887847900390625],"tokenWidth":6,"valueProjectionWeights":[-0.17890113592147827,0.035887137055397034,-0.6631529331207275,0.7090420126914978,0.5978066325187683,-0.21369442343711853,-0.248879536986351,-0.4442882537841797,-0.3240104913711548,-0.08670275658369064,0.12696222960948944,0.08949488401412964,-0.6833963990211487,0.1935519278049469,1.2395929098129272,-0.8060399889945984,-0.37402594089508057,-0.0259151142090559,-0.17773492634296417,0.5507774949073792,-0.18875859677791595,0.38419610261917114,-0.5286281704902649,0.39932018518447876,0.47954198718070984,-0.21882106363773346,-0.3402658998966217,0.9642471075057983,-0.10009662806987762,-0.1036665216088295,-0.06740610301494598,0.10254493355751038,-0.5368606448173523,0.5164257884025574,-0.0014515522634610534,-0.30093300342559814],"viewFeatures":true}');const wr=[Mt(t2),Mt(e2),Mt(a2),Mt(o2)],on=5,W0=6,Gu=e=>{const t=e.tokenWidth,o=e.queryCount*t,a=W0+(e.aoCountFeature?1:0);return[["tapInputWeights",t*on],["tapInputBias",t],["tapFeatureMean",on],["tapFeatureInverseStandardDeviation",on],["globalWeights",t*a],["globalBias",t],["globalFeatureMean",a],["globalFeatureInverseStandardDeviation",a],["summaryQueries",o],["queryProjectionWeights",o*t],["keyProjectionWeights",t*t],["valueProjectionWeights",t*t],["headWeights",e.headWidth*o],["headBias",e.headWidth],["outputWeights",e.headWidth]]},fl=e=>e?.length===2&&e.every(Number.isInteger)&&e[0]>=1&&e[0]<=e[1];for(const e of wr)if(e.architecture!=="attention-v3-pilot"||e.formatVersion!==5||e.halfResolution!==void 0&&typeof e.halfResolution!="boolean"||!fl(e.supportedAOSamples)||!fl(e.supportedDenoiseSamples)||e.supportedDenoiseSamples[1]>16||!e.dynamicQueries||!e.queryFromFirstPassAO||!e.viewFeatures||e.tapCountFeature||e.tapFeatureVersion!==5||e.tapEncoder!=="linear-relu"||e.attention!=="softmax"||![e.tokenWidth,e.queryCount,e.headWidth].every(t=>Number.isInteger(t)&&t>0)||!Number.isFinite(e.outputBias)||Gu(e).some(([t,o])=>e[t]?.length!==o||e[t].some(a=>!Number.isFinite(a))))throw new Error(`The bundled N8AO neural denoise model ${e.name} has an unsupported layout.`);const dl=([e,t],o)=>o>=e&&o<=t,s2=(e,t,o=!1)=>wr.find(a=>!!a.halfResolution==!!o&&dl(a.supportedAOSamples,e)&&dl(a.supportedDenoiseSamples,t))??null,r2=e=>{if(!Number.isFinite(e))throw new Error("The bundled N8AO neural model contains a non-finite value.");if(e===0)return"0.0";const t=Math.fround(e).toPrecision(9).replace(/\.?0+(e|$)/,"$1");return/[.eE]/.test(t)?t:`${t}.0`},oi=(e,t)=>e===0?null:`${r2(e)} * ${t}`,ai=e=>e===0?null:r2(e),si=e=>e.filter(Boolean).join(" + ")||"0.0",lo=e=>Array.from({length:e},(t,o)=>o),hl=(e,t,o,a,s,r,n=[])=>{const i=r+n.length;return lo(s).map(l=>{let c=t[l];const f=lo(i).map(h=>{const d=e[l*i+h]*a[h];return c-=d*o[h],d});return n.forEach((h,d)=>{c+=f[r+d]*h}),{offset:c,coefficients:f.slice(0,r)}})},ul=(e,t,o)=>`
    void ${e}(float raw[${o}], out float token[NEURAL_TOKEN_WIDTH]) {
${t.map(({offset:a,coefficients:s},r)=>`        token[${r}] = max(${si([ai(a),...s.map((n,i)=>oi(n,`raw[${i}]`))])}, 0.0);`).join(`
`)}
    }
`,pl=e=>`float[${e}](${new Array(e).fill("0.0").join(", ")})`,Wu=(e,t)=>{const o=e.tokenWidth,a=e.queryCount,s=e.headWidth,r=a*o,n=ul("neuralEncodeTap",hl(e.tapInputWeights,e.tapInputBias,e.tapFeatureMean,e.tapFeatureInverseStandardDeviation,o,on),on),i=ul("neuralEncodeCenter",hl(e.globalWeights,e.globalBias,e.globalFeatureMean,e.globalFeatureInverseStandardDeviation,o,W0,e.aoCountFeature?[Math.log2(t)]:[]),W0),l=1/Math.sqrt(o),c=(m,b)=>e.keyProjectionWeights[m*o+b],f=(m,b)=>e.valueProjectionWeights[m*o+b],h=(m,b)=>{const y=Math.floor(m/o),w=m%o;return l*lo(o).reduce((C,M)=>C+c(M,w)*e.queryProjectionWeights[(y*o+M)*o+b],0)},d=m=>{const b=Math.floor(m/o),y=m%o;return l*lo(o).reduce((w,C)=>w+c(C,y)*e.summaryQueries[b*o+C],0)},u=(m,b)=>{const y=Math.floor(b/o),w=b%o;return lo(o).reduce((C,M)=>C+e.headWeights[m*r+y*o+M]*f(M,w),0)},p=`
    void neuralMakeQueries(float token[NEURAL_TOKEN_WIDTH], out float queries[NEURAL_QUERY_WIDTH]) {
${lo(r).map(m=>`        queries[${m}] = ${si([ai(d(m)),...lo(o).map(b=>oi(h(m,b),`token[${b}]`))])};`).join(`
`)}
    }
`,g=`
    void neuralAttend(
        float token[NEURAL_TOKEN_WIDTH],
        float queries[NEURAL_QUERY_WIDTH],
        inout float summary[NEURAL_QUERY_WIDTH],
        inout float denominator[NEURAL_QUERY_COUNT]
    ) {
        float weight;
${lo(a).map(m=>[`        weight = exp(min(${lo(o).map(b=>`queries[${m*o+b}] * token[${b}]`).join(" + ")}, 60.0));`,`        denominator[${m}] += weight;`,...lo(o).map(b=>`        summary[${m*o+b}] += weight * token[${b}];`)].join(`
`)).join(`
`)}
    }
`,v=`
    float neuralHead(float summary[NEURAL_QUERY_WIDTH], float denominator[NEURAL_QUERY_COUNT]) {
${lo(a).map(m=>`        float inverseDenominator${m} = 1.0 / max(denominator[${m}], 1e-12);`).join(`
`)}
${lo(s).map(m=>`        float head${m} = max(${si([ai(e.headBias[m]),...lo(r).map(b=>oi(u(m,b),`summary[${b}] * inverseDenominator${Math.floor(b/o)}`))])}, 0.0);`).join(`
`)}
        return ${si([ai(e.outputBias),...lo(s).map(m=>oi(e.outputWeights[m],`head${m}`))])};
    }
`;return[`
    #define NEURAL_TOKEN_WIDTH ${o}
    #define NEURAL_QUERY_COUNT ${a}
    #define NEURAL_QUERY_WIDTH ${r}
    #define NEURAL_ZERO_SUMMARY ${pl(r)}
    #define NEURAL_ZERO_DENOMINATOR ${pl(a)}
`,n,i,p,g,v].join(`
`)},_i=new Map,Qu=(e,t,o=!1)=>{const a=s2(e,t,o);if(!a)return null;const s=`${a.name}:${a.aoCountFeature?e:""}`;return _i.has(s)||_i.set(s,Wu(a,e)),_i.get(s)},Vu=[Math.min(...wr.map(e=>e.supportedAOSamples[0])),Math.max(...wr.map(e=>e.supportedAOSamples[1]))],ju=[Math.min(...wr.map(e=>e.supportedDenoiseSamples[0])),Math.max(...wr.map(e=>e.supportedDenoiseSamples[1]))],vi={aoSamples:{range:Vu,fallback:16},denoiseSamples:{range:ju,fallback:8},denoiseRadius:{range:[12,12],fallback:12},denoiseIterations:{range:[2,2],fallback:2}},n2=(e,t)=>{const[o,a]=vi[e].range;return t>=o&&t<=a},qu=(e,t)=>{if(!(e in vi)||n2(e,t))return null;const[o,a]=vi[e].range,s=o===a?`stays ${o}`:`is ${o}-${a}`;return`[N8AO] ${e} ${s} while neuralDenoise is on, so ${t} was ignored. Turn neuralDenoise off to change it.`},Yu=e=>{const t={};for(const[o,{fallback:a}]of Object.entries(vi))n2(o,e[o])||(t[o]={from:e[o],to:a},e[o]=a);return t},Ku=(e,t)=>{for(const[o,{from:a,to:s}]of Object.entries(t))e[o]===s&&(e[o]=a)};let gl=!1;const Xu=e=>{!e&&!gl&&(console.warn("[N8AO] depthAwareUpsampling is always on; setting it to false does nothing."),gl=!0)},Zu=e=>{const t=e.configuration,o=e.shouldUseNeuralDenoise(),a=t.denoiseIterations;return Object.freeze({aoSamples:t.aoSamples,resolution:t.halfRes?"half":"full",denoiser:a<=0?"none":o?"neural":"bilateral",neuralModel:o?s2(t.aoSamples,t.denoiseSamples,t.halfRes).name:null,denoiseSamples:t.denoiseSamples,denoiseIterations:a,denoiseRadius:t.denoiseRadius*(t.halfRes&&o?2:1),upsampling:t.halfRes?o?"learned":"depth-aware":"none",depthMips:e.depthMipsSupported})};var Ft={};Ft=JSON.parse('{"architecture":"upsample-attention","featureInverseStandardDeviation":[2.15287184715271,2.1782360076904297,1.764146089553833,2.1500561237335205,1.5223102569580078,1.5223102569580078],"featureMean":[0.2157563716173172,-0.009060523472726345,0.4620492160320282,0.2185668796300888,-0.00004641203850042075,-0.00017390046559739858],"features":["neighbour AO","signed log1p height / half-res pixel","log1p in-plane distance / half-res pixel","normal agreement (neighbour z rebuilt from x, y)","screen offset x (half-res pixels)","screen offset y (half-res pixels, image-down)"],"formatVersion":1,"headBias":[-0.49836212396621704,-0.43638864159584045,-0.3448403477668762,0.0033751260489225388],"headWeights":[-0.23859690129756927,-0.2528063654899597,0.22717684507369995,0.08138161152601242,-0.062013860791921616,-0.01890455186367035,0.2710539996623993,-0.27808088064193726,0.3076658844947815,-1.5691200494766235,0.026774078607559204,0.38608577847480774,-0.5885924100875854,-0.40551555156707764,-0.17834876477718353,-0.5946246981620789],"headWidth":4,"logitBias":0.08565108478069305,"logitWeights":[-3.3090972900390625,-1.2691282033920288,-1.1384304761886597,-1.8641293048858643],"name":"upsample-attn-4-4-rebuilt-z-9.6m","outputBias":0.0016174089396372437,"outputWeights":[0.04738158732652664,-0.06951392441987991,-0.3849789500236511,-0.11321425437927246],"tokenBias":[2.5444843769073486,1.410379409790039,0.4129602015018463,-0.38071635365486145],"tokenWeights":[0.3278087079524994,0.14286136627197266,0.2755000591278076,-1.5989429950714111,-0.02162809856235981,0.01151680201292038,-0.4501010775566101,-0.6712762117385864,0.30405083298683167,-0.4180987775325775,0.05493999272584915,-0.054325446486473083,0.28790152072906494,0.27217385172843933,-0.9258096814155579,-0.31214186549186707,0.06527978926897049,0.08434554189443588,0.8333116769790649,-0.9605820178985596,-0.5541027188301086,-0.638063371181488,-0.0674639567732811,0.020165318623185158],"tokenWidth":4,"trainedOn":"600 scenes at half resolution, 4-64 AO samples, 2-16 denoise samples, shipped neural denoisers"}');const Ds=6,Po=Mt(Ft).tokenWidth,fr=Mt(Ft).headWidth,Ju=[["featureMean",Ds],["featureInverseStandardDeviation",Ds],["tokenWeights",Po*Ds],["tokenBias",Po],["logitWeights",Po],["headWeights",fr*Po],["headBias",fr],["outputWeights",fr]];if(Mt(Ft).architecture!=="upsample-attention"||Mt(Ft).formatVersion!==1||![Po,fr].every(e=>Number.isInteger(e)&&e>0)||!Number.isFinite(Mt(Ft).logitBias)||!Number.isFinite(Mt(Ft).outputBias)||Ju.some(([e,t])=>Mt(Ft)[e]?.length!==t||Mt(Ft)[e].some(o=>!Number.isFinite(o))))throw new Error("The bundled N8AO neural upsample model has an unsupported layout.");const $r=e=>{if(e===0)return"0.0";const t=Math.fround(e).toPrecision(9).replace(/\.?0+(e|$)/,"$1");return/[.eE]/.test(t)?t:`${t}.0`},zn=(e,t)=>e===0?null:`${$r(e)} * ${t}`,Ln=e=>e.filter(Boolean).join(" + ")||"0.0",As=e=>Array.from({length:e},(t,o)=>o),_u=As(Po).map(e=>{let t=Mt(Ft).tokenBias[e];const o=As(Ds).map(a=>{const s=Mt(Ft).tokenWeights[e*Ds+a]*Mt(Ft).featureInverseStandardDeviation[a];return t-=s*Mt(Ft).featureMean[a],s});return{offset:t,coefficients:o}}),$u=e=>`float[${e}](${new Array(e).fill("0.0").join(", ")})`,e3=`
    float neuralUpsample(vec3 worldPos, vec3 normal) {
        ivec2 halfSize = textureSize(tDiffuse, 0);
        vec2 pixelCenter = vUv * resolution * 0.5;
        ivec2 base = min(ivec2(pixelCenter), halfSize - 1);
        // View-space width of one half-res pixel at this depth.
        float footprint = max(2.0 * abs(worldPos.z) * projectionMatrixInv[1][1] / float(halfSize.y), 1e-6);
        float total = 0.0;
        float blendedAO = 0.0;
        float summary[${Po}] = ${$u(Po)};
        for (int y = -1; y <= 1; y++) {
            for (int x = -1; x <= 1; x++) {
                ivec2 p = clamp(base + ivec2(x, y), ivec2(0), halfSize - 1);
                vec4 sampleInfo = texelFetch(tDiffuse, p, 0);
                vec3 delta = getWorldPos(texelFetch(downsampledDepth, p, 0).x, (vec2(p) + 0.5) / vec2(halfSize))
                    - worldPos;
                float height = dot(delta, normal) / footprint;
                float inPlane = sqrt(max(dot(delta, delta) / (footprint * footprint) - height * height, 0.0));
                vec2 screen = vec2(p) + 0.5 - pixelCenter;
                vec2 normalXY = sampleInfo.gb * 2.0 - 1.0;
                vec3 sampleNormal = vec3(normalXY, sqrt(max(1.0 - dot(normalXY, normalXY), 0.0)));
                float f[${Ds}] = float[${Ds}](
                    sampleInfo.r,
                    sign(height) * log(1.0 + abs(height)),
                    log(1.0 + inPlane),
                    dot(normal, sampleNormal),
                    screen.x,
                    -screen.y
                );
${_u.map(({offset:e,coefficients:t},o)=>`                float token${o} = max(${Ln([$r(e),...t.map((a,s)=>zn(a,`f[${s}]`))])}, 0.0);`).join(`
`)}
                // Logits stay small, so the softmax needs no running maximum; the clamp only
                // guards against overflow.
                float weight = exp(clamp(${Ln([$r(Mt(Ft).logitBias),...As(Po).map(e=>zn(Mt(Ft).logitWeights[e],`token${e}`))])}, -60.0, 60.0));
                total += weight;
                blendedAO += weight * sampleInfo.r;
${As(Po).map(e=>`                summary[${e}] += weight * token${e};`).join(`
`)}
            }
        }
        float inverseTotal = 1.0 / total;
${As(fr).map(e=>`        float head${e} = max(${Ln([$r(Mt(Ft).headBias[e]),...As(Po).map(t=>zn(Mt(Ft).headWeights[e*Po+t],`summary[${t}] * inverseTotal`))])}, 0.0);`).join(`
`)}
        return clamp(blendedAO * inverseTotal + ${Ln([$r(Mt(Ft).outputBias),...As(fr).map(e=>zn(Mt(Ft).outputWeights[e],`head${e}`))])}, 0.0, 1.0);
    }
`,t3={uniforms:{sceneDepth:{value:null},resolution:{value:new Re},near:{value:.1},far:{value:1e3},viewMatrixInv:{value:new je},projectionMatrixInv:{value:new je},projMat:{value:new je},logDepth:{value:!1},ortho:{value:!1}},depthWrite:!1,depthTest:!1,vertexShader:`
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = vec4(position, 1);
    }`,fragmentShader:`
    uniform highp sampler2D sceneDepth;
    uniform vec2 resolution;
    uniform float near;
    uniform float far;
    uniform bool logDepth;
    uniform bool ortho;
    uniform mat4 viewMatrixInv;
    uniform mat4 projectionMatrixInv;
    uniform mat4 projMat;
    varying vec2 vUv;
    layout(location = 1) out vec4 gNormal;
    vec3 getWorldPosLog(vec3 posS) {
        vec2 uv = posS.xy;
        float z = posS.z;
        float nearZ =near;
        float farZ = far;
        float depth = pow(2.0, z * log2(farZ + 1.0)) - 1.0;
        float a = farZ / (farZ - nearZ);
        float b = farZ * nearZ / (nearZ - farZ);
        float linDepth = a + b / depth;
        vec4 clipVec = vec4(uv, linDepth, 1.0) * 2.0 - 1.0;
        vec4 wpos = projectionMatrixInv * clipVec;
        return wpos.xyz / wpos.w;
      }
      vec3 getWorldPos(float depth, vec2 coord) {
        if (logDepth && !ortho) {
          return getWorldPosLog(vec3(coord, depth));
        }
        if (ortho) {
          #ifdef REVERSEDEPTH
          float z = depth;
          #else
          float z = depth * 2. - 1.;
          #endif
          vec4 clipSpacePosition = vec4(coord * 2. - 1., z, 1.);
          vec4 viewSpacePosition = projectionMatrixInv * clipSpacePosition;
          viewSpacePosition.xyz /= viewSpacePosition.w;
          return viewSpacePosition.xyz;
        }
        vec2 ndc = coord * 2. - 1.;
        #ifdef REVERSEDEPTH
        float ndcZ = depth;
        #else
        float ndcZ = depth * 2. - 1.;
        #endif
        mat4 Q = projectionMatrixInv;
        vec3 view = vec3(Q[0][0] * ndc.x + Q[3][0], Q[1][1] * ndc.y + Q[3][1], Q[3][2]);
        float invW = 1. / (Q[2][3] * ndcZ + Q[3][3]);
        return view * invW;
    }
  
    vec3 computeNormal(vec3 worldPos, vec2 vUv) {
      ivec2 p = ivec2(vUv * resolution);
      float c0 = texelFetch(sceneDepth, p, 0).x;
      float l2 = texelFetch(sceneDepth, p - ivec2(2, 0), 0).x;
      float l1 = texelFetch(sceneDepth, p - ivec2(1, 0), 0).x;
      float r1 = texelFetch(sceneDepth, p + ivec2(1, 0), 0).x;
      float r2 = texelFetch(sceneDepth, p + ivec2(2, 0), 0).x;
      float b2 = texelFetch(sceneDepth, p - ivec2(0, 2), 0).x;
      float b1 = texelFetch(sceneDepth, p - ivec2(0, 1), 0).x;
      float t1 = texelFetch(sceneDepth, p + ivec2(0, 1), 0).x;
      float t2 = texelFetch(sceneDepth, p + ivec2(0, 2), 0).x;
  
      float dl = abs((2.0 * l1 - l2) - c0);
      float dr = abs((2.0 * r1 - r2) - c0);
      float db = abs((2.0 * b1 - b2) - c0);
      float dt = abs((2.0 * t1 - t2) - c0);
  
      vec3 ce = getWorldPos(c0, vUv).xyz;
  
      vec3 dpdx = (dl < dr) ? ce - getWorldPos(l1, (vUv - vec2(1.0 / resolution.x, 0.0))).xyz
                            : -ce + getWorldPos(r1, (vUv + vec2(1.0 / resolution.x, 0.0))).xyz;
      vec3 dpdy = (db < dt) ? ce - getWorldPos(b1, (vUv - vec2(0.0, 1.0 / resolution.y))).xyz
                            : -ce + getWorldPos(t1, (vUv + vec2(0.0, 1.0 / resolution.y))).xyz;
  
      return normalize(cross(dpdx, dpdy));
  }
    bool isBackgroundDepth(float depth) {
      #ifdef REVERSEDEPTH
        return depth == 0.0;
      #else
        return depth == 1.0;
      #endif
    }
    // Later passes rebuild each half-res pixel's position at the pixel's center, but the chosen
    // depth belongs to one of its four full-res samples. On sloped surfaces that puts the position
    // in front of or behind the surface, so the depth is moved along the sample's tangent plane to
    // the center.
    float depthAtCenter(float depth, vec3 position, vec3 normal) {
        if (isBackgroundDepth(depth)) {
            return depth;
        }
        // The center's view ray, through the point at the same depth.
        vec3 center = getWorldPos(depth, vUv);
        vec3 origin = ortho ? center : vec3(0.0);
        vec3 direction = ortho ? vec3(0.0, 0.0, -1.0) : center;
        float facing = dot(direction, normal);
        if (abs(facing) < 1e-6 * length(direction)) {
            return depth;
        }
        vec3 onPlane = origin + direction * (dot(position - origin, normal) / facing);
        // Near grazing angles the plane runs almost along the ray; keep the sample there.
        if (distance(onPlane, center) > 4.0 * distance(position, center)) {
            return depth;
        }
        float centerDepth;
        if (logDepth && !ortho) {
            centerDepth = log2(1.0 - onPlane.z) / log2(far + 1.0);
        } else {
            vec4 clip = projMat * vec4(onPlane, 1.0);
            #ifdef REVERSEDEPTH
            centerDepth = clip.z / clip.w;
            #else
            centerDepth = clip.z / clip.w * 0.5 + 0.5;
            #endif
        }
        // Never move a surface onto or past the near and far planes.
        return centerDepth > 0.0 && centerDepth < 1.0 ? centerDepth : depth;
    }
    void main() {
        vec2 uv = vUv - vec2(0.5) / resolution;
        vec2 pixelSize = vec2(1.0) / resolution;
        highp vec2[4] uvSamples;
        uvSamples[0] = uv;
        uvSamples[1] = uv + vec2(pixelSize.x, 0.0);
        uvSamples[2] = uv + vec2(0.0, pixelSize.y);
        uvSamples[3] = uv + pixelSize;
        float depth00 = texture2D(sceneDepth, uvSamples[0]).r;
        float depth10 = texture2D(sceneDepth, uvSamples[1]).r;
        float depth01 = texture2D(sceneDepth, uvSamples[2]).r;
        float depth11 = texture2D(sceneDepth, uvSamples[3]).r;
        float minDepth = min(min(depth00, depth10), min(depth01, depth11));
        float maxDepth = max(max(depth00, depth10), max(depth01, depth11));
        float targetDepth = minDepth;
        // Checkerboard pattern to avoid artifacts
        if (mod(gl_FragCoord.x + gl_FragCoord.y, 2.0) > 0.5) { 
            targetDepth = maxDepth;
        }
        int chosenIndex = 0;
        float[4] samples;
        samples[0] = depth00;
        samples[1] = depth10;
        samples[2] = depth01;
        samples[3] = depth11;
        for(int i = 0; i < 4; ++i) {
            if (samples[i] == targetDepth) {
                chosenIndex = i;
                break;
            }
        }
        vec3 chosenPos = getWorldPos(samples[chosenIndex], uvSamples[chosenIndex]);
        vec3 chosenNormal = computeNormal(chosenPos, uvSamples[chosenIndex]);
        gl_FragColor = vec4(depthAtCenter(samples[chosenIndex], chosenPos, chosenNormal), 0.0, 0.0, 1.0);
        gNormal = vec4(chosenNormal, 0.0);
    }`},o3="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",a3=Uint8Array.from(atob(o3),e=>e.charCodeAt(0));var s3=a3;const r3=parseInt(yn.replace(/\D+/g,"")),n3=r3>=162?class extends At{constructor(e=1,t=1,o=1,a={}){super(e,t,{...a,count:o}),this.isWebGLMultipleRenderTargets=!0}}:class extends At{constructor(e=1,t=1,o=1,a={}){super(e,t,a),this.isWebGLMultipleRenderTargets=!0;const s=this.texture;this.texture=[];for(let r=0;r<o;r++)this.texture[r]=s.clone(),this.texture[r].isRenderTargetTexture=!0}setSize(e,t,o=1){if(this.width!==e||this.height!==t||this.depth!==o){this.width=e,this.height=t,this.depth=o;for(let a=0,s=this.texture.length;a<s;a++)this.texture[a].image.width=e,this.texture[a].image.height=t,this.texture[a].image.depth=o;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}copy(e){this.dispose(),this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.texture.length=0;for(let t=0,o=e.texture.length;t<o;t++)this.texture[t]=e.texture[t].clone(),this.texture[t].isRenderTargetTexture=!0;return this}};function i2(e,t,o){if(t.getQueryParameter(e,t.QUERY_RESULT_AVAILABLE)){const r=t.getQueryParameter(e,t.QUERY_RESULT)/1e6;o.lastTime=o.lastTime===0?r:o.timeRollingAverage*o.lastTime+(1-o.timeRollingAverage)*r}else setTimeout(()=>{i2(e,t,o)},1)}class i3 extends Go{constructor(t,o,a=512,s=512){super(),this.width=Math.floor(a),this.height=Math.floor(s),this.clear=!0,this._neuralReplaced={},this.camera=o,this.scene=t,this.autosetGamma=!0,this.configuration=new Proxy({aoSamples:16,aoRadius:5,aoTones:0,denoiseSamples:8,denoiseRadius:12,distanceFalloff:1,intensity:5,denoiseIterations:2,renderMode:0,biasOffset:0,biasMultiplier:0,color:new Nt(0,0,0),gammaCorrection:!0,depthBufferType:Qt.Default,screenSpaceRadius:!1,halfRes:!1,depthAwareUpsampling:!0,colorMultiply:!0,transparencyAware:!1,accumulate:!1,neuralDenoise:!1},{set:(r,n,i)=>{if(n==="depthAwareUpsampling")return Xu(i),!0;const l=r.neuralDenoise?qu(n,i):null;if(l)return console.error(l),!0;const c=r[n];if(r[n]=i,i.equals?i.equals(c)||this.firstFrame():c!==i&&this.firstFrame(),n==="aoSamples"&&c!==i&&(this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),r.neuralDenoise&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)),n==="denoiseSamples"&&c!==i&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),n==="neuralDenoise"&&c!==i){const f=r.aoSamples;i?this._neuralReplaced=Yu(r):(Ku(r,this._neuralReplaced),this._neuralReplaced={}),r.aoSamples!==f&&this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)}return n==="halfRes"&&c!==i&&(this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),r.neuralDenoise&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureHalfResTargets(),this.configureEffectCompositer(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.setSize(this.width,this.height)),n==="gammaCorrection"&&(this.autosetGamma=!1),n==="transparencyAware"&&c!==i&&(this.autoDetectTransparency=!1,this.configureTransparencyTarget()),!0}}),this.depthMipsSupported=!0,this.depthMipAtlas=new Nu,this.samples=[],this.samplesDenoise=[],this.autoDetectTransparency=!0,this.frames=0,this.lastViewMatrix=new je,this.lastProjectionMatrix=new je,this.configureEffectCompositer(this.configuration.depthBufferType),this.configureSampleDependentPasses(),this.configureHalfResTargets(),this.detectTransparency(),this.configureTransparencyTarget(),this.copyQuad=new Za(new yt({uniforms:{tDiffuse:{value:null}},depthWrite:!1,vertexShader:`
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = vec4(position, 1);
            }
            `,fragmentShader:`
            uniform sampler2D tDiffuse;
            varying vec2 vUv;
            void main() {
                gl_FragColor = texture2D(tDiffuse, vUv);
            }
            `})),this.writeTargetInternal=new At(this.width,this.height,{minFilter:$e,magFilter:$e,depthBuffer:!1,format:va}),this.readTargetInternal=new At(this.width,this.height,{minFilter:$e,magFilter:$e,depthBuffer:!1,format:va}),this.outputTargetInternal=new At(this.width,this.height,{minFilter:$e,magFilter:$e,depthBuffer:!1}),this.accumulationRenderTarget=new At(this.width,this.height,{minFilter:$e,magFilter:$e,depthBuffer:!1,format:va,type:ba,stencilBuffer:!1,depthBuffer:!1,alpha:!0}),this.accumulationQuad=new Za(new yt({uniforms:{frame:{value:0},tDiffuse:{value:null}},transparent:!0,opacity:1,vertexShader:`
             varying vec2 vUv;
             void main() {
                 vUv = uv;
                 gl_Position = vec4(position, 1);
             }`,fragmentShader:`
             uniform sampler2D tDiffuse;
             uniform float frame;
                varying vec2 vUv;
                void main() {
                    vec4 color = texture2D(tDiffuse, vUv);
                    gl_FragColor = vec4(color.rgb, 1.0 / (frame + 1.0));
                }
                `})),this.bluenoise=new rs(s3,128,128),this.bluenoise.colorSpace=An,this.bluenoise.wrapS=gr,this.bluenoise.wrapT=gr,this.bluenoise.minFilter=Gt,this.bluenoise.magFilter=Gt,this.bluenoise.needsUpdate=!0,this.lastTime=0,this.timeRollingAverage=.99,this.needsDepthTexture=!0,this.needsSwap=!0,this._r=new Re,this._c=new Nt}configureDepthDownsample(){const t={...t3};this.configuration.depthBufferType===Qt.Reverse&&(t.fragmentShader=`#define REVERSEDEPTH
`+t.fragmentShader),this.depthDownsampleQuad?.dispose(),this.depthDownsampleQuad=new Za(new yt(t))}configureHalfResTargets(){this.firstFrame(),this.configuration.halfRes?(this.depthDownsampleTarget=new n3(Math.floor(this.width/2),Math.floor(this.height/2),2),this.depthDownsampleTarget.textures[0].format=br,this.depthDownsampleTarget.textures[0].type=as,this.depthDownsampleTarget.textures[0].minFilter=Gt,this.depthDownsampleTarget.textures[0].magFilter=Gt,this.depthDownsampleTarget.textures[0].depthBuffer=!1,this.depthDownsampleTarget.textures[1].format=va,this.depthDownsampleTarget.textures[1].type=ba,this.depthDownsampleTarget.textures[1].minFilter=Gt,this.depthDownsampleTarget.textures[1].magFilter=Gt,this.depthDownsampleTarget.textures[1].depthBuffer=!1,this.configureDepthDownsample()):(this.depthDownsampleTarget&&(this.depthDownsampleTarget.dispose(),this.depthDownsampleTarget=null),this.depthDownsampleQuad&&(this.depthDownsampleQuad.dispose(),this.depthDownsampleQuad=null))}detectTransparency(){if(this.autoDetectTransparency){let t=!1;this.scene.traverse(o=>{o.material&&o.material.transparent&&(t=!0)}),t&&(this.configuration.transparencyAware=!0)}}configureTransparencyTarget(){this.configuration.transparencyAware?(this.transparencyRenderTargetDWFalse=new At(this.width,this.height,{minFilter:$e,magFilter:Gt,type:ba,format:va}),this.transparencyRenderTargetDWTrue=new At(this.width,this.height,{minFilter:$e,magFilter:Gt,type:ba,format:va}),this.transparencyRenderTargetDWTrue.depthTexture=new _n(this.width,this.height,_f),this.depthCopyPass=new Za(new yt({uniforms:{depthTexture:{value:this.depthTexture},reverseDepthBuffer:{value:this.configuration.depthBufferType===Qt.Reverse}},vertexShader:`
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = vec4(position, 1);
            }`,fragmentShader:`
            uniform sampler2D depthTexture;
            uniform bool reverseDepthBuffer;
            varying vec2 vUv;
            void main() {
                if (reverseDepthBuffer) {
               float d = 1.0 - texture2D(depthTexture, vUv).r;
           
               d += 0.00001;
               gl_FragDepth = 1.0 - d;
            } else {
                float d = texture2D(depthTexture, vUv).r;
                d += 0.00001;
                gl_FragDepth = d;
            }
               gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
            }
            `}))):(this.transparencyRenderTargetDWFalse&&(this.transparencyRenderTargetDWFalse.dispose(),this.transparencyRenderTargetDWFalse=null),this.transparencyRenderTargetDWTrue&&(this.transparencyRenderTargetDWTrue.dispose(),this.transparencyRenderTargetDWTrue=null),this.depthCopyPass&&(this.depthCopyPass.dispose(),this.depthCopyPass=null))}renderTransparency(t){const o=this.scene.background,a=t.getClearColor(new Nt),s=t.getClearAlpha(),r=new Map,n=t.autoClearDepth;this.scene.traverse(i=>{r.set(i,i.visible)}),this.scene.background=null,t.autoClearDepth=!1,t.setClearColor(new Nt(0,0,0),0),this.depthCopyPass.material.uniforms.depthTexture.value=this.depthTexture,this.depthCopyPass.material.uniforms.reverseDepthBuffer.value=this.configuration.depthBufferType===Qt.Reverse,t.setRenderTarget(this.transparencyRenderTargetDWFalse),this.scene.traverse(i=>{i.material&&(i.visible=r.get(i)&&(i.material.transparent&&!i.material.depthWrite&&!i.userData.treatAsOpaque||!!i.userData.cannotReceiveAO))}),t.clear(!0,!0,!0),this.depthCopyPass.render(t),t.render(this.scene,this.camera),t.setRenderTarget(this.transparencyRenderTargetDWTrue),this.scene.traverse(i=>{i.material&&(i.visible=r.get(i)&&i.material.transparent&&i.material.depthWrite&&!i.userData.treatAsOpaque)}),t.clear(!0,!0,!0),this.depthCopyPass.render(t),t.render(this.scene,this.camera),this.scene.traverse(i=>{i.visible=r.get(i)}),t.setClearColor(a,s),this.scene.background=o,t.autoClearDepth=n}configureSampleDependentPasses(){this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)}configureAOPass(t=Qt.Default,o=!1){this.firstFrame(),this.samples=this.generateHemisphereSamples(this.configuration.aoSamples);const a={...Ou};a.fragmentShader=a.fragmentShader.replace("16",this.configuration.aoSamples).replace("16.0",this.configuration.aoSamples+".0"),t===Qt.Log?a.fragmentShader=`#define LOGDEPTH
`+a.fragmentShader:t===Qt.Reverse&&(a.fragmentShader=`#define REVERSEDEPTH
`+a.fragmentShader),o&&(a.fragmentShader=`#define ORTHO
`+a.fragmentShader),this.configuration.halfRes&&(a.fragmentShader=`#define HALFRES
`+a.fragmentShader),this.depthMipsSupported&&(a.fragmentShader=`#define DEPTH_MIP
`+a.fragmentShader),this.effectShaderQuad?(this.effectShaderQuad.material.dispose(),this.effectShaderQuad.material=new yt(a)):this.effectShaderQuad=new Za(new yt(a))}configureDenoisePass(t=Qt.Default,o=!1){this.firstFrame(),this.samplesDenoise=this.generateDenoiseSamples(this.configuration.denoiseSamples,11);const a={...Uu};a.fragmentShader=a.fragmentShader.replace("__N8AO_DENOISE_SAMPLES__",this.configuration.denoiseSamples);const s=this.configuration.neuralDenoise?Qu(this.configuration.aoSamples,this.configuration.denoiseSamples,this.configuration.halfRes):null;t===Qt.Log?a.fragmentShader=`#define LOGDEPTH
`+a.fragmentShader:t===Qt.Reverse&&(a.fragmentShader=`#define REVERSEDEPTH
`+a.fragmentShader),o&&(a.fragmentShader=`#define ORTHO
`+a.fragmentShader),this.standardDenoiseMaterial&&this.standardDenoiseMaterial.dispose(),this.neuralDenoiseMaterial&&this.neuralDenoiseMaterial.dispose(),this.standardDenoiseMaterial=new yt({...a,fragmentShader:a.fragmentShader.replace("__N8AO_NEURAL_DENOISE__","")}),this.neuralDenoiseMaterial=s?new yt({...a,glslVersion:ui,fragmentShader:`#define NEURAL_DENOISE
layout(location = 0) out highp vec4 neuralFragColor;
#define gl_FragColor neuralFragColor
`+a.fragmentShader.replace("__N8AO_NEURAL_DENOISE__",s)}):null,this.poissonBlurQuad?this.poissonBlurQuad.material=this.standardDenoiseMaterial:this.poissonBlurQuad=new Za(this.standardDenoiseMaterial)}shouldUseNeuralDenoise(){return!!this.configuration.neuralDenoise&&this.neuralDenoiseMaterial!==null}get effectiveConfiguration(){return Zu(this)}configureEffectCompositer(t=Qt.Default,o=!1){this.firstFrame();const a={...Hu};t===Qt.Log?a.fragmentShader=`#define LOGDEPTH
`+a.fragmentShader:t===Qt.Reverse&&(a.fragmentShader=`#define REVERSEDEPTH
`+a.fragmentShader),o&&(a.fragmentShader=`#define ORTHO
`+a.fragmentShader),this.configuration.halfRes&&(a.fragmentShader=`#define HALFRES
`+a.fragmentShader),this.standardCompositerMaterial?.dispose(),this.neuralCompositerMaterial?.dispose(),this.standardCompositerMaterial=new yt({...a,fragmentShader:a.fragmentShader.replace("__N8AO_NEURAL_UPSAMPLE__","")}),this.neuralCompositerMaterial=this.configuration.halfRes?new yt({...a,fragmentShader:`#define NEURAL_UPSAMPLE
`+a.fragmentShader.replace("__N8AO_NEURAL_UPSAMPLE__",e3)}):null,this.effectCompositerQuad?this.effectCompositerQuad.material=this.standardCompositerMaterial:this.effectCompositerQuad=new Za(this.standardCompositerMaterial)}generateHemisphereSamples(t){const o=[];for(let a=0;a<t;a++){const s=2.399963*a,r=Math.sqrt(a+.5)/Math.sqrt(t),n=r*Math.cos(s),i=r*Math.sin(s),l=Math.sqrt(1-(n*n+i*i));o.push(new fe(n,i,l))}return o}generateDenoiseSamples(t,o){const a=2*Math.PI*o/t,s=1/t,r=s,n=[];let i=s,l=0;for(let c=0;c<t;c++)n.push(new Re(Math.cos(l),Math.sin(l)).multiplyScalar(Math.pow(i,.75))),i+=r,l+=a;return n}setSize(t,o){this.firstFrame(),this.width=Math.floor(t),this.height=Math.floor(o);const a=this.configuration.halfRes?Math.floor(this.width/2):this.width,s=this.configuration.halfRes?Math.floor(this.height/2):this.height;this.writeTargetInternal.setSize(a,s),this.readTargetInternal.setSize(a,s),this.accumulationRenderTarget.setSize(a,s),this.configuration.halfRes&&this.depthDownsampleTarget.setSize(a,s),this.configuration.transparencyAware&&(this.transparencyRenderTargetDWFalse.setSize(this.width,this.height),this.transparencyRenderTargetDWTrue.setSize(this.width,this.height)),this.outputTargetInternal.setSize(this.width,this.height)}setDepthTexture(t){this.depthTexture=t}firstFrame(){this.needsFrame=!0}render(t,o,a){const s=t.xr.enabled;t.xr.enabled=!1;const n=t.capabilities.reversedDepthBuffer===!0||t.capabilities.reverseDepthBuffer===!0?Qt.Reverse:t.capabilities.logarithmicDepthBuffer?Qt.Log:Qt.Default;this.configuration.depthBufferType!==n&&(this.configuration.depthBufferType=n,this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureEffectCompositer(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configuration.halfRes&&this.configureDepthDownsample());const i=t.extensions.has("EXT_color_buffer_float");this.depthMipsSupported!==i&&(this.depthMipsSupported=i,this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)),this.detectTransparency(),(o.texture.type!==this.outputTargetInternal.texture.type||o.texture.format!==this.outputTargetInternal.texture.format)&&(this.outputTargetInternal.texture.type=o.texture.type,this.outputTargetInternal.texture.format=o.texture.format,this.outputTargetInternal.texture.needsUpdate=!0),this.camera.updateMatrixWorld(),this.lastViewMatrix.equals(this.camera.matrixWorldInverse)&&this.lastProjectionMatrix.equals(this.camera.projectionMatrix)&&this.configuration.accumulate&&!this.needsFrame?this.frame++:(this.configuration.accumulate&&(t.setRenderTarget(this.accumulationRenderTarget),t.clear(!0,!0,!0)),this.frame=0,this.needsFrame=!1),this.lastViewMatrix.copy(this.camera.matrixWorldInverse),this.lastProjectionMatrix.copy(this.camera.projectionMatrix);let l,c,f;this.debugMode&&(l=t.getContext(),c=l.getExtension("EXT_disjoint_timer_query_webgl2"),c===null&&(console.error("EXT_disjoint_timer_query_webgl2 not available, disabling debug mode."),this.debugMode=!1)),this.debugMode&&(f=l.createQuery(),l.beginQuery(c.TIME_ELAPSED_EXT,f)),this.configuration.transparencyAware&&this.renderTransparency(t),this._r.set(this.width,this.height);let h=this.configuration.aoRadius;if(this.configuration.halfRes&&this.configuration.screenSpaceRadius&&(h*=.5),this.frame<1024/this.configuration.aoSamples){if(this.configuration.halfRes&&(t.setRenderTarget(this.depthDownsampleTarget),this.depthDownsampleQuad.material.uniforms.sceneDepth.value=this.depthTexture,this.depthDownsampleQuad.material.uniforms.resolution.value=this._r,this.depthDownsampleQuad.material.uniforms.near.value=this.camera.near,this.depthDownsampleQuad.material.uniforms.far.value=this.camera.far,this.depthDownsampleQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.depthDownsampleQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.depthDownsampleQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.depthDownsampleQuad.material.uniforms.logDepth.value=this.configuration.depthBufferType===Qt.Log,this.depthDownsampleQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.depthDownsampleQuad.render(t)),this.depthMipsSupported){const u=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,p=this.configuration.halfRes?Math.floor(this._r.x/2):this._r.x,g=this.configuration.halfRes?Math.floor(this._r.y/2):this._r.y;this.depthMipAtlas.update(t,u,p,g),this.effectShaderQuad.material.uniforms.depthMipAtlas.value=this.depthMipAtlas.target.texture,this.effectShaderQuad.material.uniforms.depthMipLevels.value=this.depthMipAtlas.levels}this.effectShaderQuad.material.uniforms.sceneDiffuse.value=o.texture,this.effectShaderQuad.material.uniforms.sceneDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.effectShaderQuad.material.uniforms.sceneNormal.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[1]:null,this.effectShaderQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.effectShaderQuad.material.uniforms.viewMat.value=this.camera.matrixWorldInverse,this.effectShaderQuad.material.uniforms.projViewMat.value=this.camera.projectionMatrix.clone().multiply(this.camera.matrixWorldInverse.clone()),this.effectShaderQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.effectShaderQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.effectShaderQuad.material.uniforms.cameraPos.value=this.camera.getWorldPosition(new fe),this.effectShaderQuad.material.uniforms.biasAdjustment.value=new Re(this.configuration.biasOffset,this.configuration.biasMultiplier),this.effectShaderQuad.material.uniforms.resolution.value=this.configuration.halfRes?this._r.clone().multiplyScalar(.5).floor():this._r,this.effectShaderQuad.material.uniforms.time.value=performance.now()/1e3,this.effectShaderQuad.material.uniforms.samples.value=this.samples,this.effectShaderQuad.material.uniforms.bluenoise.value=this.bluenoise,this.effectShaderQuad.material.uniforms.radius.value=h,this.effectShaderQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.effectShaderQuad.material.uniforms.near.value=this.camera.near,this.effectShaderQuad.material.uniforms.far.value=this.camera.far,this.effectShaderQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.effectShaderQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,this.effectShaderQuad.material.uniforms.frame.value=this.frame,t.setRenderTarget(this.writeTargetInternal),this.effectShaderQuad.render(t);const d=this.shouldUseNeuralDenoise();for(let u=0;u<this.configuration.denoiseIterations;u++)[this.writeTargetInternal,this.readTargetInternal]=[this.readTargetInternal,this.writeTargetInternal],this.poissonBlurQuad.material=d&&u===1?this.neuralDenoiseMaterial:this.standardDenoiseMaterial,this.poissonBlurQuad.material.uniforms.tDiffuse.value=this.readTargetInternal.texture,this.poissonBlurQuad.material.uniforms.sceneDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.poissonBlurQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.poissonBlurQuad.material.uniforms.viewMat.value=this.camera.matrixWorldInverse,this.poissonBlurQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.poissonBlurQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.poissonBlurQuad.material.uniforms.cameraPos.value=this.camera.getWorldPosition(new fe),this.poissonBlurQuad.material.uniforms.resolution.value=this.configuration.halfRes?this._r.clone().multiplyScalar(.5).floor():this._r,this.poissonBlurQuad.material.uniforms.time.value=performance.now()/1e3,this.poissonBlurQuad.material.uniforms.blueNoise.value=this.bluenoise,this.poissonBlurQuad.material.uniforms.radius.value=this.configuration.denoiseRadius*(this.configuration.halfRes&&!d?.5:1),this.poissonBlurQuad.material.uniforms.worldRadius.value=h,this.poissonBlurQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.poissonBlurQuad.material.uniforms.index.value=u,this.poissonBlurQuad.material.uniforms.poissonDisk.value=this.samplesDenoise,this.poissonBlurQuad.material.uniforms.near.value=this.camera.near,this.poissonBlurQuad.material.uniforms.far.value=this.camera.far,this.poissonBlurQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,t.setRenderTarget(this.writeTargetInternal),this.poissonBlurQuad.render(t);if(this.configuration.accumulate){t.setRenderTarget(this.accumulationRenderTarget);const u=t.autoClear;t.autoClear=!1,this.accumulationQuad.material.uniforms.tDiffuse.value=this.writeTargetInternal.texture,this.accumulationQuad.material.uniforms.frame.value=this.frame,this.accumulationQuad.render(t),t.autoClear=u}}this.effectCompositerQuad.material=this.neuralCompositerMaterial&&this.shouldUseNeuralDenoise()?this.neuralCompositerMaterial:this.standardCompositerMaterial,this.configuration.transparencyAware&&(this.effectCompositerQuad.material.uniforms.transparencyDWFalse.value=this.transparencyRenderTargetDWFalse.texture,this.effectCompositerQuad.material.uniforms.transparencyDWTrue.value=this.transparencyRenderTargetDWTrue.texture,this.effectCompositerQuad.material.uniforms.transparencyDWTrueDepth.value=this.transparencyRenderTargetDWTrue.depthTexture,this.effectCompositerQuad.material.uniforms.transparencyAware.value=!0),this.effectCompositerQuad.material.uniforms.sceneDiffuse.value=o.texture,this.effectCompositerQuad.material.uniforms.sceneDepth.value=this.depthTexture,this.effectCompositerQuad.material.uniforms.aoTones.value=this.configuration.aoTones,this.effectCompositerQuad.material.uniforms.near.value=this.camera.near,this.effectCompositerQuad.material.uniforms.far.value=this.camera.far,this.effectCompositerQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.effectCompositerQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.effectCompositerQuad.material.uniforms.downsampledDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.effectCompositerQuad.material.uniforms.resolution.value=this._r,this.effectCompositerQuad.material.uniforms.blueNoise.value=this.bluenoise,this.effectCompositerQuad.material.uniforms.intensity.value=this.configuration.intensity,this.effectCompositerQuad.material.uniforms.renderMode.value=this.configuration.renderMode,this.effectCompositerQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,this.effectCompositerQuad.material.uniforms.radius.value=h,this.effectCompositerQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.effectCompositerQuad.material.uniforms.gammaCorrection.value=this.autosetGamma?this.renderToScreen:this.configuration.gammaCorrection,this.effectCompositerQuad.material.uniforms.tDiffuse.value=this.configuration.accumulate?this.accumulationRenderTarget.texture:this.writeTargetInternal.texture,this.effectCompositerQuad.material.uniforms.color.value=this._c.copy(this.configuration.color).convertSRGBToLinear(),this.effectCompositerQuad.material.uniforms.colorMultiply.value=this.configuration.colorMultiply,this.effectCompositerQuad.material.uniforms.fog.value=!!this.scene.fog,this.scene.fog&&(this.scene.fog.isFog?(this.effectCompositerQuad.material.uniforms.fogExp.value=!1,this.effectCompositerQuad.material.uniforms.fogNear.value=this.scene.fog.near,this.effectCompositerQuad.material.uniforms.fogFar.value=this.scene.fog.far):this.scene.fog.isFogExp2?(this.effectCompositerQuad.material.uniforms.fogExp.value=!0,this.effectCompositerQuad.material.uniforms.fogDensity.value=this.scene.fog.density):console.error(`Unsupported fog type ${this.scene.fog.constructor.name} in SSAOPass.`)),t.setRenderTarget(this.outputTargetInternal),this.effectCompositerQuad.render(t),t.setRenderTarget(this.renderToScreen?null:a),this.copyQuad.material.uniforms.tDiffuse.value=this.outputTargetInternal.texture,this.copyQuad.render(t),this.debugMode&&(l.endQuery(c.TIME_ELAPSED_EXT),i2(f,l,this)),t.xr.enabled=s}enableDebugMode(){this.debugMode=!0}disableDebugMode(){this.debugMode=!1}setDisplayMode(t){this.configuration.renderMode=["Combined","AO","No AO","Split","Split AO"].indexOf(t)}setQualityMode(t){t==="Performance"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=8,this.configuration.denoiseSamples=4,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="Low"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=16,this.configuration.denoiseSamples=4,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="Medium"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=16,this.configuration.denoiseSamples=8,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="High"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=64,this.configuration.denoiseSamples=8,this.configuration.denoiseRadius=6,this.configuration.denoiseIterations=2):t==="Ultra"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=64,this.configuration.denoiseSamples=16,this.configuration.denoiseRadius=6,this.configuration.denoiseIterations=2):["Neural-Performance","Neural-Low","Neural-Medium","Neural-High"].includes(t)&&(this.configuration.neuralDenoise=!0,[this.configuration.aoSamples,this.configuration.denoiseSamples]={"Neural-Performance":[8,4],"Neural-Low":[16,4],"Neural-Medium":[16,8],"Neural-High":[16,16]}[t])}}const Qt={Default:1,Log:2,Reverse:3},vl=.92,$i={default:105e-6,desert:4e-5,highdesert:4e-5,mountain:45e-6,california:8e-5,northwest:8e-5,plains:8e-5,southeast:12e-5,florida:11e-5};function l3(e,t,o){const a=s=>{if(!(!s?.isTexture||s.isRenderTargetTexture||s.isDepthTexture||o.has(s)||!s.source?.data)){o.add(s);try{e.initTexture(s)}catch{}}};t.traverse(s=>{for(const r of[s.material??[]].flat()){for(const n of Object.values(r))n?.isTexture&&a(n);for(const n of Object.values(e.properties.get(r).uniforms??{}))n?.value?.isTexture&&a(n.value)}})}function Gv(e,t,o){const a=new Pf({canvas:e,antialias:o.antialias,powerPreference:"high-performance"});a.setPixelRatio(Math.min(devicePixelRatio,o.ratio)),a.outputColorSpace=Lo,e.style.background="#000",a.toneMapping=o.post?s1:$f,a.toneMappingExposure=vl,a.shadowMap.enabled=!0,a.shadowMap.type=e5,a.info.autoReset=!1;const s=new ss;s.matrixAutoUpdate=!1,s.fog=new t5("#ffffff",$i.default),s.fog.color.getRGB=function(f){return f.r=this.r,f.g=this.g,f.b=this.b,f};const r=new t1(t.fov,1,.22,16e3);r.rotation.order="YXZ";let n=null,i=null;const l=new WeakSet;o.post&&(n=new Eh(a,{frameBufferType:ba,multisampling:4}),n.addPass(new hu(s,r)),i=new i3(s,r,1,1),Object.assign(i.configuration,{aoRadius:2.2,distanceFalloff:.6,intensity:2.1,halfRes:!0,depthAwareUpsampling:!0,gammaCorrection:!1,screenSpaceRadius:!1}),i.setQualityMode("Medium"),n.addPass(i),n.addPass(new cl(r,new Eu({mode:no.ACES_FILMIC}),new Au({preset:_s.MEDIUM}))));function c(){const f=innerWidth,h=innerHeight;a.setSize(f,h,!1),n?.setSize(f,h,!1),r.aspect=f/h,r.updateProjectionMatrix()}return addEventListener("resize",c),c(),{renderer:a,scene:s,camera:r,light(f){s.environmentIntensity=.8,f.probe.intensity=.86*f.ambient,a.toneMappingExposure=vl*f.exposure},air({biome:f}){s.fog.density=$i[f]??$i.default},addEffect(f){if(!n||!f)return null;const h=new cl(r,f);return n.addPass(h,n.passes.length-1),h},apply(f,h){f==="fov"&&(r.fov=h,r.updateProjectionMatrix())},warm(){const f=a.getRenderTarget();n&&a.setRenderTarget(n.inputBuffer);const h=a.compileAsync(s,r);return a.setRenderTarget(f),h.then(d=>(l3(a,s,l),d))},compileOnly(f,h,d){const u=a.getRenderTarget();n&&a.setRenderTarget(n.inputBuffer);try{return a.compile(f,h,d)}finally{a.setRenderTarget(u)}},render(){a.info.reset(),n?n.render():a.render(s,r)}}}function Wv(e,t){const o=new lt,a=(r,n)=>o.setAttribute(r,new Oe(new Float32Array(3*n),n));a("position",3),a("normal",3),a("uv",2),a("color",3),o.setIndex([0,1,2]),o.boundingSphere=new Rs(new fe,0);const s=new Na;s.name="specks";for(const{material:r,cast:n=!0}of t){const i=new Pt(o,r);Object.assign(i,{castShadow:n,receiveShadow:!0,frustumCulled:!1,matrixAutoUpdate:!1}),s.add(i)}return s.visible=!1,e.add(s),s}const c3=e=>[[e.material].flat().map(t=>t.uuid).join(),e.castShadow,e.receiveShadow,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.customDepthMaterial?.uuid,e.geometry.attributes.color?.itemSize,e.geometry.isInstancedBufferGeometry].join("|");function ml(e){let t;if(e.isSkinnedMesh)t=new o5(e.geometry,e.material),t.bind(e.skeleton,e.bindMatrix);else if(e.isInstancedMesh)t=new wn(e.geometry,e.material,0),t.instanceMatrix=e.instanceMatrix,t.instanceColor=e.instanceColor,t.count=1;else if(e.isMesh)t=new Pt(e.geometry,e.material);else if(e.isLineSegments)t=new a5(e.geometry,e.material);else if(e.isPoints)t=new s5(e.geometry,e.material);else return null;return Object.assign(t,{castShadow:e.castShadow,receiveShadow:e.receiveShadow,customDepthMaterial:e.customDepthMaterial,frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:e.renderOrder}),t}function Qv(e,t){const o=new Set,a=new Na,s=[],r=[];e.traverse(c=>{if(!c.material||!c.geometry?.attributes?.position)return;const f=c3(c);if(o.has(f))return;o.add(f);const h=ml(c);h&&r.push(h);const d=c.geometry;h&&d.isInstancedBufferGeometry&&d.instanceCount===0&&(s.push(d),d.instanceCount=1)});const n=r.filter(c=>c.isInstancedMesh),i=r.filter(c=>!c.isInstancedMesh),l=c=>c.filter(f=>f.castShadow);for(let c=0,f=l(n),h=l(i);c<Math.max(f.length,h.length);c++)for(const d of[f,h])d.length&&a.add(c<d.length?d[c]:ml(d[c%d.length]));for(const c of r)c.parent||a.add(c);e.add(a);try{t()}finally{e.remove(a);for(const c of s)c.instanceCount=0;for(const c of a.children)c.isInstancedMesh&&(c.instanceMatrix=c.instanceColor=null)}return o.size}const Q0=new Set,V0=new Set,dr=[],gn=[],l2=new WeakMap,hr=[],c2=e=>{const t=l2.get(e);return t&&t[0]===e.material&&t[1]===e.geometry&&t[2]===e.instanceColor},f2=e=>l2.set(e,[e.material,e.geometry,e.instanceColor]);let wo=null,bl=0,Cs=null,xl=null,Hs=null,wl=0;const La={queued:0,compiled:0,skipped:0,shadows:0,asked:0,ms:0,askMs:0},d2=e=>typeof location>"u"||new URLSearchParams(location.search).get(e)!=="0",f3=d2("read"),d3=d2("shade");function h3(e,t){const o=e.geometry,a=Object.keys(o.attributes).sort().map(s=>s+o.attributes[s].itemSize+(o.attributes[s].normalized?"n":"")).join();return[t.type,t.customProgramCacheKey?.(),JSON.stringify(t.defines??{}),t.side,t.transparent,t.vertexColors,t.alphaTest>0,t.alphaToCoverage,t.forceSinglePass,t.flatShading,!!t.map,!!t.normalMap,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.isBatchedMesh,!!e.morphTargetInfluences,e.receiveShadow,a].join("|")}const h2={[ln]:Ss,[Ss]:ln,[ht]:ht},u3=new Si,u2=e=>e.displacementMap&&e.displacementScale!==0||e.alphaMap&&e.alphaTest>0||e.map&&e.alphaTest>0||e.alphaToCoverage===!0,yl=["side","alphaMap","alphaTest","map","displacementMap","displacementScale","displacementBias"],Al=new Map;function p3(e,t){const o=e.customDepthMaterial;return[o?o.uuid+"|"+(o.customProgramCacheKey?.()??""):u2(t)?"own":"plain",t.shadowSide??h2[t.side],t.alphaToCoverage?!0:t.alphaTest>0,!!t.map&&(t.alphaTest>0||t.alphaToCoverage),!!t.alphaMap,!!t.displacementMap,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.isBatchedMesh,!!e.morphTargetInfluences].join("|")}function g3(e){const{view:t,scene:o,camera:a}=wo,s=t.renderer,r=s.getRenderTarget(),n=o.fog;xl??=new At(1,1),s.setRenderTarget(xl),o.fog=null;try{for(const[i,l]of e){const c=i.customDepthMaterial??(u2(l)?Al.get(l)??Al.set(l,new Si).get(l):u3),f=yl.map(d=>c[d]);Object.assign(c,{side:l.shadowSide??h2[l.side],alphaMap:l.alphaMap,alphaTest:l.alphaToCoverage?.5:l.alphaTest,map:l.map,displacementMap:l.displacementMap,displacementScale:l.displacementScale,displacementBias:l.displacementBias});const h=Object.assign(Object.create(Object.getPrototypeOf(i)),i,{material:c});try{s.compile({traverse(d){d(h)},traverseVisible(){}},a,o)}finally{yl.forEach((d,u)=>{c[d]=f[u]})}La.shadows++}}finally{s.setRenderTarget(r),o.fog=n}}function v3(){if(!hr.length||!Cs)return;const e=wo.view.renderer.getContext(),t=e.getSyncParameter(Cs,e.SYNC_STATUS)===e.SIGNALED;if(e.deleteSync(Cs),Cs=null,!t)return;const o=performance.now(),a=[];for(const s of hr.splice(0))if(s.program)s.isReady()?(s.getUniforms(),s.getAttributes(),La.asked++):a.push(s);else continue;hr.push(...a),La.askMs+=performance.now()-o}function Vv(e,t,o,a=null){if(wo?.scene===t){wo.camera=o;return}wo={view:e,scene:t,camera:o,calm:a};const s=e.renderer.getContext(),r=t.onAfterRender;t.onAfterRender=function(...n){r.apply(this,n),hr.length&&(Cs&&s.deleteSync(Cs),Cs=s.fenceSync(s.SYNC_GPU_COMMANDS_COMPLETE,0),s.flush())}}function m3(e,t=!0,o=!1){for(const a of e)a.traverse?.(s=>{(!t||!c2(s))&&(s.isMesh||s.isPoints||s.isLine)&&s.geometry?.attributes?.position&&(f2(s),(o?gn:dr).push(s),La.queued++)})}m3.hurry=()=>{dr.push(...gn.splice(0))};function jv(e=performance.now()){if(!wo)return;if(v3(),e-bl>1e3){bl=e;const l=performance.now(),c=[];wo.scene.traverse(f=>{!c2(f)&&(f.isMesh||f.isPoints||f.isLine)&&(c.push(f),f2(f))}),dr.push(...c),La.ms+=performance.now()-l}let t=dr,o=!1;if(!dr.length){if(!gn.length||wo.calm&&!wo.calm())return;if(Hs)if(!Hs.p.program||Hs.p.isReady())wl=e+(e-Hs.t0)*.5,Hs=null;else return;if(e<wl)return;t=gn,o=!0}const a=performance.now(),s=[],r=[];for(;t.length&&performance.now()-a<1.5&&!(o&&(s.length||r.length));){const l=o?t.shift():t.pop();if(!(!l.parent||!l.geometry?.attributes?.position))for(const c of[l.material].flat()){if(!c)continue;const f=h3(l,c);if(Q0.has(f)?La.skipped++:(Q0.add(f),s.push(l),La.compiled++),d3&&l.castShadow&&c.visible!==!1){const h=p3(l,c);V0.has(h)||(V0.add(h),r.push([l,c]))}}}const n=wo.view.renderer.info.programs,i=n.length;s.length&&wo.view.compileOnly({traverse(l){s.forEach(l)},traverseVisible(){}},wo.camera,wo.scene),r.length&&g3(r),f3&&n.length>i&&hr.push(...n.slice(i)),o&&n.length>i&&(Hs={p:n[n.length-1],t0:e}),La.ms+=performance.now()-a}const qv=()=>({...La,waiting:dr.length,slow:gn.length,kinds:Q0.size,shadeKinds:V0.size,unread:hr.length}),H={steel:"#849196",galv:"#a7b0ae",edge:"#c7ccca",dark:"#344044",black:"#20282b",wood:"#866344",red:"#bf3028",yellow:"#e2ae2e",glass:"#98b8b7",lens:"#e9e6d5",concrete:"#a09e93",rubber:"#252728",iron:"#555550"};function ao(e,t,o=0){const a=e.index?e.toNonIndexed():e,s=a.attributes.position.count,r=new Nt(t),n=new Float32Array(3*s),i=new Float32Array(2*s);for(let l=0;l<s;l++)r.toArray(n,l*3),i.set([-1,o],l*2);return a.setAttribute("uv",new Oe(i,2)),a.setAttribute("color",new Oe(n,3)),a}function It(e,t=0,o=0,a=0,s=0,r=0,n=0){return e.applyMatrix4(new je().compose(new fe(t,o,a),new ks().setFromEuler(new Mi(s,r,n)),new fe(1,1,1)))}const Z=(e,t,o,a,s=0,r=0,n=0,i=0,l=0)=>It(ao(new vr(e,t,o),a,l),s,r,n,0,i),nt=(e,t,o,a,s=0,r=0,n=0,i=8,l=0,c=!1)=>It(ao(new Ht(t,e,o,i,1,c),a,l),s,r+o/2,n);function dt(e,t,o,a,s=6,r=o,n=!0,i=0){const l=new fe(...e),c=new fe(...t),f=c.clone().sub(l);return ao(new Ht(r,o,f.length(),s,1,n),a,i).applyQuaternion(new ks().setFromUnitVectors(new fe(0,1,0),f.normalize())).translate(...l.lerp(c,.5).toArray())}function yr(e,t,o,a=6,s=6){return ao(new Ic(new Pc(e.map(r=>new fe(...r))),a,t,s),o)}function ki(e){const t=n1(e.flat());return t.computeBoundingSphere(),t}function $t(e,t,o,a=0,s=0,r=0){const n=e.map(([f,h])=>new Re(f,h));B0.isClockWise(n)&&n.reverse();const i=[],l=(f,h)=>i.push(n[f].x,n[f].y,h);for(const[f,h,d]of B0.triangulateShape(n,[]))l(f,t/2),l(h,t/2),l(d,t/2),l(d,-t/2),l(h,-t/2),l(f,-t/2);for(let f=0;f<n.length;f++){const h=(f+1)%n.length;l(f,-t/2),l(h,-t/2),l(h,t/2),l(f,-t/2),l(h,t/2),l(f,t/2)}const c=new lt;return c.setAttribute("position",new Je(i,3)),c.computeVertexNormals(),ao(c,o).translate(a,s,r)}function Mo(e,t,o){const a=e/2,s=t/2;return[[-a+o,-s],[a-o,-s],[a,-s+o],[a,s-o],[a-o,s],[-a+o,s],[-a,s-o],[-a,-s+o]]}function Wt(e,t,o=8,a=0,s="both"){const r=[];for(let n=1;n<e.length;n++){const[i,l]=e[n-1],[c,f]=e[n],h=new nn([new Re(i,l),new Re(c,f)],o);r.push(ao(h,t,a))}for(const[n,i]of[[0,Math.PI/2],[e.length-1,-Math.PI/2]]){if(s==="open"||s==="top"&&n===0)continue;const[l,c]=e[n];r.push(ao(new ns(l,o,i),t,a).rotateX(i).translate(0,c,0))}return ki(r)}const oa=(e,t,o,a,s,r=10,n=0)=>ao(new ns(e,r),t,n).translate(o,a,s),ur=4,p2=8,yo={accessible:10,corral:11,menu:12,special:13,clearance:14,air:15};function b3(e,t){t(yo.accessible,()=>{e.fillStyle="#f2f1ec",e.fillRect(0,0,128,128),e.fillStyle="#14509c",e.fillRect(8,6,112,78),e.strokeStyle="#f6f6f4",e.lineWidth=6,e.beginPath(),e.arc(62,58,17,.4,Math.PI*1.75),e.stroke(),e.beginPath(),e.moveTo(60,26),e.lineTo(60,50),e.lineTo(80,50),e.lineTo(90,72),e.stroke(),e.fillStyle="#f6f6f4",e.beginPath(),e.arc(60,18,6,0,7),e.fill(),e.fillStyle="#12602f",e.textAlign="center",e.font="bold 17px Arial",e.fillText("RESERVED",64,104),e.fillText("PARKING",64,122)}),t(yo.corral,()=>{e.fillStyle="#1d5fa8",e.fillRect(0,0,128,128),e.fillStyle="#f4f4f1",e.textAlign="center",e.font="bold 24px Arial",e.fillText("CART",64,52),e.fillText("RETURN",64,84)}),t(yo.menu,()=>{e.fillStyle="#2a2220",e.fillRect(0,0,128,128),e.fillStyle="#e9d9b4",e.fillRect(4,4,120,16);const o=["#b5702f","#c99a4a","#8f4c2a","#d8b36a","#7f5a36","#c4542f"];for(let a=0;a<3;a++)for(let s=0;s<3;s++){const r=6+s*40,n=24+a*34;e.fillStyle="#f2e8d2",e.fillRect(r,n,36,30),e.fillStyle=o[(a*3+s)%6],e.beginPath(),e.ellipse(r+18,n+12,12,8,0,0,7),e.fill(),e.fillStyle="#5a4636",e.fillRect(r+4,n+22,20,2),e.fillRect(r+4,n+26,14,2),e.fillStyle="#a3341f",e.fillRect(r+27,n+23,6,5)}}),t(yo.special,()=>{e.fillStyle="#c73a26",e.fillRect(0,0,128,128),e.fillStyle="#f4e3b8",e.beginPath(),e.ellipse(64,56,42,30,0,0,7),e.fill(),e.fillStyle="#9a5a2a",e.beginPath(),e.ellipse(64,54,28,18,0,0,7),e.fill(),e.fillStyle="#f7f1e4",e.textAlign="center",e.font="bold 20px Arial",e.fillText("ORDER HERE",64,112)}),t(yo.clearance,()=>{e.fillStyle="#e8bd22",e.fillRect(0,0,128,128),e.fillStyle="#171717",e.fillRect(0,46,128,36),e.fillStyle="#f2c62c",e.textAlign="center",e.font="bold 17px Arial",e.fillText("CLEARANCE 9 FT",64,70);for(let o=-1;o<9;o++)for(const a of[0,82])e.fillStyle="#171717",e.beginPath(),e.moveTo(o*28,a+46),e.lineTo(o*28+14,a+46),e.lineTo(o*28+34,a),e.lineTo(o*28+20,a),e.fill()}),t(yo.air,()=>{e.fillStyle="#b3202a",e.fillRect(0,0,128,128),e.fillStyle="#f4f2ec",e.textAlign="center",e.font="bold 46px Arial",e.fillText("AIR",64,58),e.font="bold 24px Arial",e.fillText("VACUUM",64,96)})}function x3(){const e=document.createElement("canvas");e.width=128*ur,e.height=128*p2;const t=e.getContext("2d"),o=(c,f)=>{t.save(),t.translate(c%ur*128,Math.floor(c/ur)*128),t.beginPath(),t.rect(0,0,128,128),t.clip(),f(),t.restore()},a=c=>{t.fillStyle=c,t.fillRect(0,0,128,128)},s=(c,f,h,d=2)=>{t.beginPath(),c.forEach(([u,p])=>t.lineTo(u,p)),t.closePath(),t.fillStyle=f,t.fill(),h&&(t.strokeStyle=h,t.lineWidth=d,t.stroke())},r=(c,f,h,d="#202323",u=116,p=64)=>{t.textAlign="center",t.textBaseline="middle",t.fillStyle=d,t.font="bold "+h+"px Arial",t.fillText(c,p,f,u)},n=(c,f=3)=>{t.strokeStyle=c,t.lineWidth=f,t.strokeRect(5,5,118,118)};o(0,()=>{a("#b41f26"),s(Mo(.762,.762,.762/(2+Math.sqrt(2))).map(([c,f])=>[64+c*151,64-f*151]),"#bd242a","#fff6e8",3.5),r("STOP",66,46,"#fff8ed",104)}),[25,30,35,40,45,50,55,10,15,20,60,65,70,75,80,85].forEach((c,f)=>o(f<7?f+1:f+15,()=>{a("#f4f3ec"),n("#232629"),r("SPEED",24,24),r("LIMIT",48,24),r(String(c),91,65)})),o(8,()=>{a("#176244"),n("#edf2de",3)}),o(9,()=>{a("#164e88"),n("#f2f4ed"),r("BUS",28,31,"#fff"),t.fillStyle="#fff",t.fillRect(30,49,68,45),t.fillRect(35,91,10,11),t.fillRect(83,91,10,11),t.fillStyle="#164e88",t.fillRect(36,54,56,22),r("STOP",114,17,"#fff")}),b3(t,o),o(16,()=>{a("#c62b30"),s([[10,8],[118,8],[64,115]],"#c62b30","#fffaeb",2),s([[19,19],[109,19],[64,99]],"#fff7e5"),r("YIELD",45,19,"#be242c",66)}),o(17,()=>{a("#edb52c"),s([[64,5],[123,64],[64,123],[5,64]],"#edb52c","#252a28",3),t.lineCap="round",t.strokeStyle="#232624",t.lineWidth=7;for(const c of[[[63,44],[56,61],[60,71],[51,84]],[[57,64],[68,72],[75,81]],[[62,48],[69,58],[78,61]],[[61,48],[51,55],[46,64]]])t.beginPath(),c.forEach(([f,h])=>t.lineTo(f,h)),t.stroke();t.beginPath(),t.arc(66,37,5,0,2*Math.PI),t.fillStyle="#232624",t.fill(),t.fillRect(45,90,38,3)}),o(18,()=>{a("#202425"),n("#f6f5e9",3),s([[10,30],[87,30],[87,12],[119,64],[87,116],[87,96],[10,96]],"#f5f5eb"),r("ONE WAY",66,39,"#202425",79,52)}),o(19,()=>{a("#f1f2e8"),n("#27644d"),r("2 HR",28,26,"#27644d"),r("PARKING",58,23,"#27644d"),r("8 AM Ã¢â‚¬â€œ 6 PM",94,14,"#27644d")}),o(20,()=>{a("#ebe6d5"),t.fillStyle="#245e62",t.fillRect(0,0,128,22),r("TRANSIT",12,13,"#fff"),t.strokeStyle="#cac5b6",t.lineWidth=2;for(let c=0;c<8;c++)t.beginPath(),t.moveTo(c*23,22),t.lineTo(c*23-45,128),t.stroke(),t.fillRect(0,38+c*14,128,1);for(const[c,f]of[["#bb563b",[[16,110],[35,82],[57,82],[94,32]]],["#3c7f94",[[10,64],[54,64],[87,96],[119,96]]]]){t.beginPath(),t.strokeStyle=c,t.lineWidth=4,f.forEach(([h,d])=>t.lineTo(h,d)),t.stroke();for(const[h,d]of f)t.fillStyle=c,t.beginPath(),t.arc(h,d,4,0,7),t.fill()}}),o(21,()=>{a("#202928"),t.fillStyle="#d18a46";const c=new Path2D;c.moveTo(48,93),c.lineTo(29,62),c.quadraticCurveTo(25,51,35,54),c.lineTo(46,67),c.lineTo(43,33),c.quadraticCurveTo(44,24,50,30),c.lineTo(54,55),c.lineTo(52,22),c.quadraticCurveTo(55,15,60,22),c.lineTo(62,54),c.lineTo(63,21),c.quadraticCurveTo(67,15,71,23),c.lineTo(71,55),c.lineTo(75,31),c.quadraticCurveTo(81,24,82,33),c.lineTo(80,71),c.lineTo(73,94),c.closePath(),t.fill(c)}),o(31,()=>{t.clearRect(0,0,128,128),t.fillStyle="#99a7a6";for(let c=0;c<128;c+=16)t.fillRect(c,0,3,128),t.fillRect(0,c,128,3);t.strokeStyle="#aab6b4",t.lineWidth=9,t.strokeRect(1,1,126,126)});const l=new Fc(e);return l.colorSpace=Lo,l.anisotropy=8,l.flipY=!1,l}const w3=(e,t)=>[[-e/2,-t/2],[e/2,-t/2],[e/2,t/2],[-e/2,t/2]],y3=Mo(.762,.762,.762/(2+Math.sqrt(2))),A3=[[0,-.539],[.539,0],[0,.539],[-.539,0]],M3=[[-.4572,.264],[.4572,.264],[0,-.528]];function Ar(e,t,o,a,s){const r=new zc(e.map(([h,d])=>new Re(h,d))),n=ao(new r5(r),"#ffffff"),i=n.attributes.position,l=n.attributes.uv;n.computeBoundingBox();const{min:c,max:f}=n.boundingBox;for(let h=0;h<i.count;h++){const d=(i.getX(h)-c.x)/(f.x-c.x),u=(f.y-i.getY(h))/(f.y-c.y);l.setXY(h,(t%ur+.009+.982*d)/ur,(Math.floor(t/ur)+.009+.982*u)/p2)}return n.translate(o,a,s)}const Ms=(e,t,o,a,s,r)=>Ar(w3(e,t),o,a,s,r);function j0(e,t=!1){const o=Z(.05,e+.28,t?.05:.008,H.galv,0,(e-.28)/2,-.03),a=o.attributes.position,s=o.attributes.uv;for(let n=0;n<a.count;n++)s.setXY(n,-3+a.getX(n),a.getY(n));const r=t?[]:[-.022,.022].map(n=>Z(.008,e+.28,.026,H.steel,n,(e-.28)/2,-.042));return ki([o,...r,Z(.065,.28,.065,H.steel,0,-.095,-.03)]).translate(0,0,t?.003:.025)}function q0(e,t,o,a=0){const s=Mo(e,t,.018);return It(ki([$t(s,.021,H.edge),Ar(s,8,0,0,.011),Ar(s,8,0,0,.011).rotateY(Math.PI)]),0,o,0,0,a)}function S3(e){const t=(o,a,s,r,n,i=!1)=>e([j0(r,i),$t(o,.012,H.galv,0,s,.005),Ar(o,a,0,s,.012)],n);return{"sign.stop":t(y3,0,2.2,2.46,150),"sign.bus":t(Mo(.4,.55,.026),9,2.25,2.43,130,!0),"sign.speed":t(Mo(.61,.762,.035),2,2.15,2.42,140),"sign.street":e([j0(2.6,!0),q0(1.02,.18,2.7,Math.PI/2),q0(1.02,.18,2.9),Z(.03,.05,.03,H.steel,0,2.8,0)],130),"sign.yield":t(M3,16,2.29,2.47,150),"sign.crossing":t(A3,17,2.26,2.56,150),"sign.oneway":t(Mo(.9144,.3048,.024),18,2.3,2.38,140,!0),"sign.parking":t(Mo(.305,.457,.02),19,2.15,2.3,120,!0)}}function Ri(e,t,o=!1){return[nt(e*1.2,e*1.14,.37,H.concrete,0,-.29,0,8),Z(e*1.72,.05,e*1.72,t,0,.103,0),...[-1,1].flatMap(a=>[-1,1].map(s=>o?oa(.023,H.iron,0,0,0,6).rotateX(-Math.PI/2).translate(a*e*.68,.13,s*e*.68):nt(.021,.021,.035,H.iron,a*e*.68,.125,s*e*.68,5))),Wt([[e*.72,.126],[e*.69,.48],[e*.49,.56]],t,8),Z(e*.64,.19,.022,H.steel,0,.31,e*.66)]}function g2(e,t,o){const a=Wt([[.13,0],[.18,.046],[.12,.12]],H.steel,6,0,"top").scale(1,1,1.85),s=Wt([[.075,-.065],[.14,0]],H.lens,6,0,"both").scale(1,1,1.55);return[a,s].map(r=>r.scale(o,o,o).translate(0,e,t))}function C3(e,t,o=1,a=!0){const s=Wt([[.16,0],[.215,.045],[.21,.105],[.145,.17],[.05,.185]],H.steel,10).scale(.94,1,1.82),r=Wt([[.065,-.075],[.135,-.048],[.152,.004]],H.lens,10,a?5:0).scale(.94,1,1.46);return[s,r].map(n=>n.scale(o,o,o).translate(0,e+.035,t))}function Ml(e,t,o=!1){const a=e-.55,s=[...Ri(.235,H.galv),nt(.114,.069,a-.43,H.galv,0,.48,0,10,0,!0),yr([[0,a-.03,0],[0,a+.19,.14],[0,e+.08,t*.61],[0,e+.09,t-.12]],.054,H.galv,5,7)];return o?[...s,$t(Mo(.38,.12,.034),.82,H.steel,0,e+.075,t),Z(.31,.035,.62,H.lens,0,e+.002,t,0,5),...[-.19,0,.19].map(r=>Z(.38,.021,.035,H.dark,0,e+.135,t+r))]:[...s,...C3(e,t)]}function D3(){return[...Ri(.16,H.dark),nt(.073,.046,4.42,H.dark,0,.49,0,8,0,!0),Wt([[.05,4.86],[.13,4.94],[.15,4.98]],H.dark,6),nt(.123,.19,.36,H.lens,0,5.15-.18,0,6,5),...Array.from({length:6},(t,o)=>{const a=o*Math.PI/3,s=Math.sin(a),r=Math.cos(a);return dt([s*.124,4.97,r*.124],[s*.19,5.33,r*.19],.014,H.dark,4)}),Wt([[.219,5.328],[.228,5.356],[.083,5.495],[.035,5.51],[.016,5.56]],H.dark,6)]}function E3(){const e=[nt(.31,.295,1.12,H.concrete,0,-.36,0,12),Z(.28,.045,.28,H.steel,0,.783,0),Z(.16,7.13,.16,H.dark,0,4.356,0),Z(.077,.24,.013,H.steel,0,1.08,.081),Z(1.63,.095,.093,H.dark,0,7.916,0)];for(const t of[-.78,.78])e.push($t(Mo(.44,.15,.03),.55,H.dark,t,7.89,0),Z(.36,.035,.45,H.lens,t,7.81,0,0,5),...[-.13,0,.13].map(o=>Z(.39,.023,.025,H.steel,t,7.974,o)));return e}function T3(){const e=[...Ri(.32,H.galv),nt(.19,.116,15.25,H.galv,0,.47,0,10,0,!0),Z(3.14,.13,.16,H.steel,0,15.64,0)];for(const t of[-1.21,-.61,0,.61,1.21])e.push(dt([t,15.64,0],[t,15.81,.045],.046,H.iron,5),It(Z(.52,.41,.18,H.dark),t,15.838,.114,.41,t*.1),It(Z(.445,.325,.015,H.lens,0,0,.094,0,5),t,15.838,.114,.41,t*.1));return e}function k3(){const e=[[0,5.73,.101],[.13,5.944,.09],[.34,5.97,.078],[.68,6.01,.06],[1,5.98,.047]],t=new Ht(1,1,1,7,e.length-1,!0).rotateZ(Math.PI/2),o=t.attributes.position;for(let s=0;s<o.count;s++){const[r,n,i]=e[Math.round((.5-o.getX(s))*(e.length-1))];o.setXYZ(s,-r,n+o.getY(s)*i,o.getZ(s)*i)}t.computeVertexNormals();const a=ao(t,H.galv,9);return[...Ri(.29,H.galv,!0),nt(.153,.095,5.66,H.galv,0,.47,0,10,0,!0),a,nt(.13,.128,.25,H.steel,0,5.61,0,8),q0(1.05,.205,4.51).translate(-.52,0,.115),dt([0,5.99,0],[0,6.74,.7],.046,H.galv,6),dt([0,6.74,.7],[0,6.85,1.34],.04,H.galv,6),...g2(6.79,1.38,.79),Z(.43,.45,.26,H.dark,.2,2.94,.13),Ms(.355,.365,21,.2,2.94,.265),Z(.43,.045,.18,H.black,.2,3.167,.31),Z(.12,.23,.065,H.yellow,0,1.06,.15),oa(.036,H.edge,0,1.045,.185),Z(.4,.83,.27,H.steel,-.12,1.8,-.16),Z(.35,.74,.02,H.galv,-.12,1.8,-.306)]}function R3(){const e=[$t(Mo(.635,1.345,.082),.026,"#353c3b",0,0,-.11),$t(Mo(.372,1.108,.053),.245,"#67552d"),dt([0,.5,0],[0,.72,0],.047,H.steel,6),Z(.15,.07,.14,H.galv,0,.696,0)];for(const[t,o]of[[.35,1],[0,2],[-.35,3]]){e.push(oa(.162,H.black,0,t,.125,12),oa(.14,"#252b2b",0,t,.135,14,o));const a=new Ht(.159,.164,1,7,1,!0,Math.PI*.37,Math.PI*1.26).rotateX(Math.PI/2),s=a.attributes.position;for(let i=0;i<s.count;i++)s.setZ(i,s.getZ(i)>0?.115+.18*(s.getY(i)/.164+1)*.5:0);a.computeVertexNormals();const r=ao(a,H.black),n=r.clone().scale(-1,1,1);e.push(r.translate(0,t,.131),n.translate(0,t,.131))}return e}function B3(){const e=[nt(.174,.103,10.62,H.wood,0,-.52,0,9),Z(2.52,.14,.145,"#806446",0,9.105,0),...[-1,1].map(t=>dt([0,8.53,.04],[t*.83,9.1,.045],.022,H.steel,4)),Wt([[.194,7.47],[.222,7.5],[.216,8.17],[.237,8.2],[.225,8.24]],"#9fa69d",7,0,"top").translate(.32,0,0),Z(.18,.55,.1,H.steel,.15,7.87,0),nt(.04,.032,.16,H.iron,.32,8.23,0,6),dt([-.13,-.2,0],[-.13,7.52,0],.028,H.steel,5),dt([0,8.7,0],[.1,-.17,-2.03],.011,H.steel,4),dt([.072,2.18,-1.5],[.1,.14,-1.96],.025,"#c6a854",5),yr([[0,7.06,0],[-.25,7.32,0],[-.9,7.57,0],[-1.25,7.58,0]],.037,H.galv,4,5),...g2(7.52,0,.64).map(t=>t.rotateY(-Math.PI/2).translate(-1.31,0,0))];for(const t of[-1.1,-.45,.45,1.1])e.push(Wt([[.044,9.17],[.067,9.215],[.041,9.242],[.051,9.266],[.037,9.303]],"#8a9c90",4,0,"top").translate(t,0,0));return e}function I3(){const e=[];for(const t of[-1,1])for(const o of[-1,1])e.push(Z(.42,.56,.42,H.concrete,t*2.4,-.14,o*2.4),dt([t*2.4,.08,o*2.4],[t*.34,27,o*.34],.11,H.galv,5));for(const[t,o]of[[.1,5],[5,10],[10,15],[15,20],[20,25]]){const a=2.4-2.06*t/27,s=2.4-2.06*o/27;for(const[r,n,i,l]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])e.push(dt([r*a,t,n*a],[i*s,o,l*s],.068,H.galv,4))}for(const[t,o]of[[21,5.5],[25,4]]){e.push(Z(o*2,.16,.2,H.galv,0,t,0));for(const a of[-1,1])e.push(dt([a*.64,t-1.56,0],[a*o,t,0],.084,H.galv,4),nt(.094,.08,.63,H.iron,a*(o-.12),t-.64,0,6))}return e}function P3(e){return{"lamp.street":e(Ml(8.75,2.2),420),"lamp.highway":e(Ml(11.9,3,!0),520),"lamp.residential":e(D3(),260),"lamp.lot":e(E3(),380),"lamp.flood":e(T3(),600),"signal.mast":e(k3(),420),"signal.head":e(R3(),420),"pole.utility":e(B3(),430),pylon:e(I3(),1200)}}function z3(){const e="#ad362b",t="#9d392d",o=[Wt([[.147,-.18],[.147,.054],[.113,.074],[.106,.483],[.143,.505],[.143,.538],[.109,.563],[.085,.637],[.044,.661]],e,6,0,"top"),Wt([[.034,.662],[.034,.709]],H.iron,5,0,"top")];for(const[a,s,r,n]of[[1,0,.058,.39],[-1,0,.058,.39],[0,1,.083,.335]]){const i=Wt([[r*.84,.073],[r*1.08,.159],[r*1.08,.189]],t,5,0,"top"),l=Wt([[r*.43,.188],[r*.43,.22]],H.iron,5,0,"top");for(const c of[i,l])o.push(It(c.rotateX(Math.PI/2).rotateY(Math.atan2(a,s)),0,n,0))}return o}function L3(){const e=[];for(const t of[-.63,.63])e.push(Z(.115,.19,.53,H.dark,t,-.062,-.045),dt([t,.03,.13],[t,.44,.095],.034,H.dark,5),dt([t,.035,-.24],[t,.9,-.345],.034,H.dark,5),Z(.07,.055,.46,H.dark,t,.415,-.055),yr([[t,.39,.13],[t,.64,.13],[t,.65,-.15],[t,.63,-.3]],.023,H.dark,4,4));for(const[t,o]of[-.2,-.074,.052,.178].entries())e.push(Z(1.65,.04,.114,t%2?"#855e40":"#98714e",0,.46,o));for(const[t,o]of[.625,.76,.895].entries())e.push(It(Z(1.65,.111,.04,t===1?"#936949":"#866145"),0,o,-.278-(o-.62)*.16,-.16));return e}function F3(){const e=[Wt([[.244,-.14],[.258,.07],[.231,.1],[.261,.86],[.285,.879],[.282,.94],[.175,.975],[.16,.95],[.145,.85]],H.dark,8,0,"top"),oa(.15,"#171d1d",0,0,0,8).rotateX(-Math.PI/2).translate(0,.887,0)];for(let t=0;t<8;t++){const o=t*Math.PI/4;e.push(Z(.023,.68,.029,"#596361",Math.sin(o)*.253,.48,Math.cos(o)*.253,o))}return e}function N3(){const e=[[-.113,0],[.113,0],[.113,.139],[.099,.184],[.063,.217],[0,.232],[-.063,.217],[-.099,.184],[-.113,.139]],t=$t(e,.48,"#414b4f",0,1.025,.052),o=$t(e.map(([r,n])=>[r*.94,n*.961]),.012,"#525d60",0,1.029,.299);function a(r,n){const i=r.attributes.uv;for(let l=0;l<i.count;l++)i.setX(l,n);return r}const s=[];for(const r of[-.065,.165]){const n=e.slice(2),i=new sa(1,1,n.length-1,1),l=i.attributes.position;for(let c=0;c<l.count;c++){const[f,h]=n[c%n.length];l.setXYZ(c,f*1.041,1.032+h,r+(c<n.length?.009:-.009))}i.computeVertexNormals(),s.push(a(ao(i,"#969f9e"),-9))}return[...s,a(Z(.092,1.25,.092,H.wood,0,.403,-.069),-6),a(Z(.115,.065,.49,H.wood,0,.997,.052),-6),a(dt([0,.79,-.07],[0,.984,.176],.034,H.wood,4),-6),a(Z(.198,.025,.017,H.black,0,1.241,.342),-8),a(oa(.014,H.edge,.087,1.179,.342,6),-8),a(t,-7),a(o,-7),a(Z(.069,.018,.024,H.edge,0,1.188,.312),-7),a(Z(.012,.08,.018,"#ad4033",.119,1.151,.133),-10),a(Z(.014,.034,.068,"#bf4132",.12,1.18,.155),-10)]}function O3(){const e=[];for(const o of[-1.6,1.6])for(const a of[-.6,.6])e.push(Z(.16,.59,.16,H.steel,o,-.255,a),Z(.066,2.41,.066,H.dark,o,1.226,a));for(const o of[-1.59,1.59])e.push(Z(.021,.026,1.12,H.glass,o,2.21,0),Z(.021,.035,1.12,H.glass,o,.31,0),Z(.016,.045,1.12,"#a2bdba",o,1.36,0),Z(.012,.017,1.12,H.glass,o,1.43,0));for(const o of[.31,1.36,1.43,2.21])e.push(Z(3.13,o===1.36?.047:.027,.017,H.glass,0,o,-.6));e.push(Z(.05,2.13,.05,H.dark,.51,1.25,-.6),Z(.71,1.06,.09,H.steel,1.04,1.47,-.575),Ms(.637,.97,20,1.04,1.47,-.527));for(const o of[-1.02,.26])e.push(Z(.09,.71,.11,H.dark,o,.16,-.3),Z(.1,.045,.44,H.dark,o,.44,-.3));for(const o of[-.44,-.295,-.15])e.push(Z(2.12,.045,.125,"#a58a69",-.37,.49,o));e.push(Z(2.12,.13,.04,"#9e8264",-.37,.79,-.5),...[-1.02,.26].map(o=>Z(.048,.36,.05,H.dark,o,.63,-.512)));const t=[[-.8,0],[.8,0],[.8,.073],[.46,.153],[0,.184],[-.46,.153],[-.8,.073]];return e.push(It($t(t,3.5,"#586666"),0,2.4,0,0,Math.PI/2),Z(3.55,.067,.074,H.dark,0,2.426,.8),Z(3.55,.067,.074,H.dark,0,2.426,-.8)),e}function H3(){const e=[Z(.44,.32,.46,H.concrete,0,-.1,0),Z(.16,.78,.21,H.steel,0,.43,0),Z(1.13,.87,.43,"#9d9d8b",0,1.17,0),Z(1.19,.056,.48,"#777e71",0,1.631,0)];for(const t of[-.361,0,.361])for(const o of[.9,1.17,1.44])e.push(Z(.349,.253,.014,"#b9b9a7",t,o,.219),oa(.014,H.dark,t+.12,o,.229,5));return e}function U3(){return[Z(.42,.3,.36,H.iron,0,-.1,0),Z(.355,.52,.32,"#a94f32",0,.31,0),Z(.48,.54,.37,"#b15434",0,.82,0),It(Z(.52,.048,.43,"#933d27"),0,1.106,0,-.07),Z(.381,.386,.034,"#514c43",0,.847,.185),Z(.313,.324,.013,"#d9d3b9",0,.847,.209),Z(.26,.046,.008,H.iron,0,.951,.219),...[-.075,.065].map(e=>Z(.113,.127,.009,"#8c9085",e,.831,.219)),Z(.247,.027,.037,H.edge,0,.607,.202)]}function G3(){return[$t([[-.19,.12],[.19,.12],[.24,.81],[-.24,.81]],.47,"#3d584c"),It(Z(.51,.065,.53,"#374b42"),0,.83,0,-.05),Z(.32,.035,.07,H.black,0,.811,-.27),...[-.195,.195].map(t=>dt([t-.037,.115,-.165],[t+.037,.115,-.165],.115,H.rubber,9,.115,!1)),...[-.13,0,.13].map(t=>Z(.015,.45,.018,"#50695a",t,.48,.239)),Z(.34,.33,.085,"#384e43",0,-.02,.17)]}function W3(){return[nt(.1,.09,.25,H.concrete,0,-.22,0,8),nt(.052,.042,1.16,H.galv,0,.027,0,8),$t(Mo(.235,.38,.058),.166,H.dark,0,1.31,0),$t(Mo(.222,.16,.049),.177,H.steel,0,1.445,0),Z(.143,.064,.012,"#9baea0",0,1.447,.093),Z(.078,.012,.01,H.black,0,1.333,.086),oa(.036,H.steel,.039,1.242,.087,8),Z(.035,.012,.009,H.dark,.039,1.242,.09)]}function Sl(e,t,o,a){const s=[Z(e+.14,.34,o+.15,H.concrete,0,-.09,0),Z(e,t,o,a,0,t/2+.065,0),Z(e+.036,.042,o+.044,a,0,t+.082,0)];for(const r of[-1,1])s.push(Z(e*.474,t*.9,.018,a,r*e*.243,t*.54,o/2+.01),Z(.022,t*.105,.024,H.iron,r*e*.054,t*.54,o/2+.025));for(let r=0;r<4;r++)s.push(Z(e*.27,.015,.023,H.iron,-e*.24,t*.32+r*.037,o/2+.025));return s}function Q3(){const e=[Wt([[.45,-.22],[.45,.06],[.54,.51],[.56,.54],[.56,.6],[.485,.6],[.484,.526]],"#a79c89",8),nt(.48,.48,.012,"#534d40",0,.522,0,8)];for(let t=0;t<7;t++){const o=t*2.4;e.push(It($t([[-.027,0],[.029,0],[.047,.15],[0,.25]],.008,"#687551"),Math.sin(o)*.2,.53,Math.cos(o)*.2,.43,o))}return e}function V3(){const e=[];for(const t of[-1,1])e.push(Z(1.28,.16,.095,H.iron,0,-.069,t*.59),Z(.095,.16,1.09,H.iron,t*.59,-.069,0));for(const t of[-.46,-.32,-.18,0,.18,.32,.46])if(Math.abs(t)>.25)e.push(Z(.075,.052,1.09,H.iron,t,-.014,0));else for(const o of[-.388,.388])e.push(Z(.075,.052,.31,H.iron,t,-.014,o));return e}function j3(e){const t=e(O3(),220),o=[ao(new sa(3.13,1.9),H.glass).translate(0,1.26,-.6)];for(const s of[-1.59,1.59])o.push(It(ao(new sa(1.13,1.9),H.glass),s,1.26,0,0,Math.PI/2));const a=e(o,220,!1,{},!0);return{hydrant:e(z3(),130),bench:e(L3(),140),bin:e(F3(),110),mailbox:e(N3(),110),shelter:{...t,parts:[t,a]},bikerack:e([yr([[-.35,-.14,0],[-.35,.53,0],[-.31,.74,0],[-.18,.81,0],[.18,.81,0],[.31,.74,0],[.35,.53,0],[.35,-.14,0]],.035,H.steel,12,6),...[-.35,.35].map(s=>nt(.092,.083,.17,H.galv,s,-.143,0,8))],90),"mailbox.cluster":e(H3(),120),newspaper:e(U3(),95),"bin.cart":e(G3(),105),"parking.meter":e(W3(),115),planter:e(Q3(),120),"tree.grate":e(V3(),80,!1),"utility.cabinet":e(Sl(.73,1.23,.46,"#a7ada7"),140),"utility.transformer":e([...Sl(1.32,.97,1.04,"#647563"),...[-.31,-.19,-.07,.05,.17].map(s=>Z(.068,.48,.043,"#586b57",.684,.41,s)),Z(.11,.115,.051,H.iron,.046,.62,.554)],160),"utility.cover":e([nt(.325,.325,.11,H.iron,0,-.105,0,16),nt(.295,.291,.009,"#686960",0,.005,0,16),...[-.15,-.075,0,.075,.15].map(s=>Z(.016,.004,.45-Math.abs(s)*.72,H.iron,s,.016,0))],80,!1)}}function q3(e){const t=(i,l,c,f,h,d)=>[Z(i+.055,l+.066,.115,H.dark,f,h,d-.059),Ms(i,l,c,f,h,d)],o=[];for(const i of[-1.22,1.22])o.push(dt([i,-.51,-2.39],[i,2.46,-2.39],.037,H.galv,4),It($t([[-2.39,.951],[2.24,.951],[2.365,.826],[2.365,-.51],[2.435,-.51],[2.435,.85],[2.27,1.021],[-2.39,1.021]],.055,H.galv),i,0,0,0,-Math.PI/2),dt([i,.47,-2.39],[i,.47,2.4],.027,H.galv,4));o.push(dt([-1.22,.98,2.38],[1.22,.98,2.38],.035,H.galv,4),dt([-1.22,2.46,-2.39],[1.22,2.46,-2.39],.035,H.galv,4),...t(1.5,.42,yo.corral,0,2.23,-2.32),Ms(1.5,.42,yo.corral,0,0,0).rotateY(Math.PI).translate(0,2.23,-2.442));const a=-.4,s=.49,r=[[-.41,.94],[.38,.855],[.3,.58],[-.32,.58]];for(const i of[-1,1]){const l=a+i*s/2,c=Ar(r,31,0,0,0);o.push(It(c,l,0,0,0,-Math.PI/2),It(Ar(r.map(([h,d])=>[-h,d]),31,0,0,0),l,0,0,0,Math.PI/2));const f=[[-.42,.085],[.34,.085],[.34,.13],[-.33,.13],[-.175,.603],[-.228,.603]];o.push(It($t(f,.033,H.steel),l,0,0,0,-Math.PI/2));for(const h of[-.39,.32])o.push(It(Wt([[.078,0],[.078,.041]],H.rubber,5,0,"top"),l,.075,h,0,0,-i*Math.PI/2))}for(const[i,l,c]of[[-.41,.94,-.32],[.38,.855,.3]]){const f=Ms(s,l-.58,31,0,0,0),h=f.attributes.position;for(let d=0;d<h.count;d++)h.getY(d)<0&&h.setZ(d,c-i);f.computeVertexNormals(),o.push(f.clone().scale(-1,1,1).translate(a,(l+.58)/2,i),f.translate(a,(l+.58)/2,i))}o.push(dt([a-.28,.94,-.41],[a+.28,.94,-.41],.028,H.red,4,.028,!0));const n=It($t([[-.115,-.23],[.115,-.23],[.115,.055],[.073,.145],[-.073,.145],[-.115,.055]],1.83,"#b5b2a6"),0,0,0,0,Math.PI/2);return{"lot.accessible":e([j0(1.92,!0),Z(.31,.46,.017,H.galv,0,1.75,.006),Ms(.31,.46,yo.accessible,0,1.75,.016),Wt([[.094,-.22],[.094,.82],[.088,.866],[.051,.89]],H.yellow,8).translate(0,0,-.03)],120),"lot.stop":e([n,...[-.68,.68].map(i=>nt(.019,.019,.009,H.iron,i,.145,0,6)),...[-.46,.46].map(i=>It(Z(.24,.009,.057,"#d5ba71"),i,.103,.094,1.13))],95,!1),"lot.corral":e(o,170),"lot.menu":e([Z(2.62,.42,.58,H.concrete,0,-.12,-.1),...[-.95,.95].map(i=>Z(.13,1.05,.14,H.dark,i,.58,-.1)),...[-.88,0,.88].flatMap((i,l)=>t(.79,1.33,l===2?yo.special:yo.menu,i,1.66,.02)),Z(2.76,.075,.46,H.dark,0,2.385,-.025),Z(2.61,.091,.12,H.steel,0,1.18,-.164)],190),"lot.speaker":e([Z(.49,.27,.43,H.concrete,0,-.075,0),Z(.3,1.3,.23,H.dark,0,.71,0),It(Z(.352,.052,.3,H.black),0,1.39,0,-.09),Z(.24,.32,.018,"#606a6c",0,1.12,.122),...[0,1,2,3,4].map(i=>Z(.177,.014,.013,H.black,0,1.03+i*.042,.137)),oa(.03,H.edge,.072,.854,.118,8),Z(.151,.08,.016,"#6f8a89",0,.723,.122)],120),"lot.clearance":e([nt(.135,.13,.42,H.concrete,0,-.3,0),nt(.082,.07,3,H.yellow,0,.095,0),dt([0,3.02,0],[2.9,3.02,0],.055,H.yellow,8,.048,!1),dt([0,2.64,0],[.57,3.02,0],.03,H.yellow,5),...[.7,2.2].map(i=>dt([i,3,0],[i,2.82,0],.011,H.iron,4)),...t(2,.18,yo.clearance,1.45,2.735,.042)],170),"lot.air":e([Z(1.08,.39,.71,H.concrete,0,-.113,0),Z(.6,1.32,.41,"#a3aba9",0,.756,0),Z(.65,.106,.46,H.red,0,1.468,0),Ms(.445,.4,yo.air,0,1.19,.208),oa(.082,H.edge,0,.802,.207,10),oa(.062,"#344545",0,.802,.209,10),yr([[.29,.96,.08],[.48,.76,.17],[.47,.31,.2],[.34,.29,.2],[.31,.76,.16]],.024,H.black,7,5),yr([[-.29,1,.08],[-.47,.72,.18],[-.48,.27,.2],[-.35,.28,.2],[-.31,.72,.15]],.031,H.rubber,7,5)],130),"lot.bollard":e([nt(.134,.127,.26,H.concrete,0,-.22,0,10),Wt([[.086,.037],[.086,.98],[.077,1.026],[.04,1.049]],H.yellow,10),nt(.087,.087,.055,"#eee2ac",0,.84,0,10,0,!0)],130)}}function Yv(){const e=x3(),t=new Uo({vertexColors:!0,roughness:.55,metalness:.15});t.onBeforeCompile=r=>{r.uniforms.atlas={value:e},r.uniforms.clock=o,r.uniforms.uNight=Ye.uNight,r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
varying vec2 vSheet;varying vec2 vKind;varying vec2 vOptic;attribute vec2 aVariant;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        if (uv.x == -1. && uv.y == 9.) transformed.x *= aVariant.x;
        if (uv.x <= -6.) {
          float slot = aVariant.x;
          if ((uv.x == -7. || uv.x == -9. || uv.x == -10.) && slot > .5) {
            float crown = max(0.,position.y-1.16);
            if (slot < 1.5) {
              transformed.x *= 1.16;
              transformed.y -= crown*.48;
            } else {
              transformed.x *= 1.22;
              transformed.y += smoothstep(1.025,1.15,position.y)*.075-smoothstep(.008,.068,crown)*.052;
              transformed.z *= 1.12;
            }
          }
          if ((uv.x == -9. && (slot < .5 || slot > 1.5)) || (uv.x == -8. && slot < 1.5)) transformed = vec3(0.,1.13,0.);
        }`).replace("#include <color_vertex>",`#include <color_vertex>
        if (uv.x == -7. && aVariant.x > .5)
          vColor.rgb *= aVariant.x < 1.5 ? vec3(2.35,2.24,2.02) : vec3(.52,.78,.74);
        if (uv.x == -6. && aVariant.x > 1.5) vColor.rgb *= vec3(.48,1.11,2.47);`).replace("#include <uv_vertex>",`#include <uv_vertex>
        vSheet=uv;vKind=aVariant;vOptic=vec2(position.x,position.y-(2.-uv.y)*.35);
        // The worker sends mph; the atlas stores the normal road speeds first.
        if (uv.x >= .5 && uv.x < .75 && uv.y >= 0. && uv.y < .125 && aVariant.x>0.) {
          float mph=clamp(floor(aVariant.x/5.+.5)*5.,10.,85.);
          float cell=mph<25.?22.+(mph-10.)/5.:mph<=55.?1.+(mph-25.)/5.:25.+(mph-60.)/5.;
          vSheet=vec2((mod(cell,4.)+fract(uv.x*4.))*.25,(floor(cell/4.)+fract(uv.y*8.))*.125);
        }`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
varying vec2 vSheet;varying vec2 vKind;varying vec2 vOptic;uniform sampler2D atlas;uniform float clock;uniform float uNight;`).replace("#include <color_fragment>",`#include <color_fragment>
        if (abs(vSheet.x+3.)<.05) {
          vec2 punch=vec2(vSheet.x+3.,mod(vSheet.y+.0127,.0254)-.0127);
          float hole=.0048*(1.-smoothstep(.006,.016,fwidth(vSheet.y)));
          if (length(punch)<hole) discard;
        }
        if (vSheet.x>=0.) {
          vec4 ink=texture2D(atlas,vSheet);
          if (vSheet.x>.75 && vSheet.y>.875 && ink.a<.38) discard;
          diffuseColor.rgb=ink.rgb;
        }`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        if (vSheet.x > -1.5 && vSheet.x < -.5 && vSheet.y>.5 && vSheet.y<4.) {
          // Signal lamps: 1 red, 2 amber, 3 green. Same clock as game/traffic/signals.js.
          float s=mod(clock+vKind.y+vKind.x*21.2,42.4);
          float state=s<16.?3.:s<19.6?2.:1.;
          float lit=abs(vSheet.y-state)<.25?1.:.06;
          vec3 hue=vSheet.y<1.5?vec3(1.,.05,.03):vSheet.y<2.5?vec3(1.,.55,.04):vec3(.06,1.,.45);
          float radial=length(vOptic)/.14;
          vec2 dots=fract(vOptic/.016+.5)-.5;
          float cells=mix(1.,1.-smoothstep(.20,.46,length(dots)),1.-smoothstep(.005,.013,fwidth(vOptic.x)));
          float optic=(1.-.38*smoothstep(.62,1.,radial))*(.79+.21*cells);
          diffuseColor.rgb=hue*(.055+.045*optic);
          totalEmissiveRadiance+=hue*lit*2.4*optic;
        }
        // 5: lamp lenses, lit after dark. Boards in the fourth row of the sheet are lit from within.
        if (vSheet.x > -1.5 && vSheet.x < -.5 && vSheet.y>4.5 && vSheet.y<5.5) totalEmissiveRadiance+=vec3(1.,.86,.66)*uNight*3.2;
        if (vSheet.x>=0. && vSheet.x<.5 && vSheet.y>.375 && vSheet.y<.5) totalEmissiveRadiance+=diffuseColor.rgb*(.06+uNight*.75);`)},t.customProgramCacheKey=()=>"props";const o={value:0},a=new Map;function s(r,n,i=!0,l={},c=!1){const f=c?"glass":n;if(!a.has(f)){const h=t.clone();h.onBeforeCompile=t.onBeforeCompile,h.customProgramCacheKey=t.customProgramCacheKey,c&&Object.assign(h,{transparent:!0,opacity:.23,depthWrite:!1,side:ht,forceSinglePass:!0,roughness:.18,metalness:.03}),a.set(f,Sn(c?h:Ho(h,"thing"),n))}return{geometry:ki(r),material:a.get(f),range:n,castShadow:i,...l}}return{kinds:{...S3(s),...P3(s),...j3(s),...q3(s),wire:s(Fn(),300,!1,{wire:!0}),"wire.contact":s(Fn([0],.06,.011),300,!1,{wire:!0}),"wire.trolley":s(Fn([-.3,.3],.06,.011),300,!1,{wire:!0}),"wire.span":s(Fn([0],.22,.009),300,!1,{wire:!0}),"pole.catenary":s(Y3(),430)},clock:o}}function Y3(){return[nt(.13,.09,8.3,H.dark,0,0,0,8),nt(.2,.2,.5,H.dark,0,0,0,8),nt(.1,.06,.2,H.dark,0,8.3,0,6),Z(.1,.1,.5,H.steel,0,7.35,.25)]}function Fn(e=[-1.1,-.45,1.1],t=.75,o=.014){const a=[];for(const s of e){const r=[];for(let n=0;n<=8;n++){const i=n/8;r.push([s,-t*4*i*(1-i),i])}for(let n=0;n<8;n++){const i=r[n],l=r[n+1],c=new lt;c.setAttribute("position",new Oe(new Float32Array([i[0],i[1]+o,i[2],i[0],i[1]-o,i[2],l[0],l[1]-o,l[2],i[0],i[1]+o,i[2],l[0],l[1]-o,l[2],l[0],l[1]+o,l[2],i[0],i[1]+o,i[2],l[0],l[1]-o,l[2],i[0],i[1]-o,i[2],i[0],i[1]+o,i[2],l[0],l[1]+o,l[2],l[0],l[1]-o,l[2]]),3)),c.setAttribute("normal",new Oe(new Float32Array(36).map((f,h)=>h%3===1?1:0),3)),a.push(ao(c,H.black))}}return a}const K3=`
float bHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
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
`,X3=`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
`,Z3=`vWPos=(modelMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*objectNormal);
vTone=color*color;
`;let Da=null;function J3(){if(Da)return Da;const e=new Uint8Array(256*256);let t=2654435769;for(let o=0;o<e.length;o++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825)+1831565813|0,e[o]=(t^t>>>15)>>>0&255;return Da=new rs(e,256,256,br),Da.wrapS=Da.wrapT=gr,Da.magFilter=Da.minFilter=$e,Da.needsUpdate=!0,Da}function cs(e,{vertexPars:t="",vertexMain:o="",pars:a="",surface:s,afterLights:r="",options:n={},uniforms:i={}}){const l=new Uo({vertexColors:!0,roughness:1,metalness:0,...n});l.name=e,l.onBeforeCompile=f=>{Object.assign(f.uniforms,i,{uBldgNoise:{value:J3()}}),f.vertexShader=f.vertexShader.replace("#include <common>",`#include <common>
`+X3+t).replace("#include <color_vertex>","").replace("#include <color_pars_vertex>","").replace("#include <begin_vertex>",`#include <begin_vertex>
`+Z3+o),f.fragmentShader=f.fragmentShader.replace("#include <color_pars_fragment>",`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
${K3}`).replace("#include <lights_pars_begin>",`#include <lights_pars_begin>
${a}`).replace("#include <color_fragment>",`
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
${r}`)},Ho(l,e==="roof"||e==="far"?"roof":/^(trim|detail|prop)/.test(e)?"thing":"wall");const c="bldg-"+e+"-7";return l.customProgramCacheKey=()=>c,l}const v2=`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`,_3=`
varying vec2 vUV2;
varying vec2 vWallA;
// Masonry cell: x id, returns (mortar coverage, cell id.xy, shade)
vec4 masonry(vec2 p,vec2 size,float joint,vec2 fw) {
  float row=floor(p.y/size.y);
  vec2 q=vec2(p.x+size.x*.5*mod(row,2.),p.y)/size;
  vec2 id=floor(q),f=q-id;
  vec2 t=joint/size;
  float mx=bLine(q.x,t.x,fw.x*1.7/size.x),my=bLine(q.y,t.y,fw.y*1.7/size.y);
  return vec4(1.-(1.-mx)*(1.-my),id,0.);
}
vec2 masonryBevel(vec2 p,vec2 size,float joint) {
  float row=floor(p.y/size.y);
  vec2 f=fract(vec2(p.x+size.x*.5*mod(row,2.),p.y)/size)*size;
  vec2 d=min(f,size-f),s=sign(f-size*.5);
  return s*smoothstep(joint*1.1,joint*.35,d);
}
`,$3=`
{
  float pk=floor(vWallA.y+.5),code=floor(pk/256.),seed=(pk-code*256.)/255.;
  vec2 p=vUV2;
  vec2 fw=max(fwidth(p),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Joints are about a centimetre: their bevels vanish before they are thinner than a pixel.
  float joint=1.-smoothstep(.003,.0095,px);
  vec3 base=vTone;
  float large=bNoise(p*.23+seed*57.)*.6+(px<.25?bNoise(p*.9+seed*31.):.5)*.4;
  float fine=px<.03?bNoise(p*38.):.5;
  float tone=1.+(large-.5)*.08;
  gRough=.82;
  if (code<.5) {                                   // lap siding
    float e=seed<.45?.115:seed<.8?.15:.19;
    float y=p.y/e,f=fract(y),w=fw.y/e,keep=1.-smoothstep(.14,.45,w);
    float row=floor(y);
    float shadow=bStripe(y,.85,.985,w);
    tone*=1.-shadow*.42;
    tone*=1.+(bHash(vec2(row,seed*91.))-.5)*.035*keep;
    // Butt joints every few metres, staggered by course.
    float jx=(p.x+bHash(vec2(row,seed*17.))*3.66)/3.66;
    tone*=1.-bLine(jx,.0009,fw.x/3.66)*.22*keep*(1.-smoothstep(.004,.02,fw.x));
    gNm.y=keep*(.09-shadow*.3);
    tone*=1.+(fine-.5)*.03+(px<.02?(bNoise(vec2(p.x*3.,p.y*90.))-.5)*.035:0.);
    gRough=.62;
  } else if (code<1.5) {                           // brick
    vec2 size=vec2(.213,.0762);
    vec4 m=masonry(p,size,.0105,fw);
    float keep=1.-smoothstep(.16,.5,fw.y/size.y),kx=1.-smoothstep(.13,.45,max(fw.x/size.x,fw.y/size.y));
    float h=bHash(m.yz+seed*13.),h2=bHash(m.yz*1.7+4.+seed*9.);
    vec3 brick=base*(1.+(h-.5)*.5*kx)*mix(vec3(1.),vec3(1.08,.95,.88),(h2-.5)*kx);
    brick*=mix(1.,.62,step(.93,h2)*kx);
    brick*=1.+(fine-.5)*.22;
    vec3 mortar=mix(vec3(.36,.34,.31),base,.3);
    diffuseColor.rgb=mix(brick*.94,mortar*(.92+.16*fine),m.x*.78);
    vec2 bev=masonryBevel(p,size,.0105);
    gNm.xy=bev*.5*joint+vec2(0.,(fine-.5)*.12*keep);
    tone*=1.-m.x*.12*keep;
    base=diffuseColor.rgb;
    gRough=.9;
  } else if (code<2.5) {                           // stucco
    float k1=1.-smoothstep(.008,.022,px),k2=1.-smoothstep(.004,.011,px);
    float n1=k1>0.?bNoise(p*47.):.5,n2=k2>0.?bNoise(p*104.):.5;
    tone*=1.+(large-.5)*.06+((n1-.5)*k1+(n2-.5)*k2)*.05;
    gNm.xy=vec2(n1-bNoise(p*47.+vec2(.4,0.)),n1-bNoise(p*47.+vec2(0.,.4)))*.3*k1+vec2(n2-.5,.5-n2)*.1*k2;
    gRough=.94;
  } else if (code<3.5) {                           // board and batten
    float e=.406,x=p.x/e,w=fw.x/e,keep=1.-smoothstep(.14,.45,w),f=fract(x);
    float bat=bBand(f,.43,.57,w);
    float edge=bBand(f,.57,.61,w)+bBand(f,.39,.43,w)*.35;
    tone*=1.-edge*.28*keep+bat*.03;
    gNm.x=keep*(bBand(f,.565,.59,w)-bBand(f,.41,.435,w))*.7;
    tone*=1.+(bHash(vec2(floor(x),seed*31.))-.5)*.03*keep;
    gRough=.68;
  } else if (code<4.5) {                           // ledge stone
    // Four course heights repeat, stones of differing length in each.
    float cy=fract(p.y/.56)*.56,base4=floor(p.y/.56)*4.;
    vec2 cr=cy<.1?vec2(0.,.1):cy<.27?vec2(.1,.17):cy<.4?vec2(.27,.13):vec2(.4,.16);
    float r0=base4+(cy<.1?0.:cy<.27?1.:cy<.4?2.:3.);
    vec2 size=vec2(.2+.22*bHash(vec2(r0,seed*7.)),cr.y);
    vec2 sp=vec2(p.x+bHash(vec2(r0,3.+seed))*3.,cy-cr.x);
    float qx=sp.x/size.x;
    vec4 m=vec4(1.-(1.-bLine(qx,.014/size.x,fw.x*1.7/size.x))*(1.-bLine(sp.y/size.y,.014/size.y,fw.y*1.7/size.y)),floor(qx),r0,0.);
    float h=bHash(m.yz+seed*3.),h2=bHash(m.yz*2.3+1.7),kx=1.-smoothstep(.16,.5,max(fw.x/size.x,fw.y/size.y)),keep=1.-smoothstep(.16,.5,fw.y/size.y);
    vec3 st=base*(1.+(h-.5)*.5*kx)*mix(vec3(.94,.98,1.06),vec3(1.1,1.,.86),mix(.5,h2,kx));
    st*=1.+((px<.04?bNoise(p*17.+m.yz*3.):.5)-.5)*.28;
    diffuseColor.rgb=mix(st,base*.5,m.x*.85);
    vec2 sf=vec2(fract(qx)*size.x,sp.y),sd=min(sf,size-sf);
    gNm.xy=sign(sf-size*.5)*smoothstep(.022,.006,sd)*.6*joint+((px<.04?vec2(bNoise(p*14.),bNoise(p*14.+7.)):vec2(.5))-.5)*.4;
    base=diffuseColor.rgb;
    gRough=.92;
  } else if (code<5.5) {                           // shakes
    float e=.178,y=p.y/e,row=floor(y),f=fract(y),w=fw.y/e,keep=1.-smoothstep(.14,.45,w);
    float x=(p.x+bHash(vec2(row,3.+seed*5.))*.7)/.16,id=floor(x),kx=1.-smoothstep(.16,.5,max(fw.x/.16,w));
    float h=bHash(vec2(id,row)+seed*23.);
    tone*=1.+(h-.5)*.16*kx;
    tone*=1.-bStripe(y,.84,.98,w)*.5;
    tone*=1.-bLine(x,.05,fw.x/.16)*.35*keep;
    gNm.y=.1*keep;
    gRough=.85;
  } else if (code<6.5) {                           // EIFS with reveals
    float n1=px<.04?bNoise(p*55.):.5;
    float ry=bLine(p.y/1.22+.06,.018/1.22,fw.y/1.22),rx=bLine(p.x/3.05,.018/3.05,fw.x/3.05);
    float r=max(ry,rx);
    tone*=(1.+(n1-.5)*.07)*(1.-r*.42);
    gNm.xy=vec2(n1-.5,.5-n1)*.2;
    gRough=.92;
  } else if (code<7.5) {                           // ribbed metal
    float x=p.x/.305,w=fw.x/.305,f=fract(x),keep=1.-smoothstep(.25,.7,w);
    float up=bBand(f,.06,.12,w),down=bBand(f,.26,.32,w);
    float minor=bBand(f,.5,.53,w)+bBand(f,.75,.78,w);
    gNm.x=keep*(down-up)*.75;
    tone*=1.-keep*(down*.1+minor*.07)-.015;
    float lap=bLine(p.y/6.1,.004,fw.y/6.1);
    tone*=1.-lap*.2;
    tone*=1.+(bNoise(vec2(p.x*.5,p.y*.1))-.5)*.05;
    gRough=.42;
  } else if (code<8.5) {                           // tilt-up concrete
    float jx=bLine(p.x/7.6,.02/7.6,fw.x/7.6),jy=bLine(p.y/2.9+.02,.02/2.9,fw.y/2.9);
    tone*=1.-jx*.55-jy*.2;
    tone*=1.+(bNoise(p*1.3+seed*9.)-.5)*.09+(fine-.5)*.04;
    gRough=.9;
  } else if (code<9.5) {                           // painted block
    vec2 size=vec2(.406,.203);
    vec4 m=masonry(p,size,.011,fw);
    float keep=1.-smoothstep(.25,.75,fw.y/size.y);
    tone*=1.-m.x*.22*keep-.02;
    tone*=1.+(bHash(m.yz)-.5)*.05*keep+(fine-.5)*.08;
    gNm.xy=masonryBevel(p,size,.013)*.4*joint;
    gRough=.88;
  } else if (code<10.5) {                          // cast concrete
    tone*=1.+(bNoise(p*2.1+seed*9.)-.5)*.14+(fine-.5)*.1;
    tone*=1.-bLine(p.x/2.44,.004,fw.x/2.44)*.2;
    gRough=.93;
  } else {                                         // fibre-cement panels
    vec2 size=vec2(1.22,2.44);
    vec2 q=p/size;
    float j=max(bLine(q.x+floor(q.y)*.5,.012/size.x,fw.x/size.x),bLine(q.y,.012/size.y,fw.y/size.y));
    tone*=1.-j*.5;
    tone*=1.+(bHash(floor(vec2(q.x+floor(q.y)*.5,q.y))+seed*5.)-.5)*.04;
    gRough=.6;
  }
  // Weather: rain streaks, splash above the foundation, soft shade tucked under the roof.
  float streak=bNoise(vec2(p.x*1.9,p.y*.11+seed*43.));
  tone*=1.-smoothstep(.6,.95,streak)*.05;
  tone*=1.-(1.-smoothstep(-.1,.55,p.y))*.07;
  float under=exp(-vWallA.x*2.6);
  gAO=1.-.5*under;
  tone*=1.-.1*under;
  diffuseColor.rgb=base*tone;
  gNm=normalize(gNm);
}
`,e4=e=>cs("wall",{uniforms:e,vertexPars:`attribute vec2 aWall;
varying vec2 vWallA;
varying vec2 vUV2;
`,vertexMain:`vWallA=aWall;vUV2=uv;
`,pars:_3,surface:$3}),t4=`
varying vec2 vUV2;
varying float vRoofA;
`,o4=`
{
  float pk=floor(vRoofA+.5),code=floor(pk/256.),seed=(pk-code*256.)/255.;
  vec2 p=vUV2;
  vec2 fw=max(fwidth(p),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Frame along the slope: gT across, gB up.
  float large=bNoise(p*.31+seed*61.)*.55+bNoise(p*1.3+seed*17.)*.45;
  float tone=1.+(large-.5)*.16;
  gRough=.92;
  if (code<.5) {                                   // laminated shingles
    float e=.143,y=p.y/e,row=floor(y),f=fract(y),w=fw.y/e,keep=1.-smoothstep(.12,.42,w);
    float x=(p.x+bHash(vec2(row,seed*37.))*.9)/.17,id=floor(x),kx=1.-smoothstep(.14,.45,max(fw.x/.17,w));
    float h=bHash(vec2(id,row)+seed*11.),tab=step(.45,bHash(vec2(id,row)*1.31+seed*7.));
    float k=keep*kx;
    tone*=1.+(h-.5)*.34*k;
    tone*=1.-tab*.1*k;
    // Shadow line where the course above ends, deeper under the laminated tabs.
    tone*=1.-bStripe(y,.86,.99,w)*mix(.36,.26+.2*tab,k);
    tone*=1.-bLine(x,.035,fw.x/.17)*.12*k;
    float grit=px<.012?bHash(floor(p*260.)):.5;
    tone*=1.+(grit-.5)*.3;
    gNm.y=-.03*keep;
    // Streaks that follow the water down.
    float run=bNoise(vec2(p.x*1.1+seed*9.,p.y*.07));
    tone*=1.-smoothstep(.55,.95,run)*.09;
    gRough=.95;
  } else if (code<1.5) {                           // barrel tile
    float per=.29,x=p.x/per,w=fw.x/per,keep=1.-smoothstep(.12,.42,w),f=fract(x);
    float cy=p.y/.36,row=floor(cy),g=fract(cy),ky=1.-smoothstep(.12,.45,max(fw.y/.36,w));
    float a=f*6.28318;
    float crown=.5+.5*cos(a);
    float h=bHash(vec2(floor(x),row)+seed*19.),k=keep*ky;
    tone*=1.+(h-.5)*.36*k;
    tone*=mix(.88,.68+.38*crown,keep);
    gNm.x=sin(a)*.62*keep;
    tone*=1.-bStripe(cy,.87,.99,fw.y/.36)*.45;
    diffuseColor.rgb=vTone*mix(vec3(1.),vec3(1.06,.97,.9),(bHash(vec2(floor(x)+9.,row))-.5)*k);
    gRough=.78;
  } else if (code<2.5) {                           // standing seam
    float per=.41,x=p.x/per,w=fw.x/per,keep=1.-smoothstep(.25,.7,w),f=fract(x);
    float rib=bBand(f,.46,.54,w);
    gNm.x=keep*(bBand(f,.53,.57,w)-bBand(f,.43,.47,w))*.8;
    tone*=1.-keep*bBand(f,.54,.62,w)*.25+rib*.04;
    gRough=.4;gMetal=.15;
  } else if (code<3.5) {                           // single-ply membrane
    float s=bLine(p.x/3.05+seed,.05/3.05,fw.x/3.05),s2=bLine(p.y/30.+seed,.05/30.,fw.y/30.);
    tone*=1.-max(s,s2)*.1;
    float pond=smoothstep(.56,.8,bNoise(p*.16+seed*91.)),dirt=bNoise(p*.55+seed*13.);
    diffuseColor.rgb=vTone*mix(vec3(1.),vec3(.86,.83,.78),pond*.6+dirt*.18);
    tone*=1.+((px<.2?bNoise(p*4.):.5)-.5)*.05;
    gRough=.75;
  } else {                                         // gravel on built-up roof
    float g=px<.03?bHash(floor(p*45.)):.5,g2=px<.3?bNoise(p*3.):.5;
    tone*=1.+(g-.5)*.5+(g2-.5)*.14;
    float pond=smoothstep(.55,.85,bNoise(p*.13+seed*71.));
    tone*=1.-pond*.16;
    gRough=.97;
  }
  diffuseColor.rgb=(code>.5 && code<1.5 || code>2.5 && code<3.5?diffuseColor.rgb:vTone)*tone;
  gNm=normalize(gNm);
}
`,a4=e=>cs("roof",{uniforms:e,options:{side:ht},vertexPars:`attribute float aRoof;
varying float vRoofA;
varying vec2 vUV2;
`,vertexMain:`vRoofA=aRoof;vUV2=uv;
`,pars:t4,surface:o4}),m2=`
vec3 glassOutside(vec3 ray,vec2 lateral,float elevation) {
  vec2 horizon=normalize(ray.xz+lateral+vec2(.00001));
  float crown=-.03+.085*bNoise(horizon*17.)+.027*bNoise(horizon*67.);
  float canopy=1.-smoothstep(crown-.012,crown+.012,ray.y+elevation);
  vec3 radiance=vec3(.12,.18,.23)*(1.-.98*uNight);
  #ifdef ENVMAP_TYPE_CUBE_UV
  radiance=textureCubeUV(envMap,envMapRotation*ray,.10).rgb*envMapIntensity;
  #endif
  return radiance*mix(vec3(1.),vec3(.24,.31,.26),canopy);
}
`,s4=`
varying vec2 vUV2;
varying vec4 vOpen;
varying vec2 vCase;
float roomCoverage;
${v2}
${m2}
// Bars of half width t centred on k equal divisions of [0,1].
float bars(float x,float n,float t,float w) {
  float q=x*n,s=(q-floor(q+.5))/n;
  return step(.5,q)*step(q,n-.5)*bBand(s,-t,t,w);
}
float rim(vec2 p,vec2 a,vec2 b,float t,float px) {
  float e=min(min(p.x-a.x,b.x-p.x),min(p.y-a.y,b.y-p.y));
  return step(0.,e)*(1.-clamp((e-t)/px+.5,0.,1.));
}
// Raised panel: returns bevel normal in xy and edge shade in z.
vec3 raised(vec2 p,vec2 a,vec2 b,float t,float px) {
  vec2 dl=p-a,dh=b-p;
  float e=min(min(dl.x,dl.y),min(dh.x,dh.y));
  if (e<0.) return vec3(0.);
  float k=1.-smoothstep(t*.6,t+px,e),edge=1.-smoothstep(0.,t*.35+px,e);
  vec2 n=e==dl.x?vec2(-1.,0.):e==dh.x?vec2(1.,0.):e==dl.y?vec2(0.,-1.):vec2(0.,1.);
  return vec3(n*k,edge);
}
`,r4=`
{
  roomCoverage=0.;
  float w=vOpen.x,h=vOpen.y,depth=vOpen.w;
  float pk=floor(vOpen.z+.5),code=floor(pk/256.),seedI=pk-code*256.,seed=seedI/255.;
  float style=mod(code,32.),muntin=floor(code/32.);
  float closeUp=1.-smoothstep(38.,96.,distance(vWPos,cameraPosition));
  bool windowStyle=style<5.5 || style==17.;
  bool entry=style==6. || style==7. || style==16.;
  vec2 p0=vUV2;
  float px=max(max(fwidth(p0.x),fwidth(p0.y)),1e-4);
  float out0=min(min(p0.x,w-p0.x),min(p0.y,h-p0.y));
  if (vCase.y>0. && out0<0.) {
    // Painted casing or masonry sill.
    float kind=floor(vCase.y*.5),pc=floor(vCase.x+.5);
    vec3 cc=vec3(floor(pc/65536.),floor(mod(pc,65536.)/256.),mod(pc,256.))/255.;
    float underHead=bBand(p0.y,h-.007,h+.014,px);
    float leg=min(abs(p0.x),abs(p0.x-w));
    diffuseColor.rgb=cc*cc*(.95+.08*bNoise(p0*2.))*(1.-.35*underHead-.23*bBand(leg,0.,.014,px));
    if (kind==0. && closeUp>0.) {
      float jamb=max(-p0.x,p0.x-w),width=vCase.y;
      float bead=bBand(jamb,width-.020,width-.013,px)*step(0.,p0.y)*step(p0.y,h);
      diffuseColor.rgb*=1.-.13*bead*closeUp;
    }
    gRough=kind<.5?.58:.92;
  } else {
  vec3 V=normalize(vWPos-cameraPosition);
  vec3 rd=vec3(dot(V,gT),dot(V,gB),dot(V,gN));
  rd.z=min(rd.z,-.04);
  vec3 frameTone=vTone;
  // Follow the ray into the reveal.
  float near=1.-smoothstep(.02,.12,px);
  float d=(depth+(windowStyle?.035:0.)*closeUp)*near;
  vec2 p=p0+rd.xy/(-rd.z)*d;
  bool jamb=d>1e-4 && (p.x<0. || p.y<0. || p.x>w || p.y>h);
  vec3 sun=sunLocal();
  float glass=0.;
  vec3 tone=frameTone;
  float rough=.5;
  vec2 nrm=vec2(0.),paneIndex=vec2(0.);
  float shade=1.;
  bool deepRoom=false,dark=false;
  if (jamb) {
    vec2 c=clamp(p,vec2(0.),vec2(w,h)),o=p-c;
    // How far along the reveal this is, for a soft inner shade.
    float t=abs(o.x)>abs(o.y)?(p0.x-c.x)/(abs(rd.x)/(-rd.z)*d+1e-4):(p0.y-c.y)/(abs(rd.y)/(-rd.z)*d+1e-4);
    vec3 side=abs(o.x)>abs(o.y)?vec3(-sign(o.x),0.,0.):vec3(0.,-sign(o.y),0.);
    gNm=normalize(side+vec3(0.,0.,.15));
    tone=frameTone*(side.y<-.5?.62:.9);
    gRough=.7;
    diffuseColor.rgb=tone;
    gAO=.75;
  } else {
    p=clamp(p,vec2(0.),vec2(w,h));
    vec2 q=p/vec2(w,h);
    float f=0.,fr=.045;
    vec2 wq=vec2(px)/vec2(w,h);
    float sashLine=0.;
    if (style<5.5 || style>16.5 && style<17.5) {                               // windows
      f=rim(p,vec2(0.),vec2(w,h),fr,px);
      float mun=0.,mx=2.,my=2.;
      float m2=.014;
      vec2 divisions=vec2(1.);
      if (style<.5) {                                            // double hung
        float mid=bBand(q.y,.5-.022/h,.5+.026/h,wq.y);
        f=max(f,mid);
        sashLine=bBand(q.y,.5-.05/h,.5-.022/h,wq.y)*.5;
        mx=w>.85?3.:2.;my=2.;
        divisions=muntin>.5?vec2(mx,4.):vec2(1.,2.);
        float half2=fract(q.y*2.);
        mun=max(bars(q.x,mx,m2/w,wq.x),1.-clamp((abs(half2-.5)*.5-m2/h)/wq.y+.5,0.,1.));
      } else if (style<1.5) {                                    // mulled pair
        f=max(f,bBand(q.x,.5-.05/w,.5+.05/w,wq.x));
        f=max(f,bBand(q.y,.5-.022/h,.5+.026/h,wq.y));
        sashLine=bBand(q.y,.5-.05/h,.5-.022/h,wq.y)*.5;
        divisions=muntin>.5?vec2(4.):vec2(2.);
        mun=max(bars(q.x,4.,m2/w,wq.x),1.-clamp((abs(fract(q.y*2.)-.5)*.5-m2/h)/wq.y+.5,0.,1.));
      } else if (style<2.5) {                                    // picture with flankers
        float a=.24;
        f=max(f,max(bBand(q.x,a-.045/w,a+.045/w,wq.x),bBand(q.x,1.-a-.045/w,1.-a+.045/w,wq.x)));
        float outer=step(q.x,a)+step(1.-a,q.x);
        f=max(f,outer*bBand(q.y,.5-.022/h,.5+.026/h,wq.y));
        float ax=q.x<a?q.x/a:q.x>1.-a?(q.x-1.+a)/a:(q.x-a)/(1.-2.*a);
        float nx=outer>.5?2.:4.,ow=outer>.5?a:1.-2.*a;
        paneIndex=vec2(q.x<a?0.:q.x>1.-a?8.:3.,0.);
        paneIndex+=floor(vec2(ax,q.y)*(muntin>.5?vec2(nx,4.):vec2(1.,outer>.5?2.:1.)));
        mun=max(bars(ax,nx,m2/(w*ow),wq.x/ow),outer>.5?1.-clamp((abs(fract(q.y*2.)-.5)*.5-m2/h)/wq.y+.5,0.,1.):bars(q.y,4.,m2/h,wq.y));
      } else if (style<3.5) {                                    // slider
        f=max(f,bBand(q.x,.5-.03/w,.5+.03/w,wq.x));
        sashLine=bBand(q.x,.5+.03/w,.5+.055/w,wq.x)*.5;
        divisions=muntin>.5?vec2(4.,2.):vec2(2.,1.);
        mun=max(bars(q.x,4.,m2/w,wq.x),bars(q.y,2.,m2/h,wq.y));
      } else if (style<4.5) {                                    // small fixed
        divisions=vec2(muntin>.5?2.:1.);
        mun=max(bars(q.x,2.,m2/w,wq.x),bars(q.y,2.,m2/h,wq.y));
      } else if (style<5.5) {                                    // patio slider
        f=max(f,rim(p,vec2(0.),vec2(w,h),.075,px));
        f=max(f,bBand(q.x,.5-.05/w,.5+.05/w,wq.x));
        divisions=vec2(2.,1.);
        mun=0.;
        deepRoom=true;
      } else {                                                   // casements
        f=max(f,bBand(q.x,.5-.055/w,.5+.055/w,wq.x));
        divisions=muntin>.5?vec2(4.,3.):vec2(2.,1.);
        mun=max(bars(q.x,4.,m2/w,wq.x),bars(q.y,3.,m2/h,wq.y));
      }
      paneIndex+=floor(q*divisions);
      // The inner sash sits behind its stop. Its bevel and the rubber glazing bead
      // follow the rail, including a narrow shadow below the meeting rail.
      float edgeDist=min(min(p.x,w-p.x),min(p.y,h-p.y));
      float sash=rim(p,vec2(0.),vec2(w,h),fr+.028,px);
      float bead=bBand(edgeDist,fr+.023,fr+.032,px);
      f=mix(f,max(f,sash),closeUp);
      glass=1.-max(f,muntin*mun*.95);
      tone*=1.-closeUp*(.17*bBand(edgeDist,fr-.004,fr+.007,px)+.48*bead);
      nrm.y+=closeUp*.32*bBand(p.y,.5*h-.025,.5*h-.012,px)*step(style,1.);
      shade=1.-sashLine*(1.-smoothstep(.01,.05,px));
      // Frame profile.
      float e=min(min(p.x,w-p.x),min(p.y,h-p.y));
      shade*=1.-.22*bBand(e,fr-.012,fr+.004,px)*(1.-glass);
    } else if (style<7.5 || style>15.5 && style<16.5) {          // entry doors
      vec2 a=vec2(0.),b=vec2(w,h);
      bool sideLight=style>15.5;
      if (sideLight) {
        float lite=min(.565,w*.365);
        float in0=step(w-lite,p.x);
        vec3 tr=vec3(.82);
        float g=in0*(1.-rim(p,vec2(w-lite,.0),vec2(w,h),.06,px))*step(.35,p.y);
        float transomBar=bBand(p.y,h-.32,h-.285,px);
        glass=g*(1.-transomBar);tone=mix(tone,tr,in0);
        float divider=bBand(p.x,w-lite-.032,w-lite+.006,px);
        glass*=1.-divider;
        tone=mix(tone,frameTone*.58,divider*closeUp);
        b.x=w-lite-.04;
      }
      if (p.x<b.x) {
        vec2 dq=(p-a)/(b-a);
        float dw=b.x-a.x;
        vec3 n3=vec3(0.);
        if (style<6.5 || sideLight) {
          // Six panels.
          for (int j=0;j<3;j++) for (int i=0;i<2;i++) {
            float y0=j==0?.12:j==1?.42:.80,y1=j==0?.37:j==1?.76:.93;
            vec2 pa=vec2(a.x+dw*(i==0?.13:.55),h*y0),pb=vec2(a.x+dw*(i==0?.45:.87),h*y1);
            n3+=raised(p,pa,pb,.03,px);
            n3-=raised(p,pa+.035,pb-.035,.014,px)*(.65*closeUp);
            shade*=1.-.16*closeUp*rim(p,pa+.028,pb-.028,.008,px);
          }
        } else {
          vec2 ga=vec2(a.x+dw*.17,h*.46),gb=vec2(b.x-dw*.17,h*.93);
          float g=step(ga.x,p.x)*step(p.x,gb.x)*step(ga.y,p.y)*step(p.y,gb.y);
          float rr=rim(p,ga,gb,.03,px);
          vec2 gq=(p-ga)/(gb-ga);
          if (seed<.5) paneIndex=floor(gq*3.);
          float mb=seed<.5?max(bars(gq.x,3.,.012/(gb.x-ga.x),px/(gb.x-ga.x)),bars(gq.y,3.,.012/(gb.y-ga.y),px/(gb.y-ga.y))):0.;
          glass=max(glass,g*(1.-rr)*(1.-mb));
          n3+=raised(p,vec2(a.x+dw*.15,h*.1),vec2(b.x-dw*.15,h*.38),.035,px);
        }
        // A moulded panel has a field, a recessed groove and a lit bevel.
        tone*=1.-.15*n3.z*closeUp;
        nrm=n3.xy*(.55+.35*closeUp)*near;
        shade*=1.-.28*n3.z*near;
      }
      // Subtle vertical grain in the stiles; horizontal grain on the rails.
      float onRail=1.-step(.065,min(abs(p.y-.79),abs(p.y-1.62)));
      vec2 grain=mix(p,p.yx,onRail)*vec2(170.,2.3);
      tone*=1.+closeUp*(bNoise(grain)-.5)*.065*(1.-smoothstep(.003,.012,px));
      // A glazed storm leaf in front of the painted door.
      if (style==6. && mod(seedI,3.)<1. && closeUp>0.) {
        vec2 face=p0;
        float metal=max(rim(face,vec2(0.),vec2(w,h),.044,px),
                        bBand(face.y,.76,.795,px));
        float sheen=.045+.09*pow(1.-clamp(-rd.z,0.,1.),2.);
        tone=mix(tone,vec3(.30,.39,.46),closeUp*sheen*(1.-metal));
        tone=mix(tone,mix(frameTone,vec3(.64,.63,.58),.56),metal*closeUp);
        #ifdef ENVMAP_TYPE_CUBE_UV
        vec3 skyRay=reflect(V,gN);
        gEmissive+=min(textureCubeUV(envMap,envMapRotation*skyRay,.18).rgb,vec3(2.))*envMapIntensity*sheen*closeUp*(1.-metal);
        #endif
        nrm*=1.-metal*closeUp;
      }
      float gap=rim(p,vec2(0.),vec2(w,h),.01,px);
      shade*=1.-.6*gap;
      rough=.42;
    } else if (style<9.5) {                                      // sectional garage door
      // Forms: 0 and 1 short raised panels, 2 long panels, 3 carriage boards, 4 flush with a column of lites.
      float form=muntin;
      if (vCase.y>0.) {
        float pc=floor(vCase.x+.5);
        vec3 cc=vec3(floor(pc/65536.),floor(mod(pc,65536.)/256.),mod(pc,256.))/255.;
        tone=mix(tone,cc*cc,.17*closeUp);
      }
      float rows=4.,y=q.y*rows,row=floor(y),fy=fract(y);
      float cols=form>1.5 && form<2.5?max(1.,floor(w/1.22+.5)):form>2.5 && form<3.5?max(2.,floor(w/1.2+.5)):max(2.,floor(w/.62+.5)),x=q.x*cols,fx=fract(x);
      vec2 cell=vec2(w/cols,h/rows),cp=vec2(fx,fy)*cell;
      float seam=bLine(y,.014/cell.y,px/cell.y);
      bool lites=style>8.5 && row>2.5 && form<3.5 || form>3.5 && p.x>.35 && p.x<.95;
      if (lites) {
        vec2 gl=form>3.5?vec2(p.x-.35,cp.y):cp,gc=form>3.5?vec2(.6,cell.y):cell;
        float g=step(.07,gl.x)*step(gl.x,gc.x-.07)*step(.1,gl.y)*step(gl.y,gc.y-.1);
        float r2=rim(gl,vec2(.07,.1),gc-vec2(.07,.1),.025,px);
        float gasket=rim(gl,vec2(.092,.122),gc-vec2(.092,.122),.013,px);
        float grid=form==3.?bBand(gl.x,gc.x*.5-.012,gc.x*.5+.012,px):0.;
        glass=g*(1.-max(r2,max(gasket,grid)*closeUp));
        tone=mix(tone,vec3(.056,.059,.06),gasket*closeUp);
        shade*=1.-.2*r2*near;
        paneIndex=vec2(floor(x),row);
        dark=true;
      } else if (form>3.5) {
        shade*=1.;
      } else if (form>2.5) {
        float bd=bLine(p.x/.14,.05,px/.14),brace=rim(cp,vec2(0.),cell,.07,px);
        shade*=1.-.3*bd*(1.-brace)*near-.06*brace;
      } else {
        vec3 n3=raised(cp,vec2(.06,.075),cell-vec2(.06,.075),.032,px);
        nrm=n3.xy*.5*near;
        shade*=1.-.22*n3.z*near;
      }
      shade*=1.-.55*seam*step(.4,y)*step(y,rows-.4);
      shade*=1.-.35*(1.-smoothstep(0.,.05,p.y));
      // Compressible jamb and bottom seal, and the recessed lift grip.
      float jambSeal=bBand(min(p.x,w-p.x),0.,.027,px);
      float bottom=bBand(p.y,0.,.036,px);
      vec2 handle=vec2(p.x-w*.5,p.y-h*.255);
      float grip=bBand(abs(handle.x),0.,.086,px)*bBand(abs(handle.y),0.,.022,px);
      float lowerLip=bBand(abs(handle.x),0.,.077,px)*bBand(handle.y,-.02,-.009,px);
      float gasket=max(max(jambSeal,bottom),grip);
      tone=mix(tone,mix(vec3(.036,.032,.029),vec3(.20),lowerLip),closeUp*gasket);
      rough=.45;
    } else if (style<10.5 || style>17.5) {                       // shopfront and lobby glazing
      float bay=max(1.,floor(w/1.45+.5)),x=q.x*bay;
      float t=.03;
      f=rim(p,vec2(0.),vec2(w,h),.05,px);
      f=max(f,bLine(x,t*2./(w/bay),px/(w/bay))*step(.5,x)*step(x,bay-.5));
      f=max(f,bBand(p.y,.0,.16,px));
      if (h>2.75) f=max(f,bBand(p.y,2.28,2.34,px));
      glass=1.-f;deepRoom=true;rough=.35;
    } else if (style<11.5) {                                     // hollow metal door
      shade*=1.-.5*rim(p,vec2(0.),vec2(w,h),.012,px);
      tone*=1.+.12*rim(p,vec2(.0),vec2(w,h),.06,px);
      float bar=step(.12,q.x)*step(q.x,.82)*bBand(p.y,.98,1.04,px);
      shade*=1.-.35*bar;
      rough=.5;
    } else if (style<12.5) {                                     // roll-up dock door
      float y=p.y/.076,k=1.-smoothstep(.3,.8,px/.076);
      nrm.y=cos(fract(y)*6.283)*.35*k;
      shade*=1.-.18*k*step(.75,fract(y));
      shade*=1.-.4*rim(p,vec2(0.),vec2(w,h),.03,px);
      rough=.5;
    } else if (style<13.5) {                                     // punched commercial window
      float n=max(1.,floor(w/1.3+.5));
      f=rim(p,vec2(0.),vec2(w,h),.05,px);
      f=max(f,bars(q.x,n,.025/w,wq.x));
      if (h>1.5) f=max(f,bBand(p.y,h*.28-.022,h*.28+.022,px));
      glass=1.-f;rough=.4;
    } else if (style<14.5) {                                     // glazed double entrance
      f=rim(p,vec2(0.),vec2(w,h),.07,px);
      f=max(f,bBand(q.x,.5-.06/w,.5+.06/w,wq.x));
      float dh=min(h-.1,2.25);
      f=max(f,bBand(p.y,dh,dh+.07,px));
      f=max(f,bBand(p.y,0.,.2,px));
      float pull=bBand(p.y,.85,1.25,px)*bBand(abs(p.x-w*.5),.09,.12,px);
      f=max(f,pull);
      glass=1.-f;deepRoom=true;rough=.35;
    } else {                                                     // louvers
      float y=p.y/.048,k=1.-smoothstep(.3,.8,px/.048);
      float fl=fract(y);
      float r2=rim(p,vec2(0.),vec2(w,h),.045,px);
      nrm.y=mix(.5,0.,r2)*k;
      shade*=1.-(1.-r2)*mix(.2,step(.6,fl)*.55,k);
      rough=.6;
    }
    // Reveal shadow of the wall on what lies behind it.
    if (depth>.015 && sun.z>.02) {
      vec2 s=p+sun.xy/sun.z*depth;
      float e=min(min(s.x,w-s.x),min(s.y,h-s.y));
      gSun=mix(clamp(e/max(px,.012)+.5,0.,1.),1.-.35*clamp(depth*2.5,0.,.5),1.-near);
    }
    float edge=min(min(p.x,w-p.x),h-p.y);
    gAO=1.-.35*(1.-smoothstep(0.,depth*1.6+.02,edge));
    diffuseColor.rgb=tone*shade;
    gRough=rough;
    gNm=normalize(vec3(nrm,1.));
    if (glass>.001) {
      // Room behind.
      // One room per pane, however wide: its corner names it, the same from everywhere.
      vec3 cq=vWPos-gT*vUV2.x-gB*vUV2.y;cq.xz=cq.xz*uAnchor.xy+uAnchor.zw;
      vec3 corner=floor(cq*2.+.5);
      float id=seedI+mod(corner.x*7.+corner.z*13.+corner.y*5.,977.);
      if (windowStyle || entry || dark) id=seedI+style*83.;
      float r1=bHash(vec2(id,3.1)),r2b=bHash(vec2(id,7.7)),r3=bHash(vec2(id,13.3));
      bool shop=style>9.5 && style<15. || style>17.5;
      float roomH=max(2.5,h+.6),floorY=shop || entry || style>4.5 && style<5.5?0.:-.85;
      vec3 lo=vec3(-.9-r1,floorY,-(shop?9.:3.6+2.*r3)),hi=vec3(w+.9+r2b,floorY+roomH,0.);
      bool deep=px<.07;
      vec3 ro=vec3(p,0.),rdir=rd+vec3(1e-5);
      vec3 t3=(mix(lo,hi,step(vec3(0.),rdir))-ro)/rdir;
      float th=min(min(t3.x,t3.y),t3.z);
      vec3 hit=ro+rdir*th;
      float fall=exp(hit.z*(shop?.12:.36));
      vec3 wallCol=mix(vec3(.62,.58,.5),vec3(.5,.55,.58),r2b);
      vec3 room=wallCol*.16;
      if (!deep && !(windowStyle || entry || dark)) {room=vec3(.07);fall=.6;}
      else if (th==t3.y) room=rdir.y>0.?vec3(.2):mix(vec3(.16,.11,.07),vec3(.13,.125,.12),r1);
      else if (th==t3.z) {
        // A dark suggestion of furniture against the back wall.
        float band=step(hit.y-floorY,.85+.5*step(.5,bHash(vec2(floor(hit.x*1.1),id))));
        room=mix(wallCol*.14,vec3(.07,.06,.055)*(.6+bHash(vec2(floor(hit.x*1.7),id+3.))),band);
        if (shop && style<10.5) {
          float shelf=step(.3,fract(hit.y*2.3))*step(hit.y,1.9)*(1.-smoothstep(.02,.09,px));
          vec2 it=vec2(floor(hit.x*5.1),floor(hit.y*2.3));
          room=mix(room,vec3(.06)+.1*bHash(it)+.04*vec3(bHash(it+5.),bHash(it+7.),bHash(it+9.)),shelf*.75);
        }
      }
      room*=.18+.82*fall;
      if (entry) {
        // See the edge of the hall opening through the lite. A jamb behind the
        // glass moves against the sash when the viewer crosses the doorstep.
        float inset=1.2+.6*r2b;
        vec2 hall=p+rd.xy/max(.04,-rd.z)*inset;
        vec2 jamb=vec2(abs(hall.x-(w*.54+.14*(r3-.5)))-.39,hall.y-2.03);
        float edge=max(jamb.x,jamb.y),aa=max(px,.009);
        float outside=smoothstep(-aa,aa,edge),casing=1.-smoothstep(.025-aa,.047+aa,abs(edge));
        vec3 foyer=mix(room*.40,vec3(.065,.054,.041),outside);
        room=mix(room,mix(foyer,vec3(.105,.080,.055),casing),smoothstep(.0,.3,th*(-rd.z)-inset));
      }
      if (dark) room=vec3(.012);
      // Blinds and curtains hang just inside.
      vec2 c=p+rd.xy/(-rd.z)*.07*near;
      float cover=0.;
      vec3 cloth=mix(vec3(.62,.6,.55),vec3(.52,.5,.46),r3);
      if (!shop && !dark && style>-.5 && (style<5.5 || style>16.5)) {
        if (r1<.42) {                                            // blinds
          float drop=.14+.66*r2b;
          float slat=bStripe(c.y/.035,.14,.82,px/.035);
          cover=smoothstep(-px,px,c.y-h*(1.-drop))*(.28+.72*slat);
        } else if (r1<.8) {                                      // drapes
          float side=.13+.16*r2b+.015*sin(c.y*3.);
          float fromEdge=min(c.x,w-c.x)/w;
          cover=1.-smoothstep(side-px/w,side+px/w,fromEdge);
          cloth*=.8+.22*sin(c.x*46.+sin(c.y*2.)*.8)*(1.-smoothstep(.01,.05,px));
          cloth*=mix(vec3(1.),vec3(.8,.84,.9),step(.6,r3));
        }
      }
      if (windowStyle || entry || dark) {
        // Transmitted room light and the reflected environment share the glass
        // interface. The sash receives the exterior sun and probe directly.
        roomCoverage=glass;
        if (glass>.999) gRough=.8;
        vec2 tilt=vec2(bHash(paneIndex+id),bHash(paneIndex+id+37.))-.5;
        vec2 bow=vec2(bNoise(p*1.2+id),bNoise(p*.9+id+31.))-.5;
        vec3 normal=normalize(gN+gT*(tilt.x*.012+bow.x*.008)+gB*(tilt.y*.012+bow.y*.008));
        float fresnel=.082+.85*pow(1.-clamp(-dot(V,normal),0.,1.),5.);
        vec3 radiance=glassOutside(reflect(V,normal),gT.xz*(p.x-w*.5)/18.,(p.y-h*.50)/18.);
        vec3 daylight=room*.58+vec3(.009,.013,.016)*(.65+.7*r2b);
        vec3 inside=mix(daylight,cloth*.30,cover)*(1.-.98*uNight);
        float occupied=dark ? 1.-step(1.,mod(seedI,8.)) : step(.57,bHash(vec2(id,21.)));
        vec3 warmth=mix(vec3(1.,.54,.26),vec3(1.,.82,.57),r2b);
        inside+=occupied*uNight*warmth*mix(.05+fall*.16+room*.66,cloth*.5,cover)*(dark?.48:1.);
        gEmissive+=glass*mix(inside,radiance,fresnel);
      } else {
        vec3 behind=mix(room,cloth*.42,cover);
        float lit=step(shop?.25:.62,bHash(vec2(id,21.)))*uNight;
        gEmissive+=glass*lit*mix(vec3(1.,.72,.42),vec3(1.,.9,.75),r2b)*(shop?.9:.55)*(.4+fall)*wallCol*(.45+4.*clamp(dot(room,vec3(.33)),0.,.22));
        diffuseColor.rgb=mix(diffuseColor.rgb,behind*vec3(.94,1.,.98),glass);
        gRough=mix(gRough,.06,step(.5,glass));
        gF0=mix(.04,.085,glass);
        vec2 wob=(deep?vec2(bNoise(p*1.7+id)-.5,bNoise(p*1.7+id+31.)-.5)*.012:vec2(0.))+(vec2(r1,r3)-.5)*.012;
        gNm=normalize(mix(gNm,vec3(wob*near,1.),glass));
      }
    }
  }
  }
}
`,n4=e=>cs("opening",{uniforms:e,options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-5},vertexPars:`attribute vec4 aOpen;
attribute vec2 aCase;
varying vec4 vOpen;
varying vec2 vCase;
varying vec2 vUV2;
`,vertexMain:`vOpen=aOpen;vCase=aCase;vUV2=uv;
`,pars:s4,surface:r4,afterLights:`float sashCoverage=1.-roomCoverage;
reflectedLight.directDiffuse*=sashCoverage;reflectedLight.directSpecular*=sashCoverage;
reflectedLight.indirectDiffuse*=sashCoverage;reflectedLight.indirectSpecular*=sashCoverage;`}),i4=`
varying vec2 vUV2;
varying vec4 vFac;
${v2}
`,l4=`
{
  float floorH=vFac.x,height=vFac.y,bay=vFac.z;
  float pk=floor(vFac.w+.5),code=floor(pk/256.),sid=pk-code*256.,seed=sid/255.;
  float clad=floor(code/16.),style=code-clad*16.;
  float u=vUV2.x,v=vUV2.y;
  vec2 st=vec2(u*bay,v);
  vec2 fw=max(fwidth(st),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Wall surface.
  vec3 wall=vTone;
  float large=bNoise(st*.11+seed*57.)*.6+bNoise(st*.5+seed*31.)*.4;
  float tone=1.+(large-.5)*.1;
  gRough=.85;
  if (clad>.5 && clad<1.5) {
    vec2 size=vec2(.213,.0762),q=st/size;
    q.x+=.5*mod(floor(q.y),2.);
    float keep=1.-smoothstep(.13,.45,max(fw.y/size.y,fw.x/size.x)),m=max(bLine(q.x,.05,fw.x*1.7/size.x),bLine(q.y,.14,fw.y*1.7/size.y));
    tone*=1.+(bHash(floor(q)+seed)-.5)*.34*keep;
    wall=mix(wall,vec3(.42,.4,.37),m*.6);
    gRough=.92;
  } else if (clad>1.5 && clad<2.5) {
    vec2 q=st/vec2(max(1.2,bay),floorH);
    float m=max(bLine(q.x,.014,fw.x/max(1.2,bay)),bLine(q.y,.012,fw.y/floorH));
    tone*=1.-m*.4;
    tone*=1.+(bHash(floor(q)+seed*3.)-.5)*.06;
    gRough=.5;gMetal=.1;
  } else if (clad>2.5) {
    vec2 q=st/vec2(bay*.5,floorH*.5);
    float m=max(bLine(q.x,.012,fw.x/(bay*.5)),bLine(q.y,.014,fw.y/(floorH*.5)));
    tone*=1.-m*.25;
    tone*=1.+(bHash(floor(q)+seed*3.)-.5)*.07+(bNoise(st*2.)-.5)*.06;
    gRough=.8;
  }
  float streak=bNoise(vec2(st.x*1.7,v*.08+seed*40.));
  tone*=1.-smoothstep(.55,.95,streak)*.08-smoothstep(height-3.,height,v)*streak*.1;
  diffuseColor.rgb=wall*tone;

  float fy0=v/floorH,row=floor(fy0),col=floor(u);
  float rows=floor(height/floorH+.02);
  float fx=fract(u),fy=fract(fy0);
  // Window rectangle in metres within one bay.
  vec4 r=vec4(.22*bay,.78*bay,.85,2.25);
  float reveal=.14;
  float mullions=1.;
  bool glassSpandrel=false;
  if (style<.5) {r=vec4(bay*.5-.62,bay*.5+.62,.82,2.3);if (bay>3.4) {r.x=bay*.5-.95;r.y=bay*.5+.95;mullions=2.;}}
  else if (style<1.5) {r=vec4(bay*.14,bay*.86,.86,min(2.65,floorH-.5));mullions=max(1.,floor(bay*.72/1.2+.5));reveal=.18;}
  else if (style<2.5) {r=vec4(-.01,bay+.01,.92,min(2.75,floorH-.55));mullions=max(1.,floor(bay/1.5+.5));reveal=.1;}
  else if (style<3.5) {r=vec4(0.,bay,0.,floorH);mullions=1.;reveal=.0;glassSpandrel=true;}
  else if (style<4.5) {r=vec4(.2,bay-.2,0.,floorH);mullions=max(1.,floor((bay-.4)/1.4+.5));reveal=.28;glassSpandrel=true;}
  else if (style<5.5) {r=vec4(bay*.09,bay*.91,.75,floorH-.45);mullions=max(2.,floor(bay/1.1+.5));reveal=.2;}
  else if (style<6.5) {r=vec4(.16,bay-.16,1.08,floorH-.55);reveal=0.;}
  else if (style<7.5) {r=vec4(bay*.5-.85,bay*.5+.85,.62,2.2);mullions=2.;}
  else {r=vec4(bay*.5-.95,bay*.5+.95,.03,2.25);mullions=2.;}
  r.w=min(r.w,floorH-.12);
  float valid=step(0.,v)*step(row,rows-.5);
  vec2 pm=vec2(fx*bay,fy*floorH);
  // Pixel filtered coverage of the opening.
  float inside=bBand(pm.x,r.x,r.y,fw.x)*bBand(pm.y,r.z,r.w,fw.y)*valid;
  if (style>1.5 && style<2.5) inside=bBand(pm.y,r.z,r.w,fw.y)*valid;
  if (glassSpandrel) inside=(style>3.5?bBand(pm.x,r.x,r.y,fw.x):1.)*valid;
  float far=smoothstep(.12,.45,px/min(bay,floorH)*1.6);
  vec3 V=normalize(vWPos-cameraPosition);
  vec3 rd=vec3(dot(V,gT),dot(V,gB),min(dot(V,gN),-.05));
  vec3 sun=sunLocal();
  if (style>5.5 && style<6.5) {
    // Open deck: spandrel walls, dark slots, cars' roofs lost in shade, columns at bay lines.
    float slot=inside;
    float back=.05+.05*bNoise(vec2(st.x*.7,row*3.));
    float slab=bBand(pm.y,0.,.3,fw.y);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-slab*.12),vec3(back)*vec3(1.,.98,.94),slot*.93);
    gAO=1.-.35*slot;
    gRough=.92;
    gEmissive=slot*uNight*vec3(.35,.33,.28)*.4;
  } else if (inside>.001) {
    vec2 room=vec2(col+mod(sid,61.)*17.,row+mod(sid,53.)*13.);
    float d=reveal*(1.-smoothstep(.015,.08,px));
    vec2 p=pm+rd.xy/(-rd.z)*d;
    vec2 lo=r.xz,hi=r.yw;
    if (style>1.5 && style<2.5) {lo.x=-1e3;hi.x=1e3;}
    bool jamb=d>.001 && (p.x<lo.x || p.x>hi.x || (!glassSpandrel && (p.y<lo.y || p.y>hi.y)));
    float gsun=1.;
    if (reveal>.01 && sun.z>.02) {
      vec2 s=pm+rd.xy/(-rd.z)*d+sun.xy/sun.z*reveal;
      float e=min(s.x-lo.x,hi.x-s.x);
      if (!glassSpandrel) e=min(e,min(s.y-lo.y,hi.y-s.y));
      gsun=mix(clamp(e/max(px,.02)+.5,0.,1.),.75,smoothstep(.04,.12,px));
    }
    if (jamb) {
      vec2 o=p-clamp(p,lo,hi);
      vec3 side=abs(o.x)>abs(o.y)?vec3(-sign(o.x),0.,0.):vec3(0.,-sign(o.y),0.);
      gNm=normalize(side+vec3(0.,0.,.2));
      diffuseColor.rgb*=side.y<-.5?.6:.88;
      gAO=.75;
    } else {
      p=clamp(p,lo,hi);
      vec2 span=hi-lo;
      if (style>1.5 && style<2.5) {lo.x=0.;span.x=bay;p.x=clamp(p.x,0.,bay);}
      float mx=(p.x-lo.x)/span.x*mullions;
      float frame=0.;
      float ft=.035;
      if (style>2.5 && style<3.5) {
        frame=max(bLine(u,.07/bay,fw.x/bay),bLine(fy0,.07/floorH,fw.y/floorH));
        frame=max(frame,bBand(pm.y,.94,1.,fw.y));
      } else {
        float e=min(p.y-lo.y,hi.y-p.y);
        if (!(style>1.5 && style<2.5)) e=min(e,min(p.x-lo.x,hi.x-p.x));
        frame=1.-clamp((e-.055)/max(px,1e-4)+.5,0.,1.);
        frame=max(frame,bLine(mx,ft*2.*mullions/span.x,fw.x*mullions/span.x)*step(.4,mx)*step(mx,mullions-.4));
        if (style>1.5 && style<2.5) frame=max(frame,bLine(mx,ft*2.*mullions/span.x,fw.x*mullions/span.x));
        if (style>4.5 && style<5.5) {float my=(p.y-lo.y)/span.y*4.;frame=max(frame,bLine(my,.1,fw.y*4./span.y));}
        if (style<.5 || style>6.5) frame=max(frame,style>7.5?0.:bBand(p.y,lo.y+span.y*.5-.025,lo.y+span.y*.5+.025,fw.y));
      }
      float spandrel=0.;
      if (glassSpandrel) spandrel=style>3.5?bBand(pm.y,0.,.85,fw.y)+bBand(pm.y,floorH-.35,floorH+1.,fw.y):bBand(pm.y,-1.,.94,fw.y)+0.*pm.x;
      spandrel=clamp(spandrel,0.,1.);
      float glass=inside*(1.-frame);
      // Room box.
      float roomW=style>1.5 && style<4.5?bay*2.:bay;
      float ux=style>1.5 && style<4.5?fract(u*.5)*2.*bay:pm.x;
      vec3 ro=vec3(ux,pm.y,0.),rdir=rd+vec3(1e-5);
      vec3 b0=vec3(0.,0.,-5.5),b1=vec3(roomW,floorH-.35,0.);
      vec3 t3=(mix(b0,b1,step(vec3(0.),rdir))-ro)/rdir;
      float th=min(min(t3.x,t3.y),t3.z);
      vec3 hit=ro+rdir*th;
      float fall=exp(hit.z*.28);
      float r1=bHash(room),r2=bHash(room+7.7),r3=bHash(room+3.1);
      vec3 wc=mix(vec3(.6,.56,.48),vec3(.5,.54,.58),r1);
      vec3 inr=wc*.15;
      if (th==t3.y) inr=rdir.y>0.?vec3(.22)*(.85+.3*step(.5,fract(hit.x*.8))):vec3(.10,.095,.09);
      else if (th==t3.z) inr=mix(wc*.14,vec3(.06),step(hit.y,.8+.4*step(.5,bHash(vec2(floor(hit.x*1.3),row)))));
      inr*=.2+.8*fall;
      float blindOn=style<.5 || style>6.5?step(.45,r2):step(.62,r2);
      float drop=blindOn*(style<.5 || style>6.5?mix(.25,1.,r3):mix(.1,.55,r3));
      float wy=(pm.y-lo.y)/max(.1,span.y);
      vec3 cloth=mix(vec3(.6,.58,.53),vec3(.48,.49,.5),r1);
      inr=mix(inr,cloth*.38,step(1.-drop,wy)*(1.-spandrel));
      inr=mix(inr,vec3(.085),far);
      vec3 glassTint=style>1.5 && style<4.5?mix(vec3(.55,.68,.74),mix(vec3(.6,.66,.66),vec3(.5,.6,.72),step(.6,fract(seed*7.3))),fract(seed*3.7)):vec3(.95,1.,.98);
      vec3 frameCol=fract(seed*3.3)<.55?vec3(.045,.045,.045):vec3(.42,.42,.41);
      if (style<.5) frameCol=fract(seed*5.1)<.6?vec3(.66,.65,.62):vec3(.09,.08,.07);
      vec3 spCol=mix(vec3(.03,.04,.045),vTone*.35,fract(seed*11.)*.6);
      inr=mix(inr,spCol,spandrel);
      vec3 paneCol=inr*glassTint;
      diffuseColor.rgb=mix(diffuseColor.rgb,frameCol,inside*frame);
      diffuseColor.rgb=mix(diffuseColor.rgb,paneCol,glass);
      gRough=mix(gRough,.4,inside*frame);
      gRough=mix(gRough,mix(.07,.16,far),glass);
      // Coated glass mirrors more of the sky than clear glass.
      float f0=style>1.5 && style<4.5?mix(.16,.34,fract(seed*9.1)):.085;
      gF0=mix(.04,f0,glass);
      gSun=mix(1.,gsun,inside);
      gAO=1.-inside*(reveal>.01?.25*(1.-smoothstep(0.,.35,hi.y-p.y)):0.);
      vec2 pane=vec2(floor(mx)+col*7.,row+seed*91.);
      vec2 tilt=(vec2(bHash(pane),bHash(pane+5.))-.5)*.016+(vec2(bNoise(st*.8),bNoise(st*.8+31.))-.5)*.01;
      gNm=normalize(mix(vec3(0.,0.,1.),vec3(tilt*(1.-far*.6),1.),glass));
      float rate=style<.5 || style>6.5?.3:mix(.08,.7,step(.55,bHash(vec2(row*3.+sid,5.))));
      float lit=step(1.-rate,bHash(room+23.))*uNight*(1.-spandrel);
      vec3 lamp=style<.5 || style>6.5?mix(vec3(1.,.62,.32),vec3(1.,.85,.62),r3):mix(vec3(1.,.84,.62),vec3(.88,.94,.92),step(.7,fract(seed*6.1)));
      gEmissive=glass*lit*lamp*(.2+.4*fall)*(.2+.4*r1);
    }
  }
}
`,c4=e=>cs("facade",{uniforms:e,vertexPars:`attribute vec4 aFacade;
varying vec4 vFac;
varying vec2 vUV2;
`,vertexMain:`vFac=aFacade;vUV2=uv;
`,pars:i4,surface:l4}),f4=`
  {
    float k=1.-smoothstep(vTrim.y*.68,vTrim.y*.98,distance(vWPos,cameraPosition));
    if (k<1. && k<=bDither(gl_FragCoord.xy)) discard;
  }
`,d4=`
  if (code>7.5 && code<8.5) {                      // 13 cm apart, cut out of a panel
    float s=st.x/.13;
    if (bStripe(s,.375,.625,fwidth(s))<=bDither(gl_FragCoord.xy+17.)) discard;
    // A spindle has a light-facing edge and a narrow return toward the rail.
    float phase=fract(s),resolved=1.-smoothstep(.12,.48,fwidth(s));
    tone*=1.-resolved*.22*bBand(phase,.58,.625,fwidth(s));
    gNm.x=resolved*.28*(bBand(phase,.375,.41,fwidth(s))-bBand(phase,.59,.625,fwidth(s)));
    gRough=.6;
  } else
`,h4=e=>`
{
  float code=floor(vTrim.x+.5);
  ${e?f4:""}
  vec2 st=vec2(dot(vWPos,gT),dot(vWPos,gB));
  float px=max(fwidth(st.x),fwidth(st.y));
  float tone=1.+(bNoise(st*.7)-.5)*.05;
  gRough=.6;
  ${e?d4:""}
  if (code<.5) {gRough=.58;}
  else if (code<1.5) {gRough=.42;}
  else if (code<2.5) {gRough=.34;gMetal=.75;}
  else if (code<3.5) {
    tone*=1.+(bNoise(st*2.3)-.5)*.14+((px<.02?bNoise(st*31.):.5)-.5)*.14;
    gRough=.93;
  } else if (code<4.5) {                           // boards
    float x=abs(gN.y)>.9?dot(vWPos,vec3(.6,0.,.8)):st.y,w=fwidth(x),b=x/.14;
    tone*=1.-bLine(b,.06,w/.14)*.5;
    tone*=1.+(bHash(vec2(floor(b),3.))-.5)*.2;
    tone*=1.+((px<.02?bNoise(vec2(dot(vWPos,vec3(1.,1.,.7))*2.,x*60.)):.5)-.5)*.2;
    gRough=.85;
  } else if (code<5.5) {
    gRough=.8;
    if (vTrim.y==110. && gN.y>.96 && px<.035) {
      vec2 fibre=vec2(st.x*155.+st.y*57.,st.y*88.);
      float coarse=bNoise(st*48.),fine=bNoise(fibre);
      tone*=1.+.65*(coarse-.5)+.95*(fine-.5)*(1.-smoothstep(.004,.025,px));
      gRough=.97;
    }
  }
  else if (code<6.5) {
    vec3 viewRay=normalize(vWPos-cameraPosition);
    float fresnel=.082+.85*pow(1.-clamp(-dot(viewRay,gN),0.,1.),5.);
    gEmissive=glassOutside(reflect(viewRay,gN),vec2(0.),0.)*fresnel+vTone*.06*(1.-uNight);
    tone=0.;gF0=0.;gRough=.82;
  }
  else if (code<7.5) {gEmissive=vTone*uNight*1.5;gRough=.4;}
  else if (code>8.5) {gEmissive=vTone*uNight*.42;gRough=.4;}   // sign cabinet
  // Undersides are lit by the ground in front of them, which no probe here records.
  diffuseColor.rgb=min(vTone*tone*mix(1.,2.6,smoothstep(-.35,-.95,gN.y)),vec3(.95));
}
`,b2=(e,t)=>o=>cs(e,{uniforms:o,options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-5},vertexPars:`attribute vec2 aTrim;
varying vec2 vTrim;
`,vertexMain:`vTrim=aTrim;
`,surface:h4(t),pars:`varying vec2 vTrim;
`+m2}),u4=b2("trim",!1),p4=b2("detail",!0);function Cl(e,t,o){return Object.assign(cs("prop-"+e,{uniforms:{...t,uFade:{value:o}},pars:`uniform float uFade;
varying vec3 vPartPos;
`,vertexPars:`uniform float uFade;
varying vec3 vPartPos;
`,vertexMain:`vPartPos=position;
#ifdef USE_INSTANCING
vWPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
// Every vertex of an instance takes the same decision.
if (distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition)>uFade+6.) transformed=vec3(0.);
#endif
#ifdef USE_INSTANCING_COLOR
vTone*=instanceColor;
#endif
`,surface:`
{
  float k=1.-smoothstep(uFade*.68,uFade*.98,distance(vWPos,cameraPosition));
  if (k<1. && k<=bDither(gl_FragCoord.xy)) discard;
  float n=bNoise((vWPos.xz*uAnchor.xy+uAnchor.zw)*3.+vWPos.y*5.);
  diffuseColor.rgb=vTone*(.95+.1*n);
  gRough=.5;gMetal=.1;
  gEmissive=step(1.2,vTone.r+vTone.g)*step(vTone.b,vTone.g*.86)*vTone*uNight*2.;
  if (uFade<=120. && vTone.r+vTone.g>1.2 && vTone.b<vTone.g*.86) {
    float across=abs(vPartPos.x)>.062?vPartPos.z-.1075:vPartPos.x;
    float bulb=exp(-dot(vec2(across*29.,(vPartPos.y+.022)*15.),vec2(across*29.,(vPartPos.y+.022)*15.)));
    float socket=smoothstep(.044,.059,vPartPos.y);
    diffuseColor.rgb*=.72+.27*bulb-.18*socket;
    gEmissive=vTone*vec3(1.,.81,.55)*uNight*(.65+2.15*bulb);
    gRough=.23;
  }
}`}),{customProgramCacheKey:()=>"bldg-prop-7"})}function Nn(e){const t=e.onBeforeCompile,o=e.customProgramCacheKey.bind(e);return e.defaultAttributeValues={...e.defaultAttributeValues,aPorchBulb:[0,0,0]},e.customProgramCacheKey=()=>o()+"-porch",e.onBeforeCompile=(a,s)=>{t.call(e,a,s),a.vertexShader=`attribute vec3 aPorchBulb; varying vec3 vPorchBulb;
`+a.vertexShader,a.vertexShader=a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vPorchBulb=aPorchBulb;`),a.fragmentShader=`varying vec3 vPorchBulb;
`+a.fragmentShader,a.fragmentShader=a.fragmentShader.replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
      if (uNight>.001 && any(notEqual(vPorchBulb,vec3(0.)))) {
        vec3 delta=vPorchBulb-vWPos;
        float r2=dot(delta,delta);
        float face=max(0.,dot(gN,delta)+.14)*inversesqrt(.14+r2);
        float pool=(1.-smoothstep(3.,10.,r2))*face/(.31+r2);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.66,.37)*(.68*uNight*pool);
      }`)},e}const g4=`
varying vec2 vUV2;
varying vec4 vFar;
`,v4=`
{
  float kind=floor(vFar.w*255.+.5);
  gRough=kind>1.5 && kind<2.5?.93:.8;
  if (kind>.5 && kind<1.5 || kind>3.5) {
    vec2 w=max(fwidth(vUV2),vec2(1e-4)),f=fract(vUV2);
    vec2 size=vFar.xy,lo=vec2((1.-size.x)*.5,vFar.z);
    vec2 c0=vec2(bStripe(vUV2.x,lo.x,lo.x+size.x,w.x),bStripe(vUV2.y,lo.y,lo.y+size.y,w.y));
    float inside=c0.x*c0.y*step(0.,vUV2.y);
    // Casing and frame take about a third of the opening.
    vec2 s2=kind>3.5?size*.96:size*vec2(.78,.84),l2=lo+(size-s2)*.5;
    float glass=bStripe(vUV2.x,l2.x,l2.x+s2.x,w.x)*bStripe(vUV2.y,l2.y,l2.y+s2.y,w.y)*step(0.,vUV2.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,kind>3.5?vec3(.08):vec3(.5),inside*.55);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.078,.08),glass);
    gF0=mix(.04,.085,glass);
    gRough=mix(gRough,.2,glass*.8);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.25,.235),step(vUV2.y,-.02));
    float lit=step(.7,bHash(floor(vUV2)+floor((vWPos.xz*uAnchor.xy+uAnchor.zw)*.05)));
    gEmissive=glass*lit*uNight*vec3(.5,.36,.2);
  }
}
`,m4=e=>cs("far",{uniforms:e,options:{side:ht},vertexPars:`attribute vec4 aFar;
varying vec4 vFar;
varying vec2 vUV2;
`,vertexMain:`vFar=aFar;vUV2=uv;
`,pars:g4,surface:v4});function b4(){const e=document.createElement("canvas");e.width=Jt.columns*Jt.cell,e.height=Jt.rows*Jt.cell;const t=e.getContext("2d");t.fillStyle="#000",t.fillRect(0,0,e.width,e.height),t.textBaseline="alphabetic",t.textAlign="center",t.globalCompositeOperation="lighter";for(const[a,s]of[[700,"#f00"],[500,"#0f0"]])t.fillStyle=s,t.font=`${a} ${Jt.cell*.8}px Arial, Helvetica, sans-serif`,[...Qc].forEach((r,n)=>{const i=(n%Jt.columns+.5)*Jt.cell,l=(Math.floor(n/Jt.columns)+.82)*Jt.cell;t.fillText(r,i,l,Jt.cell*.92)});const o=new Fc(e);return o.colorSpace=An,o.anisotropy=8,o.generateMipmaps=!0,o.minFilter=Ts,o}function x4(e){return cs("sign",{uniforms:{...e,uGlyphs:{value:b4()}},options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-8},vertexPars:`varying vec2 vUV2;
`,vertexMain:`vUV2=uv;
`,pars:`varying vec2 vUV2;
uniform sampler2D uGlyphs;
`,surface:`
{
  float a=vUV2.x>1.?texture2D(uGlyphs,vUV2-vec2(1.,0.)).g:texture2D(uGlyphs,vUV2).r;
  if (a<.45) discard;
  diffuseColor.rgb=vTone;
  gRough=.45;
  gEmissive=vTone*uNight*1.6;
}`})}function Kv({uniforms:e={}}={}){const t={uNight:e.uNight??Ye.uNight,uAnchor:hn};return{bldgWall:Nn(e4(t)),bldgRoof:a4(t),bldgOpening:Nn(n4(t)),bldgFacade:c4(t),bldgTrim:Nn(u4(t)),bldgDetail:Nn(p4(t)),bldgSign:x4(t),bldgFar:m4(t),bldgPropFine:Cl("fine",t,120),bldgPropLarge:Cl("large",t,520)}}class na{constructor(){this.p=[],this.n=[],this.c=[],this.i=[]}quad(t,o,a,s,r){const n=[o[0]-t[0],o[1]-t[1],o[2]-t[2]],i=[s[0]-t[0],s[1]-t[1],s[2]-t[2]],l=[n[1]*i[2]-n[2]*i[1],n[2]*i[0]-n[0]*i[2],n[0]*i[1]-n[1]*i[0]],c=Math.hypot(...l)||1,f=this.p.length/3;for(const h of[t,o,a,s])this.p.push(...h),this.n.push(l[0]/c,l[1]/c,l[2]/c),this.c.push(...r.map(d=>Math.sqrt(d)));this.i.push(f,f+1,f+2,f,f+2,f+3)}box(t,o,a,s,r,n,i,l=""){return l.includes("f")||this.quad([t,a,n],[o,a,n],[o,s,n],[t,s,n],i),l.includes("b")||this.quad([o,a,r],[t,a,r],[t,s,r],[o,s,r],i),l.includes("l")||this.quad([t,a,r],[t,a,n],[t,s,n],[t,s,r],i),l.includes("r")||this.quad([o,a,n],[o,a,r],[o,s,r],[o,s,n],i),l.includes("u")||this.quad([t,s,n],[o,s,n],[o,s,r],[t,s,r],i),l.includes("d")||this.quad([t,a,r],[o,a,r],[o,a,n],[t,a,n],i),this}tube(t,o,a,s,r,n,i,l,c=!0){for(let f=0;f<i;f++){const h=-f/i*Math.PI*2,d=-(f+1)/i*Math.PI*2,u=[Math.cos(h),Math.sin(h)],p=[Math.cos(d),Math.sin(d)];this.quad([t+u[0]*r,a,o+u[1]*r],[t+p[0]*r,a,o+p[1]*r],[t+p[0]*n,s,o+p[1]*n],[t+u[0]*n,s,o+u[1]*n],l)}return c&&this.disc(t,o,s,n,i,l),this}disc(t,o,a,s,r,n){for(let i=0;i<r;i+=2){const l=c=>[t+Math.cos(-c/r*Math.PI*2)*s,a,o+Math.sin(-c/r*Math.PI*2)*s];this.quad([t,a,o],l(i),l(i+1),l(i+2),n)}}build(){const t=new lt;return t.setAttribute("position",new Je(this.p,3)),t.setAttribute("normal",new Je(this.n,3)),t.setAttribute("color",new Je(this.c,3)),t.setIndex(this.i),t.computeBoundingSphere(),t}}const _t=e=>[e,e,e],w4=()=>{const e=new na;e.box(-.45,.45,-.25,.06,-.45,.45,[.36,.35,.33]);const t=[.42,.42,.4],o=_t(.07);e.box(-.36,.36,.06,.82,-.36,.36,o,"ud");for(const[a,s]of[[-.36,-.36],[.36,-.36],[.36,.36],[-.36,.36]])e.box(a-.03,a+.03,.06,.84,s-.03,s+.03,t,"d");for(let a=0;a<9;a++){const s=.1+a*.08;e.box(-.375,.375,s,s+.03,-.375,.375,t,"ud")}e.box(-.39,.39,.8,.86,-.39,.39,t,"d"),e.disc(0,0,.865,.3,16,_t(.04)),e.disc(0,0,.87,.09,8,_t(.2));for(let a=0;a<4;a++){const s=a*.785;e.quad([Math.cos(s)*.31-Math.sin(s)*.01,.875,Math.sin(s)*.31+Math.cos(s)*.01],[Math.cos(s)*.31+Math.sin(s)*.01,.875,Math.sin(s)*.31-Math.cos(s)*.01],[-Math.cos(s)*.31+Math.sin(s)*.01,.875,-Math.sin(s)*.31-Math.cos(s)*.01],[-Math.cos(s)*.31-Math.sin(s)*.01,.875,-Math.sin(s)*.31+Math.cos(s)*.01],_t(.25))}return e.build()},y4=()=>{const e=new na,t=[.46,.46,.43],o=[.3,.3,.29];e.box(-.5,.5,0,.14,-.5,.5,_t(.16),"d"),e.box(-.48,.48,.14,.92,-.48,.48,t,"d"),e.box(-.5,.5,.9,1,-.5,.5,o,"d"),e.box(-.485,-.12,.24,.8,-.489,.489,_t(.07),"udlr"),e.box(.06,.07,.2,.86,-.486,.486,o,"ud"),e.box(.46,.62,.3,.7,-.28,.28,o,"l");for(const a of[-.31,.2])e.tube(a,0,1,1.07,.2,.2,12,o,!1),e.disc(a,0,1.05,.19,12,_t(.03));return e.build()},A4=()=>{const e=new na;return e.box(-.42,.42,0,.22,-.42,.42,_t(.3),"d"),e.tube(0,0,.22,.5,.26,.26,12,[.5,.5,.49],!1).tube(0,0,.5,.78,.26,.46,12,[.52,.52,.5],!1).tube(0,0,.78,.9,.46,.2,12,[.52,.52,.5]),e.build()},M4=()=>{const e=new na;return e.tube(0,0,-.3,.36,.045,.045,8,_t(.12)),e.tube(0,0,-.06,.1,.15,.05,8,_t(.05),!1),e.build()},S4=()=>{const e=new na;return e.box(-.2,.2,-.1,.14,-.2,.2,[1,1,1],"d"),e.box(-.24,.24,.12,.19,-.24,.24,[1,1,1],""),e.build()},C4=()=>{const e=new na,t=_t(.03);e.box(-.06,.06,-.08,.12,0,.02,t,"b"),e.box(-.02,.02,.1,.13,.02,.13,t,""),e.box(-.065,.065,-.12,.08,.045,.17,[.95,.8,.5],"ud");for(const[o,a]of[[-.065,.045],[.065,.045],[-.065,.17],[.065,.17]])e.box(o-.008,o+.008,-.13,.1,a-.008,a+.008,t,"ud");return e.box(-.085,.085,.08,.1,.025,.19,t,""),e.box(-.05,.05,.1,.14,.06,.155,t,"d"),e.box(-.07,.07,-.14,-.12,.04,.175,t,""),e.build()},D4=()=>{const e=new na,t=_t(.34);return e.box(-.16,.16,-.3,.24,0,.12,t,"b"),e.tube(0,0,0,0,.1,.1,3,t,!1),e.box(-.1,.1,-.02,.18,.12,.19,[.5,.52,.52],"b"),e.box(-.03,.03,.24,1.1,.02,.08,t,"bud"),e.box(-.02,.02,-1.5,-.3,.02,.06,t,"bud"),e.build()},E4=()=>{const e=new na,t=_t(.05);return e.box(-.18,.18,-.06,.12,0,.16,t,"bd"),e.quad([-.15,-.06,.02],[.15,-.06,.02],[.15,-.02,.165],[-.15,-.02,.165],[.95,.82,.55]),e.build()},T4=()=>{const e=new na,t=_t(.02);for(const o of[-1.62,1.35])e.box(o,o+.27,0,3.1,.02,.42,t,"b");e.box(-1.62,1.62,3.1,3.5,.02,.42,t,"b");for(const o of[-.95,.7])e.box(o,o+.25,-.42,-.05,.02,.17,t,"b");return e.build()},k4=()=>{const e=new na,t=_t(.2);for(const o of[-.22,.2])e.box(o,o+.02,0,1,.1,.12,t,"ud");return e.build()},e0=e=>{const t=new na,o=.022,a=_t(.035),s=12;for(let r=0;r<s;r++){const n=r/s,i=(r+1)/s,l=c=>-e*4*c*(1-c);t.quad([-o,l(n),n],[o,l(n),n],[o,l(i),i],[-o,l(i),i],a),t.quad([o,l(n),n],[-o,l(n),n],[-o,l(i),i],[o,l(i),i],a),t.quad([0,l(n)-o,n],[0,l(i)-o,i],[0,l(i)+o,i],[0,l(n)+o,n],a),t.quad([0,l(n)-o,n],[0,l(n)+o,n],[0,l(i)+o,i],[0,l(i)-o,i],a)}return t.build()};function R4(){const e=(t,o,a,s)=>({lods:[{distance:a,parts:[{geometry:t,material:o,castShadow:s}]}]});return{bldgCondenser:e(w4(),"bldgPropFine",120,!0),bldgPipe:e(M4(),"bldgPropFine",120,!1),bldgBoxVent:e(S4(),"bldgPropFine",120,!1),bldgLamp:e(C4(),"bldgPropFine",120,!1),bldgMeter:e(D4(),"bldgPropFine",120,!1),bldgWallPack:e(E4(),"bldgPropFine",120,!1),bldgDockGear:e(T4(),"bldgPropLarge",520,!1),bldgLadder:e(k4(),"bldgPropFine",120,!1),bldgRTU:e(y4(),"bldgPropLarge",520,!0),bldgFan:e(A4(),"bldgPropLarge",520,!0),bldgWireA:{...e(e0(2.2),"bldgPropLarge",520,!1),wire:!0},bldgWireB:{...e(e0(4.6),"bldgPropLarge",520,!1),wire:!0},bldgWireC:{...e(e0(8.5),"bldgPropLarge",520,!1),wire:!0}}}function Xv(e){return Object.fromEntries(Object.entries(R4()).map(([t,{lods:[{distance:o,parts:[a]}],wire:s}])=>[t,{geometry:a.geometry,material:e[a.material],range:o,castShadow:a.castShadow,...s?{wire:s}:{}}]))}const us=1.2,B4={s:3,m:ae},t0={s:6,m:pe},I4={s:6,m:ae},Dl={c:"#a9afb3",m:pe},P4={slideBanked(e){const t=[];for(let o=0;o<=9;o++){const a=o/9,s=.24+.96*(1-a*a*(3-2*a)),r=.18*Math.sin(a*Math.PI*2);t.push([[r+.28,s+.19,2.45*a],[r+.19,s+.035,2.45*a],[r-.16,s,2.45*a],[r-.28,s+.16,2.45*a]])}e.sheet(t,.04,B4),e.post(0,-.08,1.25,.77,.047,Dl,6),e.post(0,-.08,2.34,.33,.047,Dl,6),e.bar([-.31,us+.06,.02],[-.31,us+.63,.02],.034,t0,6),e.bar([.31,us+.06,.02],[.31,us+.63,.02],.034,t0,6)},climbRungs(e){for(const t of[-.42,.42])e.bar([t,-.1,1.05],[t,us+.16,0],.038,t0,6);for(let t=1;t<=5;t++){const o=t/6;e.bar([-.42,o*us,1-o],[.42,o*us,1-o],.032,I4,6)}}},Ie={s:1,m:pe},ps={s:2,m:ze},Vt={s:3,m:ae},Ea={s:4,m:ae},Xo={s:5,m:ae},_e={s:6,m:ae},pt={s:6,m:pe},Pa={c:"#a9afb3",m:pe},x2={c:"#878d91",m:pe},mi={c:"#1b1c1e",m:Xe},gs={c:"#1f3a5c",m:Xe},z4={c:"#c9b58f",m:ze},Us={c:"#8a6b48",m:Ot},Y0={c:"#a8a298",m:Xt},Be=1.2,ja=.6,wt=Math.PI*2,xo=(e,t,o,a=3)=>{const s=[];for(const[r,n,i]of[[e/2-o,t/2-o,0],[-e/2+o,t/2-o,1],[-e/2+o,-t/2+o,2],[e/2-o,-t/2+o,3]])for(let l=0;l<=a;l++){const c=(i+l/a)*Math.PI/2;s.push([r+Math.cos(c)*o,n+Math.sin(c)*o])}return s},Gs=(e,t,o,a=12)=>Array.from({length:a},(s,r)=>[e+Math.cos(r/a*wt)*o,t+Math.sin(r/a*wt)*o]),ri=(e,t,o)=>e.map(([a,s])=>[a+t,s+o]);function o0(e,t,o,a,s,r,n,{holes:i=[],r:l=.08,depth:c=.045,ry:f=0,frame:h=n}={}){e.plate(xo(t,o,l),c,a,s,r,n,{holes:i,ry:f});const d=xo(t-.05,o-.05,l),u=d.map(([p,g])=>f?[a+Math.sin(f)*0,s+g,r-p]:[a+p,s+g,r]);e.tube(u,.032,h,{n:5,steps:24,closed:!0})}const Hr=(e,t,o,a,s=Pa)=>e.post(t,o-.035,a,.07,.078,s,10),L4={...P4,posts(e){for(const t of[-ja,ja])for(const o of[-ja,ja])e.post(t,0,o,.985,.0635,Ie,10),e.post(t,.965,o,.02,.07,_e,10),e.add(e.place(Ur(.07),t,.985,o),_e)},deck(e){e.plate(xo(1.22,1.22,.05,2),.05,0,-.03,0,ps,{rx:-Math.PI/2});for(const t of[-1,1])e.box(1.1,.12,.05,0,-.085,t*.585,ps),e.box(.05,.12,1.1,t*.585,-.085,0,ps);for(let t=-4;t<=4;t++)for(const o of[-.27,.27])e.box(.46,.004,.034,o,-.003,t*.112,{c:"#26292c",m:ar});for(const t of[-ja,ja])for(const o of[-ja,ja])Hr(e,t,-.07,o,ps)},rail(e){e.bar([-.56,.98,0],[.56,.98,0],.03,Ie,8),e.bar([-.56,.1,0],[.56,.1,0],.03,Ie,8);for(let t=-4;t<=4;t++)e.bar([t*.115,.1,0],[t*.115,.98,0],.0155,Ie,6);for(const t of[-1,1])for(const o of[.1,.98])Hr(e,t*.6,o,0)},panel(e){const t=Array.from({length:10},(o,a)=>{const s=a/10*wt+Math.PI/2,r=a%2?.085:.19;return[-.26+Math.cos(s)*r,.06+Math.sin(s)*r]});o0(e,1.06,.92,0,.53,0,Xo,{holes:[Gs(.24,.08,.19,16),t]}),e.add(e.place(new Es(.2,14,8,0,wt,0,Math.PI/2),.24,.61,0,Math.PI/2),{c:"#93a7ad",m:ae}),e.plate(Array.from({length:16},(o,a)=>{const s=a/16*wt,r=a%2?.085:.11;return[Math.cos(s)*r,Math.sin(s)*r]}),.05,-.02,.24,.02,_e),e.plate(Array.from({length:16},(o,a)=>{const s=a/16*wt,r=a%2?.06:.08;return[Math.cos(s)*r,Math.sin(s)*r]}),.05,.15,.2,.02,Vt);for(const o of[-1,1])for(const a of[.2,.86])Hr(e,o*.6,a,0)},beadPanel(e){e.bar([-.56,.98,0],[.56,.98,0],.032,Ie,8),e.bar([-.56,.1,0],[.56,.1,0],.032,Ie,8);for(const t of[.3,.54,.78]){e.bar([-.56,t,0],[.56,t,0],.014,Pa,6);for(let o=0;o<6;o++)e.add(e.place(new Ht(.075,.075,.1,10),-.44+o*.12+(o>2?.2:0),t,0,0,0,Math.PI/2),[_e,Vt,Xo][(o+Math.round(t*10))%3])}for(const t of[-1,1])for(const o of[.1,.98])Hr(e,t*.6,o,0)},arch(e){const t=[];for(let o=0;o<=8;o++){const a=o/8*Math.PI;t.push([Math.cos(a)*.43,.86+Math.sin(a)*.38,0])}e.tube([[.43,.02,0],...t,[-.43,.02,0]],.03,pt,{n:7,steps:20});for(const o of[-1,1])for(const a of[.15,.62])e.bar([o*.43,a,0],[o*.56,a,0],.022,pt,6)},roofPeak(e){const o=[[-.9,0,-.9],[.9,0,-.9],[.9,0,.9],[-.9,0,.9]];for(let a=0;a<4;a++){const s=o[a],r=o[(a+1)%4],n=[];for(let i=0;i<=5;i++){const l=i/5,c=.72*Math.pow(l,.78),f=[];for(let h=0;h<=4;h++){const d=h/4,u=.035*Math.sin(d*Math.PI)*(1-l);f.push([(s[0]+(r[0]-s[0])*d)*(1-l),c-u,(s[2]+(r[2]-s[2])*d)*(1-l)])}n.push(f)}e.sheet(n,.045,Ea),e.bar(s,r,.036,Ea,7),e.tube(n.map(i=>[i[0][0]*1.01,i[0][1]+.015,i[0][2]*1.01]),.03,_e,{n:6,steps:10})}e.lathe([[.16,.66],[.17,.7],[.09,.76],[.1,.84],[.05,.92],[0,.93]],_e,14);for(const a of[-1,1])e.bar([-.6,-.02,a*.6],[.6,-.02,a*.6],.032,Ie,7),e.bar([a*.6,-.02,-.6],[a*.6,-.02,.6],.032,Ie,7)},roofBarrel(e){const t=[];for(let o=0;o<=12;o++){const a=Math.PI*(o/12);t.push([.88,.44,0,-.44,-.88].map(s=>[s,Math.sin(a)*.56,Math.cos(a)*.84]))}e.sheet(t,.045,Ea);for(const o of[-.88,-.3,.3,.88])e.tube(Array.from({length:11},(a,s)=>{const r=Math.PI*(s/10);return[o,Math.sin(r)*.58,Math.cos(r)*.86]}),.032,o*o>.5?_e:Ea,{n:6,steps:18});for(const o of[-1,1])e.plate([[-.78,0],...Array.from({length:9},(a,s)=>{const r=Math.PI*(1-(s+1)/10);return[Math.cos(r)*.78,Math.sin(r)*.52]}),[.78,0]],.04,o*.74,0,0,Xo,{ry:Math.PI/2,holes:[Gs(0,.24,.12,12)]});for(const o of[-1,1])e.bar([-.6,-.02,o*.6],[.6,-.02,o*.6],.032,Ie,7)},roofLeaf(e){const o=[];for(let a=0;a<=9;a++){const s=a/9*2-1,r=.92*Math.sqrt(Math.max(.02,1-s*s*.72));o.push([1,.5,0,-.5,-1].map(n=>[n*r,.28+.16*s-.1*n*n,s*1.02]))}e.sheet(o,.04,Ea),e.tube(o.map(a=>[a[2][0],a[2][1]-.06,a[2][2]]),.04,Ie,{n:7,steps:12});for(const[a,s]of[[-.6,-.6],[.6,.6],[-.6,.6],[.6,-.6]])e.bar([a,-.02,s],[a*.12,.22+s*.12,s*.75],.03,Ie,6)},slideStraight(e){On(e,0),Hn(e,0,.58)},slideDouble(e){On(e,-.31),On(e,.31),Hn(e,0,1.1)},slideWave(e){On(e,0,[[0,Be],[.22,Be-.01],[.42,Be-.13],[.75,.86],[1,.8],[1.35,.58],[1.75,.31],[2.1,.27],[2.45,.25]]),Hn(e,0,.58)},slideSpiral(e){const t=[];for(let r=0;r<=30;r++){const n=r/30,i=-Math.PI/2+n*1.18*wt,l=Be-.02-(Be-.36)*Math.min(1,n*1.04),c=[];for(const[f,h]of[[.74+.4,.27],[.74+.41,.2],[.74+.35,.05],[.74+.14,0],[.74-.14,0],[.74-.33,.05],[.74-.38,.18],[.74-.37,.23]])c.push([f*Math.cos(i),l+h,.97+f*Math.sin(i)*.98]);t.push(c)}e.sheet(t,.04,Vt);for(const r of[[.74+.405,.27],[.74-.375,.23]])e.tube(t.map((n,i)=>{const l=i/30,c=-Math.PI/2+l*1.18*wt,f=Be-.02-(Be-.36)*Math.min(1,l*1.04);return[r[0]*Math.cos(c),f+r[1],.97+r[0]*Math.sin(c)*.98]}),.03,Vt,{n:6,steps:40});e.post(0,0,.97,Be+.95,.0635,Ie,10),e.add(e.place(Ur(.07),0,Be+.95,.97),_e);for(const r of[.2,.45,.7,.92]){const n=-Math.PI/2+r*1.18*wt,i=Be-.08-(Be-.36)*r;e.bar([0,i,.97],[Math.cos(n)*.74,i,.97+Math.sin(n)*.74],.028,Pa,6),Hr(e,0,i,.97)}const s=-Math.PI/2+1.18*wt;e.post(Math.cos(s)*(.74+.1),0,.97+Math.sin(s)*(.74+.1),.33,.05,Ie,8),Hn(e,0,.6)},slideTube(e){const t=(a,s,r,n,i=.4)=>Array.from({length:15},(l,c)=>{const f=-c/14*wt;return[a+Math.cos(f)*i,s+Math.sin(f)*i*Math.cos(n),r+Math.sin(f)*i*Math.sin(n)]}),o=[[0,Be+.4,0,0],[0,Be+.38,.28,.15],[0,Be+.2,.62,.5],[0,.97,1.15,.62],[0,.64,1.75,.5],[0,.52,2.2,.12],[0,.52,2.55,0]];e.sheet(o.map(([a,s,r,n])=>t(a,s,r,n)),.035,Vt);for(const a of[1,2,3,4,5]){const[,s,r,n]=o[a];e.add(e.place(new nr(.43,.032,6,20),0,s,r,-n),_e)}e.add(e.place(new nr(.43,.045,7,22),0,.52,2.55),Vt),o0(e,1.08,1,0,.58+Be-.06,-.02,Xo,{holes:[Gs(0,0,.4,18)]}),e.post(0,0,1.5,.36,.055,Ie,8),e.post(0,0,2.3,.16,.05,Ie,8)},stairs(e){for(let t=0;t<5;t++)e.plate(xo(.94,.29,.03,1),.05,0,Be-.2-t*.2,.15+t*.26,ps,{rx:-Math.PI/2}),e.box(.9,.15,.012,0,Be-.29-t*.2,.03+t*.26,{c:"#26292c",m:ar});for(const t of[-1,1]){e.beam([t*.48,Be-.12,.02],[t*.48,.1,1.4],.035,.2,Ie),e.tube([[t*.5,Be+.9,0],[t*.5,Be+.78,.14],[t*.5,1.02,1.26],[t*.5,.74,1.44],[t*.5,0,1.46]],.03,pt,{n:7,steps:16});for(const o of[.42,.9])e.bar([t*.5,Be+.05-o*.82,o],[t*.5,Be+.86-o*.82,o],.02,pt,6);e.bar([t*.5,Be+.42,.05],[t*.5,.48,1.44],.022,pt,6)}},climbWall(e){const t=[],o=(s,r)=>.035*Math.sin(s*9+r*5)+.03*Math.sin(r*11-s*4);for(let s=0;s<=8;s++){const r=s/8*1.3,n=r>1?.54-(r-1)*.35:.54;t.push([1,.5,0,-.5,-1].map(i=>[i*n,r*.945,.44-r*.343+(i*i<1?o(i,r):0)]))}e.sheet(t,.07,Xo),[[-.34,.2],[.06,.14],[.36,.3],[-.16,.42],[.2,.52],[-.38,.62],[.02,.72],[.38,.8],[-.2,.92],[.16,1.04]].forEach(([s,r],n)=>e.add(e.place(new ir(.075,0),s,r*.944,.44-r*.343+.05),[_e,Ea,Vt][n%3]));for(const s of[-1,1])e.tube([[s*.4,1.1,.1],[s*.4,1.5,.14],[s*.4,1.62,.02]],.026,pt,{n:6,steps:8})},climbNet(e){for(const o of[-1,1])e.tube([[o*.5,0,1.02],[o*.5,.6,.62],[o*.5,Be+.02,.06],[o*.5,Be+.7,0]],.045,Ie,{n:8,steps:14});const t=(o,a)=>[o,a*Be,1-.93*a];for(let o=1;o<=6;o++)e.bar(t(-.5,o/6.5),t(.5,o/6.5),.018,gs,5);for(let o=-2;o<=2;o++)e.bar(t(o*.17,0),t(o*.17,1),.018,gs,5);for(let o=1;o<=6;o++)for(let a=-2;a<=2;a++){const s=t(a*.17,o/6.5);e.ball(s[0],s[1],s[2],.03,{c:"#12161b",m:ae},6,4)}},climbArch(e){const t=o=>[[o*.38,0,1.25],[o*.38,.7,1.12],[o*.38,1.12,.72],[o*.38,Be+.12,.3],[o*.38,Be+.02,.02]];for(const o of[-1,1])e.tube(t(o),.036,pt,{n:8,steps:18}),e.tube([[o*.42,.5,1.28],[o*.42,1.2,1.05],[o*.42,1.78,.4],[o*.42,1.9,.02]],.024,pt,{n:6,steps:12});for(const[o,a]of[[.22,1.22],[.46,1.17],[.7,1.1],[.92,.97],[1.1,.76],[1.22,.5],[1.28,.26]])e.bar([-.38,o,a],[.38,o,a],.028,pt,7)},podSteps(e){for(const[t,o,a]of[[.2,.25,1.55],[-.2,.5,1.15],[.18,.75,.75],[-.1,1,.36]])e.post(t,0,a,o-.06,.055,Ie,9),e.lathe([[.05,o-.09],[.2,o-.06],[.21,o-.02],[.17,o],[0,o]],_e,14,t,0,a);for(const t of[-1,1])e.tube([[t*.52,0,1.6],[t*.52,1,1.5],[t*.52,Be+.75,.5],[t*.52,Be+.7,0]],.03,pt,{n:7,steps:14})},firePole(e){e.bar([0,0,.6],[0,Be+1.12,.6],.03,Pa,9,!0),e.tube([[0,Be+1.1,.6],[0,Be+1.05,.22],[0,Be+1,0]],.03,Pa,{n:8,steps:9});const t=[];for(let o=0;o<=26;o++){const a=o/26*wt*2.2;t.push([Math.cos(a)*.26,.15+o/26*(Be+.3),.6+Math.sin(a)*.26])}e.tube(t,.022,pt,{n:6,steps:46})},bridge(e){for(let t=0;t<8;t++){const o=-.525+t*.15,a=-.1*(1-(o/.6)**2);e.box(.9,.05,.125,0,a-.025,o,ps)}for(const t of[-1,1]){const o=a=>.95-.1*(1-(a/.6)**2);e.tube([[t*.5,o(-.6),-.6],[t*.5,o(0),0],[t*.5,o(.6),.6]],.03,Ie,{n:7,steps:9}),e.tube([[t*.47,-.03,-.6],[t*.47,-.14,0],[t*.47,-.03,.6]],.026,Ie,{n:7,steps:9});for(let a=-4;a<=4;a++){const s=a*.13;e.bar([t*.48,-.1*(1-(s/.6)**2),s],[t*.5,o(s),s],.0145,Ie,5)}}},tunnel(e){const t=o=>Array.from({length:17},(a,s)=>{const r=-s/16*wt;return[Math.cos(r)*.42,.46+Math.sin(r)*.42,o]});e.sheet([t(-.6),t(-.2),t(.2),t(.6)],.035,Vt);for(const o of[-.58,0,.58])e.add(e.place(new nr(.44,.032,6,22),0,.46,o),_e);for(const o of[-1,1])e.add(e.place(new ns(.14,14),o*.43,.5,-.3,0,o*Math.PI/2),{c:"#1c2226",m:ar});e.box(.5,.06,1.2,0,-.02,0,ps)},monkeyBars(e){for(const t of[-1.5,1.5])for(const o of[-1,1])e.post(o*.5,0,t,2.28,.0635,Ie,10),e.add(e.place(Ur(.07),o*.5,2.28,t),_e);for(const t of[-1.5,1.5])for(const o of[.35,.75,1.15])e.bar([-.5,o,t],[.5,o,t],.026,pt,7);for(const t of[-1,1])e.tube([[t*.5,2.12,-1.56],[t*.5,2.22,-.75],[t*.5,2.25,0],[t*.5,2.22,.75],[t*.5,2.12,1.56]],.036,pt,{n:8,steps:16});for(let t=-4;t<=4;t++)e.bar([-.5,2.25-.008*t*t,t*.3],[.5,2.25-.008*t*t,t*.3],.022,Pa,7)},swingBay(e){El(e,!1)},swingToddler(e){El(e,!0)},basketSwing(e){for(const t of[-1,1])e.tube([[t*1.7,0,-1],[t*1.62,1.5,-.4],[t*1.5,2.5,0],[t*1.62,1.5,.4],[t*1.7,0,1]],.055,Ie,{n:8,steps:20});e.bar([-1.5,2.5,0],[1.5,2.5,0],.06,Ie,10,!0),e.torus(0,.55,.06,.56,.06,mi,{n:7,m:26});for(let t=0;t<7;t++){const o=-.48+t*.16,a=Math.sqrt(.31-o*o);e.bar([o,.54,.06-a],[o,.54,.06+a],.011,gs,4),e.bar([-a,.53,.06+o],[a,.53,.06+o],.011,gs,4)}for(const[t,o]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.bar([t*.39,.58,.06+o*.39],[t*.62,2.44,0],.014,x2,5)},dome(e){const o=[0,.42,.78,1.12,1.42],a=[],s=(n,i,l,c)=>[1.75*Math.sin(n)*Math.cos((i+c)/l*wt),Math.max(0,1.75*Math.cos(n)-.2),1.75*Math.sin(n)*Math.sin((i+c)/l*wt)];o.forEach((n,i)=>{a.push(i===0?[[0,1.75-.2,0]]:Array.from({length:8},(l,c)=>s(n,c,8,i%2*.5)))});const r=(n,i)=>e.bar(n,i,.024,pt,6);for(let n=1;n<a.length;n++)for(let i=0;i<8;i++)n<a.length-1&&r(a[n][i],a[n][(i+1)%8]),n===1?i%2===0&&r(a[0][0],a[1][i]):(r(a[n][i],a[n-1][i]),r(a[n][i],a[n-1][(i+(n%2?1:7))%8]));for(let n=0;n<8;n++){const i=a[4][n];e.bar(i,[i[0]*1.01,0,i[2]*1.01],.026,pt,6),e.ball(...a[2][n],.05,Ie,7,5)}e.ball(0,1.75-.2,0,.075,_e,9,6)},netTower(e){const t=[0,3.9,0],o=6,a=2;e.post(0,0,0,3.95,.085,Ie,12),e.lathe([[.13,3.92],[.14,3.98],[.06,4.1],[0,4.12]],_e,14);const s=(r,n)=>{const i=n/o*wt,l=a*(1-r)+.1*r;return[l*Math.cos(i),.05+r*3.75,l*Math.sin(i)]};for(let r=0;r<o;r++){e.bar(s(0,r),t,.022,gs,6);for(const i of[.1,.22,.34,.46,.58,.7,.82])e.bar(s(i,r),s(i,r+1),.016,gs,4),i<.6&&e.ball(...s(i,r),.035,{c:"#12161b",m:ae},6,4);for(const i of[.1,.34,.58])e.bar(s(i,r),[0,.2+i*3.4,0],.015,gs,4);const n=s(0,r);e.post(n[0],-.05,n[2],.22,.075,Ie,9)}},spinner(e){e.lathe([[0,.18],[1,.18],[1.07,.21],[1.1,.26],[1.07,.31],[1,.33],[0,.33]],Vt,28),e.lathe([[.32,0],[.32,.18]],Ie,14);for(let t=0;t<6;t++)e.box(.5,.006,.02,Math.cos(t*1.047)*.66,.333,Math.sin(t*1.047)*.66,{c:"#26292c",m:ar},{ry:-t*1.047});for(let t=0;t<4;t++){const o=t/4*wt,a=Math.cos(o),s=Math.sin(o);e.tube([[a*.2,.33,s*.2],[a*.24,1,s*.24],[a*.6,1.07,s*.6],[a*.93,.84,s*.93],[a*.97,.33,s*.97]],.03,pt,{n:7,steps:14})}e.post(0,.33,0,.68,.07,Ie,10),e.add(e.place(Ur(.075),0,1.01,0),_e)},springRider(e){const t=[];for(let a=0;a<=30;a++){const s=a/30*Math.PI*8;t.push([Math.cos(s)*.12,.03+a/30*.34,Math.sin(s)*.12])}e.tube(t,.026,{c:"#2a2c2f",m:pe},{n:5,steps:60}),e.post(0,0,0,.03,.22,Pa,12),e.box(.26,.05,.72,0,.39,0,Xo);const o=[[-.5,.38],[.28,.38],[.42,.5],[.55,.55],[.64,.7],[.57,.93],[.4,1.02],[.22,.9],[.1,.68],[-.2,.62],[-.38,.75],[-.57,.74],[-.53,.52]];for(const a of[-1,1])e.plate(o,.05,a*.13,0,0,Vt,{ry:-Math.PI/2});for(const a of[-1,1])e.add(e.place(new ns(.045,10),a*.158,.86,.5,0,a*Math.PI/2),{c:"#16181a",m:ze});e.plate(xo(.3,.34,.08),.06,0,.66,-.1,_e,{rx:-Math.PI/2}),e.plate([[-.5,.5],[-.32,.5],[-.4,.72],[-.55,.7]],.2,0,.14,0,Vt,{ry:-Math.PI/2}),e.bar([-.28,.84,.24],[.28,.84,.24],.024,pt,8,!0),e.bar([-.26,.47,.14],[.26,.47,.14],.024,pt,8,!0)},seesaw(e){for(const o of[-1,1])e.bar([o*.26,0,0],[o*.07,.62,0],.05,Ie,9);e.bar([-.18,.62,0],[.18,.62,0],.065,Ie,10,!0);const t=o=>.66+o*.1;e.beam([0,t(-1.6),-1.6],[0,t(1.6),1.6],.12,.1,_e);for(const o of[-1,1])e.plate(xo(.34,.36,.09),.06,0,t(o*1.44)+.08,o*1.44,Vt,{rx:-Math.PI/2}),e.tube([[-.2,t(o*1.16)+.02,o*1.14],[-.2,t(o*1.16)+.34,o*1.14],[.2,t(o*1.16)+.34,o*1.14],[.2,t(o*1.16)+.02,o*1.14]],.024,pt,{n:7,steps:14}),e.bar([0,t(o*1.5)-.05,o*1.5],[0,t(o*1.5)-.24,o*1.5],.07,mi,8,!0)},balanceBeam(e){for(const t of[-1.15,0,1.15])e.post(0,0,t,.28,.0635,Ie,9);e.tube([[-.12,.32,-1.3],[.16,.32,-.5],[-.16,.32,.5],[.12,.32,1.3]],.085,_e,{n:8,steps:20})},boulder(e){const t=new ir(1,2),o=t.attributes.position;for(let a=0;a<o.count;a++){const s=o.getX(a),r=o.getY(a),n=o.getZ(a),i=1+.13*Math.sin(s*3.1+r*2.3)+.1*Math.sin(n*4.2-r*3.7)+.06*Math.sin(s*7.1+n*6.3);o.setXYZ(a,s*i*.95,Math.max(-.1,r*i*.72+.42),n*i*.78)}t.deleteAttribute("normal"),t.computeVertexNormals(),e.add(t,{c:"#8d867a",m:Xt});for(const[a,s,r]of[[.5,.55,.66],[.1,.85,.72],[-.35,.5,.74],[-.75,.75,.35],[.82,.8,.12]])e.add(e.place(new ir(.075,0),a,s,r),_e)},sandbox(e){for(const t of[-1,1])e.box(1.06,.3,.07,0,.13,t*.5,Us),e.box(.07,.3,1,t*.5,.13,0,Us);e.box(1.1,.03,.12,0,.29,.49,Us).box(1.1,.03,.12,0,.29,-.49,Us).box(.12,.03,1,.49,.288,0,Us).box(.12,.03,1,-.49,.288,0,Us),e.box(.96,.02,.96,0,.16,0,z4)},playHouse(e){for(const o of[-.8,.8])for(const a of[-.64,.64])e.post(o,0,a,1.5,.0635,Ie,9);o0(e,1.5,.82,0,.5,-.64,Xo,{holes:[Gs(-.35,.06,.18,14),ri(xo(.36,.36,.05),.35,.06)]});for(const o of[-1,1])e.plate(xo(1.18,.82,.06,2),.045,o*.8,.5,0,Xo,{ry:Math.PI/2,holes:[Gs(0,.08,.2,14)]});e.plate(xo(1.5,.34,.05,2),.05,0,.68,.6,_e,{rx:-Math.PI/2}),((o,a)=>e.sheet([[[o,1.42,-.88],[a,2.08,-.88]],[[o,1.42,0],[a,2.06,0]],[[o,1.42,.88],[a,2.08,.88]]],.05,Ea))(1.04,0),e.sheet([[[0,2.08,-.88],[-1.04,1.42,-.88]],[[0,2.06,0],[-1.04,1.42,0]],[[0,2.08,.88],[-1.04,1.42,.88]]],.05,Ea),e.bar([0,2.09,-.9],[0,2.09,.9],.045,_e,8,!0),e.plate([[-.8,1.5],[.8,1.5],[0,2.02]],.04,0,0,-.62,Xo,{holes:[Gs(0,1.68,.11,12)]})},music(e){for(const t of[-1,1])e.post(t*.62,0,0,1.35,.055,Ie,9);e.bar([-.62,1.3,0],[.62,1.3,0],.04,Ie,8,!0),e.bar([-.62,.45,0],[.62,.45,0],.03,Ie,8);for(let t=0;t<7;t++)e.bar([-.48+t*.16,1.24,0],[-.48+t*.16,1.1-.07*t,0],.045,[_e,Vt,Ea][t%3],9,!0)},shadeSail(e){const s=[];for(const[r,n,i]of[[-3,-3,3.7],[3,-3,3],[3,3,3.7],[-3,3,3]])e.bar([r*1.06,0,n*1.06],[r,i+.1,n],.1,Ie,11,!0),e.post(r*1.06,0,n*1.06,.12,.2,Y0,12);for(let r=0;r<=10;r++){const n=[],i=r/10;for(let l=0;l<=10;l++){const c=1-l/10,f=.42*(4*c*(1-c))*((i-.5)*2)**2*Math.sign(.5-i),h=.42*(4*i*(1-i))*((c-.5)*2)**2*Math.sign(.5-c),d=(1-c)*(1-i)*3.7+c*(1-i)*3+c*i*3.7+(1-c)*i*3;n.push([-3+6*c+h,d-.16*Math.sin(c*Math.PI)*Math.sin(i*Math.PI),-3+6*i+f])}s.push(n)}e.sheet(s,.014,{s:4,m:Xe})},ruleSign(e){for(const t of[-1,1])e.post(t*.46,0,0,1.8,.0635,Ie,9),e.add(e.place(Ur(.07),t*.46,1.8,0),_e);e.plate(xo(.98,.78,.06,2),.04,0,1.32,0,Xo),e.plate(xo(.84,.52,.03,1),.048,0,1.25,0,{c:"#ece8dc",m:ze}),e.box(.74,.08,.049,0,1.6,0,_e);for(let t=0;t<5;t++)e.box(.64-t%2*.12,.018,.052,-.04+t%2*-.05,1.44-t*.085,0,{c:"#4b5358",m:ze})},ramp(e){e.plate([[-.9,-.02],[.9,-.02],[-.75,.17],[-.9,.17]],1.5,0,0,0,Y0,{ry:-Math.PI/2});for(const t of[-1,1])e.box(.07,.12,1.7,t*.76,.1,0,{c:"#3c4044",m:ze})},sprayArch(e){const t=[];for(let o=0;o<=12;o++){const a=o/12*Math.PI;t.push([Math.cos(a)*1.1,1.25+Math.sin(a)*1,0])}e.tube([[1.1,0,0],...t,[-1.1,0,0]],.075,pt,{n:9,steps:34});for(let o=1;o<8;o++){const a=o/8*Math.PI,s=Math.cos(a)*1.04,r=1.25+Math.sin(a)*.94;e.bar([s,r,0],[s*.96,.03,.12],.006,{c:"#cfe2ea",m:ae},3)}},sprayPost(e){e.lathe([[.14,0],[.12,.1],[.08,.3],[.075,1.5],[.13,1.58],[.12,1.68],[0,1.72]],pt,12);for(let t=0;t<6;t++){const o=t/6*wt,a=Math.cos(o),s=Math.sin(o);e.tube([[a*.12,1.62,s*.12],[a*.5,1.75,s*.5],[a*.85,1.1,s*.85],[a*1,.02,s*1]],.006,{c:"#cfe2ea",m:ae},{n:3,steps:8})}},sprayFlower(e){e.tube([[0,0,0],[.06,.9,0],[-.05,1.7,0],[.05,2.15,0]],.06,{c:"#3f8d4b",m:ae},{n:8,steps:14});for(let t=0;t<6;t++){const o=t/6*wt;e.add(e.place(new Es(.26,9,6),.05+Math.cos(o)*.34,2.22,Math.sin(o)*.34),t%2?Vt:_e)}e.ball(.05,2.28,0,.2,{c:"#e9c126",m:ae},10,6,.7);for(let t=0;t<5;t++){const o=t/5*wt;e.bar([.05+Math.cos(o)*.3,2.1,Math.sin(o)*.3],[.05+Math.cos(o)*.42,.02,Math.sin(o)*.42],.006,{c:"#cfe2ea",m:ae},3)}},sprayBucket(e){e.post(-.9,0,0,3.6,.1,Ie,11),e.tube([[-.9,3.4,0],[-.6,3.7,0],[0,3.75,0],[.5,3.6,0]],.07,pt,{n:8,steps:12}),e.lathe([[0,2.5],[.36,2.5],[.5,3.1],[.52,3.14],[.47,3.14],[.36,2.62],[0,2.6]],Vt,18,.35,0,0),e.torus(.35,3.12,0,.51,.03,_e,{n:5,m:22});for(const t of[-1,1])e.bar([.35,3.1,t*.5],[.35,3.62,t*.12],.02,Pa,6)}};function El(e,t){e.bar([-1.7,2.45,0],[1.7,2.45,0],.06,Ie,11,!0);for(const s of[-1,1]){for(const r of[-1,1])e.bar([s*1.7,2.45,0],[s*(1.7+.02),0,r*1.08],.052,Ie,9),e.post(s*(1.7+.02),0,r*1.08,.05,.11,Y0,9);e.ball(s*1.7,2.45,0,.1,_e,10,7)}for(const[s,r]of[[-.8,.1],[.8,-.06]]){const n=t?.2:.25;for(const i of[-1,1]){e.post(s+i*n,2.45-.14,0,.1,.03,Pa,7);const l=13;for(let c=0;c<l;c++){const f=c/l,h=(c+1.04)/l,d=u=>[s+i*(n+(t?.02:-.01)*u),2.45-.13-(2.45-.13-.66)*u,r*u];e.bar(d(f),d(h),c%2?.015:.011,x2,4)}e.bar([s+i*n,.7,r],[s+i*n,.6,r],.02,{c:"#17181a",m:ae},6)}if(t){const i=[];for(const[l,c]of[[.82,.21],[.72,.215],[.6,.2],[.5,.15],[.46,.06]])i.push(Array.from({length:13},(f,h)=>{const d=-h/12*wt;return[s+Math.cos(d)*c,l,r+Math.sin(d)*c*.86]}));e.sheet(i,.03,mi),e.torus(s,.82,r,.215,.026,{c:"#232528",m:ae},{n:5,m:18})}else{const i=[];for(let l=0;l<=6;l++){const c=l/6*2-1;i.push([[s+c*.25,.61-.11*(1-c*c),r-.085],[s+c*.25,.6-.11*(1-c*c),r],[s+c*.25,.61-.11*(1-c*c),r+.085]])}e.sheet(i,.026,mi)}}}function On(e,t,o=[[0,Be],[.22,Be-.01],[.38,Be-.1],[.8,.94],[1.3,.62],[1.8,.34],[2.06,.265],[2.45,.24]]){const s=o.map(([r,n],i)=>{const l=i===0?.17:i===o.length-1?.1:.23;return[[t+.24+.055,n+l-.02,r],[t+.24+.04,n+l,r],[t+.24+.005,n+l*.6,r],[t+.24-.06,n,r],[t-.24+.06,n,r],[t-.24-.005,n+l*.6,r],[t-.24-.04,n+l,r],[t-.24-.055,n+l-.02,r]]});e.sheet(s,.035,Vt);for(const r of[1,6])e.tube(s.map(n=>n[r]),.03,Vt,{n:6,steps:22});for(const r of[-1,1])e.post(t+r*.17,0,2.2,.25,.045,Ie,8),e.bar([t+r*.22,o[4][1]-.02,o[4][0]],[t+r*.22,0,o[4][0]+.06],.036,Ie,7)}function Hn(e,t,o){const a=xo(o+.34,1,.16),s=ri(xo(o-.02,.74,.2),0,-.13);e.plate(ri(a,t,Be+.52),.05,0,0,.02,Xo,{holes:[ri(s,t,Be+.52)]}),e.tube([[t-o/2-.06,Be+.78,.1],[t-o/2+.02,Be+.86,.16],[t+o/2-.02,Be+.86,.16],[t+o/2+.06,Be+.78,.1]],.026,pt,{n:6,steps:10})}function Ur(e){return new Es(e,10,3,0,wt,0,Math.PI/2)}const F4={slideBanked:220,climbRungs:180,posts:240,deck:240,rail:140,panel:180,beadPanel:170,arch:130,roofPeak:260,roofBarrel:260,roofLeaf:260,slideStraight:220,slideDouble:220,slideWave:220,slideSpiral:220,slideTube:220,stairs:180,climbWall:190,climbNet:140,climbArch:150,podSteps:140,firePole:130,bridge:180,tunnel:200,monkeyBars:190,swingBay:220,swingToddler:220,basketSwing:200,dome:200,netTower:240,spinner:160,springRider:120,seesaw:140,balanceBeam:120,boulder:200,sandbox:160,playHouse:200,music:140,shadeSail:340,ruleSign:140,ramp:120,sprayArch:200,sprayPost:160,sprayFlower:200,sprayBucket:240},N4=new Set(["arch","ruleSign","ramp"]);function O4(e){const t={};for(const[o,a]of Object.entries(L4)){const s=new ho;a(s),t["play."+o]=e(s.build(),F4[o],!N4.has(o))}return t}const vo={s:1,m:pe},ft={c:"#a5abae",m:pe},vs={c:"#25282b",m:pe},ut={c:"#e8e8e4",m:ae},Gr={c:"#d2541c",m:pe},Ws={c:"#b9bec1",m:pe},Wr={c:"#1f3a2c",m:pe},Ta={c:"#a29d93",m:Xt},H4={c:"#a98a64",m:Xt},Qr={c:"#e0b01c",m:pe},Vr={c:"#7d6146",m:Ot},U4={netPost(e){e.post(0,0,0,1.07,.045,Wr,9),e.ball(0,1.07,0,.047,Wr,8,5),e.box(.09,.14,.07,0,.62,.05,vs)},netPostTall(e){e.post(0,0,0,2.5,.05,vo,9),e.ball(0,2.5,0,.052,vo,8,5),e.post(0,0,0,1.7,.09,{c:"#26456b",m:Xe},10)},netBand(e){e.box(1,.065,.012,0,0,0,ut)},centreStrap(e){e.box(.05,.9,.014,0,.45,0,ut)},hoop(e){e.tube([[0,0,-1.25],[0,2.1,-1.25],[0,2.9,-1.1],[0,3.2,-.5],[0,3.2,-.06]],.07,vo,{n:9,steps:18}),e.bar([0,2.75,-1.14],[0,3.5,-.05],.03,vo,6);const t=.915,o=.535,a=3.425;e.box(t*2,o*2,.03,0,a,0,{c:"#eceeee",m:ae});const s=(r,n,i,l)=>{e.box(Math.abs(i-r)+.05,Math.abs(l-n)+.05,.034,(r+i)/2,a+(n+l)/2,0,{c:"#b0302a",m:ae})};s(-t+.03,o-.03,t-.03,o-.03),s(-t+.03,-o+.03,t-.03,-o+.03),s(-t+.03,-o+.03,-t+.03,o-.03),s(t-.03,-o+.03,t-.03,o-.03),s(-.3,-.36,.3,-.36),s(-.3,.1,.3,.1),s(-.3,-.36,-.3,.1),s(.3,-.36,.3,.1),e.torus(0,3.05,.38,.2286,.014,Gr,{n:5,m:18}),e.box(.16,.1,.18,0,3.04,.08,Gr);for(let r=0;r<9;r++){const n=r/9*Math.PI*2,i=(r+.5)/9*Math.PI*2,l=[Math.cos(n)*.22,3.04,.38+Math.sin(n)*.22],c=[Math.cos(i)*.15,2.82,.38+Math.sin(i)*.15],f=[Math.cos(n)*.12,2.62,.38+Math.sin(n)*.12];e.bar(l,c,.006,ut,3).bar(c,f,.006,ut,3),e.bar([Math.cos((r+1)/9*Math.PI*2)*.22,3.04,.38+Math.sin((r+1)/9*Math.PI*2)*.22],c,.006,ut,3)}},soccerGoal(e){for(const s of[-1,1])e.post(s*3.66,0,0,2.44+.06,.06,ut,9),e.bar([s*3.66,2.44,0],[s*3.66,2.44,-.9],.03,ut,6),e.bar([s*3.66,2.44,-.9],[s*3.66,.03,-2],.03,ut,6),e.bar([s*3.66,.03,0],[s*3.66,.03,-2],.03,ut,6);e.bar([-3.66,2.44,0],[3.66,2.44,0],.06,ut,9),e.bar([-3.66,.03,-2],[3.66,.03,-2],.03,ut,6)},footballGoal(e){e.tube([[0,0,-1.9],[0,1.7,-1.9],[0,2.6,-1.6],[0,3,-.8],[0,3.05,0]],.09,Qr,{n:9,steps:16}),e.bar([-3.55,3.05,0],[3.55,3.05,0],.07,Qr,9,!0);for(const t of[-1,1])e.post(t*3.55,3,0,6.1,.05,Qr,8);e.post(0,0,-1.9,1.8,.26,{c:"#2a4a7a",m:Xe},12)},lacrosseGoal(e){for(const o of[-1,1])e.post(o*.915,0,0,1.83,.025,Gr,7),e.bar([o*.915,1.83,0],[0,.03,-2.1],.012,ut,5),e.bar([o*.915,.03,0],[0,.03,-2.1],.02,Gr,6);e.bar([-.915,1.83,0],[.915,1.83,0],.025,Gr,7,!0)},hockeyGoal(e){const a={c:"#b3211f",m:pe};for(const s of[-1,1])e.post(s*.915,0,0,1.22,.03,a,8),e.tube([[s*.915,1.22,0],[s*.915*.9,1.22-.02,-.5],[s*.915*.8,.03,-1.05]],.018,ut,{n:5,steps:6}),e.tube([[s*.915,.03,0],[s*.915,.03,-.7],[s*.915*.55,.03,-1.1],[0,.03,-1.12]],.025,a,{n:6,steps:8});e.bar([-.915,1.22,0],[.915,1.22,0],.03,a,8,!0),e.bar([-.915*.9,1.22-.02,-.5],[.915*.9,1.22-.02,-.5],.018,ut,5)},teamBench(e){e.box(4.5,.045,.28,0,.46,0,Ws),e.box(4.5,.22,.04,0,.78,-.2,Ws);for(const t of[-2,-.67,.67,2])e.bar([t,0,.12],[t,.46,.02],.025,ft,6),e.bar([t,0,-.2],[t,.9,-.22],.025,ft,6),e.bar([t,.44,-.2],[t,.44,.13],.02,ft,5)},dugout(e){e.box(7,.1,2.3,0,.03,0,Ta);for(const o of[-3.5,0,3.5])e.post(o,0,-1.05,2.35,.04,vo,8),e.post(o,0,1.05,2.6,.04,vo,8),e.bar([o,2.35,-1.05],[o,2.6,1.05],.03,vo,6);e.add(e.place(new vr(7.5,.06,2.75),0,2.53,0,-.118),{s:4,m:pe}),e.box(7.5,.18,.05,0,2.68,1.36,{s:4,m:pe}),e.box(6.8,.05,.32,0,.5,-.75,Ws),e.box(6.8,.24,.04,0,.82,-.98,Ws);for(const o of[-3.1,-1,1,3.1])e.box(.06,.48,.3,o,.26,-.75,ft);e.box(7,.95,.05,0,.55,-1.09,{s:1,m:pe});for(const o of[-1,1])e.box(.05,.95,2.1,o*3.5,.55,0,{s:1,m:pe}),e.bar([o*3.5,1.6,-1.05],[o*3.5,1.6,1.05],.02,vo,5);e.bar([-3.5,1.15,1.05],[-.7,1.15,1.05],.025,vo,6),e.bar([.7,1.15,1.05],[3.5,1.15,1.05],.025,vo,6)},bleacher(e){for(let t=0;t<5;t++){const o=.42+t*.3,a=-t*.62;e.box(4.5,.05,.25,0,o,a,Ws),t&&e.box(4.5,.045,.28,0,o-.3,a+.32,Ws)}for(const t of[-2,0,2])e.bar([t,.04,.2],[t,.04,-2.75],.03,ft,5),e.bar([t,.06,.1],[t,1.6,-2.6],.03,ft,5),e.bar([t,.04,-2.6],[t,2.55,-2.75],.03,ft,5),e.bar([t,.04,-1.3],[t,1.02,-1.3],.025,ft,5),e.bar([t,.04,-2.4],[t,1,-1.25],.02,ft,4);for(const t of[1.95,2.25,2.55])e.bar([-2.25,t,-2.72],[2.25,t,-2.72],.022,ft,5);for(const t of[-1,1])e.bar([t*2.25,2.55,-2.72],[t*2.25,1.5,-.9],.022,ft,5),e.bar([t*2.25,1.5,-.9],[t*2.25,.6,-.9],.022,ft,5)},base(e){e.box(.38,.07,.38,0,.035,0,{c:"#f0efe9",m:Xe})},mound(e){e.lathe([[2.75,-.05],[2.6,.015],[1.9,.08],[1.1,.17],[.5,.245],[0,.25]],H4,22),e.box(.61,.03,.15,0,.262,0,{c:"#f0efe9",m:ae})},foulPole(e){e.post(0,0,0,6.1,.06,Qr,8),e.box(.45,3.4,.02,.24,4.2,0,Qr)},scoreboard(e){for(const t of[-2.2,2.2])e.box(.2,4.6,.2,t,2.3,-.12,vo);e.box(5.6,2.3,.22,0,3.9,0,{s:4,m:ze}),e.box(5.2,.42,.02,0,4.72,.12,ut);for(let t=0;t<2;t++)for(let o=0;o<8;o++){e.box(.4,.46,.02,-1.7+o*.56,4.15-t*.62,.12,{c:"#121315",m:ae}),e.box(.2,.05,.022,-1.7+o*.56,4.3-t*.62,.122,{c:"#7c2a12",m:_o}),e.box(.2,.05,.022,-1.7+o*.56,4-t*.62,.122,{c:"#7c2a12",m:_o});for(const a of[-1,1])e.box(.05,.3,.022,-1.7+o*.56+a*.1,4.15-t*.62,.122,{c:"#7c2a12",m:_o})}for(let t=0;t<2;t++)e.box(.7,.3,.02,-2.35,4.15-t*.62,.12,ut);for(let t=0;t<3;t++)e.box(.62,.3,.02,-1.4+t*1.4,3.02,.12,{c:"#c9962a",m:ae})},umpireChair(e){for(const t of[-.4,.4])for(const o of[-.55,.45])e.bar([t,0,o],[t*.6,1.85,o*.35],.028,Wr,6);for(const t of[.4,.8,1.2,1.6])e.bar([-.36+t*.06,t,.45-t*.15],[.36-t*.06,t,.45-t*.15],.02,Wr,5);e.box(.55,.05,.45,0,1.88,-.05,ut),e.box(.55,.5,.04,0,2.16,-.27,ut),e.box(.6,.04,.4,0,1.7,.12,Wr)},gate(e){for(const[t,o]of[[[0,.1,0],[0,1.9,0]],[[0,1.9,0],[1.12,1.9,0]],[[1.12,1.9,0],[1.12,.1,0]],[[1.12,.1,0],[0,.1,0]]])e.bar(t,o,.022,vo,6,!0);e.bar([0,1.05,0],[1.12,1.05,0],.018,vo,6),e.box(.05,.14,.06,1.08,1.1,0,vs)},flag(e){e.post(0,0,0,2.15,.012,{c:"#e9e6da",m:ae},6);const t=[];for(let o=0;o<=4;o++){const a=o/4;t.push([[a*.5,2.1-a*.05,Math.sin(a*5)*.05],[a*.5,1.78+a*.04,Math.sin(a*5+.4)*.05]])}e.sheet(t,.004,{s:6,m:H0}),e.disc(0,.012,0,.055,{c:"#101010",m:ze},12)},cornerFlag(e){e.post(0,0,0,1.5,.014,{c:"#e6c32a",m:ae},7);const t=[];for(let o=0;o<=3;o++){const a=o/3;t.push([[a*.36,1.49-a*.02,Math.sin(a*4)*.035],[a*.34,1.2+a*.03,Math.sin(a*4+.5)*.035]])}e.sheet(t,.004,{s:3,m:H0})},pylon(e){e.box(.1,.46,.1,0,.23,0,{c:"#e2571c",m:ae})},rugbyGoal(e){for(const t of[-1,1])e.post(t*2.8,0,0,7.5,.055,ut,9),e.post(t*2.8,0,0,1.8,.2,{c:"#24508a",m:Xe},12);e.bar([-2.8,3,0],[2.8,3,0],.05,ut,9)},wicket(e){for(const t of[-.1,0,.1])e.post(t,0,0,.71,.018,Vr,7);e.box(.24,.02,.025,0,.72,0,Vr)},pitchScreen(e){for(const[t,o]of[[[-1,0,0],[-1,2.1,0]],[[-1,2.1,0],[.1,2.1,0]],[[.1,2.1,0],[.1,1.2,0]],[[.1,1.2,0],[1,1.2,0]],[[1,1.2,0],[1,0,0]],[[-1,.02,0],[1,.02,0]]])e.bar(t,o,.024,ft,7,!0);for(const t of[-1,1])e.bar([t,.02,-.5],[t,.02,.5],.024,ft,6)},stake(e){e.post(0,0,0,.38,.014,ft,7),e.box(1.1,.06,.06,0,.03,-.6,Vr)},archeryTarget(e){for(const a of[-1,1])e.bar([a*.55,0,.1],[a*.2,1.75,-.1],.03,Vr,6);e.bar([0,0,-.7],[0,1.6,-.12],.03,Vr,6);const t=-.12,o=[["#e8e6df",.61],["#1d1f22",.49],["#2f78b8",.37],["#c2302a",.25],["#e2c02c",.13]];e.box(1.3,1.3,.2,0,1.12,0,{c:"#b89a5c",m:Ot},{rx:t}),o.forEach(([a,s],r)=>e.add(e.place(new ns(s,24),0,1.12+.012*r*0,.104+r*.003,t),{c:a,m:ze}))},tableTennis(e){e.box(2.74,.06,1.525,0,.73,0,{c:"#1f5a86",m:ae}),e.box(2.74,.064,.02,0,.732,0,ut);for(const t of[-1,1])e.box(.03,.066,1.525,t*1.355,.731,0,ut),e.box(2.74,.066,.02,0,.731,t*.752,ut),e.box(.16,.7,1.1,t*.85,.35,0,Ta);e.box(.02,.15,1.6,0,.83,0,{c:"#70767a",m:pe})},lightPole(e){e.post(0,0,0,1.1,.34,Ta,12,.32),e.post(0,1,0,17,.2,ft,10,.11);for(const t of[17.2,18]){e.box(3.4,.12,.12,0,t,0,ft);for(const o of[-1.4,-.47,.47,1.4])e.box(.56,.46,.3,o,t+.06,.2,vs,{rx:.42}),e.add(e.place(new sa(.48,.38),o,t,.37,.42),{c:"#f4f0e2",m:_o})}e.box(.5,.8,.3,0,2.2,-.3,vs)},courtLight(e){e.post(0,0,0,.6,.22,Ta,10),e.post(0,.5,0,6.6,.09,vs,9,.06),e.bar([0,7,0],[0,7.15,1.1],.04,vs,6),e.box(.62,.12,.5,0,7.12,1.25,vs),e.add(e.place(new sa(.54,.42),0,7.055,1.25,Math.PI/2),{c:"#f4f0e2",m:_o})},skateQuarter(e){const t=[];for(let o=0;o<=7;o++){const a=o/7*1.2,s=1.95;t.push([[1.8,s-Math.cos(a)*s,1.82-Math.sin(a)*s],[-1.8,s-Math.cos(a)*s,1.82-Math.sin(a)*s]])}e.sheet(t.reverse(),.03,Ta),e.box(3.6,.06,.9,0,1.22,-.45,Ta),e.bar([-1.8,1.25,0],[1.8,1.25,0],.03,ft,7,!0),e.box(3.6,1.2,.06,0,.6,-.9,Ta);for(const o of[-1,1])e.plate([[-.9,0],[1.82,0],[1.2,.1],[.6,.42],[.2,.85],[0,1.22],[-.9,1.22]],.05,o*1.8,0,0,Ta,{ry:-Math.PI/2}),e.bar([o*1.75,1.25,-.88],[o*1.75,2.2,-.88],.02,ft,5);e.bar([-1.75,2.2,-.88],[1.75,2.2,-.88],.02,ft,5)},skateBox(e){e.box(3.2,.42,1.1,0,.21,0,Ta);for(const t of[-1,1])e.bar([-1.6,.42,t*.55],[1.6,.42,t*.55],.028,ft,6,!0)},skateRail(e){e.bar([-1.6,.42,0],[1.6,.42,0],.03,ft,8,!0);for(const t of[-1.3,1.3])e.bar([t,0,0],[t,.42,0],.025,ft,6),e.box(.2,.01,.2,t,.006,0,ft)}},G4={netPost:150,netPostTall:180,netBand:170,centreStrap:90,hoop:230,soccerGoal:280,footballGoal:420,lacrosseGoal:200,hockeyGoal:230,teamBench:170,dugout:320,bleacher:280,base:110,mound:160,foulPole:320,scoreboard:420,umpireChair:150,gate:110,flag:220,cornerFlag:140,pylon:120,rugbyGoal:420,wicket:100,pitchScreen:140,stake:80,archeryTarget:170,tableTennis:150,lightPole:700,courtLight:340,skateQuarter:240,skateBox:170,skateRail:130},W4=new Set(["netBand","centreStrap","base","mound","pylon","stake","gate"]),Q4={net(e){e([[-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0]],[[0,0],[1,0],[1,1],[0,1]])},soccerNet(e){e([[-3.66,.02,-2],[3.66,.02,-2],[3.66,2.44,-.9],[-3.66,2.44,-.9]],[[0,0],[7.3,0],[7.3,2.7],[0,2.7]]),e([[-3.66,2.44,-.9],[3.66,2.44,-.9],[3.66,2.44,0],[-3.66,2.44,0]],[[0,0],[7.3,0],[7.3,.9],[0,.9]]);for(const a of[-1,1])e([[a*3.66,0,0],[a*3.66,0,-2],[a*3.66,2.44,-.9],[a*3.66,2.44,0]],[[0,0],[2,0],[.9,2.44],[0,2.44]])},hockeyNet(e){e([[-.9*.9,.02,-1.08],[.9*.9,.02,-1.08],[.9*.9,1.2,-.5],[-.9*.9,1.2,-.5]],[[0,0],[1.6,0],[1.6,1.3],[0,1.3]]),e([[-.9*.9,1.2,-.5],[.9*.9,1.2,-.5],[.9,1.2,0],[-.9,1.2,0]],[[0,0],[1.6,0],[1.8,.5],[0,.5]]);for(const a of[-1,1])e([[a*.9,.02,0],[a*.9*.9,.02,-1.08],[a*.9*.9,1.2,-.5],[a*.9,1.2,0]],[[0,0],[1.1,0],[.5,1.2],[0,1.2]])},lacrosseNet(e){for(const o of[-1,1])e([[o*.915,0,0],[0,0,-2.1],[0,.01,-2.1],[o*.915,1.83,0]],[[0,0],[2.2,0],[2.2,.01],[0,1.83]]);e([[-.915,1.83,0],[.915,1.83,0],[0,.02,-2.1],[0,.02,-2.1]],[[0,0],[1.8,0],[.9,2.7],[.9,2.7]])},dugoutNet(e){for(const[o,a]of[[-3.5,-.7],[.7,3.5]])e([[o,1.15,1.05],[a,1.15,1.05],[a,2.55,1.05],[o,2.55,1.05]],[[0,0],[2.8,0],[2.8,1.4],[0,1.4]]);for(const o of[-1,1])e([[o*3.5,1,-1.05],[o*3.5,1,1.05],[o*3.5,2.55,1.05],[o*3.5,2.35,-1.05]],[[0,0],[2.1,0],[2.1,1.5],[0,1.3]]);for(const[o,a]of[[-3.5,-.7],[.7,3.5]])e([[o,.1,1.05],[a,.1,1.05],[a,1.15,1.05],[o,1.15,1.05]],[[0,0],[2.8,0],[2.8,1.05],[0,1.05]])},gateNet(e){e([[.02,.1,0],[1.1,.1,0],[1.1,1.9,0],[.02,1.9,0]],[[0,0],[1.08,0],[1.08,1.8],[0,1.8]])}},V4={net:260,soccerNet:230,lacrosseNet:150,hockeyNet:180,dugoutNet:220,gateNet:100};function j4(e){const t=[],o=[],a=[],s=[];e((n,i)=>{const l=new fe(...n[0]),c=new fe(...n[1]),f=new fe(...n[3]),h=new fe().crossVectors(c.sub(l),f.sub(l)).normalize(),d=t.length/3;n.forEach((u,p)=>{t.push(...u),o.push(h.x,h.y,h.z),a.push(...i[p])}),s.push(d,d+1,d+2,d,d+2,d+3)});const r=new lt;return r.setAttribute("position",new Je(t,3)),r.setAttribute("normal",new Je(o,3)),r.setAttribute("uv",new Je(a,2)),r.setAttribute("color",new Je(new Float32Array(t.length).fill(1),3)),r.setIndex(s),r.computeBoundingSphere(),r}function q4(e,t){const o={};for(const[a,s]of Object.entries(U4)){const r=new ho;s(r),o["sport."+a]=e(r.build(),G4[a],!W4.has(a))}for(const[a,s]of Object.entries(Q4))o["sport."+a]=t(j4(s),V4[a]);return o}const zt={s:1,m:pe},da={c:"#8a6a49",m:Ot},Tl={c:"#a5abae",m:pe},Qs={c:"#222528",m:pe},Un={c:"#a8a298",m:Xt},Vo={c:"#c9cfd2",m:pe},ka={c:"#eceae4",m:ae},kl={c:"#8a8378",m:Xt},Y4={bench(e){for(const t of[-.16,-.02,.12])e.box(1.8,.04,.12,0,.45,t,da);for(const[t,o]of[[.62,-.27],[.76,-.3],[.9,-.33]])e.box(1.8,.11,.035,0,t,o,da,{rx:-.2});for(const t of[-.72,.72])e.bar([t,0,.16],[t,.44,.14],.026,zt,6),e.bar([t,0,-.24],[t,.96,-.35],.026,zt,6),e.bar([t,.42,-.26],[t,.42,.16],.022,zt,6),e.tube([[t,.44,.14],[t,.66,.17],[t,.68,-.05],[t,.66,-.29]],.018,zt,{n:5,steps:8})},picnicTable(e){for(let t=-2;t<=2;t++)e.box(1.85,.04,.14,0,.75,t*.15,da);for(const t of[-1,1])for(const o of[-.07,.08])e.box(1.85,.04,.13,0,.45,t*.72+o,da);for(const t of[-.62,.62]){for(const o of[-1,1])e.beam([t,.73,o*.18],[t,.02,o*.62],.04,.09,zt);e.box(.05,.07,1.62,t,.41,0,zt)}e.beam([-.62,.4,0],[0,.72,0],.04,.05,zt),e.beam([.62,.4,0],[0,.72,0],.04,.05,zt)},grill(e){e.post(0,0,0,.82,.05,Qs,8),e.box(.5,.04,.4,0,.84,0,Qs),e.box(.5,.2,.03,0,.94,-.19,Qs),e.box(.03,.2,.4,.25,.94,0,Qs),e.box(.03,.2,.4,-.25,.94,0,Qs);for(let t=-4;t<=4;t++)e.bar([t*.052,1,-.18],[t*.052,1,.2],.007,Tl,4);e.bar([.25,1,.2],[.36,1,.26],.012,Tl,5)},bin(e){e.lathe([[.25,.05],[.29,.12],[.3,.82],[.27,.88]],zt,14);for(let t=0;t<14;t++){const o=t/14*Math.PI*2;e.box(.03,.72,.012,Math.cos(o)*.302,.48,Math.sin(o)*.302,zt,{ry:-o+Math.PI/2})}e.lathe([[.31,.86],[.31,.94],[.2,1.04],[.12,1.04]],Qs,14),e.disc(0,.9,0,.14,{c:"#0c0d0e",m:ze},12)},shelter(e){e.box(8.2,.14,6.2,0,0,0,Un);for(const s of[-3.6,0,3.6])for(const r of[-2.6,2.6])e.box(.24,2.6,.24,s,1.3,r,da),e.box(.5,.6,.5,s,.3,r,kl);for(const s of[-2.6,2.6])e.box(8.2,.26,.2,0,2.7,s,da);const t=2.78,o=4.35,a=3.5;for(const s of[-1,1])e.sheet([[[s*4.5,t-.15,s*a],[-s*4.5,t-.15,s*a]],[[s*4.5,o,0],[-s*4.5,o,0]]].reverse(),.09,{s:4,m:pe},{inner:{s:4,m:pe}});for(const s of[-3.6,0,3.6]){for(const r of[-1,1])e.beam([s,t-.12,r*2.75],[s,o-.14,0],.12,.2,da);e.box(.12,.2,5.2,s,2.72,0,da),e.beam([s,2.8,0],[s,o-.2,.001],.12,.12,da)}for(const s of[-1,1])e.plate([[-2.9,2.86],[2.9,2.86],[0,4.18]],.04,s*4.2,0,0,da,{ry:Math.PI/2})},canopy(e){for(const[a,s]of[[-2.1,-2.1],[2.1,-2.1],[2.1,2.1],[-2.1,2.1]])e.post(a,0,s,3.05,.06,{c:"#cfd2d3",m:pe},8),e.box(.3,.02,.3,a,.01,s,{c:"#9aa0a2",m:pe});for(const[a,s]of[[[-2.1,3,-2.1],[2.1,3,-2.1]],[[2.1,3,-2.1],[2.1,3,2.1]],[[2.1,3,2.1],[-2.1,3,2.1]],[[-2.1,3,2.1],[-2.1,3,-2.1]]])e.bar(a,s,.04,{c:"#cfd2d3",m:pe},6);const t=[0,4.05,0],o=[[-2.3,2.98,-2.3],[2.3,2.98,-2.3],[2.3,2.98,2.3],[-2.3,2.98,2.3]];for(let a=0;a<4;a++)e.sheet([[o[a],o[(a+1)%4]],[t,t]],.012,{s:4,m:Xe});e.box(.5,.25,.5,0,4.05,0,{s:4,m:Xe})},parkSign(e){for(const t of[-1,1])e.box(.42,1.35,.42,t*1.25,.67,0,kl),e.box(.5,.08,.5,t*1.25,1.38,0,Un);e.box(2.2,.85,.12,0,.86,0,{c:"#6b4d33",m:Ot}),e.box(2,.66,.14,0,.86,0,{s:1,m:ze});for(const[t,o]of[[1.4,.99],[1,.83]])e.box(t,.09,.15,0,o,0,{c:"#e6dcc0",m:ze});e.box(.5,.05,.15,0,.68,0,{c:"#e6dcc0",m:ze})},bikeRack(e){for(let t=-2;t<=2;t++)e.tube([[t*.62,0,-.02],[t*.62,.72,0],[t*.62+.14,.84,0],[t*.62+.28,.72,0],[t*.62+.28,0,.02]],.025,zt,{n:5,steps:10})},fountain(e){e.box(.3,.86,.3,0,.43,0,zt),e.lathe([[.06,.86],[.2,.88],[.22,.95],[.18,.94],[.02,.9]],Vo,12),e.bar([0,.92,-.1],[0,.99,-.02],.012,Vo,5)},lounger(e){for(const t of[-1,1]){e.bar([t*.28,.3,-.95],[t*.28,.3,.95],.02,zt,6);for(const o of[-.75,.8])e.bar([t*.28,0,o],[t*.28,.3,o],.02,zt,6)}for(let t=0;t<9;t++)e.box(.54,.018,.12,0,.315,-.28+t*.14,{s:5,m:Xe});for(let t=0;t<6;t++)e.box(.54,.018,.11,0,.36+t*.085,-.42-t*.09,{s:5,m:Xe},{rx:.75});e.bar([-.28,.31,-.36],[-.28,.86,-.95],.018,zt,5),e.bar([.28,.31,-.36],[.28,.86,-.95],.018,zt,5)},umbrella(e){e.lathe([[0,.1],[.26,.08],[.28,0]].reverse(),Un,12),e.post(0,.05,0,2.5,.024,ka,7);const t=8,o=1.45;for(let a=0;a<t;a++){const s=a/t*Math.PI*2,r=(a+1)/t*Math.PI*2,n=(s+r)/2,i=o*.955;e.sheet([[[0,2.62,0],[0,2.62,0],[0,2.62,0]],[[Math.cos(r)*o*.5,2.46,Math.sin(r)*o*.5],[Math.cos(n)*i*.5,2.43,Math.sin(n)*i*.5],[Math.cos(s)*o*.5,2.46,Math.sin(s)*o*.5]],[[Math.cos(r)*o,2.12,Math.sin(r)*o],[Math.cos(n)*i,2.1,Math.sin(n)*i],[Math.cos(s)*o,2.12,Math.sin(s)*o]]],.008,{s:a%2?4:6,m:Xe})}e.ball(0,2.66,0,.05,ka,6,4)},table(e){e.lathe([[.5,.7],[.52,.72],[.5,.74],[0,.74]],{s:5,m:ae},16),e.post(0,0,0,.7,.03,zt,6),e.lathe([[.3,0],[.28,.03],[0,.05]],zt,12);for(let t=0;t<4;t++){const o=t/4*Math.PI*2+.4,a=Math.cos(o)*.85,s=Math.sin(o)*.85;e.box(.42,.03,.42,a,.43,s,{s:5,m:Xe},{ry:-o}),e.box(.04,.42,.42,a+Math.cos(o)*.21,.66,s+Math.sin(o)*.21,{s:5,m:Xe},{ry:-o});for(const[r,n]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.bar([a+r*.17,0,s+n*.17],[a+r*.17,.42,s+n*.17],.015,zt,4)}},poolLadder(e){for(const t of[-1,1])e.tube([[t*.24,0,-.35],[t*.24,.55,-.3],[t*.24,.82,0],[t*.24,.6,.3],[t*.24,-.5,.32]],.022,Vo,{n:7,steps:16});for(const t of[-.15,-.4])e.box(.46,.03,.08,0,t,.32,Vo)},handRail(e){for(const t of[0])e.tube([[t,0,-.4],[t,.8,-.35],[t,.86,-.2],[t,.3,.8],[t,-.3,.9]],.022,Vo,{n:7,steps:16})},diveBoard(e){e.box(.5,.05,3.2,0,.62,.2,ka),e.box(.46,.56,.5,0,.3,-1,Un);for(const t of[-1,1])e.bar([t*.22,0,-.2],[t*.22,.6,-.2],.03,Vo,6),e.tube([[t*.28,.6,-1.3],[t*.28,1.3,-1.2],[t*.28,1.3,-.1],[t*.28,.6,0]],.02,Vo,{n:6,steps:10})},poolSlide(e){const t=[[0,1.7,-1.1],[0,1.66,-.8],[.12,1.3,-.2],[.2,.8,.5],[.1,.48,1],[0,.42,1.4]].map(([o,a,s])=>[[o+.3,a+.22,s],[o+.26,a+.02,s],[o,a-.05,s],[o-.26,a+.02,s],[o-.3,a+.22,s]]);e.sheet(t,.02,{c:"#4f93c0",m:ae});for(const o of[-1,1])e.bar([o*.28,0,-1.7],[o*.28,1.7,-1.15],.025,Vo,6),e.bar([o*.28,0,-.7],[o*.28,1.6,-.8],.025,Vo,6),e.tube([[o*.28,1.7,-1.15],[o*.28,2.25,-1.25],[o*.28,2.2,-.75],[o*.28,1.75,-.7]],.02,Vo,{n:6,steps:10});for(let o=1;o<6;o++)e.box(.56,.03,.1,0,o*.28,-1.7+o*.092,Vo)},guardChair(e){for(const t of[-.45,.45])for(const o of[-.6,.6])e.bar([t*1.3,0,o],[t*.75,1.9,o*.5],.035,ka,6);e.box(.75,.06,.6,0,1.9,-.02,ka),e.box(.75,.6,.05,0,2.22,-.3,ka);for(const t of[.45,.9,1.35])e.box(1-t*.2,.05,.1,0,t,.6-t*.15,ka)},pile(e){e.post(0,0,0,1,.13,{c:"#5c4a3a",m:Ot},9,.12)},dockBox(e){e.box(.9,.5,.5,0,.25,0,ka),e.box(.96,.06,.56,0,.52,0,ka)}},K4={canopy:420,bench:160,picnicTable:170,grill:120,bin:130,shelter:420,parkSign:200,bikeRack:120,fountain:100,lounger:120,umbrella:200,table:140,poolLadder:110,handRail:90,diveBoard:150,poolSlide:170,guardChair:160,pile:220,dockBox:120},X4=new Set(["poolLadder","handRail"]);function Z4(e){const t={};for(const[o,a]of Object.entries(Y4)){const s=new ho;a(s),t["site."+o]=e(s.build(),K4[o],!X4.has(o))}return t}const K0={c:"#e9e8e2",m:ae},ha={c:"#232629",m:pe},Eo={c:"#a5abae",m:pe},ni={c:"#6f5238",m:Ot},jr={c:"#1f4a33",m:pe},J4={c:"#1a1b1d",m:ze},Rl={c:"#d9d3c4",m:Xe},_4={c:"#e8bd1a",m:ae},$4=[50,75,100,125,150,175,200,250],ep=["abcdef","bc","abged","abgcd","fgbc","afgcd","afgedc","abc","abcdefg","abcdfg"];function tp(e,t,o,a,s,r,n){const i=r*.56,l=r*.17,c=i+l*1.3;[...String(t)].forEach((f,h,d)=>{const u=o+(h-(d.length-1)/2)*c,p=(g,v,m)=>e.box(m?i:l,m?l:r/2,.012,u+g,a+v,s,n);for(const g of ep[Number(f)]??"")({a:()=>p(0,r/2-l/2,!0),d:()=>p(0,-r/2+l/2,!0),g:()=>p(0,0,!0),b:()=>p(i/2-l/2,r/4,!1),c:()=>p(i/2-l/2,-r/4,!1),f:()=>p(-i/2+l/2,r/4,!1),e:()=>p(-i/2+l/2,-r/4,!1)})[g]()})}const w2={teeMarker(e){e.lathe([[0,0],[.085,.01],[.1,.06],[.085,.12],[.04,.15],[0,.152]],{s:6,m:ae},12),e.post(0,-.08,0,.08,.012,Eo,5)},teeSign(e){for(const t of[-1,1])e.box(.09,1.15,.09,t*.34,.56,0,ni);e.box(.86,.6,.05,0,1.02,0,ni),e.box(.78,.52,.06,0,1.02,0,{c:"#244434",m:ze}),e.plate([[-.1,-.2],[.02,-.2],[.1,-.02],[.06,.16],[-.06,.17],[-.02,0]],.066,.12,1.02,0,{c:"#79a557",m:ze});for(let t=0;t<4;t++)e.box(.2,.025,.066,-.22,1.14-t*.07,0,{c:"#dcd6bd",m:ze});e.box(.16,.14,.066,-.22,1.2-.36,0,{c:"#dcd6bd",m:ze})},ballWasher(e){e.post(0,0,0,.72,.035,jr,8),e.box(.17,.3,.15,0,.86,0,jr),e.ball(0,1.06,0,.045,{c:"#b3271f",m:ae},8,5),e.post(0,1,0,.05,.012,Eo,5),e.box(.12,.02,.2,0,.6,.06,jr)},yardPost(e){e.post(0,0,0,1.15,.045,K0,9);for(const t of[.45,.75])e.post(0,t,0,.14,.048,{s:6,m:ae},9);e.ball(0,1.15,0,.045,K0,8,4)},rake(e){e.bar([-.85,.03,0],[.85,.03,0],.013,{c:"#b89a62",m:Ot},5),e.box(.04,.03,.55,.86,.03,0,jr);for(let t=-3;t<=3;t++)e.box(.02,.05,.012,.88,0,t*.085,jr)},puttFlag(e){e.post(0,0,0,.62,.009,{c:"#e9e6da",m:ae},5),e.plate([[0,.6],[.16,.55],[0,.5]],.004,0,0,0,{s:6,m:H0})},bagStand(e){for(const t of[-1,1])e.bar([t*.22,0,.16],[t*.1,.85,0],.014,ha,5);e.bar([0,0,-.3],[0,.85,0],.014,ha,5),e.box(.4,.03,.03,0,.85,0,ha),e.box(.3,.26,.24,.55,.13,0,{c:"#2c5a3c",m:ae})},cart(e){const t={c:"#d3d5cc",m:ae},o={c:"#e4e0d2",m:ae};for(const a of[-.48,.48])for(const s of[-.78,.84])e.add(e.place(new Ht(.23,.23,.18,14),a,.23,s,0,0,Math.PI/2),J4),e.add(e.place(new Ht(.12,.12,.19,10),a,.23,s,0,0,Math.PI/2),{c:"#c7c9c8",m:pe});e.box(1.1,.1,2.2,0,.32,0,ha),e.plate([[.55,.36],[1.2,.36],[1.22,.55],[1.05,.74],[.62,.86],[.55,.8]],1.1,0,0,0,t,{ry:-Math.PI/2}),e.plate([[-1.15,.36],[-.35,.36],[-.35,.66],[-.95,.74],[-1.15,.66]],1.12,0,0,0,t,{ry:-Math.PI/2}),e.box(1.04,.14,.46,0,.74,-.3,Rl),e.box(1.04,.46,.1,0,1.04,-.58,Rl,{rx:-.14});for(const a of[-1,1])e.bar([a*.5,.84,.7],[a*.5,1.84,.5],.02,ha,6),e.bar([a*.5,.72,-.7],[a*.5,1.84,-.66],.02,ha,6),e.bar([a*.5,.74,-.14],[a*.5,.92,-.12],.016,ha,5);e.plate([[-.6,0],[.6,0],[.56,.06],[-.56,.06]],1.66,0,1.83,-.08,o,{}),e.plate([[-.46,.86],[.46,.86],[.46,1.8],[-.46,1.8]],.012,0,0,.6,{c:"#aebcc0",m:pe},{rx:0}),e.torus(-.24,1,.34,.17,.018,ha,{n:5,m:16,flat:!1}),e.bar([-.24,1,.34],[-.24,.7,.62],.018,ha,5);for(const a of[-1,1]){e.post(a*.25,.62,-.98,.78,.13,{c:a<0?"#22303f":"#6a1f22",m:Xe},10,.15);for(let s=0;s<3;s++)e.bar([a*.25+s*.05-.05,1.35,-.98],[a*.25+s*.07-.07,1.66,-1+s*.03],.014,Eo,4);e.ball(a*.25+.07,1.68,-.98,.045,ha,6,4)}for(const a of[-1,1])e.box(.12,.08,.03,a*.36,.62,1.2,{c:"#eef0ea",m:ae})},discBasket(e){const t={c:"#b9bec0",m:pe};e.post(0,0,0,1.52,.03,Eo,8),e.lathe([[.255,1.3],[.27,1.3],[.27,1.46],[.255,1.46]],_4,24),e.torus(0,1.3,0,.26,.012,Eo,{n:4,m:24}),e.torus(0,1.46,0,.26,.012,Eo,{n:4,m:24});for(let o=0;o<6;o++){const a=o/6*Math.PI*2;e.bar([0,1.46,0],[Math.cos(a)*.26,1.46,Math.sin(a)*.26],.008,Eo,4)}for(let o=0;o<12;o++){const a=o/12*Math.PI*2,s=Math.cos(a),r=Math.sin(a);e.tube([[s*.25,1.31,r*.25],[s*.14,1.02,r*.14],[s*.045,.83,r*.045]],.008,t,{n:3,steps:6}),o%2&&e.tube([[s*.15,1.31,r*.15],[s*.1,1.05,r*.1],[s*.04,.85,r*.04]],.007,t,{n:3,steps:5})}e.torus(0,.82,0,.33,.012,Eo,{n:4,m:24}),e.torus(0,.62,0,.33,.012,Eo,{n:4,m:24}),e.torus(0,.62,0,.16,.009,Eo,{n:4,m:18});for(let o=0;o<20;o++){const a=o/20*Math.PI*2,s=Math.cos(a),r=Math.sin(a);e.bar([s*.33,.62,r*.33],[s*.33,.82,r*.33],.006,Eo,4),o%2&&e.bar([0,.62,0],[s*.33,.62,r*.33],.007,Eo,4)}e.box(.12,.16,.02,0,1.6,0,{c:"#f1c322",m:ae})},discTee(e){e.box(1.5,.12,3.6,0,-.02,0,{c:"#a29d93",m:Xt});for(let t=-2;t<=2;t++)e.box(1.46,.004,.02,0,.042,t*.7,{c:"#85817a",m:Xt})},discSign(e){e.box(.1,1.5,.1,0,.74,0,ni),e.box(.5,.62,.04,0,1.28,.06,{c:"#e4e0d2",m:ze}),e.box(.5,.13,.045,0,1.52,.06,{s:6,m:ze}),e.plate([[-.12,-.22],[-.04,-.22],[.02,0],[.12,.14],[.04,.16],[-.08,.02]],.046,.02,1.25,.06,{c:"#5c8a4a",m:ze})}};for(const e of $4)w2[`yardBoard${e}`]=t=>{for(const o of[-1,1])t.box(.07,.9,.07,o*.45,.45,0,ni);t.box(1.3,.72,.05,0,1.05,0,K0);for(const o of[.032,-.032])tp(t,e,0,1.05,o,.46,{c:"#1a1c1e",m:ze})};const op={teeMarker:80,teeSign:150,ballWasher:110,yardPost:150,rake:60,puttFlag:100,bagStand:100,cart:240,discBasket:200,discTee:150,discSign:140},ap=new Set(["teeMarker","rake","puttFlag","discTee"]);function y2(e){const t={};for(const[o,a]of Object.entries(w2)){const s=new ho;a(s),t["golf."+o]=e(s.build(),op[o]??220,!ap.has(o))}return t}const Zv=Object.freeze(Object.defineProperty({__proto__:null,golfPieces:y2},Symbol.toStringTag,{value:"Module"})),Ra={c:"#8c9296",m:pe},Ba={c:"#25282b",m:pe},sp={c:"#ecebe6",m:ae},Bl={c:"#2f5a35",m:Xe},a0={c:"#1a1b1d",m:ze},A2={c:"#6f5238",m:Ot},rp=["abcdef","bc","abged","abgcd","fgbc","afgcd","afgedc","abc","abcdefg","abcdfg"];function np(e,t,o,a,s,r,n,i=.012){const l=r*.56,c=r*.17,f=l+c*1.3;[...String(t)].forEach((h,d,u)=>{const p=o+(d-(u.length-1)/2)*f,g=(v,m,b)=>e.box(b?l:c,b?c:r/2,i,p+v,a+m,s,n);for(const v of rp[Number(h)]??"")({a:()=>g(0,r/2-c/2,!0),d:()=>g(0,-r/2+c/2,!0),g:()=>g(0,0,!0),b:()=>g(l/2-c/2,r/4,!1),c:()=>g(l/2-c/2,-r/4,!1),f:()=>g(-l/2+c/2,r/4,!1),e:()=>g(-l/2+c/2,-r/4,!1)})[v]()})}const M2={netPole(e){e.post(0,0,0,40,.42,Ra,10,.2),e.box(1.1,.25,1.1,0,.1,0,{c:"#9c978c",m:Xt}),e.bar([-.9,39.6,0],[.9,39.6,0],.07,Ra,6),e.ball(0,40.05,0,.22,Ra,8,5)},flood(e){e.bar([0,20,0],[0,20,.7],.06,Ba,6);for(const t of[-.55,.55])e.box(.7,.55,.3,t,20.1,.85,Ba,{rx:.5}),e.add(e.place(new sa(.6,.45),t,19.98,1,.5),{c:"#f6f2e2",m:_o})},target(e){const t={s:6,m:ae},o={c:"#bfc3bd",m:Xe};e.lathe([[1,0],[1,.34],[.985,.43],[.95,.46],[.915,.4]],t,40),e.lathe([[.915,.4],[.66,.29]],o,40),e.lathe([[.66,.29],[.6,.265]],t,40),e.lathe([[.6,.265],[.31,.14]],o,40),e.lathe([[.31,.14],[.27,.122]],{c:"#f1f0ea",m:ae},40),e.lathe([[.27,.122],[.09,.05]],o,32),e.lathe([[.09,.05],[.07,.03],[0,.03]],{c:"#16171a",m:ze},16);for(let a=0;a<16;a++){const s=a/16*Math.PI*2,r=Math.cos(s),n=Math.sin(s);e.bar([r*.91,.405,n*.91],[r*.1,.06,n*.1],.004,{c:"#9fa39d",m:ae},3)}},balls(e){let t=7;const o=()=>(t=t*16807%2147483647,t/2147483647);for(let a=0;a<36;a++){const s=o()*6.283,r=Math.sqrt(o())*3.2;e.ball(Math.cos(s)*r,.021,Math.sin(s)*r,.021,{c:a%9?"#f2f1ea":"#e9c43a",m:ae},5,3)}},picker(e){const t={c:"#3d6b3e",m:ae};for(const o of[-.5,.5])for(const a of[-.75,.8])e.add(e.place(new Ht(.24,.24,.18,12),o,.24,a,0,0,Math.PI/2),a0);e.box(1.15,.12,2.1,0,.34,0,Ba),e.box(1.1,.5,.8,0,.62,.6,t),e.box(1,.14,.5,0,.74,-.25,{c:"#d9d3c4",m:Xe});for(const o of[-.55,.55])for(const a of[-.75,.95])e.bar([o,.4,a],[o,1.9,a*.95],.025,Ra,5);for(const o of[1.2,1.6,1.9])e.bar([-.55,o,-.75],[.55,o,-.75],.015,Ra,4),e.bar([-.55,o,.95],[.55,o,.95],.015,Ra,4),e.bar([-.55,o,-.75],[-.55,o,.95],.015,Ra,4),e.bar([.55,o,-.75],[.55,o,.95],.015,Ra,4);e.box(1.2,.04,1.8,0,1.92,.1,Ra),e.bar([0,.3,-1.05],[0,.3,-1.7],.03,Ba,5);for(const o of[-1.05,0,1.05])e.add(e.place(new Ht(.22,.22,.9,10),o,.22,-2.1,0,0,Math.PI/2),{c:"#b9bec0",m:pe}),e.bar([o,.45,-2.1],[0,.32,-1.7],.02,Ba,4)},bay(e){e.box(1.6,.03,1.6,0,.015,.6,Bl),e.post(0,.03,.6,.05,.02,a0,6),e.box(.55,1.1,.45,-1.5,.55,.2,{s:5,m:ae}),e.box(.42,.3,.03,-1.5,1.25,.44,{c:"#2c4f6e",m:_o}),e.box(1.1,.65,.05,1.4,1.55,-.9,{c:"#33597a",m:_o}),e.box(1.16,.7,.04,1.4,1.55,-.93,Ba),e.post(1.6,0,-.9,1.15,.03,Ba,6),e.box(2.6,.42,.85,0,.21,-2.6,{s:4,m:Xe}),e.box(2.6,.5,.2,0,.62,-2.95,{s:4,m:Xe}),e.box(1.2,.05,.6,0,.45,-1.7,A2),e.post(0,0,-1.7,.43,.05,Ba,6)},stall(e){e.box(1.5,.025,1.5,0,.0125,0,Bl),e.post(0,.025,.2,.04,.018,a0,6),e.box(.4,.12,.3,-.55,.06,-.45,{c:"#2a2c2f",m:ae});for(let t=0;t<7;t++)e.ball(-.65+t%4*.07,.15,-.5+Math.floor(t/4)*.08,.021,{c:"#f2f1ea",m:ae},5,3);e.box(.05,1.05,1.3,1.5,.52,-.1,{c:"#5a6a5e",m:ae}),e.box(.08,.06,1.32,1.5,1.07,-.1,Ba)}};for(const e of[50,75,100,125,150,175,200,250,300])M2[`yard${e}`]=t=>{for(const o of[-1,1])t.box(.12,1.9,.12,o*1.15,.95,0,A2);t.box(2.8,1.4,.08,0,1.95,0,sp),t.box(2.84,.12,.1,0,2.7,0,{c:"#b3271f",m:ae});for(const o of[.045,-.045])np(t,e,0,1.9,o,.95,{c:"#151719",m:ze},.014)};const ip={windmill(e){e.lathe([[.55,0],[.45,1.4],[.3,1.6],[0,1.6]],{s:5,m:Ot},8),e.lathe([[.34,1.6],[0,2.05]],{s:4,m:ae},8);for(let t=0;t<4;t++){const o=t*Math.PI/2+.3;e.box(.12,.9,.03,Math.cos(o)*0,1.55+Math.sin(o)*.45,.4,{s:6,m:Ot},{rx:0})}e.box(.36,.5,.05,0,.25,.5,{c:"#141516",m:ze})},bridge(e){e.sheet([[[-.7,.02,-.9],[.7,.02,-.9]],[[-.7,.35,0],[.7,.35,0]],[[-.7,.02,.9],[.7,.02,.9]]],.05,{s:2,m:Ot});for(const t of[-.72,.72])e.tube([[t,.3,-.9],[t,.75,0],[t,.3,.9]],.03,{s:1,m:Ot},{n:5,steps:8})},rocks(e){for(const[t,o,a]of[[0,0,.5],[.55,.2,.35],[-.4,.3,.3],[.2,-.45,.28]])e.ball(t,a*.55,o,a,{c:"#8a8378",m:Xt},7,5,.75)},lighthouse(e){e.lathe([[.45,0],[.32,1.6],[.36,1.65],[.36,1.7],[0,1.7]],{c:"#e8e6e0",m:ae},12);for(const t of[.4,1])e.lathe([[.43-t*.075,t],[.4-t*.075,t+.25]],{c:"#b3271f",m:ae},12);e.post(0,1.7,0,.35,.22,{c:"#f6f2e2",m:_o},10),e.lathe([[.26,2.05],[0,2.35]],{c:"#b3271f",m:ae},10)}},lp={netPole:1400,flood:600,target:420,balls:120,picker:260,bay:220,stall:180};function S2(e){const t={};for(const[o,a]of Object.entries(M2)){const s=new ho;a(s),t["range."+o]=e(s.build(),lp[o]??420,!/balls|target/.test(o))}for(const[o,a]of Object.entries(ip)){const s=new ho;a(s),t["mini."+o]=e(s.build(),160,!0)}return t}const Jv=Object.freeze(Object.defineProperty({__proto__:null,rangePieces:S2},Symbol.toStringTag,{value:"Module"}));function u1(){const e=new Map,t=new Map,o=(s,r,n)=>(s.has(r)||s.set(r,Sn(n(),r)),s.get(r)),a=s=>Math.round(s/20)*20;return{make:(s,r,n=!0)=>({geometry:s,material:o(e,a(r),qc),range:a(r),castShadow:n}),makeNet:(s,r)=>({geometry:s,material:o(t,a(r),()=>Yc({instanced:!0})),range:a(r),castShadow:!1})}}function cp(e=u1()){const{make:t,makeNet:o}=e;return{...O4(t),...q4(t,o),...Z4(t),...y2(t),...S2(t)}}const _v=Object.freeze(Object.defineProperty({__proto__:null,createRecreationPrototypes:cp,pieceFactories:u1},Symbol.toStringTag,{value:"Module"})),jo={c:"#9a7350",m:Ot},Il={c:"#6a4d36",m:Ot},qa={c:"#e6e3dc",m:ze},Vs={c:"#a5abae",m:pe},mo={c:"#222528",m:pe},Pl={c:"#9aa09f",m:pe},fp={c:"#5a5652",m:Xt},dp={c:"#8d867b",m:Xt},hp={c:"#3d2e22",m:Xt},up={c:"#48683a",m:ze},pp={c:"#57a9b8",m:ae},ms={s:5,m:ze},Gn={s:1,m:ze},gp=(e,t,o)=>[[-e/2,0],[e/2,0],[e/2,t],[0,o],[-e/2,t]],C2={shed(e){e.plate(gp(2.4,1.9,2.65),3,0,.08,0,ms),e.box(2.4+.1,.1,3+.1,0,.05,0,Il);for(const n of[-1,1])e.sheet([[[n*(2.4/2+.16),1.9-.03,3/2+.16],[n*(2.4/2+.16),1.9-.03,-3/2-.16]],[[0,2.65+.14,3/2+.16],[0,2.65+.14,-3/2-.16]]].map(i=>n>0?i:i.slice().reverse()),.06,fp);for(const n of[-1,1])for(const i of[-1,1])e.box(.09,1.9,.09,n*(2.4/2),.08+1.9/2,i*(3/2),Gn);const r=3/2+.015;e.box(1.34,1.72,.04,0,.96,r,Gn);for(const n of[-1,1])e.box(.6,1.62,.05,n*.31,.95,r+.012,ms),e.beam([n*.06,.2,r+.045],[n*.56,1.7,r+.045],.07,.02,Gn),e.box(.05,.12,.06,n*.06,.98,r+.04,mo);for(let n=0;n<7;n++)for(const i of[-1,1])e.box(.008,.012,3-.1,i*(2.4/2+.003),.35+n*.24,0,{c:"#4c4a46",m:ze});e.box(.5,.42,.03,-2.4/2,1.3,.1,{c:"#39464c",m:ae},{ry:Math.PI/2}).box(.58,.5,.02,-2.4/2,1.3,.1,Gn,{ry:Math.PI/2})},trampoline(e){e.disc(0,.88,0,1.95-.28,{c:"#121315",m:Xe},28),e.lathe([[1.95-.3,.88+.01],[1.95-.28,.88+.04],[1.95+.06,.88+.045],[1.95+.08,.88+.005]].reverse(),{s:3,m:Xe},24),e.torus(0,.88-.03,0,1.95,.028,Vs,{n:4,m:24});for(let a=0;a<4;a++){const s=a/4*Math.PI*2+.39,r=s+.62,n=i=>[Math.cos(i)*1.95,0,Math.sin(i)*1.95];e.bar([n(s)[0],.03,n(s)[2]],[n(r)[0],.03,n(r)[2]],.024,Vs,5);for(const i of[s,r])e.bar([n(i)[0],.03,n(i)[2]],[n(i)[0],.88-.03,n(i)[2]],.024,Vs,5)}for(let a=0;a<8;a++){const s=a/8*Math.PI*2+.39,r=Math.cos(s),n=Math.sin(s);e.tube([[r*(1.95+.02),.2,n*(1.95+.02)],[r*(1.95+.06),1.2,n*(1.95+.06)],[r*(1.95+.02),2.4,n*(1.95+.02)],[r*(1.95-.16),2.62,n*(1.95-.16)]],.024,{c:"#26282b",m:Xe},{n:4,steps:6})}e.torus(0,2.6,0,1.95-.16,.014,{c:"#26282b",m:Xe},{n:3,m:24})},trampolineNet:null,roundPool(e){e.lathe([[.985,0],[1,.03],[1,1.26],[1,1.28]],{s:5,m:pe},32),e.lathe([[1.035,1.26],[1.04,1.3],[.955,1.31],[.95,1.2]],qa,32),e.disc(0,1.16,0,.965,pp,32);for(let t=0;t<12;t++){const o=t/12*Math.PI*2;e.box(.035,1.28,.05,Math.cos(o)*1.012,.64,Math.sin(o)*1.012,qa,{ry:-o})}},poolSteps(e){for(const t of[-1,1])e.bar([t*.28,0,-.45],[t*.28,2,-.02],.022,qa,6),e.bar([t*.28,0,.4],[t*.28,2,.1],.022,qa,6);for(let t=1;t<5;t++)e.box(.54,.03,.11,0,t*.27,-.45+t*.06,qa),e.box(.54,.03,.11,0,t*.27,.4-t*.045,qa)},playset(e){for(const o of[-.7,.7])for(const a of[-.7,.7])e.box(.1,2.5,.1,o-1.3,1.25,a,jo);for(let o=-4;o<=4;o++)e.box(1.5,.035,.15,-1.3,1.35,o*.165,jo);for(const o of[-.72,.72])for(let a=0;a<6;a++)e.box(.1,.75,.025,-1.9+a*.24,1.8,o,jo);for(let o=0;o<6;o++)e.box(.025,.75,.1,-2.02,1.8,-.6+o*.24,jo);for(const o of[-1,1])e.sheet([[[.2,2.42,o*1],[-2.8+0,2.42,o*1]],[[.2,3.1,0],[-2.8,3.1,0]]].map(a=>o>0?a:a.slice().reverse()),.03,{s:4,m:Xe});const t=[[1.38,.75],[1.34,.95],[1,1.4],[.55,2],[.25,2.5],[.2,2.9]].map(([o,a])=>[[-1.04,o+.14,a],[-1.06,o,a],[-1.54,o,a],[-1.56,o+.14,a]]);e.sheet(t,.018,{s:3,m:ae});for(const o of[-1,1])e.beam([-2.05-.65,0,o*.28],[-2.02,1.35,o*.28],.05,.09,jo);for(let o=1;o<5;o++)e.box(.04,.05,.6,-2.7+o*.14,o*.28,0,jo);e.beam([-.7,2.3,0],[2.6,2.3,0],.1,.16,jo);for(const o of[-1,1])e.beam([2.55,2.28,0],[2.75,0,o*1.15],.1,.1,jo);e.beam([2.65,1.1,-.6],[2.65,1.1,.6],.05,.1,jo);for(const o of[.45,1.7]){for(const a of[-1,1])e.bar([o+a*.22,2.24,0],[o+a*.22,.55,0],.01,Vs,4);e.box(.46,.03,.16,o,.54,0,{s:6,m:ae})}},gardenBed(e){for(const t of[-1,1])e.box(1.02,.3,.04,0,.15,t*.49,jo),e.box(.03,.3,.96,t*.495,.15,0,jo);e.box(.96,.02,.94,0,.25,0,hp);for(let t=0;t<10;t++){const o=-.4+t%5*.2,a=t<5?-.22:.22,s=.16+t*37%7*.03;e.add(e.place(new ir(.1,0),o,.25+s*.5,a),t%3?up:{c:"#5d7d3c",m:ze})}},firePit(e){e.lathe([[.36,.02],[.36,.36],[.56,.38],[.6,.34],[.6,0]].reverse(),dp,14),e.disc(0,.1,0,.4,{c:"#191715",m:ze},14);for(const t of[0,1.1,2.2])e.bar([Math.cos(t)*-.3,.12,Math.sin(t)*-.3],[Math.cos(t)*.3,.2,Math.sin(t)*.3],.05,Il,6,!0)},lawnChair(e){for(let t=0;t<4;t++)e.box(.5,.025,.1,0,.36-t*.02,.2-t*.12,ms,{rx:.16});for(let t=-2;t<=2;t++)e.box(.1,.75,.022,t*.11,.66,-.34,ms,{rx:-.38});for(const t of[-1,1])e.box(.13,.025,.66,t*.32,.56,-.02,ms),e.box(.07,.56,.025,t*.31,.28,.26,ms),e.beam([t*.27,.4,.28],[t*.27,.08,-.42],.025,.11,ms)},acUnit(e){e.box(1,.1,1,0,.02,0,{c:"#a39e94",m:Xt}),e.box(.76,.74,.76,0,.46,0,Pl);for(let t=0;t<9;t++)for(const o of[-1,1])e.box(.7,.012,.012,0,.18+t*.07,o*.384,mo),e.box(.012,.012,.7,o*.384,.18+t*.07,0,mo);e.lathe([[.34,.83],[.34,.86],[.3,.86],[.28,.84]],mo,18),e.disc(0,.838,0,.3,{c:"#191a1b",m:ze},18);for(let t=0;t<4;t++)e.box(.62,.01,.02,0,.865,0,mo,{ry:t*Math.PI/4});e.bar([.3,.3,-.38],[.3,.3,-.8],.02,Vs,5)},cart(e){const t=[[.02,.21,.25],[.5,.25,.29],[.98,.29,.34]];for(const[a,s,r]of t.slice(0,0))e.box(s,a,r,0,0,0,mo);const o=([a,s,r])=>[[s,a,r],[-s,a,r],[-s,a,-r],[s,a,-r],[s,a,r]];e.sheet(t.map(o),.015,{s:1,m:ae}),e.box(.62,.06,.74,0,1,0,{s:1,m:ae},{rx:.04}),e.box(.5,.04,.06,0,1,-.39,{s:1,m:ae});for(const a of[-1,1])e.add(e.place(new Ht(.12,.12,.05,12),a*.24,.12,-.27,0,0,Math.PI/2),mo);e.box(.3,.2,.02,0,.72,.315,{c:"#d8d6cf",m:ze},{rx:-.08})},driveHoop(e){e.post(0,0,-.45,2.6,.06,mo,8),e.bar([0,2.55,-.45],[0,3.35,-.04],.045,mo,7),e.bar([0,2.2,-.45],[0,2.85,-.04],.03,mo,6),e.box(1.3,.86,.03,0,3.36,0,{c:"#e4e6e6",m:ae});for(const[t,o,a,s]of[[0,3.2,.6,.03],[0,3.58,.6,.03],[-.3,3.39,.03,.4],[.3,3.39,.03,.4],[0,3.78,1.3,.03],[0,2.94,1.3,.03],[-.64,3.36,.03,.86],[.64,3.36,.03,.86]])e.box(a,s,.034,t,o,0,{s:3,m:ae});e.torus(0,3.05,.38,.2286,.013,{c:"#c9521f",m:pe},{n:5,m:16}),e.box(.14,.08,.18,0,3.05,.08,{c:"#c9521f",m:pe});for(let t=0;t<8;t++){const o=t/8*Math.PI*2,a=(t+.5)/8*Math.PI*2;e.bar([Math.cos(o)*.22,3.04,.38+Math.sin(o)*.22],[Math.cos(a)*.14,2.7,.38+Math.sin(a)*.14],.006,qa,3),e.bar([Math.cos(a)*.22,3.04,.38+Math.sin(a)*.22],[Math.cos(o)*.14,2.7,.38+Math.sin(o)*.14],.006,qa,3)}},grill(e){e.box(1.2,.05,.5,0,.86,0,mo),e.box(.66,.28,.52,0,.98,0,mo),e.add(e.place(new Ht(.26,.26,.66,10,1,!1,0,Math.PI),0,1.1,0,0,0,Math.PI/2),Pl),e.bar([-.22,1.2,.28],[.22,1.2,.28],.014,Vs,5),e.box(.7,.56,.46,0,.46,0,{c:"#33373a",m:pe});for(const t of[-1,1])for(const o of[-.2,.2])e.box(.04,.84,.04,t*.5,.42,o,mo)},patioSet(e){e.box(1.5,.04,.95,0,.72,0,{s:1,m:pe});for(const t of[-.65,.65])for(const o of[-.4,.4])e.box(.05,.72,.05,t,.36,o,{s:1,m:pe});for(const[t,o,a]of[[-.42,.78,Math.PI],[.42,.78,Math.PI],[-.42,-.78,0],[.42,-.78,0]]){const s=a?1:-1;e.box(.46,.05,.46,t,.43,o,{s:5,m:Xe}),e.box(.46,.5,.04,t,.7,o+s*.23,{s:5,m:Xe});for(const r of[-1,1])for(const n of[-1,1])e.box(.03,.42,.03,t+r*.2,.21,o+n*.2,{s:1,m:pe})}}};delete C2.trampolineNet;const vp={shed:300,trampoline:200,roundPool:260,poolSteps:140,playset:240,gardenBed:140,firePit:120,lawnChair:100,acUnit:110,cart:130,driveHoop:170,grill:110,patioSet:130};function mp(e=u1()){const t={};for(const[c,f]of Object.entries(C2)){const h=new ho;f(h),t["yard."+c]=e.make(h.build(),vp[c],!0)}const o=1.95,a=24,s=[],r=[],n=[],i=[];for(let c=0;c<=a;c++){const f=c/a*Math.PI*2,h=Math.cos(f),d=Math.sin(f);for(const[u,p]of[[.92,o-.16],[2.6,o-.16]])s.push(h*p,u,d*p),r.push(h,0,d),n.push(f*o,u);if(c<a){const u=c*2;i.push(u,u+1,u+2,u+1,u+3,u+2)}}const l=new lt;return l.setAttribute("position",new Je(s,3)),l.setAttribute("normal",new Je(r,3)),l.setAttribute("uv",new Je(n,2)),l.setAttribute("color",new Je(new Float32Array(s.length).fill(1),3)),l.setIndex(i),l.computeBoundingSphere(),t["yard.trampolineNet"]=e.makeNet(l,160),t}const $v=Object.freeze(Object.defineProperty({__proto__:null,createYardPrototypes:mp},Symbol.toStringTag,{value:"Module"})),bp=[[1,1],[1,3],[2,2],[1,4],[2,6],[2,12],[2,24]],xp=(e,t,o)=>"table"+e+"x"+t+(o?"Poly":"Mono"),gt={c:"#959c9c",m:pe},D2={s:1,m:pe},za={c:"#343a3c",m:ar},zl="#eceee6",wp={c:"#bdc8bf",m:ae},s0={c:"#c3d4d4",m:ae},eo={c:"#7f8581",m:pe};function yp(e,t,o,a){const s={c:a?"#263f62":"#242e39",m:ae},r=(n,i,l,c,f,h)=>e.sheet([l,c].map(d=>[i,n].map(u=>[u,f-d,d])),.012,h);r(-.5,.5,-.5,.5,0,D2);for(const n of[-.46,.46])e.beam([n,.485,-.5],[n,-.515,.5],.013,.04,gt);for(let n=0;n<t;n++)for(let i=0;i<o;i++){const l=-.5+i/o,c=-.5+n/t;r(l+.012/o,l+.985/o,c+.017/t,c+.975/t,.018,s)}}function Ll(e,t){e.box(1,1.08,t?.037:.028,0,.46,0,gt),e.box(t?1.55:1.25,.075,.07,0,.015,0,eo),e.box(1.35,.033,.055,0,.986,0,gt),e.beam([0,.99,t?-.77:-.47],[0,.91,t?.2:.47],.55,.045,gt),e.beam([0,.44,0],[0,.96,t?-.54:.39],.48,.035,gt)}function Wn(e,t,o=t){e.box(.94,.13,.92,0,.065,0,eo),e.box(1,.76,1,0,.49,0,{s:1,m:pe}),e.box(1.025,.065,1.025,0,.9,0,gt);for(let a=0;a<5;a++)e.box(.58,.035,.018,-.14,.3+a*.086,.502,za);for(const a of o?[-.24,.24]:[0]){const s=o?.22:.34;e.post(a,.925,0,.09,s,gt,12),e.disc(a,1.017,0,s*.85,za,12);for(let r=0;r<3;r++)e.box(s*1.67,.012,.034,a,1.022,0,eo,{ry:r*Math.PI/3})}}function r0(e,t){const o=t==="gable"?[[-.5,0],[-.5,.62],[0,1],[.5,.62],[.5,0]]:t==="gothic"?[[-.5,0],[-.49,.39],[-.37,.69],[-.17,.9],[0,1],[.17,.9],[.37,.69],[.49,.39],[.5,0]]:Array.from({length:11},(a,s)=>[-Math.cos(s*Math.PI/10)*.5,Math.sin(s*Math.PI/10)]);e.plate(o,1,0,-.012,0,{s:1,m:ae});for(const a of[-.5,-.25,0,.25,.5])for(let s=1;s<o.length;s++){const[r,n]=o[s-1],[i,l]=o[s];e.beam([r,n,a],[i,l,a],.009,.009,D2)}for(const[a,s]of[o[1],o[Math.floor(o.length/2)],o.at(-2)])e.box(.012,.016,1.003,a,s,0,gt);for(const a of[-.496,.496])e.box(.016,.1,1,a,.035,0,eo)}const E2={rackBent:e=>Ll(e,!1),carportBent:e=>Ll(e,!0),inverter(e){e.box(1,.12,1,0,.06,0,"#b2aba0"),e.box(.82,.8,.8,0,.52,0,wp),e.box(.87,.08,.87,0,.95,0,gt);for(let t=0;t<4;t++)e.box(.55,.033,.015,0,.42+t*.09,.405,za)},fence(e){for(const t of[-.49,0])e.box(.012,1.06,.5,t,.47,0,gt);for(const t of[.12,.51,.92])e.box(1,.018,.16,0,t,0,gt);for(let t=0;t<8;t++){const o=-.5+t/8;e.beam([o,.12,0],[o+.125,.51,0],.003,.009,gt),e.beam([o,.51,0],[o+.125,.12,0],.003,.009,gt)}},hvac:e=>Wn(e,!1),hvacTwin:e=>Wn(e,!1,!0),coolingCell:e=>Wn(e,!0),coolingSingle:e=>Wn(e,!0,!1),duct(e){e.box(1,.68,.84,0,.61,0,gt);for(const t of[-.43,0,.43])e.box(.023,.73,.91,t,.61,0,eo),e.box(.063,.23,1,t,.115,0,za)},walkway(e){for(const t of[-.375,-.125,.125,.375])e.box(.236,.98,1,t,.5,0,"#a29f93")},stack(e){e.box(1,.08,1,0,.04,0,eo),e.post(0,.06,0,.8,.24,gt,10),e.post(0,.87,0,.11,.4,eo,10,.25),e.disc(0,.985,0,.2,za,10)},curb(e){e.box(1,1,1,0,.5,0,eo),e.box(1.05,.15,1.05,0,.08,0,za)},hoodStack(e){e.box(1,.08,1,0,.04,0,eo),e.post(-.16,.06,0,.72,.23,gt,10),e.box(.75,.3,.54,.02,.81,0,gt),e.box(.37,.38,.56,.23,.68,0,eo)},dome(e){e.box(1,.27,1,0,.135,0,eo),e.box(.96,.1,.96,0,.31,0,gt),e.ball(0,.34,0,.47,s0,10,5,1.3)},flatLight(e){e.box(1,.66,1,0,.33,0,eo),e.box(.91,.25,.91,0,.77,0,s0),e.box(.024,.05,.93,0,.91,0,gt)},ridgeLight(e){e.box(1,.23,1,0,.115,0,eo),e.plate([[-.48,.23],[0,1],[.48,.23]],.94,0,0,0,s0),e.box(.026,.05,1,0,.985,0,gt)},planting(e){e.box(1,.4,1,0,.2,0,"#635e4e"),e.box(.985,.48,.985,0,.63,0,"#68804f");for(let t=0;t<7;t++)e.ball(Math.sin(t*41)*.39,.82,Math.cos(t*69)*.35,.082,t%2?"#7e8b55":"#597249",5,3,1.1)},terrace(e){e.box(1,.16,1,0,.08,0,"#b9b0a1");for(const t of[-.36,.34])e.box(.17,.46,.25,t,.38,-.33,"#8e8272"),e.ball(t,.69,-.33,.098,"#61724e",7,4,2.6);e.post(0,.16,.15,.52,.018,gt,6),e.post(0,.68,.15,.05,.105,"#897461",10);for(const t of[-.16,.16])e.box(.083,.09,.15,t,.49,.15,eo),e.box(.02,.38,.15,t*1.23,.62,.15,eo),e.box(.045,.3,.085,t,.31,.15,gt)},pool(e){e.box(1,.8,1,0,.4,0,"#d0c7ae"),e.box(.94,.05,.9,0,.81,0,"#3c9ca9");for(const t of[-.44,.44])e.box(.94,.07,.013,0,.85,t,"#6dafa9")},helipad(e){e.post(0,0,0,.5,.5,"#747979",36),e.torus(0,.58,0,.431,.009,"#e3c75c",{m:36,n:3});for(const t of[-.095,.095])e.box(.045,.08,.32,t,.63,0,zl);e.box(.17,.08,.045,0,.63,0,zl)},gable:e=>r0(e,"gable"),gothic:e=>r0(e,"gothic"),tunnel:e=>r0(e,"tunnel"),endDoor(e){e.box(1,1,1,0,.5,0,za);for(const t of[-.24,.24])e.box(.44,.89,.2,t,.47,.54,"#557777");e.box(.04,.14,.16,.07,.46,.69,za)},ridgeVent(e){e.box(1,.55,1,0,.275,0,za),e.box(1.14,.19,1.03,0,.8,0,gt,{rz:.24})}};for(const[e,t]of bp)for(const o of[!1,!0])E2[xp(e,t,o)]=a=>yp(a,e,t,o);const Ap=/^(dome|flatLight|stack|hoodStack|duct|walkway|curb|endDoor|ridgeVent|helipad|inverter)$/;function Mp({make:e}){const t={};for(const[o,a]of Object.entries(E2)){const s=new ho;a(s);const r=Ap.test(o);t["roof."+o]=e(s.build(),o.startsWith("table")||["gable","gothic","tunnel"].includes(o)?850:r?280:400,!r)}return t}const e8=Object.freeze(Object.defineProperty({__proto__:null,createRooftopPrototypes:Mp},Symbol.toStringTag,{value:"Module"})),be={c:"#f4f2eb",m:pe},Ae={c:"#989e9c",m:pe},Le={c:"#414749",m:pe},sr={c:"#292c2c",m:ar},$o={c:"#384f59",m:ae},co={c:"#d0cabc",m:Xt},os={c:"#b09473",m:Ot},T2={c:"#f4e1a4",m:_o},bi={s:1,m:pe},Fl={c:"#50655e",m:ae};function Ja(e,t,o=1.16,a=.49,s=!1){const r=a,n=s?Le:sr,i=s?.09:.22;e.bar([-o,r,t],[o,r,t],a*.26,Le,6);for(const l of[-1,1])e.bar([l*(o-i),r,t],[l*(o+.015),r,t],a,n,10,!0),s||e.bar([l*(o+.018),r,t],[l*(o+.045),r,t],a*.48,Ae,6,!0)}function k2(e,t,o,a,s=be){e.bar([0,t,-o/2+a*.52],[0,t,o/2-a*.52],a,s,14);for(const r of[-1,1]){const n=r*(o/2-a*.52);e.bar([0,t,n],[0,t,n+r*a*.35],a*.92,s,14,!0),e.bar([0,t,n+r*a*.34],[0,t,n+r*a*.52],a*.63,s,12,!0)}}function R2(e,t,o,a,s=.05){e.box(t,o,a,0,s+o/2,0,be).box(t+.16,.15,a+.18,0,s+o+.035,0,Ae),e.box(.96,Math.min(2,o-.2),.06,-t*.22,s+Math.min(2,o-.2)/2,a/2,Le);for(const r of[-.25,.24])e.box(.05,.83,a*.2,t/2,s+o*.61,a*r,$o)}const Sp={fleet:{dryVan:[2.59,4.11,16.15,"Dry van"],reefer:[2.59,4.11,16.15,"Refrigerated trailer"],flatbed:[2.59,1.55,16.15,"Flatbed trailer"],tanker:[2.55,3.7,16.15,"Tank trailer"],chassis:[2.48,1.35,16.15,"Container chassis"],container:[2.44,2.59,12.19,"Intermodal container"],doors:[2.48,2.72,.12,"Trailer doors"],reeferUnit:[1.96,1.85,.62,"Trailer refrigeration unit"],rollDoor:[2.46,2.68,.1,"Roll-up rear door"],schoolBus:[2.55,3.2,11.6,"School bus"],transitBus:[2.59,3.3,12.2,"Transit bus"],rv:[2.5,3.35,9,"Motorhome"],boat:[2.45,2.65,7.4,"Boat on trailer"],cargoVan:[2.03,2.75,6.1,"High-roof cargo van"]},freight:{hopperBay:[2.65,1.05,3.4,"Hopper discharge bay"],bulkLoad:[2.72,.85,12,"Bulk coal load"],wearPatch:[.04,.62,3.2,"Weathered lettering panel"],boxcar:[3.16,4.65,16.8,"Boxcar"],coveredHopper:[3.15,4.65,17.7,"Covered hopper"],openHopper:[3.12,3.75,15,"Open hopper"],tankCar:[3.03,4.45,17.5,"Tank car"],gondola:[3.05,3.1,16,"Gondola"],wellCar:[3.05,1.45,18.3,"Intermodal flat car"],autorack:[3.12,5.8,26.8,"Autorack"],locomotive:[3.1,4.85,21,"Road-switcher locomotive"],truck:[2.17,1.15,2.9,"Freight car truck"]},station:{platform:[4,.65,12,"Side platform section"],island:[6,.65,12,"Island platform section"],ramp:[4,.65,7.8,"Platform end ramp"],canopy:[4.2,3.9,12,"Platform canopy"],shelter:[1.6,2.5,3.6,"Passenger shelter"],stationSign:[.18,2.4,2.5,"Station name board"],bench:[.64,.9,2.1,"Platform bench"],lamp:[1.2,5.4,.4,"Platform lamp"]},utility:{mast:[.55,15,.55,"Lightning mast"],switchBank:[5.8,3.8,1.4,"Disconnect switches"],dropLine:[6.1,8,36,"Three-phase line drop"],portal:[11,8,1.3,"Dead-end gantry"],busBay:[10,5.4,7,"Three-phase bus bay"],breaker:[4.8,3.2,2,"Circuit breaker bank"],transformer:[5.4,4.8,5.8,"Power transformer"],controlHouse:[5,3.5,9,"Relay house"],padGear:[1.6,1.5,1.25,"Pad-mounted switchgear"],basinDeck:[24,.45,32,"Treatment basin service deck"],clarifier:[24,1.4,24,"Clarifier and scraper bridge"],aeration:[13,1.1,28,"Aeration basin"],digester:[18,7,18,"Covered digester"],pipeRack:[3.6,4,12,"Overhead process pipe rack"]},works:{pile:[12,4,12,"Aggregate stockpile"],windrow:[10,3.3,22,"Linear stockpile"],conveyor:[1.8,5,15,"Belt conveyor"],bin:[5.5,1.55,7,"Concrete push-wall bin"],excavator:[3,4.2,7.5,"Tracked excavator"],loader:[2.8,3.4,7,"Wheel loader"],dumpTruck:[2.65,3.4,8.4,"Dump truck"],siteTrailer:[3,3.3,10,"Site office trailer"],toilet:[1.17,2.3,1.17,"Portable toilet"],siltFence:[.15,.85,6,"Silt fence"],lumber:[2.2,1.45,5,"Banded lumber stack"],pipes:[2.5,1.8,6,"Nested pipe stack"],rtg:[19,17,78,"Terminal transfer gantry"],crane:[3.4,34,39,"Tower crane"]}},vn=Object.fromEntries(Object.entries(Sp).flatMap(([e,t])=>Object.entries(t).map(([o,[a,s,r,n]])=>[o,{key:o,kind:"industry."+o,group:e,name:n,w:a,h:s,l:r}]))),Nl={dryVan:[12.2,14.63,16.15],reefer:[12.2,14.63,16.15],chassis:[12.2,16.15],flatbed:[12.2,14.63,16.15],tanker:[12.2,14,16.15],rv:[6.8,9,11.6],cargoVan:[5.2,6.1,7.1],schoolBus:[8.4,10.2,11.6],transitBus:[9.1,10.7,12.2],boat:[6.3,7.4,8.7],container:[6.06,12.19]},Cp={};function Dp(e){if(Nl[e])return Nl[e];const t=vn[e];return t.group==="freight"&&!["truck","hopperBay","bulkLoad","wearPatch"].includes(e)?Cp[e]??=[...new Set([15.3,t.l,17.8,19.76,25.3])].sort((o,a)=>o-a):null}function Ep(e,t){return vn[e].kind+(Math.abs(t-vn[e].l)<.001?"":"."+Math.round(t*100))}function ws(e,t){e.box(2.84,.26,t-.65,0,1.25,0,Le);for(const o of[-1,1])e.box(.27,.24,.61,0,.9,o*(t/2-.15),Le)}function Ol(e,t,o,a){for(const s of[-1,1]){e.box(.12,o,t-.62,s*1.48,1.4+o/2,0,be),e.box(3.04,o,.13,0,1.4+o/2,s*(t/2-.36),be);for(let r=0;r<9;r++)e.box(.1,o,.09,s*1.55,1.4+o/2,(r-4)*(t-.9)/8,Ae)}a||e.box(3.1,.19,t-.56,0,1.4+o,0,Ae)}function Hl(e,t,o){ws(e,t);for(const a of[-1,1]){e.plate([[a*.62,1.24],[a*1.5,2.37],[a*1.48,2.58],[a*.56,1.44]],t-.84,0,0,0,be),e.box(.13,1.45,t-.8,a*1.49,3.02,0,be),e.box(2.94,2.19,.16,0,2.64,a*(t/2-.46),be);for(let s=-3;s<=3;s++)e.box(.14,1.5,.1,a*1.54,3.02,s*t*.127,Ae)}o&&(e.plate([[-1.55,3.71],[1.55,3.71],[.93,4.42],[-.93,4.42]],t-.83,0,0,0,be),e.box(.95,.16,t-2,0,4.48,0,Ae))}const Tp={hopperBay(e){e.plate([[-1.32,.92],[1.32,.92],[.48,.06],[-.48,.06]],3.3,0,0,0,be),e.box(1.12,.16,2.69,0,.13,0,Le)},bulkLoad(e){e.plate([[-1.36,0],[1.36,0],[.9,.61],[.13,.84],[-.88,.64]],12,0,0,0,{c:"#555354",m:5})},wearPatch(e){for(const[t,o]of[[0,0],[1,.21],[2,-.16],[3,.24],[4,-.1]])e.box(.045,.29,.59,0,.29+o,(t-2)*.49,{c:t%2?"#cbac85":"#bdbfb3",m:0},{rx:t%2?.19:-.12})},truck(e){for(const t of[-.92,.92])Ja(e,t,.76,.46,!0);for(const t of[-1,1])e.plate([[-1.37,.62],[-.9,.28],[.9,.28],[1.37,.62],[1.05,.91],[-1.05,.91]],.23,t*.92,0,0,Le,{ry:Math.PI/2});e.box(1.9,.32,1,0,.92,0,Le)},boxcar(e){const t=vn.boxcar.l;ws(e,t),Ol(e,t,3,!1);for(const o of[-1,1])e.box(.14,2.69,3.65,o*1.57,2.86,0,be),e.box(.08,.1,6.4,o*1.65,4.22,-1.2,Le)},gondola(e){ws(e,16),Ol(e,16,1.66,!0),e.box(2.85,.12,15.3,0,1.4,0,os)},openHopper:e=>Hl(e,15,!1),coveredHopper:e=>Hl(e,17.7,!0),tankCar(e){ws(e,17.5),k2(e,2.78,16.5,1.48),e.post(0,4.17,0,.29,.46,Ae,10),e.box(.95,.08,2.25,.42,4.12,0,Le);for(const t of[-1,1])e.beam([1.48,1.31,t],[.93,4.28,t],.065,.07,Ae);for(let t=0;t<8;t++)e.box(.08,.065,2,1.47-t*.071,1.53+t*.35,0,Ae)},wellCar(e){ws(e,18.3),e.box(2.95,.15,17.5,0,1.46,0,os)},autorack(e){ws(e,26.8),e.plate([[-1.53,1.38],[1.53,1.38],[1.53,5.04],[1.08,5.73],[-1.08,5.73],[-1.53,5.04]],26.8-.75,0,0,0,Ae);for(const o of[-1,1]){for(let a=-6;a<=6;a++)e.box(.12,3.67,.13,o*1.53,3.2,a*2,be);for(const a of[1.55,2.81,4.12,5.04])e.box(.09,.12,26.8-.78,o*1.55,a,0,be)}},locomotive(e){ws(e,21),e.box(3.04,.34,20.25,0,1.55,0,be).box(1.93,2.43,13.5,0,2.91,-2.6,be),e.box(2.95,2.77,2.68,0,3.02,5.11,be).box(2.99,.17,3.1,0,4.46,5.11,Ae),e.box(1.96,1.52,2.52,0,2.48,7.6,be).box(2.66,.67,.05,0,3.84,6.46,Le);for(const t of[-1,1]){e.box(.09,.62,12.6,t*.99,2.7,-2.5,bi),e.box(.04,.7,1.73,t*1.49,3.85,5.01,Le).box(.05,.29,13.2,t*.97,2.07,-2.6,bi);for(let o=0;o<5;o++)e.box(.07,.96,.72,t*.98,3.3,-7.5+o*.93,Le);e.bar([t*1.46,2.6,-9.8],[t*1.46,2.6,3.6],.04,Ae,5);for(const o of[-9.7,-5,-.6,3.5])e.post(t*1.46,1.68,o,.95,.045,Ae,5)}for(const t of[-6.8,-4.7,-2.6])e.post(0,4.11,t,.18,.72,Le,10)}};function ii(e,t,o=!1){e.box(o?.55:1.05,.34,t-.45,0,1.13,0,Le);for(const a of[-t/2+2.05,-t/2+3.36])Ja(e,a);for(const a of[-1,1])e.box(.13,1.18,.17,a*.84,.62,t*.26,Ae).box(.37,.07,.33,a*.84,.035,t*.26,Le),e.box(.1,.65,.11,a*.87,.83,-t/2+.18,Le);e.box(2.3,.14,.13,0,.48,-t/2+.14,Ae)}function Ul(e,t=!1){ii(e,16.15),e.box(2.56,2.62,16.15,0,2.75,0,be),e.box(2.59,.1,16.15,0,4.06,0,Ae).box(2.59,.15,16.15,0,1.44,0,Ae);for(const a of[-1,1])for(let s=-6.9;s<7.8;s+=2.14)e.box(.026,2.39,.035,a*1.284,2.78,s,Ae);t&&e.bar([-.91,.81,2.15],[.91,.81,2.15],.29,Ae,8,!0)}function Qn(e,t,o,a,s=!1,r=!1,n=!1){const i=s?1.65:n?.66:.18,l=t-i,c=s?1.61:r?1.4:1.32;for(const h of[-t*.3,t*.31])Ja(e,h,o/2-.035,n?.36:.48);e.box(o,.72,t-.2,0,.9,0,be),e.box(o,a-1.12,l,0,(a+1.12)/2,-i/2,be),e.box(o+.015,.13,l-.05,0,a-.06,-i/2,Ae);const f=t/2-i+.02;e.box(o*.89,a*.24,.045,0,a*.71,f,$o),i>.5&&e.box(o*.95,.44,i,0,1.37,t/2-i*.5,be);for(const h of[-1,1]){const d=r?3:n?1:8,u=n?1.15:l*.91/d;for(let p=0;p<d;p++)e.box(.034,.71,u*.88,h*o/2,c+.41,n?f-.65:-t/2+l*.044+(p+.5)*u,$o);e.box(.035,s?.21:.24,l*.97,h*o/2,1.35,-i/2,bi),e.box(.27,.18,.06,h*o*.35,1.09,t/2-.07,T2)}if(r){for(const h of[-1,1]){e.box(.13,.16,l*.66,h*o*.51,a-.2,-.4,be);for(const d of[-2.3,-.7,.9])e.box(.04,.46,1.35,h*o*.5,.95,d,Ae)}e.box(o*.91,.89,.11,0,a*.73,f+.06,$o,{rx:-.1}),e.box(1.18,.28,1.36,0,a+.14,2.2,be)}if(s||e.box(o*.52,.22,t*.23,0,a+.08,-.8,Ae),s){e.box(o*.53,.53,.06,0,1.33,t/2,Le),e.box(.94,1.75,.04,0,1.89,-t/2,Le).box(.78,.73,.054,0,2.27,-t/2,$o);for(const h of[-1,1])e.box(.52,.7,.04,h*.84,2.26,-t/2,$o),e.box(.2,.15,.05,h*1.01,2.91,-t/2,{c:"#952c22"}),e.box(.15,.14,.05,h*.98,1.13,-t/2,{c:"#952c22"})}}const kp={dryVan:e=>Ul(e),reefer:e=>Ul(e,!0),flatbed(e){ii(e,16.15),e.box(2.59,.21,16.15,0,1.4,0,os)},chassis(e){ii(e,16.15,!0);for(const t of[-7.92,-2.35,5,7.92])e.box(2.43,.15,.22,0,1.31,t,Ae)},tanker(e){ii(e,16.15),k2(e,2.49,15.75,1.18),e.box(.57,.13,9.8,0,3.66,0,Ae);for(const t of[-3,2.9])e.post(0,3.62,t,.18,.29,Le,8)},reeferUnit(e){e.box(1.95,1.78,.59,0,.9,0,be);for(let t=0;t<5;t++)e.box(1.4,.11,.045,0,.45+t*.21,.3,Le)},rollDoor(e){e.box(2.46,2.64,.08,0,1.33,0,be);for(let t=0;t<9;t++)e.box(2.35,.034,.05,0,.2+t*.28,-.044,Ae);e.box(.48,.12,.09,0,.42,-.064,Le)},doors(e){for(const t of[-1,1])e.box(1.21,2.61,.07,t*.62,1.35,0,be),e.box(.043,2.5,.09,t*.59,1.35,-.042,Ae),e.box(.3,.06,.1,t*.49,.71,-.07,Le)},container(e){e.box(2.41,2.52,12.15,0,1.295,0,be);for(const t of[-1,1]){for(let o=0;o<20;o++)e.box(.045,2.3,.095,t*1.199,1.29,-5.64+o*.591,be);for(const o of[.062,2.526])e.box(.08,.124,12.19,t*1.18,o,0,Ae);e.box(.04,2.34,.08,t*.66,1.29,-6.065,Ae)}},schoolBus:e=>Qn(e,11.6,2.55,3.2,!0),transitBus:e=>Qn(e,12.2,2.59,3.18),rv:e=>Qn(e,9,2.5,3.17,!1,!0),cargoVan:e=>Qn(e,6.1,2.03,2.63,!1,!1,!0),boat(e){Ja(e,-.6,.99,.32),e.beam([0,.42,3.65],[0,.42,-3],.21,.14,Le);const t=[[-3,1.04,.7],[-1.8,1.18,.55],[.8,1.12,.6],[2.35,.78,.92],[3.22,.025,1.58]];for(const o of[-1,1])e.sheet(t.map(([a,s,r])=>[[0,r,a],[o*s,1.63,a]]),.09,be);e.box(2.1,.16,3.4,0,1.49,-.55,Ae).box(1.55,.52,1.8,0,1.77,.11,be),e.box(1.51,.52,.11,0,2.23,.82,$o,{rx:-.32}).box(.45,.83,.46,0,1.49,-3.12,sr)}},qo={c:"#dce1e2",m:1},Gl={c:"#b3ada2",m:2};function qr(e,t,o,a,s){e.post(t,o,a,s,.15,Gl,6);for(const r of[.32,.77])e.post(t,o+r*s,a,.09,.25,Gl,6)}const Rp={mast(e){e.post(0,-.35,0,15.35,.25,qo,8,.055)},dropLine(e){for(const t of[-3,0,3]){const o=Array.from({length:7},(a,s)=>{const r=s/6;return[t,-6*r*(1-r),(r-.5)*36]});for(let a=1;a<o.length;a++)e.bar(o[a-1],o[a],.065,Le,5)}},switchBank(e){e.box(5.8,.2,1.4,0,.04,0,co);for(const t of[-2,0,2]){e.post(t,.1,0,1.65,.13,qo,6),e.box(.28,.22,1.4,t,1.8,0,qo);for(const o of[-.54,.54])qr(e,t,1.91,o,1.1);e.beam([t,3,-.54],[t,3.68,.39],.11,.12,qo)}},portal(e){for(const t of[-5,5]){for(const o of[-.47,.47])e.beam([t+o,-.21,0],[t+o*.51,7.9,0],.12,.15,qo);for(let o=0;o<5;o++)e.beam([t+(o%2?.36:-.36),o*1.52,0],[t+(o%2?-.36:.36),(o+1)*1.52,0],.08,.09,qo)}for(const t of[7.15,7.95])e.box(10.9,.15,.39,0,t,0,qo);for(const t of[-3.1,0,3.1])qr(e,t,6.14,0,1)},busBay(e){for(const t of[-3,3]){for(const o of[-4.5,4.5])e.box(.18,3.9,.21,o,1.84,t,qo);e.box(9.55,.22,.3,0,3.8,t,qo);for(const o of[-1,1])e.beam([o*4.5,2.52,t],[o*3.05,3.76,t],.09,.12,qo);for(const o of[-3,0,3])qr(e,o,3.89,t,1.22)}for(const t of[-3,0,3])e.bar([t,5.16,-3.47],[t,5.16,3.47],.086,qo,8,!0)},transformer(e){e.box(5.4,.33,5.75,0,.06,0,co).box(3.3,2.9,4.3,0,1.7,0,be);for(const t of[-1,1])for(let o=-4;o<=4;o++)e.box(.79,2.1,.145,t*1.9,1.67,o*.41,Ae);e.bar([-1.63,3.54,-1.36],[1.63,3.54,-1.36],.42,be,12,!0);for(const t of[-1,0,1])qr(e,t,3.11,1.04,1.56)},breaker(e){e.box(4.8,.25,1.9,0,.025,0,co).box(4.4,.23,.68,0,1.27,0,Ae),e.box(.98,.82,.62,-.69,.91,.3,be);for(const t of[-1.7,1.7])e.box(.17,1.23,.23,t,.68,0,Ae);for(const t of[-1.46,0,1.46])e.post(t,1.34,0,.64,.32,be,8),qr(e,t,1.97,0,1.16)},controlHouse:e=>R2(e,4.9,3.18,8.85),padGear(e){e.box(1.6,.19,1.25,0,.04,0,co).box(1.47,1.36,1.12,0,.8,0,be),e.box(.022,1.24,.04,.05,.81,.563,Le)},basinDeck(e){e.box(24,2.8,32,0,-.99,0,co)},clarifier(e){e.lathe([[12,-2.5],[12,.38],[11.58,.38],[11.58,.2]],co,40),e.disc(0,.29,0,11.65,Fl,40).post(0,.1,0,1.4,.9,Ae,12),e.box(1.02,.18,11.95,0,1.53,5.77,Ae);for(const t of[-.46,.46]){e.bar([t,2.36,-.2],[t,2.36,11.8],.034,Ae,5);for(let o=0;o<=4;o++)e.post(t,1.61,2.89*o,.76,.038,Ae,5)}},aeration(e){e.box(12.52,.13,27.51,0,.2,0,Fl);for(const t of[-1,1])e.box(.32,2.76,28,t*6.34,-1,0,co),e.box(12.45,2.76,.32,0,-1,t*13.84,co);for(const t of[-7,0,7])e.box(12.62,.26,.44,0,.4,t,co);for(const t of[-4,0,4])e.box(.16,.07,26.7,t,.21,0,Ae)},digester(e){e.post(0,-.55,0,5.55,9,co,32),e.lathe([[9,5],[8.6,5.5],[5.5,6.51],[1.2,7],[0,7.05]],be,32),e.post(0,7,0,.52,.24,Ae,8)},pipeRack(e){for(const t of[-5,0,5]){for(const o of[-1.58,1.58])e.box(.15,3.63,.2,o,1.7,t,Le);e.box(3.51,.18,.24,0,3.46,t,Ae)}for(const t of[-1.05,-.36,.4,1.04])e.bar([t,3.78,-6],[t,3.78,6],.22,Ae,9,!0)}};function Wl(e,t,o){e.box(t,1.01,12,0,.145,0,be);for(const a of o?[-1,1]:[-1])e.box(.53,.018,11.996,a*(t/2-.3),.658,0,{c:"#f1be51"})}const Bp={platform:e=>Wl(e,4,!1),island:e=>Wl(e,6,!0),ramp(e){e.plate([[-3.9,-.28],[3.9,-.28],[3.9,.65],[-3.9,.03]],4,0,0,0,co,{ry:-Math.PI/2})},canopy(e){for(const t of[-4,4]){e.box(.19,3.3,.22,0,1.65,t,Ae);for(const o of[-1,1])e.beam([0,2.67,t],[o*1.79,3.69,t],.11,.14,Ae)}for(const t of[-1,1])e.box(2.17,.13,12,t*1.04,3.69,0,be,{rz:t*.075})},bench(e){for(const t of[-.69,.69])e.box(.46,.49,.12,0,.235,t,Le);for(const t of[-.18,0,.18])e.box(.15,.085,2.08,t,.49,0,os);e.box(.085,.36,2.08,.265,.735,0,os)},stationSign(e){for(const t of[-.94,.94])e.box(.075,2.24,.075,0,1.08,t,Ae);e.box(.16,.53,2.5,0,2.085,0,Le),e.box(.17,.045,2.49,0,1.858,0,bi)},lamp(e){e.post(0,-.21,0,5.46,.092,Ae,8,.06),e.box(1.13,.13,.31,.46,5.25,0,Le).box(.63,.044,.27,.67,5.17,0,T2)},shelter(e){for(const t of[-.69,.69])for(const o of[-1.62,1.62])e.box(.073,2.35,.073,t,1.15,o,Ae);e.box(.044,1.58,3.14,.69,1.27,0,$o).box(1.62,.16,3.57,0,2.41,0,be),e.box(.47,.13,2.8,.3,.54,0,os)}};function Ql(e,t){const o=[];for(let a=0;a<=18;a++){const s=2*Math.PI*(a%18)/18,r=Math.cos(s),n=Math.sin(s),i=(t?5:6)+.18*Math.sin(3*s)+.14*Math.cos(7*s),l=t?Math.sign(n)*5:0,c=t?3.3:4;o.push([[r*i,-.12,n*i+l],[r*i*.72,c*.28,n*i*.71+l],[r*i*.33-.27,c*.67,n*i*.33+l*.92],[r*.22-.47,c+.09*Math.cos(s),n*.26+l*.77]])}e.sheet(o,.02,{c:"#eee9db",m:5}),t&&e.box(.45,.095,7.9,-.46,3.26,0,be)}function n0(e,t,o,a,s=1.36){e.box(s,1.49,1.65,t,o,a,be).box(s+.035,.85,1.47,t,o+.14,a,$o).box(s+.12,.13,1.83,t,o+.8,a,be)}const Ip={pile:e=>Ql(e,!1),windrow:e=>Ql(e,!0),conveyor(e){for(const t of[-.72,.72]){e.beam([t,.76,-7.4],[t,4.6,7.4],.13,.22,Ae);for(const o of[-4,1,6]){const a=.8+(o+7.4)*.26;e.beam([t,-.17,o-.91],[t,a,o],.11,.13,Le),e.beam([t,-.17,o+.91],[t,a,o],.11,.13,Le)}}e.beam([0,.81,-7.4],[0,4.65,7.4],1.19,.17,sr),Ja(e,.85,.94,.42),e.plate([[-.89,1.79],[.89,1.79],[.49,.89],[-.49,.89]],1.44,0,0,-6.3,be)},bin(e){const t=[[-.4,-.18],[.4,-.18],[.4,.4],[.19,.78],[.14,1.48],[-.14,1.48],[-.19,.78],[-.4,.4]];for(const o of[-1,1])e.plate(t,7,o*2.35,0,0,co);e.plate(t,4.52,0,0,-3.15,co,{ry:Math.PI/2})},excavator(e){for(const t of[-.99,.99])e.plate([[-1.65,.04],[1.66,.04],[2,.37],[1.62,.86],[-1.62,.86],[-2,.37]],.58,t,0,-.73,sr,{ry:Math.PI/2});e.post(0,.79,-.7,.45,.97,Le,10).box(2.75,1.04,2.82,0,1.69,-1.25,be),n0(e,-.63,2.42,-.39,1.12),e.beam([.57,1.68,-.35],[.57,4.23,1.53],.45,.53,be).beam([.57,4.23,1.53],[.57,1.2,3.1],.34,.44,be),e.bar([.57,1.84,.33],[.57,3.81,1.66],.105,Ae,7),e.plate([[-.71,1.11],[.3,1.31],[.77,.31],[.25,.15],[-.59,.43]],1.16,.57,0,3.11,Le,{ry:Math.PI/2})},loader(e){for(const t of[-1.73,1.43])Ja(e,t,1.32,.73);e.box(1.97,1.26,3.63,0,1.3,-.38,be),n0(e,0,2.56,-.91);for(const t of[-.77,.77])e.beam([t,1.96,.32],[t,1.01,2.51],.19,.28,be);e.plate([[-.52,1.44],[.03,1.23],[.83,.16],[-.57,.34]],2.77,0,0,2.74,Ae,{ry:Math.PI/2})},dumpTruck(e){for(const t of[-2.71,-1.42,2.61])Ja(e,t,1.19,.49);e.box(1.65,.37,7.76,0,1.02,0,Le),n0(e,0,1.99,2.57,2.32),e.box(2.34,.61,1.24,0,1.52,3.44,be).box(2.58,.21,4.91,0,1.42,-1.35,Ae);for(const t of[-1,1])e.box(.13,1.45,5.01,t*1.23,2.15,-1.35,be),e.box(2.48,1.49,.13,0,2.15,-1.35+t*2.44,be)},siteTrailer(e){R2(e,2.94,2.44,9.84,.68),Ja(e,-1.82,1.25,.4);for(const t of[-1,1])e.post(t*1.1,-.13,3.5,.83,.095,Ae,6)},toilet(e){e.box(1.12,2.06,1.12,0,1.03,0,be).post(0,2.03,0,.19,.78,Ae,4,.68),e.box(.79,1.77,.046,0,.99,.568,be).box(.1,.12,.06,.27,1.07,.603,Le)},siltFence(e){e.box(.035,.71,6,0,.31,0,sr);for(const t of[-2.95,0,2.95])e.box(.065,1.02,.07,.045,.36,t,os)},lumber(e){for(let t=0;t<5;t++)e.box(2.12,.233,5,0,.19+t*.27,0,os);for(const t of[-1.65,1.65])e.box(2.14,1.38,.065,0,.7,t,Le)},pipes(e){for(let t=0;t<3;t++)for(let o=0;o<3-t;o++){const a=(o-(2-t)/2)*.79,s=.42+t*.65;e.bar([a,s,-3],[a,s,3],.4,Ae,10),e.bar([a,s,-2.95],[a,s,2.95],.358,Le,10,!0)}},rtg(e){const t={c:"#f5bf47",m:1},o={c:"#468ab2",m:1};for(const a of[-8.6,8.6]){e.box(.9,1.24,76,a,15.9,0,t);for(const s of[-36,36]){e.beam([a,1,s],[a,15.5,s*.96],.64,.78,o),e.beam([a,7.2,s],[a,15.3,s*.82],.36,.44,t),e.box(2.05,.95,4,a,1.3,s,o);for(const r of[-1.23,1.23])e.bar([a-.85,.74,s+r],[a+.85,.74,s+r],.74,sr,10,!0)}}for(const a of[-35,0,35])e.box(18.3,.94,.92,0,15.72,a,t);e.box(18.6,1.18,4.7,0,16.55,2.1,o).box(2.1,2.5,2.7,7.4,14.2,2.2,$o);for(const a of[-5.7,5.7])for(const s of[.9,3.3])e.post(a,8.1,s,7.55,.055,Le,5);e.box(12.1,.45,2.5,0,8.08,2.1,t)},crane(e){for(const t of[-.83,.83])for(const o of[-.83,.83])e.box(.14,29,.14,t,14.38,o,be);for(let t=0;t<6;t++)for(const o of[-1,1])e.beam([-.83,t*4.76,o*.83],[.83,(t+1)*4.76,o*.83],.12,.12,be),e.beam([o*.83,t*4.76,.83],[o*.83,(t+1)*4.76,-.83],.12,.12,be);for(const t of[-.87,.87])e.box(.12,.18,38,t,29.1,9.5,be);e.box(.13,.17,38,0,30.4,9.5,be);for(let t=-9;t<28;t+=4.5)for(const o of[-1,1])e.beam([o*.87,29.1,t],[0,30.4,t+1.5],.09,.09,be);e.box(2.44,2.1,3.14,0,28.82,-7.4,co).box(1.15,1.62,1.51,-1.05,28.39,1.15,$o);for(const t of[-8,21])e.bar([0,33.6,0],[0,30.5,t],.065,Le,5);e.post(0,29.3,0,4.3,.16,Ae,6).post(0,15,18,14,.045,Le,5)}};function Pp({make:e}){const t={};for(const[o,a]of Object.entries({...kp,...Tp,...Bp,...Rp,...Ip})){const s=vn[o];for(const r of Dp(o)??[s.l]){const n=new ho;if(a(n),r!==s.l){const l=Math.min(s.l*.22,2),c=f=>{const h=Math.min(1,Math.abs(f)/(s.l/2-l));return f+Math.sign(f)*h*(r-s.l)/2};for(const f of n.parts){f.computeBoundingBox();const{min:h,max:d}=f.boundingBox,u=(h.z+d.z)/2;if(d.z-h.z<s.l*.38)f.translate(0,0,c(u)-u);else{const g=f.attributes.position;for(let v=0;v<g.count;v++)g.setZ(v,c(g.getZ(v)));f.computeVertexNormals()}}}const i=e(n.build(),s.l>=9||s.h>6?500:320);(o==="dropLine"||s.group==="freight"||s.group==="fleet"&&!["doors","rollDoor","reeferUnit"].includes(o))&&(i.wire=!0),t[Ep(o,r)]=i}}return t}const t8=Object.freeze(Object.defineProperty({__proto__:null,createIndustryPrototypes:Pp},Symbol.toStringTag,{value:"Module"})),Pe={c:"#a6aaa7",m:1},ys={c:"#807052",m:3},Mr={c:"#302e29",m:6},B2="#b69852",mn=(e,t,o,a,s,r)=>e.bar([t-r/2,o,a],[t+r/2,o,a],s,Mr,10,!0),I2={plasticulture:["#44423b","#687447"],bare:["#81684c","#906b49"]},an={};function li(e,t,o=0,a=!0,s=!1){const r=I2[t].map(f=>new Nt(f)),n=[],i=[],l=(f,h,d,u)=>{for(const p of[f,h,d]){n.push(...p);const g=r[0].clone().lerp(r[1],u);i.push(g.r,g.g,g.b)}};for(let f=0;f<(s?1:6);f++){const h=f-(s?0:2.5),d=a?3:1;let u=null;for(let p=0;p<=d;p++){const g=p/d-.5,v=p===0||p===d?.92:.8+.18*Math.sin(f*3+p+o),m=[[h-.4,-.12,g],[h-.23,v,g],[h+.23,v,g],[h+.4,-.12,g]];if(u)for(let b=0;b<3;b++){const y=b===1?.84:.27;l(u[b],m[b],u[b+1],y),l(u[b+1],m[b],m[b+1],y)}u=m}}const c=new lt;c.setAttribute("position",new Je(n,3)),c.computeVertexNormals(),e.add(c,"#ffffff"),c.setAttribute("color",new Je(i,3))}for(const e of Object.keys(I2))an[e]=t=>li(t,e),an[e+"B"]=t=>li(t,e,7),an[e+"End"]=t=>li(t,e,0,!0,!0);function Vn(e,t,o){for(const a of o){for(const s of[-.25,.25])e.box(.095,1.08,.009,a,.48,s,ys),t&&e.box(.65,.055,.009,a,.85,s,Pe);for(const s of[-4,0,4]){const r=e.parts.length,n={c:"#574b3c",m:3};e.bar([a,-.12,s],[a+.045,.43,s+.1],.055,n,4),e.bar([a+.045,.43,s+.1],[a,.75,s+.05],.038,n,4),e.bar([a-.014,.74,s-.48],[a+.018,.78,s+.58],.022,n,4);for(let i=r;i<e.parts.length;i++)e.parts[i].scale(1,1/1.7,1/12)}for(const s of t?[-.28,.28]:[0])for(const r of[.44,.85])e.box(.018,.014,1,a+s,r,0,Pe)}}Object.assign(an,{vine:e=>Vn(e,!1,[0]),vineDouble:e=>Vn(e,!0,[0]),vineBlock:e=>Vn(e,!1,[-4.5,-1.5,1.5,4.5]),vineDoubleBlock:e=>Vn(e,!0,[-4.5,-1.5,1.5,4.5]),pivotHead(e){e.box(2.4,.32,2.4,0,.08,0,"#a39e8d"),e.post(0,.15,0,3.65,.14,Pe,10);for(const t of[-1,1])for(const o of[-1,1])e.bar([t,.18,o],[0,3.5,0],.065,Pe,5);e.box(.55,.74,.29,.48,1.43,.24,"#757a6e")},pivotSpan(e){e.bar([0,3.8,-24],[0,3.8,24],.11,Pe,8);for(const t of[-1,1])for(let o=0;o<6;o++){const a=-24+o*8,s=r=>3.8-Math.sin(Math.PI*r/6)*1.05;e.bar([t*.46,s(o),a],[t*.46,s(o+1),a+8],.038,Pe,4),e.bar([t*.46,s(o),a],[0,3.8,a+4],.03,Pe,4),e.bar([0,3.8,a+4],[t*.46,s(o+1),a+8],.03,Pe,4)}for(let t=0;t<8;t++){const o=-21+t*6;e.bar([0,3.8,o],[.12,.87,o+.1],.025,Mr,4),e.post(.12,.76,o+.1,.12,.1,"#434c47",5)}},pivotTower(e){for(const t of[-1,1])e.bar([t*1.65,.61,0],[0,3.8,0],.11,Pe,6),e.bar([t*1.58,.62,-.2],[t*1.58,.62,.2],.66,Mr,12,!0),e.bar([t*1.58,.62,-.215],[t*1.58,.62,.215],.28,Pe,10,!0);e.bar([-1.65,.61,0],[1.65,.61,0],.15,Pe,6)},endGun(e){e.bar([0,0,-.2],[0,.31,.18],.1,Pe,6),e.bar([0,.31,.18],[0,.58,1.13],.07,"#947658",7,!0)}});const _a="#d7d8cf",i0="#536c75",X0={s:1,m:1};function zp(e,t){const o=t==="businessJet"||t==="airliner",a=t==="airliner",s=a?35:o?15:t==="twin"?13:10,r=a?37:o?16:t==="twin"?10:8,n=a?1.84:o?.86:.62,i=a?3.7:o?1.74:1.2,l=[[-1,.04],[-.82,.51],[-.53,.95],[-.25,1],[.57,1],[.81,.83],[.95,.47],[1,.12]],c=[[-1,.48],[-.75,.77],[-.45,1],[.22,1],[.7,.98],[.88,.95],[1,.92]],f=(u,p,g,v,m,b,y,w)=>{const C=w?w.map(([E,L])=>[L*v,E*b]):Array.from({length:7},(E,L)=>[Math.sin(L/6*Math.PI)*v,(L/6-.5)*2*b]),M=o?8:t==="twin"?7:12,S=C.map(([E,L])=>Array.from({length:M+1},(N,z)=>[u+Math.cos(-z/M*2*Math.PI)*E,p+Math.sin(-z/M*2*Math.PI)*E*m/v,g+L])),A=[],B=[];S.forEach((E,L)=>E.forEach((N,z)=>{if(A.push(...N),L&&z){const R=L*(M+1)+z;B.push(R-1,R,R-M-2,R,R-M-1,R-M-2)}})),e.add(Vl(A,B),y)},h=[[-1,.06],[-.81,.2],[-.43,.48],[-.08,.87],[.18,1],[.35,.94],[.48,.79],[.82,.72],[.96,.59],[1,.3]];if(f(0,i,0,n,n,r*.5,_a,a?l:o?null:h),e.box(n*(o?1.82:1.66),o?.16:.085,r*.5,0,i+.05,-r*.03,X0),a){const u=(p,g,v,m)=>e.add(Vl([...p,...g,...v,...m],[0,1,2,0,2,3]),i0);for(const p of[-1,1]){for(let y=0;y<13;y++){const w=r*(-.24+y*.042),C=[p*n*.974,i+n*.2,w-.16],M=[p*n*.974,i+n*.2,w+.16],S=[p*n*.924,i+n*.33,w+.16],A=[p*n*.924,i+n*.33,w-.16];p>0?u(A,S,M,C):u(C,M,S,A)}const g=[p*n*.79,i+n*.31,r*.395],v=[p*n*.58,i+n*.48,r*.413],m=[p*n*.1,i+n*.62,r*.432],b=[p*n*.12,i+n*.67,r*.403];p>0?u(b,m,v,g):u(g,v,m,b)}}else if(o)f(0,i+n*.68,r*.19,n*.79,n*.47,r*.047,i0);else{f(0,i+n*.62,r*.096,n*.93,n*.88,r*.165,i0,[[-1,.2],[-.68,.78],[-.24,1],[.43,.97],[1,.27]]);for(const u of[-1,1])e.bar([u*n*.93,i+.4,r*.09],[u*n*.72,i+.87,r*.075],.032,_a,4)}const d=i+(t==="highWing"?n*.9:-n*.57);for(const u of[-1,1]){const p=u*s*.5,g=r*(o?.16:.12),v=o?-r*.19:-.32,m=o?[[0,g],[p*.82,v+g*.48],[p,v+g*.25],[p,v-g*.22],[u*s*.17,-g*.8],[0,-g]]:[[0,.78],[p*.82,.78],[p,.52],[p,-.52],[p*.8,-.75],[0,-.86]];e.plate(m,o?.22:.13,0,d,0,_a,{rx:Math.PI/2}),e.plate([[0,-r*.31],[p*.36,-r*.41],[p*.36,-r*.46],[0,-r*.46]],.15,0,i+n*.35,0,_a,{rx:Math.PI/2});const b=a?.6:o?.3:.23;if(e.bar([u*n*.6,i-.28,-.15*r],[u*n*1.55,b,-.14*r],a?.13:.055,Pe,5),mn(e,u*n*1.55,b,-r*.14,b,b*.68),o||t==="twin"){const y=u*(a?s*.22:o?n*1.36:s*.21),w=o&&!a?-r*.23:r*.09,C=a?d-.78:i,M=r*(a?.058:.105);f(y,C,w,n*.5,n*.52,M,"#c8c9c6",a?c:null),a&&e.bar([y,C,w+M-.04],[y,C,w+M+.015],n*.425,"#414749",8,!0),o||e.box(.09,1.55,.09,y,i,w+r*.1,Mr,{rz:.33})}t==="highWing"&&e.bar([u*.43,i-.35,0],[u*s*.28,d,-.15],.045,Pe,5)}e.plate([[-r*.04,0],[r*.035,0],[r*.078,r*.145],[r*.045,r*.15],[-r*.064,r*.037]],.18,0,i,-r*.39,X0,{ry:Math.PI/2}),e.bar([0,i-.28,r*.28],[0,.24,r*.29],.064,Pe,6),mn(e,0,a?.49:.22,r*.29,a?.49:.22,a?.27:.15),!o&&t!=="twin"&&e.box(.13,1.75,.1,0,i,r*.495,Mr,{rz:.4})}function Vl(e,t){const o=new lt;return o.setAttribute("position",new Je(e,3)),o.setIndex(t),o.computeVertexNormals(),o}const p1=Object.fromEntries(["highWing","lowWing","twin","businessJet","airliner"].map(e=>[e,t=>zp(t,e)]));for(const[e,t]of Object.entries({edgeBlue:"#315fb4",edgeAmber:"#e6b455",edgeLight:"#ede8c8",thresholdLight:"#47966d"}))p1[e]=o=>{o.post(0,-.09,0,.35,.065,"#cda742",6),o.post(0,.25,0,.12,.092,{c:t,m:7},8,.06)};Object.assign(p1,{papi(e){e.box(.9,.35,.67,0,.48,0,_a),e.box(.73,.17,.04,0,.49,.34,{s:1,m:7});for(const t of[-.32,.32])e.post(t,-.06,0,.46,.05,Pe,6)},windsock(e){e.post(0,-.15,0,5.6,.075,Pe,8);for(let t=0;t<5;t++){const o=.2+t*.52;e.bar([0,5.44-o*.25,o],[0,5.44-(o+.53)*.25,o+.53],.34-t*.045,t%2?_a:X0,8)}},airSign(e){e.box(1.65,.62,.27,0,.45,0,"#4e4640"),e.box(1.52,.47,.28,0,.46,0,"#ad372c");for(const t of[-.5,.48])e.post(t,-.07,0,.29,.054,Pe,6),e.box(.19,.28,.29,t,.46,0,_a)},locationSign(e){e.box(1.65,.62,.27,0,.45,0,"#d4aa43"),e.box(1.54,.5,.28,0,.45,0,"#272a29");for(const t of[-.5,.48])e.post(t,-.07,0,.29,.054,Pe,6);for(const t of[-.11,.11])e.box(.045,.3,.29,t,.46,0,"#ecc149",{rz:t*2});e.box(.2,.045,.3,0,.44,0,"#ecc149")},tieDown(e){e.disc(0,.018,0,.24,"#9c9789",10),e.torus(0,.034,0,.1,.023,Pe,{flat:!1,n:4,m:8})},beacon(e){e.post(0,-.15,0,9,.13,Pe,8),e.box(1.1,.38,.48,0,8.95,0,"#747d73");for(const t of[-1,1])e.box(.13,.26,.36,t*.54,8.96,0,t<0?"#a3c9aa":_a)}});const Zo={c:"#ddd9cd",m:5},en={c:"#bcb8ae",m:5},$s={s:1,m:1},Yr=(e,t=.78,o=.42)=>e.box(t,.2,o,0,.06,0,en),Lp=e=>{e.plate([[-.29,-.13],[.29,-.13],[.29,.78],[.25,.87],[.14,.92],[-.14,.92],[-.25,.87],[-.29,.78]],.17,0,0,0,Zo)},P2=e=>e.plate([[-.165,-.25],[.165,-.25],[.165,.54],[.13,.595],[0,.61],[-.13,.595],[-.165,.54]],.1,0,0,0,{c:"#f4f2e9",m:5}),l0=(e,t,o,a,s)=>{mn(e,t,o,a,s,s*.46),e.bar([t-s*.25,o,a],[t+s*.25,o,a],s*.48,"#b8ab7d",8,!0)};function jl(e,t){const o=t?"#e3e1d7":B2;e.bar([-.66,.69,0],[.66,.69,0],.72,o,14,!0);for(const a of[-.47,.47])e.bar([a-.018,.69,0],[a+.018,.69,0],.728,t?"#c7c6ba":"#91794b",14);if(!t)for(const a of[-1,1])for(const s of[.28,.52])e.bar([a*.664,.69,0],[a*.672,.69,0],s,s>.3?"#bc9d5b":"#a5864b",12,!0)}function ql(e,t){const o=t?7.8:6.2;e.box(2.34,1.94,o,0,1.47,0,"#d7d4c7"),e.box(2.22,.2,o-.12,0,2.51,0,"#e4e0d6"),e.box(2.36,.13,o-.12,0,1.24,0,$s),e.box(.84,.19,1.15,0,2.67,.3,"#aaa99b");for(const a of[-1,1]){for(const s of[-o*.27,o*.12])e.box(.03,.57,1.28,a*1.18,1.94,s,"#536065");for(const s of t?[-2.3,2.5]:[-.9,-.12])mn(e,a*1.04,.38,s,.39,.23)}if(t)e.box(1.99,.74,.04,0,1.94,o*.5,"#45565c");else for(const a of[-1,1])e.beam([a*.84,.48,o*.47],[0,.44,o*.71],.07,.09,Pe)}function z2(e,t,o,a,s,r,n,i){const l=new ir(1,0),c=l.attributes.position,f=i*2.4,h=Math.cos(f),d=Math.sin(f);for(let u=0;u<c.count;u++){const p=c.getX(u),g=c.getY(u),v=c.getZ(u),m=1+.19*Math.sin(8*p-11*v+i);c.setXYZ(u,t+(h*p+d*v)*s*m,o+g*r+.16*p*r,a+(h*v-d*p)*n*m)}l.computeVertexNormals(),e.add(l,{c:["#afb3af","#d0cdc1","#929b99","#c1c1b8"][Math.abs(i)%4],m:5})}function Yl(e,t){e.plate([[-.45,-.66],[.45,-.66],[.45,-.31],[-.45,.57]],1,0,0,0,"#757a73");for(let o=0;o<t;o++)for(let a=0;a<3;a++){const s=(a-1)*.33,r=(o+.5+(a%2-.5)*.24)/t-.5,n=o*13+a*7;z2(e,s+.039*Math.sin(n),.43-s+.12*Math.sin(n+1),r,.23,.38,(.58+.09*Math.sin(n))/t,n)}}const xi={veteranTablet:P2,tablet:Lp,slant(e){Yr(e),e.plate([[-.23,.14],[.23,.14],[.23,.6],[-.11,.72]],.67,0,0,0,Zo,{ry:Math.PI/2})},marker(e){e.box(.65,.15,.39,0,.045,0,en),e.box(.5,.024,.29,0,.131,0,"#89826b")},cross(e){Yr(e),e.box(.16,1.08,.16,0,.62,0,Zo),e.box(.6,.15,.17,0,.89,0,Zo)},obelisk(e){Yr(e,.84,.78),e.box(.58,.38,.55,0,.29,0,Zo),e.post(0,.46,0,1.5,.32,Zo,4,.19),e.post(0,1.96,0,.25,.19,Zo,4,0)},family(e){Yr(e,1.5,.56),e.plate([[-.64,.15],[.64,.15],[.64,.82],[.41,.96],[.19,.94],[0,1.02],[-.35,.93],[-.64,.85]],.26,0,0,0,Zo)},columbarium(e){Yr(e,3.25,.91),e.box(3.1,1.67,.76,0,.94,0,en);for(let t=0;t<3;t++)for(let o=0;o<6;o++)e.box(.47,.46,.78,(o-2.5)*.51,.45+t*.51,0,Zo);e.box(3.3,.14,.94,0,1.85,0,en)},mausoleum(e){e.box(3.4,2.72,4.2,0,1.28,0,en),e.plate([[-1.9,2.62],[1.9,2.62],[0,3.38]],4.6,0,0,0,Zo),e.box(.97,1.97,.08,0,.96,2.13,"#59615a");for(const t of[-1.37,1.37])e.post(t,-.03,2.14,2.7,.17,Zo,8)},flag(e){e.post(0,-.12,0,6.2,.066,Pe,7),e.box(1.32,.74,.025,.69,5.55,0,"#d8d3c5");for(let t=0;t<6;t++)e.box(1.32,.064,.032,.69,5.23+t*.12,0,"#9b4a43");e.box(.57,.4,.04,.31,5.71,0,"#445873")},bollard(e){e.post(0,-.11,0,.92,.11,"#aaa386",10),e.post(0,.56,0,.1,.115,"#d5b457",10)},launchSign(e){e.post(0,-.08,0,1.94,.048,Pe,6),e.box(.64,.55,.045,0,1.6,0,"#436174"),e.box(.36,.13,.05,0,1.58,0,"#dedccd",{rz:-.17})},cap(e){e.box(1,1,1,0,.5,0,"#a4a196")},jettyLight(e){e.post(0,-.12,0,2.15,.13,Pe,8),e.post(0,1.88,0,.52,.22,"#c8c5ac",8),e.post(0,2.4,0,.12,.25,"#8f5043",8,.12)},rubble(e){e.box(.8,1.16,1,0,-.12,0,"#797d76");for(let t=0;t<3;t++)for(const o of[-1,1]){const a=t*7+o;z2(e,o*.23+.035*Math.sin(a),.76+.12*Math.sin(a*2),(t-1+o*.13)/3,.34,.4,.208,a)}},armour:e=>Yl(e,3),armourFine:e=>Yl(e,5),roundBale:e=>jl(e,!1),wrappedBale:e=>jl(e,!0),squareStack(e){for(let t=0;t<3;t++)for(let o=0;o<3-t;o++){const a=(o-(2-t)/2)*1.04,s=.34+t*.72;e.box(1.01,.69,2.1,a,s,0,B2);for(const r of[-.67,.67])e.box(1.02,.7,.025,a,s,r,"#867443")}},binFittings(e){e.post(0,1.006,0,.38,1.025,Pe,24,.055);for(let t=1;t<9;t++)e.bar([0,t/9,0],[0,t/9+.009,0],1.006,"#939a96",28);for(const t of[-.055,.055])e.bar([t,.025,1.028],[t,1.06,1.028],.007,Pe,4);for(let t=0;t<12;t++)e.bar([-.055,.06+t*.083,1.028],[.055,.06+t*.083,1.028],.005,Pe,4)},grainBin(e){for(let t=0;t<6;t++){const o=t*Math.PI/3;e.post(2.1*Math.cos(o),-.15,2.1*Math.sin(o),1.35,.13,Pe,5)}e.post(0,.44,0,.93,1,Pe,16,2.68),e.post(0,1.36,0,4.55,2.68,Pe,20),e.post(0,5.9,0,1.43,2.81,"#9b9d98",20,.21);for(let t=0;t<7;t++)e.bar([0,1.54+t*.64,0],[0,1.59+t*.64,0],2.7,"#89908d",16);for(const t of[-.23,.23])e.bar([t,.28,2.73],[t,6.12,2.73],.033,Pe,5);for(let t=0;t<14;t++)e.bar([-.23,.53+t*.37,2.73],[.23,.53+t*.37,2.73],.025,Pe,4)},trough(e){e.lathe([[.64,0],[.77,.57],[.72,.63],[.66,.56],[.55,.14]],Pe,12),e.disc(0,.5,0,.65,"#697773",12)},feedBunk(e){for(const t of[-1.6,1.6])e.box(.86,.48,.18,0,.19,t,"#99968b");e.box(.84,.14,4.2,0,.46,0,"#968d73");for(const t of[-.43,.43])e.box(.12,.42,4.2,t,.62,0,"#aaa291",{rz:t*.65})},panel(e){for(const t of[-1.65,1.65])e.post(0,-.12,t,1.64,.055,Pe,6);for(let t=0;t<5;t++)e.bar([0,.29+t*.28,-1.65],[0,.29+t*.28,1.65],.035,Pe,5)},windmill(e){for(const t of[-1,1])for(const o of[-1,1])e.bar([t,-.12,o],[t*.18,6.85,o*.18],.06,Pe,5);for(let t=0;t<12;t++){const o=t*Math.PI/6;e.box(.29,1.32,.05,-Math.sin(o)*.93,7.05+Math.cos(o)*.93,.34,Pe,{rz:o})}e.beam([0,6.98,0],[0,6.98,-2.38],.07,.09,Pe),e.box(.08,.81,.95,0,7,-2.07,"#989b92")},silage(e){for(const t of[-3.2,3.2])e.box(.24,1.86,11,t,.84,0,"#aaa698");e.box(6.4,1.86,.24,0,.84,-5.42,"#aaa698"),e.plate([[-3,.02],[3,.02],[2.6,1.28],[.7,1.73],[-2.4,1.5]],8.3,0,0,-1.12,"#80816b")},tractor(e){e.box(1.35,.82,2.8,0,.98,0,$s),e.box(1.25,.73,1.44,0,1.53,.73,$s),e.box(1.44,1.06,1.38,0,2.06,-.67,"#63777a"),e.box(1.57,.13,1.51,0,2.66,-.67,$s);for(const t of[-1,1])l0(e,t*.86,.8,-.8,.81),l0(e,t*.76,.51,.98,.52);e.post(.4,1.77,.45,.78,.068,Mr,6)},wagon(e){e.box(2.36,.21,5,0,1.03,0,ys);for(const t of[-1.13,1.13])e.box(.13,.69,4.95,t,1.47,0,ys);for(const t of[-1,1])for(const o of[-1.56,1.55])l0(e,t*1.01,.5,o,.51)},planter(e){e.box(5.8,.22,.29,0,.91,0,Pe);for(let t=0;t<6;t++){const o=(t-2.5)*.91;e.post(o,.82,0,.62,.19,$s,6,.32),mn(e,o,.31,-.35,.32,.16)}e.beam([0,.87,0],[0,.55,1.65],.18,.17,Pe)},tent(e){e.plate([[-1.42,-.04],[1.42,-.04],[.27,1.52],[-.24,1.52]],2.92,0,0,0,$s),e.plate([[-.72,0],[.72,0],[0,1.03]],.022,0,0,1.47,"#4e5246")},trailer:e=>ql(e,!1),motorhome:e=>ql(e,!0),hookup(e){e.post(0,-.1,0,.74,.09,Pe,6),e.box(.36,.46,.25,0,.76,0,"#9eaa94"),e.box(.16,.15,.04,0,.77,.14,"#626962")},lifeguard(e){for(const t of[-1,1])for(const o of[-.82,.82])e.box(.14,2.36,.14,t,1.07,o,ys);e.box(2.75,.19,2.46,0,2.21,0,ys),e.box(2.28,1.37,1.86,0,2.93,0,"#babca4"),e.box(2.31,.53,1.9,0,3.44,0,"#617779"),e.box(2.92,.18,2.54,0,3.87,0,"#b6a792",{rz:.09});for(let t=0;t<7;t++)e.box(.81,.09,.15,0,.25+t*.3,1.78-t*.085,ys)},duneFence(e){for(let t=0;t<13;t++)e.box(.055,.89,.036,(t-6)*.12,.39,0,ys,{rz:.014*Math.sin(t)});for(const t of[.23,.64])e.bar([-.8,t,0],[.8,t,0],.012,Pe,4)}};for(const e of["tablet","slant","marker","cross","family","obelisk"])xi[e+"Row"]=t=>{for(const o of[-2.35,0,2.35]){const a=t.parts.length;xi[e](t);for(const s of t.parts.slice(a))s.translate(o,0,0)}};xi.veteranRow=e=>{for(let t=0;t<6;t++){const o=e.parts.length;P2(e),e.parts[o].rotateY(Math.PI/2).translate(0,0,(t-2.5)*2.35)}};const Kl=new WeakSet;function Xl(e){const t=e.geometry.attributes.uv;for(let r=0;r<t.count;r++)t.setY(r,-1);const o=e.material;if(!o||Kl.has(o))return e;Kl.add(o);const a=o.onBeforeCompile,s=o.customProgramCacheKey.bind(o);return o.onBeforeCompile=function(r,n){a.call(this,r,n),r.vertexShader=r.vertexShader.replace("#include <project_vertex>",`if (uv.y<-.5) transformed.y+=position.z*aVariant.y;
#include <project_vertex>`).replace("vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;","vec3 at=(modelMatrix*instanceMatrix*vec4(uv.y<-.5?transformed:vec3(0.),1.)).xyz;").replace("if (vDissolve<=0.)","if (uv.y>=-.5 && vDissolve<=0.)")},o.customProgramCacheKey=()=>s()+"|ruralRow",e}function Fp({make:e}){const t={};for(const[o,a]of Object.entries({...an,...p1,...xi})){const s=new ho;a(s);const r=/^(plasticulture|bare)(B|End)?$/.test(o),n=r||o.startsWith("vine")?125:o.startsWith("veteran")?195:/pivot|airliner|beacon|grainBin|rubble|jettyLight|businessJet/.test(o)?560:/Wing|twin|windmill|mausoleum/.test(o)?360:180,i=e(s.build(),n,!r);if(r){const[,l,c]=o.match(/^(plasticulture|bare)(B|End)?$/),f=new ho;li(f,l,0,!1,c==="End"),i.parts=[Xl(e(f.build(),125,!1)),Xl(e(i.geometry,100,!1))]}(o==="pivotSpan"||o==="veteranRow")&&(i.wire=!0),t["rural."+o]=i}return t}const o8=Object.freeze(Object.defineProperty({__proto__:null,createRuralPrototypes:Fp},Symbol.toStringTag,{value:"Module"})),Np=["triangle","sail","hip","gable","umbrella","pavilion","gazebo","pergola","bandshell"],Op=e=>e==="triangle"?[[-2.9,-2.9],[2.9,-2.9],[0,2.9]]:e==="umbrella"?[[-2.75,0]]:e==="gazebo"?Array.from({length:8},(t,o)=>[2.85*Math.cos(o*Math.PI/4),2.85*Math.sin(o*Math.PI/4)]):e==="bandshell"?[[-2.9,-2.6],[2.9,-2.6]]:[[-2.9,-2.9],[2.9,-2.9],[2.9,2.9],[-2.9,2.9]],Hp=(e,t)=>e==="triangle"||e==="sail"?3+(t%2?-.36:.36):e==="umbrella"?3.55:3,qt={c:"#a6b0b2",m:pe},zo={c:"#41484d",m:pe},c0={c:"#95754f",m:Ot},f0={s:4,m:Xe},Up={s:3,m:pe},Gp={s:3,m:ae},Zl={c:"#b5b1a7",m:Xt};function Wp(e,t){const o=(s,r,n)=>e.sheet([[s,r],[n,n]],.045,f0);if(t==="pergola"){const s={s:4,m:Ot};for(const r of[-2.9,2.9])e.box(6.3,.2,.15,0,3.03,r,s);for(let r=-5;r<=5;r++)e.box(.13,.23,6.4,r*.58,3.22,0,s);return}if(t==="bandshell"){const s=[];for(let r=0;r<=9;r++){const n=r*Math.PI/9;s.push([[-3*Math.cos(n),.08+3.95*Math.sin(n),3],[-2.95*Math.cos(n),.08+3.75*Math.sin(n),-.5],[-2.7*Math.cos(n),.08+3*Math.sin(n),-3]])}e.sheet(s,.09,f0);for(let r=1;r<9;r++)o(s[r][2],s[r+1][2],[0,0,-3]);return}if(t==="sail"||t==="triangle"){const s=Op(t),r=s.map(([i,l],c)=>[i,Hp(t,c),l]),n=[0,2.88,t==="triangle"?-1:0];for(let i=0;i<s.length;i++){const l=r[i],c=r[(i+1)%s.length],f=l.map((h,d)=>(h+c[d])*.5);f[0]*=.89,f[2]*=.89,f[1]-=.13,o(l,f,n),o(f,c,n)}return}if(t==="umbrella"||t==="gazebo"){for(let s=0;s<8;s++){const r=n=>[3*Math.cos(n*Math.PI/4),3,3*Math.sin(n*Math.PI/4)];o(r(s),r(s+1),[0,3.95,0]),e.bar(r(s),[0,3.91,0],.033,zo,4)}t==="umbrella"&&e.beam([-2.75,3.52,0],[0,3.9,0],.09,.11,zo);return}const a=t==="hip"?1.35:3.14;for(const s of[-1,1])e.sheet([[[-3.14,3,3.14*s],[3.14,3,3.14*s]],[[-a,4,0],[a,4,0]]],.07,t==="pavilion"?{s:4,m:pe}:f0);for(const s of[-1,1]){t==="hip"&&o([s*3.14,3,-3.14],[s*3.14,3,3.14],[s*a,4,0]),e.beam([s*2.9,2.95,-3],[s*2.9,2.95,3],.12,.14,zo);for(const r of[-1,1])e.beam([s*2.9,3,r*2.9],[s*a,3.94,0],.09,.12,zo)}}function Qp(e,t){for(let o=0;o<t;o++){const a=(t/2-o-.5)*.76,s=.45+o*.285;e.box(5.96,.085,.29,0,s,a,Up),e.box(5.96,.065,.39,0,s-.27,a+.23,qt)}for(const o of[-2.6,0,2.6])e.beam([o,.08,t*.38],[o,t*.285+.08,-t*.38],.095,.13,zo),e.box(.11,t*.285,.11,o,t*.1425,-t*.38+.2,zo),e.box(.08,1.05,.08,o,t*.285+.63,-t*.38,qt);for(const o of[.72,1.14])e.box(6,.055,.055,0,t*.285+o,-t*.38,qt)}function Vp(e,t){const o=[],a=t?10:7;for(let s=0;s<=14;s++){const r=s/14,n=.38+4.1*(1-r*r*(3-2*r)),i=1.35*Math.sin(r*Math.PI*2),l=10*r,c=1.35*Math.PI*2*Math.cos(r*Math.PI*2),f=Math.hypot(c,10);o.push(Array.from({length:a+1},(h,d)=>{const u=t?d/a*Math.PI*2:(d/a-.5)*Math.PI*1.05,p=.66*Math.sin(u);return[i+p*10/f,n+.66*(1-Math.cos(u)),l-p*c/f]})),[0,4,8,12].includes(s)&&e.post(i,-.16,l,n+.14,.095,qt,6)}e.sheet(o,.055,Gp)}function jp({make:e}){const t={},o=(a,s,r=340)=>{const n=new ho;s(n),t[a]=e(n.build(),r,!0)};for(const a of Np)o("shade."+a,s=>Wp(s,a),460);o("shade.post",a=>a.post(0,0,0,1,.095,zo,8)),o("shade.timberPost",a=>a.box(.18,1,.18,0,.5,0,c0));for(const a of[3,5,10,15])o("grandstand.rows"+a,s=>Qp(s,a),530);o("grandstand.access",a=>{a.sheet([[[-1,.05,2.5],[1,.05,2.5]],[[-1,.38,-.8],[1,.38,-.8]]],.09,qt);for(let s=0;s<5;s++)a.box(2,.18,.35,0,.43+s*.19,-1.02-s*.34,qt);for(const s of[-1,1]){for(const[r,n]of[[.02,2.45],[.35,-.8],[1.24,-2.46]])a.post(.88*s,r,n,.84,.033,qt,5);a.bar([.88*s,.86,2.45],[.88*s,1.19,-.8],.036,qt,6),a.bar([.88*s,1.19,-.8],[.88*s,2.08,-2.46],.036,qt,6)}}),o("street.noticeboard",a=>{for(const s of[-1,1])a.box(.13,2.15,.13,s*.85,.89,0,c0);a.box(1.8,1.12,.13,0,1.32,0,c0),a.box(1.58,.9,.025,0,1.32,.078,"#64573e");for(const[s,r,n,i]of[[-.48,1.34,.36,.56],[-.04,1.43,.41,.4],[.46,1.28,.32,.56]])a.box(n,i,.014,s,r,.102,"#d8cfb2");a.box(2.04,.12,.44,0,1.94,0,zo)}),o("grandstand.pressBox",a=>{a.box(5.1,2.15,2.1,0,1.08,0,Zl),a.box(4.75,.85,.04,0,1.28,1.065,zo),a.box(5.45,.14,2.5,0,2.22,0,qt)}),o("street.flexPost",a=>{a.post(0,-.03,0,.1,.13,zo),a.post(0,.06,0,.79,.05,{s:1,m:ae}),a.post(0,.63,0,.12,.052,"#b9bfbc")},150),o("street.separator",a=>a.plate([[-1,0],[1,0],[.87,.13],[-.87,.13]],.3,0,-.015,0,Zl),180),o("street.chevron",a=>{a.post(0,-.2,0,1.65,.044,qt,6),a.box(.67,.75,.04,0,1.45,0,"#e3b325"),a.plate([[-.21,-.31],[-.03,-.31],[.24,0],[-.03,.31],[-.21,.31],[.04,0]],.012,0,1.45,.024,"#28292b")},250),o("street.treegrate",a=>{const s={c:"#2f2d2a",m:pe};a.box(1.34,.012,1.34,0,.006,0,"#3a3029");for(const r of[-1,1])a.box(1.42,.03,.06,0,.015,r*.68,s),a.box(.06,.03,1.42,r*.68,.015,0,s);for(let r=-4;r<=4;r++)Math.abs(r)>1&&a.box(1.3,.022,.035,0,.011,r*.14,s);for(const r of[-1,1])a.box(.42,.022,.035,r*.44,.011,-.14,s),a.box(.42,.022,.035,r*.44,.011,.14,s),a.box(.42,.022,.035,r*.44,.011,0,s);a.torus(0,.012,0,.24,.025,s,{n:4,m:16})},140),o("street.shrub",a=>{a.ball(0,.27,0,.5,"#586c39",8,4,.68),a.ball(.25,.26,.14,.29,"#697745",6,4)},200),o("aquatic.block",a=>{a.box(.44,.48,.43,0,.24,0,qt),a.box(.67,.08,.72,0,.53,0,{s:3,m:ae},{rx:.1}),a.bar([-.2,.38,.28],[.2,.38,.28],.024,zo)});for(const a of[!0,!1])o(a?"aquatic.tube":"aquatic.flume",s=>Vp(s,a));return o("aquatic.tower",a=>{for(const s of[-.85,.85])for(const r of[-.85,.85])a.post(s,-.22,r,4.72,.075,qt,6);a.box(1.95,.14,1.95,0,4.45,0,zo);for(const s of[-.92,.92])a.box(.04,1,.04,s,5,-.9,qt),a.box(.04,1,.04,s,5,.9,qt),a.box(.06,.06,1.9,s,5.5,0,qt);for(let s=0;s<14;s++)a.box(.8,.05,.25,0,.28+s*.3,-3.5+s*.19,qt)}),t}const a8=Object.freeze(Object.defineProperty({__proto__:null,createStreetscapePrototypes:jp},Symbol.toStringTag,{value:"Module"})),qp=`
varying vec3 vPlace;varying vec3 vFace;
float bHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+vec2(1,1)),f.x),f.y);}
`;function d0(e,t,o){return Ho(e,t==="railPanel"?"walk":"thing"),e.onBeforeCompile=a=>{a.vertexShader=a.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vPlace;varying vec3 vFace;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vPlace=(modelMatrix*vec4(transformed,1.)).xyz;vFace=objectNormal;`),a.fragmentShader=a.fragmentShader.replace("#include <common>",`#include <common>
${qp}`).replace("#include <color_fragment>",`#include <color_fragment>
{${o}}`)},e.customProgramCacheKey=()=>t,e}function s8(){return{bridge:d0(new oo({color:"#b4afa4"}),"bridge",`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      float far=smoothstep(60.,220.,length(vViewPosition));
      float grain=bNoise(w*9.)*.5+bNoise(w*3.1)*.5,broad=bNoise(w*.35+3.);
      float run=bNoise(vec2(w.x*1.3,w.y*.12))*step(f.y,.7);
      diffuseColor.rgb*=mix(mix(.9,1.06,grain)*mix(.9,1.04,broad)*mix(1.,.86,run*run),.93,far);`),railSteel:Ho(new Uo({color:"#6f6a64",roughness:.42,metalness:.6}),"wall"),bridgeSteel:d0(new oo({vertexColors:!0}),"bridgeSteel",`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      diffuseColor.rgb*=mix(.82,1.1,bNoise(w*2.3))*mix(.94,1.04,bNoise(w*14.));`),railPanel:d0(new oo({color:"#6d6a66",polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),"railPanel",`
      diffuseColor.rgb*=mix(.85,1.08,bNoise(vPlace.xz*5.))*mix(.9,1.05,bNoise(vPlace.xz*.8));`)}}const bn=(e,t)=>{e=e.index?e.toNonIndexed():e;const o=new Nt(t),a=e.attributes.position.count,s=new Float32Array(a*3);for(let r=0;r<a;r++)s.set([o.r,o.g,o.b],r*3);return e.setAttribute("color",new Oe(s,3)),e.deleteAttribute("uv"),e},xn=(e,t,o,a,s=0,r=0,n=0)=>e.applyMatrix4(new je().compose(new fe(t,o,a),new ks().setFromEuler(new Mi(s,r,n)),new fe(1,1,1))),rr=(e,t,o,a,s=0,r=0,n=0,i=0,l=0,c=0)=>xn(bn(new vr(e,t,o),a),s,r,n,i,l,c),h0=(e,t,o,a=0,s=0,r=0,n=10)=>xn(bn(new Ht(e,e,t,n),o),a,s+t/2,r);function Yp(e){const t=new vr(2.6,.14,.23),o=[...t.index.array];return o.splice(18,6),t.setIndex(o),xn(bn(t,"#4f4136"),0,-.035,e)}const Jl=e=>[1,-1].flatMap(t=>[rr(1.22,.23,.025,"#efeee8",0,e,.07,0,0,t*.785),rr(1.22,.03,.027,"#a6161c",0,e,.071,0,0,t*.785)]);function r8(){const e=s=>Ho(Sn(new oo({vertexColors:!0}),s),"thing"),t=(s,r,n=!0)=>{const i=n1(s);return i.computeBoundingSphere(),{geometry:i,material:e(r),range:r,castShadow:n}},o=[];for(let s=0;s<9;s++)o.push(rr(.11,.5,.03,s%2?"#efeee8":"#b3161d",.32,1.6+s*.5,-.02,0,0,-.03));const a=[-.42,.42].flatMap(s=>[xn(bn(new Ht(.21,.21,.03,18),"#111214"),s,2.35,.1,Math.PI/2),xn(bn(new Ht(.1,.1,.06,14),"#5a0f12"),s,2.35,.13,Math.PI/2)]);return{"rail.ties":t([0,1,2,3].map(s=>Yp((s-1.5)*.56)),230,!1),"rail.crossbuck":t([h0(.045,3.1,"#9ba0a2"),...Jl(2.75)],170),"rail.gate":t([h0(.3,.32,"#8f8d87",0,-.05),h0(.075,3.5,"#a9adad"),...Jl(3.15),rr(1.05,.08,.08,"#222427",0,2.35,.02),...a,rr(.34,.62,.3,"#b9bcbc",.2,1.05,0),...o,rr(.5,.2,.04,"#efeee8",0,2.78,.07)],320)}}const wi={corn:["#3f6a34","#5c8244","#7d9c52"],sorghum:["#607e43","#77944e","#91a961"],soybean:["#436739","#658743","#85a453"],cotton:["#516b3d","#748546","#92a061"],vegetable:["#487654","#70a072","#a2bd82"],vineyard:["#566b35","#74883e","#91a154"],grain:["#928e4b","#b5ab68","#cec17c"],hay:["#948251","#bba26a","#d7be82"]};function Kp(e,{a:t,n:o,size:a,random:s}){t.scale(a/256,a/256),o.scale(a/256,a/256);const r=wi[e],n=()=>r[Math.floor(s()*r.length)];function i(f,h,d,u,p,g,v,m){t.beginPath(),t.moveTo(f,h),t.quadraticCurveTo(d,u,p,g),t.strokeStyle=m,t.lineWidth=v,t.stroke()}function l(f,h,d,u,p,g,v=0){const m=Math.hypot(d,u)||1,b=-u/m*p,y=d/m*p,w=f+d*.52,C=h+u*.52-v;t.beginPath(),t.moveTo(f,h),t.quadraticCurveTo(w+b,C+y,f+d,h+u),t.quadraticCurveTo(w-b,C-y,f,h);const M=t.createLinearGradient(f,h,f+d,h+u);M.addColorStop(0,r[0]),M.addColorStop(.48,g),M.addColorStop(.82,g),M.addColorStop(1,r[2]),t.fillStyle=M,t.fill(),i(f,h,w,C,f+d*.93,h+u*.93,Math.max(.55,p*.068),"#94a067")}function c(f,h,d,u,p,g){t.beginPath(),t.ellipse(f,h,d,u,p,0,Math.PI*2),t.fillStyle=g,t.fill()}if(e==="corn"||e==="sorghum")for(const f of[128]){const h=26+s()*12,d=f+s()*12-6;i(f,259,f-2,130,d,h,2.6,"#5d7a45");for(let u=0;u<8;u++){const p=227-u*23,g=u%2?1:-1,v=(1-u*.065)*(82+s()*42);l(f+(d-f)*(256-p)/256,p,g*v,-9+s()*26,3.8+s()*2.6,n(),21+s()*19)}if(e==="sorghum")for(let u=0;u<64;u++){const p=s(),g=Math.sin(Math.PI*p)**.7*9;c(d+(s()-.5)*g*2,h+23*p,2.3,2.8,0,u%3?"#8c5434":"#a26b3e")}else{i(d,h+16,d-1,h+2,d+1,h-12,1.1,"#8f8a58");for(let u=0;u<9;u++){const p=u%2?1:-1,g=h+10-u*1.1,v=p*(3+s()*7);i(d,g,d+v*.7,g-3,d+v,g-5-s()*8,.8,"#97905f")}}}else if(e==="grain"||e==="hay"){const f=e==="hay";for(let h=0;h<(f?175:70);h++){const d=s()*272-8,u=d+(s()-.5)*(f?120:33),p=f?30+s()*207+Math.abs(u-128)*.25:7+s()*62,g=f?p+24+s()*50:258,v=n();if(i(d,g,d+(u-d)*.4,p+(g-p)*.48,u,p,f?2.6:1.9,v),!f){l(d+(u-d)*.5,155,s()*38-19,-39,2.1,v);for(let m=0;m<6;m++)for(const b of[-1,1])l(u,p+17-m*3.4,b*3.7,-5,1.8,"#cfbd7a"),i(u+b*3,p+12-m*3,u+b*4,p+7-m*3,u+b*4.5,p+3-m*3,.8,v)}}}else{const f=e==="vineyard",h=e==="vegetable";for(let d=0;d<(h?12:22);d++){const u=s()*250,p=u+s()*30-15,g=16+s()*90+(h?Math.abs(p-127)*.22:0);i(u,258,u-15,180,p,g,3,f?"#776344":r[0]);for(let v=0;v<7;v++){const m=v/7,b=p+(u-p)*m,y=g+(242-g)*m,w=v%2?1:-1,C=h?18:f?11:10,M=w*(12+s()*24);if(l(b,y,M,-12-s()*20,C,n(),h?13:2),e==="soybean"&&l(b+M*.45,y-9,M*.72,3,C*.82,n()),e==="cotton"&&s()<.16)for(const S of[-3,0,3])c(b+M*.55+S,y-10-Math.abs(S),3.7,4.5,S*.24,"#e7e3ca")}}}o.drawImage(t.canvas,0,0,256,256),o.globalCompositeOperation="source-in",o.fillStyle="rgb(133,147,161)",o.fillRect(0,0,256,256)}const g1=Object.fromEntries(Object.keys(wi).map(e=>["crop_"+e,t=>Kp(e,t)]));for(const e of Object.keys(wi))g1["cropMass_"+e]=t=>{const{a:o,n:a,size:s,random:r}=t,n=wi[e];o.scale(s/256,s/256);for(let i=0;i<420;i++){const l=r()*280-12,c=13+r()*230,f=Math.abs(c-128)/128;if(r()<f**5*.9)continue;const h=(e==="corn"||e==="sorghum"?18:e==="hay"?23:9)*(1+r());o.beginPath(),o.ellipse(l,c,h,(e==="grain"||e==="hay"?1.2:3.8)*(1+r()),r()*Math.PI,0,Math.PI*2),o.fillStyle=n[i%3],o.fill()}a.drawImage(o.canvas,0,0,s,s),a.globalCompositeOperation="source-in",a.fillStyle="rgb(128,141,158)",a.fillRect(0,0,s,s)};g1.cropLeaf=e=>{const{a:t,n:o,size:a}=e;for(const[s,r,n]of[[t,"#557b39","#8a9b4c"],[o,"rgb(117,128,175)","rgb(140,129,170)"]]){s.scale(a/256,a/256);for(let i=0;i<2;i++){const l=i?1:-1;s.beginPath(),s.moveTo(125,255),s.quadraticCurveTo(127+l*108,140,149,4),s.quadraticCurveTo(132,124,125,255);const c=s.createLinearGradient(115,246,148,9);if(c.addColorStop(0,r),c.addColorStop(.43,i?n:r),c.addColorStop(.73,i?r:n),c.addColorStop(1,n),s.fillStyle=c,s.fill(),s===t)for(let f=0;f<6;f++)s.beginPath(),s.moveTo(125,255),s.quadraticCurveTo(127+l*(13+f*12),141,149,4),s.strokeStyle="rgba(101,126,70,.45)",s.lineWidth=1.1,s.stroke()}}};const Sr=Math.PI*2,aa=(e,t,o)=>e+(t-e)*o,Ls=([e,t,o],a=1)=>`rgb(${Math.round(Math.max(0,Math.min(255,e*a)))},${Math.round(Math.max(0,Math.min(255,t*a)))},${Math.round(Math.max(0,Math.min(255,o*a)))})`,Ua=(e,t,o=230)=>`rgb(${Math.round(128+e*110)},${Math.round(128+t*110)},${o})`,Xp={oval:[[0,0],[.12,.42],[.3,.84],[.48,1],[.66,.86],[.84,.45],[1,0]],narrow:[[0,0],[.1,.5],[.28,.95],[.5,1],[.75,.6],[1,0]],birch:[[0,0],[.06,.5],[.22,.95],[.38,1],[.5,.86],[.62,.7],[.8,.36],[1,0]],maple:[[0,0],[.05,.3],[0,.62],[.14,.6],[.16,.98],[.32,.72],[.4,.98],[.5,.66],[.56,.42],[.68,.6],[.76,.34],[.86,.28],[1,0]],oak:[[0,0],[.08,.2],[.18,.5],[.24,.3],[.36,.82],[.44,.46],[.56,1],[.64,.54],[.76,.82],[.86,.42],[.94,.3],[1,0]]};function Zp(e,t,o,a,s){const r=Xp[t];if(e.beginPath(),e.moveTo(0,0),t==="maple"||t==="oak")for(const[n,i]of r)e.lineTo(n*o,i*a*s);else{e.moveTo(0,0);for(let n=1;n<r.length-1;n++){const[i,l]=r[n],[c,f]=r[n+1];e.quadraticCurveTo(i*o,l*a*s,(i+c)/2*o,(l+f)/2*a*s)}e.lineTo(o,0)}e.lineTo(0,0),e.closePath()}function kr({a:e,n:t},o,a,s,r,n,i,l,c,f){const h=aa(.6,1.04,f)*(.9+.2*o()),d=(o()-.5)*16,u=[c[0]+d,c[1]+d*.35,c[2]-d*.4],p=.55+.45*o(),g=(o()-.5)*1.5,v=(o()-.5)*1.5,m=i*p;for(const b of[-1,1]){const y=b*Math.sin(r)>0?1.06:.9;for(const[w,C]of[[e,Ls(u,h*y)],[t,Ua(g*.6-Math.sin(r)*b*.35,v*.6+Math.cos(r)*b*.35)]])w.save(),w.translate(a,s),w.rotate(r),w.fillStyle=C,Zp(w,l,n,m,b),w.fill(),w.restore()}if(e.save(),e.translate(a,s),e.rotate(r),e.strokeStyle=Ls([u[0]*1.2+18,u[1]*1.12+14,u[2]*1.1+10],h),e.lineWidth=Math.max(.8,n*.028),e.beginPath(),e.moveTo(0,0),e.lineTo(n*.92,0),n>44)for(const b of[-1,1])for(const y of[.25,.45,.65])e.moveTo(y*n,0),e.lineTo((y+.2)*n,b*m*.6);e.globalAlpha=.32,e.stroke(),e.restore()}function is({a:e,n:t,w:o},a,s,r,n){for(const[i,l,c]of[[e,Ls(n),1],[t,Ua(0,0,30),1],...o?[[o,"#fff",1]]:[]]){i.strokeStyle=l,i.lineCap="round";for(let f=1;f<a.length;f++)i.lineWidth=aa(s,r,f/a.length)*c,i.beginPath(),i.moveTo(...a[f-1]),i.lineTo(...a[f]),i.stroke()}}function js({shape:e,length:t,width:o,colour:a,shoots:s=7,per:r=6,wood:n=[92,78,58],spread:i=1}){return l=>{const{size:c,random:f}=l,h=c/512,d=[],u=[];for(let m=0;m<=8;m++)u.push([c*.5+Math.sin(m*.9)*7*h,c*(.985-m*.07)]);const p=[[u,6*h,2.4*h]];for(let m=0;m<s;m++){const b=.12+.86*m/(s-1),y=u[Math.min(8,Math.round(b*8))],w=m%2?1:-1,C=-Math.PI/2+w*(1.25-.75*b)*i+(f()-.5)*.25,M=c*(.43-.1*b)*(.85+.25*f()),S=[];for(let A=0;A<=4;A++)S.push([y[0]+Math.cos(C+w*A*.04)*M*A/4,y[1]+Math.sin(C)*M*A/4+A*A*1.2*h]);p.push([S,3*h,1.2*h]);for(let A=0;A<r;A++){const B=(A+.7)/r,E=S[Math.min(4,Math.round(B*4))],L=C+(A%2?1:-1)*(.5+.6*f())*(1-B*.6);d.push([E[0]+(f()-.5)*14*h,E[1]+(f()-.5)*14*h,L])}}for(let m=0;m<4;m++)d.push([u[8][0],u[8][1]+m*10*h,-Math.PI/2+(m-1.5)*.5]);d.sort(()=>f()-.5);const g=Math.floor(d.length*.4),v=(m,b)=>kr(l,f,m[0],m[1],m[2],t*h*(.75+.4*f()),o*h*(.8+.35*f()),e,a,b);d.slice(0,g).forEach(m=>v([m[0],m[1],m[2]+(f()-.5)*.8],.15+.35*f()));for(const[m,b,y]of p)is(l,m,b,y,n);d.slice(g).forEach((m,b)=>v(m,.5+.5*b/(d.length-g)))}}function bs({shape:e,length:t,width:o,colour:a,count:s=170,fill:r=.8}){return n=>{const{size:i,random:l}=n,c=i/512,f=[];for(let h=0;h<7;h++){const d=h/7*Sr+l()*.5,u=i*(.2+.07*l());f.push([i*.5+Math.cos(d)*u,i*.5+Math.sin(d)*u*.92,i*(.17+.05*l())])}f.push([i*.5,i*.5,i*.2]);for(let h=0;h<s;h++){const d=h/s,[u,p,g]=f[Math.floor(l()*f.length)],v=l()*Sr,m=g*Math.sqrt(l())*(d<.4?r:1.04),b=u+Math.cos(v)*m,y=p+Math.sin(v)*m,w=Math.atan2(y-i*.52,b-i*.5);kr(n,l,b,y,w+(l()-.5)*1.9,t*c*(.7+.5*l()),o*c*(.75+.45*l()),e,a,d**1.2)}if(n.w)for(const[h,d,u]of f)L2(n.w,l,i*.5,i*.99,h+(l()-.5)*u,d-u*.5,7*c,3)}}function L2(e,t,o,a,s,r,n,i){const l=(o+s)/2+(t()-.5)*Math.abs(r-a)*.25,c=(a+r)/2;if(e.strokeStyle="#fff",e.lineCap="round",e.lineWidth=Math.max(1,n),e.beginPath(),e.moveTo(o,a),e.quadraticCurveTo(l,c,s,r),e.stroke(),!!i)for(let f=0;f<3;f++){const h=.45+.5*t(),d=o+(s-o)*h,u=a+(r-a)*h,p=Math.atan2(r-a,s-o)+(f-1)*.7+(t()-.5)*.4,g=Math.hypot(s-o,r-a)*(.35+.25*t());L2(e,t,d,u,d+Math.cos(p)*g,u+Math.sin(p)*g,n*.6,i-1)}}function jn({a:e,n:t},o,a,s,r,n,i,l,c,f,h){for(let d=0;d<i;d++){const u=d/i,p=a+Math.cos(r)*n*u,g=s+Math.sin(r)*n*u,v=d%2?1:-1,m=r+v*(.55+.45*o()),b=l*(.75+.4*o())*(1-.35*u),y=aa(.62,1.08,f)*(.82+.34*o());for(const[w,C]of[[e,Ls(c,y)],[t,Ua(Math.cos(m)*.5+(o()-.5)*.5,Math.sin(m)*.5+(o()-.5)*.5,150)]])w.strokeStyle=C,w.lineWidth=h,w.lineCap="round",w.beginPath(),w.moveTo(p,g),w.lineTo(p+Math.cos(m)*b,g+Math.sin(m)*b),w.stroke()}}function qn({colour:e,reach:t,width:o,pairs:a=13,angle:s=.95,wood:r=[84,66,50],density:n=1,droop:i=.1}){return l=>{const{size:c,random:f}=l,h=c/512,d=[];for(let u=0;u<=10;u++)d.push([c*.5+Math.sin(u*.7)*4*h,c*(.99-u*.094)]);for(const u of[0,1]){for(let p=0;p<a;p++)for(const g of[-1,1]){if(u===0&&f()<.35)continue;const v=(p+.4+.4*f())/a,m=d[Math.min(10,Math.floor(v*10))],b=aa(c*.97,c*.1,v),y=c*.47*Math.min(1,(1-v)*1.25+.1)*(.85+.25*f())*(v<.12?.75:1),w=-Math.PI/2+g*(s+(f()-.5)*.25-.25*v),C=[m[0]+Math.cos(w)*y*.5,b+Math.sin(w)*y*.5],M=w+g*i;u&&is(l,[[m[0],b],C],2.2*h,1.2*h,r),jn(l,f,m[0],b,w,y*.55,Math.round(y*.2/h*n),t*h,e,u?.5+.5*f():.1+.2*f(),o*h),jn(l,f,C[0],C[1],M,y*.5,Math.round(y*.2/h*n),t*h*.95,e,u?.6+.4*f():.15,o*h);for(const S of[-1,1])jn(l,f,C[0],C[1],M+S*.7,y*.3,Math.round(y*.1/h*n),t*h*.85,e,u?.5+.5*f():.2,o*h)}u||is(l,d,5*h,2*h,r)}jn(l,f,d[8][0],d[8][1],-Math.PI/2,c*.17,34,t*h,e,.9,o*h)}}function _l({colour:e,count:t,radius:o,width:a,reach:s}){return r=>{const{size:n,random:i}=r,l=n/512,c=[];for(let f=0;f<t;f++){const h=-Math.PI/2+(i()-.5)*Sr*.94,d=n*(.06+.34*Math.sqrt(i()));c.push([n*.5+Math.cos(h)*d,n*.54+Math.sin(h)*d*.98])}for(const[f,h]of c)is(r,[[n*.5,n*.97],[aa(n*.5,f,.5),aa(n*.8,h,.6)],[f,h]],4*l,1.8*l,[96,72,52]);c.forEach(([f,h],d)=>{const u=d/t;for(let p=0;p<s;p++){const g=p/s*Sr+i()*.4,v=o*l*(.6+.45*i()),m=(i()-.5)*.3,b=aa(.62,1.06,u)*(.85+.3*i());for(const[y,w]of[[r.a,Ls(e,b)],[r.n,Ua(Math.cos(g)*.75,Math.sin(g)*.75,150)]])y.strokeStyle=w,y.lineWidth=a*l,y.lineCap="round",y.beginPath(),y.moveTo(f,h),y.quadraticCurveTo(f+Math.cos(g)*v*.6,h+Math.sin(g)*v*.6,f+Math.cos(g+m)*v,h+Math.sin(g+m)*v),y.stroke()}})}}function $l({colour:e,fronds:t,leaflets:o,length:a,width:s,spread:r=1.5,wood:n=[96,88,58]}){return i=>{const{size:l,random:c}=i,f=l/512;for(let h=0;h<t;h++){const d=h/t,u=-Math.PI/2+(c()-.5)*2*r,p=l*(.3+.16*c()),g=l*.5+(c()-.5)*l*.3*Math.min(1,r),v=l*(.93-.36*c()),m=(c()-.5)*.6,b=y=>[g+Math.cos(u+m*y)*p*y,v+Math.sin(u+m*y)*p*y];is(i,[[l*.5,l*.97],[g,v]],3*f,1.6*f,n),is(i,[b(0),b(.35),b(.7),b(1)],2*f,1*f,n);for(let y=0;y<o;y++)for(const w of[-1,1]){const C=.12+.88*y/o,[M,S]=b(C);kr(i,c,M,S,u+m*C+w*1.1,a*f*(1-.35*C),s*f,"narrow",e,.3+.7*d)}}}}function Jp(e){const{size:t,random:o}=e,a=t/512,s=[86,108,58];for(const r of[0,1])for(let n=0;n<54;n++)for(const i of[-1,1]){const l=(n+o()*.6)/54,c=t*(.97-.93*l),f=t*.46*Math.sin(Math.PI*Math.min(1,.2+l*.78))**.7*(.9+.15*o()),h=-Math.PI/2+i*(1.15-.5*l+(o()-.5)*.14);kr(e,o,t*.5,c,h,f,6.6*a,"narrow",s,r?.6+.4*o():.2)}is(e,[[t*.5,t],[t*.5,t*.5],[t*.5,t*.05]],7*a,2*a,[142,146,86])}function _p(e){const{size:t,random:o}=e,a=t/512,s=t*.5,r=t*.62;is(e,[[s,t],[s,r]],9*a,7*a,[132,140,78]);for(let n=0;n<46;n++){const i=n/45,l=-Math.PI/2+(i-.5)*4.6,c=t*(.36+.09*Math.cos((i-.5)*3))*(.92+.12*o());kr(e,o,s,r,l,c,11*a,"narrow",[94,114,68],n%2?.95:.6)}}function $p(e){const{size:t,random:o}=e,a=t/512;for(let s=0;s<120;s++){const r=t*(.5+(o()-.5)*.34),n=-Math.PI/2+(r/t-.5)*2.6+(o()-.5)*.5,i=t*(.5+.4*o()),l=aa(.6,1.1,s/120);for(const[c,f]of[[e.a,Ls([134,134,76],l*(.85+.3*o()))],[e.n,Ua(Math.cos(n)*.6,-.3,200)]])c.strokeStyle=f,c.lineWidth=(2.4+1.6*o())*a,c.lineCap="round",c.beginPath(),c.moveTo(r,t*.995),c.quadraticCurveTo(r+Math.cos(n)*i*.45,t-i*.62,r+Math.cos(n)*i*.95,t*.99+Math.sin(n)*i),c.stroke()}}function e6(e){const{size:t,random:o}=e,a=t/512;for(let r=0;r<70;r++)kr(e,o,t*(.5+(o()-.5)*.5),t*(.95-.4*o()),-Math.PI/2+(o()-.5)*2,60*a,12*a,"oval",[84,112,50],r/70);const s=[[206,92,104],[222,188,84],[226,222,214],[162,110,178]];for(let r=0;r<44;r++){const n=t*(.5+(o()-.5)*.74),i=t*(.12+.55*o()),l=s[Math.floor(o()*4)],c=(15+9*o())*a;for(let f=0;f<6;f++){const h=f/6*Sr;for(const[d,u]of[[e.a,Ls(l,.85+.25*o())],[e.n,Ua(Math.cos(h)*.4,Math.sin(h)*.4,190)]])d.fillStyle=u,d.beginPath(),d.ellipse(n+Math.cos(h)*c*.6,i+Math.sin(h)*c*.6,c*.55,c*.34,h,0,Sr),d.fill()}}}function t6(e){const{a:t,n:o,size:a}=e,s=t.createLinearGradient(a*.2,0,a*.8,0);s.addColorStop(0,"rgb(96,120,96)"),s.addColorStop(.5,"rgb(142,164,134)"),s.addColorStop(1,"rgb(90,112,92)");const r=o.createLinearGradient(a*.2,0,a*.8,0);r.addColorStop(0,Ua(-.8,0,60)),r.addColorStop(.5,Ua(0,0,60)),r.addColorStop(1,Ua(.8,0,60));for(const[n,i]of[[t,s],[o,r]])n.fillStyle=i,n.beginPath(),n.moveTo(a*.3,a),n.quadraticCurveTo(a*.1,a*.5,a*.5,a*.01),n.quadraticCurveTo(a*.9,a*.5,a*.7,a),n.fill();t.strokeStyle="rgb(112,104,70)",t.lineWidth=a*.012,t.beginPath(),t.moveTo(a*.3,a),t.quadraticCurveTo(a*.1,a*.5,a*.5,a*.01),t.quadraticCurveTo(a*.9,a*.5,a*.7,a),t.stroke()}function No(e,t){const o=new Float32Array(t*t).map(()=>e()),a=(s,r)=>o[(r%t+t)%t*t+(s%t+t)%t];return(s,r)=>{const n=Math.floor(s),i=Math.floor(r),l=s-n,c=r-i,f=l*l*(3-2*l),h=c*c*(3-2*c);return aa(aa(a(n,i),a(n+1,i),f),aa(a(n,i+1),a(n+1,i+1),f),h)}}function Rr(e,t,o){const{a,n:s,size:r}=e,n=a.createImageData(r,r),i=s.createImageData(r,r),l=new Float32Array(r*r);for(let c=0;c<r;c++)for(let f=0;f<r;f++)l[c*r+f]=t(f/r,c/r);for(let c=0;c<r;c++)for(let f=0;f<r;f++){const h=c*r+f,d=h*4,u=l[h],p=(l[c*r+(f+1)%r]-l[c*r+(f+r-1)%r])*r/90,g=(l[(c+1)%r*r+f]-l[(c+r-1)%r*r+f])*r/90,v=o(u,f/r,c/r);n.data.set([v[0],v[1],v[2],255],d),i.data.set([128-Math.max(-1,Math.min(1,p))*100,128-Math.max(-1,Math.min(1,g))*100,0,255],d)}a.putImageData(n,0,0),s.putImageData(i,0,0)}function o6(e){const{a:t,n:o,size:a,random:s,bark:r,barkNormal:n}=e;if(r&&n){t.drawImage(r,0,0,a,a),o.drawImage(n,0,0,a,a),o.globalCompositeOperation="multiply",o.fillStyle="rgb(255,255,0)",o.fillRect(0,0,a,a),o.globalCompositeOperation="source-over";return}const i=No(s,16),l=No(s,64);Rr(e,(c,f)=>.6*Math.abs(i(c*16,f*4)-.5)*2+.4*l(c*64,f*32),c=>[78+c*70,68+c*62,56+c*52])}function a6(e){const t=No(e.random,16),o=No(e.random,64),a=No(e.random,32);Rr(e,(s,r)=>o(s*64,r*64)*.2+(t(s*4,r*64)>.8?0:.5),(s,r,n)=>{const i=a(r*8,n*32)*.6+t(r*4,n*64)*.4,l=i>.64?.3:i>.58?.7:1,c=t(r*4+3,n*4),f=(.78+.2*o(r*64,n*64))*l*(.74+.34*c);return[184*f,173*f,156*f-10*c]})}function s6(e){const t=No(e.random,16),o=No(e.random,64);Rr(e,(a,s)=>.5*t(a*16,s*8)+.3*o(a*64,s*64),(a,s,r)=>{const n=t(s*8,r*4);return[96+n*38-a*34,89+n*32-a*32,78+n*24-a*28]})}function r6(e){const t=No(e.random,32);Rr(e,(o,a)=>{const s=(a*14+t(o*8,a*8)*.35)%1;return Math.min(1,s*1.6)*.6+t(o*32,a*32)*.4},o=>[92+o*62,82+o*54,68+o*46])}function n6(e){const t=No(e.random,16),o=No(e.random,64);Rr(e,(a,s)=>{const r=Math.abs(t(a*16+t(a*8,s*4)*1.4,s*5.333)-.5)*2;return Math.min(1,r*2.4)*.75+o(a*64,s*64)*.25},a=>[72+a*66,60+a*50,50+a*42])}function i6(e){const t=No(e.random,16),o=No(e.random,64);Rr(e,(a,s)=>t(a*16,s*16)*.6+o(a*64,s*64)*.4,a=>{const s=150+a*80;return[s,s,s]})}const St={maple:[90,114,56],oak:[86,106,56],oval:[88,112,58],fine:[100,122,60],birch:[104,126,62],narrow:[100,120,82],spruce:[78,106,72],pine:[92,116,68],cedar:[80,108,56],pinnate:[116,134,74],shrub:[84,114,50]},l6={...g1,twigMaple:js({shape:"maple",length:40,width:23,colour:St.maple,shoots:13,per:13}),twigOak:js({shape:"oak",length:40,width:17,colour:St.oak,shoots:13,per:14}),twigOval:js({shape:"oval",length:36,width:14,colour:St.oval,shoots:13,per:14}),twigFine:js({shape:"oval",length:32,width:10,colour:St.fine,shoots:13,per:15}),twigBirch:js({shape:"birch",length:36,width:17,colour:St.birch,shoots:12,per:13,wood:[84,62,48]}),twigNarrow:js({shape:"narrow",length:98,width:9,colour:St.narrow,shoots:9,per:8,spread:.9}),twigSpruce:qn({colour:St.spruce,reach:19,width:2.5,pairs:15,angle:.92}),twigPine:_l({colour:St.pine,count:26,radius:66,width:2.1,reach:60}),twigCedar:qn({colour:St.cedar,reach:13,width:4,pairs:16,angle:.74,droop:-.15,wood:[88,74,52],density:1.15}),frond:Jp,fan:_p,twigPinnate:$l({colour:St.pinnate,fronds:24,leaflets:15,length:24,width:5}),clumpMaple:bs({shape:"maple",length:28,width:16,colour:St.maple,count:780}),clumpOak:bs({shape:"oak",length:29,width:13,colour:St.oak,count:860}),clumpOval:bs({shape:"oval",length:26,width:10,colour:St.oval,count:900}),clumpFine:bs({shape:"oval",length:28,width:8.5,colour:St.fine,count:620}),clumpBirch:bs({shape:"birch",length:23,width:11,colour:St.birch,count:900}),clumpNarrow:bs({shape:"narrow",length:60,width:6,colour:St.narrow,count:430}),clumpSpruce:qn({colour:St.spruce,reach:24,width:3.6,pairs:13,angle:.85,density:1.1}),clumpPine:_l({colour:St.pine,count:76,radius:44,width:2.4,reach:46}),clumpCedar:qn({colour:St.cedar,reach:18,width:5,pairs:14,angle:.7,droop:-.15,wood:[88,74,52],density:1.15}),clumpPinnate:$l({colour:St.pinnate,fronds:52,leaflets:13,length:24,width:5.5,spread:2.6}),shrub:bs({shape:"oval",length:30,width:11,colour:St.shrub,count:560,fill:.95}),grass:$p,flower:e6,blade:t6,barkRough:o6,barkBirch:a6,barkSmooth:s6,barkPalm:r6,barkPine:n6,solid:i6},c6=e=>Math.log2(e)+1;function ec(e,t){const o=t/2,a=new Uint8ClampedArray(o*o*4);for(let s=0;s<o;s++)for(let r=0;r<o;r++){let n=0,i=0,l=0,c=0,f=0,h=0,d=0;for(let p=0;p<4;p++){const g=((s*2+(p>>1))*t+r*2+(p&1))*4,v=e[g+3];n+=e[g]*v,i+=e[g+1]*v,l+=e[g+2]*v,c+=v,f+=e[g],h+=e[g+1],d+=e[g+2]}const u=(s*o+r)*4;c>0?(a[u]=n/c,a[u+1]=i/c,a[u+2]=l/c):(a[u]=f/4,a[u+1]=h/4,a[u+2]=d/4),a[u+3]=c/4}return a}function f6(e,t){const o=t/2,a=new Uint8ClampedArray(o*o);for(let s=0;s<o;s++)for(let r=0;r<o;r++){const n=s*2*t+r*2;a[s*o+r]=(e[n]+e[n+1]+e[n+t]+e[n+t+1])/4}return a}function F2(e,t){let o=0;for(let a=3;a<e.length;a+=4)e[a]*t>=127.5&&o++;return o/(e.length/4)}function d6(e,t){let o=.25,a=8;for(let n=0;n<12;n++){const i=(o+a)/2;F2(e,i)<t?o=i:a=i}const s=new Uint8ClampedArray(e),r=(o+a)/2;for(let n=3;n<s.length;n+=4)s[n]=e[n]*r;return s}function tc(e,t,o){const a=c6(e),s=[];for(let n=0;n<a;n++){const i=e>>n;s.push({data:new Uint8Array(i*i*4*t),width:i,height:i,depth:t})}const r=new n5(s,e,e,t,va,Fa);return r.colorSpace=o?Lo:An,r.minFilter=Ts,r.magFilter=$e,r.wrapS=r.wrapT=gr,r.generateMipmaps=!1,r.anisotropy=1,{texture:r,mips:s}}function oc(e,t){let o=0,a=0,s=0,r=0;for(let i=0;i<e.length;i+=4)e[i+3]>200&&(o+=e[i],a+=e[i+1],s+=e[i+2],r++);const n=r?[o/r,a/r,s/r]:t;for(let i=0;i<e.length;i+=4)e[i+3]<24&&(e[i]=n[0],e[i+1]=n[1],e[i+2]=n[2]);return n}async function ac(e){try{const t=await fetch(e);return t.ok?await createImageBitmap(await t.blob()):null}catch{return null}}async function h6({size:e=512,base:t="assets/vegetation/"}={}){const o=e/2,a=L1.length,s=tc(e,a,!0),r=tc(o,a,!1),n=()=>new OffscreenCanvas(e,e).getContext("2d",{willReadFrequently:!0}),i=new OffscreenCanvas(o,o).getContext("2d",{willReadFrequently:!0}),[l,c]=await Promise.all([ac(t+"bark-color.jpg"),ac(t+"bark-normal.jpg")]),f={},h=n();return L1.forEach((d,u)=>{const p=n(),g=n(),v=h;v.clearRect(0,0,e,e),l6[d]({a:p,n:g,w:v,size:e,random:Zt(u*7919+13),bark:l,barkNormal:c});const m=g5.has(d);let b=p.getImageData(0,0,e,e).data;f[d]=oc(b,[90,110,60]);const y=m?1:F2(b,1);for(let M=0;M<s.mips.length;M++){const S=e>>M,A=M&&!m?d6(b,y):b;s.mips[M].data.set(A,u*S*S*4),S>1&&(b=ec(b,S))}i.globalCompositeOperation="copy",i.drawImage(g.canvas,0,0,o,o);let w=i.getImageData(0,0,o,o).data;oc(w,[128,128,160]),i.drawImage(v.canvas,0,0,o,o);let C=i.getImageData(0,0,o,o).data.filter((M,S)=>S%4===3);for(let M=0;M<w.length;M+=4)w[M+3]=255;for(let M=0;M<r.mips.length;M++){const S=o>>M,A=w.slice();for(let B=0;B<S*S;B++)A[B*4+3]=m?255:C[B];r.mips[M].data.set(A,u*S*S*4),S>1&&(w=ec(w,S),C=f6(C,S))}}),s.texture.needsUpdate=r.texture.needsUpdate=!0,{albedo:s.texture,surface:r.texture,means:f}}const Dn=`
attribute vec4 iPlace;
attribute vec4 iScale;
attribute vec4 iTint;
`,N2=`
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uSize;
float vegStretch(float scaleY) {return clamp(uSize.x*scaleY/uSize.y,.5,1.3);}
vec2 vegFade(vec3 root,float scaleY) {
  float d=distance(uEye,root)/vegStretch(scaleY);
  return vec2(uRange.y>0.?smoothstep(uRange.x,uRange.y,d):1.,uRange.w>0.?1.-smoothstep(uRange.z,uRange.w,d):1.);
}
`,O2=`
attribute vec4 vegRoot;
attribute float vegRank;
uniform vec4 uDetail;
float vegKeep(float d) {return uDetail.x>0.?clamp(pow(uDetail.x/max(d,uDetail.x),uDetail.y),uDetail.w,1.):1.;}
float vegGrown(vec2 fade,float d,float scaleY,float limb,float leaf) {
  float keep=vegKeep(d),k=keep*1.28,s=smoothstep(0.,1.,(k-vegRank)/(k*.22+.002));
  if (leaf>0.) {
    s*=pow(keep,-uDetail.z);
    if (fade.x<1. || fade.y<1.) {
      float r=fract(sin(dot(vegRoot.xyz,vec3(12.9898,78.233,37.719)))*43758.5453);
      s*=smoothstep(0.,1.,(fade.x*1.6-r)/.6)*smoothstep(0.,1.,(fade.y*1.6-(1.-r))/.6);
    }
  }
  // Wood: the impostor's trunk stands where this one is; this one thins to nothing within it.
  else s*=fade.y;
  // Over a walk or a lane the low clumps are pruned, with the limbs that bore them.
  if (limb>0. && vegRoot.w>=2.) s*=smoothstep(-.35,.15,(vegRoot.w-2.)*scaleY-limb);
  return s;
}
`,Cr=`
uniform float uAutumn;
uniform float uLeaf;
uniform float uBloom;
vec2 vegSeason(float code) {
  float c=floor(code),r=fract(code);
  if (c<.5) return vec2(1.,0.);
  float late=c==4.?.22:c==6.?-.12:c==7.?.1:0.;
  float turned=smoothstep(0.,1.,clamp(uAutumn*1.4-r*.4-late,0.,1.));
  float leaf=clamp((uLeaf-r*.3+(c==4.?.08:0.))/.7,0.,1.);
  // Some oaks hold their dead leaves all winter; desert leaflets drop only half.
  if (c==4. && r>.72) leaf=max(leaf,.6*smoothstep(.6,1.,uAutumn));
  if (c==7.) leaf=max(leaf,.45);
  // Pears, cherries and crabapples flower on bare wood before they leaf.
  if (c==5. || c==6.) leaf=max(leaf,uBloom*.85);
  return vec2(leaf,turned);
}
`,H2=`
float vegShedHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegShedNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(vegShedHash(i),vegShedHash(i+vec2(1.,0.)),f.x),mix(vegShedHash(i+vec2(0.,1.)),vegShedHash(i+1.),f.x),f.y);}
vec2 vegShed(float leafCover,float twigs,float twigW,vec2 uv,float on,float card) {
  if (on>=.999) return vec2(leafCover,0.);
  float n=vegShedNoise(uv*4.+card*37.),kept=smoothstep(n-.08,n+.08,on*1.16-.08);
  // Twigs thinner than a pixel are a haze: their share of it, not a cut.
  return vec2(leafCover*kept,mix(clamp((twigs-.42)/max(twigW,.04)+.5,0.,1.),twigs*.8,smoothstep(.15,.5,twigW))*(1.-kept));
}
`,U2=`
vec3 vegTurn(vec3 leafy,float code,vec2 s,float patchy) {
  float c=floor(code),r=fract(code);
  // Not turned, in full leaf, no blossom: every step below gives back the leaf as it is.
  if (c<.5 || s.y<=0. && s.x>=.9 && uBloom<=0.) return leafy;
  vec3 hue=c<1.5?mix(vec3(.92,.36,.04),vec3(.74,.12,.03),r):c<2.5?vec3(.72,.07,.03):c<3.5?mix(vec3(.76,.56,.06),vec3(.62,.62,.12),r)
    :c<4.5?mix(vec3(.46,.2,.06),vec3(.33,.15,.05),r):c<5.5?mix(vec3(.58,.07,.07),vec3(.38,.05,.13),r):c<6.5?vec3(.8,.42,.05):vec3(.5,.5,.13);
  hue=mix(hue,vec3(.3,.17,.06),(1.-s.x)*.45);
  float light=dot(leafy,vec3(.2126,.7152,.0722))*3.3*(1.+patchy*.18);
  // Not all at once inside one crown: the outer, sunnier leaves first.
  vec3 turned=mix(leafy,hue*light,clamp(s.y*1.25-.12+patchy*.12,0.,1.));
  turned=mix(turned*mix(vec3(1.22,1.16,.72),vec3(1.),smoothstep(.2,.9,s.x)),turned,step(.05,uAutumn));
  if ((c==5. || c==6.) && uBloom>0.) turned=mix(turned,(c==6.?vec3(.78,.46,.56):vec3(.8,.8,.74))*(.8+.4*patchy),uBloom*smoothstep(-.2,.5,patchy+.3));
  return turned;
}
`,G2=`
float vegCover(float a,vec2 uv,float square) {
  vec2 x=dFdx(uv),y=dFdy(uv);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  float cut=.5+square*.7*smoothstep(.78,.36,turned);
  return clamp((a-cut)/max(fwidth(a),.02)+.5,0.,1.);
}
`,W2=`
uniform vec3 uSky[6];
vec3 vegSky(vec3 n) {
  vec3 q=n*n;
  return q.x*(n.x<0.?uSky[1]:uSky[0])+q.y*(n.y<0.?uSky[3]:uSky[2])+q.z*(n.z<0.?uSky[5]:uSky[4]);
}
`,Q2=`
vec3 vegThrough=vec3(0.);
float vegAo=1.;
float vegLeaf=0.;
vec3 vegIrradiance=vec3(0.);
uniform vec3 uMinAmbient;
uniform float uNight;
void RE_Direct_Veg(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
    const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight) {
  float nl=dot(geometryNormal,directLight.direction);
  float lit=mix(saturate(nl),pow2(saturate((nl+.3)/1.3))*.86+.14*saturate(nl),vegLeaf);
  reflectedLight.directDiffuse+=directLight.color*lit*(.1+.9*vegAo)*BRDF_Lambert(material.diffuseColor);
  float toward=saturate(dot(geometryViewDir,-directLight.direction)),thru=saturate(.55-.6*nl);
  reflectedLight.directDiffuse+=directLight.color*RECIPROCAL_PI*vegThrough*(.16+.84*vegAo)*thru*(.26+.7*pow3(toward));
}
void RE_IndirectDiffuse_Veg(const in vec3 irradiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
    const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight) {
  // By day the crown's own sky (bent normals) adds to the probe's; by night that is a second sky the ground beside it has not got, and grass and
  // shrubs would glow in the dark: then the crown's own alone.
  vec3 sky=max(mix((irradiance+vegIrradiance)*1.15,vegIrradiance*1.05,uNight),uMinAmbient)*(.3+.7*vegAo);
  // Sunlight scattered from leaf to leaf reaches shaded crowns too: a shadow map alone makes them black.
#if NUM_DIR_LIGHTS > 0
  sky+=directionalLights[0].color*mix(.3,1.,vegLeaf)*(.03+.17*vegAo)*(.7+.3*geometryNormal.y);
#endif
  reflectedLight.indirectDiffuse+=sky*BRDF_Lambert(material.diffuseColor+vegThrough*.3);
}
#undef RE_Direct
#undef RE_IndirectDiffuse
#define RE_Direct RE_Direct_Veg
#define RE_IndirectDiffuse RE_IndirectDiffuse_Veg
`,V2=`
vec3 vegColour(vec3 texel,vec3 tint,float leaf,float ao,float patchy) {
  vec3 leafy=texel*tint*mix(vec3(.9,.96,.86),vec3(1.07,1.03,.94),ao)*(1.+patchy*vec3(.12,.06,-.05));
  // Summer leaves in full sun read darker and greyer than their scans.
  leafy=mix(vec3(dot(leafy,vec3(.2126,.7152,.0722))),leafy,.86)*vec3(.7,.69,.72);
  return mix(texel*mix(vec3(1.),tint,.15)*vec3(.66,.63,.6),leafy,leaf);
}
`;function u6(){const e=[[.8,.85,.9],[.8,.85,.9],[1.3,1.45,1.7],[.35,.36,.3],[.8,.85,.9],[.8,.85,.9]];return{uEye:{value:new fe},uTime:{value:0},uWind:{value:new Re(.8,.45)},uSun:{value:new fe(.5,.7,.4).normalize()},uMinAmbient:{value:new fe(.16,.18,.2)},uAutumn:Ye.uAutumn,uLeaf:Ye.uLeaf,uBloom:Ye.uBloom,uNight:Ye.uNight,uHorizon:{value:new Re(520,640)},uFarLimit:{value:new Re(2500,3e3)},uSky:{value:e.map(t=>new fe(...t))}}}const j2={alphaToCoverage:!0},ya=(e,t)=>{for(const[o,a]of Object.entries(t)){if(!e.includes(o))throw new Error(`vegetation shader: ${o} not found`);e=e.replace(o,()=>a)}return e},q2=`
uniform float uTime;
uniform vec2 uWind;
vec3 vegSway(vec3 p,vec3 root,float seed,float flex,float height,float calm) {
  float h=p.y/height,t=uTime,phase=seed*6.283+dot(root.xz,vec2(.05,.041));
  float gust=.55+.45*sin(t*.37+dot(root.xz,vec2(.021,.017)));
  vec2 lean=uWind*(sin(t*1.05+phase)*.6+.4*sin(t*1.9+phase*1.7))*h*h*height*.011*gust;
  float f=flex*calm*.055*gust;
  vec3 q=p;
  q.xz+=lean*calm;
  q+=f*vec3(sin(t*3.3+phase+p.y*1.7+p.x*2.3),.6*sin(t*2.7+phase+p.z*2.9),sin(t*3.9+phase+p.x*2.1+p.z*1.3));
  return q;
}
`,v1=`mat2 vegTurn=mat2(cos(iPlace.w),-sin(iPlace.w),sin(iPlace.w),cos(iPlace.w));
`,Y2=`
float vegD=distance(uEye,iPlace.xyz)/vegStretch(iScale.y);
float vegCalm=uAnimate*(1.-smoothstep(uSize.y*3.5,uSize.y*6.,vegD));
vec2 vegF=vegFade(iPlace.xyz,iScale.y);
float vegLeafy=step(.5,vegData.w)*step(.9,vegRoot.w);
vSeason=vec4(vegSeason(iTint.w),iTint.w,fract(sin(dot(vegRoot.xyz,vec3(7.13,3.31,5.77)))*4375.5453));
float vegG=vegGrown(vegF,vegD,iScale.y,iScale.w,vegLeafy);
// Bare, a plant keeps a third of its cards, for their twigs.
if (vegLeafy>0. && vSeason.x<1.) vegG*=smoothstep(0.,1.,(.45+.7*vSeason.x-vSeason.w)/.15);
vec3 transformed=vegRoot.w>.5?mix(vegRoot.xyz,position,vegG):position;
if (vegCalm>0.) transformed=vegSway(transformed,iPlace.xyz,fract(iTint.w),vegData.z/255.,uSize.x,vegCalm);
transformed*=iScale.xyz;
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);
`,K2=`#include <project_vertex>
if (vegF.x<=0. || vegF.y<=0.) gl_Position=vec4(2.,2.,2.,1.);`;function Z0({textures:e,uniforms:t,size:o,range:a,detail:s=new at,wind:r=!0,gain:n=[1,1,1],prepass:i=!1,spread:l=0,field:c=!1}){const f=new oo({side:c?ln:ht,color:16777215,depthWrite:!i,...c?{alphaTest:.5}:j2});f.name="vegetation-foliage";const h={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uRange:{value:a},uSize:{value:o},uDetail:{value:s},uAnimate:{value:r?1:0},uSpread:{value:l},uGain:{value:new fe(...n)}};return f.userData.uniforms=h,f.onBeforeCompile=d=>{Object.assign(d.uniforms,t,h),d.vertexShader=ya(d.vertexShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
${Dn}${N2}${O2}${q2}${W2}${Cr}
attribute vec4 vegData;
uniform vec3 uSun;
uniform float uAnimate;
uniform float uSpread;
varying vec4 vSeason;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;`,"#include <beginnormal_vertex>":`${v1}
vec3 objectNormal=normal/max(iScale.xyz,vec3(.05));
objectNormal.xz=vegTurn*objectNormal.xz;
objectNormal=normalize(objectNormal);`,"#include <begin_vertex>":`${Y2}
vLeaf=vec4(iTint.rgb,vegData.w/255.);
vTone=vec3(vegData.y/255.,sin(dot(position,vec3(.9,1.3,1.1))/uSize.x*9.+iTint.w*40.),uDetail.x>0.?(1.-vegKeep(vegD))/(1.-uDetail.w):uDetail.w);
vIrradiance=vegSky(objectNormal);`,"#include <project_vertex>":K2,"#include <worldpos_vertex>":`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(uSpread>0.?.35+(vegData.w>0.?uSpread*max(iScale.x,iScale.z):max(0.,(uSize.x*iScale.y*.5+iPlace.y-transformed.y)*uSun.y)):.12);
#endif`}),d.fragmentShader=ya(d.fragmentShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uSurface;
uniform vec3 uGain;
varying vec4 vSeason;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;
${G2}${V2}${Cr}${H2}${U2}`,"#include <lights_lambert_pars_fragment>":`#include <lights_lambert_pars_fragment>
${Q2}`,"#include <map_fragment>":`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
vec4 vegTexel=texture(uAlbedo,vegUv);
vec4 vegSurface=texture(uSurface,vegUv);
float vegA=vegCover(vegTexel.a,vLeafUv.xy,step(.1,vLeafUv.z-floor(vLeafUv.z+.5)));
float vegTwigW=fwidth(vegSurface.a);
vec2 vegOn=vLeaf.a>.5?vegShed(vegA,vegSurface.a,vegTwigW,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
diffuseColor.a=max(vegOn.x,vegOn.y);
if (diffuseColor.a<=0.) discard;
float vegTwig=vegOn.y/(vegOn.x+vegOn.y+1e-4);
vegLeaf=vLeaf.a*(1.-vegTwig);
vegAo=vTone.x;
vegIrradiance=vIrradiance;
diffuseColor.rgb=vegColour(vegTexel.rgb,vLeaf.rgb,vLeaf.a,vegAo,vTone.y)*mix(vec3(1.),uGain,vLeaf.a*vTone.z);
if (vLeaf.a>.5) diffuseColor.rgb=mix(vegTurn(diffuseColor.rgb,vSeason.z,vSeason.xy,vTone.y),vec3(.13,.112,.095)*(.85+.3*vSeason.w),vegTwig);
vegThrough=diffuseColor.rgb*vec3(1.35,1.28,.5)*vegLeaf*vegSurface.b;
#ifdef SEASON_LIVE
// Snow anywhere in sight (season-shade.js): the same for every pixel, so most of the year all of it is passed by.
if (rectAreaLights[6].color.x>=.5) {
  // Snow lies on what faces up: deep on the boughs of evergreens, a line along bare twigs, little on leaves still on.
  vec3 vegAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  // The derivative before the branch on the pixel (see SHED).
  float vegPx=max(length(dFdx(vegAt.xz)),length(dFdy(vegAt.xz)))*.7+1e-4,vegLie=snowOpen(vegAt);
  if (vegLie>0.) {
    float vegUp=(vec4(normalize(vNormal),0.)*viewMatrix).y;
    float vegHold=floor(vSeason.z)<.5?1.:mix(.25,.55,vegTwig),vegSnow=snowCover(vegLie*vegHold,snowField(vegAt.xz+vegAt.y*.37,vegPx),vegUp,.18);
    diffuseColor.rgb=mix(diffuseColor.rgb,snowTone(vegAt.xz,.04),vegSnow);
    vegThrough*=1.-vegSnow;
  }
}
#endif`,"#include <normal_fragment_begin>":`
vec3 normal=normalize(vNormal);
normal=normalize(normal+vec3((vegSurface.xy*2.-1.)*vec2(1.,-1.)*mix(.6,.42,vegLeaf),0.));
vec3 nonPerturbedNormal=normal;`,"#include <normal_fragment_maps>":"","#include <envmap_fragment>":""})},f.customProgramCacheKey=()=>"vegetation-foliage-7"+(c?"-field":""),f}function p6({textures:e,uniforms:t,size:o,range:a,detail:s=new at,wind:r=!0}){const n=new rn({side:ht,colorWrite:!1,alphaToCoverage:!0,polygonOffset:!0,polygonOffsetFactor:.5,polygonOffsetUnits:2});n.name="vegetation-prepass";const i={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uRange:{value:a},uSize:{value:o},uDetail:{value:s},uAnimate:{value:r?1:0}};return n.onBeforeCompile=l=>{Object.assign(l.uniforms,t,i),l.vertexShader=ya(l.vertexShader,{"#include <common>":`#include <common>
${Dn}${N2}${O2}${q2}${Cr}
attribute vec4 vegData;
uniform float uAnimate;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;`,"#include <begin_vertex>":v1+Y2+"vLeafy=vegData.w/255.;","#include <project_vertex>":K2}),l.fragmentShader=ya(l.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uSurface;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;
${G2}${H2}`,"#include <map_fragment>":`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
float vegA=vegCover(texture(uAlbedo,vegUv).a,vLeafUv.xy,step(.1,vLeafUv.z-floor(vLeafUv.z+.5)));
float vegTwigs=texture(uSurface,vegUv).a,vegTwigW=fwidth(vegTwigs);
vec2 vegOn=vLeafy>.5 && vSeason.x<.999?vegShed(vegA,vegTwigs,vegTwigW,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
diffuseColor.a=max(vegOn.x,vegOn.y);
if (diffuseColor.a<=0.) discard;`})},n.customProgramCacheKey=()=>"vegetation-prepass-5",n}function g6({textures:e,uniforms:t}){const o=new Si({side:ht});return o.name="vegetation-depth",o.onBeforeCompile=a=>{Object.assign(a.uniforms,t,{uAlbedo:{value:e.albedo}}),a.vertexShader=ya(a.vertexShader,{"#include <common>":`#include <common>
${Dn}
attribute vec4 vegData;
uniform vec3 uEye;
varying vec3 vLeafUv;`,"#include <begin_vertex>":`${v1}
vec3 transformed=position*iScale.xyz*(1.-smoothstep(45.,70.,distance(uEye,iPlace.xyz)));
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,mod(vegData.x,128.));`}),a.fragmentShader=ya(a.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
varying vec3 vLeafUv;`,"#include <map_fragment>":"if (texture(uAlbedo,vec3(vLeafUv.xy,floor(vLeafUv.z+.5))).a<.5) discard;"})},o.customProgramCacheKey=()=>"vegetation-depth-2",o}const ci=8,Oo=[0,.35,.75,1.25],Ro=128,v6=e=>Math.hypot(e.height*.5,e.radius),m6=`
precision highp float;
in vec3 position;in vec3 normal;in vec2 uv;in vec4 vegData;in vec4 vegRoot;in float vegRank;
uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform vec4 uView;uniform vec2 uThin;
out vec3 vUvw;out vec3 vN;out vec2 vTone;out float vDepth;
void main() {
  vUvw=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);vN=normal;vTone=vec2(vegData.y,vegData.w)/255.;
  // The model as it stands where the impostor takes over (glsl.js vegGrown at that distance): the two then share one outline.
  float k=uThin.x*1.28,s=smoothstep(0.,1.,(k-vegRank)/(k*.22+.002));
  if (vegData.w>127.5 && vegRoot.w>=.9) s*=pow(uThin.x,-uThin.y);
  vec3 p=vegRoot.w>.5?mix(vegRoot.xyz,position,s):position;
  vDepth=dot(p-vec3(0.,uView.w,0.),uView.xyz);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,b6=`
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;uniform sampler2DArray uSurface;uniform float uMode;uniform float uSpan;
in vec3 vUvw;in vec3 vN;in vec2 vTone;in float vDepth;
vec2 octahedral(vec3 n) {
  n/=abs(n.x)+abs(n.y)+abs(n.z);
  vec2 q=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);
  return q*.5+.5;
}
out vec4 colour;
void main() {
  vec4 t=texture(uAlbedo,vec3(vUvw.xy,floor(vUvw.z+.5)));
  // Bare: of a leaf card only its twigs (glsl.js SHED), wood whole.
  if (uMode>1.5) {
    if (vTone.y>.5 && texture(uSurface,vec3(vUvw.xy,floor(vUvw.z+.5))).a<.42) discard;
    colour=vec4(1.);
    return;
  }
  // As the near tier draws it (glsl.js): sprays seen edge-on thin out.
  vec2 x=dFdx(vUvw.xy),y=dFdy(vUvw.xy);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  if (t.a<.5+step(.1,vUvw.z-floor(vUvw.z+.5))*.7*smoothstep(.78,.36,turned)) discard;
  colour=uMode<.5?vec4(sqrt(t.rgb),1.):vec4(octahedral(normalize(vN)),clamp(.5+.5*vDepth/uSpan,0.,1.),vTone.x);
}`,x6="in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",w6=`
precision highp float;
uniform sampler2D uSource;uniform sampler2D uCover;uniform vec4 uMean;
in vec2 vUv;out vec4 colour;
void main() {
  vec2 px=.5/vec2(textureSize(uSource,0));
  vec4 sum=vec4(0.);float w=0.;
  for (int k=0;k<4;k++) {
    vec2 q=vUv+px*vec2(float(k&1)*2.-1.,float(k>>1)*2.-1.);
    float a=texture(uCover,q).a;
    sum+=texture(uSource,q)*a;w+=a;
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
  if (uMean.a<-.5) colour=vec4(w*.25);
}`;function y6(e,t,o){const a=ci*Ro,s=Oo.length*Ro,r=t.length,n=()=>{const M=new P1(a,s,r,{depthBuffer:!1,generateMipmaps:!0,minFilter:Ts,magFilter:$e});return M.texture.anisotropy=1,M},i=n(),l=n(),c=new P1(a,s,r,{depthBuffer:!1,format:br,generateMipmaps:!0,minFilter:Ts,magFilter:$e}),f=()=>new At(a*2,s*2,{minFilter:$e,magFilter:$e}),h=f(),d=f(),u=new I0({glslVersion:ui,vertexShader:m6,fragmentShader:b6,side:ht,uniforms:{uAlbedo:{value:o.albedo},uSurface:{value:o.surface},uMode:{value:0},uView:{value:new at},uSpan:{value:1},uThin:{value:new Re(1,0)}}}),p=new I0({glslVersion:ui,vertexShader:x6,fragmentShader:w6,depthTest:!1,depthWrite:!1,uniforms:{uSource:{value:null},uCover:{value:null},uMean:{value:new at}}}),g=new ss,v=new Pt(t[0].geometry,u),m=new mr;v.frustumCulled=!1,g.add(v);const b=new ss,y=new Pt(new sa(2,2),p),w=new mr(-1,1,1,-1,0,1);y.frustumCulled=!1,b.add(y);const C={target:e.getRenderTarget(),clear:e.getClearColor(new Nt).clone(),alpha:e.getClearAlpha(),auto:e.autoClear,shadows:e.shadowMap.autoUpdate,tone:e.toneMapping};return e.shadowMap.autoUpdate=!1,e.toneMapping=s1,e.autoClear=!1,t.forEach((M,S)=>{v.geometry=M.geometry,u.uniforms.uThin.value.set(M.keep??1,M.grow??0);const A=(L,N)=>{u.uniforms.uMode.value=L,N.scissorTest=!1,N.viewport.set(0,0,a*2,s*2),e.setRenderTarget(N),e.setClearColor(0,0),e.clear(),Oo.forEach((z,R)=>{for(let I=0;I<ci;I++){const D=I/ci*Math.PI*2,T=M.radius,W=Math.cos(z)*M.height*.5+Math.sin(z)*T,O=M.height+M.radius*2;m.left=-T,m.right=T,m.top=W,m.bottom=-W,m.near=.1,m.far=O*3,m.updateProjectionMatrix(),m.position.set(Math.cos(D)*Math.cos(z)*O,M.height*.5+Math.sin(z)*O,Math.sin(D)*Math.cos(z)*O),m.lookAt(0,M.height*.5,0),u.uniforms.uView.value.set(Math.cos(D)*Math.cos(z),Math.sin(z),Math.sin(D)*Math.cos(z),M.height*.5),u.uniforms.uSpan.value=v6(M),N.viewport.set(I*Ro*2,R*Ro*2,Ro*2,Ro*2),N.scissor.set(I*Ro*2,R*Ro*2,Ro*2,Ro*2),N.scissorTest=!0,e.setRenderTarget(N),e.render(g,m)}})};A(0,h),A(1,d);const B=M.mean??[.4,.5,.28],E=(L,N,z,R)=>{p.uniforms.uSource.value=L.texture,p.uniforms.uCover.value=N.texture,p.uniforms.uMean.value.set(...R),e.setRenderTarget(z,S),e.render(b,w)};E(h,h,i,[...B,0]),E(d,h,l,[.5,.5,.5,.7]),A(2,d),E(d,d,c,[0,0,0,-1])}),e.setRenderTarget(C.target),e.setClearColor(C.clear,C.alpha),e.autoClear=C.auto,e.shadowMap.autoUpdate=C.shadows,e.toneMapping=C.tone,h.dispose(),d.dispose(),u.dispose(),p.dispose(),y.geometry.dispose(),{albedo:i.texture,normal:l.texture,bare:c.texture,targets:[i,l,c],index:Object.fromEntries(t.map((M,S)=>[M.name,S])),forms:t.map((M,S)=>new at(M.height,M.radius,M.reference,S)),gain:t.map(M=>new fe(...M.gain??[1,1,1])),dispose(){i.dispose(),l.dispose(),c.dispose()}}}const ma=ci.toFixed(1),fi=Oo.length.toFixed(1),m1=(Oo.length-1).toFixed(1),A6=`
float vegFar=length(vegTo),vegPlan=max(length(vegTo.xz),.001);
vec3 vegDir=vegTo/max(vegFar,.001);
vec3 vegRight=vec3(vegTo.z,0.,-vegTo.x)/vegPlan;
vec3 vegUp=cross(vegDir,vegRight);
float vegEl=clamp(atan(vegTo.y,vegPlan),0.,1.45);
float vegWide=vegForm.y*(iScale.x+iScale.z)*.5;
float vegHigh=cos(vegEl)*vegForm.x*.5*iScale.y+sin(vegEl)*vegWide;
// Azimuth of the viewer in the tree's own frame.
float vegStep=fract((atan(vegTo.z,vegTo.x)+iPlace.w)/6.2831853)*${ma};
float vegRow=0.;
${Oo.slice(1).map((e,t)=>`vegRow+=clamp((vegEl-${Oo[t].toFixed(4)})/${(e-Oo[t]).toFixed(4)},0.,1.);`).join(`
`)}
vFrames=vec4(floor(vegStep),fract(vegStep),floor(vegRow),fract(vegRow));
vQuad=uv;
vLayer=vegForm.w;
vec3 transformed=vegMid+vegRight*(uv.x*2.-1.)*vegWide+vegUp*(uv.y*2.-1.)*vegHigh;
`,M6=`
vec3 vegCell(float az,float row) {
  // Interpolated constants arrive a hair off: round before wrapping, or frame 0 reads past the last one.
  vec2 cell=vec2(mod(floor(az+.5),${ma}),min(floor(row+.5),${m1}));
  return vec3((cell+clamp(vQuad,.008,.992))/vec2(${ma},${fi}),floor(vLayer+.5));
}
`,S6=`
float vegBlot(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegBlots(vec2 q,float seed) {
  vec2 p=q*vec2(7.,8.)+seed*61.,i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(vegBlot(i),vegBlot(i+vec2(1.,0.)),f.x),mix(vegBlot(i+vec2(0.,1.)),vegBlot(i+1.),f.x),f.y);
}
float vegMelt(vec2 fade,float blot) {return smoothstep(-.12,.12,fade.x*1.24-.12-blot)*smoothstep(-.12,.12,fade.y*1.24-.12-blot);}
`,C6=`
vec3 vegFrameDir(float az,float el) {float a=mod(floor(az+.5),${ma})/${ma}*6.2831853;return vec3(cos(a)*cos(el),sin(el),sin(a)*cos(el));}
float vegRowAngle(float row) {
  float r=min(floor(row+.5),${m1});
  return ${Oo.map((e,t)=>`r<${t}.5?${e.toFixed(4)}:`).join("")}${Oo.at(-1).toFixed(4)};
}
// -> (u0,v0) where the ray crosses the frame's middle plane, (du,dv) per unit of stored depth, in frame units 0..1.
vec4 vegFrame(vec3 q,vec3 ray,float az,float row,vec4 form) {
  float el=vegRowAngle(row);
  vec3 d=vegFrameDir(az,el),x=normalize(vec3(d.z,0.,-d.x)),y=cross(d,x);
  float r=form.y,h=cos(el)*form.x*.5+sin(el)*r,span=length(vec2(form.x*.5,r)),along=dot(ray,d);
  along=along<0.?min(along,-.05):max(along,.05);
  vec3 p=q-ray*dot(q,d)/along;
  return vec4(.5+.5*dot(p,x)/r,.5+.5*dot(p,y)/h,.5*span*dot(ray,x)/along/r,.5*span*dot(ray,y)/along/h);
}
`;function sc({atlas:e,uniforms:t,range:o,far:a=!1}){const s=new oo({side:ht,color:16777215,...j2}),r=e.forms.length;s.name="vegetation-impostor";const n={uAtlas:{value:e.albedo},uAtlasNormal:{value:e.normal},uAtlasBare:{value:e.bare},uRange:{value:o},uForm:{value:e.forms},uGain:{value:e.gain},uIn:{value:e.fades}};return s.userData.uniforms=n,s.onBeforeCompile=i=>{Object.assign(i.uniforms,t,n),i.vertexShader=ya(i.vertexShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
${Dn}
attribute float iForm;
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uHorizon;
uniform vec2 uFarLimit;
uniform vec3 uSun;
uniform vec4 uForm[${r}];
uniform vec4 uIn[${r}];
varying vec2 vQuad;
varying vec4 vFrames;
varying vec4 vTintSeed;
varying vec3 vFade;
varying vec2 vTurn;
varying float vLayer;
varying vec3 vPrune;
varying vec4 vA;
varying vec4 vB;
varying vec4 vC;
varying vec4 vD;
varying float vCover;
varying vec3 vSeason;
${Cr}
${C6}
${z5}`,"#include <fog_vertex>":`#include <fog_vertex>
${L5}`,"#include <beginnormal_vertex>":"vec3 objectNormal=vec3(0.,1.,0.);","#include <begin_vertex>":`
vec4 vegForm=uForm[int(iForm+.5)];
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
vec3 vegTo=uEye-vegMid;
// The viewer as the tree's own frame sees it.
float vegC=cos(iPlace.w),vegS=sin(iPlace.w);
vec3 vegOwn=vec3(vegC*vegTo.x-vegS*vegTo.z,vegTo.y,vegS*vegTo.x+vegC*vegTo.z)/max(iScale.xyz,vec3(.01));
vec3 vegRay=normalize(vegOwn);
float vegFar=length(vegTo),vegPlan=max(length(vegTo.xz),.001);
vec3 vegDir=vegTo/max(vegFar,.001);
vec3 vegRight=vec3(vegTo.z,0.,-vegTo.x)/vegPlan;
vec3 vegUp=cross(vegDir,vegRight);
float vegEl=clamp(atan(vegRay.y,length(vegRay.xz)),0.,1.45);
float vegWide=vegForm.y*max(iScale.x,iScale.z)*1.04;
float vegHigh=cos(vegEl)*vegForm.x*.5*iScale.y+sin(vegEl)*vegWide;
float vegStep=fract(atan(vegRay.z,vegRay.x)/6.2831853)*${ma};
float vegRow=0.;
${Oo.slice(1).map((l,c)=>`vegRow+=clamp((vegEl-${Oo[c].toFixed(4)})/${(l-Oo[c]).toFixed(4)},0.,1.);`).join(`
`)}
vFrames=vec4(floor(vegStep),fract(vegStep),floor(vegRow),fract(vegRow));
vQuad=uv;
vLayer=vegForm.w;
vec3 vegCorner=vegRight*(uv.x*2.-1.)*vegWide+vegUp*(uv.y*2.-1.)*vegHigh;
vec3 transformed=vegMid+vegCorner;
vec3 vegQ=vec3(vegC*vegCorner.x-vegS*vegCorner.z,vegCorner.y,vegS*vegCorner.x+vegC*vegCorner.z)/max(iScale.xyz,vec3(.01));
vA=vegFrame(vegQ,vegRay,vFrames.x,vFrames.z,vegForm);
vB=vegFrame(vegQ,vegRay,vFrames.x+1.,vFrames.z,vegForm);
vC=vegFrame(vegQ,vegRay,vFrames.x,vFrames.z+1.,vegForm);
vD=vegFrame(vegQ,vegRay,vFrames.x+1.,vFrames.z+1.,vegForm);
float vegAway=distance(uEye.xz,iPlace.xz);
vec4 vegIn=uIn[int(iForm+.5)];
${a?"vFade=vec3(smoothstep(uHorizon.x,uHorizon.y,vegAway),1.-smoothstep(uFarLimit.x,uFarLimit.y,vegAway),iTint.w);":`float vegD=distance(uEye,iPlace.xyz)/clamp(vegForm.x*iScale.y/vegForm.z,.5,1.3);
vFade=vec3(smoothstep(vegIn.x,vegIn.y,vegD),1.-smoothstep(uHorizon.x,uHorizon.y,vegAway),iTint.w);`}
vTintSeed=iTint;
vTurn=vec2(vegC,vegS);
vCover=vegIn.z;
vSeason=vec3(vegSeason(iTint.w),iTint.w);
vPrune=vec3(transformed.y-iPlace.y,${a?"0.":"iScale.w*step(vegEl,.8)"},max(.35,vegForm.x*iScale.y*.03)/vegWide);`,"#include <project_vertex>":`#include <project_vertex>
if (vFade.x<=0. || vFade.y<=0.) gl_Position=vec4(2.,2.,2.,1.);`,"#include <worldpos_vertex>":`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(vegWide+.35);
#endif`}),i.fragmentShader=ya(i.fragmentShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasNormal;
uniform sampler2DArray uAtlasBare;
uniform vec3 uGain[${r}];
varying vec2 vQuad;
varying vec4 vFrames;
varying vec4 vTintSeed;
varying vec3 vFade;
varying vec2 vTurn;
varying float vLayer;
varying vec3 vPrune;
varying vec4 vA;
varying vec4 vB;
varying vec4 vC;
varying vec4 vD;
varying float vCover;
varying vec3 vSeason;
${W2}${S6}${V2}${Cr}${U2}
vec3 vegCellAt(vec2 uv,float az,float row) {
  vec2 cell=vec2(mod(floor(az+.5),${ma}),min(floor(row+.5),${m1}));
  return vec3((cell+clamp(uv,.004,.996))/vec2(${ma},${fi}),floor(vLayer+.5));
}
vec4 vegNormal;
float vegBare;
// One frame: its depth where the ray crosses its middle, then its colour where the ray meets that depth. Off the frame it is empty.
vec4 vegRead(vec4 f,float az,float row,vec2 dx,vec2 dy,float w) {
  if (w<=0.) return vec4(0.);
  vec4 n=textureGrad(uAtlasNormal,vegCellAt(f.xy,az,row),dx,dy);
  vec2 uv=f.xy+f.zw*(n.z*2.-1.);
  vec4 c=textureGrad(uAtlas,vegCellAt(uv,az,row),dx,dy);
  c.rgb/=max(c.a,.004);
  c.a*=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  vegNormal+=n*w*c.a;
  // The tree bare, where the season has taken leaves.
  #ifndef SEASON_LEAN
  if (vSeason.x<.999) vegBare+=w*textureGrad(uAtlasBare,vegCellAt(uv,az,row),dx,dy).r*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  #endif
  return c;
}`,"#include <lights_lambert_pars_fragment>":`#include <lights_lambert_pars_fragment>
${Q2}`,"#include <fog_pars_fragment>":F5,"#include <map_fragment>":`
vec2 vegDx=dFdx(vA.xy)/vec2(${ma},${fi}),vegDy=dFdy(vA.xy)/vec2(${ma},${fi});
// Over a walk the low leaves are pruned (glsl.js); the trunk stands. With the fade, known before any texel is read: what neither keeps costs nothing more.
float vegKeep=1.;
if (vPrune.y>0. && abs(vQuad.x*2.-1.)>vPrune.z) vegKeep=smoothstep(-.25,.3,vPrune.x-vPrune.y+(vegBlots(vQuad,vTintSeed.w)-.5)*.8);
if (vFade.x<1. || vFade.y<1.) vegKeep*=vegMelt(vFade.xy,vegBlots(vQuad,vTintSeed.w));
if (vegKeep<=.12) discard;
#ifdef VEG_EARLY
// (lod.setImpostorEarly) Where the nearest frame is empty even at its mip-4 cover (16 texels square), the pixel is left before the eight
// reads below: two thirds of impostor fragments are discarded, most of them in such gaps.
{
  bool vegR=vFrames.y>=.5,vegU=vFrames.w>=.5;
  vec4 vegF=vegR?(vegU?vD:vB):(vegU?vC:vA);
  if (textureLod(uAtlas,vegCellAt(vegF.xy,vFrames.x+(vegR?1.:0.),vFrames.z+(vegU?1.:0.)),4.).a<.02) discard;
}
#endif
vec4 vw=vec4((1.-vFrames.y)*(1.-vFrames.w),vFrames.y*(1.-vFrames.w),(1.-vFrames.y)*vFrames.w,vFrames.y*vFrames.w);
// The faintest of the four frames is let go: three at most, and the weights still change smoothly. A tree whose frame is under
// about 35 pixels lets the third go too (two frames, four reads), from about 50 pixels gradually: no switch, nothing to see.
float vegSmall=smoothstep(3.6,5.2,length(vec2(length(dFdx(vA.xy)),length(dFdy(vA.xy))))*${Ro.toFixed(1)}); // atlas texels a pixel, x1.4
float vegFourth=min(min(vw.x,vw.y),min(vw.z,vw.w)),vegThird=0.;
if (vegSmall>0.) {
  float hi=max(max(vw.x,vw.y),max(vw.z,vw.w)),second=max(min(max(vw.x,vw.y),max(vw.z,vw.w)),max(min(vw.x,vw.y),min(vw.z,vw.w)));
  vegThird=vw.x+vw.y+vw.z+vw.w-vegFourth-hi-second;
}
vw=max(vw-mix(vegFourth,vegThird,vegSmall),0.);
vw/=max(vw.x+vw.y+vw.z+vw.w,1e-4);
vegNormal=vec4(0.);
vegBare=0.;
vec4 ta=vegRead(vA,vFrames.x,vFrames.z,vegDx,vegDy,vw.x),tb=vegRead(vB,vFrames.x+1.,vFrames.z,vegDx,vegDy,vw.y);
vec4 tc=vegRead(vC,vFrames.x,vFrames.z+1.,vegDx,vegDy,vw.z),td=vegRead(vD,vFrames.x+1.,vFrames.z+1.,vegDx,vegDy,vw.w);
vw*=vec4(ta.a,tb.a,tc.a,td.a);
float vegLeafCover=vw.x+vw.y+vw.z+vw.w,vegKept=1.;
#ifndef SEASON_LEAN
if (vSeason.x<.999) {float n=vegBlots(vQuad*1.7,fract(vSeason.z)+.5);vegKept=smoothstep(n-.08,n+.08,vSeason.x*1.16-.08);}
#endif
float vegTwigs=vegBare*(1.-vegKept);
float vegAlpha=max(vegLeafCover*vegKept,vegTwigs)*vCover;
// The outline is coverage: cut where a texel is larger than a pixel, the share of each pixel it covers where it is smaller, as the
// leaves of the model it was baked from are drawn.
float vegTexels=length(vec2(length(dFdx(vA.xy)),length(dFdy(vA.xy))))*${Ro.toFixed(1)};
diffuseColor.a=mix(clamp((vegAlpha-.46)/max(fwidth(vegAlpha),.18)+.5,0.,1.),clamp((vegAlpha-.18)*1.5,0.,1.),smoothstep(.45,1.1,vegTexels));
diffuseColor.a*=vegKeep;
if (diffuseColor.a<=.12) discard;
vw/=max(vegAlpha/vCover,1e-4);
vec3 vegTexel=ta.rgb*ta.rgb*vw.x+tb.rgb*tb.rgb*vw.y+tc.rgb*tc.rgb*vw.z+td.rgb*td.rgb*vw.w;
vec4 vegN=vegNormal/max(vegAlpha/vCover,1e-4);
// Bark is lit and coloured as the model's wood is: its texels are not green.
float vegGreen=smoothstep(-.004,.02,vegTexel.g-vegTexel.r);
vegLeaf=vegGreen;
vegAo=vegN.a;
diffuseColor.rgb=vegColour(vegTexel,vTintSeed.rgb,vegGreen,vegAo,0.)*mix(vec3(1.),uGain[int(vLayer+.5)],vegGreen);
// In full leaf, not turning and nothing in flower (summer) every step below gives the colour back as it is: passed by, its noise not worked;
// the summer build (SEASON_LEAN, season-variants.js 'leaf') leaves it out.
#ifndef SEASON_LEAN
if (vSeason.z>=1. && (vSeason.y>0. || vSeason.x<.999 || uBloom>0.)) {
  // Leaves turn; bark does not.
  diffuseColor.rgb=mix(diffuseColor.rgb,vegTurn(diffuseColor.rgb,vSeason.z,vSeason.xy,vegBlots(vQuad*2.3,1.)-.5),vegGreen);
  float vegTwig=vegTwigs/(vegLeafCover*vegKept+vegTwigs+1e-4);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.112,.095)*(.85+.3*fract(vSeason.z)),vegTwig);
  vegLeaf*=1.-vegTwig;
}
#endif
vegThrough=diffuseColor.rgb*vec3(1.35,1.28,.5)*.75*vegLeaf;
vec2 vegOct=vegN.xy*2.-1.;
vec3 vegObject=vec3(vegOct.x,1.-abs(vegOct.x)-abs(vegOct.y),vegOct.y);
if (vegObject.y<0.) vegObject.xz=(1.-abs(vegObject.zx))*vec2(vegObject.x>=0.?1.:-1.,vegObject.z>=0.?1.:-1.);
vegObject.xz=vec2(vTurn.x*vegObject.x+vTurn.y*vegObject.z,-vTurn.y*vegObject.x+vTurn.x*vegObject.z);
vegObject=normalize(vegObject);
vegIrradiance=vegSky(vegObject);
#ifdef SEASON_LIVE
if (rectAreaLights[6].color.x>=.5) {
  vec3 vegAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  // The derivative before the branch: with one inside it every pixel pays for the snow.
  float vegPx=max(length(dFdx(vegAt.xz)),length(dFdy(vegAt.xz)))*.7+1e-4,vegLie=snowOpen(vegAt);
  if (vegLie>0.) {
    float vegSnow=snowCover(vegLie*(vSeason.z<1.?1.:mix(.25,.55,1.-vegLeaf)),snowField(vegAt.xz+vegAt.y*.37,vegPx),vegObject.y,.18);
    diffuseColor.rgb=mix(diffuseColor.rgb,snowTone(vegAt.xz,.04),vegSnow);
    vegThrough*=1.-vegSnow;
  }
}
#endif`,"#include <normal_fragment_begin>":`vec3 normal=normalize((viewMatrix*vec4(vegObject,0.)).xyz);
vec3 nonPerturbedNormal=normal;`,"#include <normal_fragment_maps>":"","#include <envmap_fragment>":""})},s.customProgramCacheKey=()=>`vegetation-impostor-10-${r}-${a}`,s.defines={...s.defines},Nc(s,"leaf")}function D6({atlas:e,uniforms:t}){const o=new Si({side:ht}),a=e.forms.length;return o.name="vegetation-impostor-shadow",o.onBeforeCompile=s=>{Object.assign(s.uniforms,t,{uAtlas:{value:e.albedo},uAtlasBare:{value:e.bare},uForm:{value:e.forms}}),s.vertexShader=ya(s.vertexShader,{"#include <common>":`#include <common>
${Dn}
attribute float iForm;
uniform vec3 uSun;
uniform vec4 uForm[${a}];
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying float vLeafOn;
${Cr}`,"#include <begin_vertex>":`
vLeafOn=vegSeason(iTint.w).x;
vec4 vegForm=uForm[int(iForm+.5)];
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
vec3 vegTo=uSun;
${A6}`}),s.fragmentShader=ya(s.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasBare;
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying float vLeafOn;
${M6}`,"#include <map_fragment>":`
float vegAz=floor(vFrames.x+vFrames.y+.5);
vec3 vegP=vegCell(vegAz,vFrames.z),vegQ=vegCell(vegAz,vFrames.z+1.);
float vegCast=mix(texture(uAtlas,vegP).a,texture(uAtlas,vegQ).a,vFrames.w);
// A bare tree throws the thin shadow of its wood.
if (vLeafOn<.999) vegCast=mix(mix(texture(uAtlasBare,vegP).r,texture(uAtlasBare,vegQ).r,vFrames.w),vegCast,vLeafOn);
if (vegCast<.4) discard;`})},o.customProgramCacheKey=()=>`vegetation-impostor-shadow-2-${a}`,o}const Bi={maple:{far:[1,1.435,1.386,1.681],impostor:[1.207,1.362,1.32,1.486],grow:.403},oak:{far:[1,1.033,.984,1.008],impostor:[1.184,1.028,.984,.912],grow:.536},elm:{far:[1,1.179,1.134,1.251],impostor:[.973,1.091,1.06,1.099],grow:.513},linden:{far:[1,.902,.893,.887],impostor:[1.31,.897,.88,.826],grow:.477},birch:{far:[1,1.255,1.22,1.357],impostor:[1.238,1.158,1.12,1.134],grow:.451},cottonwood:{far:[1,.907,.919,.899],impostor:[1.096,.934,.963,.891],grow:.455},ornamental:{far:[1,1.017,.998,1.032],impostor:[1.255,.951,.926,.907],grow:.504},liveoak:{far:[1,1.417,1.385,1.563],impostor:[1.6,1.312,1.293,1.312],grow:.455},eucalyptus:{far:[1,1.036,1.033,1.048],impostor:[1.26,1.016,1.009,.961],grow:.406},mesquite:{far:[1,1.155,1.161,1.248],impostor:[1.387,1.105,1.102,1.128],grow:.375},spruce:{far:[1,1.004,1.009,1.005],impostor:[1.144,.935,.954,.967],grow:.121},pine:{far:[1,1.8,1.8,1.8],impostor:[1.434,1.49,1.516,1.487],grow:.487},fir:{far:[1,1.08,1.094,1.084],impostor:[1.096,1.054,1.068,1.083],grow:0},cypress:{far:[1,1.128,1.16,1.154],impostor:[1.132,.98,1.008,1.014],grow:.177},fanpalm:{far:[1,1.012,1.049,1.026],impostor:[1.042,.922,1.015,.969]},featherpalm:{far:[1,1.067,1.079,1.077],impostor:[1.133,1.149,1.201,1.143]},saguaro:{far:[1,1.026,1.025,1.026],impostor:[1.119,.5,.5,.5]},boxwood:{far:[1,1.239,1.243,1.253],grow:.16},shrub:{far:[1,1.308,1.301,1.341],grow:.318},juniper:{far:[1,1.537,1.541,1.557],grow:.16},hedge:{far:[1,1.218,1.205,1.211],grow:.244},bunchgrass:{far:[1,1.203,1.185,1.175],grow:.089},flowers:{far:[1,1.189,1.175,1.246],grow:.257},fern:{far:[1,1.142,1.14,1.105],grow:.23},sapling:{far:[1,1.173,1.206,1.202],grow:.397},agave:{far:[1,1.337,1.343,1.317],grow:.159},creosote:{far:[1,1.183,1.215,1.235],grow:.352},barrel:{far:[1.187,.979,.976,.971]},rock:{far:[1.123,.81,.811,.765]},yucca:{far:[1,1.539,1.743,1.711],grow:.366},mulch:{far:[1.047,1.053,1.036,1.013]}},u0=(e,t)=>Bi[e]?.[t]?.[0]??1,rc=e=>Bi[e]?.grow??(/fanpalm|featherpalm|saguaro/.test(e)?0:/spruce|fir|cypress/.test(e)?.25:.42),E6=e=>Bi[e]?.impostor?.[0]??1,yi=(e,t)=>Bi[e]?.[t]?.slice(1)??[1,1,1],p0=[.94,.7,.46,.82],X2=(e,t)=>2+Math.max(0,e.p[1]-e.size*.6*t);function T6(e){const{H:t,R:o,base:a,profile:s,clumps:r,clumpSize:n=.3,flat:i=.8,seed:l,trunkRadius:c,lean:f=.02,fork:h=.62,tier:d=0}=e,u=Zt(l),p=t*a,g=t-p,v=[0,p+g*.46,0],m=[];for(let E=0;E<r;E++){let L=null,N=-1;for(let z=0;z<14;z++){let R=u();d&&(R=dn((Math.floor(R*d)+.5+(u()-.5)*.3)/d,0,1)),E<p0.length&&(R=p0[E]);const I=o*s(R),D=u()*Math.PI*2,T=Math.max(0,E%6===0?.3:.62+.38*u()**.6)*(E<p0.length?.12:1)*I,W=1+.13*Math.sin(D*3+l)+.09*Math.sin(D*5+R*7+l*1.7),O=o*n*(.78+.44*u())*(.72+.28*Math.min(1,I/o*1.15)),U=Math.max(0,Math.min(T*W,I*W-O*.62)),J=[Math.cos(D)*U,p+O*.5+R*(g-O*1.15),Math.sin(D)*U];let q=1/0;for(const te of m)q=Math.min(q,Math.hypot(te.p[0]-J[0],(te.p[1]-J[1])*1.15,te.p[2]-J[2])/(te.size+O));m.length||(q=1),q>N&&(N=q,L={p:J,size:O,t:R})}m.push(L)}for(const E of m){let L=null,N=1/0;for(const z of m)if(z!==E){const R=ko(Ya(z.p,E.p))-(z.size+E.size)*.72;R<N&&(N=R,L=z)}N>0&&(E.p=cn(E.p,L.p,N/ko(Ya(L.p,E.p))))}const b=t*(a+(1-a)*h),y=[],w=u()*6.28;for(let E=0;E<=6;E++){const L=E/6;y.push([Math.sin(w+L*2.4)*f*t*L,b*L,Math.cos(w+L*2.1)*f*t*L])}const C=y.map((E,L)=>({p:E,parent:L?L-1:-1,trunk:!0,load:0})).filter((E,L)=>L>=0),M=[];for(const E of m.slice().sort((L,N)=>ko(Ya(L.p,v))-ko(Ya(N.p,v)))){let L=-1,N=1/0;C.forEach((U,J)=>{if(U.p[1]<p*.62||U.tip)return;const q=Ya(E.p,U.p),te=ko(q),ge=q[1]/(te||1),ne=Math.max(0,.18-ge),Ee=te*(1+ne*2.2)+(U.trunk?0:.12*o)+(U.depth??0)*.35;Ee<N&&(N=Ee,L=J)});const z=C[L],R=Ya(E.p,z.p),I=z.parent>=0?Ue(Ya(z.p,C[z.parent].p)):[0,1,0],D=mt(mt(z.p,I,ko(R)*.14),Ue([R[0],Math.max(R[1],0)+ko(R)*.12,R[2]]),ko(R)*.36),T=Oc(z.p,D,E.p,5).map((U,J)=>J===0||J===5?U:mt(U,es(u,ko(R)*.025)));let W=L;const O=[L];for(let U=1;U<T.length;U++)C.push({p:T[U],parent:W,depth:(z.depth??0)+1,load:0,tip:U===5}),W=C.length-1,O.push(W);M.push({ids:O,clump:E})}const S=Math.max(.012,o*.0045);C.forEach(E=>{E.area=E.tip?S**2.3*6:S**2.3});for(let E=C.length-1;E>0;E--)C[C[E].parent].area+=C[E].area;const A=c/C[1].area**(1/2.3);return C.forEach(E=>{E.r=Math.max(S,E.area**(1/2.3)*(E.trunk?A:Math.min(1,A*1.05)))}),{spec:e,clumps:m,nodes:C,trunk:y,limbs:M,centre:v,crownBottom:p,crownHeight:g,crownShade:E=>{const L=[E[0]/o,(E[1]-v[1])/(g*.54),E[2]/o];return{out:Ue([E[0]/o,(E[1]-v[1])/(g*.5)*.8+.12,E[2]/o]),depth:ko(L)}},flat:i,top:b}}function k6(e,t,{self:o=.5}={}){const{flat:a,crownShade:s}=e;return r=>{const n=Ya(r,t.p);n[1]/=a;const i=ko(n)/t.size,{out:l,depth:c}=s(r),f=Ue(mt([l[0]*(1-o),l[1]*(1-o)+.06,l[2]*(1-o)],Ue(n),o*Math.min(1,i*1.2))),h=Kt(.15,1,c),d=.62+.38*Kt(.2,1.05,i),u=.84+.16*Kt(-.8,.35,n[1]/t.size);return{normal:f,ao:(.34+.66*h)*d*u}}}function R6(e,t,{trunkSides:o,limbSides:a,steps:s,minRadius:r=0,flare:n=1.55}){const{spec:i,nodes:l,trunk:c,limbs:f,crownShade:h}=t,d=Dt[i.bark],u=i.barkTile??1.1,p=i.H,g=A=>.5+.5*Kt(.1,1,h(A).depth),v=l[1].r,m=l[0].p,b=A=>[m[0],A,m[2]],y=[],w=[],C=[[-.4,n*1.25],[0,n],[v*.55,n*.8],[v*1.6,1.12],[v*3.4,1.02]];for(const[A,B]of C)y.push(b(A)),w.push(v*B);const M=c.map((A,B)=>B).slice(1);for(const A of M)l[A].p[1]>y.at(-1)[1]+.05&&(y.push(l[A].p),w.push(l[A].r));const S=C.length-1;e.at=0,e.tube(y,w,o,d,{tile:u,flex:A=>A*A*.12,ao:A=>A<.05?.55:A<.2?.78:.98,lobes:A=>A<S?[5,.13*(1-A/S),i.seed]:null}),i.roots!==0&&Z2(e,v*n,d,u,Zt(i.seed+7));for(const{ids:A,clump:B}of f){if(l[A[2]].r<r)continue;const E=A.filter((z,R)=>R===0||R===A.length-1||R%Math.max(1,Math.round((A.length-1)/s))===0),L=E.map(z=>l[z].p),N=E.map((z,R)=>R===0?Math.min(l[z].r,l[A[1]].r*1.15):l[z].r);e.at=i1(l[A[2]].r),e.tube(L,N,a,d,{tile:u,hold:X2(B,t.flat),flex:z=>.1+.28*z*Math.min(1,L[0][1]/p+.4),ao:z=>g(cn(L[0],L.at(-1),z))})}}function Z2(e,t,o,a,s,r=5){for(let n=0;n<r;n++){const i=(n+.25+.5*s())/r*Math.PI*2,l=t*(1.1+1.1*s()),c=i+(s()-.5)*.5,f=t*(.17+.07*s()),h=t*.9+l,d=c*.5+i*.5,u=(p,g,v)=>[Math.cos(p)*g,v,Math.sin(p)*g];e.at=i1(f*.5),e.tube([u(i,t*.42,t*.55),u(i,t*.9,f*.35),u(d,t*.9+l*.45,-f*.25),u(c,h,-f*1.1)],[f*1.7,f*1.15,f*.8,f*.45],5,o,{tile:a,ao:p=>.5+.14*p,lobes:p=>[2,.32,i]})}}function B6(e){const{spec:t,clumps:o,nodes:a,limbs:s,flat:r}=e,n=new Aa,i=Zt(t.seed+1),l=Dt[t.twig],c=Dt[t.clump];R6(n,e,{trunkSides:11,limbSides:4,steps:5});const f=o.reduce((h,d)=>h+d.size**2,0);for(const{ids:h,clump:d}of s){const u=X2(d,r),p=k6(e,d),g=Math.max(8,Math.round(t.leaves*d.size**2/f)),v=a[h.at(-1)],m=t.sideTwigs??3;n.at=i1(v.r*.5);for(let w=0;w<m;w++){const C=Ue(mt(Ue(es(i,1)),[0,.25,0])),M=cn(a[h.at(-2)].p,v.p,i()),S=[d.p[0]+C[0]*d.size*.75,d.p[1]+C[1]*d.size*.75*r,d.p[2]+C[2]*d.size*.75];n.tube(Oc(M,mt(cn(M,S,.5),[0,d.size*.08,0]),S,2),[v.r*.8,v.r*.55,v.r*.3],3,Dt[t.bark],{tile:1,hold:u,flex:A=>.35+.2*A,ao:()=>.62})}const b=Math.ceil(g/t.massEvery),y=i();for(let w=0;w<g;w++){const C=1-2*(w+.5)/g,M=w*2.39996+d.t*9,S=Math.sqrt(1-C*C),A=Ue(mt([Math.cos(M)*S,C,Math.sin(M)*S],es(i,.35))),B=t.twigSize*(.8+.4*i()),E=d.size*(.42+.42*i()),L=w%t.massEvery===0,N=Math.floor(w/t.massEvery);n.at=L?Is(N,y)*b/g:b/g+Is(w-N-1,y)*(g-b)/g;const z=[d.p[0]+A[0]*E,d.p[1]+A[1]*E*r,d.p[2]+A[2]*E],{out:R}=e.crownShade(z),I=Ue(mt(mt(A,R,.45),[0,t.droop??-.05,0],1)),D=Ue(mt([0,1,0],es(i,.75)));let T=fn(I,D);T=ko(T)<.2?v5(I,i()*6.28):Ue(T),n.card(mt(z,I,-B*.35),I,T,B,B*(t.twigWide??.95),L?c:l,p,{flex:.45+.35*i(),bend:t.bend??.08,segments:w%3===0?2:1,hold:u,pivot:.8})}}return n.arrays()}function I6(e){const{H:t,R:o,base:a,whorls:s,perWhorl:r,seed:n,taper:i=1,slope:l=-.25,tipLift:c=.35}=e,f=Zt(n),h=[];for(let u=0;u<s;u++){const p=(u+.35*f())/s,g=t*(a+(1-a)*p**.94)*.985,v=o*((1-p)**i*(.82+.18*Kt(0,.16,p))*.98+.07),m=Math.max(3,Math.round(r*(.6+.4*(1-p)))),b=u*2.39996+f()*.6;for(let y=0;y<m;y++){const w=b+y/m*Math.PI*2+(f()-.5)*.5,C=v*(.82+.3*f()),M=l+.75*p*p+(f()-.5)*.14;h.push({y:g+(f()-.5)*t*(1-a)/s*1.5,a:w,l:C,dip:M,t:p,lift:c})}}return{spec:e,boughs:h,shade:u=>{const p=dn((u[1]/t-a)/(1-a),0,1),g=Math.max(.05*o,o*(1-p)**i),v=Math.hypot(u[0],u[2])/g;return{normal:Ue([u[0]/(g+.2),.42+.25*p,u[2]/(g+.2)]),ao:(.3+.7*Kt(.1,1,v))*(.88+.12*p)}}}}function P6(e,{spec:t},o,a){const{H:s,trunkRadius:r}=t,n=[],i=[];e.at=0;for(const[c,f]of[[-.4,1.75],[0,1.45],[r*1.1,1.16],[r*3,1.02]])n.push([0,c,0]),i.push(r*f);const l=n.length-1;for(let c=1;c<=a;c++){const f=c/a;s*.97*f>n.at(-1)[1]+.05&&(n.push([0,s*.97*f,0]),i.push(Math.max(.012,r*(1-f)**.85)))}e.tube(n,i,10,Dt[t.bark],{tile:t.barkTile??1.1,ao:c=>c<.06?.6:c<t.base+.1?.85:.6,flex:c=>c*c*.12,lobes:c=>c<l?[5,.16*(1-c/l),t.seed]:null}),t.base>.1&&Z2(e,r*1.45,Dt[t.bark],t.barkTile??1.1,Zt(t.seed+7),4),e.at=0}function Yn(e,t,o,{layer:a,width:s,segments:r,roll:n=0,reach:i=1,start:l=.04,flex:c=.5,hang:f=0}){const{shade:h}=t,d=Ue([Math.cos(o.a),o.dip,Math.sin(o.a)]),u=Ue([-Math.sin(o.a),0,Math.cos(o.a)]),p=Ue(fn(u,d)),g=Ue(mt([u[0]*Math.cos(n),u[1]*Math.cos(n),u[2]*Math.cos(n)],p,Math.sin(n))),v=[Math.cos(o.a)*o.l*l,o.y-f*o.l,Math.sin(o.a)*o.l*l],m=v[1]+Math.min(0,d[1])*o.l*i-Math.abs(Math.sin(n))*s*.5;e.card(v,d,g,o.l*i,s,a,h,{segments:r,bend:-o.lift*.5+.12,flex:c,anchor:0,strip:!0,widen:!0,hold:2+Math.max(0,m)})}function z6(e){const{spec:t,boughs:o}=e,a=new Aa,s=Zt(t.seed+1),r=Dt[t.twig];return P6(a,e,7,8),o.forEach((n,i)=>{const l=n.l*t.boughWide,c=Is(i,.37);if(a.at=c*.5,Yn(a,e,n,{layer:r,width:l,segments:3,roll:.5,flex:.35}),Yn(a,e,n,{layer:r,width:l,segments:3,roll:-.5,flex:.35}),a.at=.5+c*.25,n.l>t.R*.2&&Yn(a,e,{...n,a:n.a+.22*(s()-.5),l:n.l*.8},{layer:r,width:l*.72,segments:2,roll:1.35,hang:.06,flex:.4}),a.at=.75+c*.25,n.l>t.R*.42)for(const f of[-1,1])Yn(a,e,{...n,a:n.a+f*.3,l:n.l*.72,dip:n.dip-.12},{layer:r,width:l*.62,segments:2,roll:f*.25,start:.12,flex:.4})}),a.at=0,L6(a,e,r,4),a.arrays()}function L6(e,{spec:t,shade:o},a,s){for(let r=0;r<s;r++){const n=r/s*Math.PI;e.card([0,t.H*.88,0],[0,1,0],[Math.cos(n),0,Math.sin(n)],t.H*.125,t.R*.3,a,o,{flex:.3})}}function F6(e,t,o,a){const{H:s,R:r,seed:n}=e,i=new Aa,l=Zt(n),c=Dt[a],f=d=>r*Math.sin(Math.PI*dn(.14+.82*d**.85,0,1))**.62,h=d=>{const u=dn(d[1]/s,0,1),p=Math.hypot(d[0],d[2])/(f(u)+.05);return{normal:Ue([d[0]/r,.3,d[2]/r]),ao:(.4+.6*Kt(.35,1.05,p))*(.82+.18*u)}};i.at=0,i.tube([[0,-.25,0],[0,s*.3,0],[0,s*.8,0]],[.11*r,.08*r,.02*r],6,Dt[e.bark],{tile:.8,ao:()=>.6});for(let d=0;d<t;d++){i.at=Is(d,.21);const u=(d+.5)/t,p=d*2.39996,g=s*(.03+.82*u),v=f(u)*(.5+.22*l()),m=[Math.cos(p),0,Math.sin(p)],b=Ue(mt([m[0]*.3,1,m[2]*.3],es(l,.14))),y=Ue(mt([-m[2],0,m[0]],es(l,.5))),w=s*o*(.8+.4*l())*(1-.35*u);i.card([m[0]*v,g-w*.3,m[2]*v],b,y,w,r*(1.1+.3*l())*(1-.2*u)*Math.min(1.5,o/.19),c,h,{flex:.25,segments:2,bend:-.1,strip:!0,widen:!0})}return i.arrays()}function J2(e,t,o,a){const{H:s,trunk:r,seed:n,crownY:i}=t,l=Zt(n+5),c=.018*s,f=l()*6.28,h=[],d=[];for(let u=0;u<=a;u++){const p=u/a,g=p*p;h.push([Math.cos(f)*c*g,p?i*p:-.3,Math.sin(f)*c*g]),d.push(r*(p<.08?1.4:1-.22*p)*(p>.93?1.2:1))}return e.tube(h,d,o,Dt.barkPalm,{tile:1.2,flex:u=>u*u*.2,ao:u=>u>.9?.6:1}),h.at(-1)}function N6(e,t){const{R:o,fronds:a,seed:s}=e,r=new Aa,n=Zt(s),i=J2(r,e,[4,6,9][t],[3,5,10][t]),l=[Math.round(a*.62),a,a][t],c=[2,4,7][t],f=[1.35,1,1][t]*(e.fill[t]??1);for(let h=0;h<l;h++){const d=(h+.5)/l,u=h*2.39996,p=1.3-1.75*d,g=o*(1.2-.1*d)*(.92+.16*n()),v=[Math.cos(u),0,Math.sin(u)],m=[-v[2],0,v[0]],b=[],y=mt(i,v,.03+.05*d);for(let M=0;M<=c;M++){const S=M/c,A=p-1.55*S*S*(.6+.4*d),B=g*S*Math.max(.25,Math.cos(A*.55)),E=g*(Math.sin(p)*S-(.38+.42*d)*S*S);b.push([i[0]+v[0]*B,i[1]+E,i[2]+v[2]*B])}const w=g*.135*f,C=M=>({normal:Ue([(M[0]-i[0])/o,.75,(M[2]-i[2])/o]),ao:(.5+.5*Kt(.05,.5,Math.hypot(M[0]-i[0],M[2]-i[2])/o))*(1-.16*d)});for(const M of[-1,1]){const S=b.map((A,B)=>{const E=B/c,L=mt(mt(A,m,M*w),[0,-w*(.25+.3*d),0]),N=C(A),z=C(L);return[r.vertex(A,N.normal,.5,1-E*.97,Dt.frond,N.ao,.3+.6*E,1,y,1),r.vertex(L,Ue(mt(z.normal,m,M*.3)),M<0?.02:.98,1-E*.97,Dt.frond,z.ao,.35+.6*E,1,y,1)]});for(let A=0;A<c;A++)r.quadIndex(S[A][0],S[A][1],S[A+1][1],S[A+1][0])}}return r.arrays()}function O6(e,t){const{R:o,fronds:a,seed:s}=e,r=new Aa,n=Zt(s),i=J2(r,e,[4,6,9][t],[3,5,10][t]),l=[Math.round(a*.6),a,a][t],c=[1.22,1.05,1][t]*(e.fill[t]??1);for(let f=0;f<l;f++){const h=(f+.5)/l,d=f*2.39996,u=1.35-2.55*h**.85,p=o*(1+.22*n())*(1-.1*h),g=Ue([Math.cos(d)*Math.cos(u),Math.sin(u),Math.sin(d)*Math.cos(u)]),v=Ue(mt(Ue(fn(g,[0,1,.01])),[0,(n()-.5)*.9,0])),m=h>.84,b=y=>({normal:Ue([(y[0]-i[0])/o,(y[1]-i[1])/o*.6+.5,(y[2]-i[2])/o]),ao:m?.46:(.42+.58*Kt(.2,.85,Math.hypot(y[0]-i[0],y[1]-i[1],y[2]-i[2])/o))*(1-.2*h)});r.card(mt(i,[0,o*.25*(1-h),0]),g,v,p,p*.8*c,Dt.fan,b,{segments:3,bend:.2+.3*h,flex:.3+.3*n(),strip:!0})}return r.arrays()}function H6(e,t){const{H:o,seed:a}=e,s=new Aa,r=Zt(a),n=[6,10,16][t],i=[3,5,8][t],l=e.fill[t]??1,c=(f,h)=>s.tube(f,f.map((d,u)=>h*l*(u===0?.8:u===f.length-1?.5:1)),n,Dt.solid,{tile:1.4,flute:.07,cap:!0,leaf:1,ao:d=>.75+.25*d});c(Array.from({length:i+1},(f,h)=>[0,h?o*h/i:-.2,0]),.26);for(let f=0;f<3;f++){const h=f*2.2+r(),d=o*(.3+.13*f),u=.62+.1*r(),p=[Math.cos(h),0,Math.sin(h)],g=o*(.22+.14*r()),v=[[p[0]*.1,d,p[2]*.1],[p[0]*u*.8,d+.12,p[2]*u*.8],[p[0]*u,d+.55,p[2]*u],[p[0]*u,d+.55+g*.6,p[2]*u],[p[0]*u,d+.55+g,p[2]*u]];c(v,.18)}return s.arrays()}function qs({rx:e,ry:t,rz:o,y:a,seed:s,layer:r,size:n,box:i=0,stems:l=0,lumpy:c=0},f){const h=new Aa,d=Zt(s),u=Dt[r],p=g=>{const v=[g[0]/e,(g[1]-a)/t,g[2]/o],m=Math.hypot(...v);return{normal:Ue(mt(Ue([v[0]/e,v[1]/t+.22,v[2]/o]),[0,.1,0])),ao:(.36+.64*Kt(.3,1,m))*(.74+.26*Kt(-.9,.4,v[1]))}};for(let g=0;g<l;g++){const v=g*2.4,m=[Math.cos(v)*e*.5,a,Math.sin(v)*o*.5];h.at=.5,h.tube([[Math.cos(v)*.05,-.1,Math.sin(v)*.05],cn([0,0,0],m,.6),m],[.028,.02,.01],3,Dt.barkRough,{tile:.6,ao:()=>.5,flex:b=>.2*b})}for(let g=0;g<f;g++){h.at=Is(g,.13);const v=1-2*(g+.5)/f,m=g*2.39996,b=Math.sqrt(1-v*v);let y=[Math.cos(m)*b,v,Math.sin(m)*b];i&&(y=y.map(L=>Math.sign(L)*Math.abs(L)**(1-i*.62))),y[1]<-.6&&(y[1]=-.6);const w=1+c*(.6*Math.sin(m*2.2+s)*Math.cos(v*3+s)+.4*Math.sin(m*3.7-v*4)),C=(.66+.2*d())*w,M=[y[0]*e*C,a+y[1]*t*C,y[2]*o*C],S=Ue(mt(mt(Ue([y[0]/e,y[1]/t+.15,y[2]/o]),es(d,.55)),[0,.05,0])),A=Ue(fn(S,Ue(es(d,1)))),B=Ue(fn(S,A)),E=n*(.8+.4*d());h.card(M,B,A,E,E,u,p,{anchor:.5,flex:.25+.2*d()})}return h.arrays()}function g0({r:e,h:t,seed:o,layer:a,cards:s,lean:r=.35,wide:n=1,segments:i=2}){const l=new Aa,c=Zt(o),f=h=>({normal:Ue([h[0]/e*.5,.9,h[2]/e*.5]),ao:.42+.58*Kt(0,.6,h[1]/t)});for(let h=0;h<s;h++){l.at=Is(h,.29);const d=h*2.39996,u=e*.35*Math.sqrt(h/s),p=Ue([Math.cos(d)*r,1,Math.sin(d)*r]);l.card([Math.cos(d)*u,-.04,Math.sin(d)*u],p,Ue([-Math.sin(d),(c()-.5)*.3,Math.cos(d)]),t*(.85+.3*c()),e*1.5*n,Dt[a],f,{segments:i,bend:.14,flex:.55})}return l.arrays()}function nc({r:e,h:t,seed:o,blades:a,width:s,up:r=.2,stem:n=0}){const i=new Aa,l=Zt(o);n&&i.tube([[0,-.1,0],[0,n,0]],[.12,.1],6,Dt.barkPalm,{tile:.5});for(let c=0;c<a;c++){i.at=Is(c,.41)*.8;const f=(c+.5)/a,h=c*2.39996,d=r+1.2*(1-f),u=Ue([Math.cos(h)*Math.cos(d),Math.sin(d),Math.sin(h)*Math.cos(d)]),p=g=>({normal:Ue([g[0]/e*.7,.8,g[2]/e*.7]),ao:.5+.5*Kt(.05,.7,Math.hypot(g[0],g[1]-n,g[2])/e)});i.card([0,n+.02,0],u,[-Math.sin(h),0,Math.cos(h)],Math.max(e,t)*(.85+.25*l()),s,Dt.blade,p,{segments:2,bend:-.1+.22*f,flex:.1,leaf:.4})}return i.arrays()}function Ys({r:e,h:t,seed:o,rough:a=.2,ribs:s=0,leaf:r=0},n,i){const l=new Aa,c=Zt(o),f=Array.from({length:5},()=>c()*6.28),h=[];for(let d=0;d<=n;d++){const u=[],p=d/n*Math.PI*.62;for(let g=0;g<=i;g++){const v=g/i*Math.PI*2,m=1+a*(.5*Math.sin(v*2+f[0]+p*2)+.3*Math.sin(v*3+f[1]-p*3)+.2*Math.sin(v*5+f[2]+p*5))+(s?.09*Math.cos(v*s):0),b=[Math.cos(v)*Math.sin(p),Math.cos(p),Math.sin(v)*Math.sin(p)];u.push(l.vertex([b[0]*e*m,b[1]*t*m,b[2]*e*m],Ue([b[0]/e,b[1]/t,b[2]/e]),g/i*2,d/n,r?Dt.solid:Dt.barkSmooth,.6+.4*dn(b[1]+.4,0,1),0,r,[0,t*.2,0],.75))}h.push(u)}for(let d=0;d<n;d++)for(let u=0;u<i;u++)l.quadIndex(h[d][u],h[d][u+1],h[d+1][u+1],h[d+1][u]);return l.arrays()}const ic=e=>Math.sin(Math.PI*(.08+.84*e**.9))**.55,U6=e=>Math.sin(Math.PI*(.12+.82*e**.72))**.6,G6=e=>(.34+.66*Kt(0,.62,e))*(1-.42*Kt(.78,1,e)),v0=e=>Math.sin(Math.PI*(.12+.72*e**.8))**.42,lc=e=>Math.sin(Math.PI*(.1+.82*e))**.5*(.82+.18*Kt(0,.4,e)),W6=e=>Math.sin(Math.PI*(.1+.86*e**.8))**.65,Q6=e=>(1-.72*e)*(.62+.38*Kt(0,.22,e)),_2={maple:{base:.2,profile:ic,clumps:34,clumpSize:.32,trunkRadius:.23,bark:"barkRough",twig:"twigMaple",clump:"clumpMaple",leaves:1180,twigSize:1.15,massEvery:4,seed:11},oak:{base:.2,profile:v0,clumps:36,clumpSize:.3,trunkRadius:.3,bark:"barkRough",twig:"twigOak",clump:"clumpOak",leaves:1140,twigSize:1.25,massEvery:4,seed:23,fork:.5,lean:.03},elm:{base:.24,profile:G6,clumps:34,clumpSize:.28,trunkRadius:.25,bark:"barkRough",twig:"twigFine",clump:"clumpFine",leaves:1150,twigSize:1.25,massEvery:3,droop:-.3,seed:31,fork:.38,flat:.72},linden:{base:.16,profile:U6,clumps:32,clumpSize:.36,trunkRadius:.19,bark:"barkSmooth",twig:"twigOval",clump:"clumpOval",leaves:1150,twigSize:1.02,massEvery:3,seed:43,fork:.78},birch:{base:.24,profile:W6,clumps:28,clumpSize:.36,trunkRadius:.12,bark:"barkBirch",twig:"twigBirch",clump:"clumpBirch",leaves:1050,twigSize:.88,massEvery:4,droop:-.35,seed:53,fork:.86,barkTile:.7},cottonwood:{base:.24,profile:lc,clumps:38,clumpSize:.3,trunkRadius:.38,bark:"barkRough",twig:"twigBirch",clump:"clumpBirch",leaves:1120,twigSize:1.35,massEvery:3,seed:61,fork:.6,barkTile:1.5},ornamental:{base:.18,profile:ic,clumps:24,clumpSize:.36,trunkRadius:.1,bark:"barkSmooth",twig:"twigOval",clump:"clumpOval",leaves:950,twigSize:.72,massEvery:3,seed:71,fork:.45,barkTile:.6},liveoak:{base:.2,profile:v0,clumps:42,clumpSize:.25,trunkRadius:.38,bark:"barkRough",twig:"twigOval",clump:"clumpOval",leaves:1140,twigSize:1.42,massEvery:3,seed:83,fork:.3,flat:.7,lean:.04},eucalyptus:{base:.3,profile:lc,clumps:30,clumpSize:.27,trunkRadius:.27,bark:"barkSmooth",twig:"twigNarrow",clump:"clumpNarrow",leaves:1250,twigSize:1.35,massEvery:3,droop:-.5,seed:97,fork:.6,flat:.85,lean:.035},mesquite:{base:.2,profile:v0,clumps:28,clumpSize:.3,trunkRadius:.13,bark:"barkRough",twig:"twigPinnate",clump:"clumpPinnate",leaves:1e3,twigSize:.95,massEvery:2,droop:-.15,seed:101,fork:.22,flat:.62,lean:.08,barkTile:.7},pine:{base:.3,profile:Q6,clumps:36,clumpSize:.31,trunkRadius:.23,bark:"barkPine",twig:"twigPine",clump:"clumpPine",leaves:1150,twigSize:1.08,massEvery:3,droop:.12,seed:113,fork:.96,flat:.56,lean:.012,tier:9}},$2={spruce:{base:.04,whorls:27,perWhorl:8,taper:.86,slope:-.36,tipLift:.36,boughWide:.78,trunkRadius:.17,bark:"barkRough",twig:"twigSpruce",clump:"clumpSpruce",seed:131,midStep:1},fir:{base:.14,whorls:36,perWhorl:8,taper:.74,slope:-.5,tipLift:.24,boughWide:1,trunkRadius:.42,bark:"barkPine",twig:"twigCedar",clump:"clumpCedar",seed:149,midSkirt:4,barkTile:1.6}};function V6(e){const[t,o]=xa[e];return{near:B6(T6({..._2[e],H:t,R:o}))}}function j6(e){const[t,o]=xa[e];return{near:z6(I6({...$2[e],H:t,R:o}))}}const Yo=e=>({near:e}),m0=(e,t)=>({near:e,far:t}),q6={...Object.fromEntries(Object.entries(m5()).map(([e,t])=>[e,t.build])),cypress(e,t){return{near:F6({H:e,R:t,seed:163,bark:"barkRough"},150,.19,"twigCedar")}},featherpalm(e,t){return{near:N6({H:e,R:t,crownY:e*.8,trunk:.2,fronds:30,seed:173,fill:[]},2)}},fanpalm(e,t){return{near:O6({H:e,R:t,crownY:e*.88,trunk:.19,fronds:54,seed:181,fill:[]},2)}},saguaro(e,t){return{near:H6({H:e,seed:191,fill:[]},2)}},boxwood:(e,t)=>Yo(qs({rx:t,ry:e*.5,rz:t,y:e*.5,seed:3,layer:"shrub",size:.62},90)),shrub:(e,t)=>Yo(qs({rx:t,ry:e*.5,rz:t,y:e*.54,seed:5,layer:"shrub",size:.8,stems:5,lumpy:.34},110)),juniper:(e,t)=>Yo(qs({rx:t,ry:e*.5,rz:t,y:e*.42,seed:7,layer:"twigCedar",size:.8},80)),hedge:(e,t)=>Yo(qs({rx:t,ry:e*.5,rz:.42,y:e*.5,seed:9,layer:"shrub",size:.6,box:1},96)),sapling:(e,t)=>Yo(qs({rx:t,ry:e*.44,rz:t,y:e*.55,seed:13,layer:"twigFine",size:1.1,stems:4,lumpy:.5},88)),creosote:(e,t)=>Yo(qs({rx:t,ry:e*.5,rz:t,y:e*.52,seed:15,layer:"clumpPinnate",size:.95,stems:6},58)),bunchgrass:(e,t)=>Yo(g0({r:t,h:e,seed:17,layer:"grass",cards:16})),flowers:(e,t)=>Yo(g0({r:t,h:e,seed:19,layer:"flower",cards:9,lean:.5,wide:.75})),fern:(e,t)=>Yo(g0({r:t,h:e,seed:21,layer:"twigPinnate",cards:13,lean:.8,wide:.85})),agave:(e,t)=>Yo(nc({r:t,h:e,seed:23,blades:30,width:.2})),yucca:(e,t)=>Yo(nc({r:t,h:t,seed:25,blades:44,width:.07,up:-.3,stem:e*.5})),barrel:(e,t)=>m0(Ys({r:t,h:e*.9,seed:27,rough:.03,ribs:10,leaf:1},7,30),Ys({r:t*u0("barrel","far"),h:e*.9,seed:27,rough:.03,leaf:1},4,9)),mulch:(e,t)=>m0(Ys({r:t,h:e,seed:31,rough:.2,leaf:1},4,14),Ys({r:t*u0("mulch","far"),h:e,seed:31,rough:.2,leaf:1},3,9)),rock:(e,t)=>m0(Ys({r:t,h:e*.8,seed:29,rough:.42},6,12),Ys({r:t*u0("rock","far"),h:e*.8,seed:29,rough:.42},3,7))},Y6={saguaro:[.3,.42,.2],barrel:[.34,.44,.2],rock:[.7,.66,.62],mulch:[.15,.088,.05],flowers:[.62,.62,.62],bunchgrass:[.72,.74,.66]};function K6(e){return _2[e]?V6(e):$2[e]?j6(e):q6[e](...xa[e])}const J0={high:{tree:{full:24,cuts:[36,54,78],out:[102,120],impostor:[88,102]},shrub:{full:20,cuts:[34,60],out:[190,260],near:[0,0,24,36],far:[24,36,190,260]}},balanced:{tree:{full:17,cuts:[26,40,56],out:[72,84],impostor:[60,72]},shrub:{full:14,cuts:[24,44],out:[150,210],near:[0,0,16,27],far:[16,27,150,210]}},low:{tree:{full:12,cuts:[18,28,40],out:[52,61],impostor:[43,52]},shrub:{full:10,cuts:[17,32],out:[100,145],near:[0,0,11,19],far:[11,19,100,145]}}},X6={tree:12,shrub:2},Z6=1.6,J6={tree:.05,shrub:.16},cc=(e,t,o)=>/^(spruce|fir|cypress)$/.test(e)?{full:o.full*1.15,thin:1,least:.3}:{full:o.full,thin:Z6,least:J6[t]},fc=(e,{full:t,thin:o,least:a})=>Math.min(1,Math.max(a,(t/Math.max(e,t))**o)),_6={high:{cuts:[34,50],out:[76,90],impostor:[64,76]},balanced:{cuts:[26,38],out:[54,64],impostor:[45,54]},low:{cuts:[18,28],out:[40,47],impostor:[33,40]}},dc=(e,t)=>/^(spruce|fir|cypress)$/.test(t)?{...e.tree,..._6[Object.keys(J0).find(o=>J0[o]===e)??"balanced"]}:e.tree;function hc(e){const t=new lt,o=e.position.length/3,a=new Int8Array(o*4);for(let s=0;s<o;s++)a.set(e.normal.subarray(s*3,s*3+3),s*4);return t.setAttribute("position",new Oe(e.position,3)),t.setAttribute("normal",new Oe(a,4,!0)),t.setAttribute("uv",new Oe(e.uv,2)),t.setAttribute("vegRoot",new Oe(e.root,4)),t.setAttribute("vegData",new Oe(e.data,4,!1)),t.setAttribute("vegRank",new Oe(e.rank??new Float32Array(o),1)),t.setIndex(new Oe(e.index,1)),t}function $6(e,t){const o=new lt;for(const a of Object.keys(e.attributes))o.setAttribute(a,e.getAttribute(a));return o.setIndex(new Oe(e.index.array.subarray(0,t*3),1)),o}function eg(e,t){let o=0,a=e.length;for(;o<a;){const s=o+a>>1;e[s]<t?o=s+1:a=s}return o}function tg(e){let t=0,o=0;for(let a=0;a<e.position.length;a+=3)t=Math.max(t,Math.hypot(e.position[a],e.position[a+2])),o=Math.max(o,e.position[a+1]);return{r:t,h:o}}async function n8({renderer:e,uniforms:t=u6(),base:o="assets/vegetation/",textureSize:a=512,quality:s="balanced",tiers:r=J0[s]}={}){const n=performance.now(),i=await h6({size:a,base:o}),l=performance.now(),c={},f=[],h={triangles:{}};for(const g of[...z0,...b5]){const v=z0.includes(g)?"tree":"shrub",m=K6(g),[b]=xa[g],y=v==="tree"?dc(r,g):r[v],w=Object.hasOwn(x5,g.replace(/End$/,"")),C=w?b:X6[v],M=new Re(b,C),S=[],A=v==="tree",B=v==="tree"?xa[g][1]:0,E=(L,N,z,R,I=new at,{wind:D=!0,field:T=!1,fade:W=N}={})=>S.push({name:L,range:N,geometry:z,triangles:R,material:Z0({textures:i,uniforms:t,size:M,range:W,detail:I,wind:D,prepass:A,field:T,gain:yi(g,"far"),spread:B}),prepass:A?p6({textures:i,uniforms:t,size:M,range:W,detail:I,wind:D}):null});if(m.far)for(const L of["near","far"]){const N=new at(...y[L]);w&&s==="balanced"&&(L==="near"?N.set(0,0,8,14):N.set(8,14,103,135)),E(L,N,hc(m[L]),m[L].triangles,new at(0,0,0,L==="far"?1:0),{wind:L==="near",field:w&&L==="far"})}else{const L=hc(m.near),{ranks:N}=m.near,z=cc(g,v,y),R=new at(z.full,z.thin,rc(g),z.least),I=[0,...y.cuts,y.out[1]];for(let D=1;D<I.length;D++){const T=fc(I[D-1],z)*1.28,W=Math.min(N.length,eg(N,T+1e-4)),O=D===I.length-1,U=new at(I[D-1],I[D-1],I[D],I[D]);E(D===1?"near":`d${I[D-1]}`,U,D===1?L:$6(L,W),W,R,{fade:new at(0,0,O?y.out[0]:0,O?y.out[1]:0)})}}if(h.triangles[g]=Object.fromEntries(S.map(L=>[L.name,L.triangles])),c[g]={name:g,group:v,height:b,radius:xa[g][1],reference:C,tiers:S,tint:Y6[g]??null,shadow:v==="shrub"&&!w?{geometry:S[Math.min(1,S.length-1)].geometry,depth:g6({textures:i,uniforms:t})}:null},v==="tree"){const{r:L,h:N}=tg(m.near),z=fc((y.impostor[0]+y.out[1])/2,cc(g,v,y));f.push({name:g,height:N,radius:m.far?L:L*1.04+.25,reference:C*N/b,geometry:S[0].geometry,gain:yi(g,"impostor"),keep:m.far?1:z,grow:m.far?0:rc(g)})}}const d=performance.now(),u=y6(e,f,i);u.fades=f.map(g=>new at(...dc(r,g.name).impostor,E6(g.name),0));const p={index:u.index,atlas:u,range:new Re(...r.tree.impostor),material:sc({atlas:u,uniforms:t,range:new at}),farMaterial:sc({atlas:u,uniforms:t,range:new at,far:!0}),shadow:D6({atlas:u,uniforms:t})};return h.ms={paint:l-n,geometry:d-l,bake:performance.now()-d},{forms:c,impostor:p,uniforms:t,textures:i,stats:h,renderer:e,dispose(){i.albedo.dispose(),i.surface.dispose(),u.dispose(),p.material.dispose(),p.farMaterial.dispose(),p.shadow.dispose();for(const g of Object.values(c)){g.shadow?.depth.dispose();for(const v of g.tiers)v.geometry.dispose(),v.material.dispose(),v.prepass?.dispose()}}}}const og=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];function ag(e,t,o){const a=new At(6,1,{type:as,minFilter:Gt,magFilter:Gt,depthBuffer:!1}),s=new ss,r=new mr(0,6,1,0,-1,1),n=new lt,i=[],l=[],c=[];og.forEach((p,g)=>{i.push(g,0,0,g+1,0,0,g+1,1,0,g,1,0);for(let v=0;v<4;v++)l.push(...p);c.push(g*4,g*4+1,g*4+2,g*4,g*4+2,g*4+3)}),n.setAttribute("position",new Je(i,3)),n.setAttribute("normal",new Je(l,3)),n.setIndex(c);const f=new oo({color:16777215});s.environment=t.environment,s.environmentIntensity=t.environmentIntensity??1,s.environmentRotation.copy(t.environmentRotation);const h=new Pt(n,f);h.frustumCulled=!1,s.add(h);const d=[e.getRenderTarget(),e.toneMapping,e.shadowMap.autoUpdate],u=new Float32Array(24);e.toneMapping=s1,e.shadowMap.autoUpdate=!1,e.setRenderTarget(a),e.render(s,r),e.readRenderTargetPixels(a,0,0,6,1,u),e.setRenderTarget(d[0]),e.toneMapping=d[1],e.shadowMap.autoUpdate=d[2];for(let p=0;p<6;p++)o.uSky.value[p].set(u[p*4],u[p*4+1],u[p*4+2]).multiplyScalar(Math.PI);return a.dispose(),n.dispose(),f.dispose(),o.uSky.value}const sg="veg:far",uc=.45,b0=96,pc=["position","normal","uv","vegData","vegRoot","vegRank"],rg=`
varying vec3 vBurnAt;
uniform vec2 uBurn;
float burnHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float burnNoise(vec3 p) {
  vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  float a=mix(mix(burnHash(i),burnHash(i+vec3(1.,0.,0.)),f.x),mix(burnHash(i+vec3(0.,1.,0.)),burnHash(i+vec3(1.,1.,0.)),f.x),f.y);
  float b=mix(mix(burnHash(i+vec3(0.,0.,1.)),burnHash(i+vec3(1.,0.,1.)),f.x),mix(burnHash(i+vec3(0.,1.,1.)),burnHash(i+1.),f.x),f.y);
  return mix(a,b,f.z);
}
`;function ng(e,t){const o=e.onBeforeCompile,a=e.customProgramCacheKey;return e.onBeforeCompile=(s,r)=>{o(s,r),s.uniforms.uBurn=t,s.vertexShader=s.vertexShader.replace("attribute vec4 vegData;",`attribute vec4 vegData;
varying vec3 vBurnAt;`).replace("vLeaf=vec4(iTint",`vBurnAt=vec3(position.x*iScale.x,position.y/uSize.x,position.z*iScale.z);
vLeaf=vec4(iTint`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
`+rg).replace("vegLeaf=vLeaf.a*(1.-vegTwig);",`vegLeaf=vLeaf.a*(1.-vegTwig);
float burnN=burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*1.15)*.6+burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*4.3)*.4;
float burnFront=uBurn.x*1.75-.12-vBurnAt.y*.55;
float burnGap=burnN*.85+.08-burnFront;
if (vegLeaf>.5 && burnGap<0. && burnN<.93) discard;
float burnEdge=vegLeaf*smoothstep(.16,.0,burnGap)*step(.001,uBurn.x);`).replace("vegThrough=diffuseColor.rgb",`diffuseColor.rgb=vegLeaf>.5?mix(mix(diffuseColor.rgb,vec3(.2,.12,.045)*(.7+.6*burnN),smoothstep(1.05,.5,burnGap)*step(.001,uBurn.x)),vec3(.03,.02,.012),smoothstep(.42,.06,burnGap)*step(.001,uBurn.x)):mix(diffuseColor.rgb,vec3(.016,.0145,.0135)*(.6+.9*burnN),.94*smoothstep(0.,.5,uBurn.x*1.5-vBurnAt.y*.3+(burnN-.5)*.35));
vegThrough=diffuseColor.rgb`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(1.2,.26,.03)*(burnEdge*burnEdge*.75+(1.-vegLeaf)*smoothstep(.64,.82,burnN)*smoothstep(.2,.7,uBurn.x)*.16)*uBurn.y;`)},e.customProgramCacheKey=()=>a()+"|burn",e}function ig(e){const t=/^t:(-?\d+),(-?\d+)$/.exec(e);return t?[t[1]/20,t[2]/20]:null}class lg{constructor(t){if(this.lod=t,this.gone=[],this.materials=new Map,this.stumps=null,t.prototypes?.forms&&t.group)for(const o of this.warmers())t.group.add(o)}find(t,o,a=uc,s="tree"){let r=null,n=a;for(const i of this.lod.cells)if(!(i.kind.form.group!==s||Math.hypot(i.x-t,i.z-o)>i.r+a))for(let l=0,c=0;l<i.count;l++,c+=Ne){if(!i.data[c+5])continue;const f=Math.hypot(i.data[c]-t,i.data[c+2]-o);f<n&&(n=f,r={cell:i,o:c,row:i.data.slice(c,c+Ne)})}return r}erase({cell:t,o,row:a}){for(let s=4;s<7;s++)t.data[o+s]=0;for(const s of this.lod.tiles.get(t.tile)?.meshes??[]){const r=s.geometry.getAttribute("iPlace")?.data;if(!r)continue;const n=r.array;for(let i=0;i<n.length;i+=Ne)if(Math.abs(n[i]-a[0])<.01&&Math.abs(n[i+2]-a[2])<.01){for(let l=4;l<7;l++)n[i+l]=0;r.addUpdateRange(i,Ne),r.needsUpdate=!0}}this.gone.push([a[0],a[2]])}isGone(t,o){return this.gone.some(([a,s])=>Math.abs(a-t)<.05&&Math.abs(s-o)<.05)}takeShrub(t,o,a=uc){const s=this.find(t,o,a,"shrub");if(!s)return null;const[r,n]=xa[s.cell.kind.form.name]??[1,.5];return this.erase(s),{name:s.cell.kind.form.name,row:s.row,height:r*s.row[5],radius:n*(s.row[4]+s.row[6])/2}}shrubs(t,o,a){const s=[];for(const r of this.lod.cells){if(r.kind.form.group!=="shrub"||Math.hypot(r.x-t,r.z-o)>r.r+a)continue;const[n,i]=xa[r.kind.form.name]??[1,.5];for(let l=0,c=0;l<r.count;l++,c+=Ne)r.data[c+5]&&Math.hypot(r.data[c]-t,r.data[c+2]-o)<a&&s.push({name:r.kind.form.name,x:r.data[c],y:r.data[c+1],z:r.data[c+2],height:n*r.data[c+5],radius:i*(r.data[c+4]+r.data[c+6])/2,tint:[r.data[c+8],r.data[c+9],r.data[c+10]]})}return s}object(t,o,{burn:a=null,far:s=!1}={}){const r=s&&t.tiers.find(d=>d.name==="far")||t.tiers[0],n=new Bs,i=o.slice();i[0]=i[1]=i[2]=0;for(const d of pc)n.setAttribute(d,r.geometry.getAttribute(d));n.setIndex(r.geometry.index);const l=new r1(i,Ne,1);if(n.setAttribute("iPlace",new Oa(l,4,0)),n.setAttribute("iScale",new Oa(l,4,4)),n.setAttribute("iTint",new Oa(l,4,8)),n.instanceCount=1,!this.materials.has(t.name)){const{textures:d,uniforms:u}=this.lod.prototypes;this.materials.set(t.name,Z0({textures:d,uniforms:u,size:new Re(t.height,t.reference),range:new at(0,0,0,0),wind:!1,gain:yi(t.name,"near")}))}let c=this.materials.get(t.name);if(a){const{textures:d,uniforms:u}=this.lod.prototypes;c=ng(Z0({textures:d,uniforms:u,size:new Re(t.height,t.reference),range:new at(0,0,0,0),wind:!1,gain:yi(t.name,"near")}),a)}const f=new Pt(n,c),h=new Na;return f.frustumCulled=!1,f.receiveShadow=!0,h.position.set(o[0],o[1],o[2]),h.add(f),h.userData.dispose=()=>{for(const d of pc)n.deleteAttribute(d);n.setIndex(null),n.dispose(),h.removeFromParent(),a&&c.dispose()},h}warmers(){this.stumpMesh();const t=Object.values(this.lod.prototypes.forms).find(s=>s.tiers?.[0]?.geometry&&xa[s.name]);if(!t)return[];const o=new Float32Array(Ne);o[4]=o[5]=o[6]=1e-4;const a=this.object(t,o,{burn:{value:new Re(0,0)}});return a.visible=!1,[a]}stumpMesh(){if(!this.stumps){const t=new Ht(1,1.5,1,11,1,!0).toNonIndexed(),o=new ns(1,11).rotateX(-Math.PI/2).translate(0,.5,0).toNonIndexed(),a=(l,c)=>{const f=new Float32Array(t.getAttribute(l).array.length+o.getAttribute(l).array.length);return f.set(t.getAttribute(l).array),f.set(o.getAttribute(l).array,t.getAttribute(l).array.length),new Oe(f,c)},s=new lt,r=t.getAttribute("position").count,n=r+o.getAttribute("position").count,i=new Float32Array(n*3);for(let l=0;l<n;l++)i.set(l<r?[.11,.09,.07]:[.46,.34,.2],l*3);s.setAttribute("position",a("position",3)),s.setAttribute("normal",a("normal",3)),s.setAttribute("color",new Oe(i,3)),t.dispose(),o.dispose(),this.stumps=new wn(s,new oo({vertexColors:!0,side:ht}),b0),Object.assign(this.stumps,{count:0,frustumCulled:!1,castShadow:!0,receiveShadow:!0,name:"veg:stumps"}),this.lod.group.add(this.stumps),this.next=0}return this.stumps}stump(t,o,a){this.stumpMesh();const s=new je().makeScale(o,a,o);s.setPosition(t[0],t[1]+a*.5-.06,t[2]),this.stumps.setMatrixAt(this.next%b0,s),this.next++,this.stumps.count=Math.min(b0,this.next),this.stumps.instanceMatrix.needsUpdate=!0}fell(t,o,{stump:a=!0,object:s=!0,reach:r=1,burn:n=null,far:i=!1}={}){const l=this.find(t,o,r);if(!l)return null;const{row:c,cell:{kind:{form:f}}}=l,[h,d]=xa[f.name],u=h*c[5],p=d*(c[4]+c[6])/2,g=Math.max(.07,Math.min(.75,u*.0155*(.6+.2*(c[4]+c[6])))),v=Math.min(.55,.22+g*.7);this.erase(l),a&&this.stump(c,g*1.05,v);const m=new je().compose(new fe(c[0],c[1],c[2]),new ks().setFromAxisAngle(new fe(0,1,0),c[3]),new fe(c[4],c[5],c[6]));return{species:f.name,form:f.name,height:u,radius:p,trunk:g,matrix:m,tint:[c[8],c[9],c[10]],object:s?this.object(f,c,{burn:n,far:i}):null,row:c}}dispose(){for(const t of this.materials.values())t.dispose();this.stumps?.geometry.dispose(),this.stumps?.material.dispose()}}const gc=32,vc=24,x0=70,ef=["position","normal","uv","vegData","vegRoot","vegRank"];function _0(e){for(const t of ef)e.deleteAttribute(t);e.setIndex(null),e.dispose()}class mc{constructor(t,o,a,{shadow:s=null,prepass:r=null,name:n=""}={}){this.base=o,this.count=0,this.mesh=new Pt(new Bs,a),Object.assign(this.mesh,{frustumCulled:!1,matrixAutoUpdate:!1,name:n,castShadow:!!s,receiveShadow:!s,renderOrder:2}),r&&(this.first=new Pt(this.mesh.geometry,r),Object.assign(this.first,{frustumCulled:!1,matrixAutoUpdate:!1,name:n+":depth",renderOrder:1}),t.add(this.first)),this.allocate(128),s&&(this.mesh.customDepthMaterial=s,this.mesh.onBeforeShadow=()=>{this.mesh.geometry.instanceCount=this.count},this.mesh.onBeforeRender=()=>{this.mesh.geometry.instanceCount=0}),t.add(this.mesh)}allocate(t){const o=this.data,a=new Bs;this.capacity=t,this.data=new Float32Array(t*Ne),o&&this.data.set(o);for(const s of ef)a.setAttribute(s,this.base.getAttribute(s));a.setIndex(this.base.index),this.buffer=new r1(this.data,Ne,1),this.buffer.setUsage(Ci),a.setAttribute("iPlace",new Oa(this.buffer,4,0)),a.setAttribute("iScale",new Oa(this.buffer,4,4)),a.setAttribute("iTint",new Oa(this.buffer,4,8)),a.instanceCount=0,_0(this.mesh.geometry),this.mesh.geometry=a,this.first&&(this.first.geometry=a)}push(t,o){this.count===this.capacity&&this.allocate(this.capacity*2);const a=this.data,s=this.count++*Ne;for(let r=0;r<Ne;r++)a[s+r]=t[o+r]}flush(t){const o=this.mesh.geometry;this.mesh.visible=this.count>0,this.first&&(this.first.visible=this.mesh.visible),o.instanceCount=t?this.count:0,this.count&&(this.buffer.clearUpdateRanges(),this.buffer.addUpdateRange(0,this.count*Ne),this.buffer.needsUpdate=!0)}}class i8{constructor({scene:t,prototypes:o,shadows:a=!0,early:s=!1,farShadow:r=!0}){this.prototypes=o,this.scene=t,this.shadows=a,this.farShadow=r,this.environment=null,this.group=new Na,this.group.name="vegetation",this.group.matrixAutoUpdate=!1,t.add(this.group),this.tiles=new Map,this.arriving=new Map,this.cells=[],this.frustum=new o1,this.matrix=new je,this.sphere=new Rs,this.buckets=Array.from({length:vc},()=>[]),this.setImpostorEarly(s),this.kinds={};for(const n of Object.values(o.forms)){const i=n.tiers.at(-1);this.kinds[n.name]={form:n,reach:i.range.w,pools:n.tiers.map(l=>new mc(this.group,l.geometry,l.material,{prepass:l.prepass,name:`veg:${n.name}:${l.name}`})),shadow:a&&n.shadow?new mc(this.group,n.shadow.geometry,i.material,{shadow:n.shadow.depth,name:`veg:${n.name}:shadow`}):null}}this.quad=new sa(1,1),this.stats={cells:0,instances:0,ms:0},this.felling=new lg(this)}addTile(t,o){this.removeTile(t);const a=new Map,s=[],r=[];for(const{kind:l,count:c,data:f}of o){if(l===sg){for(let p=0;p<c;p++)r.push([this.prototypes.impostor.index[z0[f[p*Ne+7]]],f.subarray(p*Ne,p*Ne+Ne)]);continue}const h=l.replace(/^veg:/,""),d=this.kinds[h];if(!d)continue;const u=d.form.tint;for(let p=0;p<c;p++){const g=p*Ne,v=`${h}:${Math.floor(f[g]/gc)},${Math.floor(f[g+2]/gc)}`;let m=a.get(v);m||a.set(v,m={kind:d,rows:[]});const b=f.slice(g,g+Ne);if(!(this.felling.gone.length&&this.felling.isGone(b[0],b[2]))){if(u)for(let y=0;y<3;y++)b[8+y]*=u[y];m.rows.push(b),d.form.group==="tree"&&s.push([this.prototypes.impostor.index[h],b])}}}const n=[];for(const{kind:l,rows:c}of a.values()){const f=new Float32Array(c.length*Ne),h=[1/0,1/0,1/0,-1/0,-1/0,-1/0];let d=0;c.forEach((v,m)=>{f.set(v,m*Ne);const b=l.form.height*v[5],y=b*.8+2;for(let w=0;w<3;w++)h[w]=Math.min(h[w],v[w]-(w===1?1:y)),h[w+3]=Math.max(h[w+3],v[w]+(w===1?b+1:y));d=Math.max(d,this.stretch(l.form,v[5]))});const u=(h[0]+h[3])/2,p=(h[1]+h[4])/2,g=(h[2]+h[5])/2;n.push({tile:t,kind:l,data:f,count:c.length,x:u,y:p,z:g,r:Math.hypot(h[3]-u,h[4]-p,h[5]-g),reach:l.reach*d})}this.cells.push(...n);const i=[];s.length&&i.push(this.impostors(t,s,this.prototypes.impostor.material)),r.length&&i.push(this.impostors(t,r,this.prototypes.impostor.farMaterial)),this.tiles.set(t,{meshes:i})}stretch(t,o){return Math.min(1.3,Math.max(.5,t.height*o/t.reference))}external(){return{lod:this,add:(t,o)=>{const a=this.arriving.get(t);a?a.push(o):this.arriving.set(t,[o])},remove:t=>{this.arriving.delete(t),this.removeTile(t)}}}impostors(t,o,a){const s=new Bs,r=new Float32Array(o.length*Ne),n=new Float32Array(o.length),i=new i5,l=new fe;o.forEach(([h,d],u)=>{r.set(d,u*Ne),n[u]=h,i.expandByPoint(l.set(d[0],d[1],d[2])),i.expandByPoint(l.set(d[0],d[1]+40,d[2]))}),s.setIndex(this.quad.index),s.setAttribute("position",this.quad.getAttribute("position")),s.setAttribute("normal",this.quad.getAttribute("normal")),s.setAttribute("uv",this.quad.getAttribute("uv"));const c=new r1(r,Ne,1);s.setAttribute("iPlace",new Oa(c,4,0)),s.setAttribute("iScale",new Oa(c,4,4)),s.setAttribute("iTint",new Oa(c,4,8)),s.setAttribute("iForm",new Yt(n,1)),s.instanceCount=o.length,s.boundingBox=i.expandByScalar(12),s.boundingSphere=i.getBoundingSphere(new Rs);const f=new Pt(s,a);return Object.assign(f,{matrixAutoUpdate:!1,receiveShadow:a!==this.prototypes.impostor.farMaterial||this.farShadow,castShadow:this.shadows&&a===this.prototypes.impostor.material,renderOrder:3,name:`veg:impostor:${t}`}),f.customDepthMaterial=this.prototypes.impostor.shadow,this.group.add(f),f}removeTile(t){const o=this.tiles.get(t);if(o){for(const a of o.meshes)this.group.remove(a),_0(a.geometry);this.tiles.delete(t),this.cells=this.cells.filter(a=>a.tile!==t)}}setImpostorEarly(t){this.early=!!t;for(const o of[this.prototypes.impostor.material,this.prototypes.impostor.farMaterial]){const a={...o.defines};this.early?a.VEG_EARLY="":delete a.VEG_EARLY,o.defines=a,o.needsUpdate=!0}}setFarShadow(t){this.farShadow=!!t;const o=this.prototypes.impostor.farMaterial;for(const a of this.tiles.values())for(const s of a.meshes)s.material===o&&(s.receiveShadow=this.farShadow)}setHorizon(t,o){this.prototypes.uniforms.uHorizon.value.set(t,o)}setFarLimit(t,o){this.prototypes.uniforms.uFarLimit.value.set(t,o)}setSun(t){this.prototypes.uniforms.uSun.value.copy(t).normalize()}measureSky(){const{scene:t,prototypes:{renderer:o,uniforms:a}}=this;this.environment=t.environment,this.intensity=t.environmentIntensity,t.environment&&ag(o,t,a)}update(t,o=0){for(const[d,u]of this.arriving)this.addTile(d,u);this.arriving.clear(),(this.scene.environment!==this.environment||this.scene.environmentIntensity!==this.intensity)&&this.measureSky();const a=performance.now(),{uniforms:s}=this.prototypes,r=s.uEye.value;t.updateMatrixWorld(),r.setFromMatrixPosition(t.matrixWorld),s.uTime.value=o%3600,this.matrix.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.matrix,t.coordinateSystem,t.reversedDepth);const{sphere:n,frustum:i,buckets:l}=this,c=Object.values(this.kinds);for(const d of c){for(const u of d.pools)u.count=0;d.shadow&&(d.shadow.count=0)}for(const d of l)d.length=0;let f=0,h=0;for(const d of this.cells){const u=d.x-r.x,p=d.y-r.y,g=d.z-r.z,v=Math.sqrt(u*u+p*p+g*g)-d.r;d.kind.shadow&&v<x0&&this.castFrom(d,r),!(v>d.reach)&&(n.center.set(d.x,d.y,d.z),n.radius=d.r,i.intersectsSphere(n)&&l[Math.min(vc-1,Math.max(0,v/14|0))].push(d))}for(const d of l)for(const u of d){const{data:p,count:g,kind:{form:v,pools:m}}=u,b=v.tiers;h++;for(let y=0,w=0;y<g;y++,w+=Ne){const C=p[w]-r.x,M=p[w+1]-r.y,S=p[w+2]-r.z,A=v.height*p[w+5]/v.reference,B=Math.sqrt(C*C+M*M+S*S)/(A<.5?.5:A>1.3?1.3:A);for(let E=0;E<b.length;E++){const L=b[E].range;B>=L.x&&(B<L.w||L.x<L.y&&B===L.w)&&(m[E].push(p,w),f++)}}}for(const d of c){for(const u of d.pools)u.flush(!0);d.shadow?.flush(!1)}this.stats.cells=h,this.stats.instances=f,this.stats.ms=performance.now()-a}castFrom(t,o){const{data:a,count:s,kind:r}=t;for(let n=0,i=0;n<s;n++,i+=Ne){const l=a[i]-o.x,c=a[i+1]-o.y,f=a[i+2]-o.z;l*l+c*c+f*f<x0*x0&&r.shadow.push(a,i)}}hide(t){const o=ig(t),a=o&&this.felling.find(o[0],o[1],.2);return a&&this.felling.erase(a),!!a}fell(t,o,a){return this.felling.fell(t,o,a)}takeShrub(t,o,a){return this.felling.takeShrub(t,o,a)}shrubs(t,o,a){return this.felling.shrubs(t,o,a)}resetFelled(){this.felling.gone.length=0,this.felling.stumps&&(this.felling.stumps.count=this.felling.next=0)}dispose(){this.felling.dispose();for(const t of[...this.tiles.keys()])this.removeTile(t);for(const t of Object.values(this.kinds))for(const o of[...t.pools,t.shadow])o&&_0(o.mesh.geometry);this.quad.dispose(),this.group.removeFromParent()}}const cg={lawn:1,rough:2,woodland:3,"woodland floor":3,gravel:4,sand:4,crop:5,dry:6,soil:0,none:0},tt=128,jt=2,fg=16,dg=.6,w0=255,bc={high:[{patch:3,radius:17,blades:5200,segments:1,width:.62},{patch:6,radius:52,blades:3e3,segments:1,width:1.5}],balanced:[{patch:3,radius:13,blades:3600,segments:1,width:.74},{patch:6,radius:40,blades:1800,segments:1,width:1.9}],low:[{patch:3,radius:9,blades:2200,segments:1,width:.95},{patch:6,radius:28,blades:1100,segments:1,width:2.4}]},ua=(e,t)=>(e%t+t)%t,hg=`
attribute vec4 iPatch;
attribute vec4 blade;
uniform sampler2D uHeight;
uniform sampler2D uCover;
uniform sampler2D uTint;
uniform vec3 uEye;
uniform float uTime;
uniform vec2 uReach;
uniform float uWidth;
varying vec3 vGrass;
varying float vTip;
float grassHeight(vec2 p) {
  vec2 q=p-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${tt}.)),b=ivec2(mod(i+1.,${tt}.));
  return mix(mix(texelFetch(uHeight,a,0).r,texelFetch(uHeight,ivec2(b.x,a.y),0).r,f.x),
    mix(texelFetch(uHeight,ivec2(a.x,b.y),0).r,texelFetch(uHeight,b,0).r,f.x),f.y);
}
vec3 grassTint(vec2 p) {
  vec2 q=p*.5-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${tt/2}.)),b=ivec2(mod(i+1.,${tt/2}.));
  return mix(mix(texelFetch(uTint,a,0).rgb,texelFetch(uTint,ivec2(b.x,a.y),0).rgb,f.x),
    mix(texelFetch(uTint,ivec2(a.x,b.y),0).rgb,texelFetch(uTint,b,0).rgb,f.x),f.y);
}
${R5}
float grassHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float grassNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(grassHash(i),grassHash(i+vec2(1.,0.)),f.x),mix(grassHash(i+vec2(0.,1.)),grassHash(i+1.),f.x),f.y);}
int grassClass(vec2 p) {return int(texelFetch(uCover,ivec2(mod(floor(p*${jt}.),${tt*jt}.)),0).r*255.+.5);}
`,ug=`
vec2 grassAt=blade.xy-.5;
grassAt=vec2(iPatch.z*grassAt.x-iPatch.w*grassAt.y,iPatch.w*grassAt.x+iPatch.z*grassAt.y);
vec2 grassXZ=iPatch.xy+grassAt*uReach.x;
float grassGround=grassHeight(grassXZ);
// A blade that will have no width (past its own reach, or on what grows nothing) is dropped before any of its work: the same picture.
float grassFar=distance(uEye,vec3(grassXZ.x,grassGround,grassXZ.y)),grassLimit=uReach.y*(1.-.6*blade.z);
if (grassFar>=grassLimit) {gl_Position=vec4(2.,2.,2.,1.);return;}
int grassKind=grassClass(grassXZ);
if (grassKind==0) {gl_Position=vec4(2.,2.,2.,1.);return;}
// A cover cell is half a metre wide. Its centre may be lawn even when
// the blade is on a curb. Check adjacent cell centres at close range.
if (grassFar<16.+6.*blade.w) {
  vec2 stepToEdge=sign(fract(grassXZ*${jt}.)-.5)*.5;
  if (grassClass(grassXZ+vec2(stepToEdge.x,0.))==0 || grassClass(grassXZ+vec2(0.,stepToEdge.y))==0) {
    gl_Position=vec4(2.,2.,2.,1.);return;
  }
}
// Where kinds of cover meet, each blade asks a little way off, by noise at the scale of tufts: the border frays blade by blade.
// What grows nothing (paving, beds, anything standing on the ground) is asked exactly, so no blade crosses onto it.
if (grassKind>0) {
  int grassNear=grassClass(grassXZ+(vec2(grassNoise(grassXZ*1.3),grassNoise(grassXZ*1.3+17.))-.5)*1.1+(vec2(grassHash(grassXZ*5.1),grassHash(grassXZ*5.7+3.))-.5)*.35);
  if (grassNear>0) grassKind=grassNear;
}
float grassSeed=blade.w,grassRand=grassHash(grassXZ*7.3),grassPatchy=grassNoise(grassXZ*.8)*.65+grassNoise(grassXZ*2.1+7.)*.35,grassClump=.5+.25*sin(grassXZ.x*1.9+sin(grassXZ.y*1.1)*2.)+.25*sin(grassXZ.y*2.3+sin(grassXZ.x*.9+1.)*2.4);
float grassTall=0.,grassThick=1.;
if (grassKind==1) grassTall=mix(.038,.078,grassRand)*mix(.78,1.2,grassClump);
else if (grassKind==2) {grassTall=mix(.16,.52,grassRand*grassRand)*mix(.6,1.2,grassPatchy);grassThick=1.5;}
else if (grassKind==3) {grassTall=mix(.1,.3,grassRand)*smoothstep(.36,.56,grassPatchy+(grassRand-.5)*.2);grassThick=1.5;}
else if (grassKind==4) {grassTall=grassRand>.35?mix(.12,.32,grassRand)*smoothstep(.66,.8,grassPatchy+(grassRand-.5)*.12):0.;grassThick=1.3;}
else if (grassKind==6) {grassTall=grassRand>.18?mix(.03,.075,grassRand)*mix(.7,1.2,grassClump):0.;grassThick=.72;}
else if (grassKind==5) {grassTall=mix(.12,.3,grassRand);grassThick=1.5;}
else if (grassKind==7) {grassTall=mix(.1,.26,grassRand)*mix(.75,1.15,grassPatchy);grassThick=1.25;}
else if (grassKind==8) grassTall=mix(.06,.12,grassRand);
// Snow buries the blades where it lies on the ground beside them (render/season-shade.js, the same field), the short ones first.
// Past .9 every blade is under it, whatever the field says: no noise to work out.
if (uSnow>.9) grassTall=0.;
else if (uSnow>0.) grassTall*=1.-snowCover(uSnow,snowField(grassXZ,.05),1.,.35)*smoothstep(.0,.25,uSnow*1.6-grassTall);
// Blades leave one by one with distance; each shrinks over a metre or more, never all at once.
float grassKeep=1.-smoothstep(grassLimit*.72,grassLimit,grassFar);
grassTall*=grassKeep;
if (grassTall<.004) {gl_Position=vec4(2.,2.,2.,1.);return;}
float grassAngle=grassSeed*6.2832,t=position.z;
vec2 grassFace=vec2(cos(grassAngle),sin(grassAngle)),grassLean=vec2(-grassFace.y,grassFace.x);
float grassGust=sin(uTime*1.7+grassXZ.x*.35+grassXZ.y*.22)*.5+sin(uTime*4.1+grassSeed*20.+grassXZ.x)*.22;
vec2 grassBend=grassLean*(.28+.5*grassRand)*t*t+vec2(.8,.45)*grassGust*t*t*.22*smoothstep(.06,.4,grassTall);
vec3 transformed=vec3(grassXZ.x,grassGround-.012,grassXZ.y);
transformed.xz+=grassFace*position.x*uWidth*.017*grassThick*(1.-.75*t)*step(.004,grassTall)*(1.+grassFar*.028)+grassBend*grassTall;
transformed.y+=t*grassTall;
vec3 grassBase=grassTint(grassXZ)*(.8+.5*grassHash(grassXZ*3.1));
// Drifts of finer, bluer grass and of yellower, coarser grass; among them an occasional dry blade.
float grassDrift=.5+.5*sin(grassXZ.x*.37+sin(grassXZ.y*.29)*1.7)*sin(grassXZ.y*.41+sin(grassXZ.x*.23)*1.9);
grassBase*=mix(vec3(.93,1.01,.98),vec3(1.07,1.01,.92),grassDrift);
grassBase=mix(grassBase,grassBase*vec3(1.22,1.1,.82),step(.9,grassSeed));
if (grassKind==4) grassBase=mix(grassBase,vec3(.34,.29,.15),.6);
if (grassKind==6) grassBase=mix(grassBase*vec3(.78,.94,.68),grassBase*vec3(1.06,1.02,.9),step(mix(.62,.2,grassClump),grassRand));
if (grassKind==3) grassBase=mix(grassBase,vec3(.07,.12,.03),.6);
// Dormant after hard frost, late in autumn, the dry and thin first (as ground-materials.js does to the turf); green again from the roots in spring.
grassBase=mix(grassBase,mix(vec3(.25,.215,.115),grassBase,.2)*mix(.85,1.1,grassRand),smoothstep(.55,1.,uDormant+(grassPatchy-.5)*.25)*.75);
vGrass=grassBase;
vTip=mix(t,.62,smoothstep(uReach.y*.3,uReach.y*.9,grassFar));
`;function l8({world:e,quality:t="balanced",uniforms:o={}}={}){const a=new Na;a.name="grass";const s=new Float32Array(tt*tt),r=new Uint8Array((tt*jt)**2),n=new Float32Array((tt/2)**2*4),i=(D,T,W,O)=>{const U=new rs(D,T,T,W,O);return U.magFilter=U.minFilter=Gt,U.needsUpdate=!0,U},l=i(s,tt,br,as),c=i(r,tt*jt,br,Fa),f=i(n,tt/2,va,as),h={uHeight:{value:l},uCover:{value:c},uTint:{value:f},uEye:{value:new fe},uTime:{value:0},...k5,...o},d=e.heightAt??((D,T)=>e.groundAt?.(D,T)?.y??0),u=(D,T)=>e.tintAt?.(D,T)??[.11,.16,.05],p=(D,T)=>{const W=u(D,T);return Array.isArray(W)?W:W.tint??W.color},g=(D,T)=>{const W=u(D,T),O=Array.isArray(W)?W[3]:W.class??W.cls;return O==null?null:typeof O=="number"?O:cg[O]??0},v=(D,T)=>(e.clearanceAt?.(D,T)??1)<.12?0:g(D,T)??e.coverAt?.(D,T)??1,m=bc[t].map((D,T)=>pg(D,T,h));for(const D of m)a.add(D.mesh);let b=null;const y={read:0,forced:0,fresh:0,stale:0},w=(D,T)=>{s[ua(T,tt)*tt+ua(D,tt)]=d(D+.5,T+.5)},C=(D,T)=>{r[ua(T,tt*jt)*tt*jt+ua(D,tt*jt)]=v((D+.5)/jt,(T+.5)/jt)},M=(D,T)=>{const W=p((D+.5)*2,(T+.5)*2);n.set([W[0],W[1],W[2],1],(ua(T,tt/2)*tt/2+ua(D,tt/2))*4)},S=[{fill:w,per:1,side:tt,map:l},{fill:C,per:jt,side:tt*jt,map:c,unread:!0},{fill:M,per:.5,side:tt/2,map:f}].map(D=>({...D,fresh:[],stale:[]})),A=Math.max(...bc[t].map(D=>D.radius)),B=A+3.5,E=(D,T)=>[Math.floor(T[0]*D.per)-D.side/2,Math.floor(T[1]*D.per)-D.side/2],L=(D,T)=>{if(!D.unread)return;const W=D.side,O=ua(T[0],W),U=T[1]-T[0];for(let J=T[2];J<T[3];J++){const q=ua(J,W)*W;O+U<=W?r.fill(w0,q+O,q+O+U):(r.fill(w0,q+O,q+W),r.fill(w0,q,q+O+U-W))}},N=(D,T,W=!0)=>{if(T[0]>=T[1]||T[2]>=T[3])return;const O=8*D.per;if(T[1]-T[0]>O&&T[3]-T[2]>O){for(let q=T[2];q<T[3];q+=O)for(let te=T[0];te<T[1];te+=O)N(D,[te,Math.min(T[1],te+O),q,Math.min(T[3],q+O)],!1);return}L(D,T);const U=W&&D.fresh.at(-1),J=(q,te,ge,ne)=>te-q<=O||ne-ge<=O;U&&U[0]===T[0]&&U[1]===T[1]&&(U[3]===T[2]||U[2]===T[3])&&J(U[0],U[1],Math.min(U[2],T[2]),Math.max(U[3],T[3]))?(U[2]=Math.min(U[2],T[2]),U[3]=Math.max(U[3],T[3])):U&&U[2]===T[2]&&U[3]===T[3]&&(U[1]===T[0]||U[0]===T[1])&&J(Math.min(U[0],T[0]),Math.max(U[1],T[1]),U[2],U[3])?(U[0]=Math.min(U[0],T[0]),U[1]=Math.max(U[1],T[1])):D.fresh.push(T)},z=(D,T,W)=>{const[O,U]=E(D,W),J=D.side,q=T&&E(D,T);if(q&&q[0]===O&&q[1]===U)return;const te=we=>(we[0]=Math.max(we[0],O),we[1]=Math.min(we[1],O+J),we[2]=Math.max(we[2],U),we[3]=Math.min(we[3],U+J),we[0]<we[1]&&we[2]<we[3]);if(!q||Math.abs(O-q[0])>=J||Math.abs(U-q[1])>=J){D.fresh=[],D.stale=[],N(D,[O,O+J,U,U+J]);return}D.fresh=D.fresh.filter(te),D.stale=D.stale.filter(te);const[ge,ne]=q;O>ge?N(D,[ge+J,O+J,U,U+J]):O<ge&&N(D,[O,ge,U,U+J]);const Ee=Math.max(O,ge),ie=Math.min(O,ge)+J;U>ne?N(D,[Ee,ie,ne+J,U+J]):U<ne&&N(D,[Ee,ie,U,ne])},R=(D,T,W,O,U,J,q)=>{let te=0;const ge=Math.floor(W),ne=Math.floor(O),Ee=U*U;for(let ie=0;ie<T.length;ie++){const we=T[ie];we[1]-we[0]>=we[3]-we[2]?ne>we[2]&&ne<we[3]-1&&(T.push([we[0],we[1],ne+1,we[3]]),we[3]=ne+1):ge>we[0]&&ge<we[1]-1&&(T.push([ge+1,we[1],we[2],we[3]]),we[1]=ge+1)}for(;;){let ie=null,we=0,Et=1/0;for(const ve of T){if(ve[0]>=ve[1]||ve[2]>=ve[3])continue;let X,re;if(ve[1]-ve[0]>=ve[3]-ve[2]){re=Math.abs(ve[2]+.5-O)<=Math.abs(ve[3]-.5-O)?ve[2]:ve[3]-1;const ee=W<ve[0]?ve[0]-W:W>ve[1]?W-ve[1]:0,ue=re+.5-O;X=ee*ee+ue*ue}else{re=Math.abs(ve[0]+.5-W)<=Math.abs(ve[1]-.5-W)?ve[0]:ve[1]-1;const ee=O<ve[2]?ve[2]-O:O>ve[3]?O-ve[3]:0,ue=re+.5-W;X=ue*ue+ee*ee}X<Et&&(Et=X,ie=ve,we=re)}if(!ie||Et>=Ee&&te>=J&&performance.now()>=q)break;let De;if(ie[1]-ie[0]>=ie[3]-ie[2]){for(let ve=ie[0];ve<ie[1];ve++)D.fill(ve,we);De=ie[1]-ie[0],we===ie[2]?ie[2]++:ie[3]--}else{for(let ve=ie[2];ve<ie[3];ve++)D.fill(we,ve);De=ie[3]-ie[2],we===ie[0]?ie[0]++:ie[1]--}te+=De,Et<Ee&&(y.forced+=De)}for(let ie=T.length-1;ie>=0;ie--)(T[ie][0]>=T[ie][1]||T[ie][2]>=T[ie][3])&&T.splice(ie,1);return te&&(D.map.needsUpdate=!0),y.read+=te,te},I=(D,T)=>{const W=performance.now()+dg;y.read=y.forced=0;for(const O of S)R(O,O.fresh,D.x*O.per,D.z*O.per,T?B*O.per:0,0,W);for(const O of S)R(O,O.stale,D.x*O.per,D.z*O.per,0,Math.ceil(O.side/fg)*O.side,W);y.fresh=S.reduce((O,U)=>O+U.fresh.reduce((J,q)=>J+(q[1]-q[0])*(q[3]-q[2]),0),0),y.stale=S.reduce((O,U)=>O+U.stale.reduce((J,q)=>J+(q[1]-q[0])*(q[3]-q[2]),0),0)};return{object:a,rings:m,stats:y,get centre(){return b&&[...b]},invalidate(D=null){if(b)for(const T of S){const[W,O]=E(T,b),U=T.side,J=T.per,q=D?[Math.max(W,Math.floor(D[0]*J)-1),Math.min(W+U,Math.ceil(D[2]*J)+1),Math.max(O,Math.floor(D[1]*J)-1),Math.min(O+U,Math.ceil(D[3]*J)+1)]:[W,W+U,O,O+U];q[0]>=q[1]||q[2]>=q[3]||(T.stale=T.stale.filter(te=>te[0]<q[0]||te[1]>q[1]||te[2]<q[2]||te[3]>q[3]),T.stale.push(q))}},update(D,T=0,W=!0){const O=h.uEye.value.setFromMatrixPosition(D.matrixWorld),U=[Math.round(O.x),Math.round(O.z)];h.uTime.value=T%3600;const J=d(O.x,O.z),q=O.y-J,te=W&&q<A;if(a.visible=te,!(!te&&q>=A*3)){if(!b||b[0]!==U[0]||b[1]!==U[1]){for(const ge of S)z(ge,b,U);b=U}if(I(O,te),!!te)for(const ge of m)ge.update(D,O,J,(ne,Ee)=>r[ua(Math.floor(Ee*jt),tt*jt)*tt*jt+ua(Math.floor(ne*jt),tt*jt)])}},dispose(){for(const D of[l,c,f])D.dispose();for(const D of m)D.mesh.geometry.dispose(),D.mesh.material.dispose();a.removeFromParent()}}}function pg({patch:e,radius:t,blades:o,segments:a,width:s},r,n){const i=Zt(91+r),l=new Bs,c=[],f=[],h=[],d=[],u=a*2+1;for(let A=0;A<o;A++){const B=Math.ceil(Math.sqrt(o)),E=A%(B*B),L=(E%B+i())/B,N=(Math.floor(E/B)+i())/B,z=i(),R=i(),I=c.length/3;for(let D=0;D<=a;D++){const T=D/a;for(const W of D===a?[0]:[-.5,.5])c.push(W,0,T),h.push(0,1,0),f.push(L,N,z,R)}for(let D=0;D<a;D++){const T=I+D*2;D===a-1?d.push(T,T+1,T+2):d.push(T,T+1,T+3,T,T+3,T+2)}if(u<3)throw new Error("grass blade")}l.setAttribute("position",new Je(c,3)),l.setAttribute("normal",new Je(h,3)),l.setAttribute("blade",new Je(f,4)),l.setIndex(d);const p=Math.ceil(t/e)+1,g=(p*2+1)**2,v=new Float32Array(g*4),m=new Yt(v,4);m.setUsage(Ci),l.setAttribute("iPatch",m);const b=new oo({side:ht}),y={uReach:{value:new Re(e,t)},uWidth:{value:s}};b.name="grass",b.onBeforeCompile=A=>{Object.assign(A.uniforms,n,y),A.vertexShader=A.vertexShader.replace("#include <common>",`#include <common>
`+hg).replace("#include <beginnormal_vertex>","vec3 objectNormal=vec3(0.,1.,0.);").replace("#include <begin_vertex>",ug),A.fragmentShader=A.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vGrass;
varying float vTip;`).replace("#include <map_fragment>","diffuseColor.rgb=vGrass*mix(.74,1.24,vTip);").replace("#include <normal_fragment_begin>","vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;").replace("#include <envmap_fragment>","")},b.customProgramCacheKey=()=>"vegetation-grass-5";const w=new Pt(l,b);Object.assign(w,{frustumCulled:!1,matrixAutoUpdate:!1,receiveShadow:!0,castShadow:!1,name:`grass:${r}`});const C=new o1,M=new je,S=new Rs;return{mesh:w,triangles:d.length/3,update(A,B,E,L){C.setFromProjectionMatrix(M.multiplyMatrices(A.projectionMatrix,A.matrixWorldInverse),A.coordinateSystem,A.reversedDepth);const N=Math.floor(B.x/e),z=Math.floor(B.z/e);let R=0;for(let I=-p;I<=p;I++)for(let D=-p;D<=p;D++){const T=(N+D+.5)*e,W=(z+I+.5)*e,O=Math.hypot(T-B.x,W-B.z);if(O-e*.71>t||(S.center.set(T,E,W),S.radius=e*.75+O*.22+.4,!C.intersectsSphere(S)))continue;let U=!1;for(let q=0;q<16&&!U;q++)U=L(T+((q&3)/3-.5)*e,W+((q>>2)/3-.5)*e)>0;if(!U)continue;const J=(Math.imul(N+D,374761393)^Math.imul(z+I,668265263))>>>13&3;v[R*4]=T,v[R*4+1]=W,v[R*4+2]=[1,0,-1,0][J],v[R*4+3]=[0,1,0,-1][J],R++}l.instanceCount=R,w.visible=R>0,m.clearUpdateRanges(),m.addUpdateRange(0,R*4),m.needsUpdate=!0}}}const gg=1.9,vg=2.5,mg=/^(roof\.|tree|car$|person|plant|hedge|crop|water\.|lamp|sign|signal|pole|stairs|wall|fence|industry\.(pile|windrow))/,er=e=>{let t=0;for(let o=0,a=e.length-1;o<e.length;a=o++)t+=(e[a][0]-e[o][0])*(e[a][1]+e[o][1]);return t/2};function bg(e,t){const o=e.length,a=Math.sign(er(e))||1,s=[];for(let r=0;r<o;r++){const n=e[(r+o-1)%o],i=e[r],l=e[(r+1)%o];let c=i[0]-n[0],f=i[1]-n[1],h=l[0]-i[0],d=l[1]-i[1];const u=Math.hypot(c,f)||1,p=Math.hypot(h,d)||1;c/=u,f/=u,h/=p,d/=p;const g=-f*a,v=c*a,m=-d*a,b=h*a,y=g+m,w=v+b,C=y*g+w*v;if(C<.3)return null;s.push([i[0]+y*t/C,i[1]+w*t/C])}return Math.sign(er(s))===Math.sign(er(e))&&Math.abs(er(s))>Math.abs(er(e))*.15?s:null}const xg=(e,t)=>bg(e,t)??(()=>{const o=e.reduce((s,r)=>s+r[0],0)/e.length,a=e.reduce((s,r)=>s+r[1],0)/e.length;return e.map(([s,r])=>[o+(s-o)*.6,a+(r-a)*.6])})();function wg(e,t){const o=[],a=n=>{if(n.length<3||Math.abs(er(n))<vg)return!1;let i=1/0,l=-1/0,c=1/0,f=-1/0;for(const[h,d]of n)i=Math.min(i,h),l=Math.max(l,h),c=Math.min(c,d),f=Math.max(f,d);return Math.min(l-i,f-c)>=1},s=(n,i,l)=>{if(!a(n))return;const c=xg(n,Math.min(2.5,Math.max(.25,l*.18))),f=c.flat(),h=y5(f);for(const d of h)o.push(f[d*2],i,f[d*2+1])},r=(n,i)=>{const l=n.reduce((h,d)=>h+d[0],0)/n.length,c=n.reduce((h,d)=>h+d[1],0)/n.length,f=t(l,c,i-.3);return f?i-f.y:0};for(const n of e.meta?.buildings?.covers??[])s(n.outer,n.y,r(n.outer,n.y));for(const n of Object.values(e.meta??{}))for(const i of n?.shelters??[])s(i.ring,i.y,r(i.ring,i.y));for(const n of e.colliders??[]){if(n.type!=="prism"||!n.ring||n.standin||n.gone||n.y1-n.y0>6||mg.test(n.kind??"")||!a(n.ring))continue;const i=r(n.ring,n.y0);i>=gg&&s(n.ring,n.y0,i)}return new Float32Array(o)}const yg=`
in vec3 position;
uniform vec3 corner;
out float vUnder;
void main() {
  vUnder=position.y-corner.y+512.;
  gl_Position=vec4((position.xz-corner.xz)/${ga.toFixed(1)}*2.-1.,0.,1.);
}`,Ag=`
precision highp float;
in float vUnder;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {outA=vec4(1.,vUnder,0.,0.);outB=vec4(0.);}`;function Mg(e,t){const o=new WeakMap,a=new lt,s={corner:{value:new fe}},r=new I0({glslVersion:ui,vertexShader:yg,fragmentShader:Ag,uniforms:s,depthTest:!1,depthWrite:!1,side:ht,blending:Bc,blendEquation:z1,blendEquationAlpha:z1,transparent:!0}),n=new Pt(a,r),i=new ss,l=new mr(-1,1,1,-1,0,1);n.frustumCulled=!1,i.add(n),t?.compile(i,l);let c=!0,f="",h=!1,d=new Float32Array(0);e.onTile(()=>{c=!0});const u=g=>{let v=o.get(g);return v||o.set(g,v=wg(g,(m,b,y)=>e.groundAt(m,b,y))),v},p=new Nt;return{draw(g,v,m,b,y){const w=`${m},${b},${y}`;if(!c&&w===f)return h;c=!1,f=w;const C=[];let M=0;for(const L of e.tiles.values()){const[N,z,R,I]=L.bounds;if(R<m||N>m+ga||I<b||z>b+ga)continue;const D=u(L);D.length&&(C.push(D),M+=D.length)}d.length<M&&(a.dispose(),d=new Float32Array(Math.ceil(M*1.5/9)*9),a.setAttribute("position",new Oe(d,3).setUsage(Ci)));let S=0;for(const L of C)d.set(L,S),S+=L.length;h=M>0,h&&(a.attributes.position.needsUpdate=!0),a.setDrawRange(0,M/3),s.corner.value.set(m,y,b);const{autoClear:A}=g,B=g.shadowMap.autoUpdate,E=g.getClearAlpha();return g.getClearColor(p),g.shadowMap.autoUpdate=!1,g.autoClear=!0,g.setClearColor(0,0),g.setRenderTarget(v),h?g.render(i,l):g.clear(),g.setRenderTarget(null),g.setClearColor(p,E),g.autoClear=A,g.shadowMap.autoUpdate=B,h}}}const Ks=900,Xs=p5/2+24,Sg=[1,.74,.45],$0=[.9,.95,1],tf=[1,.8,.56],Kn=[.95,.97,1],Xn=[0,-.35,0],Zn=e=>[0,-Math.sin(e),Math.cos(e)],Kr=(e,t,o,a)=>e.map(s=>[s,t,o,...a]),Cg={"lamp.street":{lens:[[0,8.71,2.2,...Xn]],high:8.7,r:24,k:1.5,c:Sg,throw:2.6},"lamp.highway":{lens:[[0,11.9,3,...Xn]],high:11.8,r:32,k:1.5,c:$0,throw:3.4},"lamp.residential":{lens:[[0,5.15,0,0,0,0]],high:5.1,r:15,k:1.1,c:tf},"lamp.lot":{lens:Kr([-.78,.78],7.79,0,Xn),high:7.8,r:23,k:1.5,c:$0},"lamp.flood":{lens:Kr([-1.21,-.61,0,.61,1.21],15.8,.2,Zn(.41)),high:15.6,r:46,k:1.5,c:Kn,throw:15.8/Math.tan(.41),shaft:1},"sport.lightPole":{lens:[...Kr([-1.4,-.47,.47,1.4],17.2,.37,Zn(.42)),...Kr([-1.4,-.47,.47,1.4],18,.37,Zn(.42))],high:17.6,r:48,k:1.7,c:Kn,throw:17.6/Math.tan(.42),shaft:1},"sport.courtLight":{lens:[[0,7.05,1.25,...Xn]],high:7,r:17,k:1.6,c:Kn},"range.flood":{lens:Kr([-.55,.55],19.98,1,Zn(.52)),high:20,r:58,k:1.7,c:Kn,throw:20/Math.tan(.52),shaft:1}};function c8({scene:e,instancer:t,world:o,renderer:a}){const s=u5({renderer:a,scene:e});s.shelter=Mg(o,a);const r=new Bs().copy(new sa(1,1)),n=new yt({transparent:!0,depthWrite:!1,blending:P0,toneMapped:!1,fog:!1,uniforms:{uNight:Ye.uNight},vertexShader:`attribute vec4 place;attribute vec3 tone;attribute vec3 aim;uniform float uNight;varying vec2 vUv;varying vec3 vTone;varying float vCore;
      void main(){
        vUv=uv*2.-1.;
        vec3 eye=cameraPosition-place.xyz;
        float far=length(eye),s=.34+place.w*.012+far*.0032,aimed=step(.01,dot(aim,aim));
        float cone=length(aim),facing=dot(eye/max(far,.01),aim/max(cone,1e-3)),seen=mix(1.,smoothstep(.02*cone,.35*cone,facing)*(.3+.7*smoothstep(.35*cone,.85*cone,facing)),aimed);
        vTone=tone*uNight*seen*(1.-smoothstep(${(Ks*.7).toFixed(1)},${Ks.toFixed(1)},far))*mix(.8,1.,smoothstep(20.,120.,far))*exp(-far*.0011);
        vCore=mix(.3,.42,smoothstep(30.,300.,far));
        if (seen<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
        // Drawn just before the lens, not through its housing.
        vec4 m=viewMatrix*vec4(place.xyz,1.);m.xyz*=1.-min(aimed>.5?.06:.4,(aimed>.5?.08:.35)/max(far,.5));m.xy+=position.xy*2.*s;gl_Position=projectionMatrix*m;
      }`,fragmentShader:`varying vec2 vUv;varying vec3 vTone;varying float vCore;void main(){float d=length(vUv);if (d>1.) discard;float k=1.-d;gl_FragColor=vec4(vTone*k*k*(k*.42+smoothstep(vCore,0.,d)*1.5),1.);
#include <colorspace_fragment>
}`}),i=new Pt(r,n);Object.assign(i,{frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:5,visible:!1,name:"lamp glow"}),e.add(i);const l=new Bs().copy(new Ht(1,1,1,14,1,!0).translate(0,-.5,0)),c=new yt({transparent:!0,depthWrite:!1,blending:P0,toneMapped:!1,fog:!1,side:ht,uniforms:{uNight:Ye.uNight},vertexShader:`attribute vec4 place;attribute vec4 aim;uniform float uNight;varying float vAlong;varying vec3 vN;varying vec3 vAt;varying float vK;
      void main(){
        vec3 d=normalize(aim.xyz),side=normalize(cross(d,abs(d.y)>.99?vec3(1.,0.,0.):vec3(0.,1.,0.))),up=cross(side,d);
        float len=aim.w,r=place.w;
        vAlong=-position.y;
        vec3 p=place.xyz+d*(-position.y*len)+(side*position.x+up*position.z)*r*(.1+.9*vAlong);
        vN=normalize(side*position.x+up*position.z);vAt=p;
        vK=uNight;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:`varying float vAlong;varying vec3 vN;varying vec3 vAt;varying float vK;
      void main(){
        vec3 v=normalize(cameraPosition-vAt);
        float edge=pow(1.-abs(dot(v,vN)),1.4),d=distance(cameraPosition,vAt);
        float a=vK*.016*edge*pow(1.-vAlong,1.6)*smoothstep(0.,.08,vAlong)*smoothstep(4.,14.,d)*(1.-smoothstep(380.,620.,d));
        gl_FragColor=vec4(vec3(.95,.97,1.)*a,1.);
        #include <colorspace_fragment>
      }`}),f=new Pt(l,c);Object.assign(f,{frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:4,visible:!1,name:"lamp shafts"}),e.add(f);const h=new WeakMap;function d(b){let y=h.get(b);if(y)return y;h.set(b,y=[]);for(const w of b.meta.buildings?.frontage??[]){const C=/strip|retail|mainstreet|pad|bigbox|fuel|hotel|mall|restaurant/.test(w.kind),M=C||/apartment|office|civic|school|church|medical/.test(w.kind);for(const S of w.doors??(w.door?[w.door]:[])){if(!S||!M&&w5(...$5(S.x,S.z,o.origin),7)%5>1)continue;const A=S.x+S.dirX*(C?2:1.2),B=S.z+S.dirZ*(C?2:1.2),E=o.groundAt(A,B);E&&y.push({x:S.x+S.dirX*.3,y:E.y+(C?3.2:2.6),z:S.z+S.dirZ*.3,r:C?10:6,high:C?3:2.4,rgb:tf,k:C?.7:.42,ux:S.dirX,uz:S.dirZ,throw:C?2.2:1.3})}}return y}let u=null,p=0,g=!0;o.onTile(()=>{g=!0});const v=(b,y,[w,C,M])=>[b*w+y*M,C,-y*w+b*M];function m(b,y){const w=[],C=[],M=[],S=[],A=[],B=[],E=(N,z)=>Math.abs(N-b)<Xs+40&&Math.abs(z-y)<Xs+40;for(const N of t.tiles.values())for(const z of N){const R=Cg[z.kind];if(!(!R||z.box[0]>b+Ks||z.box[2]<b-Ks||z.box[1]>y+Ks||z.box[3]<y-Ks))for(let I=0;I<z.count;I++){const D=I*Ne,T=z.data[D],W=z.data[D+1],O=z.data[D+2],U=z.data[D+5];if(!U)continue;const J=Math.cos(z.data[D+3]),q=Math.sin(z.data[D+3]);let te=0,ge=0,ne=0;const Ee=R.lens.length;for(const[ve,X,re,...ee]of R.lens){const[ue,,de]=v(J,q,[ve,0,re]),Fe=v(J,q,ee);w.push(T+ue,W+X*U,O+de,R.r*.5),C.push(...R.c),M.push(...Fe),te+=(T+ue)/Ee,ge+=(O+de)/Ee,ne+=(W+X*U)/Ee}const[ie,,we]=v(J,q,[0,0,1]),Et=R.shaft&&z.data[D+11]>0?z.data[D+11]:R.throw*U,De=R.shaft?Math.max(1,Et/(R.throw*U)):1;if(E(te,ge)&&S.push({x:te,y:ne,z:ge,r:R.r*De,high:R.high*U,rgb:R.c,k:R.k*Math.min(1.25,De),...R.throw?{ux:ie,uz:we,throw:Et}:{}}),R.shaft){const ve=v(J,q,R.lens[0].slice(3)),X=Math.hypot(R.high*U,R.throw*U)*.92;A.push(te,ne,ge,X*.28),B.push(...ve,X)}}}const L=new Set;for(const N of o.tiles.values())for(const z of N.meta.buildings?.covers??[]){const R=z.outer[0].map(Math.round).join();if(z.kind!=="fuel"||L.has(R))continue;L.add(R);let I=1/0,D=1/0,T=-1/0,W=-1/0;for(const[te,ge]of z.outer)I=Math.min(I,te),D=Math.min(D,ge),T=Math.max(T,te),W=Math.max(W,ge);const O=(I+T)/2,U=(D+W)/2;if(!E(O,U))continue;const J=Math.max(1,Math.round((T-I)/9)),q=Math.max(1,Math.round((W-D)/9));for(let te=0;te<q;te++)for(let ge=0;ge<J;ge++)S.push({x:I+(T-I)*(ge+.5)/J,y:z.y,z:D+(W-D)*(te+.5)/q,r:15,high:5,rgb:$0,k:1.5})}for(const N of o.tiles.values()){const[z,R,I,D]=N.bounds;z<b+Xs&&I>b-Xs&&R<y+Xs&&D>y-Xs&&S.push(...d(N))}r.setAttribute("place",new Yt(new Float32Array(w),4)),r.setAttribute("tone",new Yt(new Float32Array(C),3)),r.setAttribute("aim",new Yt(new Float32Array(M),3)),r.instanceCount=w.length/4,l.setAttribute("place",new Yt(new Float32Array(A.length?A:[0,0,0,0]),4)),l.setAttribute("aim",new Yt(new Float32Array(B.length?B:[0,-1,0,1]),4)),l.instanceCount=A.length/4,s.still(S)}return m(0,0),{update(b,y){const w=i.visible=Ye.uNight.value>.02;f.visible=w&&l.instanceCount>0,p+=y;const{x:C,z:M}=b.position;w&&(!u||p>2.5&&g||Math.hypot(C-u[0],M-u[1])>24)&&(u=[C,M],p=0,g=!1,m(C,M)),s.update(b.position)},refresh(){g=!0}}}const Dg={corn:[1,12,13],soybean:[5],cotton:[2],sorghum:[4],grain:[21,22,23,24,25,27,28,29,30,39,205],hay:[36,37],bare:[61],vegetable:[42,43,46,47,48,49,50,51,52,53,54,57,206,207,208,209,213,214,216,219,221,222,227,229,243,244,245,246],orchard:[66,67,68,71,72,74,75,76,77,204,210,211,212,215,217,218,220,223],vineyard:[69]};new Map(Object.entries(Dg).flatMap(([e,t])=>t.map(o=>[o,e])));const Br=(e,t,o)=>({key:e,label:t,type:"choice",choices:o.map(a=>({label:a,value:a})),default:o[0],set:"seeded"});Br("paint","Paint",["green","red","blue","cream"]);Br("film","Wrapping film",["white","green","black"]);Br("finish","Finish",["galvanized","weathered","painted"]);Br("face","Sign face",["holding","location"]);Br("phase","Rotor position",["broadside","diagonal","end-on"]);Br("fabric","Fabric",["blue","sage","red","sand"]);const Eg=[["hawaii",-161,18.5,-154.5,22.6],["alaska",-180,51,-129,72],["florida",-83.4,24.3,-79.8,29.4],["desert",-117.2,31.2,-108.8,37.1],["california",-122.8,32.4,-117.2,38.6],["california",-124.5,36.5,-119.8,40.4],["northwest",-124.9,40.4,-120.6,49.1],["mountain",-120.6,37.1,-104.3,49.1],["highdesert",-108.8,31.2,-103.1,37.1],["texas",-103.1,25.7,-94.6,33.4],["plains",-104.3,33.4,-96.2,49.1],["midwest",-96.2,38.2,-80.6,49.4],["southeast",-94.6,28.8,-75.2,36.6],["south",-96.2,33.4,-80.6,38.2],["northeast",-80.6,36.6,-66.8,47.5]];function f8(e,t){const o=Eg.find(([,s,r,n,i])=>t>=s&&t<=n&&e>=r&&e<=i)?.[0]??"midwest";return{biome:o,lat:e,lon:t,arid:o==="desert"||o==="highdesert",warm:e<34,palms:["florida","hawaii","desert","california"].includes(o),snow:e>39&&!["california","northwest"].includes(o)}}[1,2,3].flatMap(e=>Array.from({length:6},(t,o)=>[Math.cos(o*Math.PI/3)*e,Math.sin(o*Math.PI/3)*e]));const Tg=["lawn","dry","rough","forest","soil","gravel","sand","crop","mulch","marsh"];Object.fromEntries(Tg.map((e,t)=>[e,t+1]));Fs("#5b6b72");Fs("#3d4144");Fs("#9c978d");Fs("#6e7478");const Xr=[1024,4096],y0=[3e3,14e3],Bo=64,kg=[2400,6e3],Rg=typeof location>"u"||new URLSearchParams(location.search).get("celled")!=="0",Bg=e=>`
  {
    vec2 q=(vFar.xz-coverOrigin)/${Zs*Bo}.;
    if (all(greaterThan(q,vec2(0.))) && all(lessThan(q,vec2(1.)))) {
      vec4 done=texture2D(finished,(floor(q*${Bo}.)+.5)/${Bo}.);
      if (done.r>.5${e===1?" || done.g>.5":""}) discard;
    }
  }`,Ig=`
  if (uNight>.02) {
    vec3 gx=dFdx(vFar),gy=dFdy(vFar),n=normalize(cross(gx,gy));
    if (abs(n.y)<.3) {
      vec2 at=vec2(dot(vFar.xz,normalize(vec2(-n.z,n.x))),vFar.y)/vec2(3.4,3.1),id=floor(at),f=fract(at),px=fwidth(at);
      float h=fract(sin(dot(id,vec2(127.1,311.7))+dot(floor(vFar.xz*.02),vec2(74.7,19.3)))*43758.5453);
      float pane=step(.76,h)*step(.22,f.x)*step(f.x,.72)*step(.3,f.y)*step(f.y,.8);
      float lit=mix(pane,.06,smoothstep(.4,1.1,max(px.x,px.y)));
      totalEmissiveRadiance+=mix(vec3(1.,.7,.38),vec3(.9,.92,.9),step(.93,h))*lit*.34*uNight;
    }
  }`,Pg=`
  if (uNight>.02) {
    vec2 at=vFar.xz/37.,id=floor(at);
    vec2 o=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453);
    float d=distance(at,id+.25+o*.5)*37.,px=max(length(dFdx(vFar.xz)),length(dFdy(vFar.xz)));
    float pool=exp(-d*d/110.)*.9+exp(-d*d/9.)*1.6;
    totalEmissiveRadiance+=vec3(1.,.72,.42)*mix(pool,.26,smoothstep(6.,24.,px))*.075*uNight;
  }`;class d8{constructor({scene:t,world:o,ground:a,water:s,trees:r=null}){Object.assign(this,{scene:t,world:o,ground:a,water:s,trees:r}),this.patches=new Map,this.pending=new Map,this.failed=new Map,this.failedAt=new Map,this.queue=[],this.uncelled=!1,this.root=new Na,this.root.matrixAutoUpdate=!1,t.add(this.root),this.cover=new Uint8Array(Bo*Bo*4),this.coverTexture=new rs(this.cover,Bo,Bo,va),this.coverTexture.magFilter=this.coverTexture.minFilter=Gt,this.uniforms={finished:{value:this.coverTexture},coverOrigin:{value:new Re}},this.none=new rs(new Uint8Array(4),1,1,va),this.none.needsUpdate=!0,this.origin=[0,0],this.shared=[0,1].map(n=>({ribbon:this.plain(n,"shade"),block:this.plain(n,"color"),bridge:this.plain(n,"color",!0),water:this.still(n)})),o.onTile(()=>{this.dirty=!0}),o.onHorizon=n=>this.queue.push(n),o.distant=this}open(){for(const t of[...this.patches.keys()])this.drop(t);this.pending.clear(),this.failed.clear(),this.queue.length=0}hide(t,o){Object.assign(t.uniforms,this.uniforms),t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vFar;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vFar=(modelMatrix*vec4(transformed,1.)).xyz;`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vFar;uniform sampler2D finished;uniform vec2 coverOrigin;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>${Bg(o)}`)}plain(t,o,a=!1){const s=new oo({vertexColors:o==="color",side:o==="shade"?ht:ln,polygonOffset:o==="shade",polygonOffsetFactor:-1,polygonOffsetUnits:-2});return s.onBeforeCompile=r=>{this.hide(r,t),r.uniforms.uNight=a?{value:0}:Ye.uNight,a&&(r.uniforms.finished={value:this.none}),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
uniform float uNight;`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${o==="shade"?Pg:Ig}`),o==="shade"&&(r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 shade;varying vec3 vShade;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vShade=shade;`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vShade;`).replace("#include <map_fragment>","diffuseColor.rgb=vShade;"))},Ho(s,o==="shade"?"road":a?"thing":"roof"),s.customProgramCacheKey=()=>`far:${o}:${t}`,s}still(t){const o=this.water.userData.far(),a=o.onBeforeCompile;return o.onBeforeCompile=(s,r)=>{a(s,r),this.hide(s,t)},o.customProgramCacheKey=()=>`far:water:${t}`,o}terrain(t,o,[a,s,r,n]){const i=new oo,l={...this.ground.uniforms,cover:{value:o},coverBox:{value:new at(a,s,1/(r-a),1/(n-s))}};return i.onBeforeCompile=c=>{Object.assign(c.uniforms,l),Vc(c,"ground"),this.hide(c,t)},Ho(i,"land"),i.customProgramCacheKey=()=>`far:ground:${t}`,i}heightAt(t,o){for(const a of[0,1]){const s=Xr[a],r=this.patches.get(`${a}:${Math.floor(t/s)},${Math.floor(o/s)}`);if(!r)continue;const{side:n,heights:i}=r.ground,l=Math.min(n-1.0001,(t-r.bounds[0])/s*(n-1)),c=Math.min(n-1.0001,(o-r.bounds[1])/s*(n-1)),f=Math.floor(l),h=Math.floor(c),d=l-f,u=c-h,p=h*n+f;return(i[p]*(1-d)+i[p+1]*d)*(1-u)+(i[p+n]*(1-d)+i[p+n+1]*d)*u}return null}collidersIn(t,o){const a=Xr[0]/Zs,s=this.patches.get(`0:${Math.floor(t/a)},${Math.floor(o/a)}`);if(!s)return[];const r=s.solids.get(`${t},${o}`);return r?r.colliders??=Ng(r.solid):[]}needed(t,o,a){const s=new Set,r=Xr[0];for(let n=Math.floor((o-a)/r);n<=Math.floor((o+a)/r);n++)for(let i=Math.floor((t-a)/r);i<=Math.floor((t+a)/r);i++)Math.hypot(Math.max(i*r-t,0,t-(i+1)*r),Math.max(n*r-o,0,o-(n+1)*r))<=a&&s.add(`0:${i},${n}`);return s}update(t,o,a=0,s=0){const r=[],n=performance.now(),i={x:t,z:o,vx:a,vz:s};y0.forEach((u,p)=>{const g=Xr[p];for(let v=Math.floor((o-u)/g);v<=Math.floor((o+u)/g);v++)for(let m=Math.floor((t-u)/g);m<=Math.floor((t+u)/g);m++){const b=[m*g,v*g,(m+1)*g,(v+1)*g],y=Gi(t,o,b),w=`${p}:${m},${v}`;if(y>u||this.patches.has(w)||this.pending.has(w))continue;const C=this.failed.get(w)??0;C&&n-(this.failedAt.get(w)??0)<M5(C)||r.push({key:w,level:p,px:m,pz:v,order:S5(b,i)+(p?25:0)})}}),r.sort((u,p)=>u.order-p.order);const l=this.world.distance.map(()=>0),c=4,f=C5(this.queue,this.world.quick,c*l.length);for(const[u,p]of this.pending)f?.has(u)||l[p]++;for(;r.length;){const u=l.indexOf(Math.min(...l)),p=r.shift();if(l[u]>=c)break;l[u]++,this.pending.set(p.key,u),this.world.distance[u].postMessage({type:"horizon",key:p.key,level:p.level,px:p.px,pz:p.pz,origin:this.world.origin,epoch:this.world.epoch,allow:(this.failed.get(p.key)??0)>=(this.world.wire?.down?.length?1:3)})}for(const[u,p]of this.patches){const g=Xr[p.level],v=[p.px*g,p.pz*g,(p.px+1)*g,(p.pz+1)*g],m=Gi(t,o,v);m>y0[p.level]+g?this.world.anchors?.some(b=>Gi(b.x,b.z,v)<=kg[p.level])?p.rest||(p.rest=!0,p.group.visible=!1,this.dirty=!0):this.drop(u):p.rest&&m<=y0[p.level]&&(p.rest=!1,p.group.visible=!0,this.dirty=!0)}this.queue.length&&this.install(this.queue.shift());const h=Math.floor(t/Zs)-Bo/2,d=Math.floor(o/Zs)-Bo/2;(this.dirty||h!==this.origin[0]||d!==this.origin[1])&&this.paintCover(h,d)}paintCover(t,o){this.dirty=!1,this.origin=[t,o],this.cover.fill(0);const a=(r,n,i)=>{r>=0&&n>=0&&r<Bo&&n<Bo&&(this.cover[(n*Bo+r)*4+i]=255)};for(const r of this.world.tiles.values())r.shown&&a(r.tx-t,r.tz-o,0);for(const r of this.patches.values())if(r.level===0&&!r.rest)for(let n=0;n<4;n++)for(let i=0;i<4;i++)a(r.px*4+i-t,r.pz*4+n-o,1);this.coverTexture.needsUpdate=!0;const s=r=>{if(r[1]===":"){const n=this.patches.get(r);return!!(n&&!n.rest)}return!!this.world.tiles.get(r)?.shown};for(const r of this.patches.values())if(!r.rest)for(const n of r.parts){if(n.cells){const h=this.uncelled?n.cells:n.cells.filter(p=>!s(p.key)),d=h.map(p=>p.key).join(" ");if(d===n.shown)continue;n.shown=d;const u=n.mesh.geometry;u.clearGroups(),n.mixed&&u.addGroup(0,n.mixed,0);for(const p of h){const g=u.groups.at(-1);g&&g.start+g.count===p.start?g.count+=p.count:u.addGroup(p.start,p.count,0)}n.mesh.visible=u.groups.length>0;continue}const i=n.ranges.filter(h=>!this.world.tiles.get(h.key)?.shown),l=i.map(h=>h.key).join(" ");if(l===n.shown)continue;n.shown=l,n.mesh.visible=i.length>0;const c=n.mesh.geometry.index;let f=0;for(const h of i)for(let d=0;d<h.count;d++)c.array[f++]=h.start+d;n.mesh.geometry.setDrawRange(0,f),c.needsUpdate=!0}this.uniforms.coverOrigin.value.set(t*Zs,o*Zs)}install(t){if(t.epoch!==this.world.epoch)return;if(this.pending.delete(t.key),t.error){this.lastError=t.error,this.failed.set(t.key,(this.failed.get(t.key)??0)+1),this.failedAt.set(t.key,performance.now());return}this.failed.delete(t.key),this.onPatch?.(t.patch);const{level:o,terrain:a,ribbons:s,water:r,blocks:n,bridges:i=[],cover:l,bounds:c,trees:f}=t.patch,h=new Na,d=this.shared[o];h.matrixAutoUpdate=!1;const u=(S,A,B={})=>{if(!S.index.length)return null;const E=new lt;E.setAttribute("position",new Oe(S.position,3));for(const[N,[z,R]]of Object.entries(B))E.setAttribute(N,new Oe(z,R,z instanceof Uint8Array));E.setIndex(new Oe(S.index,1)),S.normal?E.setAttribute("normal",new Oe(S.normal,4,!0)):E.computeVertexNormals(),xc(E);const L=new Pt(E,A);return L.matrixAutoUpdate=!1,h.add(L),L},p=D5(F1(l.data,l.size)),g=this.terrain(o,p,c),v=u(a,g);v&&(v.renderOrder=4+o);const m=u(s,d.ribbon,{shade:[s.shade,3]}),b=u(r,d.water,{aTone:[r.tone,4]}),y=new Map;for(const[S,A]of[[d.block,n],[d.bridge,i]])for(const B of A){const E=`${Math.floor(B.tx/2)},${Math.floor(B.tz/2)}`+(S===d.bridge?" span":"");y.has(E)||y.set(E,{material:S,list:[]}),y.get(E).list.push(B)}const w=[...y.values()].map(({material:S,list:A})=>{const B=A.reduce((T,W)=>T+W.position.length/3,0),E=new Float32Array(B*3),L=new Int8Array(B*4),N=new Uint8Array(B*4),z=[];let R=0;for(const T of A){const W=T.position.length/3;E.set(T.position,R*3),L.set(T.normal,R*4),N.set(T.color,R*4),z.push({key:`${T.tx},${T.tz}`,start:R,count:W}),R+=W}const I=new lt;I.setAttribute("position",new Oe(E,3)),I.setAttribute("normal",new Oe(L,4,!0)),I.setAttribute("color",new Oe(N,4,!0)),xc(I).setIndex(new Oe(new Uint32Array(B),1));const D=new Pt(I,S);return D.matrixAutoUpdate=!1,h.add(D),{mesh:D,ranges:z,shown:null}});for(const[S,A]of[[a,v],[s,m],[r,b]])if(A&&S?.cells?.length&&Rg){A.material=[A.material],A.geometry.addGroup(0,S.index.length,0);const B=[];for(let E=0;E<S.cells.length;E+=4)B.push({key:o?`0:${S.cells[E]},${S.cells[E+1]}`:`${S.cells[E]},${S.cells[E+1]}`,start:S.cells[E+2],count:S.cells[E+3]});w.push({mesh:A,cells:B,mixed:S.mixed,shown:null})}const[C,M]=t.key.split(":")[1].split(",").map(Number);this.patches.set(t.key,{key:t.key,level:o,px:C,pz:M,group:h,texture:p,own:g,bounds:c,parts:w,solids:new Map(o?[]:n.map(S=>[`${S.tx},${S.tz}`,{solid:S.solid}])),ground:{heights:Lg(a.position,[73,65][o]),side:[73,65][o]}}),f?.length&&this.trees?.addTile(t.key,f),this.root.add(h),this.dirty=!0,this.onInstall?.(h)}standIns(){const t=new lt,o=(r,n,i=Float32Array,l=!1)=>t.setAttribute(r,new Oe(new i(3*n),n,l));o("position",3),o("normal",4,Int8Array,!0),o("color",4,Uint8Array,!0),o("shade",3),o("aTone",4),t.setIndex([0,1,2]),t.boundingSphere=new Rs(new fe,0);const a=new Na;a.name="far looks",a.visible=!1;const s=F1(new Uint8Array(8),1);for(const r of[0,1])for(const n of[...Object.values(this.shared[r]),this.terrain(r,s,[0,0,1,1])]){const i=new Pt(t,n);Object.assign(i,{frustumCulled:!1,matrixAutoUpdate:!1}),a.add(i)}return a}drop(t){const o=this.patches.get(t);o&&(this.patches.delete(t),this.root.remove(o.group),o.group.traverse(a=>a.geometry?.dispose()),o.own.dispose(),o.texture.dispose(),this.trees?.removeTile(t),this.dirty=!0)}}function xc(e){e.computeBoundingSphere();for(const t of[...Object.values(e.attributes),...e.index?[e.index]:[]])t.onUpload(zg);return e}function zg(){this.array=null}function Lg(e,t){const o=new Float32Array(t*t);for(let a=0;a<o.length;a++)o[a]=e[a*3+1];return o}const Fg=[[-1,-1],[1,-1],[1,1],[-1,1]];function Ng(e){const t=[];for(let o=0;o<e.length;o+=8){const[a,s,r,n,i,l,c,f]=e.subarray(o,o+8),h=Fg.map(([p,g])=>[a+p*i*r-g*l*n,s+p*i*n+g*l*r]),d=h.map(p=>p[0]),u=h.map(p=>p[1]);t.push({type:"prism",ring:h,y0:c,y1:f,kind:"building",provisional:!0,box:[Math.min(...d),Math.min(...u),Math.max(...d),Math.max(...u)]})}return t}const h8={bonnet:1,boot:2,leftFront:4,rightFront:8,leftRear:16,rightRear:32,screen:64},u8=(e,t=0)=>Math.min(1,Math.max(0,e))+2*t,Og=`
float wearBurn(float w) {return w-2.*floor(w*.5);}
vec3 wearCrush(vec3 p,vec2 e,vec4 w) {
  if (dot(w,w)<1e-6) return p;
  float burn=wearBurn(w.w);
  float n1=sin(p.x*6.3+p.y*9.1+p.z*2.2)*.6+sin(p.x*13.7-p.y*5.3+p.z*7.9)*.4;
  float n2=sin(p.x*8.9-p.z*6.1+p.y*3.7)*.6+sin(p.y*15.1+p.x*11.3)*.4;
  // Crumple: folds across the crushed end, deeper where the blow came.
  float fold=sin(p.z*17.+n2*2.)*.5+.5;
  float f=w.x*smoothstep(.42,1.,e.x),r=w.y*smoothstep(.42,1.,-e.x);
  float s=abs(w.z)*smoothstep(.5,1.,e.y*sign(w.z))*(1.-e.x*e.x*.8);
  p.z+=-f*(.36+.17*n1)+r*(.33+.15*n1);
  p.y+=(f+r)*(.075*n2-.045)+(f+r)*fold*.05;
  p.x+=-sign(w.z)*s*(.17+.07*n1+.05*fold)+(f+r)*.05*n2;
  // Burnt: the roof sags, panels warp, the body sits down on its rims.
  p+=burn*vec3(.018*n2,.022*n1-.04*smoothstep(.2,.0,abs(e.x))*smoothstep(1.,1.5,p.y),.02*n1);
  p.y-=.07*smoothstep(.55,.95,burn);
  return p;
}
`,Hg=`
float wearHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float wearNoise(vec3 p) {
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(wearHash(i),wearHash(i+vec3(1,0,0)),f.x),mix(wearHash(i+vec3(0,1,0)),wearHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(wearHash(i+vec3(0,0,1)),wearHash(i+vec3(1,0,1)),f.x),mix(wearHash(i+vec3(0,1,1)),wearHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
bool wearBit(float bits,float b) {return mod(floor(bits/b),2.)>.5;}
// Bare metal where it is crushed; soot, blistered paint, bare steel tempered and rusting where it burned; dark holes where
// a panel or the glass is gone.
void wearSurface(vec3 p,vec2 e,vec4 w,bool glass,inout vec3 c,inout float rough,inout float metal) {
  float burn=w.w-2.*floor(w.w*.5),bits=floor(w.w*.5);
  float n=wearNoise(p*5.3),fine=wearNoise(p*23.);
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  float hurt=clamp(w.x*smoothstep(.3,.95,e.x)+w.y*smoothstep(.3,.95,-e.x)+abs(w.z)*smoothstep(.4,1.,e.y*sign(w.z)),0.,1.);
  float scratch=smoothstep(.95-hurt*.5,1.,n*.6+fine*.4+hurt*.25);
  if (bits>.5) { // a panel that came off: what was behind it
    float up=abs(face.y),side=abs(face.x);
    bool bonnet=wearBit(bits,1.) && e.x>.36 && up>.55 && !glass;
    bool boot=wearBit(bits,2.) && e.x<-.5 && up>.55 && !glass;
    float zone=e.x>.05?(e.y>0.?4.:8.):(e.y>0.?16.:32.);
    bool door=wearBit(bits,zone) && abs(e.x)<.5 && side>.65 && abs(e.y)>.82;
    bool screen=wearBit(bits,64.) && glass;
    if (bonnet || boot || door || screen) {
      float block=smoothstep(.45,.7,wearNoise(p*vec3(3.1,6.,3.1)));
      c=door || screen?mix(vec3(.018,.017,.016),vec3(.09,.08,.07),block*(1.-burn)):mix(vec3(.02,.02,.021),vec3(.1,.1,.105),block)*(1.-.6*burn);
      rough=.85;metal=door?0.:.4*block*(1.-burn);
      return;
    }
  }
  if (!glass) {
    c=mix(c,vec3(.17,.165,.16)*(.6+.6*fine),scratch*.85);
    c*=1.-.35*hurt*smoothstep(.4,.8,n);
    rough=mix(rough,.6,hurt*.6);
  } else if (hurt>.25 || burn>.3) {
    float web=smoothstep(.78,.9,wearNoise(p*vec3(31.,31.,31.))+.25*hurt+.4*burn);
    c=mix(c,vec3(.32,.34,.35),web*.8);rough=mix(rough,.55,web);
  }
  if (burn>.001) {
    // Fire goes from the engine and the cabin outward and from below up: where it has been longest, it is furthest on.
    float heat=burn*(1.15-.25*abs(e.x+.15))+(n-.5)*.45+.15*smoothstep(1.4,.4,p.y);
    float soot=smoothstep(.0,.35,heat),blister=smoothstep(.2,.45,heat)*(1.-smoothstep(.45,.7,heat)),bare=smoothstep(.42,.75,heat),rust=smoothstep(.72,1.05,heat);
    float broad=wearNoise(p*vec3(.9,1.3,.7)+7.),streak=wearNoise(p*vec3(6.,1.2,6.));
    // Paint first darkens and bubbles, then is gone: steel blued and straw at the edge of the bare patch, then dull brown and grey.
    c*=1.-.55*soot*smoothstep(.2,.9,1.-p.y*.5);
    c=mix(c,c*.45+vec3(.03,.025,.02),blister*smoothstep(.55,.75,fine));
    vec3 steel=mix(vec3(.21,.2,.19),vec3(.13,.115,.1),broad)*(.85+.2*streak);
    vec3 temper=mix(vec3(.2,.15,.07),vec3(.07,.08,.12),smoothstep(.45,.65,heat));
    steel=mix(temper,steel,smoothstep(.5,.62,heat));
    vec3 brown=mix(vec3(.082,.046,.03),vec3(.118,.11,.102),smoothstep(.15,.85,broad))*(.82+.2*fine+.16*streak);
    steel=mix(steel,brown,rust);
    steel=mix(steel,vec3(.016,.0155,.015),clamp(.6*smoothstep(1.05,.2,p.y)+.3*(n-.35),0.,.8)*soot);
    c=glass?mix(c,vec3(.004),soot):mix(c,steel,bare);
    rough=mix(rough,.95,max(bare,soot*.6));metal*=1.-max(bare,soot*.8);
  }
}
`,fo={head:1,tail:2,left:3,right:4,reverse:5,marker:6,beaconA:7,beaconB:8},Y={paint:[1,1,1,1,.36,.22],glass:[.012,.016,.02,0,.07,.1],black:[.016,.016,.017,0,.62,0],gloss:[.01,.01,.011,0,.25,.05],rubber:[.018,.018,.019,0,.88,0],chrome:[.62,.64,.66,0,.2,.95],alloy:[.3,.31,.33,0,.42,.7],dark:[.03,.031,.033,0,.5,.4],under:[.008,.008,.009,0,.95,0],lamp:[.78,.8,.82,0,.12,.35],red:[.3,.008,.01,0,.2,.05],amber:[.62,.2,.02,0,.22,.05],white:[.72,.72,.7,0,.3,.05],plate:[.6,.62,.64,0,.5,.1],bed:[.02,.02,.021,0,.85,0],boxWhite:[.78,.79,.8,0,.5,.05]};class Ai{constructor(){this.p=[],this.n=[],this.c=[],this.s=[],this.i=[],this.k=[],this.u=[]}get count(){return this.p.length/3}get triangles(){return this.i.length/3}vertex(t,o,a,s,r=0,n=null,i=null){return this.k.push(...i??[0,0,-1]),this.u.push(-1,-1),this.p.push(t,o,a),this.n.push(...n??[0,0,0]),this.c.push(s[0],s[1],s[2],s[3]),this.s.push(s[4],s[5],r),this.count-1}tri(t,o,a){t!==o&&o!==a&&t!==a&&this.i.push(t,o,a)}quad(t,o,a,s){this.tri(t,o,a),this.tri(t,a,s)}face(t,o,a=0){const[s,r,n]=t,i=[r[0]-s[0],r[1]-s[1],r[2]-s[2]],l=[n[0]-s[0],n[1]-s[1],n[2]-s[2]];let c=[i[1]*l[2]-i[2]*l[1],i[2]*l[0]-i[0]*l[2],i[0]*l[1]-i[1]*l[0]];const f=Math.hypot(...c)||1;c=c.map(d=>d/f);const h=t.map(d=>this.vertex(d[0],d[1],d[2],o,a,c));for(let d=1;d<h.length-1;d++)this.tri(h[0],h[d],h[d+1])}box(t,o,a,s,r,n,i,l=0,c=""){const f=(h,d)=>{c.includes(h)||this.face(d,i,l)};f("x",[[t,o,a],[t,o,n],[t,r,n],[t,r,a]]),f("X",[[s,o,n],[s,o,a],[s,r,a],[s,r,n]]),f("y",[[t,o,a],[s,o,a],[s,o,n],[t,o,n]]),f("Y",[[t,r,n],[s,r,n],[s,r,a],[t,r,a]]),f("z",[[s,o,a],[t,o,a],[t,r,a],[s,r,a]]),f("Z",[[t,o,n],[s,o,n],[s,r,n],[t,r,n]])}grid(t,o,{closed:a=!1,flip:s=!1,light:r=0,skip:n=null}={}){const i=this.count,l=t[0].length;t.forEach((c,f)=>c.forEach((h,d)=>this.vertex(h[0],h[1],h[2],typeof o=="function"?o(f,d):o,r,null,h.length>3?h.slice(3):null)));for(let c=0;c<t.length-1;c++)for(let f=0;f<(a?l:l-1);f++){if(n?.(c,f))continue;const h=i+c*l+f,d=i+c*l+(f+1)%l,u=i+(c+1)*l+(f+1)%l,p=i+(c+1)*l+f;s?this.quad(h,p,u,d):this.quad(h,d,u,p)}return i}smooth(t=0,o=this.count,a=.35){const s=[],r=new Map,n=this.p,i=d=>`${Math.round(n[d*3]*5e3)},${Math.round(n[d*3+1]*5e3)},${Math.round(n[d*3+2]*5e3)}`;for(let d=0;d<this.i.length;d+=3){const[u,p,g]=[this.i[d],this.i[d+1],this.i[d+2]];if(u<t||u>=o)continue;const v=n[p*3]-n[u*3],m=n[p*3+1]-n[u*3+1],b=n[p*3+2]-n[u*3+2],y=n[g*3]-n[u*3],w=n[g*3+1]-n[u*3+1],C=n[g*3+2]-n[u*3+2],M=[m*C-b*w,b*y-v*C,v*w-m*y],S=Math.hypot(...M);if(S<1e-10)continue;const A={n:M,u:M.map(B=>B/S),v:[u,p,g]};s.push(A);for(const B of A.v){const E=i(B);r.has(E)||r.set(E,[]),r.get(E).push(A)}}const l=new Map;for(const d of s)for(let u=0;u<3;u++){const p=d.v[u],g=[0,0,0];for(const y of r.get(i(p)))if(y.u[0]*d.u[0]+y.u[1]*d.u[1]+y.u[2]*d.u[2]>a)for(let w=0;w<3;w++)g[w]+=y.n[w];const v=Math.hypot(...g)||1,m=g.map(y=>y/v),b=`${p}|${m.map(y=>Math.round(y*60)).join()}`;d.v[u]=b,l.has(b)||l.set(b,{v:p,n:m})}const c=new Set,f=new Map;for(const[d,{v:u,n:p}]of l)if(!c.has(u))c.add(u),this.n.splice(u*3,3,...p),f.set(d,u);else{const g=this.vertex(n[u*3],n[u*3+1],n[u*3+2],[this.c[u*4],this.c[u*4+1],this.c[u*4+2],this.c[u*4+3],this.s[u*3],this.s[u*3+1]],this.s[u*3+2],p,this.k.slice(u*3,u*3+3));f.set(d,g)}const h=[];for(let d=0;d<this.i.length;d+=3)(this.i[d]<t||this.i[d]>=o)&&h.push(this.i[d],this.i[d+1],this.i[d+2]);for(const d of s)h.push(...d.v.map(u=>f.get(u)));this.i=h}dress(t,o,a,s=this.i.length){const r=new Map,n=this.p,i=[0,0];for(let l=o;l<s;l+=3){const[c,f,h]=[this.i[l]*3,this.i[l+1]*3,this.i[l+2]*3],d=n[f]-n[c],u=n[f+1]-n[c+1],p=n[f+2]-n[c+2],g=n[h]-n[c],v=n[h+1]-n[c+1],m=n[h+2]-n[c+2],b=Math.abs(u*m-p*v),y=p*g-d*m,w=d*v-u*g,C=Math.hypot(b,y,w)||1,M=Math.abs(w)>.72*C?w>0?2:3:y>.42*C&&y>b*.8?1:b>Math.abs(w)*.75?0:w>0?2:3;for(let S=0;S<3;S++){const A=this.i[l+S],B=A*4+M;let E=r.get(B);E===void 0&&(E=A,this.k[A*3+2]>=0&&this.u[A*2]>=0&&(E=this.vertex(n[A*3],n[A*3+1],n[A*3+2],[this.c[A*4],this.c[A*4+1],this.c[A*4+2],this.c[A*4+3],this.s[A*3],this.s[A*3+1]],this.s[A*3+2],this.n.slice(A*3,A*3+3),this.k.slice(A*3,A*3+3))),a(t,M,this.k[E*3],this.k[E*3+1],this.k[E*3+2],i),this.u[E*2]=i[0],this.u[E*2+1]=i[1],r.set(B,E)),this.i[l+S]=E}}}append(t,[o,a,s]=[0,0,0],r=!1){const n=this.count,i=r?-1:1;for(let l=0;l<t.count;l++)this.p.push(t.p[l*3]*i+o,t.p[l*3+1]+a,t.p[l*3+2]+s),this.n.push(t.n[l*3]*i,t.n[l*3+1],t.n[l*3+2]);this.c.push(...t.c),this.s.push(...t.s),this.k.push(...t.k),this.u.push(...t.u);for(let l=0;l<t.i.length;l+=3)this.i.push(t.i[l]+n,t.i[l+(r?2:1)]+n,t.i[l+(r?1:2)]+n)}arrays(){return{position:new Float32Array(this.p),normal:Int8Array.from(this.n,t=>Math.round(Math.max(-1,Math.min(1,t))*127)),color:Uint8Array.from(this.c,(t,o)=>Math.round(Math.max(0,Math.min(1,o%4===3?t:Math.sqrt(t)))*255)),uv:new Float32Array(this.u),surf:Uint8Array.from(this.s,(t,o)=>o%3===2?t:Math.round(Math.max(0,Math.min(1,t))*255)),index:new Uint16Array(this.i)}}}const wc={five:[5,.36,.3],six:[6,.4,.34],multi:[10,.34,.3],steel:[8,.62,.7]};function of(e,t="near",o=1){const a=new Ai,s=e.radius,r=s*.31,n=s*.67,i=r*(o*2-1);if(t!=="near"){const m=t==="least",b=t==="low"||m,y=m?6:b?8:12,w=(S,A,B)=>[S,Math.sin((A+.5)/y*Math.PI*2)*B,Math.cos((A+.5)/y*Math.PI*2)*B],C=(S,A)=>Array.from({length:y},(B,E)=>w(S,E,A)),M=[.14,.145,.15,0,.45,.5];if(b)pa(a,C(r*.98,s*.985),Y.rubber),o>1&&pa(a,C(-i,s*.97),Y.rubber,[-1,0,0]);else{for(let S=0;S<y;S++)pa(a,[w(r,S,s*.97),w(r,S+1,s*.97),w(r*.96,S+1,n),w(r*.96,S,n)],Y.rubber);pa(a,C(-i,s*.97),Y.rubber,[-1,0,0])}for(let S=m?2:0;S<y;S++){const A=(S+1)/y*Math.PI*2;pa(a,[w(r,S,s*.985),w(-i,S,s*.985),w(-i,S+1,s*.985),w(r,S+1,s*.985)],Y.rubber,[0,Math.sin(A),Math.cos(A)])}return pa(a,C(r*(b?1.02:.96),n),M),a}const l=22;((m,b,y=.3)=>{const w=a.count;a.grid(m.map(([C,M])=>Array.from({length:l},(S,A)=>{const B=A/l*Math.PI*2;return[C,Math.sin(B)*M,Math.cos(B)*M]})),b,{closed:!0}),yc(a,w),a.smooth(w,a.count,y)})([[-r,n*1.02],[-r*1.04,s*.86],[-r*.82,s*.985],[0,s],[r*.82,s*.985],[r*1.04,s*.86],[r*.98,n*1.06],[r*.86,n]],Y.rubber,.5);const[f,h,d]=wc[e.wheel]??wc.five,u=e.wheel==="steel",p=u?[.3,.3,.31,0,.5,.5]:Y.alloy,g=a.count;a.grid([[r*.88,n],[r*.8,n*.93],[-r*.2,n*.9]].map(([m,b])=>Array.from({length:l},(y,w)=>{const C=w/l*Math.PI*2;return[m,Math.sin(C)*b,Math.cos(C)*b]})),p,{closed:!0}),yc(a,g,!0),a.smooth(g,a.count,.2),A0(a,-r*.1,n*.92,14,Y.dark),A0(a,r*.1,n*.5,12,[.2,.2,.21,0,.4,.8]);const v=Math.PI*2/f;for(let m=0;m<f;m++){const b=m*v,y=(A,B,E)=>[E,Math.sin(b+B)*A,Math.cos(b+B)*A],w=h*v/2,C=d*v/2,M=[y(n*.16,-w*1.8,r*.72),y(n*.16,w*1.8,r*.72),y(n*.94,C,r*.84),y(n*.94,-C,r*.84)],S=[y(n*.16,-w*1.8,r*.35),y(n*.16,w*1.8,r*.35),y(n*.94,C*1.1,r*.5),y(n*.94,-C*1.1,r*.5)];pa(a,M,p),pa(a,[M[1],S[1],S[2],M[2]],p,[0,Math.sin(b+v/2),Math.cos(b+v/2)]),pa(a,[M[3],S[3],S[0],M[0]],p,[0,Math.sin(b-v/2),Math.cos(b-v/2)])}return A0(a,r*.76,n*.2,10,u?Y.dark:Y.gloss),a}function pa(e,t,o,a=[1,0,0]){const[s,r,n]=t,i=r.map((f,h)=>f-s[h]),l=n.map((f,h)=>f-s[h]),c=[i[1]*l[2]-i[2]*l[1],i[2]*l[0]-i[0]*l[2],i[0]*l[1]-i[1]*l[0]];e.face(c[0]*a[0]+c[1]*a[1]+c[2]*a[2]<0?t.toReversed():t,o)}function A0(e,t,o,a,s){pa(e,Array.from({length:a},(r,n)=>[t,Math.sin(n/a*Math.PI*2)*o,Math.cos(n/a*Math.PI*2)*o]),s)}function yc(e,t,o=!1){for(let a=0;a<e.i.length;a+=3)if(e.i[a]>=t){const[s,r,n]=[e.i[a]*3,e.i[a+1]*3,e.i[a+2]*3],i=e.p,l=i[r]-i[s],c=i[r+1]-i[s+1],f=i[r+2]-i[s+2],h=i[n]-i[s],d=i[n+1]-i[s+1],u=i[n+2]-i[s+2],p=c*u-f*d,g=f*h-l*u,v=l*d-c*h,m=(i[s]+i[r]+i[n])/3,b=(i[s+1]+i[r+1]+i[n+1])/3,y=(i[s+2]+i[r+2]+i[n+2])/3,w=Math.hypot(b,y),C=(g*b+v*y)/Math.max(w,1e-6)+p*Math.sign(m)*.5*(Math.abs(p)>Math.hypot(g,v)?2:0);(o?C>0:C<0)&&([e.i[a+1],e.i[a+2]]=[e.i[a+2],e.i[a+1]])}}const ro=e=>({edge:.075,bow:.12,crown:.035,clear:.19,tumble:.7,beltIn:.955,roofIn:.09,cladding:0,roofRails:!1,taper:[.15,.75,.12,.7],sill:.1,plates:!0,seats:2,grille:"bars",livery:null,doors:2,...e,end:e.end??e.cargo?.[0]??e.rear,tall:e.cargo?Math.max(e.cargo[3],e.height):e.height}),Ao={sedan:ro({length:4.86,width:1.84,height:1.45,front:2.37,rear:-2.49,axles:[1.41,-1.41],radius:.335,track:1.59,mass:1520,wheel:"five",top:[[-2.49,.78],[-2.46,.95],[-2.38,1.03],[-2.2,1.065],[-1.96,1.075],[-1,1.37],[-.7,1.425],[-.2,1.45],[.15,1.437],[.4,1.395],[1.26,1],[1.36,.975],[1.75,.93],[2.1,.865],[2.27,.8],[2.34,.72],[2.37,.6]],belt:[[-2.49,.8],[-2,.985],[-1.2,.975],[0,.945],[1.2,.925],[2,.84],[2.37,.6]],screen:[1.22,.42],back:[-1.02,-1.9],panes:[[-1.3,-.16],[-.07,.98]],rearCut:.1,light:[.62,.72],tail:[.8,.93],glass:[1.22,.42,-.95,-1.9]}),hatch:ro({length:4.15,width:1.78,height:1.45,front:2.1,rear:-2.05,axles:[1.3,-1.32],radius:.325,track:1.54,mass:1290,wheel:"multi",grille:"mesh",top:[[-2.05,.88],[-2.03,1.02],[-1.95,1.1],[-1.62,1.34],[-1.42,1.41],[-1,1.44],[-.4,1.45],[.1,1.44],[.38,1.4],[1.12,.98],[1.22,.95],[1.55,.91],[1.85,.85],[2,.78],[2.07,.7],[2.1,.58]],belt:[[-2.05,.9],[-1.75,1.04],[-1.2,1.02],[-.6,.97],[.2,.94],[1.15,.92],[1.8,.84],[2.1,.58]],screen:[1.1,.4],back:[-1.58,-1.95],panes:[[-1.46,-1.14],[-1.02,-.1],[-.01,.9]],rearCut:.26,light:[.62,.74],tail:[.82,1.04],glass:[1.1,.4,-1.5,-1.95]}),suv:ro({length:4.66,width:1.87,height:1.7,front:2.3,rear:-2.36,axles:[1.36,-1.36],radius:.362,track:1.6,mass:1720,wheel:"five",clear:.23,cladding:.07,roofRails:!0,sill:.16,top:[[-2.36,.95],[-2.34,1.1],[-2.28,1.2],[-1.98,1.56],[-1.82,1.635],[-1.3,1.685],[-.5,1.7],[.2,1.685],[.46,1.64],[1.24,1.12],[1.34,1.09],[1.7,1.05],[2,.99],[2.18,.92],[2.26,.83],[2.3,.7]],belt:[[-2.36,.94],[-2.1,1.13],[-.8,1.09],[.2,1.065],[1.2,1.045],[1.9,.95],[2.3,.7]],screen:[1.2,.49],back:[-1.95,-2.26],panes:[[-1.86,-1.26],[-1.17,-.2],[-.1,.96]],rearCut:.18,light:[.75,.87],tail:[.9,1.09],glass:[1.2,.49,-1.85,-2.26]}),pickup:ro({length:5.88,width:2.02,height:1.94,front:2.78,rear:-3.1,axles:[1.83,-1.83],radius:.405,track:1.72,mass:2250,wheel:"six",clear:.33,bed:[-3.02,-1.14],tumble:.79,beltIn:.965,taper:[.1,.6,.02,.25],bow:.1,grille:"chrome",sill:.06,cladding:.035,top:[[-3.1,1.12],[-3.085,1.28],[-3,1.31],[-1.15,1.31],[-1.135,1.315],[-1.02,1.83],[-.9,1.9],[-.5,1.935],[.1,1.94],[.55,1.915],[.78,1.86],[1.46,1.33],[1.56,1.295],[2.1,1.265],[2.5,1.21],[2.68,1.12],[2.75,1.02],[2.78,.85]],belt:[[-3.1,1.12],[-2.9,1.27],[-1.1,1.27],[.5,1.24],[1.5,1.22],[2.3,1.14],[2.78,.85]],screen:[1.42,.82],back:[-1.03,-1.13],panes:[[-.93,-.02],[.08,1.16]],rearCut:.03,light:[.87,1.06],tail:[.92,1.24],glass:[1.42,.82,-.9,-1.13]}),van:ro({length:5.55,width:2.02,height:2.12,front:2.62,rear:-2.93,axles:[1.68,-1.62],radius:.35,track:1.73,mass:2150,wheel:"steel",clear:.21,panel:!0,tumble:.87,beltIn:.975,taper:[.16,.7,.02,.3],crown:.045,edge:.11,grille:"mesh",doors:1,top:[[-2.93,1.96],[-2.915,2.05],[-2.85,2.1],[-2.4,2.12],[.3,2.12],[.8,2.1],[1.08,2.03],[2.05,1.21],[2.16,1.16],[2.38,1.06],[2.52,.97],[2.59,.87],[2.62,.72]],belt:[[-2.93,1.18],[-.8,1.19],[.6,1.18],[1.6,1.13],[2.3,1],[2.62,.72]],screen:[2.01,1.12],back:null,panes:[[.42,1.72]],rearCut:0,light:[.78,.95],tail:[.95,1.42],glass:[2.02,1.1,-2.78,-2.88]}),truck:ro({length:7.5,width:2.1,height:2.32,front:3.02,rear:-.1,axles:[2.2,-2.3],radius:.41,track:1.78,mass:4600,wheel:"steel",clear:.36,cargo:[-4.45,.5,2.42,3.28],tumble:.88,beltIn:.97,taper:[.12,.6,0,.1],edge:.1,grille:"chrome",doors:1,top:[[-.1,2.2],[-.07,2.27],[.1,2.31],[.8,2.32],[1.2,2.29],[1.42,2.2],[2.2,1.42],[2.3,1.38],[2.62,1.32],[2.86,1.2],[2.97,1.07],[3.02,.9]],belt:[[-.1,1.36],[.8,1.36],[1.7,1.32],[2.4,1.22],[3.02,.9]],screen:[2.16,1.46],back:null,panes:[[.72,1.92]],rearCut:0,light:[.88,1.06],tail:[.6,.8],glass:[2.18,1.5,.2,.1]}),minivan:ro({length:5.15,width:1.98,height:1.76,front:2.47,rear:-2.68,axles:[1.53,-1.53],radius:.345,track:1.7,mass:2030,wheel:"multi",clear:.18,tumble:.76,taper:[.17,.85,.08,.5],grille:"mesh",seats:3,top:[[-2.68,.95],[-2.66,1.1],[-2.6,1.22],[-2.36,1.6],[-2.22,1.69],[-1.6,1.745],[-.5,1.76],[.2,1.735],[.5,1.68],[1.5,1.08],[1.62,1.04],[1.95,.96],[2.2,.87],[2.36,.78],[2.44,.7],[2.47,.58]],belt:[[-2.68,.94],[-2.4,1.1],[-.8,1.06],[.6,1.03],[1.4,1],[2.1,.85],[2.47,.58]],screen:[1.45,.54],back:[-2.33,-2.58],panes:[[-2.2,-1.28],[-1.18,-.14],[-.04,1.12]],rearCut:.14,light:[.66,.78],tail:[.9,1.12],glass:[1.45,.54,-2.25,-2.58]}),coupe:ro({length:4.74,width:1.9,height:1.37,front:2.3,rear:-2.44,axles:[1.36,-1.36],radius:.345,track:1.62,mass:1640,wheel:"five",clear:.15,tumble:.68,doors:1,grille:"mesh",taper:[.14,.7,.1,.6],top:[[-2.44,.78],[-2.41,.95],[-2.33,1.02],[-2.1,1.04],[-1,1.28],[-.65,1.345],[-.2,1.37],[.1,1.35],[.34,1.3],[1.12,.97],[1.22,.95],[1.7,.915],[2.05,.85],[2.2,.78],[2.27,.7],[2.3,.56]],belt:[[-2.44,.78],[-1.9,.985],[-1,.965],[0,.925],[1.1,.905],[1.9,.83],[2.3,.56]],screen:[1.08,.36],back:[-.96,-2],panes:[[-1.1,-.58],[-.5,.86]],rearCut:.2,light:[.6,.7],tail:[.78,.92],glass:[1.08,.36,-.9,-2]}),police:ro({length:5.05,width:2,height:1.78,front:2.47,rear:-2.58,axles:[1.51,-1.51],radius:.37,track:1.7,mass:2150,wheel:"steel",clear:.22,sill:.12,livery:"police",lightbar:!0,top:[[-2.58,1],[-2.56,1.16],[-2.5,1.26],[-2.2,1.6],[-2.04,1.69],[-1.4,1.76],[-.5,1.78],[.2,1.76],[.48,1.71],[1.36,1.16],[1.46,1.13],[1.85,1.09],[2.15,1.03],[2.34,.95],[2.43,.85],[2.47,.7]],belt:[[-2.58,1],[-2.3,1.16],[-.8,1.12],[.2,1.1],[1.3,1.07],[2,.98],[2.47,.7]],screen:[1.32,.5],back:[-2.17,-2.48],panes:[[-2.06,-1.42],[-1.32,-.26],[-.15,1.04]],rearCut:.18,light:[.78,.9],tail:[.95,1.14],glass:[1.32,.5,-2.07,-2.48]}),ambulance:ro({length:6.9,width:2.1,height:2.2,front:2.95,rear:-.2,axles:[2.1,-2.1],radius:.39,track:1.76,mass:5200,wheel:"steel",clear:.3,cargo:[-3.95,.5,2.36,2.78],tumble:.87,beltIn:.97,taper:[.12,.6,0,.1],edge:.1,grille:"chrome",doors:1,livery:"ambulance",lightbar:!0,box:"ambulance",fixedPaint:[.8,.8,.79],top:[[-.2,2.08],[-.17,2.15],[0,2.19],[.7,2.2],[1.1,2.17],[1.32,2.09],[2.1,1.35],[2.2,1.31],[2.52,1.25],[2.78,1.13],[2.9,1],[2.95,.84]],belt:[[-.2,1.3],[.8,1.3],[1.7,1.25],[2.3,1.15],[2.95,.84]],screen:[2.06,1.36],back:null,panes:[[.62,1.82]],rearCut:0,light:[.83,1],tail:[.6,.8],glass:[2.08,1.4,.1,0]}),bus:ro({length:11.6,width:2.55,height:3.05,front:5.75,rear:-5.85,axles:[2.95,-2.95],radius:.48,track:2.1,mass:12500,wheel:"steel",clear:.34,tumble:.965,beltIn:.995,taper:[.06,.35,.05,.35],bow:.14,edge:.14,crown:.05,grille:"none",doors:0,livery:"bus",fixedPaint:[.72,.73,.74],bus:!0,top:[[-5.85,2.7],[-5.82,2.88],[-5.7,3],[-5.3,3.05],[5.2,3.05],[5.5,3.02],[5.62,2.94],[5.72,1.45],[5.75,.8]],belt:[[-5.85,1.35],[5.7,1.35],[5.75,.8]],screen:[5.72,5.6],back:null,panes:[[-5.3,-4.02],[-3.92,-2.64],[-2.54,-1.26],[-1.16,-.66],[.3,1.5],[1.6,2.88],[4.95,5.5]],rearDoor:[-.56,.2],rearCut:0,light:[.72,.9],tail:[1,1.5],glass:[5.7,5.4,-5.4,-5.6]}),semi:ro({length:7,width:2.5,height:3.78,front:3.85,rear:-.15,axles:[2.55,-2.2],radius:.51,track:2.05,mass:8600,wheel:"six",clear:.42,tractor:!0,sleeper:[-.05,.75],tumble:.9,beltIn:.985,taper:[.15,1.9,0,.08],edge:.16,crown:.07,bow:.22,grille:"chrome",doors:1,hitch:-2,top:[[-.15,3.55],[-.12,3.66],[0,3.73],[.45,3.78],[.95,3.62],[1.2,3.3],[1.4,3.1],[1.58,3.04],[1.68,2.98],[2.12,2.16],[2.24,2.1],[2.9,2],[3.4,1.88],[3.66,1.68],[3.8,1.4],[3.85,1.05]],belt:[[-.15,2.02],[1.3,2.02],[2.1,2],[2.9,1.88],[3.5,1.6],[3.85,1.05]],screen:[2.1,1.72],back:null,panes:[[1.34,2.02]],rearCut:0,light:[1.12,1.36],tail:[.7,.9],glass:[2.1,1.72,.2,.1],end:-3.5,cabFoot:[[-.15,1.13],[1.88,1.13],[1.98,.62],[3.85,.62]]}),trailer:ro({length:13.6,width:2.58,height:4.1,front:8.1,rear:-5.5,axles:[.65,-.65],radius:.5,track:2.05,mass:11e3,wheel:"steel",clear:1.1,trailer:!0,kingpin:7,fixedPaint:[.78,.79,.8],light:[1,1.1],tail:[.95,1.15],top:[[-5.5,4.1],[8.1,4.1]],belt:[[-5.5,1.2],[8.1,1.2]],screen:[0,0],back:null,panes:[],glass:[0,0,0,0]}),rig:ro({length:7.4,width:2.45,height:3.5,front:4.05,rear:-.15,axles:[2.7,-2.2],radius:.51,track:2.05,mass:8900,wheel:"six",clear:.45,tractor:!0,classic:!0,sleeper:[-.05,.6],hood:[1.86,.66],tumble:.975,beltIn:.99,taper:[.02,.3,0,.05],edge:.08,crown:.025,bow:.03,grille:"chrome",doors:1,hitch:-2,top:[[-.15,3.42],[-.12,3.49],[0,3.5],[.62,3.5],[.7,3.42],[.76,3.12],[.84,3.07],[1.5,3.07],[1.58,3.04],[1.7,2.32],[1.8,2.24],[3.86,2.16],[3.98,2.1],[4.03,2],[4.05,1.86]],belt:[[-.15,2.12],[1.6,2.12],[1.8,2.06],[3.9,2.02],[4.05,1.84]],screen:[1.72,1.6],back:null,panes:[[.92,1.62]],rearCut:0,light:[1.2,1.42],tail:[.7,.9],glass:[1.72,1.6,.2,.1],end:-3.5,cabFoot:[[-.15,1.16],[1.82,1.16],[1.9,.66],[4.05,.66]]})},tn=Object.keys(Ao);tn.filter(e=>!Ao[e].trailer);function sn(e,t,o=.5){if(t<=e[0][0])return e[0][1];for(let a=1;a<e.length;a++)if(t<=e[a][0]){const[s,r]=e[a-1],[n,i]=e[a],l=(t-s)/(n-s),c=a>1?(i-e[a-2][1])/(n-e[a-2][0])*(n-s):i-r,f=a<e.length-1?(e[a+1][1]-r)/(e[a+1][0]-s)*(n-s):i-r,h=c*o+(i-r)*(1-o),d=f*o+(i-r)*(1-o),u=l*l,p=u*l;return r*(2*p-3*u+1)+h*(p-2*u+l)+i*(-2*p+3*u)+d*(p-u)}return e.at(-1)[1]}function Ii(e){const t=e.width/2,{front:o,rear:a,clear:s}=e,[r,n,i,l]=e.taper,c=p=>{const g=o-p,v=p-a,m=(w,C,M)=>w<C?M*Math.pow(1-Math.max(0,w)/C,2.5):0,b=w=>w<.07?.05*(1-Math.sqrt(Math.max(0,1-(1-Math.max(0,w)/.07)**2))):0;let y=t*(1-m(g,n,r)-m(v,l,i))-b(g)-b(v);if(e.hood&&p>e.hood[0]){const w=Math.min(1,(p-e.hood[0])/.18);y=Math.min(y,y+(e.hood[1]-y)*w*w*(3-2*w))}return{w:y,lift:b(g)+b(v)+m(g,.55,.1)+m(v,.5,.09)}},f=p=>sn(e.top,p),h=p=>Math.min(sn(e.belt,p),f(p)-.055),d=e.height;return{half:t,ends:c,top:f,belt:h,wide:(p,g)=>{const{w:v}=c(p),m=sn(e.belt,p),b=Math.max(0,(g-m)/Math.max(.3,d-m));return v*(e.beltIn-(e.beltIn-e.tumble)*Math.pow(b,1.2))},edge:e.edge}}const ea=384,Ug={seamA:0,seamB:1,glass:2,trim:3,lamp:4,amber:5,bright:6,second:7},xs=.05,af=[[2,2,382,128],[2,134,382,204],[2,210,188,382],[196,210,382,382]];function sf(e){const t=e.rear-xs,o=e.front+xs,a=e.height+xs,s=e.width/2+xs,r=[[t,0,o,a],[t,-xs,o,s],[-xs,0,s,a],[-xs,0,s,a]];return{reach:Math.max(.04,(o-t)/380*2.6),range:r}}function Gg(e,t,o,a,s,r){const[n,i,l,c]=e.range[t],[f,h,d,u]=af[t],p=t<2?o:s,g=t===1?s:a;return r[0]=(f+(p-n)/(l-n)*(d-f))/ea,r[1]=(h+(g-i)/(c-i)*(u-h))/ea,r}function bt(e,t,o=3){const a=[],s=e.length;return e.forEach((r,n)=>{const i=e[(n+s-1)%s],l=e[(n+1)%s],c=Math.hypot(i[0]-r[0],i[1]-r[1]),f=Math.hypot(l[0]-r[0],l[1]-r[1]),h=Math.min(typeof t=="number"?t:t[n],c*.48,f*.48);if(h<.002){a.push(r);return}const d=[r[0]+(i[0]-r[0])/c*h,r[1]+(i[1]-r[1])/c*h],u=[r[0]+(l[0]-r[0])/f*h,r[1]+(l[1]-r[1])/f*h];for(let p=0;p<=o;p++){const g=p/o,v=1-g;a.push([d[0]*v*v+r[0]*2*v*g+u[0]*g*g,d[1]*v*v+r[1]*2*v*g+u[1]*g*g])}}),a}function Wg(e){const t=sf(e),o=t.reach,a=new Uint8Array(ea*ea*8),s={side:0,top:1,front:2,rear:3};function r(i,l,c){const f=typeof c[0][0]=="number"?[c]:c,h=f.flat(),d=s[i],[u,p,g,v]=t.range[d],[m,b,y,w]=af[d],C=(g-u)/(y-m),M=(v-p)/(w-b),S=h.length;let A=1/0,B=1/0,E=-1/0,L=-1/0;for(const[ne,Ee]of h)A=Math.min(A,ne),B=Math.min(B,Ee),E=Math.max(E,ne),L=Math.max(L,Ee);const N=Math.max(m-2,Math.floor(m+(A-o-u)/C)),z=Math.min(y+1,Math.ceil(m+(E+o-u)/C)),R=Math.max(b-2,Math.floor(b+(B-o-p)/M)),I=Math.min(w+1,Math.ceil(b+(L+o-p)/M)),D=l>3?ea*ea*4:0,T=l&3,W=new Float64Array(S),O=new Float64Array(S),U=new Float64Array(S),J=new Float64Array(S),q=new Float64Array(S),te=new Int32Array(S);let ge=0;for(const ne of f)ne.forEach((Ee,ie)=>{W[ge+ie]=Ee[0],O[ge+ie]=Ee[1],te[ge+ie]=ge+(ie+ne.length-1)%ne.length}),ge+=ne.length;for(let ne=0;ne<S;ne++){const Ee=te[ne];U[ne]=W[Ee]-W[ne],J[ne]=O[Ee]-O[ne],q[ne]=1/(U[ne]*U[ne]+J[ne]*J[ne]||1e-12)}for(let ne=R;ne<=I;ne++){const Ee=p+(ne+.5-b)*M;for(let ie=N;ie<=z;ie++){const we=u+(ie+.5-m)*C;let Et=!1,De=1/0;for(let ee=0;ee<S;ee++){const ue=te[ee],de=W[ee],Fe=O[ee],Tt=U[ee],Ut=J[ee],Ke=we-de,ia=Ee-Fe;let po=(Ke*Tt+ia*Ut)*q[ee];po=po<0?0:po>1?1:po;const Ir=Ke-Tt*po,Pr=ia-Ut*po,kt=Ir*Ir+Pr*Pr;kt<De&&(De=kt),Fe>Ee!=O[ue]>Ee&&we<Tt*(Ee-Fe)/Ut+de&&(Et=!Et)}const ve=Math.sqrt(De)*(Et?1:-1),X=D+(ne*ea+ie)*4+T,re=Math.max(1,Math.min(255,Math.round(128+ve/o*127)));(l<2?!a[X]||Math.abs(re-128)<Math.abs(a[X]-128)||Et&&a[X]<128:re>a[X])&&(a[X]=re)}}}return{data:a,layout:t,add:(i,l,c)=>{const f=Ug[l];if(r(i,f,c),i!=="side"){const h=i==="top"?([d,u])=>[d,-u]:([d,u])=>[-d,u];r(i,f,typeof c[0][0]=="number"?c.map(h):c.map(d=>d.map(h)))}}}}const Ac=(e,t,o,a,s,r,n,i,l)=>e.box(t,o,a,s,r,n,i,l);function M0(e,t,o,a,s){for(let r=1;r<t.length;r++){const n=t[r-1],i=t[r],l=[i[0]-n[0],i[1]-n[1],i[2]-n[2]],c=Math.hypot(...l)||1,f=l.map(v=>v/c);let h=[f[1]*n[4]-f[2]*n[4]*0,0,0];const d=n.slice(3,6);h=[f[1]*d[2]-f[2]*d[1],f[2]*d[0]-f[0]*d[2],f[0]*d[1]-f[1]*d[0]].map(v=>v*o/2);const u=(v,m,b)=>[v[0]+h[0]*m+d[0]*b,v[1]+h[1]*m+d[1]*b,v[2]+h[2]*m+d[2]*b],p=[u(n,1,0),u(n,-1,0),u(n,-1,a),u(n,1,a)],g=[u(i,1,0),u(i,-1,0),u(i,-1,a),u(i,1,a)];for(const[v,m]of[[0,1],[1,2],[2,3],[3,0]])Ga(e,[p[v],p[m],g[m],g[v]],s,[p[0],p[2],g[0],g[2]]);r===1&&Ga(e,p,s,[g[0],g[2]]),r===t.length-1&&Ga(e,g,s,[p[0],p[2]])}}function Ga(e,t,o,a,s=0){const r=p=>[0,1,2].map(g=>p.reduce((v,m)=>v+m[g],0)/p.length),n=r(t),i=r([...a,...t]),[l,c,f]=t,h=c.map((p,g)=>p-l[g]),d=f.map((p,g)=>p-l[g]),u=[h[1]*d[2]-h[2]*d[1],h[2]*d[0]-h[0]*d[2],h[0]*d[1]-h[1]*d[0]];e.face(u[0]*(n[0]-i[0])+u[1]*(n[1]-i[1])+u[2]*(n[2]-i[2])<0?t.toReversed():t,o,s)}function di(e,[t,o,a],[s,r,n],i,{n:l=10,rows:c=5,power:f=.6,back:h=1}={}){const d=e.count,u=Math.sign,p=(v,m)=>u(v)*Math.pow(Math.abs(v),m),g=[];for(let v=0;v<=c;v++){const m=-Math.PI/2+Math.PI*v/c,b=[];for(let y=0;y<l;y++){const w=y/l*Math.PI*2,C=Math.cos(m);b.push([t+p(Math.cos(w),f)*p(C,f)*s,o+p(Math.sin(m),f)*r,a+p(Math.sin(w),f)*p(C,f)*n*(Math.sin(w)<0?h:1)])}g.push(b)}e.grid(g,i,{closed:!0});for(let v=0;v<e.i.length;v+=3)if(e.i[v]>=d){const m=e.p,[b,y,w]=[e.i[v]*3,e.i[v+1]*3,e.i[v+2]*3],C=[0,1,2].map(A=>m[y+A]-m[b+A]),M=[0,1,2].map(A=>m[w+A]-m[b+A]),S=[0,1,2].map(A=>(m[b+A]+m[y+A]+m[w+A])/3-[t,o,a][A]);(C[1]*M[2]-C[2]*M[1])*S[0]+(C[2]*M[0]-C[0]*M[2])*S[1]+(C[0]*M[1]-C[1]*M[0])*S[2]<0&&([e.i[v+1],e.i[v+2]]=[e.i[v+2],e.i[v+1]])}e.smooth(d,e.count,.2)}const Mc=(e,t,o,a)=>{const n=(l,c,f)=>[l,c,o+a*f],i=(l,c,f,h,d,u)=>e.face(a>0?[n(l,c,d),n(f,c,d),n(f,h,d),n(l,h,d)]:[n(f,c,d),n(l,c,d),n(l,h,d),n(f,h,d)],u);i(-.152,t-.076,.152,t+.076,.004,Y.plate),i(-.152*.82,t-.076*.42,.152*.82,t+.076*.5,.006,[.06,.1,.22,0,.5,0]),i(-.152*.6,t+.076*.66,.152*.6,t+.076*.86,.006,[.3,.05,.06,0,.5,0])};function Qg(e,t,o,a){const s=a==="near",r=a==="low",{half:n,top:i,belt:l,wide:c}=o,{front:f,rear:h,clear:d,screen:[u]}=t,p=(w,C,M=0)=>{const S=(R,I)=>{const D=i(I),T=Math.max(.1,c(I,D-o.edge)-o.edge);return D-t.crown*Math.min(1.2,(R/T)**2)},A=R=>R-t.bow*(w/n)**2*Math.max(0,1-(f-R)/1.5),E=(S(w,C+.02)-S(w,C-.02))/.04,L=(S(w+.02,C)-S(w-.02,C))/(2*.02),N=Math.hypot(1,L,E),z=[-L/N,1/N,-E/N];return[w+z[0]*M,S(w,C)+z[1]*M,A(C)+z[2]*M,...z]};if(Vg(e,t,o,a),t.lightbar&&jg(e,t,i,r),t.bus){Xg(e,t,s);return}if(t.livery==="police"&&!r){for(const w of[-.32,.32])e.box(w-.03,d+.12,f-.02,w+.03,d+.62,f+.07,Y.black);e.box(-.5,d+.28,f+.02,.5,d+.34,f+.08,Y.black),e.box(-.5,d+.5,f+.02,.5,d+.56,f+.08,Y.black)}if(!t.tractor&&!r&&(Mc(e,d+.24,f+.004,1),t.cargo||Mc(e,t.bed?t.tail[0]-.24:t.panel?d+.51:Math.max(d+.32,t.tail[0]-.15)+.06,h-.006,-1)),!s)return;const g=(i(u-.3)-i(u))/.3,v=Math.min(.16,.4/(1+g*g));for(const[w,C,M]of[[n*.12,n*.55,n*.06],[-n*.5,-n*.02,-n*.52]]){const S=A=>u+.03-v*A;M0(e,[p(w,u+.035,.012),p((w+C)/2,S(.5),.026),p(C*.75+w*.25,S(.72),.03)],.016,.01,Y.black),M0(e,[0,.25,.5,.75,1].map(A=>p(M+(C-M)*A,S(.62+.3*A),.012)),.014,.014,Y.black)}const{panes:m}=t,b=w=>{const C=l(w)-.085,M=o.ends(w).w*.99;for(const S of[1,-1])di(e,[S*(M+.004),C,w],[.02,.017,.1],t.livery==="police"||t.panel||t.cargo||t.tractor?Y.black:Y.paint,{n:8,rows:4,power:.7})};if(m.length&&b(m.at(-1)[0]+.06+(t.panel||t.cargo||t.tractor?-.02:0)),m.length>1&&t.doors===2&&b(m.at(-2)[0]+(m.length>2?.08:.22)),t.roofRails)for(const w of[1,-1]){const C=n*t.tumble*.9,M=t.back[0]+.25,S=t.screen[1]-.2;M0(e,[M,M+.12,(M+S)/2,S-.12,S].map((A,B,E)=>p(w*C,A,B===0||B===E.length-1?0:.045)),.028,.022,Y.dark)}if(!t.cargo&&!t.tractor&&t.back&&!t.lightbar){const w=p(0,t.back[0]+.16),C=w[1]-.006,M=w[2];Ga(e,[[-.018,C,M-.1],[0,C+.055,M-.1],[0,C,M+.09]],Y.gloss,[[.02,C,M]]),Ga(e,[[.018,C,M-.1],[0,C,M+.09],[0,C+.055,M-.1]],Y.gloss,[[-.02,C,M]]),Ga(e,[[-.018,C,M-.1],[.018,C,M-.1],[0,C+.055,M-.1]],Y.gloss,[[0,C,M]])}const y=(t.light[0]+t.light[1])/2-.01;di(e,[0,y,f+.004],[.055,.034,.014],Y.chrome,{n:12,rows:4,power:.9}),t.back&&!t.bed&&di(e,[0,(t.tail[0]+t.tail[1])/2+.02,h-.005],[.045,.03,.012],Y.chrome,{n:12,rows:4,power:.9}),!t.panel&&!t.cargo&&!t.tractor&&e.box(n*.52,d+0,h+0,n*.66,d+.055,h+.2,Y.dark),t.bed&&(e.box(-n*.9,d+.03,h-.1,n*.9,d+.19,h+.06,Y.chrome),e.box(-.2,d+.02,h-.11,.2,d+.2,h-.09,Y.black),e.box(-.17,t.height*.64,h-.004,.17,t.height*.64+.05,h+.02,Y.black))}function Vg(e,t,o,a){if(t.bus||t.trailer||a==="low")return;const s=(t.panes.at(-1)?.[1]??1)-.12,r=o.belt(s)+.1,n=o.wide(s,r),i=t.tractor?1.9:t.bed||t.panel||t.cargo?1.35:1,l=a==="near";for(const c of[1,-1]){const f=c*(n+.115*i),h=r+.035*i,d=t.tractor||t.panel||t.cargo?1.5:1;if(!l){e.box(Math.min(c*n-c*.03,f+c*.095*i),h-.06*i*d,s-.045,Math.max(c*n-c*.03,f+c*.095*i),h+.06*i*d,s+.06,t.panel||t.tractor?Y.black:Y.paint);continue}di(e,[f,h,s],[.1*i,.066*i*d,.085],t.panel||t.cargo||t.tractor?Y.black:Y.paint,{n:12,rows:6,power:.55,back:.35}),e.box(Math.min(c*(n-.05),c*(n+.07)),h-.05,s-.015,Math.max(c*(n-.05),c*(n+.07)),h-.015,s+.045,Y.black);const u=.052*i*d,p=.08*i;e.face([[f-p,h-u,s-.034],[f-p,h+u,s-.034],[f+p,h+u,s-.034],[f+p,h-u,s-.034]],Y.chrome)}}function jg(e,t,o,a){const s=t.livery==="police"?-.1:t.screen[1]-.25,r=o(s)-.01,n=t.width*.3;if(e.box(-n,r+.03,s-.14,n,r+.1,s+.14,Y.black),!a)for(const i of[1,-1])e.box(i*n*.8-.03,r-.02,s-.06,i*n*.8+.03,r+.04,s+.06,Y.black);Ac(e,n*.12,r+.045,s-.15,n+.02,r+.11,s+.15,[.02,.04,.5,0,.15,.05],fo.beaconA),Ac(e,-n-.02,r+.045,s-.15,-n*.12,r+.11,s+.15,[.5,.01,.015,0,.15,.05],fo.beaconB)}function qg(e,t,o){const a=o==="near",[s,r,n,i]=t.cargo,l=t.box==="ambulance",c=l?.5:1.02,f=n/2,h=a?.03:0,d=Y.boxWhite,u=[.5,.03,.03,0,.45,.05];e.box(-f,c,s,f,i,r,d);const p=t.axles[1],g=t.radius+.09;if(l)for(const v of[1,-1]){const m=(b,y,w,C,M,S=0,A=.004)=>e.face(v>0?[[f+A,y,w],[f+A,y,b],[f+A,C,b],[f+A,C,w]]:[[-f-A,y,b],[-f-A,y,w],[-f-A,C,w],[-f-A,C,b]],M,S);if(m(s+.02,1.05,r-.02,1.32,u),m(p-g,.5,p+g,g*1.6,Y.under,0,.006),a){m(r-1.05,.6,r-.35,i-.5,[.7,.7,.7,0,.35,.1],0,.005),m(r-.95,1.6,r-.45,i-.62,Y.glass,0,.008),m(s+.3,1.7,s+1.5,1.95,[.12,.2,.45,0,.4,0],0,.006);for(const b of[s+.25,r-.25])m(b-.12,i-.26,b+.12,i-.14,[.5,.01,.015,0,.15,.05],fo.beaconB,.02)}}if(!l&&a){for(const v of[-f,f])for(const m of[s,r])e.box(v-h,c,m-h,v+h,i+h*.6,m+h,Y.alloy);for(const v of[s,r])e.box(-f-h,i-h,v-h,f+h,i+h,v+h,Y.alloy);for(const v of[-f,f])e.box(v-h,i-h,s,v+h,i+h,r,Y.alloy),e.box(v-h,c-h,s,v+h,c+h,r,Y.alloy);for(let v=1;v<9;v++){const m=c+(i-c)*v/9;e.box(-f+.06,m-.006,s-.012,f-.06,m+.006,s,Y.alloy,0,"Z")}for(const v of[-1,1])for(let m=0;m<3;m++)e.box(v*f-(v>0?0:.012),c+.02,s+.3+m*1.4,v*f+(v>0?.012:0),c+.08,s+.42+m*1.4,Y.amber,fo.marker)}if(b1(e,f,l?.78:c-.15,s,o),a&&l){e.face([[-.02,.7,s-.004],[-f+.15,.7,s-.004],[-f+.15,i-.35,s-.004],[-.02,i-.35,s-.004]],[.7,.7,.7,0,.35,.1]),e.face([[f-.15,.7,s-.004],[.02,.7,s-.004],[.02,i-.35,s-.004],[f-.15,i-.35,s-.004]],[.7,.7,.7,0,.35,.1]);for(const v of[1,-1])e.face([[v>0?.75:-.25,1.7,s-.008],[v>0?.25:-.75,1.7,s-.008],[v>0?.25:-.75,2.25,s-.008],[v>0?.75:-.25,2.25,s-.008]],Y.glass)}if(l&&e.box(-f,.42,s-.28,f,.5,s,Y.alloy),e.box(-f*.5,.62,s+.05,f*.5,c,r+.1,Y.under),!l){e.box(-f*.95,.5,s-.1,f*.95,.6,s,Y.black);for(const v of[-1,1])e.box(v*f*.62-.16,.5,-1.5,v*f*.62+.16,.95,-.6,Y.under)}}function b1(e,t,o,a,s){for(const r of[-1,1]){const n=(i,l,c,f,h,d,u)=>e.face([[l,c,a-u],[i,c,a-u],[i,f,a-u],[l,f,a-u]],h,d);n(r*(t-.18)-.12,r*(t-.18)+.12,o-.06,o+.08,Y.red,fo.tail,.012),s==="near"&&(n(r*(t-.44)-.1,r*(t-.44)+.1,o-.05,o+.06,Y.amber,r>0?fo.left:fo.right,.012),n(r*(t-.66)-.06,r*(t-.66)+.06,o-.05,o+.06,Y.white,fo.reverse,.012))}}function Sc(e,t,o,a,s,r,n,i=12){const l=f=>Array.from({length:i+1},(h,d)=>{const u=d/i*Math.PI*2;return[t+Math.cos(u)*r,o+Math.sin(u)*r,f]}),c=e.grid([l(a),l(s)],n);e.smooth(c,e.count,.6);for(const[f,h]of[[a,-1],[s,1]]){const d=l(f).slice(0,i);e.face(h>0?d:d.toReversed(),n)}}function S0(e,t,o,a,s,r,n,i,l,c){for(let f=0;f<l;f++){const h=n+(i-n)*f/l,d=n+(i-n)*(f+1)/l,u=[[t,s+Math.sin(h)*r,a+Math.cos(h)*r],[o,s+Math.sin(h)*r,a+Math.cos(h)*r],[o,s+Math.sin(d)*r,a+Math.cos(d)*r],[t,s+Math.sin(d)*r,a+Math.cos(d)*r]];Ga(e,u,c,[[(t+o)/2,s,a]]),Ga(e,u,c,[[(t+o)/2,s+Math.sin((h+d)/2)*r*3,a+Math.cos((h+d)/2)*r*3]])}}function Yg(e,t,o){const a=o==="near",s=o==="low",r=t.end,n=t.axles[1],i=t.radius,l=Ii(t),c=a?8:4;for(const h of[1,-1])e.box(h*.43-.05,.72,r+.05,h*.43+.05,.98,t.axles[0]-.7,Y.under);e.box(-.6,.62,r+.05,.6,.92,r+.15,Y.black);const f=Math.max(l.top(t.rear)+.35,3.7);for(const h of[1,-1])e.box(h*1.08-.08,1,t.rear-.26,h*1.08+.08,f,t.rear-.1,Y.chrome);if(s)e.box(-1.15,.42,t.front-.3,1.15,.86,t.front+.07,Y.chrome);else{e.box(-.45,1.04,t.hitch-.38,.45,1.12,t.hitch+.42,Y.dark),e.box(-.12,1.041,t.hitch-.4,.12,1.121,t.hitch-.05,Y.under);for(const h of[1,-1])e.box(h*.36-.05,.96,t.hitch-.3,h*.36+.05,1.05,t.hitch+.3,Y.black);for(const h of[1,-1]){if(Sc(e,h*.9,.8,.02,1.38,.3,Y.chrome,a?16:8),a)for(const d of[.25,1.15])Sc(e,h*.9,.8,d,d+.06,.312,Y.black,16);for(const d of[.55,.86])e.box(h>0?.95:-1.22,d-.03,1.5,h>0?1.22:-.95,d+.03,1.86,Y.alloy);e.box(h>0?.9:-1,.5,1.48,h>0?1:-.9,1.12,1.52,Y.black);for(const d of[n+.65,n-.65])S0(e,h>0?.72:-1.24,h>0?1.24:-.72,d,i,i+.07,Math.PI*.12,Math.PI*.88,a?6:3,Y.black);e.face(h>0?[[.74,.22,r+.12],[1.22,.22,r+.12],[1.22,.98,r+.12],[.74,.98,r+.12]]:[[-.74,.22,r+.12],[-.74,.98,r+.12],[-1.22,.98,r+.12],[-1.22,.22,r+.12]],Y.rubber),e.face(h>0?[[.74,.22,r+.12],[.74,.98,r+.12],[1.22,.98,r+.12],[1.22,.22,r+.12]]:[[-.74,.22,r+.12],[-1.22,.22,r+.12],[-1.22,.98,r+.12],[-.74,.98,r+.12]],Y.rubber),e.box(h>0?.74:-1.22,.95,r+.1,h>0?1.22:-.74,1,r+.25,Y.dark),a&&e.box(h*1.08-.09,f-.04,t.rear-.27,h*1.08+.09,f,t.rear-.09,Y.dark)}if(t.classic)for(const h of[1,-1]){const d=t.axles[0],u=h>0?t.hood[1]-.03:-1.25,p=h>0?1.25:-t.hood[1]+.03;S0(e,u,p,d,i,i+.13,Math.PI*.04,Math.PI*.96,c,Y.paint),S0(e,u,p,d,i,i+.19,Math.PI*.04,Math.PI*.96,c,Y.paint);for(let g=0;g<c;g++){const v=Math.PI*(.04+.92*g/c),m=Math.PI*(.04+.92*(g+1)/c),b=h*1.25,y=(w,C)=>[b,i+Math.sin(w)*C,d+Math.cos(w)*C];Ga(e,[y(v,i+.13),y(m,i+.13),y(m,i+.19),y(v,i+.19)],Y.paint,[[0,i,d]])}e.box(h>0?.82:-1.12,1.12,d+.5,h>0?1.12:-.82,1.36,d+.66,Y.lamp,fo.head),e.box(h>0?.86:-1.08,1.15,d+.4,h>0?1.08:-.86,1.33,d+.5,Y.chrome),e.box(h>0?1.05:-1.15,1,d+.42,h>0?1.15:-1.05,1.06,d+.52,Y.amber,h>0?fo.left:fo.right)}t.classic&&e.box(-1.12,l.top(1.6)-.05,1.58,1.12,l.top(1.6)+.01,1.86,Y.paint),e.box(-1.15,.42,t.front-.3,1.15,.86,t.front+.07,Y.chrome)}if(b1(e,1.05,.84,r+.15,o),a){const h=t.classic?1.7:.55,d=l.top(h)+(t.classic?.02:-.02);for(let u=-2;u<=2;u++)e.box(u*.3-.04,d,h-.05,u*.3+.04,d+.06,h+.05,Y.amber,fo.marker)}}function Kg(e,t,o){const a=o==="near",s=o==="low",r=t.width/2,{rear:n,front:i,height:l}=t,c=1.12,f=[1,1,1,1,.45,.08];e.box(-r,c,n,r,l,i,f),e.box(-r*.94,.94,n+.1,r*.94,c,i-.1,Y.under);for(const h of[1,-1])e.box(h*.5-.08,.7,n+.4,h*.5+.08,.98,t.axles[0]+1.2,Y.under);if(!s){for(const d of[1,-1]){e.box(d*r-.03,c-.03,n,d*r+.03,c+.12,i,Y.alloy),e.box(d*r-.03,l-.1,n,d*r+.03,l+.03*.5,i,Y.alloy);for(const u of[n,i])e.box(d*r-.03,c,u-.03,d*r+.03,l,u+.03,Y.alloy);if(e.box(d*.75-.07,.3,4.6,d*.75+.07,1,4.74,Y.dark),e.box(d*.75-.14,.24,4.52,d*.75+.14,.3,4.82,Y.dark),e.box(d*(r-.06)-.015,.35,1.6,d*(r-.06)+.015,c,4.3,[.5,.5,.5,1,.5,.1]),a)for(let u=n+1.2;u<i-.5;u+=1.2)e.box(d*r-(d>0?0:.008),c+.14,u-.02,d*r+(d>0?.008:0),l-.12,u+.02,[.9,.9,.9,1,.45,.1]);for(let u=n+.1;u<i;u+=3.3)e.box(d*r-(d>0?0:.04),c+.02,u,d*r+(d>0?.04:0),c+.08,u+.1,u>i-1?Y.amber:Y.red,fo.marker)}e.box(-.012,c+.1,n-.02,.012,l-.1,n,Y.black);for(const d of[-.75,-.35,.35,.75])e.box(d-.02,c+.1,n-.045,d+.02,l-.1,n-.015,Y.alloy);e.box(-1.15,.45,n,1.15,.56,n+.08,Y.chrome);for(const d of[1,-1])e.box(d*.6-.04,.5,n+.02,d*.6+.04,1,n+.08,Y.dark)}b1(e,r,1.02,n,o)}function Xg(e,t,o){const{front:a,rear:s,height:r,width:n}=t,i=n/2;e.box(-i*.6,r-.02,-4.2,i*.6,r+.16,-1.4,Y.boxWhite),e.box(-i*.5,r-.02,1.6,i*.5,r+.1,3,Y.boxWhite),e.box(-i*.96,t.clear-.04,a-.1,i*.96,t.clear+.24,a+.07,Y.black),e.box(-i*.96,t.clear-.04,s-.07,i*.96,t.clear+.24,s+.1,Y.black);for(const l of[1,-1])e.box(l>0?i-.02:-i-.22,2.35,a-.25,l>0?i+.22:-i+.02,2.4,a-.2,Y.black),e.box(l>0?i+.12:-i-.3,1.9,a-.27,l>0?i+.3:-i-.12,2.4,a-.18,Y.black),o&&e.box(l*.5-.05,r-.005,a-.75,l*.5+.05,r+.05,a-.65,Y.amber,fo.marker)}function rf(e,t="near"){const o=Ao[e],a=t==="near",s=t==="far",r=t==="low"||s,n=new Ai;if(s&&(t="low"),o.trailer)Kg(n,o,t);else{Zg(n,o,a,r,s);const i=Ii(o);Qg(n,o,i,t),o.cargo&&qg(n,o,t),o.tractor&&Yg(n,o,t)}if(!a)for(const[i,l,c,f]of nf(o))for(const h of[1,-1])n.append(of({...o,radius:l},s&&!o.tractor&&!o.trailer?"least":r?"low":"far",f?1.9:1),[h*i,l,c],h<0);return n}function nf(e){const t=e.radius,o=e.track/2,a=[[o,t,e.axles[0],!!e.trailer],[o,t,e.axles[1],!!(e.tractor||e.trailer||e.bus||e.cargo)]];return e.tractor&&(a[1][2]=e.axles[1]+.65,a.push([o,t,e.axles[1]-.65,!0])),a}function Zg(e,t,o,a,s=!1){const r=Ii(t),{half:n,ends:i,top:l,belt:c,wide:f}=r,{front:h,rear:d,clear:u}=t,p=t.radius,g=p+.062,v=t.axles.filter(I=>I>d),m=(I,D)=>D-t.bow*(I/n)**2*Math.max(0,1-(h-D)/1.5)+t.bow*.7*(I/n)**2*Math.max(0,1-(D-d)/.8),b=I=>{let D=t.cabFoot?sn(t.cabFoot,I,0):u+i(I).lift;if(!a)for(const T of v){const W=I-T;Math.abs(W)<g+1e-6&&(D=Math.max(D,p+Math.sqrt(Math.max(0,g*g-W*W))))}return Math.min(D,c(I)-.08)},y=I=>t.bed&&!a&&I>t.bed[0]&&I<t.bed[1],w=new Set([d,h]);if((o?[.012,.035,.07,.13,.22]:s?[]:a?[.1]:[.035,.14]).forEach(I=>{w.add(d+I),w.add(h-I)}),!a)for(const I of v){const D=o?12:6;for(let T=0;T<=D;T++)w.add(I+g*Math.cos(Math.PI*T/D));w.add(I+g+.004),w.add(I-g-.004)}if(t.bed)for(const I of t.bed)w.add(I),w.add(I+.004);const C=I=>[...w].every(D=>Math.abs(D-I)>(o?.03:.06));for(const[I]of t.top)(a||o||C(I))&&w.add(I);if(o){const I=t.top.map(D=>D[0]);for(let D=1;D<I.length;D++){const T=I[D]-I[D-1],W=Math.ceil(T/.26);for(let O=1;O<W;O++)w.add(I[D-1]+T*O/W)}}let M=[...w].sort((I,D)=>I-D).filter((I,D,T)=>D===0||I-T[D-1]>.0025);if(a){const I=[M[0]];for(let D=1;D<M.length-1;D++){const T=I.at(-1),W=M[D+1],O=M[D],U=(O-T)/(W-T);Math.abs(l(T)+(l(W)-l(T))*U-l(O))>(s?.05:.035)&&I.push(O)}M=[...I,M.at(-1)]}const S=M.map(I=>{const{w:D}=i(I),T=l(I),W=c(I),O=b(I),U=Math.max(.02,W-O),J=a?0:v.reduce((De,ve)=>De+.016*Math.max(0,1-((I-ve)/(g+.2))**2),0),q=D+Math.min(J,.016),te=Math.max(.02,T-W),ge=Math.min(t.edge,te*.8),ne=T-ge,Ee=o?[[q*.957,O],[q*.985,O+Math.min(.05,U*.15)],[q,O+U*.4],[q*.996,O+U*.75],[q*.985,W-Math.min(.03,U*.1)]]:s?[[q*.985,O]]:a?[[q*.97,O],[q,O+U*.55]]:[[q*.96,O],[q,O+U*.4],[q*.994,W-Math.min(.06,U*.2)]],ie=De=>f(I,De);if(Ee.push([ie(W),W]),y(I))Ee.push(...o?[[D*.955,T-.03],[D*.94,T],[D*.87,T],[D*.86,T-.015],[D*.855,.86],[D*.4,.86]]:[[D*.95,T],[D*.87,T],[D*.855,.86]]),Ee.push([0,.86]);else{const De=ie(ne)-ge,ve=re=>T-t.crown*(re/Math.max(.1,De))**2;if(o)for(const re of[.35,.72,1]){const ee=W+(ne-W)*re;Ee.push([ie(ee),ee])}else a||Ee.push([ie(ne),ne]);const X=ge-t.crown*.4;o?Ee.push([De+ge*.707,ne+Math.max(.004,X)*.66],[De,ve(De)],[De*.55,ve(De*.55)],[0,T]):a?Ee.push([De+ge*.35,ve(De)-ge*.2],[0,T]):Ee.push([De+ge*.3,ve(De)-ge*.12],[De*.55,ve(De*.55)],[0,T])}const we=([De,ve],X)=>[De*X,ve,m(De,I),I,ve,De];return[...Ee.map(De=>we(De,1)),...Ee.slice(0,-1).toReversed().map(De=>we(De,-1))]}),A=S[0].length,B=e.count,E=Y.paint;e.grid(S,E);for(const I of[0,S.length-1]){const D=S[I],T=D[(A-1)/2],W=(D[0][1]+T[1])/2,O=I?.006:-.006,U=e.vertex(0,W,T[2]+O,E,0,null,[T[3],W,0]),J=D.map(q=>e.vertex(q[0],q[1],q[2],E,0,null,q.slice(3)));for(let q=0;q<A-1;q++)I?e.tri(U,J[q],J[q+1]):e.tri(U,J[q+1],J[q]);I?e.tri(U,J[A-1],J[0]):e.tri(U,J[0],J[A-1])}Jg(e,B),e.smooth(B,e.count,o?.5:.4),e.dress(sf(t),0,Gg);const L=e.count,N=S[0].length;S.forEach(I=>{for(const D of[I[0],I[N-1]])e.vertex(D[0],D[1],D[2],Y.under,0,[0,-1,0])});for(let I=0;I<S.length-1;I++){const D=L+I*2;e.quad(D,D+2,D+3,D+1)}const z=t.track/2-(o?.16:.12),R=Math.max(...v.map(()=>p+g-.02),u+.2);if(!a)for(const I of v)e.box(-z,u-.03,I-g-.02,z,R,I+g+.02,Y.under,0,"Y");e.box(-n*.72,u-.04,Math.max(d+.25,(v.at(-1)??d)+g),n*.72,u+.05,(v[0]??h)-g,Y.under,0,"Y")}function Jg(e,t){let o=0;const a=e.p,s=[];for(let r=0;r<e.i.length;r+=3)if(e.i[r]>=t){const[n,i,l]=[e.i[r]*3,e.i[r+1]*3,e.i[r+2]*3];s.push(r),o+=a[n]*(a[i+1]*a[l+2]-a[i+2]*a[l+1])+a[n+1]*(a[i+2]*a[l]-a[i]*a[l+2])+a[n+2]*(a[i]*a[l+1]-a[i+1]*a[l])}if(o<0)for(const r of s)[e.i[r+1],e.i[r+2]]=[e.i[r+2],e.i[r+1]]}const C0=1600;function _g(e){const t=new sa(1,1),o=new Yt(new Float32Array(C0*4),4);t.setAttribute("aLook",o);const a=new yt({transparent:!0,depthWrite:!1,blending:P0,uniforms:{uPx:{value:1/900}},vertexShader:`attribute vec4 aLook;uniform float uPx;varying vec2 vQ;varying vec4 vLook;
      void main(){vQ=uv*2.-1.;vLook=aLook;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float d=-c.z;
      // Pulled toward the eye so the body's own front never hides its lamp; at least 2.4 pixels across.
      c.xyz*=1.-1.2/max(d,2.);float s=max(.32,d*2.4*uPx/projectionMatrix[1][1]);vLook.a*=max(.35,.32*.32/(s*s));
      c.xy+=position.xy*s*2.;gl_Position=projectionMatrix*c;}`,fragmentShader:`varying vec2 vQ;varying vec4 vLook;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4(vLook.rgb*vLook.a*exp(-r*3.2),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});a.uniforms.uPx.value=1/900;const s=new wn(t,a,C0);Object.assign(s,{frustumCulled:!1,count:0,visible:!1,renderOrder:5,name:"far lamps"}),e.add(s);const r=new je;let n=0,i=0;return{begin(l,c){n=0,i=Math.min(1,Math.max(0,(Ye.uNight.value-.25)/.5)),a.uniforms.uPx.value=1/Math.max(300,c??900)},push(l,c,f,h){if(i<=0||c<140||n>C0-4)return;const d=l.lamps[0],u=l.lamps[0]*.35+l.lamps[1];if(d<.02&&u<.05)return;const p=Math.min(1,(c-140)/80)*i,g=l.spec,v=Math.sin(l.yaw),m=Math.cos(l.yaw),b=Math.cos(l.yaw),y=f-l.x,w=h-l.z,C=Math.hypot(y,w)||1,M=(y*v+w*m)/C,S=l.y+(g.light[0]+g.light[1])/2;for(let A=0;A<2;A++){const B=A?-1:1,E=B*g.width*.36;M>.05&&d>.02&&(r.makeTranslation(l.x+b*E+v*(g.front+.05),S,l.z-Math.sin(l.yaw)*E+m*(g.front+.05)),s.setMatrixAt(n,r),o.setXYZW(n,1.25,1.12,.92,p*d*(.25+M*M*1.6)),n++),M<-.05&&u>.05&&(r.makeTranslation(l.x+b*E+v*(g.end-.05),l.y+(g.tail[0]+g.tail[1])/2,l.z-Math.sin(l.yaw)*E+m*(g.end-.05)),s.setMatrixAt(n,r),o.setXYZW(n,1.1,.02,.012,p*u*(.3+M*M)*.9),n++)}},end(){s.count=n,s.visible=n>0,n&&(s.instanceMatrix.clearUpdateRanges(),s.instanceMatrix.addUpdateRange(0,n*16),s.instanceMatrix.needsUpdate=!0,o.clearUpdateRanges(),o.addUpdateRange(0,n*4),o.needsUpdate=!0)},dispose(){e.remove(s),t.dispose(),a.dispose()}}}const $a=(e,t,o)=>e+(t-e)*o,Jo=(e,t,o)=>Array.from({length:o+1},(a,s)=>$a(e,t,s/o)),Ct=(e,t,o,a,s=0)=>bt([[e,t],[o,t],[o,a],[e,a]],s),pr=(e,t,o,a,s,r=10)=>Jo(a,s,r).map(n=>[e+Math.cos(n)*o,t+Math.sin(n)*o]);function Cc(e,t,o,a,{low:s=.03,high:r=.085,slant0:n=0,slant1:i=0}={}){const c=[],f=[];for(const h of Jo(0,1,14)){const d=$a(o,a,h),u=t.belt(d)+s,p=Math.min(t.top(d)-t.edge*.35-r,e.height-r-t.edge*.5);c.push([d,u]),p>u+.012&&f.push([$a(o+n,a-i,h),Math.max(u+.012,Math.min(p,t.top($a(o+n,a-i,h))-r-t.edge*.35))])}return[...c,...f.reverse()]}function $g(e,t,o){const{panes:a,axles:s,radius:r,clear:n,front:i,rear:l}=t,c=r+.062,{belt:f}=o,h=(t.cabFoot?sn(t.cabFoot,a.at(-1)?.[0]??0,0):n)+.13,d=a.length-1;if(t.bus){for(const[b,y]of a)e.add("side","glass",Ct(b,1.42,y,2.5,.05));if(e.add("side","trim",Ct(a[0][0]-.06,1.37,a[5][1]+.06,2.56,.06)),e.add("side","glass",Ct(4.2,.62,4.86,2.5,.04)),e.add("side","seamA",Ct(4.14,.5,4.92,2.58,.04)),t.rearDoor){const[b,y]=t.rearDoor;e.add("side","glass",Ct(b+.06,.62,y-.06,2.5,.04)),e.add("side","seamB",Ct(b,.5,y,2.58,.04)),e.add("side","seamA",[[(b+y)/2-.008,.5],[(b+y)/2+.008,.5],[(b+y)/2+.008,2.58],[(b+y)/2-.008,2.58]])}e.add("side","second",[[l,.95],[i,.95],[i,1.2],[l,1.2]]),e.add("side","trim",[[l+.1,n-.1],[i-.1,n-.1],[i-.1,n+.1],[l+.1,n+.1]])}else{if(a.length&&(e.add("side","trim",Cc(t,o,a[0][0]-.035,a[d][1]+.035,{low:.008,high:.06,slant0:t.rearCut*.9,slant1:0})),a.forEach(([M,S],A)=>e.add("side","glass",bt(Cc(t,o,M,S,{slant0:A?0:t.rearCut}),.02,2)))),e.add("side","trim",[[s[1]>l?s[1]+c:l+.02,n-.12],[s[0]-c,n-.12],[s[0]-c,n+t.sill],[s[1]>l?s[1]+c:l+.02,n+t.sill]]),t.cladding){for(const M of s)if(M>l){const S=c+t.cladding;e.add("side","trim",[...pr(M,r,S,-.35,Math.PI+.35,18),...pr(M,r,c*.7,Math.PI+.35,-.35,18)])}}const b=a.length?a[d][1]+.045:0,y=Math.min(b,s[0]-c-.06),w=(M,S)=>Jo(M,S,8).map(A=>[A,Math.min(o.top(A)-.035,t.height-.045)]),C=(M,S,A=M,B=S)=>bt([[A,h],[B,h],[S,f(S)-.02],...w(S,M).map(([E,L])=>[E,Math.max(L,f(E)+.02)]),[M,f(M)-.02]],[.05,.05,.02,...Array(9).fill(0),.02],3);if(t.doors===1&&a.length){const M=t.livery==="ambulance"||t.tractor||t.panel||t.cargo?a[d][0]-.07:a[d][0]-.045;e.add("side","seamA",C(M,b,M,Math.max(M+.6,y)))}else if(a.length){const M=a[d],S=a[d-1],A=(M[0]+S[1])/2,B=S[0]-(d>1?.045:.02),E=s[1]+c+.05;e.add("side","seamA",C(A,b,A,Math.max(A+.6,y)));const L=Math.max(B,E);e.add("side","seamB",bt([[L,h],[A,h],[A,f(A)],...w(A,B).map(([N,z])=>[N,Math.max(z,f(N)+.02)]),[B,f(B)-.06],...L>B+.02?pr(s[1],r,c+.05,Math.PI*.36,Math.PI*.08,5).filter(([N,z])=>N>B&&z>h&&z<f(B)-.1):[]],.02,2))}if(t.sleeper){const[M,S]=t.sleeper,A=f(M)+.32;e.add("side","trim",Ct(M+.08,A-.02,S-.08,A+.3,.05)),e.add("side","glass",Ct(M+.1,A,S-.1,A+.28,.04)),e.add("side","seamB",Ct(M+.04,h+.05,S-.02,f(M)-.12,.05)),t.classic&&e.add("side","seamA",[[S+.1,h],[S+.115,h],[S+.115,t.height-.02],[S+.1,t.height-.02]])}if(t.panel&&(e.add("side","seamB",Ct(-1.1,h,.2,t.height-.16,.06)),e.add("side","seamA",[[l+.25,1.22],[-.9,1.22],[-.9,1.235],[l+.25,1.235]])),t.bed&&e.add("side","seamB",[[t.bed[1]-.02,n],[t.bed[1]+.012,n],[t.bed[1]+.012,2],[t.bed[1]-.02,2]]),!t.cargo&&!t.tractor){const M=s[1]-.06,S=f(M)-.17;e.add("side","seamA",Ct(M-.16,S-.15,M,S,.03))}if(t.livery==="police"){a[d];const M=a[d-1];e.add("side","second",[[M[0]+.1,n+.1],[y,n+.1],[b,f(b)+.6],[M[0]-.02,f(M[0])+.6]])}t.livery==="ambulance"&&e.add("side","second",[[l,f(0)-.38],[i,f(0)-.38],[i,f(0)-.16],[l,f(0)-.16]])}const[u,p]=t.light,[g,v]=t.tail,m=t.bus?.16:.4;if(e.add("side","lamp",bt([[i+.1,u],[i-.12,u+.005],[i-m,p-.05],[i-m-.06,p+.02],[i+.1,p+.005]],.015)),e.add("side","amber",Ct(i-m*.82,p-.045,i-m*.5,p-.01,.008)),!t.cargo&&!t.tractor){const b=v-g>.2,y=b?.13:.34;e.add("side","lamp",bt([[l-.1,g],[l+.1,g+.005],[l+y,g+(b?.03:.05)],[l+y,v-.015],[l-.1,v]],.015))}}function ev(e,t,o){const{front:a}=t,s=t.width/2,[r,n]=t.screen,i=u=>o.wide(u,o.top(u));if(t.bus)return;const l=u=>i(u)-o.edge-.015,c=Jo(n+.02,r-.02,10);if(e.add("top","trim",[...Jo(n-.005,r+.02,10).map(u=>[u,l(u)+.02]),...Jo(r+.02,n-.005,10).map(u=>[u,-l(u)-.02])]),e.add("top","glass",[...c.map(u=>[u,l(u)-.015]),...c.toReversed().map(u=>[u,-l(u)+.015])]),e.add("top","trim",bt([[r-.06,l(r)+.02],[r+.07,l(r)-.03],[r+.1,l(r)*.5],[r+.1,-l(r)*.5],[r+.07,-l(r)+.03],[r-.06,-l(r)-.02]],.03)),t.back){const[u,p]=t.back,g=Jo(p+.02,u-.02,8);e.add("top","trim",[...Jo(p,u,8).map(v=>[v,l(v)+.01]),...Jo(u,p,8).map(v=>[v,-l(v)-.01])]),e.add("top","glass",[...g.map(v=>[v,l(v)-.02]),...g.toReversed().map(v=>[v,-l(v)+.02])])}const f=u=>o.wide(u,o.top(u))-o.edge*.55,h=a-(t.tractor?.16:t.panel||t.cargo?.2:.15),d=r+.1;if(e.add("top","seamA",bt([[d,-f(d)*.97],[d+.02,0],[d,f(d)*.97],...Jo(d+.15,h-.1,5).map(u=>[u,f(u)]),[h-.02,f(h)*.78],[h,0],[h-.02,-f(h)*.78],...Jo(h-.1,d+.15,5).map(u=>[u,-f(u)])],.04,2)),t.bed)e.add("top","trim",Ct(t.bed[0]+.06,-s*.855,t.bed[1]-.05,s*.855,.02));else if(!t.panel&&!t.cargo&&!t.tractor&&t.back){const[u,p]=t.back,g=t.rear+.03;p-g>.3?e.add("top","seamB",bt([[p-.04,-l(p)],[p-.04,l(p)],[g+.1,s*.72],[g-.1,s*.7],[g-.1,-s*.7],[g+.1,-s*.72]],.05)):e.add("top","seamB",[[u+.03,-l(u)],[u+.03,l(u)],[g-.2,l(u)],[g-.2,-l(u)]])}t.livery==="police"&&e.add("top","second",[[n-.02,-s*.7],[n-.02,s*.7],[t.back[0],s*.7],[t.back[0],-s*.7]])}function tv(e,t,o){const a=t.width/2,{clear:s,front:r}=t,[n,i]=t.light,[l,c]=t.screen,f=w=>o.wide(w,o.top(w))-o.edge,h=(w,C,M,S,A=.03)=>bt([[-w,C],[w,C],[M,S],[-M,S]],A);if(t.bus){e.add("front","trim",h(a*.93,1.22,a*.9,2.62,.1)),e.add("front","glass",h(a*.89,1.28,a*.86,2.42,.08)),e.add("front","trim",h(a*.66,2.45,a*.66,2.64,.02)),e.add("front","lamp",h(a*.62,2.48,a*.62,2.61,.015)),e.add("front","amber",h(a*.62,2.48,a*.62,2.61,.015)),e.add("front","lamp",bt([[a*.6,n],[a*.95,n+.02],[a*.95,i],[a*.64,i]],.03));for(const w of[.69,.82])e.add("front","bright",pr(a*w,(n+i)/2,.062,0,6.283,12));e.add("front","amber",Ct(a*.89,n+.03,a*.94,i-.02,.02)),e.add("front","trim",h(a*.9,s-.1,a*.92,s+.2,.04));return}const d=w=>o.top(w);if(t.classic){const w=t.hood[1];e.add("front","trim",[[-f(l)-.01,d(l)-.02],[f(l)+.01,d(l)-.02],[f(c)+.01,d(c)+.01],[-f(c)-.01,d(c)+.01]]);for(const C of[1,-1])e.add("front","glass",bt([[C*.04,d(l)+.03],[C*(f(l)-.04),d(l)+.03],[C*(f(c)-.05),d(c)-.03],[C*.04,d(c)-.03]].map(([M,S])=>[Math.abs(M),S]),.03));e.add("front","bright",h(w*.97,s+.4,w*.97,o.top(r)-.06,.04)),e.add("front","trim",h(w*.84,s+.5,w*.84,o.top(r)-.16,.03));return}e.add("front","trim",[[-f(l)-.01,d(l)-.02],[f(l)+.01,d(l)-.02],[f(c)+.01,d(c)+.01],[-f(c)-.01,d(c)+.01]]),e.add("front","glass",bt([[-f(l)+.02,d(l)+.015],[f(l)-.02,d(l)+.015],[f(c)-.03,d(c)-.02],[-f(c)+.03,d(c)-.02]],.04));const u=a*(t.bed||t.cargo||t.tractor?.6:.5),p=u+.035,g=a*1.02;e.add("front","lamp",bt([[p,n+.005],[g,n+.005],[g,i+.005],[p+.04,i-.005]],.02));const v=(n+i)/2,m=Math.min(.05,(i-n)*.36);for(const w of[p+.1,p+.1+m*2.5])w+m<a*.97&&e.add("front","bright",pr(w,v-.004,m,0,6.283,14));e.add("front","bright",bt([[p+.02,i-.028],[a*.96,i-.02],[a*.96,i-.006],[p+.05,i-.012]],.004,1)),e.add("front","amber",bt([[a*.875,n+.02],[a*.955,n+.022],[a*.955,i-.035],[a*.89,i-.035]],.01));const b=i-.01,y=t.bed||t.cargo||t.tractor?n-.16:n-.1;e.add("front","trim",h(u*.86,y,u,b,.035)),t.grille==="chrome"&&e.add("front","bright",[h(u*.89,y-.022,u*1.03,b+.016,.04),h(u*.84,y+.012,u*.97,b-.016,.03)]),e.add("front","trim",h(a*.5,s+.07,a*.56,Math.min(y-.07,s+.17),.03)),e.add("front","trim",h(a*1.05,s-.2,a*1.05,s+.025,.02));for(const w of[a*.8])t.tractor||(e.add("front","trim",Ct(w-.075,s+.07,w+.075,s+.17,.03)),e.add("front","bright",pr(w,s+.12,.026,0,6.283,10)))}function ov(e,t,o){const a=t.width/2,{clear:s,rear:r}=t,[n,i]=t.tail;if(t.cargo||t.tractor)return;const l=i-n>.2,c=(d,u,p,g,v=.03)=>bt([[-d,u],[d,u],[p,g],[-p,g]],v);if(t.back){const[d,u]=t.back,p=g=>o.wide(g,o.top(g))-o.edge;t.bed?(e.add("rear","trim",bt([[-p(u)+.02,o.belt(-.9)+.1],[p(u)-.02,o.belt(-.9)+.1],[p(d)-.05,t.height-.13],[-p(d)+.05,t.height-.13]],.05)),e.add("rear","glass",bt([[-p(u)+.05,o.belt(-.9)+.13],[p(u)-.05,o.belt(-.9)+.13],[p(d)-.08,t.height-.16],[-p(d)+.08,t.height-.16]],.05))):(e.add("rear","trim",bt([[-p(u)-0,o.top(u)-.01],[p(u),o.top(u)-.01],[p(d),o.top(d)+.01],[-p(d),o.top(d)+.01]],.04)),e.add("rear","glass",bt([[-p(u)+.04,o.top(u)+.02],[p(u)-.04,o.top(u)+.02],[p(d)-.04,o.top(d)-.02],[-p(d)+.04,o.top(d)-.02]],.04)))}const f=a*(l?.76:.5);if(e.add("rear","lamp",bt([[f,n],[a*1.03,n],[a*1.03,i],[f+(l?.02:.05),i]],.02)),e.add("rear","amber",Ct(Math.max(f+.03,a*.8),$a(n,i,.12),a*.95,$a(n,i,.32),.01)),e.add("rear","bright",Ct(f+.03,$a(n,i,l?.42:.14),l?a*.94:a*.72,$a(n,i,l?.6:.42),.01)),t.bus){e.add("rear","trim",c(a*.8,.55,a*.8,1.3,.04)),e.add("rear","glass",c(a*.75,1.75,a*.72,2.5,.08));return}const h=t.bed?n-.3:t.panel?s+.45:Math.max(s+.32,l?n-.16:n-.15);e.add("rear","trim",Ct(-.2,h-.015,.2,h+.13,.02)),e.add("rear","trim",c(a*1.05,s-.2,a*1.05,s+(t.cladding?.16:.1),.02)),l?t.panel?(e.add("rear","seamA",Ct(0,s+.2,a*.88,t.height-.16,.06)),e.add("rear","trim",Ct(.1,1.3,a*.72,1.86,.06)),e.add("rear","glass",Ct(.12,1.32,a*.7,1.84,.05)),e.add("rear","bright",[[.02,1.02],[.05,1.02],[.05,1.2],[.02,1.2]])):t.bed?e.add("rear","seamA",c(a*.8,n-.14,a*.82,t.height,.04)):e.add("rear","seamA",c(a*.78,s+.3,a*.74,t.height-.06,.06)):e.add("rear","seamA",bt([[-a*.72,s+.36],[a*.72,s+.36],[a*.76,1.6],[-a*.76,1.6]],.06))}function av(e){const t=Ao[e],o=Ii(t),a=Wg(t);return t.trailer||($g(a,t,o),ev(a,t,o),tv(a,t,o),ov(a,t,o)),a}const sv=`
uniform sampler2D uSkin0,uSkin1;
uniform float uReach;
uniform vec4 uGrille,uCabinA,uCabinB;
uniform vec3 uSecond;
varying vec2 vSkin;varying vec3 vEye;varying float vWho;
float skinGlass,skinLamp;vec3 skinGlow;
float edgeOf(float d,float px) {return smoothstep(-px,px,d);}
float slab(vec3 o,vec3 i,vec3 lo,vec3 hi,inout vec3 n) {
  vec3 a=(lo-o)*i,b=(hi-o)*i,t0=min(a,b),t1=max(a,b);
  float n0=max(max(t0.x,t0.y),t0.z),f=min(min(t1.x,t1.y),t1.z);
  if (f<n0 || n0<.0) return 1e3;
  n=step(vec3(n0),t0)*-sign(i);
  return n0;
}
// What lies behind a pane: position and direction in the vehicle's frame, a seed, and the light there is.
vec3 cabinOf(vec3 p,vec3 d,float who,vec3 sky,vec3 ground) {
  vec3 i=1./(d+vec3(1e-5)),lo=vec3(-uCabinA.x,uCabinA.y,uCabinB.x),hi=vec3(uCabinA.x,uCabinA.z,uCabinA.w),n=vec3(0.),q;
  vec3 b1=(lo-p)*i,b2=(hi-p)*i,bm=max(b1,b2);
  float far=max(0.,min(min(bm.x,bm.y),bm.z)),seed=fract(abs(who)*7.13),t=far;
  vec3 at=p+d*far,e=vec3(0.);
  // The far wall: door cards and floor are dark, above the shoulder there is a window again.
  float fabric=seed<.55?.028:seed<.8?.075:.13;
  vec3 cloth=vec3(fabric)*(seed>.8?vec3(1.15,1.,.82):vec3(1.));
  float belt=uCabinB.z;
  vec3 c=cloth*.6;
  bool side=far>=bm.x-1e-4,top=far>=bm.y-1e-4;
  if (top && d.y>0.) c=vec3(.09,.088,.083);
  else if (top) c=vec3(.016);
  else if (at.y>belt+.03 && at.y<uCabinA.z-.06) {
    float post=side?smoothstep(.03,.05,abs(fract((at.z-uCabinB.x)/1.05)-.5)*1.05):1.;
    vec3 out_=mix(ground,sky,smoothstep(-.04,.1,d.y));
    c=mix(vec3(.02),out_*(uCabinB.w>.5?.16:.34),post);
    e=vec3(1.);
  }
  // Dash, seats, wheel, whoever drives.
  vec3 hn;float h;
  #define THING(L,H,C) h=slab(p,i,L,H,hn);if (h<t) {t=h;n=hn;c=(C)*(.55+.45*n.y+.12*n.x);e=vec3(0.);}
  float front=uCabinA.w,seat=uCabinA.y+.28,x0=uCabinA.x*.5,w=min(.25,uCabinA.x*.4);
  THING(vec3(-uCabinA.x,uCabinA.y,front-.42),vec3(uCabinA.x,uCabinB.z-.015,front+1.4),vec3(.022))
  float z0=front-1.18;
  for (int r=0;r<3;r++) {
    if (float(r)>=uCabinB.y) break;
    float z=z0-float(r)*.86;
    if (r==0) {
      for (int k=-1;k<2;k+=2) {
        float x=float(k)*x0;
        THING(vec3(x-w,uCabinA.y,z-.05),vec3(x+w,seat,z+.48),cloth)
        THING(vec3(x-w*.92,seat,z-.16),vec3(x+w*.92,seat+.56,z),cloth)
        THING(vec3(x-.13,seat+.6,z-.14),vec3(x+.13,seat+.77,z-.05),cloth)
      }
    } else {
      THING(vec3(-uCabinA.x*.92,uCabinA.y,z-.05),vec3(uCabinA.x*.92,seat,z+.45),cloth)
      THING(vec3(-uCabinA.x*.9,seat,z-.16),vec3(uCabinA.x*.9,seat+.52,z),cloth)
    }
  }
  // Steering wheel: a ring in a leaning plane.
  vec3 wc=vec3(x0,uCabinB.z+.02,front-.5),wn=normalize(vec3(0.,.42,-.9));
  float wt=dot(wc-p,wn)/dot(d,wn);
  if (wt>0. && wt<t) {vec3 v=p+d*wt-wc;float rr=length(v);if (abs(rr-.18)<.018 || rr<.05 || rr<.18 && abs(v.x)<.02 && v.y<.0) {t=wt;c=vec3(.016);e=vec3(0.);}}
  if (who>.0) {
    for (int k=0;k<2;k++) {
      if (k==1 && fract(who*3.71)>.3) break;
      float x=k==0?x0:-x0;
      vec3 skin=mix(vec3(.36,.19,.12),vec3(.07,.035,.022),fract(who*5.3+float(k)*.37)),shirt=.5*fract(vec3(who*11.7,who*17.3,who*23.9)+float(k)*.31)*vec3(.5,.45,.5)+.03;
      for (int j=0;j<2;j++) {
        vec3 o=p-(j==0?vec3(x,seat+.66,z0+.1):vec3(x,seat+.3,z0+.1)),s=j==0?vec3(9.2,7.6,8.6):vec3(4.6,3.2,7.);
        vec3 os=o*s,ds=d*s;float A=dot(ds,ds),B=dot(os,ds),D=B*B-A*(dot(os,os)-1.);
        if (D>0.) {float g=(-B-sqrt(D))/A;if (g>0. && g<t) {t=g;vec3 m=normalize((os+ds*g)*s);c=(j==0?(m.z<-.25 || m.y>.62?vec3(.03,.02,.015):skin):shirt)*(.5+.5*m.y+.15*abs(m.x));e=vec3(0.);}}
      }
    }
  }
  vec3 light=sky*.62+ground*.2;
  return mix(c*light,c,e);
}
`,rv=`
skinGlass=0.;skinLamp=0.;skinGlow=vec3(0.);
if (vSkin.x>=0.) {
  vec4 s0=(texture2D(uSkin0,vSkin)*255.-128.)/127.*uReach,s1=(texture2D(uSkin1,vSkin)*255.-128.)/127.*uReach;
  float px=clamp(length(fwidth(vAt))*.55,.0011,uReach*.45);
  bool ahead=vAt.z>0.;
  diffuseColor.rgb=mix(diffuseColor.rgb,uSecond,edgeOf(s1.a,px)*step(.0,uSecond.r));
  // Shut lines: a dark groove with the panel's edge rolling into it.
  float da=abs(s0.r),db=abs(s0.g),g=min(da,db),hw=.0032,groove=(1.-smoothstep(hw,hw+px,g))*min(1.,hw*2.4/px);
  diffuseColor.rgb*=1.-.3*(1.-smoothstep(.0,.013,g))*min(1.,.02/px);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006),groove*.94);
  bodyRough=mix(bodyRough,.8,groove);bodyMetal*=1.-groove;
  float trim=edgeOf(s0.a,px),glass=edgeOf(s0.b,px),lamp=edgeOf(s1.r,px),amber=edgeOf(s1.g,px),bright=edgeOf(s1.b,px);
  vec3 tc=vec3(.013);float tr=.55,tm=0.;
  if (vSkin.y>.54 && vSkin.x<.49 && uGrille.w>.5) { // the grille's own bars
    float in_=step(uGrille.x,vAt.y)*step(vAt.y,uGrille.y),f=px/.052,bars=abs(fract((vAt.y-uGrille.x)/.052)-.5)*2.,k;
    if (uGrille.w<2.5 && uGrille.w>1.5) {vec2 m=vec2(vAt.x,vAt.y)/.034;m=abs(fract(vec2(m.x+m.y,m.x-m.y))-.5)*2.;k=smoothstep(.62-px*25.,.62+px*25.,max(m.x,m.y));k=mix(k,.35,clamp(px/.02,0.,1.));}
    else k=mix(smoothstep(.52-f*2.,.52+f*2.,bars),.42,clamp(f*1.6-.4,0.,1.));
    vec3 bar=uGrille.w>2.5?vec3(.42):vec3(.045);
    tc=mix(vec3(.004),bar,k*in_);tr=mix(.8,uGrille.w>2.5?.25:.35,k*in_);tm=uGrille.w>2.5?k*in_*.8:0.;
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,tc,trim);bodyRough=mix(bodyRough,tr,trim);bodyMetal=mix(bodyMetal,tm,trim);
  float chrome=bright*(1.-lamp);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.62,.64),chrome);bodyRough=mix(bodyRough,.2,chrome);bodyMetal=mix(bodyMetal,.92,chrome);
  // Lamps.
  float bulb=bright*lamp,ring=smoothstep(.0,.022,s1.b),turnOn=vAt.x>0.?vLamp.z:vLamp.w;
  vec3 lens=ahead?mix(vec3(.028,.029,.032),vec3(.5,.52,.55),bulb*(.35+.65*ring)):vec3(.24,.006,.008)*(.75+.25*smoothstep(.2,.8,abs(fract(vAt.y*46.)-.5)*2.));
  lens=mix(lens,ahead?lens:vec3(.6,.6,.62),bulb*(ahead?0.:1.));
  diffuseColor.rgb=mix(diffuseColor.rgb,lens,lamp);
  bodyRough=mix(bodyRough,.1,lamp);bodyMetal=mix(bodyMetal,ahead?.25*bulb:.04,lamp);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.17,.02),amber*lamp);
  skinGlow+=ahead?vec3(1.,.93,.82)*5.*vLamp.x*bulb*(.25+.75*ring)+vec3(1.,.93,.82)*.12*vLamp.x*lamp:vec3(1.,.008,.006)*(.3*vLamp.x+1.15*vLamp.y)*lamp*(1.-bulb)*(1.-amber);
  skinGlow+=ahead?vec3(0.):vec3(1.,.97,.92)*2.2*vReverse*bulb;
  skinGlow=mix(skinGlow,vec3(1.,.3,.01)*1.7*turnOn,amber*lamp);
  skinGlass=glass;skinLamp=lamp;
  if (glass>.001) {
    vec3 pane=vec3(.0085,.0105,.0115);
    diffuseColor.rgb=mix(diffuseColor.rgb,pane,glass);bodyRough=mix(bodyRough,.05,glass);bodyMetal*=1.-glass;
  }
}
`,nv=`
#if defined(INTERIOR) && defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
if (skinGlass>.001 && vDist<40.) {
  vec3 d=normalize(vAt-vEye);
  vec3 sky=textureCubeUV(envMap,envMapRotation*normalize(vFacing*d+vec3(0.,.25,0.)),.75).rgb*envMapIntensity,low=textureCubeUV(envMap,envMapRotation*vec3(0.,-1.,0.),1.).rgb*envMapIntensity;
  vec3 room=cabinOf(vAt+d*.01,d,vWho,sky,low)*.8;
  float k=(1.-smoothstep(24.,38.,vDist))*(1.-smoothstep(.2,.5,vWear.w));
  totalEmissiveRadiance+=room*skinGlass*k;
}
#endif
`;function iv(e){const t=Ao[e],{data:o,layout:a}=av(e),s=ea*ea*4,r=g=>{const v=new rs(o.subarray(g*s,(g+1)*s),ea,ea);return v.magFilter=$e,v.minFilter=Ts,v.generateMipmaps=!0,v.anisotropy=4,v.needsUpdate=!0,v},[n,i]=t.light,l=t.width/2,c=t.bed||t.cargo||t.tractor,f={none:0,bars:1,mesh:2,chrome:3}[t.grille]??1,[h,d]=t.screen,u=t.panes[0]??[0,0],p=t.panes.length?t.belt.reduce((g,[v,m])=>Math.abs(v)<.9?Math.max(g,m):g,t.belt[1][1]):1;return{uSkin0:{value:r(0)},uSkin1:{value:r(1)},uReach:{value:a.reach},uSecond:{value:new fe(...lv[t.livery]??[-1,0,0])},uGrille:{value:new at(n-(c?.16:.1),i-.01,l,t.bus?0:f)},uCabinA:{value:new at(l*.86,t.clear+.1,t.height-.07,t.bus?h-.2:h-.22)},uCabinB:{value:new at(t.back?t.back[0]*.4+t.back[1]*.6:u[0]-.35,t.bus?0:t.cargo||t.panel||t.tractor?1:t.doors===1?2:t.seats,p,t.bus?0:1)},dispose(){this.uSkin0.value.dispose(),this.uSkin1.value.dispose()}}}const lv={police:[.72,.73,.74],ambulance:[.5,.03,.03],bus:[.03,.12,.32]};function D0(e,t,{wheel:o=!1,skin:a=null,inside:s=!1}={}){const r=new Uo({roughness:1,metalness:1,envMapIntensity:1});r.defines={...r.defines,...o?{WHEEL:1}:{},...a?{SKIN:1}:{},...a&&s?{INTERIOR:1}:{}};const n={value:new at(...t)};return r.onBeforeCompile=i=>{if(Object.assign(i.uniforms,e,{uBand:n,uNight:Ye.uNight}),a){const{dispose:l,...c}=a;Object.assign(i.uniforms,c)}i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
      attribute vec4 aColor;attribute vec3 aSurf;attribute vec4 aPaint;attribute vec4 aLights;attribute vec4 aWear;attribute vec2 aEdge;
      uniform vec3 uViewer;uniform float uTime;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;
      #ifdef SKIN
      attribute vec2 aSkin;varying vec2 vSkin;varying vec3 vEye;varying float vWho;varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;
      #endif
      ${Og}`).replace("#include <begin_vertex>",`#include <begin_vertex>
      vBody=aColor;vPaint=aPaint.rgb;vSurf=aSurf.xy/255.;vWear=aWear;vAt=position;vEdge=aEdge;
      #ifndef WHEEL
      transformed=wearCrush(transformed,aEdge,aWear);
      #endif
      vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);
      vStand=step(aPaint.w,-.5)*(.6+.4*fract(-aPaint.w*7.));
      float kind=aSurf.z,blink=smoothstep(-.25,.25,sin(uTime*8.6));
      float left=step(aLights.z,-.5)*step(-2.5,aLights.z)+step(1.5,aLights.z)*step(aLights.z,2.5),right=step(.5,aLights.z)*step(aLights.z,2.5);
      float flash=step(2.5,aLights.z),beat=step(.0,sin(uTime*11.)*sin(uTime*37.));
      vGlow=kind<.5?vec3(0.):kind<1.5?vec3(1.,.93,.82)*5.*aLights.x:kind<2.5?vec3(1.,.008,.006)*(.3*aLights.x+1.15*aLights.y):
        kind<3.5?vec3(1.,.3,.01)*1.7*blink*left:kind<4.5?vec3(1.,.3,.01)*1.7*blink*right:kind<5.5?vec3(1.,.97,.92)*2.2*aLights.w:
        kind<6.5?aColor.rgb*vec3(1.,.5,.3)*.9*aLights.x:kind<7.5?vec3(.02,.1,1.)*6.*flash*beat:vec3(1.,.01,.02)*5.*flash*(1.-beat);
      #ifdef SKIN
      vSkin=aSkin;vWho=aPaint.w;vLamp=vec4(aLights.x,aLights.y,blink*left,blink*right);vReverse=aLights.w;
      #ifdef INTERIOR
      vFacing=mat3(modelMatrix)*mat3(instanceMatrix);vEye=(uViewer-(modelMatrix*instanceMatrix)[3].xyz)*vFacing;
      #endif
      #endif`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
      uniform vec4 uBand;uniform float uNight;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;float seasonCar=0.;
      #ifdef SKIN
      varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;
      ${sv}
      #endif
      ${Hg}`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
      float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if (dither>=clamp((vDist-uBand.x)/(uBand.y-uBand.x),0.,1.) || dither<clamp((vDist-uBand.z)/(uBand.w-uBand.z),0.,1.)) discard;`).replace("#include <color_fragment>",`vec3 base=vBody.rgb*vBody.rgb;
      diffuseColor.rgb=mix(base,vPaint*base,vBody.a);
      float bodyRough=vSurf.x,bodyMetal=vSurf.y;
      #ifdef WHEEL
      // Spokes smear into a disc before they can strobe.
      float rim=1.-smoothstep(.6,.69,length(vAt.yz));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.108,.112),rim*vWear.x);
      bodyRough=mix(bodyRough,.55,rim*vWear.x);bodyMetal*=1.-.6*rim*vWear.x;
      if (vWear.w>.001) {float m=0.;wearSurface(vAt*.4,vec2(0.),vec4(0.,0.,0.,vWear.w),false,diffuseColor.rgb,bodyRough,m);}
      #else
      bool pane=vBody.a<.01 && vSurf.x<.09 && vBody.r<.2;
      #ifdef SKIN
      ${rv}
      pane=pane || skinGlass>.5 || skinLamp>.5;
      #endif
      seasonCar=vStand;
      if (dot(vWear,vWear)>1e-6) wearSurface(vAt,vEdge,vWear,pane,diffuseColor.rgb,bodyRough,bodyMetal);
      #endif`).replace("#include <roughnessmap_fragment>","float roughnessFactor=bodyRough;").replace("#include <metalnessmap_fragment>","float metalnessFactor=bodyMetal;").replace("#include <emissivemap_fragment>",`totalEmissiveRadiance=vGlow;
      #ifdef SKIN
      totalEmissiveRadiance+=skinGlow;
      #endif
      totalEmissiveRadiance*=(1.-smoothstep(.2,.5,vWear.w))*(1.+uNight*.8);
      #ifdef SKIN
      ${nv}
      #endif`)},o||Ho(r,"car"),r.customProgramCacheKey=()=>"game-vehicle-3"+(o?"w":"")+(a?"s":"")+(a&&s?"i":""),r}function cv(e){const t=rf(e,"near"),o=Ao[e],a=o.width/2,s=fv(o),r=new Ai,n=new Ai,i=[a*.97,s.y0,s.z1],l=u=>[...t.p.slice(u*3,u*3+3),...t.n.slice(u*3,u*3+3),...t.c.slice(u*4,u*4+4),...t.s.slice(u*3,u*3+3),...t.u.slice(u*2,u*2+2)],c=[[0,a*.5,1],[2,s.z0,1],[2,s.z1,-1],[1,s.y0,1],[1,s.y1,-1]],f=(u,p,g)=>{const v=p.map(m=>u.vertex(m[0]-g[0],m[1]-g[1],m[2]-g[2],[m[6],m[7],m[8],m[9],m[10],m[11]],m[12],[m[3],m[4],m[5]]));v.forEach((m,b)=>{u.u[m*2]=p[b][13],u.u[m*2+1]=p[b][14]});for(let m=1;m<v.length-1;m++)u.tri(v[0],v[m],v[m+1])};for(let u=0;u<t.i.length;u+=3){const p=[0,1,2].map(b=>l(t.i[u+b])),g=p.every(b=>b[6]<.0135&&b[10]>.9);let v=g?null:p;const m=[];for(const[b,y,w]of c){if(!v)break;const C=v.map(A=>(A[b]-y)*w);if(C.every(A=>A>=0))continue;if(C.every(A=>A<=0)){m.push(v),v=null;break}const M=[],S=[];for(let A=0;A<v.length;A++){const B=v[A],E=v[(A+1)%v.length],L=C[A],N=C[(A+1)%v.length];if((L>=0?M:S).push(B),L>=0!=N>=0){const z=L/(L-N),R=B.map((I,D)=>D===12?I:I+(E[D]-I)*z);M.push(R),S.push(R)}}S.length>2&&m.push(S),v=M.length>2?M:null}g&&f(r,p,[0,0,0]);for(const b of m)f(r,b,[0,0,0]);v&&f(n,v,i)}const h=s.z1-s.z0,d=.42;return n.box(-.09,.02,-h+.05,-.06,d,-.05,Y.dark),n.box(-.15,d*.55,-h+.2,-.09,d*.68,-.3,Y.black),dv(r,o,s),{body:r,door:n,hinge:i}}function fv(e){const{panes:t}=e,o=t.at(-1)??[-.2,.9],a=e.doors===1,s=e.livery==="ambulance"||e.tractor||e.panel||e.cargo;return{z0:a?o[0]-(s?.07:.045):t.length>1?(o[0]+t.at(-2)[1])/2:o[0]-.06,z1:o[1]+.045,y0:e.clear+.13,y1:Math.min(e.height-.05,e.tractor?3:9)}}function dv(e,t,o){const a=t.width/2,s=t.clear+.06,r=s+.3,n=a-.16,i=(o.z0+o.z1)/2-.18;e.box(-n,s,o.z0-.5,n,s+.02,o.z1+.1,Y.bed),e.box(-n-.04,s,o.z0-.4,-n,r+.42,o.z1,Y.dark);for(const l of[a*.42,-a*.42])e.box(l-.25,s,i-.26,l+.25,r,i+.26,Y.black),e.box(l-.25,r,i-.36,l+.25,r+.6,i-.24,Y.black),e.box(l-.13,r+.62,i-.36,l+.13,r+.78,i-.27,Y.black);e.box(-n,r+.1,o.z1-.22,n,r+.36,o.z1+.04,Y.dark),e.box(a*.42-.19,r+.28,o.z1-.34,a*.42+.19,r+.3,o.z1-.3,Y.gloss),e.box(a*.42-.19,r+.05,o.z1-.34,a*.42+.19,r+.07,o.z1-.3,Y.gloss);for(const l of[-1,1])e.box(a*.42+l*.18-.012,r+.05,o.z1-.34,a*.42+l*.18+.012,r+.3,o.z1-.3,Y.gloss);e.box(-n,s,o.z0-.55,n,r+.3,o.z0-.45,Y.bed)}const hv={near:[-2,-1,36,46],mid:[36,46,110,135],low:[110,135,190,220],far:[190,220,520,600]},Zr=90,uv=["five","multi","six","steel"],E0=[[[.74,.75,.76],24],[[.012,.012,.014],18],[[.09,.095,.1],17],[[.34,.35,.36],13],[[.02,.045,.14],8],[[.24,.012,.014],8],[[.035,.1,.17],3],[[.03,.07,.05],2.5],[[.14,.1,.07],2],[[.42,.36,.26],2],[[.3,.06,.015],1.5],[[.06,.02,.03],1.5]];function p8(e){let t=e()*E0.reduce((o,a)=>o+a[1],0);for(const[o,a]of E0)if((t-=a)<=0)return o;return E0[0][0]}function Jn(e,t=null){const o=new lt,a=e.arrays(),s=new Int8Array(a.position.length/3*2);if(t)for(let r=0;r<s.length/2;r++){const n=a.position[r*3],i=a.position[r*3+2],l=t.end;s[r*2]=Math.round(L0(i>0?i/t.front:-i/l,-1,1)*127),s[r*2+1]=Math.round(L0(n/(t.width/2),-1,1)*127)}return o.setAttribute("aEdge",new Oe(s,2,!0)),o.setAttribute("position",new Oe(a.position,3)),o.setAttribute("normal",new Oe(a.normal,3,!0)),o.setAttribute("aColor",new Oe(a.color,4,!0)),o.setAttribute("aSkin",new Oe(a.uv,2)),o.setAttribute("aSurf",new Oe(a.surf,3,!1)),o.setIndex(new Oe(a.index,1)),o}let lf=0;function T0(e){for(let t=1;t<e.length;t++){const o=e[t],a=o.at;if(e[t-1].at<=a)continue;let s=t-1;for(;s>=0&&e[s].at>a;)e[s+1]=e[s],s--;e[s+1]=o}}function Dc(e){for(let t=1;t<e.length;t++){const o=e[t],a=o[0];if(e[t-1][0]<=a)continue;let s=t-1;for(;s>=0&&e[s][0]>a;)e[s+1]=e[s],s--;e[s+1]=o}}function To(e,t,o,a,{paint:s=!0,castShadow:r=!1,receiveShadow:n=!0,persist:i=!1,inMap:l=null}={}){let c=null,f=0,h=0,d=null,u=null,p=null,g=null;const v=[],m=new Map;let b=0,y=0,w=0,C=0,M=null,S=null,A=null,B=null;const E=[],L=X=>{if(X<=C)return;const re=Math.max(64,X*2),ee=(ue,de)=>{const Fe=new Float32Array(re*de);return ue&&Fe.set(ue),Fe};M=ee(M,16),s&&(S=ee(S,4),A=ee(A,4),B=ee(B,4)),C=re},N={counts:[0,0,0],at:[],room:tr-6},z=X=>{const re=c,ee=t.clone();if(s&&(ee.setAttribute("aPaint",new Yt(new Float32Array(X*4),4)),ee.setAttribute("aLights",new Yt(new Float32Array(X*4),4)),ee.setAttribute("aWear",new Yt(new Float32Array(X*4),4))),c=new wn(ee,o,X),c.instanceMatrix.setUsage(Ci),c.frustumCulled=!1,c.castShadow=r,c.receiveShadow=n,c.count=0,c.visible=!1,c.name="fleet",r&&Uc(c,()=>N,l),r&&!s){let ue=0;c.onBeforeRender=()=>{ue=c.count,c.count=0},c.onAfterRender=()=>{c.count=ue}}if(f=X,re){if(c.instanceMatrix.array.set(re.instanceMatrix.array),s)for(const ue of["aPaint","aLights","aWear"])ee.attributes[ue].array.set(re.geometry.attributes[ue].array);c.count=re.count,e.remove(re),re.dispose(),re.geometry.dispose()}e.add(c),d=c.instanceMatrix.array,s&&(u=ee.attributes.aPaint.array,p=ee.attributes.aLights.array,g=ee.attributes.aWear.array)};z(a);const R=X=>{if(i)L(X);else for(;X>f;)c.count=h,z(f*2)},I=[],D=[],T=[],W=[];let O=0,U=0;const J=(X,re)=>{re<=0||(O&&X<=I[O-1]&&X+re>=I[O-2]?(I[O-2]=Math.min(I[O-2],X),I[O-1]=Math.max(I[O-1],X+re)):(I[O++]=X,I[O++]=X+re))},q=(X,re)=>{for(let ee=X;ee<X+re;ee++)d.fill(0,ee*16,ee*16+16),d[ee*16+13]=-1e5,d[ee*16+15]=1;J(X,re)},te=(X,re)=>{const ee=X.b.n;d.copyWithin(re*16,X.at*16,(X.at+ee)*16),s&&(u.copyWithin(re*4,X.at*4,(X.at+ee)*4),p.copyWithin(re*4,X.at*4,(X.at+ee)*4),g.copyWithin(re*4,X.at*4,(X.at+ee)*4)),J(re,ee),X.at=re},ge=(X,re)=>{const ee=T.pop()??[0,0];ee[0]=X,ee[1]=re,E.push(ee)},ne=X=>{const re=E[X];for(let ee=X;ee<E.length-1;ee++)E[ee]=E[ee+1];E.pop(),T.push(re)},Ee=()=>{for(let X=0;X<E.length-1;)E[X][0]+E[X][1]===E[X+1][0]?(E[X][1]+=E[X+1][1],ne(X+1)):X++},ie=()=>{for(;E.length&&E[E.length-1][0]+E[E.length-1][1]===w;){const X=E.pop();w=X[0],T.push(X)}},we=(X,re,ee)=>{for(let ue=0,de=w*ee,Fe=h*ee;ue<Fe;ue++)if(X[de+ue]!==re[ue])return!1;return!0},Et=(X,re,ee)=>{for(let ue=0,de=w*ee,Fe=h*ee;ue<Fe;ue++)X[de+ue]=re[ue]},De=(X,re)=>{X.clearUpdateRanges(),X.addUpdateRange(0,h*re),X.needsUpdate=!0},ve=(X,re)=>{X.clearUpdateRanges();for(let ee=0;ee<O;ee+=2)I[ee]<y&&X.addUpdateRange(I[ee]*re,(Math.min(I[ee+1],y)-I[ee])*re);X.needsUpdate=!0};return{sorting:N,begin(){h=0,b++},push(X,re,ee=re.wear){R(h+1);const ue=i?M:d,de=i?S:u,Fe=i?A:p,Tt=i?B:g,Ut=h*16;for(let Ke=0;Ke<16;Ke++)ue[Ut+Ke]=X[Ke];if(s){const Ke=h*4,ia=re.paint,po=re.lamps;de[Ke]=ia[0],de[Ke+1]=ia[1],de[Ke+2]=ia[2],de[Ke+3]=re.who,Fe[Ke]=po[0],Fe[Ke+1]=po[1],Fe[Ke+2]=po[2],Fe[Ke+3]=po[3],Tt[Ke]=ee[0],Tt[Ke+1]=ee[1],Tt[Ke+2]=ee[2],Tt[Ke+3]=ee[3]}h++},keep(X){let re=m.get(X);re||(re=W.pop()??{b:null,at:-1,f:0},re.b=X,re.at=-1,m.set(X,re),v.push(re)),re.f=b},end(){if(!i){if(c.count=h,c.visible=h>0,!h)return;De(c.instanceMatrix,16),s&&(De(c.geometry.attributes.aPaint,4),De(c.geometry.attributes.aLights,4),De(c.geometry.attributes.aWear,4));return}O=0,U=0;let X=0;for(let ue=0;ue<v.length;ue++){const de=v[ue];if(de.f===b){de.at<0?D[U++]=de:v[X++]=de;continue}m.delete(de.b),de.at>=0&&(q(de.at,de.b.n),ge(de.at,de.b.n)),de.b=null,W.push(de)}v.length=X;let re=0;for(let ue=0;ue<E.length;ue++)re+=E[ue][1];if(re>Math.max(16,w/8)){T0(v);let ue=0;for(let de=0;de<v.length;de++){const Fe=v[de];Fe.at!==ue&&te(Fe,ue),ue+=Fe.b.n}for(;E.length;)T.push(E.pop());w=ue}for(let ue=0;ue<U;ue++){const de=D[ue],Fe=de.b.n;let Tt=0;for(;Tt<E.length&&E[Tt][1]<Fe;)Tt++;if(Tt<E.length){const Ut=E[Tt];de.at=Ut[0],Ut[1]===Fe?ne(Tt):(Ut[0]+=Fe,Ut[1]-=Fe)}else de.at=w,w+=Fe;for(;w+h>f;)c.count=Math.min(y,f),z(f*2);d.set(de.b.m,de.at*16),s&&(u.set(de.b.paint,de.at*4),p.set(de.b.lights,de.at*4),g.set(de.b.wear,de.at*4)),J(de.at,Fe),v.push(de),D[ue]=null}Dc(E),Ee(),T0(v),ie();for(let ue=0;ue<12&&E.length&&v.length;ue++){const de=E[0];let Fe=null;for(let Ke=v.length-1;Ke>=0&&v[Ke].at>de[0];Ke--)if(v[Ke].b.n<=de[1]){Fe=v[Ke];break}if(!Fe)break;const Tt=Fe.at,Ut=Fe.b.n;te(Fe,de[0]),de[1]===Ut?ne(0):(de[0]+=Ut,de[1]-=Ut),q(Tt,Ut),ge(Tt,Ut),Dc(E),Ee(),T0(v),ie()}for(;w+h>f;)c.count=Math.min(y,f),z(f*2);h&&!(we(d,M,16)&&(!s||we(u,S,4)&&we(p,A,4)&&we(g,B,4)))&&(Et(d,M,16),s&&(Et(u,S,4),Et(p,A,4),Et(g,B,4)),J(w,h)),y=w+h,c.count=y,c.visible=y>0;let ee=!1;for(let ue=0;ue<O;ue+=2)I[ue]<y&&(ee=!0,lf+=Math.min(I[ue+1],y)-I[ue]);ee&&(ve(c.instanceMatrix,16),s&&(ve(c.geometry.attributes.aPaint,4),ve(c.geometry.attributes.aLights,4),ve(c.geometry.attributes.aWear,4)))},get count(){return i?y:h},get mesh(){return c},fillAll(X){R(h+X.n);const re=i?M:d,ee=i?S:u,ue=i?A:p,de=i?B:g;re.set(X.m,h*16),s&&(ee.set(X.paint,h*4),ue.set(X.lights,h*4),de.set(X.wear,h*4)),h+=X.n},fill(X){R(h+X.length/16),(i?M:d).set(X,h*16),h+=X.length/16},dispose(){e.remove(c),c.dispose(),c.geometry.dispose(),t.dispose()}}}function pv(e,t){const o={},a=[],s=[],r=new Set;let n=1/0;for(const i of e)if(!i.hidden){if(!i.under){(o[i.type]??=[]).push(i);continue}r.add(i.garage),i.y-(t.get(i.garage)?.y0??i.y)>1?(s.push(i),n=Math.min(n,i.y)):a.push(i)}for(const i in o){const l=o[i],c=l.length,f={n:c,m:new Float32Array(c*16),paint:new Float32Array(c*4),lights:new Float32Array(c*4),wear:new Float32Array(c*4)};l.forEach((h,d)=>{f.m.set(h.matrix,d*16);const u=h.paint;f.paint.set([u[0],u[1],u[2],h.who],d*4),f.lights.set(h.lamps,d*4),f.wear.set(h.wear,d*4)}),o[i]=f}return{by:o,covered:a,up:s,low:n,ids:r}}const tr=26,Ec=e=>[e.near,e.mid,e.low,e.far,e.shadow,...e.shades,e.shadowOld,e.shadeOld];function gv(e,t=null){const o={};for(const a of e)!a.hidden&&!t?.(a)&&(o[a.type]??=[]).push(a);for(const a in o){const s=o[a],r=new Float32Array(s.length*16);s.forEach((n,i)=>r.set(n.matrix,i*16)),o[a]=r}return o}function vv(){const t=new Uint8Array(16384);for(let a=0;a<64;a++)for(let s=0;s<64;s++){const r=Math.abs(s/63*2-1),n=Math.abs(a/63*2-1),i=Ka(Math.max(0,r-.55)/.45,Math.max(0,n-.72)/.28),l=Math.pow(L0(1-i,0,1),1.7)*.78;t.set([0,0,0,Math.round(l*255)],(a*64+s)*4)}const o=new rs(t,64,64);return o.magFilter=o.minFilter=$e,o.needsUpdate=!0,o}const bo=new je,Jr=new ks,k0=new Mi(0,0,0,"YXZ"),Tc=new fe,mv=new fe(1,1,1),Ia=new je,bv=new fe,xv={2:[.95,.95,.95,.95,.95,.92,.85,.7,.58,.55,.55,.55,.55,.55,.55,.58,.65,.75,.85,.9,.92,.94,.95,.95],3:[.92,.92,.92,.92,.92,.9,.85,.75,.65,.62,.62,.62,.62,.62,.62,.65,.7,.78,.85,.88,.9,.91,.92,.92],4:[.05,.05,.05,.05,.05,.08,.25,.6,.88,.92,.92,.9,.85,.88,.9,.88,.75,.45,.22,.14,.1,.08,.06,.05],5:[.05,.04,.04,.04,.04,.05,.1,.2,.35,.5,.65,.75,.82,.8,.75,.75,.78,.82,.78,.65,.48,.3,.15,.08],6:[.3,.28,.26,.25,.25,.27,.35,.55,.78,.9,.94,.96,.97,.96,.95,.93,.9,.86,.84,.8,.72,.6,.46,.36]},kc=(e,t)=>{const o=xv[e.park];if(!o)return!0;const a=(Math.floor(t)%24+24)%24,s=t-Math.floor(t);return e.chance<o[a]*(1-s)+o[(a+1)%24]*s};let Rc=12;function R0(e,t,o,a=2.2,s=0,r=.07*e){return e<=0||o<1?!1:t>0?.15+(t-.15)*e/o>3.2+1.75+.07*e:a+(t-a)*e/o<s-r}function g8(e,{scale:t=1,cull:o=()=>!1}={}){const a=new Na;a.name="Vehicles",a.matrixAutoUpdate=!1,e.add(a);const s={uViewer:{value:new fe},uTime:{value:0}},r=Object.fromEntries(Object.entries(hv).map(([x,k])=>[x,k.map((P,G)=>x==="far"&&G>1||P<0?P:P*t)])),n=[r.near[3],r.mid[0],r.mid[3],r.low[0],r.low[3],r.far[0],r.far[3],Zr],i=Object.fromEntries(tn.filter(x=>!Ao[x].trailer).map(x=>[x,iv(x)])),l=Object.fromEntries(Object.entries(r).map(([x,k])=>[x,D0(s,k)])),c={},f=(x,k)=>i[x]?c[x+k]??=D0(s,r[k],{skin:i[x],inside:k==="near"}):l[k],h=D0(s,r.near,{wheel:!0}),d=new rn({colorWrite:!1,depthWrite:!1}),u={},p={},g=[],v=[],m=[],b=[];let y=!1;const w=typeof location>"u"||new URLSearchParams(location.search).get("prime")!=="0";function C(){y=!0;for(const k of tn){const P=Q=>Jn(rf(k,Q),Ao[k]),G=Q=>Q.clone().scale(.95,.965,.975).translate(0,.02,0),F=P("low"),V=P("far"),K={paint:!1,castShadow:!0,receiveShadow:!1,persist:!0},_={persist:!0};u[k]={near:To(a,P("near"),f(k,"near"),24,_),mid:To(a,P("mid"),f(k,"mid"),48,_),low:To(a,F,f(k,"low"),64,_),far:To(a,V,f(k,"far"),128,_),shadow:To(a,G(F),d,32,{...K,inMap:Q=>Q===0}),shades:[0,1,2].map(Q=>To(a,G(V),d,64,{...K,inMap:j=>j>=1&&j>=Q})),shadowOld:To(a,G(F),d,8,{...K,persist:!1}),shadeOld:To(a,G(V),d,8,{...K,persist:!1}),cast:[[],[],[]],blocks:[[],[],[]],castN:[0,0,0],blockN:[0,0,0]}}for(const k of Object.values(u))g.push(k),v.push(Ec(k));const x={};for(const k of tn)x[Ao[k].wheel]??=k;for(const k of uv)if(x[k]){const P=of({...Ao[x[k]],radius:1});p[k]=To(a,Jn(P),h,96,{persist:!0})}m.push(...Object.values(p))}const M=new rn({map:vv(),transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});M.onBeforeCompile=x=>{x.uniforms.uViewer=s.uViewer,x.vertexShader=x.vertexShader.replace("#include <common>",`#include <common>
uniform vec3 uViewer;varying float vDist;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);`),x.fragmentShader=x.fragmentShader.replace("#include <common>",`#include <common>
varying float vDist;`).replace("#include <alphamap_fragment>",`diffuseColor.a*=1.-smoothstep(${Zr*.55},${Zr-4}.,vDist);`)},M.customProgramCacheKey=()=>"game-contact";const S=_g(a),A=To(a,new sa(1,1).rotateX(-Math.PI/2),M,96,{paint:!1,receiveShadow:!1,persist:!0}),B=new Set,E=new Set,L=new Map,N=new Map,z=new Set,R={covered:1,shade:1,keep:!0,shutKept:!0,shadeKept:!0,liveKept:!0,sight:!1,cellCasts:!0},I={liveMade:0,shutKept:0,coveredKept:0,coveredLive:0,loose:0,picMade:0,deepMade:0,deepKept:0,live:0,written:0,why:{}},D=.5,T=32;function W(x,k=!1){const P=k?"deck":"grid";if(x[P]?.v===x.v)return x[P];const G=x.x0-4,F=x.z0-4,V=Math.ceil((x.x1-x.x0+8)/D)+1,K=Math.ceil((x.z1-x.z0+8)/D)+1,_=new Uint8Array(V*K),Q=new Map;for(const oe of x.cars){const le=Math.round((oe.yaw%Math.PI+Math.PI)%Math.PI/(Math.PI/90))%90;Q.has(le)||Q.set(le,[]),Q.get(le).push(oe)}const j=new Set,xe=[];for(const oe of[...Q.keys()].sort((le,$)=>Q.get($).length-Q.get(le).length||le-$)){if(j.has(oe))continue;const le=[oe,(oe+1)%90,(oe+89)%90].filter($=>Q.has($)&&!j.has($));for(const $ of le)j.add($);xe.push(le)}for(const oe of xe){const le=oe.reduce((se,Ze)=>Q.get(Ze).length>Q.get(se).length?Ze:se,oe[0]),$=le*Math.PI/90,Te=Math.sin($),Ve=Math.cos($),ce=Ve,ke=-Te,ye=oe.flatMap(se=>Q.get(se)).map(se=>(se.along=[ce,ke],{u:se.x*ce+se.z*ke,v:se.x*Te+se.z*Ve})).sort((se,Ze)=>se.v-Ze.v),me=[];for(const se of ye){const Ze=me.at(-1);Ze&&se.v-Ze.first<.8?(Ze.us.push(se.u),Ze.sum+=se.v):me.push({us:[se.u],sum:se.v,first:se.v})}const Se=me.map(se=>{se.v=se.sum/se.us.length,se.us.sort((ct,xt)=>ct-xt);const Ze=[[se.us[0],se.us[0]]];for(const ct of se.us){const xt=Ze.at(-1);ct-xt[1]<=20?xt[1]=ct:Ze.push([ct,ct])}return Ze}),Me=[];me.forEach((se,Ze)=>{for(const[ct,xt]of Se[Ze])Me.push([ct-1.2,xt+1.2,se.v-2.4,se.v+2.4]);for(let ct=Ze+1;ct<Math.min(me.length,k?1/0:Ze+2);ct++){const xt=me[ct];if(xt.v-se.v>14)break;if(xt.v-se.v>(k?0:8))for(const[Do,so]of Se[Ze])for(const[go,Ca]of Se[ct]){const fa=Math.max(Do,go)-1.2,I1=Math.min(so,Ca)+1.2;I1>fa&&Me.push([fa,I1,se.v,xt.v])}}});const He=(se,Ze,ct)=>{const xt=Ze*ce+ct*ke,Do=Ze*Te+ct*Ve;return xt>=se[0]&&xt<=se[1]&&Do>=se[2]&&Do<=se[3]};for(const se of Me){let Ze=1/0,ct=-1/0,xt=1/0,Do=-1/0;for(const[so,go]of[[se[0],se[2]],[se[1],se[2]],[se[0],se[3]],[se[1],se[3]]]){const Ca=so*ce+go*Te,fa=so*ke+go*Ve;Ze=Math.min(Ze,Ca),ct=Math.max(ct,Ca),xt=Math.min(xt,fa),Do=Math.max(Do,fa)}for(let so=Math.max(0,Math.floor((xt-F)/D));so<=Math.min(K-1,Math.floor((Do-F)/D));so++)for(let go=Math.max(0,Math.floor((Ze-G)/D));go<=Math.min(V-1,Math.floor((ct-G)/D));go++){const Ca=G+go*D,fa=F+so*D;He(se,Ca,fa)&&He(se,Ca+D,fa)&&He(se,Ca,fa+D)&&He(se,Ca+D,fa+D)&&(_[so*V+go]=1)}}}x[P]={v:x.v,x0:G,z0:F,nx:V,nz:K,cells:_};for(const oe of x.cars)oe[k?"deckInset":"inset"]=null;return x[P]}const O=[0,0];function U(x,k,P,G=!1){const F=G?"deckInset":"inset";if(x[F]?.[P]>=0)return x[F][P];if(O[+G]<=0)return null;const V=W(k,G),K=P*2*Math.PI/T,_=Math.cos(K),Q=Math.sin(K);x[F]??=new Float32Array(T).fill(-1);let j=0;for(;j<200;j+=D){const xe=Math.floor((x.x+_*j-V.x0)/D),oe=Math.floor((x.z+Q*j-V.z0)/D);if(xe<0||oe<0||xe>=V.nx||oe>=V.nz||!V.cells[oe*V.nx+xe])break}return O[+G]-=j/D+1,x[F][P]=j}function J(x,k,P,G){const F=N.get(x.garage);if(!F)return!1;const V=k-x.x,K=G-x.z,_=Ka(V,K);if(_<1)return!1;const Q=(Math.atan2(K,V)/(2*Math.PI/T)+T)%T,j=Math.floor(Q)%T,xe=U(x,F,j),oe=xe===null?null:U(x,F,(j+1)%T);if(oe===null)return!1;const le=Math.min(xe,oe)*.98,$=x.along?Math.abs(V*x.along[0]+K*x.along[1])/_:1;return R0(le,P-x.y,_,x.spec.tall??x.spec.height,x.y-F.y0>1?1:0,.07*$*le)}function q(x,k,P,G,F,V=F){const K=N.get(x.garage);if(!K)return 2;const _=k-x.x,Q=G-x.z,j=Ka(_,Q);if(j<1)return 0;const xe=(Math.atan2(Q,_)/(2*Math.PI/T)+T)%T,oe=Math.floor(xe)%T,le=U(x,K,oe),$=le===null?null:U(x,K,(oe+1)%T);if($===null)return-1;const Te=Math.min(le,$)*.98,Ve=x.along?Math.abs(_*x.along[0]+Q*x.along[1])/j:1,ce=P-x.y,ke=x.spec.tall??x.spec.height,ye=x.y-K.y0>1?1:0,me=R0(Te,ce,j,ke,ye,.07*Ve*Te)?1:0;if(Te<=0||Math.abs(ce)<=V||j<=2*F)return me;const Se=F/(j-F)/(2*Math.PI/T),Me=xe-Math.floor(xe);if(Math.min(Me,1-Me)<=Se)return me;const He=ce>0?.15+(ce-.15)*Te/j-(4.95+.07*Te):ke+(ce-ke)*Te/j-(ye-.07*Ve*Te),se=Te/(j-F)*V+(Math.abs(ce>0?ce-.15:ce-ke)+V)*Te/(j*(j-F))*F+(ce>0?0:.07*Te/(j-F)*F);return me+(Math.abs(He)>se*1.05?2:0)}const te=[8,4,2,1];function ge(x,k,P,G){if(!R.shutKept)return J(x,k,P,G);const F=x.kept,V=N.get(x.garage);if(F&&F.b===V&&F.v===V?.v&&(F.x-k)**2+(F.z-G)**2<F.m*F.m&&Math.abs(F.y-P)<F.ym)return I.shutKept++,F.a;if(x.kept=null,!V)return!1;const K=k-x.x,_=G-x.z,Q=Ka(K,_);if(Q<1)return!1;const j=(Math.atan2(_,K)/(2*Math.PI/T)+T)%T,xe=Math.floor(j)%T,oe=U(x,V,xe),le=oe===null?null:U(x,V,(xe+1)%T);if(le===null)return!1;const $=Math.min(oe,le)*.98,Te=x.along?Math.abs(K*x.along[0]+_*x.along[1])/Q:1,Ve=P-x.y,ce=x.spec.tall??x.spec.height,ke=x.y-V.y0>1?1:0,ye=R0($,Ve,Q,ce,ke,.07*Te*$);if($<=0)return ye;const me=j-Math.floor(j),Se=Math.min(me,1-me),Me=Ve>0?.15+(Ve-.15)*$/Q-(4.95+.07*$):ce+(Ve-ce)*$/Q-(ke-.07*Te*$);for(const He of te){const se=Math.min(He,Wa);if(Math.abs(Ve)<=se||Q<=2*He||Se<=He/(Q-He)/(2*Math.PI/T))continue;const Ze=$/(Q-He)*se+(Math.abs(Ve>0?Ve-.15:Ve-ce)+se)*$/(Q*(Q-He))*He+(Ve>0?0:.07*$/(Q-He)*He);if(Math.abs(Me)>Ze*1.05)return x.kept={x:k,y:P,z:G,m:He,ym:se,a:ye,b:V,v:V.v},ye}return ye}function ne(x){if(!x.under)return!1;const k=N.get(x.garage),P=N0(),G=j5();if(!k||!G)return!1;if(x.darkAt===P&&x.darkOf===k.v)return x.dark;const F=Ka(G.x,G.z),V=(Math.atan2(G.z,G.x)/(2*Math.PI/T)+T)%T,K=Math.floor(V)%T,_=U(x,k,K,!0),Q=_===null?null:U(x,k,(K+1)%T,!0);if(Q===null)return null;const j=x.spec,xe=Math.min(_,Q)*.98,oe=Ka(Math.max(j.front,-j.end),j.width/2);if(k.rampOf!==k.v){const le=new Set;for(const $ of k.cars)le.add(Math.round(($.y-k.y0)*10));k.ramp=le.size>12,k.rampOf=k.v}return x.darkAt=P,x.darkOf=k.v,x.dark=G.y>.02&&.15+(xe-oe)*G.y/Math.max(F,.001)>3.2+(k.ramp?3.5:0)+.07*xe}function Ee(x){for(let k=0;k<x.length;k++){const P=x[k];if(N.get(P[0])!==P[1]||P[1].v!==P[2])return!1}return!0}function ie(x){for(let k=0;k<x.length;k++){const P=x[k],G=P[0];if(N.get(G.id)!==G||G.v!==P[1])return!1}return!0}const we=x=>R.shade===2?x.under:R.shade===1&&ne(x)===!0;function Et(x){const k=R.shade,P=(x.blocks??={})[k],G=N0();if(P&&(k!==1||P.v===G&&!P.pending&&Ee(P.gs)))return P.by;let F=0;const V=new Map,K=gv(x.list,k===1?_=>{if(!_.under)return!1;const Q=N.get(_.garage);Q&&V.set(_.garage,[_.garage,Q,Q.v]);const j=ne(_);return j===null&&F++,j===!0}:k===2?_=>_.under:null);for(const _ in K)K[_]={n:K[_].length/16,m:K[_]};return x.blocks[k]={by:K,v:G,pending:F,gs:[...V.values()]},K}const De=new Map,ve=new Float32Array(4);function X(x){if(!De.has(x)){const{body:k,door:P,hinge:G}=cv(x);De.set(x,{body:To(a,Jn(k,Ao[x]),f(x,"near"),2),door:To(a,Jn(P),f(x,"near"),2),hinge:G}),b.push(De.get(x))}return De.get(x)}function re(x){x.q?Jr.set(x.q[0],x.q[1],x.q[2],x.q[3]):Jr.setFromEuler(k0.set(x.pitch||0,x.yaw||0,x.roll||0)),bo.compose(Tc.set(x.x,x.y,x.z),Jr,mv),bo.toArray(x.matrix)}function ee({type:x="sedan",x:k=0,y:P=0,z:G=0,yaw:F=0,pitch:V=0,roll:K=0,paint:_=[.5,.5,.5],fixed:Q=!1}){Ao[x]||(x="sedan");const j={type:x,spec:Ao[x],x:k,y:P,z:G,yaw:F,pitch:V,roll:K,paint:_,fixed:Q,matrix:new Float32Array(16),lamps:[0,0,0,0],lights:{head:0,brake:0,turn:0,reverse:0},wear:new Float32Array(4),spin:0,lost:0,door:0,hubs:null,q:null,wheelAngle:0,steer:0,hidden:!1,who:Q?-1-Math.abs(Math.sin(k*12.9+G*78.2)):0,char:0,basePaint:_};return re(j),B.add(j),E.add(j),j}function ue(x){if(x.garage){const P=N.get(x.garage);P&&(P.cars.delete(x),P.v++,--P.n||N.delete(x.garage)),x.garage=0}const k=x.cell;if(k){const P=k.list.indexOf(x);P>=0&&(k.list.splice(P,1),k.blocks=k.draw=k.pic=null,Fe++),k.list.length||L.delete(k.key),x.cell=null}return E.delete(x),B.delete(x)}const de=48;let Fe=0;function Tt(x){const k=Math.floor(x.x/de),P=Math.floor(x.z/de),G=`${k},${P}`;let F=L.get(G);F||L.set(G,F={key:G,x:(k+.5)*de,y:x.y,z:(P+.5)*de,y0:x.y,y1:x.y,r:0,list:[]}),F.y0=Math.min(F.y0,x.y),F.y1=Math.max(F.y1,x.y),F.y=(F.y0+F.y1)/2,F.r=Ka(de*.7072+4,(F.y1-F.y0)/2+2),F.list.push(x),F.blocks=F.draw=F.pic=null,x.cell=F,E.delete(x),Fe++}function Ut(x,k,P,G){for(let F=Math.floor((k-P)/de);F<=Math.floor((k+P)/de);F++)for(let V=Math.floor((x-P)/de);V<=Math.floor((x+P)/de);V++){const K=L.get(`${V},${F}`);if(K)for(const _ of K.list)_.fixed&&!_.hidden&&(_.x-x)**2+(_.z-k)**2<P*P&&G(_)}}const Ke=new Set,ia=(x,k)=>`${Math.round(x*4)},${Math.round(k*4)}`;function po(x){if(!x.parked)return x;Ke.add(ia(x.x,x.z));const k=ee({...x,fixed:!1});return k.wear.set(x.wear),k.home=[x.x,x.z],k.steer=x.steer,ue(x),k}const Ir=new Map;function Pr(x,k=null){const{spec:P}=x,G=p[P.wheel],F=x.matrix;ve[0]=E5(16,42,Math.abs(x.spin)),ve[3]=x.wear[3];let V=Ir.get(P);V||Ir.set(P,V=nf(P));for(let K=0;K<V.length*2;K++){if(K<4&&x.lost>>K&1)continue;const _=V[K>>1],Q=_[0],j=_[1],xe=_[2],oe=_[3],le=K%2?-1:1;k0.set(0,0,0),Jr.setFromEuler(k0.set(le>0?x.wheelAngle:-x.wheelAngle,(K<2&&!P.trailer?x.steer:0)+(le>0?0:Math.PI),0,"YXZ"));for(let $=0;$<(oe?2:1);$++)Ia.compose(Tc.set(le*(Q-$*j*.64),x.hubs&&K<4?x.hubs[K]:j,xe),Jr,bv.setScalar(j)),bo.fromArray(F).multiply(Ia),k?k(G,bo.elements,x,ve):G.push(bo.elements,x,ve)}}const kt=8,Wa=1,Pi=.1,cf=Math.cos(Pi),x1=2;let zr=0;const ff=(x,k)=>x===k||!!x&&!!k&&x[3]===k[3]&&x[0]*k[0]+x[1]*k[1]+x[2]*k[2]>=cf;let zi=0,Qa=0,la=0,So=0,ca=0,w1=0,En=null,fs=null,Tn=null,kn=null;const y1=new Map,ds=[],Lr=[],Li=[],Wo=[],Fr=[0,0,0,0],df=new Uint8Array(0),hf=[],Fi=()=>{zi++,Qa=0,la=0,So=0},Co=(x,k)=>{let P=y1.get(x);P||y1.set(x,P={list:x,a:[],n:0,stamp:0}),P.stamp!==zi&&(P.stamp=zi,P.n=0,ds[Qa++]=P),P.a[P.n++]=k},A1=(x,k)=>{if(!k||x.n!==k.length)return!1;for(let P=0;P<x.n;P++)if(x.a[P]!==k[P])return!1;return!0},Ni=()=>{for(let x=0;x<Qa;x++){const k=ds[x];for(let P=0;P<k.n;P++)k.a[P]=null;k.n=0,ds[x]=null}for(let x=0;x<la;x++)Lr[x]=null;for(let x=0;x<So;x++)Wo[x]=null;Qa=la=So=0},M1=x=>{for(let k=0;k<la;k++)if(Lr[k]===x)return;Lr[la]=x,Li[la++]=x.v},S1=x=>{if(x&&x.length===la){let P=0;for(;P<la&&x[P][0]===Lr[P]&&x[P][1]===Li[P];)P++;if(P===la)return x}const k=[];for(let P=0;P<la;P++)k.push([Lr[P],Li[P]]);return k},C1=x=>{const k=x??new Map;k.clear();for(let P=0;P<So;P+=2)k.set(Wo[P],Wo[P+1]);return k},uf=x=>{if(x<=w1)return;const k=Math.max(64,x*2),P=(G,F)=>{const V=new Float32Array(k*F);return G&&V.set(G),V};En=P(En,16),fs=P(fs,4),Tn=P(Tn,4),kn=P(kn,4),w1=k},Oi=(x,k,P)=>{uf(ca+1),En.set(x,ca*16);const G=k.paint,F=ca*4;fs[F]=G[0],fs[F+1]=G[1],fs[F+2]=G[2],fs[F+3]=k.who,Tn.set(k.lamps,F),kn.set(P,F),ca++},pf=(x,k,P,G)=>Oi(k,P,G),gf=()=>({n:ca,m:En.slice(0,ca*16),paint:fs.slice(0,ca*4),lights:Tn.slice(0,ca*4),wear:kn.slice(0,ca*4)}),D1=x=>{const k=x.n,P={n:k,m:new Float32Array(k*16),paint:new Float32Array(k*4),lights:new Float32Array(k*4),wear:new Float32Array(k*4)};for(let G=0;G<k;G++){const F=x.a[G];P.m.set(F.matrix,G*16);const V=F.paint;P.paint[G*4]=V[0],P.paint[G*4+1]=V[1],P.paint[G*4+2]=V[2],P.paint[G*4+3]=F.who,P.lights.set(F.lamps,G*4),P.wear.set(F.wear,G*4)}return P},vf=x=>{for(let k=0;k<n.length;k++)if(Math.abs(x-n[k])<kt)return!0;return!1};function mf(x,k,P,G,F){const V=x.pic;if(V&&V.rule===R.covered&&V.sight===R.sight&&(V.x-k)**2+(V.y-P)**2+(V.z-G)**2<kt*kt&&ff(V.cone,F)&&(!V.gs.length||Math.abs(V.y-P)<Wa&&ie(V.gs)))return V;if(zr>=x1)return null;const K=performance.now();try{return bf(x,k,P,G,F,V)}finally{zr+=performance.now()-K}}function bf(x,k,P,G,F,V){I.picMade++,Fi();const K=[],_=[],Q=r.near[3],j=x.list;let xe=null;F&&(Fr[0]=F[0],Fr[1]=F[1],Fr[2]=F[2],Fr[3]=F[3]+Pi,xe=Fr);let oe=!1;for(let Ve=0;Ve<j.length;Ve++){const ce=j[Ve];if(ce.hidden)continue;if(!ce.fixed||ce.door>.005){oe=!0;break}const ke=ce.x-k,ye=ce.y-P,me=ce.z-G,Se=hs(ke,ye,me),Me=u[ce.type],He=ce.under&&R.covered<3;if(!(Se>r.far[3]+kt)){if(xe){if(!Ns(xe,ke,ye,me,Se,6+kt))continue;if(!(Se>kt*1.2&&Math.acos(Math.max(-1,Math.min(1,(ke*F[0]+ye*F[1]+me*F[2])/Se)))+Math.asin(kt/Se)<F[3]-Pi)){_.push(ce);continue}}if(vf(Se)){_.push(ce);continue}if(Se<Q&&(Co(Me.near,ce),Co(p[ce.spec.wheel],ce)),Se>r.mid[0]&&Se<r.mid[3]&&Co(Me.mid,ce),!He)Se>r.low[0]&&Se<r.low[3]&&Co(Me.low,ce),Se>r.far[0]&&Co(Me.far,ce);else if(Se>r.low[0]){const se=N.get(ce.garage),Ze=Se<r.low[3],ct=Se>r.far[0];if(se&&k>se.x0-12-kt&&k<se.x1+12+kt&&G>se.z0-12-kt&&G<se.z1+12+kt&&P>se.y0-6-kt&&P<se.y1+14+kt)K.push(ce);else{se&&M1(se);let xt=!0,Do=!1,so=!1;if(ct&&ce.y-(se?.y0??ce.y)>1&&(Do=P-ce.y<3.2,Math.abs(P-ce.y-3.2)<=Wa&&(xt=!1)),Ze||ct&&!Do){if(R.covered===2)so=!0;else if(R.sight){const go=q(ce,k,P,G,kt,Wa);go<0?xt=!1:(so=(go&1)===1,go<2&&(xt=!1))}}xt?(I.coveredKept++,Ze&&!so&&Co(Me.low,ce),ct&&!(so||Do)&&Co(Me.far,ce)):(K.push(ce),I.coveredLive++)}}Se<Zr&&!ce.airborne&&Co(A,ce)}}const le=[];if(!oe)for(let Ve=0;Ve<Qa;Ve++){const ce=ds[Ve],ke=ce.list,ye=V?.cars.get(ke);if(A1(ce,ye?.cars)){le.push([ke,ye.b]),Wo[So++]=ke,Wo[So++]=ye;continue}if(ca=0,ke===A)for(let Se=0;Se<ce.n;Se++){const Me=ce.a[Se],He=Me.spec;bo.fromArray(Me.matrix),Ia.makeScale(He.width*1.5,1,(He.front-He.end)*1.16),Ia.setPosition(0,.02,(He.front+He.end)/2),bo.multiply(Ia),Oi(bo.elements,Me,Me.wear)}else if(m.includes(ke))for(let Se=0;Se<ce.n;Se++)Pr(ce.a[Se],pf);else for(let Se=0;Se<ce.n;Se++){const Me=ce.a[Se];Oi(Me.matrix,Me,Me.wear)}const me=gf();le.push([ke,me]),Wo[So++]=ke,Wo[So++]={b:me,cars:ce.a.slice(0,ce.n)}}I.loose+=_.length;let $=null;F&&($=V?.cone??[0,0,0,0],$[0]=F[0],$[1]=F[1],$[2]=F[2],$[3]=F[3]);const Te={x:k,y:P,z:G,cone:$,rule:R.covered,sight:R.sight,gs:S1(V?.gs),live:oe,blocks:le,covered:K,loose:_,cars:C1(V?.cars)};return Ni(),x.pic=Te}function xf(x,k,P,G,F,V){const K=x.deep,_=!k&&P&&R.covered<3&&F-x.low<3.2;if(K){const j=K.low!==k||K.far!==P||K.skipUp!==_||K.rule!==R.covered||K.sight!==R.sight?"flags":K.firm?(K.x-G)**2+(K.z-V)**2>=kt*kt?"move":Math.abs(K.y-F)>=Wa?"height":ie(K.gs)?null:"garage":"firm";if(!j)return I.deepKept++,K;I.why[j]=(I.why[j]??0)+1}else I.why.none=(I.why.none??0)+1;if(zr>=x1)return null;const Q=performance.now();try{return wf(x,k,P,G,F,V,K,_)}finally{zr+=performance.now()-Q}}function E1(x,k,P,G,F,V,K){const _=u[x.type],Q=x.under&&R.covered<3,j=N.get(x.garage);j&&M1(j);let xe=!0,oe=!1,le=!1;if(Q&&P&&x.y-(j?.y0??x.y)>1&&(oe=F-x.y<3.2,Math.abs(F-x.y-3.2)<=Wa&&(xe=!1)),Q&&(k||P&&!oe)){if(R.covered===2)le=!0;else if(R.sight){const $=q(x,G,F,V,kt,Wa);$<0?xe=!1:(le=($&1)===1,$<2&&(xe=!1))}}if(!xe){K.push(x);return}k&&!le&&Co(_.low,x),P&&!(le||oe)&&Co(_.far,x)}function wf(x,k,P,G,F,V,K,_){I.deepMade++,Fi();const Q=[];for(let le=0;le<x.covered.length;le++)E1(x.covered[le],k,P,G,F,V,Q);if(!_)for(let le=0;le<x.up.length;le++)E1(x.up[le],k,P,G,F,V,Q);const j=[];for(let le=0;le<Qa;le++){const $=ds[le],Te=$.list,Ve=K?.cars.get(Te);if(A1($,Ve?.cars))j.push([Te,Ve.b]),Wo[So++]=Te,Wo[So++]=Ve;else{const ce=D1($);j.push([Te,ce]),Wo[So++]=Te,Wo[So++]={b:ce,cars:$.a.slice(0,$.n)}}}const xe=!(P&&!k&&R.covered<3&&Math.abs(F-x.low-3.2)<=Wa);I.live+=Q.length;const oe={x:G,y:F,z:V,low:k,far:P,skipUp:_,rule:R.covered,sight:R.sight,firm:xe,gs:S1(K?.gs),blocks:j,live:Q,cars:C1(K?.cars)};return Ni(),x.deep=oe}let T1=-1e9,Ma=0,Qo=0,Sa=0,Rn=null,Bn=0;const k1=r.far[3],yf=r.mid[3];function In(x,k,P,G){if(P<3&&!we(x)){const F=u[x.type];F.cast[P][F.castN[P]++]=x}G&&R1(x,k)}function R1(x,k){const P=u[x.type];if(k<r.near[3]){if(x.door>.005){const Q=X(x.type),j=Q.hinge;Q.body.push(x.matrix,x),bo.fromArray(x.matrix).multiply(Ia.makeRotationY(-x.door).setPosition(j[0],j[1],j[2])),Q.door.push(bo.elements,x)}else P.near.push(x.matrix,x);Pr(x)}k>r.mid[0]&&k<r.mid[3]&&P.mid.push(x.matrix,x);const G=k>r.low[0]&&k<r.low[3],F=k>r.far[0],V=k>r.low[0]&&x.under&&R.covered<3&&!z.has(x.garage),K=V&&F&&Qo-x.y<3.2&&x.y-(N.get(x.garage)?.y0??x.y)>1,_=V&&(G||F&&!K)&&(R.covered===2||R.sight&&ge(x,Ma,Qo,Sa));if(G&&!_&&P.low.push(x.matrix,x),F&&!(_||K)&&P.far.push(x.matrix,x),k<Zr&&!x.airborne){const Q=x.spec;bo.fromArray(x.matrix),Ia.makeScale(Q.width*1.5,1,(Q.front-Q.end)*1.16),Ia.setPosition(0,.02,(Q.front+Q.end)/2),bo.multiply(Ia),A.push(bo.elements,x)}}function Af(x,k){const P=k>r.low[0]&&k<r.low[3],G=k>r.far[0];if(!P&&!G)return 0;const F=x.under&&R.covered<3&&!z.has(x.garage),V=F&&G&&Qo-x.y<3.2&&x.y-(N.get(x.garage)?.y0??x.y)>1,K=F&&(P||G&&!V)&&(R.covered===2||R.sight&&ge(x,Ma,Qo,Sa));return(P&&!K?1:0)|(G&&!(K||V)?2:0)}function Mf(x,k){const P=x.live.length;(!x.sig||x.sig.length!==P)&&(x.sig=P?new Uint8Array(P).fill(255):df,x.liveBlocks=null);let G=!!x.liveBlocks;for(let V=0;V<P;V++){const K=Af(x.live[V],k);K!==x.sig[V]&&(x.sig[V]=K,G=!1)}if(!G){Fi();for(let K=0;K<P;K++){const _=x.live[K],Q=u[_.type];x.sig[K]&1&&Co(Q.low,_),x.sig[K]&2&&Co(Q.far,_)}let V=hf;if(Qa){V=[];for(let K=0;K<Qa;K++)V.push([ds[K].list,D1(ds[K])])}Ni(),x.liveBlocks=V,I.liveMade++}const F=x.liveBlocks;for(let V=0;V<F.length;V++)F[V][0].keep(F[V][1])}function B1(x,k){const P=u[x.type],G=k>r.low[0]&&k<r.low[3],F=k>r.far[0];if(!G&&!F)return;const V=x.under&&R.covered<3&&!z.has(x.garage),K=V&&F&&Qo-x.y<3.2&&x.y-(N.get(x.garage)?.y0??x.y)>1,_=V&&(G||F&&!K)&&(R.covered===2||R.sight&&ge(x,Ma,Qo,Sa));G&&!_&&P.low.push(x.matrix,x),F&&!(_||K)&&P.far.push(x.matrix,x)}const Sf=(x,k)=>{Ma>x.x0-12&&Ma<x.x1+12&&Sa>x.z0-12&&Sa<x.z1+12&&Qo>x.y0-6&&Qo<x.y1+14&&z.add(k)};function Cf(x){if(x.hidden)return;const k=x.x-Ma,P=x.y-Qo,G=x.z-Sa,F=hs(k,P,G);if(F>k1)return;if(!x.fixed){re(x);const K=x.lights,_=x.lamps;_[0]=Wi(_[0],K.head,6,Bn),_[1]=Wi(_[1],K.brake,18,Bn),_[2]=K.turn,_[3]=Wi(_[3],K.reverse,10,Bn)}const V=!Rn||Ns(Rn,k,P,G,F,6);In(x,F,Js(x.x,x.y,x.z,tr),V),V&&!x.fixed&&S.push(x,F,Ma,Sa)}function Df(x){const k=Ma,P=Qo,G=Sa,F=Rn,V=k1,K=yf,_=x.x-k,Q=x.y-P,j=x.z-G,xe=hs(_,Q,j);if(xe-x.r>V)return;const oe=!F||Ns(F,_,Q,j,xe,x.r),le=Js(x.x,x.y,x.z,x.r+tr),$=xe+x.r<=V,Te=!R.cellCasts&&le===0&&Js(x.x,x.y,x.z,tr-x.r)!==0;if(le<3&&$&&!Te){const ke=Et(x);for(const ye in ke){const me=u[ye];me.blocks[le][me.blockN[le]++]=ke[ye]}}if(!oe&&($&&!Te||le>2))return;const Ve=xe-x.r>K&&xe+x.r<V;if(xe-x.r>K&&oe&&!Te&&($||le>2)){const ke=x.draw??=pv(x.list,N),ye=xe>r.low[0]&&xe<r.low[3],me=xe>r.far[0];if(R.keep)for(const Me in ke.by){const He=ke.by[Me];ye&&u[Me].low.keep(He),me&&u[Me].far.keep(He)}else for(const Me in ke.by){const He=ke.by[Me];ye&&u[Me].low.fillAll(He),me&&u[Me].far.fillAll(He)}let Se=!1;if(z.size){for(const Me of ke.ids)if(z.has(Me)){Se=!0;break}}if(R.keep&&!Se){const Me=xf(ke,ye,me,k,P,G);if(Me){const He=Me.blocks;for(let se=0;se<He.length;se++)He[se][0].keep(He[se][1]);if(R.liveKept)Mf(Me,xe);else for(let se=0;se<Me.live.length;se++)B1(Me.live[se],xe);return}}for(let Me=0;Me<ke.covered.length;Me++)In(ke.covered[Me],xe,3,!0);if(!ye&&me&&R.covered<3&&!Se&&P-ke.low<3.2)return;for(let Me=0;Me<ke.up.length;Me++)In(ke.up[Me],xe,3,!0);return}const ce=!Ve&&oe&&R.keep?mf(x,k,P,G,F):null;if(ce&&!ce.live){const ke=ce.blocks;for(let ye=0;ye<ke.length;ye++)ke[ye][0].keep(ke[ye][1]);for(let ye=0;ye<ce.loose.length;ye++){const me=ce.loose[ye],Se=hs(me.x-k,me.y-P,me.z-G);Se<=V&&(!F||Ns(F,me.x-k,me.y-P,me.z-G,Se,6))&&R1(me,Se)}for(let ye=0;ye<ce.covered.length;ye++){const me=ce.covered[ye],Se=hs(me.x-k,me.y-P,me.z-G);Se<=V&&(!F||Ns(F,me.x-k,me.y-P,me.z-G,Se,6))&&B1(me,Se)}if(!($&&!Te))for(let ye=0;ye<x.list.length;ye++){const me=x.list[ye];if(me.hidden)continue;const Se=hs(me.x-k,me.y-P,me.z-G),Me=Te?Js(me.x,me.y,me.z,tr):le;if(Se<=V&&Me<3&&!we(me)){const He=u[me.type];He.cast[Me][He.castN[Me]++]=me}}return}for(let ke=0;ke<x.list.length;ke++){const ye=x.list[ke];if(ye.hidden)continue;const me=Ve?xe:hs(ye.x-k,ye.y-P,ye.z-G);me<=V&&In(ye,me,Te?Js(ye.x,ye.y,ye.z,tr):$?3:le,oe&&(Ve||!F||Ns(F,ye.x-k,ye.y-P,ye.z-G,me,6)))}}function Ef(x,k,P=0,G=!1){if(G)T1=performance.now();else if(performance.now()-T1<250)return;if(!B.size){if(y)for(let Q=0;Q<v.length;Q++)for(const j of v[Q])j.begin(),j.end();return}y||C(),x.updateMatrixWorld();const F=x.matrixWorld.elements[12],V=x.matrixWorld.elements[13],K=x.matrixWorld.elements[14];s.uViewer.value.set(F,V,K);const _=Tf(x);s.uTime.value=P%1e3,Ma=F,Qo=V,Sa=K,Rn=_,Bn=k;for(let Q=0;Q<g.length;Q++){const j=g[Q],xe=v[Q];for(let oe=0;oe<xe.length;oe++)xe[oe].begin();j.castN[0]=j.castN[1]=j.castN[2]=0,j.blockN[0]=j.blockN[1]=j.blockN[2]=0}for(let Q=0;Q<m.length;Q++)m[Q].begin();for(let Q=0;Q<b.length;Q++)b[Q].body.begin(),b[Q].door.begin();A.begin(),S.begin(x,x.view?.fullHeight??x.userData?.height),z.clear(),O[0]=O[1]=2e4,zr=0,N.forEach(Sf),E.forEach(Cf),L.forEach(Df);for(let Q=0;Q<g.length;Q++){const j=g[Q],xe=v[Q];if(!R.shadeKept){const oe=j.shadowOld.sorting,le=j.shadeOld.sorting;for(let $=0;$<j.castN[0];$++){const Te=j.cast[0][$];j.shadowOld.push(Te.matrix,Te)}for(let $=0;$<j.blockN[0];$++)j.shadowOld.fill(j.blocks[0][$].m);oe.counts[0]=j.shadowOld.count,oe.counts[1]=oe.counts[2]=le.counts[0]=0;for(let $=0;$<3;$++){for(let Te=0;Te<j.castN[$];Te++){const Ve=j.cast[$][Te];j.shadeOld.push(Ve.matrix,Ve)}for(let Te=0;Te<j.blockN[$];Te++)j.shadeOld.fill(j.blocks[$][Te].m);$&&(le.counts[$]=j.shadeOld.count)}_r(oe.at),_r(le.at);for(let $=0;$<xe.length;$++)xe[$].end();continue}for(let oe=0;oe<j.castN[0];oe++){const le=j.cast[0][oe];j.shadow.push(le.matrix,le)}for(let oe=0;oe<j.blockN[0];oe++)j.shadow.keep(j.blocks[0][oe]);_r(j.shadow.sorting.at);for(let oe=0;oe<3;oe++){const le=j.shades[oe];for(let $=0;$<j.castN[oe];$++){const Te=j.cast[oe][$];le.push(Te.matrix,Te)}for(let $=0;$<j.blockN[oe];$++)le.keep(j.blocks[oe][$]);_r(le.sorting.at)}for(let oe=0;oe<xe.length;oe++)xe[oe].end();for(let oe=0;oe<3;oe++)for(let le=0;le<j.blockN[oe];le++)j.blocks[oe][le]=null}for(let Q=0;Q<m.length;Q++)m[Q].end();for(let Q=0;Q<b.length;Q++)b[Q].body.end(),b[Q].door.end();A.end(),S.end(),I.written=lf}const Ns=(x,k,P,G,F,V)=>F<V*1.2||Math.acos(Math.max(-1,Math.min(1,(k*x[0]+P*x[1]+G*x[2])/F)))-Math.asin(V/F)<x[3],Nr=[0,0,0,0];function Tf(x){if(!o()||!x.fov)return null;const k=x.matrixWorld.elements,P=Math.tan(x.fov*Math.PI/360),G=Math.atan(P*Ka(1,x.aspect))+.16;return G>1.45?null:(Nr[0]=-k[8],Nr[1]=-k[9],Nr[2]=-k[10],Nr[3]=G,Nr)}function kf(x){const k=[];for(let P=0;P<x.count;P++){const G=P*Ne,F=x.data;if(Ke.has(ia(F[G],F[G+2])))continue;const V=Math.abs(Math.sin(F[G]*91.7+F[G+2]*47.3))*1e4%1,K=tn[Math.round(F[G+7])]??"sedan",_=K==="sedan"&&V<.12?"coupe":K==="suv"&&V<.18?"minivan":K,Q=ee({type:_,x:F[G],y:F[G+1],z:F[G+2],yaw:F[G+3],paint:[F[G+8],F[G+9],F[G+10]],fixed:!0});if(F[G+11]&&(Q.pitch=F[G+11],re(Q)),Q.parked=!0,Q.park=F[G+5]>1.5?Math.round(F[G+5]):1,Q.chance=Math.abs(Math.sin(F[G]*12.9898+F[G+2]*78.233))*43758.5453%1,Q.hidden=!kc(Q,Rc),Q.lamps[2]=.25,F[G+4]>1.5){Q.garage=F[G+4],Q.under=F[G+6]>1.5;let j=N.get(Q.garage);j||N.set(Q.garage,j={id:Q.garage,x0:Q.x,x1:Q.x,z0:Q.z,z1:Q.z,y0:Q.y,y1:Q.y,n:0,v:0,cars:new Set,grid:null}),j.cars.add(Q),j.v++,j.x0=Math.min(j.x0,Q.x),j.x1=Math.max(j.x1,Q.x),j.z0=Math.min(j.z0,Q.z),j.z1=Math.max(j.z1,Q.z),j.y0=Math.min(j.y0,Q.y),j.y1=Math.max(j.y1,Q.y),j.n++}Tt(Q),k.push(Q)}return k}function Rf(x){Rc=x;const k=[];for(const P of L.values()){let G=!1;for(const F of P.list){const V=!kc(F,x);V!==F.hidden&&!F.owner&&(F.hidden=V,k.push(F),G=!0)}G&&(P.blocks=P.draw=P.pic=null,Fe++)}return k}function Bf(x,k){return L.get(`${Math.floor(x/de)},${Math.floor(k/de)}`)?.list.find(G=>(G.x-x)**2+(G.z-k)**2<.8)??null}return{group:a,tiers:u,rule:R,stats:I,garages:N,atGarage:z,add:ee,remove:ue,update:Ef,addPacket:kf,prime(){!y&&w&&C()},hourly:Rf,parkedAt:Bf,parkedNear:Ut,get changes(){return Fe},pose:re,cars:B,bands:r,take:po,taken:(x,k)=>Ke.has(ia(x,k)),forget:()=>Ke.clear(),removePacket(x){x.forEach(ue)},counts(){return Object.fromEntries(Object.entries(u).map(([x,k])=>[x,[k.near.count,k.mid.count,k.low.count,k.far.count]]))},wreck(x){x.cell&&(x.cell.blocks=x.cell.draw=x.cell.pic=null),x.wear[3]=Math.max(x.wear[3],.5),x.wear[0]=Math.max(x.wear[0],.45),x.wear[1]=Math.max(x.wear[1],.5),x.lights.head=x.lights.brake=x.lights.turn=x.lights.reverse=0,x.lamps.fill(0),x.wrecked=!0},dispose(){for(const x of Object.values(u))for(const k of Ec(x))k.dispose();for(const x of Object.values(p))x.dispose();for(const x of De.values())x.body.dispose(),x.door.dispose();h.dispose(),A.dispose(),S.dispose(),e.remove(a);for(const x of[...Object.values(l),...Object.values(c)])x.dispose();for(const x of Object.values(i))x.dispose();d.dispose()}}}export{$v as $,Pp as A,Mp as B,mp as C,O5 as D,_c as E,cp as F,Xv as G,Wv as H,Ov as I,d8 as J,c8 as K,l8 as L,Fv as M,qv as N,Qv as O,h8 as P,zv as Q,f8 as R,Ao as S,u1 as T,Vv as U,i8 as V,Og as W,jv as X,U5 as Y,Pv as Z,Fs as _,vh as a,a8 as a0,o8 as a1,e8 as a2,_v as a3,Jv as a4,t8 as a5,Zv as a6,gh as b,Hg as c,g8 as d,jd as e,bh as f,m3 as g,Gv as h,Bv as i,Iv as j,Lv as k,mh as l,Nv as m,Kv as n,Uv as o,u8 as p,jc as q,p8 as r,s8 as s,Yv as t,n8 as u,Hv as v,Sn as w,r8 as x,jp as y,Fp as z};
