// Plan: what closes a front yard toward the street: chain link, pickets, iron, a low wall or a clipped hedge. Most front yards are open;
// a street that closes them has the habit in common, and mostly of one kind.
import {hashPoint,rng,weighted} from '../../core/rng.js';
import {runFence} from '../recreation/fence.js';
import {ageOf} from '../homefront/odds.js';
import {frontLine} from '../homefront/frontline.js';

/** Share of homes with the front yard closed, by age as in homefront/odds.js, and with what. */
const CLOSED={
  northeast:[[.3,.17,.08,.04,.03],[['chain',4],['hedge',4],['picket',1.6],['iron',1.4],['wall',2]]],
  midwest:[[.12,.07,.02,.01,.01],[['chain',5],['hedge',2],['picket',1.4],['iron',1.2]]],
  plains:[[.12,.08,.03,.01,.01],[['chain',6],['picket',1],['hedge',1]]],
  south:[[.17,.12,.05,.02,.02],[['chain',6],['picket',1.6],['iron',1],['hedge',1.2],['wall',.8]]],
  texas:[[.26,.2,.06,.02,.02],[['chain',7],['iron',2],['picket',1]]],
  florida:[[.24,.16,.08,.02,.02],[['chain',6],['picket',1.4],['hedge',2],['wall',1]]],
  california:[[.3,.24,.09,.04,.04],[['chain',3],['iron',3],['picket',2],['hedge',2],['wall',2.4]]],
  desert:[[.36,.26,.12,.05,.04],[['chain',3],['wall',5],['iron',2]]],
  mountain:[[.18,.12,.04,.02,.02],[['chain',4],['picket',2],['iron',1],['hedge',1]]],
  northwest:[[.2,.12,.05,.03,.03],[['hedge',3],['picket',2],['chain',2],['wall',2]]],
};
const LIKE={southeast:'south',highdesert:'desert',hawaii:'florida',alaska:'plains'};
const HEIGHT={chain:1.1,picket:1.02,iron:1.12,block:.62};
const FAR=95;

/**
 * -> {runs:[{home:[x,z],run}], hedges:[{points,high,home}]} for the homes this tile builds. room(points) as for the lot-line fences: the
 * stretches with nothing on them, so drives and walks open it by themselves.
 */
export function planFrontFences(houses,tile,{room,year}) {
  const runs=[],hedges=[],[w,n,e,s]=tile.bounds,sides=[];
  if (!tile.surfaceAt) return {runs,hedges};
  for (const h of houses) {
    const f=h.frame;
    if (f.x<w || f.x>=e || f.z<n || f.z>=s || !h.door || h.shared || h.area>330) continue;
    const biome=tile.region.biome,[odds,kinds]=CLOSED[LIKE[biome] ?? biome] ?? CLOSED.midwest,built=year(h) ?? 1975,age=ageOf(built);
    const [a,b]=h.fix,street=salt=>hashPoint(Math.round(a/FAR),Math.round(b/FAR),salt)/4294967296,random=rng((h.seed^0x7f3d)>>>0);
    // Two thirds of the chance is the street's: a closed street has most of its yards closed.
    const habit=street(311),own=random(),share=odds[age]*(habit<.3?2.2:.49);
    if (own>share) continue;
    const kind=street(313)<.6?weighted(()=>street(317),kinds):weighted(random,kinds);
    const [x,z]=f.at(f.hu,0),front=frontLine(tile,{x,z,dirX:f.ux,dirZ:f.uz,half:f.hv,left:h.sides[-1].reach,right:h.sides[1].reach});
    if (!front) continue;
    // A yard above the walk is held by a wall of its own (gen/walls): no second one behind it.
    if (kind==='wall' && retained(tile,front.line)) continue;
    if (kind==='hedge') {hedges.push({points:front.line,high:random()<.65?.75+.35*random():1.15+.5*random(),home:[f.x,f.z]});continue;}
    const style=kind==='wall'?'block':kind,colour=kind==='chain'?'galv':kind==='picket'?'white':kind==='iron'?'black':random()<.6?'block':'stucco';
    const add=(points,free=room(points))=>{for (const [s0,s1] of free) {const part=cutLine(points,s0,s1),run=runFence({points:part,style,height:HEIGHT[style],colour});if (run) runs.push({home:[f.x,f.z],run});}};
    // Too much in the way (a tree, a pole, the drive) and it is no fence but a stub on the lawn.
    const [p0,p1]=front.line,long=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),free=room(front.line);
    if (free.reduce((t,[s0,s1])=>t+s1-s0,0)<Math.max(4,long*.5)) continue;
    add(front.line,free);
    // Back along both sides to the line of the front wall, unless next door has just built the same one.
    for (const k of [0,1]) {
      if (k?free.at(-1)[1]<long-.8:free[0][0]>.8) continue;
      const p=front.line[k],u=f.local(...p)[0]-f.hu,q=[p[0]-f.ux*u,p[1]-f.uz*u],mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];
      if (u<2 || sides.some(o=>Math.hypot(o[0]-mid[0],o[1]-mid[1])<2.4)) continue;
      sides.push(mid);add([p,q]);
    }
  }
  return {runs,hedges};
}
const retained=(tile,[a,b])=>{
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  return (tile.yardWalls ?? []).some(w=>w.line.some(q=>Math.hypot(q.x-x,q.z-z)<4.5));
};
function cutLine([a,b],s0,s1) {
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,at=s=>[a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l];
  return [at(s0),at(Math.min(s1,l))];
}
