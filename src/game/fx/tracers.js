// Tracers: short-lived streaks along a shot, instanced.
import * as THREE from 'three';
import {ADD_LIGHT} from '../../render/add-light.js';

const COUNT=28;
export function createTracers(scene) {
  const geometry=new THREE.PlaneGeometry(1,1),material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,...ADD_LIGHT,side:THREE.DoubleSide,
    vertexShader:'varying vec2 vQ;void main(){vQ=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vQ;void main(){float a=pow(max(0.,1.-abs(vQ.y)),1.5)*smoothstep(-1.,.75,vQ.x)*smoothstep(1.,.86,vQ.x);gl_FragColor=vec4(vec3(3.2,2.2,1.)*a,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const mesh=new THREE.InstancedMesh(geometry,material,COUNT),list=Array.from({length:COUNT},()=>({t:1,life:0,length:1,a:new THREE.Vector3(),b:new THREE.Vector3()}));
  Object.assign(mesh,{frustumCulled:false,count:0,visible:false,renderOrder:8,name:'tracers'});
  scene.add(mesh);
  let head=0;
  const a=new THREE.Vector3(),b=new THREE.Vector3(),m=new THREE.Vector3(),x=new THREE.Vector3(),y=new THREE.Vector3(),z=new THREE.Vector3(),m4=new THREE.Matrix4();
  return {
    add(ax,ay,az,bx,by,bz) {
      const t=list[head];
      head=(head+1)%COUNT;
      t.a.set(ax,ay,az);t.b.set(bx,by,bz);t.t=0;t.length=t.a.distanceTo(t.b);t.life=Math.max(.035,t.length/520);
    },
    update(dt,camera) {
      let n=0;
      for (const t of list) {
        t.t+=dt;
        if (t.t>=t.life) continue;
        const u=t.t/t.life,v=Math.min(1,u+Math.min(.5,11/Math.max(1,t.length)));
        a.lerpVectors(t.a,t.b,u);b.lerpVectors(t.a,t.b,v);
        m.addVectors(a,b).multiplyScalar(.5);
        x.subVectors(b,a);
        const length=x.length();
        x.normalize();z.copy(camera.position).sub(m).normalize();y.crossVectors(z,x).normalize();z.crossVectors(x,y);
        m4.makeBasis(x.multiplyScalar(length),y.multiplyScalar(.035+m.distanceTo(camera.position)*.0009),z).setPosition(m);
        mesh.setMatrixAt(n++,m4);
      }
      mesh.count=n;mesh.visible=n>0;
      if (n) mesh.instanceMatrix.needsUpdate=true;
    },
    dispose() {scene.remove(mesh);geometry.dispose();material.dispose();mesh.dispose();},
  };
}
