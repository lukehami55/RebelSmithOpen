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
import {env} from '../render/environment.js';

const p={x:0,y:0,z:0,dx:0,dz:0,i:0},b={x:0,y:0,z:0,dx:0,dz:0,i:0},hit={depth:0,nx:0,nz:0,px:0,pz:0};
const FAR=610,NEAR_POSE=170;

export function createTraffic({world,fleet,effects,events,camera,burner,density=1}) {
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
      x:0,y:0,z:0,yaw:0,pitch:0,roll:0,vx:0,vz:0,wy:0,length:len,width:spec.width,height:spec.height,mass:spec.mass,stuck:0,rest:0,fire:burner.state(),offX:0,offZ:0,offYaw:0,tilt:0,blocked:0,hornT:0,smoke:0};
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
    const side=sideOf(car),side2=side; // both axles share the lane-change offset; heading follows its rate
    const rate=car.latT>0?(lateral({...car,latT:Math.max(0,car.latT-.05)})-side)/.05/Math.max(3,car.v):0;
    let ax=fx-fdz*side,az=fz+fdx*side,bx=b.x-b.dz*side2,bz=b.z+b.dx*side2;
    const yaw=Math.atan2(ax-bx,az-bz)+Math.atan(-rate-(car.swing ?? 0));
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
    f.spin=car.v/spec.radius;f.lights.head=env.uNight.value>.35?1:0;
    sync(car);
  }
  function sync(car) {
    const f=car.fleet;
    if (f.door>0) f.door=Math.max(0,f.door-.045);
    f.x=car.x;f.y=car.y;f.z=car.z;f.yaw=car.yaw;f.pitch=car.pitch;f.roll=car.roll;
  }

  /** Crush the side of a car that was struck at (x,z). */
  function crush(car,x,z,speed) {
    if (!(speed>4)) return;
    const dx=x-car.x,dz=z-car.z,s=Math.sin(car.yaw),c=Math.cos(car.yaw),along=(dx*s+dz*c)/(car.length/2),side=(dx*c-dz*s)/(car.width/2),w=car.fleet.wear,k=(speed-3)/24*.75;
    if (Math.abs(along)>Math.abs(side)) w[along>0?0:1]=Math.min(1,w[along>0?0:1]+k); else w[2]=clamp(w[2]+Math.sign(side)*k*.8,-1,1);
  }
  function bump(car,speed,by) {
    if (by) crush(car,by.x,by.z,speed);
    if (car.mode==='wreck') return;
    if (speed>1.2) {
      if (car.mode==='drive') {car.mode='loose';loose.add(car);car.v=0;}
      car.rest=0;
      if (speed>7) damage(car,(speed-6)*2.4,{x:by?.x ?? car.x,y:car.y+1,z:by?.z ?? car.z});
    } else if (car.mode==='drive') {car.v=0;car.blocked=1;}
  }
  /** Free vehicles: slide, spin, bounce, settle. */
  function slide(car,dt) {
    const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
    let along=car.vx*s+car.vz*c,side=-car.vx*c+car.vz*s;
    const sp=Math.hypot(car.vx,car.vz);
    along-=Math.sign(along)*Math.min(Math.abs(along),(car.mode==='wreck'?6:3.4)*dt);
    side-=Math.sign(side)*Math.min(Math.abs(side),7.5*dt);
    car.vx=s*along-c*side;car.vz=c*along+s*side;
    car.wy*=Math.exp(-(1.4+sp*.04)*dt);
    car.wy-=Math.sign(car.wy)*Math.min(Math.abs(car.wy),1.1*dt);
    car.yaw+=car.wy*dt;
    // Pieces of the move shorter than any wall is thick.
    const pieces=Math.min(8,Math.max(1,Math.ceil(sp*dt/.2))),near=world.colliders(car.x,car.z,car.length/2+1+sp*dt) ?? [];
    for (let piece=0;piece<pieces;piece++) {
    car.x+=car.vx*dt/pieces;car.z+=car.vz*dt/pieces;
    for (const col of near) {
      if (col.gone || col.kind==='car' || col.y0>car.y+1.2 || col.y1<car.y+.35) continue;
      for (let k=-1;k<=1;k++) {
        const o=k*(car.length/2-.9);
        if (!discOverlap(col,car.x+Math.sin(car.yaw)*o,car.z+Math.cos(car.yaw)*o,car.width/2,hit)) continue;
        const vn=car.vx*hit.nx+car.vz*hit.nz;
        if (vn<-3 && world.damage?.({weapon:'car',collider:col,x:hit.px,y:car.y+.6,z:hit.pz,nx:hit.nx,nz:hit.nz,amount:-vn*3*Math.min(3,car.mass/1480),speed:-vn,mass:car.mass,dx:-hit.nx,dz:-hit.nz})) {car.vx*=.9;car.vz*=.9;break;}
        car.x+=hit.nx*hit.depth;car.z+=hit.nz*hit.depth;
        if (vn<0) {
          if (vn<-4) {crush(car,hit.px,hit.pz,-vn);effects.crash(hit.px,car.y+.6,hit.pz,hit.nx,hit.nz,clamp(-vn/10,.2,1),col.kind);events.emit('crash',{speed:-vn,x:hit.px,y:car.y,z:hit.pz,kind:col.kind});}
          car.vx-=vn*1.2*hit.nx;car.vz-=vn*1.2*hit.nz;
          car.wy+=(o*(Math.cos(car.yaw)*hit.nx-Math.sin(car.yaw)*hit.nz))*-vn*.12;
        }
      }
    }
    }
    const wb=car.spec.axles[0]-car.spec.axles[1],fx=Math.sin(car.yaw)*wb/2,fz=Math.cos(car.yaw)*wb/2;
    const g0=world.groundAt(car.x+fx,car.z+fz,car.y+1),g1=world.groundAt(car.x-fx,car.z-fz,car.y+1);
    const wet=world.water?.carInWater && world.waterAt?.(car.x,car.z);
    if (wet && wet.y>car.y+.05 && g0 && g1) { // afloat, filling, then on the bed
      const r=world.water.carInWater(world,car,car.wet ??={},dt),bed=(g0.y+g1.y)/2;
      if (r) {
        if (r.entered>1.5) events.emit('splash',{x:car.x,y:r.level,z:car.z,speed:r.entered,size:car.width*1.3});
        const k=Math.exp(-r.drag*dt);
        car.vx*=k;car.vz*=k;car.wy*=k;
        car.vy=((car.vy ?? 0)+(r.lift-9.81)*dt)*Math.exp(-2.2*dt);
        car.y=Math.max(bed,car.y+car.vy*dt);
        if (car.y<=bed) car.vy=Math.max(0,car.vy);
        car.pitch=damp(car.pitch,r.sunk?.05:.12+.1*r.flood,1.5,dt);car.roll=damp(car.roll,r.sunk?0:Math.sin(car.x+bed)*.12,1.5,dt);
        if (r.depth>.8 && car.lane && !car.empty) {car.empty=true;flee(car);}
        car.rest=r.sunk && car.y<=bed+.02?car.rest+dt:0;car.air=0;
        sync(car);
        return;
      }
    }
    if (g0 && g1) {
      const y=(g0.y+g1.y)/2;
      if (car.air>0 || car.vy>0) {
        car.vy=(car.vy ?? 0)-9.81*dt;car.y+=car.vy*dt;car.air=1;
        if (car.tumble) {car.roll+=car.tumble*dt;}
        if (car.y<y) {
          car.y=y;
          if (car.vy<-5) {effects.sparks(car.x,car.y+.2,car.z,0,0,.8,14);effects.dust(car.x,car.y+.3,car.z,1.6,'ground',5);events.emit('crash',{speed:-car.vy,x:car.x,y:car.y,z:car.z,kind:'vehicle'});}
          car.vy=car.vy<-4?-car.vy*.2:0;car.air=car.vy>0?1:0;car.tumble=0;
        }
      } else if (car.y-y>.7) {car.air=1;car.vy=0;} // over an edge
      else car.y=damp(car.y,y,18,dt);
      car.pitch=dampAngle(car.pitch,-Math.atan2(g0.y-g1.y,wb)-clamp(along*.004,-.03,.03),10,dt);
    }
    // Back on its wheels, or over onto its roof, whichever is nearer.
    if (!car.tumble) car.roll=damp(car.roll,Math.cos(car.roll)<-.2?Math.PI*Math.sign(car.roll || 1):clamp(side*.014,-.12,.12),car.air?1:6,dt);
    const f=car.fleet,over=Math.max(0,-Math.cos(car.roll));
    f.wheelAngle+=along*dt/car.spec.radius;f.spin=along/car.spec.radius;
    f.airborne=car.air>0;
    f.lights.brake=car.mode==='wreck' || car.empty?0:1;f.lights.turn=car.mode==='loose' && car.hp>0 && car.lane?2:0;
    if (Math.abs(side)>2.2) for (let k=0;k<2;k++) {
      const o=(k?-1:1)*wb/2,x=car.x+Math.sin(car.yaw)*o,z=car.z+Math.cos(car.yaw)*o;
      effects.skids.add(`t${car.id}${k}`,x,car.y,z,0,1,0,Math.sin(car.yaw),Math.cos(car.yaw),.2,clamp(Math.abs(side)/8,0,.8));
      if (R()<dt*14) effects.tyreSmoke(x,car.y,z,car.vx,car.vz,.6,'road');
    }
    sync(car);
    if (over>0) f.y+=over*(car.height ?? 1.4)*.96;
    if (Math.hypot(car.vx,car.vz)<.25 && Math.abs(car.wy)<.1) {
      car.vx=car.vz=car.wy=0;
      car.rest+=dt;
    } else car.rest=0;
    if (car.mode==='loose' && car.lane && !car.empty && car.rest>2.6 && car.hp>25) resume(car);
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
    if (h.blast || h.force) crush(car,car.x-(h.dx ?? 0)*car.length,car.z-(h.dz ?? 0)*car.length,h.blast?Math.min(26,amount*.14):4);
    if (car.mode==='wreck') {if (h.blast) {car.rest=0;car.vx+=h.dx*h.force/car.mass;car.vz+=h.dz*h.force/car.mass;if (h.force>2500) {car.vy=h.force/car.mass*.9;car.air=1;}}return;}
    car.hp-=amount;
    if (h.force) {
      if (h.blast && car.mode==='drive') {car.mode='loose';loose.add(car);}
      if (car.mode!=='drive') {
        car.vx+=h.dx*h.force/car.mass*2;car.vz+=h.dz*h.force/car.mass*2;
        car.wy+=(R()-.5)*h.force/car.mass;
        if (h.blast && h.force>2500) {car.vy=Math.min(8,h.force/car.mass*1.6);car.air=1;}
      }
    }
    // Hurt beyond use it burns first; a heavy blast sets the fuel off at once.
    if (car.hp<=-70) {if (car.mode!=='parked') explode(car); else {loosen(car);explode(car);}}
    else if (car.hp<=0) {loosen(car);car.empty=true;burner.ignite(car.fire,.6+R()*4.2);flee(car);}
    else if (car.hp<55 && car.mode==='drive') car.haste=1.35;
  }
  /** The driver, if there still is one, gets out and runs. */
  function flee(car,x=car.x,z=car.z) {
    if (car.deserted || car.kept || !car.lane) return;
    car.deserted=true;
    events.emit('driver',{car,x:car.x+Math.cos(car.yaw)*(car.width/2+.5),y:car.y,z:car.z-Math.sin(car.yaw)*(car.width/2+.5),yaw:car.yaw+Math.PI/2,fromX:x,fromZ:z});
  }
  /** From parked or driving to a free body. A parked car leaves its packet. */
  function loosen(car) {
    if (car.mode==='parked') {
      ghost(car.x,car.z);
      car.fleet.owner=null;car.fleet=fleet.take(car.fleet);car.fleet.owner=car;
    }
    car.fleet.fixed=false;
    if (car.mode!=='wreck') car.mode='loose';
    loose.add(car);
    if (!cars.includes(car)) cars.push(car);
  }
  /** Drop the world's own collider for a parked car that has moved. */
  function ghost(x,z) {
    for (const c of world.colliders(x,z,1) ?? []) if (c.kind==='car' && discOverlap(c,x,z,.1,hit)) c.gone=true;
  }
  function explode(car) {
    loosen(car);
    flee(car);
    car.mode='wreck';car.empty=true;car.rest=0;
    car.vx=car.vx || 0;car.vz=car.vz || 0;car.vy=3.6+R()*3;car.air=1;car.wy+=(R()-.5)*2.4;
    if (R()<.45) car.tumble=(R()<.5?-1:1)*(1.6+R()*2.4);
    if (R()<.6) car.fleet.lost|=1<<(R()*4|0);
    fleet.wreck(car.fleet);
    burner.blow(car.fire,{x:car.x,y:car.y+.4,z:car.z,vx:car.vx,vz:car.vz,length:car.length,width:car.width,paint:car.fleet.paint,radius:car.spec.radius});
    events.emit('boom',{x:car.x,y:car.y,z:car.z,big:false});
    events.emit('wreck',{x:car.x,y:car.y+.6,z:car.z,car});
  }
  /** A parked car from the world becomes a loose vehicle the first time it matters. */
  function adopt(f) {
    if (f.owner) return f.owner;
    const spec=f.spec,len=spec.front-(spec.cargo?spec.cargo[0]:spec.rear);
    const car={id:++id,lane:null,mode:'parked',hp:100,spec,type:f.type,fleet:f,x:f.x,y:f.y,z:f.z,yaw:f.yaw,pitch:f.pitch || 0,roll:0,vx:0,vz:0,wy:0,vy:0,length:len,width:spec.width,height:spec.height,mass:spec.mass,rest:0,fire:burner.state(),smoke:0,len,v:0,a:0};
    car.onBump=(speed,by)=>{if (speed>.5 && car.mode==='parked') loosen(car);if (by) crush(car,by.x,by.z,speed);if (speed>7 && car.mode!=='wreck') damage(car,(speed-6)*2,{x:by?.x,y:car.y,z:by?.z});};
    f.owner=car;
    return car;
  }

  // --- round what does not move ---------------------------------------------------
  const PASS=24;
  /** Is the strip beside the lane free for passing? side in metres, right positive. */
  function roomBeside(car,side,reach) {
    let lane=car.lane,next=car.next,q=Math.max(0,car.s-car.len);
    for (let d=-car.len;d<reach;d+=2.4,q+=2.4) {
      while (lane && q>lane.length) {q-=lane.length;lane=next;next=lane?.nextLanes?.[0];}
      if (!lane || lane.isLink && d>6) return false;
      index.at(lane,q,p);
      const x=p.x-p.dz*side,z=p.z+p.dx*side,g=world.groundAt(x,z,p.y+.8);
      if (!g || Math.abs(g.y-p.y)>.6 || !/^(road|parking|driveway)$/.test(g.surface ?? '')) return false;
      for (const o of obstacles) if (o!==car && Math.hypot(o.x-x,o.z-z)<(o.r ?? o.width/2+.3)+car.width/2) return false;
      for (const o of cars) if (o!==car && o.mode==='drive') {
        const gx=o.x-x,gz=o.z-z,away=Math.hypot(gx,gz);
        if (away<o.len*.6+car.width/2+.4) return false;
        // Somebody coming the other way.
        if (away<34 && o.v>1 && Math.sin(o.yaw)*p.dx+Math.cos(o.yaw)*p.dz<-.4 && Math.abs(-gx*p.dz+gz*p.dx)<2.2) return false;
      }
      for (const c of world.colliders(x,z,car.width/2) ?? []) if (!c.gone && c.kind!=='car' && c.y1>p.y+.35 && c.y0<p.y+1.2 && discOverlap(c,x,z,car.width/2-.05,hit)) return false;
    }
    return true;
  }
  function passing(car,obstacle,dt) {
    const o=obstacle?.what,still=o && obstacle.gap<9 && Math.hypot(o.vx || 0,o.vz || 0)<.4 && !o.walks;
    if (car.pass) {
      car.passed=(car.passed ?? 0)+car.v*dt;
      if (car.passed>PASS || car.lane.isLink) {car.pass=0;car.passed=0;}
    } else if (still && car.v<1.2 && !car.waiting && !car.lane.isLink) {
      car.held=(car.held ?? 0)+dt;
      if (car.held>2.2+car.id%3) {
        car.held=0;
        const need=car.width/2+(o.r ?? o.width/2)+.7;
        for (const side of [-need,need]) if (roomBeside(car,side,PASS)) {car.pass=side;car.passed=0;break;}
      }
    } else car.held=0;
    const was=car.off ?? 0;
    car.off=damp(was,car.pass ?? 0,Math.min(1.6,car.v*.5),dt);
    car.swing=dt>0?clamp((car.off-was)/dt/Math.max(2,car.v),-.5,.5):0;
    if (Math.abs(car.off)<.02) car.off=0;
  }
  const sideOf=car=>lateral(car)+(car.off ?? 0);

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
        const ex=o.x-p.x,ez=o.z-p.z,along=ex*p.dx+ez*p.dz,side=-ex*p.dz+ez*p.dx-(lateral(car)+(car.pass ?? 0));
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

  /** own: the player's vehicles near here, walker: {x,z,...}|null, people: [{x,z}] near. */
  function update(dt,time,{own=[],driving,walker,people,hazards=[]}) {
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
    for (const b of own) obstacles.push(b);
    if (walker) {walker.walks=true;obstacles.push(walker);}
    for (const q of people ?? []) {q.walks=true;obstacles.push(q);}
    for (const car of loose) obstacles.push(car);
    for (const h of hazards) if (index.nearest(h.x,h.z,h.r+3)) obstacles.push(h);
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
        passing(car,obstacle,dt);
        drive(car,dt,index,time,R,obstacle,car.pass?Math.min(haste,4.5/Math.max(4.5,car.lane.speed)):haste);
        place(car,dt);
        const f=car.fleet;
        f.lights.brake=car.a<-.7 || car.v<.25?1:0;f.lights.turn=car.turn;
        // Someone is in the way: sound the horn now and then.
        car.blocked=obstacle && car.v<.6 && obstacle.gap<6?car.blocked+dt:Math.max(0,car.blocked-dt);
        if (car.blocked>2.2 && horn===0 && d<60) {horn=1.4+R()*2;car.blocked=0;events.emit('horn',{x:car.x,y:car.y+1,z:car.z});}
        car.stuck=car.v<.1?car.stuck+dt:0;
        if (car.hp<58 || car.fire.lit) {if (burnTick(car,dt)) {explode(car);continue;}}
        const hidden=frame%8===i%8 && !visible(car.x,car.y,car.z);
        if (d>FAR+40 || car.done && hidden || hidden && (d>430 || car.stuck>45 && d>60)) drop(car);
      } else if (car.mode!=='parked') {
        // Asleep once settled; a wreck still burns.
        if (car.rest<1.5 || car.lane && !car.empty || car.fleet.door>0) slide(car,dt);
        if ((car.hp<58 || car.fire.lit || car.fire.after>0) && d<420 && burnTick(car,dt)) explode(car);
        if (!car.kept && frame%16===i%16 && car.rest>20 && d>(car.lane?120:700) && !visible(car.x,car.y,car.z)) drop(car);
      }
    }
    void driving;
  }
  const burnPose={};
  function burnTick(car,dt) {
    const s=Math.sin(car.yaw),c=Math.cos(car.yaw),f=car.spec.axles[0];
    Object.assign(burnPose,{hp:car.hp,wrecked:car.mode==='wreck',x:car.x,y:car.y+.55,z:car.z,ex:car.x+s*f,ey:car.y+car.spec.height*.6,ez:car.z+c*f,fx:s,fz:c,vx:car.vx,vz:car.vz,length:car.length,width:car.width,height:car.height});
    const boom=burner.tick(car.fire,dt,burnPose);
    if (car.mode!=='wreck') car.fleet.wear[3]=Math.max(car.fleet.wear[3],car.fire.soot);
    return boom;
  }
  /** Vehicles close enough to touch (dynamic and parked). */
  function near(x,z,r=13) {
    bodies.length=0;
    for (const car of cars) if (car.mode!=='parked' && (car.x-x)**2+(car.z-z)**2<r*r) bodies.push(car);
    fleet.parkedNear(x,z,r,f=>bodies.push(adopt(f)));
    return bodies;
  }
  const still={x:0,z:0,r:0,changes:-1,list:[]};
  return {index,cars,near,update,damage,adopt,
    /** Everything a bullet or blast can reach. */
    reachable(x,z,r) {
      const out=[];
      // Parked cars stand still: which of them are near is asked again only after some way, or when they change.
      if (still.r!==r || still.changes!==fleet.changes || (still.x-x)**2+(still.z-z)**2>400) {
        Object.assign(still,{x,z,r,changes:fleet.changes}).list.length=0;
        fleet.parkedNear(x,z,r+20,f=>still.list.push(adopt(f)));
      }
      for (const car of cars) if (car.mode!=='parked' && (car.x-x)**2+(car.z-z)**2<r*r) out.push(car);
      for (const car of still.list) if (car.mode==='parked' && (car.x-x)**2+(car.z-z)**2<r*r) out.push(car);
      return out;
    },
    /** Blasts must be able to throw parked cars. */
    free(car) {if (car.mode==='parked') loosen(car);},
    /** Hand a car over to be driven: it leaves traffic. Returns {entry,...state}. */
    claim(car) {
      loosen(car);flee(car,car.x-Math.cos(car.yaw)*4,car.z+Math.sin(car.yaw)*4);
      const i=cars.indexOf(car);
      if (i>=0) cars.splice(i,1);
      if (car.lane) {const k=car.lane.cars?.indexOf(car) ?? -1;if (k>=0) car.lane.cars.splice(k,1);}
      loose.delete(car);
      car.fleet.owner=null;car.mode='claimed';
      return {entry:car.fleet,type:car.type,x:car.x,y:car.y,z:car.z,yaw:car.yaw,vx:car.vx,vz:car.vz,wy:car.wy,hp:car.hp,wear:car.fleet.wear,lost:car.fleet.lost};
    },
    /** Take back a vehicle the player left: it stays where it stands. */
    receive({entry,type,x,y,z,yaw,pitch=0,hp=100,wrecked=false,fire=null}) {
      const spec=SPECS[type],len=spec.front-(spec.cargo?spec.cargo[0]:spec.rear);
      const car={id:++id,lane:null,mode:wrecked?'wreck':'loose',kept:true,empty:true,deserted:true,hp,spec,type,fleet:entry,x,y,z,yaw,pitch,roll:0,vx:0,vz:0,wy:0,vy:0,length:len,width:spec.width,height:spec.height,mass:spec.mass,rest:0,fire:fire ?? burner.state(),smoke:0,len,v:0,a:0};
      car.onBump=(speed,by)=>{car.rest=0;bump(car,speed,by);};
      entry.q=null;entry.hubs=null;entry.owner=car;entry.fixed=false;entry.airborne=false;
      entry.lights.brake=entry.lights.head=entry.lights.reverse=0;
      cars.push(car);loose.add(car);
      return car;
    },
    explode,flee,ghost,
    scare(x,z,t=8) {alarm=t;alarmX=x;alarmZ=z;},
    reset() {for (const c of [...cars]) if (c.lane && !c.kept) drop(c);seeded=false;},
    /** Another place: nobody left here follows. */
    clear() {for (const c of [...cars]) drop(c);seeded=false;},
    /** A tile came back: cars that left it must not leave their colliders behind. */
    tileAdded(tile) {for (const c of tile.colliders ?? []) if (c.kind==='car' && c.ring) {const x=c.ring.reduce((s,p)=>s+p[0],0)/c.ring.length,z=c.ring.reduce((s,p)=>s+p[1],0)/c.ring.length;if (fleet.taken(x,z)) c.gone=true;}},
    setEnabled(v) {enabled=v;},
    set density(v) {density=v;},
    visible,
    nearestLane:(x,z,r)=>index.nearest(x,z,r,l=>!l.isLink),
    nearestAny:(x,z,r)=>index.nearest(x,z,r),
    dispose() {for (const c of [...cars]) drop(c);},
  };
}
