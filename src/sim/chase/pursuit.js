// s is distance along the connected road. Positive side is the driver's right
// (screen left from the tailgate). Only a wreck leaves the road entirely.
import {approach,clamp,damp,dampAngle,lerp,smoothstep,wrap} from '../../game/core/math.js';

const edge=p=>clamp(p.width/2-1.22,0,3.5);
const lane=p=>Math.min(edge(p),1.65);
const heading=p=>Math.atan2(p.dx,p.dz);
const position=(p,side)=>({x:p.x-p.dz*side,z:p.z+p.dx*side});

export function createPursuit({route,ground=()=>0,obstacle=()=>null,emit=()=>{},random=Math.random}) {
  const cars=[],strips=[];
  let health=100,score=0,result=null,time=0,backup=0,traffic=56,invulnerable=0;

  function vehicle(kind,s,speed,side) {
    const p=route.at(s),{x,z}=position(p,side);
    return {kind,s,speed,cruise:speed,side,x,z,y:ground(x,z),yaw:heading(p),vx:speed*p.dx,vz:speed*p.dz,
      age:0,roll:0,pitch:0,steer:0,slip:0,kick:0,lateral:0,cooldown:0,wreck:false,crashed:false};
  }
  // A rolling start at the pin. The first cruiser enters from the same pin
  // as soon as there's room, without inventing a road behind the start.
  const truck=vehicle('truck',0,Math.min(19,pace(0)),lane(route.at(0)));

  // Make room to pass even when the chase is closing fast. A narrow road
  // without a passing lane forces everyone to follow until it opens up.
  function pass(car,side) {
    for (const other of cars) {
      if (other.kind!=='civilian' || other.wreck) continue;
      const gap=other.s-car.s;
      if (gap<-9 || gap>12+Math.max(0,car.speed-other.speed)*1.85) continue;
      side=Math.min(side,-1.5);
    }
    return side;
  }

  // Look far enough round a bend to brake on approach, using a shorter
  // horizon near the apex. Broad roads allow a faster getaway.
  function pace(s) {
    let speed=clamp(13+route.at(s).width,17,28);
    // Overlap the windows: a bend straddling two samples must not look
    // like two gentle turns, or the truck accelerates halfway through it.
    let p=route.at(s-7),mid=route.at(s);
    for (let d=0;d<=42;d+=7) {
      const q=route.at(s+d+7),dot=p.dx*q.dx+p.dz*q.dz;
      const apex=clamp(22-23*(1-dot),8,22);
      if (dot<.98) speed=Math.min(speed,Math.sqrt(apex*apex+17*d));
      p=mid;mid=q;
    }
    return speed;
  }

  function drive(car,speed,side,dt,limit=Infinity) {
    const {s,x,y,z,yaw}=car;
    car.age+=dt;
    car.speed=approach(car.speed,speed,(speed<car.speed?10:5.6)*dt);
    for (const other of cars) {
      if (other.kind!=='civilian' || other.wreck || other.s<=s || Math.abs(other.side-car.side)>2.15) continue;
      limit=Math.min(limit,other.s-5.7);
    }
    car.s=Math.max(s,Math.min(s+car.speed*dt,limit));
    car.speed=(car.s-s)/dt;
    // Move in before a narrower section so a change of width at a
    // junction doesn't snap the vehicle sideways in one frame.
    const p=route.at(car.s),bound=edge(p),ahead=edge(route.at(car.s+car.speed*.6));
    side=clamp(side,-ahead,ahead);
    // Damp the lateral velocity as well as the offset. The driver's
    // steering eases in and out, while a ram still delivers an impulse.
    car.lateral=damp(car.lateral,clamp((side-car.side)*4,-3.8,3.8),10,dt);
    car.side=clamp(car.side+(car.lateral+car.kick)*dt,-bound,bound);
    car.kick=damp(car.kick,0,4,dt);
    car.slip=damp(car.slip,0,2.8,dt);
    const pos=position(p,car.side);
    car.x=pos.x;car.z=pos.z;car.y=ground(pos.x,pos.z,y);
    car.vx=(car.x-x)/dt;car.vz=(car.z-z)/dt;
    const road=heading(p),steering=Math.atan2(-car.lateral,Math.max(6,car.speed));
    const targetYaw=road+clamp(steering,-.23,.23)+car.slip;
    car.yaw=dampAngle(yaw,targetYaw,9,dt);
    const turn=wrap(car.yaw-yaw)/dt;
    car.steer=damp(car.steer,clamp(turn*.22,-.48,.48),10,dt);
    car.roll=damp(car.roll,clamp(turn*.065,-.11,.11),6,dt);
    // Read the grade across the wheelbase instead of amplifying tiny
    // height differences between consecutive frames.
    const front=ground(car.x+1.4*p.dx,car.z+1.4*p.dz,car.y);
    const rear=ground(car.x-1.4*p.dx,car.z-1.4*p.dz,car.y);
    car.pitch=damp(car.pitch,clamp((rear-front)/2.8,-.3,.3),6,dt);
  }

  function police() {
    return cars.filter(c=>c.kind==='police' && !c.wreck).sort((a,b)=>b.s-a.s);
  }

  function dispatch(units) {
    if (time<backup || units.length>=2) return;
    const first=backup===0,gap=first?7:units.length?56:38,s=truck.s-gap;
    if (s<0 || units.some(c=>c.s<s+7) || cars.some(c=>Math.abs(c.s-s)<7)) return;
    const side=lane(route.at(s))*(units.length?-1:1);
    const car=vehicle('police',s,first?4:truck.speed+3,side);
    car.flank=side<0?-1:1;
    cars.push(car);units.push(car);backup=time+2.6;
  }

  function pursue(car,leader,dt) {
    const gap=truck.s-car.s;
    car.cooldown-=dt;
    // The second officer hangs back to avoid piling into the first one.
    const closing=car.cooldown>0?-4:leader?clamp((leader.s-car.s-12)*.7,-6,6):5.6;
    const speed=Math.max(4,Math.min(truck.speed+closing,pace(car.s)+6));
    const flank=car.flank*(1.5+.45*Math.sin(car.age*1.8));
    const aim=lerp(truck.side+car.flank*.48,flank,smoothstep(7,23,gap));
    drive(car,speed,pass(car,aim),dt,leader?leader.s-6:truck.s-5.05);
    if (leader || car.cooldown>0 || invulnerable>0 || truck.s-car.s>5.1 || Math.abs(car.side-truck.side)>1.75) return;
    const dir=car.side>truck.side?-1:1;
    health=Math.max(0,health-20);
    truck.speed*=.69;truck.kick=dir*11;truck.slip=-dir*.82;
    car.speed=truck.speed*.5;car.cooldown=2.1;car.kick=-dir*5;
    invulnerable=1.8;
    emit('ram',{car,x:lerp(car.x,truck.x,.44),z:lerp(car.z,truck.z,.44),y:truck.y,speed:car.speed+5});
  }

  // Keep the truck's forward momentum on release. Higher screen contact
  // gives more hang time, a faster throw travels further back. At centre
  // screen aim at the officer the camera is following.
  function throwStrip({x=.5,y=.45,speed=12}={}) {
    if (result) return false;
    const focus=police()[0],flight=.39+.28*clamp(y ?? .45,0,1);
    const s=clamp(truck.s-1.95+(truck.speed-clamp(speed,4,27))*flight,0,route.length);
    const side=(focus?.side ?? truck.side)-8*clamp((x ?? .5)-.5,-.5,.5);
    const p=route.at(s),end=position(p,side),dx=Math.sin(truck.yaw),dz=Math.cos(truck.yaw);
    const start={x:truck.x-1.95*dx+.24*dz,z:truck.z-1.95*dz-.24*dx,y:truck.y+1.72};
    const strip={...start,s,side,start,end:{...end,y:ground(end.x,end.z,truck.y)+.045},yaw:heading(p),
      width:.38,age:0,flight,deployed:false};
    strips.push(strip);
    emit('throw',{...start,car:truck,speed,strip});
    return true;
  }

  function disable(car,dir) {
    if (car.kind==='police') {
      score++;
      backup=Math.max(backup,time+2.3);
    }
    car.wreck=true;car.spin=dir*(2.8+random()*1.6);
    const kick=Math.min(9,car.speed*.46);
    car.vx=car.speed*Math.sin(car.yaw)+dir*kick*Math.cos(car.yaw);
    car.vz=car.speed*Math.cos(car.yaw)-dir*kick*Math.sin(car.yaw);
  }

  function deploy(strip,dt) {
    strip.age+=dt;
    if (!strip.deployed) {
      const t=Math.min(1,strip.age/strip.flight),{start,end}=strip;
      strip.x=lerp(start.x,end.x,t);strip.z=lerp(start.z,end.z,t);
      strip.y=lerp(start.y,end.y,t)+4.905*strip.flight**2*t*(1-t);
      if (t<1) return false;
      strip.deployed=true;
      emit('deploy',{strip,car:truck,x:strip.x,y:strip.y,z:strip.z,speed:0});
    }
    strip.width=lerp(.38,3.1,smoothstep(0,.13,strip.age-strip.flight));
    for (const car of cars) {
      // Front or rear axle crossing a deployed strip. The interval covers
      // one movement step even for a patrol car at full speed.
      const gap=Math.abs(car.s-strip.s);
      if (car.wreck || Math.abs(gap-1.42)>.46 || Math.abs(car.side-strip.side)>strip.width/2+.74) continue;
      disable(car,car.side>0?-1:1);
      emit('spike',{strip,car,x:strip.x,y:strip.y,z:strip.z,speed:car.speed});
      return true;
    }
    return truck.s-strip.s>95 || strip.age>8;
  }

  function coast(car,dt) {
    if (car.crashed || !car.speed) return;
    car.x+=car.vx*dt;car.z+=car.vz*dt;
    car.y=ground(car.x,car.z,car.y);
    car.yaw+=car.spin*dt;car.roll=car.spin*.042;
    car.spin=damp(car.spin,0,.95,dt);
    const v=Math.hypot(car.vx,car.vz),k=Math.max(0,1-6*dt/v);
    const dx=car.vx/v,dz=car.vz/v;
    car.speed=v*k;car.vx*=k;car.vz*=k;
    const hit=obstacle(car.x,car.y,car.z,1.65);
    const other=cars.find(c=>c!==car && !c.wreck && Math.abs(c.y-car.y)<2 && Math.hypot(c.x-car.x,c.z-car.z)<2.8);
    if (!hit && !other) return;
    if (other) disable(other,-Math.sign(car.spin));
    car.crashed=true;car.speed=car.vx=car.vz=0;
    emit('crash',{car,other,hit,x:car.x,y:car.y,z:car.z,dx,dz,speed:v});
  }

  function step(dt) {
    time+=dt;invulnerable-=dt;
    while (traffic<truck.s+180 && traffic<route.length) {
      const p=route.at(traffic);
      if (edge(p)>1.15 && !cars.some(c=>Math.abs(c.s-traffic)<32))
        cars.push(vehicle('civilian',traffic,9.5+random()*3.5,lane(p)));
      traffic+=52+random()*34;
    }
    for (let i=cars.length-1;i>=0;i--) {
      const c=cars[i];
      if (c.s<truck.s-145 || c.s>=route.length) cars.splice(i,1);
      else if (c.wreck) coast(c,dt);
      else if (c.kind==='civilian') drive(c,Math.min(c.cruise,pace(c.s)),lane(route.at(c.s)),dt);
    }
    drive(truck,pace(truck.s),pass(truck,lane(route.at(truck.s))),dt,route.length);
    const units=police();
    dispatch(units);
    for (let i=0;i<units.length;i++) pursue(units[i],units[i-1],dt);
    for (let i=strips.length-1;i>=0;i--) if (deploy(strips[i],dt)) strips.splice(i,1);
    if (!health) result='lost';
    else if (truck.s>=route.length) result='won';
  }

  return {truck,cars,strips,throwStrip,
    update(dt) {
      const n=Math.ceil(dt*60);
      for (let i=0;i<n && !result;i++) step(dt/n);
    },
    get health() {return health;},get score() {return score;},get progress() {return truck.s/route.length;},
    get result() {return result;},get focus() {return police()[0] ?? null;},
  };
}
