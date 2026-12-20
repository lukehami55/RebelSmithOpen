// Parked cars about the monster's feet: those under a foot are crushed and thrown (sandbox/wrecks.js), those a little further off
// jump on their springs at each step. What jumped stands in its own place again; what was crushed is given back for the next round.
import * as THREE from 'three';

const JUMPING=16;

export function createCars({fleet,view,wrecks}) {
  const jumps=[],crushed=[],E=new THREE.Euler(0,0,0,'YXZ'),Q=new THREE.Quaternion();
  let serial=0;
  const r=k=>{const s=Math.sin(++serial*57.3+k)*43758.5453;return s-Math.floor(s);};
  function ghost(f) {for (const c of view.colliders(f.x,f.z,1.2)) if (c.kind==='car' && !c.gone && Math.abs(c.y0-f.y)<2.5) c.gone=true;}
  function land(j) {fleet.remove(j.own);fleet.putBack(j.f);}
  return {
    /** A foot comes down at (x,z) with a force of about 1: crush within near, jump within far. */
    step(x,z,force,near=6.5,far=44) {
      const under=[],about=[];
      fleet.parkedNear(x,z,far,f=>{const d=Math.hypot(f.x-x,f.z-z);if (d<near) under.push(f);else if (!f.garage) about.push({f,d});});
      for (const f of under.slice(0,8)) this.crush(f,(f.x-x)/near,(f.z-z)/near,8+10*force);
      about.sort((a,b)=>a.d-b.d);
      for (const {f,d} of about) {
        if (jumps.length>=JUMPING) break;
        const k=force*(1-(d-near)/(far-near)),own=fleet.take(f);
        own.airborne=true;own.q=[0,0,0,1];
        jumps.push({f,own,y:0,v:1.2+3.4*k*(.75+.5*r(1)),pitch:0,roll:0,p:(r(2)-.5)*1.1*k,o:(r(3)-.5)*1.5*k,bounces:0,wait:d*.0035});
      }
    },
    /** One car struck along (dx,dz). */
    crush(f,dx,dz,speed) {
      const l=Math.hypot(dx,dz) || 1;
      ghost(f);crushed.push(f);
      wrecks.hit({f,x:f.x,z:f.z,y0:f.y,ux:Math.sin(f.yaw),uz:Math.cos(f.yaw)},dx/l,dz/l,speed,.5);
    },
    near(x,z,radius,visit) {const list=[];fleet.parkedNear(x,z,radius,f=>list.push(f));list.forEach(visit);},
    update(dt) {
      for (let i=jumps.length-1;i>=0;i--) {
        const j=jumps[i];
        if ((j.wait-=dt)>0) continue;
        j.v-=9.81*dt;j.y+=j.v*dt;j.pitch+=j.p*dt;j.roll+=j.o*dt;
        if (j.y<=0) {
          j.y=0;
          if (j.v>-.9 || ++j.bounces>3) {land(j);jumps.splice(i,1);continue;}
          j.v*=-.3;j.p=-j.pitch*3.2;j.o=-j.roll*3.2;
        }
        const {f,own}=j;
        Q.setFromEuler(E.set((f.pitch || 0)+j.pitch,f.yaw,(f.roll || 0)+j.roll));
        own.y=f.y+j.y;own.q[0]=Q.x;own.q[1]=Q.y;own.q[2]=Q.z;own.q[3]=Q.w;
      }
    },
    /** Every car back where it was parked. */
    restore() {
      for (const j of jumps) land(j);
      jumps.length=0;
      wrecks.reset();
      for (const f of crushed) fleet.putBack(f);
      crushed.length=0;
    },
    /** Only those crushed since there were n of them, for a replay. */
    back(n) {
      for (const j of jumps) land(j);
      jumps.length=0;
      for (const w of wrecks.list.splice(Math.min(n,wrecks.list.length))) fleet.remove(w.car);
      for (const f of crushed.splice(n)) fleet.putBack(f);
    },
    get crushed() {return crushed.length;},
  };
}
