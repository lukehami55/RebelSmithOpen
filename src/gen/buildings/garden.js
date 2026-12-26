// The garden end of a home centre or a big general store: an open steel front hung with mesh, rows of plants behind it, its
// own sign, and greenhouse roofs over the deck. It takes the end of the front away from the doors, within the outline.
import {box,polygon} from './mesh.js';
import {against,lettering} from './signs.js';
import {FINISH,scale} from './style.js';
import {FADE} from './shell.js';
import {hashString} from '../../core/rng.js';

const HOME=new Set(['homedepot','lowes','menards','tractorsupply','fleetfarm']),GENERAL=new Set(['walmart','walmartsupercenter','meijer','fredmeyer']);
/** The stretch of the main front that is the garden end: {s0,s1} or null. door: where the doors are. */
export function gardenEnd(p,e,door) {
  if (p.kind!=='bigbox' || p.mall || p.wharf || !e || e.len<58) return null;
  const c=`${p.biz?.anchor?.place?.category ?? ''}`,home=HOME.has(p.brand) || !p.brand && /home_improvement|garden_center|nursery/.test(c);
  if (!home && !(GENERAL.has(p.brand) && p.b.area>13500)) return null;
  const w=Math.min(home?34:26,e.len*.26),s=door ?? e.len/2;
  return s<e.len/2?{s0:e.len-w-.6,s1:e.len-.6}:{s0:.6,s1:w+.6};
}
const LEAF=[[.09,.2,.05],[.13,.26,.07],[.07,.15,.05]],BLOOM=[[.55,.08,.1],[.7,.45,.06],[.45,.12,.4],[.75,.7,.62]];
export function garden(sink,p,e,g,{floor,top,roofY,pal,hi},far=false) {
  const b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),x=k=>far?[0,0,0,0]:[k,0],head=Math.min(top-1.2,floor+4.3),steel=[.66,.67,.65],w=g.s1-g.s0,h=hashString(`garden ${p.id}`);
  polygon(b,[e.F(g.s0,floor,.22),e.F(g.s1,floor,.22),e.F(g.s1,head,.22),e.F(g.s0,head,.22)],[.055,.075,.05],null,x(FINISH.dark));
  box(b,e.F,g.s0-.3,g.s1+.3,head,head+.55,0,1.7,[.09,.2,.12],x(FINISH.metal),'');
  if (far) box(b,e.F,g.s0,g.s1,floor,floor+1.1,.2,.7,[.13,.2,.08],x(0),'b');
  else {
    const n=Math.round(w/3);
    for (let i=0;i<=n;i++) {const s=g.s0+w*i/n;box(b,e.F,s-.07,s+.07,floor-.3,head,1.35,1.5,steel,x(FINISH.metal),'bud');}
    for (const y of [.12,1.25,2.6]) box(b,e.F,g.s0,g.s1,floor+y,floor+y+.05,1.4,1.45,steel,x(FINISH.metal),'b');
    const N=sink.near('bldgTrim',FADE.trim),f=[FINISH.paint,FADE.trim];
    box(N,e.F,g.s0+.3,g.s1-.3,floor+.55,floor+.62,.25,1.2,[.3,.24,.17],f,'b');
    for (let i=0,s=g.s0+.5;s<g.s1-.7;i++,s+=.72) {
      const k=(h>>>(i%13))+i*5,tall=.25+(k%5)*.13;
      box(N,e.F,s,s+.6,floor+.62,floor+.62+tall,.4,1.05,(k&3)===0?BLOOM[(k>>2)&3]:LEAF[k%3],f,'b');
      if ((k&3)===1) box(N,e.F,s+.05,s+.55,floor+.05,floor+.5,.45,1,LEAF[(k>>1)%3],f,'b');
    }
    // A tall mesh return and the gate post.
    const y=Math.min(top-.95,head+.72),backing=y+.31>=hi?pal?.upper:pal?.wall;
    lettering(sink,e.F,(g.s0+g.s1)/2,y,.62,'GARDEN CENTER',against(backing,[.9,.9,.86]),w*.7,.12,.2);
    sink.colliders.push({type:'prism',ring:[[g.s0,0],[g.s1,0],[g.s1,1.5],[g.s0,1.5]].map(q=>e.at(...q)),y0:floor-1,y1:head+.5,kind:'building'});
  }
  // Greenhouse roofs on the deck behind it.
  const rows=Math.max(1,Math.floor(w/8.5)),wide=w/rows,deep=Math.min(30,p.b.area/e.len*.5),R=far?[0,0,0,2]:[FINISH.paint,0],sheet=[.7,.75,.72];
  for (let i=0;i<rows;i++) {
    const a=g.s0+wide*i+.2,c=a+wide-.4,m=(a+c)/2,y0=roofY+.9,y1=roofY+2.9,d0=-1.2,d1=-deep,P=(s,y,o)=>e.F(s,y,o);
    polygon(b,[P(a,y0,d0),P(m,y1,d0),P(m,y1,d1),P(a,y0,d1)],sheet,null,R);polygon(b,[P(m,y1,d0),P(c,y0,d0),P(c,y0,d1),P(m,y1,d1)],scale(sheet,.93),null,R);
    for (const [d,k] of [[d0,1],[d1,-1]]) {const t=[P(a,roofY,d),P(c,roofY,d),P(c,y0,d),P(m,y1,d),P(a,y0,d)];polygon(b,k>0?t:t.reverse(),scale(sheet,.86),null,x(FINISH.paint));}
    for (const [s,k] of [[a,1],[c,-1]]) {const t=[P(s,roofY,d1),P(s,roofY,d0),P(s,y0,d0),P(s,y0,d1)];polygon(b,k>0?t:t.reverse(),scale(sheet,.86),null,x(FINISH.paint));}
  }
}
