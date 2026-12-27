// Vans on their rounds: from house to house along a street by day, a stop at the kerb with the hazards on for each, and on again.
// The stop is a temporary line for the driver (driver.js), as a bus's is. Pure.

/** How many of the vehicles on a street of houses are out delivering at an hour (weekdays more than Sundays). */
export const roundShare=(h,weekend=false)=>(h<8.5 || h>=20?0:h<18?.045:.02)*(weekend?.4:1);
/** Garbage trucks, one street after another on weekdays from early morning on: a street sees one on one or two days of the week, but then for a good while. */
export const binShare=(h,weekend=false)=>weekend || h<6.5 || h>=15.5?0:h<13?.004:.002;
export const onRound=lane=>!lane.isLink && !lane.minor && !lane.freeway && !lane.right && lane.speed<=14 && /^(residential|living_street|unclassified|tertiary)$/.test(lane.cls);

/** School buses: how many of the vehicles on such a street, on weekdays before school and after it. */
export const schoolShare=(h,weekend=false)=>weekend?0:h>=6.6 && h<8.6 || h>=14.3 && h<16.4?.018:0;
/** Metres a driver has before a school bus that stands with its red lamps on and comes the other way, or Infinity: both ways stop for it. */
export function halted(car,buses) {
  let gap=Infinity;
  for (const b of buses) {
    if (b===car || !(b.stop?.dwell>0) || Math.abs(b.y-car.y)>3 || Math.cos(b.yaw-car.yaw)>-.8) continue;
    const s=Math.sin(b.yaw),c=Math.cos(b.yaw),dx=car.x-b.x,dz=car.z-b.z,ahead=dx*s+dz*c,side=dx*c-dz*s;
    // From where it sees the bus until it is beside it; a street with a median is another street.
    if (side<1 || side>9 || ahead<b.spec.front+car.spec.front+1 || ahead>70) continue;
    gap=Math.min(gap,ahead-b.spec.front-car.spec.front-5);
  }
  return gap>-6?Math.max(.05,gap):Infinity;
}

export function houseStop(car,index,dt,random) {
  const stop=car.stop,lane=car.lane;
  if (stop) {
    if (stop.lane!==lane) {car.stop=null;return;}
    stop.gap=stop.s-car.s;
    if (stop.gap<.65 && car.v<.18) {
      stop.dwell+=dt;
      if (stop.dwell>=stop.hold) {car.stop=null;car.round=lane;car.scanAt=car.s+(car.bins?15:car.school?110:random()<.35?16:26)+random()*(car.bins?14:car.school?120:34);car.stopsServed=(car.stopsServed ?? 0)+1;}
    }
    return;
  }
  const school=car.school;
  if (!onRound(lane) || (car.stopsServed ?? 0)>(car.bins?40:14)) return;
  if (car.round!==lane) {car.round=lane;car.scanAt=car.s+14+random()*30;}
  // Not at a corner, and not so late that it would have to brake hard.
  const s=Math.max(car.scanAt,car.s+car.v*car.v/3+2);
  if (s>car.s+40 || s>(lane.stopAt || lane.length)-22 || s<car.len+12) return;
  car.stop={lane,s,gap:s-car.s,dwell:0,hold:school?9+random()*9:car.bins?8+random()*9:11+random()*17,house:true,school};
}
