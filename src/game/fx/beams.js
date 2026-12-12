// Vehicle light at night: what the headlamps light (handed to render/light-field.js) and the bloom of the lamps
// themselves, one instanced draw. Nothing at all by day.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {clamp} from '../core/math.js';

const SPOTS=260,REACH=230,COLD=[1,.95,.84],RED=[1,.025,.012];

export function createBeams(scene) {
  const look=size=>new THREE.InstancedBufferAttribute(new Float32Array(size*4),4);
  const aSpot=look(SPOTS);
  const card=new THREE.PlaneGeometry(1,1);
  card.setAttribute('aLook',aSpot);
  const spotMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute vec4 aLook;varying vec2 vQ;varying vec4 vLook;void main(){vQ=uv*2.-1.;vLook=aLook;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float s=length(instanceMatrix[0].xyz);c.xyz*=max(.2,1.-.25/max(length(c.xyz),.3));c.xy+=position.xy*s*(1.+length(c.xyz)*.012);gl_Position=projectionMatrix*c;}',
    fragmentShader:'varying vec2 vQ;varying vec4 vLook;void main(){float r=length(vQ),a=pow(max(0.,1.-r),2.6)*.7+exp(-r*r*26.)*1.3;gl_FragColor=vec4(vLook.rgb*a*vLook.a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const spots=new THREE.InstancedMesh(card,spotMaterial,SPOTS);
  Object.assign(spots,{frustumCulled:false,count:0,visible:false,renderOrder:5,name:'lamp bloom'});
  scene.add(spots);
  const m=new THREE.Matrix4(),point=new THREE.Vector3();
  function lens(v,key,side) {
    const local=v.model?.lenses?.[key]?.[side>0?1:0];
    return local && point.copy(local).applyQuaternion(v.model.group.quaternion).add(v.model.group.position);
  }
  return {
    /** vehicles: [{x,y,z,yaw,front,rear,width,head 0..1,brake 0..1,lamp height}] */
    update(vehicles,camera,world) {
      const night=clamp((env.uNight.value-.25)/.5,0,1);
      env.beams.length=0;
      if (night<=0) {spots.visible=false;return;}
      let k=0;
      for (const v of vehicles) {
        const d=Math.hypot(v.x-camera.position.x,v.z-camera.position.z);
        if (d>REACH || !(v.head>.02)) continue;
        const near=clamp((REACH-d)/60,0,1),fx=Math.sin(v.yaw),fz=Math.cos(v.yaw);
        // Use the lens for the vertical cutoff as well as the obstruction rays.
        // Raising the source to roof height floods the back of the next car.
        const lensY=v.y+v.lamp;
        env.beams.push({x:v.x+fx*(v.front-.5),y:lensY,z:v.z+fz*(v.front-.5),ux:fx,uz:fz,reach:42,rgb:COLD,k:1.7*v.head*near,high:v.lamp,lensY});
        if (v.brake>.02) env.beams.push({x:v.x+fx*v.rear,y:lensY,z:v.z+fz*v.rear,ux:-fx,uz:-fz,reach:6,rgb:RED,k:.85*v.brake*near,high:v.lamp,lensY});
        const c=Math.cos(v.yaw),sn=Math.sin(v.yaw);
        for (const side of [1,-1]) {
          const lx=side*v.width*.36;
          if (k<SPOTS) {const anchor=lens(v,'head',side),px=anchor?.x ?? v.x+c*lx+fx*(v.front-.06),pz=anchor?.z ?? v.z-sn*lx+fz*(v.front-.06),dx=camera.position.x-px,dz=camera.position.z-pz,l=Math.hypot(dx,dz) || 1,face=clamp((dx*fx+dz*fz)/l,0,1);
            if (face>.02) {spots.setMatrixAt(k,m.makeScale(.75,.75,.75).setPosition(px,anchor?.y ?? v.y+v.lamp,pz));aSpot.setXYZW(k,1.2,1.1,.9,night*v.head*near*(.12+face*face*face*1.1));k++;}}
          if (k<SPOTS) {const anchor=lens(v,'tail',side),px=anchor?.x ?? v.x+c*lx+fx*(v.rear+.05),pz=anchor?.z ?? v.z-sn*lx+fz*(v.rear+.05),dx=camera.position.x-px,dz=camera.position.z-pz,l=Math.hypot(dx,dz) || 1,face=clamp(-(dx*fx+dz*fz)/l,0,1);
            if (face>.02) {spots.setMatrixAt(k,m.makeScale(.42,.42,.42).setPosition(px,anchor?.y ?? v.y+v.lamp+.1,pz));aSpot.setXYZW(k,1,.02,.012,night*near*face*face*((anchor?0:.13)+.56*v.brake));k++;}}
        }
      }
      spots.count=k;spots.visible=k>0;
      if (k) spots.instanceMatrix.needsUpdate=aSpot.needsUpdate=true;
    },
    dispose() {scene.remove(spots);card.dispose();spotMaterial.dispose();},
  };
}
