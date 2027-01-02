// The shells in the air: what the player threw, grown to the size of the fight. Each leaves from under the player's hand, climbs in a
// true arc and arrives where the ball struck the picture, on the part of the monster that was there (it walks on meanwhile).
import * as THREE from 'three';
import {arc,flightOf,meets} from './throw.js';

const MOST=4;

/** A heavy shell, 3.4 m long: ogive, driving band, boat tail. */
function shape() {
  const p=[[0,1.75],[.1,1.62],[.28,1.25],[.46,.75],[.56,.2],[.58,-.4],[.58,-.75],[.63,-.78],[.63,-1.02],[.58,-1.05],[.55,-1.3],[.44,-1.65],[0,-1.65]].map(([x,y])=>new THREE.Vector2(x,y));
  return new THREE.LatheGeometry(p,28).rotateX(Math.PI/2);
}

/** hooks: land(shell,{x,y,z,part}) when one arrives. */
export function createShells({scene,camera,effects,hooks}) {
  const geometry=shape(),metal=new THREE.MeshStandardMaterial({color:0x2d3238,roughness:.34,metalness:.85,emissive:0x2a0c02}),flame=new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.5,.1),toneMapped:true});
  const ember=new THREE.SphereGeometry(.3,14,10),pool=Array.from({length:MOST},()=>{const g=new THREE.Group(),body=new THREE.Mesh(geometry,metal),tail=new THREE.Mesh(ember,flame);body.castShadow=true;tail.position.z=-1.75;tail.scale.set(1,1,.5);g.add(body,tail);g.visible=false;scene.add(g);return {g,tail};});
  const live=[],right=new THREE.Vector3(),up=new THREE.Vector3(),ahead=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1),d=new THREE.Vector3();
  const R=Math.random;

  /** target: throw.js targetOf; follow(target) -> {x,y,z} where that part of the monster is now. */
  function fire({last=false,free=false,speed,power,target,follow,side=0}) {
    const e=camera.matrixWorld.elements,slot=pool.find(s=>!live.some(o=>o.slot===s)) ?? live.shift()?.slot;
    right.set(e[0],e[1],e[2]);up.set(e[4],e[5],e[6]);ahead.set(-e[8],-e[9],-e[10]);
    const a=camera.position.clone().addScaledVector(right,side*2.6).addScaledVector(up,-3.4).addScaledVector(ahead,5.5);
    const l=Math.hypot(target.x-a.x,target.y-a.y,target.z-a.z),T=flightOf(speed,l);
    const shell={slot,last,free,x:a.x,y:a.y,z:a.z,vx:0,vy:0,vz:0,t:0,T,power,speed,target,follow,local:target.part!==null?follow:null,spin:0,clock:0};
    slot.g.visible=true;
    live.push(shell);
    // The blow of it leaving: a flash and its smoke, low in the picture and gone before they hide anything.
    effects.glow.flash(a.x,a.y,a.z,9,.16,[1,.68,.34],2);
    effects.particles.fire({x:a.x+ahead.x,y:a.y+ahead.y,z:a.z+ahead.z,vx:ahead.x*18,vy:ahead.y*18,vz:ahead.z*18,size:1.6,sizeEnd:3.4,r:3.6,g:2,b:.8,alpha:.9,life:.09,fadeIn:.004,core:1});
    for (let k=0;k<9;k++) {const s=6+R()*16;effects.smoke({x:a.x,y:a.y-.3,z:a.z,vx:ahead.x*s+(R()-.5)*7,vy:ahead.y*s-2-R()*2,vz:ahead.z*s+(R()-.5)*7,size:.5,sizeEnd:2.8+R()*1.6,r:.62,g:.61,b:.6,alpha:.22,life:.6+R()*.5,drag:2.6,spin:R()-.5,wind:.4,heat:.5});}
    return shell;
  }
  function trail(s,dt) {
    const v=Math.hypot(s.vx,s.vy,s.vz) || 1,ux=s.vx/v,uy=s.vy/v,uz=s.vz/v;
    s.clock+=dt;
    const gap=.011;
    while (s.clock>gap) {
      s.clock-=gap;
      const b=2+R()*dt*v;
      effects.smoke({x:s.x-ux*b,y:s.y-uy*b,z:s.z-uz*b,vx:-ux*3+(R()-.5)*1.6,vy:-uy*3+(R()-.5)*1.6+.4,vz:-uz*3+(R()-.5)*1.6,size:.45,sizeEnd:1.5+R()*.8,r:.72,g:.71,b:.7,r2:.82,g2:.82,b2:.83,alpha:.26,life:.7+R()*.7,drag:1.2,spin:(R()-.5)*1.4,wind:.5,heat:.35});
      // Its flame, once it is far enough off not to fill the eye.
      if (s.t>.16) effects.particles.fire({x:s.x-ux*1.9,y:s.y-uy*1.9,z:s.z-uz*1.9,vx:s.vx*.6+(R()-.5)*3,vy:s.vy*.6+(R()-.5)*3,vz:s.vz*.6+(R()-.5)*3,size:.75,sizeEnd:.14,r:3.2,g:1.5,b:.42,life:.16+R()*.1,fadeIn:.006,core:1,stretch:.05});
    }
    effects.glow.flash(s.x,s.y,s.z,5,.05,[1,.6,.25],.6);
  }
  return {
    fire,live,
    get flying() {return live.length;},
    /** volumes: the monster's, so that an arm or a tail in the way is what is hit. */
    update(dt,volumes) {
      for (let i=live.length-1;i>=0;i--) {
        const s=live[i],left=s.T-s.t,to=s.target.part!==null?s.follow(s.target):s.target;
        const v=arc(s,to,Math.max(.02,left));
        Object.assign(s,v);
        const step=Math.min(dt,left),x0=s.x,y0=s.y,z0=s.z;
        s.t+=dt;
        s.x+=s.vx*step;s.y+=s.vy*step-4.905*step*step;s.z+=s.vz*step;
        s.vy-=9.81*step;
        let done=left<=dt,part=s.target.part;
        const l=Math.hypot(s.x-x0,s.y-y0,s.z-z0);
        if (l>1e-4) {
          d.set((s.x-x0)/l,(s.y-y0)/l,(s.z-z0)/l);
          let t=l+1e-6;
          if (s.t>s.T*.35) for (const c of volumes) {const k=meets({x:x0,y:y0,z:z0},d,c);if (k<t) {t=k;part=c.part;done=true;}}
          if (done && t<l) {s.x=x0+d.x*t;s.y=y0+d.y*t;s.z=z0+d.z*t;}
          s.slot.g.position.set(s.x,s.y,s.z);
          s.slot.g.quaternion.setFromUnitVectors(Z,d);
          s.slot.g.rotateZ(s.spin+=dt*9);
          const k=.85+.25*R();s.slot.tail.scale.set(k,k,k*.5);
        }
        trail(s,dt);
        if (done) {live.splice(i,1);s.slot.g.visible=false;hooks.land(s,{x:s.x,y:s.y,z:s.z,part,dx:d.x,dy:d.y,dz:d.z});}
      }
    },
    clear() {for (const s of live) s.slot.g.visible=false;live.length=0;},
    /** For the rehearsal behind the loading screen. */
    show(on) {for (const s of pool) s.g.visible=on;},
  };
}
