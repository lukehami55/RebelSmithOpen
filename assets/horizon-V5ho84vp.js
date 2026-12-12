import{S as we,P as bl,W as wl}from"./three.module-DH7d95lX.js";import{b7 as yl,aH as no,aL as Ho,r as ye,i as Gn,b8 as Pa,b9 as Al,b as Ve,b3 as la,b6 as Uo,ba as Ml,bb as Sl,h as Ke,V,aT as He,b4 as sa,bc as Dl,Z as Rt,D as Cl,aX as Ie,bd as Tl,a as dt,A as Wn,be as El,bf as Bl,bg as Rl,bh as J0,M as he,y as Jt,z as Ce,aM as Va,o as ja,R as qa,bi as Le,Y as Qn,g as X,bj as Il,m as de,Q as Ya,E as Vn,B as Ka,C as Ze,aV as Go,bk as _0,bl as $0,a_ as za,b5 as Cr,bm as e1,bn as Pl,bo as kl,c as Te,F as pe,aR as jn,k as St,I as qn,ad as ca,bp as yn,bq as Fl,br as Na,aG as yo,S as kt,bs as cs,bt as Ll,bu as zl,bv as rr,aY as le,bw as Nl,a5 as As,s as Je,_ as Xa,aa as Tr,bx as sr,by as Hr,aj as Ur,bz as Yn,bA as Ol,w as t1,aF as ro,aD as Za,bB as Hl,bC as Ms,bD as Kn,bE as Ul,bF as Gl,bG as Wl,G as Lo,J as Ql,K as Vl,X as jl,b0 as Ps,aZ as o1,bH as ql,aW as Do,ah as Yl,bI as fi,bJ as An,bK as fa,bL as Xn,a4 as Ao,ac as Kl,aS as Zn,bM as di,aU as hi}from"./three.core-BBrhtGRr.js";import{e as Ne}from"./environment-D0HRJmcx.js";import{L as Xl,c as Hs,l as Zl,S as Mn,a as Jl,F as _l}from"./season-variants-CKoVeaPO.js";import{c as $l,f as ec,F as tc}from"./water-query-DKqYxE7J.js";import{S as oc,a as ui,s as ac,t as rc,b as Zt,d as sc,e as nc,p as ic,i as lc,f as cc,g as fc,h as dc}from"./fleet-BdwbtG72.js";import{m as Jn}from"./BufferGeometryUtils-CpcpK3DE.js";import{l as qe,S as Sn}from"./palette-BCiofGBQ.js";import{S as ae}from"./packets-Bw0wcdxO.js";import{L as pi,r as nt,O as hc,F as Ue,G as fo,H as _n,I as re,J as ke,K as zo,M as Er,N as a1,P as da,Q as Br,R as Tt,U as uc,V as Rr,W as Ro,X as rt,Y as pc,Z as io,_ as Dn,$ as gc,C as vc,h as mc}from"./settings-CbWVOwax.js";import{e as xc}from"./earcut-B3NWpltw.js";import"./mvt-tags-CRcQTc6o.js";import"./clip-wide-xS-W2vKu.js";import{K as bc}from"./index-CcPg_ggr.js";import{r as wc,T as Ea,s as yc,c as gi}from"./world-Dg4HEM19.js";import{r as Ac,e as Mc,i as Sc,a as Us}from"./scheduler-Dno9bSKr.js";class Dc extends yl{constructor(t){super(t),this.type=no}parse(t){const n=function(y,B){switch(y){case 1:throw new Error("THREE.HDRLoader: Read Error: "+(B||""));case 2:throw new Error("THREE.HDRLoader: Write Error: "+(B||""));case 3:throw new Error("THREE.HDRLoader: Bad File Format: "+(B||""));default:case 4:throw new Error("THREE.HDRLoader: Memory Error: "+(B||""))}},d=function(y,B,S){B=B||1024;let k=y.pos,P=-1,T=0,O="",A=String.fromCharCode.apply(null,new Uint16Array(y.subarray(k,k+128)));for(;0>(P=A.indexOf(`
`))&&T<B&&k<y.byteLength;)O+=A,T+=A.length,k+=128,A=String.fromCharCode.apply(null,new Uint16Array(y.subarray(k,k+128)));return-1<P?(y.pos+=T+P+1,O+A.slice(0,P)):!1},h=function(y){const B=/^#\?(\S+)/,S=/^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/,I=/^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/,k=/^\s*FORMAT=(\S+)\s*$/,P=/^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/,T={valid:0,string:"",comments:"",programtype:"RGBE",format:"",gamma:1,exposure:1,width:0,height:0};let O,A;for((y.pos>=y.byteLength||!(O=d(y)))&&n(1,"no header found"),(A=O.match(B))||n(3,"bad initial token"),T.valid|=1,T.programtype=A[1],T.string+=O+`
`;O=d(y),O!==!1;){if(T.string+=O+`
`,O.charAt(0)==="#"){T.comments+=O+`
`;continue}if((A=O.match(S))&&(T.gamma=parseFloat(A[1])),(A=O.match(I))&&(T.exposure=parseFloat(A[1])),(A=O.match(k))&&(T.valid|=2,T.format=A[1]),(A=O.match(P))&&(T.valid|=4,T.height=parseInt(A[1],10),T.width=parseInt(A[2],10)),T.valid&2&&T.valid&4)break}return T.valid&2||n(3,"missing format specifier"),T.valid&4||n(3,"missing image size specifier"),T},u=function(y,B,S){const I=B;if(I<8||I>32767||y[0]!==2||y[1]!==2||y[2]&128)return new Uint8Array(y);I!==(y[2]<<8|y[3])&&n(3,"wrong scanline width");const k=new Uint8Array(4*B*S);k.length||n(4,"unable to allocate buffer space");let P=0,T=0;const O=4*I,A=new Uint8Array(4),E=new Uint8Array(O);let z=S;for(;z>0&&T<y.byteLength;){T+4>y.byteLength&&n(1),A[0]=y[T++],A[1]=y[T++],A[2]=y[T++],A[3]=y[T++],(A[0]!=2||A[1]!=2||(A[2]<<8|A[3])!=I)&&n(3,"bad rgbe scanline format");let F=0,L;for(;F<O&&T<y.byteLength;){L=y[T++];const H=L>128;if(H&&(L-=128),(L===0||F+L>O)&&n(3,"bad scanline data"),H){const G=y[T++];for(let te=0;te<L;te++)E[F++]=G}else E.set(y.subarray(T,T+L),F),F+=L,T+=L}const W=I;for(let H=0;H<W;H++){let G=0;k[P]=E[H+G],G+=I,k[P+1]=E[H+G],G+=I,k[P+2]=E[H+G],G+=I,k[P+3]=E[H+G],P+=4}z--}return k},p=function(y,B,S,I){const k=y[B+3],P=Math.pow(2,k-128)/255;S[I+0]=y[B+0]*P,S[I+1]=y[B+1]*P,S[I+2]=y[B+2]*P,S[I+3]=1},g=function(y,B,S,I){const k=y[B+3],P=Math.pow(2,k-128)/255;S[I+0]=Pa.toHalfFloat(Math.min(y[B+0]*P,65504)),S[I+1]=Pa.toHalfFloat(Math.min(y[B+1]*P,65504)),S[I+2]=Pa.toHalfFloat(Math.min(y[B+2]*P,65504)),S[I+3]=Pa.toHalfFloat(1)},m=new Uint8Array(t);m.pos=0;const v=h(m),x=v.width,b=v.height,w=u(m.subarray(m.pos),x,b);let M,D,C;switch(this.type){case Ho:C=w.length/4;const y=new Float32Array(C*4);for(let S=0;S<C;S++)p(w,S*4,y,S*4);M=y,D=Ho;break;case no:C=w.length/4;const B=new Uint16Array(C*4);for(let S=0;S<C;S++)g(w,S*4,B,S*4);M=B,D=no;break;default:throw new Error("THREE.HDRLoader: Unsupported type: "+this.type)}return{width:x,height:b,data:M,header:v.string,gamma:v.gamma,exposure:v.exposure,type:D,colorSpace:Gn,minFilter:ye,magFilter:ye,generateMipmaps:!1,flipY:!0}}setDataType(t){return this.type=t,this}}const Cc=`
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
`,Tc=`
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
`,Ec=`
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
`,Bc=`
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
`,Rc=`
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying vec3 vHazeKeep;
  varying vec3 vHazeAdd;
  vec3 hazeOver( vec3 colour, vec3 toward, vec3 highAway, vec3 highToward, vec2 sun ) { return colour * vHazeKeep + vHazeAdd; }
#endif
`;function Ic(){if(we.userInstalled)return;we.userInstalled=!0;const e=we.lights_fragment_begin,t=e.indexOf("#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )"),o=e.indexOf("#pragma unroll_loop_end",t),a=e.indexOf("#endif",o)+6;we.lights_fragment_begin=e.slice(0,t)+Cc+e.slice(a),we.shadowmap_pars_fragment+=Tc,we.lights_fragment_begin=we.lights_fragment_begin.replace("vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );","vec3 irradiance = vec3( 0.0 );"),we.lights_pars_begin+=`
#define HAS_SUN
${Xl}${oc}`,we.lights_physical_fragment=ui(!0)+we.lights_physical_fragment,we.lights_lambert_fragment=ui(!1)+we.lights_lambert_fragment;const r=we.lights_fragment_begin.indexOf("#if ( NUM_RECT_AREA_LIGHTS > 0 )"),s=we.lights_fragment_begin.indexOf("#if defined( RE_IndirectDiffuse )");we.lights_fragment_begin=we.lights_fragment_begin.slice(0,r)+`
#if NUM_RECT_AREA_LIGHTS > 3 && defined( RE_Direct )
  if ( rectAreaLights[ 3 ].color.x > 0.0 ) reflectedLight.directDiffuse += lampLight( geometryPosition, geometryNormal ) * BRDF_Lambert( material.diffuseColor );
#endif
`+we.lights_fragment_begin.slice(s),we.lights_fragment_maps=we.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );",""),we.tonemapping_pars_fragment=we.tonemapping_pars_fragment.replace("color = ACESOutputMat * color;","color = ACESOutputMat * color; { float most = max( color.r, max( color.g, color.b ) ), least = min( color.r, min( color.g, color.b ) ); color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.26 - .26 * clamp( ( most - least ) / max( most, 1e-3 ), 0.0, 1.0 ) ); color = mix( color, dot( color, vec3( .2126, .7152, .0722 ) ) * vec3( .76, .95, 1.62 ), .42 * smoothstep( 1.25, 1.7, toneMappingExposure ) * ( 1.0 - smoothstep( .03, .3, most ) ) * ( 1.0 - smoothstep( .15, .6, ( color.r - color.b ) / max( most, 1e-3 ) ) ) ); }"),we.fog_pars_vertex=`
#ifdef USE_FOG
 varying vec3 vHaze;
#endif
`,we.fog_vertex=`
#ifdef USE_FOG
 vHaze = mvPosition.xyz;
#endif
`,we.fog_pars_fragment=`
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
`,we.fog_fragment="",we.opaque_fragment+=`
#ifdef USE_FOG
  #if defined( HAS_SUN ) && NUM_DIR_LIGHTS > 0 && NUM_RECT_AREA_LIGHTS > 3
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, ambientLightColor, rectAreaLights[ 0 ].color, rectAreaLights[ 1 ].color, vec2( cos( rectAreaLights[ 3 ].color.z ), sin( rectAreaLights[ 3 ].color.z ) ) );
  #else
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, fogColor, fogColor, fogColor, vec2( 1.0, 0.0 ) );
  #endif
#endif
`}const Ss=Rt.degToRad,vi=Rt.radToDeg,Pc=10.2,pt=(e,t,o)=>{const a=Math.max(0,Math.min(1,(o-e)/(t-e)));return a*a*(3-2*a)},Wt=(e,t,o)=>e.map((a,r)=>a+(t[r]-a)*o),Gs=[[-90,[.0052,.0082,.0175],[.0165,.0185,.0275],[.0165,.0185,.0275]],[-14,[.006,.0098,.0215],[.0185,.0215,.034],[.034,.03,.037]],[-8,[.011,.019,.046],[.032,.036,.062],[.17,.085,.062]],[-4,[.028,.05,.115],[.085,.082,.115],[.52,.23,.115]],[0,[.08,.138,.285],[.205,.19,.225],[.98,.45,.18]],[4,[.145,.23,.42],[.37,.325,.31],[1.45,.75,.33]],[10,[.2,.32,.6],[.5,.48,.47],[1.3,.92,.6]],[20,[.23,.38,.72],[.6,.62,.64],[1.02,.92,.78]],[90,[.24,.41,.78],[.62,.66,.72],[.95,.92,.86]]],mi=[[-5,[1,.42,.18],0],[0,[1,.46,.2],.36],[3,[1,.56,.29],1.5],[8,[1,.7,.45],2.35],[16,[1,.83,.65],2.95],[30,[1,.93,.82],3.3],[40,[1,.95,.86],3.4],[90,[1,.96,.9],3.5]],xi={colour:[.6,.73,1],strength:.62};function fr(e,t,o){let a=1;for(;a<e.length-1&&e[a][0]<t;)a++;const r=e[a-1],s=e[a],n=Math.max(0,Math.min(1,(t-r[0])/(s[0]-r[0])));return Array.isArray(r[o])?Wt(r[o],s[o],n):r[o]+(s[o]-r[o])*n}const kc=e=>{const t=e*365;return 12.15+.85*pt(60,92,t)*(1-pt(288,320,t))};function Fc(e,t=40,o=$l()){const a=ec(o),r=Ss(t),s=Ss((e-kc(o))*15),n=Math.sin(r)*Math.sin(a)+Math.cos(r)*Math.cos(a)*Math.cos(s),i=Math.asin(n),l=Math.atan2(Math.sin(s),Math.cos(s)*Math.sin(r)-Math.tan(a)*Math.cos(r))+Math.PI;return{elevation:vi(i),azimuth:vi(l)%360}}const Ws=(e,t)=>{const o=Ss(e),a=Ss(t);return new V(Math.cos(o)*Math.sin(a),Math.sin(o),-Math.cos(o)*Math.cos(a))};function Lc(e){const{data:t,width:o,height:a}=e.image,r=t instanceof Uint16Array,s=(h,u,p)=>{const g=t[(u*o+h)*4+p];return r?Pa.fromHalfFloat(g):g};let n=-1,i=0,l=0;for(let h=0;h<a/2;h+=2)for(let u=0;u<o;u+=2){const p=s(u,h,0)+s(u,h,1)+s(u,h,2);p>n&&(n=p,i=u,l=h)}const c=(i+.5)/o*Math.PI*2,f=(h,u,p,g)=>{const m=[];for(let x=Math.floor((.5-g/180)*a);x<(.5-p/180)*a;x++)for(let b=0;b<o;b+=3){let w=Math.abs(b/o*Math.PI*2-h);w=Math.min(w,Math.PI*2-w),w<=u&&m.push([s(b,x,0),s(b,x,1),s(b,x,2)].map(M=>Math.min(4,M)))}m.sort((x,b)=>b[2]/(b[0]+.01)-x[2]/(x[0]+.01));const v=m.slice(Math.floor(m.length*.08),Math.ceil(m.length*.6));return[0,1,2].map(x=>v.reduce((b,w)=>b+w[x],0)/Math.max(1,v.length))},d=c+Math.PI>Math.PI*2?c-Math.PI:c+Math.PI;return{elevation:(.5-(l+.5)/a)*Math.PI,columnAzimuth:c,peak:n,toward:f(c,.8,.4,4),away:f(d,1.4,.4,4),highToward:f(c,.8,7,12),highAway:f(d,1.4,7,12)}}const zc=`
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
}`;async function Q4(e,t,{url:o,hour:a=Pc,lat:r=40}){const s=await new Dc().setDataType(no).loadAsync(o);s.mapping=Al,s.minFilter=s.magFilter=ye,s.generateMipmaps=!1;const n=Lc(s),i=n.columnAzimuth-Math.PI;Ic();const l=()=>new V,c={map:{value:s},turn:{value:0},day:{value:1},night:{value:0},dusk:{value:0},limit:{value:12},white:{value:0},sun:{value:l()},moon:{value:l()},zenith:{value:l()},away:{value:l()},toward:{value:l()},lowAway:{value:l()},lowToward:{value:l()},highAway:{value:l()},highToward:{value:l()}},f="varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0);gl_Position=p.xyww;}",d=B=>new He({side:sa,depthWrite:!1,fog:!1,uniforms:c,vertexShader:f,fragmentShader:zc+B}),h=new Ve(new la(1,48,24),d(`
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
    }`));h.frustumCulled=!1,h.renderOrder=1e3,t.add(h);const u=new Uo,p=new Ve(new la(1,32,16),d(`
    varying vec3 vDir;
    void main(){
      vec3 d=normalize(vDir),c=min(skyColour(vec3(d.x,abs(d.y),d.z)),vec3(6.));
      vec3 ground=mix(away,zenith,.4)*mix(vec3(.34,.35,.29),vec3(.82,.84,.87),white);
      gl_FragColor=vec4(mix(ground,c,smoothstep(-.06,.02,d.y)),1.);
    }`));p.frustumCulled=!1,u.add(p);const g=new bl(e),m=new Ml,v=new Sl(16777215,1);m.intensity=1,t.add(m,v);let x=null;const b=[];{const{data:B,width:S,height:I}=s.image,k=(P,T,O)=>Math.min(6,Pa.fromHalfFloat(B[(T*S+P)*4+O]));for(let P=8;P<I;P+=24)for(let T=8;T<S;T+=24)b.push({e:(.5-(P+.5)/I)*Math.PI,a:((T+.5)/S-.5)*Math.PI*2,p:[k(T,P,0),k(T,P,1),k(T,P,2)]})}const w=new Array(9).fill(0),M=new V;let D=0;function C(B){const S=m.sh.coefficients;for(const O of S)O.set(0,0,0);let I=0;const k=B.sun.x,P=B.sun.z,T=Math.hypot(k,P)||1;for(const O of b){const A=Math.cos(O.e),E=O.a-B.turn;M.set(A*Math.cos(E),Math.sin(O.e),A*Math.sin(E));let z;if(O.e<0)z=[.255,.255,.21].map((F,L)=>(F+([.7,.725,.76][L]-F)*D)*(B.day+(1-B.day)*(B.away[L]*.5+B.zenith[L])*.9));else{const F=Math.max(0,Math.min(1,.5+.5*(Math.cos(E)*k+Math.sin(E)*P)/T)),L=Math.pow(Math.max(0,1-M.y),3.2),W=(1-pt(1.02,1.75,O.p[2]/Math.max(O.p[0],.01)))*pt(.02,.16,M.y),H=Math.min(1.6,(O.p[0]+O.p[1]+O.p[2])/3),G=Wt(B.zenith,Wt(B.away,B.toward,F*F*.95),L),te=Wt(B.away.map(ce=>ce*1.05),B.toward.map(ce=>ce*1.25),Math.pow(F,1.5)).map(ce=>ce*(.42+.5*H));z=Wt(Wt(G,te,W*.82),O.p,B.day)}Dl.getBasisAt(M,w);for(let F=0;F<9;F++)S[F].x+=w[F]*z[0]*A,S[F].y+=w[F]*z[1]*A,S[F].z+=w[F]*z[2]*A;I+=A}for(const O of S)O.multiplyScalar(4*Math.PI/I)}const y={dome:h,info:n,texture:s,probe:m,sun:new V,light:{direction:new V,colour:new Ke,intensity:0},environment:null,hour:a,night:0,exposure:1,ambient:1,setHour(B,S=r){y.hour=(B%24+24)%24,r=S;const I=Fc(y.hour,r),k=I.elevation,P=pt(9,26,k),T=1-pt(-12,-3,k),O=pt(-9,-1,k)*(1-pt(14,30,k)),A=Ws(k,I.azimuth),E=Ws(38,(I.azimuth+165)%360),z={sun:A,day:P,zenith:fr(Gs,k,1),away:fr(Gs,k,2),toward:fr(Gs,k,3),turn:i-Math.atan2(A.z,A.x)};c.turn.value=z.turn,c.day.value=P,c.night.value=T,c.dusk.value=O,c.sun.value.copy(A),c.moon.value.copy(E),c.zenith.value.set(...z.zenith),c.away.value.set(...z.away),c.toward.value.set(...z.toward),y.sun.copy(A);const F=ce=>Wt(z.zenith,ce,.55),L=[Wt(z.away,n.away,P),Wt(z.toward,n.toward,P)],W=[Wt(F(z.away),n.highAway,P),Wt(F(z.toward),n.highToward,P)];c.lowAway.value.set(...L[0]),c.lowToward.value.set(...L[1]),c.highAway.value.set(...W[0]),c.highToward.value.set(...W[1]),t.fog?.color.setRGB(...L[0]),v.color.setRGB(...L[1]),Hs[3].b=Math.atan2(A.z,A.x),Hs[0].setRGB(...W[0]),Hs[1].setRGB(...W[1]);const H=fr(mi,k,2),G=k>-3.5;y.light.direction.copy(G?Ws(Math.max(k,5),I.azimuth):E),G?y.light.colour.setRGB(...fr(mi,k,1)):y.light.colour.setRGB(...xi.colour),y.light.intensity=G?H:xi.strength*pt(-3.5,-9,k),y.night=T,y.exposure=1+.2*(1-pt(4,18,k))+.7*(1-pt(-9,5,k)),y.ambient=1+.95*(1-pt(0,22,k))+2.9*T,D=c.white.value=Ne.uSnow.value*(.75+.25*Ne.uSnow.value),y.exposure*=1-.13*D*pt(0,20,k)-.28*D*T,y.ambient*=1-.3*D*T,Ne.uNight.value=1-pt(-5,4,k),Ne.uSun.value.copy(y.light.direction),Ne.uSunColor.value.copy(y.light.colour),C(z),c.limit.value=6;const te=x;x=g.fromScene(u,0,.1,10),c.limit.value=12,t.environment=y.environment=x.texture,te?.dispose()}};return y.setHour(a,r),y}const Nc=6,Oc=.79,Hc=.95,Oa=(e,t,o,a)=>e.x*t+e.y*o+e.z*a;function r1(e,t){return e===!0||t===!0?!0:e?.length?t?.length?e.concat(t):e:t?.length?t:!1}function Uc(e,[t,o,a,r],{right:s,top:n,direction:i}){const l=Oa(s,t,o,a),c=Oa(n,t,o,a),f=Oa(i,t,o,a),d=e.half+r+e.texel*3,h=e.w+e.half+450;return Math.abs(l-e.x)<=d&&Math.abs(c-e.y)<=d&&f-r<=h&&f+r>=h-e.far}function bi(e,[t,o,a,r],{right:s,top:n,direction:i},l=0){const c=i.y;if(e.owed||!(c>.05))return!1;const f=Oa(s,t,o,a),d=Oa(n,t,o,a),h=Oa(i,t,o,a),u=Oc*e.half-r-3*(l+e.texel);return Math.abs(f-e.x)>u||Math.abs(d-e.y)>u?!1:h-(r+Nc)/c-r*Math.sqrt(1/(c*c)-1)>=e.w+e.half+450-Hc*e.far}const wi={low:[[34,1024],[130,1024],[420,1024]],balanced:[[38,2048],[150,2048],[520,2048]],high:[[42,4096],[170,4096],[640,4096]]},Gc=[1,1,3],Wc=64;function V4(e,t,o="balanced",a=[1,.95,.86],r=3.4){const s=wi[o]??wi.balanced;t=t.clone();const n=new V,i=new V,l=()=>{n.crossVectors(Math.abs(t.y)>.99?new V(0,0,1):new V(0,1,0),t).normalize(),i.crossVectors(t,n).normalize()};l();const c=s.map(([p,g],m)=>{const v=new Cl(new Ke(...a),m===0?r:1e-6);v.castShadow=!0,v.shadow.mapSize.set(g,g);const x=v.shadow.camera;return x.left=x.bottom=-p,x.right=x.top=p,x.near=1,x.far=Math.min(p*2+900,p*3+450),v.shadow.bias=-4e-5-12e-5*m,v.shadow.normalBias=p*2/g*1.35,v.shadow.autoUpdate=!1,v.shadow.needsUpdate=!0,e.add(v,v.target),{light:v,half:p,size:g,texel:p*2/g,x:NaN,y:NaN,w:NaN,again:0,behind:x.far-p-450,far:x.far,drawn:-1e9,stale:[],owed:!1}});ac(c,n,i,t);const f=new V,d={right:n,top:i,direction:t};let h=0;const u=(p,g,m,v)=>{Object.assign(p,{x:g,y:m,w:v,drawn:h,owed:!1}),p.stale.length=0,p.light.target.position.set(0,0,0).addScaledVector(n,g).addScaledVector(i,m).addScaledVector(t,v),p.light.position.copy(p.light.target.position).addScaledVector(t,p.half+450),p.light.target.updateMatrixWorld(),p.light.updateMatrixWorld(),p.light.shadow.needsUpdate=!0};return{cascades:c,direction:t,set(p,g,m){t.copy(p),l();for(const[v,x]of c.entries())x.light.color.copy(g),v===0&&(x.light.intensity=m),x.x=x.y=x.w=NaN;rc()},update(p,g,...m){h++;const v=m.reduce(r1,!1),x=v===!0,b=v||null;c.forEach((w,M)=>{f.copy(p).addScaledVector(g,w.half*(M===0?.45:.4));const D=w.texel*(M===0?1:M===1?8:32),C=Math.round(f.dot(n)/D)*D,y=Math.round(f.dot(i)/D)*D,B=Math.round(f.dot(t)/24)*24,S=C!==w.x||y!==w.y||B!==w.w;if(Math.hypot(C-w.x,y-w.y)<D*1.6||(w.again=3),M===0||S||x||w.again){w.again&&w.again--,u(w,C,y,B);return}const I=c.slice(0,M);if(b)for(let k=0;k<b.length;k+=4){const P=b.slice(k,k+4);Uc(w,P,d)&&(I.some(T=>bi(T,P,d,w.texel))?w.stale.push(P):w.owed=!0)}!w.owed&&w.stale.some(k=>!I.some(P=>bi(P,k,d,w.texel)))&&(w.owed=!0),(w.owed&&h-w.drawn>=Gc[M]||w.stale.length>Wc)&&u(w,C,y,B)})},dispose(){for(const{light:p}of c)e.remove(p,p.target),p.dispose()}}}function Qc(e,t,o){if(!o?.mPerDegLat)return[e,t];const a=o.centerLat-t/o.mPerDegLat;return[(o.centerLon+e/o.mPerDegLon)*111320*Math.cos(a*Math.PI/180),-a*110574]}const Vc=e=>111132.92-559.82*Math.cos(2*e)+1.175*Math.cos(4*e),jc=e=>111412.84*Math.cos(e)-93.5*Math.cos(3*e),Qs=new WeakMap;function qc(e){if(!e?.mPerDegLon)return{sx:1,sz:1,ox:0,oz:0};if(Qs.has(e))return Qs.get(e);const t=(e.band??Math.floor(e.centerLat)+.5)*Math.PI/180,o=jc(t),a=Vc(t),r={sx:o/e.mPerDegLon,sz:a/e.mPerDegLat,ox:e.centerLon*o,oz:-e.centerLat*a};return Qs.set(e,r),r}function Yc(e,t=8192){const o=qc(e),a=r=>r-Math.floor(r/t)*t;return[o.sx,o.sz,a(o.ox),a(o.oz)]}const Kc=e=>Float64Array.from({length:e},(t,o)=>1/(2*o));Kc(1024);const fs={galv:qe("#9aa0a2"),black:qe("#1d1f21"),green:qe("#1d3d2d"),white:qe("#dcdad3"),cedar:qe("#8f6d4f"),weathered:qe("#857a6d"),brown:qe("#7d6046"),tan:qe("#b8a58a"),block:qe("#a79a88"),stucco:qe("#c2ad8d"),timber:qe("#7c6248"),concrete:qe("#9c978c"),coping:qe("#b9b1a1"),tile:qe("#2f7f95"),pool:qe("#86b9c0"),bronze:qe("#463a2e")},Xc=.62;for(const e of Object.keys(fs))fs[e]=fs[e].map(t=>t*Xc);const Zc=["none","pond","lake","river","stream","canal","bay","ocean","pool","basin"];Object.fromEntries(Zc.map((e,t)=>[e,t]));const Jc=["none","mud","beach","marsh","rock","wall","lawn","quay","bare","wild"];Object.fromEntries(Jc.map((e,t)=>[e,t]));fs.galv.map(e=>e*1.25);const Gr=e=>qe(e).map(t=>t*.62);Gr("#e8e6de");Gr("#d6b120");Gr("#a9a395");Gr("#8a8478");Gr("#f2f5f8");const _t=e=>qe(e).map(t=>t*.62);_t("#d8d5ce");_t("#2b3640");_t("#3a3f44");_t("#a9a59b");_t("#1f4f8f");_t("#4a5056");_t("#eeeeea");_t("#6c7276");_t("#fff1d6");_t("#ff7a3c");_t("#f4f4ee");const _c=e=>e<=.04045?e/12.92:((e+.055)/1.055)**2.4,ga=e=>[1,3,5].map(t=>_c(parseInt(e.slice(t,t+2),16)/255)),xe=e=>e.trim().split(/\s+/).map(ga);xe("#e3e0d8 #d9d4c7 #d6cdb8 #cfcabd #c8bfa9 #bfb39a #b9b4a6 #b8bdb9 #a9a89f #a69a86 #9aa39b #93a0a3 #8f9290 #8a8478 #7f8b8f #6f7678"),xe("#5d6a70 #57604f #6e4f43 #74695a #4e5a63 #7c8a80 #8c7a63 #4a5e4c #4d6a8a #8a3f36 #55595d #7a5a3f #c9ad62 #6b7f9a #6a5444"),xe("#8a6a4f #7a5c45 #6b5444 #5e4a3c #9a7b5c #7d6a58 #7d7a72 #8c8778 #6f4a3a #74604e"),xe("#e6dccd #e2d6c1 #dfd3c3 #d9c8ab #d8c7b5 #d1bfa6 #cdb994 #c9b8a0 #c4ae8f #bda98d"),xe("#c9a27a #bd9468 #d0ad88 #b98a63 #c4a283 #a97f5c #cdb08f #b59a78"),xe("#efe6d6 #e9dfcb #e6d9c6 #e4d3b0 #e3cdb3 #dccdb5 #d8cbb6 #cfd0c4"),xe("#7f5446 #855848 #7d5144 #8f6552 #7b5b4e #805546 #94705e #785a50"),xe("#927c66 #8a7562 #9a8570 #7f7162"),xe("#c6b9a0 #cfc4ae #b9ad98 #bfb29a #c9bda9 #b3a48b"),xe("#8f877a #9a8d7b #7d776d #a3998a #85807a"),xe("#c9c0ae #b9ad98 #d6cfc1 #a89c88 #bdb6a8 #9f9a92 #d9d2c4 #b3a48b"),xe("#b9b6ab #9fa5a4 #c8c2b2 #7f8b91 #a8a08f #8d4a3c #6f7c73 #c9c4b6"),xe("#7a3a30 #8b8478 #d9d4c7"),xe("#8e9294 #666a6e #b4b5b1 #5a5f64 #9c978c"),xe("#3d4c57 #4f5a5e #5f6f78 #35414a #6f7a78"),xe("#b3ada2 #a7a39b #b8b2a6"),xe("#8d8a84 #9a968e #7f7d79");xe("#3a393a #454140 #4a4744 #4d4640 #54504c #575049 #5e564d #66594c #6a6158 #54585c #5f5a58 #4f4238 #746d64 #7f7870 #6d5f50 #424b54 #3f4a43 #633f37"),xe("#a2674a #9a6b50 #8c5a44 #ab7a5c #95705a #8f8274 #9b8069 #8a7a6c #a58a70 #7e776f #c9a994 #c2a08a #d0b8a4 #b99a86 #b3a394 #5f4638 #6f5140"),xe("#8f9391 #6c7072 #4a4f50 #a5a59d #7a3f34 #3f5a4c #55626b #b5b2a6 #34599c #8c3a34 #4a6f9c #2f6b4a #6d4a38 #b0a48a"),xe("#d8d6d0 #c9c7c1 #b5b2ab #a9a7a0 #94918a"),xe("#8f8a82 #7f7d79 #6b6963 #a39a8b #56544f");xe("#f0eee8 #ebe8e0 #e6e2d8 #f3f2ee");xe("#4b4640 #5a4f45 #3c3f42 #6a5f50");xe("#5e2a27 #2c3a4a #3b463c #3a322b #553a2a #1f2326 #6a4030 #3b5057 #4a2d2a #d9d5cb");xe("#26302f #2d3a48 #4a2b28 #3a3f3a #2a2a2c");xe("#7a2e26 #2e4a62 #3d5a44 #8a5a2b #3a3d42 #6a4a5a #a0702e #2f5f66");const s1="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'-.+/#!abcdefghijklmnopqrstuvwxyz,:@",it={columns:9,rows:9,cell:96},$c={A:.72,B:.72,C:.72,D:.72,E:.67,F:.61,G:.78,H:.72,I:.28,J:.56,K:.72,L:.61,M:.83,N:.72,O:.78,P:.67,Q:.78,R:.72,S:.67,T:.61,U:.72,V:.67,W:.94,X:.67,Y:.67,Z:.61,"&":.72,"'":.24,"-":.33,".":.28,"+":.58,"/":.28,"#":.56,"!":.33,a:.56,b:.61,c:.56,d:.61,e:.56,f:.33,g:.61,h:.61,i:.28,j:.28,k:.56,l:.28,m:.89,n:.61,o:.61,p:.61,q:.61,r:.39,s:.56,t:.33,u:.61,v:.56,w:.78,x:.56,y:.56,z:.5,",":.28,":":.33,"@":.98},e2=e=>e===" "?.28:$c[e]??.56;function j4(e,t=.06){const o=1.3888888888888888,a=o/.8,r=[];let s=0;for(const n of String(e)){const i=e2(n)*o,l=s1.indexOf(n);if(l>=0){const c=l%it.columns,f=Math.floor(l/it.columns),d=s+i/2;r.push({x0:d-a/2,x1:d+a/2,y0:-.18*a,y1:.82*a,u0:c/it.columns,u1:(c+1)/it.columns,v0:1-(f+1)/it.rows,v1:1-f/it.rows})}s+=i+t*o}return{width:Math.max(0,s-t*o),quads:r}}"#e9e7e0 #d9dcd9 #dfe6ea #bcd0dc #9fbccb #c9d4c2 #a9bfae #e0d6bf #cbb998 #b9bcbc #8fa0aa #d9c9b4".split(" ").map(ga);ga("#a9adad");new bc("far heights",{bytes:11e6});const Vs=1.5;function t2({data:e,size:t,bounds:o},a,r){const s=(o[2]-o[0])/t,n=(a-o[0])/s,i=(r-o[1])/s,l=Math.max(0,Math.min(t-1,Math.floor(n))),c=Math.max(0,Math.min(t-1,Math.floor(i))),f=t*t*4,d=(c*t+l)*4;if(e.length<f*4)return{bed:-Vs,trunk:null,edge:4};const h=m=>{const v=Math.max(0,Math.min(t-2,Math.floor(n-.5))),x=Math.max(0,Math.min(t-2,Math.floor(i-.5))),b=Math.max(0,Math.min(1,n-.5-v)),w=Math.max(0,Math.min(1,i-.5-x)),M=(D,C)=>e[m+(C*t+D)*4];return(M(v,x)*(1-b)+M(v+1,x)*b)*(1-w)+(M(v,x+1)*(1-b)+M(v+1,x+1)*b)*w},u=f*3+d,p=e[u+2];let g=null;if(p>0){const m=o[0]+(l+.5)*s+(e[u]-128)/32,v=o[1]+(c+.5)*s+(e[u+1]-128)/32;g={d:Math.hypot(a-m,r-v),r:((p-1)%51+1)/20,kind:Math.floor((p-1)/51)+1}}return{bed:h(f*3+3)/255*2*Vs-Vs,trunk:g,edge:(h(f*2+2)-128)/32}}const Ir={value:new Ie(1,1,0,0)},q4=e=>Ir.value.set(...Yc(e)),lo={default:{lush:[.112,.142,.052],parched:[.25,.215,.115],rough:[.098,.112,.042],forest:[.09,.071,.042],soil:[.135,.1,.066],gravel:[.27,.25,.22],sand:[.43,.38,.28],crop:[.085,.125,.032],bed:[.098,.062,.04]},desert:{lush:[.12,.148,.055],parched:[.25,.2,.12],rough:[.2,.165,.1],forest:[.18,.135,.09],soil:[.27,.19,.125],gravel:[.33,.265,.2],sand:[.44,.35,.24],crop:[.1,.13,.04],bed:[.33,.235,.165]},southeast:{lush:[.105,.142,.048],parched:[.22,.2,.095],rough:[.09,.115,.038],forest:[.138,.085,.048],soil:[.23,.115,.066],gravel:[.28,.25,.21],sand:[.46,.41,.32],crop:[.085,.125,.03],bed:[.135,.07,.036]},florida:{lush:[.112,.148,.05],parched:[.24,.22,.12],rough:[.1,.125,.045],forest:[.123,.099,.054],soil:[.2,.17,.12],gravel:[.34,.32,.28],sand:[.55,.5,.41],crop:[.09,.13,.035],bed:[.13,.078,.045]},california:{lush:[.115,.145,.052],parched:[.27,.215,.11],rough:[.22,.18,.09],forest:[.131,.099,.057],soil:[.2,.15,.1],gravel:[.29,.26,.22],sand:[.45,.39,.29],crop:[.09,.125,.035],bed:[.115,.074,.047]},northwest:{lush:[.092,.135,.046],parched:[.2,.185,.09],rough:[.075,.11,.036],forest:[.072,.062,.038],soil:[.1,.077,.052],gravel:[.23,.22,.2],sand:[.38,.35,.28],crop:[.08,.12,.032],bed:[.07,.044,.03]},mountain:{lush:[.115,.142,.056],parched:[.245,.21,.12],rough:[.15,.145,.075],forest:[.123,.091,.054],soil:[.2,.15,.1],gravel:[.3,.27,.235],sand:[.4,.34,.25],crop:[.09,.125,.035],bed:[.125,.085,.055]}};lo.highdesert=lo.desert;lo.south=lo.southeast;lo.hawaii=lo.florida;lo.plains=lo.mountain;const o2=e=>lo[e]??lo.default,yi=["lush","parched","rough","forest","soil","gravel","sand","crop","bed"],a2=`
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
`,Ai={ground:{range:[70,240],body:`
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
    if (f<1.) near=flatColor*detail(w,2.,B.z>.5?3.:2.);`}},r2=new Set(["apron","gravelYard","dirtYard","ballast","concrete","gutter","trail","driveAsphalt","driveConcrete"]),s2={street:"road",deck:"road",lot:"lot",apron:"lot",driveAsphalt:"walk",driveConcrete:"walk",sidewalk:"walk",concrete:"walk",trail:"walk",curb:"bank",gutter:"bank",gravelYard:"land",dirtYard:"land",ballast:"land",ground:"land",bed:"land"},n2=`
    float shoreD=(coverAt(w,2.).a*255.-128.)/16.;
    if (shoreD<5.) {
      float damp=1.-smoothstep(.1,1.5+gFbm(w*.35)*2.2,shoreD);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.53,.5),damp);
      // A thin line of drift where the water last stood.
      diffuseColor.rgb*=1.-.28*smoothstep(.2,.0,abs(shoreD-1.1-(gNoise(w*.6)-.5)*1.3))*smoothstep(.42,.6,gNoise(w*2.3));
    }`,Mi=e=>e.replace(/\b(gNoise|gFbm|detail|detailSlope)\(w\b/g,"$1(n").replace(/\bw\/(38|2\.7|6\.1)\./g,"n/$1.").replace("dot(w,vec2","dot(n,vec2").replace("along=w.x*cos(turn)-w.y*sin(turn)","along=n.x*cos(turn)-n.y*sin(turn)"),i2=e=>`
  {
    vec2 w=vGround.xz,n=w*uAnchor.xy+uAnchor.zw;
    float range=length(vViewPosition),f=smoothstep(${Ai[e].range.map(t=>t.toFixed(1)).join(",")},range);
    gDx=dFdx(w);gDy=dFdy(w);gNear=1.-smoothstep(14.,60.,range);
    vec3 near=vec3(.2),flatColor=vec3(.2),slope=vec3(0.,0.,1.);
    ${Mi(Ai[e].body)}
    diffuseColor.rgb*=f<1.?mix(near,flatColor,f):flatColor;
    ${e==="ground"||e==="bed"?Mi(n2):""}
    groundSlope=slope.xy*gNear;
  }
`;function n1(e,t){e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vGround;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vGround=(modelMatrix*vec4(transformed,1.)).xyz;`),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
${a2}
vec2 groundSlope=vec2(0.);`).replace("#include <map_fragment>",i2(t)).replace("#include <normal_fragment_maps>",`
      {
        vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);
        normal=normalize(normal+(tx*groundSlope.x-tz*groundSlope.y)*.55);
      }`)}function Y4(e){const t=new Map,o=new Tl(new Uint8Array([255,0,0,0,0,0,0,0,150,110,0,255]),1,1,3);o.needsUpdate=!0;const a={uAnchor:Ir,detailColor:{value:e.color},detailNormal:{value:e.normal},pal:{value:yi.map(()=>new V)}};function r(i,l){const c={...a,cover:{value:l?.cover??o},coverMarks:{value:l?.cover?.image?.depth>3?l.cover.image.width:0},coverBox:{value:l?new Ie(l.bounds[0],l.bounds[1],1/(l.bounds[2]-l.bounds[0]),1/(l.bounds[3]-l.bounds[1])):new Ie(0,0,1,1)}},f=new dt;i==="curb"&&(f.polygonOffset=!0,f.polygonOffsetFactor=-1,f.polygonOffsetUnits=-2);const d=i==="curb"||i==="sidewalk"?"concrete":i==="deck"?"street":i;f.onBeforeCompile=u=>{Object.assign(u.uniforms,c),n1(u,d)};const h=s2[i];return h&&Zt(f,h),f.customProgramCacheKey=()=>`ground:${d}`,f.name=`ground.${i}`,f}const s=new dt({vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6});s.onBeforeCompile=i=>{i.uniforms.uAnchor=Ir,i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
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
      }`)},Zt(s,"paint"),s.customProgramCacheKey=()=>"ground:paint",s.name="ground.paint";let n=null;return wc("wear")&&(n=new Wn({vertexColors:!0,transparent:!0,depthWrite:!1,fog:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6,blending:J0,blendEquation:Rl,blendSrc:Bl,blendDst:El}),n.onBeforeCompile=i=>{i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
varying float vRange;`).replace("#include <project_vertex>",`#include <project_vertex>
vRange=-mvPosition.z;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
varying float vRange;`).replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.a*=.7*(1.-smoothstep(150.,260.,vRange));`)},n.customProgramCacheKey=()=>"ground:wear",n.name="ground.wear"),{paint:s,wear:n,uniforms:a,turf(i,l){const c=a.pal.value.map(g=>[g.x,g.y,g.z]),f=(g,m,v)=>{const x=Math.max(0,Math.min(1,(v-g)/(m-g)));return x*x*(3-2*x)},d=(g,m,v)=>g.map((x,b)=>x+(m[b]-x)*v),h=Math.max(0,Math.min(1,i*1.1-.03)),u=d(c[1],c[0],.62).map((g,m)=>g*[1.04,1,.9][m]),p=d(c[1],d(u,c[0],f(.42,.8,h)),f(.12,.5,h));return l===1?d(c[1],p,.3):l===2?d(d(c[2],c[0],h*.3),c[1].map(g=>g*.8),.16*(1.15-h)):l===3?d(c[3],c[2],.2):p},coverAt(i,l,c,f=!1){const{data:d,size:h,bounds:u}=i,p=(u[2]-u[0])/h,g=h*h*4,m=Math.max(0,Math.min(h-1,Math.floor((l-u[0])/p))),x=(Math.max(0,Math.min(h-1,Math.floor((c-u[1])/p)))*h+m)*4,b=x+g,w=b+g;if(d[w+2]<128||d[b+3]>127&&d[w+1]<253)return null;const M=Math.max(0,Math.min(h-1.001,(l-u[0])/p-.5)),D=Math.max(0,Math.min(h-1.001,(c-u[1])/p-.5)),C=Math.floor(M),y=Math.floor(D),B=M-C,S=D-y,I=(y*h+C)*4,k=I+4,P=I+h*4,T=P+4,O=(1-B)*(1-S),A=B*(1-S),E=(1-B)*S,z=B*S,F=Y=>d[I+Y]*O+d[k+Y]*A+d[P+Y]*E+d[T+Y]*z;let L=0,W=-1;for(let Y=0;Y<8;Y++){const oe=F((Y<4?0:g)+Y%4);oe>L&&(L=oe,W=Y)}const H=this.turf(F(g*2)/255,W);let G=[1,6,2,3,0,f?4:0,0,5][W]??0;const{bed:te,trunk:ce,edge:$e}=t2(i,l,c);if(te>-.05||$e<.16)G=0;else if(ce){const Y=[0,.12,.8,.5,.75,.97][ce.kind]*ce.r;ce.d<Y?G=0:(G===1||G===6)&&ce.d<Y+.42&&ce.kind!==5&&(G=7)}return G===1&&$e<.3&&(G=8),{tint:H,class:G}},setRegion(i){const l=o2(i);yi.forEach((c,f)=>a.pal.value[f].set(...l[c]))},get(i,l){const c=r2.has(i)||i==="curb"||i==="sidewalk",f=`${i}|${c?"":l?.key??"none"}`;return t.has(f)||t.set(f,r(i,c?null:l)),t.get(f)},release(i){for(const[l,c]of t)l.endsWith(`|${i.key}`)&&(c.dispose(),t.delete(l))}}}const Ge=256;function l2(){const e=[];let t=7;const o=()=>(t=t*16807%2147483647,t/2147483647);for(let u=0;u<64;u++){const p=1.6+20*o()**1.7,g=(o()-.5)*2.5,m=Math.round(Math.cos(g)*p),v=Math.round(Math.sin(g)*p);(m||v)&&e.push({kx:m,kz:v,amp:Math.hypot(m,v)**-1.45,phase:o()*6.283})}const a=new Float32Array(Ge*Ge),r=new Float32Array(Ge*Ge),s=new Float32Array(Ge*Ge),n=Math.PI*2/Ge,i=Float32Array.from({length:Ge*4},(u,p)=>Math.sin(p*n/4));for(const u of e)for(let p=0;p<Ge;p++)for(let g=0;g<Ge;g++){const m=Math.round((u.kx*g+u.kz*p+u.phase/n)*4),v=(m%(Ge*4)+Ge*4)%(Ge*4),x=i[v],b=i[(v+Ge)%(Ge*4)],w=p*Ge+g;s[w]+=x*u.amp,a[w]+=b*u.amp*u.kx,r[w]+=b*u.amp*u.kz}let l=0,c=0;for(let u=0;u<s.length;u++)l+=a[u]*a[u]+r[u]*r[u],c+=s[u]*s[u];l=Math.sqrt(l/s.length/2),c=Math.sqrt(c/s.length);const f=new Uint8Array(Ge*Ge*4),d=u=>Math.max(0,Math.min(255,Math.round(127.5+u*127.5)));for(let u=0;u<s.length;u++)f[u*4]=d(a[u]/l/3.2),f[u*4+1]=d(r[u]/l/3.2),f[u*4+2]=d(s[u]/c/3),f[u*4+3]=255;const h=new Va(f,Ge,Ge);return Object.assign(h,{wrapS:qa,wrapT:qa,minFilter:ja,magFilter:ye,generateMipmaps:!0,anisotropy:4}),h.needsUpdate=!0,h}const Io={mirror:{value:null},mirrorMatrix:{value:new he},mirrorY:{value:0},mirrorOn:{value:0}};let c2=null;const f2=()=>c2??={waves:{value:l2()}},js=(e,t)=>`${e}[10](${t.map(o=>o.toFixed(3)).join(",")})`,d2=[1,1.6,1.1,1.5,1,1.3,.8,.45,.2,1.1],h2=[.8,.36,.8,.5,.4,.42,.95,1.25,.22,.25],u2=`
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
const float wExtinct[10]=${js("float",d2)};
const float wWind[10]=${js("float",h2)};
const float wFreeze[10]=${js("float",tc)};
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
`,p2=`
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
`,g2=`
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
`,v2=`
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
`;function i1(e,{far:t=!1,deep:o=!1,mirror:a=!1}={}){const r=new Jt({color:"#ffffff",roughness:.07,metalness:0,envMapIntensity:1,transparent:!t&&!o,side:Ce}),s={time:e,uAnchor:Ir,...f2(),...a?Io:{}};return a&&(r.defines={...r.defines,WATER_MIRROR:""}),t&&(r.defines={...r.defines,FAR_WATER:""}),o&&(r.defines={...r.defines,DEEP_WATER:""}),r.onBeforeCompile=n=>{Object.assign(n.uniforms,s),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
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
${u2}`).replace("#include <normal_fragment_maps>",p2).replace("#include <roughnessmap_fragment>","float roughnessFactor=roughness;").replace("#include <lights_physical_fragment>","").replace("#include <lights_fragment_begin>",g2).replace("#include <lights_fragment_maps>","").replace("#include <lights_fragment_end>",`vec3 totalWater;
${v2}`).replace("#include <opaque_fragment>",`outgoingLight=totalWater;
#include <opaque_fragment>`)},r.customProgramCacheKey=()=>`water${t?"-far":o?"-deep":""}${a?"-mirror":""}`,r.name=t?"water.far":o?"water.deep":"water",r.userData.far=t?null:()=>i1(e,{far:!0}),r}const m2=.003;function K4({renderer:e,scene:t,camera:o,world:a,skip:r=()=>[],scale:s=.5,reach:n=700}){const i=new X,l=new Le(4,4,{type:no,samples:2}),c=new Qn,f=new Il,d=new V(0,1,0),h=new V,u=new Ie,p=new Ie,g=new V,m=new V,v=new he().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);let x=null,b=0;Io.mirror.value=l.texture;function w(){o.getWorldDirection(g);const M=Math.hypot(g.x,g.z)||1;for(const D of[0,6,14,28,50,85,130,190])for(const C of D?[0,.35,-.35]:[0]){const y=Math.cos(C),B=Math.sin(C),S=(g.x*y-g.z*B)/M,I=(g.x*B+g.z*y)/M,k=a.waterAt?.(o.position.x+S*D,o.position.z+I*D);if(k&&!k.pool)return k.y}return null}return{target:l,update(){--b<0&&(b=12,x=w());const M=x!==null&&o.position.y>x+.15&&o.position.y<x+90;if(Io.mirrorOn.value=M?1:0,!M)return;e.getDrawingBufferSize(i);const D=Math.max(4,Math.round(i.x*s)),C=Math.max(4,Math.round(i.y*s));(l.width!==D||l.height!==C)&&l.setSize(D,C);const y=o.position;c.copy(o,!1),c.far=n,c.position.set(y.x,2*x-y.y,y.z),o.getWorldDirection(m),m.y=-m.y,c.up.set(0,1,0).applyQuaternion(o.quaternion),c.up.y=-c.up.y,c.up.negate(),c.lookAt(h.copy(c.position).add(m)),c.updateMatrixWorld(),c.updateProjectionMatrix(),Io.mirrorMatrix.value.copy(v).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse),Io.mirrorY.value=x,f.setFromNormalAndCoplanarPoint(d,h.set(y.x,x,y.z)).applyMatrix4(c.matrixWorldInverse),p.set(f.normal.x,f.normal.y,f.normal.z,f.constant);const B=c.projectionMatrix.elements;u.set((Math.sign(p.x)+B[8])/B[0],(Math.sign(p.y)+B[9])/B[5],-1,(1+B[10])/B[14]),p.multiplyScalar(2/p.dot(u)),B[2]=p.x,B[6]=p.y,B[10]=p.z+1-m2,B[14]=p.w;const S=[],I=T=>{T?.visible&&(T.visible=!1,S.push(T))};for(const T of r())I(T);t.traverse(T=>{T.isMesh&&T.visible&&/^water(\.|$)/.test(T.material.name??"")&&I(T)});const k=e.shadowMap.autoUpdate,P=e.getRenderTarget();e.shadowMap.autoUpdate=!1,Io.mirrorOn.value=0,e.setRenderTarget(l),e.clear(),e.render(t,c),e.setRenderTarget(P),e.shadowMap.autoUpdate=k,Io.mirrorOn.value=1;for(const T of S)T.visible=!0},dispose(){Io.mirrorOn.value=0,l.dispose()}}}const $=0,Q=1,U=2,Xe=3,ue=4,st=5,ka=6,jt=7,Cn=8,va=e=>new V(...e),Si=new V(0,1,0),x2=e=>typeof e=="string"?{c:e}:e;class mt{constructor(){this.parts=[]}add(t,o){const{c:a="#ffffff",s:r=0,m:s=$}=x2(o),n=new Ke(a),i=t.attributes.position.count,l=new Float32Array(i*3),c=new Float32Array(i*2);for(let f=0;f<i;f++)l[f*3]=n.r,l[f*3+1]=n.g,l[f*3+2]=n.b,c[f*2]=r,c[f*2+1]=s;for(const f of Object.keys(t.attributes))f!=="position"&&f!=="normal"&&t.deleteAttribute(f);return t.attributes.normal||t.computeVertexNormals(),t.setAttribute("color",new de(l,3)),t.setAttribute("uv",new de(c,2)),t.index||t.setIndex([...Array(i).keys()]),this.parts.push(t),this}place(t,o=0,a=0,r=0,s=0,n=0,i=0){return t.applyMatrix4(new he().compose(new V(o,a,r),new Ya().setFromEuler(new Vn(s,n,i)),new V(1,1,1)))}box(t,o,a,r,s,n,i,{rx:l=0,ry:c=0,rz:f=0}={}){return this.add(this.place(new Ka(t,o,a),r,s,n,l,c,f),i)}post(t,o,a,r,s,n,i=8,l=s){return this.add(this.place(new Ze(l,s,r,i),t,o+r/2,a),n)}disc(t,o,a,r,s,n=20){return this.add(this.place(new Go(r,n),t,o,a,-Math.PI/2),s)}ball(t,o,a,r,s,n=8,i=6,l=1){const c=new la(r,n,i);return c.scale(1,l,1),this.add(this.place(c,t,o,a),s)}bar(t,o,a,r,s=6,n=!1){const i=va(t),l=va(o),c=l.clone().sub(i),f=c.length(),d=new Ze(a,a,f,s,1,!n);return d.applyMatrix4(new he().compose(i.add(l).multiplyScalar(.5),new Ya().setFromUnitVectors(Si,c.divideScalar(f)),new V(1,1,1))),this.add(d,r)}beam(t,o,a,r,s){const n=va(t),i=va(o),l=i.clone().sub(n),c=l.length(),f=l.clone().divideScalar(c),d=new V().crossVectors(Si,f);d.lengthSq()<1e-6&&d.set(1,0,0),d.normalize();const h=new V().crossVectors(f,d),u=new Ka(a,r,c);return u.applyMatrix4(new he().makeBasis(d,h,f).setPosition(n.add(i).multiplyScalar(.5))),this.add(u,s)}tube(t,o,a,{n:r=6,steps:s=t.length*3,closed:n=!1}={}){return this.add(new _0(new $0(t.map(va),n),s,o,r,n),a)}torus(t,o,a,r,s,n,{n:i=6,m:l=20,flat:c=!0}={}){return this.add(this.place(new za(r,s,i,l),t,o,a,c?Math.PI/2:0),n)}lathe(t,o,a=16,r=0,s=0,n=0){return this.add(this.place(new Cr(t.map(i=>new X(...i)),a),r,s,n),o)}plate(t,o,a,r,s,n,{holes:i=[],ry:l=0,rx:c=0}={}){const f=new e1(t.map(h=>new X(...h)));for(const h of i)f.holes.push(new Pl(h.map(u=>new X(...u))));const d=new kl(f,{depth:o,bevelEnabled:!1,curveSegments:8});return d.translate(0,0,-o/2),this.add(this.place(d,a,r,s,c,l),n)}sheet(t,o,a,{inner:r=null}={}){const s=t.length,n=t[0].length,i=(f,d)=>va(t[Math.max(0,Math.min(s-1,f))][Math.max(0,Math.min(n-1,d))]),l=(f,d)=>{const h=i(f+1,d).sub(i(f-1,d)),u=i(f,d+1).sub(i(f,d-1)),p=new V().crossVectors(u,h);if(p.lengthSq()<1e-9){const g=f<s/2?f+1:f-1;p.crossVectors(i(g,d+1).sub(i(g,d-1)),i(g+1,d).sub(i(g-1,d)))}return p.normalize()},c=f=>{const d=[],h=[],u=[];for(let g=0;g<s;g++)for(let m=0;m<n;m++){const v=l(g,m),x=i(g,m);f&&x.addScaledVector(v,-o),d.push(x.x,x.y,x.z),h.push(...f?[-v.x,-v.y,-v.z]:[v.x,v.y,v.z])}for(let g=0;g+1<s;g++)for(let m=0;m+1<n;m++){const v=g*n+m,x=v+1,b=v+n,w=b+1;u.push(...f?[v,b,x,x,b,w]:[v,x,b,x,w,b])}const p=new Te;return p.setAttribute("position",new pe(d,3)),p.setAttribute("normal",new pe(h,3)),p.setIndex(u),p};return this.add(c(!1),r??a),this.add(c(!0),a),this}build(){const t=Jn(this.parts);return t.computeBoundingSphere(),this.parts=[],t}}const Di=[.8,.45],b2=`
vec3 flagWave(vec3 p,float yaw,float t){
  float r=max(p.x,0.);
  if (r<=0.) return p;
  // Turn the cloth about its pole so it streams downwind, whatever way the piece was set.
  float th=atan(-${Di[1].toFixed(3)},${Di[0].toFixed(3)})-yaw,c=cos(th),s=sin(th);
  vec3 q=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);
  float phase=yaw*3.7,g=.75+.25*sin(t*.7+phase);
  float wave=sin(t*7.3-r*9.+phase)*.55+sin(t*11.1-r*14.+phase*1.3)*.25;
  q+=vec3(s,0.,c)*wave*r*.16*g;
  q.y-=r*r*.06*(1.-g);
  return q;
}`,w2=`
float kHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float kNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kHash(i),kHash(i+vec2(1,0)),f.x),mix(kHash(i+vec2(0,1)),kHash(i+vec2(1,1)),f.x),f.y);}
// Coverage of a stroke of half width w at distance d, never thinner than a pixel: it pales instead.
float kInk(float d,float w,float px){float e=max(w,px*.7);return clamp((e-abs(d))/max(px,1e-4)+.5,0.,1.)*min(1.,w/e);}
float kBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
`;function y2(){const e=new Jt({roughness:.15,metalness:0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),t={uIce:Ne.uIce,uSnow:Ne.uSnow};return e.onBeforeCompile=o=>{Object.assign(o.uniforms,t),o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 aRink;uniform float uIce;varying vec4 vRink;varying vec2 vLocal;varying vec3 vAt;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        vRink=aRink;vLocal=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;
        // Ice thickens as it freezes; with none at all there is nothing to draw.
        transformed.y+=uIce*.04;
        if (uIce<.002) transformed=vec3(0.,-1e5,0.);`),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
${w2}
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
      }`).replace("#include <roughnessmap_fragment>","float roughnessFactor=kRough;")},e.customProgramCacheKey=()=>"rec-rink",e.name="rink",e}const A2=`
float rHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x),mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x),f.y);}
float rFbm(vec2 p){return rNoise(p)*.55+rNoise(p*2.17+5.2)*.3+rNoise(p*4.6+1.7)*.15;}
float rBand(float x,float a,float b,float w){w=max(w,1e-5);return clamp((x-a)/w+.5,0.,1.)-clamp((x-b)/w+.5,0.,1.);}
// Filtered line of relative width t at each integer; fades to its mean when too small to see.
float rLine(float x,float t,float w){float s=fract(x+.5)-.5;return mix(rBand(s,-t*.5,t*.5,w),t,smoothstep(.35,.8,w));}
// Fine grain that disappears before it can shimmer.
float rFine(vec2 p,float px){return px>.5?.5:mix(rNoise(p),.5,smoothstep(.22,.5,px));}
`,M2=()=>{const e=[];for(const t of Sn)for(const o of t)e.push(new V(...qe(o)));return e};function nr(e,t,{vertexPars:o="",vertex:a="",pars:r="",color:s="",rough:n="",uniforms:i={}}){e.onBeforeCompile=c=>{Object.assign(c.uniforms,i),c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
${o}`).replace("#include <begin_vertex>",`#include <begin_vertex>
${a}`),c.fragmentShader=c.fragmentShader.replace("#include <common>",`#include <common>
${A2}
${r}
float gRough=.8,gMetal=0.;vec3 gBump=vec3(0.),gGlow=vec3(0.);`).replace("#include <color_fragment>",s).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRough;").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gGlow;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMetal;").replace("#include <normal_fragment_maps>","normal=normalize(normal+(viewMatrix*vec4(gBump,0.)).xyz);")},e.customProgramCacheKey=()=>"rec-"+t,e.name=t;const l={piece:"thing",build:"thing",surface:"land",paint:"marks"}[t];return l?Zt(e,l):e}function l1(){const e={uScheme:{value:M2()},uNight:Ne.uNight,uTime:Ne.uTime};return nr(new Jt({vertexColors:!0}),"piece",{uniforms:e,vertexPars:`attribute vec2 aVariant;uniform vec3 uScheme[${Sn.length*6}];uniform float uTime;varying vec3 vTone;varying float vClass;varying vec3 vLocal;
${b2}`,vertex:`
      vTone=color;vClass=uv.y;vLocal=position;
      #ifdef USE_INSTANCING
      if (uv.y>7.5) transformed=flagWave(transformed,atan(-instanceMatrix[0].z,instanceMatrix[0].x),uTime);
      #endif
      if (uv.x>.5) vTone=uScheme[int(clamp(aVariant.x,0.,${Sn.length-1}.)+.5)*6+int(uv.x-.5)];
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
      }`})}function c1({instanced:e=!1}={}){const t=new Jt({transparent:!0,depthWrite:!1,side:Ce,vertexColors:!1});return nr(t,e?"fabric-i":"fabric",{vertexPars:e?"attribute vec2 aVariant;varying vec3 vNet;":"attribute float aPattern;varying vec3 vNet,vNetAt,vNetN;varying float vFar;",vertex:e?`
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
      }`})}function f1(){return nr(new Jt({vertexColors:!0}),"build",{uniforms:{uSnow:Ne.uSnow,uIce:Ne.uIce,uNight:Ne.uNight},vertexPars:"attribute vec2 aBuild;uniform float uSnow,uIce;varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;",vertex:"vTone=color*color;vUvM=uv;vBuild=aBuild;if (aBuild.x>11.5) {float k=smoothstep(.04,.55,min(uSnow,uIce*1.4));transformed.y-=2.2*(1.-k);}vAt=(modelMatrix*vec4(transformed,1.)).xyz;",pars:"varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;uniform float uNight;",color:`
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
      }`})}function S2(){return nr(new Jt({vertexColors:!0,roughness:1}),"surface",{vertexPars:"varying vec3 vTone,vAt;varying vec2 vKind;",vertex:"vTone=color*color;vKind=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;",pars:"varying vec3 vTone,vAt;varying vec2 vKind;",color:`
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
      }`})}function D2(){return nr(new Jt({vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),"paint",{vertexPars:"attribute vec3 aSide;varying vec3 vTone,vAt;varying float vWear,vCover,vSoft;",vertex:`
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
      }`})}function C2(e={}){const t={uTime:e.uTime??e.time??{value:0}};return nr(new Jt({roughness:.06,metalness:0}),"pool",{uniforms:t,vertexPars:"attribute vec4 aLaneFrame;attribute vec4 aLaneSize;varying vec4 vLane;varying vec4 vLaneSize;varying vec3 vAt;varying vec2 vPool;",vertex:"vAt=(modelMatrix*vec4(position,1.)).xyz;vPool=uv;vLane=aLaneFrame;vLaneSize=aLaneSize;",pars:"varying vec3 vAt;varying vec2 vPool;varying vec4 vLane;varying vec4 vLaneSize;uniform float uTime;",color:`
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
      }`})}function X4({uniforms:e={}}={}){return{recSurface:S2(),recPaint:D2(),recBuild:f1(),recFabric:c1(),recPool:C2(e),recRink:y2()}}const T2="fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))";function Wr(e,t){const o=e.onBeforeCompile;e.onBeforeCompile=(r,s)=>{o?.(r,s),r.uniforms.dissolve={value:t},r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
varying float vDissolve;uniform float dissolve;`).replace("#include <project_vertex>",`#include <project_vertex>
        {
          vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
          vDissolve=1.-smoothstep(dissolve*.72,dissolve,distance(at,cameraPosition));
          if (vDissolve<=0.) gl_Position=vec4(2.,2.,2.,0.);
        }`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
varying float vDissolve;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
if (vDissolve<1. && vDissolve<=${T2}) discard;`)};const a=e.customProgramCacheKey?.bind(e);return e.customProgramCacheKey=()=>`${a?a():""}|dissolve`,e}const Ci=75,E2=125,Ti=64,jr=44,B2=6e3;function R2(e){if(e.count<4)return[e];const t=new Map,{data:o}=e;for(let n=0;n<e.count;n++){const i=Math.floor(o[n*ae]/Ti)*8192+Math.floor(o[n*ae+2]/Ti);t.has(i)||t.set(i,[]),t.get(i).push(n)}const a=o.slice(0,e.count*ae),r=[];let s=0;for(const n of t.values()){const i=s;for(const l of n)o.set(a.subarray(l*ae,(l+1)*ae),s++*ae);r.push({...e,count:n.length,data:o.subarray(i*ae,s*ae)})}return r}class I2 extends Map{add(t){return this.set(t,!0),this}at(t,o,a,r,s){const n=this.get(t);n!==!0&&(n?n.push(o,a,r,s):this.set(t,[o,a,r,s]))}}const Ei=new jn,P2=new he;function qs(e,t,o,a){const r=e.prototypes?.[t],s=Math.max(Math.abs(o[a+4]),Math.abs(o[a+5]),Math.abs(o[a+6]));!r?.tall||r.wire||!Number.isFinite(s)||!e.fresh.at?e.fresh.add(t):e.fresh.at(t,o[a],o[a+1],o[a+2],r.tall*s+.5)}class Z4{constructor(t,o,a={}){this.scene=t,this.prototypes=o,this.external=a,this.tiles=new Map,this.kinds=new Map,this.missing=new Set,this.dirty=new Set,this.fresh=new I2,this.eye=null,this.sorted=null,this.view=!0,this.seen=null,this.unprimed=Object.keys(o)}add(t,o,a){const r=[];for(const s of o){const n=Object.entries(this.external).find(([l])=>s.kind.startsWith(l))?.[1];if(n){n.add(t,s,a);continue}if(!this.prototypes[s.kind]){this.missing.has(s.kind)||(this.missing.add(s.kind),console.warn("No prototype for",s.kind));continue}const i=this.prototypes[s.kind].range;for(const l of i&&i<600?R2(s):[s]){const c=[1/0,1/0,-1/0,-1/0],f=[1/0,-1/0,0];for(let h=0;h<l.count;h++){const u=h*ae,p=l.data[u],g=l.data[u+2],m=l.data[u+1];c[0]=Math.min(c[0],p),c[1]=Math.min(c[1],g),c[2]=Math.max(c[2],p),c[3]=Math.max(c[3],g),m>-5e4&&(f[0]=Math.min(f[0],m),f[1]=Math.max(f[1],m)),f[2]=Math.max(f[2],Math.abs(l.data[u+4]),Math.abs(l.data[u+5]),Math.abs(l.data[u+6]))}const d={...l,box:c,ys:f,near:!0,y:l.data[1]};this.eye&&(d.near=this.reach(d)<Ci),r.push(d),this.packetChanged(d)}this.dirty.add(s.kind)}this.tiles.set(t,r)}packetChanged({kind:t,box:o,ys:a,count:r}){if(!r)return;const s=this.prototypes[t]?.tall,n=[(o[0]+o[2])/2,(a[0]+a[1])/2,(o[1]+o[3])/2,Math.hypot(o[2]-o[0],a[1]-a[0],o[3]-o[1])/2+(s??0)*a[2]+.5];!s||this.prototypes[t].wire||!n.every(Number.isFinite)?this.fresh.add(t):this.fresh.at(t,...n)}remove(t){for(const o of this.tiles.get(t)??[])this.dirty.add(o.kind),this.packetChanged(o);this.tiles.delete(t);for(const o of new Set(Object.values(this.external)))o.remove(t)}reach({kind:t,box:o}){const a=this.prototypes[t].range;if(!a)return-1/0;const r=Math.max(o[0]-this.eye[0],0,this.eye[0]-o[2]),s=Math.max(o[1]-this.eye[1],0,this.eye[1]-o[3]);return Math.hypot(r,s)-a}update(t){const{x:o,z:a}=t.position;if(!this.eye||Math.hypot(o-this.eye[0],a-this.eye[1])>12){this.eye=[o,a];for(const n of this.tiles.values())for(const i of n){const l=this.reach(i),c=i.near?l<E2:l<Ci;c!==i.near&&(i.near=c,this.dirty.add(i.kind))}}this.sort();for(let n=0;n<4&&this.unprimed.length;n++){const i=this.unprimed.pop();this.kinds.has(i)||this.dirty.add(i)}const r=performance.now()+2.2;let s=8;for(const n of this.dirty){if(!s--||s<7&&performance.now()>r)break;this.dirty.delete(n),this.rebuild(n)}this.look(t)}look(t){t.updateMatrixWorld();const o=this.seen?.m??new Float64Array(32);o.set(t.matrixWorldInverse.elements),o.set(t.projectionMatrix.elements,16),this.seen={camera:t,m:o},Ei.setFromProjectionMatrix(P2.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse));for(const a of this.kinds.values()){const r=a.seen,s=a.packets;if(!s)continue;let n=r.dirty;for(let l=0;l<s.length;l++){const c=s[l].sphere,f=!this.view||!c||Ei.intersectsSphere(c)?1:0;f!==r.shown[l]&&(r.shown[l]=f,n=!0)}if(!n)continue;r.dirty=!1;let i=0;for(let l=0;l<s.length;l++)if(r.shown[l]){const{at:c,count:f}=s[l];r.matrix.array.set(a.matrix.array.subarray(c*16,(c+f)*16),i*16),r.color.array.set(a.color.array.subarray(c*3,(c+f)*3),i*3),r.variant.array.set(a.variant.array.subarray(c*2,(c+f)*2),i*2),i+=f}r.count=i;for(const l of a.meshes)l.count=i;for(const l of[r.matrix,r.color,r.variant])l.clearUpdateRanges(),l.addUpdateRange(0,Math.max(1,i)*l.itemSize),l.needsUpdate=!0}}sees(t){const o=this.seen;if(!this.view||o?.camera!==t)return!1;const a=t.matrixWorldInverse.elements,r=t.projectionMatrix.elements;for(let s=0;s<16;s++)if(a[s]!==o.m[s]||r[s]!==o.m[16+s])return!1;return!0}wholeFor(t,o){const a=t.geometry;let r=!1;const s=()=>{const c=o();t.instanceMatrix=c.matrix,t.instanceColor=c.color,a.attributes.aVariant=c.variant,t.count=c.count,r=!0},n=()=>{if(!r)return;const c=o().seen;t.instanceMatrix=c.matrix,t.instanceColor=c.color,a.attributes.aVariant=c.variant,t.count=c.count,r=!1},i=t.onBeforeShadow,l=t.onAfterShadow;t.onBeforeShadow=function(...c){s(),i.apply(this,c)},t.onAfterShadow=function(...c){l.apply(this,c),n()},t.onBeforeRender=(c,f,d)=>{this.sees(d)||s()},t.onAfterRender=n}sort(){const[t,o]=sc(),a=nc(),r=this.sorted;if(!Number.isFinite(t))return;const s=r?Math.hypot(t-r.x,o-r.y):1/0;if(!(r&&r.version===a&&s<jr*.7)){this.sorted={x:t,y:o,version:a};for(const[n,i]of this.kinds)i.heavy&&(this.dirty.add(n),(s>jr||r?.version!==a)&&this.fresh.add(n))}}rebuild(t){const o=[];let a=0;for(const h of this.tiles.values())for(const u of h)u.kind===t&&u.near&&(o.push(u),a+=u.count);const r=this.prototypes[t],s=r.parts??[r];let n=this.kinds.get(t);if(!n||n.capacity<a){if(n)for(const v of n.meshes)this.scene.remove(v),v.dispose();const h=Math.ceil(Math.max(32,a)*1.5),u=new St(new Float32Array(h*16),16),p=new St(new Float32Array(h*3),3),g=new St(new Float32Array(h*2),2),m={matrix:new St(new Float32Array(h*16),16),color:new St(new Float32Array(h*3),3),variant:new St(new Float32Array(h*2),2),count:0,shown:null,dirty:!0};r.tall??=Math.max(...s.map(v=>(v.geometry.computeBoundingSphere(),v.geometry.boundingSphere.radius+v.geometry.boundingSphere.center.length())))*1.6,n={capacity:h,matrix:u,color:p,variant:g,seen:m,count:0,casts:s.some(v=>v.castShadow),triangles:s.reduce((v,x)=>v+(x.castShadow?(x.geometry.index?.count??x.geometry.attributes.position.count)/3:0),0),meshes:s.map(v=>{const x=new qn(v.geometry.clone(),v.material,1);x.geometry.setAttribute("aVariant",m.variant);for(const[b,w]of[["wholeMatrix",u],["wholeColor",p],["wholeVariant",g]])x.geometry.setAttribute(b,w);return x.instanceMatrix=m.matrix,x.instanceColor=m.color,Object.assign(x,{frustumCulled:!1,castShadow:!!v.castShadow,receiveShadow:!0,matrixAutoUpdate:!1,renderOrder:v.renderOrder??0}),v.castShadow&&ic(x,()=>this.kinds.get(t)),this.wholeFor(x,()=>this.kinds.get(t)),this.scene.add(x),x})},this.kinds.set(t,n)}const i=n.matrix.array,l=n.color.array,c=n.variant.array;let f=0;if(n.counts=null,n.heavy=n.casts&&a*n.triangles>B2,n.heavy){const h=[0,0,0,0];for(const u of o){const[p,g,m,v]=u.box,x=Math.hypot(m-p,v-g)/2+r.tall+jr;u.map=lc((p+m)/2,u.y,(g+v)/2,x),h[u.map]+=u.count}o.sort((u,p)=>u.map-p.map),Object.assign(n,{counts:[h[0],h[0]+h[1],h[0]+h[1]+h[2]],at:cc(n.at),room:jr-4})}for(const h of o){if(h.at=f,f+=h.count,h.sphere!==void 0)continue;const[u,p,g,m]=h.box,[v,x,b]=h.ys,w=Math.hypot(g-u,x-v,m-p)/2+r.tall*Math.max(1,b)*1.42+.5;h.sphere=[u,p,g,m,v,x,w].every(Number.isFinite)?new ca(new V((u+g)/2,(v+x)/2,(p+m)/2),w):null}f=0,n.packets=o,n.seen.shown=new Uint8Array(o.length),n.seen.dirty=!0;for(const{data:h,count:u}of o)for(let p=0;p<u;p++,f++){const g=p*ae,m=h[g+4],v=h[g+5],x=h[g+6],b=Math.cos(h[g+3]),w=Math.sin(h[g+3]),M=f*16;i[M]=b*(r.wire?1:m),i[M+1]=0,i[M+2]=-w*(r.wire?1:m),i[M+3]=0,i[M+4]=0,i[M+5]=r.wire?1:v,i[M+6]=0,i[M+7]=0,i[M+8]=w*x,i[M+9]=r.wire?v:0,i[M+10]=b*x,i[M+11]=0,i[M+12]=h[g],i[M+13]=h[g+1],i[M+14]=h[g+2],i[M+15]=1,l[f*3]=h[g+8],l[f*3+1]=h[g+9],l[f*3+2]=h[g+10],c[f*2]=h[g+7],c[f*2+1]=h[g+11]}n.count=a;const d=this.fresh.get(t);this.fresh.delete(t)&&(this.changed=r1(this.changed,d));for(const h of n.meshes)h.visible=a>0;for(const h of[n.matrix,n.color,n.variant])h.clearUpdateRanges(),h.addUpdateRange(0,a*h.itemSize),h.needsUpdate=!0}hide(t,o,a){for(const r of this.tiles.values())for(const s of r)if(s.kind===t)for(let n=0;n<s.count;n++){const i=n*ae;if(Math.abs(s.data[i]-o)<.02&&Math.abs(s.data[i+2]-a)<.02)return qs(this,t,s.data,i),s.data[i+4]=s.data[i+5]=s.data[i+6]=0,this.dirty.add(t),!0}return!1}hideWithin(t,{ring:o,y0:a,y1:r}){let s=1/0,n=1/0,i=-1/0,l=-1/0;for(const[f,d]of o)s=Math.min(s,f),n=Math.min(n,d),i=Math.max(i,f),l=Math.max(l,d);const c=.7;for(const f of this.tiles.get(t)??[])for(let d=0;d<f.count;d++){const h=d*ae,u=f.data[h],p=f.data[h+1],g=f.data[h+2];if(u<s-c||u>i+c||g<n-c||g>l+c||p<a-1||p>r+6||!f.data[h+5])continue;let m=!1,v=1/0;for(let x=0,b=o.length-1;x<o.length;b=x++){const[w,M]=o[b],[D,C]=o[x],y=D-w,B=C-M,S=Math.max(0,Math.min(1,((u-w)*y+(g-M)*B)/(y*y+B*B||1)));M>g!=C>g&&u<(D-w)*(g-M)/(C-M)+w&&(m=!m),v=Math.min(v,Math.hypot(u-w-y*S,g-M-B*S))}!m&&v>c||(qs(this,f.kind,f.data,h),f.data[h+4]=f.data[h+5]=f.data[h+6]=0,this.dirty.add(f.kind))}}changedAt(t,o,a=0){qs(this,t,o,a)}stats(){return Object.fromEntries([...this.kinds].map(([t,o])=>[t,o.count]))}}const k2={value:0};function F2(){const e=new dt({color:"#ffffff"});return e.onBeforeCompile=t=>{t.uniforms.uUnder=k2,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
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
      }`)},e.customProgramCacheKey=()=>"water-deep-bed",e}const Me={c:"#eeeae0",s:7,m:U},be={c:"#f5f0df",m:U},se={c:"#273138",m:U},K={c:"#bbc4c2",m:Q},Ft={c:"#e0e3dd",m:Q},Pe={c:"#b08458",m:Xe},Yt={c:"#968d79",m:ue},ha={c:"#eddec4",m:U},ks={c:"#a98b65",m:U},No={c:"#5e7d87",m:Q},Fs={c:"#254961",m:U},d1={c:"#8b9daa",s:7,m:ue},L2=e=>({c:e,m:jt});function Pr(e,t,o,a){const r=new Te;r.setAttribute("position",new pe(t.flat(),3)),r.setIndex(o),r.computeVertexNormals(),e.add(r,a)}function Qr(e,t,o,a,r=0){const s=e.parts.length,n=t[0].length;for(let i=0;i<n;i++){const l=[],c=[];for(const f of t){const d=l.length;l.push(f[i],f[(i+1)%n]),d&&c.push(d-2,d-1,d,d-1,d+1,d)}Pr(e,l,c,o[i])}if(r){const i=e.parts.slice(s),l=new V,c=new V;for(let f=0;f<n;f++){const d=i[(f+n-1)%n].attributes.normal,h=i[f].attributes.normal;for(let u=0;u<t.length;u++){l.fromBufferAttribute(d,u*2+1),c.fromBufferAttribute(h,u*2);const p=l.clone().add(c).normalize();l.lerp(p,r).normalize(),c.lerp(p,r).normalize(),d.setXYZ(u*2+1,l.x,l.y,l.z),h.setXYZ(u*2,c.x,c.y,c.z)}}}for(const[i,l]of[[t[0],!0],[t.at(-1),!1]]){const c=yn.triangulateShape(i.map(([f,d])=>new X(f,d)),[]);Pr(e,i,c.flatMap(f=>l?f.reverse():f),a)}}function Qo(e,t,o,{deck:a=be,inner:r=null,floor:s=.12,rail:n=se,stripe:i=Fs,liner:l=be,boot:c=o}={}){const f=t[0][0],d=t.at(-1)[0],h=t.map(([p,g,m,v,x,b=r?.85:.35,w=r?s:m])=>{const M=(p-f)/(d-f),D=-v,C=m-D,y=Rt.smoothstep(M,.55,1)*Math.min((d-f)*.081,C*.52),B=(z,F)=>[z,F,p-y*Math.pow(Math.max(0,(m-F)/C),1.55)],S=Math.min(.032,C*.073),I=Math.max(-S,D+C*.12),k=D+(I-D)*.55,P=Math.max(w,D+C*.26),T=Rt.clamp((P-k)/(m-k),0,1),O=Math.min(g*b*.9,(x*.98+(g*.98-x*.98)*T)*.93),A=x+(g-x)*.16,E=[B(x*.97,k),B(A,I),B(A+(g-A)*S/(m-I),I+S),B(g*.986,m-S*1.8),B(g,m-S*.65),B(g*.988,m),B(g*b,m+S*.24),B(O,P)];return[B(0,D),...E,...E.slice().reverse().map(([z,F,L])=>[-z,F,L])]}),u=[c,c,i,o,n,n,a,l];return Qr(e,h,[...u,r??a,...u.slice().reverse()],o),(e.lids??=[]).push(h.map(p=>{(p.length-1)/2;const g=p[7];return[Math.abs(g[0]),g[1]-.012,g[2]]}).filter(p=>p[0]>.02)),h}function ds(e,t,o,a=.006){const[r,s,n]=e[3].map((i,l)=>i+(e[4][l]-i)*o);return[t*(r+a),s,n]}function ve(e,t,o,{x:a=0,side:r=o,bevel:s=.17,soften:n=.64}={}){const i=t.map(([l,c,f,d,h=0])=>{const u=d-f;return[[-.78*c,f],[.78*c,f],[c,f+u*s],[c*.96,d-u*s],[c*(1-s),d],[-c*(1-s),d],[-c*.96,d-u*s],[-c,f+u*s]].map(([p,g])=>[a+h+p,g,l])});Qr(e,i,[r,r,r,o,o,o,r,r],o,n)}function We(e,t,o,a,r=Ft,s=5){e.bar(t,o,a,r,s,!0)}function xt(e,t,o,a=Ft,r=5){const s=t.map(d=>new V(...d)),n=[],i=[];let l=new V(0,1,0);const c=s[1].clone().sub(s[0]).normalize();Math.abs(l.dot(c))>.9&&l.set(1,0,0);for(let d=0;d<s.length;d++){const h=s[Math.min(s.length-1,d+1)].clone().sub(s[Math.max(d-1,0)]).normalize();l.addScaledVector(h,-l.dot(h)).normalize();const u=new V().crossVectors(h,l);for(let p=0;p<r;p++){const g=p*2*Math.PI/r,m=d*r,v=(p+1)%r;n.push(s[d].clone().addScaledVector(l,o*Math.cos(g)).addScaledVector(u,o*Math.sin(g)).toArray()),d&&i.push(m-r+p,m-r+v,m+p,m-r+v,m+v,m+p)}}const f=(s.length-1)*r;for(let d=1;d<r-1;d++)i.push(0,d+1,d,f,f+d,f+d+1);Pr(e,n,i,a)}function Ja(e,t,o,a,r=1){e.box(.079*r,.036*r,.21*r,t,o+.018*r,a,Ft),e.box(.054*r,.057*r,.085*r,t,o+.055*r,a,Ft),e.beam([t,o+.09*r,a-.14*r],[t,o+.09*r,a+.14*r],.048*r,.038*r,Ft)}function Ls(e,t,o,a,r=.15){e.torus(t,o,a,r,.016,se,{n:4,m:12,flat:!1});for(const s of[.35,2.79,4.71])We(e,[t,o,a+.024],[t+r*Math.cos(s),o+r*Math.sin(s),a],.012,K,4)}function ua(e,t,o,a,r=.5){function s(n,i){const l=n.map(([f,d,h,u,p])=>{const g=d/2,m=a+h,v=a+u,x=p;return[[-g+x,v],[-g,v+x],[-g,m-x],[-g+x,m],[g-x,m],[g,m-x],[g,v+x],[g-x,v]].map(([b,w])=>[t+b,o+f,w])}),c=e.parts.length;Qr(e,l.map(f=>f.map(([d,h,u])=>[d,-u,h])),Array(8).fill(i),i,.9);for(const f of e.parts.slice(c))f.rotateX(-Math.PI/2)}s([[-.14,r*.87,.18,-.2,.065],[-.09,r,.24,-.23,.09],[-.036,r,.24,-.23,.09],[0,r*.9,.21,-.21,.08]],ha),s([[-.035,r*.89,-.135,-.255,.045],[.12,r,-.15,-.29,.045],[.32,r*.97,-.19,-.32,.045],[.37,r*.79,-.22,-.3,.033]],ha)}function $n(e,t,o,a,r=1){const s=(n,i,l=i)=>ve(e,n.map(([c,f,d,h])=>[o+c*r,f*r,a+d*r,a+h*r]),i,{x:t,side:l});s([[-.3,.12,.28,.61],[-.22,.21,.23,.72],[.04,.22,.24,.76],[.19,.15,.28,.63]],se);for(const n of[-1,1])Pr(e,[[-.21,.206,.39],[.04,.215,.41],[.04,.215,.445],[-.21,.206,.425]].map(([i,l,c])=>[t+n*l*r,a+c*r,o+i*r]),[0,1,2,0,2,3],K);s([[-.17,.065,-.37,.24],[.08,.093,-.46,.35],[.15,.07,-.24,.3]],se),s([[-.26,.05,-.51,-.38],[-.06,.084,-.54,-.35],[.19,.027,-.47,-.4]],se),e.box(.34*r,.032*r,.47*r,t,a-.31*r,o-.055*r,se),s([[-.17,.015,-.72,-.49],[.025,.018,-.59,-.48]],se);for(let n=0;n<3;n++){const i=n*2.094;e.box(.09*r,.14*r,.04*r,t+.08*r*Math.sin(i),a-.45*r+.08*r*Math.cos(i),o-.27*r,K,{rz:-i,ry:.4})}e.box(.18*r,.25*r,.21*r,t,a+.22*r,o+.2*r,K)}function Ha(e,t,o,a,r){const s=(n,i)=>n.map((l,c)=>l+(i[c]-l)*.14);Pr(e,[t,o,s(o,a),s(t,r)],[0,1,2,0,2,3],No),xt(e,[t,r,a,o],.021,K,5),e.beam(t,o,.028,.027,se)}function ei(e,t,o,a){for(const r of[-1,1])e.box(.09,.04,.15,r*t,o,a,Ft),e.box(.073,.05,.1,r*t,o+.034,a,L2(r<0?"#337b65":"#bb4737"))}function h1(e,t,o){for(const a of[-1,1]){const r=t.map(([s,n,i])=>[a*s,n+o,i]);xt(e,r,.019),t.forEach(([s,n,i],l)=>{l%2===0&&We(e,[a*s,n,i],r[l],.016)})}}function z2(e,t,o,a){ve(e,[[t-.2,o*.44,a-.09,a],[t-.12,o*.5,a-.11,a],[t+.24,o*.5,a-.13,a]],be);for(let r=-2;r<=2;r++)e.box(o*.165,.018,.32,r*o*.175,a+.01,t+.025,Pe)}function N2(e,t,o,a){const r=s=>o.map((n,i)=>(i===0?t:1)*(n+(a[i]-n)*s));for(const[s,n]of[[.12,.3],[.4,.79]])e.beam(r(s),r(n),.012,.027,K)}function O2(e){const t=Qo(e,[[-2.67,.92,.48,.3,.83,.53,.43],[-2.47,1.07,.56,.34,.94,.58,.28],[-2.23,1.12,.59,.35,.98,.85,.14],[-1.3,1.17,.63,.36,1.02,.88,.14],[-.12,1.17,.72,.37,.99,.88,.14],[.68,1.1,.79,.35,.9,.74,.24],[1.2,.99,.84,.29,.76,.7,.28],[1.56,.896,.856,.243,.65,.7,.31],[1.85,.79,.86,.19,.54,.67,.35],[2.12,.651,.859,.134,.407,.58,.43],[2.35,.51,.85,.07,.29,.46,.54],[2.68,.31,.84,-.03,.16,.3,.83],[2.88,.17,.832,-.108,.075,.3,.83],[3.08,.018,.82,-.22,.008,.3,.82]],Me,{inner:Yt});for(const o of[-1,1]){ua(e,o*.5,.83,-.35,.55),e.post(o*.5,.14,-.35,.57,.09,K,5),e.box(.55,.061,.215,o*.5,.394,.12,Yt),ve(e,[[.45,.31,.17,.67],[.74,.32,.23,.84],[.99,.27,.36,.76]],be,{x:o*.59}),Ha(e,[o*1.08,.74,-.5],[o*1.02,.79,.63],[o*.91,1.15,.43],[o*.99,.82,-.42]),Ha(e,[o*1.02,.79,.63],[o*.24,.83,.91],[o*.23,1.23,.61],[o*.91,1.15,.43]),ve(e,[[1,.145,.38,.52],[1.5,.155,.39,.53],[1.89,.106,.45,.56]],ha,{x:o*.45,side:ks}),xt(e,t.slice(1,-3).map(s=>ds(s,o,.18,.009)),.018,be,4);const a=ds(t[6],1,.67,.013),r=ds(t[7],1,.68,.013);N2(e,o,a,r),Ja(e,o*.98,.59,-2.22,.85)}e.box(1.48,.1,.3,0,.35,-1.53,be),ua(e,0,.81,-2,1.74),e.box(1.59,.57,.4,0,.425,-2,be),e.beam([.5,.76,.62],[.5,1.1,.21],.12,.12,se),Ls(e,.5,1.1,.2),h1(e,[[.93,.84,1.2],[.68,.86,1.96],[.37,.85,2.55]],.12),ei(e,.27,.85,2.62);for(const o of[-1,1])e.box(.53,.1,.37,o*.68,.245,-2.8,Pe);$n(e,0,-2.82,.29,.9)}function H2(e){const t=Qo(e,[[-2.22,.82,.4,.21,.78,.66,.35],[-1.93,.91,.43,.25,.84,.83,.25],[-1.47,.96,.46,.27,.87,.86,.12],[-.45,.975,.46,.28,.87,.86,.12],[.48,.94,.48,.26,.81,.84,.12],[.78,.91,.5,.23,.75,.8,.47],[1.37,.76,.55,.17,.56,.76,.48],[1.7,.626,.58,.122,.42,.75,.51],[2.02,.44,.61,.06,.27,.72,.55],[2.25,.278,.631,-.006,.159,.63,.595],[2.44,.135,.644,-.086,.07,.54,.626],[2.59,.016,.65,-.19,.008,.42,.65]],{c:"#a6ada4",s:7,m:1},{inner:Yt,rail:K,stripe:K,liner:K});for(const o of[-1,1])for(const a of[.29,.61])xt(e,t.slice(0,-1).map(r=>ds(r,o,a)),.016,K,5);e.box(.83,.18,.27,0,.57,-1.27,Yt),e.post(0,.27,-1.75,.46,.07,K,8),ua(e,.06,.86,-1.75,.48),ve(e,[[-1.22,.24,.13,.87],[-1.04,.29,.13,1],[-.73,.24,.14,.83]],Me,{x:.16}),Ha(e,[-.09,.86,-.79],[.41,.86,-.79],[.37,1.14,-.94],[-.06,1.14,-.94]),e.beam([.16,.91,-1.11],[.16,1.23,-1.26],.09,.1,se),Ls(e,.16,1.23,-1.26,.135),e.box(.42,.36,1.42,-.64,.306,-.34,K),ve(e,[[-1.08,.17,.476,.51],[-.92,.215,.476,.516],[.32,.21,.476,.516],[.4,.16,.476,.508]],Yt,{x:-.64}),e.box(.82,.024,.57,0,.496,1.29,Yt).box(.12,.015,.034,0,.52,1.12,K),We(e,[-.35,.58,1.23],[-.35,.64,2.06],.026,se),e.box(.14,.12,.29,-.35,.64,1.27,se);for(const o of[-1,1])Ja(e,o*.79,.426,-2,.75),e.post(o*.86,.43,-1.48,.07,.044,se,7);$n(e,0,-2.33,.24,.82)}function U2(e){for(const o of[-.91,.91]){const a=[[0,-3.38],[.313,-3.38],[.328,2.57],[.27,2.97],[.14,3.31],[0,3.54]],r=new Cr(a.map(s=>new X(...s)),12);r.rotateX(Math.PI/2).translate(o,.008,0),e.add(r,K);for(const s of[-2,-.2,1.68])e.box(.31,.28,.16,o,.407,s,K)}ve(e,[[-3.34,1.13,.51,.61],[-3.23,1.265,.49,.61],[2.76,1.265,.49,.61],[3.06,1.12,.51,.61]],Yt,{side:K});const t=(o,a)=>{const r=a[0]-o[0],s=a[1]-o[1],n=Math.hypot(r,s),i=(c,f,d=0)=>[o[0]+r*c+d*s/n,f,o[1]+s*c-d*r/n],l=Math.ceil(n/1.4);e.beam(i(0,.735),i(1,.735),.032,.028,K),e.beam(i(0,1.26),i(1,1.26),.041,.04,K);for(let c=0;c<l;c++){const f=Math.min(.09/n,.1),d=c/l+f,h=(c+1)/l-f,u=[i(d,.717,.018),i(h,.717,.018),i(d,.99,.018),i(h,.99,.018),i(d,1.025,.026),i(h,1.025,.026),i(d,1.055,.018),i(h,1.055,.018)],p=new Te;p.setAttribute("position",new pe(u.flat(),3)),p.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7]),p.computeVertexNormals(),e.add(p,Me),e.beam(i(c/l,.615),i(c/l,1.26),.04,.042,K)}};for(const o of[-1,1]){const a=o*1.17;t([a,-2.65],[a,-.24]),t([a,.43],[a,2.13]),t([a,2.13],[o*1.01,2.53]),t([o*1.01,2.53],[o*.32,2.6]),t([a,-2.65],[o*.92,-2.83]),t([o*.92,-2.83],[o*.36,-2.83]);for(const[s,n]of[[a,-.24],[o*.32,2.6]])e.box(.043,.65,.043,s,.945,n,K);if(o<0){for(const s of[.71,1.2])e.beam([a+.07,s,-.25],[a+.13,s,-.84],.031,.034,K);e.box(.031,.51,.034,a+.13,.955,-.84,K),e.box(.065,.053,.075,a+.03,1.16,.43,se)}const r=o<0?.63:.94;e.box(.48,.48,1.64,o*.83,.85,r+.72,be),ve(e,[[r-.11,.18,1.08,1.15],[r,.26,1.06,1.17],[r+1.37,.26,1.06,1.17],[r+1.48,.19,1.09,1.17]],ha,{x:o*.84,side:ks}),ve(e,[[r,.045,1.09,1.36],[r+.11,.082,1.08,1.43],[r+1.28,.082,1.08,1.43],[r+1.43,.049,1.1,1.37]],ha,{x:o*1.04});for(const[s,n,i]of[[-1.54,-2.49,2.34],[-1.54,-.62,2.43],[-1.54,.3,2.32]])e.bar([o*1.16,1.23,s],[o*1.17,i,n],.023,K,5)}ve(e,[[-2.56,1.05,2.3,2.36],[-2.43,1.2,2.31,2.42],[-1.6,1.21,2.39,2.51],[-.66,1.21,2.35,2.49],[.39,1.14,2.27,2.37]],d1),ve(e,[[-.68,.32,.61,1.35],[-.4,.37,.61,1.46],[-.15,.28,.61,1.29]],be,{x:.69}),Ls(e,.7,1.38,-.7),ua(e,.7,1.19,-1.05,.52),e.post(.7,.61,-1.05,.47,.08,K,6),ua(e,-.39,1.1,-2.29,1.1),e.box(.98,.39,.47,-.39,.804,-2.29,be),$n(e,0,-3.32,.31,.87),ei(e,.98,.63,2.69)}function G2(e){Qo(e,[[-4.48,1.29,.92,.46,1.16,.79,.88],[-4.22,1.5,.99,.53,1.34,.84,.98],[-3.66,1.62,1.05,.65,1.44,.83,1.01],[-1.57,1.69,1.16,.68,1.43,.83,1.01],[.12,1.67,1.36,.62,1.32,.78,1.02],[1.62,1.51,1.47,.53,1.13,.64,1.39],[2.85,1.19,1.53,.39,.82,.73,1.55],[3.4,.986,1.573,.286,.64,.72,1.59],[3.92,.76,1.6,.17,.45,.67,1.62],[4.36,.53,1.613,.055,.277,.59,1.626],[4.74,.31,1.61,-.07,.14,.48,1.62],[4.96,.17,1.599,-.188,.072,.42,1.603],[5.16,.027,1.58,-.32,.011,.35,1.58]],Me,{inner:Yt}),z2(e,-4.96,2.54,.41),e.box(2.41,.35,.52,0,.67,-4.64,be),ua(e,-.15,1.83,-4.18,1.98),e.box(1.86,.72,.48,-.15,1.36,-4.1,be),ve(e,[[.51,1.19,1.18,1.71],[.58,1.41,1.11,1.96],[1.45,1.29,1.3,1.92],[2.37,.99,1.44,1.79],[3.44,.54,1.52,1.68]],be);for(const t of[-1,1])ve(e,[[-2.05,.09,1.13,1.43,t*1.41],[-1.62,.15,1.13,1.61,t*1.38],[-.42,.15,1.18,1.83,t*1.35],[.63,.15,1.24,1.93,t*1.28]],be),Ha(e,[t*1.37,1.85,.56],[t*.62,1.98,1.23],[t*.56,3.37,.4],[t*1.27,3.3,-.25]),Ha(e,[t*1.42,1.48,-1.91],[t*1.37,1.85,.56],[t*1.27,3.3,-.25],[t*1.29,3.24,-1.36]),e.beam([t*1.4,1.14,-2.67],[t*1.25,3.31,-1.91],.13,.16,be),e.beam([t*1.641,.91,-.11],[t*1.536,1.03,1.18],.035,.14,No),e.beam([t*1.528,1.04,1.27],[t*1.419,1.1,1.88],.035,.11,No),Ja(e,t*1.38,1.01,-4);Ha(e,[-.62,1.98,1.23],[.62,1.98,1.23],[.56,3.37,.4],[-.56,3.37,.4]),ve(e,[[-2.54,1.11,3.31,3.37],[-2.29,1.36,3.27,3.43],[-.36,1.37,3.31,3.51],[.6,1.09,3.35,3.46]],be,{side:Fs}),ve(e,[[-.9,.27,3.43,3.58],[-.62,.39,3.44,3.65],[-.24,.27,3.45,3.56]],be),ua(e,.6,2.28,.1,.6),e.box(.55,1.15,.46,.6,1.595,.1,be),ve(e,[[.44,.27,1.69,2.43],[.64,.31,1.78,2.51],[.82,.24,1.89,2.31]],se,{x:.61}),e.box(1.32,.13,.85,.5,1.805,.46,Yt),e.box(.74,.18,.32,-.39,1.33,-3.74,be),Ls(e,.6,2.55,.58),h1(e,[[1.62,1.34,-.05],[1.4,1.49,1.96],[.91,1.57,3.47],[.43,1.61,4.46],[.06,1.59,4.99]],.44),ei(e,.38,1.63,4.51),ve(e,[[2.47,.36,1.76,1.8],[2.83,.33,1.73,1.78]],No)}const W2={c:"#626363",m:6},Q2={c:"#252c31",m:4},hs={c:"#444b4d",m:4},V2={c:"#c2b29a",m:4},Ds={c:"#a97048",m:3};function j2(e){const t=[[-1.52,.38,-.13,.14,.145,.12,.17],[-1.21,.55,-.29,.19,.16,.23,.646],[-.99,.575,-.31,.22,.17,.255,.91],[-.71,.59,-.33,.23,.18,.23,1],[-.44,.592,-.34,.25,.18,.205,.975],[-.13,.585,-.33,.26,.19,.18,.92],[.15,.574,-.31,.28,.25,.21,.94],[.42,.56,-.28,.31,.49,.27,1.03],[.68,.526,-.23,.34,.6,.28,.91],[.92,.477,-.16,.37,.59,.24,.735],[1.16,.398,-.09,.39,.54,.2,.61],[1.492,.163,-.057,.331,.36,.076,.399],[1.55,.003,.037,.321,.325,.001,.331]],o=t.map(([n,i,l,c,f,d,h])=>{const u=c-.065,p=Math.max(-.032,l+.04),g=Rt.smoothstep(n,.39,1.54),m=(C,y)=>[C,y,n-.19*g*((c-y)/(c-l))**2*(y<c?1:0)],v=f+(.745-f)*Rt.smoothstep(n,-.98,-.11)*(1-Rt.smoothstep(n,.15,.87)),x=Rt.smoothstep(n,.19,.87),b=Rt.lerp(v+(.105-.095*g)*Rt.smoothstep(n,-1.38,-.23),u+.046,x),w=Rt.lerp(v,c+.105*(1-g),x),M=Rt.lerp(v,h-.038*(1-g),x),D=[m(.77*i,l+(p-l)*.49),m(.89*i,p),m(.9*i,p+.027),m(i,u-.025),m(i*.995,u),m(i*.94,b),m(i*.81,w),m(Math.min(d+.022,i*.74),M),m(d,Math.max(h-.06*(1-g),v+.012)),m(d*.8,h)];return[m(0,l),...D,...D.slice().reverse().map(([C,y,B])=>[-C,y,B])]}),a=[be,be,Fs,be,se,Me,Me,W2,se,Me],r=e.parts.length;Qr(e,o,[...a,Me,...a.slice().reverse()],be,.78);const s=new Ke(Me.c);for(const n of[7,8,12,13]){const{uv:i,color:l}=e.parts[r+n].attributes;for(let c=0;c<t.length;c++)if(t[c][0]>=.68)for(const f of[2*c,2*c+1])i.setX(f,7),l.setXYZ(f,s.r,s.g,s.b)}ve(e,[[-1.17,.09,.63,.71],[-1.02,.205,.85,.995],[-.84,.247,.94,1.135],[-.44,.204,.96,1.15],[-.18,.165,.92,1.11],[.07,.13,.92,1.08],[.22,.065,.956,1.045]],Q2,{bevel:.32,soften:1}),ve(e,[[.04,.105,.94,1.23],[.16,.195,.94,1.32],[.33,.18,.955,1.29],[.58,.095,.9,1.025]],Me,{side:se}),e.box(.17,.077,.018,0,1.239,.056,No,{rx:-.15});for(const n of[-1,1])e.bar([n*.1,1.29,.12],[n*.215,1.49,.07],.022,K,5),We(e,[n*.21,1.49,.07],[n*.31,1.48,-.005],.03,se,6),e.bar([n*.25,1,.43],[n*.415,1.065,.38],.023,se,5),e.add(new la(1,7,3).scale(.1,.057,.067).translate(n*.414,1.087,.383),se),e.beam([n*.359,1.085,.321],[n*.47,1.092,.321],.01,.051,No)}function q2(e,t,o,a,r){for(const s of[-1,1])xt(e,[[s*o,a,t],[-s*o*.82,a+.016,t+r],[s*o*.62,a+.012,t+2*r]],.009,se,4)}function Y2(e){Qo(e,[[-1.64,.016,.19,-.08,.009,.4,.19],[-1.25,.19,.16,.045,.14,.6,.19],[-.75,.3,.16,.1,.24,.64,.215],[-.53,.345,.17,.12,.28,.58,.24],[-.39,.356,.175,.12,.29,.72,.056],[-.13,.36,.18,.125,.29,.84,.032],[.26,.35,.19,.12,.28,.79,.035],[.5,.355,.2,.158,.336,.53,.068],[.7,.352,.257,.164,.331,.85,.289],[.95,.322,.255,.122,.305,.8,.28],[1.17,.255,.192,.074,.22,.55,.24],[1.64,.014,.245,-.096,.007,.38,.25]],Me,{deck:Me,inner:Me,liner:Me,rail:Me,stripe:se,boot:Me});const t=[[.2,.189,-.53],[.26,.197,-.39],[.306,.203,-.13],[.282,.213,.26],[.177,.222,.5],[.113,.226,.59]];for(const a of[-1,1])xt(e,t.map(([r,s,n])=>[r*a,s,n]),.021,se,5);for(const[a,r,s]of[[-.53,.2,.189],[.59,.113,.226]])We(e,[-r,s,a],[r,s,a],.021,se,5);ve(e,[[-.33,.17,.041,.065],[-.18,.21,.034,.063],[.03,.18,.036,.059]],hs),e.box(.36,.15,.052,0,.14,-.34,hs,{rx:-.25});for(const a of[-1,1])e.beam([a*.185,.192,.3],[a*.14,.206,.47],.061,.035,hs);for(const a of[-1,1])xt(e,[[a*.175,.293,.73],[-a*.155,.294,.87],[a*.13,.276,1.015]],.009,se,4);const o=new Ze(.146,.155,.025,12).scale(1,1,1.45).translate(0,.223,-.83);e.add(o,se)}function K2(e){Qo(e,[[-1.62,.17,.071,.045,.16,.68,.076],[-1.46,.31,.077,.069,.285,.74,.081],[-1.03,.38,.084,.077,.35,.74,.092],[-.25,.4,.085,.078,.37,.74,.094],[.48,.38,.087,.07,.35,.74,.097],[.98,.31,.096,.04,.27,.74,.106],[1.37,.18,.13,-.013,.14,.7,.146],[1.62,.025,.18,-.087,.012,.6,.185]],Me,{deck:be,rail:Me,stripe:Me,boot:Me}),ve(e,[[-1.36,.2,.078,.1],[-1.17,.31,.083,.104],[-.35,.34,.09,.108],[.38,.3,.091,.108],[.56,.22,.094,.104]],hs);for(const t of[-1,1])for(let o=0;o<6;o++)e.beam([t*.048,.11,-1.06+o*.23],[t*.275,.11,-.98+o*.23],.012,.008,Yt);q2(e,.66,.204,.112,.19),e.box(.055,.014,.14,0,.109,-.005,se),ve(e,[[-1.38,.012,-.24,-.055],[-1.28,.018,-.29,-.06],[-1.05,.012,-.07,-.058]],se)}function X2(e){Qo(e,[[-2.44,.018,.5,-.065,.009,.44,.48],[-2.12,.151,.4,.042,.084,.68,.24],[-1.55,.33,.33,.112,.22,.88,.048],[-.8,.434,.3,.155,.33,.91,.035],[0,.46,.29,.17,.36,.91,.033],[.78,.437,.3,.15,.33,.91,.035],[1.53,.373,.34,.235,.352,.88,.046],[1.79,.332,.365,.228,.315,.84,.064],[2.12,.15,.42,.034,.084,.68,.26],[2.44,.016,.53,-.08,.008,.44,.51]],Me,{deck:Pe,inner:Ds,rail:Pe,liner:Ds,stripe:Me,boot:Me});for(const[t,o]of[[-1.5,.29],[1.2,.35]]){for(const a of[-.13,.13])e.box(o*2,.04,.045,0,.357,t+a,Pe);for(let a=-2;a<=2;a++)e.box(o*.29,.025,.24,a*o*.34,.365,t,Yt)}for(const[t,o]of[[-.89,.377],[-.37,.392],[.36,.392],[.9,.377]]){const a=[[0,.044,t],[o*.65,.053,t],[o*.84,.107,t],[o,.277,t]];for(const r of[-1,1])xt(e,a.map(([s,n,i])=>[r*s,n,i]),.012,ks,4)}for(const[t,o]of[[-1.5,.3],[1.2,.35]])for(const a of[-1,1])e.box(.036,.09,.22,a*(o-.038),.321,t,Pe);e.beam([-.422,.274,0],[.422,.274,0],.079,.033,Pe)}function Bi(e,t=!0){Qo(e,[[-1.83,.45,.39,.09,.34,.78,.32],[-1.57,.57,.36,.15,.46,.81,.074],[-.95,.68,.335,.19,.54,.87,.063],[-.22,.72,.34,.2,.58,.87,.06],[.5,.69,.36,.18,.54,.85,.062],[1.09,.56,.405,.135,.42,.82,.072],[1.51,.34,.452,.063,.22,.76,.17],[1.84,.023,.52,-.06,.011,.3,.5]],Me,{deck:Pe,inner:Ds,rail:Pe,liner:Pe,stripe:be});for(const[o,a,r]of[[-1.24,.57,.3],[-.15,.665,.36],[.92,.545,.32]]){e.box(a*2,.046,.245,0,r-.023,o,Pe);for(const s of[-1,1])e.beam([s*a*.7,.107,o],[s*a*.85,r-.048,o],.055,.084,Pe)}e.box(.92,.048,.15,0,.258,-.62,Pe),ve(e,[[-.31,.18,.355,.39],[-.24,.215,.355,.405],[-.06,.21,.355,.405],[.01,.18,.355,.39]],ha,{side:ks});for(const o of[-1,1])e.post(o*.69,.335,-.52,.061,.029,K,6),e.torus(o*.69,.43,-.52,.037,.01,K,{n:4,m:8,flat:!1}),t&&(We(e,[o*.33,.34,-1.41],[o*.32,.38,.63],.021,Pe,7),ve(e,[[.62,.021,.36,.4],[.77,.063,.36,.4],[1.17,.071,.36,.387],[1.26,.05,.36,.38]],Pe,{x:o*.32}))}function Z2(e){Qo(e,[[-3.98,.73,.68,.13,.47,.7,.69],[-3.49,1.04,.7,.35,.72,.68,.72],[-3.21,1.13,.72,.44,.82,.64,.39],[-2.36,1.28,.74,.55,.98,.61,.39],[-1.53,1.34,.77,.66,1.02,.55,.42],[-.94,1.35,.8,.72,1.03,.46,.81],[.25,1.31,.83,.73,.98,.5,.86],[1.55,1.12,.88,.61,.81,.54,.92],[2.72,.76,.94,.38,.5,.46,.97],[3.55,.37,1,.14,.22,.46,1.02],[4.1,.023,1.06,-.13,.011,.36,1.06]],Me,{inner:Pe,stripe:Fs}),ve(e,[[-.94,.037,-1.01,-.38],[-.62,.107,-1.04,-.46],[.45,.08,-.85,-.48],[.78,.032,-.57,-.46]],se),ve(e,[[-3.53,.024,-.77,-.08],[-3.22,.036,-.66,-.11]],se),ve(e,[[-1.4,.83,.73,1.25],[-1.14,.94,.73,1.36],[.13,.91,.79,1.38],[1.12,.75,.85,1.29],[1.91,.49,.89,1.09],[2.2,.3,.92,.98]],be);for(const a of[-1,1]){e.beam([a*.929,1.18,-1.03],[a*.906,1.19,.05],.025,.105,No),e.beam([a*.882,1.19,.19],[a*.773,1.13,.94],.024,.1,No),ve(e,[[-3.23,.145,.71,1.36],[-2.84,.22,.68,1.43],[-1.64,.22,.72,1.43]],Pe,{x:a*.7,side:be});const r=[[.87,.76,-3.69],[1.22,.74,-2.36],[1.31,.8,-.48],[1.08,.91,1.58],[.62,.99,2.99],[.12,1.06,3.92]];xt(e,r.map(([s,n,i])=>[a*s,n+.44,i]),.012,Ft,4);for(const[s,n,i]of r)We(e,[a*s,n,i],[a*s,n+.44,i],.014,K,4);Ja(e,a*.79,.72,-3.62,.8),e.post(a*.99,.777,-1.32,.08,.086,K,8,.052),e.post(a*.99,.857,-1.32,.045,.052,Ft,8,.084);for(const s of[-.107,0,.107])e.box(.012,.011,1.24,a*.7+s,1.435,-2.29,Ds)}e.box(.71,.032,.47,0,1.39,-.93,Pe),e.box(.67,.3,.045,0,1.09,-1.412,Pe),We(e,[0,.56,-3.6],[.1,1.16,-2.92],.039,Pe,6),We(e,[.1,1.16,-2.92],[.42,1.49,-2.5],.018,K,6),We(e,[0,1.34,.42],[0,9.46,.32],.052,K,8),We(e,[0,2.12,.42],[0,2.21,-2.64],.049,K);const o=[[-2.7,.045],[-2.42,.11],[-2.04,.1],[-2,.1],[-1.54,.155],[-1.12,.125],[-1.08,.125],[-.65,.169],[-.25,.15],[-.21,.15],[.31,.178]].map(([a,r])=>Array.from({length:8},(s,n)=>{const i=n*Math.PI/4;return[r*Math.cos(i),2.2+r*(1+Math.sin(i))*(1+(a+2.7)*.071),a]}));for(const[a,r]of o.slice(0,-1).entries()){const s=[2,5,8].includes(a)?V2:d1;Qr(e,[r,o[a+1]],Array(8).fill(s),s,.8)}for(const a of[[0,.72,-3.82],[0,1.06,4.01]])We(e,a,[0,9.43,.32],.011,Ft,4);We(e,[0,1.21,3.94],[0,8.86,.58],.042,ha,6);for(const a of[-1,1]){const r=[a*.73,5.09,.37];We(e,[0,5.14,.37],r,.025,K,5),xt(e,[[a*1.26,.85,.24],r,[0,9.36,.32]],.011,Ft,4)}}const Tn={c:"#82705e",s:7,m:3},Ri={c:"#eee9de",s:7,m:4},Ii={c:"#bea983",m:4};function J2(e){e.post(0,0,0,.966,.113,Tn,9,.106),e.post(0,.966,0,.024,.119,se,14,.114),e.post(0,.99,0,.01,.114,K,14,.037),e.post(0,.908,0,.025,.116,K,9)}function _2(e){const o=[[0,-.25],[.13,-.224],[.215,-.165],[.252,-.09],[.265,.013],[.263,.085],[.251,.16],[.222,.229],[.183,.277],[.124,.318],[.067,.343],[0,.35]],a={c:"#ede9d7",s:7,m:2},r={c:"#be563a",m:2},s=o.map(i=>new X(...i)),n=new Cr(s,28);for(const[i,l,c]of[[0,3,se],[3,6,a],[6,8,r],[8,11,a]]){const f=new Cr(s.slice(i,l+1),28);for(let d=0;d<=28;d++)for(let h=i;h<=l;h++){const u=d*s.length+h,p=n.attributes.normal;f.attributes.normal.setXYZ(d*(l-i+1)+h-i,p.getX(u),p.getY(u),p.getZ(u))}e.add(f,c)}e.torus(0,.386,0,.047,.012,Ft,{n:6,m:16,flat:!1})}function $2(e){for(const r of[-1.45,1.45]){for(const s of[-2.2,2.2])e.box(.091,3.18,.091,r,.1,s,K),e.box(.43,.048,.43,r,-1.47,s,K),e.box(.115,.07,.115,r,1.665,s,se),We(e,[r,-.43,s],[r,.31,s*.6],.031,K,4),We(e,[r,.28,s],[r*.47,.25,s],.035,K,5);e.box(.095,.11,4.48,r,.21,0,K),e.box(.15,.105,4.32,r*.43,.255,0,se,{rz:Math.sign(r)*.19})}for(const r of[-2.2,2.2])e.box(2.97,.12,.1,0,.021,r,K);const t=1.54,o=1.28,a=2.2;e.box(.15,.21,.23,1.46,o,a,se),e.add(new za(.37,.023,4,16).rotateY(Math.PI/2).translate(t,o,a),K);for(let r=0;r<3;r++){const s=2.094*r;We(e,[t,o,a],[t,o+.37*Math.sin(s),a+.37*Math.cos(s)],.015,K,4)}We(e,[t,o,a+.32],[t+.12,o,a+.32],.022,se,5)}function ef(e){const t=[[-1.6,2.78],[-1.46,2.96],[-1.19,3.1],[-.77,3.19],[0,3.235],[.77,3.19],[1.19,3.1],[1.46,2.96],[1.6,2.78]];for(const r of[-2.2,2.2])for(const s of[-1,1]){const n=s*1.425;e.post(n,1.54,r,1.17,.039,K,8),e.post(n,1.56,r,.1,.065,K,8),We(e,[n,2.37,r],[s*1.13,3.025,r],.024,K,6)}for(const r of[-3.14,-2.2,0,2.2,3.14])xt(e,t.map(([s,n])=>[s,n-.087,r]),.026,K,6);for(const r of[-1.49,0,1.49])e.box(.052,.054,6.4,r,r===0?3.105:2.68,0,K);function o(r){const s=r.flat(2),n=[],i=r[0].length;for(let c=0;c<r.length-1;c++)for(let f=0;f<i-1;f++){const d=c*i+f;n.push(d,d+i,d+1,d+1,d+i,d+i+1)}const l=new Te;l.setAttribute("position",new pe(s,3)),l.setIndex(n),l.computeVertexNormals(),e.add(l,Ri)}const a=Array.from({length:13},(r,s)=>6.6*(s/12-.5));o(a.map(r=>t.map(([s,n])=>[s,n-.027*Math.cos(r*Math.PI/2.2)**2,r])));for(const r of[-1,1]){const s=Array.from({length:49},(n,i)=>{const l=6.6*(i/48-.5),c=2.57+.045*Math.cos(i*Math.PI/4);return[[r*1.6,2.78-.027*Math.cos(l*Math.PI/2.2)**2,l],[r*1.603,c,l]]});o(s),xt(e,s.map(n=>n[1]),.009,Ri,3)}}function tf(e){const t={c:"#304146",m:2};for(const o of[-.77,.77])e.box(.56,.39,2.19,o,-.005,0,t),e.box(.108,.21,2.36,o,.241,0,Tn);for(let o=0;o<14;o++)e.box(.163,.059,2.4,(o-6.5)*.17,.399,0,o%4===1?Tn:Pe);for(const o of[-1.16,1.16])e.box(2.38,.134,.08,0,.324,o,Pe);for(const o of[-1.155,1.155]){e.box(.09,.134,2.25,o,.324,0,Pe);for(const a of[-.75,.75]){const r=new Fl(.065,.26,3,8).rotateX(Math.PI/2);e.add(r.translate(o*1.034,.305,a),se)}}for(const o of[-.225,.225])xt(e,[[o,.427,.83],[o,.74,.83],[o,.84,.92],[o,.84,1.13],[o,.74,1.27],[o,-.53,1.27]],.023,Ft,6);for(const o of[-.37,-.1,.17,.44])We(e,[-.225,o,1.27],[.225,o,1.27],.024,K,5);Ja(e,.98,.43,-.94),Ja(e,-.98,.43,.77,.86);for(let o=0;o<3;o++){const a=new za(.095+o*.019,.01,4,12).rotateX(Math.PI/2).scale(1,1,1.42);e.add(a.translate(.79,.438,-.68),Ii)}xt(e,[[.8,.45,-.83],[.89,.45,-.92],[.98,.49,-.97]],.011,Ii,5)}const ti={runabout:O2,pontoon:U2,fishing:H2,rowboat:Bi,jetski:j2,kayak:Y2,canoe:X2,paddleboard:K2,sailboat:Z2,cruiser:G2,rowed:e=>Bi(e,!1),pile:J2,lift:$2,canopy:ef,raft:tf,buoy:_2,stone(e){const t=new Na(1,4),o=t.attributes.position,a=new Map;e.add(t,{c:"#9e9585",s:7,m:st});const r=t.attributes.color,s=new Ke("#766f63"),n=new Ke("#c8bdab"),i=[];for(let f=0;f<o.count;f++){const d=o.getX(f),h=o.getY(f),u=o.getZ(f),p=.94+.09*Math.sin(3*d+2*h-.7*u)+.065*Math.sin(4*u-3*h)+.033*Math.cos(6*d+4*u),g=Math.min(h*p,.72+.17*d-.19*u);o.setXYZ(f,d*p*.91+.15*h,g*.59-.12*d+.035*u,u*p*.69+.09*d*h);const m=.5+.5*Math.sin(19*h+8*d+2*Math.sin(3*u+2*d)),v=s.clone().lerp(n,.16*m+.28*m**6);r.setXYZ(f,v.r,v.g,v.b);const x=[d,h,u].map(b=>Math.round(b*1e5)).join(",");i.push(x),a.has(x)||a.set(x,new V)}t.computeVertexNormals();const l=t.attributes.normal,c=new V;for(let f=0;f<l.count;f++)a.get(i[f]).add(c.fromBufferAttribute(l,f));for(let f=0;f<l.count;f++)c.fromBufferAttribute(l,f).lerp(a.get(i[f]).normalize(),.88).normalize(),l.setXYZ(f,c.x,c.y,c.z)},reeds(e){Pi(e,34,.62,1.5,.02,"#46561f","#76803a",3);for(let t=0;t<7;t++){const o=t*2.4,a=.12+.35*(t*37%10/10),r=Math.cos(o)*a,s=Math.sin(o)*a;e.post(r,1.25,s,.24,.017,{c:"#573b22",m:$},5),e.bar([r*.9,0,s*.9],[r,1.5,s],.006,{c:"#7d8446",m:$},3)}},cordgrass(e){Pi(e,42,.8,.95,.018,"#566326","#8e8a4a",3)},lily(e){for(let t=0;t<9;t++){const o=t*2.39996,a=.16+.2*Math.sqrt(t)*.95,r=.15+.07*(t*53%10/10),s=new Go(r,10,.3,Math.PI*2-.5);s.applyMatrix4(new he().makeRotationX(-Math.PI/2).premultiply(new he().makeRotationY(o*1.7)).premultiply(new he().makeTranslation(Math.cos(o)*a,.004*t%.015,Math.sin(o)*a))),e.add(s,{c:t%3?"#4d7a35":"#5f8a3e",m:$})}for(let t=0;t<5;t++)e.ball(.2+Math.cos(t*1.257)*.05,.07,.1+Math.sin(t*1.257)*.05,.045,{c:"#efe6ea",m:$},4,2,1.4);e.ball(.2,.08,.1,.035,{c:"#e7bd4c",m:$},5,4)}};function Pi(e,t,o,a,r,s,n,i){const l=[],c=[],f=[],d=new Ke(s),h=new Ke(n);for(let p=0;p<t;p++){const g=p*2.39996,m=o*Math.sqrt((p+.5)/t),v=Math.cos(g)*m,x=Math.sin(g)*m,b=a*(.62+.38*(p*71%17/17)),w=.18+.3*(p*29%11/11),M=g+p,D=l.length/3;for(let C=0;C<=i;C++){const y=C/i,B=w*y*y*b*.6,S=r*(1-y*.92),I=v+Math.cos(M)*B,k=x+Math.sin(M)*B,P=d.clone().lerp(h,y);if(l.push(I-Math.sin(M)*S,b*y,k+Math.cos(M)*S,I+Math.sin(M)*S,b*y,k-Math.cos(M)*S),c.push(P.r,P.g,P.b,P.r,P.g,P.b),C<i){const T=D+C*2;f.push(T,T+1,T+2,T+1,T+3,T+2)}}}const u=new Te;u.setAttribute("position",new pe(l,3)),u.setAttribute("normal",new pe(l.flatMap((p,g)=>g%3===0?[p*.5,.86,l[g+2]*.5]:[]),3)),u.setIndex(f),e.add(u,{c:"#ffffff",m:$}),e.parts.at(-1).setAttribute("color",new pe(c,3))}const of={runabout:420,pontoon:460,fishing:420,rowboat:420,jetski:420,kayak:420,canoe:420,paddleboard:420,sailboat:560,cruiser:560,pile:340,lift:300,canopy:460,raft:300,buoy:200,stone:150,reeds:150,cordgrass:150,lily:110},ki=new Set(["runabout","pontoon","fishing","rowboat","jetski","kayak","canoe","paddleboard","sailboat","cruiser"]);function af(e){const t=new mt;return ti[e](t),t.build()}function rf(e){const t=new mt;ti[e](t);const o=(t.lids??[]).filter(n=>n.length>1),a=[],r=[];for(const n of o){const i=a.length/3;for(const[l,c,f]of n)a.push(-l,c,f,l,c,f);for(let l=0;l+1<n.length;l++){const c=i+l*2;r.push(c,c+2,c+1,c+1,c+2,c+3)}}if(!r.length)return null;const s=new Te;return s.setAttribute("position",new pe(a,3)),s.setIndex(r),s}function sf(e){return Wr(new Wn({colorWrite:!1,side:Ce}),e)}function nf(e){const t=l1(),o=t.onBeforeCompile;return t.side=Ce,t.onBeforeCompile=(a,r)=>{o(a,r),a.uniforms.uFloat=e,a.fragmentShader=a.fragmentShader.replace("diffuseColor.rgb=c;",`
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
        #include <project_vertex>`)},t.customProgramCacheKey=()=>"water-float",t}function J4(e){const t=new Map,o={};for(const a of Object.keys(ti)){const r=of[a];if(!r)continue;t.has(r)||t.set(r,Wr(nf(e),r));const s=af(a),n=/runabout|pontoon|fishing|cruiser|sailboat|canopy/.test(a),i=ki.has(a)?rf(a):null;i&&!t.has("lid"+r)&&t.set("lid"+r,sf(r)),o[`${ki.has(a)?"boat":"water"}.${a}`]=i?{parts:[{geometry:s,material:t.get(r),castShadow:n},{geometry:i,material:t.get("lid"+r),castShadow:!1,renderOrder:.5}],range:r}:{geometry:s,material:t.get(r),range:r,castShadow:n}}return o}function _4(e,{mirror:t=!1}={}){return{waterDock:Zt(f1(),"deck"),waterDeep:i1(e,{deep:!0,mirror:t}),bedDeep:F2(),poolShell:new dt({color:"#8fb9c2"})}}var lf=(()=>{const e=new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),t=new Float32Array([0,0,2,0,0,2]),o=new Te;return o.setAttribute("position",new de(e,3)),o.setAttribute("uv",new de(t,2)),o})(),Nt=class En{static get fullscreenGeometry(){return lf}constructor(t="Pass",o=new Uo,a=new Xa){this.name=t,this.renderer=null,this.scene=o,this.camera=a,this.screen=null,this.rtt=!0,this.needsSwap=!0,this.needsDepthBlit=!1,this.needsDepthTexture=!1,this.enabled=!0}get renderToScreen(){return!this.rtt}set renderToScreen(t){if(this.rtt===t){const o=this.fullscreenMaterial;o!==null&&(o.needsUpdate=!0),this.rtt=!t}}set mainScene(t){}set mainCamera(t){}setRenderer(t){this.renderer=t}isEnabled(){return this.enabled}setEnabled(t){this.enabled=t}get fullscreenMaterial(){return this.screen!==null?this.screen.material:null}set fullscreenMaterial(t){let o=this.screen;o!==null?o.material=t:(o=new Ve(En.fullscreenGeometry,t),o.frustumCulled=!1,this.scene===null&&(this.scene=new Uo),this.scene.add(o),this.screen=o)}getFullscreenMaterial(){return this.fullscreenMaterial}setFullscreenMaterial(t){this.fullscreenMaterial=t}getDepthTexture(){return null}setDepthTexture(t,o=rr){}render(t,o,a,r,s){throw new Error("Render method not implemented!")}setSize(t,o){}initialize(t,o,a){}dispose(){for(const t of Object.keys(this)){const o=this[t];(o instanceof Le||o instanceof t1||o instanceof As||o instanceof En)&&this[t].dispose()}this.fullscreenMaterial!==null&&this.fullscreenMaterial.dispose()}},cf=class extends Nt{constructor(){super("ClearMaskPass",null,null),this.needsSwap=!1}render(e,t,o,a,r){const s=e.state.buffers.stencil;s.setLocked(!1),s.setTest(!1)}},ff=`#ifdef COLOR_WRITE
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
}`,oi="varying vec2 vUv;void main(){vUv=position.xy*0.5+0.5;gl_Position=vec4(position.xy,1.0,1.0);}",df=class extends He{constructor(){super({name:"CopyMaterial",defines:{COLOR_SPACE_CONVERSION:"1",DEPTH_PACKING:"0",COLOR_WRITE:"1"},uniforms:{inputBuffer:new le(null),depthBuffer:new le(null),channelWeights:new le(null),opacity:new le(1)},blending:sr,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:ff,vertexShader:oi}),this.depthFunc=Ol}get inputBuffer(){return this.uniforms.inputBuffer.value}set inputBuffer(e){const t=e!==null;this.colorWrite!==t&&(t?this.defines.COLOR_WRITE=!0:delete this.defines.COLOR_WRITE,this.colorWrite=t,this.needsUpdate=!0),this.uniforms.inputBuffer.value=e}get depthBuffer(){return this.uniforms.depthBuffer.value}set depthBuffer(e){const t=e!==null;this.depthWrite!==t&&(t?this.defines.DEPTH_WRITE=!0:delete this.defines.DEPTH_WRITE,this.depthTest=t,this.depthWrite=t,this.needsUpdate=!0),this.uniforms.depthBuffer.value=e}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}get colorSpaceConversion(){return this.defines.COLOR_SPACE_CONVERSION!==void 0}set colorSpaceConversion(e){this.colorSpaceConversion!==e&&(e?this.defines.COLOR_SPACE_CONVERSION=!0:delete this.defines.COLOR_SPACE_CONVERSION,this.needsUpdate=!0)}get channelWeights(){return this.uniforms.channelWeights.value}set channelWeights(e){e!==null?(this.defines.USE_WEIGHTS="1",this.uniforms.channelWeights.value=e):delete this.defines.USE_WEIGHTS,this.needsUpdate=!0}setInputBuffer(e){this.uniforms.inputBuffer.value=e}getOpacity(e){return this.uniforms.opacity.value}setOpacity(e){this.uniforms.opacity.value=e}},u1=class extends Nt{constructor(e,t=!0){super("CopyPass"),this.fullscreenMaterial=new df,this.needsSwap=!1,this.renderTarget=e,e===void 0&&(this.renderTarget=new Le(1,1,{minFilter:ye,magFilter:ye,stencilBuffer:!1,depthBuffer:!1}),this.renderTarget.texture.name="CopyPass.Target"),this.autoResize=t}get resize(){return this.autoResize}set resize(e){this.autoResize=e}get texture(){return this.renderTarget.texture}getTexture(){return this.renderTarget.texture}setAutoResizeEnabled(e){this.autoResize=e}render(e,t,o,a,r){this.fullscreenMaterial.inputBuffer=t.texture,e.setRenderTarget(this.renderToScreen?null:this.renderTarget),e.render(this.scene,this.camera)}setSize(e,t){this.autoResize&&this.renderTarget.setSize(e,t)}initialize(e,t,o){o!==void 0&&(this.renderTarget.texture.type=o,o!==yo?this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1":e!==null&&e.outputColorSpace===kt&&(this.renderTarget.texture.colorSpace=kt))}},Fi=new Ke,ai=class extends Nt{constructor(e=!0,t=!0,o=!1){super("ClearPass",null,null),this.needsSwap=!1,this.color=e,this.depth=t,this.stencil=o,this.overrideClearColor=null,this.overrideClearAlpha=-1}setClearFlags(e,t,o){this.color=e,this.depth=t,this.stencil=o}getOverrideClearColor(){return this.overrideClearColor}setOverrideClearColor(e){this.overrideClearColor=e}getOverrideClearAlpha(){return this.overrideClearAlpha}setOverrideClearAlpha(e){this.overrideClearAlpha=e}render(e,t,o,a,r){const s=this.overrideClearColor,n=this.overrideClearAlpha,i=e.getClearAlpha(),l=s!==null,c=n>=0;l?(e.getClearColor(Fi),e.setClearColor(s,c?n:i)):c&&e.setClearAlpha(n),e.setRenderTarget(this.renderToScreen?null:t),e.clear(this.color,this.depth,this.stencil),l?e.setClearColor(Fi,i):c&&e.setClearAlpha(i)}},hf=class extends Nt{constructor(e,t){super("MaskPass",e,t),this.needsSwap=!1,this.clearPass=new ai(!1,!1,!0),this.inverse=!1}set mainScene(e){this.scene=e}set mainCamera(e){this.camera=e}get inverted(){return this.inverse}set inverted(e){this.inverse=e}get clear(){return this.clearPass.enabled}set clear(e){this.clearPass.enabled=e}getClearPass(){return this.clearPass}isInverted(){return this.inverted}setInverted(e){this.inverted=e}render(e,t,o,a,r){const s=e.getContext(),n=e.state.buffers,i=this.scene,l=this.camera,c=this.clearPass,f=this.inverted?0:1,d=1-f;n.color.setMask(!1),n.depth.setMask(!1),n.color.setLocked(!0),n.depth.setLocked(!0),n.stencil.setTest(!0),n.stencil.setOp(s.REPLACE,s.REPLACE,s.REPLACE),n.stencil.setFunc(s.ALWAYS,f,4294967295),n.stencil.setClear(d),n.stencil.setLocked(!0),this.clearPass.enabled&&(this.renderToScreen?c.render(e,null):(c.render(e,t),c.render(e,o))),this.renderToScreen?(e.setRenderTarget(null),e.render(i,l)):(e.setRenderTarget(t),e.render(i,l),e.setRenderTarget(o),e.render(i,l)),n.color.setLocked(!1),n.depth.setLocked(!1),n.stencil.setLocked(!1),n.stencil.setFunc(s.EQUAL,1,4294967295),n.stencil.setOp(s.KEEP,s.KEEP,s.KEEP),n.stencil.setLocked(!0)}};function uf(e,t){const o=e.getContext();if(t<=0||typeof o.renderbufferStorageMultisample!="function")return 0;const a=o.getParameter(o.MAX_SAMPLES),r=Math.min(t,a);if(r<=0)return 0;const s=o.getParameter(o.RENDERBUFFER_BINDING),n=o.createRenderbuffer();try{return o.bindRenderbuffer(o.RENDERBUFFER,n),o.renderbufferStorageMultisample(o.RENDERBUFFER,r,o.RGBA8,1,1),r}catch{return 0}finally{o.bindRenderbuffer(o.RENDERBUFFER,s),o.deleteRenderbuffer(n)}}var Ys=1/1e3,pf=1e3,gf=class{constructor(){this.startTime=performance.now(),this.previousTime=0,this.currentTime=0,this._delta=0,this._elapsed=0,this._fixedDelta=1e3/60,this.timescale=1,this.useFixedDelta=!1,this._autoReset=!1}get autoReset(){return this._autoReset}set autoReset(e){typeof document<"u"&&document.hidden!==void 0&&(e?document.addEventListener("visibilitychange",this):document.removeEventListener("visibilitychange",this),this._autoReset=e)}get delta(){return this._delta*Ys}get fixedDelta(){return this._fixedDelta*Ys}set fixedDelta(e){this._fixedDelta=e*pf}get elapsed(){return this._elapsed*Ys}update(e){this.useFixedDelta?this._delta=this.fixedDelta:(this.previousTime=this.currentTime,this.currentTime=(e!==void 0?e:performance.now())-this.startTime,this._delta=this.currentTime-this.previousTime),this._delta*=this.timescale,this._elapsed+=this._delta}reset(){this._delta=0,this._elapsed=0,this.currentTime=performance.now()-this.startTime}getDelta(){return this.delta}getElapsed(){return this.elapsed}handleEvent(e){document.hidden||(this.currentTime=performance.now()-this.startTime)}dispose(){this.autoReset=!1}},vf=class{constructor(e=null,{depthBuffer:t=!0,stencilBuffer:o=!1,multisampling:a=0,frameBufferType:r=yo}={}){this.renderer=null,this.inputBuffer=this.createBuffer(t,o,r,a),this.outputBuffer=this.inputBuffer.clone(),this.copyPass=new u1,this.depthRenderTarget=null,this.passes=[],this.timer=new gf,this.autoRenderToScreen=!0,this.setRenderer(e)}get stableDepthTexture(){return this.depthRenderTarget===null?null:this.depthRenderTarget.depthTexture}get multisampling(){return this.inputBuffer.samples}set multisampling(e){const t=this.renderer===null?e:uf(this.renderer,e);this.multisampling!==t&&(this.inputBuffer.samples=t,this.outputBuffer.samples=t,this.inputBuffer.dispose(),this.outputBuffer.dispose())}getTimer(){return this.timer}getRenderer(){return this.renderer}setRenderer(e){if(this.renderer=e,e!==null){const t=e.getSize(new X),o=e.getContext().getContextAttributes().alpha,a=this.inputBuffer.texture.type;a===yo&&e.outputColorSpace===kt&&(this.inputBuffer.texture.colorSpace=kt,this.outputBuffer.texture.colorSpace=kt,this.inputBuffer.dispose(),this.outputBuffer.dispose());const r=this.multisampling;this.multisampling=r,e.autoClear=!1,this.setSize(t.width,t.height);for(const s of this.passes)s.initialize(e,o,a)}}replaceRenderer(e,t=!0){const o=this.renderer,a=o.domElement.parentNode;return this.setRenderer(e),t&&a!==null&&(a.removeChild(o.domElement),a.appendChild(e.domElement)),o}createDepthTexture(){const e=new cs;e.name="EffectComposer.InputDepth",this.inputBuffer.stencilBuffer?(e.format=Ll,e.type=zl):e.type=Ho;const t=new cs;t.format=e.format,t.type=e.type,t.name="EffectComposer.OutputDepth";const o=new cs;o.format=e.format,o.type=e.type,o.name="EffectComposer.StableDepth",this.inputBuffer.depthTexture=e,this.outputBuffer.depthTexture=t,this.inputBuffer.dispose(),this.outputBuffer.dispose();const{width:a,height:r}=this.inputBuffer;this.depthRenderTarget=new Le(a,r,{depthBuffer:!0,stencilBuffer:this.inputBuffer.stencilBuffer,depthTexture:o})}blitDepthBuffer(e){const t=this.renderer,o=this.depthRenderTarget,a=t.properties,r=t.getContext();t.setRenderTarget(o);const s=a.get(e).__webglFramebuffer,n=a.get(o).__webglFramebuffer,i=e.stencilBuffer?r.DEPTH_BUFFER_BIT|r.STENCIL_BUFFER_BIT:r.DEPTH_BUFFER_BIT;r.bindFramebuffer(r.READ_FRAMEBUFFER,s),r.bindFramebuffer(r.DRAW_FRAMEBUFFER,n),r.blitFramebuffer(0,0,e.width,e.height,0,0,o.width,o.height,i,r.NEAREST),r.bindFramebuffer(r.READ_FRAMEBUFFER,null),r.bindFramebuffer(r.DRAW_FRAMEBUFFER,null),t.setRenderTarget(null)}deleteDepthTexture(){const e=this.stableDepthTexture;for(const t of this.passes)t.getDepthTexture()===e&&t.setDepthTexture(null);this.depthRenderTarget!==null&&(this.depthRenderTarget.dispose(),this.depthRenderTarget=null),this.inputBuffer.depthTexture!==null&&(this.inputBuffer.depthTexture.dispose(),this.inputBuffer.depthTexture=null),this.outputBuffer.depthTexture!==null&&(this.outputBuffer.depthTexture.dispose(),this.outputBuffer.depthTexture=null)}createBuffer(e,t,o,a){const r=this.renderer,s=r===null?new X:r.getDrawingBufferSize(new X),n=new Le(s.width,s.height,{minFilter:ye,magFilter:ye,samples:a,stencilBuffer:t,depthBuffer:e,type:o});return o===yo&&r!==null&&r.outputColorSpace===kt&&(n.texture.colorSpace=kt),n.texture.name="EffectComposer.Buffer",n.texture.generateMipmaps=!1,n}setMainScene(e){for(const t of this.passes)t.mainScene=e}setMainCamera(e){for(const t of this.passes)t.mainCamera=e}addPass(e,t){const o=this.passes,a=this.renderer,r=a.getDrawingBufferSize(new X),s=a.getContext().getContextAttributes().alpha,n=this.inputBuffer.texture.type;if(e.renderer=a,e.setSize(r.width,r.height),e.initialize(a,s,n),this.autoRenderToScreen&&(o.length>0&&(o[o.length-1].renderToScreen=!1),e.renderToScreen&&(this.autoRenderToScreen=!1)),t!==void 0?o.splice(t,0,e):o.push(e),this.autoRenderToScreen&&(o[o.length-1].renderToScreen=!0),e.needsDepthTexture||this.depthRenderTarget!==null)if(this.depthRenderTarget===null){this.createDepthTexture();for(const i of o)i.setDepthTexture(this.stableDepthTexture)}else e.setDepthTexture(this.stableDepthTexture)}removePass(e){const t=this.passes,o=t.indexOf(e);if(o!==-1&&t.splice(o,1).length>0){const s=this.stableDepthTexture;if(s!==null){const n=(l,c)=>l||c.needsDepthTexture;t.reduce(n,!1)||(e.getDepthTexture()===s&&e.setDepthTexture(null),this.deleteDepthTexture())}this.autoRenderToScreen&&o===t.length&&(e.renderToScreen=!1,t.length>0&&(t[t.length-1].renderToScreen=!0))}}removeAllPasses(){const e=this.passes;this.deleteDepthTexture(),e.length>0&&(this.autoRenderToScreen&&(e[e.length-1].renderToScreen=!1),this.passes=[])}render(e){const t=this.renderer,o=this.copyPass;let a=this.inputBuffer,r=this.outputBuffer,s,n=!1;e===void 0&&(this.timer.update(),e=this.timer.getDelta());for(const i of this.passes)if(i.enabled){if(i.render(t,a,r,e,n),i.needsDepthBlit&&this.depthRenderTarget!==null&&this.blitDepthBuffer(a),i.needsSwap){if(n){o.renderToScreen=i.renderToScreen;const l=t.getContext(),c=t.state.buffers.stencil;c.setFunc(l.NOTEQUAL,1,4294967295),o.render(t,a,r,e,n),c.setFunc(l.EQUAL,1,4294967295)}s=a,a=r,r=s}i instanceof hf?n=!0:i instanceof cf&&(n=!1)}}setSize(e,t,o){const a=this.renderer,r=a.getSize(new X);(e===void 0||t===void 0)&&(e=r.width,t=r.height),(r.width!==e||r.height!==t)&&a.setSize(e,t,o);const s=a.getDrawingBufferSize(new X);this.inputBuffer.setSize(s.width,s.height),this.outputBuffer.setSize(s.width,s.height),this.depthRenderTarget!==null&&this.depthRenderTarget.setSize(s.width,s.height);for(const n of this.passes)n.setSize(s.width,s.height)}reset(){this.dispose(),this.autoRenderToScreen=!0}dispose(){for(const e of this.passes)e.dispose();this.deleteDepthTexture(),this.inputBuffer.dispose(),this.outputBuffer.dispose(),this.copyPass.dispose(),this.timer.dispose(),this.passes=[],Nt.fullscreenGeometry.dispose()}},Mo={NONE:0,DEPTH:1,CONVOLUTION:2},fe={FRAGMENT_HEAD:"FRAGMENT_HEAD",FRAGMENT_MAIN_UV:"FRAGMENT_MAIN_UV",FRAGMENT_MAIN_IMAGE:"FRAGMENT_MAIN_IMAGE",VERTEX_HEAD:"VERTEX_HEAD",VERTEX_MAIN_SUPPORT:"VERTEX_MAIN_SUPPORT"},mf=class{constructor(){this.shaderParts=new Map([[fe.FRAGMENT_HEAD,null],[fe.FRAGMENT_MAIN_UV,null],[fe.FRAGMENT_MAIN_IMAGE,null],[fe.VERTEX_HEAD,null],[fe.VERTEX_MAIN_SUPPORT,null]]),this.defines=new Map,this.uniforms=new Map,this.blendModes=new Map,this.extensions=new Set,this.attributes=Mo.NONE,this.varyings=new Set,this.uvTransformation=!1,this.readDepth=!1,this.colorSpace=Gn}},Ks=!1,Li=class{constructor(e=null){this.originalMaterials=new Map,this.material=null,this.materials=null,this.materialsBackSide=null,this.materialsDoubleSide=null,this.materialsFlatShaded=null,this.materialsFlatShadedBackSide=null,this.materialsFlatShadedDoubleSide=null,this.setMaterial(e),this.meshCount=0,this.replaceMaterial=t=>{if(t.isMesh){let o;if(t.material.flatShading)switch(t.material.side){case Ce:o=this.materialsFlatShadedDoubleSide;break;case sa:o=this.materialsFlatShadedBackSide;break;default:o=this.materialsFlatShaded;break}else switch(t.material.side){case Ce:o=this.materialsDoubleSide;break;case sa:o=this.materialsBackSide;break;default:o=this.materials;break}this.originalMaterials.set(t,t.material),t.isSkinnedMesh?t.material=o[2]:t.isInstancedMesh?t.material=o[1]:t.material=o[0],++this.meshCount}}}cloneMaterial(e){if(!(e instanceof He))return e.clone();const t=e.uniforms,o=new Map;for(const r in t){const s=t[r].value;s.isRenderTargetTexture&&(t[r].value=null,o.set(r,s))}const a=e.clone();for(const r of o)t[r[0]].value=r[1],a.uniforms[r[0]].value=r[1];return a}setMaterial(e){if(this.disposeMaterials(),this.material=e,e!==null){const t=this.materials=[this.cloneMaterial(e),this.cloneMaterial(e),this.cloneMaterial(e)];for(const o of t)o.uniforms=Object.assign({},e.uniforms),o.side=Tr;t[2].skinning=!0,this.materialsBackSide=t.map(o=>{const a=this.cloneMaterial(o);return a.uniforms=Object.assign({},e.uniforms),a.side=sa,a}),this.materialsDoubleSide=t.map(o=>{const a=this.cloneMaterial(o);return a.uniforms=Object.assign({},e.uniforms),a.side=Ce,a}),this.materialsFlatShaded=t.map(o=>{const a=this.cloneMaterial(o);return a.uniforms=Object.assign({},e.uniforms),a.flatShading=!0,a}),this.materialsFlatShadedBackSide=t.map(o=>{const a=this.cloneMaterial(o);return a.uniforms=Object.assign({},e.uniforms),a.flatShading=!0,a.side=sa,a}),this.materialsFlatShadedDoubleSide=t.map(o=>{const a=this.cloneMaterial(o);return a.uniforms=Object.assign({},e.uniforms),a.flatShading=!0,a.side=Ce,a})}}render(e,t,o){const a=e.shadowMap.enabled;if(e.shadowMap.enabled=!1,Ks){const r=this.originalMaterials;this.meshCount=0,t.traverse(this.replaceMaterial),e.render(t,o);for(const s of r)s[0].material=s[1];this.meshCount!==r.size&&r.clear()}else{const r=t.overrideMaterial;t.overrideMaterial=this.material,e.render(t,o),t.overrideMaterial=r}e.shadowMap.enabled=a}disposeMaterials(){if(this.material!==null){const e=this.materials.concat(this.materialsBackSide).concat(this.materialsDoubleSide).concat(this.materialsFlatShaded).concat(this.materialsFlatShadedBackSide).concat(this.materialsFlatShadedDoubleSide);for(const t of e)t.dispose()}}dispose(){this.originalMaterials.clear(),this.disposeMaterials()}static get workaroundEnabled(){return Ks}static set workaroundEnabled(e){Ks=e}},To=-1,Xs=class extends Yn{constructor(e=null,t=To,o=To,a=1){super(),e!==null&&this.addEventListener("change",()=>e.setSize(this.baseSize.width,this.baseSize.height)),this.baseSize=new X(1,1),this.preferredSize=new X(t,o),this.target=this.preferredSize,this.s=a,this.effectiveSize=new X,this.addEventListener("change",()=>this.updateEffectiveSize()),this.updateEffectiveSize()}updateEffectiveSize(){const e=this.baseSize,t=this.preferredSize,o=this.effectiveSize,a=this.scale;t.width!==To?o.width=t.width:t.height!==To?o.width=Math.round(t.height*(e.width/Math.max(e.height,1))):o.width=Math.round(e.width*a),t.height!==To?o.height=t.height:t.width!==To?o.height=Math.round(t.width/Math.max(e.width/Math.max(e.height,1),1)):o.height=Math.round(e.height*a)}get width(){return this.effectiveSize.width}set width(e){this.preferredWidth=e}get height(){return this.effectiveSize.height}set height(e){this.preferredHeight=e}getWidth(){return this.width}getHeight(){return this.height}get scale(){return this.s}set scale(e){this.s!==e&&(this.s=e,this.preferredSize.setScalar(To),this.dispatchEvent({type:"change"}))}getScale(){return this.scale}setScale(e){this.scale=e}get baseWidth(){return this.baseSize.width}set baseWidth(e){this.baseSize.width!==e&&(this.baseSize.width=e,this.dispatchEvent({type:"change"}))}getBaseWidth(){return this.baseWidth}setBaseWidth(e){this.baseWidth=e}get baseHeight(){return this.baseSize.height}set baseHeight(e){this.baseSize.height!==e&&(this.baseSize.height=e,this.dispatchEvent({type:"change"}))}getBaseHeight(){return this.baseHeight}setBaseHeight(e){this.baseHeight=e}setBaseSize(e,t){(this.baseSize.width!==e||this.baseSize.height!==t)&&(this.baseSize.set(e,t),this.dispatchEvent({type:"change"}))}get preferredWidth(){return this.preferredSize.width}set preferredWidth(e){this.preferredSize.width!==e&&(this.preferredSize.width=e,this.dispatchEvent({type:"change"}))}getPreferredWidth(){return this.preferredWidth}setPreferredWidth(e){this.preferredWidth=e}get preferredHeight(){return this.preferredSize.height}set preferredHeight(e){this.preferredSize.height!==e&&(this.preferredSize.height=e,this.dispatchEvent({type:"change"}))}getPreferredHeight(){return this.preferredHeight}setPreferredHeight(e){this.preferredHeight=e}setPreferredSize(e,t){(this.preferredSize.width!==e||this.preferredSize.height!==t)&&(this.preferredSize.set(e,t),this.dispatchEvent({type:"change"}))}copy(e){this.s=e.scale,this.baseSize.set(e.baseWidth,e.baseHeight),this.preferredSize.set(e.preferredWidth,e.preferredHeight),this.dispatchEvent({type:"change"})}static get AUTO_SIZE(){return To}},ie={ADD:0,ALPHA:1,AVERAGE:2,COLOR:3,COLOR_BURN:4,COLOR_DODGE:5,DARKEN:6,DIFFERENCE:7,DIVIDE:8,DST:9,EXCLUSION:10,HARD_LIGHT:11,HARD_MIX:12,HUE:13,INVERT:14,INVERT_RGB:15,LIGHTEN:16,LINEAR_BURN:17,LINEAR_DODGE:18,LINEAR_LIGHT:19,LUMINOSITY:20,MULTIPLY:21,NEGATION:22,NORMAL:23,OVERLAY:24,PIN_LIGHT:25,REFLECT:26,SATURATION:27,SCREEN:28,SOFT_LIGHT:29,SRC:30,SUBTRACT:31,VIVID_LIGHT:32},xf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",bf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return mix(dst,src,src.a*opacity);}",wf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=(dst.rgb+src.rgb)*0.5;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",yf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(b.xy,a.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Af="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=dst.rgb,b=src.rgb;vec3 c=mix(step(0.0,b)*(1.0-min(vec3(1.0),(1.0-a)/max(b,1e-9))),vec3(1.0),step(1.0,a));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Mf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=dst.rgb,b=src.rgb;vec3 c=step(0.0,a)*mix(min(vec3(1.0),a/max(1.0-b,1e-9)),vec3(1.0),step(1.0,b));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Sf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=min(dst.rgb,src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Df="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=abs(dst.rgb-src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Cf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb/max(src.rgb,1e-9);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Tf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb-2.0*dst.rgb*src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Ef="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=min(dst.rgb,1.0);vec3 b=min(src.rgb,1.0);vec3 c=mix(2.0*a*b,1.0-2.0*(1.0-a)*(1.0-b),step(0.5,b));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Bf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=step(1.0,dst.rgb+src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Rf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(b.x,a.yz));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",If="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(1.0-src.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Pf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=src.rgb*max(1.0-dst.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",kf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(dst.rgb,src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Ff="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=clamp(src.rgb+dst.rgb-1.0,0.0,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Lf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=min(dst.rgb+src.rgb,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",zf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=clamp(2.0*src.rgb+dst.rgb-1.0,0.0,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Nf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(a.xy,b.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Of="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb*src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Hf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(1.0-abs(1.0-dst.rgb-src.rgb),0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Uf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return mix(dst,src,opacity);}",Gf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=2.0*src.rgb*dst.rgb;vec3 b=1.0-2.0*(1.0-src.rgb)*(1.0-dst.rgb);vec3 c=mix(a,b,step(0.5,dst.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Wf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 src2=2.0*src.rgb;vec3 c=mix(mix(src2,dst.rgb,step(0.5*dst.rgb,src.rgb)),max(src2-1.0,vec3(0.0)),step(dst.rgb,src2-1.0));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Qf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=min(dst.rgb*dst.rgb/max(1.0-src.rgb,1e-9),1.0);vec3 c=mix(a,src.rgb,step(1.0,src.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Vf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(a.x,b.y,a.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",jf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb-min(dst.rgb*src.rgb,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",qf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 src2=2.0*src.rgb;vec3 d=dst.rgb+(src2-1.0);vec3 w=step(0.5,src.rgb);vec3 a=dst.rgb-(1.0-src2)*dst.rgb*(1.0-dst.rgb);vec3 b=mix(d*(sqrt(dst.rgb)-dst.rgb),d*dst.rgb*((16.0*dst.rgb-12.0)*dst.rgb+3.0),w*(1.0-step(0.25,dst.rgb)));vec3 c=mix(a,b,w);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Yf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return src;}",Kf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(dst.rgb-src.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Xf="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=mix(max(1.0-min((1.0-dst.rgb)/(2.0*src.rgb),1.0),0.0),min(dst.rgb/(2.0*(1.0-src.rgb)),1.0),step(0.5,src.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Zf=new Map([[ie.ADD,xf],[ie.ALPHA,bf],[ie.AVERAGE,wf],[ie.COLOR,yf],[ie.COLOR_BURN,Af],[ie.COLOR_DODGE,Mf],[ie.DARKEN,Sf],[ie.DIFFERENCE,Df],[ie.DIVIDE,Cf],[ie.DST,null],[ie.EXCLUSION,Tf],[ie.HARD_LIGHT,Ef],[ie.HARD_MIX,Bf],[ie.HUE,Rf],[ie.INVERT,If],[ie.INVERT_RGB,Pf],[ie.LIGHTEN,kf],[ie.LINEAR_BURN,Ff],[ie.LINEAR_DODGE,Lf],[ie.LINEAR_LIGHT,zf],[ie.LUMINOSITY,Nf],[ie.MULTIPLY,Of],[ie.NEGATION,Hf],[ie.NORMAL,Uf],[ie.OVERLAY,Gf],[ie.PIN_LIGHT,Wf],[ie.REFLECT,Qf],[ie.SATURATION,Vf],[ie.SCREEN,jf],[ie.SOFT_LIGHT,qf],[ie.SRC,Yf],[ie.SUBTRACT,Kf],[ie.VIVID_LIGHT,Xf]]),Jf=class extends Yn{constructor(e,t=1){super(),this._blendFunction=e,this.opacity=new le(t)}getOpacity(){return this.opacity.value}setOpacity(e){this.opacity.value=e}get blendFunction(){return this._blendFunction}set blendFunction(e){this._blendFunction=e,this.dispatchEvent({type:"change"})}getBlendFunction(){return this.blendFunction}setBlendFunction(e){this.blendFunction=e}getShaderCode(){return Zf.get(this.blendFunction)}},p1=class extends Yn{constructor(e,t,{attributes:o=Mo.NONE,blendFunction:a=ie.NORMAL,defines:r=new Map,uniforms:s=new Map,extensions:n=null,vertexShader:i=null}={}){super(),this.name=e,this.renderer=null,this.attributes=o,this.fragmentShader=t,this.vertexShader=i,this.defines=r,this.uniforms=s,this.extensions=n,this.blendMode=new Jf(a),this.blendMode.addEventListener("change",l=>this.setChanged()),this._inputColorSpace=Gn,this._outputColorSpace=Ur}get inputColorSpace(){return this._inputColorSpace}set inputColorSpace(e){this._inputColorSpace=e,this.setChanged()}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e,this.setChanged()}set mainScene(e){}set mainCamera(e){}getName(){return this.name}setRenderer(e){this.renderer=e}getDefines(){return this.defines}getUniforms(){return this.uniforms}getExtensions(){return this.extensions}getBlendMode(){return this.blendMode}getAttributes(){return this.attributes}setAttributes(e){this.attributes=e,this.setChanged()}getFragmentShader(){return this.fragmentShader}setFragmentShader(e){this.fragmentShader=e,this.setChanged()}getVertexShader(){return this.vertexShader}setVertexShader(e){this.vertexShader=e,this.setChanged()}setChanged(){this.dispatchEvent({type:"change"})}setDepthTexture(e,t=rr){}update(e,t,o){}setSize(e,t){}initialize(e,t,o){}dispose(){for(const e of Object.keys(this)){const t=this[e];(t instanceof Le||t instanceof t1||t instanceof As||t instanceof Nt)&&this[e].dispose()}}},_f=`#include <common>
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
}`,$f=class extends He{constructor(e=!1,t=null){super({name:"LuminanceMaterial",defines:{THREE_REVISION:Hr.replace(/\D+/g,"")},uniforms:{inputBuffer:new le(null),threshold:new le(0),smoothing:new le(1),range:new le(null)},blending:sr,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:_f,vertexShader:oi}),this.colorOutput=e,this.luminanceRange=t}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get threshold(){return this.uniforms.threshold.value}set threshold(e){this.smoothing>0||e>0?this.defines.THRESHOLD="1":delete this.defines.THRESHOLD,this.uniforms.threshold.value=e}getThreshold(){return this.threshold}setThreshold(e){this.threshold=e}get smoothing(){return this.uniforms.smoothing.value}set smoothing(e){this.threshold>0||e>0?this.defines.THRESHOLD="1":delete this.defines.THRESHOLD,this.uniforms.smoothing.value=e}getSmoothingFactor(){return this.smoothing}setSmoothingFactor(e){this.smoothing=e}get useThreshold(){return this.threshold>0||this.smoothing>0}set useThreshold(e){}get colorOutput(){return this.defines.COLOR!==void 0}set colorOutput(e){e?this.defines.COLOR="1":delete this.defines.COLOR,this.needsUpdate=!0}isColorOutputEnabled(e){return this.colorOutput}setColorOutputEnabled(e){this.colorOutput=e}get useRange(){return this.luminanceRange!==null}set useRange(e){this.luminanceRange=null}get luminanceRange(){return this.uniforms.range.value}set luminanceRange(e){e!==null?this.defines.RANGE="1":delete this.defines.RANGE,this.uniforms.range.value=e,this.needsUpdate=!0}getLuminanceRange(){return this.luminanceRange}setLuminanceRange(e){this.luminanceRange=e}},e5=class extends Nt{constructor({renderTarget:e,luminanceRange:t,colorOutput:o,resolutionScale:a=1,width:r=Xs.AUTO_SIZE,height:s=Xs.AUTO_SIZE,resolutionX:n=r,resolutionY:i=s}={}){super("LuminancePass"),this.fullscreenMaterial=new $f(o,t),this.needsSwap=!1,this.renderTarget=e,this.renderTarget===void 0&&(this.renderTarget=new Le(1,1,{depthBuffer:!1}),this.renderTarget.texture.name="LuminancePass.Target");const l=this.resolution=new Xs(this,n,i,a);l.addEventListener("change",c=>this.setSize(l.baseWidth,l.baseHeight))}get texture(){return this.renderTarget.texture}getTexture(){return this.renderTarget.texture}getResolution(){return this.resolution}render(e,t,o,a,r){const s=this.fullscreenMaterial;s.inputBuffer=t.texture,e.setRenderTarget(this.renderToScreen?null:this.renderTarget),e.render(this.scene,this.camera)}setSize(e,t){const o=this.resolution;o.setBaseSize(e,t),this.renderTarget.setSize(o.width,o.height)}initialize(e,t,o){o!==void 0&&o!==yo&&(this.renderTarget.texture.type=o,this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}},zi=class extends Nt{constructor(e,t="inputBuffer"){super("ShaderPass"),this.fullscreenMaterial=e,this.input=t}setInput(e){this.input=e}render(e,t,o,a,r){const s=this.fullscreenMaterial.uniforms;t!==null&&s!==void 0&&s[this.input]!==void 0&&(s[this.input].value=t.texture),e.setRenderTarget(this.renderToScreen?null:o),e.render(this.scene,this.camera)}initialize(e,t,o){o!==void 0&&o!==yo&&(this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}},t5=class extends Nt{constructor(e,t,o=null){super("RenderPass",e,t),this.needsSwap=!1,this.needsDepthBlit=!0,this.clearPass=new ai,this.overrideMaterialManager=o===null?null:new Li(o),this.ignoreBackground=!1,this.skipShadowMapUpdate=!1,this.selection=null}set mainScene(e){this.scene=e}set mainCamera(e){this.camera=e}get renderToScreen(){return super.renderToScreen}set renderToScreen(e){super.renderToScreen=e,this.clearPass.renderToScreen=e}get overrideMaterial(){const e=this.overrideMaterialManager;return e!==null?e.material:null}set overrideMaterial(e){const t=this.overrideMaterialManager;e!==null?t!==null?t.setMaterial(e):this.overrideMaterialManager=new Li(e):t!==null&&(t.dispose(),this.overrideMaterialManager=null)}getOverrideMaterial(){return this.overrideMaterial}setOverrideMaterial(e){this.overrideMaterial=e}get clear(){return this.clearPass.enabled}set clear(e){this.clearPass.enabled=e}getSelection(){return this.selection}setSelection(e){this.selection=e}isBackgroundDisabled(){return this.ignoreBackground}setBackgroundDisabled(e){this.ignoreBackground=e}isShadowMapDisabled(){return this.skipShadowMapUpdate}setShadowMapDisabled(e){this.skipShadowMapUpdate=e}getClearPass(){return this.clearPass}render(e,t,o,a,r){const s=this.scene,n=this.camera,i=this.selection,l=n.layers.mask,c=s.background,f=e.shadowMap.autoUpdate,d=this.renderToScreen?null:t;i!==null&&n.layers.set(i.getLayer()),this.skipShadowMapUpdate&&(e.shadowMap.autoUpdate=!1),(this.ignoreBackground||this.clearPass.overrideClearColor!==null)&&(s.background=null),this.clearPass.enabled&&this.clearPass.render(e,t),e.setRenderTarget(d),this.overrideMaterialManager!==null?this.overrideMaterialManager.render(e,s,n):e.render(s,n),n.layers.mask=l,s.background=c,e.shadowMap.autoUpdate=f}},g1={COLOR:2},o5={DISABLED:0},Ba={LOW:0,MEDIUM:1,HIGH:2,ULTRA:3},ut={LINEAR:0,REINHARD:1,REINHARD2:2,REINHARD2_ADAPTIVE:3,OPTIMIZED_CINEON:5,CINEON:5,ACES_FILMIC:6,AGX:7,NEUTRAL:8},a5=`varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;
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
}`,r5=`uniform vec2 texelSize;varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;
#if EDGE_DETECTION_MODE != 0
varying vec2 vUv2;varying vec2 vUv3;varying vec2 vUv4;varying vec2 vUv5;
#endif
void main(){vUv=position.xy*0.5+0.5;vUv0=vUv+texelSize*vec2(-1.0,0.0);vUv1=vUv+texelSize*vec2(0.0,-1.0);
#if EDGE_DETECTION_MODE != 0
vUv2=vUv+texelSize*vec2(1.0,0.0);vUv3=vUv+texelSize*vec2(0.0,1.0);vUv4=vUv+texelSize*vec2(-2.0,0.0);vUv5=vUv+texelSize*vec2(0.0,-2.0);
#endif
gl_Position=vec4(position.xy,1.0,1.0);}`,s5=class extends He{constructor(e=new X,t=g1.COLOR){super({name:"EdgeDetectionMaterial",defines:{THREE_REVISION:Hr.replace(/\D+/g,""),LOCAL_CONTRAST_ADAPTATION_FACTOR:"2.0",EDGE_THRESHOLD:"0.1",DEPTH_THRESHOLD:"0.01",PREDICATION_MODE:"0",PREDICATION_THRESHOLD:"0.01",PREDICATION_SCALE:"2.0",PREDICATION_STRENGTH:"1.0",DEPTH_PACKING:"0"},uniforms:{inputBuffer:new le(null),depthBuffer:new le(null),predicationBuffer:new le(null),texelSize:new le(e)},blending:sr,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:a5,vertexShader:r5}),this.edgeDetectionMode=t}set depthBuffer(e){this.uniforms.depthBuffer.value=e}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}setDepthBuffer(e,t=rr){this.depthBuffer=e,this.depthPacking=t}get edgeDetectionMode(){return Number(this.defines.EDGE_DETECTION_MODE)}set edgeDetectionMode(e){this.defines.EDGE_DETECTION_MODE=e.toFixed(0),this.needsUpdate=!0}getEdgeDetectionMode(){return this.edgeDetectionMode}setEdgeDetectionMode(e){this.edgeDetectionMode=e}get localContrastAdaptationFactor(){return Number(this.defines.LOCAL_CONTRAST_ADAPTATION_FACTOR)}set localContrastAdaptationFactor(e){this.defines.LOCAL_CONTRAST_ADAPTATION_FACTOR=e.toFixed("6"),this.needsUpdate=!0}getLocalContrastAdaptationFactor(){return this.localContrastAdaptationFactor}setLocalContrastAdaptationFactor(e){this.localContrastAdaptationFactor=e}get edgeDetectionThreshold(){return Number(this.defines.EDGE_THRESHOLD)}set edgeDetectionThreshold(e){this.defines.EDGE_THRESHOLD=e.toFixed("6"),this.defines.DEPTH_THRESHOLD=(e*.1).toFixed("6"),this.needsUpdate=!0}getEdgeDetectionThreshold(){return this.edgeDetectionThreshold}setEdgeDetectionThreshold(e){this.edgeDetectionThreshold=e}get predicationMode(){return Number(this.defines.PREDICATION_MODE)}set predicationMode(e){this.defines.PREDICATION_MODE=e.toFixed(0),this.needsUpdate=!0}getPredicationMode(){return this.predicationMode}setPredicationMode(e){this.predicationMode=e}set predicationBuffer(e){this.uniforms.predicationBuffer.value=e}setPredicationBuffer(e){this.uniforms.predicationBuffer.value=e}get predicationThreshold(){return Number(this.defines.PREDICATION_THRESHOLD)}set predicationThreshold(e){this.defines.PREDICATION_THRESHOLD=e.toFixed("6"),this.needsUpdate=!0}getPredicationThreshold(){return this.predicationThreshold}setPredicationThreshold(e){this.predicationThreshold=e}get predicationScale(){return Number(this.defines.PREDICATION_SCALE)}set predicationScale(e){this.defines.PREDICATION_SCALE=e.toFixed("6"),this.needsUpdate=!0}getPredicationScale(){return this.predicationScale}setPredicationScale(e){this.predicationScale=e}get predicationStrength(){return Number(this.defines.PREDICATION_STRENGTH)}set predicationStrength(e){this.defines.PREDICATION_STRENGTH=e.toFixed("6"),this.needsUpdate=!0}getPredicationStrength(){return this.predicationStrength}setPredicationStrength(e){this.predicationStrength=e}setSize(e,t){this.uniforms.texelSize.value.set(1/e,1/t)}},n5=`#define sampleLevelZeroOffset(t, coord, offset) texture2D(t, coord + offset * texelSize)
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
}if(e.r>0.0){vec2 d;vec3 coords;coords.y=searchYUp(vOffset[1].xy,vOffset[2].z);coords.x=vOffset[0].x;d.x=coords.y;float e1=texture2D(inputBuffer,coords.xy).g;coords.z=searchYDown(vOffset[1].zw,vOffset[2].w);d.y=coords.z;d=round(resolution.yy*d-vPixCoord.yy);vec2 sqrtD=sqrt(abs(d));float e2=sampleLevelZeroOffset(inputBuffer,coords.xz,vec2(0,1)).g;weights.ba=area(sqrtD,e1,e2,subsampleIndices.x);coords.x=vUv.x;detectVerticalCornerPattern(weights.ba,coords.xyxz,d);}gl_FragColor=weights;}`,i5="uniform vec2 texelSize;uniform vec2 resolution;varying vec2 vUv;varying vec4 vOffset[3];varying vec2 vPixCoord;void main(){vUv=position.xy*0.5+0.5;vPixCoord=vUv*resolution;vOffset[0]=vUv.xyxy+texelSize.xyxy*vec4(-0.25,-0.125,1.25,-0.125);vOffset[1]=vUv.xyxy+texelSize.xyxy*vec4(-0.125,-0.25,-0.125,1.25);vOffset[2]=vec4(vOffset[0].xz,vOffset[1].yw)+vec4(-2.0,2.0,-2.0,2.0)*texelSize.xxyy*MAX_SEARCH_STEPS_FLOAT;gl_Position=vec4(position.xy,1.0,1.0);}",l5=class extends He{constructor(e=new X,t=new X){super({name:"SMAAWeightsMaterial",defines:{MAX_SEARCH_STEPS_INT:"16",MAX_SEARCH_STEPS_FLOAT:"16.0",MAX_SEARCH_STEPS_DIAG_INT:"8",MAX_SEARCH_STEPS_DIAG_FLOAT:"8.0",CORNER_ROUNDING:"25",CORNER_ROUNDING_NORM:"0.25",AREATEX_MAX_DISTANCE:"16.0",AREATEX_MAX_DISTANCE_DIAG:"20.0",AREATEX_PIXEL_SIZE:"(1.0 / vec2(160.0, 560.0))",AREATEX_SUBTEX_SIZE:"(1.0 / 7.0)",SEARCHTEX_SIZE:"vec2(66.0, 33.0)",SEARCHTEX_PACKED_SIZE:"vec2(64.0, 16.0)"},uniforms:{inputBuffer:new le(null),searchTexture:new le(null),areaTexture:new le(null),resolution:new le(t),texelSize:new le(e)},blending:sr,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:n5,vertexShader:i5})}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get searchTexture(){return this.uniforms.searchTexture.value}set searchTexture(e){this.uniforms.searchTexture.value=e}get areaTexture(){return this.uniforms.areaTexture.value}set areaTexture(e){this.uniforms.areaTexture.value=e}setLookupTextures(e,t){this.searchTexture=e,this.areaTexture=t}get orthogonalSearchSteps(){return Number(this.defines.MAX_SEARCH_STEPS_INT)}set orthogonalSearchSteps(e){const t=Math.min(Math.max(e,0),112);this.defines.MAX_SEARCH_STEPS_INT=t.toFixed("0"),this.defines.MAX_SEARCH_STEPS_FLOAT=t.toFixed("1"),this.needsUpdate=!0}setOrthogonalSearchSteps(e){this.orthogonalSearchSteps=e}get diagonalSearchSteps(){return Number(this.defines.MAX_SEARCH_STEPS_DIAG_INT)}set diagonalSearchSteps(e){const t=Math.min(Math.max(e,0),20);this.defines.MAX_SEARCH_STEPS_DIAG_INT=t.toFixed("0"),this.defines.MAX_SEARCH_STEPS_DIAG_FLOAT=t.toFixed("1"),this.needsUpdate=!0}setDiagonalSearchSteps(e){this.diagonalSearchSteps=e}get diagonalDetection(){return this.defines.DISABLE_DIAG_DETECTION===void 0}set diagonalDetection(e){e?delete this.defines.DISABLE_DIAG_DETECTION:this.defines.DISABLE_DIAG_DETECTION="1",this.needsUpdate=!0}isDiagonalDetectionEnabled(){return this.diagonalDetection}setDiagonalDetectionEnabled(e){this.diagonalDetection=e}get cornerRounding(){return Number(this.defines.CORNER_ROUNDING)}set cornerRounding(e){const t=Math.min(Math.max(e,0),100);this.defines.CORNER_ROUNDING=t.toFixed("4"),this.defines.CORNER_ROUNDING_NORM=(t/100).toFixed("4"),this.needsUpdate=!0}setCornerRounding(e){this.cornerRounding=e}get cornerDetection(){return this.defines.DISABLE_CORNER_DETECTION===void 0}set cornerDetection(e){e?delete this.defines.DISABLE_CORNER_DETECTION:this.defines.DISABLE_CORNER_DETECTION="1",this.needsUpdate=!0}isCornerRoundingEnabled(){return this.cornerDetection}setCornerRoundingEnabled(e){this.cornerDetection=e}setSize(e,t){const o=this.uniforms;o.texelSize.value.set(1/e,1/t),o.resolution.value.set(e,t)}},Ni="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQCAYAAACm53kpAAAAeElEQVRYR+2XSwqAMAxEJ168ePEqwRSKhIIiuHjJqiU0gWE+1CQdApcVAMUAuARaMGCX1MIL/Ow13++9lW2s3mW9MWvsnWc/2fvGygwPAN4E8QzAA4CXAB6AHjG4JTHYI1ey3pcx6FHnEfhLDOIBKAmUBK6/ANUDTlROXAHd9EC1AAAAAElFTkSuQmCC",Oi="data:image/png;base64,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",c5="uniform sampler2D weightMap;varying vec2 vOffset0;varying vec2 vOffset1;void movec(const in bvec2 c,inout vec2 variable,const in vec2 value){if(c.x){variable.x=value.x;}if(c.y){variable.y=value.y;}}void movec(const in bvec4 c,inout vec4 variable,const in vec4 value){movec(c.xy,variable.xy,value.xy);movec(c.zw,variable.zw,value.zw);}void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){vec4 a;a.x=texture2D(weightMap,vOffset0).a;a.y=texture2D(weightMap,vOffset1).g;a.wz=texture2D(weightMap,uv).rb;vec4 color=inputColor;if(dot(a,vec4(1.0))>=1e-5){bool h=max(a.x,a.z)>max(a.y,a.w);vec4 blendingOffset=vec4(0.0,a.y,0.0,a.w);vec2 blendingWeight=a.yw;movec(bvec4(h),blendingOffset,vec4(a.x,0.0,a.z,0.0));movec(bvec2(h),blendingWeight,a.xz);blendingWeight/=dot(blendingWeight,vec2(1.0));vec4 blendingCoord=blendingOffset*vec4(texelSize,-texelSize)+uv.xyxy;color=blendingWeight.x*texture2D(inputBuffer,blendingCoord.xy);color+=blendingWeight.y*texture2D(inputBuffer,blendingCoord.zw);}outputColor=color;}",f5="varying vec2 vOffset0;varying vec2 vOffset1;void mainSupport(const in vec2 uv){vOffset0=uv+texelSize*vec2(1.0,0.0);vOffset1=uv+texelSize*vec2(0.0,1.0);}",d5=class extends p1{constructor({blendFunction:e=ie.SRC,preset:t=Ba.MEDIUM,edgeDetectionMode:o=g1.COLOR,predicationMode:a=o5.DISABLED}={}){super("SMAAEffect",c5,{vertexShader:f5,blendFunction:e,attributes:Mo.CONVOLUTION|Mo.DEPTH,uniforms:new Map([["weightMap",new le(null)]])});let r,s;arguments.length>1&&(r=arguments[0],s=arguments[1],arguments.length>2&&(t=arguments[2]),arguments.length>3&&(o=arguments[3])),this.renderTargetEdges=new Le(1,1,{depthBuffer:!1}),this.renderTargetEdges.texture.name="SMAA.Edges",this.renderTargetWeights=this.renderTargetEdges.clone(),this.renderTargetWeights.texture.name="SMAA.Weights",this.uniforms.get("weightMap").value=this.renderTargetWeights.texture,this.clearPass=new ai(!0,!1,!1),this.clearPass.overrideClearColor=new Ke(0),this.clearPass.overrideClearAlpha=1,this.edgeDetectionPass=new zi(new s5),this.edgeDetectionMaterial.edgeDetectionMode=o,this.edgeDetectionMaterial.predicationMode=a,this.weightsPass=new zi(new l5);const n=new Nl;n.onLoad=()=>{const i=new As(r);i.name="SMAA.Search",i.magFilter=Je,i.minFilter=Je,i.generateMipmaps=!1,i.needsUpdate=!0,i.flipY=!0,this.weightsMaterial.searchTexture=i;const l=new As(s);l.name="SMAA.Area",l.magFilter=ye,l.minFilter=ye,l.generateMipmaps=!1,l.needsUpdate=!0,l.flipY=!1,this.weightsMaterial.areaTexture=l,this.dispatchEvent({type:"load"})},n.itemStart("search"),n.itemStart("area"),r!==void 0&&s!==void 0?(n.itemEnd("search"),n.itemEnd("area")):typeof Image<"u"&&(r=new Image,s=new Image,r.addEventListener("load",()=>n.itemEnd("search")),s.addEventListener("load",()=>n.itemEnd("area")),r.src=Ni,s.src=Oi),this.applyPreset(t)}get edgesTexture(){return this.renderTargetEdges.texture}getEdgesTexture(){return this.edgesTexture}get weightsTexture(){return this.renderTargetWeights.texture}getWeightsTexture(){return this.weightsTexture}get edgeDetectionMaterial(){return this.edgeDetectionPass.fullscreenMaterial}get colorEdgesMaterial(){return this.edgeDetectionMaterial}getEdgeDetectionMaterial(){return this.edgeDetectionMaterial}get weightsMaterial(){return this.weightsPass.fullscreenMaterial}getWeightsMaterial(){return this.weightsMaterial}setEdgeDetectionThreshold(e){this.edgeDetectionMaterial.edgeDetectionThreshold=e}setOrthogonalSearchSteps(e){this.weightsMaterial.orthogonalSearchSteps=e}applyPreset(e){const t=this.edgeDetectionMaterial,o=this.weightsMaterial;switch(e){case Ba.LOW:t.edgeDetectionThreshold=.15,o.orthogonalSearchSteps=4,o.diagonalDetection=!1,o.cornerDetection=!1;break;case Ba.MEDIUM:t.edgeDetectionThreshold=.1,o.orthogonalSearchSteps=8,o.diagonalDetection=!1,o.cornerDetection=!1;break;case Ba.HIGH:t.edgeDetectionThreshold=.1,o.orthogonalSearchSteps=16,o.diagonalSearchSteps=8,o.cornerRounding=25,o.diagonalDetection=!0,o.cornerDetection=!0;break;case Ba.ULTRA:t.edgeDetectionThreshold=.05,o.orthogonalSearchSteps=32,o.diagonalSearchSteps=16,o.cornerRounding=25,o.diagonalDetection=!0,o.cornerDetection=!0;break}}setDepthTexture(e,t=rr){this.edgeDetectionMaterial.depthBuffer=e,this.edgeDetectionMaterial.depthPacking=t}update(e,t,o){this.clearPass.render(e,this.renderTargetEdges),this.edgeDetectionPass.render(e,t,this.renderTargetEdges),this.weightsPass.render(e,this.renderTargetEdges,this.renderTargetWeights)}setSize(e,t){this.edgeDetectionMaterial.setSize(e,t),this.weightsMaterial.setSize(e,t),this.renderTargetEdges.setSize(e,t),this.renderTargetWeights.setSize(e,t)}dispose(){const{searchTexture:e,areaTexture:t}=this.weightsMaterial;e!==null&&t!==null&&(e.dispose(),t.dispose()),super.dispose()}static get searchImageDataURL(){return Ni}static get areaImageDataURL(){return Oi}},h5=`#include <packing>
#define packFloatToRGBA(v) packDepthToRGBA(v)
#define unpackRGBAToFloat(v) unpackRGBAToDepth(v)
uniform lowp sampler2D luminanceBuffer0;uniform lowp sampler2D luminanceBuffer1;uniform float minLuminance;uniform float deltaTime;uniform float tau;varying vec2 vUv;void main(){float l0=unpackRGBAToFloat(texture2D(luminanceBuffer0,vUv));
#if __VERSION__ < 300
float l1=texture2DLodEXT(luminanceBuffer1,vUv,MIP_LEVEL_1X1).r;
#else
float l1=textureLod(luminanceBuffer1,vUv,MIP_LEVEL_1X1).r;
#endif
l0=max(minLuminance,l0);l1=max(minLuminance,l1);float adaptedLum=l0+(l1-l0)*(1.0-exp(-deltaTime*tau));gl_FragColor=(adaptedLum==1.0)?vec4(1.0):packFloatToRGBA(adaptedLum);}`,u5=class extends He{constructor(){super({name:"AdaptiveLuminanceMaterial",defines:{MIP_LEVEL_1X1:"0.0"},uniforms:{luminanceBuffer0:new le(null),luminanceBuffer1:new le(null),minLuminance:new le(.01),deltaTime:new le(0),tau:new le(1)},extensions:{shaderTextureLOD:!0},blending:sr,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:h5,vertexShader:oi})}set luminanceBuffer0(e){this.uniforms.luminanceBuffer0.value=e}setLuminanceBuffer0(e){this.uniforms.luminanceBuffer0.value=e}set luminanceBuffer1(e){this.uniforms.luminanceBuffer1.value=e}setLuminanceBuffer1(e){this.uniforms.luminanceBuffer1.value=e}set mipLevel1x1(e){this.defines.MIP_LEVEL_1X1=e.toFixed(1),this.needsUpdate=!0}setMipLevel1x1(e){this.mipLevel1x1=e}set deltaTime(e){this.uniforms.deltaTime.value=e}setDeltaTime(e){this.uniforms.deltaTime.value=e}get minLuminance(){return this.uniforms.minLuminance.value}set minLuminance(e){this.uniforms.minLuminance.value=e}getMinLuminance(){return this.uniforms.minLuminance.value}setMinLuminance(e){this.uniforms.minLuminance.value=e}get adaptationRate(){return this.uniforms.tau.value}set adaptationRate(e){this.uniforms.tau.value=e}getAdaptationRate(){return this.uniforms.tau.value}setAdaptationRate(e){this.uniforms.tau.value=e}},p5=class extends Nt{constructor(e,{minLuminance:t=.01,adaptationRate:o=1}={}){super("AdaptiveLuminancePass"),this.fullscreenMaterial=new u5,this.needsSwap=!1,this.renderTargetPrevious=new Le(1,1,{minFilter:Je,magFilter:Je,depthBuffer:!1}),this.renderTargetPrevious.texture.name="Luminance.Previous";const a=this.fullscreenMaterial;a.luminanceBuffer0=this.renderTargetPrevious.texture,a.luminanceBuffer1=e,a.minLuminance=t,a.adaptationRate=o,this.renderTargetAdapted=this.renderTargetPrevious.clone(),this.renderTargetAdapted.texture.name="Luminance.Adapted",this.copyPass=new u1(this.renderTargetPrevious,!1)}get texture(){return this.renderTargetAdapted.texture}getTexture(){return this.renderTargetAdapted.texture}set mipLevel1x1(e){this.fullscreenMaterial.mipLevel1x1=e}get adaptationRate(){return this.fullscreenMaterial.adaptationRate}set adaptationRate(e){this.fullscreenMaterial.adaptationRate=e}render(e,t,o,a,r){this.fullscreenMaterial.deltaTime=a,e.setRenderTarget(this.renderToScreen?null:this.renderTargetAdapted),e.render(this.scene,this.camera),this.copyPass.render(e,this.renderTargetAdapted)}},g5=`#include <tonemapping_pars_fragment>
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
}`,v5=class extends p1{constructor({blendFunction:e=ie.SRC,adaptive:t=!1,mode:o=t?ut.REINHARD2_ADAPTIVE:ut.AGX,resolution:a=256,maxLuminance:r=4,whitePoint:s=r,middleGrey:n=.6,minLuminance:i=.01,averageLuminance:l=1,adaptationRate:c=1}={}){super("ToneMappingEffect",g5,{blendFunction:e,uniforms:new Map([["luminanceBuffer",new le(null)],["maxLuminance",new le(r)],["whitePoint",new le(s)],["middleGrey",new le(n)],["averageLuminance",new le(l)]])}),this.renderTargetLuminance=new Le(1,1,{minFilter:ja,depthBuffer:!1}),this.renderTargetLuminance.texture.generateMipmaps=!0,this.renderTargetLuminance.texture.name="Luminance",this.luminancePass=new e5({renderTarget:this.renderTargetLuminance}),this.adaptiveLuminancePass=new p5(this.luminancePass.texture,{minLuminance:i,adaptationRate:c}),this.uniforms.get("luminanceBuffer").value=this.adaptiveLuminancePass.texture,this.resolution=a,this.mode=o}get mode(){return Number(this.defines.get("TONE_MAPPING_MODE"))}set mode(e){if(this.mode===e)return;const o=Hr.replace(/\D+/g,"")>=168?"CineonToneMapping(texel)":"OptimizedCineonToneMapping(texel)";switch(this.defines.clear(),this.defines.set("TONE_MAPPING_MODE",e.toFixed(0)),e){case ut.LINEAR:this.defines.set("toneMapping(texel)","LinearToneMapping(texel)");break;case ut.REINHARD:this.defines.set("toneMapping(texel)","ReinhardToneMapping(texel)");break;case ut.CINEON:case ut.OPTIMIZED_CINEON:this.defines.set("toneMapping(texel)",o);break;case ut.ACES_FILMIC:this.defines.set("toneMapping(texel)","ACESFilmicToneMapping(texel)");break;case ut.AGX:this.defines.set("toneMapping(texel)","AgXToneMapping(texel)");break;case ut.NEUTRAL:this.defines.set("toneMapping(texel)","NeutralToneMapping(texel)");break;default:this.defines.set("toneMapping(texel)","texel");break}this.adaptiveLuminancePass.enabled=e===ut.REINHARD2_ADAPTIVE,this.setChanged()}getMode(){return this.mode}setMode(e){this.mode=e}get whitePoint(){return this.uniforms.get("whitePoint").value}set whitePoint(e){this.uniforms.get("whitePoint").value=e}get middleGrey(){return this.uniforms.get("middleGrey").value}set middleGrey(e){this.uniforms.get("middleGrey").value=e}get averageLuminance(){return this.uniforms.get("averageLuminance").value}set averageLuminance(e){this.uniforms.get("averageLuminance").value=e}get adaptiveLuminanceMaterial(){return this.adaptiveLuminancePass.fullscreenMaterial}getAdaptiveLuminanceMaterial(){return this.adaptiveLuminanceMaterial}get resolution(){return this.luminancePass.resolution.width}set resolution(e){const t=Math.max(0,Math.ceil(Math.log2(e))),o=Math.pow(2,t);this.luminancePass.resolution.setPreferredSize(o,o),this.adaptiveLuminanceMaterial.mipLevel1x1=t}getResolution(){return this.resolution}setResolution(e){this.resolution=e}get adaptive(){return this.mode===ut.REINHARD2_ADAPTIVE}set adaptive(e){this.mode=e?ut.REINHARD2_ADAPTIVE:ut.REINHARD2}get adaptationRate(){return this.adaptiveLuminanceMaterial.adaptationRate}set adaptationRate(e){this.adaptiveLuminanceMaterial.adaptationRate=e}get distinction(){return console.warn(this.name,"distinction was removed."),1}set distinction(e){console.warn(this.name,"distinction was removed.")}update(e,t,o){this.adaptiveLuminancePass.enabled&&(this.luminancePass.render(e,t),this.adaptiveLuminancePass.render(e,null,null,o))}initialize(e,t,o){this.adaptiveLuminancePass.initialize(e,t,o)}},m5=`#include <common>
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
}`,x5="uniform vec2 resolution;uniform vec2 texelSize;uniform float cameraNear;uniform float cameraFar;uniform float aspect;uniform float time;varying vec2 vUv;VERTEX_HEAD void main(){vUv=position.xy*0.5+0.5;VERTEX_MAIN_SUPPORT gl_Position=vec4(position.xy,1.0,1.0);}",b5=class extends He{constructor(e,t,o,a,r=!1){super({name:"EffectMaterial",defines:{THREE_REVISION:Hr.replace(/\D+/g,""),DEPTH_PACKING:"0",ENCODE_OUTPUT:"1"},uniforms:{inputBuffer:new le(null),depthBuffer:new le(null),resolution:new le(new X),texelSize:new le(new X),cameraNear:new le(.3),cameraFar:new le(1e3),aspect:new le(1),time:new le(0)},blending:sr,toneMapped:!1,depthWrite:!1,depthTest:!1,dithering:r}),e&&this.setShaderParts(e),t&&this.setDefines(t),o&&this.setUniforms(o),this.copyCameraSettings(a)}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get depthBuffer(){return this.uniforms.depthBuffer.value}set depthBuffer(e){this.uniforms.depthBuffer.value=e}get depthPacking(){return Number(this.defines.DEPTH_PACKING)}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}setDepthBuffer(e,t=rr){this.depthBuffer=e,this.depthPacking=t}setShaderData(e){this.setShaderParts(e.shaderParts),this.setDefines(e.defines),this.setUniforms(e.uniforms),this.setExtensions(e.extensions)}setShaderParts(e){return this.fragmentShader=m5.replace(fe.FRAGMENT_HEAD,e.get(fe.FRAGMENT_HEAD)||"").replace(fe.FRAGMENT_MAIN_UV,e.get(fe.FRAGMENT_MAIN_UV)||"").replace(fe.FRAGMENT_MAIN_IMAGE,e.get(fe.FRAGMENT_MAIN_IMAGE)||""),this.vertexShader=x5.replace(fe.VERTEX_HEAD,e.get(fe.VERTEX_HEAD)||"").replace(fe.VERTEX_MAIN_SUPPORT,e.get(fe.VERTEX_MAIN_SUPPORT)||""),this.needsUpdate=!0,this}setDefines(e){for(const t of e.entries())this.defines[t[0]]=t[1];return this.needsUpdate=!0,this}setUniforms(e){for(const t of e.entries())this.uniforms[t[0]]=t[1];return this}setExtensions(e){this.extensions={};for(const t of e)this.extensions[t]=!0;return this}get encodeOutput(){return this.defines.ENCODE_OUTPUT!==void 0}set encodeOutput(e){this.encodeOutput!==e&&(e?this.defines.ENCODE_OUTPUT="1":delete this.defines.ENCODE_OUTPUT,this.needsUpdate=!0)}isOutputEncodingEnabled(e){return this.encodeOutput}setOutputEncodingEnabled(e){this.encodeOutput=e}get time(){return this.uniforms.time.value}set time(e){this.uniforms.time.value=e}setDeltaTime(e){this.uniforms.time.value+=e}adoptCameraSettings(e){this.copyCameraSettings(e)}copyCameraSettings(e){e&&(this.uniforms.cameraNear.value=e.near,this.uniforms.cameraFar.value=e.far,e instanceof Qn?this.defines.PERSPECTIVE_CAMERA="1":delete this.defines.PERSPECTIVE_CAMERA,this.needsUpdate=!0)}setSize(e,t){const o=this.uniforms;o.resolution.value.set(e,t),o.texelSize.value.set(1/e,1/t),o.aspect.value=e/t}static get Section(){return fe}};function Hi(e,t,o){for(const a of t){const r="$1"+e+a.charAt(0).toUpperCase()+a.slice(1),s=new RegExp("([^\\.])(\\b"+a+"\\b)","g");for(const n of o.entries())n[1]!==null&&o.set(n[0],n[1].replace(s,r))}}function w5(e,t,o){let a=t.getFragmentShader(),r=t.getVertexShader();const s=a!==void 0&&/mainImage/.test(a),n=a!==void 0&&/mainUv/.test(a);if(o.attributes|=t.getAttributes(),a===void 0)throw new Error(`Missing fragment shader (${t.name})`);if(n&&(o.attributes&Mo.CONVOLUTION)!==0)throw new Error(`Effects that transform UVs are incompatible with convolution effects (${t.name})`);if(!s&&!n)throw new Error(`Could not find mainImage or mainUv function (${t.name})`);{const i=/\w+\s+(\w+)\([\w\s,]*\)\s*{/g,l=o.shaderParts;let c=l.get(fe.FRAGMENT_HEAD)||"",f=l.get(fe.FRAGMENT_MAIN_UV)||"",d=l.get(fe.FRAGMENT_MAIN_IMAGE)||"",h=l.get(fe.VERTEX_HEAD)||"",u=l.get(fe.VERTEX_MAIN_SUPPORT)||"";const p=new Set,g=new Set;if(n&&(f+=`	${e}MainUv(UV);
`,o.uvTransformation=!0),r!==null&&/mainSupport/.test(r)){const x=/mainSupport *\([\w\s]*?uv\s*?\)/.test(r);u+=`	${e}MainSupport(`,u+=x?`vUv);
`:`);
`;for(const b of r.matchAll(/(?:varying\s+\w+\s+([\S\s]*?);)/g))for(const w of b[1].split(/\s*,\s*/))o.varyings.add(w),p.add(w),g.add(w);for(const b of r.matchAll(i))g.add(b[1])}for(const x of a.matchAll(i))g.add(x[1]);for(const x of t.defines.keys())g.add(x.replace(/\([\w\s,]*\)/g,""));for(const x of t.uniforms.keys())g.add(x);g.delete("while"),g.delete("for"),g.delete("if"),t.uniforms.forEach((x,b)=>o.uniforms.set(e+b.charAt(0).toUpperCase()+b.slice(1),x)),t.defines.forEach((x,b)=>o.defines.set(e+b.charAt(0).toUpperCase()+b.slice(1),x));const m=new Map([["fragment",a],["vertex",r]]);Hi(e,g,o.defines),Hi(e,g,m),a=m.get("fragment"),r=m.get("vertex");const v=t.blendMode;if(o.blendModes.set(v.blendFunction,v),s){t.inputColorSpace!==null&&t.inputColorSpace!==o.colorSpace&&(d+=t.inputColorSpace===kt?`color0 = sRGBTransferOETF(color0);
	`:`color0 = sRGBToLinear(color0);
	`),t.outputColorSpace!==Ur?o.colorSpace=t.outputColorSpace:t.inputColorSpace!==null&&(o.colorSpace=t.inputColorSpace);const x=/MainImage *\([\w\s,]*?depth[\w\s,]*?\)/;d+=`${e}MainImage(color0, UV, `,(o.attributes&Mo.DEPTH)!==0&&x.test(a)&&(d+="depth, ",o.readDepth=!0),d+=`color1);
	`;const b=e+"BlendOpacity";o.uniforms.set(b,v.opacity),d+=`color0 = blend${v.blendFunction}(color0, color1, ${b});

	`,c+=`uniform float ${b};

`}if(c+=a+`
`,r!==null&&(h+=r+`
`),l.set(fe.FRAGMENT_HEAD,c),l.set(fe.FRAGMENT_MAIN_UV,f),l.set(fe.FRAGMENT_MAIN_IMAGE,d),l.set(fe.VERTEX_HEAD,h),l.set(fe.VERTEX_MAIN_SUPPORT,u),t.extensions!==null)for(const x of t.extensions)o.extensions.add(x)}}var Ui=class extends Nt{constructor(e,...t){super("EffectPass"),this.fullscreenMaterial=new b5(null,null,null,e),this.listener=o=>this.handleEvent(o),this.effects=[],this.setEffects(t),this.skipRendering=!1,this.minTime=1,this.maxTime=Number.POSITIVE_INFINITY,this.timeScale=1}set mainScene(e){for(const t of this.effects)t.mainScene=e}set mainCamera(e){this.fullscreenMaterial.copyCameraSettings(e);for(const t of this.effects)t.mainCamera=e}get encodeOutput(){return this.fullscreenMaterial.encodeOutput}set encodeOutput(e){this.fullscreenMaterial.encodeOutput=e}get dithering(){return this.fullscreenMaterial.dithering}set dithering(e){const t=this.fullscreenMaterial;t.dithering=e,t.needsUpdate=!0}setEffects(e){for(const t of this.effects)t.removeEventListener("change",this.listener);this.effects=e.sort((t,o)=>o.attributes-t.attributes);for(const t of this.effects)t.addEventListener("change",this.listener)}updateMaterial(){const e=new mf;let t=0;for(const n of this.effects)if(n.blendMode.blendFunction===ie.DST)e.attributes|=n.getAttributes()&Mo.DEPTH;else{if((e.attributes&n.getAttributes()&Mo.CONVOLUTION)!==0)throw new Error(`Convolution effects cannot be merged (${n.name})`);w5("e"+t++,n,e)}let o=e.shaderParts.get(fe.FRAGMENT_HEAD),a=e.shaderParts.get(fe.FRAGMENT_MAIN_IMAGE),r=e.shaderParts.get(fe.FRAGMENT_MAIN_UV);const s=/\bblend\b/g;for(const n of e.blendModes.values())o+=n.getShaderCode().replace(s,`blend${n.blendFunction}`)+`
`;(e.attributes&Mo.DEPTH)!==0?(e.readDepth&&(a=`float depth = readDepth(UV);

	`+a),this.needsDepthTexture=this.getDepthTexture()===null):this.needsDepthTexture=!1,e.colorSpace===kt&&(a+=`color0 = sRGBToLinear(color0);
	`),e.uvTransformation?(r=`vec2 transformedUv = vUv;
`+r,e.defines.set("UV","transformedUv")):e.defines.set("UV","vUv"),e.shaderParts.set(fe.FRAGMENT_HEAD,o),e.shaderParts.set(fe.FRAGMENT_MAIN_IMAGE,a),e.shaderParts.set(fe.FRAGMENT_MAIN_UV,r);for(const[n,i]of e.shaderParts)i!==null&&e.shaderParts.set(n,i.trim().replace(/^#/,`
#`));this.skipRendering=t===0,this.needsSwap=!this.skipRendering,this.fullscreenMaterial.setShaderData(e)}recompile(){this.updateMaterial()}getDepthTexture(){return this.fullscreenMaterial.depthBuffer}setDepthTexture(e,t=rr){this.fullscreenMaterial.depthBuffer=e,this.fullscreenMaterial.depthPacking=t;for(const o of this.effects)o.setDepthTexture(e,t)}render(e,t,o,a,r){for(const s of this.effects)s.update(e,t,a);if(!this.skipRendering||this.renderToScreen){const s=this.fullscreenMaterial;s.inputBuffer=t.texture,s.time+=a*this.timeScale,e.setRenderTarget(this.renderToScreen?null:o),e.render(this.scene,this.camera)}}setSize(e,t){this.fullscreenMaterial.setSize(e,t);for(const o of this.effects)o.setSize(e,t)}initialize(e,t,o){this.renderer=e;for(const a of this.effects)a.initialize(e,t,o);this.updateMaterial(),o!==void 0&&o!==yo&&(this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}dispose(){super.dispose();for(const e of this.effects)e.removeEventListener("change",this.listener),e.dispose()}handleEvent(e){switch(e.type){case"change":this.recompile();break}}};function ze(e){return e&&e.__esModule?e.default:e}class y5 extends Te{boundingSphere=new ca;constructor(){super(),this.setAttribute("position",new de(new Float32Array([-1,-1,3,-1,-1,3]),2)),this.setAttribute("uv",new de(new Float32Array([0,0,2,0,0,2]),2))}computeBoundingSphere(){}}const A5=new y5,M5=new Xa;class Po{constructor(t){this._mesh=new Ve(A5,t),this._mesh.frustumCulled=!1}render(t){t.render(this._mesh,M5)}get material(){return this._mesh.material}set material(t){this._mesh.material=t}dispose(){this._mesh.material.dispose(),this._mesh.geometry.dispose()}}const kr=6,S5=4,D5={uniforms:{sceneDepth:{value:null},levels:{value:[]},baseSize:{value:new X}},depthWrite:!1,depthTest:!1,vertexShader:`
    void main() {
        gl_Position = vec4(position, 1.0);
    }`,fragmentShader:`
    #define DEPTH_MIP_LEVELS ${kr}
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
    }`};class C5{constructor(){this.levels=Array.from({length:kr},()=>new Ie),this.baseSize=new X,this.target=null,this.quad=new Po(new He(D5))}resize(t,o){if(t=Math.max(1,Math.floor(t)),o=Math.max(1,Math.floor(o)),this.target&&this.baseSize.x===t&&this.baseSize.y===o)return;this.baseSize.set(t,o);let a=t,r=o,s=0;for(let l=0;l<kr;l++)a=Math.max(1,a>>1),r=Math.max(1,r>>1),l===0?this.levels[l].set(0,0,a,r):(this.levels[l].set(s,this.levels[0].w,a,r),s+=a);const n=Math.max(this.levels[0].z,s),i=this.levels[0].w+this.levels[1].w;this.target?.dispose(),this.target=new Le(n,i,{type:Ho,format:Za,minFilter:Je,magFilter:Je,depthBuffer:!1,generateMipmaps:!1})}update(t,o,a,r){this.resize(a,r);const s=this.quad.material.uniforms;s.sceneDepth.value=o,s.levels.value=this.levels,s.baseSize.value=this.baseSize,t.setRenderTarget(this.target),this.quad.render(t)}dispose(){this.target?.dispose(),this.target=null,this.quad.dispose()}}const T5={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},sceneNormal:{value:null},projMat:{value:new he},viewMat:{value:new he},projViewMat:{value:new he},projectionMatrixInv:{value:new he},viewMatrixInv:{value:new he},cameraPos:{value:new V},resolution:{value:new X},biasAdjustment:{value:new X},time:{value:0},samples:{value:[]},bluenoise:{value:null},distanceFalloff:{value:1},radius:{value:5},near:{value:.1},far:{value:1e3},ortho:{value:!1},screenSpaceRadius:{value:!1},frame:{value:0},depthMipAtlas:{value:null},depthMipLevels:{value:[]}},depthWrite:!1,depthTest:!1,vertexShader:`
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
uniform vec4 depthMipLevels[${kr}];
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
            floor(0.5 * log2(max(dot(screenDelta, screenDelta), 1.0))) - ${S5}.0,
            0.0,
            ${kr}.0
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
}`},E5={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},tDiffuse:{value:null},transparencyDWFalse:{value:null},transparencyDWTrue:{value:null},transparencyDWTrueDepth:{value:null},transparencyAware:{value:!1},projMat:{value:new he},viewMat:{value:new he},projectionMatrixInv:{value:new he},resolution:{value:new X},color:{value:new V(0,0,0)},blueNoise:{value:null},downsampledDepth:{value:null},time:{value:0},intensity:{value:5},renderMode:{value:0},gammaCorrection:{value:!1},ortho:{value:!1},near:{value:.1},far:{value:1e3},screenSpaceRadius:{value:!1},radius:{value:0},distanceFalloff:{value:1},fog:{value:!1},fogExp:{value:!1},fogDensity:{value:0},fogNear:{value:1/0},fogFar:{value:1/0},colorMultiply:{value:!0},aoTones:{value:0}},depthWrite:!1,depthTest:!1,vertexShader:`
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
    `},B5={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},tDiffuse:{value:null},projMat:{value:new he},viewMat:{value:new he},projectionMatrixInv:{value:new he},viewMatrixInv:{value:new he},cameraPos:{value:new V},resolution:{value:new X},time:{value:0},r:{value:5},blueNoise:{value:null},radius:{value:12},worldRadius:{value:5},index:{value:0},poissonDisk:{value:[]},distanceFalloff:{value:1},near:{value:.1},far:{value:1e3},screenSpaceRadius:{value:!1}},depthWrite:!1,depthTest:!1,vertexShader:`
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
    `};var v1={};v1=JSON.parse('{"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[0.43783164,0.390473098,-0.366750836,0.457545847,1.24783957,0.00699784793],"globalFeatureInverseStandardDeviation":[10.7762499,1.88629949,1.64968634,3.29934478,3.21772695,4.03633451],"globalFeatureMean":[0.919787943,-0.511195958,0.0420053862,-0.00501916651,0.605369925,0.619415224],"globalWeights":[-0.498237908,0.00670673652,0.00152060343,0.00128561188,0.00402788538,0.00678816251,-0.0771772712,-0.0279826578,0.0977897272,0.00205942709,-0.0353725255,-0.182206243,0.190576792,-0.0336237699,-0.00070780341,0.0742666349,0.173491925,0.145801112,-0.329374939,-0.0119222291,-0.0662056282,0.0013825919,0.00677041663,0.0263287611,0.0992663652,0.0201859679,0.0383115783,-0.000026359543,-0.00154593715,-0.0176638458,0.0704428256,0.0043666712,0.0124633005,-0.0001957161,0.0172951035,0.0125593673],"headBias":[-0.18811132,0.0948965773,-0.150786236,-0.428572297,-0.00361282472,-0.0960760415],"headWeights":[-0.349779695,-0.677614272,-3.78093934,1.48417652,1.78316295,0.60994488,-0.288706988,0.444337457,-3.04828668,0.999919236,0.297454536,2.67425728,1.08167505,-0.211544037,1.94777036,-2.04720473,-1.61533034,-1.81531906,-0.268871456,-1.20682883,0.586696744,0.227941558,1.23713028,-0.84190625,0.180674821,0.381884187,0.599859357,0.418890119,-0.745973527,0.140275851,0.912337899,-0.469980091,-1.29117024,-0.33387661,-0.44176051,-0.569980681,-0.0321310423,-0.940412164,1.12141001,0.311931401,-0.0938786566,-0.372619629,-0.846192956,1.06840897,0.411292642,-0.28959462,0.549422562,0.665704966,-1.43473649,-0.926213086,-3.85320234,2.13647246,4.16946936,2.28430319,0.588012576,0.62458235,0.94133085,-0.169601411,0.492336214,-0.474020123,1.69022059,-0.638055801,-1.68348992,-1.15128028,-2.47793055,-1.34734607,0.529119134,-1.73358035,0.523224115,-0.403759301,3.13058639,0.303418279,-0.56067276,-1.78167748,-2.9246037,1.78488731,2.90296459,0.368824869,0.331644475,0.83219707,-0.573884368,-0.00551610626,-0.354529232,1.12002647,0.302889019,0.321854949,-2.37430382,-0.667644799,-1.48869014,-0.385823399,0.0377837978,-1.04985082,1.54539227,0.000523873721,2.00845528,-0.349108458,-0.870733619,-0.272413194,-1.36521316,1.2990303,1.95638001,-0.188038722,2.37597728,-0.85083878,4.10536909,-2.24729896,-2.61444163,-2.2991221,0.985709906,-0.822150469,1.76610732,0.471102774,-0.672168076,2.13004088,-2.19398046,1.77379632,-2.80547023,0.770871639,0.179960966,0.744262457,-0.174077839,-2.23472333,-0.768576086,1.2851423,0.0923231766,3.01212621,-3.76283717,0.036338076,-1.36663747,1.42400813,-0.524636805,1.24904919,3.52172256,0.470047891,4.02753925,-2.8899672,-0.43113178,-1.76285839,1.62054408,0.93694371,-0.310192972,-0.37270534,-0.217828333,-1.79468119],"headWidth":6,"keyProjectionWeights":[-3.33902812,-0.536267698,2.01714158,1.52569818,0.234675318,-0.0199190751,-0.522996366,0.777009666,-2.96427703,-1.68269777,-1.74668443,-1.21742725,-0.149665803,-0.253768742,-0.130375057,-2.44589424,2.78267646,0.564957738,-0.106041111,1.34391129,2.39121079,-1.09815037,-0.0162310768,-0.94102025,0.592346966,-0.877611339,0.822100461,-0.396209598,1.37087905,0.662701786,-0.33238855,1.07927334,1.17617404,2.15566349,0.447210789,-1.01478684],"name":"frame-invariant-w6-10m","outputBias":-0.000645435241,"outputWeights":[-0.372818261,-0.117125496,-0.0229131225,0.205260545,0.0575807579,0.0352538787],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[0.975692391,-0.855476856,-2.6112597,-1.33616245,0.3828471,3.75650811,-3.08311939,-0.183637097,0.799926639,5.05472469,-0.380684286,1.42757761,-0.550761044,-0.420882851,-2.77289224,0.530017316,0.332260936,6.08533239,-0.96134764,-0.0830586925,-3.43319321,1.98897922,0.527699769,10.3556395,3.0345726,-3.55960488,-1.13525546,-3.76720428,1.21770573,12.4426403,-2.60355425,-2.64093018,0.656545401,4.99599934,1.86864853,-6.22469091,-1.83889711,-0.437748134,0.187218606,4.74110746,2.51226878,8.91660213,-3.11046505,-0.588799357,-0.207253695,2.83699632,0.271253496,18.6212864,1.72839391,-1.38337183,1.96843684,-2.33901262,2.90269828,-1.4839524,-1.8591361,2.04251933,1.77161074,5.4193306,-1.36599183,-3.14757466,-0.182765603,1.29674315,-1.05521429,2.25401402,-0.206811205,-0.963144422,5.71507502,-5.14344263,-0.273849398,-4.3076787,6.69000673,3.99203897,0.315123528,-1.32465971,-3.10114861,-0.0378758125,1.19637573,4.44451952,-3.18032098,1.86546385,-2.12358069,4.2800293,-0.502741039,2.31843925,-6.06618166,2.66684651,4.63418913,9.45241642,-1.13186729,-1.45928359,4.54390574,-3.34962153,4.75198603,-6.77375507,2.47302985,12.7788935,3.34261918,-0.862356305,-1.74229538,-4.1722517,1.20036793,11.4210844,-0.552534938,0.389627963,3.99119306,2.24200583,-0.331534415,-5.28202963,0.189935967,0.173227698,2.12633395,0.24529539,-0.0643746853,3.959975,2.03217721,-1.84745824,0.705346525,-1.83792317,0.959801376,-2.78693771,1.99272621,-1.12983501,1.57759488,-5.68606377,0.390426129,1.56775129,-4.77044725,1.86877048,-1.27339029,8.22656536,-2.00721741,4.65022182,-0.240057006,-1.57647789,0.402640164,1.49630237,1.89653265,-2.45852304,1.37989998,-3.74320769,2.44625449,-2.83335567,6.08127356,-1.23896909],"summaryQueries":[0.105387516,0.454028875,-0.430081159,-0.00702179037,0.264354616,-0.228132203,-0.205108106,-0.776229739,-0.466881812,-0.23857826,0.0964843929,-0.13933751,-0.360518366,-0.146551028,0.245282218,0.021966394,0.156582892,-0.213874325,-0.596480668,-0.122390099,0.559692681,-0.455402851,-0.391503394,0.411942124],"supportedAOSamples":[4,64],"supportedDenoiseSamples":[2,16],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[0.804488063,0.790003598,2.48642254,10.2363062,0.122284018],"tapFeatureMean":[0.467297286,0.156966567,0.804100096,0.919606507,1.74726188],"tapFeatureVersion":5,"tapInputBias":[0.0971546993,-0.196101248,-0.284570098,-0.523338139,0.00586045114,0.0224223025],"tapInputWeights":[0.00661610765,-0.472614795,-0.0546437837,-0.533988655,-1.52223134,-3.41688681,10.5672903,-0.0541227944,0.0142248608,-3.16285706,-0.262887836,-0.757909834,0.036780443,-0.0345010608,-2.91157413,-0.578761101,0.264023542,0.585413754,-0.157820433,-1.02857625,0.0244998131,0.0972569212,0.384179115,0.0317516029,-1.87528634,-2.34754252,11.6873474,-0.0754929557,-0.0365382731,-3.03491616],"tokenWidth":6,"valueProjectionWeights":[1.72991586,0.549711049,-3.3594563,-2.85523748,0.253419191,-1.82095242,1.27579415,0.107942834,-2.52012038,-1.24624097,-0.0739918947,1.59550142,0.0109700505,-0.268934995,0.866448998,0.158989862,0.0336840302,1.64906037,0.925075948,0.61349386,-3.0673039,-2.29413342,0.776243091,-0.186843738,0.648555934,-0.561347127,0.0298922714,-0.641319573,0.356067508,1.07836664,-0.447507739,-0.293157369,0.91070205,0.472602487,-1.01833785,0.504232585],"viewFeatures":true}');var m1={};m1=JSON.parse('{"aoCountFeature":true,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[-0.23487520217895508,0.48950883746147156,-0.30546849966049194,0.3173615634441376,0.40140286087989807,0.13670527935028076],"globalFeatureInverseStandardDeviation":[10.773446083068848,1.9641679525375366,1.6521402597427368,3.2980902194976807,3.2336764335632324,4.083446502685547,2.738823413848877],"globalFeatureMean":[0.9217362403869629,-0.4923144578933716,0.025043003261089325,-0.005237828008830547,0.6033159494400024,0.6232529282569885,2.4497241973876953],"globalWeights":[0.0254850871860981,-0.005317260976880789,-0.007180850952863693,-0.011134599335491657,0.16255147755146027,0.09508438408374786,-0.03838718682527542,-0.3525480031967163,-0.0013057778123766184,-0.16403229534626007,-0.0007288795313797891,0.037009816616773605,-0.009373570792376995,-0.01332339271903038,0.014168626628816128,-0.017612656578421593,-0.03153218328952789,-0.06766011565923691,0.0719003677368164,0.15814851224422455,0.0037323313299566507,-0.07866669446229935,0.06905446946620941,0.19048629701137543,0.02467098832130432,0.16497652232646942,-0.14165738224983215,0.09195740520954132,-0.35943859815597534,0.008146993815898895,0.0015961445169523358,0.0015487642958760262,0.01159310806542635,0.06655143946409225,0.005057391710579395,0.018260549753904343,0.033460550010204315,0.02979891747236252,0.0037130878772586584,0.04297925531864166,0.17526447772979736,0.009302761405706406],"headBias":[-0.49185827374458313,0.01934732310473919,0.0871024876832962,-0.21218806505203247,-0.602699875831604,-0.12136935442686081],"headWeights":[1.1111266613006592,-0.22586572170257568,0.7198730707168579,-1.0440499782562256,0.6581113338470459,-0.5818682909011841,-0.6787620186805725,-0.23400487005710602,1.6469072103500366,0.49851536750793457,-0.30568569898605347,-0.9663941264152527,0.5640100836753845,0.6568309664726257,-1.4944493770599365,-0.6121277809143066,0.026223815977573395,1.0962004661560059,-0.2954123020172119,-0.7416629195213318,-1.0015654563903809,0.1011672243475914,-0.2750880718231201,0.18900208175182343,1.8824331760406494,-0.26637592911720276,1.5055253505706787,-1.4948325157165527,0.7318506240844727,0.6958283185958862,-2.680665969848633,0.649141788482666,-0.4300307631492615,2.736664295196533,-2.1459434032440186,-0.18622294068336487,-0.15705765783786774,0.1756553202867508,-0.8836584687232971,-1.3167157173156738,0.48064854741096497,0.24636563658714294,0.8171942830085754,-0.96866375207901,-0.12311527878046036,0.08907859772443771,1.195731520652771,-0.6010469794273376,-0.31442177295684814,0.06256319582462311,-1.1403552293777466,1.0083950757980347,-0.576816201210022,-0.25378674268722534,0.6654301285743713,0.16491831839084625,-0.6477665305137634,-0.08394690603017807,-1.187951922416687,2.8633618354797363,-1.0537290573120117,-0.6821820735931396,-0.27677592635154724,-0.4933861494064331,0.21415925025939941,-0.6251292824745178,1.0035784244537354,0.8126304745674133,1.3597149848937988,-0.7649092674255371,1.516508936882019,-1.4109125137329102,-0.7758139967918396,-0.0921848714351654,-0.44705119729042053,0.5487695932388306,-0.3681693375110626,-0.3481566309928894,-3.7185323238372803,1.2142832279205322,-0.9279266595840454,2.0219886302948,0.7140060663223267,2.4866034984588623,2.372790575027466,-0.6958968639373779,0.3724961578845978,-0.9226368069648743,-1.1621181964874268,-1.0456132888793945,-0.3726767897605896,-0.6010353565216064,-0.5882084369659424,0.04617524892091751,-1.1128591299057007,-0.7252252697944641,0.13949793577194214,0.21132798492908478,-0.0711992084980011,-0.9696488380432129,0.810234785079956,-0.2613503932952881,-1.744551420211792,-1.3586777448654175,0.23254269361495972,2.1415467262268066,-1.0351390838623047,1.022532343864441,1.313363790512085,0.4526016414165497,-0.748141348361969,-1.034693956375122,0.25396692752838135,-0.07268429547548294,0.5651341676712036,0.349802166223526,0.82906174659729,-0.6540957689285278,1.0928452014923096,-0.6196309924125671,-2.2302732467651367,0.3302135467529297,-2.3436026573181152,2.132598876953125,-0.9235839247703552,-0.6759827136993408,2.1004369258880615,-1.3787437677383423,1.6141383647918701,-3.3350090980529785,3.1086294651031494,0.2884121239185333,0.6482406854629517,-0.13405828177928925,0.6876323819160461,1.7825440168380737,-0.6432068943977356,-0.7366701364517212,0.15928620100021362,1.4169843196868896,0.14321061968803406,-0.9000707268714905,-1.8254214525222778,0.9403988122940063],"headWidth":6,"keyProjectionWeights":[1.968758225440979,0.06029555946588516,1.6496589183807373,0.1969003528356552,0.5812652707099915,-0.49263983964920044,-1.4162286520004272,0.6467267870903015,0.9389017820358276,-0.5666568279266357,0.09210626035928726,0.0154453469440341,1.9790271520614624,-0.6524197459220886,0.3852829337120056,-1.0139862298965454,1.4543485641479492,-1.4742259979248047,0.8402373790740967,-1.6299901008605957,0.5867784023284912,0.180627703666687,0.055871233344078064,-0.4523128867149353,-0.5280774235725403,1.2441636323928833,-1.3873804807662964,0.446940541267395,-1.6125956773757935,0.6829583644866943,-0.19958287477493286,0.5077139139175415,1.8004628419876099,-1.0888164043426514,-2.082960844039917,1.764892339706421],"name":"low-end-ao4-8-taps2-8-w6-10m","outputBias":-0.00394976744428277,"outputWeights":[0.09832457453012466,-0.1482764333486557,-0.08873635530471802,-0.403469443321228,-0.07190576940774918,0.09040576219558716],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[-0.7426049709320068,-0.5719303488731384,-3.193450927734375,-0.9577654600143433,0.40415704250335693,-6.56830358505249,-1.1922619342803955,2.4809250831604004,1.2940878868103027,3.264608383178711,-3.5458452701568604,1.3190993070602417,0.7067117691040039,0.32265281677246094,3.1459200382232666,-2.2284884452819824,1.82660710811615,-2.1711184978485107,-2.0983083248138428,-1.545684814453125,-0.24569042026996613,0.03336392343044281,-0.7557753324508667,-4.336874008178711,0.7772427201271057,1.1340705156326294,0.39808061718940735,-0.6557901501655579,-0.717821478843689,0.36376991868019104,-4.532812595367432,2.2300631999969482,-2.299959421157837,-0.1159333810210228,-1.139514684677124,2.038274049758911,-2.1567769050598145,-1.2255606651306152,-2.2613525390625,-0.06955213844776154,0.686713695526123,-2.4105632305145264,1.5480830669403076,0.08907312154769897,2.8444554805755615,0.7416970729827881,-0.2882023751735687,-0.07773427665233612,1.5392664670944214,1.045050024986267,1.26668119430542,-0.4849325120449066,0.35273799300193787,-0.03617783635854721,-0.13010932505130768,-1.1637448072433472,0.429253488779068,0.06385817378759384,0.2689800560474396,-1.339846134185791,-0.4639604985713959,1.805208683013916,0.8485044836997986,0.4042709171772003,-2.134558916091919,0.14060381054878235,0.7928856015205383,-0.014814537018537521,-0.7591497898101807,-0.09340336173772812,0.33959105610847473,0.3742930293083191,-1.9727059602737427,-0.8598183393478394,-1.752785086631775,0.2700415551662445,1.018426537513733,-2.5465080738067627,0.39994364976882935,-0.2866238057613373,1.853872537612915,-0.18617753684520721,0.3271365165710449,-0.4264972507953644,0.15499892830848694,0.7698414325714111,-2.9017550945281982,-0.3716241717338562,-0.46667245030403137,0.051073987036943436,0.25917312502861023,-0.4696865975856781,-1.3365131616592407,0.13455919921398163,0.09333230555057526,-0.7994267344474792,-1.4478063583374023,1.7429078817367554,0.47980016469955444,0.34636157751083374,-1.822554588317871,-1.5870182514190674,-0.9792371988296509,-0.2771056294441223,-3.4887828826904297,0.16184262931346893,0.11151053011417389,0.016441740095615387,0.4298795163631439,-0.012944431975483894,-2.3875114917755127,0.1880328208208084,-0.6474562883377075,-2.384657621383667,0.10586823523044586,0.09706966578960419,2.174907922744751,0.2628093659877777,-0.39121437072753906,0.8147315382957458,-0.21277876198291779,-0.3848346173763275,2.1808743476867676,-0.6166099309921265,1.595718502998352,0.0595792680978775,-0.6556687951087952,-1.1998558044433594,-1.393308401107788,0.17007943987846375,0.4996064305305481,0.14873987436294556,0.3305904269218445,0.3763549327850342,2.4247405529022217,-0.1099848523736,-0.4249989688396454,-1.2989078760147095,-0.6244494318962097,-0.6966514587402344,-3.378746509552002,-0.09526723623275757,0.9617002606391907,0.18756191432476044],"summaryQueries":[-1.3059139251708984,0.4513107240200043,-2.322615385055542,-0.4083015024662018,0.5291218757629395,-0.4556257128715515,-1.1942349672317505,0.32890892028808594,-0.21246710419654846,0.02615520730614662,0.20038092136383057,-0.6428561210632324,-0.34424054622650146,-0.26338937878608704,-0.0962071642279625,-0.018075427040457726,1.3589818477630615,-0.06518024206161499,-0.22449712455272675,0.1584227979183197,-0.4284190237522125,-0.6464412808418274,-0.17804966866970062,-0.6673154830932617],"supportedAOSamples":[4,8],"supportedDenoiseSamples":[2,8],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[0.8376936316490173,0.8167747855186462,2.484034538269043,10.07677173614502,0.11785588413476944],"tapFeatureMean":[0.46911320090293884,0.15568889677524567,0.8032788038253784,0.9206308126449585,1.809395432472229],"tapFeatureVersion":5,"tapInputBias":[0.5654292702674866,0.7262413501739502,-1.026995301246643,-0.14545153081417084,0.08620049804449081,-0.32537832856178284],"tapInputWeights":[0.017292853444814682,0.769314169883728,-0.2591651678085327,-0.15575125813484192,0.7818280458450317,-0.8210893869400024,0.4458440840244293,-0.06454126536846161,0.030049528926610947,-0.8847028017044067,-0.10588371008634567,-7.126821517944336,0.036367520689964294,0.034571573138237,-1.8666346073150635,-2.680792808532715,2.527808666229248,0.06735005229711533,-0.004615016747266054,1.3495070934295654,-0.0020523848943412304,-2.1540005207061768,-0.04858970269560814,-0.7296149730682373,-1.3557016849517822,-1.03042733669281,-0.8479847311973572,-0.07003267109394073,-0.9329867959022522,-2.451733350753784],"tokenWidth":6,"valueProjectionWeights":[0.8635621070861816,-0.3634067177772522,1.4282466173171997,-0.16784507036209106,0.8722880482673645,-0.7474117279052734,-1.572554349899292,0.011807848699390888,0.14296934008598328,0.8244637250900269,-0.1024855449795723,0.3010793924331665,0.21295760571956635,-0.36780381202697754,1.778749942779541,0.27103766798973083,-0.1235288754105568,0.37399497628211975,1.1257693767547607,-0.9169410467147827,3.380439043045044,0.12439541518688202,-0.1989397555589676,-0.15462400019168854,1.5927190780639648,0.41355714201927185,-0.569654643535614,0.8420050144195557,-0.8163355588912964,0.333870530128479,1.0588184595108032,-1.1987265348434448,0.4775378108024597,-0.05230499058961868,1.1195310354232788,-0.7227171063423157],"viewFeatures":true}');var x1={};x1=JSON.parse('{"aoCountFeature":false,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[0.3415367603302002,0.4082188010215759,-0.16684558987617493,-0.09623096138238907,0.40162110328674316,0.6870759725570679],"globalFeatureInverseStandardDeviation":[14.32778263092041,1.884121298789978,1.652080774307251,3.365184783935547,3.1075286865234375,4.699100494384766],"globalFeatureMean":[0.9555400013923645,-0.5114423036575317,0.04568067193031311,0.001569038606248796,0.5547776818275452,0.6745914220809937],"globalWeights":[-0.22830034792423248,-0.051094744354486465,-0.344512015581131,0.007089327555149794,-0.043348051607608795,-0.09276396036148071,-0.05486375093460083,0.18106424808502197,0.1694583147764206,-0.023197153583168983,0.09547806531190872,0.05922706425189972,-0.15566955506801605,0.0845736637711525,0.11941134184598923,-0.01296475250273943,-0.09078185260295868,-0.4673057794570923,-0.07078322023153305,0.03164277970790863,0.02300436422228813,0.007936311885714531,0.031124748289585114,0.6225715279579163,0.1750756949186325,0.10866374522447586,0.08524356782436371,0.00658439751714468,-0.0668456107378006,-0.13015305995941162,0.3342185914516449,0.1907544583082199,0.20439626276493073,-0.018428325653076172,0.18159537017345428,0.22900885343551636],"halfResolution":true,"headBias":[-0.11416810005903244,0.07964055985212326,-0.06806863099336624,0.0038501343224197626,0.040354009717702866,0.06674038618803024],"headWeights":[-0.4640994369983673,0.018926702439785004,-0.13533449172973633,-0.22938643395900726,0.009525771252810955,-0.3001689016819,0.02202548086643219,0.2453767955303192,0.2933403551578522,0.24952922761440277,-0.7516289949417114,-0.01392917800694704,0.9657450914382935,1.0238590240478516,-0.36432692408561707,-0.06545613706111908,-0.16991490125656128,-0.4894498586654663,-0.3495199680328369,-0.6644460558891296,0.053451452404260635,-0.14739912748336792,0.14740459620952606,1.1581701040267944,-0.9495205879211426,0.30856919288635254,-0.8731852769851685,-0.5671781897544861,0.13287201523780823,-0.2512269616127014,1.2776426076889038,-0.07583127170801163,0.8658038973808289,0.6850570440292358,-0.47873616218566895,0.5940101146697998,-0.3332737684249878,0.5447549819946289,-0.559345543384552,-0.4433456063270569,-0.08191245049238205,-0.4857386350631714,0.235487699508667,-0.7909494042396545,0.661185622215271,-0.09463835507631302,0.4860266149044037,0.06314943730831146,-0.9830819964408875,0.06097106263041496,-0.3883771300315857,-1.0524128675460815,-0.0041238171979784966,-0.5205481052398682,-0.12415190041065216,0.1452372521162033,0.023789944127202034,1.2265452146530151,-0.43104827404022217,-0.2516288161277771,0.15755632519721985,0.11786606907844543,0.20667603611946106,-1.383582353591919,-0.1548992246389389,-0.26000967621803284,0.9690282940864563,-0.5563746094703674,0.43293341994285583,0.9071518778800964,0.69586580991745,0.49070027470588684,0.7428987622261047,-0.08652815222740173,0.7734517455101013,0.4622238278388977,-0.40358197689056396,-0.156002014875412,-0.7825685739517212,-0.23884020745754242,-0.5168832540512085,-0.5263991355895996,0.47761040925979614,0.6888848543167114,1.8525972366333008,0.40238267183303833,-0.10582409799098969,-1.480552315711975,1.047361135482788,-0.19110719859600067,-1.2935211658477783,0.14398373663425446,-0.24178177118301392,0.9450215101242065,-1.0469677448272705,-0.36496612429618835,0.15291893482208252,-0.23055820167064667,0.32076141238212585,-0.0033461370039731264,0.08584912866353989,-0.028479479253292084,-0.7471737265586853,-0.05064994469285011,0.3379823863506317,-0.25828948616981506,-0.6537284851074219,-0.694736123085022,0.4832485318183899,0.840389609336853,-0.45775526762008667,0.10633621364831924,-0.06729532778263092,-0.48524561524391174,0.08653950691223145,-0.44572219252586365,-0.10908707976341248,-0.03414439037442207,0.4199244976043701,1.0342738628387451,0.7314791679382324,-0.13269861042499542,0.4169081747531891,0.5329394340515137,0.0542592778801918,0.1498338282108307,-1.1465983390808105,0.09329517930746078,-0.9296138286590576,-1.5018470287322998,0.35964053869247437,-0.13306088745594025,0.21683169901371002,0.001978742890059948,-0.003005517413839698,0.08595708012580872,0.10927268117666245,0.14567796885967255,0.4596860706806183,-0.017128631472587585,0.4522404074668884,0.40431687235832214,-0.2267376035451889,-0.15480786561965942],"headWidth":6,"keyProjectionWeights":[1.0743968486785889,-0.31522753834724426,-0.13789422810077667,-0.6588653326034546,-0.07561295479536057,-0.9335454702377319,-0.01487213745713234,-1.3802809715270996,0.8195410370826721,1.102952241897583,-0.8498378396034241,0.706190288066864,-1.966288447380066,1.1210136413574219,-0.5516120791435242,-1.0897433757781982,1.0223802328109741,-1.3140889406204224,0.20167534053325653,0.9976780414581299,0.4491519331932068,-0.40820834040641785,0.8151915669441223,-0.7031775116920471,-0.23721280694007874,0.008917578496038914,-1.076572060585022,0.03306635841727257,-0.2085762768983841,-0.43795111775398254,0.09096845239400864,0.8193746209144592,0.09645097702741623,-0.5284878015518188,-0.6070249676704407,0.952181339263916],"name":"halfres-r24-w6-10m","outputBias":-0.001141887973062694,"outputWeights":[-0.08033348619937897,-0.11312445253133774,0.05444560572504997,0.05276890844106674,-0.06606808304786682,0.07891061902046204],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[-0.8364990949630737,-3.0233566761016846,-0.3442854583263397,-1.083615779876709,1.6908210515975952,-0.9886903166770935,1.1950870752334595,0.6742460131645203,-0.6858260035514832,1.6143404245376587,3.0980851650238037,4.898868560791016,0.5032519102096558,-2.0328736305236816,0.0007768122013658285,-0.1973840743303299,2.993817090988159,-0.18793244659900665,-0.6154602766036987,-1.5944818258285522,0.3907843828201294,2.5655364990234375,-1.063948631286621,1.5036771297454834,-1.1844741106033325,-1.8838146924972534,0.6615119576454163,0.5850620269775391,-3.0083751678466797,0.9452061057090759,1.6498812437057495,-0.04793442785739899,-0.6147639155387878,-4.572556018829346,5.464226722717285,1.0062377452850342,0.6215742826461792,-0.7856212854385376,0.41761279106140137,0.1742991805076599,-1.1416757106781006,0.5232507586479187,1.8533458709716797,-0.46134254336357117,-0.436107337474823,0.508152186870575,2.248513698577881,1.1985458135604858,0.44868004322052,-0.4089008867740631,0.447164386510849,0.03767639771103859,0.8541422486305237,0.5278031826019287,0.561639130115509,-1.3058439493179321,0.24192160367965698,0.24033910036087036,0.5725159645080566,1.3959643840789795,-1.3122018575668335,0.684934675693512,0.3693007230758667,-0.02337006852030754,-0.002009764313697815,0.2245292216539383,1.8006508350372314,-0.9181729555130005,0.7256668210029602,-0.5521589517593384,-0.770067572593689,0.5162780284881592,-0.0628119558095932,-0.3567149341106415,0.4567009210586548,-0.09375373274087906,-1.1909592151641846,0.2829681932926178,0.3646962642669678,-0.35244184732437134,-0.7048134803771973,0.274361789226532,1.7396624088287354,0.9223706126213074,-0.07499420642852783,-0.06437613070011139,0.07612618058919907,-0.35587361454963684,-0.9122102856636047,0.38134026527404785,0.00507856672629714,-0.47192129492759705,-0.17764882743358612,-0.5668477416038513,1.3999978303909302,0.4975797235965729,-0.2864972651004791,0.28085026144981384,0.1488514244556427,-0.5350532531738281,-0.4610328674316406,0.3033447265625,1.2363266944885254,-0.5562520027160645,-0.666741132736206,-0.12524576485157013,0.530405580997467,0.3076270520687103,-0.25928106904029846,0.20386068522930145,0.11411076039075851,0.356564998626709,-1.474789023399353,-0.0022542462684214115,0.769967794418335,-0.21853111684322357,-0.16907602548599243,1.2655582427978516,2.348046064376831,0.9514631628990173,-0.002333088079467416,0.2552780508995056,0.07524729520082474,0.3060106039047241,-1.007356882095337,0.39073076844215393,-0.3431692123413086,-0.7208309769630432,-0.07652191072702408,0.8514524698257446,1.5842790603637695,0.7932853102684021,-0.49217814207077026,0.11068519949913025,0.4871797263622284,0.05158176273107529,1.0105245113372803,0.7907965779304504,-0.16744866967201233,0.20696884393692017,-1.7004191875457764,0.5724795460700989,-0.28956687450408936,-0.38299575448036194],"summaryQueries":[-0.6831215620040894,0.6311867833137512,-0.8240194320678711,-0.21020881831645966,0.37452322244644165,0.7811359763145447,-0.8128119111061096,-0.037001919001340866,0.6393308043479919,-0.30988550186157227,-0.293872594833374,-0.6090259552001953,-0.42756932973861694,0.12270799279212952,0.09413067996501923,0.13644303381443024,0.6673937439918518,-0.06420466303825378,-0.04550953954458237,0.7849200963973999,0.11615078151226044,-0.8335475325584412,-0.18970483541488647,-0.8479589223861694],"supportedAOSamples":[4,64],"supportedDenoiseSamples":[2,16],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[1.129726529121399,1.0906636714935303,3.25871205329895,13.365403175354004,0.169048473238945],"tapFeatureMean":[0.393989235162735,0.02706373855471611,0.8846182823181152,0.9539855718612671,0.9779379367828369],"tapFeatureVersion":5,"tapInputBias":[-0.05968135967850685,0.40128645300865173,0.3676106631755829,0.43632081151008606,0.2667112648487091,-0.28360697627067566],"tapInputWeights":[0.1367875188589096,-0.11661709100008011,-0.3707384467124939,-0.08733858168125153,1.951775312423706,-2.295248031616211,3.7642486095428467,-0.14622488617897034,0.2124585211277008,-1.09938383102417,0.27411553263664246,-0.9121370315551758,0.2122669517993927,0.15696923434734344,-4.478344917297363,-3.043544054031372,1.72374427318573,-0.17449459433555603,0.22755563259124756,-1.3451639413833618,0.16430269181728363,-0.37391841411590576,-0.014916449785232544,-0.625052809715271,-1.0245423316955566,-0.9597188234329224,1.5213099718093872,0.1632615476846695,-0.42775213718414307,-0.5722843408584595],"tokenWidth":6,"valueProjectionWeights":[-0.5791106224060059,-0.5383517742156982,-0.42644476890563965,0.8547752499580383,0.13658058643341064,-0.6452930569648743,-0.34030798077583313,0.16021066904067993,-1.0805267095565796,0.5308062434196472,0.2891160547733307,-0.295070081949234,-0.30386441946029663,0.5528252124786377,0.3455732464790344,-0.6142981648445129,-0.011208402924239635,-0.3313365876674652,1.2750017642974854,-0.15464529395103455,0.45798465609550476,0.015851326286792755,-1.2394341230392456,1.51675283908844,0.7760326862335205,-1.568787693977356,0.698053240776062,0.8221307992935181,-0.3420703709125519,0.5127549171447754,-0.6207800507545471,0.027017507702112198,0.4534338414669037,-0.22769692540168762,-0.43250134587287903,0.6465526223182678],"viewFeatures":true}');var b1={};b1=JSON.parse('{"aoCountFeature":true,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[-0.3198130428791046,0.4621964693069458,0.11979507654905319,-0.3362836241722107,-0.03246693313121796,0.36117494106292725],"globalFeatureInverseStandardDeviation":[13.75318431854248,1.9015464782714844,1.5972281694412231,3.3482253551483154,3.1128716468811035,4.714102745056152,2.82527494430542],"globalFeatureMean":[0.9555054903030396,-0.5014526844024658,0.02391631156206131,0.002844449831172824,0.5547052025794983,0.6744586825370789,2.4688093662261963],"globalWeights":[-0.011659174226224422,0.03575826436281204,0.0659068375825882,-0.005945529788732529,0.09485199302434921,0.7067717909812927,-0.013656503520905972,0.10924661159515381,-0.0021182671189308167,0.0011400303337723017,-0.0005970761412754655,-0.014494558796286583,-0.05558965355157852,-0.009519142098724842,0.13093283772468567,-0.0008799858624115586,-0.06892896443605423,0.006082552019506693,-0.021069327369332314,-0.008815400302410126,-0.031907256692647934,1.0449752807617188,-0.06077992171049118,0.018840966746211052,-0.0030590512324124575,-0.02545272558927536,-0.06604462116956711,-0.01738095097243786,-0.3082149922847748,-0.12470187246799469,-0.3938072621822357,-0.006867499090731144,-0.0894615650177002,-0.1576204150915146,-0.06304008513689041,-0.02727997489273548,-0.09531105309724808,0.16344937682151794,-0.0011814470635727048,-0.11285676062107086,-0.20248013734817505,0.007925343699753284],"halfResolution":true,"headBias":[-0.005491150077432394,0.09067370742559433,0.38472336530685425,0.3219999670982361,-0.3463800251483917,0.1648607850074768],"headWeights":[0.12697002291679382,1.486151933670044,-0.6321180462837219,1.0358647108078003,0.19681382179260254,1.0987634658813477,-2.400468349456787,2.185788869857788,0.3948235809803009,-0.07627931237220764,1.1911675930023193,2.200221300125122,0.6626771092414856,-0.37286797165870667,-1.6102510690689087,0.040450505912303925,-0.7545972466468811,-2.2289867401123047,1.1527806520462036,-0.26928940415382385,0.6136049032211304,-1.1754579544067383,-0.4376399517059326,-0.5459316372871399,0.0010903991060331464,0.6588382124900818,-0.34718120098114014,-0.37239518761634827,0.024124285206198692,0.6609070301055908,-0.710561990737915,0.21747325360774994,0.6900713443756104,0.4795707166194916,0.3859097361564636,0.06570284813642502,0.3022500276565552,0.011044642888009548,-0.07519306242465973,-0.217575803399086,-0.7890531420707703,-0.7999507188796997,0.5893385410308838,-0.840714693069458,-0.12399818748235703,0.07027088850736618,0.12362434715032578,0.1724563091993332,-0.16638433933258057,0.479497492313385,-0.1266680806875229,0.07807710021734238,0.19778770208358765,0.9826390147209167,0.0045632487162947655,-0.9945358037948608,0.4166831076145172,-0.6617562174797058,0.435362845659256,-0.4251214265823364,0.042026881128549576,1.0004266500473022,-0.42482319474220276,0.10521756112575531,-0.6241959929466248,-0.08027149736881256,-0.029701415449380875,-0.001538985874503851,-0.032443657517433167,0.20462368428707123,0.01400839164853096,-0.07756165415048599,-0.35733434557914734,-0.07182656973600388,-0.03510478883981705,-0.03367917984724045,-0.6418298482894897,-0.16706225275993347,0.009849101305007935,0.7374500632286072,-1.7371770143508911,-0.9573900103569031,-1.595025897026062,-0.32510197162628174,0.21796202659606934,-0.061913639307022095,-0.04327717050909996,0.4143458902835846,1.2904736995697021,0.38356146216392517,-0.568250834941864,0.1093679741024971,0.6875637173652649,-0.020610814914107323,0.5238576531410217,0.7289501428604126,-0.09038779139518738,0.7243658900260925,-0.5790347456932068,-0.05818081647157669,-0.21121671795845032,0.2240002304315567,-0.5271614193916321,-0.6503554582595825,0.13784991204738617,0.083452507853508,0.20016145706176758,0.17993955314159393,0.08826418966054916,0.4003436863422394,-0.104472815990448,-0.17553770542144775,-0.38760995864868164,0.03262068331241608,0.8973648548126221,-0.4956895112991333,0.23113630712032318,0.2059357762336731,0.16896586120128632,-0.4677483141422272,0.21322685480117798,-0.19283628463745117,0.4886004626750946,0.2877121567726135,0.229716956615448,-0.4374759793281555,0.43165263533592224,-0.14368227124214172,-0.8074246048927307,0.03832073509693146,0.8028852343559265,-0.4065983295440674,-0.9018722772598267,0.5889996290206909,1.1141420602798462,-0.8406279683113098,-0.581637442111969,1.268032431602478,0.21262231469154358,-0.0448884479701519,-0.5887182354927063,0.20177946984767914,-0.4357456862926483,-0.7045614123344421],"headWidth":6,"keyProjectionWeights":[0.3196025788784027,0.41115787625312805,0.5520728826522827,1.5160213708877563,-0.1650206744670868,-0.6802523136138916,-0.6249227523803711,-0.8044249415397644,0.8723970651626587,-0.1537444293498993,0.978257954120636,0.5356707572937012,0.38293805718421936,-0.7429642081260681,-0.14657729864120483,-0.8046625256538391,0.5713147521018982,-1.272758960723877,-0.8102282881736755,0.2579136788845062,1.8006619215011597,-3.361179828643799,-0.12005804479122162,-0.5009894967079163,-1.1810256242752075,-0.3583584427833557,-0.0739733874797821,0.15955999493598938,0.40309274196624756,-0.37445375323295593,0.3187107741832733,0.6644556522369385,-0.07355386018753052,-1.1062809228897095,0.08947483450174332,0.08639319241046906],"name":"halfres-lowend-ao4-8-taps2-8-r24-w6-10m","outputBias":-0.008064254187047482,"outputWeights":[0.05921441689133644,-0.11912118643522263,0.12144560366868973,0.07663485407829285,-0.15401549637317657,0.08530080318450928],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[0.9439855813980103,0.2634672522544861,-2.798868179321289,1.28986394405365,0.015298767015337944,-1.0957112312316895,0.22253455221652985,-0.9855132102966309,-0.11677511036396027,-0.7050121426582336,-0.5463969111442566,0.36258527636528015,0.404987096786499,0.8095003366470337,-0.3161497712135315,1.5516482591629028,0.3189839720726013,-0.519627571105957,-0.43169212341308594,-2.062901020050049,2.0220491886138916,-2.6193349361419678,-0.5738628506660461,-0.007839156314730644,0.20730368793010712,0.3266517221927643,1.0123913288116455,1.2757887840270996,0.7285013794898987,-1.5216072797775269,-0.18242749571800232,-0.1601787954568863,-0.3352344334125519,1.1276977062225342,0.22801077365875244,-0.19539566338062286,-0.14803293347358704,-2.357962131500244,-2.9891157150268555,0.5116599202156067,-0.505539059638977,-0.28880056738853455,0.14494404196739197,-0.9457935690879822,-2.6363792419433594,-0.03499924764037132,-0.20277877151966095,-0.40832045674324036,0.7324828505516052,0.5909420251846313,0.05086839199066162,0.7301332354545593,0.4303695857524872,0.016722282394766808,-0.8610791563987732,-1.8339946269989014,1.310667634010315,-1.5207628011703491,-0.009985758922994137,0.4485096335411072,-0.04359700158238411,-0.6340705156326294,2.8351168632507324,-0.012090243399143219,0.48313698172569275,-0.5672005414962769,0.2623421251773834,-1.9412641525268555,-4.415369033813477,1.308350920677185,0.34898725152015686,-1.304937720298767,-0.7426295876502991,0.9071046113967896,1.6402188539505005,-0.8991245031356812,-0.5255399346351624,0.2967768609523773,0.17994362115859985,1.6290701627731323,-1.4749226570129395,-0.3682224154472351,0.053420890122652054,-0.5845384001731873,0.8563029170036316,-1.2358616590499878,-0.5046566724777222,0.7880385518074036,0.25138530135154724,0.05738065391778946,-0.46602511405944824,-0.43377381563186646,0.24630382657051086,-0.9830443859100342,0.1665915995836258,0.6318179965019226,-0.5698667168617249,-1.0392647981643677,1.8079851865768433,0.24400252103805542,0.3969854414463043,0.0694936141371727,-0.2979617416858673,-0.1347111314535141,0.014600541442632675,0.20383712649345398,0.4279293417930603,-0.056503064930438995,-0.12996114790439606,-1.782130241394043,-0.10443630814552307,1.2110345363616943,-0.0820847675204277,-0.36476296186447144,0.39254459738731384,0.09328363090753555,-2.6527786254882812,0.05625227466225624,0.027634616941213608,-1.1020320653915405,0.29280638694763184,0.6204910278320312,-1.8372011184692383,0.5345343947410583,0.11145419627428055,0.40972527861595154,0.26381367444992065,0.40174195170402527,0.5196073651313782,-1.3149847984313965,0.133244127035141,-0.14544466137886047,0.18221737444400787,-0.2907179594039917,2.59808611869812,1.2028559446334839,0.16173136234283447,-0.04112636297941208,-0.577499508857727,-0.349185585975647,0.9895521998405457,0.07286140322685242,0.13262540102005005,0.728203296661377],"summaryQueries":[-0.6004841923713684,0.4441118538379669,-0.5248870849609375,-0.4831331670284271,0.3529265820980072,0.4784294664859772,-0.26624274253845215,0.47364991903305054,0.20335544645786285,-0.34292635321617126,0.2609531283378601,-0.9677605628967285,-0.5737055540084839,0.28534114360809326,0.161922886967659,0.3595702052116394,0.8298744559288025,-0.25901392102241516,-0.26474785804748535,0.6882280111312866,0.2539561688899994,-0.7672181725502014,-0.335147887468338,-0.7452542185783386],"supportedAOSamples":[4,8],"supportedDenoiseSamples":[2,8],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[1.1515717506408691,1.0871944427490234,3.143930435180664,12.819302558898926,0.16889989376068115],"tapFeatureMean":[0.4169483482837677,0.027962181717157364,0.8749999403953552,0.9536586403846741,1.0255751609802246],"tapFeatureVersion":5,"tapInputBias":[0.19159507751464844,0.6269030570983887,0.6338620781898499,0.5564900636672974,0.35316258668899536,-0.2602163851261139],"tapInputWeights":[0.896274209022522,-6.723811626434326,-0.5586385726928711,0.18324045836925507,1.0927767753601074,0.07140769809484482,5.00568151473999,-0.27998945116996765,-0.13933396339416504,1.2269103527069092,0.6970008611679077,-5.501674175262451,0.18685966730117798,0.044365085661411285,-1.9498289823532104,0.12290377169847488,-0.9575690627098083,0.41391539573669434,0.32891175150871277,-1.7544350624084473,-3.2326886653900146,5.646435737609863,-0.16970933973789215,-0.040028393268585205,-1.3030297756195068,-5.924145221710205,-0.22688867151737213,-0.05720207467675209,0.27684393525123596,-2.4887847900390625],"tokenWidth":6,"valueProjectionWeights":[-0.17890113592147827,0.035887137055397034,-0.6631529331207275,0.7090420126914978,0.5978066325187683,-0.21369442343711853,-0.248879536986351,-0.4442882537841797,-0.3240104913711548,-0.08670275658369064,0.12696222960948944,0.08949488401412964,-0.6833963990211487,0.1935519278049469,1.2395929098129272,-0.8060399889945984,-0.37402594089508057,-0.0259151142090559,-0.17773492634296417,0.5507774949073792,-0.18875859677791595,0.38419610261917114,-0.5286281704902649,0.39932018518447876,0.47954198718070984,-0.21882106363773346,-0.3402658998966217,0.9642471075057983,-0.10009662806987762,-0.1036665216088295,-0.06740610301494598,0.10254493355751038,-0.5368606448173523,0.5164257884025574,-0.0014515522634610534,-0.30093300342559814],"viewFeatures":true}');const _a=[ze(m1),ze(v1),ze(b1),ze(x1)],Sr=5,Bn=6,R5=e=>{const t=e.tokenWidth,o=e.queryCount*t,a=Bn+(e.aoCountFeature?1:0);return[["tapInputWeights",t*Sr],["tapInputBias",t],["tapFeatureMean",Sr],["tapFeatureInverseStandardDeviation",Sr],["globalWeights",t*a],["globalBias",t],["globalFeatureMean",a],["globalFeatureInverseStandardDeviation",a],["summaryQueries",o],["queryProjectionWeights",o*t],["keyProjectionWeights",t*t],["valueProjectionWeights",t*t],["headWeights",e.headWidth*o],["headBias",e.headWidth],["outputWeights",e.headWidth]]},Gi=e=>e?.length===2&&e.every(Number.isInteger)&&e[0]>=1&&e[0]<=e[1];for(const e of _a)if(e.architecture!=="attention-v3-pilot"||e.formatVersion!==5||e.halfResolution!==void 0&&typeof e.halfResolution!="boolean"||!Gi(e.supportedAOSamples)||!Gi(e.supportedDenoiseSamples)||e.supportedDenoiseSamples[1]>16||!e.dynamicQueries||!e.queryFromFirstPassAO||!e.viewFeatures||e.tapCountFeature||e.tapFeatureVersion!==5||e.tapEncoder!=="linear-relu"||e.attention!=="softmax"||![e.tokenWidth,e.queryCount,e.headWidth].every(t=>Number.isInteger(t)&&t>0)||!Number.isFinite(e.outputBias)||R5(e).some(([t,o])=>e[t]?.length!==o||e[t].some(a=>!Number.isFinite(a))))throw new Error(`The bundled N8AO neural denoise model ${e.name} has an unsupported layout.`);const Wi=([e,t],o)=>o>=e&&o<=t,w1=(e,t,o=!1)=>_a.find(a=>!!a.halfResolution==!!o&&Wi(a.supportedAOSamples,e)&&Wi(a.supportedDenoiseSamples,t))??null,y1=e=>{if(!Number.isFinite(e))throw new Error("The bundled N8AO neural model contains a non-finite value.");if(e===0)return"0.0";const t=Math.fround(e).toPrecision(9).replace(/\.?0+(e|$)/,"$1");return/[.eE]/.test(t)?t:`${t}.0`},us=(e,t)=>e===0?null:`${y1(e)} * ${t}`,ps=e=>e===0?null:y1(e),gs=e=>e.filter(Boolean).join(" + ")||"0.0",gt=e=>Array.from({length:e},(t,o)=>o),Qi=(e,t,o,a,r,s,n=[])=>{const i=s+n.length;return gt(r).map(l=>{let c=t[l];const f=gt(i).map(d=>{const h=e[l*i+d]*a[d];return c-=h*o[d],h});return n.forEach((d,h)=>{c+=f[s+h]*d}),{offset:c,coefficients:f.slice(0,s)}})},Vi=(e,t,o)=>`
    void ${e}(float raw[${o}], out float token[NEURAL_TOKEN_WIDTH]) {
${t.map(({offset:a,coefficients:r},s)=>`        token[${s}] = max(${gs([ps(a),...r.map((n,i)=>us(n,`raw[${i}]`))])}, 0.0);`).join(`
`)}
    }
`,ji=e=>`float[${e}](${new Array(e).fill("0.0").join(", ")})`,I5=(e,t)=>{const o=e.tokenWidth,a=e.queryCount,r=e.headWidth,s=a*o,n=Vi("neuralEncodeTap",Qi(e.tapInputWeights,e.tapInputBias,e.tapFeatureMean,e.tapFeatureInverseStandardDeviation,o,Sr),Sr),i=Vi("neuralEncodeCenter",Qi(e.globalWeights,e.globalBias,e.globalFeatureMean,e.globalFeatureInverseStandardDeviation,o,Bn,e.aoCountFeature?[Math.log2(t)]:[]),Bn),l=1/Math.sqrt(o),c=(v,x)=>e.keyProjectionWeights[v*o+x],f=(v,x)=>e.valueProjectionWeights[v*o+x],d=(v,x)=>{const b=Math.floor(v/o),w=v%o;return l*gt(o).reduce((M,D)=>M+c(D,w)*e.queryProjectionWeights[(b*o+D)*o+x],0)},h=v=>{const x=Math.floor(v/o),b=v%o;return l*gt(o).reduce((w,M)=>w+c(M,b)*e.summaryQueries[x*o+M],0)},u=(v,x)=>{const b=Math.floor(x/o),w=x%o;return gt(o).reduce((M,D)=>M+e.headWeights[v*s+b*o+D]*f(D,w),0)},p=`
    void neuralMakeQueries(float token[NEURAL_TOKEN_WIDTH], out float queries[NEURAL_QUERY_WIDTH]) {
${gt(s).map(v=>`        queries[${v}] = ${gs([ps(h(v)),...gt(o).map(x=>us(d(v,x),`token[${x}]`))])};`).join(`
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
${gt(a).map(v=>[`        weight = exp(min(${gt(o).map(x=>`queries[${v*o+x}] * token[${x}]`).join(" + ")}, 60.0));`,`        denominator[${v}] += weight;`,...gt(o).map(x=>`        summary[${v*o+x}] += weight * token[${x}];`)].join(`
`)).join(`
`)}
    }
`,m=`
    float neuralHead(float summary[NEURAL_QUERY_WIDTH], float denominator[NEURAL_QUERY_COUNT]) {
${gt(a).map(v=>`        float inverseDenominator${v} = 1.0 / max(denominator[${v}], 1e-12);`).join(`
`)}
${gt(r).map(v=>`        float head${v} = max(${gs([ps(e.headBias[v]),...gt(s).map(x=>us(u(v,x),`summary[${x}] * inverseDenominator${Math.floor(x/o)}`))])}, 0.0);`).join(`
`)}
        return ${gs([ps(e.outputBias),...gt(r).map(v=>us(e.outputWeights[v],`head${v}`))])};
    }
`;return[`
    #define NEURAL_TOKEN_WIDTH ${o}
    #define NEURAL_QUERY_COUNT ${a}
    #define NEURAL_QUERY_WIDTH ${s}
    #define NEURAL_ZERO_SUMMARY ${ji(s)}
    #define NEURAL_ZERO_DENOMINATOR ${ji(a)}
`,n,i,p,g,m].join(`
`)},Zs=new Map,P5=(e,t,o=!1)=>{const a=w1(e,t,o);if(!a)return null;const r=`${a.name}:${a.aoCountFeature?e:""}`;return Zs.has(r)||Zs.set(r,I5(a,e)),Zs.get(r)},k5=[Math.min(..._a.map(e=>e.supportedAOSamples[0])),Math.max(..._a.map(e=>e.supportedAOSamples[1]))],F5=[Math.min(..._a.map(e=>e.supportedDenoiseSamples[0])),Math.max(..._a.map(e=>e.supportedDenoiseSamples[1]))],Cs={aoSamples:{range:k5,fallback:16},denoiseSamples:{range:F5,fallback:8},denoiseRadius:{range:[12,12],fallback:12},denoiseIterations:{range:[2,2],fallback:2}},A1=(e,t)=>{const[o,a]=Cs[e].range;return t>=o&&t<=a},L5=(e,t)=>{if(!(e in Cs)||A1(e,t))return null;const[o,a]=Cs[e].range,r=o===a?`stays ${o}`:`is ${o}-${a}`;return`[N8AO] ${e} ${r} while neuralDenoise is on, so ${t} was ignored. Turn neuralDenoise off to change it.`},z5=e=>{const t={};for(const[o,{fallback:a}]of Object.entries(Cs))A1(o,e[o])||(t[o]={from:e[o],to:a},e[o]=a);return t},N5=(e,t)=>{for(const[o,{from:a,to:r}]of Object.entries(t))e[o]===r&&(e[o]=a)};let qi=!1;const O5=e=>{!e&&!qi&&(console.warn("[N8AO] depthAwareUpsampling is always on; setting it to false does nothing."),qi=!0)},H5=e=>{const t=e.configuration,o=e.shouldUseNeuralDenoise(),a=t.denoiseIterations;return Object.freeze({aoSamples:t.aoSamples,resolution:t.halfRes?"half":"full",denoiser:a<=0?"none":o?"neural":"bilateral",neuralModel:o?w1(t.aoSamples,t.denoiseSamples,t.halfRes).name:null,denoiseSamples:t.denoiseSamples,denoiseIterations:a,denoiseRadius:t.denoiseRadius*(t.halfRes&&o?2:1),upsampling:t.halfRes?o?"learned":"depth-aware":"none",depthMips:e.depthMipsSupported})};var Ye={};Ye=JSON.parse('{"architecture":"upsample-attention","featureInverseStandardDeviation":[2.15287184715271,2.1782360076904297,1.764146089553833,2.1500561237335205,1.5223102569580078,1.5223102569580078],"featureMean":[0.2157563716173172,-0.009060523472726345,0.4620492160320282,0.2185668796300888,-0.00004641203850042075,-0.00017390046559739858],"features":["neighbour AO","signed log1p height / half-res pixel","log1p in-plane distance / half-res pixel","normal agreement (neighbour z rebuilt from x, y)","screen offset x (half-res pixels)","screen offset y (half-res pixels, image-down)"],"formatVersion":1,"headBias":[-0.49836212396621704,-0.43638864159584045,-0.3448403477668762,0.0033751260489225388],"headWeights":[-0.23859690129756927,-0.2528063654899597,0.22717684507369995,0.08138161152601242,-0.062013860791921616,-0.01890455186367035,0.2710539996623993,-0.27808088064193726,0.3076658844947815,-1.5691200494766235,0.026774078607559204,0.38608577847480774,-0.5885924100875854,-0.40551555156707764,-0.17834876477718353,-0.5946246981620789],"headWidth":4,"logitBias":0.08565108478069305,"logitWeights":[-3.3090972900390625,-1.2691282033920288,-1.1384304761886597,-1.8641293048858643],"name":"upsample-attn-4-4-rebuilt-z-9.6m","outputBias":0.0016174089396372437,"outputWeights":[0.04738158732652664,-0.06951392441987991,-0.3849789500236511,-0.11321425437927246],"tokenBias":[2.5444843769073486,1.410379409790039,0.4129602015018463,-0.38071635365486145],"tokenWeights":[0.3278087079524994,0.14286136627197266,0.2755000591278076,-1.5989429950714111,-0.02162809856235981,0.01151680201292038,-0.4501010775566101,-0.6712762117385864,0.30405083298683167,-0.4180987775325775,0.05493999272584915,-0.054325446486473083,0.28790152072906494,0.27217385172843933,-0.9258096814155579,-0.31214186549186707,0.06527978926897049,0.08434554189443588,0.8333116769790649,-0.9605820178985596,-0.5541027188301086,-0.638063371181488,-0.0674639567732811,0.020165318623185158],"tokenWidth":4,"trainedOn":"600 scenes at half resolution, 4-64 AO samples, 2-16 denoise samples, shipped neural denoisers"}');const ia=6,It=ze(Ye).tokenWidth,Ua=ze(Ye).headWidth,U5=[["featureMean",ia],["featureInverseStandardDeviation",ia],["tokenWeights",It*ia],["tokenBias",It],["logitWeights",It],["headWeights",Ua*It],["headBias",Ua],["outputWeights",Ua]];if(ze(Ye).architecture!=="upsample-attention"||ze(Ye).formatVersion!==1||![It,Ua].every(e=>Number.isInteger(e)&&e>0)||!Number.isFinite(ze(Ye).logitBias)||!Number.isFinite(ze(Ye).outputBias)||U5.some(([e,t])=>ze(Ye)[e]?.length!==t||ze(Ye)[e].some(o=>!Number.isFinite(o))))throw new Error("The bundled N8AO neural upsample model has an unsupported layout.");const Ar=e=>{if(e===0)return"0.0";const t=Math.fround(e).toPrecision(9).replace(/\.?0+(e|$)/,"$1");return/[.eE]/.test(t)?t:`${t}.0`},qr=(e,t)=>e===0?null:`${Ar(e)} * ${t}`,Yr=e=>e.filter(Boolean).join(" + ")||"0.0",aa=e=>Array.from({length:e},(t,o)=>o),G5=aa(It).map(e=>{let t=ze(Ye).tokenBias[e];const o=aa(ia).map(a=>{const r=ze(Ye).tokenWeights[e*ia+a]*ze(Ye).featureInverseStandardDeviation[a];return t-=r*ze(Ye).featureMean[a],r});return{offset:t,coefficients:o}}),W5=e=>`float[${e}](${new Array(e).fill("0.0").join(", ")})`,Q5=`
    float neuralUpsample(vec3 worldPos, vec3 normal) {
        ivec2 halfSize = textureSize(tDiffuse, 0);
        vec2 pixelCenter = vUv * resolution * 0.5;
        ivec2 base = min(ivec2(pixelCenter), halfSize - 1);
        // View-space width of one half-res pixel at this depth.
        float footprint = max(2.0 * abs(worldPos.z) * projectionMatrixInv[1][1] / float(halfSize.y), 1e-6);
        float total = 0.0;
        float blendedAO = 0.0;
        float summary[${It}] = ${W5(It)};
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
                float f[${ia}] = float[${ia}](
                    sampleInfo.r,
                    sign(height) * log(1.0 + abs(height)),
                    log(1.0 + inPlane),
                    dot(normal, sampleNormal),
                    screen.x,
                    -screen.y
                );
${G5.map(({offset:e,coefficients:t},o)=>`                float token${o} = max(${Yr([Ar(e),...t.map((a,r)=>qr(a,`f[${r}]`))])}, 0.0);`).join(`
`)}
                // Logits stay small, so the softmax needs no running maximum; the clamp only
                // guards against overflow.
                float weight = exp(clamp(${Yr([Ar(ze(Ye).logitBias),...aa(It).map(e=>qr(ze(Ye).logitWeights[e],`token${e}`))])}, -60.0, 60.0));
                total += weight;
                blendedAO += weight * sampleInfo.r;
${aa(It).map(e=>`                summary[${e}] += weight * token${e};`).join(`
`)}
            }
        }
        float inverseTotal = 1.0 / total;
${aa(Ua).map(e=>`        float head${e} = max(${Yr([Ar(ze(Ye).headBias[e]),...aa(It).map(t=>qr(ze(Ye).headWeights[e*It+t],`summary[${t}] * inverseTotal`))])}, 0.0);`).join(`
`)}
        return clamp(blendedAO * inverseTotal + ${Yr([Ar(ze(Ye).outputBias),...aa(Ua).map(e=>qr(ze(Ye).outputWeights[e],`head${e}`))])}, 0.0, 1.0);
    }
`,V5={uniforms:{sceneDepth:{value:null},resolution:{value:new X},near:{value:.1},far:{value:1e3},viewMatrixInv:{value:new he},projectionMatrixInv:{value:new he},projMat:{value:new he},logDepth:{value:!1},ortho:{value:!1}},depthWrite:!1,depthTest:!1,vertexShader:`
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
    }`},j5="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",q5=Uint8Array.from(atob(j5),e=>e.charCodeAt(0));var Y5=q5;const K5=parseInt(Hr.replace(/\D+/g,"")),X5=K5>=162?class extends Le{constructor(e=1,t=1,o=1,a={}){super(e,t,{...a,count:o}),this.isWebGLMultipleRenderTargets=!0}}:class extends Le{constructor(e=1,t=1,o=1,a={}){super(e,t,a),this.isWebGLMultipleRenderTargets=!0;const r=this.texture;this.texture=[];for(let s=0;s<o;s++)this.texture[s]=r.clone(),this.texture[s].isRenderTargetTexture=!0}setSize(e,t,o=1){if(this.width!==e||this.height!==t||this.depth!==o){this.width=e,this.height=t,this.depth=o;for(let a=0,r=this.texture.length;a<r;a++)this.texture[a].image.width=e,this.texture[a].image.height=t,this.texture[a].image.depth=o;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}copy(e){this.dispose(),this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.texture.length=0;for(let t=0,o=e.texture.length;t<o;t++)this.texture[t]=e.texture[t].clone(),this.texture[t].isRenderTargetTexture=!0;return this}};function M1(e,t,o){if(t.getQueryParameter(e,t.QUERY_RESULT_AVAILABLE)){const s=t.getQueryParameter(e,t.QUERY_RESULT)/1e6;o.lastTime=o.lastTime===0?s:o.timeRollingAverage*o.lastTime+(1-o.timeRollingAverage)*s}else setTimeout(()=>{M1(e,t,o)},1)}class Z5 extends Nt{constructor(t,o,a=512,r=512){super(),this.width=Math.floor(a),this.height=Math.floor(r),this.clear=!0,this._neuralReplaced={},this.camera=o,this.scene=t,this.autosetGamma=!0,this.configuration=new Proxy({aoSamples:16,aoRadius:5,aoTones:0,denoiseSamples:8,denoiseRadius:12,distanceFalloff:1,intensity:5,denoiseIterations:2,renderMode:0,biasOffset:0,biasMultiplier:0,color:new Ke(0,0,0),gammaCorrection:!0,depthBufferType:et.Default,screenSpaceRadius:!1,halfRes:!1,depthAwareUpsampling:!0,colorMultiply:!0,transparencyAware:!1,accumulate:!1,neuralDenoise:!1},{set:(s,n,i)=>{if(n==="depthAwareUpsampling")return O5(i),!0;const l=s.neuralDenoise?L5(n,i):null;if(l)return console.error(l),!0;const c=s[n];if(s[n]=i,i.equals?i.equals(c)||this.firstFrame():c!==i&&this.firstFrame(),n==="aoSamples"&&c!==i&&(this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),s.neuralDenoise&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)),n==="denoiseSamples"&&c!==i&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),n==="neuralDenoise"&&c!==i){const f=s.aoSamples;i?this._neuralReplaced=z5(s):(N5(s,this._neuralReplaced),this._neuralReplaced={}),s.aoSamples!==f&&this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)}return n==="halfRes"&&c!==i&&(this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),s.neuralDenoise&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureHalfResTargets(),this.configureEffectCompositer(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.setSize(this.width,this.height)),n==="gammaCorrection"&&(this.autosetGamma=!1),n==="transparencyAware"&&c!==i&&(this.autoDetectTransparency=!1,this.configureTransparencyTarget()),!0}}),this.depthMipsSupported=!0,this.depthMipAtlas=new C5,this.samples=[],this.samplesDenoise=[],this.autoDetectTransparency=!0,this.frames=0,this.lastViewMatrix=new he,this.lastProjectionMatrix=new he,this.configureEffectCompositer(this.configuration.depthBufferType),this.configureSampleDependentPasses(),this.configureHalfResTargets(),this.detectTransparency(),this.configureTransparencyTarget(),this.copyQuad=new Po(new He({uniforms:{tDiffuse:{value:null}},depthWrite:!1,vertexShader:`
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
            `})),this.writeTargetInternal=new Le(this.width,this.height,{minFilter:ye,magFilter:ye,depthBuffer:!1,format:ro}),this.readTargetInternal=new Le(this.width,this.height,{minFilter:ye,magFilter:ye,depthBuffer:!1,format:ro}),this.outputTargetInternal=new Le(this.width,this.height,{minFilter:ye,magFilter:ye,depthBuffer:!1}),this.accumulationRenderTarget=new Le(this.width,this.height,{minFilter:ye,magFilter:ye,depthBuffer:!1,format:ro,type:no,stencilBuffer:!1,depthBuffer:!1,alpha:!0}),this.accumulationQuad=new Po(new He({uniforms:{frame:{value:0},tDiffuse:{value:null}},transparent:!0,opacity:1,vertexShader:`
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
                `})),this.bluenoise=new Va(Y5,128,128),this.bluenoise.colorSpace=Ur,this.bluenoise.wrapS=qa,this.bluenoise.wrapT=qa,this.bluenoise.minFilter=Je,this.bluenoise.magFilter=Je,this.bluenoise.needsUpdate=!0,this.lastTime=0,this.timeRollingAverage=.99,this.needsDepthTexture=!0,this.needsSwap=!0,this._r=new X,this._c=new Ke}configureDepthDownsample(){const t={...V5};this.configuration.depthBufferType===et.Reverse&&(t.fragmentShader=`#define REVERSEDEPTH
`+t.fragmentShader),this.depthDownsampleQuad?.dispose(),this.depthDownsampleQuad=new Po(new He(t))}configureHalfResTargets(){this.firstFrame(),this.configuration.halfRes?(this.depthDownsampleTarget=new X5(Math.floor(this.width/2),Math.floor(this.height/2),2),this.depthDownsampleTarget.textures[0].format=Za,this.depthDownsampleTarget.textures[0].type=Ho,this.depthDownsampleTarget.textures[0].minFilter=Je,this.depthDownsampleTarget.textures[0].magFilter=Je,this.depthDownsampleTarget.textures[0].depthBuffer=!1,this.depthDownsampleTarget.textures[1].format=ro,this.depthDownsampleTarget.textures[1].type=no,this.depthDownsampleTarget.textures[1].minFilter=Je,this.depthDownsampleTarget.textures[1].magFilter=Je,this.depthDownsampleTarget.textures[1].depthBuffer=!1,this.configureDepthDownsample()):(this.depthDownsampleTarget&&(this.depthDownsampleTarget.dispose(),this.depthDownsampleTarget=null),this.depthDownsampleQuad&&(this.depthDownsampleQuad.dispose(),this.depthDownsampleQuad=null))}detectTransparency(){if(this.autoDetectTransparency){let t=!1;this.scene.traverse(o=>{o.material&&o.material.transparent&&(t=!0)}),t&&(this.configuration.transparencyAware=!0)}}configureTransparencyTarget(){this.configuration.transparencyAware?(this.transparencyRenderTargetDWFalse=new Le(this.width,this.height,{minFilter:ye,magFilter:Je,type:no,format:ro}),this.transparencyRenderTargetDWTrue=new Le(this.width,this.height,{minFilter:ye,magFilter:Je,type:no,format:ro}),this.transparencyRenderTargetDWTrue.depthTexture=new cs(this.width,this.height,Hl),this.depthCopyPass=new Po(new He({uniforms:{depthTexture:{value:this.depthTexture},reverseDepthBuffer:{value:this.configuration.depthBufferType===et.Reverse}},vertexShader:`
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
            `}))):(this.transparencyRenderTargetDWFalse&&(this.transparencyRenderTargetDWFalse.dispose(),this.transparencyRenderTargetDWFalse=null),this.transparencyRenderTargetDWTrue&&(this.transparencyRenderTargetDWTrue.dispose(),this.transparencyRenderTargetDWTrue=null),this.depthCopyPass&&(this.depthCopyPass.dispose(),this.depthCopyPass=null))}renderTransparency(t){const o=this.scene.background,a=t.getClearColor(new Ke),r=t.getClearAlpha(),s=new Map,n=t.autoClearDepth;this.scene.traverse(i=>{s.set(i,i.visible)}),this.scene.background=null,t.autoClearDepth=!1,t.setClearColor(new Ke(0,0,0),0),this.depthCopyPass.material.uniforms.depthTexture.value=this.depthTexture,this.depthCopyPass.material.uniforms.reverseDepthBuffer.value=this.configuration.depthBufferType===et.Reverse,t.setRenderTarget(this.transparencyRenderTargetDWFalse),this.scene.traverse(i=>{i.material&&(i.visible=s.get(i)&&(i.material.transparent&&!i.material.depthWrite&&!i.userData.treatAsOpaque||!!i.userData.cannotReceiveAO))}),t.clear(!0,!0,!0),this.depthCopyPass.render(t),t.render(this.scene,this.camera),t.setRenderTarget(this.transparencyRenderTargetDWTrue),this.scene.traverse(i=>{i.material&&(i.visible=s.get(i)&&i.material.transparent&&i.material.depthWrite&&!i.userData.treatAsOpaque)}),t.clear(!0,!0,!0),this.depthCopyPass.render(t),t.render(this.scene,this.camera),this.scene.traverse(i=>{i.visible=s.get(i)}),t.setClearColor(a,r),this.scene.background=o,t.autoClearDepth=n}configureSampleDependentPasses(){this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)}configureAOPass(t=et.Default,o=!1){this.firstFrame(),this.samples=this.generateHemisphereSamples(this.configuration.aoSamples);const a={...T5};a.fragmentShader=a.fragmentShader.replace("16",this.configuration.aoSamples).replace("16.0",this.configuration.aoSamples+".0"),t===et.Log?a.fragmentShader=`#define LOGDEPTH
`+a.fragmentShader:t===et.Reverse&&(a.fragmentShader=`#define REVERSEDEPTH
`+a.fragmentShader),o&&(a.fragmentShader=`#define ORTHO
`+a.fragmentShader),this.configuration.halfRes&&(a.fragmentShader=`#define HALFRES
`+a.fragmentShader),this.depthMipsSupported&&(a.fragmentShader=`#define DEPTH_MIP
`+a.fragmentShader),this.effectShaderQuad?(this.effectShaderQuad.material.dispose(),this.effectShaderQuad.material=new He(a)):this.effectShaderQuad=new Po(new He(a))}configureDenoisePass(t=et.Default,o=!1){this.firstFrame(),this.samplesDenoise=this.generateDenoiseSamples(this.configuration.denoiseSamples,11);const a={...B5};a.fragmentShader=a.fragmentShader.replace("__N8AO_DENOISE_SAMPLES__",this.configuration.denoiseSamples);const r=this.configuration.neuralDenoise?P5(this.configuration.aoSamples,this.configuration.denoiseSamples,this.configuration.halfRes):null;t===et.Log?a.fragmentShader=`#define LOGDEPTH
`+a.fragmentShader:t===et.Reverse&&(a.fragmentShader=`#define REVERSEDEPTH
`+a.fragmentShader),o&&(a.fragmentShader=`#define ORTHO
`+a.fragmentShader),this.standardDenoiseMaterial&&this.standardDenoiseMaterial.dispose(),this.neuralDenoiseMaterial&&this.neuralDenoiseMaterial.dispose(),this.standardDenoiseMaterial=new He({...a,fragmentShader:a.fragmentShader.replace("__N8AO_NEURAL_DENOISE__","")}),this.neuralDenoiseMaterial=r?new He({...a,glslVersion:Ms,fragmentShader:`#define NEURAL_DENOISE
layout(location = 0) out highp vec4 neuralFragColor;
#define gl_FragColor neuralFragColor
`+a.fragmentShader.replace("__N8AO_NEURAL_DENOISE__",r)}):null,this.poissonBlurQuad?this.poissonBlurQuad.material=this.standardDenoiseMaterial:this.poissonBlurQuad=new Po(this.standardDenoiseMaterial)}shouldUseNeuralDenoise(){return!!this.configuration.neuralDenoise&&this.neuralDenoiseMaterial!==null}get effectiveConfiguration(){return H5(this)}configureEffectCompositer(t=et.Default,o=!1){this.firstFrame();const a={...E5};t===et.Log?a.fragmentShader=`#define LOGDEPTH
`+a.fragmentShader:t===et.Reverse&&(a.fragmentShader=`#define REVERSEDEPTH
`+a.fragmentShader),o&&(a.fragmentShader=`#define ORTHO
`+a.fragmentShader),this.configuration.halfRes&&(a.fragmentShader=`#define HALFRES
`+a.fragmentShader),this.standardCompositerMaterial?.dispose(),this.neuralCompositerMaterial?.dispose(),this.standardCompositerMaterial=new He({...a,fragmentShader:a.fragmentShader.replace("__N8AO_NEURAL_UPSAMPLE__","")}),this.neuralCompositerMaterial=this.configuration.halfRes?new He({...a,fragmentShader:`#define NEURAL_UPSAMPLE
`+a.fragmentShader.replace("__N8AO_NEURAL_UPSAMPLE__",Q5)}):null,this.effectCompositerQuad?this.effectCompositerQuad.material=this.standardCompositerMaterial:this.effectCompositerQuad=new Po(this.standardCompositerMaterial)}generateHemisphereSamples(t){const o=[];for(let a=0;a<t;a++){const r=2.399963*a,s=Math.sqrt(a+.5)/Math.sqrt(t),n=s*Math.cos(r),i=s*Math.sin(r),l=Math.sqrt(1-(n*n+i*i));o.push(new V(n,i,l))}return o}generateDenoiseSamples(t,o){const a=2*Math.PI*o/t,r=1/t,s=r,n=[];let i=r,l=0;for(let c=0;c<t;c++)n.push(new X(Math.cos(l),Math.sin(l)).multiplyScalar(Math.pow(i,.75))),i+=s,l+=a;return n}setSize(t,o){this.firstFrame(),this.width=Math.floor(t),this.height=Math.floor(o);const a=this.configuration.halfRes?Math.floor(this.width/2):this.width,r=this.configuration.halfRes?Math.floor(this.height/2):this.height;this.writeTargetInternal.setSize(a,r),this.readTargetInternal.setSize(a,r),this.accumulationRenderTarget.setSize(a,r),this.configuration.halfRes&&this.depthDownsampleTarget.setSize(a,r),this.configuration.transparencyAware&&(this.transparencyRenderTargetDWFalse.setSize(this.width,this.height),this.transparencyRenderTargetDWTrue.setSize(this.width,this.height)),this.outputTargetInternal.setSize(this.width,this.height)}setDepthTexture(t){this.depthTexture=t}firstFrame(){this.needsFrame=!0}render(t,o,a){const r=t.xr.enabled;t.xr.enabled=!1;const n=t.capabilities.reversedDepthBuffer===!0||t.capabilities.reverseDepthBuffer===!0?et.Reverse:t.capabilities.logarithmicDepthBuffer?et.Log:et.Default;this.configuration.depthBufferType!==n&&(this.configuration.depthBufferType=n,this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureEffectCompositer(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configuration.halfRes&&this.configureDepthDownsample());const i=t.extensions.has("EXT_color_buffer_float");this.depthMipsSupported!==i&&(this.depthMipsSupported=i,this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)),this.detectTransparency(),(o.texture.type!==this.outputTargetInternal.texture.type||o.texture.format!==this.outputTargetInternal.texture.format)&&(this.outputTargetInternal.texture.type=o.texture.type,this.outputTargetInternal.texture.format=o.texture.format,this.outputTargetInternal.texture.needsUpdate=!0),this.camera.updateMatrixWorld(),this.lastViewMatrix.equals(this.camera.matrixWorldInverse)&&this.lastProjectionMatrix.equals(this.camera.projectionMatrix)&&this.configuration.accumulate&&!this.needsFrame?this.frame++:(this.configuration.accumulate&&(t.setRenderTarget(this.accumulationRenderTarget),t.clear(!0,!0,!0)),this.frame=0,this.needsFrame=!1),this.lastViewMatrix.copy(this.camera.matrixWorldInverse),this.lastProjectionMatrix.copy(this.camera.projectionMatrix);let l,c,f;this.debugMode&&(l=t.getContext(),c=l.getExtension("EXT_disjoint_timer_query_webgl2"),c===null&&(console.error("EXT_disjoint_timer_query_webgl2 not available, disabling debug mode."),this.debugMode=!1)),this.debugMode&&(f=l.createQuery(),l.beginQuery(c.TIME_ELAPSED_EXT,f)),this.configuration.transparencyAware&&this.renderTransparency(t),this._r.set(this.width,this.height);let d=this.configuration.aoRadius;if(this.configuration.halfRes&&this.configuration.screenSpaceRadius&&(d*=.5),this.frame<1024/this.configuration.aoSamples){if(this.configuration.halfRes&&(t.setRenderTarget(this.depthDownsampleTarget),this.depthDownsampleQuad.material.uniforms.sceneDepth.value=this.depthTexture,this.depthDownsampleQuad.material.uniforms.resolution.value=this._r,this.depthDownsampleQuad.material.uniforms.near.value=this.camera.near,this.depthDownsampleQuad.material.uniforms.far.value=this.camera.far,this.depthDownsampleQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.depthDownsampleQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.depthDownsampleQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.depthDownsampleQuad.material.uniforms.logDepth.value=this.configuration.depthBufferType===et.Log,this.depthDownsampleQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.depthDownsampleQuad.render(t)),this.depthMipsSupported){const u=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,p=this.configuration.halfRes?Math.floor(this._r.x/2):this._r.x,g=this.configuration.halfRes?Math.floor(this._r.y/2):this._r.y;this.depthMipAtlas.update(t,u,p,g),this.effectShaderQuad.material.uniforms.depthMipAtlas.value=this.depthMipAtlas.target.texture,this.effectShaderQuad.material.uniforms.depthMipLevels.value=this.depthMipAtlas.levels}this.effectShaderQuad.material.uniforms.sceneDiffuse.value=o.texture,this.effectShaderQuad.material.uniforms.sceneDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.effectShaderQuad.material.uniforms.sceneNormal.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[1]:null,this.effectShaderQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.effectShaderQuad.material.uniforms.viewMat.value=this.camera.matrixWorldInverse,this.effectShaderQuad.material.uniforms.projViewMat.value=this.camera.projectionMatrix.clone().multiply(this.camera.matrixWorldInverse.clone()),this.effectShaderQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.effectShaderQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.effectShaderQuad.material.uniforms.cameraPos.value=this.camera.getWorldPosition(new V),this.effectShaderQuad.material.uniforms.biasAdjustment.value=new X(this.configuration.biasOffset,this.configuration.biasMultiplier),this.effectShaderQuad.material.uniforms.resolution.value=this.configuration.halfRes?this._r.clone().multiplyScalar(.5).floor():this._r,this.effectShaderQuad.material.uniforms.time.value=performance.now()/1e3,this.effectShaderQuad.material.uniforms.samples.value=this.samples,this.effectShaderQuad.material.uniforms.bluenoise.value=this.bluenoise,this.effectShaderQuad.material.uniforms.radius.value=d,this.effectShaderQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.effectShaderQuad.material.uniforms.near.value=this.camera.near,this.effectShaderQuad.material.uniforms.far.value=this.camera.far,this.effectShaderQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.effectShaderQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,this.effectShaderQuad.material.uniforms.frame.value=this.frame,t.setRenderTarget(this.writeTargetInternal),this.effectShaderQuad.render(t);const h=this.shouldUseNeuralDenoise();for(let u=0;u<this.configuration.denoiseIterations;u++)[this.writeTargetInternal,this.readTargetInternal]=[this.readTargetInternal,this.writeTargetInternal],this.poissonBlurQuad.material=h&&u===1?this.neuralDenoiseMaterial:this.standardDenoiseMaterial,this.poissonBlurQuad.material.uniforms.tDiffuse.value=this.readTargetInternal.texture,this.poissonBlurQuad.material.uniforms.sceneDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.poissonBlurQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.poissonBlurQuad.material.uniforms.viewMat.value=this.camera.matrixWorldInverse,this.poissonBlurQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.poissonBlurQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.poissonBlurQuad.material.uniforms.cameraPos.value=this.camera.getWorldPosition(new V),this.poissonBlurQuad.material.uniforms.resolution.value=this.configuration.halfRes?this._r.clone().multiplyScalar(.5).floor():this._r,this.poissonBlurQuad.material.uniforms.time.value=performance.now()/1e3,this.poissonBlurQuad.material.uniforms.blueNoise.value=this.bluenoise,this.poissonBlurQuad.material.uniforms.radius.value=this.configuration.denoiseRadius*(this.configuration.halfRes&&!h?.5:1),this.poissonBlurQuad.material.uniforms.worldRadius.value=d,this.poissonBlurQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.poissonBlurQuad.material.uniforms.index.value=u,this.poissonBlurQuad.material.uniforms.poissonDisk.value=this.samplesDenoise,this.poissonBlurQuad.material.uniforms.near.value=this.camera.near,this.poissonBlurQuad.material.uniforms.far.value=this.camera.far,this.poissonBlurQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,t.setRenderTarget(this.writeTargetInternal),this.poissonBlurQuad.render(t);if(this.configuration.accumulate){t.setRenderTarget(this.accumulationRenderTarget);const u=t.autoClear;t.autoClear=!1,this.accumulationQuad.material.uniforms.tDiffuse.value=this.writeTargetInternal.texture,this.accumulationQuad.material.uniforms.frame.value=this.frame,this.accumulationQuad.render(t),t.autoClear=u}}this.effectCompositerQuad.material=this.neuralCompositerMaterial&&this.shouldUseNeuralDenoise()?this.neuralCompositerMaterial:this.standardCompositerMaterial,this.configuration.transparencyAware&&(this.effectCompositerQuad.material.uniforms.transparencyDWFalse.value=this.transparencyRenderTargetDWFalse.texture,this.effectCompositerQuad.material.uniforms.transparencyDWTrue.value=this.transparencyRenderTargetDWTrue.texture,this.effectCompositerQuad.material.uniforms.transparencyDWTrueDepth.value=this.transparencyRenderTargetDWTrue.depthTexture,this.effectCompositerQuad.material.uniforms.transparencyAware.value=!0),this.effectCompositerQuad.material.uniforms.sceneDiffuse.value=o.texture,this.effectCompositerQuad.material.uniforms.sceneDepth.value=this.depthTexture,this.effectCompositerQuad.material.uniforms.aoTones.value=this.configuration.aoTones,this.effectCompositerQuad.material.uniforms.near.value=this.camera.near,this.effectCompositerQuad.material.uniforms.far.value=this.camera.far,this.effectCompositerQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.effectCompositerQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.effectCompositerQuad.material.uniforms.downsampledDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.effectCompositerQuad.material.uniforms.resolution.value=this._r,this.effectCompositerQuad.material.uniforms.blueNoise.value=this.bluenoise,this.effectCompositerQuad.material.uniforms.intensity.value=this.configuration.intensity,this.effectCompositerQuad.material.uniforms.renderMode.value=this.configuration.renderMode,this.effectCompositerQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,this.effectCompositerQuad.material.uniforms.radius.value=d,this.effectCompositerQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.effectCompositerQuad.material.uniforms.gammaCorrection.value=this.autosetGamma?this.renderToScreen:this.configuration.gammaCorrection,this.effectCompositerQuad.material.uniforms.tDiffuse.value=this.configuration.accumulate?this.accumulationRenderTarget.texture:this.writeTargetInternal.texture,this.effectCompositerQuad.material.uniforms.color.value=this._c.copy(this.configuration.color).convertSRGBToLinear(),this.effectCompositerQuad.material.uniforms.colorMultiply.value=this.configuration.colorMultiply,this.effectCompositerQuad.material.uniforms.fog.value=!!this.scene.fog,this.scene.fog&&(this.scene.fog.isFog?(this.effectCompositerQuad.material.uniforms.fogExp.value=!1,this.effectCompositerQuad.material.uniforms.fogNear.value=this.scene.fog.near,this.effectCompositerQuad.material.uniforms.fogFar.value=this.scene.fog.far):this.scene.fog.isFogExp2?(this.effectCompositerQuad.material.uniforms.fogExp.value=!0,this.effectCompositerQuad.material.uniforms.fogDensity.value=this.scene.fog.density):console.error(`Unsupported fog type ${this.scene.fog.constructor.name} in SSAOPass.`)),t.setRenderTarget(this.outputTargetInternal),this.effectCompositerQuad.render(t),t.setRenderTarget(this.renderToScreen?null:a),this.copyQuad.material.uniforms.tDiffuse.value=this.outputTargetInternal.texture,this.copyQuad.render(t),this.debugMode&&(l.endQuery(c.TIME_ELAPSED_EXT),M1(f,l,this)),t.xr.enabled=r}enableDebugMode(){this.debugMode=!0}disableDebugMode(){this.debugMode=!1}setDisplayMode(t){this.configuration.renderMode=["Combined","AO","No AO","Split","Split AO"].indexOf(t)}setQualityMode(t){t==="Performance"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=8,this.configuration.denoiseSamples=4,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="Low"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=16,this.configuration.denoiseSamples=4,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="Medium"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=16,this.configuration.denoiseSamples=8,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="High"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=64,this.configuration.denoiseSamples=8,this.configuration.denoiseRadius=6,this.configuration.denoiseIterations=2):t==="Ultra"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=64,this.configuration.denoiseSamples=16,this.configuration.denoiseRadius=6,this.configuration.denoiseIterations=2):["Neural-Performance","Neural-Low","Neural-Medium","Neural-High"].includes(t)&&(this.configuration.neuralDenoise=!0,[this.configuration.aoSamples,this.configuration.denoiseSamples]={"Neural-Performance":[8,4],"Neural-Low":[16,4],"Neural-Medium":[16,8],"Neural-High":[16,16]}[t])}}const et={Default:1,Log:2,Reverse:3},Yi=.92,Js={default:105e-6,desert:4e-5,highdesert:4e-5,mountain:45e-6,california:8e-5,northwest:8e-5,plains:8e-5,southeast:12e-5,florida:11e-5};function J5(e,t,o){const a=r=>{if(!(!r?.isTexture||r.isRenderTargetTexture||r.isDepthTexture||o.has(r)||!r.source?.data)){o.add(r);try{e.initTexture(r)}catch{}}};t.traverse(r=>{for(const s of[r.material??[]].flat()){for(const n of Object.values(s))n?.isTexture&&a(n);for(const n of Object.values(e.properties.get(s).uniforms??{}))n?.value?.isTexture&&a(n.value)}})}function $4(e,t,o){const a=new wl({canvas:e,antialias:o.antialias,powerPreference:"high-performance"});a.setPixelRatio(Math.min(devicePixelRatio,o.ratio)),a.outputColorSpace=kt,e.style.background="#000",a.toneMapping=o.post?Kn:Ul,a.toneMappingExposure=Yi,a.shadowMap.enabled=!0,a.shadowMap.type=Gl,a.info.autoReset=!1;const r=new Uo;r.matrixAutoUpdate=!1,r.fog=new Wl("#ffffff",Js.default),r.fog.color.getRGB=function(f){return f.r=this.r,f.g=this.g,f.b=this.b,f};const s=new Qn(t.fov,1,.22,16e3);s.rotation.order="YXZ";let n=null,i=null;const l=new WeakSet;o.post&&(n=new vf(a,{frameBufferType:no,multisampling:4}),n.addPass(new t5(r,s)),i=new Z5(r,s,1,1),Object.assign(i.configuration,{aoRadius:2.2,distanceFalloff:.6,intensity:2.1,halfRes:!0,depthAwareUpsampling:!0,gammaCorrection:!1,screenSpaceRadius:!1}),i.setQualityMode("Medium"),n.addPass(i),n.addPass(new Ui(s,new v5({mode:ut.ACES_FILMIC}),new d5({preset:Ba.MEDIUM}))));function c(){const f=innerWidth,d=innerHeight;a.setSize(f,d,!1),n?.setSize(f,d,!1),s.aspect=f/d,s.updateProjectionMatrix()}return addEventListener("resize",c),c(),{renderer:a,scene:r,camera:s,light(f){r.environmentIntensity=.8,f.probe.intensity=.86*f.ambient,a.toneMappingExposure=Yi*f.exposure},air({biome:f}){r.fog.density=Js[f]??Js.default},addEffect(f){if(!n||!f)return null;const d=new Ui(s,f);return n.addPass(d,n.passes.length-1),d},apply(f,d){f==="fov"&&(s.fov=d,s.updateProjectionMatrix())},warm(){const f=a.getRenderTarget();n&&a.setRenderTarget(n.inputBuffer);const d=a.compileAsync(r,s);return a.setRenderTarget(f),d.then(h=>(J5(a,r,l),h))},compileOnly(f,d,h){const u=a.getRenderTarget();n&&a.setRenderTarget(n.inputBuffer);try{return a.compile(f,d,h)}finally{a.setRenderTarget(u)}},render(){a.info.reset(),n?n.render():a.render(r,s)}}}function ep(e,t){const o=new Te,a=(s,n)=>o.setAttribute(s,new de(new Float32Array(3*n),n));a("position",3),a("normal",3),a("uv",2),a("color",3),o.setIndex([0,1,2]),o.boundingSphere=new ca(new V,0);const r=new Lo;r.name="specks";for(const{material:s,cast:n=!0}of t){const i=new Ve(o,s);Object.assign(i,{castShadow:n,receiveShadow:!0,frustumCulled:!1,matrixAutoUpdate:!1}),r.add(i)}return r.visible=!1,e.add(r),r}const _5=e=>[[e.material].flat().map(t=>t.uuid).join(),e.castShadow,e.receiveShadow,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.customDepthMaterial?.uuid,e.geometry.attributes.color?.itemSize,e.geometry.isInstancedBufferGeometry].join("|");function Ki(e){let t;if(e.isSkinnedMesh)t=new Ql(e.geometry,e.material),t.bind(e.skeleton,e.bindMatrix);else if(e.isInstancedMesh)t=new qn(e.geometry,e.material,0),t.instanceMatrix=e.instanceMatrix,t.instanceColor=e.instanceColor,t.count=1;else if(e.isMesh)t=new Ve(e.geometry,e.material);else if(e.isLineSegments)t=new Vl(e.geometry,e.material);else if(e.isPoints)t=new jl(e.geometry,e.material);else return null;return Object.assign(t,{castShadow:e.castShadow,receiveShadow:e.receiveShadow,customDepthMaterial:e.customDepthMaterial,frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:e.renderOrder}),t}function tp(e,t){const o=new Set,a=new Lo,r=[],s=[];e.traverse(c=>{if(!c.material||!c.geometry?.attributes?.position)return;const f=_5(c);if(o.has(f))return;o.add(f);const d=Ki(c);d&&s.push(d);const h=c.geometry;d&&h.isInstancedBufferGeometry&&h.instanceCount===0&&(r.push(h),h.instanceCount=1)});const n=s.filter(c=>c.isInstancedMesh),i=s.filter(c=>!c.isInstancedMesh),l=c=>c.filter(f=>f.castShadow);for(let c=0,f=l(n),d=l(i);c<Math.max(f.length,d.length);c++)for(const h of[f,d])h.length&&a.add(c<h.length?h[c]:Ki(h[c%h.length]));for(const c of s)c.parent||a.add(c);e.add(a);try{t()}finally{e.remove(a);for(const c of r)c.instanceCount=0;for(const c of a.children)c.isInstancedMesh&&(c.instanceMatrix=c.instanceColor=null)}return o.size}const Rn=new Set,In=new Set,Ga=[],Fr=[],S1=new WeakMap,Wa=[],D1=e=>{const t=S1.get(e);return t&&t[0]===e.material&&t[1]===e.geometry&&t[2]===e.instanceColor},C1=e=>S1.set(e,[e.material,e.geometry,e.instanceColor]);let At=null,Xi=0,na=null,Zi=null,ma=null,Ji=0;const wo={queued:0,compiled:0,skipped:0,shadows:0,asked:0,ms:0,askMs:0},T1=e=>typeof location>"u"||new URLSearchParams(location.search).get(e)!=="0",$5=T1("read"),ed=T1("shade");function td(e,t){const o=e.geometry,a=Object.keys(o.attributes).sort().map(r=>r+o.attributes[r].itemSize+(o.attributes[r].normalized?"n":"")).join();return[t.type,t.customProgramCacheKey?.(),JSON.stringify(t.defines??{}),t.side,t.transparent,t.vertexColors,t.alphaTest>0,t.alphaToCoverage,t.forceSinglePass,t.flatShading,!!t.map,!!t.normalMap,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.isBatchedMesh,!!e.morphTargetInfluences,e.receiveShadow,a].join("|")}const E1={[Tr]:sa,[sa]:Tr,[Ce]:Ce},od=new Ps,B1=e=>e.displacementMap&&e.displacementScale!==0||e.alphaMap&&e.alphaTest>0||e.map&&e.alphaTest>0||e.alphaToCoverage===!0,_i=["side","alphaMap","alphaTest","map","displacementMap","displacementScale","displacementBias"],$i=new Map;function ad(e,t){const o=e.customDepthMaterial;return[o?o.uuid+"|"+(o.customProgramCacheKey?.()??""):B1(t)?"own":"plain",t.shadowSide??E1[t.side],t.alphaToCoverage?!0:t.alphaTest>0,!!t.map&&(t.alphaTest>0||t.alphaToCoverage),!!t.alphaMap,!!t.displacementMap,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.isBatchedMesh,!!e.morphTargetInfluences].join("|")}function rd(e){const{view:t,scene:o,camera:a}=At,r=t.renderer,s=r.getRenderTarget(),n=o.fog;Zi??=new Le(1,1),r.setRenderTarget(Zi),o.fog=null;try{for(const[i,l]of e){const c=i.customDepthMaterial??(B1(l)?$i.get(l)??$i.set(l,new Ps).get(l):od),f=_i.map(h=>c[h]);Object.assign(c,{side:l.shadowSide??E1[l.side],alphaMap:l.alphaMap,alphaTest:l.alphaToCoverage?.5:l.alphaTest,map:l.map,displacementMap:l.displacementMap,displacementScale:l.displacementScale,displacementBias:l.displacementBias});const d=Object.assign(Object.create(Object.getPrototypeOf(i)),i,{material:c});try{r.compile({traverse(h){h(d)},traverseVisible(){}},a,o)}finally{_i.forEach((h,u)=>{c[h]=f[u]})}wo.shadows++}}finally{r.setRenderTarget(s),o.fog=n}}function sd(){if(!Wa.length||!na)return;const e=At.view.renderer.getContext(),t=e.getSyncParameter(na,e.SYNC_STATUS)===e.SIGNALED;if(e.deleteSync(na),na=null,!t)return;const o=performance.now(),a=[];for(const r of Wa.splice(0))if(r.program)r.isReady()?(r.getUniforms(),r.getAttributes(),wo.asked++):a.push(r);else continue;Wa.push(...a),wo.askMs+=performance.now()-o}function op(e,t,o,a=null){if(At?.scene===t){At.camera=o;return}At={view:e,scene:t,camera:o,calm:a};const r=e.renderer.getContext(),s=t.onAfterRender;t.onAfterRender=function(...n){s.apply(this,n),Wa.length&&(na&&r.deleteSync(na),na=r.fenceSync(r.SYNC_GPU_COMMANDS_COMPLETE,0),r.flush())}}function nd(e,t=!0,o=!1){for(const a of e)a.traverse?.(r=>{(!t||!D1(r))&&(r.isMesh||r.isPoints||r.isLine)&&r.geometry?.attributes?.position&&(C1(r),(o?Fr:Ga).push(r),wo.queued++)})}nd.hurry=()=>{Ga.push(...Fr.splice(0))};function ap(e=performance.now()){if(!At)return;if(sd(),e-Xi>1e3){Xi=e;const l=performance.now(),c=[];At.scene.traverse(f=>{!D1(f)&&(f.isMesh||f.isPoints||f.isLine)&&(c.push(f),C1(f))}),Ga.push(...c),wo.ms+=performance.now()-l}let t=Ga,o=!1;if(!Ga.length){if(!Fr.length||At.calm&&!At.calm())return;if(ma)if(!ma.p.program||ma.p.isReady())Ji=e+(e-ma.t0)*.5,ma=null;else return;if(e<Ji)return;t=Fr,o=!0}const a=performance.now(),r=[],s=[];for(;t.length&&performance.now()-a<1.5&&!(o&&(r.length||s.length));){const l=o?t.shift():t.pop();if(!(!l.parent||!l.geometry?.attributes?.position))for(const c of[l.material].flat()){if(!c)continue;const f=td(l,c);if(Rn.has(f)?wo.skipped++:(Rn.add(f),r.push(l),wo.compiled++),ed&&l.castShadow&&c.visible!==!1){const d=ad(l,c);In.has(d)||(In.add(d),s.push([l,c]))}}}const n=At.view.renderer.info.programs,i=n.length;r.length&&At.view.compileOnly({traverse(l){r.forEach(l)},traverseVisible(){}},At.camera,At.scene),s.length&&rd(s),$5&&n.length>i&&Wa.push(...n.slice(i)),o&&n.length>i&&(ma={p:n[n.length-1],t0:e}),wo.ms+=performance.now()-a}const rp=()=>({...wo,waiting:Ga.length,slow:Fr.length,kinds:Rn.size,shadeKinds:In.size,unread:Wa.length}),R={steel:"#849196",galv:"#a7b0ae",edge:"#c7ccca",dark:"#344044",black:"#20282b",wood:"#866344",red:"#bf3028",yellow:"#e2ae2e",glass:"#98b8b7",lens:"#e9e6d5",concrete:"#a09e93",rubber:"#252728",iron:"#555550"};function ht(e,t,o=0){const a=e.index?e.toNonIndexed():e,r=a.attributes.position.count,s=new Ke(t),n=new Float32Array(3*r),i=new Float32Array(2*r);for(let l=0;l<r;l++)s.toArray(n,l*3),i.set([-1,o],l*2);return a.setAttribute("uv",new de(i,2)),a.setAttribute("color",new de(n,3)),a}function Qe(e,t=0,o=0,a=0,r=0,s=0,n=0){return e.applyMatrix4(new he().compose(new V(t,o,a),new Ya().setFromEuler(new Vn(r,s,n)),new V(1,1,1)))}const N=(e,t,o,a,r=0,s=0,n=0,i=0,l=0)=>Qe(ht(new Ka(e,t,o),a,l),r,s,n,0,i),Ae=(e,t,o,a,r=0,s=0,n=0,i=8,l=0,c=!1)=>Qe(ht(new Ze(t,e,o,i,1,c),a,l),r,s+o/2,n);function De(e,t,o,a,r=6,s=o,n=!0,i=0){const l=new V(...e),c=new V(...t),f=c.clone().sub(l);return ht(new Ze(s,o,f.length(),r,1,n),a,i).applyQuaternion(new Ya().setFromUnitVectors(new V(0,1,0),f.normalize())).translate(...l.lerp(c,.5).toArray())}function $a(e,t,o,a=6,r=6){return ht(new _0(new $0(e.map(s=>new V(...s))),a,t,r),o)}function zs(e){const t=Jn(e.flat());return t.computeBoundingSphere(),t}function ct(e,t,o,a=0,r=0,s=0){const n=e.map(([f,d])=>new X(f,d));yn.isClockWise(n)&&n.reverse();const i=[],l=(f,d)=>i.push(n[f].x,n[f].y,d);for(const[f,d,h]of yn.triangulateShape(n,[]))l(f,t/2),l(d,t/2),l(h,t/2),l(h,-t/2),l(d,-t/2),l(f,-t/2);for(let f=0;f<n.length;f++){const d=(f+1)%n.length;l(f,-t/2),l(d,-t/2),l(d,t/2),l(f,-t/2),l(d,t/2),l(f,t/2)}const c=new Te;return c.setAttribute("position",new pe(i,3)),c.computeVertexNormals(),ht(c,o).translate(a,r,s)}function Dt(e,t,o){const a=e/2,r=t/2;return[[-a+o,-r],[a-o,-r],[a,-r+o],[a,r-o],[a-o,r],[-a+o,r],[-a,r-o],[-a,-r+o]]}function _e(e,t,o=8,a=0,r="both"){const s=[];for(let n=1;n<e.length;n++){const[i,l]=e[n-1],[c,f]=e[n],d=new Cr([new X(i,l),new X(c,f)],o);s.push(ht(d,t,a))}for(const[n,i]of[[0,Math.PI/2],[e.length-1,-Math.PI/2]]){if(r==="open"||r==="top"&&n===0)continue;const[l,c]=e[n];s.push(ht(new Go(l,o,i),t,a).rotateX(i).translate(0,c,0))}return zs(s)}const Kt=(e,t,o,a,r,s=10,n=0)=>ht(new Go(e,s),t,n).translate(o,a,r),Qa=4,R1=8,Mt={accessible:10,corral:11,menu:12,special:13,clearance:14,air:15};function id(e,t){t(Mt.accessible,()=>{e.fillStyle="#f2f1ec",e.fillRect(0,0,128,128),e.fillStyle="#14509c",e.fillRect(8,6,112,78),e.strokeStyle="#f6f6f4",e.lineWidth=6,e.beginPath(),e.arc(62,58,17,.4,Math.PI*1.75),e.stroke(),e.beginPath(),e.moveTo(60,26),e.lineTo(60,50),e.lineTo(80,50),e.lineTo(90,72),e.stroke(),e.fillStyle="#f6f6f4",e.beginPath(),e.arc(60,18,6,0,7),e.fill(),e.fillStyle="#12602f",e.textAlign="center",e.font="bold 17px Arial",e.fillText("RESERVED",64,104),e.fillText("PARKING",64,122)}),t(Mt.corral,()=>{e.fillStyle="#1d5fa8",e.fillRect(0,0,128,128),e.fillStyle="#f4f4f1",e.textAlign="center",e.font="bold 24px Arial",e.fillText("CART",64,52),e.fillText("RETURN",64,84)}),t(Mt.menu,()=>{e.fillStyle="#2a2220",e.fillRect(0,0,128,128),e.fillStyle="#e9d9b4",e.fillRect(4,4,120,16);const o=["#b5702f","#c99a4a","#8f4c2a","#d8b36a","#7f5a36","#c4542f"];for(let a=0;a<3;a++)for(let r=0;r<3;r++){const s=6+r*40,n=24+a*34;e.fillStyle="#f2e8d2",e.fillRect(s,n,36,30),e.fillStyle=o[(a*3+r)%6],e.beginPath(),e.ellipse(s+18,n+12,12,8,0,0,7),e.fill(),e.fillStyle="#5a4636",e.fillRect(s+4,n+22,20,2),e.fillRect(s+4,n+26,14,2),e.fillStyle="#a3341f",e.fillRect(s+27,n+23,6,5)}}),t(Mt.special,()=>{e.fillStyle="#c73a26",e.fillRect(0,0,128,128),e.fillStyle="#f4e3b8",e.beginPath(),e.ellipse(64,56,42,30,0,0,7),e.fill(),e.fillStyle="#9a5a2a",e.beginPath(),e.ellipse(64,54,28,18,0,0,7),e.fill(),e.fillStyle="#f7f1e4",e.textAlign="center",e.font="bold 20px Arial",e.fillText("ORDER HERE",64,112)}),t(Mt.clearance,()=>{e.fillStyle="#e8bd22",e.fillRect(0,0,128,128),e.fillStyle="#171717",e.fillRect(0,46,128,36),e.fillStyle="#f2c62c",e.textAlign="center",e.font="bold 17px Arial",e.fillText("CLEARANCE 9 FT",64,70);for(let o=-1;o<9;o++)for(const a of[0,82])e.fillStyle="#171717",e.beginPath(),e.moveTo(o*28,a+46),e.lineTo(o*28+14,a+46),e.lineTo(o*28+34,a),e.lineTo(o*28+20,a),e.fill()}),t(Mt.air,()=>{e.fillStyle="#b3202a",e.fillRect(0,0,128,128),e.fillStyle="#f4f2ec",e.textAlign="center",e.font="bold 46px Arial",e.fillText("AIR",64,58),e.font="bold 24px Arial",e.fillText("VACUUM",64,96)})}function ld(){const e=document.createElement("canvas");e.width=128*Qa,e.height=128*R1;const t=e.getContext("2d"),o=(c,f)=>{t.save(),t.translate(c%Qa*128,Math.floor(c/Qa)*128),t.beginPath(),t.rect(0,0,128,128),t.clip(),f(),t.restore()},a=c=>{t.fillStyle=c,t.fillRect(0,0,128,128)},r=(c,f,d,h=2)=>{t.beginPath(),c.forEach(([u,p])=>t.lineTo(u,p)),t.closePath(),t.fillStyle=f,t.fill(),d&&(t.strokeStyle=d,t.lineWidth=h,t.stroke())},s=(c,f,d,h="#202323",u=116,p=64)=>{t.textAlign="center",t.textBaseline="middle",t.fillStyle=h,t.font="bold "+d+"px Arial",t.fillText(c,p,f,u)},n=(c,f=3)=>{t.strokeStyle=c,t.lineWidth=f,t.strokeRect(5,5,118,118)};o(0,()=>{a("#b41f26"),r(Dt(.762,.762,.762/(2+Math.sqrt(2))).map(([c,f])=>[64+c*151,64-f*151]),"#bd242a","#fff6e8",3.5),s("STOP",66,46,"#fff8ed",104)}),[25,30,35,40,45,50,55,10,15,20,60,65,70,75,80,85].forEach((c,f)=>o(f<7?f+1:f+15,()=>{a("#f4f3ec"),n("#232629"),s("SPEED",24,24),s("LIMIT",48,24),s(String(c),91,65)})),o(8,()=>{a("#176244"),n("#edf2de",3)}),o(9,()=>{a("#164e88"),n("#f2f4ed"),s("BUS",28,31,"#fff"),t.fillStyle="#fff",t.fillRect(30,49,68,45),t.fillRect(35,91,10,11),t.fillRect(83,91,10,11),t.fillStyle="#164e88",t.fillRect(36,54,56,22),s("STOP",114,17,"#fff")}),id(t,o),o(16,()=>{a("#c62b30"),r([[10,8],[118,8],[64,115]],"#c62b30","#fffaeb",2),r([[19,19],[109,19],[64,99]],"#fff7e5"),s("YIELD",45,19,"#be242c",66)}),o(17,()=>{a("#edb52c"),r([[64,5],[123,64],[64,123],[5,64]],"#edb52c","#252a28",3),t.lineCap="round",t.strokeStyle="#232624",t.lineWidth=7;for(const c of[[[63,44],[56,61],[60,71],[51,84]],[[57,64],[68,72],[75,81]],[[62,48],[69,58],[78,61]],[[61,48],[51,55],[46,64]]])t.beginPath(),c.forEach(([f,d])=>t.lineTo(f,d)),t.stroke();t.beginPath(),t.arc(66,37,5,0,2*Math.PI),t.fillStyle="#232624",t.fill(),t.fillRect(45,90,38,3)}),o(18,()=>{a("#202425"),n("#f6f5e9",3),r([[10,30],[87,30],[87,12],[119,64],[87,116],[87,96],[10,96]],"#f5f5eb"),s("ONE WAY",66,39,"#202425",79,52)}),o(19,()=>{a("#f1f2e8"),n("#27644d"),s("2 HR",28,26,"#27644d"),s("PARKING",58,23,"#27644d"),s("8 AM Ã¢â‚¬â€œ 6 PM",94,14,"#27644d")}),o(20,()=>{a("#ebe6d5"),t.fillStyle="#245e62",t.fillRect(0,0,128,22),s("TRANSIT",12,13,"#fff"),t.strokeStyle="#cac5b6",t.lineWidth=2;for(let c=0;c<8;c++)t.beginPath(),t.moveTo(c*23,22),t.lineTo(c*23-45,128),t.stroke(),t.fillRect(0,38+c*14,128,1);for(const[c,f]of[["#bb563b",[[16,110],[35,82],[57,82],[94,32]]],["#3c7f94",[[10,64],[54,64],[87,96],[119,96]]]]){t.beginPath(),t.strokeStyle=c,t.lineWidth=4,f.forEach(([d,h])=>t.lineTo(d,h)),t.stroke();for(const[d,h]of f)t.fillStyle=c,t.beginPath(),t.arc(d,h,4,0,7),t.fill()}}),o(21,()=>{a("#202928"),t.fillStyle="#d18a46";const c=new Path2D;c.moveTo(48,93),c.lineTo(29,62),c.quadraticCurveTo(25,51,35,54),c.lineTo(46,67),c.lineTo(43,33),c.quadraticCurveTo(44,24,50,30),c.lineTo(54,55),c.lineTo(52,22),c.quadraticCurveTo(55,15,60,22),c.lineTo(62,54),c.lineTo(63,21),c.quadraticCurveTo(67,15,71,23),c.lineTo(71,55),c.lineTo(75,31),c.quadraticCurveTo(81,24,82,33),c.lineTo(80,71),c.lineTo(73,94),c.closePath(),t.fill(c)}),o(31,()=>{t.clearRect(0,0,128,128),t.fillStyle="#99a7a6";for(let c=0;c<128;c+=16)t.fillRect(c,0,3,128),t.fillRect(0,c,128,3);t.strokeStyle="#aab6b4",t.lineWidth=9,t.strokeRect(1,1,126,126)});const l=new o1(e);return l.colorSpace=kt,l.anisotropy=8,l.flipY=!1,l}const cd=(e,t)=>[[-e/2,-t/2],[e/2,-t/2],[e/2,t/2],[-e/2,t/2]],fd=Dt(.762,.762,.762/(2+Math.sqrt(2))),dd=[[0,-.539],[.539,0],[0,.539],[-.539,0]],hd=[[-.4572,.264],[.4572,.264],[0,-.528]];function er(e,t,o,a,r){const s=new e1(e.map(([d,h])=>new X(d,h))),n=ht(new ql(s),"#ffffff"),i=n.attributes.position,l=n.attributes.uv;n.computeBoundingBox();const{min:c,max:f}=n.boundingBox;for(let d=0;d<i.count;d++){const h=(i.getX(d)-c.x)/(f.x-c.x),u=(f.y-i.getY(d))/(f.y-c.y);l.setXY(d,(t%Qa+.009+.982*h)/Qa,(Math.floor(t/Qa)+.009+.982*u)/R1)}return n.translate(o,a,r)}const ra=(e,t,o,a,r,s)=>er(cd(e,t),o,a,r,s);function Pn(e,t=!1){const o=N(.05,e+.28,t?.05:.008,R.galv,0,(e-.28)/2,-.03),a=o.attributes.position,r=o.attributes.uv;for(let n=0;n<a.count;n++)r.setXY(n,-3+a.getX(n),a.getY(n));const s=t?[]:[-.022,.022].map(n=>N(.008,e+.28,.026,R.steel,n,(e-.28)/2,-.042));return zs([o,...s,N(.065,.28,.065,R.steel,0,-.095,-.03)]).translate(0,0,t?.003:.025)}function kn(e,t,o,a=0){const r=Dt(e,t,.018);return Qe(zs([ct(r,.021,R.edge),er(r,8,0,0,.011),er(r,8,0,0,.011).rotateY(Math.PI)]),0,o,0,0,a)}function ud(e){const t=(o,a,r,s,n,i=!1)=>e([Pn(s,i),ct(o,.012,R.galv,0,r,.005),er(o,a,0,r,.012)],n);return{"sign.stop":t(fd,0,2.2,2.46,150),"sign.bus":t(Dt(.4,.55,.026),9,2.25,2.43,130,!0),"sign.speed":t(Dt(.61,.762,.035),2,2.15,2.42,140),"sign.street":e([Pn(2.6,!0),kn(1.02,.18,2.7,Math.PI/2),kn(1.02,.18,2.9),N(.03,.05,.03,R.steel,0,2.8,0)],130),"sign.yield":t(hd,16,2.29,2.47,150),"sign.crossing":t(dd,17,2.26,2.56,150),"sign.oneway":t(Dt(.9144,.3048,.024),18,2.3,2.38,140,!0),"sign.parking":t(Dt(.305,.457,.02),19,2.15,2.3,120,!0)}}function Ns(e,t,o=!1){return[Ae(e*1.2,e*1.14,.37,R.concrete,0,-.29,0,8),N(e*1.72,.05,e*1.72,t,0,.103,0),...[-1,1].flatMap(a=>[-1,1].map(r=>o?Kt(.023,R.iron,0,0,0,6).rotateX(-Math.PI/2).translate(a*e*.68,.13,r*e*.68):Ae(.021,.021,.035,R.iron,a*e*.68,.125,r*e*.68,5))),_e([[e*.72,.126],[e*.69,.48],[e*.49,.56]],t,8),N(e*.64,.19,.022,R.steel,0,.31,e*.66)]}function I1(e,t,o){const a=_e([[.13,0],[.18,.046],[.12,.12]],R.steel,6,0,"top").scale(1,1,1.85),r=_e([[.075,-.065],[.14,0]],R.lens,6,0,"both").scale(1,1,1.55);return[a,r].map(s=>s.scale(o,o,o).translate(0,e,t))}function pd(e,t,o=1,a=!0){const r=_e([[.16,0],[.215,.045],[.21,.105],[.145,.17],[.05,.185]],R.steel,10).scale(.94,1,1.82),s=_e([[.065,-.075],[.135,-.048],[.152,.004]],R.lens,10,a?5:0).scale(.94,1,1.46);return[r,s].map(n=>n.scale(o,o,o).translate(0,e+.035,t))}function e0(e,t,o=!1){const a=e-.55,r=[...Ns(.235,R.galv),Ae(.114,.069,a-.43,R.galv,0,.48,0,10,0,!0),$a([[0,a-.03,0],[0,a+.19,.14],[0,e+.08,t*.61],[0,e+.09,t-.12]],.054,R.galv,5,7)];return o?[...r,ct(Dt(.38,.12,.034),.82,R.steel,0,e+.075,t),N(.31,.035,.62,R.lens,0,e+.002,t,0,5),...[-.19,0,.19].map(s=>N(.38,.021,.035,R.dark,0,e+.135,t+s))]:[...r,...pd(e,t)]}function gd(){return[...Ns(.16,R.dark),Ae(.073,.046,4.42,R.dark,0,.49,0,8,0,!0),_e([[.05,4.86],[.13,4.94],[.15,4.98]],R.dark,6),Ae(.123,.19,.36,R.lens,0,5.15-.18,0,6,5),...Array.from({length:6},(t,o)=>{const a=o*Math.PI/3,r=Math.sin(a),s=Math.cos(a);return De([r*.124,4.97,s*.124],[r*.19,5.33,s*.19],.014,R.dark,4)}),_e([[.219,5.328],[.228,5.356],[.083,5.495],[.035,5.51],[.016,5.56]],R.dark,6)]}function vd(){const e=[Ae(.31,.295,1.12,R.concrete,0,-.36,0,12),N(.28,.045,.28,R.steel,0,.783,0),N(.16,7.13,.16,R.dark,0,4.356,0),N(.077,.24,.013,R.steel,0,1.08,.081),N(1.63,.095,.093,R.dark,0,7.916,0)];for(const t of[-.78,.78])e.push(ct(Dt(.44,.15,.03),.55,R.dark,t,7.89,0),N(.36,.035,.45,R.lens,t,7.81,0,0,5),...[-.13,0,.13].map(o=>N(.39,.023,.025,R.steel,t,7.974,o)));return e}function md(){const e=[...Ns(.32,R.galv),Ae(.19,.116,15.25,R.galv,0,.47,0,10,0,!0),N(3.14,.13,.16,R.steel,0,15.64,0)];for(const t of[-1.21,-.61,0,.61,1.21])e.push(De([t,15.64,0],[t,15.81,.045],.046,R.iron,5),Qe(N(.52,.41,.18,R.dark),t,15.838,.114,.41,t*.1),Qe(N(.445,.325,.015,R.lens,0,0,.094,0,5),t,15.838,.114,.41,t*.1));return e}function xd(){const e=[[0,5.73,.101],[.13,5.944,.09],[.34,5.97,.078],[.68,6.01,.06],[1,5.98,.047]],t=new Ze(1,1,1,7,e.length-1,!0).rotateZ(Math.PI/2),o=t.attributes.position;for(let r=0;r<o.count;r++){const[s,n,i]=e[Math.round((.5-o.getX(r))*(e.length-1))];o.setXYZ(r,-s,n+o.getY(r)*i,o.getZ(r)*i)}t.computeVertexNormals();const a=ht(t,R.galv,9);return[...Ns(.29,R.galv,!0),Ae(.153,.095,5.66,R.galv,0,.47,0,10,0,!0),a,Ae(.13,.128,.25,R.steel,0,5.61,0,8),kn(1.05,.205,4.51).translate(-.52,0,.115),De([0,5.99,0],[0,6.74,.7],.046,R.galv,6),De([0,6.74,.7],[0,6.85,1.34],.04,R.galv,6),...I1(6.79,1.38,.79),N(.43,.45,.26,R.dark,.2,2.94,.13),ra(.355,.365,21,.2,2.94,.265),N(.43,.045,.18,R.black,.2,3.167,.31),N(.12,.23,.065,R.yellow,0,1.06,.15),Kt(.036,R.edge,0,1.045,.185),N(.4,.83,.27,R.steel,-.12,1.8,-.16),N(.35,.74,.02,R.galv,-.12,1.8,-.306)]}function bd(){const e=[ct(Dt(.635,1.345,.082),.026,"#353c3b",0,0,-.11),ct(Dt(.372,1.108,.053),.245,"#67552d"),De([0,.5,0],[0,.72,0],.047,R.steel,6),N(.15,.07,.14,R.galv,0,.696,0)];for(const[t,o]of[[.35,1],[0,2],[-.35,3]]){e.push(Kt(.162,R.black,0,t,.125,12),Kt(.14,"#252b2b",0,t,.135,14,o));const a=new Ze(.159,.164,1,7,1,!0,Math.PI*.37,Math.PI*1.26).rotateX(Math.PI/2),r=a.attributes.position;for(let i=0;i<r.count;i++)r.setZ(i,r.getZ(i)>0?.115+.18*(r.getY(i)/.164+1)*.5:0);a.computeVertexNormals();const s=ht(a,R.black),n=s.clone().scale(-1,1,1);e.push(s.translate(0,t,.131),n.translate(0,t,.131))}return e}function wd(){const e=[Ae(.174,.103,10.62,R.wood,0,-.52,0,9),N(2.52,.14,.145,"#806446",0,9.105,0),...[-1,1].map(t=>De([0,8.53,.04],[t*.83,9.1,.045],.022,R.steel,4)),_e([[.194,7.47],[.222,7.5],[.216,8.17],[.237,8.2],[.225,8.24]],"#9fa69d",7,0,"top").translate(.32,0,0),N(.18,.55,.1,R.steel,.15,7.87,0),Ae(.04,.032,.16,R.iron,.32,8.23,0,6),De([-.13,-.2,0],[-.13,7.52,0],.028,R.steel,5),De([0,8.7,0],[.1,-.17,-2.03],.011,R.steel,4),De([.072,2.18,-1.5],[.1,.14,-1.96],.025,"#c6a854",5),$a([[0,7.06,0],[-.25,7.32,0],[-.9,7.57,0],[-1.25,7.58,0]],.037,R.galv,4,5),...I1(7.52,0,.64).map(t=>t.rotateY(-Math.PI/2).translate(-1.31,0,0))];for(const t of[-1.1,-.45,.45,1.1])e.push(_e([[.044,9.17],[.067,9.215],[.041,9.242],[.051,9.266],[.037,9.303]],"#8a9c90",4,0,"top").translate(t,0,0));return e}function yd(){const e=[];for(const t of[-1,1])for(const o of[-1,1])e.push(N(.42,.56,.42,R.concrete,t*2.4,-.14,o*2.4),De([t*2.4,.08,o*2.4],[t*.34,27,o*.34],.11,R.galv,5));for(const[t,o]of[[.1,5],[5,10],[10,15],[15,20],[20,25]]){const a=2.4-2.06*t/27,r=2.4-2.06*o/27;for(const[s,n,i,l]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])e.push(De([s*a,t,n*a],[i*r,o,l*r],.068,R.galv,4))}for(const[t,o]of[[21,5.5],[25,4]]){e.push(N(o*2,.16,.2,R.galv,0,t,0));for(const a of[-1,1])e.push(De([a*.64,t-1.56,0],[a*o,t,0],.084,R.galv,4),Ae(.094,.08,.63,R.iron,a*(o-.12),t-.64,0,6))}return e}function Ad(e){return{"lamp.street":e(e0(8.75,2.2),420),"lamp.highway":e(e0(11.9,3,!0),520),"lamp.residential":e(gd(),260),"lamp.lot":e(vd(),380),"lamp.flood":e(md(),600),"signal.mast":e(xd(),420),"signal.head":e(bd(),420),"pole.utility":e(wd(),430),pylon:e(yd(),1200)}}function Md(){const e="#ad362b",t="#9d392d",o=[_e([[.147,-.18],[.147,.054],[.113,.074],[.106,.483],[.143,.505],[.143,.538],[.109,.563],[.085,.637],[.044,.661]],e,6,0,"top"),_e([[.034,.662],[.034,.709]],R.iron,5,0,"top")];for(const[a,r,s,n]of[[1,0,.058,.39],[-1,0,.058,.39],[0,1,.083,.335]]){const i=_e([[s*.84,.073],[s*1.08,.159],[s*1.08,.189]],t,5,0,"top"),l=_e([[s*.43,.188],[s*.43,.22]],R.iron,5,0,"top");for(const c of[i,l])o.push(Qe(c.rotateX(Math.PI/2).rotateY(Math.atan2(a,r)),0,n,0))}return o}function Sd(){const e=[];for(const t of[-.63,.63])e.push(N(.115,.19,.53,R.dark,t,-.062,-.045),De([t,.03,.13],[t,.44,.095],.034,R.dark,5),De([t,.035,-.24],[t,.9,-.345],.034,R.dark,5),N(.07,.055,.46,R.dark,t,.415,-.055),$a([[t,.39,.13],[t,.64,.13],[t,.65,-.15],[t,.63,-.3]],.023,R.dark,4,4));for(const[t,o]of[-.2,-.074,.052,.178].entries())e.push(N(1.65,.04,.114,t%2?"#855e40":"#98714e",0,.46,o));for(const[t,o]of[.625,.76,.895].entries())e.push(Qe(N(1.65,.111,.04,t===1?"#936949":"#866145"),0,o,-.278-(o-.62)*.16,-.16));return e}function Dd(){const e=[_e([[.244,-.14],[.258,.07],[.231,.1],[.261,.86],[.285,.879],[.282,.94],[.175,.975],[.16,.95],[.145,.85]],R.dark,8,0,"top"),Kt(.15,"#171d1d",0,0,0,8).rotateX(-Math.PI/2).translate(0,.887,0)];for(let t=0;t<8;t++){const o=t*Math.PI/4;e.push(N(.023,.68,.029,"#596361",Math.sin(o)*.253,.48,Math.cos(o)*.253,o))}return e}function Cd(){const e=[[-.113,0],[.113,0],[.113,.139],[.099,.184],[.063,.217],[0,.232],[-.063,.217],[-.099,.184],[-.113,.139]],t=ct(e,.48,"#414b4f",0,1.025,.052),o=ct(e.map(([s,n])=>[s*.94,n*.961]),.012,"#525d60",0,1.029,.299);function a(s,n){const i=s.attributes.uv;for(let l=0;l<i.count;l++)i.setX(l,n);return s}const r=[];for(const s of[-.065,.165]){const n=e.slice(2),i=new Do(1,1,n.length-1,1),l=i.attributes.position;for(let c=0;c<l.count;c++){const[f,d]=n[c%n.length];l.setXYZ(c,f*1.041,1.032+d,s+(c<n.length?.009:-.009))}i.computeVertexNormals(),r.push(a(ht(i,"#969f9e"),-9))}return[...r,a(N(.092,1.25,.092,R.wood,0,.403,-.069),-6),a(N(.115,.065,.49,R.wood,0,.997,.052),-6),a(De([0,.79,-.07],[0,.984,.176],.034,R.wood,4),-6),a(N(.198,.025,.017,R.black,0,1.241,.342),-8),a(Kt(.014,R.edge,.087,1.179,.342,6),-8),a(t,-7),a(o,-7),a(N(.069,.018,.024,R.edge,0,1.188,.312),-7),a(N(.012,.08,.018,"#ad4033",.119,1.151,.133),-10),a(N(.014,.034,.068,"#bf4132",.12,1.18,.155),-10)]}function Td(){const e=[];for(const o of[-1.6,1.6])for(const a of[-.6,.6])e.push(N(.16,.59,.16,R.steel,o,-.255,a),N(.066,2.41,.066,R.dark,o,1.226,a));for(const o of[-1.59,1.59])e.push(N(.021,.026,1.12,R.glass,o,2.21,0),N(.021,.035,1.12,R.glass,o,.31,0),N(.016,.045,1.12,"#a2bdba",o,1.36,0),N(.012,.017,1.12,R.glass,o,1.43,0));for(const o of[.31,1.36,1.43,2.21])e.push(N(3.13,o===1.36?.047:.027,.017,R.glass,0,o,-.6));e.push(N(.05,2.13,.05,R.dark,.51,1.25,-.6),N(.71,1.06,.09,R.steel,1.04,1.47,-.575),ra(.637,.97,20,1.04,1.47,-.527));for(const o of[-1.02,.26])e.push(N(.09,.71,.11,R.dark,o,.16,-.3),N(.1,.045,.44,R.dark,o,.44,-.3));for(const o of[-.44,-.295,-.15])e.push(N(2.12,.045,.125,"#a58a69",-.37,.49,o));e.push(N(2.12,.13,.04,"#9e8264",-.37,.79,-.5),...[-1.02,.26].map(o=>N(.048,.36,.05,R.dark,o,.63,-.512)));const t=[[-.8,0],[.8,0],[.8,.073],[.46,.153],[0,.184],[-.46,.153],[-.8,.073]];return e.push(Qe(ct(t,3.5,"#586666"),0,2.4,0,0,Math.PI/2),N(3.55,.067,.074,R.dark,0,2.426,.8),N(3.55,.067,.074,R.dark,0,2.426,-.8)),e}function Ed(){const e=[N(.44,.32,.46,R.concrete,0,-.1,0),N(.16,.78,.21,R.steel,0,.43,0),N(1.13,.87,.43,"#9d9d8b",0,1.17,0),N(1.19,.056,.48,"#777e71",0,1.631,0)];for(const t of[-.361,0,.361])for(const o of[.9,1.17,1.44])e.push(N(.349,.253,.014,"#b9b9a7",t,o,.219),Kt(.014,R.dark,t+.12,o,.229,5));return e}function Bd(){return[N(.42,.3,.36,R.iron,0,-.1,0),N(.355,.52,.32,"#a94f32",0,.31,0),N(.48,.54,.37,"#b15434",0,.82,0),Qe(N(.52,.048,.43,"#933d27"),0,1.106,0,-.07),N(.381,.386,.034,"#514c43",0,.847,.185),N(.313,.324,.013,"#d9d3b9",0,.847,.209),N(.26,.046,.008,R.iron,0,.951,.219),...[-.075,.065].map(e=>N(.113,.127,.009,"#8c9085",e,.831,.219)),N(.247,.027,.037,R.edge,0,.607,.202)]}function Rd(){return[ct([[-.19,.12],[.19,.12],[.24,.81],[-.24,.81]],.47,"#3d584c"),Qe(N(.51,.065,.53,"#374b42"),0,.83,0,-.05),N(.32,.035,.07,R.black,0,.811,-.27),...[-.195,.195].map(t=>De([t-.037,.115,-.165],[t+.037,.115,-.165],.115,R.rubber,9,.115,!1)),...[-.13,0,.13].map(t=>N(.015,.45,.018,"#50695a",t,.48,.239)),N(.34,.33,.085,"#384e43",0,-.02,.17)]}function Id(){return[Ae(.1,.09,.25,R.concrete,0,-.22,0,8),Ae(.052,.042,1.16,R.galv,0,.027,0,8),ct(Dt(.235,.38,.058),.166,R.dark,0,1.31,0),ct(Dt(.222,.16,.049),.177,R.steel,0,1.445,0),N(.143,.064,.012,"#9baea0",0,1.447,.093),N(.078,.012,.01,R.black,0,1.333,.086),Kt(.036,R.steel,.039,1.242,.087,8),N(.035,.012,.009,R.dark,.039,1.242,.09)]}function t0(e,t,o,a){const r=[N(e+.14,.34,o+.15,R.concrete,0,-.09,0),N(e,t,o,a,0,t/2+.065,0),N(e+.036,.042,o+.044,a,0,t+.082,0)];for(const s of[-1,1])r.push(N(e*.474,t*.9,.018,a,s*e*.243,t*.54,o/2+.01),N(.022,t*.105,.024,R.iron,s*e*.054,t*.54,o/2+.025));for(let s=0;s<4;s++)r.push(N(e*.27,.015,.023,R.iron,-e*.24,t*.32+s*.037,o/2+.025));return r}function Pd(){const e=[_e([[.45,-.22],[.45,.06],[.54,.51],[.56,.54],[.56,.6],[.485,.6],[.484,.526]],"#a79c89",8),Ae(.48,.48,.012,"#534d40",0,.522,0,8)];for(let t=0;t<7;t++){const o=t*2.4;e.push(Qe(ct([[-.027,0],[.029,0],[.047,.15],[0,.25]],.008,"#687551"),Math.sin(o)*.2,.53,Math.cos(o)*.2,.43,o))}return e}function kd(){const e=[];for(const t of[-1,1])e.push(N(1.28,.16,.095,R.iron,0,-.069,t*.59),N(.095,.16,1.09,R.iron,t*.59,-.069,0));for(const t of[-.46,-.32,-.18,0,.18,.32,.46])if(Math.abs(t)>.25)e.push(N(.075,.052,1.09,R.iron,t,-.014,0));else for(const o of[-.388,.388])e.push(N(.075,.052,.31,R.iron,t,-.014,o));return e}function Fd(e){const t=e(Td(),220),o=[ht(new Do(3.13,1.9),R.glass).translate(0,1.26,-.6)];for(const r of[-1.59,1.59])o.push(Qe(ht(new Do(1.13,1.9),R.glass),r,1.26,0,0,Math.PI/2));const a=e(o,220,!1,{},!0);return{hydrant:e(Md(),130),bench:e(Sd(),140),bin:e(Dd(),110),mailbox:e(Cd(),110),shelter:{...t,parts:[t,a]},bikerack:e([$a([[-.35,-.14,0],[-.35,.53,0],[-.31,.74,0],[-.18,.81,0],[.18,.81,0],[.31,.74,0],[.35,.53,0],[.35,-.14,0]],.035,R.steel,12,6),...[-.35,.35].map(r=>Ae(.092,.083,.17,R.galv,r,-.143,0,8))],90),"mailbox.cluster":e(Ed(),120),newspaper:e(Bd(),95),"bin.cart":e(Rd(),105),"parking.meter":e(Id(),115),planter:e(Pd(),120),"tree.grate":e(kd(),80,!1),"utility.cabinet":e(t0(.73,1.23,.46,"#a7ada7"),140),"utility.transformer":e([...t0(1.32,.97,1.04,"#647563"),...[-.31,-.19,-.07,.05,.17].map(r=>N(.068,.48,.043,"#586b57",.684,.41,r)),N(.11,.115,.051,R.iron,.046,.62,.554)],160),"utility.cover":e([Ae(.325,.325,.11,R.iron,0,-.105,0,16),Ae(.295,.291,.009,"#686960",0,.005,0,16),...[-.15,-.075,0,.075,.15].map(r=>N(.016,.004,.45-Math.abs(r)*.72,R.iron,r,.016,0))],80,!1)}}function Ld(e){const t=(i,l,c,f,d,h)=>[N(i+.055,l+.066,.115,R.dark,f,d,h-.059),ra(i,l,c,f,d,h)],o=[];for(const i of[-1.22,1.22])o.push(De([i,-.51,-2.39],[i,2.46,-2.39],.037,R.galv,4),Qe(ct([[-2.39,.951],[2.24,.951],[2.365,.826],[2.365,-.51],[2.435,-.51],[2.435,.85],[2.27,1.021],[-2.39,1.021]],.055,R.galv),i,0,0,0,-Math.PI/2),De([i,.47,-2.39],[i,.47,2.4],.027,R.galv,4));o.push(De([-1.22,.98,2.38],[1.22,.98,2.38],.035,R.galv,4),De([-1.22,2.46,-2.39],[1.22,2.46,-2.39],.035,R.galv,4),...t(1.5,.42,Mt.corral,0,2.23,-2.32),ra(1.5,.42,Mt.corral,0,0,0).rotateY(Math.PI).translate(0,2.23,-2.442));const a=-.4,r=.49,s=[[-.41,.94],[.38,.855],[.3,.58],[-.32,.58]];for(const i of[-1,1]){const l=a+i*r/2,c=er(s,31,0,0,0);o.push(Qe(c,l,0,0,0,-Math.PI/2),Qe(er(s.map(([d,h])=>[-d,h]),31,0,0,0),l,0,0,0,Math.PI/2));const f=[[-.42,.085],[.34,.085],[.34,.13],[-.33,.13],[-.175,.603],[-.228,.603]];o.push(Qe(ct(f,.033,R.steel),l,0,0,0,-Math.PI/2));for(const d of[-.39,.32])o.push(Qe(_e([[.078,0],[.078,.041]],R.rubber,5,0,"top"),l,.075,d,0,0,-i*Math.PI/2))}for(const[i,l,c]of[[-.41,.94,-.32],[.38,.855,.3]]){const f=ra(r,l-.58,31,0,0,0),d=f.attributes.position;for(let h=0;h<d.count;h++)d.getY(h)<0&&d.setZ(h,c-i);f.computeVertexNormals(),o.push(f.clone().scale(-1,1,1).translate(a,(l+.58)/2,i),f.translate(a,(l+.58)/2,i))}o.push(De([a-.28,.94,-.41],[a+.28,.94,-.41],.028,R.red,4,.028,!0));const n=Qe(ct([[-.115,-.23],[.115,-.23],[.115,.055],[.073,.145],[-.073,.145],[-.115,.055]],1.83,"#b5b2a6"),0,0,0,0,Math.PI/2);return{"lot.accessible":e([Pn(1.92,!0),N(.31,.46,.017,R.galv,0,1.75,.006),ra(.31,.46,Mt.accessible,0,1.75,.016),_e([[.094,-.22],[.094,.82],[.088,.866],[.051,.89]],R.yellow,8).translate(0,0,-.03)],120),"lot.stop":e([n,...[-.68,.68].map(i=>Ae(.019,.019,.009,R.iron,i,.145,0,6)),...[-.46,.46].map(i=>Qe(N(.24,.009,.057,"#d5ba71"),i,.103,.094,1.13))],95,!1),"lot.corral":e(o,170),"lot.menu":e([N(2.62,.42,.58,R.concrete,0,-.12,-.1),...[-.95,.95].map(i=>N(.13,1.05,.14,R.dark,i,.58,-.1)),...[-.88,0,.88].flatMap((i,l)=>t(.79,1.33,l===2?Mt.special:Mt.menu,i,1.66,.02)),N(2.76,.075,.46,R.dark,0,2.385,-.025),N(2.61,.091,.12,R.steel,0,1.18,-.164)],190),"lot.speaker":e([N(.49,.27,.43,R.concrete,0,-.075,0),N(.3,1.3,.23,R.dark,0,.71,0),Qe(N(.352,.052,.3,R.black),0,1.39,0,-.09),N(.24,.32,.018,"#606a6c",0,1.12,.122),...[0,1,2,3,4].map(i=>N(.177,.014,.013,R.black,0,1.03+i*.042,.137)),Kt(.03,R.edge,.072,.854,.118,8),N(.151,.08,.016,"#6f8a89",0,.723,.122)],120),"lot.clearance":e([Ae(.135,.13,.42,R.concrete,0,-.3,0),Ae(.082,.07,3,R.yellow,0,.095,0),De([0,3.02,0],[2.9,3.02,0],.055,R.yellow,8,.048,!1),De([0,2.64,0],[.57,3.02,0],.03,R.yellow,5),...[.7,2.2].map(i=>De([i,3,0],[i,2.82,0],.011,R.iron,4)),...t(2,.18,Mt.clearance,1.45,2.735,.042)],170),"lot.air":e([N(1.08,.39,.71,R.concrete,0,-.113,0),N(.6,1.32,.41,"#a3aba9",0,.756,0),N(.65,.106,.46,R.red,0,1.468,0),ra(.445,.4,Mt.air,0,1.19,.208),Kt(.082,R.edge,0,.802,.207,10),Kt(.062,"#344545",0,.802,.209,10),$a([[.29,.96,.08],[.48,.76,.17],[.47,.31,.2],[.34,.29,.2],[.31,.76,.16]],.024,R.black,7,5),$a([[-.29,1,.08],[-.47,.72,.18],[-.48,.27,.2],[-.35,.28,.2],[-.31,.72,.15]],.031,R.rubber,7,5)],130),"lot.bollard":e([Ae(.134,.127,.26,R.concrete,0,-.22,0,10),_e([[.086,.037],[.086,.98],[.077,1.026],[.04,1.049]],R.yellow,10),Ae(.087,.087,.055,"#eee2ac",0,.84,0,10,0,!0)],130)}}function sp(){const e=ld(),t=new Jt({vertexColors:!0,roughness:.55,metalness:.15});t.onBeforeCompile=s=>{s.uniforms.atlas={value:e},s.uniforms.clock=o,s.uniforms.uNight=Ne.uNight,s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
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
        }`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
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
        if (vSheet.x>=0. && vSheet.x<.5 && vSheet.y>.375 && vSheet.y<.5) totalEmissiveRadiance+=diffuseColor.rgb*(.06+uNight*.75);`)},t.customProgramCacheKey=()=>"props";const o={value:0},a=new Map;function r(s,n,i=!0,l={},c=!1){const f=c?"glass":n;if(!a.has(f)){const d=t.clone();d.onBeforeCompile=t.onBeforeCompile,d.customProgramCacheKey=t.customProgramCacheKey,c&&Object.assign(d,{transparent:!0,opacity:.23,depthWrite:!1,side:Ce,forceSinglePass:!0,roughness:.18,metalness:.03}),a.set(f,Wr(c?d:Zt(d,"thing"),n))}return{geometry:zs(s),material:a.get(f),range:n,castShadow:i,...l}}return{kinds:{...ud(r),...Ad(r),...Fd(r),...Ld(r),wire:r(Kr(),300,!1,{wire:!0}),"wire.contact":r(Kr([0],.06,.011),300,!1,{wire:!0}),"wire.trolley":r(Kr([-.3,.3],.06,.011),300,!1,{wire:!0}),"wire.span":r(Kr([0],.22,.009),300,!1,{wire:!0}),"pole.catenary":r(zd(),430)},clock:o}}function zd(){return[Ae(.13,.09,8.3,R.dark,0,0,0,8),Ae(.2,.2,.5,R.dark,0,0,0,8),Ae(.1,.06,.2,R.dark,0,8.3,0,6),N(.1,.1,.5,R.steel,0,7.35,.25)]}function Kr(e=[-1.1,-.45,1.1],t=.75,o=.014){const a=[];for(const r of e){const s=[];for(let n=0;n<=8;n++){const i=n/8;s.push([r,-t*4*i*(1-i),i])}for(let n=0;n<8;n++){const i=s[n],l=s[n+1],c=new Te;c.setAttribute("position",new de(new Float32Array([i[0],i[1]+o,i[2],i[0],i[1]-o,i[2],l[0],l[1]-o,l[2],i[0],i[1]+o,i[2],l[0],l[1]-o,l[2],l[0],l[1]+o,l[2],i[0],i[1]+o,i[2],l[0],l[1]-o,l[2],i[0],i[1]-o,i[2],i[0],i[1]+o,i[2],l[0],l[1]+o,l[2],l[0],l[1]-o,l[2]]),3)),c.setAttribute("normal",new de(new Float32Array(36).map((f,d)=>d%3===1?1:0),3)),a.push(ht(c,R.black))}}return a}const Nd=`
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
`,Od=`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
`,Hd=`vWPos=(modelMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*objectNormal);
vTone=color*color;
`;let ho=null;function Ud(){if(ho)return ho;const e=new Uint8Array(256*256);let t=2654435769;for(let o=0;o<e.length;o++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825)+1831565813|0,e[o]=(t^t>>>15)>>>0&255;return ho=new Va(e,256,256,Za),ho.wrapS=ho.wrapT=qa,ho.magFilter=ho.minFilter=ye,ho.needsUpdate=!0,ho}function Vo(e,{vertexPars:t="",vertexMain:o="",pars:a="",surface:r,afterLights:s="",options:n={},uniforms:i={}}){const l=new Jt({vertexColors:!0,roughness:1,metalness:0,...n});l.name=e,l.onBeforeCompile=f=>{Object.assign(f.uniforms,i,{uBldgNoise:{value:Ud()}}),f.vertexShader=f.vertexShader.replace("#include <common>",`#include <common>
`+Od+t).replace("#include <color_vertex>","").replace("#include <color_pars_vertex>","").replace("#include <begin_vertex>",`#include <begin_vertex>
`+Hd+o),f.fragmentShader=f.fragmentShader.replace("#include <color_pars_fragment>",`varying vec3 vWPos;
varying vec3 vWNrm;
varying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
${Nd}`).replace("#include <lights_pars_begin>",`#include <lights_pars_begin>
${a}`).replace("#include <color_fragment>",`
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
${s}`)},Zt(l,e==="roof"||e==="far"?"roof":/^(trim|detail|prop)/.test(e)?"thing":"wall");const c="bldg-"+e+"-7";return l.customProgramCacheKey=()=>c,l}const P1=`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`,Gd=`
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
`,Wd=`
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
`,Qd=e=>Vo("wall",{uniforms:e,vertexPars:`attribute vec2 aWall;
varying vec2 vWallA;
varying vec2 vUV2;
`,vertexMain:`vWallA=aWall;vUV2=uv;
`,pars:Gd,surface:Wd}),Vd=`
varying vec2 vUV2;
varying float vRoofA;
`,jd=`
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
`,qd=e=>Vo("roof",{uniforms:e,options:{side:Ce},vertexPars:`attribute float aRoof;
varying float vRoofA;
varying vec2 vUV2;
`,vertexMain:`vRoofA=aRoof;vUV2=uv;
`,pars:Vd,surface:jd}),k1=`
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
`,Yd=`
varying vec2 vUV2;
varying vec4 vOpen;
varying vec2 vCase;
float roomCoverage;
${P1}
${k1}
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
`,Kd=`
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
`,Xd=e=>Vo("opening",{uniforms:e,options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-5},vertexPars:`attribute vec4 aOpen;
attribute vec2 aCase;
varying vec4 vOpen;
varying vec2 vCase;
varying vec2 vUV2;
`,vertexMain:`vOpen=aOpen;vCase=aCase;vUV2=uv;
`,pars:Yd,surface:Kd,afterLights:`float sashCoverage=1.-roomCoverage;
reflectedLight.directDiffuse*=sashCoverage;reflectedLight.directSpecular*=sashCoverage;
reflectedLight.indirectDiffuse*=sashCoverage;reflectedLight.indirectSpecular*=sashCoverage;`}),Zd=`
varying vec2 vUV2;
varying vec4 vFac;
${P1}
`,Jd=`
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
`,_d=e=>Vo("facade",{uniforms:e,vertexPars:`attribute vec4 aFacade;
varying vec4 vFac;
varying vec2 vUV2;
`,vertexMain:`vFac=aFacade;vUV2=uv;
`,pars:Zd,surface:Jd}),$d=`
  {
    float k=1.-smoothstep(vTrim.y*.68,vTrim.y*.98,distance(vWPos,cameraPosition));
    if (k<1. && k<=bDither(gl_FragCoord.xy)) discard;
  }
`,eh=`
  if (code>7.5 && code<8.5) {                      // 13 cm apart, cut out of a panel
    float s=st.x/.13;
    if (bStripe(s,.375,.625,fwidth(s))<=bDither(gl_FragCoord.xy+17.)) discard;
    // A spindle has a light-facing edge and a narrow return toward the rail.
    float phase=fract(s),resolved=1.-smoothstep(.12,.48,fwidth(s));
    tone*=1.-resolved*.22*bBand(phase,.58,.625,fwidth(s));
    gNm.x=resolved*.28*(bBand(phase,.375,.41,fwidth(s))-bBand(phase,.59,.625,fwidth(s)));
    gRough=.6;
  } else
`,th=e=>`
{
  float code=floor(vTrim.x+.5);
  ${e?$d:""}
  vec2 st=vec2(dot(vWPos,gT),dot(vWPos,gB));
  float px=max(fwidth(st.x),fwidth(st.y));
  float tone=1.+(bNoise(st*.7)-.5)*.05;
  gRough=.6;
  ${e?eh:""}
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
`,F1=(e,t)=>o=>Vo(e,{uniforms:o,options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-5},vertexPars:`attribute vec2 aTrim;
varying vec2 vTrim;
`,vertexMain:`vTrim=aTrim;
`,surface:th(t),pars:`varying vec2 vTrim;
`+k1}),oh=F1("trim",!1),ah=F1("detail",!0);function o0(e,t,o){return Object.assign(Vo("prop-"+e,{uniforms:{...t,uFade:{value:o}},pars:`uniform float uFade;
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
}`}),{customProgramCacheKey:()=>"bldg-prop-7"})}function Xr(e){const t=e.onBeforeCompile,o=e.customProgramCacheKey.bind(e);return e.defaultAttributeValues={...e.defaultAttributeValues,aPorchBulb:[0,0,0]},e.customProgramCacheKey=()=>o()+"-porch",e.onBeforeCompile=(a,r)=>{t.call(e,a,r),a.vertexShader=`attribute vec3 aPorchBulb; varying vec3 vPorchBulb;
`+a.vertexShader,a.vertexShader=a.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vPorchBulb=aPorchBulb;`),a.fragmentShader=`varying vec3 vPorchBulb;
`+a.fragmentShader,a.fragmentShader=a.fragmentShader.replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
      if (uNight>.001 && any(notEqual(vPorchBulb,vec3(0.)))) {
        vec3 delta=vPorchBulb-vWPos;
        float r2=dot(delta,delta);
        float face=max(0.,dot(gN,delta)+.14)*inversesqrt(.14+r2);
        float pool=(1.-smoothstep(3.,10.,r2))*face/(.31+r2);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.66,.37)*(.68*uNight*pool);
      }`)},e}const rh=`
varying vec2 vUV2;
varying vec4 vFar;
`,sh=`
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
`,nh=e=>Vo("far",{uniforms:e,options:{side:Ce},vertexPars:`attribute vec4 aFar;
varying vec4 vFar;
varying vec2 vUV2;
`,vertexMain:`vFar=aFar;vUV2=uv;
`,pars:rh,surface:sh});function ih(){const e=document.createElement("canvas");e.width=it.columns*it.cell,e.height=it.rows*it.cell;const t=e.getContext("2d");t.fillStyle="#000",t.fillRect(0,0,e.width,e.height),t.textBaseline="alphabetic",t.textAlign="center",t.globalCompositeOperation="lighter";for(const[a,r]of[[700,"#f00"],[500,"#0f0"]])t.fillStyle=r,t.font=`${a} ${it.cell*.8}px Arial, Helvetica, sans-serif`,[...s1].forEach((s,n)=>{const i=(n%it.columns+.5)*it.cell,l=(Math.floor(n/it.columns)+.82)*it.cell;t.fillText(s,i,l,it.cell*.92)});const o=new o1(e);return o.colorSpace=Ur,o.anisotropy=8,o.generateMipmaps=!0,o.minFilter=ja,o}function lh(e){return Vo("sign",{uniforms:{...e,uGlyphs:{value:ih()}},options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-8},vertexPars:`varying vec2 vUV2;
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
}`})}function np({uniforms:e={}}={}){const t={uNight:e.uNight??Ne.uNight,uAnchor:Ir};return{bldgWall:Xr(Qd(t)),bldgRoof:qd(t),bldgOpening:Xr(Xd(t)),bldgFacade:_d(t),bldgTrim:Xr(oh(t)),bldgDetail:Xr(ah(t)),bldgSign:lh(t),bldgFar:nh(t),bldgPropFine:o0("fine",t,120),bldgPropLarge:o0("large",t,520)}}class $t{constructor(){this.p=[],this.n=[],this.c=[],this.i=[]}quad(t,o,a,r,s){const n=[o[0]-t[0],o[1]-t[1],o[2]-t[2]],i=[r[0]-t[0],r[1]-t[1],r[2]-t[2]],l=[n[1]*i[2]-n[2]*i[1],n[2]*i[0]-n[0]*i[2],n[0]*i[1]-n[1]*i[0]],c=Math.hypot(...l)||1,f=this.p.length/3;for(const d of[t,o,a,r])this.p.push(...d),this.n.push(l[0]/c,l[1]/c,l[2]/c),this.c.push(...s.map(h=>Math.sqrt(h)));this.i.push(f,f+1,f+2,f,f+2,f+3)}box(t,o,a,r,s,n,i,l=""){return l.includes("f")||this.quad([t,a,n],[o,a,n],[o,r,n],[t,r,n],i),l.includes("b")||this.quad([o,a,s],[t,a,s],[t,r,s],[o,r,s],i),l.includes("l")||this.quad([t,a,s],[t,a,n],[t,r,n],[t,r,s],i),l.includes("r")||this.quad([o,a,n],[o,a,s],[o,r,s],[o,r,n],i),l.includes("u")||this.quad([t,r,n],[o,r,n],[o,r,s],[t,r,s],i),l.includes("d")||this.quad([t,a,s],[o,a,s],[o,a,n],[t,a,n],i),this}tube(t,o,a,r,s,n,i,l,c=!0){for(let f=0;f<i;f++){const d=-f/i*Math.PI*2,h=-(f+1)/i*Math.PI*2,u=[Math.cos(d),Math.sin(d)],p=[Math.cos(h),Math.sin(h)];this.quad([t+u[0]*s,a,o+u[1]*s],[t+p[0]*s,a,o+p[1]*s],[t+p[0]*n,r,o+p[1]*n],[t+u[0]*n,r,o+u[1]*n],l)}return c&&this.disc(t,o,r,n,i,l),this}disc(t,o,a,r,s,n){for(let i=0;i<s;i+=2){const l=c=>[t+Math.cos(-c/s*Math.PI*2)*r,a,o+Math.sin(-c/s*Math.PI*2)*r];this.quad([t,a,o],l(i),l(i+1),l(i+2),n)}}build(){const t=new Te;return t.setAttribute("position",new pe(this.p,3)),t.setAttribute("normal",new pe(this.n,3)),t.setAttribute("color",new pe(this.c,3)),t.setIndex(this.i),t.computeBoundingSphere(),t}}const lt=e=>[e,e,e],ch=()=>{const e=new $t;e.box(-.45,.45,-.25,.06,-.45,.45,[.36,.35,.33]);const t=[.42,.42,.4],o=lt(.07);e.box(-.36,.36,.06,.82,-.36,.36,o,"ud");for(const[a,r]of[[-.36,-.36],[.36,-.36],[.36,.36],[-.36,.36]])e.box(a-.03,a+.03,.06,.84,r-.03,r+.03,t,"d");for(let a=0;a<9;a++){const r=.1+a*.08;e.box(-.375,.375,r,r+.03,-.375,.375,t,"ud")}e.box(-.39,.39,.8,.86,-.39,.39,t,"d"),e.disc(0,0,.865,.3,16,lt(.04)),e.disc(0,0,.87,.09,8,lt(.2));for(let a=0;a<4;a++){const r=a*.785;e.quad([Math.cos(r)*.31-Math.sin(r)*.01,.875,Math.sin(r)*.31+Math.cos(r)*.01],[Math.cos(r)*.31+Math.sin(r)*.01,.875,Math.sin(r)*.31-Math.cos(r)*.01],[-Math.cos(r)*.31+Math.sin(r)*.01,.875,-Math.sin(r)*.31-Math.cos(r)*.01],[-Math.cos(r)*.31-Math.sin(r)*.01,.875,-Math.sin(r)*.31+Math.cos(r)*.01],lt(.25))}return e.build()},fh=()=>{const e=new $t,t=[.46,.46,.43],o=[.3,.3,.29];e.box(-.5,.5,0,.14,-.5,.5,lt(.16),"d"),e.box(-.48,.48,.14,.92,-.48,.48,t,"d"),e.box(-.5,.5,.9,1,-.5,.5,o,"d"),e.box(-.485,-.12,.24,.8,-.489,.489,lt(.07),"udlr"),e.box(.06,.07,.2,.86,-.486,.486,o,"ud"),e.box(.46,.62,.3,.7,-.28,.28,o,"l");for(const a of[-.31,.2])e.tube(a,0,1,1.07,.2,.2,12,o,!1),e.disc(a,0,1.05,.19,12,lt(.03));return e.build()},dh=()=>{const e=new $t;return e.box(-.42,.42,0,.22,-.42,.42,lt(.3),"d"),e.tube(0,0,.22,.5,.26,.26,12,[.5,.5,.49],!1).tube(0,0,.5,.78,.26,.46,12,[.52,.52,.5],!1).tube(0,0,.78,.9,.46,.2,12,[.52,.52,.5]),e.build()},hh=()=>{const e=new $t;return e.tube(0,0,-.3,.36,.045,.045,8,lt(.12)),e.tube(0,0,-.06,.1,.15,.05,8,lt(.05),!1),e.build()},uh=()=>{const e=new $t;return e.box(-.2,.2,-.1,.14,-.2,.2,[1,1,1],"d"),e.box(-.24,.24,.12,.19,-.24,.24,[1,1,1],""),e.build()},ph=()=>{const e=new $t,t=lt(.03);e.box(-.06,.06,-.08,.12,0,.02,t,"b"),e.box(-.02,.02,.1,.13,.02,.13,t,""),e.box(-.065,.065,-.12,.08,.045,.17,[.95,.8,.5],"ud");for(const[o,a]of[[-.065,.045],[.065,.045],[-.065,.17],[.065,.17]])e.box(o-.008,o+.008,-.13,.1,a-.008,a+.008,t,"ud");return e.box(-.085,.085,.08,.1,.025,.19,t,""),e.box(-.05,.05,.1,.14,.06,.155,t,"d"),e.box(-.07,.07,-.14,-.12,.04,.175,t,""),e.build()},gh=()=>{const e=new $t,t=lt(.34);return e.box(-.16,.16,-.3,.24,0,.12,t,"b"),e.tube(0,0,0,0,.1,.1,3,t,!1),e.box(-.1,.1,-.02,.18,.12,.19,[.5,.52,.52],"b"),e.box(-.03,.03,.24,1.1,.02,.08,t,"bud"),e.box(-.02,.02,-1.5,-.3,.02,.06,t,"bud"),e.build()},vh=()=>{const e=new $t,t=lt(.05);return e.box(-.18,.18,-.06,.12,0,.16,t,"bd"),e.quad([-.15,-.06,.02],[.15,-.06,.02],[.15,-.02,.165],[-.15,-.02,.165],[.95,.82,.55]),e.build()},mh=()=>{const e=new $t,t=lt(.02);for(const o of[-1.62,1.35])e.box(o,o+.27,0,3.1,.02,.42,t,"b");e.box(-1.62,1.62,3.1,3.5,.02,.42,t,"b");for(const o of[-.95,.7])e.box(o,o+.25,-.42,-.05,.02,.17,t,"b");return e.build()},xh=()=>{const e=new $t,t=lt(.2);for(const o of[-.22,.2])e.box(o,o+.02,0,1,.1,.12,t,"ud");return e.build()},_s=e=>{const t=new $t,o=.022,a=lt(.035),r=12;for(let s=0;s<r;s++){const n=s/r,i=(s+1)/r,l=c=>-e*4*c*(1-c);t.quad([-o,l(n),n],[o,l(n),n],[o,l(i),i],[-o,l(i),i],a),t.quad([o,l(n),n],[-o,l(n),n],[-o,l(i),i],[o,l(i),i],a),t.quad([0,l(n)-o,n],[0,l(i)-o,i],[0,l(i)+o,i],[0,l(n)+o,n],a),t.quad([0,l(n)-o,n],[0,l(n)+o,n],[0,l(i)+o,i],[0,l(i)-o,i],a)}return t.build()};function bh(){const e=(t,o,a,r)=>({lods:[{distance:a,parts:[{geometry:t,material:o,castShadow:r}]}]});return{bldgCondenser:e(ch(),"bldgPropFine",120,!0),bldgPipe:e(hh(),"bldgPropFine",120,!1),bldgBoxVent:e(uh(),"bldgPropFine",120,!1),bldgLamp:e(ph(),"bldgPropFine",120,!1),bldgMeter:e(gh(),"bldgPropFine",120,!1),bldgWallPack:e(vh(),"bldgPropFine",120,!1),bldgDockGear:e(mh(),"bldgPropLarge",520,!1),bldgLadder:e(xh(),"bldgPropFine",120,!1),bldgRTU:e(fh(),"bldgPropLarge",520,!0),bldgFan:e(dh(),"bldgPropLarge",520,!0),bldgWireA:{...e(_s(2.2),"bldgPropLarge",520,!1),wire:!0},bldgWireB:{...e(_s(4.6),"bldgPropLarge",520,!1),wire:!0},bldgWireC:{...e(_s(8.5),"bldgPropLarge",520,!1),wire:!0}}}function ip(e){return Object.fromEntries(Object.entries(bh()).map(([t,{lods:[{distance:o,parts:[a]}],wire:r}])=>[t,{geometry:a.geometry,material:e[a.material],range:o,castShadow:a.castShadow,...r?{wire:r}:{}}]))}const Xo=1.2,wh={s:3,m:U},$s={s:6,m:Q},yh={s:6,m:U},a0={c:"#a9afb3",m:Q},Ah={slideBanked(e){const t=[];for(let o=0;o<=9;o++){const a=o/9,r=.24+.96*(1-a*a*(3-2*a)),s=.18*Math.sin(a*Math.PI*2);t.push([[s+.28,r+.19,2.45*a],[s+.19,r+.035,2.45*a],[s-.16,r,2.45*a],[s-.28,r+.16,2.45*a]])}e.sheet(t,.04,wh),e.post(0,-.08,1.25,.77,.047,a0,6),e.post(0,-.08,2.34,.33,.047,a0,6),e.bar([-.31,Xo+.06,.02],[-.31,Xo+.63,.02],.034,$s,6),e.bar([.31,Xo+.06,.02],[.31,Xo+.63,.02],.034,$s,6)},climbRungs(e){for(const t of[-.42,.42])e.bar([t,-.1,1.05],[t,Xo+.16,0],.038,$s,6);for(let t=1;t<=5;t++){const o=t/6;e.bar([-.42,o*Xo,1-o],[.42,o*Xo,1-o],.032,yh,6)}}},J={s:1,m:Q},Zo={s:2,m:$},tt={s:3,m:U},uo={s:4,m:U},Qt={s:5,m:U},ge={s:6,m:U},Be={s:6,m:Q},xo={c:"#a9afb3",m:Q},L1={c:"#878d91",m:Q},Ts={c:"#1b1c1e",m:ue},Jo={c:"#1f3a5c",m:ue},Mh={c:"#c9b58f",m:$},xa={c:"#8a6b48",m:Xe},Fn={c:"#a8a298",m:st},Z=1.2,Eo=.6,Fe=Math.PI*2,yt=(e,t,o,a=3)=>{const r=[];for(const[s,n,i]of[[e/2-o,t/2-o,0],[-e/2+o,t/2-o,1],[-e/2+o,-t/2+o,2],[e/2-o,-t/2+o,3]])for(let l=0;l<=a;l++){const c=(i+l/a)*Math.PI/2;r.push([s+Math.cos(c)*o,n+Math.sin(c)*o])}return r},ba=(e,t,o,a=12)=>Array.from({length:a},(r,s)=>[e+Math.cos(s/a*Fe)*o,t+Math.sin(s/a*Fe)*o]),vs=(e,t,o)=>e.map(([a,r])=>[a+t,r+o]);function en(e,t,o,a,r,s,n,{holes:i=[],r:l=.08,depth:c=.045,ry:f=0,frame:d=n}={}){e.plate(yt(t,o,l),c,a,r,s,n,{holes:i,ry:f});const h=yt(t-.05,o-.05,l),u=h.map(([p,g])=>f?[a+Math.sin(f)*0,r+g,s-p]:[a+p,r+g,s]);e.tube(u,.032,d,{n:5,steps:24,closed:!0})}const dr=(e,t,o,a,r=xo)=>e.post(t,o-.035,a,.07,.078,r,10),Sh={...Ah,posts(e){for(const t of[-Eo,Eo])for(const o of[-Eo,Eo])e.post(t,0,o,.985,.0635,J,10),e.post(t,.965,o,.02,.07,ge,10),e.add(e.place(hr(.07),t,.985,o),ge)},deck(e){e.plate(yt(1.22,1.22,.05,2),.05,0,-.03,0,Zo,{rx:-Math.PI/2});for(const t of[-1,1])e.box(1.1,.12,.05,0,-.085,t*.585,Zo),e.box(.05,.12,1.1,t*.585,-.085,0,Zo);for(let t=-4;t<=4;t++)for(const o of[-.27,.27])e.box(.46,.004,.034,o,-.003,t*.112,{c:"#26292c",m:ka});for(const t of[-Eo,Eo])for(const o of[-Eo,Eo])dr(e,t,-.07,o,Zo)},rail(e){e.bar([-.56,.98,0],[.56,.98,0],.03,J,8),e.bar([-.56,.1,0],[.56,.1,0],.03,J,8);for(let t=-4;t<=4;t++)e.bar([t*.115,.1,0],[t*.115,.98,0],.0155,J,6);for(const t of[-1,1])for(const o of[.1,.98])dr(e,t*.6,o,0)},panel(e){const t=Array.from({length:10},(o,a)=>{const r=a/10*Fe+Math.PI/2,s=a%2?.085:.19;return[-.26+Math.cos(r)*s,.06+Math.sin(r)*s]});en(e,1.06,.92,0,.53,0,Qt,{holes:[ba(.24,.08,.19,16),t]}),e.add(e.place(new la(.2,14,8,0,Fe,0,Math.PI/2),.24,.61,0,Math.PI/2),{c:"#93a7ad",m:U}),e.plate(Array.from({length:16},(o,a)=>{const r=a/16*Fe,s=a%2?.085:.11;return[Math.cos(r)*s,Math.sin(r)*s]}),.05,-.02,.24,.02,ge),e.plate(Array.from({length:16},(o,a)=>{const r=a/16*Fe,s=a%2?.06:.08;return[Math.cos(r)*s,Math.sin(r)*s]}),.05,.15,.2,.02,tt);for(const o of[-1,1])for(const a of[.2,.86])dr(e,o*.6,a,0)},beadPanel(e){e.bar([-.56,.98,0],[.56,.98,0],.032,J,8),e.bar([-.56,.1,0],[.56,.1,0],.032,J,8);for(const t of[.3,.54,.78]){e.bar([-.56,t,0],[.56,t,0],.014,xo,6);for(let o=0;o<6;o++)e.add(e.place(new Ze(.075,.075,.1,10),-.44+o*.12+(o>2?.2:0),t,0,0,0,Math.PI/2),[ge,tt,Qt][(o+Math.round(t*10))%3])}for(const t of[-1,1])for(const o of[.1,.98])dr(e,t*.6,o,0)},arch(e){const t=[];for(let o=0;o<=8;o++){const a=o/8*Math.PI;t.push([Math.cos(a)*.43,.86+Math.sin(a)*.38,0])}e.tube([[.43,.02,0],...t,[-.43,.02,0]],.03,Be,{n:7,steps:20});for(const o of[-1,1])for(const a of[.15,.62])e.bar([o*.43,a,0],[o*.56,a,0],.022,Be,6)},roofPeak(e){const o=[[-.9,0,-.9],[.9,0,-.9],[.9,0,.9],[-.9,0,.9]];for(let a=0;a<4;a++){const r=o[a],s=o[(a+1)%4],n=[];for(let i=0;i<=5;i++){const l=i/5,c=.72*Math.pow(l,.78),f=[];for(let d=0;d<=4;d++){const h=d/4,u=.035*Math.sin(h*Math.PI)*(1-l);f.push([(r[0]+(s[0]-r[0])*h)*(1-l),c-u,(r[2]+(s[2]-r[2])*h)*(1-l)])}n.push(f)}e.sheet(n,.045,uo),e.bar(r,s,.036,uo,7),e.tube(n.map(i=>[i[0][0]*1.01,i[0][1]+.015,i[0][2]*1.01]),.03,ge,{n:6,steps:10})}e.lathe([[.16,.66],[.17,.7],[.09,.76],[.1,.84],[.05,.92],[0,.93]],ge,14);for(const a of[-1,1])e.bar([-.6,-.02,a*.6],[.6,-.02,a*.6],.032,J,7),e.bar([a*.6,-.02,-.6],[a*.6,-.02,.6],.032,J,7)},roofBarrel(e){const t=[];for(let o=0;o<=12;o++){const a=Math.PI*(o/12);t.push([.88,.44,0,-.44,-.88].map(r=>[r,Math.sin(a)*.56,Math.cos(a)*.84]))}e.sheet(t,.045,uo);for(const o of[-.88,-.3,.3,.88])e.tube(Array.from({length:11},(a,r)=>{const s=Math.PI*(r/10);return[o,Math.sin(s)*.58,Math.cos(s)*.86]}),.032,o*o>.5?ge:uo,{n:6,steps:18});for(const o of[-1,1])e.plate([[-.78,0],...Array.from({length:9},(a,r)=>{const s=Math.PI*(1-(r+1)/10);return[Math.cos(s)*.78,Math.sin(s)*.52]}),[.78,0]],.04,o*.74,0,0,Qt,{ry:Math.PI/2,holes:[ba(0,.24,.12,12)]});for(const o of[-1,1])e.bar([-.6,-.02,o*.6],[.6,-.02,o*.6],.032,J,7)},roofLeaf(e){const o=[];for(let a=0;a<=9;a++){const r=a/9*2-1,s=.92*Math.sqrt(Math.max(.02,1-r*r*.72));o.push([1,.5,0,-.5,-1].map(n=>[n*s,.28+.16*r-.1*n*n,r*1.02]))}e.sheet(o,.04,uo),e.tube(o.map(a=>[a[2][0],a[2][1]-.06,a[2][2]]),.04,J,{n:7,steps:12});for(const[a,r]of[[-.6,-.6],[.6,.6],[-.6,.6],[.6,-.6]])e.bar([a,-.02,r],[a*.12,.22+r*.12,r*.75],.03,J,6)},slideStraight(e){Zr(e,0),Jr(e,0,.58)},slideDouble(e){Zr(e,-.31),Zr(e,.31),Jr(e,0,1.1)},slideWave(e){Zr(e,0,[[0,Z],[.22,Z-.01],[.42,Z-.13],[.75,.86],[1,.8],[1.35,.58],[1.75,.31],[2.1,.27],[2.45,.25]]),Jr(e,0,.58)},slideSpiral(e){const t=[];for(let s=0;s<=30;s++){const n=s/30,i=-Math.PI/2+n*1.18*Fe,l=Z-.02-(Z-.36)*Math.min(1,n*1.04),c=[];for(const[f,d]of[[.74+.4,.27],[.74+.41,.2],[.74+.35,.05],[.74+.14,0],[.74-.14,0],[.74-.33,.05],[.74-.38,.18],[.74-.37,.23]])c.push([f*Math.cos(i),l+d,.97+f*Math.sin(i)*.98]);t.push(c)}e.sheet(t,.04,tt);for(const s of[[.74+.405,.27],[.74-.375,.23]])e.tube(t.map((n,i)=>{const l=i/30,c=-Math.PI/2+l*1.18*Fe,f=Z-.02-(Z-.36)*Math.min(1,l*1.04);return[s[0]*Math.cos(c),f+s[1],.97+s[0]*Math.sin(c)*.98]}),.03,tt,{n:6,steps:40});e.post(0,0,.97,Z+.95,.0635,J,10),e.add(e.place(hr(.07),0,Z+.95,.97),ge);for(const s of[.2,.45,.7,.92]){const n=-Math.PI/2+s*1.18*Fe,i=Z-.08-(Z-.36)*s;e.bar([0,i,.97],[Math.cos(n)*.74,i,.97+Math.sin(n)*.74],.028,xo,6),dr(e,0,i,.97)}const r=-Math.PI/2+1.18*Fe;e.post(Math.cos(r)*(.74+.1),0,.97+Math.sin(r)*(.74+.1),.33,.05,J,8),Jr(e,0,.6)},slideTube(e){const t=(a,r,s,n,i=.4)=>Array.from({length:15},(l,c)=>{const f=-c/14*Fe;return[a+Math.cos(f)*i,r+Math.sin(f)*i*Math.cos(n),s+Math.sin(f)*i*Math.sin(n)]}),o=[[0,Z+.4,0,0],[0,Z+.38,.28,.15],[0,Z+.2,.62,.5],[0,.97,1.15,.62],[0,.64,1.75,.5],[0,.52,2.2,.12],[0,.52,2.55,0]];e.sheet(o.map(([a,r,s,n])=>t(a,r,s,n)),.035,tt);for(const a of[1,2,3,4,5]){const[,r,s,n]=o[a];e.add(e.place(new za(.43,.032,6,20),0,r,s,-n),ge)}e.add(e.place(new za(.43,.045,7,22),0,.52,2.55),tt),en(e,1.08,1,0,.58+Z-.06,-.02,Qt,{holes:[ba(0,0,.4,18)]}),e.post(0,0,1.5,.36,.055,J,8),e.post(0,0,2.3,.16,.05,J,8)},stairs(e){for(let t=0;t<5;t++)e.plate(yt(.94,.29,.03,1),.05,0,Z-.2-t*.2,.15+t*.26,Zo,{rx:-Math.PI/2}),e.box(.9,.15,.012,0,Z-.29-t*.2,.03+t*.26,{c:"#26292c",m:ka});for(const t of[-1,1]){e.beam([t*.48,Z-.12,.02],[t*.48,.1,1.4],.035,.2,J),e.tube([[t*.5,Z+.9,0],[t*.5,Z+.78,.14],[t*.5,1.02,1.26],[t*.5,.74,1.44],[t*.5,0,1.46]],.03,Be,{n:7,steps:16});for(const o of[.42,.9])e.bar([t*.5,Z+.05-o*.82,o],[t*.5,Z+.86-o*.82,o],.02,Be,6);e.bar([t*.5,Z+.42,.05],[t*.5,.48,1.44],.022,Be,6)}},climbWall(e){const t=[],o=(r,s)=>.035*Math.sin(r*9+s*5)+.03*Math.sin(s*11-r*4);for(let r=0;r<=8;r++){const s=r/8*1.3,n=s>1?.54-(s-1)*.35:.54;t.push([1,.5,0,-.5,-1].map(i=>[i*n,s*.945,.44-s*.343+(i*i<1?o(i,s):0)]))}e.sheet(t,.07,Qt),[[-.34,.2],[.06,.14],[.36,.3],[-.16,.42],[.2,.52],[-.38,.62],[.02,.72],[.38,.8],[-.2,.92],[.16,1.04]].forEach(([r,s],n)=>e.add(e.place(new Na(.075,0),r,s*.944,.44-s*.343+.05),[ge,uo,tt][n%3]));for(const r of[-1,1])e.tube([[r*.4,1.1,.1],[r*.4,1.5,.14],[r*.4,1.62,.02]],.026,Be,{n:6,steps:8})},climbNet(e){for(const o of[-1,1])e.tube([[o*.5,0,1.02],[o*.5,.6,.62],[o*.5,Z+.02,.06],[o*.5,Z+.7,0]],.045,J,{n:8,steps:14});const t=(o,a)=>[o,a*Z,1-.93*a];for(let o=1;o<=6;o++)e.bar(t(-.5,o/6.5),t(.5,o/6.5),.018,Jo,5);for(let o=-2;o<=2;o++)e.bar(t(o*.17,0),t(o*.17,1),.018,Jo,5);for(let o=1;o<=6;o++)for(let a=-2;a<=2;a++){const r=t(a*.17,o/6.5);e.ball(r[0],r[1],r[2],.03,{c:"#12161b",m:U},6,4)}},climbArch(e){const t=o=>[[o*.38,0,1.25],[o*.38,.7,1.12],[o*.38,1.12,.72],[o*.38,Z+.12,.3],[o*.38,Z+.02,.02]];for(const o of[-1,1])e.tube(t(o),.036,Be,{n:8,steps:18}),e.tube([[o*.42,.5,1.28],[o*.42,1.2,1.05],[o*.42,1.78,.4],[o*.42,1.9,.02]],.024,Be,{n:6,steps:12});for(const[o,a]of[[.22,1.22],[.46,1.17],[.7,1.1],[.92,.97],[1.1,.76],[1.22,.5],[1.28,.26]])e.bar([-.38,o,a],[.38,o,a],.028,Be,7)},podSteps(e){for(const[t,o,a]of[[.2,.25,1.55],[-.2,.5,1.15],[.18,.75,.75],[-.1,1,.36]])e.post(t,0,a,o-.06,.055,J,9),e.lathe([[.05,o-.09],[.2,o-.06],[.21,o-.02],[.17,o],[0,o]],ge,14,t,0,a);for(const t of[-1,1])e.tube([[t*.52,0,1.6],[t*.52,1,1.5],[t*.52,Z+.75,.5],[t*.52,Z+.7,0]],.03,Be,{n:7,steps:14})},firePole(e){e.bar([0,0,.6],[0,Z+1.12,.6],.03,xo,9,!0),e.tube([[0,Z+1.1,.6],[0,Z+1.05,.22],[0,Z+1,0]],.03,xo,{n:8,steps:9});const t=[];for(let o=0;o<=26;o++){const a=o/26*Fe*2.2;t.push([Math.cos(a)*.26,.15+o/26*(Z+.3),.6+Math.sin(a)*.26])}e.tube(t,.022,Be,{n:6,steps:46})},bridge(e){for(let t=0;t<8;t++){const o=-.525+t*.15,a=-.1*(1-(o/.6)**2);e.box(.9,.05,.125,0,a-.025,o,Zo)}for(const t of[-1,1]){const o=a=>.95-.1*(1-(a/.6)**2);e.tube([[t*.5,o(-.6),-.6],[t*.5,o(0),0],[t*.5,o(.6),.6]],.03,J,{n:7,steps:9}),e.tube([[t*.47,-.03,-.6],[t*.47,-.14,0],[t*.47,-.03,.6]],.026,J,{n:7,steps:9});for(let a=-4;a<=4;a++){const r=a*.13;e.bar([t*.48,-.1*(1-(r/.6)**2),r],[t*.5,o(r),r],.0145,J,5)}}},tunnel(e){const t=o=>Array.from({length:17},(a,r)=>{const s=-r/16*Fe;return[Math.cos(s)*.42,.46+Math.sin(s)*.42,o]});e.sheet([t(-.6),t(-.2),t(.2),t(.6)],.035,tt);for(const o of[-.58,0,.58])e.add(e.place(new za(.44,.032,6,22),0,.46,o),ge);for(const o of[-1,1])e.add(e.place(new Go(.14,14),o*.43,.5,-.3,0,o*Math.PI/2),{c:"#1c2226",m:ka});e.box(.5,.06,1.2,0,-.02,0,Zo)},monkeyBars(e){for(const t of[-1.5,1.5])for(const o of[-1,1])e.post(o*.5,0,t,2.28,.0635,J,10),e.add(e.place(hr(.07),o*.5,2.28,t),ge);for(const t of[-1.5,1.5])for(const o of[.35,.75,1.15])e.bar([-.5,o,t],[.5,o,t],.026,Be,7);for(const t of[-1,1])e.tube([[t*.5,2.12,-1.56],[t*.5,2.22,-.75],[t*.5,2.25,0],[t*.5,2.22,.75],[t*.5,2.12,1.56]],.036,Be,{n:8,steps:16});for(let t=-4;t<=4;t++)e.bar([-.5,2.25-.008*t*t,t*.3],[.5,2.25-.008*t*t,t*.3],.022,xo,7)},swingBay(e){r0(e,!1)},swingToddler(e){r0(e,!0)},basketSwing(e){for(const t of[-1,1])e.tube([[t*1.7,0,-1],[t*1.62,1.5,-.4],[t*1.5,2.5,0],[t*1.62,1.5,.4],[t*1.7,0,1]],.055,J,{n:8,steps:20});e.bar([-1.5,2.5,0],[1.5,2.5,0],.06,J,10,!0),e.torus(0,.55,.06,.56,.06,Ts,{n:7,m:26});for(let t=0;t<7;t++){const o=-.48+t*.16,a=Math.sqrt(.31-o*o);e.bar([o,.54,.06-a],[o,.54,.06+a],.011,Jo,4),e.bar([-a,.53,.06+o],[a,.53,.06+o],.011,Jo,4)}for(const[t,o]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.bar([t*.39,.58,.06+o*.39],[t*.62,2.44,0],.014,L1,5)},dome(e){const o=[0,.42,.78,1.12,1.42],a=[],r=(n,i,l,c)=>[1.75*Math.sin(n)*Math.cos((i+c)/l*Fe),Math.max(0,1.75*Math.cos(n)-.2),1.75*Math.sin(n)*Math.sin((i+c)/l*Fe)];o.forEach((n,i)=>{a.push(i===0?[[0,1.75-.2,0]]:Array.from({length:8},(l,c)=>r(n,c,8,i%2*.5)))});const s=(n,i)=>e.bar(n,i,.024,Be,6);for(let n=1;n<a.length;n++)for(let i=0;i<8;i++)n<a.length-1&&s(a[n][i],a[n][(i+1)%8]),n===1?i%2===0&&s(a[0][0],a[1][i]):(s(a[n][i],a[n-1][i]),s(a[n][i],a[n-1][(i+(n%2?1:7))%8]));for(let n=0;n<8;n++){const i=a[4][n];e.bar(i,[i[0]*1.01,0,i[2]*1.01],.026,Be,6),e.ball(...a[2][n],.05,J,7,5)}e.ball(0,1.75-.2,0,.075,ge,9,6)},netTower(e){const t=[0,3.9,0],o=6,a=2;e.post(0,0,0,3.95,.085,J,12),e.lathe([[.13,3.92],[.14,3.98],[.06,4.1],[0,4.12]],ge,14);const r=(s,n)=>{const i=n/o*Fe,l=a*(1-s)+.1*s;return[l*Math.cos(i),.05+s*3.75,l*Math.sin(i)]};for(let s=0;s<o;s++){e.bar(r(0,s),t,.022,Jo,6);for(const i of[.1,.22,.34,.46,.58,.7,.82])e.bar(r(i,s),r(i,s+1),.016,Jo,4),i<.6&&e.ball(...r(i,s),.035,{c:"#12161b",m:U},6,4);for(const i of[.1,.34,.58])e.bar(r(i,s),[0,.2+i*3.4,0],.015,Jo,4);const n=r(0,s);e.post(n[0],-.05,n[2],.22,.075,J,9)}},spinner(e){e.lathe([[0,.18],[1,.18],[1.07,.21],[1.1,.26],[1.07,.31],[1,.33],[0,.33]],tt,28),e.lathe([[.32,0],[.32,.18]],J,14);for(let t=0;t<6;t++)e.box(.5,.006,.02,Math.cos(t*1.047)*.66,.333,Math.sin(t*1.047)*.66,{c:"#26292c",m:ka},{ry:-t*1.047});for(let t=0;t<4;t++){const o=t/4*Fe,a=Math.cos(o),r=Math.sin(o);e.tube([[a*.2,.33,r*.2],[a*.24,1,r*.24],[a*.6,1.07,r*.6],[a*.93,.84,r*.93],[a*.97,.33,r*.97]],.03,Be,{n:7,steps:14})}e.post(0,.33,0,.68,.07,J,10),e.add(e.place(hr(.075),0,1.01,0),ge)},springRider(e){const t=[];for(let a=0;a<=30;a++){const r=a/30*Math.PI*8;t.push([Math.cos(r)*.12,.03+a/30*.34,Math.sin(r)*.12])}e.tube(t,.026,{c:"#2a2c2f",m:Q},{n:5,steps:60}),e.post(0,0,0,.03,.22,xo,12),e.box(.26,.05,.72,0,.39,0,Qt);const o=[[-.5,.38],[.28,.38],[.42,.5],[.55,.55],[.64,.7],[.57,.93],[.4,1.02],[.22,.9],[.1,.68],[-.2,.62],[-.38,.75],[-.57,.74],[-.53,.52]];for(const a of[-1,1])e.plate(o,.05,a*.13,0,0,tt,{ry:-Math.PI/2});for(const a of[-1,1])e.add(e.place(new Go(.045,10),a*.158,.86,.5,0,a*Math.PI/2),{c:"#16181a",m:$});e.plate(yt(.3,.34,.08),.06,0,.66,-.1,ge,{rx:-Math.PI/2}),e.plate([[-.5,.5],[-.32,.5],[-.4,.72],[-.55,.7]],.2,0,.14,0,tt,{ry:-Math.PI/2}),e.bar([-.28,.84,.24],[.28,.84,.24],.024,Be,8,!0),e.bar([-.26,.47,.14],[.26,.47,.14],.024,Be,8,!0)},seesaw(e){for(const o of[-1,1])e.bar([o*.26,0,0],[o*.07,.62,0],.05,J,9);e.bar([-.18,.62,0],[.18,.62,0],.065,J,10,!0);const t=o=>.66+o*.1;e.beam([0,t(-1.6),-1.6],[0,t(1.6),1.6],.12,.1,ge);for(const o of[-1,1])e.plate(yt(.34,.36,.09),.06,0,t(o*1.44)+.08,o*1.44,tt,{rx:-Math.PI/2}),e.tube([[-.2,t(o*1.16)+.02,o*1.14],[-.2,t(o*1.16)+.34,o*1.14],[.2,t(o*1.16)+.34,o*1.14],[.2,t(o*1.16)+.02,o*1.14]],.024,Be,{n:7,steps:14}),e.bar([0,t(o*1.5)-.05,o*1.5],[0,t(o*1.5)-.24,o*1.5],.07,Ts,8,!0)},balanceBeam(e){for(const t of[-1.15,0,1.15])e.post(0,0,t,.28,.0635,J,9);e.tube([[-.12,.32,-1.3],[.16,.32,-.5],[-.16,.32,.5],[.12,.32,1.3]],.085,ge,{n:8,steps:20})},boulder(e){const t=new Na(1,2),o=t.attributes.position;for(let a=0;a<o.count;a++){const r=o.getX(a),s=o.getY(a),n=o.getZ(a),i=1+.13*Math.sin(r*3.1+s*2.3)+.1*Math.sin(n*4.2-s*3.7)+.06*Math.sin(r*7.1+n*6.3);o.setXYZ(a,r*i*.95,Math.max(-.1,s*i*.72+.42),n*i*.78)}t.deleteAttribute("normal"),t.computeVertexNormals(),e.add(t,{c:"#8d867a",m:st});for(const[a,r,s]of[[.5,.55,.66],[.1,.85,.72],[-.35,.5,.74],[-.75,.75,.35],[.82,.8,.12]])e.add(e.place(new Na(.075,0),a,r,s),ge)},sandbox(e){for(const t of[-1,1])e.box(1.06,.3,.07,0,.13,t*.5,xa),e.box(.07,.3,1,t*.5,.13,0,xa);e.box(1.1,.03,.12,0,.29,.49,xa).box(1.1,.03,.12,0,.29,-.49,xa).box(.12,.03,1,.49,.288,0,xa).box(.12,.03,1,-.49,.288,0,xa),e.box(.96,.02,.96,0,.16,0,Mh)},playHouse(e){for(const o of[-.8,.8])for(const a of[-.64,.64])e.post(o,0,a,1.5,.0635,J,9);en(e,1.5,.82,0,.5,-.64,Qt,{holes:[ba(-.35,.06,.18,14),vs(yt(.36,.36,.05),.35,.06)]});for(const o of[-1,1])e.plate(yt(1.18,.82,.06,2),.045,o*.8,.5,0,Qt,{ry:Math.PI/2,holes:[ba(0,.08,.2,14)]});e.plate(yt(1.5,.34,.05,2),.05,0,.68,.6,ge,{rx:-Math.PI/2}),((o,a)=>e.sheet([[[o,1.42,-.88],[a,2.08,-.88]],[[o,1.42,0],[a,2.06,0]],[[o,1.42,.88],[a,2.08,.88]]],.05,uo))(1.04,0),e.sheet([[[0,2.08,-.88],[-1.04,1.42,-.88]],[[0,2.06,0],[-1.04,1.42,0]],[[0,2.08,.88],[-1.04,1.42,.88]]],.05,uo),e.bar([0,2.09,-.9],[0,2.09,.9],.045,ge,8,!0),e.plate([[-.8,1.5],[.8,1.5],[0,2.02]],.04,0,0,-.62,Qt,{holes:[ba(0,1.68,.11,12)]})},music(e){for(const t of[-1,1])e.post(t*.62,0,0,1.35,.055,J,9);e.bar([-.62,1.3,0],[.62,1.3,0],.04,J,8,!0),e.bar([-.62,.45,0],[.62,.45,0],.03,J,8);for(let t=0;t<7;t++)e.bar([-.48+t*.16,1.24,0],[-.48+t*.16,1.1-.07*t,0],.045,[ge,tt,uo][t%3],9,!0)},shadeSail(e){const r=[];for(const[s,n,i]of[[-3,-3,3.7],[3,-3,3],[3,3,3.7],[-3,3,3]])e.bar([s*1.06,0,n*1.06],[s,i+.1,n],.1,J,11,!0),e.post(s*1.06,0,n*1.06,.12,.2,Fn,12);for(let s=0;s<=10;s++){const n=[],i=s/10;for(let l=0;l<=10;l++){const c=1-l/10,f=.42*(4*c*(1-c))*((i-.5)*2)**2*Math.sign(.5-i),d=.42*(4*i*(1-i))*((c-.5)*2)**2*Math.sign(.5-c),h=(1-c)*(1-i)*3.7+c*(1-i)*3+c*i*3.7+(1-c)*i*3;n.push([-3+6*c+d,h-.16*Math.sin(c*Math.PI)*Math.sin(i*Math.PI),-3+6*i+f])}r.push(n)}e.sheet(r,.014,{s:4,m:ue})},ruleSign(e){for(const t of[-1,1])e.post(t*.46,0,0,1.8,.0635,J,9),e.add(e.place(hr(.07),t*.46,1.8,0),ge);e.plate(yt(.98,.78,.06,2),.04,0,1.32,0,Qt),e.plate(yt(.84,.52,.03,1),.048,0,1.25,0,{c:"#ece8dc",m:$}),e.box(.74,.08,.049,0,1.6,0,ge);for(let t=0;t<5;t++)e.box(.64-t%2*.12,.018,.052,-.04+t%2*-.05,1.44-t*.085,0,{c:"#4b5358",m:$})},ramp(e){e.plate([[-.9,-.02],[.9,-.02],[-.75,.17],[-.9,.17]],1.5,0,0,0,Fn,{ry:-Math.PI/2});for(const t of[-1,1])e.box(.07,.12,1.7,t*.76,.1,0,{c:"#3c4044",m:$})},sprayArch(e){const t=[];for(let o=0;o<=12;o++){const a=o/12*Math.PI;t.push([Math.cos(a)*1.1,1.25+Math.sin(a)*1,0])}e.tube([[1.1,0,0],...t,[-1.1,0,0]],.075,Be,{n:9,steps:34});for(let o=1;o<8;o++){const a=o/8*Math.PI,r=Math.cos(a)*1.04,s=1.25+Math.sin(a)*.94;e.bar([r,s,0],[r*.96,.03,.12],.006,{c:"#cfe2ea",m:U},3)}},sprayPost(e){e.lathe([[.14,0],[.12,.1],[.08,.3],[.075,1.5],[.13,1.58],[.12,1.68],[0,1.72]],Be,12);for(let t=0;t<6;t++){const o=t/6*Fe,a=Math.cos(o),r=Math.sin(o);e.tube([[a*.12,1.62,r*.12],[a*.5,1.75,r*.5],[a*.85,1.1,r*.85],[a*1,.02,r*1]],.006,{c:"#cfe2ea",m:U},{n:3,steps:8})}},sprayFlower(e){e.tube([[0,0,0],[.06,.9,0],[-.05,1.7,0],[.05,2.15,0]],.06,{c:"#3f8d4b",m:U},{n:8,steps:14});for(let t=0;t<6;t++){const o=t/6*Fe;e.add(e.place(new la(.26,9,6),.05+Math.cos(o)*.34,2.22,Math.sin(o)*.34),t%2?tt:ge)}e.ball(.05,2.28,0,.2,{c:"#e9c126",m:U},10,6,.7);for(let t=0;t<5;t++){const o=t/5*Fe;e.bar([.05+Math.cos(o)*.3,2.1,Math.sin(o)*.3],[.05+Math.cos(o)*.42,.02,Math.sin(o)*.42],.006,{c:"#cfe2ea",m:U},3)}},sprayBucket(e){e.post(-.9,0,0,3.6,.1,J,11),e.tube([[-.9,3.4,0],[-.6,3.7,0],[0,3.75,0],[.5,3.6,0]],.07,Be,{n:8,steps:12}),e.lathe([[0,2.5],[.36,2.5],[.5,3.1],[.52,3.14],[.47,3.14],[.36,2.62],[0,2.6]],tt,18,.35,0,0),e.torus(.35,3.12,0,.51,.03,ge,{n:5,m:22});for(const t of[-1,1])e.bar([.35,3.1,t*.5],[.35,3.62,t*.12],.02,xo,6)}};function r0(e,t){e.bar([-1.7,2.45,0],[1.7,2.45,0],.06,J,11,!0);for(const r of[-1,1]){for(const s of[-1,1])e.bar([r*1.7,2.45,0],[r*(1.7+.02),0,s*1.08],.052,J,9),e.post(r*(1.7+.02),0,s*1.08,.05,.11,Fn,9);e.ball(r*1.7,2.45,0,.1,ge,10,7)}for(const[r,s]of[[-.8,.1],[.8,-.06]]){const n=t?.2:.25;for(const i of[-1,1]){e.post(r+i*n,2.45-.14,0,.1,.03,xo,7);const l=13;for(let c=0;c<l;c++){const f=c/l,d=(c+1.04)/l,h=u=>[r+i*(n+(t?.02:-.01)*u),2.45-.13-(2.45-.13-.66)*u,s*u];e.bar(h(f),h(d),c%2?.015:.011,L1,4)}e.bar([r+i*n,.7,s],[r+i*n,.6,s],.02,{c:"#17181a",m:U},6)}if(t){const i=[];for(const[l,c]of[[.82,.21],[.72,.215],[.6,.2],[.5,.15],[.46,.06]])i.push(Array.from({length:13},(f,d)=>{const h=-d/12*Fe;return[r+Math.cos(h)*c,l,s+Math.sin(h)*c*.86]}));e.sheet(i,.03,Ts),e.torus(r,.82,s,.215,.026,{c:"#232528",m:U},{n:5,m:18})}else{const i=[];for(let l=0;l<=6;l++){const c=l/6*2-1;i.push([[r+c*.25,.61-.11*(1-c*c),s-.085],[r+c*.25,.6-.11*(1-c*c),s],[r+c*.25,.61-.11*(1-c*c),s+.085]])}e.sheet(i,.026,Ts)}}}function Zr(e,t,o=[[0,Z],[.22,Z-.01],[.38,Z-.1],[.8,.94],[1.3,.62],[1.8,.34],[2.06,.265],[2.45,.24]]){const r=o.map(([s,n],i)=>{const l=i===0?.17:i===o.length-1?.1:.23;return[[t+.24+.055,n+l-.02,s],[t+.24+.04,n+l,s],[t+.24+.005,n+l*.6,s],[t+.24-.06,n,s],[t-.24+.06,n,s],[t-.24-.005,n+l*.6,s],[t-.24-.04,n+l,s],[t-.24-.055,n+l-.02,s]]});e.sheet(r,.035,tt);for(const s of[1,6])e.tube(r.map(n=>n[s]),.03,tt,{n:6,steps:22});for(const s of[-1,1])e.post(t+s*.17,0,2.2,.25,.045,J,8),e.bar([t+s*.22,o[4][1]-.02,o[4][0]],[t+s*.22,0,o[4][0]+.06],.036,J,7)}function Jr(e,t,o){const a=yt(o+.34,1,.16),r=vs(yt(o-.02,.74,.2),0,-.13);e.plate(vs(a,t,Z+.52),.05,0,0,.02,Qt,{holes:[vs(r,t,Z+.52)]}),e.tube([[t-o/2-.06,Z+.78,.1],[t-o/2+.02,Z+.86,.16],[t+o/2-.02,Z+.86,.16],[t+o/2+.06,Z+.78,.1]],.026,Be,{n:6,steps:10})}function hr(e){return new la(e,10,3,0,Fe,0,Math.PI/2)}const Dh={slideBanked:220,climbRungs:180,posts:240,deck:240,rail:140,panel:180,beadPanel:170,arch:130,roofPeak:260,roofBarrel:260,roofLeaf:260,slideStraight:220,slideDouble:220,slideWave:220,slideSpiral:220,slideTube:220,stairs:180,climbWall:190,climbNet:140,climbArch:150,podSteps:140,firePole:130,bridge:180,tunnel:200,monkeyBars:190,swingBay:220,swingToddler:220,basketSwing:200,dome:200,netTower:240,spinner:160,springRider:120,seesaw:140,balanceBeam:120,boulder:200,sandbox:160,playHouse:200,music:140,shadeSail:340,ruleSign:140,ramp:120,sprayArch:200,sprayPost:160,sprayFlower:200,sprayBucket:240},Ch=new Set(["arch","ruleSign","ramp"]);function Th(e){const t={};for(const[o,a]of Object.entries(Sh)){const r=new mt;a(r),t["play."+o]=e(r.build(),Dh[o],!Ch.has(o))}return t}const bt={s:1,m:Q},Se={c:"#a5abae",m:Q},_o={c:"#25282b",m:Q},Ee={c:"#e8e8e4",m:U},ur={c:"#d2541c",m:Q},wa={c:"#b9bec1",m:Q},pr={c:"#1f3a2c",m:Q},po={c:"#a29d93",m:st},Eh={c:"#a98a64",m:st},gr={c:"#e0b01c",m:Q},vr={c:"#7d6146",m:Xe},Bh={netPost(e){e.post(0,0,0,1.07,.045,pr,9),e.ball(0,1.07,0,.047,pr,8,5),e.box(.09,.14,.07,0,.62,.05,_o)},netPostTall(e){e.post(0,0,0,2.5,.05,bt,9),e.ball(0,2.5,0,.052,bt,8,5),e.post(0,0,0,1.7,.09,{c:"#26456b",m:ue},10)},netBand(e){e.box(1,.065,.012,0,0,0,Ee)},centreStrap(e){e.box(.05,.9,.014,0,.45,0,Ee)},hoop(e){e.tube([[0,0,-1.25],[0,2.1,-1.25],[0,2.9,-1.1],[0,3.2,-.5],[0,3.2,-.06]],.07,bt,{n:9,steps:18}),e.bar([0,2.75,-1.14],[0,3.5,-.05],.03,bt,6);const t=.915,o=.535,a=3.425;e.box(t*2,o*2,.03,0,a,0,{c:"#eceeee",m:U});const r=(s,n,i,l)=>{e.box(Math.abs(i-s)+.05,Math.abs(l-n)+.05,.034,(s+i)/2,a+(n+l)/2,0,{c:"#b0302a",m:U})};r(-t+.03,o-.03,t-.03,o-.03),r(-t+.03,-o+.03,t-.03,-o+.03),r(-t+.03,-o+.03,-t+.03,o-.03),r(t-.03,-o+.03,t-.03,o-.03),r(-.3,-.36,.3,-.36),r(-.3,.1,.3,.1),r(-.3,-.36,-.3,.1),r(.3,-.36,.3,.1),e.torus(0,3.05,.38,.2286,.014,ur,{n:5,m:18}),e.box(.16,.1,.18,0,3.04,.08,ur);for(let s=0;s<9;s++){const n=s/9*Math.PI*2,i=(s+.5)/9*Math.PI*2,l=[Math.cos(n)*.22,3.04,.38+Math.sin(n)*.22],c=[Math.cos(i)*.15,2.82,.38+Math.sin(i)*.15],f=[Math.cos(n)*.12,2.62,.38+Math.sin(n)*.12];e.bar(l,c,.006,Ee,3).bar(c,f,.006,Ee,3),e.bar([Math.cos((s+1)/9*Math.PI*2)*.22,3.04,.38+Math.sin((s+1)/9*Math.PI*2)*.22],c,.006,Ee,3)}},soccerGoal(e){for(const r of[-1,1])e.post(r*3.66,0,0,2.44+.06,.06,Ee,9),e.bar([r*3.66,2.44,0],[r*3.66,2.44,-.9],.03,Ee,6),e.bar([r*3.66,2.44,-.9],[r*3.66,.03,-2],.03,Ee,6),e.bar([r*3.66,.03,0],[r*3.66,.03,-2],.03,Ee,6);e.bar([-3.66,2.44,0],[3.66,2.44,0],.06,Ee,9),e.bar([-3.66,.03,-2],[3.66,.03,-2],.03,Ee,6)},footballGoal(e){e.tube([[0,0,-1.9],[0,1.7,-1.9],[0,2.6,-1.6],[0,3,-.8],[0,3.05,0]],.09,gr,{n:9,steps:16}),e.bar([-3.55,3.05,0],[3.55,3.05,0],.07,gr,9,!0);for(const t of[-1,1])e.post(t*3.55,3,0,6.1,.05,gr,8);e.post(0,0,-1.9,1.8,.26,{c:"#2a4a7a",m:ue},12)},lacrosseGoal(e){for(const o of[-1,1])e.post(o*.915,0,0,1.83,.025,ur,7),e.bar([o*.915,1.83,0],[0,.03,-2.1],.012,Ee,5),e.bar([o*.915,.03,0],[0,.03,-2.1],.02,ur,6);e.bar([-.915,1.83,0],[.915,1.83,0],.025,ur,7,!0)},hockeyGoal(e){const a={c:"#b3211f",m:Q};for(const r of[-1,1])e.post(r*.915,0,0,1.22,.03,a,8),e.tube([[r*.915,1.22,0],[r*.915*.9,1.22-.02,-.5],[r*.915*.8,.03,-1.05]],.018,Ee,{n:5,steps:6}),e.tube([[r*.915,.03,0],[r*.915,.03,-.7],[r*.915*.55,.03,-1.1],[0,.03,-1.12]],.025,a,{n:6,steps:8});e.bar([-.915,1.22,0],[.915,1.22,0],.03,a,8,!0),e.bar([-.915*.9,1.22-.02,-.5],[.915*.9,1.22-.02,-.5],.018,Ee,5)},teamBench(e){e.box(4.5,.045,.28,0,.46,0,wa),e.box(4.5,.22,.04,0,.78,-.2,wa);for(const t of[-2,-.67,.67,2])e.bar([t,0,.12],[t,.46,.02],.025,Se,6),e.bar([t,0,-.2],[t,.9,-.22],.025,Se,6),e.bar([t,.44,-.2],[t,.44,.13],.02,Se,5)},dugout(e){e.box(7,.1,2.3,0,.03,0,po);for(const o of[-3.5,0,3.5])e.post(o,0,-1.05,2.35,.04,bt,8),e.post(o,0,1.05,2.6,.04,bt,8),e.bar([o,2.35,-1.05],[o,2.6,1.05],.03,bt,6);e.add(e.place(new Ka(7.5,.06,2.75),0,2.53,0,-.118),{s:4,m:Q}),e.box(7.5,.18,.05,0,2.68,1.36,{s:4,m:Q}),e.box(6.8,.05,.32,0,.5,-.75,wa),e.box(6.8,.24,.04,0,.82,-.98,wa);for(const o of[-3.1,-1,1,3.1])e.box(.06,.48,.3,o,.26,-.75,Se);e.box(7,.95,.05,0,.55,-1.09,{s:1,m:Q});for(const o of[-1,1])e.box(.05,.95,2.1,o*3.5,.55,0,{s:1,m:Q}),e.bar([o*3.5,1.6,-1.05],[o*3.5,1.6,1.05],.02,bt,5);e.bar([-3.5,1.15,1.05],[-.7,1.15,1.05],.025,bt,6),e.bar([.7,1.15,1.05],[3.5,1.15,1.05],.025,bt,6)},bleacher(e){for(let t=0;t<5;t++){const o=.42+t*.3,a=-t*.62;e.box(4.5,.05,.25,0,o,a,wa),t&&e.box(4.5,.045,.28,0,o-.3,a+.32,wa)}for(const t of[-2,0,2])e.bar([t,.04,.2],[t,.04,-2.75],.03,Se,5),e.bar([t,.06,.1],[t,1.6,-2.6],.03,Se,5),e.bar([t,.04,-2.6],[t,2.55,-2.75],.03,Se,5),e.bar([t,.04,-1.3],[t,1.02,-1.3],.025,Se,5),e.bar([t,.04,-2.4],[t,1,-1.25],.02,Se,4);for(const t of[1.95,2.25,2.55])e.bar([-2.25,t,-2.72],[2.25,t,-2.72],.022,Se,5);for(const t of[-1,1])e.bar([t*2.25,2.55,-2.72],[t*2.25,1.5,-.9],.022,Se,5),e.bar([t*2.25,1.5,-.9],[t*2.25,.6,-.9],.022,Se,5)},base(e){e.box(.38,.07,.38,0,.035,0,{c:"#f0efe9",m:ue})},mound(e){e.lathe([[2.75,-.05],[2.6,.015],[1.9,.08],[1.1,.17],[.5,.245],[0,.25]],Eh,22),e.box(.61,.03,.15,0,.262,0,{c:"#f0efe9",m:U})},foulPole(e){e.post(0,0,0,6.1,.06,gr,8),e.box(.45,3.4,.02,.24,4.2,0,gr)},scoreboard(e){for(const t of[-2.2,2.2])e.box(.2,4.6,.2,t,2.3,-.12,bt);e.box(5.6,2.3,.22,0,3.9,0,{s:4,m:$}),e.box(5.2,.42,.02,0,4.72,.12,Ee);for(let t=0;t<2;t++)for(let o=0;o<8;o++){e.box(.4,.46,.02,-1.7+o*.56,4.15-t*.62,.12,{c:"#121315",m:U}),e.box(.2,.05,.022,-1.7+o*.56,4.3-t*.62,.122,{c:"#7c2a12",m:jt}),e.box(.2,.05,.022,-1.7+o*.56,4-t*.62,.122,{c:"#7c2a12",m:jt});for(const a of[-1,1])e.box(.05,.3,.022,-1.7+o*.56+a*.1,4.15-t*.62,.122,{c:"#7c2a12",m:jt})}for(let t=0;t<2;t++)e.box(.7,.3,.02,-2.35,4.15-t*.62,.12,Ee);for(let t=0;t<3;t++)e.box(.62,.3,.02,-1.4+t*1.4,3.02,.12,{c:"#c9962a",m:U})},umpireChair(e){for(const t of[-.4,.4])for(const o of[-.55,.45])e.bar([t,0,o],[t*.6,1.85,o*.35],.028,pr,6);for(const t of[.4,.8,1.2,1.6])e.bar([-.36+t*.06,t,.45-t*.15],[.36-t*.06,t,.45-t*.15],.02,pr,5);e.box(.55,.05,.45,0,1.88,-.05,Ee),e.box(.55,.5,.04,0,2.16,-.27,Ee),e.box(.6,.04,.4,0,1.7,.12,pr)},gate(e){for(const[t,o]of[[[0,.1,0],[0,1.9,0]],[[0,1.9,0],[1.12,1.9,0]],[[1.12,1.9,0],[1.12,.1,0]],[[1.12,.1,0],[0,.1,0]]])e.bar(t,o,.022,bt,6,!0);e.bar([0,1.05,0],[1.12,1.05,0],.018,bt,6),e.box(.05,.14,.06,1.08,1.1,0,_o)},flag(e){e.post(0,0,0,2.15,.012,{c:"#e9e6da",m:U},6);const t=[];for(let o=0;o<=4;o++){const a=o/4;t.push([[a*.5,2.1-a*.05,Math.sin(a*5)*.05],[a*.5,1.78+a*.04,Math.sin(a*5+.4)*.05]])}e.sheet(t,.004,{s:6,m:Cn}),e.disc(0,.012,0,.055,{c:"#101010",m:$},12)},cornerFlag(e){e.post(0,0,0,1.5,.014,{c:"#e6c32a",m:U},7);const t=[];for(let o=0;o<=3;o++){const a=o/3;t.push([[a*.36,1.49-a*.02,Math.sin(a*4)*.035],[a*.34,1.2+a*.03,Math.sin(a*4+.5)*.035]])}e.sheet(t,.004,{s:3,m:Cn})},pylon(e){e.box(.1,.46,.1,0,.23,0,{c:"#e2571c",m:U})},rugbyGoal(e){for(const t of[-1,1])e.post(t*2.8,0,0,7.5,.055,Ee,9),e.post(t*2.8,0,0,1.8,.2,{c:"#24508a",m:ue},12);e.bar([-2.8,3,0],[2.8,3,0],.05,Ee,9)},wicket(e){for(const t of[-.1,0,.1])e.post(t,0,0,.71,.018,vr,7);e.box(.24,.02,.025,0,.72,0,vr)},pitchScreen(e){for(const[t,o]of[[[-1,0,0],[-1,2.1,0]],[[-1,2.1,0],[.1,2.1,0]],[[.1,2.1,0],[.1,1.2,0]],[[.1,1.2,0],[1,1.2,0]],[[1,1.2,0],[1,0,0]],[[-1,.02,0],[1,.02,0]]])e.bar(t,o,.024,Se,7,!0);for(const t of[-1,1])e.bar([t,.02,-.5],[t,.02,.5],.024,Se,6)},stake(e){e.post(0,0,0,.38,.014,Se,7),e.box(1.1,.06,.06,0,.03,-.6,vr)},archeryTarget(e){for(const a of[-1,1])e.bar([a*.55,0,.1],[a*.2,1.75,-.1],.03,vr,6);e.bar([0,0,-.7],[0,1.6,-.12],.03,vr,6);const t=-.12,o=[["#e8e6df",.61],["#1d1f22",.49],["#2f78b8",.37],["#c2302a",.25],["#e2c02c",.13]];e.box(1.3,1.3,.2,0,1.12,0,{c:"#b89a5c",m:Xe},{rx:t}),o.forEach(([a,r],s)=>e.add(e.place(new Go(r,24),0,1.12+.012*s*0,.104+s*.003,t),{c:a,m:$}))},tableTennis(e){e.box(2.74,.06,1.525,0,.73,0,{c:"#1f5a86",m:U}),e.box(2.74,.064,.02,0,.732,0,Ee);for(const t of[-1,1])e.box(.03,.066,1.525,t*1.355,.731,0,Ee),e.box(2.74,.066,.02,0,.731,t*.752,Ee),e.box(.16,.7,1.1,t*.85,.35,0,po);e.box(.02,.15,1.6,0,.83,0,{c:"#70767a",m:Q})},lightPole(e){e.post(0,0,0,1.1,.34,po,12,.32),e.post(0,1,0,17,.2,Se,10,.11);for(const t of[17.2,18]){e.box(3.4,.12,.12,0,t,0,Se);for(const o of[-1.4,-.47,.47,1.4])e.box(.56,.46,.3,o,t+.06,.2,_o,{rx:.42}),e.add(e.place(new Do(.48,.38),o,t,.37,.42),{c:"#f4f0e2",m:jt})}e.box(.5,.8,.3,0,2.2,-.3,_o)},courtLight(e){e.post(0,0,0,.6,.22,po,10),e.post(0,.5,0,6.6,.09,_o,9,.06),e.bar([0,7,0],[0,7.15,1.1],.04,_o,6),e.box(.62,.12,.5,0,7.12,1.25,_o),e.add(e.place(new Do(.54,.42),0,7.055,1.25,Math.PI/2),{c:"#f4f0e2",m:jt})},skateQuarter(e){const t=[];for(let o=0;o<=7;o++){const a=o/7*1.2,r=1.95;t.push([[1.8,r-Math.cos(a)*r,1.82-Math.sin(a)*r],[-1.8,r-Math.cos(a)*r,1.82-Math.sin(a)*r]])}e.sheet(t.reverse(),.03,po),e.box(3.6,.06,.9,0,1.22,-.45,po),e.bar([-1.8,1.25,0],[1.8,1.25,0],.03,Se,7,!0),e.box(3.6,1.2,.06,0,.6,-.9,po);for(const o of[-1,1])e.plate([[-.9,0],[1.82,0],[1.2,.1],[.6,.42],[.2,.85],[0,1.22],[-.9,1.22]],.05,o*1.8,0,0,po,{ry:-Math.PI/2}),e.bar([o*1.75,1.25,-.88],[o*1.75,2.2,-.88],.02,Se,5);e.bar([-1.75,2.2,-.88],[1.75,2.2,-.88],.02,Se,5)},skateBox(e){e.box(3.2,.42,1.1,0,.21,0,po);for(const t of[-1,1])e.bar([-1.6,.42,t*.55],[1.6,.42,t*.55],.028,Se,6,!0)},skateRail(e){e.bar([-1.6,.42,0],[1.6,.42,0],.03,Se,8,!0);for(const t of[-1.3,1.3])e.bar([t,0,0],[t,.42,0],.025,Se,6),e.box(.2,.01,.2,t,.006,0,Se)}},Rh={netPost:150,netPostTall:180,netBand:170,centreStrap:90,hoop:230,soccerGoal:280,footballGoal:420,lacrosseGoal:200,hockeyGoal:230,teamBench:170,dugout:320,bleacher:280,base:110,mound:160,foulPole:320,scoreboard:420,umpireChair:150,gate:110,flag:220,cornerFlag:140,pylon:120,rugbyGoal:420,wicket:100,pitchScreen:140,stake:80,archeryTarget:170,tableTennis:150,lightPole:700,courtLight:340,skateQuarter:240,skateBox:170,skateRail:130},Ih=new Set(["netBand","centreStrap","base","mound","pylon","stake","gate"]),Ph={net(e){e([[-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0]],[[0,0],[1,0],[1,1],[0,1]])},soccerNet(e){e([[-3.66,.02,-2],[3.66,.02,-2],[3.66,2.44,-.9],[-3.66,2.44,-.9]],[[0,0],[7.3,0],[7.3,2.7],[0,2.7]]),e([[-3.66,2.44,-.9],[3.66,2.44,-.9],[3.66,2.44,0],[-3.66,2.44,0]],[[0,0],[7.3,0],[7.3,.9],[0,.9]]);for(const a of[-1,1])e([[a*3.66,0,0],[a*3.66,0,-2],[a*3.66,2.44,-.9],[a*3.66,2.44,0]],[[0,0],[2,0],[.9,2.44],[0,2.44]])},hockeyNet(e){e([[-.9*.9,.02,-1.08],[.9*.9,.02,-1.08],[.9*.9,1.2,-.5],[-.9*.9,1.2,-.5]],[[0,0],[1.6,0],[1.6,1.3],[0,1.3]]),e([[-.9*.9,1.2,-.5],[.9*.9,1.2,-.5],[.9,1.2,0],[-.9,1.2,0]],[[0,0],[1.6,0],[1.8,.5],[0,.5]]);for(const a of[-1,1])e([[a*.9,.02,0],[a*.9*.9,.02,-1.08],[a*.9*.9,1.2,-.5],[a*.9,1.2,0]],[[0,0],[1.1,0],[.5,1.2],[0,1.2]])},lacrosseNet(e){for(const o of[-1,1])e([[o*.915,0,0],[0,0,-2.1],[0,.01,-2.1],[o*.915,1.83,0]],[[0,0],[2.2,0],[2.2,.01],[0,1.83]]);e([[-.915,1.83,0],[.915,1.83,0],[0,.02,-2.1],[0,.02,-2.1]],[[0,0],[1.8,0],[.9,2.7],[.9,2.7]])},dugoutNet(e){for(const[o,a]of[[-3.5,-.7],[.7,3.5]])e([[o,1.15,1.05],[a,1.15,1.05],[a,2.55,1.05],[o,2.55,1.05]],[[0,0],[2.8,0],[2.8,1.4],[0,1.4]]);for(const o of[-1,1])e([[o*3.5,1,-1.05],[o*3.5,1,1.05],[o*3.5,2.55,1.05],[o*3.5,2.35,-1.05]],[[0,0],[2.1,0],[2.1,1.5],[0,1.3]]);for(const[o,a]of[[-3.5,-.7],[.7,3.5]])e([[o,.1,1.05],[a,.1,1.05],[a,1.15,1.05],[o,1.15,1.05]],[[0,0],[2.8,0],[2.8,1.05],[0,1.05]])},gateNet(e){e([[.02,.1,0],[1.1,.1,0],[1.1,1.9,0],[.02,1.9,0]],[[0,0],[1.08,0],[1.08,1.8],[0,1.8]])}},kh={net:260,soccerNet:230,lacrosseNet:150,hockeyNet:180,dugoutNet:220,gateNet:100};function Fh(e){const t=[],o=[],a=[],r=[];e((n,i)=>{const l=new V(...n[0]),c=new V(...n[1]),f=new V(...n[3]),d=new V().crossVectors(c.sub(l),f.sub(l)).normalize(),h=t.length/3;n.forEach((u,p)=>{t.push(...u),o.push(d.x,d.y,d.z),a.push(...i[p])}),r.push(h,h+1,h+2,h,h+2,h+3)});const s=new Te;return s.setAttribute("position",new pe(t,3)),s.setAttribute("normal",new pe(o,3)),s.setAttribute("uv",new pe(a,2)),s.setAttribute("color",new pe(new Float32Array(t.length).fill(1),3)),s.setIndex(r),s.computeBoundingSphere(),s}function Lh(e,t){const o={};for(const[a,r]of Object.entries(Bh)){const s=new mt;r(s),o["sport."+a]=e(s.build(),Rh[a],!Ih.has(a))}for(const[a,r]of Object.entries(Ph))o["sport."+a]=t(Fh(r),kh[a]);return o}const je={s:1,m:Q},to={c:"#8a6a49",m:Xe},s0={c:"#a5abae",m:Q},ya={c:"#222528",m:Q},_r={c:"#a8a298",m:st},Ot={c:"#c9cfd2",m:Q},go={c:"#eceae4",m:U},n0={c:"#8a8378",m:st},zh={bench(e){for(const t of[-.16,-.02,.12])e.box(1.8,.04,.12,0,.45,t,to);for(const[t,o]of[[.62,-.27],[.76,-.3],[.9,-.33]])e.box(1.8,.11,.035,0,t,o,to,{rx:-.2});for(const t of[-.72,.72])e.bar([t,0,.16],[t,.44,.14],.026,je,6),e.bar([t,0,-.24],[t,.96,-.35],.026,je,6),e.bar([t,.42,-.26],[t,.42,.16],.022,je,6),e.tube([[t,.44,.14],[t,.66,.17],[t,.68,-.05],[t,.66,-.29]],.018,je,{n:5,steps:8})},picnicTable(e){for(let t=-2;t<=2;t++)e.box(1.85,.04,.14,0,.75,t*.15,to);for(const t of[-1,1])for(const o of[-.07,.08])e.box(1.85,.04,.13,0,.45,t*.72+o,to);for(const t of[-.62,.62]){for(const o of[-1,1])e.beam([t,.73,o*.18],[t,.02,o*.62],.04,.09,je);e.box(.05,.07,1.62,t,.41,0,je)}e.beam([-.62,.4,0],[0,.72,0],.04,.05,je),e.beam([.62,.4,0],[0,.72,0],.04,.05,je)},grill(e){e.post(0,0,0,.82,.05,ya,8),e.box(.5,.04,.4,0,.84,0,ya),e.box(.5,.2,.03,0,.94,-.19,ya),e.box(.03,.2,.4,.25,.94,0,ya),e.box(.03,.2,.4,-.25,.94,0,ya);for(let t=-4;t<=4;t++)e.bar([t*.052,1,-.18],[t*.052,1,.2],.007,s0,4);e.bar([.25,1,.2],[.36,1,.26],.012,s0,5)},bin(e){e.lathe([[.25,.05],[.29,.12],[.3,.82],[.27,.88]],je,14);for(let t=0;t<14;t++){const o=t/14*Math.PI*2;e.box(.03,.72,.012,Math.cos(o)*.302,.48,Math.sin(o)*.302,je,{ry:-o+Math.PI/2})}e.lathe([[.31,.86],[.31,.94],[.2,1.04],[.12,1.04]],ya,14),e.disc(0,.9,0,.14,{c:"#0c0d0e",m:$},12)},shelter(e){e.box(8.2,.14,6.2,0,0,0,_r);for(const r of[-3.6,0,3.6])for(const s of[-2.6,2.6])e.box(.24,2.6,.24,r,1.3,s,to),e.box(.5,.6,.5,r,.3,s,n0);for(const r of[-2.6,2.6])e.box(8.2,.26,.2,0,2.7,r,to);const t=2.78,o=4.35,a=3.5;for(const r of[-1,1])e.sheet([[[r*4.5,t-.15,r*a],[-r*4.5,t-.15,r*a]],[[r*4.5,o,0],[-r*4.5,o,0]]].reverse(),.09,{s:4,m:Q},{inner:{s:4,m:Q}});for(const r of[-3.6,0,3.6]){for(const s of[-1,1])e.beam([r,t-.12,s*2.75],[r,o-.14,0],.12,.2,to);e.box(.12,.2,5.2,r,2.72,0,to),e.beam([r,2.8,0],[r,o-.2,.001],.12,.12,to)}for(const r of[-1,1])e.plate([[-2.9,2.86],[2.9,2.86],[0,4.18]],.04,r*4.2,0,0,to,{ry:Math.PI/2})},canopy(e){for(const[a,r]of[[-2.1,-2.1],[2.1,-2.1],[2.1,2.1],[-2.1,2.1]])e.post(a,0,r,3.05,.06,{c:"#cfd2d3",m:Q},8),e.box(.3,.02,.3,a,.01,r,{c:"#9aa0a2",m:Q});for(const[a,r]of[[[-2.1,3,-2.1],[2.1,3,-2.1]],[[2.1,3,-2.1],[2.1,3,2.1]],[[2.1,3,2.1],[-2.1,3,2.1]],[[-2.1,3,2.1],[-2.1,3,-2.1]]])e.bar(a,r,.04,{c:"#cfd2d3",m:Q},6);const t=[0,4.05,0],o=[[-2.3,2.98,-2.3],[2.3,2.98,-2.3],[2.3,2.98,2.3],[-2.3,2.98,2.3]];for(let a=0;a<4;a++)e.sheet([[o[a],o[(a+1)%4]],[t,t]],.012,{s:4,m:ue});e.box(.5,.25,.5,0,4.05,0,{s:4,m:ue})},parkSign(e){for(const t of[-1,1])e.box(.42,1.35,.42,t*1.25,.67,0,n0),e.box(.5,.08,.5,t*1.25,1.38,0,_r);e.box(2.2,.85,.12,0,.86,0,{c:"#6b4d33",m:Xe}),e.box(2,.66,.14,0,.86,0,{s:1,m:$});for(const[t,o]of[[1.4,.99],[1,.83]])e.box(t,.09,.15,0,o,0,{c:"#e6dcc0",m:$});e.box(.5,.05,.15,0,.68,0,{c:"#e6dcc0",m:$})},bikeRack(e){for(let t=-2;t<=2;t++)e.tube([[t*.62,0,-.02],[t*.62,.72,0],[t*.62+.14,.84,0],[t*.62+.28,.72,0],[t*.62+.28,0,.02]],.025,je,{n:5,steps:10})},fountain(e){e.box(.3,.86,.3,0,.43,0,je),e.lathe([[.06,.86],[.2,.88],[.22,.95],[.18,.94],[.02,.9]],Ot,12),e.bar([0,.92,-.1],[0,.99,-.02],.012,Ot,5)},lounger(e){for(const t of[-1,1]){e.bar([t*.28,.3,-.95],[t*.28,.3,.95],.02,je,6);for(const o of[-.75,.8])e.bar([t*.28,0,o],[t*.28,.3,o],.02,je,6)}for(let t=0;t<9;t++)e.box(.54,.018,.12,0,.315,-.28+t*.14,{s:5,m:ue});for(let t=0;t<6;t++)e.box(.54,.018,.11,0,.36+t*.085,-.42-t*.09,{s:5,m:ue},{rx:.75});e.bar([-.28,.31,-.36],[-.28,.86,-.95],.018,je,5),e.bar([.28,.31,-.36],[.28,.86,-.95],.018,je,5)},umbrella(e){e.lathe([[0,.1],[.26,.08],[.28,0]].reverse(),_r,12),e.post(0,.05,0,2.5,.024,go,7);const t=8,o=1.45;for(let a=0;a<t;a++){const r=a/t*Math.PI*2,s=(a+1)/t*Math.PI*2,n=(r+s)/2,i=o*.955;e.sheet([[[0,2.62,0],[0,2.62,0],[0,2.62,0]],[[Math.cos(s)*o*.5,2.46,Math.sin(s)*o*.5],[Math.cos(n)*i*.5,2.43,Math.sin(n)*i*.5],[Math.cos(r)*o*.5,2.46,Math.sin(r)*o*.5]],[[Math.cos(s)*o,2.12,Math.sin(s)*o],[Math.cos(n)*i,2.1,Math.sin(n)*i],[Math.cos(r)*o,2.12,Math.sin(r)*o]]],.008,{s:a%2?4:6,m:ue})}e.ball(0,2.66,0,.05,go,6,4)},table(e){e.lathe([[.5,.7],[.52,.72],[.5,.74],[0,.74]],{s:5,m:U},16),e.post(0,0,0,.7,.03,je,6),e.lathe([[.3,0],[.28,.03],[0,.05]],je,12);for(let t=0;t<4;t++){const o=t/4*Math.PI*2+.4,a=Math.cos(o)*.85,r=Math.sin(o)*.85;e.box(.42,.03,.42,a,.43,r,{s:5,m:ue},{ry:-o}),e.box(.04,.42,.42,a+Math.cos(o)*.21,.66,r+Math.sin(o)*.21,{s:5,m:ue},{ry:-o});for(const[s,n]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.bar([a+s*.17,0,r+n*.17],[a+s*.17,.42,r+n*.17],.015,je,4)}},poolLadder(e){for(const t of[-1,1])e.tube([[t*.24,0,-.35],[t*.24,.55,-.3],[t*.24,.82,0],[t*.24,.6,.3],[t*.24,-.5,.32]],.022,Ot,{n:7,steps:16});for(const t of[-.15,-.4])e.box(.46,.03,.08,0,t,.32,Ot)},handRail(e){for(const t of[0])e.tube([[t,0,-.4],[t,.8,-.35],[t,.86,-.2],[t,.3,.8],[t,-.3,.9]],.022,Ot,{n:7,steps:16})},diveBoard(e){e.box(.5,.05,3.2,0,.62,.2,go),e.box(.46,.56,.5,0,.3,-1,_r);for(const t of[-1,1])e.bar([t*.22,0,-.2],[t*.22,.6,-.2],.03,Ot,6),e.tube([[t*.28,.6,-1.3],[t*.28,1.3,-1.2],[t*.28,1.3,-.1],[t*.28,.6,0]],.02,Ot,{n:6,steps:10})},poolSlide(e){const t=[[0,1.7,-1.1],[0,1.66,-.8],[.12,1.3,-.2],[.2,.8,.5],[.1,.48,1],[0,.42,1.4]].map(([o,a,r])=>[[o+.3,a+.22,r],[o+.26,a+.02,r],[o,a-.05,r],[o-.26,a+.02,r],[o-.3,a+.22,r]]);e.sheet(t,.02,{c:"#4f93c0",m:U});for(const o of[-1,1])e.bar([o*.28,0,-1.7],[o*.28,1.7,-1.15],.025,Ot,6),e.bar([o*.28,0,-.7],[o*.28,1.6,-.8],.025,Ot,6),e.tube([[o*.28,1.7,-1.15],[o*.28,2.25,-1.25],[o*.28,2.2,-.75],[o*.28,1.75,-.7]],.02,Ot,{n:6,steps:10});for(let o=1;o<6;o++)e.box(.56,.03,.1,0,o*.28,-1.7+o*.092,Ot)},guardChair(e){for(const t of[-.45,.45])for(const o of[-.6,.6])e.bar([t*1.3,0,o],[t*.75,1.9,o*.5],.035,go,6);e.box(.75,.06,.6,0,1.9,-.02,go),e.box(.75,.6,.05,0,2.22,-.3,go);for(const t of[.45,.9,1.35])e.box(1-t*.2,.05,.1,0,t,.6-t*.15,go)},pile(e){e.post(0,0,0,1,.13,{c:"#5c4a3a",m:Xe},9,.12)},dockBox(e){e.box(.9,.5,.5,0,.25,0,go),e.box(.96,.06,.56,0,.52,0,go)}},Nh={canopy:420,bench:160,picnicTable:170,grill:120,bin:130,shelter:420,parkSign:200,bikeRack:120,fountain:100,lounger:120,umbrella:200,table:140,poolLadder:110,handRail:90,diveBoard:150,poolSlide:170,guardChair:160,pile:220,dockBox:120},Oh=new Set(["poolLadder","handRail"]);function Hh(e){const t={};for(const[o,a]of Object.entries(zh)){const r=new mt;a(r),t["site."+o]=e(r.build(),Nh[o],!Oh.has(o))}return t}const Ln={c:"#e9e8e2",m:U},oo={c:"#232629",m:Q},Ct={c:"#a5abae",m:Q},ms={c:"#6f5238",m:Xe},mr={c:"#1f4a33",m:Q},Uh={c:"#1a1b1d",m:$},i0={c:"#d9d3c4",m:ue},Gh={c:"#e8bd1a",m:U},Wh=[50,75,100,125,150,175,200,250],Qh=["abcdef","bc","abged","abgcd","fgbc","afgcd","afgedc","abc","abcdefg","abcdfg"];function Vh(e,t,o,a,r,s,n){const i=s*.56,l=s*.17,c=i+l*1.3;[...String(t)].forEach((f,d,h)=>{const u=o+(d-(h.length-1)/2)*c,p=(g,m,v)=>e.box(v?i:l,v?l:s/2,.012,u+g,a+m,r,n);for(const g of Qh[Number(f)]??"")({a:()=>p(0,s/2-l/2,!0),d:()=>p(0,-s/2+l/2,!0),g:()=>p(0,0,!0),b:()=>p(i/2-l/2,s/4,!1),c:()=>p(i/2-l/2,-s/4,!1),f:()=>p(-i/2+l/2,s/4,!1),e:()=>p(-i/2+l/2,-s/4,!1)})[g]()})}const z1={teeMarker(e){e.lathe([[0,0],[.085,.01],[.1,.06],[.085,.12],[.04,.15],[0,.152]],{s:6,m:U},12),e.post(0,-.08,0,.08,.012,Ct,5)},teeSign(e){for(const t of[-1,1])e.box(.09,1.15,.09,t*.34,.56,0,ms);e.box(.86,.6,.05,0,1.02,0,ms),e.box(.78,.52,.06,0,1.02,0,{c:"#244434",m:$}),e.plate([[-.1,-.2],[.02,-.2],[.1,-.02],[.06,.16],[-.06,.17],[-.02,0]],.066,.12,1.02,0,{c:"#79a557",m:$});for(let t=0;t<4;t++)e.box(.2,.025,.066,-.22,1.14-t*.07,0,{c:"#dcd6bd",m:$});e.box(.16,.14,.066,-.22,1.2-.36,0,{c:"#dcd6bd",m:$})},ballWasher(e){e.post(0,0,0,.72,.035,mr,8),e.box(.17,.3,.15,0,.86,0,mr),e.ball(0,1.06,0,.045,{c:"#b3271f",m:U},8,5),e.post(0,1,0,.05,.012,Ct,5),e.box(.12,.02,.2,0,.6,.06,mr)},yardPost(e){e.post(0,0,0,1.15,.045,Ln,9);for(const t of[.45,.75])e.post(0,t,0,.14,.048,{s:6,m:U},9);e.ball(0,1.15,0,.045,Ln,8,4)},rake(e){e.bar([-.85,.03,0],[.85,.03,0],.013,{c:"#b89a62",m:Xe},5),e.box(.04,.03,.55,.86,.03,0,mr);for(let t=-3;t<=3;t++)e.box(.02,.05,.012,.88,0,t*.085,mr)},puttFlag(e){e.post(0,0,0,.62,.009,{c:"#e9e6da",m:U},5),e.plate([[0,.6],[.16,.55],[0,.5]],.004,0,0,0,{s:6,m:Cn})},bagStand(e){for(const t of[-1,1])e.bar([t*.22,0,.16],[t*.1,.85,0],.014,oo,5);e.bar([0,0,-.3],[0,.85,0],.014,oo,5),e.box(.4,.03,.03,0,.85,0,oo),e.box(.3,.26,.24,.55,.13,0,{c:"#2c5a3c",m:U})},cart(e){const t={c:"#d3d5cc",m:U},o={c:"#e4e0d2",m:U};for(const a of[-.48,.48])for(const r of[-.78,.84])e.add(e.place(new Ze(.23,.23,.18,14),a,.23,r,0,0,Math.PI/2),Uh),e.add(e.place(new Ze(.12,.12,.19,10),a,.23,r,0,0,Math.PI/2),{c:"#c7c9c8",m:Q});e.box(1.1,.1,2.2,0,.32,0,oo),e.plate([[.55,.36],[1.2,.36],[1.22,.55],[1.05,.74],[.62,.86],[.55,.8]],1.1,0,0,0,t,{ry:-Math.PI/2}),e.plate([[-1.15,.36],[-.35,.36],[-.35,.66],[-.95,.74],[-1.15,.66]],1.12,0,0,0,t,{ry:-Math.PI/2}),e.box(1.04,.14,.46,0,.74,-.3,i0),e.box(1.04,.46,.1,0,1.04,-.58,i0,{rx:-.14});for(const a of[-1,1])e.bar([a*.5,.84,.7],[a*.5,1.84,.5],.02,oo,6),e.bar([a*.5,.72,-.7],[a*.5,1.84,-.66],.02,oo,6),e.bar([a*.5,.74,-.14],[a*.5,.92,-.12],.016,oo,5);e.plate([[-.6,0],[.6,0],[.56,.06],[-.56,.06]],1.66,0,1.83,-.08,o,{}),e.plate([[-.46,.86],[.46,.86],[.46,1.8],[-.46,1.8]],.012,0,0,.6,{c:"#aebcc0",m:Q},{rx:0}),e.torus(-.24,1,.34,.17,.018,oo,{n:5,m:16,flat:!1}),e.bar([-.24,1,.34],[-.24,.7,.62],.018,oo,5);for(const a of[-1,1]){e.post(a*.25,.62,-.98,.78,.13,{c:a<0?"#22303f":"#6a1f22",m:ue},10,.15);for(let r=0;r<3;r++)e.bar([a*.25+r*.05-.05,1.35,-.98],[a*.25+r*.07-.07,1.66,-1+r*.03],.014,Ct,4);e.ball(a*.25+.07,1.68,-.98,.045,oo,6,4)}for(const a of[-1,1])e.box(.12,.08,.03,a*.36,.62,1.2,{c:"#eef0ea",m:U})},discBasket(e){const t={c:"#b9bec0",m:Q};e.post(0,0,0,1.52,.03,Ct,8),e.lathe([[.255,1.3],[.27,1.3],[.27,1.46],[.255,1.46]],Gh,24),e.torus(0,1.3,0,.26,.012,Ct,{n:4,m:24}),e.torus(0,1.46,0,.26,.012,Ct,{n:4,m:24});for(let o=0;o<6;o++){const a=o/6*Math.PI*2;e.bar([0,1.46,0],[Math.cos(a)*.26,1.46,Math.sin(a)*.26],.008,Ct,4)}for(let o=0;o<12;o++){const a=o/12*Math.PI*2,r=Math.cos(a),s=Math.sin(a);e.tube([[r*.25,1.31,s*.25],[r*.14,1.02,s*.14],[r*.045,.83,s*.045]],.008,t,{n:3,steps:6}),o%2&&e.tube([[r*.15,1.31,s*.15],[r*.1,1.05,s*.1],[r*.04,.85,s*.04]],.007,t,{n:3,steps:5})}e.torus(0,.82,0,.33,.012,Ct,{n:4,m:24}),e.torus(0,.62,0,.33,.012,Ct,{n:4,m:24}),e.torus(0,.62,0,.16,.009,Ct,{n:4,m:18});for(let o=0;o<20;o++){const a=o/20*Math.PI*2,r=Math.cos(a),s=Math.sin(a);e.bar([r*.33,.62,s*.33],[r*.33,.82,s*.33],.006,Ct,4),o%2&&e.bar([0,.62,0],[r*.33,.62,s*.33],.007,Ct,4)}e.box(.12,.16,.02,0,1.6,0,{c:"#f1c322",m:U})},discTee(e){e.box(1.5,.12,3.6,0,-.02,0,{c:"#a29d93",m:st});for(let t=-2;t<=2;t++)e.box(1.46,.004,.02,0,.042,t*.7,{c:"#85817a",m:st})},discSign(e){e.box(.1,1.5,.1,0,.74,0,ms),e.box(.5,.62,.04,0,1.28,.06,{c:"#e4e0d2",m:$}),e.box(.5,.13,.045,0,1.52,.06,{s:6,m:$}),e.plate([[-.12,-.22],[-.04,-.22],[.02,0],[.12,.14],[.04,.16],[-.08,.02]],.046,.02,1.25,.06,{c:"#5c8a4a",m:$})}};for(const e of Wh)z1[`yardBoard${e}`]=t=>{for(const o of[-1,1])t.box(.07,.9,.07,o*.45,.45,0,ms);t.box(1.3,.72,.05,0,1.05,0,Ln);for(const o of[.032,-.032])Vh(t,e,0,1.05,o,.46,{c:"#1a1c1e",m:$})};const jh={teeMarker:80,teeSign:150,ballWasher:110,yardPost:150,rake:60,puttFlag:100,bagStand:100,cart:240,discBasket:200,discTee:150,discSign:140},qh=new Set(["teeMarker","rake","puttFlag","discTee"]);function N1(e){const t={};for(const[o,a]of Object.entries(z1)){const r=new mt;a(r),t["golf."+o]=e(r.build(),jh[o]??220,!qh.has(o))}return t}const lp=Object.freeze(Object.defineProperty({__proto__:null,golfPieces:N1},Symbol.toStringTag,{value:"Module"})),vo={c:"#8c9296",m:Q},mo={c:"#25282b",m:Q},Yh={c:"#ecebe6",m:U},l0={c:"#2f5a35",m:ue},tn={c:"#1a1b1d",m:$},O1={c:"#6f5238",m:Xe},Kh=["abcdef","bc","abged","abgcd","fgbc","afgcd","afgedc","abc","abcdefg","abcdfg"];function Xh(e,t,o,a,r,s,n,i=.012){const l=s*.56,c=s*.17,f=l+c*1.3;[...String(t)].forEach((d,h,u)=>{const p=o+(h-(u.length-1)/2)*f,g=(m,v,x)=>e.box(x?l:c,x?c:s/2,i,p+m,a+v,r,n);for(const m of Kh[Number(d)]??"")({a:()=>g(0,s/2-c/2,!0),d:()=>g(0,-s/2+c/2,!0),g:()=>g(0,0,!0),b:()=>g(l/2-c/2,s/4,!1),c:()=>g(l/2-c/2,-s/4,!1),f:()=>g(-l/2+c/2,s/4,!1),e:()=>g(-l/2+c/2,-s/4,!1)})[m]()})}const H1={netPole(e){e.post(0,0,0,40,.42,vo,10,.2),e.box(1.1,.25,1.1,0,.1,0,{c:"#9c978c",m:st}),e.bar([-.9,39.6,0],[.9,39.6,0],.07,vo,6),e.ball(0,40.05,0,.22,vo,8,5)},flood(e){e.bar([0,20,0],[0,20,.7],.06,mo,6);for(const t of[-.55,.55])e.box(.7,.55,.3,t,20.1,.85,mo,{rx:.5}),e.add(e.place(new Do(.6,.45),t,19.98,1,.5),{c:"#f6f2e2",m:jt})},target(e){const t={s:6,m:U},o={c:"#bfc3bd",m:ue};e.lathe([[1,0],[1,.34],[.985,.43],[.95,.46],[.915,.4]],t,40),e.lathe([[.915,.4],[.66,.29]],o,40),e.lathe([[.66,.29],[.6,.265]],t,40),e.lathe([[.6,.265],[.31,.14]],o,40),e.lathe([[.31,.14],[.27,.122]],{c:"#f1f0ea",m:U},40),e.lathe([[.27,.122],[.09,.05]],o,32),e.lathe([[.09,.05],[.07,.03],[0,.03]],{c:"#16171a",m:$},16);for(let a=0;a<16;a++){const r=a/16*Math.PI*2,s=Math.cos(r),n=Math.sin(r);e.bar([s*.91,.405,n*.91],[s*.1,.06,n*.1],.004,{c:"#9fa39d",m:U},3)}},balls(e){let t=7;const o=()=>(t=t*16807%2147483647,t/2147483647);for(let a=0;a<36;a++){const r=o()*6.283,s=Math.sqrt(o())*3.2;e.ball(Math.cos(r)*s,.021,Math.sin(r)*s,.021,{c:a%9?"#f2f1ea":"#e9c43a",m:U},5,3)}},picker(e){const t={c:"#3d6b3e",m:U};for(const o of[-.5,.5])for(const a of[-.75,.8])e.add(e.place(new Ze(.24,.24,.18,12),o,.24,a,0,0,Math.PI/2),tn);e.box(1.15,.12,2.1,0,.34,0,mo),e.box(1.1,.5,.8,0,.62,.6,t),e.box(1,.14,.5,0,.74,-.25,{c:"#d9d3c4",m:ue});for(const o of[-.55,.55])for(const a of[-.75,.95])e.bar([o,.4,a],[o,1.9,a*.95],.025,vo,5);for(const o of[1.2,1.6,1.9])e.bar([-.55,o,-.75],[.55,o,-.75],.015,vo,4),e.bar([-.55,o,.95],[.55,o,.95],.015,vo,4),e.bar([-.55,o,-.75],[-.55,o,.95],.015,vo,4),e.bar([.55,o,-.75],[.55,o,.95],.015,vo,4);e.box(1.2,.04,1.8,0,1.92,.1,vo),e.bar([0,.3,-1.05],[0,.3,-1.7],.03,mo,5);for(const o of[-1.05,0,1.05])e.add(e.place(new Ze(.22,.22,.9,10),o,.22,-2.1,0,0,Math.PI/2),{c:"#b9bec0",m:Q}),e.bar([o,.45,-2.1],[0,.32,-1.7],.02,mo,4)},bay(e){e.box(1.6,.03,1.6,0,.015,.6,l0),e.post(0,.03,.6,.05,.02,tn,6),e.box(.55,1.1,.45,-1.5,.55,.2,{s:5,m:U}),e.box(.42,.3,.03,-1.5,1.25,.44,{c:"#2c4f6e",m:jt}),e.box(1.1,.65,.05,1.4,1.55,-.9,{c:"#33597a",m:jt}),e.box(1.16,.7,.04,1.4,1.55,-.93,mo),e.post(1.6,0,-.9,1.15,.03,mo,6),e.box(2.6,.42,.85,0,.21,-2.6,{s:4,m:ue}),e.box(2.6,.5,.2,0,.62,-2.95,{s:4,m:ue}),e.box(1.2,.05,.6,0,.45,-1.7,O1),e.post(0,0,-1.7,.43,.05,mo,6)},stall(e){e.box(1.5,.025,1.5,0,.0125,0,l0),e.post(0,.025,.2,.04,.018,tn,6),e.box(.4,.12,.3,-.55,.06,-.45,{c:"#2a2c2f",m:U});for(let t=0;t<7;t++)e.ball(-.65+t%4*.07,.15,-.5+Math.floor(t/4)*.08,.021,{c:"#f2f1ea",m:U},5,3);e.box(.05,1.05,1.3,1.5,.52,-.1,{c:"#5a6a5e",m:U}),e.box(.08,.06,1.32,1.5,1.07,-.1,mo)}};for(const e of[50,75,100,125,150,175,200,250,300])H1[`yard${e}`]=t=>{for(const o of[-1,1])t.box(.12,1.9,.12,o*1.15,.95,0,O1);t.box(2.8,1.4,.08,0,1.95,0,Yh),t.box(2.84,.12,.1,0,2.7,0,{c:"#b3271f",m:U});for(const o of[.045,-.045])Xh(t,e,0,1.9,o,.95,{c:"#151719",m:$},.014)};const Zh={windmill(e){e.lathe([[.55,0],[.45,1.4],[.3,1.6],[0,1.6]],{s:5,m:Xe},8),e.lathe([[.34,1.6],[0,2.05]],{s:4,m:U},8);for(let t=0;t<4;t++){const o=t*Math.PI/2+.3;e.box(.12,.9,.03,Math.cos(o)*0,1.55+Math.sin(o)*.45,.4,{s:6,m:Xe},{rx:0})}e.box(.36,.5,.05,0,.25,.5,{c:"#141516",m:$})},bridge(e){e.sheet([[[-.7,.02,-.9],[.7,.02,-.9]],[[-.7,.35,0],[.7,.35,0]],[[-.7,.02,.9],[.7,.02,.9]]],.05,{s:2,m:Xe});for(const t of[-.72,.72])e.tube([[t,.3,-.9],[t,.75,0],[t,.3,.9]],.03,{s:1,m:Xe},{n:5,steps:8})},rocks(e){for(const[t,o,a]of[[0,0,.5],[.55,.2,.35],[-.4,.3,.3],[.2,-.45,.28]])e.ball(t,a*.55,o,a,{c:"#8a8378",m:st},7,5,.75)},lighthouse(e){e.lathe([[.45,0],[.32,1.6],[.36,1.65],[.36,1.7],[0,1.7]],{c:"#e8e6e0",m:U},12);for(const t of[.4,1])e.lathe([[.43-t*.075,t],[.4-t*.075,t+.25]],{c:"#b3271f",m:U},12);e.post(0,1.7,0,.35,.22,{c:"#f6f2e2",m:jt},10),e.lathe([[.26,2.05],[0,2.35]],{c:"#b3271f",m:U},10)}},Jh={netPole:1400,flood:600,target:420,balls:120,picker:260,bay:220,stall:180};function U1(e){const t={};for(const[o,a]of Object.entries(H1)){const r=new mt;a(r),t["range."+o]=e(r.build(),Jh[o]??420,!/balls|target/.test(o))}for(const[o,a]of Object.entries(Zh)){const r=new mt;a(r),t["mini."+o]=e(r.build(),160,!0)}return t}const cp=Object.freeze(Object.defineProperty({__proto__:null,rangePieces:U1},Symbol.toStringTag,{value:"Module"}));function ri(){const e=new Map,t=new Map,o=(r,s,n)=>(r.has(s)||r.set(s,Wr(n(),s)),r.get(s)),a=r=>Math.round(r/20)*20;return{make:(r,s,n=!0)=>({geometry:r,material:o(e,a(s),l1),range:a(s),castShadow:n}),makeNet:(r,s)=>({geometry:r,material:o(t,a(s),()=>c1({instanced:!0})),range:a(s),castShadow:!1})}}function _h(e=ri()){const{make:t,makeNet:o}=e;return{...Th(t),...Lh(t,o),...Hh(t),...N1(t),...U1(t)}}const fp=Object.freeze(Object.defineProperty({__proto__:null,createRecreationPrototypes:_h,pieceFactories:ri},Symbol.toStringTag,{value:"Module"})),Ht={c:"#9a7350",m:Xe},c0={c:"#6a4d36",m:Xe},Bo={c:"#e6e3dc",m:$},Aa={c:"#a5abae",m:Q},wt={c:"#222528",m:Q},f0={c:"#9aa09f",m:Q},$h={c:"#5a5652",m:st},e3={c:"#8d867b",m:st},t3={c:"#3d2e22",m:st},o3={c:"#48683a",m:$},a3={c:"#57a9b8",m:U},$o={s:5,m:$},$r={s:1,m:$},r3=(e,t,o)=>[[-e/2,0],[e/2,0],[e/2,t],[0,o],[-e/2,t]],G1={shed(e){e.plate(r3(2.4,1.9,2.65),3,0,.08,0,$o),e.box(2.4+.1,.1,3+.1,0,.05,0,c0);for(const n of[-1,1])e.sheet([[[n*(2.4/2+.16),1.9-.03,3/2+.16],[n*(2.4/2+.16),1.9-.03,-3/2-.16]],[[0,2.65+.14,3/2+.16],[0,2.65+.14,-3/2-.16]]].map(i=>n>0?i:i.slice().reverse()),.06,$h);for(const n of[-1,1])for(const i of[-1,1])e.box(.09,1.9,.09,n*(2.4/2),.08+1.9/2,i*(3/2),$r);const s=3/2+.015;e.box(1.34,1.72,.04,0,.96,s,$r);for(const n of[-1,1])e.box(.6,1.62,.05,n*.31,.95,s+.012,$o),e.beam([n*.06,.2,s+.045],[n*.56,1.7,s+.045],.07,.02,$r),e.box(.05,.12,.06,n*.06,.98,s+.04,wt);for(let n=0;n<7;n++)for(const i of[-1,1])e.box(.008,.012,3-.1,i*(2.4/2+.003),.35+n*.24,0,{c:"#4c4a46",m:$});e.box(.5,.42,.03,-2.4/2,1.3,.1,{c:"#39464c",m:U},{ry:Math.PI/2}).box(.58,.5,.02,-2.4/2,1.3,.1,$r,{ry:Math.PI/2})},trampoline(e){e.disc(0,.88,0,1.95-.28,{c:"#121315",m:ue},28),e.lathe([[1.95-.3,.88+.01],[1.95-.28,.88+.04],[1.95+.06,.88+.045],[1.95+.08,.88+.005]].reverse(),{s:3,m:ue},24),e.torus(0,.88-.03,0,1.95,.028,Aa,{n:4,m:24});for(let a=0;a<4;a++){const r=a/4*Math.PI*2+.39,s=r+.62,n=i=>[Math.cos(i)*1.95,0,Math.sin(i)*1.95];e.bar([n(r)[0],.03,n(r)[2]],[n(s)[0],.03,n(s)[2]],.024,Aa,5);for(const i of[r,s])e.bar([n(i)[0],.03,n(i)[2]],[n(i)[0],.88-.03,n(i)[2]],.024,Aa,5)}for(let a=0;a<8;a++){const r=a/8*Math.PI*2+.39,s=Math.cos(r),n=Math.sin(r);e.tube([[s*(1.95+.02),.2,n*(1.95+.02)],[s*(1.95+.06),1.2,n*(1.95+.06)],[s*(1.95+.02),2.4,n*(1.95+.02)],[s*(1.95-.16),2.62,n*(1.95-.16)]],.024,{c:"#26282b",m:ue},{n:4,steps:6})}e.torus(0,2.6,0,1.95-.16,.014,{c:"#26282b",m:ue},{n:3,m:24})},trampolineNet:null,roundPool(e){e.lathe([[.985,0],[1,.03],[1,1.26],[1,1.28]],{s:5,m:Q},32),e.lathe([[1.035,1.26],[1.04,1.3],[.955,1.31],[.95,1.2]],Bo,32),e.disc(0,1.16,0,.965,a3,32);for(let t=0;t<12;t++){const o=t/12*Math.PI*2;e.box(.035,1.28,.05,Math.cos(o)*1.012,.64,Math.sin(o)*1.012,Bo,{ry:-o})}},poolSteps(e){for(const t of[-1,1])e.bar([t*.28,0,-.45],[t*.28,2,-.02],.022,Bo,6),e.bar([t*.28,0,.4],[t*.28,2,.1],.022,Bo,6);for(let t=1;t<5;t++)e.box(.54,.03,.11,0,t*.27,-.45+t*.06,Bo),e.box(.54,.03,.11,0,t*.27,.4-t*.045,Bo)},playset(e){for(const o of[-.7,.7])for(const a of[-.7,.7])e.box(.1,2.5,.1,o-1.3,1.25,a,Ht);for(let o=-4;o<=4;o++)e.box(1.5,.035,.15,-1.3,1.35,o*.165,Ht);for(const o of[-.72,.72])for(let a=0;a<6;a++)e.box(.1,.75,.025,-1.9+a*.24,1.8,o,Ht);for(let o=0;o<6;o++)e.box(.025,.75,.1,-2.02,1.8,-.6+o*.24,Ht);for(const o of[-1,1])e.sheet([[[.2,2.42,o*1],[-2.8+0,2.42,o*1]],[[.2,3.1,0],[-2.8,3.1,0]]].map(a=>o>0?a:a.slice().reverse()),.03,{s:4,m:ue});const t=[[1.38,.75],[1.34,.95],[1,1.4],[.55,2],[.25,2.5],[.2,2.9]].map(([o,a])=>[[-1.04,o+.14,a],[-1.06,o,a],[-1.54,o,a],[-1.56,o+.14,a]]);e.sheet(t,.018,{s:3,m:U});for(const o of[-1,1])e.beam([-2.05-.65,0,o*.28],[-2.02,1.35,o*.28],.05,.09,Ht);for(let o=1;o<5;o++)e.box(.04,.05,.6,-2.7+o*.14,o*.28,0,Ht);e.beam([-.7,2.3,0],[2.6,2.3,0],.1,.16,Ht);for(const o of[-1,1])e.beam([2.55,2.28,0],[2.75,0,o*1.15],.1,.1,Ht);e.beam([2.65,1.1,-.6],[2.65,1.1,.6],.05,.1,Ht);for(const o of[.45,1.7]){for(const a of[-1,1])e.bar([o+a*.22,2.24,0],[o+a*.22,.55,0],.01,Aa,4);e.box(.46,.03,.16,o,.54,0,{s:6,m:U})}},gardenBed(e){for(const t of[-1,1])e.box(1.02,.3,.04,0,.15,t*.49,Ht),e.box(.03,.3,.96,t*.495,.15,0,Ht);e.box(.96,.02,.94,0,.25,0,t3);for(let t=0;t<10;t++){const o=-.4+t%5*.2,a=t<5?-.22:.22,r=.16+t*37%7*.03;e.add(e.place(new Na(.1,0),o,.25+r*.5,a),t%3?o3:{c:"#5d7d3c",m:$})}},firePit(e){e.lathe([[.36,.02],[.36,.36],[.56,.38],[.6,.34],[.6,0]].reverse(),e3,14),e.disc(0,.1,0,.4,{c:"#191715",m:$},14);for(const t of[0,1.1,2.2])e.bar([Math.cos(t)*-.3,.12,Math.sin(t)*-.3],[Math.cos(t)*.3,.2,Math.sin(t)*.3],.05,c0,6,!0)},lawnChair(e){for(let t=0;t<4;t++)e.box(.5,.025,.1,0,.36-t*.02,.2-t*.12,$o,{rx:.16});for(let t=-2;t<=2;t++)e.box(.1,.75,.022,t*.11,.66,-.34,$o,{rx:-.38});for(const t of[-1,1])e.box(.13,.025,.66,t*.32,.56,-.02,$o),e.box(.07,.56,.025,t*.31,.28,.26,$o),e.beam([t*.27,.4,.28],[t*.27,.08,-.42],.025,.11,$o)},acUnit(e){e.box(1,.1,1,0,.02,0,{c:"#a39e94",m:st}),e.box(.76,.74,.76,0,.46,0,f0);for(let t=0;t<9;t++)for(const o of[-1,1])e.box(.7,.012,.012,0,.18+t*.07,o*.384,wt),e.box(.012,.012,.7,o*.384,.18+t*.07,0,wt);e.lathe([[.34,.83],[.34,.86],[.3,.86],[.28,.84]],wt,18),e.disc(0,.838,0,.3,{c:"#191a1b",m:$},18);for(let t=0;t<4;t++)e.box(.62,.01,.02,0,.865,0,wt,{ry:t*Math.PI/4});e.bar([.3,.3,-.38],[.3,.3,-.8],.02,Aa,5)},cart(e){const t=[[.02,.21,.25],[.5,.25,.29],[.98,.29,.34]];for(const[a,r,s]of t.slice(0,0))e.box(r,a,s,0,0,0,wt);const o=([a,r,s])=>[[r,a,s],[-r,a,s],[-r,a,-s],[r,a,-s],[r,a,s]];e.sheet(t.map(o),.015,{s:1,m:U}),e.box(.62,.06,.74,0,1,0,{s:1,m:U},{rx:.04}),e.box(.5,.04,.06,0,1,-.39,{s:1,m:U});for(const a of[-1,1])e.add(e.place(new Ze(.12,.12,.05,12),a*.24,.12,-.27,0,0,Math.PI/2),wt);e.box(.3,.2,.02,0,.72,.315,{c:"#d8d6cf",m:$},{rx:-.08})},driveHoop(e){e.post(0,0,-.45,2.6,.06,wt,8),e.bar([0,2.55,-.45],[0,3.35,-.04],.045,wt,7),e.bar([0,2.2,-.45],[0,2.85,-.04],.03,wt,6),e.box(1.3,.86,.03,0,3.36,0,{c:"#e4e6e6",m:U});for(const[t,o,a,r]of[[0,3.2,.6,.03],[0,3.58,.6,.03],[-.3,3.39,.03,.4],[.3,3.39,.03,.4],[0,3.78,1.3,.03],[0,2.94,1.3,.03],[-.64,3.36,.03,.86],[.64,3.36,.03,.86]])e.box(a,r,.034,t,o,0,{s:3,m:U});e.torus(0,3.05,.38,.2286,.013,{c:"#c9521f",m:Q},{n:5,m:16}),e.box(.14,.08,.18,0,3.05,.08,{c:"#c9521f",m:Q});for(let t=0;t<8;t++){const o=t/8*Math.PI*2,a=(t+.5)/8*Math.PI*2;e.bar([Math.cos(o)*.22,3.04,.38+Math.sin(o)*.22],[Math.cos(a)*.14,2.7,.38+Math.sin(a)*.14],.006,Bo,3),e.bar([Math.cos(a)*.22,3.04,.38+Math.sin(a)*.22],[Math.cos(o)*.14,2.7,.38+Math.sin(o)*.14],.006,Bo,3)}},grill(e){e.box(1.2,.05,.5,0,.86,0,wt),e.box(.66,.28,.52,0,.98,0,wt),e.add(e.place(new Ze(.26,.26,.66,10,1,!1,0,Math.PI),0,1.1,0,0,0,Math.PI/2),f0),e.bar([-.22,1.2,.28],[.22,1.2,.28],.014,Aa,5),e.box(.7,.56,.46,0,.46,0,{c:"#33373a",m:Q});for(const t of[-1,1])for(const o of[-.2,.2])e.box(.04,.84,.04,t*.5,.42,o,wt)},patioSet(e){e.box(1.5,.04,.95,0,.72,0,{s:1,m:Q});for(const t of[-.65,.65])for(const o of[-.4,.4])e.box(.05,.72,.05,t,.36,o,{s:1,m:Q});for(const[t,o,a]of[[-.42,.78,Math.PI],[.42,.78,Math.PI],[-.42,-.78,0],[.42,-.78,0]]){const r=a?1:-1;e.box(.46,.05,.46,t,.43,o,{s:5,m:ue}),e.box(.46,.5,.04,t,.7,o+r*.23,{s:5,m:ue});for(const s of[-1,1])for(const n of[-1,1])e.box(.03,.42,.03,t+s*.2,.21,o+n*.2,{s:1,m:Q})}}};delete G1.trampolineNet;const s3={shed:300,trampoline:200,roundPool:260,poolSteps:140,playset:240,gardenBed:140,firePit:120,lawnChair:100,acUnit:110,cart:130,driveHoop:170,grill:110,patioSet:130};function n3(e=ri()){const t={};for(const[c,f]of Object.entries(G1)){const d=new mt;f(d),t["yard."+c]=e.make(d.build(),s3[c],!0)}const o=1.95,a=24,r=[],s=[],n=[],i=[];for(let c=0;c<=a;c++){const f=c/a*Math.PI*2,d=Math.cos(f),h=Math.sin(f);for(const[u,p]of[[.92,o-.16],[2.6,o-.16]])r.push(d*p,u,h*p),s.push(d,0,h),n.push(f*o,u);if(c<a){const u=c*2;i.push(u,u+1,u+2,u+1,u+3,u+2)}}const l=new Te;return l.setAttribute("position",new pe(r,3)),l.setAttribute("normal",new pe(s,3)),l.setAttribute("uv",new pe(n,2)),l.setAttribute("color",new pe(new Float32Array(r.length).fill(1),3)),l.setIndex(i),l.computeBoundingSphere(),t["yard.trampolineNet"]=e.makeNet(l,160),t}const dp=Object.freeze(Object.defineProperty({__proto__:null,createYardPrototypes:n3},Symbol.toStringTag,{value:"Module"})),i3=[[1,1],[1,3],[2,2],[1,4],[2,6],[2,12],[2,24]],l3=(e,t,o)=>"table"+e+"x"+t+(o?"Poly":"Mono"),Re={c:"#959c9c",m:Q},W1={s:1,m:Q},bo={c:"#343a3c",m:ka},d0="#eceee6",c3={c:"#bdc8bf",m:U},on={c:"#c3d4d4",m:U},ft={c:"#7f8581",m:Q};function f3(e,t,o,a){const r={c:a?"#263f62":"#242e39",m:U},s=(n,i,l,c,f,d)=>e.sheet([l,c].map(h=>[i,n].map(u=>[u,f-h,h])),.012,d);s(-.5,.5,-.5,.5,0,W1);for(const n of[-.46,.46])e.beam([n,.485,-.5],[n,-.515,.5],.013,.04,Re);for(let n=0;n<t;n++)for(let i=0;i<o;i++){const l=-.5+i/o,c=-.5+n/t;s(l+.012/o,l+.985/o,c+.017/t,c+.975/t,.018,r)}}function h0(e,t){e.box(1,1.08,t?.037:.028,0,.46,0,Re),e.box(t?1.55:1.25,.075,.07,0,.015,0,ft),e.box(1.35,.033,.055,0,.986,0,Re),e.beam([0,.99,t?-.77:-.47],[0,.91,t?.2:.47],.55,.045,Re),e.beam([0,.44,0],[0,.96,t?-.54:.39],.48,.035,Re)}function es(e,t,o=t){e.box(.94,.13,.92,0,.065,0,ft),e.box(1,.76,1,0,.49,0,{s:1,m:Q}),e.box(1.025,.065,1.025,0,.9,0,Re);for(let a=0;a<5;a++)e.box(.58,.035,.018,-.14,.3+a*.086,.502,bo);for(const a of o?[-.24,.24]:[0]){const r=o?.22:.34;e.post(a,.925,0,.09,r,Re,12),e.disc(a,1.017,0,r*.85,bo,12);for(let s=0;s<3;s++)e.box(r*1.67,.012,.034,a,1.022,0,ft,{ry:s*Math.PI/3})}}function an(e,t){const o=t==="gable"?[[-.5,0],[-.5,.62],[0,1],[.5,.62],[.5,0]]:t==="gothic"?[[-.5,0],[-.49,.39],[-.37,.69],[-.17,.9],[0,1],[.17,.9],[.37,.69],[.49,.39],[.5,0]]:Array.from({length:11},(a,r)=>[-Math.cos(r*Math.PI/10)*.5,Math.sin(r*Math.PI/10)]);e.plate(o,1,0,-.012,0,{s:1,m:U});for(const a of[-.5,-.25,0,.25,.5])for(let r=1;r<o.length;r++){const[s,n]=o[r-1],[i,l]=o[r];e.beam([s,n,a],[i,l,a],.009,.009,W1)}for(const[a,r]of[o[1],o[Math.floor(o.length/2)],o.at(-2)])e.box(.012,.016,1.003,a,r,0,Re);for(const a of[-.496,.496])e.box(.016,.1,1,a,.035,0,ft)}const Q1={rackBent:e=>h0(e,!1),carportBent:e=>h0(e,!0),inverter(e){e.box(1,.12,1,0,.06,0,"#b2aba0"),e.box(.82,.8,.8,0,.52,0,c3),e.box(.87,.08,.87,0,.95,0,Re);for(let t=0;t<4;t++)e.box(.55,.033,.015,0,.42+t*.09,.405,bo)},fence(e){for(const t of[-.49,0])e.box(.012,1.06,.5,t,.47,0,Re);for(const t of[.12,.51,.92])e.box(1,.018,.16,0,t,0,Re);for(let t=0;t<8;t++){const o=-.5+t/8;e.beam([o,.12,0],[o+.125,.51,0],.003,.009,Re),e.beam([o,.51,0],[o+.125,.12,0],.003,.009,Re)}},hvac:e=>es(e,!1),hvacTwin:e=>es(e,!1,!0),coolingCell:e=>es(e,!0),coolingSingle:e=>es(e,!0,!1),duct(e){e.box(1,.68,.84,0,.61,0,Re);for(const t of[-.43,0,.43])e.box(.023,.73,.91,t,.61,0,ft),e.box(.063,.23,1,t,.115,0,bo)},walkway(e){for(const t of[-.375,-.125,.125,.375])e.box(.236,.98,1,t,.5,0,"#a29f93")},stack(e){e.box(1,.08,1,0,.04,0,ft),e.post(0,.06,0,.8,.24,Re,10),e.post(0,.87,0,.11,.4,ft,10,.25),e.disc(0,.985,0,.2,bo,10)},curb(e){e.box(1,1,1,0,.5,0,ft),e.box(1.05,.15,1.05,0,.08,0,bo)},hoodStack(e){e.box(1,.08,1,0,.04,0,ft),e.post(-.16,.06,0,.72,.23,Re,10),e.box(.75,.3,.54,.02,.81,0,Re),e.box(.37,.38,.56,.23,.68,0,ft)},dome(e){e.box(1,.27,1,0,.135,0,ft),e.box(.96,.1,.96,0,.31,0,Re),e.ball(0,.34,0,.47,on,10,5,1.3)},flatLight(e){e.box(1,.66,1,0,.33,0,ft),e.box(.91,.25,.91,0,.77,0,on),e.box(.024,.05,.93,0,.91,0,Re)},ridgeLight(e){e.box(1,.23,1,0,.115,0,ft),e.plate([[-.48,.23],[0,1],[.48,.23]],.94,0,0,0,on),e.box(.026,.05,1,0,.985,0,Re)},planting(e){e.box(1,.4,1,0,.2,0,"#635e4e"),e.box(.985,.48,.985,0,.63,0,"#68804f");for(let t=0;t<7;t++)e.ball(Math.sin(t*41)*.39,.82,Math.cos(t*69)*.35,.082,t%2?"#7e8b55":"#597249",5,3,1.1)},terrace(e){e.box(1,.16,1,0,.08,0,"#b9b0a1");for(const t of[-.36,.34])e.box(.17,.46,.25,t,.38,-.33,"#8e8272"),e.ball(t,.69,-.33,.098,"#61724e",7,4,2.6);e.post(0,.16,.15,.52,.018,Re,6),e.post(0,.68,.15,.05,.105,"#897461",10);for(const t of[-.16,.16])e.box(.083,.09,.15,t,.49,.15,ft),e.box(.02,.38,.15,t*1.23,.62,.15,ft),e.box(.045,.3,.085,t,.31,.15,Re)},pool(e){e.box(1,.8,1,0,.4,0,"#d0c7ae"),e.box(.94,.05,.9,0,.81,0,"#3c9ca9");for(const t of[-.44,.44])e.box(.94,.07,.013,0,.85,t,"#6dafa9")},helipad(e){e.post(0,0,0,.5,.5,"#747979",36),e.torus(0,.58,0,.431,.009,"#e3c75c",{m:36,n:3});for(const t of[-.095,.095])e.box(.045,.08,.32,t,.63,0,d0);e.box(.17,.08,.045,0,.63,0,d0)},gable:e=>an(e,"gable"),gothic:e=>an(e,"gothic"),tunnel:e=>an(e,"tunnel"),endDoor(e){e.box(1,1,1,0,.5,0,bo);for(const t of[-.24,.24])e.box(.44,.89,.2,t,.47,.54,"#557777");e.box(.04,.14,.16,.07,.46,.69,bo)},ridgeVent(e){e.box(1,.55,1,0,.275,0,bo),e.box(1.14,.19,1.03,0,.8,0,Re,{rz:.24})}};for(const[e,t]of i3)for(const o of[!1,!0])Q1[l3(e,t,o)]=a=>f3(a,e,t,o);const d3=/^(dome|flatLight|stack|hoodStack|duct|walkway|curb|endDoor|ridgeVent|helipad|inverter)$/;function h3({make:e}){const t={};for(const[o,a]of Object.entries(Q1)){const r=new mt;a(r);const s=d3.test(o);t["roof."+o]=e(r.build(),o.startsWith("table")||["gable","gothic","tunnel"].includes(o)?850:s?280:400,!s)}return t}const hp=Object.freeze(Object.defineProperty({__proto__:null,createRooftopPrototypes:h3},Symbol.toStringTag,{value:"Module"})),j={c:"#f4f2eb",m:Q},q={c:"#989e9c",m:Q},ee={c:"#414749",m:Q},Fa={c:"#292c2c",m:ka},qt={c:"#384f59",m:U},vt={c:"#d0cabc",m:st},Oo={c:"#b09473",m:Xe},V1={c:"#f4e1a4",m:jt},Es={s:1,m:Q},u0={c:"#50655e",m:U};function ko(e,t,o=1.16,a=.49,r=!1){const s=a,n=r?ee:Fa,i=r?.09:.22;e.bar([-o,s,t],[o,s,t],a*.26,ee,6);for(const l of[-1,1])e.bar([l*(o-i),s,t],[l*(o+.015),s,t],a,n,10,!0),r||e.bar([l*(o+.018),s,t],[l*(o+.045),s,t],a*.48,q,6,!0)}function j1(e,t,o,a,r=j){e.bar([0,t,-o/2+a*.52],[0,t,o/2-a*.52],a,r,14);for(const s of[-1,1]){const n=s*(o/2-a*.52);e.bar([0,t,n],[0,t,n+s*a*.35],a*.92,r,14,!0),e.bar([0,t,n+s*a*.34],[0,t,n+s*a*.52],a*.63,r,12,!0)}}function q1(e,t,o,a,r=.05){e.box(t,o,a,0,r+o/2,0,j).box(t+.16,.15,a+.18,0,r+o+.035,0,q),e.box(.96,Math.min(2,o-.2),.06,-t*.22,r+Math.min(2,o-.2)/2,a/2,ee);for(const s of[-.25,.24])e.box(.05,.83,a*.2,t/2,r+o*.61,a*s,qt)}const u3={fleet:{dryVan:[2.59,4.11,16.15,"Dry van"],reefer:[2.59,4.11,16.15,"Refrigerated trailer"],flatbed:[2.59,1.55,16.15,"Flatbed trailer"],tanker:[2.55,3.7,16.15,"Tank trailer"],chassis:[2.48,1.35,16.15,"Container chassis"],container:[2.44,2.59,12.19,"Intermodal container"],doors:[2.48,2.72,.12,"Trailer doors"],reeferUnit:[1.96,1.85,.62,"Trailer refrigeration unit"],rollDoor:[2.46,2.68,.1,"Roll-up rear door"],schoolBus:[2.55,3.2,11.6,"School bus"],transitBus:[2.59,3.3,12.2,"Transit bus"],rv:[2.5,3.35,9,"Motorhome"],boat:[2.45,2.65,7.4,"Boat on trailer"],cargoVan:[2.03,2.75,6.1,"High-roof cargo van"]},freight:{hopperBay:[2.65,1.05,3.4,"Hopper discharge bay"],bulkLoad:[2.72,.85,12,"Bulk coal load"],wearPatch:[.04,.62,3.2,"Weathered lettering panel"],boxcar:[3.16,4.65,16.8,"Boxcar"],coveredHopper:[3.15,4.65,17.7,"Covered hopper"],openHopper:[3.12,3.75,15,"Open hopper"],tankCar:[3.03,4.45,17.5,"Tank car"],gondola:[3.05,3.1,16,"Gondola"],wellCar:[3.05,1.45,18.3,"Intermodal flat car"],autorack:[3.12,5.8,26.8,"Autorack"],locomotive:[3.1,4.85,21,"Road-switcher locomotive"],truck:[2.17,1.15,2.9,"Freight car truck"]},station:{platform:[4,.65,12,"Side platform section"],island:[6,.65,12,"Island platform section"],ramp:[4,.65,7.8,"Platform end ramp"],canopy:[4.2,3.9,12,"Platform canopy"],shelter:[1.6,2.5,3.6,"Passenger shelter"],stationSign:[.18,2.4,2.5,"Station name board"],bench:[.64,.9,2.1,"Platform bench"],lamp:[1.2,5.4,.4,"Platform lamp"]},utility:{mast:[.55,15,.55,"Lightning mast"],switchBank:[5.8,3.8,1.4,"Disconnect switches"],dropLine:[6.1,8,36,"Three-phase line drop"],portal:[11,8,1.3,"Dead-end gantry"],busBay:[10,5.4,7,"Three-phase bus bay"],breaker:[4.8,3.2,2,"Circuit breaker bank"],transformer:[5.4,4.8,5.8,"Power transformer"],controlHouse:[5,3.5,9,"Relay house"],padGear:[1.6,1.5,1.25,"Pad-mounted switchgear"],basinDeck:[24,.45,32,"Treatment basin service deck"],clarifier:[24,1.4,24,"Clarifier and scraper bridge"],aeration:[13,1.1,28,"Aeration basin"],digester:[18,7,18,"Covered digester"],pipeRack:[3.6,4,12,"Overhead process pipe rack"]},works:{pile:[12,4,12,"Aggregate stockpile"],windrow:[10,3.3,22,"Linear stockpile"],conveyor:[1.8,5,15,"Belt conveyor"],bin:[5.5,1.55,7,"Concrete push-wall bin"],excavator:[3,4.2,7.5,"Tracked excavator"],loader:[2.8,3.4,7,"Wheel loader"],dumpTruck:[2.65,3.4,8.4,"Dump truck"],siteTrailer:[3,3.3,10,"Site office trailer"],toilet:[1.17,2.3,1.17,"Portable toilet"],siltFence:[.15,.85,6,"Silt fence"],lumber:[2.2,1.45,5,"Banded lumber stack"],pipes:[2.5,1.8,6,"Nested pipe stack"],rtg:[19,17,78,"Terminal transfer gantry"],crane:[3.4,34,39,"Tower crane"]}},Lr=Object.fromEntries(Object.entries(u3).flatMap(([e,t])=>Object.entries(t).map(([o,[a,r,s,n]])=>[o,{key:o,kind:"industry."+o,group:e,name:n,w:a,h:r,l:s}]))),p0={dryVan:[12.2,14.63,16.15],reefer:[12.2,14.63,16.15],chassis:[12.2,16.15],flatbed:[12.2,14.63,16.15],tanker:[12.2,14,16.15],rv:[6.8,9,11.6],cargoVan:[5.2,6.1,7.1],schoolBus:[8.4,10.2,11.6],transitBus:[9.1,10.7,12.2],boat:[6.3,7.4,8.7],container:[6.06,12.19]},p3={};function g3(e){if(p0[e])return p0[e];const t=Lr[e];return t.group==="freight"&&!["truck","hopperBay","bulkLoad","wearPatch"].includes(e)?p3[e]??=[...new Set([15.3,t.l,17.8,19.76,25.3])].sort((o,a)=>o-a):null}function v3(e,t){return Lr[e].kind+(Math.abs(t-Lr[e].l)<.001?"":"."+Math.round(t*100))}function ta(e,t){e.box(2.84,.26,t-.65,0,1.25,0,ee);for(const o of[-1,1])e.box(.27,.24,.61,0,.9,o*(t/2-.15),ee)}function g0(e,t,o,a){for(const r of[-1,1]){e.box(.12,o,t-.62,r*1.48,1.4+o/2,0,j),e.box(3.04,o,.13,0,1.4+o/2,r*(t/2-.36),j);for(let s=0;s<9;s++)e.box(.1,o,.09,r*1.55,1.4+o/2,(s-4)*(t-.9)/8,q)}a||e.box(3.1,.19,t-.56,0,1.4+o,0,q)}function v0(e,t,o){ta(e,t);for(const a of[-1,1]){e.plate([[a*.62,1.24],[a*1.5,2.37],[a*1.48,2.58],[a*.56,1.44]],t-.84,0,0,0,j),e.box(.13,1.45,t-.8,a*1.49,3.02,0,j),e.box(2.94,2.19,.16,0,2.64,a*(t/2-.46),j);for(let r=-3;r<=3;r++)e.box(.14,1.5,.1,a*1.54,3.02,r*t*.127,q)}o&&(e.plate([[-1.55,3.71],[1.55,3.71],[.93,4.42],[-.93,4.42]],t-.83,0,0,0,j),e.box(.95,.16,t-2,0,4.48,0,q))}const m3={hopperBay(e){e.plate([[-1.32,.92],[1.32,.92],[.48,.06],[-.48,.06]],3.3,0,0,0,j),e.box(1.12,.16,2.69,0,.13,0,ee)},bulkLoad(e){e.plate([[-1.36,0],[1.36,0],[.9,.61],[.13,.84],[-.88,.64]],12,0,0,0,{c:"#555354",m:5})},wearPatch(e){for(const[t,o]of[[0,0],[1,.21],[2,-.16],[3,.24],[4,-.1]])e.box(.045,.29,.59,0,.29+o,(t-2)*.49,{c:t%2?"#cbac85":"#bdbfb3",m:0},{rx:t%2?.19:-.12})},truck(e){for(const t of[-.92,.92])ko(e,t,.76,.46,!0);for(const t of[-1,1])e.plate([[-1.37,.62],[-.9,.28],[.9,.28],[1.37,.62],[1.05,.91],[-1.05,.91]],.23,t*.92,0,0,ee,{ry:Math.PI/2});e.box(1.9,.32,1,0,.92,0,ee)},boxcar(e){const t=Lr.boxcar.l;ta(e,t),g0(e,t,3,!1);for(const o of[-1,1])e.box(.14,2.69,3.65,o*1.57,2.86,0,j),e.box(.08,.1,6.4,o*1.65,4.22,-1.2,ee)},gondola(e){ta(e,16),g0(e,16,1.66,!0),e.box(2.85,.12,15.3,0,1.4,0,Oo)},openHopper:e=>v0(e,15,!1),coveredHopper:e=>v0(e,17.7,!0),tankCar(e){ta(e,17.5),j1(e,2.78,16.5,1.48),e.post(0,4.17,0,.29,.46,q,10),e.box(.95,.08,2.25,.42,4.12,0,ee);for(const t of[-1,1])e.beam([1.48,1.31,t],[.93,4.28,t],.065,.07,q);for(let t=0;t<8;t++)e.box(.08,.065,2,1.47-t*.071,1.53+t*.35,0,q)},wellCar(e){ta(e,18.3),e.box(2.95,.15,17.5,0,1.46,0,Oo)},autorack(e){ta(e,26.8),e.plate([[-1.53,1.38],[1.53,1.38],[1.53,5.04],[1.08,5.73],[-1.08,5.73],[-1.53,5.04]],26.8-.75,0,0,0,q);for(const o of[-1,1]){for(let a=-6;a<=6;a++)e.box(.12,3.67,.13,o*1.53,3.2,a*2,j);for(const a of[1.55,2.81,4.12,5.04])e.box(.09,.12,26.8-.78,o*1.55,a,0,j)}},locomotive(e){ta(e,21),e.box(3.04,.34,20.25,0,1.55,0,j).box(1.93,2.43,13.5,0,2.91,-2.6,j),e.box(2.95,2.77,2.68,0,3.02,5.11,j).box(2.99,.17,3.1,0,4.46,5.11,q),e.box(1.96,1.52,2.52,0,2.48,7.6,j).box(2.66,.67,.05,0,3.84,6.46,ee);for(const t of[-1,1]){e.box(.09,.62,12.6,t*.99,2.7,-2.5,Es),e.box(.04,.7,1.73,t*1.49,3.85,5.01,ee).box(.05,.29,13.2,t*.97,2.07,-2.6,Es);for(let o=0;o<5;o++)e.box(.07,.96,.72,t*.98,3.3,-7.5+o*.93,ee);e.bar([t*1.46,2.6,-9.8],[t*1.46,2.6,3.6],.04,q,5);for(const o of[-9.7,-5,-.6,3.5])e.post(t*1.46,1.68,o,.95,.045,q,5)}for(const t of[-6.8,-4.7,-2.6])e.post(0,4.11,t,.18,.72,ee,10)}};function xs(e,t,o=!1){e.box(o?.55:1.05,.34,t-.45,0,1.13,0,ee);for(const a of[-t/2+2.05,-t/2+3.36])ko(e,a);for(const a of[-1,1])e.box(.13,1.18,.17,a*.84,.62,t*.26,q).box(.37,.07,.33,a*.84,.035,t*.26,ee),e.box(.1,.65,.11,a*.87,.83,-t/2+.18,ee);e.box(2.3,.14,.13,0,.48,-t/2+.14,q)}function m0(e,t=!1){xs(e,16.15),e.box(2.56,2.62,16.15,0,2.75,0,j),e.box(2.59,.1,16.15,0,4.06,0,q).box(2.59,.15,16.15,0,1.44,0,q);for(const a of[-1,1])for(let r=-6.9;r<7.8;r+=2.14)e.box(.026,2.39,.035,a*1.284,2.78,r,q);t&&e.bar([-.91,.81,2.15],[.91,.81,2.15],.29,q,8,!0)}function ts(e,t,o,a,r=!1,s=!1,n=!1){const i=r?1.65:n?.66:.18,l=t-i,c=r?1.61:s?1.4:1.32;for(const d of[-t*.3,t*.31])ko(e,d,o/2-.035,n?.36:.48);e.box(o,.72,t-.2,0,.9,0,j),e.box(o,a-1.12,l,0,(a+1.12)/2,-i/2,j),e.box(o+.015,.13,l-.05,0,a-.06,-i/2,q);const f=t/2-i+.02;e.box(o*.89,a*.24,.045,0,a*.71,f,qt),i>.5&&e.box(o*.95,.44,i,0,1.37,t/2-i*.5,j);for(const d of[-1,1]){const h=s?3:n?1:8,u=n?1.15:l*.91/h;for(let p=0;p<h;p++)e.box(.034,.71,u*.88,d*o/2,c+.41,n?f-.65:-t/2+l*.044+(p+.5)*u,qt);e.box(.035,r?.21:.24,l*.97,d*o/2,1.35,-i/2,Es),e.box(.27,.18,.06,d*o*.35,1.09,t/2-.07,V1)}if(s){for(const d of[-1,1]){e.box(.13,.16,l*.66,d*o*.51,a-.2,-.4,j);for(const h of[-2.3,-.7,.9])e.box(.04,.46,1.35,d*o*.5,.95,h,q)}e.box(o*.91,.89,.11,0,a*.73,f+.06,qt,{rx:-.1}),e.box(1.18,.28,1.36,0,a+.14,2.2,j)}if(r||e.box(o*.52,.22,t*.23,0,a+.08,-.8,q),r){e.box(o*.53,.53,.06,0,1.33,t/2,ee),e.box(.94,1.75,.04,0,1.89,-t/2,ee).box(.78,.73,.054,0,2.27,-t/2,qt);for(const d of[-1,1])e.box(.52,.7,.04,d*.84,2.26,-t/2,qt),e.box(.2,.15,.05,d*1.01,2.91,-t/2,{c:"#952c22"}),e.box(.15,.14,.05,d*.98,1.13,-t/2,{c:"#952c22"})}}const x3={dryVan:e=>m0(e),reefer:e=>m0(e,!0),flatbed(e){xs(e,16.15),e.box(2.59,.21,16.15,0,1.4,0,Oo)},chassis(e){xs(e,16.15,!0);for(const t of[-7.92,-2.35,5,7.92])e.box(2.43,.15,.22,0,1.31,t,q)},tanker(e){xs(e,16.15),j1(e,2.49,15.75,1.18),e.box(.57,.13,9.8,0,3.66,0,q);for(const t of[-3,2.9])e.post(0,3.62,t,.18,.29,ee,8)},reeferUnit(e){e.box(1.95,1.78,.59,0,.9,0,j);for(let t=0;t<5;t++)e.box(1.4,.11,.045,0,.45+t*.21,.3,ee)},rollDoor(e){e.box(2.46,2.64,.08,0,1.33,0,j);for(let t=0;t<9;t++)e.box(2.35,.034,.05,0,.2+t*.28,-.044,q);e.box(.48,.12,.09,0,.42,-.064,ee)},doors(e){for(const t of[-1,1])e.box(1.21,2.61,.07,t*.62,1.35,0,j),e.box(.043,2.5,.09,t*.59,1.35,-.042,q),e.box(.3,.06,.1,t*.49,.71,-.07,ee)},container(e){e.box(2.41,2.52,12.15,0,1.295,0,j);for(const t of[-1,1]){for(let o=0;o<20;o++)e.box(.045,2.3,.095,t*1.199,1.29,-5.64+o*.591,j);for(const o of[.062,2.526])e.box(.08,.124,12.19,t*1.18,o,0,q);e.box(.04,2.34,.08,t*.66,1.29,-6.065,q)}},schoolBus:e=>ts(e,11.6,2.55,3.2,!0),transitBus:e=>ts(e,12.2,2.59,3.18),rv:e=>ts(e,9,2.5,3.17,!1,!0),cargoVan:e=>ts(e,6.1,2.03,2.63,!1,!1,!0),boat(e){ko(e,-.6,.99,.32),e.beam([0,.42,3.65],[0,.42,-3],.21,.14,ee);const t=[[-3,1.04,.7],[-1.8,1.18,.55],[.8,1.12,.6],[2.35,.78,.92],[3.22,.025,1.58]];for(const o of[-1,1])e.sheet(t.map(([a,r,s])=>[[0,s,a],[o*r,1.63,a]]),.09,j);e.box(2.1,.16,3.4,0,1.49,-.55,q).box(1.55,.52,1.8,0,1.77,.11,j),e.box(1.51,.52,.11,0,2.23,.82,qt,{rx:-.32}).box(.45,.83,.46,0,1.49,-3.12,Fa)}},Ut={c:"#dce1e2",m:1},x0={c:"#b3ada2",m:2};function xr(e,t,o,a,r){e.post(t,o,a,r,.15,x0,6);for(const s of[.32,.77])e.post(t,o+s*r,a,.09,.25,x0,6)}const b3={mast(e){e.post(0,-.35,0,15.35,.25,Ut,8,.055)},dropLine(e){for(const t of[-3,0,3]){const o=Array.from({length:7},(a,r)=>{const s=r/6;return[t,-6*s*(1-s),(s-.5)*36]});for(let a=1;a<o.length;a++)e.bar(o[a-1],o[a],.065,ee,5)}},switchBank(e){e.box(5.8,.2,1.4,0,.04,0,vt);for(const t of[-2,0,2]){e.post(t,.1,0,1.65,.13,Ut,6),e.box(.28,.22,1.4,t,1.8,0,Ut);for(const o of[-.54,.54])xr(e,t,1.91,o,1.1);e.beam([t,3,-.54],[t,3.68,.39],.11,.12,Ut)}},portal(e){for(const t of[-5,5]){for(const o of[-.47,.47])e.beam([t+o,-.21,0],[t+o*.51,7.9,0],.12,.15,Ut);for(let o=0;o<5;o++)e.beam([t+(o%2?.36:-.36),o*1.52,0],[t+(o%2?-.36:.36),(o+1)*1.52,0],.08,.09,Ut)}for(const t of[7.15,7.95])e.box(10.9,.15,.39,0,t,0,Ut);for(const t of[-3.1,0,3.1])xr(e,t,6.14,0,1)},busBay(e){for(const t of[-3,3]){for(const o of[-4.5,4.5])e.box(.18,3.9,.21,o,1.84,t,Ut);e.box(9.55,.22,.3,0,3.8,t,Ut);for(const o of[-1,1])e.beam([o*4.5,2.52,t],[o*3.05,3.76,t],.09,.12,Ut);for(const o of[-3,0,3])xr(e,o,3.89,t,1.22)}for(const t of[-3,0,3])e.bar([t,5.16,-3.47],[t,5.16,3.47],.086,Ut,8,!0)},transformer(e){e.box(5.4,.33,5.75,0,.06,0,vt).box(3.3,2.9,4.3,0,1.7,0,j);for(const t of[-1,1])for(let o=-4;o<=4;o++)e.box(.79,2.1,.145,t*1.9,1.67,o*.41,q);e.bar([-1.63,3.54,-1.36],[1.63,3.54,-1.36],.42,j,12,!0);for(const t of[-1,0,1])xr(e,t,3.11,1.04,1.56)},breaker(e){e.box(4.8,.25,1.9,0,.025,0,vt).box(4.4,.23,.68,0,1.27,0,q),e.box(.98,.82,.62,-.69,.91,.3,j);for(const t of[-1.7,1.7])e.box(.17,1.23,.23,t,.68,0,q);for(const t of[-1.46,0,1.46])e.post(t,1.34,0,.64,.32,j,8),xr(e,t,1.97,0,1.16)},controlHouse:e=>q1(e,4.9,3.18,8.85),padGear(e){e.box(1.6,.19,1.25,0,.04,0,vt).box(1.47,1.36,1.12,0,.8,0,j),e.box(.022,1.24,.04,.05,.81,.563,ee)},basinDeck(e){e.box(24,2.8,32,0,-.99,0,vt)},clarifier(e){e.lathe([[12,-2.5],[12,.38],[11.58,.38],[11.58,.2]],vt,40),e.disc(0,.29,0,11.65,u0,40).post(0,.1,0,1.4,.9,q,12),e.box(1.02,.18,11.95,0,1.53,5.77,q);for(const t of[-.46,.46]){e.bar([t,2.36,-.2],[t,2.36,11.8],.034,q,5);for(let o=0;o<=4;o++)e.post(t,1.61,2.89*o,.76,.038,q,5)}},aeration(e){e.box(12.52,.13,27.51,0,.2,0,u0);for(const t of[-1,1])e.box(.32,2.76,28,t*6.34,-1,0,vt),e.box(12.45,2.76,.32,0,-1,t*13.84,vt);for(const t of[-7,0,7])e.box(12.62,.26,.44,0,.4,t,vt);for(const t of[-4,0,4])e.box(.16,.07,26.7,t,.21,0,q)},digester(e){e.post(0,-.55,0,5.55,9,vt,32),e.lathe([[9,5],[8.6,5.5],[5.5,6.51],[1.2,7],[0,7.05]],j,32),e.post(0,7,0,.52,.24,q,8)},pipeRack(e){for(const t of[-5,0,5]){for(const o of[-1.58,1.58])e.box(.15,3.63,.2,o,1.7,t,ee);e.box(3.51,.18,.24,0,3.46,t,q)}for(const t of[-1.05,-.36,.4,1.04])e.bar([t,3.78,-6],[t,3.78,6],.22,q,9,!0)}};function b0(e,t,o){e.box(t,1.01,12,0,.145,0,j);for(const a of o?[-1,1]:[-1])e.box(.53,.018,11.996,a*(t/2-.3),.658,0,{c:"#f1be51"})}const w3={platform:e=>b0(e,4,!1),island:e=>b0(e,6,!0),ramp(e){e.plate([[-3.9,-.28],[3.9,-.28],[3.9,.65],[-3.9,.03]],4,0,0,0,vt,{ry:-Math.PI/2})},canopy(e){for(const t of[-4,4]){e.box(.19,3.3,.22,0,1.65,t,q);for(const o of[-1,1])e.beam([0,2.67,t],[o*1.79,3.69,t],.11,.14,q)}for(const t of[-1,1])e.box(2.17,.13,12,t*1.04,3.69,0,j,{rz:t*.075})},bench(e){for(const t of[-.69,.69])e.box(.46,.49,.12,0,.235,t,ee);for(const t of[-.18,0,.18])e.box(.15,.085,2.08,t,.49,0,Oo);e.box(.085,.36,2.08,.265,.735,0,Oo)},stationSign(e){for(const t of[-.94,.94])e.box(.075,2.24,.075,0,1.08,t,q);e.box(.16,.53,2.5,0,2.085,0,ee),e.box(.17,.045,2.49,0,1.858,0,Es)},lamp(e){e.post(0,-.21,0,5.46,.092,q,8,.06),e.box(1.13,.13,.31,.46,5.25,0,ee).box(.63,.044,.27,.67,5.17,0,V1)},shelter(e){for(const t of[-.69,.69])for(const o of[-1.62,1.62])e.box(.073,2.35,.073,t,1.15,o,q);e.box(.044,1.58,3.14,.69,1.27,0,qt).box(1.62,.16,3.57,0,2.41,0,j),e.box(.47,.13,2.8,.3,.54,0,Oo)}};function w0(e,t){const o=[];for(let a=0;a<=18;a++){const r=2*Math.PI*(a%18)/18,s=Math.cos(r),n=Math.sin(r),i=(t?5:6)+.18*Math.sin(3*r)+.14*Math.cos(7*r),l=t?Math.sign(n)*5:0,c=t?3.3:4;o.push([[s*i,-.12,n*i+l],[s*i*.72,c*.28,n*i*.71+l],[s*i*.33-.27,c*.67,n*i*.33+l*.92],[s*.22-.47,c+.09*Math.cos(r),n*.26+l*.77]])}e.sheet(o,.02,{c:"#eee9db",m:5}),t&&e.box(.45,.095,7.9,-.46,3.26,0,j)}function rn(e,t,o,a,r=1.36){e.box(r,1.49,1.65,t,o,a,j).box(r+.035,.85,1.47,t,o+.14,a,qt).box(r+.12,.13,1.83,t,o+.8,a,j)}const y3={pile:e=>w0(e,!1),windrow:e=>w0(e,!0),conveyor(e){for(const t of[-.72,.72]){e.beam([t,.76,-7.4],[t,4.6,7.4],.13,.22,q);for(const o of[-4,1,6]){const a=.8+(o+7.4)*.26;e.beam([t,-.17,o-.91],[t,a,o],.11,.13,ee),e.beam([t,-.17,o+.91],[t,a,o],.11,.13,ee)}}e.beam([0,.81,-7.4],[0,4.65,7.4],1.19,.17,Fa),ko(e,.85,.94,.42),e.plate([[-.89,1.79],[.89,1.79],[.49,.89],[-.49,.89]],1.44,0,0,-6.3,j)},bin(e){const t=[[-.4,-.18],[.4,-.18],[.4,.4],[.19,.78],[.14,1.48],[-.14,1.48],[-.19,.78],[-.4,.4]];for(const o of[-1,1])e.plate(t,7,o*2.35,0,0,vt);e.plate(t,4.52,0,0,-3.15,vt,{ry:Math.PI/2})},excavator(e){for(const t of[-.99,.99])e.plate([[-1.65,.04],[1.66,.04],[2,.37],[1.62,.86],[-1.62,.86],[-2,.37]],.58,t,0,-.73,Fa,{ry:Math.PI/2});e.post(0,.79,-.7,.45,.97,ee,10).box(2.75,1.04,2.82,0,1.69,-1.25,j),rn(e,-.63,2.42,-.39,1.12),e.beam([.57,1.68,-.35],[.57,4.23,1.53],.45,.53,j).beam([.57,4.23,1.53],[.57,1.2,3.1],.34,.44,j),e.bar([.57,1.84,.33],[.57,3.81,1.66],.105,q,7),e.plate([[-.71,1.11],[.3,1.31],[.77,.31],[.25,.15],[-.59,.43]],1.16,.57,0,3.11,ee,{ry:Math.PI/2})},loader(e){for(const t of[-1.73,1.43])ko(e,t,1.32,.73);e.box(1.97,1.26,3.63,0,1.3,-.38,j),rn(e,0,2.56,-.91);for(const t of[-.77,.77])e.beam([t,1.96,.32],[t,1.01,2.51],.19,.28,j);e.plate([[-.52,1.44],[.03,1.23],[.83,.16],[-.57,.34]],2.77,0,0,2.74,q,{ry:Math.PI/2})},dumpTruck(e){for(const t of[-2.71,-1.42,2.61])ko(e,t,1.19,.49);e.box(1.65,.37,7.76,0,1.02,0,ee),rn(e,0,1.99,2.57,2.32),e.box(2.34,.61,1.24,0,1.52,3.44,j).box(2.58,.21,4.91,0,1.42,-1.35,q);for(const t of[-1,1])e.box(.13,1.45,5.01,t*1.23,2.15,-1.35,j),e.box(2.48,1.49,.13,0,2.15,-1.35+t*2.44,j)},siteTrailer(e){q1(e,2.94,2.44,9.84,.68),ko(e,-1.82,1.25,.4);for(const t of[-1,1])e.post(t*1.1,-.13,3.5,.83,.095,q,6)},toilet(e){e.box(1.12,2.06,1.12,0,1.03,0,j).post(0,2.03,0,.19,.78,q,4,.68),e.box(.79,1.77,.046,0,.99,.568,j).box(.1,.12,.06,.27,1.07,.603,ee)},siltFence(e){e.box(.035,.71,6,0,.31,0,Fa);for(const t of[-2.95,0,2.95])e.box(.065,1.02,.07,.045,.36,t,Oo)},lumber(e){for(let t=0;t<5;t++)e.box(2.12,.233,5,0,.19+t*.27,0,Oo);for(const t of[-1.65,1.65])e.box(2.14,1.38,.065,0,.7,t,ee)},pipes(e){for(let t=0;t<3;t++)for(let o=0;o<3-t;o++){const a=(o-(2-t)/2)*.79,r=.42+t*.65;e.bar([a,r,-3],[a,r,3],.4,q,10),e.bar([a,r,-2.95],[a,r,2.95],.358,ee,10,!0)}},rtg(e){const t={c:"#f5bf47",m:1},o={c:"#468ab2",m:1};for(const a of[-8.6,8.6]){e.box(.9,1.24,76,a,15.9,0,t);for(const r of[-36,36]){e.beam([a,1,r],[a,15.5,r*.96],.64,.78,o),e.beam([a,7.2,r],[a,15.3,r*.82],.36,.44,t),e.box(2.05,.95,4,a,1.3,r,o);for(const s of[-1.23,1.23])e.bar([a-.85,.74,r+s],[a+.85,.74,r+s],.74,Fa,10,!0)}}for(const a of[-35,0,35])e.box(18.3,.94,.92,0,15.72,a,t);e.box(18.6,1.18,4.7,0,16.55,2.1,o).box(2.1,2.5,2.7,7.4,14.2,2.2,qt);for(const a of[-5.7,5.7])for(const r of[.9,3.3])e.post(a,8.1,r,7.55,.055,ee,5);e.box(12.1,.45,2.5,0,8.08,2.1,t)},crane(e){for(const t of[-.83,.83])for(const o of[-.83,.83])e.box(.14,29,.14,t,14.38,o,j);for(let t=0;t<6;t++)for(const o of[-1,1])e.beam([-.83,t*4.76,o*.83],[.83,(t+1)*4.76,o*.83],.12,.12,j),e.beam([o*.83,t*4.76,.83],[o*.83,(t+1)*4.76,-.83],.12,.12,j);for(const t of[-.87,.87])e.box(.12,.18,38,t,29.1,9.5,j);e.box(.13,.17,38,0,30.4,9.5,j);for(let t=-9;t<28;t+=4.5)for(const o of[-1,1])e.beam([o*.87,29.1,t],[0,30.4,t+1.5],.09,.09,j);e.box(2.44,2.1,3.14,0,28.82,-7.4,vt).box(1.15,1.62,1.51,-1.05,28.39,1.15,qt);for(const t of[-8,21])e.bar([0,33.6,0],[0,30.5,t],.065,ee,5);e.post(0,29.3,0,4.3,.16,q,6).post(0,15,18,14,.045,ee,5)}};function A3({make:e}){const t={};for(const[o,a]of Object.entries({...x3,...m3,...w3,...b3,...y3})){const r=Lr[o];for(const s of g3(o)??[r.l]){const n=new mt;if(a(n),s!==r.l){const l=Math.min(r.l*.22,2),c=f=>{const d=Math.min(1,Math.abs(f)/(r.l/2-l));return f+Math.sign(f)*d*(s-r.l)/2};for(const f of n.parts){f.computeBoundingBox();const{min:d,max:h}=f.boundingBox,u=(d.z+h.z)/2;if(h.z-d.z<r.l*.38)f.translate(0,0,c(u)-u);else{const g=f.attributes.position;for(let m=0;m<g.count;m++)g.setZ(m,c(g.getZ(m)));f.computeVertexNormals()}}}const i=e(n.build(),r.l>=9||r.h>6?500:320);(o==="dropLine"||r.group==="freight"||r.group==="fleet"&&!["doors","rollDoor","reeferUnit"].includes(o))&&(i.wire=!0),t[v3(o,s)]=i}}return t}const up=Object.freeze(Object.defineProperty({__proto__:null,createIndustryPrototypes:A3},Symbol.toStringTag,{value:"Module"})),_={c:"#a6aaa7",m:1},oa={c:"#807052",m:3},tr={c:"#302e29",m:6},Y1="#b69852",zr=(e,t,o,a,r,s)=>e.bar([t-s/2,o,a],[t+s/2,o,a],r,tr,10,!0),K1={plasticulture:["#44423b","#687447"],bare:["#81684c","#906b49"]},Dr={};function bs(e,t,o=0,a=!0,r=!1){const s=K1[t].map(f=>new Ke(f)),n=[],i=[],l=(f,d,h,u)=>{for(const p of[f,d,h]){n.push(...p);const g=s[0].clone().lerp(s[1],u);i.push(g.r,g.g,g.b)}};for(let f=0;f<(r?1:6);f++){const d=f-(r?0:2.5),h=a?3:1;let u=null;for(let p=0;p<=h;p++){const g=p/h-.5,m=p===0||p===h?.92:.8+.18*Math.sin(f*3+p+o),v=[[d-.4,-.12,g],[d-.23,m,g],[d+.23,m,g],[d+.4,-.12,g]];if(u)for(let x=0;x<3;x++){const b=x===1?.84:.27;l(u[x],v[x],u[x+1],b),l(u[x+1],v[x],v[x+1],b)}u=v}}const c=new Te;c.setAttribute("position",new pe(n,3)),c.computeVertexNormals(),e.add(c,"#ffffff"),c.setAttribute("color",new pe(i,3))}for(const e of Object.keys(K1))Dr[e]=t=>bs(t,e),Dr[e+"B"]=t=>bs(t,e,7),Dr[e+"End"]=t=>bs(t,e,0,!0,!0);function os(e,t,o){for(const a of o){for(const r of[-.25,.25])e.box(.095,1.08,.009,a,.48,r,oa),t&&e.box(.65,.055,.009,a,.85,r,_);for(const r of[-4,0,4]){const s=e.parts.length,n={c:"#574b3c",m:3};e.bar([a,-.12,r],[a+.045,.43,r+.1],.055,n,4),e.bar([a+.045,.43,r+.1],[a,.75,r+.05],.038,n,4),e.bar([a-.014,.74,r-.48],[a+.018,.78,r+.58],.022,n,4);for(let i=s;i<e.parts.length;i++)e.parts[i].scale(1,1/1.7,1/12)}for(const r of t?[-.28,.28]:[0])for(const s of[.44,.85])e.box(.018,.014,1,a+r,s,0,_)}}Object.assign(Dr,{vine:e=>os(e,!1,[0]),vineDouble:e=>os(e,!0,[0]),vineBlock:e=>os(e,!1,[-4.5,-1.5,1.5,4.5]),vineDoubleBlock:e=>os(e,!0,[-4.5,-1.5,1.5,4.5]),pivotHead(e){e.box(2.4,.32,2.4,0,.08,0,"#a39e8d"),e.post(0,.15,0,3.65,.14,_,10);for(const t of[-1,1])for(const o of[-1,1])e.bar([t,.18,o],[0,3.5,0],.065,_,5);e.box(.55,.74,.29,.48,1.43,.24,"#757a6e")},pivotSpan(e){e.bar([0,3.8,-24],[0,3.8,24],.11,_,8);for(const t of[-1,1])for(let o=0;o<6;o++){const a=-24+o*8,r=s=>3.8-Math.sin(Math.PI*s/6)*1.05;e.bar([t*.46,r(o),a],[t*.46,r(o+1),a+8],.038,_,4),e.bar([t*.46,r(o),a],[0,3.8,a+4],.03,_,4),e.bar([0,3.8,a+4],[t*.46,r(o+1),a+8],.03,_,4)}for(let t=0;t<8;t++){const o=-21+t*6;e.bar([0,3.8,o],[.12,.87,o+.1],.025,tr,4),e.post(.12,.76,o+.1,.12,.1,"#434c47",5)}},pivotTower(e){for(const t of[-1,1])e.bar([t*1.65,.61,0],[0,3.8,0],.11,_,6),e.bar([t*1.58,.62,-.2],[t*1.58,.62,.2],.66,tr,12,!0),e.bar([t*1.58,.62,-.215],[t*1.58,.62,.215],.28,_,10,!0);e.bar([-1.65,.61,0],[1.65,.61,0],.15,_,6)},endGun(e){e.bar([0,0,-.2],[0,.31,.18],.1,_,6),e.bar([0,.31,.18],[0,.58,1.13],.07,"#947658",7,!0)}});const Fo="#d7d8cf",sn="#536c75",zn={s:1,m:1};function M3(e,t){const o=t==="businessJet"||t==="airliner",a=t==="airliner",r=a?35:o?15:t==="twin"?13:10,s=a?37:o?16:t==="twin"?10:8,n=a?1.84:o?.86:.62,i=a?3.7:o?1.74:1.2,l=[[-1,.04],[-.82,.51],[-.53,.95],[-.25,1],[.57,1],[.81,.83],[.95,.47],[1,.12]],c=[[-1,.48],[-.75,.77],[-.45,1],[.22,1],[.7,.98],[.88,.95],[1,.92]],f=(u,p,g,m,v,x,b,w)=>{const M=w?w.map(([S,I])=>[I*m,S*x]):Array.from({length:7},(S,I)=>[Math.sin(I/6*Math.PI)*m,(I/6-.5)*2*x]),D=o?8:t==="twin"?7:12,C=M.map(([S,I])=>Array.from({length:D+1},(k,P)=>[u+Math.cos(-P/D*2*Math.PI)*S,p+Math.sin(-P/D*2*Math.PI)*S*v/m,g+I])),y=[],B=[];C.forEach((S,I)=>S.forEach((k,P)=>{if(y.push(...k),I&&P){const T=I*(D+1)+P;B.push(T-1,T,T-D-2,T,T-D-1,T-D-2)}})),e.add(y0(y,B),b)},d=[[-1,.06],[-.81,.2],[-.43,.48],[-.08,.87],[.18,1],[.35,.94],[.48,.79],[.82,.72],[.96,.59],[1,.3]];if(f(0,i,0,n,n,s*.5,Fo,a?l:o?null:d),e.box(n*(o?1.82:1.66),o?.16:.085,s*.5,0,i+.05,-s*.03,zn),a){const u=(p,g,m,v)=>e.add(y0([...p,...g,...m,...v],[0,1,2,0,2,3]),sn);for(const p of[-1,1]){for(let b=0;b<13;b++){const w=s*(-.24+b*.042),M=[p*n*.974,i+n*.2,w-.16],D=[p*n*.974,i+n*.2,w+.16],C=[p*n*.924,i+n*.33,w+.16],y=[p*n*.924,i+n*.33,w-.16];p>0?u(y,C,D,M):u(M,D,C,y)}const g=[p*n*.79,i+n*.31,s*.395],m=[p*n*.58,i+n*.48,s*.413],v=[p*n*.1,i+n*.62,s*.432],x=[p*n*.12,i+n*.67,s*.403];p>0?u(x,v,m,g):u(g,m,v,x)}}else if(o)f(0,i+n*.68,s*.19,n*.79,n*.47,s*.047,sn);else{f(0,i+n*.62,s*.096,n*.93,n*.88,s*.165,sn,[[-1,.2],[-.68,.78],[-.24,1],[.43,.97],[1,.27]]);for(const u of[-1,1])e.bar([u*n*.93,i+.4,s*.09],[u*n*.72,i+.87,s*.075],.032,Fo,4)}const h=i+(t==="highWing"?n*.9:-n*.57);for(const u of[-1,1]){const p=u*r*.5,g=s*(o?.16:.12),m=o?-s*.19:-.32,v=o?[[0,g],[p*.82,m+g*.48],[p,m+g*.25],[p,m-g*.22],[u*r*.17,-g*.8],[0,-g]]:[[0,.78],[p*.82,.78],[p,.52],[p,-.52],[p*.8,-.75],[0,-.86]];e.plate(v,o?.22:.13,0,h,0,Fo,{rx:Math.PI/2}),e.plate([[0,-s*.31],[p*.36,-s*.41],[p*.36,-s*.46],[0,-s*.46]],.15,0,i+n*.35,0,Fo,{rx:Math.PI/2});const x=a?.6:o?.3:.23;if(e.bar([u*n*.6,i-.28,-.15*s],[u*n*1.55,x,-.14*s],a?.13:.055,_,5),zr(e,u*n*1.55,x,-s*.14,x,x*.68),o||t==="twin"){const b=u*(a?r*.22:o?n*1.36:r*.21),w=o&&!a?-s*.23:s*.09,M=a?h-.78:i,D=s*(a?.058:.105);f(b,M,w,n*.5,n*.52,D,"#c8c9c6",a?c:null),a&&e.bar([b,M,w+D-.04],[b,M,w+D+.015],n*.425,"#414749",8,!0),o||e.box(.09,1.55,.09,b,i,w+s*.1,tr,{rz:.33})}t==="highWing"&&e.bar([u*.43,i-.35,0],[u*r*.28,h,-.15],.045,_,5)}e.plate([[-s*.04,0],[s*.035,0],[s*.078,s*.145],[s*.045,s*.15],[-s*.064,s*.037]],.18,0,i,-s*.39,zn,{ry:Math.PI/2}),e.bar([0,i-.28,s*.28],[0,.24,s*.29],.064,_,6),zr(e,0,a?.49:.22,s*.29,a?.49:.22,a?.27:.15),!o&&t!=="twin"&&e.box(.13,1.75,.1,0,i,s*.495,tr,{rz:.4})}function y0(e,t){const o=new Te;return o.setAttribute("position",new pe(e,3)),o.setIndex(t),o.computeVertexNormals(),o}const si=Object.fromEntries(["highWing","lowWing","twin","businessJet","airliner"].map(e=>[e,t=>M3(t,e)]));for(const[e,t]of Object.entries({edgeBlue:"#315fb4",edgeAmber:"#e6b455",edgeLight:"#ede8c8",thresholdLight:"#47966d"}))si[e]=o=>{o.post(0,-.09,0,.35,.065,"#cda742",6),o.post(0,.25,0,.12,.092,{c:t,m:7},8,.06)};Object.assign(si,{papi(e){e.box(.9,.35,.67,0,.48,0,Fo),e.box(.73,.17,.04,0,.49,.34,{s:1,m:7});for(const t of[-.32,.32])e.post(t,-.06,0,.46,.05,_,6)},windsock(e){e.post(0,-.15,0,5.6,.075,_,8);for(let t=0;t<5;t++){const o=.2+t*.52;e.bar([0,5.44-o*.25,o],[0,5.44-(o+.53)*.25,o+.53],.34-t*.045,t%2?Fo:zn,8)}},airSign(e){e.box(1.65,.62,.27,0,.45,0,"#4e4640"),e.box(1.52,.47,.28,0,.46,0,"#ad372c");for(const t of[-.5,.48])e.post(t,-.07,0,.29,.054,_,6),e.box(.19,.28,.29,t,.46,0,Fo)},locationSign(e){e.box(1.65,.62,.27,0,.45,0,"#d4aa43"),e.box(1.54,.5,.28,0,.45,0,"#272a29");for(const t of[-.5,.48])e.post(t,-.07,0,.29,.054,_,6);for(const t of[-.11,.11])e.box(.045,.3,.29,t,.46,0,"#ecc149",{rz:t*2});e.box(.2,.045,.3,0,.44,0,"#ecc149")},tieDown(e){e.disc(0,.018,0,.24,"#9c9789",10),e.torus(0,.034,0,.1,.023,_,{flat:!1,n:4,m:8})},beacon(e){e.post(0,-.15,0,9,.13,_,8),e.box(1.1,.38,.48,0,8.95,0,"#747d73");for(const t of[-1,1])e.box(.13,.26,.36,t*.54,8.96,0,t<0?"#a3c9aa":Fo)}});const Vt={c:"#ddd9cd",m:5},Mr={c:"#bcb8ae",m:5},Ra={s:1,m:1},br=(e,t=.78,o=.42)=>e.box(t,.2,o,0,.06,0,Mr),S3=e=>{e.plate([[-.29,-.13],[.29,-.13],[.29,.78],[.25,.87],[.14,.92],[-.14,.92],[-.25,.87],[-.29,.78]],.17,0,0,0,Vt)},X1=e=>e.plate([[-.165,-.25],[.165,-.25],[.165,.54],[.13,.595],[0,.61],[-.13,.595],[-.165,.54]],.1,0,0,0,{c:"#f4f2e9",m:5}),nn=(e,t,o,a,r)=>{zr(e,t,o,a,r,r*.46),e.bar([t-r*.25,o,a],[t+r*.25,o,a],r*.48,"#b8ab7d",8,!0)};function A0(e,t){const o=t?"#e3e1d7":Y1;e.bar([-.66,.69,0],[.66,.69,0],.72,o,14,!0);for(const a of[-.47,.47])e.bar([a-.018,.69,0],[a+.018,.69,0],.728,t?"#c7c6ba":"#91794b",14);if(!t)for(const a of[-1,1])for(const r of[.28,.52])e.bar([a*.664,.69,0],[a*.672,.69,0],r,r>.3?"#bc9d5b":"#a5864b",12,!0)}function M0(e,t){const o=t?7.8:6.2;e.box(2.34,1.94,o,0,1.47,0,"#d7d4c7"),e.box(2.22,.2,o-.12,0,2.51,0,"#e4e0d6"),e.box(2.36,.13,o-.12,0,1.24,0,Ra),e.box(.84,.19,1.15,0,2.67,.3,"#aaa99b");for(const a of[-1,1]){for(const r of[-o*.27,o*.12])e.box(.03,.57,1.28,a*1.18,1.94,r,"#536065");for(const r of t?[-2.3,2.5]:[-.9,-.12])zr(e,a*1.04,.38,r,.39,.23)}if(t)e.box(1.99,.74,.04,0,1.94,o*.5,"#45565c");else for(const a of[-1,1])e.beam([a*.84,.48,o*.47],[0,.44,o*.71],.07,.09,_)}function Z1(e,t,o,a,r,s,n,i){const l=new Na(1,0),c=l.attributes.position,f=i*2.4,d=Math.cos(f),h=Math.sin(f);for(let u=0;u<c.count;u++){const p=c.getX(u),g=c.getY(u),m=c.getZ(u),v=1+.19*Math.sin(8*p-11*m+i);c.setXYZ(u,t+(d*p+h*m)*r*v,o+g*s+.16*p*s,a+(d*m-h*p)*n*v)}l.computeVertexNormals(),e.add(l,{c:["#afb3af","#d0cdc1","#929b99","#c1c1b8"][Math.abs(i)%4],m:5})}function S0(e,t){e.plate([[-.45,-.66],[.45,-.66],[.45,-.31],[-.45,.57]],1,0,0,0,"#757a73");for(let o=0;o<t;o++)for(let a=0;a<3;a++){const r=(a-1)*.33,s=(o+.5+(a%2-.5)*.24)/t-.5,n=o*13+a*7;Z1(e,r+.039*Math.sin(n),.43-r+.12*Math.sin(n+1),s,.23,.38,(.58+.09*Math.sin(n))/t,n)}}const Bs={veteranTablet:X1,tablet:S3,slant(e){br(e),e.plate([[-.23,.14],[.23,.14],[.23,.6],[-.11,.72]],.67,0,0,0,Vt,{ry:Math.PI/2})},marker(e){e.box(.65,.15,.39,0,.045,0,Mr),e.box(.5,.024,.29,0,.131,0,"#89826b")},cross(e){br(e),e.box(.16,1.08,.16,0,.62,0,Vt),e.box(.6,.15,.17,0,.89,0,Vt)},obelisk(e){br(e,.84,.78),e.box(.58,.38,.55,0,.29,0,Vt),e.post(0,.46,0,1.5,.32,Vt,4,.19),e.post(0,1.96,0,.25,.19,Vt,4,0)},family(e){br(e,1.5,.56),e.plate([[-.64,.15],[.64,.15],[.64,.82],[.41,.96],[.19,.94],[0,1.02],[-.35,.93],[-.64,.85]],.26,0,0,0,Vt)},columbarium(e){br(e,3.25,.91),e.box(3.1,1.67,.76,0,.94,0,Mr);for(let t=0;t<3;t++)for(let o=0;o<6;o++)e.box(.47,.46,.78,(o-2.5)*.51,.45+t*.51,0,Vt);e.box(3.3,.14,.94,0,1.85,0,Mr)},mausoleum(e){e.box(3.4,2.72,4.2,0,1.28,0,Mr),e.plate([[-1.9,2.62],[1.9,2.62],[0,3.38]],4.6,0,0,0,Vt),e.box(.97,1.97,.08,0,.96,2.13,"#59615a");for(const t of[-1.37,1.37])e.post(t,-.03,2.14,2.7,.17,Vt,8)},flag(e){e.post(0,-.12,0,6.2,.066,_,7),e.box(1.32,.74,.025,.69,5.55,0,"#d8d3c5");for(let t=0;t<6;t++)e.box(1.32,.064,.032,.69,5.23+t*.12,0,"#9b4a43");e.box(.57,.4,.04,.31,5.71,0,"#445873")},bollard(e){e.post(0,-.11,0,.92,.11,"#aaa386",10),e.post(0,.56,0,.1,.115,"#d5b457",10)},launchSign(e){e.post(0,-.08,0,1.94,.048,_,6),e.box(.64,.55,.045,0,1.6,0,"#436174"),e.box(.36,.13,.05,0,1.58,0,"#dedccd",{rz:-.17})},cap(e){e.box(1,1,1,0,.5,0,"#a4a196")},jettyLight(e){e.post(0,-.12,0,2.15,.13,_,8),e.post(0,1.88,0,.52,.22,"#c8c5ac",8),e.post(0,2.4,0,.12,.25,"#8f5043",8,.12)},rubble(e){e.box(.8,1.16,1,0,-.12,0,"#797d76");for(let t=0;t<3;t++)for(const o of[-1,1]){const a=t*7+o;Z1(e,o*.23+.035*Math.sin(a),.76+.12*Math.sin(a*2),(t-1+o*.13)/3,.34,.4,.208,a)}},armour:e=>S0(e,3),armourFine:e=>S0(e,5),roundBale:e=>A0(e,!1),wrappedBale:e=>A0(e,!0),squareStack(e){for(let t=0;t<3;t++)for(let o=0;o<3-t;o++){const a=(o-(2-t)/2)*1.04,r=.34+t*.72;e.box(1.01,.69,2.1,a,r,0,Y1);for(const s of[-.67,.67])e.box(1.02,.7,.025,a,r,s,"#867443")}},binFittings(e){e.post(0,1.006,0,.38,1.025,_,24,.055);for(let t=1;t<9;t++)e.bar([0,t/9,0],[0,t/9+.009,0],1.006,"#939a96",28);for(const t of[-.055,.055])e.bar([t,.025,1.028],[t,1.06,1.028],.007,_,4);for(let t=0;t<12;t++)e.bar([-.055,.06+t*.083,1.028],[.055,.06+t*.083,1.028],.005,_,4)},grainBin(e){for(let t=0;t<6;t++){const o=t*Math.PI/3;e.post(2.1*Math.cos(o),-.15,2.1*Math.sin(o),1.35,.13,_,5)}e.post(0,.44,0,.93,1,_,16,2.68),e.post(0,1.36,0,4.55,2.68,_,20),e.post(0,5.9,0,1.43,2.81,"#9b9d98",20,.21);for(let t=0;t<7;t++)e.bar([0,1.54+t*.64,0],[0,1.59+t*.64,0],2.7,"#89908d",16);for(const t of[-.23,.23])e.bar([t,.28,2.73],[t,6.12,2.73],.033,_,5);for(let t=0;t<14;t++)e.bar([-.23,.53+t*.37,2.73],[.23,.53+t*.37,2.73],.025,_,4)},trough(e){e.lathe([[.64,0],[.77,.57],[.72,.63],[.66,.56],[.55,.14]],_,12),e.disc(0,.5,0,.65,"#697773",12)},feedBunk(e){for(const t of[-1.6,1.6])e.box(.86,.48,.18,0,.19,t,"#99968b");e.box(.84,.14,4.2,0,.46,0,"#968d73");for(const t of[-.43,.43])e.box(.12,.42,4.2,t,.62,0,"#aaa291",{rz:t*.65})},panel(e){for(const t of[-1.65,1.65])e.post(0,-.12,t,1.64,.055,_,6);for(let t=0;t<5;t++)e.bar([0,.29+t*.28,-1.65],[0,.29+t*.28,1.65],.035,_,5)},windmill(e){for(const t of[-1,1])for(const o of[-1,1])e.bar([t,-.12,o],[t*.18,6.85,o*.18],.06,_,5);for(let t=0;t<12;t++){const o=t*Math.PI/6;e.box(.29,1.32,.05,-Math.sin(o)*.93,7.05+Math.cos(o)*.93,.34,_,{rz:o})}e.beam([0,6.98,0],[0,6.98,-2.38],.07,.09,_),e.box(.08,.81,.95,0,7,-2.07,"#989b92")},silage(e){for(const t of[-3.2,3.2])e.box(.24,1.86,11,t,.84,0,"#aaa698");e.box(6.4,1.86,.24,0,.84,-5.42,"#aaa698"),e.plate([[-3,.02],[3,.02],[2.6,1.28],[.7,1.73],[-2.4,1.5]],8.3,0,0,-1.12,"#80816b")},tractor(e){e.box(1.35,.82,2.8,0,.98,0,Ra),e.box(1.25,.73,1.44,0,1.53,.73,Ra),e.box(1.44,1.06,1.38,0,2.06,-.67,"#63777a"),e.box(1.57,.13,1.51,0,2.66,-.67,Ra);for(const t of[-1,1])nn(e,t*.86,.8,-.8,.81),nn(e,t*.76,.51,.98,.52);e.post(.4,1.77,.45,.78,.068,tr,6)},wagon(e){e.box(2.36,.21,5,0,1.03,0,oa);for(const t of[-1.13,1.13])e.box(.13,.69,4.95,t,1.47,0,oa);for(const t of[-1,1])for(const o of[-1.56,1.55])nn(e,t*1.01,.5,o,.51)},planter(e){e.box(5.8,.22,.29,0,.91,0,_);for(let t=0;t<6;t++){const o=(t-2.5)*.91;e.post(o,.82,0,.62,.19,Ra,6,.32),zr(e,o,.31,-.35,.32,.16)}e.beam([0,.87,0],[0,.55,1.65],.18,.17,_)},tent(e){e.plate([[-1.42,-.04],[1.42,-.04],[.27,1.52],[-.24,1.52]],2.92,0,0,0,Ra),e.plate([[-.72,0],[.72,0],[0,1.03]],.022,0,0,1.47,"#4e5246")},trailer:e=>M0(e,!1),motorhome:e=>M0(e,!0),hookup(e){e.post(0,-.1,0,.74,.09,_,6),e.box(.36,.46,.25,0,.76,0,"#9eaa94"),e.box(.16,.15,.04,0,.77,.14,"#626962")},lifeguard(e){for(const t of[-1,1])for(const o of[-.82,.82])e.box(.14,2.36,.14,t,1.07,o,oa);e.box(2.75,.19,2.46,0,2.21,0,oa),e.box(2.28,1.37,1.86,0,2.93,0,"#babca4"),e.box(2.31,.53,1.9,0,3.44,0,"#617779"),e.box(2.92,.18,2.54,0,3.87,0,"#b6a792",{rz:.09});for(let t=0;t<7;t++)e.box(.81,.09,.15,0,.25+t*.3,1.78-t*.085,oa)},duneFence(e){for(let t=0;t<13;t++)e.box(.055,.89,.036,(t-6)*.12,.39,0,oa,{rz:.014*Math.sin(t)});for(const t of[.23,.64])e.bar([-.8,t,0],[.8,t,0],.012,_,4)}};for(const e of["tablet","slant","marker","cross","family","obelisk"])Bs[e+"Row"]=t=>{for(const o of[-2.35,0,2.35]){const a=t.parts.length;Bs[e](t);for(const r of t.parts.slice(a))r.translate(o,0,0)}};Bs.veteranRow=e=>{for(let t=0;t<6;t++){const o=e.parts.length;X1(e),e.parts[o].rotateY(Math.PI/2).translate(0,0,(t-2.5)*2.35)}};const D0=new WeakSet;function C0(e){const t=e.geometry.attributes.uv;for(let s=0;s<t.count;s++)t.setY(s,-1);const o=e.material;if(!o||D0.has(o))return e;D0.add(o);const a=o.onBeforeCompile,r=o.customProgramCacheKey.bind(o);return o.onBeforeCompile=function(s,n){a.call(this,s,n),s.vertexShader=s.vertexShader.replace("#include <project_vertex>",`if (uv.y<-.5) transformed.y+=position.z*aVariant.y;
#include <project_vertex>`).replace("vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;","vec3 at=(modelMatrix*instanceMatrix*vec4(uv.y<-.5?transformed:vec3(0.),1.)).xyz;").replace("if (vDissolve<=0.)","if (uv.y>=-.5 && vDissolve<=0.)")},o.customProgramCacheKey=()=>r()+"|ruralRow",e}function D3({make:e}){const t={};for(const[o,a]of Object.entries({...Dr,...si,...Bs})){const r=new mt;a(r);const s=/^(plasticulture|bare)(B|End)?$/.test(o),n=s||o.startsWith("vine")?125:o.startsWith("veteran")?195:/pivot|airliner|beacon|grainBin|rubble|jettyLight|businessJet/.test(o)?560:/Wing|twin|windmill|mausoleum/.test(o)?360:180,i=e(r.build(),n,!s);if(s){const[,l,c]=o.match(/^(plasticulture|bare)(B|End)?$/),f=new mt;bs(f,l,0,!1,c==="End"),i.parts=[C0(e(f.build(),125,!1)),C0(e(i.geometry,100,!1))]}(o==="pivotSpan"||o==="veteranRow")&&(i.wire=!0),t["rural."+o]=i}return t}const pp=Object.freeze(Object.defineProperty({__proto__:null,createRuralPrototypes:D3},Symbol.toStringTag,{value:"Module"})),C3=["triangle","sail","hip","gable","umbrella","pavilion","gazebo","pergola","bandshell"],T3=e=>e==="triangle"?[[-2.9,-2.9],[2.9,-2.9],[0,2.9]]:e==="umbrella"?[[-2.75,0]]:e==="gazebo"?Array.from({length:8},(t,o)=>[2.85*Math.cos(o*Math.PI/4),2.85*Math.sin(o*Math.PI/4)]):e==="bandshell"?[[-2.9,-2.6],[2.9,-2.6]]:[[-2.9,-2.9],[2.9,-2.9],[2.9,2.9],[-2.9,2.9]],E3=(e,t)=>e==="triangle"||e==="sail"?3+(t%2?-.36:.36):e==="umbrella"?3.55:3,at={c:"#a6b0b2",m:Q},Pt={c:"#41484d",m:Q},ln={c:"#95754f",m:Xe},cn={s:4,m:ue},B3={s:3,m:Q},R3={s:3,m:U},T0={c:"#b5b1a7",m:st};function I3(e,t){const o=(r,s,n)=>e.sheet([[r,s],[n,n]],.045,cn);if(t==="pergola"){const r={s:4,m:Xe};for(const s of[-2.9,2.9])e.box(6.3,.2,.15,0,3.03,s,r);for(let s=-5;s<=5;s++)e.box(.13,.23,6.4,s*.58,3.22,0,r);return}if(t==="bandshell"){const r=[];for(let s=0;s<=9;s++){const n=s*Math.PI/9;r.push([[-3*Math.cos(n),.08+3.95*Math.sin(n),3],[-2.95*Math.cos(n),.08+3.75*Math.sin(n),-.5],[-2.7*Math.cos(n),.08+3*Math.sin(n),-3]])}e.sheet(r,.09,cn);for(let s=1;s<9;s++)o(r[s][2],r[s+1][2],[0,0,-3]);return}if(t==="sail"||t==="triangle"){const r=T3(t),s=r.map(([i,l],c)=>[i,E3(t,c),l]),n=[0,2.88,t==="triangle"?-1:0];for(let i=0;i<r.length;i++){const l=s[i],c=s[(i+1)%r.length],f=l.map((d,h)=>(d+c[h])*.5);f[0]*=.89,f[2]*=.89,f[1]-=.13,o(l,f,n),o(f,c,n)}return}if(t==="umbrella"||t==="gazebo"){for(let r=0;r<8;r++){const s=n=>[3*Math.cos(n*Math.PI/4),3,3*Math.sin(n*Math.PI/4)];o(s(r),s(r+1),[0,3.95,0]),e.bar(s(r),[0,3.91,0],.033,Pt,4)}t==="umbrella"&&e.beam([-2.75,3.52,0],[0,3.9,0],.09,.11,Pt);return}const a=t==="hip"?1.35:3.14;for(const r of[-1,1])e.sheet([[[-3.14,3,3.14*r],[3.14,3,3.14*r]],[[-a,4,0],[a,4,0]]],.07,t==="pavilion"?{s:4,m:Q}:cn);for(const r of[-1,1]){t==="hip"&&o([r*3.14,3,-3.14],[r*3.14,3,3.14],[r*a,4,0]),e.beam([r*2.9,2.95,-3],[r*2.9,2.95,3],.12,.14,Pt);for(const s of[-1,1])e.beam([r*2.9,3,s*2.9],[r*a,3.94,0],.09,.12,Pt)}}function P3(e,t){for(let o=0;o<t;o++){const a=(t/2-o-.5)*.76,r=.45+o*.285;e.box(5.96,.085,.29,0,r,a,B3),e.box(5.96,.065,.39,0,r-.27,a+.23,at)}for(const o of[-2.6,0,2.6])e.beam([o,.08,t*.38],[o,t*.285+.08,-t*.38],.095,.13,Pt),e.box(.11,t*.285,.11,o,t*.1425,-t*.38+.2,Pt),e.box(.08,1.05,.08,o,t*.285+.63,-t*.38,at);for(const o of[.72,1.14])e.box(6,.055,.055,0,t*.285+o,-t*.38,at)}function k3(e,t){const o=[],a=t?10:7;for(let r=0;r<=14;r++){const s=r/14,n=.38+4.1*(1-s*s*(3-2*s)),i=1.35*Math.sin(s*Math.PI*2),l=10*s,c=1.35*Math.PI*2*Math.cos(s*Math.PI*2),f=Math.hypot(c,10);o.push(Array.from({length:a+1},(d,h)=>{const u=t?h/a*Math.PI*2:(h/a-.5)*Math.PI*1.05,p=.66*Math.sin(u);return[i+p*10/f,n+.66*(1-Math.cos(u)),l-p*c/f]})),[0,4,8,12].includes(r)&&e.post(i,-.16,l,n+.14,.095,at,6)}e.sheet(o,.055,R3)}function F3({make:e}){const t={},o=(a,r,s=340)=>{const n=new mt;r(n),t[a]=e(n.build(),s,!0)};for(const a of C3)o("shade."+a,r=>I3(r,a),460);o("shade.post",a=>a.post(0,0,0,1,.095,Pt,8)),o("shade.timberPost",a=>a.box(.18,1,.18,0,.5,0,ln));for(const a of[3,5,10,15])o("grandstand.rows"+a,r=>P3(r,a),530);o("grandstand.access",a=>{a.sheet([[[-1,.05,2.5],[1,.05,2.5]],[[-1,.38,-.8],[1,.38,-.8]]],.09,at);for(let r=0;r<5;r++)a.box(2,.18,.35,0,.43+r*.19,-1.02-r*.34,at);for(const r of[-1,1]){for(const[s,n]of[[.02,2.45],[.35,-.8],[1.24,-2.46]])a.post(.88*r,s,n,.84,.033,at,5);a.bar([.88*r,.86,2.45],[.88*r,1.19,-.8],.036,at,6),a.bar([.88*r,1.19,-.8],[.88*r,2.08,-2.46],.036,at,6)}}),o("street.noticeboard",a=>{for(const r of[-1,1])a.box(.13,2.15,.13,r*.85,.89,0,ln);a.box(1.8,1.12,.13,0,1.32,0,ln),a.box(1.58,.9,.025,0,1.32,.078,"#64573e");for(const[r,s,n,i]of[[-.48,1.34,.36,.56],[-.04,1.43,.41,.4],[.46,1.28,.32,.56]])a.box(n,i,.014,r,s,.102,"#d8cfb2");a.box(2.04,.12,.44,0,1.94,0,Pt)}),o("grandstand.pressBox",a=>{a.box(5.1,2.15,2.1,0,1.08,0,T0),a.box(4.75,.85,.04,0,1.28,1.065,Pt),a.box(5.45,.14,2.5,0,2.22,0,at)}),o("street.flexPost",a=>{a.post(0,-.03,0,.1,.13,Pt),a.post(0,.06,0,.79,.05,{s:1,m:U}),a.post(0,.63,0,.12,.052,"#b9bfbc")},150),o("street.separator",a=>a.plate([[-1,0],[1,0],[.87,.13],[-.87,.13]],.3,0,-.015,0,T0),180),o("street.chevron",a=>{a.post(0,-.2,0,1.65,.044,at,6),a.box(.67,.75,.04,0,1.45,0,"#e3b325"),a.plate([[-.21,-.31],[-.03,-.31],[.24,0],[-.03,.31],[-.21,.31],[.04,0]],.012,0,1.45,.024,"#28292b")},250),o("street.treegrate",a=>{const r={c:"#2f2d2a",m:Q};a.box(1.34,.012,1.34,0,.006,0,"#3a3029");for(const s of[-1,1])a.box(1.42,.03,.06,0,.015,s*.68,r),a.box(.06,.03,1.42,s*.68,.015,0,r);for(let s=-4;s<=4;s++)Math.abs(s)>1&&a.box(1.3,.022,.035,0,.011,s*.14,r);for(const s of[-1,1])a.box(.42,.022,.035,s*.44,.011,-.14,r),a.box(.42,.022,.035,s*.44,.011,.14,r),a.box(.42,.022,.035,s*.44,.011,0,r);a.torus(0,.012,0,.24,.025,r,{n:4,m:16})},140),o("street.shrub",a=>{a.ball(0,.27,0,.5,"#586c39",8,4,.68),a.ball(.25,.26,.14,.29,"#697745",6,4)},200),o("aquatic.block",a=>{a.box(.44,.48,.43,0,.24,0,at),a.box(.67,.08,.72,0,.53,0,{s:3,m:U},{rx:.1}),a.bar([-.2,.38,.28],[.2,.38,.28],.024,Pt)});for(const a of[!0,!1])o(a?"aquatic.tube":"aquatic.flume",r=>k3(r,a));return o("aquatic.tower",a=>{for(const r of[-.85,.85])for(const s of[-.85,.85])a.post(r,-.22,s,4.72,.075,at,6);a.box(1.95,.14,1.95,0,4.45,0,Pt);for(const r of[-.92,.92])a.box(.04,1,.04,r,5,-.9,at),a.box(.04,1,.04,r,5,.9,at),a.box(.06,.06,1.9,r,5.5,0,at);for(let r=0;r<14;r++)a.box(.8,.05,.25,0,.28+r*.3,-3.5+r*.19,at)}),t}const gp=Object.freeze(Object.defineProperty({__proto__:null,createStreetscapePrototypes:F3},Symbol.toStringTag,{value:"Module"})),L3=`
varying vec3 vPlace;varying vec3 vFace;
float bHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+vec2(1,1)),f.x),f.y);}
`;function fn(e,t,o){return Zt(e,t==="railPanel"?"walk":"thing"),e.onBeforeCompile=a=>{a.vertexShader=a.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vPlace;varying vec3 vFace;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vPlace=(modelMatrix*vec4(transformed,1.)).xyz;vFace=objectNormal;`),a.fragmentShader=a.fragmentShader.replace("#include <common>",`#include <common>
${L3}`).replace("#include <color_fragment>",`#include <color_fragment>
{${o}}`)},e.customProgramCacheKey=()=>t,e}function vp(){return{bridge:fn(new dt({color:"#b4afa4"}),"bridge",`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      float far=smoothstep(60.,220.,length(vViewPosition));
      float grain=bNoise(w*9.)*.5+bNoise(w*3.1)*.5,broad=bNoise(w*.35+3.);
      float run=bNoise(vec2(w.x*1.3,w.y*.12))*step(f.y,.7);
      diffuseColor.rgb*=mix(mix(.9,1.06,grain)*mix(.9,1.04,broad)*mix(1.,.86,run*run),.93,far);`),railSteel:Zt(new Jt({color:"#6f6a64",roughness:.42,metalness:.6}),"wall"),bridgeSteel:fn(new dt({vertexColors:!0}),"bridgeSteel",`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      diffuseColor.rgb*=mix(.82,1.1,bNoise(w*2.3))*mix(.94,1.04,bNoise(w*14.));`),railPanel:fn(new dt({color:"#6d6a66",polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),"railPanel",`
      diffuseColor.rgb*=mix(.85,1.08,bNoise(vPlace.xz*5.))*mix(.9,1.05,bNoise(vPlace.xz*.8));`)}}const Nr=(e,t)=>{e=e.index?e.toNonIndexed():e;const o=new Ke(t),a=e.attributes.position.count,r=new Float32Array(a*3);for(let s=0;s<a;s++)r.set([o.r,o.g,o.b],s*3);return e.setAttribute("color",new de(r,3)),e.deleteAttribute("uv"),e},Or=(e,t,o,a,r=0,s=0,n=0)=>e.applyMatrix4(new he().compose(new V(t,o,a),new Ya().setFromEuler(new Vn(r,s,n)),new V(1,1,1))),La=(e,t,o,a,r=0,s=0,n=0,i=0,l=0,c=0)=>Or(Nr(new Ka(e,t,o),a),r,s,n,i,l,c),dn=(e,t,o,a=0,r=0,s=0,n=10)=>Or(Nr(new Ze(e,e,t,n),o),a,r+t/2,s);function z3(e){const t=new Ka(2.6,.14,.23),o=[...t.index.array];return o.splice(18,6),t.setIndex(o),Or(Nr(t,"#4f4136"),0,-.035,e)}const E0=e=>[1,-1].flatMap(t=>[La(1.22,.23,.025,"#efeee8",0,e,.07,0,0,t*.785),La(1.22,.03,.027,"#a6161c",0,e,.071,0,0,t*.785)]);function mp(){const e=r=>Zt(Wr(new dt({vertexColors:!0}),r),"thing"),t=(r,s,n=!0)=>{const i=Jn(r);return i.computeBoundingSphere(),{geometry:i,material:e(s),range:s,castShadow:n}},o=[];for(let r=0;r<9;r++)o.push(La(.11,.5,.03,r%2?"#efeee8":"#b3161d",.32,1.6+r*.5,-.02,0,0,-.03));const a=[-.42,.42].flatMap(r=>[Or(Nr(new Ze(.21,.21,.03,18),"#111214"),r,2.35,.1,Math.PI/2),Or(Nr(new Ze(.1,.1,.06,14),"#5a0f12"),r,2.35,.13,Math.PI/2)]);return{"rail.ties":t([0,1,2,3].map(r=>z3((r-1.5)*.56)),230,!1),"rail.crossbuck":t([dn(.045,3.1,"#9ba0a2"),...E0(2.75)],170),"rail.gate":t([dn(.3,.32,"#8f8d87",0,-.05),dn(.075,3.5,"#a9adad"),...E0(3.15),La(1.05,.08,.08,"#222427",0,2.35,.02),...a,La(.34,.62,.3,"#b9bcbc",.2,1.05,0),...o,La(.5,.2,.04,"#efeee8",0,2.78,.07)],320)}}const Rs={corn:["#3f6a34","#5c8244","#7d9c52"],sorghum:["#607e43","#77944e","#91a961"],soybean:["#436739","#658743","#85a453"],cotton:["#516b3d","#748546","#92a061"],vegetable:["#487654","#70a072","#a2bd82"],vineyard:["#566b35","#74883e","#91a154"],grain:["#928e4b","#b5ab68","#cec17c"],hay:["#948251","#bba26a","#d7be82"]};function N3(e,{a:t,n:o,size:a,random:r}){t.scale(a/256,a/256),o.scale(a/256,a/256);const s=Rs[e],n=()=>s[Math.floor(r()*s.length)];function i(f,d,h,u,p,g,m,v){t.beginPath(),t.moveTo(f,d),t.quadraticCurveTo(h,u,p,g),t.strokeStyle=v,t.lineWidth=m,t.stroke()}function l(f,d,h,u,p,g,m=0){const v=Math.hypot(h,u)||1,x=-u/v*p,b=h/v*p,w=f+h*.52,M=d+u*.52-m;t.beginPath(),t.moveTo(f,d),t.quadraticCurveTo(w+x,M+b,f+h,d+u),t.quadraticCurveTo(w-x,M-b,f,d);const D=t.createLinearGradient(f,d,f+h,d+u);D.addColorStop(0,s[0]),D.addColorStop(.48,g),D.addColorStop(.82,g),D.addColorStop(1,s[2]),t.fillStyle=D,t.fill(),i(f,d,w,M,f+h*.93,d+u*.93,Math.max(.55,p*.068),"#94a067")}function c(f,d,h,u,p,g){t.beginPath(),t.ellipse(f,d,h,u,p,0,Math.PI*2),t.fillStyle=g,t.fill()}if(e==="corn"||e==="sorghum")for(const f of[128]){const d=26+r()*12,h=f+r()*12-6;i(f,259,f-2,130,h,d,2.6,"#5d7a45");for(let u=0;u<8;u++){const p=227-u*23,g=u%2?1:-1,m=(1-u*.065)*(82+r()*42);l(f+(h-f)*(256-p)/256,p,g*m,-9+r()*26,3.8+r()*2.6,n(),21+r()*19)}if(e==="sorghum")for(let u=0;u<64;u++){const p=r(),g=Math.sin(Math.PI*p)**.7*9;c(h+(r()-.5)*g*2,d+23*p,2.3,2.8,0,u%3?"#8c5434":"#a26b3e")}else{i(h,d+16,h-1,d+2,h+1,d-12,1.1,"#8f8a58");for(let u=0;u<9;u++){const p=u%2?1:-1,g=d+10-u*1.1,m=p*(3+r()*7);i(h,g,h+m*.7,g-3,h+m,g-5-r()*8,.8,"#97905f")}}}else if(e==="grain"||e==="hay"){const f=e==="hay";for(let d=0;d<(f?175:70);d++){const h=r()*272-8,u=h+(r()-.5)*(f?120:33),p=f?30+r()*207+Math.abs(u-128)*.25:7+r()*62,g=f?p+24+r()*50:258,m=n();if(i(h,g,h+(u-h)*.4,p+(g-p)*.48,u,p,f?2.6:1.9,m),!f){l(h+(u-h)*.5,155,r()*38-19,-39,2.1,m);for(let v=0;v<6;v++)for(const x of[-1,1])l(u,p+17-v*3.4,x*3.7,-5,1.8,"#cfbd7a"),i(u+x*3,p+12-v*3,u+x*4,p+7-v*3,u+x*4.5,p+3-v*3,.8,m)}}}else{const f=e==="vineyard",d=e==="vegetable";for(let h=0;h<(d?12:22);h++){const u=r()*250,p=u+r()*30-15,g=16+r()*90+(d?Math.abs(p-127)*.22:0);i(u,258,u-15,180,p,g,3,f?"#776344":s[0]);for(let m=0;m<7;m++){const v=m/7,x=p+(u-p)*v,b=g+(242-g)*v,w=m%2?1:-1,M=d?18:f?11:10,D=w*(12+r()*24);if(l(x,b,D,-12-r()*20,M,n(),d?13:2),e==="soybean"&&l(x+D*.45,b-9,D*.72,3,M*.82,n()),e==="cotton"&&r()<.16)for(const C of[-3,0,3])c(x+D*.55+C,b-10-Math.abs(C),3.7,4.5,C*.24,"#e7e3ca")}}}o.drawImage(t.canvas,0,0,256,256),o.globalCompositeOperation="source-in",o.fillStyle="rgb(133,147,161)",o.fillRect(0,0,256,256)}const ni=Object.fromEntries(Object.keys(Rs).map(e=>["crop_"+e,t=>N3(e,t)]));for(const e of Object.keys(Rs))ni["cropMass_"+e]=t=>{const{a:o,n:a,size:r,random:s}=t,n=Rs[e];o.scale(r/256,r/256);for(let i=0;i<420;i++){const l=s()*280-12,c=13+s()*230,f=Math.abs(c-128)/128;if(s()<f**5*.9)continue;const d=(e==="corn"||e==="sorghum"?18:e==="hay"?23:9)*(1+s());o.beginPath(),o.ellipse(l,c,d,(e==="grain"||e==="hay"?1.2:3.8)*(1+s()),s()*Math.PI,0,Math.PI*2),o.fillStyle=n[i%3],o.fill()}a.drawImage(o.canvas,0,0,r,r),a.globalCompositeOperation="source-in",a.fillStyle="rgb(128,141,158)",a.fillRect(0,0,r,r)};ni.cropLeaf=e=>{const{a:t,n:o,size:a}=e;for(const[r,s,n]of[[t,"#557b39","#8a9b4c"],[o,"rgb(117,128,175)","rgb(140,129,170)"]]){r.scale(a/256,a/256);for(let i=0;i<2;i++){const l=i?1:-1;r.beginPath(),r.moveTo(125,255),r.quadraticCurveTo(127+l*108,140,149,4),r.quadraticCurveTo(132,124,125,255);const c=r.createLinearGradient(115,246,148,9);if(c.addColorStop(0,s),c.addColorStop(.43,i?n:s),c.addColorStop(.73,i?s:n),c.addColorStop(1,n),r.fillStyle=c,r.fill(),r===t)for(let f=0;f<6;f++)r.beginPath(),r.moveTo(125,255),r.quadraticCurveTo(127+l*(13+f*12),141,149,4),r.strokeStyle="rgba(101,126,70,.45)",r.lineWidth=1.1,r.stroke()}}};const or=Math.PI*2,Xt=(e,t,o)=>e+(t-e)*o,pa=([e,t,o],a=1)=>`rgb(${Math.round(Math.max(0,Math.min(255,e*a)))},${Math.round(Math.max(0,Math.min(255,t*a)))},${Math.round(Math.max(0,Math.min(255,o*a)))})`,So=(e,t,o=230)=>`rgb(${Math.round(128+e*110)},${Math.round(128+t*110)},${o})`,O3={oval:[[0,0],[.12,.42],[.3,.84],[.48,1],[.66,.86],[.84,.45],[1,0]],narrow:[[0,0],[.1,.5],[.28,.95],[.5,1],[.75,.6],[1,0]],birch:[[0,0],[.06,.5],[.22,.95],[.38,1],[.5,.86],[.62,.7],[.8,.36],[1,0]],maple:[[0,0],[.05,.3],[0,.62],[.14,.6],[.16,.98],[.32,.72],[.4,.98],[.5,.66],[.56,.42],[.68,.6],[.76,.34],[.86,.28],[1,0]],oak:[[0,0],[.08,.2],[.18,.5],[.24,.3],[.36,.82],[.44,.46],[.56,1],[.64,.54],[.76,.82],[.86,.42],[.94,.3],[1,0]]};function H3(e,t,o,a,r){const s=O3[t];if(e.beginPath(),e.moveTo(0,0),t==="maple"||t==="oak")for(const[n,i]of s)e.lineTo(n*o,i*a*r);else{e.moveTo(0,0);for(let n=1;n<s.length-1;n++){const[i,l]=s[n],[c,f]=s[n+1];e.quadraticCurveTo(i*o,l*a*r,(i+c)/2*o,(l+f)/2*a*r)}e.lineTo(o,0)}e.lineTo(0,0),e.closePath()}function ir({a:e,n:t},o,a,r,s,n,i,l,c,f){const d=Xt(.6,1.04,f)*(.9+.2*o()),h=(o()-.5)*16,u=[c[0]+h,c[1]+h*.35,c[2]-h*.4],p=.55+.45*o(),g=(o()-.5)*1.5,m=(o()-.5)*1.5,v=i*p;for(const x of[-1,1]){const b=x*Math.sin(s)>0?1.06:.9;for(const[w,M]of[[e,pa(u,d*b)],[t,So(g*.6-Math.sin(s)*x*.35,m*.6+Math.cos(s)*x*.35)]])w.save(),w.translate(a,r),w.rotate(s),w.fillStyle=M,H3(w,l,n,v,x),w.fill(),w.restore()}if(e.save(),e.translate(a,r),e.rotate(s),e.strokeStyle=pa([u[0]*1.2+18,u[1]*1.12+14,u[2]*1.1+10],d),e.lineWidth=Math.max(.8,n*.028),e.beginPath(),e.moveTo(0,0),e.lineTo(n*.92,0),n>44)for(const x of[-1,1])for(const b of[.25,.45,.65])e.moveTo(b*n,0),e.lineTo((b+.2)*n,x*v*.6);e.globalAlpha=.32,e.stroke(),e.restore()}function Wo({a:e,n:t,w:o},a,r,s,n){for(const[i,l,c]of[[e,pa(n),1],[t,So(0,0,30),1],...o?[[o,"#fff",1]]:[]]){i.strokeStyle=l,i.lineCap="round";for(let f=1;f<a.length;f++)i.lineWidth=Xt(r,s,f/a.length)*c,i.beginPath(),i.moveTo(...a[f-1]),i.lineTo(...a[f]),i.stroke()}}function Ma({shape:e,length:t,width:o,colour:a,shoots:r=7,per:s=6,wood:n=[92,78,58],spread:i=1}){return l=>{const{size:c,random:f}=l,d=c/512,h=[],u=[];for(let v=0;v<=8;v++)u.push([c*.5+Math.sin(v*.9)*7*d,c*(.985-v*.07)]);const p=[[u,6*d,2.4*d]];for(let v=0;v<r;v++){const x=.12+.86*v/(r-1),b=u[Math.min(8,Math.round(x*8))],w=v%2?1:-1,M=-Math.PI/2+w*(1.25-.75*x)*i+(f()-.5)*.25,D=c*(.43-.1*x)*(.85+.25*f()),C=[];for(let y=0;y<=4;y++)C.push([b[0]+Math.cos(M+w*y*.04)*D*y/4,b[1]+Math.sin(M)*D*y/4+y*y*1.2*d]);p.push([C,3*d,1.2*d]);for(let y=0;y<s;y++){const B=(y+.7)/s,S=C[Math.min(4,Math.round(B*4))],I=M+(y%2?1:-1)*(.5+.6*f())*(1-B*.6);h.push([S[0]+(f()-.5)*14*d,S[1]+(f()-.5)*14*d,I])}}for(let v=0;v<4;v++)h.push([u[8][0],u[8][1]+v*10*d,-Math.PI/2+(v-1.5)*.5]);h.sort(()=>f()-.5);const g=Math.floor(h.length*.4),m=(v,x)=>ir(l,f,v[0],v[1],v[2],t*d*(.75+.4*f()),o*d*(.8+.35*f()),e,a,x);h.slice(0,g).forEach(v=>m([v[0],v[1],v[2]+(f()-.5)*.8],.15+.35*f()));for(const[v,x,b]of p)Wo(l,v,x,b,n);h.slice(g).forEach((v,x)=>m(v,.5+.5*x/(h.length-g)))}}function ea({shape:e,length:t,width:o,colour:a,count:r=170,fill:s=.8}){return n=>{const{size:i,random:l}=n,c=i/512,f=[];for(let d=0;d<7;d++){const h=d/7*or+l()*.5,u=i*(.2+.07*l());f.push([i*.5+Math.cos(h)*u,i*.5+Math.sin(h)*u*.92,i*(.17+.05*l())])}f.push([i*.5,i*.5,i*.2]);for(let d=0;d<r;d++){const h=d/r,[u,p,g]=f[Math.floor(l()*f.length)],m=l()*or,v=g*Math.sqrt(l())*(h<.4?s:1.04),x=u+Math.cos(m)*v,b=p+Math.sin(m)*v,w=Math.atan2(b-i*.52,x-i*.5);ir(n,l,x,b,w+(l()-.5)*1.9,t*c*(.7+.5*l()),o*c*(.75+.45*l()),e,a,h**1.2)}if(n.w)for(const[d,h,u]of f)J1(n.w,l,i*.5,i*.99,d+(l()-.5)*u,h-u*.5,7*c,3)}}function J1(e,t,o,a,r,s,n,i){const l=(o+r)/2+(t()-.5)*Math.abs(s-a)*.25,c=(a+s)/2;if(e.strokeStyle="#fff",e.lineCap="round",e.lineWidth=Math.max(1,n),e.beginPath(),e.moveTo(o,a),e.quadraticCurveTo(l,c,r,s),e.stroke(),!!i)for(let f=0;f<3;f++){const d=.45+.5*t(),h=o+(r-o)*d,u=a+(s-a)*d,p=Math.atan2(s-a,r-o)+(f-1)*.7+(t()-.5)*.4,g=Math.hypot(r-o,s-a)*(.35+.25*t());J1(e,t,h,u,h+Math.cos(p)*g,u+Math.sin(p)*g,n*.6,i-1)}}function as({a:e,n:t},o,a,r,s,n,i,l,c,f,d){for(let h=0;h<i;h++){const u=h/i,p=a+Math.cos(s)*n*u,g=r+Math.sin(s)*n*u,m=h%2?1:-1,v=s+m*(.55+.45*o()),x=l*(.75+.4*o())*(1-.35*u),b=Xt(.62,1.08,f)*(.82+.34*o());for(const[w,M]of[[e,pa(c,b)],[t,So(Math.cos(v)*.5+(o()-.5)*.5,Math.sin(v)*.5+(o()-.5)*.5,150)]])w.strokeStyle=M,w.lineWidth=d,w.lineCap="round",w.beginPath(),w.moveTo(p,g),w.lineTo(p+Math.cos(v)*x,g+Math.sin(v)*x),w.stroke()}}function rs({colour:e,reach:t,width:o,pairs:a=13,angle:r=.95,wood:s=[84,66,50],density:n=1,droop:i=.1}){return l=>{const{size:c,random:f}=l,d=c/512,h=[];for(let u=0;u<=10;u++)h.push([c*.5+Math.sin(u*.7)*4*d,c*(.99-u*.094)]);for(const u of[0,1]){for(let p=0;p<a;p++)for(const g of[-1,1]){if(u===0&&f()<.35)continue;const m=(p+.4+.4*f())/a,v=h[Math.min(10,Math.floor(m*10))],x=Xt(c*.97,c*.1,m),b=c*.47*Math.min(1,(1-m)*1.25+.1)*(.85+.25*f())*(m<.12?.75:1),w=-Math.PI/2+g*(r+(f()-.5)*.25-.25*m),M=[v[0]+Math.cos(w)*b*.5,x+Math.sin(w)*b*.5],D=w+g*i;u&&Wo(l,[[v[0],x],M],2.2*d,1.2*d,s),as(l,f,v[0],x,w,b*.55,Math.round(b*.2/d*n),t*d,e,u?.5+.5*f():.1+.2*f(),o*d),as(l,f,M[0],M[1],D,b*.5,Math.round(b*.2/d*n),t*d*.95,e,u?.6+.4*f():.15,o*d);for(const C of[-1,1])as(l,f,M[0],M[1],D+C*.7,b*.3,Math.round(b*.1/d*n),t*d*.85,e,u?.5+.5*f():.2,o*d)}u||Wo(l,h,5*d,2*d,s)}as(l,f,h[8][0],h[8][1],-Math.PI/2,c*.17,34,t*d,e,.9,o*d)}}function B0({colour:e,count:t,radius:o,width:a,reach:r}){return s=>{const{size:n,random:i}=s,l=n/512,c=[];for(let f=0;f<t;f++){const d=-Math.PI/2+(i()-.5)*or*.94,h=n*(.06+.34*Math.sqrt(i()));c.push([n*.5+Math.cos(d)*h,n*.54+Math.sin(d)*h*.98])}for(const[f,d]of c)Wo(s,[[n*.5,n*.97],[Xt(n*.5,f,.5),Xt(n*.8,d,.6)],[f,d]],4*l,1.8*l,[96,72,52]);c.forEach(([f,d],h)=>{const u=h/t;for(let p=0;p<r;p++){const g=p/r*or+i()*.4,m=o*l*(.6+.45*i()),v=(i()-.5)*.3,x=Xt(.62,1.06,u)*(.85+.3*i());for(const[b,w]of[[s.a,pa(e,x)],[s.n,So(Math.cos(g)*.75,Math.sin(g)*.75,150)]])b.strokeStyle=w,b.lineWidth=a*l,b.lineCap="round",b.beginPath(),b.moveTo(f,d),b.quadraticCurveTo(f+Math.cos(g)*m*.6,d+Math.sin(g)*m*.6,f+Math.cos(g+v)*m,d+Math.sin(g+v)*m),b.stroke()}})}}function R0({colour:e,fronds:t,leaflets:o,length:a,width:r,spread:s=1.5,wood:n=[96,88,58]}){return i=>{const{size:l,random:c}=i,f=l/512;for(let d=0;d<t;d++){const h=d/t,u=-Math.PI/2+(c()-.5)*2*s,p=l*(.3+.16*c()),g=l*.5+(c()-.5)*l*.3*Math.min(1,s),m=l*(.93-.36*c()),v=(c()-.5)*.6,x=b=>[g+Math.cos(u+v*b)*p*b,m+Math.sin(u+v*b)*p*b];Wo(i,[[l*.5,l*.97],[g,m]],3*f,1.6*f,n),Wo(i,[x(0),x(.35),x(.7),x(1)],2*f,1*f,n);for(let b=0;b<o;b++)for(const w of[-1,1]){const M=.12+.88*b/o,[D,C]=x(M);ir(i,c,D,C,u+v*M+w*1.1,a*f*(1-.35*M),r*f,"narrow",e,.3+.7*h)}}}}function U3(e){const{size:t,random:o}=e,a=t/512,r=[86,108,58];for(const s of[0,1])for(let n=0;n<54;n++)for(const i of[-1,1]){const l=(n+o()*.6)/54,c=t*(.97-.93*l),f=t*.46*Math.sin(Math.PI*Math.min(1,.2+l*.78))**.7*(.9+.15*o()),d=-Math.PI/2+i*(1.15-.5*l+(o()-.5)*.14);ir(e,o,t*.5,c,d,f,6.6*a,"narrow",r,s?.6+.4*o():.2)}Wo(e,[[t*.5,t],[t*.5,t*.5],[t*.5,t*.05]],7*a,2*a,[142,146,86])}function G3(e){const{size:t,random:o}=e,a=t/512,r=t*.5,s=t*.62;Wo(e,[[r,t],[r,s]],9*a,7*a,[132,140,78]);for(let n=0;n<46;n++){const i=n/45,l=-Math.PI/2+(i-.5)*4.6,c=t*(.36+.09*Math.cos((i-.5)*3))*(.92+.12*o());ir(e,o,r,s,l,c,11*a,"narrow",[94,114,68],n%2?.95:.6)}}function W3(e){const{size:t,random:o}=e,a=t/512;for(let r=0;r<120;r++){const s=t*(.5+(o()-.5)*.34),n=-Math.PI/2+(s/t-.5)*2.6+(o()-.5)*.5,i=t*(.5+.4*o()),l=Xt(.6,1.1,r/120);for(const[c,f]of[[e.a,pa([134,134,76],l*(.85+.3*o()))],[e.n,So(Math.cos(n)*.6,-.3,200)]])c.strokeStyle=f,c.lineWidth=(2.4+1.6*o())*a,c.lineCap="round",c.beginPath(),c.moveTo(s,t*.995),c.quadraticCurveTo(s+Math.cos(n)*i*.45,t-i*.62,s+Math.cos(n)*i*.95,t*.99+Math.sin(n)*i),c.stroke()}}function Q3(e){const{size:t,random:o}=e,a=t/512;for(let s=0;s<70;s++)ir(e,o,t*(.5+(o()-.5)*.5),t*(.95-.4*o()),-Math.PI/2+(o()-.5)*2,60*a,12*a,"oval",[84,112,50],s/70);const r=[[206,92,104],[222,188,84],[226,222,214],[162,110,178]];for(let s=0;s<44;s++){const n=t*(.5+(o()-.5)*.74),i=t*(.12+.55*o()),l=r[Math.floor(o()*4)],c=(15+9*o())*a;for(let f=0;f<6;f++){const d=f/6*or;for(const[h,u]of[[e.a,pa(l,.85+.25*o())],[e.n,So(Math.cos(d)*.4,Math.sin(d)*.4,190)]])h.fillStyle=u,h.beginPath(),h.ellipse(n+Math.cos(d)*c*.6,i+Math.sin(d)*c*.6,c*.55,c*.34,d,0,or),h.fill()}}}function V3(e){const{a:t,n:o,size:a}=e,r=t.createLinearGradient(a*.2,0,a*.8,0);r.addColorStop(0,"rgb(96,120,96)"),r.addColorStop(.5,"rgb(142,164,134)"),r.addColorStop(1,"rgb(90,112,92)");const s=o.createLinearGradient(a*.2,0,a*.8,0);s.addColorStop(0,So(-.8,0,60)),s.addColorStop(.5,So(0,0,60)),s.addColorStop(1,So(.8,0,60));for(const[n,i]of[[t,r],[o,s]])n.fillStyle=i,n.beginPath(),n.moveTo(a*.3,a),n.quadraticCurveTo(a*.1,a*.5,a*.5,a*.01),n.quadraticCurveTo(a*.9,a*.5,a*.7,a),n.fill();t.strokeStyle="rgb(112,104,70)",t.lineWidth=a*.012,t.beginPath(),t.moveTo(a*.3,a),t.quadraticCurveTo(a*.1,a*.5,a*.5,a*.01),t.quadraticCurveTo(a*.9,a*.5,a*.7,a),t.stroke()}function Lt(e,t){const o=new Float32Array(t*t).map(()=>e()),a=(r,s)=>o[(s%t+t)%t*t+(r%t+t)%t];return(r,s)=>{const n=Math.floor(r),i=Math.floor(s),l=r-n,c=s-i,f=l*l*(3-2*l),d=c*c*(3-2*c);return Xt(Xt(a(n,i),a(n+1,i),f),Xt(a(n,i+1),a(n+1,i+1),f),d)}}function lr(e,t,o){const{a,n:r,size:s}=e,n=a.createImageData(s,s),i=r.createImageData(s,s),l=new Float32Array(s*s);for(let c=0;c<s;c++)for(let f=0;f<s;f++)l[c*s+f]=t(f/s,c/s);for(let c=0;c<s;c++)for(let f=0;f<s;f++){const d=c*s+f,h=d*4,u=l[d],p=(l[c*s+(f+1)%s]-l[c*s+(f+s-1)%s])*s/90,g=(l[(c+1)%s*s+f]-l[(c+s-1)%s*s+f])*s/90,m=o(u,f/s,c/s);n.data.set([m[0],m[1],m[2],255],h),i.data.set([128-Math.max(-1,Math.min(1,p))*100,128-Math.max(-1,Math.min(1,g))*100,0,255],h)}a.putImageData(n,0,0),r.putImageData(i,0,0)}function j3(e){const{a:t,n:o,size:a,random:r,bark:s,barkNormal:n}=e;if(s&&n){t.drawImage(s,0,0,a,a),o.drawImage(n,0,0,a,a),o.globalCompositeOperation="multiply",o.fillStyle="rgb(255,255,0)",o.fillRect(0,0,a,a),o.globalCompositeOperation="source-over";return}const i=Lt(r,16),l=Lt(r,64);lr(e,(c,f)=>.6*Math.abs(i(c*16,f*4)-.5)*2+.4*l(c*64,f*32),c=>[78+c*70,68+c*62,56+c*52])}function q3(e){const t=Lt(e.random,16),o=Lt(e.random,64),a=Lt(e.random,32);lr(e,(r,s)=>o(r*64,s*64)*.2+(t(r*4,s*64)>.8?0:.5),(r,s,n)=>{const i=a(s*8,n*32)*.6+t(s*4,n*64)*.4,l=i>.64?.3:i>.58?.7:1,c=t(s*4+3,n*4),f=(.78+.2*o(s*64,n*64))*l*(.74+.34*c);return[184*f,173*f,156*f-10*c]})}function Y3(e){const t=Lt(e.random,16),o=Lt(e.random,64);lr(e,(a,r)=>.5*t(a*16,r*8)+.3*o(a*64,r*64),(a,r,s)=>{const n=t(r*8,s*4);return[96+n*38-a*34,89+n*32-a*32,78+n*24-a*28]})}function K3(e){const t=Lt(e.random,32);lr(e,(o,a)=>{const r=(a*14+t(o*8,a*8)*.35)%1;return Math.min(1,r*1.6)*.6+t(o*32,a*32)*.4},o=>[92+o*62,82+o*54,68+o*46])}function X3(e){const t=Lt(e.random,16),o=Lt(e.random,64);lr(e,(a,r)=>{const s=Math.abs(t(a*16+t(a*8,r*4)*1.4,r*5.333)-.5)*2;return Math.min(1,s*2.4)*.75+o(a*64,r*64)*.25},a=>[72+a*66,60+a*50,50+a*42])}function Z3(e){const t=Lt(e.random,16),o=Lt(e.random,64);lr(e,(a,r)=>t(a*16,r*16)*.6+o(a*64,r*64)*.4,a=>{const r=150+a*80;return[r,r,r]})}const Oe={maple:[90,114,56],oak:[86,106,56],oval:[88,112,58],fine:[100,122,60],birch:[104,126,62],narrow:[100,120,82],spruce:[78,106,72],pine:[92,116,68],cedar:[80,108,56],pinnate:[116,134,74],shrub:[84,114,50]},J3={...ni,twigMaple:Ma({shape:"maple",length:40,width:23,colour:Oe.maple,shoots:13,per:13}),twigOak:Ma({shape:"oak",length:40,width:17,colour:Oe.oak,shoots:13,per:14}),twigOval:Ma({shape:"oval",length:36,width:14,colour:Oe.oval,shoots:13,per:14}),twigFine:Ma({shape:"oval",length:32,width:10,colour:Oe.fine,shoots:13,per:15}),twigBirch:Ma({shape:"birch",length:36,width:17,colour:Oe.birch,shoots:12,per:13,wood:[84,62,48]}),twigNarrow:Ma({shape:"narrow",length:98,width:9,colour:Oe.narrow,shoots:9,per:8,spread:.9}),twigSpruce:rs({colour:Oe.spruce,reach:19,width:2.5,pairs:15,angle:.92}),twigPine:B0({colour:Oe.pine,count:26,radius:66,width:2.1,reach:60}),twigCedar:rs({colour:Oe.cedar,reach:13,width:4,pairs:16,angle:.74,droop:-.15,wood:[88,74,52],density:1.15}),frond:U3,fan:G3,twigPinnate:R0({colour:Oe.pinnate,fronds:24,leaflets:15,length:24,width:5}),clumpMaple:ea({shape:"maple",length:28,width:16,colour:Oe.maple,count:780}),clumpOak:ea({shape:"oak",length:29,width:13,colour:Oe.oak,count:860}),clumpOval:ea({shape:"oval",length:26,width:10,colour:Oe.oval,count:900}),clumpFine:ea({shape:"oval",length:28,width:8.5,colour:Oe.fine,count:620}),clumpBirch:ea({shape:"birch",length:23,width:11,colour:Oe.birch,count:900}),clumpNarrow:ea({shape:"narrow",length:60,width:6,colour:Oe.narrow,count:430}),clumpSpruce:rs({colour:Oe.spruce,reach:24,width:3.6,pairs:13,angle:.85,density:1.1}),clumpPine:B0({colour:Oe.pine,count:76,radius:44,width:2.4,reach:46}),clumpCedar:rs({colour:Oe.cedar,reach:18,width:5,pairs:14,angle:.7,droop:-.15,wood:[88,74,52],density:1.15}),clumpPinnate:R0({colour:Oe.pinnate,fronds:52,leaflets:13,length:24,width:5.5,spread:2.6}),shrub:ea({shape:"oval",length:30,width:11,colour:Oe.shrub,count:560,fill:.95}),grass:W3,flower:Q3,blade:V3,barkRough:j3,barkBirch:q3,barkSmooth:Y3,barkPalm:K3,barkPine:X3,solid:Z3},_3=e=>Math.log2(e)+1;function I0(e,t){const o=t/2,a=new Uint8ClampedArray(o*o*4);for(let r=0;r<o;r++)for(let s=0;s<o;s++){let n=0,i=0,l=0,c=0,f=0,d=0,h=0;for(let p=0;p<4;p++){const g=((r*2+(p>>1))*t+s*2+(p&1))*4,m=e[g+3];n+=e[g]*m,i+=e[g+1]*m,l+=e[g+2]*m,c+=m,f+=e[g],d+=e[g+1],h+=e[g+2]}const u=(r*o+s)*4;c>0?(a[u]=n/c,a[u+1]=i/c,a[u+2]=l/c):(a[u]=f/4,a[u+1]=d/4,a[u+2]=h/4),a[u+3]=c/4}return a}function $3(e,t){const o=t/2,a=new Uint8ClampedArray(o*o);for(let r=0;r<o;r++)for(let s=0;s<o;s++){const n=r*2*t+s*2;a[r*o+s]=(e[n]+e[n+1]+e[n+t]+e[n+t+1])/4}return a}function _1(e,t){let o=0;for(let a=3;a<e.length;a+=4)e[a]*t>=127.5&&o++;return o/(e.length/4)}function eu(e,t){let o=.25,a=8;for(let n=0;n<12;n++){const i=(o+a)/2;_1(e,i)<t?o=i:a=i}const r=new Uint8ClampedArray(e),s=(o+a)/2;for(let n=3;n<r.length;n+=4)r[n]=e[n]*s;return r}function P0(e,t,o){const a=_3(e),r=[];for(let n=0;n<a;n++){const i=e>>n;r.push({data:new Uint8Array(i*i*4*t),width:i,height:i,depth:t})}const s=new Yl(r,e,e,t,ro,yo);return s.colorSpace=o?kt:Ur,s.minFilter=ja,s.magFilter=ye,s.wrapS=s.wrapT=qa,s.generateMipmaps=!1,s.anisotropy=1,{texture:s,mips:r}}function k0(e,t){let o=0,a=0,r=0,s=0;for(let i=0;i<e.length;i+=4)e[i+3]>200&&(o+=e[i],a+=e[i+1],r+=e[i+2],s++);const n=s?[o/s,a/s,r/s]:t;for(let i=0;i<e.length;i+=4)e[i+3]<24&&(e[i]=n[0],e[i+1]=n[1],e[i+2]=n[2]);return n}async function F0(e){try{const t=await fetch(e);return t.ok?await createImageBitmap(await t.blob()):null}catch{return null}}async function tu({size:e=512,base:t="assets/vegetation/"}={}){const o=e/2,a=pi.length,r=P0(e,a,!0),s=P0(o,a,!1),n=()=>new OffscreenCanvas(e,e).getContext("2d",{willReadFrequently:!0}),i=new OffscreenCanvas(o,o).getContext("2d",{willReadFrequently:!0}),[l,c]=await Promise.all([F0(t+"bark-color.jpg"),F0(t+"bark-normal.jpg")]),f={},d=n();return pi.forEach((h,u)=>{const p=n(),g=n(),m=d;m.clearRect(0,0,e,e),J3[h]({a:p,n:g,w:m,size:e,random:nt(u*7919+13),bark:l,barkNormal:c});const v=hc.has(h);let x=p.getImageData(0,0,e,e).data;f[h]=k0(x,[90,110,60]);const b=v?1:_1(x,1);for(let D=0;D<r.mips.length;D++){const C=e>>D,y=D&&!v?eu(x,b):x;r.mips[D].data.set(y,u*C*C*4),C>1&&(x=I0(x,C))}i.globalCompositeOperation="copy",i.drawImage(g.canvas,0,0,o,o);let w=i.getImageData(0,0,o,o).data;k0(w,[128,128,160]),i.drawImage(m.canvas,0,0,o,o);let M=i.getImageData(0,0,o,o).data.filter((D,C)=>C%4===3);for(let D=0;D<w.length;D+=4)w[D+3]=255;for(let D=0;D<s.mips.length;D++){const C=o>>D,y=w.slice();for(let B=0;B<C*C;B++)y[B*4+3]=v?255:M[B];s.mips[D].data.set(y,u*C*C*4),C>1&&(w=I0(w,C),M=$3(M,C))}}),r.texture.needsUpdate=s.texture.needsUpdate=!0,{albedo:r.texture,surface:s.texture,means:f}}const Vr=`
attribute vec4 iPlace;
attribute vec4 iScale;
attribute vec4 iTint;
`,$1=`
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uSize;
float vegStretch(float scaleY) {return clamp(uSize.x*scaleY/uSize.y,.5,1.3);}
vec2 vegFade(vec3 root,float scaleY) {
  float d=distance(uEye,root)/vegStretch(scaleY);
  return vec2(uRange.y>0.?smoothstep(uRange.x,uRange.y,d):1.,uRange.w>0.?1.-smoothstep(uRange.z,uRange.w,d):1.);
}
`,el=`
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
`,ar=`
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
`,tl=`
float vegShedHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegShedNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(vegShedHash(i),vegShedHash(i+vec2(1.,0.)),f.x),mix(vegShedHash(i+vec2(0.,1.)),vegShedHash(i+1.),f.x),f.y);}
vec2 vegShed(float leafCover,float twigs,float twigW,vec2 uv,float on,float card) {
  if (on>=.999) return vec2(leafCover,0.);
  float n=vegShedNoise(uv*4.+card*37.),kept=smoothstep(n-.08,n+.08,on*1.16-.08);
  // Twigs thinner than a pixel are a haze: their share of it, not a cut.
  return vec2(leafCover*kept,mix(clamp((twigs-.42)/max(twigW,.04)+.5,0.,1.),twigs*.8,smoothstep(.15,.5,twigW))*(1.-kept));
}
`,ol=`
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
`,al=`
float vegCover(float a,vec2 uv,float square) {
  vec2 x=dFdx(uv),y=dFdy(uv);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  float cut=.5+square*.7*smoothstep(.78,.36,turned);
  return clamp((a-cut)/max(fwidth(a),.02)+.5,0.,1.);
}
`,rl=`
uniform vec3 uSky[6];
vec3 vegSky(vec3 n) {
  vec3 q=n*n;
  return q.x*(n.x<0.?uSky[1]:uSky[0])+q.y*(n.y<0.?uSky[3]:uSky[2])+q.z*(n.z<0.?uSky[5]:uSky[4]);
}
`,sl=`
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
`,nl=`
vec3 vegColour(vec3 texel,vec3 tint,float leaf,float ao,float patchy) {
  vec3 leafy=texel*tint*mix(vec3(.9,.96,.86),vec3(1.07,1.03,.94),ao)*(1.+patchy*vec3(.12,.06,-.05));
  // Summer leaves in full sun read darker and greyer than their scans.
  leafy=mix(vec3(dot(leafy,vec3(.2126,.7152,.0722))),leafy,.86)*vec3(.7,.69,.72);
  return mix(texel*mix(vec3(1.),tint,.15)*vec3(.66,.63,.6),leafy,leaf);
}
`;function ou(){const e=[[.8,.85,.9],[.8,.85,.9],[1.3,1.45,1.7],[.35,.36,.3],[.8,.85,.9],[.8,.85,.9]];return{uEye:{value:new V},uTime:{value:0},uWind:{value:new X(.8,.45)},uSun:{value:new V(.5,.7,.4).normalize()},uMinAmbient:{value:new V(.16,.18,.2)},uAutumn:Ne.uAutumn,uLeaf:Ne.uLeaf,uBloom:Ne.uBloom,uNight:Ne.uNight,uHorizon:{value:new X(520,640)},uFarLimit:{value:new X(2500,3e3)},uSky:{value:e.map(t=>new V(...t))}}}const il={alphaToCoverage:!0},co=(e,t)=>{for(const[o,a]of Object.entries(t)){if(!e.includes(o))throw new Error(`vegetation shader: ${o} not found`);e=e.replace(o,()=>a)}return e},ll=`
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
`,ii=`mat2 vegTurn=mat2(cos(iPlace.w),-sin(iPlace.w),sin(iPlace.w),cos(iPlace.w));
`,cl=`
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
`,fl=`#include <project_vertex>
if (vegF.x<=0. || vegF.y<=0.) gl_Position=vec4(2.,2.,2.,1.);`;function Nn({textures:e,uniforms:t,size:o,range:a,detail:r=new Ie,wind:s=!0,gain:n=[1,1,1],prepass:i=!1,spread:l=0,field:c=!1}){const f=new dt({side:c?Tr:Ce,color:16777215,depthWrite:!i,...c?{alphaTest:.5}:il});f.name="vegetation-foliage";const d={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uRange:{value:a},uSize:{value:o},uDetail:{value:r},uAnimate:{value:s?1:0},uSpread:{value:l},uGain:{value:new V(...n)}};return f.userData.uniforms=d,f.onBeforeCompile=h=>{Object.assign(h.uniforms,t,d),h.vertexShader=co(h.vertexShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
${Vr}${$1}${el}${ll}${rl}${ar}
attribute vec4 vegData;
uniform vec3 uSun;
uniform float uAnimate;
uniform float uSpread;
varying vec4 vSeason;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;`,"#include <beginnormal_vertex>":`${ii}
vec3 objectNormal=normal/max(iScale.xyz,vec3(.05));
objectNormal.xz=vegTurn*objectNormal.xz;
objectNormal=normalize(objectNormal);`,"#include <begin_vertex>":`${cl}
vLeaf=vec4(iTint.rgb,vegData.w/255.);
vTone=vec3(vegData.y/255.,sin(dot(position,vec3(.9,1.3,1.1))/uSize.x*9.+iTint.w*40.),uDetail.x>0.?(1.-vegKeep(vegD))/(1.-uDetail.w):uDetail.w);
vIrradiance=vegSky(objectNormal);`,"#include <project_vertex>":fl,"#include <worldpos_vertex>":`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(uSpread>0.?.35+(vegData.w>0.?uSpread*max(iScale.x,iScale.z):max(0.,(uSize.x*iScale.y*.5+iPlace.y-transformed.y)*uSun.y)):.12);
#endif`}),h.fragmentShader=co(h.fragmentShader,{"#include <common>":`#undef USE_ENVMAP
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
${al}${nl}${ar}${tl}${ol}`,"#include <lights_lambert_pars_fragment>":`#include <lights_lambert_pars_fragment>
${sl}`,"#include <map_fragment>":`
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
vec3 nonPerturbedNormal=normal;`,"#include <normal_fragment_maps>":"","#include <envmap_fragment>":""})},f.customProgramCacheKey=()=>"vegetation-foliage-7"+(c?"-field":""),f}function au({textures:e,uniforms:t,size:o,range:a,detail:r=new Ie,wind:s=!0}){const n=new Wn({side:Ce,colorWrite:!1,alphaToCoverage:!0,polygonOffset:!0,polygonOffsetFactor:.5,polygonOffsetUnits:2});n.name="vegetation-prepass";const i={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uRange:{value:a},uSize:{value:o},uDetail:{value:r},uAnimate:{value:s?1:0}};return n.onBeforeCompile=l=>{Object.assign(l.uniforms,t,i),l.vertexShader=co(l.vertexShader,{"#include <common>":`#include <common>
${Vr}${$1}${el}${ll}${ar}
attribute vec4 vegData;
uniform float uAnimate;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;`,"#include <begin_vertex>":ii+cl+"vLeafy=vegData.w/255.;","#include <project_vertex>":fl}),l.fragmentShader=co(l.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uSurface;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;
${al}${tl}`,"#include <map_fragment>":`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
float vegA=vegCover(texture(uAlbedo,vegUv).a,vLeafUv.xy,step(.1,vLeafUv.z-floor(vLeafUv.z+.5)));
float vegTwigs=texture(uSurface,vegUv).a,vegTwigW=fwidth(vegTwigs);
vec2 vegOn=vLeafy>.5 && vSeason.x<.999?vegShed(vegA,vegTwigs,vegTwigW,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
diffuseColor.a=max(vegOn.x,vegOn.y);
if (diffuseColor.a<=0.) discard;`})},n.customProgramCacheKey=()=>"vegetation-prepass-5",n}function ru({textures:e,uniforms:t}){const o=new Ps({side:Ce});return o.name="vegetation-depth",o.onBeforeCompile=a=>{Object.assign(a.uniforms,t,{uAlbedo:{value:e.albedo}}),a.vertexShader=co(a.vertexShader,{"#include <common>":`#include <common>
${Vr}
attribute vec4 vegData;
uniform vec3 uEye;
varying vec3 vLeafUv;`,"#include <begin_vertex>":`${ii}
vec3 transformed=position*iScale.xyz*(1.-smoothstep(45.,70.,distance(uEye,iPlace.xyz)));
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,mod(vegData.x,128.));`}),a.fragmentShader=co(a.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
varying vec3 vLeafUv;`,"#include <map_fragment>":"if (texture(uAlbedo,vec3(vLeafUv.xy,floor(vLeafUv.z+.5))).a<.5) discard;"})},o.customProgramCacheKey=()=>"vegetation-depth-2",o}const ws=8,zt=[0,.35,.75,1.25],Et=128,su=e=>Math.hypot(e.height*.5,e.radius),nu=`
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
}`,iu=`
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
}`,lu="in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",cu=`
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
}`;function fu(e,t,o){const a=ws*Et,r=zt.length*Et,s=t.length,n=()=>{const D=new fi(a,r,s,{depthBuffer:!1,generateMipmaps:!0,minFilter:ja,magFilter:ye});return D.texture.anisotropy=1,D},i=n(),l=n(),c=new fi(a,r,s,{depthBuffer:!1,format:Za,generateMipmaps:!0,minFilter:ja,magFilter:ye}),f=()=>new Le(a*2,r*2,{minFilter:ye,magFilter:ye}),d=f(),h=f(),u=new An({glslVersion:Ms,vertexShader:nu,fragmentShader:iu,side:Ce,uniforms:{uAlbedo:{value:o.albedo},uSurface:{value:o.surface},uMode:{value:0},uView:{value:new Ie},uSpan:{value:1},uThin:{value:new X(1,0)}}}),p=new An({glslVersion:Ms,vertexShader:lu,fragmentShader:cu,depthTest:!1,depthWrite:!1,uniforms:{uSource:{value:null},uCover:{value:null},uMean:{value:new Ie}}}),g=new Uo,m=new Ve(t[0].geometry,u),v=new Xa;m.frustumCulled=!1,g.add(m);const x=new Uo,b=new Ve(new Do(2,2),p),w=new Xa(-1,1,1,-1,0,1);b.frustumCulled=!1,x.add(b);const M={target:e.getRenderTarget(),clear:e.getClearColor(new Ke).clone(),alpha:e.getClearAlpha(),auto:e.autoClear,shadows:e.shadowMap.autoUpdate,tone:e.toneMapping};return e.shadowMap.autoUpdate=!1,e.toneMapping=Kn,e.autoClear=!1,t.forEach((D,C)=>{m.geometry=D.geometry,u.uniforms.uThin.value.set(D.keep??1,D.grow??0);const y=(I,k)=>{u.uniforms.uMode.value=I,k.scissorTest=!1,k.viewport.set(0,0,a*2,r*2),e.setRenderTarget(k),e.setClearColor(0,0),e.clear(),zt.forEach((P,T)=>{for(let O=0;O<ws;O++){const A=O/ws*Math.PI*2,E=D.radius,z=Math.cos(P)*D.height*.5+Math.sin(P)*E,F=D.height+D.radius*2;v.left=-E,v.right=E,v.top=z,v.bottom=-z,v.near=.1,v.far=F*3,v.updateProjectionMatrix(),v.position.set(Math.cos(A)*Math.cos(P)*F,D.height*.5+Math.sin(P)*F,Math.sin(A)*Math.cos(P)*F),v.lookAt(0,D.height*.5,0),u.uniforms.uView.value.set(Math.cos(A)*Math.cos(P),Math.sin(P),Math.sin(A)*Math.cos(P),D.height*.5),u.uniforms.uSpan.value=su(D),k.viewport.set(O*Et*2,T*Et*2,Et*2,Et*2),k.scissor.set(O*Et*2,T*Et*2,Et*2,Et*2),k.scissorTest=!0,e.setRenderTarget(k),e.render(g,v)}})};y(0,d),y(1,h);const B=D.mean??[.4,.5,.28],S=(I,k,P,T)=>{p.uniforms.uSource.value=I.texture,p.uniforms.uCover.value=k.texture,p.uniforms.uMean.value.set(...T),e.setRenderTarget(P,C),e.render(x,w)};S(d,d,i,[...B,0]),S(h,d,l,[.5,.5,.5,.7]),y(2,h),S(h,h,c,[0,0,0,-1])}),e.setRenderTarget(M.target),e.setClearColor(M.clear,M.alpha),e.autoClear=M.auto,e.shadowMap.autoUpdate=M.shadows,e.toneMapping=M.tone,d.dispose(),h.dispose(),u.dispose(),p.dispose(),b.geometry.dispose(),{albedo:i.texture,normal:l.texture,bare:c.texture,targets:[i,l,c],index:Object.fromEntries(t.map((D,C)=>[D.name,C])),forms:t.map((D,C)=>new Ie(D.height,D.radius,D.reference,C)),gain:t.map(D=>new V(...D.gain??[1,1,1])),dispose(){i.dispose(),l.dispose(),c.dispose()}}}const so=ws.toFixed(1),ys=zt.length.toFixed(1),li=(zt.length-1).toFixed(1),du=`
float vegFar=length(vegTo),vegPlan=max(length(vegTo.xz),.001);
vec3 vegDir=vegTo/max(vegFar,.001);
vec3 vegRight=vec3(vegTo.z,0.,-vegTo.x)/vegPlan;
vec3 vegUp=cross(vegDir,vegRight);
float vegEl=clamp(atan(vegTo.y,vegPlan),0.,1.45);
float vegWide=vegForm.y*(iScale.x+iScale.z)*.5;
float vegHigh=cos(vegEl)*vegForm.x*.5*iScale.y+sin(vegEl)*vegWide;
// Azimuth of the viewer in the tree's own frame.
float vegStep=fract((atan(vegTo.z,vegTo.x)+iPlace.w)/6.2831853)*${so};
float vegRow=0.;
${zt.slice(1).map((e,t)=>`vegRow+=clamp((vegEl-${zt[t].toFixed(4)})/${(e-zt[t]).toFixed(4)},0.,1.);`).join(`
`)}
vFrames=vec4(floor(vegStep),fract(vegStep),floor(vegRow),fract(vegRow));
vQuad=uv;
vLayer=vegForm.w;
vec3 transformed=vegMid+vegRight*(uv.x*2.-1.)*vegWide+vegUp*(uv.y*2.-1.)*vegHigh;
`,hu=`
vec3 vegCell(float az,float row) {
  // Interpolated constants arrive a hair off: round before wrapping, or frame 0 reads past the last one.
  vec2 cell=vec2(mod(floor(az+.5),${so}),min(floor(row+.5),${li}));
  return vec3((cell+clamp(vQuad,.008,.992))/vec2(${so},${ys}),floor(vLayer+.5));
}
`,uu=`
float vegBlot(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegBlots(vec2 q,float seed) {
  vec2 p=q*vec2(7.,8.)+seed*61.,i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(vegBlot(i),vegBlot(i+vec2(1.,0.)),f.x),mix(vegBlot(i+vec2(0.,1.)),vegBlot(i+1.),f.x),f.y);
}
float vegMelt(vec2 fade,float blot) {return smoothstep(-.12,.12,fade.x*1.24-.12-blot)*smoothstep(-.12,.12,fade.y*1.24-.12-blot);}
`,pu=`
vec3 vegFrameDir(float az,float el) {float a=mod(floor(az+.5),${so})/${so}*6.2831853;return vec3(cos(a)*cos(el),sin(el),sin(a)*cos(el));}
float vegRowAngle(float row) {
  float r=min(floor(row+.5),${li});
  return ${zt.map((e,t)=>`r<${t}.5?${e.toFixed(4)}:`).join("")}${zt.at(-1).toFixed(4)};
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
`;function L0({atlas:e,uniforms:t,range:o,far:a=!1}){const r=new dt({side:Ce,color:16777215,...il}),s=e.forms.length;r.name="vegetation-impostor";const n={uAtlas:{value:e.albedo},uAtlasNormal:{value:e.normal},uAtlasBare:{value:e.bare},uRange:{value:o},uForm:{value:e.forms},uGain:{value:e.gain},uIn:{value:e.fades}};return r.userData.uniforms=n,r.onBeforeCompile=i=>{Object.assign(i.uniforms,t,n),i.vertexShader=co(i.vertexShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
${Vr}
attribute float iForm;
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uHorizon;
uniform vec2 uFarLimit;
uniform vec3 uSun;
uniform vec4 uForm[${s}];
uniform vec4 uIn[${s}];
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
${ar}
${pu}
${Ec}`,"#include <fog_vertex>":`#include <fog_vertex>
${Bc}`,"#include <beginnormal_vertex>":"vec3 objectNormal=vec3(0.,1.,0.);","#include <begin_vertex>":`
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
float vegStep=fract(atan(vegRay.z,vegRay.x)/6.2831853)*${so};
float vegRow=0.;
${zt.slice(1).map((l,c)=>`vegRow+=clamp((vegEl-${zt[c].toFixed(4)})/${(l-zt[c]).toFixed(4)},0.,1.);`).join(`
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
#endif`}),i.fragmentShader=co(i.fragmentShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasNormal;
uniform sampler2DArray uAtlasBare;
uniform vec3 uGain[${s}];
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
${rl}${uu}${nl}${ar}${ol}
vec3 vegCellAt(vec2 uv,float az,float row) {
  vec2 cell=vec2(mod(floor(az+.5),${so}),min(floor(row+.5),${li}));
  return vec3((cell+clamp(uv,.004,.996))/vec2(${so},${ys}),floor(vLayer+.5));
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
${sl}`,"#include <fog_pars_fragment>":Rc,"#include <map_fragment>":`
vec2 vegDx=dFdx(vA.xy)/vec2(${so},${ys}),vegDy=dFdy(vA.xy)/vec2(${so},${ys});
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
float vegSmall=smoothstep(3.6,5.2,length(vec2(length(dFdx(vA.xy)),length(dFdy(vA.xy))))*${Et.toFixed(1)}); // atlas texels a pixel, x1.4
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
float vegTexels=length(vec2(length(dFdx(vA.xy)),length(dFdy(vA.xy))))*${Et.toFixed(1)};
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
vec3 nonPerturbedNormal=normal;`,"#include <normal_fragment_maps>":"","#include <envmap_fragment>":""})},r.customProgramCacheKey=()=>`vegetation-impostor-10-${s}-${a}`,r.defines={...r.defines},Zl(r,"leaf")}function gu({atlas:e,uniforms:t}){const o=new Ps({side:Ce}),a=e.forms.length;return o.name="vegetation-impostor-shadow",o.onBeforeCompile=r=>{Object.assign(r.uniforms,t,{uAtlas:{value:e.albedo},uAtlasBare:{value:e.bare},uForm:{value:e.forms}}),r.vertexShader=co(r.vertexShader,{"#include <common>":`#include <common>
${Vr}
attribute float iForm;
uniform vec3 uSun;
uniform vec4 uForm[${a}];
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying float vLeafOn;
${ar}`,"#include <begin_vertex>":`
vLeafOn=vegSeason(iTint.w).x;
vec4 vegForm=uForm[int(iForm+.5)];
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
vec3 vegTo=uSun;
${du}`}),r.fragmentShader=co(r.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasBare;
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying float vLeafOn;
${hu}`,"#include <map_fragment>":`
float vegAz=floor(vFrames.x+vFrames.y+.5);
vec3 vegP=vegCell(vegAz,vFrames.z),vegQ=vegCell(vegAz,vFrames.z+1.);
float vegCast=mix(texture(uAtlas,vegP).a,texture(uAtlas,vegQ).a,vFrames.w);
// A bare tree throws the thin shadow of its wood.
if (vLeafOn<.999) vegCast=mix(mix(texture(uAtlasBare,vegP).r,texture(uAtlasBare,vegQ).r,vFrames.w),vegCast,vLeafOn);
if (vegCast<.4) discard;`})},o.customProgramCacheKey=()=>`vegetation-impostor-shadow-2-${a}`,o}const Os={maple:{far:[1,1.435,1.386,1.681],impostor:[1.207,1.362,1.32,1.486],grow:.403},oak:{far:[1,1.033,.984,1.008],impostor:[1.184,1.028,.984,.912],grow:.536},elm:{far:[1,1.179,1.134,1.251],impostor:[.973,1.091,1.06,1.099],grow:.513},linden:{far:[1,.902,.893,.887],impostor:[1.31,.897,.88,.826],grow:.477},birch:{far:[1,1.255,1.22,1.357],impostor:[1.238,1.158,1.12,1.134],grow:.451},cottonwood:{far:[1,.907,.919,.899],impostor:[1.096,.934,.963,.891],grow:.455},ornamental:{far:[1,1.017,.998,1.032],impostor:[1.255,.951,.926,.907],grow:.504},liveoak:{far:[1,1.417,1.385,1.563],impostor:[1.6,1.312,1.293,1.312],grow:.455},eucalyptus:{far:[1,1.036,1.033,1.048],impostor:[1.26,1.016,1.009,.961],grow:.406},mesquite:{far:[1,1.155,1.161,1.248],impostor:[1.387,1.105,1.102,1.128],grow:.375},spruce:{far:[1,1.004,1.009,1.005],impostor:[1.144,.935,.954,.967],grow:.121},pine:{far:[1,1.8,1.8,1.8],impostor:[1.434,1.49,1.516,1.487],grow:.487},fir:{far:[1,1.08,1.094,1.084],impostor:[1.096,1.054,1.068,1.083],grow:0},cypress:{far:[1,1.128,1.16,1.154],impostor:[1.132,.98,1.008,1.014],grow:.177},fanpalm:{far:[1,1.012,1.049,1.026],impostor:[1.042,.922,1.015,.969]},featherpalm:{far:[1,1.067,1.079,1.077],impostor:[1.133,1.149,1.201,1.143]},saguaro:{far:[1,1.026,1.025,1.026],impostor:[1.119,.5,.5,.5]},boxwood:{far:[1,1.239,1.243,1.253],grow:.16},shrub:{far:[1,1.308,1.301,1.341],grow:.318},juniper:{far:[1,1.537,1.541,1.557],grow:.16},hedge:{far:[1,1.218,1.205,1.211],grow:.244},bunchgrass:{far:[1,1.203,1.185,1.175],grow:.089},flowers:{far:[1,1.189,1.175,1.246],grow:.257},fern:{far:[1,1.142,1.14,1.105],grow:.23},sapling:{far:[1,1.173,1.206,1.202],grow:.397},agave:{far:[1,1.337,1.343,1.317],grow:.159},creosote:{far:[1,1.183,1.215,1.235],grow:.352},barrel:{far:[1.187,.979,.976,.971]},rock:{far:[1.123,.81,.811,.765]},yucca:{far:[1,1.539,1.743,1.711],grow:.366},mulch:{far:[1.047,1.053,1.036,1.013]}},hn=(e,t)=>Os[e]?.[t]?.[0]??1,z0=e=>Os[e]?.grow??(/fanpalm|featherpalm|saguaro/.test(e)?0:/spruce|fir|cypress/.test(e)?.25:.42),vu=e=>Os[e]?.impostor?.[0]??1,Is=(e,t)=>Os[e]?.[t]?.slice(1)??[1,1,1],un=[.94,.7,.46,.82],dl=(e,t)=>2+Math.max(0,e.p[1]-e.size*.6*t);function mu(e){const{H:t,R:o,base:a,profile:r,clumps:s,clumpSize:n=.3,flat:i=.8,seed:l,trunkRadius:c,lean:f=.02,fork:d=.62,tier:h=0}=e,u=nt(l),p=t*a,g=t-p,m=[0,p+g*.46,0],v=[];for(let S=0;S<s;S++){let I=null,k=-1;for(let P=0;P<14;P++){let T=u();h&&(T=Rr((Math.floor(T*h)+.5+(u()-.5)*.3)/h,0,1)),S<un.length&&(T=un[S]);const O=o*r(T),A=u()*Math.PI*2,E=Math.max(0,S%6===0?.3:.62+.38*u()**.6)*(S<un.length?.12:1)*O,z=1+.13*Math.sin(A*3+l)+.09*Math.sin(A*5+T*7+l*1.7),F=o*n*(.78+.44*u())*(.72+.28*Math.min(1,O/o*1.15)),L=Math.max(0,Math.min(E*z,O*z-F*.62)),W=[Math.cos(A)*L,p+F*.5+T*(g-F*1.15),Math.sin(A)*L];let H=1/0;for(const G of v)H=Math.min(H,Math.hypot(G.p[0]-W[0],(G.p[1]-W[1])*1.15,G.p[2]-W[2])/(G.size+F));v.length||(H=1),H>k&&(k=H,I={p:W,size:F,t:T})}v.push(I)}for(const S of v){let I=null,k=1/0;for(const P of v)if(P!==S){const T=Tt(Ro(P.p,S.p))-(P.size+S.size)*.72;T<k&&(k=T,I=P)}k>0&&(S.p=Er(S.p,I.p,k/Tt(Ro(I.p,S.p))))}const x=t*(a+(1-a)*d),b=[],w=u()*6.28;for(let S=0;S<=6;S++){const I=S/6;b.push([Math.sin(w+I*2.4)*f*t*I,x*I,Math.cos(w+I*2.1)*f*t*I])}const M=b.map((S,I)=>({p:S,parent:I?I-1:-1,trunk:!0,load:0})).filter((S,I)=>I>=0),D=[];for(const S of v.slice().sort((I,k)=>Tt(Ro(I.p,m))-Tt(Ro(k.p,m)))){let I=-1,k=1/0;M.forEach((L,W)=>{if(L.p[1]<p*.62||L.tip)return;const H=Ro(S.p,L.p),G=Tt(H),te=H[1]/(G||1),ce=Math.max(0,.18-te),$e=G*(1+ce*2.2)+(L.trunk?0:.12*o)+(L.depth??0)*.35;$e<k&&(k=$e,I=W)});const P=M[I],T=Ro(S.p,P.p),O=P.parent>=0?re(Ro(P.p,M[P.parent].p)):[0,1,0],A=ke(ke(P.p,O,Tt(T)*.14),re([T[0],Math.max(T[1],0)+Tt(T)*.12,T[2]]),Tt(T)*.36),E=a1(P.p,A,S.p,5).map((L,W)=>W===0||W===5?L:ke(L,zo(u,Tt(T)*.025)));let z=I;const F=[I];for(let L=1;L<E.length;L++)M.push({p:E[L],parent:z,depth:(P.depth??0)+1,load:0,tip:L===5}),z=M.length-1,F.push(z);D.push({ids:F,clump:S})}const C=Math.max(.012,o*.0045);M.forEach(S=>{S.area=S.tip?C**2.3*6:C**2.3});for(let S=M.length-1;S>0;S--)M[M[S].parent].area+=M[S].area;const y=c/M[1].area**(1/2.3);return M.forEach(S=>{S.r=Math.max(C,S.area**(1/2.3)*(S.trunk?y:Math.min(1,y*1.05)))}),{spec:e,clumps:v,nodes:M,trunk:b,limbs:D,centre:m,crownBottom:p,crownHeight:g,crownShade:S=>{const I=[S[0]/o,(S[1]-m[1])/(g*.54),S[2]/o];return{out:re([S[0]/o,(S[1]-m[1])/(g*.5)*.8+.12,S[2]/o]),depth:Tt(I)}},flat:i,top:x}}function xu(e,t,{self:o=.5}={}){const{flat:a,crownShade:r}=e;return s=>{const n=Ro(s,t.p);n[1]/=a;const i=Tt(n)/t.size,{out:l,depth:c}=r(s),f=re(ke([l[0]*(1-o),l[1]*(1-o)+.06,l[2]*(1-o)],re(n),o*Math.min(1,i*1.2))),d=rt(.15,1,c),h=.62+.38*rt(.2,1.05,i),u=.84+.16*rt(-.8,.35,n[1]/t.size);return{normal:f,ao:(.34+.66*d)*h*u}}}function bu(e,t,{trunkSides:o,limbSides:a,steps:r,minRadius:s=0,flare:n=1.55}){const{spec:i,nodes:l,trunk:c,limbs:f,crownShade:d}=t,h=Ue[i.bark],u=i.barkTile??1.1,p=i.H,g=y=>.5+.5*rt(.1,1,d(y).depth),m=l[1].r,v=l[0].p,x=y=>[v[0],y,v[2]],b=[],w=[],M=[[-.4,n*1.25],[0,n],[m*.55,n*.8],[m*1.6,1.12],[m*3.4,1.02]];for(const[y,B]of M)b.push(x(y)),w.push(m*B);const D=c.map((y,B)=>B).slice(1);for(const y of D)l[y].p[1]>b.at(-1)[1]+.05&&(b.push(l[y].p),w.push(l[y].r));const C=M.length-1;e.at=0,e.tube(b,w,o,h,{tile:u,flex:y=>y*y*.12,ao:y=>y<.05?.55:y<.2?.78:.98,lobes:y=>y<C?[5,.13*(1-y/C),i.seed]:null}),i.roots!==0&&hl(e,m*n,h,u,nt(i.seed+7));for(const{ids:y,clump:B}of f){if(l[y[2]].r<s)continue;const S=y.filter((P,T)=>T===0||T===y.length-1||T%Math.max(1,Math.round((y.length-1)/r))===0),I=S.map(P=>l[P].p),k=S.map((P,T)=>T===0?Math.min(l[P].r,l[y[1]].r*1.15):l[P].r);e.at=_n(l[y[2]].r),e.tube(I,k,a,h,{tile:u,hold:dl(B,t.flat),flex:P=>.1+.28*P*Math.min(1,I[0][1]/p+.4),ao:P=>g(Er(I[0],I.at(-1),P))})}}function hl(e,t,o,a,r,s=5){for(let n=0;n<s;n++){const i=(n+.25+.5*r())/s*Math.PI*2,l=t*(1.1+1.1*r()),c=i+(r()-.5)*.5,f=t*(.17+.07*r()),d=t*.9+l,h=c*.5+i*.5,u=(p,g,m)=>[Math.cos(p)*g,m,Math.sin(p)*g];e.at=_n(f*.5),e.tube([u(i,t*.42,t*.55),u(i,t*.9,f*.35),u(h,t*.9+l*.45,-f*.25),u(c,d,-f*1.1)],[f*1.7,f*1.15,f*.8,f*.45],5,o,{tile:a,ao:p=>.5+.14*p,lobes:p=>[2,.32,i]})}}function wu(e){const{spec:t,clumps:o,nodes:a,limbs:r,flat:s}=e,n=new fo,i=nt(t.seed+1),l=Ue[t.twig],c=Ue[t.clump];bu(n,e,{trunkSides:11,limbSides:4,steps:5});const f=o.reduce((d,h)=>d+h.size**2,0);for(const{ids:d,clump:h}of r){const u=dl(h,s),p=xu(e,h),g=Math.max(8,Math.round(t.leaves*h.size**2/f)),m=a[d.at(-1)],v=t.sideTwigs??3;n.at=_n(m.r*.5);for(let w=0;w<v;w++){const M=re(ke(re(zo(i,1)),[0,.25,0])),D=Er(a[d.at(-2)].p,m.p,i()),C=[h.p[0]+M[0]*h.size*.75,h.p[1]+M[1]*h.size*.75*s,h.p[2]+M[2]*h.size*.75];n.tube(a1(D,ke(Er(D,C,.5),[0,h.size*.08,0]),C,2),[m.r*.8,m.r*.55,m.r*.3],3,Ue[t.bark],{tile:1,hold:u,flex:y=>.35+.2*y,ao:()=>.62})}const x=Math.ceil(g/t.massEvery),b=i();for(let w=0;w<g;w++){const M=1-2*(w+.5)/g,D=w*2.39996+h.t*9,C=Math.sqrt(1-M*M),y=re(ke([Math.cos(D)*C,M,Math.sin(D)*C],zo(i,.35))),B=t.twigSize*(.8+.4*i()),S=h.size*(.42+.42*i()),I=w%t.massEvery===0,k=Math.floor(w/t.massEvery);n.at=I?da(k,b)*x/g:x/g+da(w-k-1,b)*(g-x)/g;const P=[h.p[0]+y[0]*S,h.p[1]+y[1]*S*s,h.p[2]+y[2]*S],{out:T}=e.crownShade(P),O=re(ke(ke(y,T,.45),[0,t.droop??-.05,0],1)),A=re(ke([0,1,0],zo(i,.75)));let E=Br(O,A);E=Tt(E)<.2?uc(O,i()*6.28):re(E),n.card(ke(P,O,-B*.35),O,E,B,B*(t.twigWide??.95),I?c:l,p,{flex:.45+.35*i(),bend:t.bend??.08,segments:w%3===0?2:1,hold:u,pivot:.8})}}return n.arrays()}function yu(e){const{H:t,R:o,base:a,whorls:r,perWhorl:s,seed:n,taper:i=1,slope:l=-.25,tipLift:c=.35}=e,f=nt(n),d=[];for(let u=0;u<r;u++){const p=(u+.35*f())/r,g=t*(a+(1-a)*p**.94)*.985,m=o*((1-p)**i*(.82+.18*rt(0,.16,p))*.98+.07),v=Math.max(3,Math.round(s*(.6+.4*(1-p)))),x=u*2.39996+f()*.6;for(let b=0;b<v;b++){const w=x+b/v*Math.PI*2+(f()-.5)*.5,M=m*(.82+.3*f()),D=l+.75*p*p+(f()-.5)*.14;d.push({y:g+(f()-.5)*t*(1-a)/r*1.5,a:w,l:M,dip:D,t:p,lift:c})}}return{spec:e,boughs:d,shade:u=>{const p=Rr((u[1]/t-a)/(1-a),0,1),g=Math.max(.05*o,o*(1-p)**i),m=Math.hypot(u[0],u[2])/g;return{normal:re([u[0]/(g+.2),.42+.25*p,u[2]/(g+.2)]),ao:(.3+.7*rt(.1,1,m))*(.88+.12*p)}}}}function Au(e,{spec:t},o,a){const{H:r,trunkRadius:s}=t,n=[],i=[];e.at=0;for(const[c,f]of[[-.4,1.75],[0,1.45],[s*1.1,1.16],[s*3,1.02]])n.push([0,c,0]),i.push(s*f);const l=n.length-1;for(let c=1;c<=a;c++){const f=c/a;r*.97*f>n.at(-1)[1]+.05&&(n.push([0,r*.97*f,0]),i.push(Math.max(.012,s*(1-f)**.85)))}e.tube(n,i,10,Ue[t.bark],{tile:t.barkTile??1.1,ao:c=>c<.06?.6:c<t.base+.1?.85:.6,flex:c=>c*c*.12,lobes:c=>c<l?[5,.16*(1-c/l),t.seed]:null}),t.base>.1&&hl(e,s*1.45,Ue[t.bark],t.barkTile??1.1,nt(t.seed+7),4),e.at=0}function ss(e,t,o,{layer:a,width:r,segments:s,roll:n=0,reach:i=1,start:l=.04,flex:c=.5,hang:f=0}){const{shade:d}=t,h=re([Math.cos(o.a),o.dip,Math.sin(o.a)]),u=re([-Math.sin(o.a),0,Math.cos(o.a)]),p=re(Br(u,h)),g=re(ke([u[0]*Math.cos(n),u[1]*Math.cos(n),u[2]*Math.cos(n)],p,Math.sin(n))),m=[Math.cos(o.a)*o.l*l,o.y-f*o.l,Math.sin(o.a)*o.l*l],v=m[1]+Math.min(0,h[1])*o.l*i-Math.abs(Math.sin(n))*r*.5;e.card(m,h,g,o.l*i,r,a,d,{segments:s,bend:-o.lift*.5+.12,flex:c,anchor:0,strip:!0,widen:!0,hold:2+Math.max(0,v)})}function Mu(e){const{spec:t,boughs:o}=e,a=new fo,r=nt(t.seed+1),s=Ue[t.twig];return Au(a,e,7,8),o.forEach((n,i)=>{const l=n.l*t.boughWide,c=da(i,.37);if(a.at=c*.5,ss(a,e,n,{layer:s,width:l,segments:3,roll:.5,flex:.35}),ss(a,e,n,{layer:s,width:l,segments:3,roll:-.5,flex:.35}),a.at=.5+c*.25,n.l>t.R*.2&&ss(a,e,{...n,a:n.a+.22*(r()-.5),l:n.l*.8},{layer:s,width:l*.72,segments:2,roll:1.35,hang:.06,flex:.4}),a.at=.75+c*.25,n.l>t.R*.42)for(const f of[-1,1])ss(a,e,{...n,a:n.a+f*.3,l:n.l*.72,dip:n.dip-.12},{layer:s,width:l*.62,segments:2,roll:f*.25,start:.12,flex:.4})}),a.at=0,Su(a,e,s,4),a.arrays()}function Su(e,{spec:t,shade:o},a,r){for(let s=0;s<r;s++){const n=s/r*Math.PI;e.card([0,t.H*.88,0],[0,1,0],[Math.cos(n),0,Math.sin(n)],t.H*.125,t.R*.3,a,o,{flex:.3})}}function Du(e,t,o,a){const{H:r,R:s,seed:n}=e,i=new fo,l=nt(n),c=Ue[a],f=h=>s*Math.sin(Math.PI*Rr(.14+.82*h**.85,0,1))**.62,d=h=>{const u=Rr(h[1]/r,0,1),p=Math.hypot(h[0],h[2])/(f(u)+.05);return{normal:re([h[0]/s,.3,h[2]/s]),ao:(.4+.6*rt(.35,1.05,p))*(.82+.18*u)}};i.at=0,i.tube([[0,-.25,0],[0,r*.3,0],[0,r*.8,0]],[.11*s,.08*s,.02*s],6,Ue[e.bark],{tile:.8,ao:()=>.6});for(let h=0;h<t;h++){i.at=da(h,.21);const u=(h+.5)/t,p=h*2.39996,g=r*(.03+.82*u),m=f(u)*(.5+.22*l()),v=[Math.cos(p),0,Math.sin(p)],x=re(ke([v[0]*.3,1,v[2]*.3],zo(l,.14))),b=re(ke([-v[2],0,v[0]],zo(l,.5))),w=r*o*(.8+.4*l())*(1-.35*u);i.card([v[0]*m,g-w*.3,v[2]*m],x,b,w,s*(1.1+.3*l())*(1-.2*u)*Math.min(1.5,o/.19),c,d,{flex:.25,segments:2,bend:-.1,strip:!0,widen:!0})}return i.arrays()}function ul(e,t,o,a){const{H:r,trunk:s,seed:n,crownY:i}=t,l=nt(n+5),c=.018*r,f=l()*6.28,d=[],h=[];for(let u=0;u<=a;u++){const p=u/a,g=p*p;d.push([Math.cos(f)*c*g,p?i*p:-.3,Math.sin(f)*c*g]),h.push(s*(p<.08?1.4:1-.22*p)*(p>.93?1.2:1))}return e.tube(d,h,o,Ue.barkPalm,{tile:1.2,flex:u=>u*u*.2,ao:u=>u>.9?.6:1}),d.at(-1)}function Cu(e,t){const{R:o,fronds:a,seed:r}=e,s=new fo,n=nt(r),i=ul(s,e,[4,6,9][t],[3,5,10][t]),l=[Math.round(a*.62),a,a][t],c=[2,4,7][t],f=[1.35,1,1][t]*(e.fill[t]??1);for(let d=0;d<l;d++){const h=(d+.5)/l,u=d*2.39996,p=1.3-1.75*h,g=o*(1.2-.1*h)*(.92+.16*n()),m=[Math.cos(u),0,Math.sin(u)],v=[-m[2],0,m[0]],x=[],b=ke(i,m,.03+.05*h);for(let D=0;D<=c;D++){const C=D/c,y=p-1.55*C*C*(.6+.4*h),B=g*C*Math.max(.25,Math.cos(y*.55)),S=g*(Math.sin(p)*C-(.38+.42*h)*C*C);x.push([i[0]+m[0]*B,i[1]+S,i[2]+m[2]*B])}const w=g*.135*f,M=D=>({normal:re([(D[0]-i[0])/o,.75,(D[2]-i[2])/o]),ao:(.5+.5*rt(.05,.5,Math.hypot(D[0]-i[0],D[2]-i[2])/o))*(1-.16*h)});for(const D of[-1,1]){const C=x.map((y,B)=>{const S=B/c,I=ke(ke(y,v,D*w),[0,-w*(.25+.3*h),0]),k=M(y),P=M(I);return[s.vertex(y,k.normal,.5,1-S*.97,Ue.frond,k.ao,.3+.6*S,1,b,1),s.vertex(I,re(ke(P.normal,v,D*.3)),D<0?.02:.98,1-S*.97,Ue.frond,P.ao,.35+.6*S,1,b,1)]});for(let y=0;y<c;y++)s.quadIndex(C[y][0],C[y][1],C[y+1][1],C[y+1][0])}}return s.arrays()}function Tu(e,t){const{R:o,fronds:a,seed:r}=e,s=new fo,n=nt(r),i=ul(s,e,[4,6,9][t],[3,5,10][t]),l=[Math.round(a*.6),a,a][t],c=[1.22,1.05,1][t]*(e.fill[t]??1);for(let f=0;f<l;f++){const d=(f+.5)/l,h=f*2.39996,u=1.35-2.55*d**.85,p=o*(1+.22*n())*(1-.1*d),g=re([Math.cos(h)*Math.cos(u),Math.sin(u),Math.sin(h)*Math.cos(u)]),m=re(ke(re(Br(g,[0,1,.01])),[0,(n()-.5)*.9,0])),v=d>.84,x=b=>({normal:re([(b[0]-i[0])/o,(b[1]-i[1])/o*.6+.5,(b[2]-i[2])/o]),ao:v?.46:(.42+.58*rt(.2,.85,Math.hypot(b[0]-i[0],b[1]-i[1],b[2]-i[2])/o))*(1-.2*d)});s.card(ke(i,[0,o*.25*(1-d),0]),g,m,p,p*.8*c,Ue.fan,x,{segments:3,bend:.2+.3*d,flex:.3+.3*n(),strip:!0})}return s.arrays()}function Eu(e,t){const{H:o,seed:a}=e,r=new fo,s=nt(a),n=[6,10,16][t],i=[3,5,8][t],l=e.fill[t]??1,c=(f,d)=>r.tube(f,f.map((h,u)=>d*l*(u===0?.8:u===f.length-1?.5:1)),n,Ue.solid,{tile:1.4,flute:.07,cap:!0,leaf:1,ao:h=>.75+.25*h});c(Array.from({length:i+1},(f,d)=>[0,d?o*d/i:-.2,0]),.26);for(let f=0;f<3;f++){const d=f*2.2+s(),h=o*(.3+.13*f),u=.62+.1*s(),p=[Math.cos(d),0,Math.sin(d)],g=o*(.22+.14*s()),m=[[p[0]*.1,h,p[2]*.1],[p[0]*u*.8,h+.12,p[2]*u*.8],[p[0]*u,h+.55,p[2]*u],[p[0]*u,h+.55+g*.6,p[2]*u],[p[0]*u,h+.55+g,p[2]*u]];c(m,.18)}return r.arrays()}function Sa({rx:e,ry:t,rz:o,y:a,seed:r,layer:s,size:n,box:i=0,stems:l=0,lumpy:c=0},f){const d=new fo,h=nt(r),u=Ue[s],p=g=>{const m=[g[0]/e,(g[1]-a)/t,g[2]/o],v=Math.hypot(...m);return{normal:re(ke(re([m[0]/e,m[1]/t+.22,m[2]/o]),[0,.1,0])),ao:(.36+.64*rt(.3,1,v))*(.74+.26*rt(-.9,.4,m[1]))}};for(let g=0;g<l;g++){const m=g*2.4,v=[Math.cos(m)*e*.5,a,Math.sin(m)*o*.5];d.at=.5,d.tube([[Math.cos(m)*.05,-.1,Math.sin(m)*.05],Er([0,0,0],v,.6),v],[.028,.02,.01],3,Ue.barkRough,{tile:.6,ao:()=>.5,flex:x=>.2*x})}for(let g=0;g<f;g++){d.at=da(g,.13);const m=1-2*(g+.5)/f,v=g*2.39996,x=Math.sqrt(1-m*m);let b=[Math.cos(v)*x,m,Math.sin(v)*x];i&&(b=b.map(I=>Math.sign(I)*Math.abs(I)**(1-i*.62))),b[1]<-.6&&(b[1]=-.6);const w=1+c*(.6*Math.sin(v*2.2+r)*Math.cos(m*3+r)+.4*Math.sin(v*3.7-m*4)),M=(.66+.2*h())*w,D=[b[0]*e*M,a+b[1]*t*M,b[2]*o*M],C=re(ke(ke(re([b[0]/e,b[1]/t+.15,b[2]/o]),zo(h,.55)),[0,.05,0])),y=re(Br(C,re(zo(h,1)))),B=re(Br(C,y)),S=n*(.8+.4*h());d.card(D,B,y,S,S,u,p,{anchor:.5,flex:.25+.2*h()})}return d.arrays()}function pn({r:e,h:t,seed:o,layer:a,cards:r,lean:s=.35,wide:n=1,segments:i=2}){const l=new fo,c=nt(o),f=d=>({normal:re([d[0]/e*.5,.9,d[2]/e*.5]),ao:.42+.58*rt(0,.6,d[1]/t)});for(let d=0;d<r;d++){l.at=da(d,.29);const h=d*2.39996,u=e*.35*Math.sqrt(d/r),p=re([Math.cos(h)*s,1,Math.sin(h)*s]);l.card([Math.cos(h)*u,-.04,Math.sin(h)*u],p,re([-Math.sin(h),(c()-.5)*.3,Math.cos(h)]),t*(.85+.3*c()),e*1.5*n,Ue[a],f,{segments:i,bend:.14,flex:.55})}return l.arrays()}function N0({r:e,h:t,seed:o,blades:a,width:r,up:s=.2,stem:n=0}){const i=new fo,l=nt(o);n&&i.tube([[0,-.1,0],[0,n,0]],[.12,.1],6,Ue.barkPalm,{tile:.5});for(let c=0;c<a;c++){i.at=da(c,.41)*.8;const f=(c+.5)/a,d=c*2.39996,h=s+1.2*(1-f),u=re([Math.cos(d)*Math.cos(h),Math.sin(h),Math.sin(d)*Math.cos(h)]),p=g=>({normal:re([g[0]/e*.7,.8,g[2]/e*.7]),ao:.5+.5*rt(.05,.7,Math.hypot(g[0],g[1]-n,g[2])/e)});i.card([0,n+.02,0],u,[-Math.sin(d),0,Math.cos(d)],Math.max(e,t)*(.85+.25*l()),r,Ue.blade,p,{segments:2,bend:-.1+.22*f,flex:.1,leaf:.4})}return i.arrays()}function Da({r:e,h:t,seed:o,rough:a=.2,ribs:r=0,leaf:s=0},n,i){const l=new fo,c=nt(o),f=Array.from({length:5},()=>c()*6.28),d=[];for(let h=0;h<=n;h++){const u=[],p=h/n*Math.PI*.62;for(let g=0;g<=i;g++){const m=g/i*Math.PI*2,v=1+a*(.5*Math.sin(m*2+f[0]+p*2)+.3*Math.sin(m*3+f[1]-p*3)+.2*Math.sin(m*5+f[2]+p*5))+(r?.09*Math.cos(m*r):0),x=[Math.cos(m)*Math.sin(p),Math.cos(p),Math.sin(m)*Math.sin(p)];u.push(l.vertex([x[0]*e*v,x[1]*t*v,x[2]*e*v],re([x[0]/e,x[1]/t,x[2]/e]),g/i*2,h/n,s?Ue.solid:Ue.barkSmooth,.6+.4*Rr(x[1]+.4,0,1),0,s,[0,t*.2,0],.75))}d.push(u)}for(let h=0;h<n;h++)for(let u=0;u<i;u++)l.quadIndex(d[h][u],d[h][u+1],d[h+1][u+1],d[h+1][u]);return l.arrays()}const O0=e=>Math.sin(Math.PI*(.08+.84*e**.9))**.55,Bu=e=>Math.sin(Math.PI*(.12+.82*e**.72))**.6,Ru=e=>(.34+.66*rt(0,.62,e))*(1-.42*rt(.78,1,e)),gn=e=>Math.sin(Math.PI*(.12+.72*e**.8))**.42,H0=e=>Math.sin(Math.PI*(.1+.82*e))**.5*(.82+.18*rt(0,.4,e)),Iu=e=>Math.sin(Math.PI*(.1+.86*e**.8))**.65,Pu=e=>(1-.72*e)*(.62+.38*rt(0,.22,e)),pl={maple:{base:.2,profile:O0,clumps:34,clumpSize:.32,trunkRadius:.23,bark:"barkRough",twig:"twigMaple",clump:"clumpMaple",leaves:1180,twigSize:1.15,massEvery:4,seed:11},oak:{base:.2,profile:gn,clumps:36,clumpSize:.3,trunkRadius:.3,bark:"barkRough",twig:"twigOak",clump:"clumpOak",leaves:1140,twigSize:1.25,massEvery:4,seed:23,fork:.5,lean:.03},elm:{base:.24,profile:Ru,clumps:34,clumpSize:.28,trunkRadius:.25,bark:"barkRough",twig:"twigFine",clump:"clumpFine",leaves:1150,twigSize:1.25,massEvery:3,droop:-.3,seed:31,fork:.38,flat:.72},linden:{base:.16,profile:Bu,clumps:32,clumpSize:.36,trunkRadius:.19,bark:"barkSmooth",twig:"twigOval",clump:"clumpOval",leaves:1150,twigSize:1.02,massEvery:3,seed:43,fork:.78},birch:{base:.24,profile:Iu,clumps:28,clumpSize:.36,trunkRadius:.12,bark:"barkBirch",twig:"twigBirch",clump:"clumpBirch",leaves:1050,twigSize:.88,massEvery:4,droop:-.35,seed:53,fork:.86,barkTile:.7},cottonwood:{base:.24,profile:H0,clumps:38,clumpSize:.3,trunkRadius:.38,bark:"barkRough",twig:"twigBirch",clump:"clumpBirch",leaves:1120,twigSize:1.35,massEvery:3,seed:61,fork:.6,barkTile:1.5},ornamental:{base:.18,profile:O0,clumps:24,clumpSize:.36,trunkRadius:.1,bark:"barkSmooth",twig:"twigOval",clump:"clumpOval",leaves:950,twigSize:.72,massEvery:3,seed:71,fork:.45,barkTile:.6},liveoak:{base:.2,profile:gn,clumps:42,clumpSize:.25,trunkRadius:.38,bark:"barkRough",twig:"twigOval",clump:"clumpOval",leaves:1140,twigSize:1.42,massEvery:3,seed:83,fork:.3,flat:.7,lean:.04},eucalyptus:{base:.3,profile:H0,clumps:30,clumpSize:.27,trunkRadius:.27,bark:"barkSmooth",twig:"twigNarrow",clump:"clumpNarrow",leaves:1250,twigSize:1.35,massEvery:3,droop:-.5,seed:97,fork:.6,flat:.85,lean:.035},mesquite:{base:.2,profile:gn,clumps:28,clumpSize:.3,trunkRadius:.13,bark:"barkRough",twig:"twigPinnate",clump:"clumpPinnate",leaves:1e3,twigSize:.95,massEvery:2,droop:-.15,seed:101,fork:.22,flat:.62,lean:.08,barkTile:.7},pine:{base:.3,profile:Pu,clumps:36,clumpSize:.31,trunkRadius:.23,bark:"barkPine",twig:"twigPine",clump:"clumpPine",leaves:1150,twigSize:1.08,massEvery:3,droop:.12,seed:113,fork:.96,flat:.56,lean:.012,tier:9}},gl={spruce:{base:.04,whorls:27,perWhorl:8,taper:.86,slope:-.36,tipLift:.36,boughWide:.78,trunkRadius:.17,bark:"barkRough",twig:"twigSpruce",clump:"clumpSpruce",seed:131,midStep:1},fir:{base:.14,whorls:36,perWhorl:8,taper:.74,slope:-.5,tipLift:.24,boughWide:1,trunkRadius:.42,bark:"barkPine",twig:"twigCedar",clump:"clumpCedar",seed:149,midSkirt:4,barkTile:1.6}};function ku(e){const[t,o]=io[e];return{near:wu(mu({...pl[e],H:t,R:o}))}}function Fu(e){const[t,o]=io[e];return{near:Mu(yu({...gl[e],H:t,R:o}))}}const Gt=e=>({near:e}),vn=(e,t)=>({near:e,far:t}),Lu={...Object.fromEntries(Object.entries(pc()).map(([e,t])=>[e,t.build])),cypress(e,t){return{near:Du({H:e,R:t,seed:163,bark:"barkRough"},150,.19,"twigCedar")}},featherpalm(e,t){return{near:Cu({H:e,R:t,crownY:e*.8,trunk:.2,fronds:30,seed:173,fill:[]},2)}},fanpalm(e,t){return{near:Tu({H:e,R:t,crownY:e*.88,trunk:.19,fronds:54,seed:181,fill:[]},2)}},saguaro(e,t){return{near:Eu({H:e,seed:191,fill:[]},2)}},boxwood:(e,t)=>Gt(Sa({rx:t,ry:e*.5,rz:t,y:e*.5,seed:3,layer:"shrub",size:.62},90)),shrub:(e,t)=>Gt(Sa({rx:t,ry:e*.5,rz:t,y:e*.54,seed:5,layer:"shrub",size:.8,stems:5,lumpy:.34},110)),juniper:(e,t)=>Gt(Sa({rx:t,ry:e*.5,rz:t,y:e*.42,seed:7,layer:"twigCedar",size:.8},80)),hedge:(e,t)=>Gt(Sa({rx:t,ry:e*.5,rz:.42,y:e*.5,seed:9,layer:"shrub",size:.6,box:1},96)),sapling:(e,t)=>Gt(Sa({rx:t,ry:e*.44,rz:t,y:e*.55,seed:13,layer:"twigFine",size:1.1,stems:4,lumpy:.5},88)),creosote:(e,t)=>Gt(Sa({rx:t,ry:e*.5,rz:t,y:e*.52,seed:15,layer:"clumpPinnate",size:.95,stems:6},58)),bunchgrass:(e,t)=>Gt(pn({r:t,h:e,seed:17,layer:"grass",cards:16})),flowers:(e,t)=>Gt(pn({r:t,h:e,seed:19,layer:"flower",cards:9,lean:.5,wide:.75})),fern:(e,t)=>Gt(pn({r:t,h:e,seed:21,layer:"twigPinnate",cards:13,lean:.8,wide:.85})),agave:(e,t)=>Gt(N0({r:t,h:e,seed:23,blades:30,width:.2})),yucca:(e,t)=>Gt(N0({r:t,h:t,seed:25,blades:44,width:.07,up:-.3,stem:e*.5})),barrel:(e,t)=>vn(Da({r:t,h:e*.9,seed:27,rough:.03,ribs:10,leaf:1},7,30),Da({r:t*hn("barrel","far"),h:e*.9,seed:27,rough:.03,leaf:1},4,9)),mulch:(e,t)=>vn(Da({r:t,h:e,seed:31,rough:.2,leaf:1},4,14),Da({r:t*hn("mulch","far"),h:e,seed:31,rough:.2,leaf:1},3,9)),rock:(e,t)=>vn(Da({r:t,h:e*.8,seed:29,rough:.42},6,12),Da({r:t*hn("rock","far"),h:e*.8,seed:29,rough:.42},3,7))},zu={saguaro:[.3,.42,.2],barrel:[.34,.44,.2],rock:[.7,.66,.62],mulch:[.15,.088,.05],flowers:[.62,.62,.62],bunchgrass:[.72,.74,.66]};function Nu(e){return pl[e]?ku(e):gl[e]?Fu(e):Lu[e](...io[e])}const On={high:{tree:{full:24,cuts:[36,54,78],out:[102,120],impostor:[88,102]},shrub:{full:20,cuts:[34,60],out:[190,260],near:[0,0,24,36],far:[24,36,190,260]}},balanced:{tree:{full:17,cuts:[26,40,56],out:[72,84],impostor:[60,72]},shrub:{full:14,cuts:[24,44],out:[150,210],near:[0,0,16,27],far:[16,27,150,210]}},low:{tree:{full:12,cuts:[18,28,40],out:[52,61],impostor:[43,52]},shrub:{full:10,cuts:[17,32],out:[100,145],near:[0,0,11,19],far:[11,19,100,145]}}},Ou={tree:12,shrub:2},Hu=1.6,Uu={tree:.05,shrub:.16},U0=(e,t,o)=>/^(spruce|fir|cypress)$/.test(e)?{full:o.full*1.15,thin:1,least:.3}:{full:o.full,thin:Hu,least:Uu[t]},G0=(e,{full:t,thin:o,least:a})=>Math.min(1,Math.max(a,(t/Math.max(e,t))**o)),Gu={high:{cuts:[34,50],out:[76,90],impostor:[64,76]},balanced:{cuts:[26,38],out:[54,64],impostor:[45,54]},low:{cuts:[18,28],out:[40,47],impostor:[33,40]}},W0=(e,t)=>/^(spruce|fir|cypress)$/.test(t)?{...e.tree,...Gu[Object.keys(On).find(o=>On[o]===e)??"balanced"]}:e.tree;function Q0(e){const t=new Te,o=e.position.length/3,a=new Int8Array(o*4);for(let r=0;r<o;r++)a.set(e.normal.subarray(r*3,r*3+3),r*4);return t.setAttribute("position",new de(e.position,3)),t.setAttribute("normal",new de(a,4,!0)),t.setAttribute("uv",new de(e.uv,2)),t.setAttribute("vegRoot",new de(e.root,4)),t.setAttribute("vegData",new de(e.data,4,!1)),t.setAttribute("vegRank",new de(e.rank??new Float32Array(o),1)),t.setIndex(new de(e.index,1)),t}function Wu(e,t){const o=new Te;for(const a of Object.keys(e.attributes))o.setAttribute(a,e.getAttribute(a));return o.setIndex(new de(e.index.array.subarray(0,t*3),1)),o}function Qu(e,t){let o=0,a=e.length;for(;o<a;){const r=o+a>>1;e[r]<t?o=r+1:a=r}return o}function Vu(e){let t=0,o=0;for(let a=0;a<e.position.length;a+=3)t=Math.max(t,Math.hypot(e.position[a],e.position[a+2])),o=Math.max(o,e.position[a+1]);return{r:t,h:o}}async function xp({renderer:e,uniforms:t=ou(),base:o="assets/vegetation/",textureSize:a=512,quality:r="balanced",tiers:s=On[r]}={}){const n=performance.now(),i=await tu({size:a,base:o}),l=performance.now(),c={},f=[],d={triangles:{}};for(const g of[...Dn,...gc]){const m=Dn.includes(g)?"tree":"shrub",v=Nu(g),[x]=io[g],b=m==="tree"?W0(s,g):s[m],w=Object.hasOwn(vc,g.replace(/End$/,"")),M=w?x:Ou[m],D=new X(x,M),C=[],y=m==="tree",B=m==="tree"?io[g][1]:0,S=(I,k,P,T,O=new Ie,{wind:A=!0,field:E=!1,fade:z=k}={})=>C.push({name:I,range:k,geometry:P,triangles:T,material:Nn({textures:i,uniforms:t,size:D,range:z,detail:O,wind:A,prepass:y,field:E,gain:Is(g,"far"),spread:B}),prepass:y?au({textures:i,uniforms:t,size:D,range:z,detail:O,wind:A}):null});if(v.far)for(const I of["near","far"]){const k=new Ie(...b[I]);w&&r==="balanced"&&(I==="near"?k.set(0,0,8,14):k.set(8,14,103,135)),S(I,k,Q0(v[I]),v[I].triangles,new Ie(0,0,0,I==="far"?1:0),{wind:I==="near",field:w&&I==="far"})}else{const I=Q0(v.near),{ranks:k}=v.near,P=U0(g,m,b),T=new Ie(P.full,P.thin,z0(g),P.least),O=[0,...b.cuts,b.out[1]];for(let A=1;A<O.length;A++){const E=G0(O[A-1],P)*1.28,z=Math.min(k.length,Qu(k,E+1e-4)),F=A===O.length-1,L=new Ie(O[A-1],O[A-1],O[A],O[A]);S(A===1?"near":`d${O[A-1]}`,L,A===1?I:Wu(I,z),z,T,{fade:new Ie(0,0,F?b.out[0]:0,F?b.out[1]:0)})}}if(d.triangles[g]=Object.fromEntries(C.map(I=>[I.name,I.triangles])),c[g]={name:g,group:m,height:x,radius:io[g][1],reference:M,tiers:C,tint:zu[g]??null,shadow:m==="shrub"&&!w?{geometry:C[Math.min(1,C.length-1)].geometry,depth:ru({textures:i,uniforms:t})}:null},m==="tree"){const{r:I,h:k}=Vu(v.near),P=G0((b.impostor[0]+b.out[1])/2,U0(g,m,b));f.push({name:g,height:k,radius:v.far?I:I*1.04+.25,reference:M*k/x,geometry:C[0].geometry,gain:Is(g,"impostor"),keep:v.far?1:P,grow:v.far?0:z0(g)})}}const h=performance.now(),u=fu(e,f,i);u.fades=f.map(g=>new Ie(...W0(s,g.name).impostor,vu(g.name),0));const p={index:u.index,atlas:u,range:new X(...s.tree.impostor),material:L0({atlas:u,uniforms:t,range:new Ie}),farMaterial:L0({atlas:u,uniforms:t,range:new Ie,far:!0}),shadow:gu({atlas:u,uniforms:t})};return d.ms={paint:l-n,geometry:h-l,bake:performance.now()-h},{forms:c,impostor:p,uniforms:t,textures:i,stats:d,renderer:e,dispose(){i.albedo.dispose(),i.surface.dispose(),u.dispose(),p.material.dispose(),p.farMaterial.dispose(),p.shadow.dispose();for(const g of Object.values(c)){g.shadow?.depth.dispose();for(const m of g.tiers)m.geometry.dispose(),m.material.dispose(),m.prepass?.dispose()}}}}const ju=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];function qu(e,t,o){const a=new Le(6,1,{type:Ho,minFilter:Je,magFilter:Je,depthBuffer:!1}),r=new Uo,s=new Xa(0,6,1,0,-1,1),n=new Te,i=[],l=[],c=[];ju.forEach((p,g)=>{i.push(g,0,0,g+1,0,0,g+1,1,0,g,1,0);for(let m=0;m<4;m++)l.push(...p);c.push(g*4,g*4+1,g*4+2,g*4,g*4+2,g*4+3)}),n.setAttribute("position",new pe(i,3)),n.setAttribute("normal",new pe(l,3)),n.setIndex(c);const f=new dt({color:16777215});r.environment=t.environment,r.environmentIntensity=t.environmentIntensity??1,r.environmentRotation.copy(t.environmentRotation);const d=new Ve(n,f);d.frustumCulled=!1,r.add(d);const h=[e.getRenderTarget(),e.toneMapping,e.shadowMap.autoUpdate],u=new Float32Array(24);e.toneMapping=Kn,e.shadowMap.autoUpdate=!1,e.setRenderTarget(a),e.render(r,s),e.readRenderTargetPixels(a,0,0,6,1,u),e.setRenderTarget(h[0]),e.toneMapping=h[1],e.shadowMap.autoUpdate=h[2];for(let p=0;p<6;p++)o.uSky.value[p].set(u[p*4],u[p*4+1],u[p*4+2]).multiplyScalar(Math.PI);return a.dispose(),n.dispose(),f.dispose(),o.uSky.value}const Yu="veg:far",V0=.45,mn=96,j0=["position","normal","uv","vegData","vegRoot","vegRank"],Ku=`
varying vec3 vBurnAt;
uniform vec2 uBurn;
float burnHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float burnNoise(vec3 p) {
  vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  float a=mix(mix(burnHash(i),burnHash(i+vec3(1.,0.,0.)),f.x),mix(burnHash(i+vec3(0.,1.,0.)),burnHash(i+vec3(1.,1.,0.)),f.x),f.y);
  float b=mix(mix(burnHash(i+vec3(0.,0.,1.)),burnHash(i+vec3(1.,0.,1.)),f.x),mix(burnHash(i+vec3(0.,1.,1.)),burnHash(i+1.),f.x),f.y);
  return mix(a,b,f.z);
}
`;function Xu(e,t){const o=e.onBeforeCompile,a=e.customProgramCacheKey;return e.onBeforeCompile=(r,s)=>{o(r,s),r.uniforms.uBurn=t,r.vertexShader=r.vertexShader.replace("attribute vec4 vegData;",`attribute vec4 vegData;
varying vec3 vBurnAt;`).replace("vLeaf=vec4(iTint",`vBurnAt=vec3(position.x*iScale.x,position.y/uSize.x,position.z*iScale.z);
vLeaf=vec4(iTint`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
`+Ku).replace("vegLeaf=vLeaf.a*(1.-vegTwig);",`vegLeaf=vLeaf.a*(1.-vegTwig);
float burnN=burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*1.15)*.6+burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*4.3)*.4;
float burnFront=uBurn.x*1.75-.12-vBurnAt.y*.55;
float burnGap=burnN*.85+.08-burnFront;
if (vegLeaf>.5 && burnGap<0. && burnN<.93) discard;
float burnEdge=vegLeaf*smoothstep(.16,.0,burnGap)*step(.001,uBurn.x);`).replace("vegThrough=diffuseColor.rgb",`diffuseColor.rgb=vegLeaf>.5?mix(mix(diffuseColor.rgb,vec3(.2,.12,.045)*(.7+.6*burnN),smoothstep(1.05,.5,burnGap)*step(.001,uBurn.x)),vec3(.03,.02,.012),smoothstep(.42,.06,burnGap)*step(.001,uBurn.x)):mix(diffuseColor.rgb,vec3(.016,.0145,.0135)*(.6+.9*burnN),.94*smoothstep(0.,.5,uBurn.x*1.5-vBurnAt.y*.3+(burnN-.5)*.35));
vegThrough=diffuseColor.rgb`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(1.2,.26,.03)*(burnEdge*burnEdge*.75+(1.-vegLeaf)*smoothstep(.64,.82,burnN)*smoothstep(.2,.7,uBurn.x)*.16)*uBurn.y;`)},e.customProgramCacheKey=()=>a()+"|burn",e}function Zu(e){const t=/^t:(-?\d+),(-?\d+)$/.exec(e);return t?[t[1]/20,t[2]/20]:null}class Ju{constructor(t){if(this.lod=t,this.gone=[],this.materials=new Map,this.stumps=null,t.prototypes?.forms&&t.group)for(const o of this.warmers())t.group.add(o)}find(t,o,a=V0,r="tree"){let s=null,n=a;for(const i of this.lod.cells)if(!(i.kind.form.group!==r||Math.hypot(i.x-t,i.z-o)>i.r+a))for(let l=0,c=0;l<i.count;l++,c+=ae){if(!i.data[c+5])continue;const f=Math.hypot(i.data[c]-t,i.data[c+2]-o);f<n&&(n=f,s={cell:i,o:c,row:i.data.slice(c,c+ae)})}return s}erase({cell:t,o,row:a}){for(let r=4;r<7;r++)t.data[o+r]=0;for(const r of this.lod.tiles.get(t.tile)?.meshes??[]){const s=r.geometry.getAttribute("iPlace")?.data;if(!s)continue;const n=s.array;for(let i=0;i<n.length;i+=ae)if(Math.abs(n[i]-a[0])<.01&&Math.abs(n[i+2]-a[2])<.01){for(let l=4;l<7;l++)n[i+l]=0;s.addUpdateRange(i,ae),s.needsUpdate=!0}}this.gone.push([a[0],a[2]])}isGone(t,o){return this.gone.some(([a,r])=>Math.abs(a-t)<.05&&Math.abs(r-o)<.05)}takeShrub(t,o,a=V0){const r=this.find(t,o,a,"shrub");if(!r)return null;const[s,n]=io[r.cell.kind.form.name]??[1,.5];return this.erase(r),{name:r.cell.kind.form.name,row:r.row,height:s*r.row[5],radius:n*(r.row[4]+r.row[6])/2}}shrubs(t,o,a){const r=[];for(const s of this.lod.cells){if(s.kind.form.group!=="shrub"||Math.hypot(s.x-t,s.z-o)>s.r+a)continue;const[n,i]=io[s.kind.form.name]??[1,.5];for(let l=0,c=0;l<s.count;l++,c+=ae)s.data[c+5]&&Math.hypot(s.data[c]-t,s.data[c+2]-o)<a&&r.push({name:s.kind.form.name,x:s.data[c],y:s.data[c+1],z:s.data[c+2],height:n*s.data[c+5],radius:i*(s.data[c+4]+s.data[c+6])/2,tint:[s.data[c+8],s.data[c+9],s.data[c+10]]})}return r}object(t,o,{burn:a=null,far:r=!1}={}){const s=r&&t.tiers.find(h=>h.name==="far")||t.tiers[0],n=new fa,i=o.slice();i[0]=i[1]=i[2]=0;for(const h of j0)n.setAttribute(h,s.geometry.getAttribute(h));n.setIndex(s.geometry.index);const l=new Xn(i,ae,1);if(n.setAttribute("iPlace",new Ao(l,4,0)),n.setAttribute("iScale",new Ao(l,4,4)),n.setAttribute("iTint",new Ao(l,4,8)),n.instanceCount=1,!this.materials.has(t.name)){const{textures:h,uniforms:u}=this.lod.prototypes;this.materials.set(t.name,Nn({textures:h,uniforms:u,size:new X(t.height,t.reference),range:new Ie(0,0,0,0),wind:!1,gain:Is(t.name,"near")}))}let c=this.materials.get(t.name);if(a){const{textures:h,uniforms:u}=this.lod.prototypes;c=Xu(Nn({textures:h,uniforms:u,size:new X(t.height,t.reference),range:new Ie(0,0,0,0),wind:!1,gain:Is(t.name,"near")}),a)}const f=new Ve(n,c),d=new Lo;return f.frustumCulled=!1,f.receiveShadow=!0,d.position.set(o[0],o[1],o[2]),d.add(f),d.userData.dispose=()=>{for(const h of j0)n.deleteAttribute(h);n.setIndex(null),n.dispose(),d.removeFromParent(),a&&c.dispose()},d}warmers(){this.stumpMesh();const t=Object.values(this.lod.prototypes.forms).find(r=>r.tiers?.[0]?.geometry&&io[r.name]);if(!t)return[];const o=new Float32Array(ae);o[4]=o[5]=o[6]=1e-4;const a=this.object(t,o,{burn:{value:new X(0,0)}});return a.visible=!1,[a]}stumpMesh(){if(!this.stumps){const t=new Ze(1,1.5,1,11,1,!0).toNonIndexed(),o=new Go(1,11).rotateX(-Math.PI/2).translate(0,.5,0).toNonIndexed(),a=(l,c)=>{const f=new Float32Array(t.getAttribute(l).array.length+o.getAttribute(l).array.length);return f.set(t.getAttribute(l).array),f.set(o.getAttribute(l).array,t.getAttribute(l).array.length),new de(f,c)},r=new Te,s=t.getAttribute("position").count,n=s+o.getAttribute("position").count,i=new Float32Array(n*3);for(let l=0;l<n;l++)i.set(l<s?[.11,.09,.07]:[.46,.34,.2],l*3);r.setAttribute("position",a("position",3)),r.setAttribute("normal",a("normal",3)),r.setAttribute("color",new de(i,3)),t.dispose(),o.dispose(),this.stumps=new qn(r,new dt({vertexColors:!0,side:Ce}),mn),Object.assign(this.stumps,{count:0,frustumCulled:!1,castShadow:!0,receiveShadow:!0,name:"veg:stumps"}),this.lod.group.add(this.stumps),this.next=0}return this.stumps}stump(t,o,a){this.stumpMesh();const r=new he().makeScale(o,a,o);r.setPosition(t[0],t[1]+a*.5-.06,t[2]),this.stumps.setMatrixAt(this.next%mn,r),this.next++,this.stumps.count=Math.min(mn,this.next),this.stumps.instanceMatrix.needsUpdate=!0}fell(t,o,{stump:a=!0,object:r=!0,reach:s=1,burn:n=null,far:i=!1}={}){const l=this.find(t,o,s);if(!l)return null;const{row:c,cell:{kind:{form:f}}}=l,[d,h]=io[f.name],u=d*c[5],p=h*(c[4]+c[6])/2,g=Math.max(.07,Math.min(.75,u*.0155*(.6+.2*(c[4]+c[6])))),m=Math.min(.55,.22+g*.7);this.erase(l),a&&this.stump(c,g*1.05,m);const v=new he().compose(new V(c[0],c[1],c[2]),new Ya().setFromAxisAngle(new V(0,1,0),c[3]),new V(c[4],c[5],c[6]));return{species:f.name,form:f.name,height:u,radius:p,trunk:g,matrix:v,tint:[c[8],c[9],c[10]],object:r?this.object(f,c,{burn:n,far:i}):null,row:c}}dispose(){for(const t of this.materials.values())t.dispose();this.stumps?.geometry.dispose(),this.stumps?.material.dispose()}}const q0=32,Y0=24,xn=70,vl=["position","normal","uv","vegData","vegRoot","vegRank"];function Hn(e){for(const t of vl)e.deleteAttribute(t);e.setIndex(null),e.dispose()}class K0{constructor(t,o,a,{shadow:r=null,prepass:s=null,name:n=""}={}){this.base=o,this.count=0,this.mesh=new Ve(new fa,a),Object.assign(this.mesh,{frustumCulled:!1,matrixAutoUpdate:!1,name:n,castShadow:!!r,receiveShadow:!r,renderOrder:2}),s&&(this.first=new Ve(this.mesh.geometry,s),Object.assign(this.first,{frustumCulled:!1,matrixAutoUpdate:!1,name:n+":depth",renderOrder:1}),t.add(this.first)),this.allocate(128),r&&(this.mesh.customDepthMaterial=r,this.mesh.onBeforeShadow=()=>{this.mesh.geometry.instanceCount=this.count},this.mesh.onBeforeRender=()=>{this.mesh.geometry.instanceCount=0}),t.add(this.mesh)}allocate(t){const o=this.data,a=new fa;this.capacity=t,this.data=new Float32Array(t*ae),o&&this.data.set(o);for(const r of vl)a.setAttribute(r,this.base.getAttribute(r));a.setIndex(this.base.index),this.buffer=new Xn(this.data,ae,1),this.buffer.setUsage(Zn),a.setAttribute("iPlace",new Ao(this.buffer,4,0)),a.setAttribute("iScale",new Ao(this.buffer,4,4)),a.setAttribute("iTint",new Ao(this.buffer,4,8)),a.instanceCount=0,Hn(this.mesh.geometry),this.mesh.geometry=a,this.first&&(this.first.geometry=a)}push(t,o){this.count===this.capacity&&this.allocate(this.capacity*2);const a=this.data,r=this.count++*ae;for(let s=0;s<ae;s++)a[r+s]=t[o+s]}flush(t){const o=this.mesh.geometry;this.mesh.visible=this.count>0,this.first&&(this.first.visible=this.mesh.visible),o.instanceCount=t?this.count:0,this.count&&(this.buffer.clearUpdateRanges(),this.buffer.addUpdateRange(0,this.count*ae),this.buffer.needsUpdate=!0)}}class bp{constructor({scene:t,prototypes:o,shadows:a=!0,early:r=!1,farShadow:s=!0}){this.prototypes=o,this.scene=t,this.shadows=a,this.farShadow=s,this.environment=null,this.group=new Lo,this.group.name="vegetation",this.group.matrixAutoUpdate=!1,t.add(this.group),this.tiles=new Map,this.arriving=new Map,this.cells=[],this.frustum=new jn,this.matrix=new he,this.sphere=new ca,this.buckets=Array.from({length:Y0},()=>[]),this.setImpostorEarly(r),this.kinds={};for(const n of Object.values(o.forms)){const i=n.tiers.at(-1);this.kinds[n.name]={form:n,reach:i.range.w,pools:n.tiers.map(l=>new K0(this.group,l.geometry,l.material,{prepass:l.prepass,name:`veg:${n.name}:${l.name}`})),shadow:a&&n.shadow?new K0(this.group,n.shadow.geometry,i.material,{shadow:n.shadow.depth,name:`veg:${n.name}:shadow`}):null}}this.quad=new Do(1,1),this.stats={cells:0,instances:0,ms:0},this.felling=new Ju(this)}addTile(t,o){this.removeTile(t);const a=new Map,r=[],s=[];for(const{kind:l,count:c,data:f}of o){if(l===Yu){for(let p=0;p<c;p++)s.push([this.prototypes.impostor.index[Dn[f[p*ae+7]]],f.subarray(p*ae,p*ae+ae)]);continue}const d=l.replace(/^veg:/,""),h=this.kinds[d];if(!h)continue;const u=h.form.tint;for(let p=0;p<c;p++){const g=p*ae,m=`${d}:${Math.floor(f[g]/q0)},${Math.floor(f[g+2]/q0)}`;let v=a.get(m);v||a.set(m,v={kind:h,rows:[]});const x=f.slice(g,g+ae);if(!(this.felling.gone.length&&this.felling.isGone(x[0],x[2]))){if(u)for(let b=0;b<3;b++)x[8+b]*=u[b];v.rows.push(x),h.form.group==="tree"&&r.push([this.prototypes.impostor.index[d],x])}}}const n=[];for(const{kind:l,rows:c}of a.values()){const f=new Float32Array(c.length*ae),d=[1/0,1/0,1/0,-1/0,-1/0,-1/0];let h=0;c.forEach((m,v)=>{f.set(m,v*ae);const x=l.form.height*m[5],b=x*.8+2;for(let w=0;w<3;w++)d[w]=Math.min(d[w],m[w]-(w===1?1:b)),d[w+3]=Math.max(d[w+3],m[w]+(w===1?x+1:b));h=Math.max(h,this.stretch(l.form,m[5]))});const u=(d[0]+d[3])/2,p=(d[1]+d[4])/2,g=(d[2]+d[5])/2;n.push({tile:t,kind:l,data:f,count:c.length,x:u,y:p,z:g,r:Math.hypot(d[3]-u,d[4]-p,d[5]-g),reach:l.reach*h})}this.cells.push(...n);const i=[];r.length&&i.push(this.impostors(t,r,this.prototypes.impostor.material)),s.length&&i.push(this.impostors(t,s,this.prototypes.impostor.farMaterial)),this.tiles.set(t,{meshes:i})}stretch(t,o){return Math.min(1.3,Math.max(.5,t.height*o/t.reference))}external(){return{lod:this,add:(t,o)=>{const a=this.arriving.get(t);a?a.push(o):this.arriving.set(t,[o])},remove:t=>{this.arriving.delete(t),this.removeTile(t)}}}impostors(t,o,a){const r=new fa,s=new Float32Array(o.length*ae),n=new Float32Array(o.length),i=new Kl,l=new V;o.forEach(([d,h],u)=>{s.set(h,u*ae),n[u]=d,i.expandByPoint(l.set(h[0],h[1],h[2])),i.expandByPoint(l.set(h[0],h[1]+40,h[2]))}),r.setIndex(this.quad.index),r.setAttribute("position",this.quad.getAttribute("position")),r.setAttribute("normal",this.quad.getAttribute("normal")),r.setAttribute("uv",this.quad.getAttribute("uv"));const c=new Xn(s,ae,1);r.setAttribute("iPlace",new Ao(c,4,0)),r.setAttribute("iScale",new Ao(c,4,4)),r.setAttribute("iTint",new Ao(c,4,8)),r.setAttribute("iForm",new St(n,1)),r.instanceCount=o.length,r.boundingBox=i.expandByScalar(12),r.boundingSphere=i.getBoundingSphere(new ca);const f=new Ve(r,a);return Object.assign(f,{matrixAutoUpdate:!1,receiveShadow:a!==this.prototypes.impostor.farMaterial||this.farShadow,castShadow:this.shadows&&a===this.prototypes.impostor.material,renderOrder:3,name:`veg:impostor:${t}`}),f.customDepthMaterial=this.prototypes.impostor.shadow,this.group.add(f),f}removeTile(t){const o=this.tiles.get(t);if(o){for(const a of o.meshes)this.group.remove(a),Hn(a.geometry);this.tiles.delete(t),this.cells=this.cells.filter(a=>a.tile!==t)}}setImpostorEarly(t){this.early=!!t;for(const o of[this.prototypes.impostor.material,this.prototypes.impostor.farMaterial]){const a={...o.defines};this.early?a.VEG_EARLY="":delete a.VEG_EARLY,o.defines=a,o.needsUpdate=!0}}setFarShadow(t){this.farShadow=!!t;const o=this.prototypes.impostor.farMaterial;for(const a of this.tiles.values())for(const r of a.meshes)r.material===o&&(r.receiveShadow=this.farShadow)}setHorizon(t,o){this.prototypes.uniforms.uHorizon.value.set(t,o)}setFarLimit(t,o){this.prototypes.uniforms.uFarLimit.value.set(t,o)}setSun(t){this.prototypes.uniforms.uSun.value.copy(t).normalize()}measureSky(){const{scene:t,prototypes:{renderer:o,uniforms:a}}=this;this.environment=t.environment,this.intensity=t.environmentIntensity,t.environment&&qu(o,t,a)}update(t,o=0){for(const[h,u]of this.arriving)this.addTile(h,u);this.arriving.clear(),(this.scene.environment!==this.environment||this.scene.environmentIntensity!==this.intensity)&&this.measureSky();const a=performance.now(),{uniforms:r}=this.prototypes,s=r.uEye.value;t.updateMatrixWorld(),s.setFromMatrixPosition(t.matrixWorld),r.uTime.value=o%3600,this.matrix.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.matrix,t.coordinateSystem,t.reversedDepth);const{sphere:n,frustum:i,buckets:l}=this,c=Object.values(this.kinds);for(const h of c){for(const u of h.pools)u.count=0;h.shadow&&(h.shadow.count=0)}for(const h of l)h.length=0;let f=0,d=0;for(const h of this.cells){const u=h.x-s.x,p=h.y-s.y,g=h.z-s.z,m=Math.sqrt(u*u+p*p+g*g)-h.r;h.kind.shadow&&m<xn&&this.castFrom(h,s),!(m>h.reach)&&(n.center.set(h.x,h.y,h.z),n.radius=h.r,i.intersectsSphere(n)&&l[Math.min(Y0-1,Math.max(0,m/14|0))].push(h))}for(const h of l)for(const u of h){const{data:p,count:g,kind:{form:m,pools:v}}=u,x=m.tiers;d++;for(let b=0,w=0;b<g;b++,w+=ae){const M=p[w]-s.x,D=p[w+1]-s.y,C=p[w+2]-s.z,y=m.height*p[w+5]/m.reference,B=Math.sqrt(M*M+D*D+C*C)/(y<.5?.5:y>1.3?1.3:y);for(let S=0;S<x.length;S++){const I=x[S].range;B>=I.x&&(B<I.w||I.x<I.y&&B===I.w)&&(v[S].push(p,w),f++)}}}for(const h of c){for(const u of h.pools)u.flush(!0);h.shadow?.flush(!1)}this.stats.cells=d,this.stats.instances=f,this.stats.ms=performance.now()-a}castFrom(t,o){const{data:a,count:r,kind:s}=t;for(let n=0,i=0;n<r;n++,i+=ae){const l=a[i]-o.x,c=a[i+1]-o.y,f=a[i+2]-o.z;l*l+c*c+f*f<xn*xn&&s.shadow.push(a,i)}}hide(t){const o=Zu(t),a=o&&this.felling.find(o[0],o[1],.2);return a&&this.felling.erase(a),!!a}fell(t,o,a){return this.felling.fell(t,o,a)}takeShrub(t,o,a){return this.felling.takeShrub(t,o,a)}shrubs(t,o,a){return this.felling.shrubs(t,o,a)}resetFelled(){this.felling.gone.length=0,this.felling.stumps&&(this.felling.stumps.count=this.felling.next=0)}dispose(){this.felling.dispose();for(const t of[...this.tiles.keys()])this.removeTile(t);for(const t of Object.values(this.kinds))for(const o of[...t.pools,t.shadow])o&&Hn(o.mesh.geometry);this.quad.dispose(),this.group.removeFromParent()}}const _u={lawn:1,rough:2,woodland:3,"woodland floor":3,gravel:4,sand:4,crop:5,dry:6,soil:0,none:0},me=128,ot=2,$u=16,e4=.6,bn=255,X0={high:[{patch:3,radius:17,blades:5200,segments:1,width:.62},{patch:6,radius:52,blades:3e3,segments:1,width:1.5}],balanced:[{patch:3,radius:13,blades:3600,segments:1,width:.74},{patch:6,radius:40,blades:1800,segments:1,width:1.9}],low:[{patch:3,radius:9,blades:2200,segments:1,width:.95},{patch:6,radius:28,blades:1100,segments:1,width:2.4}]},ao=(e,t)=>(e%t+t)%t,t4=`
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
  ivec2 a=ivec2(mod(i,${me}.)),b=ivec2(mod(i+1.,${me}.));
  return mix(mix(texelFetch(uHeight,a,0).r,texelFetch(uHeight,ivec2(b.x,a.y),0).r,f.x),
    mix(texelFetch(uHeight,ivec2(a.x,b.y),0).r,texelFetch(uHeight,b,0).r,f.x),f.y);
}
vec3 grassTint(vec2 p) {
  vec2 q=p*.5-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${me/2}.)),b=ivec2(mod(i+1.,${me/2}.));
  return mix(mix(texelFetch(uTint,a,0).rgb,texelFetch(uTint,ivec2(b.x,a.y),0).rgb,f.x),
    mix(texelFetch(uTint,ivec2(a.x,b.y),0).rgb,texelFetch(uTint,b,0).rgb,f.x),f.y);
}
${dc}
float grassHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float grassNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(grassHash(i),grassHash(i+vec2(1.,0.)),f.x),mix(grassHash(i+vec2(0.,1.)),grassHash(i+1.),f.x),f.y);}
int grassClass(vec2 p) {return int(texelFetch(uCover,ivec2(mod(floor(p*${ot}.),${me*ot}.)),0).r*255.+.5);}
`,o4=`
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
  vec2 stepToEdge=sign(fract(grassXZ*${ot}.)-.5)*.5;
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
`;function wp({world:e,quality:t="balanced",uniforms:o={}}={}){const a=new Lo;a.name="grass";const r=new Float32Array(me*me),s=new Uint8Array((me*ot)**2),n=new Float32Array((me/2)**2*4),i=(A,E,z,F)=>{const L=new Va(A,E,E,z,F);return L.magFilter=L.minFilter=Je,L.needsUpdate=!0,L},l=i(r,me,Za,Ho),c=i(s,me*ot,Za,yo),f=i(n,me/2,ro,Ho),d={uHeight:{value:l},uCover:{value:c},uTint:{value:f},uEye:{value:new V},uTime:{value:0},...fc,...o},h=e.heightAt??((A,E)=>e.groundAt?.(A,E)?.y??0),u=(A,E)=>e.tintAt?.(A,E)??[.11,.16,.05],p=(A,E)=>{const z=u(A,E);return Array.isArray(z)?z:z.tint??z.color},g=(A,E)=>{const z=u(A,E),F=Array.isArray(z)?z[3]:z.class??z.cls;return F==null?null:typeof F=="number"?F:_u[F]??0},m=(A,E)=>(e.clearanceAt?.(A,E)??1)<.12?0:g(A,E)??e.coverAt?.(A,E)??1,v=X0[t].map((A,E)=>a4(A,E,d));for(const A of v)a.add(A.mesh);let x=null;const b={read:0,forced:0,fresh:0,stale:0},w=(A,E)=>{r[ao(E,me)*me+ao(A,me)]=h(A+.5,E+.5)},M=(A,E)=>{s[ao(E,me*ot)*me*ot+ao(A,me*ot)]=m((A+.5)/ot,(E+.5)/ot)},D=(A,E)=>{const z=p((A+.5)*2,(E+.5)*2);n.set([z[0],z[1],z[2],1],(ao(E,me/2)*me/2+ao(A,me/2))*4)},C=[{fill:w,per:1,side:me,map:l},{fill:M,per:ot,side:me*ot,map:c,unread:!0},{fill:D,per:.5,side:me/2,map:f}].map(A=>({...A,fresh:[],stale:[]})),y=Math.max(...X0[t].map(A=>A.radius)),B=y+3.5,S=(A,E)=>[Math.floor(E[0]*A.per)-A.side/2,Math.floor(E[1]*A.per)-A.side/2],I=(A,E)=>{if(!A.unread)return;const z=A.side,F=ao(E[0],z),L=E[1]-E[0];for(let W=E[2];W<E[3];W++){const H=ao(W,z)*z;F+L<=z?s.fill(bn,H+F,H+F+L):(s.fill(bn,H+F,H+z),s.fill(bn,H,H+F+L-z))}},k=(A,E,z=!0)=>{if(E[0]>=E[1]||E[2]>=E[3])return;const F=8*A.per;if(E[1]-E[0]>F&&E[3]-E[2]>F){for(let H=E[2];H<E[3];H+=F)for(let G=E[0];G<E[1];G+=F)k(A,[G,Math.min(E[1],G+F),H,Math.min(E[3],H+F)],!1);return}I(A,E);const L=z&&A.fresh.at(-1),W=(H,G,te,ce)=>G-H<=F||ce-te<=F;L&&L[0]===E[0]&&L[1]===E[1]&&(L[3]===E[2]||L[2]===E[3])&&W(L[0],L[1],Math.min(L[2],E[2]),Math.max(L[3],E[3]))?(L[2]=Math.min(L[2],E[2]),L[3]=Math.max(L[3],E[3])):L&&L[2]===E[2]&&L[3]===E[3]&&(L[1]===E[0]||L[0]===E[1])&&W(Math.min(L[0],E[0]),Math.max(L[1],E[1]),L[2],L[3])?(L[0]=Math.min(L[0],E[0]),L[1]=Math.max(L[1],E[1])):A.fresh.push(E)},P=(A,E,z)=>{const[F,L]=S(A,z),W=A.side,H=E&&S(A,E);if(H&&H[0]===F&&H[1]===L)return;const G=oe=>(oe[0]=Math.max(oe[0],F),oe[1]=Math.min(oe[1],F+W),oe[2]=Math.max(oe[2],L),oe[3]=Math.min(oe[3],L+W),oe[0]<oe[1]&&oe[2]<oe[3]);if(!H||Math.abs(F-H[0])>=W||Math.abs(L-H[1])>=W){A.fresh=[],A.stale=[],k(A,[F,F+W,L,L+W]);return}A.fresh=A.fresh.filter(G),A.stale=A.stale.filter(G);const[te,ce]=H;F>te?k(A,[te+W,F+W,L,L+W]):F<te&&k(A,[F,te,L,L+W]);const $e=Math.max(F,te),Y=Math.min(F,te)+W;L>ce?k(A,[$e,Y,ce+W,L+W]):L<ce&&k(A,[$e,Y,L,ce])},T=(A,E,z,F,L,W,H)=>{let G=0;const te=Math.floor(z),ce=Math.floor(F),$e=L*L;for(let Y=0;Y<E.length;Y++){const oe=E[Y];oe[1]-oe[0]>=oe[3]-oe[2]?ce>oe[2]&&ce<oe[3]-1&&(E.push([oe[0],oe[1],ce+1,oe[3]]),oe[3]=ce+1):te>oe[0]&&te<oe[1]-1&&(E.push([te+1,oe[1],oe[2],oe[3]]),oe[1]=te+1)}for(;;){let Y=null,oe=0,jo=1/0;for(const ne of E){if(ne[0]>=ne[1]||ne[2]>=ne[3])continue;let eo,Yo;if(ne[1]-ne[0]>=ne[3]-ne[2]){Yo=Math.abs(ne[2]+.5-F)<=Math.abs(ne[3]-.5-F)?ne[2]:ne[3]-1;const Ko=z<ne[0]?ne[0]-z:z>ne[1]?z-ne[1]:0,Co=Yo+.5-F;eo=Ko*Ko+Co*Co}else{Yo=Math.abs(ne[0]+.5-z)<=Math.abs(ne[1]-.5-z)?ne[0]:ne[1]-1;const Ko=F<ne[2]?ne[2]-F:F>ne[3]?F-ne[3]:0,Co=Yo+.5-z;eo=Co*Co+Ko*Ko}eo<jo&&(jo=eo,Y=ne,oe=Yo)}if(!Y||jo>=$e&&G>=W&&performance.now()>=H)break;let qo;if(Y[1]-Y[0]>=Y[3]-Y[2]){for(let ne=Y[0];ne<Y[1];ne++)A.fill(ne,oe);qo=Y[1]-Y[0],oe===Y[2]?Y[2]++:Y[3]--}else{for(let ne=Y[2];ne<Y[3];ne++)A.fill(oe,ne);qo=Y[3]-Y[2],oe===Y[0]?Y[0]++:Y[1]--}G+=qo,jo<$e&&(b.forced+=qo)}for(let Y=E.length-1;Y>=0;Y--)(E[Y][0]>=E[Y][1]||E[Y][2]>=E[Y][3])&&E.splice(Y,1);return G&&(A.map.needsUpdate=!0),b.read+=G,G},O=(A,E)=>{const z=performance.now()+e4;b.read=b.forced=0;for(const F of C)T(F,F.fresh,A.x*F.per,A.z*F.per,E?B*F.per:0,0,z);for(const F of C)T(F,F.stale,A.x*F.per,A.z*F.per,0,Math.ceil(F.side/$u)*F.side,z);b.fresh=C.reduce((F,L)=>F+L.fresh.reduce((W,H)=>W+(H[1]-H[0])*(H[3]-H[2]),0),0),b.stale=C.reduce((F,L)=>F+L.stale.reduce((W,H)=>W+(H[1]-H[0])*(H[3]-H[2]),0),0)};return{object:a,rings:v,stats:b,get centre(){return x&&[...x]},invalidate(A=null){if(x)for(const E of C){const[z,F]=S(E,x),L=E.side,W=E.per,H=A?[Math.max(z,Math.floor(A[0]*W)-1),Math.min(z+L,Math.ceil(A[2]*W)+1),Math.max(F,Math.floor(A[1]*W)-1),Math.min(F+L,Math.ceil(A[3]*W)+1)]:[z,z+L,F,F+L];H[0]>=H[1]||H[2]>=H[3]||(E.stale=E.stale.filter(G=>G[0]<H[0]||G[1]>H[1]||G[2]<H[2]||G[3]>H[3]),E.stale.push(H))}},update(A,E=0,z=!0){const F=d.uEye.value.setFromMatrixPosition(A.matrixWorld),L=[Math.round(F.x),Math.round(F.z)];d.uTime.value=E%3600;const W=h(F.x,F.z),H=F.y-W,G=z&&H<y;if(a.visible=G,!(!G&&H>=y*3)){if(!x||x[0]!==L[0]||x[1]!==L[1]){for(const te of C)P(te,x,L);x=L}if(O(F,G),!!G)for(const te of v)te.update(A,F,W,(ce,$e)=>s[ao(Math.floor($e*ot),me*ot)*me*ot+ao(Math.floor(ce*ot),me*ot)])}},dispose(){for(const A of[l,c,f])A.dispose();for(const A of v)A.mesh.geometry.dispose(),A.mesh.material.dispose();a.removeFromParent()}}}function a4({patch:e,radius:t,blades:o,segments:a,width:r},s,n){const i=nt(91+s),l=new fa,c=[],f=[],d=[],h=[],u=a*2+1;for(let y=0;y<o;y++){const B=Math.ceil(Math.sqrt(o)),S=y%(B*B),I=(S%B+i())/B,k=(Math.floor(S/B)+i())/B,P=i(),T=i(),O=c.length/3;for(let A=0;A<=a;A++){const E=A/a;for(const z of A===a?[0]:[-.5,.5])c.push(z,0,E),d.push(0,1,0),f.push(I,k,P,T)}for(let A=0;A<a;A++){const E=O+A*2;A===a-1?h.push(E,E+1,E+2):h.push(E,E+1,E+3,E,E+3,E+2)}if(u<3)throw new Error("grass blade")}l.setAttribute("position",new pe(c,3)),l.setAttribute("normal",new pe(d,3)),l.setAttribute("blade",new pe(f,4)),l.setIndex(h);const p=Math.ceil(t/e)+1,g=(p*2+1)**2,m=new Float32Array(g*4),v=new St(m,4);v.setUsage(Zn),l.setAttribute("iPatch",v);const x=new dt({side:Ce}),b={uReach:{value:new X(e,t)},uWidth:{value:r}};x.name="grass",x.onBeforeCompile=y=>{Object.assign(y.uniforms,n,b),y.vertexShader=y.vertexShader.replace("#include <common>",`#include <common>
`+t4).replace("#include <beginnormal_vertex>","vec3 objectNormal=vec3(0.,1.,0.);").replace("#include <begin_vertex>",o4),y.fragmentShader=y.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vGrass;
varying float vTip;`).replace("#include <map_fragment>","diffuseColor.rgb=vGrass*mix(.74,1.24,vTip);").replace("#include <normal_fragment_begin>","vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;").replace("#include <envmap_fragment>","")},x.customProgramCacheKey=()=>"vegetation-grass-5";const w=new Ve(l,x);Object.assign(w,{frustumCulled:!1,matrixAutoUpdate:!1,receiveShadow:!0,castShadow:!1,name:`grass:${s}`});const M=new jn,D=new he,C=new ca;return{mesh:w,triangles:h.length/3,update(y,B,S,I){M.setFromProjectionMatrix(D.multiplyMatrices(y.projectionMatrix,y.matrixWorldInverse),y.coordinateSystem,y.reversedDepth);const k=Math.floor(B.x/e),P=Math.floor(B.z/e);let T=0;for(let O=-p;O<=p;O++)for(let A=-p;A<=p;A++){const E=(k+A+.5)*e,z=(P+O+.5)*e,F=Math.hypot(E-B.x,z-B.z);if(F-e*.71>t||(C.center.set(E,S,z),C.radius=e*.75+F*.22+.4,!M.intersectsSphere(C)))continue;let L=!1;for(let H=0;H<16&&!L;H++)L=I(E+((H&3)/3-.5)*e,z+((H>>2)/3-.5)*e)>0;if(!L)continue;const W=(Math.imul(k+A,374761393)^Math.imul(P+O,668265263))>>>13&3;m[T*4]=E,m[T*4+1]=z,m[T*4+2]=[1,0,-1,0][W],m[T*4+3]=[0,1,0,-1][W],T++}l.instanceCount=T,w.visible=T>0,v.clearUpdateRanges(),v.addUpdateRange(0,T*4),v.needsUpdate=!0}}}const r4=1.9,s4=2.5,n4=/^(roof\.|tree|car$|person|plant|hedge|crop|water\.|lamp|sign|signal|pole|stairs|wall|fence|industry\.(pile|windrow))/,Ia=e=>{let t=0;for(let o=0,a=e.length-1;o<e.length;a=o++)t+=(e[a][0]-e[o][0])*(e[a][1]+e[o][1]);return t/2};function i4(e,t){const o=e.length,a=Math.sign(Ia(e))||1,r=[];for(let s=0;s<o;s++){const n=e[(s+o-1)%o],i=e[s],l=e[(s+1)%o];let c=i[0]-n[0],f=i[1]-n[1],d=l[0]-i[0],h=l[1]-i[1];const u=Math.hypot(c,f)||1,p=Math.hypot(d,h)||1;c/=u,f/=u,d/=p,h/=p;const g=-f*a,m=c*a,v=-h*a,x=d*a,b=g+v,w=m+x,M=b*g+w*m;if(M<.3)return null;r.push([i[0]+b*t/M,i[1]+w*t/M])}return Math.sign(Ia(r))===Math.sign(Ia(e))&&Math.abs(Ia(r))>Math.abs(Ia(e))*.15?r:null}const l4=(e,t)=>i4(e,t)??(()=>{const o=e.reduce((r,s)=>r+s[0],0)/e.length,a=e.reduce((r,s)=>r+s[1],0)/e.length;return e.map(([r,s])=>[o+(r-o)*.6,a+(s-a)*.6])})();function c4(e,t){const o=[],a=n=>{if(n.length<3||Math.abs(Ia(n))<s4)return!1;let i=1/0,l=-1/0,c=1/0,f=-1/0;for(const[d,h]of n)i=Math.min(i,d),l=Math.max(l,d),c=Math.min(c,h),f=Math.max(f,h);return Math.min(l-i,f-c)>=1},r=(n,i,l)=>{if(!a(n))return;const c=l4(n,Math.min(2.5,Math.max(.25,l*.18))),f=c.flat(),d=xc(f);for(const h of d)o.push(f[h*2],i,f[h*2+1])},s=(n,i)=>{const l=n.reduce((d,h)=>d+h[0],0)/n.length,c=n.reduce((d,h)=>d+h[1],0)/n.length,f=t(l,c,i-.3);return f?i-f.y:0};for(const n of e.meta?.buildings?.covers??[])r(n.outer,n.y,s(n.outer,n.y));for(const n of Object.values(e.meta??{}))for(const i of n?.shelters??[])r(i.ring,i.y,s(i.ring,i.y));for(const n of e.colliders??[]){if(n.type!=="prism"||!n.ring||n.standin||n.gone||n.y1-n.y0>6||n4.test(n.kind??"")||!a(n.ring))continue;const i=s(n.ring,n.y0);i>=r4&&r(n.ring,n.y0,i)}return new Float32Array(o)}const f4=`
in vec3 position;
uniform vec3 corner;
out float vUnder;
void main() {
  vUnder=position.y-corner.y+512.;
  gl_Position=vec4((position.xz-corner.xz)/${Mn.toFixed(1)}*2.-1.,0.,1.);
}`,d4=`
precision highp float;
in float vUnder;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {outA=vec4(1.,vUnder,0.,0.);outB=vec4(0.);}`;function h4(e,t){const o=new WeakMap,a=new Te,r={corner:{value:new V}},s=new An({glslVersion:Ms,vertexShader:f4,fragmentShader:d4,uniforms:r,depthTest:!1,depthWrite:!1,side:Ce,blending:J0,blendEquation:di,blendEquationAlpha:di,transparent:!0}),n=new Ve(a,s),i=new Uo,l=new Xa(-1,1,1,-1,0,1);n.frustumCulled=!1,i.add(n),t?.compile(i,l);let c=!0,f="",d=!1,h=new Float32Array(0);e.onTile(()=>{c=!0});const u=g=>{let m=o.get(g);return m||o.set(g,m=c4(g,(v,x,b)=>e.groundAt(v,x,b))),m},p=new Ke;return{draw(g,m,v,x,b){const w=`${v},${x},${b}`;if(!c&&w===f)return d;c=!1,f=w;const M=[];let D=0;for(const I of e.tiles.values()){const[k,P,T,O]=I.bounds;if(T<v||k>v+Mn||O<x||P>x+Mn)continue;const A=u(I);A.length&&(M.push(A),D+=A.length)}h.length<D&&(a.dispose(),h=new Float32Array(Math.ceil(D*1.5/9)*9),a.setAttribute("position",new de(h,3).setUsage(Zn)));let C=0;for(const I of M)h.set(I,C),C+=I.length;d=D>0,d&&(a.attributes.position.needsUpdate=!0),a.setDrawRange(0,D/3),r.corner.value.set(v,b,x);const{autoClear:y}=g,B=g.shadowMap.autoUpdate,S=g.getClearAlpha();return g.getClearColor(p),g.shadowMap.autoUpdate=!1,g.autoClear=!0,g.setClearColor(0,0),g.setRenderTarget(m),d?g.render(i,l):g.clear(),g.setRenderTarget(null),g.setClearColor(p,S),g.autoClear=y,g.shadowMap.autoUpdate=B,d}}}const Ca=900,Ta=_l/2+24,u4=[1,.74,.45],Un=[.9,.95,1],ml=[1,.8,.56],ns=[.95,.97,1],is=[0,-.35,0],ls=e=>[0,-Math.sin(e),Math.cos(e)],wr=(e,t,o,a)=>e.map(r=>[r,t,o,...a]),p4={"lamp.street":{lens:[[0,8.71,2.2,...is]],high:8.7,r:24,k:1.5,c:u4,throw:2.6},"lamp.highway":{lens:[[0,11.9,3,...is]],high:11.8,r:32,k:1.5,c:Un,throw:3.4},"lamp.residential":{lens:[[0,5.15,0,0,0,0]],high:5.1,r:15,k:1.1,c:ml},"lamp.lot":{lens:wr([-.78,.78],7.79,0,is),high:7.8,r:23,k:1.5,c:Un},"lamp.flood":{lens:wr([-1.21,-.61,0,.61,1.21],15.8,.2,ls(.41)),high:15.6,r:46,k:1.5,c:ns,throw:15.8/Math.tan(.41),shaft:1},"sport.lightPole":{lens:[...wr([-1.4,-.47,.47,1.4],17.2,.37,ls(.42)),...wr([-1.4,-.47,.47,1.4],18,.37,ls(.42))],high:17.6,r:48,k:1.7,c:ns,throw:17.6/Math.tan(.42),shaft:1},"sport.courtLight":{lens:[[0,7.05,1.25,...is]],high:7,r:17,k:1.6,c:ns},"range.flood":{lens:wr([-.55,.55],19.98,1,ls(.52)),high:20,r:58,k:1.7,c:ns,throw:20/Math.tan(.52),shaft:1}};function yp({scene:e,instancer:t,world:o,renderer:a}){const r=Jl({renderer:a,scene:e});r.shelter=h4(o,a);const s=new fa().copy(new Do(1,1)),n=new He({transparent:!0,depthWrite:!1,blending:hi,toneMapped:!1,fog:!1,uniforms:{uNight:Ne.uNight},vertexShader:`attribute vec4 place;attribute vec3 tone;attribute vec3 aim;uniform float uNight;varying vec2 vUv;varying vec3 vTone;varying float vCore;
      void main(){
        vUv=uv*2.-1.;
        vec3 eye=cameraPosition-place.xyz;
        float far=length(eye),s=.34+place.w*.012+far*.0032,aimed=step(.01,dot(aim,aim));
        float cone=length(aim),facing=dot(eye/max(far,.01),aim/max(cone,1e-3)),seen=mix(1.,smoothstep(.02*cone,.35*cone,facing)*(.3+.7*smoothstep(.35*cone,.85*cone,facing)),aimed);
        vTone=tone*uNight*seen*(1.-smoothstep(${(Ca*.7).toFixed(1)},${Ca.toFixed(1)},far))*mix(.8,1.,smoothstep(20.,120.,far))*exp(-far*.0011);
        vCore=mix(.3,.42,smoothstep(30.,300.,far));
        if (seen<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
        // Drawn just before the lens, not through its housing.
        vec4 m=viewMatrix*vec4(place.xyz,1.);m.xyz*=1.-min(aimed>.5?.06:.4,(aimed>.5?.08:.35)/max(far,.5));m.xy+=position.xy*2.*s;gl_Position=projectionMatrix*m;
      }`,fragmentShader:`varying vec2 vUv;varying vec3 vTone;varying float vCore;void main(){float d=length(vUv);if (d>1.) discard;float k=1.-d;gl_FragColor=vec4(vTone*k*k*(k*.42+smoothstep(vCore,0.,d)*1.5),1.);
#include <colorspace_fragment>
}`}),i=new Ve(s,n);Object.assign(i,{frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:5,visible:!1,name:"lamp glow"}),e.add(i);const l=new fa().copy(new Ze(1,1,1,14,1,!0).translate(0,-.5,0)),c=new He({transparent:!0,depthWrite:!1,blending:hi,toneMapped:!1,fog:!1,side:Ce,uniforms:{uNight:Ne.uNight},vertexShader:`attribute vec4 place;attribute vec4 aim;uniform float uNight;varying float vAlong;varying vec3 vN;varying vec3 vAt;varying float vK;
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
      }`}),f=new Ve(l,c);Object.assign(f,{frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:4,visible:!1,name:"lamp shafts"}),e.add(f);const d=new WeakMap;function h(x){let b=d.get(x);if(b)return b;d.set(x,b=[]);for(const w of x.meta.buildings?.frontage??[]){const M=/strip|retail|mainstreet|pad|bigbox|fuel|hotel|mall|restaurant/.test(w.kind),D=M||/apartment|office|civic|school|church|medical/.test(w.kind);for(const C of w.doors??(w.door?[w.door]:[])){if(!C||!D&&mc(...Qc(C.x,C.z,o.origin),7)%5>1)continue;const y=C.x+C.dirX*(M?2:1.2),B=C.z+C.dirZ*(M?2:1.2),S=o.groundAt(y,B);S&&b.push({x:C.x+C.dirX*.3,y:S.y+(M?3.2:2.6),z:C.z+C.dirZ*.3,r:M?10:6,high:M?3:2.4,rgb:ml,k:M?.7:.42,ux:C.dirX,uz:C.dirZ,throw:M?2.2:1.3})}}return b}let u=null,p=0,g=!0;o.onTile(()=>{g=!0});const m=(x,b,[w,M,D])=>[x*w+b*D,M,-b*w+x*D];function v(x,b){const w=[],M=[],D=[],C=[],y=[],B=[],S=(k,P)=>Math.abs(k-x)<Ta+40&&Math.abs(P-b)<Ta+40;for(const k of t.tiles.values())for(const P of k){const T=p4[P.kind];if(!(!T||P.box[0]>x+Ca||P.box[2]<x-Ca||P.box[1]>b+Ca||P.box[3]<b-Ca))for(let O=0;O<P.count;O++){const A=O*ae,E=P.data[A],z=P.data[A+1],F=P.data[A+2],L=P.data[A+5];if(!L)continue;const W=Math.cos(P.data[A+3]),H=Math.sin(P.data[A+3]);let G=0,te=0,ce=0;const $e=T.lens.length;for(const[ne,eo,Yo,...Ko]of T.lens){const[Co,,ci]=m(W,H,[ne,0,Yo]),xl=m(W,H,Ko);w.push(E+Co,z+eo*L,F+ci,T.r*.5),M.push(...T.c),D.push(...xl),G+=(E+Co)/$e,te+=(F+ci)/$e,ce+=(z+eo*L)/$e}const[Y,,oe]=m(W,H,[0,0,1]),jo=T.shaft&&P.data[A+11]>0?P.data[A+11]:T.throw*L,qo=T.shaft?Math.max(1,jo/(T.throw*L)):1;if(S(G,te)&&C.push({x:G,y:ce,z:te,r:T.r*qo,high:T.high*L,rgb:T.c,k:T.k*Math.min(1.25,qo),...T.throw?{ux:Y,uz:oe,throw:jo}:{}}),T.shaft){const ne=m(W,H,T.lens[0].slice(3)),eo=Math.hypot(T.high*L,T.throw*L)*.92;y.push(G,ce,te,eo*.28),B.push(...ne,eo)}}}const I=new Set;for(const k of o.tiles.values())for(const P of k.meta.buildings?.covers??[]){const T=P.outer[0].map(Math.round).join();if(P.kind!=="fuel"||I.has(T))continue;I.add(T);let O=1/0,A=1/0,E=-1/0,z=-1/0;for(const[G,te]of P.outer)O=Math.min(O,G),A=Math.min(A,te),E=Math.max(E,G),z=Math.max(z,te);const F=(O+E)/2,L=(A+z)/2;if(!S(F,L))continue;const W=Math.max(1,Math.round((E-O)/9)),H=Math.max(1,Math.round((z-A)/9));for(let G=0;G<H;G++)for(let te=0;te<W;te++)C.push({x:O+(E-O)*(te+.5)/W,y:P.y,z:A+(z-A)*(G+.5)/H,r:15,high:5,rgb:Un,k:1.5})}for(const k of o.tiles.values()){const[P,T,O,A]=k.bounds;P<x+Ta&&O>x-Ta&&T<b+Ta&&A>b-Ta&&C.push(...h(k))}s.setAttribute("place",new St(new Float32Array(w),4)),s.setAttribute("tone",new St(new Float32Array(M),3)),s.setAttribute("aim",new St(new Float32Array(D),3)),s.instanceCount=w.length/4,l.setAttribute("place",new St(new Float32Array(y.length?y:[0,0,0,0]),4)),l.setAttribute("aim",new St(new Float32Array(B.length?B:[0,-1,0,1]),4)),l.instanceCount=y.length/4,r.still(C)}return v(0,0),{update(x,b){const w=i.visible=Ne.uNight.value>.02;f.visible=w&&l.instanceCount>0,p+=b;const{x:M,z:D}=x.position;w&&(!u||p>2.5&&g||Math.hypot(M-u[0],D-u[1])>24)&&(u=[M,D],p=0,g=!1,v(M,D)),r.update(x.position)},refresh(){g=!0}}}const g4={corn:[1,12,13],soybean:[5],cotton:[2],sorghum:[4],grain:[21,22,23,24,25,27,28,29,30,39,205],hay:[36,37],bare:[61],vegetable:[42,43,46,47,48,49,50,51,52,53,54,57,206,207,208,209,213,214,216,219,221,222,227,229,243,244,245,246],orchard:[66,67,68,71,72,74,75,76,77,204,210,211,212,215,217,218,220,223],vineyard:[69]};new Map(Object.entries(g4).flatMap(([e,t])=>t.map(o=>[o,e])));const cr=(e,t,o)=>({key:e,label:t,type:"choice",choices:o.map(a=>({label:a,value:a})),default:o[0],set:"seeded"});cr("paint","Paint",["green","red","blue","cream"]);cr("film","Wrapping film",["white","green","black"]);cr("finish","Finish",["galvanized","weathered","painted"]);cr("face","Sign face",["holding","location"]);cr("phase","Rotor position",["broadside","diagonal","end-on"]);cr("fabric","Fabric",["blue","sage","red","sand"]);const v4=[["hawaii",-161,18.5,-154.5,22.6],["alaska",-180,51,-129,72],["florida",-83.4,24.3,-79.8,29.4],["desert",-117.2,31.2,-108.8,37.1],["california",-122.8,32.4,-117.2,38.6],["california",-124.5,36.5,-119.8,40.4],["northwest",-124.9,40.4,-120.6,49.1],["mountain",-120.6,37.1,-104.3,49.1],["highdesert",-108.8,31.2,-103.1,37.1],["texas",-103.1,25.7,-94.6,33.4],["plains",-104.3,33.4,-96.2,49.1],["midwest",-96.2,38.2,-80.6,49.4],["southeast",-94.6,28.8,-75.2,36.6],["south",-96.2,33.4,-80.6,38.2],["northeast",-80.6,36.6,-66.8,47.5]];function Ap(e,t){const o=v4.find(([,r,s,n,i])=>t>=r&&t<=n&&e>=s&&e<=i)?.[0]??"midwest";return{biome:o,lat:e,lon:t,arid:o==="desert"||o==="highdesert",warm:e<34,palms:["florida","hawaii","desert","california"].includes(o),snow:e>39&&!["california","northwest"].includes(o)}}[1,2,3].flatMap(e=>Array.from({length:6},(t,o)=>[Math.cos(o*Math.PI/3)*e,Math.sin(o*Math.PI/3)*e]));const m4=["lawn","dry","rough","forest","soil","gravel","sand","crop","mulch","marsh"];Object.fromEntries(m4.map((e,t)=>[e,t+1]));ga("#5b6b72");ga("#3d4144");ga("#9c978d");ga("#6e7478");const yr=[1024,4096],wn=[3e3,14e3],Bt=64,x4=[2400,6e3],b4=typeof location>"u"||new URLSearchParams(location.search).get("celled")!=="0",w4=e=>`
  {
    vec2 q=(vFar.xz-coverOrigin)/${Ea*Bt}.;
    if (all(greaterThan(q,vec2(0.))) && all(lessThan(q,vec2(1.)))) {
      vec4 done=texture2D(finished,(floor(q*${Bt}.)+.5)/${Bt}.);
      if (done.r>.5${e===1?" || done.g>.5":""}) discard;
    }
  }`,y4=`
  if (uNight>.02) {
    vec3 gx=dFdx(vFar),gy=dFdy(vFar),n=normalize(cross(gx,gy));
    if (abs(n.y)<.3) {
      vec2 at=vec2(dot(vFar.xz,normalize(vec2(-n.z,n.x))),vFar.y)/vec2(3.4,3.1),id=floor(at),f=fract(at),px=fwidth(at);
      float h=fract(sin(dot(id,vec2(127.1,311.7))+dot(floor(vFar.xz*.02),vec2(74.7,19.3)))*43758.5453);
      float pane=step(.76,h)*step(.22,f.x)*step(f.x,.72)*step(.3,f.y)*step(f.y,.8);
      float lit=mix(pane,.06,smoothstep(.4,1.1,max(px.x,px.y)));
      totalEmissiveRadiance+=mix(vec3(1.,.7,.38),vec3(.9,.92,.9),step(.93,h))*lit*.34*uNight;
    }
  }`,A4=`
  if (uNight>.02) {
    vec2 at=vFar.xz/37.,id=floor(at);
    vec2 o=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453);
    float d=distance(at,id+.25+o*.5)*37.,px=max(length(dFdx(vFar.xz)),length(dFdy(vFar.xz)));
    float pool=exp(-d*d/110.)*.9+exp(-d*d/9.)*1.6;
    totalEmissiveRadiance+=vec3(1.,.72,.42)*mix(pool,.26,smoothstep(6.,24.,px))*.075*uNight;
  }`;class Mp{constructor({scene:t,world:o,ground:a,water:r,trees:s=null}){Object.assign(this,{scene:t,world:o,ground:a,water:r,trees:s}),this.patches=new Map,this.pending=new Map,this.failed=new Map,this.failedAt=new Map,this.queue=[],this.uncelled=!1,this.root=new Lo,this.root.matrixAutoUpdate=!1,t.add(this.root),this.cover=new Uint8Array(Bt*Bt*4),this.coverTexture=new Va(this.cover,Bt,Bt,ro),this.coverTexture.magFilter=this.coverTexture.minFilter=Je,this.uniforms={finished:{value:this.coverTexture},coverOrigin:{value:new X}},this.none=new Va(new Uint8Array(4),1,1,ro),this.none.needsUpdate=!0,this.origin=[0,0],this.shared=[0,1].map(n=>({ribbon:this.plain(n,"shade"),block:this.plain(n,"color"),bridge:this.plain(n,"color",!0),water:this.still(n)})),o.onTile(()=>{this.dirty=!0}),o.onHorizon=n=>this.queue.push(n),o.distant=this}open(){for(const t of[...this.patches.keys()])this.drop(t);this.pending.clear(),this.failed.clear(),this.queue.length=0}hide(t,o){Object.assign(t.uniforms,this.uniforms),t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vFar;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vFar=(modelMatrix*vec4(transformed,1.)).xyz;`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vFar;uniform sampler2D finished;uniform vec2 coverOrigin;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>${w4(o)}`)}plain(t,o,a=!1){const r=new dt({vertexColors:o==="color",side:o==="shade"?Ce:Tr,polygonOffset:o==="shade",polygonOffsetFactor:-1,polygonOffsetUnits:-2});return r.onBeforeCompile=s=>{this.hide(s,t),s.uniforms.uNight=a?{value:0}:Ne.uNight,a&&(s.uniforms.finished={value:this.none}),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
uniform float uNight;`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${o==="shade"?A4:y4}`),o==="shade"&&(s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 shade;varying vec3 vShade;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vShade=shade;`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vShade;`).replace("#include <map_fragment>","diffuseColor.rgb=vShade;"))},Zt(r,o==="shade"?"road":a?"thing":"roof"),r.customProgramCacheKey=()=>`far:${o}:${t}`,r}still(t){const o=this.water.userData.far(),a=o.onBeforeCompile;return o.onBeforeCompile=(r,s)=>{a(r,s),this.hide(r,t)},o.customProgramCacheKey=()=>`far:water:${t}`,o}terrain(t,o,[a,r,s,n]){const i=new dt,l={...this.ground.uniforms,cover:{value:o},coverBox:{value:new Ie(a,r,1/(s-a),1/(n-r))}};return i.onBeforeCompile=c=>{Object.assign(c.uniforms,l),n1(c,"ground"),this.hide(c,t)},Zt(i,"land"),i.customProgramCacheKey=()=>`far:ground:${t}`,i}heightAt(t,o){for(const a of[0,1]){const r=yr[a],s=this.patches.get(`${a}:${Math.floor(t/r)},${Math.floor(o/r)}`);if(!s)continue;const{side:n,heights:i}=s.ground,l=Math.min(n-1.0001,(t-s.bounds[0])/r*(n-1)),c=Math.min(n-1.0001,(o-s.bounds[1])/r*(n-1)),f=Math.floor(l),d=Math.floor(c),h=l-f,u=c-d,p=d*n+f;return(i[p]*(1-h)+i[p+1]*h)*(1-u)+(i[p+n]*(1-h)+i[p+n+1]*h)*u}return null}collidersIn(t,o){const a=yr[0]/Ea,r=this.patches.get(`0:${Math.floor(t/a)},${Math.floor(o/a)}`);if(!r)return[];const s=r.solids.get(`${t},${o}`);return s?s.colliders??=C4(s.solid):[]}needed(t,o,a){const r=new Set,s=yr[0];for(let n=Math.floor((o-a)/s);n<=Math.floor((o+a)/s);n++)for(let i=Math.floor((t-a)/s);i<=Math.floor((t+a)/s);i++)Math.hypot(Math.max(i*s-t,0,t-(i+1)*s),Math.max(n*s-o,0,o-(n+1)*s))<=a&&r.add(`0:${i},${n}`);return r}update(t,o,a=0,r=0){const s=[],n=performance.now(),i={x:t,z:o,vx:a,vz:r};wn.forEach((u,p)=>{const g=yr[p];for(let m=Math.floor((o-u)/g);m<=Math.floor((o+u)/g);m++)for(let v=Math.floor((t-u)/g);v<=Math.floor((t+u)/g);v++){const x=[v*g,m*g,(v+1)*g,(m+1)*g],b=Us(t,o,x),w=`${p}:${v},${m}`;if(b>u||this.patches.has(w)||this.pending.has(w))continue;const M=this.failed.get(w)??0;M&&n-(this.failedAt.get(w)??0)<Ac(M)||s.push({key:w,level:p,px:v,pz:m,order:Mc(x,i)+(p?25:0)})}}),s.sort((u,p)=>u.order-p.order);const l=this.world.distance.map(()=>0),c=4,f=Sc(this.queue,this.world.quick,c*l.length);for(const[u,p]of this.pending)f?.has(u)||l[p]++;for(;s.length;){const u=l.indexOf(Math.min(...l)),p=s.shift();if(l[u]>=c)break;l[u]++,this.pending.set(p.key,u),this.world.distance[u].postMessage({type:"horizon",key:p.key,level:p.level,px:p.px,pz:p.pz,origin:this.world.origin,epoch:this.world.epoch,allow:(this.failed.get(p.key)??0)>=(this.world.wire?.down?.length?1:3)})}for(const[u,p]of this.patches){const g=yr[p.level],m=[p.px*g,p.pz*g,(p.px+1)*g,(p.pz+1)*g],v=Us(t,o,m);v>wn[p.level]+g?this.world.anchors?.some(x=>Us(x.x,x.z,m)<=x4[p.level])?p.rest||(p.rest=!0,p.group.visible=!1,this.dirty=!0):this.drop(u):p.rest&&v<=wn[p.level]&&(p.rest=!1,p.group.visible=!0,this.dirty=!0)}this.queue.length&&this.install(this.queue.shift());const d=Math.floor(t/Ea)-Bt/2,h=Math.floor(o/Ea)-Bt/2;(this.dirty||d!==this.origin[0]||h!==this.origin[1])&&this.paintCover(d,h)}paintCover(t,o){this.dirty=!1,this.origin=[t,o],this.cover.fill(0);const a=(s,n,i)=>{s>=0&&n>=0&&s<Bt&&n<Bt&&(this.cover[(n*Bt+s)*4+i]=255)};for(const s of this.world.tiles.values())s.shown&&a(s.tx-t,s.tz-o,0);for(const s of this.patches.values())if(s.level===0&&!s.rest)for(let n=0;n<4;n++)for(let i=0;i<4;i++)a(s.px*4+i-t,s.pz*4+n-o,1);this.coverTexture.needsUpdate=!0;const r=s=>{if(s[1]===":"){const n=this.patches.get(s);return!!(n&&!n.rest)}return!!this.world.tiles.get(s)?.shown};for(const s of this.patches.values())if(!s.rest)for(const n of s.parts){if(n.cells){const d=this.uncelled?n.cells:n.cells.filter(p=>!r(p.key)),h=d.map(p=>p.key).join(" ");if(h===n.shown)continue;n.shown=h;const u=n.mesh.geometry;u.clearGroups(),n.mixed&&u.addGroup(0,n.mixed,0);for(const p of d){const g=u.groups.at(-1);g&&g.start+g.count===p.start?g.count+=p.count:u.addGroup(p.start,p.count,0)}n.mesh.visible=u.groups.length>0;continue}const i=n.ranges.filter(d=>!this.world.tiles.get(d.key)?.shown),l=i.map(d=>d.key).join(" ");if(l===n.shown)continue;n.shown=l,n.mesh.visible=i.length>0;const c=n.mesh.geometry.index;let f=0;for(const d of i)for(let h=0;h<d.count;h++)c.array[f++]=d.start+h;n.mesh.geometry.setDrawRange(0,f),c.needsUpdate=!0}this.uniforms.coverOrigin.value.set(t*Ea,o*Ea)}install(t){if(t.epoch!==this.world.epoch)return;if(this.pending.delete(t.key),t.error){this.lastError=t.error,this.failed.set(t.key,(this.failed.get(t.key)??0)+1),this.failedAt.set(t.key,performance.now());return}this.failed.delete(t.key),this.onPatch?.(t.patch);const{level:o,terrain:a,ribbons:r,water:s,blocks:n,bridges:i=[],cover:l,bounds:c,trees:f}=t.patch,d=new Lo,h=this.shared[o];d.matrixAutoUpdate=!1;const u=(C,y,B={})=>{if(!C.index.length)return null;const S=new Te;S.setAttribute("position",new de(C.position,3));for(const[k,[P,T]]of Object.entries(B))S.setAttribute(k,new de(P,T,P instanceof Uint8Array));S.setIndex(new de(C.index,1)),C.normal?S.setAttribute("normal",new de(C.normal,4,!0)):S.computeVertexNormals(),Z0(S);const I=new Ve(S,y);return I.matrixAutoUpdate=!1,d.add(I),I},p=yc(gi(l.data,l.size)),g=this.terrain(o,p,c),m=u(a,g);m&&(m.renderOrder=4+o);const v=u(r,h.ribbon,{shade:[r.shade,3]}),x=u(s,h.water,{aTone:[s.tone,4]}),b=new Map;for(const[C,y]of[[h.block,n],[h.bridge,i]])for(const B of y){const S=`${Math.floor(B.tx/2)},${Math.floor(B.tz/2)}`+(C===h.bridge?" span":"");b.has(S)||b.set(S,{material:C,list:[]}),b.get(S).list.push(B)}const w=[...b.values()].map(({material:C,list:y})=>{const B=y.reduce((E,z)=>E+z.position.length/3,0),S=new Float32Array(B*3),I=new Int8Array(B*4),k=new Uint8Array(B*4),P=[];let T=0;for(const E of y){const z=E.position.length/3;S.set(E.position,T*3),I.set(E.normal,T*4),k.set(E.color,T*4),P.push({key:`${E.tx},${E.tz}`,start:T,count:z}),T+=z}const O=new Te;O.setAttribute("position",new de(S,3)),O.setAttribute("normal",new de(I,4,!0)),O.setAttribute("color",new de(k,4,!0)),Z0(O).setIndex(new de(new Uint32Array(B),1));const A=new Ve(O,C);return A.matrixAutoUpdate=!1,d.add(A),{mesh:A,ranges:P,shown:null}});for(const[C,y]of[[a,m],[r,v],[s,x]])if(y&&C?.cells?.length&&b4){y.material=[y.material],y.geometry.addGroup(0,C.index.length,0);const B=[];for(let S=0;S<C.cells.length;S+=4)B.push({key:o?`0:${C.cells[S]},${C.cells[S+1]}`:`${C.cells[S]},${C.cells[S+1]}`,start:C.cells[S+2],count:C.cells[S+3]});w.push({mesh:y,cells:B,mixed:C.mixed,shown:null})}const[M,D]=t.key.split(":")[1].split(",").map(Number);this.patches.set(t.key,{key:t.key,level:o,px:M,pz:D,group:d,texture:p,own:g,bounds:c,parts:w,solids:new Map(o?[]:n.map(C=>[`${C.tx},${C.tz}`,{solid:C.solid}])),ground:{heights:S4(a.position,[73,65][o]),side:[73,65][o]}}),f?.length&&this.trees?.addTile(t.key,f),this.root.add(d),this.dirty=!0,this.onInstall?.(d)}standIns(){const t=new Te,o=(s,n,i=Float32Array,l=!1)=>t.setAttribute(s,new de(new i(3*n),n,l));o("position",3),o("normal",4,Int8Array,!0),o("color",4,Uint8Array,!0),o("shade",3),o("aTone",4),t.setIndex([0,1,2]),t.boundingSphere=new ca(new V,0);const a=new Lo;a.name="far looks",a.visible=!1;const r=gi(new Uint8Array(8),1);for(const s of[0,1])for(const n of[...Object.values(this.shared[s]),this.terrain(s,r,[0,0,1,1])]){const i=new Ve(t,n);Object.assign(i,{frustumCulled:!1,matrixAutoUpdate:!1}),a.add(i)}return a}drop(t){const o=this.patches.get(t);o&&(this.patches.delete(t),this.root.remove(o.group),o.group.traverse(a=>a.geometry?.dispose()),o.own.dispose(),o.texture.dispose(),this.trees?.removeTile(t),this.dirty=!0)}}function Z0(e){e.computeBoundingSphere();for(const t of[...Object.values(e.attributes),...e.index?[e.index]:[]])t.onUpload(M4);return e}function M4(){this.array=null}function S4(e,t){const o=new Float32Array(t*t);for(let a=0;a<o.length;a++)o[a]=e[a*3+1];return o}const D4=[[-1,-1],[1,-1],[1,1],[-1,1]];function C4(e){const t=[];for(let o=0;o<e.length;o+=8){const[a,r,s,n,i,l,c,f]=e.subarray(o,o+8),d=D4.map(([p,g])=>[a+p*i*s-g*l*n,r+p*i*n+g*l*s]),h=d.map(p=>p[0]),u=d.map(p=>p[1]);t.push({type:"prism",ring:d,y0:c,y1:f,kind:"building",provisional:!0,box:[Math.min(...h),Math.min(...u),Math.max(...h),Math.max(...u)]})}return t}export{lp as $,ip as A,ep as B,yp as C,Pc as D,p1 as E,wp as F,K4 as G,Mp as H,Z4 as I,rp as J,tp as K,q4 as L,Ap as M,ri as N,op as O,ap as P,Fc as Q,j4 as R,ga as S,gp as T,pp as U,bp as V,hp as W,fp as X,cp as Y,up as Z,dp as _,rf as a,af as b,$4 as c,Q4 as d,k2 as e,nf as f,V4 as g,Y4 as h,X4 as i,np as j,_4 as k,sf as l,i1 as m,vp as n,sp as o,nd as p,xp as q,J4 as r,mp as s,F3 as t,D3 as u,A3 as v,Wr as w,h3 as x,n3 as y,_h as z};
