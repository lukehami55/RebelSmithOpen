// Ambient traffic: spawning out of sight, driving, collisions, damage, and the poses the
// fleet renderer draws. Parked cars that get hit join in as loose vehicles.
import * as THREE from 'three';
import {createLaneIndex} from './traffic/lanes.js';
import {drive,indexCars,lateral,chooseNext} from './traffic/driver.js';
import {randomPaint,randomType,SPECS} from './vehicles/fleet.js';
import {rng} from '../core/rng.js';
import {clamp,damp,dampAngle,wrap} from './core/math.js';
import {discOverlap} from './physics/shapes.js';
import {clearFraction} from './camera.js';

const p={x:0,y:0,z:0,dx:0,dz:0,i:0},b={x:0,y:0,z:0,dx:0,dz:0,i:0},hit={depth:0,nx:0,nz:0,px:0,pz:0};
const FAR=610,NEAR_POSE=170;

export function createTraffic({world,fleet,effects,events,camera,density=1}) {
  const index=createLaneIndex(),cars=[],R=rng(20260),frustum=new THREE.Frustum(),pm=new THREE.Matrix4(),sphere=new THREE.Sphere(new THREE.Vector3(),4),bodies=[],loose=new Set();
  let id=0,seeded=false,horn=0,alarm=0,alarmX=0,alarmZ=0,frame=0,enabled=true;
  const target=()=>Math.round(44*density);

  const inView=(x,y,z,r=5)=>{sphere.center.set(x,y+1,z);sphere.radius=r;return frustum.intersectsSphere(sphere);};
  /** Could the player see something appear here now? */
  function visible(x,y,z) {
    const c=camera.position,d=Math.hypot(x-c.x,z-c.z);
    if (d>FAR) return false;
    if (!inView(x,y,z,7)) return d<70;
    const eye={x:c.x,y:c.y,z:c.z};
    // Occluded only if roof and sills are both hidden.
    return clearFraction(world,eye,{x,y:y+2,z},.01)>=1 || clearFraction(world,eye,{x,y:y+.6,z},.01)>=1;
  }
  function make(lane,s) {
    const type=lane.speed>18 || R()<.94?randomType(R):'sedan',spec=SPECS[type];
    const len=spec.front-(spec.cargo?spec.cargo[0]:spec.rear);
    const car={id:++id,lane,prev:lane.prevLanes[0] ?? null,next:null,s,v:lane.speed*.8,a:0,len,spec,type,style:.86+R()*.26,stopped:0,wait:0,think:R()*2,turn:0,latT:0,latTime:1,latFrom:0,mode:'drive',hp:100,
      x:0,y:0,z:0,yaw:0,pitch:0,roll:0,vx:0,vz:0,wy:0,length:len,width:spec.width,height:spec.height,mass:spec.mass,stuck:0,rest:0,burn:0,offX:0,offZ:0,offYaw:0,tilt:0,blocked:0,hornT:0,smoke:0};
    car.next=chooseNext(car,R);
    car.onBump=(speed,by)=>bump(car,speed,by);
    car.fleet=fleet.add({type,paint:randomPaint(R)});
    place(car,0,true);
    cars.push(car);
    return car;
  }
  function drop(car) {
    fleet.remove(car.fleet);
    const i=cars.indexOf(car);
    if (i>=0) cars.splice(i,1);
    loose.delete(car);
  }
  function clearAt(lane,s,gap=13) {
    for (const o of lane.cars) if (Math.abs(o.s-s)<gap+o.len) return false;
    return true;
  }
  function trySpawn(x,z,free) {
    if (!index.list.length) return false;
    const lane=index.list[Math.floor(R()*index.list.length)];
    if (lane.isLink || lane.length<14 || lane.cls==='driveway' || (lane.minor && R()<.75)) return false;
    const s=7+R()*(lane.length-10);
    index.at(lane,s,p);
    const d=Math.hypot(p.x-x,p.z-z);
    if (d>FAR-40 && !free) {if (d>FAR+60) return false;}
    if (d>480 && free) return false;
    if (d<(free?16:62) || !clearAt(lane,s)) return false;
    // Busier roads carry more of the cars.
    if (R()>clamp((lane.speed-4)/14,.25,1)) return false;
    if (!(world.ready?.(p.x,p.z) ?? true)) return false;
    if (!free && visible(p.x,p.y,p.z)) return false;
    lane.cars.push(make(lane,s));
    return true;
  }

  function pointBack(car,dist,out) {
    let s=car.s-dist,lane=car.lane;
    if (s<0 && car.prev) {lane=car.prev;s=Math.max(0,lane.length+s);}
    index.at(lane,Math.max(0,s),out);
    return out;
  }
  /** Pose from the path: front and rear axle both ride the lane. */
  function place(car,dt,snap=false) {
    const spec=car.spec,fo=spec.front-spec.axles[0],wb=spec.axles[0]-spec.axles[1];
    pointBack(car,fo,p);
    const fx=p.x,fy=p.y,fz=p.z,fdx=p.dx,fdz=p.dz;
    pointBack(car,fo+wb,b);
    const side=lateral(car),side2=side; // both axles share the lane-change offset; heading follows its rate
    const rate=car.latT>0?(lateral({...car,latT:Math.max(0,car.latT-.05)})-side)/.05/Math.max(3,car.v):0;
    let ax=fx-fdz*side,az=fz+fdx*side,bx=b.x-b.dz*side2,bz=b.z+b.dx*side2;
    const yaw=Math.atan2(ax-bx,az-bz)+Math.atan(-rate)*1;
    car.offX=damp(car.offX,0,1.2,dt);car.offZ=damp(car.offZ,0,1.2,dt);car.offYaw=damp(car.offYaw,0,1.5,dt);
    const x=(ax+bx)/2+car.offX,z=(az+bz)/2+car.offZ,nextYaw=yaw+car.offYaw;
    const steer=wrap(Math.atan2(fdx,fdz)-yaw);
    car.yaw=snap?nextYaw:car.yaw+wrap(nextYaw-car.yaw)*Math.min(1,dt*14);
    car.x=x;car.z=z;
    car.vx=Math.sin(car.yaw)*car.v;car.vz=Math.cos(car.yaw)*car.v;car.wy=0;
    let y0=fy,y1=b.y;
    const d=Math.hypot(x-camera.position.x,z-camera.position.z);
    if (d<NEAR_POSE) {
      const k=clamp((NEAR_POSE-d)/25,0,1),g0=world.groundAt(ax,az,fy+.5),g1=world.groundAt(bx,bz,b.y+.5);
      if (g0) y0+=(g0.y-y0)*k;
      if (g1) y1+=(g1.y-y1)*k;
    }
    const y=(y0+y1)/2;
    car.y=snap?y:damp(car.y,y,16,dt);
    car.tilt=damp(car.tilt,clamp(-car.a*.006,-.03,.035),5,dt);
    car.pitch=-Math.atan2(y0-y1,wb)+car.tilt*-1;
    car.roll=damp(car.roll,0,4,dt);
    const f=car.fleet;
    f.steer=damp(f.steer,clamp(steer,-.55,.55),9,dt);
    f.wheelAngle=(f.wheelAngle+car.v*dt/spec.radius)%(Math.PI*2);
    sync(car);
  }
  function sync(car) {const f=car.fleet;f.x=car.x;f.y=car.y;f.z=car.z;f.yaw=car.yaw;f.pitch=car.pitch;f.roll=car.roll;}

  function bump(car,speed,by) {
    if (car.mode==='wreck') return;
    if (speed>1.2) {
      if (car.mode==='drive') {car.mode='loose';loose.add(car);car.v=0;}
      car.rest=0;
      if (speed>7) damage(car,(speed-6)*2.4,{x:by?.x ?? car.x,y:car.y+1,z:by?.z ?? car.z});
    } else if (car.mode==='drive') {car.v=0;car.blocked=1;}
  }
  /** Free vehicles: slide, spin, bounce, settle. */
  function slide(car,dt,player) {
    const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
    let along=car.vx*s+car.vz*c,side=-car.vx*c+car.vz*s;
    const sp=Math.hypot(car.vx,car.vz);
    along-=Math.sign(along)*Math.min(Math.abs(along),(car.mode==='wreck'?6:3.4)*dt);
    side-=Math.sign(side)*Math.min(Math.abs(side),7.5*dt);
    car.vx=s*along-c*side;car.vz=c*along+s*side;
    car.wy*=Math.exp(-(1.4+sp*.04)*dt);
    car.wy-=Math.sign(car.wy)*Math.min(Math.abs(car.wy),1.1*dt);
    car.yaw+=car.wy*dt;car.x+=car.vx*dt;car.z+=car.vz*dt;
    for (const col of world.colliders(car.x,car.z,car.length/2+1) ?? []) {
      if (col.gone || col.y0>car.y+1.2 || col.y1<car.y+.3) continue;
      for (let k=-1;k<=1;k++) {
        const o=k*(car.length/2-.9);
        if (!discOverlap(col,car.x+Math.sin(car.yaw)*o,car.z+Math.cos(car.yaw)*o,car.width/2,hit)) continue;
        car.x+=hit.nx*hit.depth;car.z+=hit.nz*hit.depth;
        const vn=car.vx*hit.nx+car.vz*hit.nz;
        if (vn<0) {
          if (vn<-4) {effects.crash(hit.px,car.y+.6,hit.pz,hit.nx,hit.nz,clamp(-vn/10,.2,1),col.kind);events.emit('crash',{speed:-vn,x:hit.px,y:car.y,z:hit.pz,kind:col.kind});}
          car.vx-=vn*1.2*hit.nx;car.vz-=vn*1.2*hit.nz;
          car.wy+=(o*(Math.cos(car.yaw)*hit.nx-Math.sin(car.yaw)*hit.nz))*-vn*.12;
        }
      }
    }
    const wb=car.spec.axles[0]-car.spec.axles[1],fx=Math.sin(car.yaw)*wb/2,fz=Math.cos(car.yaw)*wb/2;
    const g0=world.groundAt(car.x+fx,car.z+fz,car.y+1),g1=world.groundAt(car.x-fx,car.z-fz,car.y+1);
    if (g0 && g1) {
      const y=(g0.y+g1.y)/2;
      if (car.air>0 || car.vy>0) {
        car.vy=(car.vy ?? 0)-9.81*dt;car.y+=car.vy*dt;car.air=1;
        if (car.y<y) {car.y=y;car.vy=0;car.air=0;}
      } else car.y=damp(car.y,y,18,dt);
      car.pitch=dampAngle(car.pitch,-Math.atan2(g0.y-g1.y,wb)-clamp(along*.004,-.03,.03),10,dt);
    }
    car.roll=damp(car.roll,clamp(side*.014,-.12,.12),8,dt);
    const f=car.fleet;
    f.wheelAngle+=along*dt/car.spec.radius;
    f.lights.brake=car.mode==='wreck'?0:1;f.lights.turn=car.mode==='loose' && car.hp>0 && car.lane?2:0;
    if (Math.abs(side)>2.2) for (let k=0;k<2;k++) {
      const o=(k?-1:1)*wb/2,x=car.x+Math.sin(car.yaw)*o,z=car.z+Math.cos(car.yaw)*o;
      effects.skids.add(`t${car.id}${k}`,x,car.y,z,0,1,0,Math.sin(car.yaw),Math.cos(car.yaw),.2,clamp(Math.abs(side)/8,0,.8));
      if (R()<dt*14) effects.tyreSmoke(x,car.y,z,car.vx,car.vz,.6,'road');
    }
    sync(car);
    if (Math.hypot(car.vx,car.vz)<.25 && Math.abs(car.wy)<.1) {
      car.vx=car.vz=car.wy=0;
      car.rest+=dt;
    } else car.rest=0;
    if (car.mode==='loose' && car.lane && car.rest>2.6 && car.hp>25) resume(car);
    void player;
  }
  function resume(car) {
    const n=index.nearest(car.x,car.z,6,l=>!l.isLink);
    if (!n || Math.abs(wrap(Math.atan2(n.dx,n.dz)-car.yaw))>.8 || n.lane.length-n.s<8) return;
    const x=car.x,z=car.z,yaw=car.yaw;
    car.lane=n.lane;car.prev=null;car.next=chooseNext(car,R);car.s=Math.min(n.lane.length-.5,n.s+car.len/2);car.v=0;car.latT=0;car.offX=car.offZ=car.offYaw=0;
    if (!clearAt(car.lane,car.s,2)) return;
    car.mode='drive';loose.delete(car);
    place(car,0,true);
    car.offX=x-car.x;car.offZ=z-car.z;car.offYaw=wrap(yaw-car.yaw);
    place(car,0,true);
  }
  function damage(car,amount,h={}) {
    if (car.isPlayer) {car.damage(amount,h);return;}
    if (car.mode==='wreck') {if (h.blast) {car.vx+=h.dx*h.force/car.mass;car.vz+=h.dz*h.force/car.mass;}return;}
    car.hp-=amount;
    if (h.force) {
      if (h.blast && car.mode==='drive') {car.mode='loose';loose.add(car);}
      if (car.mode!=='drive') {
        car.vx+=h.dx*h.force/car.mass*2;car.vz+=h.dz*h.force/car.mass*2;
        car.wy+=(R()-.5)*h.force/car.mass;
        if (h.blast && h.force>2500) {car.vy=h.force/car.mass*1.6;car.air=1;}
      }
    }
    if (car.hp<=0) explode(car); else if (car.hp<55 && car.mode==='drive') car.haste=1.35;
  }
  function explode(car) {
    car.mode='wreck';car.fleet.fixed=false;loose.add(car);
    if (!cars.includes(car)) cars.push(car);
    car.vx=car.vx || 0;car.vz=car.vz || 0;car.vy=3.2;car.air=1;car.wy+=(R()-.5)*1.5;car.burn=16;
    fleet.wreck(car.fleet);
    effects.explosion(car.x,car.y+.7,car.z,4.4,'ground');
    events.emit('boom',{x:car.x,y:car.y,z:car.z,big:false});
    events.emit('wreck',{x:car.x,y:car.y+.6,z:car.z,car});
  }
  /** A parked car from the world becomes a loose vehicle the first time it matters. */
  function adopt(f) {
    if (f.owner) return f.owner;
    const spec=f.spec,len=spec.front-(spec.cargo?spec.cargo[0]:spec.rear);
    const car={id:++id,lane:null,mode:'parked',hp:100,spec,type:f.type,fleet:f,x:f.x,y:f.y,z:f.z,yaw:f.yaw,pitch:f.pitch || 0,roll:0,vx:0,vz:0,wy:0,vy:0,length:len,width:spec.width,height:spec.height,mass:spec.mass,rest:0,burn:0,smoke:0,len,v:0,a:0};
    car.onBump=(speed,by)=>{f.fixed=false;if (speed>.5) {car.mode='loose';loose.add(car);if (!cars.includes(car)) cars.push(car);}if (speed>7) damage(car,(speed-6)*2,{x:by?.x,y:car.y,z:by?.z});};
    f.owner=car;
    return car;
  }

  const obstacles=[];
  /** Nearest thing in the way of this car's path: {gap,v} or null. */
  function obstacleFor(car) {
    let best=null;
    const reach=Math.min(44,car.v*2.6+9);
    for (const o of obstacles) {
      if (o===car) continue;
      const dx=o.x-car.x,dz=o.z-car.z;
      if (dx*dx+dz*dz>(reach+9)**2) continue;
      // Walk the path ahead of the bumper.
      let lane=car.lane,next=car.next,q=car.s;
      for (let d=0;d<reach;d+=2.2,q+=2.2) {
        while (lane && q>lane.length) {q-=lane.length;lane=next;next=lane?.nextLanes?.[0];}
        if (!lane) break;
        index.at(lane,Math.max(0,q),p);
        const ex=o.x-p.x,ez=o.z-p.z,along=ex*p.dx+ez*p.dz,side=-ex*p.dz+ez*p.dx-lateral(car);
        const turnAway=Math.abs(wrap((o.yaw ?? 0)-Math.atan2(p.dx,p.dz))),across=o.r?o.r:Math.abs(Math.sin(turnAway))*o.length/2+Math.abs(Math.cos(turnAway))*o.width/2,depth=o.r?o.r:Math.abs(Math.cos(turnAway))*o.length/2+Math.abs(Math.sin(turnAway))*o.width/2;
        if (along>-1.2-depth && along<1.2+depth && Math.abs(side)<across+car.width/2+(o.r?.5:.15)) {
          const gap=Math.max(.05,d+along-depth),v=(o.vx || 0)*p.dx+(o.vz || 0)*p.dz;
          if (!best || gap<best.gap) best={gap,v:Math.max(0,v),what:o};
          break;
        }
      }
    }
    return best;
  }

  /** player: {car body, driving}, walker: {x,z,...}|null, people: [{x,z}] near. */
  function update(dt,time,{playerCar,driving,walker,people}) {
    if (!enabled) return;
    frame++;
    index.refresh(world.network);
    pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pm);
    const cx=camera.position.x,cz=camera.position.z;
    if (!seeded && index.list.length) {
      seeded=true;
      for (let k=0;k<1400 && cars.length<target();k++) trySpawn(cx,cz,true);
    }
    for (let k=0;k<5 && cars.length<target();k++) trySpawn(cx,cz,false);
    alarm=Math.max(0,alarm-dt);
    obstacles.length=0;
    if (playerCar) obstacles.push(playerCar);
    if (walker) obstacles.push(walker);
    for (const q of people ?? []) obstacles.push(q);
    for (const car of loose) obstacles.push(car);
    indexCars(cars);
    horn=Math.max(0,horn-dt);
    for (let i=cars.length-1;i>=0;i--) {
      const car=cars[i],d=Math.hypot(car.x-cx,car.z-cz);
      if (car.lane && car.mode==='drive' && index.byId.get(car.lane.id)!==car.lane) { // its tile left
        const again=index.byId.get(car.lane.id);
        if (again && again.length>=car.s) {car.lane=again;car.next=chooseNext(car,R);car.prev=null;} else if (!visible(car.x,car.y,car.z)) {drop(car);continue;} else {car.v=0;sync(car);continue;}
      }
      if (car.mode==='drive') {
        const near=d<150,obstacle=near?obstacleFor(car):null;
        let haste=car.haste ?? 1;
        if (alarm>0 && Math.hypot(car.x-alarmX,car.z-alarmZ)<70) haste=1.5;
        drive(car,dt,index,time,R,obstacle,haste);
        place(car,dt);
        const f=car.fleet;
        f.lights.brake=car.a<-.7 || car.v<.25?1:0;f.lights.turn=car.turn;
        // Someone is in the way: sound the horn now and then.
        car.blocked=obstacle && car.v<.6 && obstacle.gap<6?car.blocked+dt:Math.max(0,car.blocked-dt);
        if (car.blocked>2.2 && horn===0 && d<60) {horn=1.4+R()*2;car.blocked=0;events.emit('horn',{x:car.x,y:car.y+1,z:car.z});}
        car.stuck=car.v<.1?car.stuck+dt:0;
        if (car.hp<45) smoke(car,dt);
        const hidden=frame%8===i%8 && !visible(car.x,car.y,car.z);
        if (d>FAR+40 || car.done && hidden || hidden && (d>430 || car.stuck>45 && d>60)) drop(car);
      } else if (car.mode!=='parked') {
        slide(car,dt,playerCar);
        if (car.hp<45 && car.mode!=='wreck') smoke(car,dt);
        if (car.burn>0) {
          car.burn-=dt;car.smoke+=dt;
          while (car.smoke>.045) {car.smoke-=.045;const along=(R()-.35)*2.6,side=(R()-.5)*1.3;effects.burn(car.x+Math.sin(car.yaw)*along+Math.cos(car.yaw)*side,car.y+car.height*(.62+R()*.25),car.z+Math.cos(car.yaw)*along-Math.sin(car.yaw)*side,1.15,clamp(car.burn/5,.15,1));}
        }
        if (car.lane && frame%16===i%16 && car.rest>20 && d>90 && !visible(car.x,car.y,car.z)) drop(car);
      }
    }
    void driving;
  }
  function smoke(car,dt) {
    car.smoke+=dt;
    if (car.smoke<.13) return;
    car.smoke=0;
    const f=car.spec.axles[0];
    effects.particles.smoke({x:car.x+Math.sin(car.yaw)*f,y:car.y+1,z:car.z+Math.cos(car.yaw)*f,vx:car.vx*.5,vy:1.1,vz:car.vz*.5,size:.3,sizeEnd:1.3,r:.2,g:.2,b:.2,alpha:.28,life:1.3,drag:1.1,lift:.4,spin:.6});
  }
  /** Vehicles close enough to touch (dynamic and parked). */
  function near(x,z,r=13) {
    bodies.length=0;
    for (const car of cars) if (car.mode!=='parked' && (car.x-x)**2+(car.z-z)**2<r*r) bodies.push(car);
    for (const f of fleet.cars) if (f.fixed && (f.x-x)**2+(f.z-z)**2<r*r) bodies.push(adopt(f));
    return bodies;
  }
  return {index,cars,near,update,damage,adopt,
    /** Everything a bullet or blast can reach. */
    reachable(x,z,r) {
      const out=[];
      for (const car of cars) if (car.mode!=='parked' && (car.x-x)**2+(car.z-z)**2<r*r) out.push(car);
      for (const f of fleet.cars) if (f.fixed && (f.x-x)**2+(f.z-z)**2<r*r) out.push(adopt(f));
      return out;
    },
    /** Blasts must be able to throw parked cars. */
    free(car) {if (car.mode==='parked') {car.fleet.fixed=false;car.mode='loose';loose.add(car);if (!cars.includes(car)) cars.push(car);}},
    scare(x,z,t=8) {alarm=t;alarmX=x;alarmZ=z;},
    reset() {for (const c of [...cars]) if (c.lane) drop(c);seeded=false;},
    setEnabled(v) {enabled=v;},
    set density(v) {density=v;},
    visible,
    nearestLane:(x,z,r)=>index.nearest(x,z,r,l=>!l.isLink),
    nearestAny:(x,z,r)=>index.nearest(x,z,r),
    dispose() {for (const c of [...cars]) drop(c);},
  };
}
