import {Box3,Frustum,Matrix4,Vector3} from 'three';

const LIMIT=12000000,GRACE=1500;

/** Falling pieces and mounds have separate lives. Only discard the pieces. */
export function createRetention(wreck,effects) {
  const fallen=[],views=[],matrix=new Matrix4(),eye=new Vector3(),back=new Vector3(),corner=new Vector3();
  let checkHidden=false,last=-Infinity;
  function keepFew(key,handle) {
    if (!handle) return;
    fallen.push({key,handle});
    checkHidden=true;
  }
  function remove(i) {
    fallen[i].handle.remove();
    fallen.splice(i,1);
  }
  function view(i,camera) {
    const frustum=views[i] ??= new Frustum();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  }
  // Baked vertices are in world space. The flight box encloses pivots only,
  // so use the actual geometry bounds, retained even after upload.
  function distant(f,n) {
    const h=f.handle;
    if (!h.done || !h.baked && !h.aloft?.length || !h.meshes.length) return false;
    if (!f.box) {
      const box=new Box3();
      for (const m of h.meshes) {
        if (!m.geometry.boundingBox) return false;
        box.union(m.geometry.boundingBox);
      }
      if (box.isEmpty()) return false;
      f.box=box.expandByScalar(60);
    }
    const {box}=f;
    if (!(box.distanceToPoint(eye)>500)) return false;
    for (let i=0;i<n;i++) if (views[i].intersectsBox(box)) return false;
    // Leave a full half-space for turns, even with a narrow field of view.
    corner.set(back.x>0?box.min.x:box.max.x,back.y>0?box.min.y:box.max.y,back.z>0?box.min.z:box.max.z);
    return corner.sub(eye).dot(back)>0;
  }
  // Once per picture, even when several simulation slices ran. Drain the
  // usual hidden-tile sweep first, with the same one-removal budget.
  function afterDraw({target,camera,secondary}) {
    if (!fallen.length) return;
    const vertices=wreck.vertices;
    if (checkHidden) {
      if (fallen.length>12 || vertices>900000) for (let i=0;i<fallen.length;i++) {
        const h=fallen[i].handle;
        if (!h.done || effects.eye.distanceTo(h.centre)<260 || h.meshes.some(m=>m.parent?.visible)) continue;
        last=-Infinity;
        return remove(i);
      }
      checkHidden=false;
    }
    if (vertices<=LIMIT || secondary) {last=-Infinity;return;}
    // Include every sun cascade, even a cached map not redrawn this frame.
    let n=0;
    view(n++,camera);
    for (const light of target.children) if (light.isLight && light.castShadow) {
      if (!light.isDirectionalLight || !light.shadow.map) {last=-Infinity;return;}
      view(n++,light.shadow.camera);
    }
    eye.setFromMatrixPosition(camera.matrixWorld);
    back.setFromMatrixColumn(camera.matrixWorld,2);
    const now=performance.now(),restart=now-last>250;
    last=now;
    let oldest=-1;
    for (let i=0;i<fallen.length;i++) {
      const f=fallen[i];
      if (!distant(f,n)) f.since=null;
      else if (restart || f.since==null) f.since=now;
      else if (oldest<0 && now-f.since>=GRACE) oldest=i;
    }
    if (oldest>=0) remove(oldest);
  }
  return {fallen,keepFew,afterDraw};
}
