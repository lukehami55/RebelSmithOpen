import{B as oe,b as K,h as Y,m as ne,D as re,M as se,e as Z,P as ee,a as $,d as te,f as ae,V as A,Q as B,i as ie,N as le,L as ce,ah as de,s as me}from"./three.module-N9gZn8Gn.js";const C=900;function ge(n){const m=new Float32Array(C*4*3),s=new Float32Array(C*4*3),c=new Uint16Array(C*6);for(let r=0;r<C;r++)c.set([0,2,1,1,2,3].map(w=>r*4+w),r*6);const d=new oe,f=new K(m,3),g=new K(s,3);f.setUsage(Y),g.setUsage(Y),d.setAttribute("position",f),d.setAttribute("aInfo",g),d.setIndex(new K(c,1));const i={value:0},h=new ne({color:657931,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:re});h.onBeforeCompile=r=>{r.uniforms.uHead=i,r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 aInfo;uniform float uHead;varying vec2 vMark;`).replace("#include <begin_vertex>",`#include <begin_vertex>
 float old=uHead-aInfo.y;vMark=vec2(aInfo.x*(1.-smoothstep(${(C*.55).toFixed(1)},${(C-4).toFixed(1)},old)),aInfo.z);`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
varying vec2 vMark;`).replace("#include <alphamap_fragment>","float lane=smoothstep(1.,.72,abs(vMark.y))*(.72+.28*step(.25,abs(fract(vMark.y*2.2)-.5)));diffuseColor.a*=vMark.x*lane;if(diffuseColor.a<.004)discard;")},h.customProgramCacheKey=()=>"game-skid";const a=new se(d,h);a.frustumCulled=!1,a.renderOrder=2,a.name="skids",n.add(a);let p=0,M=0;const k=new Map;let t=C,e=-1;function l(r,w,x,u,z,O,D,y,S,E,q){let v=k.get(r);if(v||k.set(r,v={on:!1,x:0,y:0,z:0,s:0,l:[0,0,0],r:[0,0,0]}),q<.06){v.on=!1;return}const j=Math.hypot(y,S)||1,H=S/j*E/2,F=-y/j*E/2,U=.016,L=[w+H,x+U-(z*H+D*F)/Math.max(.3,O),u+F],R=[w-H,x+U+(z*H+D*F)/Math.max(.3,O),u-F];if(!v.on){v.on=!0,v.x=w,v.y=x,v.z=u,v.s=0,v.l=L,v.r=R;return}const Q=Math.hypot(w-v.x,u-v.z);if(!(Q<.22)){if(Q<3){const V=p,_=V*12;p=(p+1)%C,M++,m.set(v.l,_),m.set(v.r,_+3),m.set(L,_+6),m.set(R,_+9);const X=v.s,I=Math.min(1,q)*.62;s.set([X,M,-1,X,M,1,I,M,-1,I,M,1],_),v.s=I,t=Math.min(t,V),e=Math.max(e,V)}else v.s=0;v.x=w,v.y=x,v.z=u,v.l=L,v.r=R}}function o(){if(i.value=M,!(e<0)){for(const r of[f,g])r.clearUpdateRanges(),r.addUpdateRange(t*12,(e-t+1)*12),r.needsUpdate=!0;t=C,e=-1}}function b(){k.clear(),p=M=0,s.fill(0),t=0,e=C-1,o()}return{add:l,update:o,clear:b,lift:r=>{const w=k.get(r);w&&(w.on=!1)},dispose(){n.remove(a),d.dispose(),h.dispose()}}}function W(n,m){const s=new Uint8Array(n*n*4);for(let d=0;d<n;d++)for(let f=0;f<n;f++){const g=(f+.5)/n*2-1,i=(d+.5)/n*2-1,[h,a,p,M]=m(g,i);s.set([h,a,p,M].map(k=>Math.round(Math.max(0,Math.min(1,k))*255)),(d*n+f)*4)}const c=new le(s,n,n);return c.magFilter=ce,c.minFilter=de,c.generateMipmaps=!0,c.colorSpace=me,c.needsUpdate=!0,c}const P=(n,m)=>{const s=Math.atan2(m,n);return Math.sin(s*5+1)*.07+Math.sin(s*11)*.05+Math.sin(s*23+2)*.04},N=(n,m)=>{const s=Math.sin(n*127.1+m*311.7)*43758.5453;return s-Math.floor(s)};function G(n,m){const s=Math.floor(n),c=Math.floor(m),d=n-s,f=m-c,g=a=>a*a*(3-2*a),i=g(d),h=g(f);return(N(s,c)*(1-i)+N(s+1,c)*i)*(1-h)+(N(s,c+1)*(1-i)+N(s+1,c+1)*i)*h}const T=(n,m)=>G(n,m)*.55+G(n*2.1+7,m*2.1)*.3+G(n*4.3,m*4.3+3)*.15;function ue(n,m){const s=Math.hypot(n,m),c=Math.atan2(m,n)/6.2832*13,d=Math.round(c+Math.sin(s*6)*.12),f=Math.abs(c+Math.sin(s*6)*.12-d)*s,g=Math.max(0,1-f*26)*Math.max(0,1-s*(.75+N(d,1)*.6)),i=Math.max(0,1-Math.abs((s*5+N(d,2))%1-.5)*26)*Math.max(0,.8-s)*(N(d,Math.floor(s*5))>.45?1:0);return Math.min(1,g+i*.7)}function J(n){const m=g=>{const i=[0],h=[];for(;i.at(-1)<1;)i.push(i.at(-1)+.035+.14*N(i.length,n*7+g));for(let a=0;a<i.length;a++)h.push(a%2?.012+.05*N(a,n+g*5):.035+.27*N(a,n*3+g)**2);return a=>{let p=0;for(;p<i.length-2&&i[p+1]<a;)p++;const M=(a-i[p])/(i[p+1]-i[p]);return h[p]+(h[p+1]-h[p])*M}},s=m(1),c=m(2),d=m(3),f=m(4);return(g,i)=>{const h=(g+1)/2,a=(i+1)/2,p=Math.min(h-s(a),1-h-c(a),a-d(h)*.8,1-a-f(h));return p>.008?[.012,.013,.015,.96]:p>-.01?[.55,.62,.64,.4]:[.5,.56,.58,0]}}function we(n,{detail:m=1}={}){const s={hole:[140,W(48,(t,e)=>{const l=Math.hypot(t,e)*(1+P(t,e)),o=Math.max(0,1-l*3.6),b=Math.max(0,1-Math.abs(l-.42)*3.4);return o>0?[.02,.02,.02,Math.min(1,o*4)]:[.62,.6,.56,b*.62]})],metal:[80,W(48,(t,e)=>{const l=Math.hypot(t,e)*(1+P(t,e)*.4);return l<.3?[.008,.008,.009,Math.min(1,(.32-l)*20)]:[.6,.6,.62,Math.max(0,1-Math.abs(l-.42)*7)*.85]})],glass:[70,W(128,(t,e)=>{const l=Math.hypot(t,e)*(1+P(t,e)),o=ue(t,e);return l<.13?[.005,.006,.007,1]:[.86,.9,.92,Math.max(o*.9,Math.max(0,.36-l)*1.2)]})],broken:[90,W(128,J(1))],broken2:[90,W(128,J(2))],chip:[70,W(128,(t,e)=>{const l=Math.hypot(t,e)*(1+P(t,e)*.6)+(T(t*4+9,e*4)-.5)*.75,o=T(t*9,e*9+4),b=Math.max(0,1-Math.abs(l-.72)*9),r=.36+.34*o-.2*b;return[r*1.05,r*.96,r*.88,l<.8?Math.min(1,(.8-l)*8)*.96:0]})],scorch:[34,W(160,(t,e)=>{const l=Math.hypot(t,e)*(1+P(t,e)*1.3),o=T(t*6+3,e*6),b=Math.pow(Math.max(0,Math.sin(Math.atan2(e,t)*17+o*5)),3)*.2,r=Math.pow(Math.max(0,1-l+b*(1-l)+(o-.5)*.5),1.5);return[.02+.07*o*Math.max(0,.6-l),.019+.062*o*Math.max(0,.6-l),.018+.054*o*Math.max(0,.6-l),Math.min(.74,r*(.75+.6*o))*Math.min(1,Math.max(0,(1-Math.hypot(t,e))*5))]})],soot:[46,W(160,(t,e)=>{const l=.42+.3*(e+1)*.5+(T(t*3,e*2.2+5)-.5)*.5,o=Math.max(0,1-Math.abs(t)/l)*Math.min(1,(e+1.02)*2.4)*Math.pow(Math.max(0,1-(e+1)*.5),.7),b=T(t*5,e*3.1);return[.016,.015,.014,Math.min(.88,o*(.5+b)*1.15)*Math.min(1,(1-Math.abs(t))*4)]})]},c=new A(0,0,1),d=new A,f=new B,g=new B,i=new Z,h=new A,a=new A,p=new A,M=new A(0,1,0),k={};for(const[t,[e,l]]of Object.entries(s)){const o=Math.max(16,Math.round(e*m)),b=new ee(1,1),r=new $(new Float32Array(o),1);b.setAttribute("aOrder",r);const w=new te({map:l,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),x={value:0};w.onBeforeCompile=z=>{z.uniforms.uHead=x,z.vertexShader=z.vertexShader.replace("#include <common>",`#include <common>
attribute float aOrder;uniform float uHead;varying float vKeep;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vKeep=1.-smoothstep(${(o*.7).toFixed(1)},${(o-1).toFixed(1)},uHead-aOrder);`),z.fragmentShader=z.fragmentShader.replace("#include <common>",`#include <common>
varying float vKeep;`).replace("#include <alphamap_fragment>","diffuseColor.a*=vKeep;")},w.customProgramCacheKey=()=>"game-decal-"+o;const u=new ae(b,w,o);Object.assign(u,{count:0,visible:!1,frustumCulled:!1,renderOrder:3,receiveShadow:!0,name:"decals-"+t}),n.add(u),k[t]={mesh:u,cap:o,aFade:r,uHead:x,n:0,at:new Float32Array(o*3)}}return{add(t,e,l,o,b,r,w,x,u=0,{upright:z=!1,tall:O=1,lift:D=.02}={}){const y=k[t]??k.hole,S=y.n%y.cap;d.set(b,r,w).normalize(),z&&Math.abs(d.y)<.9?(p.crossVectors(M,d).normalize(),a.crossVectors(d,p),i.makeBasis(p,a,d),f.setFromRotationMatrix(i).multiply(g.setFromAxisAngle(c,u))):f.setFromUnitVectors(c,d).multiply(g.setFromAxisAngle(c,u)),i.compose(h.set(e,l,o).addScaledVector(d,D),f,a.set(x,x*O,x)),y.mesh.setMatrixAt(S,i),y.at.set([e,l,o],S*3),y.n++,y.aFade.array[S]=y.n,y.uHead.value=y.n,y.mesh.count=Math.min(y.n,y.cap),y.mesh.visible=!0,y.mesh.instanceMatrix.needsUpdate=!0,y.aFade.needsUpdate=!0},clear(t){for(const e of Object.values(k)){let l=!1;for(let o=0;o<e.mesh.count;o++)t(e.at[o*3],e.at[o*3+1],e.at[o*3+2])&&(i.makeScale(0,0,0),e.mesh.setMatrixAt(o,i),e.at[o*3+1]=-1e6,l=!0);l&&(e.mesh.instanceMatrix.needsUpdate=!0)}},dispose(){for(const t of Object.values(k))n.remove(t.mesh),t.mesh.dispose(),t.mesh.geometry.dispose(),t.mesh.material.map.dispose(),t.mesh.material.dispose()}}}const fe=`
{vec3 ax=instanceMatrix[0].xyz,ay=instanceMatrix[1].xyz,az=instanceMatrix[2].xyz,to=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
vWide=length(ax)*.5;ax=normalize(ax);ay=normalize(ay);az=normalize(az);
vP=position.xy*2.;vWound=vec3(aWound.xy,aWound.w*(1.-smoothstep(uCap*.7,uCap-1.,uHead-aWound.z)));vEye=vec3(dot(to,ax),dot(to,ay),dot(to,az));
vTx=mat3(viewMatrix)*ax;vTy=mat3(viewMatrix)*ay;vTz=mat3(viewMatrix)*az;}
#include <project_vertex>
{vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*max(.6,1.-.3/max(length(mvPosition.xyz),.5)),1.);if (nearer.w>0.) gl_Position.z=nearer.z/nearer.w*gl_Position.w;}`,he=`#include <common>
uniform sampler2D uNoise;varying vec2 vP;varying vec3 vWound,vEye,vTx,vTy,vTz;varying float vWide;vec3 woundN;
vec2 woundHash(vec2 p) {p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
// The slabs asphalt breaks into: {how near its edge, its own number, how far its middle lies from the blow}.
vec3 woundSlab(vec2 p,float g,float seed) {
  vec2 q=p*g+seed*7.3,i=floor(q),f=q-i,at=vec2(0.);float a=9.,b=9.;
  for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++) {vec2 o=vec2(float(x),float(y)),c=o+.15+.7*woundHash(i+o);float d=length(c-f);if (d<a) {b=a;a=d;at=i+c;} else if (d<b) b=d;}
  return vec3(b-a,woundHash(floor(at)+3.7).x,length((at-seed*7.3)/g));
}`,pe=`#include <color_fragment>
{
  vec2 p=vP;float r=length(p),kind=vWound.x,seed=vWound.y;
  if (r>1.) discard;
  woundN=vec3(0.,0.,1.);
  // Read by a level worked out here: the sheet jumps between the slabs, where the card's own guess would leave a hatching.
  vec2 step1=fwidth(p);float level=log2(max(max(step1.x,step1.y)*256.,1e-4));
  vec4 n1=texture2D(uNoise,p*.31+seed),n2=texture2D(uNoise,p*1.15*max(1.,vWide*.4)+seed*1.7),n3=texture2D(uNoise,p*3.7*max(1.,vWide*.4)-seed);
  float out1=smoothstep(1.,.86,r);
  vec3 tint=diffuseColor.rgb;
  if (kind>1.5) { // dust that came down: thickest near the blow, in drifts
    float a=pow(1.-r,1.15)*(.12+1.15*smoothstep(.3,.72,n1.r*.62+n2.g*.42))*(.75+.5*n3.g);
    if (kind>2.5) a=pow(1.-r,.8)*(.2+.9*smoothstep(.34,.7,n1.r*.6+n2.g*.44))*smoothstep(.34,.56,r+(n1.r-.5)*.3)*(.75+.5*n3.g); // on a wall: round the hole, not over it
    diffuseColor=vec4(tint*(.72+.4*n3.g),min(.44,a*.75)*out1);
  } else if (kind>.5) { // earth thrown out of a bowl, clods lying round it
    float w=r+(n1.r-.5)*.34+(n2.g-.5)*.1,ray=texture2D(uNoise,vec2(atan(p.y,p.x)*.9,seed)).b;
    float bowl=smoothstep(.36,.05,w),lip=smoothstep(.62,.42,w)*(1.-bowl);
    vec2 away=p/max(r,.02);
    float slope=(w<.4?1.6*smoothstep(.02,.24,w):-.75*smoothstep(.66,.46,w));
    vec2 lump=vec2(texture2D(uNoise,(p+vec2(.03,0.))*1.9+seed*1.7).g,texture2D(uNoise,(p+vec2(0.,.03))*1.9+seed*1.7).g)-texture2D(uNoise,p*1.9+seed*1.7).g;
    woundN=normalize(vec3(-away*slope*-1.-lump*7.,1.));
    float thrown=smoothstep(.0,.22,n3.g*.75+n2.r*.55+ray*.3-.52-r*.62);
    diffuseColor=vec4(tint*(.42+.75*n2.g+.35*(n3.g-.5))*(1.-.5*bowl),max(smoothstep(.6,.48,w),thrown*.92)*out1);
  } else { // paving: slabs broken out down to the bed, cracked ones about it, soot over all
    float g=2.1*max(1.,vWide),deep=.13/vWide;
    vec2 bend=(vec2(n2.g,n3.g)-.5)*.07;
    vec3 c=woundSlab(p+bend,g,seed);
    float rim=.27+.2*c.y+(n1.r-.5)*.22;
    float soot=pow(1.-r,1.5)*(.35+.9*n1.g)*.72;
    if (c.z<rim) {
      vec2 into=vEye.xy/max(.12,-vEye.z)*deep,q=p+into*(1.+.5*(1.-r/rim));
      vec3 e=woundSlab(q+bend,g,seed);
      float rim2=.27+.2*e.y+(n1.r-.5)*.22,fine=max(1.,vWide*.4),n=textureLod(uNoise,q*4.1*fine+seed,level+log2(4.1*fine)).g,stone=textureLod(uNoise,q*9.*fine,level+log2(9.*fine)).g;
      if (e.z<rim2) { // the bed: broken stone and earth, darker toward the middle
        float l4=level+2.04,at0=textureLod(uNoise,q*4.1+seed,l4).g;
        vec2 lump=vec2(textureLod(uNoise,(q+vec2(.02,0.))*4.1+seed,l4).g,textureLod(uNoise,(q+vec2(0.,.02))*4.1+seed,l4).g)-at0;
        woundN=normalize(vec3(p/max(r,.03)*-.5*smoothstep(0.,rim,r)-lump*9.,1.));
        vec3 bed=mix(vec3(.105,.085,.065),vec3(.25,.225,.19),smoothstep(.42,.66,stone))*(.45+1.*n);
        float side=smoothstep(rim2,rim2-.13,e.z);
        diffuseColor=vec4(bed*(.42+.58*side)*(1.-.5*soot),1.);
      } else diffuseColor=vec4(mix(vec3(.035),vec3(.1),step(.5,fract(e.y*7.)))*(.7+.6*stone),1.); // the broken edge of what still lies
    } else {
      float near=smoothstep(.95,.35,c.z),line=1.-smoothstep(.015+.05*near*near,.03+.1*near*near,c.x);
      line*=near*smoothstep(.1,.35,n1.b*near+.2*c.y);
      float loose=smoothstep(rim+.17,rim+.04,c.z);
      woundN=normalize(vec3((woundHash(vec2(c.y,seed))-.5)*1.1*loose,1.));
      float slabA=loose*.82;
      vec3 slab=vec3(.115,.113,.11)*(.72+.55*n3.g+.3*(c.y-.5));
      float a=1.-(1.-slabA)*(1.-soot);
      vec4 lying=vec4(mix(mix(vec3(.022,.02,.018),slab,slabA/max(a,.001)*(1.-.45*soot)),vec3(.008),line),max(a,line*.94)*out1);
      // Crumbs of it all round, thick by the hole and few further out, each with the little shade it throws.
      for (int k=0;k<2;k++) {
        float cells=vWide*(k==0?4.5:11.);
        vec2 at=p*cells+seed*(3.1+float(k)*5.),i=floor(at),h=woundHash(i+float(k)*17.),h2=woundHash(i+31.7),f=at-i-.5-(h-.5)*.45;
        float is=step(h2.x,(k==0?.8:1.3)*pow(1.-r,1.2)),turn=h2.y*6.283;
        vec2 t=vec2(f.x*cos(turn)-f.y*sin(turn),f.x*sin(turn)+f.y*cos(turn)),b=abs(t)*vec2(1.,1.35+h.x);
        float size=.1+.26*h.y*h.y,d=max(max(b.x,b.y),(b.x+b.y)*.74)-size,soft=max(max(step1.x,step1.y)*cells,.02);
        float body=(1.-smoothstep(-soft,soft,d))*is,shade=(1.-smoothstep(0.,size*.9,d))*is*.5;
        lying=mix(lying,vec4(vec3(.01),max(lying.a,shade)),shade);
        lying=mix(lying,vec4(mix(vec3(.05),vec3(.2,.19,.175),h.x*h.x)*(.75+.5*n3.g)*(1.+.5*step(0.,t.x+t.y)),1.),body);
        if (body>.5) woundN=normalize(vec3((h2-.5)*1.1,1.));
      }
      diffuseColor=lying;
    }
  }
  diffuseColor.a*=vWound.z;
  if (diffuseColor.a<.004) discard;
}`,ye=0,Me=1,be=2,ve=3;function ke(n,m,{detail:s=1}={}){const c=Math.max(16,Math.round(44*s)),d=new ee(1,1),f=new $(new Float32Array(c*4),4),g={value:0},i={value:c};d.setAttribute("aWound",f);const h=new te({transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4});h.onBeforeCompile=x=>{Object.assign(x.uniforms,{uHead:g,uCap:i,uNoise:m}),x.vertexShader=x.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 aWound;uniform float uHead,uCap;varying vec2 vP;varying vec3 vWound,vEye,vTx,vTy,vTz;varying float vWide;`).replace("#include <project_vertex>",fe),x.fragmentShader=x.fragmentShader.replace("#include <common>",he).replace("#include <color_fragment>",pe).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
normal=normalize(vTx*woundN.x+vTy*woundN.y+vTz*woundN.z);`)},h.customProgramCacheKey=()=>"game-wound";const a=new ae(d,h,c);a.instanceColor=new $(new Float32Array(c*3).fill(1),3),Object.assign(a,{count:0,visible:!1,frustumCulled:!1,renderOrder:3,receiveShadow:!0,name:"wounds"}),n.add(a);const p=new A(0,0,1),M=new A,k=new B,t=new B,e=new Z,l=new A,o=new A,b=new ie,r=new Float32Array(c*3);let w=0;return{add(x,u,z,O,D,y,S,E,[q,v,j]=[1,1,1],H=1,F=(u*.137+O*.219)%1+1){const U=w++%c;k.setFromUnitVectors(p,M.set(D,y,S).normalize()).multiply(t.setFromAxisAngle(p,F*6.283)),a.setMatrixAt(U,e.compose(l.set(u,z,O).addScaledVector(M,.025),k,o.setScalar(E*2))),a.setColorAt(U,b.setRGB(q,v,j)),f.array.set([x,F,w,H],U*4),g.value=w,r.set([u,z,O],U*3),a.count=Math.min(w,c),a.visible=!0,a.instanceMatrix.needsUpdate=a.instanceColor.needsUpdate=f.needsUpdate=!0},get shown(){let x=0;for(let u=0;u<a.count;u++)f.array[u*4+3]&&x++;return x},bare(x){for(let u=0;u<a.count;u++)f.array[u*4]===ve&&f.array[u*4+3]&&x(r[u*3],r[u*3+1],r[u*3+2])&&(f.array[u*4+3]=0,f.needsUpdate=!0)},clear(){w=0,a.count=0,a.visible=!1,g.value=0},dispose(){n.remove(a),a.dispose(),d.dispose(),h.dispose()}}}export{be as D,Me as E,ye as P,we as a,ke as b,ge as c,ve as d};
