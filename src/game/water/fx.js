// Splashes, rings and wakes. Two instanced meshes, no textures.
//   const fx=createWaterFx({scene,world});
//   fx.splash(x,z,strength,y?)   0.1 a pebble or bullet, 1 a person, 3 a car, 6 an explosion
//   fx.ring(x,z,r,y?)            one ring spreading to radius r
//   fx.wake(id,x,z,heading,speed,halfBeam?,y?,hull?)   call while moving
//   fx.update(dt,camera)         fx.underwater(camera) -> depth of the eye below the surface, 0 above
import * as THREE from 'three';
import {rng} from '../../core/rng.js';
import {sampleLattice} from '../../world/water-query.js';
import {env} from '../../render/environment.js';
import {discOverlap} from '../physics/shapes.js';
import {BOATS} from '../../gen/water/moorings.js';

const FLAT=420,DROPS=260;
const clamp01=x=>Math.max(0,Math.min(1,x));
const quiet=/^(canoe|kayak|paddleboard|rowboat|sailboat)$/;

/** Quantities in metres and seconds. Fast planing hulls leave a narrow V,
 * displacement hulls spread further to the sides and paddles barely churn. */
export function wakeShape(speed,width,hull) {
  const length=BOATS[hull]?.l ?? width*4,slow=quiet.test(hull),jet=hull==='jetski';
  const run=clamp01(speed/Math.sqrt(9.81*length)),power=slow?.24:jet?1.16:hull==='pontoon'?.74:1;
  return {life:(1.1+run*1.95+length*.065)*(.7+power*.3),stern:length*.4,
    spread:Math.min(3.6,speed*(.34-.16*run)*(hull==='pontoon'?1.22:1)),
    churn:width*(.94+run*.88)*power,alpha:(.17+.49*run)*power,step:Math.max(.48,Math.min(width*1.65,speed*.22))};
}

function flatMaterial() {
  // Lit like everything else, so foam is grey at dusk and white at noon.
  const m=new THREE.MeshLambertMaterial({color:'#dfe6e8',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-8,side:THREE.DoubleSide});
  m.forceSinglePass=true;
  m.onBeforeCompile=p=>{
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aLook;varying vec4 vLook;varying vec2 vAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLook=aLook;vAt=position.xz*2.;');
    p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>
      varying vec4 vLook;varying vec2 vAt;
      float fHash(vec2 q){vec3 w=fract(vec3(q.xyx)*.1031);w+=dot(w,w.yzx+33.33);return fract((w.x+w.y)*w.z);}
      float fNoise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(fHash(i),fHash(i+vec2(1,0)),f.x),mix(fHash(i+vec2(0,1)),fHash(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>',`
      {
        float r=length(vAt),a;
        if (vLook.x<.5) {                 // ring: a thin crest, fainter inside
          a=smoothstep(.2,.04,abs(r-.82))*.8+smoothstep(.12,.02,abs(r-.52))*.35;
          a*=.75+.25*fNoise(vAt*9.+vLook.w);
        } else {                          // foam patch, torn as it ages
          float n=fNoise(vAt*4.5+vLook.w)*.6+fNoise(vAt*11.-vLook.w)*.4;
          a=smoothstep(1.,.35,r)*smoothstep(vLook.y*.85,vLook.y*.85+.3,n+.18);
        }
        a*=vLook.z;
        if (a<.004) discard;
        diffuseColor.a*=a;
      }`);
  };
  m.customProgramCacheKey=()=>'water-fx-flat';
  return m;
}
function dropMaterial() {
  const m=new THREE.MeshLambertMaterial({color:'#e6eef0',transparent:true,depthWrite:false});
  m.onBeforeCompile=p=>{
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aLook;varying vec2 vAt;varying float vA;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position.xy*2.;vA=aLook.z;')
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');
    p.fragmentShader=p.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vAt;varying float vA;').replace('#include <color_fragment>','diffuseColor.a*=vA*smoothstep(1.,.45,length(vAt));if (diffuseColor.a<.01) discard;');
  };
  m.customProgramCacheKey=()=>'water-fx-drop';
  return m;
}

export function createWaterFx({scene,world=null}) {
  const R=rng(90210),r=(a,b)=>a+R()*(b-a);
  const plane=new THREE.PlaneGeometry(1,1),lying=plane.clone().rotateX(-Math.PI/2);
  const pool=(geometry,material,cap,name)=>{
    const g=geometry.clone();
    g.setAttribute('aLook',new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4));
    const mesh=new THREE.InstancedMesh(g,material,cap);
    Object.assign(mesh,{frustumCulled:false,count:0,visible:false,name,renderOrder:3,castShadow:false,receiveShadow:false});
    scene.add(mesh);
    return {mesh,cap,list:Array.from({length:cap},()=>({t:1,life:0})),at:0};
  };
  const flat=pool(lying,flatMaterial(),FLAT,'Water rings'),drops=pool(plane,dropMaterial(),DROPS,'Water drops'),wakes=new Map();
  const take=p=>{const o=p.list[p.at];p.at=(p.at+1)%p.cap;return o;};
  const level=(x,z,y)=>y ?? world?.waterAt?.(x,z)?.y ?? null;

  function ring(x,z,size,y,{life=1.1+size*.35,alpha=.5,from=.1}={}) {
    const h=level(x,z,y);
    if (h===null) return;
    Object.assign(take(flat),{kind:0,x,y:h+.02,z,t:0,life,s0:from*size,s1:size,alpha,yaw:R()*6.3,seed:R()*40,stretch:1,vx:0,vz:0,room:Infinity});
  }
  function foam(x,y,z,s0,s1,life,alpha,{yaw=R()*6.3,stretch=1,vx=0,vz=0,room=Infinity}={}) {
    Object.assign(take(flat),{kind:1,x,y:y+.025,z,t:0,life,s0,s1,alpha,yaw,seed:R()*40,stretch,vx,vz,room});
  }
  function drop(x,y,z,vx,vy,vz,size,life,floor) {Object.assign(take(drops),{x,y,z,vx,vy,vz,size,life,t:0,floor,alpha:r(.5,.9)});}

  function splash(x,z,strength=1,y) {
    const h=level(x,z,y);
    if (h===null) return;
    const k=Math.max(.05,strength),root=Math.sqrt(k),n=Math.min(140,Math.round(8+k*36));
    ring(x,z,1.1*root+.5,h,{alpha:Math.min(.7,.3+k*.2)});
    if (k>.6) {ring(x,z,2.4*root,h,{life:2.4,alpha:.4,from:.25});foam(x,h,z,.7*root,2.3*root,2.2+root,.75);}
    for (let i=0;i<n;i++) {
      // A crown thrown outward, and a jet that rises from the middle.
      const a=R()*6.283,jet=i%5===0,out=jet?r(0,.5):r(.8,2.2),up=jet?r(2.2,4.4):r(1.2,3.2);
      drop(x+Math.cos(a)*.25*root,h+.05,z+Math.sin(a)*.25*root,Math.cos(a)*out*root,up*root,Math.sin(a)*out*root,r(.022,.07)*(.6+root*.4),r(.6,1.3)*Math.sqrt(root),h);
    }
  }

  /** Spray alone: what a hand or a foot throws up. */
  function drops_(x,z,strength,y) {
    const h=level(x,z,y),k=Math.sqrt(Math.max(.02,strength));
    if (h===null) return;
    for (let i=0;i<4+strength*40;i++) {const a=R()*6.283;drop(x+Math.cos(a)*.08,h+.03,z+Math.sin(a)*.08,Math.cos(a)*r(.2,.9)*k*1.8,r(.8,2.1)*k*1.9,Math.sin(a)*r(.2,.9)*k*1.8,r(.01,.026),r(.3,.6),h);}
  }

  // Reserve a clear disc at emission. Each patch spends that radius as it
  // drifts and grows. No per-frame world queries for hundreds of live patches.
  const hit={};
  function wash(x,z,y,start,end,life,alpha,options) {
    if (world?.waterAt) {
      const w=world.waterAt(x,z);
      if (!w || w.ice>.02 || Math.abs(w.y-y)>.6) return false;
      y=w.y;
      // Foam rides the local current even after the hull has crossed into
      // still water. Include the full drift in the reserved clear disc.
      options.vx=(options.vx ?? 0)+(w.flowX ?? 0);
      options.vz=(options.vz ?? 0)+(w.flowZ ?? 0);
      const tile=world.tileAt?.(x,z),sample=tile?.meta?.waterBodies && sampleLattice(tile.meta.waterBodies,tile.bounds,x,z);
      const reach=end*options.stretch+Math.hypot(options.vx ?? 0,options.vz ?? 0)*life;
      let room=sample?Math.min(reach,-sample.distance-.18):Math.min(reach,w.depth*5);
      if (!(room>.1)) return false;
      for (const c of world.colliders?.(x,z,room) ?? []) {
        if (c.gone || !['dock','pier','boat'].includes(c.kind) || c.y0>y+1.5 || c.y1<y-.2) continue;
        if (discOverlap(c,x,z,room,hit)) room-=hit.depth;
        if (room<=0) return false;
      }
      if (!(room>.1)) return false;
      options.room=room;
      alpha*=clamp01((w.depth-.035)/.75)*clamp01(1-(w.ice ?? 0)/.02);
    }
    if (alpha<.01) return false;
    foam(x,y,z,start,end,life,alpha,options);
    return true;
  }
  function wake(id,x,z,heading,speed,width=1.2,y,hull) {
    let w=wakes.get(id);
    if (!w || w.seen>.45) wakes.set(id,w={x,z,s:0,seen:0,heading});
    w.seen=0;
    const moved=Math.hypot(x-w.x,z-w.z),ox=w.x,oz=w.z;
    w.x=x;w.z=z;
    if (moved>25 || speed<.5 || width<=0) {w.s=0;w.heading=heading;return;}
    if (w.s+moved<.48) {w.s+=moved;return;}
    const {step,stern,churn,life,alpha,spread}=wakeShape(speed,width,hull);
    if (w.s+moved<step) {w.s+=moved;return;}
    const h=level(x,z,y);
    if (h===null) {w.s=0;return;}
    const delta=Math.atan2(Math.sin(heading-w.heading),Math.cos(heading-w.heading)),turn=Math.sin(delta);
    w.heading=heading;
    // Evenly along the path, however long the frame was.
    for (let left=w.s+moved;left>=step;left-=step) {
      const back=moved>1e-4?Math.min(1,(left-step)/moved):0,px=x+(ox-x)*back,pz=z+(oz-z)*back;
      const yaw=heading-delta*back,dx=Math.sin(yaw),dz=Math.cos(yaw),sx=-dz,sz=dx;
      // Churned water astern, and an arm of foam spreading to each side.
      const drift=width*r(-.13,.13);
      wash(px-dx*stern+sx*drift,pz-dz*stern+sz*drift,h,churn*.46,churn*r(.86,1.2),life*r(.76,1.12),alpha*r(.68,1.1),{yaw,stretch:1.55});
      if (speed>1.6) for (const side of [-1,1]) {
        const push=side*spread*r(.82,1.16)*(1+side*turn*.48),bow=stern*r(.08,.54);
        const ax=px+dx*bow+sx*side*width*.82,az=pz+dz*bow+sz*side*width*.82;
        const clear=wash(ax,az,h,width*.22,width*r(.54,.93),life*r(.58,.9),alpha*r(.44,.88),
          {yaw:yaw+Math.atan2(push,speed),stretch:2.3,vx:sx*push,vz:sz*push});
        if (clear && speed>5 && R()<.68) drop(ax,h+.1,az,sx*side*r(1,2.4),r(.6,1.8)*clamp01(speed/9),sz*side*r(1,2.4),r(.06,.13),.8,h);
      }
    }
    w.s=(w.s+moved)%step;
  }

  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3(),s=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  let ice=env.season.ice;
  function update(dt,camera) {
    // A season switch must not leave summer foam or falling spray on ice.
    if (ice!==env.season.ice) {
      ice=env.season.ice;
      for (const p of [flat,drops]) for (const o of p.list) if (o.t<o.life && world?.waterAt?.(o.x,o.z)?.ice>.02) o.t=o.life;
    }
    for (const [id,w] of wakes) if ((w.seen+=dt)>2) wakes.delete(id);
    let n=0;
    const look=flat.mesh.geometry.attributes.aLook;
    for (const o of flat.list) {
      if (o.t>=o.life) continue;
      o.t+=dt;
      const u=Math.min(1,o.t/o.life),size=o.s0+(o.s1-o.s0)*Math.sqrt(u);
      const drag=Math.max(0,1-dt*(o.room===Infinity?.8:.32));
      if (o.room!==Infinity) o.room-=dt*Math.hypot(o.vx,o.vz);
      o.x+=o.vx*dt;o.z+=o.vz*dt;o.vx*=drag;o.vz*=drag;
      const radius=Math.min(size,o.room/o.stretch);
      if (radius<.025 && o.room!==Infinity) {o.t=o.life;continue;}
      m.compose(v.set(o.x,o.y,o.z),q.setFromAxisAngle(up,o.yaw),s.set(radius*2,1,radius*2*o.stretch));
      m.toArray(flat.mesh.instanceMatrix.array,n*16);
      look.array.set([o.kind,u,o.alpha*(1-u)*Math.min(1,o.t*8)*(radius/Math.max(.001,size)),o.seed],n*4);
      n++;
    }
    flat.mesh.count=n;flat.mesh.visible=n>0;
    if (n) flat.mesh.instanceMatrix.needsUpdate=look.needsUpdate=true;
    n=0;
    const lookD=drops.mesh.geometry.attributes.aLook;
    for (const o of drops.list) {
      if (o.t>=o.life) continue;
      o.t+=dt;
      o.vy-=9.8*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.vx*=1-dt*.5;o.vz*=1-dt*.5;
      if (o.y<o.floor && o.vy<0) {o.t=o.life;if (o.size>.1 && R()<.25) ring(o.x,o.z,.22,o.floor,{life:.7,alpha:.35});continue;}
      const u=o.t/o.life,size=o.size*(1+u*.6);
      m.compose(v.set(o.x,o.y,o.z),camera.quaternion,s.set(size,size*(1+Math.min(1.2,Math.abs(o.vy)*.18)),1));
      m.toArray(drops.mesh.instanceMatrix.array,n*16);
      lookD.array.set([0,u,o.alpha*(1-u*u),0],n*4);
      n++;
    }
    drops.mesh.count=n;drops.mesh.visible=n>0;
    if (n) drops.mesh.instanceMatrix.needsUpdate=lookD.needsUpdate=true;
  }
  return {splash,ring,drops:drops_,wake,update,
    underwater(camera) {const w=world?.waterAt?.(camera.position.x,camera.position.z);return w && camera.position.y<w.y?w.y-camera.position.y:0;},
    dispose() {for (const p of [flat,drops]) {scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();p.mesh.dispose();}plane.dispose();lying.dispose();}};
}
