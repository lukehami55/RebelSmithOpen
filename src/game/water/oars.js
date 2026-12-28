// The oars of a rowed boat: one geometry, posed in its lock by the phase of the stroke.
import * as THREE from 'three';
import {moves} from '../../render/moving.js';
import {SEATS} from './seats.js';

const IN=.6,OUT=1.5,LOCKS=SEATS.rowboat.locks;
const e=new THREE.Euler(0,0,0,'YXZ'),q=new THREE.Quaternion(),v=new THREE.Vector3(),one=new THREE.Vector3(1,1,1);

/** Loom along +x from the lock (inboard is -x), blade at the far end. */
export function oarGeometry() {
  const parts=[new THREE.CylinderGeometry(.022,.026,IN+OUT,7).rotateZ(Math.PI/2).translate((OUT-IN)/2,0,0),new THREE.CylinderGeometry(.018,.02,.17,7).rotateZ(Math.PI/2).translate(-IN-.06,0,0),new THREE.BoxGeometry(.56,.15,.016).translate(OUT+.24,0,0)];
  const p=[],n=[],ix=[];
  for (const g of parts) {const o=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);ix.push(...[...g.index.array].map(i=>i+o));}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);
  return g;
}
/** Sweep (+ toward the bow) and lift (+ blade up) of a stroke, and how far the blade is feathered. phase in turns. */
export function strokeOf(phase) {
  const t=(phase%1+1)%1,drive=t<.45,u=drive?t/.45:(t-.45)/.55,k=u*u*(3-2*u);
  // The rower faces aft: the blade goes in toward the bow and comes out toward the stern.
  return {sweep:drive?.62-1.2*k:-.58+1.2*k,lift:drive?-.34-.05*Math.sin(u*Math.PI):-.34+.40*Math.sin(Math.min(1,u*1.05)*Math.PI),feather:drive?0:Math.sin(u*Math.PI)};
}
/** Matrix of one oar in the hull's space. side: +1 port of the bow (+x), -1 the other. */
export function oarPose(phase,side,out=new THREE.Matrix4()) {
  const {sweep,lift,feather}=strokeOf(phase),l=LOCKS[side>0?0:1];
  // +x loom swung about the lock: sweep turns it toward +z.
  e.set(feather*1.4*side,side>0?-sweep:Math.PI+sweep,lift,'YZX');
  q.setFromEuler(e);
  return out.compose(v.set(l[0],l[1],l[2]),q,one);
}
/** Where the hand holds it, in the hull's space. */
export function gripOf(phase,side,out=new THREE.Vector3()) {
  return out.set(-IN-.04,0,0).applyMatrix4(oarPose(phase,side));
}
/** A kayak, canoe or board paddle along +y, its middle at the origin. */
export function paddleGeometry(long,both) {
  const blade=s=>new THREE.BoxGeometry(.17,.42,.014).translate(0,s*(long/2+.16),0),list=[new THREE.CylinderGeometry(.015,.015,long,5),blade(-1),...(both?[blade(1)]:[])],p=[],n=[],ix=[];
  for (const g of list) {const o=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);ix.push(...[...g.index.array].map(i=>i+o));}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);
  return g;
}
export const PADDLES={kayak:[2.1,true],canoe:[1.35,false],board:[1.75,false]};
/** What the player holds while paddling: update(boat) each frame, or update(null). */
export function createGear(scene,paddleOf) {
  const material=new THREE.MeshLambertMaterial({color:'#c9c2b0'}),group=new THREE.Group(),oar=oarGeometry(),pair=[1,-1].map(()=>new THREE.Mesh(oar,material)),paddles={};
  for (const mesh of pair) {mesh.matrixAutoUpdate=false;mesh.castShadow=true;group.add(mesh);}
  for (const [k,[long,both]] of Object.entries(PADDLES)) {paddles[k]=new THREE.Mesh(paddleGeometry(long,both),material);paddles[k].castShadow=true;group.add(paddles[k]);}
  group.visible=false;group.name='Paddles';scene.add(group);
  const held=moves(group,push=>push(group.position.x,group.position.y+.6,group.position.z,3));
  const inner=new THREE.Quaternion(),at={};
  return {
    update(boat,phase) {
      group.visible=Boolean(boat?.spec.oars);
      if (!group.visible) return;
      const pose=boat.seat.pose;
      group.position.set(boat.state.x,boat.state.y,boat.state.z);
      group.quaternion.set(boat.state.qx,boat.state.qy,boat.state.qz,boat.state.qw);
      pair.forEach((mesh,k)=>{mesh.visible=pose==='row';if (mesh.visible) oarPose(phase,k?-1:1,mesh.matrix);});
      for (const [k,mesh] of Object.entries(paddles)) {
        mesh.visible=pose===k;
        if (!mesh.visible) continue;
        paddleOf(k,phase,at);
        mesh.position.set(boat.seat.hip[0]+at.x,boat.seat.hip[1]+at.y,boat.seat.hip[2]+at.z);
        mesh.quaternion.copy(inner.setFromEuler(e.set(at.pitch,at.yaw,at.roll,'YXZ')));
      }
    },
    dispose() {held();scene.remove(group);oar.dispose();material.dispose();for (const m of Object.values(paddles)) m.geometry.dispose();},
  };
}
