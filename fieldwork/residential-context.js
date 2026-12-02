import {overlaps} from './geography.js';
import {hasResidentialUse} from './building-facade.js';
import {spatialBins} from './spatial-bins.js';

const center=([w,n,e,s])=>[(w+e)*.5,(n+s)*.5];
const unclassified=building=>!building.kind || /^(building|yes)$/.test(building.kind);
const compact=building=>!building.part && !building.towerReplacement && (building.minHeight ?? 0)<.2 &&
  (building.height ?? 0)<=9 && (building.levels ?? 0)<=2 &&
  building.area>=68 && building.area<=500;

function closestPoint(x,z,[ax,az],[bx,bz]) {
  const dx=bx-ax,dz=bz-az;
  const fraction=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
  return [ax+dx*fraction,az+dz*fraction];
}

function frontEdge(building,road) {
  const ring=building.outer;
  const winding=Math.sign(ring.reduce((sum,[x,z],i)=>{
    const [nx,nz]=ring[(i+1)%ring.length];
    return sum+x*nz-z*nx;
  },0));
  let best=-1, nearest=Infinity;
  for (const [i,[x,z]] of ring.entries()) {
    const [nx,nz]=ring[(i+1)%ring.length];
    const dx=nx-x,dz=nz-z,length=Math.hypot(dx,dz);
    if (length<4) continue;
    const mx=(x+nx)*.5,mz=(z+nz)*.5;
    const [rx,rz]=closestPoint(mx,mz,road.a,road.b);
    const distance=Math.hypot(mx-rx,mz-rz);
    const facing=winding*(dz*(rx-mx)-dx*(rz-mz))/length;
    if (facing<distance*.5 || distance>nearest) continue;
    best=i;nearest=distance;
  }
  return best;
}

export function residentialContext(vectors,bounds) {
  const roads=spatialBins(bounds), homes=spatialBins(bounds), publicGround=spatialBins(bounds);
  const candidates=vectors.buildings.filter(b=>compact(b) && !b.holes.length && (unclassified(b) || hasResidentialUse(b)));
  for (const b of candidates) {
    const point=center(b.box);
    homes.add({building:b,point},[...point,...point],65);
  }
  for (const road of vectors.roads ?? []) {
    const residential=road.kind==='residential';
    if (road.bridge || !residential && !/^(primary|secondary|tertiary|trunk|motorway)$/.test(road.kind)) continue;
    const points=road.stations ?? road.points ?? [];
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      const box=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
      roads.add({a,b,residential},box,42);
    }
  }
  for (const surface of [...(vectors.parking ?? []),...(vectors.courts ?? [])]) publicGround.add(surface,surface.box,20);

  return building=>{
    if (!unclassified(building) || !compact(building) || building.holes.length || building.hasParts ||
        building.roofShape || building.outer.length>16) return null;
    const [x,z]=center(building.box);
    if (publicGround.at(x,z).some(p=>overlaps(p.box,building.box,5))) return null;
    let homeRoad=null,homeDistance=34,otherDistance=Infinity;
    for (const road of roads.at(x,z)) {
      const [tx,tz]=closestPoint(x,z,road.a,road.b);
      const distance=Math.hypot(x-tx,z-tz);
      if (!road.residential) otherDistance=Math.min(otherDistance,distance);
      else if (distance<homeDistance) {homeDistance=distance;homeRoad=road;}
    }
    if (!homeRoad || otherDistance+7<homeDistance) return null;
    const neighbours=homes.at(x,z).filter(({building:near,point:[nx,nz]})=>
      near!==building && near.area>=building.area*.28 && near.area<=building.area*2.5 &&
      Math.hypot(nx-x,nz-z)<=65);
    if (neighbours.length<2) return null;
    return {frontEdge:frontEdge(building,homeRoad)};
  };
}
