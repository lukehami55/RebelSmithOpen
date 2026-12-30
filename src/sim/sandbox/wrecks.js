// Parked cars a disc was big enough for: crushed on the side that was struck, thrown, and left where they come to rest.
import * as THREE from 'three';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function createWrecks({view,fleet,effects,sound}) {
  const list=[],taken=[],Q=new THREE.Quaternion(),R=new THREE.Quaternion(),A=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
  let serial=0;
  const r=k=>{const s=Math.sin(++serial*91.7+k)*43758.5453;return s-Math.floor(s);};
  const inside=(b,x,z)=>x>=b[0] && x<=b[2] && z>=b[1] && z<=b[3];
  view.onTile((kind,tile)=>{ // a place that comes back comes back without the cars that were thrown out of it
    if (kind!=='add') return;
    for (const [x,z] of taken) if (inside(tile.bounds,x,z)) for (const c of tile.colliders) if (c.kind==='car' && c.ring && Math.hypot(c.ring.reduce((s,p)=>s+p[0],0)/c.ring.length-x,c.ring.reduce((s,p)=>s+p[1],0)/c.ring.length-z)<2.2) c.gone=true;
  });
  return {
    /** q: its size against the disc's limit. */
    hit(e,dx,dz,speed,q) {
      taken.push([e.x,e.z]);
      const car=fleet.take(e.f),local=dx*e.ux+dz*e.uz,side=dx*e.uz-dz*e.ux,go=clamp(speed*.38*(1.15-q*.55),3,18);
      car.wear[local<-.35?0:1]=.95;car.wear[2]=Math.abs(side)>.35?-Math.sign(side):0;
      car.airborne=true;
      Q.setFromEuler(new THREE.Euler(car.pitch || 0,car.yaw || 0,car.roll || 0,'YXZ'));
      const w={car,from:e.f,h:e.f.spec.height,x:car.x,y:car.y,z:car.z,vx:dx*go,vy:clamp(go*.42,2,8),vz:dz*go,q:Q.clone(),axis:new THREE.Vector3(dz,(r(1)-.5)*.6,-dx).normalize(),spin:(.5+go*.16)*(.7+r(2)*.6),age:0,lift:0,rest:false};
      car.q=[w.q.x,w.q.y,w.q.z,w.q.w];
      list.push(w);
      if (list.length>70) {const o=list.findIndex(k=>k.rest);if (o>=0) fleet.remove(list.splice(o,1)[0].car);}
      effects.crash(e.x-dx,e.y0+.7,e.z-dz,dx,dz,1.6,'vehicle');
      effects.glass(e.x,e.y0+1.1,e.z,dx,.2,dz,1.3,16);
      sound('crash',1,.9,e.x,e.y0,e.z);
    },
    update(dt) {
      for (const w of list) {
        if (w.rest) continue;
        w.age+=dt;w.vy-=9.81*dt;
        w.x+=w.vx*dt;w.y+=w.vy*dt;w.z+=w.vz*dt;
        w.q.premultiply(R.setFromAxisAngle(w.axis,w.spin*dt)).normalize();
        // The box's own lowest corner is what lands: nearest when it is on its wheels, its side or its roof.
        A.copy(UP).applyQuaternion(w.q);
        const tilt=Math.abs(A.y),low=A.y<0?w.h*-A.y:0,edge=Math.sqrt(1-tilt*tilt)*.85,g=view.floorAt(w.x,w.z,w.y+1.5),floor=(g?.y ?? w.y-1)+low+edge;
        if (w.y<floor) {
          const hard=-w.vy;
          w.y=floor;
          if (hard>2.5) {effects.sparks(w.x,g?.y ?? w.y,w.z,0,0,.7,6);effects.dust(w.x,(g?.y ?? w.y)+.2,w.z,1.1,'ground',3);sound('body',clamp(hard/8,.2,.9),.85,w.x,w.y,w.z);}
          w.vy=hard>1.5?hard*.22:0;
          const k=Math.exp(-(hard>1.5?22:3.4)*dt);
          w.vx*=k;w.vz*=k;w.spin*=Math.exp(-3*dt);
          // It settles onto the nearest of the four ways a car lies.
          if (w.spin<1.4) {
            const face=Math.abs(A.y)>.5?UP.clone().multiplyScalar(Math.sign(A.y)):A.clone().setY(0).normalize();
            R.setFromUnitVectors(A,face);
            w.q.premultiply(R.slerp(Q.identity(),Math.exp(-5*dt))).normalize();
            if (A.angleTo(face)<.03 && Math.hypot(w.vx,w.vz)<.4 && Math.abs(w.vy)<.3 || w.age>9) {w.rest=true;w.car.airborne=Math.abs(A.y)<.9;}
          }
        }
        w.car.x=w.x;w.car.y=w.y;w.car.z=w.z;
        w.car.q[0]=w.q.x;w.car.q[1]=w.q.y;w.car.q[2]=w.q.z;w.car.q[3]=w.q.w;
      }
    },
    reset() {for (const w of list) fleet.remove(w.car);list.length=taken.length=0;fleet.forget();},
    get list() {return list;},
  };
}
