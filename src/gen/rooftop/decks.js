import {area} from '../buildings/poly.js';
import {schoolGym} from '../buildings/civic.js';
import {rng} from '../../core/rng.js';
import {gradeAlong,houseFloor} from '../buildings/site.js';
import {isSlab} from '../buildings/plan.js';
import {settle} from '../buildings/house.js';
import {envelope} from '../buildings/roof.js';
import {apartmentSolids} from '../buildings/apartment.js';
import {ringEdges} from '../buildings/flat.js';
import {groundAtFront} from '../buildings/retail.js';
import {baseGround,penthouse} from '../buildings/highrise.js';
import {roofLevels,wallTop,measuredPitch,tintedPitch} from '../buildings/massroof.js';
import {partFloor} from '../buildings/parts.js';
import {raise,settleParts,openDeck} from '../buildings/parts-walls.js';
import {fits,rectangle} from './geometry.js';

// Return the exposed surfaces in world metres. House planes use the same
// settled solid envelope as emitShell, including hips, dormers and buried wings.
export function decksOf(p,tile) {
  const f=p.reg.frame,ring=p.reg.ring,holes=p.b.holes ?? [];
  const deck=(y,outer=ring,voids=holes)=>({outer,holes:voids,y,slope:0,angle:f.angle});
  if (p.parts) {
    const {floor}=partFloor(p,tile),list=settleParts(raise(p.parts.solids));
    return list.flatMap((s,i)=>{
      if (s.top.kind!=='flat' || s.finial || s.steps || s.column || s.seating) return [];
      const rim=s.area>30 && s.span>3.5?Math.min(p.parts.style==='tower' && s.y1-s.y0>20?1.1:.7,(s.y1-s.foot)*.2):0;
      return openDeck(list,i).map(q=>deck(floor+s.y1-rim,q.outer,q.holes));
    });
  }
  if (p.design) {
    const {design,floor}=settle(p,houseFloor(tile,ring,p.door,isSlab(tile.region))),m=design.solids[0];
    const [u0,v0,u1,v1]=m.rect,along=m.axis==='u';
    // Chimney shafts lie in the middle 40% of the main ridge, slightly on its +v/+u side.
    const stack=along?rectangle((u0+u1)/2,(v0+v1)/2+.7,(u1-u0)*.4+.85,1.55):rectangle((u0+u1)/2+.7,(v0+v1)/2,1.55,(v1-v0)*.4+.85);
    return envelope(design.solids).flatMap(q=>{
      const s=design.solids[q.solid];if (!s.walls || s.decor || s.dormer || s.porch || s.brow) return [];
      const [a,b,k]=q.plane,[gx,gz]=f.dir(a,b),slope=Math.hypot(a,b);
      return [{outer:q.poly.map(v=>f.world(...v)),holes:q.solid===0?[...holes,stack.map(v=>f.world(...v))]:holes,
        slope,angle:slope?Math.atan2(gx,-gz):f.angle,y:floor+k,cx:f.cx,cz:f.cz,gx,gz}];
    });
  }
  const tower=['tower','midrise','office','hotel'].includes(p.kind),g=tower?baseGround(p,tile,tile.buildingPlan):gradeAlong(tile,ring);
  const front=groundAtFront(tile,ringEdges(ring,p),g),raised=roofLevels(p)?.raised ?? [];
  let y;
  if (p.kind==='canopy' && !p.fuel) return [deck(g.hi+(p.f.area>60?3.1:2.6)+.32)];
  if (tower) {
    const floor=Math.max(front+.05,g.hi-1.5),min=p.b.minHeight || 0,top=Math.max(floor+min+2.6,p.b.part?floor+(p.massing.height ?? 12):wallTop({...p,massing:{...p.massing,seen:Boolean(p.f.seen)}},floor));
    y=top-(top-floor>30?1.2:.9);
    const plant=!raised.length && penthouse(p,top-floor);
    if (plant) return [deck(y,ring,[...holes,rectangle(plant.u,plant.v,plant.w,plant.d).map(q=>f.world(...q))]),deck(top+plant.rise,rectangle(plant.u,plant.v,plant.w,plant.d).map(q=>f.world(...q)),[])];
  } else if (p.kind==='apartment') {
    const {solids,eave}=apartmentSolids(p);if (solids) return [];
    y=Math.max(front+.16,g.hi-.9)+eave;
  } else if (p.kind==='warehouse') {
    const floor=Math.max(front+.08,g.hi-.8);
    if (measuredPitch(p,floor,{over:.15,least:3}) || p.finish.metal && !p.obs?.good && p.reg.orthogonal && p.reg.local.length<=8 && p.f.wid<38) return [];
    y=wallTop(p,floor)-.6;
  } else if (p.kind==='civic' || p.kind==='school') {
    const floor=Math.max(front+.12,g.hi-.8),top=wallTop(p,floor);
    if (measuredPitch(p,floor) || tintedPitch(p,top-floor)) return [];
    y=top-.7;
    if (p.kind==='school' && !p.obs?.good && Math.abs(area(ring))>1800) {
      const gym=schoolGym(p,rng((p.f.seed^0x9e3d)>>>0));
      if (gym) {const r=rectangle(gym.u,gym.v,gym.w,gym.d).map(q=>f.world(...q));return [deck(y,ring,[...holes,r]),deck(top+3.4,r,[])];}
    }
  } else if (['strip','bigbox','retail','pad','mainstreet'].includes(p.kind)) {
    const floor=front+.06;
    if (p.finish.form==='mansard' || p.kind!=='mainstreet' && measuredPitch(p,floor)) return [];
    y=wallTop(p,floor,3.6)-(p.kind==='bigbox'?1:.75);
  } else return [];
  const upper=p.b.part?[]:raised.filter(q=>p.obs.ground+q.y+.45>=y+1.4).map(q=>deck(p.obs.ground+q.y,rectangle(q.u,q.v,q.w,q.d).map(pt=>f.world(...pt)),[]));
  return [deck(y,ring,[...holes,...upper.map(q=>q.outer)]),...upper];
}
export const level=(deck,x,z)=>deck.y+(deck.gx ?? 0)*(x-(deck.cx ?? 0))+(deck.gz ?? 0)*(z-(deck.cz ?? 0));
export const onDeck=(p,d,margin=.8)=>fits(p.x,p.z,p.w,p.d,p.angle,d.outer,d.holes,margin);
