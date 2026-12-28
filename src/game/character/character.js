// The player's body: skinned mesh, procedural motion, rifle in hand.
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {Poser} from './pose.js';
import {energyCells} from '../zombies/energy.js';
import {seatPose} from './seated.js';
import {dryPart,waterline,wetPart} from './submerged.js';
import {createFeet} from './feet.js';
import {createFieldKit} from './field-kit.js';
import {bakedGeometry} from '../assets.js';
import {moves} from '../../render/moving.js';
import {figure} from '../../render/cascades.js';
import {clamp,damp,dampAngle,lerp,smoothstep,wrap} from '../core/math.js';

/** Bones of one person in people-2.glb as [{name,parent,at}], plus its meshes by LOD. */
export function readPerson(gltf,name) {
  const root=gltf.scene.getObjectByName(name),bones=[],meshes=[];
  root.updateMatrixWorld(true);
  const visit=(o,parent)=>{
    if (o.isBone) {
      const short=o.name.slice(name.length).replace(/^[^a-zA-Z]+/,''),p=new THREE.Vector3();
      o.getWorldPosition(p);
      bones.push({name:short,parent,at:p.toArray(),node:o});
      for (const c of o.children) visit(c,short);
    } else {
      if (o.isSkinnedMesh) meshes.push(o);
      for (const c of o.children) visit(c,null);
    }
  };
  visit(root,null);
  meshes.sort((a,b)=>a.name<b.name?-1:1);
  // Skin indices follow the skeleton's own order.
  const order=new Map(meshes[0].skeleton.bones.map((b,i)=>[b,i]));
  bones.sort((a,b)=>order.get(a.node)-order.get(b.node));
  return {root,bones,meshes};
}

/** The rifle split out of the first-person asset: {group, muzzle} in metres, barrel along -z. */
export function worldRifle(gltf) {
  const group=new THREE.Group();
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o=>{
    if (!o.isMesh || /FPS[ _]/i.test(o.name)) return;
    const m=new THREE.Mesh(bakedGeometry(o,o.matrixWorld),o.material.clone());
    m.castShadow=true;m.name=o.name;
    group.add(m);
  });
  return group;
}

export const MUZZLE=new THREE.Vector3(-.00076,.028,-.542);
const UP=new THREE.Vector3(0,1,0),X_AXIS=new THREE.Vector3(1,0,0);

export function createCharacter(scene,assets,{ground=()=>null}={}) {
  const group=new THREE.Group();
  group.name='Player character';
  scene.add(group);
  const standing=moves(group,push=>push(fx,fy+.95,fz,2.2));
  let disposed=false,ghost=false,poser=null,nodes=null,rifle=null,height=1.8;
  let outfit=null,slot=-1;
  const wet=waterline(),feet=createFeet();
  let fc=1,fs=0,fx=0,fy=0,fz=0;
  const toWorld=v=>v.set(v.x*fc+v.z*fs+fx,v.y+fy,-v.x*fs+v.z*fc+fz),toModel=v=>{const dx=v.x-fx,dz=v.z-fz;return v.set(dx*fc-dz*fs,v.y-fy,dx*fs+dz*fc);};
  const st={phase:0,speed:0,face:0,fore:0,foreV:0,side:0,sideV:0,vx:0,vz:0,grade:0,rest:0,lookY:0,lookP:0,turn:0,dir:0,jump:0,drawn:0,aim:0,pitch:0,recoil:0,reload:0,land:0};
  const rifleHolder=new THREE.Group();
  const cells=energyCells(rifleHolder);
  group.add(rifleHolder);
  rifleHolder.visible=false;
  const prev=[],tmpQ=new THREE.Quaternion(),aimQ=new THREE.Quaternion(),handQ=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),grip=new THREE.Vector3(),fore=new THREE.Vector3(),stock=new THREE.Vector3(),pole=new THREE.Vector3(),dir=new THREE.Vector3(),palm=new THREE.Vector3(),origin=new THREE.Vector3(),muzzle=new THREE.Vector3();
  const FLIP=new THREE.Quaternion().setFromAxisAngle(UP,Math.PI);
  const loading=Promise.all([assets.load('people-2.glb'),assets.load('fps-m4a1-arms.glb')]).then(([people,gun])=>{
    if (disposed) return false;
    if (people) {
      // Keep the cached rig in bind pose. Each player owns their bones and
      // waterline uniforms, while the immutable skin geometry stays shared.
      const p=readPerson({scene:clone(people.scene.getObjectByName('player'))},'player');
      poser=new Poser(p.bones);
      nodes=p.bones.map(b=>b.node);
      for (const m of p.meshes) {
        m.material=m.material.clone();
        m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;
        m.material.roughness=.8;m.material.envMapIntensity=.7;
        m.material.side=THREE.DoubleSide;m.material.alphaToCoverage=false;m.material.shadowSide=THREE.DoubleSide;
        // Under the surface the body is drawn once more, through the water.
        const under=new THREE.SkinnedMesh(m.geometry,wetPart(m.material,wet.uniforms));
        under.bind(m.skeleton,m.bindMatrix);
        Object.assign(under,{name:'under water',renderOrder:2,frustumCulled:false,castShadow:false,receiveShadow:true,visible:wet.uniforms.uWet.value>.5});
        wet.meshes.push(under);
        m.parent.add(under);
        dryPart(m.material,wet.uniforms);
      }
      outfit=createFieldKit(p);
      outfit.set(slot);
      group.add(p.root);
      p.bones.forEach(()=>prev.push(new THREE.Quaternion()));
      height=1.81;
    }
    if (gun) {
      rifle=worldRifle(gun);
      rifleHolder.add(rifle);
    }
    return true;
  });

  function rifleHold(st) {
    // Rifle pose in model space: shouldered when aiming or firing, low-ready otherwise.
    const k=st.aimBlend;
    const shoulderR=poser.wp[poser.index.get('upperarmR')];
    e.set(lerp(.6,-st.pitchUp,k)-st.recoil*.1,lerp(.5,0,k),lerp(.2,0,k));
    aimQ.setFromEuler(e);
    // Stock pocket just inside the right shoulder.
    stock.copy(shoulderR);
    stock.x+=lerp(.1,.075,k);stock.y+=lerp(-.16,.055,k);stock.z+=lerp(.03,.1,k)-st.recoil*.045;
    rifleHolder.quaternion.copy(aimQ).multiply(FLIP); // barrel along +z in model space
    rifleHolder.position.copy(stock).sub(origin.set(0,-.03,.32).applyQuaternion(rifleHolder.quaternion));
    const toModel=(x,y,z,out)=>out.set(x,y,z).applyQuaternion(rifleHolder.quaternion).add(rifleHolder.position);
    // Off the handguard to the well, down with the old magazine, up with the new.
    const u=clamp(st.reloadT,0,1),rl=st.reloadT>0?smoothstep(0,.12,u)*(1-smoothstep(.72,.9,u)):0,low=st.reloadT>0?smoothstep(.16,.3,u)*(1-smoothstep(.42,.6,u)):0;
    // Pistol grip: knuckles forward, palm against its right side.
    dir.set(.12,-.12,1).applyQuaternion(aimQ);palm.set(1,0,-.1).applyQuaternion(aimQ);
    poser.handFacing('R',dir,palm,handQ);
    toModel(0,-.085,.1,grip).addScaledVector(dir.normalize(),-.085).addScaledVector(palm.normalize(),-.035);
    poser.reach('R',grip,pole.set(-.8,-.7,-.2),handQ);
    // Handguard: palm up from below, fingers across; the hand drops to the magazine to reload.
    dir.set(-.6,.25,.8).applyQuaternion(aimQ);palm.set(-.35,1,0).applyQuaternion(aimQ);
    poser.handFacing('L',dir,palm,handQ);
    toModel(low*.1,-.012-rl*.13-low*.34,-.21+rl*.17-low*.05,fore).addScaledVector(dir.normalize(),-.085).addScaledVector(palm.normalize(),-.03);
    poser.reach('L',fore,pole.set(.45,-.9,.1),handQ);
    poser.curl('R',1.25);poser.curl('L',.95);
  }

  /**
   * walker: {x,y,z,vx,vz,vy,grounded,airTime,sprinting}; facing yaw; weapon {drawn,aiming,firing,recoil,reload 0..1}; pitch of the view.
   */
  function update(dt,w,{facing,pitch=0,weapon=null,strafe=false}) {
    if (!poser) return;
    const speed=Math.hypot(w.vx,w.vz),travel=Math.atan2(w.vx,w.vz);
    st.speed=damp(st.speed,speed,12,dt);
    const want=w.doorFacing ?? (strafe?facing:speed>.25?travel:st.face);
    // The body comes round as fast as feet can bring it, soonest when slow, and starts and ends the turn softly.
    const round=wrap(want-st.face),most=strafe?14:lerp(8.5,6.5,smoothstep(1,5,speed));
    st.turn=damp(st.turn,clamp(round*(strafe?16:10),-most,most),strafe?40:18,dt);
    st.face=Math.abs(st.turn*dt)>Math.abs(round) && st.turn*round>0?want:wrap(st.face+st.turn*dt);
    if (Math.abs(round)<.002) st.turn=0;
    // Weight: it leans into a start, back from a stop, inward on a bend, up a hill; and swings back a little when the push ends.
    if (dt>0) {
      const c=Math.cos(st.face),n=Math.sin(st.face),ax=clamp((w.vx-st.vx)/dt,-25,25),az=clamp((w.vz-st.vz)/dt,-25,25),on=w.grounded?1:0;
      st.vx=w.vx;st.vz=w.vz;
      const up=on && speed>.4?clamp((ground(w.x+n*.45,w.z+c*.45,w.y+.3) ?? w.y)-(ground(w.x-n*.45,w.z-c*.45,w.y+.3) ?? w.y),-.4,.4)/.9:0;
      st.grade=damp(st.grade,up,5,dt);
      const fore=clamp((ax*n+az*c)*.017,-.17,.13)*on+clamp(st.grade*.24,-.07,.1)*(1-smoothstep(.1,.5,Math.abs(feet.line.grade))),side=clamp((ax*c-az*n)*.017,-.2,.2)*on;
      for (let left=Math.min(dt,.1);left>1e-5;left-=1/120) {
        const h=Math.min(left,1/120);
        st.foreV+=((fore-st.fore)*90-st.foreV*13.5)*h;st.fore+=st.foreV*h;st.sideV+=((side-st.side)*90-st.sideV*13.5)*h;st.side+=st.sideV*h;
      }
      st.rest=speed<.1 && on?Math.min(1,st.rest+dt*.5):Math.max(0,st.rest-dt*4);
    }
    // Walking backwards or sideways while facing the aim: legs follow the movement.
    let dir=0,back=false;
    if ((strafe || w.doorFacing!=null) && speed>.25) {
      dir=wrap(travel-st.face);
      if (Math.abs(dir)>1.75) {back=true;dir=wrap(dir+Math.PI);}
    }
    st.dir=dampAngle(st.dir,dir,9,dt);
    st.phase=w.phase;
    const sw=w.swimming?w.swim:null;
    st.swim=damp(st.swim ?? 0,sw?1:0,sw?9:7,dt);
    if (sw) st.last=sw; else if (st.swim<.01) st.deep=0;
    st.jump=damp(st.jump,w.grounded || w.airTime<.12 || sw?0:1,w.grounded?14:9,dt);
    // Off the foot that bears; the other knee goes ahead.
    if (w.grounded) {st.lead=w.phase-Math.floor(w.phase)<.5?-1:1;st.go=smoothstep(.8,4,speed);}
    st.drawn=weapon?damp(st.drawn,weapon.drawn?1:0,9,dt):0;
    st.aimBlend=damp(st.aimBlend ?? 0,weapon?.drawn && (weapon.aiming || weapon.hot)?1:0,12,dt);
    st.pitchUp=-pitch;
    st.recoil=damp(st.recoil,weapon?.recoil ?? 0,30,dt);
    st.reloadT=weapon?.reload ?? 0;
    const armed=st.drawn>.5;
    poser.locomotion({speed:st.speed,phase:st.phase,short:w.short ?? 1,sway:w.time,ease:armed?0:smoothstep(0,1,st.rest),dir:st.dir,back,armsFree:1,grade:feet.line.grade,rise:w.grounded?feet.rise(w.y+(w.lag ?? 0)):0});
    if (w.grounded && !sw && !w.downed) poser.lean(st.fore,st.side);
    // The eyes go where one is looking, then the head, then the shoulders some of the way; and into a turn before the body.
    const look=armed || sw || w.downed?0:1,gaze=wrap(facing-st.face);
    st.lookY=damp(st.lookY,look*(Math.abs(gaze)<2.1?clamp(gaze,-1.15,1.15):0)*(speed>.4?.35:.8)+look*clamp(st.turn*.05,-.35,.35),5,dt);
    st.lookP=damp(st.lookP,look*clamp(pitch,-.5,.5)*.45,5,dt);
    if (Math.abs(st.lookY)+Math.abs(st.lookP)>.002) {
      poser.turnHead(st.lookY,st.lookP);
    }
    if (armed) {
      // Upper body turns and pitches with the aim.
      const k=st.aimBlend;
      e.set(-st.pitchUp*.28*k+.05,-.2*k,0);
      poser.get('spine').multiply(tmpQ.setFromEuler(e));
      e.set(-st.pitchUp*.3*k+.05*k,-.24*k,0);
      poser.get('chest').multiply(tmpQ.setFromEuler(e));
      e.set(-st.pitchUp*.25*k+.14*k,.4*k,-.1*k);
      poser.get('head').multiply(tmpQ.setFromEuler(e));
      poser.solve();
    }
    if (armed) rifleHold(st);
    rifleHolder.visible=armed && !!rifle;
    cells.update(ghost?null:weapon);
    // A dive: its weight stays while the water takes over (the swim blends from it), else it eases back to the feet.
    st.dive=w.diving?Math.min(1,(st.dive ?? 0)+dt*3.2):sw?st.dive ?? 0:0;
    st.diveW=w.diving || sw && st.swim<.98 && st.diveW>0?1:damp(st.diveW ?? 0,0,10,dt);
    if (st.diveW>.01 && st.dive>0) { // head first along the line of flight, about the hips
      const save=poser.q.map((q,i)=>prev[i].copy(q)),rootY=poser.root.y;
      poser.dive(st.dive);
      const flat=Math.hypot(w.vx,w.vz),pitch=Math.atan2(flat,Math.max(-8,Math.min(8,w.vy)))*smoothstep(.2,.7,st.dive);
      poser.get('hips').premultiply(tmpQ.setFromAxisAngle(X_AXIS,pitch));
      for (let i=0;i<save.length;i++) poser.q[i].copy(save[i].slerp(poser.q[i],st.diveW));
      poser.root.y=lerp(rootY,.95*(Math.cos(pitch)-1)+.1*Math.sin(pitch),st.diveW);
      poser.solve();
    } else if (st.jump>.02) {
      const save=poser.q.map((q,i)=>prev[i].copy(q)),rootY=poser.root.y;
      poser.jump(1,clamp(w.vy/4,-1,1),st.go ?? 0,st.lead ?? 1);
      for (let i=0;i<save.length;i++) {
        const name=poser.bones[i].name,upper=armed && /arm|hand|fingers|clavicle|chest|head|neck|spine/.test(name);
        const k=upper?0:st.jump;
        poser.q[i].copy(save[i].slerp(poser.q[i],k)); // slerpQuaternions would overwrite its own target
      }
      poser.root.y=lerp(rootY,poser.root.y,st.jump);
      poser.root.x*=1-st.jump;
    }
    st.land=damp(st.land,w.landing ?? 0,16,dt);
    if (st.land>.01) { // absorb a landing
      for (const s of 'LR') {poser.get('thigh'+s).multiply(tmpQ.setFromEuler(e.set(-.55*st.land,0,0)));poser.get('shin'+s).multiply(tmpQ.setFromEuler(e.set(1.1*st.land,0,0)));poser.get('foot'+s).multiply(tmpQ.setFromEuler(e.set(-.55*st.land,0,0)));}
      poser.root.y-=.13*st.land;
    }
    // Feet on the ground stay where they are put, on whatever is under each.
    if (w.grounded && !sw && st.jump<.05 && st.swim<.01 && !feet.off) {
      fc=Math.cos(st.face);fs=Math.sin(st.face);fx=w.x;fy=w.y+(w.lag ?? 0);fz=w.z;
      feet.update(poser,{phase:back?1-st.phase:st.phase,duty:poser.duty,speed:st.speed,dt,world:toWorld,model:toModel,ground,still:st.speed<.08,back,dir:st.dir});
      w.fit=feet.line.fit;w.ride=feet.height();
    } else {feet.reset();w.ride=null;}
    if (st.swim>.01 && st.last) {
      const save=poser.q.map((q,i)=>prev[i].copy(q)),rootY=poser.root.y,k=smoothstep(0,1,st.swim);
      st.deep=damp(st.deep ?? 0,st.last.sub?1:0,st.last.sub?4:2.5,dt);
      poser.swim({...st.last,deep:st.deep,time:w.time});
      for (let i=0;i<save.length;i++) poser.q[i].copy(save[i].slerp(poser.q[i],k));
      poser.root.y=lerp(rootY,0,k);poser.root.x*=1-k;
    }
    if (w.downed) {poser.fall(w.downed);rifleHolder.visible=false;}
    apply();
    if (w.swimming || w.wade>0) wet.set(w.waterY,w.swim?.kind ?? w.waterKind); else wet.clear();
    group.position.set(w.x,w.y+(w.lag ?? 0),w.z);group.scale.setScalar(1);
    group.rotation.set(0,st.face,0);
    group.updateMatrixWorld(true);
    Object.assign(figure,{on:true,x:group.position.x,y:group.position.y,z:group.position.z});
  }
  function apply() {
    for (let i=0;i<nodes.length;i++) {
      nodes[i].quaternion.copy(poser.q[i]);
      if (poser.parent[i]<0) nodes[i].position.copy(poser.offset[i]).add(poser.root);
    }
  }
  const seatQ=new THREE.Quaternion(),hull=new THREE.Quaternion(),hip=new THREE.Vector3();
  /** At the controls of a boat: seat from water/seats.js, hull pose {x,y,z,qx..qw}. */
  function sit(seat,v,look,size=1) {
    if (!poser) return;
    seatPose(poser,seat,look);
    apply();
    wet.clear();feet.reset();
    hull.set(v.qx,v.qy,v.qz,v.qw);
    seatQ.copy(hull).multiply(tmpQ.setFromAxisAngle(UP,seat.yaw));
    hip.set(...seat.hip).applyQuaternion(hull);
    group.quaternion.copy(seatQ);
    group.position.set(v.x,v.y,v.z).add(hip).sub(origin.copy(poser.offset[0]).multiplyScalar(size).applyQuaternion(seatQ));
    group.scale.setScalar(size);
    group.updateMatrixWorld(true);
    rifleHolder.visible=false;st.swim=0;figure.on=false;
  }
  const carSeat={hip:[0,0,0],yaw:0,pose:'drive',hands:[[0,0,0],[0,0,0]],feet:0},carPose={x:0,y:0,z:0,qx:0,qy:0,qz:0,qw:1};
  /** At the wheel of a car whose model has a cabin: the seat from its eye point (the wheel .4 m ahead, .235 below). */
  function drive(model,{steer=0,time=0}={}) {
    // Low cars are cut for a middling driver lying well back: a tall one would look out over the roof.
    const e=model.eye,wy=e.y-.235,wz=e.z+.4,size=.93,hx=e.x,hy=e.y-.76,hz=e.z-.2;
    carSeat.hip=[hx,hy,hz];carSeat.feet=hy-.29/size;
    for (const [k,side] of [[0,.17],[1,-.17]]) carSeat.hands[k]=[hx+side/size,hy+(wy+.03-hy)/size,hz+(wz-.03-hz)/size];
    const g=model.group;
    Object.assign(carPose,{x:g.position.x,y:g.position.y,z:g.position.z,qx:g.quaternion.x,qy:g.quaternion.y,qz:g.quaternion.z,qw:g.quaternion.w});
    sit(carSeat,carPose,{steer,time},size);
  }
  return {
    group,loading,update,sit,drive,
    get ready() {return !!poser;},
    feet,
    get facing() {return st.face;},
    set facing(v) {st.face=v;st.turn=0;},
    setVisible(v) {group.visible=v;if (!v) figure.on=false;},
    setKit(value) {slot=value;outfit?.set(slot);},
    /** Seen from inside: keep the shadow, draw nothing. */
    setGhost(v) {
      if (ghost===v) return;
      ghost=v;
      group.traverse(o=>{if (o.isMesh) {o.material.colorWrite=!v;o.material.depthWrite=!v;}});
    },
    /** Muzzle in world space (third person). */
    muzzle(out) {
      if (!rifle || !rifleHolder.visible) return null;
      muzzle.copy(MUZZLE).applyQuaternion(rifleHolder.quaternion).add(rifleHolder.position);
      return out.copy(group.localToWorld(muzzle));
    },
    height:()=>height,
    smoothstep,
    dispose() {
      disposed=true;standing();outfit?.dispose();cells.dispose();scene.remove(group);
      group.traverse(o=>{
        if (!o.isMesh) return;
        if (o.isSkinnedMesh) o.skeleton.dispose();
        else o.geometry.dispose();
        o.material.dispose();
      });
    },
  };
}
