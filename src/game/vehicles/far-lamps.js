// Lamps of vehicles too far for their own glass to show: one point of light each, never smaller than a couple of
// pixels, coming in where the near bloom (fx/beams.js) goes, out to the far edge of traffic. One draw, nothing by day.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {ADD_LIGHT} from '../../render/add-light.js';

const MAX=1600;

export function createFarLamps(parent) {
  const geometry=new THREE.PlaneGeometry(1,1),look=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);
  geometry.setAttribute('aLook',look);
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,...ADD_LIGHT,uniforms:{uPx:{value:1/900},uVeil:env.uVeil},
    vertexShader:`attribute vec4 aLook;uniform float uPx;uniform vec2 uVeil;varying vec2 vQ;varying vec4 vLook;
      void main(){vQ=uv*2.-1.;vLook=aLook;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float d=-c.z;
      // Pulled toward the eye so the body's own front never hides its lamp; at least 2.4 pixels across.
      c.xyz*=1.-1.2/max(d,2.);float s=max(.32,d*2.4*uPx/projectionMatrix[1][1]);vLook.a*=max(.35,.32*.32/(s*s))*exp(-d*uVeil.y);
      c.xy+=position.xy*s*2.;gl_Position=projectionMatrix*c;}`,
    fragmentShader:`varying vec2 vQ;varying vec4 vLook;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4(vLook.rgb*vLook.a*exp(-r*3.2),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  material.uniforms.uPx.value=1/900;
  const mesh=new THREE.InstancedMesh(geometry,material,MAX);
  Object.assign(mesh,{frustumCulled:false,count:0,visible:false,renderOrder:5,name:'far lamps'});
  parent.add(mesh);
  const m=new THREE.Matrix4();
  let n=0,night=0;
  return {
    begin(camera,height) {
      n=0;night=Math.min(1,Math.max(0,(env.uNight.value-.25)/.5));
      material.uniforms.uPx.value=1/Math.max(300,height ?? 900);
      void camera;
    },
    /** A vehicle at distance d from the eye at (ex,ez). */
    push(car,d,ex,ez) {
      if (night<=0 || d<140 || n>MAX-4) return;
      const head=car.lamps[0],tail=car.lamps[0]*.35+car.lamps[1];
      if (head<.02 && tail<.05) return;
      const k=Math.min(1,(d-140)/80)*night,s=car.spec,fx=Math.sin(car.yaw),fz=Math.cos(car.yaw),c=Math.cos(car.yaw),dx=ex-car.x,dz=ez-car.z,l=Math.hypot(dx,dz) || 1,face=(dx*fx+dz*fz)/l;
      const wide=s.width*.36,[hx,hy,tx,ty]=s.glow ?? [wide,(s.light[0]+s.light[1])/2,wide,(s.tail[0]+s.tail[1])/2];
      for (let q=0;q<(s.motorcycle?1:2);q++) {
        const side=s.motorcycle?0:q?-1:1;
        if (face>.05 && head>.02) {
          m.makeTranslation(car.x+c*side*hx+fx*(s.front+.05),car.y+hy,car.z-fx*side*hx+fz*(s.front+.05));
          mesh.setMatrixAt(n,m);look.setXYZW(n,1.25,1.12,.92,k*head*(.25+face*face*1.6));n++;
        }
        if (face<-.05 && tail>.05) {
          m.makeTranslation(car.x+c*side*tx+fx*(s.end-.05),car.y+ty,car.z-fx*side*tx+fz*(s.end-.05));
          mesh.setMatrixAt(n,m);look.setXYZW(n,1.1,.02,.012,k*tail*(.3+face*face)*.9);n++;
        }
      }
    },
    end() {
      mesh.count=n;mesh.visible=n>0;
      if (n) {mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,n*16);mesh.instanceMatrix.needsUpdate=true;look.clearUpdateRanges();look.addUpdateRange(0,n*4);look.needsUpdate=true;}
    },
    dispose() {parent.remove(mesh);geometry.dispose();material.dispose();},
  };
}
