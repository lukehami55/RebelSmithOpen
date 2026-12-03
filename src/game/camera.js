// Camera rigs for every mode, with collision, speed response and smooth hand-over
// between modes. `look` (yaw, pitch) is the player's; the car's follow yaw is springy.
import * as THREE from 'three';
import {clamp,damp,dampAngle,lerp,smoothstep,wrap} from './core/math.js';
import {segmentHit,groundHit} from './physics/shapes.js';

const DRIVE_VIEWS=['chase','hood','cockpit'];
const normal={nx:0,ny:0,nz:0};

/** How far along a -> b the camera may go (0..1). Buildings, decks and ground block; trunks and posts do not. */
export function clearFraction(world,a,b,radius=.3) {
  const length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z) || 1;
  if (world.raycast && world.solids.indexed(a.x,a.z)) {
    const h=world.raycast(a.x,a.y,a.z,(b.x-a.x)/length,(b.y-a.y)/length,(b.z-a.z)/length,length+radius,{posts:false,sheer:false});
    return h?Math.max(.06,Math.min(1,(h.t-radius)/length)):1;
  }
  let t=1;
  for (const c of world.colliders((a.x+b.x)/2,(a.z+b.z)/2,length/2+1) ?? []) {
    if (c.type!=='prism' || c.kind==='fence') continue;
    const h=segmentHit(c,a.x,a.y,a.z,b.x,b.y,b.z,t,normal);
    if (h>=0) t=Math.min(t,h);
  }
  const g=groundHit((x,z,y)=>world.groundAt(x,z,y),a.x,a.y,a.z,b.x,b.y-radius,b.z,t,1.2);
  if (g>=0) t=Math.min(t,g);
  return t<1?Math.max(.06,t-radius/length):1;
}

export function createCameraRig(camera,world) {
  const look={yaw:0,pitch:.18,orbit:0};
  const pos=new THREE.Vector3(),quat=new THREE.Quaternion(),from=new THREE.Vector3(),fromQ=new THREE.Quaternion(),target=new THREE.Vector3(),pivot=new THREE.Vector3(),want=new THREE.Vector3(),m=new THREE.Matrix4(),up=new THREE.Vector3(0,1,0),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),carQ=new THREE.Quaternion();
  let mode='drive',driveView='chase',walkView='third',followYaw=0,boom=1,zoom=1,fov=60,fromFov=60,blend=1,blendTime=.8,droneZoom=1,aim=0,shakeT=0,bob=0,swimK=0,baseFov=60,ySmooth=null,close=false,recoil=0,lastAccel=0,dist=6,kick=0,flip=new THREE.Quaternion().setFromAxisAngle(up,Math.PI);

  function startBlend(time=.8) {
    from.copy(camera.position);fromQ.copy(camera.quaternion);fromFov=camera.fov;blend=0;blendTime=time;ySmooth=null;
  }
  function setMode(next,{yaw=null,time=.8}={}) {
    if (next!==mode) startBlend(time);
    mode=next;
    if (yaw!==null) {look.yaw=yaw;followYaw=yaw;look.orbit=0;}
    look.pitch=next==='drive'?.2:next==='fly'?.28:.06;
  }
  function toggleView() {
    if (mode==='fly') return;
    startBlend(.35);
    if (mode==='drive') {driveView=DRIVE_VIEWS[(DRIVE_VIEWS.indexOf(driveView)+1)%3];look.orbit=0;look.pitch=driveView==='chase'?.2:0;}
    else {walkView=walkView==='third'?'first':'third';}
  }
  /** Apply look input in radians. */
  function turn(dx,dy) {
    if (mode==='drive') {
      const first=driveView!=='chase';
      look.orbit=first?clamp(look.orbit-dx,-2.4,2.4):wrap(look.orbit-dx);
      look.pitch=clamp(look.pitch+dy,first?-.5:-.12,first?.6:1.25);
    } else {
      look.yaw=wrap(look.yaw-dx);
      look.pitch=clamp(look.pitch+dy,mode==='fly'?-.6:-1.35,mode==='fly'?1.5:1.35);
    }
  }
  const orient=(yaw,pitch,roll=0)=>quat.setFromEuler(e.set(-pitch,yaw+Math.PI,roll,'YXZ'));

  function chase(dt,car,input) {
    const s=car.view,speed=s.speed;
    const head=car.heading(),moving=smoothstep(3,12,speed)*(s.forward>0?1:0);
    // Follow where the car is going more than where it points, so drifts read well.
    const travel=Math.atan2(s.vx,s.vz),slip=clamp(wrap(travel-head),-.9,.9)*moving*.55;
    followYaw=dampAngle(followYaw,head+slip,lerp(3.4,6.2,smoothstep(0,25,speed)),dt);
    const yaw=followYaw+look.orbit;
    const acc=clamp((s.accel[0]*Math.sin(head)+s.accel[2]*Math.cos(head)),-14,14);
    lastAccel=damp(lastAccel,acc,4,dt);
    const big=(car.spec?.length ?? 4.5)/4.5;
    dist=damp(dist,(5.9*Math.pow(big,.9)+1.0*smoothstep(8,50,speed)+lastAccel*.035)*zoom,5,dt);
    ySmooth=ySmooth===null?s.y:damp(ySmooth,s.y,s.airTime>.1?5:11,dt);
    ySmooth=clamp(ySmooth,s.y-.45,s.y+.45);
    const tall=Math.max(0,(car.spec?.height ?? 1.4)-1.5);
    pivot.set(s.x,ySmooth+1.0+tall*.55,s.z);
    const p=look.pitch,cp=Math.cos(p);
    want.set(pivot.x-Math.sin(yaw)*cp*dist,pivot.y+Math.sin(p)*dist+.12,pivot.z-Math.cos(yaw)*cp*dist);
    const free=clearFraction(world,pivot,want,.32);
    boom=free<boom?free:damp(boom,free,2.6,dt);
    pos.lerpVectors(pivot,want,boom);
    target.set(s.x+Math.sin(head)*.5,ySmooth+.72+tall*.4+.1*(1-boom),s.z+Math.cos(head)*.5);
    m.lookAt(pos,target,up);
    quat.setFromRotationMatrix(m);
    fov=damp(fov,baseFov-2+13*smoothstep(8,62,speed),3,dt);
    void input;
  }
  function inCar(dt,car) {
    const s=car.view,cock=driveView==='cockpit',A=car.car.axes;
    const hood=car.model.hood,x=cock?car.model.eye.x:hood?.x ?? 0,y=cock?car.model.eye.y:hood?.y ?? .44,z=cock?car.model.eye.z:hood?.z ?? 1.22;
    pos.set(s.x+A[0]*x+A[3]*y+A[6]*z,s.y+A[1]*x+A[4]*y+A[7]*z,s.z+A[2]*x+A[5]*y+A[8]*z);
    carQ.set(s.qx,s.qy,s.qz,s.qw).multiply(flip);
    q.setFromEuler(e.set(-look.pitch+(cock?-.02:-.06),look.orbit,0,'YXZ'));
    quat.copy(carQ).multiply(q);
    followYaw=car.heading();
    fov=damp(fov,(cock?baseFov+8:baseFov+6)+8*smoothstep(10,62,s.speed),4,dt);
  }
  function walk(dt,walker) {
    const w=walker.state;
    aim=damp(aim,w.aiming?1:0,14,dt);
    const wy=w.y+(w.lag || 0);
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
      const sideFree=clearFraction(world,pivot,want,.2);
      pivot.lerp(want,sideFree);
      want.set(pivot.x-sy*cp*reach,pivot.y+sp*reach,pivot.z-cy*cp*reach);
      const free=clearFraction(world,pivot,want,.24);
      boom=free<boom?free:damp(boom,free,5,dt); // in at once, out slowly
      pos.lerpVectors(pivot,want,boom);
      if (sw && !sw.sub && pos.y<w.waterY+.28) pos.y=w.waterY+.28;
      else if (sw?.sub && pos.y>w.waterY-.18 && sw.under>.5) pos.y=w.waterY-.18;
      close=boom*reach<.55;
      if (close) pos.set(w.x,ySmooth+1.66,w.z);
    } else {
      const speed=Math.hypot(w.vx,w.vz),amp=Math.min(1,speed/4)*(w.grounded?1:0)*(1-aim*.75);
      bob=damp(bob,amp,8,dt);
      const ph=w.phase*Math.PI*2;
      if (sw) pos.set(w.x+sy*.34*sw.prone,Math.max(w.y+lerp(1.6,1.28,sw.prone),sw.sub?-1e9:w.waterY+.14),w.z+cy*.34*sw.prone);
      else pos.set(w.x+sy*.06-cy*Math.sin(ph)*.018*bob,ySmooth+1.665-Math.abs(Math.cos(ph))*.026*bob-(w.landing || 0)*.12,w.z+cy*.06+sy*Math.sin(ph)*.018*bob);
    }
    orient(look.yaw,look.pitch-recoil);
    fov=damp(fov,lerp(first?baseFov+6:baseFov+2,first?44:46,aim)+(w.sprinting?4:0),12,dt);
  }
  function fly(dt,drone) {
    const d=drone.state;
    const p=look.pitch,cp=Math.cos(p),reach=(4.2+Math.min(2.2,Math.hypot(d.vx,d.vz)*.04))*droneZoom;
    pivot.set(d.x,d.y+.25,d.z);
    want.set(d.x-Math.sin(look.yaw)*cp*reach,d.y+.5+Math.sin(p)*reach,d.z-Math.cos(look.yaw)*cp*reach);
    const free=clearFraction(world,pivot,want,.3);
    boom=free<boom?free:damp(boom,free,3,dt);
    pos.lerpVectors(pivot,want,boom);
    orient(look.yaw,p*.92-.02);
    fov=damp(fov,baseFov+4+9*smoothstep(15,65,Math.hypot(d.vx,d.vy,d.vz)),3,dt);
  }

  function update(dt,{vehicle,walker,drone,input,shake=0}) {
    shakeT+=dt;
    recoil=damp(recoil,0,9,dt);
    if (mode==='drive') {if (driveView==='chase') chase(dt,vehicle,input); else inCar(dt,vehicle);}
    else if (mode==='walk') walk(dt,walker);
    else fly(dt,drone);
    // Never in the ground, however the ray there was stepped.
    const under=world.groundAt(pos.x,pos.z,pos.y+.3);
    if (under && pos.y<under.y+.22 && under.y-pos.y<1.6) pos.y=under.y+.22;
    kick=damp(kick,0,7,dt);
    const k=Math.max(shake,kick);
    if (k>.002) {
      const a=k*k;
      pos.x+=Math.sin(shakeT*47)*.11*a;pos.y+=Math.sin(shakeT*61+1)*.1*a;pos.z+=Math.sin(shakeT*53+2)*.11*a;
      quat.multiply(q.setFromEuler(e.set(Math.sin(shakeT*43)*.012*a,Math.sin(shakeT*37)*.012*a,Math.sin(shakeT*51)*.02*a)));
    }
    if (blend<1) {
      blend=Math.min(1,blend+dt/blendTime);
      const t=blend*blend*blend*(blend*(blend*6-15)+10);
      camera.position.lerpVectors(from,pos,t);
      camera.quaternion.slerpQuaternions(fromQ,quat,t);
      camera.fov=lerp(fromFov,fov,t);
    } else {camera.position.copy(pos);camera.quaternion.copy(quat);camera.fov=fov;}
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  return {
    look,update,setMode,toggleView,turn,
    get mode() {return mode;},
    get driveView() {return driveView;},
    get walkView() {return walkView;},
    setView(v) {if (DRIVE_VIEWS.includes(v)) driveView=v; else if (v==='first' || v==='third') walkView=v;},
    /** Seeing from the walker's eyes, by choice or because the boom is squeezed. */
    get eyes() {return mode==='walk' && blend>.55 && close;},
    get inCar() {return mode==='drive' && driveView!=='chase';},
    get aimAmount() {return aim;},
    zoomBy(f) {if (mode==='fly') droneZoom=clamp(droneZoom*f,.6,5); else if (mode==='drive') zoom=clamp(zoom*f,.7,4);},
    recoil(v) {recoil=Math.min(.16,recoil+v);},
    shake(v) {kick=Math.min(1.4,Math.max(kick,v));},
    set fov(v) {baseFov=v;},
    snap() {blend=1;ySmooth=null;boom=1;},
    get blending() {return blend<1;},
  };
}
