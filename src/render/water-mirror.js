// High tier only: the scene mirrored in the nearest water, at half resolution.
// Other tiers reflect the sky and the far shore analytically (see water.js).
//   const mirror=createWaterMirror({renderer,scene,camera,world,like:view.format,skip:()=>[grass.object]});
//   each frame, before the view renders: mirror.update();
// Water materials pick it up through waterMirror (shared uniforms); strength 0 leaves them as they are.
import * as THREE from 'three';
import {waterMirror} from './water.js';

const CLIP=.003;

/** like: what the picture itself is drawn into ({samples, depth}, view.js). Some drivers (Metal) make every look anew for each number of samples
 *  and each kind of depth it is drawn with: with others here, the first water in sight stopped the game for four seconds. */
export function createWaterMirror({renderer,scene,camera,world,like=null,skip=()=>[],scale=.5,reach=700}) {
  const depthTexture=like?.depth?new THREE.DepthTexture(4,4,like.depth):null; // (only for its kind: nobody reads it)
  const size=new THREE.Vector2(),target=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:like?.samples ?? 2,depthTexture,resolveDepthBuffer:false}),eye=new THREE.PerspectiveCamera();
  const plane=new THREE.Plane(),normal=new THREE.Vector3(0,1,0),point=new THREE.Vector3(),q=new THREE.Vector4(),clip=new THREE.Vector4(),forward=new THREE.Vector3(),look=new THREE.Vector3(),bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  let level=null,wait=0;
  waterMirror.mirror.value=target.texture;
  // The water most in front of the viewer, looked for a few times a second.
  function find() {
    camera.getWorldDirection(forward);
    const l=Math.hypot(forward.x,forward.z) || 1;
    for (const d of [0,6,14,28,50,85,130,190]) for (const a of d?[0,.35,-.35]:[0]) {
      const c=Math.cos(a),s=Math.sin(a),dx=(forward.x*c-forward.z*s)/l,dz=(forward.x*s+forward.z*c)/l,w=world.waterAt?.(camera.position.x+dx*d,camera.position.z+dz*d);
      if (w && !w.pool && !(w.ice>.04)) return w.y;
    }
    return null;
  }
  return {
    target,
    update() {
      if (--wait<0) {wait=12;level=find();}
      const on=level!==null && camera.position.y>level+.15 && camera.position.y<level+90;
      waterMirror.mirrorOn.value=on?1:0;
      if (!on) return;
      renderer.getDrawingBufferSize(size);
      const w=Math.max(4,Math.round(size.x*scale)),h=Math.max(4,Math.round(size.y*scale));
      if (target.width!==w || target.height!==h) target.setSize(w,h);
      // Mirror the eye and its gaze in the plane.
      const p=camera.position;
      eye.copy(camera,false);
      eye.far=reach;
      eye.position.set(p.x,2*level-p.y,p.z);
      camera.getWorldDirection(look);
      look.y=-look.y;
      eye.up.set(0,1,0).applyQuaternion(camera.quaternion);
      eye.up.y=-eye.up.y;
      eye.up.negate();
      eye.lookAt(point.copy(eye.position).add(look));
      eye.updateMatrixWorld();
      eye.updateProjectionMatrix();
      waterMirror.mirrorMatrix.value.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      waterMirror.mirrorY.value=level;
      // Nothing below the surface may show: the near plane lies in the water.
      plane.setFromNormalAndCoplanarPoint(normal,point.set(p.x,level,p.z)).applyMatrix4(eye.matrixWorldInverse);
      clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
      const e=eye.projectionMatrix.elements;
      q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
      clip.multiplyScalar(2/clip.dot(q));
      e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1-CLIP;e[14]=clip.w;
      const hidden=[],hide=o=>{if (o?.visible) {o.visible=false;hidden.push(o);}};
      for (const o of skip()) hide(o);
      scene.traverse(o=>{if (o.isMesh && o.visible && /^water(\.|$)/.test(o.material.name ?? '')) hide(o);});
      const shadows=renderer.shadowMap.autoUpdate,last=renderer.getRenderTarget();
      renderer.shadowMap.autoUpdate=false;
      waterMirror.mirrorOn.value=0;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene,eye);
      renderer.setRenderTarget(last);
      renderer.shadowMap.autoUpdate=shadows;
      waterMirror.mirrorOn.value=1;
      for (const o of hidden) o.visible=true;
    },
    dispose() {waterMirror.mirrorOn.value=0;target.dispose();},
  };
}
