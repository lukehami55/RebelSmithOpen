// Pooled camera-facing particles in two draws: lit, depth-sorted volume (smoke, flames,
// fireballs, premultiplied) and additive sparks. Fixed capacity, no per-frame allocation.
// A full pool turns away small puffs instead of cutting living ones short.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {veils} from '../../render/veil.js';

export const SMOKE=0,FLAME=1,BALL=2,DROP=3;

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
varying vec4 vColor;varying vec2 vQ;varying vec4 vMisc;varying vec4 vLife;varying float vNear;varying vec2 vTurn;
void main(){
  vColor=aColor;vMisc=aMisc;vLife=aLife;vQ=position.xy*2.;
  vec4 mv=viewMatrix*vec4(aPos.xyz,1.);
  float cs=cos(aMisc.x),sn=sin(aMisc.x);
  vTurn=vec2(cs,sn);
  vec2 c=position.xy;
  vec2 o=vec2(c.x*cs-c.y*sn,c.x*sn+c.y*cs)*aPos.w;
  if(aMisc.y!=1.)o=vec2(c.x*cs*aPos.w*aMisc.y-c.y*sn*aPos.w,c.x*sn*aPos.w*aMisc.y+c.y*cs*aPos.w);
  mv.xy+=o;
  float reach=length(mv.xyz);
  vNear=smoothstep(.16,.9,reach/max(aPos.w,.05));
  gl_Position=projectionMatrix*mv;
  // Judge depth half a puff nearer, so the ground does not cut a hard line through it.
  vec4 front=projectionMatrix*vec4(mv.xyz*max(.4,1.-aPos.w*.6/max(reach,.01)),1.);
  if(front.w>0.)gl_Position.z=front.z/front.w*gl_Position.w;
}`;
const VOLUME=/* glsl */`
uniform sampler2D map;uniform vec3 uLight;uniform vec3 uSunTint;uniform vec3 uSunView;uniform float uDark;
varying vec4 vColor;varying vec2 vQ;varying vec4 vMisc;varying vec4 vLife;varying float vNear;varying vec2 vTurn;
#include <common>
vec3 ramp(float t){
  return vec3(.34,.028,.003)*smoothstep(.04,.28,t)+vec3(1.15,.3,.02)*smoothstep(.2,.55,t)+vec3(1.1,.72,.12)*smoothstep(.5,.9,t)+vec3(.9,.85,.6)*smoothstep(.95,1.4,t);
}
void main(){
  float kind=vMisc.w,u=vLife.x,seed=vMisc.z,heat=vLife.y;
  vec2 q=vQ,uv=vQ*.5+.5,sd=vec2(fract(seed*7.13),fract(seed*3.71));
  float r=length(q),a;
  vec3 c;
  if(kind>2.5){ // drop: a soft bright bead or sheet of water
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
    c=ramp(t*heat*(.92-.3*rise));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float cover=smoothstep(.02,.45,t)*vColor.a*vNear*.82;
    if(cover<.004)discard;
    gl_FragColor=vec4(gl_FragColor.rgb*cover,cover*.42);
    return;
  } else {
    vec2 drift=vec2(0.,-vLife.z*.06);
    float n=texture2D(map,uv*.5+sd+drift).r,m=texture2D(map,uv*1.15+sd.yx+drift*1.7).g;
    float puff=(1.-r*r)*1.2+(n-.5)*2.3+(m-.5)*1.15-u*u*.5;
    float dens=smoothstep(.12,.95,puff)*smoothstep(1.,.72,r);
    a=dens*vColor.a;
    // Lit like a lump of cotton: round normal, roughened, sun from its side.
    vec3 N=normalize(vec3(q*.9+(vec2(m,n)-.5)*1.3,.75));
    vec2 lit=vec2(uSunView.x*vTurn.x+uSunView.y*vTurn.y,-uSunView.x*vTurn.y+uSunView.y*vTurn.x);
    float sun=clamp(dot(N,vec3(lit,uSunView.z))*.6+.45,0.,1.);
    c=vColor.rgb*(uLight*(.72+.28*m)+uSunTint*sun*sun*(1.-.35*dens));
    if(kind>1.5){
      float t=heat*(1.-smoothstep(0.,.8,u)*1.1)-r*.34+(n-.5)*1.25+(m-.5)*.6;
      c=mix(c,ramp(t),smoothstep(.1,.42,t));
      a=min(1.,a*(1.+smoothstep(.2,.6,t)));
    } else if(heat>.0){ // lit from below by the fire it left, and only while it is close to it
      float under=smoothstep(.5,-.8,q.x*vTurn.y+q.y*vTurn.x)*(.45+.55*dens);
      c+=vec3(.95,.34,.085)*heat*exp(-u*6.5)*under*under*(.35+.65*m)*mix(.22,.8,uDark);
    }
  }
  a*=vNear;
  if(a<.004)discard;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a);
}`;
const SPARK=/* glsl */`
uniform sampler2D map;
varying vec4 vColor;varying vec2 vQ;varying vec4 vMisc;varying vec4 vLife;
#include <common>
void main(){
  float a;
  if(vMisc.w>1.5)a=pow(max(0.,1.-abs(vQ.y)),2.)*max(0.,1.-abs(vQ.x));
  else{float r=length(vQ);a=pow(max(0.,1.-r),1.6)+(vMisc.w>.5?smoothstep(.45,.1,r)*.8:0.);
    if(vMisc.w>.5)a*=.6+.8*texture2D(map,vQ*.4+vMisc.z).r;}
  a*=vColor.a;
  if(a<.003)discard;
  gl_FragColor=vec4(vColor.rgb,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function layer(scene,capacity,additive,uniforms) {
  const quad=new THREE.InstancedBufferGeometry();
  quad.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
  quad.setIndex([0,1,2,0,2,3]);
  const attr=name=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4);a.setUsage(THREE.DynamicDrawUsage);quad.setAttribute(name,a);return a;};
  const all=['aPos','aColor','aMisc','aLife'].map(attr),[aPos,aColor,aMisc,aLife]=all;
  const material=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:additive?SPARK:VOLUME,transparent:true,depthWrite:false,uniforms,
    ...(additive?{blending:THREE.AdditiveBlending}:{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor})});
  const mesh=new THREE.Mesh(quad,material);
  Object.assign(mesh,{frustumCulled:false,renderOrder:additive?7:6,name:additive?'particles-add':'particles'});
  // Drawn once, invisibly, so the first blast does not wait for a program.
  quad.instanceCount=1;
  scene.add(mesh);
  veils.add(mesh);
  const F=n=>new Float32Array(capacity*n);
  const p=F(3),v=F(3),size=F(2),color=F(3),colorEnd=F(3),alpha=F(1),age=F(1),life=F(1),spin=F(2),drag=F(1),lift=F(1),seed=F(1),kind=F(1),fade=F(1),floor=F(1),stretch=F(1),heat=F(1),wind=F(1),ease=F(1);
  const alive=new Uint8Array(capacity),BUCKETS=192,heads=new Int32Array(BUCKETS),next=new Int32Array(capacity);
  let head=0,live=0;
  function slot(weak) {
    for (let k=0;k<capacity;k++) {const i=(head+k)%capacity;if (!alive[i]) {head=(i+1)%capacity;return i;}}
    if (weak) return -1;
    let best=0,u=-1;
    for (let i=0;i<capacity;i+=3) {const q=age[i]/life[i];if (q>u) {u=q;best=i;}}
    return best;
  }
  function emit(o) {
    if (live>capacity*.82 && o.weak) return;
    const i=slot(o.weak);
    if (i<0) return;
    alive[i]=1;
    p[i*3]=o.x;p[i*3+1]=o.y;p[i*3+2]=o.z;
    v[i*3]=o.vx || 0;v[i*3+1]=o.vy || 0;v[i*3+2]=o.vz || 0;
    size[i*2]=o.size;size[i*2+1]=o.sizeEnd ?? o.size;
    color[i*3]=o.r ?? 1;color[i*3+1]=o.g ?? 1;color[i*3+2]=o.b ?? 1;
    colorEnd[i*3]=o.r2 ?? o.r ?? 1;colorEnd[i*3+1]=o.g2 ?? o.g ?? 1;colorEnd[i*3+2]=o.b2 ?? o.b ?? 1;
    alpha[i]=o.alpha ?? 1;age[i]=-(o.delay || 0);life[i]=o.life;spin[i*2]=o.rot ?? (o.kind===FLAME?0:i*2.4);spin[i*2+1]=o.spin ?? 0;
    drag[i]=o.drag ?? 0;lift[i]=o.lift ?? 0;seed[i]=(i*.6180339)%1;kind[i]=o.kind ?? (additive?o.core ?? 0:SMOKE);fade[i]=o.fadeIn ?? .08;floor[i]=o.floor ?? -1e9;stretch[i]=o.stretch ?? 0;
    heat[i]=o.heat ?? 0;wind[i]=o.wind ?? 0;ease[i]=o.ease ?? 2;
  }
  const view=new THREE.Vector3();
  function write(o,i,camera) {
    const P=aPos.array,C=aColor.array,X=aMisc.array,L=aLife.array,k=i*3,u=age[i]/life[i],q=o*4;
    P[q]=p[k];P[q+1]=p[k+1];P[q+2]=p[k+2];P[q+3]=size[i*2]+(size[i*2+1]-size[i*2])*(1-Math.pow(1-u,ease[i]));
    const tail=kind[i]===FLAME || kind[i]===BALL && !additive?Math.min(1,(1-u)*2.2):(1-u)*(1-u*u*.3);
    C[q]=color[k]+(colorEnd[k]-color[k])*u;C[q+1]=color[k+1]+(colorEnd[k+1]-color[k+1])*u;C[q+2]=color[k+2]+(colorEnd[k+2]-color[k+2])*u;C[q+3]=alpha[i]*Math.min(1,u/fade[i])*tail;
    X[q]=spin[i*2];X[q+1]=1;X[q+2]=seed[i];X[q+3]=kind[i];
    L[q]=u;L[q+1]=heat[i];L[q+2]=age[i];L[q+3]=0;
    if (stretch[i]) { // align a streak with its motion on screen
      view.set(v[k],v[k+1],v[k+2]).transformDirection(camera.matrixWorldInverse);
      X[q]=Math.atan2(view.y,view.x);X[q+1]=1+stretch[i]*Math.hypot(v[k],v[k+1],v[k+2])*Math.hypot(view.x,view.y);
      if (additive) X[q+3]=2;
      if (X[q+1]===1) X[q+1]=1.001;
    }
  }
  function update(dt,camera,windX,windZ) {
    let n=0;
    const e=camera.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10],cx=e[12],cy=e[13],cz=e[14];
    heads.fill(-1);
    for (let i=0;i<capacity;i++) {
      if (!alive[i]) continue;
      age[i]+=dt;
      if (age[i]<0) continue;
      if (age[i]>=life[i]) {alive[i]=0;continue;}
      const k=i*3,d=Math.exp(-drag[i]*dt);
      v[k]*=d;v[k+1]=v[k+1]*d+lift[i]*dt;v[k+2]*=d;
      if (wind[i]) {const w=wind[i]*dt;v[k]+=(windX-v[k])*w;v[k+2]+=(windZ-v[k+2])*w;}
      p[k]+=v[k]*dt;p[k+1]+=v[k+1]*dt;p[k+2]+=v[k+2]*dt;
      if (p[k+1]<floor[i]) {p[k+1]=floor[i];v[k+1]*=-.35;v[k]*=.6;v[k+2]*=.6;}
      spin[i*2]+=spin[i*2+1]*dt;
      n++;
      if (additive) {write(n-1,i,camera);continue;}
      const z=(p[k]-cx)*fx+(p[k+1]-cy)*fy+(p[k+2]-cz)*fz,b=Math.max(0,Math.min(BUCKETS-1,Math.floor(Math.log2(1+Math.max(0,z))*18)));
      next[i]=heads[b];heads[b]=i;
    }
    if (!additive) {
      let o=0;
      for (let b=BUCKETS-1;b>=0;b--) for (let i=heads[b];i>=0;i=next[i]) write(o++,i,camera);
    }
    live=n;
    quad.instanceCount=n;mesh.visible=n>0;
    if (n) for (const a of all) {a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;}
  }
  return {emit,update,get live() {return live;},capacity,clear() {alive.fill(0);},dispose() {veils.delete(mesh);scene.remove(mesh);quad.dispose();material.dispose();}};
}

export function createParticles(scene,{detail=1,room=1}={}) {
  const map={value:noiseTexture()},uLight={value:new THREE.Color(.95,.97,1)},uSunTint={value:new THREE.Color(1,.95,.86)},uSunView={value:new THREE.Vector3(0,1,0)},uDark={value:0},wind={x:1.5,z:.8};
  const smoke=layer(scene,Math.round(1250*detail*room),false,{map,uLight,uSunTint,uSunView,uDark}),fire=layer(scene,Math.round(800*detail),true,{map});
  let clock=0;
  const all={map,wind,smoke:smoke.emit,fire:fire.emit,volume:smoke.emit,light:uLight.value,
    flame(o) {o.kind=FLAME;smoke.emit(o);},
    ball(o) {o.kind=BALL;smoke.emit(o);},
    drop(o) {o.kind=DROP;smoke.emit(o);},
    update(dt,camera) {
      clock+=dt;
      const night=env.uNight.value,day=1-night;
      uLight.value.setRGB(.5*day+.022,.53*day+.026,.58*day+.036);
      uSunTint.value.copy(env.uSunColor.value).multiplyScalar(.62*day+.02);
      uSunView.value.copy(env.uSun.value).transformDirection(camera.matrixWorldInverse);
      uDark.value=night;
      const b=all.blow,wx=wind.x=(b?b.x:1.5)+Math.sin(clock*.13)*.5,wz=wind.z=(b?b.z:.8)+Math.sin(clock*.09+1)*.5;
      smoke.update(dt,camera,wx,wz);fire.update(dt,camera,wx,wz);
    },
    get live() {return smoke.live+fire.live;},
    get load() {return smoke.live/smoke.capacity;},
    clear() {smoke.clear();fire.clear();},
    /** {x,z} m/s: the wind a mode keeps itself; null: the usual light air. */
    blow:null,
    dispose() {smoke.dispose();fire.dispose();map.value.dispose();}};
  return all;
}
