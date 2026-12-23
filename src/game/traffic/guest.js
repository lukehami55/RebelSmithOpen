// The player among the traffic. Their car belongs to no lane, so drivers who look along the lanes for who has priority never saw it
// coming: they pulled out in front of it with a second to spare. Here it takes a seat on every lane it is driving along, as
// lane.guest, for driver.js to ask about beside the lane's own cars. Pure.

const p={};

/** Slower than this the player may be waiting, parked or dawdling: a driver gives way for a while, not for ever. */
const SLOW=2.5,PATIENCE=5,PARKED=8;
/** Is this guest no reason to wait any longer? */
export const outwaited=(car,o)=>o.v<SLOW && (car.wait>PATIENCE || o.still>PARKED);
/** Could they be heading for this link? At speed they go straight on where the lane does. */
export function mayTake(o,from,link) {
  return !(o.v>8) || link.turn==='s' || !from.nextLanes.some(l=>l.turn==='s');
}

export function createGuests(index) {
  const seated=[];
  return {
    /** bodies: the player's cars near here, {x,y,z,yaw,vx,vz,length,width}. */
    update(bodies,dt) {
      for (const lane of seated) lane.guest=null;
      seated.length=0;
      for (const b of bodies) {
        const sin=Math.sin(b.yaw),cos=Math.cos(b.yaw),speed=b.vx*sin+b.vz*cos;
        b.still=Math.abs(speed)<.5?(b.still ?? 0)+dt:0;
        if (b.still>PARKED || speed<-1) {b.stopped=0;continue;}
        b.stopped=speed<.35?(b.stopped ?? 0)+dt:0;
        for (const lane of index.nearby(b.x,b.z,1)) {
          const pts=lane.points,cum=lane.cum;
          let best=2.2*2.2,s=-1; // within the lane, or half over its line
          for (let i=1;i<pts.length;i++) {
            const a=pts[i-1],ux=pts[i][0]-a[0],uz=pts[i][2]-a[2],l=ux*ux+uz*uz;
            if (!(l>0)) continue;
            const t=((b.x-a[0])*ux+(b.z-a[2])*uz)/l;
            if (t<0 || t>1) continue;
            const d=(b.x-a[0]-ux*t)**2+(b.z-a[2]-uz*t)**2;
            if (d<best) {best=d;s=cum[i-1]+Math.sqrt(l)*t;}
          }
          if (s<0) continue;
          index.at(lane,s,p);
          if (Math.abs(p.y-b.y)>2.5 || p.dx*sin+p.dz*cos<.85) continue;
          // The nearer of two, if both are the player's.
          const front=s+b.length/2;
          if (lane.guest && lane.guest.s>=front) continue;
          if (!lane.guest) seated.push(lane);
          lane.guest={lane,s:front,v:Math.max(0,speed),len:b.length,stopped:b.stopped,still:b.still,wait:0,id:0,body:b};
        }
      }
    },
  };
}
