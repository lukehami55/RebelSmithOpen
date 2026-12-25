// Where each lamp on a field mast is aimed. A mast lights the field it stands beside: its lamps are spread over that field, the
// near ones low and wide, the far ones up toward the far side, so the beams cross and the field is evenly lit (no lamp points at
// the sky or back at the stands). The light itself is drawn by render/season.js's light (seasons builder); this is only aim data.
import {rectFrame} from './geometry.js';
import {recreationPlan} from './index.js';

/** Lens positions on the masts, metres in the piece's frame (+z faces the field), and how wide each beam is. */
const LENSES={
  'sport.lightPole':{at:[17.2,18].flatMap(y=>[-1.4,-.47,.47,1.4].map(x=>[x,y,.37])),half:.22,k:1},
  'sport.courtLight':{at:[[0,7.055,1.25]],half:.55,k:.45},
  'range.flood':{at:[[-.55,19.98,1],[.55,19.98,1]],half:.3,k:1.2},
  'lamp.flood':{at:[[-1.6,15.8,.2],[-.8,15.8,.2],[0,15.8,.2],[.8,15.8,.2],[1.6,15.8,.2]],half:.25,k:.8},
};

/** One mast against the field frame it lights: {yaw, fixtures:[{x,y,z,tx,ty,tz,half,k}]}. sy scales the mast's height. */
export function aimMast(kind,x,z,ground,field,{sy=1,yaw=null,dy=0}={}) {
  const spec=LENSES[kind];
  if (!spec || !field) return null;
  const [pu,pv]=field.local(x,z),toward=yaw ?? Math.atan2(field.x-x,field.z-z),c=Math.cos(toward),s=Math.sin(toward);
  const n=spec.at.length,fixtures=[];
  spec.at.forEach(([lx,ly,lz],i)=>{
    const wx=x+lx*c+lz*s,wz=z-lx*s+lz*c,wy=ground+dy+ly*sy;
    // Spread along the field from the mast's own end toward its middle; rows reach from the near touchline to past the middle.
    const t=n>1?(i%4)/3:.5,row=n>4?Math.floor(i/4):0,rows=n>4?2:1;
    const u=Math.max(-field.hu*.9,Math.min(field.hu*.9,pu*.35+(t-.5)*field.hu*1.1));
    const v=-Math.sign(pv || 1)*field.hv*(rows>1?(row?.35:-.45):-.1);
    const [tx,tz]=field.at(u,v);
    fixtures.push({x:wx,y:wy,z:wz,tx,ty:ground,tz,half:spec.half,k:spec.k/n*8});
  });
  return {yaw:toward,fixtures};
}

/** The frame of what a recipe plays on: its regions, its fences, its outline. */
export function fieldOf(recipe) {
  const points=[...recipe.regions.flatMap(g=>g.outer),...(recipe.outline?.outer ?? []),...recipe.fences.flatMap(f=>f.posts.map(p=>[p[0],p[1]]))];
  return points.length>2?rectFrame(points):null;
}

/** Masts of a tile's recipes, for tile.meta.recreation.masts. own(x,z): this tile draws it. */
export function mastsOf(recipes,tile,own) {
  const out=[];
  for (const r of recipes) {
    const lights=r.pieces.filter(p=>LENSES[p.kind] && own(...(r.home ?? [p.x,p.z])));
    if (!lights.length) continue;
    const field=fieldOf(r);
    for (const p of lights) {
      const ground=tile.height(p.x,p.z),aim=aimMast(p.kind,p.x,p.z,ground,field,{sy:p.sy ?? 1,yaw:p.yaw,dy:p.dy ?? 0});
      if (aim) out.push({kind:p.kind,x:p.x,z:p.z,ground,yaw:p.yaw,high:ground+(p.dy ?? 0)+(p.kind==='sport.lightPole'?18*(p.sy ?? 1):p.kind==='range.flood'?20*(p.sy ?? 1):7.1*(p.sy ?? 1)),fixtures:aim.fixtures});
    }
  }
  return out;
}

/** For a mapped flood mast (props kit): the field it most likely lights and how to aim at it, or null. */
export function aimAt(tile,x,z,recipes=recreationPlan(tile).recipes) {
  let best=null,reach=70;
  for (const r of recipes) {
    if (!/field|diamond|court|rink|track/.test(r.kind)) continue;
    const f=fieldOf(r);
    if (!f) continue;
    const [u,v]=f.local(x,z),d=Math.hypot(Math.max(0,Math.abs(u)-f.hu),Math.max(0,Math.abs(v)-f.hv));
    if (d<reach) {reach=d;best=f;}
  }
  if (!best) return null;
  const ground=tile.height?.(x,z) ?? tile.rawHeight(x,z);
  return aimMast('lamp.flood',x,z,ground,best);
}
