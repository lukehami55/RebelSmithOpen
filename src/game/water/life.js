// What moves on the water: boats under way with their wakes, paddlers, anglers on docks,
// swimmers off beaches. Suited to the size of the water; they come and go out of sight.
//   const life=createWaterLife({scene,world,camera,assets,fx,time,density:1});
//   life.update(dt)   life.boats -> the moving craft (for bullets, sounds, boarding)
import * as THREE from 'three';
import {rng} from '../../core/rng.js';
import {boatGeometry,boatLid,floatMaterial,lidMaterial} from '../../gen/water/prototypes.js';
import {withDissolve} from '../../render/instancer.js';
import {sampleLattice} from '../../world/water-query.js';
import {createBoatPhysics} from './boats.js';
import {POSES,figureSet} from './figures.js';
import {SEATS} from './seats.js';
import {PADDLES,oarPose,oarGeometry,paddleGeometry} from './oars.js';
import {BOATS} from '../../gen/water/moorings.js';
import {env} from '../../render/environment.js';
import {frozenAt} from '../../render/water-occupancy.js';
import {clearOf} from '../../gen/water/brink.js';

const CAP=14,FAR=430,NEAR_FIGURES=['man2','woman1'];
const HULLS=[[1,1,1],[1,1,1],[.12,.16,.3],[.5,.07,.06],[.08,.2,.24],[.3,.32,.34]],CRAFT=[[.75,.2,.05],[.82,.6,.06],[.1,.36,.12],[.06,.2,.42],[.62,.07,.08]];
const SHIRTS=[[.85,.85,.85],[.1,.16,.34],[.62,.12,.08],[.12,.35,.2],[.8,.45,.1],[.34,.4,.5],[.8,.72,.2],[.1,.45,.5]];
// Who sits where in each craft: [pose, x, y, z, yaw]; first one drives.
// Who else sits where in each craft: [pose, hips x, y, z, yaw]; the driver's place comes from the one seat table.
const driver=kind=>{const q=SEATS[kind];return [q.pose,...q.hip,q.yaw];};
const CREW={
  runabout:[['sit',-.5,.94,-.40,0],['sit',0,.92,-2.02,0]],pontoon:[['sit',-.84,1.26,1.6,1.5],['sit',.85,1.26,1.9,-1.5]],fishing:[['fish',.1,.48,1.2,.9]],
  cruiser:[['sit',-.4,1.94,-4.2,0]],canoe:[['canoe',0,.45,1.2,0]],
};
const crewOf=kind=>[driver(kind),...(CREW[kind] ?? [])];
const PADDLE={kayak:'kayak',canoe:'canoe',board:'board'};

const clampTo=v=>Math.max(-.4,Math.min(.4,v));
export function createWaterLife({scene,world,camera,assets,fx,time,density=1}) {
  const R=rng(5150),r=(a,b)=>a+R()*(b-a),group=new THREE.Group(),boats=[],people=[],meshes=new Map();
  group.name='Water life';
  scene.add(group);
  const NONE=[];
  let figures=null,frame=0,seeded=false,id=0,link=null;
  assets?.load('people-2.glb').then(gltf=>{
    if (!gltf) return;
    figures=NEAR_FIGURES.map(name=>figureSet(gltf,name,time));
    for (const pose of Object.keys(POSES)) figureOf(0,pose); // their shaders are made while the place is
  });

  const hullMaterial=withDissolve(floatMaterial({value:0}),FAR),plain=withDissolve(new THREE.MeshLambertMaterial({vertexColors:false,color:'#c9c2b0'}),260);
  function instanced(key,geometry,material,attributes) {
    if (meshes.has(key)) return meshes.get(key);
    const g=geometry.clone();
    for (const [name,size] of attributes) g.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(CAP*size),size));
    const mesh=new THREE.InstancedMesh(g,material,CAP);
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(CAP*3).fill(1),3);
    Object.assign(mesh,{frustumCulled:false,castShadow:true,receiveShadow:true,count:0,visible:false});
    group.add(mesh);
    const o={mesh,n:0,attributes};
    meshes.set(key,o);
    return o;
  }
  // Shaping a hull is costly: only the first of its kind asks for one.
  const hullOf=kind=>meshes.get(`boat:${kind}`) ?? instanced(`boat:${kind}`,boatGeometry(kind==='rowboat'?'rowed':kind),hullMaterial,[['aVariant',2]]);
  // The lid over each well, so the lake is not seen inside the boat.
  const lidMat=lidMaterial(FAR),lids=new Map();
  const lidOf=kind=>{
    if (!lids.has(kind)) {const g=boatLid(kind);lids.set(kind,g?instanced(`lid:${kind}`,g,lidMat,[]):null);if (g) {const o=lids.get(kind);o.mesh.renderOrder=.5;o.mesh.castShadow=o.mesh.receiveShadow=false;}}
    return lids.get(kind);
  };
  const figureOf=(who,pose)=>instanced(`fig:${who}:${pose}`,figures[who].geometry[pose],figures[who].material(POSES[pose].rate),[['aPhase',2],['aShirt',3]]);
  const oars=instanced('oars',oarGeometry(),plain,[]);
  const paddles={};
  for (const [pose,[long,both]] of Object.entries(PADDLES)) paddles[pose]=instanced(`paddle:${pose}`,paddleGeometry(long,both),plain,[]);
  const rodG=new THREE.CylinderGeometry(.004,.013,2.1,4).translate(0,1.05,0).rotateX(.75),rod=instanced('rod',rodG,plain,[]);
  instanced('hull shader',rodG,hullMaterial,[['aVariant',2]]); // made while the place is, not when the first boat comes by

  // --- where ----------------------------------------------------------------
  const frustum=new THREE.Frustum(),pv=new THREE.Matrix4(),ball=new THREE.Sphere();
  const inView=(x,y,z,radius=5)=>{ball.center.set(x,y,z);ball.radius=radius;return frustum.intersectsSphere(ball);};
  const away=(x,z)=>Math.hypot(x-camera.position.x,z-camera.position.z);
  function spots(type) {
    const out=[];
    for (const t of world.tiles.values()) for (const s of t.meta.water?.spots ?? []) if (s.type===type) out.push(s);
    return out;
  }
  // The stretch above a weir or a fall is as good as bank to whoever steers.
  let brinks=[];
  const shoreAt=(x,z)=>{const t=world.tileAt(x,z),m=t?.meta.waterBodies,q=m?sampleLattice(m,t.bounds,x,z):null;return q?brinks.length?Math.max(q.distance,-clearOf(brinks,x,z)):q.distance:99;};
  // May something appear here now? Out of view, or before the game has started.
  const hidden=s=>{const d=away(s.x,s.z);return d<FAR*.97 && (!seeded || d>FAR*.9 || d>55 && !inView(s.x,s.y+1,s.z,8));};

  function chooseKind(s) {
    const salt=s.kind===7 || s.kind===6;
    const list=s.fetch<60?[['kayak',1],['canoe',1]]:s.fetch<150?[['kayak',2],['canoe',2],['paddleboard',1.4],['fishing',1.4],['pontoon',.6]]:
      s.room<26?[['kayak',2],['paddleboard',2],['canoe',1.2],['fishing',1]]:salt?[['runabout',2],['sailboat',1.5],['fishing',1],['cruiser',1],['kayak',.5],['jetski',.8]]:[['runabout',2.2],['pontoon',2.2],['fishing',1.6],['jetski',1],['kayak',1],['paddleboard',.8],['sailboat',.8],['canoe',.8]];
    let total=0;
    for (const [,w] of list) total+=w;
    let q=R()*total;
    for (const [k,w] of list) if ((q-=w)<=0) return k;
    return list[0][0];
  }
  const person=(pose,o={})=>({id:++id,pose,who:R()<.5?0:1,shirt:SHIRTS[Math.floor(R()*SHIRTS.length)],phase:R()*6.28,pace:r(.85,1.15),scale:r(.95,1.04),...o});
  function launch(s) {
    if (clearOf(brinks,s.x,s.z)<0) return;
    const kind=chooseKind(s);
    if (boats.some(b=>Math.hypot(b.p.state.x-s.x,b.p.state.z-s.z)<30)) return;
    const p=createBoatPhysics(world,{kind});
    p.place(s.x,s.z,R()*6.28);
    if (p.state.level===null || world.waterAt(s.x,s.z)?.ice>.02 || !p.floats() || blocked(s.x,s.z,s.y,p.size.l*.55)) return;
    const crew=crewOf(kind).filter((_,i)=>i===0 || R()<.6).map(([pose,x,y,z,yaw])=>person(pose,{seat:[x,POSES[pose].hip===undefined?y:y-POSES[pose].hip,z,yaw]}));
    const tints=/kayak|canoe|paddle/.test(kind)?CRAFT:HULLS,slow=/kayak|canoe|paddle|rowboat|sailboat/.test(kind);
    const size=BOATS[kind] ?? {l:3.2,b:.8,h:.3},body={kind:'boat',life:true,name:kind,x:s.x,y:s.y,z:s.z,yaw:p.state.yaw,vx:0,vz:0,wy:0,speed:0,length:size.l,width:size.b,height:.2+(size.h ?? .4),deck:s.y+.4,mass:p.mass};
    boats.push({id:`life${++id}`,kind,p,crew,body,tint:tints[Math.floor(R()*tints.length)],variant:Math.floor(R()*6),throttle:slow?r(.55,.9):kind==='fishing' && R()<.6?0:r(.25,.85),steer:0,turn:0,rest:0,wander:R()*6.28,slow});
  }
  function standOn(s,pose) {
    if (people.some(q=>Math.hypot(q.x-s.x,q.z-s.z)<6)) return;
    people.push(person(pose,{x:s.x,y:s.y,z:s.z,yaw:s.yaw ?? 0,kind:'dock'}));
  }
  /** Something stands or floats at the surface here: a dock, a piling, a hull. */
  function blocked(x,z,y,r) {
    for (const c of world.colliders(x,z,r) ?? []) if (!c.gone && c.y1>y-.3 && c.y0<y+.6) return true;
    return Boolean(link) && link.near(x,z,r+1,{without:'land'}).some(b=>b.kind==='boat' && Math.hypot(b.x-x,b.z-z)<b.length*.4+r);
  }
  function enterWater(s) {
    const out=r(4,14),x=s.x+s.nx*out+r(-8,8)*s.nz,z=s.z+s.nz*out-r(-8,8)*s.nx,w=world.waterAt(x,z);
    if (!w || w.ice>.02 || w.depth<.35 || blocked(x,z,w.y,1.2)) return;
    const swims=w.depth>1.3;
    people.push(person(swims?'swim':'wade',{x,z,y:swims?w.y-.14:w.y-Math.min(1.15,w.depth),yaw:R()*6.28,kind:swims?'swim':'wade',bather:true,home:{x,z},speed:swims?r(.4,.7):0,bob:R()*6.28}));
  }

  // --- each frame ------------------------------------------------------------
  function populate() {
    pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    const frozen=(x,z)=>frozenAt(world,x,z);
    brinks=[];
    for (const t of world.tiles.values()) if (t.meta.water?.brinks?.length) brinks.push(...t.meta.water.brinks);
    for (let i=boats.length-1;i>=0;i--) {const {x,y,z}=boats[i].p.state,d=away(x,z);if (d>FAR+60 || d>FAR*.95 && !inView(x,y,z,8) || !world.tileAt(x,z) || frozen(x,z)) boats.splice(i,1);}
    for (let i=people.length-1;i>=0;i--) {const q=people[i],d=away(q.x,q.z);if (d>330 || d>270 && !inView(q.x,q.y,q.z,4) || !world.tileAt(q.x,q.z) || q.kind!=='dock' && (frozen(q.x,q.z) || q.bather && env.season.tempC<13)) people.splice(i,1);}
    const open=spots('open');
    if (open.length) {
      const want=Math.min(11,Math.round(Math.min(11,1+open.length*.12)*density));
      for (let k=0;k<(seeded?2:30) && boats.length<want;k++) {const s=open[Math.floor(R()*open.length)];if (hidden(s)) launch(s);}
    }
    const docks=spots('dock'),beaches=spots('beach');
    const anglers=Math.min(6,Math.ceil(docks.length*.12*density)),bathers=env.season.tempC<13?0:Math.min(12,Math.round(beaches.length*.35*density));
    const close=s=>away(s.x,s.z)<260 && hidden(s);
    for (let k=0;k<(seeded?1:14) && people.filter(q=>q.kind==='dock').length<anglers && docks.length;k++) {const s=docks[Math.floor(R()*docks.length)];if (close(s)) standOn(s,'fish');}
    for (let k=0;k<(seeded?1:24) && people.filter(q=>q.kind!=='dock').length<bathers && beaches.length;k++) {const s=beaches[Math.floor(R()*beaches.length)];if (close(s)) enterWater(s);}
    if (open.length || docks.length || beaches.length) seeded=true;
  }
  function show(b) {
    const s=b.p.state;
    Object.assign(b.body,{x:s.x,y:s.y-.2,z:s.z,yaw:s.yaw,vx:s.vx,vz:s.vz,wy:s.spin,speed:s.speed,deck:s.y+.4});
  }
  function give(o,dx,dz,dvx,dvz) {
    if (o.vehicle) {const h=o.vehicle.hull?.state ?? o.vehicle.state;h.x+=dx;h.z+=dz;h.vx+=dvx;h.vz+=dvz;if (o.vehicle.hull) o.vehicle.wake=2; else o.vehicle.still=0;}
    else o.give?.(dx,dz,dvx,dvz);
  }
  function drive(b,dt) {
    const s=b.p.state,others=link && away(s.x,s.z)<260?link.near(s.x,s.z,b.slow?20:44,{except:b.body}):NONE;
    b.wander+=dt*r(-.6,.6);
    b.turn-=dt;
    if (b.turn<=0) {
      b.turn=.22;
      const look=b.slow?14:24+s.speed*2.2,probe=a=>{let worst=99;for (const k of [.4,.75,1]) {const x=s.x+Math.sin(s.yaw+a)*look*k,z=s.z+Math.cos(s.yaw+a)*look*k,c=-shoreAt(x,z);worst=Math.min(worst,c);if (worst>3 && (world.colliders(x,z,3) ?? []).some(q=>!q.gone && q.y1>s.y+.1 && q.y0<s.y+1)) worst=1;if (others.some(o=>Math.hypot(o.x-x,o.z-z)<o.length/2+b.p.size.l*.45)) worst=Math.min(worst,1);}return worst;};
      const need=b.slow?3.5:9,ahead=probe(0);
      if (ahead>need) b.steer=Math.sin(b.wander)*.28;
      else {const l=probe(.75),q=probe(-.75);b.steer=l>q?-1:1;b.tight=Math.max(0,1-ahead/need);}
      if (ahead>need) b.tight=0;
      if (!b.slow && R()<.006) b.throttle=r(.2,.9);
    }
    // Somebody in the water close by: wait for them.
    const hold=others.some(o=>o.player && Math.hypot(o.x-s.x,o.z-s.z)<15);
    // Steer is positive to starboard in the physics; yaw grows to port.
    const near=others.length?others.filter(o=>Math.hypot(o.x-s.x,o.z-s.z)<(o.length+b.p.size.l)/2+3):NONE,keep=near.map(o=>[o,o.x,o.z,o.vx,o.vz]);
    b.p.update(dt,{throttle:hold?clampTo(-(s.vx*Math.sin(s.yaw)+s.vz*Math.cos(s.yaw))*.4):b.throttle*(1-.65*(b.tight ?? 0)),steer:b.steer},near);
    for (const [o,x,z,vx,vz] of keep) if (o.x!==x || o.z!==z || o.vx!==vx || o.vz!==vz) give(o,o.x-x,o.z-z,o.vx-vx,o.vz-vz);
    if (s.hit>3) b.throttle*=.4; // a knock makes a careful skipper
    show(b);
    const vx=s.vx-s.flowX,vz=s.vz-s.flowZ;
    if (s.afloat && !s.aground) fx?.wake(b.id,s.x,s.z,Math.atan2(vx,vz),Math.hypot(vx,vz),b.p.size.b*.5,s.level ?? s.y,b.kind);
  }
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),v=new THREE.Vector3(),k=new THREE.Vector3(),local=new THREE.Matrix4(),M=new THREE.Matrix4();
  function put(o,matrix) {
    if (o.n>=CAP) return -1;
    matrix.toArray(o.mesh.instanceMatrix.array,o.n*16);
    return o.n++;
  }
  function figure(p,matrix) {
    if (!figures) return;
    const o=figureOf(p.who,p.pose),i=put(o,matrix);
    if (i<0) return;
    o.mesh.geometry.attributes.aPhase.array.set([p.phase,p.pace],i*2);
    o.mesh.geometry.attributes.aShirt.array.set(p.shirt,i*3);
    const t=time.value*POSES[p.pose].rate*p.pace+p.phase,beat=.5+.5*Math.sin(t);
    if (p.pose==='row') {
      for (const side of [1,-1]) put(oars,M.multiplyMatrices(p.boat,oarPose(t/(Math.PI*2)+.25,side,local)));
    } else if (PADDLE[p.pose]) {
      const swing=(beat-.5)*2;
      if (p.pose==='kayak') local.compose(v.set(0,.46,.44),q.setFromEuler(e.set(0,swing*.35,Math.PI/2-swing*.42)),k.set(1,1,1));
      else local.compose(v.set(-.42,p.pose==='board'?.72:.34,.42+swing*-.22),q.setFromEuler(e.set(.18-swing*.5,0,.22)),k.set(1,1,1));
      put(paddles[p.pose],M.multiplyMatrices(matrix,local));
    } else if (p.pose==='fish') {
      local.compose(v.set(-.18,1.08,.42),q.setFromEuler(e.set(-.1*beat,0,0)),k.set(1,1,1));
      put(rod,M.multiplyMatrices(matrix,local));
    }
  }
  const boatM=new THREE.Matrix4(),seatM=new THREE.Matrix4();
  let ice=env.season.ice;
  function update(dt) {
    if (frame++%20===0 || ice!==env.season.ice) {ice=env.season.ice;populate();}
    for (const o of meshes.values()) o.n=0;
    for (const b of boats) {
      const s=b.p.state,far=away(s.x,s.z),every=far>240?6:far>120?3:far>50?2:1;
      // Boats further off think less often and glide between.
      b.due=(b.due ?? 0)+dt;
      b.wait=(b.wait ?? (b.n=++id%6))-1;
      if (b.wait<0) {drive(b,Math.min(.15,b.due));b.due=0;b.wait=every-1;b.gx=b.gz=0;}
      else {b.gx=(b.gx ?? 0)+s.vx*dt;b.gz=(b.gz ?? 0)+s.vz*dt;}
      boatM.compose(v.set(s.x+(b.gx ?? 0),s.y,s.z+(b.gz ?? 0)),q.setFromEuler(e.set(s.pitch,s.yaw,s.roll)),k.set(1,1,1));
      const o=hullOf(b.kind),i=put(o,boatM),lid=lidOf(b.kind);
      if (lid) put(lid,boatM);
      if (i>=0) {o.mesh.instanceColor.setXYZ(i,...b.tint);o.mesh.geometry.attributes.aVariant.array.set([b.variant,0],i*2);}
      if (away(s.x,s.z)<265) for (const p of b.crew) {
        seatM.compose(v.set(p.seat[0],p.seat[1],p.seat[2]),q.setFromEuler(e.set(0,p.seat[3],0)),k.setScalar(p.scale));
        p.boat=p.pose==='row'?boatM.clone():null;
        figure(p,M.multiplyMatrices(boatM,seatM).clone());
      }
    }
    for (const p of people) {
      if (p.kind==='swim') {
        p.yaw+=(Math.hypot(p.x-p.home.x,p.z-p.home.z)>9?Math.sin(Math.atan2(p.home.x-p.x,p.home.z-p.z)-p.yaw)*.6:Math.sin(time.value*.2+p.bob)*.15)*dt;
        const nx=p.x+Math.sin(p.yaw)*p.speed*dt,nz=p.z+Math.cos(p.yaw)*p.speed*dt,w=world.waterAt(nx,nz);
        if (w && w.depth>1.2 && !(frame%6===p.id%6 && (p.wall=blocked(p.x+Math.sin(p.yaw)*1.1,p.z+Math.cos(p.yaw)*1.1,w.y,.7))) && !p.wall) {p.x=nx;p.z=nz;p.y=w.y-.14+Math.sin(time.value*2+p.bob)*.03;} else {p.yaw+=dt*1.5;if (frame%6===p.id%6) p.wall=blocked(p.x+Math.sin(p.yaw)*1.1,p.z+Math.cos(p.yaw)*1.1,p.y,.7);}
        if (frame%34===p.id%34) fx?.ring(p.x+Math.sin(p.yaw)*.6,p.z+Math.cos(p.yaw)*.6,.8,p.y+.14,{alpha:.3});
      } else if (p.kind==='wade' && frame%70===p.id%70) fx?.ring(p.x,p.z,.9,undefined,{alpha:.28});
      m.compose(v.set(p.x,p.y,p.z),q.setFromEuler(e.set(0,p.yaw,0)),k.setScalar(p.scale));
      figure(p,m.clone());
    }
    for (const o of meshes.values()) {
      o.mesh.count=o.n;o.mesh.visible=o.n>0;
      if (!o.n) continue;
      o.mesh.instanceMatrix.needsUpdate=true;
      if (o.mesh.instanceColor) o.mesh.instanceColor.needsUpdate=true;
      for (const [name] of o.attributes) o.mesh.geometry.attributes[name].needsUpdate=true;
    }
  }
  return {update,boats,people,group,
    /** Share bodies with the game: link(actors). The game sees these craft, and they see what it moves. */
    link(actors) {
      link=actors;
      return actors.join('life',(x,z,r,push)=>{
        for (const b of boats) if ((b.body.x-x)**2+(b.body.z-z)**2<(r+b.body.length/2)**2) {
          b.body.owner=b;
          b.body.give ??=(dx,dz,dvx,dvz,dw=0)=>{const h=b.p.state;h.x+=dx;h.z+=dz;h.vx+=dvx;h.vz+=dvz;h.spin+=dw;show(b);};
          b.body.damage ??=amount=>{b.hurt=(b.hurt ?? 0)+amount;};
          push(b.body);
        }
        for (const p of people) if (p.kind!=='dock' && (p.x-x)**2+(p.z-z)**2<(r+1)**2) {
          p.body ??={kind:'swimmer',life:true,length:p.kind==='swim'?1.5:.6,width:.5,height:p.kind==='swim'?.35:1.4,mass:75,wy:0,give(dx,dz,dvx,dvz) {p.x+=dx;p.z+=dz;p.kvx=dvx;p.kvz=dvz;if (p.home) {p.home.x+=dx;p.home.z+=dz;}}};
          Object.assign(p.body,{x:p.x,y:p.kind==='swim'?p.y-.15:p.y,z:p.z,yaw:p.yaw,vx:0,vz:0,r:.3});
          push(p.body);
        }
      });
    },
    /** Boats near a point that somebody could get into. */
    each(x,z,r,push) {for (const b of boats) if (Math.hypot(b.body.x-x,b.body.z-z)<r+b.body.length/2) {b.body.owner=b;push(b.body);}},
    /** Hand one over: it leaves here; its people go into the water. Returns what it was, or null. */
    release(body) {
      const b=body.owner,i=boats.indexOf(b);
      if (i<0) return null;
      boats.splice(i,1);
      const s=b.p.state,w=world.waterAt(s.x,s.z);
      b.crew.forEach((c,k)=>{
        const a=s.yaw+(k%2?-1:1)*Math.PI/2,x=s.x+Math.sin(a)*(b.p.size.b/2+.9),z=s.z+Math.cos(a)*(b.p.size.b/2+.9)+k*.8,q=world.waterAt(x,z);
        if (!q) return;
        const swims=q.depth>1.3;
        Object.assign(c,{pose:swims?'swim':'wade',x,z,y:swims?q.y-.14:q.y-Math.min(1.15,q.depth),yaw:a,kind:swims?'swim':'wade',home:{x:x+Math.sin(a)*12,z:z+Math.cos(a)*12},speed:swims?.8:0,bob:k,seat:null});
        people.push(c);
        fx?.splash(x,z,.8,q.y);
      });
      return {kind:b.kind,x:s.x,y:w?.y ?? s.y,z:s.z,yaw:s.yaw,vx:s.vx,vz:s.vz,tint:b.tint,variant:b.variant};
    },
    reset() {boats.length=people.length=0;seeded=false;},
    dispose() {scene.remove(group);for (const o of meshes.values()) {o.mesh.geometry.dispose();o.mesh.dispose();}}};
}
