import * as THREE from 'three';
import {wheelsOf} from './bodies.js';
import {smoothstep} from '../core/math.js';

// Each row holds the entire footprint of one family. The local +z nose lies
// at v=0 after rotating a PlaneGeometry through -pi/2 around X.
export function contactTexture(specs) {
  const w=64,h=128,data=new Uint8Array(w*h*specs.length*4);
  specs.forEach((spec,row)=>{
    const length=spec.front-spec.end,centre=(spec.front+spec.end)/2,axles=wheelsOf(spec);
    for (let j=0;j<h;j++) for (let k=0;k<w;k++) {
      const u=Math.abs((k+.5)/w-.5)*1.5,v=(.5-(j+.5)/h)*1.16;
      const x=u*spec.width,z=centre+v*length;
      const edge=Math.hypot(Math.max(0,u-.32)/.42,Math.max(0,Math.abs(v)-.37)/.2);
      let shade=(1-smoothstep(0,1,edge))*(spec.trailer?.36:.68);
      for (const [track,r,axle,twin] of axles) {
        const side=twin?Math.abs(x-track+r*.32)/.97:Math.abs(x-track)/.64;
        const d=(side*side+(z-axle)**2)/(r*r);
        shade=Math.max(shade,.97*(1-smoothstep(.04,1.25,d)));
      }
      data[((row*h+j)*w+k)*4+3]=Math.round(shade*255);
    }
  });
  const t=new THREE.DataTexture(data,w,h*specs.length);
  t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
  return t;
}
