// Boats that move: the one being driven, those left behind, moored ones that were bumped. A moored boat is
// its tile's until something takes it (core/actors.js); then the water kit's hull physics moves it, its
// lines hold it if it was tied, and it stays where it is left. Seen by the rest of the game as one more vehicle.
import * as THREE from 'three';
import {boatGeometry} from '../gen/water/prototypes.js';
import {moves} from '../render/moving.js';
import {bindMoorings,frozenAt,syncMoorings} from '../render/water-occupancy.js';
import {seatOf} from './water/seats.js';
import {hullOverlap} from './water/hulls.js';
import {insideRing} from './physics/shapes.js';
import {clamp,damp,wrap} from './core/math.js';

const CAP=20,KEEP=14,NO_KIT={createBoatPhysics:null};
const POWER=/runabout|cruiser|pontoon|fishing|jetski/,DECK={runabout:.45,pontoon:.63,fishing:.3,cruiser:1.05,sailboat:.72,rowboat:.2,canoe:.12,kayak:.22,paddleboard:.1,jetski:.95};
const centre=c=>[c.x ?? c.ring.reduce((t,r)=>t+r[0],0)/c.ring.length,c.z ?? c.ring.reduce((t,r)=>t+r[1],0)/c.ring.length];

export function createBoats({scene,world,effects,events,kit=NO_KIT,actors,camera=null}) {
  const boats=[],pools=new Map();
  const unbind=bindMoorings(world.source,actors);
  function reconcile(x,z) {
    const tile=world.tileAt?.(x,z);
    if (tile) syncMoorings(world.source,tile);
  }
  let active=null,serial=0,life=null;
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),p=new THREE.Vector3(),s=new THREE.Vector3(),color=new THREE.Color(),none=new THREE.Matrix4().makeScale(0,0,0);

  // Their shadows go with them in the far maps too.
  const float=new THREE.Group();
  float.name='Boats';scene.add(float);
  const afloat=moves(float,push=>{for (const b of boats) push(b.state.x,b.state.y+b.look.box.max.y*.5,b.state.z,b.spec.length*.75+b.look.box.max.y*.5);},{wide:true});
  // One instanced mesh per kind, so a boat costs a slot and not a draw.
  function pool(kind) {
    if (pools.has(kind)) return pools.get(kind);
    const proto=world.source.instancer?.prototypes[kind];
    if (!proto) return null;
    const variant=new THREE.InstancedBufferAttribute(new Float32Array(CAP*2),2),meshes=(proto.parts ?? [proto]).map(part=>{
      // Rowed boats have their oars out: the shipped pair is not drawn with them.
      const g=kind==='boat.rowboat' && part.renderOrder===undefined?boatGeometry('rowed'):part.geometry.clone();
      g.setAttribute('aVariant',variant);
      const mesh=new THREE.InstancedMesh(g,part.material,CAP);
      mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(CAP*3).fill(1),3);
      for (let k=0;k<CAP;k++) mesh.setMatrixAt(k,none);
      Object.assign(mesh,{frustumCulled:false,castShadow:part.castShadow!==false,receiveShadow:true,count:0,name:kind,renderOrder:part.renderOrder ?? 0});
      float.add(mesh);
      return mesh;
    });
    const box=new THREE.Box3();
    for (const mesh of meshes) {mesh.geometry.computeBoundingBox();box.union(mesh.geometry.boundingBox);}
    const entry={meshes,variant,box,used:new Array(CAP).fill(null)};
    pools.set(kind,entry);
    return entry;
  }
  function draw(boat,matrix) {
    const {look,slot}=boat;
    for (const mesh of look.meshes) {mesh.setMatrixAt(slot,matrix);mesh.instanceMatrix.needsUpdate=true;mesh.count=Math.max(mesh.count,slot+1);}
  }

  /** A boat of its own. row: an instance row; key: the static instance it was, if any. */
  function create(kind,row,{key=null,tied=false,vx=0,vz=0}={}) {
    const look=pool(kind);
    if (!look || !kit.createBoatPhysics) return null;
    let slot=look.used.indexOf(null);
    if (slot<0) {
      const old=boats.filter(b=>b.kind===kind && b!==active).sort((a,b)=>far(b)-far(a))[0];
      if (!old) return null;
      retire(old);
      slot=look.used.indexOf(null);
    }
    const name=kind.replace(/^boat\./,''),hull=kit.createBoatPhysics(world,{kind:name}),b=hull.state,size=hull.size,axes=new Float64Array(9),seat=seatOf(name),id=`boat${++serial}`;
    hull.place(row[0],row[2],row[3]);
    if (row[11]>0 || Math.abs(b.y-row[1])<.1) b.y=row[1];
    b.vx=vx;b.vz=vz;
    look.variant.setXY(slot,row[7],0);look.variant.needsUpdate=true;
    for (const mesh of look.meshes) {mesh.setColorAt(slot,color.setRGB(row[8],row[9],row[10]));mesh.instanceColor.needsUpdate=true;}
    const spec={length:size.l,width:size.b,height:clamp(look.box.max.y,.6,2.6),cg:0,zc:0,cgz:0,mass:hull.mass,voice:/jetski|runabout|cruiser/.test(name)?'eight':'four',eye:[seat.hip[0],seat.hip[1]+.68,seat.hip[2]+.05],hood:[0,look.box.max.y*.5+.5,size.l*.25],oars:!POWER.test(name),boat:true};
    const state={x:b.x,y:b.y,z:b.z,vx,vy:0,vz,qx:0,qy:0,qz:0,qw:1,speed:0,forward:0,lateral:0,rpm:850,gear:1,throttle:0,brake:0,nitro:0,boosting:false,grounded:0,airTime:0,upY:1,accel:[0,0,0],wheels:[],handbrake:false,recovered:0};
    const body={kind:'boat',isPlayer:true,x:b.x,y:b.y-.2,z:b.z,yaw:b.yaw,vx,vz,wy:0,length:size.l,width:size.b,height:.2+(size.h ?? .4),deck:b.y+(DECK[name] ?? .4),mass:hull.mass};
    const good={x:b.x,z:b.z,yaw:b.yaw};
    let health=100,wrecked=false,sink=0,burn=0,steer=0,pull=0;
    const boat={id,kind,name,key,spec,state,hull,look,slot,seat,body,row,hero:false,boat:true,type:name,fire:{lit:0,after:0},shake:0,surface:'water',tied:tied?{x:row[0],z:row[2],yaw:row[3]}:null,age:0,
      view:state,car:{axes,impulse(jx,jy,jz) {b.vx+=jx/hull.mass;b.vz+=jz/hull.mass;b.spin+=(Math.random()-.5)*Math.min(1.2,Math.hypot(jx,jz)/hull.mass*.4);boat.wake=2;}},model:{eye:{x:spec.eye[0],y:spec.eye[1],z:spec.eye[2]},hood:{x:0,y:spec.hood[1],z:spec.hood[2]}},
      heading:()=>b.yaw,slideAmount:()=>0,still:0,wake:1,
      get health() {return health;},set health(v) {health=v;},
      get wrecked() {return wrecked;},
      get steer() {return steer;},
      get stroke() {return pull;},
      damage(amount) {
        if (world.kidsMode || wrecked) return;
        health-=amount/(hull.mass>1000?1.6:1);boat.wake=2;
        if (health<=0) boat.explode();
      },
      crush() {},
      explode() {
        if (wrecked) return;
        wrecked=true;health=0;boat.tied=null;
        if (POWER.test(name)) {effects.explosion?.(b.x,b.y+.5,b.z,5,{kind:'fuel'});events.emit('boom',{x:b.x,y:b.y,z:b.z,big:false});burn=1;}
        else effects.splinters?.(b.x,b.y+.3,b.z,1.2);
        events.emit('splash',{x:b.x,y:b.level ?? b.y,z:b.z,speed:8,size:size.b});
        events.emit('wreck',{x:b.x,y:b.y+.3,z:b.z,vehicle:boat,quiet:!POWER.test(name)});
      },
      step(dt,input,on,others) {
        const vx0=b.vx,vz0=b.vz;
        boat.age+=dt;
        const want=on && !wrecked?input.steer ?? 0:0;
        steer=damp(steer,want,6,dt);
        if (!wrecked) {
          const go=on?{throttle:clamp((input.throttle ?? 0)*(input.boost?1:.85)-(input.brake || input.handbrake?.3*Math.sign(state.forward):0),-.4,1),steer:want}:{};
          if (boat.tied) { // lines give a little, then draw it back
            const dx=boat.tied.x-b.x,dz=boat.tied.z-b.z,d=Math.hypot(dx,dz),k=d>.12?(d-.12)*1.6:0;
            if (d>9) boat.tied=null;
            else {b.vx+=dx/(d || 1)*k*dt-b.vx*.5*dt;b.vz+=dz/(d || 1)*k*dt-b.vz*.5*dt;b.spin+=(wrap(boat.tied.yaw-b.yaw)*.8-b.spin*1.1)*dt;}
          }
          hull.update(dt,go,others);
          if (b.afloat && !b.aground && world.tileAt?.(b.x,b.z)) {good.x=b.x;good.z=b.z;good.yaw=b.yaw;}
          pull+=on && spec.oars?(Math.abs(input.throttle ?? 0)*.62+Math.abs(want)*.25)*dt:0;
        } else {
          sink+=dt;b.vx*=1-dt*.8;b.vz*=1-dt*.8;b.x+=b.vx*dt;b.z+=b.vz*dt;
          b.y-=dt*(.04+sink*.05);b.roll=damp(b.roll,.5,.4,dt);b.pitch=damp(b.pitch,-.22,.3,dt);
          if (burn>0 && sink<7) {burn-=dt*.14;effects.blaze?.(boat,{x:b.x,y:b.y+.5,z:b.z,fx:Math.sin(b.yaw),fz:Math.cos(b.yaw),length:size.l*.5,width:size.b*.6,height:.3,k:Math.max(0,burn),t:sink},dt);effects.column?.(boat,{x:b.x,y:b.y+1,z:b.z,size:1.6,k:Math.max(0,burn)},dt);}
        }
        e.set(b.pitch,b.yaw,b.roll);q.setFromEuler(e);
        Object.assign(state,{x:b.x,y:b.y,z:b.z,vx:b.vx,vz:b.vz,qx:q.x,qy:q.y,qz:q.z,qw:q.w,speed:Math.hypot(b.vx,b.vz),forward:b.vx*Math.sin(b.yaw)+b.vz*Math.cos(b.yaw)});
        state.throttle=on?Math.abs(input.throttle ?? 0):0;state.gear=state.forward<-.3?-1:1;
        state.rpm=spec.oars?600:900+4200*Math.min(1,state.throttle*.5+state.speed/22);
        state.accel[0]=(b.vx-vx0)/Math.max(dt,1e-3);state.accel[2]=(b.vz-vz0)/Math.max(dt,1e-3);
        m.makeRotationFromQuaternion(q);
        const t=m.elements;
        for (let k=0;k<9;k++) axes[k]=t[(k/3|0)*4+k%3];
        m.compose(p.set(b.x,b.y,b.z),q,s.set(row[4] || 1,row[5] || 1,row[6] || 1));
        draw(boat,m);
        Object.assign(body,{x:b.x,y:b.y-.2,z:b.z,yaw:b.yaw,vx:b.vx,vz:b.vz,wy:b.spin,deck:b.y+(DECK[name] ?? .4),speed:state.speed});
        if (wrecked) return;
        const vx=b.vx-b.flowX,vz=b.vz-b.flowZ,speed=Math.hypot(vx,vz);
        if (b.afloat && !b.aground && speed>.6 && state.speed>.1) events.emit('wake',{id,x:b.x,y:b.level ?? b.y,z:b.z,speed,size:size.b*.5,vx,vz,hull:name});
        if (!world.kidsMode && b.hit>1.2) {
          const kind=b.struck?.length?'vehicle':b.struck?.kind ?? (b.aground?'ground':'dock');
          if (boat.knock===undefined || boat.knock<=0) {events.emit('crash',{speed:b.hit,x:b.x,y:b.y,z:b.z,kind});boat.knock=.35;if (on) boat.shake=Math.min(1,b.hit/10);}
          if (b.hit>9) boat.damage((b.hit-8)*2.2);
          if (b.hit>5 && b.struck && !b.struck.length) world.damage?.({weapon:'car',collider:b.struck,x:b.x,y:b.y+.4,z:b.z,nx:-Math.sin(b.yaw),nz:-Math.cos(b.yaw),amount:b.hit*3,speed:b.hit,mass:hull.mass,dx:Math.sin(b.yaw),dz:Math.cos(b.yaw)});
        }
        boat.knock=Math.max(0,(boat.knock ?? 0)-dt);
        boat.shake=Math.max(0,boat.shake-dt*3);
      },
      /** The ground here was replaced: back to the last water it floated on. */
      settle() {
        if (wrecked || hull.floats()) {const w=world.waterAt(b.x,b.z);if (w) {b.level=w.y;if (Math.abs(b.y-w.y)>.6) b.y=w.y;}return;}
        hull.place(good.x,good.z,good.yaw);
      },
      right() {},
      get sunk() {return wrecked && sink>14;},
    };
    body.vehicle=boat;
    Object.defineProperty(body,'hp',{get:()=>health});
    body.onBump=()=>{boat.wake=2;};
    look.used[slot]=boat;
    boats.push(boat);
    boat.step(1e-3,{},false,[]);
    return boat;
  }
  const far=b=>camera?Math.hypot(b.state.x-camera.position.x,b.state.z-camera.position.z):0;
  function free(boat) {
    draw(boat,none);
    boat.look.used[boat.slot]=null;
    boats.splice(boats.indexOf(boat),1);
    if (active===boat) active=null;
  }
  /** Far away and out of mind: a bumped boat goes back to its berth; one left elsewhere stays taken. */
  function retire(boat) {
    const back=boat.key && boat.tied;
    free(boat);
    if (back) {actors.giveBack(boat.key);reconcile(boat.row[0],boat.row[2]);}
  }
  /** The moored boat of a collider becomes a body of its own, still tied. */
  function adopt(c) {
    const [x,z]=centre(c);
    if (c.gone || frozenAt(world,x,z)) return null;
    const got=actors.take(c.instance.kind,x,z);
    if (!got) return null;
    reconcile(x,z);
    const boat=create(c.instance.kind,got.row,{key:got.key,tied:true});
    if (!boat) {actors.giveBack(got.key);reconcile(x,z);}
    return boat;
  }
  /** Moored boats a hull is about to touch must be able to give way. */
  function wakeMoored(x,z,r,body) {
    for (const c of world.colliders(x,z,r) ?? []) {
      if (c.gone || c.kind!=='boat' || !c.instance || c.fixed) continue;
      const [cx,cz]=centre(c),ring=c.ring;
      if (!ring) continue;
      const yaw=Math.atan2(ring[1][0]-ring[0][0],ring[1][1]-ring[0][1]),len=Math.hypot(ring[1][0]-ring[0][0],ring[1][1]-ring[0][1]),wide=Math.hypot(ring[2][0]-ring[1][0],ring[2][1]-ring[1][1]);
      if (!hullOverlap(body,{x:cx,z:cz,yaw,length:len+.6,width:wide+.6})) continue;
      const row=rowOf(c.instance.kind,cx,cz);
      if (!row || !(row[11]>0)) {c.fixed=true;continue;} // on a lift or a rack
      adopt(c);
    }
  }
  function rowOf(kind,x,z) {
    for (const t of world.source.tiles?.values?.() ?? []) if (x>t.bounds[0]-8 && x<t.bounds[2]+8 && z>t.bounds[1]-8 && z<t.bounds[3]+8) for (const packet of t.instances ?? []) if (packet.kind===kind) for (let o=0;o<packet.count*12;o+=12) if (packet.data[o+4] && Math.hypot(packet.data[o]-x,packet.data[o+2]-z)<.6) return packet.data.subarray(o,o+12);
    return null;
  }
  const clear=(x,y,z,tx,ty,tz)=>{const dx=tx-x,dy=ty-y,dz=tz-z,d=Math.hypot(dx,dy,dz);if (d<.8 || !world.raycast) return true;const h=world.raycast(x,y,z,dx/d,dy/d,dz/d,d-.5,{posts:false,ground:false});return !h || h.kind==='boat' || h.collider?.kind==='boat';};
  actors.join('boats',(x,z,r,push)=>{for (const b of boats) if ((b.body.x-x)**2+(b.body.z-z)**2<(r+b.body.length/2)**2) push(b.body);});
  function reachTo(b,x,z) {
    const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw),sn=Math.sin(b.yaw),lx=dx*c-dz*sn,lz=dx*sn+dz*c;
    return Math.hypot(Math.max(0,Math.abs(lx)-b.width/2),Math.max(0,Math.abs(lz)-b.length/2));
  }

  return {
    list:boats,adopt,create,
    get active() {return active;},
    /** Craft under way that others steer: {each(x,z,r,push), release(id)}. */
    set life(v) {life=v;},
    /** A boat in reach of somebody at (x,y,z): {boat,name,moving} | null. */
    near(x,y,z) {
      if (!kit.createBoatPhysics) return null;
      let best=null,gap=2.1;
      for (const b of boats) {
        if (b.wrecked || frozenAt(world,b.body.x,b.body.z)) continue;
        const d=reachTo(b.body,x,z);
        if (d<gap && Math.abs(b.state.y-y)<2.6) {gap=d;best={boat:b,name:b.name,moving:false};}
      }
      for (const c of world.colliders(x,z,4) ?? []) {
        if (c.gone || c.kind!=='boat' || !c.instance || Math.abs(c.y0+.3-y)>2.6 || frozenAt(world,c.x,c.z)) continue;
        const [cx,cz]=centre(c),inside=c.ring && insideRing(c.ring,x,z);
        let d=inside?0:9;
        if (!inside) for (let i=0,n=c.ring?.length ?? 0;i<n;i++) {const a=c.ring[i],b=c.ring[(i+1)%n],ux=b[0]-a[0],uz=b[1]-a[1],t=clamp(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz || 1),0,1);d=Math.min(d,Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t));}
        if (d<gap) {gap=d;best={boat:{collider:c,x:cx,z:cz},name:c.instance.kind.slice(5),moving:false};}
      }
      if (life && !world.kidsMode) life.each(x,z,4,b=>{const d=reachTo(b,x,z);if (d<gap && Math.abs(b.y-y)<2.6 && !frozenAt(world,b.x,b.z)) {gap=d;best={boat:{life:b},name:b.name,moving:b.speed>2.2};}});
      if (best) {const t=best.boat.body ?? best.boat.life ?? best.boat;if (!clear(x,y+1.1,z,t.x,y+1.1,t.z)) return null;}
      return best;
    },
    /** Take the helm. Returns the boat, or null when it is no longer there to take. */
    board(target) {
      const at=target.life ?? target.body ?? target;
      if (frozenAt(world,at.x,at.z)) return null;
      let boat=target;
      if (target.collider) boat=target.collider.gone?null:adopt(target.collider);
      else if (target.life) {
        const t=life?.release(target.life);
        boat=t && create(`boat.${t.kind}`,[t.x,t.y,t.z,t.yaw,1,1,1,t.variant,...t.tint,1],{vx:t.vx,vz:t.vz});
      }
      if (!boat || boat.wrecked || !boats.includes(boat)) return null;
      boat.tied=null;
      active=boat;
      return boat;
    },
    leave() {active=null;},
    update(dt,input,on) {
      for (const b of [...boats]) {
        const mine=on && b===active,st=b.state,d=far(b);
        if (b.sunk) {free(b);continue;}
        if (b.tied && frozenAt(world,b.tied.x,b.tied.z)) {retire(b);continue;}
        if (!mine && !world.tileAt?.(st.x,st.z)) continue; // its water is not here now
        if (b!==active && (d>520 || boats.length>KEEP && d>170) && b.age>4) {if (b.key && b.tied) {retire(b);continue;}if (d>520) continue;}
        // A boat at rest rides the water and nothing more.
        const moving=mine || b===active || b.wake>0 || st.speed>.04 || b.body.touched;
        b.body.touched=false;
        if (b.wake>0) b.wake-=dt;
        let others=[];
        if (moving) {
          const r=b.spec.length/2+4.5;
          if (st.speed>.35) wakeMoored(st.x,st.z,r,b.body);
          others=actors.near(st.x,st.z,r,{except:b.body});
          const keep=others.map(o=>[o,o.x,o.z,o.vx,o.vz,o.wy]);
          b.step(dt,mine?input:{},mine,others);
          for (const [o,x,z,vx,vz,wy] of keep) if (o.x!==x || o.z!==z || o.vx!==vx || o.vz!==vz) give(o,o.x-x,o.z-z,o.vx-vx,o.vz-vz,(o.wy ?? 0)-(wy ?? 0));
        } else b.step(dt,{},false,others);
      }
      for (const entry of pools.values()) for (const mesh of entry.meshes) {let top=0;entry.used.forEach((b,k)=>{if (b) top=k+1;});mesh.count=top;mesh.visible=top>0;}
    },
    /** A tile arrived: boats on it take its water. */
    settle(tile) {
      const [w,n,es,so]=tile.bounds;
      for (const b of boats) if (b.state.x>w && b.state.x<es && b.state.z>n && b.state.z<so) b.settle();
    },
    reset() {active=null;for (const b of [...boats]) free(b);},
    dispose() {unbind();afloat();scene.remove(float);for (const entry of pools.values()) for (const mesh of entry.meshes) {mesh.geometry.dispose();mesh.dispose();}},
  };
  /** Hand what a collision did to a body back to whatever it stands for. */
  function give(o,dx,dz,dvx,dvz,dw) {
    if (o.kind==='boat' && o.vehicle) {const h=o.vehicle.hull.state;h.x+=dx;h.z+=dz;h.vx+=dvx;h.vz+=dvz;h.spin+=dw;o.vehicle.wake=2;}
    else if (o.give) o.give(dx,dz,dvx,dvz,dw);
    else if (o.vehicle) {const h=o.vehicle.state;h.x+=dx;h.z+=dz;h.vx+=dvx;h.vz+=dvz;o.vehicle.still=0;}
  }
}
