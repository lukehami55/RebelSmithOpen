// Light thrown by fires and flashes: soft pools on the ground that flicker, a shock shell, and
// on the high tier one real lamp that follows the strongest fire. The lamp count never changes.
import * as THREE from 'three';
import {env} from '../../render/environment.js';

const POOLS=26,SHELLS=5;

function radial() {
  const n=64,data=new Uint8Array(n*n*4);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const r=Math.hypot((x+.5)/n*2-1,(y+.5)/n*2-1),a=Math.pow(Math.max(0,1-r),2.1);
    data.set([255,255,255,Math.round(a*255)],(y*n+x)*4);
  }
  const t=new THREE.DataTexture(data,n,n);
  t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
  return t;
}

export function createGlow(scene,{light=false}={}) {
  const map=radial(),geometry=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});
  material.onBeforeCompile=s=>{ // depth a little nearer, so a flat card lights ground that is not quite flat
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*max(.5,1.-.8/max(length(mvPosition.xyz),.5)),1.);
    if (nearer.w>0.) gl_Position.z=nearer.z/nearer.w*gl_Position.w;`);
  };
  material.customProgramCacheKey=()=>'game-glow';
  const pools=new THREE.InstancedMesh(geometry,material,POOLS);
  pools.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(POOLS*3),3);
  Object.assign(pools,{frustumCulled:false,count:0,renderOrder:4,name:'fire light'});
  const shellMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'attribute float aFade;varying vec3 vN;varying vec3 vV;varying float vA;void main(){vA=aFade;vec4 w=instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'varying vec3 vN;varying vec3 vV;varying float vA;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float a=pow(f,5.)*vA;gl_FragColor=vec4(vec3(.95,.9,.82)*a,a);}'});
  const shells=new THREE.InstancedMesh(new THREE.SphereGeometry(1,28,18),shellMaterial,SHELLS),aFade=new THREE.InstancedBufferAttribute(new Float32Array(SHELLS),1);
  shells.geometry.setAttribute('aFade',aFade);
  Object.assign(shells,{frustumCulled:false,count:0,renderOrder:8,name:'shock'});
  scene.add(pools,shells);
  const lamp=light?new THREE.PointLight(0xff8a3c,0,34,1.7):null;
  if (lamp) {lamp.name='fire lamp';scene.add(lamp);}
  const fires=new Map(),flashes=[],waves=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),n=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),color=new THREE.Color(),best=new THREE.Vector3();
  let clock=0;
  return {
    /** A fire that burns this frame. */
    fire(key,x,y,z,radius,k) {
      let f=fires.get(key);
      if (!f) fires.set(key,f={k:0,seed:fires.size*2.7+x});
      Object.assign(f,{x,y,z,radius,want:k,seen:0});
    },
    flash(x,y,z,radius,life,rgb,power=1) {flashes.push({x,y,z,radius,life,t:0,rgb,power});if (flashes.length>10) flashes.shift();},
    shock(x,y,z,size) {waves.push({x,y,z,size,t:0});if (waves.length>SHELLS) waves.shift();},
    /** What burns now, for the haze. */
    get hot() {return fires.values();},
    update(dt,camera,world) {
      clock+=dt;
      const night=env.uNight.value;
      let c=0,top=0;
      const put=(x,y,z,radius,r,g,b)=>{
        if (c>=POOLS) return;
        const gr=world.groundAt(x,z,y+.6);
        if (!gr || y-gr.y>radius) return;
        n.set(gr.nx ?? 0,gr.ny ?? 1,gr.nz ?? 0);
        q.setFromUnitVectors(UP,n);
        m.compose(p.set(x,gr.y+.05,z),q,s.set(radius*2,1,radius*2));
        pools.setMatrixAt(c,m);pools.setColorAt(c,color.setRGB(r,g,b));
        c++;
      };
      for (const [key,f] of fires) {
        f.seen+=dt;
        f.k+=((f.seen>.2?0:f.want)-f.k)*Math.min(1,dt*3);
        if (f.seen>2 && f.k<.02) {fires.delete(key);continue;}
        const fl=.78+.14*Math.sin(clock*11+f.seed)+.1*Math.sin(clock*23.7+f.seed*2)+.07*Math.sin(clock*41+f.seed*5),k=f.k*fl*(.1+.9*night);
        put(f.x+Math.sin(clock*7+f.seed)*.12,f.y,f.z+Math.cos(clock*9+f.seed)*.12,f.radius*(1+.5*night),.26*k,.1*k,.026*k);
        const near=k*f.radius/(8+camera.position.distanceTo(p.set(f.x,f.y,f.z)));
        if (near>top) {top=near;best.set(f.x,f.y+.6,f.z);if (lamp) lamp.userData.k=f.k*fl*f.radius*(.35+.65*night);}
      }
      let flash=0;
      for (let i=flashes.length-1;i>=0;i--) {
        const f=flashes[i];
        f.t+=dt;
        const u=f.t/f.life;
        if (u>=1) {flashes.splice(i,1);continue;}
        const k=(1-u)*(1-u)*f.power*(.1+.35*night);
        put(f.x,f.y,f.z,f.radius,f.rgb[0]*k,f.rgb[1]*k,f.rgb[2]*k);
        if (k*f.radius>flash) {flash=k*f.radius;if (lamp && flash>(lamp.userData.k ?? 0)) best.set(f.x,f.y+.5,f.z);}
      }
      pools.count=c;
      if (c) {pools.instanceMatrix.needsUpdate=true;pools.instanceColor.needsUpdate=true;}
      let w=0;
      for (let i=waves.length-1;i>=0;i--) {
        const v=waves[i];
        v.t+=dt;
        const u=v.t/.34;
        if (u>=1) {waves.splice(i,1);continue;}
        const radius=v.size*(.5+4.2*(1-(1-u)*(1-u)));
        shells.setMatrixAt(w,m.makeScale(radius,radius,radius).setPosition(v.x,v.y,v.z));
        aFade.array[w]=(1-u)*(1-u)*.55;w++;
      }
      shells.count=w;
      if (w) {shells.instanceMatrix.needsUpdate=true;aFade.needsUpdate=true;}
      if (lamp) {
        const want=Math.max(top>0?(lamp.userData.k ?? 0)*(3-2*night):0,flash*(9-6*night));
        lamp.position.lerp(best,Math.min(1,dt*(want>lamp.intensity?30:8)));
        lamp.intensity+=(want-lamp.intensity)*Math.min(1,dt*18);
        lamp.userData.k=0;
      }
    },
    dispose() {scene.remove(pools,shells);geometry.dispose();material.dispose();map.dispose();shells.geometry.dispose();shellMaterial.dispose();if (lamp) {scene.remove(lamp);lamp.dispose();}},
  };
}
