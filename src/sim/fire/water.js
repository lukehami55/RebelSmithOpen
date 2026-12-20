// Water thrown from the bucket. A bomb is one heavy mass that wobbles as it goes, strings out behind and breaks where it lands: a crown
// of sheets, a ring of spray, mist, and what runs down the wall after. One transparent draw for the masses, one for the sheets; the
// rest are the game's own particles.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {arcTo,G} from './aim.js';
import {clamp} from '../../game/core/math.js';

const BOMBS=10,PARTS=5,SHEETS=150,WET=110;
const SKY=/* glsl */`
uniform vec3 uTop;uniform vec3 uRim;uniform vec3 uSunDir;uniform vec3 uSunTone;uniform vec3 uFire;
vec3 skyAt(vec3 d){return mix(uRim,uTop,smoothstep(-.1,.65,d.y))*(d.y<0.?mix(1.,.42,min(1.,-d.y*2.2)):1.);}
`;
const NOISE=/* glsl */`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
// How far the skin stands out along a direction: slow modes of a sloshing mass, then lumps the air draws back off it.
float skin(vec3 d,float t,vec3 way,float fast,float rough){
  float back=-dot(d,way),lump=n3(d*2.1+vec3(t*.9,-t*1.3,t*.6))-.5;
  float m=.12*sin(d.x*2.2+t*6.3)*cos(d.y*1.9-t*5.1)+.1*sin(d.z*2.9-t*7.1+1.3)*cos(d.x*1.8-t*3.4)+.045*sin(d.y*5.1+t*9.);
  return 1.+m+lump*(.34+.5*smoothstep(-.1,.9,back))+(n3(d*4.6-way*t*2.4)-.5)*rough*(.08+.24*smoothstep(.2,1.,back))+smoothstep(.3,1.,back)*fast*(.34+lump*1.1)-smoothstep(.5,1.,-back)*fast*.14;
}`;
const BODY_V=/* glsl */`
attribute vec4 aSpot;attribute vec4 aWay;
varying vec3 vP;varying vec3 vO;varying float vT;varying vec3 vWay;varying float vFast;varying float vRough;
${NOISE}
void main(){
  float t=aWay.w;vec3 d=normalize(position);
  vWay=normalize(aWay.xyz+vec3(0.,1e-4,0.));vRough=smoothstep(.2,.6,aSpot.w);vFast=clamp(length(aWay.xyz)*.03,0.,.85)*(.35+.65*vRough);vO=d;vT=t;
  vP=aSpot.xyz+d*skin(d,t,vWay,vFast,vRough)*aSpot.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
const BODY_F=/* glsl */`
varying vec3 vP;varying vec3 vO;varying float vT;varying vec3 vWay;varying float vFast;varying float vRough;
#include <common>
${SKY}${NOISE}
void main(){
  // The shape again at every pixel, so that its folds are smooth however close it is.
  vec3 d=normalize(vO),a=normalize(cross(d,abs(d.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),b=cross(d,a);
  float k0=skin(d,vT,vWay,vFast,vRough);
  vec3 da=normalize(d+a*.05),db=normalize(d+b*.05),p0=d*k0;
  vec3 N=normalize(cross(da*skin(da,vT,vWay,vFast,vRough)-p0,db*skin(db,vT,vWay,vFast,vRough)-p0)),V=normalize(cameraPosition-vP);
  if(dot(N,d)<0.)N=-N;
  float ra=n3(d*3.4+vec3(0.,vT*2.4,0.))-.5,rb=n3(d*3.4+vec3(7.,vT*2.1,3.))-.5;
  N=normalize(N+(a*ra+b*rb)*.3*vRough);
  float nv=max(0.,dot(N,V)),fres=.025+.975*pow(1.-nv,4.6);
  vec3 bent=refract(-V,N,.75),mirror=reflect(-V,N);
  // A lump of water shows what is behind it upside down: the sky low in it, the dark street high in it.
  float low=smoothstep(.5,-.9,bent.y);low*=low;
  vec3 c=skyAt(vec3(bent.x,.05+.4*low,bent.z))*vec3(.6,.82,.88)*low*.5*(.3+.7*nv);
  c+=uFire*(.1+.55*pow(max(0.,bent.x*.4+.6-abs(bent.y)),3.))*nv*.5;
  c+=skyAt(mirror)*fres*1.15;
  c+=uSunTone*(pow(max(0.,dot(mirror,uSunDir)),260.)*7.+pow(max(0.,dot(mirror,uSunDir)),20.)*.2);
  // Light gathers in moving threads, as on the floor of a pool.
  float web=1.-abs(2.*n3(d*4.2+vec3(vT*1.2,-vT*1.7,vT))-1.);web*=1.-abs(2.*n3(d*6.1-vec3(vT,vT*1.4,0.))-1.);
  c+=(uRim*.9+uFire*.5)*pow(web,5.)*.9*nv;
  // Lamps and flames along the street glance off every fold.
  c+=uFire*(pow(max(0.,1.-abs(mirror.y+.06)*3.2),3.)*(.12+.9*fres));
  // White only where the air tears it, at the trailing edge.
  float froth=smoothstep(1.3,1.8,k0)*(.5+.5*n3(d*9.+vT*2.));
  c=mix(c,uTop*.55+uRim*.62+uFire*.22,froth*.6);
  // Clear in the middle, so that the street is seen through it; dense where it is seen edge on.
  float cover=clamp(.34+.5*pow(1.-nv,1.6)+.25*low,0.,.95);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a=mix(cover,.9,max(fres*.6,froth*.6));
}`;
const SHEET_V=/* glsl */`
attribute vec4 aSpot;attribute vec4 aWay;attribute vec4 aUp;
varying vec2 vQ;varying float vU;varying float vSeed;varying float vK;
void main(){
  vQ=position.xy*2.;vU=aUp.w;vSeed=aSpot.w;vK=aWay.w;
  // A curved scrap of water: wide across its way, its leading lip curling over.
  vec3 w=normalize(aWay.xyz),n=normalize(aUp.xyz),s=normalize(cross(w,n));n=normalize(cross(s,w));
  float L=length(aWay.xyz);
  vec3 p=aSpot.xyz+s*position.x*aWay.w*(1.+.3*vQ.y)+w*position.y*L+n*(vQ.x*vQ.x*-.22*aWay.w+vQ.y*vQ.y*.16*L);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const SHEET_F=/* glsl */`
uniform sampler2D map;
varying vec2 vQ;varying float vU;varying float vSeed;varying float vK;
#include <common>
${SKY}
void main(){
  vec2 sd=vec2(fract(vSeed*7.13),fract(vSeed*3.71));
  // Drawn out along its way: a film first, then threads, then strings of drops.
  float film=texture2D(map,vQ*vec2(.34,.15)+sd+vec2(0.,-vU*.12)).r,thread=texture2D(map,vQ*vec2(1.15,.16)+sd.yx+vec2(0.,-vU*.2)).g,drop=texture2D(map,vQ*vec2(1.9,.95)+sd-vec2(0.,vU*.5)).g;
  float r=length(vec2(vQ.x*(1.05-.25*vQ.y),vQ.y*.96));
  float edge=1.-smoothstep(.28,1.,r+(film-.55)*.6);
  float torn=mix(film*1.25-.3,thread*1.5-.42,smoothstep(0.,.45,vU));torn=mix(torn,drop*2.1-.8,smoothstep(.4,1.,vU));
  float body=edge*(1.2-.5*vU)*smoothstep(0.,.5,torn+edge*.42-vU*.2);
  if(body<.012)discard;
  float bright=.55+.75*thread*thread+.3*smoothstep(.5,.9,vQ.y);
  vec3 c=(uTop*.6+uRim*.75+vec3(.012))*bright+uFire*(.16+.3*thread)+uSunTone*.14*bright;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a=body*.6*(1.-vU*vU*vU)*smoothstep(0.,.05,vU+.03);
}`;
const WET_V=/* glsl */`
attribute vec4 aFade;varying vec2 vQ;varying vec4 vF;
void main(){vQ=position.xy*2.;vF=aFade;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`;
const WET_F=/* glsl */`
uniform sampler2D map;varying vec2 vQ;varying vec4 vF;
#include <common>
${SKY}
void main(){
  vec2 sd=vec2(fract(vF.y*5.3),fract(vF.y*2.9));
  float n=texture2D(map,vQ*.35+sd).r-.55,m=texture2D(map,vQ*1.1+sd.yx).g-.47,low=smoothstep(.15,-.7,vQ.y)*vF.z;
  float run=texture2D(map,vec2(vQ.x*1.3+sd.x,vQ.y*.14+sd.y+vF.w*.05)).g-.47;
  // Round where it struck, drawn out into runs only below.
  float a=smoothstep(.92,.3,length(vQ*vec2(1.,1.-.3*low))+n*.8+m*.3+run*1.5*low);
  if(a*vF.x<.01)discard;
  // Wet is dark, with a little of the sky in what still runs.
  float sheen=smoothstep(.04,.26,run+m*.5)*vF.w;
  gl_FragColor=vec4((uTop*.3+uRim*.35+uFire*.22)*sheen,a*vF.x*(.56-.2*sheen));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// A hose: one ribbon along its arc that faces the eye, whole where it leaves and torn to white ropes and drops where it comes down.
const HOSES=4,HOSE_V=/* glsl */`
attribute vec4 aFrom;attribute vec4 aVel;attribute vec2 aSpan;varying vec3 vH;varying float vT;varying float vSeed;
void main(){
  float t=mix(aVel.w,min(aFrom.w,aSpan.x),position.y+.5);
  vec3 p=aFrom.xyz+aVel.xyz*t-vec3(0.,${(G/2).toFixed(3)}*t*t,0.),way=aVel.xyz-vec3(0.,${G.toFixed(3)}*t,0.);
  vT=t/aSpan.x;vSeed=aSpan.y;
  float wide=.07+.62*pow(vT,1.35);
  vec3 side=normalize(cross(way,cameraPosition-p));
  vH=vec3(position.x*2.,t*length(aVel.xyz),wide);
  // It hangs lower than it flew where it has come apart.
  p+=side*position.x*2.*wide-vec3(0.,.25*vT*vT*wide,0.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const HOSE_F=/* glsl */`
uniform sampler2D map;uniform float uTime;varying vec3 vH;varying float vT;varying float vSeed;
#include <common>
${SKY}uniform vec3 uFoam;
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
}`;

export function createWater({scene,effects,detail=1,random:R}) {
  const {particles}=effects,r=(a,b)=>a+R()*(b-a);
  const tone={uTop:{value:new THREE.Color()},uRim:{value:new THREE.Color()},uSunDir:{value:new THREE.Vector3(0,1,0)},uSunTone:{value:new THREE.Color()},uFire:{value:new THREE.Color()},uFoam:{value:new THREE.Color()}};
  const inst=(g,names,n)=>{g.instanceCount=0;return names.map(([name,w])=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*w),w);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(name,a);return a;});};
  const copy=g=>{const b=new THREE.InstancedBufferGeometry();b.index=g.index;b.setAttribute('position',g.attributes.position);return b;};
  const ball=copy(new THREE.IcosahedronGeometry(1,detail>.8?13:8)),[aSpot,aWay]=inst(ball,[['aSpot',4],['aWay',4]],BOMBS*PARTS);
  const body=new THREE.Mesh(ball,new THREE.ShaderMaterial({vertexShader:BODY_V,fragmentShader:BODY_F,uniforms:tone,transparent:true,depthWrite:true}));
  const quad=copy(new THREE.PlaneGeometry(1,1,6,5)),[sSpot,sWay,sUp]=inst(quad,[['aSpot',4],['aWay',4],['aUp',4]],SHEETS);
  const sheets=new THREE.Mesh(quad,new THREE.ShaderMaterial({vertexShader:SHEET_V,fragmentShader:SHEET_F,uniforms:{...tone,map:particles.map},transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  const strip=copy(new THREE.PlaneGeometry(1,1,1,46)),[hFrom,hVel,hSpan]=inst(strip,[['aFrom',4],['aVel',4],['aSpan',2]],HOSES);
  const jets=new THREE.Mesh(strip,new THREE.ShaderMaterial({vertexShader:HOSE_V,fragmentShader:HOSE_F,uniforms:{...tone,map:particles.map,uTime:env.uTime},transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  const wetGeo=new THREE.PlaneGeometry(1,1),aFade=new THREE.InstancedBufferAttribute(new Float32Array(WET*4),4);
  aFade.setUsage(THREE.DynamicDrawUsage);wetGeo.setAttribute('aFade',aFade);
  const stains=new THREE.InstancedMesh(wetGeo,new THREE.ShaderMaterial({vertexShader:WET_V,fragmentShader:WET_F,uniforms:{...tone,map:particles.map},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),WET);
  for (const [m,name,order] of [[body,'water bombs',8],[sheets,'water sheets',8],[jets,'hoses',8],[stains,'wet',2]]) {Object.assign(m,{frustumCulled:false,name,renderOrder:order,visible:false});scene.add(m);}
  const bombs=[],scraps=[],wet=[],hot=[],M=new THREE.Matrix4(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3();
  // Drops, mist and steam take what light there is: at dusk the sky, and the fire in front of them.
  const lit={r:1,g:1,b:1};
  let serial=0;
  const hoses=Array.from({length:HOSES},(_,i)=>({age:0,cut:0,span:1,seed:i*.37+.1,on:false,live:false,from:{x:0,y:0,z:0},v:{vx:0,vy:0,vz:0}}));

  const bead=(x,y,z,vx,vy,vz,size,life,{alpha=.6,floor=-1e9,end=.03,stretch=.1}={})=>particles.drop({x,y,z,vx,vy,vz,size,sizeEnd:end,r:.72*lit.r,g:.8*lit.g,b:.86*lit.b,alpha,life,lift:-G,drag:.12,stretch,floor,weak:true,kind:0});
  const mist=(x,y,z,vx,vy,vz,size,end,life,alpha=.22,white=.8)=>particles.smoke({x,y,z,vx,vy,vz,size,sizeEnd:end,r:white*.94*lit.r,g:white*.98*lit.g,b:white*lit.b,alpha,life,drag:1.5,lift:-.5,wind:.35,spin:r(-.5,.5),fadeIn:.06,weak:true});
  /** Leaves the bucket. size: radius of the mass. */
  function launch(p,v,size,data={}) {
    const b={x:p.x,y:p.y,z:p.z,vx:v.vx,vy:v.vy,vz:v.vz,size,t:r(0,9),seed:R(),age:0,drip:0,...data};
    bombs.push(b);
    if (bombs.length>BOMBS) bombs.shift();
    for (let k=0;k<14*detail;k++) bead(p.x+r(-.3,.3),p.y+r(-.3,.2),p.z+r(-.3,.3),v.vx*r(.1,.5)+r(-1,1),v.vy*.3+r(-.4,1.4),v.vz*r(.1,.5)+r(-1,1),r(.03,.09),r(.4,.9));
    return b;
  }
  /** It breaks on something facing n. size as launched, v how it came in. */
  function burst(x,y,z,nx,ny,nz,size,v,floor) {
    const N=Z.set(nx,ny,nz).normalize().clone(),speed=Math.hypot(v.vx,v.vy,v.vz),big=size/.72,up=Math.abs(N.y)>.75;
    X.set(0,1,0);if (up) X.set(1,0,0);
    const T=X.clone().cross(N).normalize(),U=N.clone().cross(T),n=Math.round((24+10*big)*Math.min(1,.5+detail*.5));
    // What it keeps of its own way runs on along the surface.
    const dot=v.vx*N.x+v.vy*N.y+v.vz*N.z,on=[v.vx-N.x*dot,v.vy-N.y*dot,v.vz-N.z*dot];
    for (let k=0;k<n;k++) {
      const a=k/n*Math.PI*2+r(-.25,.25),c=Math.cos(a),s=Math.sin(a),fast=r(1.6,8.2)*Math.sqrt(big),out=r(.9,3.4);
      scraps.push({x:x+N.x*.1,y:y+N.y*.1,z:z+N.z*.1,vx:(T.x*c+U.x*s)*fast+N.x*out+on[0]*.22,vy:(T.y*c+U.y*s)*fast+N.y*out+on[1]*.16+(up?0:.9),vz:(T.z*c+U.z*s)*fast+N.z*out+on[2]*.22,
        n:[N.x,N.y,N.z],age:-r(0,.05),life:r(.7,1.45)*Math.sqrt(big),wide:r(.8,1.7)*big,long:r(1.2,2.5)*big,seed:(++serial*.618)%1});
    }
    while (scraps.length>SHEETS) scraps.shift();
    const beads=Math.round(95*big*detail);
    for (let k=0;k<beads;k++) {
      const a=R()*6.283,e=Math.pow(R(),.6),f=r(2.5,11)*Math.sqrt(big),c=Math.cos(a)*e,s=Math.sin(a)*e,o=r(.5,5.5);
      bead(x+N.x*.2+r(-.3,.3),y+N.y*.2+r(-.2,.3),z+N.z*.2+r(-.3,.3),(T.x*c+U.x*s)*f+N.x*o+on[0]*.15,(T.y*c+U.y*s)*f+N.y*o+r(.2,2.4),(T.z*c+U.z*s)*f+N.z*o+on[2]*.15,r(.05,.2)*Math.sqrt(big),r(.7,1.7),{floor,alpha:r(.5,.9),stretch:.07});
    }
    for (let k=0;k<(20*big)*detail;k++) {
      const a=R()*6.283,f=r(.8,4.4),c=Math.cos(a),s=Math.sin(a);
      mist(x+N.x*.5+r(-.5,.5)*big,y+N.y*.5+r(-.4,.5)*big,z+N.z*.5+r(-.5,.5)*big,(T.x*c+U.x*s)*f+N.x*r(.6,2.4),(T.y*c+U.y*s)*f+N.y*1.5+r(0,1.2),(T.z*c+U.z*s)*f+N.z*r(.6,2.4),r(.6,1.2)*big,r(2,4)*big,r(1.1,2.6),r(.2,.4));
    }
    stain(x,y,z,N,size*(up?5.2:4.6),speed);
  }
  /** A dark wet patch that dries over most of a minute, running down where it stands upright. */
  function stain(x,y,z,N,size) {
    wet.push({x:x+N.x*.05,y:y+N.y*.05-(Math.abs(N.y)<.5?size*.12:0),z:z+N.z*.05,n:[N.x,N.y,N.z],size,age:0,seed:(++serial*.618)%1,steep:1-Math.abs(N.y)});
    if (wet.length>WET) wet.shift();
  }
  /** What is left runs off an edge or down a wall for a moment. */
  function runoff(x,y,z,nx,nz,k) {bead(x+nx*.12+r(-.8,.8)*Math.abs(nz),y+r(-.5,.2),z+nz*.12+r(-.8,.8)*Math.abs(nx),nx*r(0,.35),r(-.8,0),nz*r(0,.35),r(.03,.075),r(.5,1.1),{alpha:.6*k,stretch:.16});}
  /** Hot things met by water: white, quick, and up. */
  function steam(x,y,z,k,nx=0,nz=0) {
    for (let i=0;i<Math.round((7+13*k)*Math.min(1,detail+.2));i++) particles.smoke({x:x+r(-.8,.8),y:y+r(-.4,.7),z:z+r(-.8,.8),vx:nx*r(.4,2.2)+r(-.7,.7),vy:r(1.6,4.6),vz:nz*r(.4,2.2)+r(-.7,.7),size:r(.7,1.2),sizeEnd:r(2.8,5.6)*(.7+.5*k),r:.95*lit.r,g:.93*lit.g,b:.93*lit.b,r2:.7*lit.r,g2:.7*lit.g,b2:.72*lit.b,alpha:r(.4,.66),life:r(2,4.6),drag:.75,lift:.75,wind:.6,spin:r(-.6,.6),fadeIn:.07,delay:r(0,.35),weak:i>10});
  }
  /** What was put out goes on steaming for a few seconds, thinner and thinner. */
  function smoulder(x,y,z,k,nx,nz) {
    hot.push({x,y,z,k,nx,nz,age:0,due:0});
    if (hot.length>24) hot.shift();
  }
  /** Hose i of the crews, played from a to b for dt seconds; called every step it runs. */
  function stream(i,a,b,dt) {
    const o=hoses[i],v=arcTo(a,b,23);
    if (!o.live) Object.assign(o,{live:true,age:0,cut:0});
    Object.assign(o.from,a);o.v=v;o.on=true;o.span=Math.hypot(b.x-a.x,b.z-a.z)/Math.hypot(v.vx,v.vz);
    if (R()<dt*40*detail) {
      const t=o.span*r(.35,1);
      if (t<o.age) bead(a.x+v.vx*t,a.y+v.vy*t-G*t*t/2,a.z+v.vz*t,v.vx*.8+r(-.8,.8),v.vy-G*t+r(-.8,.3),v.vz*.8+r(-.8,.8),r(.03,.09),r(.4,.9));
    }
    if (o.age<o.span) return;
    if (R()<dt*18) mist(b.x,b.y,b.z,r(-1.6,1.6),r(.2,1.8),r(-1.6,1.6),r(.4,.8),r(1.6,2.8),r(.8,1.6),r(.2,.36));
    if (R()<dt*5) steam(b.x,b.y,b.z,.12);
  }
  /** A broken main: a column that stands as high as a house and comes down as rain all round. k: how strong it still is. */
  function gush(x,y,z,k,dt) {
    const o=hoses[HOSES-1],up=13.2*Math.sqrt(k),drift=.5*Math.sin(env.uTime.value*1.7);
    if (!o.live) Object.assign(o,{live:true,age:0,cut:0});
    o.from.x=x;o.from.y=y;o.from.z=z;o.v={vx:drift+.35,vy:up,vz:.3-drift};o.span=up/G*1.25;o.on=true;
    const high=up*up/(2*G),n=dt*detail*k;
    for (let i=R()<n*150%1?Math.ceil(n*150):Math.floor(n*150);i>0;i--) {const a=R()*6.283,f=r(.2,2.1);bead(x+r(-.1,.1),y+r(0,.5),z+r(-.1,.1),Math.cos(a)*f,up*r(.72,1.04),Math.sin(a)*f,r(.05,.14),r(1.5,2.6),{alpha:r(.4,.75),end:.16,stretch:.06,floor:y-.1});}
    for (let i=R()<n*26%1?Math.ceil(n*26):Math.floor(n*26);i>0;i--) {const a=R()*6.283,f=r(.5,2.6),t=R()<.7;mist(x+r(-.4,.4),t?y+high*r(.7,1.02):y+.3,z+r(-.4,.4),Math.cos(a)*f,t?r(-.6,.8):r(.2,.8),Math.sin(a)*f,r(.5,1),r(2.2,3.8),r(1.2,2.4),r(.14,.28));}
    if (R()<dt*.8) stain(x+r(-2.5,2.5),y,z+r(-2.5,2.5),Z.set(0,1,0).clone(),r(2,4));
  }
  /** Flies them on. hit(bomb,from,to) -> {x,y,z,nx,ny,nz,...} or null: what is in the way this step. land(bomb,hit). */
  function fly(dt,hit,land) {
    for (let i=bombs.length-1;i>=0;i--) {
      const b=bombs[i];
      b.age+=dt;b.t+=dt;
      let left=dt,h=null;
      while (left>1e-5 && !h) {
        const q=Math.min(left,1/90),from={x:b.x,y:b.y,z:b.z};
        left-=q;
        b.x+=b.vx*q;b.y+=b.vy*q-G*q*q/2;b.z+=b.vz*q;b.vy-=G*q;
        h=hit(b,from);
      }
      b.drip+=dt*(38*detail);
      while (b.drip>1) {b.drip--;const s=b.size*.8;bead(b.x+r(-s,s),b.y+r(-s,s),b.z+r(-s,s),b.vx*r(.45,.85)+r(-.6,.6),b.vy*r(.45,.85)+r(-.6,.6),b.vz*r(.45,.85)+r(-.6,.6),r(.04,.13),r(.3,.75),{stretch:.09});}
      if (h || b.age>7) {bombs.splice(i,1);if (h) land(b,h);}
    }
  }
  function light(camera,fire) {
    const night=env.uNight.value,day=1-night;
    tone.uTop.value.setRGB(.055+.2*day,.085+.34*day,.16+.52*day);tone.uRim.value.setRGB(.15+.47*day,.14+.52*day,.16+.58*day);
    tone.uSunDir.value.copy(env.uSun.value);tone.uSunTone.value.copy(env.uSunColor.value).multiplyScalar(.12+.5*day);
    tone.uFire.value.setRGB(1.1*fire,.38*fire,.08*fire);
    const k=1+3.6*night;
    lit.r=k+1.5*fire;lit.g=k+.55*fire;lit.b=k*1.04+.12*fire;
    tone.uFoam.value.setRGB(.2+.62*day+.25*fire,.23+.66*day+.1*fire,.29+.68*day);
  }
  const flag=list=>{for (const a of list) a.needsUpdate=true;};
  /** Draws. fire 0..1: how much of the light is the fire's. */
  function update(dt,camera,fire=0) {
    light(camera,fire);
    ball.instanceCount=bombs.length*PARTS;body.visible=bombs.length>0;
    bombs.forEach((b,i)=>{
      const v=Math.hypot(b.vx,b.vy,b.vz) || 1,open=Math.min(1,.42+b.age*2.4),back=Math.min(1,b.age*1.5);
      // The mass, and the lumps it sheds: each falls a little further behind and lower as it flies.
      for (let j=0;j<PARTS;j++) {
        const a=j*2.4+b.seed*6.28,lag=j?(1.05+j*.42*back)*b.size:0,off=j?b.size*(.28+.1*j)*(.4+back):0,size=j?b.size*(.5-.085*j)*back:b.size*open;
        aSpot.setXYZW(i*PARTS+j,b.x-b.vx/v*lag+Math.cos(a)*off,b.y-b.vy/v*lag+Math.sin(a)*off*.7-(j?back*back*.05*j:0),b.z-b.vz/v*lag-Math.sin(a+1)*off,size);
        aWay.setXYZW(i*PARTS+j,b.vx,b.vy,b.vz,b.t+j*3.7);
      }
    });
    for (let i=hot.length-1;i>=0;i--) {
      const h=hot[i],left=1-(h.age+=dt)/6;
      if (left<=0) {hot.splice(i,1);continue;}
      for (h.due+=dt*(3+9*left)*detail;h.due>1;h.due--) particles.smoke({x:h.x+r(-.7,.7)*Math.abs(h.nz)+h.nx*.2,y:h.y+r(-.5,.6),z:h.z+r(-.7,.7)*Math.abs(h.nx)+h.nz*.2,vx:h.nx*r(.2,.9),vy:r(1.1,2.4),vz:h.nz*r(.2,.9),size:r(.4,.8),sizeEnd:r(2.2,4),r:.95*lit.r,g:.93*lit.g,b:.93*lit.b,r2:.6*lit.r,g2:.6*lit.g,b2:.62*lit.b,alpha:r(.2,.42)*h.k*(.3+.7*left),life:r(2,4),drag:.6,lift:.5,wind:.7,spin:r(-.4,.4),fadeIn:.15,weak:true});
    }
    let h=0;
    for (const o of hoses) {
      if (!o.live) continue;
      if (o.on) o.age+=dt;else if ((o.cut+=dt)>o.span) {o.live=false;continue;} // shut off: what is in the air still lands
      hFrom.setXYZW(h,o.from.x,o.from.y,o.from.z,o.age);hVel.setXYZW(h,o.v.vx,o.v.vy,o.v.vz,o.cut);hSpan.setXY(h,o.span,o.seed);h++;
      o.on=false;
    }
    strip.instanceCount=h;jets.visible=h>0;
    if (h) flag([hFrom,hVel,hSpan]);
    let n=0;
    for (let i=scraps.length-1;i>=0;i--) {
      const p=scraps[i];
      p.age+=dt;
      if (p.age>p.life) {scraps.splice(i,1);continue;}
      if (p.age<0) continue;
      const d=Math.exp(-dt*1.1);
      p.vx*=d;p.vy=p.vy*d-G*dt*.8;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      const u=p.age/p.life,v=Math.hypot(p.vx,p.vy,p.vz) || 1,long=p.long*(.35+1.1*Math.sqrt(u)),o=n++;
      sSpot.setXYZW(o,p.x,p.y,p.z,p.seed);sWay.setXYZW(o,p.vx/v*long,p.vy/v*long,p.vz/v*long,p.wide*(.35+1.5*Math.sqrt(u)));sUp.setXYZW(o,p.n[0],p.n[1]+.15,p.n[2],u);
    }
    quad.instanceCount=n;sheets.visible=n>0;
    let w=0;
    for (let i=wet.length-1;i>=0;i--) {
      const p=wet[i];
      p.age+=dt;
      if (p.age>48) {wet.splice(i,1);continue;}
      Z.set(...p.n);Y.set(0,1,0);if (Math.abs(Z.y)>.95) Y.set(1,0,0);
      X.crossVectors(Y,Z).normalize();Y.crossVectors(Z,X);
      const grow=p.size*(.5+.5*Math.min(1,p.age*3.2)),tall=grow*(1+.35*p.steep*Math.min(1,p.age*.4));
      M.makeBasis(X,Y,Z).scale(Z.set(grow,tall,1)).setPosition(p.x,p.y-(tall-grow)*.4,p.z);
      stains.setMatrixAt(w,M);aFade.setXYZW(w,Math.min(1,p.age*9)*clamp((48-p.age)/34,0,1),p.seed,p.steep,Math.max(0,1-p.age/5));w++;
    }
    stains.count=w;stains.visible=w>0;
    if (bombs.length) flag([aSpot,aWay]);
    if (n) flag([sSpot,sWay,sUp]);
    if (w) {stains.instanceMatrix.needsUpdate=true;aFade.needsUpdate=true;}
  }
  return {launch,burst,steam,smoulder,stream,gush,mist,bead,stain,runoff,fly,update,bombs,wet,
    /** Shown once while loading, so that the first throw finds its programs made. */
    warm(on) {for (const m of [body,sheets,jets,stains]) m.visible=on;ball.instanceCount=quad.instanceCount=strip.instanceCount=on?1:0;stains.count=on?1:0;},
    clear() {bombs.length=scraps.length=wet.length=hot.length=0;for (const o of hoses) o.live=o.on=false;},
    dispose() {for (const m of [body,sheets,jets,stains]) {scene.remove(m);m.geometry.dispose();m.material.dispose();}}};
}
