// Things that fall whole: poles and lamps hinge at the break, signs and furniture fly, trees come
// down on their crowns. Drawn with their own prototypes; simple rigid motion; they stay where they land.
import * as THREE from 'three';
import {STRIDE} from '../../core/packets.js';

const EACH=10,UP=new THREE.Vector3(0,1,0);

/** Hide one instance in its tile: returns its row (a copy) or null. */
export function takeInstance(instancer,tile,kind,x,z,reach=.3) {
  for (const packet of tile.instances ?? []) {
    if (packet.kind!==kind) continue;
    let best=-1,gap=reach;
    for (let k=0;k<packet.count;k++) {
      const o=k*STRIDE,d=Math.hypot(packet.data[o]-x,packet.data[o+2]-z);
      if (d<gap && (packet.data[o+4] || packet.data[o+5] || packet.data[o+6])) {gap=d;best=o;}
    }
    if (best>=0) {
      const row=packet.data.slice(best,best+STRIDE);
      packet.data[best+4]=packet.data[best+5]=packet.data[best+6]=0;
      instancer?.dirty.add(kind);
      return row;
    }
  }
  return null;
}

export function createTopple(scene,world,{effects,events,onDirty=()=>{}}) {
  const pools=new Map(),bodies=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),tilt=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),axis=new THREE.Vector3(),color=new THREE.Color(),v=new THREE.Vector3();
  function pool(kind) {
    if (pools.has(kind)) return pools.get(kind);
    const proto=world.source.instancer?.prototypes[kind];
    if (!proto) return null;
    const parts=proto.parts ?? [proto],variant=new THREE.InstancedBufferAttribute(new Float32Array(EACH*2),2),list=parts.map(part=>{
      const g=part.geometry.clone();
      g.setAttribute('aVariant',variant);
      const mesh=new THREE.InstancedMesh(g,part.material,EACH);
      mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(EACH*3).fill(1),3);
      m.makeScale(0,0,0);
      for (let k=0;k<EACH;k++) mesh.setMatrixAt(k,m);
      Object.assign(mesh,{frustumCulled:false,castShadow:Boolean(part.castShadow),receiveShadow:true,name:'fallen '+kind});
      scene.add(mesh);
      return mesh;
    });
    let height=0,radius=.1;
    for (const part of parts) {part.geometry.computeBoundingBox();const b=part.geometry.boundingBox;height=Math.max(height,b.max.y);radius=Math.max(radius,Math.min(1.2,Math.max(b.max.x,b.max.z)));}
    const entry={meshes:list,variant,used:new Array(EACH).fill(null),head:0,height,radius};
    pools.set(kind,entry);
    return entry;
  }
  function slot(entry,body) {
    for (let k=0;k<EACH;k++) if (!entry.used[k]) {entry.used[k]=body;return k;}
    const k=entry.head;
    entry.head=(k+1)%EACH;
    const old=entry.used[k];
    if (old) {const i=bodies.indexOf(old);if (i>=0) bodies.splice(i,1);}
    entry.used[k]=body;
    return k;
  }
  const write=b=>{
    for (const mesh of b.entry.meshes) {mesh.setMatrixAt(b.slot,m);mesh.instanceMatrix.needsUpdate=true;}
  };
  /**
   * row: an instance row. dir [dx,dz] it goes, speed m/s of the blow.
   * mode 'hinge' turns about its foot, 'fly' is thrown.
   */
  function fall(kind,row,{dx,dz,speed=6,mode='hinge',up=3,dark=false}) {
    const entry=pool(kind);
    if (!entry) return null;
    const l=Math.hypot(dx,dz) || 1,body={kind,entry,row,mode,dx:dx/l,dz:dz/l,angle:0,rate:Math.min(3.2,.4+speed*.09),done:false,age:0,height:entry.height*row[5],rest:Math.PI/2,bounces:0,
      p:new THREE.Vector3(row[0],row[1],row[2]),v:new THREE.Vector3(dx/l*speed*.75,up,dz/l*speed*.75),q:new THREE.Quaternion().setFromAxisAngle(UP,row[3]),w:new THREE.Vector3((Math.random()-.5)*6+dz/l*speed*.3,(Math.random()-.5)*7,(Math.random()-.5)*6-dx/l*speed*.3)};
    body.slot=slot(entry,body);
    entry.variant.setXY(body.slot,row[7],row[11]);entry.variant.needsUpdate=true;
    const c=dark?.42:1;
    for (const mesh of entry.meshes) {mesh.setColorAt(body.slot,color.setRGB(row[8]*c,row[9]*c,row[10]*c));mesh.instanceColor.needsUpdate=true;}
    if (mode==='hinge') body.rest=restAngle(row[0],row[1],row[2],body.dx,body.dz,body.height);
    bodies.push(body);
    step(body,0);
    onDirty();
    return body;
  }
  /** How far something of this height can lean before the ground or a wall holds it. */
  function restAngle(x,y,z,dx,dz,height) {
    let rest=Math.PI/2+.25;
    for (const f of [.35,.6,.8,1]) {
      const d=height*f,g=world.groundAt(x+dx*d,z+dz*d,y+height);
      if (g && g.y>y-6) rest=Math.min(rest,Math.PI/2-Math.atan2(g.y-y-.1,d));
    }
    const wall=world.raycast?.(x,y+Math.min(2,height*.4),z,dx,0,dz,height,{posts:false,ground:false,sheer:false});
    if (wall && wall.triangle && wall.t<height*.95) rest=Math.min(rest,Math.asin(Math.max(.12,wall.t/height)));
    return Math.max(.12,rest);
  }
  function step(b,dt) {
    b.age+=dt;
    if (b.mode==='hinge') {
      b.rate+=1.5*9.81/Math.max(1.5,b.height)*Math.sin(Math.max(.04,b.angle))*dt;
      b.rate*=Math.exp(-.12*dt);
      b.angle+=b.rate*dt;
      if (b.angle>=b.rest) {
        const hard=b.rate*b.height;
        b.angle=b.rest;
        if (b.bounces<2 && hard>2.5) {
          b.rate*=-.16;b.bounces++;
          const x=b.p.x+b.dx*b.height*.8,z=b.p.z+b.dz*b.height*.8,g=world.groundAt(x,z,b.p.y+3);
          b.onLand?.(x,g?.y ?? b.p.y,z,hard);
        } else {b.rate=0;b.done=true;b.onRest?.();onDirty();}
      }
      axis.set(b.dz,0,-b.dx);
      tilt.setFromAxisAngle(axis,b.angle);
      q.setFromAxisAngle(UP,b.row[3]).premultiply(tilt);
      p.copy(b.p);
    } else {
      b.v.y-=9.81*dt;
      b.p.addScaledVector(b.v,dt);
      const a=b.w.length()*dt;
      if (a>1e-5) b.q.premultiply(tilt.setFromAxisAngle(axis.copy(b.w).normalize(),a));
      const g=world.groundAt(b.p.x,b.p.z,b.p.y+1),thick=Math.min(.25,b.entry.radius*.5),y=(g?g.y:b.p.y-1)+thick;
      if (b.p.y<y) {
        if (b.v.y<-2) b.onLand?.(b.p.x,y,b.p.z,-b.v.y);
        b.p.y=y;b.v.y=Math.abs(b.v.y)*.25;b.v.x*=.55;b.v.z*=.55;b.w.multiplyScalar(.5);
        if (b.v.lengthSq()<.6) { // lie down along the ground
          v.set(0,1,0).applyQuaternion(b.q);v.y=0;
          if (v.lengthSq()<1e-3) v.set(1,0,0);
          v.normalize();
          axis.set(0,1,0).applyQuaternion(b.q);
          b.q.premultiply(tilt.setFromUnitVectors(axis,v));
          b.done=true;b.onRest?.();onDirty();
        }
      }
      q.copy(b.q);p.copy(b.p);
    }
    m.compose(p,q,s.set(b.row[4],b.row[5],b.row[6]));
    write(b);
    if (b.age>14) b.done=true;
  }

  // --- trees --------------------------------------------------------------------
  const trees=[];
  const lodOf=()=>world.source.instancer?.external?.['veg:']?.lod ?? null;
  /** Remove a standing tree from the vegetation. Returns {kind,row} or null. */
  function takeTree(x,z,reach=.35) {
    const lod=lodOf();
    if (!lod) return null;
    const home=`${Math.floor(x/256)},${Math.floor(z/256)}`;
    let found=null;
    for (const c of lod.cells) {
      if (c.tile!==home || c.kind.form.group!=='tree' || Math.abs(c.x-x)>c.r+2 || Math.abs(c.z-z)>c.r+2) continue;
      for (let o=0;o<c.count*STRIDE;o+=STRIDE) if (c.data[o+4] && Math.hypot(c.data[o]-x,c.data[o+2]-z)<reach) {found={kind:c.kind,row:c.data.slice(o,o+STRIDE)};c.data[o+4]=c.data[o+5]=c.data[o+6]=0;break;}
      if (found) break;
    }
    if (!found) return null;
    for (const mesh of lod.tiles.get(home)?.meshes ?? []) {
      const b=mesh.geometry.getAttribute('iPlace')?.data;
      if (!b) continue;
      for (let o=0;o<b.array.length;o+=b.stride) if (Math.hypot(b.array[o]-x,b.array[o+2]-z)<reach && b.array[o+4]) {b.array[o+4]=b.array[o+5]=b.array[o+6]=0;b.needsUpdate=true;}
    }
    return found;
  }
  function fallTree(x,z,{dx,dz,speed=4,burn=0}) {
    const taken=takeTree(x,z);
    if (!taken) return null;
    const {kind,row}=taken,form=kind.form,group=new THREE.Group(),inner=new THREE.Group(),l=Math.hypot(dx,dz) || 1,height=form.height*row[5],meshes=[];
    const buffer=new THREE.InstancedInterleavedBuffer(row,STRIDE,1);
    for (const tier of form.tiers) {
      const g=new THREE.InstancedBufferGeometry();
      for (const key of Object.keys(tier.geometry.attributes)) g.setAttribute(key,tier.geometry.getAttribute(key));
      g.setIndex(tier.geometry.index);
      g.setAttribute('iPlace',new THREE.InterleavedBufferAttribute(buffer,4,0));
      g.setAttribute('iScale',new THREE.InterleavedBufferAttribute(buffer,4,4));
      g.setAttribute('iTint',new THREE.InterleavedBufferAttribute(buffer,4,8));
      g.instanceCount=1;
      for (const [material,order] of [[tier.prepass,1],[tier.material,2]]) {
        if (!material) continue;
        const mesh=new THREE.Mesh(g,material);
        Object.assign(mesh,{frustumCulled:false,receiveShadow:true,renderOrder:order,name:'fallen tree'});
        inner.add(mesh);meshes.push(mesh);
      }
    }
    // Turn about the foot: the shader places the tree at its own world position.
    inner.position.set(-row[0],-row[1],-row[2]);
    group.position.set(row[0],row[1],row[2]);
    group.add(inner);scene.add(group);
    const t={group,row,buffer,meshes,dx:dx/l,dz:dz/l,angle:0,rate:.12+speed*.02,height,rest:restAngle(row[0],row[1],row[2],dx/l,dz/l,height*.82),bounces:0,done:false,age:0,burn,tint:[row[8],row[9],row[10]]};
    trees.push(t);
    if (trees.length>12) {const old=trees.shift();drop(old);}
    onDirty();
    return t;
  }
  function drop(t) {
    scene.remove(t.group);
    for (const mesh of t.meshes) {const g=mesh.geometry;for (const k of Object.keys(g.attributes)) if (!/^i[A-Z]/.test(k)) g.deleteAttribute(k);g.setIndex(null);g.dispose();}
  }
  return {
    fall,takeTree,fallTree,
    update(dt) {
      for (let i=bodies.length-1;i>=0;i--) {step(bodies[i],dt);if (bodies[i].done) bodies.splice(i,1);}
      for (const t of trees) {
        t.age+=dt;
        if (t.burn>0) { // leaves blacken as it burns
          t.burnt=Math.min(1,(t.burnt ?? 0)+dt*.06*t.burn);
          for (let k=0;k<3;k++) t.row[8+k]=t.tint[k]*(1-.88*t.burnt);
          t.buffer.needsUpdate=true;
        }
        if (t.done) continue;
        t.rate+=1.35*9.81/Math.max(3,t.height)*Math.sin(Math.max(.03,t.angle))*dt;
        t.rate*=Math.exp(-.35*dt*(1+t.angle)); // the crown drags on the air
        t.angle+=t.rate*dt;
        if (t.angle>=t.rest) {
          t.angle=t.rest;
          const hard=t.rate*t.height;
          if (t.bounces++<2 && hard>1.6) {t.rate*=-.12;t.onLand?.(t.row[0]+t.dx*t.height*.6,t.row[2]+t.dz*t.height*.6,hard);} else {t.done=true;t.rate=0;t.onRest?.();onDirty();}
        }
        axis.set(t.dz,0,-t.dx);
        t.group.quaternion.setFromAxisAngle(axis,t.angle);
      }
    },
    get trees() {return trees;},
    reset() {
      trees.forEach(drop);trees.length=bodies.length=0;
      m.makeScale(0,0,0);
      for (const e of pools.values()) {e.used.fill(null);e.head=0;for (const mesh of e.meshes) {for (let k=0;k<EACH;k++) mesh.setMatrixAt(k,m);mesh.instanceMatrix.needsUpdate=true;}}
    },
    dispose() {for (const e of pools.values()) for (const mesh of e.meshes) {scene.remove(mesh);mesh.geometry.dispose();mesh.dispose();}trees.forEach(drop);},
  };
}
