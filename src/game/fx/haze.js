// Heat haze for the high tier: a post effect that bends the picture above the nearest fires.
// The pass is switched off while nothing near burns.
import * as THREE from 'three';
import {Effect} from 'postprocessing';

const FIRES=4;
export function createHaze() {
  const heat=Array.from({length:FIRES},()=>new THREE.Vector4(0,0,0,0));
  const effect=new Effect('Haze',`
    uniform vec4 uHeat[${FIRES}];
    void mainUv(inout vec2 uv) {
      for (int i=0;i<${FIRES};i++) {
        if (uHeat[i].w<.001) continue;
        vec2 d=(uv-uHeat[i].xy)*vec2(aspect,1.);
        d.y*=d.y>0.?.55:1.8;
        float k=smoothstep(uHeat[i].z,uHeat[i].z*.15,length(d))*uHeat[i].w,s=1./max(uHeat[i].z,.02);
        uv+=vec2(sin(uv.y*9.*s*3.+time*7.3+uv.x*23.)+.6*sin(uv.y*17.*s*3.-time*11.+float(i)),.7*sin(uv.x*13.*s*3.+time*8.7))*k*.00042;
      }
    }`,{uniforms:new Map([['uHeat',new THREE.Uniform(heat)]])});
  const p=new THREE.Vector3(),list=[];
  return {
    effect,
    /** pass: the EffectPass that runs it. fires: [{x,y,z,radius,k}]. */
    update(pass,camera,fires) {
      list.length=0;
      for (const f of fires) {const d=camera.position.distanceTo(p.set(f.x,f.y,f.z));if (d<70) list.push([d/f.radius,f,d]);}
      list.sort((a,b)=>a[0]-b[0]);
      let on=false;
      for (let i=0;i<FIRES;i++) {
        const q=list[i];
        if (!q) {heat[i].w=0;continue;}
        const [,f,d]=q;
        p.set(f.x,f.y+f.radius*.35,f.z).project(camera);
        const seen=p.z<1 && Math.abs(p.x)<1.5 && Math.abs(p.y)<1.6;
        heat[i].set(p.x*.5+.5,p.y*.5+.5,f.radius*.55/(d*Math.tan(camera.fov*Math.PI/360)*2),seen?f.k*Math.min(1,(70-d)/20):0);
        if (heat[i].w>.01) on=true;
      }
      if (pass) pass.enabled=on;
    },
    dispose() {effect.dispose();},
  };
}
