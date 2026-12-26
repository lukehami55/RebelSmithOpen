// A driver who can go no further (a dead end, a road shut by a wreck or a crater) turns in the road: full lock one way, back on
// the other lock, and off the way it came. The turn is worked out whole before it begins, from the size of the car and the room
// between the kerbs, then driven leg by leg with a pause at each change of gear. Pure; no three.
import {discOverlap} from '../physics/shapes.js';

const TAU=Math.PI*2,wrap=a=>{a=(a+Math.PI)%TAU;return (a<0?a+TAU:a)-Math.PI;};
const STEP=.2,LOCK=.6;

/** The turn in the frame of the lane: along (ahead), across (towards the lane it wants), turned (0 to half a turn).
 *  across: how far over the other lane runs; near, far: the kerbs (near below 0); ahead, behind: room along the lane.
 *  Returns [{a,u,t,gear,steer}] every STEP metres from where it stands, or null where it cannot be done in seven legs. */
export function planTurn({front,end,axles,width},{across,near,far,ahead=Infinity,behind=Infinity}) {
  const wb=axles[0]-axles[1],back=axles[1],half=width/2;
  // The middle of the car (between the axles) at (0,0); worked from the rear axle.
  let a=back,u=0,t=0,gear=1,legs=1;
  const out=[],mid=steer=>out.push({a:a-Math.cos(t)*back,u:u-Math.sin(t)*back,t,gear,steer});
  /** How far the worst corner is over the kerb or the room there is; only the leading end counts. */
  const over=(gear,a,u,t)=>{
    const s=(gear>0?front:end)-back,c=Math.cos(t),n=Math.sin(t);
    let worst=-Infinity;
    for (const k of [-half,half]) {const x=a+c*s-n*k,y=u+n*s+c*k;worst=Math.max(worst,y-far,near-y,x-ahead,-behind-x);}
    return worst;
  };
  let run=0;
  mid(0);
  for (let i=0;i<600;i++) {
    let steer;
    if (gear>0) {
      // Towards a point on the far lane a little ahead; full lock until it can be reached.
      const la=5.2,tx=a-la,ty=across,want=wrap(Math.atan2(ty-u,tx-a)-t),bend=2*Math.sin(want)/Math.hypot(ty-u,tx-a);
      steer=t<Math.PI*.55?LOCK:Math.max(-LOCK,Math.min(LOCK,Math.atan(bend*wb)));
      if (t>Math.PI-.05 && Math.abs(u-across)<.3 && Math.abs(steer)<.12) return out;
    } else steer=-LOCK;
    const k=Math.tan(steer)/wb*gear*STEP,na=a+Math.cos(t+k/2)*gear*STEP,nu=u+Math.sin(t+k/2)*gear*STEP,nt=t+k,o=over(gear,na,nu,nt);
    if (o>0 && o>over(gear,a,u,t)-1e-6 || gear<0 && nt>Math.PI-.1) {
      if (++legs>7 || run<2) return null;
      gear=-gear;run=0;continue;
    }
    a=na;u=nu;t=nt;run++;
    mid(steer);
  }
  return null;
}

/** The lanes that come the other way beside a car, nearest first, as far as they lie side by side:
 *  [{lane,s,across,width}], across in metres to the left of the car. */
export function oncoming(index,car,reach=13) {
  const dx=Math.sin(car.yaw),dz=Math.cos(car.yaw),out=[];
  for (const l of index.nearby(car.x,car.z,24)) {
    if (l.isLink || l.temp || l===car.lane) continue;
    const n=index.nearest(car.x,car.z,reach,q=>q===l);
    if (!n || n.dx*dx+n.dz*dz>-.92 || Math.abs(n.y-car.y)>1.2) continue;
    const across=(n.x-car.x)*dz-(n.z-car.z)*dx,width=l.width ?? 3.3;
    if (across>2 && Math.abs((n.x-car.x)*dx+(n.z-car.z)*dz)<1.5) out.push({lane:l,s:n.s,across,width});
  }
  out.sort((a,b)=>a.across-b.across);
  let edge=(car.lane?.width ?? 3.3)/2;
  for (let i=0;i<out.length;i++) {
    if (out[i].across-out[i].width/2>edge+1.6) {out.length=i;break;} // a median, or another road
    edge=out[i].across+out[i].width/2;
  }
  return out;
}

export function createTurns({world,index,cars,random,join,honk}) {
  const turns=new Map(),hit={},drivable=/^(road|parking|driveway)$/;
  const place=(q,k)=>{ // the pose k steps in, on the ground
    const i=Math.min(q.path.length-2,Math.floor(k)),f=Math.min(1,k-i),p=q.path[i],n=q.path[i+1],a=p.a+(n.a-p.a)*f,u=p.u+(n.u-p.u)*f;
    return {x:q.x+q.dx*a+q.dz*u,z:q.z+q.dz*a-q.dx*u,yaw:q.yaw+p.t+(n.t-p.t)*f,gear:n.gear,steer:n.steer};
  };
  /** Would the car, at a pose, touch another (grown by m)? */
  function touches(car,at,m) {
    const s=Math.sin(at.yaw),c=Math.cos(at.yaw),mid=(car.spec.front+car.spec.end)/2,x=at.x+s*mid,z=at.z+c*mid,l=(car.spec.front-car.spec.end)/2+m,w=car.width/2+m*.5;
    for (const o of cars) {
      if (o===car || Math.abs(o.x-x)>14 || Math.abs(o.z-z)>14 || Math.abs(o.y-car.y)>2.4) continue;
      const os=Math.sin(o.yaw),oc=Math.cos(o.yaw),om=(o.spec.front+o.spec.end)/2,dx=o.x+os*om-x,dz=o.z+oc*om-z,ol=(o.spec.front-o.spec.end)/2,ow=o.width/2,co=Math.abs(s*os+c*oc),si=Math.abs(s*oc-c*os);
      if (Math.abs(dx*s+dz*c)<l+ol*co+ow*si && Math.abs(dx*c-dz*s)<w+ol*si+ow*co && Math.abs(dx*os+dz*oc)<ol+l*co+w*si && Math.abs(dx*oc-dz*os)<ow+l*si+w*co) return o;
    }
    return null;
  }
  /** Begin to turn round, if this car can here and now. ahead: metres free before its bumper. */
  function begin(car,ahead=Infinity) {
    const s=car.spec,lane=car.lane;
    if (car.mode!=='drive' || car.trailer || s.mass>4000 || s.motorcycle || lane.isLink || lane.speed>20 || lane.oneway || turns.size>=6 || !Number.isFinite(car.x)) return false;
    const other=oncoming(index,car);
    if (!other.length) return false;
    const to=other.at(-1);
    if (!to.lane.nextLanes?.length || to.lane.length-to.s<4) return false;
    // Nobody coming who would have to brake for it.
    for (const {lane:l,s:at} of other) for (const o of l.cars) if (o.v>1 && o.s<at+8 && o.s>at-14-o.v*5) return false;
    let behind=Infinity;
    for (const o of cars) if (o!==car && o.mode!=='lot') {const dx=o.x-car.x,dz=o.z-car.z,al=dx*Math.sin(car.yaw)+dz*Math.cos(car.yaw);if (al<0 && al>-30 && Math.abs(dx*Math.cos(car.yaw)-dz*Math.sin(car.yaw))<2) behind=Math.min(behind,-al-o.spec.front-.5);}
    const free=ahead===Infinity?Infinity:s.front+Math.max(0,ahead-.5),kerbs={across:to.across,near:-(lane.width ?? 3.3)/2-.3,far:to.across+to.width/2+.3};
    let path=planTurn(s,{...kerbs,ahead:free,behind});
    // Too close behind the one ahead to swing out: straight back first, as far as that takes and nobody stands there.
    for (let back=2;!path && back<=8 && back<behind+s.end-1;back+=2) {
      const turn=planTurn(s,{...kerbs,ahead:free+back,behind:behind-back});
      if (!turn) continue;
      path=[];
      for (let a=0;a>-back;a-=STEP) path.push({a,u:0,t:0,gear:-1,steer:0});
      for (const q of turn) path.push({...q,a:q.a-back});
    }
    if (!path) return false;
    const q={car,path,x:car.x,z:car.z,yaw:car.yaw,dx:Math.sin(car.yaw),dz:Math.cos(car.yaw),k:0,v:0,pause:.3,idle:0,to:to.lane};
    // On the road all the way, and clear of what stands there.
    for (let k=0;k<path.length;k+=5) {
      const at=place(q,k),sn=Math.sin(at.yaw),c=Math.cos(at.yaw);
      for (const e of [s.axles[0],0,s.axles[1]]) {
        const x=at.x+sn*e,z=at.z+c*e,g=world.groundAt(x,z,car.y+1);
        if (g && (!drivable.test(g.surface ?? 'road') || Math.abs(g.y-car.y)>1)) return false;
        for (const col of world.colliders(x,z,1.2) ?? []) if (!col.gone && col.kind!=='car' && col.y1>car.y+.35 && col.y0<car.y+1.2 && discOverlap(col,x,z,car.width/2,hit)) return false;
      }
    }
    for (let k=0;k<path.length;k+=6) {const o=touches(car,place(q,k),.1);if (o && !(o.mode==='drive' && o.v>1)) return false;}
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for (let k=0;k<path.length;k+=4) {const at=place(q,k);x0=Math.min(x0,at.x);x1=Math.max(x1,at.x);z0=Math.min(z0,at.z);z1=Math.max(z1,at.z);}
    q.room={x:(x0+x1)/2,z:(z0+z1)/2,y:car.y,r:Math.hypot(x1-x0,z1-z0)/2+2.2,vx:0,vz:0,room:true};
    car.mode='lot';car.v=0;car.by=null;turns.set(car,q);
    const i=lane.cars.indexOf(car);
    if (i>=0) lane.cars.splice(i,1);
    return true;
  }
  /** Others keep out of the room a turn needs: spots {x,z,r} for the list of what is in the way. */
  const rooms=list=>{for (const q of turns.values()) list.push(q.room);};
  function update(dt) {
    for (const [car,q] of turns) {
      if (car.mode!=='lot' || !cars.includes(car)) {turns.delete(car);continue;}
      const f=car.fleet,last=q.path.length-1,gear=q.path[Math.min(last,Math.floor(q.k)+1)].gear;
      if (q.pause>0) {q.pause-=dt;f.lights.brake=1;f.steer+=(q.path[Math.min(last,Math.floor(q.k)+1)].steer-f.steer)*Math.min(1,dt*6);continue;}
      let end=Math.floor(q.k)+1;
      while (end<last && q.path[end+1].gear===gear) end++;
      const left=(end-q.k)*STEP,look=Math.min(end,q.k+(1+q.v*q.v/3)/STEP),o=touches(car,place(q,look),.35);
      q.idle=o?q.idle+dt:0;
      if (q.idle>3 && q.idle-dt<=3) honk(car);
      // Whoever stands in its way for good is squeezed past in the end: a street must not stay shut for a hand's breadth.
      const v=q.v=o && !(q.idle>14 && (q.idle>60 || !touches(car,place(q,Math.min(end,q.k+2)),q.idle>30?-.3:.05)))?Math.max(0,q.v-4*dt):Math.min(gear>0?2.8:1.6,q.v+1.4*dt,Math.sqrt(2.4*left)+.12);
      q.k=Math.min(end,q.k+v*dt/STEP);
      const at=place(q,Math.min(q.k,last-1e-6)),x0=car.x,z0=car.z;
      car.x=at.x;car.z=at.z;car.yaw=at.yaw;car.v=v;car.vx=(car.x-x0)/(dt || 1);car.vz=(car.z-z0)/(dt || 1);
      const s=Math.sin(at.yaw),c=Math.cos(at.yaw),[fa,ba]=car.spec.axles,g0=world.groundAt(car.x+s*fa,car.z+c*fa,car.y+1),g1=world.groundAt(car.x+s*ba,car.z+c*ba,car.y+1);
      if (g0 && g1) {car.y+=((g0.y+g1.y)/2-car.y)*Math.min(1,dt*12);car.pitch+=(-Math.atan2(g0.y-g1.y,fa-ba)-car.pitch)*Math.min(1,dt*8);}
      car.roll*=Math.max(0,1-dt*4);
      f.steer+=(at.steer-f.steer)*Math.min(1,dt*6);f.spin=gear*v/car.spec.radius;f.wheelAngle+=f.spin*dt;
      f.lights.reverse=gear<0?1:0;f.lights.brake=v<.3 || left<.5?1:0;f.lights.turn=q.k<last*.7?-1:0;
      if (q.k>=last-1e-3) {f.lights.reverse=0;turns.delete(car);join(car,q.to);}
      else if (q.k>=end) {q.v=0;q.pause=.45+random()*.4;}
    }
  }
  return {begin,update,rooms,turns,clear:()=>turns.clear()};
}
