import {aheadAt} from './path.js';
import {lateral} from './driver.js';

const p={};

// Check both the current footprint and a cut-in during the next 1.5 seconds.
// Project the player's oriented box onto each segment of the planned turn.
export function playerObstacle(car,body,index,reach) {
  const sin=Math.sin(body.yaw),cos=Math.cos(body.yaw);
  const offset=lateral(car)+(car.off || 0);
  for (let d=0;d<=reach;d+=2) {
    if (!aheadAt(car,d,index,p)) break;
    if (Math.abs(p.y-body.y)>2.5) continue;
    const parallel=Math.abs(sin*p.dx+cos*p.dz),cross=Math.abs(cos*p.dx-sin*p.dz);
    const margin=(car.width+body.width*parallel+body.length*cross)/2+.3;
    const depth=(body.length*parallel+body.width*cross)/2;
    const x=body.x-p.x,z=body.z-p.z,side=z*p.dx-x*p.dz-offset;
    const along=x*p.dx+z*p.dz,v=body.vx*p.dx+body.vz*p.dz;
    let t=0;
    if (Math.abs(side)>margin) {
      const across=body.vz*p.dx-body.vx*p.dz;
      if (side*across>=0) continue;
      t=(Math.abs(side)-margin)/Math.abs(across);
      if (t>1.5 || t>(d+depth)/Math.max(car.v,2)+.25) continue;
    }
    const centre=along+t*v;
    if (Math.abs(centre)>depth+1.05 || d+centre+depth<0) continue;
    return {gap:Math.max(.05,d+centre-depth),v:Math.max(0,v),what:body};
  }
  return null;
}
// Sweep the walking segment against each short piece of the *turning*
// vehicle path. A permitted person at the curb can be stationary. Their
// first few steps still count, even before velocity samples are available.
export function walkGap(car,person,index,reach) {
  const intent=person.crossing;
  const time=Math.min(3,Math.max(1.35,car.v/3));
  const length=intent?Math.min(5,intent.length):0;
  const dx=intent?intent.dx*length:(person.vx || 0)*time;
  const dz=intent?intent.dz*length:(person.vz || 0)*time;
  const radius=person.r || .32,margin=car.width*.5+radius+.5;
  const offset=lateral(car)+(car.off || 0);
  for (let d=0;d<=reach;d+=2) {
    if (!aheadAt(car,d,index,p)) break;
    if (Math.abs(p.y-person.y)>2.2) continue;
    const x=person.x-p.x,z=person.z-p.z;
    const along=x*p.dx+z*p.dz,side=z*p.dx-x*p.dz-offset;
    const forward=dx*p.dx+dz*p.dz,across=dz*p.dx-dx*p.dz;
    let enter=0,leave=1;
    if (Math.abs(across)<.001) {if (Math.abs(side)>margin) continue;}
    else {
      const at=-side/across,half=margin/Math.abs(across);
      enter=Math.max(0,at-half);leave=Math.min(1,at+half);
      if (enter>leave) continue;
    }
    const lo=along+Math.min(forward*enter,forward*leave),hi=along+Math.max(forward*enter,forward*leave);
    if (lo>1.1+radius || hi< -1.1-radius || d+hi< -radius) continue;
    return Math.max(.05,d+lo-radius);
  }
  return Infinity;
}
