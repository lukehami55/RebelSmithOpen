// Camera rigs for every mode, with collision, speed response and smooth hand-over
// between modes. `look` (yaw, pitch) is the player's; the car's follow yaw is springy.
import * as THREE from 'three';
import {clamp,damp,dampAngle,lerp,smoothstep,wrap} from './core/math.js';
import {segmentHit,groundHit} from './physics/shapes.js';

const DRIVE_VIEWS=['chase','hood','cockpit'];
const normal={nx:0,ny:0,nz:0};

/** How far along a -> b the camera may go (0..1). Buildings, decks and ground block; trunks and posts do not. */
export function clearFraction(world,a,b,radius=.3,minimum=.06) {
  const length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z) || 1;
  if (world.raycast && world.solids.indexed(a.x,a.z)) {
    const h=world.raycast(a.x,a.y,a.z,(b.x-a.x)/length,(b.y-a.y)/length,(b.z-a.z)/length,length+radius,{posts:false,sheer:false});
    return h?Math.max(minimum,Math.min(1,(h.t-radius)/length)):1;
  }
  let t=1;
  for (const c of world.colliders((a.x+b.x)/2,(a.z+b.z)/2,length/2+1) ?? []) {
    if (c.gone || c.open || c.type!=='prism' || c.kind==='fence') continue;
    const h=segmentHit(c,a.x,a.y,a.z,b.x,b.y,b.z,t,normal);
    if (h>=0) t=Math.min(t,h);
  }
  const g=groundHit((x,z,y)=>world.groundAt(x,z,y),a.x,a.y,a.z,b.x,b.y-radius,b.z,t,1.2);
  if (g>=0) t=Math.min(t,g);
  return t<1?Math.max(minimum,t-radius/length):1;
}

/** Where a + t*(dx,dy,dz) enters the box (0..1), or 1 when it misses. */
function boxFraction(x,y,z,dx,dy,dz,x0,x1,y0,y1,z0,z1) {
  const ix=1/(dx || 1e-10),iy=1/(dy || 1e-10),iz=1/(dz || 1e-10);
  const ax=(x0-x)*ix,bx=(x1-x)*ix,ay=(y0-y)*iy,by=(y1-y)*iy,az=(z0-z)*iz,bz=(z1-z)*iz;
  const enter=Math.max(Math.min(ax,bx),Math.min(ay,by),Math.min(az,bz),0);
  return enter<1 && enter<=Math.min(Math.max(ax,bx),Math.max(ay,by),Math.max(az,bz))?enter:1;
}

// Clip the boom against a traffic body's oriented bounds, expanded by the lens radius.
// Fleet origins are between axles, sometimes several metres from the box centre.
export function trafficFraction(a,b,bodies,radius) {
  let free=1;
  if (!bodies) return free;
  for (const o of bodies) {
    if (o.fleet?.hidden || !o.width || !o.length) continue;
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw),dx=a.x-o.x,dz=a.z-o.z,vx=b.x-a.x,vz=b.z-a.z,w=o.width/2+radius;
    free=Math.min(free,boxFraction(c*dx-s*dz,a.y-o.y,s*dx+c*dz,c*vx-s*vz,b.y-a.y,s*vx+c*vz,
      -w,w,-radius,(o.spec?.tall ?? o.height ?? 1.6)+radius,(o.spec?.end ?? -o.length/2)-radius,(o.spec?.front ?? o.length/2)+radius));
  }
  return free;
}

// On foot and behind the drone. `wall` is what stands in the way now and stands still: it stops the lens at once, as a building
// does; `now` is the same for what moves. `soon` is what will be in the way within AHEAD seconds as things move past each other (vx, vz: the player's own way):
// the lens is to be out of its way before it comes, or every car that passes behind someone at the kerb would yank it in.
// Someone may lean against a body, nearer to it than the lens is wide: then that is the gap to keep, not a reason to pull the lens
// into their head. A body they are inside of (its box is not its shape: a bonnet, a pickup's bed) does not count.
const AHEAD=.9,STILL=.5,way={wall:1,now:1,soon:1,passing:false};
export function besideFraction(a,b,bodies,lens,vx=0,vz=0) {
  way.wall=way.now=way.soon=1;way.passing=false;
  if (!bodies) return way;
  for (const o of bodies) {
    if (o.fleet?.hidden || !o.width || !o.length) continue;
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw),ax=a.x-o.x,az=a.z-o.z,bx=b.x-a.x,bz=b.z-a.z;
    const x=c*ax-s*az,y=a.y-o.y,z=s*ax+c*az,dx=c*bx-s*bz,dy=b.y-a.y,dz=s*bx+c*bz;
    const w=o.width/2,tall=o.spec?.tall ?? o.height ?? 1.6,end=o.spec?.end ?? -o.length/2,front=o.spec?.front ?? o.length/2;
    const gap=Math.max(Math.abs(x)-w,end-z,z-front,-y,y-tall)-.005;
    if (gap<=0) continue;
    const r=Math.min(lens,gap),moves=(o.vx || 0)**2+(o.vz || 0)**2>STILL*STILL;
    const at=boxFraction(x,y,z,dx,dy,dz,-w-r,w+r,-r,tall+r,end-r,front+r);
    if (moves) way.now=Math.min(way.now,at);else way.wall=Math.min(way.wall,at);
    const rx=((o.vx || 0)-vx)*AHEAD,rz=((o.vz || 0)-vz)*AHEAD,mx=c*rx-s*rz,mz=s*rx+c*rz;
    const f=boxFraction(x,y,z,dx,dy,dz,Math.min(0,mx)-w-r,Math.max(0,mx)+w+r,-r,tall+r,Math.min(0,mz)+end-r,Math.max(0,mz)+front+r);
    if (f<way.soon) {way.soon=f;way.passing=moves;}
  }
  return way;
}

// A narrow trunk can fit between every corner ray. Intersect the lens
// centre's path with the inflated cylinder and its height interval once.
function postFraction(world,a,b,radius,free) {
  if (!world.colliders) return free;
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len2=dx*dx+dz*dz;
  const list=world.colliders((a.x+b.x)/2,(a.z+b.z)/2,Math.sqrt(len2)/2+radius);
  for (const c of list ?? []) {
    if (c.type!=='cylinder' || c.gone || c.open || c.kind==='car') continue;
    const x=a.x-c.x,z=a.z-c.z,r=c.r+radius,dist=x*x+z*z-r*r;
    let lo=0,hi=free;
    if (len2>1e-10) {
      const dot=x*dx+z*dz,d=dot*dot-len2*dist;
      if (d<0) continue;
      const root=Math.sqrt(d);
      lo=Math.max(lo,(-dot-root)/len2);hi=Math.min(hi,(-dot+root)/len2);
    } else if (dist>0) continue;
    const y0=c.y0-radius-a.y,y1=c.y1+radius-a.y;
    if (Math.abs(dy)>1e-8) {
      lo=Math.max(lo,(dy>0?y0:y1)/dy);hi=Math.min(hi,(dy>0?y1:y0)/dy);
    } else if (y0>0 || y1<0) continue;
    if (lo<=hi) free=lo;
  }
  return free;
}

// Sample the swept near plane as well as the sight line. Keep the cheap shared
// line test for traffic visibility, the simulator and the other camera rigs.
const probeA=new THREE.Vector3(),probeB=new THREE.Vector3(),offset=new THREE.Vector3();
export function chaseFraction(world,a,b,bodies,radius=.32) {
  let free=Math.min(clearFraction(world,a,b,radius,0),trafficFraction(a,b,bodies,radius));
  free=postFraction(world,a,b,radius,free);
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz) || 1;
  for (let i=0;i<4 && free>.01;i++) {
    const side=(i&1?1:-1)*radius*.88/len;
    offset.set(dz*side,(i&2?1:-1)*radius*.58,-dx*side);
    free=Math.min(free,clearFraction(world,probeA.copy(a).add(offset),probeB.copy(b).add(offset),radius,0));
  }
  return free;
}

export function createCameraRig(camera,world) {
  const look={yaw:0,pitch:.18,orbit:0};
  let orbitHold=0,lookingBack=false,flyReach=null,cabinZoom=0,followBlend=false;
  const lastDrive=new THREE.Vector3();
  const pos=new THREE.Vector3(),quat=new THREE.Quaternion(),from=new THREE.Vector3(),fromQ=new THREE.Quaternion(),target=new THREE.Vector3(),pivot=new THREE.Vector3(),want=new THREE.Vector3(),m=new THREE.Matrix4(),up=new THREE.Vector3(0,1,0),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),carQ=new THREE.Quaternion();
  const waves=[];
  let mode='drive',driveView='chase',walkView='third',followYaw=0,boom=1,zoom=1,fov=60,fromFov=60,blend=1,blendTime=.8,droneZoom=1,aim=0,shakeT=0,bob=0,swimK=0,baseFov=60,ySmooth=null,close=false,recoil=0,shaking=1,lastAccel=0,dist=6,kick=0,flip=new THREE.Quaternion().setFromAxisAngle(up,Math.PI);

  function startBlend(time=.8) {
    followBlend=false;
    from.copy(camera.position);fromQ.copy(camera.quaternion);fromFov=camera.fov;blend=0;blendTime=time;ySmooth=null;
  }
  function setMode(next,{yaw=null,time=.8}={}) {
    if (next!==mode) startBlend(time);
    orbitHold=0;lookingBack=false;
    mode=next;
    if (yaw!==null) {look.yaw=yaw;followYaw=yaw;look.orbit=0;}
    look.pitch=next==='drive'?(driveView==='chase'?.2:0):next==='fly'?.28:.06;
  }
  function toggleView() {
    if (mode==='fly') return;
    startBlend(.35);
    followBlend=mode==='drive';
    if (mode==='drive') {driveView=DRIVE_VIEWS[(DRIVE_VIEWS.indexOf(driveView)+1)%3];look.orbit=0;look.pitch=driveView==='chase'?.2:0;}
    else {walkView=walkView==='third'?'first':'third';}
  }
  /** Apply look input in radians. */
  function turn(dx,dy) {
    if (mode==='drive') {
      const first=driveView!=='chase';
      if (!first && (dx || dy)) orbitHold=1.25;
      look.orbit=first?clamp(look.orbit-dx,-2.4,2.4):wrap(look.orbit-dx);
      look.pitch=clamp(look.pitch+dy,first?-.5:-.12,first?.6:1.25);
    } else {
      look.yaw=wrap(look.yaw-dx);
      look.pitch=clamp(look.pitch+dy,mode==='fly'?-.6:-1.35,mode==='fly'?1.5:1.35);
    }
  }
  const orient=(yaw,pitch,roll=0)=>quat.setFromEuler(e.set(-pitch,yaw+Math.PI,roll,'YXZ'));

  function chase(dt,car) {
    const s=car.view,speed=s.speed;
    const head=car.heading(),moving=smoothstep(3,12,speed)*(s.forward>0?1:0);
    // Follow where the car is going more than where it points, so drifts read well.
    const travel=Math.atan2(s.vx,s.vz),slip=clamp(wrap(travel-head),-.9,.9)*moving*.55;
    followYaw=dampAngle(followYaw,head+slip,lerp(3.4,6.2,smoothstep(0,25,speed)),dt);
    if (!lookingBack) {
      orbitHold=Math.max(0,orbitHold-dt);
      if (!orbitHold) {
        look.orbit=damp(look.orbit,0,4,dt);
        look.pitch=damp(look.pitch,.2,4,dt);
      }
    }
    const yaw=lookingBack?head+Math.PI:followYaw+look.orbit;
    const acc=clamp((s.accel[0]*Math.sin(head)+s.accel[2]*Math.cos(head)),-14,14);
    lastAccel=damp(lastAccel,acc,4,dt);
    const big=(car.spec?.length ?? 4.5)/4.5;
    dist=damp(dist,(5.9*Math.pow(big,.9)+1.0*smoothstep(8,50,speed)+lastAccel*.035)*zoom,5,dt);
    ySmooth=ySmooth===null?s.y:damp(ySmooth,s.y,s.airTime>.1?5:11,dt);
    ySmooth=clamp(ySmooth,s.y-.45,s.y+.45);
    const tall=Math.max(0,(car.spec?.height ?? 1.4)-1.5);
    const height=Math.max(1+tall*.55,(car.spec?.height ?? 1.4)-(car.spec?.cg ?? .52)+.16);
    pivot.set(s.x,Math.max(ySmooth+height,s.y+height-.08),s.z);
    const p=lookingBack?.2:look.pitch,cp=Math.cos(p);
    want.set(pivot.x-Math.sin(yaw)*cp*dist,pivot.y+Math.sin(p)*dist+.12,pivot.z-Math.cos(yaw)*cp*dist);
    const free=chaseFraction(world,pivot,want,car.cameraBodies,clamp(camera.near*Math.hypot(camera.aspect,1)*Math.tan(fov*Math.PI/360),.29,.48));
    // Clear obstacles immediately. Limit outward speed in metres per
    // second too, so a bus or a zoomed-out boom cannot spring back a metre.
    boom=free<boom?free:Math.min(boom+10*dt/dist,damp(boom,free,2.6,dt));
    pos.lerpVectors(pivot,want,boom);
    const tight=1-smoothstep(.2,.62,boom);
    target.set(s.x+Math.sin(head)*.5+Math.sin(yaw)*tight,lerp(ySmooth+.72+tall*.4,pivot.y-.08,tight),s.z+Math.cos(head)*.5+Math.cos(yaw)*tight);
    m.lookAt(pos,target,up);
    quat.setFromRotationMatrix(m);
    fov=damp(fov,baseFov-2+13*smoothstep(8,62,speed),3,dt);
  }
  // A head on a neck: it is left behind when the car pulls, thrown on when it brakes, swings out of turns and nods over
  // bumps, a couple of centimetres at most, and looks a little into a turn.
  const head={x:0,y:0,z:0,vx:0,vy:0,vz:0,turn:0};
  function sway(dt,s,steer) {
    const a=s.accel ?? [0,0,0];
    carQ.set(-s.qx,-s.qy,-s.qz,s.qw);
    want.set(a[0],a[1],a[2]).applyQuaternion(carQ);
    let left=Math.min(dt,.1);
    while (left>1e-6) {
      const h=Math.min(left,1/90);left-=h;
      for (const [k,v,pull,most] of [['x','vx',-want.x,.03],['y','vy',-want.y*.6,.016],['z','vz',-want.z,.034]]) {
        head[v]+=(clamp(pull,-14,14)*.42-150*head[k]-15*head[v])*h;head[k]+=head[v]*h;
        if (Math.abs(head[k])>most) {head[k]=Math.sign(head[k])*most;head[v]=0;}
      }
    }
    head.turn=damp(head.turn,clamp(steer,-.5,.5)*.16*smoothstep(1,8,s.speed),4,dt);
  }
  function inCar(dt,car,glance) {
    const s=car.view,cock=driveView==='cockpit',seat=car.model.cockpit ?? car.model.eye;
    const hood=car.model.hood,point=cock?seat:hood;
    if (cock) sway(dt,s,s.steer ?? 0);
    carQ.set(s.qx,s.qy,s.qz,s.qw);
    pos.set(point?.x ?? 0,point?.y ?? .44,point?.z ?? 1.22);
    if (cock) {pos.x+=head.x*shaking;pos.y+=head.y*shaking;pos.z+=head.z*shaking;}
    pos.applyQuaternion(carQ).add(s);
    // Hold for a view down the chosen flank, even on solid-sided vans.
    // A cut avoids panning through pillars. Keep the player's look intact
    // and use the existing render pass, including actual moving traffic.
    const side=Math.sign(glance || 0);
    if (side) {
      want.set(side*((car.spec?.width ?? 2)/2+.23),seat.y+.075,seat.z).applyQuaternion(carQ).add(s);
      pos.lerp(want,chaseFraction(world,pos,want,car.cameraBodies,.23));
    }
    carQ.multiply(flip);
    if (side) q.setFromEuler(e.set(-.14,side*2.70,0,'YXZ'));
    else q.setFromEuler(e.set(-look.pitch-(cock?.035-head.z*.35*shaking:.06),look.orbit+(cock?head.turn*shaking:0),cock?-head.x*.5*shaking:0,'YXZ'));
    quat.copy(carQ).multiply(q);
    followYaw=car.heading();
    const narrow=1-smoothstep(.55,1.3,camera.aspect);
    fov=damp(fov,clamp(baseFov+cabinZoom+(cock?10:6)+narrow*(cock?12:6)+7*smoothstep(10,62,s.speed),54,96),4,dt);
  }
  // On foot and in the air vehicles keep the lens out as walls do: inside one there is nothing but the edges of its pillars and
  // trim, since a body is only drawn from outside. How much of the boom what is passing leaves: in and out without a jerk, and
  // held a while, so that steady traffic does not make it breathe with every car.
  const berth={goal:1,at:1,v:0,hold:0,fresh:true};
  function giveWay(dt,near,least) {
    const free=Math.max(near.soon,least);
    if (free<=berth.goal+.02) {berth.goal=Math.min(free,berth.goal);if (free<1) berth.hold=near.passing?1.7:.4;}
    else if ((berth.hold-=dt)<0) berth.goal=damp(berth.goal,free,2,dt);
    if (berth.fresh) {berth.fresh=false;berth.v=0;return berth.at=berth.goal;}
    // Critically damped: its fastest is the way to go times rate/e a second. Quicker when the player turned into what is already there.
    const rate=berth.goal>=berth.at?3.5:near.now<berth.at?9:6.5,x=berth.at-berth.goal,t=(berth.v+rate*x)*dt,k=Math.exp(-rate*dt);
    berth.v=(berth.v-rate*t)*k;
    return berth.at=Math.min(1,berth.goal+(x+t)*k);
  }
  function walk(dt,walker,bodies) {
    const w=walker.state;
    aim=damp(aim,w.aiming?1:0,14,dt);
    // On a stair the eyes rise evenly with the hips, not riser by riser.
    const y=w.y+(w.lag || 0),wy=(w.grounded && w.ride!=null?clamp(w.ride,y-.3,y+.3):y)-1.16*(w.downed || 0);
    ySmooth=ySmooth===null?wy:damp(ySmooth,wy,14,dt);
    if (Math.abs(ySmooth-wy)>.6) ySmooth=wy;
    const sw=w.swimming && w.swim?w.swim:null;
    swimK=damp(swimK,sw?1:0,5,dt);
    const first=walkView==='first',cy=Math.cos(look.yaw),sy=Math.sin(look.yaw),cp=Math.cos(look.pitch),sp=Math.sin(look.pitch);
    close=first;
    if (!first) {
      // Over the right shoulder (right = -x when facing +z).
      // In the water from a little further back, over the surface until one dives.
      const side=lerp(lerp(.42,.6,aim),.12,swimK),height=lerp(lerp(1.56,1.54,aim),sw?.sub?1.25:1.75,swimK),reach=lerp(lerp(2.9,1.75,aim),3.7,swimK)*zoom;
      pivot.set(w.x,ySmooth+height,w.z);
      want.set(pivot.x-cy*side,pivot.y,pivot.z+sy*side);
      const sideFree=Math.min(clearFraction(world,pivot,want,.2),besideFraction(pivot,want,bodies,.28).wall);
      pivot.lerp(want,sideFree);
      want.set(pivot.x-sy*cp*reach,pivot.y+sp*reach,pivot.z-cy*cp*reach);
      const near=besideFraction(pivot,want,bodies,.27,w.vx,w.vz),free=Math.min(clearFraction(world,pivot,want,.24),near.wall);
      // What passes does not push the view into the head: that is for what stays.
      const room=giveWay(dt,near,Math.min(1,.62/reach));
      boom=free<boom?free:damp(boom,free,5,dt); // in at once, out slowly
      pos.lerpVectors(pivot,want,Math.min(boom,room));
      if (sw && !sw.sub && pos.y<w.waterY+.28) pos.y=w.waterY+.28;
      else if (sw?.sub && pos.y>w.waterY-.18 && sw.under>.5) pos.y=w.waterY-.18;
      close=boom*reach<.55;
      if (close) pos.set(w.x,ySmooth+1.66,w.z);
    } else {
      const speed=Math.hypot(w.vx,w.vz),amp=Math.min(1,speed/4)*(w.grounded?1:0)*(1-aim*.75);
      bob=damp(bob,amp,8,dt);
      // Over the foot that bears, highest as the body passes over it, lowest between two steps (gait.js: the left heel lands at 0).
      const ph=w.phase*Math.PI*2;
      if (sw) pos.set(w.x+sy*.34*sw.prone,Math.max(w.y+lerp(1.6,1.28,sw.prone),sw.sub?-1e9:w.waterY+.14),w.z+cy*.34*sw.prone);
      else pos.set(w.x+sy*.06+cy*Math.sin(ph)*.016*bob,ySmooth+1.665-(.5+.5*Math.cos(2*ph))*.03*bob-(w.landing || 0)*.12,w.z+cy*.06-sy*Math.sin(ph)*.016*bob);
    }
    orient(look.yaw,look.pitch-recoil);
    fov=damp(fov,lerp(first?baseFov+6:baseFov+2,first?44:46,aim)+(w.sprinting?4:0),12,dt);
  }
  function fly(dt,drone,bodies) {
    const d=drone.state;
    const p=look.pitch,cp=Math.cos(p),goal=(4.2+Math.min(2.2,Math.hypot(d.vx,d.vz)*.04))*droneZoom;
    const reach=flyReach=damp(flyReach ?? goal,goal,5,dt);
    pivot.set(d.x,d.y+.25,d.z);
    want.set(d.x-Math.sin(look.yaw)*cp*reach,d.y+.5+Math.sin(p)*reach,d.z-Math.cos(look.yaw)*cp*reach);
    const near=besideFraction(pivot,want,bodies,.3,d.vx,d.vz),free=Math.min(clearFraction(world,pivot,want,.3),near.wall);
    const room=giveWay(dt,near,Math.min(1,.9/reach));
    boom=free<boom?free:damp(boom,free,3,dt);
    pos.lerpVectors(pivot,want,Math.min(boom,room));
    orient(look.yaw,p*.92-.02);
    fov=damp(fov,baseFov+4+9*smoothstep(15,65,Math.hypot(d.vx,d.vy,d.vz)),3,dt);
  }

  /** bodies: the vehicles near the walker or the drone; a driven car brings its own (cameraBodies). */
  function update(dt,{vehicle,walker,drone,input,bodies,shake=0}) {
    for (let i=waves.length-1;i>=0;i--) if ((waves[i][1]-=dt)<=0) {kick=Math.min(1.4,Math.max(kick,waves[i][0]));waves.splice(i,1);}
    shakeT+=dt;
    recoil=damp(recoil,0,9,dt);
    if (mode==='drive') {
      // Carry the outgoing point with the car while changing views. A fixed
      // world point would fall a car length behind in a fraction of a second.
      if (blend<1 && followBlend) from.sub(lastDrive).add(vehicle.view);
      lastDrive.copy(vehicle.view);
      lookingBack=!!input?.lookBack;
      if (driveView==='chase' || lookingBack) chase(dt,vehicle); else inCar(dt,vehicle,input?.glance);
    }
    else if (mode==='walk') walk(dt,walker,bodies);
    else fly(dt,drone,bodies);
    // Never in the ground, however the ray there was stepped.
    const under=world.groundAt(pos.x,pos.z,pos.y+.3);
    if (under && pos.y<under.y+.22 && under.y-pos.y<1.6) pos.y=under.y+.22;
    kick=damp(kick,0,7,dt);
    const k=Math.max(shake,kick)*shaking;
    if (k>.002) {
      const a=k*k;
      pos.x+=Math.sin(shakeT*47)*.11*a;pos.y+=Math.sin(shakeT*61+1)*.1*a;pos.z+=Math.sin(shakeT*53+2)*.11*a;
      quat.multiply(q.setFromEuler(e.set(Math.sin(shakeT*43)*.012*a,Math.sin(shakeT*37)*.012*a,Math.sin(shakeT*51)*.02*a)));
    }
    if (blend<1) {
      blend=Math.min(1,blend+dt/blendTime);
      const t=blend*blend*blend*(blend*(blend*6-15)+10);
      camera.position.lerpVectors(from,pos,t);
      if (mode==='drive') {
        if (driveView!=='chase' && !lookingBack) pivot.copy(pos);
        const free=chaseFraction(world,pivot,camera.position,vehicle.cameraBodies);
        if (free<1) camera.position.lerp(pivot,1-free);
      }
      camera.quaternion.slerpQuaternions(fromQ,quat,t);
      camera.fov=lerp(fromFov,fov,t);
    } else {camera.position.copy(pos);camera.quaternion.copy(quat);camera.fov=fov;}
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  return {
    look,update,setMode,toggleView,turn,
    get mode() {return mode;},
    /** The longest the boom gets on foot or behind the drone, as far as it is zoomed. */
    get reach() {return mode==='fly'?6.4*droneZoom:3.7*zoom;},
    get driveView() {return driveView;},
    get walkView() {return walkView;},
    setView(v) {if (DRIVE_VIEWS.includes(v)) {driveView=v;look.orbit=0;look.pitch=v==='chase'?.2:0;} else if (v==='first' || v==='third') walkView=v;},
    /** Seeing from the walker's eyes, by choice or because the boom is squeezed. */
    get eyes() {return mode==='walk' && blend>.55 && close;},
    get inCar() {return mode==='drive' && driveView!=='chase' && !lookingBack;},
    get aimAmount() {return aim;},
    zoomBy(f) {
      if (mode==='fly') droneZoom=clamp(droneZoom*f,.6,5);
      else if (mode==='drive' && driveView!=='chase') cabinZoom=clamp(cabinZoom+35*Math.log(f),-15,15);
      else if (mode==='drive') zoom=clamp(zoom*f,.7,4);
    },
    recoil(v) {recoil=Math.min(.16,recoil+v);},
    /** wait: seconds until it gets here; the wave of a blast comes with its sound, not with its light. */
    shake(v,wait=0) {if (wait>.02) {if (v>.01 && waves.length<40) waves.push([v,wait]);} else kick=Math.min(1.4,Math.max(kick,v));},
    set fov(v) {baseFov=v;},
    /** How much of every shake is felt, 0 to 1. */
    set shaking(v) {shaking=clamp(v,0,1);},
    snap() {blend=1;ySmooth=null;boom=1;flyReach=null;Object.assign(berth,{goal:1,at:1,hold:0,fresh:true});},
    get blending() {return blend<1;},
  };
}
