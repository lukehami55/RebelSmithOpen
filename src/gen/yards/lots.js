// Lot lines without parcels: side lines run square off the street from the middle of the gap between two houses; the line behind a
// row is one line for the whole block, laid through the middles between the two rows of houses, not house by house. Both rows read the
// same middles, so they agree on it, and a run of fences comes out straight as real ones do.
import {pixelReader} from '../ground/pixels.js';

const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const add=(p,d,k)=>[p[0]+d[0]*k,p[1]+d[1]*k];

/** Where each house puts the line behind it: {x,z,ux,uz,sure}. */
function middles(houses) {
  return houses.filter(h=>h.rearFirm).map(h=>{const [x,z]=h.frame.at(-h.frame.hu-h.rear,h.rearAt ?? 0);return {x,z,ux:h.frame.ux,uz:h.frame.uz,id:h.key};});
}

/** How far along d from p the block's rear line lies, when the houses beside p say about `guess`. */
export function rearAt(list,p,d,guess) {
  let level=guess;
  for (let round=0;round<2;round++) {
    let w0=0,wt=0,wa=0,wtt=0,wta=0;
    for (const m of list) {
      const c=m.ux*d[0]+m.uz*d[1];
      if (Math.abs(c)<.88) continue;
      const x=m.x-p[0],z=m.z-p[1],a=x*d[0]+z*d[1],t=z*d[0]-x*d[1],off=a-level;
      if (Math.abs(t)>42 || Math.abs(off)>9) continue;
      const w=Math.exp(-((t/17)**2)-((off/4)**2));
      w0+=w;wt+=w*t;wa+=w*a;wtt+=w*t*t;wta+=w*t*a;
    }
    if (w0<.05) return level;
    // At the end of a row, with neighbours on one side only, a slant is half believed.
    const slope=Math.max(-.35,Math.min(.35,(w0*wta-wt*wa)/(w0*wtt-wt*wt+w0*w0*150)));
    level=(wa-slope*wt)/w0;
  }
  return level;
}

/** Shared corner points and side lines for every house. Symmetric in each pair, so both agree. */
export function lotLines(houses) {
  const corners=new Map(),sides=new Map(),list=middles(houses);
  for (const h of houses) for (const s of [-1,1]) {
    const side=h.sides[s],n=side.house,mutual=n && Object.entries(n.sides).find(([,q])=>q.house===h);
    if (mutual && n.frame.ux*h.frame.ux+n.frame.uz*h.frame.uz>.8) {
      const key=[h.key,n.key].sort().join('|');
      if (!sides.has(key)) {
        const [a,b]=[h,n].sort((p,q)=>p.key<q.key?-1:1),wall=(q,k)=>q.frame.at(0,k*q.frame.hv),ka=a===h?s:Number(mutual[0]),kb=b===n?Number(mutual[0]):s,pa=wall(a,ka),pb=wall(b,kb);
        let dx=a.frame.ux+b.frame.ux,dz=a.frame.uz+b.frame.uz;
        const l=Math.hypot(dx,dz);
        dx/=-l;dz/=-l;
        const p=[(pa[0]+pb[0])/2,(pa[1]+pb[1])/2],along=(q,u)=>{const [x,z]=q.frame.at(u,0);return (x-p[0])*dx+(z-p[1])*dz;};
        const back=[along(a,-a.frame.hu),along(b,-b.frame.hu)],firm=[a,b].filter(q=>q.rearFirm),own=(firm.length?firm:[a,b]).map(q=>along(q,-q.frame.hu-q.rear)),guess=own.reduce((t,v)=>t+v,0)/own.length;
        // Never nearer than a strip behind the deeper of the two houses.
        const end=Math.max(Math.max(...back)+2,rearAt(list,p,[dx,dz],guess));
        sides.set(key,{key,p,d:[dx,dz],start:(back[0]+back[1])/2-2.2,end,houses:[a,b]});
        corners.set(key,add(p,[dx,dz],end));
      }
      side.key=key;
    } else {
      const key=`${h.key}/${s}`,reach=Math.max(.6,side.reach),[px,pz]=h.frame.at(0,s*(h.frame.hv+reach)),d=[-h.frame.ux,-h.frame.uz],end=h.rearFirm?Math.max(h.frame.hu+2,rearAt(list,[px,pz],d,h.frame.hu+h.rear)):h.frame.hu+h.rear;
      sides.set(key,{key,p:[px,pz],d,start:h.frame.hu-2.2,end,houses:[h],kind:side.kind});
      corners.set(key,add([px,pz],d,end));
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
      // Side by side they share a corner already, and following one lot's slant along the row would lead astray.
      if ([-1,1].some(s=>[-1,1].some(k=>h.sides[s].key===q.h.sides[k].key))) continue;
      if (Math.abs(c)>.94 && Math.abs(off)<5 && t>-l*.5 && t<q.l+l*.5) {shared=q;break;}
    }
    if (shared) for (const p of [a,b]) {const t=(p[0]-shared.a[0])*shared.dx+(p[1]-shared.a[1])*shared.dz;p[0]=shared.a[0]+shared.dx*t;p[1]=shared.a[1]+shared.dz*t;}
    h.rearLine={a,b,shared};
    const k=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
    lines.push({h,a:a.slice(),b:b.slice(),l:k,dx:(b[0]-a[0])/k,dz:(b[1]-a[1])/k});
  }
}

const COARSE=[-2,-1.33,-.67,0,.67,1.33,2];
/**
 * What the survey and the photograph show along a line a..b, looking up to 2.5 m to both sides of it:
 * {survey: share of the line with something waist to head high standing on it and nothing 1.5 m to its sides (null: no survey),
 *  photo: how dark a thin straight line runs along it, in grey levels (a fence and its shadow; null: no photo),
 *  shift: where the survey shows it, metres to the left of a..b}
 */
export function lineSeen(tile,a,b,survey=true) {
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),out={survey:null,photo:null,shift:0,length:l};
  if (l<4) return out;
  const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,n=Math.max(6,Math.round(l*1.25)),v=survey && tile.lidar?.vehicles;
  if (v) {
    const [w,nn]=v.bounds,share=[];
    for (let off=-4;off<=4;off+=.5) {
      let s=0;
      for (let k=0;k<n;k++) {
        const t=l*(k+.5)/n,i=Math.floor(a[0]+dx*t-dz*off-w),j=Math.floor(a[1]+dz*t+dx*off-nn);
        if (i>=0 && j>=0 && i<v.cols && j<v.rows && v.car[j*v.cols+i]) s++;
      }
      share.push(s/n);
    }
    let best=8;
    for (const k of [7,9,6,10,5,11,4,12,3,13]) if (share[k]>share[best]) best=k;
    out.survey=share[best]-(share[best-3]+share[best+3])/2;
    if (out.survey>.35) out.shift=(best-8)/2;
  }
  if (tile.imagery) {
    const p=pixelReader(tile.imagery),light=(x,z)=>p.colour(x,z)?p.r*.3+p.g*.59+p.b*.11:NaN;
    for (const off of COARSE) {
      let s=0,c=0;
      for (let k=0;k<n;k++) {
        const t=l*(k+.5)/n,x=a[0]+dx*t-dz*off,z=a[1]+dz*t+dx*off,q=(light(x-dz*1.3,z+dx*1.3)+light(x+dz*1.3,z-dx*1.3))/2-light(x,z);
        if (q===q) {s+=clamp(q,-16,16);c++;}
      }
      if (c) out.photo=Math.max(out.photo ?? -9,s/c);
    }
  }
  return out;
}

/**
 * linesOf(tile)(survey) -> (h,lots) -> what shows on a house's own lines. A line is looked at from the nearest quarter metre, once a tile
 * however many readings of the lots hold it. survey: the laser survey is read too, and a side line that plainly stands a little to one
 * side moves there.
 */
export function linesOf(tile) {
  const seen=new Map(),Q=v=>Math.round(v*4)/4;
  return (survey=true)=>{
  const known=new Map(),look=(key,a,b)=>{
    let q=known.get(key);
    if (!q) {
      const c=[Q(a[0]),Q(a[1]),Q(b[0]),Q(b[1])],spot=`${survey} ${c}`;
      q=seen.get(spot);
      if (!q) seen.set(spot,q=lineSeen(tile,[c[0],c[1]],[c[2],c[3]],survey));
      known.set(key,q);
    }
    return q;
  };
  return (h,lots)=>{
    const out=[];
    for (const s of [-1,1]) {
      const line=lots.sides.get(h.sides[s].key),corner=lots.corners.get(line.key),first=!known.has(line.key),q=look(line.key,add(line.p,line.d,line.start+2.2),corner);
      out.push(q);
      if (!first || !q.shift) continue;
      const dx=-line.d[1]*q.shift,dz=line.d[0]*q.shift;
      line.p=[line.p[0]+dx,line.p[1]+dz];corner[0]+=dx;corner[1]+=dz;
    }
    if (h.rearLine) out.push(look(`${h.key} rear`,h.rearLine.a,h.rearLine.b));
    return out;
  };
  };
}
