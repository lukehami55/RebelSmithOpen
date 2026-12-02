// Instanced vehicle renderer for traffic, parked cars and wrecks. Three detail tiers of
// the same body overlap in distance and cross-fade by screen-space dither, so nothing
// swaps. Shadows come from one unchanging proxy per body at every distance.
//
//   const fleet=createFleet(scene);
//   const car=fleet.add({type:'suv',x,y,z,yaw,pitch:0,roll:0,paint:[r,g,b],fixed:false});
//   fleet.update(camera,dt,time)      once per frame
//   fleet.remove(car)
//   const group=fleet.addPacket(packet)   InstancePacket kind 'car.parked' (variant = index in TYPES, tint = paint)
//   fleet.removePacket(group)
import * as THREE from 'three';
import {buildBody,SPECS,TYPES} from './bodies.js';
import {buildWheel} from './wheel.js';
import {STRIDE} from '../../core/packets.js';
import {clamp,damp} from '../core/math.js';

export {TYPES,SPECS};
// in start, in end, out start, out end (metres from the camera)
export const BANDS={near:[-2,-1,36,46],mid:[36,46,110,135],low:[110,135,520,600]};
const CONTACT=90;
const FRONT_STYLES=['five','multi','six','steel'];

// Real US paint mix, linear rgb.
export const PAINTS=[[[.74,.75,.76],24],[[.012,.012,.014],18],[[.09,.095,.1],17],[[.34,.35,.36],13],[[.02,.045,.14],8],[[.24,.012,.014],8],[[.035,.1,.17],3],[[.03,.07,.05],2.5],[[.14,.1,.07],2],[[.42,.36,.26],2],[[.3,.06,.015],1.5],[[.06,.02,.03],1.5]];
export function randomPaint(random) {
  let r=random()*PAINTS.reduce((s,p)=>s+p[1],0);
  for (const [c,w] of PAINTS) if ((r-=w)<=0) return c;
  return PAINTS[0][0];
}
export function randomType(random) {
  const r=random();
  return r<.34?'sedan':r<.64?'suv':r<.8?'pickup':r<.92?'hatch':r<.97?'van':'truck';
}

function geometryOf(shell) {
  const g=new THREE.BufferGeometry(),a=shell.arrays();
  g.setAttribute('position',new THREE.BufferAttribute(a.position,3));
  g.setAttribute('normal',new THREE.BufferAttribute(a.normal,3,true));
  g.setAttribute('aColor',new THREE.BufferAttribute(a.color,4,true));
  g.setAttribute('aSurf',new THREE.BufferAttribute(a.surf,3,false));
  g.setIndex(new THREE.BufferAttribute(a.index,1));
  return g;
}

/** Vehicle surface material. `uniforms` {uViewer, uTime} are shared by every tier. */
export function vehicleMaterial(uniforms,band) {
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1,envMapIntensity:1});
  const uBand={value:new THREE.Vector4(...band)};
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{uBand});
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 aColor;attribute vec3 aSurf;attribute vec3 aPaint;attribute vec4 aLights;
      uniform vec3 uViewer;uniform float uTime;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vBody=aColor;vPaint=aPaint;vSurf=aSurf.xy/255.;
      vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);
      float kind=aSurf.z,blink=smoothstep(-.25,.25,sin(uTime*8.6));
      float left=step(aLights.z,-.5)+step(1.5,aLights.z),right=step(.5,aLights.z);
      vGlow=kind<.5?vec3(0.):kind<1.5?vec3(1.,.93,.82)*5.*aLights.x:kind<2.5?vec3(1.,.008,.006)*(.3*aLights.x+1.15*aLights.y):
        kind<3.5?vec3(1.,.3,.01)*1.7*blink*left:kind<4.5?vec3(1.,.3,.01)*1.7*blink*right:vec3(1.,.97,.92)*2.2*aLights.w;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform vec4 uBand;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;`)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if (dither>=clamp((vDist-uBand.x)/(uBand.y-uBand.x),0.,1.) || dither<clamp((vDist-uBand.z)/(uBand.w-uBand.z),0.,1.)) discard;`)
      .replace('#include <color_fragment>',`vec3 base=vBody.rgb*vBody.rgb;
      diffuseColor.rgb=mix(base,vPaint*base,vBody.a);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=vSurf.x;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.y;')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vGlow;');
  };
  m.customProgramCacheKey=()=>'game-vehicle';
  return m;
}

/** An instanced mesh that grows and carries paint and light attributes. */
function instanced(parent,geometry,material,capacity,{paint=true,castShadow=false,receiveShadow=true}={}) {
  let mesh=null,cap=0;
  const make=n=>{
    const old=mesh,g=geometry.clone();
    if (paint) {
      g.setAttribute('aPaint',new THREE.InstancedBufferAttribute(new Float32Array(n*3),3));
      g.setAttribute('aLights',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));
    }
    mesh=new THREE.InstancedMesh(g,material,n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.castShadow=castShadow;mesh.receiveShadow=receiveShadow;mesh.count=0;mesh.visible=false;
    mesh.name='fleet';
    cap=n;
    if (old) {
      mesh.instanceMatrix.array.set(old.instanceMatrix.array);
      if (paint) for (const k of ['aPaint','aLights']) g.attributes[k].array.set(old.geometry.attributes[k].array);
      mesh.count=old.count;
      parent.remove(old);old.dispose();old.geometry.dispose();
    }
    parent.add(mesh);
  };
  make(capacity);
  let n=0;
  return {
    begin() {n=0;},
    push(matrix,car) {
      if (n>=cap) {mesh.count=n;make(cap*2);}
      mesh.instanceMatrix.array.set(matrix,n*16);
      if (paint) {
        mesh.geometry.attributes.aPaint.array.set(car.paint,n*3);
        mesh.geometry.attributes.aLights.array.set(car.lamps,n*4);
      }
      n++;
    },
    end() {
      mesh.count=n;mesh.visible=n>0;
      if (!n) return;
      const flag=(a,size)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*size);a.needsUpdate=true;};
      flag(mesh.instanceMatrix,16);
      if (paint) {flag(mesh.geometry.attributes.aPaint,3);flag(mesh.geometry.attributes.aLights,4);}
    },
    get count() {return n;},
    dispose() {parent.remove(mesh);mesh.dispose();mesh.geometry.dispose();geometry.dispose();},
  };
}

function contactTexture() {
  const n=64,data=new Uint8Array(n*n*4);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const u=Math.abs(x/(n-1)*2-1),v=Math.abs(y/(n-1)*2-1),d=Math.hypot(Math.max(0,u-.55)/.45,Math.max(0,v-.72)/.28);
    const a=Math.pow(clamp(1-d,0,1),1.7)*.78;
    data.set([0,0,0,Math.round(a*255)],(y*n+x)*4);
  }
  const t=new THREE.DataTexture(data,n,n);
  t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
  return t;
}

const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),V=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1),W=new THREE.Matrix4(),S3=new THREE.Vector3();

export function createFleet(scene,{scale=1}={}) {
  const group=new THREE.Group();
  group.name='Vehicles';
  scene.add(group);
  const uniforms={uViewer:{value:new THREE.Vector3()},uTime:{value:0}};
  const bands=Object.fromEntries(Object.entries(BANDS).map(([k,b])=>[k,b.map((v,i)=>k==='low' && i>1?v:v<0?v:v*scale)]));
  const materials=Object.fromEntries(Object.entries(bands).map(([k,b])=>[k,vehicleMaterial(uniforms,b)]));
  const proxyMaterial=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  const tiers={},wheels={};
  let built=false;
  function build() {
    built=true;
    for (const type of TYPES) {
      const g=d=>geometryOf(buildBody(type,d));
      const low=g('low'),proxy=low.clone();
      proxy.scale(.95,.965,.975);proxy.translate(0,.02,0);
      tiers[type]={near:instanced(group,g('near'),materials.near,24),mid:instanced(group,g('mid'),materials.mid,48),low:instanced(group,low,materials.low,128),
        shadow:instanced(group,proxy,proxyMaterial,64,{paint:false,castShadow:true,receiveShadow:false})};
    }
    const styleOf={};
    for (const type of TYPES) styleOf[SPECS[type].wheel]??=type;
    for (const style of FRONT_STYLES) if (styleOf[style]) {
      const shell=buildWheel({...SPECS[styleOf[style]],radius:1});
      wheels[style]=instanced(group,geometryOf(shell),materials.near,96);
    }
  }
  const contactMaterial=new THREE.MeshBasicMaterial({map:contactTexture(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  contactMaterial.onBeforeCompile=s=>{ // fades with distance before its cut-off
    s.uniforms.uViewer=uniforms.uViewer;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uViewer;varying float vDist;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vDist;').replace('#include <alphamap_fragment>',`diffuseColor.a*=1.-smoothstep(${CONTACT*.55},${CONTACT-4}.,vDist);`);
  };
  contactMaterial.customProgramCacheKey=()=>'game-contact';
  const contact=instanced(group,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),contactMaterial,96,{paint:false,receiveShadow:false});
  const cars=new Set();

  function pose(car) {
    E.set(car.pitch || 0,car.yaw || 0,car.roll || 0);
    M4.compose(V.set(car.x,car.y,car.z),Q.setFromEuler(E),ONE);
    M4.toArray(car.matrix);
  }
  function add({type='sedan',x=0,y=0,z=0,yaw=0,pitch=0,roll=0,paint=[.5,.5,.5],fixed=false}) {
    if (!SPECS[type]) type='sedan';
    const car={type,spec:SPECS[type],x,y,z,yaw,pitch,roll,paint,fixed,matrix:new Float32Array(16),lamps:[0,0,0,0],lights:{head:0,brake:0,turn:0,reverse:0},wheelAngle:0,steer:0,hidden:false,char:0,basePaint:paint};
    pose(car);
    cars.add(car);
    return car;
  }
  const remove=car=>cars.delete(car);

  /** Wheels for one vehicle near the camera. */
  function pushWheels(car) {
    const {spec}=car,list=wheels[spec.wheel],m=car.matrix;
    for (let k=0;k<4;k++) {
      const front=k<2,side=k%2?-1:1,a=spec.axles[front?0:1];
      E.set(0,0,0);
      // Axle along x; the right-hand wheel is turned to face out, so it spins the other way.
      Q.setFromEuler(E.set(side>0?car.wheelAngle:-car.wheelAngle,(front?car.steer:0)+(side>0?0:Math.PI),0,'YXZ'));
      W.compose(V.set(side*spec.track/2,spec.radius,a),Q,S3.setScalar(spec.radius));
      M4.fromArray(m).multiply(W);
      list.push(M4.elements,car);
    }
  }
  function update(camera,dt,time=0) {
    if (!cars.size) {
      if (built) for (const t of Object.values(tiers)) for (const l of Object.values(t)) {l.begin();l.end();}
      return;
    }
    if (!built) build();
    const vx=camera.matrixWorld.elements[12],vy=camera.matrixWorld.elements[13],vz=camera.matrixWorld.elements[14];
    uniforms.uViewer.value.set(vx,vy,vz);
    uniforms.uTime.value=time%1000;
    for (const t of Object.values(tiers)) for (const l of Object.values(t)) l.begin();
    for (const l of Object.values(wheels)) l.begin();
    contact.begin();
    const end=bands.low[3];
    for (const car of cars) {
      if (car.hidden) continue;
      const d=Math.hypot(car.x-vx,car.y-vy,car.z-vz);
      if (d>end) continue;
      if (!car.fixed) {
        pose(car);
        const l=car.lights,p=car.lamps;
        p[0]=damp(p[0],l.head,6,dt);p[1]=damp(p[1],l.brake,18,dt);p[2]=l.turn;p[3]=damp(p[3],l.reverse,10,dt);
      }
      const t=tiers[car.type];
      if (d<bands.near[3]) {t.near.push(car.matrix,car);if (!car.noWheels) pushWheels(car);}
      if (d>bands.mid[0] && d<bands.mid[3]) t.mid.push(car.matrix,car);
      if (d>bands.low[0]) t.low.push(car.matrix,car);
      t.shadow.push(car.matrix,car);
      if (d<CONTACT && !car.airborne) {
        const b=car.spec;
        M4.fromArray(car.matrix);
        W.makeScale(b.width*1.5,1,b.length*1.16);
        W.setPosition(0,.02,(b.front+(b.cargo?b.cargo[0]:b.rear))/2);
        M4.multiply(W);
        contact.push(M4.elements,car);
      }
    }
    for (const t of Object.values(tiers)) for (const l of Object.values(t)) l.end();
    for (const l of Object.values(wheels)) l.end();
    contact.end();
  }
  function addPacket(packet) {
    const list=[];
    for (let k=0;k<packet.count;k++) {
      const o=k*STRIDE,d=packet.data,car=add({type:TYPES[Math.round(d[o+7])] ?? 'sedan',x:d[o],y:d[o+1],z:d[o+2],yaw:d[o+3],paint:[d[o+8],d[o+9],d[o+10]],fixed:true});
      // `extra` carries ground pitch in radians when the packet has it.
      if (d[o+11]) {car.pitch=d[o+11];pose(car);}
      car.parked=true;
      list.push(car);
    }
    return list;
  }
  return {group,add,remove,update,addPacket,pose,cars,bands,
    removePacket(list) {list.forEach(remove);},
    counts() {return Object.fromEntries(Object.entries(tiers).map(([k,t])=>[k,[t.near.count,t.mid.count,t.low.count]]));},
    /** Blacken and wreck a vehicle for good. */
    wreck(car) {car.paint=[.02,.018,.017];car.lights.head=car.lights.brake=car.lights.turn=car.lights.reverse=0;car.lamps.fill(0);car.wrecked=true;},
    dispose() {
      for (const t of Object.values(tiers)) for (const l of Object.values(t)) l.dispose();
      for (const l of Object.values(wheels)) l.dispose();
      contact.dispose();scene.remove(group);
      Object.values(materials).forEach(m=>m.dispose());proxyMaterial.dispose();
    }};
}
