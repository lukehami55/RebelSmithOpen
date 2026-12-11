import {pointAt} from '../../core/line.js';
import {layoutOf} from '../roads/sections.js';

// A mapped driveway continuing a median crossover can be a multi-lane
// entrance. Infer the width between two planted verges, never from the
// painted opening in the median (which is often several times wider).
export function accessApron(edge,photo) {
  if (!photo?.ndvi || edge.service!=='driveway' || edge.oneway || edge.bridge ||
      edge.tunnel || edge.width || edge.length<21 || edge.length>64) return;
  const start=edge.a.medianAccess;
  const node=start?edge.a:edge.b;
  if (!node.medianAccess || start && edge.b.medianAccess) return;
  const main=node.edges.find(q=>!q.out && q.edge.oneway && !q.edge.link && q.edge.rank>=6)?.edge;
  if (!main) return;
  const p=pointAt(main.points,main.length),drive=start?edge.points:edge.points.toReversed();
  const q=pointAt(drive,15),dx=-p.dz,dz=p.dx;
  if (q.dx*dx+q.dz*dz<.94) return;
  const at=(s,u)=>[node.x+s*dx+u*p.dx,node.z+s*dz+u*p.dz];
  const sections=[];
  for (let s=main.half+6;s<=Math.min(25,edge.length-3);s++) {
    if (!(photo.ndvi(...at(s,0))<.09)) continue;
    const side=sign=>{
      let count=0;
      for (let u=2;u<=13;u+=.5) {
        const v=photo.ndvi(...at(s,sign*u));
        if (!Number.isFinite(v)) return;
        count=v>.115?count+1:0;
        if (count===3) return u-1;
      }
    };
    const l=side(-1),r=side(1);
    if (l>=4 && r>=4 && Math.abs(l-r)<5 && l+r>=11 && l+r<=19) sections.push([l,r]);
  }
  if (sections.length<6) return;
  const mid=k=>sections.map(v=>v[k]).sort((a,b)=>a-b)[sections.length>>1];
  const l=mid(0),r=mid(1);
  if (sections.filter(([a,b])=>Math.abs(a-l)<=1.5 && Math.abs(b-r)<=1.5).length<6) return;
  // Quarter-circle curb returns tangent to the road and a straight throat.
  const radius=Math.min(6,(l+r)*.34),s0=main.half-.35,end=Math.min(edge.length,30);
  const side=(sign,width)=>{
    const row=[];
    for (let i=0;i<=10;i++) {
      const t=i*Math.PI/20;
      row.push(at(s0+radius*(1-Math.cos(t)),sign*(width+radius*(1-Math.sin(t)))));
    }
    row.push(at(end,sign*width));
    return row;
  };
  const outer=[...side(-1,l),...side(1,r).reverse()];
  // A triangular splitter on the exit side, bright against both turning
  // paths. Its long side separates the left and right queues. Require
  // contrast over several sections before assigning the three movements.
  const w=(l+r)/3,divider=r-w,guide=-l+w,rgb=[];
  const level=(s,u)=>{
    const c=photo.color?.(...at(s,u),rgb);
    return c?(c[0]+c[1]+c[2])/3:NaN;
  };
  let votes=0;
  for (let i=0;i<=5;i++) {
    const s=s0+i*.75,u=divider+1.5-i*.2;
    if (level(s,u)>Math.max(135,level(s,divider-2)+25,level(s,r+1)+20)) votes++;
  }
  const cut=l+radius;
  const piece={outer,main,cut};
  if (votes<3 || w<4) return piece;
  // The actual edge stripe may be shifted relative to the routing node
  // by the shoulder fit. Begin the turn tangent to that stripe.
  const q0=pointAt(main.points,main.length-cut);
  const line=main.lanes && layoutOf(main).find(l=>l.group==='right');
  const s=(q0.x-node.x)*dx+(q0.z-node.z)*dz+(line?.off ?? main.half-1.3),rad=cut+guide;
  const path=Array.from({length:21},(_,i)=>{
    const t=i*Math.PI/40;
    return at(s+rad*(1-Math.cos(t)),-cut+rad*Math.sin(t));
  });
  const tail=s+rad+1;
  const arrows=[[at(tail-2.9,guide-w/2),dx,dz,'s'],[at(tail,divider-w/2),-dx,-dz,'l'],[at(tail,divider+w/2),-dx,-dz,'r']];
  // A flush splitter where the high-contrast wedge was observed. Its
  // curved side follows the outgoing right turn and stops before the arrows.
  const hub=at(s+.3,divider+.25);
  const splitter=[[0,0],...Array.from({length:13},(_,i)=>{
    const t=i/12;
    const [x,z]=at(s+.3+(rad-2.7)*t*t,divider+.25+(w-.5)*(1-t)*(1-t));
    return [x-hub[0],z-hub[1]];
  })];
  return {...piece,path,arrows,hub,splitter};
}
