// The street floor of a bank in a row of shops: a wall with a few high openings and one heavy entrance, where a shop has glass from pier to pier.
// Glass takes half of the width, read off photographs: nine fronts set it (.41 to .71), of fourteen others all lie nearer to it than to a shop front.
import {box} from './mesh.js';
import {casing,OPEN,shopPane} from './openings.js';
import {FINISH,mix} from './style.js';
import {shopSign} from './storefront.js';
import {touchesWall} from './public-wall.js';

const SHARE=.5,PITCH=3.3,STONE=[FINISH.concrete,0];
/** The openings of a stretch [a,b] of wall with the door at d (null: no door in it). -> {windows:[{s,w}], door:{s,w}|null} */
export function bankOpenings(a,b,d=null) {
  const door=d==null?null:{s:d,w:Math.min(1.7,2*Math.min(d-a,b-d)-.3)},windows=[];
  if (door && door.w<.95) door.w=.95;
  for (const [l,r] of door?[[a,d-door.w/2-.4],[d+door.w/2+.4,b]]:[[a,b]]) {
    const n=Math.max(1,Math.round((r-l)/PITCH)),step=(r-l)/n,w=Math.min(1.9,step-.5,Math.max(.9,step*SHARE));
    if (w>=.7) for (let i=0;i<n;i++) windows.push({s:l+step*(i+.5),w});
  }
  return {windows,door};
}

/** shops: the bays of this front; the one with a name and no neighbour's silence has the door. */
export function bankFloor(sink,p,e,shops,{y0,head,signTop,seed,old,trim,wall,sash,inset,tenant}) {
  const T=sink.buf('bldgTrim','all',false),own=shops.find(q=>q.t && !q.mute),a=shops[0].s0+.4,b=shops.at(-1).s1-.4,{windows,door}=bankOpenings(a,b,own?.s);
  const show=shopPane(sink,e.F,y0,seed&255,false,tenant),frame=old?mix(sash,[.05,.05,.055],.5):[.06,.06,.065],clear=(s,w)=>!touchesWall(p,e,s-w/2-.1,s+w/2+.1),H=head-y0;
  for (const {s,w} of windows) {
    const y=y0+.78,h=Math.min(2.5,H-.9);
    if (h<1 || !clear(s,w)) continue;
    show(s,y,w,h,OPEN.store,frame,seed+Math.round(s*7)&255,.2);
    casing(sink,e.F,s,y,w,h,{kind:'sill',colour:trim});
    box(T,e.F,s-w/2-.16,s+w/2+.16,y+h,y+h+.2,0,.07,trim,STONE,'b');
  }
  if (door && clear(door.s,door.w)) {
    const {s,w}=door,h=Math.min(2.45,H-.55),l=s-w/2,r=s+w/2,top=Math.min(y0+h+.4,head-.05);
    show(s,y0+.02,w,h,OPEN.entrance,frame,seed&255,.22);
    for (const [x0,x1] of [[l-.32,l-.02],[r+.02,r+.32]]) box(T,e.F,x0,x1,y0-.1,top,0,.17,trim,STONE,'bu');
    box(T,e.F,l-.4,r+.4,y0+h+.05,top,0,.24,trim,STONE,'bud');
  }
  // Its name stands over the middle of the whole front, on a board or in letters.
  if (!own || own.quiet) return;
  const c=(shops[0].s0+shops.at(-1).s1)/2,half=Math.min(3.4,c-shops[0].s0-inset);
  shopSign(sink,e.F,{s0:c-half,s1:c+half,mix:[40,40,100],head,y1:signTop,y0,t:own.t,seed,k:seed>>>0,old,trim,wall,reach:0});
}
