// What is to be protected, seen from the air while the player chooses: its walls edged with light, the roof's edge brightest.
import * as THREE from 'three';

export function createOutline(scene) {
  const uniforms={uTime:{value:0},uShow:{value:0}},material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:'attribute vec2 rise;varying vec2 vR;void main(){vR=rise;vec4 p=modelViewMatrix*vec4(position,1.);p.xyz*=max(.9,1.-1.4/max(length(p.xyz),1.));gl_Position=projectionMatrix*p;}',
    fragmentShader:`varying vec2 vR;uniform float uTime,uShow;
    void main(){float top=vR.y-vR.x,rim=smoothstep(1.1,.0,top)+.6*smoothstep(.8,.0,vR.x),fall=.13*exp(-top*.09);
      gl_FragColor=vec4(vec3(.42,1.,.04)*(rim*.95+fall)*(.86+.14*sin(uTime*2.2))*uShow,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}),mesh=new THREE.Mesh(new THREE.BufferGeometry(),material);
  Object.assign(mesh,{name:'what is protected',frustumCulled:false,renderOrder:4,visible:false});
  mesh.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));mesh.geometry.setAttribute('rise',new THREE.BufferAttribute(new Float32Array(6),2));
  scene.add(mesh);
  return {
    /** list: [{ring,base,height}]. */
    set(list) {
      const P=[],Q=[];
      for (const {ring,base,height} of list) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const [ax,az]=ring[j],[bx,bz]=ring[i];
        // A court is joined to the outside by a cut there and back: no wall stands there.
        if (ring.some(([x,z],k)=>{const [u,v]=ring[(k+1)%ring.length];return Math.hypot(x-bx,z-bz)<.05 && Math.hypot(u-ax,v-az)<.05;})) continue;
        const y1=base+height+.4,h=y1-base;
        for (const [x,z,y,r] of [[ax,az,base,0],[bx,bz,base,0],[ax,az,y1,h],[ax,az,y1,h],[bx,bz,base,0],[bx,bz,y1,h]]) {P.push(x,y,z);Q.push(r,h);}
      }
      mesh.geometry.dispose();mesh.geometry=new THREE.BufferGeometry();
      mesh.geometry.setAttribute('position',new THREE.Float32BufferAttribute(P.length?P:new Array(9).fill(0),3));mesh.geometry.setAttribute('rise',new THREE.Float32BufferAttribute(Q.length?Q:new Array(6).fill(0),2));
    },
    /** k 0..1: how much of it shows. */
    update(dt,k) {uniforms.uTime.value+=dt;uniforms.uShow.value=k;mesh.visible=k>.004;},
  };
}
