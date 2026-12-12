import {gapTo,TILE} from '../../world/scheduler.js';
import {standOff} from './eye.js';

export const NEAR=300;

// Two small discs, even when the camera is kilometres behind a high throw.
// Returning false stops at the first missing tile. The two discs can overlap.
function visit(x,z,r,dx,dz,front,accept,includeEdge=false) {
  for (let tz=Math.floor((z-r)/TILE);tz<=Math.floor((z+r)/TILE);tz++) {
    for (let tx=Math.floor((x-r)/TILE);tx<=Math.floor((x+r)/TILE);tx++) {
      if (gapTo(x,z,tx,tz)>r) continue;
      if (front) {
        const along=((tx+.5)*TILE-x)*dx+((tz+.5)*TILE-z)*dz;
        if (along<-TILE*.75 || !includeEdge && along===-TILE*.75) continue;
      }
      if (accept(`${tx},${tz}`,tx,tz)===false) return false;
    }
  }
  return true;
}

export function readyAround([x,z,h,dx,dz],disc,r,accept) {
  const {back}=standOff(disc,h);
  return visit(x,z,r,dx,dz,false,accept) && visit(x-dx*back,z-dz*back,r,dx,dz,true,accept);
}

// A tile first seen on the horizon can become essential to the flight later.
// Keep its earliest deadline and last use, including on a curved return path.
export function forecastTiles(tiles,point,disc,radius,send) {
  const [time,x,z,,h,dx,dz]=point,{back,rise}=standOff(disc,h);
  const ex=x-dx*back,ez=z-dz*back,over=h+rise,near=radius*.9;
  function record(key,tx,tz,delay) {
    const prev=tiles.get(key),at=time+delay*disc.warp;
    if (prev) {
      prev.at=Math.min(prev.at,at);
      prev.until=time;
    } else tiles.set(key,{key,x:(tx+.5)*TILE,z:(tz+.5)*TILE,r:1,at,until:time,send});
  }
  // The readiness checks still want the ground at altitude, even when no
  // detailed scenery is visible from the eye.
  const close=(key,tx,tz)=>record(key,tx,tz,0);
  visit(x,z,NEAR,dx,dz,false,close);
  visit(ex,ez,NEAR,dx,dz,true,close);
  if (over<near) visit(ex,ez,Math.sqrt(near*near-over*over),dx,dz,true,
    (key,tx,tz)=>record(key,tx,tz,6),true);
}

// Only a moving window of the prediction may pin tiles in the live world.
// Keep the touchdown in the queue even if a very long flight fills that window.
export function flightWindow(tiles,time,warp,latency,landing,aim) {
  const ahead=Math.max(12,latency*2+6),list=[],touch=[];
  for (const tile of tiles.values()) {
    if (tile.until<time) continue;
    const eta=(aim?2:0)+Math.max(0,(tile.at-time)/warp);
    const land=landing && Math.abs(tile.x-landing.x)<=TILE && Math.abs(tile.z-landing.z)<=TILE;
    if (eta>ahead && !land) continue;
    (land?touch:list).push({...tile,eta});
  }
  if (list.length>96) {
    list.sort((a,b)=>a.eta-b.eta);
    list.length=96;
  }
  return list.concat(touch).sort((a,b)=>a.eta-b.eta);
}

export function pointAtTime(path,time) {
  let lo=0,hi=path.length-1;
  while (lo<hi) {
    const mid=(lo+hi)>>>1;
    if (path[mid][0]<time) lo=mid+1;else hi=mid;
  }
  return path[lo];
}
