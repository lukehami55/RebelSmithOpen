import{e as V}from"./environment-LMoamebp.js";import{c as G}from"./math-Bz02kmtk.js";import{I as $,j as J,S as ee,aG as ze,aB as fe,ay as ve,D as ce,M as te,a as ae,h as ne,c8 as Fe,i as he,V as de}from"./three.module-MkPMV_0n.js";const K=8,oe=4.2,ge=.6,Ue=.22,L=Math.SQRT1_2,Oe=[[1,0],[L,L],[0,1],[-L,L],[-1,0],[-L,-L],[0,-1],[L,-L]];function ue(b){const k=Math.hypot(b.nx,b.ny,b.nz),w=[b.nx/k,b.ny/k,b.nz/k],z=(v,y)=>[v[1]*y[2]-v[2]*y[1],v[2]*y[0]-v[0]*y[2],v[0]*y[1]-v[1]*y[0]],M=z(w,Math.abs(w[0])>.6?[0,0,1]:[1,0,0]),x=Math.hypot(...M);for(let v=0;v<3;v++)M[v]/=x;return{u:z(M,w),v:M}}function Te(b,k){const{u:w,v:z}=ue(b),M=(x,v)=>{const y=b.x+w[0]*x+z[0]*v,d=b.y+w[1]*x+z[1]*v,A=b.z+w[2]*x+z[2]*v,p=k(y,d+1.6,A);return p!==null&&Math.abs(p-d)<Ue};return Oe.map(([x,v])=>{let y=0,d=ge;for(;d<oe&&M(x*d,v*d);)y=d,d+=ge;if(d>=oe)return oe;for(let A=0;A<3;A++){const p=(y+d)/2;M(x*p,v*p)?y=p:d=p}return Math.max(.3,y)})}function Ee(b,k,w){const z=Math.hypot(k,w);if(z<1e-6)return 0;const M=(Math.atan2(w,k)/(Math.PI/4)%K+K)%K,x=Math.floor(M)%K,v=(M-Math.floor(M))*Math.PI/4;return z/L*(Math.sin(Math.PI/4-v)/b[x]+Math.sin(v)/b[(x+1)%K])}function Qe(b,k){let w=1/0,z=[0,0];const M=k.nz,x=-k.nx;for(let v=0,y=b.ring.length-1;v<b.ring.length;y=v++){const d=b.ring[y],A=b.ring[v],p=A[0]-d[0],S=A[1]-d[1],U=Math.hypot(p,S);if(U<.3||Math.abs(p*M+S*x)/U<.9)continue;const F=Math.min(1,Math.max(0,((k.x-d[0])*p+(k.z-d[1])*S)/(U*U))),R=Math.hypot(d[0]+p*F-k.x,d[1]+S*F-k.z);if(R>=w)continue;w=R;const g=(d[0]-k.x)*M+(d[1]-k.z)*x,C=(A[0]-k.x)*M+(A[1]-k.z)*x;z=[Math.max(0,-Math.min(g,C)),Math.max(0,Math.max(g,C))]}return[...z,k.y-b.base,b.roof-k.y]}const Re=1e3,Pe={window:{n:6,wide:1.25,tall:5.2,out:.55,deep:.1,spread:.5,lean:.8},eave:{n:9,wide:1.5,tall:3.5,out:.25,deep:1.1,spread:1.05,lean:.55},roof:{n:11,wide:1.9,tall:5.6,out:0,deep:2.6,spread:2.8,lean:.8},heap:{n:6,wide:2.1,tall:2.1,out:0,deep:2.2,spread:2.4,lean:1}},_e=`
attribute vec4 aFoot;attribute vec4 aShape;attribute vec4 aOut;attribute vec2 aDrift;
varying vec2 vQ;varying vec4 vShape;varying float vPhase;varying float vFar;
void main(){
  vQ=vec2(position.x*2.,position.y);vShape=aShape;vPhase=aOut.w;
  float y=position.y,h=aShape.y;
  vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
  vec3 look=normalize(aFoot.xyz-cameraPosition),camUp=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  vec3 up=normalize(mix(vec3(0.,1.,0.),camUp,.8*smoothstep(.12,.8,abs(look.y))));
  // Out through the opening first, rolling over its head, then up and back along the wall, and over with the wind.
  float bow=aFoot.w*(smoothstep(.02,.45,y)*(1.-.72*smoothstep(.35,1.,y)));
  vec3 p=aFoot.xyz+right*(position.x*aShape.x*(1.+.35*y))+up*((y-.07)*h)+aOut.xyz*bow+vec3(aDrift.x,0.,aDrift.y)*y*y*h;
  vec4 mv=viewMatrix*vec4(p,1.);
  vFar=length(mv.xyz);
  gl_Position=projectionMatrix*mv;
  // Drawn a little nearer than it stands, so that the wall it leans on never cuts it in a straight line.
  vec4 f=projectionMatrix*vec4(mv.xyz*max(.6,1.-aShape.x*.28/max(vFar,.01)),1.);
  if(f.w>0.)gl_Position.z=f.z/f.w*gl_Position.w;
}`,ke=`
// Soot glowing: from a dull red through orange to straw, brighter than the picture where it is hottest.
vec3 burn(float t){
  vec3 c=vec3(.5,.05,.002)*smoothstep(.0,.26,t);
  c+=vec3(.8,.27,.012)*smoothstep(.12,.6,t);
  c+=vec3(.5,.42,.05)*smoothstep(.5,1.15,t);
  return c+vec3(.42,.42,.18)*smoothstep(1.05,1.8,t);
}`,qe=`
uniform sampler2D map;uniform float uDay;
varying vec2 vQ;varying vec4 vShape;varying float vPhase;varying float vFar;
#include <common>
${ke}
void main(){
  float seed=vShape.z,k=vShape.w,x=vQ.x,y=vQ.y,t=vPhase;
  vec2 m=vec2(x*vShape.x*.5,y*vShape.y),sd=vec2(fract(seed*7.31),fract(seed*3.77));
  // Metres, carried up by its own clock; the slow large folds carry the quick small ones with them.
  float w0=texture2D(map,m*vec2(.085,.06)+sd-vec2(0.,t*.05)).r-.5;
  vec2 q=m+vec2(w0*(.5+1.5*y),w0*.35);
  float n1=texture2D(map,q*vec2(.17,.07)+sd.yx-vec2(0.,t*.07)).g;
  q.x+=(n1-.5)*(.4+1.3*y);
  float n2=texture2D(map,q*vec2(.4,.15)+sd*1.7-vec2(0.,t*.15)).b;
  q+=(n2-.5)*vec2(.5,.3);
  float n3=texture2D(map,q*vec2(.95,.37)+sd.yx*2.3-vec2(0.,t*.37)).r;
  float n4=texture2D(map,q*vec2(2.2,.95)+sd*3.1-vec2(0.,t*.9)).g;
  float f=n1*.46+(n2*.9-.2)*.3+n3*.17+n4*.07;
  float side=1.-pow(abs(x+w0*.5*y)*(1.+.75*y),2.),foot=smoothstep(0.,.07+.26*n2,y-.17*n3+.055-.11*x*x-.08*n1),top=1.-smoothstep(.1,1.,y);
  float d=(side*(.5+.6*top)+(f-.5)*(3.3+2.6*y)-.56-.3*y*(1.3-k))*smoothstep(1.,.7,abs(x))*smoothstep(1.,.8,y);
  d=clamp(d,0.,1.4)*foot;
  // Folds edge on are bright; between them hangs soot.
  float fold=clamp(n2*2.-1.,0.,1.),fine=1.-abs(2.*n3-1.);
  float crease=smoothstep(.46,.8,n2*.6+n3*.4);
  float heat=.8*(.1+d*(.5+1.15*fold*fold+.6*fine*fine)*(1.7-1.2*y))*(.66+.46*crease)*(1.12-.3*y)*(.82+.3*k);
  // By day it is its own colour that tells it from the sky: deeper, darkest at its torn edges, and hiding what is behind it.
  heat*=mix(.76+.2*smoothstep(.1,.8,d),.5+.3*smoothstep(.1,.75,d),uDay);
  vec3 c=burn(heat)*mix(.68,1.02,uDay);
  float lit=smoothstep(.02,.42,d*(1.1-.35*y)),soot=smoothstep(.3,.8,d)*smoothstep(.5,1.,y)*.22;
  float cover=lit*min(1.,k*2.2)*smoothstep(.5,2.5,vFar);
  if(cover<.004)discard;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // What it hides of what is behind grows with its soot; the light it adds does not.
  gl_FragColor=vec4(gl_FragColor.rgb*cover,cover*clamp(.2+.42*heat+soot+.34*uDay,0.,.96));
}`;function We(b,k,{detail:w=1}={}){const z=Math.round(Re*Math.min(1.2,.35+.65*w)),M=new $,x=6,v=[],y=[];for(let i=0;i<=x;i++)v.push(-.5,i/x,0,.5,i/x,0);for(let i=0;i<x;i++)y.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2);M.setAttribute("position",new J(v,3)),M.setIndex(y);const d=(i,f)=>{const c=new ae(new Float32Array(z*f),f);return c.setUsage(ne),M.setAttribute(i,c),c},A=d("aFoot",4),p=d("aShape",4),S=d("aOut",4),U=d("aDrift",2),F={value:1},R=new ee({vertexShader:_e,fragmentShader:qe,uniforms:{map:k,uDay:F},transparent:!0,depthWrite:!1,side:ce,blending:ve,blendSrc:fe,blendDst:ze}),g=new te(M,R);Object.assign(g,{frustumCulled:!1,renderOrder:7,name:"house flames",visible:!1}),M.instanceCount=0,b.add(g);const C=new Map,D=[];let E=0;const m=i=>{const f=Math.sin(i*127.1)*43758.5453;return f-Math.floor(f)};function P(i){const f=Pe[i.kind],c=Math.max(2,Math.round(f.n*(.55+.45*Math.min(1,w))*(i.kind==="window"||i.kind==="eave"?Math.max(.8,i.wide/1.6)**.6:1))),s=++E*11.7,n=[],l=i.kind==="window"?i.breathes?.35+1.25*m(s*1.37)**1.6:.45+1.05*m(s*1.37)**1.3:.8+.4*m(s*1.37),o=(m(s*2.3)-.5)*(i.breathes?1.1:.5),e=i.kind==="eave"?i.wide:i.kind==="window"?i.wide*f.spread*2:f.spread;for(let a=0;a<c;a++){const h=(a+.5+(m(s+a)-.5)*.9)/c-.5,O=m(s+a*3.1)-.5,T=1-Math.abs(h)*.9;n.push({lift:i.kind==="window"?m(s+a*4.3)*.5*(i.open??1):0,u:h*e*.82,v:i.kind==="eave"?-m(s+a*3.1)*(i.lip?.3:f.deep)+.15:O*f.deep,w:f.wide*(.75+.6*m(s+a*7.7))*(i.kind==="window"?Math.max(.9,i.wide/1.5):1),h:f.tall*l*(.5+.6*m(s+a*9.1))*(.6+.4*T),seed:m(s+a*13.3)*10,phase:m(s+a*17.9)*200,beat:1.1+m(s+a*5.1)*2.4})}if(i.kind==="roof"&&i.reach){const a=Math.hypot(i.nx,i.nz),[h,O,T,q]=a>.2?[-i.nz/a,i.nx/a,i.nx/a,i.nz/a]:[1,0,0,1],{u:_,v:Q}=ue(i);for(const B of n){const N=h*B.u+T*B.v,W=O*B.u+q*B.v,j=-(N*i.nx+W*i.nz)/Math.max(.35,i.ny),r=Ee(i.reach,N*_[0]+j*_[1]+W*_[2],N*Q[0]+j*Q[1]+W*Q[2])/.8;r>1&&(B.u/=r,B.v/=r)}}const t=i.breathes?{a:.21+.3*m(s*5.1),b:.57+.5*m(s*6.7),p:m(s*7.3)*6.28,r:m(s*8.9)*6.28,sway:.13+.2*m(s*9.7)}:null;return{o:i,q:f,list:n,own:l,bias:o,breath:t,k:0,want:0,knock:0,size:1,broad:1,clock:m(s)*50}}return{mesh:g,material:R,add(i,f){const c=P(f);return C.set(i,c),c},remove(i){C.delete(i)},clear(){C.clear(),M.instanceCount=0,g.visible=!1},update(i,f,c){F.value=1-V.uNight.value;const s=f.position;D.length=0;for(const t of C.values()){t.clock+=i;const a=t.breath,h=a?t.want*G(1+1.1*(.6*Math.sin(t.clock*a.a+a.p)+.4*Math.sin(t.clock*a.b+a.r)),.06,1.35):t.want;t.k+=(h-t.k)*Math.min(1,i*(h<t.k?a?1.2:4.5:1.6)),t.knock=Math.max(0,t.knock-i*.75),t.k>.015&&(t.d=Math.hypot(t.o.x-s.x,t.o.y-s.y,t.o.z-s.z),D.push(t))}D.sort((t,a)=>a.d-t.d);let n=0,l=0;for(const t of D)l+=t.list.length;const o=Math.min(1,z/Math.max(1,l)),e=Math.hypot(c.x,c.z);for(const t of D){const{o:a,q:h}=t,O=t.k,T=1+.2*Math.sin(t.clock*.83+t.own*31)+.12*Math.sin(t.clock*1.9+t.own*77),q=Math.min(1,.3/Math.max(.01,Math.hypot(c.x,c.z)*.062))*h.lean,_=Math.max(1,Math.floor(t.list.length*o)),Q=Math.hypot(a.nx,a.nz),B=Q>.2?-a.nz/Q:1,N=Q>.2?a.nx/Q:0,W=a.kind==="roof";for(let j=0;j<_&&n<z;j++,n++){const r=t.list[j],Y=1+.16*Math.sin(t.clock*r.beat*2.1+r.seed)+.1*Math.sin(t.clock*r.beat*5.3+r.seed*3),u=t.knock*t.knock*(3-2*t.knock),I=r.h*(.22+.86*O)*Y*T*t.size*(1-.82*u),X=r.w*(.5+.55*O)*(.5+.5*t.size)*t.broad*(1+.25*u);r.phase=(r.phase+i*(2.6+1.15*Math.sqrt(I)*3))%1e4;const Z=a.kind==="eave",Se=W||a.kind==="heap"?1:.4+.6*Math.abs((s.x-a.x)*a.nx+(s.z-a.z)*a.nz)/Math.max(1,Math.hypot(s.x-a.x,s.z-a.z)),me=a.x+B*r.u+(W?(Q>.2?a.nx/Q:0)*r.v:a.nx*(Z?r.v:.05+r.v*.3)),pe=a.z+N*r.u+(W?(Q>.2?a.nz/Q:1)*r.v:a.nz*(Z?r.v:.05+r.v*.3)),Ce=W?a.y-((me-a.x)*a.nx+(pe-a.z)*a.nz)/Math.max(.35,a.ny)-.12:a.y+r.lift+(Z?Math.max(0,-r.v)*(a.slope??0):0);A.setXYZW(n,me,Ce,pe,h.out*(.5+.7*O)*Se),p.setXYZW(n,X,I,r.seed,O),S.setXYZW(n,W||a.kind==="heap"?0:a.nx,0,W||a.kind==="heap"?0:a.nz,r.phase),U.setXY(n,c.x*.062*q+B*(t.bias+(t.breath?t.breath.sway*Math.sin(t.clock*.31+t.breath.p):0))*.3+.05*Math.sin(t.clock*.9+r.seed)*e*.3,c.z*.062*q+N*(t.bias+(t.breath?t.breath.sway*Math.sin(t.clock*.31+t.breath.p):0))*.3+.05*Math.cos(t.clock*.7+r.seed)*e*.3)}}if(M.instanceCount=n,g.visible=n>0,n)for(const t of[A,p,S,U])t.clearUpdateRanges(),t.addUpdateRange(0,n*t.itemSize),t.needsUpdate=!0},warm(i){g.visible=i,M.instanceCount=i?1:0}}}const Ae=12,H=.025,ie=520,we=0,re=1,Ve=2,xe=3,Be=4,Ie=`
attribute vec3 aAt;attribute vec4 aU;attribute vec4 aV;attribute vec4 aData;attribute vec4 aEdgeA;attribute vec4 aEdgeB;
varying vec2 vQ;varying vec2 vM;varying vec2 vHalf;varying vec4 vD;varying float vKind;varying vec3 vRay;varying vec4 vEdgeA;varying vec4 vEdgeB;
void main(){
  vEdgeA=aEdgeA;vEdgeB=aEdgeB;
  vQ=position.xy*2.;vM=position.xy*vec2(aU.w,aV.w);vHalf=vec2(aU.w,aV.w)*.5;vD=aData;vKind=floor(aData.w+.5);
  vec3 p=aAt+aU.xyz*position.x*aU.w+aV.xyz*position.y*aV.w;
  vec3 n=normalize(cross(aU.xyz,aV.xyz)),e=normalize(p-cameraPosition);
  // The line of sight in the patch's own axes: across, up, in.
  vRay=vec3(dot(e,aU.xyz),dot(e,aV.xyz),max(.15,-dot(e,n)));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,Ne=`
uniform sampler2D map;uniform float uTime;uniform vec3 uAir;
varying vec2 vQ;varying vec2 vM;varying vec2 vHalf;varying vec4 vD;varying float vKind;varying vec3 vRay;varying vec4 vEdgeA;varying vec4 vEdgeB;
#include <common>
${ke}
float wayOff(float i){i=mod(i,8.);return i<4.?dot(vEdgeA,vec4(equal(vec4(i),vec4(0.,1.,2.,3.)))):dot(vEdgeB,vec4(equal(vec4(i),vec4(4.,5.,6.,7.))));}
/** 0 in the middle of a patch, 1 where its roof ends (edges.js). */
float edgeAt(vec2 p){
  float t=mod(atan(p.y,p.x)/.7853982+8.,8.),i=floor(t),f=(t-i)*.7853982;
  return length(p)*1.4142136*(sin(.7853982-f)/wayOff(i)+sin(f)/wayOff(i+1.));
}
void main(){
  float fire=vD.x,ash=vD.y,seed=vD.z;vec2 sd=vec2(fract(seed*7.31),fract(seed*3.77));
  vec3 c=vec3(0.);float a=0.;
  if(vKind>3.5){
    // Along an eave: boards and gutter alight, in patches, black between them.
    float n=texture2D(map,vM*vec2(.23,.6)+sd).r-.5,m=texture2D(map,vM*vec2(.8,1.7)+sd.yx-vec2(0.,uTime*.12)).g-.47;
    float w=smoothstep(1.,.6,abs(vQ.x)+n*.5),body=w*smoothstep(1.,.3,abs(vQ.y)+m*.9+n*.4);
    body*=smoothstep(-1.,.5,vQ.y+n*.9);
    a=body*smoothstep(.04,.3,max(fire,ash));
    c=vec3(.012,.01,.009)+burn(clamp(((m+.2)*1.9+(n+.1)*.9)*fire*smoothstep(-.6,.7,vQ.y),0.,1.));
  }else if(vKind<.5 || vKind>2.5){
    // A room alight behind a broken pane: the back wall seen through the opening, flames low in it and rolling under the ceiling.
    vec2 b=abs(vQ);
    float edge=smoothstep(1.,.93,b.x)*smoothstep(1.,.95,b.y);
    // Where the opening is on no record it has no frame to end at: a burnt, ragged hole.
    if(vKind>2.5)edge=smoothstep(1.,.45,length(vQ*vec2(1.,.92))+(texture2D(map,vM*.3+sd).r-.5)*1.1+(texture2D(map,vM*.9+sd.yx).g-.47)*.6);
    vec2 p=vM+vRay.xy/vRay.z*1.3;
    float t=uTime;
    float w=texture2D(map,p*vec2(.12,.09)+sd-vec2(0.,t*.11)).r-.5;
    float n1=texture2D(map,(p+w*.8)*vec2(.22,.15)+sd.yx-vec2(0.,t*.3)).g,n2=texture2D(map,(p+w)*vec2(.55,.32)+sd*2.-vec2(0.,t*.68)).b;
    float n3=texture2D(map,(p+w*.5)*vec2(1.25,.6)+sd*3.1-vec2(0.,t*1.15)).r;
    // Brightest where it stands on the floor, in tongues; toward the ceiling it goes red and then black with smoke.
    float f=n1*.45+n2*.36+n3*.19,y=vQ.y*.5+.5;
    float heat=clamp((f-.38)*3.6-y*.8+.05+.22*fire,0.,1.05)*(.4+.6*fire);
    c=burn(heat)*.95+burn(.17+.22*n2)*.5*fire*(1.-.75*y);
    // Deep in the wall: its reveal is charred, and hides a little more of the room the more it is looked at from the side.
    vec2 in2=abs(vQ+vRay.xy/vRay.z*.16/max(vec2(.2),vHalf));
    c*=vKind>2.5?1.:mix(.12,1.,smoothstep(1.,.86,max(in2.x,in2.y)+(n3-.5)*.12));
    // Glass still held in the corners of the frame, black against it.
    float shard=vKind>2.5?0.:step(.64+.5*texture2D(map,vM*.23+sd).r,max(b.x,b.y*.96));
    c*=1.-.8*shard;
    c=mix(vec3(.012,.011,.01),c,smoothstep(.02,.3,fire));
    a=edge*smoothstep(.1,.3,max(fire,ash*1.6));
  }else if(vKind<1.5){
    // Soot up a wall: darkest over the head of the window, wider and thinner as it climbs, streaked.
    float y=vQ.y*.5+.5,n=texture2D(map,vM*vec2(.21,.1)+sd).r-.5,s=texture2D(map,vM*vec2(.75,.11)+sd.yx).g-.5;
    float reach=.3+.95*ash,body=smoothstep(reach+.16,reach-.34,y+n*.55)*smoothstep(0.,.1,y);
    float wide=mix(.42,.94,smoothstep(0.,.7,y))*(.6+.45*ash);
    a=body*smoothstep(1.,.78,y)*smoothstep(wide+.1,wide-.45,abs(vQ.x)+n*.5+s*.22)*min(1.,ash*5.)*(.99-.2*y);
    // Where it is blackest the boards themselves glow in their seams.
    float seam=1.-abs(2.*texture2D(map,vM*vec2(.35,1.3)+sd*3.).b-1.),live=texture2D(map,vM*.4+vec2(uTime*.05,-uTime*.09)).r;
    c=vec3(.004,.0035,.003)+uAir*.004+vec3(1.3,.26,.02)*smoothstep(.93,1.,seam)*smoothstep(.4,.7,live)*smoothstep(.3,.8,fire)*smoothstep(.75,.2,y);
  }else{
    // Burnt through from below: ash and black battens inside, a rim that still glows, scorched shingle round it.
    float n=texture2D(map,vM*.1+sd).r-.55,m=texture2D(map,vM*.31+sd.yx).g-.47,k=texture2D(map,vM*.9+sd).r-.55;
    // It climbs toward the ridge and gnaws sideways along the battens, never round.
    float lean=(fract(seed*5.13)-.5)*1.1,l=length(vec2((vQ.x+vQ.y*lean)*.86,vQ.y*(vQ.y>0.?.82:1.25)))+n*1.5+m*.62+k*.2;
    float hole=.06+.6*ash,rim=l-hole;
    a=smoothstep(.42,-.03,rim)*min(1.,ash*4.)*smoothstep(1.,.82,max(abs(vQ.x),abs(vQ.y)))*smoothstep(1.,.96,edgeAt(vM));
    float beam=smoothstep(.07,.24,abs(fract(vM.x*1.15+n*.6+m*.35)-.5)+k*.25);
    float t=uTime,g=texture2D(map,vM*.3+sd-vec2(0.,t*.09)).b*.55+texture2D(map,vM*.85+sd-vec2(0.,t*.2)).r*.45;
    float inside=smoothstep(0.,-.16,rim),glow=(g-.36)*2.1*fire*inside*mix(.55,1.,beam);
    c=vec3(.017,.015,.014)+uAir*.015*(1.-inside);
    c+=burn(clamp(glow,0.,1.35));
    float flick=.6+.4*texture2D(map,vM*.6+vec2(t*.07,-t*.05)).g;
    c+=vec3(2.4,.5,.04)*smoothstep(.075,.0,abs(rim+.015))*smoothstep(.12,.5,fire)*flick*smoothstep(-.06,.16,m+k*.6);
  }
  if(a<.01)discard;
  gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,ye=96,De=8.5,je=`
attribute vec3 aAt;attribute vec4 aU;attribute vec4 aClip;varying vec2 vM;varying float vK;varying vec4 vClip;
void main(){vM=position.xy*${(De*2).toFixed(1)};vK=aU.w;vClip=aClip;gl_Position=projectionMatrix*viewMatrix*vec4(aAt+aU.xyz*vM.x+vec3(0.,vM.y,0.),1.);}`,Le=`
varying vec2 vM;varying float vK;varying vec4 vClip;
void main(){
  if(vM.x<-vClip.x || vM.x>vClip.y || vM.y<-vClip.z || vM.y>vClip.w)discard;
  float q=length(vec2(vM.x,vM.y-1.2)*vec2(1.,vM.y>1.2?.82:1.1))/${(De*.82).toFixed(2)},w=max(0.,1.-q*q);
  w*=w/(1.+q*q*3.);
  gl_FragColor=vec4(vec3(1.,.42,.06)*w*vK,1.);
}`;function Ye(b,k){const w=new $;w.setAttribute("position",new J([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),w.setIndex([0,1,2,0,2,3]),w.instanceCount=0;const[z,M,x]=[["aAt",3],["aU",4],["aClip",4]].map(([s,n])=>{const l=new ae(new Float32Array(ye*n),n);return l.setUsage(ne),w.setAttribute(s,l),l}),v=new te(w,new ee({vertexShader:je,fragmentShader:Le,transparent:!0,depthWrite:!1,side:ce,toneMapped:!1,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3,blending:ve,blendSrc:Fe,blendDst:fe}));Object.assign(v,{frustumCulled:!1,renderOrder:2.5,name:"fire on walls",visible:!1}),b.add(v);const y=[],d=new $;d.setAttribute("position",new J([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),d.setIndex([0,1,2,0,2,3]);const A=(s,n)=>{const l=new ae(new Float32Array(ie*n),n);return l.setUsage(ne),d.setAttribute(s,l),l},p=A("aAt",3),S=A("aU",4),U=A("aV",4),F=A("aData",4),R=A("aEdgeA",4),g=A("aEdgeB",4),C={value:new he},D=new te(d,new ee({vertexShader:Ie,fragmentShader:Ne,uniforms:{map:k,uTime:V.uTime,uAir:C},transparent:!0,depthWrite:!1,side:ce,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));Object.assign(D,{frustumCulled:!1,renderOrder:3.5,name:"burnt faces",visible:!1}),d.instanceCount=0,b.add(D);const E=[],m=new de,P=new de,i=Array(8).fill(9);let f=0;function c(s,n,l,o,e,t,a){E.push({seat:s,kind:n,x:l,y:o,z:e,w:t,h:a,seed:++f*.618034%1*10,u:m.toArray(),v:P.toArray()})}return{mesh:D,beside(s,n){for(const l of s){if(E.length>ie-3)return;l.unit=n,m.set(l.nz,0,-l.nx),P.set(0,1,0),c(l,l.known===!1?xe:we,l.x+l.nx*H,l.y,l.z+l.nz*H,l.w,l.h),c(l,re,l.x+l.nx*.085,l.y+1.4,l.z+l.nz*.085,l.w*1.9,3.1)}},add(s){for(const n of s.seats)n.kind!=="roof"&&y.length<ye&&y.push({s:n,tall:s.b.height>Ae,clip:Qe(s.b,n)});for(const n of s.seats){if(E.length>ie-3)return;if(n.kind==="roof"){const l=ue(n);m.fromArray(l.u),P.fromArray(l.v),c(n,Ve,n.x+n.nx*.09,n.y+n.ny*.09,n.z+n.nz*.09,5.9,5.3);continue}if(m.set(n.nz,0,-n.nx),P.set(0,1,0),n.kind==="window"){(n.pane||!n.blank&&!n.foot)&&c(n,n.pane?we:xe,n.x+n.nx*H,n.y,n.z+n.nz*H,n.pane?.w??n.wide*.9,n.pane?.h??1.7);const l=Math.min(4.2,n.room??2.4);l>.5&&c(n,re,n.x+n.nx*.085,n.y+l*.5-.1,n.z+n.nz*.085,n.wide*1.75,l+.2)}else{c(n,Be,n.x+n.nx*.1,n.y-.06,n.z+n.nz*.1,Math.min(4.2,n.wide*1.05),.75);const l=1.5;m.negate(),P.negate(),c(n,re,n.x+n.nx*.085,n.y-l*.5+.1,n.z+n.nz*.085,Math.min(3.8,n.wide*1.1),l)}}},drop(s){for(let n=E.length-1;n>=0;n--)E[n].seat.unit===s&&E.splice(n,1);for(let n=y.length-1;n>=0;n--)y[n].s.unit===s&&y.splice(n,1)},clear(){E.length=y.length=0,d.instanceCount=w.instanceCount=0,D.visible=v.visible=!1},update(){const s=1-V.uNight.value;C.value.setRGB(.25+.75*s,.25+.75*s,.3+.7*s);let n=0;for(const{s:o,tall:e,clip:t}of y){const a=(o.shown??o.fire)*(e?.5+.4*V.uNight.value:.5*s)*1.5/Math.max(1,o.unit.fire??1)**.4;a<.02||(z.setXYZ(n,o.x+o.nx*.06,o.y,o.z+o.nz*.06),M.setXYZW(n,o.nz,0,-o.nx,a*(.94+.06*Math.sin(V.uTime.value*9+o.x*3))),x.setXYZW(n,...t),n++)}if(w.instanceCount=n,v.visible=n>0,n)for(const o of[z,M,x])o.clearUpdateRanges(),o.addUpdateRange(0,n*o.itemSize),o.needsUpdate=!0;let l=0;for(const o of E){const e=o.seat,t=e.shown??e.fire;if(t<.03&&e.char<.02)continue;p.setXYZ(l,o.x,o.y,o.z),S.setXYZW(l,...o.u,o.w),U.setXYZW(l,...o.v,o.h),F.setXYZW(l,t,e.char,o.seed,o.kind);const a=e.kind==="roof"&&e.reach||i;R.setXYZW(l,a[0],a[1],a[2],a[3]),g.setXYZW(l,a[4],a[5],a[6],a[7]),l++}if(d.instanceCount=l,D.visible=l>0,l)for(const o of[p,S,U,F,R,g])o.clearUpdateRanges(),o.addUpdateRange(0,l*o.itemSize),o.needsUpdate=!0},warm(s){D.visible=v.visible=s,d.instanceCount=w.instanceCount=s?1:0}}}const be=8,Xe=26,se=15,Ze=`
attribute vec4 aAt;attribute vec4 aLook;attribute vec4 aTurn;
varying vec2 vQ;varying vec4 vLook;varying vec4 vTurn;varying float vNear;
void main(){
  vQ=position.xy*2.;vLook=aLook;vTurn=aTurn;
  vec4 mv=viewMatrix*vec4(aAt.xyz,1.);
  float far=length(mv.xyz);
  mv.xy+=position.xy*vec2(1.,1.12)*aAt.w;
  vNear=smoothstep(.35,1.1,far/aAt.w);
  gl_Position=projectionMatrix*mv;
  // Judged nearer than it is, so that no roof cuts a straight line through it.
  vec4 f=projectionMatrix*vec4(mv.xyz*max(.5,1.-aAt.w*.35/max(far,.01)),1.);
  if(f.w>0.)gl_Position.z=f.z/f.w*gl_Position.w;
}`,Ke=`
uniform sampler2D map;uniform vec3 uSky;uniform vec3 uSunTone;uniform vec3 uSunView;uniform float uTime;
varying vec2 vQ;varying vec4 vLook;varying vec4 vTurn;varying float vNear;
#include <common>
void main(){
  float u=vLook.x,k=vLook.y,hot=vLook.z,seed=vLook.w,r=length(vQ);
  if(r>1.)discard;
  mat2 turn=mat2(vTurn.x,vTurn.y,-vTurn.y,vTurn.x);
  vec2 sd=vec2(fract(seed*7.13),fract(seed*3.71)),q=turn*vQ;
  // It boils: the folds roll outward and up as each puff opens.
  vec2 roll=vec2(0.,-uTime*.035);
  float n=texture2D(map,q*(.2+.06*u)+sd+roll).r,m=texture2D(map,q*(.46+.1*u)+sd.yx+roll*1.8).g,f=texture2D(map,q*1.15+sd+roll*2.6).r;
  float body=(1.-r*r)*1.35+(n-.52)*2.2+(m-.48)*1.2+(f-.52)*.5-.28-u*u*.35;
  float dens=smoothstep(.0,.85,body)*smoothstep(1.,.7,r);
  float a=dens*k*vNear;
  if(a<.006)discard;
  vec3 N=normalize(vec3(vQ*.85+(vec2(m,n)-.5)*1.6,.7));
  float sun=clamp(dot(N,uSunView)*.55+.42,0.,1.),sky=.5+.5*N.y,deep=mix(.45,1.,smoothstep(.2,1.1,body));
  vec3 tone=mix(vec3(.05,.043,.04),vec3(.2,.195,.19),smoothstep(0.,.7,u));
  vec3 c=tone*(uSky*(.35+.75*sky)+uSunTone*sun*sun)*(.7+.5*(1.-deep));
  // From below, by what burns under it: strongest at its foot and in the folds that hang down.
  float under=smoothstep(.8,-.8,vQ.y+(m-.48)*.7);
  // Deep red where little of it gets through, orange only right over the flames.
  float lit=hot*under*(.5+.6*(1.-smoothstep(.3,.75,m)))*(.6+.4*deep);
  c+=vec3(1.25,.24,.035)*lit+vec3(.5,.3,.06)*lit*lit;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a);
}`;function He(b,k,{detail:w=1}={}){const z=Math.round(Xe*G(.45+.55*w,.5,1.1)),M=be*z,x=new $;x.setAttribute("position",new J([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),x.setIndex([0,1,2,0,2,3]);const v=g=>{const C=new ae(new Float32Array(M*4),4);return C.setUsage(ne),x.setAttribute(g,C),C},y=v("aAt"),d=v("aLook"),A=v("aTurn"),p={map:k,uTime:V.uTime,uSky:{value:new he},uSunTone:{value:new he},uSunView:{value:new de(0,1,0)}},S=new te(x,new ee({vertexShader:Ze,fragmentShader:Ke,uniforms:p,transparent:!0,depthWrite:!1,blending:ve,blendSrc:fe,blendDst:ze}));Object.assign(S,{frustumCulled:!1,renderOrder:5,name:"smoke columns",visible:!1}),x.instanceCount=0,b.add(S);const U=new Map,F=[];let R=0;return{mesh:S,over(g,{x:C,y:D,z:E,k:m,hot:P=m,wide:i=2,stood:f=!1}){let c=U.get(g);c||U.set(g,c={x:C,y:D,z:E,k:0,hot:0,clock:0,seed:++R*.618034%1,list:Array.from({length:z},(s,n)=>({k:f?m*.8:0,wide:i,spin:n*2.4%6.28,way:n%2?1:-1}))}),Object.assign(c,{wantX:C,wantY:D,wantZ:E,want:m,heat:P,wide:i,seen:0})},clear(){U.clear(),x.instanceCount=0,S.visible=!1},update(g,C,D){const E=V.uNight.value,m=1-E;p.uSky.value.setRGB(.28+.2*m,.3+.21*m,.38+.2*m),p.uSunTone.value.copy(V.uSunColor.value).multiplyScalar(.06+.2*m),p.uSunView.value.copy(V.uSun.value).transformDirection(C.matrixWorldInverse),F.length=0;const P=C.position;for(const[f,c]of U){c.seen+=g,c.clock+=g;const s=Math.min(1,g*.8);if(c.x+=(c.wantX-c.x)*s,c.y+=(c.wantY-c.y)*s,c.z+=(c.wantZ-c.z)*s,c.k+=((c.seen>.3?0:c.want)-c.k)*Math.min(1,g*1.1),c.hot+=((c.seen>.3?0:c.heat)-c.hot)*Math.min(1,g*2.2),c.seen>se+2){U.delete(f);continue}c.d=Math.hypot(c.x-P.x,c.z-P.z),F.push(c)}F.sort((f,c)=>c.d-f.d);let i=0;for(const f of F.slice(-be)){const c=.82+.12*Math.sin(f.clock*7.3+f.seed*9)+.08*Math.sin(f.clock*15.1);for(let s=z-1;s>=0;s--){const n=f.clock/se+f.seed,l=(s+n*z%1)/z,o=Math.floor(n*z)-s,e=f.list[(o%z+z)%z];if(s===0&&(e.k=f.k,e.wide=f.wide),e.k<.02)continue;const t=l*se,a=t*(4.6+2.2*e.k)*(1-.028*t),h=1-Math.exp(-t*.3),O=o*2.399,T=(1.5+.75*(e.wide??2))*(.6+.55*e.k)+a*(.2+.06*e.k),q=(.3+a*.028)*(e.wide??2)*.7;y.setXYZW(i,f.x+D.x*t*h*.82+Math.cos(O)*q,f.y+a+T*.12,f.z+D.z*t*h*.82+Math.sin(O)*q,T*1.5),d.setXYZW(i,l,Math.min(.97,(.5+.5*e.k)*Math.min(1,e.k*2.4)*Math.min(1,l*22+.15)*Math.pow(1-l,.85)*1.25),f.hot*c*Math.exp(-a/6.5)*(.42+.55*E),o*.618%1);const _=e.spin+e.way*t*.11;A.setXYZW(i,Math.cos(_),Math.sin(_),0,0),i++}}if(x.instanceCount=i,S.visible=i>0,i)for(const f of[y,d,A])f.clearUpdateRanges(),f.addUpdateRange(0,i*4),f.needsUpdate=!0},warm(g){S.visible=g,x.instanceCount=g?1:0}}}const Ge={window:{length:1.5,width:.5,height:.5,tall:1.75,size:1.9,down:.75,out:.16},eave:{length:3.6,width:.7,height:.25,tall:1.35,size:2.6,down:.1,out:.12},roof:{length:3.2,width:2.6,height:0,tall:1.4,size:3.2,down:.15,out:0}},Me=99,le={area:700,height:13};function tt({scene:b,camera:k,effects:w,destruct:z,view:M,random:x,detail:v=1}){const{fire:y,build:d}=z,A=[],p=We(b,w.particles.map,{detail:v}),S=Ye(b,w.particles.map),U=He(b,w.particles.map,{detail:v});let F=new Map,R=[],g=0,C=0;const D=(o,e)=>o+x()*(e-o),E=(o,e,t)=>{const a=M.raycast(o,e,t,0,-1,0,6,{posts:!1,ground:!1,sheer:!1});return a?a.y:null};function m(o){for(const e of F.values())y.release(e);F=new Map,R=o,p.clear(),S.clear(),U.clear();for(const e of R){Object.assign(e,{fell:0,opened:0});for(const t of e.seats)t.kind==="roof"&&(t.reach??=Te(t,E));S.add(e);for(const t of e.seats)for(const a of t.kin??[])a.shown=a.char=0,a.drawn=null,S.beside([a],e)}}function P(o,e){const t=Ge[e.kind],a=e.kind==="window"?e.wide*1.05:e.kind==="eave"?e.wide:t.length,h=e.kind==="roof"?1:-e.nz,O=e.kind==="roof"?0:e.nx,T=y.hold({sheets:!1,smoke:0,drawn:p.add(e,{kind:e.kind,x:e.x+e.nx*.1,y:e.y-(e.foot||(e.kind==="window"?(e.pane?.h??1.2)*.42:.05)),z:e.z+e.nz*.1,nx:e.nx,ny:e.ny,nz:e.nz,wide:e.pane?.w??e.wide,reach:e.reach,slope:e.slope,lip:e.lip,open:e.foot?.3:e.pane?.h??1}),x:e.x+e.nx*t.out,y:e.y-(e.foot||t.down),z:e.z+e.nz*t.out,fx:h,fz:O,nx:e.nx,nz:e.nz,length:a,width:t.width,height:t.height,tall:t.tall,size:t.size,face:e.kind==="roof"?null:{nx:e.nx,ny:0,nz:e.nz},foot:e.kind==="roof"?(q,_)=>e.y-((q-e.x)*e.nx+(_-e.z)*e.nz)/Math.max(.35,e.ny)-.15:null});return F.set(e,T),T}function i(o,e,t){let a=0;return e.kin.forEach((h,O)=>{const T=o.fell?0:G((e.fire*1.15+(o.lost?1:o.damage*.75)-.36-.13*O)*2.3,0,1)*Math.min(1,e.fire*2.2);T>.02&&!h.drawn&&(h.drawn=p.add(h,{kind:"window",x:h.x+h.nx*.1,y:h.y-h.h*.4,z:h.z+h.nz*.1,nx:h.nx,ny:0,nz:h.nz,wide:h.w,open:h.h,breathes:!0})),h.drawn&&(Object.assign(h.drawn,{want:T*(.72+.28*h.drawn.own),size:o.grown,broad:1.1}),h.shown=h.drawn.k,h.char=Math.min(1,Math.max(h.char,h.shown*.3)+t*.02*h.shown),a+=h.shown,T===0&&h.shown<.01&&(p.remove(h),h.drawn=null,h.shown=0))}),e.kin.length?a/e.kin.length:0}function f(o,e){const t=F.get(o),a=Math.min(1,e*1.5);t&&(t.drawn.knock=Math.max(t.drawn.knock,a));for(const h of o.kin??[])h.drawn&&(h.drawn.knock=Math.max(h.drawn.knock,a*.8))}function c(o,e){o.lost||o.b.gone||(e.mark??=0,e.char-e.mark>.07&&(e.mark=e.char,d.char(o.b,e.x,e.y+(e.kind==="window"?1.1:.2),e.z,1.5+3.6*e.char,.24)),e.kind==="window"&&e.fire>.28&&!e.blown&&(e.blown=!0,!e.blank&&!e.foot&&d.windows(o.b,e.x,e.y,e.z,1.1)),e.kind==="roof"&&e.fire>.72&&!e.through&&o.opened<2&&o.b.area<le.area&&(e.through=!0,o.opened++,d.char(o.b,e.x,e.y,e.z,3.4,.7),d.open(o.b,e.x,e.y,e.z,e.nx,e.ny,e.nz,1.05,{quiet:!0})))}function s(o){const{b:e}=o;if(e.gone)return!1;for(const t of o.seats)d.char(e,t.x,t.y,t.z,6.5,.5);if(d.char(e,e.x,e.base+e.height*.5,e.z,Math.hypot(e.area**.5,e.height),.6),e.area<le.area&&e.height<le.height){e.scorched=.84,d.collapse(e,e.x,e.base+e.height*.5,e.z,"fire"),o.fell=g,S.drop(o);for(const t of o.seats)for(const a of t.kin??[])a.drawn&&(p.remove(a),a.drawn=null);for(const t of o.seats){const a=F.get(t);a&&(p.remove(t),a.drawn=p.add(t,{kind:"heap",x:a.x,y:a.y,z:a.z,nx:0,ny:1,nz:0,wide:2}),a.drawn.k=.5)}return!0}for(const t of o.seats)t.kind!=="roof"&&n(t.x+t.nx*.5,t.y,t.z+t.nz*.5,.5,.9);return!1}function n(o,e,t,a,h=3){for(let O=0;O<70*a*v;O++)w.particles.fire({x:o+D(-h,h),y:e+D(0,1.5),z:t+D(-h,h),vx:D(-2,2),vy:D(3,11)*Math.sqrt(a),vz:D(-2,2),size:D(.03,.07),sizeEnd:.012,r:3.6,g:1.5,b:.26,r2:1.8,g2:.25,b2:.03,life:D(1.2,3.4),lift:-.6,drag:.75,wind:.9,stretch:.1,fadeIn:.02,weak:!0})}function l(o){g+=o,C++,A.length=0;const e=V.uNight.value;for(const t of R){let a=0,h=0,O=0,T=0,q=0,_=0,Q=0,B=0,N=0,W=0;if(t.grown=.92+.4*(t.lost?1:t.damage)+.075*Math.min(5,t.fire??0),t.seats.forEach((r,Y)=>{let u=F.get(r);if(r.fire<=0){u&&(u.want=u.drawn.want=0,r.shown=u.drawn.k,u.idle||(u.idle=g),g-u.idle>3&&(y.release(u),F.delete(r),p.remove(r),r.shown=0)),r.kin&&i(t,r,o);return}if(u??=P(t,r),u.idle=0,u.want=u.drawn.want=G(.18+r.fire*.95,0,1.1)*(t.lost?Math.min(1,r.fire*1.1):1),r.shown=u.drawn.k,u.drawn.size=t.grown,r.kin&&(u.drawn.broad=1+.35*i(t,r,o)),t.fell&&g-t.fell>.9){const X=M.groundAt(r.x-r.nx*1.6,r.z-r.nz*1.6,t.b.roof+2);u.x+=(r.x-r.nx*1.6-u.x)*Math.min(1,o*2),u.z+=(r.z-r.nz*1.6-u.z)*Math.min(1,o*2),u.y+=((X?.y??t.b.base)+.1-u.y)*Math.min(1,o*3),u.foot=null,u.face=null,u.tall=1,Object.assign(u.drawn.o,{x:u.x,y:u.y,z:u.z})}(C+Y*7)%22===0&&c(t,r);const I=r.fire*r.fire*(r.kind==="roof"?1.6:1);Q+=I,B+=u.x*I,N+=(u.y+(r.kind==="window"?1.6:.6))*I,W+=u.z*I,a+=r.fire,h+=u.x*r.fire,O+=u.y*r.fire,T+=u.z*r.fire,q+=r.nx*r.fire,_+=r.nz*r.fire}),a<.05)continue;const j=Math.min(1,a/4);if(U.over(t,{x:B/Q,y:N/Q,z:W/Q,k:Math.min(1,.42+.16*a+.3*t.damage),hot:Math.min(1.25,.35+.3*a),wide:1.1+.42*Math.min(5,a),stood:g<.5}),e>.02){const r=Math.hypot(q,_)/a,Y=r>.2?q/(r*a):0,u=r>.2?_/(r*a):0,I=.88+.07*Math.sin(g*11+t.x)+.06*Math.sin(g*23.7+t.z),X=.7+1.5*Math.min(1.8,a/2.6),Z=t.b.height>Ae;A.push({x:h/a+Y*3.6,y:O/a+3.5,z:T/a+u*3.6,r:14+7*j,high:Me,rgb:[1,.37,.075],k:X*I*1.25}),A.push({x:h/a+Y*(Z?11:5),y:t.b.base+6.5,z:T/a+u*(Z?11:5),r:18+15*j,high:Me,rgb:[1,.4,.09],k:X*I*.9})}}V.glows.length=0;for(const t of A)V.glows.push(t);p.update(o,k,w.particles.wind),U.update(o,k,w.particles.wind),S.update()}return{begin:m,update:l,lose:s,shower:n,knock:f,held:F,flames:p,facade:S,clear(){m([]),V.glows.length=0},warm(o){p.warm(o),S.warm(o),U.warm(o)}}}export{tt as createHouses};
