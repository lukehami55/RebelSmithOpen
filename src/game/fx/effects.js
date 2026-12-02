// Recipes: everything the game throws into the air or leaves on the ground.
import * as THREE from 'three';
import {createParticles} from './particles.js';
import {createSkids,createDecals,createDebris} from './marks.js';
import {surfaceOf} from '../physics/surfaces.js';
import {rng} from '../../core/rng.js';

const DUST={grass:[.2,.22,.11],ground:[.24,.21,.14],gravel:[.46,.42,.36],dirt:[.36,.28,.2],sand:[.6,.52,.38],water:[.75,.82,.88]};
const CHIPS={wood:[.28,.2,.12],tree:[.22,.16,.1],metal:[.3,.31,.33],vehicle:[.2,.2,.22],building:[.5,.47,.42],ground:[.16,.13,.09],person:[.2,.2,.2],glass:[.6,.7,.75]};
export const dustColor=name=>DUST[name] ?? [.55,.54,.52];

export function createEffects(scene,world,{detail=1}={}) {
  const particles=createParticles(scene,{detail}),skids=createSkids(scene),decals=createDecals(scene),debris=createDebris(scene,(x,z,y)=>world.groundAt(x,z,y));
  const R=rng(4242),r=(a,b)=>a+R()*(b-a);
  const o={};
  const reset=()=>{for (const k in o) delete o[k];return o;};
  const puff=p=>particles.smoke(Object.assign(reset(),p)),spark=p=>particles.fire(Object.assign(reset(),p));
  // Tracers: short-lived streaks, instanced.
  const TR=24,tracerGeo=new THREE.PlaneGeometry(1,1),tracerMat=new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,2.3,1.1),transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const tracers=new THREE.InstancedMesh(tracerGeo,tracerMat,TR),list=Array.from({length:TR},()=>({t:1,life:0,a:new THREE.Vector3(),b:new THREE.Vector3()}));
  tracers.frustumCulled=false;tracers.count=0;tracers.renderOrder=8;tracers.name='tracers';scene.add(tracers);
  let th=0;
  const va=new THREE.Vector3(),vb=new THREE.Vector3(),vm=new THREE.Vector3(),vx=new THREE.Vector3(),vy=new THREE.Vector3(),vz=new THREE.Vector3(),m4=new THREE.Matrix4();

  return {
    particles,skids,decals,debris,
    tyreSmoke(x,y,z,vxx,vzz,k,surface,tint) {
      const s=surfaceOf(surface);
      if (s.dust>.1) {
        const [a,b,c]=dustColor(surface);
        puff({x:x+r(-.1,.1),y:y+.1,z:z+r(-.1,.1),vx:vxx*.25+r(-.5,.5),vy:r(.4,1.2),vz:vzz*.25+r(-.5,.5),size:.4,sizeEnd:r(1.6,2.6),r:a,g:b,b:c,alpha:.3*k,life:r(.8,1.5),drag:1.6,spin:r(-.8,.8)});
        if (R()<.35*k) debris.add(x,y+.1,z,vxx*.3+r(-1,1),r(1,3),vzz*.3+r(-1,1),.035,[a*.6,b*.6,c*.6],1.2,R);
      } else puff({x:x+r(-.08,.08),y:y+.12,z:z+r(-.08,.08),vx:vxx*.22+r(-.4,.4),vy:r(.3,.9),vz:vzz*.22+r(-.4,.4),size:.45,sizeEnd:r(1.9,3.2),r:.86,g:.86,b:.88,alpha:.42*k,life:r(.9,1.7),drag:1.4,spin:r(-.9,.9),lift:.25});
      void tint;
    },
    rollingDust(x,y,z,vxx,vzz,k,surface) {
      const [a,b,c]=dustColor(surface);
      puff({x,y:y+.08,z,vx:vxx*.12+r(-.3,.3),vy:r(.2,.6),vz:vzz*.12+r(-.3,.3),size:.35,sizeEnd:r(1.4,2.4),r:a,g:b,b:c,alpha:.14*k,life:r(.9,1.6),drag:1.5,spin:r(-.6,.6)});
    },
    exhaust(x,y,z,dx,dz,k) {puff({x,y,z,vx:dx*.8+r(-.1,.1),vy:.18,vz:dz*.8+r(-.1,.1),size:.09,sizeEnd:.42,r:.6,g:.61,b:.63,alpha:.07+.08*k,life:.8,drag:1.2,lift:.2,spin:r(-1,1)});},
    nitro(x,y,z,dx,dz,vxx,vyy,vzz) {
      for (let k=0;k<2;k++) spark({x:x+r(-.02,.02),y:y+r(-.02,.02),z:z+r(-.02,.02),vx:vxx+dx*r(3,7)+r(-.3,.3),vy:vyy+r(-.2,.4),vz:vzz+dz*r(3,7)+r(-.3,.3),size:r(.2,.3),sizeEnd:.04,r:.14,g:.4,b:1.5,r2:.6,g2:.2,b2:.35,alpha:.9,life:r(.07,.17),fadeIn:.01});
    },
    sparks(x,y,z,nx,nz,k,n=8) {
      for (let i=0;i<n*k;i++) {const sp=r(2,9)*Math.min(1.4,k+.3);spark({x,y,z,vx:nx*sp*.5+r(-1,1)*sp*.6,vy:r(.3,1)*sp*.6,vz:nz*sp*.5+r(-1,1)*sp*.6,size:.035,sizeEnd:.012,r:3,g:1.9,b:.7,r2:2,g2:.5,b2:.1,life:r(.25,.6),lift:-9.8,drag:.4,fadeIn:.01,stretch:.45,floor:y-1.2});}
    },
    crash(x,y,z,nx,nz,k,kind) {
      this.sparks(x,y,z,nx,nz,Math.min(1.5,k),kind==='tree'?2:10);
      const c=CHIPS[kind] ?? CHIPS.vehicle;
      for (let i=0;i<4+k*6;i++) debris.add(x,y+.1,z,nx*r(1,4)+r(-2,2),r(1,4),nz*r(1,4)+r(-2,2),r(.04,.13),c,4,R);
      puff({x,y,z,vx:nx,vy:.6,vz:nz,size:.5,sizeEnd:1.8,r:.5,g:.49,b:.47,alpha:.22*Math.min(1,k),life:.9,drag:2});
    },
    muzzle(x,y,z,dx,dy,dz,scale=1) {
      spark({x:x+dx*.06,y:y+dy*.06,z:z+dz*.06,size:.46*scale,sizeEnd:.26*scale,r:3.4,g:2.1,b:.8,alpha:1,life:.06,fadeIn:.001,core:1,rot:R()*6.3});
      for (let k=0;k<2;k++) spark({x:x+dx*.1,y:y+dy*.1,z:z+dz*.1,vx:dx*r(3,7)+r(-1,1),vy:dy*5+r(-1,1),vz:dz*r(3,7)+r(-1,1),size:.16*scale,sizeEnd:.05,r:2.4,g:1.3,b:.4,life:.05,fadeIn:.001,core:1});
      puff({x:x+dx*.15,y:y+dy*.15,z:z+dz*.15,vx:dx*1.4,vy:dy+.25,vz:dz*1.4,size:.1,sizeEnd:.5,r:.65,g:.65,b:.67,alpha:.12,life:.6,drag:2.4,spin:r(-2,2)});
    },
    tracer(ax,ay,az,bx,by,bz) {
      const t=list[th];
      th=(th+1)%TR;
      t.a.set(ax,ay,az);t.b.set(bx,by,bz);t.t=0;t.life=Math.max(.04,t.a.distanceTo(t.b)/420);
    },
    impact(kind,x,y,z,nx,ny,nz,surface) {
      const base=kind==='ground'?dustColor(surface).map(q=>q*.8):CHIPS[kind] ?? CHIPS.building;
      if (kind==='metal' || kind==='vehicle') this.sparks(x,y,z,nx,nz,.8,9);
      const dust=kind==='ground'?.4:kind==='building'?.5:.22;
      for (let k=0;k<3;k++) puff({x:x+nx*.05,y:y+ny*.05,z:z+nz*.05,vx:nx*r(.6,2)+r(-.5,.5),vy:ny*r(.6,2)+r(0,.7),vz:nz*r(.6,2)+r(-.5,.5),size:.1,sizeEnd:r(.45,.9),r:base[0]*1.25+.1,g:base[1]*1.25+.1,b:base[2]*1.25+.1,alpha:dust,life:r(.4,.8),drag:3,spin:r(-2,2)});
      for (let k=0;k<3;k++) debris.add(x+nx*.05,y+ny*.05,z+nz*.05,nx*r(1,3)+r(-1,1),ny*r(1,3)+r(.5,2),nz*r(1,3)+r(-1,1),r(.015,.04),base,1.6,R);
      if (kind!=='person' && kind!=='vehicle') decals.add('hole',x,y,z,nx,ny,nz,kind==='ground'?.14:.11,R()*6.3);
    },
    rocketTrail(x,y,z,dx,dy,dz) {
      spark({x,y,z,vx:-dx*4,vy:-dy*4,vz:-dz*4,size:.5,sizeEnd:.12,r:2.6,g:1.4,b:.5,life:.09,fadeIn:.01,core:1});
      puff({x:x-dx*.4,y:y-dy*.4,z:z-dz*.4,vx:-dx*2+r(-.3,.3),vy:-dy*2+r(-.1,.4),vz:-dz*2+r(-.3,.3),size:.25,sizeEnd:r(1.1,1.7),r:.78,g:.78,b:.8,alpha:.36,life:r(1,1.7),drag:1.3,spin:r(-1,1),lift:.15});
    },
    /** A blast: flash, fireball, dirt or masonry, smoke column, ring dust, chunks, scorch. */
    explosion(x,y,z,size,kind='ground',surface='road') {
      const s=size,ground=world.groundAt(x,z,y+2),gy=ground?ground.y:y;
      spark({x,y:y+.5,z,size:s*1.5,sizeEnd:s*2.3,r:2.4,g:1.7,b:.9,alpha:.9,life:.11,fadeIn:.001,core:1});
      for (let k=0;k<26;k++) {
        const a=R()*6.283,e=r(.05,1.3),sp=r(.25,1)*s*1.5;
        spark({x:x+r(-.3,.3)*s*.4,y:y+r(0,.5)*s*.4,z:z+r(-.3,.3)*s*.4,vx:Math.cos(a)*Math.cos(e)*sp,vy:Math.sin(e)*sp,vz:Math.sin(a)*Math.cos(e)*sp,size:s*r(.16,.3),sizeEnd:s*r(.42,.75),r:1.5,g:.62,b:.16,r2:.5,g2:.07,b2:.01,alpha:.55,life:r(.4,.95),drag:3.2,lift:2,fadeIn:.03,spin:r(-2,2),core:1});
      }
      for (let k=0;k<24;k++) {
        const a=R()*6.283,sp=r(.15,.8)*s;
        puff({x:x+Math.cos(a)*r(0,.35)*s,y:y+r(0,.5)*s*.6,z:z+Math.sin(a)*r(0,.35)*s,vx:Math.cos(a)*sp*.6,vy:r(.5,1.7)*s*.42,vz:Math.sin(a)*sp*.6,size:s*r(.3,.5),sizeEnd:s*r(.9,1.5),r:.075,g:.07,b:.066,r2:.24,g2:.235,b2:.23,alpha:.62,life:r(1.8,3.8),delay:r(0,.18),drag:1.15,lift:.5,spin:r(-.6,.6),fadeIn:.05});
      }
      const c=kind==='building'?CHIPS.building:dustColor(surface);
      for (let k=0;k<22;k++) {
        const a=k/22*6.283+r(-.1,.1),sp=r(.8,1.5)*s;
        puff({x:x+Math.cos(a)*s*.2,y:gy+.25,z:z+Math.sin(a)*s*.2,vx:Math.cos(a)*sp*1.3,vy:r(.1,.6),vz:Math.sin(a)*sp*1.3,size:s*.2,sizeEnd:s*r(.5,.85),r:c[0]*.85,g:c[1]*.85,b:c[2]*.85,alpha:.34,life:r(.9,1.7),drag:2.6,spin:r(-.5,.5)});
      }
      for (let k=0;k<26;k++) {
        const a=R()*6.283,e=r(.3,1.45),sp=r(3,11)*Math.sqrt(s/5);
        debris.add(x,y+.4,z,Math.cos(a)*Math.cos(e)*sp,Math.sin(e)*sp,Math.sin(a)*Math.cos(e)*sp,r(.06,.22)*Math.sqrt(s/5),k%2?c.map(q=>q*.7):[.06,.06,.06],5,R);
      }
      for (let k=0;k<22;k++) {const a=R()*6.283,e=r(.1,1.4),sp=r(8,24);spark({x,y:y+.4,z,vx:Math.cos(a)*Math.cos(e)*sp,vy:Math.sin(e)*sp,vz:Math.sin(a)*Math.cos(e)*sp,size:.07,sizeEnd:.02,r:3,g:1.6,b:.4,r2:2,g2:.4,b2:.05,life:r(.5,1.2),lift:-9.8,drag:.6,fadeIn:.01,stretch:.35});}
      if (ground && y-gy<s*.8) decals.add('scorch',x,gy,z,ground.nx,ground.ny,ground.nz,s*1.5,R()*6.3);
    },
    /** One tick of a burning thing: call at a steady rate. */
    burn(x,y,z,size,k=1) {
      spark({x:x+r(-.5,.5)*size,y:y+r(0,.2),z:z+r(-.5,.5)*size,vx:r(-.2,.2),vy:r(1,2.4),vz:r(-.2,.2),size:size*r(.8,1.25),sizeEnd:size*.3,r:2.8,g:1.05,b:.22,r2:1.2,g2:.2,b2:.02,alpha:.85*k,life:r(.45,.9),drag:.6,fadeIn:.12,core:1,spin:r(-2,2)});
      if (R()<.55) puff({x:x+r(-.3,.3)*size,y:y+.6*size,z:z+r(-.3,.3)*size,vx:r(-.3,.3),vy:r(1.4,2.4),vz:r(-.3,.3),size:size*.45,sizeEnd:size*r(1.5,2.3),r:.05,g:.048,b:.046,r2:.2,g2:.2,b2:.2,alpha:.4*k,life:r(2,3.6),drag:.5,lift:.3,spin:r(-.6,.6),fadeIn:.12});
    },
    splash(x,y,z,k) {for (let i=0;i<10*k;i++) {const a=R()*6.283;puff({x,y:y+.05,z,vx:Math.cos(a)*r(.5,2.5),vy:r(1.5,4)*k,vz:Math.sin(a)*r(.5,2.5),size:.12,sizeEnd:.5,r:.8,g:.87,b:.92,alpha:.4,life:.7,lift:-9,drag:.4});}},
    update(dt,camera) {
      particles.update(dt,camera);skids.update();debris.update(dt);
      let n=0;
      for (const t of list) {
        t.t+=dt;
        if (t.t>=t.life) continue;
        const u=t.t/t.life,v=Math.min(1,u+Math.min(.5,9/Math.max(1,t.a.distanceTo(t.b))));
        va.lerpVectors(t.a,t.b,u);vb.lerpVectors(t.a,t.b,v);
        vm.addVectors(va,vb).multiplyScalar(.5);
        vx.subVectors(vb,va);
        const len=vx.length();
        vx.normalize();vz.copy(camera.position).sub(vm).normalize();vy.crossVectors(vz,vx).normalize();vz.crossVectors(vx,vy);
        m4.makeBasis(vx.multiplyScalar(len),vy.multiplyScalar(.035+vm.distanceTo(camera.position)*.0007),vz).setPosition(vm);
        tracers.setMatrixAt(n++,m4);
      }
      tracers.count=n;
      if (n) tracers.instanceMatrix.needsUpdate=true;
    },
    dispose() {particles.dispose();skids.dispose();decals.dispose();debris.dispose();scene.remove(tracers);tracerGeo.dispose();tracerMat.dispose();},
  };
}
