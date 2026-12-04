import {Bins} from '../ground/lots/stalls.js';
import {insideShape} from '../recreation/geometry.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';
import {readStock,onTrack} from './read-stock.js';
import {specs,fitSize,liveries} from '../industry/spec.js';
import {piece,at as offset} from '../industry/recipe.js';

export function consist(key,at,{length=specs[key].l,colour='grey',band=11,load=false,bays=3,wear=false}={}) {
  length=fitSize(key,length);
  const bolster=length*.34,a=at(-bolster),b=at(bolster),grade=(b.y-a.y)/(2*bolster),yaw=Math.atan2(b.x-a.x,b.z-a.z);
  const body=piece(key,(a.x+b.x)/2,(a.z+b.z)/2,yaw,{l:length,colour,variant:band,y:(a.y+b.y)/2,rail:true});
  body.sy=grade*body.sz;
  const parts=[body,...[a,b].map(q=>piece('truck',q.x,q.z,q.yaw,{y:q.y,sy:grade,rail:true,basePart:body,colour:'grey'}))];
  if (key==='wellCar' && load) parts.push(piece('container',body.x,body.z,yaw,{y:body.y+1.54,l:Math.min(12.19,length-1),sy:grade*Math.min(12.19,length-1)/specs.container.l,rail:true,basePart:body,colour:typeof load==='string'?load:'red'}));
  if (key==='coveredHopper' || key==='openHopper') for (let i=0;i<bays;i++) {
    const q=at(((i+.5)/bays-.5)*(length-4));
    parts.push(piece('hopperBay',q.x,q.z,yaw,{y:q.y+.75,sy:grade,rail:true,basePart:body,colour,detail:true}));
  }
  if (load && ['openHopper','gondola'].includes(key)) parts.push(piece('bulkLoad',body.x,body.z,yaw,
    {l:length-1.3,y:body.y+(key==='gondola'?2.65:3.32),sy:grade,rail:true,detail:true,basePart:body,colour:'grey'}));
  if (wear) {
    const [x,z]=offset(body.x,body.z,yaw,1.58,-length*.22);
    parts.push(piece('wearPatch',x,z,yaw,{y:body.y+1.66,sy:grade,detail:true,basePart:body,colour:'white'}));
  }
  return parts;
}
export function freightRecipe(tile,tracks) {
  const parts=[],candidates=readStock(tile,tracks).sort((a,b)=>b.confidence-a.confidence || a.x-b.x || a.z-b.z);
  // A conflict is judged against every stronger neighbour, including the halo. This
  // makes a car at a seam independent of the order in which the two tiles arrive.
  const stronger=new Bins(24);
  for (const o of candidates) {
    const dx=Math.sin(o.yaw),dz=Math.cos(o.yaw);
    let conflict=false;
    for (const p of stronger.near(o.x,o.z,29)) {
      if (Math.abs((p.x-o.x)*dz-(p.z-o.z)*dx)<3 && Math.abs((p.x-o.x)*dx+(p.z-o.z)*dz)<(o.length+p.length)*.5-.12) {
        conflict=true;break;
      }
    }
    stronger.add(o);if (conflict) continue;
    const seed=hashPoint(...fixedOf(o.x,o.z,tile.origin),23),light=o.c[0]+o.c[1]+o.c[2]>470,dark=Math.max(...o.c)<98;
    const kinds=light?['coveredHopper','coveredHopper','autorack','boxcar']:dark?['tankCar','openHopper','gondola']:
      ['boxcar','gondola','wellCar','boxcar',seed%7?'boxcar':'locomotive'];
    let key=kinds[seed%kinds.length];
    const terminal=tile.industryTerminals?.some(q=>insideShape(o.x,o.z,q));
    const length=o.length;
    if (length>24) key='autorack';else if (key==='autorack') key='coveredHopper';
    // Longer rolling stock requires the full body, including both ends, on free track.
    if (terminal) key='wellCar';
    const at=d=>onTrack(o.track.list,o.s+d);
    if (at(-length/2-.5).blocked || at(length/2+.5).blocked) continue;
    if (Math.cos(at(-length/2).yaw-at(length/2).yaw)<.975) continue;
    parts.push(...consist(key,at,{length,colour:o.colour,band:[liveries.white,liveries.navy,liveries.green][seed%3],bays:length>18?4:3,wear:key==='boxcar' && seed%4===0,load:key==='wellCar'?(terminal && ['white','grey','black'].includes(o.colour)?['white','red','blue','orange','grey','green'][seed%6]:o.colour):key==='openHopper' && dark && seed%3!==0}));
  }
  return parts;
}
