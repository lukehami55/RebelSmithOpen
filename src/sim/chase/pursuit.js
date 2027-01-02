// s is distance along the connected road. Positive side is the driver's right
// (screen left from the tailgate). Only a wreck leaves the road entirely.
import {createKerbside} from './kerbside.js';
import {createDecks} from './deck.js';
import {approach,clamp,damp,dampAngle,lerp,smoothstep,wrap} from '../../game/core/math.js';
import {prepareTumble,trip,tumble} from './tumble.js';
import {bodyOf,contact} from './contact.js';
import {SPECS} from '../../game/vehicles/specs.js';
import {BIKE,ride,slide,spill} from './motorcycles.js';

const edge=p=>clamp(p.width/2-1.22,0,3.5);
const lane=p=>Math.min(edge(p),1.65);
const heading=p=>Math.atan2(p.dx,p.dz);
const position=(p,side)=>({x:p.x-p.dz*side,z:p.z+p.dx*side});
const unitsByType={
  patrol:     {closing:6,  mass:1,   reaction:.38,flanking:.18},
  interceptor:{closing:10, mass:.85, reaction:.14,flanking:.8},
  suv:        {closing:6.5,mass:1.2, reaction:.38,flanking:.28},
  unmarked:   {closing:9,  mass:.96, reaction:.22,flanking:.6},
  pickup:     {closing:5.5,mass:1.32,reaction:.45,flanking:.12},
};
const variants=Object.keys(unitsByType); // the cars, one after another; motorcycles come between them on a clock of their own
unitsByType.motorcycle={closing:11,mass:.42,reaction:.16,flanking:1};
const civilians=['sedann','cuvm','hatch','sedan','minivan','cuvs','coupe','cuvl','suv'];

/**
 * near(x,z,radius,visit): every vehicle that is parked there, for all to steer clear of.
 * lead: metres of road behind the place where the truck starts, for the first cruiser to come along.
 * opening: the truck stands there, `kerb` metres from the middle, until go(); the first cruiser waits at the far end of the lead until call().
 * seen(x,z): could the player see something appear there? Units join the chase out of sight, or from far off.
 */
export function createPursuit({route,lead=0,opening=false,kerb=null,ground=()=>0,obstacle=()=>null,parked=()=>null,near=null,seen=()=>false,emit=()=>{},random=Math.random}) {
  const cars=[],strips=[],clear=near && createKerbside(route,near),decks=createDecks(route,ground);
  /** The sides a road leaves, as wide as it is on the map and as a bridge was built. */
  function within(side,bound,s,ahead) {
    const room=decks.room(s,ahead);
    return room?clamp(side,Math.max(-bound,room[0]),Math.min(bound,room[1])):clamp(side,-bound,bound);
  }
  /** The height under a car. On a bridge that is its deck, never what lies or flows beneath, however the car came there. */
  function carried(x,z,y,s) {
    const deck=decks.height(s),h=ground(x,z,deck ?? y);
    return deck!==null && (!(Math.abs(h-deck)<1) || decks.ramp(s))?deck:h;
  }
  const stats={throws:0,hits:0,civilians:0,streak:0};
  // A sprint goes straight into the chase. Longer escapes have breathing
  // room between waves. All routes get a push over the final 15 percent.
  // The road goes on past the finish, for the truck to drive away on. Where it does not, the finish comes a little sooner.
  const finish=route.length-Math.max(route.tail ?? 0,clamp(route.length-lead-200,0,32)),run=finish-lead;
  const sprint=1-smoothstep(200,860,run);
  const dash=1-smoothstep(200,380,run);
  let health=100,score=0,result=null,time=0,backup=0,traffic=lead+56,invulnerable=4.15;
  let held=opening,called=false,bikeAt=lerp(6.5,3.2,sprint),streak=0,intensity=0,finale=false,previous='patrol',serial=0;
  const pending=[],blasts=[];

  function vehicle(kind,s,speed,side) {
    const p=route.at(s);
    side=within(side,Infinity,s,0);
    const {x,z}=position(p,side);
    return {kind,s,speed,cruise:speed,side,x,z,y:carried(x,z,undefined,s),yaw:heading(p),vx:speed*p.dx,vz:speed*p.dz,
      age:0,roll:0,pitch:0,steer:0,slip:0,kick:0,lateral:0,cooldown:0,recovery:0,wreck:false,crashed:false,wreckTime:0};
  }
  // A rolling start at the pin. The first cruiser enters from the same pin
  // as soon as there's room, without inventing a road behind the start.
  const truck=vehicle('truck',lead,held?0:Math.min(19,pace(lead)),held?kerb ?? edge(route.at(lead)):lane(route.at(lead)));
  let patrol=null;
  if (lead>=45) {
    patrol=unit('patrol',1.5,held?0:12,1);
    if (!held) patrol.s=lead-22;
  }
  if (patrol || held) backup=3.3;

  // Make room to pass even when the chase is closing fast. A narrow road
  // without a passing lane forces everyone to follow until it opens up.
  function pass(car,side) {
    for (const other of cars) {
      if (other.kind!=='civilian' || other.wreck) continue;
      const gap=other.s-car.s;
      const closing=Math.max(0,car.speed-other.speed);
      if (gap<-9 || gap>(car.attacking?7+closing*1.12:12+closing*1.85)) continue;
      side=Math.min(side,car.kind==='police'?other.side-2.7:-1.5);
    }
    // Everyone gives an officer on the ground a wide berth.
    for (const {rider} of cars) if (rider) {
      const gap=rider.s-car.s;
      if (gap>-4 && gap<14+car.speed*1.6) side=rider.side>0?Math.min(side,rider.side-2.6):Math.max(side,rider.side+2.6);
    }
    return side;
  }

  // Look far enough round a bend to brake on approach, using a shorter
  // horizon near the apex. Broad roads allow a faster getaway.
  function pace(s) {
    let speed=clamp(13+route.at(s).width,17,28-6*dash);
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
    car.recovery=Math.max(0,car.recovery-dt);
    if (car.recovery) {
      // The driver countersteers after the rear steps out and has to
      // straighten up before getting all the way back on the throttle.
      side=lerp(side,car.side,Math.min(.9,car.recovery*.8));
      speed=Math.min(speed,car.speed+Math.max(0,.85-car.recovery)*10*dt);
    }
    const bike=car.variant==='motorcycle';
    // The getaway driver floors it from the kerb.
    car.speed=approach(car.speed,speed,(speed<car.speed?10:bike?8:car===truck && car.age<5?7.6:5.6)*dt);
    for (const other of cars) {
      if (other.kind!=='civilian' || other.wreck || other.s<=s || Math.abs(other.side-car.side)>(bike?1.45:2.15)) continue;
      // A pursuing driver can misjudge a closing gap. Brake, but don't
      // instantaneously match the speed of traffic at the bumper.
      if (car.kind==='police') {
        if (other.s-s<7+Math.max(0,car.speed-other.speed)*.7)
          car.speed=approach(car.speed,Math.min(car.speed,other.speed),(car.attacking?11:18)*dt);
        continue;
      }
      limit=Math.min(limit,other.s-5.7);
    }
    car.s=Math.max(s,Math.min(s+car.speed*dt,limit));
    car.speed=(car.s-s)/dt;
    // Move in before a narrower section so a change of width at a
    // junction doesn't snap the vehicle sideways in one frame.
    const wide=bike?.5:0,p=route.at(car.s),bound=edge(p)+wide,ahead=edge(route.at(car.s+car.speed*.6))+wide;
    side=clamp(side,-ahead,ahead);
    if (clear && car.kind!=='civilian') side=clear(s,side,Math.max(7,car.speed*1.5),(car.spec ?? SPECS[bodyOf(car)]).width/2+(bike?.6:.45));
    side=within(side,Infinity,car.s,car.speed*1.1);
    // Damp the lateral velocity as well as the offset. The driver's
    // steering eases in and out, while a ram still delivers an impulse.
    // Once it is over all of them slow down, and none slides across the road without rolling along it.
    const change=Math.min(bike?5.6:car.attacking?5.2:3.8,result?car.speed*.32:Infinity);
    car.lateral=damp(car.lateral,clamp((side-car.side)*(bike?3.2:4),-change,change),bike?6.5:10,dt);
    car.side=within(car.side+(car.lateral+car.kick)*dt,bound,car.s,0);
    car.kick=damp(car.kick,0,4,dt);
    car.slip=damp(car.slip,0,car.recovery>.8?1.2:3.8,dt);
    const pos=position(p,car.side);
    car.x=pos.x;car.z=pos.z;car.y=carried(pos.x,pos.z,y,car.s);
    car.vx=(car.x-x)/dt;car.vz=(car.z-z)/dt;
    const road=heading(p),steering=Math.atan2(-car.lateral,Math.max(6,car.speed));
    const targetYaw=road+clamp(steering,-.23,.23)+car.slip;
    // Two and a half tons do not come round faster than this, however hard the last knock was: from now on they are looked at.
    car.yaw=result && car===truck?yaw+clamp(wrap(dampAngle(yaw,targetYaw,9,dt)-yaw),-2.2*dt,2.2*dt):dampAngle(yaw,targetYaw,9,dt);
    const turn=wrap(car.yaw-yaw)/dt;
    car.steer=damp(car.steer,clamp(turn*.22,-.48,.48),10,dt);
    // A car heels out of a bend. A motorcycle leans into it, as far as the speed asks for.
    if (bike) {
      const pull=car.speed*turn;
      car.roll=damp(car.roll,clamp(-Math.atan(pull/9.81),-.72,.72),7,dt);
      car.steer=damp(car.steer,clamp(turn*.1+car.wobble,-.3,.3),9,dt);
      car.wobble=(car.wobble ?? 0)*Math.exp(-2.6*dt);
    } else car.roll=damp(car.roll,clamp(turn*.065,-.11,.11),6,dt);
    // Read the grade across the wheelbase instead of amplifying tiny
    // height differences between consecutive frames.
    const front=carried(car.x+1.4*p.dx,car.z+1.4*p.dz,car.y,car.s+1.4);
    const rear=carried(car.x-1.4*p.dx,car.z-1.4*p.dz,car.y,car.s-1.4);
    car.pitch=damp(car.pitch,clamp((rear-front)/2.8,-.3,.3),6,dt);
  }

  function civilian(car,dt,most=Infinity) {
    const p=route.at(car.s),gap=car.s-truck.s;
    const nearWreck=cars.find(c=>c.wreck && Math.abs(c.y-car.y)<2 && Math.abs(car.x-c.x)<16 && Math.abs(car.z-c.z)<16);
    car.yielding=gap<32 && gap>-53 || Boolean(nearWreck);
    let speed=car.cruise,side=lane(p);
    if (car.yielding) {
      side=edge(p);
      if (side>1.3) speed*=nearWreck?.46:car.brake;
      if (nearWreck && nearWreck.s>car.s && nearWreck.side>0 && gap<-8) side=-side;
      if (!car.honked && (nearWreck || gap<7 && gap>0 && car.brake<.76)) {
        car.honked=true;
        emit('horn',{car,x:car.x,y:car.y,z:car.z});
      }
    }
    // Nobody passes an officer who is down in the same lane.
    let stop=Infinity;
    for (const {rider} of cars) if (rider && rider.s-car.s>(rider.act==='spill'?-26:-1) && rider.s-car.s<34) {
      if (Math.abs(rider.side-side)<2.4) side=rider.side>0?-Math.abs(side):Math.abs(side);
      if (rider.s>car.s-1 && Math.abs(rider.side-car.side)<2.2) {
        const room=rider.s-car.s-5.5;
        speed=Math.min(speed,Math.sqrt(Math.max(0,room)*8));stop=Math.min(stop,Math.max(car.s,rider.s-3.6));
      }
    }
    drive(car,Math.min(speed,pace(car.s),most),side,dt,stop);
  }

  function police() {
    return cars.filter(c=>c.kind==='police' && !c.wreck).sort((a,b)=>b.s-a.s);
  }

  function unit(variant,s,speed,flank) {
    const wide=variant==='motorcycle'?BIKE.width:SPECS[bodyOf({kind:'police',variant})].width,side=flank*lane(route.at(s));
    const car=vehicle('police',s,speed,clear?clear(s,side,9,wide/2+.45):side);
    Object.assign(car,{variant,flank,flanking:false,boldness:.82+random()*.38,wait:0,cooldown:0});
    if (variant==='motorcycle') Object.assign(car,{spec:BIKE,nerve:1.2+random()*2.2,phase:random()*6,wobble:0});
    cars.push(car);
    return car;
  }
  // Out of sight round a bend or behind a house, or so far back that nobody sees it come. A short run has no room for that.
  let lookAt=0;
  function entrance(least) {
    if (time<lookAt) return null;
    lookAt=time+.12;
    for (let gap=least;gap<=150;gap+=8) {
      const s=truck.s-gap;
      if (s<0) return sprint>.3 && gap>least?truck.s-least:null;
      if (cars.some(c=>!c.wreck && Math.abs(c.s-s)<9)) continue;
      const p=route.at(s);
      if (gap>=132 || !seen(p.x,p.z)) return s;
    }
    return null;
  }
  function dispatch(units) {
    if (time<backup || units.length>=2) return;
    const first=backup===0,s=first?truck.s-7:entrance(units.length?72-36*sprint:64-20*sprint);
    if (s===null || s<0 || units.some(c=>c.s<s+7) || cars.some(c=>!c.wreck && Math.abs(c.s-s)<7)) return;
    const flank=units.length?-units[0].flank:first || random()<.5?1:-1;
    const opening=first?clamp(6+(pace(0)-16)*sprint,4,19):Math.min(truck.speed+7,pace(s)+7);
    // Avoid two identical units arriving in succession.
    const variant=first?'patrol':variants[(variants.indexOf(previous)+1+Math.floor(random()*(variants.length-1)))%variants.length];
    const car=unit(variant,s,opening,flank);
    if (cars.some(c=>c!==car && contact(c,car))) {cars.splice(cars.indexOf(car),1);return;}
    previous=variant;
    car.flanking=!first && random()<unitsByType[variant].flanking;
    car.wait=variant==='unmarked'?1.4:0;
    units.push(car);backup=time+3.3-1.45*intensity;
  }
  // One motorcycle at a time, two where a long chase boils over.
  function dispatchBike(bikes) {
    if (time<bikeAt || bikes.length>=(run>900 && intensity>.72?2:1)) return;
    const s=entrance(58-18*sprint);
    if (s===null || s<0) return;
    bikes.push(unit('motorcycle',s,Math.min(truck.speed+9,pace(s)+9),random()<.5?1:-1));
    bikeAt=time+5;
  }
  // A visible, unfolded strip can provoke an evasive move. Cars must
  // actually have time and space to change lanes before reaching it.
  function evade(car,profile,aim) {
    for (const strip of strips) {
      const gap=strip.s-car.s;
      if (!strip.deployed || strip.age-strip.flight<profile.reaction ||
          gap<-2 || gap>car.speed*1.65) continue;
      const bound=edge(route.at(car.s));
      if (Math.abs(car.side-strip.side)>2.4) {
        // Hold the safe lane until both axles have cleared the strip.
        if (Math.abs(aim-strip.side)<2.4) return car.side;
        continue;
      }
      const left=-bound,right=pass(car,bound);
      if (right-strip.side<2.4 && strip.side-left<2.4) continue;
      return strip.side-left>right-strip.side?left:right;
    }
    return aim;
  }

  function pursue(car,leader,dt) {
    const gap=truck.s-car.s,profile=unitsByType[car.variant];
    car.cooldown-=dt;
    // Take a run up the free side when the lead car is blocking the chase.
    // Commit through the pass instead of swapping lanes every simulation step.
    const room=edge(route.at(car.s))>1.65;
    const bold=car.flanking || car.boldness>1.04;
    car.attacking=bold && time>4.5 && car.cooldown<=0 && room && gap>9;
    if (car.attacking && leader && leader.s-car.s<23 && !car.passing) {
      car.passing=leader.side>=0?-1:1;
    }
    if (!leader || !car.attacking) car.passing=0;
    const charge=profile.closing*car.boldness*(.76+.68*intensity)+7*smoothstep(27,60,gap)+9*smoothstep(80,125,gap)+(car.attacking?3:0);
    // The second unit shades the opposite lane, then takes the lead
    // when the first falls back after a hit and there's room to pass.
    if (leader && leader.cooldown>0) car.flank=-leader.flank;
    const alongside=leader && leader.s-car.s<5.7 && Math.abs(leader.side-car.side)>2;
    const stagger=leader && !car.passing && !alongside && (leader.cooldown<=0 || Math.abs(leader.side-car.side)<2.2);
    const closing=car.cooldown>0?-5:stagger?clamp((leader.s-car.s-10)*.8,-6,charge):car.age<car.wait?0:charge;
    const speed=Math.max(4,Math.min(truck.speed+closing,pace(car.s)+charge));
    if (car.flanking && !leader && gap<16 && gap>11 && car.cooldown<=0) car.flank=truck.side>0?-1:1;
    const flank=car.flank*(1.75+.4*Math.sin(car.age*1.8));
    const cut=car.flanking && gap<16 && Math.abs(flank-truck.side)>2.2 && edge(route.at(car.s))>1.4;
    const aim=car.passing?car.passing*2.45:stagger || car.cooldown>0 || cut && gap>3.8?flank:
      lerp(truck.side+car.flank*.45,flank,smoothstep(7,22,gap));
    const beside=Math.abs(car.side-truck.side)>1.95 && cut;
    // Keep a clear first shot as the moving camera settles, even when
    // the start pin is right beside a tight corner.
    const limit=stagger?leader.s-5.7:truck.s-(time<2.75?Math.min(13,(truck.s-lead)*.5+(lead?6:0)):beside?3.55:5.05);
    car.approachSpeed=car.speed-truck.speed;
    drive(car,speed,pass(car,evade(car,profile,aim)),dt,limit);
  }

  function ram(car) {
    if (car.cooldown>0 || invulnerable>0) return;
    const profile=unitsByType[car.variant];
    const dir=car.side>truck.side?-1:1;
    const overlap=Math.max(0,1-Math.abs(car.side-truck.side)/2);
    const impactSpeed=Math.max(car.approachSpeed,truck.s-car.s<4.8?Math.abs(car.lateral)*1.8:0);
    const strength=clamp((.2+clamp(impactSpeed,0,10)*.065+.28*overlap)*profile.mass,.2,1);
    const bike=car.variant==='motorcycle',shove=bike?.45:1;
    const damage=Math.round((bike?5+8*strength:7+16*strength)*(1+sprint*.96+dash*1.14));
    health=Math.max(0,health-damage);
    truck.speed*=1-(.08+.34*strength)*shove;
    truck.kick=dir*(4+10*strength)*shove;truck.slip=-dir*(.21+1.2*strength**2)*shove;
    truck.recovery=(.35+strength*.95)*shove;
    truck.pitch+=.08*strength;truck.roll-=dir*.09*strength;
    if (bike) {
      // A knock with the crash bar, and away before the driver can swerve.
      Object.assign(car,{cooldown:2.6,nerve:2+random()*2.5,flank:-dir,kick:-dir*4,wobble:dir*.35,speed:truck.speed*.84});
      invulnerable=1.6;
      emit('ram',{car,x:lerp(car.x,truck.x,.6),z:lerp(car.z,truck.z,.6),y:truck.y,speed:car.speed+3,strength:strength*.6,damage});
      return;
    }
    car.damaged=true;car.flank=-dir;car.flanking=random()<profile.flanking;
    car.speed=truck.speed*(.48+.38*sprint);car.cooldown=2.5-1.5*intensity-.52*dash;car.kick=-dir*6;
    invulnerable=2.3-.65*intensity;
    emit('ram',{car,x:lerp(car.x,truck.x,.44),z:lerp(car.z,truck.z,.44),y:truck.y,speed:car.speed+5,strength,damage});
  }

  // The way a throw went, as a line over the ground from the eye through the point of the picture that was hit. Without an
  // eye (the keyboard, a test) the player looks at the leading unit, or straight back.
  function sight(x) {
    const focus=police()[0],from=focus?{x:focus.x-truck.x,z:focus.z-truck.z}:{x:-Math.sin(truck.yaw),z:-Math.cos(truck.yaw)};
    const l=Math.hypot(from.x,from.z) || 1,fx=from.x/l,fz=from.z/l,k=(clamp(x ?? .5,0,1)-.5)*2.1;
    return {x:truck.x,z:truck.z,dx:fx-fz*k,dz:fz+fx*k};
  }
  // Every throw is a strip, however close together they come. Higher contact increases hang time; faster throws land further
  // back. It comes down where the throw went. A unit near that line draws it most of the way over, and only at that moment:
  // nothing follows the unit once the strip has left the truck.
  function throwStrip({x=.5,y=.45,speed=12,ray=null}={}) {
    if (result || held) return false;
    const power=clamp(speed ?? 12,4,27),flight=.32+.42*clamp(y ?? .45,0,1);
    const s=clamp(truck.s-1.95+(truck.speed-power)*flight,0,route.length);
    const way=ray ?? sight(x),road=route.at(truck.s);
    const back=-(way.dx*road.dx+way.dz*road.dz),out=way.dz*road.dx-way.dx*road.dz;
    const eye=(way.z-truck.z)*road.dx-(way.x-truck.x)*road.dz;
    let side=truck.side+eye+clamp(out/Math.max(.2,back),-3,3)*(.55+power*flight),best=Infinity,aimed=0;
    for (const car of police()) {
      const p=route.at(car.s),rx=car.x-way.x,rz=car.z-way.z,facing=way.dx*p.dx+way.dz*p.dz,along=rx*p.dx+rz*p.dz;
      if (Math.abs(facing)<.15 || along/facing<0) continue;
      const t=along/facing,miss=(way.z+way.dz*t-car.z)*p.dx-(way.x+way.dx*t-car.x)*p.dz;
      if (Math.abs(miss)<Math.abs(best)) {best=miss;aimed=car.side+miss*.22;}
    }
    side=lerp(aimed,side,smoothstep(1.4,4.2,Math.abs(best)));
    const p=route.at(s),kerb=Math.max(1.2,p.width/2-.35);
    side=clamp(side,-kerb,kerb);
    const end=position(p,side),dx=Math.sin(truck.yaw),dz=Math.cos(truck.yaw);
    const start={x:truck.x-1.95*dx+.24*dz,z:truck.z-1.95*dz-.24*dx,y:truck.y+1.72};
    const strip={...start,s,side,start,end:{...end,y:ground(end.x,end.z,truck.y)+.045},yaw:heading(p),
      width:.38,age:0,flight,deployed:false};
    strips.push(strip);pending.push(strip);stats.throws++;
    emit('throw',{...start,car:truck,speed:power,strip});
    return true;
  }
  function disable(car,dir,collision=false) {
    // What still happens after the finish counts for nothing.
    if (car.kind==='police') {
      if (!result) score++;
      backup=Math.max(backup,time+2.45-1.5*intensity);
    } else if (!result) stats.civilians++;
    if (car.variant==='motorcycle') {
      bikeAt=Math.max(bikeAt,time+7.5-4*intensity+random()*3);
      spill(car,edge(route.at(car.s)),random,cars);
      emit('spill',{car,x:car.x,y:car.y,z:car.z,speed:car.speed});
      return;
    }
    const variation=random();
    car.wreck=true;car.spin=dir*(2.8+variation*1.6);
    prepareTumble(car,variation,score===1);
    // On contact the other vehicle supplies the impulse. A tyre blowout
    // instead kicks the tail out on its own.
    if (collision) return;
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
      const gap=Math.abs(car.s-strip.s),bike=car.variant==='motorcycle';
      if (car.wreck || Math.abs(gap-(bike?.735:1.42))>.46 || Math.abs(car.side-strip.side)>strip.width/2+(bike?.12:.74)) continue;
      disable(car,car.side>0?-1:1);
      if (car.kind==='police') {strip.hit=true;if (!result) stats.hits++;}
      emit('spike',{strip,car,x:strip.x,y:strip.y,z:strip.z,speed:car.speed});
      return true;
    }
    return truck.s-strip.s>95 || strip.age>8;
  }

  function coast(car,dt) {
    if (car.variant==='motorcycle') {slide(car,dt,{ground,obstacle,emit,route,cars,truck});return;}
    car.wreckTime+=dt;
    if (car.crashed || !car.speed) {
      if (car.tumbling) tumble(car,dt,0,emit);
      return;
    }
    trip(car,emit);
    const roadY=car.y;
    car.x+=car.vx*dt;car.z+=car.vz*dt;
    car.y=ground(car.x,car.z,car.y);
    car.yaw+=car.spin*dt;
    if (car.tumbling) tumble(car,dt,car.y-roadY,emit);
    else car.roll=car.spin*.042;
    car.spin=damp(car.spin,0,.95,dt);
    const drag=car.landed?9:car.struck?4:car.tumbling?.8:6;
    const v=Math.hypot(car.vx,car.vz),k=Math.max(0,1-drag*dt/v);
    const dx=car.vx/v,dz=car.vz/v;
    car.speed=v*k;car.vx*=k;car.vz*=k;
    const y=car.y+(car.lift ?? 0);
    const hit=obstacle(car.x,y,car.z,1.65);
    if (!hit) return;
    trip(car,emit,v);
    // Keep sliding along a barrier instead of rotating in place against it.
    if (car.tumbling && hit.depth>0 && hit.nx!=null && hit.nz!=null) {
      const {nx,nz,depth}=hit,normal=car.vx*nx+car.vz*nz;
      car.x+=nx*(depth+.03);car.z+=nz*(depth+.03);
      if (normal>=0) return;
      car.vx=(car.vx-1.25*normal*nx)*.68;
      car.vz=(car.vz-1.25*normal*nz)*.68;
      car.speed=Math.hypot(car.vx,car.vz);
      if (-normal<2 || car.wreckTime<(car.nextCrash ?? 0)) return;
      car.nextCrash=car.wreckTime+.22;
    } else {
      car.crashed=true;car.speed=car.vx=car.vz=0;
    }
    emit('crash',{car,hit,x:car.x,y,z:car.z,dx,dz,speed:v});
  }

  // Correct both the world pose and the driver's route coordinates. Otherwise
  // next frame's steering would put the vehicle straight back inside its neighbour.
  function push(car,nx,nz,depth,impulse) {
    if (car.crashed || !depth && !impulse) return;
    if (car.wreck) {
      car.x+=depth*nx;car.z+=depth*nz;
      car.vx+=impulse*nx;car.vz+=impulse*nz;
      car.speed=Math.hypot(car.vx,car.vz);
      return;
    }
    const p=route.at(car.s),along=nx*p.dx+nz*p.dz,across=nz*p.dx-nx*p.dz;
    if (car!==truck) car.s=clamp(car.s+depth*along,0,route.length);
    const q=route.at(car.s),bound=edge(q)+(car.variant==='motorcycle'?.5:0);
    car.side=within(car.side+depth*across,bound,car.s,0);
    const pos=position(q,car.side);
    car.x=pos.x;car.z=pos.z;car.y=carried(car.x,car.z,car.y,car.s);
    car.speed=clamp(car.speed+impulse*along,0,42);
    car.kick=clamp(car.kick+impulse*across,-8,8);
    car.vx+=impulse*nx;car.vz+=impulse*nz;
  }

  function collide(a,b,h,pass) {
    const {nx,nz,depth,x,y,z,above,vertical}=h;
    const roof=above.tumbling && !above.landed && above.lift>.5 && vertical<depth;
    const closing=Math.max(0,h.closing,roof?-above.vy:0);
    const player=a===truck,unit=player && b.kind==='police' && !b.wreck;
    if (unit) ram(b);
    const pileup=a.wreck || b.wreck;
    // A motorcycle goes down by itself: what it runs into, or what runs over it, drives on.
    const bike=a.variant==='motorcycle' || b.variant==='motorcycle';
    const hard=!player && !(bike && pileup) && closing>=(pileup?6:bike?7.5:11);
    const newWreck=hard && (!a.wreck || !b.wreck);
    const fresh=time>=(a.contactAt ?? 0) && time>=(b.contactAt ?? 0);
    if (newWreck) {
      // Trip the fast car off the slower one. The struck car carries on
      // with its share of the momentum instead of freezing at the impact.
      for (const car of [a,b]) {
        const sign=car===a?-1:1;
        if (bike && car.variant!=='motorcycle') continue;
        if (!car.wreck) disable(car,sign,true);
        if (!car.crashed && car.speed>15) trip(car,emit,closing,true);
      }
    }
    if (!unit && (newWreck || fresh && closing>1.8)) {
      a.contactAt=b.contactAt=time+.38;
      const car=b.kind==='police' && (a.kind!=='police' || b.speed>a.speed)?b:a;
      emit(hard?'collision':'scrape',{car,other:car===a?b:a,x,y,z,dx:nx,dz:nz,speed:closing});
    }
    if (roof) {
      above.lift+=vertical;
      above.vy=Math.max(above.vy,-above.vy*.38);
      return;
    }
    const share=a.crashed?0:b.crashed?1:player?0:h.share;
    const impulse=unit?0:Math.min(34,closing*(hard?1.32:1.06));
    const bx=b.x,bz=b.z;
    push(a,-nx,-nz,(depth+.005)*share,impulse*share);
    push(b,nx,nz,(depth+.005)*(1-share),impulse*(1-share));
    // Traffic pinned against the kerb can't move any farther sideways.
    // Take up that part of the correction with the getaway driver's steering.
    if (player && !b.wreck) {
      const blocked=depth-(b.x-bx)*nx-(b.z-bz)*nz;
      if (blocked>0) push(truck,-nx,-nz,blocked,0);
    }
    // On narrow turns both drivers may already be at the road edges.
    // Contact straightens the sliding bodies and forces a staggered pass.
    if (pass>=3 && !a.wreck && !b.wreck && depth>.015 && contact(a,b)) {
      const road=heading(route.at((a.s+b.s)/2));
      for (const car of [a,b]) {
        car.yaw+=wrap(road-car.yaw)*.3;
        car.slip*=.7;
      }
      if (Math.abs(b.s-a.s)>1.8) {
        const yielding=!player && a.s<b.s?a:b;
        const p=route.at(yielding.s),dir=player && b.s>a.s?1:-1;
        push(yielding,dir*p.dx,dir*p.dz,Math.min(.25,depth),0);
      }
    }
  }

  function collisions() {
    for (const car of cars) {
      if (car.kind!=='police' || car.wreck) continue;
      const h=parked(car);
      if (!h) continue;
      const {x,y,z,nx,nz,depth,closing,f}=h;
      const hard=closing>9;
      if (hard) {
        disable(car,nz*Math.sin(car.yaw)>nx*Math.cos(car.yaw)?1:-1,true);
        trip(car,emit,closing,true);
      }
      push(car,-nx,-nz,depth+.01,Math.max(0,closing)*.72);
      emit(hard?'collision':'scrape',{car,parked:f,x,y,z,dx:nx,dz:nz,speed:Math.max(2,closing)});
    }
    // Resolve again after a shove into a third car, including stopped wrecks.
    for (let pass=0;pass<10;pass++) {
      let touched=false;
      for (let i=-1;i<cars.length;i++) {
        const a=i<0?truck:cars[i];
        for (let j=i+1;j<cars.length;j++) {
          const b=cars[j];
          if (a.crashed && b.crashed) continue;
          const h=contact(a,b);
          if (!h) continue;
          touched=true;
          collide(a,b,h,pass);
        }
      }
      if (!touched) break;
    }
  }

  // An impact can ignite a wreck in the middle of collision resolution.
  // Apply its pulse once, at the next physics step, from the original spot.
  function blast({car:source,x,y,z}) {
    if (source.pulsed) return;
    source.pulsed=true;
    blasts.push({source,x,y,z});
  }
  function shock({source,x,y,z}) {
    for (const car of cars) {
      if (car===source || car.crashed) continue;
      const dx=car.x-x,dz=car.z-z,dy=car.y+(car.lift ?? 0)-y;
      const range=Math.hypot(dx,dy,dz);
      if (range>=14 || Math.abs(dy)>4.5) continue;
      const d=Math.max(.1,Math.hypot(dx,dz)),nx=dx/d,nz=dz/d;
      const power=(1-range/14)*12/(unitsByType[car.variant]?.mass ?? 1);
      const side=Math.sign(nx*Math.cos(car.yaw)-nz*Math.sin(car.yaw)) || 1;
      if (!car.wreck && range<(car.kind==='police'?8:5.5)) {
        disable(car,side,true);
        car.chain=true;
        if (car.speed>=16 && car.kind==='police' && car.variant!=='motorcycle') {
          car.tripAt=.12;car.halfTurns=Math.max(4,car.halfTurns);
        }
      }
      if (car.wreck) {
        push(car,nx,nz,0,power);
        if (!car.tumbling) car.spin+=side*power*.2;
      } else {
        // Farther out the driver can still catch the slide.
        car.speed=Math.max(3,car.speed-power*.75);
        car.kick=clamp(car.kick-side*power,-9,9);
        car.slip=side*power*.085;
        car.recovery=Math.max(car.recovery,power*.095);
      }
      if (power>2) emit('buffet',{car,x:car.x,y:car.y,z:car.z,speed:power});
    }
  }
  function fill() {
    while (traffic<truck.s+180 && traffic<route.length) {
      const p=route.at(traffic);
      if (edge(p)>1.15 && !cars.some(c=>Math.abs(c.s-traffic)<32)) {
        const car=vehicle('civilian',traffic,9.5+random()*3.5,lane(p));
        car.bodyType=civilians[serial++%civilians.length];
        car.brake=.57+.43*random();
        cars.push(car);
      }
      traffic+=52+random()*34;
    }
  }
  function step(dt) {
    if (held) {stand(dt);return;}
    time+=dt;invulnerable-=dt;
    for (const pulse of blasts) shock(pulse);
    blasts.length=0;
    const progress=(truck.s-lead)/run;
    finale=progress>=.85;
    const wave=.5+.5*Math.sin(time*.34);
    intensity=finale?1:lerp(.18+.46*wave+.25*progress,.94,sprint);
    fill();
    for (let i=cars.length-1;i>=0;i--) {
      const c=cars[i];
      // A wreck's route distance freezes when it starts skidding. Give
      // extended pileups time to finish the roll and its ground effects.
      const rolling=c.tumbling && c.wreckTime<7 && (!c.landed || c.wreckTime-c.landedAt<.8);
      if (!rolling && (c.s<truck.s-145 || c.s>=route.length)) cars.splice(i,1);
      else if (c.wreck) coast(c,dt);
      else if (c.kind==='civilian') civilian(c,dt);
    }
    drive(truck,pace(truck.s)*(finale?1.07:1),pass(truck,lane(route.at(truck.s))),dt,route.length);
    const active=police(),bikes=active.filter(c=>c.variant==='motorcycle'),units=active.filter(c=>c.variant!=='motorcycle');
    dispatch(units);dispatchBike(bikes);
    for (const car of bikes) ride(car,dt,{truck,cars,strips,route,edge,drive,pace,time,intensity,profile:unitsByType.motorcycle,random});
    for (let i=0;i<units.length;i++) pursue(units[i],units[i-1],dt);
    collisions();
    for (let i=strips.length-1;i>=0;i--) if (deploy(strips[i],dt)) {
      strips[i].settled=true;
      strips.splice(i,1);
    }
    if (!health) result='lost';
    else if (truck.s>=finish) result='won';
    // A missed strip can remain on the road after a later hit. Score
    // consecutive throws in release order, including on the final frame.
    while (pending.length && (pending[0].settled || result)) {
      streak=pending.shift().hit?streak+1:0;
      stats.streak=Math.max(stats.streak,streak);
    }
  }

  // After it: the picture has not ended yet, so neither has the road. Away, the truck drives on and the units give up; caught, it rolls
  // to a stop and they draw up about it. Nothing is counted any more.
  let over=0;
  /** How fast it may still go to stop behind whatever is before it, or where the road ends: the traffic queues up, and nobody drives into the truck. */
  function queue(car) {
    let end=route.length-1;
    for (const other of [truck,...cars]) {
      if (other===car || other.wreck || other.s<=car.s) continue;
      if (other===truck || Math.abs(other.side-car.side)<2.3) end=Math.min(end,other.s-6.8);
    }
    return Math.sqrt(Math.max(0,end-car.s)*9);
  }
  function close(dt) {
    over+=dt;time+=dt;invulnerable=Infinity;
    for (const pulse of blasts) shock(pulse);
    blasts.length=0;
    const won=result==='won',rest=Math.max(0,route.length-1-truck.s);
    for (const c of cars) {
      if (c.wreck) coast(c,dt);
      else if (c.kind==='civilian') civilian(c,dt,queue(c));
    }
    drive(truck,won?Math.min(pace(truck.s),Math.sqrt(rest*13),queue(truck)*1.2):0,won?pass(truck,lane(route.at(truck.s))):truck.side*.7,dt,won?route.length-1:Infinity);
    police().forEach((car,i)=>{
      const side=(i%2?-1:1)*(car.flank>0?1:-1)*lane(route.at(car.s)),room=truck.s-6.4-4.5*i-car.s;
      if (won) drive(car,Math.min(Math.max(0,car.speed-(.35+.5*Math.min(1,over))),queue(car)),side,dt);
      else drive(car,Math.min(pace(car.s),Math.sqrt(Math.max(0,room)*11)+truck.speed*.5),side,dt);
    });
    collisions();
    for (let i=strips.length-1;i>=0;i--) if (deploy(strips[i],dt)) strips.splice(i,1);
  }

  // Before the getaway: the truck stands at the kerb, the town goes on, and once called the first cruiser comes up the road.
  function stand(dt) {
    fill();
    for (const c of cars) if (c.kind==='civilian') civilian(c,dt);
    if (!called || !patrol) return;
    const room=truck.s-19-patrol.s;
    drive(patrol,Math.min(16,Math.sqrt(Math.max(0,room)*11)),lane(route.at(patrol.s)),dt,truck.s-18);
  }

  return {truck,cars,strips,throwStrip,stats,blast,lead,run,
    /** The first cruiser sets off; it is there in about `arrival` seconds. */
    call() {called=true;},
    arrival:lead/12+1.4,
    /** The truck pulls away. */
    go() {held=false;},
    get held() {return held;},
    get riders() {return cars.filter(c=>c.rider).map(c=>c.rider);},
    /** The road behind the end title. No throws, no knocks, no points. */
    aftermath(dt) {
      if (!result) return;
      const n=Math.ceil(dt*60);
      for (let i=0;i<n;i++) close(dt/n);
    },
    get airborne() {
      return cars.find(c=>c.wreck && !c.landed && (c.tumbling || Number.isFinite(c.tripAt) && !c.crashed && c.speed>=12));
    },
    update(dt) {
      const n=Math.ceil(dt*60);
      for (let i=0;i<n && !result;i++) step(dt/n);
    },
    get health() {return health;},get score() {return score;},get progress() {return Math.min(1,(truck.s-lead)/run);},
    get intensity() {return intensity;},get finale() {return finale;},get ready() {return !result && !held;},
    get result() {return result;},get focus() {return police()[0] ?? null;},
  };
}
