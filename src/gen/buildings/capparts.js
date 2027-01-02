// Roofs that are round about a middle: domes on drums, shells over a whole hall, and round auditoriums and apses under a skirt of slopes. Found in the
// survey by height falling with distance alike on all sides, and drawn as one smooth piece: eave + rise * share(distance / radius).
import {fromRing,intersect,offset,polygonRegion,subtract,toPolygons} from '../ground/clip.js';
import {area,cleanRing,inside} from './poly.js';
import {wholeMass} from './masses.js';

const TAU=Math.PI*2,turned=(a,b)=>((a-b)%TAU+TAU)%TAU;
/** share of the rise at t from 0 (middle) to 1 (eave). k: a slice of a ball, 1 its half; else a flat top as far as `a`, then one slope. */
export const capShare=({k,a},t)=>k?(Math.sqrt(Math.max(0,1-(k*t)**2))-Math.sqrt(1-k*k))/(1-Math.sqrt(1-k*k)):Math.min(1,(1-t)/(1-a));
const KINDS=[{k:.45},{k:.8},{k:.95},{k:1},{a:0},{a:.25},{a:.5},{a:.65}];
/** Where it bends, as shares of the radius: few for a skirt, more for a ball. */
export const capKnots=({k,a})=>k?[0,.18,.36,.54,.7,.84,.94,1]:a?[0,a,1]:[0,1];

/** Height of a cap at a place, its rim's beyond that. */
export const heightOf=(cap,x,z)=>cap.eave+cap.rise*capShare(cap,Math.min(1,Math.hypot(x-cap.x,z-cap.z)/cap.r));
/** Whether a place lies under it, or within `more` of it. One over a round end stops at a chord, `chord` from its middle towards `dir`. */
const under=(cap,x,z,more=0)=>cap.whole || Math.hypot(x-cap.x,z-cap.z)<cap.r+more && !(cap.span<5.5 && (x-cap.x)*cap.dir[0]+(z-cap.z)*cap.dir[1]<cap.chord-more);

/** Into how many straight pieces a side under a curved edge is cut, roof and wall alike. */
export const capSteps=len=>Math.max(1,Math.ceil(len/3.2));

const middle=list=>list.sort((a,b)=>a-b)[list.length>>1];
const circle=(a,b,c)=>{
  const d=2*(a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]));
  if (Math.abs(d)<1e-6) return null;
  const q=p=>p[0]*p[0]+p[1]*p[1],x=(q(a)*(b[1]-c[1])+q(b)*(c[1]-a[1])+q(c)*(a[1]-b[1]))/d,z=(q(a)*(c[0]-b[0])+q(b)*(a[0]-c[0])+q(c)*(b[0]-a[0]))/d;
  return {x,z,r:Math.hypot(a[0]-x,a[1]-z)};
};
/** Circles on which sides of the outline lie over a third of a turn and more, gaps allowed: [{x, z, r, turn, from, span}]. */
export function roundSides(ring) {
  const n=ring.length,out=[];
  if (n<7 || n>200) return out;
  for (let i=0;i<n;i++) for (let m=2;m<Math.min(n,14);m++) {
    const c=circle(ring[i],ring[(i+(m>>1))%n],ring[(i+m)%n]);
    if (!c || c.r>45 || c.r<2.5) continue;
    const near=Math.max(.25,c.r*.03),sides=[];
    let sum=0;
    for (let j=0;j<n;j++) {
      const p=ring[j],q=ring[(j+1)%n];
      if (Math.abs(Math.hypot(p[0]-c.x,p[1]-c.z)-c.r)>near || Math.abs(Math.hypot(q[0]-c.x,q[1]-c.z)-c.r)>near) continue;
      const at=Math.atan2(p[1]-c.z,p[0]-c.x),t=turned(Math.atan2(q[1]-c.z,q[0]-c.x),at),d=t>Math.PI?t-TAU:t;
      if (Math.abs(d)>.03 && Math.abs(d)<.95) {sides.push([d>0?at:at+d,Math.abs(d),Math.sign(d)]);sum+=d;}
    }
    const own=sides.filter(s=>s[2]===Math.sign(sum)).map(([a,w])=>[turned(a,0),w]).sort((p,q)=>p[0]-q[0]),turn=own.reduce((t,s)=>t+s[1],0);
    if (own.length<4 || turn<1.9) continue;
    let gap=0,from=own[0][0];
    own.forEach(([a,w],j)=>{const g=turned(own[(j+1)%own.length][0],a+w);if (g>gap && g<6.2) {gap=g;from=own[(j+1)%own.length][0];}});
    out.push({...c,turn,from,span:TAU-gap});
  }
  out.sort((a,b)=>b.turn-a.turn);
  return out.filter((a,i)=>!out.slice(0,i).some(o=>Math.hypot(o.x-a.x,o.z-a.z)<2.5)).slice(0,5);
}

const ball=(x,z)=>Math.hypot(x,z);
// The same over a square plan, six ways round: what is as near to one of these is a hip, not a dome.
const SQUARES=[0,15,30,45,60,75].map(d=>{const c=Math.cos(d*Math.PI/180),s=Math.sin(d*Math.PI/180);return (x,z)=>Math.max(Math.abs(x*c+z*s),Math.abs(z*c-x*s))*1.09;});
const LINES=Array.from({length:8},(_,i)=>{const c=Math.cos(i*Math.PI/8),s=Math.sin(i*Math.PI/8);return (x,z)=>Math.abs(x*c+z*s);});
/** How far cells lie from the best profile by `norm` about a middle. */
function spread(list,x,z,step,norm) {
  const rows=[];
  for (const p of list) {const d=norm(p[0]-x,p[1]-z);(rows[Math.round(d/step)]??=[]).push([d,p[2]]);}
  const knots=rows.filter(Boolean).map(q=>[q.reduce((t,p)=>t+p[0],0)/q.length,middle(q.map(p=>p[1]))]);
  let sum=0;
  for (const p of list) {
    const d=norm(p[0]-x,p[1]-z);
    let i=1;
    while (i<knots.length-1 && knots[i][0]<d) i++;
    const [a,u]=knots[i-1],[b,v]=knots[i] ?? knots[0],y=b-a<1e-6?u:u+(v-u)*Math.max(-.5,Math.min(1.5,(d-a)/(b-a)));
    sum+=Math.min(1.5,Math.abs(y-p[2]));
  }
  return {off:sum/list.length,knots};
}
/**
 * The kind, radius, eave and rise nearest to cells about x, z. radii: to try; beyond the rim lies the roof round it (base, the middle of what is seen there).
 * ball: whether a slice of a ball is likelier than a skirt, as over a full turn.
 */
function shaped(list,x,z,radii,step,ball) {
  let best=null;
  for (const r of radii) {
    const own=[],out=[];
    for (const p of list) {const d=Math.hypot(p[0]-x,p[1]-z);if (d<=r-step*.35) own.push([d/r,p[2]]);else if (d>r+step*.35) out.push(p[2]);}
    if (own.length<9) continue;
    const base=out.length>5?middle(out):null,rest=base===null?0:out.reduce((t,y)=>t+Math.min(3,Math.abs(y-base)),0);
    for (const kind of KINDS) {
      let st=0,sy=0,tt=0,ty=0;
      const n=own.length,T=own.map(([t])=>capShare(kind,t));
      own.forEach(([,y],i)=>{const t=T[i];st+=t;sy+=y;tt+=t*t;ty+=t*y;});
      const det=n*tt-st*st,rise=(n*ty-st*sy)/det,eave=(sy-rise*st)/n;
      if (det<1e-6 || rise<1.2 || base!==null && eave<base-1) continue;
      let near=0;
      own.forEach(([,y],i)=>{near+=Math.min(3,Math.abs(eave+rise*T[i]-y));});
      const off=(near+rest)/(n+(base===null?0:out.length)),score=off*(kind.k || !ball?1:1.3);
      if (!best || score<best.score) best={...kind,x,z,r,eave,rise,base,off,near:near/n,score,n};
    }
  }
  return best;
}

/**
 * obs: the survey of a building, cells and all. -> {x, z, r, eave, rise, k or a, base (the roof round it, or null), span, dir, chord (of one over a round end)}, heights
 * over the survey's ground, or null. What a square hip, a ridge or a step explains as well is none.
 */
export function capOf({cells,ground},ring,holes=[]) {
  const {x0,z0,step,cols,rows,y}=cells,H=new Float64Array(cols*rows).fill(NaN),all=[];
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const h=y[j*cols+i]-ground,x=x0+(i+.5)*step,z=z0+(j+.5)*step;
    if (h>2 && inside(x,z,ring) && !holes.some(q=>inside(x,z,q))) {H[j*cols+i]=h;all.push([x,z,h,i,j]);}
  }
  if (all.length<12) return null;
  const within=(x,z,r)=>all.filter(p=>Math.hypot(p[0]-x,p[1]-z)<=r),get=(i,j)=>i<0 || j<0 || i>=cols || j>=rows?NaN:H[j*cols+i],found=[];
  const square=(list,x,z,s,e)=>{let least=9;for (const q of SQUARES) for (const u of e) for (const v of e) least=Math.min(least,spread(list,x+u*step,z+v*step,s,q).off);return least;};
  // By the outline: a round end or side.
  for (const c of roundSides(ring)) {
    const own=within(c.x,c.z,c.r+.3).filter(p=>c.span>5.5 || Math.hypot(p[0]-c.x,p[1]-c.z)<step || turned(Math.atan2(p[1]-c.z,p[0]-c.x),c.from)<c.span);
    if (own.length<12) continue;
    const {off,knots}=spread(own,c.x,c.z,step,ball),drop=Math.max(...knots.map(q=>q[1]))-knots.at(-1)[1];
    if (drop<Math.max(1.2,.1*c.r) || off>Math.max(.35,.07*drop) || off>.75*Math.min(...LINES.map(q=>spread(own,c.x,c.z,step,q).off)) || off>.95*square(own,c.x,c.z,step,[0])) continue;
    const s=shaped(own,c.x,c.z,Array.from({length:6},(_,i)=>c.r*(1-i*.07)),step,c.span>5.5);
    if (!(s && s.near<Math.max(.55,.08*s.rise))) continue;
    const dir=c.from+c.span/2,cap={...s,span:c.span,dir:[Math.cos(dir),Math.sin(dir)],chord:c.r*Math.cos(c.span/2)};
    // Behind the round side it goes on as far back as the roof does.
    while (c.span<5.5 && cap.chord>-cap.r) {
      const row=within(c.x,c.z,cap.r).filter(p=>{const d=(p[0]-c.x)*cap.dir[0]+(p[1]-c.z)*cap.dir[1]-cap.chord;return d<0 && d>=-step;});
      if (row.length<3 || row.filter(p=>Math.abs(heightOf(cap,p[0],p[1])-p[2])<Math.max(1,.12*cap.rise)).length<.6*row.length) break;
      cap.chord-=step;
    }
    found.push(cap);
  }
  // Small and over the roof about it.
  const tops=all.filter(p=>{for (let b=-2;b<=2;b++) for (let a=-2;a<=2;a++) if (get(p[3]+a,p[4]+b)>p[2]) return false;return true;}).sort((a,b)=>b[2]-a[2]).slice(0,4);
  for (const p of tops) {
    const near=all.filter(q=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);return d>7 && d<12;});
    if (near.length<8) continue;
    const base=middle(near.map(q=>q[2]));
    if (p[2]-base<4) continue;
    let best=null;
    for (let u=-1;u<=1;u+=.25) for (let v=-1;v<=1;v+=.25) {const x=p[0]+u*step,z=p[1]+v*step,own=within(x,z,8),s=own.length>8 && spread(own,x,z,step*.75,ball);if (s && (!best || s.off<best.off)) best={...s,x,z,own};}
    if (!best || best.off>.14*(p[2]-base) || best.own.length<20) continue;
    // A lantern stands on the top by itself.
    const core=best.own.filter(q=>Math.hypot(q[0]-best.x,q[1]-best.z)<1.7).map(q=>q[2]),round=best.own.filter(q=>{const d=Math.hypot(q[0]-best.x,q[1]-best.z);return d>1.9 && d<3.8;}).map(q=>q[2]),lantern=core.length && round.length>3 && middle(core)-middle(round)>2.4?middle(core):0;
    const s=shaped(within(best.x,best.z,11).filter(q=>!lantern || Math.hypot(q[0]-best.x,q[1]-best.z)>1.9),best.x,best.z,[3,3.5,4,4.5,5,5.5,6,6.5,7,7.5,8,8.5,9],step,true);
    // Three times as high as its radius is a steeple.
    // High over the roof about it, what that roof does is no matter; but then it has to be rounder than it is square.
    const free=s?.eave-s?.base>3 && s.off>=.13*s.rise;
    if (!s || s.near>=Math.min(.9,.11*s.rise) || s.off>=.13*s.rise && !free || s.rise>=3*s.r) continue;
    // Round or square is asked of the cap alone: cells on the cliff round it say nothing. Where it has no cliff it may be the top of a larger hip.
    const own=within(best.x,best.z,s.r-step*.3).filter(q=>!lantern || Math.hypot(q[0]-best.x,q[1]-best.z)>1.9);
    const at=[-.5,0,.5],off=Math.min(...at.flatMap(u=>at.map(v=>spread(own,best.x+u*step,best.z+v*step,step*.75,ball).off))),hip=square(own,best.x,best.z,step*.75,at);
    // A cap over a wall, or over a roof that says nothing: of made-up domes 19 in 20 lie under 1.1 of what a square explains, of square hips 19 in 20 over it. One steeper than a ball is a cupola either way, and its few cells do not tell.
    if (s.n>19 && (s.rise>1.3*s.r?off<=Math.max(.045*s.rise,1.25*hip):free || s.eave-s.base>1.5?off<=1.1*hip:off<=.9*hip)) found.push({...s,lantern});
  }
  // Large: rings of cells about a middle, each of one height and lower than the last.
  const far=Math.ceil(40/step),rim=[];
  for (let b=-far;b<=far;b++) for (let a=-far;a<=far;a++) {const k=Math.round(Math.hypot(a,b));if (k<=far) (rim[k]??=[]).push([a,b]);}
  const wide=[];
  const arm=Math.max(2,Math.round(5/step));
  for (const [x,z,h,i,j] of all) {
    // Lower on both sides both ways, as no slope, deck or ridge is.
    if (!(2*h-get(i-arm,j)-get(i+arm,j)>.25 && 2*h-get(i,j-arm)-get(i,j+arm)>.25)) continue;
    let was=h,r=0,n=1;
    for (let k=1;k<=far;k++) {
      const v=[];
      for (const [a,b] of rim[k]) {const q=get(i+a,j+b);if (q===q) v.push(q);}
      if (v.length<rim[k].length*(k<3?.75:.5)) break;
      const m=middle(v),near=.45+.1*Math.max(0,was-m)+.02*k*step;
      if (m>was+.35 || was-m>step*2.2 || v.reduce((t,q)=>t+(Math.abs(q-m)<near),0)<.75*v.length || k*step>9 && h-m<.5) break;
      was=m;n+=v.length;r=k*step;
    }
    if (r>=6 && h-was>Math.max(1.2,.14*r)) wide.push({x,z,r,w:n*(h-was)});
  }
  wide.sort((a,b)=>b.w-a.w);
  for (const q of wide.slice(0,3)) {
    let best=null;
    for (const u of [-1,-.5,0,.5,1]) for (const v of [-1,-.5,0,.5,1]) {const x=q.x+u*step,z=q.z+v*step,own=within(x,z,q.r+step*.3),s=spread(own,x,z,step,ball);if (!best || s.off<best.off) best={...s,x,z,own};}
    const ys=best.knots.map(p=>p[1]),drop=Math.max(...ys)-ys.at(-1);
    if (best.off>.4 || drop<Math.max(1.2,.14*q.r) || ys.some((v,i)=>i && ys[i-1]-v>.6*drop) || best.off>.8*square(best.own,best.x,best.z,step,[-.5,0,.5])) continue;
    // As far out as the same curve holds; over the whole hall where it holds at the corners too.
    const end=Math.max(...ring.map(p=>Math.hypot(p[0]-best.x,p[1]-best.z)));
    let s=null;
    for (let r=q.r;r<=Math.min(45,end+.1);r+=step*.5) {const t=shaped(within(best.x,best.z,r+step*2.5),best.x,best.z,[r],step,true);if (t && t.near<.4) s=t;}
    const t=end<45 && shaped(all,best.x,best.z,[end+step],step,true);
    if (t && t.near<.45) s={...t,whole:true};
    if (s) {found.push(s);break;}
  }
  // Found two ways it is the nearer of the two; of several the largest.
  return found.filter(c=>!found.some(q=>q!==c && Math.hypot(q.x-c.x,q.z-c.z)<3 && q.score<c.score)).sort((a,b)=>b.n*b.rise-a.n*a.rise)[0] ?? null;
}

/**
 * The level square block a dome over sloped roofs stands on, as the survey met it: {box (in the frame of the building), y (over the survey's ground)} or null. It
 * grows from the dome outwards as long as each strip along a side is level with it.
 */
export function seatOf({cells,ground},cap,ring,frame) {
  if (cap.whole || cap.span<5.5 || !(cap.base>2)) return null;
  const {x0,z0,step,cols,rows,y}=cells,[cu,cv]=frame.local(cap.x,cap.z),all=[];
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const h=y[j*cols+i]-ground,x=x0+(i+.5)*step,z=z0+(j+.5)*step;
    if (h===h && Math.hypot(x-cap.x,z-cap.z)>cap.r+step*.3 && Math.abs(x-cap.x)+Math.abs(z-cap.z)<cap.r*6 && inside(x,z,ring)) {const [u,v]=frame.local(x,z);all.push([u-cu,v-cv,h]);}
  }
  // The corners beside the round foot say how high it is; the slopes about it are left out with what lies farther off.
  const near=all.filter(([u,v])=>Math.max(Math.abs(u),Math.abs(v))<cap.r+step);
  if (near.length<6) return null;
  const top=middle(near.map(q=>q[2])),level=q=>Math.abs(q[2]-top)<.8,to=[cap.r,cap.r,cap.r,cap.r],most=cap.r*1.9+2;
  const strip=(s,from,far)=>all.filter(q=>{const a=q[s%2]*(s<2?1:-1),b=q[1-s%2],l=(1-s%2);return a>from && a<=far && b<to[l] && b>-to[l+2];});
  if (near.filter(level).length<near.length*.7) return null;
  for (let more=true;more;) {
    more=false;
    for (let s=0;s<4;s++) {
      const q=strip(s,to[s],to[s]+step);
      if (to[s]+step<=most && q.length>2 && q.filter(level).length>=q.length*.7) {to[s]+=step;more=true;}
    }
  }
  const own=all.filter(([u,v])=>u<to[0] && u>-to[2] && v<to[1] && v>-to[3]);
  // It stands out: beyond two sides at the least the roof lies lower, or there is none.
  const out=[0,1,2,3].filter(s=>{const q=strip(s,to[s]+step*.5,to[s]+step*2.5);return q.length<3 || middle(q.map(p=>p[2]))<top-.9;});
  // Gentle slopes either way from a ridge are level for a while too.
  const fall=k=>{const n=own.length,m=own.reduce((t,q)=>t+Math.abs(q[k]),0)/n,h=own.reduce((t,q)=>t+q[2],0)/n;return own.reduce((t,q)=>t+(Math.abs(q[k])-m)*(q[2]-h),0)/own.reduce((t,q)=>t+(Math.abs(q[k])-m)**2,1e-6);};
  if (own.filter(level).length<own.length*.75 || Math.max(Math.abs(fall(0)),Math.abs(fall(1)))>.11 || out.length<2 || to.some(d=>d>=most)) return null;
  return {box:[cu-to[2],cv-to[3],cu+to[0],cv+to[1]],y:top};
}

const wayOf=(frame,u,v)=>{const [x,z]=frame.world(u,v),[a,b]=frame.world(0,0);return [x-a,z-b];};
/** The same cap once more at the other end of a building that has two alike, or null: where the outline repeats, and the survey met the same curve or nothing against it. */
export function twinOf({cells,ground},cap,ring,holes,frame) {
  if (cap.whole) return null;
  const {x0,z0,step,cols,rows,y}=cells,L=ring.map(p=>frame.local(...p)),mid=k=>(Math.min(...L.map(p=>p[k]))+Math.max(...L.map(p=>p[k])))/2,um=mid(0),vm=mid(1),[cu,cv]=frame.local(cap.x,cap.z);
  const share=(x,z,flip)=>{let n=0,k=0;for (let a=-1.3;a<=1.31;a+=.2) for (let b=-1.3;b<=1.31;b+=.2) {
    const [du,dv]=frame.localDir(a*cap.r,b*cap.r),[dx,dz]=wayOf(frame,du*flip[0],dv*flip[1]),p=inside(cap.x+a*cap.r,cap.z+b*cap.r,ring),q=inside(x+dx,z+dz,ring);
    if (p || q) {n++;if (p && q) k++;}
  }return n?k/n:0;};
  let best=null;
  for (const flip of [[-1,-1],[-1,1],[1,-1]]) for (let a=-2;a<=2;a+=.5) for (let b=-2;b<=2;b+=.5) {
    const u=(flip[0]<0?2*um-cu:cu)+a,v=(flip[1]<0?2*vm-cv:cv)+b,[x,z]=frame.world(u,v);
    if (Math.hypot(x-cap.x,z-cap.z)<cap.r*2.05) continue;
    const s=share(x,z,flip)-.004*Math.hypot(a,b);
    if (!best || s>best.s) best={s,x,z,flip};
  }
  if (!best || best.s<.8) return null;
  const own=[];
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const h=y[j*cols+i]-ground,x=x0+(i+.5)*step,z=z0+(j+.5)*step,d=Math.hypot(x-best.x,z-best.z);
    if (h>1.2 && d<cap.r-step*.3 && inside(x,z,ring) && !holes.some(q=>inside(x,z,q))) own.push(h-cap.eave-cap.rise*capShare(cap,d/cap.r));
  }
  if (own.length<Math.max(8,(cap.n ?? 20)*.45)) return null;
  const by=middle(own.slice()),near=own.reduce((t,v)=>t+Math.min(3,Math.abs(v-by)),0)/own.length;
  if (Math.abs(by)>1.5 || near>Math.max(.5,.12*cap.rise)) return null;
  const turn=([a,b])=>{const [u,v]=frame.localDir(a,b);return wayOf(frame,u*best.flip[0],v*best.flip[1]);};
  return {...cap,x:best.x,z:best.z,eave:cap.eave+by,base:cap.base,lantern:0,...(cap.dir?{dir:turn(cap.dir)}:{})};
}

const regionOf=s=>polygonRegion([{outer:s.ring,holes:s.holes ?? []}]),ringsOf=region=>toPolygons(region).map(p=>({ring:cleanRing(fromRing(p.outer),.05),holes:p.holes.map(h=>cleanRing(fromRing(h),.12)).filter(h=>h.length>2)})).filter(p=>p.ring.length>2);
/** Plan of the cap within the outline. */
function planOf(cap,ring,holes) {
  const all=polygonRegion([{outer:ring,holes}]);
  if (cap.whole) return all;
  // Over a round end the outline is the rim; square corners behind it a little farther out lie under the same eave.
  const R=cap.span<5.5?cap.r*1.15:cap.r+.1,n=Math.max(14,Math.min(28,Math.round(cap.r*TAU/3.7))),disc=Array.from({length:n},(_,i)=>[cap.x+Math.cos((i+.5)/n*TAU)*R,cap.z+Math.sin((i+.5)/n*TAU)*R]);
  const disk=polygonRegion([{outer:disc,holes:[]}]);
  if (!(cap.span<5.5)) return intersect(all,disk);
  const [c,s]=cap.dir,far=R+1,half=[[cap.chord,-far],[far,-far],[far,far],[cap.chord,far]].map(([a,b])=>[cap.x+a*c-b*s,cap.z+a*s+b*c]);
  return intersect(intersect(all,disk),polygonRegion([{outer:half,holes:[]}]));
}
/** The survey without the cap: what the rest of the building is read from. Slopes that lay in the cap are none of the rest's. frame: of the building. */
export function withoutCap(obs,cap,frame) {
  const {cells}=obs,y=Float32Array.from(cells.y),more=cells.step*.4;
  for (let j=0;j<cells.rows;j++) for (let i=0;i<cells.cols;i++) if (under(cap,cells.x0+(i+.5)*cells.step,cells.z0+(j+.5)*cells.step,more)) y[j*cells.cols+i]=NaN;
  const planes=obs.planes?.filter(q=>{const n=q.poly.length,[x,z]=frame.world(q.poly.reduce((t,p)=>t+p[0],0)/n,q.poly.reduce((t,p)=>t+p[1],0)/n);return !under(cap,x,z,more);}) ?? [],ys=[...y].filter(v=>v===v).sort((a,b)=>a-b);
  const all=planes.reduce((t,p)=>t+p.area,0),steep=planes.reduce((t,p)=>t+(p.pitch>=9?p.area:0),0),left=ys.length*cells.step**2;
  // A rest with no slopes of its own, or that planes hardly tell of, is one of flat decks.
  const flat=obs.flat || steep<.35*all || all<.4*left,ridge=ys.length?Math.min(obs.ridge,ys[Math.floor(ys.length*.97)]-obs.ground):obs.ridge;
  // Among flat decks the one about the cap runs on under it; else its place would count as unseen.
  if (flat || !obs.good) {const deck=(cap.base ?? ys[ys.length>>1]-obs.ground)+obs.ground;for (let j=0;j<cells.rows;j++) for (let i=0;i<cells.cols;i++) if (y[j*cells.cols+i]!==y[j*cells.cols+i] && cells.y[j*cells.cols+i]===cells.y[j*cells.cols+i]) y[j*cells.cols+i]=deck;}
  return {...obs,cells:{...cells,y},planes,flat,good:Boolean(obs.good),ridge:Math.max(ridge,Math.min(obs.eave,ridge)+.5),eave:Math.min(obs.eave,ridge)};
}
/** Sets the cap into the solids of a building of masses: {solids} -> solids, or null where its plan is none. */
export function setCap(solids,cap,ring,holes=[]) {
  // Taller than half round: cells on the rim met the wall below as well. That is a dome on a drum.
  if (cap.k && !cap.whole && cap.rise>cap.r) {const top=cap.eave+cap.rise,r=Math.max(2.5,cap.r*.87);cap={...cap,k:1,r,rise:r,eave:top-r};}
  const plan=planOf(cap,ring,holes),piece=ringsOf(plan).sort((a,b)=>Math.abs(area(b.ring))-Math.abs(area(a.ring)))[0];
  if (!piece || Math.abs(area(piece.ring))<20) return null;
  // The map draws the long curves of a shell with slips of a hand here and there.
  const own=cap.whole?cleanRing(piece.ring,.6):piece.ring,out=own.reduce((m,p)=>Math.max(m,Math.hypot(p[0]-cap.x,p[1]-cap.z)),0),at=d=>cap.eave+cap.rise*capShare(cap,Math.min(1,d/cap.r));
  const eave=Math.max(2.6,Math.min(...own.map(p=>at(Math.hypot(p[0]-cap.x,p[1]-cap.z))))),top=cap.eave+cap.rise,full=!cap.whole && !(cap.span<5.5);
  const s={...wholeMass(own,piece.holes,top,{rh:top-eave}),shape:'cap',cap:{x:cap.x,z:cap.z,r:cap.r,rise:cap.rise,eave:cap.eave,lantern:cap.lantern ?? 0,whole:Boolean(cap.whole),k:cap.k ?? 0,a:cap.a ?? 0},round:full?{x:cap.x,z:cap.z,r:out}:null,id:'cap'};
  const wide=offset(plan,.02),rest=[];
  for (const q of solids) for (const p of ringsOf(subtract(regionOf(q),wide))) {
    const A=Math.abs(area(p.ring))-p.holes.reduce((t,h)=>t+Math.abs(area(h)),0),w=wholeMass(p.ring,p.holes,q.y1);
    if (A>12 && w.span>1) rest.push({...q,ring:p.ring,holes:p.holes,area:A,span:w.span,length:w.length,box:w.box,id:`m${rest.length}`});
  }
  return [s,...rest].sort((p,q)=>q.area-p.area);
}
