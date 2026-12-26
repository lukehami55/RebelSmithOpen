// A vehicle the player can drive: fixed-step physics with interpolation, continuous collision,
// tyre smoke, skid marks, exhaust, nitro, sparks, damage and fire. The model is supplied.
import {createCar,STEP,CAR} from './physics/car.js';
import {dustOf,withDust} from './vehicles/wear.js';
import {alignHubs} from './vehicles/contact.js';
import {collideWorld,collideVehicle} from './physics/crash.js';
import {insideRing,discOverlap} from './physics/shapes.js';
import {surfaceOf,weather} from './physics/surfaces.js';
import {env} from '../render/environment.js';
import {clamp,damp,smoothstep,wrap} from './core/math.js';

const KEYS=['x','y','z','qx','qy','qz','qw'];
const STRUCTURE=m=>/^(bldg(?!Detail|Sign|Far)|concrete|deck|ruin$)/.test(m);
const flat={depth:0,nx:0,nz:0,px:0,pz:0},REF_MASS=1480;

export function createVehicle({world,effects,events,burner,spec=CAR,model,name='p',toughness=1}) {
  const car=createCar(spec),s=car.state;
  const broken=new Set(),previous={},view={state:Object.create(s),spec,axes:car.axes,attach:car.attach,heading:()=>heading};
  const wheels=view.state.wheels=s.wheels.map(w=>Object.create(w));
  const wear=new Float32Array(4),fire=burner.state(),tops=[];
  let accumulator=0,heading=0,health=100,lights=false,smokeClock=0,exhaustClock=0,lastSurface='road',shake=0,nearby=[],placed=false,lift=0,liftV=0,wasProvisional=false,lastGround=null,bridge=null,away=0,wrecked=false,lost=0,door=0,doorTarget=0,wet=0;
  const contactGround={y:0,nx:0,ny:1,nz:0};
  let onGround=false;
  const snapshot=()=>{for (const k of KEYS) previous[k]=s[k];s.wheels.forEach((w,i)=>{(previous.wheels ??=[])[i]={len:w.len,angle:w.angle,steer:w.steer};});};

  // Roofs and rubble count as floor when the body is above them.
  const scratch={y:0,nx:0,ny:1,nz:0,surface:'building'};
  function ground(x,z,y) {
    const g=(world.floorAt ?? world.groundAt)(x,z,y);
    if (g?.surface==='road' && !g.onDeck && !g.provisional && world.roadWear) g.wear=world.roadWear(x,z);
    // Stand-in terrain meets the finished road where the car leaves it, and eases to its own height.
    if (g?.provisional && lastGround!==null) {
      if (bridge===null) bridge=lastGround-g.y;
      if (Math.abs(bridge)<40) g.y+=bridge*Math.max(0,1-away/140);
    }
    if (!tops.length) return g;
    let best=g;
    for (const c of tops) {
      if (c.gone || c.y1>(y ?? Infinity)+.45 || best && c.y1<=best.y) continue;
      const box=c.box;
      if (box && (x<box[0] || x>box[2] || z<box[1] || z>box[3])) continue;
      if (c.type==='cylinder'?(x-c.x)**2+(z-c.z)**2<c.r*c.r:insideRing(c.ring,x,z)) {scratch.y=c.y1;scratch.nx=scratch.nz=0;scratch.ny=1;best=scratch;}
    }
    return best;
  }

  function place(x,z,yaw,y) {
    if (y===undefined) car.place(x,z,yaw,ground);
    else car.place(x,z,yaw,(gx,gz)=>ground(gx,gz,y));
    accumulator=0;lift=liftV=0;snapshot();broken.clear();
    placed=!!world.groundAt(x,z,y);
    wasProvisional=false;lastGround=null;bridge=null;away=0;
    for (let k=0;k<4;k++) effects.skids.lift(name+k);
  }
  /** Crush the side that was hit. */
  function crush(x,z,speed) {
    if (speed<4) return;
    const dx=x-s.x,dz=z-s.z,a=car.axes,along=(dx*a[6]+dz*a[8])/(spec.length/2),side=(dx*a[0]+dz*a[2])/(spec.width/2),k=(speed-3)/26*.8;
    if (Math.abs(along)>.72) wear[along>0?0:1]=Math.min(1,wear[along>0?0:1]+k);
    else wear[2]=clamp(wear[2]+Math.sign(side)*k*.8,-1,1);
  }
  function hit(h) {
    if (world.kidsMode) {
      shake=Math.max(shake,clamp(h.speed/60,0,.16));
      return false;
    }
    const kind=h.vehicle?'vehicle':h.collider?.kind ?? 'building';
    if (h.collider && h.speed>2.5) {
      const broke=world.damage?.({weapon:'car',collider:h.collider,x:h.x,y:h.y,z:h.z,nx:h.nx,nz:h.nz,amount:h.speed*(kind==='tree'?.6:3)*Math.min(3,spec.mass/CAR.mass),speed:h.speed,mass:spec.mass,dx:-h.nx,dz:-h.nz});
      if (broke) {
        effects.crash(h.x,h.y,h.z,h.nx,h.nz,.6,kind);
        crush(h.x,h.z,h.speed*.45);
        events.emit('crash',{speed:h.speed*.4,x:h.x,y:h.y,z:h.z,kind,broke:true});
        return true;
      }
    }
    if (h.speed>1.6) {
      effects.crash(h.x,h.y+.1,h.z,h.nx,h.nz,clamp(h.speed/9,.15,1.6),kind);
      shake=Math.max(shake,clamp(h.speed/14,0,1));
      crush(h.x,h.z,h.speed);
      if (h.speed>6 && !wrecked) {
        const floor=health<=16 && h.speed>15?0:14;
        health=Math.min(health,Math.max(floor,health-(h.speed-6)*1.6/toughness));
      }
      events.emit('crash',{speed:h.speed,x:h.x,y:h.y,z:h.z,kind});
    }
    return false;
  }
  /** One physics step's contacts, walked in pieces shorter than anything it could meet. */
  function contacts(others,px,pz) {
    const dx=s.x-px,dz=s.z-pz,n=Math.min(6,Math.ceil(Math.hypot(dx,dz)/.15));
    if (n>1) {
      s.x=px;s.z=pz;
      let ix=dx/n,iz=dz/n;
      for (let k=0;k<n;k++) {
        s.x+=ix;s.z+=iz;
        if (collideWorld(car,nearby,hit,broken,world)>0) {ix=s.vx*STEP/n;iz=s.vz*STEP/n;}
      }
    } else collideWorld(car,nearby,hit,broken,world);
    for (const o of others) {
      const speed=collideVehicle(car,o,hit,!world.kidsMode);
      if (speed>0 && !world.kidsMode) o.onBump?.(speed,s);
    }
  }
  /** A wall, deck or roof crossed by the middle of the car this frame sends it back. */
  function sweep(x,y,z) {
    const dx=s.x-x,dy=s.y-y,dz=s.z-z,d=Math.hypot(dx,dy,dz);
    if (d<.003 || d>12) return;
    const t=world.raycast?.(x,y,z,dx/d,dy/d,dz/d,d,{posts:false,ground:false,only:STRUCTURE});
    if (!t || !t.triangle) return;
    const vn=s.vx*t.nx+s.vy*t.ny+s.vz*t.nz;
    s.x=x;s.y=y;s.z=z;
    if (vn<0) {s.vx-=vn*1.15*t.nx;s.vy-=vn*1.15*t.ny;s.vz-=vn*1.15*t.nz;}
    s.stopped=(s.stopped ?? 0)+1;
    if (-vn>3) hit({speed:-vn,x:t.x,y:t.y,z:t.z,nx:t.nx,nz:t.nz,collider:t.collider ?? null});
    snapshot();
  }

  /** active: the player is driving. others: traffic vehicles near the car. */
  function update(dt,input,active,others=[]) {
    // The garage already gathered moving and parked bodies for this frame.
    self.cameraBodies=active?others:null;
    if (!placed && world.groundAt(s.x,s.z)) place(s.x,s.z,car.heading());
    weather.snow=env.uSnow?.value ?? 0;weather.ice=env.uIce?.value ?? 0;
    weather.wet=env.uWet?.value ?? 0;
    const drive=wrecked?{brake:.4}:active?drowned?{...input,throttle:0,boost:false}:input:{brake:1};
    nearby=world.colliders(s.x,s.z,spec.length/2+4.8+s.speed*.12).slice();
    tops.length=0;
    for (const c of nearby) if (!c.gone && !c.open && !c.face && c.kind!=='car' && (c.type==='prism' || c.r>1) && c.y1<s.y+1.2 && (c.kind==='rubble' || c.y1>(lastGround ?? -1e9)+1.2)) tops.push(c);
    const x0=s.x,y0=s.y,z0=s.z;
    accumulator=Math.min(accumulator+dt,.1);
    while (accumulator>=STEP) {
      accumulator-=STEP;
      snapshot();
      const px=s.x,pz=s.z;
      if (!car.step(drive,ground)) {s.vx*=.98;s.vz*=.98;s.vy=0;continue;} // no ground has ever been seen here
      contacts(others,px,pz);
    }
    sweep(x0,y0,z0);
    if (!Number.isFinite(s.x+s.y+s.z+s.vx+s.vy+s.vz)) place(Number.isFinite(x0)?x0:0,Number.isFinite(z0)?z0:0,0);
    waterDrag(dt);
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
    for (let i=0;i<4;i++) {
      const w=s.wheels[i],p=previous.wheels[i],o=wheels[i];
      o.len=p.len+(w.len-p.len)*a;o.steer=p.steer+(w.steer-p.steer)*a;o.angle=p.angle+wrap(w.angle-p.angle)*a;
    }
    heading=Math.atan2(2*(v.qx*v.qz+v.qy*v.qw),1-2*(v.qx*v.qx+v.qy*v.qy));
    alignHubs(v,car,lost);
    const g=world.groundAt(v.x,v.z,v.y);
    if (g?.provisional) {away+=s.speed*dt;if (bridge!==null && Math.abs(bridge)<40) g.y+=bridge*Math.max(0,1-away/140);} else {bridge=null;away=0;}
    onGround=!!g;
    if (g) {
      // The finished tile replaced the stand-in ground: ride up or down with it, unseen.
      if (wasProvisional && !g.provisional && lastGround!==null) {
        const d=g.y-lastGround;
        if (Math.abs(d)>.02 && Math.abs(d)<60 && s.airTime<.3) {s.y+=d;v.y+=d;lift-=d;s.vy=0;snapshot();for (const w of s.wheels) {w.hub=NaN;w.known=false;}}
      }
      wasProvisional=Boolean(g.provisional);lastGround=g.y;
      contactGround.y=g.y;contactGround.nx=g.nx;contactGround.ny=g.ny;contactGround.nz=g.nz;lastSurface=g.surface ?? lastSurface;
    }
    lift=damp(lift,0,9,dt);
    v.y+=lift;contactGround.y+=lift;
    door=damp(door,doorTarget,doorTarget>door?9:11,dt);
    if (doorTarget===0 && door<.01) door=0;
    if (self.dust>0) self.dust=Math.max(0,self.dust-dt*(Math.max(0,Math.abs(s.speed)-8)*.0012+env.uRain.value*.02)); // wind and rain take it
    wear[3]=withDust(wrecked?fire.soot:damp(wear[3]%256,fire.soot,2,dt),self.dust); // a wreck chars as it burns (vehicles/burn.js)
    model.update(view,dt,{occupied:active && !wrecked,lights:!wrecked && (lights || active && (env.uNight.value>.2 || env.uRain.value>.25)),ground:onGround?contactGround:null,steer:s.steer,wear,doorAngle:door,night:env.uNight.value,lost});
    contactGround.y-=lift;
    shake=Math.max(0,shake-dt*3);
    fx(dt,active);
    if (!world.kidsMode && s.landed>2.2) {
      events.emit('land',{speed:s.landed,x:s.x,y:s.y,z:s.z});shake=Math.max(shake,clamp(s.landed/9,0,.8));
      if (s.landed>6) effects.sparks(s.x,s.y-.3,s.z,0,0,.8,12);
      if (s.landed>14 && !wrecked) {health=Math.max(8,health-(s.landed-12)*2);wear[0]=Math.min(1,wear[0]+.1);wear[1]=Math.min(1,wear[1]+.1);}
    }
    s.landed=0;
    if (!world.kidsMode && s.scrape>2 && s.speed>2) effects.sparks(s.scrapeX,s.scrapeY+.05,s.scrapeZ,-s.vx/s.speed,-s.vz/s.speed,.5,4);
    s.scrape=0;
  }
  const wetMemory={};
  function waterDrag(dt) {
    const kit=world.water?.carInWater;
    if (kit) {
      const w=kit(world,{x:s.x,y:s.y-spec.cg,z:s.z,vx:s.vx,vy:s.vy,vz:s.vz},wetMemory,dt);
      flooded=wetMemory.flood ?? 0;drowned=Boolean(w && w.power<.05);
      if (!w) return;
      const k=Math.exp(-w.drag*dt),r=REF_MASS/spec.mass;
      s.vx+=((w.flowX ?? 0)-s.vx)*(1-k);s.vz+=((w.flowZ ?? 0)-s.vz)*(1-k);s.vy*=Math.exp(-dt*2.2);
      s.vy+=w.lift*dt;s.wx*=k;s.wy*=k;s.wz*=k;
      if (!world.kidsMode && !wrecked && w.depth>.9) health=Math.max(20,health-dt*3);
      if (w.entered>1.2) events.emit('splash',{x:s.x,y:w.level,z:s.z,speed:w.entered,size:spec.width*1.3*Math.min(1.4,r*1.2),vx:s.vx,vz:s.vz});
      wakeClock+=dt;
      if (s.speed>1.2 && wakeClock>.05) {wakeClock=0;events.emit('wake',{id:name,x:s.x,y:w.level,z:s.z,speed:s.speed,size:spec.width*.8,vx:s.vx,vz:s.vz});}
      return;
    }
    const w=world.waterAt?.(s.x,s.z),depth=w?w.y-(s.y-spec.cg):0;
    if (!w || depth<=.05) {wet=0;return;}
    const k=clamp(depth/1.2,0,1),speed=s.speed;
    if (wet===0 && speed>2) {events.emit('splash',{x:s.x,y:w.y,z:s.z,speed,size:spec.width*1.4,vx:s.vx,vz:s.vz});}
    wet=depth;
    const d=Math.exp(-dt*(.6+3.2*k)*(1+speed*.04));
    s.vx*=d;s.vz*=d;s.vy*=Math.exp(-dt*2.5*k);
    // Cars wallow: buoyant until flooded, then they settle on the bed.
    flooded=Math.min(1,flooded+dt*.12*k);
    s.vy+=9.81*dt*clamp(depth/(spec.height*.75),0,1.05)*(1.05-flooded);
    if (!world.kidsMode && !wrecked && depth>1.1) health=Math.max(20,health-dt*4);
    wakeClock+=dt;
    if (speed>1.5 && wakeClock>.09) {wakeClock=0;events.emit('wake',{x:s.x,y:w.y,z:s.z,speed,size:spec.width,vx:s.vx,vz:s.vz});}
  }
  let flooded=0,wakeClock=0,drowned=false;

  function fx(dt,active) {
    const A=car.axes,back=spec.length/2-spec.zc-.08,under=spec.bottom+.08;
    smokeClock+=dt;
    const tick=smokeClock>1/40;
    if (tick) smokeClock=0;
    let slide=0;
    for (let i=0;i<4;i++) {
      const w=s.wheels[i];
      if (!w.contact || lost>>i&1) {effects.skids.lift(name+i);continue;}
      slide=Math.max(slide,w.slide);
      const surf=surfaceOf(w.surface),paved=surf.dust<=.1,strength=paved?w.slide:Math.max(w.slide*.8,s.speed>4?.22:0);
      effects.skids.add(name+i,w.px,w.py,w.pz,w.nx,w.ny,w.nz,A[6],A[8],.21,w.surface==='water'?0:strength);
      if (!tick) continue;
      if (w.slide>.22) effects.tyreSmoke(w.px,w.py,w.pz,s.vx,s.vz,w.slide,w.surface);
      else if (!paved && s.speed>5 && i>1) effects.rollingDust(w.px,w.py,w.pz,s.vx,s.vz,clamp(s.speed/22,.2,1)*surf.dust*1.6,w.surface);
      if (w.surface==='water' && s.speed>2) effects.splash(w.px,w.py,w.pz,.3);
    }
    s.slide=slide;
    exhaustClock+=dt;
    if (active && !wrecked && exhaustClock>(s.throttle>.3?.05:.14) && s.speed<24) {
      exhaustClock=0;
      const x=s.x-A[6]*back+A[0]*spec.width*.23+A[3]*under,y=s.y-A[7]*back+A[1]*spec.width*.23+A[4]*under,z=s.z-A[8]*back+A[2]*spec.width*.23+A[5]*under;
      effects.exhaust(x,y,z,s.vx*.4-A[6],s.vz*.4-A[8],s.throttle,spec.voice==='diesel');
    }
    if (s.boosting) for (const side of [.5,-.5]) {
      const x=s.x-A[6]*back+A[0]*side-A[3]*.22,y=s.y-A[7]*back+A[1]*side-A[4]*.22,z=s.z-A[8]*back+A[2]*side-A[5]*.22;
      effects.nitro(x,y,z,-A[6],-A[8],s.vx,s.vy,s.vz);
    }
    // Smoke, engine fire, fuel: see vehicles/burn.js.
    if (world.kidsMode) return;
    const ez=spec.length*.36+spec.zc;
    const boom=burner.tick(fire,dt,{hp:health,wrecked,x:s.x,y:s.y,z:s.z,ex:s.x+A[6]*ez+A[3]*.3,ey:s.y+A[7]*ez+A[4]*.3,ez:s.z+A[8]*ez+A[5]*.3,fx:A[6],fz:A[8],vx:s.vx,vz:s.vz,length:spec.length,width:spec.width,height:spec.height});
    if (boom) explode();
  }
  function explode() {
    if (wrecked) return;
    wrecked=true;health=0;
    wear[0]=Math.max(wear[0],.55);wear[1]=Math.max(wear[1],.5);
    burner.blow(fire,{x:s.x,y:s.y,z:s.z,vx:s.vx,vz:s.vz,fx:car.axes[6],fz:car.axes[8],length:spec.length,width:spec.width,paint:model.paint ?? [.2,.02,.02],radius:spec.radius});
    if (Math.random()<.6) lost|=1<<(Math.random()*4|0);
    car.impulse((Math.random()-.5)*spec.mass*2,spec.mass*(4.2+Math.random()*1.6),(Math.random()-.5)*spec.mass*2,s.x+(Math.random()-.5)*1.2,s.y,s.z+(Math.random()-.5)*2);
    events.emit('wreck',{x:s.x,y:s.y+.3,z:s.z,vehicle:self});
  }

  const self={
    car,spec,state:s,model,place,update,view:view.state,broken,fire,wear,dust:0,cameraBodies:null,
    heading:()=>heading,
    get health() {return health;},
    set health(v) {if (!wrecked) health=clamp(v,0,100);},
    get wrecked() {return wrecked;},
    /** The engine is under water: it will not drive out of here. */
    get drowned() {return drowned;},
    /** Taken out of the water, whatever else is wrong with it. */
    dry() {flooded=0;wetMemory.flood=0;wetMemory.drowned=false;drowned=false;},
    get shake() {return shake;},
    get surface() {return lastSurface;},
    get lights() {return lights;},
    get door() {return door;},
    set door(v) {doorTarget=v;},
    get lost() {return lost;},
    toggleLights() {lights=!lights;},
    get forward() {return [car.axes[6],car.axes[7],car.axes[8]];},
    /** Set the car back on its wheels where it is. */
    right() {const yaw=car.heading(),y=s.y;place(s.x,s.z,yaw,y);s.y+=.3;snapshot();},
    damage(amount,ix=0,iy=0,iz=0) {
      if (world.kidsMode) return;
      if (!wrecked) health=Math.max(0,health-amount/toughness);
      if (ix || iy || iz) car.impulse(ix,iy,iz,s.x-ix*1e-4,s.y,s.z-iz*1e-4);
    },
    crush,explode,
    repair() {health=100;wrecked=false;lost=0;self.dust=0;self.dry();wear.fill(0);burner.reset(fire);},
    /** Continue from a vehicle that was not simulated like this. */
    take({x,y,z,yaw,vx=0,vz=0,wy=0,hp=100,wear:w=null,lost:gone=0}) {
      place(x,z,yaw,y+.6);
      s.vx=vx;s.vz=vz;s.wy=wy;
      wrecked=false;health=hp;lost=gone;flooded=0;burner.reset(fire);
      if (w) {wear.set(w);self.dust=dustOf(w[3]);}
      snapshot();
    },
    /** A world point on the car from body coordinates (metres from the centre of mass). */
    point(x,y,z,out={}) {
      const A=car.axes;
      out.x=s.x+A[0]*x+A[3]*y+A[6]*z;out.y=s.y+A[1]*x+A[4]*y+A[7]*z;out.z=s.z+A[2]*x+A[5]*y+A[8]*z;
      return out;
    },
    /** Something solid arrived around a standing car: move out of it. rescue() -> {x,z,yaw} on a road. */
    settle(rescue) {
      const g=world.groundAt(s.x,s.z,s.y+.5);
      if (g && s.y-spec.cg<g.y-.6 && g.y-s.y<40) {const d=g.y+spec.cg-s.y;s.y+=d;lift-=d;s.vy=Math.max(0,s.vy);snapshot();}
      for (const c of world.colliders(s.x,s.z,4)) {
        if (c.gone || c.kind==='car' || c.y0>s.y+.6 || c.y1<s.y || !discOverlap(c,s.x,s.z,.4,flat)) continue;
        const spot=rescue?.();
        if (spot) place(spot.x,spot.z,spot.yaw);
        else {s.x+=flat.nx*(flat.depth+1.2);s.z+=flat.nz*(flat.depth+1.2);snapshot();}
        return true;
      }
      return false;
    },
    /** Seen as another vehicle (for traffic and people). */
    body(out={}) {return Object.assign(out,{x:s.x,y:s.y-spec.cg,z:s.z,yaw:heading,vx:s.vx,vz:s.vz,speed:s.speed,length:spec.length,width:spec.width,height:spec.height,mass:spec.mass});},
    slideAmount:()=>s.slide ?? 0,
    stress:()=>smoothstep(.2,.8,s.slide ?? 0),
    dispose() {model.dispose?.();},
  };
  return self;
}
