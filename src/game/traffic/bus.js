import {following} from './path.js';

const center={},point={};
// Search in short sections of the committed route, including the other
// side of a tile boundary. Only a rightmost lane can serve a boarding pad.
function findStop(car,index,world) {
  let lane=car.lane,start=car.s,d=0;
  for (let k=0;lane && k<8 && d<110;k++) {
    const end=Math.min(lane.length,start+110-d);
    if (!lane.isLink && !lane.right && !lane.freeway && !lane.temp) {
      for (let a=start;a<end;a+=32) {
        const b=Math.min(a+32,end),mid=(a+b)/2;
        index.at(lane,mid,center);
        let best=null;
        for (const c of world.colliders(center.x,center.z,(b-a)/2+8) ?? []) {
          if (c.kind!=='sign.bus' || c.gone || car.served && Math.hypot(c.x-car.served.x,c.z-car.served.z)<1 && Math.abs(c.y0-car.served.y0)<2) continue;
          const s=index.project(lane,c.x,c.z,mid);
          if (s<a || s>b || s<car.len+1 || s>lane.length-2 || best && best.s<=s) continue;
          index.at(lane,s,point);
          const side=(c.z-point.z)*point.dx-(c.x-point.x)*point.dz;
          if (side<car.width/2 || side>7 || Math.abs(point.y-c.y0)>2) continue;
          const gap=d+s-start;
          if (gap>car.v*car.v/5+.5) best={lane,s,sign:c,gap,dwell:0};
        }
        if (best) return best;
      }
    }
    d+=lane.length-start;
    start=lane.entry ?? 0;
    lane=k===0?car.next:following(car,lane);
  }
  return null;
}

// A stop is a temporary line for the driver, so queuing, lights and
// obstacles can still hold the bus short of it. Count only time at the pad.
export function serviceStop(car,index,world,dt,board) {
  if (car.scannedLane!==car.lane || car.scanVersion!==index.rebuilt || car.s>=car.scanAt) {
    car.scannedLane=car.lane;car.scanVersion=index.rebuilt;car.scanAt=car.s+22;
    if (!car.stop) car.stop=findStop(car,index,world);
  }
  const stop=car.stop;
  if (!stop) return;
  if (index.byId.get(stop.lane.id)!==stop.lane || stop.sign.gone) {
    // Keep the doors open through a tile refresh. A boarding call must
    // never run twice, or strand the last customer still walking to it.
    if (stop.dwell && stop.lane.id===car.lane.id) {stop.lane=car.lane;stop.s=car.s;}
    else {car.stop=null;car.scanAt=0;return;}
  }
  if (stop.lane!==car.lane) {
    let d=car.lane.length-car.s-(car.lane.entry ?? 0),l=car.next;
    for (let i=0;l && i<8;i++) {
      if (l===stop.lane) {stop.gap=d+stop.s;return;}
      d+=l.length-(l.entry ?? 0);l=following(car,l);
    }
    car.stop=null;car.scanAt=0;
    return;
  }
  stop.gap=stop.s-car.s;
  if (stop.gap<.65 && car.v<.18) {
    if (!stop.dwell) {
      index.at(stop.lane,car.s-1.4,point);
      const side=car.width/2+.25;
      const count=board?.({sign:stop.sign,x:point.x-point.dz*side,y:point.y,z:point.z+point.dx*side,max:8}) || 0;
      stop.boarded=Math.max(0,Math.min(8,Math.floor(count)));
      stop.hold=stop.boarded?5+1.4*(stop.boarded-1):3;
    }
    stop.dwell+=dt;
    if (stop.dwell>=stop.hold) {
      car.served=stop.sign;car.stop=null;car.scanAt=car.s;
      car.stopsServed=(car.stopsServed ?? 0)+1;
      car.boarded=(car.boarded ?? 0)+stop.boarded;
    }
  }
}
