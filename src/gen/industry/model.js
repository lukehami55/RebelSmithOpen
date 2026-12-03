// Main-thread model paints. The light body finish takes the recipe's palette tint.
import {METAL,PLASTIC,STONE,DARK,WOOD,LAMP} from '../recreation/model.js';
export const body={c:'#f4f2eb',m:METAL},steel={c:'#989e9c',m:METAL},frame={c:'#414749',m:METAL},
  tyre={c:'#292c2c',m:DARK},glass={c:'#384f59',m:PLASTIC},stone={c:'#d0cabc',m:STONE},
  wood={c:'#b09473',m:WOOD},light={c:'#f4e1a4',m:LAMP},stripe={s:1,m:METAL},water={c:'#50655e',m:PLASTIC};
export function axle(m,z,half=1.16,r=.49,rail=false) {
  const y=r,p=rail?frame:tyre,t=rail?.09:.22;
  m.bar([-half,y,z],[half,y,z],r*.26,frame,6);
  for (const k of [-1,1]) {
    m.bar([k*(half-t),y,z],[k*(half+.015),y,z],r,p,10,true);
    if (!rail) m.bar([k*(half+.018),y,z],[k*(half+.045),y,z],r*.48,steel,6,true);
  }
}
export function vessel(m,y,length,r,paint=body) {
  m.bar([0,y,-length/2+r*.52],[0,y,length/2-r*.52],r,paint,14);
  for (const s of [-1,1]) {
    const z=s*(length/2-r*.52);
    m.bar([0,y,z],[0,y,z+s*r*.35],r*.92,paint,14,true);
    m.bar([0,y,z+s*r*.34],[0,y,z+s*r*.52],r*.63,paint,12,true);
  }
}
export function hut(m,w,h,l,base=.05) {
  m.box(w,h,l,0,base+h/2,0,body).box(w+.16,.15,l+.18,0,base+h+.035,0,steel);
  m.box(.96,Math.min(2,h-.2),.06,-w*.22,base+Math.min(2,h-.2)/2,l/2,frame);
  for (const z of [-.25,.24]) m.box(.05,.83,l*.2,w/2,base+h*.61,l*z,glass);
}
