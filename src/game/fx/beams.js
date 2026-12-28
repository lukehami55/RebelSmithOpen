// Vehicle light at night: what the headlamps light (handed to render/light-field.js) and the bloom of the lamps
// themselves, one instanced draw. Nothing at all by day.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {clamp} from '../core/math.js';
import {ADD_LIGHT} from '../../render/add-light.js';

const SPOTS=260,REACH=230,COLD=[1,.95,.84],RED=[1,.025,.012];

export function createBeams(scene) {
  const look=size=>new THREE.InstancedBufferAttribute(new Float32Array(size*4),4);
  const aSpot=look(SPOTS);
  const card=new THREE.PlaneGeometry(1,1);
  card.setAttribute('aLook',aSpot);
  const spotMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,...ADD_LIGHT,uniforms:{uVeil:env.uVeil},
    vertexShader:'attribute vec4 aLook;uniform vec2 uVeil;varying vec2 vQ;varying vec4 vLook;varying float vBig;void main(){vQ=uv*2.-1.;vLook=aLook;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float s=length(instanceMatrix[0].xyz);c.xyz*=max(.2,1.-.25/max(length(c.xyz),.3));float far=length(c.xyz);vBig=1.+uVeil.x*5.;vLook.a*=exp(-far*uVeil.y*.8);c.xy+=position.xy*s*(1.+far*.012)*vBig;gl_Position=projectionMatrix*c;}',
    fragmentShader:'varying vec2 vQ;varying vec4 vLook;varying float vBig;void main(){float w=length(vQ),r=w*vBig,a=pow(max(0.,1.-r),2.6)*.7+exp(-r*r*26.)*1.3;if(vBig>1.) a+=max(0.,1.-w)*max(0.,1.-w)*(vBig-1.)*.006/(w+.05);gl_FragColor=vec4(vLook.rgb*a*vLook.a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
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
        // A towed body inherits its tractor's running-light switch. It owns the
        // rear pool at its articulated pose and has no forward emitters.
        const trailer=v.spec?.trailer,classic=v.spec?.classic,bike=v.spec?.motorcycle;
        const lamp=classic?1.24:v.lamp,lensY=v.y+lamp,back=trailer?1.02:bike?.849:lamp;
        const front=classic?v.spec.axles[0]+.667:bike?.774:v.front-.06;
        // The combined road pool starts beyond the nose. Otherwise the
        // recessed fender lamps cast their own pool across the bumper.
        const origin=classic?v.front+.08:v.front-.5;
        if (!trailer) env.beams.push({x:v.x+fx*origin,y:lensY,z:v.z+fz*origin,ux:fx,uz:fz,reach:42,rgb:COLD,k:2.1*v.head*near,high:lamp,lensY});
        if (!v.towing && v.brake>.02) env.beams.push({x:v.x+fx*v.rear,y:v.y+back,z:v.z+fz*v.rear,ux:-fx,uz:-fz,reach:6,rgb:RED,k:.85*v.brake*near,high:back,lensY:v.y+back});
        const c=Math.cos(v.yaw),sn=Math.sin(v.yaw);
        for (const side of [1,-1]) {
          if (bike && side<0) break;
          const lx=bike?0:side*(classic?.97:v.width*.36);
          if (!trailer && k<SPOTS) {const anchor=lens(v,'head',side),px=anchor?.x ?? v.x+c*lx+fx*front,pz=anchor?.z ?? v.z-sn*lx+fz*front,dx=camera.position.x-px,dz=camera.position.z-pz,l=Math.hypot(dx,dz) || 1,face=clamp((dx*fx+dz*fz)/l,0,1);
            if (face>.02) {spots.setMatrixAt(k,m.makeScale(.75,.75,.75).setPosition(px,anchor?.y ?? lensY,pz));aSpot.setXYZW(k,1.2,1.1,.9,night*v.head*near*face*(.12+face*face*1.1));k++;}}
          const tx=trailer?side*(v.width*.5-.18):lx,rear=trailer?v.rear-.012:bike?-.884:v.rear+.05;
          if (!v.towing && k<SPOTS) {const anchor=lens(v,'tail',side),px=anchor?.x ?? v.x+c*tx+fx*rear,pz=anchor?.z ?? v.z-sn*tx+fz*rear,dx=camera.position.x-px,dz=camera.position.z-pz,l=Math.hypot(dx,dz) || 1,face=clamp(-(dx*fx+dz*fz)/l,0,1);
            if (face>.02) {spots.setMatrixAt(k,m.makeScale(.42,.42,.42).setPosition(px,anchor?.y ?? v.y+back+(trailer || bike?0:.1),pz));aSpot.setXYZW(k,1,.02,.012,night*near*face*face*((anchor?0:.13)+.56*v.brake));k++;}}
        }
      }
      spots.count=k;spots.visible=k>0;
      if (k) spots.instanceMatrix.needsUpdate=aSpot.needsUpdate=true;
    },
    dispose() {scene.remove(spots);card.dispose();spotMaterial.dispose();},
  };
}
