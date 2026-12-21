// Fire the size of a house. The game's standing flames (game/fx/flames.js) are made for a bench or a tree seen on foot; from a bucket
// thirty metres off, a burning home is something else: a mass that pours out of a window, bends up the wall and tears open into soot at
// its tips, a ragged front along an eave, a roof with a bed of fire in it. One instanced draw of soft sheets, each with its own clock.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {axesOf,edgeAt} from './edges.js';
import {clamp} from '../../game/core/math.js';

const CAP=1000;
/** How a full fire stands on each kind of seat, in metres: sheets, how wide and tall one is, how far it leans out before it climbs. */
const STAND={
  window:{n:6,wide:1.25,tall:5.2,out:.55,deep:.1,spread:.5,lean:.8},
  eave:{n:9,wide:1.5,tall:3.5,out:.25,deep:1.1,spread:1.05,lean:.55},
  roof:{n:11,wide:1.9,tall:5.6,out:0,deep:2.6,spread:2.8,lean:.8},
  heap:{n:6,wide:2.1,tall:2.1,out:0,deep:2.2,spread:2.4,lean:1},
};
const VERT=/* glsl */`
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
}`;
export const BURN=/* glsl */`
// Soot glowing: from a dull red through orange to straw, brighter than the picture where it is hottest.
vec3 burn(float t){
  vec3 c=vec3(.5,.05,.002)*smoothstep(.0,.26,t);
  c+=vec3(.8,.27,.012)*smoothstep(.12,.6,t);
  c+=vec3(.5,.42,.05)*smoothstep(.5,1.15,t);
  return c+vec3(.42,.42,.18)*smoothstep(1.05,1.8,t);
}`;
const FRAG=/* glsl */`
uniform sampler2D map;uniform float uDay;
varying vec2 vQ;varying vec4 vShape;varying float vPhase;varying float vFar;
#include <common>
${BURN}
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
}`;

export function createFlames(scene,map,{detail=1}={}) {
  const cap=Math.round(CAP*Math.min(1.2,.35+.65*detail)),quad=new THREE.InstancedBufferGeometry(),rows=6,points=[],index=[];
  for (let i=0;i<=rows;i++) points.push(-.5,i/rows,0,.5,i/rows,0);
  for (let i=0;i<rows;i++) index.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2);
  quad.setAttribute('position',new THREE.Float32BufferAttribute(points,3));quad.setIndex(index);
  const attr=(name,w)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*w),w);a.setUsage(THREE.DynamicDrawUsage);quad.setAttribute(name,a);return a;};
  const aFoot=attr('aFoot',4),aShape=attr('aShape',4),aOut=attr('aOut',4),aDrift=attr('aDrift',2),uDay={value:1};
  const material=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,uniforms:{map,uDay},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
  const mesh=new THREE.Mesh(quad,material);
  Object.assign(mesh,{frustumCulled:false,renderOrder:7,name:'house flames',visible:false});
  quad.instanceCount=0;
  scene.add(mesh);
  const fires=new Map(),order=[];
  let serial=0;
  const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s);};
  /** The sheets of a seat: fixed places, sizes and seeds. */
  function make(o) {
    const q=STAND[o.kind],n=Math.max(2,Math.round(q.n*(.55+.45*Math.min(1,detail))*(o.kind==='window' || o.kind==='eave'?Math.max(.8,o.wide/1.6)**.6:1))),s0=++serial*11.7,list=[],own=o.kind==='window'?(o.breathes?.35+1.25*hash(s0*1.37)**1.6:.45+1.05*hash(s0*1.37)**1.3):.8+.4*hash(s0*1.37),bias=(hash(s0*2.3)-.5)*(o.breathes?1.1:.5); // no two windows burn alike
    const across=o.kind==='eave'?o.wide:o.kind==='window'?o.wide*q.spread*2:q.spread;
    for (let i=0;i<n;i++) {
      const u=(i+.5+(hash(s0+i)-.5)*.9)/n-.5,v=hash(s0+i*3.1)-.5,mid=1-Math.abs(u)*.9;
      // Out of a window from anywhere in its lower half; along an eave from the edge itself and the first metre of roof behind it.
      list.push({lift:o.kind==='window'?hash(s0+i*4.3)*.5*(o.open ?? 1):0,u:u*across*.82,v:o.kind==='eave'?-hash(s0+i*3.1)*(o.lip?.3:q.deep)+.15:v*q.deep,w:q.wide*(.75+.6*hash(s0+i*7.7))*(o.kind==='window'?Math.max(.9,o.wide/1.5):1),h:q.tall*own*(.5+.6*hash(s0+i*9.1))*(.6+.4*mid),seed:hash(s0+i*13.3)*10,phase:hash(s0+i*17.9)*200,beat:1.1+hash(s0+i*5.1)*2.4});
    }
    // A bed of fire on a roof keeps to its roof: what would stand past the eave is drawn in.
    if (o.kind==='roof' && o.reach) {
      const hl=Math.hypot(o.nx,o.nz),[tx,tz,dx,dz]=hl>.2?[-o.nz/hl,o.nx/hl,o.nx/hl,o.nz/hl]:[1,0,0,1],{u:U,v:V}=axesOf(o);
      for (const s of list) {
        const x=tx*s.u+dx*s.v,z=tz*s.u+dz*s.v,y=-(x*o.nx+z*o.nz)/Math.max(.35,o.ny),e=edgeAt(o.reach,x*U[0]+y*U[1]+z*U[2],x*V[0]+y*V[1]+z*V[2])/.8;
        if (e>1) {s.u/=e;s.v/=e;}
      }
    }
    // A window the fire has spread to flares and sinks on its own slow beat, so that a burning front is never a row of equal columns.
    const breath=o.breathes?{a:.21+.3*hash(s0*5.1),b:.57+.5*hash(s0*6.7),p:hash(s0*7.3)*6.28,r:hash(s0*8.9)*6.28,sway:.13+.2*hash(s0*9.7)}:null;
    return {o,q,list,own,bias,breath,k:0,want:0,knock:0,size:1,broad:1,clock:hash(s0)*50};
  }
  return {
    mesh,material,
    /** o: {kind,x,y,z,nx,ny,nz,wide}; on what this returns: want 0..1, size (how far the whole home has gone) and broad (fire either side of it), set each frame; knock 1: water has just beaten it down. */
    add(key,o) {const e=make(o);fires.set(key,e);return e;},
    remove(key) {fires.delete(key);},
    clear() {fires.clear();quad.instanceCount=0;mesh.visible=false;},
    update(dt,camera,wind) {
      uDay.value=1-env.uNight.value;
      const c=camera.position;
      order.length=0;
      for (const e of fires.values()) {
        e.clock+=dt;
        const B=e.breath,goal=B?e.want*clamp(1+1.1*(.6*Math.sin(e.clock*B.a+B.p)+.4*Math.sin(e.clock*B.b+B.r)),.06,1.35):e.want;
        e.k+=(goal-e.k)*Math.min(1,dt*(goal<e.k?(B?1.2:4.5):1.6));e.knock=Math.max(0,e.knock-dt*.75);
        if (e.k>.015) {e.d=Math.hypot(e.o.x-c.x,e.o.y-c.y,e.o.z-c.z);order.push(e);}
      }
      order.sort((a,b)=>b.d-a.d);
      let n=0,total=0;
      for (const e of order) total+=e.list.length;
      const share=Math.min(1,cap/Math.max(1,total)),gust=Math.hypot(wind.x,wind.z);
      for (const e of order) {
        const {o,q}=e,k=e.k,surge=1+.2*Math.sin(e.clock*.83+e.own*31)+.12*Math.sin(e.clock*1.9+e.own*77),lean=Math.min(1,.3/Math.max(.01,Math.hypot(wind.x,wind.z)*.062))*q.lean,m=Math.max(1,Math.floor(e.list.length*share));
        // Along the wall or over the roof: u runs across, v into the depth of the bed.
        const hl=Math.hypot(o.nx,o.nz),tx=hl>.2?-o.nz/hl:1,tz=hl>.2?o.nx/hl:0,flat=o.kind==='roof';
        for (let i=0;i<m && n<cap;i++,n++) {
          const s=e.list[i],pulse=1+.16*Math.sin(e.clock*s.beat*2.1+s.seed)+.1*Math.sin(e.clock*s.beat*5.3+s.seed*3),down=e.knock*e.knock*(3-2*e.knock),h=s.h*(.22+.86*k)*pulse*surge*e.size*(1-.82*down),w=s.w*(.5+.55*k)*(.5+.5*e.size)*e.broad*(1+.25*down);
          s.phase=(s.phase+dt*(2.6+1.15*Math.sqrt(h)*3))%10000;
          const edge=o.kind==='eave',side=flat || o.kind==='heap'?1:.4+.6*Math.abs((c.x-o.x)*o.nx+(c.z-o.z)*o.nz)/Math.max(1,Math.hypot(c.x-o.x,c.z-o.z)),x=o.x+tx*s.u+(flat?(hl>.2?o.nx/hl:0)*s.v:o.nx*(edge?s.v:.05+s.v*.3)),z=o.z+tz*s.u+(flat?(hl>.2?o.nz/hl:1)*s.v:o.nz*(edge?s.v:.05+s.v*.3));
          const y=flat?o.y-((x-o.x)*o.nx+(z-o.z)*o.nz)/Math.max(.35,o.ny)-.12:o.y+s.lift+(edge?Math.max(0,-s.v)*(o.slope ?? 0):0);
          aFoot.setXYZW(n,x,y,z,q.out*(.5+.7*k)*side);aShape.setXYZW(n,w,h,s.seed,k);aOut.setXYZW(n,flat || o.kind==='heap'?0:o.nx,0,flat || o.kind==='heap'?0:o.nz,s.phase);
          aDrift.setXY(n,wind.x*.062*lean+tx*(e.bias+(e.breath?e.breath.sway*Math.sin(e.clock*.31+e.breath.p):0))*.3+.05*Math.sin(e.clock*.9+s.seed)*gust*.3,wind.z*.062*lean+tz*(e.bias+(e.breath?e.breath.sway*Math.sin(e.clock*.31+e.breath.p):0))*.3+.05*Math.cos(e.clock*.7+s.seed)*gust*.3);
        }
      }
      quad.instanceCount=n;mesh.visible=n>0;
      if (n) for (const a of [aFoot,aShape,aOut,aDrift]) {a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}
    },
    warm(on) {mesh.visible=on;quad.instanceCount=on?1:0;},
  };
}
