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
import {splitDoor} from './doors.js';
import {WEAR_FRAGMENT,WEAR_VERTEX} from './wear.js';
import {env} from '../../render/environment.js';
import {STRIDE} from '../../core/packets.js';
import {clamp,damp,smoothstep} from '../core/math.js';
import {cascadesNow,innermost,perCascade} from '../../render/cascades.js';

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

function geometryOf(shell,spec=null) {
  const g=new THREE.BufferGeometry(),a=shell.arrays(),edge=new Int8Array(a.position.length/3*2);
  if (spec) for (let k=0;k<edge.length/2;k++) {
    const x=a.position[k*3],z=a.position[k*3+2],back=spec.cargo?spec.cargo[0]:spec.rear;
    edge[k*2]=Math.round(clamp(z>0?z/spec.front:-z/back,-1,1)*127);edge[k*2+1]=Math.round(clamp(x/(spec.width/2),-1,1)*127);
  }
  g.setAttribute('aEdge',new THREE.BufferAttribute(edge,2,true));
  g.setAttribute('position',new THREE.BufferAttribute(a.position,3));
  g.setAttribute('normal',new THREE.BufferAttribute(a.normal,3,true));
  g.setAttribute('aColor',new THREE.BufferAttribute(a.color,4,true));
  g.setAttribute('aSurf',new THREE.BufferAttribute(a.surf,3,false));
  g.setIndex(new THREE.BufferAttribute(a.index,1));
  return g;
}

/** Vehicle surface material. `uniforms` {uViewer, uTime} are shared by every tier. */
export function vehicleMaterial(uniforms,band,{wheel=false}={}) {
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1,envMapIntensity:1});
  if (wheel) m.defines={...m.defines,WHEEL:1};
  const uBand={value:new THREE.Vector4(...band)};
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{uBand,uNight:env.uNight});
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 aColor;attribute vec3 aSurf;attribute vec3 aPaint;attribute vec4 aLights;attribute vec4 aWear;attribute vec2 aEdge;
      uniform vec3 uViewer;uniform float uTime;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;
      ${WEAR_VERTEX}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vBody=aColor;vPaint=aPaint;vSurf=aSurf.xy/255.;vWear=aWear;vAt=position;vEdge=aEdge;
      #ifndef WHEEL
      transformed=wearCrush(transformed,aEdge,aWear);
      #endif
      vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);
      float kind=aSurf.z,blink=smoothstep(-.25,.25,sin(uTime*8.6));
      float left=step(aLights.z,-.5)+step(1.5,aLights.z),right=step(.5,aLights.z);
      vGlow=kind<.5?vec3(0.):kind<1.5?vec3(1.,.93,.82)*5.*aLights.x:kind<2.5?vec3(1.,.008,.006)*(.3*aLights.x+1.15*aLights.y):
        kind<3.5?vec3(1.,.3,.01)*1.7*blink*left:kind<4.5?vec3(1.,.3,.01)*1.7*blink*right:vec3(1.,.97,.92)*2.2*aLights.w;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform vec4 uBand;uniform float uNight;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;
      ${WEAR_FRAGMENT}`)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if (dither>=clamp((vDist-uBand.x)/(uBand.y-uBand.x),0.,1.) || dither<clamp((vDist-uBand.z)/(uBand.w-uBand.z),0.,1.)) discard;`)
      .replace('#include <color_fragment>',`vec3 base=vBody.rgb*vBody.rgb;
      diffuseColor.rgb=mix(base,vPaint*base,vBody.a);
      float bodyRough=vSurf.x,bodyMetal=vSurf.y;
      #ifdef WHEEL
      // Spokes smear into a disc before they can strobe.
      float rim=1.-smoothstep(.6,.69,length(vAt.yz));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.108,.112),rim*vWear.x);
      bodyRough=mix(bodyRough,.55,rim*vWear.x);bodyMetal*=1.-.6*rim*vWear.x;
      if (vWear.w>.001) {float m=0.;wearSurface(vAt*.4,vec2(0.),vec4(0.,0.,0.,vWear.w),false,diffuseColor.rgb,bodyRough,m);}
      #else
      if (dot(vWear,vWear)>1e-6) wearSurface(vAt,vEdge,vWear,vBody.a<.01 && vSurf.x<.09 && vBody.r<.2,diffuseColor.rgb,bodyRough,bodyMetal);
      #endif`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=bodyRough;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=bodyMetal;')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vGlow*(1.-smoothstep(.2,.5,vWear.w))*(1.+uNight*.8);');
  };
  m.customProgramCacheKey=()=>'game-vehicle-2'+(wheel?'w':'');
  return m;
}

/** An instanced mesh that grows and carries paint and light attributes. */
function instanced(parent,geometry,material,capacity,{paint=true,castShadow=false,receiveShadow=true}={}) {
  let mesh=null,cap=0,n=0;
  const sorting={counts:[0,0,0],at:[],room:REACH-6},make=n=>{
    const old=mesh,g=geometry.clone();
    if (paint) {
      g.setAttribute('aPaint',new THREE.InstancedBufferAttribute(new Float32Array(n*3),3));
      g.setAttribute('aLights',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));
      g.setAttribute('aWear',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));
    }
    mesh=new THREE.InstancedMesh(g,material,n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.castShadow=castShadow;mesh.receiveShadow=receiveShadow;mesh.count=0;mesh.visible=false;
    mesh.name='fleet';
    if (castShadow) perCascade(mesh,()=>sorting);
    cap=n;
    if (old) {
      mesh.instanceMatrix.array.set(old.instanceMatrix.array);
      if (paint) for (const k of ['aPaint','aLights','aWear']) g.attributes[k].array.set(old.geometry.attributes[k].array);
      mesh.count=old.count;
      parent.remove(old);old.dispose();old.geometry.dispose();
    }
    parent.add(mesh);
  };
  make(capacity);
  return {
    sorting,
    begin() {n=0;},
    push(matrix,car,wear=car.wear) {
      if (n>=cap) {mesh.count=n;make(cap*2);}
      mesh.instanceMatrix.array.set(matrix,n*16);
      if (paint) {
        mesh.geometry.attributes.aPaint.array.set(car.paint,n*3);
        mesh.geometry.attributes.aLights.array.set(car.lamps,n*4);
        mesh.geometry.attributes.aWear.array.set(wear,n*4);
      }
      n++;
    },
    end() {
      mesh.count=n;mesh.visible=n>0;
      if (!n) return;
      const flag=(a,size)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*size);a.needsUpdate=true;};
      flag(mesh.instanceMatrix,16);
      if (paint) {flag(mesh.geometry.attributes.aPaint,3);flag(mesh.geometry.attributes.aLights,4);flag(mesh.geometry.attributes.aWear,4);}
    },
    get count() {return n;},
    /** Many at once, without paint: matrices end to end. */
    fill(matrices) {
      while (n+matrices.length/16>cap) {mesh.count=n;make(cap*2);}
      mesh.instanceMatrix.array.set(matrices,n*16);
      n+=matrices.length/16;
    },
    dispose() {parent.remove(mesh);mesh.dispose();mesh.geometry.dispose();geometry.dispose();},
  };
}

// A car and how far a shadow map may move before it is drawn.
const REACH=26,listsOf=t=>[t.near,t.mid,t.low,t.shadow];
/** Matrices of the cars of a cell, end to end, by type. */
function blocksOf(list) {
  const by={};
  for (const car of list) if (!car.hidden) (by[car.type] ??=[]).push(car);
  for (const type in by) {
    const cars=by[type],out=new Float32Array(cars.length*16);
    cars.forEach((car,k)=>out.set(car.matrix,k*16));
    by[type]=out;
  }
  return by;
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

export function createFleet(scene,{scale=1,cull=()=>false}={}) { // cull(): is the camera given to update() the one the picture is drawn with?
  const group=new THREE.Group();
  group.name='Vehicles';
  group.matrixAutoUpdate=false;
  scene.add(group);
  const uniforms={uViewer:{value:new THREE.Vector3()},uTime:{value:0}};
  const bands=Object.fromEntries(Object.entries(BANDS).map(([k,b])=>[k,b.map((v,i)=>k==='low' && i>1?v:v<0?v:v*scale)]));
  const materials=Object.fromEntries(Object.entries(bands).map(([k,b])=>[k,vehicleMaterial(uniforms,b)]));
  const wheelMaterial=vehicleMaterial(uniforms,bands.near,{wheel:true});
  const proxyMaterial=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  const tiers={},wheels={};
  let built=false;
  function build() {
    built=true;
    for (const type of TYPES) {
      const g=d=>geometryOf(buildBody(type,d),SPECS[type]);
      const low=g('low'),proxy=low.clone();
      proxy.scale(.95,.965,.975);proxy.translate(0,.02,0);
      tiers[type]={near:instanced(group,g('near'),materials.near,24),mid:instanced(group,g('mid'),materials.mid,48),low:instanced(group,low,materials.low,128),
        shadow:instanced(group,proxy,proxyMaterial,64,{paint:false,castShadow:true,receiveShadow:false}),cast:[[],[],[]],blocks:[[],[],[]]};
    }
    const styleOf={};
    for (const type of TYPES) styleOf[SPECS[type].wheel]??=type;
    for (const style of FRONT_STYLES) if (styleOf[style]) {
      const shell=buildWheel({...SPECS[styleOf[style]],radius:1});
      wheels[style]=instanced(group,geometryOf(shell),wheelMaterial,96);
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
  const cars=new Set(),moving=new Set(),cells=new Map(); // all; those that may move; parked ones by cell

  const opened=new Map(),spins=new Float32Array(4);
  /** Parts for a vehicle whose door is open: body without it, the door, and where it hangs. */
  function parts(type) {
    if (!opened.has(type)) {
      const {body,door,hinge}=splitDoor(type);
      opened.set(type,{body:instanced(group,geometryOf(body,SPECS[type]),materials.near,2),door:instanced(group,geometryOf(door),materials.near,2),hinge});
    }
    return opened.get(type);
  }
  function pose(car) {
    if (car.q) Q.set(car.q[0],car.q[1],car.q[2],car.q[3]); else Q.setFromEuler(E.set(car.pitch || 0,car.yaw || 0,car.roll || 0));
    M4.compose(V.set(car.x,car.y,car.z),Q,ONE);
    M4.toArray(car.matrix);
  }
  function add({type='sedan',x=0,y=0,z=0,yaw=0,pitch=0,roll=0,paint=[.5,.5,.5],fixed=false}) {
    if (!SPECS[type]) type='sedan';
    const car={type,spec:SPECS[type],x,y,z,yaw,pitch,roll,paint,fixed,matrix:new Float32Array(16),lamps:[0,0,0,0],lights:{head:0,brake:0,turn:0,reverse:0},wear:new Float32Array(4),spin:0,lost:0,door:0,hubs:null,q:null,wheelAngle:0,steer:0,hidden:false,char:0,basePaint:paint};
    pose(car);
    cars.add(car);
    moving.add(car);
    return car;
  }
  function remove(car) {
    const cell=car.cell;
    if (cell) {
      const i=cell.list.indexOf(car);
      if (i>=0) {cell.list.splice(i,1);cell.blocks=null;changes++;}
      if (!cell.list.length) cells.delete(cell.key);
      car.cell=null;
    }
    moving.delete(car);
    return cars.delete(car);
  }
  const SIZE=48;
  let changes=0;
  /** A parked car goes to its cell: it will not move while it is there. */
  function settle(car) {
    const i=Math.floor(car.x/SIZE),j=Math.floor(car.z/SIZE),key=`${i},${j}`;
    let cell=cells.get(key);
    if (!cell) cells.set(key,cell={key,x:(i+.5)*SIZE,y:car.y,z:(j+.5)*SIZE,y0:car.y,y1:car.y,r:0,list:[]});
    cell.y0=Math.min(cell.y0,car.y);cell.y1=Math.max(cell.y1,car.y);
    cell.y=(cell.y0+cell.y1)/2;
    cell.r=Math.hypot(SIZE*.7072+4,(cell.y1-cell.y0)/2+2);
    cell.list.push(car);
    cell.blocks=null;
    car.cell=cell;
    moving.delete(car);
    changes++;
  }
  /** Parked cars within r of a point. */
  function parkedNear(x,z,r,visit) {
    for (let j=Math.floor((z-r)/SIZE);j<=Math.floor((z+r)/SIZE);j++) for (let i=Math.floor((x-r)/SIZE);i<=Math.floor((x+r)/SIZE);i++) {
      const cell=cells.get(`${i},${j}`);
      if (cell) for (const f of cell.list) if (f.fixed && (f.x-x)**2+(f.z-z)**2<r*r) visit(f);
    }
  }
  const taken=new Set(),spot=(x,z)=>`${Math.round(x*4)},${Math.round(z*4)}`;
  /** Make a parked car its own: it leaves its packet for good and does not come back with its tile. */
  function take(car) {
    if (!car.parked) return car;
    taken.add(spot(car.x,car.z));
    const own=add({...car,fixed:false});
    own.wear.set(car.wear);own.home=[car.x,car.z];own.steer=car.steer;
    remove(car);
    return own;
  }

  /** Wheels for one vehicle near the camera. */
  function pushWheels(car) {
    const {spec}=car,list=wheels[spec.wheel],m=car.matrix;
    spins[0]=smoothstep(16,42,Math.abs(car.spin));spins[3]=car.wear[3];
    for (let k=0;k<4;k++) {
      if (car.lost>>k&1) continue;
      const front=k<2,side=k%2?-1:1,a=spec.axles[front?0:1];
      E.set(0,0,0);
      // Axle along x; the right-hand wheel is turned to face out, so it spins the other way.
      Q.setFromEuler(E.set(side>0?car.wheelAngle:-car.wheelAngle,(front?car.steer:0)+(side>0?0:Math.PI),0,'YXZ'));
      W.compose(V.set(side*spec.track/2,car.hubs?car.hubs[k]:spec.radius,a),Q,S3.setScalar(spec.radius));
      M4.fromArray(m).multiply(W);
      list.push(M4.elements,car,spins);
    }
  }
  function update(camera,dt,time=0) {
    if (!cars.size) {
      if (built) for (const t of Object.values(tiers)) for (const l of listsOf(t)) {l.begin();l.end();}
      return;
    }
    if (!built) build();
    camera.updateMatrixWorld();
    const vx=camera.matrixWorld.elements[12],vy=camera.matrixWorld.elements[13],vz=camera.matrixWorld.elements[14];
    uniforms.uViewer.value.set(vx,vy,vz);
    const cone=coneOf(camera);
    uniforms.uTime.value=time%1000;
    for (const t of Object.values(tiers)) {for (const l of listsOf(t)) l.begin();for (const c of t.cast) c.length=0;for (const c of t.blocks) c.length=0;}
    for (const l of Object.values(wheels)) l.begin();
    for (const o of opened.values()) {o.body.begin();o.door.begin();}
    contact.begin();
    const end=bands.low[3],full=bands.mid[3];
    /** One car at distance d from the eye. map: the innermost shadow map that reaches it. seen: may it be in the picture? */
    const show=(car,d,map,seen)=>{
      const t=tiers[car.type];
      if (map<3) t.cast[map].push(car);
      if (!seen) return;
      if (d<bands.near[3]) {
        if (car.door>.005) {
          const o=parts(car.type),h=o.hinge;
          o.body.push(car.matrix,car);
          M4.fromArray(car.matrix).multiply(W.makeRotationY(-car.door).setPosition(h[0],h[1],h[2]));
          o.door.push(M4.elements,car);
        } else t.near.push(car.matrix,car);
        pushWheels(car);
      }
      if (d>bands.mid[0] && d<bands.mid[3]) t.mid.push(car.matrix,car);
      if (d>bands.low[0]) t.low.push(car.matrix,car);
      if (d<CONTACT && !car.airborne) {
        const b=car.spec;
        M4.fromArray(car.matrix);
        W.makeScale(b.width*1.5,1,b.length*1.16);
        W.setPosition(0,.02,(b.front+(b.cargo?b.cargo[0]:b.rear))/2);
        M4.multiply(W);
        contact.push(M4.elements,car);
      }
    };
    for (const car of moving) {
      if (car.hidden) continue;
      const dx=car.x-vx,dy=car.y-vy,dz=car.z-vz,d=Math.hypot(dx,dy,dz);
      if (d>end) continue;
      if (!car.fixed) {
        pose(car);
        const l=car.lights,p=car.lamps;
        p[0]=damp(p[0],l.head,6,dt);p[1]=damp(p[1],l.brake,18,dt);p[2]=l.turn;p[3]=damp(p[3],l.reverse,10,dt);
      }
      show(car,d,innermost(car.x,car.y,car.z,REACH),!cone || inCone(cone,dx,dy,dz,d,6));
    }
    // Parked cars by the cell: most are far, behind, or outside every shadow map, and asked of once.
    for (const cell of cells.values()) {
      const dx=cell.x-vx,dy=cell.y-vy,dz=cell.z-vz,d=Math.hypot(dx,dy,dz);
      if (d-cell.r>end) continue;
      // A cell is in the picture unless all of it lies outside the cone about the view.
      const seen=!cone || inCone(cone,dx,dy,dz,d,cell.r),map=innermost(cell.x,cell.y,cell.z,cell.r+REACH);
      const whole=d+cell.r<=end;
      if (map<3 && whole) {
        // The shadows of a cell that lies within reach as a whole are one copy.
        cell.blocks ??= blocksOf(cell.list);
        for (const type in cell.blocks) tiers[type].blocks[map].push(cell.blocks[type]);
      }
      if (!seen && (whole || map>2)) continue;
      const plain=d-cell.r>full && d+cell.r<end;
      for (const car of cell.list) {
        if (car.hidden) continue;
        const q=plain?d:Math.hypot(car.x-vx,car.y-vy,car.z-vz);
        if (q<=end) show(car,q,whole?3:map,seen && (plain || !cone || inCone(cone,car.x-vx,car.y-vy,car.z-vz,q,6)));
      }
    }
    for (const t of Object.values(tiers)) {
      const {counts}=t.shadow.sorting;
      for (let k=0;k<3;k++) {
        for (const car of t.cast[k]) t.shadow.push(car.matrix,car);
        for (const block of t.blocks[k]) t.shadow.fill(block);
        counts[k]=t.shadow.count;
      }
      cascadesNow(t.shadow.sorting.at);
      for (const l of listsOf(t)) l.end();
    }
    for (const l of Object.values(wheels)) l.end();
    for (const o of opened.values()) {o.body.end();o.door.end();}
    contact.end();
  }
  // What stands well outside the picture is not drawn in it: the view's corners and a wide margin, so that no turn of the head shows it missing.
  const inCone=(c,dx,dy,dz,d,r)=>d<r*1.2 || Math.acos(Math.max(-1,Math.min(1,(dx*c[0]+dy*c[1]+dz*c[2])/d)))-Math.asin(r/d)<c[3];
  const ahead=[0,0,0,0];
  function coneOf(camera) {
    if (!cull() || !camera.fov) return null;
    const e=camera.matrixWorld.elements,t=Math.tan(camera.fov*Math.PI/360),half=Math.atan(t*Math.hypot(1,camera.aspect))+.16;
    if (half>1.45) return null;
    ahead[0]=-e[8];ahead[1]=-e[9];ahead[2]=-e[10];ahead[3]=half;
    return ahead;
  }
  function addPacket(packet) {
    const list=[];
    for (let k=0;k<packet.count;k++) {
      const o=k*STRIDE,d=packet.data;
      if (taken.has(spot(d[o],d[o+2]))) continue;
      const car=add({type:TYPES[Math.round(d[o+7])] ?? 'sedan',x:d[o],y:d[o+1],z:d[o+2],yaw:d[o+3],paint:[d[o+8],d[o+9],d[o+10]],fixed:true});
      // `extra` carries ground pitch in radians when the packet has it.
      if (d[o+11]) {car.pitch=d[o+11];pose(car);}
      car.parked=true;
      settle(car);
      list.push(car);
    }
    return list;
  }
  return {group,add,remove,update,addPacket,parkedNear,get changes() {return changes;},pose,cars,bands,take,taken:(x,z)=>taken.has(spot(x,z)),forget:()=>taken.clear(),
    removePacket(list) {list.forEach(remove);},
    counts() {return Object.fromEntries(Object.entries(tiers).map(([k,t])=>[k,[t.near.count,t.mid.count,t.low.count]]));},
    /** Blacken and wreck a vehicle for good. */
    wreck(car) {car.wear[3]=1;car.wear[0]=Math.max(car.wear[0],.45);car.wear[1]=Math.max(car.wear[1],.5);car.lights.head=car.lights.brake=car.lights.turn=car.lights.reverse=0;car.lamps.fill(0);car.wrecked=true;},
    dispose() {
      for (const t of Object.values(tiers)) for (const l of listsOf(t)) l.dispose();
      for (const l of Object.values(wheels)) l.dispose();
      for (const o of opened.values()) {o.body.dispose();o.door.dispose();}
      wheelMaterial.dispose();
      contact.dispose();scene.remove(group);
      Object.values(materials).forEach(m=>m.dispose());proxyMaterial.dispose();
    }};
}
