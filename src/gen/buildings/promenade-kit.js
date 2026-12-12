import {box,polygon} from './mesh.js';
import {FADE} from './shell.js';
import {rgb,scale,FINISH} from './style.js';

const CANVAS=['#207a82','#c76639','#294869','#d89d3d','#49725c','#963737'].map(rgb);
const cream=rgb('#f4e3be'),paint=[FINISH.paint,0];

// A fold-out hatch or a display with a short projecting hood. Only the
// display span is available, even when the entrance has moved off centre.
export function walkDisplay(sink,e,a,b,floor,head,seed,food,awning) {
  const w=b-a;
  if (w<1.15 || head-floor<2.26) return false;
  const colour=CANVAS[seed%CANVAS.length],hatch=food || seed%3===0;
  const width=Math.min(w-.08,hatch?3.6:2.5+(seed%5)*.35);
  const l=(a+b-width)/2,r=l+width,y=Math.max(floor+2.38,head-.32);
  const depth=.77+.19*(seed%4),rise=.36+.09*(seed%3);
  awning(sink,e,l,r,y,colour,rise,depth);
  const T=sink.near('bldgTrim',FADE.trim),x=[FINISH.paint,FADE.trim];
  if (seed%4!==1) {
    const step=width/(2*Math.ceil(width/.62)+1);
    for (let i=1;i*step<width-.01;i+=2) {
      const s=l+i*step,t=s+step;
      polygon(T,[e.F(s,y+.009,depth+.009),e.F(t,y+.009,depth+.009),e.F(t,y+rise+.009,.04),e.F(s,y+rise+.009,.04)],cream,null,x);
      polygon(T,[e.F(s,y-.198,depth+.01),e.F(t,y-.198,depth+.01),e.F(t,y+.009,depth+.01),e.F(s,y+.009,depth+.01)],cream,null,x);
    }
  }
  if (hatch) {
    const counter=sink.buf('bldgTrim'),dark=scale(colour,.6);
    box(counter,e.F,l,r,floor+.08,floor+.94,0,.09,dark,paint,'bd');
    box(counter,e.F,l-.035,r+.035,floor+.94,floor+1.025,0,.34,cream,paint,'b');
    for (const s of [l,r-.09]) box(T,e.F,s,s+.09,floor+1.025,y,.02,.145,colour,x,'bud');
    // Partially raised roller shutter in its wall tracks.
    for (let i=0;i<2+seed%3;i++) box(T,e.F,l+.09,r-.09,y-.085*(i+1),y-.085*i-.008,.03,.105,cream,x,'bu');
  }
  return true;
}

// Use depth only where the ground in front stays clear, and give the
// sunniest exposures the longest shade. Tile z increases southward.
export function shadeDepth(sink,p,e,a,b,normal) {
  const group=p.district?.group;
  if (group!=='desert' && group!=='florida' && group!=='texas') return normal;
  const reach=Math.max(normal,(group==='desert'?1.6:1.35)+Math.max(0,e.nz,-e.nx)*.52);
  for (const at of [a,(a+b)/2,b]) for (const off of [normal,reach]) {
    if (/^(building|road|water|pool|curb|driveway)$/.test(sink.ground?.(...e.at(at,off)))) return normal;
  }
  return reach;
}
