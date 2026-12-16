// Loose pieces with simple rigid motion: stone, brick, planks, glass, sheet metal, wheels.
// One instanced mesh per shape; old pieces sink away only after their time, never in mid-air.
import * as THREE from 'three';

function jitter(geometry,amount,seed=1) { // the same nudge for vertices that share a corner
  const p=geometry.attributes.position,h=(x,y,z,k)=>{const s=Math.sin(x*12.9898+y*78.233+z*37.719+k*11.13+seed)*43758.5453;return s-Math.floor(s)-.5;};
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.round(x*50),b=Math.round(y*50),c=Math.round(z*50);
    p.setXYZ(i,x+h(a,b,c,0)*amount,y+h(a,b,c,1)*amount,z+h(a,b,c,2)*amount);
  }
  geometry=geometry.index?geometry.toNonIndexed():geometry;
  geometry.computeVertexNormals();
  return geometry;
}
function shapes() {
  const panel=new THREE.PlaneGeometry(1,1,4,3),pp=panel.attributes.position;
  for (let i=0;i<pp.count;i++) pp.setZ(i,Math.sin(pp.getX(i)*3.1)*.1+Math.sin(pp.getY(i)*5.3+pp.getX(i)*2)*.07);
  panel.computeVertexNormals();panel.rotateX(Math.PI/2);
  const shard=new THREE.BufferGeometry();
  shard.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,-.4,.55,0,-.22,-.1,0,.5],3));shard.computeVertexNormals();
  const tyre=new THREE.TorusGeometry(.36,.14,8,18).rotateY(Math.PI/2),hub=new THREE.CylinderGeometry(.27,.27,.16,14).rotateZ(Math.PI/2);
  const wheel=new THREE.BufferGeometry(),parts=[tyre.toNonIndexed(),hub.toNonIndexed()],pos=[],nor=[],col=[];
  parts.forEach((g,k)=>{pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);for (let i=0;i<g.attributes.position.count;i++) col.push(...(k?[.28,.28,.29]:[.022,.022,.023]));});
  wheel.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));wheel.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));wheel.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return {
    chunk:[jitter(new THREE.DodecahedronGeometry(.56,0),.3,3),180,{roughness:.95}],
    brick:[jitter(new THREE.BoxGeometry(1,.34,.5,2,1,1),.07,5),140,{roughness:.92}],
    plank:[jitter(new THREE.BoxGeometry(1,.05,.16,4,1,1),.045,7),140,{roughness:.85}],
    slab:[jitter(new THREE.BoxGeometry(1,.14,.8,3,1,2),.1,9),70,{roughness:.93}],
    shard:[shard,150,{roughness:.06,metalness:.1,side:THREE.DoubleSide,transparent:true,opacity:.62,envMapIntensity:1.6}],
    panel:[panel,48,{roughness:.42,metalness:.45,side:THREE.DoubleSide}],
    wheel:[wheel,14,{roughness:.8,vertexColors:true}],
    mag:[new THREE.BoxGeometry(.026,.185,.062,1,3,1).applyMatrix4(new THREE.Matrix4().makeShear(0,0,0,0,0,.16)),10,{roughness:.55,metalness:.35}],
    casing:[new THREE.CylinderGeometry(.5,.5,1,7).rotateX(Math.PI/2),40,{roughness:.28,metalness:.9}],
  };
}

export function createDebris(scene,groundAt,{detail=1,onTrail=null,onHit=null}={}) {
  const sets={},m=new THREE.Matrix4(),dq=new THREE.Quaternion(),axis=new THREE.Vector3(),sc=new THREE.Vector3(),color=new THREE.Color();
  for (const [kind,[geometry,cap,options]] of Object.entries(shapes())) {
    const capacity=Math.max(8,Math.round(cap*Math.min(1.4,detail))),material=new THREE.MeshStandardMaterial(options),mesh=new THREE.InstancedMesh(geometry,material,capacity);
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3).fill(1),3);
    Object.assign(mesh,{frustumCulled:false,castShadow:kind!=='shard' && kind!=='casing',receiveShadow:true,count:0,visible:false,name:'debris '+kind});
    scene.add(mesh);
    sets[kind]={mesh,capacity,head:0,top:0,live:0,parts:Array.from({length:capacity},()=>({on:false,p:new THREE.Vector3(),v:new THREE.Vector3(),q:new THREE.Quaternion(),w:new THREE.Vector3(),s:new THREE.Vector3(),age:0,life:0,rest:false,trail:0,clock:0,bounce:.3,flat:0}))};
  }
  function next(set) {
    for (let k=0;k<set.capacity;k++) {const i=(set.head+k)%set.capacity;if (!set.parts[i].on) {set.head=(i+1)%set.capacity;return i;}}
    // Full: the one nearest its end.
    let best=0,left=Infinity;
    set.parts.forEach((d,i)=>{const l=(d.life-d.age)+(d.rest?0:100);if (l<left) {left=l;best=i;}});
    return best;
  }
  /** o: {x,y,z,vx,vy,vz,size:[x,y,z],color,life,spin,trail (smoke seconds),bounce} */
  function piece(kind,o,random=Math.random) {
    const set=sets[kind] ?? sets.chunk,i=next(set),d=set.parts[i],s=o.size,sp=o.spin ?? 9;
    Object.assign(d,{on:true,rest:false,age:0,life:(o.life ?? 8)*(.8+random()*.4),trail:o.trail ?? 0,clock:0,bounce:o.bounce ?? .3,flat:kind==='panel' || kind==='shard' || kind==='plank' || kind==='slab' || kind==='casing' || kind==='mag'?1:0,kind});
    d.settled=false;
    d.p.set(o.x,o.y,o.z);d.v.set(o.vx ?? 0,o.vy ?? 0,o.vz ?? 0);d.w.set(random()-.5,random()-.5,random()-.5).multiplyScalar(sp*2);
    if (Array.isArray(s)) d.s.set(s[0],s[1],s[2]); else d.s.setScalar(s);
    if (o.q) d.q.copy(o.q); else d.q.set(random()-.5,random()-.5,random()-.5,random()-.5).normalize();
    const c=o.color ?? [.4,.4,.4],k=.86+random()*.28;
    set.mesh.setColorAt(i,color.setRGB(c[0]*k,c[1]*k,c[2]*k));
    set.mesh.instanceColor.needsUpdate=true;
    set.top=Math.max(set.top,i+1);
    return d;
  }
  const up=new THREE.Vector3(0,1,0),n=new THREE.Vector3(),flat=new THREE.Quaternion();
  return {
    piece,
    /** Small mixed chunk: the general crash and impact debris. */
    add(x,y,z,vx,vy,vz,size,c,life=5,random=Math.random) {
      piece(random()<.5?'chunk':'brick',{x,y,z,vx,vy,vz,size:[size*(.6+random()),size*(.4+random()*.6),size*(.5+random()*.8)],color:c,life},random);
    },
    clear() {for (const set of Object.values(sets)) {for (const d of set.parts) d.on=false;set.head=set.top=set.mesh.count=0;set.mesh.visible=false;set.dirty=false;}},
    /** Pieces lying round a point are kicked along (a wheel, a foot, a blast). */
    kick(x,y,z,r,vx,vz) {
      const s=Math.hypot(vx,vz);
      for (const set of Object.values(sets)) for (let i=0;i<set.top;i++) {
        const d=set.parts[i];
        if (!d.on || d.kind==='casing' || Math.abs(d.p.x-x)>r || Math.abs(d.p.z-z)>r || Math.abs(d.p.y-y)>1.4) continue;
        const k=.6+Math.random()*.6;
        d.v.set(vx*k+(Math.random()-.5)*s*.4,Math.min(4,s*.18)*Math.random(),vz*k+(Math.random()-.5)*s*.4);
        d.w.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(s*1.5);
        d.rest=false;d.settled=false;d.age=Math.min(d.age,d.life-2);
      }
    },
    update(dt) {
      for (const set of Object.values(sets)) {
        if (!set.top) continue;
        let any=false;
        for (let i=0;i<set.top;i++) {
          const d=set.parts[i];
          if (!d.on) continue;
          d.age+=dt;
          if (d.age>d.life && d.rest || d.age>d.life+20) {d.on=false;sc.set(0,0,0);m.compose(d.p,d.q,sc);set.mesh.setMatrixAt(i,m);set.dirty=true;continue;}
          any=true;
          if (d.trail>0) {
            d.trail-=dt;d.clock+=dt;
            if (d.clock>.05) {d.clock=0;onTrail?.(d);}
          }
          if (!d.rest) {
            d.v.y-=9.81*dt;
            if (d.kind==='panel') d.v.multiplyScalar(Math.exp(-.35*dt));
            d.p.addScaledVector(d.v,dt);
            const a=d.w.length()*dt;
            if (a>1e-5) d.q.premultiply(dq.setFromAxisAngle(axis.copy(d.w).normalize(),a));
            const gr=groundAt(d.p.x,d.p.z,d.p.y+1),thick=d.kind==='wheel'?.36*d.s.y:d.kind==='panel'?.09:d.kind==='plank' || d.kind==='slab'?.07*d.s.y:d.kind==='mag'?.02:Math.max(.015,(d.flat?d.s.y:(d.s.x+d.s.y+d.s.z)/3)*.4),y=(gr?gr.y:d.p.y-1)+thick;
            if (d.p.y<y) {
              if (d.v.y<-3) onHit?.(d,-d.v.y);
              d.p.y=y;
              d.v.y=Math.abs(d.v.y)*d.bounce;
              const f=d.kind==='wheel'?.86:.6;
              d.v.x*=f;d.v.z*=f;d.w.multiplyScalar(.55);
              if (d.v.lengthSq()<.5) {
                d.rest=true;
                if (d.flat || d.kind==='wheel') { // lie along the ground
                  axis.set(d.kind==='wheel'?1:0,d.kind==='wheel'?0:1,0).applyQuaternion(d.q);
                  if (gr) n.set(gr.nx ?? 0,gr.ny ?? 1,gr.nz ?? 0); else n.copy(up);
                  if (axis.dot(n)<0) n.negate();
                  flat.setFromUnitVectors(axis,n);
                  d.q.premultiply(flat);
                  if (d.kind==='wheel') d.p.y=y-.2*d.s.y;
                }
              }
            }
          } else if (d.age<d.life-1.2 && d.settled) continue;
          // Sink at the end instead of vanishing.
          const k=Math.min(1,Math.max(0,(d.life-d.age)/1.2));
          sc.copy(d.s);
          if (d.rest && k<1) axis.copy(d.p).y-=(1-k)*d.s.y; else axis.copy(d.p);
          if (d.rest && k<.3) sc.multiplyScalar(k/.3);
          m.compose(axis,d.q,sc);set.mesh.setMatrixAt(i,m);
          d.settled=d.rest;
          set.dirty=true;
        }
        if (!any) {set.head=set.top=set.mesh.count=0;set.mesh.visible=false;set.dirty=false;continue;}
        set.mesh.count=set.top;set.mesh.visible=true;
        if (set.dirty) {
          const a=set.mesh.instanceMatrix;
          a.clearUpdateRanges();a.addUpdateRange(0,set.top*16);a.needsUpdate=true;
          set.dirty=false;
        }
      }
    },
    dispose() {for (const s of Object.values(sets)) {scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.dispose();s.mesh.dispose();}},
  };
}
