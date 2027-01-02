// Pooled camera-facing particles in two draws: lit, depth-sorted volume (smoke, flames,
// fireballs, premultiplied) and additive sparks. Fixed capacity, no per-frame allocation.
// A full pool turns away small puffs instead of cutting living ones short.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {veils} from '../../render/veil.js';
import {ADD_LIGHT} from '../../render/add-light.js';

// BURST: burning fuel that cools to its own soot. DIRT: thrown earth and masonry dust. SPRAY: a throw of separate clods.
export const SMOKE=0,FLAME=1,BALL=2,DROP=3,BURST=4,DIRT=5,SPRAY=6;
/** Fires and blasts that light the smoke round them, at most; whoever makes light fills them (glow.js). */
export const LIT=4;

function noiseTexture() {
  // Two tiling fractal fields (r broad, g fine) and a ridged one (b).
  const n=256,data=new Uint8Array(n*n*4),grid=new Float32Array(4096);
  let seed=77;
  const rnd=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9E3779B9|0;return (seed>>>0)/4294967296;};
  for (let k=0;k<grid.length;k++) grid[k]=rnd();
  const s=t=>t*t*(3-2*t),value=(x,y,f,o)=>{
    const fx=x*f,fy=y*f,i=Math.floor(fx),j=Math.floor(fy),u=s(fx-i),v=s(fy-j),g=(a,b)=>grid[((a%f+f)%f)*61+((b%f+f)%f)*127+o*389&4095];
    return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v;
  };
  const fbm=(x,y,f,o)=>value(x,y,f,o)*.5+value(x,y,f*2,o+1)*.27+value(x,y,f*4,o+2)*.15+value(x,y,f*8,o+3)*.08;
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const u=x/n,v=y/n,q=(y*n+x)*4;
    data[q]=fbm(u,v,4,0)*255;data[q+1]=fbm(u,v,9,5)*255;data[q+2]=(1-Math.abs(fbm(u,v,6,11)*2-1))*255;data[q+3]=255;
  }
  const t=new THREE.DataTexture(data,n,n);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}

const VERT=/* glsl */`
attribute vec4 aPos;attribute vec4 aColor;attribute vec4 aMisc;attribute vec4 aLife;
uniform vec4 uFire[4];uniform vec3 uFireTint[4];
varying vec4 vColor;varying vec2 vQ;varying vec4 vMisc;varying vec4 vLife;varying float vNear;varying vec2 vTurn;varying vec3 vGlow;varying vec3 vGlowAt;varying vec2 vFoot;varying float vSize;
void main(){
  vColor=aColor;float tag=abs(aMisc.w);vMisc=aMisc;vMisc.w=mod(tag,8.);vLife=aLife;vQ=position.xy*2.;
  vec4 mv=viewMatrix*vec4(aPos.xyz,1.);
  float cs=cos(aMisc.x),sn=sin(aMisc.x);
  vTurn=vec2(cs,sn);
  vec2 c=position.xy;
  vec2 o=vec2(c.x*cs-c.y*sn,c.x*sn+c.y*cs)*aPos.w;
  if(aMisc.y!=1.)o=vec2(c.x*cs*aPos.w*aMisc.y-c.y*sn*aPos.w,c.x*sn*aPos.w*aMisc.y+c.y*cs*aPos.w);
  mv.xy+=o;
  // How far this corner stands above the ground it was born on: it thins out there and is never cut off flat.
  // And how far below the ceiling over it, where there is one. Between a low ceiling and the floor both thin it out over less.
  float up=dot(viewMatrix[1].xy,o),lid=tag>7.5?floor(tag/8.)/64.-32.:1e6,room=max(.3,(lid+aPos.y-aLife.w)*.11);
  // Two numbers, and the lesser of them taken for each pixel: taken at the corners, a card larger than the room is lost in its middle too.
  vFoot=vec2((aPos.y+up-aLife.w)/(.04+min(min(1.1,room),aPos.w*.24)),(lid-up)/(.04+min(min(.9,room),aPos.w*.3)));
  vSize=aPos.w;
  // Fires near by light the cloud from their side.
  vGlow=vec3(0.);vGlowAt=vec3(0.,0.,1e-4);
  for(int i=0;i<4;i++){
    if(uFire[i].w<=0.)continue;
    vec3 to=uFire[i].xyz-aPos.xyz;
    float far=length(to),k=1./(1.+far*far/(uFire[i].w*uFire[i].w*.3));
    vec3 g=uFireTint[i]*k*k;
    vGlow+=g;vGlowAt+=(viewMatrix*vec4(to/max(far,.01),0.)).xyz*g.r*smoothstep(0.,aPos.w*.5+.1,far);
  }
  float reach=length(mv.xyz);
  vNear=smoothstep(.16,.9,reach/max(aPos.w,.05));
  gl_Position=projectionMatrix*mv;
  // The eye is so far inside it that nothing of it is seen: no pixels for it.
  if(vNear<=0.)gl_Position=vec4(2.,2.,2.,1.);
  // Judge depth half a puff nearer, so the ground does not cut a hard line through it. Not so what has left from under a
  // ceiling (tag below 0): it would show before the ceiling it is behind, cut off where that comes nearer than half a puff.
  float nearer=aMisc.w<0.?.6*clamp(1.-(lid-aPos.w*.5)*.25,0.,1.):.6;
  vec4 front=projectionMatrix*vec4(mv.xyz*max(.4,1.-aPos.w*nearer/max(reach,.01)),1.);
  if(front.w>0.)gl_Position.z=front.z/front.w*gl_Position.w;
}`;
const VOLUME=/* glsl */`
uniform sampler2D map;uniform vec3 uLight;uniform vec3 uSunTint;uniform vec3 uSunView;uniform float uDark;
varying vec4 vColor;varying vec2 vQ;varying vec4 vMisc;varying vec4 vLife;varying float vNear;varying vec2 vTurn;varying vec3 vGlow;varying vec3 vGlowAt;varying vec2 vFoot;varying float vSize;
#include <common>
vec3 ramp(float t){
  return vec3(.34,.028,.003)*smoothstep(.04,.28,t)+vec3(1.15,.3,.02)*smoothstep(.2,.55,t)+vec3(1.1,.72,.12)*smoothstep(.5,.9,t)+vec3(.9,.85,.6)*smoothstep(.95,1.4,t);
}
// Burning petrol on film: near white for a moment, yellow, then a deep dirty orange that goes to red in the folds.
vec3 petrol(float t){
  return vec3(.2,.04,.014)*smoothstep(.02,.34,t)+vec3(1.45,.46,.08)*smoothstep(.3,.74,t)+vec3(1.8,1.,.24)*smoothstep(.62,1.05,t)+vec3(2.6,2.4,1.7)*smoothstep(1.05,1.7,t);
}
// Lit on the side that faces a light: N the bump of the cloud, l the light, both as the eye sees them.
float side(vec3 N,vec3 l){return clamp(dot(N,l)*.62+.42,0.,1.);}
vec2 turned(vec2 v){return vec2(v.x*vTurn.x+v.y*vTurn.y,-v.x*vTurn.y+v.y*vTurn.x);}
void main(){
  float kind=vMisc.w,u=vLife.x,seed=vMisc.z,heat=vLife.y;
  vec2 q=vQ,uv=vQ*.5+.5,sd=vec2(fract(seed*7.13),fract(seed*3.71));
  float r=length(q),a;
  // Nothing but a flame reaches into the corners of its card: do not work them out.
  if(r>1.&&(kind<.5||kind>1.5))discard;
  vec3 c;
  if(kind>2.5&&kind<3.5){ // drop: a soft bright bead or sheet of water
    a=smoothstep(1.,.25,r)*vColor.a;
    c=vColor.rgb*(uLight+uSunTint*.35*smoothstep(.6,.0,length(q-vec2(-.25,.3))));
  } else if(kind>.5&&kind<1.5){ // a tongue of flame
    float age=vLife.z,rise=(q.y+1.)*.5;
    float n=texture2D(map,vec2(uv.x*.5,uv.y*.33)+sd-vec2(0.,age*.62)).r,m=texture2D(map,uv*vec2(1.25,.75)+sd.yx-vec2(0.,age*1.15)).g,k=texture2D(map,uv*vec2(2.3,1.3)+sd-vec2(0.,age*1.6)).b;
    float w=(.3+.7*smoothstep(0.,.22,rise))*pow(max(0.,1.-rise),.65),x=q.x+(n-.5)*1.5*rise+(m-.5)*.35;
    float body=1.-smoothstep(0.,1.,abs(x)/max(.02,w*.95));
    // Holes open upward and as it dies, so a tongue breaks into wisps.
    float t=body*(1.25-.55*rise)-(1.-m)*(.22+.75*rise)-(1.-k)*.22*rise-u*u*.75;
    t=clamp(t*1.75,0.,1.)*smoothstep(0.,.1,u)*smoothstep(0.,.14,rise);
    c=ramp(t*heat*(.92-.3*rise))*mix(1.,.75,uDark);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float cover=smoothstep(.02,.45,t)*vColor.a*vNear*.82;
    if(cover<.004)discard;
    gl_FragColor=vec4(gl_FragColor.rgb*cover,cover*.42);
    return;
  } else if(kind>5.5){ // clods: each a hard speck of its own size, further apart as the throw opens
    float cells=7.,own=.5/max(vSize,.2);
    vec2 g=(uv+sd)*cells,id=floor(g),f=fract(g)-.5;
    vec4 h=texture2D(map,(id+.5)/256.*7.),h2=texture2D(map,(id.yx+17.5)/256.*5.);
    vec2 off=(vec2(h.g,h2.g)-.5)*1.5;
    float rad=(.05+.3*pow(h2.r,3.)*2.2)*cells*own*.42;
    // Broken, not round: a turned lozenge with a corner knocked off.
    vec2 e=f-off,t=vec2(cos(h.b*19.),sin(h.b*19.));e=vec2(e.x*t.x+e.y*t.y,-e.x*t.y+e.y*t.x);
    float d=max(abs(e.x)*(.62+h.r*.5),max(abs(e.y)*1.3,dot(abs(e),vec2(.6,.85))))-rad*.8;
    a=(1.-smoothstep(-.03,.03,d))*step(.44,h.r*.6+h2.b*.4)*smoothstep(1.,.8,r)*vColor.a;
    c=vColor.rgb*(.4+.7*h.b)*(uLight+uSunTint*(.2+.45*step(0.,e.x+e.y))+vGlow*.3);
  } else if(kind>3.5){ // a lump of a blast: folds of soot or dirt, the fire showing between them while it is hot
    float age=vLife.z,dirt=kind>4.5?1.:0.,fine=1.+floor(seed)*.25;
    // A great sheet goes on for long, but is soft within seconds as any other.
    float worn=fine>1.?max(u,.72*smoothstep(.6,11.,age)):u;
    uv*=fine;
    vec2 roll=vec2(0.,-age*mix(.05,.02,dirt));
    float n=texture2D(map,uv*.46+sd+roll).r;
    vec2 w=uv+(n-.5)*.22;
    r=length(q+(vec2(n,texture2D(map,uv*.46+sd.yx+.37).r)-.5)*mix(.55,1.,u));
    float m=texture2D(map,w*1.05+sd.yx+roll*1.7).g,k=texture2D(map,w*2.3+sd*1.3+roll*2.4).b,e=texture2D(map,w*4.7+sd.yx*2.1).g;
    float bump=(n-.5)*1.5+(m-.5)*1.05+(k-.6)*.5+(e-.5)*.42;
    // Low toward the rim, so the folds and not the card make the outline.
    float body=(1.-r*r)*1.7-.4+bump*mix(1.1,1.7,u)-u*u*mix(.6,.38,dirt)+(fine>1.?.24:0.);
    float hard=mix(.34,1.05,smoothstep(0.,.8,worn));
    float dens=smoothstep(.2,.2+hard,body)*smoothstep(1.,.8,length(q));
    a=dens*vColor.a;
    // The same noise a step toward the light: what stands before it is in shade. This is what gives a cloud its weight.
    vec3 sunAt=vec3(turned(uSunView.xy),uSunView.z);
    float m2=texture2D(map,w*1.05+sd.yx+roll*1.7+sunAt.xy*.07).g,n2=texture2D(map,uv*.46+sd+roll+sunAt.xy*.06).r;
    float shade=clamp(.62+(m-m2)*1.9+(n-n2)*2.6,.12,1.25);
    vec3 N=normalize(vec3(q*.95+(vec2(m,n)-.5)*1.2,.7));
    float sun=side(N,sunAt);
    vec3 l=vec3(turned(vGlowAt.xy),vGlowAt.z)/max(1e-3,length(vGlowAt));
    c=vColor.rgb*(.72+.5*e)*(uLight*(.5+.4*m+.25*sunAt.y*q.y)+uSunTint*sun*sun*shade*1.25)
      +max(vColor.rgb,vec3(.17,.15,.14)*uDark)*(.72+.5*e)*vGlow*mix(1.,side(N,l),min(1.,length(vGlowAt)))*(.45+.75*m);
    if(heat>.01){
      // Bulges burn first and longest; then the outside goes to soot and the fire is seen in the folds.
      float t=heat*(1.32-.42*r)-.3+bump*mix(-.35,.72,smoothstep(.25,.75,heat));
      float lit=smoothstep(.03,.34,t);
      // Whoever films by night holds the fire, not the dark: it keeps its yellow and its folds, and only the heart is white.
      c=mix(c,petrol(t*mix(1.,.86,uDark))*mix(1.,.45,uDark),lit);
      a=min(1.,a*(1.+.6*lit));
    }
  } else {
    vec2 drift=vec2(0.,-vLife.z*.06);
    float n=texture2D(map,uv*.5+sd+drift).r,m=texture2D(map,uv*1.15+sd.yx+drift*1.7).g;
    float puff=(1.-r*r)*1.2+(n-.5)*2.3+(m-.5)*1.15-u*u*.5;
    float dens=smoothstep(.12,.95,puff)*smoothstep(1.,.72,r);
    a=dens*vColor.a;
    // Lit like a lump of cotton: round normal, roughened, sun from its side.
    vec3 N=normalize(vec3(q*.9+(vec2(m,n)-.5)*1.3,.75));
    vec2 lit=turned(uSunView.xy);
    float sun=clamp(dot(N,vec3(lit,uSunView.z))*.6+.45,0.,1.);
    c=vColor.rgb*(uLight*(.72+.28*m)+uSunTint*sun*sun*(1.-.35*dens));
    // Soot at night takes the colour of the fire under it, on the side that faces it.
    vec3 l=vec3(turned(vGlowAt.xy),vGlowAt.z)/max(1e-3,length(vGlowAt));
    c+=max(vColor.rgb,vec3(.17,.15,.14)*uDark)*vGlow*(.4+.5*m)*mix(1.,.35+1.1*side(N,l),min(1.,length(vGlowAt))*uDark);
    if(kind>1.5){
      float t=heat*(1.-smoothstep(0.,.8,u)*1.1)-r*.34+(n-.5)*1.25+(m-.5)*.6;
      c=mix(c,ramp(t)*mix(1.,.55,uDark),smoothstep(.1,.42,t));
      a=min(1.,a*(1.+smoothstep(.2,.6,t)));
    } else if(heat>.0){ // lit from below by the fire it left, and only while it is close to it
      float under=smoothstep(.5,-.8,q.x*vTurn.y+q.y*vTurn.x)*(.45+.55*dens);
      c+=vec3(.95,.34,.085)*heat*exp(-u*6.5)*under*under*(.35+.65*m)*mix(.22,.8,uDark);
    }
  }
  a*=vNear*smoothstep(0.,1.,min(vFoot.x,vFoot.y));
  if(a<.004)discard;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a);
}`;
const SPARK=/* glsl */`
uniform sampler2D map;
varying vec4 vColor;varying vec2 vQ;varying vec4 vMisc;varying vec4 vLife;varying vec2 vFoot;
#include <common>
void main(){
  float a;
  if(vMisc.w>1.5)a=pow(max(0.,1.-abs(vQ.y)),2.)*max(0.,1.-abs(vQ.x));
  else{float r=length(vQ);a=pow(max(0.,1.-r),1.6)+(vMisc.w>.5?smoothstep(.45,.1,r)*.8:0.);
    if(vMisc.w>.5)a*=.6+.8*texture2D(map,vQ*.4+vMisc.z).r;}
  a*=vColor.a*smoothstep(0.,1.,min(vFoot.x,vFoot.y));
  if(a<.003)discard;
  gl_FragColor=vec4(vColor.rgb,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function layer(scene,capacity,additive,uniforms,hung=null) {
  const quad=new THREE.InstancedBufferGeometry();
  quad.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
  quad.setIndex([0,1,2,0,2,3]);
  const attr=name=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4);a.setUsage(THREE.DynamicDrawUsage);quad.setAttribute(name,a);return a;};
  const all=['aPos','aColor','aMisc','aLife'].map(attr),[aPos,aColor,aMisc,aLife]=all;
  const material=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:additive?SPARK:VOLUME,transparent:true,depthWrite:false,uniforms,
    ...(additive?ADD_LIGHT:{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor})});
  const mesh=new THREE.Mesh(quad,material);
  Object.assign(mesh,{frustumCulled:false,renderOrder:additive?7:6,name:additive?'particles-add':'particles'});
  // Drawn once, invisibly, so the first blast does not wait for a program.
  quad.instanceCount=1;
  scene.add(mesh);
  veils.add(mesh);
  const F=n=>new Float32Array(capacity*n);
  const p=F(3),v=F(3),size=F(2),color=F(3),colorEnd=F(3),alpha=F(1),age=F(1),life=F(1),spin=F(2),drag=F(1),lift=F(1),seed=F(1),kind=F(1),fade=F(1),floor=F(1),stretch=F(1),heat=F(1),wind=F(1),ease=F(1),wide=F(1),foot=F(1),cool=F(1),sway=F(1),fold=F(1);
  const alive=new Uint8Array(capacity),calm=new Uint8Array(capacity),BUCKETS=192,heads=new Int32Array(BUCKETS),next=new Int32Array(capacity);
  // What hangs over each (see `sky` below), and the height at which it is cut: past the edge of a ceiling that climbs out of the way.
  const cover=additive?null:new Array(capacity).fill(null),roof=F(1);
  // Places nobody has, last given back first taken.
  const free=new Int32Array(capacity);
  let spare=0,live=0;
  const refill=()=>{spare=0;for (let i=capacity-1;i>=0;i--) free[spare++]=i;};
  refill();
  function slot(weak) {
    if (spare) return free[--spare];
    if (weak) return -1;
    let best=0,u=-1;
    for (let i=0;i<capacity;i+=3) {const q=age[i]/life[i];if (q>u) {u=q;best=i;}}
    return best;
  }
  function emit(o) {
    if (o.weak && live>capacity*.82) return;
    const i=slot(o.weak);
    if (i<0) return;
    alive[i]=1;calm[i]=o.calm?1:0; // (calm: of no weight to the shade behind it, render/veil.js)
    p[i*3]=o.x;p[i*3+1]=o.y;p[i*3+2]=o.z;
    v[i*3]=o.vx || 0;v[i*3+1]=o.vy || 0;v[i*3+2]=o.vz || 0;
    size[i*2]=o.size;size[i*2+1]=o.sizeEnd ?? o.size;
    color[i*3]=o.r ?? 1;color[i*3+1]=o.g ?? 1;color[i*3+2]=o.b ?? 1;
    colorEnd[i*3]=o.r2 ?? o.r ?? 1;colorEnd[i*3+1]=o.g2 ?? o.g ?? 1;colorEnd[i*3+2]=o.b2 ?? o.b ?? 1;
    alpha[i]=o.alpha ?? 1;age[i]=-(o.delay || 0);life[i]=o.life;spin[i*2]=o.rot ?? (o.kind===FLAME?0:i*2.4);spin[i*2+1]=o.spin ?? 0;
    drag[i]=o.drag ?? 0;lift[i]=o.lift ?? 0;seed[i]=(i*.6180339)%1;kind[i]=o.kind ?? (additive?o.core ?? 0:SMOKE);fade[i]=o.fadeIn ?? .08;floor[i]=o.floor ?? -1e9;stretch[i]=o.stretch ?? 0;
    heat[i]=o.heat ?? 0;wind[i]=o.wind ?? 0;ease[i]=o.ease ?? 2;
    // wide: broader than tall. foot: the ground under it, where it thins out. cool: seconds in which its heat falls to a third. sway: how it wanders.
    wide[i]=o.wide ?? 1;foot[i]=o.foot ?? -1e6;cool[i]=o.cool ?? 0;sway[i]=o.sway ?? 0;
    // fold: how much finer than usual the folds of a large sheet are drawn, in quarters, carried with its seed.
    fold[i]=o.fold>1?Math.min(8,Math.round((o.fold-1)*4)):0;
    if (cover) {const c=cover[i]=hung.sky && kind[i]!==FLAME && kind[i]!==DROP && kind[i]!==SPRAY && size[i*2+1]>.7?hung.sky(o.x,o.y,o.z):null;roof[i]=c && c.roof>o.y+.2?c.roof:1e6;}
  }
  /** Smoke under a ceiling: it flattens against it, runs along it to where it ends, and climbs on from there. */
  function under(i,k,dt) {
    const c=cover[i],dx=p[k]-c.x,dz=p[k+2]-c.z,far=dx*dx+dz*dz,rise=(c.gx ?? 0)*dx+(c.gz ?? 0)*dz;
    if ((c.felt!==false || far>100) && c.edge[Math.floor(Math.atan2(dz,dx)/6.28319*8+8.5)&7]**2<far) {
      // Where what it was under ends, another ceiling may go on.
      const q=roof[i]===c.roof?hung.sky(p[k],Math.min(p[k+1],c.roof+rise-1),p[k+2],true):null;
      if (q && q!==c && q.roof<1e5) {cover[i]=q;roof[i]=q.roof;return;}
      // Not looked at yet, or a beam of this same ceiling: it is under it still.
      if (q!==undefined && q!==c) {roof[i]+=dt*9;v[k+1]+=dt*1.6;if (roof[i]>c.roof+30) roof[i]=1e6;return;}
    }
    const u=age[i]/life[i],over=roof[i]+rise,top=over-(size[i*2]+(size[i*2+1]-size[i*2])*(1-Math.pow(1-u,ease[i])))*.3;
    // Shut in, it hangs about for longer.
    if (u>.15) age[i]-=dt*.4;
    if (p[k+1]<=top) return;
    p[k+1]+=(Math.max(top,Math.min(p[k+1],over-1.2))-p[k+1])*Math.min(1,dt*7);
    if (v[k+1]>0) {const a=c.out+(seed[i]-.5)*2.4,w=Math.min(2.6,v[k+1]*.45);v[k+1]=0;v[k]+=Math.cos(a)*w;v[k+2]+=Math.sin(a)*w;}
  }
  const view=new THREE.Vector3();
  function write(o,i,camera) {
    const P=aPos.array,C=aColor.array,X=aMisc.array,L=aLife.array,k=i*3,u=age[i]/life[i],q=o*4;
    P[q]=p[k];P[q+1]=p[k+1];P[q+2]=p[k+2];P[q+3]=size[i*2]+(size[i*2+1]-size[i*2])*(1-Math.pow(1-u,ease[i]));
    const tail=kind[i]===FLAME || kind[i]===BALL && !additive?Math.min(1,(1-u)*2.2):(1-u)*(1-u*u*.3);
    C[q]=color[k]+(colorEnd[k]-color[k])*u;C[q+1]=color[k+1]+(colorEnd[k+1]-color[k+1])*u;C[q+2]=color[k+2]+(colorEnd[k+2]-color[k+2])*u;C[q+3]=alpha[i]*Math.min(1,u/fade[i])*tail;
    X[q]=spin[i*2];X[q+1]=wide[i];X[q+2]=seed[i]+fold[i];X[q+3]=kind[i];
    if (cover) {
      const c=cover[i],out=c && (c.rim || c.roof<1e5 && roof[i]!==c.roof),h=roof[i]<1e5?roof[i]-p[k+1]+32+(c?(c.gx ?? 0)*(p[k]-c.x)+(c.gz ?? 0)*(p[k+2]-c.z):0):1e6;
      if (h<95 || out) X[q+3]+=8*Math.max(1,Math.round(Math.min(h,95)*64));
      if (out) X[q+3]*=-1;
      if (c && p[k+1]<c.sun+3) {const w=c.sun>1e5?0:Math.max(0,Math.min(1,(p[k+1]-c.sun+3)/6)),d=.6+.4*w*w*(3-2*w);C[q]*=d;C[q+1]*=d;C[q+2]*=d;}
    }
    L[q]=u;L[q+1]=cool[i]?heat[i]*Math.exp(-age[i]/cool[i]):heat[i];L[q+2]=age[i];L[q+3]=foot[i];
    if (stretch[i]) { // align a streak with its motion on screen
      view.set(v[k],v[k+1],v[k+2]).transformDirection(camera.matrixWorldInverse);
      X[q]=Math.atan2(view.y,view.x);X[q+1]=wide[i]+stretch[i]*Math.hypot(v[k],v[k+1],v[k+2])*Math.hypot(view.x,view.y);
      if (additive) X[q+3]=2;
      if (X[q+1]===1) X[q+1]=1.001;
    }
  }
  function update(dt,camera,windX,windZ) {
    let n=0,light=0;
    const e=camera.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10],cx=e[12],cy=e[13],cz=e[14];
    heads.fill(-1);
    for (let i=0;i<capacity;i++) {
      if (!alive[i]) continue;
      age[i]+=dt;
      if (age[i]<0) continue;
      if (age[i]>=life[i]) {alive[i]=0;free[spare++]=i;if (cover) cover[i]=null;continue;}
      const k=i*3,d=Math.exp(-drag[i]*dt);
      v[k]*=d;v[k+1]=v[k+1]*d+lift[i]*dt;v[k+2]*=d;
      if (hung?.wash) { // under turning blades: out and down
        const g=hung.wash,ax=p[k]-g.x,ay=p[k+1]-g.y,az=p[k+2]-g.z,d2=ax*ax+az*az;
        if (d2<210 && ay<7 && ay>-24) {const l=Math.sqrt(d2) || 1,w=(1-d2/210)*(1-Math.max(0,-ay)/24)*dt;v[k]+=ax/l*46*w;v[k+2]+=az/l*46*w;v[k+1]-=30*w;}
      }
      if (wind[i]) {const w=wind[i]*dt;v[k]+=(windX-v[k])*w;v[k+2]+=(windZ-v[k+2])*w;}
      p[k]+=v[k]*dt;p[k+1]+=v[k+1]*dt;p[k+2]+=v[k+2]*dt;
      if (sway[i]) {const w=sway[i]*dt,f=seed[i]*6.283;p[k]+=Math.sin(age[i]*1.3+f)*w;p[k+1]+=Math.sin(age[i]*.9+f*3)*w*.4;p[k+2]+=Math.sin(age[i]*1.1+f*2)*w;}
      if (cover && roof[i]<1e5) under(i,k,dt);
      if (p[k+1]<floor[i]) {p[k+1]=floor[i];v[k+1]*=-.35;v[k]*=.6;v[k+2]*=.6;}
      spin[i*2]+=spin[i*2+1]*dt;
      n++;light+=calm[i];
      if (additive) {write(n-1,i,camera);continue;}
      const z=(p[k]-cx)*fx+(p[k+1]-cy)*fy+(p[k+2]-cz)*fz,b=Math.max(0,Math.min(BUCKETS-1,Math.floor(Math.log2(1+Math.max(0,z))*18)));
      next[i]=heads[b];heads[b]=i;
    }
    if (!additive) {
      let o=0;
      for (let b=BUCKETS-1;b>=0;b--) for (let i=heads[b];i>=0;i=next[i]) write(o++,i,camera);
    }
    live=n;mesh.userData.calm=light;
    quad.instanceCount=n;mesh.visible=n>0;
    if (n) for (const a of all) {a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;}
  }
  /** How much is seen of a point past the smoke that hangs before it, `near` metres and more on this side of it. */
  function through(camera,x,y,z,near) {
    const e=camera.matrixWorld.elements,ex=e[12],ey=e[13],ez=e[14],d=Math.hypot(x-ex,y-ey,z-ez) || 1,ux=(x-ex)/d,uy=(y-ey)/d,uz=(z-ez)/d;
    let seen=1;
    for (let i=0;i<capacity;i++) {
      if (!alive[i] || age[i]<=0 || kind[i]===FLAME || kind[i]===BALL || kind[i]===DROP) continue;
      const k=i*3,px=p[k]-ex,py=p[k+1]-ey,pz=p[k+2]-ez,t=px*ux+py*uy+pz*uz;
      if (t<.5 || t>d-near) continue;
      const u=age[i]/life[i],s=(size[i*2]+(size[i*2+1]-size[i*2])*(1-Math.pow(1-u,ease[i])))*.5,off=px*px+py*py+pz*pz-t*t;
      if (off<s*s) seen*=1-alpha[i]*Math.min(1,u/fade[i])*(1-u)*.8*(1-off/(s*s));
    }
    return seen;
  }
  return {emit,update,through,get live() {return live;},capacity,clear() {alive.fill(0);cover?.fill(null);refill();},dispose() {veils.delete(mesh);scene.remove(mesh);quad.dispose();material.dispose();}};
}

export function createParticles(scene,{detail=1,room=1}={}) {
  const map={value:noiseTexture()},uLight={value:new THREE.Color(.95,.97,1)},uSunTint={value:new THREE.Color(1,.95,.86)},uSunView={value:new THREE.Vector3(0,1,0)},uDark={value:0},wind={x:1.5,z:.8},uFire={value:Array.from({length:LIT},()=>new THREE.Vector4())},uFireTint={value:Array.from({length:LIT},()=>new THREE.Vector3())};
  // sky(x,y,z): what is over a place, asked once for each puff: {roof: height of a ceiling (1e6: none), x, z, edge: metres to where it ends, eight
  // ways round, out: the way out, sun: the height from which the sun is seen (-1e6: from the ground)}, or null.
  const hung={sky:null,wash:null},smoke=layer(scene,Math.round(1250*detail*room),false,{map,uLight,uSunTint,uSunView,uDark,uFire,uFireTint},hung),fire=layer(scene,Math.round(800*detail),true,{map,uFire,uFireTint});
  let clock=0;
  const all={map,wind,smoke:smoke.emit,fire:fire.emit,volume:smoke.emit,light:uLight.value,
    flame(o) {o.kind=FLAME;smoke.emit(o);},
    ball(o) {o.kind=BALL;smoke.emit(o);},
    drop(o) {o.kind=DROP;smoke.emit(o);},
    /** One of the kinds of a blast (BURST, DIRT, SPRAY). */
    lump(kind,o) {o.kind=kind;smoke.emit(o);},
    /** What lights the smoke this frame: slot i, where, how far it reaches (0: nothing there), its colour. */
    lit(i,x,y,z,reach,r=0,g=0,b=0) {uFire.value[i].set(x,y,z,reach);uFireTint.value[i].set(r,g,b);},
    update(dt,camera) {
      clock+=dt;
      const night=env.uNight.value,day=1-night;
      uLight.value.setRGB(.5*day+.022,.53*day+.026,.58*day+.036);
      // After sunset what lights smoke is the sky low down, which is what the haze is coloured with.
      if (scene.fog && night>0) {const f=scene.fog.color,k=.5*night;uLight.value.r+=f.r*k;uLight.value.g+=f.g*k;uLight.value.b+=f.b*k;}
      uSunTint.value.copy(env.uSunColor.value).multiplyScalar(.62*day+.02);
      uSunView.value.copy(env.uSun.value).transformDirection(camera.matrixWorldInverse);
      uDark.value=night;
      const b=all.blow,wx=wind.x=(b?b.x:1.5)+Math.sin(clock*.13)*.5,wz=wind.z=(b?b.z:.8)+Math.sin(clock*.09+1)*.5;
      smoke.update(dt,camera,wx,wz);fire.update(dt,camera,wx,wz);
    },
    through:smoke.through,
    set sky(f) {hung.sky=f;},
    /** {x,y,z}: something with blades hangs there and blows the smoke about; null: nothing does. */
    set wash(at) {hung.wash=at;},
    get live() {return smoke.live+fire.live;},
    get load() {return smoke.live/smoke.capacity;},
    clear() {smoke.clear();fire.clear();},
    /** {x,z} m/s: the wind a mode keeps itself; null: the usual light air. */
    blow:null,
    dispose() {smoke.dispose();fire.dispose();map.value.dispose();}};
  return all;
}
