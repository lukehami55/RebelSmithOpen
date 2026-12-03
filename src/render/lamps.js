// Lamps after dark: the glow at each lens, and the list of lights the field draws (light-field.js).
// One instanced draw for the whole neighbourhood, nothing at all by day. A felled lamp (zero scale) goes out.
import * as THREE from 'three';
import {STRIDE} from '../core/packets.js';
import {hashPoint} from '../core/rng.js';
import {env} from './environment.js';
import {createLightField,FIELD} from './light-field.js';

const REACH=900,NEAR=FIELD/2+24,WARM=[1,.74,.45],WHITE=[.9,.95,1],SOFT=[1,.8,.56];
// kind -> lens offsets [x,y,z] in the lamp's frame, height of the lens, reach on the ground, strength, colour
const KINDS={
  'lamp.street':{at:[[0,8.75,2.2]],high:8.7,r:24,k:1.5,c:WARM},'lamp.highway':{at:[[0,11.9,3]],high:11.8,r:32,k:1.5,c:WARM},
  'lamp.residential':{at:[[0,5.15,0]],high:5.1,r:15,k:1.1,c:SOFT},'lamp.lot':{at:[[-.78,7.8,0],[.78,7.8,0]],high:7.8,r:23,k:1.5,c:WHITE},
  'lamp.flood':{at:[[0,15.8,.2]],high:15.6,r:46,k:2.6,c:WHITE},
};

export function createLamps({scene,instancer,world,renderer}) {
  const field=createLightField({renderer,scene});
  const geometry=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
  // Near, the lamp's own shape shows and the halo is small; far off it is a point that never falls under a pixel and a half.
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false,uniforms:{uNight:env.uNight},
    vertexShader:`attribute vec4 place;attribute vec3 tone;uniform float uNight;varying vec2 vUv;varying vec3 vTone;varying float vCore;
      void main(){
        vUv=uv*2.-1.;
        float far=distance(place.xyz,cameraPosition),s=.34+place.w*.012+far*.0032;
        vTone=tone*uNight*(1.-smoothstep(${(REACH*.7).toFixed(1)},${REACH.toFixed(1)},far))*mix(.8,1.,smoothstep(20.,120.,far))*exp(-far*.0011);
        vCore=mix(.3,.42,smoothstep(30.,300.,far));
        vec4 m=viewMatrix*vec4(place.xyz,1.);m.xyz*=1.-min(.4,.35/max(far,.5));m.xy+=position.xy*2.*s;gl_Position=projectionMatrix*m;
      }`,
    fragmentShader:`varying vec2 vUv;varying vec3 vTone;varying float vCore;void main(){float d=length(vUv);if (d>1.) discard;float k=1.-d;gl_FragColor=vec4(vTone*k*k*(k*.42+smoothstep(vCore,0.,d)*1.5),1.);\n#include <colorspace_fragment>\n}`});
  const glow=new THREE.Mesh(geometry,material);
  Object.assign(glow,{frustumCulled:false,matrixAutoUpdate:false,renderOrder:5,visible:false,name:'lamp glow'});
  scene.add(glow);
  // What falls out of doors: shop fronts on their walk, a lamp by some house doors. Read once a tile.
  const doors=new WeakMap();
  function doorsOf(tile) {
    let list=doors.get(tile);
    if (list) return list;
    doors.set(tile,list=[]);
    for (const f of tile.meta.buildings?.frontage ?? []) {
      const shop=/strip|retail|mainstreet|pad|bigbox|fuel|hotel|mall|restaurant/.test(f.kind),every=shop || /apartment|office|civic|school|church|medical/.test(f.kind);
      for (const d of f.doors ?? (f.door?[f.door]:[])) {
        if (!d || !every && hashPoint(d.x,d.z,7)%5>1) continue;
        const x=d.x+d.dirX*(shop?2:1.2),z=d.z+d.dirZ*(shop?2:1.2),g=world.groundAt(x,z);
        if (g) list.push({x,y:g.y+(shop?3.2:2.6),z,r:shop?10:6,high:shop?3:2.4,rgb:SOFT,k:shop?.7:.42});
      }
    }
    return list;
  }
  let eye=null,clock=0,dirty=true;
  world.onTile(()=>{dirty=true;});
  function rebuild(x,z) {
    const lens=[],tones=[],still=[],near=(px,pz)=>Math.abs(px-x)<NEAR+40 && Math.abs(pz-z)<NEAR+40;
    for (const list of instancer.tiles.values()) for (const p of list) {
      const kind=KINDS[p.kind];
      if (!kind || p.box[0]>x+REACH || p.box[2]<x-REACH || p.box[1]>z+REACH || p.box[3]<z-REACH) continue;
      for (let k=0;k<p.count;k++) {
        const o=k*STRIDE,px=p.data[o],py=p.data[o+1],pz=p.data[o+2];
        if (!p.data[o+5]) continue;
        const c=Math.cos(p.data[o+3]),s=Math.sin(p.data[o+3]);
        let mx=0,mz=0;
        for (const [ax,ay,az] of kind.at) {
          const lx=px+c*ax+s*az,lz=pz-s*ax+c*az;
          lens.push(lx,py+ay,lz,kind.r*.5);tones.push(...kind.c);
          mx+=lx/kind.at.length;mz+=lz/kind.at.length;
        }
        if (near(mx,mz)) still.push({x:mx,y:py+kind.at[0][1],z:mz,r:kind.r,high:kind.high,rgb:kind.c,k:kind.k});
      }
    }
    // Lit canopies: one light per stretch of soffit. Neighbouring tiles list the same canopy.
    const seen=new Set();
    for (const tile of world.tiles.values()) for (const c of tile.meta.buildings?.covers ?? []) {
      const id=c.outer[0].map(Math.round).join();
      if (c.kind!=='fuel' || seen.has(id)) continue;
      seen.add(id);
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
      for (const [a,b] of c.outer) {x0=Math.min(x0,a);z0=Math.min(z0,b);x1=Math.max(x1,a);z1=Math.max(z1,b);}
      const mx=(x0+x1)/2,mz=(z0+z1)/2;
      if (!near(mx,mz)) continue;
      const nx=Math.max(1,Math.round((x1-x0)/9)),nz=Math.max(1,Math.round((z1-z0)/9));
      for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) still.push({x:x0+(x1-x0)*(i+.5)/nx,y:c.y,z:z0+(z1-z0)*(j+.5)/nz,r:15,high:5,rgb:WHITE,k:1.5});
    }
    for (const tile of world.tiles.values()) {
      const [w,n,e,s]=tile.bounds;
      if (w<x+NEAR && e>x-NEAR && n<z+NEAR && s>z-NEAR) still.push(...doorsOf(tile));
    }
    geometry.setAttribute('place',new THREE.InstancedBufferAttribute(new Float32Array(lens),4));
    geometry.setAttribute('tone',new THREE.InstancedBufferAttribute(new Float32Array(tones),3));
    geometry.instanceCount=lens.length/4;
    field.still(still);
  }
  return {
    update(camera,dt) {
      const on=glow.visible=env.uNight.value>.02;
      clock+=dt;
      const {x,z}=camera.position;
      if (on && (!eye || clock>2.5 && dirty || Math.hypot(x-eye[0],z-eye[1])>24)) {eye=[x,z];clock=0;dirty=false;rebuild(x,z);}
      field.update(camera.position);
    },
    /** Something was knocked down. */
    refresh() {dirty=true;},
  };
}
