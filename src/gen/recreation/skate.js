import {areaOf,cut,depthInside,grow,makeFrame,shapes} from './geometry.js';
import {corridor,intersect,polygonRegion} from '../ground/clip.js';
import {project,lengthOf} from '../../core/line.js';
import {plazaMesh} from './plaza.js';
import {reliefMesh} from '../streetscape/relief.js';

export function withBowls(r,bowls) {
  if (!bowls.length) return r;
  const deck=r.regions[0],remaining=cut(deck,...bowls);
  r.regions=[...remaining.map(q=>({...deck,...q})),...bowls.map(q=>({kind:'bowl',outer:q.outer,holes:[],finish:q.fill}))];
  r.pieces=r.pieces.filter(p=>bowls.every(q=>depthInside(p.x,p.z,q)<-Math.hypot(...(p.box ?? [1,1]))));
  r.bowls=bowls;
  return r;
}
export function withPump(r,pump) {
  if (!r || !pump) return r;
  const surface=r.regions[0],loops=shapes(intersect(corridor(pump.points,pump.width*.5,{cap:'round'}),polygonRegion([surface])));
  if (!loops.length) return r;
  r.regions=cut(surface,...loops).map(q=>({...surface,...q}));
  r.pump={...pump,loops};
  for (const q of loops) r.regions.push({...q,kind:'pump',finish:pump.fill});
  return r;
}

export function ridingMeshes(recipe,tile) {
  const out=[],available=(kind,fill)=>tile.regions?.flats?.find(g=>g.kind===kind && g.finish===fill)?.region ?? (tile.regions?[]:null);
  for (const bowl of recipe.bowls ?? []) {
    const offset=(x,z)=>{
      const d=Math.max(0,depthInside(x,z,bowl)),t=Math.min(1,d/bowl.transition);
      return -bowl.depth*Math.sqrt(1-(1-t)**2);
    };
    const clip=available('bowl',bowl.fill),cell=Math.max(.7,Math.sqrt(areaOf(bowl)/150));
    out.push(reliefMesh(tile,bowl,bowl.fill,offset,cell,clip));
    if (bowl.coping) {
      const core=grow(bowl,-.16),coping=cut(bowl,...core);
      for (const edge of coping) out.push(reliefMesh(tile,edge,'cooldeck',(x,z)=>offset(x,z)+.028,cell,clip));
    }
  }
  for (const o of recipe.plaza ?? []) out.push(plazaMesh(tile,o,available('flat',recipe.plazaFinish)));
  for (const q of recipe.pieces ?? []) if (q.rideQuarter) {
    const f=makeFrame(q.x,q.z,Math.cos(q.yaw),-Math.sin(q.yaw));
    const shape={outer:f.rect(-1.8,-.9,1.8,1.82),holes:[]},level=tile.height(q.x,q.z);
    // Sample the same arc as sport.skateQuarter. The collision surface sits underneath its sheet.
    const offset=(x,z)=>{
      const v=f.local(x,z)[1],s=Math.max(0,Math.min(Math.sin(1.2),(1.82-v)/1.95));
      return level+(v<0?1.22:1.95*(1-Math.sqrt(1-s*s)))-.045-tile.height(x,z);
    };
    out.push(reliefMesh(tile,shape,recipe.plazaFinish,offset,.24,available('flat',recipe.plazaFinish)));
  }
  const p=recipe.pump;
  if (p) {
    const length=lengthOf(p.points),waves=Math.max(3,Math.round(length/p.pitch)),offset=(x,z)=>{
      const q=project(p.points,x,z),u=Math.min(1,q.distance/(p.width*.5)),delta=.8,p1=project(p.points,q.x+q.dx*delta,q.z+q.dz*delta),p0=project(p.points,q.x-q.dx*delta,q.z-q.dz*delta);
      const turn=p0.dx*p1.dz-p0.dz*p1.dx,berm=Math.max(0,Math.min(1,-turn*q.side*4));
      return .02+(1-u*u)*p.height*(.5-.5*Math.cos(q.s/length*waves*2*Math.PI))+berm*u*p.height*1.6;
    };
    for (const loop of p.loops) out.push(reliefMesh(tile,loop,p.fill,offset,Math.min(p.pitch/5.8,Math.max(.6,p.width/2.8)),available('pump',p.fill)));
  }
  return out.filter(Boolean);
}
