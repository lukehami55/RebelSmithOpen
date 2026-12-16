// Every vehicle the player has a hand in: their own car, the one they are driving now, and the
// ones they left, which go back to the street where they stand.
import {createVehicle} from './vehicle.js';
import {createPlayerCar} from './vehicles/player-car.js';
import {createFleetModel} from './vehicles/fleet-model.js';
import {specOf} from './physics/classes.js';
import {segmentHit} from './physics/shapes.js';
import {clamp} from './core/math.js';

const ray={nx:0,ny:0,nz:0};

export function createGarage({scene,world,assets,effects,events,fleet,traffic,burner,afloat=()=>[]}) {
  const hero=createVehicle({world,effects,events,burner,model:createPlayerCar(scene,assets),name:'p',toughness:1.9}),live=[],list=[];
  let active=hero,serial=0;
  adopt(hero,null);
  function adopt(vehicle,entry) {
    vehicle.seen=Object.assign(Object.create(null),{isPlayer:true,vehicle,mass:vehicle.spec.mass,wy:0});
    vehicle.entry=entry;vehicle.still=0;vehicle.hero=entry===null;
    live.push(vehicle);
    return vehicle;
  }
  /** A street vehicle becomes the player's: same body, same place, now with real physics. */
  function claim(car) {
    const t=traffic.claim(car),spec=specOf(t.type),s=Math.sin(t.yaw),c=Math.cos(t.yaw);
    const v=adopt(createVehicle({world,effects,events,burner,spec,model:createFleetModel(scene,t.entry,spec),name:`b${++serial}`}),t.entry);
    v.type=t.type;
    v.take({x:t.x+s*spec.cgz,z:t.z+c*spec.cgz,y:t.y,yaw:t.yaw,vx:t.vx,vz:t.vz,wy:t.wy,hp:t.hp,wear:t.wear,lost:t.lost});
    return v;
  }
  /** One the player left, at rest: back to the street. */
  function release(v) {
    const i=live.indexOf(v);
    if (i<0 || v.hero) return;
    live.splice(i,1);
    const s=v.state,yaw=v.heading(),e=v.entry;
    const now=traffic.receive({entry:e,type:v.type,x:e.x,y:e.y,z:e.z,yaw,pitch:-Math.asin(clamp(v.car.axes[7],-1,1)),hp:v.health,wrecked:v.wrecked,fire:v.fire});
    v.dispose();
    v.left=v.released=now;
    void s;
  }
  /** The vehicle that counts as the player's: what they last drove, where it stands now, or their own. */
  function recall() {
    if (live.includes(active)) return active;
    const car=active.released;
    if (car && car.mode!=='wreck' && car.mode!=='claimed' && traffic.cars.includes(car)) return active=claim(car);
    return active=hero;
  }
  /** Distance from a point on foot to a body's side, and to its driver's door. */
  function reachOf(b,x,z) {
    const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw),lx=dx*c-dz*s,lz=dx*s+dz*c;
    return Math.hypot(Math.max(0,Math.abs(lx)-b.width/2),Math.max(0,Math.abs(lz)-b.length/2))+Math.max(0,-lx)*.06;
  }
  /** No wall or fence between somebody's chest and the vehicle. */
  function open(x,y,z,b) {
    const dx=b.x-x,dz=b.z-z,d=Math.hypot(dx,dz);
    if (d<.6 || !world.raycast) return true;
    const h=world.raycast(x,y+1.05,z,dx/d,0,dz/d,Math.max(.2,d-b.width*.5),{posts:false,ground:false});
    if (h) return false;
    for (const c of world.colliders(x+dx/2,z+dz/2,d/2) ?? []) if (!c.gone && c.kind==='fence' && c.y1>y+1 && segmentHit(c,x,y+.9,z,b.x,y+.9,b.z,1,ray)>=0) return false;
    return true;
  }
  /** The vehicle a person here would get into: {vehicle} | {car} | null. moving: why not, when one is close but rolling. */
  function near(x,y,z) {
    let best=null,gap=1.7;
    for (const v of live) {
      if (v.wrecked || v.fire.lit>.5) continue;
      const b=v.body(v.seen),d=reachOf(b,x,z);
      if (Math.abs(b.y-y)<1.6 && d<gap && open(x,y,z,b)) {gap=d;best={vehicle:v,moving:v.state.speed>1.6,name:v.hero?'':v.type};}
    }
    for (const car of traffic.near(x,z,9)) {
      if (world.kidsMode && car.mode!=='parked' && !car.empty) continue;
      if (car.type==='trailer' || car.spec?.motorcycle || car.mode==='wreck' || car.fire?.lit>.3 || Math.cos(car.roll ?? 0)<.5 || Math.abs((car.y ?? y)-y)>1.6) continue;
      const d=reachOf(car,x,z);
      if (d<gap && open(x,y,z,car)) {gap=d;best={car,moving:Math.hypot(car.vx,car.vz)>1.6,name:car.type};}
    }
    return best;
  }
  return {
    hero,live,near,claim,release,
    get active() {return active;},
    /** Take the wheel of what near() found. */
    board(found) {
      const v=found.vehicle ?? claim(found.car);
      active=v;v.still=0;
      return v;
    },
    use(v) {active=v;},
    recall,
    /** Where the driver stands beside the door. */
    doorSpot(v,out={},side_=1) {
      const yaw=v.heading(),c=Math.cos(yaw),s=Math.sin(yaw),side=(v.spec.width/2+.48)*side_,fwd=(v.spec.eye?.[2] ?? 0)-.05;
      out.x=v.state.x+c*side+s*fwd;out.z=v.state.z-s*side+c*fwd;out.y=v.state.y-v.spec.cg;
      return out;
    },
    /** Bodies for collisions, shots and people; except: one to leave out. */
    bodies(except=null) {
      list.length=0;
      for (const v of live) if (v!==except) list.push(v.body(v.seen));
      return list;
    },
    update(dt,input,driving,focus) {
      for (const v of [...live]) {
        const on=driving && v===active,d=Math.hypot(v.state.x-focus.x,v.state.z-focus.z);
        // Out of reach of the streamed world a parked car keeps its place.
        if (!on && d>420) continue;
        if (!on && v.still>2.5 && d>6 && !v.fire.lit && !(v.fire.after>0) && v.door===0) {if (!v.hero) release(v);continue;}
        const others=traffic.near(v.state.x,v.state.z,14+v.spec.length*.5).slice(),mine=[];
        for (const b of afloat(v.state.x,v.state.z,14)) others.push(b);
        for (const o of live) if (o!==v && Math.hypot(o.state.x-v.state.x,o.state.z-v.state.z)<14) {const b=o.body(o.seen);b.wy=o.state.wy;mine.push([o,b,b.x,b.z,b.vx,b.vz]);others.push(b);}
        v.update(dt,on?input:{brake:1},on,others);
        for (const [o,b,x,z,vx,vz] of mine) if (b.vx!==vx || b.vz!==vz || b.x!==x || b.z!==z) {o.state.x+=b.x-x;o.state.z+=b.z-z;o.state.vx+=b.vx-vx;o.state.vz+=b.vz-vz;o.still=0;}
        v.still=v.state.speed<.12 && v.state.grounded>2?v.still+dt:0;
      }
    },
    /** A tile arrived: ride up with it, and out of anything it brought. */
    settle(tile,rescue) {
      const [w,n,e,s]=tile.bounds;
      for (const v of live) if (v.state.x>w-4 && v.state.x<e+4 && v.state.z>n-4 && v.state.z<s+4) v.settle(()=>rescue(v.state.x,v.state.z));
    },
    reset() {for (const v of [...live]) if (!v.hero) release(v);active=hero;hero.door=0;},
    dispose() {live.forEach(v=>v.dispose());},
  };
}
