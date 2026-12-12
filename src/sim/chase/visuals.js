// Rear-facing view from the pickup. Fleet owns the bodies, moving wheels, lights and shadows.
import * as THREE from 'three';
import {clamp,damp,lerp,smoothstep,wrap} from '../../game/core/math.js';
import {randomPaint} from '../../game/vehicles/fleet.js';
import {bedLiner,cruisers,stripModel} from './fittings.js';

const CIVILIANS=['sedan','suv','hatch','sedan','minivan','coupe','suv'];
const RED=[.36,.032,.012],INK=[.009,.012,.019];

export function createVisuals({stage,arena}) {
  const {scene,camera,fleet}=stage,fov=camera.fov;
  const bed=bedLiner(),lights=cruisers(),model=stripModel(),cars=new Map(),strips=new Map();
  const eye=new THREE.Vector3(),rotation=new THREE.Euler(0,0,0,'YXZ'),q=new THREE.Quaternion();
  let clock=0,bump=0,lean=0,heading=0,turnRate=0,tilt=0,bank=0,serial=0,frame=0,tracked=null;
  let approachDistance=0,approachHeight=0;

  function add(car) {
    const pickup=car.kind==='truck',police=car.kind==='police';
    const type=pickup?'pickup':police?'police':CIVILIANS[serial++%CIVILIANS.length];
    const entry=fleet.add({type,paint:pickup?RED:police?INK:randomPaint(Math.random)});
    entry.q=[0,0,0,1];
    const detail=pickup?bed:police?lights.root.clone():null;
    if (detail) scene.add(detail);
    const record={entry,detail,speed:car.speed,height:car.y,seen:frame};
    cars.set(car,record);
    return record;
  }

  function drive(car,dt) {
    const record=cars.get(car) ?? add(car),{entry,detail}=record;
    record.seen=frame;
    const {x,z,yaw,pitch=0,roll=0,speed}=car;
    // The body and the eye ride the same suspension. Keep it close to
    // the measured surface on hills, even when a frame runs long.
    const y=record.height=clamp(damp(record.height,car.y,16,dt),car.y-.12,car.y+.12);
    q.setFromEuler(rotation.set(pitch,yaw,roll));
    q.toArray(entry.q);
    entry.x=x;entry.y=y;entry.z=z;entry.yaw=yaw;
    entry.spin=speed/entry.spec.radius;
    entry.wheelAngle=(entry.wheelAngle+dt*entry.spin)%(Math.PI*2);
    entry.steer=car.steer ?? 0;
    const police=car.kind==='police';
    entry.lights.head=police?1:stage.sky.night;
    entry.lights.brake=record.speed-speed>2*dt?1:0;
    entry.lights.turn=police?3:0;
    record.speed=speed;
    if (car.crashed) fleet.wreck(entry);
    if (detail) {
      detail.position.set(x,y,z);detail.quaternion.copy(q);
      detail.visible=!car.crashed;
    }
  }

  function strip(s) {
    let object=strips.get(s);
    if (!object) {
      object=model.clone();
      strips.set(s,object);scene.add(object);
    }
    object.userData.seen=frame;
    object.position.set(s.x,s.y,s.z);
    object.scale.x=s.width/3.1;
    if (s.deployed) {
      // On a crowned road the far end of a level strip would vanish into the pavement.
      const g=arena.view.groundAt(s.x,s.z,s.y+.35),sin=Math.sin(s.yaw),cos=Math.cos(s.yaw);
      const slope=g && g.ny>.7?Math.atan2(g.nz*sin-g.nx*cos,g.ny):0;
      object.rotation.set(0,s.yaw,slope,'YXZ');
    } else {
      const spin=Math.sin(s.age*10);
      object.rotation.set(.4*spin,s.yaw,.35*spin,'YXZ');
    }
  }

  // Turn the head toward the leading cruiser, then lean on the corresponding bed rail.
  // When that driver loses control, let the eye follow the skid for a beat.
  let hold=0;
  function watch(dt,truck,focus,from,blend) {
    // Let a lone wreck reach the kerb, but return sooner if the next car is closing.
    if (tracked?.wreck && cars.has(tracked) && hold<(focus?.55:1.35)) {
      hold+=dt;
    } else {tracked=focus;hold=0;}
    const {yaw,speed}=truck,s=Math.sin(yaw),c=Math.cos(yaw);
    let side=0,back=0;
    if (tracked) {
      const x=tracked.x-truck.x,z=tracked.z-truck.z;
      side=x*c-z*s;back=-x*s-z*c;
    }
    const aim=tracked?clamp(Math.atan2(lean-side,Math.max(.3,back-1.4)),-1.34,1.34):0;
    lean=damp(lean,clamp(side*.11,-.49,.49),4.3,dt);
    // Track a world bearing. Damping a relative pan would pass every
    // steering correction straight through to the player before compensating.
    if (frame===1) {
      heading=yaw;
      if (from) {
        approachDistance=(from.x-truck.x)*s+(from.z-truck.z)*c;
        approachHeight=from.y-truck.y;
      }
    }
    const error=wrap(yaw+aim-heading),rate=9,decay=Math.exp(-rate*dt);
    const step=(turnRate-rate*error)*dt;
    heading+=clamp(error+(step-error)*decay,-2.2*dt,2.2*dt);
    turnRate=clamp((turnRate-rate*step)*decay,-2.2,2.2);
    // Shake dies away independently of the truck's physical recovery from a ram.
    bump*=Math.exp(-5*dt);
    const pace=clamp(speed/26,0,1),rise=.005*pace*Math.sin(clock*10)+bump*.035*Math.sin(clock*34);
    eye.set(lean,2.18+rise,-1.4).applyQuaternion(bed.quaternion).add(bed.position);
    const range=Math.max(2.7,Math.hypot(side-lean,back-1.4));
    const down=tracked?Math.atan2(tracked.y+1.06-eye.y,range):truck.pitch ?? 0;
    const pitch=clamp(down*.75-.134,-.37,.08);
    tilt=frame===1?pitch:damp(tilt,pitch,6,dt);
    bank=damp(bank,clamp((truck.roll ?? 0)*.35+lean*.024,-.06,.06),5,dt);
    let facing=heading+bump*.014*Math.sin(clock*26),angle=tilt+rise*.2,roll=bank+bump*.022*Math.sin(clock*29);
    let lens=fov+3*pace;
    if (from && blend<1) {
      // Carry the model's last view with the moving truck, then descend
      // over the cab. A fixed starting point would let it drive past the eye.
      const k=smoothstep(0,1,blend),lift=smoothstep(0,.9,blend);
      eye.x=lerp(bed.position.x+s*approachDistance,eye.x,lift);
      eye.z=lerp(bed.position.z+c*approachDistance,eye.z,lift);
      eye.y=lerp(bed.position.y+approachHeight,eye.y,k)+Math.sin(k*Math.PI)*.5;
      angle=lerp(from.pitch,angle,k)-Math.sin(k*Math.PI)*.24;
      roll*=k;lens=lerp(fov,lens,k);
    }
    camera.position.copy(eye);
    camera.rotation.set(angle,facing,roll,'YXZ');
    if (Math.abs(camera.fov-lens)>.01) {camera.fov=lens;camera.updateProjectionMatrix();}
    camera.updateMatrixWorld();
  }

  function prune() {
    for (const [car,{entry,detail,seen}] of cars) if (seen!==frame) {
      fleet.remove(entry);detail?.removeFromParent();cars.delete(car);
    }
    for (const [s,obj] of strips) if (obj.userData.seen!==frame) {
      obj.removeFromParent();strips.delete(s);
    }
  }

  return {
    update(dt,{truck,cars:traffic,strips:thrown,focus},arrivalPose=null,blend=1) {
      frame++;clock+=dt;
      drive(truck,dt);
      for (const car of traffic) drive(car,dt);
      for (const s of thrown) strip(s);
      prune();
      const flash=lights.flash(stage.time.value);
      const distance=focus?Math.hypot(focus.x-truck.x,focus.z-truck.z):Infinity;
      bed.material.emissive.copy(flash).multiplyScalar(.055*(1-smoothstep(5,19,distance)));
      watch(dt,truck,focus,arrivalPose,blend);
    },
    impact(strength) {bump=Math.max(bump,clamp(strength,0,1));},
    reset() {
      frame=0;prune();
      clock=bump=lean=heading=turnRate=tilt=bank=serial=hold=0;tracked=null;
      camera.fov=fov;camera.updateProjectionMatrix();
    },
  };
}
