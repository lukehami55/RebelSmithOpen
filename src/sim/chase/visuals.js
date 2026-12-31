// Rear-facing view from the pickup. Fleet owns the bodies, moving wheels, lights and shadows.
import * as THREE from 'three';
import {clamp,damp,lerp,smoothstep,wrap} from '../../game/core/math.js';
import {randomPaint} from '../../game/vehicles/fleet.js';
import {packWear} from '../../game/vehicles/wear.js';
import {bedLiner,cruisers,stripModel,undercarriage} from './fittings.js';
import {bodyOf} from './contact.js';

const RED=[.23,.012,.008],INK=[.009,.012,.019],WHITE=[.78,.8,.82];

export function createVisuals({stage,arena}) {
  const {scene,camera,fleet}=stage,fov=camera.fov;
  const bed=bedLiner(),lights=cruisers(),model=stripModel(),cars=new Map(),strips=new Map();
  const chassis=new Map();
  const eye=new THREE.Vector3(),origin=new THREE.Vector3(),rotation=new THREE.Euler(0,0,0,'YXZ'),q=new THREE.Quaternion();
  let clock=0,bump=0,lean=0,heading=0,turnRate=0,tilt=0,bank=0,frame=0,tracked=null;
  let fresh=true,left=null;

  function add(car) {
    const pickup=car.kind==='truck',police=car.kind==='police';
    const type=bodyOf(car);
    car.bodyType=type;
    const paint=car.paint ??= pickup?RED:car.variant==='motorcycle'?WHITE:police?INK:randomPaint(Math.random);
    const entry=fleet.add({type,paint,basePaint:paint});
    // Its officer is one of the people (people.js), not the plain rider that comes with it.
    if (car.variant==='motorcycle') entry.vacant=true;
    entry.q=[0,0,0,1];
    const detail=pickup?bed:police?lights.fit(type,entry.spec):null;
    if (detail) scene.add(detail);
    const record={entry,detail,speed:car.speed,height:car.y,seen:frame};
    cars.set(car,record);
    return record;
  }

  function drive(car,dt,health=100) {
    const record=cars.get(car) ?? add(car),{entry,detail}=record;
    record.seen=frame;
    const {x,z,yaw,pitch=0,roll=0,speed}=car;
    // The body and the eye ride the same suspension. Keep it close to
    // the measured surface on hills, even when a frame runs long.
    record.height=clamp(damp(record.height,car.y,16,dt),car.y-.12,car.y+.12);
    q.setFromEuler(rotation.set(pitch,yaw,roll));
    q.toArray(entry.q);
    if (car.tumbling) {
      // The fleet origin is on the road. Rotate the car about its middle,
      // so the lightbar and wheels follow the same arc as the body.
      const h=entry.spec.height*.5;
      origin.set(0,-h,0).applyQuaternion(q);
      origin.x+=x;origin.y+=car.y+car.lift+h;origin.z+=z;
    } else if (car.variant==='motorcycle') {
      // It leans about the line its tyres stand on.
      origin.set(x,record.height+(car.lift ?? 0),z);
      car.shownY=origin.y;
    } else {
      const lean=car.wreck?Math.abs(Math.sin(roll))*entry.spec.track*.5:0;
      origin.set(x,record.height+lean,z);
    }
    entry.x=origin.x;entry.y=origin.y;entry.z=origin.z;entry.yaw=yaw;
    entry.airborne=Boolean(car.tumbling && (!car.settled || Math.cos(roll)<0));
    entry.spin=speed/entry.spec.radius;
    entry.wheelAngle=(entry.wheelAngle+dt*entry.spin)%(Math.PI*2);
    entry.steer=car.steer ?? 0;
    const police=car.kind==='police';
    entry.lights.head=police?(car.damaged?.48:1):stage.sky.night;
    entry.lights.brake=record.speed-speed>2*dt?1:0;
    entry.lights.turn=police?3:car.yielding?1:0;
    record.speed=speed;
    if (car.kind==='truck') {
      bed.damage(health);
      if (entry.wear) entry.wear[1]=(100-health)*.009;
    } else if (car.crashed || car.exploded) {
      fleet.wreck(entry);
      if (car.exploded) {
        entry.wear[3]=packWear(.9,car.parts);
        entry.lost=car.spin<0?1:2;
      }
    } else if (car.struck && entry.wear) {
      entry.wear[0]=.72;entry.wear[1]=.6;
    } else if (car.damaged && entry.wear) entry.wear[0]=.36;
    if (detail) {
      detail.position.copy(origin);detail.quaternion.copy(q);
      detail.visible=!car.crashed && !car.exploded || car.variant==='motorcycle';
    }
    if (police && car.tumbling) {
      if (!record.base) {
        if (!chassis.has(entry.type)) chassis.set(entry.type,undercarriage(entry.spec));
        record.base=chassis.get(entry.type).clone();
        scene.add(record.base);
      }
      record.base.position.copy(origin);record.base.quaternion.copy(q);
      record.base.visible=!car.settled || Math.cos(roll)<0;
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
  function watch(dt,truck,focus,from,blend,throwing) {
    // Let an isolated skid play out. Use time to contact to break away
    // promptly if a second driver is already making a run at the truck.
    const gap=focus?Math.hypot(focus.x-truck.x,focus.z-truck.z):Infinity;
    const closing=Math.max(4,(focus?.speed ?? 0)-truck.speed);
    const dwell=throwing?0:(tracked?.halfTurns>=4 && tracked.tumbling?3.2:tracked?.tumbling?2.65:1.55)*smoothstep(0,2.6,(gap-8)/closing);
    if (tracked?.wreck && cars.has(tracked) && hold<dwell) {
      hold+=dt;
    } else {
      // Two side by side: the eye stays with the one it is on until the other is clearly nearer.
      if (!(tracked && !tracked.wreck && cars.has(tracked) && focus && focus!==tracked && focus.s<tracked.s+3.2 && truck.s-tracked.s<48)) tracked=focus;
      hold=0;
    }
    const {yaw,speed}=truck,s=Math.sin(yaw),c=Math.cos(yaw);
    let side=0,back=0;
    if (tracked) {
      // Look slightly ahead of a lane change, without amplifying a spin.
      const predict=tracked.wreck || throwing?0:.14;
      const x=tracked.x-truck.x+clamp(((tracked.vx ?? 0)-(truck.vx ?? 0))*predict,-.65,.65);
      const z=tracked.z-truck.z+clamp(((tracked.vz ?? 0)-(truck.vz ?? 0))*predict,-.65,.65);
      side=x*c-z*s;back=-x*s-z*c;
      // A motorcycle swings from side to side; the head does not swing with it.
      if (tracked.variant==='motorcycle' && !tracked.wreck) side*=.62;
    }
    const aim=tracked?clamp(Math.atan2(lean-side,Math.max(.3,back-1.4)),-1.34,1.34):0;
    lean=damp(lean,clamp(side*.11,-.49,.49),4.3,dt);
    // Track a world bearing. Damping a relative pan would pass every
    // steering correction straight through to the player before compensating.
    const first=fresh;
    if (first) {
      fresh=false;heading=yaw;
      left=from && {x:from.x-bed.position.x,y:from.y-bed.position.y,z:from.z-bed.position.z};
    }
    const error=wrap(yaw+aim-heading),rate=throwing?6:9,decay=Math.exp(-rate*dt);
    const step=(turnRate-rate*error)*dt;
    heading+=clamp(error+(step-error)*decay,-2.2*dt,2.2*dt);
    turnRate=clamp((turnRate-rate*step)*decay,-2.2,2.2);
    // Shake dies away independently of the truck's physical recovery from a ram.
    bump*=Math.exp(-5*dt);
    const pace=clamp(speed/26,0,1),rise=.005*pace*Math.sin(clock*10)+bump*.035*Math.sin(clock*34);
    eye.set(lean,2.18+rise,-1.4).applyQuaternion(bed.quaternion).add(bed.position);
    const range=Math.max(2.7,Math.hypot(side-lean,back-1.4));
    const down=tracked?Math.atan2(tracked.y+(tracked.lift ?? 0)+1.06-eye.y,range):truck.pitch ?? 0;
    const pitch=clamp(down*.75-.134,-.37,tracked?.tumbling?.23:.08);
    tilt=first?pitch:damp(tilt,pitch,6,dt);
    bank=damp(bank,clamp((truck.roll ?? 0)*.22+lean*.016,-.04,.04),5,dt);
    let facing=heading+bump*.014*Math.sin(clock*26),angle=tilt+rise*.2,roll=bank+bump*.022*Math.sin(clock*29);
    let lens=fov+3*pace;
    if (from && blend<1) {
      // Carry the opening's last view with the moving truck, then descend
      // over the cab. A fixed starting point would let it drive past the eye.
      const k=smoothstep(0,1,blend),lift=smoothstep(0,.94,blend);
      eye.x=lerp(bed.position.x+left.x,eye.x,lift);
      eye.z=lerp(bed.position.z+left.z,eye.z,lift);
      eye.y=lerp(bed.position.y+left.y,eye.y,k)+Math.sin(k*Math.PI)*.75;
      // The roof of the cab lies on the way.
      const ahead=(eye.x-bed.position.x)*s+(eye.z-bed.position.z)*c,over=smoothstep(-1.5,-.7,ahead)*(1-smoothstep(2.4,3.6,ahead));
      eye.y=Math.max(eye.y,bed.position.y+lerp(1.4,2.42,over));
      facing=from.yaw+wrap(facing-from.yaw)*smoothstep(.08,.92,blend);
      angle=lerp(from.pitch,angle,k)-Math.sin(k*Math.PI)*.16;
      roll*=k;lens=lerp(fov,lens,k);
    }
    camera.position.copy(eye);
    camera.rotation.set(angle,facing,roll,'YXZ');
    if (Math.abs(camera.fov-lens)>.01) {camera.fov=lens;camera.updateProjectionMatrix();}
    camera.updateMatrixWorld();
  }

  function prune() {
    for (const [car,{entry,detail,base,seen}] of cars) if (seen!==frame) {
      fleet.remove(entry);detail?.removeFromParent();base?.removeFromParent();cars.delete(car);
    }
    for (const [s,obj] of strips) if (obj.userData.seen!==frame) {
      obj.removeFromParent();strips.delete(s);
    }
  }

  return {
    update(dt,{truck,cars:traffic,strips:thrown,focus,health},arrivalPose=null,blend=1,follow=true) {
      frame++;clock+=dt;
      drive(truck,dt,health);
      for (const car of traffic) drive(car,dt);
      for (const s of thrown) strip(s);
      prune();
      const flash=lights.flash(stage.time.value);
      const distance=focus?Math.hypot(focus.x-truck.x,focus.z-truck.z):Infinity;
      bed.material.emissive.copy(flash).multiplyScalar(.055*(1-smoothstep(5,19,distance)));
      if (follow) watch(dt,truck,focus,arrivalPose,blend,thrown.some(s=>!s.deployed));
    },
    /** The truck's entry in the fleet, for its door. */
    door(car,angle) {const r=cars.get(car);if (r) r.entry.door=angle;},
    impact(strength) {bump=Math.max(bump,clamp(strength,0,1));},
    reset() {
      frame=0;fresh=true;left=null;prune();bed.damage(100);bed.material.emissive.set(0);
      clock=bump=lean=heading=turnRate=tilt=bank=hold=0;tracked=null;
      camera.fov=fov;camera.updateProjectionMatrix();
    },
  };
}
