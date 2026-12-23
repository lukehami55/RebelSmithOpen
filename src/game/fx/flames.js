// Standing flames: upright sheets of burning gas that stay where they were lit. Each fire keeps its own few sheets,
// so what burns is plain to see; the noise runs up through them. One instanced draw, no per-frame allocation.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {veils} from '../../render/veil.js';

const CAP=260;

const VERT=/* glsl */`
attribute vec4 aFoot;attribute vec4 aShape;attribute vec4 aDraft;
varying vec2 vQ;varying vec4 vShape;varying vec4 vDraft;varying float vNear;
void main(){
  vShape=aShape;vDraft=aDraft;vQ=vec2(position.x*2.,position.y+.5);
  vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
  vec3 look=normalize(aFoot.xyz-cameraPosition),camUp=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  // Seen from above a flame is still a body: lean the sheet toward the eye's own upright.
  vec3 up=normalize(mix(vec3(0.,1.,0.),camUp,.62*smoothstep(.25,.95,abs(look.y))));
  float y=vQ.y;
  vec3 p=aFoot.xyz+right*(position.x*aShape.x)+up*((y-.06)*aShape.y)+vec3(aDraft.x,0.,aDraft.y)*y*y*aShape.y*.42;
  vec4 mv=viewMatrix*vec4(p,1.);
  float reach=length(mv.xyz);
  vNear=smoothstep(.25,1.2,reach/max(aShape.x,.1));
  gl_Position=projectionMatrix*mv;
  vec4 f=projectionMatrix*vec4(mv.xyz*max(.5,1.-aShape.x*.45/max(reach,.01)),1.);
  if(f.w>0.)gl_Position.z=f.z/f.w*gl_Position.w;
}`;
const FRAG=/* glsl */`
uniform sampler2D map;uniform float uTime;uniform float uDay;
varying vec2 vQ;varying vec4 vShape;varying vec4 vDraft;varying float vNear;
#include <common>
// Glowing soot: dull red through orange to a pale yellow heart.
vec3 burn(float t){
  return vec3(.46,.03,.002)*smoothstep(.02,.28,t)+vec3(.66,.2,.012)*smoothstep(.15,.6,t)+vec3(.42,.36,.06)*smoothstep(.52,1.05,t)+vec3(.3,.28,.17)*smoothstep(1.02,1.7,t);
}
void main(){
  float seed=vShape.z,k=vShape.w,y=vQ.y,x=vQ.x,tall=vShape.y/max(vShape.x,.1);
  vec2 sd=vec2(fract(seed*7.31),fract(seed*3.77));
  // Noise in metres, so a big fire has many licks and not one big lick.
  // The flow of each sheet is its own clock, run at its own pace on the CPU: a sheet that grows or shrinks changes speed
  // smoothly, never its place in the noise (time times a changing rate jumps).
  float sc=clamp(vShape.x*.42,.3,1.7),th=clamp(vShape.y*.2,.2,1.1),ph=vDraft.z;
  float n0=texture2D(map,vec2(x*.22*sc,y*.45*th)+sd-vec2(0.,ph*.34)).r-.5;
  vec2 q=vec2(x+n0*(.25+1.*y),y);
  float n1=texture2D(map,vec2(q.x*.55*sc,y*.8*th)+sd.yx-vec2(n0*.2,ph*.72)).g;
  q.x+=(n1-.5)*.34*y;
  float n2=texture2D(map,vec2(q.x*1.05*sc,y*1.25*th)+sd*1.7-vec2(n1*.2,ph*1.2)).b;
  float n3=texture2D(map,vec2(q.x*2.5*sc,y*2.6*th)+sd.yx*2.3-vec2(n2*.16,ph*1.9)).g;
  // Body: wide at the foot, drawn in and torn open toward the tips.
  float w=mix(.86,.34,smoothstep(0.,1.,y)),edge=1.-abs(q.x)/w;
  float foot=smoothstep(.0,.2,y-.12*n1-.1*x*x+.03);
  float d=edge*.95+(n1-.5)*(1.25+1.3*y)+(n3-.5)*(.3+.75*y)-y*(1.16-.34*k)+.12;
  // Filaments: bright sheets edge on, with darker gas between.
  float fil=smoothstep(.38,.95,n2)*.75+smoothstep(.45,.8,n3)*.35;
  d*=smoothstep(1.,.66,abs(x))*smoothstep(1.,.76,y);
  float t=clamp(d*1.5,0.,1.6)*foot;
  float heat=t*(.34+.72*fil)*(.8+.45*k)*(1.1-.35*y);
  vec3 c=burn(heat);
  float cover=smoothstep(.02,.5,t)*(.42+.58*smoothstep(.05,.5,heat))*vNear*min(1.,k*1.6)*vDraft.w;
  if(cover<.004)discard;
  gl_FragColor=vec4(c*mix(.95,1.3,uDay),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*cover,cover*mix(.4,.74,uDay));
}`;

export function createFlames(scene,map,{detail=1}={}) {
  const cap=Math.round(CAP*Math.min(1.3,detail)),quad=new THREE.InstancedBufferGeometry();
  quad.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
  quad.setIndex([0,1,2,0,2,3]);
  const attr=name=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);a.setUsage(THREE.DynamicDrawUsage);quad.setAttribute(name,a);return a;};
  const aFoot=attr('aFoot'),aShape=attr('aShape'),aDraft=attr('aDraft'),uTime={value:0},uDay={value:1};
  const material=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,uniforms:{map,uTime,uDay},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
  const mesh=new THREE.Mesh(quad,material);
  Object.assign(mesh,{frustumCulled:false,renderOrder:7,name:'flames'});
  quad.instanceCount=1;
  scene.add(mesh);
  veils.add(mesh);
  const fires=new Map(),order=[];
  let serial=0,turn=0;
  const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s);};
  /** The sheets of a fire over its own bed: fixed places, sizes and seeds, worked out once. */
  function make(key,f) {
    const list=[],n=Math.max(2,Math.min(11,Math.round(2+f.length*f.width*.8+Math.max(f.length,f.width)*.8)));
    const s0=++serial*11.7;
    for (let i=0;i<n;i++) {
      const u=n===1?.5:(i+.5+(hash(s0+i)-.5)*.8)/n,mid=1-Math.abs(u-.5)*1.1,v=hash(s0+i*3.1)-.5;
      const U=(u-.5)*f.length*.8,V=v*f.width*.8;
      // foot(x,z): what a sheet stands on where the bed is not level.
      list.push({u:U,v:V,up:f.foot?f.foot(f.x+f.fx*U+f.fz*V,f.z+f.fz*U-f.fx*V)-f.y:hash(s0+i*5.3)*f.height,w:.62+.5*hash(s0+i*7.7),h:(.62+.62*hash(s0+i*9.1))*(.72+.4*mid),seed:hash(s0+i*13.3)*10,phase:hash(s0+i*17.9)*100});
    }
    const e={list,k:0,want:0,seen:0,clear:1,through:1,f:{...f},size:Math.max(.5,Math.sqrt(f.length*f.width))};
    fires.set(key,e);
    return e;
  }
  return {
    /** A fire that burns this frame: {x,y,z,fx,fz,length,width,height,k}. Its bed moves only if the thing does. */
    burn(key,f) {
      let e=fires.get(key);
      if (!e || Math.abs(e.f.length-f.length)>f.length*.6+.4 || Boolean(e.f.foot)!==Boolean(f.foot)) {const old=e;e=make(key,f);if (old) {e.k=old.k;e.list.forEach((s,i)=>{const o=old.list[i % old.list.length];s.phase=o.phase;s.seed=o.seed;});}}
      Object.assign(e.f,f);
      e.want=f.k;e.seen=0;
    },
    get fires() {return fires;},
    clear() {fires.clear();},
    /** through(camera,x,y,z,near): how much of a light there is seen past the smoke that stands before it. One fire is asked each frame. */
    update(dt,camera,wind,through=null) {
      uTime.value=(uTime.value+dt)%600;
      uDay.value=1-env.uNight.value;
      const c=camera.position;
      order.length=0;
      for (const [key,e] of fires) {
        e.seen+=dt;
        e.k+=((e.seen>.25?0:e.want)-e.k)*Math.min(1,dt*2.2);
        if (e.seen>3 && e.k<.015) {fires.delete(key);continue;}
        if (e.k>.015) {e.d=Math.hypot(e.f.x-c.x,e.f.y-c.y,e.f.z-c.z);order.push(e);}
      }
      // Sheets go to the nearest fires first, each as many as its distance asks, so that one fire more far away never
      // takes sheets from one close by; then far fires are drawn first, so near ones cover them.
      if (through && order.length) {const e=order[turn=(turn+1)%order.length];e.clear=through(camera,e.f.x,e.f.y+.6,e.f.z,e.size+1.2);}
      order.sort((p,q)=>p.d-q.d);
      let left=cap;
      for (const e of order) {const far=Math.min(1,Math.max(0,(e.d-60)/160));e.m=Math.max(0,Math.min(left,Math.max(2,Math.round(e.list.length*(1-.65*far)))));left-=e.m;}
      order.reverse();
      let n=0;
      for (const e of order) {
        e.through+=(e.clear-e.through)*Math.min(1,dt*5);
        const f=e.f,far=Math.min(1,Math.max(0,(e.d-60)/160)),m=e.m,grow=1+far*.5+(1-m/e.list.length)*.35,tall=f.tall ?? 1;
        for (const s of e.list) s.phase=(s.phase+dt*.62/Math.sqrt(Math.max(.35,(.45+e.size*.72)*s.h*(.35+.75*e.k)*tall)))%100;
        for (let i=0;i<m && n<cap;i++) {
          const s=e.list[i],o=n*4,size=(.7+e.size*.62)*grow*(.5+.5*e.k);
          aFoot.array[o]=f.x+(f.fx ?? 0)*s.u+(f.fz ?? 1)*s.v;aFoot.array[o+1]=f.y+s.up;aFoot.array[o+2]=f.z+(f.fz ?? 1)*s.u-(f.fx ?? 0)*s.v;
          aShape.array[o]=Math.max(.35,size*s.w*1.15);aShape.array[o+1]=Math.max(.4,(.45+e.size*.72)*grow*s.h*(.35+.75*e.k)*tall);aShape.array[o+2]=s.seed;aShape.array[o+3]=e.k;
          aDraft.array[o]=wind.x*.13+(f.vx ?? 0)*-.12;aDraft.array[o+1]=wind.z*.13+(f.vz ?? 0)*-.12;aDraft.array[o+2]=s.phase;aDraft.array[o+3]=e.through;
          n++;
        }
      }
      quad.instanceCount=n;mesh.visible=n>0;
      if (n) for (const a of [aFoot,aShape,aDraft]) {a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;}
    },
    dispose() {veils.delete(mesh);scene.remove(mesh);quad.dispose();material.dispose();},
  };
}
