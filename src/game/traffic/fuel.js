// Filling up: a car stands at a pump, its driver at the nozzle, then it pulls out to the street ahead and joins the
// traffic. Pumps are the islands under fuel canopies (buildings kit, meta.buildings.covers). Cars arrive unseen.

const LANE=2.35; // metres from an island's axis to where a car stands beside it

/** Places a car can fill up, from a tile: [{x,z,yaw,dir,stand:[x,z],hose:[x,z],key}]. The commercial kit publishes them
 * (meta.buildings.fuel: where a car stops, facing dir, the dispenser on its left, and where its driver stands); `hose` is
 * the dispenser's face, .26 m off the island's axis. Older tiles: from the islands of the canopies. */
export function pumpsOf(tile) {
  const out=[],spots=tile.meta?.buildings?.fuel;
  if (spots?.length) {
    for (const q of spots) {
      const [dx,dz]=q.dir,[sx,sz]=q.stand;
      let wx=q.x-sx,wz=q.z-sz;
      const a=wx*dx+wz*dz;wx-=dx*a;wz-=dz*a;
      const l=Math.hypot(wx,wz) || 1;
      out.push({x:q.x,z:q.z,yaw:Math.atan2(dx,dz),dir:[dx,dz],stand:[sx,sz],hose:[sx-wx/l*.89,sz-wz/l*.89],out:[wx/l,wz/l],key:`${Math.round(q.x*2)},${Math.round(q.z*2)}`});
    }
    return out;
  }
  for (const c of tile.meta?.buildings?.covers ?? []) if (c.kind==='fuel') for (const isl of c.islands ?? []) {
    const ux=Math.cos(isl.angle),uz=Math.sin(isl.angle),nx=-uz,nz=ux;
    for (const q of isl.pumps ?? []) for (const side of [1,-1]) {
      const x=isl.x+ux*q+nx*LANE*side,z=isl.z+uz*q+nz*LANE*side,dir=side>0?[ux,uz]:[-ux,-uz],sx=isl.x+ux*q+nx*1.15*side,sz=isl.z+uz*q+nz*1.15*side;
      out.push({x,z,yaw:Math.atan2(dir[0],dir[1]),dir,stand:[sx,sz],hose:[isl.x+ux*q+nx*.26*side,isl.z+uz*q+nz*.26*side],out:[nx*side,nz*side],key:`${Math.round(x*2)},${Math.round(z*2)}`});
    }
  }
  return out;
}

/** A tile's pumps, worked out again when its buildings come (they may come after the ground). */
const pumpsAt=tile=>{if (tile.fuelFrom!==tile.meta?.buildings || !tile.fuelPumps) {tile.fuelPumps=pumpsOf(tile);tile.fuelFrom=tile.meta?.buildings;}return tile.fuelPumps;};

/** A path from a standing car to a lane: a lane-like object the driver can follow, ending on `to` at s. */
export function pathOut(world,from,to,nose=2) {
  const fx=Math.sin(from.yaw),fz=Math.cos(from.yaw),a=[from.x+fx*nose,from.z+fz*nose],b=[to.x,to.z],g=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(4,g*.45);
  const c1=[a[0]+fx*k,a[1]+fz*k],c2=[b[0]-to.dx*k,b[1]-to.dz*k],n=Math.max(4,Math.ceil(g/2)),points=[];
  for (let i=0;i<=n;i++) {
    const t=i/n,u=1-t,x=a[0]*u*u*u+3*c1[0]*u*u*t+3*c2[0]*u*t*t+b[0]*t*t*t,z=a[1]*u*u*u+3*c1[1]*u*u*t+3*c2[1]*u*t*t+b[1]*t*t*t;
    points.push([x,world.groundAt(x,z,to.y+1)?.y ?? to.y,z]);
  }
  return points;
}

/** The pumps about the player, their cars and drivers. hooks: {make(lane,s,type), drop(car), visible(x,y,z), prepare(raw)->lane, nearest(x,z,r)} */
export function createFuel({world,hooks,events,R}) {
  const stops=new Map(); // key -> {pump, car, until}
  let tiles=0;
  const api={
    stops,
    update(dt,cx,cz,hour) {
      // Pumps of the tiles about the eye, now and then.
      if ((tiles-=dt)<=0) {
        tiles=4;
        const seen=new Set();
        for (const tile of world.source?.tiles?.values?.() ?? []) for (const p of pumpsAt(tile)) {
          if (Math.hypot(p.x-cx,p.z-cz)>420) continue;
          seen.add(p.key);
          if (!stops.has(p.key)) stops.set(p.key,{pump:p,car:null,until:0});
        }
        for (const [k,s] of stops) if (!seen.has(k) && !s.car) stops.delete(k);
      }
      const busy=hour>6 && hour<22?1:.3;
      for (const s of stops.values()) {
        const p=s.pump,d=Math.hypot(p.x-cx,p.z-cz);
        if (!s.car) {
          // Someone pulls in now and then, where nobody sees them come.
          if (R()<dt/140*busy*api.rush && d>30 && !hooks.visible(p.x,world.groundAt(p.x,p.z)?.y ?? 0,p.z)) {
            const g=world.groundAt(p.x,p.z);
            if (!g) continue;
            // The car stands so that its filler (by the rear wheel) is beside the dispenser.
            const car=hooks.stand(p,g.y);
            if (!car) continue;
            s.car=car;s.until=90+R()*150;
            // The driver at the nozzle between car and dispenser, facing the filler; the hose from the dispenser to the hand.
            const [sx,sz]=p.stand,fx=car.x+Math.sin(car.yaw)*(car.spec.axles[1]-.1),fz=car.z+Math.cos(car.yaw)*(car.spec.axles[1]-.1),face=Math.atan2(fx-sx,fz-sz);
            events.emit('pump',{key:p.key,x:sx,y:g.y,z:sz,yaw:face,car,hose:[p.hose[0],g.y+1.3,p.hose[1]],hand:[sx+Math.sin(face)*.38,g.y+1.0,sz+Math.cos(face)*.38]});
          }
          continue;
        }
        const car=s.car;
        if (car.mode!=='fuel') {s.car=null;events.emit('pumped',{key:p.key});continue;} // knocked loose, taken, burnt
        // Far and unseen, car and driver go together (people keep a driver at a pump out to 400 m).
        if (d>380 && !s.boarding && hooks.drop(car)) {s.car=null;events.emit('pumped',{key:p.key});continue;}
        s.until-=dt;
        if (s.until>0) continue;
        if (s.until<-60) {if (hooks.drop(car)) {s.car=null;events.emit('pumped',{key:p.key});}continue;}
        // Done: the driver walks back to the door, gets in, and off to the street ahead.
        if (!s.boarding) {s.boarding=true;const w=car.width/2+.35;events.emit('pumpboard',{key:p.key,x:car.x+Math.cos(car.yaw)*w+Math.sin(car.yaw)*.3,z:car.z-Math.sin(car.yaw)*w+Math.cos(car.yaw)*.3});}
        if (s.until>-3) continue;
        const fx=Math.sin(car.yaw),fz=Math.cos(car.yaw),n=hooks.nearest(car.x+fx*22,car.z+fz*22,40);
        if (!n || n.lane.length-n.s<12) continue;
        const points=pathOut(world,car,n,car.spec.front);
        if (hooks.leave(car,points,n.lane,n.s)) {s.car=null;s.until=0;s.boarding=false;events.emit('pumped',{key:p.key});}
      }
    },
    clear() {stops.clear();},
    rush:1, // how much more often than usual someone pulls in (checks only)
  };
  return api;
}
