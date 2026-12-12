// The drone's model and rotors. Flight and collision: physics/flight.js.
import * as THREE from 'three';
import {damp} from './core/math.js';
import {createFlight} from './physics/flight.js';

export {createFlight};

export function createDrone({scene,world,assets}) {
  const flight=createFlight(world),s=flight.state,group=new THREE.Group(),tilt=new THREE.Group();
  group.name='Drone';group.rotation.order='YXZ';
  group.add(tilt);scene.add(group);
  let mixer=null,rise=0;
  const props=[];
  assets.load('drone-cesium.glb').then(gltf=>{
    if (!gltf) return;
    const model=gltf.scene,box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3()),k=1.35/Math.max(size.x,size.z);
    model.scale.setScalar(k);
    model.position.copy(c).multiplyScalar(-k);
    model.traverse(o=>{if (o.isMesh) {o.castShadow=o.receiveShadow=true;o.material.envMapIntensity=.8;}if (/^Prop/i.test(o.name)) props.push(o);});
    const disc=new THREE.CircleGeometry(.245/k,28).rotateX(-Math.PI/2),mat=new THREE.MeshBasicMaterial({color:0x8f9a9c,transparent:true,opacity:.085,depthWrite:false,side:THREE.DoubleSide});
    for (const p of props) {
      const m=new THREE.Mesh(disc,mat);
      p.geometry?.computeBoundingBox();
      m.position.y=p.geometry?.boundingBox?.max.y ?? 0;
      p.add(m);
    }
    tilt.add(model);
    if (gltf.animations.length) {mixer=new THREE.AnimationMixer(model);gltf.animations.forEach(a=>mixer.clipAction(a).play());}
  });
  return {
    ...flight,group,
    place(...args) {rise=0;flight.place(...args);},
    update(dt,input,yaw,opts) {
      // Horizontal acceleration is damped in flight. Ease into climb as well,
      // releasing faster so a tap still makes a small height correction.
      const want=input.rise || 0;
      rise=opts?.hover?0:damp(rise,want,want*rise>=0 && want?9:22,dt);
      flight.update(dt,{...input,rise},yaw,opts);
    },
    render(dt,active) {
      group.position.set(s.x,s.y,s.z);
      group.rotation.set(s.pitch,s.yaw,s.roll,'YXZ');
      s.spin=damp(s.spin,active?1:0,2,dt);
      if (mixer) mixer.update(dt*(4+s.spin*4+Math.hypot(s.vx,s.vz)*.05)*Math.min(1,s.spin+.0));
    },
    setVisible(v) {group.visible=v;},
    dispose() {scene.remove(group);group.traverse(o=>{if (o.isMesh) {o.geometry.dispose();o.material.dispose();}});},
  };
}
