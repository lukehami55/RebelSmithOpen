// Pooled camera-facing particles: one alpha-blended layer (smoke, dust) and one additive
// layer (fire, sparks, flashes). Fixed capacity, no per-frame allocation, one draw each.
import * as THREE from 'three';

function noiseTexture() {
  // Four puff shapes in a 2x2 atlas: soft discs eroded by tiling value noise.
  const n=128,data=new Uint8Array(n*n*4),grid=[];
  let seed=77;
  const rnd=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9E3779B9|0;return (seed>>>0)/4294967296;};
  for (let k=0;k<256;k++) grid.push(rnd());
  const value=(x,y,f,o)=>{
    const fx=x*f,fy=y*f,i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,s=t=>t*t*(3-2*t),g=(a,b)=>grid[((a%f+f)%f)*13+((b%f+f)%f)*37+o&255];
    return (g(i,j)*(1-s(u))+g(i+1,j)*s(u))*(1-s(v))+(g(i,j+1)*(1-s(u))+g(i+1,j+1)*s(u))*s(v);
  };
  for (let cy=0;cy<2;cy++) for (let cx=0;cx<2;cx++) for (let y=0;y<64;y++) for (let x=0;x<64;x++) {
    const u=(x+.5)/64,v=(y+.5)/64,o=cx*61+cy*113,r=Math.hypot(u-.5,v-.5)*2;
    const f=value(u,v,4,o)*.55+value(u,v,8,o+9)*.3+value(u,v,16,o+23)*.15;
    const a=Math.max(0,1-r*r)*Math.max(0,Math.min(1,(f+.42-r*.62)*1.9)),q=((cy*64+y)*n+cx*64+x)*4;
    data[q]=data[q+1]=data[q+2]=Math.round(150+f*105);data[q+3]=Math.round(Math.max(0,Math.min(1,a))*255);
  }
  const t=new THREE.DataTexture(data,n,n);
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}

const VERT=`
attribute vec4 aPos;attribute vec4 aColor;attribute vec4 aMisc;
varying vec4 vColor;varying vec2 vUv;varying float vCore;
#include <fog_pars_vertex>
void main(){
  vColor=aColor;vCore=aMisc.w;
  vec4 mv=viewMatrix*vec4(aPos.xyz,1.);
  vec2 c=position.xy;
  float cs=cos(aMisc.x),sn=sin(aMisc.x);
  vec2 o=vec2(c.x*cs-c.y*sn,(c.x*sn+c.y*cs)*aMisc.y)*aPos.w;
  if(aMisc.y!=1.)o=vec2(c.x*cs*aPos.w*aMisc.y-c.y*sn*aPos.w,c.x*sn*aPos.w*aMisc.y+c.y*cs*aPos.w);
  mv.xy+=o;
  gl_Position=projectionMatrix*mv;
  // Judge depth half a puff nearer, so the ground does not cut a hard line through it.
  float reach=length(mv.xyz);
  vec4 front=projectionMatrix*vec4(mv.xyz*max(.4,1.-aPos.w*.6/max(reach,.01)),1.);
  if(front.w>0.)gl_Position.z=front.z/front.w*gl_Position.w;
  vec4 mvPosition=mv;
  float cell=aMisc.z;
  vUv=(position.xy+.5)*.5+vec2(mod(cell,2.),floor(cell/2.))*.5;
  if(aMisc.y!=1.)vUv=position.xy+.5;
  #include <fog_vertex>
}`;
const FRAG=`
uniform sampler2D map;uniform vec3 uLight;varying vec4 vColor;varying vec2 vUv;varying float vCore;
#include <common>
#include <fog_pars_fragment>
void main(){
  vec4 t;
  if(vCore>1.5){vec2 d=vUv*2.-1.;float a=pow(max(0.,1.-abs(d.y)),2.)*max(0.,1.-abs(d.x));t=vec4(1.,1.,1.,a);}
  else t=texture2D(map,vUv);
  float a=t.a*vColor.a;
  if(a<.003)discard;
  vec3 c=vColor.rgb;
  #ifdef ADD
    c*=t.rgb;
    if(vCore>.5&&vCore<1.5)c=mix(c,vec3(1.,.8,.45)*c.r*1.15,smoothstep(.6,1.,t.a));
  #else
    c*=t.rgb*uLight;
  #endif
  gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

function layer(scene,capacity,add,map,light) {
  const quad=new THREE.InstancedBufferGeometry();
  quad.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
  quad.setIndex([0,1,2,0,2,3]);
  const attr=(name,size)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(capacity*size),size);a.setUsage(THREE.DynamicDrawUsage);quad.setAttribute(name,a);return a;};
  const aPos=attr('aPos',4),aColor=attr('aColor',4),aMisc=attr('aMisc',4);
  const material=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,fog:true,defines:add?{ADD:1}:{},
    blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),map:{value:map},uLight:light}});
  const mesh=new THREE.Mesh(quad,material);
  mesh.frustumCulled=false;mesh.renderOrder=add?7:6;mesh.name=add?'particles-add':'particles';
  mesh.visible=false;
  scene.add(mesh);
  // Simulation state, structure of arrays.
  const F=n=>new Float32Array(capacity*n);
  const p=F(3),v=F(3),size=F(2),color=F(3),colorEnd=F(3),alpha=F(1),age=F(1),life=F(1),spin=F(2),drag=F(1),lift=F(1),cell=F(1),core=F(1),fade=F(1),floor=F(1),stretch=F(1);
  let head=0,live=0;
  const alive=new Uint8Array(capacity);
  function emit(o) {
    const i=head;
    head=(head+1)%capacity;
    alive[i]=1;
    p[i*3]=o.x;p[i*3+1]=o.y;p[i*3+2]=o.z;
    v[i*3]=o.vx || 0;v[i*3+1]=o.vy || 0;v[i*3+2]=o.vz || 0;
    size[i*2]=o.size;size[i*2+1]=o.sizeEnd ?? o.size;
    color[i*3]=o.r;color[i*3+1]=o.g;color[i*3+2]=o.b;
    colorEnd[i*3]=o.r2 ?? o.r;colorEnd[i*3+1]=o.g2 ?? o.g;colorEnd[i*3+2]=o.b2 ?? o.b;
    alpha[i]=o.alpha ?? 1;age[i]=-(o.delay || 0);life[i]=o.life;spin[i*2]=o.rot ?? i*2.4;spin[i*2+1]=o.spin ?? 0;
    drag[i]=o.drag ?? 0;lift[i]=o.lift ?? 0;cell[i]=i&3;core[i]=o.core ?? 0;fade[i]=o.fadeIn ?? .08;floor[i]=o.floor ?? -1e9;stretch[i]=o.stretch ?? 0;
  }
  const view=new THREE.Vector3();
  function update(dt,camera) {
    let n=0;
    const P=aPos.array,C=aColor.array,X=aMisc.array;
    for (let i=0;i<capacity;i++) {
      if (!alive[i]) continue;
      age[i]+=dt;
      if (age[i]<0) continue;
      const u=age[i]/life[i];
      if (u>=1) {alive[i]=0;continue;}
      const k=i*3,d=Math.exp(-drag[i]*dt);
      v[k]*=d;v[k+1]=v[k+1]*d+lift[i]*dt;v[k+2]*=d;
      p[k]+=v[k]*dt;p[k+1]+=v[k+1]*dt;p[k+2]+=v[k+2]*dt;
      if (p[k+1]<floor[i]) {p[k+1]=floor[i];v[k+1]*=-.35;v[k]*=.6;v[k+2]*=.6;}
      spin[i*2]+=spin[i*2+1]*dt;
      const o=n*4,s=size[i*2]+(size[i*2+1]-size[i*2])*(1-(1-u)*(1-u));
      P[o]=p[k];P[o+1]=p[k+1];P[o+2]=p[k+2];P[o+3]=s;
      const a=alpha[i]*Math.min(1,u/fade[i])*(1-u)*(1-u*u*.3);
      C[o]=color[k]+(colorEnd[k]-color[k])*u;C[o+1]=color[k+1]+(colorEnd[k+1]-color[k+1])*u;C[o+2]=color[k+2]+(colorEnd[k+2]-color[k+2])*u;C[o+3]=a;
      X[o]=spin[i*2];X[o+1]=1;X[o+2]=cell[i];X[o+3]=core[i];
      if (stretch[i]) { // align a streak with its motion on screen
        view.set(v[k],v[k+1],v[k+2]).transformDirection(camera.matrixWorldInverse);
        X[o]=Math.atan2(view.y,view.x);X[o+1]=1+stretch[i]*Math.hypot(v[k],v[k+1],v[k+2])*Math.hypot(view.x,view.y);X[o+3]=2;
        if (X[o+1]===1) X[o+1]=1.001;
      }
      n++;
    }
    live=n;
    quad.instanceCount=n;mesh.visible=n>0;
    if (n) for (const a of [aPos,aColor,aMisc]) {a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;}
  }
  return {emit,update,get live() {return live;},clear() {alive.fill(0);},dispose() {scene.remove(mesh);quad.dispose();material.dispose();}};
}

export function createParticles(scene,{detail=1}={}) {
  const map=noiseTexture(),light={value:new THREE.Color(.95,.97,1)};
  const smoke=layer(scene,Math.round(900*detail),false,map,light),fire=layer(scene,Math.round(900*detail),true,map,light);
  return {smoke:smoke.emit,fire:fire.emit,light:light.value,
    update(dt,camera) {smoke.update(dt,camera);fire.update(dt,camera);},
    get live() {return smoke.live+fire.live;},
    clear() {smoke.clear();fire.clear();},
    dispose() {smoke.dispose();fire.dispose();map.dispose();}};
}
