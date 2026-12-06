// Deck plate girders on bents: the ordinary railway span over a street or a creek. A bent stands only where no street,
// shoulder or path runs beneath (kit.taken); a gap too long for girders takes a truss. Near and far tiles build the same.
import {girderSpans,steelOf,viaductSpans} from '../roads/spans.js';
import {hashString} from '../../core/rng.js';
import {VIADUCT} from './plan.js';

const CONCRETE=[[.52,.5,.46],[.46,.45,.42],[.56,.53,.48]],DECK=.6,GIRDER=3.22,CURB=.3,CLEAR=4.95,STAND=.6;

/** path: {id,pts:[{x,z,y,dx,dz,s}],length}; wet(x,z): open water or null. Returns the spans built. */
export function railGirders(kit,path,{wet=null,colliders=null,depth=1.5}={}) {
  const {pts,length:L}=path,steel=steelOf(path.id,true),stone=CONCRETE[hashString(path.id)%3];
  const at=s=>{
    const q=Math.max(0,Math.min(L,s));
    let i=1;
    while (i<pts.length-1 && pts[i].s<q) i++;
    const a=pts[i-1],b=pts[i],t=(q-a.s)/(b.s-a.s || 1),dx=a.dx+(b.dx-a.dx)*t,dz=a.dz+(b.dz-a.dz)*t,l=Math.hypot(dx,dz) || 1;
    return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:a.y+(b.y-a.y)*t,dx:dx/l,dz:dz/l};
  };
  const P=(s,o,h)=>{const p=at(s);return [p.x-p.dz*o,p.y+h,p.z+p.dx*o];};
  const frame=s=>{const p=at(s);return (f,o,y)=>[p.x+p.dx*f-p.dz*o,y,p.z+p.dz*f+p.dx*o];};
  // A bent needs ground clear of every street and its shoulders under the whole of its cap.
  // A river wide enough to be navigated keeps one long span over its middle.
  const channel=path.water && path.water[1]-path.water[0]>=120?(path.water[0]+path.water[1])/2:null;
  // A long viaduct stands on piers about every 30 m (its low ends on short ones), a longer span (girders to 100 m) only over what crosses beneath.
  const long=L>=VIADUCT;
  const ground=s=>{
    const F=frame(s),p=at(s);
    if (channel!=null && Math.abs(s-channel)<32) return 0;
    if (p.y-DECK-kit.base(p.x,p.z)<2.2) return 0;
    for (const o of [-GIRDER-.4,-1.4,0,1.4,GIRDER+.4]) for (const f of [-.55,0,.55]) {const q=F(f,o,0);if (kit.taken(q[0],q[2],STAND)) return 0;}
    return wet?.(p.x,p.z)?2:1;
  };
  // One column under a hammerhead cap: it needs clear ground only about the line, so it stands beside a road running beneath.
  const column=s=>{
    const F=frame(s),p=at(s);
    if (s<6 || s>L-6 || channel!=null && Math.abs(s-channel)<32) return 0;
    for (const o of [-1.2,0,1.2]) for (const f of [-.55,0,.55]) {const q=F(f,o,0);if (kit.taken(q[0],q[2],STAND)) return 0;}
    return wet?.(p.x,p.z)?2:1;
  };
  const spans=long?viaductSpans(L,column):girderSpans(L,ground),deepOf=[];
  for (const [a,b,form] of spans) {
    if (form==='truss') {kit.build(path,{form:'truss',a,b,spans:[[a,b]],piers:[]},depth);deepOf.push(depth-DECK);continue;}
    // Deeper with the span, never so deep that a street beneath loses its headroom.
    let D=Math.max(.9,Math.min(2.2,(b-a)/14));
    for (let s=a+1;s<b;s+=2) {
      const p=at(s);
      for (const o of [-GIRDER,0,GIRDER]) {const q=P(s,o,0);if (kit.taken(q[0],q[2],.5)) D=Math.min(D,p.y-DECK-kit.base(q[0],q[2])-CLEAR);}
    }
    D=Math.max(.75,D);deepOf.push(D);
    const up=p=>[p.dx,0,p.dz];
    for (const side of [-1,1]) {
      // The webs stand outside the ballast trough and hide its edge: from the road a deck girder is a steel face with a handrail on it.
      const o=side*GIRDER,y=(CURB-DECK-D)/2;
      kit.beam(P(a+.25,o,y),P(b-.25,o,y),.05,CURB+DECK+D,steel);
      for (const h of [CURB-.03,-DECK-D+.03]) kit.beam(P(a+.25,o,h),P(b-.25,o,h),.45,.06,steel);
      // Stiffeners on the outer face of the web.
      const n=Math.max(2,Math.round((b-a)/1.8));
      for (let k=0;k<=n;k++) {const s=a+.4+(b-a-.8)*k/n,p=at(s);kit.beam(P(s,o+side*.09,CURB-.06),P(s,o+side*.09,-DECK-D+.05),.18,.04,steel,up(p));}
    }
    if (colliders) for (const side of [-1,1]) {
      const c=[[a,side*(GIRDER-.25)],[b,side*(GIRDER-.25)],[b,side*(GIRDER+.25)],[a,side*(GIRDER+.25)]].map(([s,o])=>P(s,o,0)),mid=at((a+b)/2);
      if (kit.own(mid.x,mid.z)) colliders.push({type:'prism',kind:'girder',material:'metal',y0:Math.min(at(a).y,at(b).y)-DECK-D,y1:Math.max(at(a).y,at(b).y)-DECK,ring:c.map(q=>[q[0],q[2]])});
    }
  }
  // Handrails along the deck edge.
  for (const side of [-1,1]) {
    const o=side*(GIRDER-.12),n=Math.max(1,Math.round(L/2.4));
    for (let k=0;k<=n;k++) {const s=L*k/n;kit.beam(P(s,o,CURB),P(s,o,1.3),.07,.07,steel);}
    for (const h of [1.27,.8]) for (let k=0;k<n;k+=4) kit.beam(P(L*k/n,o,h),P(L*Math.min(n,k+4)/n,o,h),.06,.06,steel);
  }
  // A cap on columns where two spans meet: concrete, two or three columns as wide as the deck asks.
  spans.slice(1).forEach(([s],i)=>{
    const p=at(s),F=frame(s),D=Math.max(deepOf[i],deepOf[i+1]),top=p.y-DECK-D;
    kit.box(F,-.55,.55,-GIRDER-.45,GIRDER+.45,top-.9,top,stone,'concrete');
    for (const o of long?[0]:[-GIRDER+.6,GIRDER-.6]) {
      const q=F(0,o,0),low=kit.base(q[0],q[2])-.4,w=long?.8:.42;
      if (top-.9-low<.3) continue;
      kit.box(F,-w,w,o-w,o+w,low,top-.9,stone,'concrete');
      kit.box(F,-w-.4,w+.4,o-w-.4,o+w+.4,low-.2,low+.5,stone,null);
    }
  });
  return spans;
}
