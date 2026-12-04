// The disc as seen. It is the only gauge there is: it swells with a bounce when it grows, turns a new colour and takes a
// new stripe each time it doubles, and draws what it broke into itself.
import * as THREE from 'three';
import {START,scaleOf} from './size.js';

const MOTES=220,TRAIL=260,LEAST=.0042,DEEP=.2222;
const SKINS=['#ff6a13','#ff2f4f','#e61fa8','#8a35ff','#2f6bff','#00b8d9','#14c97a','#b6e600','#ffc400','#fff4d6'].map(c=>new THREE.Color(c));
const CHIPS={wood:[.55,.36,.18],leaf:[.22,.5,.1],steel:[.55,.58,.62],sheet:[.75,.77,.8],plastic:[.85,.85,.88],glass:[.7,.9,1],concrete:[.62,.6,.57],brick:[.6,.24,.16],stone:[.55,.53,.5],rubber:[.1,.1,.1],net:[.6,.62,.64],cloth:[.8,.6,.5]};
const NEON=[.46,1,.012];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*(3-2*t);
const light=o=>new THREE.MeshBasicMaterial({color:new THREE.Color(...NEON),transparent:true,opacity:0,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,...o});

function bodyOf() { // an ordinary disc of radius 1
  const group=new THREE.Group(),profile=[[0,.1],[.52,.098],[.7,.086],[.84,.06],[.94,.016],[.985,-.05],[1,-.11],[.985,-.155],[.945,-.165],[.915,-.14],[.9,-.08],[.88,-.015],[.6,.03],[0,.04]];
  const shell=new THREE.MeshPhysicalMaterial({color:SKINS[0].clone(),roughness:.34,clearcoat:.5,clearcoatRoughness:.3,side:THREE.DoubleSide,emissive:new THREE.Color(0,0,0)});
  const body=new THREE.Mesh(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),96),shell);
  body.castShadow=body.receiveShadow=true;
  group.add(body);
  // Flight rings moulded into the shoulder, and a mark across the top: they show that it spins.
  const groove=new THREE.MeshStandardMaterial({color:'#101214',roughness:.6,transparent:true,opacity:.35}),mark=new THREE.MeshStandardMaterial({color:'#f5f7fa',roughness:.5,side:THREE.DoubleSide});
  for (const r of [.74,.78,.82]) {const m=new THREE.Mesh(new THREE.TorusGeometry(r,.0045,6,96).rotateX(-Math.PI/2),groove);m.position.y=.0805-(r-.74)*.28;group.add(m);}
  const hub=new THREE.Mesh(new THREE.RingGeometry(.09,.12,48).rotateX(-Math.PI/2),mark);
  hub.position.y=.103;
  group.add(hub);
  for (const a of [0,Math.PI]) {
    const bar=new THREE.Mesh(new THREE.PlaneGeometry(.05,.1).translate(0,.185,0).rotateX(-Math.PI/2),mark);
    bar.rotation.y=a;bar.position.y=.103;
    group.add(bar);
  }
  const stripes=SKINS.map((_,k)=>{
    const r=.68-k*.043,m=new THREE.Mesh(new THREE.RingGeometry(r-.012,r+.008,96).rotateX(-Math.PI/2),mark);
    m.position.y=.1025-Math.max(0,r-.52)*.07;m.visible=false;
    group.add(m);
    return {m,k:0};
  });
  const rim=new THREE.Mesh(new THREE.TorusGeometry(1.004,.03,10,96).rotateX(-Math.PI/2),light());
  rim.position.y=-.1;
  group.add(rim);
  return {group,shell,stripes,rim};
}
/** Bits of what was broken, thrown out and then drawn into the disc. */
function createMotes(scene) {
  const mesh=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1),new THREE.MeshStandardMaterial({roughness:.55}),MOTES),list=[],free=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),axis=new THREE.Vector3(),colour=new THREE.Color();
  mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(MOTES*3).fill(1),3);
  Object.assign(mesh,{frustumCulled:false,castShadow:false,name:'disc motes'});
  m.makeScale(0,0,0);
  for (let k=0;k<MOTES;k++) {mesh.setMatrixAt(k,m);free.push(k);}
  scene.add(mesh);
  const hide=o=>{m.makeScale(0,0,0);mesh.setMatrixAt(o.k,m);free.push(o.k);};
  return {
    add(x,y,z,vx,vy,vz,size,tone,life) {
      if (!free.length) return;
      const k=free.pop();
      list.push({k,x,y,z,vx,vy,vz,size,t:0,life,a:k*2.4,w:6+k%7});
      mesh.setColorAt(k,colour.setRGB(...tone));
      mesh.instanceColor.needsUpdate=true;
    },
    clear() {for (const o of list) hide(o);list.length=0;mesh.instanceMatrix.needsUpdate=true;},
    /** Returns how many reached the disc. */
    update(dt,to) {
      let home=0;
      for (let i=list.length-1;i>=0;i--) {
        const o=list[i];
        o.t+=dt;
        const u=o.t/o.life;
        if (u>=1) {hide(o);list.splice(i,1);home++;continue;}
        o.vy-=5*dt;
        o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
        const k=u<.25?0:smooth((u-.25)/.75)**1.4;
        p.set(o.x+(to.x-o.x)*k,o.y+(to.y-o.y)*k,o.z+(to.z-o.z)*k);
        q.setFromAxisAngle(axis.set(Math.sin(o.a),.6,Math.cos(o.a)).normalize(),o.t*o.w);
        m.compose(p,q,s.setScalar(o.size*(1-.75*k)*Math.min(1,u*9)));
        mesh.setMatrixAt(o.k,m);
      }
      mesh.visible=list.length>0;
      if (list.length || home) mesh.instanceMatrix.needsUpdate=true;
      return home;
    },
  };
}
/** The band of air it swept, as wide as it was there: a throw that grew is a trail that widens. */
function createTrail(scene) {
  const g=new THREE.BufferGeometry(),n=TRAIL*2,at=new Float32Array(n*3),fade=new Float32Array(n*2),index=[];
  for (let k=0;k<TRAIL-1;k++) index.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2);
  g.setAttribute('position',new THREE.BufferAttribute(at,3));
  g.setAttribute('fade',new THREE.BufferAttribute(fade,2));
  g.setIndex(index);
  const uColour={value:new THREE.Color(...NEON)},mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false,uniforms:{uColour},
    vertexShader:'attribute vec2 fade;varying vec2 vF;void main(){vF=fade;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vF;uniform vec3 uColour;void main(){float e=abs(vF.y);float a=(.07+.5*smoothstep(.6,1.,e)*(1.-smoothstep(.96,1.,e)))*vF.x*vF.x*vF.x;gl_FragColor=vec4(uColour,a);}'}));
  mesh.frustumCulled=false;mesh.renderOrder=8;mesh.visible=false;
  scene.add(mesh);
  let points=[];
  return {
    uColour,
    clear() {points=[];mesh.visible=false;},
    add(x,y,z,vx,vz,r) {
      const last=points.at(-1),l=Math.hypot(vx,vz);
      if (l<.3 || last && Math.hypot(x-last[0],y-last[1],z-last[2])<Math.max(.12,r*.16)) return;
      points.push([x,y,z,-vz/l*r,vx/l*r]);
      if (points.length>TRAIL) points=points.filter((_,i)=>i%2===0 || i>TRAIL*.7);
    },
    draw() {
      const c=points.length;
      mesh.visible=c>1;
      if (c<2) return;
      for (let k=0;k<c;k++) {
        const p=points[k];
        for (let s=0;s<2;s++) {
          const i=k*2+s,e=s?1:-1;
          at[i*3]=p[0]+p[3]*e;at[i*3+1]=p[1];at[i*3+2]=p[2]+p[4]*e;
          fade[i*2]=.08+.92*k/(c-1);fade[i*2+1]=e;
        }
      }
      g.attributes.position.needsUpdate=g.attributes.fade.needsUpdate=true;
      g.setDrawRange(0,(c-1)*6);
    },
  };
}
/** Rings of light that open from the disc as it grows. */
function createPulses(scene) {
  const list=Array.from({length:8},()=>{
    const m=new THREE.Mesh(new THREE.RingGeometry(.88,1,80).rotateX(-Math.PI/2),light());
    m.visible=false;m.renderOrder=9;scene.add(m);
    return {m,t:1,life:.4,from:1,to:2,power:1};
  });
  let at=0;
  return {
    add(radius,reach,power,life=.42,delay=0) {Object.assign(list[at=(at+1)%list.length],{t:-delay,life,from:radius,to:radius*reach,power});},
    update(dt,body) {
      for (const o of list) {
        o.t+=dt;
        const u=o.t/o.life;
        o.m.visible=u>=0 && u<1;
        if (!o.m.visible) continue;
        o.m.position.copy(body.position);o.m.quaternion.copy(body.quaternion);
        o.m.scale.setScalar(o.from+(o.to-o.from)*(1-(1-u)**2.4));
        o.m.material.opacity=(1-u)**1.6*o.power;
      }
    },
    clear() {for (const o of list) {o.t=o.life;o.m.visible=false;}},
  };
}

export function createDiscView(scene,disc) {
  const body=new THREE.Group(),{group,shell,stripes,rim}=bodyOf(),motes=createMotes(scene),trail=createTrail(scene),pulses=createPulses(scene);
  body.add(group);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.86,1,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#76ff03',transparent:true,opacity:.8,fog:false,toneMapped:false,depthWrite:false,depthTest:false}));
  ring.renderOrder=9;
  scene.add(body,ring);
  body.visible=ring.visible=false;
  const axis=new THREE.Vector3(),turn=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),tint=new THREE.Color(),lean=new THREE.Quaternion(),hot=new THREE.Color();
  // Drawn width follows the real one on a spring, in doublings, so a step of growth bounces the same at any size.
  let size=Math.log2(START),pace=0,spin=0,flash=0,wobble=0,wobbled=0,rings=0,held=0;
  const random=Math.random,countAt=level=>Math.min(stripes.length,Math.floor(level+1e-3));
  return {
    body,trail,
    get shown() {return 2**size;},
    show(on) {body.visible=on;if (!on) {ring.visible=false;trail.clear();motes.clear();pulses.clear();}},
    /** Straight to a size, without ceremony. */
    set(width) {size=Math.log2(width);pace=flash=wobble=0;rings=countAt(Math.log2(scaleOf(width)));stripes.forEach((o,k)=>{o.k=k<rings?1:0;o.m.visible=k<rings;});motes.clear();pulses.clear();},
    /** A thing at x,y,z was broken. q: its size against the limit; gain: the share the disc grew by; tall: its height. */
    broke({x,y,z,q,gain,matter,tall,vx,vz}) {
      const R=disc.width,n=Math.round(3+13*q*Math.min(1,gain*14)),tone=CHIPS[matter] ?? CHIPS.concrete;
      flash=Math.min(1.4,flash+.25+q);
      wobble=Math.min(.5,wobble+.12+.25*q);
      if (!gain) return;
      for (let k=0;k<n;k++) {
        const a=random()*6.283,o=R*(.5+random());
        motes.add(x+Math.cos(a)*R*.3,y+(random()-.3)*Math.min(tall,R*1.5),z+Math.sin(a)*R*.3,vx*.55+Math.cos(a)*o*3.4,R*(2+4*random()),vz*.55+Math.sin(a)*o*3.4,R*(.05+.075*random()),k%3?tone:NEON,.4+.28*random());
      }
      pace+=gain*9;
      pulses.add(R*1.02,1.5+gain*7,.35+gain*4.5);
    },
    blocked(hard) {wobble=Math.min(.7,wobble+.15+hard*.03);flash=Math.max(flash,.2);},
    /** lie: the ground it is on, for how it tilts there. */
    update(dt,s,plane,camera,waiting,lie=null) {
      const want=Math.log2(disc.diameter);
      // Stiff and a little loose: it overshoots and settles within half a second.
      for (let k=0;k<3;k++) {pace+=(300*(want-size)-15*pace)*dt/3;size+=pace*dt/3;}
      size=clamp(size,want-1.2,want+.8);
      const shown=2**size/2,far=camera.position.distanceTo(body.position),seen=clamp(far*LEAST/shown,1,8),stretch=clamp(pace*.05,-.3,.4),wide=shown*seen*(1+stretch*.12);
      body.position.set(s.x,s.y,s.z);
      // It rests on its rim, whatever size it is drawn at.
      if (s.mode!=='air') body.position.y+=shown*seen*DEEP*.75-disc.radius;
      // Between throws it hangs over where it lies, clear of the grass, turning.
      held+=((waiting?1:0)-held)*Math.min(1,dt*(waiting?4:20));
      body.position.y+=held*(.42+.05*Math.sin(performance.now()/520))*Math.sqrt(scaleOf(disc.diameter));
      body.scale.set(wide,shown*seen*(1-stretch*.5),wide);
      const home=motes.update(dt,body.position);
      if (home) flash=Math.min(1.4,flash+home*.045);
      pulses.update(dt,body);
      // --- attitude
      const slow=1/Math.sqrt(scaleOf(disc.diameter));
      spin+=dt*(s.mode==='air'?30:s.mode==='roll'?9:2.2*held)*Math.max(.12,slow);
      axis.set(...(s.mode==='air' && !s.bounces?plane:lie?[lie.nx,lie.ny,lie.nz]:[0,1,0])).normalize();
      turn.setFromUnitVectors(up,axis);
      wobbled+=dt*26*Math.max(.3,slow);
      wobble*=Math.exp(-3.2*dt);
      lean.setFromAxisAngle(axis.set(Math.cos(wobbled),0,Math.sin(wobbled)),wobble*.5);
      body.quaternion.slerp(turn.multiply(lean),Math.min(1,dt*14));
      group.rotation.y=spin;
      // --- skin: a colour for every doubling, and the stripe that counts it
      const level=Math.max(0,Math.log2(scaleOf(disc.diameter))),a=Math.min(SKINS.length-1,Math.floor(level)),b=Math.min(SKINS.length-1,a+1),count=countAt(level);
      tint.copy(SKINS[a]).lerp(SKINS[b],smooth(clamp((level-a-.4)/.6,0,1)));
      if (count>rings) {for (let k=0;k<3;k++) pulses.add(shown*1.02,2.6+k*.8,.95-k*.2,.6,k*.09);flash=1.4;rings=count;}
      flash*=Math.exp(-4.2*dt);
      shell.color.copy(tint);
      shell.emissive.copy(hot.setRGB(...NEON).lerp(tint,.5)).multiplyScalar(Math.min(1.1,flash)*.55);
      rim.material.opacity=Math.min(1,flash*.95);
      trail.uColour.value.setRGB(...NEON).lerp(tint,.35);
      stripes.forEach((o,k)=>{
        o.k+=((k<count?1:0)-o.k)*Math.min(1,dt*6);
        o.m.visible=o.k>.02;
        if (o.m.visible) o.m.scale.setScalar(.6+.4*o.k+.25*Math.sin(Math.min(1,o.k)*Math.PI));
      });
      // --- where it lies
      ring.visible=waiting;
      if (waiting) {
        ring.scale.setScalar(Math.max(shown,.1)*(1.5+.1*Math.sin(performance.now()/260)));
        ring.position.set(s.x,s.y-disc.radius+.03*Math.max(1,shown*2),s.z);
      }
      trail.draw();
    },
  };
}
