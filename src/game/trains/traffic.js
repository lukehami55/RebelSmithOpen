import {following} from '../traffic/path.js';

// Use the painted stop line in world coordinates. A short crossing edge may
// have its stop line on the preceding piece, across a tile boundary.
export function bindStops(index,crossings) {
  const bound=new Set();
  for (const crossing of crossings) for (const line of crossing.lines) {
    for (const lane of index.nearby(line.x,line.z,line.width+30)) {
      if (lane.level || lane.freeway) continue;
      for (let i=1;i<lane.points.length;i++) {
        const a=lane.points[i-1],b=lane.points[i],l=lane.cum[i]-lane.cum[i-1];
        const along=(b[0]-a[0])*line.dx+(b[2]-a[2])*line.dz;
        if (l<.01 || along<.75*l) continue;
        const t=((line.x-a[0])*line.dx+(line.z-a[2])*line.dz)/along;
        if (t<0 || t>1) continue;
        const x=a[0]+(b[0]-a[0])*t-line.x,z=a[2]+(b[2]-a[2])*t-line.z;
        if (Math.abs(x*line.dz-z*line.dx)>line.width || Math.abs(a[1]+(b[1]-a[1])*t-line.y)>3) continue;
        const stop=lane.cum[i-1]+l*t;
        (lane.railStops??=[]).push({stop,clear:stop+line.span,crossing});
        bound.add(lane);
        break;
      }
    }
  }
  return ()=>{for (const lane of bound) delete lane.railStops;};
}

// Bumper station, including any intervening links. A committed driver clears
// the tracks. Keep a whole rig's worth of room beyond the last rail in a queue.
export function railStop(car,lead) {
  let lane=car.lane,d=-car.s,best=Infinity;
  for (let k=0;lane && k<12 && d<145;k++) {
    if (lane.railStops) for (const q of lane.railStops) {
      const gap=d+q.stop;
      if (gap<0 || gap>=best) continue;
      const queue=lead.v<1.5 && lead.gap<d+q.clear+car.len+2;
      if (queue || q.crossing.closed && !(q.crossing.warning && car.v**2>8*gap)) best=gap;
    }
    d+=lane.length-(lane.entry ?? 0);
    lane=k===0?car.next:following(car,lane);
  }
  return best;
}
