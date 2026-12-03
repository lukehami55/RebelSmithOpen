// Moored boats a person can take: the instance leaves its tile, the water kit's hull physics moves
// it, and it stays where it is left. Seen by the rest of the game as one more vehicle.
import * as THREE from 'three';
import {takeInstance} from './destruction/topple.js';

const DRY={createBoatPhysics:null};

export function createBoats({scene,world,effects,events,kit=DRY}) {
  const boats=[];
  let active=null,serial=0;
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),p=new THREE.Vector3(),s=new THREE.Vector3();

  function model(kind,row) {
    const proto=world.source.instancer?.prototypes[kind];
    if (!proto) return null;
    const parts=proto.parts ?? [proto],variant=new THREE.InstancedBufferAttribute(new Float32Array([row[7],0]),2);
    const meshes=parts.map(part=>{
      const g=part.geometry.clone();
      g.setAttribute('aVariant',variant);
      const mesh=new THREE.InstancedMesh(g,part.material,1);
      mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array([row[8],row[9],row[10]]),3);
      Object.assign(mesh,{frustumCulled:false,castShadow:Boolean(part.castShadow),receiveShadow:true,name:'boat'});
      scene.add(mesh);
      return mesh;
    });
    const box=new THREE.Box3();
    for (const part of parts) {part.geometry.computeBoundingBox();box.union(part.geometry.boundingBox);}
    return {meshes,box};
  }
  function create(kind,row) {
    const name=kind.replace(/^boat\./,''),hull=kit.createBoatPhysics(world,{kind:name}),look=model(kind,row);
    if (!look) return null;
    hull.place(row[0],row[2],row[3]);
    const b=hull.state,size=hull.size,axes=new Float64Array(9),id=`boat${++serial}`;
    const spec={length:size.l,width:size.b,height:Math.max(1.2,look.box.max.y),cg:0,zc:0,cgz:0,mass:900,voice:/jetski|runabout|cruiser/.test(name)?'eight':'four',eye:[0,1.4,-.2],hood:[0,1.1,size.l*.25],oars:/row|kayak|canoe|paddle/.test(name)};
    const state=Object.assign(Object.create(null),{x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:0,qx:0,qy:0,qz:0,qw:1,speed:0,forward:0,lateral:0,rpm:850,gear:1,throttle:0,brake:0,nitro:0,boosting:false,grounded:0,airTime:0,upY:1,accel:[0,0,0],wheels:[],handbrake:false,recovered:0});
    const boat={hull,kind,spec,state,hero:false,type:name,fire:{lit:0,after:0},health:100,wrecked:false,shake:0,surface:'water',row,
      view:state,car:{axes,impulse(jx,jy,jz) {b.vx+=jx/900;b.vz+=jz/900;}},model:{eye:{x:spec.eye[0],y:spec.eye[1],z:spec.eye[2]},hood:{x:spec.hood[0],y:spec.hood[1],z:spec.hood[2]}},
      heading:()=>b.yaw,slideAmount:()=>0,damage() {},
      step(dt,input,on) {
        const vx=b.vx,vz=b.vz;
        hull.update(dt,on?{throttle:(input.throttle ?? 0)*(input.boost?1:.85),steer:-(input.steer ?? 0)*-1}:{});
        e.set(b.pitch,b.yaw,b.roll);q.setFromEuler(e);
        Object.assign(state,{x:b.x,y:b.y,z:b.z,vx:b.vx,vz:b.vz,qx:q.x,qy:q.y,qz:q.z,qw:q.w,speed:b.speed,forward:b.vx*Math.sin(b.yaw)+b.vz*Math.cos(b.yaw)});
        state.throttle=on?Math.abs(input.throttle ?? 0):0;state.gear=state.forward<-.3?-1:1;
        state.rpm=spec.oars?600:900+4200*Math.min(1,state.throttle*.5+b.speed/22);
        state.accel[0]=(b.vx-vx)/Math.max(dt,1e-3);state.accel[2]=(b.vz-vz)/Math.max(dt,1e-3);
        m.makeRotationFromQuaternion(q);
        const t=m.elements;
        for (let k=0;k<9;k++) axes[k]=t[(k/3|0)*4+k%3];
        m.compose(p.set(b.x,b.y,b.z),q,s.set(row[4] || 1,row[5] || 1,row[6] || 1));
        for (const mesh of look.meshes) {mesh.setMatrixAt(0,m);mesh.instanceMatrix.needsUpdate=true;}
        if (b.speed>.6) events.emit('wake',{id,x:b.x,y:b.y,z:b.z,speed:b.speed,size:spec.width*.55,vx:b.vx,vz:b.vz});
        if (b.hit>2) {events.emit('crash',{speed:b.hit,x:b.x,y:b.y,z:b.z,kind:'dock'});boat.shake=Math.min(1,b.hit/10);}
        boat.shake=Math.max(0,boat.shake-dt*3);
        // Others meet it as the collider it always was.
        if (boat.collider) Object.assign(boat.collider,{x:b.x,z:b.z,y0:b.y-.4,y1:b.y+.8,box:[b.x-boat.collider.r,b.z-boat.collider.r,b.x+boat.collider.r,b.z+boat.collider.r]});
      },
      right() {},
      remove() {for (const mesh of look.meshes) {scene.remove(mesh);mesh.geometry.dispose();mesh.dispose();}},
    };
    boat.step(0,{},false);
    boats.push(boat);
    return boat;
  }
  void effects;
  return {
    get active() {return active;},
    /** A boat in reach of somebody at (x,y,z): {boat} | null. */
    near(x,y,z) {
      if (!kit.createBoatPhysics) return null;
      let best=null,gap=2.4;
      for (const b of boats) {const d=Math.max(0,Math.hypot(b.state.x-x,b.state.z-z)-b.spec.length*.4);if (d<gap && Math.abs(b.state.y-y)<2.4) {gap=d;best={boat:b,moving:false};}}
      for (const c of world.colliders(x,z,3.2)) {
        if (c.gone || c.kind!=='boat' || !c.instance || Math.abs(c.y0-y)>2.6) continue;
        const cx=c.x ?? c.ring.reduce((t,r)=>t+r[0],0)/c.ring.length,cz=c.z ?? c.ring.reduce((t,r)=>t+r[1],0)/c.ring.length,d=Math.max(0,Math.hypot(cx-x,cz-z)-2);
        if (d<gap) {gap=d;best={boat:{collider:c,x:cx,z:cz},moving:false};}
      }
      return best;
    },
    board(target) {
      let boat=target;
      if (target.collider && !target.hull) {
        const c=target.collider;
        let row=null;
        for (const t of world.source.tiles?.values?.() ?? []) if (t.colliders.includes(c)) {row=takeInstance(world.source.instancer,t,c.instance.kind,target.x,target.z,.6);break;}
        if (!row) return null;
        c.gone=true;
        boat=create(c.instance.kind,row);
        if (!boat) return null;
      }
      active=boat;
      return boat;
    },
    leave() {active=null;},
    update(dt,input,on) {for (const b of boats) if (b===active || b.state.speed>.05) b.step(dt,input,on && b===active); else b.step(dt,{},false);},
    reset() {active=null;for (const b of boats) b.remove();boats.length=0;},
    dispose() {for (const b of boats) b.remove();},
  };
}
