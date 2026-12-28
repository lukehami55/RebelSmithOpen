import * as THREE from 'three';
import {wheelsOf} from './bodies.js';
import {clamp,smoothstep} from '../core/math.js';

// The solver samples hubs before integrating the body. Its newest contact
// therefore belongs to the start of this display interval. Project the
// interpolated hub onto that tangent, keeping full droop and bump limits.
// Only the display copy changes. No extra road queries or spring forces.
export function alignHubs(view,car,lost) {
  const {qx:x,qy:y,qz:z,qw:w}=view,{spec,attach,staticLen,free}=car;
  const up=1-2*(x*x+z*z);
  if (up<.5) return;
  for (let i=0;i<4;i++) {
    const tyre=view.wheels[i],c=spec.wheels[i];
    if (!tyre.contact || !tyre.known || lost>>i&1) continue;
    const h=attach-tyre.len;
    const dx=view.x-tyre.px+(1-2*(y*y+z*z))*c.x+2*(x*y-z*w)*h+2*(x*z+y*w)*c.z;
    const dz=view.z-tyre.pz+2*(x*z-y*w)*c.x+2*(y*z+x*w)*h+(1-2*(x*x+y*y))*c.z;
    const ay=view.y+2*(x*y+z*w)*c.x+2*(y*z-x*w)*c.z;
    // A rim sample on a curb has a synthetic normal. Don't extrapolate
    // that steep contact up into space or down through the step.
    const rise=tyre.ny>.94?clamp(-(dx*tyre.nx+dz*tyre.nz)/tyre.ny,-.045,.045):0;
    tyre.len=clamp(attach+(ay-tyre.py-spec.radius-rise)/up,staticLen-spec.travel-.12,free);
  }
}

// Each row holds the entire footprint of one family. The local +z nose lies
// at v=0 after rotating a PlaneGeometry through -pi/2 around X.
export function contactTexture(specs) {
  const w=64,h=128,data=new Uint8Array(w*h*specs.length*4);
  specs.forEach((spec,row)=>{
    const length=spec.front-spec.end,centre=(spec.front+spec.end)/2,axles=wheelsOf(spec);
    const rearInset=(spec.rearInset ?? 0)/length;
    const occlusion=spec.trailer?.36:.7-.16*clamp(((spec.clear ?? .2)-.16)/.3,0,1);
    for (let j=0;j<h;j++) for (let k=0;k<w;k++) {
      const u=Math.abs((k+.5)/w-.5)*1.5,v=(.5-(j+.5)/h)*1.16;
      const x=u*spec.width,z=centre+v*length;
      const edge=Math.hypot(Math.max(0,u-.29)/.4,Math.max(0,v-.37,-v+rearInset-.37)/.2);
      let shade=(1-smoothstep(0,1,edge))*occlusion;
      if (spec.motorcycle) shade*=.68*(1-smoothstep(.05,.34,u));
      for (const [track,r,axle,twin] of axles) {
        const side=twin?Math.abs(x-track+r*.32)/.9:Math.abs(x-track)/.55;
        const d=(side*side+(z-axle)**2)/(r*r);
        // A short, dark tread print inside a softer penumbra. Composite
        // over the underbody shade so there is no hard contour at the sill.
        const patch=1-smoothstep(.06,.64,d);
        shade+=(1-shade)*(.7*patch+.28*(1-smoothstep(.12,1.68,d)));
      }
      // Hardly any sky gets in under a car: in photographs the ground there is all but black, and it is black up to the tyres.
      data[((row*h+j)*w+k)*4+3]=Math.round((1-(1-shade)**1.75)*255);
    }
  });
  const t=new THREE.DataTexture(data,w,h*specs.length);
  t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
  return t;
}
