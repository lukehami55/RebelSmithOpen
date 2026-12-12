import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {MAX_DROPS,POWERS} from './survival.js';

export function createCases(scene) {
  const group=new THREE.Group(),parts=[];
  const box=(x,y,z,w,h,d,r,tint)=>{
    const g=new RoundedBoxGeometry(w,h,d,1,r).translate(x,y,z);
    const colors=new Float32Array(g.attributes.position.count*3),color=new THREE.Color(tint);
    for(let i=0;i<colors.length;i+=3) color.toArray(colors,i);
    g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    parts.push(g);
  };
  box(0,.113,0,.55,.207,.35,.029,0x383e37);
  box(0,.216,0,.56,.037,.355,.013,0x767862);
  for (const side of [-1,1]) {
    box(side*.188,.124,0,.048,.244,.371,.014,0x1b201d);
    for(const z of [-.186,.186]) box(side*.188,.16,z,.052,.069,.015,.005,0x858680);
    box(side*.063,.25,0,.017,.054,.025,.004,0x1f2620);
  }
  box(0,.279,0,.135,.018,.025,.005,0x373c38);
  const shell=mergeGeometries(parts);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.18});
  const signal=mergeGeometries([
    ...[-.181,.181].map(z=>new THREE.BoxGeometry(.24,.035,.006).translate(0,.139,z)),
    new THREE.RingGeometry(.43,.445,48).rotateX(-Math.PI/2).translate(0,.027,0),
    ...[-1,1].map(s=>new THREE.BoxGeometry(.12,.022,.025).rotateZ(s*.58).translate(s*.046,.53,0)),
  ]);
  const cases=Array.from({length:MAX_DROPS},()=>{
    const mesh=new THREE.Mesh(shell,material);
    mesh.castShadow=mesh.receiveShadow=true;
    const beacon=new THREE.Mesh(signal,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide}));
    mesh.add(beacon);mesh.visible=false;group.add(mesh);
    return {mesh,beacon};
  });
  scene.add(group);
  return {
    draw(drops) {
      cases.forEach(({mesh,beacon},i)=>{
        const item=drops[i];
        mesh.visible=!!item;
        if(!item) return;
        mesh.position.set(item.x,item.y,item.z);
        mesh.rotation.y=item.id*2.4;
        beacon.material.color.setHex(POWERS[item.kind].color).multiplyScalar(1.65);
        beacon.material.opacity=.77+.22*Math.sin(item.ttl*(item.ttl<5?13:4));
      });
    },
    dispose() {
      scene.remove(group);shell.dispose();material.dispose();signal.dispose();
      cases.forEach(({beacon})=>beacon.material.dispose());
    },
  };
}
