// The glazed lean-to in which counter restaurants of the eighties and nineties seated their guests: a knee wall, posts of aluminium,
// upright panes and a sloping glass roof against the wall.
import {box,polygon} from './mesh.js';
import {pane,OPEN} from './openings.js';
import {FADE} from './shell.js';
import {FINISH,rgb,scale} from './style.js';

const DEEP=2.1,KNEE=.55,UPRIGHT=2.15;
/** Is there room for it before this stretch of wall? */
export const roomFor=(sink,e,a,b)=>[a,(a+b)/2,b].every(s=>[.6,DEEP,DEEP+1].every(d=>!/^(building|road|water|pool)$/.test(sink.ground?.(...e.at(s,d)) ?? '')));

export function glassRoom(sink,e,a,b,{floor,head,pal,seed,suite=null}) {
  const F=(s,y,o=0)=>e.F(s,y,o+DEEP),metal=[FINISH.metal,0],T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.trim),frame=rgb('#54483b'),wall=pal.base ?? {code:pal.code,colour:pal.wall};
  const n=Math.max(2,Math.round((b-a)/1.25)),w=(b-a)/n,y0=floor+KNEE,y1=floor+UPRIGHT,glass=rgb('#5d6f73');
  // Knee wall round three sides.
  box(T,e.F,a,b,floor-.5,y0,0,DEEP,wall.colour ?? wall,[FINISH.concrete,0],'bu');
  box(T,e.F,a-.04,b+.04,y0,y0+.07,0,DEEP+.04,frame,metal,'b');
  for (let i=0;i<n;i++) pane(sink,F,a+w*(i+.5),y0+.07,w-.06,y1-y0-.07,OPEN.lobby,pal.frame,seed+i&255,.05,.014,suite);
  box(T,e.F,a-.05,b+.05,y1,y1+.12,DEEP-.1,DEEP+.07,frame,metal,'');
  // The roof of glass, and its bars.
  polygon(T,[e.F(a,y1+.1,DEEP),e.F(b,y1+.1,DEEP),e.F(b,head,.02),e.F(a,head,.02)],glass,null,[FINISH.glass,0]);
  for (let i=0;i<=n;i++) {
    const s=a+w*i,l=Math.max(a,s-.035),r=Math.min(b,s+.035);
    box(N,F,l,r,y0,y1,0,.05,frame,[FINISH.metal,FADE.trim],'bud');
    polygon(i%n?N:T,[e.F(l,y1+.14,DEEP+.02),e.F(r,y1+.14,DEEP+.02),e.F(r,head+.04,.02),e.F(l,head+.04,.02)],frame,null,i%n?[FINISH.metal,FADE.trim]:metal);
  }
  // The ends: glass as well, up to the slope.
  for (const [s,out] of [[a,-1],[b,1]]) {
    const q=[e.F(s,y0,0),e.F(s,y0,DEEP),e.F(s,y1+.1,DEEP),e.F(s,head,0)];
    polygon(T,out<0?q:q.reverse(),scale(glass,.8),null,[FINISH.glass,0]);
  }
  sink.colliders.push({type:'prism',ring:[e.at(a,0),e.at(b,0),e.at(b,DEEP),e.at(a,DEEP)],y0:floor-.5,y1:head,kind:'building',material:'glass'});
}
