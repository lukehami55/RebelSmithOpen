// People leave home and come home: a car backs down its drive, waits at the kerb for a gap and drives off; another slows, indicates
// and turns in where a car is missing at this hour. The way is one curve of the rear axle, straight down the drive and round into the
// lane beside it, driven one way to leave and the other to arrive. Pure; no three.
import {discOverlap} from '../physics/shapes.js';
import {hourShare} from './demand.js';

const STEP=.25,RADIUS=4.8,hit={},paved=/^(road|parking|driveway|sidewalk|path|hard|curb)$/;
const p={x:0,y:0,z:0,dx:0,dz:0,i:0};

/** From a place beside a lane into it. spot {x,z,yaw}: the car as it stands; on {x,z,dx,dz}: the lane there. Returns the poses of the
 *  car's middle every STEP metres [{x,z,yaw}], gear (1 forward, -1 back), hold (the step where its leading end comes to the lane), or
 *  null where the two do not meet near a right angle or the drive is too short to turn out of. */
export function wayOut({front,end,axles},spot,on,width=3.3) {
  const hx=Math.sin(spot.yaw),hz=Math.cos(spot.yaw),away=(on.x-spot.x)*-on.dz+(on.z-spot.z)*on.dx; // metres from the spot to the lane, to its left
  const nx=-on.dz*Math.sign(away),nz=on.dx*Math.sign(away),square=hx*nx+hz*nz;
  if (Math.abs(square)<.86) return null;
  const gear=square>0?1:-1,mx=hx*gear,mz=hz*gear,ex=on.dx*gear,ez=on.dz*gear;
  const rx=spot.x+hx*axles[1],rz=spot.z+hz*axles[1];
  // Where the line down the drive meets the lane, and how much of each the curve takes.
  const run=((on.x-rx)*nx+(on.z-rz)*nz)/(mx*nx+mz*nz),turn=Math.acos(Math.max(-1,Math.min(1,mx*ex+mz*ez))),tangent=RADIUS*Math.tan(turn/2);
  const line=run-tangent,arc=RADIUS*turn,total=line+arc+.5;
  if (line<.3 || run>45) return null;
  const side=Math.sign(mx*ez-mz*ex),poses=[],lead=gear>0?front-axles[1]:axles[1]-end;
  let hold=-1;
  for (let k=0;k*STEP<=total;k++) {
    const d=k*STEP,a=Math.min(turn,Math.max(0,d-line)/RADIUS),c=Math.cos(a),s=Math.sin(a)*side,tx=mx*c-mz*s,tz=mz*c+mx*s;
    const straight=Math.min(d,line)+Math.sin(a)*RADIUS,over=(1-Math.cos(a))*RADIUS*side,past=Math.max(0,d-line-arc);
    const x=rx+mx*straight-mz*over+tx*past,z=rz+mz*straight+mx*over+tz*past,yaw=Math.atan2(tx*gear,tz*gear);
    if (hold<0 && ((on.x-x)*nx+(on.z-z)*nz)-lead*(tx*nx+tz*nz)<width/2+.35) hold=k;
    poses.push({x:x-Math.sin(yaw)*axles[1],z:z-Math.cos(yaw)*axles[1],yaw});
  }
  return {poses,gear,hold:Math.max(0,hold)};
}

export function createDriveways({world,index,cars,fleet,random,visible,hour,room,claim,join,settle,honk=()=>{}}) {
  const trips=new Map(),stats={left:0,home:0};
  let scan=2;
  const street=l=>!l.isLink && !l.minor && !l.freeway && !l.level && !l.temp && l.speed<=16 && l.nextLanes?.length>0;
  /** Would the car, at a pose, touch another vehicle, moving or parked, or somebody on foot? */
  function touches(car,spec,at,others,m,but=null) {
    const s=Math.sin(at.yaw),c=Math.cos(at.yaw),mid=(spec.front+spec.end)/2,x=at.x+s*mid,z=at.z+c*mid,l=(spec.front-spec.end)/2+m,w=spec.width/2+m*.5;
    const meets=o=>{
      if (o===car || o===but || Math.abs(o.x-x)>14 || Math.abs(o.z-z)>14 || Math.abs(o.y-at.y)>2.4) return false;
      const S=o.spec;
      if (!S) return Math.abs((o.x-x)*s+(o.z-z)*c)<l+(o.r ?? .5) && Math.abs((o.x-x)*c-(o.z-z)*s)<w+(o.r ?? .5);
      const os=Math.sin(o.yaw),oc=Math.cos(o.yaw),om=(S.front+S.end)/2,dx=o.x+os*om-x,dz=o.z+oc*om-z,ol=(S.front-S.end)/2,ow=S.width/2,co=Math.abs(s*os+c*oc),si=Math.abs(s*oc-c*os);
      return Math.abs(dx*s+dz*c)<l+ol*co+ow*si && Math.abs(dx*c-dz*s)<w+ol*si+ow*co && Math.abs(dx*os+dz*oc)<ol+l*co+w*si && Math.abs(dx*oc-dz*os)<ow+l*si+w*co;
    };
    return cars.some(meets) || others.some(o=>!o.room && meets(o));
  }
  /** The way between a parked place and the lane before the house, if a car can drive it. */
  function way(f,spec) {
    const n=index.nearest(f.x,f.z,34,street);
    if (!n || n.lane.oneway && n.lane.count>2) return null;
    const out=wayOut(spec,f,n,n.lane.width ?? 3.3);
    if (!out) return null;
    const last=out.poses.at(-1),s=index.project(n.lane,last.x,last.z,n.s);
    if (s<spec.front+2 || s>n.lane.length-spec.front-6) return null;
    index.at(n.lane,s,p);
    if (Math.abs((last.x-p.x)*-p.dz+(last.z-p.z)*p.dx)>.8 || Math.sin(last.yaw)*p.dx+Math.cos(last.yaw)*p.dz<.96) return null; // the street bends away
    let y=f.y;
    for (let k=0;k<out.poses.length;k+=2) {
      const at=out.poses[k],sn=Math.sin(at.yaw),c=Math.cos(at.yaw),g=world.groundAt(at.x,at.z,y+1);
      if (!g || Math.abs(g.y-y)>.4 || k>4 && !paved.test(g.surface ?? '')) return null;
      at.y=y=g.y;if (out.poses[k+1]) out.poses[k+1].y=y;
      for (const e of [spec.axles[0],0,spec.axles[1]]) for (const o of world.colliders(at.x+sn*e,at.z+c*e,1.2) ?? []) if (!o.gone && o.kind!=='car' && o.y1>y+.35 && o.y0<y+1.3 && discOverlap(o,at.x+sn*e,at.z+c*e,spec.width/2-.05,hit)) return null;
    }
    // Others parked in the same drive.
    let shut=false;
    fleet.parkedNear(f.x,f.z,26,o=>{if (o!==f && !shut) for (let k=0;k<out.poses.length;k+=3) if (touches(null,spec,out.poses[k],[o],.05)) {shut=true;break;}});
    return shut?null:Object.assign(out,{lane:n.lane,s});
  }
  /** Nobody comes along the lane who would have to brake hard. */
  const gap=(q,car)=>{for (const o of q.lane.cars) if (o!==car && o.s>q.s-9-o.v*5.5 && o.s-o.len<q.s+5) return false;return true;};
  function survey(cx,cz,others) {
    const h=hour(),busy=Math.min(1,hourShare(h,'local')*13);
    if (trips.size>=3 || random()>busy) return;
    const homeward=h>=15 && h<21?.65:h>=9 && h<15?.45:h<9?.12:.5,arrive=random()<homeward,found=[];
    fleet.parkedNear(cx,cz,arrive?150:115,f=>{if (!f.garage && !f.owner && f.spec.mass<4000) found.push(f);},arrive);
    // The first of a few that will do; those in sight are tried first.
    const pick=[];
    for (let k=0;k<8 && found.length;k++) {const f=found.splice(Math.floor(random()*found.length),1)[0];if (Math.hypot(f.x-cx,f.z-cz)>16 && world.groundAt(f.x,f.z,f.y+1)?.surface==='driveway') pick.push(f);}
    pick.sort((a,b)=>visible(b.x,b.y,b.z)-visible(a.x,a.y,a.z));
    for (const f of pick.slice(0,3)) {
      if ([...trips.values()].some(q=>Math.hypot(q.x-f.x,q.z-f.z)<30)) continue;
      if (!arrive) {
        const w=way(f,f.spec);
        if (!w || touches(null,f.spec,w.poses[2],others,.1,f)) continue;
        const car=room()?claim(f):null;
        if (!car) return;
        trips.set(car,{...w,car,x:f.x,z:f.z,k:0,v:0,pause:1.6+random()*2.5,idle:0,home:false});
        return;
      }
      // Somebody already on the way along the street has reached home.
      const n=index.nearest(f.x,f.z,34,street);
      if (!n) continue;
      const late=[n.lane,...n.lane.prevLanes.flatMap(l=>l.isLink?l.prevLanes:[l])];
      for (const lane of late) for (const car of lane.cars) {
        const s=car.spec,ahead=lane===n.lane?n.s-car.s:lane.length-car.s+n.s;
        if (car.home || car.round || car.kept || car.trailer || s.mass>4000 || s.motorcycle || s.lightbar || car.v<2 || ahead<car.v*car.v/3+14 || ahead>130 || lane!==n.lane && car.next?.nextLanes?.[0]!==n.lane && car.next!==n.lane) continue;
        const w=way(f,s);
        if (!w || w.gear>0) break; // nose in, as most park
        car.home={f,way:w,lane:w.lane,s:w.s+s.front};
        return;
      }
    }
  }
  function update(dt,cx,cz,others) {
    if ((scan-=dt)<=0) {scan=2.4+random()*2;survey(cx,cz,others);}
    // Come to the drive: off the lane and in.
    for (const car of cars) if (car.home) {
      const {f,way:w,lane,s}=car.home;
      if (car.mode!=='drive' || !f.hidden || index.byId.get(lane.id)!==lane || car.lane===lane && car.s>s+1.5 || car.lane!==lane && car.next?.nextLanes?.[0]!==lane && car.next!==lane && car.lane.nextLanes?.[0]!==lane) {car.home=null;continue;}
      if (car.lane!==lane || car.s<s-.3 || car.v>4.5) continue;
      car.home=null;
      if (w.poses.some((at,k)=>k%3===0 && touches(car,car.spec,at,others,.1))) continue;
      const i=lane.cars.indexOf(car);
      if (i>=0) lane.cars.splice(i,1);
      car.mode='lot';car.by=null;
      const end=w.poses.at(-1);
      trips.set(car,{...w,car,x:f.x,z:f.z,f,k:0,v:Math.min(car.v,3.2),pause:0,idle:0,home:true,hold:0,poses:[...w.poses].reverse(),gear:1,offX:car.x-end.x,offZ:car.z-end.z,offYaw:Math.atan2(Math.sin(car.yaw-end.yaw),Math.cos(car.yaw-end.yaw))});
    }
    for (const [car,q] of trips) {
      if (car.mode!=='lot' || !cars.includes(car)) {trips.delete(car);continue;}
      const l=car.fleet.lights,last=q.poses.length-1;
      l.head=Math.max(l.head,0);l.turn=q.home?0:q.k>=q.hold?1:0;
      if (q.pause>0) {q.pause-=dt;l.brake=1;l.reverse=q.gear<0 && q.pause<1?1:0;continue;}
      // At the kerb it looks both ways; once its tail is out the others wait for it.
      const out=!q.home && q.k>q.hold,wait=!q.home && !out && (q.hold-q.k)*STEP<.3+q.v*q.v/2 && !gap(q,car);
      const next=q.poses[Math.min(last,Math.ceil(q.k+(.8+q.v*q.v/2.4)/STEP))],stop=wait || touches(car,car.spec,next,others,.25);
      q.idle=stop?q.idle+dt:0;
      if (q.idle>6 && q.idle-dt<=6 && out) honk(car);
      const left=(last-q.k)*STEP,v=q.v=stop?Math.max(0,q.v-3.5*dt):Math.min(q.home?3.2:q.gear<0?1.7:2.6,q.v+(q.v<.4?.7:1.1)*dt,Math.sqrt((q.home?1.8:3)*left)+.15);
      q.k=Math.min(last,q.k+v*dt/STEP);
      const i=Math.min(last-1,Math.floor(q.k)),f=q.k-i,a=q.poses[i],b=q.poses[i+1],bend=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw)),x0=car.x,z0=car.z,ease=q.home?Math.max(0,1-q.k/14)**2:0;
      car.x=a.x+(b.x-a.x)*f+(q.offX ?? 0)*ease;car.z=a.z+(b.z-a.z)*f+(q.offZ ?? 0)*ease;car.yaw=a.yaw+bend*f+(q.offYaw ?? 0)*ease;
      car.v=v;car.vx=(car.x-x0)/(dt || 1);car.vz=(car.z-z0)/(dt || 1);
      const s=Math.sin(car.yaw),c=Math.cos(car.yaw),[fa,ba]=car.spec.axles,g0=world.groundAt(car.x+s*fa,car.z+c*fa,car.y+1),g1=world.groundAt(car.x+s*ba,car.z+c*ba,car.y+1);
      if (g0 && g1) {car.y+=((g0.y+g1.y)/2-car.y)*Math.min(1,dt*12);car.pitch+=(-Math.atan2(g0.y-g1.y,fa-ba)-car.pitch)*Math.min(1,dt*8);}
      car.roll*=Math.max(0,1-dt*4);
      const lock=Math.atan(bend/STEP*(fa-ba))*q.gear;
      car.fleet.steer+=(Math.max(-.6,Math.min(.6,lock))-car.fleet.steer)*Math.min(1,dt*5);
      car.fleet.spin=q.gear*v/car.spec.radius;car.fleet.wheelAngle+=car.fleet.spin*dt;
      l.reverse=q.gear<0?1:0;l.brake=stop || v<.2 || q.home && left<4?1:0;
      if (q.k<last-1e-3) continue;
      trips.delete(car);l.reverse=0;l.turn=0;
      if (q.home) {fleet.remove(fleet.take(q.f));settle(car);stats.home++;}
      else {join(car,q.lane);stats.left++;}
    }
  }
  /** Those on the lane keep clear of one that is backing out into it. */
  const rooms=list=>{for (const [car,q] of trips) if (!q.home && q.k>q.hold-2) {const e=q.poses.at(-1);list.push(q.room??={x:e.x,z:e.z,y:car.y,r:3.4,vx:0,vz:0,room:true});}};
  return {update,rooms,trips,stats,clear() {trips.clear();for (const c of cars) if (c.home) c.home=null;scan=2;}};
}
