import {clamp} from '../core/math.js';
import {flowOf} from '../traffic/demand.js';

const reach=110;

// Listen to the strongest nearby corridor, not every individual lane.
// Use the traffic model's time profile, measured counts and road class.
export function roadSound(world,eye,hour) {
  const tiles=[],road={level:0,x:0,z:0};
  for (const x of [eye.x-reach,eye.x+reach]) for (const z of [eye.z-reach,eye.z+reach]) {
    const tile=world.tileAt?.(x,z);
    if (!tile || tiles.includes(tile)) continue;
    tiles.push(tile);
    const lanes=tile.meta?.lanes ?? [];
    let budget=1200;
    for (let i=0;i<lanes.length && i<600 && budget>0;i++) {
      const lane=lanes[i];
      if (lane.from || lane.index || lane.minor || !(lane.rank>=5)) continue;
      const p=lane.points;
      let best=reach*reach,bx=0,bz=0;
      for (let j=1;j<p.length && budget>0;j++,budget--) {
        const a=p[j-1],b=p[j],dx=b[0]-a[0],dz=b[2]-a[2];
        const t=clamp(((eye.x-a[0])*dx+(eye.z-a[2])*dz)/(dx*dx+dz*dz || 1),0,1);
        const u=a[0]+t*dx-eye.x,v=a[2]+t*dz-eye.z,d2=u*u+v*v;
        if (d2<best) {best=d2;bx=u;bz=v;}
      }
      if (best>=reach*reach) continue;
      const flow=flowOf(lane,hour)*(lane.count ?? 1);
      const level=Math.min(1,Math.sqrt(flow/900))*(1-Math.sqrt(best)/reach);
      if (level>road.level) {road.level=level;road.x=bx;road.z=bz;}
    }
  }
  return road;
}

// A wall across the line of sight or several crowns along it take the edge
// off distant tyres. Keep the test local even for a far motorway.
export function screening(near,eye,dx,dz) {
  const d2=dx*dx+dz*dz;
  if (d2<25) return 0;
  let woods=0,edges=0;
  for (const c of near) {
    if (c.kind==='tree') {
      const x=c.x-eye.x,z=c.z-eye.z,t=(x*dx+z*dz)/d2;
      if (t>0 && t<1 && c.y1>eye.y && (x-t*dx)**2+(z-t*dz)**2<10) woods++;
    } else if (c.kind==='building' && c.ring && c.y0<=eye.y && c.y1>eye.y) {
      const r=c.ring;
      for (let i=0,j=r.length-1;i<r.length && edges<500;j=i++,edges++) {
        const x=r[j][0]-eye.x,z=r[j][1]-eye.z,u=r[i][0]-r[j][0],v=r[i][1]-r[j][1];
        const det=dx*v-dz*u;
        if (!det) continue;
        const t=(x*v-z*u)/det,s=(x*dz-z*dx)/det;
        if (t>0 && t<1 && s>=0 && s<=1) return 1;
      }
    }
  }
  return Math.min(.55,woods*.11);
}
