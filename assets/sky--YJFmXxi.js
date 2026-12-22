import{a_ as Ie,az as se,as as ue,L as me,aJ as He,a$ as ee,a3 as _,b0 as Te,M as pe,H as ve,ab as Ce,b1 as Ge,b2 as Fe,i as Pe,V as re,S as Ue,t as ke,b3 as Ne,z as fe,b4 as Be}from"./three.module-BDt1qZaX.js";import{t as Oe,c as he,v as ge,f as Me}from"./season-CdAxRv0u.js";import{b as Ve,c as we}from"./season-shade-CMZajEl-.js";import{e as Y}from"./environment-CslNUQe0.js";class We extends Ie{constructor(a){super(a),this.type=se}parse(a){const s=function(i,f){switch(i){case 1:throw new Error("THREE.HDRLoader: Read Error: "+(f||""));case 2:throw new Error("THREE.HDRLoader: Write Error: "+(f||""));case 3:throw new Error("THREE.HDRLoader: Bad File Format: "+(f||""));default:case 4:throw new Error("THREE.HDRLoader: Memory Error: "+(f||""))}},H=function(i,f,p){f=f||1024;let h=i.pos,e=-1,r=0,u="",t=String.fromCharCode.apply(null,new Uint16Array(i.subarray(h,h+128)));for(;0>(e=t.indexOf(`
`))&&r<f&&h<i.byteLength;)u+=t,r+=t.length,h+=128,t=String.fromCharCode.apply(null,new Uint16Array(i.subarray(h,h+128)));return-1<e?(i.pos+=r+e+1,u+t.slice(0,e)):!1},y=function(i){const f=/^#\?(\S+)/,p=/^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/,b=/^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/,h=/^\s*FORMAT=(\S+)\s*$/,e=/^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/,r={valid:0,string:"",comments:"",programtype:"RGBE",format:"",gamma:1,exposure:1,width:0,height:0};let u,t;for((i.pos>=i.byteLength||!(u=H(i)))&&s(1,"no header found"),(t=u.match(f))||s(3,"bad initial token"),r.valid|=1,r.programtype=t[1],r.string+=u+`
`;u=H(i),u!==!1;){if(r.string+=u+`
`,u.charAt(0)==="#"){r.comments+=u+`
`;continue}if((t=u.match(p))&&(r.gamma=parseFloat(t[1])),(t=u.match(b))&&(r.exposure=parseFloat(t[1])),(t=u.match(h))&&(r.valid|=2,r.format=t[1]),(t=u.match(e))&&(r.valid|=4,r.height=parseInt(t[1],10),r.width=parseInt(t[2],10)),r.valid&2&&r.valid&4)break}return r.valid&2||s(3,"missing format specifier"),r.valid&4||s(3,"missing image size specifier"),r},z=function(i,f,p){const b=f;if(b<8||b>32767||i[0]!==2||i[1]!==2||i[2]&128)return new Uint8Array(i);b!==(i[2]<<8|i[3])&&s(3,"wrong scanline width");const h=new Uint8Array(4*f*p);h.length||s(4,"unable to allocate buffer space");let e=0,r=0;const u=4*b,t=new Uint8Array(4),w=new Uint8Array(u);let U=p;for(;U>0&&r<i.byteLength;){r+4>i.byteLength&&s(1),t[0]=i[r++],t[1]=i[r++],t[2]=i[r++],t[3]=i[r++],(t[0]!=2||t[1]!=2||(t[2]<<8|t[3])!=b)&&s(3,"bad rgbe scanline format");let D=0,g;for(;D<u&&r<i.byteLength;){g=i[r++];const G=g>128;if(G&&(g-=128),(g===0||D+g>u)&&s(3,"bad scanline data"),G){const v=i[r++];for(let M=0;M<g;M++)w[D++]=v}else w.set(i.subarray(r,r+g),D),D+=g,r+=g}const k=b;for(let G=0;G<k;G++){let v=0;h[e]=w[G+v],v+=b,h[e+1]=w[G+v],v+=b,h[e+2]=w[G+v],v+=b,h[e+3]=w[G+v],e+=4}U--}return h},E=function(i,f,p,b){const h=i[f+3],e=Math.pow(2,h-128)/255;p[b+0]=i[f+0]*e,p[b+1]=i[f+1]*e,p[b+2]=i[f+2]*e,p[b+3]=1},P=function(i,f,p,b){const h=i[f+3],e=Math.pow(2,h-128)/255;p[b+0]=ee.toHalfFloat(Math.min(i[f+0]*e,65504)),p[b+1]=ee.toHalfFloat(Math.min(i[f+1]*e,65504)),p[b+2]=ee.toHalfFloat(Math.min(i[f+2]*e,65504)),p[b+3]=ee.toHalfFloat(1)},T=new Uint8Array(a);T.pos=0;const B=y(T),x=B.width,R=B.height,C=z(T.subarray(T.pos),x,R);let X,Z,V;switch(this.type){case ue:V=C.length/4;const i=new Float32Array(V*4);for(let p=0;p<V;p++)E(C,p*4,i,p*4);X=i,Z=ue;break;case se:V=C.length/4;const f=new Uint16Array(V*4);for(let p=0;p<V;p++)P(C,p*4,f,p*4);X=f,Z=se;break;default:throw new Error("THREE.HDRLoader: Unsupported type: "+this.type)}return{width:x,height:R,data:X,header:B.string,gamma:B.gamma,exposure:B.exposure,type:Z,colorSpace:He,minFilter:me,magFilter:me,generateMipmaps:!1,flipY:!0}}setDataType(a){return this.type=a,this}}const be=`
  // Forward scattering through the warm layer at sunrise and sunset.
  // The horizon chroma follows the weather and fades away under cloud.
  float warmth = smoothstep(.18,.98,toward.r-toward.b);
  float scatter = max(0.,dot(dir.xz,sun));
  scatter *= scatter;
  scatter *= scatter;
  float air = 1.77 + 5.3 * warmth * scatter * scatter;
  thick += min(fogDensity,.00016) * d * air / (1. + .0036*d + .014*abs(climb));
`,qe=`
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
`,je=`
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
`,tt=`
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
`,at=`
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
  ${be}
  vec3 through = exp( -max( 0.0, thick ) * vec3( .76, .98, 1.32 ) ) * ( 1.0 - smoothstep( 9500.0, 13400.0, d ) );
  float facing = .5 + .5 * dot( normalize( dir.xz + 1e-5 ), normalize( sun + 1e-5 ) );
  facing *= facing;
  vHazeKeep = through;
  vHazeAdd = mix( mix( fogColor, toward, facing ), mix( highAway, highToward, facing ), smoothstep( .0, .17, dir.y ) ) * ( 1.0 - through );
}
#endif
`,ot=`
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying vec3 vHazeKeep;
  varying vec3 vHazeAdd;
  vec3 hazeOver( vec3 colour, vec3 toward, vec3 highAway, vec3 highToward, vec2 sun ) { return colour * vHazeKeep + vHazeAdd; }
#endif
`;function $e(){if(_.userInstalled)return;_.userInstalled=!0;const n=_.lights_fragment_begin,a=n.indexOf("#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )"),o=n.indexOf("#pragma unroll_loop_end",a),c=n.indexOf("#endif",o)+6;_.lights_fragment_begin=n.slice(0,a)+qe+n.slice(c),_.shadowmap_pars_fragment+=je,_.lights_fragment_begin=_.lights_fragment_begin.replace("vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );","vec3 irradiance = vec3( 0.0 );"),_.lights_pars_begin+=`
#define HAS_SUN
${Oe}${Ve}`,_.lights_physical_fragment=we(!0)+_.lights_physical_fragment,_.lights_lambert_fragment=we(!1)+_.lights_lambert_fragment;const d=_.lights_fragment_begin.indexOf("#if ( NUM_RECT_AREA_LIGHTS > 0 )"),m=_.lights_fragment_begin.indexOf("#if defined( RE_IndirectDiffuse )");_.lights_fragment_begin=_.lights_fragment_begin.slice(0,d)+`
#if NUM_RECT_AREA_LIGHTS > 3 && defined( RE_Direct )
  if ( rectAreaLights[ 3 ].color.x > 0.0 ) reflectedLight.directDiffuse += lampLight( geometryPosition, geometryNormal, BRDF_Lambert( material.diffuseColor ) );
#endif
`+_.lights_fragment_begin.slice(m),_.lights_fragment_maps=_.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );",""),_.tonemapping_pars_fragment=_.tonemapping_pars_fragment.replace("color = ACESOutputMat * color;","color = ACESOutputMat * color; { float most = max( color.r, max( color.g, color.b ) ), least = min( color.r, min( color.g, color.b ) ); color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.26 - .26 * clamp( ( most - least ) / max( most, 1e-3 ), 0.0, 1.0 ) ); color = mix( color, dot( color, vec3( .2126, .7152, .0722 ) ) * vec3( .76, .95, 1.62 ), .42 * smoothstep( 1.25, 1.7, toneMappingExposure ) * ( 1.0 - smoothstep( .03, .3, most ) ) * ( 1.0 - smoothstep( .15, .6, ( color.r - color.b ) / max( most, 1e-3 ) ) ) ); }"),_.fog_pars_vertex=`
#ifdef USE_FOG
 varying vec3 vHaze;
#endif
`,_.fog_vertex=`
#ifdef USE_FOG
 vHaze = mvPosition.xyz;
#endif
`,_.fog_pars_fragment=`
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
    ${be}
    // Where the drawn country ends the air closes over it.
    vec3 through = exp( -max( 0.0, thick ) * vec3( .76, .98, 1.32 ) ) * ( 1.0 - smoothstep( 9500.0, 13400.0, d ) );
    float facing = .5 + .5 * dot( normalize( dir.xz + 1e-5 ), normalize( sun + 1e-5 ) );
    facing *= facing;
    vec3 haze = mix( mix( fogColor, toward, facing ), mix( highAway, highToward, facing ), smoothstep( .0, .17, dir.y ) );
    return colour * through + haze * ( 1.0 - through );
  }
#endif
`,_.fog_fragment="",_.opaque_fragment+=`
#ifdef USE_FOG
  #if defined( HAS_SUN ) && NUM_DIR_LIGHTS > 0 && NUM_RECT_AREA_LIGHTS > 3
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, ambientLightColor, rectAreaLights[ 0 ].color, rectAreaLights[ 1 ].color, vec2( cos( rectAreaLights[ 3 ].color.z ), sin( rectAreaLights[ 3 ].color.z ) ) );
  #else
    gl_FragColor.rgb = hazeOver( gl_FragColor.rgb, fogColor, fogColor, fogColor, vec2( 1.0, 0.0 ) );
  #endif
#endif
`}const ae=fe.degToRad,ye=fe.radToDeg,Se=10.2,S=(n,a,o)=>{const c=Math.max(0,Math.min(1,(o-n)/(a-n)));return c*c*(3-2*c)},O=(n,a,o)=>n.map((c,d)=>c+(a[d]-c)*o),de=[[-90,[.0052,.0082,.0175],[.0165,.0185,.0275],[.0165,.0185,.0275]],[-14,[.006,.0098,.0215],[.0185,.0215,.034],[.034,.03,.037]],[-8,[.008,.019,.054],[.034,.049,.088],[.23,.09,.072]],[-4,[.015,.042,.118],[.104,.105,.17],[.78,.236,.099]],[0,[.028,.077,.205],[.275,.168,.235],[1.47,.33,.105]],[4,[.042,.117,.302],[.38,.259,.34],[1.79,.602,.191]],[10,[.069,.188,.49],[.418,.434,.56],[1.48,.846,.42]],[20,[.103,.274,.62],[.48,.57,.72],[1.02,.92,.78]],[90,[.105,.288,.64],[.48,.59,.75],[.95,.92,.86]]],_e=[[-5,[1,.42,.18],0],[0,[1,.46,.2],.36],[3,[1,.47,.19],1.85],[8,[1,.61,.32],2.92],[16,[1,.768,.53],3.52],[30,[1,.898,.735],3.76],[40,[1,.94,.824],3.84],[90,[1,.96,.885],3.94]],xe={colour:[.6,.73,1],strength:.62};function Ae(n,{height:a,rain:o,tempC:c},d,m,s=0){const I=S(350,3100,a),A=1-S(0,24,n),l=1-S(-12,-3,n),L=S(.8,3.5,o)*(.65+.35*S(-5,22,c))*(1-.55*I),H=.7*L+.3*d,y=(1-.21*I+.31*H)*(1+A*(.09+.18*H)),z=1+.12*I-.2*H-.055*A,E=m*(.75+.25*m),P=(1+.2*(1-S(4,18,n))+.7*(1-S(-9,5,n)))*(1-.13*E*S(-2,14,n)-.28*E*l),T=A*S(-10,-2,n),B=(1+.95*(1-S(0,22,n))+.48*T+3.45*l)*(1-.3*E*l)*(1-(.16+.19*T)*S(-3,5,n)*(1-s)+.08*l),x=(1-L)*(.28+.47*I)*(1-s),R=.32*L+(1-.32*L)*s,C=1-.18*L*(1-s)-.91*s;return{density:y,contrast:z,white:E,exposure:P,ambient:B,night:l,cover:R,thin:x,direct:C,extinction:.00165*s*s}}function oe(n,a,o){let c=1;for(;c<n.length-1&&n[c][0]<a;)c++;const d=n[c-1],m=n[c],s=Math.max(0,Math.min(1,(a-d[0])/(m[0]-d[0])));return Array.isArray(d[o])?O(d[o],m[o],s):d[o]+(m[o]-d[o])*s}const Ee=n=>{const a=n*365;return 12.15+.85*S(60,92,a)*(1-S(288,320,a))};function ze(n,a=40,o=Me()){return Re(a,ge(o),ae((n-Ee(o))*15))}function Re(n,a,o){const c=ae(n),d=Math.sin(c)*Math.sin(a)+Math.cos(c)*Math.cos(a)*Math.cos(o),m=Math.asin(d),s=Math.atan2(Math.sin(o),Math.cos(o)*Math.sin(c)-Math.tan(a)*Math.cos(c))+Math.PI;return{elevation:ye(m),azimuth:ye(s)%360}}function Le(n,a=40,o=Me(),c=Y.season.lon){const d=2*Math.PI*(12*o-c/10800),m=2*Math.PI*(o-80/365)+d,s=ae(23.44*Math.sin(m)+5.1*Math.sin(m+.8)),I=ae((n-Ee(o))*15)-d,A=Math.sin(s)*Math.sin(ge(o))+Math.cos(s)*Math.cos(ge(o))*Math.cos(d),l=fe.clamp((1-A)/2,0,1),L=Re(a,s,I);return{...L,lit:l,strength:Math.pow(l,1.55)*S(0,14,L.elevation)}}const ne=(n,a)=>{const o=ae(n),c=ae(a);return new re(Math.cos(o)*Math.sin(c),Math.sin(o),-Math.cos(o)*Math.cos(c))};function Ke(n){const{data:a,width:o,height:c}=n.image,d=a instanceof Uint16Array,m=(y,z,E)=>{const P=a[(z*o+y)*4+E];return d?ee.fromHalfFloat(P):P};let s=-1,I=0,A=0;for(let y=0;y<c/2;y+=2)for(let z=0;z<o;z+=2){const E=m(z,y,0)+m(z,y,1)+m(z,y,2);E>s&&(s=E,I=z,A=y)}const l=(I+.5)/o*Math.PI*2,L=(y,z,E,P)=>{const T=[];for(let x=Math.floor((.5-P/180)*c);x<(.5-E/180)*c;x++)for(let R=0;R<o;R+=3){let C=Math.abs(R/o*Math.PI*2-y);C=Math.min(C,Math.PI*2-C),C<=z&&T.push([m(R,x,0),m(R,x,1),m(R,x,2)].map(X=>Math.min(4,X)))}T.sort((x,R)=>R[2]/(R[0]+.01)-x[2]/(x[0]+.01));const B=T.slice(Math.floor(T.length*.08),Math.ceil(T.length*.6));return[0,1,2].map(x=>B.reduce((R,C)=>R+C[x],0)/Math.max(1,B.length))},H=l+Math.PI>Math.PI*2?l-Math.PI:l+Math.PI;return{elevation:(.5-(A+.5)/c)*Math.PI,columnAzimuth:l,peak:s,toward:L(l,.8,.4,4),away:L(H,1.4,.4,4),highToward:L(l,.8,7,12),highAway:L(H,1.4,7,12)}}function De(n,a){const{width:o,height:c,data:d}=n.image;if(a.peak<24)return;const m=a.columnAzimuth*o/(2*Math.PI),s=(.5-a.elevation/Math.PI)*c,I=c*.055,A=Math.min(o/2,I*o/(2*c*Math.max(.05,Math.cos(a.elevation)))),{fromHalfFloat:l,toHalfFloat:L}=ee;for(let H=Math.max(0,Math.floor(s-I));H<Math.min(c,s+I);H++)for(let y=-Math.floor(A);y<=A;y++){const z=(y/A)**2+((H+.5-s)/I)**2;if(z>=1)continue;const E=(H*o+(Math.floor(m)+y+o)%o)*4,P=l(Math.max(d[E],d[E+1],d[E+2]));if(P<=1.25)continue;const B=1+((1.25+.54*(1-Math.exp(-(P-1.25)/.54)))/P-1)*(1-S(.15,1,z));for(let x=E;x<E+3;x++)d[x]=L(l(d[x])*B)}}const Ye=`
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
}`;async function Xe(n,a,{url:o,hour:c=Se,lat:d=40}){const m=await new We().setDataType(se).loadAsync(o);m.mapping=Te,m.minFilter=m.magFilter=me,m.generateMipmaps=!1;const s=Ke(m),I=s.columnAzimuth-Math.PI;De(m,s),$e();const A=()=>new re,l={map:{value:m},turn:{value:0},day:{value:1},night:{value:0},dusk:{value:0},white:{value:0},sun:{value:A()},moon:{value:A()},zenith:{value:A()},away:{value:A()},toward:{value:A()},contrast:{value:1},thin:{value:0},cover:{value:0},lunar:{value:0},lowAway:{value:A()},lowToward:{value:A()},highAway:{value:A()},highToward:{value:A()}},L="varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0);gl_Position=p.xyww;}",H=e=>new Ue({side:ke,depthWrite:!1,fog:!1,uniforms:l,vertexShader:L,fragmentShader:Ye+e}),y=new pe(new ve(1,48,24),H(`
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
    }`));y.frustumCulled=!1,y.renderOrder=1e3;const z=n.getContext?.(),E=z?.getExtension("WEBGL_debug_renderer_info");if(E&&/Direct3D11/.test(z.getParameter(E.UNMASKED_RENDERER_WEBGL))){const e=y.geometry.attributes.position;y.onAfterRender=()=>{e.updateRanges.length||(e.addUpdateRange(0,e.itemSize),e.needsUpdate=!0)}}a.add(y);const P=new Ce,T=new pe(new ve(1,32,16),H(`
    varying vec3 vDir;
    void main(){
      vec3 d=normalize(vDir),c=min(skyColour(vec3(d.x,abs(d.y),d.z)),vec3(6.));
      vec3 ground=mix(away,zenith,.4)*mix(vec3(.34,.35,.29),vec3(.82,.84,.87),white);
      gl_FragColor=vec4(mix(ground,c,smoothstep(-.06,.02,d.y)),1.);
    }`));T.frustumCulled=!1,P.add(T);const B=new Ne(n),x=new Ge,R=new Fe(16777215,1);x.intensity=1,a.add(x,R);let C=null;const X=[];{const{data:e,width:r,height:u}=m.image,t=(w,U,D)=>Math.min(6,ee.fromHalfFloat(e[(U*r+w)*4+D]));for(let w=8;w<u;w+=24)for(let U=8;U<r;U+=24)X.push({e:(.5-(w+.5)/u)*Math.PI,a:((U+.5)/r-.5)*Math.PI*2,p:[t(U,w,0),t(U,w,1),t(U,w,2)]})}const Z=new Array(9).fill(0),V=new re;let i=0,f,p;function b(e){const r=x.sh.coefficients;for(const g of r)g.set(0,0,0);let u=0;const t=e.sun.x,w=e.sun.z,U=Math.hypot(t,w)||1,D=[.212,.197,.166].map((g,k)=>(g+([.7,.725,.76][k]-g)*i)*(e.day+(1-e.day)*(e.away[k]*.5+e.zenith[k])*.9));for(const g of X){const k=Math.cos(g.e),G=g.a-e.turn;V.set(k*Math.cos(G),Math.sin(g.e),k*Math.sin(G));let v=D;if(g.e>=0){v=g.p.map((q,F)=>Math.max(0,e.away[F]+(q-e.away[F])*e.contrast));const M=Math.max(0,Math.min(1,.5+.5*(Math.cos(G)*t+Math.sin(G)*w)/U)),W=Math.pow(Math.max(0,1-V.y),3.2),te=(1-S(1.02,1.75,g.p[2]/Math.max(g.p[0],.01)))*S(.02,.16,V.y),N=Math.min(1.6,(g.p[0]+g.p[1]+g.p[2])/3);if(v=v.map((q,F)=>q*([.54,.87,1.1][F]+[.5,.156,-.1][F]*te)),e.day<1||e.thin*te>0){const q=O(e.zenith,O(e.away,e.toward,M*M*.95),W);if(e.day<1){const F=S(.42,1.36,N),K=l.dusk.value,ce=O(e.away.map(Q=>Q*.84),e.toward.map(Q=>Q*1.12),Math.pow(M,1.5)).map((Q,J)=>{const ie=Q*(.21+.78*N);return ie+K*(1-F)*(ie*[-.47,-.41,-.15][J]+e.zenith[J]*.21)+e.toward[J]*F*K*(.19+.72*M*M)});v=O(O(q,ce,te*.82*e.contrast*(1-e.night*.35)),v,e.day)}v=O(v,q,e.thin*te*(1-Math.pow(Math.max(0,V.dot(e.sun)),90)))}v=O(v,e.away.map((q,F)=>q*[.78,.86,.96][F]*(.58+.28*N+.12*W)),e.cover)}Be.getBasisAt(V,Z);for(let M=0;M<9;M++)r[M].x+=Z[M]*v[0]*k,r[M].y+=Z[M]*v[1]*k,r[M].z+=Z[M]*v[2]*k;u+=k}for(const g of r)g.multiplyScalar(4*Math.PI/u)}const h={dome:y,info:s,texture:m,probe:x,sun:new re,light:{direction:new re,colour:new Pe,intensity:0},environment:null,hour:c,night:0,exposure:1,ambient:1,setHour(e,r=d){h.hour=Y.uHour.value=(e%24+24)%24,d=r;const u=ze(h.hour,d),t=u.elevation,w=S(9,25,t),U=S(-9,-1,t)*(1-S(14,30,t)),D=Ae(t,Y.season,Y.season.thaw,Y.uSnow.value,Y.weather.cloud),{night:g,contrast:k,thin:G,cover:v}=D;a.fog?.isFogExp2&&(a.fog.density!==p&&(f=a.fog.density),a.fog.density=p=f*D.density+D.extinction);const M=ne(t,u.azimuth),W=Le(h.hour,d),te=ne(W.elevation,W.azimuth),N={sun:M,day:w,night:g,contrast:k,thin:G,cover:v,zenith:oe(de,t,1),away:oe(de,t,2),toward:oe(de,t,3),turn:I-Math.atan2(M.z,M.x)};h.moon=W,l.thin.value=G,l.cover.value=v,l.lunar.value=W.strength*(1-v),l.contrast.value=k,l.turn.value=N.turn,l.day.value=w,l.night.value=g,l.dusk.value=U,l.sun.value.copy(M),l.moon.value.copy(te),l.zenith.value.set(...N.zenith),l.away.value.set(...N.away),l.toward.value.set(...N.toward),h.sun.copy(M),h.cloudCover=v;const q=j=>O(N.zenith,j,.55),F=[O(N.away,s.away,w),O(N.toward,s.toward,w)],K=[O(q(N.away),s.highAway,w),O(q(N.toward),s.highToward,w)];for(const j of[F,K])j[0]=j[0].map(($,le)=>$*(1+[-.16,.025,.14][le]*w)),j[1]=j[1].map(($,le)=>$*(1+[.11,.04,-.045][le]*w));const ce=N.away.map((j,$)=>j*[.78,.86,.96][$]);for(const j of[F,K])for(let $=0;$<2;$++)j[$]=O(j[$],ce,v);l.lowAway.value.set(...F[0]),l.lowToward.value.set(...F[1]),l.highAway.value.set(...K[0]),l.highToward.value.set(...K[1]),a.fog?.color.setRGB(...F[0]),R.color.setRGB(...F[1]),he[3].b=Math.atan2(M.z,M.x),he[0].setRGB(...K[0]),he[1].setRGB(...K[1]);const Q=oe(_e,t,2)*S(-3.5,0,t),J=t>-3.5;h.light.direction.copy(J?ne(Math.max(t,5),u.azimuth):ne(Math.max(W.elevation,5),W.azimuth)),J?h.light.colour.setRGB(...oe(_e,t,1)):h.light.colour.setRGB(...xe.colour),h.light.intensity=D.direct*(J?Q:xe.strength*W.strength*S(-3.5,-9,t)),h.night=g,h.exposure=D.exposure,h.ambient=D.ambient,i=l.white.value=D.white,Y.uNight.value=1-S(-5,4,t),Y.uSun.value.copy(h.light.direction),Y.uSunColor.value.copy(h.light.colour).multiplyScalar(D.direct*(J?1:W.strength)),b(N);const ie=C;C=B.fromScene(P,0,.1,10),a.environment=h.environment=C.texture,ie?.dispose()}};return h.setHour(c,d),h}const rt=Object.freeze(Object.defineProperty({__proto__:null,DEFAULT_HOUR:Se,atmosphereAt:Ae,createSky:Xe,moonAt:Le,removeSolarDisc:De,sunAt:ze},Symbol.toStringTag,{value:"Module"}));export{Se as D,at as H,tt as a,ot as b,Xe as c,rt as d,ze as s};
