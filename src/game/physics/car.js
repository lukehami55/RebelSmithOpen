// Six-degree-of-freedom car on four ray-cast wheels, stepped at a fixed 120 Hz. Pure:
// the world arrives as ground(x,z,yHint) -> {y,nx,ny,nz,surface}|null.
// Body frame: +z forward, +y up, +x left. Position is the centre of mass.
import {clamp,damp,smoothstep,approach} from '../core/math.js';
import {createGearbox} from './engine.js';
import {gripOf,surfaceOf} from './surfaces.js';

export const STEP=1/120;
const G=9.81;
export const CAR={
  mass:1480,inertia:[2500,2650,760],cg:.52,radius:.36,wheelbase:2.68,
  wheels:[ // left front, right front, left rear, right rear
    {x:.87,z:1.34,front:true},{x:-.87,z:1.34,front:true},{x:.87,z:-1.34,front:false},{x:-.87,z:-1.34,front:false}],
  half:[.94,.62,2.22], // body half extents, centred .12 above the centre of mass
  spring:33000,bump:2900,rebound:3900,antiRoll:3500,droop:.115,travel:.1,stop:260000,
  grip:1.32,drag:.92,downforce:1.1,nitro:8600,brake:1.2,maxSteer:.6,frontDrive:.38,
  k:1,cgz:0,bottom:-.3,top:.74,zc:0,maxLoad:32000,low:-.36,high:.85,voice:'eight',length:4.5,width:1.95,height:1.35,
};

// Sample offsets along the wheel (fractions of its radius) that make a round tyre climb a step.
const RIM=[0,.4,.72,.92];

/** Lateral tyre force as a fraction of its peak, against slip angle in radians. */
export function slipCurve(angle) {return Math.sin(1.42*Math.atan(11.5*angle-.35*(11.5*angle-Math.atan(11.5*angle))));}

export function createCar(spec=CAR) {
  const gearbox=createGearbox(spec.engine,spec.radius),K=spec.k ?? 1;
  const s={
    x:0,y:1,z:0,vx:0,vy:0,vz:0,qx:0,qy:0,qz:0,qw:1,wx:0,wy:0,wz:0,
    steer:0,throttle:0,brake:0,handbrake:false,boosting:false,nitro:1,reverse:false,hold:0,
    speed:0,forward:0,lateral:0,rpm:850,gear:1,grounded:0,airTime:0,upY:1,rearGrip:1,landed:0,flipped:0,recovered:0,
    wheels:spec.wheels.map(()=>({len:.26,comp:0,load:0,contact:false,slide:0,spin:0,angle:0,steer:0,surface:'road',px:0,py:0,pz:0,nx:0,ny:1,nz:0,groundY:0,known:false,hub:NaN})),
    accel:[0,0,0],
  };
  // Static strut length puts the hub at wheel radius above the ground.
  const attach=.12,staticLen=attach+spec.cg-spec.radius,xs=spec.mass*G/4/spec.spring,free=staticLen+xs;
  const f=[0,0,0],t=[0,0,0],axes=new Float64Array(9);
  const updateAxes=()=>{
    const {qx:x,qy:y,qz:z,qw:w}=s;
    axes[0]=1-2*(y*y+z*z);axes[1]=2*(x*y+z*w);axes[2]=2*(x*z-y*w);        // left
    axes[3]=2*(x*y-z*w);axes[4]=1-2*(x*x+z*z);axes[5]=2*(y*z+x*w);        // up
    axes[6]=2*(x*z+y*w);axes[7]=2*(y*z-x*w);axes[8]=1-2*(x*x+y*y);        // forward
  };
  const force=(fx,fy,fz,rx,ry,rz)=>{
    f[0]+=fx;f[1]+=fy;f[2]+=fz;
    t[0]+=ry*fz-rz*fy;t[1]+=rz*fx-rx*fz;t[2]+=rx*fy-ry*fx;
  };
  const heading=()=>Math.atan2(axes[6],axes[8]);
  const invI=spec.inertia.map(v=>1/v);

  /** Place the car level on the ground under (x,z). */
  function place(x,z,yaw,ground) {
    const g=ground(x,z,undefined);
    Object.assign(s,{x,z,y:(g?g.y:0)+spec.cg+.02,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,qx:0,qz:0,qy:Math.sin(yaw/2),qw:Math.cos(yaw/2),steer:0,flipped:0,airTime:0,rearGrip:1,hold:0,reverse:false,forward:0,lateral:0,speed:0,throttle:0,brake:0});
    for (const w of s.wheels) {w.len=staticLen;w.known=false;w.spin=0;w.hub=NaN;}
    if (g && g.ny>.5) {
      // Tilt to the slope so it does not drop a wheel on arrival.
      const ax=g.nz,az=-g.nx,sn=Math.hypot(ax,az);
      if (sn>1e-4) {
        const a=Math.asin(clamp(sn,0,1))/2,k=Math.sin(a)/sn;
        mul(ax*k,0,az*k,Math.cos(a));
      }
    }
    gearbox.reset();updateAxes();
  }
  function mul(x,y,z,w) { // q = r * q
    const {qx,qy,qz,qw}=s;
    s.qx=w*qx+x*qw+y*qz-z*qy;s.qy=w*qy-x*qz+y*qw+z*qx;s.qz=w*qz+x*qy-y*qx+z*qw;s.qw=w*qw-x*qx-y*qy-z*qz;
    const l=Math.hypot(s.qx,s.qy,s.qz,s.qw);s.qx/=l;s.qy/=l;s.qz/=l;s.qw/=l;
  }
  /** Change velocity and spin by an impulse at a world point. */
  function impulse(jx,jy,jz,px,py,pz) {
    s.vx+=jx/spec.mass;s.vy+=jy/spec.mass;s.vz+=jz/spec.mass;
    const rx=px-s.x,ry=py-s.y,rz=pz-s.z;
    spin(ry*jz-rz*jy,rz*jx-rx*jz,rx*jy-ry*jx);
  }
  function spin(lx,ly,lz) {
    const a=axes,b0=(a[0]*lx+a[1]*ly+a[2]*lz)*invI[0],b1=(a[3]*lx+a[4]*ly+a[5]*lz)*invI[1],b2=(a[6]*lx+a[7]*ly+a[8]*lz)*invI[2];
    s.wx+=a[0]*b0+a[3]*b1+a[6]*b2;s.wy+=a[1]*b0+a[4]*b1+a[7]*b2;s.wz+=a[2]*b0+a[5]*b1+a[8]*b2;
  }

  /** Pedals and wheel from the driver: throttle -1..1 (negative reverses or brakes), steer -1 (left) .. 1 (right). */
  function driver(dt,input) {
    const along=s.forward,speed=s.speed,want=clamp(input.throttle || 0,-1,1),foot=clamp(input.brake || 0,0,1);
    s.handbrake=!!input.handbrake;
    let throttle=0,brake=foot;
    if (want>0) {
      if (along<-.6) brake=Math.max(brake,want); else {throttle=want;s.reverse=false;s.hold=0;}
    } else if (want<0) {
      if (along>.6) {brake=Math.max(brake,-want);s.hold=.16;}
      else if (s.hold>0) {s.hold-=dt;brake=Math.max(brake,-want);}
      else {throttle=-want;s.reverse=true;}
    } else if (Math.abs(along)<.8 && foot===0) brake=Math.max(brake,.25); // an idling car does not roll away
    if (foot>0) throttle=0;
    s.boosting=!!input.boost && s.nitro>.01 && !s.handbrake && brake===0 && want>=0 && along>-1;
    if (s.boosting) {throttle=Math.max(throttle,.9);s.reverse=false;s.nitro=Math.max(0,s.nitro-dt/6);}
    else s.nitro=Math.min(1,s.nitro+dt/(input.boost?1e9:9));
    s.throttle=damp(s.throttle,throttle,throttle>s.throttle?11:18,dt);
    s.brake=damp(s.brake,brake,brake>s.brake?14:22,dt);
    // The largest useful angle falls with speed; full lock is for parking.
    const limit=Math.min(spec.maxSteer,spec.wheelbase*spec.grip*G*.95/Math.max(9,speed*speed)+.105+.05*(1-smoothstep(15,45,speed)));
    const stick=-clamp(input.steer || 0,-1,1),curve=Math.sign(stick)*Math.pow(Math.abs(stick),1.35);
    const sliding=speed>6?clamp(-Math.atan2(s.lateral,Math.abs(along)+1),-.5,.5):0;
    // A little automatic counter-steer makes slides catchable without removing them.
    const assist=(s.handbrake?.35:.55)*(-sliding)*smoothstep(.05,.22,Math.abs(sliding))*(along>0?1:0);
    const target=clamp(curve*limit+assist,-spec.maxSteer,spec.maxSteer);
    const rate=(Math.abs(target)<Math.abs(s.steer) || target*s.steer<0?5.2:2.9)*(1-.45*smoothstep(8,40,speed))*Math.max(.25,limit/spec.maxSteer+.18);
    s.steer=approach(s.steer,target,rate*dt);
    return throttle;
  }

  function wheelContact(i,ground,moving) {
    const w=s.wheels[i],c=spec.wheels[i],a=axes,R=spec.radius;
    const ax=s.x+a[0]*c.x+a[3]*attach+a[6]*c.z,ay=s.y+a[1]*c.x+a[4]*attach+a[7]*c.z,az=s.z+a[2]*c.x+a[5]*attach+a[8]*c.z;
    const hx=ax-a[3]*w.len,hy=ay-a[4]*w.len,hz=az-a[5]*w.len;
    // Wheel heading on the ground plane, for samples ahead of and behind the hub.
    const cs=Math.cos(w.steer),sn=Math.sin(w.steer);
    let dx=a[6]*cs+a[0]*sn,dz=a[8]*cs+a[2]*sn;
    const dl=Math.hypot(dx,dz) || 1;dx/=dl;dz/=dl;
    // Look from where the hub was as well: a hard landing must not sink through a deck between steps.
    let hint=hy;
    if (w.hub>hint) hint=Math.min(w.hub,hy+1.2);
    if (w.contact && w.groundY+R*.3>hint) hint=Math.min(w.groundY+R*.3,hy+1.2);
    w.hub=hy;
    let top=-Infinity,at=0,hit=null,centre=null;
    const n=moving?RIM.length:2;
    for (let k=0;k<n;k++) for (let side=k?-1:1;side<=1;side+=2) {
      const o=RIM[k]*R*side,g=ground(hx+dx*o,hz+dz*o,hint);
      if (!g) continue;
      if (k===0) centre=g;
      const rise=g.y-R+Math.sqrt(R*R-o*o);
      // Anything taller than the hub is a wall, not a step: the body handles it.
      if (g.y>hy+R*.55 && k>0) continue;
      if (rise>top+1e-4) {top=rise;at=o;hit=g;}
    }
    if (!hit) {
      if (!w.known || hy-w.groundY>1.5) {w.contact=false;return null;}
      top=w.groundY;at=0;hit=w.last;
    }
    if (!w.known) {w.groundY=top;w.known=true;}
    w.last=w.last ?? {};
    Object.assign(w.last,hit);
    w.groundY=top;
    const base=centre ?? hit;
    let nx=base.nx,ny=base.ny,nz=base.nz;
    if (at!==0) {
      const tilt=clamp(at/R,-.8,.8);
      nx-=dx*tilt;nz-=dz*tilt;
      const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
    }
    w.nx=nx;w.ny=ny;w.nz=nz;w.surface=hit.surface ?? 'ground';
    w.wear=w.surface==='road' && !hit.onDeck?clamp(hit.wear || 0,0,1):0;
    const upY=Math.max(.25,a[4]),len=(ay-(top+R))/upY;
    w.px=hx;w.py=top;w.pz=hz;
    if (a[4]<.25 || len>free) {w.contact=false;w.len=approach(w.len,Math.min(free,len),.05);w.comp=0;return null;}
    return len;
  }

  /** One 1/120 s step. Returns false when the ground under the car is not known. */
  function step(input,ground) {
    const dt=STEP,a=axes;
    updateAxes();
    driver(dt,input);
    const here=ground(s.x,s.z,s.y+.3);
    if (!here) return false;
    if (s.y<here.y-.95) {s.y=here.y+spec.cg;s.vy=Math.max(0,s.vy);s.recovered++;for (const w of s.wheels) w.hub=NaN;} // never left under the world
    f[0]=0;f[1]=-spec.mass*G;f[2]=0;t[0]=t[1]=t[2]=0;
    const fwd=s.forward=s.vx*a[6]+s.vy*a[7]+s.vz*a[8];
    s.lateral=s.vx*a[0]+s.vy*a[1]+s.vz*a[2];
    s.speed=Math.hypot(s.vx,s.vy,s.vz);
    const moving=s.speed>.4;
    // Suspension.
    let grounded=0,sunk=0,snx=0,sny=1,snz=0;
    const lens=[0,0,0,0];
    for (let i=0;i<4;i++) {
      const w=s.wheels[i];
      w.steer=spec.wheels[i].front?s.steer:0;
      const len=wheelContact(i,ground,moving);
      if (len===null) {w.load=0;lens[i]=NaN;continue;}
      const before=w.contact?w.len:Math.min(free,w.len);
      const least=staticLen-spec.travel-.12;
      if (least-len>sunk) {sunk=least-len;snx=w.nx;sny=w.ny;snz=w.nz;}
      lens[i]=clamp(len,least,free);
      w.rate=clamp((before-lens[i])/dt,-4,4);
      if (!w.contact && s.airTime>.12) s.landed=Math.max(s.landed,-s.vy);
      w.len=lens[i];w.contact=true;
      w.comp=free-w.len;
      grounded++;
    }
    for (let i=0;i<4;i++) {
      const w=s.wheels[i];
      if (!w.contact) continue;
      const mate=s.wheels[i^1],roll=mate.contact?w.comp-mate.comp:w.comp*.5;
      // The rubber at the end of the travel takes a blow and keeps most of it: it does not throw the car back up.
      const over=Math.max(0,staticLen-spec.travel-w.len);
      w.load=clamp(spec.spring*w.comp+w.rate*(w.rate>0?spec.bump:spec.rebound)+spec.antiRoll*roll+spec.stop*over*(w.rate>0?1:.18),0,spec.maxLoad);
    }
    const wasAir=s.airTime>0;
    s.airTime=grounded?0:s.airTime+dt;
    if (!wasAir && grounded===0) s.landed=0;
    // Drive.
    let spinSlip=0;
    for (let i=2;i<4;i++) spinSlip=Math.max(spinSlip,s.wheels[i].spinExcess ?? 0);
    const engine=gearbox.step(dt,fwd,s.throttle,s.reverse,spinSlip);
    s.rpm=gearbox.state.rpm;s.gear=s.reverse?-1:gearbox.state.gear;
    let drive=engine;
    if (s.reverse && fwd<-11) drive=0;
    if (s.boosting) drive+=spec.nitro*(1-smoothstep(54,72,fwd));
    s.rearGrip=damp(s.rearGrip,s.handbrake && s.speed>3?.5:1,s.handbrake?14:1.9,dt);
    for (let i=0;i<4;i++) {
      const w=s.wheels[i],c=spec.wheels[i];
      w.slide=0;
      if (!w.contact || w.load<=0) {
        w.spinExcess=damp(w.spinExcess ?? 0,drive>0 && !s.brake?6*s.throttle:0,4,dt);
        continue;
      }
      const surf=surfaceOf(w.surface),load=w.load;
      let mu=spec.grip*gripOf(w.surface,w.wear)*(c.front?1:s.rearGrip*1.06)*(1-.04*clamp(load/4000-1,-1,2));
      const rx=w.px-s.x,ry=w.py-s.y,rz=w.pz-s.z;
      // Tyre axes on the contact plane.
      const cs=Math.cos(w.steer),sn=Math.sin(w.steer);
      let dx=a[6]*cs+a[0]*sn,dy=a[7]*cs+a[1]*sn,dz=a[8]*cs+a[2]*sn;
      // The road, not the curb face, carries the tyre's grip direction.
      const nn=dx*w.nx+dy*w.ny+dz*w.nz;
      dx-=w.nx*nn;dy-=w.ny*nn;dz-=w.nz*nn;
      const dl=Math.hypot(dx,dy,dz) || 1;dx/=dl;dy/=dl;dz/=dl;
      const lx=w.ny*dz-w.nz*dy,ly=w.nz*dx-w.nx*dz,lz=w.nx*dy-w.ny*dx; // left
      const cvx=s.vx+s.wy*rz-s.wz*ry,cvy=s.vy+s.wz*rx-s.wx*rz,cvz=s.vz+s.wx*ry-s.wy*rx;
      const vl=cvx*dx+cvy*dy+cvz*dz,vt=cvx*lx+cvy*ly+cvz*lz,v=Math.hypot(vl,vt);
      const cap=mu*load,share=c.front?spec.frontDrive/2:(1-spec.frontDrive)/2;
      const hold=spec.mass*.25/dt*.32; // force that would stop this corner's share of mass in about three steps
      let fl=0,ft=0;
      const locked=s.handbrake && !c.front;
      if (locked) {
        const k=Math.min(cap*.8,v*hold)/Math.max(v,1e-4);
        fl=-vl*k;ft=-vt*k;
        w.slide=smoothstep(1.2,5,v);w.spinExcess=-vl;
      } else {
        // Rolling resistance and the brakes oppose rolling; the engine pushes.
        const roll=(.011*G+surf.drag*Math.min(12,Math.abs(vl)))*load/G;
        const want=drive*share,brakeForce=s.brake*spec.brake*spec.mass*G*(c.front?.31:.19);
        let resist=Math.min(roll+brakeForce+(Math.abs(s.throttle)<.02?load*.03:0),Math.abs(vl)*hold);
        fl=want-Math.sign(vl)*resist;
        const limit=cap*1.05;
        let spinning=0;
        if (Math.abs(fl)>limit) {
          spinning=(Math.abs(fl)-limit)/limit;
          fl=Math.sign(fl)*limit*(1-.08*Math.min(1,spinning));
        }
        const driven=want!==0 && spinning>0;
        w.spinExcess=damp(w.spinExcess ?? 0,driven?Math.sign(want)*Math.min(9,spinning*9):0,10,dt);
        const angle=Math.atan2(-vt,Math.abs(vl)+.7);
        const left=Math.sqrt(Math.max(.16,1-(fl/limit)**2*.8));
        ft=cap*slipCurve(angle)*left;
        const stop=-vt*hold;
        if (Math.abs(ft)>Math.abs(stop)) ft=stop;
        const slip=smoothstep(.16,.4,Math.abs(angle))*smoothstep(3,8,v);
        w.slide=Math.max(slip,driven?smoothstep(.12,.9,spinning)*.85:0,s.brake>.85?smoothstep(24,36,Math.abs(vl))*.7:0)*smoothstep(400*K,1800*K,load);
      }
      // Spring along the contact normal, tyre force applied above the road so corners roll the body without tipping it.
      force(w.nx*load,w.ny*load,w.nz*load,rx,ry,rz);
      const raise=spec.cg*.12;
      const tx=dx*fl+lx*ft,ty=dy*fl+ly*ft,tz=dz*fl+lz*ft;
      force(tx,ty,tz,rx+a[3]*raise,ry+a[4]*raise,rz+a[5]*raise);
      const rough=surf.rough+.09*w.wear;
      if (rough) { // uneven ground shakes the strut; seeded by position so it repeats exactly
        const bump=Math.sin(w.px*5.1+w.pz*3.7)*Math.sin(w.pz*6.3-w.px*2.2)*rough*Math.min(1,Math.abs(vl)/7)*1100*K;
        force(0,bump,0,rx,ry,rz);
      }
    }
    // Air and aids.
    const q=spec.drag*s.speed;
    f[0]-=s.vx*q;f[1]-=s.vy*q*.6;f[2]-=s.vz*q;
    if (grounded>1) {const d=spec.downforce*fwd*fwd;f[0]-=a[3]*d;f[1]-=a[4]*d;f[2]-=a[5]*d;}
    const bx=s.wx*a[0]+s.wy*a[1]+s.wz*a[2],by=s.wx*a[3]+s.wy*a[4]+s.wz*a[5],bz=s.wx*a[6]+s.wy*a[7]+s.wz*a[8];
    const yawDamp=(grounded?900+120*s.speed:350)*(s.handbrake?.35:1)*spec.inertia[1]/2650;
    const air=spec.inertia[1]/2650;
    let ty=-by*yawDamp,tx=-bx*(grounded?0:700*air),tz=-bz*(grounded?0:500*air);
    if (!grounded && s.airTime>.1) { // settle toward level in flight
      tx+=(a[7]*2600-bx*1400)*air;tz-=(a[1]*1500+bz*500)*air;
    }
    t[0]+=a[0]*tx+a[3]*ty+a[6]*tz;t[1]+=a[1]*tx+a[4]*ty+a[7]*tz;t[2]+=a[2]*tx+a[5]*ty+a[8]*tz;
    bodyContact(ground,grounded);
    // Integrate.
    const m=1/spec.mass;
    s.accel[0]=f[0]*m;s.accel[1]=f[1]*m;s.accel[2]=f[2]*m;
    s.vx+=f[0]*m*dt;s.vy+=f[1]*m*dt;s.vz+=f[2]*m*dt;
    spin(t[0]*dt,t[1]*dt,t[2]*dt);
    const wl=Math.hypot(s.wx,s.wy,s.wz);
    if (wl>7) {s.wx*=7/wl;s.wy*=7/wl;s.wz*=7/wl;}
    // Static friction: a stopped, braked car stays put, also on a hill.
    if (grounded>2 && s.speed<.16 && s.throttle<.02 && s.brake>.1 && wl<.15) {s.vx=0;s.vz=0;s.wy=0;}
    // Bottomed out: the ground stops the body, whatever the speed of the fall.
    if (sunk>0) {
      const vn=s.vx*snx+s.vy*sny+s.vz*snz;
      if (vn<0) {const j=vn*Math.min(1,.35+sunk*2);s.vx-=j*snx;s.vy-=j*sny;s.vz-=j*snz;}
      s.y+=Math.min(sunk*.7,.3);
    }
    if (s.vy<-58) s.vy=-58;
    s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
    const ha=wl*dt/2;
    if (wl>1e-7) {const k=Math.sin(ha)/wl;mul(s.wx*k,s.wy*k,s.wz*k,Math.cos(ha));}
    updateAxes();
    s.grounded=grounded;s.upY=a[4];
    for (const w of s.wheels) {
      const vl=s.forward;
      w.spin=(vl+(w.spinExcess ?? 0))/spec.radius;
      w.angle=(w.angle+w.spin*dt)%(Math.PI*2);
    }
    recover(dt,grounded,here);
    return true;
  }

  /** Bumpers, sills and roof against the ground. */
  function bodyContact(ground,grounded) {
    const a=axes,[hx,hy,hz]=spec.half,flat=grounded>=3 && a[4]>.9;
    for (let i=0;i<8;i++) {
      const top=i>=4;
      if (flat && top) break;
      const ox=(i&1?1:-1)*hx*(top?.7:.92),oz=spec.zc+(i&2?1:-1)*hz*(top?.45:1),oy=top?spec.top:spec.bottom;
      const rx=a[0]*ox+a[3]*oy+a[6]*oz,ry=a[1]*ox+a[4]*oy+a[7]*oz,rz=a[2]*ox+a[5]*oy+a[8]*oz;
      const px=s.x+rx,py=s.y+ry,pz=s.z+rz,g=ground(px,pz,py+.5);
      if (!g) continue;
      const depth=g.y-py;
      if (depth<=0 || depth>1.2) continue;
      const vx=s.vx+s.wy*rz-s.wz*ry,vy=s.vy+s.wz*rx-s.wx*rz,vz=s.vz+s.wx*ry-s.wy*rx,vn=vx*g.nx+vy*g.ny+vz*g.nz;
      const n=clamp(depth*70000*K-vn*5200*K,0,45000*K),tx=vx-vn*g.nx,ty=vy-vn*g.ny,tz=vz-vn*g.nz,vt=Math.hypot(tx,ty,tz);
      const fr=Math.min(n*.42,vt*spec.mass*.25/STEP*.2)/Math.max(vt,1e-4);
      force(g.nx*n-tx*fr,g.ny*n-ty*fr,g.nz*n-tz*fr,rx,ry,rz);
      s.scrape=Math.max(s.scrape ?? 0,vt*Math.min(1,n/(6000*K)));
      s.scrapeX=px;s.scrapeY=g.y;s.scrapeZ=pz;
    }
  }

  /** A car on its side or roof rights itself after a moment at rest. */
  function recover(dt,grounded,here) {
    const a=axes;
    if (a[4]>.35) {s.flipped=Math.max(0,s.flipped-dt*2);return;}
    if (s.speed<3) s.flipped+=dt;
    if (s.flipped>1.1) {
      const yaw=heading(),x=s.x,z=s.z;
      s.flipped=0;
      Object.assign(s,{vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,qx:0,qz:0,qy:Math.sin(yaw/2),qw:Math.cos(yaw/2)});
      s.y=here.y+spec.cg+.45;s.x=x;s.z=z;s.righted=true;
      updateAxes();
    }
  }

  return {state:s,spec,axes,step,place,impulse,heading,updateAxes,staticLen,free,attach,gearbox};
}
