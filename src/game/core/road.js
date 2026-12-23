// Where a stranded car is put back. Pure: the lanes, the ground and the water are asked, nothing is moved.

/** Metres of road that follow on from a lane, up to `enough`: a scrap of pavement by itself leads nowhere. */
function onward(lane,enough) {
  const seen=new Set([lane]),open=[lane];
  let sum=0;
  while (open.length && sum<enough) {
    const l=open.pop();
    sum+=l.length;
    for (const n of l.nextLanes ?? []) if (!seen.has(n)) {seen.add(n);open.push(n);}
  }
  return sum;
}
const deep=(water,x,z,y)=>{const w=water?.(x,z);return Boolean(w && w.y>y+.25);};

/**
 * The road spot for a car stranded at (x,z), however far it is: {x,y,z,yaw} or null when no lane is known at all.
 * Roads that lead somewhere come first, then any; never a point under water.
 */
export function roadFrom(index,x,z,{water=null,reach=[60,200,600,1800],enough=300}={}) {
  const wet=new Set();
  for (const far of [enough,0]) for (const r of reach) for (let k=0;k<12;k++) {
    const n=index.nearest(x,z,r,l=>!l.isLink && !wet.has(l) && (!far || onward(l,far)>=far));
    if (!n) break;
    if (deep(water,n.x,n.z,n.y)) {wet.add(n.lane);continue;}
    return {x:n.x,y:n.y,z:n.z,yaw:Math.atan2(n.dx,n.dz)};
  }
  return null;
}

/** With no road known: the nearest dry, level ground about (x,z), or null. */
export function dryFrom(world,x,z,{reach=1200}={}) {
  for (let r=6;r<=reach;r*=1.3) for (let k=0;k<16;k++) {
    const a=k/16*Math.PI*2,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r,g=world.groundAt(px,pz);
    if (!g || g.surface==='water' || g.surface==='building' || g.ny!==undefined && g.ny<.94 || deep(world.waterAt?.bind(world),px,pz,g.y)) continue;
    if (world.colliders?.(px,pz,2.5)?.some(c=>!c.gone && c.y1>g.y+.4 && c.y0<g.y+1.6)) continue;
    return {x:px,y:g.y,z:pz,yaw:a};
  }
  return null;
}
