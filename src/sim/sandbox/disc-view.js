// The projectile is the gauge: it swells on a spring, takes a mark each time it doubles, and draws what it broke into itself.
import * as THREE from 'three';
import {START,scaleOf} from './size.js';
import {createProjectileBody} from './bodies.js';

const MOTES=220,TRAIL=260,PULSES=8;
const SKINS=['#ff6a13','#ff2f4f','#e61fa8','#8a35ff','#2f6bff','#00b8d9','#14c97a','#b6e600','#ffc400','#fff4d6'].map(c=>new THREE.Color(c));
const CHIPS={wood:[.55,.36,.18],leaf:[.22,.5,.1],steel:[.55,.58,.62],sheet:[.75,.77,.8],plastic:[.85,.85,.88],glass:[.7,.9,1],concrete:[.62,.6,.57],brick:[.6,.24,.16],stone:[.55,.53,.5],rubber:[.1,.1,.1],net:[.6,.62,.64],cloth:[.8,.6,.5]};
const NEON=new THREE.Color(.46,1,.012),NEON_CHIP=[.46,1,.012];
const UP=new THREE.Vector3(0,1,0),FORWARD=new THREE.Vector3(0,0,1);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*(3-2*t);

/** Bits of what was broken, thrown out and then drawn into the projectile. */
function createMotes(scene) {
  const mesh=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1),new THREE.MeshStandardMaterial({roughness:.55}),MOTES);
  const particles=Array.from({length:MOTES},(_,i)=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,t:0,life:1,angle:i*2.4,spin:6+i%7}));
  const matrix=new THREE.Matrix4(),turn=new THREE.Quaternion(),point=new THREE.Vector3(),scale=new THREE.Vector3(),axis=new THREE.Vector3(),colour=new THREE.Color();
  mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(MOTES*3).fill(1),3);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  Object.assign(mesh,{frustumCulled:false,visible:false,count:0,name:'projectile motes'});
  scene.add(mesh);
  let count=0;
  return {
    add(x,y,z,vx,vy,vz,size,tone,life) {
      if (count===MOTES) return;
      const p=particles[count++];
      p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.size=size;p.t=0;p.life=life;p.tone=tone;
    },
    clear() {count=mesh.count=0;mesh.visible=false;},
    update(dt,to) {
      let home=0;
      for (let i=0;i<count;) {
        const p=particles[i];
        p.t+=dt;
        const u=p.t/p.life;
        if (u>=1) {
          particles[i]=particles[--count];
          particles[count]=p;
          home++;
          continue;
        }
        p.vy-=5*dt;
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
        const pull=u<.25?0:smooth((u-.25)/.75)**1.4;
        point.set(p.x+(to.x-p.x)*pull,p.y+(to.y-p.y)*pull,p.z+(to.z-p.z)*pull);
        turn.setFromAxisAngle(axis.set(Math.sin(p.angle),.6,Math.cos(p.angle)).normalize(),p.t*p.spin);
        matrix.compose(point,turn,scale.setScalar(p.size*(1-.75*pull)*Math.min(1,u*9)));
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,colour.setRGB(p.tone[0],p.tone[1],p.tone[2]));
        i++;
      }
      mesh.count=count;
      mesh.visible=count>0;
      if (count) mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
      return home;
    },
  };
}

/** The band of air it swept records its world-space width at every point. */
function createTrail(scene,flat) {
  const geometry=new THREE.BufferGeometry(),n=TRAIL*2,index=[];
  const pos=new Float32Array(n*3),dir=new Float32Array(n*3),edge=new Float32Array(n*3);
  const points=new Float32Array(TRAIL*6);
  for (let k=0;k<TRAIL-1;k++) index.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2);
  geometry.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('along',new THREE.BufferAttribute(dir,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('edge',new THREE.BufferAttribute(edge,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(index);
  const uColour={value:NEON.clone()},material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,toneMapped:false,
    uniforms:{uColour,uFlat:{value:flat}},
    vertexShader:`
      attribute vec3 along;
      attribute vec3 edge;
      uniform bool uFlat;
      varying vec2 vFade;
      void main() {
        vec4 center=viewMatrix*vec4(position,1.);
        vec3 wide;
        if (uFlat) wide=mat3(viewMatrix)*along;
        else {
          vec3 crosswise=cross(mat3(viewMatrix)*along,center.xyz);
          float len=length(crosswise);
          wide=len>.00001?crosswise/len:vec3(1.,0.,0.);
        }
        center.xyz+=wide*edge.x*edge.y;
        vFade=edge.yz;
        gl_Position=projectionMatrix*center;
      }
    `,
    fragmentShader:`
      varying vec2 vFade;
      uniform vec3 uColour;
      void main() {
        float edge=abs(vFade.x);
        float rim=smoothstep(.62,.96,edge)*(1.-smoothstep(.96,1.,edge));
        float a=(.075+.62*rim)*vFade.y*vFade.y*vFade.y;
        gl_FragColor=vec4(uColour,a);
      }
    `,
  });
  const mesh=new THREE.Mesh(geometry,material);
  Object.assign(mesh,{frustumCulled:false,visible:false,renderOrder:8,name:'projectile trail'});
  scene.add(mesh);
  let start=0,count=0,dirty=false;
  return {
    uColour,
    clear() {start=count=0;dirty=false;mesh.visible=false;},
    add(x,y,z,vx,vz,r) {
      const speed=Math.hypot(vx,vz);
      if (flat && speed<.3) return;
      const last=(start+count-1)%TRAIL*6;
      if (count && Math.hypot(x-points[last],y-points[last+1],z-points[last+2])<Math.max(flat?.12:.018,r*.16)) return;
      const at=(start+count)%TRAIL*6;
      points[at]=x;points[at+1]=y;points[at+2]=z;
      points[at+3]=r;points[at+4]=flat?-vz/speed:0;points[at+5]=flat?vx/speed:0;
      if (count===TRAIL) start=(start+1)%TRAIL;
      else count++;
      dirty=true;
    },
    draw() {
      if (!dirty) return;
      dirty=false;
      mesh.visible=count>1;
      if (!mesh.visible) return;
      for (let k=0;k<count;k++) {
        const at=(start+k)%TRAIL*6;
        const before=(start+Math.max(0,k-1))%TRAIL*6,after=(start+Math.min(count-1,k+1))%TRAIL*6;
        for (let s=0;s<2;s++) {
          const i=(k*2+s)*3;
          pos[i]=points[at];pos[i+1]=points[at+1];pos[i+2]=points[at+2];
          dir[i]=flat?points[at+4]:points[after]-points[before];
          dir[i+1]=flat?0:points[after+1]-points[before+1];
          dir[i+2]=flat?points[at+5]:points[after+2]-points[before+2];
          edge[i]=points[at+3];edge[i+1]=s?1:-1;edge[i+2]=.08+.92*k/(count-1);
        }
      }
      geometry.attributes.position.needsUpdate=geometry.attributes.along.needsUpdate=geometry.attributes.edge.needsUpdate=true;
      geometry.setDrawRange(0,(count-1)*6);
    },
  };
}

/** One instanced draw for every overlapping ring of light. */
function createPulses(scene) {
  const geometry=new THREE.RingGeometry(.86,1,80);
  const opacity=new THREE.InstancedBufferAttribute(new Float32Array(PULSES),1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('pulseOpacity',opacity);
  const uColour={value:NEON.clone()},material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,blending:THREE.AdditiveBlending,toneMapped:false,
    uniforms:{uColour},
    vertexShader:`
      attribute float pulseOpacity;
      varying float vOpacity;
      varying vec2 vRing;
      void main() {
        vOpacity=pulseOpacity;vRing=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform vec3 uColour;
      varying float vOpacity;
      varying vec2 vRing;
      void main() {
        float r=length(vRing);
        float line=smoothstep(.89,.972,r)*(1.-smoothstep(.979,1.,r));
        gl_FragColor=vec4(uColour,line*vOpacity*.73);
      }
    `,
  });
  const mesh=new THREE.InstancedMesh(geometry,material,PULSES);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  Object.assign(mesh,{frustumCulled:false,visible:false,count:0,renderOrder:9,name:'projectile growth pulses'});
  scene.add(mesh);
  const list=Array.from({length:PULSES},()=>({t:1,life:.4,from:1,to:2,power:1}));
  const matrix=new THREE.Matrix4(),scale=new THREE.Vector3(),turn=new THREE.Quaternion();
  let next=0;
  return {
    uColour,
    add(radius,reach,power,life=.42,delay=0) {
      const pulse=list[next];
      next=(next+1)%list.length;
      pulse.t=-delay;pulse.life=life;pulse.from=radius;pulse.to=radius*reach;pulse.power=power;
    },
    update(dt,position,normal) {
      turn.setFromUnitVectors(FORWARD,normal);
      let n=0;
      for (let i=0;i<list.length;i++) {
        const o=list[i];
        if (o.t>=o.life) continue;
        o.t+=dt;
        const u=o.t/o.life;
        if (u<0 || u>=1) continue;
        matrix.compose(position,turn,scale.setScalar(o.from+(o.to-o.from)*(1-(1-u)**2.4)));
        mesh.setMatrixAt(n,matrix);
        opacity.setX(n++,(1-u)**1.6*o.power);
      }
      mesh.count=n;
      mesh.visible=n>0;
      if (n) mesh.instanceMatrix.needsUpdate=opacity.needsUpdate=true;
    },
    clear() {
      for (const o of list) o.t=o.life;
      mesh.count=0;mesh.visible=false;
    },
  };
}

export function createDiscView(scene,disc) {
  const id=disc.id ?? 'frisbee',frisbee=id==='frisbee',football=id==='football';
  const body=new THREE.Group(),{group,skin,uniforms,shell,profile}=createProjectileBody(id);
  const motes=createMotes(scene),trail=createTrail(scene,frisbee),pulses=createPulses(scene);
  group.matrixAutoUpdate=false;
  body.add(group);
  // The ring on the ground beneath it fills round like a loading circle while the next throw is made ready (from the far side, the
  // way the eye looks, clockwise), then stands whole and breathes: it is the sign that a throw can be taken.
  const uFill={value:1},ring=new THREE.Mesh(new THREE.RingGeometry(.86,1,96).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,toneMapped:false,
    uniforms:{uFill,uColour:{value:NEON.clone()}},
    vertexShader:`
      varying vec2 vAt;
      void main() {vAt=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      uniform float uFill;
      uniform vec3 uColour;
      varying vec2 vAt;
      void main() {
        float turn=fract(atan(vAt.x,-vAt.y)/6.2831853+1.);
        float edge=fwidth(turn)*1.5,done=uFill>=1.?1.:1.-smoothstep(uFill-edge,uFill+edge,turn);
        gl_FragColor=vec4(uColour*mix(.55,1.,done),mix(.1,.95,done));
      }
    `,
  }));
  ring.renderOrder=9;
  scene.add(body,ring);
  body.visible=ring.visible=shell.visible=false;
  const fallbackWidth=frisbee?START/2:disc.radius;
  const levelOf=width=>Math.max(0,disc.level ?? Math.log2(scaleOf(width)));
  const countAt=level=>clamp(Math.floor(level+1e-3),0,10);
  const axis=new THREE.Vector3(),direction=new THREE.Vector3(),ground=new THREE.Vector3(),planeNormal=new THREE.Vector3();
  const contact=new THREE.Vector3(),velocity=new THREE.Vector3(),axes=new THREE.Vector3();
  const turn=new THREE.Quaternion(),orient=new THREE.Quaternion(),lean=new THREE.Quaternion(),inverse=new THREE.Quaternion();
  const affine=new THREE.Matrix4(),rotation=new THREE.Matrix4(),tint=new THREE.Color(),hot=new THREE.Color();
  const marks=uniforms.uMarks.value;
  // flash: what breaking gives it; shine: what is shown, which follows flash over a few frames, so that a run of small hits glows and
  // does not strobe.
  let size=Math.log2(disc.width ?? fallbackWidth),pace=0,spin=0,flash=0,shine=0,rings=0,held=0,ready=null,whole=0;
  // A thrown one waits held up at the height it will leave the hand from (hover, metres over where it lies); raised: how far up it
  // is drawn now, so that the throw starts exactly there.
  let hover=0,raised=0;
  // Its tilt off its flying plane, as a horizontal axis whose length is the angle: a hit lifts the edge that met it, then the tilt
  // goes round with the spin and dies away, as slowly as the disc is large (its own time runs slower by its pace).
  let tiltX=0,tiltZ=0;
  const kick=(dx,dz,angle)=>{const l=Math.hypot(dx,dz);if (l<1e-6) return;tiltX+=-dz/l*angle;tiltZ+=dx/l*angle;const a=Math.hypot(tiltX,tiltZ);if (a>.3) {tiltX*=.3/a;tiltZ*=.3/a;}};
  let lastBottom=NaN,lastBounces=0,contactY=0,contactTime=Infinity;
  let stretch=0,side=1;

  function support(normal) {
    // Bring the normal into the stretched, rotated body's local coordinates.
    contact.copy(normal).multiplyScalar(side).addScaledVector(direction,normal.dot(direction)*stretch);
    contact.applyQuaternion(inverse.copy(orient).invert()).multiply(axes);
    if (!profile) return contact.length();
    const axial=football?-contact.z:-contact.y;
    const radial=football?Math.hypot(contact.x,contact.y):Math.hypot(contact.x,contact.z);
    let height=0;
    for (let i=0;i<profile.length;i++) height=Math.max(height,profile[i][0]*radial+profile[i][1]*axial);
    return height;
  }

  function finish(level) {
    const a=Math.min(SKINS.length-1,Math.floor(level)),b=Math.min(SKINS.length-1,a+1);
    tint.copy(SKINS[a]).lerp(SKINS[b],smooth(clamp((level-a-.4)/.6,0,1)));
    uniforms.uTint.value.copy(tint);
    uniforms.uGrowth.value=smooth(clamp(level,0,1));
    hot.copy(NEON).lerp(tint,.48);
    skin.emissive.copy(hot).multiplyScalar(Math.min(1.05,shine)*(frisbee?.24:.16));
    shell.material.uniforms.uHot.value.copy(hot);
    shell.material.uniforms.uFlash.value=Math.min(.8,shine*.78);
    shell.visible=shine>.008;
    trail.uColour.value.copy(NEON).lerp(tint,.30);
    pulses.uColour.value.copy(NEON).lerp(tint,.29);
  }
  finish(levelOf(disc.diameter ?? START));

  return {
    body,trail,
    get shown() {return 2**size;},
    show(on) {body.visible=on;if (!on) {ring.visible=false;trail.clear();motes.clear();pulses.clear();}},
    /** Straight to the current drawn size and growth level, without ceremony. */
    set(width) {
      size=Math.log2(disc.width ?? fallbackWidth);
      pace=flash=shine=tiltX=tiltZ=spin=held=0;
      orient.identity();
      lastBottom=NaN;lastBounces=0;contactTime=Infinity;
      const level=levelOf(disc.diameter ?? width);
      rings=countAt(level);
      marks.fill(0);
      marks.fill(1,0,rings);
      finish(level);
      motes.clear();pulses.clear();
    },
    /** q: the broken object's size against the limit; gain: the share the projectile grew by. */
    broke({x,y,z,q,gain,matter,tall,vx,vz}) {
      const radius=disc.width ?? fallbackWidth,n=Math.round(3+13*q*Math.min(1,gain*14)),tone=CHIPS[matter] ?? CHIPS.concrete;
      flash=Math.min(1.4,flash+.25+q);
      kick(vx,vz,.03+.16*Math.min(1,q));
      if (!gain) return;
      for (let k=0;k<n;k++) {
        const a=Math.random()*Math.PI*2,o=radius*(.5+Math.random());
        const dx=Math.cos(a),dz=Math.sin(a);
        motes.add(x+dx*radius*.3,y+(Math.random()-.3)*Math.min(tall,radius*1.5),z+dz*radius*.3,
          vx*.55+dx*o*3.4,radius*(2+4*Math.random()),vz*.55+dz*o*3.4,
          radius*(.05+.075*Math.random()),k%3?tone:NEON_CHIP,.4+.28*Math.random());
      }
      pace+=gain*9;
      pulses.add(radius*1.02,1.5+gain*7,.35+gain*4.5);
    },
    /** hard: speed into it against an ordinary one's; dx,dz: the way it was going into it. */
    /** How far the next throw is from ready, 0..1 (1: it can be taken), or null for no ring. */
    ready(p) {ready=p===null?null:Math.max(0,Math.min(1,p));},
    /** Metres over where it lies that a thrown one waits at: where it will leave the hand. */
    lift(h) {hover=h;},
    /** How far up it is drawn now. */
    get raised() {return raised;},
    /** It is let go: drawn where the flight has it from now on, with no settling back to the ground first. */
    launch() {held=raised=0;},
    blocked(hard,dx=0,dz=0) {kick(dx,dz,Math.min(.3,.06+hard*.02));flash=Math.max(flash,.2);},
    /** lie: the ground it is on, for contact and slope. */
    update(dt,s,plane,camera,waiting,lie=null) {
      const width=disc.width ?? fallbackWidth,want=Math.log2(width);
      // Substep the spring so a dropped frame does not kick the body out of shape.
      const step=Math.min(dt,.05)/4;
      for (let k=0;k<4;k++) {pace+=(300*(want-size)-15*pace)*step;size+=pace*step;}
      size=clamp(size,want-1.2,want+.8);
      const shown=2**size,relative=shown/width,level=levelOf(disc.diameter ?? START),slow=Math.max(.12,2**(-level/2));
      const air=s.mode==='air',speed=velocity.set(s.vx,s.vy,s.vz).length();
      ground.set(lie?.nx ?? s.nx ?? 0,lie?.ny ?? s.ny ?? 1,lie?.nz ?? s.nz ?? 0).normalize();
      direction.copy(speed>.02?velocity:FORWARD).normalize();
      stretch=speed>.02?clamp(pace*.043,-.22,.36):0;
      side=1-stretch*.34;
      const excess=1+stretch-side;
      stretch=excess;
      const x=direction.x,y=direction.y,z=direction.z;
      affine.set(side+excess*x*x,excess*x*y,excess*x*z,0,
        excess*x*y,side+excess*y*y,excess*y*z,0,
        excess*x*z,excess*y*z,side+excess*z*z,0,0,0,0,1);
      const radius=disc.radius*relative;
      axes.set(frisbee||football?shown:radius,radius,football?(disc.length ?? width*3.294)*relative/2:frisbee?shown:radius);
      held+=((waiting?1:0)-held)*Math.min(1,dt*(waiting?4:20));
      {const k=Math.exp(-3.2*dt/(disc.pace ?? 1)),a=dt*26/(disc.pace ?? 1),c=Math.cos(a)*k,q=Math.sin(a)*k,x=tiltX;tiltX=x*c-tiltZ*q;tiltZ=x*q+tiltZ*c;}
      if (frisbee) {
        const flies=air && !s.bounces && plane;
        planeNormal.set(flies?plane[0]:ground.x,flies?plane[1]:ground.y,flies?plane[2]:ground.z).normalize();
        turn.setFromUnitVectors(UP,planeNormal);
        const tilt=Math.hypot(tiltX,tiltZ);
        if (tilt>1e-5) lean.setFromAxisAngle(axis.set(tiltX/tilt,0,tiltZ/tilt),tilt);else lean.identity();
        body.quaternion.slerp(turn.multiply(lean),Math.min(1,dt*14));
        spin+=dt*(air?30:s.mode==='roll'?9:2.2*held)*slow;
        orient.copy(body.quaternion).multiply(turn.setFromAxisAngle(UP,spin));
      } else if (football && air && !s.bounces && speed>.02) {
        axis.copy(FORWARD).applyQuaternion(orient);
        orient.premultiply(turn.setFromUnitVectors(axis,direction)).multiply(lean.setFromAxisAngle(FORWARD,dt*43*slow));
      } else if (football && s.mode==='rest') {
        // Once it stops rolling, let a raised nose settle onto the ground.
        axis.copy(FORWARD).applyQuaternion(orient);
        planeNormal.copy(axis).addScaledVector(ground,-axis.dot(ground));
        if (planeNormal.lengthSq()<1e-5) planeNormal.set(1,0,0).applyQuaternion(orient);
        turn.setFromUnitVectors(axis,planeNormal.normalize());
        orient.premultiply(lean.identity().slerp(turn,1-Math.exp(-5*dt))).normalize();
      } else if (s.mode!=='rest') {
        const normal=air?UP:ground;
        axis.crossVectors(normal,velocity);
        const travel=axis.length();
        if (travel>.02) {
          axis.multiplyScalar(1/travel);
          if (air) {
            const roll=travel/radius;
            const rate=football?Math.max(1.6,Math.min(24,roll)*slow):
              (s.spin?-clamp(s.spin,-45,45):Math.min(42,roll))*slow;
            orient.premultiply(turn.setFromAxisAngle(axis,rate*dt));
          } else {
            // Ground speed and the current rendered contact radius determine the rolling angle.
            const distance=travel*dt;
            const steps=football?clamp(Math.ceil(distance/Math.max(.001,radius)*3),1,16):1;
            for (let k=0;k<steps;k++) {
              const reach=support(normal);
              orient.premultiply(turn.setFromAxisAngle(axis,distance/(steps*Math.max(.001,reach))));
            }
          }
          orient.normalize();
        }
      }
      // The Frisbee's exposed quaternion is its tilt. Its spin lives on the same rendered transform as the balls.
      if (!frisbee) body.quaternion.copy(orient);
      // Apply stretch in the direction of travel, independent of spin and body shape.
      group.matrix.makeRotationFromQuaternion(lean.copy(body.quaternion).invert()).multiply(affine)
        .multiply(rotation.makeRotationFromQuaternion(orient)).scale(axes);
      group.matrixWorldNeedsUpdate=true;
      body.position.set(s.x,s.y,s.z);
      const bottom=s.y-disc.radius;
      if (!air) {
        contactY=bottom;
        contactTime=0;
        body.position.y=contactY+support(ground)/Math.max(.25,ground.y);
      } else {
        if (s.bounces>lastBounces) {
          contactY=Number.isFinite(lastBottom)?Math.min(bottom,lastBottom):bottom;
          contactTime=0;
        }
        contactTime+=dt;
        if (contactTime<.11) {
          // Ease out the contact correction on the first part of the rebound.
          const reach=support(UP);
          const weight=1-smooth(clamp((bottom-contactY)/Math.max(.06,disc.radius*.48),0,1));
          body.position.y=Math.max(contactY+reach,s.y+(reach-disc.radius)*weight);
        }
      }
      lastBottom=bottom;lastBounces=s.bounces;
      // Never smaller on screen than the eye can follow; drawn larger, it still rests on the ground it is on.
      const far=camera.position.distanceTo(body.position),seen=clamp(far*(.0042+.0028*clamp((far-150)/400,0,1))/radius*(frisbee?radius/shown:1),1,30); // from high over the city, a little larger still
      body.scale.setScalar(seen);
      if (!air) body.position.y+=(seen-1)*support(ground);
      raised=frisbee || football?held*(hover+.05*Math.sin(performance.now()/520)*2**(level/2)):0;
      body.position.y+=raised;

      const home=motes.update(dt,body.position),count=countAt(level);
      if (home) flash=Math.min(1.4,flash+home*.045);
      if (count>rings) {
        for (let k=0;k<3;k++) pulses.add(shown*1.02,2.6+k*.8,.95-k*.2,.6,k*.09);
        flash=1.4;
      }
      rings=count;
      if (!frisbee) {
        // A little upward cant keeps the ring readable from directly behind and above.
        planeNormal.copy(direction);
        planeNormal.y+=.33;
        planeNormal.normalize();
      }
      pulses.update(dt,body.position,planeNormal);
      flash*=Math.exp(-4.2*dt);
      shine+=(flash-shine)*Math.min(1,dt*16);
      finish(level);
      for (let k=0;k<marks.length;k++) marks[k]+=((k<count?1:0)-marks[k])*Math.min(1,dt*7);
      ring.visible=ready!==null;
      if (ring.visible) {
        uFill.value=ready;
        // Whole: it gives one beat as it closes, then breathes as it always has.
        whole=ready>=1?whole+dt:0;
        const beat=whole>0 && whole<.35?Math.sin(whole/.35*Math.PI)*.12:0,breathe=ready>=1?.1*Math.sin(performance.now()/260):0;
        ring.scale.setScalar(Math.max(shown,.1)*(1.5+breathe+beat));
        ring.position.set(s.x,s.y-disc.radius+.03*Math.max(1,shown*2),s.z);
        const e=camera.matrixWorld.elements;
        ring.rotation.y=Math.atan2(e[8],e[10]);
      }
      trail.draw();
    },
  };
}
