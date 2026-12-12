import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Cosmetic energy cells for the three arcade guns. Both camera views share the same local frame.
export function energyCells(parent,prepare=m=>m) {
  let mesh=null,style=-1;
  function clear() {
    if (!mesh) return;
    parent.remove(mesh);
    mesh.geometry.dispose();mesh.material.dispose();mesh=null;
  }
  return {
    update(w) {
      const next=w?.energy ?? -1;
      if (next!==style) {
        clear();style=next;
        if (style<0) return;
        const parts=[];
        if (style===0) {
          for (const x of [-.033,.033]) for (let i=0;i<6;i++) {
            parts.push(new THREE.BoxGeometry(.004,.006,.022).translate(x,.028,-.36+i*.03));
          }
        } else if (style===1) {
          for (let i=0;i<7;i++) parts.push(new THREE.TorusGeometry(.043,.002,6,20).translate(0,.024,-.44+i*.032));
        } else {
          for (let i=0;i<6;i++) parts.push(new THREE.OctahedronGeometry(.012).scale(.8,.8,4.8)
            .translate(.045,0,0).rotateZ(i*Math.PI/3).translate(0,.02,-.39));
        }
        mesh=new THREE.Mesh(mergeGeometries(parts),prepare(new THREE.MeshBasicMaterial({color:w.glow})));
        mesh.frustumCulled=false;mesh.renderOrder=21;
        parent.add(mesh);
      }
      if (mesh) mesh.material.color.setHex(w.glow).multiplyScalar(w.reloading?.12:.52+w.recoil*1.8);
    },
    dispose:clear,
  };
}
