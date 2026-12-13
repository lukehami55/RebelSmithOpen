// Main-thread model paints. The light body finish takes the recipe's palette tint.
import {METAL,PLASTIC,STONE,DARK,WOOD,LAMP} from '../recreation/model.js';
import {panel} from '../buildings/panels.js';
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
  // Gasket, painted leaf, vision light and latch on the service entrance.
  const x=-w*.22,door=Math.min(2.08,h-.2),front=l/2;
  panel(m,1.04,door,x,base+door/2,front+.008,frame);
  panel(m,.92,door-.08,x,base+door/2-.016,front+.014,steel);
  panel(m,.49,.48,x,base+1.56,front+.021,glass);
  panel(m,.14,.055,x+.335,base+1.01,front+.023,frame);
  const side={ry:Math.PI/2};
  for (const z of [-.25,.24]) {
    const y=base+h*.61;
    panel(m,l*.2,.86,w/2+.009,y,l*z,frame,side);
    for (const s of [-1,1]) panel(m,l*.1-.065,.758,w/2+.015,y,l*z+s*l*.05,glass,side);
    panel(m,l*.2+.06,.044,w/2+.022,y-.437,l*z,steel,side);
  }
}
