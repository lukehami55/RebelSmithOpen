// What is to be protected, seen from the air while the player chooses: its walls edged with light, the roof's edge brightest.
import * as THREE from 'three';

const NEAR=.05,LEAST=.1,LEVEL=.5; // metres: two walls on one line; what is left of a wall and not worth drawing; roofs of one height
const turned=ring=>ring.reduce((a,[x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];return a+x*v-u*z;},0)<0?[...ring].reverse():ring;
/**
 * The walls that stand in the open, [{a,b,base,height}]. list: the prisms it is made of, [{ring,base,height}]. A prism has no courts: a building
 * round one comes cut through it, into halves or in one ring that goes in and back out (gen/buildings/parts-roof.js courtPrisms), and a large one in
 * wings. Where two pieces of one height meet, back to back, there is roof on both sides and no edge.
 */
export function openWalls(list) {
  const all=list.flatMap(({ring,base,height})=>turned(ring).map((a,i,r)=>({a,b:r[(i+1)%r.length],base,height}))),out=[];
  for (const w of all) {
    const [ax,az]=w.a,dx=w.b[0]-ax,dz=w.b[1]-az,l=Math.hypot(dx,dz);
    if (l<LEAST) continue;
    let left=[[0,l]];
    for (const o of all) {
      if (o===w || Math.abs(o.base+o.height-w.base-w.height)>LEVEL || o.base>w.base+1) continue;
      const at=([x,z])=>[((x-ax)*dx+(z-az)*dz)/l,((x-ax)*dz-(z-az)*dx)/l],[t0,d0]=at(o.b),[t1,d1]=at(o.a);
      if (Math.abs(d0)>NEAR || Math.abs(d1)>NEAR || t1<=t0) continue; // on another line, or the same way round: a second skin of the same wall
      left=left.flatMap(([p,q])=>t1<=p || t0>=q?[[p,q]]:[[p,t0],[t1,q]].filter(([m,n])=>n-m>LEAST));
    }
    for (const [p,q] of left) out.push({a:p?[ax+dx*p/l,az+dz*p/l]:w.a,b:q<l?[ax+dx*q/l,az+dz*q/l]:w.b,base:w.base,height:w.height});
  }
  return out;
}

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
      for (const {a:[ax,az],b:[bx,bz],base,height} of openWalls(list)) {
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
