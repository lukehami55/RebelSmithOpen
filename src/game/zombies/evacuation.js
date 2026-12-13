import * as T from 'three';
import {SPECS} from '../vehicles/specs.js';
import {discOverlap} from '../physics/shapes.js';
import {SITES} from './operation.js';

const types=['police','ambulance','van'];
function offset(p,x,z) {
  const u=Math.sin(p.yaw),v=Math.cos(p.yaw);
  return {x:p.x+x*v+z*u,z:p.z-x*u+z*v};
}
function segmentDistance(a,b,p) {
  const dx=b.x-a.x,dz=b.z-a.z;
  const t=T.MathUtils.clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz || 1),0,1);
  return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);
}

// The host chooses bays. A three-metre-wide lane down the route stays
// walkable even with a door open. Avoid placing props on top of parked cars.
export function evacuationBays(world,start,sites) {
  const path=[start,...sites],hit={};
  const bays=[];
  for(let i=0;i<sites.length;i++) {
    const a=path[i],b=path[i+1],spec=SPECS[types[i]];
    const yaw=Math.atan2(b.x-a.x,b.z-a.z),r=Math.max(-spec.end,spec.front);
    let bay=null;
    for(const t of [.8,.67,.49,.33]) {
      const middle={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,yaw};
      for(const sign of i===1?[-1,1]:[1,-1]) {
        const p={...offset(middle,sign*4.9,0),yaw:yaw+Math.PI+.21*sign};
        if(path.some((q,k)=>k && segmentDistance(path[k-1],q,p)<4.7) ||
           bays.some(q=>q && Math.hypot(q.x-p.x,q.z-p.z)<9)) continue;
        const g=world.groundAt(p.x,p.z,middle.y+1.5);
        if(!g || g.provisional || Math.abs(g.y-middle.y)>1.45 || g.ny<.96) continue;
        p.y=g.y;
        const u=Math.sin(p.yaw),v=Math.cos(p.yaw);
        p.pitch=Math.atan2(g.nx*u+g.nz*v,g.ny);
        p.roll=Math.atan2(-g.nx*v+g.nz*u,g.ny);
        const walls=world.colliders(p.x,p.z,r+2);
        let clear=true;
        for(let j=0;j<6 && clear;j++) {
          const z=spec.end+.54+(spec.front-spec.end-1.08)*j/5,q=offset(p,0,z);
          if(walls.some(c=>!c.gone && !c.open && c.y1>p.y+.26 && c.y0<p.y+spec.tall && discOverlap(c,q.x,q.z,1.38,hit))) clear=false;
          for(const x of [-.93,.93]) {
            const edge=offset(p,x,z),ground=world.groundAt(edge.x,edge.z,p.y+1);
            if(!ground || ground.provisional || ['water','ice'].includes(ground.surface) ||
                Math.abs(ground.y-p.y+z*Math.sin(p.pitch)-x*Math.sin(p.roll))>.24) clear=false;
          }
        }
        if(clear) {bay=p;break;}
      }
      if(bay) break;
    }
    bays.push(bay);
  }
  return bays;
}

export function validBays(bays) {
  return Array.isArray(bays) && bays.length===3 && bays.every(p=>p===null ||
    p && [p.x,p.y,p.z,p.yaw,p.pitch,p.roll].every(n=>Number.isFinite(n) && Math.abs(n)<1e6));
}

export function createEvacuation(scene,fleet) {
  const cars=[],lamps=[];
  const beacon=new T.PointLight(0xff3532,0,10,1.65);
  const spot=new T.SpotLight(0xffebcb,0,25,.47,.78,1.44);
  const search=new T.SpotLight(0xc5e4ff,0,34,.44,.69,1.36);
  scene.add(beacon,spot,spot.target,search,search.target);
  let elapsed=0;
  function install(bays,colliders) {
    bays.forEach((p,i)=>{
      if(!p) return;
      const car=fleet.add({...p,type:types[i],paint:i===2?[.15,.19,.2]:[.78,.8,.82]});
      const spec=car.spec,w=spec.width*.5;
      car.door=i===1?.62:0;
      car.steer=i===0?.32:-.17;
      car.wear.set(i===2?[.62,.28,.07,.31]:[.14,.03,.09,.08]);
      car.lights.head=i===2?0:1;car.lights.brake=.58;
      // The shape is independent of terrain tiles. Ray casts must still
      // consider it once the static triangles in this tile are indexed.
      const ring=[[-w,spec.end],[w,spec.end],[w,spec.front],[-w,spec.front]].map(([x,z])=>{
        const q=offset(p,x,z);return [q.x,q.z];
      });
      colliders.push({type:'prism',ring,x:p.x,z:p.z,r:spec.length*.7,y0:p.y-.15,y1:p.y+spec.tall,kind:'metal',unseen:true});
      cars.push(car);
      if(car.lights.head) lamps.push({...p,spec,front:spec.front,rear:spec.end,width:spec.width,head:1,brake:.58,lamp:spec.light[0]});
    });
  }
  function update(dt,pose,player,op,remote,partner) {
    elapsed+=dt;
    const {yaw,pitch}=pose,u=Math.sin(yaw),v=Math.cos(yaw);
    // Keep the beam just below the eye line, with the lens ahead of the
    // first-person sleeves. A soft edge keeps close targets readable.
    const tilt=pitch+.085+.011*Math.sin(elapsed*2.8);
    const aim=pose.aim?1:0;
    spot.position.set(pose.x-.18*v+.54*u,pose.y+1.42,pose.z+.18*u+.54*v);
    spot.target.position.set(pose.x+u*10*Math.cos(tilt),pose.y+1.53-10*Math.sin(tilt),pose.z+v*10*Math.cos(tilt));
    spot.angle=T.MathUtils.damp(spot.angle,.52-.16*aim,9,dt);
    spot.intensity=T.MathUtils.damp(spot.intensity,player.hp?10+5*aim:0,10,dt);
    let closest=null,dist=34;
    for(const c of cars) {
      if(!c.spec.lightbar) continue;
      const d=Math.hypot(c.x-pose.x,c.z-pose.z);
      if(d<dist) {closest=c;dist=d;}
    }
    const pulse=.5+.5*Math.sin(elapsed*6.8);
    const blue=pulse>.5;
    for(const c of cars) if(c.spec.lightbar) c.lights.turn=3;
    if(closest) {
      const q=offset(closest,blue?.68:-.68,closest.type==='police'?-.1:1.08);
      beacon.position.set(q.x,closest.y+closest.spec.height+.22,q.z);
      beacon.color.setHex(blue?0x418bff:0xff3826);
      beacon.intensity=12*(2*pulse-1)**2;
    } else beacon.intensity=0;
    if(op?.called) {
      const zone=op.sites[2],t=1-op.flight/SITES[2].duration,d=110*t*t;
      search.position.set(zone.x+d*Math.sin(zone.yaw),zone.y+8.9+32*t*t,zone.z+d*Math.cos(zone.yaw));
      search.target.position.set(zone.x+Math.sin(elapsed)*1.4,zone.y,zone.z+Math.cos(elapsed)*1.4);
      search.color.setHex(0xddf2ff);search.intensity=69;
    } else if(remote && partner?.hp) {
      const a=remote.yaw,h=remote.pitch+.1;
      search.position.set(remote.x+.59*Math.sin(a),remote.y+1.43,remote.z+.59*Math.cos(a));
      search.target.position.set(remote.x+Math.sin(a)*Math.cos(h)*9,remote.y+1.44-9*Math.sin(h),remote.z+Math.cos(a)*Math.cos(h)*9);
      search.color.setHex(0xb0dafc);search.intensity=8;
    } else search.intensity=0;
  }
  function clear() {
    for(const c of cars) fleet.remove(c);
    cars.length=lamps.length=0;
  }
  return {lamps,install,update,clear,dispose(){
    clear();scene.remove(beacon,spot,spot.target,search,search.target);
    spot.dispose();search.dispose();beacon.dispose();
  }};
}
