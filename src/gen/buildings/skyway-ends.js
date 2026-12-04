// Where a skyway meets its buildings. Each end is carried along the walk to the first wall that stands across the whole
// width of it at walking height (a podium, a set-back tower, a lower wing are all walls if they reach that high), and a
// little into it. Read from the planned masses, the same ones the near and far buildings are drawn from.
import {inside} from './poly.js';
import {wallTop} from './massroof.js';

const REACH=26,INTO=.35,BAND=[.2,2.3];
const NOT=/^(canopy|carport|roof|shelter|kiosk)$/;

/** Planned masses near a box, absolute heights: [{ring, y0, y1, id}]. */
export function massesNear(plan,tile,box) {
  const out=[];
  for (const p of plan?.buildings ?? []) {
    const b=p.b,bb=b?.box;
    if (!bb || NOT.test(p.kind) || NOT.test(b.kind ?? '') || bb[0]>box[2]+REACH || bb[2]<box[0]-REACH || bb[1]>box[3]+REACH || bb[3]<box[1]-REACH) continue;
    // The floor as the walls stand on it, from five samples of the ground: mean, and no lower than 1.5 m under the highest.
    const ring=p.reg?.ring ?? b.outer,hs=[[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2],[bb[0]+.5,bb[1]+.5],[bb[2]-.5,bb[1]+.5],[bb[2]-.5,bb[3]-.5],[bb[0]+.5,bb[3]-.5]].map(([x,z])=>tile.height(x,z));
    const floor=Math.max(hs.reduce((a,v)=>a+v,0)/hs.length,Math.max(...hs)-1.5);
    if (p.parts?.solids?.length) for (const s of p.parts.solids) out.push({ring:s.ring,y0:floor+(s.y0 || 0),y1:floor+s.y1,id:p.id});
    else {
      const h=p.massing?.height || p.f?.tall || 6,top=p.massing?wallTop({...p,massing:{...p.massing,height:h}},floor):floor+h;
      out.push({ring,y0:floor+(b.minHeight || 0),y1:top,id:p.id});
    }
  }
  return out;
}

/** Distance along a ray from (x,z) to where it first enters ring (0 when it starts inside), or Infinity. */
export function entry(x,z,ux,uz,ring) {
  if (inside(x,z,ring)) return 0;
  let best=Infinity;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[j],b=ring[i],ex=b[0]-a[0],ez=b[1]-a[1],den=ux*ez-uz*ex;
    if (Math.abs(den)<1e-9) continue;
    const ax=a[0]-x,az=a[1]-z,t=(ax*ez-az*ex)/den,s=(ax*uz-az*ux)/den;
    if (t>=0 && s>=0 && s<=1 && t<best) best=t;
  }
  return best;
}

/**
 * Fits both ends of a skyway to the walls. points: centre line; W half width; floor: deck top.
 * -> {points, ends:[{t, at:[x,z], u:[ux,uz], top, met}]} (ends[0] at the first point); an end with no wall in reach stays.
 */
export function fitEnds(points,W,floor,masses) {
  const pts=points.map(p=>[p[0],p[1]]),L=pts.reduce((s,p,i)=>i?s+Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0,0),ends=[];
  const lo=floor+BAND[0],hi=floor+BAND[1],stand=masses.filter(m=>m.y0<=lo && m.y1>=hi);
  for (const first of [true,false]) {
    const list=first?pts.slice().reverse():pts,n=list.length,A=list[n-2],B=list[n-1],l=Math.hypot(B[0]-A[0],B[1]-A[1]);
    if (l<.3) {ends.push({met:false});continue;}
    const ux=(B[0]-A[0])/l,uz=(B[1]-A[1])/l,back=n===2?L/2:Math.min(l,L/2),O=[B[0]-ux*back,B[1]-uz*back];
    // Each line along the walk, edge to edge, to its first wall; the farthest of them is where the whole width is in.
    let T=-Infinity,top=Infinity;
    for (const o of [-W+.12,0,W-.12]) {
      const x=O[0]-uz*o,z=O[1]+ux*o;
      let t=Infinity,m=null;
      for (const s of stand) {const e=entry(x,z,ux,uz,s.ring);if (e>.5 && e<t) {t=e;m=s;}}
      if (t===Infinity) {T=Infinity;break;}
      if (t>T) T=t;
      top=Math.min(top,m.y1);
    }
    const met=T<back+REACH && T>Math.min(1.5,back*.5);
    if (met) {const t=T+INTO;list[n-1]=[O[0]+ux*t,O[1]+uz*t];}
    ends.push({met,t:met?T:back,at:met?[O[0]+ux*T,O[1]+uz*T]:B,u:[ux,uz],top});
    if (first) pts.splice(0,pts.length,...list.reverse());
  }
  return {points:pts,ends};
}

/** Lowest roof the two walls allow: the skyway's own roof should sit under the lower of the buildings it joins. */
export const roofRoom=ends=>Math.min(...ends.filter(e=>e.met).map(e=>e.top));
