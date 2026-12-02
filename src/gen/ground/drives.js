// Private ways: garage drives and front walks.
import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {isMinor} from '../roads/network.js';
import * as clip from './clip.js';

const {union,corridor,fillet,circle}=clip;

/** Straight or gently bent strips from garages to the street. */
export function garageDrives(frontage,edges) {
  const out=[];
  for (const site of frontage ?? []) {
    const g=site.garage;
    if (!g) continue;
    let best=null;
    for (const edge of edges) {
      if (isMinor(edge) && edge.service!=='alley' && edge.service!=='driveway' && edge.cls!=='unknown') continue;
      if (edge.freeway || !overlaps(edge.box,[g.x-55,g.z-55,g.x+55,g.z+55])) continue;
      const hit=project(edge.points,g.x,g.z);
      const facing=((hit.x-g.x)*g.dirX+(hit.z-g.z)*g.dirZ)/(hit.distance || 1);
      const score=hit.distance-facing*9+(edge.cls==='residential'?0:6);
      if (hit.distance<50 && facing>.1 && (!best || score<best.score)) best={...hit,edge,score,facing};
    }
    if (!best) continue;
    const w=Math.max(2.7,g.width+.5),start=[g.x-g.dirX*.4,g.z-g.dirZ*.4];
    // Leave the door square, then meet the street square.
    const lead=Math.min(5.5,best.distance*.4),a=[g.x+g.dirX*lead,g.z+g.dirZ*lead];
    const end=project(best.edge.points,a[0],a[1]);
    const toward=[end.x-a[0],end.z-a[1]],l=Math.hypot(...toward) || 1;
    const points=[start,a,[end.x+toward[0]/l*.1,end.z+toward[1]/l*.1]];
    const throat=Math.min(w/2,best.distance>22?2.1:w/2);
    const strip=union(corridor([start,a],w/2),corridor([a,points[2]],throat),
      circle(a[0],a[1],throat,16));
    // Flare where it crosses the gutter.
    const reach=best.edge.half+1.4,tip=[end.x-toward[0]/l*reach,end.z-toward[1]/l*reach];
    out.push(fillet(union(strip,corridor([tip,points[2]],throat+.55)),1.2));
  }
  return out;
}

/** Front walks: door to the drive, else to the street. */
export function doorWalks(frontage,edges) {
  const out=[];
  for (const site of frontage ?? []) {
    const d=site.door,g=site.garage;
    if (!d) continue;
    const a=[d.x+d.dirX*.2,d.z+d.dirZ*.2],b=[d.x+d.dirX*2.2,d.z+d.dirZ*2.2];
    if (g) {
      const t=Math.max(1.6,(b[0]-g.x)*g.dirX+(b[1]-g.z)*g.dirZ),c=[g.x+g.dirX*t,g.z+g.dirZ*t];
      if (Math.hypot(c[0]-b[0],c[1]-b[1])<16) {out.push(corridor([a,b,c],.6,{cap:'round'}));continue;}
    }
    let best=null;
    for (const edge of edges) {
      if (isMinor(edge) || edge.freeway || !overlaps(edge.box,[d.x-30,d.z-30,d.x+30,d.z+30])) continue;
      const hit=project(edge.points,b[0],b[1]);
      if (hit.distance<26 && (!best || hit.distance<best.distance) && (hit.x-b[0])*d.dirX+(hit.z-b[1])*d.dirZ>0) best=hit;
    }
    if (best) out.push(corridor([a,b,[best.x,best.z]],.6,{cap:'round'}));
  }
  return out;
}
