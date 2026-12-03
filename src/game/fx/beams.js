// Vehicle light at night: pools the headlamps throw on the road and the bloom of the lamps
// themselves. Two instanced draws, nothing at all by day.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {clamp} from '../core/math.js';

const BEAMS=56,SPOTS=260,REACH=230;

export function createBeams(scene) {
  const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const look=size=>new THREE.InstancedBufferAttribute(new Float32Array(size*4),4);
  const aBeam=look(BEAMS),aSpot=look(SPOTS);
  plane.setAttribute('aLook',aBeam);
  const beamMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-6,
    vertexShader:`attribute vec4 aLook;varying vec2 vQ;varying vec4 vLook;void main(){vQ=vec2(uv.x*2.-1.,1.-uv.y);vLook=aLook;
      vec4 mv=viewMatrix*instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
      // Depth a little nearer, so a flat card lights ground that is not quite flat.
      vec4 f=projectionMatrix*vec4(mv.xyz*max(.5,1.-.55/max(length(mv.xyz),.5)),1.);if(f.w>0.)gl_Position.z=f.z/f.w*gl_Position.w;}`,
    // Two overlapping lobes, brightest a few metres out, with the dipped cut-off.
    fragmentShader:`varying vec2 vQ;varying vec4 vLook;void main(){
      float d=vQ.y,a=0.;
      for(int k=0;k<2;k++){float s=k==0?-.16:.16,w=.1+d*.5;a+=exp(-pow((vQ.x-s*(1.-d*.4))/w,2.));}
      a*=smoothstep(.0,.16,d)*pow(1.-d,1.5)*smoothstep(1.,.8,abs(vQ.x));
      gl_FragColor=vec4(vLook.rgb*a*vLook.a,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const beams=new THREE.InstancedMesh(plane,beamMaterial,BEAMS);
  const card=new THREE.PlaneGeometry(1,1);
  card.setAttribute('aLook',aSpot);
  const spotMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute vec4 aLook;varying vec2 vQ;varying vec4 vLook;void main(){vQ=uv*2.-1.;vLook=aLook;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float s=length(instanceMatrix[0].xyz);c.xyz*=max(.2,1.-.25/max(length(c.xyz),.3));c.xy+=position.xy*s*(1.+length(c.xyz)*.012);gl_Position=projectionMatrix*c;}',
    fragmentShader:'varying vec2 vQ;varying vec4 vLook;void main(){float r=length(vQ),a=pow(max(0.,1.-r),2.6)*.7+exp(-r*r*26.)*1.3;gl_FragColor=vec4(vLook.rgb*a*vLook.a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const spots=new THREE.InstancedMesh(card,spotMaterial,SPOTS);
  for (const m of [beams,spots]) {Object.assign(m,{frustumCulled:false,count:0,visible:false,renderOrder:5});scene.add(m);}
  beams.name='headlight pools';spots.name='lamp bloom';
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),n=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),yaw=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3();
  return {
    /** vehicles: [{x,y,z,yaw,front,rear,width,head 0..1,brake 0..1,lamp height}] */
    update(vehicles,camera,world) {
      const night=clamp((env.uNight.value-.25)/.5,0,1);
      if (night<=0) {beams.visible=spots.visible=false;return;}
      let b=0,k=0;
      for (const v of vehicles) {
        const d=Math.hypot(v.x-camera.position.x,v.z-camera.position.z);
        if (d>REACH || !(v.head>.02)) continue;
        const near=clamp((REACH-d)/60,0,1),fx=Math.sin(v.yaw),fz=Math.cos(v.yaw),length=24,x=v.x+fx*(v.front+length/2-.4),z=v.z+fz*(v.front+length/2-.4);
        if (b<BEAMS && d<170) {
          const g0=world.groundAt(v.x+fx*(v.front+2),v.z+fz*(v.front+2),v.y+1),g1=world.groundAt(v.x+fx*(v.front+14),v.z+fz*(v.front+14),v.y+3);
          if (g0 && g1) {
            const pitch=-Math.atan2(g1.y-g0.y,12);
            q.setFromAxisAngle(n.set(1,0,0),pitch);
            yaw.setFromAxisAngle(UP,v.yaw).multiply(q);
            // The card lies from the bumper forward; uv.y=1 is its near edge.
            m.compose(p.set(x,g0.y+(g1.y-g0.y)/12*(length/2-2)+.07,z),yaw.multiply(q.setFromAxisAngle(UP,Math.PI)),s.set(13,1,length));
            beams.setMatrixAt(b,m);
            aBeam.setXYZW(b,.15,.14,.118,night*v.head*near*Math.min(1,(170-d)/40));b++;
          }
        }
        const c=Math.cos(v.yaw),sn=Math.sin(v.yaw);
        for (const side of [1,-1]) {
          const lx=side*v.width*.36;
          if (k<SPOTS) {const px=v.x+c*lx+fx*(v.front-.06),pz=v.z-sn*lx+fz*(v.front-.06),dx=camera.position.x-px,dz=camera.position.z-pz,l=Math.hypot(dx,dz) || 1,face=clamp((dx*fx+dz*fz)/l,0,1);
            if (face>.02) {spots.setMatrixAt(k,m.makeScale(.75,.75,.75).setPosition(px,v.y+v.lamp,pz));aSpot.setXYZW(k,1.2,1.1,.9,night*v.head*near*(.12+face*face*face*1.1));k++;}}
          if (k<SPOTS) {const px=v.x+c*lx+fx*(v.rear+.05),pz=v.z-sn*lx+fz*(v.rear+.05),dx=camera.position.x-px,dz=camera.position.z-pz,l=Math.hypot(dx,dz) || 1,face=clamp(-(dx*fx+dz*fz)/l,0,1);
            if (face>.02) {spots.setMatrixAt(k,m.makeScale(.42,.42,.42).setPosition(px,v.y+v.lamp+.1,pz));aSpot.setXYZW(k,1,.02,.012,night*near*face*(.2+.75*v.brake));k++;}}
        }
      }
      beams.count=b;spots.count=k;beams.visible=b>0;spots.visible=k>0;
      if (b) beams.instanceMatrix.needsUpdate=aBeam.needsUpdate=true;
      if (k) spots.instanceMatrix.needsUpdate=aSpot.needsUpdate=true;
    },
    dispose() {scene.remove(beams,spots);plane.dispose();card.dispose();beamMaterial.dispose();spotMaterial.dispose();},
  };
}
