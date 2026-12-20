// The column over a home that burns: black where it leaves the roof and lit red from below, opening and leaning with the wind as it
// climbs until it stands over the whole block. It says from far off which home is worst. One draw; nothing is allocated while it runs.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {clamp} from '../../game/core/math.js';

const COLUMNS=8,PUFFS=26,LIFE=15;
const VERT=/* glsl */`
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
}`;
const FRAG=/* glsl */`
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
}`;

export function createSmoke(scene,map,{detail=1}={}) {
  const puffs=Math.round(PUFFS*clamp(.45+.55*detail,.5,1.1)),cap=COLUMNS*puffs,quad=new THREE.InstancedBufferGeometry();
  quad.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));quad.setIndex([0,1,2,0,2,3]);
  const attr=name=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);a.setUsage(THREE.DynamicDrawUsage);quad.setAttribute(name,a);return a;};
  const aAt=attr('aAt'),aLook=attr('aLook'),aTurn=attr('aTurn'),uniforms={map,uTime:env.uTime,uSky:{value:new THREE.Color()},uSunTone:{value:new THREE.Color()},uSunView:{value:new THREE.Vector3(0,1,0)}};
  const mesh=new THREE.Mesh(quad,new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,uniforms,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));
  Object.assign(mesh,{frustumCulled:false,renderOrder:5,name:'smoke columns',visible:false});
  quad.instanceCount=0;scene.add(mesh);
  const columns=new Map(),order=[];
  let serial=0;
  return {
    mesh,
    /** A home that burns, each frame: where its smoke leaves it, how strongly (0..1), and how hot it is beneath. stood: it has burned for a while already. */
    over(key,{x,y,z,k,hot=k,wide=2,stood=false}) {
      let c=columns.get(key);
      if (!c) columns.set(key,c={x,y,z,k:0,hot:0,clock:0,seed:(++serial*.618034)%1,list:Array.from({length:puffs},(_,i)=>({k:stood?k*.8:0,wide,spin:(i*2.4)%6.28,way:i%2?1:-1}))});
      Object.assign(c,{wantX:x,wantY:y,wantZ:z,want:k,heat:hot,wide,seen:0});
    },
    clear() {columns.clear();quad.instanceCount=0;mesh.visible=false;},
    update(dt,camera,wind) {
      const night=env.uNight.value,day=1-night;
      // Against a bright sky it is black, or it is nothing.
      uniforms.uSky.value.setRGB(.28+.2*day,.3+.21*day,.38+.2*day);
      uniforms.uSunTone.value.copy(env.uSunColor.value).multiplyScalar(.06+.2*day);
      uniforms.uSunView.value.copy(env.uSun.value).transformDirection(camera.matrixWorldInverse);
      order.length=0;
      const p=camera.position;
      for (const [key,c] of columns) {
        c.seen+=dt;c.clock+=dt;
        const ease=Math.min(1,dt*.8);
        c.x+=(c.wantX-c.x)*ease;c.y+=(c.wantY-c.y)*ease;c.z+=(c.wantZ-c.z)*ease;
        c.k+=((c.seen>.3?0:c.want)-c.k)*Math.min(1,dt*1.1);c.hot+=((c.seen>.3?0:c.heat)-c.hot)*Math.min(1,dt*2.2);
        if (c.seen>LIFE+2) {columns.delete(key);continue;}
        c.d=Math.hypot(c.x-p.x,c.z-p.z);order.push(c);
      }
      order.sort((a,b)=>b.d-a.d);
      let n=0;
      for (const c of order.slice(-COLUMNS)) {
        const flick=.82+.12*Math.sin(c.clock*7.3+c.seed*9)+.08*Math.sin(c.clock*15.1);
        // From the top down: what is highest is furthest from an eye on the street.
        for (let j=puffs-1;j>=0;j--) {
          const t=c.clock/LIFE+c.seed,s=(j+t*puffs%1)/puffs,born=Math.floor(t*puffs)-j,q=c.list[((born%puffs)+puffs)%puffs];
          // Each keeps the strength the fire had when it left it.
          if (j===0) {q.k=c.k;q.wide=c.wide;}
          if (q.k<.02) continue;
          const age=s*LIFE,rise=age*(4.6+2.2*q.k)*(1-.028*age),sway=1-Math.exp(-age*.3),e=born*2.399;
          const size=(1.5+.75*(q.wide ?? 2))*(.6+.55*q.k)+rise*(.2+.06*q.k),off=(.3+rise*.028)*(q.wide ?? 2)*.7;
          aAt.setXYZW(n,c.x+wind.x*age*sway*.82+Math.cos(e)*off,c.y+rise+size*.12,c.z+wind.z*age*sway*.82+Math.sin(e)*off,size*1.5);
          aLook.setXYZW(n,s,Math.min(.97,(.5+.5*q.k)*Math.min(1,q.k*2.4)*Math.min(1,s*22+.15)*Math.pow(1-s,.85)*1.25),c.hot*flick*Math.exp(-rise/6.5)*(.42+.55*night),born*.618%1);
          const a=q.spin+q.way*age*.11;aTurn.setXYZW(n,Math.cos(a),Math.sin(a),0,0);n++;
        }
      }
      quad.instanceCount=n;mesh.visible=n>0;
      if (n) for (const a of [aAt,aLook,aTurn]) {a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;}
    },
    warm(on) {mesh.visible=on;quad.instanceCount=on?1:0;},
  };
}
