// Water thrown from the bucket: a sheet drawn out along its own arc that tears into ropes and drops, white where the air is in it, and
// breaks where it lands: a crown thrown up off the surface, spray, and what streams down the wall after. One draw for what is in the air,
// one for the crowns, one for what is wet; the drops and the steam are the game's own particles.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {arcTo,G} from './aim.js';
import {clamp} from '../../game/core/math.js';

const BOMBS=10,STRANDS=11,CROWNS=10,WET=110;
const SKY=/* glsl */`
uniform vec3 uTop;uniform vec3 uRim;uniform vec3 uSunDir;uniform vec3 uSunTone;uniform vec3 uFire;uniform vec3 uFoam;
`;
// Water let go of a bucket does not stay together: what left last hangs behind what left first, so the mass is drawn out along its own
// arc into a torn sheet, ropes beside it, and drops. Each strand is the same line flown by water that left a little later and slower.
const ROPE_V=/* glsl */`
attribute vec4 aFrom;attribute vec4 aVel;attribute vec4 aLook;
varying vec2 vQ;varying vec3 vRun;varying float vSeed;varying float vAge;varying float vNear;varying float vKind;
void main(){
  float u=position.y+.5,age=aFrom.w,kind=aLook.w;
  // u: 0 the head, 1 the tail.
  float t=max(0.,age-u*aVel.w),slow=1.-(.2+.1*kind)*u*smoothstep(0.,.5,age);
  vec3 vel=aVel.xyz*slow,p=aFrom.xyz+vel*t-vec3(0.,${(G/2).toFixed(3)}*t*t,0.),way=normalize(vel-vec3(0.,${G.toFixed(3)}*t,0.));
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
}`;
const ROPE_F=/* glsl */`
uniform sampler2D map;
varying vec2 vQ;varying vec3 vRun;varying float vSeed;varying float vAge;varying float vNear;varying float vKind;
#include <common>
${SKY}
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
}`;
// Judged a little nearer than it is: what stands out of a wall by a hand, a sill or a gutter, is wet like the rest of it and not left a
// clean bar across the splash.
const NEARER=/* glsl */`{vec4 f=projectionMatrix*vec4(mv.xyz*max(.8,1.-.4/max(.5,length(mv.xyz))),1.);if(f.w>0.)gl_Position.z=f.z/f.w*gl_Position.w;}`;
// Where it strikes: a crown of water thrown up off the surface all round, its lip torn into fingers, falling back.
const CROWN_V=/* glsl */`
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
  vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;${NEARER}
}`;
const CROWN_F=/* glsl */`
uniform sampler2D map;
varying vec2 vC;varying float vT;varying float vSeed;varying float vLip;
#include <common>
${SKY}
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
}`;
const WET_V=/* glsl */`
attribute vec4 aFade;varying vec2 vQ;varying vec4 vF;
void main(){vQ=position.xy*2.;vF=aFade;vec4 mv=viewMatrix*instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;${NEARER}}`;
const WET_F=/* glsl */`
uniform sampler2D map;uniform float uTime;varying vec2 vQ;varying vec4 vF;
#include <common>
${SKY}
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
${SKY}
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
  const rope=copy(new THREE.PlaneGeometry(1,1,2,26)),[rFrom,rVel,rLook]=inst(rope,[['aFrom',4],['aVel',4],['aLook',4]],BOMBS*STRANDS);
  const body=new THREE.Mesh(rope,new THREE.ShaderMaterial({vertexShader:ROPE_V,fragmentShader:ROPE_F,uniforms:{...tone,map:particles.map},transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  const ring=copy(new THREE.PlaneGeometry(1,1,72,7)),[cSpot,cWay,cRun]=inst(ring,[['aSpot',4],['aWay',4],['aRun',4]],CROWNS);
  const crowns=new THREE.Mesh(ring,new THREE.ShaderMaterial({vertexShader:CROWN_V,fragmentShader:CROWN_F,uniforms:{...tone,map:particles.map},transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  const strip=copy(new THREE.PlaneGeometry(1,1,1,46)),[hFrom,hVel,hSpan]=inst(strip,[['aFrom',4],['aVel',4],['aSpan',2]],HOSES);
  const jets=new THREE.Mesh(strip,new THREE.ShaderMaterial({vertexShader:HOSE_V,fragmentShader:HOSE_F,uniforms:{...tone,map:particles.map,uTime:env.uTime},transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  const wetGeo=new THREE.PlaneGeometry(1,1),aFade=new THREE.InstancedBufferAttribute(new Float32Array(WET*4),4);
  aFade.setUsage(THREE.DynamicDrawUsage);wetGeo.setAttribute('aFade',aFade);
  const stains=new THREE.InstancedMesh(wetGeo,new THREE.ShaderMaterial({vertexShader:WET_V,fragmentShader:WET_F,uniforms:{...tone,map:particles.map,uTime:env.uTime},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),WET);
  for (const [m,name,order] of [[body,'thrown water',8],[crowns,'splash crowns',8],[jets,'hoses',8],[stains,'wet',2]]) {Object.assign(m,{frustumCulled:false,name,renderOrder:order,visible:false});scene.add(m);}
  const bombs=[],struck=[],wet=[],hot=[],M=new THREE.Matrix4(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3();
  // Drops, mist and steam take what light there is: at dusk the sky, and the fire in front of them.
  const lit={r:1,g:1,b:1};
  let serial=0;
  const hoses=Array.from({length:HOSES},(_,i)=>({age:0,cut:0,span:1,seed:i*.37+.1,on:false,live:false,from:{x:0,y:0,z:0},v:{vx:0,vy:0,vz:0}}));

  const bead=(x,y,z,vx,vy,vz,size,life,{alpha=.6,floor=-1e9,end=.03,stretch=.04,delay=0}={})=>particles.drop({x,y,z,vx,vy,vz,size,sizeEnd:end,r:.72*lit.r,g:.8*lit.g,b:.86*lit.b,alpha,life,lift:-G,drag:.12,stretch,floor,delay,weak:true,kind:0});
  const mist=(x,y,z,vx,vy,vz,size,end,life,alpha=.22,white=.8)=>particles.smoke({x,y,z,vx,vy,vz,size,sizeEnd:end,r:white*.94*lit.r,g:white*.98*lit.g,b:white*lit.b,alpha,life,drag:1.5,lift:-.5,wind:.35,spin:r(-.5,.5),fadeIn:.06,weak:true});
  /** Leaves the bucket. size: radius of the mass. */
  function launch(p,v,size,data={}) {
    const b={x:p.x,y:p.y,z:p.z,vx:v.vx,vy:v.vy,vz:v.vz,size,seed:R(),age:0,drip:0,from:{...p},strands:[],...data};
    // The first strands are the mass itself, the rest ropes thrown wide of it.
    const speed=Math.hypot(v.vx,v.vy,v.vz),n=Math.max(5,Math.round(STRANDS*Math.min(1,.45+.55*detail)));
    for (let i=0;i<n;i++) {
      const far=i<4?.35:1,a=i*2.4+b.seed*6.28,k=far*(.5+.5*R())*.052*speed,s=Math.hypot(v.vx,v.vz) || 1,cx=v.vz/s,cz=-v.vx/s;
      b.strands.push({vx:v.vx*(1-.03*i*far*R())+cx*Math.cos(a)*k,vy:v.vy+Math.sin(a)*k*.8,vz:v.vz*(1-.03*i*far*R())+cz*Math.cos(a)*k,out:.1+.05*R()+(i<4?0:.05),wide:size*(i<4?.5+.14*R():.17+.16*R()),seed:R(),kind:i<4?0:1});
    }
    b.at={...p};
    bombs.push(b);
    if (bombs.length>BOMBS) bombs.shift();
    // Drops go with it, but none close enough to the eye to be a grey ball in the picture.
    const on=Math.max(.08,4.5/(speed || 1));
    for (let k=0;k<26*detail;k++) bead(p.x+v.vx*on+r(-.3,.3),p.y+v.vy*on-G*on*on/2+r(-.25,.25),p.z+v.vz*on+r(-.3,.3),v.vx*r(.55,.98)+r(-1,1),v.vy*r(.6,1.05)+r(-.6,1),v.vz*r(.55,.98)+r(-1,1),r(.03,.085),r(.5,1.1),{stretch:.03});
    return b;
  }
  /** It breaks on something facing n. size as launched, v how it came in. */
  function burst(x,y,z,nx,ny,nz,size,v,floor) {
    const N=Z.set(nx,ny,nz).normalize().clone(),speed=Math.hypot(v.vx,v.vy,v.vz),big=size/.72,up=Math.abs(N.y)>.75;
    X.set(0,1,0);if (up) X.set(1,0,0);
    const T=X.clone().cross(N).normalize(),U=N.clone().cross(T);
    // What it keeps of its own way runs on along the surface.
    const dot=v.vx*N.x+v.vy*N.y+v.vz*N.z,on=[v.vx-N.x*dot,v.vy-N.y*dot,v.vz-N.z*dot];
    struck.push({x:x+N.x*.06,y:y+N.y*.06,z:z+N.z*.06,n:[N.x,N.y,N.z],run:on.map(q=>q*.3),size:size*1.25,age:0,seed:(++serial*.618)%1});
    if (struck.length>CROWNS) struck.shift();
    // Drops off its lip: heavy ones that fall near, light ones that go far. Round, never drawn out into rays.
    const beads=Math.round(130*big*detail);
    for (let k=0;k<beads;k++) {
      const a=R()*6.283,f=r(1.2,6.5)*Math.sqrt(big),c=Math.cos(a),s=Math.sin(a),o=r(1.2,6.2),q=r(.2,1.1)*big;
      bead(x+N.x*.25+(T.x*c+U.x*s)*q,y+N.y*.25+(T.y*c+U.y*s)*q,z+N.z*.25+(T.z*c+U.z*s)*q,(T.x*c+U.x*s)*f+N.x*o+on[0]*.15,(T.y*c+U.y*s)*f+N.y*o+r(.2,2.4),(T.z*c+U.z*s)*f+N.z*o+on[2]*.15,r(.035,.12)*(R()<.12?1.9:1)*Math.sqrt(big),r(.7,1.6),{floor,alpha:r(.55,.95),stretch:.012,delay:r(0,.08)});
    }
    // Spray hangs where it broke, and drifts off.
    for (let k=0;k<(13*big)*detail;k++) {
      const a=R()*6.283,f=r(.4,2.2),c=Math.cos(a),s=Math.sin(a);
      mist(x+N.x*.7+(T.x*c+U.x*s)*f*.4,Math.max((floor ?? -1e9)+1.2,y+N.y*.7+(T.y*c+U.y*s)*f*.4),z+N.z*.7+(T.z*c+U.z*s)*f*.4,(T.x*c+U.x*s)*f+N.x*r(.6,2),(T.y*c+U.y*s)*f+r(0,1),(T.z*c+U.z*s)*f+N.z*r(.6,2),r(.8,1.5)*big,r(2.4,4.2)*big,r(1.2,2.6),r(.12,.24));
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
    for (let i=0;i<Math.round((7+13*k)*Math.min(1,detail+.2));i++) particles.smoke({x:x+r(-.8,.8),y:y+r(-.4,.7),z:z+r(-.8,.8),vx:nx*r(.4,2.2)+r(-.7,.7),vy:r(1.8,5.2),vz:nz*r(.4,2.2)+r(-.7,.7),heat:.8,size:r(.9,1.5),sizeEnd:r(3.8,7)*(.7+.5*k),r:.95*lit.r,g:.93*lit.g,b:.93*lit.b,r2:.7*lit.r,g2:.7*lit.g,b2:.72*lit.b,alpha:r(.34,.56),life:r(2.6,5.6),drag:.6,lift:.7,wind:.6,spin:r(-.6,.6),fadeIn:.07,delay:r(0,.35),weak:i>10});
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
      b.age+=dt;
      let left=dt,h=null;
      while (left>1e-5 && !h) {
        const q=Math.min(left,1/90),from={x:b.x,y:b.y,z:b.z};
        left-=q;
        b.x+=b.vx*q;b.y+=b.vy*q-G*q*q/2;b.z+=b.vz*q;b.vy-=G*q;
        h=hit(b,from);
      }
      if (Math.hypot(b.x-b.from.x,b.y-b.from.y,b.z-b.from.z)>6.5) b.drip+=dt*(95*detail);
      while (b.drip>1) {b.drip--;const s=b.size*.45,q=r(0,.34),lag=1-.2*q;bead(b.x-b.vx*q*.55+r(-s,s),b.y-b.vy*q*.55+r(-s,s),b.z-b.vz*q*.55+r(-s,s),b.vx*lag*r(.85,1)+r(-.8,.8),b.vy*lag+r(-.9,.5),b.vz*lag*r(.85,1)+r(-.8,.8),r(.03,.1),r(.35,.8),{stretch:.03,alpha:r(.5,.9)});}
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
    let o=0;
    for (const b of bombs) for (const s of b.strands) {
      rFrom.setXYZW(o,b.at.x,b.at.y,b.at.z,b.age);rVel.setXYZW(o,s.vx,s.vy,s.vz,s.out);rLook.setXYZW(o,s.wide,s.seed,0,s.kind);o++;
    }
    rope.instanceCount=o;body.visible=o>0;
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
    for (let i=struck.length-1;i>=0;i--) {
      const p=struck[i];
      if ((p.age+=dt)>1.05) {struck.splice(i,1);continue;}
      cSpot.setXYZW(n,p.x,p.y,p.z,p.seed);cWay.setXYZW(n,p.n[0],p.n[1],p.n[2],p.age);cRun.setXYZW(n,p.run[0],p.run[1],p.run[2],p.size);n++;
    }
    ring.instanceCount=n;crowns.visible=n>0;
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
    if (o) flag([rFrom,rVel,rLook]);
    if (n) flag([cSpot,cWay,cRun]);
    if (w) {stains.instanceMatrix.needsUpdate=true;aFade.needsUpdate=true;}
  }
  return {launch,burst,steam,smoulder,stream,gush,mist,bead,stain,runoff,fly,update,bombs,wet,
    /** Shown once while loading, so that the first throw finds its programs made. */
    warm(on) {for (const m of [body,crowns,jets,stains]) m.visible=on;rope.instanceCount=ring.instanceCount=strip.instanceCount=on?1:0;stains.count=on?1:0;},
    clear() {bombs.length=struck.length=wet.length=hot.length=0;for (const o of hoses) o.live=o.on=false;},
    dispose() {for (const m of [body,crowns,jets,stains]) {scene.remove(m);m.geometry.dispose();m.material.dispose();}}};
}
