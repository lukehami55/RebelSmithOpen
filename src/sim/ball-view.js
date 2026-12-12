// The ball as seen: its own shape, never smaller than the eye can follow, and the line it flew.
import * as THREE from 'three';

const TRAIL=720,LEAST=.0032;

function meshOf(p) {
  const group=new THREE.Group(),lit=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.5,metalness:0,...o});
  const add=(geometry,material)=>{const m=new THREE.Mesh(geometry,material);m.castShadow=true;group.add(m);return m;};
  if (p.id==='frisbee') {
    const r=p.width,shape=[[0,.012],[r*.7,.011],[r*.9,.004],[r,-.012],[r*.97,-.02],[r*.9,-.014],[r*.86,-.002],[0,.003]].map(q=>new THREE.Vector2(...q));
    add(new THREE.LatheGeometry(shape,40),lit(p.color,{side:THREE.DoubleSide,roughness:.4}));
    const band=add(new THREE.RingGeometry(r*.32,r*.4,36),lit('#ffffff',{side:THREE.DoubleSide}));
    band.rotation.x=-Math.PI/2;band.position.y=.0135;
  } else if (p.id==='football') {
    const profile=Array.from({length:21},(_,i)=>{const t=i/20*2-1;return new THREE.Vector2(p.radius*Math.max(0,1-Math.abs(t)**2.1)**.8,t*p.length/2);});
    const body=add(new THREE.LatheGeometry(profile,24),lit(p.color,{roughness:.7}));
    body.rotation.x=Math.PI/2;
    for (const s of [-1,1]) {const ring=add(new THREE.CylinderGeometry(p.radius*.74,p.radius*.67,.014,24,1,true),lit('#f3f1ea'));ring.rotation.x=Math.PI/2*s;ring.position.z=s*p.length*.29;}
    const lace=add(new THREE.BoxGeometry(.012,.006,.1),lit('#f3f1ea'));lace.position.y=p.radius;
  } else {
    add(new THREE.SphereGeometry(p.radius,28,18),lit(p.color,{roughness:p.id==='golf'?.35:.45}));
    if (p.id==='soccer') {
      const g=(1+Math.sqrt(5))/2,dark=lit('#17191c');
      for (const [x,y,z] of [[0,1,g],[0,1,-g],[0,-1,g],[0,-1,-g],[1,g,0],[1,-g,0],[-1,g,0],[-1,-g,0],[g,0,1],[g,0,-1],[-g,0,1],[-g,0,-1]]) {
        const patch=add(new THREE.CircleGeometry(p.radius*.37,5),dark);
        patch.position.set(x,y,z).setLength(p.radius*.985);
        patch.lookAt(patch.position.clone().multiplyScalar(2));
      }
    }
  }
  return group;
}

/** A ribbon through past positions, the same width on screen at any distance. */
function createTrail(scene) {
  const g=new THREE.BufferGeometry(),n=TRAIL*2,at=new Float32Array(n*3),to=new Float32Array(n*3),side=new Float32Array(n),age=new Float32Array(n),index=[];
  for (let k=0;k<TRAIL-1;k++) index.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2);
  for (let k=0;k<TRAIL;k++) {side[k*2]=-1;side[k*2+1]=1;}
  g.setAttribute('position',new THREE.BufferAttribute(at,3));
  g.setAttribute('to',new THREE.BufferAttribute(to,3));
  g.setAttribute('side',new THREE.BufferAttribute(side,1));
  g.setAttribute('age',new THREE.BufferAttribute(age,1));
  g.setIndex(index);
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false,
    uniforms:{uView:{value:new THREE.Vector2(16,9)}},
    vertexShader:`attribute vec3 to;attribute float side;attribute float age;uniform vec2 uView;varying float vAge;
      void main(){
        vec4 a=projectionMatrix*viewMatrix*vec4(position,1.),b=projectionMatrix*viewMatrix*vec4(to,1.);
        vec2 d=(b.xy/max(.01,b.w)-a.xy/max(.01,a.w))*uView;float l=length(d);
        vec2 n=l>1e-5?vec2(-d.y,d.x)/l:vec2(1.,0.);
        a.xy+=n*side*.0035*(.35+.65*age)/uView*uView.y*a.w*2.;
        vAge=age;gl_Position=a;
      }`,
    fragmentShader:`varying float vAge;void main(){gl_FragColor=vec4(.46,1.,.012,vAge*vAge*.85);}`});
  const mesh=new THREE.Mesh(g,material);
  mesh.frustumCulled=false;mesh.renderOrder=8;
  scene.add(mesh);
  let points=[];
  return {
    material,
    clear() {points=[];g.setDrawRange(0,0);},
    add(x,y,z) {
      const last=points.at(-1);
      if (last && Math.hypot(x-last[0],y-last[1],z-last[2])<.12) return;
      points.push([x,y,z]);
      if (points.length>TRAIL) points=points.filter((_,i)=>i%2===0 || i>TRAIL*.7);
    },
    draw(aspect) {
      const c=points.length;
      material.uniforms.uView.value.set(aspect,1);
      mesh.visible=c>1;
      for (let k=0;k<c;k++) {
        const p=points[k],q=points[k+1],r=q ?? p,o=points[k-1];
        for (let s=0;s<2;s++) {
          const i=(k*2+s)*3;
          at[i]=p[0];at[i+1]=p[1];at[i+2]=p[2];
          to[i]=q?r[0]:o?2*p[0]-o[0]:p[0];to[i+1]=q?r[1]:o?2*p[1]-o[1]:p[1];to[i+2]=q?r[2]:o?2*p[2]-o[2]:p[2];
          age[k*2+s]=.12+.88*k/Math.max(1,c-1);
        }
      }
      for (const name of ['position','to','age']) g.attributes[name].needsUpdate=true;
      g.setDrawRange(0,Math.max(0,c-1)*6);
    },
  };
}

// A dark keyline around both edges keeps the marker legible against sky, grass and shade.
function marker(color,flat) {
  const group=new THREE.Group();
  for (const [inner,outer,ink] of [[.64,1,'#0b0c0e'],[.73,.92,color]]) {
    const m=new THREE.Mesh(new THREE.RingGeometry(inner,outer,48),new THREE.MeshBasicMaterial({
      color:ink,transparent:true,fog:false,toneMapped:false,depthWrite:false,depthTest:false,side:THREE.DoubleSide,
    }));
    m.renderOrder=10+group.children.length;
    group.add(m);
  }
  if (flat) group.rotation.x=-Math.PI/2;
  return group;
}

export function createBallView(scene,p) {
  const body=new THREE.Group(),shape=meshOf(p),trail=createTrail(scene);
  body.add(shape);
  // Where the ball lies, when it is too small to see in the grass.
  const ring=marker('#76ff03',true),halo=marker('#ffffff',false),landing=marker('#ffbf47',true);
  scene.add(body,ring,halo,landing);
  landing.visible=false;
  const axis=new THREE.Vector3(),turn=new THREE.Quaternion(),ahead=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),m=new THREE.Matrix4(),q=new THREE.Quaternion(),zero=new THREE.Vector3();
  let spiral=0;
  return {
    trail,
    show(on) {body.visible=on;if (!on) {ring.visible=halo.visible=landing.visible=false;trail.clear();trail.draw(1);}},
    landed(point) {
      landing.visible=Boolean(point);
      if (point) landing.position.set(point.x,point.y-p.radius+.025,point.z);
    },
    /** s: ball state; plane: a disc's normal; waiting: it lies ready to be played. */
    update(dt,s,plane,camera,waiting) {
      body.position.set(s.x,s.y,s.z);
      const far=camera.position.distanceTo(body.position),size=p.width ?? p.radius,scale=Math.max(1,Math.min(60,far*LEAST/size));
      body.scale.setScalar(scale);
      // Drawn larger, it still rests on the ground it is on.
      body.position.y+=(scale-1)*p.radius*(s.mode==='air'?0:1);
      const v=Math.hypot(s.vx,s.vy,s.vz),flat=Math.hypot(s.vx,s.vz);
      if (p.disc) {
        spiral+=dt*(s.mode==='air'?28:s.mode==='roll'?8:0);
        axis.set(...(s.mode==='air' && !s.bounces?plane:[s.nx,1,s.nz])).normalize();
        turn.setFromUnitVectors(up,axis);
        body.quaternion.slerp(turn,Math.min(1,dt*12));
        shape.rotation.y=spiral;
      } else if (p.oval && s.mode==='air' && !s.bounces && v>1) {
        ahead.set(s.vx,s.vy,s.vz);
        body.quaternion.slerp(q.setFromRotationMatrix(m.lookAt(ahead,zero,up)),Math.min(1,dt*9));
        spiral+=dt*50;shape.rotation.z=spiral;
      } else if (flat>.02 && s.mode!=='rest') {
        axis.set(s.vz,0,-s.vx).normalize();
        const back=s.mode==='air' && !s.bounces && s.spin>0?-Math.min(60,s.spin):Math.min(60,flat/p.radius);
        turn.setFromAxisAngle(axis,back*dt);
        body.quaternion.premultiply(turn);
      }
      halo.visible=true;
      halo.position.copy(body.position);halo.quaternion.copy(camera.quaternion);
      halo.scale.setScalar(Math.max(size*scale*1.65,far*.018));
      if (landing.visible) landing.scale.setScalar(Math.max(.28,camera.position.distanceTo(landing.position)*.039));
      ring.visible=waiting || s.mode==='rest';
      if (ring.visible) {
        const beat=1+.12*Math.sin(performance.now()/260);
        ring.scale.setScalar(Math.max(size*2.7,.21,far*.05)*beat);
        ring.position.set(s.x,s.y-p.radius+.03,s.z);
      }
      trail.draw(camera.aspect);
    },
  };
}
