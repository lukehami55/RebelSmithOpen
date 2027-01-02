// Loose pieces with simple rigid motion: stone, brick, planks, glass, sheet metal, wheels.
// One instanced mesh per shape. A piece stays where it came to rest: once its time is up it goes when nobody can see it, and
// a full pool gives up the oldest one out of sight or turns the new one away. Nothing sinks or vanishes in view.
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
  const leaf=new THREE.PlaneGeometry(1,.62,2,1),lp=leaf.attributes.position;
  for (let i=0;i<lp.count;i++) lp.setZ(i,Math.abs(lp.getX(i))*.36);
  leaf.computeVertexNormals();leaf.rotateX(Math.PI/2);
  const wheel=new THREE.BufferGeometry(),parts=[tyre.toNonIndexed(),hub.toNonIndexed()],pos=[],nor=[],col=[];
  parts.forEach((g,k)=>{pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);for (let i=0;i<g.attributes.position.count;i++) col.push(...(k?[.28,.28,.29]:[.022,.022,.023]));});
  wheel.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));wheel.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));wheel.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return {
    chunk:[jitter(new THREE.DodecahedronGeometry(.56,0),.3,3),460,{roughness:.95}],
    brick:[jitter(new THREE.BoxGeometry(1,.34,.5,2,1,1),.07,5),320,{roughness:.92}],
    plank:[jitter(new THREE.BoxGeometry(1,.05,.16,4,1,1),.045,7),220,{roughness:.85}],
    slab:[jitter(new THREE.BoxGeometry(1,.14,.8,3,1,2),.1,9),170,{roughness:.93}],
    shard:[shard,260,{roughness:.06,metalness:.1,side:THREE.DoubleSide,transparent:true,opacity:.62,envMapIntensity:1.6}],
    panel:[panel,48,{roughness:.42,metalness:.45,side:THREE.DoubleSide}],
    wheel:[wheel,14,{roughness:.8,vertexColors:true}],
    leaf:[leaf,190,{roughness:.9,side:THREE.DoubleSide}],
    mag:[new THREE.BoxGeometry(.026,.185,.062,1,3,1).applyMatrix4(new THREE.Matrix4().makeShear(0,0,0,0,0,.16)),10,{roughness:.55,metalness:.35}],
    casing:[new THREE.CylinderGeometry(.5,.5,1,7).rotateX(Math.PI/2),40,{roughness:.28,metalness:.9}],
  };
}

/** Broken stone has a grain: seen from near by, a piece of one plain colour with flat sides looks like a toy. Measured in metres, so that a large piece
 *  is not a small one enlarged; what is finer than a dot of the picture fades out, so that nothing glitters far away. */
function grained(material) {
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGrain;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
vGrain=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))+vec3(3.7,1.9,5.3)*float(gl_InstanceID%64);
#else
vGrain=position;
#endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vGrain;
float grainHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float grain(vec3 p) {vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(grainHash(i),grainHash(i+vec3(1,0,0)),f.x),mix(grainHash(i+vec3(0,1,0)),grainHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(grainHash(i+vec3(0,0,1)),grainHash(i+vec3(1,0,1)),f.x),mix(grainHash(i+vec3(0,1,1)),grainHash(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
float grainDot=length(fwidth(vGrain)),grainRise=0.;
if (grainDot<.16) {
float a=1.-smoothstep(.06,.16,grainDot),b=1.-smoothstep(.02,.055,grainDot),c=1.-smoothstep(.006,.018,grainDot);
float broad=grain(vGrain*2.7)*.65+grain(vGrain*6.1+3.)*.35,mid=b>0.?grain(vGrain*14.):.5,fine=c>0.?grain(vGrain*47.):.5;
float pit=smoothstep(.7,.86,mid)*b,pebble=smoothstep(.72,.8,grain(vGrain*23.+7.))*b;
diffuseColor.rgb*=1.+a*(broad-.5)*.8+b*(mid-.5)*.35+c*(fine-.5)*.55-pit*.3;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*(.75+.8*fine),pebble*.5);
grainRise=a*broad*.12;
}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if (grainRise!=0.) {
vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float turn=dot(px,r1);
normal=normalize(abs(turn)*normal-sign(turn)*(dFdx(grainRise)*r1+dFdy(grainRise)*r2)*faceDirection);
}`);
  };
  material.customProgramCacheKey=()=>'game-stone';
  return material;
}

export function createDebris(scene,groundAt,{detail=1,onTrail=null,onHit=null,wind=null}={}) {
  const sets={},m=new THREE.Matrix4(),dq=new THREE.Quaternion(),axis=new THREE.Vector3(),sc=new THREE.Vector3(),color=new THREE.Color();
  for (const [kind,[geometry,cap,options]] of Object.entries(shapes())) {
    const capacity=Math.max(8,Math.round(cap*Math.min(1.4,detail))),material=new THREE.MeshStandardMaterial(options),mesh=new THREE.InstancedMesh(geometry,material,capacity);
    if (/chunk|brick|slab/.test(kind)) grained(material);
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3).fill(1),3);
    Object.assign(mesh,{frustumCulled:false,castShadow:!/shard|casing|leaf/.test(kind),receiveShadow:true,count:0,visible:false,name:'debris '+kind});
    scene.add(mesh);
    sets[kind]={mesh,capacity,head:0,top:0,live:0,parts:Array.from({length:capacity},part)};
  }
  const spare=part(),frustum=new THREE.Frustum(),ball=new THREE.Sphere(),eye=new THREE.Vector3();
  let looking=false,turn=0;
  function part() {return {on:false,p:new THREE.Vector3(),v:new THREE.Vector3(),q:new THREE.Quaternion(),w:new THREE.Vector3(),s:new THREE.Vector3(),to:new THREE.Quaternion(),age:0,life:0,rest:false,lay:0,trail:0,clock:0,bounce:.3,flat:0,air:0,floor:-1e9};}
  /** Out of the picture, or smaller in it than a dot. */
  function unseen(d) {
    if (!looking) return true;
    const size=Math.max(d.s.x,d.s.y,d.s.z);
    ball.center.copy(d.p);ball.radius=size+.6;
    return d.p.distanceTo(eye)>size*1100 || !frustum.intersectsSphere(ball);
  }
  function next(set) {
    for (let k=0;k<set.capacity;k++) {const i=(set.head+k)%set.capacity;if (!set.parts[i].on) {set.head=(i+1)%set.capacity;return i;}}
    let best=-1,old=-1;
    set.parts.forEach((d,i)=>{if (d.rest && d.age>old && unseen(d)) {old=d.age;best=i;}});
    return best;
  }
  /** o: {x,y,z,vx,vy,vz,size:[x,y,z],color,life,spin,trail (smoke seconds),bounce} */
  function piece(kind,o,random=Math.random) {
    const set=sets[kind] ?? sets.chunk,i=next(set),d=set.parts[i] ?? spare,s=o.size,sp=o.spin ?? 9;
    Object.assign(d,{on:true,rest:false,age:0,life:(o.life ?? 8)*(.8+random()*.4),trail:o.trail ?? 0,clock:0,bounce:o.bounce ?? .3,flat:kind==='panel' || kind==='shard' || kind==='plank' || kind==='slab' || kind==='casing' || kind==='mag' || kind==='leaf'?1:0,kind,lay:0,floor:-1e9,dusty:o.dusty});
    d.settled=false;d.seed=random()*6.283;
    d.p.set(o.x,o.y,o.z);d.v.set(o.vx ?? 0,o.vy ?? 0,o.vz ?? 0);d.w.set(random()-.5,random()-.5,random()-.5).multiplyScalar(sp*2);
    if (Array.isArray(s)) d.s.set(s[0],s[1],s[2]); else d.s.setScalar(s);
    // Small pieces are stopped by the air much sooner than large ones.
    d.air=kind==='wheel' || kind==='casing' || kind==='mag'?0:Math.min(1.1,.013/Math.max(.01,(d.s.x+d.s.z)*.5));
    if (o.q) d.q.copy(o.q); else d.q.set(random()-.5,random()-.5,random()-.5,random()-.5).normalize();
    if (i<0) return d; // no room, and every piece lying there is in view
    const c=o.color ?? [.4,.4,.4],k=.86+random()*.28;
    set.mesh.setColorAt(i,color.setRGB(c[0]*k,c[1]*k,c[2]*k));
    set.mesh.instanceColor.needsUpdate=true;
    set.top=Math.max(set.top,i+1);
    return d;
  }
  const up=new THREE.Vector3(0,1,0),n=new THREE.Vector3(),flat=new THREE.Quaternion();
  const turned=(d,dt)=>{const a=d.w.length()*dt;if (a>1e-5) d.q.premultiply(dq.setFromAxisAngle(axis.copy(d.w).normalize(),a));};
  /** Comes to rest: what is flat lies along the ground, turned there over a moment. */
  function settle(d,gr) {
    d.rest=true;d.v.set(0,0,0);
    if (!d.flat && d.kind!=='wheel' && d.kind!=='brick') return;
    axis.set(d.kind==='wheel'?1:0,d.kind==='wheel'?0:1,0).applyQuaternion(d.q);
    if (gr) n.set(gr.nx ?? 0,gr.ny ?? 1,gr.nz ?? 0); else n.copy(up);
    if (axis.dot(n)<0) n.negate();
    d.to.copy(d.q).premultiply(flat.setFromUnitVectors(axis,n));d.lay=d.kind==='leaf'?.3:.14;
    if (d.kind==='wheel') d.p.y-=.2*d.s.y;
  }
  /** Leaves and paper: they fall no faster than a person walks, swing from side to side and go with the wind. */
  function flutter(d,dt) {
    const k=1-Math.exp(-2.6*dt),t=d.age+d.seed,wx=(wind?.x ?? 0)*.55,wz=(wind?.z ?? 0)*.55,fall=.65+.35*Math.sin(d.seed*5);
    d.v.x+=(wx+Math.sin(t*2.3+d.seed)*.9-d.v.x)*k;d.v.z+=(wz+Math.cos(t*1.9+d.seed*2)*.9-d.v.z)*k;d.v.y+=(-fall-.45*Math.sin(t*4.6+d.seed*2)-d.v.y)*k;
    d.p.addScaledVector(d.v,dt);turned(d,dt);
    if (d.p.y>d.floor+3) {if (d.floor<-1e8) d.floor=(groundAt(d.p.x,d.p.z,d.p.y+1)?.y ?? d.p.y-3); if (d.p.y>d.floor+3) return;}
    const gr=groundAt(d.p.x,d.p.z,d.p.y+1);
    d.floor=gr?gr.y:d.p.y-1;
    if (d.p.y<d.floor+.02) {d.p.y=d.floor+.02;settle(d,gr);}
  }
  function fly(d,dt) {
    d.v.y-=9.81*dt;
    d.v.multiplyScalar(Math.exp(-(d.kind==='panel'?.35:d.air)*dt));
    d.p.addScaledVector(d.v,dt);turned(d,dt);
    // Well above the ground it last saw, a piece need not look for it.
    if (d.floor>-1e8 && d.p.y>d.floor+8 && d.v.y>-4) return;
    const gr=groundAt(d.p.x,d.p.z,d.p.y+1),thick=d.kind==='wheel'?.36*d.s.y:d.kind==='panel'?.09:d.kind==='plank' || d.kind==='slab'?.07*d.s.y:d.kind==='brick'?.17*d.s.y:d.kind==='mag'?.02:Math.max(.01,(d.flat?d.s.y:(d.s.x+d.s.y+d.s.z)/3)*.4),y=(gr?gr.y:d.p.y-1)+thick;
    d.floor=y;
    if (d.p.y>=y) return;
    const hard=-d.v.y,round=d.kind==='chunk' || d.kind==='brick';
    if (hard>3) onHit?.(d,hard);
    d.p.y=y;
    if (hard>1.1) { // a bounce: it loses speed and starts to turn over the way it goes
      d.v.y=hard*d.bounce;
      const f=d.kind==='wheel'?.86:round?.7:.6;
      d.v.x*=f;d.v.z*=f;d.w.multiplyScalar(.55);
    } else {
      d.v.y=0;
      const v=Math.hypot(d.v.x,d.v.z),slow=(d.kind==='wheel'?1.2:round?2.6:5.5)*dt,f=v>slow?1-slow/v:0;
      d.v.x*=f;d.v.z*=f;
      if (!round) d.w.multiplyScalar(Math.exp(-9*dt));
    }
    if (round) {const g=Math.min(1,dt*18+.2),b=1/Math.max(.04,(d.s.x+d.s.y+d.s.z)/3*.5);d.w.x+=(Math.max(-26,Math.min(26,d.v.z*b))-d.w.x)*g;d.w.y*=1-g;d.w.z+=(Math.max(-26,Math.min(26,-d.v.x*b))-d.w.z)*g;}
    if (d.v.lengthSq()<.14) settle(d,gr);
  }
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
    /** camera: whose picture decides what may go. */
    update(dt,camera=null) {
      looking=Boolean(camera);turn=(turn+1)%8;
      if (camera) {frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));eye.setFromMatrixPosition(camera.matrixWorld);}
      for (const set of Object.values(sets)) {
        if (!set.top) continue;
        let any=false;
        for (let i=0;i<set.top;i++) {
          const d=set.parts[i];
          if (!d.on) continue;
          d.age+=dt;
          if ((d.age>d.life && d.rest || d.age>d.life+20) && (!looking || i%8===turn && unseen(d))) {d.on=false;sc.set(0,0,0);m.compose(d.p,d.q,sc);set.mesh.setMatrixAt(i,m);set.dirty=true;continue;}
          any=true;
          if (d.trail>0) {
            d.trail-=dt;d.clock+=dt;
            if (d.clock>.05) {d.clock=0;onTrail?.(d);}
          }
          if (!d.rest) {if (d.kind==='leaf') flutter(d,dt); else fly(d,dt);}
          else if (d.lay>0) {d.q.slerp(d.to,Math.min(1,dt/d.lay));d.lay-=dt;}
          else if (d.settled) continue;
          m.compose(d.p,d.q,d.s);set.mesh.setMatrixAt(i,m);
          d.settled=d.rest && d.lay<=0;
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
