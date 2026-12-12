// Moving scenery lives with the tile but outside the world's static triangle index.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {Build,COLOURS} from './builder.js';
import {linear} from './palette.js';
import {ridePose} from './ride.js';

function carriage() {
  const b=new Build(380),gold=linear('#ffb321'),red=linear('#ba3022'),dark=COLOURS.black;
  const box=(u,v,w,d,lo,hi,c)=>b.box(u,v,1,0,w,d,lo,hi,c,0,{bottom:true});
  box(0,0,1.05,.84,.24,.43,red);
  box(.94,0,.13,.85,.42,.98,gold);
  for (const side of [-1,1]) {
    box(0,side*.82,1.04,.05,.43,.86,gold);
    box(0,side*.82,1.04,.055,.61,.73,red);
    for (const u of [-.66,.4]) {
      box(u,side*.76,.18,.09,.11,.27,dark);
      const z=side*.37,skin=linear(side<0?'#a46d4d':'#dbac82');
      box(u-.18,z,.07,.31,.44,1.18,dark);
      box(u+.04,z,.15,.21,.67,1.2,linear(u<0?'#358da9':'#e7dfcb'));
      box(u+.05,z,.115,.112,1.2,1.46,skin);
      box(u+.03,z,.125,.12,1.4,1.49,COLOURS.brown);
      box(u+.24,z,.22,.19,.58,.74,dark);
      for (const arm of [-.21,.21]) b.bar([u+.04,1.13,z+arm],[u+.33,.92,z+arm],.052,skin);
      box(u+.34,z,.045,.38,.88,.97,dark);
    }
  }
  const p=b.packet(),g=new THREE.BufferGeometry();
  for (const [name,array,size] of [['position',p.position,3],['normal',p.normal,3],['color',p.color,3],['uv',p.uv,2],['aBuild',p.extra.aBuild.array,2]]) {
    g.setAttribute(name,new THREE.BufferAttribute(array,size,name==='normal' || name==='color'));
  }
  g.setIndex(new THREE.BufferAttribute(p.index,1));
  g.computeBoundingSphere();
  return g;
}

export function installRides(group,rides,material) {
  for (const ride of rides) {
    const mesh=new THREE.Mesh(carriage(),material);
    mesh.userData.packet={material:'recBuild',lod:'near'};
    mesh.geometry.attributes.position.onUpload(()=>{mesh.userData.sent=true;});
    mesh.receiveShadow=true;
    mesh.updateMatrix=function() {
      const p=ridePose(ride,env.uTime.value,env.uNight.value);
      this.position.set(p.x,p.y,p.z);
      this.rotation.set(0,-Math.atan2(p.dz,p.dx),Math.atan2(p.dy,Math.hypot(p.dx,p.dz)),'YXZ');
      THREE.Object3D.prototype.updateMatrix.call(this);
    };
    group.add(mesh);
  }
}
