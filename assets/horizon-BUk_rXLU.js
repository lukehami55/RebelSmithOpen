import{e as de}from"./environment-D6vf0CQ4.js";import{g as ze,ak as wo,V,G as Xa,M as $e,d as pe,h as mc,u as di,$ as xc,a2 as bc,bn as wc,aO as va,aS as Fa,H as ke,p as hi,bo as go,bi as Te,bp as yc,k as yo,bm as _a,bq as Ac,br as Mc,C as Ke,S as Oe,b4 as vo,bs as Sc,a4 as zt,bt as Dc,ao as Cc,aM as ea,aN as oa,q as _e,aq as Zs,y as os,R as Fs,b7 as an,D as He,o as ee,e as bt,ah as Ns,b0 as ve,Z as ui,bu as Oi,aK as Os,bv as Qn,bw as Hr,a5 as ss,P as qt,bx as pi,by as Ie,b as xe,c as Ma,aT as rs,aY as gi,a as ka,bz as Vn,F as be,bj as Gr,f as mt,b6 as Tc,T as Is,a$ as Ao,bA as Zo,Q as on,B as Js,E as Bl,j as Ec,i as Bc,b3 as vi,bc as Rc,bB as kc,bf as Ic,t as Pc,bC as zc,bD as Lc,bE as Fc,bF as Nc,bG as Rl,a3 as mi,bH as Oc,bI as Er,bJ as Uc,bK as Hc,b1 as J,bL as us,bM as Gc,ac as Wr,J as rt,bN as xi,bO as Na,bP as _s,bQ as Wc,X as kl,bR as Qc,bl as Vc,bS as jc,bT as qc,bU as Yc,I as Mo,bV as bi,ab as za,aj as Kc,aZ as sn,bW as Ui,a_ as Hi}from"./three.module-2UtXvuA4.js";import{k as Xc,c as hn,m as jn,g as Il,F as Zc,n as Oa,W as Pl,L as zl,o as Ll,R as Fl,q as rn,r as Nl,l as Jc,t as qn,v as _c,w as $c}from"./water-query-BqTKbVgx.js";import{S as e2,a as Gi,l as Ol,s as wa,b as t2,c as a2}from"./season-shade-DCzCDhFV.js";import{W as o2,l as s2,G as r2,r as n2,T as Qo,a as i2,c as Wi}from"./world-C2e-q4j-.js";import{L as Qi,r as gt,O as l2,H as Be,I as ra,J as wi,K as ce,M as Qe,N as Za,P as Us,Q as Ul,R as $a,T as Hs,U as Ra,V as c2,W as Gs,X as Qa,Y as nt,Z as f2,_ as ma,$ as Yn,a0 as d2,C as h2,z as Hl,a1 as u2,h as p2}from"./arrival-LCXHxmPS.js";import{a as K,P as Q,W as ut,C as we,L as ua,b as he,S as wt,M as Yt,D as Yo,F as Vi,g as g2}from"./pieces-tcgewsuv.js";import{S as Kn,l as v2}from"./builder-B0f4kba4.js";import{S as ie}from"./packets-Bw0wcdxO.js";import{j as m2,k as x2,l as b2,m as w2,n as y2,s as A2,t as M2}from"./fleet-ypn9sEQA.js";import{m as Gl}from"./BufferGeometryUtils-DPSQ8kfm.js";import{r as S2,s as Wl,a as D2,b as C2}from"./plan-market-BYPsVN-J.js";import{e as T2}from"./earcut-B3NWpltw.js";import"./crop-tags-BodbF3O3.js";import"./mvt-tags-ChHxm2WZ.js";import"./imagery-BODES9ca.js";import"./terrarium-Drdq41v9.js";import"./index-DuwKAYQA.js";import"./keep-BmOm8ee4.js";import{f as or,r as E2,i as B2,j as R2}from"./math-RZqTRrGt.js";function k2(e,t){const a=new ze,o=(r,n)=>a.setAttribute(r,new pe(new Float32Array(3*n),n));o("position",3),o("normal",3),o("uv",2),o("color",3),a.setIndex([0,1,2]),a.boundingSphere=new wo(new V,0);const s=new Xa;s.name="specks";for(const{material:r,cast:n=!0}of t){const i=new $e(a,r);Object.assign(i,{castShadow:n,receiveShadow:!0,frustumCulled:!1,matrixAutoUpdate:!1}),s.add(i)}return s.visible=!1,e.add(s),s}const I2=e=>[[e.material].flat().map(t=>t.uuid).join(),e.castShadow,e.receiveShadow,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.customDepthMaterial?.uuid,e.geometry.attributes.color?.itemSize,e.geometry.isInstancedBufferGeometry].join("|");function ji(e){let t;if(e.isSkinnedMesh)t=new mc(e.geometry,e.material),t.bind(e.skeleton,e.bindMatrix);else if(e.isInstancedMesh)t=new di(e.geometry,e.material,0),t.instanceMatrix=e.instanceMatrix,t.instanceColor=e.instanceColor,t.count=1;else if(e.isMesh)t=new $e(e.geometry,e.material);else if(e.isLineSegments)t=new xc(e.geometry,e.material);else if(e.isPoints)t=new bc(e.geometry,e.material);else return null;return Object.assign(t,{castShadow:e.castShadow,receiveShadow:e.receiveShadow,customDepthMaterial:e.customDepthMaterial,frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:e.renderOrder}),t}function kg(e,t){const a=new Set,o=new Xa,s=[],r=[];e.traverse(l=>{if(!l.material||!l.geometry?.attributes?.position)return;const f=I2(l);if(a.has(f))return;a.add(f);const d=ji(l);d&&r.push(d);const h=l.geometry;d&&h.isInstancedBufferGeometry&&h.instanceCount===0&&(s.push(h),h.instanceCount=1)});const n=r.filter(l=>l.isInstancedMesh),i=r.filter(l=>!l.isInstancedMesh),c=l=>l.filter(f=>f.castShadow);for(let l=0,f=c(n),d=c(i);l<Math.max(f.length,d.length);l++)for(const h of[f,d])h.length&&o.add(l<h.length?h[l]:ji(h[l%h.length]));for(const l of r)l.parent||o.add(l);e.add(o);try{t()}finally{e.remove(o);for(const l of s)l.instanceCount=0;for(const l of o.children)l.isInstancedMesh&&(l.instanceMatrix=l.instanceColor=null)}return a.size}class P2 extends wc{constructor(t){super(t),this.type=va}parse(t){const n=function(A,k){switch(A){case 1:throw new Error("THREE.HDRLoader: Read Error: "+(k||""));case 2:throw new Error("THREE.HDRLoader: Write Error: "+(k||""));case 3:throw new Error("THREE.HDRLoader: Bad File Format: "+(k||""));default:case 4:throw new Error("THREE.HDRLoader: Memory Error: "+(k||""))}},d=function(A,k,E){k=k||1024;let I=A.pos,B=-1,P=0,O="",w=String.fromCharCode.apply(null,new Uint16Array(A.subarray(I,I+128)));for(;0>(B=w.indexOf(`
`))&&P<k&&I<A.byteLength;)O+=w,P+=w.length,I+=128,w=String.fromCharCode.apply(null,new Uint16Array(A.subarray(I,I+128)));return-1<B?(A.pos+=P+B+1,O+w.slice(0,B)):!1},h=function(A){const k=/^#\?(\S+)/,E=/^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/,R=/^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/,I=/^\s*FORMAT=(\S+)\s*$/,B=/^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/,P={valid:0,string:"",comments:"",programtype:"RGBE",format:"",gamma:1,exposure:1,width:0,height:0};let O,w;for((A.pos>=A.byteLength||!(O=d(A)))&&n(1,"no header found"),(w=O.match(k))||n(3,"bad initial token"),P.valid|=1,P.programtype=w[1],P.string+=O+`
`;O=d(A),O!==!1;){if(P.string+=O+`
`,O.charAt(0)==="#"){P.comments+=O+`
`;continue}if((w=O.match(E))&&(P.gamma=parseFloat(w[1])),(w=O.match(R))&&(P.exposure=parseFloat(w[1])),(w=O.match(I))&&(P.valid|=2,P.format=w[1]),(w=O.match(B))&&(P.valid|=4,P.height=parseInt(w[1],10),P.width=parseInt(w[2],10)),P.valid&2&&P.valid&4)break}return P.valid&2||n(3,"missing format specifier"),P.valid&4||n(3,"missing image size specifier"),P},u=function(A,k,E){const R=k;if(R<8||R>32767||A[0]!==2||A[1]!==2||A[2]&128)return new Uint8Array(A);R!==(A[2]<<8|A[3])&&n(3,"wrong scanline width");const I=new Uint8Array(4*k*E);I.length||n(4,"unable to allocate buffer space");let B=0,P=0;const O=4*R,w=new Uint8Array(4),S=new Uint8Array(O);let F=E;for(;F>0&&P<A.byteLength;){P+4>A.byteLength&&n(1),w[0]=A[P++],w[1]=A[P++],w[2]=A[P++],w[3]=A[P++],(w[0]!=2||w[1]!=2||(w[2]<<8|w[3])!=R)&&n(3,"bad rgbe scanline format");let z=0,L;for(;z<O&&P<A.byteLength;){L=A[P++];const U=L>128;if(U&&(L-=128),(L===0||z+L>O)&&n(3,"bad scanline data"),U){const W=A[P++];for(let j=0;j<L;j++)S[z++]=W}else S.set(A.subarray(P,P+L),z),z+=L,P+=L}const H=R;for(let U=0;U<H;U++){let W=0;I[B]=S[U+W],W+=R,I[B+1]=S[U+W],W+=R,I[B+2]=S[U+W],W+=R,I[B+3]=S[U+W],B+=4}F--}return I},p=function(A,k,E,R){const I=A[k+3],B=Math.pow(2,I-128)/255;E[R+0]=A[k+0]*B,E[R+1]=A[k+1]*B,E[R+2]=A[k+2]*B,E[R+3]=1},g=function(A,k,E,R){const I=A[k+3],B=Math.pow(2,I-128)/255;E[R+0]=go.toHalfFloat(Math.min(A[k+0]*B,65504)),E[R+1]=go.toHalfFloat(Math.min(A[k+1]*B,65504)),E[R+2]=go.toHalfFloat(Math.min(A[k+2]*B,65504)),E[R+3]=go.toHalfFloat(1)},v=new Uint8Array(t);v.pos=0;const m=h(v),x=m.width,b=m.height,M=u(v.subarray(v.pos),x,b);let y,C,T;switch(this.type){case Fa:T=M.length/4;const A=new Float32Array(T*4);for(let E=0;E<T;E++)p(M,E*4,A,E*4);y=A,C=Fa;break;case va:T=M.length/4;const k=new Uint16Array(T*4);for(let E=0;E<T;E++)g(M,E*4,k,E*4);y=k,C=va;break;default:throw new Error("THREE.HDRLoader: Unsupported type: "+this.type)}return{width:x,height:b,data:y,header:m.string,gamma:m.gamma,exposure:m.exposure,type:C,colorSpace:hi,minFilter:ke,magFilter:ke,generateMipmaps:!1,flipY:!0}}setDataType(t){return this.type=t,this}}const Ql=`
  // Forward scattering through the warm layer at sunrise and sunset.
  // The horizon chroma follows the weather and fades away under cloud.
  float warmth = smoothstep(.18,.98,toward.r-toward.b);
  float scatter = max(0.,dot(dir.xz,sun));
  scatter *= scatter;
  scatter *= scatter;
  float air = 1.77 + 5.3 * warmth * scatter * scatter;
  thick += min(fogDensity,.00016) * d * air / (1. + .0036*d + .014*abs(climb));
`,z2=`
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
`,L2=`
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
    vec2 offset = vec2( directionalLightShadows[ 1 ].shadowRadius, directionalLightShadows[ 2 ].shadowRadius ) - 1.0;
    vec4 middle = vDirectionalShadowCoord[ 1 ];
    middle.xy -= offset * ( .5 * middle.w );
    float b = cascadeInset( middle );
    float c = cascadeInset( vDirectionalShadowCoord[ 2 ] );
    // At most 1/32 off centre. Keep the filter inside the map and
    // the entire .79 inner square (caster-change.js) at full strength.
    float near = smoothstep( .80, .97, a ), mid = smoothstep( .825, .96, b ), far = smoothstep( .72, .97, c );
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
`,F2=`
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
`,N2=`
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
  ${Ql}
  vec3 through = exp( -max( 0.0, thick ) * vec3( .76, .98, 1.32 ) ) * ( 1.0 - smoothstep( 9500.0, 13400.0, d ) );
  float facing = .5 + .5 * dot( normalize( dir.xz + 1e-5 ), normalize( sun + 1e-5 ) );
  facing *= facing;
  vHazeKeep = through;
  vHazeAdd = mix( mix( fogColor, toward, facing ), mix( highAway, highToward, facing ), smoothstep( .0, .17, dir.y ) ) * ( 1.0 - through );
}
#endif
`,O2=`
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying vec3 vHazeKeep;
  varying vec3 vHazeAdd;
  vec3 hazeOver( vec3 colour, vec3 toward, vec3 highAway, vec3 highToward, vec2 sun ) { return colour * vHazeKeep + vHazeAdd; }
#endif
`;function U2(){if(Te.userInstalled)return;Te.userInstalled=!0;const e=Te.lights_fragment_begin,t=e.indexOf("#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )"),a=e.indexOf("#pragma unroll_loop_end",t),o=e.indexOf("#endif",a)+6;Te.lights_fragment_begin=e.slice(0,t)+z2+e.slice(o),Te.shadowmap_pars_fragment+=L2,Te.lights_fragment_begin=Te.lights_fragment_begin.replace("vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );","vec3 irradiance = vec3( 0.0 );"),Te.lights_pars_begin+=`
#define HAS_SUN
${Xc}${e2}`,Te.lights_physical_fragment=Gi(!0)+Te.lights_physical_fragment,Te.lights_lambert_fragment=Gi(!1)+Te.lights_lambert_fragment;const s=Te.lights_fragment_begin.indexOf("#if ( NUM_RECT_AREA_LIGHTS > 0 )"),r=Te.lights_fragment_begin.indexOf("#if defined( RE_IndirectDiffuse )");Te.lights_fragment_begin=Te.lights_fragment_begin.slice(0,s)+`
#if NUM_RECT_AREA_LIGHTS > 3 && defined( RE_Direct )
  if ( rectAreaLights[ 3 ].color.x > 0.0 ) reflectedLight.directDiffuse += lampLight( geometryPosition, geometryNormal, BRDF_Lambert( material.diffuseColor ) );
#endif
`+Te.lights_fragment_begin.slice(r),Te.lights_fragment_maps=Te.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );",""),Te.tonemapping_pars_fragment=Te.tonemapping_pars_fragment.replace("color = ACESOutputMat * color;","color = ACESOutputMat * color; { float most = max( color.r, max( color.g, color.b ) ), least = min( color.r, min( color.g, color.b ) ); color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.26 - .26 * clamp( ( most - least ) / max( most, 1e-3 ), 0.0, 1.0 ) ); color = mix( color, dot( color, vec3( .2126, .7152, .0722 ) ) * vec3( .76, .95, 1.62 ), .42 * smoothstep( 1.25, 1.7, toneMappingExposure ) * ( 1.0 - smoothstep( .03, .3, most ) ) * ( 1.0 - smoothstep( .15, .6, ( color.r - color.b ) / max( most, 1e-3 ) ) ) ); }"),Te.fog_pars_vertex=`
#ifdef USE_FOG
 varying vec3 vHaze;
#endif
`,Te.fog_vertex=`
#ifdef USE_FOG
 vHaze = mvPosition.xyz;
#endif
`,Te.fog_pars_fragment=`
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
    ${Ql}
    // Where the drawn country ends the air closes over it.
    vec3 through = exp( -max( 0.0, thick ) * vec3( .76, .98, 1.32 ) ) * ( 1.0 - smoothstep( 9500.0, 13400.0, d ) );
    float facing = .5 + .5 * dot( normalize( dir.xz + 1e-5 ), normalize( sun + 1e-5 ) );
    facing *= facing;
    vec3 haze = mix( mix( fogColor, toward, facing ), mix( highAway, highToward, facing ), smoothstep( .0, .17, dir.y ) );
    return colour * through + haze * ( 1.0 - through );
  }
#endif
`,Te.fog_fragment="",Te.opaque_fragment+=`
#ifdef USE_FOG
  #if defined( HAS_SUN ) && NUM_DIR_LIGHTS > 0 && NUM_RECT_AREA_LIGHTS > 3
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, ambientLightColor, rectAreaLights[ 0 ].color, rectAreaLights[ 1 ].color, vec2( cos( rectAreaLights[ 3 ].color.z ), sin( rectAreaLights[ 3 ].color.z ) ) );
  #else
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, fogColor, fogColor, fogColor, vec2( 1.0, 0.0 ) );
  #endif
#endif
`}const ns=zt.degToRad,qi=zt.radToDeg,H2=10.2,Ne=(e,t,a)=>{const o=Math.max(0,Math.min(1,(a-e)/(t-e)));return o*o*(3-2*o)},Mt=(e,t,a)=>e.map((o,s)=>o+(t[s]-o)*a),un=[[-90,[.0052,.0082,.0175],[.0165,.0185,.0275],[.0165,.0185,.0275]],[-14,[.006,.0098,.0215],[.0185,.0215,.034],[.034,.03,.037]],[-8,[.008,.019,.054],[.034,.049,.088],[.23,.09,.072]],[-4,[.015,.042,.118],[.104,.105,.17],[.78,.236,.099]],[0,[.028,.077,.205],[.275,.168,.235],[1.47,.33,.105]],[4,[.042,.117,.302],[.38,.259,.34],[1.79,.602,.191]],[10,[.069,.188,.49],[.418,.434,.56],[1.48,.846,.42]],[20,[.103,.274,.62],[.48,.57,.72],[1.02,.92,.78]],[90,[.105,.288,.64],[.48,.59,.75],[.95,.92,.86]]],Yi=[[-5,[1,.42,.18],0],[0,[1,.46,.2],.36],[3,[1,.47,.19],1.85],[8,[1,.61,.32],2.92],[16,[1,.768,.53],3.52],[30,[1,.898,.735],3.76],[40,[1,.94,.824],3.84],[90,[1,.96,.885],3.94]],Ki={colour:[.6,.73,1],strength:.62};function G2(e,{height:t,rain:a,tempC:o},s,r,n=0){const i=Ne(350,3100,t),c=1-Ne(0,24,e),l=1-Ne(-12,-3,e),f=Ne(.8,3.5,a)*(.65+.35*Ne(-5,22,o))*(1-.55*i),d=.7*f+.3*s,h=(1-.21*i+.31*d)*(1+c*(.09+.18*d)),u=1+.12*i-.2*d-.055*c,p=r*(.75+.25*r),g=(1+.2*(1-Ne(4,18,e))+.7*(1-Ne(-9,5,e)))*(1-.13*p*Ne(-2,14,e)-.28*p*l),v=c*Ne(-10,-2,e),m=(1+.95*(1-Ne(0,22,e))+.48*v+3.45*l)*(1-.3*p*l)*(1-(.16+.19*v)*Ne(-3,5,e)*(1-n)+.08*l),x=(1-f)*(.28+.47*i)*(1-n),b=.32*f+(1-.32*f)*n,M=1-.18*f*(1-n)-.91*n;return{density:h,contrast:u,white:p,exposure:g,ambient:m,night:l,cover:b,thin:x,direct:M,extinction:.00165*n*n}}function ws(e,t,a){let o=1;for(;o<e.length-1&&e[o][0]<t;)o++;const s=e[o-1],r=e[o],n=Math.max(0,Math.min(1,(t-s[0])/(r[0]-s[0])));return Array.isArray(s[a])?Mt(s[a],r[a],n):s[a]+(r[a]-s[a])*n}const Vl=e=>{const t=e*365;return 12.15+.85*Ne(60,92,t)*(1-Ne(288,320,t))};function W2(e,t=40,a=Il()){return jl(t,jn(a),ns((e-Vl(a))*15))}function jl(e,t,a){const o=ns(e),s=Math.sin(o)*Math.sin(t)+Math.cos(o)*Math.cos(t)*Math.cos(a),r=Math.asin(s),n=Math.atan2(Math.sin(a),Math.cos(a)*Math.sin(o)-Math.tan(t)*Math.cos(o))+Math.PI;return{elevation:qi(r),azimuth:qi(n)%360}}function Q2(e,t=40,a=Il(),o=de.season.lon){const s=2*Math.PI*(12*a-o/10800),r=2*Math.PI*(a-80/365)+s,n=ns(23.44*Math.sin(r)+5.1*Math.sin(r+.8)),i=ns((e-Vl(a))*15)-s,c=Math.sin(n)*Math.sin(jn(a))+Math.cos(n)*Math.cos(jn(a))*Math.cos(s),l=zt.clamp((1-c)/2,0,1),f=jl(t,n,i);return{...f,lit:l,strength:Math.pow(l,1.55)*Ne(0,14,f.elevation)}}const sr=(e,t)=>{const a=ns(e),o=ns(t);return new V(Math.cos(a)*Math.sin(o),Math.sin(a),-Math.cos(a)*Math.cos(o))};function V2(e){const{data:t,width:a,height:o}=e.image,s=t instanceof Uint16Array,r=(h,u,p)=>{const g=t[(u*a+h)*4+p];return s?go.fromHalfFloat(g):g};let n=-1,i=0,c=0;for(let h=0;h<o/2;h+=2)for(let u=0;u<a;u+=2){const p=r(u,h,0)+r(u,h,1)+r(u,h,2);p>n&&(n=p,i=u,c=h)}const l=(i+.5)/a*Math.PI*2,f=(h,u,p,g)=>{const v=[];for(let x=Math.floor((.5-g/180)*o);x<(.5-p/180)*o;x++)for(let b=0;b<a;b+=3){let M=Math.abs(b/a*Math.PI*2-h);M=Math.min(M,Math.PI*2-M),M<=u&&v.push([r(b,x,0),r(b,x,1),r(b,x,2)].map(y=>Math.min(4,y)))}v.sort((x,b)=>b[2]/(b[0]+.01)-x[2]/(x[0]+.01));const m=v.slice(Math.floor(v.length*.08),Math.ceil(v.length*.6));return[0,1,2].map(x=>m.reduce((b,M)=>b+M[x],0)/Math.max(1,m.length))},d=l+Math.PI>Math.PI*2?l-Math.PI:l+Math.PI;return{elevation:(.5-(c+.5)/o)*Math.PI,columnAzimuth:l,peak:n,toward:f(l,.8,.4,4),away:f(d,1.4,.4,4),highToward:f(l,.8,7,12),highAway:f(d,1.4,7,12)}}function j2(e,t){const{width:a,height:o,data:s}=e.image;if(t.peak<24)return;const r=t.columnAzimuth*a/(2*Math.PI),n=(.5-t.elevation/Math.PI)*o,i=o*.055,c=Math.min(a/2,i*a/(2*o*Math.max(.05,Math.cos(t.elevation)))),{fromHalfFloat:l,toHalfFloat:f}=go;for(let d=Math.max(0,Math.floor(n-i));d<Math.min(o,n+i);d++)for(let h=-Math.floor(c);h<=c;h++){const u=(h/c)**2+((d+.5-n)/i)**2;if(u>=1)continue;const p=(d*a+(Math.floor(r)+h+a)%a)*4,g=l(Math.max(s[p],s[p+1],s[p+2]));if(g<=1.25)continue;const m=1+((1.25+.54*(1-Math.exp(-(g-1.25)/.54)))/g-1)*(1-Ne(.15,1,u));for(let x=p;x<p+3;x++)s[x]=f(l(s[x])*m)}}const q2=`
uniform sampler2D map;uniform float turn,day,night,dusk,white,contrast,cover,thin,lunar;
uniform vec3 sun,moon,zenith,away,toward,lowAway,lowToward,highAway,highToward;
float sHash(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 skyColour(vec3 d){
  float a=atan(d.z,d.x)+turn,up=max(d.y,.004);
  vec2 uv=vec2(fract(a*.15915494+.5),asin(clamp(up,-1.,1.))*.31830989+.5);
  // The measured disc is removed on load. Only the astronomical sun
  // should produce a hot spot, including when it sits below the clouds.
  vec3 p=texture2D(map,uv).rgb;
  // The photograph's blue leans to violet and is thinner than a clear sky's.
  p=max(p+vec3(-.1,.035,.08)*max(0.,p.b-p.r),0.);
  float t=clamp(.5+.5*dot(normalize(d.xz+1e-5),normalize(sun.xz+1e-5)),0.,1.);
  // Where the photograph is white rather than blue there is cloud.
  float cloud=(1.-smoothstep(1.02,1.75,p.b/max(p.r,.01)))*smoothstep(.02,.16,d.y),body=clamp(dot(min(p,vec3(1.6)),vec3(.333)),0.,1.6);
  float rise=pow(clamp(1.-up,0.,1.),3.2),near=t*t;
  vec3 air=mix(zenith,mix(away,toward,near*.95),rise);
  float disc=clamp(dot(d,sun),0.,1.);
  float aureole=pow(disc,90.);
  air+=toward*(aureole*.72+pow(disc,9.)*.19)*dusk;
  // The bright fine edges catch low sunlight before the cloud base.
  float edgeLight=smoothstep(.42,1.36,body);
  vec3 lit=mix(away*.84,toward*1.12,pow(t,1.5))*(.21+.78*body);
  // Cooler self-shadow on thick cloud below the sunlit rim.
  lit=mix(lit,lit*vec3(.53,.59,.85)+zenith*.21,dusk*(1.-edgeLight));
  lit+=toward*edgeLight*dusk*(.19+.72*near);
  vec3 late=mix(air,lit,cloud*.82*contrast*(1.-night*.35));
  vec3 clear=max(vec3(0.),mix(away,p,contrast));
  clear*=mix(vec3(.54,.87,1.1),vec3(1.04,1.026,1.),cloud);
  vec3 c=mix(late,clear,day);
  // Pull isolated cloud back to clear air at altitude. Under an overcast sky the
  // same photographed cloud relief shows through the grey underside.
  c=mix(c,air,thin*cloud*(1.-aureole));
  c=mix(c,away*vec3(.78,.86,.96)*(.58+.28*body+.12*rise),cover);
  // The same air the distance is drawn through (chunks.js), so the country ends in the sky it stands before.
  vec3 haze=mix(mix(lowAway,lowToward,t*t),mix(highAway,highToward,t*t),smoothstep(0.,.17,d.y));
  c=mix(haze,c,smoothstep(-.005,.13,d.y));
  // Scattering falls off with angular separation. The small core belongs
  // only to the visible sky, leaving the sun light to supply speculars.
  float halo=1./(1.+370.*(1.-disc));
  c+=toward*(halo*1.68+aureole*.21)*smoothstep(-.045,.065,sun.y)*(1.-cover);
  // Keep the moon halo in the reflection probe as well. Its sharp highlight
  // comes from the same directional light that casts shadows.
  return c+vec3(.25,.32,.45)*pow(max(0.,dot(d,moon)),900.)*.25*night*lunar;
}`;async function Y2(e,t,{url:a,hour:o=H2,lat:s=40}){const r=await new P2().setDataType(va).loadAsync(a);r.mapping=yc,r.minFilter=r.magFilter=ke,r.generateMipmaps=!1;const n=V2(r),i=n.columnAzimuth-Math.PI;j2(r,n),U2();const c=()=>new V,l={map:{value:r},turn:{value:0},day:{value:1},night:{value:0},dusk:{value:0},white:{value:0},sun:{value:c()},moon:{value:c()},zenith:{value:c()},away:{value:c()},toward:{value:c()},contrast:{value:1},thin:{value:0},cover:{value:0},lunar:{value:0},lowAway:{value:c()},lowToward:{value:c()},highAway:{value:c()},highToward:{value:c()}},f="varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0);gl_Position=p.xyww;}",d=B=>new Oe({side:vo,depthWrite:!1,fog:!1,uniforms:l,vertexShader:f,fragmentShader:q2+B}),h=new $e(new yo(1,48,24),d(`
    varying vec3 vDir;
    void main(){
      vec3 d=normalize(vDir),c=skyColour(d);
      if (night>.02) {
        // Stars sit on a fixed lattice of directions; their size never falls under a pixel, so they hold still.
        vec3 q=d*58.,id=floor(q),f=fract(q)-.5;
        float h=sHash(id),px=max(length(fwidth(q)),1e-4);
        vec3 o=vec3(sHash(id+7.1),sHash(id+13.7),sHash(id+3.3))-.5;
        float r=length(f-o*.6),size=max(.035,px*.75);
        float star=step(.9,h)*(1.-smoothstep(size*.25,size,r))*(.25+.75*fract(h*91.7))*min(1.,.035/px*1.6);
        c+=vec3(.85,.92,1.)*star*.5*night*(1.-cover)*smoothstep(.03,.3,d.y);
        float m=dot(d,moon),edge=max(fwidth(m),1e-6);
        float face=smoothstep(.99992-edge,.99992+edge,m);
        vec3 tangent=(d-moon*m)/.01265;
        vec3 normal=tangent-moon*sqrt(max(0.,1.-dot(tangent,tangent)));
        float sunlit=smoothstep(-.06,.06,dot(normal,sun));
        vec3 rock=vec3(.95,.97,1.)*(.75+.25*sHash(floor(d*900.)));
        c=mix(c,mix(vec3(.007,.009,.014),rock,sunlit),face*night*(1.-cover)*smoothstep(0.,.04,d.y));
      }
      float glow=dot(d,sun),rim=max(fwidth(glow),1e-6);
      c+=toward*15.*smoothstep(.999963-rim,.999963+rim,glow)*smoothstep(-.015,.012,sun.y)*(1.-cover);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`));h.frustumCulled=!1,h.renderOrder=1e3;const u=e.getContext?.(),p=u?.getExtension("WEBGL_debug_renderer_info");if(p&&/Direct3D11/.test(u.getParameter(p.UNMASKED_RENDERER_WEBGL))){const B=h.geometry.attributes.position;h.onAfterRender=()=>{B.updateRanges.length||(B.addUpdateRange(0,B.itemSize),B.needsUpdate=!0)}}t.add(h);const g=new _a,v=new $e(new yo(1,32,16),d(`
    varying vec3 vDir;
    void main(){
      vec3 d=normalize(vDir),c=min(skyColour(vec3(d.x,abs(d.y),d.z)),vec3(6.));
      vec3 ground=mix(away,zenith,.4)*mix(vec3(.34,.35,.29),vec3(.82,.84,.87),white);
      gl_FragColor=vec4(mix(ground,c,smoothstep(-.06,.02,d.y)),1.);
    }`));v.frustumCulled=!1,g.add(v);const m=new Sc(e),x=new Ac,b=new Mc(16777215,1);x.intensity=1,t.add(x,b);let M=null;const y=[];{const{data:B,width:P,height:O}=r.image,w=(S,F,z)=>Math.min(6,go.fromHalfFloat(B[(F*P+S)*4+z]));for(let S=8;S<O;S+=24)for(let F=8;F<P;F+=24)y.push({e:(.5-(S+.5)/O)*Math.PI,a:((F+.5)/P-.5)*Math.PI*2,p:[w(F,S,0),w(F,S,1),w(F,S,2)]})}const C=new Array(9).fill(0),T=new V;let A=0,k,E;function R(B){const P=x.sh.coefficients;for(const L of P)L.set(0,0,0);let O=0;const w=B.sun.x,S=B.sun.z,F=Math.hypot(w,S)||1,z=[.212,.197,.166].map((L,H)=>(L+([.7,.725,.76][H]-L)*A)*(B.day+(1-B.day)*(B.away[H]*.5+B.zenith[H])*.9));for(const L of y){const H=Math.cos(L.e),U=L.a-B.turn;T.set(H*Math.cos(U),Math.sin(L.e),H*Math.sin(U));let W=z;if(L.e>=0){W=L.p.map((X,Ce)=>Math.max(0,B.away[Ce]+(X-B.away[Ce])*B.contrast));const j=Math.max(0,Math.min(1,.5+.5*(Math.cos(U)*w+Math.sin(U)*S)/F)),se=Math.pow(Math.max(0,1-T.y),3.2),Ae=(1-Ne(1.02,1.75,L.p[2]/Math.max(L.p[0],.01)))*Ne(.02,.16,T.y),G=Math.min(1.6,(L.p[0]+L.p[1]+L.p[2])/3);if(W=W.map((X,Ce)=>X*([.54,.87,1.1][Ce]+[.5,.156,-.1][Ce]*Ae)),B.day<1||B.thin*Ae>0){const X=Mt(B.zenith,Mt(B.away,B.toward,j*j*.95),se);if(B.day<1){const Ce=Ne(.42,1.36,G),st=l.dusk.value,le=Mt(B.away.map(yt=>yt*.84),B.toward.map(yt=>yt*1.12),Math.pow(j,1.5)).map((yt,lt)=>{const It=yt*(.21+.78*G);return It+st*(1-Ce)*(It*[-.47,-.41,-.15][lt]+B.zenith[lt]*.21)+B.toward[lt]*Ce*st*(.19+.72*j*j)});W=Mt(Mt(X,le,Ae*.82*B.contrast*(1-B.night*.35)),W,B.day)}W=Mt(W,X,B.thin*Ae*(1-Math.pow(Math.max(0,T.dot(B.sun)),90)))}W=Mt(W,B.away.map((X,Ce)=>X*[.78,.86,.96][Ce]*(.58+.28*G+.12*se)),B.cover)}Dc.getBasisAt(T,C);for(let j=0;j<9;j++)P[j].x+=C[j]*W[0]*H,P[j].y+=C[j]*W[1]*H,P[j].z+=C[j]*W[2]*H;O+=H}for(const L of P)L.multiplyScalar(4*Math.PI/O)}const I={dome:h,info:n,texture:r,probe:x,sun:new V,light:{direction:new V,colour:new Ke,intensity:0},environment:null,hour:o,night:0,exposure:1,ambient:1,setHour(B,P=s){I.hour=de.uHour.value=(B%24+24)%24,s=P;const O=W2(I.hour,s),w=O.elevation,S=Ne(9,25,w),F=Ne(-9,-1,w)*(1-Ne(14,30,w)),z=G2(w,de.season,de.season.thaw,de.uSnow.value,de.weather.cloud),{night:L,contrast:H,thin:U,cover:W}=z;t.fog?.isFogExp2&&(t.fog.density!==E&&(k=t.fog.density),t.fog.density=E=k*z.density+z.extinction);const j=sr(w,O.azimuth),se=Q2(I.hour,s),Ae=sr(se.elevation,se.azimuth),G={sun:j,day:S,night:L,contrast:H,thin:U,cover:W,zenith:ws(un,w,1),away:ws(un,w,2),toward:ws(un,w,3),turn:i-Math.atan2(j.z,j.x)};I.moon=se,l.thin.value=U,l.cover.value=W,l.lunar.value=se.strength*(1-W),l.contrast.value=H,l.turn.value=G.turn,l.day.value=S,l.night.value=L,l.dusk.value=F,l.sun.value.copy(j),l.moon.value.copy(Ae),l.zenith.value.set(...G.zenith),l.away.value.set(...G.away),l.toward.value.set(...G.toward),I.sun.copy(j),I.cloudCover=W;const X=je=>Mt(G.zenith,je,.55),Ce=[Mt(G.away,n.away,S),Mt(G.toward,n.toward,S)],st=[Mt(X(G.away),n.highAway,S),Mt(X(G.toward),n.highToward,S)];for(const je of[Ce,st])je[0]=je[0].map((vt,bs)=>vt*(1+[-.16,.025,.14][bs]*S)),je[1]=je[1].map((vt,bs)=>vt*(1+[.11,.04,-.045][bs]*S));const le=G.away.map((je,vt)=>je*[.78,.86,.96][vt]);for(const je of[Ce,st])for(let vt=0;vt<2;vt++)je[vt]=Mt(je[vt],le,W);l.lowAway.value.set(...Ce[0]),l.lowToward.value.set(...Ce[1]),l.highAway.value.set(...st[0]),l.highToward.value.set(...st[1]),t.fog?.color.setRGB(...Ce[0]),b.color.setRGB(...Ce[1]),hn[3].b=Math.atan2(j.z,j.x),hn[0].setRGB(...st[0]),hn[1].setRGB(...st[1]);const yt=ws(Yi,w,2)*Ne(-3.5,0,w),lt=w>-3.5;I.light.direction.copy(lt?sr(Math.max(w,5),O.azimuth):sr(Math.max(se.elevation,5),se.azimuth)),lt?I.light.colour.setRGB(...ws(Yi,w,1)):I.light.colour.setRGB(...Ki.colour),I.light.intensity=z.direct*(lt?yt:Ki.strength*se.strength*Ne(-3.5,-9,w)),I.night=L,I.exposure=z.exposure,I.ambient=z.ambient,A=l.white.value=z.white,de.uNight.value=1-Ne(-5,4,w),de.uSun.value.copy(I.light.direction),de.uSunColor.value.copy(I.light.colour).multiplyScalar(z.direct*(lt?1:se.strength)),R(G);const It=M;M=m.fromScene(g,0,.1,10),t.environment=I.environment=M.texture,It?.dispose()}};return I.setHour(o,s),I}const Qr={corn:["#3f6a34","#5c8244","#7d9c52"],sorghum:["#607e43","#77944e","#91a961"],soybean:["#436739","#658743","#85a453"],cotton:["#516b3d","#748546","#92a061"],vegetable:["#487654","#70a072","#a2bd82"],vineyard:["#566b35","#74883e","#91a154"],grain:["#928e4b","#b5ab68","#cec17c"],hay:["#948251","#bba26a","#d7be82"]};function K2(e,{a:t,n:a,size:o,random:s}){t.scale(o/256,o/256),a.scale(o/256,o/256);const r=Qr[e],n=()=>r[Math.floor(s()*r.length)];function i(f,d,h,u,p,g,v,m){t.beginPath(),t.moveTo(f,d),t.quadraticCurveTo(h,u,p,g),t.strokeStyle=m,t.lineWidth=v,t.stroke()}function c(f,d,h,u,p,g,v=0){const m=Math.hypot(h,u)||1,x=-u/m*p,b=h/m*p,M=f+h*.52,y=d+u*.52-v;t.beginPath(),t.moveTo(f,d),t.quadraticCurveTo(M+x,y+b,f+h,d+u),t.quadraticCurveTo(M-x,y-b,f,d);const C=t.createLinearGradient(f,d,f+h,d+u);C.addColorStop(0,r[0]),C.addColorStop(.48,g),C.addColorStop(.82,g),C.addColorStop(1,r[2]),t.fillStyle=C,t.fill(),i(f,d,M,y,f+h*.93,d+u*.93,Math.max(.55,p*.068),"#94a067")}function l(f,d,h,u,p,g){t.beginPath(),t.ellipse(f,d,h,u,p,0,Math.PI*2),t.fillStyle=g,t.fill()}if(e==="corn"||e==="sorghum")for(const f of[128]){const d=26+s()*12,h=f+s()*12-6;i(f,259,f-2,130,h,d,2.6,"#5d7a45");for(let u=0;u<8;u++){const p=227-u*23,g=u%2?1:-1,v=(1-u*.065)*(82+s()*42);c(f+(h-f)*(256-p)/256,p,g*v,-9+s()*26,3.8+s()*2.6,n(),21+s()*19)}if(e==="sorghum")for(let u=0;u<64;u++){const p=s(),g=Math.sin(Math.PI*p)**.7*9;l(h+(s()-.5)*g*2,d+23*p,2.3,2.8,0,u%3?"#8c5434":"#a26b3e")}else{i(h,d+16,h-1,d+2,h+1,d-12,1.1,"#8f8a58");for(let u=0;u<9;u++){const p=u%2?1:-1,g=d+10-u*1.1,v=p*(3+s()*7);i(h,g,h+v*.7,g-3,h+v,g-5-s()*8,.8,"#97905f")}}}else if(e==="grain"||e==="hay"){const f=e==="hay";for(let d=0;d<(f?175:70);d++){const h=s()*272-8,u=h+(s()-.5)*(f?120:33),p=f?30+s()*207+Math.abs(u-128)*.25:7+s()*62,g=f?p+24+s()*50:258,v=n();if(i(h,g,h+(u-h)*.4,p+(g-p)*.48,u,p,f?2.6:1.9,v),!f){c(h+(u-h)*.5,155,s()*38-19,-39,2.1,v);for(let m=0;m<6;m++)for(const x of[-1,1])c(u,p+17-m*3.4,x*3.7,-5,1.8,"#cfbd7a"),i(u+x*3,p+12-m*3,u+x*4,p+7-m*3,u+x*4.5,p+3-m*3,.8,v)}}}else{const f=e==="vineyard",d=e==="vegetable";for(let h=0;h<(d?12:22);h++){const u=s()*250,p=u+s()*30-15,g=16+s()*90+(d?Math.abs(p-127)*.22:0);i(u,258,u-15,180,p,g,3,f?"#776344":r[0]);for(let v=0;v<7;v++){const m=v/7,x=p+(u-p)*m,b=g+(242-g)*m,M=v%2?1:-1,y=d?18:f?11:10,C=M*(12+s()*24);if(c(x,b,C,-12-s()*20,y,n(),d?13:2),e==="soybean"&&c(x+C*.45,b-9,C*.72,3,y*.82,n()),e==="cotton"&&s()<.16)for(const T of[-3,0,3])l(x+C*.55+T,b-10-Math.abs(T),3.7,4.5,T*.24,"#e7e3ca")}}}a.drawImage(t.canvas,0,0,256,256),a.globalCompositeOperation="source-in",a.fillStyle="rgb(133,147,161)",a.fillRect(0,0,256,256)}const yi=Object.fromEntries(Object.keys(Qr).map(e=>["crop_"+e,t=>K2(e,t)]));for(const e of Object.keys(Qr))yi["cropMass_"+e]=t=>{const{a,n:o,size:s,random:r}=t,n=Qr[e];a.scale(s/256,s/256);for(let i=0;i<(e==="vineyard"?850:420);i++){const c=r()*280-12,l=13+r()*230,f=Math.abs(l-128)/128;if(r()<f**5*.9)continue;const d=(e==="corn"||e==="sorghum"?18:e==="hay"?23:9)*(1+r());a.beginPath(),a.ellipse(c,l,d,(e==="grain"||e==="hay"?1.2:3.8)*(1+r()),r()*Math.PI,0,Math.PI*2),a.fillStyle=n[i%3],a.fill()}o.drawImage(a.canvas,0,0,s,s),o.globalCompositeOperation="source-in",o.fillStyle="rgb(128,141,158)",o.fillRect(0,0,s,s)};yi.cropLeaf=e=>{const{a:t,n:a,size:o}=e;for(const[s,r,n]of[[t,"#557b39","#8a9b4c"],[a,"rgb(117,128,175)","rgb(140,129,170)"]]){s.scale(o/256,o/256);for(let i=0;i<2;i++){const c=i?1:-1;s.beginPath(),s.moveTo(125,255),s.quadraticCurveTo(127+c*108,140,149,4),s.quadraticCurveTo(132,124,125,255);const l=s.createLinearGradient(115,246,148,9);if(l.addColorStop(0,r),l.addColorStop(.43,i?n:r),l.addColorStop(.73,i?r:n),l.addColorStop(1,n),s.fillStyle=l,s.fill(),s===t)for(let f=0;f<6;f++)s.beginPath(),s.moveTo(125,255),s.quadraticCurveTo(127+c*(13+f*12),141,149,4),s.strokeStyle="rgba(101,126,70,.45)",s.lineWidth=1.1,s.stroke()}}};const is=Math.PI*2,sa=(e,t,a)=>e+(t-e)*a,So=([e,t,a],o=1)=>`rgb(${Math.round(Math.max(0,Math.min(255,e*o)))},${Math.round(Math.max(0,Math.min(255,t*o)))},${Math.round(Math.max(0,Math.min(255,a*o)))})`,La=(e,t,a=230)=>`rgb(${Math.round(128+e*110)},${Math.round(128+t*110)},${a})`,X2={oval:[[0,0],[.12,.42],[.3,.84],[.48,1],[.66,.86],[.84,.45],[1,0]],narrow:[[0,0],[.1,.5],[.28,.95],[.5,1],[.75,.6],[1,0]],birch:[[0,0],[.06,.5],[.22,.95],[.38,1],[.5,.86],[.62,.7],[.8,.36],[1,0]],maple:[[0,0],[.05,.3],[0,.62],[.14,.6],[.16,.98],[.32,.72],[.4,.98],[.5,.66],[.56,.42],[.68,.6],[.76,.34],[.86,.28],[1,0]],oak:[[0,0],[.08,.2],[.18,.5],[.24,.3],[.36,.82],[.44,.46],[.56,1],[.64,.54],[.76,.82],[.86,.42],[.94,.3],[1,0]]};function Z2(e,t,a,o,s){const r=X2[t];if(e.beginPath(),e.moveTo(0,0),t==="maple"||t==="oak")for(const[n,i]of r)e.lineTo(n*a,i*o*s);else{e.moveTo(0,0);for(let n=1;n<r.length-1;n++){const[i,c]=r[n],[l,f]=r[n+1];e.quadraticCurveTo(i*a,c*o*s,(i+l)/2*a,(c+f)/2*o*s)}e.lineTo(a,0)}e.lineTo(0,0),e.closePath()}function ps({a:e,n:t},a,o,s,r,n,i,c,l,f){const d=sa(.6,1.04,f)*(.9+.2*a()),h=(a()-.5)*16,u=[l[0]+h,l[1]+h*.35,l[2]-h*.4],p=.55+.45*a(),g=(a()-.5)*1.5,v=(a()-.5)*1.5,m=i*p;for(const x of[-1,1]){const b=x*Math.sin(r)>0?1.06:.9;for(const[M,y]of[[e,So(u,d*b)],[t,La(g*.6-Math.sin(r)*x*.35,v*.6+Math.cos(r)*x*.35)]])M.save(),M.translate(o,s),M.rotate(r),M.fillStyle=y,Z2(M,c,n,m,x),M.fill(),M.restore()}if(e.save(),e.translate(o,s),e.rotate(r),e.strokeStyle=So([u[0]*1.2+18,u[1]*1.12+14,u[2]*1.1+10],d),e.lineWidth=Math.max(.8,n*.028),e.beginPath(),e.moveTo(0,0),e.lineTo(n*.92,0),n>44)for(const x of[-1,1])for(const b of[.25,.45,.65])e.moveTo(b*n,0),e.lineTo((b+.2)*n,x*m*.6);e.globalAlpha=.32,e.stroke(),e.restore()}function eo({a:e,n:t,w:a},o,s,r,n){for(const[i,c,l]of[[e,So(n),1],[t,La(0,0,30),1],...a?[[a,"#fff",1]]:[]]){i.strokeStyle=c,i.lineCap="round";for(let f=1;f<o.length;f++)i.lineWidth=sa(s,r,f/o.length)*l,i.beginPath(),i.moveTo(...o[f-1]),i.lineTo(...o[f]),i.stroke()}}function Eo({shape:e,length:t,width:a,colour:o,shoots:s=7,per:r=6,wood:n=[92,78,58],spread:i=1}){return c=>{const{size:l,random:f}=c,d=l/512,h=[],u=[];for(let m=0;m<=8;m++)u.push([l*.5+Math.sin(m*.9)*7*d,l*(.985-m*.07)]);const p=[[u,6*d,2.4*d]];for(let m=0;m<s;m++){const x=.12+.86*m/(s-1),b=u[Math.min(8,Math.round(x*8))],M=m%2?1:-1,y=-Math.PI/2+M*(1.25-.75*x)*i+(f()-.5)*.25,C=l*(.43-.1*x)*(.85+.25*f()),T=[];for(let A=0;A<=4;A++)T.push([b[0]+Math.cos(y+M*A*.04)*C*A/4,b[1]+Math.sin(y)*C*A/4+A*A*1.2*d]);p.push([T,3*d,1.2*d]);for(let A=0;A<r;A++){const k=(A+.7)/r,E=T[Math.min(4,Math.round(k*4))],R=y+(A%2?1:-1)*(.5+.6*f())*(1-k*.6);h.push([E[0]+(f()-.5)*14*d,E[1]+(f()-.5)*14*d,R])}}for(let m=0;m<4;m++)h.push([u[8][0],u[8][1]+m*10*d,-Math.PI/2+(m-1.5)*.5]);h.sort(()=>f()-.5);const g=Math.floor(h.length*.4),v=(m,x)=>ps(c,f,m[0],m[1],m[2],t*d*(.75+.4*f()),a*d*(.8+.35*f()),e,o,x);h.slice(0,g).forEach(m=>v([m[0],m[1],m[2]+(f()-.5)*.8],.15+.35*f()));for(const[m,x,b]of p)eo(c,m,x,b,n);h.slice(g).forEach((m,x)=>v(m,.5+.5*x/(h.length-g)))}}function ao({shape:e,length:t,width:a,colour:o,count:s=170,fill:r=.8}){return n=>{const{size:i,random:c}=n,l=i/512,f=[];for(let d=0;d<7;d++){const h=d/7*is+c()*.5,u=i*(.2+.07*c());f.push([i*.5+Math.cos(h)*u,i*.5+Math.sin(h)*u*.92,i*(.17+.05*c())])}f.push([i*.5,i*.5,i*.2]);for(let d=0;d<s;d++){const h=d/s,[u,p,g]=f[Math.floor(c()*f.length)],v=c()*is,m=g*Math.sqrt(c())*(h<.4?r:1.04),x=u+Math.cos(v)*m,b=p+Math.sin(v)*m,M=Math.atan2(b-i*.52,x-i*.5);ps(n,c,x,b,M+(c()-.5)*1.9,t*l*(.7+.5*c()),a*l*(.75+.45*c()),e,o,h**1.2)}if(n.w)for(const[d,h,u]of f)ql(n.w,c,i*.5,i*.99,d+(c()-.5)*u,h-u*.5,7*l,3)}}function ql(e,t,a,o,s,r,n,i){const c=(a+s)/2+(t()-.5)*Math.abs(r-o)*.25,l=(o+r)/2;if(e.strokeStyle="#fff",e.lineCap="round",e.lineWidth=Math.max(1,n),e.beginPath(),e.moveTo(a,o),e.quadraticCurveTo(c,l,s,r),e.stroke(),!!i)for(let f=0;f<3;f++){const d=.45+.5*t(),h=a+(s-a)*d,u=o+(r-o)*d,p=Math.atan2(r-o,s-a)+(f-1)*.7+(t()-.5)*.4,g=Math.hypot(s-a,r-o)*(.35+.25*t());ql(e,t,h,u,h+Math.cos(p)*g,u+Math.sin(p)*g,n*.6,i-1)}}function rr({a:e,n:t},a,o,s,r,n,i,c,l,f,d){for(let h=0;h<i;h++){const u=h/i,p=o+Math.cos(r)*n*u,g=s+Math.sin(r)*n*u,v=h%2?1:-1,m=r+v*(.55+.45*a()),x=c*(.75+.4*a())*(1-.35*u),b=sa(.62,1.08,f)*(.82+.34*a());for(const[M,y]of[[e,So(l,b)],[t,La(Math.cos(m)*.5+(a()-.5)*.5,Math.sin(m)*.5+(a()-.5)*.5,150)]])M.strokeStyle=y,M.lineWidth=d,M.lineCap="round",M.beginPath(),M.moveTo(p,g),M.lineTo(p+Math.cos(m)*x,g+Math.sin(m)*x),M.stroke()}}function nr({colour:e,reach:t,width:a,pairs:o=13,angle:s=.95,wood:r=[84,66,50],density:n=1,droop:i=.1}){return c=>{const{size:l,random:f}=c,d=l/512,h=[];for(let u=0;u<=10;u++)h.push([l*.5+Math.sin(u*.7)*4*d,l*(.99-u*.094)]);for(const u of[0,1]){for(let p=0;p<o;p++)for(const g of[-1,1]){if(u===0&&f()<.35)continue;const v=(p+.4+.4*f())/o,m=h[Math.min(10,Math.floor(v*10))],x=sa(l*.97,l*.1,v),b=l*.47*Math.min(1,(1-v)*1.25+.1)*(.85+.25*f())*(v<.12?.75:1),M=-Math.PI/2+g*(s+(f()-.5)*.25-.25*v),y=[m[0]+Math.cos(M)*b*.5,x+Math.sin(M)*b*.5],C=M+g*i;u&&eo(c,[[m[0],x],y],2.2*d,1.2*d,r),rr(c,f,m[0],x,M,b*.55,Math.round(b*.2/d*n),t*d,e,u?.5+.5*f():.1+.2*f(),a*d),rr(c,f,y[0],y[1],C,b*.5,Math.round(b*.2/d*n),t*d*.95,e,u?.6+.4*f():.15,a*d);for(const T of[-1,1])rr(c,f,y[0],y[1],C+T*.7,b*.3,Math.round(b*.1/d*n),t*d*.85,e,u?.5+.5*f():.2,a*d)}u||eo(c,h,5*d,2*d,r)}rr(c,f,h[8][0],h[8][1],-Math.PI/2,l*.17,34,t*d,e,.9,a*d)}}function Xi({colour:e,count:t,radius:a,width:o,reach:s}){return r=>{const{size:n,random:i}=r,c=n/512,l=[];for(let f=0;f<t;f++){const d=-Math.PI/2+(i()-.5)*is*.94,h=n*(.06+.34*Math.sqrt(i()));l.push([n*.5+Math.cos(d)*h,n*.54+Math.sin(d)*h*.98])}for(const[f,d]of l)eo(r,[[n*.5,n*.97],[sa(n*.5,f,.5),sa(n*.8,d,.6)],[f,d]],4*c,1.8*c,[96,72,52]);l.forEach(([f,d],h)=>{const u=h/t;for(let p=0;p<s;p++){const g=p/s*is+i()*.4,v=a*c*(.6+.45*i()),m=(i()-.5)*.3,x=sa(.62,1.06,u)*(.85+.3*i());for(const[b,M]of[[r.a,So(e,x)],[r.n,La(Math.cos(g)*.75,Math.sin(g)*.75,150)]])b.strokeStyle=M,b.lineWidth=o*c,b.lineCap="round",b.beginPath(),b.moveTo(f,d),b.quadraticCurveTo(f+Math.cos(g)*v*.6,d+Math.sin(g)*v*.6,f+Math.cos(g+m)*v,d+Math.sin(g+m)*v),b.stroke()}})}}function Zi({colour:e,fronds:t,leaflets:a,length:o,width:s,spread:r=1.5,wood:n=[96,88,58]}){return i=>{const{size:c,random:l}=i,f=c/512;for(let d=0;d<t;d++){const h=d/t,u=-Math.PI/2+(l()-.5)*2*r,p=c*(.3+.16*l()),g=c*.5+(l()-.5)*c*.3*Math.min(1,r),v=c*(.93-.36*l()),m=(l()-.5)*.6,x=b=>[g+Math.cos(u+m*b)*p*b,v+Math.sin(u+m*b)*p*b];eo(i,[[c*.5,c*.97],[g,v]],3*f,1.6*f,n),eo(i,[x(0),x(.35),x(.7),x(1)],2*f,1*f,n);for(let b=0;b<a;b++)for(const M of[-1,1]){const y=.12+.88*b/a,[C,T]=x(y);ps(i,l,C,T,u+m*y+M*1.1,o*f*(1-.35*y),s*f,"narrow",e,.3+.7*h)}}}}function J2(e){const{size:t,random:a}=e,o=t/512,s=[86,108,58];for(const r of[0,1])for(let n=0;n<54;n++)for(const i of[-1,1]){const c=(n+a()*.6)/54,l=t*(.97-.93*c),f=t*.46*Math.sin(Math.PI*Math.min(1,.2+c*.78))**.7*(.9+.15*a()),d=-Math.PI/2+i*(1.15-.5*c+(a()-.5)*.14);ps(e,a,t*.5,l,d,f,6.6*o,"narrow",s,r?.6+.4*a():.2)}eo(e,[[t*.5,t],[t*.5,t*.5],[t*.5,t*.05]],7*o,2*o,[142,146,86])}function _2(e){const{size:t,random:a}=e,o=t/512,s=t*.5,r=t*.62;eo(e,[[s,t],[s,r]],9*o,7*o,[132,140,78]);for(let n=0;n<46;n++){const i=n/45,c=-Math.PI/2+(i-.5)*4.6,l=t*(.36+.09*Math.cos((i-.5)*3))*(.92+.12*a());ps(e,a,s,r,c,l,11*o,"narrow",[94,114,68],n%2?.95:.6)}}function $2(e){const{size:t,random:a}=e,o=t/512;for(let s=0;s<120;s++){const r=t*(.5+(a()-.5)*.34),n=-Math.PI/2+(r/t-.5)*2.6+(a()-.5)*.5,i=t*(.5+.4*a()),c=sa(.6,1.1,s/120);for(const[l,f]of[[e.a,So([134,134,76],c*(.85+.3*a()))],[e.n,La(Math.cos(n)*.6,-.3,200)]])l.strokeStyle=f,l.lineWidth=(2.4+1.6*a())*o,l.lineCap="round",l.beginPath(),l.moveTo(r,t*.995),l.quadraticCurveTo(r+Math.cos(n)*i*.45,t-i*.62,r+Math.cos(n)*i*.95,t*.99+Math.sin(n)*i),l.stroke()}}function ef(e){const{size:t,random:a}=e,o=t/512;for(let r=0;r<70;r++)ps(e,a,t*(.5+(a()-.5)*.5),t*(.95-.4*a()),-Math.PI/2+(a()-.5)*2,60*o,12*o,"oval",[84,112,50],r/70);const s=[[206,92,104],[222,188,84],[226,222,214],[162,110,178]];for(let r=0;r<44;r++){const n=t*(.5+(a()-.5)*.74),i=t*(.12+.55*a()),c=s[Math.floor(a()*4)],l=(15+9*a())*o;for(let f=0;f<6;f++){const d=f/6*is;for(const[h,u]of[[e.a,So(c,.85+.25*a())],[e.n,La(Math.cos(d)*.4,Math.sin(d)*.4,190)]])h.fillStyle=u,h.beginPath(),h.ellipse(n+Math.cos(d)*l*.6,i+Math.sin(d)*l*.6,l*.55,l*.34,d,0,is),h.fill()}}}function tf(e){const{a:t,n:a,size:o}=e,s=t.createLinearGradient(o*.2,0,o*.8,0);s.addColorStop(0,"rgb(96,120,96)"),s.addColorStop(.5,"rgb(142,164,134)"),s.addColorStop(1,"rgb(90,112,92)");const r=a.createLinearGradient(o*.2,0,o*.8,0);r.addColorStop(0,La(-.8,0,60)),r.addColorStop(.5,La(0,0,60)),r.addColorStop(1,La(.8,0,60));for(const[n,i]of[[t,s],[a,r]])n.fillStyle=i,n.beginPath(),n.moveTo(o*.3,o),n.quadraticCurveTo(o*.1,o*.5,o*.5,o*.01),n.quadraticCurveTo(o*.9,o*.5,o*.7,o),n.fill();t.strokeStyle="rgb(112,104,70)",t.lineWidth=o*.012,t.beginPath(),t.moveTo(o*.3,o),t.quadraticCurveTo(o*.1,o*.5,o*.5,o*.01),t.quadraticCurveTo(o*.9,o*.5,o*.7,o),t.stroke()}function Qt(e,t){const a=new Float32Array(t*t).map(()=>e()),o=(s,r)=>a[(r%t+t)%t*t+(s%t+t)%t];return(s,r)=>{const n=Math.floor(s),i=Math.floor(r),c=s-n,l=r-i,f=c*c*(3-2*c),d=l*l*(3-2*l);return sa(sa(o(n,i),o(n+1,i),f),sa(o(n,i+1),o(n+1,i+1),f),d)}}function gs(e,t,a){const{a:o,n:s,size:r}=e,n=o.createImageData(r,r),i=s.createImageData(r,r),c=new Float32Array(r*r);for(let l=0;l<r;l++)for(let f=0;f<r;f++)c[l*r+f]=t(f/r,l/r);for(let l=0;l<r;l++)for(let f=0;f<r;f++){const d=l*r+f,h=d*4,u=c[d],p=(c[l*r+(f+1)%r]-c[l*r+(f+r-1)%r])*r/90,g=(c[(l+1)%r*r+f]-c[(l+r-1)%r*r+f])*r/90,v=a(u,f/r,l/r);n.data.set([v[0],v[1],v[2],255],h),i.data.set([128-Math.max(-1,Math.min(1,p))*100,128-Math.max(-1,Math.min(1,g))*100,0,255],h)}o.putImageData(n,0,0),s.putImageData(i,0,0)}function af(e){const{a:t,n:a,size:o,random:s,bark:r,barkNormal:n}=e;if(r&&n){t.drawImage(r,0,0,o,o),a.drawImage(n,0,0,o,o),a.globalCompositeOperation="multiply",a.fillStyle="rgb(255,255,0)",a.fillRect(0,0,o,o),a.globalCompositeOperation="source-over";return}const i=Qt(s,16),c=Qt(s,64);gs(e,(l,f)=>.6*Math.abs(i(l*16,f*4)-.5)*2+.4*c(l*64,f*32),l=>[78+l*70,68+l*62,56+l*52])}function of(e){const t=Qt(e.random,16),a=Qt(e.random,64),o=Qt(e.random,32);gs(e,(s,r)=>a(s*64,r*64)*.2+(t(s*4,r*64)>.8?0:.5),(s,r,n)=>{const i=o(r*8,n*32)*.6+t(r*4,n*64)*.4,c=i>.64?.3:i>.58?.7:1,l=t(r*4+3,n*4),f=(.78+.2*a(r*64,n*64))*c*(.74+.34*l);return[184*f,173*f,156*f-10*l]})}function sf(e){const t=Qt(e.random,16),a=Qt(e.random,64);gs(e,(o,s)=>.5*t(o*16,s*8)+.3*a(o*64,s*64),(o,s,r)=>{const n=t(s*8,r*4);return[96+n*38-o*34,89+n*32-o*32,78+n*24-o*28]})}function rf(e){const t=Qt(e.random,32);gs(e,(a,o)=>{const s=(o*14+t(a*8,o*8)*.35)%1;return Math.min(1,s*1.6)*.6+t(a*32,o*32)*.4},a=>[92+a*62,82+a*54,68+a*46])}function nf(e){const t=Qt(e.random,16),a=Qt(e.random,64);gs(e,(o,s)=>{const r=Math.abs(t(o*16+t(o*8,s*4)*1.4,s*5.333)-.5)*2;return Math.min(1,r*2.4)*.75+a(o*64,s*64)*.25},o=>[72+o*66,60+o*50,50+o*42])}function lf(e){const t=Qt(e.random,16),a=Qt(e.random,64);gs(e,(o,s)=>t(o*16,s*16)*.6+a(o*64,s*64)*.4,o=>{const s=150+o*80;return[s,s,s]})}const qe={maple:[90,114,56],oak:[86,106,56],oval:[88,112,58],fine:[100,122,60],birch:[104,126,62],narrow:[100,120,82],spruce:[78,106,72],pine:[92,116,68],cedar:[80,108,56],pinnate:[116,134,74],shrub:[84,114,50]},cf={...yi,twigMaple:Eo({shape:"maple",length:40,width:23,colour:qe.maple,shoots:13,per:13}),twigOak:Eo({shape:"oak",length:40,width:17,colour:qe.oak,shoots:13,per:14}),twigOval:Eo({shape:"oval",length:36,width:14,colour:qe.oval,shoots:13,per:14}),twigFine:Eo({shape:"oval",length:32,width:10,colour:qe.fine,shoots:13,per:15}),twigBirch:Eo({shape:"birch",length:36,width:17,colour:qe.birch,shoots:12,per:13,wood:[84,62,48]}),twigNarrow:Eo({shape:"narrow",length:98,width:9,colour:qe.narrow,shoots:9,per:8,spread:.9}),twigSpruce:nr({colour:qe.spruce,reach:19,width:2.5,pairs:15,angle:.92}),twigPine:Xi({colour:qe.pine,count:26,radius:66,width:2.1,reach:60}),twigCedar:nr({colour:qe.cedar,reach:13,width:4,pairs:16,angle:.74,droop:-.15,wood:[88,74,52],density:1.15}),frond:J2,fan:_2,twigPinnate:Zi({colour:qe.pinnate,fronds:24,leaflets:15,length:24,width:5}),clumpMaple:ao({shape:"maple",length:28,width:16,colour:qe.maple,count:780}),clumpOak:ao({shape:"oak",length:29,width:13,colour:qe.oak,count:860}),clumpOval:ao({shape:"oval",length:26,width:10,colour:qe.oval,count:900}),clumpFine:ao({shape:"oval",length:28,width:8.5,colour:qe.fine,count:620}),clumpBirch:ao({shape:"birch",length:23,width:11,colour:qe.birch,count:900}),clumpNarrow:ao({shape:"narrow",length:60,width:6,colour:qe.narrow,count:430}),clumpSpruce:nr({colour:qe.spruce,reach:24,width:3.6,pairs:13,angle:.85,density:1.1}),clumpPine:Xi({colour:qe.pine,count:76,radius:44,width:2.4,reach:46}),clumpCedar:nr({colour:qe.cedar,reach:18,width:5,pairs:14,angle:.7,droop:-.15,wood:[88,74,52],density:1.15}),clumpPinnate:Zi({colour:qe.pinnate,fronds:52,leaflets:13,length:24,width:5.5,spread:2.6}),shrub:ao({shape:"oval",length:30,width:11,colour:qe.shrub,count:560,fill:.95}),grass:$2,flower:ef,blade:tf,barkRough:af,barkBirch:of,barkSmooth:sf,barkPalm:rf,barkPine:nf,solid:lf},ff=e=>Math.log2(e)+1;function Ji(e,t){const a=t/2,o=new Uint8ClampedArray(a*a*4);for(let s=0;s<a;s++)for(let r=0;r<a;r++){let n=0,i=0,c=0,l=0,f=0,d=0,h=0;for(let p=0;p<4;p++){const g=((s*2+(p>>1))*t+r*2+(p&1))*4,v=e[g+3];n+=e[g]*v,i+=e[g+1]*v,c+=e[g+2]*v,l+=v,f+=e[g],d+=e[g+1],h+=e[g+2]}const u=(s*a+r)*4;l>0?(o[u]=n/l,o[u+1]=i/l,o[u+2]=c/l):(o[u]=f/4,o[u+1]=d/4,o[u+2]=h/4),o[u+3]=l/4}return o}function df(e,t){const a=t/2,o=new Uint8ClampedArray(a*a);for(let s=0;s<a;s++)for(let r=0;r<a;r++){const n=s*2*t+r*2;o[s*a+r]=(e[n]+e[n+1]+e[n+t]+e[n+t+1])/4}return o}function Yl(e,t){let a=0;for(let o=3;o<e.length;o+=4)e[o]*t>=127.5&&a++;return a/(e.length/4)}function hf(e,t){let a=.25,o=8;for(let n=0;n<12;n++){const i=(a+o)/2;Yl(e,i)<t?a=i:o=i}const s=new Uint8ClampedArray(e),r=(a+o)/2;for(let n=3;n<s.length;n+=4)s[n]=e[n]*r;return s}function _i(e,t,a){const o=ff(e),s=[];for(let n=0;n<o;n++){const i=e>>n;s.push({data:new Uint8Array(i*i*4*t),width:i,height:i,depth:t})}const r=new Cc(s,e,e,t,ea,oa);return r.colorSpace=a?_e:Zs,r.minFilter=os,r.magFilter=ke,r.wrapS=r.wrapT=Fs,r.generateMipmaps=!1,r.anisotropy=1,{texture:r,mips:s}}function $i(e,t){let a=0,o=0,s=0,r=0;for(let i=0;i<e.length;i+=4)e[i+3]>200&&(a+=e[i],o+=e[i+1],s+=e[i+2],r++);const n=r?[a/r,o/r,s/r]:t;for(let i=0;i<e.length;i+=4)e[i+3]<24&&(e[i]=n[0],e[i+1]=n[1],e[i+2]=n[2]);return n}async function e0(e){try{const t=await fetch(e);return t.ok?await createImageBitmap(await t.blob()):null}catch{return null}}async function uf({size:e=512,base:t="assets/vegetation/"}={}){const a=e/2,o=Qi.length,s=_i(e,o,!0),r=_i(a,o,!1),n=()=>new OffscreenCanvas(e,e).getContext("2d",{willReadFrequently:!0}),i=new OffscreenCanvas(a,a).getContext("2d",{willReadFrequently:!0}),[c,l]=await Promise.all([e0(t+"bark-color.jpg"),e0(t+"bark-normal.jpg")]),f={},d=n();return Qi.forEach((h,u)=>{const p=n(),g=n(),v=d;v.clearRect(0,0,e,e),cf[h]({a:p,n:g,w:v,size:e,random:gt(u*7919+13),bark:c,barkNormal:l});const m=l2.has(h);let x=p.getImageData(0,0,e,e).data;f[h]=$i(x,[90,110,60]);const b=m?1:Yl(x,1);for(let C=0;C<s.mips.length;C++){const T=e>>C,A=C&&!m?hf(x,b):x;s.mips[C].data.set(A,u*T*T*4),T>1&&(x=Ji(x,T))}i.globalCompositeOperation="copy",i.drawImage(g.canvas,0,0,a,a);let M=i.getImageData(0,0,a,a).data;$i(M,[128,128,160]),i.drawImage(v.canvas,0,0,a,a);let y=i.getImageData(0,0,a,a).data.filter((C,T)=>T%4===3);for(let C=0;C<M.length;C+=4)M[C+3]=255;for(let C=0;C<r.mips.length;C++){const T=a>>C,A=M.slice();for(let k=0;k<T*T;k++)A[k*4+3]=m?255:y[k];r.mips[C].data.set(A,u*T*T*4),T>1&&(M=Ji(M,T),y=df(y,T))}}),s.texture.needsUpdate=r.texture.needsUpdate=!0,{albedo:s.texture,surface:r.texture,means:f}}const Ai=12,$s=`
attribute vec4 iPlace;
attribute vec4 iScale;
attribute vec4 iTint;
`,Kl=`
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uSize;
float vegStretch(float scaleY) {return clamp(uSize.x*scaleY/uSize.y,.5,1.3);}
vec2 vegFade(float d) {
  return vec2(uRange.y>0.?smoothstep(uRange.x,uRange.y,d):1.,uRange.w>0.?1.-smoothstep(uRange.z,uRange.w,d):1.);
}
`,Xl=`
attribute vec4 vegRoot;
attribute float vegRank;
uniform vec4 uDetail;
float vegKeep(float d) {return uDetail.x>0.?clamp(pow(uDetail.x/max(d,uDetail.x),uDetail.y),uDetail.w,1.):1.;}
float vegGrown(vec2 fade,float keep,float scaleY,float limb,float leaf) {
  float k=keep*1.28,s=smoothstep(0.,1.,(k-vegRank)/(k*.22+.002));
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
`,ls=`
uniform float uAutumn;
uniform float uLeaf;
uniform float uBloom;
vec2 vegSeason(float code,float height) {
  float c=floor(code),r=fract(code);
  if (c<.5) return vec2(1.,0.);
  // Exposed tall crowns turn earlier. Preserve the summer and winter
  // endpoints across the colour, depth and shadow passes.
  float exposure=smoothstep(6.,22.,height)-.5;
  float late=c==4.?.19:c==6.?-.13:c==2.?-.09:c==7.?.1:c==3.?.05:0.;
  float lag=clamp(.16+r*.28+late-exposure*.12,0.,.68);
  float turned=smoothstep(lag*.75,.64+lag*.52,uAutumn);
  float shed=clamp(.12+r*.22-late*.48+exposure*.09,0.,.43);
  float leaf=clamp((uLeaf-shed)/.57,0.,1.);
  // Some oaks hold their dead leaves all winter; desert leaflets drop only half.
  if (c==4. && r>.72) leaf=max(leaf,.6*smoothstep(.6,1.,uAutumn));
  if (c==7.) leaf=max(leaf,.45);
  // Pears, cherries and crabapples flower on bare wood before they leaf.
  if (c==5. || c==6.) leaf=max(leaf,uBloom*.85);
  return vec2(leaf,turned);
}
// Needles show beneath snowy boughs. Thin bare sprays hold a dusting,
// with bark visible even when the open ground is completely white.
float vegSnowRetention(float code,float ao,float up) {
  float openSky=smoothstep(.32,.94,ao)*smoothstep(.0,.72,up);
  return code<1.?mix(.24,.86,openSky):mix(.18,.62,openSky);
}
`,Zl=`
float vegShedHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegShedNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(vegShedHash(i),vegShedHash(i+vec2(1.,0.)),f.x),mix(vegShedHash(i+vec2(0.,1.)),vegShedHash(i+1.),f.x),f.y);}
vec2 vegShed(float leafCover,float twigs,float twigW,vec2 uv,float on,float card) {
  if (on>=.999) return vec2(leafCover,0.);
  float n=vegShedNoise(uv*4.+card*37.),kept=smoothstep(n-.08,n+.08,on*1.16-.08);
  // Twigs thinner than a pixel are a haze: their share of it, not a cut.
  return vec2(leafCover*kept,mix(clamp((twigs-.42)/max(twigW,.04)+.5,0.,1.),twigs*.8,smoothstep(.15,.5,twigW))*(1.-kept));
}
`,Jl=`
vec3 vegTurn(vec3 leafy,float code,vec2 s,float patchy,float ao) {
  float c=floor(code),r=fract(code);
  // Not turned, in full leaf, no blossom: every step below gives back the leaf as it is.
  if (c<.5 || s.y<=0. && s.x>=.9 && uBloom<=0.) return leafy;
  float flush=clamp(.65*patchy+.95*(ao-.68),-1.,1.);
  float gold=clamp(r-.28*flush,0.,1.);
  vec3 hue=c<1.5?mix(vec3(.88,.32,.045),vec3(.68,.095,.035),r):c<2.5?vec3(.72,.07,.03):c<3.5?mix(vec3(.75,.39,.045),vec3(.61,.54,.105),gold)
    :c<4.5?mix(vec3(.46,.2,.06),vec3(.33,.15,.05),r):c<5.5?mix(vec3(.58,.07,.07),vec3(.38,.05,.13),r):c<6.5?vec3(.8,.42,.05):vec3(.5,.5,.13);
  hue=mix(hue,vec3(.3,.17,.06),(1.-s.x)*.45);
  float light=dot(leafy,vec3(.2126,.7152,.0722))*3.05*(1.+flush*.15);
  // Not all at once inside one crown: the outer, sunnier leaves first.
  vec3 turned=mix(leafy,hue*light,smoothstep(.18,.82,s.y+flush*.17));
  turned=mix(turned*mix(vec3(1.22,1.16,.72),vec3(1.),smoothstep(.2,.9,s.x)),turned,step(.05,uAutumn));
  if ((c==5. || c==6.) && uBloom>0.) turned=mix(turned,(c==6.?vec3(.78,.46,.56):vec3(.8,.8,.74))*(.72+.27*flush),uBloom*smoothstep(-.2,.5,flush+.3));
  return turned;
}
`,_l=`
float vegCover(float a,vec2 uv,float square) {
  vec2 x=dFdx(uv),y=dFdy(uv);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  float cut=.5+square*.7*smoothstep(.78,.36,turned);
  return clamp((a-cut)/max(fwidth(a),.02)+.5,0.,1.);
}
`,$l=`
uniform vec3 uSky[6];
vec3 vegSky(vec3 n) {
  vec3 q=n*n;
  return q.x*(n.x<0.?uSky[1]:uSky[0])+q.y*(n.y<0.?uSky[3]:uSky[2])+q.z*(n.z<0.?uSky[5]:uSky[4]);
}
`,e1=`
vec3 vegThrough=vec3(0.);
const vec3 vegFilter=vec3(1.34,1.16,.58);
float vegAo=1.;
float vegLeaf=0.;
vec3 vegIrradiance=vec3(0.);
uniform vec3 uMinAmbient;
uniform float uNight;
void RE_Direct_Veg(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
    const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight) {
  float nl=dot(geometryNormal,directLight.direction);
  float lit=mix(saturate(nl),pow2(saturate((nl+.3)/1.3))*.86+.14*saturate(nl),vegLeaf);
  // The outer leaves transmit a low sun. Several layers inside the crown
  // absorb it. Keep the waxy grazing reflection broad and in the shadow test.
  float toward=saturate(dot(geometryViewDir,-directLight.direction));
  float thin=vegAo*vegAo;
  float back=thin*saturate(.5-.65*nl)*(.17+.83*pow3(toward));
  float rim=1.-abs(dot(geometryNormal,geometryViewDir));
  float sheen=.08*min(.2,vegThrough.g)*thin*lit*rim*rim;
  vec3 light=material.diffuseColor*(lit*(.1+.9*vegAo))+vegThrough*back;
  reflectedLight.directDiffuse+=directLight.color*RECIPROCAL_PI*(light+sheen);
}
void RE_IndirectDiffuse_Veg(const in vec3 irradiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
    const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight) {
  // By day the crown's own sky (bent normals) adds to the probe's; by night that is a second sky the ground beside it has not got, and grass and
  // shrubs would glow in the dark: then the crown's own alone.
  vec3 sky=max(mix((irradiance+vegIrradiance)*1.15,vegIrradiance*1.05,uNight),uMinAmbient)*(.3+.7*vegAo);
  // Sunlight scattered from leaf to leaf reaches shaded crowns too: a shadow map alone makes them black.
#if NUM_DIR_LIGHTS > 0
  // Normals in the light loop are in view space. Use world up even when the camera pitches.
  float up=dot(geometryNormal,viewMatrix[1].xyz);
  sky+=directionalLights[0].color*mix(.3,1.,vegLeaf)*(.03+.14*vegAo)*(.7+.3*up);
#endif
  reflectedLight.indirectDiffuse+=sky*BRDF_Lambert(material.diffuseColor+vegThrough*(.21*vegAo));
}
#undef RE_Direct
#undef RE_IndirectDiffuse
#define RE_Direct RE_Direct_Veg
#define RE_IndirectDiffuse RE_IndirectDiffuse_Veg
`,t1=`
vec3 vegColour(vec3 texel,vec3 tint,float leaf,float ao,float patchy) {
  // Cooler sheltered clusters and warmer growing tips, on the same scale in the atlas.
  vec3 leafy=texel*tint*mix(vec3(.77,.89,1.12),vec3(1.12,1.045,.89),ao)*(1.+patchy*vec3(.13,.045,-.065));
  // Summer leaves in full sun read darker and greyer than their scans.
  leafy=mix(vec3(dot(leafy,vec3(.2126,.7152,.0722))),leafy,.86)*vec3(.7,.69,.72);
  return mix(texel*mix(vec3(1.),tint,.15)*vec3(.66,.63,.6),leafy,leaf);
}
`;function pf(){const e=[[.8,.85,.9],[.8,.85,.9],[1.3,1.45,1.7],[.35,.36,.3],[.8,.85,.9],[.8,.85,.9]];return{uEye:{value:new V},uTime:{value:0},uWind:{value:new ee(.8,.45)},uSun:{value:new V(.5,.7,.4).normalize()},uMinAmbient:{value:new V(.16,.18,.2)},uAutumn:de.uAutumn,uLeaf:de.uLeaf,uBloom:de.uBloom,uDormant:de.uDormant,uNight:de.uNight,uHorizon:{value:new ee(520,640)},uFarLimit:{value:new ee(2500,3e3)},uSky:{value:e.map(t=>new V(...t))}}}const a1={alphaToCoverage:!0},ya=(e,t)=>{for(const[a,o]of Object.entries(t)){if(!e.includes(a))throw new Error(`vegetation shader: ${a} not found`);e=e.replace(a,()=>o)}return e},o1=`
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
`,Mi=`mat2 vegTurn=mat2(cos(iPlace.w),-sin(iPlace.w),sin(iPlace.w),cos(iPlace.w));
`,s1=`
float vegD=distance(uEye,iPlace.xyz)/vegStretch(iScale.y);
float vegCalm=uAnimate*(1.-smoothstep(uSize.y*3.5,uSize.y*6.,vegD));
vec2 vegF=vegFade(vegD);
float vegLeafy=step(.5,vegData.w)*step(.9,vegRoot.w);
vSeason=vec4(vegSeason(iTint.w,uSize.x*iScale.y),iTint.w,fract(sin(dot(vegRoot.xyz,vec3(7.13,3.31,5.77)))*4375.5453));
float vegFraction=vegKeep(vegD);
float vegG=vegGrown(vegF,vegFraction,iScale.y,iScale.w,vegLeafy);
// The far ridges retain their full width while sinking into the painted rows.
if (iScale.w<0. && uDetail.w==1.) vegG=vegF.x;
// Bare, a plant keeps a third of its cards, for their twigs.
if (vegLeafy>0. && vSeason.x<1.) vegG*=smoothstep(0.,1.,(.45+.7*vSeason.x-vSeason.w)/.15);
vec3 transformed=vegRoot.w>.5?mix(vegRoot.xyz,position,vegG):position;
// Crop roots have w=1. Tree pruning uses positive variants too,
// so identify trellises by their two atlas layers.
if (vegData.x==${Be.crop_vineyard}. || vegData.x==${Be.cropMass_vineyard}.) {
  if (iScale.w>0.) transformed.x=vegRoot.x+(transformed.x-vegRoot.x)*iScale.w;
}
if (vegCalm>0.) transformed=vegSway(transformed,iPlace.xyz,fract(iTint.w),vegData.z/255.,uSize.x,vegCalm);
transformed*=iScale.xyz;
vec3 vegCropTint=vec3(1.);
if (iScale.w<0.) {
  float growth=1.-smoothstep(.25,.92,uDormant);
  float vigor=(iScale.w+2.)*growth;
  transformed.y*=mix(.08,1.,growth)*(1.+.23*vigor);
  if (uDetail.w==1.) transformed.y=mix(-.09,transformed.y,vegF.y);
  // Same dry-to-green ramp as the ground, about its midtone. A unit
  // of vigor shifts the ground condition by 70/255 before the 1.1 gain.
  vec3 shift=vec3(.48,.22,.02)*(70./255.*1.1*vigor);
  vegCropTint=mix(vec3(1.65,1.12,.73),vec3(1.),growth)*(1.-shift/vec3(1.,1.01,.99));
}
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);
`,r1=`#include <project_vertex>
if (vegF.x<=0. || vegF.y<=0.) gl_Position=vec4(2.,2.,2.,1.);`;function Xn({textures:e,uniforms:t,size:a,range:o,detail:s=new ve,wind:r=!0,gain:n=[1,1,1],prepass:i=!1,spread:c=0,field:l=!1}){const f=new bt({side:l?Ns:He,color:16777215,depthWrite:!i,...l?{alphaTest:.5}:a1});f.name="vegetation-foliage";const d={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uRange:{value:o},uSize:{value:a},uDetail:{value:s},uAnimate:{value:r?1:0},uSpread:{value:c},uGain:{value:new V(...n)}};return f.userData.uniforms=d,f.onBeforeCompile=h=>{Object.assign(h.uniforms,t,d),h.vertexShader=ya(h.vertexShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
${$s}${Kl}${Xl}${o1}${$l}${ls}
attribute vec4 vegData;
uniform vec3 uSun;
uniform float uAnimate;
uniform float uDormant;
uniform float uSpread;
varying vec4 vSeason;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;
${l?"varying float vFieldVisibility;":""}`,"#include <beginnormal_vertex>":`${Mi}
vec3 objectNormal=normal/max(iScale.xyz,vec3(.05));
objectNormal.xz=vegTurn*objectNormal.xz;
objectNormal=normalize(objectNormal);`,"#include <begin_vertex>":`${s1}
vLeaf=vec4(iTint.rgb*vegCropTint,vegData.w/255.);
vTone=vec3(vegData.y/255.,sin(dot(position,vec3(.9,1.3,1.1))/uSize.x*9.+iTint.w*40.),uDetail.x>0.?(1.-vegFraction)/(1.-uDetail.w):uDetail.w);
vIrradiance=vegSky(objectNormal);
${l?`// Height alone cannot hide a horizontal canopy seen from above.
float rowDistance=length(uEye-transformed)/vegStretch(iScale.y);
vFieldVisibility=1.-smoothstep(.68*uRange.z,.91*uRange.w,rowDistance);`:""}`,"#include <project_vertex>":r1,"#include <worldpos_vertex>":`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(uSpread>0.?.35+(vegData.w>0.?uSpread*max(iScale.x,iScale.z):max(0.,(uSize.x*iScale.y*.5+iPlace.y-transformed.y)*uSun.y)):.12);
#endif`}),h.fragmentShader=ya(h.fragmentShader,{"#include <common>":`#undef USE_ENVMAP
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
${l?"varying float vFieldVisibility;":""}
${_l}${t1}${ls}${Zl}${Jl}`,"#include <lights_lambert_pars_fragment>":`#include <lights_lambert_pars_fragment>
${e1}`,"#include <map_fragment>":`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
vec4 vegTexel=texture(uAlbedo,vegUv);
vec4 vegSurface=texture(uSurface,vegUv);
float vegA=vegCover(vegTexel.a,vLeafUv.xy,step(.1,vLeafUv.z-floor(vLeafUv.z+.5)));
float vegTwigW=fwidth(vegSurface.a);
vec2 vegOn=vLeaf.a>.5?vegShed(vegA,vegSurface.a,vegTwigW,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
diffuseColor.a=max(vegOn.x,vegOn.y);
if (diffuseColor.a<=0.) discard;
${l?`// Fade coverage into the actual ground material without blending or another pass.
float rowNoise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
if (vFieldVisibility<=rowNoise) discard;`:""}
float vegTwig=vegOn.y/(vegOn.x+vegOn.y+1e-4);
vegLeaf=vLeaf.a*(1.-vegTwig);
vegAo=vTone.x;
vegIrradiance=vIrradiance;
diffuseColor.rgb=vegColour(vegTexel.rgb,vLeaf.rgb,vLeaf.a,vegAo,vTone.y)*mix(vec3(1.),uGain,vLeaf.a*vTone.z);
if (vLeaf.a>.5) diffuseColor.rgb=mix(vegTurn(diffuseColor.rgb,vSeason.z,vSeason.xy,vTone.y,vegAo),vec3(.13,.112,.095)*(.85+.3*vSeason.w),vegTwig);
${l?"diffuseColor.rgb*=mix(vec3(.69,.55,.55),vec3(.86,.76,.75),vFieldVisibility);":""}
vegThrough=diffuseColor.rgb*vegFilter*(vegLeaf*vegSurface.b);
#ifdef SEASON_LIVE
// Snow anywhere in sight (season-shade.js): the same for every pixel, so most of the year all of it is passed by.
if (rectAreaLights[6].color.x>=.5) {
  // Snow lies on what faces up: deep on the boughs of evergreens, a line along bare twigs, little on leaves still on.
  vec3 vegAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  // The derivative before the branch on the pixel (see SHED).
  float vegPx=max(length(dFdx(vegAt.xz)),length(dFdy(vegAt.xz)))*.7+1e-4,vegLie=snowOpen(vegAt);
  if (vegLie>0.) {
    float vegUp=(vec4(normalize(vNormal),0.)*viewMatrix).y;
    float vegHold=vSeason.z<1.?1.:mix(.25,.55,1.-vegLeaf),vegSnow=snowCover(vegLie*vegHold,snowField(vegAt.xz+vegAt.y*.37,vegPx),vegUp,.18);
    vegSnow*=vegSnowRetention(vSeason.z,vegAo,vegUp);
    diffuseColor.rgb=mix(diffuseColor.rgb,snowTone(vegAt.xz,.04),vegSnow);
    vegThrough*=1.-vegSnow;
  }
}
#endif`,"#include <normal_fragment_begin>":`
// Keep the painted tilt fixed in the world as the view turns. Let the
// bent crown normal take over as the model thins into its atlas.
vec2 vegTilt=(vegSurface.xy*2.-1.)*vec2(1.,-1.)*mix(.6,.39-.17*vTone.z,vegLeaf);
vec3 normal=normalize(normalize(vNormal)+viewMatrix[0].xyz*vegTilt.x+viewMatrix[1].xyz*vegTilt.y);
vec3 nonPerturbedNormal=normal;`,"#include <normal_fragment_maps>":"","#include <envmap_fragment>":""})},f.customProgramCacheKey=()=>"vegetation-foliage-10"+(l?"-field":""),f}function gf({textures:e,uniforms:t,size:a,range:o,detail:s=new ve,wind:r=!0}){const n=new ui({side:He,colorWrite:!1,alphaToCoverage:!0,polygonOffset:!0,polygonOffsetFactor:.5,polygonOffsetUnits:2});n.name="vegetation-prepass";const i={uAlbedo:{value:e.albedo},uSurface:{value:e.surface},uRange:{value:o},uSize:{value:a},uDetail:{value:s},uAnimate:{value:r?1:0}};return n.onBeforeCompile=c=>{Object.assign(c.uniforms,t,i),c.vertexShader=ya(c.vertexShader,{"#include <common>":`#include <common>
${$s}${Kl}${Xl}${o1}${ls}
attribute vec4 vegData;
uniform float uAnimate;
uniform float uDormant;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;`,"#include <begin_vertex>":Mi+s1+"vLeafy=vegData.w/255.;","#include <project_vertex>":r1}),c.fragmentShader=ya(c.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uSurface;
uniform float uLeaf;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;
${_l}${Zl}`,"#include <map_fragment>":`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
float vegA=vegCover(texture(uAlbedo,vegUv).a,vLeafUv.xy,step(.1,vLeafUv.z-floor(vLeafUv.z+.5)));
diffuseColor.a=vegA;
// At full leaf every species keeps every card. This branch is uniform,
// so the texture gradients and twig width stay valid during shedding.
if (uLeaf<1.) {
  float vegTwigs=texture(uSurface,vegUv).a,vegTwigW=fwidth(vegTwigs);
  vec2 vegOn=vLeafy>.5 && vSeason.x<.999?vegShed(vegA,vegTwigs,vegTwigW,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
  diffuseColor.a=max(vegOn.x,vegOn.y);
}
if (diffuseColor.a<=0.) discard;`})},n.customProgramCacheKey=()=>"vegetation-prepass-6",n}function vf({textures:e,uniforms:t}){const a=new an({side:He});return a.name="vegetation-depth",a.onBeforeCompile=o=>{Object.assign(o.uniforms,t,{uAlbedo:{value:e.albedo}}),o.vertexShader=ya(o.vertexShader,{"#include <common>":`#include <common>
${$s}
attribute vec4 vegData;
uniform vec3 uEye;
varying vec3 vLeafUv;`,"#include <begin_vertex>":`${Mi}
vec3 transformed=position*iScale.xyz*(1.-smoothstep(45.,70.,distance(uEye,iPlace.xyz)));
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,mod(vegData.x,128.));`}),o.fragmentShader=ya(o.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
varying vec3 vLeafUv;`,"#include <map_fragment>":"if (texture(uAlbedo,vec3(vLeafUv.xy,floor(vLeafUv.z+.5))).a<.5) discard;"})},a.customProgramCacheKey=()=>"vegetation-depth-2",a}const Br=8,Vt=[0,.35,.75,1.25],_t=128,mf=e=>Math.hypot(e.height*.5,e.radius),xf=`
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
}`,bf=`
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
}`,wf="in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",yf=`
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
}`;function Af(e,t,a){const o=Br*_t,s=Vt.length*_t,r=t.length,n=()=>{const C=new Oi(o,s,r,{depthBuffer:!1,generateMipmaps:!0,minFilter:os,magFilter:ke});return C.texture.anisotropy=1,C},i=n(),c=n(),l=new Oi(o,s,r,{depthBuffer:!1,format:Os,generateMipmaps:!0,minFilter:os,magFilter:ke}),f=()=>new Ie(o*2,s*2,{minFilter:ke,magFilter:ke}),d=f(),h=f(),u=new Qn({glslVersion:Hr,vertexShader:xf,fragmentShader:bf,side:He,uniforms:{uAlbedo:{value:a.albedo},uSurface:{value:a.surface},uMode:{value:0},uView:{value:new ve},uSpan:{value:1},uThin:{value:new ee(1,0)}}}),p=new Qn({glslVersion:Hr,vertexShader:wf,fragmentShader:yf,depthTest:!1,depthWrite:!1,uniforms:{uSource:{value:null},uCover:{value:null},uMean:{value:new ve}}}),g=new _a,v=new $e(t[0].geometry,u),m=new ss;v.frustumCulled=!1,g.add(v);const x=new _a,b=new $e(new qt(2,2),p),M=new ss(-1,1,1,-1,0,1);b.frustumCulled=!1,x.add(b);const y={target:e.getRenderTarget(),clear:e.getClearColor(new Ke).clone(),alpha:e.getClearAlpha(),auto:e.autoClear,shadows:e.shadowMap.autoUpdate,tone:e.toneMapping};return e.shadowMap.autoUpdate=!1,e.toneMapping=pi,e.autoClear=!1,t.forEach((C,T)=>{v.geometry=C.geometry,u.uniforms.uThin.value.set(C.keep??1,C.grow??0);const A=(R,I)=>{u.uniforms.uMode.value=R,I.scissorTest=!1,I.viewport.set(0,0,o*2,s*2),e.setRenderTarget(I),e.setClearColor(0,0),e.clear(),Vt.forEach((B,P)=>{for(let O=0;O<Br;O++){const w=O/Br*Math.PI*2,S=C.radius,F=Math.cos(B)*C.height*.5+Math.sin(B)*S,z=C.height+C.radius*2;m.left=-S,m.right=S,m.top=F,m.bottom=-F,m.near=.1,m.far=z*3,m.updateProjectionMatrix(),m.position.set(Math.cos(w)*Math.cos(B)*z,C.height*.5+Math.sin(B)*z,Math.sin(w)*Math.cos(B)*z),m.lookAt(0,C.height*.5,0),u.uniforms.uView.value.set(Math.cos(w)*Math.cos(B),Math.sin(B),Math.sin(w)*Math.cos(B),C.height*.5),u.uniforms.uSpan.value=mf(C),I.viewport.set(O*_t*2,P*_t*2,_t*2,_t*2),I.scissor.set(O*_t*2,P*_t*2,_t*2,_t*2),I.scissorTest=!0,e.setRenderTarget(I),e.render(g,m)}})};A(0,d),A(1,h);const k=C.mean??[.4,.5,.28],E=(R,I,B,P)=>{p.uniforms.uSource.value=R.texture,p.uniforms.uCover.value=I.texture,p.uniforms.uMean.value.set(...P),e.setRenderTarget(B,T),e.render(x,M)};E(d,d,i,[...k,0]),E(h,d,c,[.5,.5,.5,.7]),A(2,h),E(h,h,l,[0,0,0,-1])}),e.setRenderTarget(y.target),e.setClearColor(y.clear,y.alpha),e.autoClear=y.auto,e.shadowMap.autoUpdate=y.shadows,e.toneMapping=y.tone,d.dispose(),h.dispose(),u.dispose(),p.dispose(),b.geometry.dispose(),{albedo:i.texture,normal:c.texture,bare:l.texture,targets:[i,c,l],index:Object.fromEntries(t.map((C,T)=>[C.name,T])),forms:t.map((C,T)=>new ve(C.height,C.radius,C.reference,T)),gain:t.map(C=>new V(...C.gain??[1,1,1])),dispose(){i.dispose(),c.dispose(),l.dispose()}}}const pa=Br.toFixed(1),Rr=Vt.length.toFixed(1),Si=(Vt.length-1).toFixed(1),Mf=`
float vegFar=length(vegTo),vegPlan=max(length(vegTo.xz),.001);
vec3 vegDir=vegTo/max(vegFar,.001);
vec3 vegRight=vec3(vegTo.z,0.,-vegTo.x)/vegPlan;
vec3 vegUp=cross(vegDir,vegRight);
float vegEl=clamp(atan(vegTo.y,vegPlan),0.,1.45);
// The shadow of an oval crown narrows as the light swings along it.
float vegAzimuth=atan(vegTo.z,vegTo.x)+iPlace.w;
vec2 vegAlong=vec2(cos(vegAzimuth),sin(vegAzimuth));
float vegWide=vegForm.y*length(vegAlong.yx*iScale.xz);
float vegDeep=vegForm.y*length(vegAlong*iScale.xz);
float vegHigh=cos(vegEl)*vegForm.x*.5*iScale.y+sin(vegEl)*vegDeep;
float vegStep=fract(vegAzimuth/6.2831853)*${pa};
float vegRow=0.;
${Vt.slice(1).map((e,t)=>`vegRow+=clamp((vegEl-${Vt[t].toFixed(4)})/${(e-Vt[t]).toFixed(4)},0.,1.);`).join(`
`)}
vFrames=vec4(floor(vegStep),fract(vegStep),floor(vegRow),fract(vegRow));
vQuad=uv;
vLayer=vegForm.w;
vec3 transformed=vegMid+vegRight*(uv.x*2.-1.)*vegWide+vegUp*(uv.y*2.-1.)*vegHigh;
`,Sf=`
vec3 vegCell(float az,float row) {
  // Interpolated constants arrive a hair off: round before wrapping, or frame 0 reads past the last one.
  vec2 cell=vec2(mod(floor(az+.5),${pa}),min(floor(row+.5),${Si}));
  return vec3((cell+clamp(vQuad,.008,.992))/vec2(${pa},${Rr}),floor(vLayer+.5));
}
`,n1=`
float vegBlot(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegBlots(vec2 q,float seed) {
  vec2 p=q*vec2(7.,8.)+seed*61.,i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(vegBlot(i),vegBlot(i+vec2(1.,0.)),f.x),mix(vegBlot(i+vec2(0.,1.)),vegBlot(i+1.),f.x),f.y);
}
float vegMelt(vec2 fade,float blot) {return smoothstep(-.12,.12,fade.x*1.24-.12-blot)*smoothstep(-.12,.12,fade.y*1.24-.12-blot);}
float vegRetained(vec2 quad,float code,float leaf) {
  if (leaf>=.999) return 1.;
  float n=vegBlots(quad*1.7,fract(code)+.5);
  return smoothstep(n-.08,n+.08,leaf*1.16-.08);
}
`,Df=`
vec3 vegFrameDir(float az,float el) {float a=mod(floor(az+.5),${pa})/${pa}*6.2831853;return vec3(cos(a)*cos(el),sin(el),sin(a)*cos(el));}
float vegRowAngle(float row) {
  float r=min(floor(row+.5),${Si});
  return ${Vt.map((e,t)=>`r<${t}.5?${e.toFixed(4)}:`).join("")}${Vt.at(-1).toFixed(4)};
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
`;function t0({atlas:e,uniforms:t,range:a,far:o=!1}){const s=new bt({side:He,color:16777215,...a1}),r=e.forms.length;s.name="vegetation-impostor";const n={uAtlas:{value:e.albedo},uAtlasNormal:{value:e.normal},uAtlasBare:{value:e.bare},uRange:{value:a},uForm:{value:e.forms},uGain:{value:e.gain},uIn:{value:e.fades}};return s.userData.uniforms=n,s.onBeforeCompile=i=>{Object.assign(i.uniforms,t,n),i.vertexShader=ya(i.vertexShader,{"#include <common>":`#undef USE_ENVMAP
#include <common>
${$s}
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
${ls}
${Df}
${F2}`,"#include <fog_vertex>":`#include <fog_vertex>
${N2}`,"#include <beginnormal_vertex>":"vec3 objectNormal=vec3(0.,1.,0.);","#include <begin_vertex>":`
vec4 vegForm=uForm[int(iForm+.5)];
float vegAway=distance(uEye.xz,iPlace.xz);
vec4 vegIn=uIn[int(iForm+.5)];
${o?"vFade=vec3(smoothstep(uHorizon.x,uHorizon.y,vegAway),1.-smoothstep(uFarLimit.x,uFarLimit.y,vegAway),iTint.w);":`float vegD=distance(uEye,iPlace.xyz)/clamp(vegForm.x*iScale.y/vegForm.z,.5,1.3);
vFade=vec3(smoothstep(vegIn.x,vegIn.y,vegD),1.-smoothstep(uHorizon.x,uHorizon.y,vegAway),iTint.w);`}
// All four corners agree. Skip the four parallax projections entirely
// for trees hidden by the full model or on the wrong side of the ring.
if (vFade.x<=0. || vFade.y<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
// A stand can straddle the frustum. Test the card's circumsphere
// against the four side planes before calculating the atlas rays.
vec4 vegCentre=projectionMatrix*(viewMatrix*vec4(vegMid,1.));
float vegRadius=length(vec2(vegForm.x*.5*iScale.y,1.5*vegForm.y*max(iScale.x,iScale.z)));
vec2 vegPad=vec2(abs(projectionMatrix[0][0])+1.,abs(projectionMatrix[1][1])+1.)*vegRadius;
if (any(greaterThan(abs(vegCentre.xy),vegCentre.ww+vegPad))) {gl_Position=vec4(2.,2.,2.,1.);return;}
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
float vegStep=fract(atan(vegRay.z,vegRay.x)/6.2831853)*${pa};
float vegRow=0.;
${Vt.slice(1).map((c,l)=>`vegRow+=clamp((vegEl-${Vt[l].toFixed(4)})/${(c-Vt[l]).toFixed(4)},0.,1.);`).join(`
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
vTintSeed=iTint;
vTurn=vec2(vegC,vegS);
vCover=vegIn.z;
vSeason=vec3(vegSeason(iTint.w,${Ai}.0*vegForm.x*iScale.y/vegForm.z),iTint.w);
vPrune=vec3(transformed.y-iPlace.y,${o?"0.":"iScale.w*step(vegEl,.8)"},max(.35,vegForm.x*iScale.y*.03)/vegWide);`,"#include <worldpos_vertex>":`#include <worldpos_vertex>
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
${$l}${n1}${t1}${ls}${Jl}
vec3 vegCellAt(vec2 uv,float az,float row) {
  vec2 cell=vec2(mod(floor(az+.5),${pa}),min(floor(row+.5),${Si}));
  return vec3((cell+clamp(uv,.004,.996))/vec2(${pa},${Rr}),floor(vLayer+.5));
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
${e1}`,"#include <fog_pars_fragment>":O2,"#include <map_fragment>":`
vec2 vegDx=dFdx(vA.xy),vegDy=dFdy(vA.xy);
float vegTexels=sqrt(dot(vegDx,vegDx)+dot(vegDy,vegDy))*${_t.toFixed(1)};
vegDx/=vec2(${pa},${Rr});
vegDy/=vec2(${pa},${Rr});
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
float vegSmall=smoothstep(3.6,5.2,vegTexels);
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
vegKept=vegRetained(vQuad,vSeason.z,vSeason.x);
#endif
float vegTwigs=vegBare*(1.-vegKept);
float vegAlpha=max(vegLeafCover*vegKept,vegTwigs)*vCover;
// The outline is coverage: cut where a texel is larger than a pixel, the share of each pixel it covers where it is smaller, as the
// leaves of the model it was baked from are drawn.
diffuseColor.a=mix(clamp((vegAlpha-.46)/max(fwidth(vegAlpha),.18)+.5,0.,1.),clamp((vegAlpha-.18)*1.5,0.,1.),smoothstep(.45,1.1,vegTexels));
diffuseColor.a*=vegKeep;
if (diffuseColor.a<=.12) discard;
// Normalise by the samples before shedding. Dividing by the remaining
// coverage would brighten a thinning crown and rotate its snow normals.
vw/=max(vegLeafCover,1e-4);
vec3 vegTexel=ta.rgb*ta.rgb*vw.x+tb.rgb*tb.rgb*vw.y+tc.rgb*tc.rgb*vw.z+td.rgb*td.rgb*vw.w;
vec4 vegN=vegNormal/max(vegLeafCover,1e-4);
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
  float vegPatch=(vegBlots(vQuad*1.5,fract(vSeason.z))-.5)*(1.-smoothstep(1.8,5.,vegTexels));
  diffuseColor.rgb=mix(diffuseColor.rgb,vegTurn(diffuseColor.rgb,vSeason.z,vSeason.xy,vegPatch,vegAo),vegGreen);
  float vegTwig=vegTwigs/(vegLeafCover*vegKept+vegTwigs+1e-4);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.112,.095)*(.85+.3*fract(vSeason.z)),vegTwig);
  vegLeaf*=1.-vegTwig;
}
#endif
vegThrough=diffuseColor.rgb*vegFilter*(.75*vegLeaf);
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
    vegSnow*=vegSnowRetention(vSeason.z,vegAo,vegObject.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,snowTone(vegAt.xz,.04),vegSnow);
    vegThrough*=1.-vegSnow;
  }
}
#endif`,"#include <normal_fragment_begin>":`vec3 normal=normalize((viewMatrix*vec4(vegObject,0.)).xyz);
vec3 nonPerturbedNormal=normal;`,"#include <normal_fragment_maps>":"","#include <envmap_fragment>":""})},s.customProgramCacheKey=()=>`vegetation-impostor-11-${r}-${o}`,s.defines={...s.defines},Ol(s,"leaf")}function Cf({atlas:e,uniforms:t}){const a=new an({side:He}),o=e.forms.length;return a.name="vegetation-impostor-shadow",a.onBeforeCompile=s=>{Object.assign(s.uniforms,t,{uAtlas:{value:e.albedo},uAtlasBare:{value:e.bare},uForm:{value:e.forms}}),s.vertexShader=ya(s.vertexShader,{"#include <common>":`#include <common>
${$s}
attribute float iForm;
uniform vec3 uSun;
uniform vec4 uForm[${o}];
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying vec2 vLeafOn;
varying vec3 vPrune;
${ls}`,"#include <begin_vertex>":`
vec4 vegForm=uForm[int(iForm+.5)];
vLeafOn=vec2(vegSeason(iTint.w,${Ai}.0*vegForm.x*iScale.y/vegForm.z).x,iTint.w);
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
vec3 vegTo=uSun;
${Mf}
// The nearest azimuth is constant across the entire card.
vFrames.x=floor(vFrames.x+vFrames.y+.5);
vPrune=vec3(transformed.y-iPlace.y,iScale.w*step(vegEl,.8),max(.35,vegForm.x*iScale.y*.03)/vegWide);`}),s.fragmentShader=ya(s.fragmentShader,{"#include <common>":`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasBare;
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying vec2 vLeafOn;
varying vec3 vPrune;
${n1}
${Sf}`,"#include <map_fragment>":`
float vegAz=vFrames.x;
vec3 vegP=vegCell(vegAz,vFrames.z),vegQ=vegCell(vegAz,vFrames.z+1.);
float vegCast=mix(texture(uAtlas,vegP).a,texture(uAtlas,vegQ).a,vFrames.w);
// A bare tree throws the thin shadow of its wood.
#ifndef SEASON_LEAN
if (vLeafOn.x<.999) {
  float retained=vegRetained(vQuad,vLeafOn.y,vLeafOn.x);
  float bare=mix(texture(uAtlasBare,vegP).r,texture(uAtlasBare,vegQ).r,vFrames.w);
  vegCast=max(bare*(1.-retained),vegCast*retained);
}
#endif
if (vPrune.y>0. && abs(vQuad.x*2.-1.)>vPrune.z) vegCast*=smoothstep(-.25,.3,vPrune.x-vPrune.y+(vegBlots(vQuad,vLeafOn.y)-.5)*.8);
if (vegCast<.4) discard;`})},a.customProgramCacheKey=()=>`vegetation-impostor-shadow-3-${o}`,Ol(a,"leaf")}const nn={maple:{far:[1,1.435,1.386,1.681],impostor:[1.207,1.362,1.32,1.486],grow:.403},oak:{far:[1,1.033,.984,1.008],impostor:[1.184,1.028,.984,.912],grow:.536},elm:{far:[1,1.179,1.134,1.251],impostor:[.973,1.091,1.06,1.099],grow:.513},linden:{far:[1,.902,.893,.887],impostor:[1.31,.897,.88,.826],grow:.477},birch:{far:[1,1.255,1.22,1.357],impostor:[1.238,1.158,1.12,1.134],grow:.451},cottonwood:{far:[1,.907,.919,.899],impostor:[1.096,.934,.963,.891],grow:.455},ornamental:{far:[1,1.017,.998,1.032],impostor:[1.255,.951,.926,.907],grow:.504},liveoak:{far:[1,1.417,1.385,1.563],impostor:[1.6,1.312,1.293,1.312],grow:.455},eucalyptus:{far:[1,1.036,1.033,1.048],impostor:[1.26,1.016,1.009,.961],grow:.406},mesquite:{far:[1,1.155,1.161,1.248],impostor:[1.387,1.105,1.102,1.128],grow:.375},spruce:{far:[1,1.004,1.009,1.005],impostor:[1.144,.935,.954,.967],grow:.121},pine:{far:[1,1.8,1.8,1.8],impostor:[1.434,1.49,1.516,1.487],grow:.487},fir:{far:[1,1.08,1.094,1.084],impostor:[1.096,1.054,1.068,1.083],grow:0},cypress:{far:[1,1.128,1.16,1.154],impostor:[1.132,.98,1.008,1.014],grow:.177},fanpalm:{far:[1,1.012,1.049,1.026],impostor:[1.042,.922,1.015,.969]},featherpalm:{far:[1,1.067,1.079,1.077],impostor:[1.133,1.149,1.201,1.143]},saguaro:{far:[1,1.026,1.025,1.026],impostor:[1.119,.5,.5,.5]},boxwood:{far:[1,1.239,1.243,1.253],grow:.16},shrub:{far:[1,1.308,1.301,1.341],grow:.318},juniper:{far:[1,1.537,1.541,1.557],grow:.16},hedge:{far:[1,1.218,1.205,1.211],grow:.244},bunchgrass:{far:[1,1.203,1.185,1.175],grow:.089},flowers:{far:[1,1.189,1.175,1.246],grow:.257},fern:{far:[1,1.142,1.14,1.105],grow:.23},sapling:{far:[1,1.173,1.206,1.202],grow:.397},agave:{far:[1,1.337,1.343,1.317],grow:.159},creosote:{far:[1,1.183,1.215,1.235],grow:.352},barrel:{far:[1.187,.979,.976,.971]},rock:{far:[1.123,.81,.811,.765]},yucca:{far:[1,1.539,1.743,1.711],grow:.366},mulch:{far:[1.047,1.053,1.036,1.013]}},pn=(e,t)=>nn[e]?.[t]?.[0]??1,a0=e=>nn[e]?.grow??(/fanpalm|featherpalm|saguaro/.test(e)?0:/spruce|fir|cypress/.test(e)?.25:.42),Tf=e=>nn[e]?.impostor?.[0]??1,Vr=(e,t)=>nn[e]?.[t]?.slice(1)??[1,1,1],gn=[.94,.7,.46,.82],i1=(e,t)=>2+Math.max(0,e.p[1]-e.size*.6*t);function Ef(e){const{H:t,R:a,base:o,profile:s,clumps:r,clumpSize:n=.3,flat:i=.8,seed:c,trunkRadius:l,lean:f=.02,fork:d=.62,tier:h=0}=e,u=gt(c),p=t*o,g=t-p,v=[0,p+g*.46,0],m=[];for(let E=0;E<r;E++){let R=null,I=-1;for(let B=0;B<14;B++){let P=u();h&&(P=Gs((Math.floor(P*h)+.5+(u()-.5)*.3)/h,0,1)),E<gn.length&&(P=gn[E]);const O=a*s(P),w=u()*Math.PI*2,S=Math.max(0,E%6===0?.3:.62+.38*u()**.6)*(E<gn.length?.12:1)*O,F=1+.13*Math.sin(w*3+c)+.09*Math.sin(w*5+P*7+c*1.7),z=a*n*(.78+.44*u())*(.72+.28*Math.min(1,O/a*1.15)),L=Math.max(0,Math.min(S*F,O*F-z*.62)),H=[Math.cos(w)*L,p+z*.5+P*(g-z*1.15),Math.sin(w)*L];let U=1/0;for(const W of m){const j=W.p[0]-H[0],se=(W.p[1]-H[1])*1.15,Ae=W.p[2]-H[2],G=W.size+z;if(U=Math.min(U,(j*j+se*se+Ae*Ae)/(G*G)),U<=I)break}m.length||(U=1),U>I&&(I=U,R={p:H,size:z,t:P})}m.push(R)}for(const E of m){let R=null,I=1/0;for(const B of m)if(B!==E){const P=Ra(Qa(B.p,E.p))-(B.size+E.size)*.72;P<I&&(I=P,R=B)}I>0&&(E.p=Us(E.p,R.p,I/Ra(Qa(R.p,E.p))))}const x=t*(o+(1-o)*d),b=[],M=u()*6.28;for(let E=0;E<=6;E++){const R=E/6;b.push([Math.sin(M+R*2.4)*f*t*R,x*R,Math.cos(M+R*2.1)*f*t*R])}const y=b.map((E,R)=>({p:E,parent:R?R-1:-1,trunk:!0,load:0})),C=[];for(const E of m.slice().sort((R,I)=>Ra(Qa(R.p,v))-Ra(Qa(I.p,v)))){let R=-1,I=1/0;y.forEach((H,U)=>{if(H.p[1]<p*.62||H.tip)return;const W=Qa(E.p,H.p),j=Ra(W),se=W[1]/(j||1),Ae=Math.max(0,.18-se),G=j*(1+Ae*2.2)+(H.trunk?0:.12*a)+(H.depth??0)*.35;G<I&&(I=G,R=U)});const B=y[R],P=Qa(E.p,B.p),O=B.parent>=0?ce(Qa(B.p,y[B.parent].p)):[0,1,0],w=Ra(P),S=Qe(Qe(B.p,O,w*.14),ce([P[0],Math.max(P[1],0)+w*.12,P[2]]),w*.36),F=Ul(B.p,S,E.p,5).map((H,U)=>U===0||U===5?H:Qe(H,Za(u,w*.025)));let z=R;const L=[R];for(let H=1;H<F.length;H++)y.push({p:F[H],parent:z,depth:(B.depth??0)+1,load:0,tip:H===5}),z=y.length-1,L.push(z);C.push({ids:L,clump:E})}const T=Math.max(.012,a*.0045);y.forEach(E=>{E.area=E.tip?T**2.3*6:T**2.3});for(let E=y.length-1;E>0;E--)y[y[E].parent].area+=y[E].area;const A=l/y[1].area**(1/2.3);return y.forEach(E=>{E.r=Math.max(T,E.area**(1/2.3)*(E.trunk?A:Math.min(1,A*1.05)))}),{spec:e,clumps:m,nodes:y,trunk:b,limbs:C,centre:v,crownBottom:p,crownHeight:g,crownShade:E=>{const R=[E[0]/a,(E[1]-v[1])/(g*.54),E[2]/a];return{out:ce([E[0]/a,(E[1]-v[1])/(g*.5)*.8+.12,E[2]/a]),depth:Ra(R)}},flat:i,top:x}}function Bf(e,t){const{flat:a,crownShade:o}=e,s=nt(.12,.85,t.t),r=.43+.16*s,n=.89+.17*s;return i=>{const c=Qa(i,t.p);c[1]/=a;const l=Ra(c)/t.size,{out:f,depth:d}=o(i),h=ce(Qe([f[0]*(1-r),f[1]*(1-r)+.06,f[2]*(1-r)],ce(c),r*Math.min(1,l*1.2))),u=nt(.15,1,d),p=.62+.38*nt(.2,1.05,l),g=.84+.16*nt(-.8,.35,c[1]/t.size);return{normal:h,ao:(.34+.66*u)*p*g*n}}}function Rf(e,t,{trunkSides:a,limbSides:o,steps:s,minRadius:r=0,flare:n=1.55}){const{spec:i,nodes:c,trunk:l,limbs:f,crownShade:d}=t,h=Be[i.bark],u=i.barkTile??1.1,p=i.H,g=A=>.5+.5*nt(.1,1,d(A).depth),v=c[1].r,m=c[0].p,x=A=>[m[0],A,m[2]],b=[],M=[],y=[[-.4,n*1.25],[0,n],[v*.55,n*.8],[v*1.6,1.12],[v*3.4,1.02]];for(const[A,k]of y)b.push(x(A)),M.push(v*k);const C=l.map((A,k)=>k).slice(1);for(const A of C)c[A].p[1]>b.at(-1)[1]+.05&&(b.push(c[A].p),M.push(c[A].r));const T=y.length-1;e.at=0,e.tube(b,M,a,h,{tile:u,flex:A=>A*A*.12,ao:A=>A<.05?.55:A<.2?.78:.98,lobes:A=>A<T?[5,.13*(1-A/T),i.seed]:null}),i.roots!==0&&l1(e,v*n,h,u,gt(i.seed+7));for(const{ids:A,clump:k}of f){if(c[A[2]].r<r)continue;const E=A.filter((B,P)=>P===0||P===A.length-1||P%Math.max(1,Math.round((A.length-1)/s))===0),R=E.map(B=>c[B].p),I=E.map((B,P)=>P===0?Math.min(c[B].r,c[A[1]].r*1.15):c[B].r);e.at=wi(c[A[2]].r),e.tube(R,I,o,h,{tile:u,hold:i1(k,t.flat),flex:B=>.1+.28*B*Math.min(1,R[0][1]/p+.4),ao:B=>g(Us(R[0],R.at(-1),B))})}}function l1(e,t,a,o,s,r=5){for(let n=0;n<r;n++){const i=(n+.25+.5*s())/r*Math.PI*2,c=t*(1.1+1.1*s()),l=i+(s()-.5)*.5,f=t*(.17+.07*s()),d=t*.9+c,h=l*.5+i*.5,u=(p,g,v)=>[Math.cos(p)*g,v,Math.sin(p)*g];e.at=wi(f*.5),e.tube([u(i,t*.42,t*.55),u(i,t*.9,f*.35),u(h,t*.9+c*.45,-f*.25),u(l,d,-f*1.1)],[f*1.7,f*1.15,f*.8,f*.45],5,a,{tile:o,ao:p=>.5+.14*p,lobes:p=>[2,.32,i]})}}function kf(e){const{spec:t,clumps:a,nodes:o,limbs:s,flat:r}=e,n=new ra,i=gt(t.seed+1),c=Be[t.twig],l=Be[t.clump];Rf(n,e,{trunkSides:11,limbSides:4,steps:5});const f=a.reduce((d,h)=>d+h.size**2,0);for(const{ids:d,clump:h}of s){const u=i1(h,r),p=Bf(e,h),g=Math.max(8,Math.round(t.leaves*h.size**2/f)),v=o[d.at(-1)],m=t.sideTwigs??3;n.at=wi(v.r*.5);for(let M=0;M<m;M++){const y=ce(Qe(ce(Za(i,1)),[0,.25,0])),C=Us(o[d.at(-2)].p,v.p,i()),T=[h.p[0]+y[0]*h.size*.75,h.p[1]+y[1]*h.size*.75*r,h.p[2]+y[2]*h.size*.75];n.tube(Ul(C,Qe(Us(C,T,.5),[0,h.size*.08,0]),T,2),[v.r*.8,v.r*.55,v.r*.3],3,Be[t.bark],{tile:1,hold:u,flex:A=>.35+.2*A,ao:()=>.62})}const x=Math.ceil(g/t.massEvery),b=i();for(let M=0;M<g;M++){const y=1-2*(M+.5)/g,C=M*2.39996+h.t*9,T=Math.sqrt(1-y*y),A=ce(Qe([Math.cos(C)*T,y,Math.sin(C)*T],Za(i,.35))),k=t.twigSize*(.8+.4*i()),E=h.size*(.42+.42*i()),R=M%t.massEvery===0,I=Math.floor(M/t.massEvery);n.at=R?$a(I,b)*x/g:x/g+$a(M-I-1,b)*(g-x)/g;const B=[h.p[0]+A[0]*E,h.p[1]+A[1]*E*r,h.p[2]+A[2]*E],{out:P}=e.crownShade(B),O=ce(Qe(Qe(A,P,.45),[0,t.droop??-.05,0],1)),w=ce(Qe([0,1,0],Za(i,.75)));let S=Hs(O,w);S=Ra(S)<.2?c2(O,i()*6.28):ce(S),n.card(Qe(B,O,-k*.35),O,S,k,k*(t.twigWide??.95),R?l:c,p,{flex:.45+.35*i(),bend:t.bend??.08,segments:M%3===0?2:1,hold:u,pivot:.8})}}return n.arrays()}function If(e){const{H:t,R:a,base:o,whorls:s,perWhorl:r,seed:n,taper:i=1,slope:c=-.25,tipLift:l=.35}=e,f=gt(n),d=[],h=Array.from({length:s},()=>.52+f()*.96),u=h.reduce((v,m)=>v+m,0);let p=0;for(let v=0;v<s;v++){const m=(p+.25*h[v])/u,x=t*(o+(1-o)*m**.94)*.985;p+=h[v];const b=a*((1-m)**i*(.82+.18*nt(0,.16,m))*.98+.07),M=Math.max(3,Math.round(r*(.6+.4*(1-m)))),y=v*2.39996+f()*.95,C=.86+.22*f();for(let T=0;T<M;T++){const A=y+T/M*Math.PI*2+(f()-.5)*.54,k=Math.cos(A+n+m*3),E=m<.72&&f()<.09-.06*k,R=b*C*(E?.45+.22*f():.82+.28*f()+.075*k),I=c+.77*m*m+(f()-.5)*.32;d.push({y:x+(f()-.5)*t*(1-o)/s*1.25,a:A,l:R,dip:I,t:m,lift:l*(.72+.72*f())})}}return{spec:e,boughs:d,shade:v=>{const m=Gs((v[1]/t-o)/(1-o),0,1),x=Math.max(.05*a,a*(1-m)**i),b=Math.hypot(v[0],v[2])/x;return{normal:ce([v[0]/(x+.2),.42+.25*m,v[2]/(x+.2)]),ao:(.3+.7*nt(.1,1,b))*(.88+.12*m)}}}}function Pf(e,{spec:t},a,o){const{H:s,trunkRadius:r}=t,n=[],i=[];e.at=0;for(const[l,f]of[[-.4,1.75],[0,1.45],[r*1.1,1.16],[r*3,1.02]])n.push([0,l,0]),i.push(r*f);const c=n.length-1;for(let l=1;l<=o;l++){const f=l/o;s*.97*f>n.at(-1)[1]+.05&&(n.push([0,s*.97*f,0]),i.push(Math.max(.012,r*(1-f)**.85)))}e.tube(n,i,10,Be[t.bark],{tile:t.barkTile??1.1,ao:l=>l<.06?.6:l<t.base+.1?.85:.6,flex:l=>l*l*.12,lobes:l=>l<c?[5,.16*(1-l/c),t.seed]:null}),t.base>.1&&l1(e,r*1.45,Be[t.bark],t.barkTile??1.1,gt(t.seed+7),4),e.at=0}function ir(e,t,a,{layer:o,width:s,segments:r,roll:n=0,reach:i=1,start:c=.04,flex:l=.5,hang:f=0}){const{shade:d}=t,h=ce([Math.cos(a.a),a.dip,Math.sin(a.a)]),u=ce([-Math.sin(a.a),0,Math.cos(a.a)]),p=ce(Hs(u,h)),g=ce(Qe([u[0]*Math.cos(n),u[1]*Math.cos(n),u[2]*Math.cos(n)],p,Math.sin(n))),v=[Math.cos(a.a)*a.l*c,a.y-f*a.l,Math.sin(a.a)*a.l*c],m=v[1]+Math.min(0,h[1])*a.l*i-Math.abs(Math.sin(n))*s*.5;e.card(v,h,g,a.l*i,s,o,d,{segments:r,bend:-a.lift*.5+.12,flex:l,anchor:0,strip:!0,widen:!0,hold:2+Math.max(0,m)})}function zf(e){const{spec:t,boughs:a}=e,o=new ra,s=gt(t.seed+1),r=Be[t.twig];return Pf(o,e,7,8),a.forEach((n,i)=>{const c=n.l*t.boughWide,l=$a(i,.37);o.at=l*.5;const f=.34+s()*.42;if(ir(o,e,n,{layer:r,width:c,segments:3,roll:f,flex:.35}),ir(o,e,n,{layer:r,width:c,segments:3,roll:-f,flex:.35}),o.at=.5+l*.25,n.l>t.R*.2&&ir(o,e,{...n,a:n.a+.22*(s()-.5),l:n.l*.8},{layer:r,width:c*.72,segments:2,roll:1.35,hang:.06,flex:.4}),o.at=.75+l*.25,n.l>t.R*.42)for(const d of[-1,1])ir(o,e,{...n,a:n.a+d*.3,l:n.l*.72,dip:n.dip-.12},{layer:r,width:c*.62,segments:2,roll:d*.25,start:.12,flex:.4})}),o.at=0,Lf(o,e,r,4),o.arrays()}function Lf(e,{spec:t,shade:a},o,s){for(let r=0;r<s;r++){const n=r/s*Math.PI;e.card([0,t.H*.88,0],[0,1,0],[Math.cos(n),0,Math.sin(n)],t.H*.125,t.R*.3,o,a,{flex:.3})}}function Ff(e,t,a,o){const{H:s,R:r,seed:n}=e,i=new ra,c=gt(n),l=Be[o],f=h=>r*Math.sin(Math.PI*Gs(.14+.82*h**.85,0,1))**.62,d=h=>{const u=Gs(h[1]/s,0,1),p=Math.hypot(h[0],h[2])/(f(u)+.05);return{normal:ce([h[0]/r,.3,h[2]/r]),ao:(.4+.6*nt(.35,1.05,p))*(.82+.18*u)}};i.at=0,i.tube([[0,-.25,0],[0,s*.3,0],[0,s*.8,0]],[.11*r,.08*r,.02*r],6,Be[e.bark],{tile:.8,ao:()=>.6});for(let h=0;h<t;h++){i.at=$a(h,.21);const u=(h+.5)/t,p=h*2.39996,g=s*(.03+.82*u),v=f(u)*(.5+.22*c()),m=[Math.cos(p),0,Math.sin(p)],x=ce(Qe([m[0]*.3,1,m[2]*.3],Za(c,.14))),b=ce(Qe([-m[2],0,m[0]],Za(c,.5))),M=s*a*(.8+.4*c())*(1-.35*u);i.card([m[0]*v,g-M*.3,m[2]*v],x,b,M,r*(1.1+.3*c())*(1-.2*u)*Math.min(1.5,a/.19),l,d,{flex:.25,segments:2,bend:-.1,strip:!0,widen:!0})}return i.arrays()}function c1(e,t,a,o){const{H:s,trunk:r,seed:n,crownY:i}=t,c=gt(n+5),l=.018*s,f=c()*6.28,d=[],h=[];for(let u=0;u<=o;u++){const p=u/o,g=p*p;d.push([Math.cos(f)*l*g,p?i*p:-.3,Math.sin(f)*l*g]),h.push(r*(p<.08?1.4:1-.22*p)*(p>.93?1.2:1))}return e.tube(d,h,a,Be.barkPalm,{tile:1.2,flex:u=>u*u*.2,ao:u=>u>.9?.6:1}),d.at(-1)}function Nf(e,t){const{R:a,fronds:o,seed:s}=e,r=new ra,n=gt(s),i=c1(r,e,[4,6,9][t],[3,5,10][t]),c=[Math.round(o*.62),o,o][t],l=[2,4,7][t],f=[1.35,1,1][t]*(e.fill[t]??1);for(let d=0;d<c;d++){const h=(d+.5)/c,u=d*2.39996,p=1.3-1.75*h,g=a*(1.2-.1*h)*(.92+.16*n()),v=[Math.cos(u),0,Math.sin(u)],m=[-v[2],0,v[0]],x=[],b=Qe(i,v,.03+.05*h);for(let C=0;C<=l;C++){const T=C/l,A=p-1.55*T*T*(.6+.4*h),k=g*T*Math.max(.25,Math.cos(A*.55)),E=g*(Math.sin(p)*T-(.38+.42*h)*T*T);x.push([i[0]+v[0]*k,i[1]+E,i[2]+v[2]*k])}const M=g*.135*f,y=C=>({normal:ce([(C[0]-i[0])/a,.75,(C[2]-i[2])/a]),ao:(.5+.5*nt(.05,.5,Math.hypot(C[0]-i[0],C[2]-i[2])/a))*(1-.16*h)});for(const C of[-1,1]){const T=x.map((A,k)=>{const E=k/l,R=Qe(Qe(A,m,C*M),[0,-M*(.25+.3*h),0]),I=y(A),B=y(R);return[r.vertex(A,I.normal,.5,1-E*.97,Be.frond,I.ao,.3+.6*E,1,b,1),r.vertex(R,ce(Qe(B.normal,m,C*.3)),C<0?.02:.98,1-E*.97,Be.frond,B.ao,.35+.6*E,1,b,1)]});for(let A=0;A<l;A++)r.quadIndex(T[A][0],T[A][1],T[A+1][1],T[A+1][0])}}return r.arrays()}function Of(e,t){const{R:a,fronds:o,seed:s}=e,r=new ra,n=gt(s),i=c1(r,e,[4,6,9][t],[3,5,10][t]),c=[Math.round(o*.6),o,o][t],l=[1.22,1.05,1][t]*(e.fill[t]??1);for(let f=0;f<c;f++){const d=(f+.5)/c,h=f*2.39996,u=1.35-2.55*d**.85,p=a*(1+.22*n())*(1-.1*d),g=ce([Math.cos(h)*Math.cos(u),Math.sin(u),Math.sin(h)*Math.cos(u)]),v=ce(Qe(ce(Hs(g,[0,1,.01])),[0,(n()-.5)*.9,0])),m=d>.84,x=b=>({normal:ce([(b[0]-i[0])/a,(b[1]-i[1])/a*.6+.5,(b[2]-i[2])/a]),ao:m?.46:(.42+.58*nt(.2,.85,Math.hypot(b[0]-i[0],b[1]-i[1],b[2]-i[2])/a))*(1-.2*d)});r.card(Qe(i,[0,a*.25*(1-d),0]),g,v,p,p*.8*l,Be.fan,x,{segments:3,bend:.2+.3*d,flex:.3+.3*n(),strip:!0})}return r.arrays()}function o0(e,t,a,o){const s=new ra;s.tube([[0,-.16,0],[.07,e*.32,0],[0,e*.63,.08]],[.22,.16,.11],a,Be.barkRough);for(let r=0;r<6;r++){const n=r*2.4,i=Math.cos(n)*t,c=Math.sin(n)*t,l=e*(.31+.054*r),f=r===5?.12:.48+.1*(r%3),d=[i*f,l+.99+.18*(r%2),c*f];s.at=0,s.tube([[0,l,0],[d[0]*.82,l+.38,d[2]*.82],d],[.14,.117,.09],a,Be.barkRough);for(let h=0;h<o;h++){s.at=$a(h,.38);const u=(h+.5)/o,p=h*2.4+n,g=ce([Math.cos(p),2.7*u-.67,Math.sin(p)]);s.card(d,g,[-Math.sin(p),0,Math.cos(p)],.6,a===4?.24:.13,Be.blade,()=>({normal:g,ao:.48+.48*u}),{flex:.08,leaf:.65})}}return s.arrays()}function Uf(e,t){const{H:a,seed:o}=e,s=new ra,r=gt(o),n=[6,10,16][t],i=[3,5,8][t],c=e.fill[t]??1,l=(f,d)=>s.tube(f,f.map((h,u)=>d*c*(u===0?.8:u===f.length-1?.5:1)),n,Be.solid,{tile:1.4,flute:.07,cap:!0,leaf:1,ao:h=>.75+.25*h});l(Array.from({length:i+1},(f,d)=>[0,d?a*d/i:-.2,0]),.26);for(let f=0;f<3;f++){const d=f*2.2+r(),h=a*(.3+.13*f),u=.62+.1*r(),p=[Math.cos(d),0,Math.sin(d)],g=a*(.22+.14*r()),v=[[p[0]*.1,h,p[2]*.1],[p[0]*u*.8,h+.12,p[2]*u*.8],[p[0]*u,h+.55,p[2]*u],[p[0]*u,h+.55+g*.6,p[2]*u],[p[0]*u,h+.55+g,p[2]*u]];l(v,.18)}return s.arrays()}function Bo({rx:e,ry:t,rz:a,y:o,seed:s,layer:r,size:n,box:i=0,stems:c=0,lumpy:l=0},f){const d=new ra,h=gt(s),u=Be[r],p=g=>{const v=[g[0]/e,(g[1]-o)/t,g[2]/a],m=Math.hypot(...v);return{normal:ce(Qe(ce([v[0]/e,v[1]/t+.22,v[2]/a]),[0,.1,0])),ao:(.36+.64*nt(.3,1,m))*(.74+.26*nt(-.9,.4,v[1]))}};for(let g=0;g<c;g++){const v=g*2.4,m=[Math.cos(v)*e*.5,o,Math.sin(v)*a*.5];d.at=.5,d.tube([[Math.cos(v)*.05,-.1,Math.sin(v)*.05],Us([0,0,0],m,.6),m],[.028,.02,.01],3,Be.barkRough,{tile:.6,ao:()=>.5,flex:x=>.2*x})}for(let g=0;g<f;g++){d.at=$a(g,.13);const v=1-2*(g+.5)/f,m=g*2.39996,x=Math.sqrt(1-v*v);let b=[Math.cos(m)*x,v,Math.sin(m)*x];i&&(b=b.map(R=>Math.sign(R)*Math.abs(R)**(1-i*.62))),b[1]<-.6&&(b[1]=-.6);const M=1+l*(.6*Math.sin(m*2.2+s)*Math.cos(v*3+s)+.4*Math.sin(m*3.7-v*4)),y=(.66+.2*h())*M,C=[b[0]*e*y,o+b[1]*t*y,b[2]*a*y],T=ce(Qe(Qe(ce([b[0]/e,b[1]/t+.15,b[2]/a]),Za(h,.55)),[0,.05,0])),A=ce(Hs(T,ce(Za(h,1)))),k=ce(Hs(T,A)),E=n*(.8+.4*h());d.card(C,k,A,E,E,u,p,{anchor:.5,flex:.25+.2*h()})}return d.arrays()}function vn({r:e,h:t,seed:a,layer:o,cards:s,lean:r=.35,wide:n=1,segments:i=2}){const c=new ra,l=gt(a),f=d=>({normal:ce([d[0]/e*.5,.9,d[2]/e*.5]),ao:.42+.58*nt(0,.6,d[1]/t)});for(let d=0;d<s;d++){c.at=$a(d,.29);const h=d*2.39996,u=Math.cos(h),p=Math.sin(h),g=d/s,v=e*.35*Math.sqrt(g),m=r*(.25+1.25*g),x=ce([u*m,1,p*m]);c.card([u*v,-.04,p*v],x,ce([-p,(l()-.5)*.3,u]),t*(.93+.24*l()-.11*g),e*1.5*n,Be[o],f,{segments:i,bend:.035+.21*g,flex:.45+.21*g})}return c.arrays()}function s0({r:e,h:t,seed:a,blades:o,width:s,up:r=.2,stem:n=0}){const i=new ra,c=gt(a);n&&i.tube([[0,-.1,0],[0,n,0]],[.12,.1],6,Be.barkPalm,{tile:.5});for(let l=0;l<o;l++){i.at=$a(l,.41)*.8;const f=(l+.5)/o,d=l*2.39996,h=r+1.2*(1-f),u=ce([Math.cos(d)*Math.cos(h),Math.sin(h),Math.sin(d)*Math.cos(h)]),p=g=>({normal:ce([g[0]/e*.7,.8,g[2]/e*.7]),ao:.5+.5*nt(.05,.7,Math.hypot(g[0],g[1]-n,g[2])/e)});i.card([0,n+.02,0],u,[-Math.sin(d),0,Math.cos(d)],Math.max(e,t)*(.85+.25*c()),s,Be.blade,p,{segments:2,bend:-.1+.22*f,flex:.1,leaf:.4})}return i.arrays()}function Ro({r:e,h:t,seed:a,rough:o=.2,ribs:s=0,leaf:r=0},n,i){const c=new ra,l=gt(a),f=Array.from({length:5},()=>l()*6.28),d=[];for(let h=0;h<=n;h++){const u=[],p=h/n*Math.PI*.62;for(let g=0;g<=i;g++){const v=g/i*Math.PI*2,m=1+o*(.5*Math.sin(v*2+f[0]+p*2)+.3*Math.sin(v*3+f[1]-p*3)+.2*Math.sin(v*5+f[2]+p*5))+(s?.09*Math.cos(v*s):0),x=[Math.cos(v)*Math.sin(p),Math.cos(p),Math.sin(v)*Math.sin(p)];u.push(c.vertex([x[0]*e*m,x[1]*t*m,x[2]*e*m],ce([x[0]/e,x[1]/t,x[2]/e]),g/i*2,h/n,r?Be.solid:Be.barkSmooth,.6+.4*Gs(x[1]+.4,0,1),0,r,[0,t*.2,0],.75))}d.push(u)}for(let h=0;h<n;h++)for(let u=0;u<i;u++)c.quadIndex(d[h][u],d[h][u+1],d[h+1][u+1],d[h+1][u]);return c.arrays()}const r0=e=>Math.sin(Math.PI*(.08+.84*e**.9))**.55,Hf=e=>Math.sin(Math.PI*(.12+.82*e**.72))**.6,Gf=e=>(.34+.66*nt(0,.62,e))*(1-.42*nt(.78,1,e)),mn=e=>Math.sin(Math.PI*(.12+.72*e**.8))**.42,n0=e=>Math.sin(Math.PI*(.1+.82*e))**.5*(.82+.18*nt(0,.4,e)),Wf=e=>Math.sin(Math.PI*(.1+.86*e**.8))**.65,Qf=e=>(1-.72*e)*(.62+.38*nt(0,.22,e)),f1={maple:{base:.2,profile:r0,clumps:34,clumpSize:.32,trunkRadius:.23,bark:"barkRough",twig:"twigMaple",clump:"clumpMaple",leaves:1180,twigSize:1.15,massEvery:4,seed:11},oak:{base:.2,profile:mn,clumps:36,clumpSize:.3,trunkRadius:.3,bark:"barkRough",twig:"twigOak",clump:"clumpOak",leaves:1140,twigSize:1.25,massEvery:4,seed:23,fork:.5,lean:.03},elm:{base:.24,profile:Gf,clumps:34,clumpSize:.28,trunkRadius:.25,bark:"barkRough",twig:"twigFine",clump:"clumpFine",leaves:1150,twigSize:1.25,massEvery:3,droop:-.3,seed:31,fork:.38,flat:.72},linden:{base:.16,profile:Hf,clumps:32,clumpSize:.36,trunkRadius:.19,bark:"barkSmooth",twig:"twigOval",clump:"clumpOval",leaves:1150,twigSize:1.02,massEvery:3,seed:43,fork:.78},birch:{base:.24,profile:Wf,clumps:28,clumpSize:.36,trunkRadius:.12,bark:"barkBirch",twig:"twigBirch",clump:"clumpBirch",leaves:1050,twigSize:.88,massEvery:4,droop:-.35,seed:53,fork:.86,barkTile:.7},cottonwood:{base:.24,profile:n0,clumps:38,clumpSize:.3,trunkRadius:.38,bark:"barkRough",twig:"twigBirch",clump:"clumpBirch",leaves:1120,twigSize:1.35,massEvery:3,seed:61,fork:.6,barkTile:1.5},ornamental:{base:.18,profile:r0,clumps:24,clumpSize:.36,trunkRadius:.1,bark:"barkSmooth",twig:"twigOval",clump:"clumpOval",leaves:950,twigSize:.72,massEvery:3,seed:71,fork:.45,barkTile:.6},liveoak:{base:.2,profile:mn,clumps:42,clumpSize:.25,trunkRadius:.38,bark:"barkRough",twig:"twigOval",clump:"clumpOval",leaves:1140,twigSize:1.42,massEvery:3,seed:83,fork:.3,flat:.7,lean:.04},eucalyptus:{base:.3,profile:n0,clumps:30,clumpSize:.27,trunkRadius:.27,bark:"barkSmooth",twig:"twigNarrow",clump:"clumpNarrow",leaves:1250,twigSize:1.35,massEvery:3,droop:-.5,seed:97,fork:.6,flat:.85,lean:.035},mesquite:{base:.2,profile:mn,clumps:28,clumpSize:.3,trunkRadius:.13,bark:"barkRough",twig:"twigPinnate",clump:"clumpPinnate",leaves:1e3,twigSize:.95,massEvery:2,droop:-.15,seed:101,fork:.22,flat:.62,lean:.08,barkTile:.7},pine:{base:.3,profile:Qf,clumps:36,clumpSize:.31,trunkRadius:.23,bark:"barkPine",twig:"twigPine",clump:"clumpPine",leaves:1150,twigSize:1.08,massEvery:3,droop:.12,seed:113,fork:.96,flat:.56,lean:.012,tier:9}},d1={spruce:{base:.04,whorls:27,perWhorl:8,taper:.86,slope:-.36,tipLift:.36,boughWide:.78,trunkRadius:.17,bark:"barkRough",twig:"twigSpruce",clump:"clumpSpruce",seed:131,midStep:1},fir:{base:.14,whorls:36,perWhorl:8,taper:.74,slope:-.5,tipLift:.24,boughWide:1,trunkRadius:.42,bark:"barkPine",twig:"twigCedar",clump:"clumpCedar",seed:149,midSkirt:4,barkTile:1.6}};function Vf(e){const[t,a]=ma[e];return{near:kf(Ef({...f1[e],H:t,R:a}))}}function jf(e){const[t,a]=ma[e];return{near:zf(If({...d1[e],H:t,R:a}))}}const Kt=e=>({near:e}),lr=(e,t)=>({near:e,far:t}),qf={...Object.fromEntries(Object.entries(f2()).map(([e,t])=>[e,t.build])),cypress(e,t){return{near:Ff({H:e,R:t,seed:163,bark:"barkRough"},150,.19,"twigCedar")}},featherpalm(e,t){return{near:Nf({H:e,R:t,crownY:e*.8,trunk:.2,fronds:30,seed:173,fill:[]},2)}},fanpalm(e,t){return{near:Of({H:e,R:t,crownY:e*.88,trunk:.19,fronds:54,seed:181,fill:[]},2)}},joshua:(e,t)=>lr(o0(e,t,8,28),o0(e,t,4,10)),saguaro(e,t){return{near:Uf({H:e,seed:191,fill:[]},2)}},boxwood:(e,t)=>Kt(Bo({rx:t,ry:e*.5,rz:t,y:e*.5,seed:3,layer:"shrub",size:.62},90)),shrub:(e,t)=>Kt(Bo({rx:t,ry:e*.5,rz:t,y:e*.54,seed:5,layer:"shrub",size:.8,stems:5,lumpy:.34},110)),juniper:(e,t)=>Kt(Bo({rx:t,ry:e*.5,rz:t,y:e*.42,seed:7,layer:"twigCedar",size:.8},80)),hedge:(e,t)=>Kt(Bo({rx:t,ry:e*.5,rz:.42,y:e*.5,seed:9,layer:"shrub",size:.6,box:1},96)),sapling:(e,t)=>Kt(Bo({rx:t,ry:e*.44,rz:t,y:e*.55,seed:13,layer:"twigFine",size:1.1,stems:4,lumpy:.5},88)),creosote:(e,t)=>Kt(Bo({rx:t,ry:e*.5,rz:t,y:e*.52,seed:15,layer:"clumpPinnate",size:.95,stems:6},58)),bunchgrass:(e,t)=>Kt(vn({r:t,h:e,seed:17,layer:"grass",cards:16})),flowers:(e,t)=>Kt(vn({r:t,h:e,seed:19,layer:"flower",cards:9,lean:.5,wide:.75})),fern:(e,t)=>Kt(vn({r:t,h:e,seed:21,layer:"twigPinnate",cards:13,lean:.8,wide:.85})),agave:(e,t)=>Kt(s0({r:t,h:e,seed:23,blades:30,width:.2})),yucca:(e,t)=>Kt(s0({r:t,h:t,seed:25,blades:44,width:.07,up:-.3,stem:e*.5})),barrel:(e,t)=>lr(Ro({r:t,h:e*.9,seed:27,rough:.03,ribs:10,leaf:1},7,30),Ro({r:t*pn("barrel","far"),h:e*.9,seed:27,rough:.03,leaf:1},4,9)),mulch:(e,t)=>lr(Ro({r:t,h:e,seed:31,rough:.2,leaf:1},4,14),Ro({r:t*pn("mulch","far"),h:e,seed:31,rough:.2,leaf:1},3,9)),rock:(e,t)=>lr(Ro({r:t,h:e*.8,seed:29,rough:.42},6,12),Ro({r:t*pn("rock","far"),h:e*.8,seed:29,rough:.42},3,7))},Yf={saguaro:[.3,.42,.2],barrel:[.34,.44,.2],rock:[.7,.66,.62],mulch:[.15,.088,.05],flowers:[.62,.62,.62],bunchgrass:[.72,.74,.66]};function Kf(e){return f1[e]?Vf(e):d1[e]?jf(e):qf[e](...ma[e])}const Zn={high:{tree:{full:24,cuts:[36,54,78],out:[102,120],impostor:[88,102]},shrub:{full:20,cuts:[34,60],out:[190,260],near:[0,0,24,36],far:[24,36,190,260]}},balanced:{tree:{full:17,cuts:[26,40,56],out:[72,84],impostor:[60,72]},shrub:{full:14,cuts:[24,44],out:[150,210],near:[0,0,16,27],far:[16,27,150,210]}},low:{tree:{full:12,cuts:[18,28,40],out:[52,61],impostor:[43,52]},shrub:{full:10,cuts:[17,32],out:[100,145],near:[0,0,11,19],far:[11,19,100,145]}}},Xf={tree:Ai,shrub:2},Zf=1.6,Jf={tree:.05,shrub:.16},i0=(e,t,a)=>/^(spruce|fir|cypress)$/.test(e)?{full:a.full*1.15,thin:1,least:.3}:{full:a.full,thin:Zf,least:Jf[t]},l0=(e,{full:t,thin:a,least:o})=>Math.min(1,Math.max(o,(t/Math.max(e,t))**a)),_f={high:{cuts:[34,50],out:[76,90],impostor:[64,76]},balanced:{cuts:[26,38],out:[54,64],impostor:[45,54]},low:{cuts:[18,28],out:[40,47],impostor:[33,40]}},c0=(e,t)=>/^(spruce|fir|cypress)$/.test(t)?{...e.tree,..._f[Object.keys(Zn).find(a=>Zn[a]===e)??"balanced"]}:e.tree;function f0(e){const t=new ze,a=e.position.length/3,o=new Int8Array(a*4);for(let s=0;s<a;s++)o.set(e.normal.subarray(s*3,s*3+3),s*4);return t.setAttribute("position",new pe(e.position,3)),t.setAttribute("normal",new pe(o,4,!0)),t.setAttribute("uv",new pe(e.uv,2)),t.setAttribute("vegRoot",new pe(e.root,4)),t.setAttribute("vegData",new pe(e.data,4,!1)),t.setAttribute("vegRank",new pe(e.rank??new Float32Array(a),1)),t.setIndex(new pe(e.index,1)),t}function $f(e,t){const a=new ze;for(const o of Object.keys(e.attributes))a.setAttribute(o,e.getAttribute(o));return a.setIndex(new pe(e.index.array.subarray(0,t*3),1)),a}function ed(e,t){let a=0,o=e.length;for(;a<o;){const s=a+o>>1;e[s]<t?a=s+1:o=s}return a}function td(e){let t=0,a=0;for(let o=0;o<e.position.length;o+=3)t=Math.max(t,Math.hypot(e.position[o],e.position[o+2])),a=Math.max(a,e.position[o+1]);return{r:t,h:a}}async function ad({renderer:e,uniforms:t=pf(),base:a="assets/vegetation/",textureSize:o=512,quality:s="balanced",tiers:r=Zn[s]}={}){const n=performance.now(),i=await uf({size:o,base:a}),c=performance.now(),l={},f=[],d={triangles:{}};for(const g of[...Yn,...d2]){const v=Yn.includes(g)?"tree":"shrub",m=Kf(g),[x]=ma[g],b=v==="tree"?c0(r,g):r[v],M=Object.hasOwn(h2,g.replace(/End$/,"")),y=M?x:Xf[v],C=new ee(x,y),T=[],A=v==="tree",k=v==="tree"?ma[g][1]:0,E=(R,I,B,P,O=new ve,{wind:w=!0,field:S=!1,fade:F=I}={})=>T.push({name:R,range:I,geometry:B,triangles:P,material:Xn({textures:i,uniforms:t,size:C,range:F,detail:O,wind:w,prepass:A,field:S,gain:Vr(g,"far"),spread:k}),prepass:A?gf({textures:i,uniforms:t,size:C,range:F,detail:O,wind:w}):null});if(m.far)for(const R of["near","far"]){const I=new ve(...b[R]);M&&s==="balanced"&&(R==="near"?I.set(0,0,8,16):I.set(8,16,74,145)),g.startsWith("vineyard")&&R==="far"&&(I.z=320,I.w=420),E(R,I,f0(m[R]),m[R].triangles,new ve(0,0,0,R==="far"?1:0),{wind:R==="near",field:M&&R==="far"})}else{const R=f0(m.near),{ranks:I}=m.near,B=i0(g,v,b),P=new ve(B.full,B.thin,a0(g),B.least),O=[0,...b.cuts,b.out[1]];for(let w=1;w<O.length;w++){const S=l0(O[w-1],B)*1.28,F=Math.min(I.length,ed(I,S+1e-4)),z=w===O.length-1,L=new ve(O[w-1],O[w-1],O[w],O[w]);E(w===1?"near":`d${O[w-1]}`,L,w===1?R:$f(R,F),F,P,{fade:new ve(0,0,z?b.out[0]:0,z?b.out[1]:0)})}}if(d.triangles[g]=Object.fromEntries(T.map(R=>[R.name,R.triangles])),l[g]={name:g,group:v,height:x,radius:ma[g][1],reference:y,tiers:T,tint:Yf[g]??null,shadow:v==="shrub"&&!M?{geometry:T[Math.min(1,T.length-1)].geometry,depth:vf({textures:i,uniforms:t})}:null},v==="tree"){const{r:R,h:I}=td(m.near),B=l0((b.impostor[0]+b.out[1])/2,i0(g,v,b));f.push({name:g,height:I,radius:m.far?R:R*1.04+.25,reference:y*I/x,geometry:T[0].geometry,gain:Vr(g,"impostor"),keep:m.far?1:B,grow:m.far?0:a0(g)})}}const h=performance.now(),u=Af(e,f,i);u.fades=f.map(g=>new ve(...c0(r,g.name).impostor,Tf(g.name),0));const p={index:u.index,atlas:u,range:new ee(...r.tree.impostor),material:t0({atlas:u,uniforms:t,range:new ve}),farMaterial:t0({atlas:u,uniforms:t,range:new ve,far:!0}),shadow:Cf({atlas:u,uniforms:t})};return d.ms={paint:c-n,geometry:h-c,bake:performance.now()-h},{forms:l,impostor:p,uniforms:t,textures:i,stats:d,renderer:e,dispose(){i.albedo.dispose(),i.surface.dispose(),u.dispose(),p.material.dispose(),p.farMaterial.dispose(),p.shadow.dispose();for(const g of Object.values(l)){g.shadow?.depth.dispose();for(const v of g.tiers)v.geometry.dispose(),v.material.dispose(),v.prepass?.dispose()}}}}const od=e=>111132.92-559.82*Math.cos(2*e)+1.175*Math.cos(4*e),sd=e=>111412.84*Math.cos(e)-93.5*Math.cos(3*e),xn=new WeakMap;function rd(e){if(!e?.mPerDegLon)return{sx:1,sz:1,ox:0,oz:0};if(xn.has(e))return xn.get(e);const t=(e.band??Math.floor(e.centerLat)+.5)*Math.PI/180,a=sd(t),o=od(t),s={sx:a/e.mPerDegLon,sz:o/e.mPerDegLat,ox:e.centerLon*a,oz:-e.centerLat*o};return xn.set(e,s),s}function nd(e,t=8192){const a=rd(e),o=s=>s-Math.floor(s/t)*t;return[a.sx,a.sz,o(a.ox),o(a.oz)]}const Ws={value:new ve(1,1,0,0)},Ig=e=>Ws.value.set(...nd(e)),Xe=256;function id(){const e=[];let t=7;const a=()=>(t=t*16807%2147483647,t/2147483647);for(let u=0;u<88;u++){const p=1.6+20*a()**1.7,g=(a()-.5)*2.5,v=Math.round(Math.cos(g)*p),m=Math.round(Math.sin(g)*p),x=Math.hypot(v,m);x&&e.push({kx:v,kz:m,amp:x**-1.45,slope:x*x/(x*x+18),phase:a()*6.283})}const o=new Float32Array(Xe*Xe),s=new Float32Array(Xe*Xe),r=new Float32Array(Xe*Xe),n=Math.PI*2/Xe,i=Float32Array.from({length:Xe*4},(u,p)=>Math.sin(p*n/4));for(const u of e)for(let p=0;p<Xe;p++)for(let g=0;g<Xe;g++){const v=Math.round((u.kx*g+u.kz*p+u.phase/n)*4),m=(v%(Xe*4)+Xe*4)%(Xe*4),x=i[m],b=i[(m+Xe)%(Xe*4)]*u.slope,M=p*Xe+g;r[M]+=x*u.amp,o[M]+=b*u.amp*u.kx,s[M]+=b*u.amp*u.kz}let c=0,l=0;for(let u=0;u<r.length;u++)c+=o[u]*o[u]+s[u]*s[u],l+=r[u]*r[u];c=Math.sqrt(c/r.length/2),l=Math.sqrt(l/r.length);const f=new Uint8Array(Xe*Xe*4),d=u=>Math.max(0,Math.min(255,Math.round(127.5+u*127.5)));for(let u=0;u<r.length;u++)f[u*4]=d(o[u]/c/3.2),f[u*4+1]=d(s[u]/c/3.2),f[u*4+2]=d(r[u]/l/3),f[u*4+3]=255;const h=new rs(f,Xe,Xe);return Object.assign(h,{wrapS:Fs,wrapT:Fs,minFilter:os,magFilter:ke,generateMipmaps:!0,anisotropy:4}),h.needsUpdate=!0,h}const Va={mirror:{value:null},mirrorMatrix:{value:new xe},mirrorY:{value:0},mirrorOn:{value:0}};let ld=null;const cd=()=>ld??={waves:{value:id()}},bn=(e,t)=>`${e}[10](${t.map(a=>a.toFixed(3)).join(",")})`,fd=[1,1.6,1.1,1.5,1,1.3,.8,.45,.2,1.1],dd=[.8,.36,.8,.5,.4,.42,.95,1.25,.22,.25],hd=`
varying vec3 vGround;
#ifndef FAR_WATER
varying vec4 vBody,vMotion,vRimA,vRimB;
#endif
varying vec4 vTone;
uniform float time,wRain,wWet;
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
const float wExtinct[10]=${bn("float",fd)};
const float wWind[10]=${bn("float",dd)};
const float wFreeze[10]=${bn("float",Zc)};
float wIce=0.,wIceSnow=0.,wDrift=.5,wMargin=0.,wBed=0.,wContact=0.;
vec4 wBody,wMove;vec2 wLeaf=vec2(.5);float wSlack,wFoam,wSpread,wMat,wFine;
// One explicit level for every lookup, so a layer that cannot be seen can be skipped outright.
vec4 wT(vec2 uv,float scale){return textureLod(waves,uv,max(0.,wFine-log2(scale)));}
vec2 wSlope;
float wHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wHash(i),wHash(i+vec2(1,0)),f.x),mix(wHash(i+vec2(0,1)),wHash(i+vec2(1,1)),f.x),f.y);}
vec2 wRot(vec2 p,float c,float s){return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
// The footprint of a grazing pixel is long in just one direction. Keep its
// short axis sharp, even in a conditional sample. Transform slopes back to
// lake coordinates so the crests agree with their direction of travel.
vec2 wDx,wDy;
vec2 wLayer(vec2 p,float scale,vec2 drift,vec2 turn){
  mat2 r=mat2(turn,vec2(-turn.y,turn.x));
  vec2 slope=textureGrad(waves,r*p/scale+drift*time,r*wDx/scale,r*wDy/scale).xy*2.-1.;
  return (slope*r)*3.2;
}
// Two phases of the same pattern carried by the current, cross-faded, so it streams without stretching.
vec2 wCarried(vec2 p,float scale,vec2 flow,vec2 drift,vec2 turn){
  float span=3.2,a=fract(time/span),b=fract(time/span+.5);
  return mix(wLayer(p-flow*(a-.5)*span,scale,drift,turn),wLayer(p-flow*(b-.5)*span+scale*.37,scale,drift,turn),abs(a*2.-1.));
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
`,ud=`
  {
    float range=length(vViewPosition);
    #ifdef FAR_WATER
      wBody=vec4(9.,-60.,floor(vTone.w*255.+.5),1.);wMove=vec4(0.);
    #else
      wBody=vBody;wMove=vMotion;
    #endif
    int code=int(clamp(wBody.z+.5,0.,9.));
    vec2 p=vGround.xz;
    wDx=dFdx(p);wDy=dFdy(p);
    vec2 foot=vec2(length(wDx),length(wDy));
    #if NUM_RECT_AREA_LIGHTS > 7
    {
      // Ice in metres as season.js iceAt has it: thickest by the shore, none on the sea, little on running water.
      float k=wFreeze[code],off0=max(0.,-wBody.y),deep=max(.1,wBody.x),depth=rectAreaLights[7].color.y;
      #ifdef FAR_WATER
      off0=60.;deep=3.;
      #endif
      if (depth>0. && k>0.) {
        float thick=depth*k*(1.+.12*exp(-off0/9.))-.05*(1.-exp(-off0/30.))*min(1.4,deep/3.)*(k<1.?1.6:1.)-length(wMove.xy)*.3;
        float px0=max(foot.x,foot.y),rag=mix(snNoise(p*.09+3.)*.6+snNoise(p*.43)*.4,.5,smoothstep(2.,12.,px0));
        wIce=smoothstep(.0,.03,thick+(rag-.5)*.036);
        if (wIce>0.) {
          // Long drifts stay legible farther out than the loose snow streaks.
          // The rough margin retains a broken band of darker refrozen slush.
          vec2 wind=wRot(p*uAnchor.xy+uAnchor.zw,.8,.6);
          float broad=mix(snNoise(wind*vec2(.009,.032)),.5,smoothstep(9.,36.,px0));
          float streak=mix(snNoise(wind*vec2(.042,.31)+broad*2.),.5,smoothstep(.8,4.,px0));
          wDrift=broad*.54+streak*.24+rag*.22;
          wMargin=1.-smoothstep(.3,1.6+rag*3.+broad*2.,off0);
          float held=snowCover(snowLie(vGround),snowField(p,px0),1.,.4)*smoothstep(.04,.12,thick);
          float scoured=smoothstep(.28,.65,wDrift);
          wIceSnow=held*(.18+.77*scoured)*(1.-.7*wMargin)*(1.-.22*wWet*(1.-scoured));
        }
      }
    }
    #endif
    float wide=max(max(foot.x,foot.y),1e-4),thin=max(min(foot.x,foot.y),1e-4),px=exp2(mix(log2(thin),log2(wide),.6)),off=-wBody.y;
    wFine=log2(px*256.);
    // Wind builds with fetch and drops in the lee of the bank.
    vec2 windField=vec2(wT(p/190.+time*vec2(.0035,.0012),190.).z,wT(wRot(p,.77,.64)/437.-time*vec2(.0011,.0016),437.).z);
    float gust=dot(windField,vec2(.5));
    // Beyond the horizon of detail the gust pattern settles too, so its repeat is never seen.
    gust=mix(gust,.5,smoothstep(420.,1500.,range));
    float amp=wWind[code]*mix(.42,1.,smoothstep(.0,.55,wBody.w))*mix(.5,1.,smoothstep(0.,22.,off))*mix(.55,1.35,smoothstep(.3,.72,gust));
    vec2 flow=wMove.xy;
    float pace=length(flow);
    // Long swells steer the short ripples. Perturb phase in metres, with
    // different bearings for each band, so neighbouring repeats drift apart.
    vec2 swell=windField-.5;
    vec2 q=p+vec2(1.8,3.2)*swell;
    vec2 s=vec2(0.);
    float near=1.-smoothstep(60.,190.,range),mid_=1.-smoothstep(130.,400.,range),big=1.-smoothstep(170.,640.,range);
    #ifndef FAR_WATER
    if (near>0. && wIce<1.) {
      vec2 riff=q+wRot(swell,.28,-.96)*1.3;
      vec2 fine=pace>.04?wCarried(riff,2.39,flow,vec2(.05,.018),vec2(.96,-.28)):wLayer(riff,2.39,vec2(.14,-.034),vec2(.96,-.28));
      vec2 mid=pace>.04?wCarried(q,6.13,flow,vec2(.02,.03),vec2(.8,.6)):wLayer(q,6.13,vec2(.068,.052),vec2(.8,.6));
      s+=(fine*.044+mid*.041)*near;
      if (wRain>.01 && range<80.) {
        float drops=wRain*(1.-smoothstep(32.,80.,range))*(1.-smoothstep(.03,.19,px));
        s+=wLayer(riff,.93,vec2(.31,-.27),vec2(.6,-.8))*.085*drops;
      }
    }
    if (mid_>0. && wIce<1.) s+=wLayer(p-wRot(swell,.6,.8)*2.1,19.7,vec2(.029,.013),vec2(.94,-.34))*.034*mid_;
    if (big>0. && wIce<1.) s+=(wLayer(q,53.,vec2(.011,.008),vec2(.8,.6))+wLayer(p,89.,vec2(.007,-.009),vec2(-.36,.93)))*.017*big*mix(.4,1.5,gust);
    #endif
    s*=amp*(1.-wIce);
    s*=1.+wMove.z*2.2;
    // Slope lost to the pixel or to distance comes back as roughness.
    float lost=.00194*smoothstep(.1,.7,px/.58)+.00168*smoothstep(.1,.7,px/1.5)+.00116*smoothstep(.1,.7,px/4.8)+.0007*smoothstep(.1,.7,px/15.);
    lost=max(lost,(1.-near)*.00362+(1.-mid_)*.00116+(1.-big)*.0007)*amp*amp;
    wSpread=sqrt(lost)*2.2;
    // Breakers: crests roll in, steepen and spill.
    wFoam=0.;
    wMat=0.;
    #ifndef FAR_WATER
    #ifndef DEEP_WATER
    float beach=wMove.w;
    vec2 toShore=vec2(dFdx(wBody.y),dFdy(wBody.y)),gx=dFdx(p),gy=dFdy(p);
    float det=gx.x*gy.y-gx.y*gy.x;
    vec2 grad=abs(det)>1e-9?clamp(vec2(toShore.x*gy.y-toShore.y*gx.y,toShore.y*gx.x-toShore.x*gy.x)/det,-1.,1.):vec2(0.);
    if (off<16.) {
      float shallows=(1.-smoothstep(.12,1.85,wBody.x))*(1.-smoothstep(6.,16.,off));
      wBed=(vTone.w*2.-1.)*shallows;
      // Sediment collects in the lee of a bank. Keep it off the surf
      // and fade before its uneven edge falls below a pixel. Use an
      // Earth-fixed field so wind and mirror motion cannot drag it.
      if (off<2. && near>0. && beach<1.) {
        float silt=wNoise((p*uAnchor.xy+uAnchor.zw)*.69);
        wContact=near*(1.-beach)*(1.-smoothstep(.1,.49+1.35*silt,off))*
          (1.-smoothstep(.2,1.2,wide))*(.48+.52*silt);
      }
      // Ripples turn parallel to the bank and die among emergent vegetation.
      s=mix(s,grad*dot(grad,s),shallows*.39);
      s*=1.+min(0.,wBed)*.55-.21*wContact;
    }
    if (beach>.02 && off>-10.) {
      float bend=wT(p/131.,131.).z;
      float phase=off/12.5+time*.145+bend*.75,crest=fract(phase),set=textureLod(waves,vec2(floor(phase)*.137,p.x*.004+p.y*.003),0.).z;
      float zone=smoothstep(29.,15.,off)*smoothstep(-1.,3.,off),lace=wT(p/5.3+time*.012,5.3).z*.42+wT(wRot(p,.6,.8)/1.9-time*.02,1.9).z*.36+wT(wRot(p,.28,-.96)/.83+time*.03,.83).z*.26*near+.13*(1.-near);
      float spill=smoothstep(.0,.05,crest)*(1.-smoothstep(.06,mix(.22,.75,smoothstep(26.,4.,off)),crest));
      wFoam=beach*zone*spill*smoothstep(.5,.68,lace+spill*.26)*smoothstep(.25,.5,set)*(1.-smoothstep(260.,620.,range)*.65);
      s+=grad*beach*zone*(smoothstep(.0,.06,crest)-smoothstep(.86,1.,crest)*.6-.12)*.16;
    }
    if (wMove.z>.01) wFoam=max(wFoam,min(.8,wMove.z)*smoothstep(.47,.7,wLace(p,flow)+wMove.z*.07)*mix(1.,.6,smoothstep(120.,420.,range)));
    #endif
    // A breath of foam where waves lap an open shore.
    if (wBody.x<.3 && near>0.) wFoam=max(wFoam,near*.55*amp*smoothstep(.4,.9,wBody.w)*smoothstep(.17,.02,abs(wBody.x-.05-.035*sin(time*1.3+gust*21.)))*smoothstep(.46,.62,wT(p/1.3+time*.03,1.3).z));
    // Floating plants: rafts with ragged rims that fray into specks and lie still. The outline comes from noise at four
    // unrelated scales, so neither the mesh nor the reading shows; each scale settles to its mean with distance.
    if (vTone.z>.012 && wIce<1.) {
      vec2 pa=p*uAnchor.xy+uAnchor.zw; // fixed on the Earth (render/anchor.js)
      float broad=wNoise(pa*.031)*.5+wNoise(pa*.083+7.)*.32+wNoise(pa*.21+3.)*.18,fray=mix(.5,wNoise(pa*.74+11.)*.6+wNoise(pa*2.1)*.4,1.-smoothstep(.2,1.2,px));
      float speck=px<.3?mix(wNoise(pa*7.3+5.)*.55+wNoise(pa*19.)*.45,.5,smoothstep(.03,.3,px)):.5;
      float field=min(vTone.z,.73)+(broad-.5)*1.23+(fray-.5)*.68,soft=.095+.23*smoothstep(.15,2.5,px);
      float raft=smoothstep(.5-soft,.5+soft,field+(speck-.5)*.2);
      // Loose leaves round the rafts.
      float loose=smoothstep(.22,.5,field)*smoothstep(.6,.72,speck)*(1.-smoothstep(.04,.25,px));
      wMat=max(raft*mix(.58,.94,smoothstep(.25,.71,fray*.65+speck*.35)),loose*.75)*smoothstep(.012,.1,vTone.z);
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
      tone=mix(tone,vec3(.037,.053,.022),max(0.,-wBed)*.67);
      tone+=vec3(.032,.037,.012)*max(0.,wBed);
      // A short green path through clear shallows. Silt, plants and
      // deep water keep the tint read from the overhead survey.
      float shallows=(1.-smoothstep(.5,3.,body))*(1.-smoothstep(.24,1.16,vTone.x));
      tone+=vec3(.002,.034,.019)*shallows*smoothstep(.04,.42,body);
      if (code==7) tone=mix(tone,vec3(.032,.105,.094),(1.-smoothstep(4.,60.,off))*.62);
      tone*=mix(.86,1.12,gust);
      if (wMat>0.) tone=mix(tone,mix(mix(vec3(.07,.112,.028),vec3(.128,.172,.045),smoothstep(.3,.7,wLeaf.x)),vec3(.145,.145,.06),smoothstep(.5,.72,wLeaf.y)*.55),wMat);
      diffuseColor.rgb=mix(tone,vec3(.74,.77,.78),wFoam);
    #else
      // Far out the sky is nearly all that is seen of it: every water takes one colour before the outer ring, which knows none, begins.
      diffuseColor.rgb=mix(wTone(mix(vTone.xy,vec2(.5,.2),smoothstep(700.,2700.,range)))*mix(.86,1.12,gust),vec3(.098,.145,.04),vTone.z*.5);
    #endif
  }
`,pd=`
  vec3 geometryNormal=normal,geometryViewDir=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
  roughnessFactor=mix(min(.42,sqrt(roughness*roughness+wSpread*wSpread*.35)),.9,max(wFoam,wMat));
  roughnessFactor=mix(roughnessFactor,mix(.21,.86,wIceSnow),wIce);
  // ambientLightColor carries the down-sun horizon in this renderer.
  // Adding it here would light the lake twice and turn it orange at dusk.
  vec3 irradiance=vec3(0.),radiance=vec3(0.),sunColor=vec3(0.);
  #if defined( USE_LIGHT_PROBES )
    irradiance=getLightProbeIrradiance(lightProbe,geometryNormal);
  #else
    irradiance=getAmbientLightIrradiance(ambientLightColor);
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
`,gd=`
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
      float range=length(vViewPosition),hold=mirrorOn*(1.-smoothstep(.12,.5,abs(vGround.y-mirrorY)))*(1.-smoothstep(260.,520.,range))*(1.-wFoam)*(1.-wIce);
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
      haze=1.-exp(-wExtinct[code]*(1.-.36*wBed)*max(0.,wBody.x)*(.55+.75/slant));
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
    totalWater*=1.-wContact*vec3(.22,.23,.29);
    if (wIce>0.) {
      // Black ice where it is new, grey where it is old and white where snow lies on it; it holds the sky dully.
      vec2 p=vGround.xz;
      float seam=(1.-smoothstep(.0,.032,abs(wNoise(p*.35)-.5)))*(1.-smoothstep(.1,1.,exp2(wFine)/256.));
      vec3 albedo=mix(vec3(.045,.083,.1),vec3(.19,.29,.36),smoothstep(.24,.77,wDrift))*(1.-.26*seam);
      albedo=mix(albedo,vec3(.062,.096,.118),wMargin*.7);
      albedo=mix(albedo,vec3(.58,.67,.75),wIceSnow);
      vec3 sunLit=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.002));
      vec3 iceLit=albedo*(sunLit+amb)+radiance*mix(.06,.01,wIceSnow);
      totalWater=mix(totalWater,iceLit,wIce);
      #if !defined(FAR_WATER) && !defined(DEEP_WATER)
      diffuseColor.a=mix(diffuseColor.a,smoothstep(-.025,.04,wBody.x),wIce);
      wSlack=1.;
      #endif
    }
  }
`;function Di(e,{far:t=!1,deep:a=!1,mirror:o=!1}={}){const s=new Ma({color:"#ffffff",roughness:.07,metalness:0,envMapIntensity:1,transparent:!t&&!a,side:He});s.forceSinglePass=!0;const r={time:e,uAnchor:Ws,wRain:de.uRain,wWet:de.uWet,...cd(),...o?Va:{}};return o&&(s.defines={...s.defines,WATER_MIRROR:""}),t&&(s.defines={...s.defines,FAR_WATER:""}),a&&(s.defines={...s.defines,DEEP_WATER:""}),s.onBeforeCompile=n=>{Object.assign(n.uniforms,r),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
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
${hd}`).replace("#include <normal_fragment_maps>",ud).replace("#include <roughnessmap_fragment>","float roughnessFactor=roughness;").replace("#include <lights_physical_fragment>","").replace("#include <lights_fragment_begin>",pd).replace("#include <lights_fragment_maps>","").replace("#include <lights_fragment_end>",`vec3 totalWater;
${gd}`).replace("#include <opaque_fragment>",`outgoingLight=totalWater;
#include <opaque_fragment>`)},s.customProgramCacheKey=()=>`water${t?"-far":a?"-deep":""}${o?"-mirror":""}`,s.name=t?"water.far":a?"water.deep":"water",s.userData.far=t?null:()=>Di(e,{far:!0}),s}const d0=[.8,.45],vd=`
vec3 flagWave(vec3 p,float yaw,float t){
  float r=max(p.x,0.);
  if (r<=0.) return p;
  // Turn the cloth about its pole so it streams downwind, whatever way the piece was set.
  float th=atan(-${d0[1].toFixed(3)},${d0[0].toFixed(3)})-yaw,c=cos(th),s=sin(th);
  vec3 q=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);
  float phase=yaw*3.7,g=.75+.25*sin(t*.7+phase);
  float wave=sin(t*7.3-r*9.+phase)*.55+sin(t*11.1-r*14.+phase*1.3)*.25;
  q+=vec3(s,0.,c)*wave*r*.16*g;
  q.y-=r*r*.06*(1.-g);
  return q;
}`,md=`
float kHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float kNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kHash(i),kHash(i+vec2(1,0)),f.x),mix(kHash(i+vec2(0,1)),kHash(i+vec2(1,1)),f.x),f.y);}
// Coverage of a stroke of half width w at distance d, never thinner than a pixel: it pales instead.
float kInk(float d,float w,float px){float e=max(w,px*.7);return clamp((e-abs(d))/max(px,1e-4)+.5,0.,1.)*min(1.,w/e);}
float kBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
`;function xd(){const e=new Ma({roughness:.15,metalness:0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),t={uIce:de.uIce,uSnow:de.uSnow};return e.onBeforeCompile=a=>{Object.assign(a.uniforms,t),a.vertexShader=a.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 aRink;uniform float uIce;varying vec4 vRink;varying vec2 vLocal;varying vec3 vAt;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        vRink=aRink;vLocal=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;
        // Ice thickens as it freezes; with none at all there is nothing to draw.
        transformed.y+=uIce*.04;
        if (uIce<.002) transformed=vec3(0.,-1e5,0.);`),a.fragmentShader=a.fragmentShader.replace("#include <common>",`#include <common>
${md}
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
      }`).replace("#include <roughnessmap_fragment>","float roughnessFactor=kRough;")},e.customProgramCacheKey=()=>"rec-rink",e.name="rink",e}const bd=`
float rHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x),mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x),f.y);}
float rFbm(vec2 p){return rNoise(p)*.55+rNoise(p*2.17+5.2)*.3+rNoise(p*4.6+1.7)*.15;}
float rBand(float x,float a,float b,float w){w=max(w,1e-5);return clamp((x-a)/w+.5,0.,1.)-clamp((x-b)/w+.5,0.,1.);}
// Filtered line of relative width t at each integer; fades to its mean when too small to see.
float rLine(float x,float t,float w){float s=fract(x+.5)-.5;return mix(rBand(s,-t*.5,t*.5,w),t,smoothstep(.35,.8,w));}
// Fine grain that disappears before it can shimmer.
float rFine(vec2 p,float px){return px>.5?.5:mix(rNoise(p),.5,smoothstep(.22,.5,px));}
`,wd=()=>{const e=[];for(const t of Kn)for(const a of t)e.push(new V(...v2(a)));return e};function vs(e,t,{vertexPars:a="",vertex:o="",pars:s="",color:r="",rough:n="",uniforms:i={}}){e.onBeforeCompile=l=>{Object.assign(l.uniforms,i),l.vertexShader=l.vertexShader.replace("#include <common>",`#include <common>
${a}`).replace("#include <begin_vertex>",`#include <begin_vertex>
${o}`),l.fragmentShader=l.fragmentShader.replace("#include <common>",`#include <common>
${bd}
${s}
float gRough=.8,gMetal=0.;vec3 gBump=vec3(0.),gGlow=vec3(0.);`).replace("#include <color_fragment>",r).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRough;").replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=gGlow;").replace("#include <metalnessmap_fragment>","float metalnessFactor=gMetal;").replace("#include <normal_fragment_maps>","normal=normalize(normal+(viewMatrix*vec4(gBump,0.)).xyz);")},e.customProgramCacheKey=()=>"rec-"+t,e.name=t;const c={piece:"thing",build:"thing",surface:"land",paint:"marks"}[t];return c?wa(e,c):e}function h1(){const e={uScheme:{value:wd()},uNight:de.uNight,uTime:de.uTime};return vs(new Ma({vertexColors:!0}),"piece",{uniforms:e,vertexPars:`attribute vec2 aVariant;uniform vec3 uScheme[${Kn.length*6}];uniform float uTime;varying vec3 vTone;varying float vClass;varying vec3 vLocal;
${vd}`,vertex:`
      vTone=color;vClass=uv.y;vLocal=position;
      #ifdef USE_INSTANCING
      if (uv.y>7.5) transformed=flagWave(transformed,atan(-instanceMatrix[0].z,instanceMatrix[0].x),uTime);
      #endif
      if (uv.x>.5) vTone=uScheme[int(clamp(aVariant.x,0.,${Kn.length-1}.)+.5)*6+int(uv.x-.5)];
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
      }`})}function u1({instanced:e=!1}={}){const t=new Ma({transparent:!0,depthWrite:!1,side:He,vertexColors:!1});return vs(t,e?"fabric-i":"fabric",{vertexPars:e?"attribute vec2 aVariant;varying vec3 vNet;":"attribute float aPattern;varying vec3 vNet,vNetAt,vNetN;varying float vFar;",vertex:e?`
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
      }`})}function p1(){return vs(new Ma({vertexColors:!0}),"build",{uniforms:{uSnow:de.uSnow,uIce:de.uIce,uNight:de.uNight},vertexPars:"attribute vec2 aBuild;uniform float uSnow,uIce;varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;",vertex:"vTone=color*color;vUvM=uv;vBuild=aBuild;if (aBuild.x>11.5) {float k=smoothstep(.04,.55,min(uSnow,uIce*1.4));transformed.y-=2.2*(1.-k);}vAt=(modelMatrix*vec4(transformed,1.)).xyz;",pars:"varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;uniform float uNight;",color:`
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
      }`})}function yd(){return vs(new Ma({vertexColors:!0,roughness:1}),"surface",{vertexPars:"varying vec3 vTone,vAt;varying vec2 vKind;",vertex:"vTone=color*color;vKind=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;",pars:"varying vec3 vTone,vAt;varying vec2 vKind;",color:`
      {
        vec2 w=vAt.xz;
        float px=max(sqrt(length(dFdx(w))*length(dFdy(w)))*1.3,1e-4),code=floor(vKind.x+.5);
        bool profiled=vKind.x>15.05 && vKind.x<15.45;
        float seed=profiled || code>100.?0.:vKind.y;
        float broad=rFbm(w*.13+seed),mid=rFbm(w*.9+seed);
        vec3 c=vTone;
        gRough=.9;
        if (code>100.) {                                  // roundabout truck apron
          vec2 q=vKind-vec2(128.,0.);
          float radius=length(q),sector=atan(q.y,q.x)*(24./6.2831853);
          float joint=rLine(sector,.012,min(.5,fwidth(sector)));
          float rim=1.-smoothstep(.016,.026+fwidth(radius),radius-1.);
          c*=1.16+.18*broad+.08*mid-.35*joint+.21*rim;
          c*=1.-.27*rBand(radius,1.026,1.034,fwidth(radius));
        } else if (code<0.) {                              // curb ramp: ten rows of flat-topped domes per 61 cm module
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
        } else if (code==19.) {                           // playground pea gravel
          float stone=rFine(w*33.,px*33.)-.5,cluster=rFine(w*8.,px*8.)-.5;
          c*=.98+.16*(broad-.5)+.7*stone+.32*cluster;
          c*=1.+vec3(.13,.02,-.17)*cluster;
          gBump=vec3(stone,0.,cluster)*.28;gRough=1.;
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
          // Same anchors as the cuts. A few replaced panels stand out
          // from the smaller variations between consecutive pours.
          float pour=rHash(floor(q)),fade=1.-smoothstep(.16,.55,max(f.x,f.y));
          float seam=max(rLine(q.x,.018,f.x),rLine(q.y,.018,f.y));
          c*=1.+fade*(.069*(pour-.5)+.059*step(.946,pour)-.31*seam);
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
          // Coarser splinters and clusters remain legible after the fine
          // grain filters away. Both axes fade to the same median tint.
          float sliver=rFine(m*w*vec2(3.,13.),px*13.)-.5;
          float split=rFine(m*m*w*vec2(10.,2.7)+17.,px*10.)-.5;
          float warmth=rFine(w*2.5+13.,px*2.5)-.5;
          c*=1.+.43*sliver+.36*split+vec3(.25,.025,-.32)*(warmth+sliver);
          gRough=1.;gBump=vec3(a-b,0.,b-d)*.55*(1.-smoothstep(.008,.05,px))
            +vec3(sliver,0.,split)*.34;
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
        } else if (code<11.5 || code==18.) {              // mown grass, including golf rough
          float tuft=rFine(w*34.,px*34.)-.5;
          c*=.88+.2*broad;c*=1.+.4*tuft;c*=.92+.14*mid;
          c+=c*vec3(.16,.035,-.12)*(mid-.5);
          gBump=vec3(tuft,0.,mid-.5)*(.32*(1.-smoothstep(.015,.09,px)));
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
          vec2 dir=vec2(cos(seed),sin(seed)),across=vec2(-dir.y,dir.x);
          bool fair=code<15.5;
          float width=fair?5.2:code<16.5?1.5:2.1;
          float u=(profiled?vKind.y:dot(w,across))/width,fade=1.-smoothstep(.25,.9,fwidth(u));
          if (profiled) fade*=1.-smoothstep(15.1,15.4,vKind.x);
          float s=smoothstep(-.12,.12,abs(fract(u)-.5)-.25)*2.-1.;
          if (code>15.5 && code<16.5) {float t=dot(w,dir)/width;s=(s+(smoothstep(-.12,.12,abs(fract(t)-.5)-.25)*2.-1.))*.5;}
          // Reverse the sheen with the eye across successive mower passes.
          // On curved fairways recover the tangent from the fitted stripe field.
          vec2 dx=dFdx(w),dy=dFdy(w);
          vec2 grad=vec2(dFdx(u)*dy.y-dFdy(u)*dx.y,dFdy(u)*dx.x-dFdx(u)*dy.x);
          vec2 along=vec2(grad.y,-grad.x)*sign(dx.x*dy.y-dx.y*dy.x);
          vec2 look=cameraPosition.xz-w;
          float nap=clamp(dot(along,look)*inversesqrt(max(1.e-16,dot(along,along)*dot(look,look))),-1.,1.);
          c*=1.+s*fade*((fair?.045:.035)+nap*.055);
          float blade=rFine(w*(fair?46.:88.),px*(fair?46.:88.));
          c*=.9+.2*blade;c*=.91+.12*broad;c*=.95+.1*mid;
          c+=c*vec3(.17,.055,-.09)*(broad-.5);
          gBump=vec3(blade-.5,0.,mid-.5)*(.18*(1.-smoothstep(.012,.07,px)));
          gRough=.95;
        }
        diffuseColor.rgb=c;
      }`})}function Ad(){return vs(new Ma({vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),"paint",{vertexPars:"attribute vec3 aSide;varying vec3 vTone,vAt;varying float vWear,vCover,vSoft;",vertex:`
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
      }`})}function Md(e={}){const t={uTime:e.uTime??e.time??{value:0}};return vs(new Ma({roughness:.06,metalness:0}),"pool",{uniforms:t,vertexPars:"attribute vec4 aLaneFrame;attribute vec4 aLaneSize;varying vec4 vLane;varying vec4 vLaneSize;varying vec3 vAt;varying vec2 vPool;",vertex:"vAt=(modelMatrix*vec4(position,1.)).xyz;vPool=uv;vLane=aLaneFrame;vLaneSize=aLaneSize;",pars:"varying vec3 vAt;varying vec2 vPool;varying vec4 vLane;varying vec4 vLaneSize;uniform float uTime;",color:`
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
      }`})}function Sd({uniforms:e={}}={}){return{recSurface:yd(),recPaint:Ad(),recBuild:p1(),recFabric:u1(),recPool:Md(e),recRink:xd()}}const Dd=6,Cd=.79,Td=.95,Jo=(e,t,a,o)=>e.x*t+e.y*a+e.z*o;function g1(e,t){return e===!0||t===!0?!0:e?.length?t?.length?e.concat(t):e:t?.length?t:!1}function Ed(e,[t,a,o,s],{right:r,top:n,direction:i}){const c=Jo(r,t,a,o),l=Jo(n,t,a,o),f=Jo(i,t,a,o),d=e.half+s+e.texel*3,h=e.w+e.half+450;return Math.abs(c-e.x)<=d&&Math.abs(l-e.y)<=d&&f-s<=h&&f+s>=h-e.far}function h0(e,[t,a,o,s],{right:r,top:n,direction:i},c=0){const l=i.y;if(e.owed||!(l>.05))return!1;const f=Jo(r,t,a,o),d=Jo(n,t,a,o),h=Jo(i,t,a,o),u=Cd*e.half-s-3*(c+e.texel);return Math.abs(f-e.x)>u||Math.abs(d-e.y)>u?!1:h-(s+Dd)/l-s*Math.sqrt(1/(l*l)-1)>=e.w+e.half+450-Td*e.far}const Bd="fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))",v1=new WeakMap;function er(e,t){v1.set(e,t);const a=e.onBeforeCompile;e.onBeforeCompile=(s,r)=>{a?.(s,r),s.uniforms.dissolve={value:t},s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
varying float vDissolve;uniform float dissolve;`).replace("#include <project_vertex>",`#include <project_vertex>
        {
          vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
          vDissolve=1.-smoothstep(dissolve*.72,dissolve,distance(at,cameraPosition));
          if (vDissolve<=0.) gl_Position=vec4(2.,2.,2.,0.);
        }`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
varying float vDissolve;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
if (vDissolve<1. && vDissolve<=${Bd}) discard;`)};const o=e.customProgramCacheKey?.bind(e);return e.customProgramCacheKey=()=>`${o?o():""}|dissolve`,e}const u0=75,Rd=125,p0=64,cr=44,kd=6e3;function Id(e){if(e.count<4)return[e];const t=new Map,{data:a}=e;for(let n=0;n<e.count;n++){const i=Math.floor(a[n*ie]/p0)*8192+Math.floor(a[n*ie+2]/p0);t.has(i)||t.set(i,[]),t.get(i).push(n)}const o=a.slice(0,e.count*ie),s=[];let r=0;for(const n of t.values()){const i=r;for(const c of n)a.set(o.subarray(c*ie,(c+1)*ie),r++*ie);s.push({...e,count:n.length,data:a.subarray(i*ie,r*ie)})}return s}class Pd extends Map{add(t){return this.set(t,!0),this}at(t,a,o,s,r){const n=this.get(t);n!==!0&&(n?n.push(a,o,s,r):this.set(t,[a,o,s,r]))}}const g0=new gi,zd=new xe,co=new V;function Ld(e,t){const a=e.box,o=e.ys,s=Math.max(0,a[0]-co.x,co.x-a[2]),r=Math.max(0,a[1]-co.z,co.z-a[3]),n=Math.max(0,o[0]-co.y,co.y-o[1]);return s*s+n*n+r*r<=t}function wn(e,t,a,o){const s=e.prototypes?.[t],r=Math.max(Math.abs(a[o+4]),Math.abs(a[o+5]),Math.abs(a[o+6]));!s?.tall||s.wire||!Number.isFinite(r)||!e.fresh.at?e.fresh.add(t):e.fresh.at(t,a[o],a[o+1],a[o+2],s.tall*r+.5)}function Fd(e){const t=e.clone(),a=t.attributes.normal;if(a?.itemSize!==3||!(a.array instanceof Float32Array)||a.isInterleavedBufferAttribute)return t;const o=a.array;for(let r=0;r<o.length;r++)if(o[r]!==0&&o[r]!==1&&o[r]!==-1)return t;const s=new Int8Array(a.count*4);for(let r=0,n=0;r<o.length;r+=3,n+=4)s[n]=o[r]*127,s[n+1]=o[r+1]*127,s[n+2]=o[r+2]*127;return t.setAttribute("normal",new pe(s,4,!0))}class Pg{constructor(t,a,o={}){this.scene=t,this.prototypes=a,this.external=o,this.tiles=new Map,this.kinds=new Map,this.missing=new Set,this.dirty=new Set,this.fresh=new Pd,this.eye=null,this.sorted=null,this.view=!0,this.seen=null,this.unprimed=Object.keys(a)}add(t,a,o){const s=[];for(const r of a){const n=Object.entries(this.external).find(([c])=>r.kind.startsWith(c))?.[1];if(n){n.add(t,r,o);continue}if(!this.prototypes[r.kind]){this.missing.has(r.kind)||(this.missing.add(r.kind),console.warn("No prototype for",r.kind));continue}const i=this.prototypes[r.kind].range;for(const c of i&&i<600?Id(r):[r]){const l=[1/0,1/0,-1/0,-1/0],f=[1/0,-1/0,0];for(let h=0;h<c.count;h++){const u=h*ie,p=c.data[u],g=c.data[u+2],v=c.data[u+1];l[0]=Math.min(l[0],p),l[1]=Math.min(l[1],g),l[2]=Math.max(l[2],p),l[3]=Math.max(l[3],g),v>-5e4&&(f[0]=Math.min(f[0],v),f[1]=Math.max(f[1],v)),f[2]=Math.max(f[2],Math.abs(c.data[u+4]),Math.abs(c.data[u+5]),Math.abs(c.data[u+6]))}const d={...c,box:l,ys:f,near:!0,y:c.data[1]};this.eye&&(d.near=this.reach(d)<u0),s.push(d),this.packetChanged(d)}this.dirty.add(r.kind)}this.tiles.set(t,s)}packetChanged({kind:t,box:a,ys:o,count:s}){if(!s)return;const r=this.prototypes[t]?.tall,n=[(a[0]+a[2])/2,(o[0]+o[1])/2,(a[1]+a[3])/2,Math.hypot(a[2]-a[0],o[1]-o[0],a[3]-a[1])/2+(r??0)*o[2]+.5];!r||this.prototypes[t].wire||!n.every(Number.isFinite)?this.fresh.add(t):this.fresh.at(t,...n)}remove(t){for(const a of this.tiles.get(t)??[])this.dirty.add(a.kind),this.packetChanged(a);this.tiles.delete(t);for(const a of new Set(Object.values(this.external)))a.remove(t)}reach({kind:t,box:a}){const o=this.prototypes[t].range;if(!o)return-1/0;const s=Math.max(a[0]-this.eye[0],0,this.eye[0]-a[2]),r=Math.max(a[1]-this.eye[1],0,this.eye[1]-a[3]);return Math.hypot(s,r)-o}update(t){const{x:a,z:o}=t.position;if(!this.eye||Math.hypot(a-this.eye[0],o-this.eye[1])>12){this.eye=[a,o];for(const n of this.tiles.values())for(const i of n){const c=this.reach(i),l=i.near?c<Rd:c<u0;l!==i.near&&(i.near=l,this.dirty.add(i.kind))}}this.sort();for(let n=0;n<4&&this.unprimed.length;n++){const i=this.unprimed.pop();this.kinds.has(i)||this.dirty.add(i)}const s=performance.now()+2.2;let r=8;for(const n of this.dirty){if(!r--||r<7&&performance.now()>s)break;this.dirty.delete(n),this.rebuild(n)}this.look(t)}look(t){t.updateMatrixWorld();const a=this.seen?.m??new Float64Array(32);a.set(t.matrixWorldInverse.elements),a.set(t.projectionMatrix.elements,16),this.seen={camera:t,m:a},g0.setFromProjectionMatrix(zd.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse)),co.setFromMatrixPosition(t.matrixWorld);for(const o of this.kinds.values()){const s=o.seen,r=o.packets;if(!r)continue;let n=s.dirty;for(let c=0;c<r.length;c++){const l=r[c],f=!this.view||!l.sphere||g0.intersectsSphere(l.sphere)&&(!o.fade2||Ld(l,o.fade2))?1:0;f!==s.shown[c]&&(s.shown[c]=f,n=!0)}if(!n)continue;s.dirty=!1;let i=0;for(let c=0;c<r.length;c++)if(s.shown[c]){const{at:l,count:f}=r[c];s.matrix.array.set(o.matrix.array.subarray(l*16,(l+f)*16),i*16),s.color.array.set(o.color.array.subarray(l*3,(l+f)*3),i*3),s.variant.array.set(o.variant.array.subarray(l*2,(l+f)*2),i*2),i+=f}s.count=i;for(const c of o.meshes)c.count=i;if(i)for(const c of[s.matrix,s.color,s.variant])c.clearUpdateRanges(),c.addUpdateRange(0,i*c.itemSize),c.needsUpdate=!0}}sees(t){const a=this.seen;if(!this.view||a?.camera!==t)return!1;const o=t.matrixWorldInverse.elements,s=t.projectionMatrix.elements;for(let r=0;r<16;r++)if(o[r]!==a.m[r]||s[r]!==a.m[16+r])return!1;return!0}wholeFor(t,a){const o=t.geometry;let s=!1;const r=()=>{const l=a();t.instanceMatrix=l.matrix,t.instanceColor=l.color,o.attributes.aVariant=l.variant,t.count=l.count,s=!0},n=()=>{if(!s)return;const l=a().seen;t.instanceMatrix=l.matrix,t.instanceColor=l.color,o.attributes.aVariant=l.variant,t.count=l.count,s=!1},i=t.onBeforeShadow,c=t.onAfterShadow;t.onBeforeShadow=function(...l){r(),i.apply(this,l)},t.onAfterShadow=function(...l){c.apply(this,l),n()},t.onBeforeRender=(l,f,d)=>{this.sees(d)||r()},t.onAfterRender=n}sort(){const[t,a]=m2(),o=x2(),s=this.sorted;if(!Number.isFinite(t))return;const r=s?Math.hypot(t-s.x,a-s.y):1/0;if(!(s&&s.version===o&&r<cr*.7)){this.sorted={x:t,y:a,version:o};for(const[n,i]of this.kinds)i.heavy&&(this.dirty.add(n),(r>cr||s?.version!==o)&&this.fresh.add(n))}}rebuild(t){const a=[];let o=0;for(const h of this.tiles.values())for(const u of h)u.kind===t&&u.near&&(a.push(u),o+=u.count);const s=this.prototypes[t],r=s.parts??[s];let n=this.kinds.get(t);if(!n||n.capacity<o){if(n)for(const x of n.meshes)this.scene.remove(x),x.dispose(),x.geometry.dispose();const h=Math.ceil(Math.max(32,o)*1.5),u=new ka(new Float32Array(h*16),16),p=new ka(new Float32Array(h*3),3),g=new ka(new Float32Array(h*2),2),v={matrix:new ka(new Float32Array(h*16),16),color:new ka(new Float32Array(h*3),3),variant:new ka(new Float32Array(h*2),2),count:0,shown:null,dirty:!0};s.tall??=Math.max(...r.map(x=>(x.geometry.computeBoundingSphere(),x.geometry.boundingSphere.radius+x.geometry.boundingSphere.center.length())))*1.6,n={capacity:h,matrix:u,color:p,variant:g,seen:v,count:0,casts:r.some(x=>x.castShadow),triangles:r.reduce((x,b)=>x+(b.castShadow?(b.geometry.index?.count??b.geometry.attributes.position.count)/3:0),0),meshes:r.map(x=>{const b=new di(Fd(x.geometry),x.material,1);b.geometry.setAttribute("aVariant",v.variant);for(const[M,y]of[["wholeMatrix",u],["wholeColor",p],["wholeVariant",g]])b.geometry.setAttribute(M,y);return b.instanceMatrix=v.matrix,b.instanceColor=v.color,Object.assign(b,{frustumCulled:!1,castShadow:!!x.castShadow,receiveShadow:!0,matrixAutoUpdate:!1,renderOrder:x.renderOrder??0}),x.castShadow&&b2(b,()=>this.kinds.get(t)),this.wholeFor(b,()=>this.kinds.get(t)),this.scene.add(b),b})};const m=Math.max(...r.map(x=>v1.get(x.material)??1/0));n.fade2=Number.isFinite(m)?(m+1)**2:0,this.kinds.set(t,n)}const i=n.matrix.array,c=n.color.array,l=n.variant.array;let f=0;if(n.counts=null,n.heavy=n.casts&&o*n.triangles>kd,n.heavy){const h=[0,0,0,0];for(const u of a){const[p,g,v,m]=u.box,x=Math.hypot(v-p,m-g)/2+s.tall+cr;u.map=w2((p+v)/2,u.y,(g+m)/2,x),h[u.map]+=u.count}a.sort((u,p)=>u.map-p.map),Object.assign(n,{counts:[h[0],h[0]+h[1],h[0]+h[1]+h[2]],at:y2(n.at),room:cr-4})}for(const h of a){if(h.at=f,f+=h.count,h.sphere!==void 0)continue;const[u,p,g,v]=h.box,[m,x,b]=h.ys,M=Math.hypot(g-u,x-m,v-p)/2+s.tall*Math.max(1,b)*1.42+.5;h.sphere=[u,p,g,v,m,x,M].every(Number.isFinite)?new wo(new V((u+g)/2,(m+x)/2,(p+v)/2),M):null}f=0,n.packets=a,n.seen.shown=new Uint8Array(a.length),n.seen.dirty=!0;for(const{data:h,count:u}of a)for(let p=0;p<u;p++,f++){const g=p*ie,v=h[g+4],m=h[g+5],x=h[g+6],b=Math.cos(h[g+3]),M=Math.sin(h[g+3]),y=f*16;i[y]=b*(s.wire?1:v),i[y+1]=0,i[y+2]=-M*(s.wire?1:v),i[y+3]=0,i[y+4]=0,i[y+5]=s.wire?1:m,i[y+6]=0,i[y+7]=0,i[y+8]=M*x,i[y+9]=s.wire?m:0,i[y+10]=b*x,i[y+11]=0,i[y+12]=h[g],i[y+13]=h[g+1],i[y+14]=h[g+2],i[y+15]=1,c[f*3]=h[g+8],c[f*3+1]=h[g+9],c[f*3+2]=h[g+10],l[f*2]=h[g+7],l[f*2+1]=h[g+11]}n.count=o;const d=this.fresh.get(t);this.fresh.delete(t)&&(this.changed=g1(this.changed,d));for(const h of n.meshes)h.visible=o>0;if(o)for(const h of[n.matrix,n.color,n.variant])h.clearUpdateRanges(),h.addUpdateRange(0,o*h.itemSize),h.needsUpdate=!0}hide(t,a,o){for(const s of this.tiles.values())for(const r of s)if(r.kind===t)for(let n=0;n<r.count;n++){const i=n*ie;if(Math.abs(r.data[i]-a)<.02&&Math.abs(r.data[i+2]-o)<.02)return wn(this,t,r.data,i),r.data[i+4]=r.data[i+5]=r.data[i+6]=0,this.dirty.add(t),!0}return!1}hideWithin(t,{ring:a,y0:o,y1:s}){let r=1/0,n=1/0,i=-1/0,c=-1/0;for(const[f,d]of a)r=Math.min(r,f),n=Math.min(n,d),i=Math.max(i,f),c=Math.max(c,d);const l=.7;for(const f of this.tiles.get(t)??[])for(let d=0;d<f.count;d++){const h=d*ie,u=f.data[h],p=f.data[h+1],g=f.data[h+2];if(u<r-l||u>i+l||g<n-l||g>c+l||p<o-1||p>s+6||!f.data[h+5])continue;let v=!1,m=1/0;for(let x=0,b=a.length-1;x<a.length;b=x++){const[M,y]=a[b],[C,T]=a[x],A=C-M,k=T-y,E=Math.max(0,Math.min(1,((u-M)*A+(g-y)*k)/(A*A+k*k||1)));y>g!=T>g&&u<(C-M)*(g-y)/(T-y)+M&&(v=!v),m=Math.min(m,Math.hypot(u-M-A*E,g-y-k*E))}!v&&m>l||(wn(this,f.kind,f.data,h),f.data[h+4]=f.data[h+5]=f.data[h+6]=0,this.dirty.add(f.kind))}}changedAt(t,a,o=0){wn(this,t,a,o)}stats(){return Object.fromEntries([...this.kinds].map(([t,a])=>[t,a.count]))}}const Nd={value:0};function Od(){const e=new bt({color:"#ffffff"});return e.onBeforeCompile=t=>{t.uniforms.uUnder=Nd,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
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
      }`)},e.customProgramCacheKey=()=>"water-deep-bed",e}const Pe={c:"#eeeae0",s:7,m:Q},De={c:"#f5f0df",m:Q},fe={c:"#273138",m:Q},Z={c:"#bbc4c2",m:K},Bt={c:"#e0e3dd",m:K},Ge={c:"#b08458",m:ut},aa={c:"#968d79",m:we},Do={c:"#eddec4",m:Q},qa={c:"#a98b65",m:Q},Ja={c:"#5e7d87",m:K},ln={c:"#254961",m:Q},m1={c:"#8b9daa",s:7,m:we},Ud=e=>({c:e,m:ua});function Qs(e,t,a,o){const s=new ze;s.setAttribute("position",new be(t.flat(),3)),s.setIndex(a),s.computeVertexNormals(),e.add(s,o)}function tr(e,t,a,o,s=0){const r=e.parts.length,n=t[0].length;for(let i=0;i<n;i++){const c=[],l=[];for(const f of t){const d=c.length;c.push(f[i],f[(i+1)%n]),d&&l.push(d-2,d-1,d,d-1,d+1,d)}Qs(e,c,l,a[i])}if(s){const i=e.parts.slice(r),c=new V,l=new V;for(let f=0;f<n;f++){const d=i[(f+n-1)%n].attributes.normal,h=i[f].attributes.normal;for(let u=0;u<t.length;u++){c.fromBufferAttribute(d,u*2+1),l.fromBufferAttribute(h,u*2);const p=c.clone().add(l).normalize();c.lerp(p,s).normalize(),l.lerp(p,s).normalize(),d.setXYZ(u*2+1,c.x,c.y,c.z),h.setXYZ(u*2,l.x,l.y,l.z)}}}for(const[i,c]of[[t[0],!0],[t.at(-1),!1]]){const l=Vn.triangulateShape(i.map(([f,d])=>new ee(f,d)),[]);Qs(e,i,l.flatMap(f=>c?f.reverse():f),o)}}function to(e,t,a,{deck:o=De,inner:s=null,floor:r=.12,rail:n=fe,stripe:i=ln,liner:c=De,boot:l=a}={}){const f=t[0][0],d=t.at(-1)[0],h=t.map(([p,g,v,m,x,b=s?.85:.35,M=s?r:v])=>{const y=(p-f)/(d-f),C=-m,T=v-C,A=zt.smoothstep(y,.55,1)*Math.min((d-f)*.081,T*.52),k=(F,z)=>[F,z,p-A*Math.pow(Math.max(0,(v-z)/T),1.55)],E=Math.min(.032,T*.073),R=Math.max(-E,C+T*.12),I=C+(R-C)*.55,B=Math.max(M,C+T*.26),P=zt.clamp((B-I)/(v-I),0,1),O=Math.min(g*b*.9,(x*.98+(g*.98-x*.98)*P)*.93),w=x+(g-x)*.16,S=[k(x*.97,I),k(w,R),k(w+(g-w)*E/(v-R),R+E),k(g*.986,v-E*1.8),k(g,v-E*.65),k(g*.988,v),k(g*b,v+E*.24),k(O,B)];return[k(0,C),...S,...S.slice().reverse().map(([F,z,L])=>[-F,z,L])]}),u=[l,l,i,a,n,n,o,c];return tr(e,h,[...u,s??o,...u.slice().reverse()],a),(e.lids??=[]).push(h.map(p=>{(p.length-1)/2;const g=p[7];return[Math.abs(g[0]),g[1]-.012,g[2]]}).filter(p=>p[0]>.02)),h}function kr(e,t,a,o=.006){const[s,r,n]=e[3].map((i,c)=>i+(e[4][c]-i)*a);return[t*(s+o),r,n]}function ye(e,t,a,{x:o=0,side:s=a,bevel:r=.17,soften:n=.64}={}){const i=t.map(([c,l,f,d,h=0])=>{const u=d-f;return[[-.78*l,f],[.78*l,f],[l,f+u*r],[l*.96,d-u*r],[l*(1-r),d],[-l*(1-r),d],[-l*.96,d-u*r],[-l,f+u*r]].map(([p,g])=>[o+h+p,g,c])});tr(e,i,[s,s,s,a,a,a,s,s],a,n)}function Je(e,t,a,o,s=Bt,r=5){e.bar(t,a,o,s,r,!0)}function Rt(e,t,a,o=Bt,s=5){const r=t.map(d=>new V(...d)),n=[],i=[];let c=new V(0,1,0);const l=r[1].clone().sub(r[0]).normalize();Math.abs(c.dot(l))>.9&&c.set(1,0,0);for(let d=0;d<r.length;d++){const h=r[Math.min(r.length-1,d+1)].clone().sub(r[Math.max(d-1,0)]).normalize();c.addScaledVector(h,-c.dot(h)).normalize();const u=new V().crossVectors(h,c);for(let p=0;p<s;p++){const g=p*2*Math.PI/s,v=d*s,m=(p+1)%s;n.push(r[d].clone().addScaledVector(c,a*Math.cos(g)).addScaledVector(u,a*Math.sin(g)).toArray()),d&&i.push(v-s+p,v-s+m,v+p,v-s+m,v+m,v+p)}}const f=(r.length-1)*s;for(let d=1;d<s-1;d++)i.push(0,d+1,d,f,f+d,f+d+1);Qs(e,n,i,o)}function cs(e,t,a,o,s=1){e.box(.079*s,.036*s,.21*s,t,a+.018*s,o,Bt),e.box(.054*s,.057*s,.085*s,t,a+.055*s,o,Bt),e.beam([t,a+.09*s,o-.14*s],[t,a+.09*s,o+.14*s],.048*s,.038*s,Bt)}function cn(e,t,a,o,s=.15){e.torus(t,a,o,s,.016,fe,{n:4,m:12,flat:!1});for(const r of[.35,2.79,4.71])Je(e,[t,a,o+.024],[t+s*Math.cos(r),a+s*Math.sin(r),o],.012,Z,4)}function Co(e,t,a,o,s=.5){function r(n,i){const c=n.map(([f,d,h,u,p])=>{const g=d/2,v=o+h,m=o+u,x=p;return[[-g+x,m],[-g,m+x],[-g,v-x],[-g+x,v],[g-x,v],[g,v-x],[g,m+x],[g-x,m]].map(([b,M])=>[t+b,a+f,M])}),l=e.parts.length;tr(e,c.map(f=>f.map(([d,h,u])=>[d,-u,h])),[qa,qa,i,i,i,qa,qa,i],i,.9);for(let f=l;f<e.parts.length;f++){const d=e.parts[f],h=d.attributes.color;if(f<l+8)for(let u=0;u<4;u++){const p=u<2?.57:.9;h.setXYZ(u,h.getX(u)*p,h.getY(u)*p,h.getZ(u)*p)}d.rotateX(-Math.PI/2)}}r([[-.14,s*.87,.18,-.2,.065],[-.09,s,.24,-.23,.09],[-.036,s,.24,-.23,.09],[0,s*.9,.21,-.21,.08]],Do),r([[-.035,s*.89,-.135,-.255,.045],[.12,s,-.15,-.29,.045],[.32,s*.97,-.19,-.32,.045],[.37,s*.79,-.22,-.3,.033]],Do)}function Ci(e,t,a,o,s=1){const r=(n,i,c=i)=>ye(e,n.map(([l,f,d,h])=>[a+l*s,f*s,o+d*s,o+h*s]),i,{x:t,side:c});r([[-.3,.12,.28,.61],[-.22,.21,.23,.72],[.04,.22,.24,.76],[.19,.15,.28,.63]],fe);for(const n of[-1,1])Qs(e,[[-.21,.206,.39],[.04,.215,.41],[.04,.215,.445],[-.21,.206,.425]].map(([i,c,l])=>[t+n*c*s,o+l*s,a+i*s]),[0,1,2,0,2,3],Z);r([[-.17,.065,-.37,.24],[.08,.093,-.46,.35],[.15,.07,-.24,.3]],fe),r([[-.26,.05,-.51,-.38],[-.06,.084,-.54,-.35],[.19,.027,-.47,-.4]],fe),e.box(.34*s,.032*s,.47*s,t,o-.31*s,a-.055*s,fe),r([[-.17,.015,-.72,-.49],[.025,.018,-.59,-.48]],fe);for(let n=0;n<3;n++){const i=n*2.094;e.box(.09*s,.14*s,.04*s,t+.08*s*Math.sin(i),o-.45*s+.08*s*Math.cos(i),a-.27*s,Z,{rz:-i,ry:.4})}e.box(.18*s,.25*s,.21*s,t,o+.22*s,a+.2*s,Z)}function _o(e,t,a,o,s){const r=(i,c)=>i.map((l,f)=>l+(c[f]-l)*.32);Qs(e,[t,a,r(a,o),r(t,s)],[0,1,2,0,2,3],Ja);const n=e.parts.at(-1).attributes.color;for(let i=0;i<2;i++)n.setXYZ(i,n.getX(i)*.47,n.getY(i)*.55,n.getZ(i)*.59);Rt(e,[t,s,o,a],.021,Z,5),e.beam(t,a,.028,.027,fe)}function Ti(e,t,a,o){for(const s of[-1,1])e.box(.09,.04,.15,s*t,a,o,Bt),e.box(.073,.05,.1,s*t,a+.034,o,Ud(s<0?"#337b65":"#bb4737"))}function x1(e,t,a){for(const o of[-1,1]){const s=t.map(([r,n,i])=>[o*r,n+a,i]);Rt(e,s,.019),t.forEach(([r,n,i],c)=>{c%2===0&&Je(e,[o*r,n,i],s[c],.016)})}}function Hd(e,t,a,o){ye(e,[[t-.2,a*.44,o-.09,o],[t-.12,a*.5,o-.11,o],[t+.24,a*.5,o-.13,o]],De);for(let s=-2;s<=2;s++)e.box(a*.165,.018,.32,s*a*.175,o+.01,t+.025,Ge)}function Gd(e,t,a,o){const s=r=>a.map((n,i)=>(i===0?t:1)*(n+(o[i]-n)*r));for(const[r,n]of[[.12,.3],[.4,.79]])e.beam(s(r),s(n),.012,.027,Z)}function Wd(e){const t=to(e,[[-2.67,.92,.48,.3,.83,.53,.43],[-2.47,1.07,.56,.34,.94,.58,.28],[-2.23,1.12,.59,.35,.98,.85,.14],[-1.3,1.17,.63,.36,1.02,.88,.14],[-.12,1.17,.72,.37,.99,.88,.14],[.68,1.1,.79,.35,.9,.74,.24],[1.2,.99,.84,.29,.76,.7,.28],[1.56,.896,.856,.243,.65,.7,.31],[1.85,.79,.86,.19,.54,.67,.35],[2.12,.651,.859,.134,.407,.58,.43],[2.35,.51,.85,.07,.29,.46,.54],[2.68,.31,.84,-.03,.16,.3,.83],[2.88,.17,.832,-.108,.075,.3,.83],[3.08,.018,.82,-.22,.008,.3,.82]],Pe,{inner:aa});for(const a of[-1,1]){Co(e,a*.5,.83,-.35,.55),e.post(a*.5,.14,-.35,.57,.09,Z,5),e.box(.55,.061,.215,a*.5,.394,.12,aa),ye(e,[[.45,.31,.17,.67],[.74,.32,.23,.84],[.99,.27,.36,.76]],De,{x:a*.59}),_o(e,[a*1.08,.74,-.5],[a*1.02,.79,.63],[a*.91,1.15,.43],[a*.99,.82,-.42]),_o(e,[a*1.02,.79,.63],[a*.24,.83,.91],[a*.23,1.23,.61],[a*.91,1.15,.43]),ye(e,[[1,.145,.38,.52],[1.5,.155,.39,.53],[1.89,.106,.45,.56]],Do,{x:a*.45,side:qa}),Rt(e,t.slice(1,-3).map(r=>kr(r,a,.18,.009)),.018,De,4);const o=kr(t[6],1,.67,.013),s=kr(t[7],1,.68,.013);Gd(e,a,o,s),cs(e,a*.98,.59,-2.22,.85)}e.box(1.48,.1,.3,0,.35,-1.53,De),Co(e,0,.81,-2,1.74),e.box(1.59,.57,.4,0,.425,-2,De),e.beam([.5,.76,.62],[.5,1.1,.21],.12,.12,fe),cn(e,.5,1.1,.2),x1(e,[[.93,.84,1.2],[.68,.86,1.96],[.37,.85,2.55]],.12),Ti(e,.27,.85,2.62);for(const a of[-1,1])e.box(.53,.1,.37,a*.68,.245,-2.8,Ge);Ci(e,0,-2.82,.29,.9)}function Qd(e){const t=to(e,[[-2.22,.82,.4,.21,.78,.66,.35],[-1.93,.91,.43,.25,.84,.83,.25],[-1.47,.96,.46,.27,.87,.86,.12],[-.45,.975,.46,.28,.87,.86,.12],[.48,.94,.48,.26,.81,.84,.12],[.78,.91,.5,.23,.75,.8,.47],[1.37,.76,.55,.17,.56,.76,.48],[1.7,.626,.58,.122,.42,.75,.51],[2.02,.44,.61,.06,.27,.72,.55],[2.25,.278,.631,-.006,.159,.63,.595],[2.44,.135,.644,-.086,.07,.54,.626],[2.59,.016,.65,-.19,.008,.42,.65]],{c:"#a6ada4",s:7,m:1},{inner:aa,rail:Z,stripe:Z,liner:Z});for(const a of[-1,1])for(const o of[.29,.61])Rt(e,t.slice(0,-1).map(s=>kr(s,a,o)),.016,Z,5);e.box(.83,.18,.27,0,.57,-1.27,aa),e.post(0,.27,-1.75,.46,.07,Z,8),Co(e,.06,.86,-1.75,.48),ye(e,[[-1.22,.24,.13,.87],[-1.04,.29,.13,1],[-.73,.24,.14,.83]],Pe,{x:.16}),_o(e,[-.09,.86,-.79],[.41,.86,-.79],[.37,1.14,-.94],[-.06,1.14,-.94]),e.beam([.16,.91,-1.11],[.16,1.23,-1.26],.09,.1,fe),cn(e,.16,1.23,-1.26,.135),e.box(.42,.36,1.42,-.64,.306,-.34,Z),ye(e,[[-1.08,.17,.476,.51],[-.92,.215,.476,.516],[.32,.21,.476,.516],[.4,.16,.476,.508]],aa,{x:-.64}),e.box(.82,.024,.57,0,.496,1.29,aa).box(.12,.015,.034,0,.52,1.12,Z),Je(e,[-.35,.58,1.23],[-.35,.64,2.06],.026,fe),e.box(.14,.12,.29,-.35,.64,1.27,fe);for(const a of[-1,1])cs(e,a*.79,.426,-2,.75),e.post(a*.86,.43,-1.48,.07,.044,fe,7);Ci(e,0,-2.33,.24,.82)}function Vd(e){for(const a of[-.91,.91]){const o=[[0,-3.38],[.313,-3.38],[.328,2.57],[.27,2.97],[.14,3.31],[0,3.54]],s=new Gr(o.map(r=>new ee(...r)),12);s.rotateX(Math.PI/2).translate(a,.008,0),e.add(s,Z);for(const r of[-2,-.2,1.68])e.box(.31,.28,.16,a,.407,r,Z)}ye(e,[[-3.34,1.13,.51,.61],[-3.23,1.265,.49,.61],[2.76,1.265,.49,.61],[3.06,1.12,.51,.61]],aa,{side:Z});const t=(a,o)=>{const s=o[0]-a[0],r=o[1]-a[1],n=Math.hypot(s,r),i=(l,f,d=0)=>[a[0]+s*l+d*r/n,f,a[1]+r*l-d*s/n],c=Math.ceil(n/1.4);e.beam(i(0,.735),i(1,.735),.032,.028,Z),e.beam(i(0,1.26),i(1,1.26),.041,.04,Z);for(let l=0;l<c;l++){const f=Math.min(.09/n,.1),d=l/c+f,h=(l+1)/c-f,u=[i(d,.717,.018),i(h,.717,.018),i(d,.99,.018),i(h,.99,.018),i(d,1.025,.026),i(h,1.025,.026),i(d,1.055,.018),i(h,1.055,.018)],p=new ze;p.setAttribute("position",new be(u.flat(),3)),p.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7]),p.computeVertexNormals(),e.add(p,Pe),e.beam(i(l/c,.615),i(l/c,1.26),.04,.042,Z)}};for(const a of[-1,1]){const o=a*1.17;t([o,-2.65],[o,-.24]),t([o,.43],[o,2.13]),t([o,2.13],[a*1.01,2.53]),t([a*1.01,2.53],[a*.32,2.6]),t([o,-2.65],[a*.92,-2.83]),t([a*.92,-2.83],[a*.36,-2.83]);for(const[r,n]of[[o,-.24],[a*.32,2.6]])e.box(.043,.65,.043,r,.945,n,Z);if(a<0){for(const r of[.71,1.2])e.beam([o+.07,r,-.25],[o+.13,r,-.84],.031,.034,Z);e.box(.031,.51,.034,o+.13,.955,-.84,Z),e.box(.065,.053,.075,o+.03,1.16,.43,fe)}const s=a<0?.63:.94;e.box(.48,.48,1.64,a*.83,.85,s+.72,De),ye(e,[[s-.11,.18,1.08,1.15],[s,.26,1.06,1.17],[s+1.37,.26,1.06,1.17],[s+1.48,.19,1.09,1.17]],Do,{x:a*.84,side:qa}),ye(e,[[s,.045,1.09,1.36],[s+.11,.082,1.08,1.43],[s+1.28,.082,1.08,1.43],[s+1.43,.049,1.1,1.37]],Do,{x:a*1.04});for(const[r,n,i]of[[-1.54,-2.49,2.34],[-1.54,-.62,2.43],[-1.54,.3,2.32]])e.bar([a*1.16,1.23,r],[a*1.17,i,n],.023,Z,5)}ye(e,[[-2.56,1.05,2.3,2.36],[-2.43,1.2,2.31,2.42],[-1.6,1.21,2.39,2.51],[-.66,1.21,2.35,2.49],[.39,1.14,2.27,2.37]],m1),ye(e,[[-.68,.32,.61,1.35],[-.4,.37,.61,1.46],[-.15,.28,.61,1.29]],De,{x:.69}),cn(e,.7,1.38,-.7),Co(e,.7,1.19,-1.05,.52),e.post(.7,.61,-1.05,.47,.08,Z,6),Co(e,-.39,1.1,-2.29,1.1),e.box(.98,.39,.47,-.39,.804,-2.29,De),Ci(e,0,-3.32,.31,.87),Ti(e,.98,.63,2.69)}function jd(e){to(e,[[-4.48,1.29,.92,.46,1.16,.79,.88],[-4.22,1.5,.99,.53,1.34,.84,.98],[-3.66,1.62,1.05,.65,1.44,.83,1.01],[-1.57,1.69,1.16,.68,1.43,.83,1.01],[.12,1.67,1.36,.62,1.32,.78,1.02],[1.62,1.51,1.47,.53,1.13,.64,1.39],[2.85,1.19,1.53,.39,.82,.73,1.55],[3.4,.986,1.573,.286,.64,.72,1.59],[3.92,.76,1.6,.17,.45,.67,1.62],[4.36,.53,1.613,.055,.277,.59,1.626],[4.74,.31,1.61,-.07,.14,.48,1.62],[4.96,.17,1.599,-.188,.072,.42,1.603],[5.16,.027,1.58,-.32,.011,.35,1.58]],Pe,{inner:aa}),Hd(e,-4.96,2.54,.41),e.box(2.41,.35,.52,0,.67,-4.64,De),Co(e,-.15,1.83,-4.18,1.98),e.box(1.86,.72,.48,-.15,1.36,-4.1,De),ye(e,[[.51,1.19,1.18,1.71],[.58,1.41,1.11,1.96],[1.45,1.29,1.3,1.92],[2.37,.99,1.44,1.79],[3.44,.54,1.52,1.68]],De);for(const t of[-1,1])ye(e,[[-2.05,.09,1.13,1.43,t*1.41],[-1.62,.15,1.13,1.61,t*1.38],[-.42,.15,1.18,1.83,t*1.35],[.63,.15,1.24,1.93,t*1.28]],De),_o(e,[t*1.37,1.85,.56],[t*.62,1.98,1.23],[t*.56,3.37,.4],[t*1.27,3.3,-.25]),_o(e,[t*1.42,1.48,-1.91],[t*1.37,1.85,.56],[t*1.27,3.3,-.25],[t*1.29,3.24,-1.36]),e.beam([t*1.4,1.14,-2.67],[t*1.25,3.31,-1.91],.13,.16,De),e.beam([t*1.641,.91,-.11],[t*1.536,1.03,1.18],.035,.14,Ja),e.beam([t*1.528,1.04,1.27],[t*1.419,1.1,1.88],.035,.11,Ja),cs(e,t*1.38,1.01,-4);_o(e,[-.62,1.98,1.23],[.62,1.98,1.23],[.56,3.37,.4],[-.56,3.37,.4]),ye(e,[[-2.54,1.11,3.31,3.37],[-2.29,1.36,3.27,3.43],[-.36,1.37,3.31,3.51],[.6,1.09,3.35,3.46]],De,{side:ln}),ye(e,[[-.9,.27,3.43,3.58],[-.62,.39,3.44,3.65],[-.24,.27,3.45,3.56]],De),Co(e,.6,2.28,.1,.6),e.box(.55,1.15,.46,.6,1.595,.1,De),ye(e,[[.44,.27,1.69,2.43],[.64,.31,1.78,2.51],[.82,.24,1.89,2.31]],fe,{x:.61}),e.box(1.32,.13,.85,.5,1.805,.46,aa),e.box(.74,.18,.32,-.39,1.33,-3.74,De),cn(e,.6,2.55,.58),x1(e,[[1.62,1.34,-.05],[1.4,1.49,1.96],[.91,1.57,3.47],[.43,1.61,4.46],[.06,1.59,4.99]],.44),Ti(e,.38,1.63,4.51),ye(e,[[2.47,.36,1.76,1.8],[2.83,.33,1.73,1.78]],Ja)}const qd={c:"#626363",m:6},Yd={c:"#252c31",m:4},Ir={c:"#444b4d",m:4},Kd={c:"#c2b29a",m:4},jr={c:"#a97048",m:3};function Xd(e){const t=[[-1.52,.38,-.13,.14,.145,.12,.17],[-1.21,.55,-.29,.19,.16,.23,.646],[-.99,.575,-.31,.22,.17,.255,.91],[-.71,.59,-.33,.23,.18,.23,1],[-.44,.592,-.34,.25,.18,.205,.975],[-.13,.585,-.33,.26,.19,.18,.92],[.15,.574,-.31,.28,.25,.21,.94],[.42,.56,-.28,.31,.49,.27,1.03],[.68,.526,-.23,.34,.6,.28,.91],[.92,.477,-.16,.37,.59,.24,.735],[1.16,.398,-.09,.39,.54,.2,.61],[1.492,.163,-.057,.331,.36,.076,.399],[1.55,.003,.037,.321,.325,.001,.331]],a=t.map(([n,i,c,l,f,d,h])=>{const u=l-.065,p=Math.max(-.032,c+.04),g=zt.smoothstep(n,.39,1.54),v=(T,A)=>[T,A,n-.19*g*((l-A)/(l-c))**2*(A<l?1:0)],m=f+(.745-f)*zt.smoothstep(n,-.98,-.11)*(1-zt.smoothstep(n,.15,.87)),x=zt.smoothstep(n,.19,.87),b=zt.lerp(m+(.105-.095*g)*zt.smoothstep(n,-1.38,-.23),u+.046,x),M=zt.lerp(m,l+.105*(1-g),x),y=zt.lerp(m,h-.038*(1-g),x),C=[v(.77*i,c+(p-c)*.49),v(.89*i,p),v(.9*i,p+.027),v(i,u-.025),v(i*.995,u),v(i*.94,b),v(i*.81,M),v(Math.min(d+.022,i*.74),y),v(d,Math.max(h-.06*(1-g),m+.012)),v(d*.8,h)];return[v(0,c),...C,...C.slice().reverse().map(([T,A,k])=>[-T,A,k])]}),o=[De,De,ln,De,fe,Pe,Pe,qd,fe,Pe],s=e.parts.length;tr(e,a,[...o,Pe,...o.slice().reverse()],De,.78);const r=new Ke(Pe.c);for(const n of[7,8,12,13]){const{uv:i,color:c}=e.parts[s+n].attributes;for(let l=0;l<t.length;l++)if(t[l][0]>=.68)for(const f of[2*l,2*l+1])i.setX(f,7),c.setXYZ(f,r.r,r.g,r.b)}ye(e,[[-1.17,.09,.63,.71],[-1.02,.205,.85,.995],[-.84,.247,.94,1.135],[-.44,.204,.96,1.15],[-.18,.165,.92,1.11],[.07,.13,.92,1.08],[.22,.065,.956,1.045]],Yd,{bevel:.32,soften:1}),ye(e,[[.04,.105,.94,1.23],[.16,.195,.94,1.32],[.33,.18,.955,1.29],[.58,.095,.9,1.025]],Pe,{side:fe}),e.box(.17,.077,.018,0,1.239,.056,Ja,{rx:-.15});for(const n of[-1,1])e.bar([n*.1,1.29,.12],[n*.215,1.49,.07],.022,Z,5),Je(e,[n*.21,1.49,.07],[n*.31,1.48,-.005],.03,fe,6),e.bar([n*.25,1,.43],[n*.415,1.065,.38],.023,fe,5),e.add(new yo(1,7,3).scale(.1,.057,.067).translate(n*.414,1.087,.383),fe),e.beam([n*.359,1.085,.321],[n*.47,1.092,.321],.01,.051,Ja)}function Zd(e,t,a,o,s){for(const r of[-1,1])Rt(e,[[r*a,o,t],[-r*a*.82,o+.016,t+s],[r*a*.62,o+.012,t+2*s]],.009,fe,4)}function Jd(e){to(e,[[-1.64,.016,.19,-.08,.009,.4,.19],[-1.25,.19,.16,.045,.14,.6,.19],[-.75,.3,.16,.1,.24,.64,.215],[-.53,.345,.17,.12,.28,.58,.24],[-.39,.356,.175,.12,.29,.72,.056],[-.13,.36,.18,.125,.29,.84,.032],[.26,.35,.19,.12,.28,.79,.035],[.5,.355,.2,.158,.336,.53,.068],[.7,.352,.257,.164,.331,.85,.289],[.95,.322,.255,.122,.305,.8,.28],[1.17,.255,.192,.074,.22,.55,.24],[1.64,.014,.245,-.096,.007,.38,.25]],Pe,{deck:Pe,inner:Pe,liner:Pe,rail:Pe,stripe:fe,boot:Pe});const t=[[.2,.189,-.53],[.26,.197,-.39],[.306,.203,-.13],[.282,.213,.26],[.177,.222,.5],[.113,.226,.59]];for(const o of[-1,1])Rt(e,t.map(([s,r,n])=>[s*o,r,n]),.021,fe,5);for(const[o,s,r]of[[-.53,.2,.189],[.59,.113,.226]])Je(e,[-s,r,o],[s,r,o],.021,fe,5);ye(e,[[-.33,.17,.041,.065],[-.18,.21,.034,.063],[.03,.18,.036,.059]],Ir),e.box(.36,.15,.052,0,.14,-.34,Ir,{rx:-.25});for(const o of[-1,1])e.beam([o*.185,.192,.3],[o*.14,.206,.47],.061,.035,Ir);for(const o of[-1,1])Rt(e,[[o*.175,.293,.73],[-o*.155,.294,.87],[o*.13,.276,1.015]],.009,fe,4);const a=new mt(.146,.155,.025,12).scale(1,1,1.45).translate(0,.223,-.83);e.add(a,fe)}function _d(e){to(e,[[-1.62,.17,.071,.045,.16,.68,.076],[-1.46,.31,.077,.069,.285,.74,.081],[-1.03,.38,.084,.077,.35,.74,.092],[-.25,.4,.085,.078,.37,.74,.094],[.48,.38,.087,.07,.35,.74,.097],[.98,.31,.096,.04,.27,.74,.106],[1.37,.18,.13,-.013,.14,.7,.146],[1.62,.025,.18,-.087,.012,.6,.185]],Pe,{deck:De,rail:Pe,stripe:Pe,boot:Pe}),ye(e,[[-1.36,.2,.078,.1],[-1.17,.31,.083,.104],[-.35,.34,.09,.108],[.38,.3,.091,.108],[.56,.22,.094,.104]],Ir);for(const t of[-1,1])for(let a=0;a<6;a++)e.beam([t*.048,.11,-1.06+a*.23],[t*.275,.11,-.98+a*.23],.012,.008,aa);Zd(e,.66,.204,.112,.19),e.box(.055,.014,.14,0,.109,-.005,fe),ye(e,[[-1.38,.012,-.24,-.055],[-1.28,.018,-.29,-.06],[-1.05,.012,-.07,-.058]],fe)}function $d(e){to(e,[[-2.44,.018,.5,-.065,.009,.44,.48],[-2.12,.151,.4,.042,.084,.68,.24],[-1.55,.33,.33,.112,.22,.88,.048],[-.8,.434,.3,.155,.33,.91,.035],[0,.46,.29,.17,.36,.91,.033],[.78,.437,.3,.15,.33,.91,.035],[1.53,.373,.34,.235,.352,.88,.046],[1.79,.332,.365,.228,.315,.84,.064],[2.12,.15,.42,.034,.084,.68,.26],[2.44,.016,.53,-.08,.008,.44,.51]],Pe,{deck:Ge,inner:jr,rail:Ge,liner:jr,stripe:Pe,boot:Pe});for(const[t,a]of[[-1.5,.29],[1.2,.35]]){for(const o of[-.13,.13])e.box(a*2,.04,.045,0,.357,t+o,Ge);for(let o=-2;o<=2;o++)e.box(a*.29,.025,.24,o*a*.34,.365,t,aa)}for(const[t,a]of[[-.89,.377],[-.37,.392],[.36,.392],[.9,.377]]){const o=[[0,.044,t],[a*.65,.053,t],[a*.84,.107,t],[a,.277,t]];for(const s of[-1,1])Rt(e,o.map(([r,n,i])=>[s*r,n,i]),.012,qa,4)}for(const[t,a]of[[-1.5,.3],[1.2,.35]])for(const o of[-1,1])e.box(.036,.09,.22,o*(a-.038),.321,t,Ge);e.beam([-.422,.274,0],[.422,.274,0],.079,.033,Ge)}function v0(e,t=!0){to(e,[[-1.83,.45,.39,.09,.34,.78,.32],[-1.57,.57,.36,.15,.46,.81,.074],[-.95,.68,.335,.19,.54,.87,.063],[-.22,.72,.34,.2,.58,.87,.06],[.5,.69,.36,.18,.54,.85,.062],[1.09,.56,.405,.135,.42,.82,.072],[1.51,.34,.452,.063,.22,.76,.17],[1.84,.023,.52,-.06,.011,.3,.5]],Pe,{deck:Ge,inner:jr,rail:Ge,liner:Ge,stripe:De});for(const[a,o,s]of[[-1.24,.57,.3],[-.15,.665,.36],[.92,.545,.32]]){e.box(o*2,.046,.245,0,s-.023,a,Ge);for(const r of[-1,1])e.beam([r*o*.7,.107,a],[r*o*.85,s-.048,a],.055,.084,Ge)}e.box(.92,.048,.15,0,.258,-.62,Ge),ye(e,[[-.31,.18,.355,.39],[-.24,.215,.355,.405],[-.06,.21,.355,.405],[.01,.18,.355,.39]],Do,{side:qa});for(const a of[-1,1])e.post(a*.69,.335,-.52,.061,.029,Z,6),e.torus(a*.69,.43,-.52,.037,.01,Z,{n:4,m:8,flat:!1}),t&&(Je(e,[a*.33,.34,-1.41],[a*.32,.38,.63],.021,Ge,7),ye(e,[[.62,.021,.36,.4],[.77,.063,.36,.4],[1.17,.071,.36,.387],[1.26,.05,.36,.38]],Ge,{x:a*.32}))}function e5(e){to(e,[[-3.98,.73,.68,.13,.47,.7,.69],[-3.49,1.04,.7,.35,.72,.68,.72],[-3.21,1.13,.72,.44,.82,.64,.39],[-2.36,1.28,.74,.55,.98,.61,.39],[-1.53,1.34,.77,.66,1.02,.55,.42],[-.94,1.35,.8,.72,1.03,.46,.81],[.25,1.31,.83,.73,.98,.5,.86],[1.55,1.12,.88,.61,.81,.54,.92],[2.72,.76,.94,.38,.5,.46,.97],[3.55,.37,1,.14,.22,.46,1.02],[4.1,.023,1.06,-.13,.011,.36,1.06]],Pe,{inner:Ge,stripe:ln}),ye(e,[[-.94,.037,-1.01,-.38],[-.62,.107,-1.04,-.46],[.45,.08,-.85,-.48],[.78,.032,-.57,-.46]],fe),ye(e,[[-3.53,.024,-.77,-.08],[-3.22,.036,-.66,-.11]],fe),ye(e,[[-1.4,.83,.73,1.25],[-1.14,.94,.73,1.36],[.13,.91,.79,1.38],[1.12,.75,.85,1.29],[1.91,.49,.89,1.09],[2.2,.3,.92,.98]],De);for(const o of[-1,1]){e.beam([o*.929,1.18,-1.03],[o*.906,1.19,.05],.025,.105,Ja),e.beam([o*.882,1.19,.19],[o*.773,1.13,.94],.024,.1,Ja),ye(e,[[-3.23,.145,.71,1.36],[-2.84,.22,.68,1.43],[-1.64,.22,.72,1.43]],Ge,{x:o*.7,side:De});const s=[[.87,.76,-3.69],[1.22,.74,-2.36],[1.31,.8,-.48],[1.08,.91,1.58],[.62,.99,2.99],[.12,1.06,3.92]];Rt(e,s.map(([r,n,i])=>[o*r,n+.44,i]),.012,Bt,4);for(const[r,n,i]of s)Je(e,[o*r,n,i],[o*r,n+.44,i],.014,Z,4);cs(e,o*.79,.72,-3.62,.8),e.post(o*.99,.777,-1.32,.08,.086,Z,8,.052),e.post(o*.99,.857,-1.32,.045,.052,Bt,8,.084);for(const r of[-.107,0,.107])e.box(.012,.011,1.24,o*.7+r,1.435,-2.29,jr)}e.box(.71,.032,.47,0,1.39,-.93,Ge),e.box(.67,.3,.045,0,1.09,-1.412,Ge),Je(e,[0,.56,-3.6],[.1,1.16,-2.92],.039,Ge,6),Je(e,[.1,1.16,-2.92],[.42,1.49,-2.5],.018,Z,6),Je(e,[0,1.34,.42],[0,9.46,.32],.052,Z,8),Je(e,[0,2.12,.42],[0,2.21,-2.64],.049,Z);const a=[[-2.7,.045],[-2.42,.11],[-2.04,.1],[-2,.1],[-1.54,.155],[-1.12,.125],[-1.08,.125],[-.65,.169],[-.25,.15],[-.21,.15],[.31,.178]].map(([o,s])=>Array.from({length:8},(r,n)=>{const i=n*Math.PI/4;return[s*Math.cos(i),2.2+s*(1+Math.sin(i))*(1+(o+2.7)*.071),o]}));for(const[o,s]of a.slice(0,-1).entries()){const r=[2,5,8].includes(o)?Kd:m1;tr(e,[s,a[o+1]],Array(8).fill(r),r,.8)}for(const o of[[0,.72,-3.82],[0,1.06,4.01]])Je(e,o,[0,9.43,.32],.011,Bt,4);Je(e,[0,1.21,3.94],[0,8.86,.58],.042,Do,6);for(const o of[-1,1]){const s=[o*.73,5.09,.37];Je(e,[0,5.14,.37],s,.025,Z,5),Rt(e,[[o*1.26,.85,.24],s,[0,9.36,.32]],.011,Bt,4)}}const Jn={c:"#82705e",s:7,m:3},m0={c:"#eee9de",s:7,m:4},qr={c:"#bea983",m:4};function t5(e){for(const t of[-1,1]){e.box(.15,.06,.084,t,1.03,.115,Bt),e.box(.053,.1,.06,t,1.09,.115,Bt),e.box(.22,.055,.05,t,1.15,.115,Z),e.tube([[t,1.13,.115],[t*.92,1.06,.015],[t*.73,.83,-.36],[t*.53,.96,-1.25]],.018,qr,{n:4,steps:6});const a=t*.85;e.bar([t,1.12,.11],[a,.84,-.103],.012,qr,4),e.post(a,.2,-.103,.52,.064,{c:"#e0e4dc",m:2},8),e.post(a,.72,-.103,.12,.064,{c:"#2f4568",m:2},8,.029),e.post(a,.12,-.103,.08,.04,{c:"#2f4568",m:2},8,.064)}}function a5(e){e.lathe([[.113,0],[.106,.97]],Jn,11);const t=e.parts.at(-1).attributes.color;for(let a=0;a<t.count;a+=2)t.setXYZ(a,t.getX(a)*.42,t.getY(a)*.5,t.getZ(a)*.45);e.lathe([[.106,.908],[.116,.91],[.116,.931],[.106,.933]],Z,11),e.lathe([[.106,.966],[.119,.97],[.114,.99]],fe,11),e.lathe([[.114,.99],[.037,1],[0,1]],Z,11)}function o5(e){const a=[[0,-.25],[.13,-.224],[.215,-.165],[.252,-.09],[.265,.013],[.263,.085],[.251,.16],[.222,.229],[.183,.277],[.124,.318],[.067,.343],[0,.35]],o={c:"#ede9d7",s:7,m:2},s={c:"#be563a",m:2},r=a.map(i=>new ee(...i)),n=new Gr(r,28);for(const[i,c,l]of[[0,3,fe],[3,6,o],[6,8,s],[8,11,o]]){const f=new Gr(r.slice(i,c+1),28);for(let d=0;d<=28;d++)for(let h=i;h<=c;h++){const u=d*r.length+h,p=n.attributes.normal;f.attributes.normal.setXYZ(d*(c-i+1)+h-i,p.getX(u),p.getY(u),p.getZ(u))}e.add(f,l)}e.torus(0,.386,0,.047,.012,Bt,{n:6,m:16,flat:!1})}function s5(e){for(const s of[-1.45,1.45]){for(const r of[-2.2,2.2])e.box(.091,3.18,.091,s,.1,r,Z),e.box(.43,.048,.43,s,-1.47,r,Z),e.box(.115,.07,.115,s,1.665,r,fe),Je(e,[s,-.43,r],[s,.31,r*.6],.031,Z,4),Je(e,[s,.28,r],[s*.47,.25,r],.035,Z,5);e.box(.095,.11,4.48,s,.21,0,Z),e.box(.15,.105,4.32,s*.43,.255,0,fe,{rz:Math.sign(s)*.19})}for(const s of[-2.2,2.2])e.box(2.97,.12,.1,0,.021,s,Z);const t=1.54,a=1.28,o=2.2;e.box(.15,.21,.23,1.46,a,o,fe),e.add(new Is(.37,.023,4,16).rotateY(Math.PI/2).translate(t,a,o),Z);for(let s=0;s<3;s++){const r=2.094*s;Je(e,[t,a,o],[t,a+.37*Math.sin(r),o+.37*Math.cos(r)],.015,Z,4)}Je(e,[t,a,o+.32],[t+.12,a,o+.32],.022,fe,5)}function r5(e){const t=[[-1.6,2.78],[-1.46,2.96],[-1.19,3.1],[-.77,3.19],[0,3.235],[.77,3.19],[1.19,3.1],[1.46,2.96],[1.6,2.78]];for(const s of[-2.2,2.2])for(const r of[-1,1]){const n=r*1.425;e.post(n,1.54,s,1.17,.039,Z,8),e.post(n,1.56,s,.1,.065,Z,8),Je(e,[n,2.37,s],[r*1.13,3.025,s],.024,Z,6)}for(const s of[-3.14,-2.2,0,2.2,3.14])Rt(e,t.map(([r,n])=>[r,n-.087,s]),.026,Z,6);for(const s of[-1.49,0,1.49])e.box(.052,.054,6.4,s,s===0?3.105:2.68,0,Z);function a(s){const r=s.flat(2),n=[],i=s[0].length;for(let l=0;l<s.length-1;l++)for(let f=0;f<i-1;f++){const d=l*i+f;n.push(d,d+i,d+1,d+1,d+i,d+i+1)}const c=new ze;c.setAttribute("position",new be(r,3)),c.setIndex(n),c.computeVertexNormals(),e.add(c,m0)}const o=Array.from({length:13},(s,r)=>6.6*(r/12-.5));a(o.map(s=>t.map(([r,n])=>[r,n-.027*Math.cos(s*Math.PI/2.2)**2,s])));for(const s of[-1,1]){const r=Array.from({length:49},(n,i)=>{const c=6.6*(i/48-.5),l=2.57+.045*Math.cos(i*Math.PI/4);return[[s*1.6,2.78-.027*Math.cos(c*Math.PI/2.2)**2,c],[s*1.603,l,c]]});a(r),Rt(e,r.map(n=>n[1]),.009,m0,3)}}function n5(e){const t={c:"#304146",m:2};for(const a of[-.77,.77])e.box(.56,.39,2.19,a,-.005,0,t),e.box(.108,.21,2.36,a,.241,0,Jn);for(let a=0;a<14;a++)e.box(.163,.059,2.4,(a-6.5)*.17,.399,0,a%4===1?Jn:Ge);for(const a of[-1.16,1.16])e.box(2.38,.134,.08,0,.324,a,Ge);for(const a of[-1.155,1.155]){e.box(.09,.134,2.25,a,.324,0,Ge);for(const o of[-.75,.75]){const s=new Tc(.065,.26,3,8).rotateX(Math.PI/2);e.add(s.translate(a*1.034,.305,o),fe)}}for(const a of[-.225,.225])Rt(e,[[a,.427,.83],[a,.74,.83],[a,.84,.92],[a,.84,1.13],[a,.74,1.27],[a,-.53,1.27]],.023,Bt,6);for(const a of[-.37,-.1,.17,.44])Je(e,[-.225,a,1.27],[.225,a,1.27],.024,Z,5);cs(e,.98,.43,-.94),cs(e,-.98,.43,.77,.86);for(let a=0;a<3;a++){const o=new Is(.095+a*.019,.01,4,12).rotateX(Math.PI/2).scale(1,1,1.42);e.add(o.translate(.79,.438,-.68),qr)}Rt(e,[[.8,.45,-.83],[.89,.45,-.92],[.98,.49,-.97]],.011,qr,5)}const b1={runabout:Wd,pontoon:Vd,fishing:Qd,rowboat:v0,jetski:Xd,kayak:Jd,canoe:$d,paddleboard:_d,sailboat:e5,cruiser:jd,rowed:e=>v0(e,!1),pile:a5,lift:s5,canopy:r5,raft:n5,buoy:o5,tackle:t5,stone(e){const t=new Zo(1,4),a=t.attributes.position,o=new Map;e.add(t,{c:"#9e9585",s:7,m:wt});const s=t.attributes.color,r=new Ke("#766f63"),n=new Ke("#c8bdab"),i=[];for(let f=0;f<a.count;f++){const d=a.getX(f),h=a.getY(f),u=a.getZ(f),p=.94+.09*Math.sin(3*d+2*h-.7*u)+.065*Math.sin(4*u-3*h)+.033*Math.cos(6*d+4*u),g=Math.min(h*p,.72+.17*d-.19*u);a.setXYZ(f,d*p*.91+.15*h,g*.59-.12*d+.035*u,u*p*.69+.09*d*h);const v=.5+.5*Math.sin(19*h+8*d+2*Math.sin(3*u+2*d)),m=r.clone().lerp(n,.16*v+.28*v**6);s.setXYZ(f,m.r,m.g,m.b);const x=[d,h,u].map(b=>Math.round(b*1e5)).join(",");i.push(x),o.has(x)||o.set(x,new V)}t.computeVertexNormals();const c=t.attributes.normal,l=new V;for(let f=0;f<c.count;f++)o.get(i[f]).add(l.fromBufferAttribute(c,f));for(let f=0;f<c.count;f++)l.fromBufferAttribute(c,f).lerp(o.get(i[f]).normalize(),.88).normalize(),c.setXYZ(f,l.x,l.y,l.z)},reeds(e){x0(e,34,.62,1.5,.02,"#46561f","#76803a",3);for(let t=0;t<7;t++){const a=t*2.4,o=.12+.35*(t*37%10/10),s=Math.cos(a)*o,r=Math.sin(a)*o,n=1.28+.29*(t*5%7/6),i=.08+.15*(t%3),c=l=>[s*(1+l*i),n*l,r*(1+l*i)];e.bar(c(0),c(1.05),.006,{c:"#7d8446",m:he},3),e.bar(c(.82),c(1),.019,{c:t%3?"#573b22":"#815435",m:he},5,!0)}},cordgrass(e){x0(e,42,.8,.95,.018,"#566326","#8e8a4a",3)},lily(e){for(let t=0;t<9;t++){const a=t*2.39996,o=.16+.2*Math.sqrt(t)*.95,s=.15+.07*(t*53%10/10),r=new Ao(s,10,.3,Math.PI*2-.5),n=r.attributes.position;for(let c=1;c<n.count;c++)n.setZ(c,.005+.007*Math.sin(c*2.1+a)+(c===1||c===n.count-1?.018:0));r.computeVertexNormals(),r.applyMatrix4(new xe().makeRotationX(-Math.PI/2).premultiply(new xe().makeRotationY(a*1.7)).premultiply(new xe().makeTranslation(Math.cos(a)*o,.004*t%.015,Math.sin(a)*o))),e.add(r,{c:t%3?"#4d7a35":"#5f8a3e",m:he});const i=r.attributes.color;i.setXYZ(0,i.getX(0)*.55,i.getY(0)*.67,i.getZ(0)*.55)}for(let t=0;t<5;t++){const a=t*2*Math.PI/5,o=new yo(1,4,2).scale(.03,.078,.038).rotateZ(-.82).rotateY(-a);e.add(o.translate(.2+Math.cos(a)*.05,.067,.1+Math.sin(a)*.05),{c:"#efe6ea",m:he})}e.ball(.2,.08,.1,.035,{c:"#e7bd4c",m:he},5,4)}};function x0(e,t,a,o,s,r,n,i){const c=[],l=[],f=[],d=new Ke(r),h=new Ke(n),u=new Ke("#b99a56"),p=new Ke;for(let v=0;v<t;v++){const m=v*2.39996,x=a*Math.sqrt((v+.5)/t),b=Math.cos(m)*x,M=Math.sin(m)*x,y=o*(.62+.38*(v*71%17/17)),C=.18+.3*(v*29%11/11),T=m+v,A=c.length/3,k=v%7===2,E=k?u:h;for(let R=0;R<=i;R++){const I=R/i,B=C*I*I*y*(k?1.1:.6),P=s*(1-I*.92),O=b+Math.cos(T)*B,w=M+Math.sin(T)*B;if(p.lerpColors(d,E,I),c.push(O-Math.sin(T)*P,y*I,w+Math.cos(T)*P,O+Math.sin(T)*P,y*I,w-Math.cos(T)*P),l.push(p.r,p.g,p.b,p.r,p.g,p.b),R<i){const S=A+R*2;f.push(S,S+1,S+2,S+1,S+3,S+2)}}}const g=new ze;g.setAttribute("position",new be(c,3)),g.setAttribute("normal",new be(c.flatMap((v,m)=>m%3===0?[v*.5,.86,c[m+2]*.5]:[]),3)),g.setIndex(f),e.add(g,{c:"#ffffff",m:he}),e.parts.at(-1).setAttribute("color",new be(l,3))}const i5={runabout:420,pontoon:460,fishing:420,rowboat:420,jetski:420,kayak:420,canoe:420,paddleboard:420,sailboat:560,cruiser:560,pile:340,lift:300,canopy:460,raft:300,buoy:200,tackle:135,stone:150,reeds:150,cordgrass:150,lily:110},_n=new Set(["runabout","pontoon","fishing","rowboat","jetski","kayak","canoe","paddleboard","sailboat","cruiser"]),w1=new Map;function y1(e){const t=new Yt;return b1[e](t),(_n.has(e)||e==="rowed")&&w1.set(e,t.lids??[]),t}function l5(e){return y1(e).build()}function c5(e){const t=w1.get(e)??y1(e).lids??[],a=[],o=[];for(const r of t){if(r.length<2)continue;const n=a.length/3;for(const[i,c,l]of r)a.push(-i,c,l,i,c,l);for(let i=0;i+1<r.length;i++){const c=n+i*2;o.push(c,c+2,c+1,c+1,c+2,c+3)}}if(!o.length)return null;const s=new ze;return s.setAttribute("position",new be(a,3)),s.setIndex(o),s}function f5(e){return er(new ui({colorWrite:!1,side:He}),e)}function d5(e){const t=h1(),a=t.onBeforeCompile;return t.side=He,t.onBeforeCompile=(o,s)=>{a(o,s),o.uniforms.uFloat=e,o.uniforms.uFloatIce=de.uIce,o.fragmentShader=o.fragmentShader.replace("diffuseColor.rgb=c;",`
      if (vClass>3.2 && vClass<3.3) {
        // The wet collar stays a few centimetres high on a tall pier.
        float band=1.-smoothstep(.015,.17,vLocal.y+.13*(broad-.5));
        c*=mix(vec3(1.),vec3(.41,.54,.43),band);
        gRough=mix(gRough,.46,band);
      }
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
      diffuseColor.rgb=c;`),o.vertexShader=o.vertexShader.replace("attribute vec2 aVariant;","attribute vec2 aVariant;uniform float uFloat,uFloatIce;").replace("vTone*=instanceColor;","vTone=uv.x>6.5?color*instanceColor:color;").replace("if (uv.x>.5) vTone=","if (uv.x>.5 && uv.x<6.5) vTone=").replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        #ifdef USE_INSTANCING
        if (uv.y==5.) {
          float lean=.23*mod(floor(aVariant.x+.5),3.);
          objectNormal=normalize(vec3(normal.x,normal.y-lean*normal.x,normal.z));
        }
        #endif`).replace("#include <project_vertex>",`
        #ifdef USE_INSTANCING
        // Pile shafts use their free palette index for the signed distance
        // from foot to water. Keep hardware, dry posts and boats unchanged.
        if (aVariant.x<0. && uv.y==3.) {
          vClass=3.25;
          vLocal.y=position.y*instanceMatrix[1].y+aVariant.x;
        }
        if (uv.y==5.) transformed.x+=transformed.y*.23*mod(floor(aVariant.x+.5),3.);
        // Tackle has the hull's origin for ownership but stays on the dock.
        if (aVariant.y<0.) transformed.z-=aVariant.y;
        if (aVariant.y>0.) {
          float seed=instanceMatrix[3].x*.37+instanceMatrix[3].z*.53,k=aVariant.y*(1.-smoothstep(.02,.45,uFloatIce));
          float roll=sin(uFloat*1.13+seed)*.028*k,pitch=sin(uFloat*.83+seed*1.7)*.016*k;
          transformed.y+=sin(uFloat*.95+seed*.6)*.035*k+transformed.x*roll+transformed.z*pitch;
          transformed.x-=transformed.y*roll;
        }
        #endif
        #include <project_vertex>`)},t.customProgramCacheKey=()=>"water-float",t}function h5(e){const t=new Map,a={};for(const o of Object.keys(b1)){const s=i5[o];if(!s)continue;t.has(s)||t.set(s,er(d5(e),s));const r=l5(o),n=/runabout|pontoon|fishing|cruiser|sailboat|canopy/.test(o),i=_n.has(o)?c5(o):null;i&&!t.has("lid"+s)&&t.set("lid"+s,f5(s)),a[`${_n.has(o)?"boat":"water"}.${o}`]=i?{parts:[{geometry:r,material:t.get(s),castShadow:n},{geometry:i,material:t.get("lid"+s),castShadow:!1,renderOrder:.5}],range:s}:{geometry:r,material:t.get(s),range:s,castShadow:n}}return a}function u5(e,{mirror:t=!1}={}){return{waterDock:wa(p1(),"deck"),waterDeep:Di(e,{deep:!0,mirror:t}),bedDeep:Od(),poolShell:new bt({color:"#8fb9c2"})}}const D={steel:"#849196",galv:"#a7b0ae",edge:"#c7ccca",dark:"#344044",black:"#20282b",wood:"#866344",red:"#bf3028",yellow:"#e2ae2e",blue:"#214879",glass:"#98b8b7",lens:"#e9e6d5",concrete:"#a09e93",rubber:"#252728",iron:"#555550"};function it(e,t,a=0){const o=e.index?e.toNonIndexed():e,s=o.attributes.position.count,r=new Ke(t),n=new Float32Array(3*s),i=new Float32Array(2*s);for(let c=0;c<s;c++)r.toArray(n,c*3),i[2*c]=-1,i[2*c+1]=a;return o.setAttribute("uv",new pe(i,2)),o.setAttribute("color",new pe(n,3)),o}function We(e,t=0,a=0,o=0,s=0,r=0,n=0){return e.applyMatrix4(new xe().compose(new V(t,a,o),new on().setFromEuler(new Bl(s,r,n)),new V(1,1,1)))}const N=(e,t,a,o,s=0,r=0,n=0,i=0,c=0)=>We(it(new Js(e,t,a),o,c),s,r,n,0,i);function Tt(e,t,a,o,s,r,n,i="rlfb",c=0){const l=new Js(e,t,a),f=l.index.array,d=[];for(const h of i){const u="rludfb".indexOf(h)*6;d.push(...f.subarray(u,u+6))}return l.setIndex(d),We(it(l,o),s,r,n,0,c)}const ta=(e,t,a,o,s,r,n=0,i=0)=>We(it(new qt(e,t),a,i),o,s,r,0,n),Ee=(e,t,a,o,s=0,r=0,n=0,i=8,c=0,l=!1)=>We(it(new mt(t,e,a,i,1,l),o,c),s,r+a/2,n);function me(e,t,a,o,s=6,r=a,n=!0,i=0){const c=new V(...e),l=new V(...t),f=l.clone().sub(c);return it(new mt(r,a,f.length(),s,1,n),o,i).applyQuaternion(new on().setFromUnitVectors(new V(0,1,0),f.normalize())).translate(...c.lerp(l,.5).toArray())}function To(e,t,a,o=6,s=6){return it(new Ec(new Bc(e.map(r=>new V(...r))),o,t,s),a)}function fn(e){const t=Gl(e.flat());return t.computeBoundingSphere(),t}function pt(e,t,a,o=0,s=0,r=0){const n=e.map(([f,d])=>new ee(f,d));Vn.isClockWise(n)&&n.reverse();const i=[],c=(f,d)=>i.push(n[f].x,n[f].y,d);for(const[f,d,h]of Vn.triangulateShape(n,[]))c(f,t/2),c(d,t/2),c(h,t/2),c(h,-t/2),c(d,-t/2),c(f,-t/2);for(let f=0;f<n.length;f++){const d=(f+1)%n.length;c(f,-t/2),c(d,-t/2),c(d,t/2),c(f,-t/2),c(d,t/2),c(f,t/2)}const l=new ze;return l.setAttribute("position",new be(i,3)),l.computeVertexNormals(),it(l,a).translate(o,s,r)}function Nt(e,t,a){const o=e/2,s=t/2;return[[-o+a,-s],[o-a,-s],[o,-s+a],[o,s-a],[o-a,s],[-o+a,s],[-o,s-a],[-o,-s+a]]}function Ue(e,t,a=8,o=0,s="both"){const r=[];for(let n=1;n<e.length;n++){const[i,c]=e[n-1],[l,f]=e[n],d=new Gr([new ee(i,c),new ee(l,f)],a);d.normalizeNormals(),r.push(it(d,e[n][2]??t,o))}for(const[n,i]of[[0,Math.PI/2],[e.length-1,-Math.PI/2]]){if(s==="open"||s==="top"&&n===0)continue;const[c,l,f=t]=e[n];r.push(it(new Ao(c,a,i),f,o).rotateX(i).translate(0,l,0))}return fn(r)}const jt=(e,t,a,o,s,r=10,n=0)=>it(new Ao(e,r),t,n).translate(a,o,s),$o=4,A1=8,Ft={accessible:10,corral:11,menu:12,special:13,clearance:14,air:15};function p5(e,t){t(Ft.accessible,()=>{e.fillStyle="#f2f1ec",e.fillRect(0,0,128,128),e.fillStyle="#14509c",e.fillRect(8,6,112,78),e.strokeStyle="#f6f6f4",e.lineWidth=6,e.beginPath(),e.arc(62,58,17,.4,Math.PI*1.75),e.stroke(),e.beginPath(),e.moveTo(60,26),e.lineTo(60,50),e.lineTo(80,50),e.lineTo(90,72),e.stroke(),e.fillStyle="#f6f6f4",e.beginPath(),e.arc(60,18,6,0,7),e.fill(),e.fillStyle="#12602f",e.textAlign="center",e.font="bold 17px Arial",e.fillText("RESERVED",64,104),e.fillText("PARKING",64,122)}),t(Ft.corral,()=>{e.fillStyle="#1d5fa8",e.fillRect(0,0,128,128),e.fillStyle="#f4f4f1",e.textAlign="center",e.font="bold 24px Arial",e.fillText("CART",64,52),e.fillText("RETURN",64,84)}),t(Ft.menu,()=>{e.fillStyle="#2a2220",e.fillRect(0,0,128,128),e.fillStyle="#e9d9b4",e.fillRect(4,4,120,16);const a=["#b5702f","#c99a4a","#8f4c2a","#d8b36a","#7f5a36","#c4542f"];for(let o=0;o<3;o++)for(let s=0;s<3;s++){const r=6+s*40,n=24+o*34;e.fillStyle="#f2e8d2",e.fillRect(r,n,36,30),e.fillStyle=a[(o*3+s)%6],e.beginPath(),e.ellipse(r+18,n+12,12,8,0,0,7),e.fill(),e.fillStyle="#5a4636",e.fillRect(r+4,n+22,20,2),e.fillRect(r+4,n+26,14,2),e.fillStyle="#a3341f",e.fillRect(r+27,n+23,6,5)}}),t(Ft.special,()=>{e.fillStyle="#c73a26",e.fillRect(0,0,128,128),e.fillStyle="#f4e3b8",e.beginPath(),e.ellipse(64,56,42,30,0,0,7),e.fill(),e.fillStyle="#9a5a2a",e.beginPath(),e.ellipse(64,54,28,18,0,0,7),e.fill(),e.fillStyle="#f7f1e4",e.textAlign="center",e.font="bold 20px Arial",e.fillText("ORDER HERE",64,112)}),t(Ft.clearance,()=>{e.fillStyle="#e8bd22",e.fillRect(0,0,128,128),e.fillStyle="#171717",e.fillRect(0,46,128,36),e.fillStyle="#f2c62c",e.textAlign="center",e.font="bold 17px Arial",e.fillText("CLEARANCE 9 FT",64,70);for(let a=-1;a<9;a++)for(const o of[0,82])e.fillStyle="#171717",e.beginPath(),e.moveTo(a*28,o+46),e.lineTo(a*28+14,o+46),e.lineTo(a*28+34,o),e.lineTo(a*28+20,o),e.fill()}),t(Ft.air,()=>{e.fillStyle="#b3202a",e.fillRect(0,0,128,128),e.fillStyle="#f4f2ec",e.textAlign="center",e.font="bold 46px Arial",e.fillText("AIR",64,58),e.font="bold 24px Arial",e.fillText("VACUUM",64,96)})}function g5(){const e=document.createElement("canvas");e.width=128*$o,e.height=128*A1;const t=e.getContext("2d"),a=(l,f)=>{t.save(),t.translate(l%$o*128,Math.floor(l/$o)*128),t.beginPath(),t.rect(0,0,128,128),t.clip(),f(),t.restore()},o=l=>{t.fillStyle=l,t.fillRect(0,0,128,128)},s=(l,f,d,h=2)=>{t.beginPath(),l.forEach(([u,p])=>t.lineTo(u,p)),t.closePath(),t.fillStyle=f,t.fill(),d&&(t.strokeStyle=d,t.lineWidth=h,t.stroke())},r=(l,f,d,h="#202323",u=116,p=64)=>{t.textAlign="center",t.textBaseline="middle",t.fillStyle=h,t.font="bold "+d+"px Arial",t.fillText(l,p,f,u)},n=(l,f=3)=>{t.strokeStyle=l,t.lineWidth=f,t.strokeRect(5,5,118,118)};a(0,()=>{o("#b41f26"),s(Nt(.762,.762,.762/(2+Math.sqrt(2))).map(([l,f])=>[64+l*151,64-f*151]),"#cb2028","#fffaf0",5),r("STOP",66,50,"#fffdf5",106)}),[25,30,35,40,45,50,55,10,15,20,60,65,70,75,80,85].forEach((l,f)=>a(f<7?f+1:f+15,()=>{o("#f4f3ec"),n("#232629"),r("SPEED",24,24),r("LIMIT",48,24),r(String(l),91,65)})),a(8,()=>{o("#176244"),n("#edf2de",3)}),a(9,()=>{o("#164e88"),n("#f2f4ed"),r("BUS",28,31,"#fff"),t.fillStyle="#fff",t.fillRect(30,49,68,45),t.fillRect(35,91,10,11),t.fillRect(83,91,10,11),t.fillStyle="#164e88",t.fillRect(36,54,56,22),r("STOP",114,17,"#fff")}),p5(t,a),a(16,()=>{o("#c62b30"),s([[10,8],[118,8],[64,115]],"#c62b30","#fffaeb",2),s([[19,19],[109,19],[64,99]],"#fff7e5"),r("YIELD",45,19,"#be242c",66)}),a(17,()=>{o("#edb52c"),s([[64,5],[123,64],[64,123],[5,64]],"#edb52c","#252a28",3),t.lineCap="round",t.strokeStyle="#232624",t.lineWidth=7;for(const l of[[[63,44],[56,61],[60,71],[51,84]],[[57,64],[68,72],[75,81]],[[62,48],[69,58],[78,61]],[[61,48],[51,55],[46,64]]])t.beginPath(),l.forEach(([f,d])=>t.lineTo(f,d)),t.stroke();t.beginPath(),t.arc(66,37,5,0,2*Math.PI),t.fillStyle="#232624",t.fill(),t.fillRect(45,90,38,3)}),a(18,()=>{o("#202425"),n("#f6f5e9",3),s([[10,30],[87,30],[87,12],[119,64],[87,116],[87,96],[10,96]],"#f5f5eb"),r("ONE WAY",66,39,"#202425",79,52)}),a(19,()=>{o("#f1f2e8"),n("#27644d"),r("2 HR",28,26,"#27644d"),r("PARKING",58,23,"#27644d"),r("8 AM Ã¢â‚¬â€œ 6 PM",94,14,"#27644d")}),a(20,()=>{o("#ebe6d5"),t.fillStyle="#245e62",t.fillRect(0,0,128,22),r("TRANSIT",12,13,"#fff"),t.strokeStyle="#cac5b6",t.lineWidth=2;for(let l=0;l<8;l++)t.beginPath(),t.moveTo(l*23,22),t.lineTo(l*23-45,128),t.stroke(),t.fillRect(0,38+l*14,128,1);for(const[l,f]of[["#bb563b",[[16,110],[35,82],[57,82],[94,32]]],["#3c7f94",[[10,64],[54,64],[87,96],[119,96]]]]){t.beginPath(),t.strokeStyle=l,t.lineWidth=4,f.forEach(([d,h])=>t.lineTo(d,h)),t.stroke();for(const[d,h]of f)t.fillStyle=l,t.beginPath(),t.arc(d,h,4,0,7),t.fill()}}),a(21,()=>{o("#202928"),t.fillStyle="#d18a46";const l=new Path2D;l.moveTo(48,93),l.lineTo(29,62),l.quadraticCurveTo(25,51,35,54),l.lineTo(46,67),l.lineTo(43,33),l.quadraticCurveTo(44,24,50,30),l.lineTo(54,55),l.lineTo(52,22),l.quadraticCurveTo(55,15,60,22),l.lineTo(62,54),l.lineTo(63,21),l.quadraticCurveTo(67,15,71,23),l.lineTo(71,55),l.lineTo(75,31),l.quadraticCurveTo(81,24,82,33),l.lineTo(80,71),l.lineTo(73,94),l.closePath(),t.fill(l)}),a(31,()=>{t.clearRect(0,0,128,128),t.fillStyle="#99a7a6";for(let l=0;l<128;l+=16)t.fillRect(l,0,3,128),t.fillRect(0,l,128,3);t.strokeStyle="#aab6b4",t.lineWidth=9,t.strokeRect(1,1,126,126)});const c=new vi(e);return c.colorSpace=_e,c.anisotropy=8,c.flipY=!1,c}const v5=(e,t)=>[[-e/2,-t/2],[e/2,-t/2],[e/2,t/2],[-e/2,t/2]],m5=Nt(.762,.762,.762/(2+Math.sqrt(2))),x5=[[0,-.539],[.539,0],[0,.539],[-.539,0]],b5=[[-.4572,.264],[.4572,.264],[0,-.528]];function fs(e,t,a,o,s){const r=new Rc(e.map(([d,h])=>new ee(d,h))),n=it(new kc(r),"#ffffff"),i=n.attributes.position,c=n.attributes.uv;n.computeBoundingBox();const{min:l,max:f}=n.boundingBox;for(let d=0;d<i.count;d++){const h=(i.getX(d)-l.x)/(f.x-l.x),u=(f.y-i.getY(d))/(f.y-l.y);c.setXY(d,(t%$o+.009+.982*h)/$o,(Math.floor(t/$o)+.009+.982*u)/A1)}return n.translate(a,o,s)}const ga=(e,t,a,o,s,r)=>fs(v5(e,t),a,o,s,r);function Pr(e,t=!1){const a=N(.05,e+.28,t?.05:.008,D.galv,0,(e-.28)/2,-.03),o=a.attributes.position,s=a.attributes.uv;for(let n=0;n<o.count;n++)s.setXY(n,-3+o.getX(n),o.getY(n));const r=t?[]:[-.022,.022].map(n=>N(.008,e+.28,.026,D.steel,n,(e-.28)/2,-.042));return fn([a,...r,N(.065,.28,.065,D.steel,0,-.095,-.03)]).translate(0,0,t?.003:.025)}function b0(e,t,a,o=0){const s=Nt(e,t,.018);return We(fn([pt(s,.021,D.edge),fs(s,8,0,0,.011),fs(s,8,0,0,.011).rotateY(Math.PI)]),0,a,0,0,o)}function w5(e){const t=(a,o,s,r,n,i=!1)=>e([Pr(r,i),pt(a,.012,D.galv,0,s,.005),fs(a,o,0,s,.012)],n);return{"sign.stop":t(m5,0,2.2,2.46,150),"sign.bus":e([Pr(2.43,!0),pt(Nt(.4,.55,.026),.012,D.galv,0,2.25,.005),ga(.398,.548,9,0,2.25,.012),N(.29,.49,.045,D.dark,0,1.44,.03),ga(.266,.463,20,0,1.44,.054)],130),"sign.speed":t(Nt(.61,.762,.035),2,2.15,2.42,140),"sign.street":e([Pr(2.6,!0),b0(1.02,.18,2.7,Math.PI/2),b0(1.02,.18,2.9),N(.03,.05,.03,D.steel,0,2.8,0)],130),"sign.yield":t(b5,16,2.29,2.47,150),"sign.crossing":t(x5,17,2.26,2.56,150),"sign.oneway":t(Nt(.9144,.3048,.024),18,2.3,2.38,140,!0),"sign.parking":t(Nt(.305,.457,.02),19,2.15,2.3,120,!0)}}function ms(e,t,a=!1){if(!a){const o=Ue([[e*1.2,-.29],[e*1.14,.08]],D.concrete,8,0,"top"),s=Ue([[e*.79,.126],[e*.79,.174,D.iron],[e*.68,.21],[e*.66,.47],[e*.49,.56]],t,8,0,"top"),r=[];for(const n of[-1,1])for(const i of[-1,1])r.push(Ue([[.021,.128],[.021,.157]],D.iron,5,0,"top").translate(n*e*.68,0,i*e*.68));return[o,s,...r,N(e*1.72,.05,e*1.72,t,0,.103,0),N(e*.57,.19,.021,D.iron,0,.333,e*.642),ta(e*.49,.168,t,0,.333,e*.642+.012),ta(.025,.015,D.black,0,.393,e*.642+.014)]}return[Ue([[e*1.2,-.29],[e*1.14,.08]],D.concrete,8,0,"top"),N(e*1.72,.05,e*1.72,t,0,.103,0),...[-1,1].flatMap(o=>[-1,1].map(s=>jt(.023,D.iron,0,0,0,6).rotateX(-Math.PI/2).translate(o*e*.68,.13,s*e*.68))),Ue([[e*.72,.126],[e*.69,.48],[e*.49,.56]],t,8,0,"open"),N(e*.64,.19,.022,D.steel,0,.31,e*.66)]}function M1(e,t,a){const o=Ue([[.13,0],[.18,.046],[.12,.12]],D.steel,6,0,"top").scale(1,1,1.85),s=Ue([[.075,-.065],[.14,0]],D.lens,6,0,"both").scale(1,1,1.55);return[o,s].map(r=>r.scale(a,a,a).translate(0,e,t))}function y5(e,t,a=1,o=!0){const s=Ue([[.16,0],[.215,.045,D.dark],[.21,.105],[.145,.17,D.galv],[.05,.185]],D.steel,10).scale(.94,1,1.82),r=Ue([[.065,-.075],[.135,-.048],[.152,.004,"#bfbbab"]],D.lens,10,o?5:0).scale(.94,1,1.46);return[s,r].map(n=>n.scale(a,a,a).translate(0,e+.035,t))}function w0(e,t,a=!1){const o=e-.55,s=[...ms(.235,D.galv),Ee(.114,.069,o-.43,D.galv,0,.48,0,10,0,!0),To([[0,o-.03,0],[0,o+.19,.14],[0,e+.08,t*.61],[0,e+.09,t-.12]],.054,D.galv,5,7)];return a?[...s,pt(Nt(.38,.12,.034),.82,D.steel,0,e+.075,t),N(.31,.035,.62,D.lens,0,e+.002,t,0,5),...[-.19,0,.19].map(r=>N(.38,.021,.035,D.dark,0,e+.135,t+r))]:[...s,...y5(e,t)]}function A5(){return[...ms(.16,D.dark),Ee(.073,.046,4.42,D.dark,0,.49,0,8,0,!0),Ue([[.05,4.86],[.13,4.94],[.15,4.98]],D.dark,6),Ee(.123,.19,.36,D.lens,0,5.15-.18,0,6,5,!0),...Array.from({length:6},(t,a)=>{const o=a*Math.PI/3,s=Math.sin(o),r=Math.cos(o);return me([s*.124,4.97,r*.124],[s*.19,5.33,r*.19],.014,D.dark,4)}),Ue([[.219,5.328],[.228,5.356,"#786649"],[.083,5.495],[.035,5.51],[.016,5.56,"#98805a"]],D.dark,6)]}function M5(){const e=[Ee(.31,.295,1.12,D.concrete,0,-.36,0,12),N(.28,.045,.28,D.steel,0,.783,0),N(.16,7.13,.16,D.dark,0,4.356,0),N(.077,.24,.013,D.steel,0,1.08,.081),N(1.63,.095,.093,D.dark,0,7.916,0)];for(const t of[-.78,.78])e.push(pt(Nt(.44,.15,.03),.55,D.dark,t,7.89,0),N(.36,.035,.45,D.lens,t,7.81,0,0,5),...[-.13,0,.13].map(a=>N(.39,.023,.025,D.steel,t,7.974,a)));return e}function S5(){const e=[...ms(.32,D.galv),Ee(.19,.116,15.25,D.galv,0,.47,0,10,0,!0),N(3.14,.13,.16,D.steel,0,15.64,0)];for(const t of[-1.21,-.61,0,.61,1.21])e.push(me([t,15.64,0],[t,15.81,.045],.046,D.iron,5),We(N(.52,.41,.18,D.dark),t,15.838,.114,.41,t*.1),We(N(.445,.325,.015,D.lens,0,0,.094,0,5),t,15.838,.114,.41,t*.1));return e}function D5(){const e=[[0,5.73,.101],[.13,5.944,.09],[.34,5.97,.078],[.68,6.01,.06],[1,5.98,.047]],t=new mt(1,1,1,7,e.length-1,!0).rotateZ(Math.PI/2),a=t.attributes.position;for(let i=0;i<a.count;i++){const[c,l,f]=e[Math.round((.5-a.getX(i))*(e.length-1))];a.setXYZ(i,-c,l+a.getY(i)*f,a.getZ(i)*f)}t.computeVertexNormals();const o=it(t,D.galv,9),s=To([[0,5.99,0],[0,6.55,.14],[0,6.91,.76],[0,6.91,1.59]],.066,D.galv,4,5),{position:r,normal:n}=s.attributes;for(let i=0;i<r.count;i++){const c=.029*Math.min(1,Math.max(0,r.getZ(i)/1.59));r.setXYZ(i,r.getX(i)-n.getX(i)*c,r.getY(i)-n.getY(i)*c,r.getZ(i)-n.getZ(i)*c)}return[...ms(.29,D.dark,!0),Ue([[.153,.47],[.143,1.26,D.dark],[.095,6.13]],D.galv,8,0,"open"),o,Ee(.13,.128,.25,D.dark,0,5.61,0,8),s,...M1(6.82,1.68,1.1),N(.43,.45,.26,D.dark,.2,2.94,.13),ga(.355,.365,21,.2,2.94,.265),N(.43,.045,.18,D.black,.2,3.167,.31),N(.12,.23,.065,D.yellow,0,1.06,.15),jt(.036,D.edge,0,1.045,.185),N(.4,.83,.27,D.steel,-.12,1.8,-.16),Tt(.35,.74,.02,D.galv,-.12,1.8,-.306,"rludb")]}function C5(){const e=[pt(Nt(.635,1.345,.082),.026,"#353c3b",0,0,-.11),pt(Nt(.372,1.108,.053),.245,"#ad7727"),me([0,.5,0],[0,.72,0],.047,D.steel,6),N(.15,.07,.14,D.galv,0,.696,0)];for(const[t,a]of[[.35,1],[0,2],[-.35,3]]){e.push(jt(.162,D.black,0,t,.125,12),jt(.14,"#252b2b",0,t,.135,14,a));const o=new mt(.159,.164,1,7,1,!0,Math.PI*.37,Math.PI*1.26).rotateX(Math.PI/2),s=o.attributes.position;for(let i=0;i<s.count;i++)s.setZ(i,s.getZ(i)>0?.115+.18*(s.getY(i)/.164+1)*.5:0);o.computeVertexNormals();const r=it(o,D.black),n=r.clone().scale(-1,1,1);e.push(r.translate(0,t,.131),n.translate(0,t,.131))}return e}function T5(){return[...ms(.16,D.dark,!0),Ee(.074,.062,3.17,D.galv,0,0,0,7),N(.49,.5,.24,D.dark,0,2.71,.15),ga(.405,.415,21,0,2.71,.277),N(.48,.04,.22,D.black,0,2.97,.32),N(.12,.22,.07,D.yellow,0,1.07,.09),jt(.038,D.edge,0,1.07,.13)]}function E5(){return[...ms(.28,D.dark,!0),Ee(.154,.092,6.95,D.galv,0,0,0,8),Ee(.13,.13,.16,D.dark,0,6.42,0,8),Ee(.12,.12,.08,D.steel,0,6.94,0,8)]}function y0(e=!1){const t=[Ee(.174,.103,10.62,D.wood,0,-.52,0,9),N(2.52,.14,.145,"#806446",0,9.105,0),...[-1,1].map(a=>me([0,8.53,.04],[a*.83,9.1,.045],.022,D.steel,4)),...e?[]:[Ue([[.194,7.47],[.222,7.5],[.216,8.17],[.237,8.2],[.225,8.24]],"#9fa69d",7,0,"top").translate(.32,0,0),N(.18,.55,.1,D.steel,.15,7.87,0),Ee(.04,.032,.16,D.iron,.32,8.23,0,6),me([-.13,-.2,0],[-.13,7.52,0],.028,D.steel,5),me([0,8.7,0],[.1,-.17,-2.03],.011,D.steel,4),me([.072,2.18,-1.5],[.1,.14,-1.96],.025,"#c6a854",5),To([[0,7.06,0],[-.25,7.32,0],[-.9,7.57,0],[-1.25,7.58,0]],.037,D.galv,4,5),...M1(7.52,0,.64).map(a=>a.rotateY(-Math.PI/2).translate(-1.31,0,0))]];for(const a of[-1.1,-.45,.45,1.1])t.push(Ue([[.044,9.17],[.067,9.215],[.041,9.242],[.051,9.266],[.037,9.303]],"#8a9c90",4,0,"top").translate(a,0,0));return t}function B5(){const e=[];for(const t of[-1,1])for(const a of[-1,1])e.push(N(.42,.56,.42,D.concrete,t*2.4,-.14,a*2.4),me([t*2.4,.08,a*2.4],[t*.34,27,a*.34],.11,D.galv,5));for(const[t,a]of[[.1,5],[5,10],[10,15],[15,20],[20,25]]){const o=2.4-2.06*t/27,s=2.4-2.06*a/27;for(const[r,n,i,c]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])e.push(me([r*o,t,n*o],[i*s,a,c*s],.068,D.galv,4))}for(const[t,a]of[[21,5.5],[25,4]]){e.push(N(a*2,.16,.2,D.galv,0,t,0));for(const o of[-1,1])e.push(me([o*.64,t-1.56,0],[o*a,t,0],.084,D.galv,4),Ee(.094,.08,.63,D.iron,o*(a-.12),t-.64,0,6))}return e}function R5(e){return{"lamp.street":e(w0(8.75,2.2),420),"lamp.highway":e(w0(11.9,3,!0),520),"lamp.residential":e(A5(),260),"lamp.lot":e(M5(),380),"lamp.flood":e(S5(),600),"signal.mast":e(D5(),420),"signal.head":e(C5(),420),"signal.span":e(E5(),420),"signal.walk":e(T5(),320),"pole.line":e(y0(!0),430),"pole.utility":e(y0(),430),pylon:e(B5(),1200)}}function k5(){const e="#b53a2c",t="#a33023";function a(s,r,n){const i=Ue([[s,r],[s,r+n]],D.iron,5,0,"top");return i.computeVertexNormals(),i}const o=[Ue([[.135,-.18],[.13,.058,"#593932"],[.107,.084,t],[.107,.49],[.141,.505,"#6a2822"],[.141,.547],[.065,.65]],e,8,0,"top"),a(.033,.65,.059)];for(const[s,r,n,i]of[[1,0,.058,.39],[-1,0,.058,.39],[0,1,.083,.335]]){const c=Ue(r?[[n*.84,.058],[n*1.08,.14,"#642720"],[n*1.08,.189]]:[[n*.82,.061],[n*1.08,.189]],t,r?7:6,0,"top"),l=a(n*.43,.188,.032);for(const f of[c,l])o.push(We(f.rotateX(Math.PI/2).rotateY(Math.atan2(s,r)),0,i,0))}return o}function I5(){const e=[Ue([[.25,-.085],[.25,.035],[.047,.082],[.047,.704]],D.dark,8),Ue([[.346,.701],[.366,.718],[.366,.753,"#c6a474"],[.349,.769]],"#816048",12,0,"top")];for(const t of[-1,1]){const a=.681*t;e.push(N(.441,.048,.442,"#a27253",a,.451,0));for(const o of[-.18,.18])e.push(me([a-t*.2,-.068,o],[a-t*.15,.44,o],.019,D.dark,4),me([a+t*.132,-.068,o],[a+t*.257,.86,o],.019,D.dark,4));for(const o of[.683,.798])e.push(N(.041,.083,.443,"#986848",a+t*(.14+.135*o),o,0))}return e}function P5(){const e=[];for(const t of[-.63,.63])e.push(Tt(.115,.19,.53,D.dark,t,-.062,-.045,"rlufb"),me([t,.03,.13],[t,.44,.095],.034,D.dark,5),me([t,.03,-.24],[t,.9,-.345],.034,D.dark,5),Tt(.07,.055,.46,D.dark,t,.415,-.055,"rldfb"),To([[t,.42,.13],[t,.64,.13],[t,.65,-.15],[t,.63,-.31]],.023,D.dark,4,4));for(const[t,a]of[-.2,-.074,.052,.178].entries())e.push(N(1.65,.04,.114,["#89634a","#936849","#9e7554","#936f4d"][t],0,.46,a));for(const[t,a]of[.625,.76,.895].entries())e.push(We(N(1.65,.111,.04,["#805a3c","#936949","#9e7856"][t]),0,a,-.278-(a-.62)*.16,-.16));return e}function z5(){const e=[Ue([[.244,-.14],[.258,.1],[.255,.857,"#212a2b"],[.285,.879],[.282,.94],[.175,.975,"#586565"],[.145,.85,"#151a1a"]],D.dark,12,0,"top")];for(let t=0;t<12;t++){const a=t*Math.PI/6;e.push(Tt(.068,.777,.023,"#465556",Math.sin(a)*.257,.478,Math.cos(a)*.257,"rlf",a))}return e}function L5(){const e=[[-.113,0],[.113,0],[.113,.139],[.099,.184],[.063,.217],[0,.232],[-.063,.217],[-.099,.184],[-.113,.139]],t=pt(e,.48,"#414b4f",0,1.025,.052),a=pt(e.map(([r,n])=>[r*.94,n*.961]),.012,"#525d60",0,1.029,.299);function o(r,n){const i=r.attributes.uv;for(let c=0;c<i.count;c++)i.setX(c,n);return r}const s=[];for(const r of[-.065,.165]){const n=e.slice(2),i=new qt(1,1,n.length-1,1),c=i.attributes.position;for(let l=0;l<c.count;l++){const[f,d]=n[l%n.length];c.setXYZ(l,f*1.041,1.032+d,r+(l<n.length?.009:-.009))}i.computeVertexNormals(),s.push(o(it(i,"#969f9e"),-9))}return[...s,o(N(.092,1.25,.092,D.wood,0,.403,-.069),-6),o(N(.115,.065,.49,D.wood,0,.997,.052),-6),o(me([0,.79,-.07],[0,.984,.176],.034,D.wood,4),-6),o(N(.198,.025,.017,D.black,0,1.241,.342),-8),o(jt(.014,D.edge,.087,1.179,.342,6),-8),o(t,-7),o(a,-7),o(N(.069,.018,.024,D.edge,0,1.188,.312),-7),o(N(.012,.08,.018,"#ad4033",.119,1.151,.133),-10),o(N(.014,.034,.068,"#bf4132",.12,1.18,.155),-10)]}function F5(){const e=[];for(const a of[-1.6,1.6])for(const o of[-.6,.6])e.push(Tt(.16,.59,.16,D.steel,a,-.255,o,"rlufb"),Tt(.066,2.41,.066,D.dark,a,1.226,o));for(const a of[-1.59,1.59])e.push(Tt(.021,.026,1.14,D.dark,a,2.21,0,"rlud"),Tt(.021,.035,1.14,D.dark,a,.31,0,"rlud"),Tt(.016,.045,1.14,"#cdd8d3",a,1.36,0,"rl"),Tt(.012,.017,1.14,D.glass,a,1.43,0,"rl"));for(const a of[.31,1.36,1.43,2.21]){const o=a===1.36||a===1.43;e.push(Tt(3.14,a===1.36?.047:.027,.017,o?"#cdd8d3":D.dark,0,a,-.6,o?"fb":"udfb"))}e.push(N(.05,2.13,.05,D.dark,.51,1.25,-.6),N(.71,1.06,.09,D.steel,1.04,1.47,-.575),ga(.637,.97,20,1.04,1.47,-.527),N(.68,.081,.11,"#1e656e",1.04,2.039,-.575),ta(.5,.023,"#e9e9d7",1.04,2.039,-.518));for(const a of[-1.02,.26])e.push(N(.09,.71,.11,D.dark,a,.16,-.3),N(.1,.045,.44,D.dark,a,.44,-.3));for(const[a,o]of[-.44,-.295,-.15].entries())e.push(N(2.12,.045,.125,["#866246","#a5815c","#977653"][a],-.37,.49,o));e.push(N(2.12,.13,.04,"#9e8264",-.37,.79,-.5),...[-1.02,.26].map(a=>N(.048,.36,.05,D.dark,a,.63,-.512)));const t=[[-.8,0],[.8,0],[.8,.073],[.46,.153],[0,.184],[-.46,.153],[-.8,.073]];return e.push(We(pt(t,3.5,"#586666"),0,2.4,0,0,Math.PI/2),N(3.55,.067,.074,D.dark,0,2.426,.8),N(3.55,.067,.074,D.dark,0,2.426,-.8),N(3.49,.096,.016,"#296d75",0,2.46,.842),N(1.65,.04,.15,D.dark,0,2.384,.18),ta(1.56,.098,D.lens,0,0,0,0,5).rotateX(Math.PI/2).translate(0,2.362,.18)),e}function N5(){const e=[N(.44,.32,.46,D.concrete,0,-.1,0),N(.16,.78,.21,D.steel,0,.43,0),N(1.13,.87,.43,"#9d9d8b",0,1.17,0),N(1.19,.056,.48,"#777e71",0,1.631,0)];for(const t of[-.361,0,.361])for(const a of[.9,1.17,1.44])e.push(Tt(.349,.253,.014,"#b9b9a7",t,a,.219,"rludf"),jt(.014,D.dark,t+.12,a,.229,5),ta(.097,.028,"#ecebdd",t-.091,a+.069,.228));return e}function O5(){return[N(.42,.3,.36,D.iron,0,-.1,0),N(.355,.52,.32,"#a94f32",0,.31,0),N(.48,.54,.37,"#b15434",0,.82,0),We(N(.52,.048,.43,"#933d27"),0,1.106,0,-.07),N(.381,.386,.034,"#514c43",0,.847,.185),N(.313,.324,.013,"#d9d3b9",0,.847,.209),N(.26,.046,.008,D.iron,0,.951,.219),...[-.075,.065].map(e=>N(.113,.127,.009,"#8c9085",e,.831,.219)),N(.247,.027,.037,D.edge,0,.607,.202)]}function U5(){return[pt([[-.19,.12],[.19,.12],[.24,.81],[-.24,.81]],.47,"#3d584c"),We(N(.51,.065,.53,"#374b42"),0,.83,0,-.05),N(.32,.035,.07,D.black,0,.811,-.27),...[-.195,.195].map(t=>me([t-.037,.115,-.165],[t+.037,.115,-.165],.115,D.rubber,9,.115,!1)),...[-.13,0,.13].map(t=>N(.015,.45,.018,"#50695a",t,.48,.239)),N(.34,.33,.085,"#384e43",0,-.02,.17)]}function H5(){return[Ee(.1,.09,.25,D.concrete,0,-.22,0,8),Ee(.052,.042,1.16,D.galv,0,.027,0,8),pt(Nt(.235,.38,.058),.166,D.dark,0,1.31,0),pt(Nt(.222,.16,.049),.177,D.steel,0,1.445,0),N(.143,.064,.012,"#9baea0",0,1.447,.093),N(.078,.012,.01,D.black,0,1.333,.086),jt(.036,D.steel,.039,1.242,.087,8),N(.035,.012,.009,D.dark,.039,1.242,.09)]}function A0(e,t,a,o,s=!1){const r=[N(e+.14,.34,a+.15,D.concrete,0,-.09,0),Tt(e,t,a,o,0,t/2+.065,0),N(e+.036,.042,a+.044,o,0,t+.082,0)];s&&r.push(Tt(.082,1.37,.082,D.steel,.49,.55,-.15),N(.18,.3,.15,D.galv,.49,1.32,-.15),jt(.063,D.dark,.49,1.37,-.073,7),ta(.132,.04,D.yellow,.49,1.22,-.072));for(const n of[-1,1])r.push(N(e*.474,t*.9,.018,o,n*e*.243,t*.54,a/2+.01),N(.022,t*.105,.024,D.iron,n*e*.054,t*.54,a/2+.025));for(let n=0;n<4;n++)r.push(ta(e*.27,.016,D.iron,-e*.24,t*.32+n*.037,a/2+.022),ta(e*.27,.008,D.edge,-e*.24,t*.32+n*.037+.012,a/2+.022));return r.push(ta(.115,.082,"#dac285",e*.29,t*.81,a/2+.023),ta(.088,.015,D.iron,e*.29,t*.82,a/2+.025),ta(.055,.008,D.iron,e*.29,t*.799,a/2+.025)),r}function G5(){const e=[Ue([[.45,-.22],[.45,.06,"#776c5b"],[.54,.51],[.56,.54,"#817461"],[.56,.6],[.485,.6,"#beb19a"],[.484,.526,"#534d40"]],"#a79c89",10,0,"top")],t=new ze;t.setAttribute("position",new be([0,0,0,-.076,.62,.07,0,1,.21,.076,.62,.07,0,.6,.11],3)),t.setIndex([0,3,4,4,3,2,0,4,1,1,4,2,0,4,3,4,2,3,0,1,4,1,2,4]);const a=["#536949","#76884d","#657a43"].map(o=>it(t,o));for(const o of a)o.computeVertexNormals();for(let o=0;o<12;o++){const s=o*2.4,r=.23+o%4*.052,n=.16+o%3*.054,i=a[o%3].clone();i.scale(1,r,1),e.push(We(i,Math.sin(s)*n,.521,Math.cos(s)*n,0,s))}return e}function W5(){const e=[];for(const t of[-1,1])e.push(N(1.28,.16,.095,D.iron,0,-.069,t*.59),N(.095,.16,1.09,D.iron,t*.59,-.069,0));for(const t of[-.46,-.32,-.18,0,.18,.32,.46])if(Math.abs(t)>.25)e.push(N(.075,.052,1.09,D.iron,t,-.014,0));else for(const a of[-.388,.388])e.push(N(.075,.052,.31,D.iron,t,-.014,a));return e}function Q5(e){const t=e(F5(),220),a=[it(new qt(3.13,1.9),D.glass).translate(0,1.26,-.6)];for(const s of[-1.59,1.59])a.push(We(it(new qt(1.13,1.9),D.glass),s,1.26,0,0,Math.PI/2));const o=e(a,220,!1,{},!0);return{hydrant:e(k5(),130),bench:e(P5(),140),bin:e(z5(),110),mailbox:e(L5(),110),shelter:{...t,parts:[t,o]},cafe:e(I5(),85),bikerack:e([To([[-.35,-.14,0],[-.35,.53,0],[-.31,.74,0],[-.18,.81,0],[.18,.81,0],[.31,.74,0],[.35,.53,0],[.35,-.14,0]],.035,D.steel,12,6),...[-.35,.35].map(s=>Ee(.092,.083,.17,D.galv,s,-.143,0,8))],90),"mailbox.cluster":e(N5(),120),newspaper:e(O5(),95),"bin.cart":e(U5(),105),"parking.meter":e(H5(),115),planter:e(G5(),120),"tree.grate":e(W5(),80,!1),"utility.cabinet":e(A0(.73,1.23,.46,"#a7ada7",!0),140),"utility.transformer":e([...A0(1.32,.97,1.04,"#647563"),...[-.31,-.19,-.07,.05,.17].map(s=>N(.068,.48,.043,"#586b57",.684,.41,s)),N(.11,.115,.051,D.iron,.046,.62,.554)],160),"utility.cover":e([Ee(.325,.325,.11,D.iron,0,-.105,0,16),Ee(.295,.291,.009,"#686960",0,.005,0,16),...[-.15,-.075,0,.075,.15].map(s=>N(.016,.004,.45-Math.abs(s)*.72,D.iron,s,.016,0))],80,!1)}}function V5(){const e=[N(1.92,.12,.12,D.galv,0,.39,-1.62),N(.13,.12,1.55,D.steel,0,.45,3.31),N(.16,.15,.28,D.black,0,.49,4.02),N(.08,.61,.09,D.galv,0,.76,2.64),me([-.99,.31,0],[.99,.31,0],.07,D.iron)];for(const o of[-1,1])e.push(N(.1,.14,3.15,D.galv,o*.78,.41,-.08),me([o*.78,.41,1.47],[0,.45,3.12],.075,D.galv,4),me([o*.84,.31,0],[o*1.06,.31,0],.31,D.rubber,12,.31,!1),me([o*1.06,.31,0],[o*1.08,.31,0],.17,D.edge,8,.17,!1),N(.3,.065,.87,D.steel,o*.95,.67,0),N(.2,.12,.07,D.red,o*.82,.44,-1.71),N(.11,.15,3.1,D.wood,o*.45,.55,-.04));const t=[[-.8,-1.54],[.8,-1.54],[.8,1.1],[.58,1.96],[0,2.56],[-.58,1.96],[-.8,1.1]],a=(o,s,r,n)=>We(pt(o,s,n),0,r,0,Math.PI/2);e.push(a(t,.49,.86,"#e3e3d9"),a(t,.07,1.14,D.blue),a(t.map(([o,s])=>[o*.89,s*.91]),.022,1.18,D.dark));for(const o of[-1,.19,1.26])e.push(N(1.46,.09,.35,D.edge,0,1.23,o));return e}function j5(e){const t=(i,c,l,f,d,h)=>[N(i+.055,c+.066,.115,D.dark,f,d,h-.059),ga(i,c,l,f,d,h)],a=[];for(const i of[-1.22,1.22])a.push(me([i,-.51,-2.39],[i,2.46,-2.39],.037,D.galv,4),We(pt([[-2.39,.951],[2.24,.951],[2.365,.826],[2.365,-.51],[2.435,-.51],[2.435,.85],[2.27,1.021],[-2.39,1.021]],.055,D.galv),i,0,0,0,-Math.PI/2),me([i,.47,-2.39],[i,.47,2.4],.027,D.galv,4));a.push(me([-1.22,.98,2.38],[1.22,.98,2.38],.035,D.galv,4),me([-1.22,2.46,-2.39],[1.22,2.46,-2.39],.035,D.galv,4),...t(1.5,.42,Ft.corral,0,2.23,-2.32),ga(1.5,.42,Ft.corral,0,0,0).rotateY(Math.PI).translate(0,2.23,-2.442));const o=-.4,s=.49,r=[[-.41,.94],[.38,.855],[.3,.58],[-.32,.58]];for(const i of[-1,1]){const c=o+i*s/2,l=fs(r,31,0,0,0);a.push(We(l,c,0,0,0,-Math.PI/2),We(fs(r.map(([d,h])=>[-d,h]),31,0,0,0),c,0,0,0,Math.PI/2));const f=[[-.42,.085],[.34,.085],[.34,.13],[-.33,.13],[-.175,.603],[-.228,.603]];a.push(We(pt(f,.033,D.steel),c,0,0,0,-Math.PI/2));for(const d of[-.39,.32])a.push(We(Ue([[.078,0],[.078,.041]],D.rubber,5,0,"top"),c,.075,d,0,0,-i*Math.PI/2))}for(const[i,c,l]of[[-.41,.94,-.32],[.38,.855,.3]]){const f=ga(s,c-.58,31,0,0,0),d=f.attributes.position;for(let h=0;h<d.count;h++)d.getY(h)<0&&d.setZ(h,l-i);f.computeVertexNormals(),a.push(f.clone().scale(-1,1,1).translate(o,(c+.58)/2,i),f.translate(o,(c+.58)/2,i))}a.push(me([o-.28,.94,-.41],[o+.28,.94,-.41],.028,D.red,4,.028,!0));const n=We(pt([[-.115,-.23],[.115,-.23],[.115,.055],[.073,.145],[-.073,.145],[-.115,.055]],1.83,"#b5b2a6"),0,0,0,0,Math.PI/2);return{"lot.accessible":e([Pr(1.92,!0),N(.31,.46,.017,D.galv,0,1.75,.006),ga(.31,.46,Ft.accessible,0,1.75,.016),Ue([[.094,-.22],[.094,.82],[.088,.866],[.051,.89]],D.yellow,8).translate(0,0,-.03)],120),"lot.stop":e([n,...[-.68,.68].map(i=>Ee(.019,.019,.009,D.iron,i,.145,0,6)),...[-.46,.46].map(i=>We(N(.24,.009,.057,"#d5ba71"),i,.103,.094,1.13))],95,!1),"lot.trailer":e(V5(),190,!1),"lot.corral":e(a,170),"lot.menu":e([N(2.62,.42,.58,D.concrete,0,-.12,-.1),...[-.95,.95].map(i=>N(.13,1.05,.14,D.dark,i,.58,-.1)),...[-.88,0,.88].flatMap((i,c)=>t(.79,1.33,c===2?Ft.special:Ft.menu,i,1.66,.02)),N(2.76,.075,.46,D.dark,0,2.385,-.025),N(2.61,.091,.12,D.steel,0,1.18,-.164)],190),"lot.speaker":e([N(.49,.27,.43,D.concrete,0,-.075,0),N(.3,1.3,.23,D.dark,0,.71,0),We(N(.352,.052,.3,D.black),0,1.39,0,-.09),N(.24,.32,.018,"#606a6c",0,1.12,.122),...[0,1,2,3,4].map(i=>N(.177,.014,.013,D.black,0,1.03+i*.042,.137)),jt(.03,D.edge,.072,.854,.118,8),N(.151,.08,.016,"#6f8a89",0,.723,.122)],120),"lot.clearance":e([Ee(.135,.13,.42,D.concrete,0,-.3,0),Ee(.082,.07,3,D.yellow,0,.095,0),me([0,3.02,0],[2.9,3.02,0],.055,D.yellow,8,.048,!1),me([0,2.64,0],[.57,3.02,0],.03,D.yellow,5),...[.7,2.2].map(i=>me([i,3,0],[i,2.82,0],.011,D.iron,4)),...t(2,.18,Ft.clearance,1.45,2.735,.042)],170),"lot.air":e([N(1.08,.39,.71,D.concrete,0,-.113,0),N(.6,1.32,.41,"#a3aba9",0,.756,0),N(.65,.106,.46,D.red,0,1.468,0),ga(.445,.4,Ft.air,0,1.19,.208),jt(.082,D.edge,0,.802,.207,10),jt(.062,"#344545",0,.802,.209,10),To([[.29,.96,.08],[.48,.76,.17],[.47,.31,.2],[.34,.29,.2],[.31,.76,.16]],.024,D.black,7,5),To([[-.29,1,.08],[-.47,.72,.18],[-.48,.27,.2],[-.35,.28,.2],[-.31,.72,.15]],.031,D.rubber,7,5)],130),"lot.bollard":e([Ee(.134,.127,.26,D.concrete,0,-.22,0,10),Ue([[.086,.037],[.086,.98],[.077,1.026],[.04,1.049]],D.yellow,10),Ee(.087,.087,.055,"#eee2ac",0,.84,0,10,0,!0)],130)}}const ar=e=>!!e?.length&&e.every(t=>/^(left|sharp_left|reverse)$/.test(t)),S1=e=>Hl(String(e))%1e3/1e3,$n=(e,t)=>(e%t+t)%t,Vs=e=>e.green+e.yellow+e.clear,Yr=e=>e.reduce((t,a)=>t+Vs(a),0),M0=[0,1].map(e=>({phase:e,left:!1,green:16,yellow:3.6,clear:1.6}));let D1=new Map;function q5(e){const t=[];for(const a of[0,1]){const o=e.filter(l=>l.signal.phase===a);let s=1,r=9,n=0;for(const l of o)s=Math.max(s,l.count||1),r=Math.max(r,l.speed||0),n=Math.max(n,l.aadt||0);const i=r>17?2:1.6;o.some(l=>ar(l.turns))&&t.push({phase:a,left:!0,green:s>=3?8:6,yellow:3,clear:i});const c=Math.min(30,12+2*(s-1)+(a?0:3)+Math.round(Math.min(5,n/6e3)));t.push({phase:a,left:!1,green:c,yellow:r>17?4.5:r>12?3.8:3,clear:i})}return t}function C1(e,t){let a=$n(t+S1(e.node)*e.cycle,e.cycle);for(e.i=0;e.i<e.stages.length-1&&a>=Vs(e.stages[e.i]);)a-=Vs(e.stages[e.i++]);e.since=t-a,e.green=e.stages[e.i].green}function Y5(e,t){(t<e.time||t-e.time>2*e.cycle)&&C1(e,t),e.time=t;let a=e.stages[e.i];for(;t>=e.since+e.green+a.yellow+a.clear;)e.since+=e.green+a.yellow+a.clear,++e.i===e.stages.length&&(e.i=0,e.pending&&(e.stages=e.pending,e.cycle=Yr(e.stages),e.pending=null)),a=e.stages[e.i],e.green=a.green,a.left||(e.green=Math.max(e.green,e.calls[a.phase]),e.calls[a.phase]=0);e.stage=a;const o=t-e.since;if(o>=e.green-2&&o<e.green&&e.green<a.green+6)for(const s of e.lanes){if(s.signal.phase!==a.phase||ar(s.turns)!==a.left)continue;const r=s.cars[0];if(r&&s.length-r.s<Math.max(18,r.v*2.5)&&(r.v>1||s.cars.length>1)){e.green=Math.min(a.green+6,e.green+2);break}}e.color=o<e.green?"green":o<e.green+a.yellow?"yellow":"red"}function T1(e,t,a){return e.stage.phase===t&&e.stage.left===a?e.color:"red"}function K5(e,t,a,o,s){const r=D1.get(e),n=r?.stages??M0,i=r?.cycle??Yr(M0);let c=$n(a+S1(e)*i,i),l=0;if(r&&a>=r.since)if(c=a-r.since,l=r.i,c>=r.green+r.stage.yellow+r.stage.clear)c=$n(c-r.green-r.stage.yellow-r.stage.clear,i),l=(l+1)%n.length;else return r.stage.phase!==t||r.stage.left!==o?"red":c<r.green?"green":c<r.green+r.stage.yellow?"yellow":"red";for(;c>=Vs(n[l]);)c-=Vs(n[l]),l=(l+1)%n.length;const f=n[l];return f.phase!==t||f.left!==o?s?0:"red":c<f.green?"green":c<f.green+f.yellow?"yellow":"red"}const X5=(e,t,a,o=!1)=>K5(e,t,a,o,!1);function zg(e,t){const a=e.controller,o=ar(e.turns);return a&&a.time===t?T1(a,e.signal.phase,o):X5(e.signal.node,e.signal.phase,t,!!a&&o)}function Lg(e){const t=new Map,a={};let o=-1,s=0;function r(l){const f=new Map;for(const d of e.list)if(d.signal&&d.control==="signal"){const h=d.signal.node;f.has(h)||f.set(h,[]),f.get(h).push(d)}for(const d of t.keys())f.has(d)||t.delete(d);for(const[d,h]of f){let u=t.get(d);const p=q5(h);u?u.pending=p:(u={node:d,stages:p,cycle:Yr(p),calls:[0,0],time:l},t.set(d,u),C1(u,l)),u.lanes=h;for(const g of h){g.controller=u;const v=p.find(x=>x.phase===g.signal.phase&&x.left===ar(g.turns)),m=1800*Math.max(1,v.green-1)/Yr(p);g.signalCapacity!==m&&(g.demandKey=null),g.signalCapacity=m}}o=e.rebuilt,s++}function n(l){o!==e.rebuilt&&r(l),D1=t;for(const f of t.values())Y5(f,l)}function i(l,f,d,h,u,p=1.2){let g=null,v=12;for(const y of e.nearby(l+d*u/2,f+h*u/2,25)){if(!y.controller||(e.at(y,y.stopAt||y.length,a),Math.abs(a.dx*d+a.dz*h)>.65))continue;const C=Math.max(0,Math.min(u,(a.x-l)*d+(a.z-f)*h)),T=Math.hypot(a.x-l-d*C,a.z-f-h*C);T<v&&(v=T,g=y)}if(!g)return!0;const m=g.controller,x=1-g.signal.phase,b=m.time-m.since,M=u/Math.max(.75,p)+1;return T1(m,x,!1)==="green"&&b<6&&m.green-b>=M?!0:(m.calls[x]=Math.max(m.calls[x],Math.min(45,Math.ceil(M)+6)),!1)}function c(){t.clear(),o=-1}return{nodes:t,update:n,canCross:i,clear:c,get revision(){return s}}}const xo=64,Kr=xo*xo,ei=12,Ba=new Float32Array(Kr*4),Ei=new rs(Ba,xo,xo,ea,Fa);Ei.needsUpdate=!0;let S0,D0;function Fg(e){let t=!1;if(S0!==e||D0!==e.revision){Ba.fill(0),t=!0,S0=e,D0=e.revision;for(const a of e.nodes.values()){a.heads=[];const o=new Map;for(const s of a.lanes){const r=Hl(a.node+"|"+s.edge);let n=o.get(r);if(!n){const i=r&65535,c=(r>>>16)+1;let l=0;for(;l<ei&&Ba[4*((i+l)%Kr)+1];)l++;if(l===ei)continue;const f=4*((i+l)%Kr);Ba[f]=i,Ba[f+1]=c,n={row:f,phase:s.signal.phase,allLeft:!0},o.set(r,n),a.heads.push(n)}ar(s.turns)?Ba[n.row+2]|=1<<s.index:n.allLeft=!1}for(const s of a.heads)s.allLeft&&(Ba[s.row+2]|=32)}}for(const a of e.nodes.values())for(const o of a.heads){const r=(o.phase!==a.stage.phase||a.color==="red"?1:a.color==="green"?3:2)*(a.stage.left?-1:1);Ba[o.row+3]!==r&&(t=!0,Ba[o.row+3]=r)}t&&(Ei.needsUpdate=!0)}const Z5=`
if (uv.x == -1. && uv.y>.5 && uv.y<4. && aVariant.x>=8.) {
  float lane=mod(aVariant.x,8.);
  float hi=floor(aVariant.x/8.);
  vKind=vec2(0.,-1.);
  for (int i=0;i<${ei};i++) {
    float slot=mod(aVariant.y+float(i),${Kr}.);
    vec2 at=vec2(mod(slot,${xo}.),floor(slot/${xo}.));
    vec4 row=texture2D(uSignals,(at+.5)/${xo}.);
    if (row.y==0.) break;
    if (row.y!=hi || row.x!=aVariant.y) continue;
    bool arrow=mod(floor(row.z/exp2(lane)),2.)>.5;
    vKind=vec2(arrow?1.:0.,arrow==(row.w<0.)?-abs(row.w):-1.);
    break;
  }
}`;function J5(){const e=g5(),t=new Ma({vertexColors:!0,roughness:.55,metalness:.15});t.onBeforeCompile=r=>{r.uniforms.atlas={value:e},r.uniforms.clock=a,r.uniforms.uSignals={value:Ei},r.uniforms.uNight=de.uNight,r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
uniform highp sampler2D uSignals;varying vec2 vSheet;varying vec2 vKind;varying vec2 vOptic;attribute vec2 aVariant;`).replace("#include <begin_vertex>",`#include <begin_vertex>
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
        ${Z5}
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
          // Only stand-alone catalogue heads carry a preview clock.
          float s=mod(clock+vKind.y+vKind.x*21.2,42.4);
          float state=vKind.y<0.?-vKind.y:(s<16.?3.:s<19.6?2.:1.);
          float lit=abs(vSheet.y-state)<.25?1.:0.;
          if (vKind.y<0. && vKind.x>.5) {
            vec2 p=vOptic/.14;
            // Broaden the strokes as the lens approaches a few pixels.
            // Keep the arrow inside the selected lens at every distance.
            float pixel=clamp(fwidth(p.x),.05,.58);
            float stroke=.16+.22*pixel;
            float shaft=max(abs(p.y)-stroke,abs(p.x)-.77);
            float head=max(abs(abs(p.y)-p.x-.71)-1.34*stroke,p.x+.055);
            lit*=1.32*(1.-smoothstep(-.6*pixel,.6*pixel,min(shaft,head)));
          }
          // The dark lens reflects light under the visor. Only the
          // selected LEDs emit, with less drive after dark so the
          // film curve keeps red distinct from amber.
          vec3 hue=vSheet.y<1.5?vec3(1.,.004,.002):vSheet.y<2.5?vec3(1.,.36,.006):vec3(.008,1.,.29);
          float radial=length(vOptic)/.14;
          vec2 dots=fract(vOptic/.016+.5)-.5;
          float cells=mix(1.,1.-smoothstep(.20,.46,length(dots)),1.-smoothstep(.005,.013,fwidth(vOptic.x)));
          float optic=(1.-.38*smoothstep(.62,1.,radial))*(.79+.21*cells);
          diffuseColor.rgb=vec3(.006)+hue*(.012+.02*optic);
          totalEmissiveRadiance+=hue*lit*mix(2.65,.81,uNight)*optic;
        }
        // 5: lamp lenses, lit after dark. Boards in the fourth row of the sheet are lit from within.
        if (vSheet.x > -1.5 && vSheet.x < -.5 && vSheet.y>4.5 && vSheet.y<5.5) totalEmissiveRadiance+=vec3(1.,.86,.66)*uNight*3.2;
        if (vSheet.x>=0. && vSheet.x<.5 && vSheet.y>.375 && vSheet.y<.5) totalEmissiveRadiance+=diffuseColor.rgb*(.06+uNight*.75);`)},t.customProgramCacheKey=()=>"props";const a={value:0},o=new Map;function s(r,n,i=!0,c={},l=!1){const f=l?"glass":n;if(!o.has(f)){const d=t.clone();d.onBeforeCompile=t.onBeforeCompile,d.customProgramCacheKey=t.customProgramCacheKey,l&&Object.assign(d,{transparent:!0,opacity:.23,depthWrite:!1,side:He,forceSinglePass:!0,roughness:.18,metalness:.03}),o.set(f,er(l?d:wa(d,"thing"),n))}return{geometry:fn(r),material:o.get(f),range:n,castShadow:i,...c}}return{kinds:{...w5(s),...R5(s),...Q5(s),...j5(s),wire:s(fr(),300,!1,{wire:!0}),"wire.contact":s(fr([0],.06,.015,3),300,!1,{wire:!0}),"wire.trolley":s(fr([-.3,.3],.06,.015,4),300,!1,{wire:!0}),"wire.hanger":s([me([0,0,0],[0,1,0],.013,D.black,3)],130,!1),"wire.span":s(fr([0],.22,.012,5),300,!1,{wire:!0}),"pole.catenary":s(_5(),430)},clock:a}}function _5(){return[Ee(.13,.09,8.3,D.dark,0,0,0,8),Ee(.2,.2,.5,D.dark,0,0,0,8),Ee(.1,.06,.2,D.dark,0,8.3,0,6),N(.1,.1,.5,D.steel,0,7.35,.25)]}function fr(e=[-1.1,-.45,1.1],t=.75,a=.014,o=8){const s=[];for(const r of e){const n=[];for(let i=0;i<=o;i++){const c=i/o;n.push([r,-t*4*c*(1-c),c])}for(let i=0;i<o;i++){const c=n[i],l=n[i+1],f=new ze;f.setAttribute("position",new pe(new Float32Array([c[0],c[1]+a,c[2],c[0],c[1]-a,c[2],l[0],l[1]-a,l[2],c[0],c[1]+a,c[2],l[0],l[1]-a,l[2],l[0],l[1]+a,l[2],c[0],c[1]+a,c[2],l[0],l[1]-a,l[2],c[0],c[1]-a,c[2],c[0],c[1]+a,c[2],l[0],l[1]+a,l[2],l[0],l[1]-a,l[2]]),3)),f.setAttribute("normal",new pe(new Float32Array(36).map((d,h)=>h%3===1?1:0),3)),s.push(it(f,D.black))}}return s}const E1=360,$5={mcdonalds:[7.3,"#c51823"],culvers:[4.8,"#064e99"],starbucks:[8.6,"#006241"],walgreens:[6.4,"#fffaf0"],cvs:[8,"#fffdf7"],dollargeneral:[9.2,"#ffda16"],subway:[5.6,"#006b37"],tacobell:[6.8,"#512182"],wendys:[5.4,"#c92337"],burgerking:[7,"#ffe8bc"],chickfila:[6.8,"#fffdf7"],walmart:[5.5,"#0955ac"],target:[5.4,"#fffdf8"],kwiktrip:[6,"#bf1227"],caseys:[5.3,"#bd1423"],shell:[3.5,"#ffcf0b"],speedway:[6.9,"#ca112a"],autozone:[6.9,"#fffdf7"],oreilly:[8.4,"#007339"],seveneleven:[5.9,"#fffdf7"],dunkin:[5,"#fffdf7"],arbys:[3.8,"#fffdf7"],kfc:[2.6,"#c8102e"],pizzahut:[5.6,"#b41525"],dominos:[6.1,"#075d96"]},eh=Object.keys($5),ti=1024,B1=78,Xr=512,Zr=68,Jr=420,$="#fffdf7",Ye="#db1024",dr="#ffca09",ia="#201d1b",Ua="#00754a",R1='900 64px "Arial Black", Arial, sans-serif',ko="italic "+R1,Io='italic bold 64px "Brush Script MT", "Segoe Script", "URW Chancery L", cursive',hr="italic bold 64px Georgia, serif";function th(e,t,a){const o=(f,d,h,u,p)=>{e.fillStyle=p,e.fillRect(f,d,h,u)},s=(f,d,h,u,p)=>{e.beginPath(),e.ellipse(f,d,h,u,0,0,2*Math.PI),e.fillStyle=p,e.fill()},r=(f,d,h,u)=>s(f,d,h,h,u),n=(f,d,h=0)=>{const u=new Path2D(f);h?(e.strokeStyle=d,e.lineWidth=h,e.stroke(u)):(e.fillStyle=d,e.fill(u))},i=(f,d,h=4,u=16,p=92,g=68,v=R1)=>{e.save(),e.font=v;const m=e.measureText(f);e.translate(h,u),e.scale(p/(m.actualBoundingBoxRight+m.actualBoundingBoxLeft),g/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)),e.fillStyle=d,e.fillText(f,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent),e.restore()},c=f=>{for(const d of[1,-1])e.save(),e.translate(50,0),e.scale(d,1),f(),e.restore()},l=S2(t).text;if(t==="culvers"){s(50,50,50,49,$),s(50,50,48,46,"#00549f"),a?i(l,$,11,20,78,56,Io):i("C",$,21,16,61,65,Io),n("M25 79 Q49 75 74 80 Q43 78 25 82Z",$);return}if(a){switch(t){case"walgreens":case"chickfila":i(l,Ye,1,9,98,82,Io);break;case"wendys":case"pizzahut":i(l,$,2,10,96,80,Io);break;case"arbys":i(l,Ye,2,11,96,78,hr);break;case"cvs":i("CVS",Ye,0,16,38,68),i("pharmacy",Ye,40,30,60,53);break;case"subway":i("SUB",dr,1,17,43,66),i("WAY",$,45,17,54,66);break;case"burgerking":i("BURGER KING","#ce3013");break;case"target":i(l,"#ce0019");break;case"speedway":i(l,$,1,12,98,76,ko);break;case"autozone":i(l,"#ed261b",0,16,99,68,ko);break;case"dollargeneral":i(l,ia,1,14,98,72);break;case"oreilly":i("O'Reilly",$,1,8,62,84,hr),i("AUTO",$,66,13,32,32),i("PARTS",$,64,54,35,32);break;case"seveneleven":i("7",Ye,1,14,13,72),i("ELEVEN",Ua,16,18,83,64);break;case"dunkin":i("DUN","#ff6815",1,16,48,68),i("KIN'","#ed1685",50,16,49,68);break;case"shell":i(l,Ye);break;case"kfc":i(l,$,2,13,96,74,hr);break;case"kwiktrip":i(l,$,1,17,98,66,ko);break;default:i(l,$,1,16,98,68)}return}switch(t){case"mcdonalds":c(()=>n("M-5 89 C-5 42 5 3 23 3 C40 3 48 44 49 94 L36 94 C35 44 30 13 23 13 C16 13 7 47 6 89 Z",dr));break;case"target":r(50,50,49,"#cf0017"),r(50,50,33,$),r(50,50,16,"#cf0017");break;case"shell":n("M6 62 C-11 -13 111 -13 94 62 L72 80 L71 92 H57 L50 97 L43 92 H29 L28 80 Z","#dd1820"),n("M13 58 C1 -5 99 -5 87 58 L67 74 L64 85 H36 L33 74 Z","#ffd300"),c(()=>{for(const[f,d]of[[7,10],[20,15],[33,26],[41,42]])n("M3 78 L"+(f-3)+" "+d+" H"+(f+2)+" Z",Ye)});break;case"starbucks":r(50,50,49,$),r(50,50,46,"#00754a"),c(()=>{n("M1 32 C25 27 10 65 33 73 M6 25 C31 23 16 53 40 60 M5 56 Q21 80 24 85",$,4),n("M28 35 Q35 30 40 24 L40 39 Q47 45 41 57 Q32 53 28 35 M4 24 L15 17 L13 28 L0 27 Z",$)}),n("M50 7 L53 14 L61 14 L55 19 L57 26 L50 22 L43 26 L45 19 L39 14 L47 14 Z",$),s(50,43,11,14,$),r(45,41,1.8,Ua),r(55,41,1.8,Ua),n("M46 49 Q50 52 54 49",Ua,1.7),n("M39 60 Q50 67 61 60 L68 89 Q50 99 32 89 Z",$);break;case"walgreens":r(50,50,48,Ye),i("W",$,10,18,80,64,Io);break;case"cvs":n("M50 93 L3 46 V26 L22 7 H35 L50 22 L65 7 H78 L97 26 V46Z","#cd001b");break;case"dollargeneral":o(1,10,98,80,ia),o(5,14,90,72,"#ffda16"),i("DG",ia,9,22,82,56);break;case"subway":n("M0 25 L21 8 V18 H63 Q83 18 83 36 H66 Q66 32 60 32 H21 V43 Z",dr),n("M100 75 L79 92 V82 H37 Q17 82 17 64 H34 Q34 68 40 68 H79 V57 Z",$),n("M21 27 C16 58 84 40 78 75",dr,14);break;case"tacobell":e.translate(50,50),e.rotate(-.33),n("M-43 25 Q-31 15 -29 -9 C-26 -51 25 -51 29 -9 Q32 13 43 25 Z",$),s(0,25,44,12,$),s(0,24,38,8,"#a77bd3"),r(0,29,12,$),r(0,-38,6,$);break;case"burgerking":r(50,50,49,"#ffe8bc"),n("M11 31 C14 -3 86 -3 89 31 Z M11 69 C14 103 86 103 89 69 Z","#ff8620"),i("BURGER","#ce3013",8,32,84,17),i("KING","#ce3013",12,51,76,17);break;case"wendys":case"kfc":{const f=t==="wendys",d=f?"#db252b":$;if(!f){o(3,2,94,96,$);for(const h of[7,78])o(h,2,15,96,Ye)}r(50,50,44,$),r(50,45,34,ia),r(50,44,32,d),f&&c(()=>{r(32,52,14,d),r(40,61,9,d),r(30,44,6,"#399acc")}),s(50,49,24,26,f?"#ffe2c0":$),c(()=>{r(10,44,3,ia),f?n("M0 20 Q13 38 25 36 L25 20 Z",d):(s(11,44,11,9,ia),s(11,44,8,6,$),r(10,44,2,ia))}),n("M40 60 Q50 69 60 60",ia,2.7),f||n("M26 60 Q50 47 74 60 Q50 57 26 60 M44 68 L50 80 L56 68Z",ia),n("M28 74 L50 80 L72 74 L70 89 L50 83 L30 89Z",f?"#2695d1":ia);break}case"chickfila":i("C",Ye,15,24,74,72,Io),r(61,44,5,Ye);for(const[f,d,h]of[[24,22,5],[35,13,7],[52,10,8],[69,13,7]])r(f,d,h,Ye);n("M78 31 Q96 32 96 47 L80 43 Z",Ye);break;case"walmart":e.translate(50,50);for(let f=0;f<6;f++)e.rotate(Math.PI/3),n("M-5 -17 L-8 -40 Q-8 -49 0 -49 Q8 -49 8 -40 L5 -17 Q0 -14 -5 -17Z","#ffc220");break;case"kwiktrip":s(50,50,50,39,$),s(50,50,46,34,Ye),i("KT",$,14,29,70,42,ko);break;case"caseys":n("M3 43 L17 20 L50 4 L83 20 L97 43 H90 V92 H10 V43Z",$),n("M10 40 L21 24 L50 10 L79 24 L90 40 H85 V87 H15 V40Z",Ye),i("CASEY'S",$,18,43,64,22);break;case"speedway":for(const f of[9,22,35,48,61,74,87])o(3,f,94,5,$);i("S",Ye,13,5,74,90,ko),i("S",$,22,12,56,76,ko);break;case"autozone":for(let f=0;f<5;f++)e.translate(13,0),n("M-12 82 L19 18 H28 L-3 82Z",f<3?"#ff7a10":"#ec2718");break;case"oreilly":r(50,50,47,$),r(50,50,42,Ye),r(50,50,36,$);for(const[f,d]of[[50,34],[36,52],[64,52]])r(f,d,13,Ua);n("M50 48 Q50 72 60 77",Ua,6);break;case"seveneleven":o(3,2,94,96,Ua),n("M12 9 H88 L82 90 H18Z",$),n("M22 15 H78 V30 H22Z","#ff7a12"),n("M78 30 Q54 44 54 84 H34 Q34 53 57 30 Z",Ye),o(17,47,66,18,$),i("ELEVEN",Ua,18,49,64,14);break;case"dunkin":n("M28 28 L37 94 H70 L78 28 Z","#ff7014"),n("M20 31 H84 L79 19 H25Z","#ed1685"),o(29,43,48,32,$),i("D","#ff7014",33,48,18,22),i("D","#ed1685",53,48,18,22);break;case"arbys":n("M27 67 C30 -14 70 -14 73 67 Q97 66 96 78 C96 98 4 98 4 78 Q3 66 27 67Z",Ye,7),i("Arby's",Ye,15,57,70,19,hr);break;case"pizzahut":r(50,50,48,$),r(50,50,44,Ye),n("M8 60 Q32 54 36 30 L65 25 Q70 49 93 53 Q58 76 8 60 M23 70 Q48 81 79 65 Q50 88 23 70Z",$);break;case"dominos":e.translate(50,50),e.rotate(Math.PI/4),o(-24,-45,48,90,$),o(-21,-42,42,40,"#e31937"),o(-21,2,42,40,"#006491");for(const[f,d]of[[0,-22],[-10,12],[10,32]])r(f,d,7,$);break}}function ah(){const e=document.createElement("canvas");e.width=e.height=ti;const t=e.getContext("2d");eh.forEach((o,s)=>{for(const r of[!1,!0])t.save(),t.translate(s%2*Xr+(r?Xr-Jr-5:5),Math.floor(s/2)*B1+5),t.scale((r?Jr:Zr)/100,Zr/100),t.beginPath(),t.rect(0,0,100,100),t.clip(),th(t,o,r),t.restore()});const a=new vi(e);return a.colorSpace=_e,a}function oh(e){return Oa("chain-emblem",{uniforms:{...e,uMarks:{value:ah()}},options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-8},vertexPars:"attribute vec2 aVariant; varying vec2 vMark;",vertexMain:`
      float w=mix(${Zr}.,${Jr}.,aVariant.y);
      vec2 cell=vec2(mod(aVariant.x,2.)*${Xr}.,floor(aVariant.x*.5)*${B1}.);
      vec2 corner=cell+vec2(mix(5.,${Xr-Jr-5}.,aVariant.y),5.);
      vMark=(corner+vec2(uv.x,1.-uv.y)*vec2(w,${Zr}.))/${ti}.;
      vMark.y=1.-vMark.y;
      // Program warmup also draws a plain mesh with this material.
      #ifdef USE_INSTANCING
      vWPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      vWNrm=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
      #endif
    `,pars:"uniform sampler2D uMarks; varying vec2 vMark;",surface:`
      // Limit the last mip to avoid bleeding from adjacent signs.
      float level=min(4.,log2(max(.001,length(fwidth(vMark))*${ti}.*.65)));
      vec4 ink=textureLod(uMarks,vMark,level);
      float fade=1.-smoothstep(.68,1.,distance(vWPos,cameraPosition)/${E1}.);
      if (ink.a<.39 || fade<=bDither(gl_FragCoord.xy)) discard;
      diffuseColor.rgb=ink.rgb;
      gRough=.50;
      gEmissive=ink.rgb*(.23+uNight*1.4);
    `})}const sh=`
varying vec2 vUV2;
varying vec2 vWallA;
${Pl}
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
  return s*(1.-smoothstep(joint*.35,joint*1.1,d));
}
`,rh=`
{
  float pk=floor(vWallA.y+.5),code=floor(pk/256.),seed=(pk-code*256.)/255.;
  vec2 p=vUV2;
  vec2 fw=max(fwidth(p),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Joints are about a centimetre: their bevels vanish before they are thinner than a pixel.
  float joint=1.-smoothstep(.003,.0095,px);
  vec3 base=vTone;
  float large=bNoise(p*vec2(.17,.11)+seed*57.)*.6+(px<.5?bNoise(p*.77+seed*31.):.5)*.4;
  float fine=px<.03?bNoise(p*38.):.5;
  float tone=1.;
  gRough=.82;
  if (code<.5) {                                   // lap siding
    float e=seed<.45?.115:seed<.8?.15:.19;
    float y=p.y/e,f=fract(y),w=fw.y/e,keep=1.-smoothstep(.14,.45,w);
    float row=floor(y);
    float shadow=bStripe(y,.85,.985,w);
    tone*=1.-shadow*.56+.095*keep*(.5-f);
    tone*=1.+(bHash(vec2(row,seed*91.))-.5)*.079*keep;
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
    tone*=1.-m.x*.19*keep;
    tone*=.93+.14*large;
    // Corbelled courses catch a line of sun below masonry parapet caps.
    // Fade the relief before a course becomes narrower than a pixel.
    float drop=vWallA.x;
    if (drop<.85 && p.y>3.8) {
      float belt=bBand(drop,.24,.39,fw.y)+bBand(drop,.53,.61,fw.y);
      float recess=bBand(drop,.39,.49,fw.y)+bBand(drop,.61,.72,fw.y);
      tone*=1.+(.19*belt-.30*recess)*(1.-smoothstep(.06,.19,fw.y));
    }
    base=diffuseColor.rgb;
    gRough=.9;
  } else if (code<2.5) {                           // stucco
    float k1=1.-smoothstep(.008,.022,px),k2=1.-smoothstep(.004,.011,px);
    float n1=k1>0.?bNoise(p*47.):.5,n2=k2>0.?bNoise(p*104.):.5;
    tone*=1.+(large-.5)*.06+((n1-.5)*k1+(n2-.5)*k2)*.05;
    if (k1>0.) gNm.xy=vec2(n1-bNoise(p*47.+vec2(.4,0.)),n1-bNoise(p*47.+vec2(0.,.4)))*.3*k1+vec2(n2-.5,.5-n2)*.1*k2;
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
    gNm.xy=sign(sf-size*.5)*(1.-smoothstep(.006,.022,sd))*.6*joint+((px<.04?vec2(bNoise(p*14.),bNoise(p*14.+7.)):vec2(.5))-.5)*.4;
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
    float n1=px<.025?mix(bNoise(p*55.),.5,smoothstep(.006,.025,px)):.5;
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
    float slab=bHash(vec2(floor(p.x/7.6),seed*67.));
    tone*=(1.-jx*.55-jy*.2)*(1.+(slab-.5)*.085);
    tone*=1.+(large-.5)*.09+(fine-.5)*.04;
    gNm.x=sign(fract(p.x/7.6)-.5)*jx*.38*joint;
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
    // Repeating form boards, with recessed tie holes at the corners.
    vec2 form=vec2(2.44,1.22),q=p/form;
    float seam=max(bLine(q.x,.004,fw.x/form.x),bLine(q.y,.006,fw.y/form.y));
    vec2 tie=min(fract(q),1.-fract(q))*form-.18;
    float hole=(1.-smoothstep(.009,.022+px,length(tie)))*(1.-smoothstep(.009,.045,px));
    tone*=(1.+(large-.5)*.14+(fine-.5)*.1)*(1.-seam*.24-hole*.50);
    gNm.xy=tie*(hole*18.);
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
  float head=max(0.,vWallA.x);
  tone*=wallWeather(large,streak,p.y,head,px);
  float under=exp(-head*2.05);
  float toe=1.-smoothstep(0.,.44,p.y);
  gAO=1.-.5*under-.19*toe;
  tone*=1.-.19*under-.15*bBand(head,-.08,.055,px)-.08*toe;
  gRough=clamp(gRough+(large-.5)*.075,.36,1.);
  diffuseColor.rgb=base*tone;
  gNm=normalize(gNm);
}
`,nh=e=>Oa("wall",{uniforms:e,vertexPars:`attribute vec2 aWall;
varying vec2 vWallA;
varying vec2 vUV2;
`,vertexMain:`vWallA=aWall;vUV2=uv;
`,pars:sh,surface:rh}),ih=`
varying vec2 vUV2;
varying float vRoofA;
`,lh=`
{
  float pk=floor(vRoofA+.5),code=floor(pk/256.),seed=(pk-code*256.)/255.;
  vec2 p=vUV2;
  vec2 fw=max(fwidth(p),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Frame along the slope: gT across, gB up.
  float large=bNoise(p*(code>2.5?.098:.22)+seed*61.)*.62+bNoise(p*1.1+seed*17.)*.38;
  float tone=1.+(large-.5)*.23;
  gRough=.92;
  if (code<.5) {                                   // laminated shingles
    float e=.143,y=p.y/e,row=floor(y),f=fract(y),w=fw.y/e,keep=1.-smoothstep(.12,.42,w);
    float x=(p.x+bHash(vec2(row,seed*37.))*.9)/.17,id=floor(x),kx=1.-smoothstep(.14,.45,max(fw.x/.17,w));
    float h=bHash(vec2(id,row)+seed*11.),tab=step(.45,bHash(vec2(id,row)*1.31+seed*7.));
    float k=keep*kx;
    // Packs span several courses. Keep this larger change of value when
    // the individual cutouts have disappeared at driving distance.
    float pack=bHash(vec2(floor(p.x/.94+.5*mod(floor(y/2.),2.)),floor(y/2.))+seed*27.);
    float blend=1.-smoothstep(.23,.86,max(w*.5,fw.x/.94));
    tone*=.86+(h-.5)*.41*k+(pack-.5)*.19*blend;
    tone*=1.-tab*.1*k;
    // Shadow line where the course above ends, deeper under the laminated tabs.
    float lap=bStripe(y,.86,.99,w);
    tone*=1.-lap*mix(.36,.26+.2*tab,k);
    tone*=1.-bLine(x,.035,fw.x/.17)*.12*k;
    float grit=px<.006?bHash(floor(p*260.)):.5;
    tone*=1.+(grit-.5)*.3*(1.-smoothstep(.0015,.006,px));
    gNm.y=(.055-.29*lap)*keep;
    // Streaks that follow the water down.
    float run=bNoise(vec2(p.x*1.1+seed*9.,p.y*.07));
    tone*=1.-smoothstep(.49,.93,run)*(.14+.13*(1.-large));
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
    // Slight crown between folded ribs catches a broader highlight.
    gNm.x+=keep*(fract(x+.5)-.5)*.09;
    gRough=.4+(large-.5)*.055;gMetal=.15;
  } else if (code<3.5) {                           // single-ply membrane
    // Overlapped rolls with staggered end welds and slight sheet variation.
    float x=p.x/3.05+seed,roll=bHash(vec2(floor(x),seed*13.));
    float s=bLine(x,.066/3.05,fw.x/3.05),s2=bLine(p.y/30.+roll,.08/30.,fw.y/30.);
    float keep=1.-smoothstep(.46,1.6,fw.x);
    tone*=(1.-max(s,s2)*.26)*(1.+(roll-.5)*.085*keep);
    float pond=smoothstep(.56,.8,bNoise(p*.16+seed*91.)),dirt=bNoise(p*.55+seed*13.);
    diffuseColor.rgb=vTone*mix(vec3(1.),vec3(.86,.83,.78),pond*.6+dirt*.18);
    tone*=1.+((px<.2?bNoise(p*4.):.5)-.5)*.05;
    tone*=1.-.16*pond-.065*(1.-large);
    gRough=.81-.19*pond;
  } else {                                         // gravel on built-up roof
    float g=px<.03?bHash(floor(p*45.)):.5,g2=px<.3?bNoise(p*3.):.5;
    tone*=1.+(g-.5)*.5+(g2-.5)*.14;
    float pond=smoothstep(.55,.85,bNoise(p*.13+seed*71.));
    tone*=1.-pond*(.13+.12*(1.-large));
    gRough=.97-.13*pond;
  }
  diffuseColor.rgb=(code>.5 && code<1.5 || code>2.5 && code<3.5?diffuseColor.rgb:vTone)*tone;
  gNm=normalize(gNm);
}
`,ch=e=>Oa("roof",{uniforms:e,options:{side:He},vertexPars:`attribute float aRoof;
varying float vRoofA;
varying vec2 vUV2;
`,vertexMain:`vRoofA=aRoof;vUV2=uv;
`,pars:ih,surface:lh}),k1=`
${zl}
vec3 glassOutside(vec3 ray,vec2 lateral,float elevation) {
  vec2 horizon=normalize(ray.xz+lateral+vec2(.00001));
  float mass=bNoise(horizon*12.),leaf=bNoise(horizon*57.);
  float crown=.012+.155*mass+.041*(leaf-.5);
  float y=ray.y+elevation;
  // A broken band at the horizon, then the sky probe's own ground
  // (including snow) under it. Keep some reflected light in low panes.
  float canopy=(1.-smoothstep(crown-.018,crown+.018,y))*smoothstep(-.19,-.035,y);
  vec3 radiance=vec3(.12,.18,.23)*(1.-.98*uNight);
  #ifdef ENVMAP_TYPE_CUBE_UV
  radiance=textureCubeUV(envMap,envMapRotation*ray,.10).rgb*envMapIntensity;
  #endif
  vec3 farTint=mix(vec3(1.),vec3(.27,.32,.32)*(.65+.7*leaf),canopy);
  float closePane=1.-smoothstep(27.,63.,distance(cameraPosition,vWPos));
  if (closePane>.001 && localBox.w>0.) {
    vec2 hit=localBlock(vWPos+gN*.6,ray);
    return radiance*mix(farTint,min(farTint,localTint(hit)),closePane);
  }
  return radiance*farTint;
}
`,fh=`
varying vec2 vUV2;
varying vec4 vOpen;
varying vec2 vCase;
float roomCoverage;
${Ll}
${Fl}
${rn}
${Nl}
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
`,dh=`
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
    float lip=bBand(p0.y,-.022,0.,px),drip=bBand(p0.y,-.085,-.062,px);
    diffuseColor.rgb*=1.+.12*lip-.25*drip;
    gNm.y=.36*lip-.18*drip;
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
    gRough=.7;
    shadeReveal(diffuseColor.rgb,p0,p,vec2(0.),vec2(w,h));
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
        float leaf=w>3.5?2.:1.;
        float u=fract(q.x*leaf)*w/leaf,side=min(u,w/leaf-u);
        float strap=bBand(side,.065,.43,px)*bBand(fy,.38,.49,px/cell.y)*step(.6,abs(row-1.));
        float pull=bBand(abs(u-.5*w/leaf),.061,.10,px)*bBand(p.y,.79,1.05,px);
        tone=mix(tone,vec3(.026,.024,.022),max(strap,pull)*near);
        shade*=1.-.38*bLine(q.x*leaf*2.,.022*leaf*2./w,px*leaf*2./w);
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
      paneIndex=vec2(floor(x),step(2.31,p.y)*step(2.75,h));
      float t=.03;
      f=rim(p,vec2(0.),vec2(w,h),.05,px);
      f=max(f,bLine(x,t*2./(w/bay),px/(w/bay))*step(.5,x)*step(x,bay-.5));
      f=max(f,bBand(p.y,.0,.16,px));
      if (h>2.75) f=max(f,bBand(p.y,2.28,2.34,px));
      glass=1.-f;deepRoom=true;rough=.35;
    } else if (style<11.5) {                                     // hollow metal door
      float frame=rim(p,vec2(0.),vec2(w,h),.075,px);
      float edge=rim(p,vec2(.055),vec2(w,h)-.055,.021,px);
      float plate=bBand(p.y,.08,.29,px)*bBand(p.x,.10,w-.10,px);
      float lever=bBand(p.x,w-.36,w-.15,px)*bBand(p.y,.97,1.01,px);
      tone=mix(tone,vec3(.36,.35,.33),max(lever,plate));
      shade*=1.-.33*frame-.55*edge;
      if (seed>.48 && h>1.9) {
        float lite=bBand(abs(p.x-w*.64),0.,.12,px)*bBand(p.y,1.23,1.79,px);
        tone=mix(tone,vec3(.038,.062,.079),lite);
      }
      rough=.45;
    } else if (style<12.5) {                                     // roll-up dock door
      float y=p.y/.076,k=1.-smoothstep(.3,.8,px/.076);
      nrm.y=cos(fract(y)*6.283)*.35*k;
      shade*=1.-.18*k*step(.75,fract(y));
      shade*=1.-.4*rim(p,vec2(0.),vec2(w,h),.03,px);
      if (h>2.6 && w<5. && depth<.5) {
        float edge=min(p.x,w-p.x);
        float channel=max(bBand(edge,0.,.095,px),bBand(p.y,h-.16,h,px));
        float seal=bBand(p.y,0.,.09,px);
        tone=mix(tone,vec3(.046,.05,.055),max(channel,seal));
        float panel=bLine(p.y/.46,.045,px/.46);
        shade*=1.-.35*panel;
        if (seed>.38) {
          float lite=bBand(abs(p.x-w*.5),.24,w*.38,px)*bBand(p.y,1.44,1.78,px);
          tone=mix(tone,vec3(.036,.06,.078),lite);
        }
      }
      // Some grade-level service bays have a folding security grille
      // stacked against the jamb. The vehicle opening remains clear.
      if (h>2.6 && w>2.8 && seed>.57 && closeUp>0.) {
        float edge=min(p.x,w-p.x);
        float gate=bBand(edge,.045,.24,px)*bBand(p.y,.04,h-.14,px);
        float links=max(bLine((p.y+edge*2.)/.34,.095,px*5.),bLine((p.y-edge*2.)/.34,.095,px*5.));
        tone=mix(tone,mix(vec3(.036),vec3(.36,.34,.30),links),gate*closeUp);
      }
      rough=.5;
    } else if (style<13.5) {                                     // punched commercial window
      float n=max(1.,floor(w/1.3+.5));
      paneIndex=vec2(floor(q.x*n),step(.28,q.y)*step(1.5,h));
      f=rim(p,vec2(0.),vec2(w,h),.05,px);
      f=max(f,bars(q.x,n,.025/w,wq.x));
      if (h>1.5) f=max(f,bBand(p.y,h*.28-.022,h*.28+.022,px));
      glass=1.-f;rough=.4;
    } else if (style<14.5) {                                     // glazed double entrance
      f=rim(p,vec2(0.),vec2(w,h),.07,px);
      bool pair=w>1.55;
      float centre=abs(p.x-w*.5);
      if (pair) f=max(f,bBand(centre,0.,.055,px));
      if (w>2.55) f=max(f,bBand(centre,1.02,1.11,px));
      float dh=min(h-.1,2.25);
      paneIndex=vec2(pair?step(.5,q.x):0.,step(dh,p.y));
      f=max(f,bBand(p.y,dh,dh+.07,px));
      f=max(f,bBand(p.y,0.,.2,px));
      float pull=bBand(p.y,.79,1.38,px)*(pair?bBand(centre,.10,.145,px):bBand(p.x,w-.20,w-.15,px));
      tone=mix(tone,vec3(.68,.66,.61),pull);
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
      bool pickup=style==13. && vCase.y<0.;
      bool shop=style==10. || style==14. || style==18. || pickup;
      bool suite=shop && vCase.y<0.;
      float floorY=suite?-max(0.,vCase.x):shop || entry || style>4.5 && style<5.5?0.:-.85;
      float roomH=max(suite?3.15:2.5,h+.6-floorY);
      float packedUnit=suite?floor(-.5-vCase.y):seedI;
      float layoutId=floor(packedUnit/512.),unit=packedUnit-512.*layoutId;
      bool reception=layoutId==1.;
      float trade=shopTrade(unit);
      bool cafe=suite && unit>=256.;
      bool stocked=layoutId==2. || (layoutId==0. && !cafe && trade<.24);
      // One back wall and shade drop across the door, sidelights and
      // transom. Keep the pane-specific id for bow and reflected light.
      float roomId=suite?unit:id;
      float r1=bHash(vec2(roomId,3.1)),r2b=bHash(vec2(roomId,7.7)),r3=bHash(vec2(id,13.3));
      vec3 lo=vec3(-.9-r1,floorY,-(shop?4.25+2.6*r1:3.6+2.*r3)),hi=vec3(w+.9+r2b,floorY+roomH,0.);
      bool deep=px<.07;
      vec3 ro=vec3(p,0.),rdir=rd+vec3(1e-5);
      vec3 t3=(mix(lo,hi,step(vec3(0.),rdir))-ro)/rdir;
      float th=min(min(t3.x,t3.y),t3.z);
      vec3 hit=ro+rdir*th;
      float fall=exp(hit.z*(shop?.12:.36));
      vec3 wallCol=mix(vec3(.62,.58,.5),vec3(.5,.55,.58),r2b);
      vec3 room=wallCol*.16;
      bool commercial=!(windowStyle || entry || dark);
      if (!deep && commercial) fall=.6;
      else if (th==t3.y) room=rdir.y>0.?vec3(.2):mix(vec3(.16,.11,.07),vec3(.13,.125,.12),r1);
      else if (th==t3.z) {
        // A dark suggestion of furniture against the back wall.
        float band=step(hit.y-floorY,.85+.5*step(.5,bHash(vec2(floor(hit.x*1.1),id))));
        room=mix(wallCol*.14,vec3(.07,.06,.055)*(.6+bHash(vec2(floor(hit.x*1.7),id+3.))),band);
        if (style==10. && stocked) {
          float shelf=step(.3,fract((hit.y-floorY)*2.3))*step(hit.y-floorY,1.9)*(1.-smoothstep(.02,.09,px));
          vec2 it=vec2(floor(hit.x*5.1),floor((hit.y-floorY)*2.3));
          room=mix(room,vec3(.06)+.1*bHash(it)+.04*vec3(bHash(it+5.),bHash(it+7.),bHash(it+9.)),shelf*.75);
        }
      }
      room*=.18+.82*fall;
      if (commercial) {
        float distant=smoothstep(.042,.07,px);
        room=mix(room,vec3(.047)+.018*r2b,distant);
        fall=mix(fall,.6,distant);
      }
      if (shop && deep && h>1.25) {
        // Recessed wall, mid-room fixture and display at different depths.
        // Clip each card where the ray meets a side wall or the floor first.
        float aa=max(.006,px*1.7),detail=1.-smoothstep(.041,.07,px);
        vec3 decor=room;
        vec2 slope=rd.xy/(-rd.z);
        if (th==t3.y && rdir.y>0.) {
          float strip=bStripe(-hit.z*.48,.26,.42,aa)*bBand(hit.x,-.25,w+.25,aa);
          decor+=vec3(.9,.79,.59)*strip;
        } else if (th==t3.y && style==14.) {
          decor*=1.-.66*bBand(hit.z,-2.,-.12,aa)*bBand(hit.x,.08,w-.08,aa);
        } else if (th!=t3.y) {
          float along=th==t3.z?hit.x:-hit.z;
          float panel=bStripe(along*.51+.7*r2b,.06,.85,aa)*bBand(hit.y-floorY,1.18,2.41,aa);
          float wash=.36+.64*smoothstep(.95,2.5,hit.y-floorY);
          decor+=panel*mix(vec3(.16,.19,.19),vec3(.31,.18,.09),trade)*wash*(.45+.55*fall)+.022;
        }
        float depthDesk=style==14.?3.25:1.55+1.6*trade;
        if (style==18. || reception || (style==14. && !suite)) {
          // A recessed timber feature wall and a suspended light over the
          // reception desk. Stop both at the first room boundary.
          float depth=3.85;
          vec2 wall=p+slope*depth-vec2(0.,floorY);
          float visible=smoothstep(depth,depth+.15,-hit.z);
          float panel=bBand(wall.x,-.45,w+.45,aa)*bBand(wall.y,.13,2.87,aa);
          float slats=bStripe(wall.x*7.5,.13,.93,aa*7.5);
          vec3 oak=mix(vec3(.041,.022,.014),vec3(.19,.102,.052),slats);
          float wash=bBand(wall.y,2.63,2.72,aa);
          decor=mix(decor,oak*(.61+.64*smoothstep(1.4,2.62,wall.y))+vec3(.74,.61,.42)*wash,panel*visible);
          float span=depthDesk-.25;
          vec2 bar=p+slope*span-vec2(0.,floorY);
          float light=bBand(bar.x,.15,w-.15,aa)*bBand(bar.y,2.27,2.34,aa);
          decor+=vec3(1.,.88,.73)*light*smoothstep(span,span+.16,-hit.z);
        }
        vec2 desk=p+slope*depthDesk-vec2(0.,floorY);
        float mask=smoothstep(depthDesk,depthDesk+.10,-hit.z);
        if (pickup) {
          // Through the sliding sash, shelves against a lit kitchen wall,
          // a stainless pass and a small terminal behind the counter.
          float row=bBand(desk.y,1.09,2.13,aa);
          float pile=bHash(vec2(floor(desk.x*4.),id));
          float stack=bStripe(desk.x*4.,.09,.87,aa*4.)*bBand(desk.y,1.23,1.31+.37*pile,aa);
          float hood=bBand(desk.y,1.86,2.13,aa);
          vec3 steel=mix(vec3(.068,.068,.059),vec3(.28,.29,.27),hood);
          steel+=vec3(.27,.25,.22)*bBand(desk.y,1.17,1.23,aa);
          decor=mix(decor,mix(steel,vec3(.39,.33,.23),stack),row*mask);
          decor+=vec3(.73,.64,.48)*mask*bBand(desk.y,1.81,1.86,aa);
          vec2 till=p+slope*.48;
          float registerMask=bBand(till.x,.09,.54,aa)*bBand(till.y,.0,.39,aa);
          decor=mix(decor,vec3(.012,.021,.026),registerMask*smoothstep(.48,.55,-hit.z));
        } else if (style!=10. || cafe) {
          float left=r1<.5?-.7:.39*w,right=r1<.5?.61*w:w+.7;
          // Keep the entry aisle clear. The service counter starts to
          // one side, beyond the mat, even on a narrow single door.
          if (style==14.) {
            if (r1<.5) right=max(.0,w*.5-.65);
            else left=min(w,w*.5+.65);
          }
          float span=mask*bBand(desk.x,left,right,aa);
          float counter=bBand(desk.y,0.,1.03,aa);
          float screen=bBand(desk.x,.5*(left+right)-.22,.5*(left+right)+.22,aa)*bBand(desk.y,1.03,1.36,aa);
          decor=mix(decor,vec3(.106,.056,.032),span*counter);
          decor=mix(decor,vec3(.018,.025,.028),span*screen);
          decor+=vec3(.32,.28,.21)*span*bBand(desk.y,.955,1.03,aa);
          decor+=vec3(.13,.072,.032)*span*bStripe(desk.x*6.,.13,.88,aa*6.)*bBand(desk.y,.18,.89,aa);
          if (cafe && style==14.) {
            // Backlit menu panels high on the rear wall, behind the till.
            vec2 menu=p+slope*4.45-vec2(0.,floorY);
            float board=bBand(menu.y,1.76,2.46,aa)*bStripe(menu.x,.025,.975,aa)*smoothstep(4.45,4.6,-hit.z);
            float row=bStripe(menu.y*10.,.23,.48,aa*10.)*bStripe(menu.x,.12,.76,aa);
            vec3 strip=mix(vec3(.8,.31,.09),vec3(.09,.48,.45),trade);
            decor=mix(decor,vec3(.025)+row*.34+strip*bBand(menu.y,2.32,2.46,aa),board);
          } else if (cafe) {
            float x=abs(fract(desk.x*.6+trade*.7)-.5);
            float shade=bBand(x,0.,.16-(desk.y-2.)*.31,aa)*bBand(desk.y,2.03,2.24,aa);
            float wire=bBand(x,0.,.009,aa)*bBand(desk.y,2.24,3.35,aa);
            decor=mix(decor,vec3(.024,.019,.014),mask*max(shade,wire));
            decor+=vec3(1.1,.69,.3)*mask*bBand(x,0.,.145,aa)*bBand(desk.y,1.99,2.05,aa);
            // Booth backs at the glass, with a lower table between them.
            // A second depth plane lets them move past the counter as the
            // viewer walks. The entrance and high transoms stay clear.
            if (style==10. && floorY<-.5) {
              vec2 seat=p+slope*.79-vec2(0.,floorY);
              float dx=abs(fract(seat.x*.48+trade)-.5);
              float back=bBand(dx,.38,.5,aa)*bBand(seat.y,.16,1.14,aa);
              float table=bBand(dx,0.,.28,aa)*bBand(seat.y,.7,.81,aa);
              float trim=bBand(seat.y,1.06,1.12,aa);
              vec3 booth=mix(vec3(.09,.034,.016),vec3(.22,.14,.084),max(table,trim));
              decor=mix(decor,booth,max(back,table)*smoothstep(.79,.89,-hit.z));
            }
          }
        } else if (!stocked && layoutId==0. && trade<.58) {
          // A quiet street-facing suite. Frost the lower glass and
          // leave its upper light open to the full depth of the room.
          float frosting=bBand(p.y-floorY,.28,1.23,aa);
          float reveal=bBand(p.y-floorY,1.29,1.34,aa);
          decor=mix(decor,vec3(.23,.25,.245),.67*frosting+.46*reveal);
        } else if (!stocked) {
          // An open display with staggered plinths. One layout per suite.
          float x=abs(fract(desk.x*.66+trade)-.5);
          float high=step(.5,fract(desk.x*.33+trade*.5));
          float top=.48+.29*high;
          float stand=bBand(x,0.,.245,aa)*bBand(desk.y,0.,top,aa);
          float vase=bBand(x,0.,.09+.025*high,aa)*bBand(desk.y,top,top+.41,aa);
          decor=mix(decor,mix(vec3(.28,.24,.20),vec3(.055,.092,.093),vase),mask*max(stand,vase));
        } else {
          float cell=desk.x*.82+r1;
          float shelf=mask*bStripe(cell,.05,.97,aa)*bBand(desk.y,.12,1.74,aa);
          float tint=bHash(floor(vec2(desk.x*4.,desk.y*2.52))+id);
          float goods=bStripe(desk.y*2.52,.08,.49+.43*tint,aa*2.52)*bStripe(desk.x*4.,.09,.97,aa*4.);
          vec3 stock=mix(vec3(.036,.11,.135),vec3(.39,.143,.044),tint);
          stock+=vec3(.21,.19,.14)*bStripe(desk.y*2.52,.22,.38,aa*2.52);
          decor=mix(decor,vec3(.019)+goods*stock,shelf);
          decor+=vec3(.32,.27,.18)*shelf*bStripe(desk.y*2.52,.01,.09,aa*2.52);
          vec2 stand=p+slope*.66-vec2(0.,floorY);
          float base=bBand(stand.x,.14*w,.52*w,aa)*bBand(stand.y,0.,.64,aa);
          float item=bBand(stand.x,.22*w,.39*w,aa)*bBand(stand.y,.64,.95+.43*r1,aa);
          decor=mix(decor,mix(vec3(.25,.22,.18),vec3(.038,.04,.041),item),max(base,item)*smoothstep(.66,.79,-hit.z));
        }
        room=mix(room,decor,detail);
      }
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
      if (style==18. && r1<.4) {
        float above=c.y-floorY;
        cover=smoothstep(-px,px,above-(suite?1.61+.85*r2b:h*(.56+.31*r2b)))*.75;
        cloth*=.77+.18*bStripe(above/.06,.12,.84,px/.06);
      } else if (reception && style==18. && r1>.66) {
        // Etched privacy film with one clear reveal above the kick plate.
        cover=bBand(c.y-floorY,.44,1.32,px)*.68;
      }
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
      // One reflected probe sample. Only the frame receives the exterior
      // diffuse light, so a sunlit wall cannot bleach out its shop displays.
      roomCoverage=glass;
      if (glass>.999) gRough=.8;
      vec2 tilt=vec2(bHash(paneIndex+id),bHash(paneIndex+id+37.))-.5;
      vec2 bow=deep?vec2(bNoise(p*1.2+id),bNoise(p*.9+id+31.))-.5:vec2(0.);
      vec2 slopeGlass=tilt*.023+bow*.012*(1.-smoothstep(.03,.07,px));
      vec3 paneNormal=normalize(gN+gT*slopeGlass.x+gB*slopeGlass.y);
      float fresnel=(shop?.115:.085)+.84*pow(1.-clamp(-dot(V,paneNormal),0.,1.),5.);
      vec3 radiance=glassOutside(reflect(V,paneNormal),gT.xz*(p.x-w*.5)/18.,(p.y-h*.50)/18.);
      vec3 inside;
      if (!commercial) {
        vec3 daylight=room*.58+vec3(.009,.013,.016)*(.65+.7*r2b);
        inside=mix(daylight,cloth*.30,cover)*(1.-.98*uNight);
        float shift=tenantLight(r3,true);
        float occupied=dark ? 1.-step(1.,mod(seedI,8.)) : mix(step(.95,r2b),step(.48,r2b),shift);
        vec3 warmth=mix(vec3(1.,.54,.26),vec3(1.,.82,.57),r2b);
        inside+=occupied*uNight*warmth*mix(.045+fall*.14+room*.56,cloth*.38,cover)*(dark?.48:1.);
      } else {
        vec3 behind=mix(room,cloth*.42,cover);
        // Lobbies keep security light. Shop doors and displays dim together,
        // with a later close for dining and a low overnight display light.
        float shift=tenantLight(shop?trade:r3,shop);
        float lit=shop?shopLight(unit,trade):mix(step(.92,r1),step(.62,r1),shift);
        if (!suite && (style==18. || style==14.)) lit=mix(.38,.93,shift);
        vec3 lamp=mix(vec3(1.,.67,.38),vec3(1.,.92,.82),shop?trade:r2b);
        vec3 glow=lamp*(.023+.94*min(behind,vec3(.79))+.045*fall);
        inside=lit*uNight*glow+(.014+behind*(shop?.78:.56))*(1.-uNight);
      }
      float seal=1.-smoothstep(.045,.125+px,min(edge,p.y));
      float recess=(.42+.58*gAO)*(1.-.22*seal)*shade;
      gEmissive+=glass*recess*mix(inside,radiance,fresnel);
    }
  }
  }
}
`,hh=e=>Oa("opening",{uniforms:e,options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-5},vertexPars:`attribute vec4 aOpen;
attribute vec2 aCase;
varying vec4 vOpen;
varying vec2 vCase;
varying vec2 vUV2;
`,vertexMain:`vOpen=aOpen;vCase=aCase;vUV2=uv;
`,pars:fh,surface:dh,afterLights:`float sashCoverage=1.-roomCoverage;
reflectedLight.directDiffuse*=sashCoverage;reflectedLight.directSpecular*=sashCoverage;
reflectedLight.indirectDiffuse*=sashCoverage;reflectedLight.indirectSpecular*=sashCoverage;`}),uh=`
varying vec2 vUV2;
varying vec4 vFac;
${Ll}
${Fl}
${Pl}
${rn}
`,ph=`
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
  float tone=1.;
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
    float seat=bLine(q.y-.017,.022,fw.y/(floorH*.5));
    tone*=1.-m*.38+seat*.095;
    tone*=1.+(bHash(floor(q)+seed*3.)-.5)*.105+(bNoise(st*2.)-.5)*.075;
    gRough=.8;
  }
  float streak=bNoise(vec2(st.x*1.7,v*.08+seed*40.));
  // Negative rows are also used for uninterrupted dressed stone.
  tone*=wallWeather(large,streak,abs(v),height-v,px);
  tone*=1.-.14*(1.-smoothstep(0.,.28,height-v));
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
  else if (style==10.) {r=vec4(.34,bay-.34,row<.5?.16:1.04,floorH-.62);reveal=0.;}
  else {r=vec4(bay*.5-.95,bay*.5+.95,.03,2.25);mullions=2.;}
  r.w=min(r.w,floorH-.12);
  float valid=step(0.,v)*step(row,rows-.5);
  vec2 pm=vec2(fx*bay,fy*floorH);
  bool ribbon=style>1.5 && style<2.5;
  if (reveal>.01 && !glassSpandrel && r.z>.15 && valid>.5 && pm.y<r.z+fw.y) {
    // Sill drip edge, contact underneath and runoff at the two ends.
    float below=r.z-pm.y;
    float sill=ribbon?1.:bBand(pm.x,r.x-.065,r.y+.065,fw.x);
    float lip=bBand(below,0.,.058,fw.y),under=bBand(below,.058,.155,fw.y);
    float endDist=min(abs(pm.x-r.x),abs(pm.x-r.y));
    float run=ribbon?0.:(1.-smoothstep(.02,.16+fw.x,endDist))*bBand(below,.10,.76,fw.y)*(.14/max(.14,fw.x));
    diffuseColor.rgb*=1.+sill*(.15*lip-.26*under)-run*.15*streak;
    gAO=1.-.16*sill*under;
  }
  // Pixel filtered coverage of the opening.
  float inside=bBand(pm.x,r.x,r.y,fw.x)*bBand(pm.y,r.z,r.w,fw.y)*valid;
  if (ribbon) inside=bBand(pm.y,r.z,r.w,fw.y)*valid;
  if (glassSpandrel) inside=(style>3.5?bBand(pm.x,r.x,r.y,fw.x):1.)*valid;
  float far=smoothstep(.12,.45,px/min(bay,floorH)*1.6);
  vec3 V=normalize(vWPos-cameraPosition);
  vec3 rd=vec3(dot(V,gT),dot(V,gB),min(dot(V,gN),-.05));
  vec3 sun=sunLocal();
  if (style==9.) {
    // Look through a single corridor instead of projecting a separate room
    // and blinds into every pane. Stop the sightline at the ceiling.
    vec2 slope=rd.xy/(-rd.z);
    vec2 rear=st+slope*(sid*.1);
    float open=bBand(rear.y,.94,floorH-.55,fw.y);
    float farBar=bLine(rear.x/bay,.07/bay,fw.x/bay);
    float post=bLine(u,.07/bay,fw.x/bay);
    float rail=bBand(v+.16*slope.y,1.12,1.19,fw.y);
    float frame=max(post,rail);
    float light=bBand(v+slope.y*.55,floorH-.71,floorH-.62,fw.y)*(1.-frame);
    diffuseColor.rgb=mix(vTone*.64,vec3(.034,.039,.043),frame);
    gRough=mix(.09,.38,frame);
    gF0=mix(.13,.04,frame);
    gEmissive=(1.-frame)*open*(1.-farBar*.83)*vec3(.19,.28,.32)*(1.-.88*uNight)
      +light*vec3(1.,.86,.63)*(.16+.76*uNight)+vec3(.07,.064,.05)*uNight*(1.-frame);
  } else if (style==10.) {
    // Recessed circulation deck. Project a second line of columns behind
    // the outer piers, disappearing under the soffit as the viewer approaches.
    vec2 rear=pm+rd.xy/(-rd.z)*2.6;
    float colBack=bLine(rear.x/bay,.65/bay,fw.x/bay);
    float voidBack=bBand(rear.y,.05,floorH-.8,fw.y)*(1.-colBack*.68);
    float rail=bBand(pm.y,1.,1.08,fw.y)*step(.5,row);
    float opening=inside*(1.-rail);
    diffuseColor.rgb=mix(diffuseColor.rgb,vTone*(.24-.18*voidBack),opening);
    gAO=1.-opening*.48;
    gEmissive=opening*uNight*vec3(.17,.15,.11)*(.2+.8*voidBack);
  } else if (style>5.5 && style<6.5) {
    // Open deck: spandrel walls, dark slots, cars' roofs lost in shade, columns at bay lines.
    float slot=inside;
    float back=.05+.05*bNoise(vec2(st.x*.7,row*3.));
    float slab=bBand(pm.y,0.,.3,fw.y);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-slab*.12),vec3(back)*vec3(1.,.98,.94),slot*.93);
    gAO=1.-.35*slot;
    gRough=.92;
    gEmissive=slot*uNight*vec3(.35,.33,.28)*.4;
  } else if (inside>.001) {
    bool home=style<.5 || style>6.5;
    float suite=floor(col/(home?2.:style<1.5?3.:6.));
    float tenant=bHash(vec2(suite+sid,row+53.));
    // The same two-bay room must have the same blinds on both sides of
    // its central mullion. Occupancy still follows the whole suite.
    float roomCol=style>1.5 && style<4.5?floor(col*.5)*2.:col;
    vec2 room=vec2(roomCol+mod(sid,61.)*17.,row+mod(sid,53.)*13.);
    float d=reveal*(1.-smoothstep(.015,.08,px));
    vec2 p=pm+rd.xy/(-rd.z)*d;
    vec2 lo=r.xz,hi=r.yw;
    if (ribbon) {lo.x=-1e3;hi.x=1e3;}
    bool jamb=d>.001 && (p.x<lo.x || p.x>hi.x || (!glassSpandrel && (p.y<lo.y || p.y>hi.y)));
    float gsun=1.;
    if (reveal>.01 && sun.z>.02) {
      vec2 s=pm+rd.xy/(-rd.z)*d+sun.xy/sun.z*reveal;
      float e=min(s.x-lo.x,hi.x-s.x);
      if (!glassSpandrel) e=min(e,min(s.y-lo.y,hi.y-s.y));
      gsun=mix(clamp(e/max(px,.02)+.5,0.,1.),.75,smoothstep(.04,.12,px));
    }
    if (jamb) {
      if (glassSpandrel) {lo.y=-1e3;hi.y=1e3;}
      shadeReveal(diffuseColor.rgb,pm,p,lo,hi);
    } else {
      p=clamp(p,lo,hi);
      vec2 span=hi-lo;
      if (ribbon) {lo.x=0.;span.x=bay;p.x=clamp(p.x,0.,bay);}
      float mx=(p.x-lo.x)/span.x*mullions;
      float frame=0.;
      float ft=.035;
      if (style>2.5 && style<3.5) {
        frame=max(bLine(u,.07/bay,fw.x/bay),bLine(fy0,.07/floorH,fw.y/floorH));
        frame=max(frame,bBand(pm.y,.94,1.,fw.y));
      } else {
        float e=min(p.y-lo.y,hi.y-p.y);
        if (!ribbon) e=min(e,min(p.x-lo.x,hi.x-p.x));
        frame=1.-clamp((e-.055)/max(px,1e-4)+.5,0.,1.);
        float bar=bLine(mx,ft*2.*mullions/span.x,fw.x*mullions/span.x);
        frame=max(frame,ribbon?bar:bar*step(.4,mx)*step(mx,mullions-.4));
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
      // A curtain wall extends above the suspended ceiling. Start just
      // inside it so upward rays cannot hit the room *behind* the eye.
      vec3 ro=vec3(ux,min(pm.y,floorH-.351),0.),rdir=rd+vec3(1e-5);
      vec3 b0=vec3(0.,0.,-4.3-tenant*2.4),b1=vec3(roomW,floorH-.35,0.);
      vec3 t3=(mix(b0,b1,step(vec3(0.),rdir))-ro)/rdir;
      float th=min(min(t3.x,t3.y),t3.z);
      vec3 hit=ro+rdir*th;
      float fall=exp(hit.z*.28);
      float r1=bHash(room),r2=bHash(room+7.7),r3=bHash(room+3.1);
      vec3 wc=mix(vec3(.6,.56,.48),vec3(.5,.54,.58),r1);
      vec3 inr=wc*.15;
      if (th==t3.y) {
        // Recessed ceiling panels repeat into the room, visible in parallax.
        vec2 cell=abs(fract(hit.xz*vec2(.82,.55))-.5);
        float panel=(1.-smoothstep(.18,.23+px,max(cell.x,cell.y)))*(1.-far);
        inr=rdir.y>0.?vec3(.182+.17*panel):vec3(.10,.095,.09);
      }
      else if (th==t3.z) inr=mix(wc*.14,vec3(.06),step(hit.y,.8+.4*step(.5,bHash(vec2(floor(hit.x*1.3),row)))));
      inr*=.2+.8*fall;
      float blindOn=style<.5 || style>6.5?step(.45,r2):step(.62,r2);
      float drop=blindOn*(style<.5 || style>6.5?mix(.25,1.,r3):mix(.1,.55,r3));
      float wy=(pm.y-lo.y)/max(.1,span.y);
      vec3 cloth=mix(vec3(.6,.58,.53),vec3(.48,.49,.5),r1);
      float blind=smoothstep(1.-drop-fw.y/span.y,1.-drop+fw.y/span.y,wy)*blindOn*(1.-spandrel);
      inr=mix(inr,cloth*(.28+.12*wy),blind);
      inr=mix(inr,vec3(.085),far);
      vec3 glassTint=style>1.5 && style<4.5?mix(vec3(.55,.68,.74),mix(vec3(.6,.66,.66),vec3(.5,.6,.72),step(.6,fract(seed*7.3))),fract(seed*3.7)):vec3(.95,1.,.98);
      vec3 frameCol=fract(seed*3.3)<.55?vec3(.045,.045,.045):vec3(.42,.42,.41);
      if (style<.5) frameCol=fract(seed*5.1)<.6?vec3(.66,.65,.62):vec3(.09,.08,.07);
      vec3 spCol=mix(vec3(.03,.04,.045),vTone*.35,fract(seed*11.)*.6);
      inr=mix(inr,spCol,spandrel);
      vec3 paneCol=inr*glassTint*(.77+.19*r1);
      diffuseColor.rgb=mix(diffuseColor.rgb,frameCol,inside*frame);
      diffuseColor.rgb=mix(diffuseColor.rgb,paneCol,glass);
      gRough=mix(gRough,.4,inside*frame);
      gRough=mix(gRough,mix(.067+.042*r1,.17,far),glass);
      // Coated glass mirrors more of the sky than clear glass.
      float f0=style>1.5 && style<4.5?mix(.16,.34,fract(seed*9.1)):.085;
      // One plane of coated glass catches the sky, even across suites.
      gF0=mix(.04,f0*(.92+.17*smoothstep(-.15,.7,V.y)),glass);
      gSun=mix(1.,gsun,inside);
      float lintel=glassSpandrel?0.:1.-smoothstep(.03,.20+reveal,hi.y-p.y);
      float jambEdge=ribbon?0.:1.-smoothstep(.035,.12+reveal,min(p.x-lo.x,hi.x-p.x));
      float recess=1.-step(.01,reveal)*max(.32*lintel,.22*jambEdge);
      gAO=mix(gAO,recess,inside);
      vec2 pane=vec2(floor(mx)+col*7.,row+seed*91.);
      // A slight bow inside the glazing gasket. Reuse the weather fields
      // already sampled on this wall in place of two more texture reads.
      vec2 tilt=(vec2(bHash(pane),bHash(pane+5.))-.5)*.026+(vec2(large,streak)-.5)*.012;
      vec2 bend=vec2(fract(mx),wy)-.5;
      tilt+=bend*(.01+.06*dot(bend,bend));
      gNm=normalize(mix(vec3(0.,0.,1.),vec3(tilt*(1.-far*.6),1.),glass));
      // Give adjacent rooms a suite and a common schedule. A small
      // overnight shift stays in contiguous rooms on a few floors.
      float shift=tenantLight(tenant,home);
      float floorUse=bHash(vec2(row*3.+sid,5.));
      float occupied=home?step(.39,tenant):step(.29,floorUse)*step(.12,tenant);
      float late=home?step(.957,tenant):step(.65,floorUse)*step(.78,tenant);
      float lit=mix(late*.68,occupied,shift)*uNight*(1.-spandrel)*mix(.66,1.,r2);
      vec3 lamp=home?mix(vec3(1.,.62,.32),vec3(1.,.85,.62),tenant):mix(vec3(1.,.84,.62),vec3(.88,.94,.92),step(.7,tenant));
      gEmissive=glass*lit*lamp*(.065+.14*fall+inr*.45)*(1.-.45*blind)*recess;
      // A trace of transmitted daylight when the glass reflects dark ground.
      float skyFill=1.-smoothstep(-.18,.16,V.y);
      gEmissive+=glass*(1.-uNight)*(1.-spandrel)*recess*skyFill*vec3(.011,.015,.018)*(.65+.7*r1);
    }
  }
}
`,gh=e=>Oa("facade",{uniforms:e,vertexPars:`attribute vec4 aFacade;
varying vec4 vFac;
varying vec2 vUV2;
`,vertexMain:`vFac=aFacade;vUV2=uv;
`,pars:uh,surface:ph}),vh=`
  {
    float k=1.-smoothstep(vTrim.y*.68,vTrim.y*.98,distance(vWPos,cameraPosition));
    if (k<1. && k<=bDither(gl_FragCoord.xy)) discard;
  }
`,mh=`
  if (code>7.5 && code<8.5) {                      // 13 cm apart, cut out of a panel
    float s=st.x/.13;
    if (bStripe(s,.375,.625,fwidth(s))<=bDither(gl_FragCoord.xy+17.)) discard;
    // A spindle has a light-facing edge and a narrow return toward the rail.
    float phase=fract(s),resolved=1.-smoothstep(.12,.48,fwidth(s));
    tone*=1.-resolved*.22*bBand(phase,.58,.625,fwidth(s));
    gNm.x=resolved*.28*(bBand(phase,.375,.41,fwidth(s))-bBand(phase,.59,.625,fwidth(s)));
    gRough=.6;
  } else
`,xh=e=>`
{
  float code=floor(vTrim.x+.5);
  ${e?vh:""}
  vec2 st=vec2(dot(vWPos,gT),dot(vWPos,gB));
  float px=max(fwidth(st.x),fwidth(st.y));
  float wear=bNoise(st*.7)-.5;
  float tone=1.+wear*.085;
  gRough=.6;
  ${e?mh:""}
  if (code<-.5) {
    // Negative detail codes carry the same suite as the doorway. A
    // head lamp and a small pool of warm light on its paved landing.
    float id=mod(-code-1.,512.),trade=shopTrade(id);
    bool lamp=code< -512.;
    gEmissive=vTone*vec3(1.,.83,.59)*uNight*shopLight(id,trade)*(lamp?1.55:.145);
    gRough=lamp?.4:.89;
  } else if (code<.5) {gRough=.58+.09*wear;}
  else if (code<1.5) {gRough=.40+.09*wear;}
  else if (code<2.5) {gRough=.34+.14*wear;gMetal=.75;}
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
  diffuseColor.rgb=min(vTone*tone*mix(1.,2.18,smoothstep(.35,.95,-gN.y)),vec3(.95));
}
`,I1=(e,t)=>a=>Oa(e,{uniforms:a,options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-5},vertexPars:`attribute vec2 aTrim;
varying vec2 vTrim;
`,vertexMain:`vTrim=aTrim;
`,surface:xh(t),pars:`varying vec2 vTrim;
`+k1+rn+Nl}),bh=I1("trim",!1),wh=I1("detail",!0);function C0(e,t,a){return Object.assign(Oa("prop-"+e,{uniforms:{...t,uFade:{value:a}},pars:`uniform float uFade;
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
}`}),{customProgramCacheKey:()=>"bldg-prop-7"})}function ur(e){const t=e.onBeforeCompile,a=e.customProgramCacheKey.bind(e);return e.defaultAttributeValues={...e.defaultAttributeValues,aPorchBulb:[0,0,0]},e.customProgramCacheKey=()=>a()+"-porch",e.onBeforeCompile=(o,s)=>{t.call(e,o,s),o.vertexShader=`attribute vec3 aPorchBulb; varying vec3 vPorchBulb;
`+o.vertexShader,o.vertexShader=o.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vPorchBulb=aPorchBulb;`),o.fragmentShader=`varying vec3 vPorchBulb;
`+o.fragmentShader,o.fragmentShader=o.fragmentShader.replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
      if (uNight>.001 && any(notEqual(vPorchBulb,vec3(0.)))) {
        vec3 delta=vPorchBulb-vWPos;
        float r2=dot(delta,delta);
        float face=max(0.,dot(gN,delta)+.14)*inversesqrt(.14+r2);
        float pool=(1.-smoothstep(3.,10.,r2))*face/(.31+r2);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.66,.37)*(.68*uNight*pool);
      }`)},e}const yh=`
varying vec2 vUV2;
varying vec4 vFar;
${rn}
`,Ah=`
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
    vec2 room=floor(vUV2)+floor((vWPos.xz*uAnchor.xy+uAnchor.zw)*.05);
    float shift=tenantLight(bHash(floor(room*vec2(.33,1.))),kind<1.5);
    float lit=mix(step(.96,bHash(room)),step(.55,bHash(room)),shift);
    gEmissive=glass*lit*uNight*vec3(.18,.14,.095);
  }
}
`,Mh=e=>Oa("far",{uniforms:e,options:{side:He},vertexPars:`attribute vec4 aFar;
varying vec4 vFar;
varying vec2 vUV2;
`,vertexMain:`vFar=aFar;vUV2=uv;
`,pars:yh,surface:Ah}),Sh="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'-.+/#!abcdefghijklmnopqrstuvwxyz,:@",la={columns:9,rows:9,cell:96};function Dh(){const e=document.createElement("canvas");e.width=la.columns*la.cell,e.height=la.rows*la.cell;const t=e.getContext("2d");t.fillStyle="#000",t.fillRect(0,0,e.width,e.height),t.textBaseline="alphabetic",t.textAlign="center",t.globalCompositeOperation="lighter";for(const[o,s]of[[700,"#f00"],[500,"#0f0"]])t.fillStyle=s,t.font=`${o} ${la.cell*.8}px Arial, Helvetica, sans-serif`,[...Sh].forEach((r,n)=>{const i=(n%la.columns+.5)*la.cell,c=(Math.floor(n/la.columns)+.82)*la.cell;t.fillText(r,i,c,la.cell*.92)});const a=new vi(e);return a.colorSpace=Zs,a.anisotropy=8,a.generateMipmaps=!0,a.minFilter=os,a}function Ch(e){return Oa("sign",{uniforms:{...e,uGlyphs:{value:Dh()}},options:{polygonOffset:!0,polygonOffsetFactor:0,polygonOffsetUnits:-8},vertexPars:`varying vec2 vUV2;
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
}`})}function Th({uniforms:e={}}={}){const t={uNight:e.uNight??de.uNight,uHour:e.uHour??de.uHour,uAnchor:Ws};return{bldgWall:ur(nh(t)),bldgRoof:ch(t),bldgOpening:ur(hh(t)),bldgFacade:gh(t),bldgTrim:ur(bh(t)),bldgDetail:ur(wh(t)),bldgSign:Ch(t),bldgEmblem:oh(t),bldgFar:Mh(t),bldgPropFine:C0("fine",t,120),bldgPropLarge:C0("large",t,520)}}class na{constructor(){this.p=[],this.n=[],this.c=[],this.i=[]}quad(t,a,o,s,r){const n=[a[0]-t[0],a[1]-t[1],a[2]-t[2]],i=[s[0]-t[0],s[1]-t[1],s[2]-t[2]],c=[n[1]*i[2]-n[2]*i[1],n[2]*i[0]-n[0]*i[2],n[0]*i[1]-n[1]*i[0]],l=Math.hypot(...c)||1,f=this.p.length/3;for(const d of[t,a,o,s])this.p.push(...d),this.n.push(c[0]/l,c[1]/l,c[2]/l),this.c.push(...r.map(h=>Math.sqrt(h)));this.i.push(f,f+1,f+2,f,f+2,f+3)}box(t,a,o,s,r,n,i,c=""){return c.includes("f")||this.quad([t,o,n],[a,o,n],[a,s,n],[t,s,n],i),c.includes("b")||this.quad([a,o,r],[t,o,r],[t,s,r],[a,s,r],i),c.includes("l")||this.quad([t,o,r],[t,o,n],[t,s,n],[t,s,r],i),c.includes("r")||this.quad([a,o,n],[a,o,r],[a,s,r],[a,s,n],i),c.includes("u")||this.quad([t,s,n],[a,s,n],[a,s,r],[t,s,r],i),c.includes("d")||this.quad([t,o,r],[a,o,r],[a,o,n],[t,o,n],i),this}tube(t,a,o,s,r,n,i,c,l=!0){for(let f=0;f<i;f++){const d=-f/i*Math.PI*2,h=-(f+1)/i*Math.PI*2,u=[Math.cos(d),Math.sin(d)],p=[Math.cos(h),Math.sin(h)];this.quad([t+u[0]*r,o,a+u[1]*r],[t+p[0]*r,o,a+p[1]*r],[t+p[0]*n,s,a+p[1]*n],[t+u[0]*n,s,a+u[1]*n],c)}return l&&this.disc(t,a,s,n,i,c),this}disc(t,a,o,s,r,n){for(let i=0;i<r;i+=2){const c=l=>[t+Math.cos(-l/r*Math.PI*2)*s,o,a+Math.sin(-l/r*Math.PI*2)*s];this.quad([t,o,a],c(i),c(i+1),c(i+2),n)}}build(){const t=new ze;return t.setAttribute("position",new be(this.p,3)),t.setAttribute("normal",new be(this.n,3)),t.setAttribute("color",new be(this.c,3)),t.setIndex(this.i),t.computeBoundingSphere(),t}}const ot=e=>[e,e,e];function P1(e,t,a,o,s){e.disc(t,0,a,o,16,ot(.032)),e.disc(t,0,a+.004,o*.24,6,ot(.18));for(let r=0;r<s;r++){const n=r*Math.PI/s,i=Math.cos(n)*o,c=Math.sin(n)*o,l=(f,d)=>[t+i*f-c*d,a+.009,c*f+i*d];e.quad(l(1,.037),l(1,-.037),l(-1,-.037),l(-1,.037),ot(.31))}}const Eh=()=>{const e=new na;e.box(-.45,.45,-.25,.06,-.45,.45,[.36,.35,.33]);const t=[.42,.42,.4],a=ot(.07);e.box(-.36,.36,.06,.82,-.36,.36,a,"ud");for(const[o,s]of[[-.36,-.36],[.36,-.36],[.36,.36],[-.36,.36]])e.box(o-.03,o+.03,.06,.84,s-.03,s+.03,t,"d");for(let o=0;o<9;o++){const s=.1+o*.08;e.box(-.375,.375,s,s+.03,-.375,.375,t,"ud")}return e.box(-.39,.39,.8,.86,-.39,.39,t,"d"),P1(e,0,.865,.3,5),e.build()},Bh=()=>{const e=new na,t=[.46,.46,.43],a=[.3,.3,.29];e.box(-.5,.5,0,.14,-.5,.5,ot(.16),"d"),e.box(-.48,.48,.14,.92,-.48,.48,t,"du"),e.box(-.5,.5,.9,1,-.5,.5,a,"d"),e.box(-.45,-.12,.24,.8,-.486,.486,ot(.055),"udlr");for(let o=0;o<5;o++){const s=.284+o*.108;e.box(-.441,-.129,s,s+.042,-.492,.492,ot(.205),"udlr")}e.box(.06,.07,.2,.86,-.486,.486,ot(.14),"udlr"),e.box(.46,.62,.3,.7,-.28,.28,a,"l");for(const o of[-.255,.2])P1(e,o,1.006,.198,3);return e.build()},Rh=()=>{const e=new na;return e.box(-.42,.42,0,.22,-.42,.42,ot(.3),"d"),e.tube(0,0,.22,.5,.26,.26,12,[.5,.5,.49],!1).tube(0,0,.5,.78,.26,.46,12,[.52,.52,.5],!1).tube(0,0,.78,.9,.46,.2,12,[.52,.52,.5]),e.build()},kh=()=>{const e=new na;return e.tube(0,0,-.3,.36,.045,.045,8,ot(.12)),e.tube(0,0,-.06,.1,.15,.05,8,ot(.05),!1),e.build()},Ih=()=>{const e=new na;return e.box(-.2,.2,-.1,.14,-.2,.2,[1,1,1],"d"),e.box(-.24,.24,.12,.19,-.24,.24,[1,1,1],""),e.build()},Ph=()=>{const e=new na,t=ot(.03);e.box(-.06,.06,-.08,.12,0,.02,t,"b"),e.box(-.02,.02,.1,.13,.02,.13,t,""),e.box(-.065,.065,-.12,.08,.045,.17,[.95,.8,.5],"ud");for(const[a,o]of[[-.065,.045],[.065,.045],[-.065,.17],[.065,.17]])e.box(a-.008,a+.008,-.13,.1,o-.008,o+.008,t,"ud");return e.box(-.085,.085,.08,.1,.025,.19,t,""),e.box(-.05,.05,.1,.14,.06,.155,t,"d"),e.box(-.07,.07,-.14,-.12,.04,.175,t,""),e.build()},zh=()=>{const e=new na,t=ot(.34);return e.box(-.16,.16,-.3,.24,0,.12,t,"b"),e.box(-.11,.11,-.03,.19,.12,.18,ot(.095),"b"),e.box(-.094,.094,-.014,.174,.18,.186,[.58,.61,.56],"budlr"),e.box(-.059,.059,.071,.121,.186,.191,ot(.042),"budlr"),e.box(-.074,.074,-.202,-.172,.12,.126,[.57,.21,.055],"budlr"),e.box(-.03,.03,.24,1.1,.02,.08,t,"bud"),e.box(-.02,.02,-1.5,-.3,.02,.06,t,"bud"),e.build()},Lh=()=>{const e=new na,t=ot(.05);return e.box(-.18,.18,-.06,.12,0,.16,t,"bd"),e.quad([-.15,-.06,.02],[.15,-.06,.02],[.15,-.02,.165],[-.15,-.02,.165],[.95,.82,.55]),e.build()},Fh=()=>{const e=new na,t=ot(.02);for(const a of[-1.62,1.35])e.box(a,a+.27,0,3.1,.02,.42,t,"b");e.box(-1.62,1.62,3.1,3.5,.02,.42,t,"b");for(const a of[-.95,.7])e.box(a,a+.25,-.42,-.05,.02,.17,t,"b");return e.build()},Nh=()=>{const e=new na,t=ot(.2);for(const a of[-.22,.2])e.box(a,a+.02,0,1,.1,.12,t,"ud");return e.build()},yn=e=>{const t=new na,a=.022,o=ot(.035),s=12;for(let r=0;r<s;r++){const n=r/s,i=(r+1)/s,c=l=>-e*4*l*(1-l);t.quad([-a,c(n),n],[a,c(n),n],[a,c(i),i],[-a,c(i),i],o),t.quad([a,c(n),n],[-a,c(n),n],[-a,c(i),i],[a,c(i),i],o),t.quad([0,c(n)-a,n],[0,c(i)-a,i],[0,c(i)+a,i],[0,c(n)+a,n],o),t.quad([0,c(n)-a,n],[0,c(n)+a,n],[0,c(i)+a,i],[0,c(i)-a,i],o)}return t.build()};function Oh(){const e=(t,a,o,s)=>({lods:[{distance:o,parts:[{geometry:t,material:a,castShadow:s}]}]});return{bldgEmblem:e(new qt(1,1),"bldgEmblem",E1,!1),bldgCondenser:e(Eh(),"bldgPropFine",120,!0),bldgPipe:e(kh(),"bldgPropFine",120,!1),bldgBoxVent:e(Ih(),"bldgPropFine",120,!1),bldgLamp:e(Ph(),"bldgPropFine",120,!1),bldgMeter:e(zh(),"bldgPropFine",120,!1),bldgWallPack:e(Lh(),"bldgPropFine",120,!1),bldgDockGear:e(Fh(),"bldgPropLarge",520,!1),bldgLadder:e(Nh(),"bldgPropFine",120,!1),bldgRTU:e(Bh(),"bldgPropLarge",520,!0),bldgFan:e(Rh(),"bldgPropLarge",520,!0),bldgWireA:{...e(yn(2.2),"bldgPropLarge",520,!1),wire:!0},bldgWireB:{...e(yn(4.6),"bldgPropLarge",520,!1),wire:!0},bldgWireC:{...e(yn(8.5),"bldgPropLarge",520,!1),wire:!0}}}function Uh(e){return Object.fromEntries(Object.entries(Oh()).map(([t,{lods:[{distance:a,parts:[o]}],wire:s}])=>[t,{geometry:o.geometry,material:e[o.material],range:a,castShadow:o.castShadow,...s?{wire:s}:{}}]))}const oo=1.2,Hh={s:3,m:Q},An={s:6,m:K},Gh={s:6,m:Q},T0={c:"#a9afb3",m:K},Wh={slideBanked(e){const t=[];for(let a=0;a<=9;a++){const o=a/9,s=.24+.96*(1-o*o*(3-2*o)),r=.18*Math.sin(o*Math.PI*2);t.push([[r+.28,s+.19,2.45*o],[r+.19,s+.035,2.45*o],[r-.16,s,2.45*o],[r-.28,s+.16,2.45*o]])}e.sheet(t,.04,Hh),e.post(0,-.08,1.25,.77,.047,T0,6),e.post(0,-.08,2.34,.33,.047,T0,6),e.bar([-.31,oo+.06,.02],[-.31,oo+.63,.02],.034,An,6),e.bar([.31,oo+.06,.02],[.31,oo+.63,.02],.034,An,6)},climbRungs(e){for(const t of[-.42,.42])e.bar([t,-.1,1.05],[t,oo+.16,0],.038,An,6);for(let t=1;t<=5;t++){const a=t/6;e.bar([-.42,a*oo,1-a],[.42,a*oo,1-a],.032,Gh,6)}}},ae={s:1,m:K},Ha={s:2,m:he},tt={s:3,m:Q},Sa={s:4,m:Q},Ut={s:5,m:Q},ge={s:6,m:Q},Fe={s:6,m:K},Pt={c:"#a9afb3",m:K},z1={c:"#878d91",m:K},uo={c:"#1b1c1e",m:we},so={c:"#1f3a5c",m:we},Qh={c:"#c9b58f",m:he},Po={c:"#8a6b48",m:ut},ai={c:"#a8a298",m:wt},te=1.2,Ga=.6,Re=Math.PI*2,xt=(e,t,a,o=3)=>{const s=[];for(const[r,n,i]of[[e/2-a,t/2-a,0],[-e/2+a,t/2-a,1],[-e/2+a,-t/2+a,2],[e/2-a,-t/2+a,3]])for(let c=0;c<=o;c++){const l=(i+c/o)*Math.PI/2;s.push([r+Math.cos(l)*a,n+Math.sin(l)*a])}return s},zo=(e,t,a,o=12)=>Array.from({length:o},(s,r)=>[e+Math.cos(r/o*Re)*a,t+Math.sin(r/o*Re)*a]),zr=(e,t,a)=>e.map(([o,s])=>[o+t,s+a]);function Mn(e,t,a,o,s,r,n,{holes:i=[],r:c=.08,depth:l=.045,ry:f=0,frame:d=n}={}){e.plate(xt(t,a,c),l,o,s,r,n,{holes:i,ry:f});const h=xt(t-.05,a-.05,c),u=h.map(([p,g])=>f?[o+Math.sin(f)*0,s+g,r-p]:[o+p,s+g,r]);e.tube(u,.032,d,{n:5,steps:24,closed:!0})}const Lo=(e,t,a,o,s=Pt)=>e.post(t,a-.035,o,.07,.078,s,8),Vh={...Wh,posts(e){for(const t of[-Ga,Ga])for(const a of[-Ga,Ga])e.bar([t,0,a],[t,.985,a],.0635,ae,10),e.bar([t,.965,a],[t,.985,a],.07,ge,10),e.add(e.place(ys(.07),t,.985,a),ge),e.bar([t,0,a],[t,.06,a],.079,Ha,9)},deck(e){e.plate(xt(1.22,1.22,.05,2),.05,0,-.03,0,Ha,{rx:-Math.PI/2});for(const a of[-1,1])e.box(1.1,.12,.05,0,-.085,a*.585,Ha),e.box(.05,.12,1.1,a*.585,-.085,0,Ha);const t=[];for(let a=-5;a<=5;a++)for(let o=0;o<5;o++){const s=(o-2)*.188+a%2*.026,r=a*.092;t.push([[s-.067,-.003,r+.014],[s+.067,-.003,r+.014],[s+.067,-.003,r-.014],[s-.067,-.003,r-.014]])}e.faces(t,{c:"#26292c",m:Yo});for(const a of[-.5,.5])for(const o of[-.5,.5])e.disc(a,-.002,o,.023,Pt,8);for(const a of[-Ga,Ga])for(const o of[-Ga,Ga])Lo(e,a,-.07,o,Ha)},rail(e){e.bar([-.56,.98,0],[.56,.98,0],.03,ae,8),e.bar([-.56,.1,0],[.56,.1,0],.03,ae,8);for(let t=-4;t<=4;t++)e.bar([t*.115,.1,0],[t*.115,.98,0],.0155,Fe,6);for(const t of[-1,1])for(const a of[.1,.98])Lo(e,t*.6,a,0)},panel(e){const t=Array.from({length:10},(a,o)=>{const s=o/10*Re+Math.PI/2,r=o%2?.085:.19;return[-.26+Math.cos(s)*r,.06+Math.sin(s)*r]});Mn(e,1.06,.92,0,.53,0,Ut,{holes:[zo(.24,.08,.19,16),t]}),e.add(e.place(new yo(.2,14,8,0,Re,0,Math.PI/2),.24,.61,0,Math.PI/2),{c:"#93a7ad",m:Q}),e.plate(Array.from({length:16},(a,o)=>{const s=o/16*Re,r=o%2?.085:.11;return[Math.cos(s)*r,Math.sin(s)*r]}),.05,-.02,.24,.02,ge),e.plate(Array.from({length:16},(a,o)=>{const s=o/16*Re,r=o%2?.06:.08;return[Math.cos(s)*r,Math.sin(s)*r]}),.05,.15,.2,.02,tt);for(const a of[-1,1])for(const o of[.2,.86])Lo(e,a*.6,o,0)},beadPanel(e){e.bar([-.56,.98,0],[.56,.98,0],.032,ae,8),e.bar([-.56,.1,0],[.56,.1,0],.032,ae,8);for(const t of[.3,.54,.78]){e.bar([-.56,t,0],[.56,t,0],.014,Pt,6);for(let a=0;a<6;a++)e.add(e.place(new mt(.075,.075,.1,10),-.44+a*.12+(a>2?.2:0),t,0,0,0,Math.PI/2),[ge,tt,Ut][(a+Math.round(t*10))%3])}for(const t of[-1,1])for(const a of[.1,.98])Lo(e,t*.6,a,0)},panelTicTacToe(e){for(const a of[.1,.98]){e.bar([-.56,a,0],[.56,a,0],.032,ae,8);for(const o of[-1,1])Lo(e,o*.6,a,0)}const t=[];for(let a=0;a<3;a++){const o=(a-1)*.326;e.bar([o,.1,0],[o,.98,0],.016,Pt,6);for(let s=0;s<3;s++){const r=.54+(1-s)*.27,n=["XO "," OX","X O"][s][a];e.plate(xt(.27,.19,.045,1),.23,o,r,0,n==="X"?tt:n==="O"?Ut:ge,{rx:-Math.PI/2});for(const i of[-1,1]){const c=(l,f,d=.097)=>[o+i*l,r+f,i*d];if(n==="X")for(const l of[-1,1])t.push([[-.087,-.014],[.087,-.014],[.087,.014],[-.087,.014]].map(([f,d])=>c((f-l*d)*.707,(d+l*f)*.707,.098+l*.001)));if(n==="O"){const l=(f,d)=>c(Math.cos(f*Re/10)*d,Math.sin(f*Re/10)*d);for(let f=0;f<10;f++)t.push([l(f,.074),l(f+1,.074),l(f+1,.046),l(f,.046)])}}}}e.faces(t,{c:"#22292d",m:he})},arch(e){const t=[];for(let a=0;a<=8;a++){const o=a/8*Math.PI;t.push([Math.cos(o)*.43,.86+Math.sin(o)*.38,0])}e.tube([[.43,.02,0],...t,[-.43,.02,0]],.03,Fe,{n:7,steps:20});for(const a of[-1,1])for(const o of[.15,.62])e.bar([a*.43,o,0],[a*.56,o,0],.022,Fe,6)},roofPeak(e){const a=[[-.9,0,-.9],[.9,0,-.9],[.9,0,.9],[-.9,0,.9]];for(let o=0;o<4;o++){const s=a[o],r=a[(o+1)%4],n=[];for(let i=0;i<=5;i++){const c=i/5,l=.72*Math.pow(c,.78),f=[];for(let d=0;d<=4;d++){const h=d/4,u=.035*Math.sin(h*Math.PI)*(1-c);f.push([(s[0]+(r[0]-s[0])*h)*(1-c),l-u,(s[2]+(r[2]-s[2])*h)*(1-c)])}n.push(f)}e.sheet(n,.045,Sa),e.bar(s,r,.036,Sa,7),e.tube(n.map(i=>[i[0][0]*1.01,i[0][1]+.015,i[0][2]*1.01]),.03,ge,{n:6,steps:10})}e.lathe([[.16,.66],[.17,.7],[.09,.76],[.1,.84],[.05,.92],[0,.93]],ge,14);for(const o of[-1,1])e.bar([-.6,-.02,o*.6],[.6,-.02,o*.6],.032,ae,7),e.bar([o*.6,-.02,-.6],[o*.6,-.02,.6],.032,ae,7)},roofBarrel(e){const t=[];for(let a=0;a<=12;a++){const o=Math.PI*(a/12);t.push([.88,.44,0,-.44,-.88].map(s=>[s,Math.sin(o)*.56,Math.cos(o)*.84]))}e.sheet(t,.045,Sa);for(const a of[-.88,-.3,.3,.88])e.tube(Array.from({length:11},(o,s)=>{const r=Math.PI*(s/10);return[a,Math.sin(r)*.58,Math.cos(r)*.86]}),.032,a*a>.5?ge:Sa,{n:6,steps:18});for(const a of[-1,1])e.plate([[-.78,0],...Array.from({length:9},(o,s)=>{const r=Math.PI*(1-(s+1)/10);return[Math.cos(r)*.78,Math.sin(r)*.52]}),[.78,0]],.04,a*.74,0,0,Ut,{ry:Math.PI/2,holes:[zo(0,.24,.12,12)]});for(const a of[-1,1])e.bar([-.6,-.02,a*.6],[.6,-.02,a*.6],.032,ae,7)},roofLeaf(e){const a=[];for(let o=0;o<=9;o++){const s=o/9*2-1,r=.92*Math.sqrt(Math.max(.02,1-s*s*.72));a.push([1,.5,0,-.5,-1].map(n=>[n*r,.28+.16*s-.1*n*n,s*1.02]))}e.sheet(a,.04,Sa),e.tube(a.map(o=>[o[2][0],o[2][1]-.06,o[2][2]]),.04,ae,{n:7,steps:12});for(const[o,s]of[[-.6,-.6],[.6,.6],[-.6,.6],[.6,-.6]])e.bar([o,-.02,s],[o*.12,.22+s*.12,s*.75],.03,ae,6)},slideStraight(e){pr(e,0),gr(e,0,.58)},slideDouble(e){pr(e,-.31),pr(e,.31),gr(e,0,1.1)},slideWave(e){pr(e,0,[[0,te],[.22,te-.01],[.42,te-.13],[.75,.86],[1,.8],[1.35,.58],[1.75,.31],[2.1,.27],[2.45,.25]]),gr(e,0,.58)},slideSpiral(e){const t=[];for(let r=0;r<=30;r++){const n=r/30,i=-Math.PI/2+n*1.18*Re,c=te-.02-(te-.36)*Math.min(1,n*1.04),l=[];for(const[f,d]of[[.74+.4,.27],[.74+.41,.2],[.74+.35,.05],[.74+.14,0],[.74-.14,0],[.74-.33,.05],[.74-.38,.18],[.74-.37,.23]])l.push([f*Math.cos(i),c+d,.97+f*Math.sin(i)*.98]);t.push(l)}e.sheet(t,.04,tt);for(const r of[[.74+.405,.27],[.74-.375,.23]])e.tube(t.map((n,i)=>{const c=i/30,l=-Math.PI/2+c*1.18*Re,f=te-.02-(te-.36)*Math.min(1,c*1.04);return[r[0]*Math.cos(l),f+r[1],.97+r[0]*Math.sin(l)*.98]}),.03,tt,{n:6,steps:40});e.post(0,0,.97,te+.95,.0635,ae,10),e.add(e.place(ys(.07),0,te+.95,.97),ge);for(const r of[.2,.45,.7,.92]){const n=-Math.PI/2+r*1.18*Re,i=te-.08-(te-.36)*r;e.bar([0,i,.97],[Math.cos(n)*.74,i,.97+Math.sin(n)*.74],.028,Pt,6),Lo(e,0,i,.97)}const s=-Math.PI/2+1.18*Re;e.post(Math.cos(s)*(.74+.1),0,.97+Math.sin(s)*(.74+.1),.33,.05,ae,8),gr(e,0,.6)},slideTube(e){const t=(o,s,r,n,i=.4)=>Array.from({length:15},(c,l)=>{const f=-l/14*Re;return[o+Math.cos(f)*i,s+Math.sin(f)*i*Math.cos(n),r+Math.sin(f)*i*Math.sin(n)]}),a=[[0,te+.4,0,0],[0,te+.38,.28,.15],[0,te+.2,.62,.5],[0,.97,1.15,.62],[0,.64,1.75,.5],[0,.52,2.2,.12],[0,.52,2.55,0]];e.sheet(a.map(([o,s,r,n])=>t(o,s,r,n)),.035,tt);for(const o of[1,2,3,4,5]){const[,s,r,n]=a[o];e.add(e.place(new Is(.425,.035,5,16),0,s,r,n),ge);for(let i=0;i<8;i++){const c=i*Re/8,l=.452*Math.sin(c);e.add(e.place(new Ic(.021),.452*Math.cos(c),s+l*Math.cos(n),r+l*Math.sin(n),n),Pt)}}e.add(e.place(new Is(.43,.045,7,22),0,.52,2.55),tt),Mn(e,1.08,1,0,.58+te-.06,-.02,Ut,{holes:[zo(0,0,.4,18)]}),e.post(0,0,1.5,.36,.055,ae,8),e.post(0,0,2.3,.16,.05,ae,8)},stairs(e){for(let t=0;t<5;t++)e.plate(xt(.94,.29,.03,1),.05,0,te-.2-t*.2,.15+t*.26,Ha,{rx:-Math.PI/2}),e.box(.9,.15,.012,0,te-.29-t*.2,.03+t*.26,{c:"#26292c",m:Yo});for(const t of[-1,1]){e.beam([t*.48,te-.12,.02],[t*.48,.1,1.4],.035,.2,ae),e.tube([[t*.5,te+.9,0],[t*.5,te+.78,.14],[t*.5,1.02,1.26],[t*.5,.74,1.44],[t*.5,0,1.46]],.03,Fe,{n:7,steps:16});for(const a of[.42,.9])e.bar([t*.5,te+.05-a*.82,a],[t*.5,te+.86-a*.82,a],.02,Fe,6);e.bar([t*.5,te+.42,.05],[t*.5,.48,1.44],.022,Fe,6)}},climbWall(e){const t=[],a=(s,r)=>.035*Math.sin(s*9+r*5)+.03*Math.sin(r*11-s*4);for(let s=0;s<=8;s++){const r=s/8*1.3,n=r>1?.54-(r-1)*.35:.54;t.push([1,.5,0,-.5,-1].map(i=>[i*n,r*.945,.44-r*.343+(i*i<1?a(i,r):0)]))}e.sheet(t,.07,Ut),[[-.34,.2],[.06,.14],[.36,.3],[-.16,.42],[.2,.52],[-.38,.62],[.02,.72],[.38,.8],[-.2,.92],[.16,1.04]].forEach(([s,r],n)=>e.add(e.place(new Zo(.075,0),s,r*.944,.44-r*.343+.05),[ge,Sa,tt][n%3]));for(const s of[-1,1])e.tube([[s*.4,1.1,.1],[s*.4,1.5,.14],[s*.4,1.62,.02]],.026,Fe,{n:6,steps:8})},climbNet(e){for(const a of[-1,1])e.tube([[a*.5,0,1.02],[a*.5,.6,.62],[a*.5,te+.02,.06],[a*.5,te+.7,0]],.045,ae,{n:8,steps:14});const t=(a,o)=>[a,o*te,1-.93*o];for(let a=1;a<=6;a++)e.bar(t(-.5,a/6.5),t(.5,a/6.5),.018,so,5);for(let a=-2;a<=2;a++)e.bar(t(a*.17,0),t(a*.17,1),.018,so,5);for(let a=1;a<=6;a++)for(let o=-2;o<=2;o++){const s=t(o*.17,a/6.5);e.ball(s[0],s[1],s[2],.03,{c:"#12161b",m:Q},6,4)}},climbArch(e){const t=a=>[[a*.38,0,1.25],[a*.38,.7,1.12],[a*.38,1.12,.72],[a*.38,te+.12,.3],[a*.38,te+.02,.02]];for(const a of[-1,1])e.tube(t(a),.036,Fe,{n:8,steps:18}),e.tube([[a*.42,.5,1.28],[a*.42,1.2,1.05],[a*.42,1.78,.4],[a*.42,1.9,.02]],.024,Fe,{n:6,steps:12});for(const[a,o]of[[.22,1.22],[.46,1.17],[.7,1.1],[.92,.97],[1.1,.76],[1.22,.5],[1.28,.26]])e.bar([-.38,a,o],[.38,a,o],.028,Fe,7)},podSteps(e){for(const[t,a,o]of[[.2,.25,1.55],[-.2,.5,1.15],[.18,.75,.75],[-.1,1,.36]])e.post(t,0,o,a-.06,.055,ae,9),e.lathe([[.05,a-.09],[.2,a-.06],[.21,a-.02],[.17,a],[0,a]],ge,14,t,0,o);for(const t of[-1,1])e.tube([[t*.52,0,1.6],[t*.52,1,1.5],[t*.52,te+.75,.5],[t*.52,te+.7,0]],.03,Fe,{n:7,steps:14})},firePole(e){e.bar([0,0,.6],[0,te+1.12,.6],.03,Pt,9,!0),e.tube([[0,te+1.1,.6],[0,te+1.05,.22],[0,te+1,0]],.03,Pt,{n:8,steps:9});const t=[];for(let a=0;a<=26;a++){const o=a/26*Re*2.2;t.push([Math.cos(o)*.26,.15+a/26*(te+.3),.6+Math.sin(o)*.26])}e.tube(t,.022,Fe,{n:6,steps:46})},bridge(e){for(let t=0;t<8;t++){const a=-.525+t*.15,o=-.1*(1-(a/.6)**2);e.box(.9,.05,.125,0,o-.025,a,Ha)}for(const t of[-1,1]){const a=o=>.95-.1*(1-(o/.6)**2);e.tube([[t*.5,a(-.6),-.6],[t*.5,a(0),0],[t*.5,a(.6),.6]],.03,ae,{n:7,steps:9}),e.tube([[t*.47,-.03,-.6],[t*.47,-.14,0],[t*.47,-.03,.6]],.026,ae,{n:7,steps:9});for(let o=-4;o<=4;o++){const s=o*.13;e.bar([t*.48,-.1*(1-(s/.6)**2),s],[t*.5,a(s),s],.0145,ae,5)}}},tunnel(e){const t=a=>Array.from({length:17},(o,s)=>{const r=-s/16*Re;return[Math.cos(r)*.42,.46+Math.sin(r)*.42,a]});e.sheet([t(-.6),t(-.2),t(.2),t(.6)],.035,tt);for(const a of[-.58,0,.58])e.add(e.place(new Is(.44,.032,6,22),0,.46,a),ge);for(const a of[-1,1])e.add(e.place(new Ao(.14,14),a*.43,.5,-.3,0,a*Math.PI/2),{c:"#1c2226",m:Yo});e.box(.5,.06,1.2,0,-.02,0,Ha)},monkeyBars(e){for(const t of[-1.5,1.5])for(const a of[-1,1])e.post(a*.5,0,t,2.28,.0635,ae,10),e.add(e.place(ys(.07),a*.5,2.28,t),ge);for(const t of[-1.5,1.5])for(const a of[.35,.75,1.15])e.bar([-.5,a,t],[.5,a,t],.026,Fe,7);for(const t of[-1,1])e.tube([[t*.5,2.12,-1.56],[t*.5,2.22,-.75],[t*.5,2.25,0],[t*.5,2.22,.75],[t*.5,2.12,1.56]],.036,Fe,{n:8,steps:16});for(let t=-4;t<=4;t++)e.bar([-.5,2.25-.008*t*t,t*.3],[.5,2.25-.008*t*t,t*.3],.022,Pt,7)},swingBay(e){E0(e,!1)},swingToddler(e){E0(e,!0)},basketSwing(e){for(const t of[-1,1])e.tube([[t*1.7,0,-1],[t*1.62,1.5,-.4],[t*1.5,2.5,0],[t*1.62,1.5,.4],[t*1.7,0,1]],.055,ae,{n:8,steps:20});e.bar([-1.5,2.5,0],[1.5,2.5,0],.06,ae,10,!0),e.torus(0,.55,.06,.56,.06,uo,{n:7,m:26});for(let t=0;t<7;t++){const a=-.48+t*.16,o=Math.sqrt(.31-a*a);e.bar([a,.54,.06-o],[a,.54,.06+o],.011,so,4),e.bar([-o,.53,.06+a],[o,.53,.06+a],.011,so,4)}for(const[t,a]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.bar([t*.39,.58,.06+a*.39],[t*.62,2.44,0],.014,z1,5)},dome(e){const a=[0,.42,.78,1.12,1.42],o=[],s=(n,i,c,l)=>[1.75*Math.sin(n)*Math.cos((i+l)/c*Re),Math.max(0,1.75*Math.cos(n)-.2),1.75*Math.sin(n)*Math.sin((i+l)/c*Re)];a.forEach((n,i)=>{o.push(i===0?[[0,1.75-.2,0]]:Array.from({length:8},(c,l)=>s(n,l,8,i%2*.5)))});const r=(n,i)=>e.bar(n,i,.024,Fe,6);for(let n=1;n<o.length;n++)for(let i=0;i<8;i++)n<o.length-1&&r(o[n][i],o[n][(i+1)%8]),n===1?i%2===0&&r(o[0][0],o[1][i]):(r(o[n][i],o[n-1][i]),r(o[n][i],o[n-1][(i+(n%2?1:7))%8]));for(let n=0;n<8;n++){const i=o[4][n];e.bar(i,[i[0]*1.01,0,i[2]*1.01],.026,Fe,6),e.ball(...o[2][n],.05,ae,7,5)}e.ball(0,1.75-.2,0,.075,ge,9,6)},netTower(e){const t=[0,3.9,0],a=6,o=2;e.post(0,0,0,3.95,.085,ae,12),e.lathe([[.13,3.92],[.14,3.98],[.06,4.1],[0,4.12]],ge,14);const s=(r,n)=>{const i=n/a*Re,c=o*(1-r)+.1*r;return[c*Math.cos(i),.05+r*3.75,c*Math.sin(i)]};for(let r=0;r<a;r++){e.bar(s(0,r),t,.022,so,6);for(const i of[.1,.22,.34,.46,.58,.7,.82])e.bar(s(i,r),s(i,r+1),.016,so,4),i<.6&&e.ball(...s(i,r),.035,{c:"#12161b",m:Q},6,4);for(const i of[.1,.34,.58])e.bar(s(i,r),[0,.2+i*3.4,0],.015,so,4);const n=s(0,r);e.post(n[0],-.05,n[2],.22,.075,ae,9)}},spinner(e){e.lathe([[0,.18],[1,.18],[1.07,.21],[1.1,.26],[1.07,.31],[1,.33],[0,.33]],tt,28),e.lathe([[.32,0],[.32,.18]],ae,14);for(let t=0;t<6;t++)e.box(.5,.006,.02,Math.cos(t*1.047)*.66,.333,Math.sin(t*1.047)*.66,{c:"#26292c",m:Yo},{ry:-t*1.047});for(let t=0;t<4;t++){const a=t/4*Re,o=Math.cos(a),s=Math.sin(a);e.tube([[o*.2,.33,s*.2],[o*.24,1,s*.24],[o*.6,1.07,s*.6],[o*.93,.84,s*.93],[o*.97,.33,s*.97]],.03,Fe,{n:7,steps:14})}e.post(0,.33,0,.68,.07,ae,10),e.add(e.place(ys(.075),0,1.01,0),ge)},springRider(e){const t=[];for(let o=0;o<=30;o++){const s=o/30*Math.PI*8;t.push([Math.cos(s)*.12,.03+o/30*.34,Math.sin(s)*.12])}e.tube(t,.026,{c:"#2a2c2f",m:K},{n:5,steps:52}),e.post(0,0,0,.03,.22,Pt,12),e.box(.26,.05,.72,0,.39,0,Ut);const a=[[-.5,.38],[.28,.38],[.42,.5],[.55,.55],[.64,.7],[.57,.93],[.4,1.02],[.22,.9],[.1,.68],[-.2,.62],[-.38,.75],[-.57,.74],[-.53,.52]];for(const o of[-1,1])e.plate(a,.05,o*.13,0,0,tt,{ry:-Math.PI/2});for(const o of[-1,1]){e.plate([[.26,.9],[.26,1.08],[.4,.985]],.038,o*.13,0,0,tt,{ry:-Math.PI/2});for(const[s,r,n,i,c]of[[.158,.859,.46,.058,"#f7f4da"],[.162,.86,.473,.032,"#171b23"],[.158,.725,.565,.019,"#784331"]])e.add(e.place(new Ao(i,8),o*s,r,n,0,o*Math.PI/2),c)}e.plate(xt(.3,.34,.08),.06,0,.66,-.1,ge,{rx:-Math.PI/2}),e.plate([[-.5,.5],[-.32,.5],[-.4,.72],[-.55,.7]],.2,0,.14,0,tt,{ry:-Math.PI/2}),e.bar([-.28,.84,.24],[.28,.84,.24],.024,Fe,8,!0),e.bar([-.26,.47,.14],[.26,.47,.14],.024,Fe,8,!0)},seesaw(e){for(const a of[-1,1])e.bar([a*.26,0,0],[a*.07,.62,0],.05,ae,9);e.bar([-.18,.62,0],[.18,.62,0],.065,ae,10,!0);const t=a=>.66+a*.1;e.beam([0,t(-1.6),-1.6],[0,t(1.6),1.6],.12,.1,ge);for(const a of[-1,1])e.plate(xt(.34,.36,.09),.06,0,t(a*1.44)+.08,a*1.44,tt,{rx:-Math.PI/2}),e.tube([[-.2,t(a*1.16)+.02,a*1.14],[-.2,t(a*1.16)+.34,a*1.14],[.2,t(a*1.16)+.34,a*1.14],[.2,t(a*1.16)+.02,a*1.14]],.024,Fe,{n:7,steps:14}),e.bar([0,t(a*1.5)-.05,a*1.5],[0,t(a*1.5)-.24,a*1.5],.07,uo,8,!0)},balanceBeam(e){for(const t of[-1.15,0,1.15])e.post(0,0,t,.28,.0635,ae,9);e.tube([[-.12,.32,-1.3],[.16,.32,-.5],[-.16,.32,.5],[.12,.32,1.3]],.085,ge,{n:8,steps:20})},boulder(e){const t=new Zo(1,2),a=t.attributes.position;for(let i=0;i<a.count;i++){const c=a.getX(i),l=a.getY(i),f=a.getZ(i),d=1+.13*Math.sin(c*3.1+l*2.3)+.1*Math.sin(f*4.2-l*3.7)+.06*Math.sin(c*7.1+f*6.3);a.setXYZ(i,c*d*.95,Math.max(-.1,l*d*.72+.42),f*d*.78)}const o=t.attributes.normal;t.deleteAttribute("normal"),t.computeVertexNormals();const s=t.attributes.normal,r=new V,n=new V;for(let i=0;i<a.count;i++)r.fromBufferAttribute(o,i).multiplyScalar(.68).addScaledVector(n.fromBufferAttribute(s,i),.32).normalize(),s.setXYZ(i,r.x,r.y,r.z);e.add(t,{c:"#8d867a",m:wt});for(const i of[[.5,.55,.66],[.1,.85,.72],[-.35,.5,.74],[-.75,.75,.35],[.82,.8,.12]]){const c=new V(...i),l=new V;let f=1/0;for(let d=0;d<a.count;d+=3){r.fromBufferAttribute(a,d).add(n.fromBufferAttribute(a,d+1)).add(n.fromBufferAttribute(a,d+2)).multiplyScalar(1/3);const h=r.distanceToSquared(c);h<f&&(f=h,l.copy(r))}e.add(e.place(new Zo(.09,0),l.x,l.y,l.z),ge)}},sandbox(e){for(const t of[-1,1])e.box(1.06,.3,.07,0,.13,t*.5,Po),e.box(.07,.3,1,t*.5,.13,0,Po);e.box(1.1,.03,.12,0,.29,.49,Po).box(1.1,.03,.12,0,.29,-.49,Po).box(.12,.03,1,.49,.288,0,Po).box(.12,.03,1,-.49,.288,0,Po),e.box(.96,.02,.96,0,.16,0,Qh)},playHouse(e){for(const a of[-.8,.8])for(const o of[-.64,.64])e.post(a,0,o,1.5,.0635,ae,9);Mn(e,1.5,.82,0,.5,-.64,Ut,{holes:[zo(-.35,.06,.18,14),zr(xt(.36,.36,.05),.35,.06)]});for(const a of[-1,1])e.plate(xt(1.18,.82,.06,2),.045,a*.8,.5,0,Ut,{ry:Math.PI/2,holes:[zo(0,.08,.2,14)]});e.plate(xt(1.5,.34,.05,2),.05,0,.68,.6,ge,{rx:-Math.PI/2}),((a,o)=>e.sheet([[[a,1.42,-.88],[o,2.08,-.88]],[[a,1.42,0],[o,2.06,0]],[[a,1.42,.88],[o,2.08,.88]]],.05,Sa))(1.04,0),e.sheet([[[0,2.08,-.88],[-1.04,1.42,-.88]],[[0,2.06,0],[-1.04,1.42,0]],[[0,2.08,.88],[-1.04,1.42,.88]]],.05,Sa),e.bar([0,2.09,-.9],[0,2.09,.9],.045,ge,8,!0),e.plate([[-.8,1.5],[.8,1.5],[0,2.02]],.04,0,0,-.62,Ut,{holes:[zo(0,1.68,.11,12)]})},music(e){for(const t of[-1,1])e.post(t*.62,0,0,1.35,.055,ae,9);e.bar([-.62,1.3,0],[.62,1.3,0],.04,ae,8,!0),e.bar([-.62,.45,0],[.62,.45,0],.03,ae,8);for(let t=0;t<7;t++)e.bar([-.48+t*.16,1.24,0],[-.48+t*.16,1.1-.07*t,0],.045,[ge,tt,Sa][t%3],9,!0)},shadeSail(e){const s=[];for(const[r,n,i]of[[-3,-3,3.7],[3,-3,3],[3,3,3.7],[-3,3,3]])e.bar([r*1.06,0,n*1.06],[r,i+.1,n],.1,ae,11,!0),e.post(r*1.06,0,n*1.06,.12,.2,ai,12);for(let r=0;r<=10;r++){const n=[],i=r/10;for(let c=0;c<=10;c++){const l=1-c/10,f=.42*(4*l*(1-l))*((i-.5)*2)**2*Math.sign(.5-i),d=.42*(4*i*(1-i))*((l-.5)*2)**2*Math.sign(.5-l),h=(1-l)*(1-i)*3.7+l*(1-i)*3+l*i*3.7+(1-l)*i*3;n.push([-3+6*l+d,h-.16*Math.sin(l*Math.PI)*Math.sin(i*Math.PI),-3+6*i+f])}s.push(n)}e.sheet(s,.014,{s:4,m:we})},ruleSign(e){for(const t of[-1,1])e.post(t*.46,0,0,1.8,.0635,ae,9),e.add(e.place(ys(.07),t*.46,1.8,0),ge);e.plate(xt(.98,.78,.06,2),.04,0,1.32,0,Ut),e.plate(xt(.84,.52,.03,1),.048,0,1.25,0,{c:"#ece8dc",m:he}),e.box(.74,.08,.049,0,1.6,0,ge);for(let t=0;t<5;t++)e.box(.64-t%2*.12,.018,.052,-.04+t%2*-.05,1.44-t*.085,0,{c:"#4b5358",m:he})},ramp(e){e.plate([[-.9,-.02],[.9,-.02],[-.75,.17],[-.9,.17]],1.5,0,0,0,ai,{ry:-Math.PI/2});for(const t of[-1,1])e.box(.07,.12,1.7,t*.76,.1,0,{c:"#3c4044",m:he})},sprayArch(e){const t=[];for(let a=0;a<=12;a++){const o=a/12*Math.PI;t.push([Math.cos(o)*1.1,1.25+Math.sin(o)*1,0])}e.tube([[1.1,0,0],...t,[-1.1,0,0]],.075,Fe,{n:9,steps:34});for(let a=1;a<8;a++){const o=a/8*Math.PI,s=Math.cos(o)*1.04,r=1.25+Math.sin(o)*.94;e.bar([s,r,0],[s*.96,.03,.12],.006,{c:"#cfe2ea",m:Q},3)}},sprayPost(e){e.lathe([[.14,0],[.12,.1],[.08,.3],[.075,1.5],[.13,1.58],[.12,1.68],[0,1.72]],Fe,12);for(let t=0;t<6;t++){const a=t/6*Re,o=Math.cos(a),s=Math.sin(a);e.tube([[o*.12,1.62,s*.12],[o*.5,1.75,s*.5],[o*.85,1.1,s*.85],[o*1,.02,s*1]],.006,{c:"#cfe2ea",m:Q},{n:3,steps:8})}},sprayFlower(e){e.tube([[0,0,0],[.06,.9,0],[-.05,1.7,0],[.05,2.15,0]],.06,{c:"#3f8d4b",m:Q},{n:8,steps:14});for(let t=0;t<6;t++){const a=t/6*Re;e.add(e.place(new yo(.26,9,6),.05+Math.cos(a)*.34,2.22,Math.sin(a)*.34),t%2?tt:ge)}e.ball(.05,2.28,0,.2,{c:"#e9c126",m:Q},10,6,.7);for(let t=0;t<5;t++){const a=t/5*Re;e.bar([.05+Math.cos(a)*.3,2.1,Math.sin(a)*.3],[.05+Math.cos(a)*.42,.02,Math.sin(a)*.42],.006,{c:"#cfe2ea",m:Q},3)}},sprayBucket(e){e.post(-.9,0,0,3.6,.1,ae,11),e.tube([[-.9,3.4,0],[-.6,3.7,0],[0,3.75,0],[.5,3.6,0]],.07,Fe,{n:8,steps:12}),e.lathe([[0,2.5],[.36,2.5],[.5,3.1],[.52,3.14],[.47,3.14],[.36,2.62],[0,2.6]],tt,18,.35,0,0),e.torus(.35,3.12,0,.51,.03,ge,{n:5,m:22});for(const t of[-1,1])e.bar([.35,3.1,t*.5],[.35,3.62,t*.12],.02,Pt,6)}};function E0(e,t){e.bar([-1.7,2.45,0],[1.7,2.45,0],.06,ae,11,!0);for(const s of[-1,1]){for(const r of[-1,1])e.bar([s*1.7,2.45,0],[s*(1.7+.02),0,r*1.08],.052,ae,9),e.post(s*(1.7+.02),0,r*1.08,.05,.11,ai,9);e.ball(s*1.7,2.45,0,.1,ge,10,7)}for(const[s,r]of[[-.8,.1],[.8,-.06]]){const n=t?.2:.25;for(const i of[-1,1]){e.post(s+i*n,2.45-.14,0,.1,.03,Pt,7);const c=13;for(let l=0;l<c;l++){const f=l/c,d=(l+1.04)/c,h=u=>[s+i*(n+(t?.02:-.01)*u),2.45-.13-(2.45-.13-.66)*u,r*u];e.bar(h(f),h(d),l%2?.015:.011,z1,4)}e.bar([s+i*n,.7,r],[s+i*n,.6,r],.02,{c:"#17181a",m:Q},6)}if(t){const i=(c,l,f,d=0,h=Re)=>Array.from({length:f+1},(u,p)=>{const g=d-p/f*h;return[s+Math.cos(g)*l,c,r+Math.sin(g)*l*.86]});e.sheet([i(.83,.21,16),i(.81,.225,16),i(.71,.217,16)],.018,uo),e.sheet([i(.72,.217,12,.45,Math.PI+.9),i(.55,.198,12,.45,Math.PI+.9),i(.48,.175,12,.45,Math.PI+.9)],.018,uo),e.plate(xt(.36,.3,.13,3),.035,s,.485,r,uo,{rx:-Math.PI/2}),e.beam([s,.48,r+.13],[s,.74,r+.18],.06,.024,uo);for(const c of[-1,1])e.bar([s+c*.21,.76,r],[s+c*.23,.76,r],.024,Pt,7,!0)}else{const i=[];for(let c=0;c<=6;c++){const l=c/6*2-1;i.push([[s+l*.25,.61-.11*(1-l*l),r-.085],[s+l*.25,.6-.11*(1-l*l),r],[s+l*.25,.61-.11*(1-l*l),r+.085]])}e.sheet(i,.026,uo)}}}function pr(e,t,a=[[0,te],[.22,te-.01],[.38,te-.1],[.8,.94],[1.3,.62],[1.8,.34],[2.06,.265],[2.45,.24]]){const s=a.map(([r,n],i)=>{const c=i===0?.17:i===a.length-1?.1:.23;return[[t+.24+.055,n+c-.02,r],[t+.24+.04,n+c,r],[t+.24+.005,n+c*.6,r],[t+.24-.06,n,r],[t-.24+.06,n,r],[t-.24-.005,n+c*.6,r],[t-.24-.04,n+c,r],[t-.24-.055,n+c-.02,r]]});e.sheet(s,.035,tt,{ends:!0});for(const r of[1,6])e.tube(s.map(n=>n[r]),.03,tt,{n:6,steps:16});for(const r of[-1,1])e.post(t+r*.17,0,2.2,.25,.045,ae,8),e.bar([t+r*.22,a[4][1]-.02,a[4][0]],[t+r*.22,0,a[4][0]+.06],.036,ae,7)}function gr(e,t,a){const o=xt(a+.34,1,.16),s=zr(xt(a-.02,.74,.2),0,-.13);e.plate(zr(o,t,te+.52),.05,0,0,.02,Ut,{holes:[zr(s,t,te+.52)]}),e.tube([[t-a/2-.06,te+.78,.1],[t-a/2+.02,te+.86,.16],[t+a/2-.02,te+.86,.16],[t+a/2+.06,te+.78,.1]],.026,Fe,{n:6,steps:10})}function ys(e){return new yo(e,10,3,0,Re,0,Math.PI/2)}const jh={slideBanked:220,climbRungs:180,posts:240,deck:240,rail:140,panel:180,beadPanel:170,panelTicTacToe:170,arch:130,roofPeak:260,roofBarrel:260,roofLeaf:260,slideStraight:220,slideDouble:220,slideWave:220,slideSpiral:220,slideTube:220,stairs:180,climbWall:190,climbNet:140,climbArch:150,podSteps:140,firePole:130,bridge:180,tunnel:200,monkeyBars:190,swingBay:220,swingToddler:220,basketSwing:200,dome:200,netTower:240,spinner:160,springRider:120,seesaw:140,balanceBeam:120,boulder:200,sandbox:160,playHouse:200,music:140,shadeSail:340,ruleSign:140,ramp:120,sprayArch:200,sprayPost:160,sprayFlower:200,sprayBucket:240},qh=new Set(["arch","ruleSign","ramp"]);function Yh(e){const t={};for(const[a,o]of Object.entries(Vh)){const s=new Yt;o(s),t["play."+a]=e(s.build(),jh[a],!qh.has(a))}return t}const Sn={c:"#e8e8e4",m:Q},B0={c:"#d2541c",m:K};function L1(e,t=!1){const a=t?.65:.915,o=t?.43:.535,s=t?3.36:3.425,r=t?.029:.048;e.box(a*2,o*2,.03,0,s,0,Sn);const n=[];for(const[l,f,d]of[[a-.006,s-o+.006,s+o-.006],[.305,3.05,3.505]])for(const[h,u,p,g]of[[-l,f,l,f+r],[-l,d-r,l,d],[-l,f+r,-l+r,d-r],[l-r,f+r,l,d-r]])n.push([[h,u,.018],[p,u,.018],[p,g,.018],[h,g,.018]]);e.faces(n,t?{s:3,m:Q}:{c:"#b0302a",m:Q}),e.torus(0,3.05,.38,.2286,.014,B0,{n:5,m:t?16:20}),e.box(.16,.1,.17,0,3.025,.09,B0);const i=t?8:10,c=(l,f,d)=>{const h=l*Math.PI*2/i;return[Math.cos(h)*d,f,.38+Math.sin(h)*d]};for(let l=0;l<i;l++){const f=c(l+.5,2.83,.147);for(const d of[l,l+1])e.bar(c(d,3.04,.226),f,.005,Sn,3),e.bar(f,c(d,2.635,.127),.005,Sn,3)}}const At={s:1,m:K},Le={c:"#a5abae",m:K},ro={c:"#25282b",m:K},et={c:"#e8e8e4",m:Q},Dn={c:"#d2541c",m:K},no={c:"#b9bec1",m:K},As={c:"#1f3a2c",m:K},Da={c:"#a29d93",m:wt},Kh={c:"#a98a64",m:wt},Ms={c:"#e0b01c",m:K},Ss={c:"#7d6146",m:ut},Xh={netPost(e){e.post(0,0,0,1.07,.045,As,9),e.ball(0,1.07,0,.047,As,8,5),e.box(.09,.14,.07,0,.62,.05,ro)},netPostTall(e){e.post(0,0,0,2.5,.05,At,9),e.ball(0,2.5,0,.052,At,8,5),e.post(0,0,0,1.7,.09,{c:"#26456b",m:we},10)},netBand(e){e.box(1,.065,.012,0,0,0,et)},centreStrap(e){e.box(.05,.9,.014,0,.45,0,et)},hoop(e){e.tube([[0,0,-1.25],[0,2.1,-1.25],[0,2.9,-1.1],[0,3.2,-.5],[0,3.2,-.025]],.07,At,{n:9,steps:14});for(const t of[-1,1])e.bar([0,2.75,-1.14],[t*.46,3.5,-.015],.03,At,6);e.box(.23,.38,.045,0,3.2,-.035,At),L1(e)},soccerGoal(e){for(const s of[-1,1])e.post(s*3.66,0,0,2.44+.06,.06,et,9),e.bar([s*3.66,2.44,0],[s*3.66,2.44,-.9],.03,et,6),e.bar([s*3.66,2.44,-.9],[s*3.66,.03,-2],.03,et,6),e.bar([s*3.66,.03,0],[s*3.66,.03,-2],.03,et,6);e.bar([-3.66,2.44,0],[3.66,2.44,0],.06,et,9),e.bar([-3.66,.03,-2],[3.66,.03,-2],.03,et,6)},footballGoal(e){e.tube([[0,0,-1.9],[0,1.7,-1.9],[0,2.6,-1.6],[0,3,-.8],[0,3.05,0]],.09,Ms,{n:9,steps:16}),e.bar([-3.55,3.05,0],[3.55,3.05,0],.07,Ms,9,!0);for(const t of[-1,1])e.post(t*3.55,3,0,6.1,.05,Ms,8);e.post(0,0,-1.9,1.8,.26,{c:"#2a4a7a",m:we},12)},lacrosseGoal(e){for(const a of[-1,1])e.post(a*.915,0,0,1.83,.025,Dn,7),e.bar([a*.915,1.83,0],[0,.03,-2.1],.012,et,5),e.bar([a*.915,.03,0],[0,.03,-2.1],.02,Dn,6);e.bar([-.915,1.83,0],[.915,1.83,0],.025,Dn,7,!0)},hockeyGoal(e){const o={c:"#b3211f",m:K};for(const s of[-1,1])e.post(s*.915,0,0,1.22,.03,o,8),e.tube([[s*.915,1.22,0],[s*.915*.9,1.22-.02,-.5],[s*.915*.8,.03,-1.05]],.018,et,{n:5,steps:6}),e.tube([[s*.915,.03,0],[s*.915,.03,-.7],[s*.915*.55,.03,-1.1],[0,.03,-1.12]],.025,o,{n:6,steps:8});e.bar([-.915,1.22,0],[.915,1.22,0],.03,o,8,!0),e.bar([-.915*.9,1.22-.02,-.5],[.915*.9,1.22-.02,-.5],.018,et,5)},teamBench(e){e.box(4.5,.045,.28,0,.46,0,no),e.box(4.5,.22,.04,0,.78,-.2,no);for(const t of[-2,-.67,.67,2])e.bar([t,0,.12],[t,.46,.02],.025,Le,6),e.bar([t,0,-.2],[t,.9,-.22],.025,Le,6),e.bar([t,.44,-.2],[t,.44,.13],.02,Le,5)},dugout(e){e.box(7,.1,2.3,0,.03,0,Da);for(const a of[-3.5,0,3.5])e.post(a,0,-1.05,2.35,.04,At,8),e.post(a,0,1.05,2.6,.04,At,8),e.bar([a,2.35,-1.05],[a,2.6,1.05],.03,At,6);e.add(e.place(new Js(7.5,.06,2.75),0,2.53,0,-.118),{s:4,m:K}),e.box(7.5,.18,.05,0,2.68,1.36,{s:4,m:K}),e.box(6.8,.05,.32,0,.5,-.75,no),e.box(6.8,.24,.04,0,.82,-.98,no);for(const a of[-3.1,-1,1,3.1])e.box(.06,.48,.3,a,.26,-.75,Le);e.box(7,.95,.05,0,.55,-1.09,{s:1,m:K});for(const a of[-1,1])e.box(.05,.95,2.1,a*3.5,.55,0,{s:1,m:K}),e.bar([a*3.5,1.6,-1.05],[a*3.5,1.6,1.05],.02,At,5);e.bar([-3.5,1.15,1.05],[-.7,1.15,1.05],.025,At,6),e.bar([.7,1.15,1.05],[3.5,1.15,1.05],.025,At,6)},bleacher(e){for(let t=0;t<5;t++){const a=.42+t*.3,o=-t*.62;e.box(4.5,.05,.25,0,a,o,no),t&&e.box(4.5,.045,.28,0,a-.3,o+.32,no)}for(const t of[-2,0,2])e.bar([t,.04,.2],[t,.04,-2.75],.03,Le,5),e.bar([t,.06,.1],[t,1.6,-2.6],.03,Le,5),e.bar([t,.04,-2.6],[t,2.55,-2.75],.03,Le,5),e.bar([t,.04,-1.3],[t,1.02,-1.3],.025,Le,5),e.bar([t,.04,-2.4],[t,1,-1.25],.02,Le,4);for(const t of[1.95,2.25,2.55])e.bar([-2.25,t,-2.72],[2.25,t,-2.72],.022,Le,5);for(const t of[-1,1])e.bar([t*2.25,2.55,-2.72],[t*2.25,1.5,-.9],.022,Le,5),e.bar([t*2.25,1.5,-.9],[t*2.25,.6,-.9],.022,Le,5)},base(e){e.box(.38,.07,.38,0,.035,0,{c:"#f0efe9",m:we})},mound(e){e.lathe([[2.75,-.05],[2.6,.015],[1.9,.08],[1.1,.17],[.5,.245],[0,.25]],Kh,22),e.box(.61,.03,.15,0,.262,0,{c:"#f0efe9",m:Q})},foulPole(e){e.post(0,0,0,6.1,.06,Ms,8),e.box(.45,3.4,.02,.24,4.2,0,Ms)},scoreboard(e){for(const i of[-2.2,2.2])e.box(.2,4.6,.2,i,2.3,-.12,At);e.box(5.6,2.3,.22,0,3.9,0,{s:4,m:he});const t={G:[7,4,5,5,7],U:[5,5,5,5,7],E:[7,4,7,4,7],S:[7,4,7,1,7],T:[7,2,2,2,2],H:[5,5,7,5,5],O:[7,5,5,5,7],M:[5,7,7,5,5],R:[7,5,7,6,5],1:[2,6,2,2,7],2:[7,1,7,4,7],3:[7,1,7,1,7],4:[5,5,7,1,1],5:[7,4,7,1,7],6:[7,4,7,5,7],7:[7,1,2,2,2],8:[7,5,7,5,7],9:[7,5,7,1,7]},a=[],o=[],s=[],r=(i,c,l,f,d)=>[[i-l/2,c-f/2,d],[i+l/2,c-f/2,d],[i+l/2,c+f/2,d],[i-l/2,c+f/2,d]],n=(i,c,l,f)=>{for(let d=0;d<i.length;d++)t[i[d]].forEach((h,u)=>{const p=c+(d-(i.length-1)/2)*4*f,g=l+(2-u)*f;if(h===7)a.push(r(p,g,3*f,f,.119));else for(let v=0;v<3;v++)h&4>>v&&a.push(r(p+(v-1)*f,g,f,f,.119))})};e.box(5.36,1.94,.03,0,3.9,.1,{c:"#1d3038",m:he}),n("GUEST",-2.16,4.1,.044),n("HOME",-2.16,3.42,.044);for(let i=0;i<12;i++){const c=-1.48+i*.35+(i>=9?.17:0);n("123456789RHE"[i],c,4.63,.048);for(const l of[4.1,3.42]){o.push(r(c,l,.314,.51,.12));for(const f of[-.18,0,.18])s.push(r(c,l+f,.15,.033,.124));for(const f of[-1,1])for(const d of[-1,1])s.push(r(c+f*.09,l+d*.09,.033,.134,.124))}}e.faces(a,et).faces(o,{c:"#101315",m:Q}).faces(s,{c:"#482c21",m:he});for(const i of[3.06,4.39,4.8])e.box(5.32,.025,.075,0,i,.142,no)},umpireChair(e){for(const t of[-.4,.4])for(const a of[-.55,.45])e.bar([t,0,a],[t*.6,1.85,a*.35],.028,As,6);for(const t of[.4,.8,1.2,1.6])e.bar([-.36+t*.06,t,.45-t*.15],[.36-t*.06,t,.45-t*.15],.02,As,5);e.box(.55,.05,.45,0,1.88,-.05,et),e.box(.55,.5,.04,0,2.16,-.27,et),e.box(.6,.04,.4,0,1.7,.12,As)},gate(e){for(const[t,a]of[[[0,.1,0],[0,1.9,0]],[[0,1.9,0],[1.12,1.9,0]],[[1.12,1.9,0],[1.12,.1,0]],[[1.12,.1,0],[0,.1,0]]])e.bar(t,a,.022,At,6,!0);e.bar([0,1.05,0],[1.12,1.05,0],.018,At,6),e.box(.05,.14,.06,1.08,1.1,0,ro)},flag(e){e.post(0,0,0,2.15,.012,{c:"#e9e6da",m:Q},6);const t=[];for(let a=0;a<=4;a++){const o=a/4;t.push([[o*.5,2.1-o*.05,Math.sin(o*5)*.05],[o*.5,1.78+o*.04,Math.sin(o*5+.4)*.05]])}e.sheet(t,.004,{s:6,m:Vi}),e.disc(0,.012,0,.055,{c:"#101010",m:he},12)},cornerFlag(e){e.post(0,0,0,1.5,.014,{c:"#e6c32a",m:Q},7);const t=[];for(let a=0;a<=3;a++){const o=a/3;t.push([[o*.36,1.49-o*.02,Math.sin(o*4)*.035],[o*.34,1.2+o*.03,Math.sin(o*4+.5)*.035]])}e.sheet(t,.004,{s:3,m:Vi})},pylon(e){e.box(.1,.46,.1,0,.23,0,{c:"#e2571c",m:Q})},rugbyGoal(e){for(const t of[-1,1])e.post(t*2.8,0,0,7.5,.055,et,9),e.post(t*2.8,0,0,1.8,.2,{c:"#24508a",m:we},12);e.bar([-2.8,3,0],[2.8,3,0],.05,et,9)},wicket(e){for(const t of[-.1,0,.1])e.post(t,0,0,.71,.018,Ss,7);e.box(.24,.02,.025,0,.72,0,Ss)},pitchScreen(e){for(const[t,a]of[[[-1,0,0],[-1,2.1,0]],[[-1,2.1,0],[.1,2.1,0]],[[.1,2.1,0],[.1,1.2,0]],[[.1,1.2,0],[1,1.2,0]],[[1,1.2,0],[1,0,0]],[[-1,.02,0],[1,.02,0]]])e.bar(t,a,.024,Le,7,!0);for(const t of[-1,1])e.bar([t,.02,-.5],[t,.02,.5],.024,Le,6)},stake(e){e.post(0,0,0,.38,.014,Le,7),e.box(1.1,.06,.06,0,.03,-.6,Ss)},archeryTarget(e){for(const o of[-1,1])e.bar([o*.55,0,.1],[o*.2,1.75,-.1],.03,Ss,6);e.bar([0,0,-.7],[0,1.6,-.12],.03,Ss,6);const t=-.12,a=[["#e8e6df",.61],["#1d1f22",.49],["#2f78b8",.37],["#c2302a",.25],["#e2c02c",.13]];e.box(1.3,1.3,.2,0,1.12,0,{c:"#b89a5c",m:ut},{rx:t}),a.forEach(([o,s],r)=>e.add(e.place(new Ao(s,24),0,1.12+.012*r*0,.104+r*.003,t),{c:o,m:he}))},tableTennis(e){e.box(2.74,.06,1.525,0,.73,0,{c:"#1f5a86",m:Q}),e.box(2.74,.064,.02,0,.732,0,et);for(const t of[-1,1])e.box(.03,.066,1.525,t*1.355,.731,0,et),e.box(2.74,.066,.02,0,.731,t*.752,et),e.box(.16,.7,1.1,t*.85,.35,0,Da);e.box(.02,.15,1.6,0,.83,0,{c:"#70767a",m:K})},lightPole(e){e.post(0,0,0,1.1,.34,Da,12,.32),e.post(0,1,0,17,.2,Le,10,.11);for(const t of[17.2,18]){e.box(3.4,.12,.12,0,t,0,Le);for(const a of[-1.4,-.47,.47,1.4])e.box(.56,.46,.3,a,t+.06,.2,ro,{rx:.42}),e.add(e.place(new qt(.48,.38),a,t,.37,.42),{c:"#f4f0e2",m:ua})}e.box(.5,.8,.3,0,2.2,-.3,ro)},courtLight(e){e.post(0,0,0,.6,.22,Da,10),e.post(0,.5,0,6.6,.09,ro,9,.06),e.bar([0,7,0],[0,7.15,1.1],.04,ro,6),e.box(.62,.12,.5,0,7.12,1.25,ro),e.add(e.place(new qt(.54,.42),0,7.055,1.25,Math.PI/2),{c:"#f4f0e2",m:ua})},skateQuarter(e){const t=[];for(let a=0;a<=7;a++){const o=a/7*1.2,s=1.95;t.push([[1.8,s-Math.cos(o)*s,1.82-Math.sin(o)*s],[-1.8,s-Math.cos(o)*s,1.82-Math.sin(o)*s]])}e.sheet(t.reverse(),.03,Da),e.box(3.6,.06,.9,0,1.22,-.45,Da),e.bar([-1.8,1.25,0],[1.8,1.25,0],.03,Le,7,!0),e.box(3.6,1.2,.06,0,.6,-.9,Da);for(const a of[-1,1])e.plate([[-.9,0],[1.82,0],[1.2,.1],[.6,.42],[.2,.85],[0,1.22],[-.9,1.22]],.05,a*1.8,0,0,Da,{ry:-Math.PI/2}),e.bar([a*1.75,1.25,-.88],[a*1.75,2.2,-.88],.02,Le,5);e.bar([-1.75,2.2,-.88],[1.75,2.2,-.88],.02,Le,5)},skateBox(e){e.box(3.2,.42,1.1,0,.21,0,Da);for(const t of[-1,1])e.bar([-1.6,.42,t*.55],[1.6,.42,t*.55],.028,Le,6,!0)},skateRail(e){e.bar([-1.6,.42,0],[1.6,.42,0],.03,Le,8,!0);for(const t of[-1.3,1.3])e.bar([t,0,0],[t,.42,0],.025,Le,6),e.box(.2,.01,.2,t,.006,0,Le)}},Zh={netPost:150,netPostTall:180,netBand:170,centreStrap:90,hoop:230,soccerGoal:280,footballGoal:420,lacrosseGoal:200,hockeyGoal:230,teamBench:170,dugout:320,bleacher:280,base:110,mound:160,foulPole:320,scoreboard:420,umpireChair:150,gate:110,flag:220,cornerFlag:140,pylon:120,rugbyGoal:420,wicket:100,pitchScreen:140,stake:80,archeryTarget:170,tableTennis:150,lightPole:700,courtLight:340,skateQuarter:240,skateBox:170,skateRail:130},Jh=new Set(["netBand","centreStrap","base","mound","pylon","stake","gate"]),_h={net(e){e([[-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0]],[[0,0],[1,0],[1,1],[0,1]])},soccerNet(e){e([[-3.66,.02,-2],[3.66,.02,-2],[3.66,2.44,-.9],[-3.66,2.44,-.9]],[[0,0],[7.3,0],[7.3,2.7],[0,2.7]]),e([[-3.66,2.44,-.9],[3.66,2.44,-.9],[3.66,2.44,0],[-3.66,2.44,0]],[[0,0],[7.3,0],[7.3,.9],[0,.9]]);for(const o of[-1,1])e([[o*3.66,0,0],[o*3.66,0,-2],[o*3.66,2.44,-.9],[o*3.66,2.44,0]],[[0,0],[2,0],[.9,2.44],[0,2.44]])},hockeyNet(e){e([[-.9*.9,.02,-1.08],[.9*.9,.02,-1.08],[.9*.9,1.2,-.5],[-.9*.9,1.2,-.5]],[[0,0],[1.6,0],[1.6,1.3],[0,1.3]]),e([[-.9*.9,1.2,-.5],[.9*.9,1.2,-.5],[.9,1.2,0],[-.9,1.2,0]],[[0,0],[1.6,0],[1.8,.5],[0,.5]]);for(const o of[-1,1])e([[o*.9,.02,0],[o*.9*.9,.02,-1.08],[o*.9*.9,1.2,-.5],[o*.9,1.2,0]],[[0,0],[1.1,0],[.5,1.2],[0,1.2]])},lacrosseNet(e){for(const a of[-1,1])e([[a*.915,0,0],[0,0,-2.1],[0,.01,-2.1],[a*.915,1.83,0]],[[0,0],[2.2,0],[2.2,.01],[0,1.83]]);e([[-.915,1.83,0],[.915,1.83,0],[0,.02,-2.1],[0,.02,-2.1]],[[0,0],[1.8,0],[.9,2.7],[.9,2.7]])},dugoutNet(e){for(const[a,o]of[[-3.5,-.7],[.7,3.5]])e([[a,1.15,1.05],[o,1.15,1.05],[o,2.55,1.05],[a,2.55,1.05]],[[0,0],[2.8,0],[2.8,1.4],[0,1.4]]);for(const a of[-1,1])e([[a*3.5,1,-1.05],[a*3.5,1,1.05],[a*3.5,2.55,1.05],[a*3.5,2.35,-1.05]],[[0,0],[2.1,0],[2.1,1.5],[0,1.3]]);for(const[a,o]of[[-3.5,-.7],[.7,3.5]])e([[a,.1,1.05],[o,.1,1.05],[o,1.15,1.05],[a,1.15,1.05]],[[0,0],[2.8,0],[2.8,1.05],[0,1.05]])},gateNet(e){e([[.02,.1,0],[1.1,.1,0],[1.1,1.9,0],[.02,1.9,0]],[[0,0],[1.08,0],[1.08,1.8],[0,1.8]])}},$h={net:260,soccerNet:230,lacrosseNet:150,hockeyNet:180,dugoutNet:220,gateNet:100};function eu(e){const t=[],a=[],o=[],s=[];e((n,i)=>{const c=new V(...n[0]),l=new V(...n[1]),f=new V(...n[3]),d=new V().crossVectors(l.sub(c),f.sub(c)).normalize(),h=t.length/3;n.forEach((u,p)=>{t.push(...u),a.push(d.x,d.y,d.z),o.push(...i[p])}),s.push(h,h+1,h+2,h,h+2,h+3)});const r=new ze;return r.setAttribute("position",new be(t,3)),r.setAttribute("normal",new be(a,3)),r.setAttribute("uv",new be(o,2)),r.setAttribute("color",new be(new Float32Array(t.length).fill(1),3)),r.setIndex(s),r.computeBoundingSphere(),r}function tu(e,t){const a={};for(const[o,s]of Object.entries(Xh)){const r=new Yt;s(r),a["sport."+o]=e(r.build(),Zh[o],!Jh.has(o))}for(const[o,s]of Object.entries(_h))a["sport."+o]=t(eu(s),$h[o]);return a}const Ze={s:1,m:K},ca={c:"#8a6a49",m:ut},R0={c:"#a5abae",m:K},Fo={c:"#222528",m:K},vr={c:"#a8a298",m:wt},Xt={c:"#c9cfd2",m:K},Ca={c:"#eceae4",m:Q},k0={c:"#8a8378",m:wt},au={bench(e){for(const t of[-.16,-.02,.12])e.box(1.8,.04,.12,0,.45,t,ca);for(const[t,a]of[[.62,-.27],[.76,-.3],[.9,-.33]])e.box(1.8,.11,.035,0,t,a,ca,{rx:-.2});for(const t of[-.72,.72])e.bar([t,0,.16],[t,.44,.14],.026,Ze,6),e.bar([t,0,-.24],[t,.96,-.35],.026,Ze,6),e.bar([t,.42,-.26],[t,.42,.16],.022,Ze,6),e.tube([[t,.44,.14],[t,.66,.17],[t,.68,-.05],[t,.66,-.29]],.018,Ze,{n:5,steps:8})},picnicTable(e){for(let t=-2;t<=2;t++)e.box(1.85,.04,.14,0,.75,t*.15,ca);for(const t of[-1,1])for(const a of[-.07,.08])e.box(1.85,.04,.13,0,.45,t*.72+a,ca);for(const t of[-.62,.62]){for(const a of[-1,1])e.beam([t,.73,a*.18],[t,.02,a*.62],.04,.09,Ze);e.box(.05,.07,1.62,t,.41,0,Ze)}e.beam([-.62,.4,0],[0,.72,0],.04,.05,Ze),e.beam([.62,.4,0],[0,.72,0],.04,.05,Ze)},grill(e){e.post(0,0,0,.82,.05,Fo,8),e.box(.5,.04,.4,0,.84,0,Fo),e.box(.5,.2,.03,0,.94,-.19,Fo),e.box(.03,.2,.4,.25,.94,0,Fo),e.box(.03,.2,.4,-.25,.94,0,Fo);for(let t=-4;t<=4;t++)e.bar([t*.052,1,-.18],[t*.052,1,.2],.007,R0,4);e.bar([.25,1,.2],[.36,1,.26],.012,R0,5)},bin(e){e.lathe([[.25,.05],[.29,.12],[.3,.82],[.27,.88]],Ze,14);for(let t=0;t<14;t++){const a=t/14*Math.PI*2;e.box(.03,.72,.012,Math.cos(a)*.302,.48,Math.sin(a)*.302,Ze,{ry:-a+Math.PI/2})}e.lathe([[.31,.86],[.31,.94],[.2,1.04],[.12,1.04]],Fo,14),e.disc(0,.9,0,.14,{c:"#0c0d0e",m:he},12)},shelter(e){e.box(8.2,.14,6.2,0,0,0,vr);for(const s of[-3.6,0,3.6])for(const r of[-2.6,2.6])e.box(.24,2.6,.24,s,1.3,r,ca),e.box(.5,.6,.5,s,.3,r,k0);for(const s of[-2.6,2.6])e.box(8.2,.26,.2,0,2.7,s,ca);const t=2.78,a=4.35,o=3.5;for(const s of[-1,1])e.sheet([[[s*4.5,t-.15,s*o],[-s*4.5,t-.15,s*o]],[[s*4.5,a,0],[-s*4.5,a,0]]].reverse(),.09,{s:4,m:K},{inner:{s:4,m:K}});for(const s of[-3.6,0,3.6]){for(const r of[-1,1])e.beam([s,t-.12,r*2.75],[s,a-.14,0],.12,.2,ca);e.box(.12,.2,5.2,s,2.72,0,ca),e.beam([s,2.8,0],[s,a-.2,.001],.12,.12,ca)}for(const s of[-1,1])e.plate([[-2.9,2.86],[2.9,2.86],[0,4.18]],.04,s*4.2,0,0,ca,{ry:Math.PI/2})},canopy(e){for(const[o,s]of[[-2.1,-2.1],[2.1,-2.1],[2.1,2.1],[-2.1,2.1]])e.post(o,0,s,3.05,.06,{c:"#cfd2d3",m:K},8),e.box(.3,.02,.3,o,.01,s,{c:"#9aa0a2",m:K});for(const[o,s]of[[[-2.1,3,-2.1],[2.1,3,-2.1]],[[2.1,3,-2.1],[2.1,3,2.1]],[[2.1,3,2.1],[-2.1,3,2.1]],[[-2.1,3,2.1],[-2.1,3,-2.1]]])e.bar(o,s,.04,{c:"#cfd2d3",m:K},6);const t=[0,4.05,0],a=[[-2.3,2.98,-2.3],[2.3,2.98,-2.3],[2.3,2.98,2.3],[-2.3,2.98,2.3]];for(let o=0;o<4;o++)e.sheet([[a[o],a[(o+1)%4]],[t,t]],.012,{s:4,m:we});e.box(.5,.25,.5,0,4.05,0,{s:4,m:we})},parkSign(e){for(const t of[-1,1])e.box(.42,1.35,.42,t*1.25,.67,0,k0),e.box(.5,.08,.5,t*1.25,1.38,0,vr);e.box(2.2,.85,.12,0,.86,0,{c:"#6b4d33",m:ut}),e.box(2,.66,.14,0,.86,0,{s:1,m:he});for(const[t,a]of[[1.4,.99],[1,.83]])e.box(t,.09,.15,0,a,0,{c:"#e6dcc0",m:he});e.box(.5,.05,.15,0,.68,0,{c:"#e6dcc0",m:he})},bikeRack(e){for(let t=-2;t<=2;t++)e.tube([[t*.62,0,-.02],[t*.62,.72,0],[t*.62+.14,.84,0],[t*.62+.28,.72,0],[t*.62+.28,0,.02]],.025,Ze,{n:5,steps:10})},fountain(e){e.box(.3,.86,.3,0,.43,0,Ze),e.lathe([[.06,.86],[.2,.88],[.22,.95],[.18,.94],[.02,.9]],Xt,12),e.bar([0,.92,-.1],[0,.99,-.02],.012,Xt,5)},lounger(e){for(const a of[-1,1]){e.bar([a*.28,.3,-.95],[a*.28,.3,.95],.02,Ze,6);for(const o of[-.75,.8])e.bar([a*.28,0,o],[a*.28,.3,o],.02,Ze,6)}const t=[];for(let a=0;a<15;a++){const o=a>=9,s=o?.36+(a-9)*.085:.315,r=o?-.42-(a-9)*.09:-.28+a*.14,n=(i,c)=>[i,s+(o?.036*c:0)-(i===0?.018:0),r-(o?.04:.059)*c];for(const i of[-.28,0]){const c=[n(i,-1),n(i+.28,-1),n(i+.28,1),n(i,1)];t.push(c,c.slice().reverse())}}e.faces(t,{s:5,m:we});for(const a of[-.28,.28])e.bar([a,.31,-.36],[a,.86,-.95],.018,Ze,5),e.bar([a,.3,-.9],[a,.635,-.71],.014,Ze,5);e.bar([-.28,.86,-.95],[.28,.86,-.95],.018,Ze,5)},umbrella(e){e.lathe([[0,.1],[.26,.08],[.28,0]].reverse(),vr,12),e.bar([0,.05,0],[0,2.64,0],.024,Ca,7);const t=8,a=1.45;for(let o=0;o<t;o++){const s=o/t*Math.PI*2,r=(o+1)/t*Math.PI*2,n=(s+r)/2,i=a*.955,c={s:o%2?4:6,m:we},l=[[Math.cos(r)*a,2.12,Math.sin(r)*a],[Math.cos(n)*i,2.1,Math.sin(n)*i],[Math.cos(s)*a,2.12,Math.sin(s)*a]];e.sheet([[[0,2.62,0],[0,2.62,0],[0,2.62,0]],[[Math.cos(r)*a*.5,2.46,Math.sin(r)*a*.5],[Math.cos(n)*i*.5,2.43,Math.sin(n)*i*.5],[Math.cos(s)*a*.5,2.46,Math.sin(s)*a*.5]],l],.008,c);const f=l.map(([d,h,u],p)=>[d,h-(p===1?.13:.085),u]);e.faces([[l[0],f[0],f[1],l[1]],[l[1],f[1],f[2],l[2]]],c)}e.lathe([[.065,2.61],[0,2.71]],Ca,8)},table(e){e.lathe([[.5,.7],[.52,.72],[.5,.74],[0,.74]],{s:5,m:Q},16),e.post(0,0,0,.7,.03,Ze,6),e.lathe([[.3,0],[.28,.03],[0,.05]],Ze,12);for(let t=0;t<4;t++){const a=t/4*Math.PI*2+.4,o=Math.cos(a)*.85,s=Math.sin(a)*.85;e.box(.42,.03,.42,o,.43,s,{s:5,m:we},{ry:-a}),e.box(.04,.42,.42,o+Math.cos(a)*.21,.66,s+Math.sin(a)*.21,{s:5,m:we},{ry:-a});for(const[r,n]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.bar([o+r*.17,0,s+n*.17],[o+r*.17,.42,s+n*.17],.015,Ze,4)}},poolLadder(e){for(const t of[-1,1])e.tube([[t*.24,0,-.35],[t*.24,.55,-.3],[t*.24,.82,0],[t*.24,.6,.3],[t*.24,-.5,.32]],.022,Xt,{n:7,steps:16});for(const t of[-.15,-.4])e.box(.46,.03,.08,0,t,.32,Xt)},handRail(e){for(const t of[0])e.tube([[t,0,-.4],[t,.8,-.35],[t,.86,-.2],[t,.3,.8],[t,-.3,.9]],.022,Xt,{n:7,steps:16})},diveBoard(e){e.box(.5,.05,3.2,0,.62,.2,Ca),e.box(.46,.56,.5,0,.3,-1,vr);for(const t of[-1,1])e.bar([t*.22,0,-.2],[t*.22,.6,-.2],.03,Xt,6),e.tube([[t*.28,.6,-1.3],[t*.28,1.3,-1.2],[t*.28,1.3,-.1],[t*.28,.6,0]],.02,Xt,{n:6,steps:10})},poolSlide(e){const t=[[0,1.7,-1.1],[0,1.66,-.8],[.12,1.3,-.2],[.2,.8,.5],[.1,.48,1],[0,.42,1.4]].map(([a,o,s])=>[[a+.3,o+.22,s],[a+.26,o+.02,s],[a,o-.05,s],[a-.26,o+.02,s],[a-.3,o+.22,s]]);e.sheet(t,.02,{c:"#4f93c0",m:Q});for(const a of[-1,1])e.bar([a*.28,0,-1.7],[a*.28,1.7,-1.15],.025,Xt,6),e.bar([a*.28,0,-.7],[a*.28,1.6,-.8],.025,Xt,6),e.tube([[a*.28,1.7,-1.15],[a*.28,2.25,-1.25],[a*.28,2.2,-.75],[a*.28,1.75,-.7]],.02,Xt,{n:6,steps:10});for(let a=1;a<6;a++)e.box(.56,.03,.1,0,a*.28,-1.7+a*.092,Xt)},guardChair(e){for(const t of[-.45,.45])for(const a of[-.6,.6])e.bar([t*1.3,0,a],[t*.75,1.9,a*.5],.035,Ca,6);e.box(.75,.06,.6,0,1.9,-.02,Ca),e.box(.75,.6,.05,0,2.22,-.3,Ca);for(const t of[.45,.9,1.35])e.box(1-t*.2,.05,.1,0,t,.6-t*.15,Ca)},pile(e){e.post(0,0,0,1,.13,{c:"#5c4a3a",m:ut},9,.12)},dockBox(e){e.box(.9,.5,.5,0,.25,0,Ca),e.box(.96,.06,.56,0,.52,0,Ca)}},ou={canopy:420,bench:160,picnicTable:170,grill:120,bin:130,shelter:420,parkSign:200,bikeRack:120,fountain:100,lounger:120,umbrella:200,table:140,poolLadder:110,handRail:90,diveBoard:150,poolSlide:170,guardChair:160,pile:220,dockBox:120},su=new Set(["poolLadder","handRail"]);function ru(e){const t={};for(const[a,o]of Object.entries(au)){const s=new Yt;o(s),t["site."+a]=e(s.build(),ou[a],!su.has(a))}return t}function re(e,t,a,o,s,r,n,{rx:i=0,ry:c=0,rz:l=0}={}){return e.add(e.place(new qt(t,a),o,s,r,i,c,l),n)}const Ta={c:"#8c9296",m:K},fa={c:"#25282b",m:K},nu={c:"#ecebe6",m:Q},I0={c:"#2f5a35",m:we},mr={c:"#1a1b1d",m:he},F1={c:"#6f5238",m:ut},iu=["abcdef","bc","abged","abgcd","fgbc","afgcd","afgedc","abc","abcdefg","abcdfg"];function lu(e,t,a,o,s,r,n,i=.012){const c=r*.56,l=r*.17,f=c+l*1.3;[...String(t)].forEach((d,h,u)=>{const p=a+(h-(u.length-1)/2)*f,g=(v,m,x)=>e.box(x?c:l,x?l:r/2,i,p+v,o+m,s,n);for(const v of iu[Number(d)]??"")({a:()=>g(0,r/2-l/2,!0),d:()=>g(0,-r/2+l/2,!0),g:()=>g(0,0,!0),b:()=>g(c/2-l/2,r/4,!1),c:()=>g(c/2-l/2,-r/4,!1),f:()=>g(-c/2+l/2,r/4,!1),e:()=>g(-c/2+l/2,-r/4,!1)})[v]()})}const N1={netPole(e){e.post(0,0,0,40,.42,Ta,10,.2),e.box(1.1,.25,1.1,0,.1,0,{c:"#9c978c",m:wt}),e.bar([-.9,39.6,0],[.9,39.6,0],.07,Ta,6),e.ball(0,40.05,0,.22,Ta,8,5)},flood(e){e.bar([0,20,0],[0,20,.7],.06,fa,6);for(const t of[-.55,.55])e.box(.7,.55,.3,t,20.1,.85,fa,{rx:.5}),e.add(e.place(new qt(.6,.45),t,19.98,1,.5),{c:"#f6f2e2",m:ua})},target(e){const t={s:6,m:Q},a={c:"#bfc3bd",m:we};e.lathe([[1,0],[1,.34],[.985,.43],[.95,.46],[.915,.4]],t,40),e.lathe([[.915,.4],[.66,.29]],a,40),e.lathe([[.66,.29],[.6,.265]],t,40),e.lathe([[.6,.265],[.31,.14]],a,40),e.lathe([[.31,.14],[.27,.122]],{c:"#f1f0ea",m:Q},40),e.lathe([[.27,.122],[.09,.05]],a,32),e.lathe([[.09,.05],[.07,.03],[0,.03]],{c:"#16171a",m:he},16);for(let o=0;o<16;o++){const s=o/16*Math.PI*2,r=Math.cos(s),n=Math.sin(s);e.bar([r*.91,.405,n*.91],[r*.1,.06,n*.1],.004,{c:"#9fa39d",m:Q},3)}},balls(e){let t=7;const a=()=>(t=t*16807%2147483647,t/2147483647);for(let o=0;o<36;o++){const s=a()*6.283,r=Math.sqrt(a())*3.2;e.ball(Math.cos(s)*r,.021,Math.sin(s)*r,.021,{c:o%9?"#f2f1ea":"#e9c43a",m:Q},5,3)}},picker(e){const t={c:"#3d6b3e",m:Q};for(const a of[-.5,.5])for(const o of[-.75,.8])e.add(e.place(new mt(.24,.24,.18,12),a,.24,o,0,0,Math.PI/2),mr);e.box(1.15,.12,2.1,0,.34,0,fa),e.box(1.1,.5,.8,0,.62,.6,t),e.box(1,.14,.5,0,.74,-.25,{c:"#d9d3c4",m:we});for(const a of[-.55,.55])for(const o of[-.75,.95])e.bar([a,.4,o],[a,1.9,o*.95],.025,Ta,5);for(const a of[1.2,1.6,1.9])e.bar([-.55,a,-.75],[.55,a,-.75],.015,Ta,4),e.bar([-.55,a,.95],[.55,a,.95],.015,Ta,4),e.bar([-.55,a,-.75],[-.55,a,.95],.015,Ta,4),e.bar([.55,a,-.75],[.55,a,.95],.015,Ta,4);e.box(1.2,.04,1.8,0,1.92,.1,Ta),e.bar([0,.3,-1.05],[0,.3,-1.7],.03,fa,5);for(const a of[-1.05,0,1.05])e.add(e.place(new mt(.22,.22,.9,10),a,.22,-2.1,0,0,Math.PI/2),{c:"#b9bec0",m:K}),e.bar([a,.45,-2.1],[0,.32,-1.7],.02,fa,4)},bay(e){e.box(1.6,.03,1.6,0,.015,.6,I0),e.post(0,.03,.6,.05,.02,mr,5),e.box(.55,1.1,.45,-1.5,.55,.2,{s:5,m:Q}),e.box(.47,.36,.06,-1.5,1.27,.391,fa),re(e,.405,.282,-1.5,1.27,.426,{c:"#2c4f6e",m:ua}),re(e,.29,.15,-1.5,.43,.434,mr),e.box(1.16,.7,.055,1.4,1.55,-.93,fa),e.bar([1.4,0,-.93],[1.4,1.31,-.93],.038,fa,6),re(e,1.074,.614,1.4,1.55,-.896,{c:"#33597a",m:ua}),re(e,.33,.56,1.73,1.55,-.89,{c:"#183448",m:ua});for(const t of[1.39,1.51,1.63,1.75])re(e,.24,.027,1.73,t,-.884,{c:"#68b9ae",m:ua});e.box(2.6,.42,.85,0,.21,-2.6,{s:4,m:we}),e.box(2.6,.5,.2,0,.62,-2.95,{s:4,m:we}),e.box(1.2,.05,.6,0,.45,-1.7,F1),e.bar([0,0,-1.7],[0,.43,-1.7],.05,fa,6)},stall(e){e.box(1.5,.025,1.5,0,.0125,0,I0),e.post(0,.025,.2,.04,.018,mr,6),e.box(.4,.12,.3,-.55,.06,-.45,{c:"#2a2c2f",m:Q});for(let t=0;t<7;t++)e.ball(-.65+t%4*.07,.15,-.5+Math.floor(t/4)*.08,.021,{c:"#f2f1ea",m:Q},5,3);e.box(.05,1.05,1.3,1.5,.52,-.1,{c:"#5a6a5e",m:Q}),e.box(.08,.06,1.32,1.5,1.07,-.1,fa)}};for(const e of[50,75,100,125,150,175,200,250,300])N1[`yard${e}`]=t=>{for(const a of[-1,1])t.box(.12,1.9,.12,a*1.15,.95,0,F1);t.box(2.8,1.4,.08,0,1.95,0,nu),t.box(2.84,.12,.1,0,2.7,0,{c:"#b3271f",m:Q});for(const a of[.045,-.045])lu(t,e,0,1.9,a,.95,{c:"#151719",m:he},.014)};const cu={windmill(e){e.lathe([[.55,0],[.45,1.4],[.3,1.6],[0,1.6]],{s:5,m:ut},8),e.lathe([[.34,1.6],[0,2.05]],{s:4,m:Q},8);for(let t=0;t<4;t++){const a=t*Math.PI/2+.3;e.box(.12,.9,.03,Math.cos(a)*0,1.55+Math.sin(a)*.45,.4,{s:6,m:ut},{rx:0})}e.box(.36,.5,.05,0,.25,.5,{c:"#141516",m:he})},bridge(e){e.sheet([[[-.7,.02,-.9],[.7,.02,-.9]],[[-.7,.35,0],[.7,.35,0]],[[-.7,.02,.9],[.7,.02,.9]]],.05,{s:2,m:ut});for(const t of[-.72,.72])e.tube([[t,.3,-.9],[t,.75,0],[t,.3,.9]],.03,{s:1,m:ut},{n:5,steps:8})},rocks(e){for(const[t,a,o]of[[0,0,.5],[.55,.2,.35],[-.4,.3,.3],[.2,-.45,.28]])e.ball(t,o*.55,a,o,{c:"#8a8378",m:wt},7,5,.75)},lighthouse(e){e.lathe([[.45,0],[.32,1.6],[.36,1.65],[.36,1.7],[0,1.7]],{c:"#e8e6e0",m:Q},12);for(const t of[.4,1])e.lathe([[.43-t*.075,t],[.4-t*.075,t+.25]],{c:"#b3271f",m:Q},12);e.post(0,1.7,0,.35,.22,{c:"#f6f2e2",m:ua},10),e.lathe([[.26,2.05],[0,2.35]],{c:"#b3271f",m:Q},10)}},fu={netPole:1400,flood:600,target:420,balls:120,picker:260,bay:220,stall:180};function du(e){const t={};for(const[a,o]of Object.entries(N1)){const s=new Yt;o(s),t["range."+a]=e(s.build(),fu[a]??420,!/balls|target/.test(a))}for(const[a,o]of Object.entries(cu)){const s=new Yt;o(s),t["mini."+a]=e(s.build(),160,!0)}return t}function Bi(){const e=new Map,t=new Map,a=(s,r,n)=>(s.has(r)||s.set(r,er(n(),r)),s.get(r)),o=s=>Math.round(s/20)*20;return{make:(s,r,n=!0)=>({geometry:s,material:a(e,o(r),h1),range:o(r),castShadow:n}),makeNet:(s,r)=>({geometry:s,material:a(t,o(r),()=>u1({instanced:!0})),range:o(r),castShadow:!1})}}function hu(e=Bi()){const{make:t,makeNet:a}=e;return{...Yh(t),...tu(t,a),...ru(t),...g2(t),...du(t)}}const Zt={c:"#9a7350",m:ut},Ds={c:"#6a4d36",m:ut},No={c:"#e6e3dc",m:he},Oo={c:"#a5abae",m:K},Ot={c:"#222528",m:K},io={c:"#9aa09f",m:K},uu={c:"#5a5652",m:wt},pu={c:"#8d867b",m:wt},gu={c:"#3d2e22",m:wt},vu={c:"#48683a",m:he},mu={c:"#57a9b8",m:Q},lo={s:5,m:he},Ea={s:1,m:he},xu=(e,t,a)=>[[-e/2,0],[e/2,0],[e/2,t],[0,a],[-e/2,t]],O1={shed(e){e.plate(xu(2.4,1.9,2.65),3,0,.08,0,lo),e.box(2.4+.1,.1,3+.1,0,.05,0,Ds);for(const c of[-1,1])e.sheet([[[c*(2.4/2+.16),1.9-.03,3/2+.16],[c*(2.4/2+.16),1.9-.03,-3/2-.16]],[[0,2.65+.14,3/2+.16],[0,2.65+.14,-3/2-.16]]].map(l=>c>0?l:l.slice().reverse()),.06,uu);for(const c of[-1,1])for(const l of[-1,1])e.box(.09,1.9,.09,c*(2.4/2),.08+1.9/2,l*(3/2),Ea);const r=3/2+.015;e.box(1.34,1.72,.04,0,.96,r,Ea);const n=[],i=[];for(const c of[-1,1]){e.box(.6,1.62,.05,c*.31,.95,r+.012,lo),e.beam([c*.56,.2,r+.045],[c*.06,1.7,r+.045],.02,.07,Ea),e.box(.05,.12,.06,c*.06,.98,r+.04,Ot);for(const l of[.32,1.58]){const f=(h,u)=>[c*h,l+u,r+.043],d=[f(.39,-.012),f(.65,-.025),f(.65,.025),f(.39,.012)];i.push(c>0?d:d.reverse())}for(let l=0;l<7;l++){const f=c*1.2029999999999998,d=.35+l*.24;n.push([[f,d,c*1.45],[f,d,-c*1.45],[f,d+.012,-c*1.45],[f,d+.012,c*1.45]])}e.box(.055,.12,3+.32,c*(2.4/2+.14),1.9-.08,0,Ea),e.beam([0,2.65+.115,3/2+.16],[c*(2.4/2+.15),1.9-.05,3/2+.16],.05,.085,Ea)}e.faces(n,{c:"#4c4a46",m:he}).faces(i,Ot),e.box(.5,.42,.03,-2.4/2,1.3,.1,{c:"#39464c",m:Q},{ry:Math.PI/2}).box(.58,.5,.02,-2.4/2,1.3,.1,Ea,{ry:Math.PI/2}),e.box(.025,.45,.024,-2.4/2-.015,1.3,.1,Ea).box(.024,.024,.5,-2.4/2-.015,1.3,.1,Ea),e.box(.09,.045,.64,-2.4/2-.03,1.04,.1,Ea)},trampoline(e){e.disc(0,.88,0,1.95-.28,{c:"#121315",m:we},28),e.lathe([[1.95-.3,.88+.01],[1.95-.28,.88+.04],[1.95+.06,.88+.045],[1.95+.08,.88+.005]].reverse(),{s:3,m:we},24),e.torus(0,.88-.03,0,1.95,.028,Oo,{n:4,m:24});for(let o=0;o<4;o++){const s=o/4*Math.PI*2+.39,r=s+.62,n=i=>[Math.cos(i)*1.95,0,Math.sin(i)*1.95];e.bar([n(s)[0],.03,n(s)[2]],[n(r)[0],.03,n(r)[2]],.024,Oo,5);for(const i of[s,r])e.bar([n(i)[0],.03,n(i)[2]],[n(i)[0],.88-.03,n(i)[2]],.024,Oo,5)}for(let o=0;o<8;o++){const s=o/8*Math.PI*2+.39,r=Math.cos(s),n=Math.sin(s);e.tube([[r*(1.95+.02),.2,n*(1.95+.02)],[r*(1.95+.06),1.2,n*(1.95+.06)],[r*(1.95+.02),2.4,n*(1.95+.02)],[r*(1.95-.16),2.62,n*(1.95-.16)]],.024,{c:"#26282b",m:we},{n:4,steps:6})}e.torus(0,2.6,0,1.95-.16,.014,{c:"#26282b",m:we},{n:3,m:24})},trampolineNet:null,roundPool(e){e.lathe([[1,.03],[1,1.28]],{s:5,m:K},32),e.lathe([[1.035,1.26],[1.04,1.3],[.955,1.31],[.95,1.25]],No,32),e.lathe([[.95,1.25],[.95,1.14]],{c:"#34759b",m:Q},32),e.lathe([[1,0],[1.008,.065]],io,32),e.disc(0,1.16,0,.965,mu,32);for(let t=0;t<12;t++){const a=t/12*Math.PI*2;e.box(.035,1.28,.05,Math.cos(a)*1.012,.64,Math.sin(a)*1.012,No,{ry:-a})}},poolSteps(e){for(const t of[-1,1])e.bar([t*.28,0,-.45],[t*.28,2,-.02],.022,No,6),e.bar([t*.28,0,.4],[t*.28,2,.1],.022,No,6);for(let t=1;t<5;t++)e.box(.54,.03,.11,0,t*.27,-.45+t*.06,No),e.box(.54,.03,.11,0,t*.27,.4-t*.045,No)},playset(e){for(const a of[-.7,.7])for(const o of[-.7,.7])e.box(.1,2.5,.1,a-1.3,1.25,o,Zt);for(let a=-4;a<=4;a++)e.box(1.5,.035,.15,-1.3,1.35,a*.165,Zt);for(const a of[-.72,.72]){for(const o of a<0?[0,1,2,3,4,5]:[0,1,4,5])e.box(.1,.75,.025,-1.9+o*.24,1.75,a,Zt);if(a<0)e.box(1.5,.07,.07,-1.3,2.12,a,Ds);else for(const o of[-1,1])e.box(.43,.07,.07,-1.3+o*.535,2.12,a,Ds)}for(const a of[-1,1])e.box(.025,.75,.18,-2.02,1.75,a*.5,Zt),e.box(.07,.07,.4,-2.02,2.12,a*.54,Ds);for(const a of[-1,1])e.sheet([[[.2,2.42,a*1],[-2.8+0,2.42,a*1]],[[.2,3.1,0],[-2.8,3.1,0]]].map(o=>a>0?o:o.slice().reverse()),.03,{s:4,m:we});const t=[[1.38,.75],[1.34,.95],[1,1.4],[.55,2],[.25,2.5],[.2,2.9]].map(([a,o])=>[[-1.04,a+.14,o],[-1.06,a,o],[-1.54,a,o],[-1.56,a+.14,o]]);e.sheet(t,.018,{s:3,m:Q},{ends:!0});for(const a of[-1,1])e.beam([-2.05-.65,0,a*.28],[-2.02,1.35,a*.28],.05,.09,Zt);for(let a=1;a<5;a++)e.box(.04,.05,.6,-2.7+a*.14,a*.28,0,Zt);e.beam([-.7,2.3,0],[2.6,2.3,0],.1,.16,Zt);for(const a of[-1,1])e.beam([2.55,2.28,0],[2.75,0,a*1.15],.1,.1,Zt);e.beam([2.65,1.1,-.6],[2.65,1.1,.6],.05,.1,Zt);for(const a of[.45,1.7]){for(const o of[-1,1])e.bar([a+o*.22,2.24,0],[a+o*.22,.55,0],.01,Oo,4);e.box(.46,.03,.16,a,.54,0,{s:6,m:Q})}},gardenBed(e){for(const t of[-1,1])e.box(1.02,.3,.04,0,.15,t*.49,Zt),e.box(.03,.3,.96,t*.495,.15,0,Zt);e.box(.96,.02,.94,0,.25,0,gu);for(let t=0;t<10;t++){const a=-.4+t%5*.2,o=t<5?-.22:.22,s=.16+t*37%7*.03;e.add(e.place(new Zo(.1,0),a,.25+s*.5,o),t%3?vu:{c:"#5d7d3c",m:he})}},firePit(e){e.lathe([[.36,.02],[.36,.36],[.56,.38],[.6,.34],[.6,0]].reverse(),pu,14),e.disc(0,.1,0,.4,{c:"#191715",m:he},14);for(const t of[0,1.1,2.2])e.bar([Math.cos(t)*-.3,.12,Math.sin(t)*-.3],[Math.cos(t)*.3,.2,Math.sin(t)*.3],.05,Ds,6,!0)},lawnChair(e){for(let t=0;t<4;t++)e.box(.5,.025,.1,0,.36-t*.02,.2-t*.12,lo,{rx:.16});for(let t=-2;t<=2;t++)e.box(.1,.75,.022,t*.11,.66,-.34,lo,{rx:-.38});for(const t of[-1,1])e.box(.13,.025,.66,t*.32,.56,-.02,lo),e.box(.07,.56,.025,t*.31,.28,.26,lo),e.beam([t*.27,.4,.28],[t*.27,.08,-.42],.025,.11,lo)},acUnit(e){e.box(1,.1,1,0,.02,0,{c:"#a39e94",m:wt}),e.box(.76,.74,.76,0,.46,0,io);const t=[];for(let a=0;a<15;a++)for(const o of[-1,1]){const s=.14+a*.043,r=o*.388,n=o*.346;t.push([[-n,s,r],[n,s,r],[n,s+.026,r],[-n,s+.026,r]],[[r,s,n],[r,s,-n],[r,s+.026,-n],[r,s+.026,n]])}e.faces(t,Ot);for(const a of[-1,1])for(const o of[-1,1])e.box(.056,.75,.056,a*.36,.465,o*.36,io);e.box(.8,.045,.8,0,.81,0,io),e.lathe([[.34,.83],[.34,.86],[.3,.86],[.28,.84]],Ot,18),e.disc(0,.838,0,.3,{c:"#191a1b",m:he},18);for(let a=0;a<4;a++)e.box(.62,.01,.012,0,.865,0,Ot,{ry:a*Math.PI/4});e.post(0,.84,0,.035,.068,io,10);for(let a=0;a<3;a++){const o=a*Math.PI*2/3;e.box(.21,.009,.075,Math.cos(o)*.17,.847,Math.sin(o)*.17,io,{ry:-o+.42})}e.bar([.3,.3,-.38],[.3,.3,-.8],.02,Oo,5)},cart(e){const t=[[.02,.21,.25],[.5,.25,.29],[.98,.29,.34]],a=([o,s,r])=>[[s,o,r],[-s,o,r],[-s,o,-r],[s,o,-r],[s,o,r]];e.sheet(t.map(a),.015,{s:1,m:Q}),e.box(.62,.06,.74,0,1,0,{s:1,m:Q},{rx:.04}),e.box(.5,.04,.06,0,1,-.39,{s:1,m:Q});for(const o of[-1,1])e.add(e.place(new mt(.12,.12,.05,12),o*.24,.12,-.27,0,0,Math.PI/2),Ot);e.box(.3,.2,.02,0,.72,.315,{c:"#d8d6cf",m:he},{rx:-.08})},driveHoop(e){e.bar([0,0,-.45],[0,2.6,-.45],.06,Ot,8),e.bar([0,2.55,-.45],[0,3.35,-.014],.045,Ot,7),e.bar([0,2.2,-.45],[0,3.02,-.014],.03,Ot,6),L1(e,!0)},grill(e){e.box(1.2,.05,.5,0,.86,0,Ot),e.box(.66,.28,.52,0,.98,0,Ot),e.add(e.place(new mt(.26,.26,.66,10,1,!1,0,Math.PI),0,1.1,0,0,0,Math.PI/2),io),e.bar([-.22,1.2,.28],[.22,1.2,.28],.014,Oo,5),e.box(.7,.56,.46,0,.46,0,{c:"#33373a",m:K});for(const t of[-1,1])for(const a of[-.2,.2])e.box(.04,.84,.04,t*.5,.42,a,Ot)},patioSet(e){e.box(1.5,.04,.95,0,.72,0,{s:1,m:K});for(const t of[-.65,.65])for(const a of[-.4,.4])e.box(.05,.72,.05,t,.36,a,{s:1,m:K});for(const[t,a,o]of[[-.42,.78,Math.PI],[.42,.78,Math.PI],[-.42,-.78,0],[.42,-.78,0]]){const s=o?1:-1;e.box(.46,.05,.46,t,.43,a,{s:5,m:we}),e.box(.46,.5,.04,t,.7,a+s*.23,{s:5,m:we});for(const r of[-1,1])for(const n of[-1,1])e.box(.03,.42,.03,t+r*.2,.21,a+n*.2,{s:1,m:K})}}};delete O1.trampolineNet;const bu={shed:300,trampoline:200,roundPool:260,poolSteps:140,playset:240,gardenBed:140,firePit:120,lawnChair:100,acUnit:110,cart:130,driveHoop:170,grill:110,patioSet:130};function wu(e=Bi()){const t={};for(const[l,f]of Object.entries(O1)){const d=new Yt;f(d),t["yard."+l]=e.make(d.build(),bu[l],!0)}const a=1.95,o=24,s=[],r=[],n=[],i=[];for(let l=0;l<=o;l++){const f=l/o*Math.PI*2,d=Math.cos(f),h=Math.sin(f);for(const[u,p]of[[.92,a-.16],[2.6,a-.16]])s.push(d*p,u,h*p),r.push(d,0,h),n.push(f*a,u);if(l<o){const u=l*2;i.push(u,u+1,u+2,u+1,u+3,u+2)}}const c=new ze;return c.setAttribute("position",new be(s,3)),c.setAttribute("normal",new be(r,3)),c.setAttribute("uv",new be(n,2)),c.setAttribute("color",new be(new Float32Array(s.length).fill(1),3)),c.setIndex(i),c.computeBoundingSphere(),t["yard.trampolineNet"]=e.makeNet(c,160),t}const yu=[[1,1],[1,3],[2,2],[1,4],[2,6],[2,12],[2,24]],Au=(e,t,a)=>"table"+e+"x"+t+(a?"Poly":"Mono"),Se={c:"#959c9c",m:K},U1={s:1,m:K},ha={c:"#343a3c",m:Yo},P0="#eceee6",Mu={c:"#bdc8bf",m:Q},xr={c:"#c3d4d4",m:Q},ht={c:"#7f8581",m:K};function Su(e,t,a,o){const s={c:o?"#263f62":"#242e39",m:Q};e.sheet([-.5,.5].map(i=>[.5,-.5].map(c=>[c,-i,i])),.012,U1);for(const i of[-.46,.46])e.beam([i,.485,-.5],[i,-.515,.5],.013,.04,Se);const r=[],n=(i,c)=>[i,.018-c,c];for(let i=0;i<t;i++)for(let c=0;c<a;c++){const l=-.5+(c+.012)/a,f=-.5+(c+.985)/a,d=-.5+(i+.017)/t,h=-.5+(i+.975)/t;r.push([n(f,d),n(l,d),n(l,h),n(f,h)])}e.faces(r,s)}function z0(e,t){e.box(1,1.08,t?.037:.028,0,.46,0,Se),e.box(t?1.55:1.25,.075,.07,0,.015,0,ht),e.box(1.35,.033,.055,0,.986,0,Se),e.beam([0,.99,t?-.77:-.47],[0,.91,t?.2:.47],.55,.045,Se),e.beam([0,.44,0],[0,.96,t?-.54:.39],.48,.035,Se)}function oi(e,t,a,o,s,r,n){re(e,s,r,t,a,o,ha);for(let i=0;i<n;i++)re(e,s*.96,r*.61/n,t,a+r*((i+.5)/n-.5),o+.014,ht,{rx:-.42})}function br(e,t,a=t){e.box(.94,.13,.92,0,.065,0,ht),e.box(1,.76,1,0,.49,0,{s:1,m:K}),e.box(1.025,.065,1.025,0,.9,0,Se),t?(oi(e,0,.47,.504,.9,.52,7),re(e,.018,.54,0,.47,.534,Se)):(oi(e,-.15,.48,.504,.6,.51,6),re(e,.258,.56,.318,.48,.505,ha),re(e,.235,.525,.318,.48,.509,Se),re(e,.023,.088,.244,.48,.514,ha));for(const o of a?[-.24,.24]:[0]){const s=a?.22:.34;e.lathe([[s,.925],[s,1.005],[s*.88,1.015]],Se,16,o),e.disc(o,1.015,0,s*.88,ha,16),e.disc(o,1.019,0,s*.23,ht,8);for(let r=0;r<4;r++)re(e,s*1.8,.012,o,1.023,0,Se,{rx:-Math.PI/2,rz:r*Math.PI/4})}}function Cn(e,t){const a=t==="gable"?[[-.5,0],[-.5,.62],[0,1],[.5,.62],[.5,0]]:t==="gothic"?[[-.5,0],[-.49,.39],[-.37,.69],[-.17,.9],[0,1],[.17,.9],[.37,.69],[.49,.39],[.5,0]]:Array.from({length:11},(o,s)=>[-Math.cos(s*Math.PI/10)*.5,Math.sin(s*Math.PI/10)]);e.plate(a,1,0,-.012,0,{s:1,m:Q});for(const o of[-.5,-.25,0,.25,.5])for(let s=1;s<a.length;s++){const[r,n]=a[s-1],[i,c]=a[s];e.beam([r,n,o],[i,c,o],.009,.009,U1)}for(const[o,s]of[a[1],a[Math.floor(a.length/2)],a.at(-2)])e.box(.012,.016,1.003,o,s,0,Se);for(const o of[-.496,.496])e.box(.016,.1,1,o,.035,0,ht)}const H1={rackBent:e=>z0(e,!1),carportBent:e=>z0(e,!0),inverter(e){e.box(1,.12,1,0,.06,0,"#b2aba0"),e.box(.82,.8,.8,0,.52,0,Mu),e.box(.87,.08,.87,0,.95,0,Se),oi(e,0,.36,.405,.64,.28,5),re(e,.26,.125,0,.72,.405,ha),re(e,.17,.053,-.015,.73,.41,xr)},fence(e){for(const t of[-.49,0])e.box(.012,1.06,.5,t,.47,0,Se);for(const t of[.12,.51,.92])e.box(1,.018,.16,0,t,0,Se);for(let t=0;t<8;t++){const a=-.5+t/8;e.beam([a,.12,0],[a+.125,.51,0],.003,.009,Se),e.beam([a,.51,0],[a+.125,.12,0],.003,.009,Se)}},hvac:e=>br(e,!1),hvacTwin:e=>br(e,!1,!0),coolingCell:e=>br(e,!0),coolingSingle:e=>br(e,!0,!1),duct(e){e.box(1,.68,.84,0,.61,0,Se);for(const t of[-.43,0,.43])e.box(.023,.73,.91,t,.61,0,ht),e.box(.063,.23,1,t,.115,0,ha)},walkway(e){for(const t of[-.375,-.125,.125,.375])e.box(.236,.98,1,t,.5,0,"#a29f93")},stack(e){e.box(1,.08,1,0,.04,0,ht),e.post(0,.06,0,.8,.24,Se,10),e.post(0,.87,0,.11,.4,ht,10,.25),e.disc(0,.985,0,.2,ha,10)},curb(e){e.box(1,1,1,0,.5,0,ht),e.box(1.05,.15,1.05,0,.08,0,ha)},hoodStack(e){e.box(1,.08,1,0,.04,0,ht),e.post(-.16,.06,0,.72,.23,Se,10),e.box(.75,.3,.54,.02,.81,0,Se),e.box(.37,.38,.56,.23,.68,0,ht)},dome(e){e.box(1,.27,1,0,.135,0,ht),e.box(.96,.1,.96,0,.31,0,Se),e.ball(0,.34,0,.47,xr,10,5,1.3)},flatLight(e){e.box(1,.66,1,0,.33,0,ht),e.box(.91,.25,.91,0,.77,0,xr),e.box(.024,.05,.93,0,.91,0,Se)},ridgeLight(e){e.box(1,.23,1,0,.115,0,ht),e.plate([[-.48,.23],[0,1],[.48,.23]],.94,0,0,0,xr),e.box(.026,.05,1,0,.985,0,Se)},planting(e){e.box(1,.4,1,0,.2,0,"#635e4e"),e.box(.985,.48,.985,0,.63,0,"#68804f");for(let t=0;t<7;t++)e.ball(Math.sin(t*41)*.39,.82,Math.cos(t*69)*.35,.082,t%2?"#7e8b55":"#597249",5,3,1.1)},terrace(e){e.box(1,.16,1,0,.08,0,"#b9b0a1");for(const t of[-.36,.34])e.box(.17,.46,.25,t,.38,-.33,"#8e8272"),e.ball(t,.69,-.33,.098,"#61724e",7,4,2.6);e.post(0,.16,.15,.52,.018,Se,6),e.post(0,.68,.15,.05,.105,"#897461",10);for(const t of[-.16,.16])e.box(.083,.09,.15,t,.49,.15,ht),e.box(.02,.38,.15,t*1.23,.62,.15,ht),e.box(.045,.3,.085,t,.31,.15,Se)},pool(e){e.box(1,.8,1,0,.4,0,"#d0c7ae"),e.box(.94,.05,.9,0,.81,0,"#3c9ca9");for(const t of[-.44,.44])e.box(.94,.07,.013,0,.85,t,"#6dafa9")},helipad(e){e.post(0,0,0,.5,.5,"#747979",36),e.torus(0,.58,0,.431,.009,"#e3c75c",{m:36,n:3});for(const t of[-.095,.095])e.box(.045,.08,.32,t,.63,0,P0);e.box(.17,.08,.045,0,.63,0,P0)},gable:e=>Cn(e,"gable"),gothic:e=>Cn(e,"gothic"),tunnel:e=>Cn(e,"tunnel"),endDoor(e){e.box(1,1,1,0,.5,0,ht);for(const t of[-.24,.24])re(e,.454,.946,t,.487,.521,ha),re(e,.419,.397,t,.73,.54,"#58787a"),re(e,.419,.415,t,.267,.54,"#476569"),e.box(.019,.15,.14,t*.22,.486,.596,Se)},ridgeVent(e){e.box(1,.55,1,0,.275,0,ha),e.box(1.14,.19,1.03,0,.8,0,Se,{rz:.24})}};for(const[e,t]of yu)for(const a of[!1,!0])H1[Au(e,t,a)]=o=>Su(o,e,t,a);const Du=/^(dome|flatLight|stack|hoodStack|duct|walkway|curb|endDoor|ridgeVent|helipad|inverter)$/;function Cu({make:e}){const t={};for(const[a,o]of Object.entries(H1)){const s=new Yt;o(s);const r=Du.test(a);t["roof."+a]=e(s.build(),a.startsWith("table")||["gable","gothic","tunnel"].includes(a)?850:r?280:400,!r)}return t}const Y={c:"#f4f2eb",m:K},q={c:"#989e9c",m:K},_={c:"#414749",m:K},Ko={c:"#292c2c",m:Yo},Et={c:"#384f59",m:Q},Ct={c:"#d0cabc",m:wt},Ia={c:"#b09473",m:ut},si={c:"#f4e1a4",m:ua},_r={s:1,m:K},L0={c:"#50655e",m:Q};function Ya(e,t,a=1.16,o=.49,s=!1){const r=o,n=s?_:Ko,i=s?.09:.22;e.bar([-a,r,t],[a,r,t],o*.26,_,6);for(const c of[-1,1])e.bar([c*(a-i),r,t],[c*(a+.015),r,t],o,n,10,!0),s||e.bar([c*(a+.018),r,t],[c*(a+.045),r,t],o*.48,q,6,!0)}function G1(e,t,a,o,s=Y){e.bar([0,t,-a/2+o*.52],[0,t,a/2-o*.52],o,s,14);for(const r of[-1,1]){const n=r*(a/2-o*.52);e.bar([0,t,n],[0,t,n+r*o*.35],o*.92,s,14,!0),e.bar([0,t,n+r*o*.34],[0,t,n+r*o*.52],o*.63,s,12,!0)}}function W1(e,t,a,o,s=.05){e.box(t,a,o,0,s+a/2,0,Y).box(t+.16,.15,o+.18,0,s+a+.035,0,q);const r=-t*.22,n=Math.min(2.08,a-.2),i=o/2;re(e,1.04,n,r,s+n/2,i+.008,_),re(e,.92,n-.08,r,s+n/2-.016,i+.014,q),re(e,.49,.48,r,s+1.56,i+.021,Et),re(e,.14,.055,r+.335,s+1.01,i+.023,_);const c={ry:Math.PI/2};for(const l of[-.25,.24]){const f=s+a*.61;re(e,o*.2,.86,t/2+.009,f,o*l,_,c);for(const d of[-1,1])re(e,o*.1-.065,.758,t/2+.015,f,o*l+d*o*.05,Et,c);re(e,o*.2+.06,.044,t/2+.022,f-.437,o*l,q,c)}}function Ri(e,t,a,o,s,r,n,i,c=!1){const l=[],f=[];for(let d=-a;d<=a;d++){const h=d*o,u=[[s,.078],[s+.064,.043],[s+.064,-.043],[s,-.078]].map(([g,v])=>[t*g,r,h+t*v]),p=u.map(([g,v,m])=>[g,v+n,m]);for(let g=0;g<3;g++)l.push([u[g],u[g+1],p[g+1],p[g]]);c&&l.push(p),d%2===0&&f.push([[.07,-.032],[.07,.032],[.34,.032],[.34,-.032]].map(([g,v])=>[t*(s+.069),r+g,h-t*v]))}e.faces(l,i).faces(f,"#eeb542")}function fo(e,t){e.box(2.84,.26,t-.65,0,1.25,0,_);for(const a of[-1,1])e.box(.27,.24,.61,0,.9,a*(t/2-.15),_)}function F0(e,t,a,o){for(const s of[-1,1])e.box(.12,a,t-.62,s*1.48,1.4+a/2,0,Y),e.box(3.04,a,.13,0,1.4+a/2,s*(t/2-.36),Y),Ri(e,s,4,(t-.9)/8,1.54,1.4,a,q,o);o||e.box(3.1,.19,t-.56,0,1.4+a,0,q)}function N0(e,t,a){fo(e,t);for(const o of[-1,1])e.plate([[o*.62,1.24],[o*1.5,2.37],[o*1.48,2.58],[o*.56,1.44]],t-.84,0,0,0,Y),e.box(.13,1.45,t-.8,o*1.49,3.02,0,Y),e.box(2.94,2.19,.16,0,2.64,o*(t/2-.46),Y),Ri(e,o,3,t*.127,1.555,2.295,1.45,q,!a);a&&(e.plate([[-1.55,3.71],[1.55,3.71],[.93,4.42],[-.93,4.42]],t-.83,0,0,0,Y),e.box(.95,.16,t-2,0,4.48,0,q))}const Tu={hopperBay(e){e.plate([[-1.32,.92],[1.32,.92],[.48,.06],[-.48,.06]],3.3,0,0,0,Y),e.box(1.12,.16,2.69,0,.13,0,_)},bulkLoad(e){e.plate([[-1.36,0],[1.36,0],[.9,.61],[.13,.84],[-.88,.64]],12,0,0,0,{c:"#555354",m:5})},wearPatch(e){for(const[t,a]of[[0,0],[1,.21],[2,-.16],[3,.24],[4,-.1]])e.box(.045,.29,.59,0,.29+a,(t-2)*.49,{c:t%2?"#cbac85":"#bdbfb3",m:0},{rx:t%2?.19:-.12})},truck(e){for(const t of[-.92,.92])Ya(e,t,.76,.46,!0);for(const t of[-1,1])e.plate([[-1.37,.62],[-.9,.28],[.9,.28],[1.37,.62],[1.05,.91],[-1.05,.91]],.23,t*.92,0,0,_,{ry:Math.PI/2});e.box(1.9,.32,1,0,.92,0,_)},boxcar(e){const t=Wl.boxcar.l;fo(e,t),F0(e,t,3,!1);for(const a of[-1,1]){e.box(.14,2.69,3.65,a*1.57,2.86,0,Y).box(.08,.1,6.4,a*1.65,4.22,-1.2,_);for(let o=-2;o<=2;o++)re(e,3.46,.047,a*1.646,2.86+.45*o,0,_,{ry:a*Math.PI/2});e.bar([a*1.67,1.54,1.34],[a*1.67,4.18,1.34],.036,q,5),re(e,.51,.093,a*1.649,2.29,1.13,q,{ry:a*Math.PI/2})}},gondola(e){fo(e,16),F0(e,16,1.66,!0),e.box(2.85,.12,15.3,0,1.4,0,Ia)},openHopper:e=>N0(e,15,!1),coveredHopper:e=>N0(e,17.7,!0),tankCar(e){fo(e,17.5),G1(e,2.78,16.5,1.48),e.post(0,4.17,0,.29,.46,q,10),e.box(.95,.08,2.25,.42,4.12,0,_);for(const t of[-1,1])e.beam([1.48,1.31,t],[.93,4.28,t],.065,.07,q);for(let t=0;t<8;t++)e.box(.08,.065,2,1.47-t*.071,1.53+t*.35,0,q)},wellCar(e){fo(e,18.3),e.box(2.95,.15,17.5,0,1.46,0,Ia)},autorack(e){fo(e,26.8),e.plate([[-1.53,1.38],[1.53,1.38],[1.53,5.04],[1.08,5.73],[-1.08,5.73],[-1.53,5.04]],26.8-.75,0,0,0,q);for(const a of[-1,1]){Ri(e,a,6,2,1.53,1.38,3.66,Y);for(const o of[1.55,2.81,4.12,5.04])e.box(.09,.12,26.8-.78,a*1.55,o,0,Y)}},locomotive(e){fo(e,21),e.box(3.04,.34,20.25,0,1.55,0,Y).box(1.93,2.43,13.5,0,2.91,-2.6,Y),e.box(2.95,2.77,2.68,0,3.02,5.11,Y).box(2.99,.17,3.1,0,4.46,5.11,q),e.box(1.96,1.52,2.52,0,2.48,7.6,Y).box(2.66,.67,2.7,0,3.84,5.11,_);for(const t of[-1,1]){const a={ry:t*Math.PI/2};re(e,12.6,.52,t*.97,2.57,-2.5,_r,a),re(e,13.2,.19,t*.97,2.06,-2.6,_r,a),re(e,1.73,.7,t*1.483,3.85,5.01,_,a);for(const o of[4.61,5.41])re(e,.746,.59,t*1.49,3.85,o,Et,a);e.box(1.19,.56,2.72,t*.645,3.84,5.11,Et),e.box(.21,.16,2.54,t*.72,2.96,7.6,"#ede3cb");for(let o=0;o<5;o++)re(e,.72,.96,t*.98,3.39,-7.5+o*.93,_,a);for(let o=0;o<4;o++)re(e,4.46,.036,t*.99,3.12+.18*o,-5.64,q,a);e.bar([t*1.46,2.6,-9.8],[t*1.46,2.6,3.6],.04,q,5);for(const o of[-9.7,-5,-.6,3.5])e.bar([t*1.46,1.68,o],[t*1.46,2.6,o],.045,q,5)}for(const t of[-6.8,-4.7,-2.6])e.post(0,4.11,t,.18,.72,_,10)}};function Lr(e,t,a=!1){e.box(a?.55:1.05,.34,t-.45,0,1.13,0,_);for(const o of[-t/2+2.05,-t/2+3.36])Ya(e,o);for(const o of[-1,1])e.box(.13,1.18,.17,o*.84,.62,t*.26,q).box(.37,.07,.33,o*.84,.035,t*.26,_),e.box(.1,.65,.11,o*.87,.83,-t/2+.18,_);e.box(2.3,.14,.13,0,.48,-t/2+.14,q)}function O0(e,t=!1){Lr(e,16.15),e.box(2.56,2.62,16.15,0,2.75,0,Y),e.box(2.59,.1,16.15,0,4.06,0,q).box(2.59,.15,16.15,0,1.44,0,q);for(const o of[-1,1])for(let s=-6.9;s<7.8;s+=2.14)e.box(.026,2.39,.035,o*1.284,2.78,s,q);t&&e.bar([-.91,.81,2.15],[.91,.81,2.15],.29,q,8,!0)}function wr(e,t,a,o,s=!1,r=!1,n=!1){const i=s?1.65:n?.66:.18,c=t-i,l=s?1.61:r?1.4:1.32;for(const d of[-t*.3,t*.31])Ya(e,d,a/2-.035,n?.36:.48);e.box(a,.72,t-.2,0,.9,0,Y),e.box(a,o-1.12,c,0,(o+1.12)/2,-i/2,Y),e.box(a+.015,.13,c-.05,0,o-.06,-i/2,q);const f=t/2-i+.02;e.box(a*.89,o*.24,.045,0,o*.71,f,Et),i>.5&&e.box(a*.95,.44,i,0,1.37,t/2-i*.5,Y);for(const d of[-1,1]){const h=r?3:n?1:8,u=n?1.15:c*.91/h;for(let p=0;p<h;p++)e.box(.034,.71,u*.88,d*a/2,l+.41,n?f-.65:-t/2+c*.044+(p+.5)*u,Et);e.box(.035,s?.21:.24,c*.97,d*a/2,1.35,-i/2,_r),e.box(.27,.18,.06,d*a*.35,1.09,t/2-.07,si)}if(r){for(const d of[-1,1]){e.box(.13,.16,c*.66,d*a*.51,o-.2,-.4,Y);for(const h of[-2.3,-.7,.9])e.box(.04,.46,1.35,d*a*.5,.95,h,q)}e.box(a*.91,.89,.11,0,o*.73,f+.06,Et,{rx:-.1}),e.box(1.18,.28,1.36,0,o+.14,2.2,Y)}if(s||e.box(a*.52,.22,t*.23,0,o+.08,-.8,q),s){e.box(a*.53,.53,.06,0,1.33,t/2,_),e.box(.94,1.75,.04,0,1.89,-t/2,_).box(.78,.73,.054,0,2.27,-t/2,Et);for(const d of[-1,1])e.box(.52,.7,.04,d*.84,2.26,-t/2,Et),e.box(.2,.15,.05,d*1.01,2.91,-t/2,{c:"#952c22"}),e.box(.15,.14,.05,d*.98,1.13,-t/2,{c:"#952c22"})}}const Eu={dryVan:e=>O0(e),reefer:e=>O0(e,!0),flatbed(e){Lr(e,16.15),e.box(2.59,.21,16.15,0,1.4,0,Ia)},chassis(e){Lr(e,16.15,!0);for(const t of[-7.92,-2.35,5,7.92])e.box(2.43,.15,.22,0,1.31,t,q)},tanker(e){Lr(e,16.15),G1(e,2.49,15.75,1.18),e.box(.57,.13,9.8,0,3.66,0,q);for(const t of[-3,2.9])e.post(0,3.62,t,.18,.29,_,8)},reeferUnit(e){e.box(1.95,1.78,.59,0,.9,0,Y);for(let t=0;t<5;t++)e.box(1.4,.11,.045,0,.45+t*.21,.3,_)},rollDoor(e){e.box(2.46,2.64,.08,0,1.33,0,Y);for(let t=0;t<9;t++)e.box(2.35,.034,.05,0,.2+t*.28,-.044,q);e.box(.48,.12,.09,0,.42,-.064,_)},doors(e){for(const t of[-1,1])e.box(1.21,2.61,.07,t*.62,1.35,0,Y),e.box(.043,2.5,.09,t*.59,1.35,-.042,q),e.box(.3,.06,.1,t*.49,.71,-.07,_)},container(e){e.box(2.41,2.52,12.15,0,1.295,0,Y);for(const t of[-1,1]){for(let a=0;a<20;a++)e.box(.045,2.3,.095,t*1.199,1.29,-5.64+a*.591,Y);for(const a of[.062,2.526])e.box(.08,.124,12.19,t*1.18,a,0,q);e.box(.04,2.34,.08,t*.66,1.29,-6.065,q)}},schoolBus:e=>wr(e,11.6,2.55,3.2,!0),transitBus:e=>wr(e,12.2,2.59,3.18),rv:e=>wr(e,9,2.5,3.17,!1,!0),cargoVan:e=>wr(e,6.1,2.03,2.63,!1,!1,!0),boat(e){Ya(e,-.6,.99,.32),e.beam([0,.42,3.65],[0,.42,-3],.21,.14,_);const t=[[-3,1.04,.7],[-1.8,1.18,.55],[.8,1.12,.6],[2.35,.78,.92],[3.22,.025,1.58]];for(const a of[-1,1])e.sheet(t.map(([o,s,r])=>[[0,r,o],[a*s,1.63,o]]),.09,Y);e.box(2.1,.16,3.4,0,1.49,-.55,q).box(1.55,.52,1.8,0,1.77,.11,Y),e.box(1.51,.52,.11,0,2.23,.82,Et,{rx:-.32}).box(.45,.83,.46,0,1.49,-3.12,Ko)}},Jt={c:"#dce1e2",m:1},U0={c:"#b3ada2",m:2};function Cs(e,t,a,o,s){e.post(t,a,o,s,.15,U0,6);for(const r of[.32,.77])e.post(t,a+r*s,o,.09,.25,U0,6)}const Bu={mast(e){e.post(0,-.35,0,15.35,.25,Jt,8,.055)},dropLine(e){for(const t of[-3,0,3]){const a=Array.from({length:7},(o,s)=>{const r=s/6;return[t,-6*r*(1-r),(r-.5)*36]});for(let o=1;o<a.length;o++)e.bar(a[o-1],a[o],.065,_,5)}},switchBank(e){e.box(5.8,.2,1.4,0,.04,0,Ct);for(const t of[-2,0,2]){e.post(t,.1,0,1.65,.13,Jt,6),e.box(.28,.22,1.4,t,1.8,0,Jt);for(const a of[-.54,.54])Cs(e,t,1.91,a,1.1);e.beam([t,3,-.54],[t,3.68,.39],.11,.12,Jt)}},portal(e){for(const t of[-5,5]){for(const a of[-.47,.47])e.beam([t+a,-.21,0],[t+a*.51,7.9,0],.12,.15,Jt);for(let a=0;a<5;a++)e.beam([t+(a%2?.36:-.36),a*1.52,0],[t+(a%2?-.36:.36),(a+1)*1.52,0],.08,.09,Jt)}for(const t of[7.15,7.95])e.box(10.9,.15,.39,0,t,0,Jt);for(const t of[-3.1,0,3.1])Cs(e,t,6.14,0,1)},busBay(e){for(const t of[-3,3]){for(const a of[-4.5,4.5])e.box(.18,3.9,.21,a,1.84,t,Jt);e.box(9.55,.22,.3,0,3.8,t,Jt);for(const a of[-1,1])e.beam([a*4.5,2.52,t],[a*3.05,3.76,t],.09,.12,Jt);for(const a of[-3,0,3])Cs(e,a,3.89,t,1.22)}for(const t of[-3,0,3])e.bar([t,5.16,-3.47],[t,5.16,3.47],.086,Jt,8,!0)},transformer(e){e.box(5.4,.33,5.75,0,.06,0,Ct).box(3.3,2.9,4.3,0,1.7,0,Y);for(const t of[-1,1]){for(let a=-3;a<=3;a++)e.box(.79,2.1,.145,t*1.9,1.67,a*.49,q);for(const a of[.72,2.62])e.bar([t*1.94,a,-1.47],[t*1.94,a,1.47],.107,_,5)}e.bar([-1.63,3.54,-1.36],[1.63,3.54,-1.36],.42,Y,12,!0);for(const t of[-1,0,1])Cs(e,t,3.11,1.04,1.56)},breaker(e){e.box(4.8,.25,1.9,0,.025,0,Ct).box(4.4,.23,.68,0,1.27,0,q),e.box(.98,.82,.62,-.69,.91,.3,Y);for(const t of[-1.7,1.7])e.box(.17,1.23,.23,t,.68,0,q);for(const t of[-1.46,0,1.46])e.post(t,1.34,0,.64,.32,Y,8),Cs(e,t,1.97,0,1.16)},controlHouse:e=>W1(e,4.9,3.18,8.85),padGear(e){e.box(1.6,.19,1.25,0,.04,0,Ct).box(1.47,1.36,1.12,0,.8,0,Y),re(e,.022,1.24,.05,.81,.566,_),re(e,.044,.18,.12,.81,.57,q);for(let t=0;t<3;t++)re(e,.42,.023,-.335,.35+t*.068,.57,_);re(e,.17,.09,.48,1.19,.57,{c:"#e7b553"})},basinDeck(e){e.box(24,2.8,32,0,-.99,0,Ct)},clarifier(e){e.lathe([[12,-2.5],[12,.38],[11.58,.38],[11.58,.2]],Ct,40),e.disc(0,.29,0,11.65,L0,40).post(0,.1,0,1.4,.9,q,12),e.box(1.02,.18,11.95,0,1.53,5.77,q);for(const t of[-.46,.46]){e.bar([t,2.36,-.2],[t,2.36,11.8],.034,q,5);for(let a=0;a<=4;a++)e.post(t,1.61,2.89*a,.76,.038,q,5)}},aeration(e){e.box(12.52,.13,27.51,0,.2,0,L0);for(const t of[-1,1])e.box(.32,2.76,28,t*6.34,-1,0,Ct),e.box(12.45,2.76,.32,0,-1,t*13.84,Ct);for(const t of[-7,0,7])e.box(12.62,.26,.44,0,.4,t,Ct);for(const t of[-4,0,4])e.box(.16,.07,26.7,t,.21,0,q)},digester(e){e.bar([0,-.55,0],[0,5,0],9,Ct,32),e.lathe([[9,5],[8.6,5.5],[5.5,6.51],[1.2,7],[.24,7.05]],Y,32),e.lathe([[.24,7.05],[.24,7.39],[.45,7.39],[.32,7.52]],q,8),e.disc(0,7.52,0,.32,_,8)},pipeRack(e){for(const t of[-5,0,5]){for(const a of[-1.58,1.58])e.box(.15,3.63,.2,a,1.7,t,_);e.box(3.51,.18,.24,0,3.46,t,q)}for(const t of[-1.05,-.36,.4,1.04])e.bar([t,3.78,-6],[t,3.78,6],.22,q,9,!0)}};function H0(e,t,a){e.box(t,1.01,12,0,.145,0,Y);for(const o of a?[-1,1]:[-1])e.box(.53,.018,11.996,o*(t/2-.3),.658,0,{c:"#f1be51"})}const Ru={platform:e=>H0(e,4,!1),island:e=>H0(e,6,!0),ramp(e){e.plate([[-3.9,-.28],[3.9,-.28],[3.9,.65],[-3.9,.03]],4,0,0,0,Ct,{ry:-Math.PI/2})},canopy(e){for(const t of[-4,4]){e.box(.19,3.3,.22,0,1.65,t,q);for(const a of[-1,1])e.beam([0,2.67,t],[a*1.79,3.69,t],.11,.14,q)}for(const t of[-1,1])e.box(2.17,.13,12,t*1.04,3.69,0,Y,{rz:t*.075})},bench(e){for(const t of[-.69,.69])e.box(.46,.49,.12,0,.235,t,_);for(const t of[-.18,0,.18])e.box(.15,.085,2.08,t,.49,0,t===0?{...Ia,c:"#9b7651"}:Ia);e.box(.085,.36,2.08,.265,.696,0,Ia,{rz:-.105})},stationSign(e){for(const t of[-.94,.94])e.box(.075,2.24,.075,0,1.08,t,q);e.box(.16,.53,2.5,0,2.085,0,_);for(const t of[-1,1])re(e,2.49,.064,t*.084,1.858,0,_r,{ry:t*Math.PI/2}),re(e,.36,.36,t*.084,2.11,t*.997,"#255879",{ry:t*Math.PI/2}),re(e,.24,.066,t*.088,2.11,t*.997,"#f4f1e2",{ry:t*Math.PI/2})},lamp(e){e.post(0,-.21,0,5.46,.092,q,8,.06),e.box(1.13,.13,.31,.46,5.25,0,_);for(const t of[.46,.81])re(e,.3,.24,t,5.18,0,si,{rx:Math.PI/2})},shelter(e){for(const t of[-.69,.69])for(const a of[-1.62,1.62])e.bar([t,-.025,a],[t,2.34,a],.05,q,4);e.box(.044,1.58,3.18,.69,1.27,0,Et).box(1.62,.16,3.57,0,2.41,0,Y),e.box(.47,.11,2.8,.3,.53,0,Ia).box(.24,.13,3.26,.597,.49,0,_),re(e,3.14,.06,.662,1.38,0,q,{ry:-Math.PI/2}),re(e,1.64,.13,-.22,2.325,0,si,{rx:Math.PI/2})}};function G0(e,t){const a=[];for(let o=0;o<=18;o++){const s=2*Math.PI*(o%18)/18,r=Math.cos(s),n=Math.sin(s),i=(t?5:6)+.18*Math.sin(3*s)+.14*Math.cos(7*s),c=t?Math.sign(n)*5:0,l=t?3.3:4;a.push([[r*i,-.12,n*i+c],[r*i*.72,l*.28,n*i*.71+c],[r*i*.33-.27,l*.67,n*i*.33+c*.92],[r*.22-.47,l+.09*Math.cos(s),n*.26+c*.77]])}e.sheet(a,.02,{c:"#eee9db",m:5}),t&&e.box(.45,.095,7.9,-.46,3.26,0,Y)}function Tn(e,t,a,o,s=1.36){e.box(s,1.49,1.65,t,a,o,Y).box(s+.035,.85,1.47,t,a+.14,o,Et).box(s+.12,.13,1.83,t,a+.8,o,Y)}const ku={pile:e=>G0(e,!1),windrow:e=>G0(e,!0),conveyor(e){for(const t of[-.72,.72]){e.beam([t,.76,-7.4],[t,4.6,7.4],.13,.22,q);for(const a of[-4,1,6]){const o=.8+(a+7.4)*.26;e.beam([t,-.17,a-.91],[t,o,a],.11,.13,_),e.beam([t,-.17,a+.91],[t,o,a],.11,.13,_)}}e.beam([0,.81,-7.4],[0,4.65,7.4],1.19,.17,Ko),Ya(e,.85,.94,.42),e.plate([[-.89,1.79],[.89,1.79],[.49,.89],[-.49,.89]],1.44,0,0,-6.3,Y)},bin(e){const t=[[-.4,-.18],[.4,-.18],[.4,.4],[.19,.78],[.14,1.48],[-.14,1.48],[-.19,.78],[-.4,.4]];for(const a of[-1,1])e.plate(t,7,a*2.35,0,0,Ct);e.plate(t,4.52,0,0,-3.15,Ct,{ry:Math.PI/2})},excavator(e){for(const t of[-.99,.99])e.plate([[-1.65,.04],[1.66,.04],[2,.37],[1.62,.86],[-1.62,.86],[-2,.37]],.58,t,0,-.73,Ko,{ry:Math.PI/2});e.post(0,.79,-.7,.45,.97,_,10).box(2.75,1.04,2.82,0,1.69,-1.25,Y),Tn(e,-.63,2.42,-.39,1.12),e.beam([.57,1.68,-.35],[.57,4.23,1.53],.45,.53,Y).beam([.57,4.23,1.53],[.57,1.2,3.1],.34,.44,Y),e.bar([.57,1.84,.33],[.57,3.81,1.66],.105,q,7),e.plate([[-.71,1.11],[.3,1.31],[.77,.31],[.25,.15],[-.59,.43]],1.16,.57,0,3.11,_,{ry:Math.PI/2})},loader(e){for(const t of[-1.73,1.43])Ya(e,t,1.32,.73);e.box(1.97,1.26,3.63,0,1.3,-.38,Y),Tn(e,0,2.56,-.91);for(const t of[-.77,.77])e.beam([t,1.96,.32],[t,1.01,2.51],.19,.28,Y);e.plate([[-.52,1.44],[.03,1.23],[.83,.16],[-.57,.34]],2.77,0,0,2.74,q,{ry:Math.PI/2})},dumpTruck(e){for(const t of[-2.71,-1.42,2.61])Ya(e,t,1.19,.49);e.box(1.65,.37,7.76,0,1.02,0,_),Tn(e,0,1.99,2.57,2.32),e.box(2.34,.61,1.24,0,1.52,3.44,Y).box(2.58,.21,4.91,0,1.42,-1.35,q);for(const t of[-1,1])e.box(.13,1.45,5.01,t*1.23,2.15,-1.35,Y),e.box(2.48,1.49,.13,0,2.15,-1.35+t*2.44,Y)},siteTrailer(e){W1(e,2.94,2.44,9.84,.68),Ya(e,-1.82,1.25,.4);for(const t of[-1,1])e.post(t*1.1,-.13,3.5,.83,.095,q,6)},toilet(e){e.box(1.12,2.06,1.12,0,1.03,0,Y).post(0,2.03,0,.19,.78,q,4,.68),e.box(.79,1.77,.046,0,.99,.568,Y).box(.1,.12,.06,.27,1.07,.603,_)},siltFence(e){e.box(.035,.71,6,0,.31,0,Ko);for(const t of[-2.95,0,2.95])e.box(.065,1.02,.07,.045,.36,t,Ia)},lumber(e){for(let t=0;t<5;t++)e.box(2.12,.233,5,0,.19+t*.27,0,Ia);for(const t of[-1.65,1.65])e.box(2.14,1.38,.065,0,.7,t,_)},pipes(e){for(let t=0;t<3;t++)for(let a=0;a<3-t;a++){const o=(a-(2-t)/2)*.79,s=.42+t*.65;e.bar([o,s,-3],[o,s,3],.4,q,10),e.bar([o,s,-2.95],[o,s,2.95],.358,_,10,!0)}},rtg(e){const t={c:"#f5bf47",m:1},a={c:"#468ab2",m:1};for(const o of[-8.6,8.6]){e.box(.9,1.24,76,o,15.9,0,t);for(const s of[-36,36]){e.beam([o,1,s],[o,15.5,s*.96],.64,.78,a),e.beam([o,7.2,s],[o,15.3,s*.82],.36,.44,t),e.box(2.05,.95,4,o,1.3,s,a);for(const r of[-1.23,1.23])e.bar([o-.85,.74,s+r],[o+.85,.74,s+r],.74,Ko,10,!0)}}for(const o of[-35,0,35])e.box(18.3,.94,.92,0,15.72,o,t);e.box(18.6,1.18,4.7,0,16.55,2.1,a).box(2.1,2.5,2.7,7.4,14.2,2.2,Et);for(const o of[-5.7,5.7])for(const s of[.9,3.3])e.post(o,8.1,s,7.55,.055,_,5);e.box(12.1,.45,2.5,0,8.08,2.1,t)},crane(e){for(const t of[-.83,.83])for(const a of[-.83,.83])e.box(.14,29,.14,t,14.38,a,Y);for(let t=0;t<6;t++)for(const a of[-1,1])e.beam([-.83,t*4.76,a*.83],[.83,(t+1)*4.76,a*.83],.12,.12,Y),e.beam([a*.83,t*4.76,.83],[a*.83,(t+1)*4.76,-.83],.12,.12,Y);for(const t of[-.87,.87])e.box(.12,.18,38,t,29.1,9.5,Y);e.box(.13,.17,38,0,30.4,9.5,Y);for(let t=-9;t<28;t+=4.5)for(const a of[-1,1])e.beam([a*.87,29.1,t],[0,30.4,t+1.5],.09,.09,Y);e.box(2.44,2.1,3.14,0,28.82,-7.4,Ct).box(1.15,1.62,1.51,-1.05,28.39,1.15,Et);for(const t of[-8,21])e.bar([0,33.6,0],[0,30.5,t],.065,_,5);e.post(0,29.3,0,4.3,.16,q,6).post(0,15,18,14,.045,_,5)}};function Iu({make:e}){const t={};for(const[a,o]of Object.entries({...Eu,...Tu,...Ru,...Bu,...ku})){const s=Wl[a];for(const r of D2(a)??[s.l]){const n=new Yt;if(o(n),r!==s.l){const c=Math.min(s.l*.22,2),l=f=>{const d=Math.min(1,Math.abs(f)/(s.l/2-c));return f+Math.sign(f)*d*(r-s.l)/2};for(const f of n.parts){f.computeBoundingBox();const{min:d,max:h}=f.boundingBox,u=(d.z+h.z)/2;if(h.z-d.z<s.l*.38)f.translate(0,0,l(u)-u);else{const g=f.attributes.position;for(let v=0;v<g.count;v++)g.setZ(v,l(g.getZ(v)));f.computeVertexNormals()}}}const i=e(n.build(),s.l>=9||s.h>6?500:320);(a==="dropLine"||s.group==="freight"||s.group==="fleet"&&!["doors","rollDoor","reeferUnit"].includes(a))&&(i.wire=!0),t[C2(a,r)]=i}}return t}const oe={c:"#a6aaa7",m:1},ho={c:"#807052",m:3},ds={c:"#302e29",m:6},Q1="#b69852",js=(e,t,a,o,s,r)=>e.bar([t-r/2,a,o],[t+r/2,a,o],s,ds,10,!0),V1={plasticulture:["#44423b","#687447"],bare:["#81684c","#906b49"]},Ps={};function Fr(e,t,a=0,o=!0,s=!1){const r=V1[t].map(f=>new Ke(f)),n=[],i=[],c=(f,d,h,u)=>{for(const p of[f,d,h]){n.push(...p);const g=r[0].clone().lerp(r[1],u);i.push(g.r,g.g,g.b)}};for(let f=0;f<(s?1:6);f++){const d=f-(s?0:2.5),h=o?3:1;let u=null;for(let p=0;p<=h;p++){const g=p/h-.5,v=p===0||p===h?.92:.8+.18*Math.sin(f*3+p+a),m=[[d-.4,-.12,g],[d-.23,v,g],[d+.23,v,g],[d+.4,-.12,g]];if(u)for(let x=0;x<3;x++){const b=x===1?.84:.27;c(u[x],m[x],u[x+1],b),c(u[x+1],m[x],m[x+1],b)}u=m}}const l=new ze;l.setAttribute("position",new be(n,3)),l.computeVertexNormals(),e.add(l,"#ffffff"),l.setAttribute("color",new be(i,3))}for(const e of Object.keys(V1))Ps[e]=t=>Fr(t,e),Ps[e+"B"]=t=>Fr(t,e,7),Ps[e+"End"]=t=>Fr(t,e,0,!0,!0);function yr(e,t,a){for(const o of a){for(const s of[-.25,.25])e.add(new mt(.06,.06,1.08,3,1,!0).scale(1,1,1/12).translate(o,.48,s),ho),t&&e.box(.65,.055,.009,o,.85,s,oe);for(const s of[-4,0,4]){const r=e.parts.length,n={c:"#574b3c",m:3};e.bar([o+.045,-.12,s],[o,.85,s+.05],.05,n,3);for(let i=r;i<e.parts.length;i++)e.parts[i].scale(1,1/1.7,1/12)}for(const s of t?[-.28,.28]:[0])e.bar([o+s,.44,-.5],[o+s,.44,.5],.01,oe,3)}}Object.assign(Ps,{vine:e=>yr(e,!1,[0]),vineDouble:e=>yr(e,!0,[0]),vineBlock:e=>yr(e,!1,[-4.5,-1.5,1.5,4.5]),vineDoubleBlock:e=>yr(e,!0,[-4.5,-1.5,1.5,4.5]),pivotHead(e){e.box(2.4,.32,2.4,0,.08,0,"#a39e8d"),e.post(0,.15,0,3.65,.14,oe,10);for(const t of[-1,1])for(const a of[-1,1])e.bar([t,.18,a],[0,3.5,0],.065,oe,5);e.box(.55,.74,.29,.48,1.43,.24,"#757a6e")},pivotSpan(e){e.bar([0,3.8,-24],[0,3.8,24],.11,oe,8);for(const t of[-1,1])for(let a=0;a<6;a++){const o=-24+a*8,s=r=>3.8-Math.sin(Math.PI*r/6)*1.05;e.bar([t*.46,s(a),o],[t*.46,s(a+1),o+8],.038,oe,4),e.bar([t*.46,s(a),o],[0,3.8,o+4],.03,oe,4),e.bar([0,3.8,o+4],[t*.46,s(a+1),o+8],.03,oe,4)}for(let t=0;t<8;t++){const a=-21+t*6;e.bar([0,3.8,a],[.12,.87,a+.1],.025,ds,4),e.post(.12,.76,a+.1,.12,.1,"#434c47",5)}},pivotTower(e){for(const t of[-1,1])e.bar([t*1.65,.61,0],[0,3.8,0],.11,oe,6),e.bar([t*1.58,.62,-.2],[t*1.58,.62,.2],.66,ds,12,!0),e.bar([t*1.58,.62,-.215],[t*1.58,.62,.215],.28,oe,10,!0);e.bar([-1.65,.61,0],[1.65,.61,0],.15,oe,6)},endGun(e){e.bar([0,0,-.2],[0,.31,.18],.1,oe,6),e.bar([0,.31,.18],[0,.58,1.13],.07,"#947658",7,!0)}});const Ka="#d7d8cf",En="#536c75",ri={s:1,m:1};function Pu(e,t){const a=t==="businessJet"||t==="airliner",o=t==="airliner",s=o?35:a?15:t==="twin"?13:10,r=o?37:a?16:t==="twin"?10:8,n=o?1.84:a?.86:.62,i=o?3.7:a?1.74:1.2,c=[[-1,.04],[-.82,.51],[-.53,.95],[-.25,1],[.57,1],[.81,.83],[.95,.47],[1,.12]],l=[[-1,.48],[-.75,.77],[-.45,1],[.22,1],[.7,.98],[.88,.95],[1,.92]],f=(u,p,g,v,m,x,b,M)=>{const y=M?M.map(([E,R])=>[R*v,E*x]):Array.from({length:7},(E,R)=>[Math.sin(R/6*Math.PI)*v,(R/6-.5)*2*x]),C=a?8:t==="twin"?7:12,T=y.map(([E,R])=>Array.from({length:C+1},(I,B)=>[u+Math.cos(-B/C*2*Math.PI)*E,p+Math.sin(-B/C*2*Math.PI)*E*m/v,g+R])),A=[],k=[];T.forEach((E,R)=>E.forEach((I,B)=>{if(A.push(...I),R&&B){const P=R*(C+1)+B;k.push(P-1,P,P-C-2,P,P-C-1,P-C-2)}})),e.add(W0(A,k),b)},d=[[-1,.06],[-.81,.2],[-.43,.48],[-.08,.87],[.18,1],[.35,.94],[.48,.79],[.82,.72],[.96,.59],[1,.3]];if(f(0,i,0,n,n,r*.5,Ka,o?c:a?null:d),e.box(n*(a?1.82:1.66),a?.16:.085,r*.5,0,i+.05,-r*.03,ri),o){const u=(p,g,v,m)=>e.add(W0([...p,...g,...v,...m],[0,1,2,0,2,3]),En);for(const p of[-1,1]){for(let b=0;b<13;b++){const M=r*(-.24+b*.042),y=[p*n*.974,i+n*.2,M-.16],C=[p*n*.974,i+n*.2,M+.16],T=[p*n*.924,i+n*.33,M+.16],A=[p*n*.924,i+n*.33,M-.16];p>0?u(A,T,C,y):u(y,C,T,A)}const g=[p*n*.79,i+n*.31,r*.395],v=[p*n*.58,i+n*.48,r*.413],m=[p*n*.1,i+n*.62,r*.432],x=[p*n*.12,i+n*.67,r*.403];p>0?u(x,m,v,g):u(g,v,m,x)}}else if(a)f(0,i+n*.68,r*.19,n*.79,n*.47,r*.047,En);else{f(0,i+n*.62,r*.096,n*.93,n*.88,r*.165,En,[[-1,.2],[-.68,.78],[-.24,1],[.43,.97],[1,.27]]);for(const u of[-1,1])e.bar([u*n*.93,i+.4,r*.09],[u*n*.72,i+.87,r*.075],.032,Ka,4)}const h=i+(t==="highWing"?n*.9:-n*.57);for(const u of[-1,1]){const p=u*s*.5,g=r*(a?.16:.12),v=a?-r*.19:-.32,m=a?[[0,g],[p*.82,v+g*.48],[p,v+g*.25],[p,v-g*.22],[u*s*.17,-g*.8],[0,-g]]:[[0,.78],[p*.82,.78],[p,.52],[p,-.52],[p*.8,-.75],[0,-.86]];e.plate(m,a?.22:.13,0,h,0,Ka,{rx:Math.PI/2}),e.plate([[0,-r*.31],[p*.36,-r*.41],[p*.36,-r*.46],[0,-r*.46]],.15,0,i+n*.35,0,Ka,{rx:Math.PI/2});const x=o?.6:a?.3:.23;if(e.bar([u*n*.6,i-.28,-.15*r],[u*n*1.55,x,-.14*r],o?.13:.055,oe,5),js(e,u*n*1.55,x,-r*.14,x,x*.68),a||t==="twin"){const b=u*(o?s*.22:a?n*1.36:s*.21),M=a&&!o?-r*.23:r*.09,y=o?h-.78:i,C=r*(o?.058:.105);f(b,y,M,n*.5,n*.52,C,"#c8c9c6",o?l:null),o&&e.bar([b,y,M+C-.04],[b,y,M+C+.015],n*.425,"#414749",8,!0),a||e.box(.09,1.55,.09,b,i,M+r*.1,ds,{rz:.33})}t==="highWing"&&e.bar([u*.43,i-.35,0],[u*s*.28,h,-.15],.045,oe,5)}e.plate([[-r*.04,0],[r*.035,0],[r*.078,r*.145],[r*.045,r*.15],[-r*.064,r*.037]],.18,0,i,-r*.39,ri,{ry:Math.PI/2}),e.bar([0,i-.28,r*.28],[0,.24,r*.29],.064,oe,6),js(e,0,o?.49:.22,r*.29,o?.49:.22,o?.27:.15),!a&&t!=="twin"&&e.box(.13,1.75,.1,0,i,r*.495,ds,{rz:.4})}function W0(e,t){const a=new ze;return a.setAttribute("position",new be(e,3)),a.setIndex(t),a.computeVertexNormals(),a}const ki=Object.fromEntries(["highWing","lowWing","twin","businessJet","airliner"].map(e=>[e,t=>Pu(t,e)]));for(const[e,t]of Object.entries({edgeBlue:"#315fb4",edgeAmber:"#e6b455",edgeLight:"#ede8c8",thresholdLight:"#47966d"}))ki[e]=a=>{a.post(0,-.09,0,.35,.065,"#cda742",6),a.post(0,.25,0,.12,.092,{c:t,m:7},8,.06)};Object.assign(ki,{papi(e){e.box(.9,.35,.67,0,.48,0,Ka),e.box(.73,.17,.04,0,.49,.34,{s:1,m:7});for(const t of[-.32,.32])e.post(t,-.06,0,.46,.05,oe,6)},windsock(e){e.post(0,-.15,0,5.6,.075,oe,8);for(let t=0;t<5;t++){const a=.2+t*.52;e.bar([0,5.44-a*.25,a],[0,5.44-(a+.53)*.25,a+.53],.34-t*.045,t%2?Ka:ri,8)}},airSign(e){e.box(1.65,.62,.27,0,.45,0,"#4e4640"),e.box(1.52,.47,.28,0,.46,0,"#ad372c");for(const t of[-.5,.48])e.post(t,-.07,0,.29,.054,oe,6),e.box(.19,.28,.29,t,.46,0,Ka)},locationSign(e){e.box(1.65,.62,.27,0,.45,0,"#d4aa43"),e.box(1.54,.5,.28,0,.45,0,"#272a29");for(const t of[-.5,.48])e.post(t,-.07,0,.29,.054,oe,6);for(const t of[-.11,.11])e.box(.045,.3,.29,t,.46,0,"#ecc149",{rz:t*2});e.box(.2,.045,.3,0,.44,0,"#ecc149")},tieDown(e){e.disc(0,.018,0,.24,"#9c9789",10),e.torus(0,.034,0,.1,.023,oe,{flat:!1,n:4,m:8})},beacon(e){e.post(0,-.15,0,9,.13,oe,8),e.box(1.1,.38,.48,0,8.95,0,"#747d73");for(const t of[-1,1])e.box(.13,.26,.36,t*.54,8.96,0,t<0?"#a3c9aa":Ka)}});const $t={c:"#ddd9cd",m:5},Bs={c:"#bcb8ae",m:5},Vo={s:1,m:1},Ts=(e,t=.78,a=.42)=>e.box(t,.2,a,0,.06,0,Bs),zu=e=>{e.plate([[-.29,-.13],[.29,-.13],[.29,.78],[.25,.87],[.14,.92],[-.14,.92],[-.25,.87],[-.29,.78]],.17,0,0,0,$t)},j1=e=>e.plate([[-.165,-.25],[.165,-.25],[.165,.54],[.13,.595],[0,.61],[-.13,.595],[-.165,.54]],.1,0,0,0,{c:"#f4f2e9",m:5}),Bn=(e,t,a,o,s)=>{js(e,t,a,o,s,s*.46),e.bar([t-s*.25,a,o],[t+s*.25,a,o],s*.48,"#b8ab7d",8,!0)};function Q0(e,t){const a=t?"#e3e1d7":Q1;e.bar([-.66,.69,0],[.66,.69,0],.72,a,14,!0);for(const o of[-.47,.47])e.bar([o-.018,.69,0],[o+.018,.69,0],.728,t?"#c7c6ba":"#91794b",14);if(!t)for(const o of[-1,1])for(const s of[.28,.52])e.bar([o*.664,.69,0],[o*.672,.69,0],s,s>.3?"#bc9d5b":"#a5864b",12,!0)}function V0(e,t){const a=t?7.8:6.2;e.box(2.34,1.94,a,0,1.47,0,"#d7d4c7"),e.box(2.22,.2,a-.12,0,2.51,0,"#e4e0d6"),e.box(2.36,.13,a-.12,0,1.24,0,Vo),e.box(.84,.19,1.15,0,2.67,.3,"#aaa99b");for(const o of[-1,1]){for(const s of[-a*.27,a*.12])e.box(.03,.57,1.28,o*1.18,1.94,s,"#536065");for(const s of t?[-2.3,2.5]:[-.9,-.12])js(e,o*1.04,.38,s,.39,.23)}if(t)e.box(1.99,.74,.04,0,1.94,a*.5,"#45565c");else for(const o of[-1,1])e.beam([o*.84,.48,a*.47],[0,.44,a*.71],.07,.09,oe)}function q1(e,t,a,o,s,r,n,i){const c=new Zo(1,0),l=c.attributes.position,f=i*2.4,d=Math.cos(f),h=Math.sin(f);for(let u=0;u<l.count;u++){const p=l.getX(u),g=l.getY(u),v=l.getZ(u),m=1+.19*Math.sin(8*p-11*v+i);l.setXYZ(u,t+(d*p+h*v)*s*m,a+g*r+.16*p*r,o+(d*v-h*p)*n*m)}c.computeVertexNormals(),e.add(c,{c:["#afb3af","#d0cdc1","#929b99","#c1c1b8"][Math.abs(i)%4],m:5})}function j0(e,t){e.plate([[-.45,-.66],[.45,-.66],[.45,-.31],[-.45,.57]],1,0,0,0,"#757a73");for(let a=0;a<t;a++)for(let o=0;o<3;o++){const s=(o-1)*.33,r=(a+.5+(o%2-.5)*.24)/t-.5,n=a*13+o*7;q1(e,s+.039*Math.sin(n),.43-s+.12*Math.sin(n+1),r,.23,.38,(.58+.09*Math.sin(n))/t,n)}}const $r={veteranTablet:j1,tablet:zu,slant(e){Ts(e),e.plate([[-.23,.14],[.23,.14],[.23,.6],[-.11,.72]],.67,0,0,0,$t,{ry:Math.PI/2})},marker(e){e.box(.65,.15,.39,0,.045,0,Bs),e.box(.5,.024,.29,0,.131,0,"#89826b")},cross(e){Ts(e),e.box(.16,1.08,.16,0,.62,0,$t),e.box(.6,.15,.17,0,.89,0,$t)},obelisk(e){Ts(e,.84,.78),e.box(.58,.38,.55,0,.29,0,$t),e.post(0,.46,0,1.5,.32,$t,4,.19),e.post(0,1.96,0,.25,.19,$t,4,0)},family(e){Ts(e,1.5,.56),e.plate([[-.64,.15],[.64,.15],[.64,.82],[.41,.96],[.19,.94],[0,1.02],[-.35,.93],[-.64,.85]],.26,0,0,0,$t)},columbarium(e){Ts(e,3.25,.91),e.box(3.1,1.67,.76,0,.94,0,Bs);for(let t=0;t<3;t++)for(let a=0;a<6;a++)e.box(.47,.46,.78,(a-2.5)*.51,.45+t*.51,0,$t);e.box(3.3,.14,.94,0,1.85,0,Bs)},mausoleum(e){e.box(3.4,2.72,4.2,0,1.28,0,Bs),e.plate([[-1.9,2.62],[1.9,2.62],[0,3.38]],4.6,0,0,0,$t),e.box(.97,1.97,.08,0,.96,2.13,"#59615a");for(const t of[-1.37,1.37])e.post(t,-.03,2.14,2.7,.17,$t,8)},flag(e){e.post(0,-.12,0,6.2,.066,oe,7),e.box(1.32,.74,.025,.69,5.55,0,"#d8d3c5");for(let t=0;t<6;t++)e.box(1.32,.064,.032,.69,5.23+t*.12,0,"#9b4a43");e.box(.57,.4,.04,.31,5.71,0,"#445873")},bollard(e){e.post(0,-.11,0,.92,.11,"#aaa386",10),e.post(0,.56,0,.1,.115,"#d5b457",10)},launchSign(e){e.post(0,-.08,0,1.94,.048,oe,6),e.box(.64,.55,.045,0,1.6,0,"#436174"),e.box(.36,.13,.05,0,1.58,0,"#dedccd",{rz:-.17})},cap(e){e.box(1,1,1,0,.5,0,"#a4a196")},jettyLight(e){e.post(0,-.12,0,2.15,.13,oe,8),e.post(0,1.88,0,.52,.22,"#c8c5ac",8),e.post(0,2.4,0,.12,.25,"#8f5043",8,.12)},rubble(e){e.box(.8,1.16,1,0,-.12,0,"#797d76");for(let t=0;t<3;t++)for(const a of[-1,1]){const o=t*7+a;q1(e,a*.23+.035*Math.sin(o),.76+.12*Math.sin(o*2),(t-1+a*.13)/3,.34,.4,.208,o)}},armour:e=>j0(e,3),armourFine:e=>j0(e,5),roundBale:e=>Q0(e,!1),wrappedBale:e=>Q0(e,!0),squareStack(e){for(let t=0;t<3;t++)for(let a=0;a<3-t;a++){const o=(a-(2-t)/2)*1.04,s=.34+t*.72;e.box(1.01,.69,2.1,o,s,0,Q1);for(const r of[-.67,.67])e.box(1.02,.7,.025,o,s,r,"#867443")}},binFittings(e){e.lathe([[1.025,.999],[.078,1.354]],oe,28),e.post(0,1.35,0,.04,.087,"#737d7c",8,.066);for(let t=1;t<9;t++)e.bar([0,t/9,0],[0,t/9+.009,0],1.006,"#939a96",28);for(const t of[-.055,.055])e.bar([t,.025,1.028],[t,1.06,1.028],.007,oe,4);for(let t=0;t<12;t++)e.bar([-.055,.06+t*.083,1.028],[.055,.06+t*.083,1.028],.005,oe,4)},grainBin(e){for(let t=0;t<6;t++){const a=t*Math.PI/3,o=2.1*Math.cos(a),s=2.1*Math.sin(a);e.bar([o,-.15,s],[o,1.35,s],.13,oe,5)}e.lathe([[.35,.19],[.35,.38],[2.68,1.37]],oe,20),e.bar([0,1.37,0],[0,5.9,0],2.68,oe,20),e.lathe([[2.68,5.9],[2.81,5.94],[.24,7.23]],"#9b9d98",20),e.post(0,7.21,0,.12,.27,"#717c7e",10,.23);for(let t=0;t<6;t++)e.bar([0,1.71+t*.75,0],[0,1.76+t*.75,0],2.7,"#89908d",20);for(const t of[-.23,.23])e.bar([t,.28,2.73],[t,6.12,2.73],.033,oe,5);for(let t=0;t<14;t++)e.bar([-.23,.53+t*.37,2.73],[.23,.53+t*.37,2.73],.025,oe,4)},trough(e){e.lathe([[.64,0],[.77,.57],[.72,.63],[.66,.56],[.55,.14]],oe,12),e.disc(0,.5,0,.65,"#697773",12)},feedBunk(e){for(const t of[-1.6,1.6])e.box(.86,.48,.18,0,.19,t,"#99968b");e.box(.84,.14,4.2,0,.46,0,"#968d73");for(const t of[-.43,.43])e.box(.12,.42,4.2,t,.62,0,"#aaa291",{rz:t*.65})},panel(e){for(const t of[-1.65,1.65])e.post(0,-.12,t,1.64,.055,oe,6);for(let t=0;t<5;t++)e.bar([0,.29+t*.28,-1.65],[0,.29+t*.28,1.65],.035,oe,5)},windmill(e){for(const t of[-1,1])for(const a of[-1,1])e.bar([t,-.12,a],[t*.18,6.85,a*.18],.06,oe,5);for(let t=0;t<12;t++){const a=t*Math.PI/6;e.box(.29,1.32,.05,-Math.sin(a)*.93,7.05+Math.cos(a)*.93,.34,oe,{rz:a})}e.beam([0,6.98,0],[0,6.98,-2.38],.07,.09,oe),e.box(.08,.81,.95,0,7,-2.07,"#989b92")},silage(e){for(const t of[-3.2,3.2])e.box(.24,1.86,11,t,.84,0,"#aaa698");e.box(6.4,1.86,.24,0,.84,-5.42,"#aaa698"),e.plate([[-3,.02],[3,.02],[2.6,1.28],[.7,1.73],[-2.4,1.5]],8.3,0,0,-1.12,"#80816b")},tractor(e){e.box(1.35,.82,2.8,0,.98,0,Vo),e.box(1.25,.73,1.44,0,1.53,.73,Vo),e.box(1.44,1.06,1.38,0,2.06,-.67,"#63777a"),e.box(1.57,.13,1.51,0,2.66,-.67,Vo);for(const t of[-1,1])Bn(e,t*.86,.8,-.8,.81),Bn(e,t*.76,.51,.98,.52);e.post(.4,1.77,.45,.78,.068,ds,6)},wagon(e){e.box(2.36,.21,5,0,1.03,0,ho);for(const t of[-1.13,1.13])e.box(.13,.69,4.95,t,1.47,0,ho);for(const t of[-1,1])for(const a of[-1.56,1.55])Bn(e,t*1.01,.5,a,.51)},planter(e){e.box(5.8,.22,.29,0,.91,0,oe);for(let t=0;t<6;t++){const a=(t-2.5)*.91;e.post(a,.82,0,.62,.19,Vo,6,.32),js(e,a,.31,-.35,.32,.16)}e.beam([0,.87,0],[0,.55,1.65],.18,.17,oe)},tent(e){e.plate([[-1.42,-.04],[1.42,-.04],[.27,1.52],[-.24,1.52]],2.92,0,0,0,Vo),e.plate([[-.72,0],[.72,0],[0,1.03]],.022,0,0,1.47,"#4e5246")},trailer:e=>V0(e,!1),motorhome:e=>V0(e,!0),hookup(e){e.post(0,-.1,0,.74,.09,oe,6),e.box(.36,.46,.25,0,.76,0,"#9eaa94"),e.box(.16,.15,.04,0,.77,.14,"#626962")},lifeguard(e){for(const t of[-1,1])for(const a of[-.82,.82])e.box(.14,2.36,.14,t,1.07,a,ho);e.box(2.75,.19,2.46,0,2.21,0,ho),e.box(2.28,1.37,1.86,0,2.93,0,"#babca4"),e.box(2.31,.53,1.9,0,3.44,0,"#617779"),e.box(2.92,.18,2.54,0,3.87,0,"#b6a792",{rz:.09});for(let t=0;t<7;t++)e.box(.81,.09,.15,0,.25+t*.3,1.78-t*.085,ho)},duneFence(e){for(let t=0;t<13;t++)e.box(.055,.89,.036,(t-6)*.12,.39,0,ho,{rz:.014*Math.sin(t)});for(const t of[.23,.64])e.bar([-.8,t,0],[.8,t,0],.012,oe,4)}};for(const e of["tablet","slant","marker","cross","family","obelisk"])$r[e+"Row"]=t=>{for(const a of[-2.35,0,2.35]){const o=t.parts.length;$r[e](t);for(const s of t.parts.slice(o))s.translate(a,0,0)}};$r.veteranRow=e=>{for(let t=0;t<6;t++){const a=e.parts.length;j1(e),e.parts[a].rotateY(Math.PI/2).translate(0,0,(t-2.5)*2.35)}};const q0=new WeakSet;function Y0(e){const t=e.geometry.attributes.uv;for(let r=0;r<t.count;r++)t.setY(r,-1);const a=e.material;if(!a||q0.has(a))return e;q0.add(a);const o=a.onBeforeCompile,s=a.customProgramCacheKey.bind(a);return a.onBeforeCompile=function(r,n){o.call(this,r,n),r.vertexShader=r.vertexShader.replace("#include <project_vertex>",`if (uv.y<-.5) transformed.y+=position.z*aVariant.y;
#include <project_vertex>`).replace("vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;","vec3 at=(modelMatrix*instanceMatrix*vec4(uv.y<-.5?transformed:vec3(0.),1.)).xyz;").replace("if (vDissolve<=0.)","if (uv.y>=-.5 && vDissolve<=0.)")},a.customProgramCacheKey=()=>s()+"|ruralRow",e}function Lu({make:e}){const t={};for(const[a,o]of Object.entries({...Ps,...ki,...$r})){const s=new Yt;o(s);const r=/^(plasticulture|bare)(B|End)?$/.test(a),n=r||a.startsWith("vine")?125:a.startsWith("veteran")?195:/pivot|airliner|beacon|grainBin|rubble|jettyLight|businessJet/.test(a)?560:/Wing|twin|windmill|mausoleum/.test(a)?360:180,i=e(s.build(),n,!r);if(r){const[,c,l]=a.match(/^(plasticulture|bare)(B|End)?$/),f=new Yt;Fr(f,c,0,!1,l==="End"),i.parts=[Y0(e(f.build(),125,!1)),Y0(e(i.geometry,100,!1))]}(a==="pivotSpan"||a==="veteranRow")&&(i.wire=!0),t["rural."+a]=i}return t}const Fu=["triangle","sail","hip","gable","umbrella","pavilion","gazebo","pergola","bandshell"],Nu=e=>e==="triangle"?[[-2.9,-2.9],[2.9,-2.9],[0,2.9]]:e==="umbrella"?[[-2.75,0]]:e==="gazebo"?Array.from({length:8},(t,a)=>[2.85*Math.cos(a*Math.PI/4),2.85*Math.sin(a*Math.PI/4)]):e==="bandshell"?[[-2.9,-2.6],[2.9,-2.6]]:[[-2.9,-2.9],[2.9,-2.9],[2.9,2.9],[-2.9,2.9]],Ou=(e,t)=>e==="triangle"||e==="sail"?3+(t%2?-.36:.36):e==="umbrella"?3.55:3,dt={c:"#a6b0b2",m:K},Gt={c:"#41484d",m:K},Rn={c:"#95754f",m:ut},kn={s:4,m:we},Uu={s:3,m:K},Hu={s:3,m:Q},K0={c:"#b5b1a7",m:wt};function Gu(e,t){const a=(s,r,n)=>e.sheet([[s,r],[n,n]],.045,kn);if(t==="pergola"){const s={s:4,m:ut};for(const r of[-2.9,2.9])e.box(6.3,.2,.15,0,3.03,r,s);for(let r=-5;r<=5;r++)e.box(.13,.23,6.4,r*.58,3.22,0,s);return}if(t==="bandshell"){const s=[];for(let r=0;r<=9;r++){const n=r*Math.PI/9;s.push([[-3*Math.cos(n),.08+3.95*Math.sin(n),3],[-2.95*Math.cos(n),.08+3.75*Math.sin(n),-.5],[-2.7*Math.cos(n),.08+3*Math.sin(n),-3]])}e.sheet(s,.09,kn);for(let r=1;r<9;r++)a(s[r][2],s[r+1][2],[0,0,-3]);return}if(t==="sail"||t==="triangle"){const s=Nu(t),r=s.map(([i,c],l)=>[i,Ou(t,l),c]),n=[0,2.88,t==="triangle"?-1:0];for(let i=0;i<s.length;i++){const c=r[i],l=r[(i+1)%s.length],f=c.map((d,h)=>(d+l[h])*.5);f[0]*=.89,f[2]*=.89,f[1]-=.13,a(c,f,n),a(f,l,n)}return}if(t==="umbrella"||t==="gazebo"){for(let s=0;s<8;s++){const r=n=>[3*Math.cos(n*Math.PI/4),3,3*Math.sin(n*Math.PI/4)];a(r(s),r(s+1),[0,3.95,0]),e.bar(r(s),[0,3.91,0],.033,Gt,4)}t==="umbrella"&&e.beam([-2.75,3.52,0],[0,3.9,0],.09,.11,Gt);return}const o=t==="hip"?1.35:3.14;for(const s of[-1,1])e.sheet([[[-3.14,3,3.14*s],[3.14,3,3.14*s]],[[-o,4,0],[o,4,0]]],.07,t==="pavilion"?{s:4,m:K}:kn);for(const s of[-1,1]){t==="hip"&&a([s*3.14,3,-3.14],[s*3.14,3,3.14],[s*o,4,0]),e.beam([s*2.9,2.95,-3],[s*2.9,2.95,3],.12,.14,Gt);for(const r of[-1,1])e.beam([s*2.9,3,r*2.9],[s*o,3.94,0],.09,.12,Gt)}}function Wu(e,t){for(let a=0;a<t;a++){const o=(t/2-a-.5)*.76,s=.45+a*.285;e.box(5.96,.085,.29,0,s,o,Uu),e.box(5.96,.065,.39,0,s-.27,o+.23,dt)}for(const a of[-2.6,0,2.6])e.beam([a,.08,t*.38],[a,t*.285+.08,-t*.38],.095,.13,Gt),e.box(.11,t*.285,.11,a,t*.1425,-t*.38+.2,Gt),e.box(.08,1.05,.08,a,t*.285+.63,-t*.38,dt);for(const a of[.72,1.14])e.box(6,.055,.055,0,t*.285+a,-t*.38,dt)}function Qu(e,t){const a=[],o=t?10:7;for(let s=0;s<=14;s++){const r=s/14,n=.38+4.1*(1-r*r*(3-2*r)),i=1.35*Math.sin(r*Math.PI*2),c=10*r,l=1.35*Math.PI*2*Math.cos(r*Math.PI*2),f=Math.hypot(l,10);a.push(Array.from({length:o+1},(d,h)=>{const u=t?h/o*Math.PI*2:(h/o-.5)*Math.PI*1.05,p=.66*Math.sin(u);return[i+p*10/f,n+.66*(1-Math.cos(u)),c-p*l/f]})),[0,4,8,12].includes(s)&&e.post(i,-.16,c,n+.14,.095,dt,6)}e.sheet(a,.055,Hu)}function Vu(e){for(const[t,a,o,s,r,n]of[[-.11,-.08,.39,.61,0,"#647b3f"],[.22,-.04,.31,.45,2,"#70884c"],[.02,.23,.29,.36,4,"#859551"]]){const i=[],c=[],l=[],f=(u,p,g,v)=>{i.push(u,p,g),l.push(v)};for(let u=0;u<6;u++){const p=u*Math.PI/3+r,g=Math.cos(p),v=Math.sin(p),m=o*(.88+.12*Math.cos(5*p+r)),x=s*(.62+.17*Math.sin(p*2+r));f(t+g*m,-.035,a+v*m,.32),f(t+g*m*.85,x,a+v*m*.85,.77+.14*g);const b=u*2,M=(b+2)%12;c.push(b,b+1,M,M,b+1,M+1,b+1,12,M+1)}f(t+.045,s,a-.035,1.15);for(let u=0;u<4;u++){const p=u*Math.PI/2+r,g=Math.cos(p),v=Math.sin(p),m=o*.51,x=s*(.34+.08*v),b=l.length;f(t+g*m+.066*v,x,a+v*m-.066*g,.73),f(t+g*m-.066*v,x,a+v*m+.066*g,.84),f(t+g*o,s*(.89+.14*g),a+v*o,1.38),c.push(b,b+2,b+1)}const d=new ze;d.setAttribute("position",new be(i,3)),d.setIndex(c),e.add(d,n);const h=d.attributes.color.array;for(let u=0;u<h.length;u++)h[u]*=l[Math.floor(u/3)]}}function ju({make:e}){const t={},a=(o,s,r=340)=>{const n=new Yt;s(n),t[o]=e(n.build(),r,!0)};for(const o of Fu)a("shade."+o,s=>Gu(s,o),460);a("shade.post",o=>o.post(0,0,0,1,.095,Gt,8)),a("shade.timberPost",o=>o.box(.18,1,.18,0,.5,0,Rn));for(const o of[3,5,10,15])a("grandstand.rows"+o,s=>Wu(s,o),530);a("grandstand.access",o=>{o.sheet([[[-1,.05,2.5],[1,.05,2.5]],[[-1,.38,-.8],[1,.38,-.8]]],.09,dt);for(let s=0;s<5;s++)o.box(2,.18,.35,0,.43+s*.19,-1.02-s*.34,dt);for(const s of[-1,1]){for(const[r,n]of[[.02,2.45],[.35,-.8],[1.24,-2.46]])o.post(.88*s,r,n,.84,.033,dt,5);o.bar([.88*s,.86,2.45],[.88*s,1.19,-.8],.036,dt,6),o.bar([.88*s,1.19,-.8],[.88*s,2.08,-2.46],.036,dt,6)}}),a("street.noticeboard",o=>{for(const s of[-1,1])o.box(.13,2.15,.13,s*.85,.89,0,Rn);o.box(1.8,1.12,.13,0,1.32,0,Rn),o.box(1.58,.9,.025,0,1.32,.078,"#64573e");for(const[s,r,n,i]of[[-.48,1.34,.36,.56],[-.04,1.43,.41,.4],[.46,1.28,.32,.56]])o.box(n,i,.014,s,r,.102,"#d8cfb2");o.box(2.04,.12,.44,0,1.94,0,Gt)}),a("grandstand.pressBox",o=>{o.box(5.1,2.15,2.1,0,1.08,0,K0),o.box(4.75,.85,.04,0,1.28,1.065,Gt),o.box(5.45,.14,2.5,0,2.22,0,dt)}),a("street.flexPost",o=>{o.post(0,-.03,0,.1,.13,Gt),o.post(0,.06,0,.79,.05,{s:1,m:Q}),o.post(0,.63,0,.12,.052,"#b9bfbc")},150),a("street.separator",o=>o.plate([[-1,0],[1,0],[.87,.13],[-.87,.13]],.3,0,-.015,0,K0),180),a("street.chevron",o=>{o.post(0,-.2,0,1.65,.044,dt,6),o.box(.67,.75,.04,0,1.45,0,"#e3b325"),o.plate([[-.21,-.31],[-.03,-.31],[.24,0],[-.03,.31],[-.21,.31],[.04,0]],.012,0,1.45,.024,"#28292b")},250),a("street.treegrate",o=>{const s={c:"#2f2d2a",m:K};o.box(1.34,.012,1.34,0,.006,0,"#3a3029");for(const r of[-1,1])o.box(1.42,.03,.06,0,.015,r*.68,s),o.box(.06,.03,1.42,r*.68,.015,0,s);for(let r=-4;r<=4;r++)Math.abs(r)>1&&o.box(1.3,.022,.035,0,.011,r*.14,s);for(const r of[-1,1])o.box(.42,.022,.035,r*.44,.011,-.14,s),o.box(.42,.022,.035,r*.44,.011,.14,s),o.box(.42,.022,.035,r*.44,.011,0,s);o.torus(0,.012,0,.24,.025,s,{n:4,m:16})},140),a("street.shrub",Vu,200),a("aquatic.block",o=>{o.box(.44,.48,.43,0,.24,0,dt),o.box(.67,.08,.72,0,.53,0,{s:3,m:Q},{rx:.1}),o.bar([-.2,.38,.28],[.2,.38,.28],.024,Gt)});for(const o of[!0,!1])a(o?"aquatic.tube":"aquatic.flume",s=>Qu(s,o));return a("aquatic.tower",o=>{for(const s of[-.85,.85])for(const r of[-.85,.85])o.post(s,-.22,r,4.72,.075,dt,6);o.box(1.95,.14,1.95,0,4.45,0,Gt);for(const s of[-.92,.92])o.box(.04,1,.04,s,5,-.9,dt),o.box(.04,1,.04,s,5,.9,dt),o.box(.06,.06,1.9,s,5.5,0,dt);for(let s=0;s<14;s++)o.box(.8,.05,.25,0,.28+s*.3,-3.5+s*.19,dt)}),t}const qu=`
varying vec3 vPlace;varying vec3 vFace;
float bHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+vec2(1,1)),f.x),f.y);}
`;function In(e,t,a){wa(e,t==="railPanel"?"walk":"thing");const o=t==="bridge",s=o?"varying vec2 vWallEdge;":"";return o&&(e.defaultAttributeValues={aWallEdge:[0,0]}),e.onBeforeCompile=r=>{r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vPlace;varying vec3 vFace;`+s+(o?"attribute vec2 aWallEdge;":"")).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vPlace=(modelMatrix*vec4(transformed,1.)).xyz;vFace=objectNormal;`+(o?"vWallEdge=aWallEdge*.01;":"")),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
${qu}${s}`).replace("#include <color_fragment>",`#include <color_fragment>
{${a}}`)},e.customProgramCacheKey=()=>t,e}function Yu(){const e=wa(new Ma({color:"#6f6a64",roughness:.42,metalness:.6}),"wall");return e.defaultAttributeValues={uv:[0,0]},e.onBeforeCompile=t=>{t.vertexShader=`varying vec2 vGroove;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vGroove=uv;`),t.fragmentShader=`varying vec2 vGroove;
`+t.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      float blur=clamp(.5*fwidth(vGroove.x),.015,.5);
      if(vGroove.y>.5) {
        float head=1.-smoothstep(.18-blur,.18+blur,abs(vGroove.x-.65));
        float seal=mix(.26,.045,smoothstep(.12,.22,vGroove.x));
        diffuseColor.rgb*=mix(seal,1.75,head);
      }`)},e.customProgramCacheKey=()=>"railSteel",e}function Ku(){return{bridge:In(new bt({color:"#b4afa4"}),"bridge",`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      float far=smoothstep(60.,220.,length(vViewPosition));
      float grain=bNoise(w*3.1),broad=bNoise(w*.35+3.);
      float run=bNoise(vec2(w.x*1.3,w.y*.12))*step(f.y,.7);
      float shelter=1.-.24*smoothstep(.45,.95,-vFace.y);
      if (vWallEdge.x+vWallEdge.y>.1) {
        // Continuous cap, recessed drip line and damp base. Group pours
        // on the world grid, so a new tile never resets a wall's joints.
        float px=clamp(fwidth(w.x),.008,.35),d=vWallEdge.y;
        vec2 seam=abs(fract(w.x/vec2(3.,12.)+.5)-.5)*vec2(3.,12.);
        vec2 joint=(1.-smoothstep(vec2(.008),vec2(.025+px),seam))*(1.-smoothstep(.025,.2,px));
        float cap=1.-smoothstep(.15,.22,d);
        float lip=1.-smoothstep(.025,.09+px*.4,abs(d-.23));
        float foot=1.-smoothstep(.58,.96,vWallEdge.x);
        shelter*=max(.42,1.+.23*cap-.36*lip-.32*foot-(1.-cap)*dot(joint,vec2(.22,.27)));
      } else grain=.5*(grain+bNoise(w*9.));
      diffuseColor.rgb*=shelter*mix(mix(.9,1.06,grain)*mix(.9,1.04,broad)*mix(1.,.86,run*run),.93,far);`),railSteel:Yu(),bridgeSteel:In(new bt({vertexColors:!0}),"bridgeSteel",`
      vec3 f=abs(vFace);
      vec2 w=f.y>.7?vPlace.xz:f.x>f.z?vPlace.zy:vPlace.xy;
      diffuseColor.rgb*=mix(.82,1.1,bNoise(w*2.3))*mix(.94,1.04,bNoise(w*14.));`),railPanel:In(new bt({color:"#aca69a",polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),"railPanel",`
      diffuseColor.rgb*=mix(.85,1.08,bNoise(vPlace.xz*5.))*mix(.9,1.05,bNoise(vPlace.xz*.8));`)}}const qs=(e,t)=>{e=e.index?e.toNonIndexed():e;const a=new Ke(t),o=e.attributes.position.count,s=new Float32Array(o*3);for(let r=0;r<o;r++)s.set([a.r,a.g,a.b],r*3);return e.setAttribute("color",new pe(s,3)),e.deleteAttribute("uv"),e},Ys=(e,t,a,o,s=0,r=0,n=0)=>e.applyMatrix4(new xe().compose(new V(t,a,o),new on().setFromEuler(new Bl(s,r,n)),new V(1,1,1))),zs=(e,t,a,o,s=0,r=0,n=0,i=0,c=0,l=0)=>Ys(qs(new Js(e,t,a),o),s,r,n,i,c,l),Pn=(e,t,a,o=0,s=0,r=0,n=10)=>Ys(qs(new mt(e,e,t,n),a),o,s+t/2,r);function Xu(e){const t=new Js(2.6,.14,.23),a=[...t.index.array];return a.splice(18,6),t.setIndex(a),Ys(qs(t,"#4f4136"),0,-.035,e)}const X0=e=>[1,-1].flatMap(t=>[zs(1.22,.23,.025,"#efeee8",0,e,.07,0,0,t*.785),zs(1.22,.03,.027,"#a6161c",0,e,.071,0,0,t*.785)]);function Zu(){const e=o=>wa(er(new bt({vertexColors:!0}),o),"thing"),t=(o,s,r=!0)=>{const n=Gl(o);return n.computeBoundingSphere(),{geometry:n,material:e(s),range:s,castShadow:r}},a=[-.42,.42].flatMap(o=>[Ys(qs(new mt(.21,.21,.03,18),"#111214"),o,2.35,.1,Math.PI/2),Ys(qs(new mt(.1,.1,.06,14),"#5a0f12"),o,2.35,.13,Math.PI/2)]);return{"rail.ties":t([0,1,2,3].map(o=>Xu((o-1.5)*.56)),230,!1),"rail.crossbuck":t([Pn(.045,3.1,"#9ba0a2"),...X0(2.75)],170),"rail.gate":t([Pn(.3,.32,"#8f8d87",0,-.05),Pn(.075,3.5,"#a9adad"),...X0(3.15),zs(1.05,.08,.08,"#222427",0,2.35,.02),...a,zs(.34,.62,.3,"#b9bcbc",.2,1.05,0),zs(.5,.2,.04,"#efeee8",0,2.78,.07)],320)}}async function Ng({scene:e,renderer:t,base:a,quality:o,radius:s,crew:r}){const n=new o2({scene:e,renderer:t,radius:s,crew:r});try{const[i,c,l]=await Promise.all([Y2(t,e,{url:a+"assets/sky/daylight.hdr"}),s2(t,a+"assets/ground/"),ad({renderer:t,quality:o,base:a+"assets/vegetation/"})]);return{world:n,sky:i,textures:c,prototypes:l}}catch(i){n.writer?.terminate();for(const c of[...n.workers,...n.distance,...n.scouts,n.net])c.terminate();throw i}}function Og(e,t){const a={...Ku(),water:Di(e,{mirror:t}),...u5(e,{mirror:t}),...Th({uniforms:{uNight:de.uNight}}),...Sd({uniforms:{uTime:e,uNight:de.uNight}})},o=J5(),s=Bi(),r={...o.kinds,...Uh(a),...hu(s),...wu(s),...Cu(s),...Iu(s),...Lu(s),...ju(s),...Zu(),...h5(e)};return{materials:a,props:o,kinds:r}}function Ug(e,t,a){k2(e,[...new Set([...Object.entries(t).filter(([o])=>!/^bldgProp/.test(o)).map(([,o])=>o),...r2.map(o=>a.get(o,null)),a.paint,a.wear])].filter(o=>o?.isMaterial).map(o=>({material:o})))}function Hg({scene:e,sky:t,sun:a,view:o,plants:s}){s.measureSky=function(){this.environment=e.environment,this.intensity=e.environmentIntensity,[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((n,i)=>t.probe.sh.getIrradianceAt(new V(...n),this.prototypes.uniforms.uSky.value[i]).multiplyScalar(t.probe.intensity))};const r=s.prototypes.uniforms.uMinAmbient.value.clone();return(n,i)=>{t.setHour(n,i?.centerLat??40),a.set(t.light.direction,t.light.colour,t.light.intensity),o.light(t),s.setSun(t.light.direction),s.prototypes.uniforms.uMinAmbient.value.copy(r).multiplyScalar(1-t.night*.82),s.measureSky()}}const Z0={low:[[34,1024],[130,1024],[420,1024]],balanced:[[38,2048],[150,2048],[520,2048]],high:[[42,4096],[170,4096],[640,4096]]},Ju=[1,1,3],_u=64;function Gg(e,t,a="balanced",o=[1,.95,.86],s=3.4){const r=Z0[a]??Z0.balanced;t=t.clone();const n=new V,i=new V,c=()=>{n.crossVectors(Math.abs(t.y)>.99?new V(0,0,1):new V(0,1,0),t).normalize(),i.crossVectors(t,n).normalize()};c();const l=r.map(([p,g],v)=>{const m=new Pc(new Ke(...o),v===0?s:1e-6);m.castShadow=!0,m.shadow.mapSize.set(g,g);const x=m.shadow.camera;return x.left=x.bottom=-p,x.right=x.top=p,x.near=1,x.far=Math.min(p*2+900,p*3+450),m.shadow.bias=-4e-5-12e-5*v,m.shadow.normalBias=p*2/g*1.35,m.shadow.autoUpdate=!1,m.shadow.needsUpdate=!0,e.add(m,m.target),{light:m,half:p,size:g,texel:p*2/g,x:NaN,y:NaN,w:NaN,again:0,behind:x.far-p-450,far:x.far,drawn:-1e9,stale:[],owed:!1}});A2(l,n,i,t);const f=new V,d={right:n,top:i,direction:t};let h=0;const u=(p,g,v,m)=>{Object.assign(p,{x:g,y:v,w:m,drawn:h,owed:!1}),p.stale.length=0,p.light.target.position.set(0,0,0).addScaledVector(n,g).addScaledVector(i,v).addScaledVector(t,m),p.light.position.copy(p.light.target.position).addScaledVector(t,p.half+450),p.light.target.updateMatrixWorld(),p.light.updateMatrixWorld(),p.light.shadow.needsUpdate=!0};return{cascades:l,direction:t,set(p,g,v){const m=!t.equals(p);t.copy(p),m&&c();for(const[x,b]of l.entries())b.light.color.copy(g),x===0&&(b.light.intensity=v),m&&(b.x=b.y=b.w=NaN);m&&M2()},update(p,g,...v){h++;const m=v.reduce(g1,!1),x=m===!0,b=m||null;let M=!1;l.forEach((y,C)=>{f.copy(p).addScaledVector(g,y.half*(C===0?.45:.4));const T=y.texel*(C===0?1:C===1?y.size/32:32),A=f.dot(n),k=f.dot(i),E=Math.round(A/T)*T,R=Math.round(k/T)*T,I=Math.round(f.dot(t)/24)*24;C===1&&(y.light.shadow.radius=1+(A-E)/y.half,l[2].light.shadow.radius=1+(k-R)/y.half);const B=E!==y.x||R!==y.y||I!==y.w;if(Math.hypot(E-y.x,R-y.y)<T*1.6||(y.again=3),C===1&&(M=B),C===2&&B&&M&&I===y.w&&!m&&!y.again&&!y.owed&&!y.stale.length&&!y.deferred){y.deferred=!0;return}if(y.deferred=!1,C===0||B||x||y.again){y.again&&y.again--,u(y,E,R,I);return}const P=l.slice(0,C);if(b)for(let O=0;O<b.length;O+=4){const w=b.slice(O,O+4);Ed(y,w,d)&&(P.some(S=>h0(S,w,d,y.texel))?y.stale.push(w):y.owed=!0)}!y.owed&&y.stale.some(O=>!P.some(w=>h0(w,O,d,y.texel)))&&(y.owed=!0),(y.owed&&h-y.drawn>=Ju[C]||y.stale.length>_u)&&u(y,E,R,I)})},dispose(){for(const{light:p}of l)e.remove(p,p.target),p.dispose()}}}function $u(e,t,a){if(!a?.mPerDegLat)return[e,t];const o=a.centerLat-t/a.mPerDegLat;return[(a.centerLon+e/a.mPerDegLon)*111320*Math.cos(o*Math.PI/180),-o*110574]}function e3(e,t,a){let o=!1;for(let s=0,r=a.length-1;s<a.length;r=s++){const n=a[s],i=a[r];n[1]>t!=i[1]>t&&e<(i[0]-n[0])*(t-n[1])/(i[1]-n[1])+n[0]&&(o=!o)}return o}function t3(e){let t=null;for(let a=0;a<e.length;a++){const o=e[a],s=e[(a+1)%e.length],r=Math.hypot(s[0]-o[0],s[1]-o[1]);if(r<.4)continue;const n=(s[0]-o[0])/r,i=(s[1]-o[1])/r;let c=1/0,l=-1/0,f=1/0,d=-1/0;for(const[u,p]of e){const g=u*n+p*i,v=-u*i+p*n;c=Math.min(c,g),l=Math.max(l,g),f=Math.min(f,v),d=Math.max(d,v)}const h=(l-c)*(d-f);if(!t||h<t.area-1e-6){const u=(c+l)/2,p=(f+d)/2;t={area:h,angle:Math.atan2(i,n),cx:u*n-p*i,cz:u*i+p*n,w:l-c,d:d-f}}}if(!t){const[a,o]=e[0];t={area:0,angle:0,cx:a,cz:o,w:0,d:0}}return t.d>t.w&&(t.angle+=Math.PI/2,[t.w,t.d]=[t.d,t.w]),t}function a3(e,t,a){const o=Math.cos(a),s=Math.sin(a);return{cx:e,cz:t,c:o,s,angle:a,world:(r,n)=>[e+r*o-n*s,t+r*s+n*o],local:(r,n)=>[(r-e)*o+(n-t)*s,-(r-e)*s+(n-t)*o],dir:(r,n)=>[r*o-n*s,r*s+n*o],localDir:(r,n)=>[r*o+n*s,-r*s+n*o]}}const zn=1.5;function o3({data:e,size:t,bounds:a},o,s){const r=(a[2]-a[0])/t,n=(o-a[0])/r,i=(s-a[1])/r,c=Math.max(0,Math.min(t-1,Math.floor(n))),l=Math.max(0,Math.min(t-1,Math.floor(i))),f=t*t*4,d=(l*t+c)*4;if(e.length<f*4)return{bed:-zn,trunk:null,edge:4};const h=v=>{const m=Math.max(0,Math.min(t-2,Math.floor(n-.5))),x=Math.max(0,Math.min(t-2,Math.floor(i-.5))),b=Math.max(0,Math.min(1,n-.5-m)),M=Math.max(0,Math.min(1,i-.5-x)),y=(C,T)=>e[v+(T*t+C)*4];return(y(m,x)*(1-b)+y(m+1,x)*b)*(1-M)+(y(m,x+1)*(1-b)+y(m+1,x+1)*b)*M},u=f*3+d,p=e[u+2];let g=null;if(p%51){const v=a[0]+(c+.5)*r+(e[u]-128)/32,m=a[1]+(l+.5)*r+(e[u+1]-128)/32;g={d:Math.hypot(o-v,s-m),r:((p-1)%51+1)/20,kind:Math.floor((p-1)/51)+1}}return{bed:h(f*3+3)/255*2*zn-zn,trunk:g,edge:(h(f*2+2)-128)/32}}const xs=(e,t,a)=>({key:e,label:t,type:"choice",choices:a.map(o=>({label:o,value:o})),default:a[0],set:"seeded"});xs("paint","Paint",["green","red","blue","cream"]);xs("film","Wrapping film",["white","green","black"]);xs("finish","Finish",["galvanized","weathered","painted"]);xs("face","Sign face",["holding","location"]);xs("phase","Rotor position",["broadside","diagonal","end-on"]);xs("fabric","Fabric",["blue","sage","red","sand"]);const s3=`
    if (B.w>.02) {
      float rowContrast=0.;
      if (coverMarks>0.) {
        vec2 texel=(w-coverBox.xy)*coverBox.zw*coverMarks;
        ivec2 cell=ivec2(clamp(floor(texel),vec2(0.),vec2(coverMarks-1.)));
        vec3 row=floor(texelFetch(cover,ivec3(cell,3),0).rgb*255.+.5);
        if (row.b==0. && row.g>0.) {
          float angle=row.r*.01745329252;
          vec2 normalRow=vec2(cos(angle),-sin(angle))*(100./row.g);
          float across=dot(w,normalRow);
          float widthRow=abs(dot(gDx,normalRow))+abs(dot(gDy,normalRow));
          rowContrast=cos(6.2831853*across)*(1.-smoothstep(.17,.65,widthRow));
        }
      }
      float inLeaf=1.;
      #if defined(SEASON_LIVE) || defined(SEASON_LEAN)
        inLeaf=1.-smoothstep(.25,.92,seasonDormant());
      #endif
      cCrop=mix(pal[4]*mix(.87,1.07,macro),cCrop*(1.+.19*rowContrast),.13+.87*inLeaf);
    }`,Rs={uIncident:{value:0},uSignal:{value:new ve},uSignalColor:{value:new Ke},uBlaze:{value:new ve},uFlare:{value:new ve}};function Wg(){Rs.uIncident.value=0;for(const e of[Rs.uSignal,Rs.uBlaze,Rs.uFlare])e.value.set(0,0,0,0)}const r3=`
uniform float uIncident;
uniform vec4 uSignal,uBlaze,uFlare;
uniform vec3 uSignalColor;

// An elongated reflection along the projected view ray, broken by the
// street normal. Reject a light below this deck or on the far side of a hill.
float streetLight(vec4 source,vec3 eye,vec3 surface,float grit) {
  vec3 path=source.xyz-surface;
  float range2=dot(path,path);
  if(source.w<.001 || range2>1156. || path.y<-.8 || path.y>9.) return 0.;
  vec2 bearing=normalize(eye.xz+vec2(.00001));
  float beyond=-dot(path.xz,bearing);
  float offset=dot(path.xz,vec2(bearing.y,-bearing.x));
  float spread=.21+.068*max(0.,beyond);
  float across=(offset+.34*spread*grit)/spread;
  float lobe=1./(1.+across*across);
  float grazing=smoothstep(-.4,1.8,beyond)*(1.-smoothstep(13.,32.,beyond));
  float falloff=1./(1.+.17*range2);
  return source.w*(.19*falloff+grazing*lobe*lobe*(.48+.39*grit)/(.85+.012*range2));
}
`,n3=`
if (uIncident>.001 && length(vViewPosition)<90.) {
  vec3 sight=normalize(cameraPosition-vGround);
  vec2 uvLocal=vGround.xz*uAnchor.xy+uAnchor.zw;
  float distFade=1.-smoothstep(46.,90.,length(vViewPosition));
  float grainFade=1.-smoothstep(.035,.26,max(length(gDx),length(gDy)));
  float ridges=(gNoise(uvLocal*vec2(9.,23.))-.5)*2.*grainFade;
  float erosion=gFbm(uvLocal*.88)+.14*gNoise(uvLocal*4.7)+.04*ridges;
  float pool=smoothstep(.56,.69,erosion);
  float wet=uIncident*distFade;
  #if NUM_RECT_AREA_LIGHTS > 6
    wet*=1.-snowShelter(vGround);
  #endif
  #ifdef SEASON_LIVE
    wet*=1.-smoothstep(.01,.18,snowOpen(vGround));
  #endif
  float gloss=wet*(.16+.84*pool);
  float graze=pow(1.-clamp(sight.y,0.,1.),3.);
  vec3 reflected=mix(vec3(.105,.132,.169),vec3(.33,.203,.151),.5+.5*sight.x);
  #if NUM_RECT_AREA_LIGHTS > 6
    float heading=rectAreaLights[3].color.z;
    float lobe=.5-.5*dot(normalize(sight.xz+.0001),vec2(cos(heading),sin(heading)));
    reflected=mix(rectAreaLights[0].color,rectAreaLights[1].color,lobe*lobe);
    if (pool>.05 && localBox.w>0. && length(vViewPosition)<58.) {
      vec3 ray=vec3(-sight.x,sight.y,-sight.z);
      vec2 hit=localBlock(vGround,normalize(ray+.022*ridges));
      reflected*=mix(vec3(1.),localTint(hit),1.-smoothstep(36.,58.,length(vViewPosition)));
    }
  #endif
  float visibleFilm=1.-min(1.,roadFilm);
  outgoingLight*=1.-visibleFilm*(.24*wet+.22*gloss);
  outgoingLight=mix(outgoingLight,reflected,gloss*(.06+.5*graze)*visibleFilm);
  vec3 streak=uSignalColor*streetLight(uSignal,sight,vGround,ridges);
  streak+=vec3(2.9,.48,.053)*streetLight(uBlaze,sight,vGround,ridges);
  streak+=vec3(.095,1.38,.76)*streetLight(uFlare,sight,vGround,ridges);
  outgoingLight+=streak*gloss*(.44+.56*graze);
}
`,Aa={default:{lush:[.112,.142,.052],parched:[.25,.215,.115],rough:[.098,.112,.042],forest:[.09,.071,.042],soil:[.135,.1,.066],gravel:[.27,.25,.22],sand:[.43,.38,.28],crop:[.085,.125,.032],bed:[.098,.062,.04]},desert:{lush:[.12,.148,.055],parched:[.25,.2,.12],rough:[.2,.165,.1],forest:[.18,.135,.09],soil:[.27,.19,.125],gravel:[.33,.265,.2],sand:[.44,.35,.24],crop:[.1,.13,.04],bed:[.33,.235,.165]},southeast:{lush:[.105,.142,.048],parched:[.22,.2,.095],rough:[.09,.115,.038],forest:[.138,.085,.048],soil:[.23,.115,.066],gravel:[.28,.25,.21],sand:[.46,.41,.32],crop:[.085,.125,.03],bed:[.135,.07,.036]},florida:{lush:[.112,.148,.05],parched:[.24,.22,.12],rough:[.1,.125,.045],forest:[.123,.099,.054],soil:[.2,.17,.12],gravel:[.34,.32,.28],sand:[.55,.5,.41],crop:[.09,.13,.035],bed:[.13,.078,.045]},california:{lush:[.115,.145,.052],parched:[.27,.215,.11],rough:[.22,.18,.09],forest:[.131,.099,.057],soil:[.2,.15,.1],gravel:[.29,.26,.22],sand:[.45,.39,.29],crop:[.09,.125,.035],bed:[.115,.074,.047]},northwest:{lush:[.092,.135,.046],parched:[.2,.185,.09],rough:[.075,.11,.036],forest:[.072,.062,.038],soil:[.1,.077,.052],gravel:[.23,.22,.2],sand:[.38,.35,.28],crop:[.08,.12,.032],bed:[.07,.044,.03]},mountain:{lush:[.115,.142,.056],parched:[.245,.21,.12],rough:[.15,.145,.075],forest:[.123,.091,.054],soil:[.2,.15,.1],gravel:[.3,.27,.235],sand:[.4,.34,.25],crop:[.09,.125,.035],bed:[.125,.085,.055]}};Aa.highdesert=Aa.desert;Aa.south=Aa.southeast;Aa.hawaii=Aa.florida;Aa.plains=Aa.mountain;const i3=e=>Aa[e]??Aa.default,J0=["lush","parched","rough","forest","soil","gravel","sand","crop","bed"],l3=`
varying vec3 vGround;
${zl}
uniform float dropTime;
uniform vec4 uAnchor;
uniform mediump sampler2DArray cover;
uniform vec4 coverBox; // west, north, 1/width, 1/height
uniform vec3 pal[9];   // lush parched rough forest soil gravel sand crop bed
uniform float coverMarks; // texels across, 0 where the cover has no marks layer
uniform float roadFilm,roadRain;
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
`,_0=`
      float px=max(length(gDx),length(gDy)),fade=1.-smoothstep(44.,112.,range);
      float wear=gNoise(n*.29+11.),grit=gNoise(n*2.7+4.)-.5;
      float chip=0.;
      if (px<.1) chip=(gNoise(n*11.3)-.5)*(1.-smoothstep(.035,.1,px));
      grit*=1.-smoothstep(.12,.38,px);
      float rim=step(0.,seasonEdge)*(1.-smoothstep(.12,.84,seasonEdge+.35*grit+.12*chip));
      float aged=smoothstep(.32,.82,age);
      float binder=(1.-smoothstep(.18,.29,.68*wear+.32*drift+.07*grit))*aged;
      vec3 stone=detail(n,1.52,5.)-1.;
      float contrast=1.6+.56*age+.32*rim-.52*binder;
      near=flatColor*(1.+max(vec3(-.7),stone*contrast));
      near*=1.+(.12+.06*age)*(wear-.5)+.15*grit+.12*chip;
      // Fresher binder is cooler than the exposed, dusty stone at the edge.
      near*=1.+fade*(rim*(.12+.23*grit+.13*chip)-vec3(.16,.145,.12)*binder);
      slope=detailSlope(n,1.52,5.);
      slope.xy*=.86+.56*age+.36*rim-.45*binder;`,$0={ground:{range:[70,240],body:`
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
    // Keep visible variation across mown yards even after individual
    // blades have faded into the ground. Dry and shaded patches differ.
    vec3 cLawn=turf*mix(.81,1.17,macro)*mix(.92,1.07,broad)*mix(.89,1.07,patchy);
    vec3 cDry=dryTurf*mix(.78,1.15,macro)*mix(.87,1.1,patchy);
    cLawn*=mix(vec3(.89,.99,.94),vec3(.68,.96,.83),smoothstep(.22,.68,wet));
    cDry*=vec3(.93,.98,.92);
    vec3 cRough=mix(mix(pal[2],pal[0],wet*.3),pal[1]*.8,strawy*.42*(1.15-wet))*mix(.72,1.2,clump)*mix(.92,1.08,broad);
    vec3 cForest=mix(mix(pal[3],pal[2],.22)*1.2,pal[2]*.86,.12+.62*smoothstep(.4,.72,clump))*mix(.82,1.16,patchy);
    vec3 cSoil=pal[4]*mix(.82,1.14,patchy),cGravel=pal[5]*mix(.88,1.1,patchy)*mix(.95,1.05,macro),cSand=pal[6]*mix(.9,1.07,macro),cCrop=pal[7]*mix(.85,1.15,macro)*mix(vec3(1.24,1.12,1.),vec3(.76,.9,.98),wet);
    // Light deposits on earth and worn-through pockets of stone. Reuse
    // the same anchored fields at all distances, including the horizon.
    float deposit=smoothstep(.32,.7,.52*macro+.31*broad+.17*patchy);
    cSoil=mix(cSoil*.91,cGravel,.38*deposit);
    cGravel=mix(cGravel*1.04,pal[4],.34*(1.-deposit));
    ${s3}
    // Mowing leaves faint stripes; each lawn its own way.
    if (A.x>.3 && range<70.) {
      vec2 lawn=w/38.,id=floor(lawn),at=fract(lawn);
      float a=gHash(id+11.)*3.1416,s=dot(w,vec2(cos(a),sin(a)))*2.9,edge=at.x*(1.-at.x)*at.y*(1.-at.y)*16.;
      cLawn*=1.+.083*sin(s)*smoothstep(.1,.5,edge)*smoothstep(.2,.6,wet)*(1.-smoothstep(35.,69.,range))*step(.25,gHash(id+5.));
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
      seasonEdge=edgeD+1.8*(1.-B.x-B.y);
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
          if (mod(code,51.)<.5) {
            flatColor*=1.-.45*(1.-smoothstep(0.,.64,max(0.,d-code/510.)))*inTile;
          } else {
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
      slope.xy*=1.+(.52-.42*deposit)*B.y-.38*B.x-.45*B.z;
    }
    #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
    // Fallen leaves: thick under crowns and in woods, a few blown across open lawn.
    float gLitter=seasonWet().z*clamp(.07+.65*under+.55*A.w+.3*A.z,0.,1.);
    if (gLitter>.002) {leafLay(near,w,max(length(gDx),length(gDy))*.7+1e-4,gLitter);leafLay(flatColor,w,1.,gLitter);}
    #endif`},street:{range:[90,300],body:`
    vec4 C=coverAt(w,2.);
    float age=C.g,drift=gFbm(w*.035);
    seasonEdge=(128.-C.b*255.)/32.;
    float tone=mix(.051,.166,smoothstep(.1,.9,age))*mix(.91,1.09,drift);
    flatColor=mix(vec3(1.,.985,.955),vec3(1.,.972,.925),smoothstep(.6,.9,age))*tone;
    // The fast carriageway reads a little cooler than a parallel local
    // street. Use the existing cover fetch and keep road wear independent.
    #ifndef GROUND_DECK
      flatColor*=1.+vec3(-.069,-.047,-.012)*smoothstep(.59,.85,C.r);
    #endif
    if (f<1.) {
      ${_0}
      // Broken tar seals on older asphalt. Follow a contour of the slow
      // aggregate field and interrupt it with the larger resurfacing field.
      // Integrate the narrow bead over the pixel instead of widening it
      // into a marking in the distance. All four noise bands already exist.
      if (aged>.01 && range<75.) {
        float d=abs(wear-.49+.33*(drift-.5)+.038*grit+.015*chip);
        float width=.008+.12*px;
        float seal=(1.-smoothstep(.0,width,d))*(.008/width);
        near*=1.-.55*aged*seal*smoothstep(.49,.64,drift)*(1.-smoothstep(33.,75.,range));
      }
      // A cut between old and reinstated pavement follows the local pair
      // of ages. The ordinary gradual blend between streets has no join.
      if (range<92. && age>.39 && age<.76) {
        vec3 atAge=vec3((w-coverBox.xy)*coverBox.zw,2.);
        vec2 across=vec2(textureLodOffset(cover,atAge,0.,ivec2(1,0)).g,textureLodOffset(cover,atAge,0.,ivec2(-1,0)).g);
        vec2 along=vec2(textureLodOffset(cover,atAge,0.,ivec2(0,1)).g,textureLodOffset(cover,atAge,0.,ivec2(0,-1)).g);
        bool lateral=abs(across.x-across.y)>abs(along.x-along.y);
        vec2 ends=lateral?across:along;
        float delta=abs(ends.x-ends.y);
        // Darker joint at the reinstatement's ends and along the strip,
        // broken by missing sealant. Reuse the measured edge direction
        // for filtering, so a long seam remains visible at grazing angles.
        vec2 footprint=abs(gDx)+abs(gDy);
        float width=max(.025,lateral?footprint.x:footprint.y);
        float cut=abs((age-.5*(ends.x+ends.y))/max(.01,delta)+.09*(wear-.5)+.06*grit+.025*chip);
        float bead=clamp((.5*width+.04-cut)/width,0.,min(1.,.08/width));
        float edge=(1.-smoothstep(.025,.18,cut))*.18;
        near*=1.-(.44*bead+edge)*smoothstep(.14,.24,delta)*smoothstep(.1,.43,wear)*fade;
      }
    }
    // Fresh seals hold a smoother film. The full season pass supplies
    // wet darkening and sky reflection. Summer has no such pass.
    if (roadFilm>.004) {
      float exposed=1.;
      #if NUM_RECT_AREA_LIGHTS > 6
        exposed-=snowShelter(vGround);
      #endif
      float film=roadFilm*exposed*(1.-.32*age)*(.72+.28*drift);
      // Water settles in shallow depressions and next to the gutter.
      // Reuse the pavement grain and repair mask, even as the film dries.
      float gutter=1.-smoothstep(.1,1.1,abs(seasonEdge));
      // Follow the same pair of outer wheel paths as snow clearance.
      // The signed distance saturates at 4 m, so this never draws
      // invented lanes across a wide junction. Filter before grazing.
      float lateral=abs(seasonEdge-1.83+(drift-.5)*.14);
      float track=(1.-smoothstep(.13,.41,abs(lateral-.78)))*(1.-smoothstep(.14,.65,max(length(gDx),length(gDy))));
      float basin=drift+.17*gutter+.14*track;
      float pool=smoothstep(.60,.87,basin+.19*film);
      roadSheen=film*(.52+.48*pool)*(1.-smoothstep(65.,165.,range));
      float shade=1.-.10*film-.23*roadSheen;
      #ifdef SEASON_LEAN
        shade*=1.-.38*film;
        float grazing=1.-abs(dot(normalize(vViewPosition),viewMatrix[1].xyz));
        shade+=.24*film*grazing*grazing;
      #endif
      near*=shade;
      flatColor*=shade;
      slope.xy*=1.-film*(.55+.18*track-.2*roadRain);
    }`},lot:{range:[90,300],body:`
    vec4 C=coverAt(w,2.);
    float age=C.g,drift=gFbm(w*.045+5.);
    seasonEdge=(128.-C.b*255.)/32.;
    float tone=mix(.064,.19,smoothstep(.1,.9,age))*mix(.9,1.1,drift);
    flatColor=vec3(1.,.985,.96)*tone;
    if (f<1.) {
      ${_0}
      // Where engines stood: a few soft drips, never an outline.
      if (range<75.) {
        vec2 spot=n/2.7,id=floor(spot);
        float pick=gHash(id+41.);
        if (pick>.84) {
          vec2 at=(fract(spot)-.3-.4*vec2(gHash(id+7.),gHash(id+19.)))*2.7;
          float d=length(at*vec2(1.,.8))+(gNoise(w*5.1)-.5)*.16;
          near*=1.-.17*(pick-.84)*6.2*smoothstep(.62,.05,d)*(1.-smoothstep(25.,75.,range));
        }
      }
    }`},driveAsphalt:{range:[80,260],body:`
    flatColor=vec3(1.,.985,.96)*mix(.07,.1,gFbm(w*.06))*mix(.94,1.05,gFbm(w*.5));
    if (f<1.) {
      near=flatColor*(1.+1.7*(detail(n,1.52,5.)-1.));
      slope=detailSlope(n,1.52,5.);
    }`},driveConcrete:{range:[80,260],body:`
    flatColor=vec3(.97,.97,.94)*mix(.275,.37,gFbm(w*.06))*mix(.94,1.04,gFbm(w*.5));
    if (f<1.) {near=flatColor*detail(w,2.4,6.);slope=detailSlope(w,2.4,6.)*vec3(.67,.67,1.);}`},apron:{range:[90,300],body:`
    float stain=gFbm(w*.021+9.);
    flatColor=vec3(1.,.982,.945)*mix(.25,.37,gFbm(w*.05+2.))*mix(.8,1.04,smoothstep(.3,.62,stain))*mix(.95,1.04,gFbm(w*.5));
    if (f<1.) {
      float grit=gNoise(n*1.9);
      near=flatColor*detail(n,2.4,6.)*mix(.94,1.05,grit);
      // Integrate the narrow saw cut over the pixel. Its stained edges
      // stay soft without turning distant slabs into a heavy grid.
      vec2 slab=n/6.1,dist=(.5-abs(fract(slab)-.5))*6.1;
      vec2 wide=max(abs(gDx)+abs(gDy),vec2(.001));
      vec2 line=clamp((.5*wide+.009-dist)/wide,vec2(0.),min(vec2(1.),.018/wide));
      float joint=max(line.x,line.y),dirt=1.-smoothstep(.012,.11,min(dist.x,dist.y));
      float close=1.-smoothstep(25.,75.,range);
      near*=1.+close*(.064*(gHash(floor(slab))-.5)-.38*joint-.10*dirt*(1.-grit));
      slope=detailSlope(n,2.4,6.)*vec3(.52,.52,1.);
    }`},gravelYard:{range:[70,240],body:`
    // Crushed aggregate over a packed base. Patch colour and relief
    // change together as fines fill the voids between the stones.
    float worn=gFbm(w*.07+3.),packed=smoothstep(.31,.71,worn);
    flatColor=mix(pal[5]*.89,pal[4]*1.1,.39*packed)*mix(.84,1.1,gNoise(w*.33))*mix(.94,1.06,gNoise(w*.017));
    if (f<1.) {
      float relief=1.13-.58*packed;
      near=flatColor*mix(vec3(1.),detail(w,1.9,2.),relief);
      slope=detailSlope(w,1.9,2.)*vec3(relief,relief,1.);
    }`},dirtYard:{range:[70,240],body:`
    float track=gFbm(w*.09+7.);
    flatColor=mix(pal[4],pal[5]*.8,.35*smoothstep(.42,.68,track))*mix(.84,1.12,gFbm(w*.27));
    if (f<1.) {near=flatColor*detail(w,2.1,2.)*mix(.9,1.08,gFbm(w*1.3));slope=detailSlope(w,2.1,2.)*vec3(.8,.8,1.);}`},concrete:{range:[70,240],body:`
    float tone=mix(.36,.46,gFbm(w*.12));
    flatColor=vec3(1.,.975,.93)*tone;
    #ifdef GROUND_CURB
      // Curb UVs measure distance along the sweep and up its profile.
      // Use the actual arc length even around a rolled corner.
      float toe=1.-smoothstep(.035,.2,vUv.y);
      float cut=abs(fract(vUv.x/3.05+.5)-.5)*3.05;
      float width=max(.001,fwidth(vUv.x));
      float joint=clamp((.5*width+.007-cut)/width,0.,min(1.,.014/width));
      float pour=gHash(vec2(floor(vUv.x/3.05),13.));
      flatColor*=1.+(.075*(pour-.5)+.064*step(.945,pour))*(1.-smoothstep(34.,85.,range));
    #endif
    if (f<1.) {
      float grit=mix(gNoise(n*1.7),gNoise(n*6.4+9.),.32*gNear);
      near=flatColor*mix(.91,1.08,grit)*detail(n,2.2,6.);
      #ifdef GROUND_CURB
        near*=1.-(toe*(.40-.23*grit)+.45*joint)*(1.-smoothstep(28.,78.,range));
      #endif
      slope=detailSlope(n,2.2,6.)*vec3(.52,.52,1.);
    }`},gutter:{range:[60,200],body:`
    float stain=gFbm(w*.2);
    flatColor=vec3(1.,.975,.93)*mix(.22,.33,stain);
    if (f<1.) {
      float grit=gNoise(w*2.1);
      near=flatColor*mix(.89,1.07,grit)*detail(w,2.,6.);
      // Interrupted silt beds, distinct from wet darkening.
      float sediment=1.-smoothstep(.28,.53,stain*.78+grit*.22);
      near*=1.-vec3(.32,.35,.39)*sediment;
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
    if (f<1.) near=flatColor*detail(w,2.,B.z>.5?3.:2.);`}},c3=new Set(["gravelYard","dirtYard","ballast","concrete","gutter","trail","driveAsphalt","driveConcrete"]),f3=`
    if (coverMarks>0. && range<90.) {
      vec2 tx=(w-coverBox.xy)*coverBox.zw*coverMarks;
      ivec2 ij=ivec2(clamp(floor(tx),vec2(0.),vec2(coverMarks-1.)));
      vec3 m=floor(texelFetch(cover,ivec3(ij,3),0).rgb*255.+.5);
      if (m.b>0.) {
        vec2 foot=(vec2(ij)+.5)/(coverBox.zw*coverMarks)+coverBox.xy+(m.rg-128.)/32.;
        float radius=mod(m.b,51.)<.5?m.b/510.:.16;
        diffuseColor.rgb*=1.-.46*(1.-smoothstep(radius,radius+.64,distance(w,foot)))*(1.-smoothstep(48.,90.,range));
      }
    }`,d3={street:"road",deck:"road",lot:"lot",apron:"lot",driveAsphalt:"walk",driveConcrete:"walk",sidewalk:"walk",concrete:"walk",trail:"walk",curb:"bank",gutter:"bank",gravelYard:"land",dirtYard:"land",ballast:"land",ground:"land",bed:"land"},h3=`
    float shoreD=(coverAt(w,2.).a*255.-128.)/16.;
    if (shoreD<5.) {
      float damp=1.-smoothstep(.1,1.5+gFbm(w*.35)*2.2,shoreD);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.53,.5),damp);
      // A thin line of drift where the water last stood.
      diffuseColor.rgb*=1.-.28*smoothstep(.2,.0,abs(shoreD-1.1-(gNoise(w*.6)-.5)*1.3))*smoothstep(.42,.6,gNoise(w*2.3));
    }`,el=e=>e.replace(/\b(gNoise|gFbm|detail|detailSlope)\(w\b/g,"$1(n").replace("w/38.","n/38.").replace("dot(w,vec2","dot(n,vec2"),u3=`
    if (vFinish>.5 && vFinish<5.5) {
      bool loose=vFinish<2.5,slab=vFinish<3.5,brick=vFinish>4.5;
      vec3 tone=loose?(vFinish<1.5?vec3(.246,.224,.19):vec3(.217,.14,.083)):
        slab?vec3(.32,.306,.28):brick?vec3(.235,.088,.051):vec3(.216,.20,.177);
      flatColor=tone*(.88+.24*gFbm(n*.18));
      near=flatColor;
      if (f<1.) {
        float px=max(length(gDx),length(gDy));
        float grain=gNoise(n*22.)-.5;
        near*=1.+grain*(loose?.72:.20)*(1.-smoothstep(.025,.16,px));
        if (!loose) {
          vec2 cell=slab?vec2(3.66,4.57):brick?vec2(.204,.102):vec2(.30,.15);
          vec2 q=n/cell;
          if (!slab) q.x+=.5*mod(floor(q.y),2.);
          vec2 d=(.5-abs(fract(q)-.5))*cell;
          float r=slab?.009:.004,aa=max(.001,px*.55);
          float joint=1.-smoothstep(max(0.,r-aa),r+aa,min(d.x,d.y));
          float fade=1.-smoothstep(.22,.86,px/min(cell.x,cell.y));
          near*=1.+((gHash(floor(q))-.5)*(slab?.07:.23)-.55*joint*min(1.,r/aa))*fade;
        }
      }
    }`,p3=e=>`
  {
    vec2 w=vGround.xz,n=w*uAnchor.xy+uAnchor.zw;
    float range=length(vViewPosition),f=smoothstep(${$0[e].range.map(t=>t.toFixed(1)).join(",")},range);
    gDx=dFdx(w);gDy=dFdy(w);gNear=1.-smoothstep(14.,60.,range);
    vec3 near=vec3(.2),flatColor=vec3(.2),slope=vec3(0.,0.,1.);
    ${el($0[e].body)}
    ${e==="street"||e==="lot"?u3:""}
    diffuseColor.rgb*=f<1.?mix(near,flatColor,f):flatColor;
    ${e==="concrete"||e==="lot"||e==="apron"?f3:""}
    ${e==="ground"||e==="bed"?el(h3):""}
    if (localBox.w>0. && range<95.) {
      vec2 uv=(w-localBox.xz)*localBox.w;
      float fade=localFade(uv)*(1.-smoothstep(54.,95.,range));
      // Sky blocked by the nearest wall and the broader canopy. The
      // two footprints come from the same filtered map as reflections.
      vec4 contact=textureLod(localHeights,uv,1.15);
      vec4 area=textureLod(localHeights,uv,3.05);
      float trees=area.b*(.24+.76*localLeaves);
      ${e==="ground"?`
      // A gap in the near crown admits diffuse sky even in the shade
      // of a larger stand. Leave the trunk and mulch contacts alone.
      trees*=1.-.53*(1.-contact.b)*(A.x+A.y)*(1.-under)*(1.-bed);`:""}
      float shade=.46*(contact.a-contact.b)+.36*(area.a-area.b)+.31*trees;
      float above=area.r*255.-(vGround.y-localBox.y)*area.a;
      diffuseColor.rgb*=1.-shade*fade*smoothstep(-.2,.8,above)*vec3(1.,.92,.79);
    }
    groundSlope=slope.xy*gNear;
  }
`;function Y1(e,t){const a=["street","lot","driveAsphalt","apron"].includes(t);a&&Object.assign(e.uniforms,Rs),e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vGround;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vGround=(modelMatrix*vec4(transformed,1.)).xyz;`),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
${l3}
vec2 groundSlope=vec2(0.);float roadSheen=0.;`).replace("#include <map_fragment>",p3(t)).replace("#include <normal_fragment_maps>",`
      {
        vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);
        normal=normalize(normal+(tx*groundSlope.x-tz*groundSlope.y)*.55);
      }`),(t==="street"||t==="lot")&&(e.vertexShader=e.vertexShader.replace("varying vec3 vGround;","varying vec3 vGround; varying float vFinish;").replace("vGround=(modelMatrix","vFinish=uv.x; vGround=(modelMatrix"),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
varying float vFinish;`)),a&&(e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
`+r3).replace("#include <opaque_fragment>",`
    #if NUM_RECT_AREA_LIGHTS > 6
    ${t==="street"?"":`if (roadFilm>.004) {
      float basin=gFbm((vGround.xz*uAnchor.xy+uAnchor.zw)*1.28);
      roadSheen=roadFilm*(1.-snowShelter(vGround))*(.28+.41*smoothstep(.51,.8,basin))*(1.-smoothstep(40.,100.,length(vViewPosition)));
    }`}
    if (roadSheen>.001) {
      // Return the sky on the reflected bearing. Limit the lobe where
      // the view becomes nearly parallel to a road on the horizon.
      vec3 eye=normalize(vViewPosition);
      vec3 ray=(vec4(reflect(-eye,normal),0.)*viewMatrix).xyz;
      // A drop briefly tips a ring of normals. Integrate out rings
      // smaller than a pixel rather than sparkling down the street.
      float closeRain=roadRain*(1.-smoothstep(.017,.08,max(length(gDx),length(gDy))));
      if (closeRain>.01) {
        vec2 cell=(vGround.xz*uAnchor.xy+uAnchor.zw)*2.25;
        vec2 id=floor(cell);
        float seed=gHash(id),age=fract(dropTime*1.7+seed);
        vec2 r=fract(cell)-.5-.39*(vec2(gHash(id+seed),gHash(id+6.))-.5);
        float radius=length(r);
        float wave=(radius-age*.32)*29.;
        float ripple=wave*exp(-wave*wave)*smoothstep(.0,.16,age)*(1.-age);
        ray=normalize(ray+vec3(r.x,.55,r.y)*ripple*.39*closeRain);
      }
      float az=rectAreaLights[3].color.z;
      float alignment=.5+.5*dot(normalize(ray.xz+1e-5),vec2(cos(az),sin(az)));
      vec3 reflection=mix(rectAreaLights[0].color,rectAreaLights[1].color,alignment*alignment);
      float graze=1.-clamp(dot(normal,eye),0.,1.);
      // Below twilight the sky is too dark to resolve these silhouettes.
      // Lamp reflections still come from the live light field.
      float skyWeight=smoothstep(.035,.12,reflection.r+reflection.g);
      if (skyWeight>0. && localBox.w>0. && length(vViewPosition)<68.) {
        vec2 hit=localBlock(vGround,ray);
        reflection*=mix(vec3(1.),localTint(hit),skyWeight*(1.-smoothstep(42.,68.,length(vViewPosition))));
      }
      float film=roadSheen*(.054+.62*pow4(graze))*smoothstep(-.15,.04,ray.y);
      #ifdef SEASON_LIVE
        film*=1.-smoothstep(.01,.22,snowOpen(vGround));
      #endif
      outgoingLight=mix(outgoingLight,reflection,film);
    }
    #endif
    ${n3}
    #include <opaque_fragment>`))}function Qg(e){const t=new Map,a=new zc(new Uint8Array([255,0,0,0,0,0,0,0,150,110,0,255]),1,1,3);a.needsUpdate=!0;const o={uAnchor:Ws,...Jc,dropTime:de.uTime,roadFilm:de.uWet,roadRain:de.uRain,detailColor:{value:e.color},detailNormal:{value:e.normal},pal:{value:J0.map(()=>new V)}};function s(i,c){const l={...o,cover:{value:c?.cover??a},coverMarks:{value:c?.cover?.image?.depth>3?c.cover.image.width:0},coverBox:{value:c?new ve(c.bounds[0],c.bounds[1],1/(c.bounds[2]-c.bounds[0]),1/(c.bounds[3]-c.bounds[1])):new ve(0,0,1,1)}},f=new bt;i==="deck"&&(f.defines={GROUND_DECK:1}),i==="curb"&&(f.defines={USE_UV:1,GROUND_CURB:1},f.polygonOffset=!0,f.polygonOffsetFactor=-1,f.polygonOffsetUnits=-2);const d=i==="curb"||i==="sidewalk"?"concrete":i==="deck"?"street":i;f.onBeforeCompile=u=>{Object.assign(u.uniforms,l),Y1(u,d)};const h=d3[i];return h&&wa(f,h),f.customProgramCacheKey=()=>`ground:${d}`,f.name=`ground.${i}`,f}const r=new bt({vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6});r.onBeforeCompile=i=>{i.uniforms.uAnchor=Ws,i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vGround;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vGround=(modelMatrix*vec4(transformed,1.)).xyz;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
      varying vec3 vGround;
      uniform vec4 uAnchor;
      float pHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float pNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pHash(i),pHash(i+vec2(1,0)),f.x),mix(pHash(i+vec2(0,1)),pHash(i+vec2(1,1)),f.x),f.y);}`).replace("#include <color_fragment>",`#include <color_fragment>
      {
        float r=length(vViewPosition);
        vec2 n=vGround.xz*uAnchor.xy+uAnchor.zw;
        // Subpixel flecks resolve to their mean. Keep low-frequency scuffing
        // in sight after the grain fades and skip distant noise altogether.
        float px=max(length(dFdx(n)),length(dFdy(n)));
        float coverage=.92;
        if (r<52.) {
          float fine=px<.07?mix(pNoise(n*23.),.5,smoothstep(.018,.07,px)):.5;
          float coarse=px<.19?mix(pNoise(n*7.),.5,smoothstep(.06,.19,px)):.5;
          float wear=coarse*.47+fine*.23+pNoise(n*.35)*.30;
          coverage=mix(.92,smoothstep(.16,.36,wear)*.9,1.-smoothstep(14.,52.,r));
        }
        diffuseColor.a*=coverage;
        diffuseColor.a*=1.-smoothstep(420.,640.,r);
        // Filled cracks and patches darken what is under them; they are not paint.
        float top=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
        diffuseColor.a*=mix(1.,mix(.7,.3,smoothstep(.06,.078,top)),1.-smoothstep(.1,.15,top));
        diffuseColor.rgb*=.78;
      }`)},wa(r,"paint"),r.customProgramCacheKey=()=>"ground:paint",r.name="ground.paint";let n=null;return n2("wear")&&(n=new ui({vertexColors:!0,transparent:!0,depthWrite:!1,fog:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6,blending:Rl,blendEquation:Nc,blendSrc:Fc,blendDst:Lc}),n.onBeforeCompile=i=>{i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
varying float vRange;`).replace("#include <project_vertex>",`#include <project_vertex>
vRange=-mvPosition.z;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
varying float vRange;`).replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.a*=.7*(1.-smoothstep(150.,260.,vRange));`)},n.customProgramCacheKey=()=>"ground:wear",n.name="ground.wear"),{paint:r,wear:n,uniforms:o,turf(i,c){const l=o.pal.value.map(g=>[g.x,g.y,g.z]),f=(g,v,m)=>{const x=Math.max(0,Math.min(1,(m-g)/(v-g)));return x*x*(3-2*x)},d=(g,v,m)=>g.map((x,b)=>x+(v[b]-x)*m),h=Math.max(0,Math.min(1,i*1.1-.03)),u=d(l[1],l[0],.62).map((g,v)=>g*[1.04,1,.9][v]),p=d(l[1],d(u,l[0],f(.42,.8,h)),f(.12,.5,h));return c===1?d(l[1],p,.3):c===2?d(d(l[2],l[0],h*.3),l[1].map(g=>g*.8),.16*(1.15-h)):c===3?d(l[3],l[2],.2):p},coverAt(i,c,l,f=!1,d=!1){const{data:h,size:u,bounds:p}=i,g=(p[2]-p[0])/u,v=u*u*4,m=Math.max(0,Math.min(u-1,Math.floor((c-p[0])/g))),b=(Math.max(0,Math.min(u-1,Math.floor((l-p[1])/g)))*u+m)*4,M=b+v,y=M+v;if(h[y+2]<128||h[M+3]>127&&h[y+1]<253)return null;const C=Math.max(0,Math.min(u-1.001,(c-p[0])/g-.5)),T=Math.max(0,Math.min(u-1.001,(l-p[1])/g-.5)),A=Math.floor(C),k=Math.floor(T),E=C-A,R=T-k,I=(k*u+A)*4,B=I+4,P=I+u*4,O=P+4,w=(1-E)*(1-R),S=E*(1-R),F=(1-E)*R,z=E*R,L=G=>h[I+G]*w+h[B+G]*S+h[P+G]*F+h[O+G]*z;let H=0,U=-1;for(let G=0;G<8;G++){const X=L((G<4?0:v)+G%4);X>H&&(H=X,U=G)}let W=[1,6,2,3,0,f?4:0,0,5][U]??0;const{bed:j,trunk:se,edge:Ae}=o3(i,c,l);if(j>-.05||Ae<.16)W=0;else if(se){const G=[0,.12,.8,.5,.75,.97][se.kind]*se.r;se.d<G?W=0:(W===1||W===6)&&se.d<G+.42&&se.kind!==5&&(W=7)}return W===1&&Ae<.3&&(W=8),d?W:{tint:this.turf(L(v*2)/255,U),class:W}},setRegion(i){const c=typeof i=="string"?{[i]:1}:u2(i);J0.forEach((l,f)=>{const d=o.pal.value[f].setScalar(0);for(const[h,u]of Object.entries(c))d.addScaledVector(new V(...i3(h)[l]),u)})},get(i,c){const l=c3.has(i)||i==="curb",f=`${i}|${l?"":c?.key??"none"}`;return t.has(f)||t.set(f,s(i,l?null:c)),t.get(f)},release(i){for(const[c,l]of t)c.endsWith(`|${i.key}`)&&(l.dispose(),t.delete(c))}}}const g3=.003;function Vg({renderer:e,scene:t,camera:a,world:o,skip:s=()=>[],scale:r=.5,reach:n=700}){const i=new ee,c=new Ie(4,4,{type:va,samples:2}),l=new mi,f=new Oc,d=new V(0,1,0),h=new V,u=new ve,p=new ve,g=new V,v=new V,m=new xe().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);let x=null,b=0;Va.mirror.value=c.texture;function M(){a.getWorldDirection(g);const y=Math.hypot(g.x,g.z)||1;for(const C of[0,6,14,28,50,85,130,190])for(const T of C?[0,.35,-.35]:[0]){const A=Math.cos(T),k=Math.sin(T),E=(g.x*A-g.z*k)/y,R=(g.x*k+g.z*A)/y,I=o.waterAt?.(a.position.x+E*C,a.position.z+R*C);if(I&&!I.pool&&!(I.ice>.04))return I.y}return null}return{target:c,update(){--b<0&&(b=12,x=M());const y=x!==null&&a.position.y>x+.15&&a.position.y<x+90;if(Va.mirrorOn.value=y?1:0,!y)return;e.getDrawingBufferSize(i);const C=Math.max(4,Math.round(i.x*r)),T=Math.max(4,Math.round(i.y*r));(c.width!==C||c.height!==T)&&c.setSize(C,T);const A=a.position;l.copy(a,!1),l.far=n,l.position.set(A.x,2*x-A.y,A.z),a.getWorldDirection(v),v.y=-v.y,l.up.set(0,1,0).applyQuaternion(a.quaternion),l.up.y=-l.up.y,l.up.negate(),l.lookAt(h.copy(l.position).add(v)),l.updateMatrixWorld(),l.updateProjectionMatrix(),Va.mirrorMatrix.value.copy(m).multiply(l.projectionMatrix).multiply(l.matrixWorldInverse),Va.mirrorY.value=x,f.setFromNormalAndCoplanarPoint(d,h.set(A.x,x,A.z)).applyMatrix4(l.matrixWorldInverse),p.set(f.normal.x,f.normal.y,f.normal.z,f.constant);const k=l.projectionMatrix.elements;u.set((Math.sign(p.x)+k[8])/k[0],(Math.sign(p.y)+k[9])/k[5],-1,(1+k[10])/k[14]),p.multiplyScalar(2/p.dot(u)),k[2]=p.x,k[6]=p.y,k[10]=p.z+1-g3,k[14]=p.w;const E=[],R=P=>{P?.visible&&(P.visible=!1,E.push(P))};for(const P of s())R(P);t.traverse(P=>{P.isMesh&&P.visible&&/^water(\.|$)/.test(P.material.name??"")&&R(P)});const I=e.shadowMap.autoUpdate,B=e.getRenderTarget();e.shadowMap.autoUpdate=!1,Va.mirrorOn.value=0,e.setRenderTarget(c),e.clear(),e.render(t,l),e.setRenderTarget(B),e.shadowMap.autoUpdate=I,Va.mirrorOn.value=1;for(const P of E)P.visible=!0},dispose(){Va.mirrorOn.value=0,c.dispose()}}}var v3=(()=>{const e=new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),t=new Float32Array([0,0,2,0,0,2]),a=new ze;return a.setAttribute("position",new pe(e,3)),a.setAttribute("uv",new pe(t,2)),a})(),kt=class ni{static get fullscreenGeometry(){return v3}constructor(t="Pass",a=new _a,o=new ss){this.name=t,this.renderer=null,this.scene=a,this.camera=o,this.screen=null,this.rtt=!0,this.needsSwap=!0,this.needsDepthBlit=!1,this.needsDepthTexture=!1,this.enabled=!0}get renderToScreen(){return!this.rtt}set renderToScreen(t){if(this.rtt===t){const a=this.fullscreenMaterial;a!==null&&(a.needsUpdate=!0),this.rtt=!t}}set mainScene(t){}set mainCamera(t){}setRenderer(t){this.renderer=t}isEnabled(){return this.enabled}setEnabled(t){this.enabled=t}get fullscreenMaterial(){return this.screen!==null?this.screen.material:null}set fullscreenMaterial(t){let a=this.screen;a!==null?a.material=t:(a=new $e(ni.fullscreenGeometry,t),a.frustumCulled=!1,this.scene===null&&(this.scene=new _a),this.scene.add(a),this.screen=a)}getFullscreenMaterial(){return this.fullscreenMaterial}setFullscreenMaterial(t){this.fullscreenMaterial=t}getDepthTexture(){return null}setDepthTexture(t,a=us){}render(t,a,o,s,r){throw new Error("Render method not implemented!")}setSize(t,a){}initialize(t,a,o){}dispose(){for(const t of Object.keys(this)){const a=this[t];(a instanceof Ie||a instanceof kl||a instanceof Wr||a instanceof ni)&&this[t].dispose()}this.fullscreenMaterial!==null&&this.fullscreenMaterial.dispose()}},m3=class extends kt{constructor(){super("ClearMaskPass",null,null),this.needsSwap=!1}render(e,t,a,o,s){const r=e.state.buffers.stencil;r.setLocked(!1),r.setTest(!1)}},x3=`#ifdef COLOR_WRITE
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
}`,Ii="varying vec2 vUv;void main(){vUv=position.xy*0.5+0.5;gl_Position=vec4(position.xy,1.0,1.0);}",K1=class extends Oe{constructor(){super({name:"CopyMaterial",defines:{COLOR_SPACE_CONVERSION:"1",DEPTH_PACKING:"0",COLOR_WRITE:"1"},uniforms:{inputBuffer:new J(null),depthBuffer:new J(null),channelWeights:new J(null),opacity:new J(1)},blending:Na,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:x3,vertexShader:Ii}),this.depthFunc=Wc}get inputBuffer(){return this.uniforms.inputBuffer.value}set inputBuffer(e){const t=e!==null;this.colorWrite!==t&&(t?this.defines.COLOR_WRITE=!0:delete this.defines.COLOR_WRITE,this.colorWrite=t,this.needsUpdate=!0),this.uniforms.inputBuffer.value=e}get depthBuffer(){return this.uniforms.depthBuffer.value}set depthBuffer(e){const t=e!==null;this.depthWrite!==t&&(t?this.defines.DEPTH_WRITE=!0:delete this.defines.DEPTH_WRITE,this.depthTest=t,this.depthWrite=t,this.needsUpdate=!0),this.uniforms.depthBuffer.value=e}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}get colorSpaceConversion(){return this.defines.COLOR_SPACE_CONVERSION!==void 0}set colorSpaceConversion(e){this.colorSpaceConversion!==e&&(e?this.defines.COLOR_SPACE_CONVERSION=!0:delete this.defines.COLOR_SPACE_CONVERSION,this.needsUpdate=!0)}get channelWeights(){return this.uniforms.channelWeights.value}set channelWeights(e){e!==null?(this.defines.USE_WEIGHTS="1",this.uniforms.channelWeights.value=e):delete this.defines.USE_WEIGHTS,this.needsUpdate=!0}setInputBuffer(e){this.uniforms.inputBuffer.value=e}getOpacity(e){return this.uniforms.opacity.value}setOpacity(e){this.uniforms.opacity.value=e}},X1=class extends kt{constructor(e,t=!0){super("CopyPass"),this.fullscreenMaterial=new K1,this.needsSwap=!1,this.renderTarget=e,e===void 0&&(this.renderTarget=new Ie(1,1,{minFilter:ke,magFilter:ke,stencilBuffer:!1,depthBuffer:!1}),this.renderTarget.texture.name="CopyPass.Target"),this.autoResize=t}get resize(){return this.autoResize}set resize(e){this.autoResize=e}get texture(){return this.renderTarget.texture}getTexture(){return this.renderTarget.texture}setAutoResizeEnabled(e){this.autoResize=e}render(e,t,a,o,s){this.fullscreenMaterial.inputBuffer=t.texture,e.setRenderTarget(this.renderToScreen?null:this.renderTarget),e.render(this.scene,this.camera)}setSize(e,t){this.autoResize&&this.renderTarget.setSize(e,t)}initialize(e,t,a){a!==void 0&&(this.renderTarget.texture.type=a,a!==oa?this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1":e!==null&&e.outputColorSpace===_e&&(this.renderTarget.texture.colorSpace=_e))}},tl=new Ke,Pi=class extends kt{constructor(e=!0,t=!0,a=!1){super("ClearPass",null,null),this.needsSwap=!1,this.color=e,this.depth=t,this.stencil=a,this.overrideClearColor=null,this.overrideClearAlpha=-1}setClearFlags(e,t,a){this.color=e,this.depth=t,this.stencil=a}getOverrideClearColor(){return this.overrideClearColor}setOverrideClearColor(e){this.overrideClearColor=e}getOverrideClearAlpha(){return this.overrideClearAlpha}setOverrideClearAlpha(e){this.overrideClearAlpha=e}render(e,t,a,o,s){const r=this.overrideClearColor,n=this.overrideClearAlpha,i=e.getClearAlpha(),c=r!==null,l=n>=0;c?(e.getClearColor(tl),e.setClearColor(r,l?n:i)):l&&e.setClearAlpha(n),e.setRenderTarget(this.renderToScreen?null:t),e.clear(this.color,this.depth,this.stencil),c?e.setClearColor(tl,i):l&&e.setClearAlpha(i)}},b3=class extends kt{constructor(e,t){super("MaskPass",e,t),this.needsSwap=!1,this.clearPass=new Pi(!1,!1,!0),this.inverse=!1}set mainScene(e){this.scene=e}set mainCamera(e){this.camera=e}get inverted(){return this.inverse}set inverted(e){this.inverse=e}get clear(){return this.clearPass.enabled}set clear(e){this.clearPass.enabled=e}getClearPass(){return this.clearPass}isInverted(){return this.inverted}setInverted(e){this.inverted=e}render(e,t,a,o,s){const r=e.getContext(),n=e.state.buffers,i=this.scene,c=this.camera,l=this.clearPass,f=this.inverted?0:1,d=1-f;n.color.setMask(!1),n.depth.setMask(!1),n.color.setLocked(!0),n.depth.setLocked(!0),n.stencil.setTest(!0),n.stencil.setOp(r.REPLACE,r.REPLACE,r.REPLACE),n.stencil.setFunc(r.ALWAYS,f,4294967295),n.stencil.setClear(d),n.stencil.setLocked(!0),this.clearPass.enabled&&(this.renderToScreen?l.render(e,null):(l.render(e,t),l.render(e,a))),this.renderToScreen?(e.setRenderTarget(null),e.render(i,c)):(e.setRenderTarget(t),e.render(i,c),e.setRenderTarget(a),e.render(i,c)),n.color.setLocked(!1),n.depth.setLocked(!1),n.stencil.setLocked(!1),n.stencil.setFunc(r.EQUAL,1,4294967295),n.stencil.setOp(r.KEEP,r.KEEP,r.KEEP),n.stencil.setLocked(!0)}};function w3(e,t){const a=e.getContext();if(t<=0||typeof a.renderbufferStorageMultisample!="function")return 0;const o=a.getParameter(a.MAX_SAMPLES),s=Math.min(t,o);if(s<=0)return 0;const r=a.getParameter(a.RENDERBUFFER_BINDING),n=a.createRenderbuffer();try{return a.bindRenderbuffer(a.RENDERBUFFER,n),a.renderbufferStorageMultisample(a.RENDERBUFFER,s,a.RGBA8,1,1),s}catch{return 0}finally{a.bindRenderbuffer(a.RENDERBUFFER,r),a.deleteRenderbuffer(n)}}var Ln=1/1e3,y3=1e3,A3=class{constructor(){this.startTime=performance.now(),this.previousTime=0,this.currentTime=0,this._delta=0,this._elapsed=0,this._fixedDelta=1e3/60,this.timescale=1,this.useFixedDelta=!1,this._autoReset=!1}get autoReset(){return this._autoReset}set autoReset(e){typeof document<"u"&&document.hidden!==void 0&&(e?document.addEventListener("visibilitychange",this):document.removeEventListener("visibilitychange",this),this._autoReset=e)}get delta(){return this._delta*Ln}get fixedDelta(){return this._fixedDelta*Ln}set fixedDelta(e){this._fixedDelta=e*y3}get elapsed(){return this._elapsed*Ln}update(e){this.useFixedDelta?this._delta=this.fixedDelta:(this.previousTime=this.currentTime,this.currentTime=(e!==void 0?e:performance.now())-this.startTime,this._delta=this.currentTime-this.previousTime),this._delta*=this.timescale,this._elapsed+=this._delta}reset(){this._delta=0,this._elapsed=0,this.currentTime=performance.now()-this.startTime}getDelta(){return this.delta}getElapsed(){return this.elapsed}handleEvent(e){document.hidden||(this.currentTime=performance.now()-this.startTime)}dispose(){this.autoReset=!1}},M3=class{constructor(e=null,{depthBuffer:t=!0,stencilBuffer:a=!1,multisampling:o=0,frameBufferType:s=oa}={}){this.renderer=null,this.inputBuffer=this.createBuffer(t,a,s,o),this.outputBuffer=this.inputBuffer.clone(),this.copyPass=new X1,this.depthRenderTarget=null,this.passes=[],this.timer=new A3,this.autoRenderToScreen=!0,this.setRenderer(e)}get stableDepthTexture(){return this.depthRenderTarget===null?null:this.depthRenderTarget.depthTexture}get multisampling(){return this.inputBuffer.samples}set multisampling(e){const t=this.renderer===null?e:w3(this.renderer,e);this.multisampling!==t&&(this.inputBuffer.samples=t,this.outputBuffer.samples=t,this.inputBuffer.dispose(),this.outputBuffer.dispose())}getTimer(){return this.timer}getRenderer(){return this.renderer}setRenderer(e){if(this.renderer=e,e!==null){const t=e.getSize(new ee),a=e.getContext().getContextAttributes().alpha,o=this.inputBuffer.texture.type;o===oa&&e.outputColorSpace===_e&&(this.inputBuffer.texture.colorSpace=_e,this.outputBuffer.texture.colorSpace=_e,this.inputBuffer.dispose(),this.outputBuffer.dispose());const s=this.multisampling;this.multisampling=s,e.autoClear=!1,this.setSize(t.width,t.height);for(const r of this.passes)r.initialize(e,a,o)}}replaceRenderer(e,t=!0){const a=this.renderer,o=a.domElement.parentNode;return this.setRenderer(e),t&&o!==null&&(o.removeChild(a.domElement),o.appendChild(e.domElement)),a}createDepthTexture(){const e=new Er;e.name="EffectComposer.InputDepth",this.inputBuffer.stencilBuffer?(e.format=Uc,e.type=Hc):e.type=Fa;const t=new Er;t.format=e.format,t.type=e.type,t.name="EffectComposer.OutputDepth";const a=new Er;a.format=e.format,a.type=e.type,a.name="EffectComposer.StableDepth",this.inputBuffer.depthTexture=e,this.outputBuffer.depthTexture=t,this.inputBuffer.dispose(),this.outputBuffer.dispose();const{width:o,height:s}=this.inputBuffer;this.depthRenderTarget=new Ie(o,s,{depthBuffer:!0,stencilBuffer:this.inputBuffer.stencilBuffer,depthTexture:a})}blitDepthBuffer(e){const t=this.renderer,a=this.depthRenderTarget,o=t.properties,s=t.getContext();t.setRenderTarget(a);const r=o.get(e).__webglFramebuffer,n=o.get(a).__webglFramebuffer,i=e.stencilBuffer?s.DEPTH_BUFFER_BIT|s.STENCIL_BUFFER_BIT:s.DEPTH_BUFFER_BIT;s.bindFramebuffer(s.READ_FRAMEBUFFER,r),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,n),s.blitFramebuffer(0,0,e.width,e.height,0,0,a.width,a.height,i,s.NEAREST),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),t.setRenderTarget(null)}deleteDepthTexture(){const e=this.stableDepthTexture;for(const t of this.passes)t.getDepthTexture()===e&&t.setDepthTexture(null);this.depthRenderTarget!==null&&(this.depthRenderTarget.dispose(),this.depthRenderTarget=null),this.inputBuffer.depthTexture!==null&&(this.inputBuffer.depthTexture.dispose(),this.inputBuffer.depthTexture=null),this.outputBuffer.depthTexture!==null&&(this.outputBuffer.depthTexture.dispose(),this.outputBuffer.depthTexture=null)}createBuffer(e,t,a,o){const s=this.renderer,r=s===null?new ee:s.getDrawingBufferSize(new ee),n=new Ie(r.width,r.height,{minFilter:ke,magFilter:ke,samples:o,stencilBuffer:t,depthBuffer:e,type:a});return a===oa&&s!==null&&s.outputColorSpace===_e&&(n.texture.colorSpace=_e),n.texture.name="EffectComposer.Buffer",n.texture.generateMipmaps=!1,n}setMainScene(e){for(const t of this.passes)t.mainScene=e}setMainCamera(e){for(const t of this.passes)t.mainCamera=e}addPass(e,t){const a=this.passes,o=this.renderer,s=o.getDrawingBufferSize(new ee),r=o.getContext().getContextAttributes().alpha,n=this.inputBuffer.texture.type;if(e.renderer=o,e.setSize(s.width,s.height),e.initialize(o,r,n),this.autoRenderToScreen&&(a.length>0&&(a[a.length-1].renderToScreen=!1),e.renderToScreen&&(this.autoRenderToScreen=!1)),t!==void 0?a.splice(t,0,e):a.push(e),this.autoRenderToScreen&&(a[a.length-1].renderToScreen=!0),e.needsDepthTexture||this.depthRenderTarget!==null)if(this.depthRenderTarget===null){this.createDepthTexture();for(const i of a)i.setDepthTexture(this.stableDepthTexture)}else e.setDepthTexture(this.stableDepthTexture)}removePass(e){const t=this.passes,a=t.indexOf(e);if(a!==-1&&t.splice(a,1).length>0){const r=this.stableDepthTexture;if(r!==null){const n=(c,l)=>c||l.needsDepthTexture;t.reduce(n,!1)||(e.getDepthTexture()===r&&e.setDepthTexture(null),this.deleteDepthTexture())}this.autoRenderToScreen&&a===t.length&&(e.renderToScreen=!1,t.length>0&&(t[t.length-1].renderToScreen=!0))}}removeAllPasses(){const e=this.passes;this.deleteDepthTexture(),e.length>0&&(this.autoRenderToScreen&&(e[e.length-1].renderToScreen=!1),this.passes=[])}render(e){const t=this.renderer,a=this.copyPass;let o=this.inputBuffer,s=this.outputBuffer,r,n=!1;e===void 0&&(this.timer.update(),e=this.timer.getDelta());for(const i of this.passes)if(i.enabled){if(i.render(t,o,s,e,n),i.needsDepthBlit&&this.depthRenderTarget!==null&&this.blitDepthBuffer(o),i.needsSwap){if(n){a.renderToScreen=i.renderToScreen;const c=t.getContext(),l=t.state.buffers.stencil;l.setFunc(c.NOTEQUAL,1,4294967295),a.render(t,o,s,e,n),l.setFunc(c.EQUAL,1,4294967295)}r=o,o=s,s=r}i instanceof b3?n=!0:i instanceof m3&&(n=!1)}}setSize(e,t,a){const o=this.renderer,s=o.getSize(new ee);(e===void 0||t===void 0)&&(e=s.width,t=s.height),(s.width!==e||s.height!==t)&&o.setSize(e,t,a);const r=o.getDrawingBufferSize(new ee);this.inputBuffer.setSize(r.width,r.height),this.outputBuffer.setSize(r.width,r.height),this.depthRenderTarget!==null&&this.depthRenderTarget.setSize(r.width,r.height);for(const n of this.passes)n.setSize(r.width,r.height)}reset(){this.dispose(),this.autoRenderToScreen=!0}dispose(){for(const e of this.passes)e.dispose();this.deleteDepthTexture(),this.inputBuffer.dispose(),this.outputBuffer.dispose(),this.copyPass.dispose(),this.timer.dispose(),this.passes=[],kt.fullscreenGeometry.dispose()}},ba={NONE:0,DEPTH:1,CONVOLUTION:2},ue={FRAGMENT_HEAD:"FRAGMENT_HEAD",FRAGMENT_MAIN_UV:"FRAGMENT_MAIN_UV",FRAGMENT_MAIN_IMAGE:"FRAGMENT_MAIN_IMAGE",VERTEX_HEAD:"VERTEX_HEAD",VERTEX_MAIN_SUPPORT:"VERTEX_MAIN_SUPPORT"},S3=class{constructor(){this.shaderParts=new Map([[ue.FRAGMENT_HEAD,null],[ue.FRAGMENT_MAIN_UV,null],[ue.FRAGMENT_MAIN_IMAGE,null],[ue.VERTEX_HEAD,null],[ue.VERTEX_MAIN_SUPPORT,null]]),this.defines=new Map,this.uniforms=new Map,this.blendModes=new Map,this.extensions=new Set,this.attributes=ba.NONE,this.varyings=new Set,this.uvTransformation=!1,this.readDepth=!1,this.colorSpace=hi}},Fn=!1,al=class{constructor(e=null){this.originalMaterials=new Map,this.material=null,this.materials=null,this.materialsBackSide=null,this.materialsDoubleSide=null,this.materialsFlatShaded=null,this.materialsFlatShadedBackSide=null,this.materialsFlatShadedDoubleSide=null,this.setMaterial(e),this.meshCount=0,this.replaceMaterial=t=>{if(t.isMesh){let a;if(t.material.flatShading)switch(t.material.side){case He:a=this.materialsFlatShadedDoubleSide;break;case vo:a=this.materialsFlatShadedBackSide;break;default:a=this.materialsFlatShaded;break}else switch(t.material.side){case He:a=this.materialsDoubleSide;break;case vo:a=this.materialsBackSide;break;default:a=this.materials;break}this.originalMaterials.set(t,t.material),t.isSkinnedMesh?t.material=a[2]:t.isInstancedMesh?t.material=a[1]:t.material=a[0],++this.meshCount}}}cloneMaterial(e){if(!(e instanceof Oe))return e.clone();const t=e.uniforms,a=new Map;for(const s in t){const r=t[s].value;r.isRenderTargetTexture&&(t[s].value=null,a.set(s,r))}const o=e.clone();for(const s of a)t[s[0]].value=s[1],o.uniforms[s[0]].value=s[1];return o}setMaterial(e){if(this.disposeMaterials(),this.material=e,e!==null){const t=this.materials=[this.cloneMaterial(e),this.cloneMaterial(e),this.cloneMaterial(e)];for(const a of t)a.uniforms=Object.assign({},e.uniforms),a.side=Ns;t[2].skinning=!0,this.materialsBackSide=t.map(a=>{const o=this.cloneMaterial(a);return o.uniforms=Object.assign({},e.uniforms),o.side=vo,o}),this.materialsDoubleSide=t.map(a=>{const o=this.cloneMaterial(a);return o.uniforms=Object.assign({},e.uniforms),o.side=He,o}),this.materialsFlatShaded=t.map(a=>{const o=this.cloneMaterial(a);return o.uniforms=Object.assign({},e.uniforms),o.flatShading=!0,o}),this.materialsFlatShadedBackSide=t.map(a=>{const o=this.cloneMaterial(a);return o.uniforms=Object.assign({},e.uniforms),o.flatShading=!0,o.side=vo,o}),this.materialsFlatShadedDoubleSide=t.map(a=>{const o=this.cloneMaterial(a);return o.uniforms=Object.assign({},e.uniforms),o.flatShading=!0,o.side=He,o})}}render(e,t,a){const o=e.shadowMap.enabled;if(e.shadowMap.enabled=!1,Fn){const s=this.originalMaterials;this.meshCount=0,t.traverse(this.replaceMaterial),e.render(t,a);for(const r of s)r[0].material=r[1];this.meshCount!==s.size&&s.clear()}else{const s=t.overrideMaterial;t.overrideMaterial=this.material,e.render(t,a),t.overrideMaterial=s}e.shadowMap.enabled=o}disposeMaterials(){if(this.material!==null){const e=this.materials.concat(this.materialsBackSide).concat(this.materialsDoubleSide).concat(this.materialsFlatShaded).concat(this.materialsFlatShadedBackSide).concat(this.materialsFlatShadedDoubleSide);for(const t of e)t.dispose()}}dispose(){this.originalMaterials.clear(),this.disposeMaterials()}static get workaroundEnabled(){return Fn}static set workaroundEnabled(e){Fn=e}},Wa=-1,xa=class extends xi{constructor(e=null,t=Wa,a=Wa,o=1){super(),e!==null&&this.addEventListener("change",()=>e.setSize(this.baseSize.width,this.baseSize.height)),this.baseSize=new ee(1,1),this.preferredSize=new ee(t,a),this.target=this.preferredSize,this.s=o,this.effectiveSize=new ee,this.addEventListener("change",()=>this.updateEffectiveSize()),this.updateEffectiveSize()}updateEffectiveSize(){const e=this.baseSize,t=this.preferredSize,a=this.effectiveSize,o=this.scale;t.width!==Wa?a.width=t.width:t.height!==Wa?a.width=Math.round(t.height*(e.width/Math.max(e.height,1))):a.width=Math.round(e.width*o),t.height!==Wa?a.height=t.height:t.width!==Wa?a.height=Math.round(t.width/Math.max(e.width/Math.max(e.height,1),1)):a.height=Math.round(e.height*o)}get width(){return this.effectiveSize.width}set width(e){this.preferredWidth=e}get height(){return this.effectiveSize.height}set height(e){this.preferredHeight=e}getWidth(){return this.width}getHeight(){return this.height}get scale(){return this.s}set scale(e){this.s!==e&&(this.s=e,this.preferredSize.setScalar(Wa),this.dispatchEvent({type:"change"}))}getScale(){return this.scale}setScale(e){this.scale=e}get baseWidth(){return this.baseSize.width}set baseWidth(e){this.baseSize.width!==e&&(this.baseSize.width=e,this.dispatchEvent({type:"change"}))}getBaseWidth(){return this.baseWidth}setBaseWidth(e){this.baseWidth=e}get baseHeight(){return this.baseSize.height}set baseHeight(e){this.baseSize.height!==e&&(this.baseSize.height=e,this.dispatchEvent({type:"change"}))}getBaseHeight(){return this.baseHeight}setBaseHeight(e){this.baseHeight=e}setBaseSize(e,t){(this.baseSize.width!==e||this.baseSize.height!==t)&&(this.baseSize.set(e,t),this.dispatchEvent({type:"change"}))}get preferredWidth(){return this.preferredSize.width}set preferredWidth(e){this.preferredSize.width!==e&&(this.preferredSize.width=e,this.dispatchEvent({type:"change"}))}getPreferredWidth(){return this.preferredWidth}setPreferredWidth(e){this.preferredWidth=e}get preferredHeight(){return this.preferredSize.height}set preferredHeight(e){this.preferredSize.height!==e&&(this.preferredSize.height=e,this.dispatchEvent({type:"change"}))}getPreferredHeight(){return this.preferredHeight}setPreferredHeight(e){this.preferredHeight=e}setPreferredSize(e,t){(this.preferredSize.width!==e||this.preferredSize.height!==t)&&(this.preferredSize.set(e,t),this.dispatchEvent({type:"change"}))}copy(e){this.s=e.scale,this.baseSize.set(e.baseWidth,e.baseHeight),this.preferredSize.set(e.preferredWidth,e.preferredHeight),this.dispatchEvent({type:"change"})}static get AUTO_SIZE(){return Wa}},ne={ADD:0,ALPHA:1,AVERAGE:2,COLOR:3,COLOR_BURN:4,COLOR_DODGE:5,DARKEN:6,DIFFERENCE:7,DIVIDE:8,DST:9,EXCLUSION:10,HARD_LIGHT:11,HARD_MIX:12,HUE:13,INVERT:14,INVERT_RGB:15,LIGHTEN:16,LINEAR_BURN:17,LINEAR_DODGE:18,LINEAR_LIGHT:19,LUMINOSITY:20,MULTIPLY:21,NEGATION:22,NORMAL:23,OVERLAY:24,PIN_LIGHT:25,REFLECT:26,SATURATION:27,SCREEN:28,SOFT_LIGHT:29,SRC:30,SUBTRACT:31,VIVID_LIGHT:32},D3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",C3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return mix(dst,src,src.a*opacity);}",T3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=(dst.rgb+src.rgb)*0.5;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",E3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(b.xy,a.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",B3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=dst.rgb,b=src.rgb;vec3 c=mix(step(0.0,b)*(1.0-min(vec3(1.0),(1.0-a)/max(b,1e-9))),vec3(1.0),step(1.0,a));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",R3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=dst.rgb,b=src.rgb;vec3 c=step(0.0,a)*mix(min(vec3(1.0),a/max(1.0-b,1e-9)),vec3(1.0),step(1.0,b));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",k3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=min(dst.rgb,src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",I3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=abs(dst.rgb-src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",P3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb/max(src.rgb,1e-9);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",z3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb-2.0*dst.rgb*src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",L3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=min(dst.rgb,1.0);vec3 b=min(src.rgb,1.0);vec3 c=mix(2.0*a*b,1.0-2.0*(1.0-a)*(1.0-b),step(0.5,b));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",F3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=step(1.0,dst.rgb+src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",N3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(b.x,a.yz));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",O3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(1.0-src.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",U3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=src.rgb*max(1.0-dst.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",H3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(dst.rgb,src.rgb);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",G3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=clamp(src.rgb+dst.rgb-1.0,0.0,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",W3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=min(dst.rgb+src.rgb,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Q3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=clamp(2.0*src.rgb+dst.rgb-1.0,0.0,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",V3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(a.xy,b.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",j3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb*src.rgb;return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",q3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(1.0-abs(1.0-dst.rgb-src.rgb),0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Y3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return mix(dst,src,opacity);}",K3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=2.0*src.rgb*dst.rgb;vec3 b=1.0-2.0*(1.0-src.rgb)*(1.0-dst.rgb);vec3 c=mix(a,b,step(0.5,dst.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",X3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 src2=2.0*src.rgb;vec3 c=mix(mix(src2,dst.rgb,step(0.5*dst.rgb,src.rgb)),max(src2-1.0,vec3(0.0)),step(dst.rgb,src2-1.0));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",Z3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=min(dst.rgb*dst.rgb/max(1.0-src.rgb,1e-9),1.0);vec3 c=mix(a,src.rgb,step(1.0,src.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",J3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 a=RGBToHSL(dst.rgb);vec3 b=RGBToHSL(src.rgb);vec3 c=HSLToRGB(vec3(a.x,b.y,a.z));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",_3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=dst.rgb+src.rgb-min(dst.rgb*src.rgb,1.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",$3="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 src2=2.0*src.rgb;vec3 d=dst.rgb+(src2-1.0);vec3 w=step(0.5,src.rgb);vec3 a=dst.rgb-(1.0-src2)*dst.rgb*(1.0-dst.rgb);vec3 b=mix(d*(sqrt(dst.rgb)-dst.rgb),d*dst.rgb*((16.0*dst.rgb-12.0)*dst.rgb+3.0),w*(1.0-step(0.25,dst.rgb)));vec3 c=mix(a,b,w);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",e4="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){return src;}",t4="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=max(dst.rgb-src.rgb,0.0);return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",a4="vec4 blend(const in vec4 dst,const in vec4 src,const in float opacity){vec3 c=mix(max(1.0-min((1.0-dst.rgb)/(2.0*src.rgb),1.0),0.0),min(dst.rgb/(2.0*(1.0-src.rgb)),1.0),step(0.5,src.rgb));return mix(dst,vec4(c,max(dst.a,src.a)),opacity);}",o4=new Map([[ne.ADD,D3],[ne.ALPHA,C3],[ne.AVERAGE,T3],[ne.COLOR,E3],[ne.COLOR_BURN,B3],[ne.COLOR_DODGE,R3],[ne.DARKEN,k3],[ne.DIFFERENCE,I3],[ne.DIVIDE,P3],[ne.DST,null],[ne.EXCLUSION,z3],[ne.HARD_LIGHT,L3],[ne.HARD_MIX,F3],[ne.HUE,N3],[ne.INVERT,O3],[ne.INVERT_RGB,U3],[ne.LIGHTEN,H3],[ne.LINEAR_BURN,G3],[ne.LINEAR_DODGE,W3],[ne.LINEAR_LIGHT,Q3],[ne.LUMINOSITY,V3],[ne.MULTIPLY,j3],[ne.NEGATION,q3],[ne.NORMAL,Y3],[ne.OVERLAY,K3],[ne.PIN_LIGHT,X3],[ne.REFLECT,Z3],[ne.SATURATION,J3],[ne.SCREEN,_3],[ne.SOFT_LIGHT,$3],[ne.SRC,e4],[ne.SUBTRACT,t4],[ne.VIVID_LIGHT,a4]]),s4=class extends xi{constructor(e,t=1){super(),this._blendFunction=e,this.opacity=new J(t)}getOpacity(){return this.opacity.value}setOpacity(e){this.opacity.value=e}get blendFunction(){return this._blendFunction}set blendFunction(e){this._blendFunction=e,this.dispatchEvent({type:"change"})}getBlendFunction(){return this.blendFunction}setBlendFunction(e){this.blendFunction=e}getShaderCode(){return o4.get(this.blendFunction)}},dn=class extends xi{constructor(e,t,{attributes:a=ba.NONE,blendFunction:o=ne.NORMAL,defines:s=new Map,uniforms:r=new Map,extensions:n=null,vertexShader:i=null}={}){super(),this.name=e,this.renderer=null,this.attributes=a,this.fragmentShader=t,this.vertexShader=i,this.defines=s,this.uniforms=r,this.extensions=n,this.blendMode=new s4(o),this.blendMode.addEventListener("change",c=>this.setChanged()),this._inputColorSpace=hi,this._outputColorSpace=Zs}get inputColorSpace(){return this._inputColorSpace}set inputColorSpace(e){this._inputColorSpace=e,this.setChanged()}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e,this.setChanged()}set mainScene(e){}set mainCamera(e){}getName(){return this.name}setRenderer(e){this.renderer=e}getDefines(){return this.defines}getUniforms(){return this.uniforms}getExtensions(){return this.extensions}getBlendMode(){return this.blendMode}getAttributes(){return this.attributes}setAttributes(e){this.attributes=e,this.setChanged()}getFragmentShader(){return this.fragmentShader}setFragmentShader(e){this.fragmentShader=e,this.setChanged()}getVertexShader(){return this.vertexShader}setVertexShader(e){this.vertexShader=e,this.setChanged()}setChanged(){this.dispatchEvent({type:"change"})}setDepthTexture(e,t=us){}update(e,t,a){}setSize(e,t){}initialize(e,t,a){}dispose(){for(const e of Object.keys(this)){const t=this[e];(t instanceof Ie||t instanceof kl||t instanceof Wr||t instanceof kt)&&this[e].dispose()}}},zi={MEDIUM:2,LARGE:3},r4=`#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
varying vec2 vUv0;varying vec2 vUv1;varying vec2 vUv2;varying vec2 vUv3;void main(){vec4 sum=texture2D(inputBuffer,vUv0);sum+=texture2D(inputBuffer,vUv1);sum+=texture2D(inputBuffer,vUv2);sum+=texture2D(inputBuffer,vUv3);gl_FragColor=sum*0.25;
#include <colorspace_fragment>
}`,n4="uniform vec4 texelSize;uniform float kernel;uniform float scale;varying vec2 vUv0;varying vec2 vUv1;varying vec2 vUv2;varying vec2 vUv3;void main(){vec2 uv=position.xy*0.5+0.5;vec2 dUv=(texelSize.xy*vec2(kernel)+texelSize.zw)*scale;vUv0=vec2(uv.x-dUv.x,uv.y+dUv.y);vUv1=vec2(uv.x+dUv.x,uv.y+dUv.y);vUv2=vec2(uv.x+dUv.x,uv.y-dUv.y);vUv3=vec2(uv.x-dUv.x,uv.y-dUv.y);gl_Position=vec4(position.xy,1.0,1.0);}",i4=[new Float32Array([0,0]),new Float32Array([0,1,1]),new Float32Array([0,1,1,2]),new Float32Array([0,1,2,2,3]),new Float32Array([0,1,2,3,4,4,5]),new Float32Array([0,1,2,3,4,5,7,8,9,10])],l4=class extends Oe{constructor(e=new ve){super({name:"KawaseBlurMaterial",uniforms:{inputBuffer:new J(null),texelSize:new J(new ve),scale:new J(1),kernel:new J(0)},blending:Na,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:r4,vertexShader:n4}),this.setTexelSize(e.x,e.y),this.kernelSize=zi.MEDIUM}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.inputBuffer=e}get kernelSequence(){return i4[this.kernelSize]}get scale(){return this.uniforms.scale.value}set scale(e){this.uniforms.scale.value=e}getScale(){return this.uniforms.scale.value}setScale(e){this.uniforms.scale.value=e}getKernel(){return null}get kernel(){return this.uniforms.kernel.value}set kernel(e){this.uniforms.kernel.value=e}setKernel(e){this.kernel=e}setTexelSize(e,t){this.uniforms.texelSize.value.set(e,t,e*.5,t*.5)}setSize(e,t){const a=1/e,o=1/t;this.uniforms.texelSize.value.set(a,o,a*.5,o*.5)}},c4=class extends kt{constructor({kernelSize:e=zi.MEDIUM,resolutionScale:t=.5,width:a=xa.AUTO_SIZE,height:o=xa.AUTO_SIZE,resolutionX:s=a,resolutionY:r=o}={}){super("KawaseBlurPass"),this.renderTargetA=new Ie(1,1,{depthBuffer:!1}),this.renderTargetA.texture.name="Blur.Target.A",this.renderTargetB=this.renderTargetA.clone(),this.renderTargetB.texture.name="Blur.Target.B";const n=this.resolution=new xa(this,s,r,t);n.addEventListener("change",i=>this.setSize(n.baseWidth,n.baseHeight)),this._blurMaterial=new l4,this._blurMaterial.kernelSize=e,this.copyMaterial=new K1}getResolution(){return this.resolution}get blurMaterial(){return this._blurMaterial}set blurMaterial(e){this._blurMaterial=e}get dithering(){return this.copyMaterial.dithering}set dithering(e){this.copyMaterial.dithering=e}get kernelSize(){return this.blurMaterial.kernelSize}set kernelSize(e){this.blurMaterial.kernelSize=e}get width(){return this.resolution.width}set width(e){this.resolution.preferredWidth=e}get height(){return this.resolution.height}set height(e){this.resolution.preferredHeight=e}get scale(){return this.blurMaterial.scale}set scale(e){this.blurMaterial.scale=e}getScale(){return this.blurMaterial.scale}setScale(e){this.blurMaterial.scale=e}getKernelSize(){return this.kernelSize}setKernelSize(e){this.kernelSize=e}getResolutionScale(){return this.resolution.scale}setResolutionScale(e){this.resolution.scale=e}render(e,t,a,o,s){const r=this.scene,n=this.camera,i=this.renderTargetA,c=this.renderTargetB,l=this.blurMaterial,f=l.kernelSequence;let d=t;this.fullscreenMaterial=l;for(let h=0,u=f.length;h<u;++h){const p=(h&1)===0?i:c;l.kernel=f[h],l.inputBuffer=d.texture,e.setRenderTarget(p),e.render(r,n),d=p}this.fullscreenMaterial=this.copyMaterial,this.copyMaterial.inputBuffer=d.texture,e.setRenderTarget(this.renderToScreen?null:a),e.render(r,n)}setSize(e,t){const a=this.resolution;a.setBaseSize(e,t);const o=a.width,s=a.height;this.renderTargetA.setSize(o,s),this.renderTargetB.setSize(o,s),this.blurMaterial.setSize(e,t)}initialize(e,t,a){a!==void 0&&(this.renderTargetA.texture.type=a,this.renderTargetB.texture.type=a,a!==oa?(this.blurMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1",this.copyMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1"):e!==null&&e.outputColorSpace===_e&&(this.renderTargetA.texture.colorSpace=_e,this.renderTargetB.texture.colorSpace=_e))}static get AUTO_SIZE(){return xa.AUTO_SIZE}},f4=`#include <common>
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
}`,d4=class extends Oe{constructor(e=!1,t=null){super({name:"LuminanceMaterial",defines:{THREE_REVISION:_s.replace(/\D+/g,"")},uniforms:{inputBuffer:new J(null),threshold:new J(0),smoothing:new J(1),range:new J(null)},blending:Na,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:f4,vertexShader:Ii}),this.colorOutput=e,this.luminanceRange=t}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get threshold(){return this.uniforms.threshold.value}set threshold(e){this.smoothing>0||e>0?this.defines.THRESHOLD="1":delete this.defines.THRESHOLD,this.uniforms.threshold.value=e}getThreshold(){return this.threshold}setThreshold(e){this.threshold=e}get smoothing(){return this.uniforms.smoothing.value}set smoothing(e){this.threshold>0||e>0?this.defines.THRESHOLD="1":delete this.defines.THRESHOLD,this.uniforms.smoothing.value=e}getSmoothingFactor(){return this.smoothing}setSmoothingFactor(e){this.smoothing=e}get useThreshold(){return this.threshold>0||this.smoothing>0}set useThreshold(e){}get colorOutput(){return this.defines.COLOR!==void 0}set colorOutput(e){e?this.defines.COLOR="1":delete this.defines.COLOR,this.needsUpdate=!0}isColorOutputEnabled(e){return this.colorOutput}setColorOutputEnabled(e){this.colorOutput=e}get useRange(){return this.luminanceRange!==null}set useRange(e){this.luminanceRange=null}get luminanceRange(){return this.uniforms.range.value}set luminanceRange(e){e!==null?this.defines.RANGE="1":delete this.defines.RANGE,this.uniforms.range.value=e,this.needsUpdate=!0}getLuminanceRange(){return this.luminanceRange}setLuminanceRange(e){this.luminanceRange=e}},Z1=class extends kt{constructor({renderTarget:e,luminanceRange:t,colorOutput:a,resolutionScale:o=1,width:s=xa.AUTO_SIZE,height:r=xa.AUTO_SIZE,resolutionX:n=s,resolutionY:i=r}={}){super("LuminancePass"),this.fullscreenMaterial=new d4(a,t),this.needsSwap=!1,this.renderTarget=e,this.renderTarget===void 0&&(this.renderTarget=new Ie(1,1,{depthBuffer:!1}),this.renderTarget.texture.name="LuminancePass.Target");const c=this.resolution=new xa(this,n,i,o);c.addEventListener("change",l=>this.setSize(c.baseWidth,c.baseHeight))}get texture(){return this.renderTarget.texture}getTexture(){return this.renderTarget.texture}getResolution(){return this.resolution}render(e,t,a,o,s){const r=this.fullscreenMaterial;r.inputBuffer=t.texture,e.setRenderTarget(this.renderToScreen?null:this.renderTarget),e.render(this.scene,this.camera)}setSize(e,t){const a=this.resolution;a.setBaseSize(e,t),this.renderTarget.setSize(a.width,a.height)}initialize(e,t,a){a!==void 0&&a!==oa&&(this.renderTarget.texture.type=a,this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}},h4=`#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
#define WEIGHT_INNER 0.125
#define WEIGHT_OUTER 0.05556
varying vec2 vUv;varying vec2 vUv00;varying vec2 vUv01;varying vec2 vUv02;varying vec2 vUv03;varying vec2 vUv04;varying vec2 vUv05;varying vec2 vUv06;varying vec2 vUv07;varying vec2 vUv08;varying vec2 vUv09;varying vec2 vUv10;varying vec2 vUv11;float clampToBorder(const in vec2 uv){return float(uv.s>=0.0&&uv.s<=1.0&&uv.t>=0.0&&uv.t<=1.0);}void main(){vec4 c=vec4(0.0);vec4 w=WEIGHT_INNER*vec4(clampToBorder(vUv00),clampToBorder(vUv01),clampToBorder(vUv02),clampToBorder(vUv03));c+=w.x*texture2D(inputBuffer,vUv00);c+=w.y*texture2D(inputBuffer,vUv01);c+=w.z*texture2D(inputBuffer,vUv02);c+=w.w*texture2D(inputBuffer,vUv03);w=WEIGHT_OUTER*vec4(clampToBorder(vUv04),clampToBorder(vUv05),clampToBorder(vUv06),clampToBorder(vUv07));c+=w.x*texture2D(inputBuffer,vUv04);c+=w.y*texture2D(inputBuffer,vUv05);c+=w.z*texture2D(inputBuffer,vUv06);c+=w.w*texture2D(inputBuffer,vUv07);w=WEIGHT_OUTER*vec4(clampToBorder(vUv08),clampToBorder(vUv09),clampToBorder(vUv10),clampToBorder(vUv11));c+=w.x*texture2D(inputBuffer,vUv08);c+=w.y*texture2D(inputBuffer,vUv09);c+=w.z*texture2D(inputBuffer,vUv10);c+=w.w*texture2D(inputBuffer,vUv11);c+=WEIGHT_OUTER*texture2D(inputBuffer,vUv);gl_FragColor=c;
#include <colorspace_fragment>
}`,u4="uniform vec2 texelSize;varying vec2 vUv;varying vec2 vUv00;varying vec2 vUv01;varying vec2 vUv02;varying vec2 vUv03;varying vec2 vUv04;varying vec2 vUv05;varying vec2 vUv06;varying vec2 vUv07;varying vec2 vUv08;varying vec2 vUv09;varying vec2 vUv10;varying vec2 vUv11;void main(){vUv=position.xy*0.5+0.5;vUv00=vUv+texelSize*vec2(-1.0,1.0);vUv01=vUv+texelSize*vec2(1.0,1.0);vUv02=vUv+texelSize*vec2(-1.0,-1.0);vUv03=vUv+texelSize*vec2(1.0,-1.0);vUv04=vUv+texelSize*vec2(-2.0,2.0);vUv05=vUv+texelSize*vec2(0.0,2.0);vUv06=vUv+texelSize*vec2(2.0,2.0);vUv07=vUv+texelSize*vec2(-2.0,0.0);vUv08=vUv+texelSize*vec2(2.0,0.0);vUv09=vUv+texelSize*vec2(-2.0,-2.0);vUv10=vUv+texelSize*vec2(0.0,-2.0);vUv11=vUv+texelSize*vec2(2.0,-2.0);gl_Position=vec4(position.xy,1.0,1.0);}",p4=class extends Oe{constructor(){super({name:"DownsamplingMaterial",uniforms:{inputBuffer:new J(null),texelSize:new J(new ee)},blending:Na,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:h4,vertexShader:u4})}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setSize(e,t){this.uniforms.texelSize.value.set(1/e,1/t)}},g4=`#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;uniform mediump sampler2D supportBuffer;
#else
uniform lowp sampler2D inputBuffer;uniform lowp sampler2D supportBuffer;
#endif
uniform float radius;varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;varying vec2 vUv2;varying vec2 vUv3;varying vec2 vUv4;varying vec2 vUv5;varying vec2 vUv6;varying vec2 vUv7;void main(){vec4 c=vec4(0.0);c+=texture2D(inputBuffer,vUv0)*0.0625;c+=texture2D(inputBuffer,vUv1)*0.125;c+=texture2D(inputBuffer,vUv2)*0.0625;c+=texture2D(inputBuffer,vUv3)*0.125;c+=texture2D(inputBuffer,vUv)*0.25;c+=texture2D(inputBuffer,vUv4)*0.125;c+=texture2D(inputBuffer,vUv5)*0.0625;c+=texture2D(inputBuffer,vUv6)*0.125;c+=texture2D(inputBuffer,vUv7)*0.0625;vec4 baseColor=texture2D(supportBuffer,vUv);gl_FragColor=mix(baseColor,c,radius);
#include <colorspace_fragment>
}`,v4="uniform vec2 texelSize;varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;varying vec2 vUv2;varying vec2 vUv3;varying vec2 vUv4;varying vec2 vUv5;varying vec2 vUv6;varying vec2 vUv7;void main(){vUv=position.xy*0.5+0.5;vUv0=vUv+texelSize*vec2(-1.0,1.0);vUv1=vUv+texelSize*vec2(0.0,1.0);vUv2=vUv+texelSize*vec2(1.0,1.0);vUv3=vUv+texelSize*vec2(-1.0,0.0);vUv4=vUv+texelSize*vec2(1.0,0.0);vUv5=vUv+texelSize*vec2(-1.0,-1.0);vUv6=vUv+texelSize*vec2(0.0,-1.0);vUv7=vUv+texelSize*vec2(1.0,-1.0);gl_Position=vec4(position.xy,1.0,1.0);}",m4=class extends Oe{constructor(){super({name:"UpsamplingMaterial",uniforms:{inputBuffer:new J(null),supportBuffer:new J(null),texelSize:new J(new ee),radius:new J(.85)},blending:Na,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:g4,vertexShader:v4})}set inputBuffer(e){this.uniforms.inputBuffer.value=e}set supportBuffer(e){this.uniforms.supportBuffer.value=e}get radius(){return this.uniforms.radius.value}set radius(e){this.uniforms.radius.value=e}setSize(e,t){this.uniforms.texelSize.value.set(1/e,1/t)}},x4=class extends kt{constructor(){super("MipmapBlurPass"),this.needsSwap=!1,this.renderTarget=new Ie(1,1,{depthBuffer:!1}),this.renderTarget.texture.name="Upsampling.Mipmap0",this.downsamplingMipmaps=[],this.upsamplingMipmaps=[],this.downsamplingMaterial=new p4,this.upsamplingMaterial=new m4,this.resolution=new ee}get texture(){return this.renderTarget.texture}get levels(){return this.downsamplingMipmaps.length}set levels(e){if(this.levels!==e){const t=this.renderTarget;this.dispose(),this.downsamplingMipmaps=[],this.upsamplingMipmaps=[];for(let a=0;a<e;++a){const o=t.clone();o.texture.name="Downsampling.Mipmap"+a,this.downsamplingMipmaps.push(o)}this.upsamplingMipmaps.push(t);for(let a=1,o=e-1;a<o;++a){const s=t.clone();s.texture.name="Upsampling.Mipmap"+a,this.upsamplingMipmaps.push(s)}this.setSize(this.resolution.x,this.resolution.y)}}get radius(){return this.upsamplingMaterial.radius}set radius(e){this.upsamplingMaterial.radius=e}render(e,t,a,o,s){const{scene:r,camera:n}=this,{downsamplingMaterial:i,upsamplingMaterial:c}=this,{downsamplingMipmaps:l,upsamplingMipmaps:f}=this;let d=t;this.fullscreenMaterial=i;for(let h=0,u=l.length;h<u;++h){const p=l[h];i.setSize(d.width,d.height),i.inputBuffer=d.texture,e.setRenderTarget(p),e.render(r,n),d=p}this.fullscreenMaterial=c;for(let h=f.length-1;h>=0;--h){const u=f[h];c.setSize(d.width,d.height),c.inputBuffer=d.texture,c.supportBuffer=l[h].texture,e.setRenderTarget(u),e.render(r,n),d=u}}setSize(e,t){const a=this.resolution;a.set(e,t);let o=a.width,s=a.height;for(let r=0,n=this.downsamplingMipmaps.length;r<n;++r)o=Math.round(o*.5),s=Math.round(s*.5),this.downsamplingMipmaps[r].setSize(o,s),r<this.upsamplingMipmaps.length&&this.upsamplingMipmaps[r].setSize(o,s)}initialize(e,t,a){if(a!==void 0){const o=this.downsamplingMipmaps.concat(this.upsamplingMipmaps);for(const s of o)s.texture.type=a;if(a!==oa)this.downsamplingMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1",this.upsamplingMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1";else if(e!==null&&e.outputColorSpace===_e)for(const s of o)s.texture.colorSpace=_e}}dispose(){super.dispose();for(const e of this.downsamplingMipmaps.concat(this.upsamplingMipmaps))e.dispose()}},b4=`#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D map;
#else
uniform lowp sampler2D map;
#endif
uniform float intensity;void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){outputColor=texture2D(map,uv)*intensity;}`,w4=class extends dn{constructor({blendFunction:e=ne.SCREEN,luminanceThreshold:t=1,luminanceSmoothing:a=.03,mipmapBlur:o=!0,intensity:s=1,radius:r=.85,levels:n=8,kernelSize:i=zi.LARGE,resolutionScale:c=.5,width:l=xa.AUTO_SIZE,height:f=xa.AUTO_SIZE,resolutionX:d=l,resolutionY:h=f}={}){super("BloomEffect",b4,{blendFunction:e,uniforms:new Map([["map",new J(null)],["intensity",new J(s)]])}),this.renderTarget=new Ie(1,1,{depthBuffer:!1}),this.renderTarget.texture.name="Bloom.Target",this.blurPass=new c4({kernelSize:i}),this.luminancePass=new Z1({colorOutput:!0}),this.luminanceMaterial.threshold=t,this.luminanceMaterial.smoothing=a,this.mipmapBlurPass=new x4,this.mipmapBlurPass.enabled=o,this.mipmapBlurPass.radius=r,this.mipmapBlurPass.levels=n,this.uniforms.get("map").value=o?this.mipmapBlurPass.texture:this.renderTarget.texture;const u=this.resolution=new xa(this,d,h,c);u.addEventListener("change",p=>this.setSize(u.baseWidth,u.baseHeight))}get texture(){return this.mipmapBlurPass.enabled?this.mipmapBlurPass.texture:this.renderTarget.texture}getTexture(){return this.texture}getResolution(){return this.resolution}getBlurPass(){return this.blurPass}getLuminancePass(){return this.luminancePass}get luminanceMaterial(){return this.luminancePass.fullscreenMaterial}getLuminanceMaterial(){return this.luminancePass.fullscreenMaterial}get width(){return this.resolution.width}set width(e){this.resolution.preferredWidth=e}get height(){return this.resolution.height}set height(e){this.resolution.preferredHeight=e}get dithering(){return this.blurPass.dithering}set dithering(e){this.blurPass.dithering=e}get kernelSize(){return this.blurPass.kernelSize}set kernelSize(e){this.blurPass.kernelSize=e}get distinction(){return console.warn(this.name,"distinction was removed"),1}set distinction(e){console.warn(this.name,"distinction was removed")}get intensity(){return this.uniforms.get("intensity").value}set intensity(e){this.uniforms.get("intensity").value=e}getIntensity(){return this.intensity}setIntensity(e){this.intensity=e}getResolutionScale(){return this.resolution.scale}setResolutionScale(e){this.resolution.scale=e}update(e,t,a){const o=this.renderTarget,s=this.luminancePass;s.enabled?(s.render(e,t),this.mipmapBlurPass.enabled?this.mipmapBlurPass.render(e,s.renderTarget):this.blurPass.render(e,s.renderTarget,o)):this.mipmapBlurPass.enabled?this.mipmapBlurPass.render(e,t):this.blurPass.render(e,t,o)}setSize(e,t){const a=this.resolution;a.setBaseSize(e,t),this.renderTarget.setSize(a.width,a.height),this.blurPass.resolution.copy(a),this.luminancePass.setSize(e,t),this.mipmapBlurPass.setSize(e,t)}initialize(e,t,a){this.blurPass.initialize(e,t,a),this.luminancePass.initialize(e,t,a),this.mipmapBlurPass.initialize(e,t,a),a!==void 0&&(this.renderTarget.texture.type=a,e!==null&&e.outputColorSpace===_e&&(this.renderTarget.texture.colorSpace=_e))}},ol=class extends kt{constructor(e,t="inputBuffer"){super("ShaderPass"),this.fullscreenMaterial=e,this.input=t}setInput(e){this.input=e}render(e,t,a,o,s){const r=this.fullscreenMaterial.uniforms;t!==null&&r!==void 0&&r[this.input]!==void 0&&(r[this.input].value=t.texture),e.setRenderTarget(this.renderToScreen?null:a),e.render(this.scene,this.camera)}initialize(e,t,a){a!==void 0&&a!==oa&&(this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}},y4=class extends kt{constructor(e,t,a=null){super("RenderPass",e,t),this.needsSwap=!1,this.needsDepthBlit=!0,this.clearPass=new Pi,this.overrideMaterialManager=a===null?null:new al(a),this.ignoreBackground=!1,this.skipShadowMapUpdate=!1,this.selection=null}set mainScene(e){this.scene=e}set mainCamera(e){this.camera=e}get renderToScreen(){return super.renderToScreen}set renderToScreen(e){super.renderToScreen=e,this.clearPass.renderToScreen=e}get overrideMaterial(){const e=this.overrideMaterialManager;return e!==null?e.material:null}set overrideMaterial(e){const t=this.overrideMaterialManager;e!==null?t!==null?t.setMaterial(e):this.overrideMaterialManager=new al(e):t!==null&&(t.dispose(),this.overrideMaterialManager=null)}getOverrideMaterial(){return this.overrideMaterial}setOverrideMaterial(e){this.overrideMaterial=e}get clear(){return this.clearPass.enabled}set clear(e){this.clearPass.enabled=e}getSelection(){return this.selection}setSelection(e){this.selection=e}isBackgroundDisabled(){return this.ignoreBackground}setBackgroundDisabled(e){this.ignoreBackground=e}isShadowMapDisabled(){return this.skipShadowMapUpdate}setShadowMapDisabled(e){this.skipShadowMapUpdate=e}getClearPass(){return this.clearPass}render(e,t,a,o,s){const r=this.scene,n=this.camera,i=this.selection,c=n.layers.mask,l=r.background,f=e.shadowMap.autoUpdate,d=this.renderToScreen?null:t;i!==null&&n.layers.set(i.getLayer()),this.skipShadowMapUpdate&&(e.shadowMap.autoUpdate=!1),(this.ignoreBackground||this.clearPass.overrideClearColor!==null)&&(r.background=null),this.clearPass.enabled&&this.clearPass.render(e,t),e.setRenderTarget(d),this.overrideMaterialManager!==null?this.overrideMaterialManager.render(e,r,n):e.render(r,n),n.layers.mask=c,r.background=l,e.shadowMap.autoUpdate=f}},J1={COLOR:2},A4={DISABLED:0},jo={LOW:0,MEDIUM:1,HIGH:2,ULTRA:3},St={LINEAR:0,REINHARD:1,REINHARD2:2,REINHARD2_ADAPTIVE:3,OPTIMIZED_CINEON:5,CINEON:5,ACES_FILMIC:6,AGX:7,NEUTRAL:8},M4=`varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;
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
}`,S4=`uniform vec2 texelSize;varying vec2 vUv;varying vec2 vUv0;varying vec2 vUv1;
#if EDGE_DETECTION_MODE != 0
varying vec2 vUv2;varying vec2 vUv3;varying vec2 vUv4;varying vec2 vUv5;
#endif
void main(){vUv=position.xy*0.5+0.5;vUv0=vUv+texelSize*vec2(-1.0,0.0);vUv1=vUv+texelSize*vec2(0.0,-1.0);
#if EDGE_DETECTION_MODE != 0
vUv2=vUv+texelSize*vec2(1.0,0.0);vUv3=vUv+texelSize*vec2(0.0,1.0);vUv4=vUv+texelSize*vec2(-2.0,0.0);vUv5=vUv+texelSize*vec2(0.0,-2.0);
#endif
gl_Position=vec4(position.xy,1.0,1.0);}`,D4=class extends Oe{constructor(e=new ee,t=J1.COLOR){super({name:"EdgeDetectionMaterial",defines:{THREE_REVISION:_s.replace(/\D+/g,""),LOCAL_CONTRAST_ADAPTATION_FACTOR:"2.0",EDGE_THRESHOLD:"0.1",DEPTH_THRESHOLD:"0.01",PREDICATION_MODE:"0",PREDICATION_THRESHOLD:"0.01",PREDICATION_SCALE:"2.0",PREDICATION_STRENGTH:"1.0",DEPTH_PACKING:"0"},uniforms:{inputBuffer:new J(null),depthBuffer:new J(null),predicationBuffer:new J(null),texelSize:new J(e)},blending:Na,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:M4,vertexShader:S4}),this.edgeDetectionMode=t}set depthBuffer(e){this.uniforms.depthBuffer.value=e}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}setDepthBuffer(e,t=us){this.depthBuffer=e,this.depthPacking=t}get edgeDetectionMode(){return Number(this.defines.EDGE_DETECTION_MODE)}set edgeDetectionMode(e){this.defines.EDGE_DETECTION_MODE=e.toFixed(0),this.needsUpdate=!0}getEdgeDetectionMode(){return this.edgeDetectionMode}setEdgeDetectionMode(e){this.edgeDetectionMode=e}get localContrastAdaptationFactor(){return Number(this.defines.LOCAL_CONTRAST_ADAPTATION_FACTOR)}set localContrastAdaptationFactor(e){this.defines.LOCAL_CONTRAST_ADAPTATION_FACTOR=e.toFixed("6"),this.needsUpdate=!0}getLocalContrastAdaptationFactor(){return this.localContrastAdaptationFactor}setLocalContrastAdaptationFactor(e){this.localContrastAdaptationFactor=e}get edgeDetectionThreshold(){return Number(this.defines.EDGE_THRESHOLD)}set edgeDetectionThreshold(e){this.defines.EDGE_THRESHOLD=e.toFixed("6"),this.defines.DEPTH_THRESHOLD=(e*.1).toFixed("6"),this.needsUpdate=!0}getEdgeDetectionThreshold(){return this.edgeDetectionThreshold}setEdgeDetectionThreshold(e){this.edgeDetectionThreshold=e}get predicationMode(){return Number(this.defines.PREDICATION_MODE)}set predicationMode(e){this.defines.PREDICATION_MODE=e.toFixed(0),this.needsUpdate=!0}getPredicationMode(){return this.predicationMode}setPredicationMode(e){this.predicationMode=e}set predicationBuffer(e){this.uniforms.predicationBuffer.value=e}setPredicationBuffer(e){this.uniforms.predicationBuffer.value=e}get predicationThreshold(){return Number(this.defines.PREDICATION_THRESHOLD)}set predicationThreshold(e){this.defines.PREDICATION_THRESHOLD=e.toFixed("6"),this.needsUpdate=!0}getPredicationThreshold(){return this.predicationThreshold}setPredicationThreshold(e){this.predicationThreshold=e}get predicationScale(){return Number(this.defines.PREDICATION_SCALE)}set predicationScale(e){this.defines.PREDICATION_SCALE=e.toFixed("6"),this.needsUpdate=!0}getPredicationScale(){return this.predicationScale}setPredicationScale(e){this.predicationScale=e}get predicationStrength(){return Number(this.defines.PREDICATION_STRENGTH)}set predicationStrength(e){this.defines.PREDICATION_STRENGTH=e.toFixed("6"),this.needsUpdate=!0}getPredicationStrength(){return this.predicationStrength}setPredicationStrength(e){this.predicationStrength=e}setSize(e,t){this.uniforms.texelSize.value.set(1/e,1/t)}},C4=`#define sampleLevelZeroOffset(t, coord, offset) texture2D(t, coord + offset * texelSize)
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
}if(e.r>0.0){vec2 d;vec3 coords;coords.y=searchYUp(vOffset[1].xy,vOffset[2].z);coords.x=vOffset[0].x;d.x=coords.y;float e1=texture2D(inputBuffer,coords.xy).g;coords.z=searchYDown(vOffset[1].zw,vOffset[2].w);d.y=coords.z;d=round(resolution.yy*d-vPixCoord.yy);vec2 sqrtD=sqrt(abs(d));float e2=sampleLevelZeroOffset(inputBuffer,coords.xz,vec2(0,1)).g;weights.ba=area(sqrtD,e1,e2,subsampleIndices.x);coords.x=vUv.x;detectVerticalCornerPattern(weights.ba,coords.xyxz,d);}gl_FragColor=weights;}`,T4="uniform vec2 texelSize;uniform vec2 resolution;varying vec2 vUv;varying vec4 vOffset[3];varying vec2 vPixCoord;void main(){vUv=position.xy*0.5+0.5;vPixCoord=vUv*resolution;vOffset[0]=vUv.xyxy+texelSize.xyxy*vec4(-0.25,-0.125,1.25,-0.125);vOffset[1]=vUv.xyxy+texelSize.xyxy*vec4(-0.125,-0.25,-0.125,1.25);vOffset[2]=vec4(vOffset[0].xz,vOffset[1].yw)+vec4(-2.0,2.0,-2.0,2.0)*texelSize.xxyy*MAX_SEARCH_STEPS_FLOAT;gl_Position=vec4(position.xy,1.0,1.0);}",E4=class extends Oe{constructor(e=new ee,t=new ee){super({name:"SMAAWeightsMaterial",defines:{MAX_SEARCH_STEPS_INT:"16",MAX_SEARCH_STEPS_FLOAT:"16.0",MAX_SEARCH_STEPS_DIAG_INT:"8",MAX_SEARCH_STEPS_DIAG_FLOAT:"8.0",CORNER_ROUNDING:"25",CORNER_ROUNDING_NORM:"0.25",AREATEX_MAX_DISTANCE:"16.0",AREATEX_MAX_DISTANCE_DIAG:"20.0",AREATEX_PIXEL_SIZE:"(1.0 / vec2(160.0, 560.0))",AREATEX_SUBTEX_SIZE:"(1.0 / 7.0)",SEARCHTEX_SIZE:"vec2(66.0, 33.0)",SEARCHTEX_PACKED_SIZE:"vec2(64.0, 16.0)"},uniforms:{inputBuffer:new J(null),searchTexture:new J(null),areaTexture:new J(null),resolution:new J(t),texelSize:new J(e)},blending:Na,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:C4,vertexShader:T4})}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get searchTexture(){return this.uniforms.searchTexture.value}set searchTexture(e){this.uniforms.searchTexture.value=e}get areaTexture(){return this.uniforms.areaTexture.value}set areaTexture(e){this.uniforms.areaTexture.value=e}setLookupTextures(e,t){this.searchTexture=e,this.areaTexture=t}get orthogonalSearchSteps(){return Number(this.defines.MAX_SEARCH_STEPS_INT)}set orthogonalSearchSteps(e){const t=Math.min(Math.max(e,0),112);this.defines.MAX_SEARCH_STEPS_INT=t.toFixed("0"),this.defines.MAX_SEARCH_STEPS_FLOAT=t.toFixed("1"),this.needsUpdate=!0}setOrthogonalSearchSteps(e){this.orthogonalSearchSteps=e}get diagonalSearchSteps(){return Number(this.defines.MAX_SEARCH_STEPS_DIAG_INT)}set diagonalSearchSteps(e){const t=Math.min(Math.max(e,0),20);this.defines.MAX_SEARCH_STEPS_DIAG_INT=t.toFixed("0"),this.defines.MAX_SEARCH_STEPS_DIAG_FLOAT=t.toFixed("1"),this.needsUpdate=!0}setDiagonalSearchSteps(e){this.diagonalSearchSteps=e}get diagonalDetection(){return this.defines.DISABLE_DIAG_DETECTION===void 0}set diagonalDetection(e){e?delete this.defines.DISABLE_DIAG_DETECTION:this.defines.DISABLE_DIAG_DETECTION="1",this.needsUpdate=!0}isDiagonalDetectionEnabled(){return this.diagonalDetection}setDiagonalDetectionEnabled(e){this.diagonalDetection=e}get cornerRounding(){return Number(this.defines.CORNER_ROUNDING)}set cornerRounding(e){const t=Math.min(Math.max(e,0),100);this.defines.CORNER_ROUNDING=t.toFixed("4"),this.defines.CORNER_ROUNDING_NORM=(t/100).toFixed("4"),this.needsUpdate=!0}setCornerRounding(e){this.cornerRounding=e}get cornerDetection(){return this.defines.DISABLE_CORNER_DETECTION===void 0}set cornerDetection(e){e?delete this.defines.DISABLE_CORNER_DETECTION:this.defines.DISABLE_CORNER_DETECTION="1",this.needsUpdate=!0}isCornerRoundingEnabled(){return this.cornerDetection}setCornerRoundingEnabled(e){this.cornerDetection=e}setSize(e,t){const a=this.uniforms;a.texelSize.value.set(1/e,1/t),a.resolution.value.set(e,t)}},sl="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAQCAYAAACm53kpAAAAeElEQVRYR+2XSwqAMAxEJ168ePEqwRSKhIIiuHjJqiU0gWE+1CQdApcVAMUAuARaMGCX1MIL/Ow13++9lW2s3mW9MWvsnWc/2fvGygwPAN4E8QzAA4CXAB6AHjG4JTHYI1ey3pcx6FHnEfhLDOIBKAmUBK6/ANUDTlROXAHd9EC1AAAAAElFTkSuQmCC",rl="data:image/png;base64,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",B4="uniform sampler2D weightMap;varying vec2 vOffset0;varying vec2 vOffset1;void movec(const in bvec2 c,inout vec2 variable,const in vec2 value){if(c.x){variable.x=value.x;}if(c.y){variable.y=value.y;}}void movec(const in bvec4 c,inout vec4 variable,const in vec4 value){movec(c.xy,variable.xy,value.xy);movec(c.zw,variable.zw,value.zw);}void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){vec4 a;a.x=texture2D(weightMap,vOffset0).a;a.y=texture2D(weightMap,vOffset1).g;a.wz=texture2D(weightMap,uv).rb;vec4 color=inputColor;if(dot(a,vec4(1.0))>=1e-5){bool h=max(a.x,a.z)>max(a.y,a.w);vec4 blendingOffset=vec4(0.0,a.y,0.0,a.w);vec2 blendingWeight=a.yw;movec(bvec4(h),blendingOffset,vec4(a.x,0.0,a.z,0.0));movec(bvec2(h),blendingWeight,a.xz);blendingWeight/=dot(blendingWeight,vec2(1.0));vec4 blendingCoord=blendingOffset*vec4(texelSize,-texelSize)+uv.xyxy;color=blendingWeight.x*texture2D(inputBuffer,blendingCoord.xy);color+=blendingWeight.y*texture2D(inputBuffer,blendingCoord.zw);}outputColor=color;}",R4="varying vec2 vOffset0;varying vec2 vOffset1;void mainSupport(const in vec2 uv){vOffset0=uv+texelSize*vec2(1.0,0.0);vOffset1=uv+texelSize*vec2(0.0,1.0);}",k4=class extends dn{constructor({blendFunction:e=ne.SRC,preset:t=jo.MEDIUM,edgeDetectionMode:a=J1.COLOR,predicationMode:o=A4.DISABLED}={}){super("SMAAEffect",B4,{vertexShader:R4,blendFunction:e,attributes:ba.CONVOLUTION|ba.DEPTH,uniforms:new Map([["weightMap",new J(null)]])});let s,r;arguments.length>1&&(s=arguments[0],r=arguments[1],arguments.length>2&&(t=arguments[2]),arguments.length>3&&(a=arguments[3])),this.renderTargetEdges=new Ie(1,1,{depthBuffer:!1}),this.renderTargetEdges.texture.name="SMAA.Edges",this.renderTargetWeights=this.renderTargetEdges.clone(),this.renderTargetWeights.texture.name="SMAA.Weights",this.uniforms.get("weightMap").value=this.renderTargetWeights.texture,this.clearPass=new Pi(!0,!1,!1),this.clearPass.overrideClearColor=new Ke(0),this.clearPass.overrideClearAlpha=1,this.edgeDetectionPass=new ol(new D4),this.edgeDetectionMaterial.edgeDetectionMode=a,this.edgeDetectionMaterial.predicationMode=o,this.weightsPass=new ol(new E4);const n=new Gc;n.onLoad=()=>{const i=new Wr(s);i.name="SMAA.Search",i.magFilter=rt,i.minFilter=rt,i.generateMipmaps=!1,i.needsUpdate=!0,i.flipY=!0,this.weightsMaterial.searchTexture=i;const c=new Wr(r);c.name="SMAA.Area",c.magFilter=ke,c.minFilter=ke,c.generateMipmaps=!1,c.needsUpdate=!0,c.flipY=!1,this.weightsMaterial.areaTexture=c,this.dispatchEvent({type:"load"})},n.itemStart("search"),n.itemStart("area"),s!==void 0&&r!==void 0?(n.itemEnd("search"),n.itemEnd("area")):typeof Image<"u"&&(s=new Image,r=new Image,s.addEventListener("load",()=>n.itemEnd("search")),r.addEventListener("load",()=>n.itemEnd("area")),s.src=sl,r.src=rl),this.applyPreset(t)}get edgesTexture(){return this.renderTargetEdges.texture}getEdgesTexture(){return this.edgesTexture}get weightsTexture(){return this.renderTargetWeights.texture}getWeightsTexture(){return this.weightsTexture}get edgeDetectionMaterial(){return this.edgeDetectionPass.fullscreenMaterial}get colorEdgesMaterial(){return this.edgeDetectionMaterial}getEdgeDetectionMaterial(){return this.edgeDetectionMaterial}get weightsMaterial(){return this.weightsPass.fullscreenMaterial}getWeightsMaterial(){return this.weightsMaterial}setEdgeDetectionThreshold(e){this.edgeDetectionMaterial.edgeDetectionThreshold=e}setOrthogonalSearchSteps(e){this.weightsMaterial.orthogonalSearchSteps=e}applyPreset(e){const t=this.edgeDetectionMaterial,a=this.weightsMaterial;switch(e){case jo.LOW:t.edgeDetectionThreshold=.15,a.orthogonalSearchSteps=4,a.diagonalDetection=!1,a.cornerDetection=!1;break;case jo.MEDIUM:t.edgeDetectionThreshold=.1,a.orthogonalSearchSteps=8,a.diagonalDetection=!1,a.cornerDetection=!1;break;case jo.HIGH:t.edgeDetectionThreshold=.1,a.orthogonalSearchSteps=16,a.diagonalSearchSteps=8,a.cornerRounding=25,a.diagonalDetection=!0,a.cornerDetection=!0;break;case jo.ULTRA:t.edgeDetectionThreshold=.05,a.orthogonalSearchSteps=32,a.diagonalSearchSteps=16,a.cornerRounding=25,a.diagonalDetection=!0,a.cornerDetection=!0;break}}setDepthTexture(e,t=us){this.edgeDetectionMaterial.depthBuffer=e,this.edgeDetectionMaterial.depthPacking=t}update(e,t,a){this.clearPass.render(e,this.renderTargetEdges),this.edgeDetectionPass.render(e,t,this.renderTargetEdges),this.weightsPass.render(e,this.renderTargetEdges,this.renderTargetWeights)}setSize(e,t){this.edgeDetectionMaterial.setSize(e,t),this.weightsMaterial.setSize(e,t),this.renderTargetEdges.setSize(e,t),this.renderTargetWeights.setSize(e,t)}dispose(){const{searchTexture:e,areaTexture:t}=this.weightsMaterial;e!==null&&t!==null&&(e.dispose(),t.dispose()),super.dispose()}static get searchImageDataURL(){return sl}static get areaImageDataURL(){return rl}},I4=`#include <packing>
#define packFloatToRGBA(v) packDepthToRGBA(v)
#define unpackRGBAToFloat(v) unpackRGBAToDepth(v)
uniform lowp sampler2D luminanceBuffer0;uniform lowp sampler2D luminanceBuffer1;uniform float minLuminance;uniform float deltaTime;uniform float tau;varying vec2 vUv;void main(){float l0=unpackRGBAToFloat(texture2D(luminanceBuffer0,vUv));
#if __VERSION__ < 300
float l1=texture2DLodEXT(luminanceBuffer1,vUv,MIP_LEVEL_1X1).r;
#else
float l1=textureLod(luminanceBuffer1,vUv,MIP_LEVEL_1X1).r;
#endif
l0=max(minLuminance,l0);l1=max(minLuminance,l1);float adaptedLum=l0+(l1-l0)*(1.0-exp(-deltaTime*tau));gl_FragColor=(adaptedLum==1.0)?vec4(1.0):packFloatToRGBA(adaptedLum);}`,P4=class extends Oe{constructor(){super({name:"AdaptiveLuminanceMaterial",defines:{MIP_LEVEL_1X1:"0.0"},uniforms:{luminanceBuffer0:new J(null),luminanceBuffer1:new J(null),minLuminance:new J(.01),deltaTime:new J(0),tau:new J(1)},extensions:{shaderTextureLOD:!0},blending:Na,toneMapped:!1,depthWrite:!1,depthTest:!1,fragmentShader:I4,vertexShader:Ii})}set luminanceBuffer0(e){this.uniforms.luminanceBuffer0.value=e}setLuminanceBuffer0(e){this.uniforms.luminanceBuffer0.value=e}set luminanceBuffer1(e){this.uniforms.luminanceBuffer1.value=e}setLuminanceBuffer1(e){this.uniforms.luminanceBuffer1.value=e}set mipLevel1x1(e){this.defines.MIP_LEVEL_1X1=e.toFixed(1),this.needsUpdate=!0}setMipLevel1x1(e){this.mipLevel1x1=e}set deltaTime(e){this.uniforms.deltaTime.value=e}setDeltaTime(e){this.uniforms.deltaTime.value=e}get minLuminance(){return this.uniforms.minLuminance.value}set minLuminance(e){this.uniforms.minLuminance.value=e}getMinLuminance(){return this.uniforms.minLuminance.value}setMinLuminance(e){this.uniforms.minLuminance.value=e}get adaptationRate(){return this.uniforms.tau.value}set adaptationRate(e){this.uniforms.tau.value=e}getAdaptationRate(){return this.uniforms.tau.value}setAdaptationRate(e){this.uniforms.tau.value=e}},z4=class extends kt{constructor(e,{minLuminance:t=.01,adaptationRate:a=1}={}){super("AdaptiveLuminancePass"),this.fullscreenMaterial=new P4,this.needsSwap=!1,this.renderTargetPrevious=new Ie(1,1,{minFilter:rt,magFilter:rt,depthBuffer:!1}),this.renderTargetPrevious.texture.name="Luminance.Previous";const o=this.fullscreenMaterial;o.luminanceBuffer0=this.renderTargetPrevious.texture,o.luminanceBuffer1=e,o.minLuminance=t,o.adaptationRate=a,this.renderTargetAdapted=this.renderTargetPrevious.clone(),this.renderTargetAdapted.texture.name="Luminance.Adapted",this.copyPass=new X1(this.renderTargetPrevious,!1)}get texture(){return this.renderTargetAdapted.texture}getTexture(){return this.renderTargetAdapted.texture}set mipLevel1x1(e){this.fullscreenMaterial.mipLevel1x1=e}get adaptationRate(){return this.fullscreenMaterial.adaptationRate}set adaptationRate(e){this.fullscreenMaterial.adaptationRate=e}render(e,t,a,o,s){this.fullscreenMaterial.deltaTime=o,e.setRenderTarget(this.renderToScreen?null:this.renderTargetAdapted),e.render(this.scene,this.camera),this.copyPass.render(e,this.renderTargetAdapted)}},L4=`#include <tonemapping_pars_fragment>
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
}`,F4=class extends dn{constructor({blendFunction:e=ne.SRC,adaptive:t=!1,mode:a=t?St.REINHARD2_ADAPTIVE:St.AGX,resolution:o=256,maxLuminance:s=4,whitePoint:r=s,middleGrey:n=.6,minLuminance:i=.01,averageLuminance:c=1,adaptationRate:l=1}={}){super("ToneMappingEffect",L4,{blendFunction:e,uniforms:new Map([["luminanceBuffer",new J(null)],["maxLuminance",new J(s)],["whitePoint",new J(r)],["middleGrey",new J(n)],["averageLuminance",new J(c)]])}),this.renderTargetLuminance=new Ie(1,1,{minFilter:os,depthBuffer:!1}),this.renderTargetLuminance.texture.generateMipmaps=!0,this.renderTargetLuminance.texture.name="Luminance",this.luminancePass=new Z1({renderTarget:this.renderTargetLuminance}),this.adaptiveLuminancePass=new z4(this.luminancePass.texture,{minLuminance:i,adaptationRate:l}),this.uniforms.get("luminanceBuffer").value=this.adaptiveLuminancePass.texture,this.resolution=o,this.mode=a}get mode(){return Number(this.defines.get("TONE_MAPPING_MODE"))}set mode(e){if(this.mode===e)return;const a=_s.replace(/\D+/g,"")>=168?"CineonToneMapping(texel)":"OptimizedCineonToneMapping(texel)";switch(this.defines.clear(),this.defines.set("TONE_MAPPING_MODE",e.toFixed(0)),e){case St.LINEAR:this.defines.set("toneMapping(texel)","LinearToneMapping(texel)");break;case St.REINHARD:this.defines.set("toneMapping(texel)","ReinhardToneMapping(texel)");break;case St.CINEON:case St.OPTIMIZED_CINEON:this.defines.set("toneMapping(texel)",a);break;case St.ACES_FILMIC:this.defines.set("toneMapping(texel)","ACESFilmicToneMapping(texel)");break;case St.AGX:this.defines.set("toneMapping(texel)","AgXToneMapping(texel)");break;case St.NEUTRAL:this.defines.set("toneMapping(texel)","NeutralToneMapping(texel)");break;default:this.defines.set("toneMapping(texel)","texel");break}this.adaptiveLuminancePass.enabled=e===St.REINHARD2_ADAPTIVE,this.setChanged()}getMode(){return this.mode}setMode(e){this.mode=e}get whitePoint(){return this.uniforms.get("whitePoint").value}set whitePoint(e){this.uniforms.get("whitePoint").value=e}get middleGrey(){return this.uniforms.get("middleGrey").value}set middleGrey(e){this.uniforms.get("middleGrey").value=e}get averageLuminance(){return this.uniforms.get("averageLuminance").value}set averageLuminance(e){this.uniforms.get("averageLuminance").value=e}get adaptiveLuminanceMaterial(){return this.adaptiveLuminancePass.fullscreenMaterial}getAdaptiveLuminanceMaterial(){return this.adaptiveLuminanceMaterial}get resolution(){return this.luminancePass.resolution.width}set resolution(e){const t=Math.max(0,Math.ceil(Math.log2(e))),a=Math.pow(2,t);this.luminancePass.resolution.setPreferredSize(a,a),this.adaptiveLuminanceMaterial.mipLevel1x1=t}getResolution(){return this.resolution}setResolution(e){this.resolution=e}get adaptive(){return this.mode===St.REINHARD2_ADAPTIVE}set adaptive(e){this.mode=e?St.REINHARD2_ADAPTIVE:St.REINHARD2}get adaptationRate(){return this.adaptiveLuminanceMaterial.adaptationRate}set adaptationRate(e){this.adaptiveLuminanceMaterial.adaptationRate=e}get distinction(){return console.warn(this.name,"distinction was removed."),1}set distinction(e){console.warn(this.name,"distinction was removed.")}update(e,t,a){this.adaptiveLuminancePass.enabled&&(this.luminancePass.render(e,t),this.adaptiveLuminancePass.render(e,null,null,a))}initialize(e,t,a){this.adaptiveLuminancePass.initialize(e,t,a)}},N4=`#include <common>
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
}`,O4="uniform vec2 resolution;uniform vec2 texelSize;uniform float cameraNear;uniform float cameraFar;uniform float aspect;uniform float time;varying vec2 vUv;VERTEX_HEAD void main(){vUv=position.xy*0.5+0.5;VERTEX_MAIN_SUPPORT gl_Position=vec4(position.xy,1.0,1.0);}",U4=class extends Oe{constructor(e,t,a,o,s=!1){super({name:"EffectMaterial",defines:{THREE_REVISION:_s.replace(/\D+/g,""),DEPTH_PACKING:"0",ENCODE_OUTPUT:"1"},uniforms:{inputBuffer:new J(null),depthBuffer:new J(null),resolution:new J(new ee),texelSize:new J(new ee),cameraNear:new J(.3),cameraFar:new J(1e3),aspect:new J(1),time:new J(0)},blending:Na,toneMapped:!1,depthWrite:!1,depthTest:!1,dithering:s}),e&&this.setShaderParts(e),t&&this.setDefines(t),a&&this.setUniforms(a),this.copyCameraSettings(o)}set inputBuffer(e){this.uniforms.inputBuffer.value=e}setInputBuffer(e){this.uniforms.inputBuffer.value=e}get depthBuffer(){return this.uniforms.depthBuffer.value}set depthBuffer(e){this.uniforms.depthBuffer.value=e}get depthPacking(){return Number(this.defines.DEPTH_PACKING)}set depthPacking(e){this.defines.DEPTH_PACKING=e.toFixed(0),this.needsUpdate=!0}setDepthBuffer(e,t=us){this.depthBuffer=e,this.depthPacking=t}setShaderData(e){this.setShaderParts(e.shaderParts),this.setDefines(e.defines),this.setUniforms(e.uniforms),this.setExtensions(e.extensions)}setShaderParts(e){return this.fragmentShader=N4.replace(ue.FRAGMENT_HEAD,e.get(ue.FRAGMENT_HEAD)||"").replace(ue.FRAGMENT_MAIN_UV,e.get(ue.FRAGMENT_MAIN_UV)||"").replace(ue.FRAGMENT_MAIN_IMAGE,e.get(ue.FRAGMENT_MAIN_IMAGE)||""),this.vertexShader=O4.replace(ue.VERTEX_HEAD,e.get(ue.VERTEX_HEAD)||"").replace(ue.VERTEX_MAIN_SUPPORT,e.get(ue.VERTEX_MAIN_SUPPORT)||""),this.needsUpdate=!0,this}setDefines(e){for(const t of e.entries())this.defines[t[0]]=t[1];return this.needsUpdate=!0,this}setUniforms(e){for(const t of e.entries())this.uniforms[t[0]]=t[1];return this}setExtensions(e){this.extensions={};for(const t of e)this.extensions[t]=!0;return this}get encodeOutput(){return this.defines.ENCODE_OUTPUT!==void 0}set encodeOutput(e){this.encodeOutput!==e&&(e?this.defines.ENCODE_OUTPUT="1":delete this.defines.ENCODE_OUTPUT,this.needsUpdate=!0)}isOutputEncodingEnabled(e){return this.encodeOutput}setOutputEncodingEnabled(e){this.encodeOutput=e}get time(){return this.uniforms.time.value}set time(e){this.uniforms.time.value=e}setDeltaTime(e){this.uniforms.time.value+=e}adoptCameraSettings(e){this.copyCameraSettings(e)}copyCameraSettings(e){e&&(this.uniforms.cameraNear.value=e.near,this.uniforms.cameraFar.value=e.far,e instanceof mi?this.defines.PERSPECTIVE_CAMERA="1":delete this.defines.PERSPECTIVE_CAMERA,this.needsUpdate=!0)}setSize(e,t){const a=this.uniforms;a.resolution.value.set(e,t),a.texelSize.value.set(1/e,1/t),a.aspect.value=e/t}static get Section(){return ue}};function nl(e,t,a){for(const o of t){const s="$1"+e+o.charAt(0).toUpperCase()+o.slice(1),r=new RegExp("([^\\.])(\\b"+o+"\\b)","g");for(const n of a.entries())n[1]!==null&&a.set(n[0],n[1].replace(r,s))}}function H4(e,t,a){let o=t.getFragmentShader(),s=t.getVertexShader();const r=o!==void 0&&/mainImage/.test(o),n=o!==void 0&&/mainUv/.test(o);if(a.attributes|=t.getAttributes(),o===void 0)throw new Error(`Missing fragment shader (${t.name})`);if(n&&(a.attributes&ba.CONVOLUTION)!==0)throw new Error(`Effects that transform UVs are incompatible with convolution effects (${t.name})`);if(!r&&!n)throw new Error(`Could not find mainImage or mainUv function (${t.name})`);{const i=/\w+\s+(\w+)\([\w\s,]*\)\s*{/g,c=a.shaderParts;let l=c.get(ue.FRAGMENT_HEAD)||"",f=c.get(ue.FRAGMENT_MAIN_UV)||"",d=c.get(ue.FRAGMENT_MAIN_IMAGE)||"",h=c.get(ue.VERTEX_HEAD)||"",u=c.get(ue.VERTEX_MAIN_SUPPORT)||"";const p=new Set,g=new Set;if(n&&(f+=`	${e}MainUv(UV);
`,a.uvTransformation=!0),s!==null&&/mainSupport/.test(s)){const x=/mainSupport *\([\w\s]*?uv\s*?\)/.test(s);u+=`	${e}MainSupport(`,u+=x?`vUv);
`:`);
`;for(const b of s.matchAll(/(?:varying\s+\w+\s+([\S\s]*?);)/g))for(const M of b[1].split(/\s*,\s*/))a.varyings.add(M),p.add(M),g.add(M);for(const b of s.matchAll(i))g.add(b[1])}for(const x of o.matchAll(i))g.add(x[1]);for(const x of t.defines.keys())g.add(x.replace(/\([\w\s,]*\)/g,""));for(const x of t.uniforms.keys())g.add(x);g.delete("while"),g.delete("for"),g.delete("if"),t.uniforms.forEach((x,b)=>a.uniforms.set(e+b.charAt(0).toUpperCase()+b.slice(1),x)),t.defines.forEach((x,b)=>a.defines.set(e+b.charAt(0).toUpperCase()+b.slice(1),x));const v=new Map([["fragment",o],["vertex",s]]);nl(e,g,a.defines),nl(e,g,v),o=v.get("fragment"),s=v.get("vertex");const m=t.blendMode;if(a.blendModes.set(m.blendFunction,m),r){t.inputColorSpace!==null&&t.inputColorSpace!==a.colorSpace&&(d+=t.inputColorSpace===_e?`color0 = sRGBTransferOETF(color0);
	`:`color0 = sRGBToLinear(color0);
	`),t.outputColorSpace!==Zs?a.colorSpace=t.outputColorSpace:t.inputColorSpace!==null&&(a.colorSpace=t.inputColorSpace);const x=/MainImage *\([\w\s,]*?depth[\w\s,]*?\)/;d+=`${e}MainImage(color0, UV, `,(a.attributes&ba.DEPTH)!==0&&x.test(o)&&(d+="depth, ",a.readDepth=!0),d+=`color1);
	`;const b=e+"BlendOpacity";a.uniforms.set(b,m.opacity),d+=`color0 = blend${m.blendFunction}(color0, color1, ${b});

	`,l+=`uniform float ${b};

`}if(l+=o+`
`,s!==null&&(h+=s+`
`),c.set(ue.FRAGMENT_HEAD,l),c.set(ue.FRAGMENT_MAIN_UV,f),c.set(ue.FRAGMENT_MAIN_IMAGE,d),c.set(ue.VERTEX_HEAD,h),c.set(ue.VERTEX_MAIN_SUPPORT,u),t.extensions!==null)for(const x of t.extensions)a.extensions.add(x)}}var il=class extends kt{constructor(e,...t){super("EffectPass"),this.fullscreenMaterial=new U4(null,null,null,e),this.listener=a=>this.handleEvent(a),this.effects=[],this.setEffects(t),this.skipRendering=!1,this.minTime=1,this.maxTime=Number.POSITIVE_INFINITY,this.timeScale=1}set mainScene(e){for(const t of this.effects)t.mainScene=e}set mainCamera(e){this.fullscreenMaterial.copyCameraSettings(e);for(const t of this.effects)t.mainCamera=e}get encodeOutput(){return this.fullscreenMaterial.encodeOutput}set encodeOutput(e){this.fullscreenMaterial.encodeOutput=e}get dithering(){return this.fullscreenMaterial.dithering}set dithering(e){const t=this.fullscreenMaterial;t.dithering=e,t.needsUpdate=!0}setEffects(e){for(const t of this.effects)t.removeEventListener("change",this.listener);this.effects=e.sort((t,a)=>a.attributes-t.attributes);for(const t of this.effects)t.addEventListener("change",this.listener)}updateMaterial(){const e=new S3;let t=0;for(const n of this.effects)if(n.blendMode.blendFunction===ne.DST)e.attributes|=n.getAttributes()&ba.DEPTH;else{if((e.attributes&n.getAttributes()&ba.CONVOLUTION)!==0)throw new Error(`Convolution effects cannot be merged (${n.name})`);H4("e"+t++,n,e)}let a=e.shaderParts.get(ue.FRAGMENT_HEAD),o=e.shaderParts.get(ue.FRAGMENT_MAIN_IMAGE),s=e.shaderParts.get(ue.FRAGMENT_MAIN_UV);const r=/\bblend\b/g;for(const n of e.blendModes.values())a+=n.getShaderCode().replace(r,`blend${n.blendFunction}`)+`
`;(e.attributes&ba.DEPTH)!==0?(e.readDepth&&(o=`float depth = readDepth(UV);

	`+o),this.needsDepthTexture=this.getDepthTexture()===null):this.needsDepthTexture=!1,e.colorSpace===_e&&(o+=`color0 = sRGBToLinear(color0);
	`),e.uvTransformation?(s=`vec2 transformedUv = vUv;
`+s,e.defines.set("UV","transformedUv")):e.defines.set("UV","vUv"),e.shaderParts.set(ue.FRAGMENT_HEAD,a),e.shaderParts.set(ue.FRAGMENT_MAIN_IMAGE,o),e.shaderParts.set(ue.FRAGMENT_MAIN_UV,s);for(const[n,i]of e.shaderParts)i!==null&&e.shaderParts.set(n,i.trim().replace(/^#/,`
#`));this.skipRendering=t===0,this.needsSwap=!this.skipRendering,this.fullscreenMaterial.setShaderData(e)}recompile(){this.updateMaterial()}getDepthTexture(){return this.fullscreenMaterial.depthBuffer}setDepthTexture(e,t=us){this.fullscreenMaterial.depthBuffer=e,this.fullscreenMaterial.depthPacking=t;for(const a of this.effects)a.setDepthTexture(e,t)}render(e,t,a,o,s){for(const r of this.effects)r.update(e,t,o);if(!this.skipRendering||this.renderToScreen){const r=this.fullscreenMaterial;r.inputBuffer=t.texture,r.time+=o*this.timeScale,e.setRenderTarget(this.renderToScreen?null:a),e.render(this.scene,this.camera)}}setSize(e,t){this.fullscreenMaterial.setSize(e,t);for(const a of this.effects)a.setSize(e,t)}initialize(e,t,a){this.renderer=e;for(const o of this.effects)o.initialize(e,t,a);this.updateMaterial(),a!==void 0&&a!==oa&&(this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH="1")}dispose(){super.dispose();for(const e of this.effects)e.removeEventListener("change",this.listener),e.dispose()}handleEvent(e){e.type==="change"&&this.recompile()}};function Ve(e){return e&&e.__esModule?e.default:e}class G4 extends ze{boundingSphere=new wo;constructor(){super(),this.setAttribute("position",new pe(new Float32Array([-1,-1,3,-1,-1,3]),2)),this.setAttribute("uv",new pe(new Float32Array([0,0,2,0,0,2]),2))}computeBoundingSphere(){}}const W4=new G4,Q4=new ss;class ja{constructor(t){this._mesh=new $e(W4,t),this._mesh.frustumCulled=!1}render(t){t.render(this._mesh,Q4)}get material(){return this._mesh.material}set material(t){this._mesh.material=t}dispose(){this._mesh.material.dispose(),this._mesh.geometry.dispose()}}const Ks=6,V4=4,j4={uniforms:{sceneDepth:{value:null},levels:{value:[]},baseSize:{value:new ee}},depthWrite:!1,depthTest:!1,vertexShader:`
    void main() {
        gl_Position = vec4(position, 1.0);
    }`,fragmentShader:`
    #define DEPTH_MIP_LEVELS ${Ks}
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
    }`};class q4{constructor(){this.levels=Array.from({length:Ks},()=>new ve),this.baseSize=new ee,this.target=null,this.quad=new ja(new Oe(j4))}resize(t,a){if(t=Math.max(1,Math.floor(t)),a=Math.max(1,Math.floor(a)),this.target&&this.baseSize.x===t&&this.baseSize.y===a)return;this.baseSize.set(t,a);let o=t,s=a,r=0;for(let c=0;c<Ks;c++)o=Math.max(1,o>>1),s=Math.max(1,s>>1),c===0?this.levels[c].set(0,0,o,s):(this.levels[c].set(r,this.levels[0].w,o,s),r+=o);const n=Math.max(this.levels[0].z,r),i=this.levels[0].w+this.levels[1].w;this.target?.dispose(),this.target=new Ie(n,i,{type:Fa,format:Os,minFilter:rt,magFilter:rt,depthBuffer:!1,generateMipmaps:!1})}update(t,a,o,s){this.resize(o,s);const r=this.quad.material.uniforms;r.sceneDepth.value=a,r.levels.value=this.levels,r.baseSize.value=this.baseSize,t.setRenderTarget(this.target),this.quad.render(t)}dispose(){this.target?.dispose(),this.target=null,this.quad.dispose()}}const Y4={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},sceneNormal:{value:null},projMat:{value:new xe},viewMat:{value:new xe},projViewMat:{value:new xe},projectionMatrixInv:{value:new xe},viewMatrixInv:{value:new xe},cameraPos:{value:new V},resolution:{value:new ee},biasAdjustment:{value:new ee},time:{value:0},samples:{value:[]},bluenoise:{value:null},distanceFalloff:{value:1},radius:{value:5},near:{value:.1},far:{value:1e3},ortho:{value:!1},screenSpaceRadius:{value:!1},frame:{value:0},depthMipAtlas:{value:null},depthMipLevels:{value:[]}},depthWrite:!1,depthTest:!1,vertexShader:`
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
uniform vec4 depthMipLevels[${Ks}];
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
            floor(0.5 * log2(max(dot(screenDelta, screenDelta), 1.0))) - ${V4}.0,
            0.0,
            ${Ks}.0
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
}`},K4={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},tDiffuse:{value:null},transparencyDWFalse:{value:null},transparencyDWTrue:{value:null},transparencyDWTrueDepth:{value:null},transparencyAware:{value:!1},projMat:{value:new xe},viewMat:{value:new xe},projectionMatrixInv:{value:new xe},resolution:{value:new ee},color:{value:new V(0,0,0)},blueNoise:{value:null},downsampledDepth:{value:null},time:{value:0},intensity:{value:5},renderMode:{value:0},gammaCorrection:{value:!1},ortho:{value:!1},near:{value:.1},far:{value:1e3},screenSpaceRadius:{value:!1},radius:{value:0},distanceFalloff:{value:1},fog:{value:!1},fogExp:{value:!1},fogDensity:{value:0},fogNear:{value:1/0},fogFar:{value:1/0},colorMultiply:{value:!0},aoTones:{value:0}},depthWrite:!1,depthTest:!1,vertexShader:`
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
    `},X4={uniforms:{sceneDiffuse:{value:null},sceneDepth:{value:null},tDiffuse:{value:null},projMat:{value:new xe},viewMat:{value:new xe},projectionMatrixInv:{value:new xe},viewMatrixInv:{value:new xe},cameraPos:{value:new V},resolution:{value:new ee},time:{value:0},r:{value:5},blueNoise:{value:null},radius:{value:12},worldRadius:{value:5},index:{value:0},poissonDisk:{value:[]},distanceFalloff:{value:1},near:{value:.1},far:{value:1e3},screenSpaceRadius:{value:!1}},depthWrite:!1,depthTest:!1,vertexShader:`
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
    `};var _1={};_1=JSON.parse('{"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[0.43783164,0.390473098,-0.366750836,0.457545847,1.24783957,0.00699784793],"globalFeatureInverseStandardDeviation":[10.7762499,1.88629949,1.64968634,3.29934478,3.21772695,4.03633451],"globalFeatureMean":[0.919787943,-0.511195958,0.0420053862,-0.00501916651,0.605369925,0.619415224],"globalWeights":[-0.498237908,0.00670673652,0.00152060343,0.00128561188,0.00402788538,0.00678816251,-0.0771772712,-0.0279826578,0.0977897272,0.00205942709,-0.0353725255,-0.182206243,0.190576792,-0.0336237699,-0.00070780341,0.0742666349,0.173491925,0.145801112,-0.329374939,-0.0119222291,-0.0662056282,0.0013825919,0.00677041663,0.0263287611,0.0992663652,0.0201859679,0.0383115783,-0.000026359543,-0.00154593715,-0.0176638458,0.0704428256,0.0043666712,0.0124633005,-0.0001957161,0.0172951035,0.0125593673],"headBias":[-0.18811132,0.0948965773,-0.150786236,-0.428572297,-0.00361282472,-0.0960760415],"headWeights":[-0.349779695,-0.677614272,-3.78093934,1.48417652,1.78316295,0.60994488,-0.288706988,0.444337457,-3.04828668,0.999919236,0.297454536,2.67425728,1.08167505,-0.211544037,1.94777036,-2.04720473,-1.61533034,-1.81531906,-0.268871456,-1.20682883,0.586696744,0.227941558,1.23713028,-0.84190625,0.180674821,0.381884187,0.599859357,0.418890119,-0.745973527,0.140275851,0.912337899,-0.469980091,-1.29117024,-0.33387661,-0.44176051,-0.569980681,-0.0321310423,-0.940412164,1.12141001,0.311931401,-0.0938786566,-0.372619629,-0.846192956,1.06840897,0.411292642,-0.28959462,0.549422562,0.665704966,-1.43473649,-0.926213086,-3.85320234,2.13647246,4.16946936,2.28430319,0.588012576,0.62458235,0.94133085,-0.169601411,0.492336214,-0.474020123,1.69022059,-0.638055801,-1.68348992,-1.15128028,-2.47793055,-1.34734607,0.529119134,-1.73358035,0.523224115,-0.403759301,3.13058639,0.303418279,-0.56067276,-1.78167748,-2.9246037,1.78488731,2.90296459,0.368824869,0.331644475,0.83219707,-0.573884368,-0.00551610626,-0.354529232,1.12002647,0.302889019,0.321854949,-2.37430382,-0.667644799,-1.48869014,-0.385823399,0.0377837978,-1.04985082,1.54539227,0.000523873721,2.00845528,-0.349108458,-0.870733619,-0.272413194,-1.36521316,1.2990303,1.95638001,-0.188038722,2.37597728,-0.85083878,4.10536909,-2.24729896,-2.61444163,-2.2991221,0.985709906,-0.822150469,1.76610732,0.471102774,-0.672168076,2.13004088,-2.19398046,1.77379632,-2.80547023,0.770871639,0.179960966,0.744262457,-0.174077839,-2.23472333,-0.768576086,1.2851423,0.0923231766,3.01212621,-3.76283717,0.036338076,-1.36663747,1.42400813,-0.524636805,1.24904919,3.52172256,0.470047891,4.02753925,-2.8899672,-0.43113178,-1.76285839,1.62054408,0.93694371,-0.310192972,-0.37270534,-0.217828333,-1.79468119],"headWidth":6,"keyProjectionWeights":[-3.33902812,-0.536267698,2.01714158,1.52569818,0.234675318,-0.0199190751,-0.522996366,0.777009666,-2.96427703,-1.68269777,-1.74668443,-1.21742725,-0.149665803,-0.253768742,-0.130375057,-2.44589424,2.78267646,0.564957738,-0.106041111,1.34391129,2.39121079,-1.09815037,-0.0162310768,-0.94102025,0.592346966,-0.877611339,0.822100461,-0.396209598,1.37087905,0.662701786,-0.33238855,1.07927334,1.17617404,2.15566349,0.447210789,-1.01478684],"name":"frame-invariant-w6-10m","outputBias":-0.000645435241,"outputWeights":[-0.372818261,-0.117125496,-0.0229131225,0.205260545,0.0575807579,0.0352538787],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[0.975692391,-0.855476856,-2.6112597,-1.33616245,0.3828471,3.75650811,-3.08311939,-0.183637097,0.799926639,5.05472469,-0.380684286,1.42757761,-0.550761044,-0.420882851,-2.77289224,0.530017316,0.332260936,6.08533239,-0.96134764,-0.0830586925,-3.43319321,1.98897922,0.527699769,10.3556395,3.0345726,-3.55960488,-1.13525546,-3.76720428,1.21770573,12.4426403,-2.60355425,-2.64093018,0.656545401,4.99599934,1.86864853,-6.22469091,-1.83889711,-0.437748134,0.187218606,4.74110746,2.51226878,8.91660213,-3.11046505,-0.588799357,-0.207253695,2.83699632,0.271253496,18.6212864,1.72839391,-1.38337183,1.96843684,-2.33901262,2.90269828,-1.4839524,-1.8591361,2.04251933,1.77161074,5.4193306,-1.36599183,-3.14757466,-0.182765603,1.29674315,-1.05521429,2.25401402,-0.206811205,-0.963144422,5.71507502,-5.14344263,-0.273849398,-4.3076787,6.69000673,3.99203897,0.315123528,-1.32465971,-3.10114861,-0.0378758125,1.19637573,4.44451952,-3.18032098,1.86546385,-2.12358069,4.2800293,-0.502741039,2.31843925,-6.06618166,2.66684651,4.63418913,9.45241642,-1.13186729,-1.45928359,4.54390574,-3.34962153,4.75198603,-6.77375507,2.47302985,12.7788935,3.34261918,-0.862356305,-1.74229538,-4.1722517,1.20036793,11.4210844,-0.552534938,0.389627963,3.99119306,2.24200583,-0.331534415,-5.28202963,0.189935967,0.173227698,2.12633395,0.24529539,-0.0643746853,3.959975,2.03217721,-1.84745824,0.705346525,-1.83792317,0.959801376,-2.78693771,1.99272621,-1.12983501,1.57759488,-5.68606377,0.390426129,1.56775129,-4.77044725,1.86877048,-1.27339029,8.22656536,-2.00721741,4.65022182,-0.240057006,-1.57647789,0.402640164,1.49630237,1.89653265,-2.45852304,1.37989998,-3.74320769,2.44625449,-2.83335567,6.08127356,-1.23896909],"summaryQueries":[0.105387516,0.454028875,-0.430081159,-0.00702179037,0.264354616,-0.228132203,-0.205108106,-0.776229739,-0.466881812,-0.23857826,0.0964843929,-0.13933751,-0.360518366,-0.146551028,0.245282218,0.021966394,0.156582892,-0.213874325,-0.596480668,-0.122390099,0.559692681,-0.455402851,-0.391503394,0.411942124],"supportedAOSamples":[4,64],"supportedDenoiseSamples":[2,16],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[0.804488063,0.790003598,2.48642254,10.2363062,0.122284018],"tapFeatureMean":[0.467297286,0.156966567,0.804100096,0.919606507,1.74726188],"tapFeatureVersion":5,"tapInputBias":[0.0971546993,-0.196101248,-0.284570098,-0.523338139,0.00586045114,0.0224223025],"tapInputWeights":[0.00661610765,-0.472614795,-0.0546437837,-0.533988655,-1.52223134,-3.41688681,10.5672903,-0.0541227944,0.0142248608,-3.16285706,-0.262887836,-0.757909834,0.036780443,-0.0345010608,-2.91157413,-0.578761101,0.264023542,0.585413754,-0.157820433,-1.02857625,0.0244998131,0.0972569212,0.384179115,0.0317516029,-1.87528634,-2.34754252,11.6873474,-0.0754929557,-0.0365382731,-3.03491616],"tokenWidth":6,"valueProjectionWeights":[1.72991586,0.549711049,-3.3594563,-2.85523748,0.253419191,-1.82095242,1.27579415,0.107942834,-2.52012038,-1.24624097,-0.0739918947,1.59550142,0.0109700505,-0.268934995,0.866448998,0.158989862,0.0336840302,1.64906037,0.925075948,0.61349386,-3.0673039,-2.29413342,0.776243091,-0.186843738,0.648555934,-0.561347127,0.0298922714,-0.641319573,0.356067508,1.07836664,-0.447507739,-0.293157369,0.91070205,0.472602487,-1.01833785,0.504232585],"viewFeatures":true}');var $1={};$1=JSON.parse('{"aoCountFeature":true,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[-0.23487520217895508,0.48950883746147156,-0.30546849966049194,0.3173615634441376,0.40140286087989807,0.13670527935028076],"globalFeatureInverseStandardDeviation":[10.773446083068848,1.9641679525375366,1.6521402597427368,3.2980902194976807,3.2336764335632324,4.083446502685547,2.738823413848877],"globalFeatureMean":[0.9217362403869629,-0.4923144578933716,0.025043003261089325,-0.005237828008830547,0.6033159494400024,0.6232529282569885,2.4497241973876953],"globalWeights":[0.0254850871860981,-0.005317260976880789,-0.007180850952863693,-0.011134599335491657,0.16255147755146027,0.09508438408374786,-0.03838718682527542,-0.3525480031967163,-0.0013057778123766184,-0.16403229534626007,-0.0007288795313797891,0.037009816616773605,-0.009373570792376995,-0.01332339271903038,0.014168626628816128,-0.017612656578421593,-0.03153218328952789,-0.06766011565923691,0.0719003677368164,0.15814851224422455,0.0037323313299566507,-0.07866669446229935,0.06905446946620941,0.19048629701137543,0.02467098832130432,0.16497652232646942,-0.14165738224983215,0.09195740520954132,-0.35943859815597534,0.008146993815898895,0.0015961445169523358,0.0015487642958760262,0.01159310806542635,0.06655143946409225,0.005057391710579395,0.018260549753904343,0.033460550010204315,0.02979891747236252,0.0037130878772586584,0.04297925531864166,0.17526447772979736,0.009302761405706406],"headBias":[-0.49185827374458313,0.01934732310473919,0.0871024876832962,-0.21218806505203247,-0.602699875831604,-0.12136935442686081],"headWeights":[1.1111266613006592,-0.22586572170257568,0.7198730707168579,-1.0440499782562256,0.6581113338470459,-0.5818682909011841,-0.6787620186805725,-0.23400487005710602,1.6469072103500366,0.49851536750793457,-0.30568569898605347,-0.9663941264152527,0.5640100836753845,0.6568309664726257,-1.4944493770599365,-0.6121277809143066,0.026223815977573395,1.0962004661560059,-0.2954123020172119,-0.7416629195213318,-1.0015654563903809,0.1011672243475914,-0.2750880718231201,0.18900208175182343,1.8824331760406494,-0.26637592911720276,1.5055253505706787,-1.4948325157165527,0.7318506240844727,0.6958283185958862,-2.680665969848633,0.649141788482666,-0.4300307631492615,2.736664295196533,-2.1459434032440186,-0.18622294068336487,-0.15705765783786774,0.1756553202867508,-0.8836584687232971,-1.3167157173156738,0.48064854741096497,0.24636563658714294,0.8171942830085754,-0.96866375207901,-0.12311527878046036,0.08907859772443771,1.195731520652771,-0.6010469794273376,-0.31442177295684814,0.06256319582462311,-1.1403552293777466,1.0083950757980347,-0.576816201210022,-0.25378674268722534,0.6654301285743713,0.16491831839084625,-0.6477665305137634,-0.08394690603017807,-1.187951922416687,2.8633618354797363,-1.0537290573120117,-0.6821820735931396,-0.27677592635154724,-0.4933861494064331,0.21415925025939941,-0.6251292824745178,1.0035784244537354,0.8126304745674133,1.3597149848937988,-0.7649092674255371,1.516508936882019,-1.4109125137329102,-0.7758139967918396,-0.0921848714351654,-0.44705119729042053,0.5487695932388306,-0.3681693375110626,-0.3481566309928894,-3.7185323238372803,1.2142832279205322,-0.9279266595840454,2.0219886302948,0.7140060663223267,2.4866034984588623,2.372790575027466,-0.6958968639373779,0.3724961578845978,-0.9226368069648743,-1.1621181964874268,-1.0456132888793945,-0.3726767897605896,-0.6010353565216064,-0.5882084369659424,0.04617524892091751,-1.1128591299057007,-0.7252252697944641,0.13949793577194214,0.21132798492908478,-0.0711992084980011,-0.9696488380432129,0.810234785079956,-0.2613503932952881,-1.744551420211792,-1.3586777448654175,0.23254269361495972,2.1415467262268066,-1.0351390838623047,1.022532343864441,1.313363790512085,0.4526016414165497,-0.748141348361969,-1.034693956375122,0.25396692752838135,-0.07268429547548294,0.5651341676712036,0.349802166223526,0.82906174659729,-0.6540957689285278,1.0928452014923096,-0.6196309924125671,-2.2302732467651367,0.3302135467529297,-2.3436026573181152,2.132598876953125,-0.9235839247703552,-0.6759827136993408,2.1004369258880615,-1.3787437677383423,1.6141383647918701,-3.3350090980529785,3.1086294651031494,0.2884121239185333,0.6482406854629517,-0.13405828177928925,0.6876323819160461,1.7825440168380737,-0.6432068943977356,-0.7366701364517212,0.15928620100021362,1.4169843196868896,0.14321061968803406,-0.9000707268714905,-1.8254214525222778,0.9403988122940063],"headWidth":6,"keyProjectionWeights":[1.968758225440979,0.06029555946588516,1.6496589183807373,0.1969003528356552,0.5812652707099915,-0.49263983964920044,-1.4162286520004272,0.6467267870903015,0.9389017820358276,-0.5666568279266357,0.09210626035928726,0.0154453469440341,1.9790271520614624,-0.6524197459220886,0.3852829337120056,-1.0139862298965454,1.4543485641479492,-1.4742259979248047,0.8402373790740967,-1.6299901008605957,0.5867784023284912,0.180627703666687,0.055871233344078064,-0.4523128867149353,-0.5280774235725403,1.2441636323928833,-1.3873804807662964,0.446940541267395,-1.6125956773757935,0.6829583644866943,-0.19958287477493286,0.5077139139175415,1.8004628419876099,-1.0888164043426514,-2.082960844039917,1.764892339706421],"name":"low-end-ao4-8-taps2-8-w6-10m","outputBias":-0.00394976744428277,"outputWeights":[0.09832457453012466,-0.1482764333486557,-0.08873635530471802,-0.403469443321228,-0.07190576940774918,0.09040576219558716],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[-0.7426049709320068,-0.5719303488731384,-3.193450927734375,-0.9577654600143433,0.40415704250335693,-6.56830358505249,-1.1922619342803955,2.4809250831604004,1.2940878868103027,3.264608383178711,-3.5458452701568604,1.3190993070602417,0.7067117691040039,0.32265281677246094,3.1459200382232666,-2.2284884452819824,1.82660710811615,-2.1711184978485107,-2.0983083248138428,-1.545684814453125,-0.24569042026996613,0.03336392343044281,-0.7557753324508667,-4.336874008178711,0.7772427201271057,1.1340705156326294,0.39808061718940735,-0.6557901501655579,-0.717821478843689,0.36376991868019104,-4.532812595367432,2.2300631999969482,-2.299959421157837,-0.1159333810210228,-1.139514684677124,2.038274049758911,-2.1567769050598145,-1.2255606651306152,-2.2613525390625,-0.06955213844776154,0.686713695526123,-2.4105632305145264,1.5480830669403076,0.08907312154769897,2.8444554805755615,0.7416970729827881,-0.2882023751735687,-0.07773427665233612,1.5392664670944214,1.045050024986267,1.26668119430542,-0.4849325120449066,0.35273799300193787,-0.03617783635854721,-0.13010932505130768,-1.1637448072433472,0.429253488779068,0.06385817378759384,0.2689800560474396,-1.339846134185791,-0.4639604985713959,1.805208683013916,0.8485044836997986,0.4042709171772003,-2.134558916091919,0.14060381054878235,0.7928856015205383,-0.014814537018537521,-0.7591497898101807,-0.09340336173772812,0.33959105610847473,0.3742930293083191,-1.9727059602737427,-0.8598183393478394,-1.752785086631775,0.2700415551662445,1.018426537513733,-2.5465080738067627,0.39994364976882935,-0.2866238057613373,1.853872537612915,-0.18617753684520721,0.3271365165710449,-0.4264972507953644,0.15499892830848694,0.7698414325714111,-2.9017550945281982,-0.3716241717338562,-0.46667245030403137,0.051073987036943436,0.25917312502861023,-0.4696865975856781,-1.3365131616592407,0.13455919921398163,0.09333230555057526,-0.7994267344474792,-1.4478063583374023,1.7429078817367554,0.47980016469955444,0.34636157751083374,-1.822554588317871,-1.5870182514190674,-0.9792371988296509,-0.2771056294441223,-3.4887828826904297,0.16184262931346893,0.11151053011417389,0.016441740095615387,0.4298795163631439,-0.012944431975483894,-2.3875114917755127,0.1880328208208084,-0.6474562883377075,-2.384657621383667,0.10586823523044586,0.09706966578960419,2.174907922744751,0.2628093659877777,-0.39121437072753906,0.8147315382957458,-0.21277876198291779,-0.3848346173763275,2.1808743476867676,-0.6166099309921265,1.595718502998352,0.0595792680978775,-0.6556687951087952,-1.1998558044433594,-1.393308401107788,0.17007943987846375,0.4996064305305481,0.14873987436294556,0.3305904269218445,0.3763549327850342,2.4247405529022217,-0.1099848523736,-0.4249989688396454,-1.2989078760147095,-0.6244494318962097,-0.6966514587402344,-3.378746509552002,-0.09526723623275757,0.9617002606391907,0.18756191432476044],"summaryQueries":[-1.3059139251708984,0.4513107240200043,-2.322615385055542,-0.4083015024662018,0.5291218757629395,-0.4556257128715515,-1.1942349672317505,0.32890892028808594,-0.21246710419654846,0.02615520730614662,0.20038092136383057,-0.6428561210632324,-0.34424054622650146,-0.26338937878608704,-0.0962071642279625,-0.018075427040457726,1.3589818477630615,-0.06518024206161499,-0.22449712455272675,0.1584227979183197,-0.4284190237522125,-0.6464412808418274,-0.17804966866970062,-0.6673154830932617],"supportedAOSamples":[4,8],"supportedDenoiseSamples":[2,8],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[0.8376936316490173,0.8167747855186462,2.484034538269043,10.07677173614502,0.11785588413476944],"tapFeatureMean":[0.46911320090293884,0.15568889677524567,0.8032788038253784,0.9206308126449585,1.809395432472229],"tapFeatureVersion":5,"tapInputBias":[0.5654292702674866,0.7262413501739502,-1.026995301246643,-0.14545153081417084,0.08620049804449081,-0.32537832856178284],"tapInputWeights":[0.017292853444814682,0.769314169883728,-0.2591651678085327,-0.15575125813484192,0.7818280458450317,-0.8210893869400024,0.4458440840244293,-0.06454126536846161,0.030049528926610947,-0.8847028017044067,-0.10588371008634567,-7.126821517944336,0.036367520689964294,0.034571573138237,-1.8666346073150635,-2.680792808532715,2.527808666229248,0.06735005229711533,-0.004615016747266054,1.3495070934295654,-0.0020523848943412304,-2.1540005207061768,-0.04858970269560814,-0.7296149730682373,-1.3557016849517822,-1.03042733669281,-0.8479847311973572,-0.07003267109394073,-0.9329867959022522,-2.451733350753784],"tokenWidth":6,"valueProjectionWeights":[0.8635621070861816,-0.3634067177772522,1.4282466173171997,-0.16784507036209106,0.8722880482673645,-0.7474117279052734,-1.572554349899292,0.011807848699390888,0.14296934008598328,0.8244637250900269,-0.1024855449795723,0.3010793924331665,0.21295760571956635,-0.36780381202697754,1.778749942779541,0.27103766798973083,-0.1235288754105568,0.37399497628211975,1.1257693767547607,-0.9169410467147827,3.380439043045044,0.12439541518688202,-0.1989397555589676,-0.15462400019168854,1.5927190780639648,0.41355714201927185,-0.569654643535614,0.8420050144195557,-0.8163355588912964,0.333870530128479,1.0588184595108032,-1.1987265348434448,0.4775378108024597,-0.05230499058961868,1.1195310354232788,-0.7227171063423157],"viewFeatures":true}');var ec={};ec=JSON.parse('{"aoCountFeature":false,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[0.3415367603302002,0.4082188010215759,-0.16684558987617493,-0.09623096138238907,0.40162110328674316,0.6870759725570679],"globalFeatureInverseStandardDeviation":[14.32778263092041,1.884121298789978,1.652080774307251,3.365184783935547,3.1075286865234375,4.699100494384766],"globalFeatureMean":[0.9555400013923645,-0.5114423036575317,0.04568067193031311,0.001569038606248796,0.5547776818275452,0.6745914220809937],"globalWeights":[-0.22830034792423248,-0.051094744354486465,-0.344512015581131,0.007089327555149794,-0.043348051607608795,-0.09276396036148071,-0.05486375093460083,0.18106424808502197,0.1694583147764206,-0.023197153583168983,0.09547806531190872,0.05922706425189972,-0.15566955506801605,0.0845736637711525,0.11941134184598923,-0.01296475250273943,-0.09078185260295868,-0.4673057794570923,-0.07078322023153305,0.03164277970790863,0.02300436422228813,0.007936311885714531,0.031124748289585114,0.6225715279579163,0.1750756949186325,0.10866374522447586,0.08524356782436371,0.00658439751714468,-0.0668456107378006,-0.13015305995941162,0.3342185914516449,0.1907544583082199,0.20439626276493073,-0.018428325653076172,0.18159537017345428,0.22900885343551636],"halfResolution":true,"headBias":[-0.11416810005903244,0.07964055985212326,-0.06806863099336624,0.0038501343224197626,0.040354009717702866,0.06674038618803024],"headWeights":[-0.4640994369983673,0.018926702439785004,-0.13533449172973633,-0.22938643395900726,0.009525771252810955,-0.3001689016819,0.02202548086643219,0.2453767955303192,0.2933403551578522,0.24952922761440277,-0.7516289949417114,-0.01392917800694704,0.9657450914382935,1.0238590240478516,-0.36432692408561707,-0.06545613706111908,-0.16991490125656128,-0.4894498586654663,-0.3495199680328369,-0.6644460558891296,0.053451452404260635,-0.14739912748336792,0.14740459620952606,1.1581701040267944,-0.9495205879211426,0.30856919288635254,-0.8731852769851685,-0.5671781897544861,0.13287201523780823,-0.2512269616127014,1.2776426076889038,-0.07583127170801163,0.8658038973808289,0.6850570440292358,-0.47873616218566895,0.5940101146697998,-0.3332737684249878,0.5447549819946289,-0.559345543384552,-0.4433456063270569,-0.08191245049238205,-0.4857386350631714,0.235487699508667,-0.7909494042396545,0.661185622215271,-0.09463835507631302,0.4860266149044037,0.06314943730831146,-0.9830819964408875,0.06097106263041496,-0.3883771300315857,-1.0524128675460815,-0.0041238171979784966,-0.5205481052398682,-0.12415190041065216,0.1452372521162033,0.023789944127202034,1.2265452146530151,-0.43104827404022217,-0.2516288161277771,0.15755632519721985,0.11786606907844543,0.20667603611946106,-1.383582353591919,-0.1548992246389389,-0.26000967621803284,0.9690282940864563,-0.5563746094703674,0.43293341994285583,0.9071518778800964,0.69586580991745,0.49070027470588684,0.7428987622261047,-0.08652815222740173,0.7734517455101013,0.4622238278388977,-0.40358197689056396,-0.156002014875412,-0.7825685739517212,-0.23884020745754242,-0.5168832540512085,-0.5263991355895996,0.47761040925979614,0.6888848543167114,1.8525972366333008,0.40238267183303833,-0.10582409799098969,-1.480552315711975,1.047361135482788,-0.19110719859600067,-1.2935211658477783,0.14398373663425446,-0.24178177118301392,0.9450215101242065,-1.0469677448272705,-0.36496612429618835,0.15291893482208252,-0.23055820167064667,0.32076141238212585,-0.0033461370039731264,0.08584912866353989,-0.028479479253292084,-0.7471737265586853,-0.05064994469285011,0.3379823863506317,-0.25828948616981506,-0.6537284851074219,-0.694736123085022,0.4832485318183899,0.840389609336853,-0.45775526762008667,0.10633621364831924,-0.06729532778263092,-0.48524561524391174,0.08653950691223145,-0.44572219252586365,-0.10908707976341248,-0.03414439037442207,0.4199244976043701,1.0342738628387451,0.7314791679382324,-0.13269861042499542,0.4169081747531891,0.5329394340515137,0.0542592778801918,0.1498338282108307,-1.1465983390808105,0.09329517930746078,-0.9296138286590576,-1.5018470287322998,0.35964053869247437,-0.13306088745594025,0.21683169901371002,0.001978742890059948,-0.003005517413839698,0.08595708012580872,0.10927268117666245,0.14567796885967255,0.4596860706806183,-0.017128631472587585,0.4522404074668884,0.40431687235832214,-0.2267376035451889,-0.15480786561965942],"headWidth":6,"keyProjectionWeights":[1.0743968486785889,-0.31522753834724426,-0.13789422810077667,-0.6588653326034546,-0.07561295479536057,-0.9335454702377319,-0.01487213745713234,-1.3802809715270996,0.8195410370826721,1.102952241897583,-0.8498378396034241,0.706190288066864,-1.966288447380066,1.1210136413574219,-0.5516120791435242,-1.0897433757781982,1.0223802328109741,-1.3140889406204224,0.20167534053325653,0.9976780414581299,0.4491519331932068,-0.40820834040641785,0.8151915669441223,-0.7031775116920471,-0.23721280694007874,0.008917578496038914,-1.076572060585022,0.03306635841727257,-0.2085762768983841,-0.43795111775398254,0.09096845239400864,0.8193746209144592,0.09645097702741623,-0.5284878015518188,-0.6070249676704407,0.952181339263916],"name":"halfres-r24-w6-10m","outputBias":-0.001141887973062694,"outputWeights":[-0.08033348619937897,-0.11312445253133774,0.05444560572504997,0.05276890844106674,-0.06606808304786682,0.07891061902046204],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[-0.8364990949630737,-3.0233566761016846,-0.3442854583263397,-1.083615779876709,1.6908210515975952,-0.9886903166770935,1.1950870752334595,0.6742460131645203,-0.6858260035514832,1.6143404245376587,3.0980851650238037,4.898868560791016,0.5032519102096558,-2.0328736305236816,0.0007768122013658285,-0.1973840743303299,2.993817090988159,-0.18793244659900665,-0.6154602766036987,-1.5944818258285522,0.3907843828201294,2.5655364990234375,-1.063948631286621,1.5036771297454834,-1.1844741106033325,-1.8838146924972534,0.6615119576454163,0.5850620269775391,-3.0083751678466797,0.9452061057090759,1.6498812437057495,-0.04793442785739899,-0.6147639155387878,-4.572556018829346,5.464226722717285,1.0062377452850342,0.6215742826461792,-0.7856212854385376,0.41761279106140137,0.1742991805076599,-1.1416757106781006,0.5232507586479187,1.8533458709716797,-0.46134254336357117,-0.436107337474823,0.508152186870575,2.248513698577881,1.1985458135604858,0.44868004322052,-0.4089008867740631,0.447164386510849,0.03767639771103859,0.8541422486305237,0.5278031826019287,0.561639130115509,-1.3058439493179321,0.24192160367965698,0.24033910036087036,0.5725159645080566,1.3959643840789795,-1.3122018575668335,0.684934675693512,0.3693007230758667,-0.02337006852030754,-0.002009764313697815,0.2245292216539383,1.8006508350372314,-0.9181729555130005,0.7256668210029602,-0.5521589517593384,-0.770067572593689,0.5162780284881592,-0.0628119558095932,-0.3567149341106415,0.4567009210586548,-0.09375373274087906,-1.1909592151641846,0.2829681932926178,0.3646962642669678,-0.35244184732437134,-0.7048134803771973,0.274361789226532,1.7396624088287354,0.9223706126213074,-0.07499420642852783,-0.06437613070011139,0.07612618058919907,-0.35587361454963684,-0.9122102856636047,0.38134026527404785,0.00507856672629714,-0.47192129492759705,-0.17764882743358612,-0.5668477416038513,1.3999978303909302,0.4975797235965729,-0.2864972651004791,0.28085026144981384,0.1488514244556427,-0.5350532531738281,-0.4610328674316406,0.3033447265625,1.2363266944885254,-0.5562520027160645,-0.666741132736206,-0.12524576485157013,0.530405580997467,0.3076270520687103,-0.25928106904029846,0.20386068522930145,0.11411076039075851,0.356564998626709,-1.474789023399353,-0.0022542462684214115,0.769967794418335,-0.21853111684322357,-0.16907602548599243,1.2655582427978516,2.348046064376831,0.9514631628990173,-0.002333088079467416,0.2552780508995056,0.07524729520082474,0.3060106039047241,-1.007356882095337,0.39073076844215393,-0.3431692123413086,-0.7208309769630432,-0.07652191072702408,0.8514524698257446,1.5842790603637695,0.7932853102684021,-0.49217814207077026,0.11068519949913025,0.4871797263622284,0.05158176273107529,1.0105245113372803,0.7907965779304504,-0.16744866967201233,0.20696884393692017,-1.7004191875457764,0.5724795460700989,-0.28956687450408936,-0.38299575448036194],"summaryQueries":[-0.6831215620040894,0.6311867833137512,-0.8240194320678711,-0.21020881831645966,0.37452322244644165,0.7811359763145447,-0.8128119111061096,-0.037001919001340866,0.6393308043479919,-0.30988550186157227,-0.293872594833374,-0.6090259552001953,-0.42756932973861694,0.12270799279212952,0.09413067996501923,0.13644303381443024,0.6673937439918518,-0.06420466303825378,-0.04550953954458237,0.7849200963973999,0.11615078151226044,-0.8335475325584412,-0.18970483541488647,-0.8479589223861694],"supportedAOSamples":[4,64],"supportedDenoiseSamples":[2,16],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[1.129726529121399,1.0906636714935303,3.25871205329895,13.365403175354004,0.169048473238945],"tapFeatureMean":[0.393989235162735,0.02706373855471611,0.8846182823181152,0.9539855718612671,0.9779379367828369],"tapFeatureVersion":5,"tapInputBias":[-0.05968135967850685,0.40128645300865173,0.3676106631755829,0.43632081151008606,0.2667112648487091,-0.28360697627067566],"tapInputWeights":[0.1367875188589096,-0.11661709100008011,-0.3707384467124939,-0.08733858168125153,1.951775312423706,-2.295248031616211,3.7642486095428467,-0.14622488617897034,0.2124585211277008,-1.09938383102417,0.27411553263664246,-0.9121370315551758,0.2122669517993927,0.15696923434734344,-4.478344917297363,-3.043544054031372,1.72374427318573,-0.17449459433555603,0.22755563259124756,-1.3451639413833618,0.16430269181728363,-0.37391841411590576,-0.014916449785232544,-0.625052809715271,-1.0245423316955566,-0.9597188234329224,1.5213099718093872,0.1632615476846695,-0.42775213718414307,-0.5722843408584595],"tokenWidth":6,"valueProjectionWeights":[-0.5791106224060059,-0.5383517742156982,-0.42644476890563965,0.8547752499580383,0.13658058643341064,-0.6452930569648743,-0.34030798077583313,0.16021066904067993,-1.0805267095565796,0.5308062434196472,0.2891160547733307,-0.295070081949234,-0.30386441946029663,0.5528252124786377,0.3455732464790344,-0.6142981648445129,-0.011208402924239635,-0.3313365876674652,1.2750017642974854,-0.15464529395103455,0.45798465609550476,0.015851326286792755,-1.2394341230392456,1.51675283908844,0.7760326862335205,-1.568787693977356,0.698053240776062,0.8221307992935181,-0.3420703709125519,0.5127549171447754,-0.6207800507545471,0.027017507702112198,0.4534338414669037,-0.22769692540168762,-0.43250134587287903,0.6465526223182678],"viewFeatures":true}');var tc={};tc=JSON.parse('{"aoCountFeature":true,"architecture":"attention-v3-pilot","attention":"softmax","dynamicQueries":true,"formatVersion":5,"globalBias":[-0.3198130428791046,0.4621964693069458,0.11979507654905319,-0.3362836241722107,-0.03246693313121796,0.36117494106292725],"globalFeatureInverseStandardDeviation":[13.75318431854248,1.9015464782714844,1.5972281694412231,3.3482253551483154,3.1128716468811035,4.714102745056152,2.82527494430542],"globalFeatureMean":[0.9555054903030396,-0.5014526844024658,0.02391631156206131,0.002844449831172824,0.5547052025794983,0.6744586825370789,2.4688093662261963],"globalWeights":[-0.011659174226224422,0.03575826436281204,0.0659068375825882,-0.005945529788732529,0.09485199302434921,0.7067717909812927,-0.013656503520905972,0.10924661159515381,-0.0021182671189308167,0.0011400303337723017,-0.0005970761412754655,-0.014494558796286583,-0.05558965355157852,-0.009519142098724842,0.13093283772468567,-0.0008799858624115586,-0.06892896443605423,0.006082552019506693,-0.021069327369332314,-0.008815400302410126,-0.031907256692647934,1.0449752807617188,-0.06077992171049118,0.018840966746211052,-0.0030590512324124575,-0.02545272558927536,-0.06604462116956711,-0.01738095097243786,-0.3082149922847748,-0.12470187246799469,-0.3938072621822357,-0.006867499090731144,-0.0894615650177002,-0.1576204150915146,-0.06304008513689041,-0.02727997489273548,-0.09531105309724808,0.16344937682151794,-0.0011814470635727048,-0.11285676062107086,-0.20248013734817505,0.007925343699753284],"halfResolution":true,"headBias":[-0.005491150077432394,0.09067370742559433,0.38472336530685425,0.3219999670982361,-0.3463800251483917,0.1648607850074768],"headWeights":[0.12697002291679382,1.486151933670044,-0.6321180462837219,1.0358647108078003,0.19681382179260254,1.0987634658813477,-2.400468349456787,2.185788869857788,0.3948235809803009,-0.07627931237220764,1.1911675930023193,2.200221300125122,0.6626771092414856,-0.37286797165870667,-1.6102510690689087,0.040450505912303925,-0.7545972466468811,-2.2289867401123047,1.1527806520462036,-0.26928940415382385,0.6136049032211304,-1.1754579544067383,-0.4376399517059326,-0.5459316372871399,0.0010903991060331464,0.6588382124900818,-0.34718120098114014,-0.37239518761634827,0.024124285206198692,0.6609070301055908,-0.710561990737915,0.21747325360774994,0.6900713443756104,0.4795707166194916,0.3859097361564636,0.06570284813642502,0.3022500276565552,0.011044642888009548,-0.07519306242465973,-0.217575803399086,-0.7890531420707703,-0.7999507188796997,0.5893385410308838,-0.840714693069458,-0.12399818748235703,0.07027088850736618,0.12362434715032578,0.1724563091993332,-0.16638433933258057,0.479497492313385,-0.1266680806875229,0.07807710021734238,0.19778770208358765,0.9826390147209167,0.0045632487162947655,-0.9945358037948608,0.4166831076145172,-0.6617562174797058,0.435362845659256,-0.4251214265823364,0.042026881128549576,1.0004266500473022,-0.42482319474220276,0.10521756112575531,-0.6241959929466248,-0.08027149736881256,-0.029701415449380875,-0.001538985874503851,-0.032443657517433167,0.20462368428707123,0.01400839164853096,-0.07756165415048599,-0.35733434557914734,-0.07182656973600388,-0.03510478883981705,-0.03367917984724045,-0.6418298482894897,-0.16706225275993347,0.009849101305007935,0.7374500632286072,-1.7371770143508911,-0.9573900103569031,-1.595025897026062,-0.32510197162628174,0.21796202659606934,-0.061913639307022095,-0.04327717050909996,0.4143458902835846,1.2904736995697021,0.38356146216392517,-0.568250834941864,0.1093679741024971,0.6875637173652649,-0.020610814914107323,0.5238576531410217,0.7289501428604126,-0.09038779139518738,0.7243658900260925,-0.5790347456932068,-0.05818081647157669,-0.21121671795845032,0.2240002304315567,-0.5271614193916321,-0.6503554582595825,0.13784991204738617,0.083452507853508,0.20016145706176758,0.17993955314159393,0.08826418966054916,0.4003436863422394,-0.104472815990448,-0.17553770542144775,-0.38760995864868164,0.03262068331241608,0.8973648548126221,-0.4956895112991333,0.23113630712032318,0.2059357762336731,0.16896586120128632,-0.4677483141422272,0.21322685480117798,-0.19283628463745117,0.4886004626750946,0.2877121567726135,0.229716956615448,-0.4374759793281555,0.43165263533592224,-0.14368227124214172,-0.8074246048927307,0.03832073509693146,0.8028852343559265,-0.4065983295440674,-0.9018722772598267,0.5889996290206909,1.1141420602798462,-0.8406279683113098,-0.581637442111969,1.268032431602478,0.21262231469154358,-0.0448884479701519,-0.5887182354927063,0.20177946984767914,-0.4357456862926483,-0.7045614123344421],"headWidth":6,"keyProjectionWeights":[0.3196025788784027,0.41115787625312805,0.5520728826522827,1.5160213708877563,-0.1650206744670868,-0.6802523136138916,-0.6249227523803711,-0.8044249415397644,0.8723970651626587,-0.1537444293498993,0.978257954120636,0.5356707572937012,0.38293805718421936,-0.7429642081260681,-0.14657729864120483,-0.8046625256538391,0.5713147521018982,-1.272758960723877,-0.8102282881736755,0.2579136788845062,1.8006619215011597,-3.361179828643799,-0.12005804479122162,-0.5009894967079163,-1.1810256242752075,-0.3583584427833557,-0.0739733874797821,0.15955999493598938,0.40309274196624756,-0.37445375323295593,0.3187107741832733,0.6644556522369385,-0.07355386018753052,-1.1062809228897095,0.08947483450174332,0.08639319241046906],"name":"halfres-lowend-ao4-8-taps2-8-r24-w6-10m","outputBias":-0.008064254187047482,"outputWeights":[0.05921441689133644,-0.11912118643522263,0.12144560366868973,0.07663485407829285,-0.15401549637317657,0.08530080318450928],"queryCount":4,"queryFromFirstPassAO":true,"queryProjectionWeights":[0.9439855813980103,0.2634672522544861,-2.798868179321289,1.28986394405365,0.015298767015337944,-1.0957112312316895,0.22253455221652985,-0.9855132102966309,-0.11677511036396027,-0.7050121426582336,-0.5463969111442566,0.36258527636528015,0.404987096786499,0.8095003366470337,-0.3161497712135315,1.5516482591629028,0.3189839720726013,-0.519627571105957,-0.43169212341308594,-2.062901020050049,2.0220491886138916,-2.6193349361419678,-0.5738628506660461,-0.007839156314730644,0.20730368793010712,0.3266517221927643,1.0123913288116455,1.2757887840270996,0.7285013794898987,-1.5216072797775269,-0.18242749571800232,-0.1601787954568863,-0.3352344334125519,1.1276977062225342,0.22801077365875244,-0.19539566338062286,-0.14803293347358704,-2.357962131500244,-2.9891157150268555,0.5116599202156067,-0.505539059638977,-0.28880056738853455,0.14494404196739197,-0.9457935690879822,-2.6363792419433594,-0.03499924764037132,-0.20277877151966095,-0.40832045674324036,0.7324828505516052,0.5909420251846313,0.05086839199066162,0.7301332354545593,0.4303695857524872,0.016722282394766808,-0.8610791563987732,-1.8339946269989014,1.310667634010315,-1.5207628011703491,-0.009985758922994137,0.4485096335411072,-0.04359700158238411,-0.6340705156326294,2.8351168632507324,-0.012090243399143219,0.48313698172569275,-0.5672005414962769,0.2623421251773834,-1.9412641525268555,-4.415369033813477,1.308350920677185,0.34898725152015686,-1.304937720298767,-0.7426295876502991,0.9071046113967896,1.6402188539505005,-0.8991245031356812,-0.5255399346351624,0.2967768609523773,0.17994362115859985,1.6290701627731323,-1.4749226570129395,-0.3682224154472351,0.053420890122652054,-0.5845384001731873,0.8563029170036316,-1.2358616590499878,-0.5046566724777222,0.7880385518074036,0.25138530135154724,0.05738065391778946,-0.46602511405944824,-0.43377381563186646,0.24630382657051086,-0.9830443859100342,0.1665915995836258,0.6318179965019226,-0.5698667168617249,-1.0392647981643677,1.8079851865768433,0.24400252103805542,0.3969854414463043,0.0694936141371727,-0.2979617416858673,-0.1347111314535141,0.014600541442632675,0.20383712649345398,0.4279293417930603,-0.056503064930438995,-0.12996114790439606,-1.782130241394043,-0.10443630814552307,1.2110345363616943,-0.0820847675204277,-0.36476296186447144,0.39254459738731384,0.09328363090753555,-2.6527786254882812,0.05625227466225624,0.027634616941213608,-1.1020320653915405,0.29280638694763184,0.6204910278320312,-1.8372011184692383,0.5345343947410583,0.11145419627428055,0.40972527861595154,0.26381367444992065,0.40174195170402527,0.5196073651313782,-1.3149847984313965,0.133244127035141,-0.14544466137886047,0.18221737444400787,-0.2907179594039917,2.59808611869812,1.2028559446334839,0.16173136234283447,-0.04112636297941208,-0.577499508857727,-0.349185585975647,0.9895521998405457,0.07286140322685242,0.13262540102005005,0.728203296661377],"summaryQueries":[-0.6004841923713684,0.4441118538379669,-0.5248870849609375,-0.4831331670284271,0.3529265820980072,0.4784294664859772,-0.26624274253845215,0.47364991903305054,0.20335544645786285,-0.34292635321617126,0.2609531283378601,-0.9677605628967285,-0.5737055540084839,0.28534114360809326,0.161922886967659,0.3595702052116394,0.8298744559288025,-0.25901392102241516,-0.26474785804748535,0.6882280111312866,0.2539561688899994,-0.7672181725502014,-0.335147887468338,-0.7452542185783386],"supportedAOSamples":[4,8],"supportedDenoiseSamples":[2,8],"tapCountFeature":false,"tapEncoder":"linear-relu","tapFeatureInverseStandardDeviation":[1.1515717506408691,1.0871944427490234,3.143930435180664,12.819302558898926,0.16889989376068115],"tapFeatureMean":[0.4169483482837677,0.027962181717157364,0.8749999403953552,0.9536586403846741,1.0255751609802246],"tapFeatureVersion":5,"tapInputBias":[0.19159507751464844,0.6269030570983887,0.6338620781898499,0.5564900636672974,0.35316258668899536,-0.2602163851261139],"tapInputWeights":[0.896274209022522,-6.723811626434326,-0.5586385726928711,0.18324045836925507,1.0927767753601074,0.07140769809484482,5.00568151473999,-0.27998945116996765,-0.13933396339416504,1.2269103527069092,0.6970008611679077,-5.501674175262451,0.18685966730117798,0.044365085661411285,-1.9498289823532104,0.12290377169847488,-0.9575690627098083,0.41391539573669434,0.32891175150871277,-1.7544350624084473,-3.2326886653900146,5.646435737609863,-0.16970933973789215,-0.040028393268585205,-1.3030297756195068,-5.924145221710205,-0.22688867151737213,-0.05720207467675209,0.27684393525123596,-2.4887847900390625],"tokenWidth":6,"valueProjectionWeights":[-0.17890113592147827,0.035887137055397034,-0.6631529331207275,0.7090420126914978,0.5978066325187683,-0.21369442343711853,-0.248879536986351,-0.4442882537841797,-0.3240104913711548,-0.08670275658369064,0.12696222960948944,0.08949488401412964,-0.6833963990211487,0.1935519278049469,1.2395929098129272,-0.8060399889945984,-0.37402594089508057,-0.0259151142090559,-0.17773492634296417,0.5507774949073792,-0.18875859677791595,0.38419610261917114,-0.5286281704902649,0.39932018518447876,0.47954198718070984,-0.21882106363773346,-0.3402658998966217,0.9642471075057983,-0.10009662806987762,-0.1036665216088295,-0.06740610301494598,0.10254493355751038,-0.5368606448173523,0.5164257884025574,-0.0014515522634610534,-0.30093300342559814],"viewFeatures":true}');const hs=[Ve($1),Ve(_1),Ve(tc),Ve(ec)],Ls=5,ii=6,Z4=e=>{const t=e.tokenWidth,a=e.queryCount*t,o=ii+(e.aoCountFeature?1:0);return[["tapInputWeights",t*Ls],["tapInputBias",t],["tapFeatureMean",Ls],["tapFeatureInverseStandardDeviation",Ls],["globalWeights",t*o],["globalBias",t],["globalFeatureMean",o],["globalFeatureInverseStandardDeviation",o],["summaryQueries",a],["queryProjectionWeights",a*t],["keyProjectionWeights",t*t],["valueProjectionWeights",t*t],["headWeights",e.headWidth*a],["headBias",e.headWidth],["outputWeights",e.headWidth]]},ll=e=>e?.length===2&&e.every(Number.isInteger)&&e[0]>=1&&e[0]<=e[1];for(const e of hs)if(e.architecture!=="attention-v3-pilot"||e.formatVersion!==5||e.halfResolution!==void 0&&typeof e.halfResolution!="boolean"||!ll(e.supportedAOSamples)||!ll(e.supportedDenoiseSamples)||e.supportedDenoiseSamples[1]>16||!e.dynamicQueries||!e.queryFromFirstPassAO||!e.viewFeatures||e.tapCountFeature||e.tapFeatureVersion!==5||e.tapEncoder!=="linear-relu"||e.attention!=="softmax"||![e.tokenWidth,e.queryCount,e.headWidth].every(t=>Number.isInteger(t)&&t>0)||!Number.isFinite(e.outputBias)||Z4(e).some(([t,a])=>e[t]?.length!==a||e[t].some(o=>!Number.isFinite(o))))throw new Error(`The bundled N8AO neural denoise model ${e.name} has an unsupported layout.`);const cl=([e,t],a)=>a>=e&&a<=t,ac=(e,t,a=!1)=>hs.find(o=>!!o.halfResolution==!!a&&cl(o.supportedAOSamples,e)&&cl(o.supportedDenoiseSamples,t))??null,oc=e=>{if(!Number.isFinite(e))throw new Error("The bundled N8AO neural model contains a non-finite value.");if(e===0)return"0.0";const t=Math.fround(e).toPrecision(9).replace(/\.?0+(e|$)/,"$1");return/[.eE]/.test(t)?t:`${t}.0`},Nr=(e,t)=>e===0?null:`${oc(e)} * ${t}`,Or=e=>e===0?null:oc(e),Ur=e=>e.filter(Boolean).join(" + ")||"0.0",Dt=e=>Array.from({length:e},(t,a)=>a),fl=(e,t,a,o,s,r,n=[])=>{const i=r+n.length;return Dt(s).map(c=>{let l=t[c];const f=Dt(i).map(d=>{const h=e[c*i+d]*o[d];return l-=h*a[d],h});return n.forEach((d,h)=>{l+=f[r+h]*d}),{offset:l,coefficients:f.slice(0,r)}})},dl=(e,t,a)=>`
    void ${e}(float raw[${a}], out float token[NEURAL_TOKEN_WIDTH]) {
${t.map(({offset:o,coefficients:s},r)=>`        token[${r}] = max(${Ur([Or(o),...s.map((n,i)=>Nr(n,`raw[${i}]`))])}, 0.0);`).join(`
`)}
    }
`,hl=e=>`float[${e}](${new Array(e).fill("0.0").join(", ")})`,J4=(e,t)=>{const a=e.tokenWidth,o=e.queryCount,s=e.headWidth,r=o*a,n=dl("neuralEncodeTap",fl(e.tapInputWeights,e.tapInputBias,e.tapFeatureMean,e.tapFeatureInverseStandardDeviation,a,Ls),Ls),i=dl("neuralEncodeCenter",fl(e.globalWeights,e.globalBias,e.globalFeatureMean,e.globalFeatureInverseStandardDeviation,a,ii,e.aoCountFeature?[Math.log2(t)]:[]),ii),c=1/Math.sqrt(a),l=(m,x)=>e.keyProjectionWeights[m*a+x],f=(m,x)=>e.valueProjectionWeights[m*a+x],d=(m,x)=>{const b=Math.floor(m/a),M=m%a;return c*Dt(a).reduce((y,C)=>y+l(C,M)*e.queryProjectionWeights[(b*a+C)*a+x],0)},h=m=>{const x=Math.floor(m/a),b=m%a;return c*Dt(a).reduce((M,y)=>M+l(y,b)*e.summaryQueries[x*a+y],0)},u=(m,x)=>{const b=Math.floor(x/a),M=x%a;return Dt(a).reduce((y,C)=>y+e.headWeights[m*r+b*a+C]*f(C,M),0)},p=`
    void neuralMakeQueries(float token[NEURAL_TOKEN_WIDTH], out float queries[NEURAL_QUERY_WIDTH]) {
${Dt(r).map(m=>`        queries[${m}] = ${Ur([Or(h(m)),...Dt(a).map(x=>Nr(d(m,x),`token[${x}]`))])};`).join(`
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
${Dt(o).map(m=>[`        weight = exp(min(${Dt(a).map(x=>`queries[${m*a+x}] * token[${x}]`).join(" + ")}, 60.0));`,`        denominator[${m}] += weight;`,...Dt(a).map(x=>`        summary[${m*a+x}] += weight * token[${x}];`)].join(`
`)).join(`
`)}
    }
`,v=`
    float neuralHead(float summary[NEURAL_QUERY_WIDTH], float denominator[NEURAL_QUERY_COUNT]) {
${Dt(o).map(m=>`        float inverseDenominator${m} = 1.0 / max(denominator[${m}], 1e-12);`).join(`
`)}
${Dt(s).map(m=>`        float head${m} = max(${Ur([Or(e.headBias[m]),...Dt(r).map(x=>Nr(u(m,x),`summary[${x}] * inverseDenominator${Math.floor(x/a)}`))])}, 0.0);`).join(`
`)}
        return ${Ur([Or(e.outputBias),...Dt(s).map(m=>Nr(e.outputWeights[m],`head${m}`))])};
    }
`;return[`
    #define NEURAL_TOKEN_WIDTH ${a}
    #define NEURAL_QUERY_COUNT ${o}
    #define NEURAL_QUERY_WIDTH ${r}
    #define NEURAL_ZERO_SUMMARY ${hl(r)}
    #define NEURAL_ZERO_DENOMINATOR ${hl(o)}
`,n,i,p,g,v].join(`
`)},Nn=new Map,_4=(e,t,a=!1)=>{const o=ac(e,t,a);if(!o)return null;const s=`${o.name}:${o.aoCountFeature?e:""}`;return Nn.has(s)||Nn.set(s,J4(o,e)),Nn.get(s)},$4=[Math.min(...hs.map(e=>e.supportedAOSamples[0])),Math.max(...hs.map(e=>e.supportedAOSamples[1]))],ep=[Math.min(...hs.map(e=>e.supportedDenoiseSamples[0])),Math.max(...hs.map(e=>e.supportedDenoiseSamples[1]))],en={aoSamples:{range:$4,fallback:16},denoiseSamples:{range:ep,fallback:8},denoiseRadius:{range:[12,12],fallback:12},denoiseIterations:{range:[2,2],fallback:2}},sc=(e,t)=>{const[a,o]=en[e].range;return t>=a&&t<=o},tp=(e,t)=>{if(!(e in en)||sc(e,t))return null;const[a,o]=en[e].range,s=a===o?`stays ${a}`:`is ${a}-${o}`;return`[N8AO] ${e} ${s} while neuralDenoise is on, so ${t} was ignored. Turn neuralDenoise off to change it.`},ap=e=>{const t={};for(const[a,{fallback:o}]of Object.entries(en))sc(a,e[a])||(t[a]={from:e[a],to:o},e[a]=o);return t},op=(e,t)=>{for(const[a,{from:o,to:s}]of Object.entries(t))e[a]===s&&(e[a]=o)};let ul=!1;const sp=e=>{!e&&!ul&&(console.warn("[N8AO] depthAwareUpsampling is always on; setting it to false does nothing."),ul=!0)},rp=e=>{const t=e.configuration,a=e.shouldUseNeuralDenoise(),o=t.denoiseIterations;return Object.freeze({aoSamples:t.aoSamples,resolution:t.halfRes?"half":"full",denoiser:o<=0?"none":a?"neural":"bilateral",neuralModel:a?ac(t.aoSamples,t.denoiseSamples,t.halfRes).name:null,denoiseSamples:t.denoiseSamples,denoiseIterations:o,denoiseRadius:t.denoiseRadius*(t.halfRes&&a?2:1),upsampling:t.halfRes?a?"learned":"depth-aware":"none",depthMips:e.depthMipsSupported})};var at={};at=JSON.parse('{"architecture":"upsample-attention","featureInverseStandardDeviation":[2.15287184715271,2.1782360076904297,1.764146089553833,2.1500561237335205,1.5223102569580078,1.5223102569580078],"featureMean":[0.2157563716173172,-0.009060523472726345,0.4620492160320282,0.2185668796300888,-0.00004641203850042075,-0.00017390046559739858],"features":["neighbour AO","signed log1p height / half-res pixel","log1p in-plane distance / half-res pixel","normal agreement (neighbour z rebuilt from x, y)","screen offset x (half-res pixels)","screen offset y (half-res pixels, image-down)"],"formatVersion":1,"headBias":[-0.49836212396621704,-0.43638864159584045,-0.3448403477668762,0.0033751260489225388],"headWeights":[-0.23859690129756927,-0.2528063654899597,0.22717684507369995,0.08138161152601242,-0.062013860791921616,-0.01890455186367035,0.2710539996623993,-0.27808088064193726,0.3076658844947815,-1.5691200494766235,0.026774078607559204,0.38608577847480774,-0.5885924100875854,-0.40551555156707764,-0.17834876477718353,-0.5946246981620789],"headWidth":4,"logitBias":0.08565108478069305,"logitWeights":[-3.3090972900390625,-1.2691282033920288,-1.1384304761886597,-1.8641293048858643],"name":"upsample-attn-4-4-rebuilt-z-9.6m","outputBias":0.0016174089396372437,"outputWeights":[0.04738158732652664,-0.06951392441987991,-0.3849789500236511,-0.11321425437927246],"tokenBias":[2.5444843769073486,1.410379409790039,0.4129602015018463,-0.38071635365486145],"tokenWeights":[0.3278087079524994,0.14286136627197266,0.2755000591278076,-1.5989429950714111,-0.02162809856235981,0.01151680201292038,-0.4501010775566101,-0.6712762117385864,0.30405083298683167,-0.4180987775325775,0.05493999272584915,-0.054325446486473083,0.28790152072906494,0.27217385172843933,-0.9258096814155579,-0.31214186549186707,0.06527978926897049,0.08434554189443588,0.8333116769790649,-0.9605820178985596,-0.5541027188301086,-0.638063371181488,-0.0674639567732811,0.020165318623185158],"tokenWidth":4,"trainedOn":"600 scenes at half resolution, 4-64 AO samples, 2-16 denoise samples, shipped neural denoisers"}');const bo=6,Wt=Ve(at).tokenWidth,es=Ve(at).headWidth,np=[["featureMean",bo],["featureInverseStandardDeviation",bo],["tokenWeights",Wt*bo],["tokenBias",Wt],["logitWeights",Wt],["headWeights",es*Wt],["headBias",es],["outputWeights",es]];if(Ve(at).architecture!=="upsample-attention"||Ve(at).formatVersion!==1||![Wt,es].every(e=>Number.isInteger(e)&&e>0)||!Number.isFinite(Ve(at).logitBias)||!Number.isFinite(Ve(at).outputBias)||np.some(([e,t])=>Ve(at)[e]?.length!==t||Ve(at)[e].some(a=>!Number.isFinite(a))))throw new Error("The bundled N8AO neural upsample model has an unsupported layout.");const ks=e=>{if(e===0)return"0.0";const t=Math.fround(e).toPrecision(9).replace(/\.?0+(e|$)/,"$1");return/[.eE]/.test(t)?t:`${t}.0`},Ar=(e,t)=>e===0?null:`${ks(e)} * ${t}`,Mr=e=>e.filter(Boolean).join(" + ")||"0.0",po=e=>Array.from({length:e},(t,a)=>a),ip=po(Wt).map(e=>{let t=Ve(at).tokenBias[e];const a=po(bo).map(o=>{const s=Ve(at).tokenWeights[e*bo+o]*Ve(at).featureInverseStandardDeviation[o];return t-=s*Ve(at).featureMean[o],s});return{offset:t,coefficients:a}}),lp=e=>`float[${e}](${new Array(e).fill("0.0").join(", ")})`,cp=`
    float neuralUpsample(vec3 worldPos, vec3 normal) {
        ivec2 halfSize = textureSize(tDiffuse, 0);
        vec2 pixelCenter = vUv * resolution * 0.5;
        ivec2 base = min(ivec2(pixelCenter), halfSize - 1);
        // View-space width of one half-res pixel at this depth.
        float footprint = max(2.0 * abs(worldPos.z) * projectionMatrixInv[1][1] / float(halfSize.y), 1e-6);
        float total = 0.0;
        float blendedAO = 0.0;
        float summary[${Wt}] = ${lp(Wt)};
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
                float f[${bo}] = float[${bo}](
                    sampleInfo.r,
                    sign(height) * log(1.0 + abs(height)),
                    log(1.0 + inPlane),
                    dot(normal, sampleNormal),
                    screen.x,
                    -screen.y
                );
${ip.map(({offset:e,coefficients:t},a)=>`                float token${a} = max(${Mr([ks(e),...t.map((o,s)=>Ar(o,`f[${s}]`))])}, 0.0);`).join(`
`)}
                // Logits stay small, so the softmax needs no running maximum; the clamp only
                // guards against overflow.
                float weight = exp(clamp(${Mr([ks(Ve(at).logitBias),...po(Wt).map(e=>Ar(Ve(at).logitWeights[e],`token${e}`))])}, -60.0, 60.0));
                total += weight;
                blendedAO += weight * sampleInfo.r;
${po(Wt).map(e=>`                summary[${e}] += weight * token${e};`).join(`
`)}
            }
        }
        float inverseTotal = 1.0 / total;
${po(es).map(e=>`        float head${e} = max(${Mr([ks(Ve(at).headBias[e]),...po(Wt).map(t=>Ar(Ve(at).headWeights[e*Wt+t],`summary[${t}] * inverseTotal`))])}, 0.0);`).join(`
`)}
        return clamp(blendedAO * inverseTotal + ${Mr([ks(Ve(at).outputBias),...po(es).map(e=>Ar(Ve(at).outputWeights[e],`head${e}`))])}, 0.0, 1.0);
    }
`,fp={uniforms:{sceneDepth:{value:null},resolution:{value:new ee},near:{value:.1},far:{value:1e3},viewMatrixInv:{value:new xe},projectionMatrixInv:{value:new xe},projMat:{value:new xe},logDepth:{value:!1},ortho:{value:!1}},depthWrite:!1,depthTest:!1,vertexShader:`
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
    }`},dp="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",hp=Uint8Array.from(atob(dp),e=>e.charCodeAt(0));var up=hp;const pp=parseInt(_s.replace(/\D+/g,"")),gp=pp>=162?class extends Ie{constructor(e=1,t=1,a=1,o={}){super(e,t,{...o,count:a}),this.isWebGLMultipleRenderTargets=!0}}:class extends Ie{constructor(e=1,t=1,a=1,o={}){super(e,t,o),this.isWebGLMultipleRenderTargets=!0;const s=this.texture;this.texture=[];for(let r=0;r<a;r++)this.texture[r]=s.clone(),this.texture[r].isRenderTargetTexture=!0}setSize(e,t,a=1){if(this.width!==e||this.height!==t||this.depth!==a){this.width=e,this.height=t,this.depth=a;for(let o=0,s=this.texture.length;o<s;o++)this.texture[o].image.width=e,this.texture[o].image.height=t,this.texture[o].image.depth=a;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}copy(e){this.dispose(),this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.texture.length=0;for(let t=0,a=e.texture.length;t<a;t++)this.texture[t]=e.texture[t].clone(),this.texture[t].isRenderTargetTexture=!0;return this}};function rc(e,t,a){if(t.getQueryParameter(e,t.QUERY_RESULT_AVAILABLE)){const r=t.getQueryParameter(e,t.QUERY_RESULT)/1e6;a.lastTime=a.lastTime===0?r:a.timeRollingAverage*a.lastTime+(1-a.timeRollingAverage)*r}else setTimeout(()=>{rc(e,t,a)},1)}class vp extends kt{constructor(t,a,o=512,s=512){super(),this.width=Math.floor(o),this.height=Math.floor(s),this.clear=!0,this._neuralReplaced={},this.camera=a,this.scene=t,this.autosetGamma=!0,this.configuration=new Proxy({aoSamples:16,aoRadius:5,aoTones:0,denoiseSamples:8,denoiseRadius:12,distanceFalloff:1,intensity:5,denoiseIterations:2,renderMode:0,biasOffset:0,biasMultiplier:0,color:new Ke(0,0,0),gammaCorrection:!0,depthBufferType:ct.Default,screenSpaceRadius:!1,halfRes:!1,depthAwareUpsampling:!0,colorMultiply:!0,transparencyAware:!1,accumulate:!1,neuralDenoise:!1},{set:(r,n,i)=>{if(n==="depthAwareUpsampling")return sp(i),!0;const c=r.neuralDenoise?tp(n,i):null;if(c)return console.error(c),!0;const l=r[n];if(r[n]=i,i.equals?i.equals(l)||this.firstFrame():l!==i&&this.firstFrame(),n==="aoSamples"&&l!==i&&(this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),r.neuralDenoise&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)),n==="denoiseSamples"&&l!==i&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),n==="neuralDenoise"&&l!==i){const f=r.aoSamples;i?this._neuralReplaced=ap(r):(op(r,this._neuralReplaced),this._neuralReplaced={}),r.aoSamples!==f&&this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)}return n==="halfRes"&&l!==i&&(this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),r.neuralDenoise&&this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureHalfResTargets(),this.configureEffectCompositer(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.setSize(this.width,this.height)),n==="gammaCorrection"&&(this.autosetGamma=!1),n==="transparencyAware"&&l!==i&&(this.autoDetectTransparency=!1,this.configureTransparencyTarget()),!0}}),this.depthMipsSupported=!0,this.depthMipAtlas=new q4,this.samples=[],this.samplesDenoise=[],this.autoDetectTransparency=!0,this.frames=0,this.lastViewMatrix=new xe,this.lastProjectionMatrix=new xe,this.configureEffectCompositer(this.configuration.depthBufferType),this.configureSampleDependentPasses(),this.configureHalfResTargets(),this.detectTransparency(),this.configureTransparencyTarget(),this.copyQuad=new ja(new Oe({uniforms:{tDiffuse:{value:null}},depthWrite:!1,vertexShader:`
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
            `})),this.writeTargetInternal=new Ie(this.width,this.height,{minFilter:ke,magFilter:ke,depthBuffer:!1,format:ea}),this.readTargetInternal=new Ie(this.width,this.height,{minFilter:ke,magFilter:ke,depthBuffer:!1,format:ea}),this.outputTargetInternal=new Ie(this.width,this.height,{minFilter:ke,magFilter:ke,depthBuffer:!1}),this.accumulationRenderTarget=new Ie(this.width,this.height,{minFilter:ke,magFilter:ke,depthBuffer:!1,format:ea,type:va,stencilBuffer:!1,depthBuffer:!1,alpha:!0}),this.accumulationQuad=new ja(new Oe({uniforms:{frame:{value:0},tDiffuse:{value:null}},transparent:!0,opacity:1,vertexShader:`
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
                `})),this.bluenoise=new rs(up,128,128),this.bluenoise.colorSpace=Zs,this.bluenoise.wrapS=Fs,this.bluenoise.wrapT=Fs,this.bluenoise.minFilter=rt,this.bluenoise.magFilter=rt,this.bluenoise.needsUpdate=!0,this.lastTime=0,this.timeRollingAverage=.99,this.needsDepthTexture=!0,this.needsSwap=!0,this._r=new ee,this._c=new Ke}configureDepthDownsample(){const t={...fp};this.configuration.depthBufferType===ct.Reverse&&(t.fragmentShader=`#define REVERSEDEPTH
`+t.fragmentShader),this.depthDownsampleQuad?.dispose(),this.depthDownsampleQuad=new ja(new Oe(t))}configureHalfResTargets(){this.firstFrame(),this.configuration.halfRes?(this.depthDownsampleTarget=new gp(Math.floor(this.width/2),Math.floor(this.height/2),2),this.depthDownsampleTarget.textures[0].format=Os,this.depthDownsampleTarget.textures[0].type=Fa,this.depthDownsampleTarget.textures[0].minFilter=rt,this.depthDownsampleTarget.textures[0].magFilter=rt,this.depthDownsampleTarget.textures[0].depthBuffer=!1,this.depthDownsampleTarget.textures[1].format=ea,this.depthDownsampleTarget.textures[1].type=va,this.depthDownsampleTarget.textures[1].minFilter=rt,this.depthDownsampleTarget.textures[1].magFilter=rt,this.depthDownsampleTarget.textures[1].depthBuffer=!1,this.configureDepthDownsample()):(this.depthDownsampleTarget&&(this.depthDownsampleTarget.dispose(),this.depthDownsampleTarget=null),this.depthDownsampleQuad&&(this.depthDownsampleQuad.dispose(),this.depthDownsampleQuad=null))}detectTransparency(){if(this.autoDetectTransparency){let t=!1;this.scene.traverse(a=>{a.material&&a.material.transparent&&(t=!0)}),t&&(this.configuration.transparencyAware=!0)}}configureTransparencyTarget(){this.configuration.transparencyAware?(this.transparencyRenderTargetDWFalse=new Ie(this.width,this.height,{minFilter:ke,magFilter:rt,type:va,format:ea}),this.transparencyRenderTargetDWTrue=new Ie(this.width,this.height,{minFilter:ke,magFilter:rt,type:va,format:ea}),this.transparencyRenderTargetDWTrue.depthTexture=new Er(this.width,this.height,Qc),this.depthCopyPass=new ja(new Oe({uniforms:{depthTexture:{value:this.depthTexture},reverseDepthBuffer:{value:this.configuration.depthBufferType===ct.Reverse}},vertexShader:`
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
            `}))):(this.transparencyRenderTargetDWFalse&&(this.transparencyRenderTargetDWFalse.dispose(),this.transparencyRenderTargetDWFalse=null),this.transparencyRenderTargetDWTrue&&(this.transparencyRenderTargetDWTrue.dispose(),this.transparencyRenderTargetDWTrue=null),this.depthCopyPass&&(this.depthCopyPass.dispose(),this.depthCopyPass=null))}renderTransparency(t){const a=this.scene.background,o=t.getClearColor(new Ke),s=t.getClearAlpha(),r=new Map,n=t.autoClearDepth;this.scene.traverse(i=>{r.set(i,i.visible)}),this.scene.background=null,t.autoClearDepth=!1,t.setClearColor(new Ke(0,0,0),0),this.depthCopyPass.material.uniforms.depthTexture.value=this.depthTexture,this.depthCopyPass.material.uniforms.reverseDepthBuffer.value=this.configuration.depthBufferType===ct.Reverse,t.setRenderTarget(this.transparencyRenderTargetDWFalse),this.scene.traverse(i=>{i.material&&(i.visible=r.get(i)&&(i.material.transparent&&!i.material.depthWrite&&!i.userData.treatAsOpaque||!!i.userData.cannotReceiveAO))}),t.clear(!0,!0,!0),this.depthCopyPass.render(t),t.render(this.scene,this.camera),t.setRenderTarget(this.transparencyRenderTargetDWTrue),this.scene.traverse(i=>{i.material&&(i.visible=r.get(i)&&i.material.transparent&&i.material.depthWrite&&!i.userData.treatAsOpaque)}),t.clear(!0,!0,!0),this.depthCopyPass.render(t),t.render(this.scene,this.camera),this.scene.traverse(i=>{i.visible=r.get(i)}),t.setClearColor(o,s),this.scene.background=a,t.autoClearDepth=n}configureSampleDependentPasses(){this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)}configureAOPass(t=ct.Default,a=!1){this.firstFrame(),this.samples=this.generateHemisphereSamples(this.configuration.aoSamples);const o={...Y4};o.fragmentShader=o.fragmentShader.replace("16",this.configuration.aoSamples).replace("16.0",this.configuration.aoSamples+".0"),t===ct.Log?o.fragmentShader=`#define LOGDEPTH
`+o.fragmentShader:t===ct.Reverse&&(o.fragmentShader=`#define REVERSEDEPTH
`+o.fragmentShader),a&&(o.fragmentShader=`#define ORTHO
`+o.fragmentShader),this.configuration.halfRes&&(o.fragmentShader=`#define HALFRES
`+o.fragmentShader),this.depthMipsSupported&&(o.fragmentShader=`#define DEPTH_MIP
`+o.fragmentShader),this.effectShaderQuad?(this.effectShaderQuad.material.dispose(),this.effectShaderQuad.material=new Oe(o)):this.effectShaderQuad=new ja(new Oe(o))}configureDenoisePass(t=ct.Default,a=!1){this.firstFrame(),this.samplesDenoise=this.generateDenoiseSamples(this.configuration.denoiseSamples,11);const o={...X4};o.fragmentShader=o.fragmentShader.replace("__N8AO_DENOISE_SAMPLES__",this.configuration.denoiseSamples);const s=this.configuration.neuralDenoise?_4(this.configuration.aoSamples,this.configuration.denoiseSamples,this.configuration.halfRes):null;t===ct.Log?o.fragmentShader=`#define LOGDEPTH
`+o.fragmentShader:t===ct.Reverse&&(o.fragmentShader=`#define REVERSEDEPTH
`+o.fragmentShader),a&&(o.fragmentShader=`#define ORTHO
`+o.fragmentShader),this.standardDenoiseMaterial&&this.standardDenoiseMaterial.dispose(),this.neuralDenoiseMaterial&&this.neuralDenoiseMaterial.dispose(),this.standardDenoiseMaterial=new Oe({...o,fragmentShader:o.fragmentShader.replace("__N8AO_NEURAL_DENOISE__","")}),this.neuralDenoiseMaterial=s?new Oe({...o,glslVersion:Hr,fragmentShader:`#define NEURAL_DENOISE
layout(location = 0) out highp vec4 neuralFragColor;
#define gl_FragColor neuralFragColor
`+o.fragmentShader.replace("__N8AO_NEURAL_DENOISE__",s)}):null,this.poissonBlurQuad?this.poissonBlurQuad.material=this.standardDenoiseMaterial:this.poissonBlurQuad=new ja(this.standardDenoiseMaterial)}shouldUseNeuralDenoise(){return!!this.configuration.neuralDenoise&&this.neuralDenoiseMaterial!==null}get effectiveConfiguration(){return rp(this)}configureEffectCompositer(t=ct.Default,a=!1){this.firstFrame();const o={...K4};t===ct.Log?o.fragmentShader=`#define LOGDEPTH
`+o.fragmentShader:t===ct.Reverse&&(o.fragmentShader=`#define REVERSEDEPTH
`+o.fragmentShader),a&&(o.fragmentShader=`#define ORTHO
`+o.fragmentShader),this.configuration.halfRes&&(o.fragmentShader=`#define HALFRES
`+o.fragmentShader),this.standardCompositerMaterial?.dispose(),this.neuralCompositerMaterial?.dispose(),this.standardCompositerMaterial=new Oe({...o,fragmentShader:o.fragmentShader.replace("__N8AO_NEURAL_UPSAMPLE__","")}),this.neuralCompositerMaterial=this.configuration.halfRes?new Oe({...o,fragmentShader:`#define NEURAL_UPSAMPLE
`+o.fragmentShader.replace("__N8AO_NEURAL_UPSAMPLE__",cp)}):null,this.effectCompositerQuad?this.effectCompositerQuad.material=this.standardCompositerMaterial:this.effectCompositerQuad=new ja(this.standardCompositerMaterial)}generateHemisphereSamples(t){const a=[];for(let o=0;o<t;o++){const s=2.399963*o,r=Math.sqrt(o+.5)/Math.sqrt(t),n=r*Math.cos(s),i=r*Math.sin(s),c=Math.sqrt(1-(n*n+i*i));a.push(new V(n,i,c))}return a}generateDenoiseSamples(t,a){const o=2*Math.PI*a/t,s=1/t,r=s,n=[];let i=s,c=0;for(let l=0;l<t;l++)n.push(new ee(Math.cos(c),Math.sin(c)).multiplyScalar(Math.pow(i,.75))),i+=r,c+=o;return n}setSize(t,a){this.firstFrame(),this.width=Math.floor(t),this.height=Math.floor(a);const o=this.configuration.halfRes?Math.floor(this.width/2):this.width,s=this.configuration.halfRes?Math.floor(this.height/2):this.height;this.writeTargetInternal.setSize(o,s),this.readTargetInternal.setSize(o,s),this.accumulationRenderTarget.setSize(o,s),this.configuration.halfRes&&this.depthDownsampleTarget.setSize(o,s),this.configuration.transparencyAware&&(this.transparencyRenderTargetDWFalse.setSize(this.width,this.height),this.transparencyRenderTargetDWTrue.setSize(this.width,this.height)),this.outputTargetInternal.setSize(this.width,this.height)}setDepthTexture(t){this.depthTexture=t}firstFrame(){this.needsFrame=!0}render(t,a,o){const s=t.xr.enabled;t.xr.enabled=!1;const n=t.capabilities.reversedDepthBuffer===!0||t.capabilities.reverseDepthBuffer===!0?ct.Reverse:t.capabilities.logarithmicDepthBuffer?ct.Log:ct.Default;this.configuration.depthBufferType!==n&&(this.configuration.depthBufferType=n,this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureDenoisePass(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configureEffectCompositer(this.configuration.depthBufferType,this.camera.isOrthographicCamera),this.configuration.halfRes&&this.configureDepthDownsample());const i=t.extensions.has("EXT_color_buffer_float");this.depthMipsSupported!==i&&(this.depthMipsSupported=i,this.configureAOPass(this.configuration.depthBufferType,this.camera.isOrthographicCamera)),this.detectTransparency(),(a.texture.type!==this.outputTargetInternal.texture.type||a.texture.format!==this.outputTargetInternal.texture.format)&&(this.outputTargetInternal.texture.type=a.texture.type,this.outputTargetInternal.texture.format=a.texture.format,this.outputTargetInternal.texture.needsUpdate=!0),this.camera.updateMatrixWorld(),this.lastViewMatrix.equals(this.camera.matrixWorldInverse)&&this.lastProjectionMatrix.equals(this.camera.projectionMatrix)&&this.configuration.accumulate&&!this.needsFrame?this.frame++:(this.configuration.accumulate&&(t.setRenderTarget(this.accumulationRenderTarget),t.clear(!0,!0,!0)),this.frame=0,this.needsFrame=!1),this.lastViewMatrix.copy(this.camera.matrixWorldInverse),this.lastProjectionMatrix.copy(this.camera.projectionMatrix);let c,l,f;this.debugMode&&(c=t.getContext(),l=c.getExtension("EXT_disjoint_timer_query_webgl2"),l===null&&(console.error("EXT_disjoint_timer_query_webgl2 not available, disabling debug mode."),this.debugMode=!1)),this.debugMode&&(f=c.createQuery(),c.beginQuery(l.TIME_ELAPSED_EXT,f)),this.configuration.transparencyAware&&this.renderTransparency(t),this._r.set(this.width,this.height);let d=this.configuration.aoRadius;if(this.configuration.halfRes&&this.configuration.screenSpaceRadius&&(d*=.5),this.frame<1024/this.configuration.aoSamples){if(this.configuration.halfRes&&(t.setRenderTarget(this.depthDownsampleTarget),this.depthDownsampleQuad.material.uniforms.sceneDepth.value=this.depthTexture,this.depthDownsampleQuad.material.uniforms.resolution.value=this._r,this.depthDownsampleQuad.material.uniforms.near.value=this.camera.near,this.depthDownsampleQuad.material.uniforms.far.value=this.camera.far,this.depthDownsampleQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.depthDownsampleQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.depthDownsampleQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.depthDownsampleQuad.material.uniforms.logDepth.value=this.configuration.depthBufferType===ct.Log,this.depthDownsampleQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.depthDownsampleQuad.render(t)),this.depthMipsSupported){const u=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,p=this.configuration.halfRes?Math.floor(this._r.x/2):this._r.x,g=this.configuration.halfRes?Math.floor(this._r.y/2):this._r.y;this.depthMipAtlas.update(t,u,p,g),this.effectShaderQuad.material.uniforms.depthMipAtlas.value=this.depthMipAtlas.target.texture,this.effectShaderQuad.material.uniforms.depthMipLevels.value=this.depthMipAtlas.levels}this.effectShaderQuad.material.uniforms.sceneDiffuse.value=a.texture,this.effectShaderQuad.material.uniforms.sceneDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.effectShaderQuad.material.uniforms.sceneNormal.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[1]:null,this.effectShaderQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.effectShaderQuad.material.uniforms.viewMat.value=this.camera.matrixWorldInverse,this.effectShaderQuad.material.uniforms.projViewMat.value=this.camera.projectionMatrix.clone().multiply(this.camera.matrixWorldInverse.clone()),this.effectShaderQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.effectShaderQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.effectShaderQuad.material.uniforms.cameraPos.value=this.camera.getWorldPosition(new V),this.effectShaderQuad.material.uniforms.biasAdjustment.value=new ee(this.configuration.biasOffset,this.configuration.biasMultiplier),this.effectShaderQuad.material.uniforms.resolution.value=this.configuration.halfRes?this._r.clone().multiplyScalar(.5).floor():this._r,this.effectShaderQuad.material.uniforms.time.value=performance.now()/1e3,this.effectShaderQuad.material.uniforms.samples.value=this.samples,this.effectShaderQuad.material.uniforms.bluenoise.value=this.bluenoise,this.effectShaderQuad.material.uniforms.radius.value=d,this.effectShaderQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.effectShaderQuad.material.uniforms.near.value=this.camera.near,this.effectShaderQuad.material.uniforms.far.value=this.camera.far,this.effectShaderQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.effectShaderQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,this.effectShaderQuad.material.uniforms.frame.value=this.frame,t.setRenderTarget(this.writeTargetInternal),this.effectShaderQuad.render(t);const h=this.shouldUseNeuralDenoise();for(let u=0;u<this.configuration.denoiseIterations;u++)[this.writeTargetInternal,this.readTargetInternal]=[this.readTargetInternal,this.writeTargetInternal],this.poissonBlurQuad.material=h&&u===1?this.neuralDenoiseMaterial:this.standardDenoiseMaterial,this.poissonBlurQuad.material.uniforms.tDiffuse.value=this.readTargetInternal.texture,this.poissonBlurQuad.material.uniforms.sceneDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.poissonBlurQuad.material.uniforms.projMat.value=this.camera.projectionMatrix,this.poissonBlurQuad.material.uniforms.viewMat.value=this.camera.matrixWorldInverse,this.poissonBlurQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.poissonBlurQuad.material.uniforms.viewMatrixInv.value=this.camera.matrixWorld,this.poissonBlurQuad.material.uniforms.cameraPos.value=this.camera.getWorldPosition(new V),this.poissonBlurQuad.material.uniforms.resolution.value=this.configuration.halfRes?this._r.clone().multiplyScalar(.5).floor():this._r,this.poissonBlurQuad.material.uniforms.time.value=performance.now()/1e3,this.poissonBlurQuad.material.uniforms.blueNoise.value=this.bluenoise,this.poissonBlurQuad.material.uniforms.radius.value=this.configuration.denoiseRadius*(this.configuration.halfRes&&!h?.5:1),this.poissonBlurQuad.material.uniforms.worldRadius.value=d,this.poissonBlurQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.poissonBlurQuad.material.uniforms.index.value=u,this.poissonBlurQuad.material.uniforms.poissonDisk.value=this.samplesDenoise,this.poissonBlurQuad.material.uniforms.near.value=this.camera.near,this.poissonBlurQuad.material.uniforms.far.value=this.camera.far,this.poissonBlurQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,t.setRenderTarget(this.writeTargetInternal),this.poissonBlurQuad.render(t);if(this.configuration.accumulate){t.setRenderTarget(this.accumulationRenderTarget);const u=t.autoClear;t.autoClear=!1,this.accumulationQuad.material.uniforms.tDiffuse.value=this.writeTargetInternal.texture,this.accumulationQuad.material.uniforms.frame.value=this.frame,this.accumulationQuad.render(t),t.autoClear=u}}this.effectCompositerQuad.material=this.neuralCompositerMaterial&&this.shouldUseNeuralDenoise()?this.neuralCompositerMaterial:this.standardCompositerMaterial,this.configuration.transparencyAware&&(this.effectCompositerQuad.material.uniforms.transparencyDWFalse.value=this.transparencyRenderTargetDWFalse.texture,this.effectCompositerQuad.material.uniforms.transparencyDWTrue.value=this.transparencyRenderTargetDWTrue.texture,this.effectCompositerQuad.material.uniforms.transparencyDWTrueDepth.value=this.transparencyRenderTargetDWTrue.depthTexture,this.effectCompositerQuad.material.uniforms.transparencyAware.value=!0),this.effectCompositerQuad.material.uniforms.sceneDiffuse.value=a.texture,this.effectCompositerQuad.material.uniforms.sceneDepth.value=this.depthTexture,this.effectCompositerQuad.material.uniforms.aoTones.value=this.configuration.aoTones,this.effectCompositerQuad.material.uniforms.near.value=this.camera.near,this.effectCompositerQuad.material.uniforms.far.value=this.camera.far,this.effectCompositerQuad.material.uniforms.projectionMatrixInv.value=this.camera.projectionMatrixInverse,this.effectCompositerQuad.material.uniforms.ortho.value=this.camera.isOrthographicCamera,this.effectCompositerQuad.material.uniforms.downsampledDepth.value=this.configuration.halfRes?this.depthDownsampleTarget.textures[0]:this.depthTexture,this.effectCompositerQuad.material.uniforms.resolution.value=this._r,this.effectCompositerQuad.material.uniforms.blueNoise.value=this.bluenoise,this.effectCompositerQuad.material.uniforms.intensity.value=this.configuration.intensity,this.effectCompositerQuad.material.uniforms.renderMode.value=this.configuration.renderMode,this.effectCompositerQuad.material.uniforms.screenSpaceRadius.value=this.configuration.screenSpaceRadius,this.effectCompositerQuad.material.uniforms.radius.value=d,this.effectCompositerQuad.material.uniforms.distanceFalloff.value=this.configuration.distanceFalloff,this.effectCompositerQuad.material.uniforms.gammaCorrection.value=this.autosetGamma?this.renderToScreen:this.configuration.gammaCorrection,this.effectCompositerQuad.material.uniforms.tDiffuse.value=this.configuration.accumulate?this.accumulationRenderTarget.texture:this.writeTargetInternal.texture,this.effectCompositerQuad.material.uniforms.color.value=this._c.copy(this.configuration.color).convertSRGBToLinear(),this.effectCompositerQuad.material.uniforms.colorMultiply.value=this.configuration.colorMultiply,this.effectCompositerQuad.material.uniforms.fog.value=!!this.scene.fog,this.scene.fog&&(this.scene.fog.isFog?(this.effectCompositerQuad.material.uniforms.fogExp.value=!1,this.effectCompositerQuad.material.uniforms.fogNear.value=this.scene.fog.near,this.effectCompositerQuad.material.uniforms.fogFar.value=this.scene.fog.far):this.scene.fog.isFogExp2?(this.effectCompositerQuad.material.uniforms.fogExp.value=!0,this.effectCompositerQuad.material.uniforms.fogDensity.value=this.scene.fog.density):console.error(`Unsupported fog type ${this.scene.fog.constructor.name} in SSAOPass.`)),t.setRenderTarget(this.outputTargetInternal),this.effectCompositerQuad.render(t),t.setRenderTarget(this.renderToScreen?null:o),this.copyQuad.material.uniforms.tDiffuse.value=this.outputTargetInternal.texture,this.copyQuad.render(t),this.debugMode&&(c.endQuery(l.TIME_ELAPSED_EXT),rc(f,c,this)),t.xr.enabled=s}enableDebugMode(){this.debugMode=!0}disableDebugMode(){this.debugMode=!1}setDisplayMode(t){this.configuration.renderMode=["Combined","AO","No AO","Split","Split AO"].indexOf(t)}setQualityMode(t){t==="Performance"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=8,this.configuration.denoiseSamples=4,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="Low"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=16,this.configuration.denoiseSamples=4,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="Medium"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=16,this.configuration.denoiseSamples=8,this.configuration.denoiseRadius=12,this.configuration.denoiseIterations=2):t==="High"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=64,this.configuration.denoiseSamples=8,this.configuration.denoiseRadius=6,this.configuration.denoiseIterations=2):t==="Ultra"?(this.configuration.neuralDenoise=!1,this.configuration.aoSamples=64,this.configuration.denoiseSamples=16,this.configuration.denoiseRadius=6,this.configuration.denoiseIterations=2):["Neural-Performance","Neural-Low","Neural-Medium","Neural-High"].includes(t)&&(this.configuration.neuralDenoise=!0,[this.configuration.aoSamples,this.configuration.denoiseSamples]={"Neural-Performance":[8,4],"Neural-Low":[16,4],"Neural-Medium":[16,8],"Neural-High":[16,16]}[t])}}const ct={Default:1,Log:2,Reverse:3},mp=`
uniform vec4 sunScreen;
uniform vec3 sunTint;
void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outputColor){
  outputColor=vec4(0.);
  if(sunScreen.w<=0. || depth>=1.) return;
  vec2 delta=sunScreen.xy-uv;
  float r=length(delta*vec2(aspect,1.))*sunScreen.z;
  if (r>.54) return;
  // Stagger the samples across adjacent pixels so a branch cannot
  // generate a stack of identical silhouettes.
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  float lit=0.;
  for(int i=0;i<14;i++){
    float t=(float(i)+jitter)/14.;
    vec2 at=uv+delta*t;
    lit+=step(.9999999,readDepth(at))*(.45+1.1*t);
  }
  float falloff=(1.-smoothstep(.08,.54,r))/(1.+66.*r*r);
  float reach=smoothstep(.93,.998,depth);
  outputColor=vec4(sunTint*(sunScreen.w*falloff*lit*reach/14.),1.);
}`,On=(e,t,a)=>{const o=Math.min(1,Math.max(0,(a-e)/(t-e)));return o*o*(3-2*o)};function xp(e,t,a,o,s){if(o.w=0,!t||t.y<=0||t.y>.57||a>=1||(s.copy(t).transformDirection(e.matrixWorldInverse),s.z>=0))return;const r=e.projectionMatrix.elements,n=.5-.5*s.x*r[0]/s.z,i=.5-.5*s.y*r[5]/s.z,l=On(0,.09,Math.min(n,i,1-n,1-i))*On(0,.06,t.y)*(1-On(.18,.57,t.y))*(1-a);o.set(n,i,2/r[5],l),s.set(.29,.113+.24*t.y,.035+.23*t.y)}function bp(e,t){const a=new ve(0,0,0,0),o=new V,s=new dn("SunScatter",mp,{attributes:ba.DEPTH,blendFunction:ne.ADD,uniforms:new Map([["sunScreen",new J(a)],["sunTint",new J(o)]])});return s.update=()=>{const r=t();xp(e,r?.sun,r?.cloudCover??1,a,o)},s}const pl=.92,Un={default:105e-6,desert:4e-5,highdesert:4e-5,mountain:45e-6,california:8e-5,northwest:8e-5,plains:8e-5,southeast:12e-5,florida:11e-5};function wp(e,t,a){const o=s=>{if(!(!s?.isTexture||s.isRenderTargetTexture||s.isDepthTexture||a.has(s)||!s.source?.data)){a.add(s);try{e.initTexture(s)}catch{}}};t.traverse(s=>{for(const r of[s.material??[]].flat()){for(const n of Object.values(r))n?.isTexture&&o(n);for(const n of Object.values(e.properties.get(r).uniforms??{}))n?.value?.isTexture&&o(n.value)}})}function jg(e,t,a){const o=new Vc({canvas:e,antialias:a.antialias,powerPreference:"high-performance"});o.setPixelRatio(Math.min(devicePixelRatio,a.ratio)),o.outputColorSpace=_e,e.style.background="#000",o.toneMapping=a.post?pi:jc,o.toneMappingExposure=pl,o.shadowMap.enabled=!0,o.shadowMap.type=qc,o.info.autoReset=!1;const s=new _a;s.matrixAutoUpdate=!1,s.fog=new Yc("#ffffff",Un.default),s.fog.color.getRGB=function(h){return h.r=this.r,h.g=this.g,h.b=this.b,h};const r=new mi(t.fov,1,.22,16e3);r.rotation.order="YXZ";const n={type:"viewdrawn",camera:r,secondary:!1};s.onBeforeRender=(h,u,p)=>{(p!==r||p.isArrayCamera)&&(n.secondary=!0)};let i=null,c=null,l=null;const f=new WeakSet;if(a.post){i=new M3(o,{frameBufferType:va,multisampling:4}),i.addPass(new y4(s,r)),c=new vp(s,r,1,1),Object.assign(c.configuration,{aoRadius:2.2,distanceFalloff:.6,intensity:2.1,halfRes:!0,depthAwareUpsampling:!0,gammaCorrection:!1,screenSpaceRadius:!1}),c.setQualityMode("Medium"),i.addPass(c);const h=new w4({blendFunction:ne.ADD,luminanceThreshold:1.08,luminanceSmoothing:.42,intensity:.14,levels:4,radius:.55});i.addPass(new il(r,bp(r,()=>l),h,new F4({mode:St.ACES_FILMIC}),new k4({preset:jo.MEDIUM})))}function d(){const h=innerWidth,u=innerHeight;o.setSize(h,u,!1),i?.setSize(h,u,!1),r.aspect=h/u,r.updateProjectionMatrix()}return addEventListener("resize",d),d(),{renderer:o,scene:s,camera:r,light(h){l=h,s.environmentIntensity=.8,h.probe.intensity=.86*h.ambient,o.toneMappingExposure=pl*h.exposure},air({biome:h}){s.fog.density=Un[h]??Un.default},addEffect(h){if(!i||!h)return null;const u=new il(r,h);return i.addPass(u,i.passes.length-1),u},apply(h,u){h==="fov"&&(r.fov=u,r.updateProjectionMatrix())},warm(){const h=o.getRenderTarget();i&&o.setRenderTarget(i.inputBuffer);const u=o.compileAsync(s,r);return o.setRenderTarget(h),u.then(p=>(wp(o,s,f),p))},compileOnly(h,u,p){const g=o.getRenderTarget();i&&o.setRenderTarget(i.inputBuffer);try{return o.compile(h,u,p)}finally{o.setRenderTarget(g)}},render(){o.info.reset(),i?i.render():o.render(s,r),s.dispatchEvent(n),n.secondary=!1}}}const li=new Set,ci=new Set,ts=[],Xs=[],nc=new WeakMap,as=[],ic=e=>{const t=nc.get(e);return t&&t[0]===e.material&&t[1]===e.geometry&&t[2]===e.instanceColor},lc=e=>nc.set(e,[e.material,e.geometry,e.instanceColor]);let Lt=null,gl=0,mo=null,vl=null,Uo=null,ml=0;const Pa={queued:0,compiled:0,skipped:0,shadows:0,asked:0,ms:0,askMs:0},cc=e=>typeof location>"u"||new URLSearchParams(location.search).get(e)!=="0",yp=cc("read"),Ap=cc("shade");function Mp(e,t){const a=e.geometry,o=Object.keys(a.attributes).sort().map(s=>s+a.attributes[s].itemSize+(a.attributes[s].normalized?"n":"")).join();return[t.type,t.customProgramCacheKey?.(),JSON.stringify(t.defines??{}),t.side,t.transparent,t.vertexColors,t.alphaTest>0,t.alphaToCoverage,t.forceSinglePass,t.flatShading,!!t.map,!!t.normalMap,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.isBatchedMesh,!!e.morphTargetInfluences,e.receiveShadow,o].join("|")}const fc={[Ns]:vo,[vo]:Ns,[He]:He},Sp=new an,dc=e=>e.displacementMap&&e.displacementScale!==0||e.alphaMap&&e.alphaTest>0||e.map&&e.alphaTest>0||e.alphaToCoverage===!0,xl=["side","alphaMap","alphaTest","map","displacementMap","displacementScale","displacementBias"],bl=new Map;function Dp(e,t){const a=e.customDepthMaterial;return[a?a.uuid+"|"+(a.customProgramCacheKey?.()??""):dc(t)?"own":"plain",t.shadowSide??fc[t.side],t.alphaToCoverage?!0:t.alphaTest>0,!!t.map&&(t.alphaTest>0||t.alphaToCoverage),!!t.alphaMap,!!t.displacementMap,e.isInstancedMesh,!!e.instanceColor,e.isSkinnedMesh,e.isBatchedMesh,!!e.morphTargetInfluences].join("|")}function Cp(e){const{view:t,scene:a,camera:o}=Lt,s=t.renderer,r=s.getRenderTarget(),n=a.fog;vl??=new Ie(1,1),s.setRenderTarget(vl),a.fog=null;try{for(const[i,c]of e){const l=i.customDepthMaterial??(dc(c)?bl.get(c)??bl.set(c,new an).get(c):Sp),f=xl.map(h=>l[h]);Object.assign(l,{side:c.shadowSide??fc[c.side],alphaMap:c.alphaMap,alphaTest:c.alphaToCoverage?.5:c.alphaTest,map:c.map,displacementMap:c.displacementMap,displacementScale:c.displacementScale,displacementBias:c.displacementBias});const d=Object.assign(Object.create(Object.getPrototypeOf(i)),i,{material:l});try{s.compile({traverse(h){h(d)},traverseVisible(){}},o,a)}finally{xl.forEach((h,u)=>{l[h]=f[u]})}Pa.shadows++}}finally{s.setRenderTarget(r),a.fog=n}}function Tp(){if(!as.length||!mo)return;const e=Lt.view.renderer.getContext(),t=e.getSyncParameter(mo,e.SYNC_STATUS)===e.SIGNALED;if(e.deleteSync(mo),mo=null,!t)return;const a=performance.now(),o=[];for(const s of as.splice(0))if(s.program)s.isReady()?(s.getUniforms(),s.getAttributes(),Pa.asked++):o.push(s);else continue;as.push(...o),Pa.askMs+=performance.now()-a}function qg(e,t,a,o=null){if(Lt?.scene===t){Lt.camera=a;return}Lt={view:e,scene:t,camera:a,calm:o};const s=e.renderer.getContext(),r=t.onAfterRender;t.onAfterRender=function(...n){r.apply(this,n),as.length&&(mo&&s.deleteSync(mo),mo=s.fenceSync(s.SYNC_GPU_COMMANDS_COMPLETE,0),s.flush())}}function Ep(e,t=!0,a=!1){for(const o of e)o.traverse?.(s=>{(!t||!ic(s))&&(s.isMesh||s.isPoints||s.isLine)&&s.geometry?.attributes?.position&&(lc(s),(a?Xs:ts).push(s),Pa.queued++)})}Ep.hurry=()=>{ts.push(...Xs.splice(0))};function Yg(e=performance.now()){if(!Lt)return;if(Tp(),e-gl>1e3){gl=e;const c=performance.now(),l=[];Lt.scene.traverse(f=>{!ic(f)&&(f.isMesh||f.isPoints||f.isLine)&&(l.push(f),lc(f))}),ts.push(...l),Pa.ms+=performance.now()-c}let t=ts,a=!1;if(!ts.length){if(!Xs.length||Lt.calm&&!Lt.calm())return;if(Uo)if(!Uo.p.program||Uo.p.isReady())ml=e+(e-Uo.t0)*.5,Uo=null;else return;if(e<ml)return;t=Xs,a=!0}const o=performance.now(),s=[],r=[];for(;t.length&&performance.now()-o<1.5&&!(a&&(s.length||r.length));){const c=a?t.shift():t.pop();if(!(!c.parent||!c.geometry?.attributes?.position))for(const l of[c.material].flat()){if(!l)continue;const f=Mp(c,l);if(li.has(f)?Pa.skipped++:(li.add(f),s.push(c),Pa.compiled++),Ap&&c.castShadow&&l.visible!==!1){const d=Dp(c,l);ci.has(d)||(ci.add(d),r.push([c,l]))}}}const n=Lt.view.renderer.info.programs,i=n.length;s.length&&Lt.view.compileOnly({traverse(c){s.forEach(c)},traverseVisible(){}},Lt.camera,Lt.scene),r.length&&Cp(r),yp&&n.length>i&&as.push(...n.slice(i)),a&&n.length>i&&(Uo={p:n[n.length-1],t0:e}),Pa.ms+=performance.now()-o}const Kg=()=>({...Pa,waiting:ts.length,slow:Xs.length,kinds:li.size,shadeKinds:ci.size,unread:as.length}),Bp=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];function Rp(e,t,a){const o=new Ie(6,1,{type:Fa,minFilter:rt,magFilter:rt,depthBuffer:!1}),s=new _a,r=new ss(0,6,1,0,-1,1),n=new ze,i=[],c=[],l=[];Bp.forEach((p,g)=>{i.push(g,0,0,g+1,0,0,g+1,1,0,g,1,0);for(let v=0;v<4;v++)c.push(...p);l.push(g*4,g*4+1,g*4+2,g*4,g*4+2,g*4+3)}),n.setAttribute("position",new be(i,3)),n.setAttribute("normal",new be(c,3)),n.setIndex(l);const f=new bt({color:16777215});s.environment=t.environment,s.environmentIntensity=t.environmentIntensity??1,s.environmentRotation.copy(t.environmentRotation);const d=new $e(n,f);d.frustumCulled=!1,s.add(d);const h=[e.getRenderTarget(),e.toneMapping,e.shadowMap.autoUpdate],u=new Float32Array(24);e.toneMapping=pi,e.shadowMap.autoUpdate=!1,e.setRenderTarget(o),e.render(s,r),e.readRenderTargetPixels(o,0,0,6,1,u),e.setRenderTarget(h[0]),e.toneMapping=h[1],e.shadowMap.autoUpdate=h[2];for(let p=0;p<6;p++)a.uSky.value[p].set(u[p*4],u[p*4+1],u[p*4+2]).multiplyScalar(Math.PI);return o.dispose(),n.dispose(),f.dispose(),a.uSky.value}const kp="veg:far",wl=.45,Hn=96,yl=["position","normal","uv","vegData","vegRoot","vegRank"],Ip=`
varying vec3 vBurnAt;
uniform vec2 uBurn;
float burnHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float burnNoise(vec3 p) {
  vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  float a=mix(mix(burnHash(i),burnHash(i+vec3(1.,0.,0.)),f.x),mix(burnHash(i+vec3(0.,1.,0.)),burnHash(i+vec3(1.,1.,0.)),f.x),f.y);
  float b=mix(mix(burnHash(i+vec3(0.,0.,1.)),burnHash(i+vec3(1.,0.,1.)),f.x),mix(burnHash(i+vec3(0.,1.,1.)),burnHash(i+1.),f.x),f.y);
  return mix(a,b,f.z);
}
`;function Pp(e,t){const a=e.onBeforeCompile,o=e.customProgramCacheKey;return e.onBeforeCompile=(s,r)=>{a(s,r),s.uniforms.uBurn=t,s.vertexShader=s.vertexShader.replace("attribute vec4 vegData;",`attribute vec4 vegData;
varying vec3 vBurnAt;`).replace("vLeaf=vec4(iTint",`vBurnAt=vec3(position.x*iScale.x,position.y/uSize.x,position.z*iScale.z);
vLeaf=vec4(iTint`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
`+Ip).replace("vegLeaf=vLeaf.a*(1.-vegTwig);",`vegLeaf=vLeaf.a*(1.-vegTwig);
float burnN=burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*1.15)*.6+burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*4.3)*.4;
float burnFront=uBurn.x*1.75-.12-vBurnAt.y*.55;
float burnGap=burnN*.85+.08-burnFront;
if (vegLeaf>.5 && burnGap<0. && burnN<.93) discard;
float burnEdge=vegLeaf*smoothstep(.16,.0,burnGap)*step(.001,uBurn.x);`).replace("vegThrough=diffuseColor.rgb",`diffuseColor.rgb=vegLeaf>.5?mix(mix(diffuseColor.rgb,vec3(.2,.12,.045)*(.7+.6*burnN),smoothstep(1.05,.5,burnGap)*step(.001,uBurn.x)),vec3(.03,.02,.012),smoothstep(.42,.06,burnGap)*step(.001,uBurn.x)):mix(diffuseColor.rgb,vec3(.016,.0145,.0135)*(.6+.9*burnN),.94*smoothstep(0.,.5,uBurn.x*1.5-vBurnAt.y*.3+(burnN-.5)*.35));
vegThrough=diffuseColor.rgb`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(1.2,.26,.03)*(burnEdge*burnEdge*.75+(1.-vegLeaf)*smoothstep(.64,.82,burnN)*smoothstep(.2,.7,uBurn.x)*.16)*uBurn.y;`)},e.customProgramCacheKey=()=>o()+"|burn",e}function zp(e){const t=/^t:(-?\d+),(-?\d+)$/.exec(e);return t?[t[1]/20,t[2]/20]:null}class Lp{constructor(t){if(this.lod=t,this.gone=[],this.materials=new Map,this.stumps=null,t.prototypes?.forms&&t.group)for(const a of this.warmers())t.group.add(a)}find(t,a,o=wl,s="tree"){let r=null,n=o;for(const i of this.lod.cells)if(!(i.kind.form.group!==s||Math.hypot(i.x-t,i.z-a)>i.r+o))for(let c=0,l=0;c<i.count;c++,l+=ie){if(!i.data[l+5])continue;const f=Math.hypot(i.data[l]-t,i.data[l+2]-a);f<n&&(n=f,r={cell:i,o:l,row:i.data.slice(l,l+ie)})}return r}erase({cell:t,o:a,row:o}){for(let s=4;s<7;s++)t.data[a+s]=0;for(const s of this.lod.tiles.get(t.tile)?.meshes??[]){const r=s.geometry.getAttribute("iPlace")?.data;if(!r)continue;const n=r.array;for(let i=0;i<n.length;i+=ie)if(Math.abs(n[i]-o[0])<.01&&Math.abs(n[i+2]-o[2])<.01){for(let c=4;c<7;c++)n[i+c]=0;r.addUpdateRange(i,ie),r.needsUpdate=!0}}this.gone.push([o[0],o[2]])}isGone(t,a){return this.gone.some(([o,s])=>Math.abs(o-t)<.05&&Math.abs(s-a)<.05)}takeShrub(t,a,o=wl){const s=this.find(t,a,o,"shrub");if(!s)return null;const[r,n]=ma[s.cell.kind.form.name]??[1,.5];return this.erase(s),{name:s.cell.kind.form.name,row:s.row,height:r*s.row[5],radius:n*(s.row[4]+s.row[6])/2}}shrubs(t,a,o){const s=[];for(const r of this.lod.cells){if(r.kind.form.group!=="shrub"||Math.hypot(r.x-t,r.z-a)>r.r+o)continue;const[n,i]=ma[r.kind.form.name]??[1,.5];for(let c=0,l=0;c<r.count;c++,l+=ie)r.data[l+5]&&Math.hypot(r.data[l]-t,r.data[l+2]-a)<o&&s.push({name:r.kind.form.name,x:r.data[l],y:r.data[l+1],z:r.data[l+2],height:n*r.data[l+5],radius:i*(r.data[l+4]+r.data[l+6])/2,tint:[r.data[l+8],r.data[l+9],r.data[l+10]]})}return s}object(t,a,{burn:o=null,far:s=!1}={}){const r=s&&t.tiers.find(h=>h.name==="far")||t.tiers[0],n=new Mo,i=a.slice();i[0]=i[1]=i[2]=0;for(const h of yl)n.setAttribute(h,r.geometry.getAttribute(h));n.setIndex(r.geometry.index);const c=new bi(i,ie,1);if(n.setAttribute("iPlace",new za(c,4,0)),n.setAttribute("iScale",new za(c,4,4)),n.setAttribute("iTint",new za(c,4,8)),n.instanceCount=1,!this.materials.has(t.name)){const{textures:h,uniforms:u}=this.lod.prototypes;this.materials.set(t.name,Xn({textures:h,uniforms:u,size:new ee(t.height,t.reference),range:new ve(0,0,0,0),wind:!1,gain:Vr(t.name,"near")}))}let l=this.materials.get(t.name);if(o){const{textures:h,uniforms:u}=this.lod.prototypes;l=Pp(Xn({textures:h,uniforms:u,size:new ee(t.height,t.reference),range:new ve(0,0,0,0),wind:!1,gain:Vr(t.name,"near")}),o)}const f=new $e(n,l),d=new Xa;return f.frustumCulled=!1,f.receiveShadow=!0,d.position.set(a[0],a[1],a[2]),d.add(f),d.userData.dispose=()=>{for(const h of yl)n.deleteAttribute(h);n.setIndex(null),n.dispose(),d.removeFromParent(),o&&l.dispose()},d}warmers(){this.stumpMesh();const t=Object.values(this.lod.prototypes.forms).find(s=>s.tiers?.[0]?.geometry&&ma[s.name]);if(!t)return[];const a=new Float32Array(ie);a[4]=a[5]=a[6]=1e-4;const o=this.object(t,a,{burn:{value:new ee(0,0)}});return o.visible=!1,[o]}stumpMesh(){if(!this.stumps){const t=new mt(1,1.5,1,11,1,!0).toNonIndexed(),a=new Ao(1,11).rotateX(-Math.PI/2).translate(0,.5,0).toNonIndexed(),o=(c,l)=>{const f=new Float32Array(t.getAttribute(c).array.length+a.getAttribute(c).array.length);return f.set(t.getAttribute(c).array),f.set(a.getAttribute(c).array,t.getAttribute(c).array.length),new pe(f,l)},s=new ze,r=t.getAttribute("position").count,n=r+a.getAttribute("position").count,i=new Float32Array(n*3);for(let c=0;c<n;c++)i.set(c<r?[.11,.09,.07]:[.46,.34,.2],c*3);s.setAttribute("position",o("position",3)),s.setAttribute("normal",o("normal",3)),s.setAttribute("color",new pe(i,3)),t.dispose(),a.dispose(),this.stumps=new di(s,new bt({vertexColors:!0,side:He}),Hn),Object.assign(this.stumps,{count:0,visible:!1,frustumCulled:!1,castShadow:!0,receiveShadow:!0,name:"veg:stumps"}),this.lod.group.add(this.stumps),this.next=0}return this.stumps}stump(t,a,o){this.stumpMesh();const s=new xe().makeScale(a,o,a);s.setPosition(t[0],t[1]+o*.5-.06,t[2]),this.stumps.setMatrixAt(this.next%Hn,s),this.next++,this.stumps.count=Math.min(Hn,this.next),this.stumps.visible=!0,this.stumps.instanceMatrix.needsUpdate=!0}fell(t,a,{stump:o=!0,object:s=!0,reach:r=1,burn:n=null,far:i=!1}={}){const c=this.find(t,a,r);if(!c)return null;const{row:l,cell:{kind:{form:f}}}=c,[d,h]=ma[f.name],u=d*l[5],p=h*(l[4]+l[6])/2,g=Math.max(.07,Math.min(.75,u*.0155*(.6+.2*(l[4]+l[6])))),v=Math.min(.55,.22+g*.7);this.erase(c),o&&this.stump(l,g*1.05,v);const m=new xe().compose(new V(l[0],l[1],l[2]),new on().setFromAxisAngle(new V(0,1,0),l[3]),new V(l[4],l[5],l[6]));return{species:f.name,form:f.name,height:u,radius:p,trunk:g,matrix:m,tint:[l[8],l[9],l[10]],object:s?this.object(f,l,{burn:n,far:i}):null,row:l}}dispose(){for(const t of this.materials.values())t.dispose();this.stumps?.dispose(),this.stumps?.geometry.dispose(),this.stumps?.material.dispose()}}const Al=32,Ml=24,Gn=70,hc=["position","normal","uv","vegData","vegRoot","vegRank"];function fi(e){for(const t of hc)e.deleteAttribute(t);e.setIndex(null),e.dispose()}class Sl{constructor(t,a,o,{shadow:s=null,prepass:r=null,name:n=""}={}){this.base=a,this.count=0,this.mesh=new $e(new Mo,o),Object.assign(this.mesh,{frustumCulled:!1,matrixAutoUpdate:!1,visible:!1,name:n,castShadow:!!s,receiveShadow:!s,renderOrder:2}),r&&(this.first=new $e(this.mesh.geometry,r),Object.assign(this.first,{frustumCulled:!1,matrixAutoUpdate:!1,visible:!1,name:n+":depth",renderOrder:1}),t.add(this.first)),this.allocate(128),s&&(this.mesh.customDepthMaterial=s,this.mesh.onBeforeShadow=()=>{this.mesh.geometry.instanceCount=this.count},this.mesh.onBeforeRender=()=>{this.mesh.geometry.instanceCount=0}),t.add(this.mesh)}allocate(t){const a=this.data,o=new Mo;this.capacity=t,this.data=new Float32Array(t*ie),a&&this.data.set(a);for(const s of hc)o.setAttribute(s,this.base.getAttribute(s));o.setIndex(this.base.index),this.buffer=new bi(this.data,ie,1),this.buffer.setUsage(sn),this.buffer.onUpload(function(){this.clearUpdateRanges()}),this.firstDirty=1/0,this.endDirty=0,o.setAttribute("iPlace",new za(this.buffer,4,0)),o.setAttribute("iScale",new za(this.buffer,4,4)),o.setAttribute("iTint",new za(this.buffer,4,8)),o.instanceCount=0,fi(this.mesh.geometry),this.mesh.geometry=o,this.first&&(this.first.geometry=o)}push(t,a){this.count===this.capacity&&this.allocate(this.capacity*2);const o=this.data,s=this.count++*ie;let r=0;for(;r<ie&&o[s+r]===t[a+r];)r++;if(r!==ie)for(s<this.firstDirty&&(this.firstDirty=s),this.endDirty=s+ie;r<ie;r++)o[s+r]=t[a+r]}flush(t){const a=this.mesh.geometry;if(this.mesh.visible=this.count>0,this.first&&(this.first.visible=this.mesh.visible),a.instanceCount=t?this.count:0,!this.endDirty)return;const o=this.buffer.updateRanges[0];if(o){const s=Math.max(this.endDirty,o.start+o.count);o.start=Math.min(this.firstDirty,o.start),o.count=s-o.start}else this.buffer.addUpdateRange(this.firstDirty,this.endDirty-this.firstDirty);this.buffer.needsUpdate=!0,this.firstDirty=1/0,this.endDirty=0}}class Xg{constructor({scene:t,prototypes:a,shadows:o=!0,early:s=!1,farShadow:r=!0}){this.prototypes=a,this.scene=t,this.shadows=o,this.farShadow=r,this.environment=null,this.group=new Xa,this.group.name="vegetation",this.group.matrixAutoUpdate=!1,t.add(this.group),this.tiles=new Map,this.arriving=new Map,this.cells=[],this.frustum=new gi,this.matrix=new xe,this.sphere=new wo,this.buckets=Array.from({length:Ml},()=>[]),this.setImpostorEarly(s),this.kinds={};for(const n of Object.values(a.forms)){const i=n.tiers.at(-1);this.kinds[n.name]={form:n,reach:i.range.w,pools:n.tiers.map(c=>new Sl(this.group,c.geometry,c.material,{prepass:c.prepass,name:`veg:${n.name}:${c.name}`})),shadow:o&&n.shadow?new Sl(this.group,n.shadow.geometry,i.material,{shadow:n.shadow.depth,name:`veg:${n.name}:shadow`}):null}}this.quad=new qt(1,1),this.stats={cells:0,instances:0,ms:0},this.felling=new Lp(this)}addTile(t,a){this.removeTile(t);const o=new Map,s=[],r=[];for(const{kind:c,count:l,data:f}of a){if(c===kp){for(let p=0;p<l;p++)r.push([this.prototypes.impostor.index[Yn[f[p*ie+7]]],f.subarray(p*ie,p*ie+ie)]);continue}const d=c.replace(/^veg:/,""),h=this.kinds[d];if(!h)continue;const u=h.form.tint;for(let p=0;p<l;p++){const g=p*ie,v=`${d}:${Math.floor(f[g]/Al)},${Math.floor(f[g+2]/Al)}`;let m=o.get(v);m||o.set(v,m={kind:h,rows:[]});const x=f.slice(g,g+ie);if(!(this.felling.gone.length&&this.felling.isGone(x[0],x[2]))){if(u)for(let b=0;b<3;b++)x[8+b]*=u[b];m.rows.push(x),h.form.group==="tree"&&s.push([this.prototypes.impostor.index[d],x])}}}const n=[];for(const{kind:c,rows:l}of o.values()){const f=new Float32Array(l.length*ie),d=[1/0,1/0,1/0,-1/0,-1/0,-1/0];let h=0;l.forEach((v,m)=>{f.set(v,m*ie);const x=c.form.height*v[5],b=x*.8+2;for(let M=0;M<3;M++)d[M]=Math.min(d[M],v[M]-(M===1?1:b)),d[M+3]=Math.max(d[M+3],v[M]+(M===1?x+1:b));h=Math.max(h,this.stretch(c.form,v[5]))});const u=(d[0]+d[3])/2,p=(d[1]+d[4])/2,g=(d[2]+d[5])/2;n.push({tile:t,kind:c,data:f,count:l.length,x:u,y:p,z:g,r:Math.hypot(d[3]-u,d[4]-p,d[5]-g),reach:c.reach*h})}this.cells.push(...n);const i=[];s.length&&i.push(this.impostors(t,s,this.prototypes.impostor.material)),r.length&&i.push(this.impostors(t,r,this.prototypes.impostor.farMaterial)),this.tiles.set(t,{meshes:i})}stretch(t,a){return Math.min(1.3,Math.max(.5,t.height*a/t.reference))}external(){return{lod:this,add:(t,a)=>{const o=this.arriving.get(t);o?o.push(a):this.arriving.set(t,[a])},remove:t=>{this.arriving.delete(t),this.removeTile(t)}}}impostors(t,a,o){const s=new Mo,r=new Float32Array(a.length*ie),n=new Uint8Array(a.length),i=new Kc,c=new V;let l=12;a.forEach(([u,p],g)=>{r.set(p,g*ie),n[g]=u;const v=this.prototypes.impostor.atlas?.forms[u];if(v){const m=v.x*p[5]*.5,x=v.y*Math.max(p[4],p[6])*1.04;l=Math.max(l,Math.sqrt(m*m+2*x*x)),i.expandByPoint(c.set(p[0],p[1]+m,p[2]));return}i.expandByPoint(c.set(p[0],p[1],p[2])),i.expandByPoint(c.set(p[0],p[1]+40,p[2]))}),s.setIndex(this.quad.index),s.setAttribute("position",this.quad.getAttribute("position")),s.setAttribute("normal",this.quad.getAttribute("normal")),s.setAttribute("uv",this.quad.getAttribute("uv"));const f=new bi(r,ie,1);s.setAttribute("iPlace",new za(f,4,0)),s.setAttribute("iScale",new za(f,4,4)),s.setAttribute("iTint",new za(f,4,8)),s.setAttribute("iForm",new ka(n,1)),s.instanceCount=a.length,s.boundingBox=i.expandByScalar(l),s.boundingSphere=i.getBoundingSphere(new wo);const d=new $e(s,o),h=o===this.prototypes.impostor.material;return Object.assign(d,{matrixAutoUpdate:!1,receiveShadow:h||this.farShadow,castShadow:this.shadows&&h,renderOrder:h?-1:3,name:`veg:impostor:${t}`}),d.customDepthMaterial=this.prototypes.impostor.shadow,this.group.add(d),d}removeTile(t){const a=this.tiles.get(t);if(a){for(const o of a.meshes)this.group.remove(o),fi(o.geometry);this.tiles.delete(t),this.cells=this.cells.filter(o=>o.tile!==t)}}setImpostorEarly(t){this.early=!!t;for(const a of[this.prototypes.impostor.material,this.prototypes.impostor.farMaterial]){const o={...a.defines};this.early?o.VEG_EARLY="":delete o.VEG_EARLY,a.defines=o,a.needsUpdate=!0}}setFarShadow(t){this.farShadow=!!t;const a=this.prototypes.impostor.farMaterial;for(const o of this.tiles.values())for(const s of o.meshes)s.material===a&&(s.receiveShadow=this.farShadow)}setHorizon(t,a){this.prototypes.uniforms.uHorizon.value.set(t,a)}setFarLimit(t,a){this.prototypes.uniforms.uFarLimit.value.set(t,a)}setSun(t){this.prototypes.uniforms.uSun.value.copy(t).normalize()}measureSky(){const{scene:t,prototypes:{renderer:a,uniforms:o}}=this;this.environment=t.environment,this.intensity=t.environmentIntensity,t.environment&&Rp(a,t,o)}update(t,a=0){for(const[p,g]of this.arriving)this.addTile(p,g);this.arriving.clear(),(this.scene.environment!==this.environment||this.scene.environmentIntensity!==this.intensity)&&this.measureSky();const o=performance.now(),{uniforms:s}=this.prototypes,r=s.uEye.value;t.updateMatrixWorld(),r.setFromMatrixPosition(t.matrixWorld);const n=s.uHorizon?.value,i=s.uFarLimit?.value;if(n&&i)for(const p of this.tiles.values())for(const g of p.meshes){const v=g.material===this.prototypes.impostor.farMaterial,{center:m,radius:x}=g.geometry.boundingSphere,b=m.x-r.x,M=m.z-r.z,y=Math.sqrt(b*b+M*M);g.visible=g.castShadow||(v?y+x>=n.x&&y-x<=i.y:y-x<=n.y)}s.uTime.value=a%3600,this.matrix.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.matrix,t.coordinateSystem,t.reversedDepth);const{sphere:c,frustum:l,buckets:f}=this,d=Object.values(this.kinds);for(const p of d){for(const g of p.pools)g.count=0;p.shadow&&(p.shadow.count=0)}for(const p of f)p.length=0;let h=0,u=0;for(const p of this.cells){const g=p.x-r.x,v=p.y-r.y,m=p.z-r.z,x=Math.sqrt(g*g+v*v+m*m)-p.r;p.kind.shadow&&x<Gn&&this.castFrom(p,r),!(x>p.reach)&&(c.center.set(p.x,p.y,p.z),c.radius=p.r,l.intersectsSphere(c)&&f[Math.min(Ml-1,Math.max(0,x/14|0))].push(p))}for(const p of f)for(const g of p){const{data:v,count:m,kind:{form:x,pools:b}}=g,M=x.tiers;u++;for(let y=0,C=0;y<m;y++,C+=ie){const T=v[C]-r.x,A=v[C+1]-r.y,k=v[C+2]-r.z,E=x.height*v[C+5]/x.reference,R=Math.sqrt(T*T+A*A+k*k)/(E<.5?.5:E>1.3?1.3:E);for(let I=0;I<M.length;I++){const B=M[I].range;R>=B.x&&(R<B.w||B.x<B.y&&R===B.w)&&(b[I].push(v,C),h++)}}}for(const p of d){for(const g of p.pools)g.flush(!0);p.shadow?.flush(!1)}this.stats.cells=u,this.stats.instances=h,this.stats.ms=performance.now()-o}castFrom(t,a){const{data:o,count:s,kind:r}=t;for(let n=0,i=0;n<s;n++,i+=ie){const c=o[i]-a.x,l=o[i+1]-a.y,f=o[i+2]-a.z;c*c+l*l+f*f<Gn*Gn&&r.shadow.push(o,i)}}hide(t){const a=zp(t),o=a&&this.felling.find(a[0],a[1],.2);return o&&this.felling.erase(o),!!o}fell(t,a,o){return this.felling.fell(t,a,o)}takeShrub(t,a,o){return this.felling.takeShrub(t,a,o)}shrubs(t,a,o){return this.felling.shrubs(t,a,o)}resetFelled(){this.felling.gone.length=0,this.felling.stumps&&(this.felling.stumps.count=this.felling.next=0,this.felling.stumps.visible=!1)}dispose(){this.felling.dispose();for(const t of[...this.tiles.keys()])this.removeTile(t);for(const t of Object.values(this.kinds))for(const a of[...t.pools,t.shadow])a&&fi(a.mesh.geometry);this.quad.dispose(),this.group.removeFromParent()}}const Fp={lawn:1,rough:2,woodland:3,"woodland floor":3,gravel:4,sand:4,crop:5,dry:6,soil:0,none:0},Me=128,ft=2,Np=16,Op=.6,Wn=255,Dl={high:[{patch:3,radius:17,blades:5200,segments:1,width:.62},{patch:6,radius:52,blades:3e3,segments:1,width:1.5}],balanced:[{patch:3,radius:13,blades:3600,segments:1,width:.74},{patch:6,radius:40,blades:1800,segments:1,width:1.9}],low:[{patch:3,radius:9,blades:2200,segments:1,width:.95},{patch:6,radius:28,blades:1100,segments:1,width:2.4}]},da=(e,t)=>(e%t+t)%t,Up=`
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
float grassHeight(vec2 p) {
  vec2 q=p-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${Me}.)),b=ivec2(mod(i+1.,${Me}.));
  return mix(mix(texelFetch(uHeight,a,0).r,texelFetch(uHeight,ivec2(b.x,a.y),0).r,f.x),
    mix(texelFetch(uHeight,ivec2(a.x,b.y),0).r,texelFetch(uHeight,b,0).r,f.x),f.y);
}
vec3 grassTint(vec2 p) {
  vec2 q=p*.5-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${Me/2}.)),b=ivec2(mod(i+1.,${Me/2}.));
  return mix(mix(texelFetch(uTint,a,0).rgb,texelFetch(uTint,ivec2(b.x,a.y),0).rgb,f.x),
    mix(texelFetch(uTint,ivec2(a.x,b.y),0).rgb,texelFetch(uTint,b,0).rgb,f.x),f.y);
}
${a2}
float grassHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float grassNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(grassHash(i),grassHash(i+vec2(1.,0.)),f.x),mix(grassHash(i+vec2(0.,1.)),grassHash(i+1.),f.x),f.y);}
int grassClass(vec2 p) {return int(texelFetch(uCover,ivec2(mod(floor(p*${ft}.),${Me*ft}.)),0).r*255.+.5);}
`,Hp=`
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
  vec2 stepToEdge=sign(fract(grassXZ*${ft}.)-.5)*.5;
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
else if (grassKind==6) {grassTall=grassRand>mix(.66,.14,grassPatchy)?mix(.023,.067,grassRand)*mix(.7,1.2,grassClump):0.;grassThick=.72;}
else if (grassKind==5) {grassTall=mix(.12,.3,grassRand);grassThick=1.5;}
else if (grassKind==7) {grassTall=mix(.1,.26,grassRand)*mix(.75,1.15,grassPatchy);grassThick=1.25;}
else if (grassKind==8) grassTall=mix(.021,.055,grassRand)*smoothstep(.21,.52,grassPatchy);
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
// Use the same tufts for colour and growth. As individual blades shrink
// below a pixel, retain the tuft colour and lose their lighting contrast.
float grassDetail=1.-smoothstep(uReach.y*.22,uReach.y*.77,grassFar);
float grassDrift=mix(grassClump,grassPatchy,.57);
vec3 grassBase=grassTint(grassXZ)*(1.+.32*grassDetail*(grassHash(grassXZ*3.1)-.5));
grassBase*=mix(vec3(1.18,1.055,.83),vec3(.82,.96,1.1),grassDrift);
grassBase*=1.+vec3(.22,.1,-.18)*step(.9,grassSeed)*grassDetail;
if (grassKind==4) grassBase=mix(grassBase,vec3(.34,.29,.15),.6);
if (grassKind==6) grassBase=mix(grassBase*vec3(.78,.94,.68),grassBase*vec3(1.06,1.02,.9),step(mix(.62,.2,grassClump),grassRand));
if (grassKind==3) grassBase=mix(grassBase,vec3(.07,.12,.03),.6);
// Dormant after hard frost, late in autumn, the dry and thin first (as ground-materials.js does to the turf); green again from the roots in spring.
float grassTip=mix(.62,t,grassDetail);
float grassDry=smoothstep(.55,1.,uDormant+(.5-grassPatchy)*.25+(grassTip-.62)*.22);
grassBase=mix(grassBase,mix(vec3(.25,.215,.115),grassBase,.2)*mix(.85,1.1,grassRand),grassDry*.75);
// Sheltered roots and straw-coloured tips. Interpolate the finished tint
// across the blade, and tilt the lighting gently with its resting lean.
vGrass=grassBase*mix(vec3(.55,.64,.72),vec3(1.29,1.22,1.09),grassTip);
vec2 grassTilt=grassLean*grassDetail*(.09+.18*grassTall);
vec3 objectNormal=vec3(grassTilt.x,1.,grassTilt.y);
`;function Zg({world:e,quality:t="balanced",uniforms:a={}}={}){const o=new Xa;o.name="grass";const s=new Float32Array(Me*Me),r=new Uint8Array((Me*ft)**2),n=new Float32Array((Me/2)**2*4),i=(w,S,F,z)=>{const L=new rs(w,S,S,F,z);return L.magFilter=L.minFilter=rt,L.needsUpdate=!0,L},c=i(s,Me,Os,Fa),l=i(r,Me*ft,Os,oa),f=i(n,Me/2,ea,Fa),d={uHeight:{value:c},uCover:{value:l},uTint:{value:f},uEye:{value:new V},uTime:{value:0},...t2,...a},h=e.heightAt??((w,S)=>e.groundAt?.(w,S)?.y??0),u=(w,S)=>e.tintAt?.(w,S)??[.11,.16,.05],p=(w,S)=>{const F=u(w,S);return Array.isArray(F)?F:F.tint??F.color},g=e.grassClass??((w,S)=>{const F=u(w,S),z=Array.isArray(F)?F[3]:F.class??F.cls;return z==null?null:typeof z=="number"?z:Fp[z]??0}),v=(w,S)=>(e.clearanceAt?.(w,S)??1)<.12?0:g(w,S)??e.coverAt?.(w,S)??1,m=Dl[t].map((w,S)=>Gp(w,S,d));for(const w of m)o.add(w.mesh);let x=null;const b={read:0,forced:0,fresh:0,stale:0},M=(w,S)=>{s[da(S,Me)*Me+da(w,Me)]=h(w+.5,S+.5)},y=(w,S)=>{r[da(S,Me*ft)*Me*ft+da(w,Me*ft)]=v((w+.5)/ft,(S+.5)/ft)},C=(w,S)=>{const F=p((w+.5)*2,(S+.5)*2);n.set([F[0],F[1],F[2],1],(da(S,Me/2)*Me/2+da(w,Me/2))*4)},T=[{fill:M,per:1,side:Me,map:c},{fill:y,per:ft,side:Me*ft,map:l,unread:!0},{fill:C,per:.5,side:Me/2,map:f}].map(w=>({...w,fresh:[],stale:[]})),A=Math.max(...Dl[t].map(w=>w.radius)),k=A+3.5,E=(w,S)=>[Math.floor(S[0]*w.per)-w.side/2,Math.floor(S[1]*w.per)-w.side/2],R=(w,S)=>{if(!w.unread)return;const F=w.side,z=da(S[0],F),L=S[1]-S[0];for(let H=S[2];H<S[3];H++){const U=da(H,F)*F;z+L<=F?r.fill(Wn,U+z,U+z+L):(r.fill(Wn,U+z,U+F),r.fill(Wn,U,U+z+L-F))}},I=(w,S,F=!0)=>{if(S[0]>=S[1]||S[2]>=S[3])return;const z=8*w.per;if(S[1]-S[0]>z&&S[3]-S[2]>z){for(let U=S[2];U<S[3];U+=z)for(let W=S[0];W<S[1];W+=z)I(w,[W,Math.min(S[1],W+z),U,Math.min(S[3],U+z)],!1);return}R(w,S);const L=F&&w.fresh.at(-1),H=(U,W,j,se)=>W-U<=z||se-j<=z;L&&L[0]===S[0]&&L[1]===S[1]&&(L[3]===S[2]||L[2]===S[3])&&H(L[0],L[1],Math.min(L[2],S[2]),Math.max(L[3],S[3]))?(L[2]=Math.min(L[2],S[2]),L[3]=Math.max(L[3],S[3])):L&&L[2]===S[2]&&L[3]===S[3]&&(L[1]===S[0]||L[0]===S[1])&&H(Math.min(L[0],S[0]),Math.max(L[1],S[1]),L[2],L[3])?(L[0]=Math.min(L[0],S[0]),L[1]=Math.max(L[1],S[1])):w.fresh.push(S)},B=(w,S,F)=>{const[z,L]=E(w,F),H=w.side,U=S&&E(w,S);if(U&&U[0]===z&&U[1]===L)return;const W=X=>(X[0]=Math.max(X[0],z),X[1]=Math.min(X[1],z+H),X[2]=Math.max(X[2],L),X[3]=Math.min(X[3],L+H),X[0]<X[1]&&X[2]<X[3]);if(!U||Math.abs(z-U[0])>=H||Math.abs(L-U[1])>=H){w.fresh=[],w.stale=[],I(w,[z,z+H,L,L+H]);return}w.fresh=w.fresh.filter(W),w.stale=w.stale.filter(W);const[j,se]=U;z>j?I(w,[j+H,z+H,L,L+H]):z<j&&I(w,[z,j,L,L+H]);const Ae=Math.max(z,j),G=Math.min(z,j)+H;L>se?I(w,[Ae,G,se+H,L+H]):L<se&&I(w,[Ae,G,L,se])},P=(w,S,F,z,L,H,U)=>{let W=0;const j=Math.floor(F),se=Math.floor(z),Ae=L*L;for(let G=0;G<S.length;G++){const X=S[G];X[1]-X[0]>=X[3]-X[2]?se>X[2]&&se<X[3]-1&&(S.push([X[0],X[1],se+1,X[3]]),X[3]=se+1):j>X[0]&&j<X[1]-1&&(S.push([j+1,X[1],X[2],X[3]]),X[1]=j+1)}for(;;){let G=null,X=0,Ce=1/0;for(const le of S){if(le[0]>=le[1]||le[2]>=le[3])continue;let yt,lt;if(le[1]-le[0]>=le[3]-le[2]){lt=Math.abs(le[2]+.5-z)<=Math.abs(le[3]-.5-z)?le[2]:le[3]-1;const It=F<le[0]?le[0]-F:F>le[1]?F-le[1]:0,je=lt+.5-z;yt=It*It+je*je}else{lt=Math.abs(le[0]+.5-F)<=Math.abs(le[1]-.5-F)?le[0]:le[1]-1;const It=z<le[2]?le[2]-z:z>le[3]?z-le[3]:0,je=lt+.5-F;yt=je*je+It*It}yt<Ce&&(Ce=yt,G=le,X=lt)}if(!G||Ce>=Ae&&W>=H&&performance.now()>=U)break;let st;if(G[1]-G[0]>=G[3]-G[2]){for(let le=G[0];le<G[1];le++)w.fill(le,X);st=G[1]-G[0],X===G[2]?G[2]++:G[3]--}else{for(let le=G[2];le<G[3];le++)w.fill(X,le);st=G[3]-G[2],X===G[0]?G[0]++:G[1]--}W+=st,Ce<Ae&&(b.forced+=st)}for(let G=S.length-1;G>=0;G--)(S[G][0]>=S[G][1]||S[G][2]>=S[G][3])&&S.splice(G,1);return W&&(w.map.needsUpdate=!0),b.read+=W,W},O=(w,S)=>{const F=performance.now()+Op;b.read=b.forced=0;for(const z of T)P(z,z.fresh,w.x*z.per,w.z*z.per,S?k*z.per:0,0,F);for(const z of T)P(z,z.stale,w.x*z.per,w.z*z.per,0,Math.ceil(z.side/Np)*z.side,F);b.fresh=T.reduce((z,L)=>z+L.fresh.reduce((H,U)=>H+(U[1]-U[0])*(U[3]-U[2]),0),0),b.stale=T.reduce((z,L)=>z+L.stale.reduce((H,U)=>H+(U[1]-U[0])*(U[3]-U[2]),0),0)};return{object:o,rings:m,stats:b,get centre(){return x&&[...x]},invalidate(w=null){if(x)for(const S of T){const[F,z]=E(S,x),L=S.side,H=S.per,U=w?[Math.max(F,Math.floor(w[0]*H)-1),Math.min(F+L,Math.ceil(w[2]*H)+1),Math.max(z,Math.floor(w[1]*H)-1),Math.min(z+L,Math.ceil(w[3]*H)+1)]:[F,F+L,z,z+L];U[0]>=U[1]||U[2]>=U[3]||(S.stale=S.stale.filter(W=>W[0]<U[0]||W[1]>U[1]||W[2]<U[2]||W[3]>U[3]),S.stale.push(U))}},update(w,S=0,F=!0){const z=d.uEye.value.setFromMatrixPosition(w.matrixWorld),L=[Math.round(z.x),Math.round(z.z)];d.uTime.value=S%3600;const H=h(z.x,z.z),U=z.y-H,W=F&&U<A;if(o.visible=W,!(!W&&U>=A*3)){if(!x||x[0]!==L[0]||x[1]!==L[1]){for(const j of T)B(j,x,L);x=L}if(O(z,W),!!W)for(const j of m)j.update(w,z,H,(se,Ae)=>r[da(Math.floor(Ae*ft),Me*ft)*Me*ft+da(Math.floor(se*ft),Me*ft)])}},dispose(){for(const w of[c,l,f])w.dispose();for(const w of m)w.mesh.geometry.dispose(),w.mesh.material.dispose();o.removeFromParent()}}}function Gp({patch:e,radius:t,blades:a,segments:o,width:s},r,n){const i=gt(91+r),c=new Mo,l=[],f=[],d=[],h=[],u=o*2+1;for(let A=0;A<a;A++){const k=Math.ceil(Math.sqrt(a)),E=A%(k*k),R=(E%k+i())/k,I=(Math.floor(E/k)+i())/k,B=i(),P=i(),O=l.length/3;for(let w=0;w<=o;w++){const S=w/o;for(const F of w===o?[0]:[-.5,.5])l.push(F,0,S),d.push(0,1,0),f.push(R,I,B,P)}for(let w=0;w<o;w++){const S=O+w*2;w===o-1?h.push(S,S+1,S+2):h.push(S,S+1,S+3,S,S+3,S+2)}if(u<3)throw new Error("grass blade")}c.setAttribute("position",new be(l,3)),c.setAttribute("normal",new be(d,3)),c.setAttribute("blade",new be(f,4)),c.setIndex(h);const p=Math.ceil(t/e)+1,g=(p*2+1)**2,v=new Float32Array(g*4),m=new ka(v,4);m.setUsage(sn),c.setAttribute("iPatch",m);const x=new bt({side:He}),b={uReach:{value:new ee(e,t)},uWidth:{value:s}};x.name="grass",x.onBeforeCompile=A=>{Object.assign(A.uniforms,n,b),A.vertexShader=A.vertexShader.replace("#include <common>",`#include <common>
`+Up).replace("#include <beginnormal_vertex>",Hp).replace("#include <begin_vertex>",""),A.fragmentShader=A.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vGrass;`).replace("#include <map_fragment>","diffuseColor.rgb=vGrass;").replace("#include <normal_fragment_begin>","vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;").replace("#include <envmap_fragment>","")},x.customProgramCacheKey=()=>"vegetation-grass-6";const M=new $e(c,x);Object.assign(M,{frustumCulled:!1,matrixAutoUpdate:!1,receiveShadow:!0,castShadow:!1,name:`grass:${r}`});const y=new gi,C=new xe,T=new wo;return{mesh:M,triangles:h.length/3,update(A,k,E,R){y.setFromProjectionMatrix(C.multiplyMatrices(A.projectionMatrix,A.matrixWorldInverse),A.coordinateSystem,A.reversedDepth);const I=Math.floor(k.x/e),B=Math.floor(k.z/e);let P=0;for(let O=-p;O<=p;O++)for(let w=-p;w<=p;w++){const S=(I+w+.5)*e,F=(B+O+.5)*e,z=Math.hypot(S-k.x,F-k.z);if(z-e*.71>t||(T.center.set(S,E,F),T.radius=e*.75+z*.22+.4,!y.intersectsSphere(T)))continue;let L=!1;for(let U=0;U<16&&!L;U++)L=R(S+((U&3)/3-.5)*e,F+((U>>2)/3-.5)*e)>0;if(!L)continue;const H=(Math.imul(I+w,374761393)^Math.imul(B+O,668265263))>>>13&3;v[P*4]=S,v[P*4+1]=F,v[P*4+2]=[1,0,-1,0][H],v[P*4+3]=[0,1,0,-1][H],P++}c.instanceCount=P,M.visible=P>0,m.clearUpdateRanges(),m.addUpdateRange(0,P*4),m.needsUpdate=!0}}}const Wp=1.9,Qp=2.5,Vp=/^(roof\.|tree|car$|person|plant|hedge|crop|water\.|lamp|sign|signal|pole|stairs|wall|fence|industry\.(pile|windrow))/,qo=e=>{let t=0;for(let a=0,o=e.length-1;a<e.length;o=a++)t+=(e[o][0]-e[a][0])*(e[o][1]+e[a][1]);return t/2};function jp(e,t){const a=e.length,o=Math.sign(qo(e))||1,s=[];for(let r=0;r<a;r++){const n=e[(r+a-1)%a],i=e[r],c=e[(r+1)%a];let l=i[0]-n[0],f=i[1]-n[1],d=c[0]-i[0],h=c[1]-i[1];const u=Math.hypot(l,f)||1,p=Math.hypot(d,h)||1;l/=u,f/=u,d/=p,h/=p;const g=-f*o,v=l*o,m=-h*o,x=d*o,b=g+m,M=v+x,y=b*g+M*v;if(y<.3)return null;s.push([i[0]+b*t/y,i[1]+M*t/y])}return Math.sign(qo(s))===Math.sign(qo(e))&&Math.abs(qo(s))>Math.abs(qo(e))*.15?s:null}const qp=(e,t)=>jp(e,t)??(()=>{const a=e.reduce((s,r)=>s+r[0],0)/e.length,o=e.reduce((s,r)=>s+r[1],0)/e.length;return e.map(([s,r])=>[a+(s-a)*.6,o+(r-o)*.6])})();function Yp(e,t){const a=[],o=n=>{if(n.length<3||Math.abs(qo(n))<Qp)return!1;let i=1/0,c=-1/0,l=1/0,f=-1/0;for(const[d,h]of n)i=Math.min(i,d),c=Math.max(c,d),l=Math.min(l,h),f=Math.max(f,h);return Math.min(c-i,f-l)>=1},s=(n,i,c,l=!1)=>{if(!l&&!o(n))return;const f=l?n:qp(n,Math.min(2.5,Math.max(.25,c*.18))),d=f.flat(),h=T2(d);for(const u of h)a.push(d[u*2],i,d[u*2+1])},r=(n,i)=>{const c=n.reduce((d,h)=>d+h[0],0)/n.length,l=n.reduce((d,h)=>d+h[1],0)/n.length,f=t(c,l,i-.3);return f?i-f.y:0};for(const n of e.meta?.buildings?.covers??[])s(n.outer,n.y,r(n.outer,n.y));for(const n of Object.values(e.meta??{}))for(const i of n?.shelters??[])s(i.ring,i.y,r(i.ring,i.y));for(const n of e.colliders??[]){if(n.type!=="prism"||!n.ring||n.standin||n.gone||n.y1-n.y0>6||Vp.test(n.kind??"")||!o(n.ring))continue;const i=r(n.ring,n.y0);i>=Wp&&s(n.ring,n.y0,i,n.kind==="deck"&&(n.material==="concrete"||n.material==="metal"))}return new Float32Array(a)}const Kp=`
in vec3 position;
uniform vec3 corner;
out float vUnder;
void main() {
  vUnder=position.y-corner.y+512.;
  gl_Position=vec4((position.xz-corner.xz)/${qn.toFixed(1)}*2.-1.,0.,1.);
}`,Xp=`
precision highp float;
in float vUnder;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {outA=vec4(1.,vUnder,0.,0.);outB=vec4(0.);}`,Cl=new WeakMap;function uc(e,t){let a=Cl.get(e);return a||Cl.set(e,a=Yp(e,(o,s,r)=>t.groundAt(o,s,r))),a}function Jg(e,{x:t,y:a,z:o}){for(const s of e.tiles.values()){const[r,n,i,c]=s.bounds;if(t<r-32||t>i+32||o<n-32||o>c+32)continue;const l=uc(s,e);for(let f=0;f<l.length;f+=9){if(a>=l[f+1]-.3)continue;const d=l[f]-t,h=l[f+2]-o,u=l[f+3]-t,p=l[f+5]-o,g=l[f+6]-t,v=l[f+8]-o,m=d*p-h*u,x=u*v-p*g,b=g*h-v*d;if(Math.min(m,x,b)>=0||Math.max(m,x,b)<=0)return!0}}return!1}function Zp(e,t){const a=new ze,o={corner:{value:new V}},s=new Qn({glslVersion:Hr,vertexShader:Kp,fragmentShader:Xp,uniforms:o,depthTest:!1,depthWrite:!1,side:He,blending:Rl,blendEquation:Ui,blendEquationAlpha:Ui,transparent:!0}),r=new $e(a,s),n=new _a,i=new ss(-1,1,1,-1,0,1);r.frustumCulled=!1,n.add(r),t?.compile(n,i);let c=!0,l="",f=!1,d=new Float32Array(0);e.onTile(()=>{c=!0});const h=new Ke;return{draw(u,p,g,v,m){const x=`${g},${v},${m}`;if(!c&&x===l)return f;c=!1,l=x;const b=[];let M=0;for(const k of e.tiles.values()){const[E,R,I,B]=k.bounds;if(I<g||E>g+qn||B<v||R>v+qn)continue;const P=uc(k,e);P.length&&(b.push(P),M+=P.length)}d.length<M&&(a.dispose(),d=new Float32Array(Math.ceil(M*1.5/9)*9),a.setAttribute("position",new pe(d,3).setUsage(sn)));let y=0;for(const k of b)d.set(k,y),y+=k.length;if(f=M>0,!f)return!1;a.attributes.position.needsUpdate=!0,a.setDrawRange(0,M/3),o.corner.value.set(g,m,v);const{autoClear:C}=u,T=u.shadowMap.autoUpdate,A=u.getClearAlpha();return u.getClearColor(h),u.shadowMap.autoUpdate=!1,u.autoClear=!0,u.setClearColor(0,0),u.setRenderTarget(p),u.render(n,i),u.setRenderTarget(null),u.setClearColor(h,A),u.autoClear=C,u.shadowMap.autoUpdate=T,f}}}const Ho=900,Go=$c/2+24,Jp=[1,.74,.45],tn=[.9,.95,1],Li=[1,.8,.56],Sr=[.95,.97,1],_p=[1,.85,.65],Dr=[0,-.35,0],Cr=e=>[0,-Math.sin(e),Math.cos(e)],Es=(e,t,a,o)=>e.map(s=>[s,t,a,...o]),$p={"lamp.street":{lens:[[0,8.71,2.2,...Dr]],high:8.7,r:24,k:1.5,c:_p,throw:2.6,road:!0},"lamp.highway":{lens:[[0,11.9,3,...Dr]],high:11.8,r:32,k:1.5,c:tn,throw:3.4,road:!0},"lamp.residential":{lens:[[0,5.15,0,0,0,0]],high:5.1,r:15,k:1.1,c:Li},"lamp.lot":{lens:Es([-.78,.78],7.79,0,Dr),high:7.8,r:23,k:1.5,c:tn},"lamp.flood":{lens:Es([-1.21,-.61,0,.61,1.21],15.8,.2,Cr(.41)),high:15.6,r:46,k:1.5,c:Sr,throw:15.8/Math.tan(.41),shaft:1},"sport.lightPole":{lens:[...Es([-1.4,-.47,.47,1.4],17.2,.37,Cr(.42)),...Es([-1.4,-.47,.47,1.4],18,.37,Cr(.42))],high:17.6,r:48,k:1.7,c:Sr,throw:17.6/Math.tan(.42),shaft:1},"sport.courtLight":{lens:[[0,7.05,1.25,...Dr]],high:7,r:17,k:1.6,c:Sr},"range.flood":{lens:Es([-.55,.55],19.98,1,Cr(.52)),high:20,r:58,k:1.7,c:Sr,throw:20/Math.tan(.52),shaft:1}};function Tl(e,t,a,o){const s=t.length/4;e.instanceCount=s;const r=e.attributes.place;if(!r||s>r.count){r&&e.dispose();const n=Math.max(16,Math.ceil(s*1.5)),i=(c,l)=>e.setAttribute(c,new ka(new Float32Array(n*l),l).setUsage(sn));i("place",4),i("aim",o?3:4),o&&i("tone",3)}if(s)for(const[n,i]of[["place",t],["aim",a],["tone",o]]){if(!i)continue;const c=e.attributes[n];c.array.set(i),c.clearUpdateRanges(),c.addUpdateRange(0,i.length),c.needsUpdate=!0}}function eg(e){const t=[];for(const a of e.packets??[]){if(a.material!=="bldgOpening")continue;const o=a.extra.aOpen.array,s=a.extra.aCase.array;let r=0;for(let n=0;n+5<a.index.length;n+=6){const i=a.index[n],c=o[4*i+2],l=Math.floor(c/256)%32;if(l!==10&&l!==18||a.index[n]===a.index[n+1])continue;const f=o[4*i],d=o[4*i+1];if(f<.85||d<1.35)continue;const h=i*3,u=a.normal[h]/32767,p=a.normal[h+2]/32767;if(u*u+p*p<.95)continue;const g=s[2*i+1],v=g<0?-1-g:c%256;for(;a.parts?.[r]&&a.parts[r].start+a.parts[r].count<=n;)r++;const m=a.parts?.[r]?.start<=n?a.parts[r].id:null,x=a.position[h+1]-a.uv[2*i+1]+Math.min(1.7,d*.6),b=Math.min(12,Math.ceil(f/4.6)),M=f/b;for(let y=0;y<b;y++){const C=(y+.5)*M-a.uv[i*2],T=a.position[h]+p*C+u*.12,A=a.position[h+2]-u*C+p*.12;t.push({x:T,y:x,z:A,ux:u,uz:p,high:2.25,r:10,throw:2.1,k:.88*Math.min(1,M/3.4),rgb:l===18?Li:[1,.65,.34],suite:v,lobby:l===18,wall:!0,owner:m})}}}return t}function _g({scene:e,instancer:t,world:a,renderer:o}){const s=_c({renderer:o,scene:e,world:a});s.shelter=Zp(a,o);const r=new Mo().copy(new qt(1,1)),n={value:2/720},i=new Oe({transparent:!0,depthWrite:!1,blending:Hi,toneMapped:!1,fog:!1,uniforms:{uNight:de.uNight,pixel:n},vertexShader:`attribute vec4 place;attribute vec3 tone;attribute vec3 aim;uniform float uNight,pixel;varying vec2 vUv;varying vec3 vTone;varying float vCore;
      void main(){
        vUv=uv*2.-1.;
        vec3 eye=cameraPosition-place.xyz;
        float far=length(eye),cone=length(aim),aimed=step(.1,cone);
        float facing=dot(eye/max(far,.01),aim/max(cone,1e-3));
        // A driver sees a thin bright edge under a flat road or lot head,
        // even at grazing angles. Floodlight banks keep their narrower cone.
        float seen=aimed<.5?1.:cone<.5?smoothstep(0.,.028,facing)*(.68+.32*smoothstep(.035,.27,facing)):
          smoothstep(.02,.35,facing)*(.3+.7*smoothstep(.35,.85,facing));
        vTone=tone*uNight*seen*(1.-smoothstep(${(Ho*.7).toFixed(1)},${Ho.toFixed(1)},far))*mix(.8,1.,smoothstep(20.,120.,far))*exp(-far*.0011);
        if (seen<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
        // Drawn just before the lens, not through its housing.
        vec4 m=viewMatrix*vec4(place.xyz,1.);m.xyz*=1.-min(aimed>.5?.06:.4,(aimed>.5?.08:.35)/max(far,.5));
        float px=max(.0001,-m.z*pixel/projectionMatrix[1][1]);
        float s=max(.34+place.w*.012+far*.0032,2.6*px);
        vCore=clamp(.14+.0016*far,1.65*px,5.5*px)/s;
        m.xy+=position.xy*2.*s;gl_Position=projectionMatrix*m;
      }`,fragmentShader:`varying vec2 vUv;varying vec3 vTone;varying float vCore;void main(){float d=length(vUv);if (d>1.) discard;float k=1.-d;gl_FragColor=vec4(vTone*k*k*(k*.42+(1.-smoothstep(0.,vCore,d))*1.5),1.);
#include <colorspace_fragment>
}`}),c=new $e(r,i);Object.assign(c,{frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:5,visible:!1,name:"lamp glow"}),e.add(c);const l=new Mo().copy(new mt(1,1,1,14,1,!0).translate(0,-.5,0)),f=new Oe({transparent:!0,depthWrite:!1,blending:Hi,toneMapped:!1,fog:!1,side:He,uniforms:{uNight:de.uNight},vertexShader:`attribute vec4 place;attribute vec4 aim;uniform float uNight;varying float vAlong;varying vec3 vN;varying vec3 vAt;varying float vK;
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
      }`}),d=new $e(l,f);Object.assign(d,{frustumCulled:!1,matrixAutoUpdate:!1,renderOrder:4,visible:!1,name:"lamp shafts"}),e.add(d);const h=new WeakMap,u=new WeakMap;function p(C){let T=u.get(C);if(T)return T;u.set(C,T=[]);const{cx:A,cz:k,angle:E,w:R,d:I}=t3(C.outer),B=a3(A,k,E),P=Math.max(1,Math.round(R/9)),O=Math.max(1,Math.round(I/9));for(let w=0;w<O;w++)for(let S=0;S<P;S++){const[F,z]=B.world(R*((S+.5)/P-.5),I*((w+.5)/O-.5));e3(F,z,C.outer)&&T.push({x:F,y:C.y,z,r:13,high:4.6,rgb:tn,k:1.5})}return T}function g(C){let T=h.get(C);if(T)return T;h.set(C,T=eg(C));const[A,k,E,R]=C.bounds;for(const I of C.meta.buildings?.frontage??[]){const B=/strip|retail|mainstreet|pad|bigbox|fuel|hotel|mall|restaurant/.test(I.kind),P=/apartment|office|tower|midrise|highrise|civic|school|church|medical/.test(I.kind),O=/office|medical|fuel|bigbox/.test(I.kind)?tn:B||P?Li:Jp;for(const w of I.doors??(I.door?[I.door]:[])){if(!w||w.x<A||w.x>=E||w.z<k||w.z>=R||!B&&!P&&p2(...$u(w.x,w.z,a.origin),7)%5>1)continue;const S=w.x+w.dirX*(B?2:1.2),F=w.z+w.dirZ*(B?2:1.2),z=a.groundAt(S,F)??a.groundAt(w.x,w.z);if(z){const L=(B?3:P?2.8:2.4)+(w.lift??0);T.push({x:w.x+w.dirX*.3,y:z.y+L,z:w.z+w.dirZ*.3,r:B?10:6,high:L,rgb:O,k:B?.76:P?.56:.42,ux:w.dirX,uz:w.dirZ,throw:B?2.2:P?1.8:1.3,wall:!0,owner:"b:"+I.id})}}}return T}let v=null,m=0,x=!0,b=0;a.onTile(()=>{x=!0});const M=(C,T,[A,k,E])=>[C*A+T*E,k,-T*A+C*E];function y(C,T){const A=[],k=[],E=[],R=[],I=[],B=[],P=(w,S)=>Math.abs(w-C)<Go+40&&Math.abs(S-T)<Go+40;for(const w of t.tiles.values())for(const S of w){const F=$p[S.kind];if(!(!F||S.box[0]>C+Ho||S.box[2]<C-Ho||S.box[1]>T+Ho||S.box[3]<T-Ho))for(let z=0;z<S.count;z++){const L=z*ie,H=S.data[L],U=S.data[L+1],W=S.data[L+2],j=S.data[L+5];if(!j)continue;const se=Math.cos(S.data[L+3]),Ae=Math.sin(S.data[L+3]);let G=0,X=0,Ce=0;const st=F.lens.length;for(const[je,vt,bs,...gc]of F.lens){const[Fi,,Ni]=M(se,Ae,[je,0,bs]),vc=M(se,Ae,gc);A.push(H+Fi,U+vt*j,W+Ni,F.r*.5),k.push(...F.c),E.push(...vc),G+=(H+Fi)/st,X+=(W+Ni)/st,Ce+=(U+vt*j)/st}const[le,,yt]=M(se,Ae,[0,0,1]),lt=F.shaft&&S.data[L+11]>0?S.data[L+11]:F.throw*j,It=F.shaft?Math.max(1,lt/(F.throw*j)):1;if(P(G,X)&&R.push({x:G,y:Ce,z:X,r:F.r*It,high:F.high*j,rgb:F.c,k:F.k*Math.min(1.25,It),...F.throw?{ux:le,uz:yt,throw:lt,road:F.road}:{}}),F.shaft){const je=M(se,Ae,F.lens[0].slice(3)),vt=Math.hypot(F.high*j,F.throw*j)*.92;I.push(G,Ce,X,vt*.28),B.push(...je,vt)}}}const O=new Set;for(const w of a.tiles.values())for(const S of w.meta.buildings?.covers??[]){if(S.kind!=="fuel"||!S.outer?.length)continue;const F=S.id??S.outer[0].map(Math.round).join();if(!O.has(F)){O.add(F);for(const z of p(S))P(z.x,z.z)&&R.push(z)}}for(const w of a.tiles.values()){const[S,F,z,L]=w.bounds;if(S<C+Go&&z>C-Go&&F<T+Go&&L>T-Go)for(const H of g(w))a.destroyed?.has(H.owner)||R.push(H)}Tl(r,A,E,k),Tl(l,I,B),s.still(R)}return{update(C,T){const A=de.uNight.value>.02;A&&(n.value=2/(o.domElement?.height||720)),m+=T;const{x:k,z:E}=C.position;b!==a.destroyed?.size&&(b=a.destroyed?.size,x=!0),A&&(!v||m>2.5&&x||Math.hypot(k-v[0],E-v[1])>24)&&(v=[k,E],m=0,x=!1,y(k,E)),c.visible=A&&r.instanceCount>0,d.visible=A&&l.instanceCount>0,s.update(C.position)},refresh(){x=!0}}}const Xo=32,pc=e=>Float64Array.from({length:Xo*Xo},(t,a)=>e(2*Math.PI*(a%Xo)*(a>>5)/Xo));pc(Math.cos);pc(Math.sin);Float64Array.from({length:Xo},(e,t)=>.5-.5*Math.cos(2*Math.PI*t/Xo));Array.from({length:8},(e,t)=>[Math.cos(t*Math.PI/4),Math.sin(t*Math.PI/4)]);[1,2,3].flatMap(e=>Array.from({length:6},(t,a)=>[Math.cos(a*Math.PI/3)*e,Math.sin(a*Math.PI/3)*e]));const tg=["lawn","dry","rough","forest","soil","gravel","sand","crop","mulch","marsh","tundra","scree"];Object.fromEntries(tg.map((e,t)=>[e,t+1]));const Wo=[1024,4096],Tr=[3e3,14e3],Ht=64,ag=[2400,6e3],og=typeof location>"u"||new URLSearchParams(location.search).get("celled")!=="0",sg=e=>`
  {
    vec2 q=(vFar.xz-coverOrigin)/${Qo*Ht}.;
    if (all(greaterThan(q,vec2(0.))) && all(lessThan(q,vec2(1.)))) {
      vec4 done=texture2D(finished,(floor(q*${Ht}.)+.5)/${Ht}.);
      if (done.r>.5${e===1?" || done.g>.5":""}) discard;
    }
  }`,rg=`
  if (uNight>.02) {
    vec3 gx=dFdx(vFar),gy=dFdy(vFar),n=normalize(cross(gx,gy));
    if (abs(n.y)<.3) {
      vec2 at=vec2(dot(vFar.xz,normalize(vec2(-n.z,n.x))),vFar.y)/vec2(3.4,3.1),id=floor(at),f=fract(at),px=fwidth(at);
      float h=fract(sin(dot(id,vec2(127.1,311.7))+dot(floor(vFar.xz*.02),vec2(74.7,19.3)))*43758.5453);
      float pane=step(.76,h)*step(.22,f.x)*step(f.x,.72)*step(.3,f.y)*step(f.y,.8);
      float lit=mix(pane,.06,smoothstep(.4,1.1,max(px.x,px.y)));
      totalEmissiveRadiance+=mix(vec3(1.,.7,.38),vec3(.9,.92,.9),step(.93,h))*lit*.34*uNight;
    }
  }`,ng=`
  if (uNight>.02) {
    vec2 at=vFar.xz/37.,id=floor(at);
    vec2 o=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453);
    float d=distance(at,id+.25+o*.5)*37.,px=max(length(dFdx(vFar.xz)),length(dFdy(vFar.xz)));
    float pool=exp(-d*d/110.)*.9+exp(-d*d/9.)*1.6;
    totalEmissiveRadiance+=vec3(1.,.72,.42)*mix(pool,.26,smoothstep(6.,24.,px))*.075*uNight;
  }`;class $g{constructor({scene:t,world:a,ground:o,water:s,trees:r=null}){Object.assign(this,{scene:t,world:a,ground:o,water:s,trees:r}),this.patches=new Map,this.pending=new Map,this.failed=new Map,this.failedAt=new Map,this.queue=[],this.uncelled=!1,this.root=new Xa,this.root.matrixAutoUpdate=!1,t.add(this.root),this.cover=new Uint8Array(Ht*Ht*4),this.coverTexture=new rs(this.cover,Ht,Ht,ea),this.coverTexture.magFilter=this.coverTexture.minFilter=rt,this.uniforms={finished:{value:this.coverTexture},coverOrigin:{value:new ee}},this.none=new rs(new Uint8Array(4),1,1,ea),this.none.needsUpdate=!0,this.origin=[0,0],this.shared=[0,1].map(n=>({ribbon:this.plain(n,"shade"),block:this.plain(n,"color"),bridge:this.plain(n,"color",!0),water:this.still(n)})),a.onTile(()=>{this.dirty=!0}),a.onHorizon=n=>this.queue.push(n),a.distant=this}open(){for(const t of[...this.patches.keys()])this.drop(t);this.pending.clear(),this.failed.clear(),this.failedAt.clear(),this.queue.length=0}hide(t,a){Object.assign(t.uniforms,this.uniforms),t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vFar;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vFar=(modelMatrix*vec4(transformed,1.)).xyz;`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vFar;uniform sampler2D finished;uniform vec2 coverOrigin;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>${sg(a)}`)}plain(t,a,o=!1){const s=new bt({vertexColors:a==="color",side:a==="shade"?He:Ns,polygonOffset:a==="shade",polygonOffsetFactor:-1,polygonOffsetUnits:-2});return s.onBeforeCompile=r=>{this.hide(r,t),r.uniforms.uNight=o?{value:0}:de.uNight,o&&(r.uniforms.finished={value:this.none}),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
uniform float uNight;`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${a==="shade"?ng:rg}`),a==="shade"&&(r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 shade;varying vec3 vShade;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vShade=shade;`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vShade;`).replace("#include <map_fragment>","diffuseColor.rgb=vShade;"))},wa(s,a==="shade"?"road":o?"thing":"roof"),s.customProgramCacheKey=()=>`far:${a}:${t}`,s}still(t){const a=this.water.userData.far(),o=a.onBeforeCompile;return a.onBeforeCompile=(s,r)=>{o(s,r),this.hide(s,t)},a.customProgramCacheKey=()=>`far:water:${t}`,a}terrain(t,a,[o,s,r,n]){const i=new bt,c={...this.ground.uniforms,cover:{value:a},coverBox:{value:new ve(o,s,1/(r-o),1/(n-s))}};return i.onBeforeCompile=l=>{Object.assign(l.uniforms,c),Y1(l,"ground"),this.hide(l,t)},wa(i,"land"),i.customProgramCacheKey=()=>`far:ground:${t}`,i}heightAt(t,a){for(const o of[0,1]){const s=Wo[o],r=this.patches.get(`${o}:${Math.floor(t/s)},${Math.floor(a/s)}`);if(!r)continue;const{side:n,heights:i}=r.ground,c=Math.min(n-1.0001,(t-r.bounds[0])/s*(n-1)),l=Math.min(n-1.0001,(a-r.bounds[1])/s*(n-1)),f=Math.floor(c),d=Math.floor(l),h=c-f,u=l-d,p=d*n+f;return(i[p]*(1-h)+i[p+1]*h)*(1-u)+(i[p+n]*(1-h)+i[p+n+1]*h)*u}return null}collidersIn(t,a){const o=Wo[0]/Qo,s=this.patches.get(`0:${Math.floor(t/o)},${Math.floor(a/o)}`);if(!s)return[];const r=s.solids.get(`${t},${a}`);return r?r.colliders??=fg(r.solid):[]}needed(t,a,o){const s=new Set,r=Wo[0];for(let n=Math.floor((a-o)/r);n<=Math.floor((a+o)/r);n++)for(let i=Math.floor((t-o)/r);i<=Math.floor((t+o)/r);i++)Math.hypot(Math.max(i*r-t,0,t-(i+1)*r),Math.max(n*r-a,0,a-(n+1)*r))<=o&&s.add(`0:${i},${n}`);return s}update(t,a,o=0,s=0){const r=[],n=performance.now(),i={x:t,z:a,vx:o,vz:s};for(const[u,p]of this.failedAt){if(n-p<45e3||this.pending.has(u))continue;const[g,v]=u.split(":"),[m,x]=v.split(",").map(Number),b=Wo[g];or(t,a,[m*b,x*b,(m+1)*b,(x+1)*b])>Tr[g]+b&&(this.failed.delete(u),this.failedAt.delete(u))}Tr.forEach((u,p)=>{const g=Wo[p];for(let v=Math.floor((a-u)/g);v<=Math.floor((a+u)/g);v++)for(let m=Math.floor((t-u)/g);m<=Math.floor((t+u)/g);m++){const x=[m*g,v*g,(m+1)*g,(v+1)*g],b=or(t,a,x),M=`${p}:${m},${v}`;if(b>u||this.patches.has(M)||this.pending.has(M))continue;const y=this.failed.get(M)??0;y&&n-(this.failedAt.get(M)??0)<E2(y)||r.push({key:M,level:p,px:m,pz:v,order:B2(x,i)+(p?25:0)})}}),r.sort((u,p)=>u.order-p.order);const c=this.world.distance.map(()=>0),l=4,f=R2(this.queue,this.world.quick,l*c.length);for(const[u,p]of this.pending)f?.has(u)||c[p]++;for(;r.length;){const u=c.indexOf(Math.min(...c)),p=r.shift();if(c[u]>=l)break;c[u]++,this.pending.set(p.key,u),this.world.distance[u].postMessage({type:"horizon",key:p.key,level:p.level,px:p.px,pz:p.pz,origin:this.world.origin,epoch:this.world.epoch,allow:(this.failed.get(p.key)??0)>=(this.world.wire?.down?.length?1:3)})}for(const[u,p]of this.patches){const g=Wo[p.level],v=[p.px*g,p.pz*g,(p.px+1)*g,(p.pz+1)*g],m=or(t,a,v);m>Tr[p.level]+g?this.world.anchors?.some(x=>or(x.x,x.z,v)<=ag[p.level])?p.rest||(p.rest=!0,p.group.visible=!1,this.dirty=!0):this.drop(u):p.rest&&m<=Tr[p.level]&&(p.rest=!1,p.group.visible=!0,this.dirty=!0)}this.queue.length&&this.install(this.queue.shift());const d=Math.floor(t/Qo)-Ht/2,h=Math.floor(a/Qo)-Ht/2;(this.dirty||d!==this.origin[0]||h!==this.origin[1])&&this.paintCover(d,h)}paintCover(t,a){this.dirty=!1,this.origin=[t,a],this.cover.fill(0);const o=(r,n,i)=>{r>=0&&n>=0&&r<Ht&&n<Ht&&(this.cover[(n*Ht+r)*4+i]=255)};for(const r of this.world.tiles.values())r.shown&&o(r.tx-t,r.tz-a,0);for(const r of this.patches.values())if(r.level===0&&!r.rest)for(let n=0;n<4;n++)for(let i=0;i<4;i++)o(r.px*4+i-t,r.pz*4+n-a,1);this.coverTexture.needsUpdate=!0;const s=r=>{if(r[1]===":"){const n=this.patches.get(r);return!!(n&&!n.rest)}return!!this.world.tiles.get(r)?.shown};for(const r of this.patches.values())if(!r.rest)for(const n of r.parts){if(n.cells){const d=this.uncelled?n.cells:n.cells.filter(p=>!s(p.key)),h=d.map(p=>p.key).join(" ");if(h===n.shown)continue;n.shown=h;const u=n.mesh.geometry;u.clearGroups(),n.mixed&&u.addGroup(0,n.mixed,0);for(const p of d){const g=u.groups.at(-1);g&&g.start+g.count===p.start?g.count+=p.count:u.addGroup(p.start,p.count,0)}n.mesh.visible=u.groups.length>0;continue}const i=n.ranges.filter(d=>!this.world.tiles.get(d.key)?.shown),c=i.map(d=>d.key).join(" ");if(c===n.shown)continue;n.shown=c,n.mesh.visible=i.length>0;const l=n.mesh.geometry.index;let f=0;for(const d of i)for(let h=0;h<d.count;h++)l.array[f++]=d.start+h;n.mesh.geometry.setDrawRange(0,f),l.needsUpdate=!0}this.uniforms.coverOrigin.value.set(t*Qo,a*Qo)}install(t){if(t.epoch!==this.world.epoch)return;if(this.pending.delete(t.key),t.error){this.lastError=t.error,this.failed.set(t.key,(this.failed.get(t.key)??0)+1),this.failedAt.set(t.key,performance.now());return}this.failed.delete(t.key),this.failedAt.delete(t.key),this.onPatch?.(t.patch);const{level:a,terrain:o,ribbons:s,water:r,blocks:n,bridges:i=[],cover:c,bounds:l,trees:f}=t.patch,d=new Xa,h=this.shared[a];d.matrixAutoUpdate=!1;const u=(T,A,k={})=>{if(!T.index.length)return null;const E=new ze;E.setAttribute("position",new pe(T.position,3));for(const[I,[B,P]]of Object.entries(k))E.setAttribute(I,new pe(B,P,B instanceof Uint8Array));E.setIndex(new pe(T.index,1)),T.normal?E.setAttribute("normal",new pe(T.normal,4,!0)):E.computeVertexNormals(),El(E);const R=new $e(E,A);return R.matrixAutoUpdate=!1,d.add(R),R},p=i2(Wi(c.data,c.size)),g=this.terrain(a,p,l),v=u(o,g);v&&(v.renderOrder=4+a);const m=u(s,h.ribbon,{shade:[s.shade,3]}),x=u(r,h.water,{aTone:[r.tone,4]}),b=new Map;for(const[T,A]of[[h.block,n],[h.bridge,i]])for(const k of A){const E=`${Math.floor(k.tx/2)},${Math.floor(k.tz/2)}`+(T===h.bridge?" span":"");b.has(E)||b.set(E,{material:T,list:[]}),b.get(E).list.push(k)}const M=[...b.values()].map(({material:T,list:A})=>{const k=A.reduce((S,F)=>S+F.position.length/3,0),E=new Float32Array(k*3),R=new Int8Array(k*4),I=new Uint8Array(k*4),B=[];let P=0;for(const S of A){const F=S.position.length/3;E.set(S.position,P*3),R.set(S.normal,P*4),I.set(S.color,P*4),B.push({key:`${S.tx},${S.tz}`,start:P,count:F}),P+=F}const O=new ze;O.setAttribute("position",new pe(E,3)),O.setAttribute("normal",new pe(R,4,!0)),O.setAttribute("color",new pe(I,4,!0)),El(O).setIndex(new pe(new Uint32Array(k),1));const w=new $e(O,T);return w.matrixAutoUpdate=!1,d.add(w),{mesh:w,ranges:B,shown:null}});for(const[T,A]of[[o,v],[s,m],[r,x]])if(A&&T?.cells?.length&&og){A.material=[A.material],A.geometry.addGroup(0,T.index.length,0);const k=[];for(let E=0;E<T.cells.length;E+=4)k.push({key:a?`0:${T.cells[E]},${T.cells[E+1]}`:`${T.cells[E]},${T.cells[E+1]}`,start:T.cells[E+2],count:T.cells[E+3]});M.push({mesh:A,cells:k,mixed:T.mixed,shown:null})}const[y,C]=t.key.split(":")[1].split(",").map(Number);this.patches.set(t.key,{key:t.key,level:a,px:y,pz:C,group:d,texture:p,own:g,bounds:l,parts:M,solids:new Map(a?[]:n.map(T=>[`${T.tx},${T.tz}`,{solid:T.solid}])),ground:{heights:lg(o.position,[73,65][a]),side:[73,65][a]}}),f?.length&&this.trees?.addTile(t.key,f),this.root.add(d),this.dirty=!0,this.onInstall?.(d)}standIns(){const t=new ze,a=(r,n,i=Float32Array,c=!1)=>t.setAttribute(r,new pe(new i(3*n),n,c));a("position",3),a("normal",4,Int8Array,!0),a("color",4,Uint8Array,!0),a("shade",3),a("aTone",4),t.setIndex([0,1,2]),t.boundingSphere=new wo(new V,0);const o=new Xa;o.name="far looks",o.visible=!1;const s=Wi(new Uint8Array(8),1);for(const r of[0,1])for(const n of[...Object.values(this.shared[r]),this.terrain(r,s,[0,0,1,1])]){const i=new $e(t,n);Object.assign(i,{frustumCulled:!1,matrixAutoUpdate:!1}),o.add(i)}return o}drop(t){const a=this.patches.get(t);a&&(this.patches.delete(t),this.root.remove(a.group),a.group.traverse(o=>o.geometry?.dispose()),a.own.dispose(),a.texture.dispose(),this.trees?.removeTile(t),this.dirty=!0)}}function El(e){e.computeBoundingSphere();for(const t of[...Object.values(e.attributes),...e.index?[e.index]:[]])t.onUpload(ig);return e}function ig(){this.array=null}function lg(e,t){const a=new Float32Array(t*t);for(let o=0;o<a.length;o++)a[o]=e[o*3+1];return a}const cg=[[-1,-1],[1,-1],[1,1],[-1,1]];function fg(e){const t=[];for(let a=0;a<e.length;a+=8){const[o,s,r,n,i,c,l,f]=e.subarray(a,a+8),d=cg.map(([p,g])=>[o+p*i*r-g*c*n,s+p*i*n+g*c*r]),h=d.map(p=>p[0]),u=d.map(p=>p[1]);t.push({type:"prism",ring:d,y0:l,y1:f,kind:"building",provisional:!0,box:[Math.min(...h),Math.min(...u),Math.max(...h),Math.max(...u)]})}return t}export{kg as A,Ig as B,qg as C,H2 as D,dn as E,Yg as F,W2 as G,$g as H,Pg as I,Xg as V,c5 as a,l5 as b,zg as c,Lg as d,a3 as e,d5 as f,Nd as g,Tu as h,Rs as i,jg as j,Ng as k,f5 as l,Gg as m,Qg as n,Og as o,Ep as p,Hg as q,Wg as r,Jg as s,Ug as t,Fg as u,_g as v,er as w,Zg as x,Vg as y,Kg as z};
