// Lamps after dark: a glow at each lens and a pool of light beneath it. Two instanced draws
// for the whole neighbourhood, nothing at all by day. A felled lamp (zero scale) goes out.
import * as THREE from 'three';
import {STRIDE} from '../core/packets.js';
import {env} from './environment.js';

const REACH=460,WARM=[1,.72,.42],WHITE=[.86,.92,1];
// kind -> lens offsets [x,y,z] in the lamp's frame, pool radius, strength, colour
const KINDS={
  'lamp.street':{at:[[0,8.75,2.2]],r:11.5,k:1,c:WARM},'lamp.highway':{at:[[0,11.9,3]],r:15,k:1.1,c:WARM},
  'lamp.residential':{at:[[0,5.15,0]],r:7.5,k:.8,c:WARM},'lamp.lot':{at:[[-.78,7.8,0],[.78,7.8,0]],r:12,k:.9,c:WHITE},
  'lamp.flood':{at:[[0,15.8,.2]],r:30,k:1.4,c:WHITE},
};

export function createLamps({scene,instancer,world}) {
  const make=(geometry,vertexMain,fragmentMain,extra={})=>{
    const g=new THREE.InstancedBufferGeometry().copy(geometry),material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false,uniforms:{uNight:env.uNight},...extra,
      vertexShader:`attribute vec4 place;attribute vec4 tone;attribute vec3 up;uniform float uNight;varying vec2 vUv;varying vec3 vTone;
        void main(){vUv=uv*2.-1.;float far=distance(place.xyz,cameraPosition);vTone=tone.rgb*uNight*(1.-smoothstep(${(REACH*.72).toFixed(1)},${REACH.toFixed(1)},far));${vertexMain}}`,
      fragmentShader:`varying vec2 vUv;varying vec3 vTone;void main(){float d=length(vUv);if (d>1.) discard;${fragmentMain}\n#include <colorspace_fragment>\n}`});
    const mesh=new THREE.Mesh(g,material);
    mesh.frustumCulled=false;
    mesh.matrixAutoUpdate=false;
    mesh.renderOrder=5;
    scene.add(mesh);
    return mesh;
  };
  const quad=new THREE.PlaneGeometry(1,1);
  const glow=make(quad,`vec4 m=viewMatrix*vec4(place.xyz,1.);float s=.5+place.w*.022+far*.0042;m.xy+=position.xy*2.*s;m.z+=.35;gl_Position=projectionMatrix*m;`,
    'float k=1.-d;gl_FragColor=vec4(vTone*(k*k*k*.9+smoothstep(.16,.04,d)*2.2),1.);');
  const pool=make(new THREE.PlaneGeometry(1,1,4,4).rotateX(-Math.PI/2),`vec3 n=normalize(up),t=normalize(cross(vec3(0.,0.,1.),n)),b=cross(n,t);vec3 p=place.xyz+(t*position.x+b*position.z)*2.*place.w+n*.09;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);`,
    'float k=1.-d;gl_FragColor=vec4(vTone*k*k*.16,1.);',{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-10,side:THREE.DoubleSide});
  let eye=null,clock=0,dirty=true;
  world.onTile(()=>{dirty=true;});
  function rebuild(x,z) {
    const lens=[],pools=[],toneA=[],toneB=[],ups=[];
    for (const list of instancer.tiles.values()) for (const p of list) {
      const kind=KINDS[p.kind];
      if (!kind || p.box[0]>x+REACH || p.box[2]<x-REACH || p.box[1]>z+REACH || p.box[3]<z-REACH) continue;
      for (let k=0;k<p.count;k++) {
        const o=k*STRIDE,px=p.data[o],py=p.data[o+1],pz=p.data[o+2];
        if (!p.data[o+5] || Math.hypot(px-x,pz-z)>REACH) continue;
        const c=Math.cos(p.data[o+3]),s=Math.sin(p.data[o+3]);
        let mx=0,mz=0;
        for (const [ax,ay,az] of kind.at) {
          const lx=px+c*ax+s*az,lz=pz-s*ax+c*az;
          lens.push(lx,py+ay,lz,kind.r);toneA.push(...kind.c.map(v=>v*kind.k),1);
          mx+=lx/kind.at.length;mz+=lz/kind.at.length;
        }
        const g=world.groundAt(mx,mz,py+2);
        if (!g || Math.abs(g.y-py)>3) continue;
        pools.push(mx,g.y,mz,kind.r);toneB.push(...kind.c.map(v=>v*kind.k),1);ups.push(g.nx,g.ny,g.nz);
      }
    }
    // Lit canopies: one pool per stretch of soffit. Neighbouring tiles list the same canopy.
    const seen=new Set();
    for (const tile of world.tiles.values()) for (const c of tile.meta.buildings?.covers ?? []) {
      const id=c.outer[0].map(Math.round).join();
      if (c.kind!=='fuel' || seen.has(id)) continue;
      seen.add(id);
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
      for (const [a,b] of c.outer) {x0=Math.min(x0,a);z0=Math.min(z0,b);x1=Math.max(x1,a);z1=Math.max(z1,b);}
      const mx=(x0+x1)/2,mz=(z0+z1)/2;
      if (Math.hypot(mx-x,mz-z)>REACH) continue;
      const nx=Math.max(1,Math.round((x1-x0)/9)),nz=Math.max(1,Math.round((z1-z0)/9));
      for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
        const px=x0+(x1-x0)*(i+.5)/nx,pz=z0+(z1-z0)*(j+.5)/nz,g=world.groundAt(px,pz,c.y-2);
        if (!g) continue;
        pools.push(px,g.y,pz,9.5);toneB.push(...WHITE.map(v=>v*.8),1);ups.push(g.nx,g.ny,g.nz);
      }
    }
    const set=(mesh,place,tone,up)=>{
      const g=mesh.geometry;
      g.setAttribute('place',new THREE.InstancedBufferAttribute(new Float32Array(place),4));
      g.setAttribute('tone',new THREE.InstancedBufferAttribute(new Float32Array(tone),4));
      g.setAttribute('up',new THREE.InstancedBufferAttribute(new Float32Array(up),3));
      g.instanceCount=place.length/4;
    };
    set(glow,lens,toneA,new Array(lens.length/4*3).fill(0));
    set(pool,pools,toneB,ups);
  }
  return {
    update(camera,dt) {
      const on=env.uNight.value>.02;
      glow.visible=pool.visible=on;
      clock+=dt;
      if (!on) return;
      const {x,z}=camera.position;
      if (!eye || clock>2.5 && dirty || Math.hypot(x-eye[0],z-eye[1])>35) {eye=[x,z];clock=0;dirty=false;rebuild(x,z);}
    },
    /** Something was knocked down. */
    refresh() {dirty=true;},
  };
}
