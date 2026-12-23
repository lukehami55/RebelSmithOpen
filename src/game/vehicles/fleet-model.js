// The face of a driven fleet vehicle: copies the physics pose into its fleet entry, works the
// lamps, wheels and door, and adds a dashboard for the view from the seat.
import * as THREE from 'three';
import {damp} from '../core/math.js';
import {SPECS} from './specs.js';
import {cabinOf,dashboard} from './cabin.js';
import {handTurn} from './grips.js';

export function createFleetModel(scene,entry,spec) {
  const body=SPECS[spec.type],seat=cabinOf(body);
  const eye=new THREE.Vector3(seat.x,seat.y-spec.cg,seat.z-spec.cgz);
  const cockpit=eye.clone().add(new THREE.Vector3(0,.032,-.115));
  const hood=new THREE.Vector3(0,seat.low-spec.cg+(body.bus?.72:.29),Math.min(body.front-.1,seat.foot+.025)-spec.cgz);
  const group=new THREE.Group(),dash=dashboard(spec,body,eye),levels={brake:0,reverse:0};
  group.name='Driven vehicle';
  group.add(dash.group);scene.add(group);
  dash.group.visible=false;
  const contact=new THREE.Matrix4(),up=new THREE.Vector3(0,1,0),normal=new THREE.Vector3(),yaw=new THREE.Quaternion();
  const origin=new THREE.Vector3(),q=new THREE.Quaternion();
  entry.q=[0,0,0,1];entry.hubs=[0,0,0,0];
  entry.wheelPoses=Array.from({length:4},()=>({}));
  return {
    group,entry,eye,cockpit,hood,paint:entry.paint,ready:true,loading:Promise.resolve(true),
    update(car,dt,{occupied=false,lights=false,ground=null,steer=0,wear=null,doorAngle=0,lost=0}={}) {
      const s=car.state;
      entry.who=occupied?.46:0;
      q.set(s.qx,s.qy,s.qz,s.qw);
      origin.set(0,-spec.cg,-spec.cgz).applyQuaternion(q);
      entry.x=s.x+origin.x;entry.y=s.y+origin.y;entry.z=s.z+origin.z;
      entry.q[0]=s.qx;entry.q[1]=s.qy;entry.q[2]=s.qz;entry.q[3]=s.qw;
      entry.yaw=car.heading();
      s.wheels.forEach((w,i)=>{
        entry.hubs[i]=car.attach-w.len+spec.cg;
        const pose=entry.wheelPoses[i];
        pose.steer=w.steer;pose.angle=w.angle;pose.spin=w.spin;
      });
      entry.steer=s.wheels[0].steer;entry.wheelAngle=s.wheels[2].angle;entry.spin=s.wheels[2].spin;
      entry.door=doorAngle;entry.lost=lost;
      if (wear) entry.wear.set(wear);
      levels.brake=damp(levels.brake,s.brake>.08 || s.handbrake?1:0,20,dt);
      const l=entry.lights;
      l.head=lights?1:occupied && (body.lamp?.day || entry.finish<(body.old?24:96))?.35:0;l.brake=levels.brake;l.reverse=s.gear===-1 && s.throttle>.05?1:0;l.turn=0;
      entry.airborne=!ground || s.airTime>.06;
      group.position.set(s.x,s.y,s.z);group.quaternion.copy(q);
      if (dash.group.visible) {dash.wheel.rotation.z=handTurn(steer);dash.read(s.speed,s.rpm);}
      if (ground) {
        normal.set(ground.nx,ground.ny,ground.nz).normalize();
        q.setFromUnitVectors(up,normal).multiply(yaw.setFromAxisAngle(up,entry.yaw));
        // The atlas is in body coordinates. The physics origin is midway
        // between axles, offset on tractors, vans and other asymmetric cabs.
        origin.set(0,0,-spec.cgz).applyQuaternion(q);
        contact.makeRotationFromQuaternion(q).setPosition(s.x+origin.x,ground.y+origin.y,s.z+origin.z);
        entry.contactMatrix=contact.elements;
      } else entry.contactMatrix=null;
    },
    /** Seen from the seat. */
    setInside(v) {dash.group.visible=v;},
    setHands:dash.setHands,
    dispose() {entry.who=0;entry.contactMatrix=null;entry.wheelPoses=null;scene.remove(group);dash.dispose();},
  };
}
