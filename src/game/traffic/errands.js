// Trips inside a lot. Stations here are vehicle centres (the pickup
// window is beside the driver). Hand back a front-bumper station on exit.
import {pointAt,lengthOf} from '../../core/line.js';
import {discOverlap} from '../physics/shapes.js';
import {doorsOf} from './footfall.js';

const hit={},paved=/^(parking|driveway|road|hard)$/;
const key=p=>Math.round(p.x*2)+','+Math.round(p.z*2);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// A quarter-circle from the aisle, then the last straight metre into
// the bay. Back out along that same sweep before following the aisle on.
export function bayPath(bay,side) {
  const {x,z,fx,fz}=bay,dx=-fz*side,dz=fx*side;
  const at=(u,v)=>[x+u*dx+v*fx,z+u*dz+v*fz];
  const points=[at(-9,-6)];
  for (let i=0;i<=16;i++) {
    const a=i*Math.PI/32;
    points.push(at(5*Math.sin(a)-5,-1-5*Math.cos(a)));
  }
  points.push([x,z]);
  return {points,total:lengthOf(points),exit:[at(-5,-6),at(9,-6)]};
}

function driveable(world,index,points) {
  const total=lengthOf(points);
  let y;
  for (let i=0;i<=Math.ceil(total);i++) {
    const p=pointAt(points,Math.min(total,i)),g=world.groundAt(p.x,p.z);
    if (!g || !paved.test(g.surface) || g.provisional || Math.abs(g.y-y)>.35) return false;
    if (g.surface==='road' && index.nearest(p.x,p.z,4,l=>!l.isLink && !l.minor && !l.level)) return false;
    y=g.y;
    for (const k of [-.9,.9]) if (!paved.test(world.groundAt(p.x-k*p.dz,p.z+k*p.dx,y+1)?.surface)) return false;
    for (const c of world.colliders(p.x,p.z,3) ?? []) {
      if (c.gone || c.y0>=y+1.5 || c.y1<=y+.2) continue;
      for (const k of [-1.45,0,1.45]) if (discOverlap(c,p.x+p.dx*k,p.z+p.dz*k,1.04,hit)) return false;
    }
  }
  return true;
}

// Only walk a clear, level line to a real entrance. The last half metre
// belongs to the threshold and can be inside its building's collider.
function doorTrip(world,bay,doors) {
  const x=bay.x+bay.fz*1.31,z=bay.z-bay.fx*1.31;
  const y=world.groundAt(x,z)?.y;
  if (!Number.isFinite(y)) return null;
  for (const door of doors) {
    const d=dist({x,z},door);
    if (d<3 || d>30) continue;
    const dx=(door.x-x)/d,dz=(door.z-z)/d;
    if (dx*bay.fz-dz*bay.fx<-.05) continue;
    let ok=true,last=y;
    for (let k=0;k<d-.55;k+=.65) {
      const px=x+k*dx,pz=z+k*dz,g=world.groundAt(px,pz,last+1);
      if (!g || !/^(parking|driveway|sidewalk|path|hard)$/.test(g.surface) || Math.abs(g.y-last)>.27) {ok=false;break;}
      last=g.y;
      for (const c of world.colliders(px,pz,.6) ?? []) if (!c.gone && c.y0<last+1.6 && c.y1>last+.1 && discOverlap(c,px,pz,.32,hit)) {ok=false;break;}
      if (!ok) break;
    }
    if (ok) return {x,y,z,tx:door.x-dx*.55,tz:door.z-dz*.55,seconds:d/1.2+.8};
  }
  return null;
}

// A one-way line admits a vehicle only into a measured gap on private
// pavement. Full lines turn away requests before they reach the street.
export function entryFree(line,queue) {
  return line.waiting.length>queue.length && line.order>=2.25 &&
    line.window>line.order+2 && line.total>=line.window+5 &&
    queue.every(q=>q.s>=8.5);
}

export function createErrands({world,index,fleet,cars,events,make,drop,visible,cap,random}) {
  const trips=new Map(),reserved=new Set(),queues=new Map();
  const stats={arrivals:0,parked:0,departures:0,orders:0,pickups:0,merged:0,full:0,bypassed:0};
  let scan=0,elapsed=0;
  function release(q) {
    trips.delete(q.car);
    if (q.bay) reserved.delete(key(q.bay));
    if (q.queue) q.queue.splice(q.queue.indexOf(q),1);
  }
  function blocked(p,q,others) {
    const occupied=o=>{
      if (o===q?.car || Math.abs(p.y-o.y)>2 || Math.abs(o.x-p.x)>12 || Math.abs(o.z-p.z)>12) return false;
      // Project both half extents into the aisle frame. Include the next
      // step of a pedestrian or a vehicle backing into this lane.
      const x=o.x-p.x,z=o.z-p.z,dx=Math.sin(o.yaw || 0),dz=Math.cos(o.yaw || 0);
      const dot=Math.abs(p.dx*dx+p.dz*dz),cross=Math.abs(p.dx*dz-p.dz*dx);
      const l=o.r || (o.length ?? 4.8)/2,w=o.r || (o.width ?? 2)/2;
      const vx=o.crossing?.dx*2 || o.vx || 0,vz=o.crossing?.dz*2 || o.vz || 0;
      for (const t of [0,.6,1.2]) {
        const a=x+vx*t,b=z+vz*t;
        if (Math.abs(a*p.dx+b*p.dz)<2.45+l*dot+w*cross && Math.abs(a*p.dz-b*p.dx)<1.1+w*dot+l*cross) return true;
      }
      return false;
    };
    return cars.some(occupied) || others.some(occupied);
  }
  function spawn(path,mode,initial,others,s=2.3) {
    if (cars.length>=cap() || trips.size>=12) return null;
    const p=pointAt(path.points,s),g=world.groundAt(p.x,p.z);
    if (!g || !initial && visible(p.x,g.y,p.z)) return null;
    p.y=g.y;
    if (blocked(p,null,others) || !driveable(world,index,path.points)) return null;
    const car=make(p);
    const q={car,path,mode,s,time:0,idle:0};
    trips.set(car,q);return q;
  }
  function survey(cx,cz,h,initial,others) {
    if (h<6 || h>=23 || trips.size>=12) return;
    const rush=h>=11 && h<14 || h>=17 && h<20;
    let attempts=0;
    for (const tile of world.source?.tiles?.values?.() ?? []) {
      const {lotStalls:rows,props}=tile.meta ?? {};
      if (!props) continue;
      for (const line of props.pickup ?? []) {
        const p=pointAt(line.points,0);
        if (Math.hypot(p.x-cx,p.z-cz)>230) continue;
        let queue=queues.get(line.id);
        if (!queue) queues.set(line.id,queue=[]);
        if (!entryFree(line,queue)) {
          stats.full++;
          // A non-customer can still pass if the planner verified an
          // independent lane past the queue. Never improvise one on a walk.
          if (line.bypass?.length>1 && random()<.25) {
            const path={points:line.bypass,total:lengthOf(line.bypass)};
            if (path.total>10 && spawn(path,'leave',initial,others)) stats.bypassed++;
          }
          continue;
        }
        if (random()>(rush?.82:.33)) continue;
        const q=spawn(line,'order',initial,others);
        if (q) {q.queue=queue;queue.push(q);}
      }
      const bays=props.bays;
      if (!rows || !bays?.length || reserved.size>=4 || attempts>=8) continue;
      const start=Math.floor(random()*bays.length);
      let doors;
      for (let j=0;j<Math.min(32,bays.length) && attempts<8;j++) {
        const i=bays[(start+j)%bays.length]*10,x=rows[i],z=rows[i+1];
        if (Math.hypot(x-cx,z-cz)>165 || rows[i+8] || fleet.parkedAt(x,z)) continue;
        // A static body has a small pose offset. On a fleet grid seam
        // it can be stored in the cell across the boundary, even if hidden.
        if (fleet.parkedAt(x-.35,z-.35) || fleet.parkedAt(x+.35,z-.35) ||
            fleet.parkedAt(x-.35,z+.35) || fleet.parkedAt(x+.35,z+.35)) continue;
        const bay={x,z,fx:rows[i+2],fz:rows[i+3]};
        if (reserved.has(key(bay))) continue;
        attempts++;
        const trip=doorTrip(world,bay,doors??=doorsOf(tile));
        if (!trip) continue;
        const path=bayPath(bay,random()<.5?1:-1);
        if (!driveable(world,index,path.exit)) continue;
        const q=spawn(path,'arrive',initial,others,0);
        if (!q) continue;
        reserved.add(key(bay));Object.assign(q,{bay,trip});
        stats.arrivals++;break;
      }
    }
    for (const [id,list] of queues) if (!list.length) queues.delete(id);
  }
  function stop(q) {
    const {car,trip}=q;
    if (q.mode==='order') {q.mode='pickup';q.time=4+random()*5;stats.orders++;}
    else if (q.mode==='pickup') {q.mode='leave';q.time=6+random()*7;stats.pickups++;}
    else if (q.mode==='arrive') {
      q.mode='park';q.time=trip.seconds+18+random()*40;
      car.fleet.who=0;stats.parked++;
      events.emit('parkWalk',trip);
    } else if (q.mode==='back') {
      q.mode='leave';q.time=.85;q.s=0;
      q.path={points:q.path.exit,total:lengthOf(q.path.exit)};
      stats.departures++;
    }
  }
  function update(dt,cx,cz,h,initial,others) {
    elapsed+=dt;
    if (elapsed>=scan) {scan=elapsed+4;survey(cx,cz,h,initial,others);}
    for (const q of trips.values()) {
      const {car,path,trip,mode}=q,f=car.fleet;
      if (car.mode!=='lot') {release(q);continue;}
      const far=Math.hypot(car.x-cx,car.z-cz)>260;
      if ((far || q.idle>75 || q.finished && q.idle>18) && !visible(car.x,car.y,car.z)) {release(q);drop(car);continue;}
      if ((q.time-=dt)>0) continue;
      if (mode==='park') {
        events.emit('parkWalk',{x:trip.tx,y:world.groundAt(trip.tx,trip.tz)?.y ?? trip.y,z:trip.tz,tx:trip.x,tz:trip.z});
        q.mode='back';q.time=trip.seconds;continue;
      }
      if (mode==='back') f.who=.6;
      const sign=mode==='back'?-1:1;
      const goal=mode==='order'?path.order:mode==='pickup'?path.window:mode==='back'?4:path.total;
      let target=goal;
      // Hold at a marked queue position instead of filling a crossing.
      if (q.queue) for (const other of q.queue) if (other!==q && other.s>q.s && other.s-5.8<target) {
        target=Math.max(q.s,path.waiting.find(s=>s<=other.s-5.8 && s>=q.s) ?? q.s);
      }
      const gap=Math.abs(target-q.s),speed=mode==='back'?1.35:mode==='arrive'?2.1:3.2;
      const check=pointAt(path.points,q.s+sign*Math.min(gap,.5+car.v*car.v/4));
      check.y=car.y;
      const wait=blocked(check,q,others);
      const v=wait?Math.max(0,car.v-4*dt):Math.min(speed,car.v+dt*1.6,Math.sqrt(3.4*gap));
      q.s+=sign*Math.min(gap,v*dt);
      const p=pointAt(path.points,q.s),g=world.groundAt(p.x,p.z,car.y+1);
      car.x=p.x;car.z=p.z;car.y=g?.y ?? car.y;
      const yaw=Math.atan2(p.dx,p.dz),turn=Math.atan2(Math.sin(yaw-car.yaw),Math.cos(yaw-car.yaw));
      car.yaw+=turn*Math.min(1,dt*12);car.v=v;car.vx=sign*v*p.dx;car.vz=sign*v*p.dz;
      f.lights.reverse=sign<0?1:0;f.lights.brake=v<.2?1:0;
      f.spin=sign*v/car.spec.radius;f.wheelAngle+=dt*f.spin;f.steer=Math.max(-.5,Math.min(.5,sign*turn*8));
      q.idle=v<.05?q.idle+dt:0;
      if (Math.abs(goal-q.s)>.01) continue;
      car.v=car.vx=car.vz=f.spin=0;f.lights.brake=1;f.lights.reverse=0;
      if (mode!=='leave') {stop(q);continue;}
      q.finished=true;
      // Transfer only to an aligned, unoccupied service aisle. A missing
      // continuation is an off-camera sink, never a jump onto an arterial.
      const n=index.nearest(car.x,car.z,1.6,l=>l.minor && !l.isLink && !l.level);
      if (!n || n.dx*p.dx+n.dz*p.dz<.88 || Math.abs(n.y-car.y)>.5 || n.lane.length-n.s<7 ||
          n.lane.cars.some(o=>o.s>n.s-8-o.v*2 && o.s-o.len<n.s+7)) continue;
      Object.assign(car,{mode:'drive',lane:n.lane,s:n.s+car.spec.front,offX:car.x-n.x,offZ:car.z-n.z,offYaw:0});
      n.lane.cars.push(car);n.lane.cars.sort((a,b)=>b.s-a.s);release(q);stats.merged++;
    }
  }
  function clear() {trips.clear();reserved.clear();queues.clear();scan=elapsed=0;}
  return {update,clear,trips,reserved,stats};
}
