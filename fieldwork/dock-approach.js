import {contains,surfaceHeight} from './geography.js';
import {deckCrossSections} from './dock-kit.js';
import {coveringWater,segmentIntersections} from './water-geometry.js';

const clearance=.15;
const maximumGrade=.12;

export function planDockApproach(feature,water,terrain,width) {
  if (!['dock','pier'].includes(feature.kind) || !feature.points || terrain.missing || !water.length ||
      !Number.isFinite(width) || width<=0) return null;
  const sections=deckCrossSections(feature.points,width);
  if (!sections) return null;
  const length=sections.at(-1).distance;
  if (length<4) return null;
  const outside=({point},next)=>{
    const x=point[0]-next.point[0],z=point[1]-next.point[1],d=Math.hypot(x,z);
    return [point[0]+.15*x/d,point[1]+.15*z/d];
  };
  if (sections.some(({left,right})=>!contains(terrain.bounds,...left) || !contains(terrain.bounds,...right))) return null;
  const at=(x,z)=>coveringWater(water,x,z);
  const first=at(...outside(sections[0],sections[1]));
  const last=at(...outside(sections.at(-1),sections.at(-2)));
  if (Boolean(first)===Boolean(last)) return null;
  const reverse=Boolean(first), {level}=first ?? last;
  const fromLand=distance=>reverse?length-distance:distance;
  const crossSection=distance=>{
    distance=Math.min(length,Math.max(0,distance));
    const i=sections.findIndex(section=>section.distance>=distance && section.distance>0);
    const a=sections[i-1],b=sections[i];
    const f=(distance-a.distance)/(b.distance-a.distance);
    return ['left','point','right'].map(key=>a[key].map((coordinate,j)=>coordinate+(b[key][j]-coordinate)*f));
  };
  const stations=[0,length];
  for (let i=1;i<sections.length;i++) {
    const a=sections[i-1],b=sections[i];
    for (const {p} of water) for (const ring of [p.outer,...p.holes]) for (let j=0;j<ring.length;j++) {
      for (const fraction of segmentIntersections(a.point,b.point,ring[j],ring[(j+1)%ring.length])) {
        stations.push(a.distance+(b.distance-a.distance)*fraction);
      }
    }
  }
  stations.sort((a,b)=>a-b);
  const crossings=[];
  let previous=first;
  for (let i=1;i<stations.length;i++) {
    if (stations[i]-stations[i-1]<.001) continue;
    const [,sample]=crossSection((stations[i]+stations[i-1])*.5);
    const wet=at(...sample);
    if (wet && Math.abs(wet.level-level)>.05) return null;
    if (Boolean(wet)!==Boolean(previous)) crossings.push(stations[i-1]);
    previous=wet;
  }
  if (Boolean(last)!==Boolean(previous)) crossings.push(length);
  if (crossings.length!==1) return null;
  const entry=crossSection(fromLand(0));
  const ground=(x,z)=>surfaceHeight(terrain,x,z);
  const entryHeights=entry.map(point=>ground(...point));
  const entryLevel=Math.max(...entryHeights)+.045;
  if (entryLevel-Math.min(...entryHeights)>.25) return null;
  const deckLevel=level+.38;
  const bank=fromLand(crossings[0]);
  const gradeEnd=Math.max(.8,bank+.6,Math.abs(deckLevel-entryLevel)/maximumGrade);
  if (gradeEnd>length-1.5) return null;
  const levelAt=distance=>entryLevel+(deckLevel-entryLevel)*Math.min(1,Math.max(0,fromLand(distance)/gradeEnd));
  const steps=Math.ceil(length);
  const checks=[...sections.map(section=>section.distance),fromLand(gradeEnd),
    ...Array.from({length:steps+1},(_,i)=>length*i/steps)];
  for (const distance of checks) {
    const y=levelAt(distance);
    for (const [x,z] of crossSection(distance)) {
      if (y<ground(x,z)+.025 || y<(at(x,z)?.level ?? -Infinity)+clearance) return null;
    }
  }
  const hingeDistance=fromLand(gradeEnd);
  function height(x,z) {
    let nearest=Infinity,station=0;
    for (let i=1;i<sections.length;i++) {
      const {point:[a,b],distance}=sections[i-1],{point:[u,v]}=sections[i];
      const dx=u-a,dz=v-b;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
      const error=(x-a-t*dx)**2+(z-b-t*dz)**2;
      if (error>=nearest) continue;
      nearest=error;station=distance+t*Math.hypot(dx,dz);
    }
    return levelAt(station);
  }
  return {hinge:hingeDistance/length,hingeDistance,levelAt,height};
}
