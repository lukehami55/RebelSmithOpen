import {hashPoint} from '../../core/rng.js';
import {readStock,onTrack} from './read-stock.js';
import {specs} from '../industry/spec.js';
import {piece} from '../industry/recipe.js';

export function consist(key,at,{length=specs[key].l,colour='grey',band=11,load=false}={}) {
  const bolster=length*.34,a=at(-bolster),b=at(bolster),grade=(b.y-a.y)/(2*bolster),yaw=Math.atan2(b.x-a.x,b.z-a.z);
  const body=piece(key,(a.x+b.x)/2,(a.z+b.z)/2,yaw,{l:length,colour,variant:band,y:(a.y+b.y)/2,rail:true});
  body.sy=grade*body.sz;
  const parts=[body,...[a,b].map(q=>piece('truck',q.x,q.z,q.yaw,{y:q.y,sy:grade,rail:true,basePart:body,colour:'grey'}))];
  if (key==='wellCar' && load) parts.push(piece('container',body.x,body.z,yaw,{y:body.y+1.54,l:Math.min(12.19,length-1),sy:grade*Math.min(12.19,length-1)/specs.container.l,rail:true,basePart:body,colour:typeof load==='string'?load:'red'}));
  return parts;
}
export function freightRecipe(tile,tracks) {
  const parts=[],candidates=readStock(tile,tracks).sort((a,b)=>b.confidence-a.confidence || a.x-b.x || a.z-b.z);
  // A conflict is judged against every stronger neighbour, including the halo. This
  // makes a car at a seam independent of the order in which the two tiles arrive.
  for (let i=0;i<candidates.length;i++) {
    const o=candidates[i];
    if (candidates.slice(0,i).some(p=>Math.abs((p.x-o.x)*Math.cos(o.yaw)-(p.z-o.z)*Math.sin(o.yaw))<3 &&
      Math.abs((p.x-o.x)*Math.sin(o.yaw)+(p.z-o.z)*Math.cos(o.yaw))<(o.length+p.length)*.5+.1)) continue;
    const seed=hashPoint(o.x,o.z,23),light=o.c[0]+o.c[1]+o.c[2]>470,dark=Math.max(...o.c)<98;
    const kinds=light?['coveredHopper','coveredHopper','autorack','boxcar']:dark?['tankCar','openHopper','gondola']:
      ['boxcar','gondola','wellCar','boxcar',seed%7?'boxcar':'locomotive'];
    let key=kinds[seed%kinds.length];
    const length=o.length;
    if (length>24) key='autorack';else if (key==='autorack') key='coveredHopper';
    // Longer rolling stock requires the full body, including both ends, on free track.
    const at=d=>onTrack(o.track.list,o.s+d);
    if (at(-length/2-.5).blocked || at(length/2+.5).blocked) continue;
    if (Math.cos(at(-length/2).yaw-at(length/2).yaw)<.975) continue;
    parts.push(...consist(key,at,{length,colour:o.colour,band:seed%7,load:key==='wellCar' && o.colour}));
  }
  return parts;
}
