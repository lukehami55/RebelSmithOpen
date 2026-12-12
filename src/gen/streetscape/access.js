import {pointAt} from '../../core/line.js';
import {extent} from '../../data/geography.js';
import {layoutOf} from '../roads/sections.js';
import {accessBay,WALK} from './access-bays.js';

function island(outer,[x,z],fill) {
  return {outer,holes:[],x,z,box:extent(outer),form:'splitter',fill,pale:fill==='concrete',curb:.15,mound:0,apron:.17};
}

// A triangular refuge with a rounded cap at each end. Its curved face
// must leave a full car lane around the exit return, including at the tip.
function exitIsland(at,corner,base,left,tail) {
  const {u,s,radius}=corner,cap=.26,reach=radius+3.25;
  const across=Math.sqrt(Math.max(0,reach*reach-(s-base-2*cap)**2));
  const right=u-across-cap,bottom=tail-1.1;
  if (right-left<3 || bottom-base<5) return;
  const rim=[];
  const round=(x,y,a,b)=>{
    for (let j=0;j<=6;j++) {
      const t=a+(b-a)*j/6;
      rim.push(at(y+cap*Math.sin(t),x+cap*Math.cos(t)));
    }
  };
  round(left+cap,base+cap,Math.PI,Math.PI*1.5);
  round(right,base+cap,-Math.PI/2,Math.PI/2);
  for (let i=1;i<16;i++) {
    const t=i/16,x=left+2*cap+(right-left-2*cap)*(1-t)**2,y=base+2*cap+(bottom-base-2*cap)*t*t;
    if (Math.hypot(x-u,Math.min(0,y-s))<reach) return;
    rim.push(at(y,x));
  }
  round(left+cap,bottom,0,Math.PI);
  return island(rim,at(base+1,left+1),'concrete');
}

// At a cross aisle the planted borders can end in a pair of rounded
// islands. Only fit the pair when the aisle continues both ways and we
// see both outer edges of the planting, clear of the aisle itself.
function endIslands(lot,photo,at,p,node,l,r,end,front) {
  const arms=[];
  for (const {edge,out} of lot.edges ?? []) {
    if (edge.service!=='parking_aisle') continue;
    const q=pointAt(out?edge.points:edge.points.toReversed(),Math.min(5,edge.length));
    const dot=q.dx*p.dx+q.dz*p.dz;
    if (Math.abs(dot)>.97) arms.push({sign:Math.sign(dot),half:edge.half});
  }
  if (arms.length!==2 || arms[0].sign===arms[1].sign) return;
  const back=(lot.z-node.z)*p.dx-(lot.x-node.x)*p.dz-Math.max(...arms.map(a=>a.half));
  if (back<end-6 || back>end-2 || back-front<6) return;
  const beds=[],returns=[];
  for (const [sign,side] of [[-1,l],[1,r]]) {
    const votes=[];
    for (let s=back-1.5;s>=back-5.5;s--) {
      const v=d=>photo.ndvi(...at(s,sign*(side+d)));
      if (!(v(1.5)>.14 && v(3)>.14)) continue;
      const clear=d=>{const n=v(d);return Number.isFinite(n) && n<.115;};
      for (let d=3.5;d<=13;d+=.5) if (clear(d) && clear(d+.75)) {
        votes.push(d);break;
      }
    }
    if (votes.length<3) return;
    const width=votes.sort((a,b)=>a-b)[votes.length>>1],far=side+width;
    const aisle=photo.ndvi(...at(back+2,sign*(side+width/2)));
    if (votes.filter(w=>Math.abs(w-width)<=1.5).length<3 || !Number.isFinite(aisle) || aisle>=.11) return;
    const rad=Math.min(1.8,width*.4),outer=[];
    for (const [i,u,s] of [[0,far-rad,back-rad],[1,side+rad,back-rad],
      [2,side+rad,front+rad],[3,far-rad,front+rad]]) {
      const arc=[];
      for (let j=0;j<=6;j++) {
        const t=(i+j/6)*Math.PI/2;
        arc.push(at(s+rad*Math.sin(t),sign*(u+rad*Math.cos(t))));
      }
      outer.push(...arc);
      if (i===1) returns.push([...arc.reverse(),at(back+.45,sign*(side+rad))]);
    }
    // Keep the local sampled soil and cover, as on a planted median.
    beds.push({...island(outer,at((front+back)/2,sign*(side+width/2)),'semi'),planting:true});
  }
  return {beds,returns};
}

// A narrow planted spine can resume beyond the cross aisle. Follow
// the neighbouring aisle, allowing the entrance aisle to fan away.
function aisleBeds(lot,p,photo) {
  const arms=node=>(node?.edges ?? []).filter(({edge})=>edge.service==='parking_aisle' &&
    !edge.oneway && !edge.bridge && !edge.tunnel).map(({edge,out})=>{
    const points=out?edge.points:edge.points.toReversed(),v=pointAt(points,Math.min(5,edge.length));
    return {points,far:out?edge.b:edge.a,half:edge.half,length:edge.length,
      dot:v.dx*p.dx+v.dz*p.dz,forward:v.dz*p.dx-v.dx*p.dz};
  });
  const forward=a=>a.forward>.97 && a.length>=22;
  const ways=arms(lot),through=ways.filter(forward),beds=[];
  if (through.length!==1) return beds;
  const [main]=through;
  for (const cross of ways) {
    if (Math.abs(cross.dot)<.99 || cross.length<11 || cross.length>16) continue;
    const parallel=arms(cross.far).filter(forward);
    if (parallel.length!==1) continue;
    const [other]=parallel,sign=Math.sign(cross.dot),offset=(cross.length+other.half-main.half)/2;
    const radius=Math.min(2,offset-other.half-1);
    if (!(radius>=1.3)) continue;
    const at=(s,u=0)=>{
      const q=pointAt(other.points,s),d=sign*(offset+u);
      return [q.x-d*q.dz,q.z+d*q.dx];
    };
    const front=cross.half+1.1,limit=Math.min(main.length,other.length)-5;
    const clear=photo.ndvi(...at(0));
    if (!Number.isFinite(clear) || clear>.1) continue;
    let end=front,hits=0;
    for (let s=front+1;s<=limit;s++) {
      const q=pointAt(main.points,s),v=pointAt(other.points,s),[x,z]=at(s);
      const gap=sign*((v.x-q.x)*v.dz-(v.z-q.z)*v.dx);
      if (v.dz*p.dx-v.dx*p.dz<.995 || q.dx*v.dx+q.dz*v.dz<.95 ||
          gap>18.5 || gap-offset-radius<main.half+.6) break;
      if (photo.ndvi(x,z)>.14 && [-1,1].every(u=>photo.ndvi(...at(s,u))>.1)) {
        hits++;end=s;
      } else if (s-end>3) break;
    }
    if (hits<12 || hits<(end-front)*.7) continue;
    const rim=[];
    for (const [s,dir] of [[front+radius,-1],[end-radius,1]]) {
      for (let i=0;i<=12;i++) {
        const a=Math.PI*i/12;
        rim.push(at(s+dir*radius*Math.sin(a),dir*radius*Math.cos(a)));
      }
    }
    beds.push({...island(rim,at((front+end)/2),'semi'),planting:true});
  }
  return beds;
}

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
  const next=node.edges.find(q=>q.out && q.edge.oneway && !q.edge.link && q.edge.rank===main.rank)?.edge;
  const bays=[],walks=[],islands=[];
  let exit;
  const pair=endIslands(start?edge.b:edge.a,photo,at,p,node,l,r,end,main.half+radius+4.5);
  if (pair) islands.push(...pair.beds,...aisleBeds(start?edge.b:edge.a,p,photo));
  const side=(sign,width,road)=>{
    const row=[];
    const bay=accessBay(road,sign,width+radius,photo);
    let rim=s0,rad=radius;
    if (bay) {
      const [x,z]=bay.walk.outer[0],u=(x-node.x)*p.dx+(z-node.z)*p.dz;
      const s=(x-node.x)*dx+(z-node.z)*dz;
      if (Math.abs(sign*u-width-radius)<=.7 && s>=main.half && s<=main.half+4) {
        rim=s;rad=sign*u-width;
        if (sign>0) exit={u,s:rim+rad,radius:rad};
        bays.push(bay);
        walks.push(bay.walk);
        row.push(at(s0,u));
      }
    }
    // The inside edge of the walk and the outside of the bay share
    // one tangent, even when the road axis has moved off the map node.
    const kerb=[],walk=[];
    for (let i=0;i<=10;i++) {
      const t=i*Math.PI/20;
      const arc=r=>at(rim+rad-r*Math.cos(t),sign*(width+rad-r*Math.sin(t)));
      kerb.push(arc(rad));
      walk.push(arc(rad-WALK));
    }
    row.push(...kerb);
    if (rim!==s0) {
      const landing=rim+rad+1.6;
      walks.push({outer:[...kerb,at(landing,sign*width),at(landing,sign*(width+WALK)),...walk.reverse()]});
    }
    // Roll around the inner nose and meet the lot's transverse kerb.
    if (pair) row.push(...pair.returns[sign<0?0:1]);
    row.push(at(end,sign*width));
    return row;
  };
  const outer=[...side(-1,l,main),...side(1,r,next).reverse()];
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
  const piece={outer,main,cut,bays,walks,islands};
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
  const tail=s+rad+(bays.length?0:1);
  const arrows=[[at(tail-2.9,guide-w/2),dx,dz,'s'],[at(tail,divider-w/2),-dx,-dz,'l'],[at(tail,divider+w/2),-dx,-dz,'r']];
  for (const bay of bays) if (bay.arrow) arrows.push(bay.arrow);
  const raised=bays.length===2 && divider>edge.half &&
    exitIsland(at,exit,s+.4,divider+.22,tail);
  if (raised) {
    islands.push(raised);
    return {...piece,path,arrows,hub:[raised.x,raised.z],splitter:[]};
  }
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
