// Plan: lot-line fences. Neighbours share corners, so runs always meet; each line is built once.
import {hashPoint,hashString,rng,weighted} from '../../core/rng.js';
import {runFence} from '../recreation/fence.js';
import {lineDistance} from '../recreation/geometry.js';
import {slice} from '../../core/line.js';

/** How often a back yard is fenced, and with what. */
export const CUSTOM={
  desert:[.97,[['block',8],['iron',.6]]],highdesert:[.7,[['block',4],['wood',4],['chain',2]]],california:[.88,[['wood',8],['block',2],['chain',1]]],
  texas:[.9,[['wood',9],['iron',.8],['chain',1]]],florida:[.5,[['wood',4],['vinyl',3],['chain',3]]],hawaii:[.5,[['chain',3],['block',3],['wood',2]]],
  southeast:[.38,[['wood',5],['chain',3],['vinyl',1.5],['iron',1]]],south:[.45,[['wood',5],['chain',4]]],plains:[.55,[['wood',6],['chain',4]]],
  midwest:[.3,[['wood',5],['chain',4],['vinyl',1.2],['picket',.5]]],northeast:[.34,[['wood',3],['chain',4],['vinyl',2.5],['picket',.8]]],
  mountain:[.6,[['wood',8],['rail',1.5],['chain',1]]],northwest:[.66,[['wood',9],['chain',2]]],alaska:[.2,[['wood',4],['chain',4]]],
};
const FINISH={wood:['cedar','weathered','brown'],vinyl:['white'],picket:['white'],chain:['galv','galv','black'],block:['block','stucco'],iron:['black'],rail:['weathered']};

const pointsLength=l=>l.reduce((n,p,i)=>i?n+Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1]):0,0);
const add=(p,d,k)=>[p[0]+d[0]*k,p[1]+d[1]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];

/** Shared corner points and side lines for every house. Symmetric in each pair, so both agree. */
export function lotLines(houses) {
  const corners=new Map(),sides=new Map();
  for (const h of houses) for (const s of [-1,1]) {
    const side=h.sides[s],n=side.house,mutual=n && Object.entries(n.sides).find(([,q])=>q.house===h);
    const same=mutual && n.frame.ux*h.frame.ux+n.frame.uz*h.frame.uz>.8;
    if (same) {
      const key=[h.key,n.key].sort().join('|');
      if (!sides.has(key)) {
        const [a,b]=[h,n].sort((p,q)=>p.key<q.key?-1:1),wall=(q,k)=>q.frame.at(0,k*q.frame.hv),ka=a===h?s:Number(mutual[0]),kb=b===n?Number(mutual[0]):s,pa=wall(a,ka),pb=wall(b,kb);
        let dx=a.frame.ux+b.frame.ux,dz=a.frame.uz+b.frame.uz;
        const l=Math.hypot(dx,dz);
        dx/=-l;dz/=-l;
        const p=[(pa[0]+pb[0])/2,(pa[1]+pb[1])/2],along=(q,u)=>dot([q.frame.at(u,0)[0]-p[0],q.frame.at(u,0)[1]-p[1]],[dx,dz]);
        const back=(along(a,-a.frame.hu)+along(b,-b.frame.hu))/2,rear=(along(a,-a.frame.hu-a.rear)+along(b,-b.frame.hu-b.rear))/2;
        sides.set(key,{key,p,d:[dx,dz],start:back-2.2,end:rear,houses:[a,b]});
        corners.set(key,add(p,[dx,dz],rear));
      }
      side.key=key;
    } else {
      const key=`${h.key}/${s}`,reach=Math.max(.6,side.reach),[px,pz]=h.frame.at(0,s*(h.frame.hv+reach)),d=[-h.frame.ux,-h.frame.uz];
      sides.set(key,{key,p:[px,pz],d,start:h.frame.hu-2.2,end:h.frame.hu+h.rear,houses:[h],kind:side.kind});
      corners.set(key,add([px,pz],d,h.frame.hu+h.rear));
      side.key=key;
    }
  }
  return {corners,sides};
}

/** Back-to-back lots share one rear line: later corners slide onto an earlier neighbour's line. */
export function joinRears(houses,{corners}) {
  const lines=[];
  for (const h of houses) {
    const a=corners.get(h.sides['-1'].key),b=corners.get(h.sides['1'].key),l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    h.rearLine=null;
    if (l<3) continue;
    const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    let shared=null;
    for (const q of lines) {
      const c=dx*q.dx+dz*q.dz,off=(m[0]-q.a[0])*-q.dz+(m[1]-q.a[1])*q.dx,t=(m[0]-q.a[0])*q.dx+(m[1]-q.a[1])*q.dz;
      if (Math.abs(c)>.94 && Math.abs(off)<5 && t>-l*.5 && t<q.l+l*.5) {shared=q;break;}
    }
    if (shared) {
      for (const p of [a,b]) {const t=(p[0]-shared.a[0])*shared.dx+(p[1]-shared.a[1])*shared.dz;p[0]=shared.a[0]+shared.dx*t;p[1]=shared.a[1]+shared.dz*t;}
    }
    h.rearLine={a,b,shared};
    const k=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
    lines.push({h,a:a.slice(),b:b.slice(),l:k,dx:(b[0]-a[0])/k,dz:(b[1]-a[1])/k});
  }
}

/** Where a fence run from `start` toward `aim` first meets the real outline (a box round the house is not its wall), or null. */
export function meetWall(start,aim,ring) {
  const dx=aim[0]-start[0],dz=aim[1]-start[1],l=Math.hypot(dx,dz) || 1,ex=start[0]+dx/l*(l+4.5),ez=start[1]+dz/l*(l+4.5);
  let best=null;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],rx=ex-start[0],rz=ez-start[1],sx=b[0]-a[0],sz=b[1]-a[1],k=rx*sz-rz*sx;
    if (Math.abs(k)<1e-9) continue;
    const t=((a[0]-start[0])*sz-(a[1]-start[1])*sx)/k,q=((a[0]-start[0])*rz-(a[1]-start[1])*rx)/k;
    if (t>0 && t<=1 && q>=0 && q<=1 && (!best || t<best)) best=t;
  }
  return best===null?null:[start[0]+(ex-start[0])*best,start[1]+(ez-start[1])*best];
}

/** -> [run]. fencedBy(h) decides; evidence(a,b) 0.. nudges it; skip(x,z) leaves gaps; room(points) -> [[s0,s1]] the stretches a fence may stand on. */
export function planFences(houses,region,{evidence,skip,room=null}) {
  const [share,styles]=CUSTOM[region.biome] ?? CUSTOM.midwest,lots=lotLines(houses);
  joinRears(houses,lots);
  for (const h of houses) {
    const random=rng(hashString(h.key)),block=hashPoint(Math.round((h.fix ?? [h.frame.x])[0]/90),Math.round((h.fix ?? [0,h.frame.z])[1]/90),17)/4294967296;
    // Streets have habits: half of the choice is shared by the block.
    let p=share+(block-.5)*.35*(share<.9?1:.1);
    if (h.rearLine) p+=Math.max(-.12,Math.min(.4,(evidence(h.rearLine.a,h.rearLine.b)-3)*.07));
    if (h.hasPool) p+=.6;
    if (h.rearKind==='road') p+=.25;
    if (h.rear<4) p-=.5;
    // Long, open grounds seldom close all four sides. Shared drives
    // serve a row as a whole. Preserve evidence of actual enclosures.
    const open=h.rearKind==='open' && Object.values(h.sides).some(s=>s.kind==='open');
    if (!h.hasPool && (open || h.multi) && !region.arid) p*=h.multi?.36:.55;
    h.fenced=random()<p && !h.shared;
    const pickBlock=block<.45?weighted(()=>(block*7)%1,styles):null;
    h.style=pickBlock ?? weighted(random,styles);
    if (h.rearKind==='road' && h.style==='chain' && !h.hasPool) h.style=region.arid?'block':'wood';
    if (open && !h.hasPool && h.rear>=12 && region.biome==='mountain') h.style='rail';
    if (h.hasPool && h.style==='chain' && random()<.6) h.style='iron';
    h.colour=FINISH[h.style][Math.floor((h.style==='block'?block*1.99:random())*FINISH[h.style].length)] ?? FINISH[h.style][0];
  }
  const runs=[],built=[];
  const make=(h,points,gate=null,swing=null)=>{
    // It stops short of drives, walks and whatever else stands in the line, and goes on beyond.
    const parts=room?room(points):null;
    for (const part of parts?parts.map(([a,b])=>({points:slice(points,a,b),whole:b-a>pointsLength(points)-.7})):[{points,whole:true}]) {
      if (part.points.length<2) continue;
      const run=runFence({points:part.points,style:h.style,height:h.style==='chain'?1.2:undefined,colour:h.colour,gate:part.whole?gate:null,skip});
      if (run) {for (const g of run.gates) g.swing=swing;runs.push(run);}
    }
  };
  for (const h of houses) if (h.fenced && h.rearLine) {
    const {a,b}=h.rearLine,l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;
    // Only the stretches nobody has built yet.
    const n=Math.max(1,Math.round(l/.8)),open=[];
    for (let k=0;k<=n;k++) {const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;open.push(!built.some(q=>Math.abs(q.dx*dx+q.dz*dz)>.94 && lineDistance(x,z,[q.a,q.b])<.5));}
    for (let k=0;k<=n;) {
      if (!open[k]) {k++;continue;}
      let e=k;
      while (e<n && open[e+1]) e++;
      if (e-k>1) make(h,[[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],[a[0]+(b[0]-a[0])*e/n,a[1]+(b[1]-a[1])*e/n]]);
      k=e+1;
    }
    built.push({a,b,dx,dz});
  }
  for (const line of lots.sides.values()) {
    const owner=line.houses.find(h=>h.fenced);
    if (!owner || line.end-line.start<2.5) continue;
    const corner=lots.corners.get(line.key),start=add(line.p,line.d,line.start);
    if (dot([corner[0]-start[0],corner[1]-start[1]],line.d)>1.5) make(owner,[start,corner]);
    // Return to the house wall, with a gate on one side.
    for (const h of line.houses) if (h.fenced) {
      const [u,v]=h.frame.local(...start),s=Math.sign(v) || 1,edge=s*h.frame.hv,at=Math.max(-h.frame.hu+.3,Math.min(h.frame.hu-.5,u));
      if (Math.abs(v)-h.frame.hv<.5 || Math.abs(u-at)>4) continue;
      const wall=meetWall(start,h.frame.at(u,edge),h.building.outer);
      if (Math.abs(u)>h.frame.hu || !wall) continue;
      make(h,[start,wall],Math.abs(v)-h.frame.hv>1.9?{at:.62,width:1}:null,[-h.frame.ux,-h.frame.uz]);
    }
  }
  return runs;
}
