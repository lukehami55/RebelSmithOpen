// First-person arms and carbine, drawn in the main scene with its depth squeezed to the
// front so walls never cut through it and it shares the scene's light.
import * as THREE from 'three';
import {clamp,damp,lerp,smoothstep} from '../core/math.js';
import {MUZZLE} from '../character/character.js';
import {RELOAD} from './weapon.js';
import {energyCells} from '../zombies/energy.js';
import {createPatina,spentCells} from '../zombies/patina.js';
import {createSleeves} from '../character/sleeves.js';

const patched=new WeakSet();
export function squeezeDepth(material) {
  if (patched.has(material)) return material;
  patched.add(material);
  material.onBeforeCompile=s=>{
    // A camera-space sleeve is sometimes centimetres from the squad's
    // lamp. Limit that contribution without losing scene or sky lighting.
    const lights=THREE.ShaderChunk.lights_fragment_begin.replace(
      'getSpotLightInfo( spotLight, geometryPosition, directLight );',
      '$&\n directLight.color = directLight.color / (1.0 + directLight.color * 1.8);');
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',lights);
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    float near01=clamp(-mvPosition.z,0.,2.)*.5;
    #ifdef USE_REVERSED_DEPTH_BUFFER
      gl_Position.z=gl_Position.w*(1.-.02*near01);
    #else
      gl_Position.z=gl_Position.w*(-1.+.04*near01);
    #endif`);
  };
  material.customProgramCacheKey=()=>'game-squeeze';
  return material;
}
/** Smooth track through [time,value] keys. */
const track=keys=>t=>{
  if (t<=keys[0][0]) return keys[0][1];
  for (let i=1;i<keys.length;i++) if (t<=keys[i][0]) {const [a,x]=keys[i-1],[b,y]=keys[i],u=(t-a)/(b-a);return x+(y-x)*u*u*(3-2*u);}
  return keys[keys.length-1][1];
};
const R=RELOAD;
// The rifle comes up and rolls to show the well; a nudge as the magazine goes home; a jerk at the bolt.
const ROLL=track([[0,0],[R.grab,.5],[R.out,.56],[R.fetch,.5],[R.in,.6],[R.tap,.42],[R.tactical-.06,0],[R.empty,0]]);
const PITCH=track([[0,0],[R.grab,.2],[R.out,.15],[R.fetch,.24],[R.in-.05,.2],[R.in,.31],[R.tap,.17],[R.tactical,0]]);
const LIFT=track([[0,0],[R.grab,.035],[R.out,.05],[R.in-.04,.04],[R.in+.03,.072],[R.tap,.035],[R.tactical,0]]);
const ROLL_E=track([[0,0],[R.grab,.5],[R.out,.56],[R.fetch,.5],[R.in,.6],[R.tap,.36],[R.bolt-.06,-.2],[R.bolt+.05,-.28],[R.empty-.05,0]]);
const PITCH_E=track([[0,0],[R.grab,.2],[R.out,.15],[R.fetch,.24],[R.in-.05,.2],[R.in,.31],[R.tap,.16],[R.bolt-.05,.12],[R.bolt+.04,.2],[R.empty,0]]);
// The left hand, metres from its hold on the handguard: to the well, away with the magazine, back with another, up.
const HAND=[ // x, y, z
  track([[0,0],[R.grab,.012],[R.out,.012],[R.out+.12,-.06],[R.fetch,-.09],[R.in-.1,.012],[R.in,.012],[R.tap,.014],[R.tactical,0]]),
  track([[0,0],[R.grab,-.085],[R.out,-.1],[R.out+.16,-.4],[R.fetch,-.48],[R.in-.1,-.15],[R.in,-.08],[R.in+.05,-.1],[R.tap,-.075],[R.tactical-.12,-.02],[R.tactical,0]]),
  track([[0,0],[R.grab,.2],[R.out,.205],[R.out+.16,.26],[R.fetch,.3],[R.in-.1,.21],[R.in,.205],[R.tap,.205],[R.tactical-.1,.04],[R.tactical,0]]),
];
const HAND_E=[
  track([[0,0],[R.grab,.012],[R.out,.012],[R.out+.12,-.06],[R.fetch,-.09],[R.in-.1,.012],[R.in,.012],[R.tap,.014],[R.bolt-.12,-.02],[R.bolt,.012],[R.empty,0]]),
  track([[0,0],[R.grab,-.085],[R.out,-.1],[R.out+.16,-.4],[R.fetch,-.48],[R.in-.1,-.15],[R.in,-.08],[R.in+.05,-.1],[R.tap,-.075],[R.bolt-.12,0],[R.bolt,.016],[R.bolt+.08,0],[R.empty,0]]),
  track([[0,0],[R.grab,.2],[R.out,.205],[R.out+.16,.26],[R.fetch,.3],[R.in-.1,.21],[R.in,.205],[R.tap,.205],[R.bolt-.12,.17],[R.bolt,.16],[R.bolt+.08,.17],[R.empty-.06,.02],[R.empty,0]]),
];

export function createFirstPerson(scene,assets) {
  const group=new THREE.Group(),pivot=new THREE.Group();
  const cells=energyCells(pivot,squeezeDepth);
  const patina=createPatina(),spent=spentCells(group,squeezeDepth);
  const sleeves=createSleeves(squeezeDepth);
  group.add(pivot);group.name='First-person carbine';group.visible=false;
  scene.add(group);
  let magazine=null,leftArm=null,stock=null,bolt=null,handle=null,trigger=null,ready=false;
  const rest=new Map(),q=new THREE.Quaternion(),X=new THREE.Vector3(1,0,0),Z=new THREE.Vector3(0,0,1),muzzle=new THREE.Vector3();
  const st={draw:0,ads:0,kick:0,kickV:0,side:0,sideV:0,climb:0,block:0,sprint:0,swayX:0,swayY:0,tilt:0,carrier:0,pull:0,breathe:0,bobX:0,bobY:0};
  assets.load('fps-m4a1-arms.glb').then(gltf=>{
    if (!gltf) return;
    const model=gltf.scene.clone(true);
    model.traverse(o=>{
      if (!o.isMesh) return;
      o.material=o.material.clone();
      if (/skin/i.test(o.material.name)) {o.material.metalness=0;o.material.roughness=.7;}
      o.material.envMapIntensity=.8;
      squeezeDepth(o.material);
      if (/skin/i.test(o.material.name)) sleeves.attach(o);
      else patina.attach(o.material);
      o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false;o.renderOrder=20;
      if (o.name==='Magazine') magazine=o;
      if (o.name==='Stock') stock=o;
      if (o.name==='Ejector_2') bolt=o;
      if (/Charging/.test(o.name)) handle=o;
      if (o.name==='Trigger') trigger=o;
      if (/left[ _]support[ _]arm/i.test(o.name)) leftArm=o;
      rest.set(o,[o.position.clone(),o.quaternion.clone()]);
    });
    pivot.add(model);
    ready=true;
  });
  const offset=(o,x,y,z)=>{const [p]=rest.get(o);o.position.set(p.x+x,p.y+y,p.z+z);};
  /** w: weapon state; move: {speed, phase, grounded, landing, sprinting}; look: mouse motion this frame (radians). */
  function update(dt,camera,w,move,lookX=0,lookY=0,blocked=0) {
    cells.update(w);
    patina.update(w);
    sleeves.update(w);
    st.draw=damp(st.draw,w.drawn?1:0,w.drawn?9:13,dt);
    st.ads=damp(st.ads,w.aiming?1:0,13,dt);
    st.block=damp(st.block,blocked,blocked>st.block?18:8,dt);
    st.sprint=damp(st.sprint,w.lowered ?? 0,16,dt);
    st.swayX=damp(st.swayX,clamp(-lookX*1.6,-.05,.05),10,dt);st.swayY=damp(st.swayY,clamp(lookY*1.6,-.04,.04),10,dt);
    st.tilt=damp(st.tilt,clamp(-(move.strafe ?? 0)*.05,-.06,.06),6,dt);
    // Recoil: a stiff spring straight back, a loose one to the side, and a slow climb that settles.
    st.kickV+=(-st.kick*420-st.kickV*26)*dt+w.kickImpulse;
    st.kick+=st.kickV*dt;
    if (w.kickImpulse) {
      const s=Math.sin(w.shots*2.399+Math.sin(w.shots*.7)*2);
      st.sideV+=s*.55*w.kickImpulse;st.climb=Math.min(.05,st.climb+.011*w.kickImpulse);st.carrier=1;st.pull=1;
    }
    st.sideV+=(-st.side*190-st.sideV*15)*dt;st.side+=st.sideV*dt;
    st.climb=damp(st.climb,0,w.hot>1?3:7,dt);
    st.carrier=damp(st.carrier,w.bolt>.5?1:0,w.bolt>.5?50:34,dt);
    st.pull=damp(st.pull,0,14,dt);
    group.visible=ready && st.draw>.01;
    if (!group.visible) return;
    group.position.copy(camera.position);group.quaternion.copy(camera.quaternion);
    const a=st.ads,ph=move.phase*Math.PI*2,amp=Math.min(1,move.speed/4.2)*(move.grounded?1:.15)*(1-a*.85),run=smoothstep(4.4,6.4,move.speed)*(move.grounded?1:.3);
    const rt=w.reloading?w.rt:0,e=w.reloading && w.empty,roll=w.reloading?(e?ROLL_E:ROLL)(rt):0,pitch=w.reloading?(e?PITCH_E:PITCH)(rt):0,up=w.reloading?LIFT(rt):0;
    const jolt=w.reloading?Math.exp(-Math.abs(rt-R.in)*40)*.02+(e?Math.exp(-Math.abs(rt-R.bolt)*45)*.016:0):0;
    const breath=Math.sin(w.time*1.6)*.0016*(1-a*.55),drift=Math.sin(w.time*.83)*.0012*(1-a*.4),s=st.sprint;
    const survivor=w.slot!==undefined;
    pivot.position.set(lerp(survivor?.172:.205,.00076,a)+Math.sin(ph)*.011*amp+st.swayX*.35+s*.03+st.side*.06+drift-roll*.03+Math.sin(ph)*.022*run*s,
      lerp(survivor?-.174:-.205,-.0862,a)-(1-st.draw)*.34-Math.abs(Math.cos(ph))*.012*amp-(move.landing || 0)*.05-st.block*.22+breath-s*.05+st.swayY*.3+up+jolt-Math.abs(Math.sin(ph))*.02*run*s,
      lerp(-.42,-.28,a)+st.kick*lerp(1,.6,a)+st.block*.16+s*.05+(w.reloading?.035*Math.sin(Math.PI*clamp(rt/1.6,0,1)):0));
    pivot.rotation.set(st.kick*lerp(1.5,.5,a)+st.climb*lerp(1,.25,a)-(1-st.draw)*.6-st.block*.65-s*.24+st.swayY*.6+pitch,
      st.swayX*1.2+s*.62+(1-a)*-.02+st.side*lerp(1,.35,a)-roll*.28,
      -roll+Math.sin(ph)*.012*amp+st.swayX*.8+s*.16+st.tilt*(1-a*.6)+st.side*.5+Math.sin(ph)*.05*run*s);
    if (magazine) {
      const [p,o]=rest.get(magazine);
      magazine.position.copy(p);magazine.quaternion.copy(o);
      magazine.visible=w.magazineIn || w.reloading;
      if (w.reloading) {
        if (rt<R.out) {const k=smoothstep(R.out-.08,R.out,rt);magazine.position.y-=k*.02;}
        else if (rt<R.fetch) { // pulled out and let go
          const t=rt-R.out;
          magazine.position.y-=.02+t*.35+4.9*t*t;magazine.position.z+=t*.1;magazine.quaternion.multiply(q.setFromAxisAngle(X,-t*1.9));
          magazine.visible=t<.2;
        } else if (rt<R.in) { // another comes up with the hand
          const k=smoothstep(R.fetch+.04,R.in-.03,rt),seat=smoothstep(R.in-.09,R.in,rt);
          magazine.position.y-=(1-k)*.4+(1-seat)*.052;magazine.position.z+=(1-k)*.08;magazine.position.x-=(1-k)*.07;
          magazine.quaternion.multiply(q.setFromAxisAngle(X,-(1-seat)*.24-(1-k)*.3)).multiply(q.setFromAxisAngle(Z,(1-k)*.4));
        }
      }
    }
    if (leftArm) {
      const [p,o]=rest.get(leftArm),h=e?HAND_E:HAND;
      leftArm.position.copy(p);leftArm.quaternion.copy(o);
      if (w.reloading) {
        leftArm.position.x+=h[0](rt);leftArm.position.y+=h[1](rt);leftArm.position.z+=h[2](rt);
        leftArm.quaternion.multiply(q.setFromAxisAngle(X,h[1](rt)*.5)).multiply(q.setFromAxisAngle(Z,h[1](rt)*.45));
      }
    }
    if (bolt) offset(bolt,0,0,st.carrier*.034);
    if (handle) offset(handle,0,0,Math.max(0,st.carrier-.6)*.006);
    if (trigger) {const [,o]=rest.get(trigger);trigger.quaternion.copy(o).multiply(q.setFromAxisAngle(X,-st.pull*.22));}
    if (stock) stock.visible=a<.4;
    spent.update(dt,w,pivot);
    group.updateMatrixWorld(true);
  }
  return {group,update,
    get ads() {return st.ads;},
    muzzle(out) {return ready && group.visible?out.copy(pivot.localToWorld(muzzle.copy(MUZZLE))):null;},
    hide() {group.visible=false;},
    dispose() {cells.dispose();spent.dispose();scene.remove(group);group.traverse(o=>{if (o.isMesh) {o.geometry.dispose();o.material.dispose();}});}};
}
