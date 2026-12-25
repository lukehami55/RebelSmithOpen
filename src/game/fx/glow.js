// Light thrown by fires, flashes and blasts: soft pools on the ground beneath what burns, a bloom that shows a fire from
// far off, the light on their own smoke, the shade of a cloud on the ground, and on the high tier a fixed number of real
// lamps. A lamp belongs to one fire, stands where that fire stands and goes dark before it is given another place: light
// never travels.
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {ADD_LIGHT,KEEP_WET} from '../../render/add-light.js';

const POOLS=30,SHADES=12,BLOOMS=40,LAMPS=3,LIT=4;
const FIRE=0xff8a3c,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/** What a blast shines with, t seconds on: {flash, fire}. The flash is a frame or two; the fuel burns out by `cool`, unevenly. */
export function blastLight(t,cool,seed=0) {
  const flash=t<.02?1:Math.exp(-(t-.02)/.028),u=t/(cool*2.1),lick=.82+.18*Math.sin(t*31+seed)*Math.sin(t*17+seed*2);
  return {flash,fire:Math.min(1,t/.02)*Math.exp(-Math.pow(u,1.7))*lick};
}

function radial(power) {
  const n=64,data=new Uint8Array(n*n*4);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const r=Math.hypot((x+.5)/n*2-1,(y+.5)/n*2-1),a=Math.pow(Math.max(0,1-r),power);
    data.set([255,255,255,Math.round(a*255)],(y*n+x)*4);
  }
  const t=new THREE.DataTexture(data,n,n);
  t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
  return t;
}

/** lit(i,x,y,z,reach,r,g,b): what lights the smoke (particles.js). */
export function createGlow(scene,{light=false,lit=null}={}) {
  const map=radial(2.1),geometry=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,...ADD_LIGHT,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});
  material.onBeforeCompile=s=>{ // depth a little nearer, so a flat card lights ground that is not quite flat
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*max(.5,1.-.8/max(length(mvPosition.xyz),.5)),1.);
    if (nearer.w>0.) gl_Position.z=nearer.z/nearer.w*gl_Position.w;`);
  };
  material.customProgramCacheKey=()=>'game-glow';
  const pools=new THREE.InstancedMesh(geometry,material,POOLS);
  pools.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(POOLS*3),3);
  Object.assign(pools,{frustumCulled:false,count:0,visible:false,renderOrder:4,name:'fire light'});
  const bloomMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,...ADD_LIGHT,
    vertexShader:'attribute vec4 aTone;varying vec2 vQ;varying vec4 vTone;void main(){vQ=position.xy*2.;vTone=aTone;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float s=length(instanceMatrix[0].xyz),d=length(c.xyz);c.xyz*=max(.4,1.-s*.5/max(d,.3));c.xy+=position.xy*s;gl_Position=projectionMatrix*c;}',
    fragmentShader:'varying vec2 vQ;varying vec4 vTone;void main(){float r=length(vQ);if(r>1.)discard;float a=pow(1.-r,2.6);gl_FragColor=vec4(vTone.rgb*a*vTone.a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const blooms=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),bloomMaterial,BLOOMS),aTone=new THREE.InstancedBufferAttribute(new Float32Array(BLOOMS*4),4);
  blooms.geometry.setAttribute('aTone',aTone);
  Object.assign(blooms,{frustumCulled:false,count:0,visible:false,renderOrder:6,name:'fire bloom'});
  // A cloud between the sun and the ground: it only takes light away.
  const shadeMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,...KEEP_WET,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
    vertexShader:`attribute float aFade;varying vec2 vQ;varying float vA;void main(){vA=aFade;vQ=position.xz*2.;vec4 mv=viewMatrix*instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
      vec4 nearer=projectionMatrix*vec4(mv.xyz*max(.5,1.-.8/max(length(mv.xyz),.5)),1.);if(nearer.w>0.)gl_Position.z=nearer.z/nearer.w*gl_Position.w;}`,
    fragmentShader:'varying vec2 vQ;varying float vA;void main(){float r=length(vQ);if(r>1.)discard;float k=1.-r*r;gl_FragColor=vec4(vec3(1.-vA*k*k)*vec3(1.),1.);}'});
  const shades=new THREE.InstancedMesh(geometry.clone(),shadeMaterial,SHADES),aFade=new THREE.InstancedBufferAttribute(new Float32Array(SHADES),1);
  shades.geometry.setAttribute('aFade',aFade);
  Object.assign(shades,{frustumCulled:false,count:0,visible:false,renderOrder:3,name:'smoke shade'});
  scene.add(pools,blooms,shades);
  // The number of lamps never changes: programs depend on it.
  const lamps=light?Array.from({length:LAMPS},(_,i)=>{const l=new THREE.PointLight(FIRE,0,30,1.8);l.name='fire lamp '+i;scene.add(l);return {l,key:null,k:0,flash:null,blast:null,next:null};}):[];
  const fires=new Map(),flashes=[],blasts=[],clouds=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),n=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),color=new THREE.Color(),waiting=[];
  let clock=0;
  function serve(dt,camera,night) {
    waiting.length=0;
    for (const [key,f] of fires) {
      if (f.k>.05 && f.score>.04 && !lamps.some(o=>o.key===key)) waiting.push([f.score,key,f]);
    }
    waiting.sort((a,b)=>b[0]-a[0]);
    for (const o of lamps) {
      if (o.next) { // called to a blast: dark for a frame if it was lit, then there
        if (o.k>0) {o.k=o.l.intensity=0;o.key=o.flash=o.blast=null;continue;}
        const b=o.blast=o.next;
        o.next=o.key=o.flash=null;
        // It stands in the middle of the fire and reaches the fronts far down the street: beyond 6 m it falls off more slowly than a small fire's.
        o.l.position.set(b.x,b.y+b.span*.5,b.z);o.l.distance=b.span*10;o.l.decay=1.35;
      }
      if (o.blast) {
        const b=o.blast;
        if (b.done) {o.blast=null;o.k=0;o.l.distance=30;o.l.decay=1.8;o.l.color.set(FIRE);} else {
          const s=b.flash/(b.flash+b.fire+1e-3);
          o.l.color.setRGB(1,.42+.4*s,.13+.45*s);
          o.k=(b.flash*(300-195*night)+b.fire*(190-120*night))*(b.size/5)**1.2;
        }
        o.l.intensity=o.k;
        continue;
      }
      const f=o.key && fires.get(o.key);
      // Given up for a fire that matters far more, but only by going dark first.
      const yields=!f || f.k<.03 || waiting[0] && waiting[0][0]>f.score*2.6;
      const want=o.flash?o.flash.k:f && !yields?f.flicker*f.k*f.radius*(1.5-.75*night):0;
      o.k+=(want-o.k)*Math.min(1,dt*(o.flash?30:want>o.k?3:4.5));
      if (o.flash && (o.flash.left-=dt)<=0) o.flash=null;
      if (!o.flash && f && !yields) o.l.position.set(f.x,f.y+.7+f.radius*.1,f.z); // rides with a thing that moves
      else if (!o.flash && o.k<.02) {
        o.k=0;o.key=null;
        const next=waiting.shift();
        if (next) {o.key=next[1];const g=next[2];o.l.position.set(g.x,g.y+.7+g.radius*.1,g.z);}
      }
      o.l.intensity=o.k;
    }
  }
  return {
    /** A fire that burns this frame. */
    fire(key,x,y,z,radius,k,wall=null,bloom=true) {
      let f=fires.get(key);
      if (!f) fires.set(key,f={k:0,seed:fires.size*2.7+x,flicker:1,score:0});
      Object.assign(f,{x,y,z,radius,want:k,seen:0,wall,bloom});
    },
    flash(x,y,z,radius,life,rgb,power=1) {
      flashes.push({x,y,z,radius,life,t:0,rgb,power});
      if (flashes.length>10) flashes.shift();
      const o=life>.3?lamps.find(q=>q.k<.02 && !q.key):null; // only a lamp that is dark may go to it
      if (o) {o.l.position.set(x,y+.6,z);o.flash={k:radius*power*.45*(1-.6*env.uNight.value),left:life*.5};}
    },
    /** A blast: it lights the ground, the walls and its own smoke for as long as its fuel burns. cool: how long that is, about; span: how far its fire reaches. */
    blast(x,y,z,size,cool=.3,span=size) {
      const b={x,y,z,size,cool,span,t:0,seed:x*3.1+z,flash:1,fire:0,done:false};
      blasts.push(b);
      if (blasts.length>8) blasts.shift().done=true;
      const o=lamps.find(q=>!q.next && !q.key && !q.flash && !q.blast) ?? lamps.filter(q=>!q.next && !q.blast).sort((p,q)=>p.k-q.k)[0] ?? lamps.filter(q=>!q.next).sort((p,q)=>q.blast.t-p.blast.t)[0];
      if (o) o.next=b;
    },
    /** The shade under smoke that hangs `high` over the ground: grows in, drifts (vx,vz) and thins out over `life` seconds. */
    cloud(x,y,z,radius,high,life,k,vx=0,vz=0) {clouds.push({x,y,z,radius,high,life,k,vx,vz,t:0});if (clouds.length>SHADES) clouds.shift();},
    /** What burns now, for the haze. */
    get hot() {return fires.values();},
    /** Blasts of this moment, for the wave in the air. */
    get blasts() {return blasts;},
    get lamps() {return lamps;},
    clear() {fires.clear();flashes.length=blasts.length=clouds.length=0;for (const o of lamps) {o.key=o.flash=o.blast=o.next=null;o.k=o.l.intensity=0;o.l.distance=30;o.l.decay=1.8;o.l.color.set(FIRE);}},
    update(dt,camera,world) {
      clock+=dt;
      const night=env.uNight.value;
      let c=0,b=0;
      const put=(x,y,z,radius,r,g,bl)=>{
        if (c>=POOLS) return;
        const gr=world.groundAt(x,z,y+.6);
        if (!gr || y-gr.y>radius*.8) return;
        n.set(gr.nx ?? 0,gr.ny ?? 1,gr.nz ?? 0);
        q.setFromUnitVectors(UP,n);
        m.compose(p.set(x,gr.y+.05,z),q,s.set(radius*2,1,radius*2));
        pools.setMatrixAt(c,m);pools.setColorAt(c,color.setRGB(r,g,bl));
        c++;
      };
      for (const [key,f] of fires) {
        f.seen+=dt;
        f.k+=((f.seen>.25?0:f.want)-f.k)*Math.min(1,dt*2.4);
        if (f.seen>3 && f.k<.015) {fires.delete(key);continue;}
        f.flicker=.8+.1*Math.sin(clock*9+f.seed)+.07*Math.sin(clock*19.7+f.seed*2)+.05*Math.sin(clock*37+f.seed*5);
        const k=f.k*f.flicker,gap=camera.position.distanceTo(p.set(f.x,f.y,f.z));
        f.score=f.k*f.radius/(10+gap);
        // Fires side by side light the same ground: they share it.
        let crowd=1;
        for (const o of fires.values()) if (o!==f) {const d=Math.hypot(o.x-f.x,o.z-f.z);if (d<f.radius) crowd+=o.k*(1-d/f.radius)*1.1;}
        f.share=Math.pow(crowd,-.85);
        const g=k*(.06+.94*night)*f.share;
        put(f.x,f.y,f.z,f.radius*(1+.35*night),.2*g,.075*g,.018*g);
        if (f.wall && c<POOLS) {
          q.setFromUnitVectors(UP,n.set(f.wall.nx,f.wall.ny ?? 0,f.wall.nz));
          const w=f.radius*1.5;
          m.compose(f.wall.ny?p.set(f.x+f.wall.nx*.12,f.y+.35,f.z+f.wall.nz*.12):p.set(f.x+f.wall.nx*.1,f.y+f.radius*.3,f.z+f.wall.nz*.1),q,s.set(w,1,w));
          pools.setMatrixAt(c,m);pools.setColorAt(c,color.setRGB(.17*g,.06*g,.014*g));c++;
        }
        // The glow of the flame itself: small by day, what you see first at night.
        if (f.bloom && b<BLOOMS && gap>6) {
          const size=f.radius*(.55+.3*night)*(1+gap*.004),a=k*(.05+.17*night)*Math.min(1,(gap-6)/18);
          m.makeScale(size,size,size).setPosition(f.x,f.y+f.radius*.22,f.z);
          blooms.setMatrixAt(b,m);aTone.setXYZW(b,1,.4,.1,a);b++;
        }
      }
      for (let i=flashes.length-1;i>=0;i--) {
        const f=flashes[i];
        f.t+=dt;
        const u=f.t/f.life;
        if (u>=1) {flashes.splice(i,1);continue;}
        const k=(1-u)*(1-u)*f.power*(.03+.2*night)/Math.max(1,flashes.length*.6);
        put(f.x,f.y,f.z,f.radius,f.rgb[0]*k,f.rgb[1]*k,f.rgb[2]*k);
      }
      let blown=b;
      for (let i=blasts.length-1;i>=0;i--) {
        const b=blasts[i],l=blastLight(b.t,b.cool,b.seed);
        b.flash=l.flash;b.fire=l.fire;b.t+=dt;
        if (b.t>b.cool*7+.2) {b.done=true;blasts.splice(i,1);continue;}
        // On the high tier the lamps do most of this.
        const k=(l.flash*1.6+l.fire)*(.04+.5*night)*(lamps.length?.35:1);
        put(b.x,b.y,b.z,b.size*2+b.span*2.4,k,(.4+.3*l.flash)*k,(.1+.3*l.flash)*k);
        // What the air and the lens make of it after dark: wide and faint, gone with the fire.
        const gap=camera.position.distanceTo(p.set(b.x,b.y,b.z)),a=(l.flash*.5+l.fire)*(.012+.1*night)*clamp((gap-10)/30,0,1);
        if (a>.003 && blown<BLOOMS) {const w=b.span*6.5;m.makeScale(w,w,w).setPosition(b.x,b.y+b.span*.6,b.z);blooms.setMatrixAt(blown,m);aTone.setXYZW(blown,1,.42+.3*l.flash,.13+.4*l.flash,a);blown++;}
      }
      if (lit) {
        let i=0;
        for (const b of blasts.filter(b=>b.flash+b.fire>.04).slice(-LIT)) {const k=b.flash*5+b.fire*3.4;lit(i++,b.x,b.y+b.span*.2,b.z,b.size*.5+b.span*.9,k,(.36+.4*b.flash)*k,(.08+.5*b.flash)*k);}
        // What burns on lights its smoke at night, the nearest and largest first.
        if (night>.02 && i<LIT) for (const f of [...fires.values()].filter(f=>f.k>.1 && f.score>.02).sort((a,b)=>b.score-a.score).slice(0,LIT-i)) {const k=2*night*f.k*f.flicker*f.share;lit(i++,f.x,f.y,f.z,f.radius*1.1,k,.33*k,.07*k);}
        for (;i<LIT;i++) lit(i,0,0,0,0);
      }
      pools.count=c;pools.visible=c>0;blooms.count=blown;blooms.visible=blown>0;
      if (c) {pools.instanceMatrix.needsUpdate=true;pools.instanceColor.needsUpdate=true;}
      if (blown) {blooms.instanceMatrix.needsUpdate=true;aTone.needsUpdate=true;}
      // Sun and cloud: the shade falls away from the sun, no further than three times the height.
      const sun=env.uSun.value,day=clamp((env.uSunColor.value.g ?? 1)*(1-night)*sun.y*3,0,1);
      let w=0;
      for (let i=clouds.length-1;i>=0;i--) {
        const v=clouds[i];
        if ((v.t+=dt)>=v.life) {clouds.splice(i,1);continue;}
        v.x+=v.vx*dt;v.z+=v.vz*dt;
        const u=v.t/v.life,k=v.k*day*Math.min(1,v.t/.5)*(1-u)**1.5,off=Math.min(3,1/Math.max(.05,sun.y))*v.high,x=v.x-sun.x*off,z=v.z-sun.z*off,gr=k>.01?world.groundAt(x,z,v.y+2):null;
        if (!gr) continue;
        q.setFromUnitVectors(UP,n.set(gr.nx ?? 0,gr.ny ?? 1,gr.nz ?? 0));
        const radius=v.radius*(1+u*1.2);
        shades.setMatrixAt(w,m.compose(p.set(x,gr.y+.06,z),q,s.set(radius*2,1,radius*2)));aFade.array[w++]=k;
      }
      shades.count=w;shades.visible=w>0;
      if (w) {shades.instanceMatrix.needsUpdate=true;aFade.needsUpdate=true;}
      if (lamps.length) serve(dt,camera,night);
    },
    dispose() {scene.remove(pools,blooms,shades);pools.dispose();blooms.dispose();shades.dispose();geometry.dispose();material.dispose();map.dispose();blooms.geometry.dispose();bloomMaterial.dispose();shades.geometry.dispose();shadeMaterial.dispose();for (const o of lamps) {scene.remove(o.l);o.l.dispose();}},
  };
}
