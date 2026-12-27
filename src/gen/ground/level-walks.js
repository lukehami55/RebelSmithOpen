// A street and its walk are one level strip, however steep the ground beside it. Pure and local: two tiles agree along their edge.
import {samples,project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';

const STEP=1.5,REACH=6.5;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

export const street=e=>!(e.bridge || e.tunnel || e.freeway || e.link || !(e.half>=2) || !(e.points?.length>1) || /^(driveway|parking_aisle)$/.test(e.service ?? ''));
/** The places along a street and what lies at both its sides: read once, for the levelling and for the walls (o.sides keeps them). -> {list, sides:{-1,1}} */
export function streetSides(e,o) {
  let had=o.sides?.get(e);
  if (!had) {
    const list=samples(e.points,STEP);
    had={list,sides:{'-1':walkSide(e,list,-1,o,.4),1:walkSide(e,list,1,o,.4)}};
    o.sides?.set(e,had);
  }
  return had;
}
/** Along one side of a street, where the ground leaves its level: [{p,ux,uz (outward),edge: from the middle to the back of its walk}|null]. */
function walkSide(e,list,side,{surface,built,inside,height,edges},least) {
  // Paving beyond the street's own width is a turning place or a widening of it, unless another street runs there.
  const others=edges.filter(b=>b!==e && !b.bridge && !b.tunnel && b.points?.length>1 && overlaps(b.box,e.box,b.half+9)),theirs=(x,z)=>others.some(b=>overlaps(b.box,[x,z,x,z],b.half+1) && project(b.points,x,z).distance<b.half+.8);
  const at=list.map(p=>{
    const ux=-p.dz*side,uz=p.dx*side,x=p.x+ux*(e.half+3.5),z=p.z+uz*(e.half+3.5);
    if (!inside(x,z,5)) return null;
    const y=height(p.x+ux*(e.half-1),p.z+uz*(e.half-1));
    if (Math.max(Math.abs(height(x,z)-y),Math.abs(height(p.x+ux*(e.half+7),p.z+uz*(e.half+7))-y))<least) return null;
    const wide=surface(p.x+ux*(e.half+2.2),p.z+uz*(e.half+2.2))==='road';
    if (wide && theirs(p.x+ux*(e.half+2.2),p.z+uz*(e.half+2.2))) return null;
    let edge=e.half,shut=0,walked=false;
    for (let d=e.half-.25;d<e.half+(wide?REACH+6:REACH);d+=.25) {
      const px=p.x+ux*d,pz=p.z+uz*d,kind=surface(px,pz);
      // A shop stands on its walk: level up to its wall.
      if (built(px,pz)) {shut=d<edge+3?d-edge:0;break;}
      // Its own walk only: a second one beyond a strip of ground goes its own way, often down.
      if (kind==='sidewalk') walked=true;else if (walked && d>edge+.8) break;
      if (kind==='sidewalk' || kind==='road' && d<Math.min(edge+.6,e.half+(wide?12:3))) edge=d+.125;
    }
    return {p,ux,uz,edge,shut};
  });
  // A door's walk reads as a walk all the way to the house: the middle one of the neighbours says where the street's own walk ends.
  const middle=at.map((a,i)=>{
    if (!a) return null;
    const near=[];
    for (let k=Math.max(0,i-5);k<=Math.min(at.length-1,i+5);k++) if (at[k]) near.push(at[k].edge);
    return near.sort((p,q)=>p-q)[(near.length-1)>>1];
  });
  return at.map((a,i)=>{
    if (!a) return null;
    let s=0,n=0;
    for (let k=Math.max(0,i-3);k<=Math.min(at.length-1,i+3);k++) if (middle[k]!==null && Math.abs(middle[k]-middle[i])<.8) {s+=middle[k];n++;}
    return {...a,edge:s/n};
  });
}

/**
 * A street and its walk are one level strip, however steep the ground beside it: the bank begins behind the walk, not at the kerb. Along a
 * slope the survey smears the bank three metres into the street, and the walk became a chute and the kerb a wave.
 * Moves the nodes of the lattice between the outer lane and the back of the walk to what a walk may fall (6 %), eased along the street.
 */
export function levelWalks(out,{bounds:[w,n],side:N,step},o) {
  const {area}=o,moved=new Map(),inside=(x,z,k=1)=>x>area[0]+k && x<area[2]-k && z>area[1]+k && z<area[3]-k,give={...o,inside};
  const read=o.ground;
  for (const e of o.edges) {
    if (!street(e) || !overlaps(e.box,area,e.half+8)) continue;
    const {list,sides}=streetSides(e,give),d0=Math.max(e.half-1.8,e.half*.5),level=list.map(p=>[read(p.x-p.dz*d0,p.z+p.dx*d0),read(p.x+p.dz*d0,p.z-p.dx*d0)]);
    for (const side of [-1,1]) {
      // A node takes what the two places along the street on either side of it say, each by its nearness: where a tile begins to count them
      // makes no difference.
      const here=new Map();
      sides[side].forEach((a,i)=>{
        if (!a) return;
        let y=0,m=0;
        for (let k=Math.max(0,i-4);k<=Math.min(list.length-1,i+4);k++) {const c=1-Math.abs(k-i)/5;y+=(level[k][side>0?0:1]-level[i][side>0?0:1])*c;m+=c;}
        y=level[i][side>0?0:1]+(m?y/m:0);
        // (A kerb over a drop needs ground behind it.)
        const {p,ux,uz,edge}=a,last=edge+(a.shut?a.shut+1.3:o.height && y-o.height(p.x+ux*(edge+4),p.z+uz*(edge+4))>2?1.7:.7),far=last+2.6,cx=p.x+ux*(d0+far)/2,cz=p.z+uz*(d0+far)/2,r=(far-d0)/2+1.6;
        for (let j=Math.max(0,Math.ceil((cz-r-n)/step));j<=Math.min(N-1,Math.floor((cz+r-n)/step));j++) for (let c=Math.max(0,Math.ceil((cx-r-w)/step));c<=Math.min(N-1,Math.floor((cx+r-w)/step));c++) {
          const x=w+c*step,z=n+j*step,rx=x-p.x,rz=z-p.z,along=Math.abs(rx*p.dx+rz*p.dz),d=rx*ux+rz*uz;
          if (along>=STEP || d<=d0 || d>=far) continue;
          const k=j*N+c;
          if (d>edge+.4 && o.surface(x,z)==='road') continue;
          // Inside a hairpin the ground between its two legs belongs to the nearer one.
          if ((project(e.points,x,z)?.distance ?? d)<d-.4) continue;
          const fall=.05+.06*Math.min(d,last)-.06*d0,t=y+Math.max(-fall,Math.min(fall,out[k]-y)),q=1-smooth(last,far,d);
          const was=here.get(k) ?? {w:0,y:0,d},g=1-along/STEP+1e-6;
          was.w+=g;was.y+=(t-out[k])*q*g;
          here.set(k,was);
        }
      });
      // Two streets, or the two legs of a bend, may both reach it: the nearer one's.
      for (const [k,q] of here) if (!(moved.get(k)?.d<=q.d)) moved.set(k,{d:q.d,y:out[k]+q.y/q.w});
    }
  }
  for (const [k,m] of moved) out[k]=m.y;
}
