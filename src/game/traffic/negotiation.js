import {aheadAt} from './path.js';
import {lateral} from './driver.js';

const p={};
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
