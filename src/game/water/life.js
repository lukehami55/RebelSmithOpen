// What moves on the water: boats under way with their wakes, paddlers, anglers on docks,
// swimmers off beaches. Suited to the size of the water; they come and go out of sight.
//   const life=createWaterLife({scene,world,camera,assets,fx,time,density:1});
//   life.update(dt)   life.boats -> the moving craft (for bullets, sounds, boarding)
import * as THREE from 'three';
import {rng} from '../../core/rng.js';
import {boatGeometry,floatMaterial} from '../../gen/water/prototypes.js';
import {withDissolve} from '../../render/instancer.js';
import {sampleLattice} from '../../world/water-query.js';
import {createBoatPhysics} from './boats.js';
import {POSES,figureSet} from './figures.js';

const CAP=14,FAR=430,NEAR_FIGURES=['man2','woman1'];
const HULLS=[[1,1,1],[1,1,1],[.12,.16,.3],[.5,.07,.06],[.08,.2,.24],[.3,.32,.34]],CRAFT=[[.75,.2,.05],[.82,.6,.06],[.1,.36,.12],[.06,.2,.42],[.62,.07,.08]];
const SHIRTS=[[.85,.85,.85],[.1,.16,.34],[.62,.12,.08],[.12,.35,.2],[.8,.45,.1],[.34,.4,.5],[.8,.72,.2],[.1,.45,.5]];
// Who sits where in each craft: [pose, x, y, z, yaw]; first one drives.
const CREW={
  runabout:[['sit',.5,.5,-.35,0],['sit',-.5,.5,-.35,0],['sit',0,.48,-2,0]],pontoon:[['sit',.7,.86,-1.05,0],['sit',-.85,.84,1.6,1.5],['sit',.85,.84,1.9,-1.5]],fishing:[['sit',0,.74,-1.75,0],['fish',.1,.48,1.2,.9]],
  cruiser:[['sit',.6,1.95,.1,0],['sit',-.4,1.5,-4.2,0]],jetski:[['sit',0,.82,-.45,0]],kayak:[['kayak',0,.1,-.1,0]],canoe:[['canoe',0,.28,-1.5,0],['canoe',0,.28,1.2,0]],paddleboard:[['board',0,.1,-.1,0]],sailboat:[['sit',.55,1.1,-2.6,-1.4]],rowboat:[['sit',0,.36,-.15,Math.PI]],
};
const PADDLE={kayak:'kayak',canoe:'canoe',board:'board'};

export function createWaterLife({scene,world,camera,assets,fx,time,density=1}) {
  const R=rng(5150),r=(a,b)=>a+R()*(b-a),group=new THREE.Group(),boats=[],people=[],meshes=new Map();
  group.name='Water life';
  scene.add(group);
  let figures=null,frame=0,seeded=false,id=0;
  assets?.load('people.glb').then(gltf=>{if (gltf) figures=NEAR_FIGURES.map(name=>figureSet(gltf,name,time));});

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
  const hullOf=kind=>meshes.get(`boat:${kind}`) ?? instanced(`boat:${kind}`,boatGeometry(kind),hullMaterial,[['aVariant',2]]);
  const figureOf=(who,pose)=>instanced(`fig:${who}:${pose}`,figures[who].geometry[pose],figures[who].material(POSES[pose].rate),[['aPhase',2],['aShirt',3]]);
  const paddles={};
  for (const [pose,long,both] of [['kayak',2.1,true],['canoe',1.35,false],['board',1.75,false]]) {
    const shaft=new THREE.CylinderGeometry(.015,.015,long,5),blade=s=>new THREE.BoxGeometry(.17,.42,.014).translate(0,s*(long/2+.16),0);
    const list=[shaft,blade(-1),...(both?[blade(1)]:[])],p=[],n=[],idx=[];
    for (const g of list) {const o=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);idx.push(...[...g.index.array].map(i=>i+o));}
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(idx);
    paddles[pose]=instanced(`paddle:${pose}`,g,plain,[]);
  }
  const rodG=new THREE.CylinderGeometry(.004,.013,2.1,4).translate(0,1.05,0).rotateX(.75),rod=instanced('rod',rodG,plain,[]);

  // --- where ----------------------------------------------------------------
  const frustum=new THREE.Frustum(),pv=new THREE.Matrix4(),ball=new THREE.Sphere();
  const inView=(x,y,z,radius=5)=>{ball.center.set(x,y,z);ball.radius=radius;return frustum.intersectsSphere(ball);};
  const away=(x,z)=>Math.hypot(x-camera.position.x,z-camera.position.z);
  function spots(type) {
    const out=[];
    for (const t of world.tiles.values()) for (const s of t.meta.water?.spots ?? []) if (s.type===type) out.push(s);
    return out;
  }
  const shoreAt=(x,z)=>{const t=world.tileAt(x,z),m=t?.meta.waterBodies,q=m?sampleLattice(m,t.bounds,x,z):null;return q?q.distance:99;};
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
    const kind=chooseKind(s);
    if (boats.some(b=>Math.hypot(b.p.state.x-s.x,b.p.state.z-s.z)<30)) return;
    const p=createBoatPhysics(world,{kind});
    p.place(s.x,s.z,R()*6.28);
    const crew=(CREW[kind] ?? []).filter((_,i)=>i===0 || R()<.6).map(([pose,x,y,z,yaw])=>person(pose,{seat:[x,y,z,yaw]}));
    const tints=/kayak|canoe|paddle/.test(kind)?CRAFT:HULLS,slow=/kayak|canoe|paddle|rowboat|sailboat/.test(kind);
    boats.push({id:`life${++id}`,kind,p,crew,tint:tints[Math.floor(R()*tints.length)],variant:Math.floor(R()*6),throttle:slow?r(.55,.9):kind==='fishing' && R()<.6?0:r(.25,.85),steer:0,turn:0,rest:0,wander:R()*6.28,slow});
  }
  function standOn(s,pose) {
    if (people.some(q=>Math.hypot(q.x-s.x,q.z-s.z)<6)) return;
    people.push(person(pose,{x:s.x,y:s.y,z:s.z,yaw:s.yaw ?? 0,kind:'dock'}));
  }
  function enterWater(s) {
    const out=r(4,14),x=s.x+s.nx*out+r(-8,8)*s.nz,z=s.z+s.nz*out-r(-8,8)*s.nx,w=world.waterAt(x,z);
    if (!w || w.depth<.35) return;
    const swims=w.depth>1.3;
    people.push(person(swims?'swim':'wade',{x,z,y:swims?w.y-.14:w.y-Math.min(1.15,w.depth),yaw:R()*6.28,kind:swims?'swim':'wade',home:{x,z},speed:swims?r(.4,.7):0,bob:R()*6.28}));
  }

  // --- each frame ------------------------------------------------------------
  function populate() {
    pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    for (let i=boats.length-1;i>=0;i--) {const {x,y,z}=boats[i].p.state,d=away(x,z);if (d>FAR+60 || d>FAR*.95 && !inView(x,y,z,8) || !world.tileAt(x,z)) boats.splice(i,1);}
    for (let i=people.length-1;i>=0;i--) {const q=people[i],d=away(q.x,q.z);if (d>330 || d>270 && !inView(q.x,q.y,q.z,4) || !world.tileAt(q.x,q.z)) people.splice(i,1);}
    const open=spots('open');
    if (open.length) {
      const want=Math.min(11,Math.round(Math.min(11,1+open.length*.12)*density));
      for (let k=0;k<(seeded?2:30) && boats.length<want;k++) {const s=open[Math.floor(R()*open.length)];if (hidden(s)) launch(s);}
    }
    const docks=spots('dock'),beaches=spots('beach');
    const anglers=Math.min(6,Math.ceil(docks.length*.12*density)),bathers=Math.min(12,Math.round(beaches.length*.35*density));
    const close=s=>away(s.x,s.z)<260 && hidden(s);
    for (let k=0;k<(seeded?1:14) && people.filter(q=>q.kind==='dock').length<anglers && docks.length;k++) {const s=docks[Math.floor(R()*docks.length)];if (close(s)) standOn(s,'fish');}
    for (let k=0;k<(seeded?1:24) && people.filter(q=>q.kind!=='dock').length<bathers && beaches.length;k++) {const s=beaches[Math.floor(R()*beaches.length)];if (close(s)) enterWater(s);}
    if (open.length || docks.length || beaches.length) seeded=true;
  }
  function drive(b,dt) {
    const s=b.p.state;
    b.wander+=dt*r(-.6,.6);
    b.turn-=dt;
    if (b.turn<=0) {
      b.turn=.22;
      const look=b.slow?14:24+s.speed*2.2,probe=a=>{let worst=99;for (const k of [.4,.75,1]) {const x=s.x+Math.sin(s.yaw+a)*look*k,z=s.z+Math.cos(s.yaw+a)*look*k,c=-shoreAt(x,z);worst=Math.min(worst,c);if (worst>3 && (world.colliders(x,z,3) ?? []).some(q=>q.y1>s.y+.1 && q.y0<s.y+1)) worst=1;}return worst;};
      const need=b.slow?3.5:9,ahead=probe(0);
      if (ahead>need) b.steer=Math.sin(b.wander)*.28;
      else {const l=probe(.75),q=probe(-.75);b.steer=l>q?-1:1;b.tight=Math.max(0,1-ahead/need);}
      if (ahead>need) b.tight=0;
      if (!b.slow && R()<.006) b.throttle=r(.2,.9);
    }
    // Steer is positive to starboard in the physics; yaw grows to port.
    b.p.update(dt,{throttle:b.throttle*(1-.65*(b.tight ?? 0)),steer:b.steer});
    fx?.wake(b.id,s.x,s.z,s.yaw,b.kind==='paddleboard' || b.kind==='kayak' || b.kind==='canoe'?s.speed*.6:s.speed,b.p.size.b*.5,s.y);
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
    if (PADDLE[p.pose]) {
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
  function update(dt) {
    if (frame++%20===0) populate();
    for (const o of meshes.values()) o.n=0;
    for (const b of boats) {
      const s=b.p.state,far=away(s.x,s.z),every=far>240?6:far>120?3:far>50?2:1;
      // Boats further off think less often and glide between.
      b.due=(b.due ?? 0)+dt;
      b.wait=(b.wait ?? (b.n=++id%6))-1;
      if (b.wait<0) {drive(b,Math.min(.15,b.due));b.due=0;b.wait=every-1;b.gx=b.gz=0;}
      else {b.gx=(b.gx ?? 0)+s.vx*dt;b.gz=(b.gz ?? 0)+s.vz*dt;}
      boatM.compose(v.set(s.x+(b.gx ?? 0),s.y,s.z+(b.gz ?? 0)),q.setFromEuler(e.set(s.pitch,s.yaw,s.roll)),k.set(1,1,1));
      const o=hullOf(b.kind),i=put(o,boatM);
      if (i>=0) {o.mesh.instanceColor.setXYZ(i,...b.tint);o.mesh.geometry.attributes.aVariant.array.set([b.variant,0],i*2);}
      if (away(s.x,s.z)<265) for (const p of b.crew) {
        seatM.compose(v.set(p.seat[0],p.seat[1],p.seat[2]),q.setFromEuler(e.set(0,p.seat[3],0)),k.setScalar(p.scale));
        figure(p,M.multiplyMatrices(boatM,seatM).clone());
      }
    }
    for (const p of people) {
      if (p.kind==='swim') {
        p.yaw+=(Math.hypot(p.x-p.home.x,p.z-p.home.z)>9?Math.sin(Math.atan2(p.home.x-p.x,p.home.z-p.z)-p.yaw)*.6:Math.sin(time.value*.2+p.bob)*.15)*dt;
        const nx=p.x+Math.sin(p.yaw)*p.speed*dt,nz=p.z+Math.cos(p.yaw)*p.speed*dt,w=world.waterAt(nx,nz);
        if (w && w.depth>1.2) {p.x=nx;p.z=nz;p.y=w.y-.14+Math.sin(time.value*2+p.bob)*.03;} else p.yaw+=dt*1.5;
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
    reset() {boats.length=people.length=0;seeded=false;},
    dispose() {scene.remove(group);for (const o of meshes.values()) {o.mesh.geometry.dispose();o.mesh.dispose();}}};
}
