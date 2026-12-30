// Parked cars about the monster's feet: those under a foot are crushed and thrown (sandbox/wrecks.js), those a little further off
// jump on their springs at each step. What jumped stands in its own place again; what was crushed is given back for the next round.
// Those on the decks of a garage come down with the deck under them, into its rubble.
import * as THREE from 'three';

/** How many a frame are asked whether anything still carries them; how many are left lying of all that came down, the last of them. */
const JUMPING=16,ASKED=14,LYING=60,PULL=8.5;

/** depth(x,z): how high the rubble lies there. */
export function createCars({fleet,view,wrecks,depth=()=>0}) {
  const jumps=[],crushed=[],loose=[],down=[],E=new THREE.Euler(0,0,0,'YXZ'),Q=new THREE.Quaternion();
  let serial=0;
  const r=k=>{const s=Math.sin(++serial*57.3+k)*43758.5453;return s-Math.floor(s);};
  function ghost(f) {for (const c of view.colliders(f.x,f.z,1.2)) if (c.kind==='car' && !c.gone && Math.abs(c.y0-f.y)<2.5) c.gone=true;}
  function land(j) {fleet.remove(j.own);fleet.putBack(j.f);}
  /** Nothing is under it any more: it drops as its deck did, turning over a little, and comes to lie on what is there by then. */
  function drop(f,floor) {
    ghost(f);crushed.push(f);
    const car=fleet.take(f),fall=Math.max(.2,f.y-floor),T=Math.sqrt(2*fall/PULL),over=fall>5 && r(3)<.16,d={f,car,t:-.12*r(4),T,y0:f.y,floor,x:f.x,z:f.z,vx:(r(5)-.5)*2.4,vz:(r(6)-.5)*2.4,pile:0,done:false,h:f.spec.height,
      a:new THREE.Quaternion().setFromEuler(E.set(f.pitch || 0,f.yaw,f.roll || 0)),b:new THREE.Quaternion().setFromEuler(E.set((r(7)-.5)*.9,f.yaw+(r(8)-.5)*.9,over?Math.PI+(r(9)-.5)*.5:(r(9)-.5)*.9))};
    car.airborne=true;car.q=[d.a.x,d.a.y,d.a.z,d.a.w];
    down.push(d);
    // The first of many that lie there go under the rest.
    if (down.length>LYING) {const k=down.findIndex(q=>q.done);if (k>=0) fleet.remove(down.splice(k,1)[0].car);}
  }
  function sink(d,dt) {
    d.t+=dt;
    const t=Math.max(0,d.t),k=Math.min(1,t/d.T);
    if (t<d.T) {d.x+=d.vx*dt;d.z+=d.vz*dt;} else if (!d.landed) {
      d.landed=true;
      for (const o of down) if (o!==d && o.landed && Math.abs(o.x-d.x)<2.2 && Math.abs(o.z-d.z)<2.2 && d.pile<2.4) d.pile+=.8;
      d.car.wear[0]=.95;d.car.wear[1]=.8;d.car.wear[2]=r(1)<.5?-1:1;
    }
    Q.slerpQuaternions(d.a,d.b,k);
    const up=1-2*(Q.x*Q.x+Q.z*Q.z);
    d.car.x=d.x;d.car.z=d.z;d.car.y=Math.max(d.y0-PULL*t*t/2,d.floor+depth(d.x,d.z)*.6+d.pile)+(up<0?-up*d.h:0);
    d.car.q[0]=Q.x;d.car.q[1]=Q.y;d.car.q[2]=Q.z;d.car.q[3]=Q.w;
    if (t>d.T+5) d.done=true; // the rubble has risen as far as it will
  }
  return {
    /** Part of a building, or all of it, has just come down over a ring: whatever was parked on it is looked at in the next frames. */
    unfloored({ring,y}) {
      if (!ring?.length) return;
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
      for (const [x,z] of ring) {x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
      const list=[];
      fleet.parkedNear((x0+x1)/2,(z0+z1)/2,Math.hypot(x1-x0,z1-z0)/2+2,f=>{if (f.y>y+1.2 && f.x>x0-2 && f.x<x1+2 && f.z>z0-2 && f.z<z1+2 && !loose.includes(f)) list.push(f);});
      loose.push(...list.sort((a,b)=>a.y-b.y));
    },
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
      for (const f of loose.splice(0,ASKED)) {
        if (!f.cell) continue; // crushed since
        const g=view.floorAt(f.x,f.z,f.y+.8),floor=g?.y ?? f.y-30;
        if (floor<f.y-1) drop(f,g?floor:view.groundAt(f.x,f.z)?.y ?? f.y-6);
      }
      for (const d of down) if (!d.done) sink(d,dt);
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
      jumps.length=loose.length=0;
      for (const d of down) fleet.remove(d.car);
      down.length=0;
      wrecks.reset();
      for (const f of crushed) fleet.putBack(f);
      crushed.length=0;
    },
    /** Only those crushed since there were n of them, for a replay. */
    back(n) {
      for (const j of jumps) land(j);
      jumps.length=loose.length=0;
      const again=new Set(crushed.splice(n));
      for (let i=wrecks.list.length-1;i>=0;i--) if (again.has(wrecks.list[i].from)) fleet.remove(wrecks.list.splice(i,1)[0].car);
      for (let i=down.length-1;i>=0;i--) if (again.has(down[i].f)) fleet.remove(down.splice(i,1)[0].car);
      for (const f of again) fleet.putBack(f);
    },
    get crushed() {return crushed.length;},
  };
}
