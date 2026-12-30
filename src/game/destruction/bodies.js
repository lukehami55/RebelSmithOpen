// Whole pieces and the parts they break into, drawn with their own prototypes and moved as rigid boxes about
// their true middle: they fall, strike the ground and the heap, roll, lie down and then cost nothing.
import * as THREE from 'three';
import {isWire} from './pieces.js';
import {layoutOf,speck} from '../../render/warm.js';
import {STRIDE} from '../../core/packets.js';
import {clamp} from '../core/math.js';
import {note,noting} from '../../world/undo.js';

const UP=new THREE.Vector3(0,1,0),AWAKE=90;

/** Hide one instance in its tile: returns its row (a copy) or null. */
export function takeInstance(instancer,tile,kind,x,z,reach=.3,y=null) {
  for (const packet of tile.instances ?? []) {
    if (packet.kind!==kind) continue;
    let best=-1,gap=reach;
    for (let k=0;k<packet.count;k++) {
      const o=k*STRIDE,d=Math.hypot(packet.data[o]-x,packet.data[o+2]-z)+(y===null?0:Math.min(.5,Math.abs(packet.data[o+1]-y))*.5);
      if (d<gap && (packet.data[o+4] || packet.data[o+5] || packet.data[o+6])) {gap=d;best=o;}
    }
    if (best>=0) return hideRow(instancer,packet,best);
  }
  return null;
}
/** A sphere about loose bodies, from where each came loose to where it is, and `more` metres: [x,y,z,r] or null. */
export function reachOf(list,more) {
  const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (const o of list) {
    const h=o.half.length();
    for (const p of [o.p,o.from ?? o.p]) {b[0]=Math.min(b[0],p.x-h);b[1]=Math.min(b[1],p.y-h);b[2]=Math.min(b[2],p.z-h);b[3]=Math.max(b[3],p.x+h);b[4]=Math.max(b[4],p.y+h);b[5]=Math.max(b[5],p.z+h);}
  }
  return list.length?[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2,Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])/2+more]:null;
}
/** Hide a row of a packet: returns a copy of it. wait: the picture keeps it until redraw() says that what replaces it is there. */
export function hideRow(instancer,packet,o,wait=false) {
  const row=packet.data.slice(o,o+STRIDE);
  if (noting()) note({kind:packet.kind,run() {packet.data.set(row,o);}});
  packet.data[o+4]=packet.data[o+5]=packet.data[o+6]=0;
  // A sheared piece keeps its width and height whatever its scale says: it is put out of sight instead.
  if (instancer?.prototypes?.[packet.kind]?.wire && row[1]>-5e4) packet.data[o+1]=-1e5;
  if (!wait) redraw(instancer,packet.kind,row);
  return row;
}
export function redraw(instancer,kind,row) {
  instancer?.dirty.add(kind);
  if (instancer?.changedAt) instancer.changedAt(kind,row); else instancer?.fresh?.add(kind);
}

export function createBodies(scene,world,{heap,onDirty=()=>{},limit=320}={}) {
  const pools=new Map(),list=[],awake=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),color=new THREE.Color();
  let serial=0;

  function grow(pool,capacity) {
    const variant=new THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2);
    if (pool.variant) variant.array.set(pool.variant.array);
    pool.meshes=pool.parts.map((part,i)=>{
      const old=pool.meshes?.[i],g=part.geometry.clone();
      g.setAttribute('aVariant',variant);
      const mesh=new THREE.InstancedMesh(g,part.material,capacity);
      mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3).fill(1),3);
      if (old) {mesh.instanceMatrix.array.set(old.instanceMatrix.array);mesh.instanceColor.array.set(old.instanceColor.array);scene.remove(old);old.geometry.dispose();old.dispose();}
      Object.assign(mesh,{frustumCulled:false,castShadow:Boolean(part.castShadow),receiveShadow:true,matrixAutoUpdate:false,name:'loose '+pool.name,count:pool.count,visible:pool.count>0});
      scene.add(mesh);
      return mesh;
    });
    pool.variant=variant;pool.capacity=capacity;
  }
  function poolFor(name,parts) {
    let pool=pools.get(name);
    if (!pool) {
      const box=new THREE.Box3();
      for (const part of parts) {part.geometry.computeBoundingBox();box.union(part.geometry.boundingBox);}
      pools.set(name,pool={name,parts,box,meshes:null,variant:null,capacity:0,count:0,free:[]});
      grow(pool,6);
    }
    return pool;
  }
  function slot(pool) {
    if (pool.free.length) return pool.free.pop();
    if (pool.count===pool.capacity) grow(pool,pool.capacity*2);
    const k=pool.count++;
    for (const mesh of pool.meshes) {mesh.count=pool.count;mesh.visible=true;}
    return k;
  }
  function write(o,matrix) {
    for (const mesh of o.pool.meshes) {mesh.setMatrixAt(o.slot,matrix);mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.needsUpdate=true;}
  }
  function pose(o) {
    if (o.mode==='hinge') {
      q.setFromAxisAngle(a.set(o.dz,0,-o.dx),o.angle).multiply(o.yawQ);
      m.compose(o.foot,q,o.scale);
    } else {
      p.copy(o.com).applyQuaternion(o.q);
      m.compose(p.subVectors(o.p,p),o.q,o.scale);
    }
    if (o.sink) m.elements[13]-=o.sink;
    write(o,m);
  }
  /** A piece at rest is solid: an upright box about where it lies, among its tile's bodies, gone again when it moves. */
  function body(o) {
    unbody(o);
    if (o.mode!=='free' || Math.max(o.half.x,o.half.y,o.half.z)<.16) return;
    const tile=world.source.tileAt?.(o.p.x,o.p.z);
    if (!tile?.colliders) return;
    let ux=1,uz=0,best=0,y0=Infinity,y1=-Infinity;
    for (let k=0;k<3;k++) {a.set(k===0?1:0,k===1?1:0,k===2?1:0).applyQuaternion(o.q);const h=Math.hypot(a.x,a.z)*o.half.getComponent(k);if (h>best) {best=h;const l=Math.hypot(a.x,a.z) || 1;ux=a.x/l;uz=a.z/l;}}
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (let k=0;k<8;k++) {
      c.set((k&1?1:-1)*o.half.x,(k&2?1:-1)*o.half.y,(k&4?1:-1)*o.half.z).applyQuaternion(o.q);
      const u=c.x*ux+c.z*uz,v=-c.x*uz+c.z*ux;
      u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);y0=Math.min(y0,c.y);y1=Math.max(y1,c.y);
    }
    // Low and light: a foot slides it along (destruction nudge) instead of stopping on it.
    if (y1-y0<.06 || y1-y0<.45 && 8000*o.half.x*o.half.y*o.half.z*(o.matter==='concrete' || o.matter==='stone' || o.matter==='brick'?2.4:.6)<40) return;
    const at=(u,v)=>[o.p.x+u*ux-v*uz,o.p.z+u*uz+v*ux],shape={type:'prism',ring:[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)],y0:o.p.y+y0-.15,y1:o.p.y+y1,kind:'rubble',id:'piece:'+o.id,material:o.matter,loose:true};
    tile.colliders.push(shape);tile.grid=null;
    o.solid={shape,tile};
  }
  function unbody(o) {
    if (!o.solid) return;
    const {shape,tile}=o.solid,i=tile.colliders.indexOf(shape);
    shape.gone=true;
    if (i>=0) {tile.colliders.splice(i,1);tile.grid=null;}
    o.solid=null;
  }
  function remove(o) {
    unbody(o);
    m.makeScale(0,0,0);write(o,m);
    o.pool.free.push(o.slot);
    const i=list.indexOf(o),j=awake.indexOf(o);
    if (i>=0) list.splice(i,1);
    if (j>=0) awake.splice(j,1);
  }
  /** Room for one more: the oldest at rest far from the eye goes. */
  function trim() {
    while (list.length>=limit) {
      const eye=world.eye,o=list.find(k=>k.rest && (!eye || Math.hypot(k.p.x-eye.x,k.p.z-eye.z)>90)) ?? list.find(k=>k.rest) ?? list[0];
      remove(o);
    }
  }
  function spawn(pool,row,tone) {
    trim();
    const o={id:++serial,pool,slot:0,row,scale:new THREE.Vector3(row[4],row[5],row[6]),p:new THREE.Vector3(),v:new THREE.Vector3(),q:new THREE.Quaternion(),w:new THREE.Vector3(),com:new THREE.Vector3(),half:new THREE.Vector3(),age:0,calm:0,rest:false,mode:'free',delay:0,sink:0};
    o.slot=slot(pool);
    pool.variant.setXY(o.slot,row[7],row[11]);pool.variant.needsUpdate=true;
    for (const mesh of pool.meshes) {mesh.setColorAt(o.slot,color.setRGB(row[8]*tone[0],row[9]*tone[1],row[10]*tone[2]));mesh.instanceColor.needsUpdate=true;}
    const stretch=pool.stretch?Math.max(1,Math.abs(row[7])):1,x0=pool.box.min.x*stretch,x1=pool.box.max.x*stretch;
    o.com.set((x0+x1)/2*row[4],(pool.box.min.y+pool.box.max.y)/2*row[5],(pool.box.min.z+pool.box.max.z)/2*row[6]);
    o.half.set(Math.max(.02,(x1-x0)/2*Math.abs(row[4])),Math.max(.02,(pool.box.max.y-pool.box.min.y)/2*Math.abs(row[5])),Math.max(.02,(pool.box.max.z-pool.box.min.z)/2*Math.abs(row[6])));
    o.yawQ=new THREE.Quaternion().setFromAxisAngle(UP,row[3]);
    o.q.copy(o.yawQ);
    o.p.copy(o.com).applyQuaternion(o.q);o.p.x+=row[0];o.p.y+=row[1];o.p.z+=row[2];
    o.from=o.p.clone();
    list.push(o);awake.push(o);
    return o;
  }
  /**
   * kind, row: the instance that comes loose, whole (burst.js breaks things). mode 'free' | 'hinge'.
   * dir [dx,dz], speed (m/s), up; at {x,y,z}: where the blow landed, for spin and spread.
   * -> bodies. Each may be given onHit(x,y,z,speed) and onRest().
   */
  function loosen(kind,row,{dx=0,dz=0,speed=2,up=0,mode='free',at=null,tone=[1,1,1],delay=0,matter='wood',spin=1,keep=0}={}) {
    const proto=world.source.instancer?.prototypes[kind];
    if (!proto) return [];
    if (proto.wire) {row=row.slice();row[4]=row[5]=1;} // sheared: drawn at its own width and height
    const base=proto.parts ?? [proto],stretch=Boolean(proto.gameShape?.stretch),l=Math.hypot(dx,dz) || 1,out=[];
    dx/=l;dz/=l;
    if (mode==='hinge') {
      const pool=poolFor(kind,base);
      pool.stretch=stretch;
      const o=spawn(pool,row,tone);
      Object.assign(o,{mode:'hinge',dx,dz,angle:0,rate:Math.min(3.2,.35+speed*.09),foot:new THREE.Vector3(row[0],row[1],row[2]),height:pool.box.max.y*row[5],bounces:0,matter,delay});
      o.limit=restAngle(row[0],row[1],row[2],dx,dz,o.height)*(keep || 1);
      pose(o);onDirty([o.foot.x,o.foot.y,o.foot.z,o.height+1]);
      return [o];
    }
    const pool=poolFor(kind,base);
    pool.stretch=stretch;
    const o=spawn(pool,row,tone),off=at?b.set(o.p.x-at.x,o.p.y-at.y,o.p.z-at.z):b.set(0,0,0),d=off.length() || 1,near=at?clamp(1.4-d/3,.25,1):1,heft=1/(1+o.half.x*o.half.y*o.half.z*2);
    const burst=at?speed*.45*near/d:0,j=((o.id*2654435761)>>>0)/4294967296-.5,j2=((o.id*1597334677)>>>0)/4294967296-.5;
    o.v.set(dx*speed*.6*near*heft+off.x*burst+j*.8,up*near*heft+Math.max(0,off.y)*burst*.5+Math.abs(j2)*.6,dz*speed*.6*near*heft+off.z*burst+j2*.8);
    o.w.set(dz*speed*.5+j*3,j2*3,-dx*speed*.5-j*3).multiplyScalar(spin*heft*near/(.5+o.half.length()));
    o.delay=delay;o.matter=matter;
    pose(o);
    out.push(o);
    onDirty(reachOf(out,1));
    return out;
  }
  /** How far something of this height can lean before the ground or a wall holds it. */
  function restAngle(x,y,z,dx,dz,height) {
    let rest=Math.PI/2+.25;
    for (const f of [.35,.6,.8,1]) {
      const d=height*f,g=world.groundAt(x+dx*d,z+dz*d,y+height);
      if (g && g.y>y-6) rest=Math.min(rest,Math.PI/2-Math.atan2(g.y+(heap?.depth(x+dx*d,z+dz*d) ?? 0)-y-.12,d));
    }
    const wall=world.raycast?.(x,y+Math.min(2,height*.4),z,dx,0,dz,height,{posts:false,ground:false,sheer:false});
    if (wall && wall.triangle && wall.t<height*.95) rest=Math.min(rest,Math.asin(Math.max(.12,wall.t/height)));
    return Math.max(.12,rest);
  }
  function hinge(o,dt) {
    o.rate+=1.5*9.81/Math.max(1.5,o.height)*Math.sin(Math.max(.04,o.angle))*dt;
    o.rate*=Math.exp(-.12*dt);
    o.angle+=o.rate*dt;
    if (o.angle>=o.limit) {
      const hard=o.rate*o.height;
      o.angle=o.limit;
      if (o.bounces++<2 && hard>2.5) {
        o.rate*=-.16;
        const x=o.foot.x+o.dx*o.height*.8,z=o.foot.z+o.dz*o.height*.8;
        o.onHit?.(x,world.groundAt(x,z,o.foot.y+3)?.y ?? o.foot.y,z,hard);
      } else settle(o);
    }
    o.p.set(o.foot.x+o.dx*o.height*.5*Math.sin(o.angle),o.foot.y+o.height*.5*Math.cos(o.angle),o.foot.z+o.dz*o.height*.5*Math.sin(o.angle));
  }
  function settle(o) {
    o.rest=true;o.v.set(0,0,0);o.w.set(0,0,0);
    if (o.mode==='free' && heap) {const v=o.half.x*o.half.y*o.half.z*1.6;heap.add(o.p.x,o.p.z,v);o.heaped=[o.p.x,o.p.z,v];}
    body(o);
    o.onRest?.(o);onDirty(reachOf([o],3));
  }
  const plane={x:0,y:0,z:0,nx:0,ny:1,nz:0};
  function floorUnder(o) {
    const g=(world.bareGroundAt ?? world.groundAt)(o.p.x,o.p.z,o.p.y+1.2),y=g?g.y:world.floorAt?.(o.p.x,o.p.z,o.p.y+1.2)?.y ?? o.p.y-1;
    const h=o.grounded?o.heapY ?? 0:heap?.depth(o.p.x,o.p.z) ?? 0;
    o.heapY=h;
    Object.assign(plane,{x:o.p.x,y:y+h*.8,z:o.p.z,nx:g?.nx ?? 0,ny:g?.ny ?? 1,nz:g?.nz ?? 0,water:world.waterAt?.(o.p.x,o.p.z)});
    return plane;
  }
  /** Free flight and contact: each corner of the box against the plane below it. */
  function free(o,dt) {
    const f=floorUnder(o);
    if (f.water && o.p.y-o.half.y<f.water.y) { // afloat or sinking
      const light=/wood|plastic|rubber|leaf|cloth/.test(o.matter),deep=clamp((f.water.y-o.p.y+o.half.y)/(o.half.y*2),0,1);
      o.v.y+=(light?14.5:5.5)*deep*dt;
      o.v.multiplyScalar(Math.exp(-2.4*dt));o.w.multiplyScalar(Math.exp(-2*dt));
      if (!o.wet) {o.wet=true;o.onSplash?.(o.p.x,f.water.y,o.p.z,-o.v.y);}
      if (light && o.v.lengthSq()<.04 && o.age>3) {settle(o);return;}
    }
    o.v.y-=9.81*dt;
    const drag=o.matter==='cloth' || o.matter==='net'?1.6:o.matter==='leaf'?1.2:.06;
    o.v.multiplyScalar(Math.exp(-drag*dt));
    o.p.addScaledVector(o.v,dt);
    const turn=o.w.length();
    if (turn>1e-4) o.q.premultiply(q.setFromAxisAngle(a.copy(o.w).divideScalar(turn),turn*dt)).normalize();
    // Walls push it back out.
    if ((o.tick=(o.tick ?? 0)+1)%4===0 && o.v.x*o.v.x+o.v.z*o.v.z>.5) for (const w of world.colliders(o.p.x,o.p.z,.3)) {
      if (w.gone || w.type!=='prism' || w.kind!=='building' && w.kind!=='wall' || w.y0>o.p.y || w.y1<o.p.y) continue;
      let best=1e9,nx=0,nz=0;
      const R=w.ring;
      let inside=false;
      for (let i=0,k=R.length-1;i<R.length;k=i++) {
        const ux=R[i][0]-R[k][0],uz=R[i][1]-R[k][1],ll=ux*ux+uz*uz || 1,t=clamp(((o.p.x-R[k][0])*ux+(o.p.z-R[k][1])*uz)/ll,0,1),ex=o.p.x-R[k][0]-ux*t,ez=o.p.z-R[k][1]-uz*t,d=Math.hypot(ex,ez);
        if ((R[i][1]>o.p.z)!==(R[k][1]>o.p.z) && o.p.x<(R[k][0]-R[i][0])*(o.p.z-R[i][1])/(R[k][1]-R[i][1])+R[i][0]) inside=!inside;
        if (d<best) {best=d;nx=ex/(d || 1);nz=ez/(d || 1);}
      }
      if (!inside) continue;
      o.p.x-=nx*(best+.02);o.p.z-=nz*(best+.02);
      const vn=o.v.x*nx+o.v.z*nz;
      if (vn>0) {o.v.x-=nx*vn*1.25;o.v.z-=nz*vn*1.25;}
    }
    // Deepest corners.
    let hits=0,worst=0,speed=0;
    const inertia=(o.half.lengthSq()*.36+.002);
    for (let k=0;k<8;k++) {
      c.set((k&1?1:-1)*o.half.x,(k&2?1:-1)*o.half.y,(k&4?1:-1)*o.half.z).applyQuaternion(o.q);
      const px=o.p.x+c.x,py=o.p.y+c.y,pz=o.p.z+c.z,depth=-((px-f.x)*f.nx+(py-f.y)*f.ny+(pz-f.z)*f.nz);
      if (depth<=0) continue;
      hits++;
      worst=Math.max(worst,depth);
      // Velocity of the corner, along the normal and across it.
      a.crossVectors(o.w,c).add(o.v);
      const vn=a.x*f.nx+a.y*f.ny+a.z*f.nz;
      if (vn>=0) continue;
      speed=Math.max(speed,-vn);
      const rn=(c.y*f.nz-c.z*f.ny)**2+(c.z*f.nx-c.x*f.nz)**2+(c.x*f.ny-c.y*f.nx)**2,e=vn<-1.2?.22:0,j=-(1+e)*vn/(1+rn/inertia)*.55;
      const tx=a.x-f.nx*vn,ty=a.y-f.ny*vn,tz=a.z-f.nz*vn,tl=Math.hypot(tx,ty,tz) || 1,jt=Math.min(j*.62,tl*.4);
      b.set(f.nx*j-tx/tl*jt,f.ny*j-ty/tl*jt,f.nz*j-tz/tl*jt);
      o.v.add(b);
      o.w.addScaledVector(a.crossVectors(c,b),1/inertia);
    }
    if (worst>0) {
      const push=Math.min(worst,.3)*.6;
      o.p.x+=f.nx*push;o.p.y+=f.ny*push;o.p.z+=f.nz*push;
      o.w.multiplyScalar(Math.exp(-(3+hits*1.2)*dt));
      o.v.x*=Math.exp(-1.2*dt);o.v.z*=Math.exp(-1.2*dt);
      o.grounded=true;
      if (speed>2.4) o.onHit?.(o.p.x,f.y,o.p.z,speed);
    }
    const w=o.w.length();
    if (w>16) o.w.multiplyScalar(16/w);
    // Lying still on a face for a moment: at rest. After long enough it is laid down exactly.
    if (worst>0 && o.v.lengthSq()<.06 && o.w.lengthSq()<.16) {if ((o.calm+=dt)>.35) layDown(o,f);} else o.calm=0;
    if (o.age>9) layDown(o,f);
  }
  /** Put the face nearest the ground flat on it, or lean it as it is when most of it already lies. */
  function layDown(o,f) {
    let best=-1,ax=0,sign=1;
    for (let k=0;k<3;k++) {
      a.set(k===0?1:0,k===1?1:0,k===2?1:0).applyQuaternion(o.q);
      const d=a.x*f.nx+a.y*f.ny+a.z*f.nz;
      if (Math.abs(d)>best) {best=Math.abs(d);ax=k;sign=Math.sign(d) || 1;}
    }
    // A tall box on its small end falls over: take the broadest of the faces it could rest on.
    const h=[o.half.x,o.half.y,o.half.z];
    if (h[ax]>Math.min(...h)*3.2 && best<.97) {ax=h.indexOf(Math.min(...h));a.set(ax===0?1:0,ax===1?1:0,ax===2?1:0).applyQuaternion(o.q);sign=Math.sign(a.x*f.nx+a.y*f.ny+a.z*f.nz) || 1;}
    a.set(ax===0?sign:0,ax===1?sign:0,ax===2?sign:0).applyQuaternion(o.q);
    b.set(f.nx,f.ny,f.nz);
    o.q.premultiply(q.setFromUnitVectors(a,b)).normalize();
    let low=0;
    for (let k=0;k<8;k++) {c.set((k&1?1:-1)*o.half.x,(k&2?1:-1)*o.half.y,(k&4?1:-1)*o.half.z).applyQuaternion(o.q);low=Math.min(low,c.x*f.nx+c.y*f.ny+c.z*f.nz);}
    const gap=(o.p.x-f.x)*f.nx+(o.p.y-f.y)*f.ny+(o.p.z-f.z)*f.nz+low;
    if (!(f.water && o.p.y<f.water.y+.3 && /wood|plastic|rubber|leaf|cloth/.test(o.matter))) {o.p.x-=f.nx*(gap+.015);o.p.y-=f.ny*(gap+.015);o.p.z-=f.nz*(gap+.015);}
    settle(o);
  }
  /** One stand-in for each look a loose piece can have, so that none is compiled while it falls. */
  function warmers() {
    const out=[],seen=new Set();
    for (const [kind,proto] of Object.entries(world.source.instancer?.prototypes ?? {})) for (const part of proto.parts ?? [proto]) {
      if (!part?.material || !part.geometry || isWire(kind,proto)) continue;
      const key=part.material.uuid+(part.castShadow?'c':'')+layoutOf(part.geometry);
      if (seen.has(key)) continue;
      seen.add(key);
      const g=speck(Object.entries(part.geometry.attributes).filter(([k,a])=>k!=='aVariant' && a.array).map(([name,a])=>({name,size:a.itemSize,normalized:a.normalized,type:a.array.constructor})));
      g.setAttribute('aVariant',new THREE.InstancedBufferAttribute(new Float32Array(2),2));
      const mesh=new THREE.InstancedMesh(g,part.material,1);
      mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1),3);
      Object.assign(mesh,{frustumCulled:false,castShadow:Boolean(part.castShadow),receiveShadow:true});
      out.push(mesh);
    }
    return out;
  }
  return {
    loosen,pools,remove,warmers,
    get list() {return list;},
    get awake() {return awake.length;},
    /** Those at rest near a point that a fire or a blast can reach. */
    near(x,z,r) {return list.filter(o=>Math.hypot(o.p.x-x,o.p.z-z)<r);},
    wake(o,vx,vy,vz,spin=1) {
      if (o.mode!=='free') return;
      if (o.heaped) {heap?.take(...o.heaped);o.heaped=null;}
      unbody(o);
      if (o.rest) {o.rest=false;awake.push(o);}
      o.age=0;o.calm=0;o.grounded=false;
      o.v.set(vx,vy,vz);o.w.set(vz,vx*.4,-vx).multiplyScalar(.6*spin/(.4+o.half.length()));
    },
    /** A hinge that stopped goes on. */
    rouse(o) {o.rest=false;if (!awake.includes(o)) awake.push(o);},
    tint(o,k) {for (const mesh of o.pool.meshes) {mesh.setColorAt(o.slot,color.setRGB(o.row[8]*k,o.row[9]*k,o.row[10]*k));mesh.instanceColor.needsUpdate=true;}},
    update(dt) {
      const busy=awake.length>AWAKE;
      for (let i=awake.length-1;i>=0;i--) {
        const o=awake[i];
        if (o.rest) {awake.splice(i,1);continue;}
        if (o.delay>0) {o.delay-=dt;continue;}
        o.age+=dt;
        if (o.mode==='hinge') {hinge(o,dt);if (o.age>14) settle(o);}
        else {const n=busy?1:2;for (let k=0;k<n && !o.rest;k++) free(o,dt/n);}
        pose(o);
        if (o.rest) awake.splice(i,1);
      }
    },
    reset() {
      for (const o of list) unbody(o);
      list.length=awake.length=0;
      for (const pool of pools.values()) {pool.free.length=0;pool.count=0;for (const mesh of pool.meshes) {mesh.count=0;mesh.visible=false;}}
    },
    dispose() {for (const pool of pools.values()) for (const mesh of pool.meshes) {scene.remove(mesh);mesh.geometry.dispose();mesh.dispose();}},
  };
}
