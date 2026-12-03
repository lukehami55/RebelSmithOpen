import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGlow} from './glow.js';

test('a fire lamp never travels: it is dark before it stands anywhere else',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),glow=createGlow(scene,{light:true}),world={groundAt:()=>({y:0,nx:0,ny:1,nz:0})};
  camera.position.set(0,3,0);
  const last=glow.lamps.map(o=>({p:o.l.position.clone(),k:0}));
  for (let n=0;n<900;n++) {
    const t=n/30;
    // Six fires far apart that come, go and change rank.
    for (let i=0;i<6;i++) if (Math.sin(t*.7+i*1.9)>-.2) glow.fire('f'+i,i*22-55,0,(i%2)*30,4+i,.5+.5*Math.sin(t+i));
    if (n%70===35) glow.flash(40,1,-40,20,.5,[1,.6,.3],3);
    glow.update(1/30,camera,world);
    glow.lamps.forEach((o,i)=>{
      const moved=o.l.position.distanceTo(last[i].p);
      if (moved>1e-6) assert.ok(last[i].k<.03,`lamp ${i} moved ${moved.toFixed(2)} m while lit (${last[i].k.toFixed(3)})`);
      last[i].p.copy(o.l.position);last[i].k=o.l.intensity;
    });
  }
  assert.ok(glow.lamps.some(o=>o.l.intensity>.2),'and they do light');
  assert.equal(scene.children.filter(o=>o.isPointLight).length,glow.lamps.length,'their number never changes');
});
