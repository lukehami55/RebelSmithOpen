// Ambient traffic: spawning out of sight, driving, collisions, damage, and the poses the
// fleet renderer draws. Parked cars that get hit join in as loose vehicles.
import * as THREE from 'three';
import {withBurn} from './vehicles/wear.js';
import {createLaneIndex} from './traffic/lanes.js';
import {aheadAt,axleAt} from './traffic/path.js';
import {trafficPace,drive,indexCars,lateral,lateralAt,chooseNext,noWay,leaderOf,elsewhere} from './traffic/driver.js';
import {randomPaint,SPECS} from './vehicles/fleet.js';
import {pickType} from './traffic/demand.js';
import {stateMix} from './traffic/shares.js';
import {stateAt} from './vehicles/plates.js';
import {createPopulation} from './traffic/population.js';
import {createFuel} from './traffic/fuel.js';
import {createGuard} from './traffic/guard.js';
import {createGuests} from './traffic/guest.js';
import {serviceStop} from './traffic/bus.js';
import {createSignals} from './traffic/signals.js';
import {updateLamps} from './traffic/lamps.js';
import {walkGap,playerObstacle} from './traffic/negotiation.js';
import {createErrands} from './traffic/errands.js';
import {heal} from './traffic/heal.js';
import {createDriveways} from './traffic/driveways.js';
import {halted,houseStop,onRound,roundShare,schoolShare} from './traffic/rounds.js';
import {createTurns,oncoming} from './traffic/turnround.js';
import {driverOf} from './traffic/shapes.js';
import {rng} from '../core/rng.js';
import {clamp,damp,dampAngle,smoothstep,wrap} from './core/math.js';
import {discOverlap} from './physics/shapes.js';
import {clearFraction} from './camera.js';
import {env} from '../render/environment.js';

/** What the state at hand drives (traffic/shares.js). */
const mixHere=()=>stateMix(stateAt(env.place.lat,env.place.lon));
const p={x:0,y:0,z:0,dx:0,dz:0,i:0},b={x:0,y:0,z:0,dx:0,dz:0,i:0},hit={depth:0,nx:0,nz:0,px:0,pz:0};
const FAR=610,NEAR_POSE=170,SIM=740,SEEN=604,CHECK=1.2; // metres: where cars are kept, where they can be seen; seconds between looks at a lane

/** Yellow cabs among sedans and minivans, from the share of the streets about that are built up like a big city's. */
export const cabsOf=dense=>.07*smoothstep(.5,.9,dense);
const chanceOf=(who,k)=>who*k-Math.floor(who*k);
/** What a driver shows ahead: 0 nothing, .35 day lamps (the newer cars), 1 low beams with the tail lamps. Each has a dusk and a
 *  rain of their own; a few forget, and drive into the dark on day lamps alone. */

export function headOf(spec,f,night,rain) {
  if (spec.motorcycle) return 1;
  const who=f.who,forgets=chanceOf(who,37.7)<.05,late=chanceOf(who,13.1);
  if (night>(forgets?.8:.08+.24*late) || rain>.1+.3*late && !forgets) return 1;
  return (spec.lamp?.day || f.finish<(spec.old?24:96) || spec.bus) && !spec.trailer?.35:0;
}
// Roll (radians at 1 g of cornering), by how high and soft a body stands.
const rollOf=s=>s.bus || s.cargo?.17:s.panel?.16:s.bed?.145:s.tractor?.1:s.height>1.6?.13:s.height<1.4?.075:.1;
/** Body roll and dive as damped springs about 1.4 Hz. turned: the change of heading this step. */
export function sway(car,dt,turned) {
  if (!(dt>0)) return;
  const s=car.spec,h=Math.min(dt,.05),K=s.mass>4000?46:78,C=2*.3*Math.sqrt(K);
  const lean=clamp(turned/dt*car.v/9.81,-.42,.42)*rollOf(s),dive=clamp(-(car.v>.05?car.a:0)/9.81,-.35,.6)*(s.mass>4000?.035:.062);
  // Come to rest: exactly still, so that nothing is written for it again.
  if (Math.abs(lean)+Math.abs(dive)<2e-4 && Math.abs(car.roll)+Math.abs(car.tilt)<4e-4 && Math.abs(car.leanV ?? 0)+Math.abs(car.tiltV ?? 0)<2e-3) {car.roll=car.tilt=car.leanV=car.tiltV=0;return;}
  for (let k=0;k<2;k++) { // half steps: steady at 20 frames a second
    car.leanV=(car.leanV ?? 0)+((lean-car.roll)*K-(car.leanV ?? 0)*C)*h/2;car.roll+=car.leanV*h/2;
    car.tiltV=(car.tiltV ?? 0)+((dive-car.tilt)*K-(car.tiltV ?? 0)*C)*h/2;car.tilt+=car.tiltV*h/2;
  }
}
/** The wheels stay on the road while the body moves over them. */
function hubsOf(car) {
  const s=car.spec,f=car.fleet,x=s.track/2,still=Math.abs(car.roll)+Math.abs(car.tilt)<.0015;
  if (still) {if (f.hubs===f.sprung) f.hubs=null;return;}
  if (f.hubs && f.hubs!==f.sprung) return;
  const h=f.hubs=f.sprung ??=new Float32Array(4);
  for (let k=0;k<4;k++) h[k]=s.radius-(k%2?-x:x)*Math.sin(car.roll)+s.axles[k>>1]*Math.sin(car.tilt);
}

// A patch of free asphalt can be the oncoming lane, a shoulder or the
// unopened end of a turn pocket. Check the adjacent lane at every sample.
const beside={};
export function passingStrip(index,lane,at,side,width) {
  if (lane.isLink) return false;
  if (lane.minor) return true; // unmarked service aisles use the surface checks
  const other=index.byId.get(side<0?lane.left:lane.right);
  if (!other || other.isLink || (other.turns?.length && !other.turns.some(t=>t==='through' || t==='none'))) return false;
  const x=at.x-at.dz*side,z=at.z+at.dx*side;
  const start=lane.points[at.i],along=lane.cum[at.i]+(at.x-start[0])*at.dx+(at.z-start[2])*at.dz;
  const s=index.project(other,x,z,other.length*along/lane.length);
  index.at(other,s,beside);
  return beside.dx*at.dx+beside.dz*at.dz>.9 && Math.abs(beside.y-at.y)<.6 &&
    Math.hypot(beside.x-x,beside.z-z)+width/2<=other.width/2+.15;
}

// lanes: 'full' rebuilds the lane index whole at every change (tests, A/B); otherwise it is brought up to date by what changed.
export function createTraffic({world,fleet,effects,events,camera,burner,density=1,hour=()=>12,lanes=null}) {
  const index=createLaneIndex({full:lanes==='full'}),cars=[],R=rng(20260),frustum=new THREE.Frustum(),pm=new THREE.Matrix4(),sphere=new THREE.Sphere(new THREE.Vector3(),4),bodies=[],loose=new Set();
  let steady=true,id=0,seeded=false,horn=0,alarm=0,alarmX=0,alarmZ=0,frame=0,enabled=true;
  const cap=()=>Math.round(280*density),stats={spawned:0,dropped:0,seeded:0,visibleBirths:0,visibleDrops:0,returned:0};
  let pace=1,elapsed=0,filling=false,updating=false;
  const signals=createSignals(index);
  let busBoard=null;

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
  const seen=car=>visible(car.x,car.y,car.z) || !!car.trailer && visible(car.trailer.x,car.trailer.y,car.trailer.z);
  // Keep the same car, trailer, commitments and speed across a brief camera
  // excursion. It still counts against the population cap. Missing lanes
  // are rebound by id when the streaming tile returns.
  function retire(car) {
    const d=Math.hypot(car.x-camera.position.x,car.z-camera.position.z);
    if (seen(car)) {car.awaySince=null;return;}
    if (d<SIM+300 && elapsed-(car.awaySince??=elapsed)<8) return;
    drop(car);
  }
  // Yellow cabs belong to the few places built up from one end to the other; a small town's one dense block has none.
  let cabs=0,cabsAt=-1e9;
  function cabShare() {
    if (elapsed-cabsAt>5 || elapsed<cabsAt) {
      let dense=0,all=0;
      for (const l of index.list) if (!l.isLink && !l.minor && !l.freeway) {all+=l.length;if ((l.density ?? 0)>=36) dense+=l.length;}
      cabs=cabsOf(all?dense/all:0);cabsAt=elapsed;
    }
    return cabs;
  }
  function make(lane,s,type=pickType(lane,hour(),R,false,true,mixHere())) {
    const spec=SPECS[type],len=spec.front-spec.end,heavy=spec.mass>4000;
    // Desired speed: most drive a little over the limit on fast roads, under it on small ones.
    const fast=lane.speed>20,style=heavy?Math.min(1,27/lane.speed)*(.94+R()*.06):fast?1.0+gauss()*.06:lane.speed>13?.97+gauss()*.07:.9+gauss()*.07;
    const car=driverOf({id:++id,lane,prev:lane.prevLanes[0] ?? null,next:null,s,v:0,a:0,len,spec,type,style:clamp(style,.75,1.2),heavy,stopped:0,wait:0,think:R()*2,turn:0,latT:0,latTime:1,latFrom:0,mode:'drive',hp:100,
      x:0,y:0,z:0,yaw:0,pitch:0,roll:0,vx:0,vz:0,wy:0,length:len,width:spec.width,height:spec.height,mass:spec.mass,stuck:0,rest:0,fire:burner.state(),offX:0,offZ:0,offYaw:0,tilt:0,blocked:0,hornT:0,smoke:0,lag:0,trip:0});
    car.v=pace*Math.min(index.limitAt(lane,s),lane.speed*car.style)*(lane.control==='signal'?.6:.9);
    car.next=chooseNext(car,R);
    // Leave braking distance when seeded just before a stop or a tight turn.
    if (lane.stopAt>0 && lane.control==='stop') car.v=Math.min(car.v,Math.sqrt(4*Math.max(0,lane.stopAt-s)));
    if (car.next) car.v=Math.min(car.v,Math.sqrt(index.limitAt(car.next,0)**2+4*Math.max(0,lane.length-s)));
    // Never faster than it could stop behind whoever is ahead.
    const lead=leaderOf(car);
    if (lead.gap<200) car.v=Math.min(car.v,lead.v+Math.sqrt(2*2*Math.max(0,lead.gap-3)));
    car.onBump=(speed,by)=>bump(car,speed,by);
    car.brave=2.3+R()*1.9; // how hard they would rather brake than run an amber
    if (type==='van' && onRound(lane) && roundShare(hour())) car.round=lane;
    if (type==='garbage') {car.bins=true;if (onRound(lane)) car.round=lane;}
    if (type==='schoolbus') {car.school=true;car.arm=0;schools.push(car);if (onRound(lane) && schoolShare(hour())) car.round=lane;}
    car.fleet=fleet.add({type,cabs:cabShare(),paint:spec.fixedPaint ?? (car.round?[.76,.77,.78]:null) ?? (type==='police'?R()<.6?[.012,.012,.014]:[.74,.75,.76]:randomPaint(R))});
    car.fleet.who=.05+R()*.95;
    cars.push(car);
    if (SPECS[type].tractor) hitch(car);
    place(car,0,true);
    if (!filling && seen(car)) stats.visibleBirths++;
    lane.cars.push(car);lane.cars.sort((a,b)=>b.s-a.s);
    stats.spawned++;
    return car;
  }
  const gauss=()=>(R()+R()+R()-1.5)*1.15;
  const T=SPECS.trailer,rigOf=type=>{const s=SPECS[type];return s.tractor?s.front-s.hitch+T.kingpin-T.end:s.front-s.end;};
  /** A trailer on a tractor's fifth wheel: its own body, posed from the hitch. */
  function hitch(car) {
    const tr={id:++id,mode:'towed',lane:null,spec:T,type:'trailer',x:car.x,y:car.y,z:car.z,yaw:car.yaw,pitch:0,roll:0,vx:0,vz:0,wy:0,vy:0,length:T.front-T.end,width:T.width,height:T.height,mass:T.mass,rest:0,fire:burner.state(),smoke:0,len:T.front-T.end,v:0,a:0,hp:100,tractor:car};
    tr.fleet=fleet.add({type:'trailer',paint:T.fixedPaint});
    tr.onBump=(speed,by)=>{if (speed>1.2) unhitch(car);bump(tr,speed,by);};
    car.trailer=tr;car.len=rigOf(car.type);
    cars.push(tr);
  }
  /** The trailer goes its own way: hit, burnt, or the tractor taken. */
  function unhitch(car) {
    const tr=car.trailer;
    if (!tr || tr.mode!=='towed') return;
    tr.mode='loose';tr.vx=Math.sin(tr.yaw)*car.v;tr.vz=Math.cos(tr.yaw)*car.v;tr.rest=0;tr.tractor=null;loose.add(tr);
    car.len=car.spec.front-car.spec.end;
  }
  /** The trailer's axles follow its kingpin (a tractrix): it cuts corners as a real one does. */
  function tow(car,dt,snap) {
    const tr=car.trailer,s=car.spec,hx=car.x+Math.sin(car.yaw)*s.hitch,hz=car.z+Math.cos(car.yaw)*s.hitch;
    if (snap) {pointBack(car,s.front-s.hitch+T.kingpin,b);tr.x=b.x;tr.z=b.z;}
    let dx=hx-tr.x,dz=hz-tr.z,l=Math.hypot(dx,dz) || 1;
    tr.x=hx-dx/l*T.kingpin;tr.z=hz-dz/l*T.kingpin;
    tr.yaw=Math.atan2(dx,dz);
    const d=Math.hypot(tr.x-camera.position.x,tr.z-camera.position.z);
    let y0=car.y,y1=car.y;
    if (d<NEAR_POSE) {const g=world.groundAt(tr.x,tr.z,car.y+1);if (g) y1=g.y;y0=car.y;} else {pointBack(car,s.front-s.hitch+T.kingpin,b);y1=b.y;}
    tr.y=snap?y1:damp(tr.y,y1,10,dt);tr.pitch=-Math.atan2(y0-tr.y,T.kingpin);
    tr.vx=Math.sin(tr.yaw)*car.v;tr.vz=Math.cos(tr.yaw)*car.v;tr.v=car.v;
    const f=tr.fleet,c=car.fleet;
    f.lights.brake=c.lights.brake;f.lights.head=c.lights.head;f.lights.turn=c.lights.turn;
    f.wheelAngle=(f.wheelAngle+car.v*dt/T.radius)%(Math.PI*2);f.spin=car.v/T.radius;
    sync(tr);
  }
  function drop(car) {
    if (updating && (car.mode==='drive' || car.mode==='lot') && seen(car)) stats.visibleDrops++;
    if (car.trailer && car.trailer.mode==='towed') drop(car.trailer);
    fleet.remove(car.fleet);
    const i=cars.indexOf(car);
    if (i>=0) cars.splice(i,1);
    if (car.lane) {const k=car.lane.cars.indexOf(car);if (k>=0) car.lane.cars.splice(k,1);}
    loose.delete(car);
    stats.dropped++;
  }
  const crowd=[];
  const errands=createErrands({world,index,fleet,cars,events,drop,visible,cap,random:R,
    make({x,y,z,dx,dz}) {
      // Start on a short tangent so a lot car has the same pose, contact
      // and ownership as any other driver, including after a player takeover.
      const type=R()<.55?'hatch':'sedan',s=SPECS[type].front+4;
      const lane=index.prepare({id:'lot',cls:'service',speed:3,points:[[x-dx*4,y,z-dz*4],[x+dx*4,y,z+dz*4]]});
      lane.nextLanes=[];
      const car=make(lane,s,type);
      return Object.assign(car,{mode:'lot',lane:null,v:0,vx:0,vz:0});
    },
  });
  const people_=createPopulation({index,cars,camera,world,fleet,R,hour,cap,stats,rigOf,make,drop:retire,visible,SIM,SEEN,
    riding:()=>env.uSnow.value<.05 && env.uRain.value+env.uFlakes.value<.2 && env.uWet.value<.6,here:mixHere});
  const {clearAt}=people_;

  /** The point `dist` behind the front bumper along the way the car came: back over as many lanes and links as it takes (a link
   *  where one piece of a street carries on another has no length), so an axle crosses a joint where the front did, not after it. */
  function pointBack(car,dist,out) {
    return axleAt(car,dist,index,out);
  }
  /** Pose from the path: front and rear axle both ride the lane. */
  function place(car,dt,snap=false) {
    const spec=car.spec,fo=spec.front-spec.axles[0],wb=spec.axles[0]-spec.axles[1];
    pointBack(car,fo,p);
    const fx=p.x,fy=p.y,fz=p.z,fdx=p.dx,fdz=p.dz;
    pointBack(car,fo+wb,b);
    const side=sideOf(car),side2=side; // both axles share the lane-change offset; heading follows its rate
    const rate=car.latT>0?(lateralAt(car,Math.max(0,car.latT-.05))-lateral(car))/.05/Math.max(3,car.v):0;
    let ax=fx-fdz*side,az=fz+fdx*side,bx=b.x-b.dz*side2,bz=b.z+b.dx*side2;
    const yaw=Math.atan2(ax-bx,az-bz)+Math.atan(-rate-(car.swing ?? 0));
    car.offX=damp(car.offX,0,1.2,dt);car.offZ=damp(car.offZ,0,1.2,dt);car.offYaw=damp(car.offYaw,0,1.5,dt);
    const x=(ax+bx)/2+car.offX,z=(az+bz)/2+car.offZ,nextYaw=yaw+car.offYaw;
    const steer=wrap(Math.atan2(fdx,fdz)-yaw);
    const priorYaw=car.yaw;
    car.yaw=snap?nextYaw:car.yaw+wrap(nextYaw-car.yaw)*Math.min(1,dt*14);
    car.x=x;car.z=z;
    car.vx=Math.sin(car.yaw)*car.v;car.vz=Math.cos(car.yaw)*car.v;car.wy=0;
    let y0=fy,y1=b.y;
    const d=Math.hypot(x-camera.position.x,z-camera.position.z);
    if (d<NEAR_POSE) {
      const k=clamp((NEAR_POSE-d)/25,0,1);
      // How far the road under each axle lies from the lane drawn over it changes slowly: past the nearest cars it is asked when the
      // driver decides, and of a car that stands still a few times a second (a tile that comes, a crater).
      if (snap || !steady || car.lift0===undefined || (car.v>0?d<25 || car.due!==false:(frame+car.id)%12===0)) {
        const g0=world.groundAt(ax,az,fy+.5),y=g0?g0.y-fy:0,g1=world.groundAt(bx,bz,b.y+.5);
        car.lift0=y;car.lift1=g1?g1.y-b.y:0;
      }
      y0+=car.lift0*k;y1+=car.lift1*k;
    }
    const y=(y0+y1)/2;
    car.y=snap?y:damp(car.y,y,16,dt);
    // The body on its springs: it dives under the brakes, leans out of a turn, and rocks once or twice after a stop.
    if (snap || spec.motorcycle || d>NEAR_POSE) {car.tilt=damp(car.tilt,0,5,dt);car.tiltV=car.leanV=0;}
    else sway(car,dt,wrap(car.yaw-priorYaw));
    car.pitch=-Math.atan2(y0-y1,wb)+car.tilt;
    const f=car.fleet;
    if (spec.motorcycle) {
      // A bike turns about the rear contact. Curvature gives the fork
      // angle and lateral acceleration gives the lean, including lane
      // changes. Stop upright with both boots down, inside the lane.
      const omega=dt>0 && !snap?wrap(car.yaw-priorYaw)/dt:0;
      car.roll=damp(car.roll,clamp(-Math.atan(omega*car.v/9.81),-.15,.15),6,dt);
      f.steer=damp(f.steer,clamp(Math.atan(wb*omega/Math.max(2,car.v)),-.38,.38),9,dt);
      car.pitch=-Math.atan2(y0-y1,wb);
    } else {
      if (snap || d>NEAR_POSE) car.roll=damp(car.roll,0,4,dt);
      hubsOf(car);
      f.steer=damp(f.steer,clamp(steer,-.55,.55),9,dt);
    }
    f.wheelAngle=(f.wheelAngle+car.v*dt/spec.radius)%(Math.PI*2);
    f.spin=car.v/spec.radius;f.lights.head=headOf(spec,f,env.uNight.value,Math.max(env.uRain.value,env.uFlakes.value,env.uMist.value));
    sync(car);
    if (car.trailer?.mode==='towed') tow(car,dt,snap);
  }
  function sync(car) {
    const f=car.fleet;
    if (f.door>0) f.door=Math.max(0,f.door-.045);
    f.x=car.x;f.y=car.y;f.z=car.z;f.yaw=car.yaw;f.pitch=car.pitch;f.roll=car.roll;
  }

  /** Crush the side of a car that was struck at (x,z). */
  function crush(car,x,z,speed) {
    if (world.kidsMode || !(speed>4)) return;
    const dx=x-car.x,dz=z-car.z,s=Math.sin(car.yaw),c=Math.cos(car.yaw),along=(dx*s+dz*c)/(car.length/2),side=(dx*c-dz*s)/(car.width/2),w=car.fleet.wear,k=(speed-3)/24*.75;
    if (Math.abs(along)>Math.abs(side)) w[along>0?0:1]=Math.min(1,w[along>0?0:1]+k); else w[2]=clamp(w[2]+Math.sign(side)*k*.8,-1,1);
  }
  function bump(car,speed,by) {
    if (by) crush(car,by.x,by.z,speed);
    if (car.mode==='wreck') return;
    if (speed>1.2) {
      if (car.mode==='drive' || car.mode==='lot') {unhitch(car);car.mode='loose';loose.add(car);car.v=0;}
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
        const o=k*(car.length/2-(car.spec.motorcycle?car.width/2:.9));
        if (!discOverlap(col,car.x+Math.sin(car.yaw)*o,car.z+Math.cos(car.yaw)*o,car.width/2,hit)) continue;
        const vn=car.vx*hit.nx+car.vz*hit.nz;
        if (vn<-3 && world.damage?.({weapon:'car',collider:col,x:hit.px,y:car.y+.6,z:hit.pz,nx:hit.nx,nz:hit.nz,amount:-vn*3*Math.min(3,car.mass/1480),speed:-vn,mass:car.mass,dx:-hit.nx,dz:-hit.nz})) {car.vx*=.9;car.vz*=.9;break;}
        car.x+=hit.nx*hit.depth;car.z+=hit.nz*hit.depth;
        if (vn<0) {
          if (!world.kidsMode && vn<-4) {crush(car,hit.px,hit.pz,-vn);effects.crash(hit.px,car.y+.6,hit.pz,hit.nx,hit.nz,clamp(-vn/10,.2,1),col.kind);events.emit('crash',{speed:-vn,x:hit.px,y:car.y,z:hit.pz,kind:col.kind});}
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
          if (!world.kidsMode && car.vy<-5) {effects.sparks(car.x,car.y+.2,car.z,0,0,.8,14);effects.dust(car.x,car.y+.3,car.z,1.6,'ground',5);events.emit('crash',{speed:-car.vy,x:car.x,y:car.y,z:car.z,kind:'vehicle'});}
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
    if (!clearAt(n.lane,Math.min(n.lane.length-.5,n.s+car.len/2),2)) return;
    join(car,n.lane,n.s);
  }
  /** Into a lane from where it stands beside it: the pose eases over, nothing jumps. s: metres along, of the car's middle. */
  function join(car,lane,s=index.nearest(car.x,car.z,9,l=>l===lane)?.s ?? 0) {
    const x=car.x,z=car.z,yaw=car.yaw;
    Object.assign(car,{lane,prev:null,back:null,lag:0,s:Math.min(lane.length-.5,s+car.spec.front),v:0,latT:0,off:0,pass:0,offX:0,offZ:0,offYaw:0,plan:null,intent:null,done:false,sink:false,stuck:0,barred:0,stopped:0,wait:0});
    car.next=chooseNext(car,R);
    car.mode='drive';loose.delete(car);
    place(car,0,true);
    car.offX=x-car.x;car.offZ=z-car.z;car.offYaw=wrap(yaw-car.yaw);
    place(car,0,true);
  }
  function damage(car,amount,h={}) {
    if (world.kidsMode) return;
    if (car.isPlayer) {car.damage(amount,h);return;}
    if (h.blast || h.force) crush(car,car.x-(h.dx ?? 0)*car.length,car.z-(h.dz ?? 0)*car.length,h.blast?Math.min(26,amount*.14):4);
    if (car.mode==='wreck') {if (h.blast) {car.rest=0;car.vx+=h.dx*h.force/car.mass;car.vz+=h.dz*h.force/car.mass;if (h.force>2500) {car.vy=h.force/car.mass*.9;car.air=1;}}return;}
    car.hp-=amount;
    if (h.force) {
      if (h.blast && car.mode==='drive') {unhitch(car);car.mode='loose';loose.add(car);}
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
    if (car.spec.motorcycle) car.fleet.vacant=true;
    // Beside a road of 45 mph and more nobody gets out.
    if (car.lane.freeway || car.lane.speed>19.5) return;
    events.emit('driver',{car,x:car.x+Math.cos(car.yaw)*(car.width/2+.5),y:car.y,z:car.z-Math.sin(car.yaw)*(car.width/2+.5),yaw:car.yaw+Math.PI/2,fromX:x,fromZ:z});
  }
  /** From parked or driving to a free body. A parked car leaves its packet. */
  function loosen(car) {
    unhitch(car);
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
    burner.blow(car.fire,{x:car.x,y:car.y+.4,z:car.z,vx:car.vx,vz:car.vz,fx:Math.sin(car.yaw),fz:Math.cos(car.yaw),length:car.length,width:car.width,paint:car.fleet.paint,radius:car.spec.radius});
    events.emit('boom',{x:car.x,y:car.y,z:car.z,big:false});
    events.emit('wreck',{x:car.x,y:car.y+.6,z:car.z,car});
  }
  /** A parked car from the world becomes a loose vehicle the first time it matters. */
  function adopt(f) {
    if (f.owner) return f.owner;
    const spec=f.spec,len=spec.front-spec.end;
    const car={id:++id,lane:null,mode:'parked',hp:100,spec,type:f.type,fleet:f,x:f.x,y:f.y,z:f.z,yaw:f.yaw,pitch:f.pitch || 0,roll:f.roll || 0,vx:0,vz:0,wy:0,vy:0,length:len,width:spec.width,height:spec.height,mass:spec.mass,rest:0,fire:burner.state(),smoke:0,len,v:0,a:0};
    car.onBump=(speed,by)=>{if (speed>.5 && car.mode==='parked') loosen(car);if (by) crush(car,by.x,by.z,speed);if (speed>7 && car.mode!=='wreck') damage(car,(speed-6)*2,{x:by?.x,y:car.y,z:by?.z});};
    f.owner=car;
    return car;
  }

  // --- gaps in the lane graph -------------------------------------------------------------
  let healed=0,healedAt=-1;
  // --- filling up ------------------------------------------------------------------------
  const fuel=createFuel({world,events,R,hooks:{
    visible,
    stand(pump,y) {
      let type=pickType({cls:'secondary',speed:15},hour(),R,false,true,mixHere());
      if (SPECS[type].mass>4000 || type==='police' || type==='ambulance' || SPECS[type].bus) type='suv';
      const spec=SPECS[type],len=spec.front-spec.end,[dx,dz]=pump.dir,yaw=pump.yaw,full=.3-(spec.axles[1]-.1);
      // Clear of the island's kerb, the dispenser, posts, bollards and the store, nose to tail.
      const clear=(x,z)=>{
        for (let f=spec.end+.9;f<=spec.front-.9;f+=.9) {
          const px=x+dx*f,pz=z+dz*f;
          for (const col of world.colliders(px,pz,1.5) ?? []) if (!col.gone && col.y1>y+.12 && col.y0<y+1.6 && discOverlap(col,px,pz,spec.width/2+.05,hit)) return false;
        }
        return true;
      };
      // The filler by the dispenser if there is room ahead; else as far forward as there is.
      const shift=[full,full*.5,0].find(k=>clear(pump.x+dx*k,pump.z+dz*k));
      if (shift===undefined) {pump.blocked=true;return null;}
      const x=pump.x+dx*shift,z=pump.z+dz*shift;
      for (const o of cars) if (Math.abs(o.x-x)<8 && Math.abs(o.z-z)<8) return null;
      const car=driverOf({id:++id,lane:null,next:null,prev:null,mode:'fuel',hp:100,spec,type,x,y,z,yaw,pitch:0,roll:0,vx:0,vz:0,wy:0,vy:0,length:len,width:spec.width,height:spec.height,mass:spec.mass,rest:0,fire:burner.state(),smoke:0,len,v:0,a:0,
        s:0,style:.9,stopped:0,wait:0,think:2,turn:0,latT:0,latTime:1,latFrom:0,stuck:0,offX:0,offZ:0,offYaw:0,tilt:0,blocked:0,lag:0,trip:0});
      car.onBump=(speed,by)=>{if (speed>1.2) {car.mode='loose';loose.add(car);}bump(car,speed,by);};
      car.fleet=fleet.add({type,x,y,z,yaw,paint:randomPaint(R)});
      car.fleet.who=0;
      cars.push(car);
      return car;
    },
    drop(car) {if (visible(car.x,car.y,car.z)) return false;drop(car);return true;},
    nearest:(x,z,r)=>index.nearest(x,z,r,l=>!l.isLink && !l.minor && l.speed<20 && l.speed>6),
    leave(car,points,lane,s) {
      const link=index.prepare({id:`fuel:${car.id}`,points,speed:5,width:3,next:[]});
      Object.assign(link,{isLink:true,temp:true,turn:'r',nextLanes:[lane],prevLanes:[],entry:s,cars:[]});
      const x=car.x,z=car.z,yaw=car.yaw;
      Object.assign(car,{lane:link,s:0,v:0,next:lane,prev:null,mode:'drive'});
      car.fleet.who=.05+R()*.95;
      place(car,0,true);
      car.offX=x-car.x;car.offZ=z-car.z;car.offYaw=wrap(yaw-car.yaw);
      place(car,0,true);
      return true;
    },
  }});

  // --- round what does not move ---------------------------------------------------
  const PASS=24;
  /** Is the strip beside the lane free for passing? side in metres, right positive. */
  function roomBeside(car,side,reach,over=false,but=null) {
    for (let d=-car.len;d<reach;d+=2.4) {
      const lane=aheadAt(car,Math.max(-car.s,d),index,p);
      if (!lane || !over && !passingStrip(index,lane,p,side,car.width)) return false;
      const x=p.x-p.dz*side,z=p.z+p.dx*side,g=world.groundAt(x,z,p.y+.8);
      if (!g || Math.abs(g.y-p.y)>.6 || !/^(road|parking|driveway)$/.test(g.surface ?? '')) return false;
      for (const o of obstacles) if (o!==car && Math.hypot(o.x-x,o.z-z)<(o.r ?? o.width/2+.3)+car.width/2) return false;
      for (const o of cars) if (o!==car && o!==but && o.mode==='drive') {
        const gx=o.x-x,gz=o.z-z,away=Math.hypot(gx,gz);
        if (away<o.len*.6+car.width/2+.4) return false;
        // Somebody coming the other way.
        if (away<34 && o.v>1 && Math.sin(o.yaw)*p.dx+Math.cos(o.yaw)*p.dz<-.4 && Math.abs(-gx*p.dz+gz*p.dx)<2.2) return false;
      }
      for (const c of world.colliders(x,z,car.width/2) ?? []) if (!c.gone && c.kind!=='car' && c.y1>p.y+.35 && c.y0<p.y+1.2 && discOverlap(c,x,z,car.width/2-.05,hit)) return false;
    }
    return true;
  }
  /** Is the other side of the road free long enough to go by on it? */
  function nobodyComes(car,across,reach=PASS) {
    const s=Math.sin(car.yaw),c=Math.cos(car.yaw),time=reach/4+3;
    for (const o of cars) if (o!==car && o.mode==='drive') {
      const dx=o.x-car.x,dz=o.z-car.z,along=dx*s+dz*c,left=dx*c-dz*s;
      if (along>-6 && Math.abs(left-across)<2.4+along*.12 && along<reach+12+Math.max(o.v,2)*time) return false;
    }
    return true;
  }
  function passing(car,obstacle,dt) {
    // Round what is stranded (a wreck, a loose car, a hazard), never round traffic that is only waiting its turn.
    const o=obstacle?.what,still=o && obstacle.gap<9 && Math.hypot(o.vx || 0,o.vz || 0)<.4 && !o.walks && !o.isPlayer && o.mode!=='drive' && o.mode!=='towed' && o.mode!=='lot' && !o.block && !o.room;
    if (car.pass) {
      car.passed=(car.passed ?? 0)+car.v*dt;
      if (car.passed>(car.past?car.passFor:PASS) || car.lane.isLink) {car.pass=0;car.passed=0;car.past=null;}
    } else if (still && car.v<1.2 && !car.waiting && !car.lane.isLink) {
      car.held=(car.held ?? 0)+dt;
      if (car.held>2.2+car.id%3) {
        car.held=0;
        const need=car.width/2+(o.r ?? o.width/2)+.7;
        for (const sign of [-1,1]) {
          const other=index.byId.get(sign<0?car.lane.left:car.lane.right);
          const side=sign*(other?Math.max(need,(car.lane.width+other.width)/2):need);
          if (roomBeside(car,side,PASS)) {car.pass=side;car.passed=0;break;}
        }
        // Or by the other side of the road, when nobody comes for as long as it takes.
        const opp=car.pass || car.lane.speed>20?null:oncoming(index,car,5.5)[0];
        if (opp && car.lane.length-car.s>PASS+6 && nobodyComes(car,opp.across) && roomBeside(car,-opp.across,PASS,true)) {car.pass=-opp.across;car.passed=0;}
      }
    } else {
      // Round a van or a bus that stands at the kerb with its hazards on: by the other side of the road, once nobody comes.
      const van=car.why==='lead' && car.by?.stop?.dwell>.5 && !car.by.stop.school && car.by.lane===car.lane?car.by:null,gap=van?van.s-van.len-car.s:0;
      if (van && gap<12 && car.v<3 && !car.stop && !car.lane.isLink) {
        car.held=(car.held ?? 0)+dt;
        const reach=gap+van.len+car.len+5;
        if (car.held>.8+car.id%4*.6 && van.stop.hold-van.stop.dwell>2.5) {
          car.held=0;
          const opp=oncoming(index,car,5.5)[0];
          if (opp && car.lane.length-car.s>reach+6 && nobodyComes(car,opp.across,reach) && roomBeside(car,-opp.across,reach,true,van)) Object.assign(car,{pass:-Math.min(opp.across,(car.width+van.width)/2+1.1),passed:0,passFor:reach,past:van,force:van,forceAll:false,forceT:14});
        }
      } else car.held=0;
    }
    const was=car.off ?? 0;
    car.off=damp(was,car.pass || (car.yields ?? 0),Math.min(1.6,car.v*.5),dt);
    car.swing=dt>0?clamp((car.off-was)/dt/Math.max(2,car.v),-.5,.5):0;
    if (Math.abs(car.off)<.02) car.off=0;
  }
  /** Stopped short of a blast, some drivers back away from it as far as the road behind them is free, and wait there. */
  function backing(car,obstacle,dt) {
    const o=obstacle?.what?.block?obstacle.what:null,b=car.back0;
    if (!b) {
      if (!o || car.v>.15 || obstacle.gap>9 || car.lane.isLink || car.trailer || car.id%5<2 || car.shunned===o) return false;
      car.shunned=o;car.back0={o,wait:.5+car.id%4*.5,left:6+car.id%7,v:0};
      return true;
    }
    if (b.wait>0) {b.wait-=dt;place(car,dt);return true;}
    if (b.left>0) {
      const behind=cars.some(c=>c!==car && c.mode==='drive' && c.lane===car.lane && c.s<car.s && car.s-c.s<car.len*.5+c.len*.5+3.2) || obstacles.some(q=>q!==car && !q.block && Math.hypot(q.x-car.x+Math.sin(car.yaw)*car.len*.7,q.z-car.z+Math.cos(car.yaw)*car.len*.7)<(q.r ?? .5)+1.6);
      const want=behind || car.s<car.len+1?0:Math.min(2.4,.5+b.left*.7);
      b.v+=clamp(want-b.v,-3*dt,1.6*dt);car.s-=b.v*dt;b.left-=want?b.v*dt:dt*3;
      car.v=0;car.a=0;car.fleet.lights.reverse=b.v>.05?1:0;car.fleet.lights.brake=0;
      place(car,dt);
      return true;
    }
    car.fleet.lights.reverse=0;
    if (blocks.includes(b.o)) { // it will be a while: most turn round and find another way
      b.stood=(b.stood ?? 0)+dt;
      if (b.stood>3+car.id%7 && car.id%6) {b.stood-=2;if (turns.begin(car,(obstacle?.gap ?? 9)+1)) {car.back0=null;return true;}}
      car.v=0;car.fleet.lights.brake=1;place(car,dt);return true;
    }
    car.back0=null;
    return false;
  }
  const turns=createTurns({world,index,cars,random:R,join,honk:car=>events.emit('horn',{x:car.x,y:car.y+1,z:car.z})});
  // --- leaving home and coming home ----------------------------------------------------
  const drives=createDriveways({world,index,cars,fleet,random:R,visible,hour,join:(car,lane)=>join(car,lane),honk:car=>events.emit('horn',{x:car.x,y:car.y+1,z:car.z}),
    room:()=>enabled && cars.length<cap(),
    /** The car that stands there, with somebody at the wheel. */
    claim(f) {
      const spec=f.spec,len=spec.front-spec.end;
      ghost(f.x,f.z);
      const own=fleet.take(f),car=driverOf({id:++id,lane:null,next:null,prev:null,mode:'lot',hp:100,spec,type:f.type,x:f.x,y:f.y,z:f.z,yaw:f.yaw,pitch:f.pitch || 0,roll:f.roll || 0,vx:0,vz:0,wy:0,vy:0,length:len,width:spec.width,height:spec.height,mass:spec.mass,rest:0,fire:burner.state(),smoke:0,len,v:0,a:0,
        s:0,style:.85+R()*.2,stopped:0,wait:0,think:2,turn:0,latT:0,latTime:1,latFrom:0,stuck:0,offX:0,offZ:0,offYaw:0,tilt:0,blocked:0,lag:0,trip:0});
      car.brave=2.3+R()*1.9;
      car.onBump=(speed,by)=>bump(car,speed,by);
      car.fleet=own;own.who=.05+R()*.95;own.lamps[2]=0;
      cars.push(car);
      return car;
    },
    /** Home: the engine off, everybody out. It stays where it stands until nobody is near. */
    settle(car) {
      Object.assign(car,{mode:'loose',lane:null,next:null,empty:true,deserted:true,v:0,vx:0,vz:0,rest:21});
      const l=car.fleet.lights;l.head=l.brake=l.turn=l.reverse=0;car.fleet.spin=0;car.fleet.who=0;
      loose.add(car);sync(car);
    }});
  const sideOf=car=>lateral(car)+(car.off ?? 0);

  const obstacles=[],blocks=[],schools=[];
  const guard=createGuard(index,world),guests=createGuests(index);

  /** Nearest thing in the way of this car's path: {gap,v} or null. */
  function obstacleFor(car,near) {
    let best=guard.crowdFor(car,near?guard.rubbleIn(car):null,crowd);
    if (!near) return best;
    if (schools.length) {const gap=halted(car,schools);if (gap<(best?.gap ?? Infinity)) best={gap,v:0,what:null};}
    const reach=Math.min(44,car.v*2.6+9);
    for (const o of obstacles) {
      if (o===car || Math.abs(o.y-car.y)>2.5) continue;
      const dx=o.x-car.x,dz=o.z-car.z;
      if (o.isPlayer) {
        const scan=Math.min(105,reach+car.v*car.v/16);
        if (dx*dx+dz*dz>(scan+10+Math.min(60,o.speed*1.5))**2) continue;
        const player=playerObstacle(car,o,index,scan);
        if (player && (!best || player.gap<best.gap)) best=player;
        continue;
      }
      if (dx*dx+dz*dz>(reach+(o.block || o.room?o.r:9))**2) continue;
      if ((o.block || o.room) && dx*dx+dz*dz<(o.r+car.length*.5)**2) continue; // caught in the middle of it: out, not stop
      if (o.walks) {
        const gap=walkGap(car,o,index,reach);
        if (gap<(best?.gap ?? Infinity)) best={gap,v:0,what:o};
        continue;
      }
      // Walk the path ahead of the bumper.
      for (let d=0;d<reach;d+=2.2) {
        if (!aheadAt(car,d,index,p)) break;
        const ex=o.x-p.x,ez=o.z-p.z,along=ex*p.dx+ez*p.dz,side=-ex*p.dz+ez*p.dx-(lateral(car)+(car.pass ?? 0));
        const turnAway=Math.abs(wrap((o.yaw ?? 0)-Math.atan2(p.dx,p.dz))),across=o.r?o.r:Math.abs(Math.sin(turnAway))*o.length/2+Math.abs(Math.cos(turnAway))*o.width/2,depth=o.r?o.r:Math.abs(Math.cos(turnAway))*o.length/2+Math.abs(Math.sin(turnAway))*o.width/2;
        if (along<=-1.2-depth || along>=1.2+depth) continue;
        const margin=across+car.width/2+(o.r?.5:.15);
        if (Math.abs(side)<margin) {
          const gap=Math.max(.05,d+along-depth),v=(o.vx || 0)*p.dx+(o.vz || 0)*p.dz;
          if (!best || gap<best.gap) best={gap,v:Math.max(0,v),what:o};
          break;
        }
      }
    }
    return best;
  }

  /** Is a lane still one of the index's? Asked once of each lane until the lanes change. */
  const here=lane=>{if (index.byId.get(lane.id)!==lane) return false;lane.hereAt=index.rebuilt;return true;};
  /** own: the player's vehicles near here, walker: {x,z,...}|null, people: [{x,z}] near. */
  function update(dt,time,{own=[],driving,walker,people,hazards=[]}) {
    if (!enabled) return;
    updating=true;
    frame++;
    elapsed+=dt;
    index.refresh(world.network);
    if (healedAt!==index.rebuilt) {
      healedAt=index.rebuilt;healed+=heal(index);
      // Links and their approaches can be owned by different tiles. Rebind
      // before indexing cars, even when only the next tile was replaced.
      for (const car of cars) if (car.mode==='drive' && !car.lane.temp) {
        const lane=index.byId.get(car.lane.id);
        if (!lane) continue;
        if (lane!==car.lane) {
          index.at(car.lane,car.s,p);
          car.s=index.project(lane,p.x,p.z,car.s);car.lane=lane;
          // Keep the driven history while the rear axle is still on it.
        }
        if (car.next && !lane.nextLanes.includes(car.next)) car.next=lane.nextLanes.find(l=>l.id===car.next.id) ?? chooseNext(car,R);
        if (lane.nextLanes.length) car.done=false;
      }
    }
    pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pm);
    const cx=camera.position.x,cz=camera.position.z;
    pace=trafficPace(Math.max(env.uRain.value,.8*env.uFlakes.value,.9*env.uMist.value),env.uNight.value,env.uSnow.value);
    const h=hour();
    if (people_.hourChanged(h)) {
      // Parked cars of the hour: who is home, who is at work. Their bodies come and go with them.
      for (const f of fleet.hourly(h)) for (const c of world.colliders(f.x,f.z,1,'car') ?? []) if (c.kind==='car' && c.ring && discOverlap(c,f.x,f.z,.1,hit) && !fleet.taken(f.x,f.z)) c.gone=f.hidden;
    }
    indexCars(cars);
    signals.update(time);
    updateLamps(signals);
    const initial=!seeded && index.list.length>0;
    filling=initial;
    if (initial) {seeded=true;people_.fill(cx,cz);}
    else people_.tick(dt,cx,cz,frame);
    alarm=Math.max(0,alarm-dt);
    obstacles.length=0;
    for (const b of own) obstacles.push(b);
    guests.update(own,dt);
    if (walker) {walker.walks=true;obstacles.push(walker);}
    for (const q of people ?? []) {q.walks=true;obstacles.push(q);}
    for (const car of loose) obstacles.push(car);
    for (let i=blocks.length-1;i>=0;i--) if ((blocks[i].left-=dt)<=0) blocks.splice(i,1); else obstacles.push(blocks[i]);
    for (const h of hazards) if (index.nearest(h.x,h.z,h.r+3)) obstacles.push(h);
    fuel.update(dt,cx,cz,hour());
    errands.update(dt,cx,cz,h,initial,obstacles);
    turns.update(dt);turns.rooms(obstacles);
    drives.update(dt,cx,cz,obstacles);drives.rooms(obstacles);
    filling=false;
    for (const car of cars) if (car.mode==='lot') obstacles.push(car);
    crowd.length=0;
    // Drivers make up their minds twenty to sixty times a second, however fast the frames come; the cars move in every one.
    const brisk=steady && dt<.03?2:1;
    for (const car of cars) {
      const drives=car.mode==='drive',d2=(car.x-cx)**2+(car.z-cz)**2;
      if (drives) car.due=due(car,d2,dt,brisk);
      if (!(drives || car.mode==='towed') || d2>=SEEN*SEEN) {car.routeN=0;continue;} // out of the ring nobody looks: never along the way they had when they left it
      // The way ahead is looked along only by those who decide now; the others' is that of a frame ago.
      if (!drives) car.routeN=0; else if (car.due || !car.routeN) guard.routeOf(car);
      crowd.push(car);
    }
    guard.sort(crowd);
    for (let i=schools.length-1;i>=0;i--) if (schools[i].mode!=='drive' || !cars.includes(schools[i])) schools.splice(i,1);
    horn=Math.max(0,horn-dt);
    for (let i=cars.length-1;i>=0;i--) {
      const car=cars[i];
      if (!car) continue; // a rig dropped whole
      const d=Math.hypot(car.x-cx,car.z-cz);
      if (car.mode==='fuel') {if (d>SIM+40) drop(car); else sync(car);continue;}
      if (car.mode==='lot') {sync(car);continue;}
      if (car.mode==='towed') continue; // posed with its tractor
      if (car.lane && car.mode==='drive' && !car.lane.temp && car.lane.hereAt!==index.rebuilt && !here(car.lane)) { // its tile left
        if (!seen(car)) {retire(car);continue;}
        car.awaySince=null;sync(car);continue;
      }
      if (car.mode==='drive') {
        if (car.awaySince!=null && d<SIM && !car.done && car.stuck<145 && inView(car.x,car.y,car.z)) {
          car.awaySince=null;stats.returned++;
        }
        car.lag+=dt;
        if (car.due===false) {coast(car,dt,d);continue;}
        // Decide for the elapsed interval, but travel just this frame. Rewinding
        // the previous frames at the new speed made a braking car jump back.
        const step=car.lag;car.lag=0;
        car.yields=0;
        const near=d<150,obstacle=car.route?obstacleFor(car,near):null;
        car.wary=!!obstacle && obstacle.gap<14;
        car.pace=pace;
        // One ambulance in three is on a call, and a patrol car in twenty: beacons lit, and it does not dawdle.
        const called=car.type==='ambulance'?car.id%3===0:car.type==='police' && car.id%20===0;
        let haste=car.haste ?? (called?1.25:1);
        if (alarm>0 && Math.hypot(car.x-alarmX,car.z-alarmZ)<70) haste=1.5;
        if (!car.next && (!car.lane.nextLanes.length || noWay(car.lane))) {const e=car.lane.points.at(-1);car.sink=Math.hypot(e[0]-cx,e[2]-cz)>SEEN-30 || edgeOf(car.lane) && (frame+car.id)%8===0 && !visible(e[0],e[1],e[2]) || car.sink && car.lane===car.sinkLane;car.sinkLane=car.lane;}
        if (backing(car,obstacle,dt)) continue;
        if (car.round) {houseStop(car,index,step,R);if (car.stop && car.stop.gap<16) car.yields=.6;} // pulled over to the kerb
        passing(car,obstacle,dt);
        if (car.type==='bus' && !car.school) serviceStop(car,index,world,step,busBoard);
        drive(car,step,index,time,R,obstacle,car.pass?Math.min(haste,4.5/Math.max(4.5,car.lane.speed)):haste,dt);
        const f=car.fleet;
        car.brakeTime=car.a<-.7 || car.v<.25?.28:Math.max(0,(car.brakeTime ?? 0)-step);
        f.lights.brake=car.brakeTime>0?1:0;f.lights.turn=called?3:car.turn;
        if (car.school) { // its stop arm swings out with the red lamps while children cross (2.5 shut to 3 open, vehicles/material.js)
          const s=car.stop,out=s && s.dwell>.8 && s.hold-s.dwell>1.6;
          car.arm=Math.min(1,Math.max(0,car.arm+(out?step:-step)/1.3));if (car.arm>0) f.lights.turn=2.5+car.arm/2;
        }
        place(car,dt+(car.unposed || 0));car.unposed=0;
        // Someone is in the way: sound the horn now and then.
        car.blocked=obstacle && car.v<.6 && obstacle.gap<6?car.blocked+dt:Math.max(0,car.blocked-dt);
        if (car.blocked>2.2 && !obstacle?.what?.walks && !obstacle?.what?.block && horn===0 && d<60) {horn=1.4+R()*2;car.blocked=0;events.emit('horn',{x:car.x,y:car.y+1,z:car.z});}
        car.stuck=car.v<.1?car.stuck+step:0;
        // Shut in: the road ends here, or something lies across it that will not move. After a while the driver turns round.
        const what=obstacle?.what,shut=car.v<.2 && (car.why==='end' && !car.sink || what && !car.pass && !what.walks && !what.isPlayer && obstacle.gap<9 && (what.block || what.mode==='wreck' || what.mode==='loose' && what.rest>1 || !what.mode && !what.room));
        car.barred=shut?(car.barred ?? 0)+step:0;
        if (car.barred>(car.why==='end'?1.2:5+car.id%6*1.5) && d<150) {if (turns.begin(car,car.why==='end'?Infinity:obstacle.gap)) continue;car.barred-=1.5;}
        if (car.hp<58 || car.fire.lit) {if (burnTick(car,dt)) {explode(car);continue;}}
        car.trip+=car.v*step;
        // A protected turn can legitimately wait longer than 45 seconds.
        const stale=car.stuck>145 && d>60 && car.why!=='rail';
        if (d>SIM+40 || (car.done || stale) && frame%8===i%8) retire(car);
      } else if (car.mode!=='parked') {
        // Asleep once settled; a wreck still burns.
        if (car.rest<1.5 || car.lane && !car.empty || car.fleet.door>0) slide(car,dt);
        if ((car.hp<58 || car.fire.lit || car.fire.after>0) && d<420 && burnTick(car,dt)) explode(car);
        if (!car.kept && frame%16===i%16 && car.rest>20 && d>(car.lane?120:700) && !visible(car.x,car.y,car.z)) drop(car);
      }
    }
    if (frame%30===0) unknot();
    updating=false;
    void driving;
  }
  /** Gridlock: drivers who each wait for the next in a ring never move. One of them goes where nobody sees; if all are
   * in view and it has lasted, the one held by something across its path (never by a car in front that stands the same way) is let through. */
  let knots=0;
  const head=car=>car.by?.tractor ?? car.by; // who holds a car: of a trailer, the one that draws it
  function unknot() {
    // Held by the corner of one that stands and will not move for it: with half a metre's care it gets by.
    for (const car of cars) if (car.mode==='drive' && car.stuck>7 && car.why==='obstacle' && !car.force && car.by?.mode==='drive' && car.by.stuck>4 && guard.meets(car,car.by,.9)===Infinity) {car.force=car.by;car.forceAll=false;car.forceT=5;}
    // At the line of a street that stays full: another way that is open will do (streets full all round a block hold each other for ever).
    for (const car of cars) if (car.mode==='drive' && car.why==='exit' && car.wait>12+car.id%7 && car.waiting && !car.home && !car.stop) {const way=elsewhere(car);if (way) {car.next=way;car.plan=null;car.wait=0;}}
    // Behind one that is shut in, or behind a knot nothing undoes: some do not wait for the end of it.
    // The last in the queue has the room to and goes first; between two bumpers nobody can.
    const followed=new Set();
    for (const car of cars) if (car.by && car.mode==='drive' && Math.abs(car.x-car.by.x)+Math.abs(car.z-car.by.z)<13) followed.add(car.by);
    for (const car of cars) if (car.mode==='drive' && car.stuck>(followed.has(car)?12+car.id%8*2:1.5+car.id%5) && car.why!=='red' && Math.hypot(car.x-camera.position.x,car.z-camera.position.z)<150) {
      let x=car,k=0;
      while (k++<14 && head(x)?.mode==='drive' && x.why!=='red' && !(x.barred>3) && !x.back0) x=head(x);
      if (x.barred>3 || x.back0 && x!==car || x.why!=='red' && x.stuck>50) {const lead=leaderOf(car);if (turns.begin(car,lead.gap)) break;}
    }
    const walk=new Set();
    for (const car of cars) {
      if (car.mode!=='drive' || !(car.stuck>7) || walk.has(car)) continue;
      const path=[];
      let x=car;
      while (x && x.mode==='drive' && x.stuck>4 && !walk.has(x) && path.length<40) {walk.add(x);path.push(x);x=head(x);}
      const at=path.indexOf(x);
      if (!x || at<0) continue;
      const ring=path.slice(at);
      knots++;
      const hidden=ring.filter(c=>!seen(c)).sort((a,b)=>Math.hypot(b.x-camera.position.x,b.z-camera.position.z)-Math.hypot(a.x-camera.position.x,a.z-camera.position.z));
      if (hidden.length) {drop(hidden[0]);continue;}
      const free=ring.filter(c=>(c.why!=='lead' || c.by && Math.cos(c.yaw-c.by.yaw)<.64) && c.why!=='red' && c.stuck>12).sort((a,b)=>b.stuck-a.stuck)[0];
      if (free) {free.force=free.by;free.forceAll=true;free.forceT=6;} // past all who stand in the knot
    }
  }
  /** Does nothing go on beyond this lane's end (the edge of what is made, not a dead end in the street)? */
  function edgeOf(lane) {
    if (lane.edgeAt===index.rebuilt) return lane.atEdge;
    if (lane.nextLanes.length || !lane.isLink && /signal|stop/.test(lane.control ?? '')) {lane.edgeAt=index.rebuilt;return lane.atEdge=true;} // a junction with nothing made beyond it
    if (lane.isLink && lane.raw.to && !index.byId.has(lane.raw.to)) {lane.edgeAt=index.rebuilt;return lane.atEdge=true;} // the street it turns into is not made yet
    const e=lane.points.at(-1),q=lane.points.at(-2),l=Math.hypot(e[0]-q[0],e[2]-q[2]) || 1,dx=(e[0]-q[0])/l,dz=(e[2]-q[2])/l;
    const unmade=!(e[1]>-1e4); // no ground there yet: its tile is not made
    let ahead=false;
    if (!unmade) for (const o of index.nearby(e[0],e[2],40)) if (o!==lane && !ahead) for (const p of o.points) {
      const gx=p[0]-e[0],gz=p[2]-e[2],along=gx*dx+gz*dz;
      if (along>4 && along<40 && Math.abs(gx*-dz+gz*dx)<along) {ahead=true;break;}
    }
    lane.edgeAt=index.rebuilt;
    return lane.atEdge=unmade || !ahead;
  }
  /** Does this driver decide in this frame? Far off less often; never put off at a line, a lane's end or with something close ahead. */
  function due(car,d2,dt,brisk) {
    const every=(d2<220*220?1:d2<420*420?2:4)*brisk;
    if (!((frame+car.id)%every)) return true;
    if (brisk>1 && d2<220*220 && (car.wary || car.pass || car.off || car.back0 || car.blocked>0)) return true;
    const line=Math.min(car.lane.stopAt || car.lane.length,car.stop?.lane===car.lane?car.stop.s:Infinity);
    return !(car.s+car.v*dt<Math.min(line,car.lane.length));
  }
  /** A frame without a decision: carry on at the same speed along the path. */
  function coast(car,dt,d) {
    car.s+=car.v*dt;car.latT=Math.max(0,car.latT-dt);
    // Far off and out of view it only moves on; it is set on its lane again as it decides, or in the frame it comes into view.
    if (steady && d>NEAR_POSE && !car.trailer && !inView(car.x,car.y,car.z,20)) {
      car.unposed=(car.unposed || 0)+dt;car.x+=car.vx*dt;car.z+=car.vz*dt;sync(car);
      return;
    }
    place(car,dt+(car.unposed || 0));car.unposed=0;
  }
  const burnPose={};
  function burnTick(car,dt) {
    const s=Math.sin(car.yaw),c=Math.cos(car.yaw),f=car.spec.axles[0];
    Object.assign(burnPose,{hp:car.hp,wrecked:car.mode==='wreck',x:car.x,y:car.y+.55,z:car.z,ex:car.x+s*f,ey:car.y+car.spec.height*.6,ez:car.z+c*f,fx:s,fz:c,vx:car.vx,vz:car.vz,length:car.length,width:car.width,height:car.height});
    const boom=burner.tick(car.fire,dt,burnPose);
    const w=car.fleet.wear,was=w[3]%256;
    w[3]=withBurn(w[3],car.mode==='wreck'?Math.max(car.fire.soot,was%2):Math.max(was,car.fire.soot));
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
    /** Decisions on a clock of their own (true), or one a frame for everybody near (tests, A/B). */
    get steady() {return steady;},set steady(v) {steady=v;},
    signals,canCross:signals.canCross,setBusBoard(fn) {busBoard=fn;},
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
    /** Hand a car over to be driven: it leaves traffic. Returns {entry,...state}. quiet: taken off the road for a picture, driver and all. */
    claim(car,quiet=false) {
      if (quiet) car.deserted=true;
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
      const spec=SPECS[type],len=spec.front-spec.end;
      const car={id:++id,lane:null,mode:wrecked?'wreck':'loose',kept:true,empty:true,deserted:true,hp,spec,type,fleet:entry,x,y,z,yaw,pitch,roll:0,vx:0,vz:0,wy:0,vy:0,length:len,width:spec.width,height:spec.height,mass:spec.mass,rest:0,fire:fire ?? burner.state(),smoke:0,len,v:0,a:0};
      car.onBump=(speed,by)=>{car.rest=0;bump(car,speed,by);};
      entry.q=null;entry.hubs=null;entry.owner=car;entry.fixed=false;entry.airborne=false;
      entry.lights.brake=entry.lights.head=entry.lights.reverse=0;
      cars.push(car);loose.add(car);
      return car;
    },
    explode,flee,ghost,
    scare(x,z,t=8) {alarm=t;alarmX=x;alarmZ=z;},
    /** Something went up here: for `left` seconds nobody drives nearer to it than r. */
    block(x,y,z,r,left) {
      const near=blocks.find(b=>Math.hypot(b.x-x,b.z-z)<r);
      if (near) {near.left=Math.max(near.left,left);return;}
      if (blocks.length<8 && index.nearest(x,z,r+4)) blocks.push({x,y,z,r,left,vx:0,vz:0,block:true});
    },
    reset() {for (const c of [...cars]) if ((c.lane || c.mode==='fuel' || c.mode==='lot') && !c.kept) drop(c);fuel.clear();errands.clear();turns.clear();drives.clear();seeded=false;people_.reset();},
    /** Another place: nobody left here follows. */
    clear() {blocks.length=0;for (const c of [...cars]) drop(c);fuel.clear();errands.clear();turns.clear();drives.clear();signals.clear();seeded=false;people_.reset();},
    stats,fuel,errands,turns,drives,get healed() {return healed;},get pool() {return people_.pool;},set weekend(v) {people_.weekend=v;},
    /** A tile came back: cars that left it must not leave their colliders behind. */
    tileAdded(tile) {for (const c of tile.colliders ?? []) if (c.kind==='car' && c.ring) {const x=c.ring.reduce((s,p)=>s+p[0],0)/c.ring.length,z=c.ring.reduce((s,p)=>s+p[1],0)/c.ring.length;if (fleet.taken(x,z) || fleet.parkedAt(x,z)?.hidden) c.gone=true;}},
    setEnabled(v) {enabled=v;},
    set density(v) {density=v;},
    visible,
    nearestLane:(x,z,r)=>index.nearest(x,z,r,l=>!l.isLink),
    nearestAny:(x,z,r)=>index.nearest(x,z,r),
    dispose() {for (const c of [...cars]) drop(c);signals.clear();errands.clear();},
  };
}
