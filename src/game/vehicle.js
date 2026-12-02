// The player's car in the world: fixed-step physics with interpolation, collisions,
// tyre smoke, skid marks, exhaust, nitro, sparks and damage.
import {createCar,STEP,CAR} from './physics/car.js';
import {collideWorld,collideVehicle} from './physics/crash.js';
import {surfaceOf} from './physics/surfaces.js';
import {createPlayerCar} from './vehicles/player-car.js';
import {clamp,smoothstep} from './core/math.js';

const KEYS=['x','y','z','qx','qy','qz','qw'];

export function createVehicle({scene,world,assets,effects,events}) {
  const car=createCar(),model=createPlayerCar(scene,assets),s=car.state;
  const ground=(x,z,y)=>world.groundAt(x,z,y);
  const broken=new Set(),previous={},view={state:Object.create(s),spec:car.spec,axes:car.axes,attach:car.attach,heading:()=>heading};
  let accumulator=0,heading=0,health=100,lights=false,smokeClock=0,exhaustClock=0,burnClock=0,lastSurface='road',shake=0,nearby=[],placed=false;
  const contactGround={y:0,nx:0,ny:1,nz:0};
  let onGround=false;
  const snapshot=()=>{for (const k of KEYS) previous[k]=s[k];previous.lens=s.wheels.map(w=>w.len);previous.angles=s.wheels.map(w=>w.angle);};

  function place(x,z,yaw) {
    car.place(x,z,yaw,ground);
    accumulator=0;snapshot();broken.clear();
    placed=!!world.groundAt(x,z);
    for (let k=0;k<4;k++) effects.skids.lift('p'+k);
  }
  function hit(h) {
    const kind=h.vehicle?'vehicle':h.collider?.kind ?? 'building';
    if (h.collider && h.speed>2.5) {
      const broke=world.damage?.({weapon:'car',collider:h.collider,x:h.x,y:h.y,z:h.z,amount:h.speed*(kind==='tree'?.6:3),dx:-h.nx,dz:-h.nz});
      if (broke) {
        effects.crash(h.x,h.y,h.z,h.nx,h.nz,.6,kind);
        events.emit('crash',{speed:h.speed*.4,x:h.x,y:h.y,z:h.z,kind,broke:true});
        return true;
      }
    }
    if (h.speed>1.6) {
      effects.crash(h.x,h.y+.1,h.z,h.nx,h.nz,clamp(h.speed/9,.15,1.6),kind);
      shake=Math.max(shake,clamp(h.speed/14,0,1));
      if (h.speed>6) health=Math.max(8,health-(h.speed-6)*1.6);
      events.emit('crash',{speed:h.speed,x:h.x,y:h.y,z:h.z,kind});
    }
    return false;
  }

  /** active: the player is driving. others: traffic vehicles near the car. */
  function update(dt,input,active,others=[]) {
    const ready=world.ready?.(s.x,s.z) ?? true;
    if (!placed && ready) place(s.x,s.z,car.heading());
    const drive=active?input:{brake:1};
    nearby=world.colliders(s.x,s.z,7+s.speed*.12).slice();
    let reach=ready;
    if (reach && s.speed>6 && world.ready) { // do not outrun the streamed world
      const t=clamp(s.speed*.09,.8,2.2);
      if (!world.ready(s.x+s.vx*t,s.z+s.vz*t)) {const k=Math.exp(-3.2*dt);s.vx*=k;s.vz*=k;}
    }
    accumulator=Math.min(accumulator+dt,.1);
    while (accumulator>=STEP) {
      accumulator-=STEP;
      snapshot();
      if (!reach) {s.holding=true;continue;}
      if (!car.step(drive,ground)) {s.vx*=.9;s.vz*=.9;s.vy=0;continue;}
      collideWorld(car,nearby,hit,broken);
      for (const o of others) {
        const speed=collideVehicle(car,o,hit);
        if (speed>0) o.onBump?.(speed,s);
      }
    }
    const a=accumulator/STEP;
    // Interpolate for display so any frame rate looks smooth.
    const v=view.state;
    let dot=0;
    for (const k of ['qx','qy','qz','qw']) dot+=previous[k]*s[k];
    const sg=dot<0?-1:1;
    for (const k of ['x','y','z']) v[k]=previous[k]+(s[k]-previous[k])*a;
    let l=0;
    for (const k of ['qx','qy','qz','qw']) {v[k]=previous[k]*sg*(1-a)+s[k]*a;l+=v[k]*v[k];}
    l=Math.sqrt(l) || 1;
    for (const k of ['qx','qy','qz','qw']) v[k]/=l;
    heading=Math.atan2(2*(v.qx*v.qz+v.qy*v.qw),1-2*(v.qx*v.qx+v.qy*v.qy));
    const g=world.groundAt(v.x,v.z,v.y);
    onGround=!!g;
    if (g) {contactGround.y=g.y;contactGround.nx=g.nx;contactGround.ny=g.ny;contactGround.nz=g.nz;lastSurface=g.surface ?? lastSurface;}
    model.update(view,dt,{lights,ground:onGround?contactGround:null,steer:s.steer});
    shake=Math.max(0,shake-dt*3);
    fx(dt,active);
    if (s.landed>2.2) {events.emit('land',{speed:s.landed,x:s.x,y:s.y,z:s.z});shake=Math.max(shake,clamp(s.landed/9,0,.8));if (s.landed>6) effects.sparks(s.x,s.y-.3,s.z,0,0,.8,12);}
    s.landed=0;
    if (s.scrape>2 && s.speed>2) effects.sparks(s.scrapeX,s.scrapeY+.05,s.scrapeZ,-s.vx/s.speed,-s.vz/s.speed,.5,4);
    s.scrape=0;
  }

  function fx(dt,active) {
    const A=car.axes;
    smokeClock+=dt;
    const tick=smokeClock>1/40;
    if (tick) smokeClock=0;
    let slide=0;
    for (let i=0;i<4;i++) {
      const w=s.wheels[i];
      if (!w.contact) {effects.skids.lift('p'+i);continue;}
      slide=Math.max(slide,w.slide);
      const surf=surfaceOf(w.surface),paved=surf.dust<=.1,strength=paved?w.slide:Math.max(w.slide*.8,s.speed>4?.22:0);
      effects.skids.add('p'+i,w.px,w.py,w.pz,w.nx,w.ny,w.nz,A[6],A[8],.21,strength);
      if (!tick) continue;
      if (w.slide>.22) effects.tyreSmoke(w.px,w.py,w.pz,s.vx,s.vz,w.slide,w.surface);
      else if (!paved && s.speed>5 && i>1) effects.rollingDust(w.px,w.py,w.pz,s.vx,s.vz,clamp(s.speed/22,.2,1)*surf.dust*1.6,w.surface);
      if (w.surface==='water' && s.speed>2) effects.splash(w.px,w.py,w.pz,.3);
    }
    s.slide=slide;
    exhaustClock+=dt;
    if (active && exhaustClock>(s.throttle>.3?.05:.14) && s.speed<24) {
      exhaustClock=0;
      const x=s.x-A[6]*2.15+A[0]*.45-A[3]*.22,y=s.y-A[7]*2.15+A[1]*.45-A[4]*.22,z=s.z-A[8]*2.15+A[2]*.45-A[5]*.22;
      effects.exhaust(x,y,z,s.vx*.4-A[6],s.vz*.4-A[8],s.throttle);
    }
    if (s.boosting) for (const side of [.5,-.5]) {
      const x=s.x-A[6]*2.2+A[0]*side-A[3]*.22,y=s.y-A[7]*2.2+A[1]*side-A[4]*.22,z=s.z-A[8]*2.2+A[2]*side-A[5]*.22;
      effects.nitro(x,y,z,-A[6],-A[8],s.vx,s.vy,s.vz);
    }
    // A badly damaged car smokes from the hood.
    if (health<45) {
      burnClock+=dt;
      if (burnClock>.12) {
        burnClock=0;
        const k=1-health/45;
        effects.particles.smoke({x:s.x+A[6]*1.5+A[3]*.35,y:s.y+A[7]*1.5+A[4]*.35,z:s.z+A[8]*1.5+A[5]*.35,vx:s.vx*.5,vy:1,vz:s.vz*.5,size:.25,sizeEnd:1.1,r:.35-.25*k,g:.35-.25*k,b:.36-.25*k,alpha:.15+.25*k,life:1.2,drag:1.2,lift:.4,spin:.6});
      }
    }
  }

  return {
    car,state:s,model,place,update,view:view.state,broken,
    heading:()=>heading,
    get health() {return health;},
    set health(v) {health=v;},
    get shake() {return shake;},
    get surface() {return lastSurface;},
    get lights() {return lights;},
    toggleLights() {lights=!lights;},
    get forward() {return [car.axes[6],car.axes[7],car.axes[8]];},
    /** Set the car back on its wheels where it is. */
    right() {const yaw=car.heading();car.place(s.x,s.z,yaw,ground);s.y+=.3;snapshot();},
    damage(amount,ix=0,iy=0,iz=0) {
      health=Math.max(0,health-amount);
      if (ix || iy || iz) car.impulse(ix,iy,iz,s.x-ix*1e-4,s.y,s.z-iz*1e-4);
    },
    repair() {health=100;},
    /** A world point on the car from body coordinates (metres from the centre of mass). */
    point(x,y,z,out={}) {
      const A=car.axes;
      out.x=s.x+A[0]*x+A[3]*y+A[6]*z;out.y=s.y+A[1]*x+A[4]*y+A[7]*z;out.z=s.z+A[2]*x+A[5]*y+A[8]*z;
      return out;
    },
    /** Seen as another vehicle (for traffic and people). */
    body() {return {x:s.x,y:s.y-CAR.cg,z:s.z,yaw:heading,vx:s.vx,vz:s.vz,speed:s.speed,length:4.5,width:1.95};},
    slideAmount:()=>s.slide ?? 0,
    stress:()=>smoothstep(.2,.8,s.slide ?? 0),
    dispose() {model.dispose();},
  };
}
