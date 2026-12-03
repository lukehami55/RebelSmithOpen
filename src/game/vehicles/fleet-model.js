// The face of a driven fleet vehicle: copies the physics pose into its fleet entry, works the
// lamps, wheels and door, and adds a dashboard for the view from the seat.
import * as THREE from 'three';
import {damp} from '../core/math.js';

function dashboard(spec) {
  const g=new THREE.Group(),dark=new THREE.MeshStandardMaterial({color:0x141517,roughness:.8}),trim=new THREE.MeshStandardMaterial({color:0x26282b,roughness:.55,metalness:.2});
  const half=spec.width/2-.12,[ex,ey,ez]=spec.eye;
  const box=(w,h,d,x,y,z,m=dark,rx=0)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.rotation.x=rx;g.add(q);return q;};
  box(half*2,.26,.5,0,ey-.5,ez+.78);
  box(half*2,.05,.62,0,ey-.36,ez+.84,trim,-.06);
  box(.46,.16,.2,ex,ey-.34,ez+.62,trim);
  box(.34,.2,.06,0,ey-.4,ez+.52,trim);
  box(half*2,.06,.22,0,ey+.19,ez+.42); // header above the glass
  for (const s of [-1,1]) {const p=box(.07,.75,.08,s*(half+.02),ey-.12,ez+.62,dark,-.55);p.rotation.z=s*.12;}
  const wheel=new THREE.Group(),ring=new THREE.Mesh(new THREE.TorusGeometry(.185,.016,8,28),dark);
  wheel.add(ring);
  for (const a of [0,2.1,-2.1]) {const s=new THREE.Mesh(new THREE.BoxGeometry(.03,.18,.018),trim);s.position.set(Math.sin(a)*.09,-Math.cos(a)*.09,0);s.rotation.z=a;wheel.add(s);}
  wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.03,16).rotateX(Math.PI/2),trim));
  const holder=new THREE.Group();
  holder.position.set(ex,ey-.3,ez+.42);holder.rotation.x=-.42;holder.add(wheel);g.add(holder);
  g.traverse(o=>{if (o.isMesh) {o.castShadow=false;o.receiveShadow=true;}});
  return {group:g,wheel,dispose() {g.traverse(o=>o.geometry?.dispose());dark.dispose();trim.dispose();}};
}

export function createFleetModel(scene,entry,spec) {
  const group=new THREE.Group(),dash=dashboard(spec),levels={brake:0,reverse:0};
  group.name='Driven vehicle';
  group.add(dash.group);scene.add(group);
  dash.group.visible=false;
  const origin=new THREE.Vector3(),q=new THREE.Quaternion();
  entry.q=[0,0,0,1];entry.hubs=[0,0,0,0];
  return {
    group,entry,eye:{x:spec.eye[0],y:spec.eye[1],z:spec.eye[2]},hood:{x:spec.hood[0],y:spec.hood[1],z:spec.hood[2]},paint:entry.paint,ready:true,loading:Promise.resolve(true),
    update(car,dt,{lights=false,steer=0,wear=null,doorAngle=0,lost=0}={}) {
      const s=car.state;
      q.set(s.qx,s.qy,s.qz,s.qw);
      origin.set(0,-spec.cg,-spec.cgz).applyQuaternion(q);
      entry.x=s.x+origin.x;entry.y=s.y+origin.y;entry.z=s.z+origin.z;
      entry.q[0]=s.qx;entry.q[1]=s.qy;entry.q[2]=s.qz;entry.q[3]=s.qw;
      entry.yaw=car.heading();
      s.wheels.forEach((w,i)=>{entry.hubs[i]=car.attach-w.len+spec.cg;});
      entry.steer=s.wheels[0].steer;entry.wheelAngle=s.wheels[2].angle;entry.spin=s.wheels[2].spin;
      entry.door=doorAngle;entry.lost=lost;
      if (wear) entry.wear.set(wear);
      levels.brake=damp(levels.brake,s.brake>.08 || s.handbrake?1:0,20,dt);
      const l=entry.lights;
      l.head=lights?1:0;l.brake=levels.brake;l.reverse=s.gear===-1 && s.throttle>.05?1:0;l.turn=0;
      entry.airborne=s.airTime>.15;
      group.position.set(s.x,s.y,s.z);group.quaternion.copy(q);
      dash.wheel.rotation.z=steer*5.2;
    },
    /** Seen from the seat. */
    setInside(v) {dash.group.visible=v;},
    dispose() {scene.remove(group);dash.dispose();},
  };
}
