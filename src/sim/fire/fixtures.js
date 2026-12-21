// What is set out for a round where the world has none in the picture: a hydrant at the kerb and a pair of gas bottles against a wall.
// The survey says where; these are drawn here, two draws in all, and gone when they are knocked off or have gone up.
import * as THREE from 'three';
import {at,box,merge,rod,tube,turned} from '../../render/props-shapes.js';
import {hydrant} from '../../render/props-furniture.js';

const MOST=6;
/** Two steel bottles as tall as a chest, side by side on a slab, piped to the wall behind them (-z). Metres. */
function bottles() {
  const steel='#d9d6cc',band='#b8402c',brass='#a8884a',parts=[box(1.02,.1,.52,'#8f8d85',0,.02,0)];
  for (const x of [-.235,.235]) {
    const body=turned([[.17,.07],[.192,.12],[.192,.86],[.192,.96,band],[.188,1.0],[.165,1.085],[.11,1.145],[.05,1.17]],steel,18,0,'top');
    // The collar that guards the valve, open toward the front, and the valve in it.
    const collar=new THREE.CylinderGeometry(.098,.104,.14,14,1,true,.7,4.9).toNonIndexed(),n=collar.attributes.position.count;
    collar.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(.52),3));collar.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2).fill(-1),2));
    parts.push(at(body,x,0,0),at(collar,x,1.2,0),rod([x,1.15,0],[x,1.26,0],.022,brass,8),rod([x-.05,1.262,0],[x+.05,1.262,0],.014,'#2e6b4a',6));
  }
  parts.push(tube([[-.235,1.22,0],[-.2,1.3,-.12],[0,1.34,-.2],[.2,1.3,-.12],[.235,1.22,0]],.013,brass,14,6),rod([0,1.34,-.2],[0,1.34,-.34],.016,brass,6),box(.16,.13,.1,'#7d8285',0,1.34,-.27));
  return merge(parts);
}

export function createFixtures({scene}) {
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.18,side:THREE.DoubleSide}),m=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),one=new THREE.Vector3(1,1,1),p=new THREE.Vector3(),none=new THREE.Matrix4().makeScale(0,0,0);
  const meshes={};
  for (const [kind,geometry] of [['hydrant',merge(hydrant())],['gas',bottles()]]) {
    const mesh=meshes[kind]=new THREE.InstancedMesh(geometry,material,MOST);
    Object.assign(mesh,{castShadow:true,receiveShadow:true,frustumCulled:false,count:0,name:'fire '+kind});
    scene.add(mesh);
  }
  return {
    /** list: hazards and hydrants of a plan; those with `set` ({yaw,y}) are ours to draw. */
    begin(list) {
      for (const mesh of Object.values(meshes)) mesh.count=0;
      for (const f of list) {
        const mesh=f.set && meshes[f.kind];
        if (!mesh || mesh.count>=MOST) continue;
        f.set.i=mesh.count++;
        mesh.setMatrixAt(f.set.i,m.compose(p.set(f.x,f.set.y,f.z),q.setFromAxisAngle(up,f.set.yaw),one));
      }
      for (const mesh of Object.values(meshes)) mesh.instanceMatrix.needsUpdate=true;
    },
    /** One of them is no longer there. */
    drop(f) {const mesh=meshes[f.kind];mesh.setMatrixAt(f.set.i,none);mesh.instanceMatrix.needsUpdate=true;},
    clear() {for (const mesh of Object.values(meshes)) mesh.count=0;},
  };
}
