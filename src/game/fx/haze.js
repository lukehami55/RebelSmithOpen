// Heat haze for the high tier: a post effect that bends the picture above the nearest fires.
// The pass is switched off while nothing near burns. The wave of a blast bends it too, for the few frames it takes to pass.
import * as THREE from 'three';
import {Effect} from 'postprocessing';

const FIRES=4;
export function createHaze() {
  const heat=Array.from({length:FIRES},()=>new THREE.Vector4(0,0,0,0));
  const wave=new THREE.Vector4(0,0,0,0),effect=new Effect('Haze',`
    uniform vec4 uHeat[${FIRES}];uniform vec4 uWave;
    void mainUv(inout vec2 uv) {
      if (uWave.w>.0) { // a front of thick air: stronger one way than another, and none of it under the ground
        vec2 d=(uv-uWave.xy)*vec2(aspect,1.);
        float l=length(d),a=atan(d.y,d.x),k=(l-uWave.z*(1.+.05*sin(a*3.+uWave.z*9.)))/(.012+uWave.z*.11);
        uv+=d/max(l,.001)*vec2(1./aspect,1.)*k*exp(-k*k)*uWave.w*(.55+.45*sin(a*5.+2.)*sin(a*2.))*smoothstep(-.1,.12,d.y/max(uWave.z,.01));
      }
      for (int i=0;i<${FIRES};i++) {
        if (uHeat[i].w<.001) continue;
        vec2 d=(uv-uHeat[i].xy)*vec2(aspect,1.);
        d.y*=d.y>0.?.55:1.8;
        float k=smoothstep(uHeat[i].z,uHeat[i].z*.15,length(d))*uHeat[i].w,s=1./max(uHeat[i].z,.02);
        uv+=vec2(sin(uv.y*9.*s*3.+time*7.3+uv.x*23.)+.6*sin(uv.y*17.*s*3.-time*11.+float(i)),.7*sin(uv.x*13.*s*3.+time*8.7))*k*.00042;
      }
    }`,{uniforms:new Map([['uHeat',new THREE.Uniform(heat)],['uWave',new THREE.Uniform(wave)]])});
  const p=new THREE.Vector3(),list=[];
  return {
    effect,
    /** pass: the EffectPass that runs it. fires: [{x,y,z,radius,k}]. blasts: [{x,y,z,size,t}], t seconds old. */
    update(pass,camera,fires,blasts=[]) {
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
      wave.w=0;
      const b=blasts.at?.(-1);
      if (b && b.t<.32) {
        const d=camera.position.distanceTo(p.set(b.x,b.y,b.z)),r=343*b.t+b.size*.5;
        p.project(camera);
        // Once it has passed the eye there is nothing left to see of it.
        if (r<d*.8 && p.z<1) {wave.set(p.x*.5+.5,p.y*.5+.5,r/(d*Math.tan(camera.fov*Math.PI/360)*2),Math.min(.011,.05*b.size/d)*(1-b.t/.32));on=true;}
      }
      if (pass) pass.enabled=on;
    },
    dispose() {effect.dispose();},
  };
}
