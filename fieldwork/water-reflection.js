import {Box3,DoubleSide,Frustum,Matrix4,MeshLambertMaterial,PerspectiveCamera,Plane,Vector3,Vector4,WebGLRenderTarget} from '../vendor/three.module.js';

const maxDistance=370;
const maxHeight=158;
const up=new Vector3(0,1,0);

export function mirrorCamera(camera,mirror,height) {
  const position=camera.getWorldPosition(new Vector3());
  const forward=camera.getWorldDirection(new Vector3()).reflect(up);
  const orientation=camera.getWorldQuaternion(mirror.quaternion);
  mirror.position.set(position.x,2*height-position.y,position.z);
  mirror.up.copy(up).applyQuaternion(orientation).reflect(up);
  mirror.lookAt(mirror.position.clone().add(forward));
  mirror.updateMatrixWorld(true);
  mirror.projectionMatrix.copy(camera.projectionMatrix);

  // Clip the reflection at the mapped water level. Terrain and objects below
  // that plane cannot occlude the sky or appear in the reflected landscape.
  const plane=new Plane(up.clone(),-height+.035).applyMatrix4(mirror.matrixWorldInverse);
  const clip=new Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const matrix=mirror.projectionMatrix.elements;
  const q=new Vector4((Math.sign(clip.x)+matrix[8])/matrix[0],(Math.sign(clip.y)+matrix[9])/matrix[5],-1,(1+matrix[10])/matrix[14]);
  const projection=clip.dot(q);
  if (projection<=.00001) return false;
  clip.multiplyScalar(2/projection);
  matrix[2]=clip.x;
  matrix[6]=clip.y;
  matrix[10]=clip.z+1-.001;
  matrix[14]=clip.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  return true;
}

export function createWaterReflection(renderer,scene,sky,grass,uniforms) {
  const mirror=new PerspectiveCamera(), target=new WebGLRenderTarget(256,144,{depthBuffer:true});
  const colored=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
  const solid=new MeshLambertMaterial({color:'#827768',side:DoubleSide});
  const cutouts=new WeakMap();
  const view=new Matrix4(), frustum=new Frustum(), bounds=new Box3();
  const renderedFrom=new Vector3(), renderedLook=new Vector3(), forward=new Vector3();
  const lastPosition=new Vector3(), lastLook=new Vector3();
  let lastRender=-Infinity,lastMotion=-Infinity,level=null,phase=0,dirty=true,unavailable;
  let passes=0,maxMs=0;
  uniforms.reflectionMap.value=target.texture;

  function reflectionMaterial(mesh) {
    const source=mesh.material;
    if (!source.map || !source.alphaTest) return mesh.geometry.attributes.color ? colored : solid;
    if (!cutouts.has(source)) {
      cutouts.set(source,new MeshLambertMaterial({map:source.map,color:source.color,vertexColors:source.vertexColors,
        side:source.side,alphaTest:source.alphaTest}));
    }
    return cutouts.get(source);
  }

  function findLevel(camera,items) {
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(view);
    const {x,y,z}=camera.position;
    let chosen=null,score=Infinity;
    for (const item of items) {
      if (!item.waterMesh?.visible || !item.group.visible) continue;
      const [w,n,e,s]=item.bounds;
      for (const {box,level:height} of item.waterMesh.userData.waterPlanes) {
        const altitude=y-height;
        if (altitude<.35 || altitude>maxHeight) continue;
        const [a,b,c,d]=box;
        const west=Math.max(w,a),north=Math.max(n,b),east=Math.min(e,c),south=Math.min(s,d);
        if (west>=east || north>=south) continue;
        const distance=Math.hypot(Math.max(west-x,0,x-east),Math.max(north-z,0,z-south));
        if (distance>maxDistance) continue;
        bounds.min.set(west,height-.25,north);
        bounds.max.set(east,height+.25,south);
        if (!frustum.intersectsBox(bounds)) continue;
        const area=(east-west)*(south-north);
        const rank=distance+altitude*.16-Math.min(35,Math.sqrt(area)*.27) - (level!==null && Math.abs(height-level)<.18?14:0);
        if (rank<score) {chosen=height;score=rank;}
      }
    }
    return chosen;
  }

  function draw(camera,height,items,side) {
    if (!mirrorCamera(camera,mirror,height)) return false;
    const previousTarget=renderer.getRenderTarget();
    const pendingShadows=renderer.shadowMap.needsUpdate;
    const shadowsEnabled=renderer.shadowMap.enabled;
    const grassWasVisible=grass.visible;
    const hidden=[], swapped=[];
    target.setSize(side,Math.max(96,Math.round(side/camera.aspect)));
    const {x,z}=camera.position;
    for (const item of items) {
      if (!item.group?.visible) continue;
      const [w,n,e,s]=item.bounds;
      const gap=Math.hypot(Math.max(w-x,0,x-e),Math.max(n-z,0,z-s));
      const object=gap>maxDistance+90?item.group:item.waterMesh;
      if (object?.visible) {object.visible=false;hidden.push(object);}
      item.group.traverseVisible(mesh=>{
        if (!mesh.isMesh) return;
        if (mesh.material.opacity<.5) {mesh.visible=false;hidden.push(mesh);return;}
        swapped.push([mesh,mesh.material]);
        mesh.material=reflectionMaterial(mesh);
      });
    }
    grass.visible=false;
    renderer.shadowMap.enabled=false;
    renderer.shadowMap.needsUpdate=false;
    sky.position.copy(mirror.position);
    try {
      renderer.setRenderTarget(target);
      renderer.render(scene,mirror);
    } finally {
      renderer.setRenderTarget(previousTarget);
      sky.position.copy(camera.position);
      renderer.shadowMap.enabled=shadowsEnabled;
      renderer.shadowMap.needsUpdate=pendingShadows;
      grass.visible=grassWasVisible;
      for (const object of hidden) object.visible=true;
      for (const [mesh,material] of swapped) mesh.material=material;
    }
    uniforms.reflectionMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    uniforms.reflectionHeight.value=height;
    return true;
  }

  return {
    update(camera,items,{now,frameEstimate,paused,sceneChanged,busy=false}) {
      if (unavailable) return;
      dirty=dirty || sceneChanged;
      camera.updateMatrixWorld();
      camera.getWorldDirection(forward);
      if (lastPosition.distanceToSquared(camera.position)>.045 || lastLook.dot(forward)<.9994) lastMotion=now;
      lastPosition.copy(camera.position);
      lastLook.copy(forward);
      const chosen=findLevel(camera,items);
      const stressed=frameEstimate>35;
      const canRender=!paused && !busy && (!stressed || now-lastMotion>550);
      const moved=renderedFrom.distanceTo(camera.position), turned=renderedLook.dot(forward);
      const samePlane=chosen!==null && level!==null && Math.abs(chosen-level)<.18;
      const interval=stressed?950:180;
      if (chosen!==null && canRender && now-lastRender>interval && (!samePlane || moved>.65 || turned<.9985 || dirty)) {
        try {
          const began=performance.now();
          const side=stressed?256:frameEstimate<23?512:384;
          if (draw(camera,chosen,items,side)) {
            passes++;
            maxMs=Math.max(maxMs,performance.now()-began);
            renderedFrom.copy(camera.position);
            renderedLook.copy(forward);
            level=chosen;
            if (!samePlane) phase=0;
            dirty=false;
          }
        } catch (error) {
          unavailable=error.message;
          uniforms.reflectionStrength.value=0;
          return;
        }
        lastRender=now;
      }
      const distance=renderedFrom.distanceTo(camera.position);
      const stability=Math.max(0,1-distance/11)*Math.max(0,Math.min(1,(renderedLook.dot(forward)-.91)/.075));
      const available=chosen!==null && level!==null && Math.abs(chosen-level)<.18;
      phase=available?Math.min(1,phase+.34):0;
      uniforms.reflectionStrength.value=phase*stability;
    },
    reset() {
      level=null;
      phase=0;
      lastRender=-Infinity;
      dirty=true;
      uniforms.reflectionStrength.value=0;
      passes=0;
      maxMs=0;
    },
    stats() {
      return {active:uniforms.reflectionStrength.value>.02,passes,maxMs,unavailable};
    },
  };
}
