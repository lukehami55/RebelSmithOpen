// Trees that come down or burn. The vegetation kit hands over the standing tree as one free object; it turns about its
// foot, lies on the ground or against a wall, and burns from its own crown to charred limbs.
import * as THREE from 'three';
import {clamp} from '../core/math.js';

const KEEP=22;

export function createTrees(scene,world,{effects,events,onDirty=()=>{}}) {
  const list=[],axis=new THREE.Vector3();
  const plants=()=>world.source.plants ?? world.source.instancer?.external?.['veg:']?.lod ?? null;
  function drop(t) {t.object?.userData.dispose?.();const i=list.indexOf(t);if (i>=0) list.splice(i,1);}
  function take(x,z,{stump,burn}) {
    const eye=effects.eye,far=Math.hypot(eye.x-x,eye.z-z)>70,f=plants()?.fell(x,z,{stump,reach:.6,burn,far});
    if (!f?.object) return null;
    const y=f.matrix.elements[13],t={x,z,y,object:f.object,height:f.height,radius:f.radius,trunk:f.trunk,species:f.species,tint:f.tint,burn:burn ?? {value:new THREE.Vector2(0,0)},angle:0,rate:0,dx:1,dz:0,rest:Math.PI/2,state:'stands',bounces:0,age:0,row:f.row};
    scene.add(f.object);
    list.push(t);
    if (list.length>KEEP) drop(list.reduce((a,b)=>(a===t?b:Math.hypot(a.x-eye.x,a.z-eye.z)>Math.hypot(b.x-eye.x,b.z-eye.z)?a:b),list[0]));
    onDirty([t.x,t.y,t.z,t.height+t.radius+1]);
    return t;
  }
  /** How far it can lean before the ground or a wall holds it. */
  function restAngle(t) {
    const h=t.height*.82;
    let rest=Math.PI/2+.22;
    for (const f of [.35,.6,.8,1]) {const d=h*f,g=world.groundAt(t.x+t.dx*d,t.z+t.dz*d,t.y+h);if (g && g.y>t.y-6) rest=Math.min(rest,Math.PI/2-Math.atan2(g.y-t.y-.15,d));}
    const wall=world.raycast?.(t.x,t.y+Math.min(2.2,h*.4),t.z,t.dx,0,t.dz,h,{posts:false,ground:false,sheer:false});
    if (wall?.triangle && wall.t<h*.95) rest=Math.min(rest,Math.asin(clamp(wall.t/h,.12,1)));
    return Math.max(.12,rest);
  }
  function tip(t,dx,dz,speed) {
    const l=Math.hypot(dx,dz) || 1;
    Object.assign(t,{dx:dx/l,dz:dz/l,rate:.12+speed*.02,state:'falls',bounces:0});
    t.rest=restAngle(t);
    return t;
  }
  const at=(x,z)=>list.find(t=>Math.hypot(t.x-x,t.z-z)<.6);
  return {
    list,at,
    /** Bring down the tree at a point: it may be standing in a fire already. */
    fall(x,z,{dx,dz,speed=4}) {
      const old=at(x,z);
      if (old) return old.state==='stands'?tip(old,dx,dz,speed):null;
      const t=take(x,z,{stump:true,burn:{value:new THREE.Vector2(0,0)}});
      return t && tip(t,dx,dz,speed);
    },
    /** Give a tree to a fire: {x,y,z,height,radius,burn,angle,dx,dz} as it stands or lies. */
    light(x,z) {return at(x,z) ?? take(x,z,{stump:false,burn:{value:new THREE.Vector2(0,0)}});},
    gone:(x,z)=>plants()?.fell(x,z,{stump:true,object:false,reach:.3}),
    update(dt) {
      for (const t of list) {
        t.age+=dt;
        if (t.state!=='falls') continue;
        t.rate+=1.35*9.81/Math.max(3,t.height)*Math.sin(Math.max(.03,t.angle))*dt;
        t.rate*=Math.exp(-.35*dt*(1+t.angle)*(1-.6*t.burn.value.x)); // the crown drags on the air
        t.angle+=t.rate*dt;
        if (t.angle>=t.rest) {
          t.angle=t.rest;
          const hard=t.rate*t.height;
          if (t.bounces++<2 && hard>1.6) {t.rate*=-.12;t.onLand?.(t.x+t.dx*t.height*.6,t.z+t.dz*t.height*.6,hard);} else {t.state='lies';t.rate=0;t.onRest?.();onDirty([t.x,t.y,t.z,t.height+t.radius+1]);}
        }
        t.object.quaternion.setFromAxisAngle(axis.set(t.dz,0,-t.dx),t.angle);
      }
    },
    /** Only those that pass stay. */
    keep(test) {for (const t of [...list]) if (!test(t)) drop(t);},
    reset() {for (const t of [...list]) drop(t);},
    dispose() {for (const t of [...list]) drop(t);},
  };
}
