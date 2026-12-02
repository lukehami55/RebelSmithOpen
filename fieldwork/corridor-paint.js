import {stripeLayout,dashIntervals} from '../vendor/three-roads/marking-patterns.js';
import {regularCarriagewayWidths} from '../vendor/tokyo/carriageway-width.js';
import {hasCorridorPaint,roadPoint,roadSection,pavementLift} from './roads.js';
import {groundContact} from './ground-pavement.js';
import {overlaps} from './geography.js';
import {Color} from '../vendor/three.module.js';

const yellow=new Color('#e0b045'),white=new Color('#e1e0d6');
const width=.15;
const fraction=(a,b,t)=>a.map((value,i)=>value+t*(b[i]-value));

export function appendCorridorPaint(buffer,road,terrain,widths) {
  if (!hasCorridorPaint(road)) return 0;
  const sections=road.stations.map((_,i)=>roadSection(road,i,widths));
  const station=[0];
  for (let i=1;i<sections.length;i++) {
    station.push(station.at(-1)+Math.hypot(sections[i].x-sections[i-1].x,sections[i].z-sections[i-1].z));
  }
  const {median,ok}=regularCarriagewayWidths(sections.map(({left,right})=>({w:left+right})));
  const mappedLanes=road.lanes ?? (road.oneway?1:2);
  const lanes=Math.min(mappedLanes,Math.max(1,Math.floor(median/2.6)));
  const markings=[];
  if (!road.oneway && lanes>=2 && lanes%2===0) for (const stripe of stripeLayout('solid-solid',width)) {
    markings.push({...stripe,color:yellow,fraction:.5});
  }
  if (road.oneway || lanes>=4 && lanes%2===0) for (let lane=1;lane<lanes;lane++) {
    if (!road.oneway && lane*2===lanes) continue;
    markings.push({...stripeLayout('broken',width)[0],color:white,fraction:lane/lanes});
  }
  if (/^(motorway|trunk|primary|secondary)$/.test(road.kind) && median>=7.5) {
    const [edge]=stripeLayout('solid',width);
    markings.push({...edge,color:white,fraction:0,offset:.28},
      {...edge,color:white,fraction:1,offset:-.28});
  }
  const clearance=(road.junctionClearance ?? []).map(([i,gap])=>[station[i]-gap-1.6,station[i]+gap+1.6]);
  const start=buffer.positions.length;
  for (const mark of markings) {
    const drape=groundContact(terrain,buffer,mark.color);
    const total=station.at(-1), span=12;
    const first=sections[0],next=sections[1];
    const length=station[1] || 1;
    const phase=((first.x*(next.x-first.x)+first.z*(next.z-first.z))/length)%span;
    const dashes=mark.broken?dashIntervals(-span-phase,total,3.25,span-3.25):[[0,total]];
    let cursor=0;
    const offset=({left,right})=>-left+(left+right)*mark.fraction+mark.offset;
    for (let i=1;i<sections.length;i++) {
      const u=station[i-1],v=station[i],a=sections[i-1],b=sections[i];
      const box=[Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z)];
      if (v-u<.015 || !ok[i-1] || !ok[i] || !overlaps(box,terrain.bounds,road.width) ||
          clearance.some(([from,to])=>u<to && v>from)) continue;
      while (cursor<dashes.length && dashes[cursor][1]<=u) cursor++;
      const edge=(t,side)=>fraction(roadPoint(a,offset(a)+width*.5*side),roadPoint(b,offset(b)+width*.5*side),t);
      const lift=pavementLift(road)+.029;
      for (let k=cursor;k<dashes.length && dashes[k][0]<v;k++) {
        const f=(Math.max(u,dashes[k][0])-u)/(v-u),g=(Math.min(v,dashes[k][1])-u)/(v-u);
        if (g-f<.0001) continue;
        drape([edge(f,-1),edge(g,-1),edge(g,1),edge(f,1)].map(([x,z])=>[x,z,lift,0]));
      }
    }
  }
  return (buffer.positions.length-start)/9;
}
