// Filling up: a car stands at a pump, its driver at the nozzle, then it pulls out to the street ahead and joins the
// traffic. Pumps are the islands under fuel canopies (buildings kit, meta.buildings.covers). Cars arrive unseen.

const LANE=2.35; // metres from an island's axis to where a car stands beside it

/** Places a car can fill up, from a tile: [{x,z,yaw,side,key}]. */
export function pumpsOf(tile) {
  const out=[];
  for (const c of tile.meta?.buildings?.covers ?? []) if (c.kind==='fuel') for (const isl of c.islands ?? []) {
    const ux=Math.cos(isl.angle),uz=Math.sin(isl.angle),nx=-uz,nz=ux;
    for (const q of isl.pumps ?? []) for (const side of [1,-1]) {
      const x=isl.x+ux*q+nx*LANE*side,z=isl.z+uz*q+nz*LANE*side,heading=Math.atan2(ux,uz)+(side>0?0:Math.PI);
      out.push({x,z,yaw:heading,side,pumpX:isl.x+ux*q+nx*.75*side,pumpZ:isl.z+uz*q+nz*.75*side,key:`${Math.round(x*2)},${Math.round(z*2)}`});
    }
  }
  return out;
}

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
  return {
    stops,
    update(dt,cx,cz,hour) {
      // Pumps of the tiles about the eye, now and then.
      if ((tiles-=dt)<=0) {
        tiles=4;
        const seen=new Set();
        for (const tile of world.source?.tiles?.values?.() ?? []) for (const p of tile.fuelPumps??=pumpsOf(tile)) {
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
          if (R()<dt/140*busy && d>30 && !hooks.visible(p.x,world.groundAt(p.x,p.z)?.y ?? 0,p.z)) {
            const g=world.groundAt(p.x,p.z);
            if (!g) continue;
            const car=hooks.stand(p.x,g.y,p.z,p.yaw);
            if (!car) continue;
            s.car=car;s.until=90+R()*150;
            // The driver at the filler, between the car and the pump, facing the car.
            const lx=p.pumpX-p.x,lz=p.pumpZ-p.z,l=Math.hypot(lx,lz) || 1,back=car.spec.axles[1]-.1,out=car.width/2+.45;
            events.emit('pump',{key:p.key,x:p.x+Math.sin(p.yaw)*back+lx/l*out,y:g.y,z:p.z+Math.cos(p.yaw)*back+lz/l*out,yaw:Math.atan2(-lx,-lz),car});
          }
          continue;
        }
        const car=s.car;
        if (car.mode!=='fuel') {s.car=null;events.emit('pumped',{key:p.key});continue;} // knocked loose, taken, burnt
        s.until-=dt;
        if (s.until>0) continue;
        if (s.until<-60) {if (hooks.drop(car)) {s.car=null;events.emit('pumped',{key:p.key});}continue;}
        // Done: the driver walks back to the door, gets in, and off to the street ahead.
        if (!s.boarding) {s.boarding=true;const w=car.width/2+.35;events.emit('pumpboard',{key:p.key,x:car.x+Math.cos(car.yaw)*w+Math.sin(car.yaw)*.3,z:car.z-Math.sin(car.yaw)*w+Math.cos(car.yaw)*.3});}
        if (s.until>-3) continue;
        const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),n=hooks.nearest(p.x+fx*22,p.z+fz*22,40);
        if (!n || n.lane.length-n.s<12) continue;
        const points=pathOut(world,p,n,car.spec.front);
        if (hooks.leave(car,points,n.lane,n.s)) {s.car=null;s.until=0;s.boarding=false;events.emit('pumped',{key:p.key});}
      }
    },
    clear() {stops.clear();},
  };
}
