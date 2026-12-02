import {contains,insidePolygon} from './geography.js';
import {spatialBins} from './spatial-bins.js';

const throughRoad=/^(motorway|trunk|motorway_link|trunk_link|primary_link|secondary_link)$/;
const localRoad=/^(residential|living_street|unclassified|tertiary|minor)$/;

export function buildingFrontage(vectors,bounds) {
  const routes=spatialBins(bounds),obstacles=spatialBins(bounds);
  for (const road of vectors.roads ?? []) {
    if (road.bridge || road.paved===false || throughRoad.test(road.kind) || road.kind==='driveway') continue;
    const points=road.points ?? road.stations ?? [];
    for (let i=1;i<points.length;i++) {
      const [x,z]=points[i-1],[a,b]=points[i];
      const dx=a-x,dz=b-z,lengthSq=dx*dx+dz*dz;
      if (lengthSq<.1) continue;
      routes.add({x,z,dx,dz,lengthSq,half:(road.width ?? 4)*.5,walk:Boolean(road.walk),local:localRoad.test(road.kind)},
        [Math.min(x,a),Math.min(z,b),Math.max(x,a),Math.max(z,b)],35);
    }
  }
  for (const area of [...vectors.buildings,...(vectors.water ?? [])]) obstacles.add(area,area.box);
  const clear=(x,z)=>contains(bounds,x,z) && !obstacles.at(x,z)
    .some(area=>contains(area.box,x,z) && insidePolygon(x,z,area));

  return (building,family,winding,preferred=-1)=>{
    const {outer,box}=building;
    const [left,top,right,bottom]=box;
    const center=[(left+right)*.5,(top+bottom)*.5];
    let best=Infinity, edge=-1;
    for (let i=0;i<outer.length;i++) {
      const [x,z]=outer[i], [a,b]=outer[(i+1)%outer.length];
      const dx=a-x,dz=b-z,length=Math.hypot(dx,dz);
      if (length<(family==='house'?3.3:4.4)) continue;
      const mx=(x+a)*.5,mz=(z+b)*.5;
      const nx=winding*dz/length,nz=-winding*dx/length;
      if (!((mx-center[0])*nx+(mz-center[1])*nz>0) && i!==preferred && family==='house') continue;
      let clearLanding;
      for (const route of routes.at(mx,mz)) {
        if (family==='house' && !route.local && !route.walk) continue;
        const t=Math.min(1,Math.max(0,((mx-route.x)*route.dx+(mz-route.z)*route.dz)/route.lengthSq));
        const rx=route.x+route.dx*t-mx,rz=route.z+route.dz*t-mz;
        const distance=Math.hypot(rx,rz);
        if (distance-route.half<.92 || distance>35 || nx*rx+nz*rz<distance*.56) continue;
        const score=distance-(route.walk?3:0)-(i===preferred?6:0);
        if (score>=best) continue;
        clearLanding ??= [.24,.76,1.37].every(d=>[-.68,0,.68].every(side=>
          clear(mx+nx*d+dx/length*side,mz+nz*d+dz/length*side)));
        if (!clearLanding) break;
        if (![.3,.58,.84].every(f=>clear(mx+rx*f,mz+rz*f))) continue;
        best=score;edge=i;
      }
    }
    return edge;
  };
}
