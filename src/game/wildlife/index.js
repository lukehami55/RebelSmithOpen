// Small life round the player. Self-contained: the lead creates one and calls update.
//   const wildlife=createWildlife({scene,world,env,quality});
//   wildlife.update(dt,time,camera,events);   events (optional): the game's emitter, and/or {threats:[{x,y,z,speed}]}
//   wildlife.dispose();
// Animals arrive and leave only where the camera cannot see them, or beyond the distance they can be made out.
import * as THREE from 'three';
import {hashPoint,rng} from '../../core/rng.js';
import {census,survey,treeNear} from './habitat.js';
import {animalMaterial,Herd,SHAPES} from './models.js';
import {GROUND,makeGround,stepGround} from './ground.js';
import {BIRDS,makeBird,roost,stepBird} from './birds.js';
import {butterflyAt,eachButterfly,Fireflies} from './small.js';

const SCALE={low:.5,balanced:1,high:1.35},LOUD={shot:65,explosion:140,crash:38,impact:12,horn:30,wreck:50};
const FOWL=new Set(['duck','goose']);
const FLOCK={songbird:4,pigeon:6,gull:2,duck:3,goose:4};

export function createWildlife({scene,world,env,quality='balanced'}) {
  const scale=SCALE[quality] ?? 1,material=animalMaterial();
  let R,arrival=0,visit=0;
  const herds={squirrel:new Herd(scene,SHAPES.squirrel(),material,24,'squirrel'),rabbit:new Herd(scene,SHAPES.rabbit(),material,14,'rabbit'),
    deer:new Herd(scene,SHAPES.deer(),material,8,'deer'),bird:new Herd(scene,SHAPES.bird(),material,64,'bird'),fowl:new Herd(scene,SHAPES.fowl(),material,28,'fowl'),butterfly:new Herd(scene,SHAPES.butterfly(),material,48,'butterfly')};
  const fireflies=new Fireflies(scene,170,env);
  // Soft contact under everything that stands.
  const disc=new THREE.CircleGeometry(1,12).rotateX(-Math.PI/2),alpha=new Float32Array(disc.getAttribute('position').count*4);
  alpha[3]=.5; // dark in the middle, nothing at the rim
  disc.setAttribute('color',new THREE.BufferAttribute(alpha,4));
  const blob=new THREE.InstancedMesh(disc,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),96);
  Object.assign(blob,{count:0,frustumCulled:false,name:'wildlife:contact',renderOrder:2});
  scene.add(blob);

  const ground=[],birds=[],noises=[],flushed=new Map();
  const frustum=new THREE.Frustum(),vp=new THREE.Matrix4(),sphere=new THREE.Sphere(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),p=new THREE.Vector3(),s=new THREE.Vector3();
  const ux=new THREE.Vector3(),uy=new THREE.Vector3(),uz=new THREE.Vector3(),eye=new THREE.Vector3(),last=new THREE.Vector3(),fly={x:0,z:0,h:0,yaw:0,flap:0},tint=[0,0,0];
  let place=null,want={},surveyed=-1,at=[1e9,1e9],heard=null,camSpeed=0,threats=[],flockId=0,region=null,ms=0;

  const listen=events=>{
    if (heard===events || typeof events?.on!=='function') return;
    heard=events;
    for (const [type,reach] of Object.entries(LOUD)) events.on(type,d=>{if (d && Number.isFinite(d.x)) noises.push({x:d.x,y:d.y ?? 0,z:d.z,reach,speed:20,loud:true,t:.5});});
  };
  /** The nearest thing that frightens an animal here, or null. */
  function threatNear(x,y,z,alarm) {
    let best=null,close=1;
    const test=(t,reach)=>{const d=Math.hypot(t.x-x,((t.y ?? y)-y)*.8,t.z-z)/reach;if (d<close) {close=d;best=t;}};
    for (const t of threats) test(t,alarm*(1+Math.min(1.6,(t.speed ?? 0)*.09)));
    for (const n of noises) test(n,n.reach);
    return best;
  }
  const seen=(x,y,z,r,far)=>{
    if (Math.hypot(x-eye.x,y-eye.y,z-eye.z)>far) return false;
    sphere.center.set(x,y,z);sphere.radius=r;
    return frustum.intersectsSphere(sphere);
  };

  function refresh() {
    place=survey(world,eye.x,eye.z);
    region=world.region ?? world.tiles?.values?.().next?.().value?.region ?? null;
    const night=env?.uNight?.value ?? 0,lon=region?.lon ?? -90;
    want=census({...place,night,day:Math.max(0,1-night*1.4),east:lon>-101,arid:Boolean(region?.arid),warm:Boolean(region?.warm),
      dawn:env?.uSun?.value?.x>0,snow:env?.uSnow?.value,tempC:env?.season?.tempC},scale);
  }
  // A spot in a ring round the eye that the camera is not looking at.
  function hidden(near,far,high) {
    const a=R()*6.283,d=near+(far-near)*Math.sqrt(R()),x=eye.x+Math.sin(a)*d,z=eye.z+Math.cos(a)*d,g=world.groundAt(x,z);
    if (!g || g.provisional || seen(x,g.y+1,z,high+2.5,1e9)) return null;
    return {x,z,g};
  }
  function arrive() {
    for (const kind of Object.keys(GROUND)) {
      const spec=GROUND[kind],have=ground.filter(a=>a.kind===kind).length;
      if (have>=(want[kind] ?? 0)) continue;
      const spot=hidden(kind==='deer'?34:15,spec.see*.72,2);
      if (!spot || spot.g.surface!=='ground' || world.waterAt?.(spot.x,spot.z)) continue;
      const cls=world.coverAt?.(spot.x,spot.z)?.class;
      if (!cls || kind==='deer' && ![2,3,5].includes(cls) || kind==='rabbit' && cls===3) continue;
      if (kind==='squirrel' && !treeNear(world,spot.x,spot.z,15)) continue;
      if (threatNear(spot.x,spot.g.y,spot.z,spec.alarm)) continue;
      ground.push(makeGround(kind,spot.x,spot.g.y,spot.z,R));
    }
    for (const kind of Object.keys(BIRDS)) {
      const have=birds.reduce((n,b)=>n+Number(b.kind===kind),0);
      if (have>=(want[kind] ?? 0)) continue;
      const spec=BIRDS[kind],spot=hidden(16,spec.see*.7,kind==='gull'?40:4);
      if (!spot) continue;
      const first=roost(kind,world,spot.x,spot.z,R);
      if (!first || seen(first.x,first.y,first.z,2,1e9) || threatNear(first.x,first.y,first.z,spec.alarm)) continue;
      const flock=++flockId,n=Math.min(want[kind]-have,1+Math.floor(R()*FLOCK[kind]));
      for (let k=0;k<n;k++) {
        const r=k?roost(kind,world,first.x+(R()-.5)*4,first.z+(R()-.5)*4,R):first;
        if (!r || seen(r.x,r.y,r.z,1.5,1e9) || birds.some(b=>Math.hypot(b.x-r.x,b.z-r.z,b.y-r.y)<spec.size*.65)) continue;
        birds.push(Object.assign(makeBird(kind,r.x,r.y,r.z,r.state,R,flock),r.yaw!==undefined?{yaw:r.yaw}:{}));
      }
    }
  }
  function leave(list,specs,time) {
    const counts={};
    for (let i=list.length-1;i>=0;i--) {
      const a=list[i],spec=specs[a.kind],d=Math.hypot(a.x-eye.x,a.z-eye.z);
      counts[a.kind]=(counts[a.kind] ?? 0)+1;
      const unseen=!seen(a.x,a.y,a.z,1.2,spec.see);
      if (!unseen) a.lastSeen=time;
      // A glance away while the census changes should not erase a flock.
      const stale=a.lastSeen==null || time-a.lastSeen>8 || time<a.lastSeen;
      if (a.gone || unseen && (d>spec.keep || stale && counts[a.kind]>(want[a.kind] ?? 0) || a.state==='fly' && a.timer<-4)) {list[i]=list.at(-1);list.pop();}
    }
  }

  function pose(a,lift,tilt) {
    e.set(tilt,a.yaw,a.roll ?? 0);q.setFromEuler(e);
    p.set(a.x,a.y+lift,a.z);s.setScalar(a.size);
    return m.compose(p,q,s);
  }
  function draw(time) {
    for (const h of Object.values(herds)) h.begin();
    let spots=0;
    const shade=(x,y,z,r)=>{if (spots<96) {s.set(r,1,r);m.compose(p.set(x,y+.012,z),q.identity(),s);blob.setMatrixAt(spots++,m);}};
    for (const a of ground) {
      const spec=GROUND[a.kind];
      if (!seen(a.x,a.y,a.z,2,spec.see)) continue;
      tint.fill(a.tint);
      if (a.state==='climb' || a.state==='cling' || a.state==='descend') {
        // Belly to the bark, nose up or down the trunk.
        const down=a.state==='descend'?-1:1;
        uy.set(Math.sin(a.angle),0,Math.cos(a.angle));uz.set(0,down,0);ux.crossVectors(uy,uz);
        m.makeBasis(ux,uy,uz).scale(s.setScalar(a.size)).setPosition(a.x,a.y,a.z);
        herds[a.kind].add(m,tint,a.phase,a.gait,0,0);
        continue;
      }
      herds[a.kind].add(pose(a,a.lift ?? 0,-(a.pitch ?? 0)*(a.kind==='deer' && !a.lift?-1:1)),tint,a.phase,a.gait,0,0);
      shade(a.x,a.y,a.z,(a.kind==='deer'?.75:a.kind==='rabbit'?.24:.17)*a.size);
    }
    for (const b of birds) {
      const spec=BIRDS[b.kind];
      if (b.hidden || !seen(b.x,b.y,b.z,1.2,spec.see)) continue;
      herds[FOWL.has(b.kind)?'fowl':'bird'].add(pose(b,0,b.pitch),b.tint,b.phase,b.gait,b.wing,Math.max(0,Math.min(1,b.open)));
      if (b.state==='stand' || b.state==='walk') shade(b.x,b.y-.1*b.size,b.z,.2*b.size);
    }
    if (want.butterfly>0) eachButterfly(eye,Math.min(1,want.butterfly/10),(x,z)=>{const c=world.coverAt?.(x,z)?.class;return c===2 || c===7 || c===1 && (Math.floor(x)+Math.floor(z))%3===0;},f=>{
      butterflyAt(f,time,fly);
      const g=world.groundAt(fly.x,fly.z);
      if (!g) return;
      e.set(-.15,fly.yaw,0);q.setFromEuler(e);p.set(fly.x,g.y+fly.h,fly.z);s.setScalar(f.s*1.25*f.fade);
      herds.butterfly.add(m.compose(p,q,s),f.tint,0,0,fly.flap,1);
    });
    for (const h of Object.values(herds)) h.end();
    blob.count=spots;blob.visible=spots>0;
    if (spots) blob.instanceMatrix.needsUpdate=true;
  }

  return {
    ground,birds,
    get stats() {return {ground:ground.length,birds:birds.length,want,place,ms};},
    update(dt,time,camera,events=null) {
      const started=performance.now();
      listen(events);
      eye.setFromMatrixPosition(camera.matrixWorld);
      if (!R || Math.hypot(eye.x-last.x,eye.z-last.z)>150) {
        ground.length=birds.length=noises.length=0;flushed.clear();surveyed=-1;camSpeed=0;
        R=rng(hashPoint(eye.x,eye.z,++visit+Math.floor(time)));arrival=0;
      }
      else camSpeed+=(eye.distanceTo(last)/Math.max(.001,dt)-camSpeed)*Math.min(1,dt*4);
      last.copy(eye);
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth);
      for (let i=noises.length-1;i>=0;i--) if ((noises[i].t-=dt)<=0) noises.splice(i,1);
      threats=[{x:eye.x,y:eye.y-1,z:eye.z,speed:camSpeed},...(events?.threats ?? [])];
      if (surveyed<0 || time-surveyed>4 || time<surveyed || Math.hypot(eye.x-at[0],eye.z-at[1])>30) {surveyed=time;at=[eye.x,eye.z];refresh();}
      const low=eye.y-(world.groundAt(eye.x,eye.z)?.y ?? eye.y)<90;
      // Sample at irregular time intervals independent of render frame rate.
      arrival-=dt;
      if (low && arrival<=0) {arrive();arrival=.09+.28*R();}
      const ctx={world,R,threatNear,time,flushed};
      const step=Math.min(dt,.05);
      for (const a of ground) stepGround(a,step,ctx);
      for (const b of birds) stepBird(b,step,ctx);
      for (const [k,v] of flushed) if (time>v.t+.35 || time<v.t) flushed.delete(k);
      leave(ground,GROUND,time);leave(birds,BIRDS,time);
      draw(time);
      const night=env?.uNight?.value ?? 0,dusk=Math.max(0,Math.min(1,(night-.3)/.25));
      fireflies.update(eye,time,dusk,world,want.firefly ?? 0);
      ms+=(performance.now()-started-ms)*.05;
    },
    dispose() {
      for (const h of Object.values(herds)) h.dispose();
      fireflies.dispose();material.dispose();blob.geometry.dispose();blob.material.dispose();blob.dispose();blob.removeFromParent();
    },
  };
}
