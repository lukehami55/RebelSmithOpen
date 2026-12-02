// Driving decisions along the lane graph: following, signals, stop signs, yielding,
// lane changes. Pure: no three, no rendering. One `car` per vehicle:
//   {lane,prev,next,s (front bumper),v,a,len,spec,lat,latV,turn,wait,stopped,...}
import {idm,stopping,worthChanging} from './idm.js';
import {signalState} from './signals.js';

const DRIVER={a:1.7,b:2.2,T:1.3,s0:2.1};
const p={x:0,y:0,z:0,dx:0,dz:0,i:0};

export function chooseNext(car,random) {
  const options=car.lane.nextLanes;
  if (!options?.length) return null;
  if (!car.lane.isLink && options.some(o=>o.turn)) {
    const weight=o=>(o.nextLanes.length?1:.02)*(o.turn==='s'?5:o.turn==='r'?2.2:o.turn==='l'?1.8:o.turn==='u'?(options.length>1?.02:1):1);
    let r=random()*options.reduce((t,o)=>t+weight(o),0);
    for (const o of options) if ((r-=weight(o))<=0) return o;
  }
  return options[Math.floor(random()*options.length)];
}

/** Sort each lane's cars front first. */
export function indexCars(cars) {
  for (const c of cars) if (c.lane) c.lane.cars.length=0;
  for (const c of cars) if (c.lane && c.mode==='drive') c.lane.cars.push(c);
  for (const c of cars) if (c.lane && c.lane.cars.length>1) c.lane.cars.sort((a,b)=>b.s-a.s);
}

/** Leader ahead along the route: {gap,v} (gap bumper to bumper). */
export function leaderOf(car,lane=car.lane,s=car.s,next=car.next,reach=90) {
  let best=Infinity,v=0;
  for (const o of lane.cars) if (o!==car && o.s>s-.01 && o.s-o.len-s<best) {best=o.s-o.len-s;v=o.v;}
  if (best<Infinity) return {gap:best,v};
  let d=lane.length-s,at=next;
  for (let k=0;k<3 && at && d<reach;k++) {
    let found=false;
    for (const o of at.cars) if (o!==car) {const g=d+o.s-o.len;if (g<best) {best=g;v=o.v;found=true;}}
    // Cars already past into the lane after, whose tails are still behind.
    if (found) break;
    d+=at.length;
    at=at.nextLanes[0];
  }
  return {gap:best,v};
}

/** May this car enter its junction link now? Returns true when it must wait at the line. */
export function mustWait(car,link,index,time) {
  const lane=car.lane,control=lane.control,d=lane.stopAt-car.s;
  if (control==='signal' && lane.signal) {
    const state=signalState(lane.signal.node,lane.signal.phase,time);
    const red=state==='red' || state==='yellow' && stopping(car.v,Math.max(.1,d))<3.1;
    if (red && link.turn==='r' && car.stopped>.9 && state==='red') {/* right on red after a stop, if clear */} else if (red) return true;
  }
  if (control==='stop' && car.stopped<.75) return true;
  // Room to clear the junction.
  const exit=link.nextLanes[0];
  if (exit) for (const o of exit.cars) if (o.v<1.5 && o.s-o.len<car.len+2.5) return true;
  const patience=car.wait>14;
  for (const {link:other,merge} of index.conflicts(link)) {
    for (const o of other.cars) {
      if (o===car) continue;
      if (merge?o.s<other.length+o.len:o.s-o.len<other.length*.72) return true;
    }
    if (merge && exit) for (const o of exit.cars) if (o.prev===other && o.s-o.len<2) return true;
    const from=other.prevLanes[0];
    if (!from || !from.cars.length) continue;
    const o=from.cars[0];
    if (o===car) continue;
    if (o.lane===other) return true; // entered earlier in this same step
    if (o.next===other && o.s>(from.stopAt || from.length)+.6) return true; // past its line, committed
    if (o.next!==other || patience && o.v<.5 && car.wait>o.wait) continue;
    const gap=from.length-o.s;
    let priority;
    if (from.control==='signal' && from.signal) {
      if (signalState(from.signal.node,from.signal.phase,time)!=='green') continue;
      priority=rank(link.turn)<rank(other.turn);
      if (control==='signal' && lane.signal && signalState(lane.signal.node,lane.signal.phase,time)==='red') priority=true;
    } else if (from.control==='stop') {
      if (control!=='stop') priority=false;
      else priority=o.stopped>car.stopped+.05 || (Math.abs(o.stopped-car.stopped)<=.05 && o.id<car.id);
      if (!(o.stopped>.6)) priority=false;
    } else priority=control==='stop' || lane.minor || rank(link.turn)<rank(other.turn);
    if (!priority) continue;
    const eta=gap/Math.max(o.v,2.2);
    if (from.control==='stop'?gap<6:eta<(merge?4.2:4.6)) return true;
  }
  return false;
}
const rank=turn=>turn==='s'?2:turn==='r'?2:turn==='l'?1:0;

/** Advance one car's longitudinal state. obstacle: {gap,v}|null from the world around it. */
export function drive(car,dt,index,time,random,obstacle,haste=1) {
  const lane=car.lane;
  let v0=Math.min(lane.speed*car.style*haste,index.limitAt(lane,car.s)*(.85+.15*car.style));
  if (!car.next) car.next=chooseNext(car,random);
  const left=lane.length-car.s;
  if (car.next) v0=Math.min(v0,Math.sqrt(index.limitAt(car.next,0)**2+2*1.8*Math.max(0,left)));
  const lead=leaderOf(car);
  let a=idm(car.v,v0,lead.gap,lead.v,DRIVER);
  if (obstacle) a=Math.min(a,idm(car.v,v0,obstacle.gap,obstacle.v,{...DRIVER,s0:2.6}));
  // Junction line.
  car.waiting=false;
  if (!lane.isLink && car.next?.isLink) {
    const line=lane.stopAt>0?lane.stopAt:lane.length,d=line-car.s;
    if (d>-.6 && d<Math.max(26,car.v*car.v/3.4+8)) {
      if (mustWait(car,car.next,index,time)) {
        a=Math.min(a,idm(car.v,v0,Math.max(.05,d+1.4),0,{...DRIVER,s0:1.5}));
        car.waiting=true;
        if (d<3.2 && car.v<.35) {car.stopped+=dt;car.wait+=dt;}
      }
    }
  } else if (!car.next && left<60) a=Math.min(a,idm(car.v,v0,Math.max(.05,left),0,DRIVER)); // road ends here
  a=Math.max(-8.5,a);
  car.a=a;
  car.v=Math.max(0,car.v+a*dt);
  if (car.v<.04 && a<0) car.v=0;
  car.s+=car.v*dt;
  car.latT=Math.max(0,car.latT-dt);
  while (car.s>car.lane.length && car.next) {
    car.s-=car.lane.length;
    car.prev=car.lane;car.lane=car.next;car.next=chooseNext(car,random);
    car.stopped=0;car.wait=0;
  }
  if (car.s>car.lane.length) {car.s=car.lane.length;car.v=0;car.done=true;}
  changeLane(car,dt,index,v0,lead,random);
  // Signals: the coming link, or the change under way.
  const link=car.lane.isLink?car.lane:car.next?.isLink && car.lane.length-car.s<42?car.next:null;
  car.turn=link?.turn==='l' || link?.turn==='u'?-1:link?.turn==='r'?1:car.latT>0?Math.sign(car.latFrom)*-1:0;
  return car;
}

function changeLane(car,dt,index,v0,lead,random) {
  car.think-=dt;
  if (car.think>0 || car.lane.isLink || car.latT>0) return;
  car.think=1.2+random()*1.6;
  const lane=car.lane;
  if (lane.length-car.s<38 || car.s<16 || car.v<3) return;
  const own=idm(car.v,v0,lead.gap,lead.v,DRIVER);
  for (const id of [lane.left,lane.right]) {
    const other=id && index.byId.get(id);
    if (!other || other.isLink) continue;
    const s=car.s/lane.length*other.length;
    let ahead=Infinity,av=0,behind=Infinity,bv=0;
    for (const o of other.cars) {
      if (o.s>=s) {if (o.s-o.len-s<ahead) {ahead=o.s-o.len-s;av=o.v;}} else if (s-car.len-o.s<behind) {behind=s-car.len-o.s;bv=o.v;}
    }
    if (ahead<4 || behind<4) continue;
    const target=idm(car.v,v0,ahead,av,DRIVER),follower=behind===Infinity?0:idm(bv,bv+2,behind,car.v,DRIVER);
    if (!worthChanging({own,target,followerAfter:follower,threshold:.45})) continue;
    index.at(lane,car.s,p);
    const x=p.x,z=p.z,dx=p.dx,dz=p.dz;
    index.at(other,s,p);
    // Signed sideways distance, positive to the right of travel (-left).
    const side=(p.x-x)*-dz+(p.z-z)*dx;
    car.lane=other;car.s=s;car.next=chooseNext(car,random);car.prev=null;
    car.latFrom=-side;car.latT=car.latTime=2.4;
    return;
  }
}
/** Current sideways offset (right positive) during a lane change. */
export function lateral(car) {
  if (!(car.latT>0)) return 0;
  const t=car.latT/car.latTime;
  return car.latFrom*t*t*(3-2*t);
}
