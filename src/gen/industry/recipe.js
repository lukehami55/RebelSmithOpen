import {linear} from '../recreation/palette.js';
import {specs,tone,sizes,sizeKind,fitSize,usual} from './spec.js';

export function piece(key,x,z,yaw=0,o={}) {
  const s=specs[key],sized=sizes(key),graded=s.group==='fleet' && !['doors','rollDoor','reeferUnit','container'].includes(key);
  const w=o.w ?? s.w,h=o.h ?? s.h,l=fitSize(key,o.l ?? s.l);
  return {key,x,z,yaw,w,h,graded,sx:w/s.w,sy:o.sy ?? (graded || key==='container' || key==='dropLine'?0:h/s.h),variant:11,
    ...o,l,kind:sized?sizeKind(key,l):s.kind,sz:sized?1:l/s.l,tint:linear(tone(o.colour ?? usual[key] ?? 'white'))};
}
export function at(x,z,yaw,u,v) {
  return [x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v];
}
export function ringOf(p) {
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>at(p.x,p.z,p.yaw,u*p.w/2,v*p.l/2));
}
export function vehicleSlot(key,x,z,yaw,o={}) {
  const p=piece(key,x,z,yaw,o),out=[p];
  if (key==='dryVan' || key==='reefer') {
    const [a,b]=at(x,z,yaw,0,-p.l/2-.032);
    out.push(piece(o.doorStyle==='roll'?'rollDoor':'doors',a,b,yaw,{dy:1.38,colour:o.door ?? 'grey',basePart:p,detail:true}));
    if (o.cooling ?? key==='reefer') {
      const [u,v]=at(x,z,yaw,0,p.l/2+.19);
      out.push(piece('reeferUnit',u,v,yaw,{dy:2.08,colour:'white',basePart:p,detail:true}));
    }
  } else if (key==='container' && o.mounted) {
    const [a,b]=at(x,z,yaw,0,.55);
    const carrier=piece('chassis',a,b,yaw,{l:16.15,colour:'dark',slot:true});
    p.dy=1.4;p.basePart=carrier;out.unshift(carrier);
  } else if (key==='container') for (let i=1;i<(o.stack ?? 1);i++) out.push({...p,dy:i*p.h,detail:true});
  return out;
}
