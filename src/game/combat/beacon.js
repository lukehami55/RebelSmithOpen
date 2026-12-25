// The strike marker: an amber ring draped on the ground with ticks, brackets and a thin column.
import * as THREE from 'three';
import {ADD_LIGHT} from '../../render/add-light.js';

export function createBeacon(scene,world,radius) {
  const SEG=96,rings=[[.985,1.0],[.93,.965],[.5,.512],[.16,.19]],parts=rings.length;
  const pos=new Float32Array(parts*(SEG+1)*2*3),info=new Float32Array(parts*(SEG+1)*2*2),index=[];
  let v=0;
  rings.forEach((r,k)=>{
    for (let i=0;i<=SEG;i++) for (let e=0;e<2;e++) {info[v*2]=i/SEG;info[v*2+1]=k;if (i<SEG && e===0) index.push(v,v+1,v+2,v+1,v+3,v+2);v++;}
    void r;
  });
  const g=new THREE.BufferGeometry(),attr=new THREE.BufferAttribute(pos,3);
  attr.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',attr);g.setAttribute('aInfo',new THREE.BufferAttribute(info,2));g.setIndex(index);
  const uniforms={uTime:{value:0},uShow:{value:0},uLock:{value:0}};
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,...ADD_LIGHT,uniforms,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,
    vertexShader:'attribute vec2 aInfo;varying vec2 vI;void main(){vI=aInfo;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float uTime,uShow,uLock;varying vec2 vI;
    void main(){
      float a=1.,k=vI.y,u=vI.x;
      if(k>.5&&k<1.5){float t=fract(u*72.);a=step(t,fract(u*6.)<.09?.8:.16);}
      else if(k>1.5&&k<2.5)a=step(fract(u*24.+uTime*.25),.55)*.8;
      else if(k>2.5)a=step(.25,abs(fract(u*4.)-.5)*2.)*1.2;
      vec3 c=mix(vec3(1.,.55,.1),vec3(1.,.16,.06),uLock);
      float pulse=.8+.2*sin(uTime*5.);
      gl_FragColor=vec4(c*1.5,a*uShow*pulse);
      #include <colorspace_fragment>
    }`});
  const ring=new THREE.Mesh(g,material);
  ring.frustumCulled=false;ring.renderOrder=9;
  const column=new THREE.Mesh(new THREE.CylinderGeometry(.09,.5,60,10,1,true).translate(0,30,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,...ADD_LIGHT,uniforms,
    vertexShader:'varying float vY;void main(){vY=position.y/60.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float uTime,uShow,uLock;varying float vY;void main(){float a=pow(max(0.,1.-vY),2.)*(.35+.2*sin(vY*60.-uTime*9.));gl_FragColor=vec4(mix(vec3(1.,.6,.15),vec3(1.,.2,.1),uLock)*1.4,a*uShow);
    #include <colorspace_fragment>
    }`}));
  column.frustumCulled=false;column.renderOrder=9;
  const group=new THREE.Group();
  group.add(ring,column);group.visible=false;group.name='Strike beacon';
  scene.add(group);
  let show=0;
  return {
    update(dt,time,target,locked) {
      show+=((target?1:0)-show)*(1-Math.exp(-9*dt));
      uniforms.uShow.value=show;uniforms.uTime.value=time%600;uniforms.uLock.value=locked?1:0;
      group.visible=show>.01;
      if (!group.visible || !target) return;
      let o=0,y=target.y;
      const centre=world.groundAt(target.x,target.z,target.y+2);
      if (centre) y=centre.y;
      for (const [r0,r1] of rings) for (let i=0;i<=SEG;i++) {
        const a=i/SEG*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
        const h=world.groundAt(target.x+c*radius*r1,target.z+s*radius*r1,y+3);
        for (const r of [r0,r1]) {pos[o++]=target.x+c*radius*r;pos[o++]=(h?h.y:y)+.12;pos[o++]=target.z+s*radius*r;}
      }
      attr.needsUpdate=true;
      column.position.set(target.x,y,target.z);
    },
    get shown() {return show;},
    reset() {show=0;group.visible=false;},
    dispose() {scene.remove(group);g.dispose();material.dispose();column.geometry.dispose();column.material.dispose();},
  };
}
