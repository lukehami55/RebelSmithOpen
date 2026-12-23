// Carbine, car rockets and the drone strike: aiming, projectiles, blasts and what they do
// to vehicles, people and the world (through world.damage when it exists).
import * as THREE from 'three';
import {createCarbine,CARBINE,ROCKET,STRIKE,blastFalloff} from './weapon.js';
import {trace} from './trace.js';
import {createBeacon} from './beacon.js';
import {clamp} from '../core/math.js';
import {rng} from '../../core/rng.js';
import {matterOf,meshMatter} from '../../world/matter.js';

const STUFF={wood:'wood',steel:'metal',sheet:'metal',plastic:'plastic',concrete:'concrete',stone:'concrete',brick:'brick',glass:'glass',leaf:'tree',net:'wood',cloth:'wood',rubber:'plastic'};
const IMPACT={building:'building',tree:'tree',vehicle:'vehicle',person:'person',ground:'ground',fence:'wood',bench:'wood'};
/** What a shot sounds and looks like on something. */
export function impactKind(hit) {
  if (hit.kind in IMPACT && hit.kind!=='building') return IMPACT[hit.kind];
  if (hit.material==='bldgOpening') return 'glass';
  // Detached pieces carry their kind directly. Only streamed props have
  // a source packet, and a close hit on debris can select either one.
  if (hit.instance) return STUFF[matterOf(hit.instance.packet?.kind ?? hit.instance.kind ?? hit.kind,hit.collider?.material)] ?? 'metal';
  if (hit.kind==='metal') return 'metal';
  if (hit.mesh && !/^(bldg|concrete|deck)/.test(hit.mesh.material)) return STUFF[meshMatter(hit.mesh.material,hit.collider?.material)] ?? 'metal';
  if (/^(sign|pole|signal|hydrant|lamp|pylon|mailbox|bin|bikerack|post)/.test(hit.kind)) return 'metal';
  if (/^(play|sport|site|yard|dock|boat)/.test(hit.kind)) return hit.collider?.material ?? 'metal';
  return hit.collider?.material ?? 'building';
}

export function createCombat({scene,world,effects,events,camera,cameraRig,targets}) {
  let carbine=createCarbine();
  const R=rng(91),beacon=createBeacon(scene,world,STRIKE.radius);
  const POOL=10,rockets=Array.from({length:POOL},()=>({on:false,p:new THREE.Vector3(),v:new THREE.Vector3(),age:0,kind:'rocket',trail:0,target:null,share:null}));
  const geo=new THREE.CylinderGeometry(.06,.06,.75,10).rotateX(Math.PI/2);
  const nose=new THREE.ConeGeometry(.06,.2,10).rotateX(Math.PI/2).translate(0,0,.475);
  const rocketMesh=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:0x3c4038,roughness:.5,metalness:.4}),POOL),noseMesh=new THREE.InstancedMesh(nose,new THREE.MeshStandardMaterial({color:0x7a1d12,roughness:.5}),POOL);
  for (const m of [rocketMesh,noseMesh]) {m.frustumCulled=false;m.count=0;m.name='rockets';scene.add(m);}
  const dir=new THREE.Vector3(),eye=new THREE.Vector3(),far=new THREE.Vector3(),muzzle=new THREE.Vector3(),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1),one=new THREE.Vector3(1,1,1),tmp=new THREE.Vector3();
  let rocketCool=0,strikeCool=0,side=1,strike=null,hitMark=0,targeting=false,blocked=0;
  const target={x:0,y:0,z:0};
  const scope=()=>({vehicles:targets.vehicles(),people:targets.people()});

  function aimPoint(range) {
    camera.getWorldDirection(dir);
    eye.copy(camera.position);
    far.copy(eye).addScaledVector(dir,range);
  }

  /** Walking: one frame of the carbine. getMuzzle(out) gives the physical muzzle. */
  function updateCarbine(dt,input,walker,getMuzzle,{view}) {
    const s=carbine.state;
    // Cover right in front of the muzzle lowers the rifle.
    blocked=0;
    if (s.drawn) {
      aimPoint(1.1);
      eye.set(walker.x,walker.y+1.5,walker.z);
      far.copy(eye).addScaledVector(dir,1.05);
      const wall=trace(world,eye.x,eye.y,eye.z,far.x,far.y,far.z,{ground:false});
      if (wall) blocked=clamp(1.25-wall.t*1.25+.1,0,1);
    }
    const fired=carbine.update(dt,input,{blocked:blocked>.75,moving:clamp(Math.hypot(walker.vx,walker.vz)/5,0,1),sprinting:!!walker.sprinting && Math.hypot(walker.vx,walker.vz)>4.5});
    if (s.dry) events.emit('dry',{});
    for (const e of s.events) {
      events.emit('weapon',{stage:e,empty:s.empty,x:walker.x,y:walker.y+1.3,z:walker.z});
      if (e==='magOut' && getMuzzle(muzzle)) { // the old magazine falls where the rifle is
        aimPoint(1);
        effects.debris.piece('mag',{x:muzzle.x-dir.x*.5,y:muzzle.y-.16,z:muzzle.z-dir.z*.5,vx:walker.vx-dir.z*.3,vy:-.4,vz:walker.vz+dir.x*.3,size:1,color:[.05,.052,.055],life:40,spin:3,bounce:.18},R);
      }
    }
    if (!fired) return;
    fire(walker,getMuzzle,view);
  }
  function fire(walker,getMuzzle,view) {
    const s=carbine.state;
    aimPoint(CARBINE.range);
    // Spread in a cone around the view direction.
    const a=R()*6.283,k=Math.sqrt(R())*s.spread;
    tmp.set(1,0,0).applyQuaternion(camera.quaternion);
    dir.addScaledVector(tmp,Math.cos(a)*k);
    tmp.set(0,1,0).applyQuaternion(camera.quaternion);
    dir.addScaledVector(tmp,Math.sin(a)*k).normalize();
    // In third person the ray starts level with the shooter, so things behind them are not hit.
    const ahead=view==='third'?Math.max(0,(walker.x-eye.x)*dir.x+(walker.y+1.5-eye.y)*dir.y+(walker.z-eye.z)*dir.z):0;
    eye.addScaledVector(dir,ahead);
    far.copy(eye).addScaledVector(dir,CARBINE.range);
    const o=scope();
    const seen=trace(world,eye.x,eye.y,eye.z,far.x,far.y,far.z,{...o,sheer:false});
    const aim=seen ?? {x:far.x,y:far.y,z:far.z};
    if (!getMuzzle(muzzle)) muzzle.copy(eye).addScaledVector(dir,.6);
    // A clear line from the real muzzle is required too.
    const mx=aim.x-muzzle.x,my=aim.y-muzzle.y,mz=aim.z-muzzle.z,ml=Math.hypot(mx,my,mz) || 1;
    const from=trace(world,muzzle.x,muzzle.y,muzzle.z,aim.x+mx/ml*.05,aim.y+my/ml*.05,aim.z+mz/ml*.05,{...o,sheer:false});
    const hit=from ?? seen;
    effects.muzzle(muzzle.x,muzzle.y,muzzle.z,mx/ml,my/ml,mz/ml,view==='first'?.62:1);
    // The case leaves to the right of the bore, from the port behind the muzzle.
    tmp.set(1,0,0).applyQuaternion(camera.quaternion);
    effects.casing(muzzle.x-mx/ml*.4+tmp.x*.05,muzzle.y-my/ml*.4,muzzle.z-mz/ml*.4+tmp.z*.05,tmp.x,.55,tmp.z,walker.vx,walker.vz);
    const end=hit ?? {x:aim.x,y:aim.y,z:aim.z};
    if (carbine.state.shots%2===0 || !hit) effects.tracer(muzzle.x+mx/ml*1.5,muzzle.y+my/ml*1.5,muzzle.z+mz/ml*1.5,end.x,end.y,end.z);
    if (hit) strikeBullet(hit,mx/ml,my/ml,mz/ml);
    cameraRig.recoil(CARBINE.kick*(s.aiming?.7:1)*(.8+R()*.4));
    cameraRig.turn((R()-.5)*.006,-CARBINE.kick*.32);
    events.emit('shot',{x:muzzle.x,y:muzzle.y,z:muzzle.z,hit,end});
  }
  function strikeBullet(hit,dx,dy,dz) {
    const kind=impactKind(hit);
    effects.impact(kind,hit.x,hit.y,hit.z,hit.nx,hit.ny,hit.nz,hit.surface);
    events.emit('impact',{x:hit.x,y:hit.y,z:hit.z,kind,surface:hit.surface});
    if (hit.vehicle) {targets.damageVehicle(hit.vehicle,CARBINE.power*.5,{x:hit.x,y:hit.y,z:hit.z,dx,dz,force:500});hitMark=.16;}
    if (hit.person) {targets.hitPerson(hit.person,{dx,dz,power:1});hitMark=.16;}
    if (hit.collider || hit.instance || hit.triangle) {
      const broke=world.damage?.({weapon:'bullet',collider:hit.collider,hit,x:hit.x,y:hit.y,z:hit.z,nx:hit.nx,ny:hit.ny,nz:hit.nz,material:hit.material,amount:CARBINE.power,dx,dy,dz});
      if (broke) hitMark=.2;
    }
    if (hit.kind==='ground') world.damage?.({weapon:'bullet',collider:null,x:hit.x,y:hit.y,z:hit.z,amount:CARBINE.power,surface:hit.surface,dx,dy,dz});
  }

  /** Blast everything in a radius once. */
  function blast(x,y,z,spec,weapon,{maxCollapse=Infinity,hit=null}={}) {
    if (world.blast) {world.blast(x,y,z,spec,weapon,hit);hitBodies(x,y,z,spec);return;}
    let collapsed=0;
    const list=(world.colliders(x,z,spec.radius+3) ?? []).map(c=>{
      const bx=c.type==='cylinder'?c.x:c.ring.reduce((s,p)=>s+p[0],0)/c.ring.length,bz=c.type==='cylinder'?c.z:c.ring.reduce((s,p)=>s+p[1],0)/c.ring.length;
      return {c,d:edgeDistance(c,x,y,z),bx,bz};
    }).filter(o=>o.d<spec.radius).sort((a,b)=>a.d-b.d);
    for (const {c,d} of list) {
      let amount=spec.power*blastFalloff(d,spec.radius);
      const building=c.type==='prism' && (c.kind ?? 'building')==='building';
      if (building) {
        const area=Math.abs(ringArea(c.ring));
        amount/=Math.max(1,Math.sqrt(area/350)); // a warehouse outlasts a house
        if (collapsed>=maxCollapse) amount=Math.min(amount,spec.power*.2);
      }
      if (world.damage?.({weapon,collider:c,x,y,z,amount,radius:spec.radius}) && building) collapsed++;
    }
    world.damage?.({weapon,collider:null,x,y,z,amount:spec.power,radius:spec.radius});
    hitBodies(x,y,z,spec);
  }
  /** Vehicles, people, the camera. */
  function hitBodies(x,y,z,spec) {
    const weapon=spec.weapon ?? 'blast';
    for (const v of targets.vehicles()) {
      const dx=v.x-x,dz=v.z-z,d=Math.max(0,Math.hypot(dx,v.y+.6-y,dz)-1.4);
      const k=blastFalloff(d,spec.radius);
      if (k>0) {const l=Math.hypot(dx,dz) || 1;targets.damageVehicle(v,spec.power*k,{x,y,z,dx:dx/l,dz:dz/l,force:5200*k,blast:true});hitMark=.2;}
    }
    for (const p of targets.people()) {
      const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,p.y+.9-y,dz),k=blastFalloff(d,spec.radius*1.1);
      if (k>0) {const l=Math.hypot(dx,dz) || 1;targets.hitPerson(p,{dx:dx/l,dz:dz/l,power:2+k*4});}
    }
    const listener=camera.position.distanceTo(tmp.set(x,y,z));
    cameraRig.shake(clamp(spec.radius*2.4/Math.max(6,listener),0,1.2),listener/343);
    events.emit('explosion',{x,y,z,radius:spec.radius,weapon});
  }

  function launch(kind,x,y,z,vx,vy,vz,extra={}) {
    const r=rockets.find(k=>!k.on) ?? rockets[0];
    Object.assign(r,{on:true,age:0,kind,trail:0,share:null},extra);
    r.p.set(x,y,z);r.v.set(vx,vy,vz);
    return r;
  }
  function fireRocket(vehicle) {
    if (rocketCool>0) return false;
    rocketCool=ROCKET.cooldown;
    side=-side;
    const p=vehicle.point(side*.5,.78,.2),[fx,fy,fz]=vehicle.forward,s=vehicle.state;
    launch('rocket',p.x,p.y,p.z,fx*ROCKET.speed+s.vx*.6,(fy+.012)*ROCKET.speed,fz*ROCKET.speed+s.vz*.6);
    effects.muzzle(p.x,p.y,p.z,fx,fy,fz,2);
    for (let k=0;k<6;k++) effects.exhaust(p.x-fx*.6,p.y,p.z-fz*.6,-fx*6,-fz*6,3);
    vehicle.car.impulse(-fx*420,0,-fz*420,s.x,s.y,s.z);
    events.emit('rocket',{x:p.x,y:p.y,z:p.z});
    return true;
  }
  function toggleTargeting(drone) {
    if (targeting) {targeting=false;events.emit('cancel',{});return;}
    if (strikeCool>0) return;
    targeting=true;
    camera.getWorldDirection(dir);
    const start=drone.state,reach=140;
    const h=trace(world,start.x,start.y,start.z,start.x+dir.x*reach,start.y+Math.min(dir.y,-.05)*reach,start.z+dir.z*reach);
    setTarget(h?h.x:start.x+dir.x*50,h?h.z:start.z+dir.z*50);
    events.emit('target',{});
  }
  function setTarget(x,z) {
    const g=world.groundAt(x,z);
    if (!g) return false;
    target.x=x;target.z=z;target.y=g.y;
    return true;
  }
  function confirm() {
    if (!targeting || strikeCool>0) return false;
    targeting=false;strikeCool=STRIKE.cooldown;
    strike={x:target.x,y:target.y,z:target.z,left:STRIKE.rounds,next:.5,time:0,share:{done:false}};
    events.emit('strike',{x:target.x,y:target.y,z:target.z});
    return true;
  }
  function updateStrike(dt) {
    if (!strike) return;
    strike.time+=dt;strike.next-=dt;
    if (strike.left>0 && strike.next<=0) {
      strike.next=.42;
      const a=strike.left*2.2+R(),off=strike.left===STRIKE.rounds?0:5+R()*4,tx=strike.x+Math.cos(a)*off,tz=strike.z+Math.sin(a)*off,height=230,lean=70;
      const x=tx+Math.cos(a*.7)*lean,z=tz+Math.sin(a*.7)*lean,y=strike.y+height,l=Math.hypot(tx-x,height,tz-z),v=STRIKE.speed*1.4;
      launch('strike',x,y,z,(tx-x)/l*v,-height/l*v,(tz-z)/l*v,{share:strike.share,life:8});
      strike.left--;
    }
    if (strike.left<=0 && !rockets.some(r=>r.on && r.kind==='strike')) strike=null;
  }
  function detonate(r,x,y,z,hit) {
    r.on=false;
    const big=r.kind==='strike';
    effects.explosion(x,y,z,big?9:5,{kind:hit && hit.kind!=='ground' && hit.kind!=='vehicle' && hit.kind!=='person'?'building':'ground',surface:hit?.surface,matter:hit?.collider?.material ?? null,nx:hit?.nx ?? 0,ny:hit?.ny ?? 1,nz:hit?.nz ?? 0});
    events.emit('boom',{x,y,z,big});
    if (big) {
      if (!r.share.done) {r.share.done=true;blast(x,y,z,STRIKE,'strike',{maxCollapse:2,hit});}
      else {blast(x,y,z,{radius:11,power:190},'strike',{hit});}
    } else blast(x,y,z,ROCKET,'rocket',{hit});
  }
  function updateRockets(dt) {
    let n=0;
    for (const r of rockets) {
      if (!r.on) continue;
      r.age+=dt;
      const ax=r.p.x,ay=r.p.y,az=r.p.z;
      if (r.kind==='rocket') r.v.y-=ROCKET.gravity*dt;
      r.p.addScaledVector(r.v,dt);
      const hit=trace(world,ax,ay,az,r.p.x,r.p.y,r.p.z,{vehicles:targets.vehicles(),people:targets.people(),ignore:r.ignore});
      const l=r.v.length(),dx=r.v.x/l,dy=r.v.y/l,dz=r.v.z/l;
      for (let k=0;k<3;k++) effects.rocketTrail(ax+(r.p.x-ax)*k/3,ay+(r.p.y-ay)*k/3,az+(r.p.z-az)*k/3,dx,dy,dz);
      if (hit) {detonate(r,hit.x+hit.nx*.1,hit.y+hit.ny*.1,hit.z+hit.nz*.1,hit);continue;}
      if (r.age>(r.life ?? ROCKET.life)) {if (r.p.y<(world.groundAt(r.p.x,r.p.z)?.y ?? -1e9)+3 || r.age>ROCKET.life) {detonate(r,r.p.x,r.p.y,r.p.z,null);continue;}}
      q.setFromUnitVectors(Z,dir.set(dx,dy,dz));
      m4.compose(r.p,q,r.kind==='strike'?tmp.set(2.2,2.2,2.6):one);
      rocketMesh.setMatrixAt(n,m4);noseMesh.setMatrixAt(n,m4);n++;
    }
    rocketMesh.count=noseMesh.count=n;
    if (n) rocketMesh.instanceMatrix.needsUpdate=noseMesh.instanceMatrix.needsUpdate=true;
  }
  return {
    get carbine() {return carbine;},
    reset() {
      carbine=createCarbine();
      targeting=false;strike=null;
      rocketCool=strikeCool=hitMark=blocked=0;
      for (const r of rockets) r.on=false;
      rocketMesh.count=noseMesh.count=0;
      beacon.reset();
    },
    equip(next) {carbine.holster();carbine=next;},
    target,updateCarbine,fireRocket,toggleTargeting,setTarget,confirm,blast,
    /** A round already on its way (tools, chains). */
    shoot:(kind,x,y,z,vx,vy,vz)=>launch(kind,x,y,z,vx,vy,vz,{life:kind==='strike'?8:undefined,share:kind==='strike'?{done:false}:null}),
    get targeting() {return targeting;},
    cancel() {if (targeting) {targeting=false;events.emit('cancel',{});}},
    moveTarget(dt,x,y,yaw) {
      const v=26*dt,fx=Math.sin(yaw),fz=Math.cos(yaw);
      setTarget(target.x+(fx*y-fz*x)*v,target.z+(fz*y+fx*x)*v);
    },
    update(dt,time) {
      rocketCool=Math.max(0,rocketCool-dt);strikeCool=Math.max(0,strikeCool-dt);hitMark=Math.max(0,hitMark-dt);
      updateStrike(dt);updateRockets(dt);
      beacon.update(dt,time,targeting?target:strike?strike:null,!!strike);
    },
    state:()=>({drawn:carbine.state.drawn,aiming:carbine.state.aiming,ammo:carbine.state.ammo,reserve:carbine.state.reserve,stage:carbine.state.stage,empty:carbine.state.ammo===0,magazine:carbine.spec.magazine,reloading:carbine.state.reloading,reload:carbine.state.reload,spread:carbine.state.spread,
      hit:hitMark>0,rocket:1-rocketCool/ROCKET.cooldown,strike:1-strikeCool/STRIKE.cooldown,targeting,incoming:!!strike,target:targeting || strike?(strike ?? target):null,radius:STRIKE.radius,blocked}),
    get blocked() {return blocked;},
    dispose() {beacon.dispose();scene.remove(rocketMesh,noseMesh);geo.dispose();nose.dispose();},
  };
}

function ringArea(ring) {let a=0;for (let i=0,j=ring.length-1;i<ring.length;j=i++) a+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];return a/2;}
/** Distance from a point to a collider's volume. */
export function edgeDistance(c,x,y,z) {
  const dy=y<c.y0?c.y0-y:y>c.y1?y-c.y1:0;
  let d;
  if (c.type==='cylinder') d=Math.max(0,Math.hypot(x-c.x,z-c.z)-c.r);
  else {
    let best=Infinity,inside=false;
    for (let i=0,j=c.ring.length-1;i<c.ring.length;j=i++) {
      const a=c.ring[j],b=c.ring[i],ux=b[0]-a[0],uz=b[1]-a[1],l=ux*ux+uz*uz || 1,t=clamp(((x-a[0])*ux+(z-a[1])*uz)/l,0,1);
      best=Math.min(best,Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t));
      if ((a[1]>z)!==(b[1]>z) && x<ux*(z-a[1])/uz+a[0]) inside=!inside;
    }
    d=inside?0:best;
  }
  return Math.hypot(d,dy);
}
