import {linear} from '../recreation/palette.js';
import {specs,tone} from './spec.js';

export function piece(key,x,z,yaw=0,o={}) {
  const s=specs[key],graded=s.group==='fleet' && !['doors','container'].includes(key),w=o.w ?? s.w,h=o.h ?? s.h,l=o.l ?? s.l;
  return {key,kind:s.kind,x,z,yaw,w,h,l,graded,sx:w/s.w,sy:o.sy ?? (graded || key==='container'?0:h/s.h),sz:l/s.l,variant:11,
    ...o,tint:linear(tone(o.colour ?? 'white'))};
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
    out.push(piece('doors',a,b,yaw,{dy:1.38,colour:o.door ?? 'grey',basePart:p,detail:true}));
  } else if (key==='container') for (let i=1;i<(o.stack ?? 1);i++) out.push({...p,dy:i*p.h,detail:true});
  return out;
}
