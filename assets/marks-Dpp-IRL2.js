import{B as ae,b as K,h as Y,m as oe,D as ne,M as se,e as J,P as Z,a as $,d as ee,f as te,V as A,Q as B,i as re,t as ie,L as le,u as ce,s as de}from"./three.module-MkPMV_0n.js";const C=900;function xe(s){const m=new Float32Array(C*4*3),r=new Float32Array(C*4*3),l=new Uint16Array(C*6);for(let o=0;o<C;o++)l.set([0,2,1,1,2,3].map(p=>o*4+p),o*6);const c=new ae,u=new K(m,3),w=new K(r,3);u.setUsage(Y),w.setUsage(Y),c.setAttribute("position",u),c.setAttribute("aInfo",w),c.setIndex(new K(l,1));const v={value:0},g=new oe({color:657931,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:ne});g.onBeforeCompile=o=>{o.uniforms.uHead=v,o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
attribute vec3 aInfo;uniform float uHead;varying vec2 vMark;`).replace("#include <begin_vertex>",`#include <begin_vertex>
 float old=uHead-aInfo.y;vMark=vec2(aInfo.x*(1.-smoothstep(${(C*.55).toFixed(1)},${(C-4).toFixed(1)},old)),aInfo.z);`),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
varying vec2 vMark;`).replace("#include <alphamap_fragment>","float lane=smoothstep(1.,.72,abs(vMark.y))*(.72+.28*step(.25,abs(fract(vMark.y*2.2)-.5)));diffuseColor.a*=vMark.x*lane;if(diffuseColor.a<.004)discard;")},g.customProgramCacheKey=()=>"game-skid";const i=new se(c,g);i.frustumCulled=!1,i.renderOrder=2,i.name="skids",s.add(i);let k=0,b=0;const M=new Map;let t=C,e=-1;function n(o,p,h,d,z,O,U,x,S,E,q){let f=M.get(o);if(f||M.set(o,f={on:!1,x:0,y:0,z:0,s:0,l:[0,0,0],r:[0,0,0]}),q<.06){f.on=!1;return}const j=Math.hypot(x,S)||1,D=S/j*E/2,W=-x/j*E/2,N=.016,L=[p+D,h+N-(z*D+U*W)/Math.max(.3,O),d+W],R=[p-D,h+N+(z*D+U*W)/Math.max(.3,O),d-W];if(!f.on){f.on=!0,f.x=p,f.y=h,f.z=d,f.s=0,f.l=L,f.r=R;return}const Q=Math.hypot(p-f.x,d-f.z);if(!(Q<.22)){if(Q<3){const V=k,_=V*12;k=(k+1)%C,b++,m.set(f.l,_),m.set(f.r,_+3),m.set(L,_+6),m.set(R,_+9);const X=f.s,I=Math.min(1,q)*.62;r.set([X,b,-1,X,b,1,I,b,-1,I,b,1],_),f.s=I,t=Math.min(t,V),e=Math.max(e,V)}else f.s=0;f.x=p,f.y=h,f.z=d,f.l=L,f.r=R}}function a(){if(v.value=b,!(e<0)){for(const o of[u,w])o.clearUpdateRanges(),o.addUpdateRange(t*12,(e-t+1)*12),o.needsUpdate=!0;t=C,e=-1}}function y(){M.clear(),k=b=0,r.fill(0),t=0,e=C-1,a()}return{add:n,update:a,clear:y,lift:o=>{const p=M.get(o);p&&(p.on=!1)},dispose(){s.remove(i),c.dispose(),g.dispose()}}}function H(s,m){const r=new Uint8Array(s*s*4);for(let c=0;c<s;c++)for(let u=0;u<s;u++){const w=(u+.5)/s*2-1,v=(c+.5)/s*2-1,[g,i,k,b]=m(w,v);r.set([g,i,k,b].map(M=>Math.round(Math.max(0,Math.min(1,M))*255)),(c*s+u)*4)}const l=new ie(r,s,s);return l.magFilter=le,l.minFilter=ce,l.generateMipmaps=!0,l.colorSpace=de,l.needsUpdate=!0,l}const P=(s,m)=>{const r=Math.atan2(m,s);return Math.sin(r*5+1)*.07+Math.sin(r*11)*.05+Math.sin(r*23+2)*.04},F=(s,m)=>{const r=Math.sin(s*127.1+m*311.7)*43758.5453;return r-Math.floor(r)};function G(s,m){const r=Math.floor(s),l=Math.floor(m),c=s-r,u=m-l,w=i=>i*i*(3-2*i),v=w(c),g=w(u);return(F(r,l)*(1-v)+F(r+1,l)*v)*(1-g)+(F(r,l+1)*(1-v)+F(r+1,l+1)*v)*g}const T=(s,m)=>G(s,m)*.55+G(s*2.1+7,m*2.1)*.3+G(s*4.3,m*4.3+3)*.15;function me(s,m){const r=Math.hypot(s,m),l=Math.atan2(m,s)/6.2832*13,c=Math.round(l+Math.sin(r*6)*.12),u=Math.abs(l+Math.sin(r*6)*.12-c)*r,w=Math.max(0,1-u*26)*Math.max(0,1-r*(.75+F(c,1)*.6)),v=Math.max(0,1-Math.abs((r*5+F(c,2))%1-.5)*26)*Math.max(0,.8-r)*(F(c,Math.floor(r*5))>.45?1:0);return Math.min(1,w+v*.7)}function we(s,{detail:m=1}={}){const r={hole:[140,H(48,(t,e)=>{const n=Math.hypot(t,e)*(1+P(t,e)),a=Math.max(0,1-n*3.6),y=Math.max(0,1-Math.abs(n-.42)*3.4);return a>0?[.02,.02,.02,Math.min(1,a*4)]:[.62,.6,.56,y*.62]})],metal:[80,H(48,(t,e)=>{const n=Math.hypot(t,e)*(1+P(t,e)*.4);return n<.3?[.008,.008,.009,Math.min(1,(.32-n)*20)]:[.6,.6,.62,Math.max(0,1-Math.abs(n-.42)*7)*.85]})],glass:[70,H(128,(t,e)=>{const n=Math.hypot(t,e)*(1+P(t,e)),a=me(t,e);return n<.13?[.005,.006,.007,1]:[.86,.9,.92,Math.max(a*.9,Math.max(0,.36-n)*1.2)]})],chip:[70,H(128,(t,e)=>{const n=Math.hypot(t,e)*(1+P(t,e)*.6)+(T(t*4+9,e*4)-.5)*.75,a=T(t*9,e*9+4),y=Math.max(0,1-Math.abs(n-.72)*9),o=.36+.34*a-.2*y;return[o*1.05,o*.96,o*.88,n<.8?Math.min(1,(.8-n)*8)*.96:0]})],scorch:[34,H(160,(t,e)=>{const n=Math.hypot(t,e)*(1+P(t,e)*1.3),a=T(t*6+3,e*6),y=Math.pow(Math.max(0,Math.sin(Math.atan2(e,t)*17+a*5)),3)*.2,o=Math.pow(Math.max(0,1-n+y*(1-n)+(a-.5)*.5),1.5);return[.02+.07*a*Math.max(0,.6-n),.019+.062*a*Math.max(0,.6-n),.018+.054*a*Math.max(0,.6-n),Math.min(.74,o*(.75+.6*a))*Math.min(1,Math.max(0,(1-Math.hypot(t,e))*5))]})],soot:[46,H(160,(t,e)=>{const n=.42+.3*(e+1)*.5+(T(t*3,e*2.2+5)-.5)*.5,a=Math.max(0,1-Math.abs(t)/n)*Math.min(1,(e+1.02)*2.4)*Math.pow(Math.max(0,1-(e+1)*.5),.7),y=T(t*5,e*3.1);return[.016,.015,.014,Math.min(.88,a*(.5+y)*1.15)*Math.min(1,(1-Math.abs(t))*4)]})]},l=new A(0,0,1),c=new A,u=new B,w=new B,v=new J,g=new A,i=new A,k=new A,b=new A(0,1,0),M={};for(const[t,[e,n]]of Object.entries(r)){const a=Math.max(16,Math.round(e*m)),y=new Z(1,1),o=new $(new Float32Array(a),1);y.setAttribute("aOrder",o);const p=new ee({map:n,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),h={value:0};p.onBeforeCompile=z=>{z.uniforms.uHead=h,z.vertexShader=z.vertexShader.replace("#include <common>",`#include <common>
attribute float aOrder;uniform float uHead;varying float vKeep;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vKeep=1.-smoothstep(${(a*.7).toFixed(1)},${(a-1).toFixed(1)},uHead-aOrder);`),z.fragmentShader=z.fragmentShader.replace("#include <common>",`#include <common>
varying float vKeep;`).replace("#include <alphamap_fragment>","diffuseColor.a*=vKeep;")},p.customProgramCacheKey=()=>"game-decal-"+a;const d=new te(y,p,a);Object.assign(d,{count:0,visible:!1,frustumCulled:!1,renderOrder:3,receiveShadow:!0,name:"decals-"+t}),s.add(d),M[t]={mesh:d,cap:a,aFade:o,uHead:h,n:0,at:new Float32Array(a*3)}}return{add(t,e,n,a,y,o,p,h,d=0,{upright:z=!1,tall:O=1,lift:U=.02}={}){const x=M[t]??M.hole,S=x.n%x.cap;c.set(y,o,p).normalize(),z&&Math.abs(c.y)<.9?(k.crossVectors(b,c).normalize(),i.crossVectors(c,k),v.makeBasis(k,i,c),u.setFromRotationMatrix(v).multiply(w.setFromAxisAngle(l,d))):u.setFromUnitVectors(l,c).multiply(w.setFromAxisAngle(l,d)),v.compose(g.set(e,n,a).addScaledVector(c,U),u,i.set(h,h*O,h)),x.mesh.setMatrixAt(S,v),x.at.set([e,n,a],S*3),x.n++,x.aFade.array[S]=x.n,x.uHead.value=x.n,x.mesh.count=Math.min(x.n,x.cap),x.mesh.visible=!0,x.mesh.instanceMatrix.needsUpdate=!0,x.aFade.needsUpdate=!0},clear(t){for(const e of Object.values(M)){let n=!1;for(let a=0;a<e.mesh.count;a++)t(e.at[a*3],e.at[a*3+1],e.at[a*3+2])&&(v.makeScale(0,0,0),e.mesh.setMatrixAt(a,v),e.at[a*3+1]=-1e6,n=!0);n&&(e.mesh.instanceMatrix.needsUpdate=!0)}},dispose(){for(const t of Object.values(M))s.remove(t.mesh),t.mesh.dispose(),t.mesh.geometry.dispose(),t.mesh.material.map.dispose(),t.mesh.material.dispose()}}}const ue=`
{vec3 ax=instanceMatrix[0].xyz,ay=instanceMatrix[1].xyz,az=instanceMatrix[2].xyz,to=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
vWide=length(ax)*.5;ax=normalize(ax);ay=normalize(ay);az=normalize(az);
vP=position.xy*2.;vWound=vec3(aWound.xy,aWound.w*(1.-smoothstep(uCap*.7,uCap-1.,uHead-aWound.z)));vEye=vec3(dot(to,ax),dot(to,ay),dot(to,az));
vTx=mat3(viewMatrix)*ax;vTy=mat3(viewMatrix)*ay;vTz=mat3(viewMatrix)*az;}
#include <project_vertex>
{vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*max(.6,1.-.3/max(length(mvPosition.xyz),.5)),1.);if (nearer.w>0.) gl_Position.z=nearer.z/nearer.w*gl_Position.w;}`,fe=`#include <common>
uniform sampler2D uNoise;varying vec2 vP;varying vec3 vWound,vEye,vTx,vTy,vTz;varying float vWide;vec3 woundN;
vec2 woundHash(vec2 p) {p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
// The slabs asphalt breaks into: {how near its edge, its own number, how far its middle lies from the blow}.
vec3 woundSlab(vec2 p,float g,float seed) {
  vec2 q=p*g+seed*7.3,i=floor(q),f=q-i,at=vec2(0.);float a=9.,b=9.;
  for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++) {vec2 o=vec2(float(x),float(y)),c=o+.15+.7*woundHash(i+o);float d=length(c-f);if (d<a) {b=a;a=d;at=i+c;} else if (d<b) b=d;}
  return vec3(b-a,woundHash(floor(at)+3.7).x,length((at-seed*7.3)/g));
}`,he=`#include <color_fragment>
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
}`,ge=0,ye=1,Me=2,pe=3;function be(s,m,{detail:r=1}={}){const l=Math.max(16,Math.round(44*r)),c=new Z(1,1),u=new $(new Float32Array(l*4),4),w={value:0},v={value:l};c.setAttribute("aWound",u);const g=new ee({transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4});g.onBeforeCompile=h=>{Object.assign(h.uniforms,{uHead:w,uCap:v,uNoise:m}),h.vertexShader=h.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 aWound;uniform float uHead,uCap;varying vec2 vP;varying vec3 vWound,vEye,vTx,vTy,vTz;varying float vWide;`).replace("#include <project_vertex>",ue),h.fragmentShader=h.fragmentShader.replace("#include <common>",fe).replace("#include <color_fragment>",he).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
normal=normalize(vTx*woundN.x+vTy*woundN.y+vTz*woundN.z);`)},g.customProgramCacheKey=()=>"game-wound";const i=new te(c,g,l);i.instanceColor=new $(new Float32Array(l*3).fill(1),3),Object.assign(i,{count:0,visible:!1,frustumCulled:!1,renderOrder:3,receiveShadow:!0,name:"wounds"}),s.add(i);const k=new A(0,0,1),b=new A,M=new B,t=new B,e=new J,n=new A,a=new A,y=new re,o=new Float32Array(l*3);let p=0;return{add(h,d,z,O,U,x,S,E,[q,f,j]=[1,1,1],D=1,W=(d*.137+O*.219)%1+1){const N=p++%l;M.setFromUnitVectors(k,b.set(U,x,S).normalize()).multiply(t.setFromAxisAngle(k,W*6.283)),i.setMatrixAt(N,e.compose(n.set(d,z,O).addScaledVector(b,.025),M,a.setScalar(E*2))),i.setColorAt(N,y.setRGB(q,f,j)),u.array.set([h,W,p,D],N*4),w.value=p,o.set([d,z,O],N*3),i.count=Math.min(p,l),i.visible=!0,i.instanceMatrix.needsUpdate=i.instanceColor.needsUpdate=u.needsUpdate=!0},get shown(){let h=0;for(let d=0;d<i.count;d++)u.array[d*4+3]&&h++;return h},bare(h){for(let d=0;d<i.count;d++)u.array[d*4]===pe&&u.array[d*4+3]&&h(o[d*3],o[d*3+1],o[d*3+2])&&(u.array[d*4+3]=0,u.needsUpdate=!0)},clear(){p=0,i.count=0,i.visible=!1,w.value=0},dispose(){s.remove(i),i.dispose(),c.dispose(),g.dispose()}}}export{Me as D,ye as E,ge as P,we as a,be as b,xe as c,pe as d};
