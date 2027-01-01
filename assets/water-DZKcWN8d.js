import{e as Q}from"./environment-D4-J356g.js";import{G as g,a as Pe}from"./main-DCkztZS_.js";import{c as Ue}from"./math-Bz02kmtk.js";import{C as N,P as q,M as ne,S as H,e as ie,V as Z,I as be,D as Me,k as Be,j as Re,b as Ye}from"./three.core-0wE2x8gy.js";import"./preload-helper-PPVm8Dsz.js";import"./setup-ckXS_NBg.js";import"./mvt-tags-ChHxm2WZ.js";import"./places-Bc4ypzaA.js";import"./startup-DflcjODo.js";import"./settings-BB7oZA3H.js";import"./arrival-BaLJlwjH.js";import"./_commonjsHelpers-CqkleIqs.js";import"./browser-CbnJDOKh.js";import"./shot-BM_Uvoky.js";import"./charge-CTZI7WVi.js";import"./destruction-Djp4iCFm.js";import"./undo-CJUkEjbb.js";import"./RoundedBoxGeometry-BmuWyzGe.js";import"./three.module--FnqXOAl.js";import"./BufferGeometryUtils-CbSugynu.js";import"./audio-BiB-Ybkq.js";import"./contact-QYkObM1U.js";import"./surfaces-BC0xY_56.js";import"./builder-CtPltWRu.js";import"./imagery-BMnXZ7u7.js";import"./keep-BmOm8ee4.js";import"./plan-market-DjWlRtEU.js";import"./index-mC6RlbID.js";const Se=10,Fe=11,ke=10,se=110,$=`
uniform vec3 uTop;uniform vec3 uRim;uniform vec3 uSunDir;uniform vec3 uSunTone;uniform vec3 uFire;uniform vec3 uFoam;
`,je=`
attribute vec4 aFrom;attribute vec4 aVel;attribute vec4 aLook;
varying vec2 vQ;varying vec3 vRun;varying float vSeed;varying float vAge;varying float vNear;varying float vKind;
void main(){
  float u=position.y+.5,age=aFrom.w,kind=aLook.w;
  // u: 0 the head, 1 the tail.
  float t=max(0.,age-u*aVel.w),slow=1.-(.2+.1*kind)*u*smoothstep(0.,.5,age);
  vec3 vel=aVel.xyz*slow,p=aFrom.xyz+vel*t-vec3(0.,${(g/2).toFixed(3)}*t*t,0.),way=normalize(vel-vec3(0.,${g.toFixed(3)}*t,0.));
  vec3 look=p-cameraPosition;float far=length(look);
  // It wavers more the further back it is.
  float sway=(.05+.16*u)*smoothstep(.05,.6,age)*aLook.x*1.6;
  vec3 side=normalize(cross(way,look)),up=cross(side,way);
  p+=side*sin(u*7.+aLook.y*40.+age*5.)*sway+up*cos(u*5.3+aLook.y*23.+age*4.)*sway;
  float head=smoothstep(0.,.1,u),tail=1.-smoothstep(.35,1.,u);
  float wide=aLook.x*mix(.55+.45*head,.22+.4*tail,smoothstep(.1,1.,u))*smoothstep(-.06,.16,age-u*aVel.w);
  wide=max(wide,far*mix(.0085,.0042,kind)*smoothstep(0.,.3,age)*(.35+.65*tail));
  p+=side*position.x*2.*wide;
  vQ=vec2(position.x*2.,u);vSeed=aLook.y;vAge=age;vKind=kind;vRun=vec3(position.x*2.*wide,u*length(aVel.xyz)*(aVel.w+.22*age),wide);
  // What is still at the rail would fill the picture: it is seen once it is on its way.
  vNear=smoothstep(1.6,4.6,far);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,Ie=`
uniform sampler2D map;
varying vec2 vQ;varying vec3 vRun;varying float vSeed;varying float vAge;varying float vNear;varying float vKind;
#include <common>
${$}
void main(){
  vec2 sd=vec2(fract(vSeed*7.13),fract(vSeed*3.71)),m=vRun.xy;
  // In metres, so that it is as fine near as far: folds along the way it flies, then threads, then beads.
  float slip=vAge*1.3;
  float a=texture2D(map,m*vec2(.42,.1)+sd+vec2(0.,slip*.05)).r-.52,b=texture2D(map,m*vec2(1.05,.21)+sd.yx-vec2(0.,slip*.1)).g-.47,c=texture2D(map,m*vec2(2.4,.62)+sd*2.+vec2(0.,slip*.2)).r-.52,d=texture2D(map,m*vec2(3.1,1.7)+sd.yx*3.).g-.47;
  float tear=clamp(min(vAge*.5,.42)+vQ.y*.7+vKind*.16,0.,1.2),x=abs(vQ.x+a*.9);
  float edge=1.-smoothstep(.45,1.,x+(b*1.1+c*.7)*(.35+tear)+smoothstep(.08,.0,vQ.y)*.5);
  float hole=smoothstep(-.34+.42*tear,-.02+.42*tear,b+c*.7+d*.35+.16*(1.-vQ.x*vQ.x));
  float body=edge*mix(1.,hole,min(1.,.3+tear));
  if(body<.02)discard;
  // Its skin stands in folds: what they lean toward decides what they show.
  float ex=texture2D(map,(m+vec2(.07,0.))*vec2(1.05,.21)+sd.yx-vec2(0.,slip*.1)).g-.47,ey=texture2D(map,(m+vec2(0.,.2))*vec2(1.05,.21)+sd.yx-vec2(0.,slip*.1)).g-.47;
  vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),B=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
  vec3 N=normalize(B*.8+R*(vQ.x*.8+(b-ex)*4.5)+U*((b-ey)*4.5+.12));
  float foam=clamp(.36+.85*smoothstep(-.06,.24,c+d*.6)+.45*tear+.3*smoothstep(.2,.9,vAge)-.3*(1.-x),0.,1.);
  vec3 clear=mix(uRim*.5,uTop*1.5,.5+.5*N.y)*.8;
  vec3 tone=mix(clear,uFoam*(.62+.55*max(0.,N.y*.6+.5)),foam);
  float glint=pow(max(0.,dot(N,normalize(uSunDir+B))),42.);
  tone+=uSunTone*glint*1.6+(uTop*2.2+vec3(.1))*pow(max(0.,N.y),9.)*(1.-foam*.6);
  tone+=uFire*(.1+.5*pow(max(0.,1.-abs(N.y)),3.))*(.4+.6*foam);
  gl_FragColor=vec4(tone,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a=body*vNear*mix(.5,.96,foam);
}`,Te="{vec4 f=projectionMatrix*vec4(mv.xyz*max(.8,1.-.4/max(.5,length(mv.xyz))),1.);if(f.w>0.)gl_Position.z=f.z/f.w*gl_Position.w;}",Xe=`
attribute vec4 aSpot;attribute vec4 aWay;attribute vec4 aRun;
uniform sampler2D map;
varying vec2 vC;varying float vT;varying float vSeed;varying float vLip;
void main(){
  float t=aWay.w,S=aRun.w,v=position.y+.5,a=position.x*6.2831853;
  vec3 N=normalize(aWay.xyz),T=normalize(cross(abs(N.y)>.75?vec3(1.,0.,0.):vec3(0.,1.,0.),N)),U=cross(N,T);
  // Round the ring without a seam.
  vec2 c=vec2(cos(a),sin(a)),sd=vec2(fract(aSpot.w*5.3),fract(aSpot.w*2.9));
  float lobe=texture2D(map,c*.21+sd).r*1.1+texture2D(map,c*.62+sd.yx).g*.75-.42,spike=texture2D(map,c*1.7+sd).r;
  vec3 out1=T*c.x+U*c.y;
  float go=1.-exp(-t*4.2),base=S*(.25+2.5*go*(.5+.85*lobe));
  // Up and out at once, slower at the foot, and down again by its own weight.
  float high=S*(2.9*t*exp(-t*2.1)*1.9)*(.45+lobe+.75*spike*v);
  vec3 p=aSpot.xyz+out1*(base+v*high*.62)+N*(v*high*1.05+.05)+aRun.xyz*t*(.3+.7*v)*.5;
  p.y-=4.4*t*t*v*(.6+.6*spike);
  vC=vec2(a,v);vT=t;vSeed=aSpot.w;vLip=spike;
  vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;${Te}
}`,qe=`
uniform sampler2D map;
varying vec2 vC;varying float vT;varying float vSeed;varying float vLip;
#include <common>
${$}
void main(){
  vec2 sd=vec2(fract(vSeed*7.13),fract(vSeed*3.71)),c=vec2(cos(vC.x),sin(vC.x));float v=vC.y;
  float a=texture2D(map,c*(.5+.22*v)+sd+vec2(0.,v*.18)).g-.47,b=texture2D(map,c*(1.15+.4*v)+sd.yx+vec2(v*.3,0.)).r-.52,d=texture2D(map,c*(2.6+1.2*v)+sd).g-.47;
  // As fine across as along, so that it opens into lace and then flecks, and never into rays.
  vec2 at=c*(.55+vT*1.1+v*(.35+vT*.9));
  float lace=texture2D(map,at*1.9+sd.yx).g-.47,fleck=texture2D(map,at*4.6+sd).r-.52,thin=smoothstep(.04,.45,vT);
  a+=(lace*1.1+fleck*.5)*(.35+.95*thin);b+=fleck*.8*thin;
  // Whole sides of it give out first: a ring that opens evenly looks drawn.
  a+=(texture2D(map,c*.34+sd.yx*1.7).g-.47)*2.4*thin;
  float open=smoothstep(.02,.7,vT)*.5+v*.34;
  float body=smoothstep(open-.42,open-.12,a+b*.8+d*.4+.16+(vLip-.5)*.5*v)*smoothstep(1.,.86,v+(b+d)*.5)*(1.-smoothstep(.34,.92,vT));
  if(body<.02)discard;
  float foam=clamp(.5+(b+d)*1.5+lace*.9+v*.25,0.,1.);
  vec3 tone=mix(uTop*1.1+uRim*.4,uFoam*1.08,foam)+uFire*(.12+.3*foam)+uSunTone*.12*foam;
  gl_FragColor=vec4(tone,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a=body*mix(.34,.86,foam);
}`,He=`
attribute vec4 aFade;varying vec2 vQ;varying vec4 vF;
void main(){vQ=position.xy*2.;vF=aFade;vec4 mv=viewMatrix*instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;${Te}}`,Ze=`
uniform sampler2D map;uniform float uTime;varying vec2 vQ;varying vec4 vF;
#include <common>
${$}
void main(){
  vec2 sd=vec2(fract(vF.y*5.3),fract(vF.y*2.9));
  // vF.w: 1 as it lands, 0 once it has run off.
  float fresh=vF.w,n=texture2D(map,vQ*.35+sd).r-.55,m=texture2D(map,vQ*1.1+sd.yx).g-.47,low=smoothstep(.15,-.7,vQ.y)*vF.z;
  float run=texture2D(map,vec2(vQ.x*2.1+sd.x,vQ.y*.14+sd.y+fresh*.35)).g-.47,thread=texture2D(map,vec2(vQ.x*5.3+sd.y,vQ.y*.3+sd.x+fresh*1.5)).r-.52;
  // Round where it struck, drawn out into runs only below.
  float a=smoothstep(.92,.3,length(vQ*vec2(1.,1.-.3*low))+n*.8+m*.3+run*1.5*low);
  // For a moment all of it is white water; then what is left of that streams down in threads.
  float burst=smoothstep(.86,1.,fresh),film=smoothstep(.0,.3,m*.8+n+.34*burst+thread*.4)*burst;
  float stream=smoothstep(.02,.26,run+thread*.75)*smoothstep(.0,.45,fresh)*(.2+.5*vF.z)*smoothstep(1.,.5,length(vQ));
  float white=clamp(max(film,stream*(.28+.5*burst)),0.,1.);
  float cover=max(a*(.56-.1*stream),white*a*.95)*vF.x;
  if(cover<.01)discard;
  // Wet is dark, with the sky and the fire in what still runs.
  vec3 tone=(uTop*.35+uRim*.3+uFire*.22)*stream*.6;
  gl_FragColor=vec4(mix(tone,uFoam*.85+uFire*.18,white),cover);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,re=4,$e=`
attribute vec4 aFrom;attribute vec4 aVel;attribute vec2 aSpan;varying vec3 vH;varying float vT;varying float vSeed;
void main(){
  float t=mix(aVel.w,min(aFrom.w,aSpan.x),position.y+.5);
  vec3 p=aFrom.xyz+aVel.xyz*t-vec3(0.,${(g/2).toFixed(3)}*t*t,0.),way=aVel.xyz-vec3(0.,${g.toFixed(3)}*t,0.);
  vT=t/aSpan.x;vSeed=aSpan.y;
  float wide=.07+.62*pow(vT,1.35);
  vec3 side=normalize(cross(way,cameraPosition-p));
  vH=vec3(position.x*2.,t*length(aVel.xyz),wide);
  // It hangs lower than it flew where it has come apart.
  p+=side*position.x*2.*wide-vec3(0.,.25*vT*vT*wide,0.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,Ge=`
uniform sampler2D map;uniform float uTime;varying vec3 vH;varying float vT;varying float vSeed;
#include <common>
${$}
void main(){
  // Everything in it travels with it.
  float s=vH.y-uTime*21.,q=vH.x*vH.z;
  float a=texture2D(map,vec2(s*.045,q*.5+vSeed)).r-.5,b=texture2D(map,vec2(s*.13,q*1.3+vSeed*3.)).g-.47,c=texture2D(map,vec2(s*.42,q*3.2+vSeed*7.)).r-.5;
  float e=abs(vH.x+a*.9*vT),tear=smoothstep(.12,1.,vT);
  float body=smoothstep(1.,mix(.72,.1,tear),e+(b*1.5+c*.9)*tear);
  float rope=smoothstep(-.12,.3,b+c*.5);
  float k=body*mix(1.,.25+.75*rope,tear)*mix(.92,.62,tear)*smoothstep(1.02,.94,vT);
  if(k<.01)discard;
  vec3 tone=mix(uTop*1.1+uRim*.5,uFoam,.45+.55*max(rope*tear,smoothstep(.75,.2,e)));
  gl_FragColor=vec4(tone,k);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;function kt({scene:ve,effects:De,detail:b=1,random:u}){const{particles:S}=De,e=(i,o)=>i+u()*(o-i),w={uTop:{value:new N},uRim:{value:new N},uSunDir:{value:new Z(0,1,0)},uSunTone:{value:new N},uFire:{value:new N},uFoam:{value:new N}},G=(i,o,c)=>(i.instanceCount=0,o.map(([s,t])=>{const v=new be(new Float32Array(c*t),t);return v.setUsage(Me),i.setAttribute(s,v),v})),K=i=>{const o=new Ye;return o.index=i.index,o.setAttribute("position",i.attributes.position),o},L=K(new q(1,1,2,26)),[ce,le,me]=G(L,[["aFrom",4],["aVel",4],["aLook",4]],Se*Fe),P=new ne(L,new H({vertexShader:je,fragmentShader:Ie,uniforms:{...w,map:S.map},transparent:!0,depthWrite:!1,side:ie})),U=K(new q(1,1,72,7)),[fe,ue,pe]=G(U,[["aSpot",4],["aWay",4],["aRun",4]],ke),B=new ne(U,new H({vertexShader:Xe,fragmentShader:qe,uniforms:{...w,map:S.map},transparent:!0,depthWrite:!1,side:ie})),R=K(new q(1,1,1,46)),[de,he,xe]=G(R,[["aFrom",4],["aVel",4],["aSpan",2]],re),Y=new ne(R,new H({vertexShader:$e,fragmentShader:Ge,uniforms:{...w,map:S.map,uTime:Q.uTime},transparent:!0,depthWrite:!1,side:ie})),ye=new q(1,1),j=new be(new Float32Array(se*4),4);j.setUsage(Me),ye.setAttribute("aFade",j);const F=new Be(ye,new H({vertexShader:He,fragmentShader:Ze,uniforms:{...w,map:S.map,uTime:Q.uTime},transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),se);for(const[i,o,c]of[[P,"thrown water",8],[B,"splash crowns",8],[Y,"hoses",8],[F,"wet",2]])Object.assign(i,{frustumCulled:!1,name:o,renderOrder:c,visible:!1}),ve.add(i);const M=[],D=[],k=[],_=[],ge=new Re,V=new Z,A=new Z,T=new Z,p={r:1,g:1,b:1};let we=0;const I=Array.from({length:re},(i,o)=>({age:0,cut:0,span:1,seed:o*.37+.1,on:!1,live:!1,from:{x:0,y:0,z:0},v:{vx:0,vy:0,vz:0}})),W=(i,o,c,s,t,v,l,n,{alpha:a=.6,floor:r=-1e9,end:m=.03,stretch:h=.04,delay:f=0}={})=>S.drop({x:i,y:o,z:c,vx:s,vy:t,vz:v,size:l,sizeEnd:m,r:.72*p.r,g:.8*p.g,b:.86*p.b,alpha:a,life:n,lift:-g,drag:.12,stretch:h,floor:r,delay:f,weak:!0,kind:0}),X=(i,o,c,s,t,v,l,n,a,r=.22,m=.8)=>S.smoke({x:i,y:o,z:c,vx:s,vy:t,vz:v,size:l,sizeEnd:n,r:m*.94*p.r,g:m*.98*p.g,b:m*p.b,alpha:r,life:a,drag:1.5,lift:-.5,wind:.35,spin:e(-.5,.5),fadeIn:.06,weak:!0});function _e(i,o,c,s={}){const t={x:i.x,y:i.y,z:i.z,vx:o.vx,vy:o.vy,vz:o.vz,size:c,seed:u(),age:0,drip:0,from:{...i},strands:[],...s},v=Math.hypot(o.vx,o.vy,o.vz),l=Math.max(5,Math.round(Fe*Math.min(1,.45+.55*b)));for(let a=0;a<l;a++){const r=a<4?.35:1,m=a*2.4+t.seed*6.28,h=r*(.5+.5*u())*.052*v,f=Math.hypot(o.vx,o.vz)||1,d=o.vz/f,O=-o.vx/f;t.strands.push({vx:o.vx*(1-.03*a*r*u())+d*Math.cos(m)*h,vy:o.vy+Math.sin(m)*h*.8,vz:o.vz*(1-.03*a*r*u())+O*Math.cos(m)*h,out:.1+.05*u()+(a<4?0:.05),wide:c*(a<4?.5+.14*u():.17+.16*u()),seed:u(),kind:a<4?0:1})}t.at={...i},M.push(t),M.length>Se&&M.shift();const n=Math.max(.08,4.5/(v||1));for(let a=0;a<26*b;a++)W(i.x+o.vx*n+e(-.3,.3),i.y+o.vy*n-g*n*n/2+e(-.25,.25),i.z+o.vz*n+e(-.3,.3),o.vx*e(.55,.98)+e(-1,1),o.vy*e(.6,1.05)+e(-.6,1),o.vz*e(.55,.98)+e(-1,1),e(.03,.085),e(.5,1.1),{stretch:.03});return t}function We(i,o,c,s,t,v,l,n,a){const r=T.set(s,t,v).normalize().clone();Math.hypot(n.vx,n.vy,n.vz);const m=l/.72,h=Math.abs(r.y)>.75;V.set(0,1,0),h&&V.set(1,0,0);const f=V.clone().cross(r).normalize(),d=r.clone().cross(f),O=n.vx*r.x+n.vy*r.y+n.vz*r.z,te=[n.vx-r.x*O,n.vy-r.y*O,n.vz-r.z*O];D.push({x:i+r.x*.06,y:o+r.y*.06,z:c+r.z*.06,n:[r.x,r.y,r.z],run:te.map(C=>C*.3),size:l*1.25,age:0,seed:++we*.618%1}),D.length>ke&&D.shift();const Le=Math.round(130*m*b);for(let C=0;C<Le;C++){const E=u()*6.283,z=e(1.2,6.5)*Math.sqrt(m),x=Math.cos(E),y=Math.sin(E),ae=e(1.2,6.2),oe=e(.2,1.1)*m;W(i+r.x*.25+(f.x*x+d.x*y)*oe,o+r.y*.25+(f.y*x+d.y*y)*oe,c+r.z*.25+(f.z*x+d.z*y)*oe,(f.x*x+d.x*y)*z+r.x*ae+te[0]*.15,(f.y*x+d.y*y)*z+r.y*ae+e(.2,2.4),(f.z*x+d.z*y)*z+r.z*ae+te[2]*.15,e(.035,.12)*(u()<.12?1.9:1)*Math.sqrt(m),e(.7,1.6),{floor:a,alpha:e(.55,.95),stretch:.012,delay:e(0,.08)})}for(let C=0;C<13*m*b;C++){const E=u()*6.283,z=e(.4,2.2),x=Math.cos(E),y=Math.sin(E);X(i+r.x*.7+(f.x*x+d.x*y)*z*.4,Math.max((a??-1e9)+1.2,o+r.y*.7+(f.y*x+d.y*y)*z*.4),c+r.z*.7+(f.z*x+d.z*y)*z*.4,(f.x*x+d.x*y)*z+r.x*e(.6,2),(f.y*x+d.y*y)*z+e(0,1),(f.z*x+d.z*y)*z+r.z*e(.6,2),e(.8,1.5)*m,e(2.4,4.2)*m,e(1.2,2.6),e(.12,.24))}J(i,o,c,r,l*(h?5.2:4.6))}function J(i,o,c,s,t){k.push({x:i+s.x*.05,y:o+s.y*.05-(Math.abs(s.y)<.5?t*.12:0),z:c+s.z*.05,n:[s.x,s.y,s.z],size:t,age:0,seed:++we*.618%1,steep:1-Math.abs(s.y)}),k.length>se&&k.shift()}function Ce(i,o,c,s,t,v){W(i+s*.12+e(-.8,.8)*Math.abs(t),o+e(-.5,.2),c+t*.12+e(-.8,.8)*Math.abs(s),s*e(0,.35),e(-.8,0),t*e(0,.35),e(.03,.075),e(.5,1.1),{alpha:.6*v,stretch:.16})}function ze(i,o,c,s,t=0,v=0){for(let l=0;l<Math.round((7+13*s)*Math.min(1,b+.2));l++)S.smoke({x:i+e(-.8,.8),y:o+e(-.4,.7),z:c+e(-.8,.8),vx:t*e(.4,2.2)+e(-.7,.7),vy:e(1.8,5.2),vz:v*e(.4,2.2)+e(-.7,.7),heat:.8,size:e(.9,1.5),sizeEnd:e(3.8,7)*(.7+.5*s),r:.95*p.r,g:.93*p.g,b:.93*p.b,r2:.7*p.r,g2:.7*p.g,b2:.72*p.b,alpha:e(.34,.56),life:e(2.6,5.6),drag:.6,lift:.7,wind:.6,spin:e(-.6,.6),fadeIn:.07,delay:e(0,.35),weak:l>10})}function Ve(i,o,c,s,t,v){_.push({x:i,y:o,z:c,k:s,nx:t,nz:v,age:0,due:0}),_.length>24&&_.shift()}function Qe(i,o,c,s){const t=I[i],v=Pe(o,c,23);if(t.live||Object.assign(t,{live:!0,age:0,cut:0}),Object.assign(t.from,o),t.v=v,t.on=!0,t.span=Math.hypot(c.x-o.x,c.z-o.z)/Math.hypot(v.vx,v.vz),u()<s*40*b){const l=t.span*e(.35,1);l<t.age&&W(o.x+v.vx*l,o.y+v.vy*l-g*l*l/2,o.z+v.vz*l,v.vx*.8+e(-.8,.8),v.vy-g*l+e(-.8,.3),v.vz*.8+e(-.8,.8),e(.03,.09),e(.4,.9))}t.age<t.span||(u()<s*18&&X(c.x,c.y,c.z,e(-1.6,1.6),e(.2,1.8),e(-1.6,1.6),e(.4,.8),e(1.6,2.8),e(.8,1.6),e(.2,.36)),u()<s*5&&ze(c.x,c.y,c.z,.12))}function Ae(i,o,c,s,t){const v=I[re-1],l=13.2*Math.sqrt(s),n=.5*Math.sin(Q.uTime.value*1.7);v.live||Object.assign(v,{live:!0,age:0,cut:0}),v.from.x=i,v.from.y=o,v.from.z=c,v.v={vx:n+.35,vy:l,vz:.3-n},v.span=l/g*1.25,v.on=!0;const a=l*l/(2*g),r=t*b*s;for(let m=u()<r*150%1?Math.ceil(r*150):Math.floor(r*150);m>0;m--){const h=u()*6.283,f=e(.2,2.1);W(i+e(-.1,.1),o+e(0,.5),c+e(-.1,.1),Math.cos(h)*f,l*e(.72,1.04),Math.sin(h)*f,e(.05,.14),e(1.5,2.6),{alpha:e(.4,.75),end:.16,stretch:.06,floor:o-.1})}for(let m=u()<r*26%1?Math.ceil(r*26):Math.floor(r*26);m>0;m--){const h=u()*6.283,f=e(.5,2.6),d=u()<.7;X(i+e(-.4,.4),d?o+a*e(.7,1.02):o+.3,c+e(-.4,.4),Math.cos(h)*f,e(d?-.6:.2,.8),Math.sin(h)*f,e(.5,1),e(2.2,3.8),e(1.2,2.4),e(.14,.28))}u()<t*.8&&J(i+e(-2.5,2.5),o,c+e(-2.5,2.5),T.set(0,1,0).clone(),e(2,4))}function Oe(i,o,c){for(let s=M.length-1;s>=0;s--){const t=M[s];t.age+=i;let v=i,l=null;for(;v>1e-5&&!l;){const n=Math.min(v,.011111111111111112),a={x:t.x,y:t.y,z:t.z};v-=n,t.x+=t.vx*n,t.y+=t.vy*n-g*n*n/2,t.z+=t.vz*n,t.vy-=g*n,l=o(t,a)}for(Math.hypot(t.x-t.from.x,t.y-t.from.y,t.z-t.from.z)>6.5&&(t.drip+=i*(95*b));t.drip>1;){t.drip--;const n=t.size*.45,a=e(0,.34),r=1-.2*a;W(t.x-t.vx*a*.55+e(-n,n),t.y-t.vy*a*.55+e(-n,n),t.z-t.vz*a*.55+e(-n,n),t.vx*r*e(.85,1)+e(-.8,.8),t.vy*r+e(-.9,.5),t.vz*r*e(.85,1)+e(-.8,.8),e(.03,.1),e(.35,.8),{stretch:.03,alpha:e(.5,.9)})}(l||t.age>7)&&(M.splice(s,1),l&&c(t,l))}}function Ee(i,o){const c=Q.uNight.value,s=1-c;w.uTop.value.setRGB(.055+.2*s,.085+.34*s,.16+.52*s),w.uRim.value.setRGB(.15+.47*s,.14+.52*s,.16+.58*s),w.uSunDir.value.copy(Q.uSun.value),w.uSunTone.value.copy(Q.uSunColor.value).multiplyScalar(.12+.5*s),w.uFire.value.setRGB(1.1*o,.38*o,.08*o);const t=1+3.6*c;p.r=t+1.5*o,p.g=t+.55*o,p.b=t*1.04+.12*o,w.uFoam.value.setRGB(.2+.62*s+.25*o,.23+.66*s+.1*o,.29+.68*s)}const ee=i=>{for(const o of i)o.needsUpdate=!0};function Ne(i,o,c=0){Ee(o,c);let s=0;for(const n of M)for(const a of n.strands)ce.setXYZW(s,n.at.x,n.at.y,n.at.z,n.age),le.setXYZW(s,a.vx,a.vy,a.vz,a.out),me.setXYZW(s,a.wide,a.seed,0,a.kind),s++;L.instanceCount=s,P.visible=s>0;for(let n=_.length-1;n>=0;n--){const a=_[n],r=1-(a.age+=i)/6;if(r<=0){_.splice(n,1);continue}for(a.due+=i*(3+9*r)*b;a.due>1;a.due--)S.smoke({x:a.x+e(-.7,.7)*Math.abs(a.nz)+a.nx*.2,y:a.y+e(-.5,.6),z:a.z+e(-.7,.7)*Math.abs(a.nx)+a.nz*.2,vx:a.nx*e(.2,.9),vy:e(1.1,2.4),vz:a.nz*e(.2,.9),size:e(.4,.8),sizeEnd:e(2.2,4),r:.95*p.r,g:.93*p.g,b:.93*p.b,r2:.6*p.r,g2:.6*p.g,b2:.62*p.b,alpha:e(.2,.42)*a.k*(.3+.7*r),life:e(2,4),drag:.6,lift:.5,wind:.7,spin:e(-.4,.4),fadeIn:.15,weak:!0})}let t=0;for(const n of I)if(n.live){if(n.on)n.age+=i;else if((n.cut+=i)>n.span){n.live=!1;continue}de.setXYZW(t,n.from.x,n.from.y,n.from.z,n.age),he.setXYZW(t,n.v.vx,n.v.vy,n.v.vz,n.cut),xe.setXY(t,n.span,n.seed),t++,n.on=!1}R.instanceCount=t,Y.visible=t>0,t&&ee([de,he,xe]);let v=0;for(let n=D.length-1;n>=0;n--){const a=D[n];if((a.age+=i)>1.05){D.splice(n,1);continue}fe.setXYZW(v,a.x,a.y,a.z,a.seed),ue.setXYZW(v,a.n[0],a.n[1],a.n[2],a.age),pe.setXYZW(v,a.run[0],a.run[1],a.run[2],a.size),v++}U.instanceCount=v,B.visible=v>0;let l=0;for(let n=k.length-1;n>=0;n--){const a=k[n];if(a.age+=i,a.age>48){k.splice(n,1);continue}T.set(...a.n),A.set(0,1,0),Math.abs(T.y)>.95&&A.set(1,0,0),V.crossVectors(A,T).normalize(),A.crossVectors(T,V);const r=a.size*(.5+.5*Math.min(1,a.age*3.2)),m=r*(1+.35*a.steep*Math.min(1,a.age*.4));ge.makeBasis(V,A,T).scale(T.set(r,m,1)).setPosition(a.x,a.y-(m-r)*.4,a.z),F.setMatrixAt(l,ge),j.setXYZW(l,Math.min(1,a.age*9)*Ue((48-a.age)/34,0,1),a.seed,a.steep,Math.max(0,1-a.age/5)),l++}F.count=l,F.visible=l>0,s&&ee([ce,le,me]),v&&ee([fe,ue,pe]),l&&(F.instanceMatrix.needsUpdate=!0,j.needsUpdate=!0)}return{launch:_e,burst:We,steam:ze,smoulder:Ve,stream:Qe,gush:Ae,mist:X,bead:W,stain:J,runoff:Ce,fly:Oe,update:Ne,bombs:M,wet:k,warm(i){for(const o of[P,B,Y,F])o.visible=i;L.instanceCount=U.instanceCount=R.instanceCount=i?1:0,F.count=i?1:0},clear(){M.length=D.length=k.length=_.length=0;for(const i of I)i.live=i.on=!1},dispose(){for(const i of[P,B,Y,F])ve.remove(i),i.geometry.dispose(),i.material.dispose()}}}export{kt as createWater};
