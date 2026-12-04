// Three shadow cascades around the viewer. Each box snaps to whole texels in
// light space and keeps a fixed size, so shadow edges never swim. The two outer
// maps are redrawn only when their box steps, with identical texels.
import * as THREE from 'three';
import {setCascades,turned} from './cascades.js';

const LEVELS={
  low:[[34,1024],[130,1024],[420,1024]],
  balanced:[[38,2048],[150,2048],[520,2048]],
  high:[[42,4096],[170,4096],[640,4096]],
};

export function createSun(scene,direction,quality='balanced',color=[1,.95,.86],intensity=3.4) {
  const levels=LEVELS[quality] ?? LEVELS.balanced;
  direction=direction.clone();
  const right=new THREE.Vector3(),top=new THREE.Vector3();
  const aim=()=>{
    right.crossVectors(Math.abs(direction.y)>.99?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0),direction).normalize();
    top.crossVectors(direction,right).normalize();
  };
  aim();
  const cascades=levels.map(([half,size],i)=>{
    const light=new THREE.DirectionalLight(new THREE.Color(...color),i===0?intensity:1e-6);
    light.castShadow=true;
    light.shadow.mapSize.set(size,size);
    const cam=light.shadow.camera;
    cam.left=cam.bottom=-half;cam.right=cam.top=half;
    // Toward the sun the map reaches far, for tall casters under a low sun; away from it only one box deep: what lies beyond
    // casts nothing on the box (a low winter sun would draw a whole town into the nearest map), and what is seen there is the next map's.
    cam.near=1;cam.far=Math.min(half*2+900,half*3+450);
    light.shadow.bias=-.00004-.00012*i;
    light.shadow.normalBias=half*2/size*1.35;
    light.shadow.autoUpdate=false;
    light.shadow.needsUpdate=true;
    scene.add(light,light.target);
    return {light,half,size,texel:half*2/size,x:NaN,y:NaN,w:NaN,again:0,behind:cam.far-half-450};
  });
  setCascades(cascades,right,top,direction);
  const p=new THREE.Vector3();
  return {
    cascades,direction,
    /** A new hour: aim, colour and strength. */
    set(next,colour,strength) {
      direction.copy(next);
      aim();
      for (const [i,c] of cascades.entries()) {
        c.light.color.copy(colour);
        if (i===0) c.light.intensity=strength;
        c.x=c.y=c.w=NaN;
      }
      turned();
    },
    /** Focus is the player; casters changed forces a redraw of every map. */
    update(focus,forward,dirty=false) {
      cascades.forEach((c,i)=>{
        // Lean the box ahead of the viewer, where shadows are seen.
        p.copy(focus).addScaledVector(forward,c.half*(i===0?.45:.4));
        const step=c.texel*(i===0?1:i===1?8:32);
        const x=Math.round(p.dot(right)/step)*step,y=Math.round(p.dot(top)/step)*step,w=Math.round(p.dot(direction)/24)*24;
        const moved=x!==c.x || y!==c.y || w!==c.w;
        // After a leap the casters are sorted anew over the next frames: those maps are drawn again when they have been.
        if (!(Math.hypot(x-c.x,y-c.y)<step*1.6)) c.again=3;
        if (!moved && !dirty && i>0 && !c.again) return;
        if (c.again) c.again--;
        Object.assign(c,{x,y,w});
        c.light.target.position.set(0,0,0).addScaledVector(right,x).addScaledVector(top,y).addScaledVector(direction,w);
        c.light.position.copy(c.light.target.position).addScaledVector(direction,c.half+450);
        c.light.target.updateMatrixWorld();
        c.light.updateMatrixWorld();
        c.light.shadow.needsUpdate=true;
      });
    },
    dispose() {for (const {light} of cascades) {scene.remove(light,light.target);light.dispose();}},
  };
}
