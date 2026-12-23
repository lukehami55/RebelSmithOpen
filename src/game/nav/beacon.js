// A tall soft column over the marked place. Seen faintly through hills, trees and houses, plainly where
// nothing is in the way, never thinner than a few pixels, and gone as one comes up to it.
import * as THREE from 'three';
import {clamp,damp,smoothstep} from '../core/math.js';

const FAR=3400,TALL=460,DEEP=60,PIXELS=14;
const VERTEX=/* glsl */`
uniform vec3 uBase;uniform float uWide,uTall;varying vec2 vAt;
void main(){
  vec2 to=normalize(cameraPosition.xz-uBase.xz+1e-4);
  vec3 p=uBase+vec3(-to.y,0.,to.x)*position.x*uWide+vec3(0.,(position.y*(uTall+${DEEP}.)-${DEEP}.),0.);
  vAt=vec2(position.x*2.,(p.y-uBase.y)/uTall);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const FRAGMENT=/* glsl */`
uniform float uShow,uTime,uThrough;varying vec2 vAt;
void main(){
  float u=abs(vAt.x),core=1.-smoothstep(.14,.46,u),edge=1.-smoothstep(.2,1.,u),up=max(vAt.y,0.);
  // A dark sleeve keeps the light readable against a bright sky; the light itself carries it at night.
  vec3 c=mix(vec3(.004,.016,.002),vec3(.3,1.,.02),smoothstep(0.,.55,core));
  float a=max(core*.95,edge*edge*.5)*smoothstep(-.012,.004,vAt.y)*(1.-smoothstep(.3,1.,up))*(.93+.07*sin(up*34.-uTime*1.6));
  gl_FragColor=vec4(c,a*uShow*uThrough);
  #include <colorspace_fragment>
}`;
export function createBeacon(scene,world) {
  const base=new THREE.Vector3(),u={uBase:{value:base},uWide:{value:4},uTall:{value:TALL},uShow:{value:0},uTime:{value:0}};
  const make=(through,order,depthTest)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1).translate(0,.5,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest,fog:false,toneMapped:false,side:THREE.DoubleSide,
      uniforms:{...u,uThrough:{value:through}},vertexShader:VERTEX,fragmentShader:FRAGMENT}));
    m.frustumCulled=false;m.renderOrder=order;
    return m;
  };
  const ring=new THREE.Mesh(new THREE.CylinderGeometry(5,5,1,40,1,true).translate(0,.5,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false,side:THREE.DoubleSide,
    uniforms:{uShow:{value:0},uBase:{value:new THREE.Vector3()}},
    vertexShader:'uniform vec3 uBase;varying float vUp;void main(){vUp=position.y;vec3 p=uBase+vec3(position.x,position.y*4.4-1.8,position.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:'uniform float uShow;varying float vUp;void main(){float a=pow(max(0.,1.-vUp),1.7);gl_FragColor=vec4(vec3(.3,1.,.02),a*.6*uShow);\n#include <colorspace_fragment>\n}'}));
  ring.frustumCulled=false;ring.renderOrder=8;
  const group=new THREE.Group();
  group.name='Waypoint';group.visible=false;
  group.add(make(.2,7,false),make(1,8,true),ring);
  scene.add(group);
  let shown=0,m=null,checkAt=0;
  return {
    group,
    update(dt,camera,mark,focus,time) {
      const live=mark && !mark.hidden;
      if (mark) m=mark; // a cleared mark fades where it stood
      shown=damp(shown,live?1:0,live?3.2:4.5,dt);
      if (!m || !live && shown<.012) {group.visible=false;if (!mark) m=null;return;}
      if ((checkAt-=dt)<=0 || m.y===null) {
        checkAt=.4;
        const g=world.groundAt(m.x,m.z);
        if (g) {m.want=g.y;if (!m.sure) {m.y=g.y;if (m.trust===undefined) m.trust=1;}m.sure=true;} else if (m.y===null) {m.y=focus.y-1;m.sure=false;m.trust=0;}
      }
      const sure=m.sure;
      if (sure) m.y=damp(m.y,m.want,2,dt);
      const y=m.y;
      const e=camera.position,dx=m.x-e.x,dz=m.z-e.z,d=Math.hypot(dx,dz) || 1,k=Math.min(1,FAR/d);
      base.set(e.x+dx*k,e.y+(y-e.y)*k,e.z+dz*k);
      // Beyond the reach of the ground's own data the foot rests on the horizon.
      m.trust=damp(m.trust ?? 0,sure?1:0,1.5,dt);
      if (m.trust<.999) base.y+=(e.y-Math.max(2,e.y-focus.y+1.5)*k-base.y)*(1-m.trust);
      const pixel=2*Math.tan(camera.fov*Math.PI/360)/innerHeight*d*k;
      u.uWide.value=Math.max(3.2,pixel*PIXELS*2);
      // Far off it keeps its height on the screen, so it stands over any skyline.
      u.uTall.value=Math.max(TALL*(.45+.55*smoothstep(60,900,d)),d*k*.34);
      u.uTime.value=time;
      u.uShow.value=shown*clamp(.0+smoothstep(9,62,Math.hypot(d,Math.max(0,e.y-y-40))),0,1);
      ring.material.uniforms.uBase.value.set(m.x,y,m.z);
      ring.material.uniforms.uShow.value=sure?shown*(1-smoothstep(120,260,d))*(.25+.75*smoothstep(4,13,d)):0;
      ring.visible=ring.material.uniforms.uShow.value>.01;
      group.visible=true;
    },
    dispose() {scene.remove(group);group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});},
  };
}
