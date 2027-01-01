import {join} from '../recreation/geometry.js';
import {STOREY} from '../buildings/houseplan.js';
import {area,centroid,inside} from '../buildings/poly.js';
import {schoolGym} from '../buildings/civic.js';
import {rng} from '../../core/rng.js';
import {gradeAlong,houseFloor} from '../buildings/site.js';
import {isSlab} from '../buildings/plan.js';
import {settle} from '../buildings/house.js';
import {coverHeight} from '../buildings/covers.js';
import {envelope} from '../buildings/roof.js';
import {apartmentSolids} from '../buildings/apartment.js';
import {roofSpots,ringEdges} from '../buildings/flat.js';
import {groundAtFront,hallFloor} from '../buildings/retail.js';
import {baseGround,penthouse} from '../buildings/highrise.js';
import {mainstreetMass} from '../buildings/mainstreet.js';
import {stationShell,tradeStands,tradeTop} from '../buildings/trades.js';
import {blockPitch,roofLevels,wallTop,measuredPitch,tintedPitch} from '../buildings/massroof.js';
import {partFloor} from '../buildings/parts.js';
import {deckRim,raise,settleParts,openDeck} from '../buildings/parts-walls.js';
import {fits,rectangle} from './geometry.js';

// Return the exposed surfaces in world metres. House planes use the same
// settled solid envelope as emitShell, including hips, dormers and buried wings.
export function decksOf(p,tile) {
  if (p.exposedDecks) return p.exposedDecks;
  const f=p.reg.frame,ring=p.reg.ring,holes=p.b.holes ?? [];
  const deck=(y,outer=ring,voids=holes)=>({outer,holes:voids,y,slope:0,angle:f.angle});
  if (p.parts) {
    const {floor,parts}=partFloor(p,tile),list=settleParts(raise(parts.solids));
    return list.flatMap((s,i)=>{
      if (s.top.kind!=='flat' || s.finial || s.steps || s.column || s.seating) return [];
      const rim=deckRim(s,p.parts.style);
      return openDeck(list,i).map(q=>({...deck(floor+s.y1-rim,q.outer,q.holes),
        plantRoom:s.roofMat==='glass' || /penthouse|plant_room/.test(s.kind)}));
    });
  }
  // A bell tower ends in a belfry, whatever its plan says of a hall.
  if (p.campus?.use==='bell') return [];
  if (p.design) {
    const {design,floor}=settle(p,houseFloor(tile,ring,p.door,isSlab(tile.region),p.raise)),m=design.solids[0];
    const [u0,v0,u1,v1]=m.rect,along=m.axis==='u';
    // Chimney shafts lie in the middle 40% of the main ridge, slightly on its +v/+u side.
    const stack=along?rectangle((u0+u1)/2,(v0+v1)/2+.7,(u1-u0)*.4+.85,1.55):rectangle((u0+u1)/2+.7,(v0+v1)/2,1.55,(v1-v0)*.4+.85);
    return surfacePlanes(design.solids,floor,stack);
  }
  // Flush modules need the actual wing planes. Other fixtures still
  // require a flat deck, so avoid polygon clipping on those buildings.
  function surfacePlanes(solids,floor,stack=null) {
    if (!stack && !p.roofObjects?.some(q=>q.type==='solar' && !q.block)) return [];
    const planes=new Map();
    for (const q of envelope(solids)) {
      const s=solids[q.solid];if (!s.walls || s.decor || s.dormer || s.porch || s.brow) continue;
      const key=[q.solid,...q.plane].join(',');
      if (!planes.has(key)) planes.set(key,{plane:q.plane,solid:q.solid,patches:[]});
      planes.get(key).patches.push({outer:q.poly,holes:[]});
    }
    return [...planes.values()].flatMap(q=>{
      const [a,b,k]=q.plane,[gx,gz]=f.dir(a,b),slope=Math.hypot(a,b);
      const toWorld=r=>r.map(v=>f.world(...v)),voids=stack && q.solid===0?[...holes,toWorld(stack)]:holes;
      const faces=q.patches.length===1?q.patches:join(q.patches);
      return faces.map(face=>({outer:toWorld(face.outer),holes:[...voids,...face.holes.map(toWorld)],
        slope,angle:slope?Math.atan2(gx,-gz):f.angle,y:floor+k,cx:f.cx,cz:f.cz,gx,gz}));
    });
  }
  if (p.flat && p.kind==='house') {
    const {floor}=houseFloor(tile,ring,p.door,isSlab(tile.region),p.raise);
    const n=Math.max(1,Math.round(p.massing.storeys)),measured=p.obs?.good?p.obs.eave-p.lift:0;
    const storey=p.obs?.good && p.obs.flat?Math.max(2.5,(measured-.05)/n):STOREY;
    return [deck(floor+(measured>2.6?measured+.3:n*storey+.35)-.5)];
  }
  const tower=['tower','midrise','office','hotel'].includes(p.kind),g=tower?baseGround(p,tile,tile.buildingPlan):gradeAlong(tile,ring);
  if (p.kind==='parking') {
    const seen=p.obs?.good?p.obs.ground+p.f.height-g.mean:0;
    const y=g.mean+(seen>2.5?seen:Math.max(1,p.massing.storeys)*3.2);
    const voids=roofSpots(ring,f,rng((p.f.seed^0x9e3d)>>>0),{count:2,margin:4}).map(q=>rectangle(q.u,q.v,5,4).map(a=>f.world(...a)));
    for (const other of tile.buildingPlan?.buildings ?? []) if (other.id!==p.id && other.b.box[0]<p.b.box[2] && other.b.box[2]>p.b.box[0] && other.b.box[1]<p.b.box[3] && other.b.box[3]>p.b.box[1] && other.f.height>p.f.height+1) voids.push(other.reg.ring);
    return [deck(y,ring,[...holes,...voids])];
  }
  const edges=ringEdges(ring,p),front=groundAtFront(tile,edges,g),raised=roofLevels(p)?.raised ?? [];
  const over=y=>raised.filter(q=>p.obs.ground+q.y+.45>=y+1.4).map(q=>({...deck(p.obs.ground+q.y,rectangle(q.u,q.v,q.w,q.d).map(pt=>f.world(...pt)),[]),plantRoom:true}));
  let y;
  // The low kits of a trade have a height of their own and one deck: what the survey saw above it is not built, and nothing stands there.
  if (p.trade && tradeStands(p,edges)) {
    if (p.trade!=='fire') return [deck(tradeTop(p,front+.06)-(p.trade==='motel'?.6:.7))];
    const {pitch,top}=stationShell(p,front+.06);
    return pitch?surfacePlanes(pitch.solids,front+.06):[deck(top-.7)];
  }
  if (p.kind==='canopy' && !p.fuel) return [deck(g.hi+coverHeight(p)+.32)];
  if (tower) {
    const floor=Math.max(front+.05,g.hi-1.5),min=p.b.minHeight || 0,top=Math.max(floor+min+2.6,p.b.part?floor+(p.massing.height ?? 12):wallTop({...p,massing:{...p.massing,seen:Boolean(p.f.seen)}},floor));
    const pitch=blockPitch(p,floor);
    if (pitch) return surfacePlanes(pitch.solids,floor);
    y=top-(top-floor>30?1.2:.9);
    const plant=!raised.length && penthouse(p,top-floor);
    if (plant?.tank) return [deck(y,ring,[...holes,rectangle(plant.u,plant.v,plant.w,plant.d).map(q=>f.world(...q))])];
    if (plant) return [deck(y,ring,[...holes,rectangle(plant.u,plant.v,plant.w,plant.d).map(q=>f.world(...q))]),{...deck(top+plant.rise,rectangle(plant.u,plant.v,plant.w,plant.d).map(q=>f.world(...q)),[]),plantRoom:true}];
  } else if (p.kind==='apartment') {
    const floor=Math.max(front+.16,g.hi-.9),{solids,eave}=apartmentSolids(p);
    if (solids) return surfacePlanes(solids,floor);
    y=floor+eave;
  } else if (p.kind==='warehouse') {
    const floor=hallFloor(p,tile,edges,g);
    const pitch=!holes.length && measuredPitch(p,floor,{over:.15,least:3});
    if (pitch) return surfacePlanes(pitch.solids,floor);
    if (!holes.length && p.finish.metal && !p.f.courts && !p.obs?.good && p.reg.orthogonal && p.reg.local.length<=8 && p.f.wid<38) return [];
    y=wallTop(p,floor)-.6;
  } else if (p.kind==='civic' || p.kind==='school') {
    const floor=hallFloor(p,tile,edges,g),top=wallTop(p,floor);
    const pitch=measuredPitch(p,floor) ?? tintedPitch(p,top-floor);
    if (pitch) return surfacePlanes(pitch.solids,floor);
    y=top-.7;
    if (p.kind==='school' && !p.obs?.good && Math.abs(area(ring))>1800) {
      const gym=schoolGym(p,rng((p.f.seed^0x9e3d)>>>0));
      if (gym) {const r=rectangle(gym.u,gym.v,gym.w,gym.d).map(q=>f.world(...q));return [deck(y,ring,[...holes,r]),{...deck(top+3.4,r,[]),plantRoom:true}];}
    }
  } else if (['strip','bigbox','retail','pad','mainstreet'].includes(p.kind)) {
    const floor=front+.06;
    if (p.finish.form==='mansard') return [];
    const pitch=p.kind!=='mainstreet' && measuredPitch(p,floor);
    if (pitch) return surfacePlanes(pitch.solids,floor);
    if (p.steps) return mainstreetMass(p,tile).parts.flatMap(q=>{
      const up=over(q.roofY).filter(d=>inside(...centroid(d.outer),q.ring));
      return [deck(q.roofY,q.ring,[...q.holes,...up.map(d=>d.outer)]),...up];
    });
    y=p.kind==='mainstreet'?mainstreetMass(p,tile).parts[0].roofY:wallTop(p,floor,3.6)-(p.kind==='bigbox'?1:.75);
  } else return [];
  const upper=p.b.part?[]:over(y);
  return [deck(y,ring,[...holes,...upper.map(q=>q.outer)]),...upper];
}
export const level=(deck,x,z)=>deck.y+(deck.gx ?? 0)*(x-(deck.cx ?? 0))+(deck.gz ?? 0)*(z-(deck.cz ?? 0));
export const onDeck=(p,d,margin=.8)=>fits(p.x,p.z,p.w,p.d,p.angle,d.outer,d.holes,margin);
