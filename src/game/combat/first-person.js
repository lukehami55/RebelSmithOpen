// First-person arms and carbine, drawn in the main scene with its depth squeezed to the
// front so walls never cut through it and it shares the scene's light.
import * as THREE from 'three';
import {clamp,damp,lerp} from '../core/math.js';
import {MUZZLE} from '../character/character.js';

const patched=new WeakSet();
export function squeezeDepth(material) {
  if (patched.has(material)) return material;
  patched.add(material);
  material.onBeforeCompile=s=>{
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

export function createFirstPerson(scene,assets) {
  const group=new THREE.Group(),pivot=new THREE.Group();
  group.add(pivot);group.name='First-person carbine';group.visible=false;
  scene.add(group);
  let magazine=null,leftArm=null,stock=null,ready=false;
  const rest=new Map(),q=new THREE.Quaternion(),X=new THREE.Vector3(1,0,0),muzzle=new THREE.Vector3();
  const st={draw:0,ads:0,kick:0,kickV:0,yaw:0,pitch:0,block:0,sprint:0,swayX:0,swayY:0};
  assets.load('fps-m4a1-arms.glb').then(gltf=>{
    if (!gltf) return;
    const model=gltf.scene.clone(true);
    model.traverse(o=>{
      if (!o.isMesh) return;
      o.material=o.material.clone();
      if (/skin/i.test(o.material.name)) {o.material.metalness=0;o.material.roughness=.7;}
      o.material.envMapIntensity=.8;
      squeezeDepth(o.material);
      o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false;o.renderOrder=20;
      if (o.name==='Magazine') magazine=o;
      if (o.name==='Stock') stock=o;
      if (/left[ _]support[ _]arm/i.test(o.name)) leftArm=o;
      rest.set(o,[o.position.clone(),o.quaternion.clone()]);
    });
    pivot.add(model);
    ready=true;
  });
  /** w: weapon state; move: {speed, phase, grounded, landing, sprinting}; look: mouse motion this frame (radians). */
  function update(dt,camera,w,move,lookX=0,lookY=0,blocked=0) {
    st.draw=damp(st.draw,w.drawn?1:0,w.drawn?9:13,dt);
    st.ads=damp(st.ads,w.drawn && w.aiming && !w.reloading?1:0,13,dt);
    st.block=damp(st.block,blocked,blocked>st.block?18:8,dt);
    st.sprint=damp(st.sprint,move.sprinting && !w.hot?1:0,8,dt);
    st.swayX=damp(st.swayX,clamp(-lookX*1.6,-.05,.05),10,dt);st.swayY=damp(st.swayY,clamp(lookY*1.6,-.04,.04),10,dt);
    // Recoil as a spring.
    st.kickV+=(-st.kick*420-st.kickV*26)*dt+w.kickImpulse*1;
    st.kick+=st.kickV*dt;
    group.visible=ready && st.draw>.01;
    if (!group.visible) return;
    group.position.copy(camera.position);group.quaternion.copy(camera.quaternion);
    const a=st.ads,ph=move.phase*Math.PI*2,amp=Math.min(1,move.speed/4.2)*(move.grounded?1:.15)*(1-a*.82),r=w.reloading?Math.sin(Math.PI*clamp(w.reload,0,1)):0,breath=Math.sin(w.time*1.6)*.0016*(1-a*.6);
    pivot.position.set(lerp(.205,.00076,a)+Math.sin(ph)*.011*amp+st.swayX*.35+st.sprint*.03,
      lerp(-.205,-.0862,a)-(1-st.draw)*.34-Math.abs(Math.cos(ph))*.012*amp-(move.landing || 0)*.05-st.block*.22+breath-st.sprint*.05+st.swayY*.3,
      lerp(-.42,-.28,a)+st.kick*lerp(1,.6,a)+r*.04+st.block*.16+st.sprint*.05);
    pivot.rotation.set(st.kick*lerp(1.5,.5,a)-r*.35-(1-st.draw)*.6-st.block*.65-st.sprint*.22+st.swayY*.6,st.swayX*1.2+r*.25+st.sprint*.5+(1-a)*-.02,-r*.42+Math.sin(ph)*.012*amp+st.swayX*.8+st.sprint*.12);
    if (magazine) {const [p,o]=rest.get(magazine),d=w.reloading?Math.sin(Math.PI*clamp(w.reload*1.35-.1,0,1)):0;magazine.position.copy(p);magazine.position.y-=d*.2;magazine.quaternion.copy(o).multiply(q.setFromAxisAngle(X,-d*.2));}
    if (leftArm) {const [p,o]=rest.get(leftArm);leftArm.position.copy(p);leftArm.position.y-=r*.12;leftArm.quaternion.copy(o).multiply(q.setFromAxisAngle(X,-r*.14));}
    if (stock) stock.visible=a<.4;
    group.updateMatrixWorld(true);
  }
  return {group,update,
    get ads() {return st.ads;},
    muzzle(out) {return ready && group.visible?out.copy(pivot.localToWorld(muzzle.copy(MUZZLE))):null;},
    hide() {group.visible=false;},
    dispose() {scene.remove(group);group.traverse(o=>{if (o.isMesh) {o.geometry.dispose();o.material.dispose();}});}};
}
