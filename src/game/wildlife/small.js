// Butterflies by day and fireflies at dusk. Both live on a fixed lattice in the world: what
// is near the camera is worked out from position alone, so nothing is ever spawned in view.
import * as THREE from 'three';
import {hashPoint,rng} from '../../core/rng.js';

const CELL=7,SEE=42;
const TINTS=[[.95,.5,.1],[.9,.8,.22],[.92,.9,.82],[.3,.45,.85],[.55,.2,.1]];

/** Butterflies whose home cell lies near the camera. density 0..1 thins the lattice. */
export function eachButterfly(camera,density,coverAt,visit) {
  const cx=Math.floor(camera.x/CELL),cz=Math.floor(camera.z/CELL),n=Math.ceil(SEE/CELL);
  for (let j=-n;j<=n;j++) for (let i=-n;i<=n;i++) {
    const hx=(cx+i+.5)*CELL,hz=(cz+j+.5)*CELL,d=Math.hypot(hx-camera.x,hz-camera.z);
    if (d>SEE) continue;
    const r=rng(hashPoint(hx,hz,211));
    if (r()>density*.16) continue;
    const c=coverAt(hx,hz);
    if (!c) continue;
    visit({hx,hz,a:r()*6.28,b:r()*6.28,s:.7+.6*r(),tint:TINTS[Math.floor(r()*TINTS.length)],fade:1-Math.max(0,Math.min(1,(d-SEE*.6)/(SEE*.38)))});
  }
}
/** Wandering path of one butterfly: {x,y,z,yaw,flap} above its ground. */
export function butterflyAt(f,t,out) {
  const u=t*.55*f.s,x=Math.sin(u+f.a)*1.9+Math.sin(u*2.3+f.b)*.8,z=Math.cos(u*.83+f.b)*1.9+Math.sin(u*1.9+f.a)*.8;
  const e=.05,v=(t+e)*.55*f.s,x2=Math.sin(v+f.a)*1.9+Math.sin(v*2.3+f.b)*.8,z2=Math.cos(v*.83+f.b)*1.9+Math.sin(v*1.9+f.a)*.8;
  out.x=f.hx+x;out.z=f.hz+z;out.h=.55+.3*Math.sin(u*1.3+f.b)+.12*Math.sin(t*9+f.a);
  out.yaw=Math.atan2(x2-x,z2-z);out.flap=Math.sin(t*(17+5*f.s)+f.a)*1.15;
  return out;
}

/** Points over grass that blink on their own clocks. */
export class Fireflies {
  constructor(scene,count,env) {
    this.count=count;
    this.position=new Float32Array(count*3);this.seed=new Float32Array(count*2);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(this.position,3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('seed',new THREE.BufferAttribute(this.seed,2).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0,0);
    this.uniforms={uTime:{value:0},uGlow:{value:0},uPixels:{value:700}};
    this.points=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:this.uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:`attribute vec2 seed;uniform float uTime,uGlow,uPixels;varying float vLight;
void main() {
  vec3 p=position+vec3(sin(uTime*.5+seed.x*40.),.5*sin(uTime*.7+seed.y*50.),cos(uTime*.43+seed.x*70.))*vec3(.9,.5,.9);
  vec4 v=viewMatrix*vec4(p,1.);
  float beat=fract(uTime*(.13+.1*seed.x)+seed.y*9.);
  // A slow rise and fall, then dark.
  float blink=smoothstep(0.,.09,beat)*(1.-smoothstep(.12,.3,beat));
  vLight=blink*uGlow*(1.-smoothstep(26.,40.,length(v.xyz)));
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(uPixels*.085/max(.5,-v.z),2.,26.)*step(.001,vLight);
}`,
      fragmentShader:`varying float vLight;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)+.8*exp(-d*d*40.);gl_FragColor=vec4(vec3(.75,1.,.22)*vLight*a*1.6,1.);
#include <colorspace_fragment>
}`}));
    Object.assign(this.points,{frustumCulled:false,visible:false,name:'wildlife:fireflies',renderOrder:8});
    scene.add(this.points);
    this.cell=null;
  }
  update(camera,time,glow,world,density) {
    this.uniforms.uTime.value=time%3600;
    this.uniforms.uGlow.value=glow*Math.min(1,density*1.4);
    this.points.visible=glow>.01 && density>.02;
    if (!this.points.visible) return;
    const key=`${Math.floor(camera.x/4)},${Math.floor(camera.z/4)}`;
    if (key===this.cell) return;
    this.cell=key;
    const S=2.6,n=Math.ceil(40/S),cx=Math.floor(camera.x/S),cz=Math.floor(camera.z/S);
    let k=0;
    for (let j=-n;j<=n && k<this.count;j++) for (let i=-n;i<=n && k<this.count;i++) {
      const hx=(cx+i+.5)*S,hz=(cz+j+.5)*S,d=Math.hypot(hx-camera.x,hz-camera.z),h=hashPoint(hx,hz,223)/4294967296;
      if (d>40 || h>.2) continue;
      const g=world.groundAt(hx,hz);
      if (!g || g.surface!=='ground') continue;
      const r=rng(hashPoint(hx,hz,227));
      this.position.set([hx,g.y+.4+1.5*r()*r(),hz],k*3);
      this.seed.set([r(),r()],k*2);
      k++;
    }
    const g=this.points.geometry;
    g.attributes.position.needsUpdate=g.attributes.seed.needsUpdate=true;
    g.setDrawRange(0,k);
  }
  dispose() {this.points.geometry.dispose();this.points.material.dispose();this.points.removeFromParent();}
}
