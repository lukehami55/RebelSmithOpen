import{U as x}from"./three.module-DH7d95lX.js";import{e as h}from"./environment-D0HRJmcx.js";import{bR as J,bi as Q,r as I,aH as Y,bK as Z,aW as ee,bJ as te,bS as b,bg as ae,bh as oe,z as ne,V as se,bC as ie,b as le,b6 as re,_ as ce,h as de,bL as fe,aS as ue,a4 as ve}from"./three.core-BBrhtGRr.js";const m=896,u=896,A=16,L=512,W=u+L,D=(m-L)/2,k=Array.from({length:8},()=>{const e=new J(16777215,1,.01,.01);return e.name="uniform carrier",e}),y=k.map(e=>e.color),he=`
in vec3 position;
in vec4 place;in vec4 tone;in vec4 aim;
uniform vec3 field;
out vec2 vAt;out vec4 vTone;flat out vec4 vPlace;flat out vec4 vAim;
void main() {
  vTone=tone;vPlace=place;vAim=aim;
  vec2 q=position.xz*2.;
  // A beam's card runs from the bumper forward; a lamp's is centred beneath it; an aimed lamp's about where it is aimed.
  vec2 at=aim.z>1.5?aim.xy*aim.w+q*place.w:aim.z>0.?vec2(aim.y,-aim.x)*q.x*place.w*.3+aim.xy*(q.y*.5+.5)*place.w:q*place.w;
  vAt=place.xz+at;
  gl_Position=vec4((vAt-field.xy)/${m.toFixed(1)}*2.-1.,0.,1.);
}`,pe=`
precision highp float;
in vec2 vAt;in vec4 vTone;flat in vec4 vPlace;flat in vec4 vAim;
uniform vec3 field;
layout(location=0) out vec4 outA;layout(location=1) out vec4 outB;
void main() {
  vec2 to=vPlace.xz-vAt;
  float d=length(to),w;
  if (vAim.z>1.5) {
    // Aimed: brightest where it is pointed, long ahead, short behind, and a little spill at the foot of the pole.
    float s=dot(-to,vAim.xy),x=dot(-to,vec2(vAim.y,-vAim.x)),t=vAim.w,q=distance(vAt,vPlace.xz+vAim.xy*t)/vPlace.w;
    if (q>=1.) discard;
    float along=s>t?max(vPlace.w*.55,t*.6):max(vPlace.w*.25,t*.6),across=vPlace.w*.45+max(0.,s)*.3;
    q=1.-q*q;
    w=(exp(-pow((s-t)/along,2.)-pow(x/across,2.))+.12*exp(-d*d/(vTone.w*vTone.w*.4)))*q*q;
  } else if (vAim.z>0.) {
    // Two overlapping lobes, brightest some metres out, under the dipped cut-off. Never narrower than the map can hold.
    float s=dot(-to,vAim.xy)/vPlace.w,x=dot(-to,vec2(vAim.y,-vAim.x));
    if (s<0. || s>1.) discard;
    float wide=1.4+s*5.2;
    w=(exp(-pow((x-.65)/wide,2.))+exp(-pow((x+.65)/wide,2.)))*.5*smoothstep(.01,.13,s)*pow(1.-s,1.5)*1.25;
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
}`;function Ae({renderer:e,scene:i}){const n=new Q(u,W,{count:2,type:Y,depthBuffer:!1,minFilter:I,magFilter:I,generateMipmaps:!1});x.LTC_FLOAT_1=x.LTC_HALF_1=n.textures[0],x.LTC_FLOAT_2=x.LTC_HALF_2=n.textures[1],i.add(...k);const R={field:{value:new se}},S=new Z().copy(new ee(1,1).rotateX(-Math.PI/2)),K=new te({glslVersion:ie,vertexShader:he,fragmentShader:pe,uniforms:R,depthTest:!1,depthWrite:!1,side:ne,blending:oe,blendEquation:ae,blendSrc:b,blendDst:b,blendSrcAlpha:b,blendDstAlpha:b,transparent:!0}),M=new le(S,K),O=new re,j=new ce(-1,1,1,-1,0,1);M.frustumCulled=!1,O.add(M);let T=0,v=null,r=null,c=0,U=0,E=!0,q=null;function B(o){if(o<=T)return;T=Math.max(512,o*2);const t=v;v=new Float32Array(T*12),t&&v.set(t),r?.dispose?.(),r=new fe(v,12,1),r.setUsage(ue),["place","tone","aim"].forEach((l,s)=>S.setAttribute(l,new ve(r,4,s*4)))}B(1);const z=(o,t,l,s,d,f,g,_,N,C,F=0)=>{B(c+1),v.set([o,t,l,s,d[0]*f,d[1]*f,d[2]*f,g,_,N,C,F],c++*12)},G=new de,H=(o,t,l,s)=>{n.viewport.set(o,t,l,s),n.scissor.set(o,t,l,s),n.scissorTest=!0};return{still(o){c=0;for(const t of o)z(t.x,t.y,t.z,t.r,t.rgb,t.k,t.high,t.ux??0,t.uz??0,t.throw?2:0,t.throw??0);U=c},set shelter(o){q=o},update(o){const t=h.uNight.value>.02,l=y[6].r>.5,s=Math.round(o.x/A)*A-m/2,d=Math.round(o.z/A)*A-m/2,f=Math.round(o.y/64)*64;(t||l)&&(R.field.value.set(s,d,f),y[2].setRGB(s,d,f));let g=0;if(l&&q&&(H(0,u,L,L),g=q.draw(e,n,s+D,d+D,f)?1:0),y[3].setRGB(t?1:0,g,y[3].b),H(0,0,u,u),!t){E||(E=!0,e.setRenderTarget(n),e.clear(),e.setRenderTarget(null));return}E=!1,c=U;for(const a of h.beams)z(a.x,a.y,a.z,a.reach,a.rgb,a.k*h.uNight.value,a.high??2.6,a.ux,a.uz,1);for(const a of h.glows)z(a.x,a.y,a.z,a.r,a.rgb,a.k*h.uNight.value,a.high??2,0,0,0);S.instanceCount=c,r.clearUpdateRanges(),r.addUpdateRange(0,c*12),r.needsUpdate=!0;const{autoClear:_,toneMapping:N}=e,C=e.shadowMap.autoUpdate,F=e.getClearAlpha();e.getClearColor(G),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0),e.setRenderTarget(n),e.render(O,j),e.setRenderTarget(null),e.setClearColor(G,F),Object.assign(e,{autoClear:_,toneMapping:N}),e.shadowMap.autoUpdate=C}}}const ye=`
#if NUM_RECT_AREA_LIGHTS > 3
  vec3 lampLight( vec3 viewPoint, vec3 n ) {
    vec3 p = ( vec4( viewPoint, 0.0 ) * viewMatrix ).xyz + cameraPosition;
    vec2 at = ( p.xz - rectAreaLights[ 2 ].color.xy ) * ${(1/m).toFixed(9)}, q = abs( at * 2.0 - 1.0 );
    float rim = 1.0 - smoothstep( .78, .97, max( q.x, q.y ) );
    if ( rim <= 0.0 ) return vec3( 0.0 );
    at.y *= ${(u/W).toFixed(9)};
    vec4 a = textureLod( ltc_1, at, 0.0 );
    float l = ( a.r + a.g + a.b ) / 3.0;
    if ( l < .0015 ) return vec3( 0.0 );
    vec3 b = textureLod( ltc_2, at, 0.0 ).xyz / l, wn = ( vec4( n, 0.0 ) * viewMatrix ).xyz;
    float above = a.a / l + rectAreaLights[ 2 ].color.z - p.y;
    // Lamps are cut off upward: what stands higher than the lens gets none of it.
    // Nor what lies well below the ground the lamps stand on: the road under a bridge, the floor under a deck lamp.
    float high = textureLod( ltc_2, at, 0.0 ).w / l;
    float under = smoothstep( -.5, .7, above ) * ( 1.0 - smoothstep( 17.0, 25.0, above ) ) * ( 1.0 - smoothstep( high + 3.0, high + 6.5, above ) );
    vec3 to = normalize( vec3( b.x * b.z, max( above, .5 ), b.y * b.z ) );
    // Where pools pile up (a lit field, a lot under many heads) the eye takes them in as a film does: a soft shoulder, never white, the hue kept.
    float most = max( a.r, max( a.g, a.b ) ), over = max( 0.0, most - .7 );
    a.rgb *= ( .7 + over / ( 1.0 + over * .9 ) ) / max( most, .7 );
    return a.rgb * rim * under * max( 0.0, dot( wn, to ) * .84 + .16 ) / max( .34, to.y * .84 + .16 );
  }
#endif
`,p=new Set,P=new WeakMap,me=e=>e===10||e===12?e:5;function V(e){e.defines&&"SEASON_LEAN"in e.defines||(P.set(e,e.defines?.SEASON),e.defines={...e.defines,SEASON_LEAN:""},e.defines.SEASON!==void 0&&(e.defines.SEASON=me(e.defines.SEASON)),e.needsUpdate=!0)}function X(e){if(!e.defines||!("SEASON_LEAN"in e.defines))return;const i={...e.defines};delete i.SEASON_LEAN,P.get(e)!==void 0&&(i.SEASON=P.get(e)),e.defines=i,e.needsUpdate=!0}let w="lean";const we=e=>e.wet===0&&e.autumn===0&&e.litter===0&&e.dormant===0&&Math.max(e.snow,e.hills)<=.002&&(!$||e.leaf===1&&e.bloom===0);let $=!1;function Le(e,i="season"){return i==="leaf"&&($=!0),w==="lean"&&(e.defines&&delete e.defines.SEASON_LEAN,V(e)),p.has(e)||(p.add(e),e.addEventListener("dispose",function n(){p.delete(e),e.removeEventListener("dispose",n)})),e}const Se=()=>w!=="full";function Te(e,i=()=>!0){for(const n of p)i(n)&&(e?V:X)(n)}function Ee(){if(w!=="full"){w="full";for(const e of p)X(e)}}const qe=e=>w==="full"||we(e);export{m as F,ye as L,W as R,L as S,Ae as a,qe as b,y as c,D as d,Te as f,Ee as g,Se as i,Le as l};
