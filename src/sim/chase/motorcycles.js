// The motorcycle officers: they thread between the others and round the strips, close in for a knock at the bumper and drop
// back again. A tyre that goes lays the machine on its side; the officer slides and rolls clear toward the kerb and gets up.
import {clamp,damp,lerp,smoothstep} from '../../game/core/math.js';
import {motorcycle} from '../../game/vehicles/motorcycle.js';

/** What stands in the way of others: the machine and the knees, without the air about the mirrors. */
export const BIKE={...motorcycle,width:.86};
const REACH=1.55; // from the middle of a car to the middle of a motorcycle that squeezes past it
/** On its side it rests on bar end, peg and tyre. */
export const LAID=1.21;

/** The free line nearest to the one wanted, among all that is ahead; null when there is none. */
export function thread(car,aim,bound,{cars,strips,truck,profile,random}) {
  const wall=[];
  for (const other of cars) {
    if (other===car) continue;
    const gap=other.s-car.s,closing=Math.max(0,car.speed-(other.wreck?0:other.speed));
    if (gap>-2.6 && gap<5.5+closing*1.35) wall.push([other.side,other.variant==='motorcycle'?1.15:REACH]);
    if (other.rider && other.rider.s-car.s>-2 && other.rider.s-car.s<8+car.speed) wall.push([other.rider.side,1.7]);
  }
  for (const strip of strips) {
    const gap=strip.s-car.s,known=car.known ??= new Map();
    if (!strip.deployed || strip.age-strip.flight<profile.reaction || gap<-1.2 || gap>car.speed*1.15) continue;
    // Now and then one is read too late.
    if (!known.has(strip)) known.set(strip,random()<.74);
    if (known.get(strip)) wall.push([strip.side,strip.width/2+.42]);
  }
  aim=clamp(aim,-bound,bound);
  const free=side=>Math.abs(side)<=bound+1e-6 && wall.every(([at,half])=>Math.abs(side-at)>=half-.02);
  let best=null,cost=Infinity;
  for (const side of [aim,...wall.flatMap(([at,half])=>[at-half,at+half])]) {
    const c=Math.abs(side-aim)+.4*Math.abs(side-car.side);
    if (c<cost && free(side)) {best=side;cost=c;}
  }
  return best;
}

/** One step of an officer in the chase. */
export function ride(car,dt,{truck,cars,strips,route,edge,drive,pace,time,intensity,profile,random}) {
  const gap=truck.s-car.s,bound=edge(route.at(car.s))+.5;
  car.cooldown=Math.max(0,car.cooldown-dt);
  if (gap<30) car.nerve-=dt*(.8+.6*intensity);
  // Swinging from side to side behind the truck, then a run at a corner of its bumper.
  const run=car.nerve<=0 && !car.cooldown && time>4.5,keep=11.5+2.5*Math.sin(car.age*.7+car.phase);
  const swing=Math.sin(car.age*1.45+car.phase)*Math.min(bound,2.7);
  const aim=run?truck.side+car.flank*(gap<8.5?.72:1.75):swing;
  const line=thread(car,aim,bound,{cars,strips,truck,profile,random});
  const charge=profile.closing*car.boldness*(.8+.4*intensity)+8*smoothstep(45,100,gap);
  let speed=run?truck.speed+4.5+3*intensity:truck.speed+clamp((gap-keep)*.75,-6,charge);
  if (line===null) {
    // No way through: behind the nearest one until there is.
    const front=cars.filter(o=>o!==car && o.s>car.s).sort((a,b)=>a.s-b.s)[0];
    if (front) speed=Math.min(speed,(front.wreck?4:front.speed)+Math.max(-4,(front.s-car.s-7)*.8));
  }
  car.approachSpeed=car.speed-truck.speed;
  car.attacking=false;
  drive(car,Math.max(4,Math.min(speed,pace(car.s)+charge)),line ?? car.side,dt,truck.s-(run?3.7:6.2));
  // A run that has not got there in time is broken off.
  if (run && car.nerve<-4.5) {car.nerve=2+random()*2;car.flank=-car.flank;}
}

/** Down it goes. The officer leaves it toward the nearer kerb; the machine skids on. */
export function spill(car,edge,random,cars=[]) {
  // Never toward another car that is there or will be.
  const busy=way=>cars.some(o=>o!==car && !o.crashed && o.s>car.s-4 && o.s<car.s+46 && Math.abs(o.side-way*(edge+.6))<2.2);
  let out=Math.abs(car.side)>.35?Math.sign(car.side):random()<.5?1:-1;
  if (busy(out) && !busy(-out)) out=-out;
  const s=Math.sin(car.yaw),c=Math.cos(car.yaw),v=Math.max(3,car.speed);
  // side>0 is the driver's right, where x falls when z is ahead.
  const time=.35+v/10.5,over=clamp((out*(edge+1.9)-car.side)/(time*.55),-5.5,5.5);
  Object.assign(car,{wreck:true,fallen:true,from:car.roll,laid:out,spin:-out*(.9+random()*1.5),wreckTime:0,vx:car.speed*s,vz:car.speed*c});
  car.rider={kind:'rider',id:car.id,act:'spill',t:0,time,x:car.x,y:car.y,z:car.z,yaw:car.yaw,s:car.s,side:car.side,speed:v,over,out,
    vx:v*s,vz:v*c,looks:Math.floor(random()*1e6),scale:.97+random()*.07};
}

const RISE=2.7;
/** The officer: thrown along, sliding, rolling over, lying a moment, getting up. */
function roll(r,dt,{ground,obstacle,route,cars,truck}) {
  if (r.act==='spill') {
    const was=r.t;
    r.t=Math.min(1,r.t+dt/r.time);
    // Even braking on the road: fast at first, the last metre slowly.
    for (const o of [truck,...cars]) {
      // Whoever is just ahead is not slid into: he brakes with boots and gloves.
      const gap=o.s-r.s-3.2;
      if (o.rider===r || gap<-1 || gap>22 || Math.abs(o.side-r.side)>1.6) continue;
      const most=Math.max(0,o.wreck?0:o.speed)+Math.sqrt(Math.max(0,gap)*26);
      if (r.speed*(1-r.t)>most) r.speed=most/Math.max(.05,1-r.t);
    }
    const v=r.speed*(1-r.t),p=route.at(r.s),aside=r.over*Math.max(0,1-r.t/.8)*1.1;
    const dx=(v*p.dx-aside*p.dz)*dt,dz=(v*p.dz+aside*p.dx)*dt;
    const hit=obstacle(r.x+dx,r.y,r.z+dz,.45);
    if (hit) {
      // Against something solid: along it, and soon at rest.
      const nx=hit.nx ?? 0,nz=hit.nz ?? 0,into=dx*nx+dz*nz;
      r.x+=dx-Math.min(0,into)*nx;r.z+=dz-Math.min(0,into)*nz;
      r.speed*=Math.exp(-5*dt);r.over=0;
    } else {r.x+=dx;r.z+=dz;}
    r.s=Math.min(route.length,r.s+v*dt);
    const q=route.at(r.s);
    r.side=(r.z-q.z)*q.dx-(r.x-q.x)*q.dz;
    r.vx=dx/dt;r.vz=dz/dt;
    if (was<1 && r.t===1) {r.wait=.55;r.vx=r.vz=0;}
  } else r.t+=dt/(r.act==='rise'?RISE:4.6);
  r.y=ground(r.x,r.z,r.y);
  if (r.act==='spill' && r.t===1 && (r.wait-=dt)<=0) {r.act='rise';r.t=0;}
  else if (r.act==='rise' && r.t>=1) {r.act='idle';r.t=0;}
}

/** The machine on its side, sparks flying, until it lies still. */
export function slide(car,dt,world) {
  const {ground,obstacle,emit}=world;
  car.wreckTime+=dt;
  if (car.rider) roll(car.rider,dt,world);
  // It drops within half a second, bounces a little on the bars, and lies.
  const t=car.wreckTime/.46,down=t<1?t*t:1-.09*Math.sin(Math.min(1,(t-1)/.7)*Math.PI);
  car.roll=lerp(car.from,car.laid*LAID,Math.min(1,down));
  car.lift=.05*smoothstep(.5,1,down);
  if (!car.grounded && t>=1) {car.grounded=true;emit('scrape',{car,x:car.x,y:car.y,z:car.z,dx:0,dz:0,speed:car.speed});}
  if (car.crashed || !car.speed) {car.pitch=damp(car.pitch,0,6,dt);return;}
  car.x+=car.vx*dt;car.z+=car.vz*dt;
  car.y=ground(car.x,car.z,car.y);
  car.yaw+=car.spin*dt;
  car.spin=damp(car.spin,0,.55,dt);
  car.steer=damp(car.steer,-car.laid*.38,5,dt);
  const v=Math.hypot(car.vx,car.vz),k=Math.max(0,1-(t<1?2.2:5.4)*dt/v),dx=car.vx/v,dz=car.vz/v;
  car.vx*=k;car.vz*=k;car.speed=v*k;
  if (car.speed<.25) {car.speed=car.vx=car.vz=0;car.settled=true;return;}
  const hit=obstacle(car.x,car.y,car.z,.7);
  if (!hit) return;
  const nx=hit.nx ?? -dx,nz=hit.nz ?? -dz,into=car.vx*nx+car.vz*nz;
  car.x+=nx*((hit.depth ?? 0)+.03);car.z+=nz*((hit.depth ?? 0)+.03);
  if (into>=0) return;
  car.vx=(car.vx-1.3*into*nx)*.55;car.vz=(car.vz-1.3*into*nz)*.55;
  car.speed=Math.hypot(car.vx,car.vz);
  car.spin+=car.laid*into*.18;
  if (-into>3) emit('crash',{car,hit,x:car.x,y:car.y,z:car.z,dx,dz,speed:Math.min(v,9)});
}
