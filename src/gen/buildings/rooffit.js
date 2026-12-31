// Chooses roof pieces for a set of wings so they agree with measured planes: ridge
// axis, gable or hip at each end, shed, pitch and eave from a small catalogue, then
// cross gables and dormers for what is still unexplained.
import {solid,roofPlanes,heightAt,within,envelope,ridgeLine,SIDE} from './roof.js';
import {roofSamples} from './read.js';
import {pointGables} from './frontgables.js';
import {massRoof} from './roofmasses.js';
import {closeEnds,keepUnder,runBack} from './roofends.js';

const CAP=1.3;
const top=(solids,u,v)=>{
  let h=-Infinity;
  for (const s of solids) if (s.walls && within(s,u,v,.02)) h=Math.max(h,heightAt(s,u,v));
  return h;
};
function cost(solids,samples) {
  let sum=0,n=0;
  for (const [u,v,y,w] of samples) {
    const h=top(solids,u,v);
    sum+=w*(h===-Infinity?CAP*.6:Math.min(CAP,Math.abs(y-h)));n+=w;
  }
  return n?sum/n:0;
}
export const snapSlope=t=>Math.max(2/24,Math.min(1.6,Math.round(t*24)/24));
function median(list) {
  if (!list.length) return null;
  const k=list.length>>1;
  // Finite numbers: the value a sort puts in the middle, found without sorting (a 0 and a -0 may trade places, and every caller
  // clamps the median to at least 1.9). Anything else is sorted as it always was. The list is reordered either way.
  for (let i=0;i<list.length;i++) if (list[i]-list[i]!==0) {list.sort((a,b)=>a-b);return list[k];}
  let lo=0,hi=list.length-1;
  while (lo<hi) {
    const pivot=list[(lo+hi)>>1];
    let i=lo,j=hi;
    while (i<=j) {
      while (list[i]<pivot) i++;
      while (list[j]>pivot) j--;
      if (i<=j) {const t=list[i];list[i]=list[j];list[j]=t;i++;j--;}
    }
    if (k<=j) hi=j;
    else if (k>=i) lo=i;
    else return list[k];
  }
  return list[k];
}
const centre=poly=>{let u=0,v=0;for (const p of poly) {u+=p[0];v+=p[1];}return [u/poly.length,v/poly.length];};

/**
 * Where the survey's ridges say a house stands against where its outline was drawn. Outlines traced from photographs lie a metre
 * or so off, by the lean of the picture, and a ridge beside the middle of its walls fits no plain roof: hips and stray gables
 * were chosen to make up for it. -> [du,dv], one or both 0 where no pair of slopes tells
 */
export function ridgeShift(solids,planes) {
  const best=[null,null];
  for (const s of solids) {
    if (!s.walls || s.decor || s.rot) continue;
    for (const k of [0,1]) {
      const up=[],down=[];
      for (const p of planes) {
        const along=k?p.b:p.a,across=k?p.a:p.b;
        if (p.pitch<9 || Math.abs(across)>.25*Math.abs(along)) continue;
        const c=centre(p.poly);
        if (within(s,c[0],c[1],.6)) (along>0?up:down).push({p,c});
      }
      for (const m of up) for (const n of down) {
        const a=k?m.p.b:m.p.a,b=k?n.p.b:n.p.a;
        if (Math.abs(a+b)>.2 || m.c[k]>n.c[k]) continue;
        // The ridge, at the middle of the pair's length.
        const o=(m.c[1-k]+n.c[1-k])/2,m0=(k?m.p.a:m.p.b)*o+m.p.c,n0=(k?n.p.a:n.p.b)*o+n.p.c,ridge=(n0-m0)/(a-b);
        const off=ridge-(s.rect[k]+s.rect[k+2])/2,weight=Math.min(m.p.area,n.p.area);
        if (Math.abs(off)<=1.9 && ridge>m.c[k] && ridge<n.c[k] && (!best[k] || weight>best[k].weight)) best[k]={off,weight};
      }
    }
  }
  return best.map(b=>b && Math.abs(b.off)>.15?b.off:0);
}
const moved=(planes,du,dv)=>planes.map(p=>({...p,c:p.c+p.a*du+p.b*dv,poly:p.poly.map(([u,v])=>[u-du,v-dv])}));

/**
 * -> {solids, before, after}. `finish(s)` resets overhangs once a piece has been chosen. `showy` is the side of a street front built
 * since 1980: nearly all of them wear small gables there, so weaker signs of one are enough. On `front`, the side to the street of a house of
 * any age, single returns tell the gables too small for a plane. next(u,v): does another building stand there.
 */
export function fitRoofs(solids,seen,finish,showy=null,front=showy,next=undefined) {
  let obs=seen,shift=null;
  const main=solids.find(s=>s.walls && !s.decor),[du,dv]=main && !main.rot?ridgeShift(solids,seen.planes):[0,0];
  if (du || dv) {
    // Taken only where the main roof is plainer for it.
    const slopes=[...new Set([main.slope,...seen.planes.filter(p=>p.pitch>=8).sort((a,b)=>b.area-a.area).slice(0,2).map(p=>snapSlope(Math.hypot(p.a,p.b)))])];
    const here=roofSamples(seen,(u,v)=>within(main,u,v,2)),score=(x,y)=>{
      const mine=here.map(([u,v,h,w])=>[u-x,v-y,h,w]).filter(q=>within(main,q[0],q[1],-.05));
      return bestPiece(main,mine,slopes,seen)?.cost ?? Infinity;
    };
    let least=score(0,0)-.03,pick=null;
    for (const [x,y] of du && dv?[[du,0],[0,dv],[du,dv]]:[[du,dv]]) {const c=score(x,y);if (c<least) {least=c;pick=[x,y];}}
    if (pick) shift=pick,obs={...seen,planes:moved(seen.planes,...pick),dots:seen.dots?.map(([u,v,y])=>[u-pick[0],v-pick[1],y])};
  }
  const walled=solids.filter(s=>s.walls),samples=roofSamples(obs,(u,v)=>walled.some(s=>within(s,u,v,-.15)));
  if (samples.length<14) return null;
  let current=solids.slice(),best=cost(current,samples);
  const before=best;
  const slopesIn=s=>{
    const found=[];
    for (const p of obs.planes) {
      if (p.pitch<8) continue;
      const [u,v]=centre(p.poly);
      if (within(s,u,v,.5)) found.push([Math.hypot(p.a,p.b),p.area]);
    }
    found.sort((a,b)=>b[1]-a[1]);
    const out=new Set(found.slice(0,2).map(f=>snapSlope(f[0])));
    out.add(s.slope);
    return [...out];
  };
  // A plain rectangle often hides a tall body and a lower garage: try cutting it where planes end.
  for (let i=0;i<current.length && current.length<7;i++) {
    const s=current[i];
    if (!s.walls || s.decor || s.rot) continue;
    const [u0,v0,u1,v1]=s.rect;
    if ((u1-u0)*(v1-v0)<60) continue;
    const mine=samples.filter(([u,v])=>within(s,u,v,-.05));
    if (mine.length<16) continue;
    const slopes=slopesIn(s),whole=bestPiece(s,mine,slopes,obs);
    // Costs are nonnegative. A split must improve the whole by more than .09.
    if (whole.cost<=.09) continue;
    let pick=null;
    for (const k of [0,1]) {
      const lo=s.rect[k]+2.6,hi=s.rect[k+2]-2.6,tried=[];
      for (const p of obs.planes) for (const e of [Math.min(...p.poly.map(q=>q[k])),Math.max(...p.poly.map(q=>q[k]))]) {
        if (p.area<5 || e<lo || e>hi || tried.some(t=>Math.abs(t-e)<.7) || tried.length>6) continue;
        tried.push(e);
        const ra=s.rect.slice(),rb=s.rect.slice();
        ra[k+2]=e;rb[k]=e;
        const left=[],right=[];
        for (const q of mine) (q[k]<e?left:right).push(q);
        if (left.length<6 || right.length<6) continue;
        const a=bestPiece({...s,rect:ra},left,slopes,obs),b=bestPiece({...s,rect:rb},right,slopes,obs);
        const c=(a.cost*a.n+b.cost*b.n)/(a.n+b.n);
        if (c<whole.cost*.75 && c<whole.cost-.09 && (!pick || c<pick.c)) pick={c,a,b,k};
      }
    }
    if (!pick) continue;
    // The larger part keeps the identity other pieces refer to.
    const big=pick.a.n>=pick.b.n?pick.a.s:pick.b.s,small=big===pick.a.s?pick.b.s:pick.a.s,after=big===pick.a.s;
    const trial=current.slice();
    // Two halves of one wall-to-wall roof at about one eave meet at the cut with no eave, gutter or hip there.
    const level=small.eave>=big.eave-.3,toSmall=pick.k?(after?1:3):(after?0:2),toBig=(toSmall+2)%4;
    trial[i]=solid(level?{...big,joins:[...(big.joins ?? []),toSmall]}:big);
    trial.push(solid({...small,main:false,parent:i,side:toSmall,buried:level?null:toBig,joins:level?[toBig]:[]}));
    const k=cost(trial,samples);
    if (k<best-.04) {best=k;current=trial;}
  }
  const refine=(passes,only=null)=>{
    const order=current.map((s,i)=>i).filter(i=>current[i].walls && !current[i].decor && (!only || only.has(i)));
    for (let pass=0;pass<passes;pass++) for (const i of order) {
      const s=current[i],mine=samples.filter(([u,v])=>within(s,u,v,-.1));
      if (mine.length<5) continue;
      const span=Math.min(s.rect[2]-s.rect[0],s.rect[3]-s.rect[1]);
      const options=[];
      for (const slope of slopesIn(s)) {
        for (const axis of ['u','v']) for (const hip of [[false,false],[true,true],[true,false],[false,true]]) options.push({axis,hip,slope,type:'gable'});
        if (span<6.5 || s.parent>=0) for (const rise of [0,1,2,3]) options.push({rise,slope,type:'shed'});
      }
      const under=obs.planes.filter(p=>{const [u,v]=centre(p.poly);return within(s,u,v,.3);}),level=under.filter(p=>p.pitch<6).reduce((a,p)=>a+p.area,0);
      if (level>.6*under.reduce((a,p)=>a+p.area,0) && level>6) options.push({type:'flat',slope:0});
      // Only this piece changes: the rest of the roof is sampled once.
      const toward=s.parent>=0 && Number.isInteger(s.side)?(s.side+2)%4:null;
      // A single slope is the exception, and so is a gable falling toward its parent (a valley there): unless the survey shows them.
      const over=obs.planes.filter(p=>overlap(p.poly,s.rect)>.3);
      const penalty=o=>(o.type==='shed'?(.06+(span>4.2?.05:0))*against(over,o.rise):0)+(o.type==='gable' && o.hip?HIP*unseenHips(s,o.axis,o.hip,obs.planes)+(o.hip[0]!==o.hip[1]?.008:0):0)+
        (toward!==null && o.type==='gable' && (o.axis==='u')===(toward%2===1)?.03*(1-against(over,toward)):0);
      let base=cost(current,samples)+penalty(s);
      const others=current.filter((_,j)=>j!==i),rest=samples.map(([u,v])=>top(others,u,v)),own=samples.map(([u,v])=>within(s,u,v,.02));
      let total=0;
      for (const q of samples) total+=q[3];
      // No walls, overhangs or bounds are needed until we have a winner.
      const h=new Array(samples.length),r=[];
      let winner=null;
      for (const o of options) {
        const fee=penalty(o);
        if (fee>=base-.004) continue;
        const c={planes:roofPlanes(s.rect,0,o,s.rot,s.cos,s.sin)};
        let j=0;
        for (let n=0;n<samples.length;n++) if (own[n]) {
          const q=samples[n];
          h[n]=heightAt(c,q[0],q[1]);
          r[j++]=q[2]-h[n];
        }
        const eave=Math.max(1.9,Math.min(obs.ridge,median(r)));
        let sum=0;
        for (let n=0;n<samples.length;n++) {
          const q=samples[n],t=own[n]?Math.max(rest[n],h[n]+eave):rest[n];
          sum+=q[3]*(t===-Infinity?CAP*.6:Math.min(CAP,Math.abs(q[2]-t)));
        }
        const k=sum/total+fee;
        if (k<base-.004) {base=k;winner={...o,eave};}
      }
      if (winner) current[i]=solid({...s,hip:[false,false],...winner});
    }
  };
  refine(2);
  best=cost(current,samples);
  // Strips of one roof: the outline gives wings, the survey may give one roof over them. Two pieces that share a whole edge, or one
  // inside another, become one piece when it explains the planes about as well (no valley or second ridge the survey does not show).
  const merged=new Set();
  for (let guard=0;guard<8;guard++) {
    const now=cost(current,samples);
    let pick=null;
    for (let i=0;i<current.length;i++) for (let j=i+1;j<current.length;j++) {
      const a=current[i],b=current[j],rect=plain(a) && plain(b)?unionOf(a.rect,b.rect):null;
      if (!rect) continue;
      const mine=samples.filter(([u,v])=>u>rect[0]-.05 && u<rect[2]+.05 && v>rect[1]-.05 && v<rect[3]+.05);
      const one=bestPiece({...a,rect,joins:[]},mine,[...new Set([...slopesIn(a),...slopesIn(b)])],obs,a.parent>=0 && Number.isInteger(a.side)?(a.side+2)%4:null);
      if (!one || one.n<8) continue;
      const trial=current.filter((_,k)=>k!==j).map(s=>s.parent===j?solid({...s,parent:i}):s.parent>j?solid({...s,parent:s.parent-1}):s);
      trial[i]=solid({...one.s,main:a.main,parent:a.parent,side:a.side,buried:a.buried,storeys:Math.max(a.storeys ?? 1,b.storeys ?? 1),low:a.low && b.low});
      const k=cost(trial,samples);
      if (k<now+.025 && (!pick || k<pick.k)) pick={k,trial,i,j};
    }
    if (!pick) break;
    current=pick.trial;
    for (const m of [...merged]) {merged.delete(m);if (m!==pick.j) merged.add(m>pick.j?m-1:m);}
    merged.add(pick.i);
  }
  if (merged.size) {refine(1,merged);best=cost(current,samples);}
  // Where the masses of the house do not follow the corners of its outline, the returns themselves say what they are.
  if (obs.dots) {
    const pitched=obs.planes.filter(p=>p.pitch>=8).sort((a,b)=>b.area-a.area),slopes=[...new Set([...pitched.slice(0,3).map(p=>snapSlope(Math.hypot(p.a,p.b))),current[0].slope])];
    const own=massRoof(current,solids,obs.dots,slopes,Math.max(obs.ridge,...obs.planes.map(p=>Math.max(...p.poly.map(q=>p.a*q[0]+p.b*q[1]+p.c)))));
    if (own) {current=own;best=cost(current,samples);}
  }
  // A single slope rising into its parent, or a ridge running at it, goes on until it meets the parent's roof (a long slope over a bump,
  // a cross gable joining the main roof at its valleys), not into a step or a gable wall at the outline.
  current.forEach((s,i)=>{
    const p=current[s.parent],toward=Number.isInteger(s.side)?(s.side+2)%4:null;
    if (!p || toward===null || !plain(s) || !(s.type==='shed' && s.rise===toward || s.type==='gable' && (s.axis==='u')===(toward%2===0))) return;
    const k=toward%2,dir=toward<2?1:-1,edge=s.rect[k+(dir>0?2:0)],mid=(s.rect[1-k]+s.rect[3-k])/2;
    // As far as the parent's ridge when it runs across the way in.
    const far=p.type==='gable' && (p.axis==='u')===(k===1)?(p.rect[k]+p.rect[k+2])/2:dir>0?p.rect[k+2]:p.rect[k];
    const others=current.filter((_,j)=>j!==i),at=d=>{const q=[0,0];q[k]=edge+dir*d;q[1-k]=mid;return q;},reach=(far-edge)*dir;
    // Remove a buried hip before intersecting. Beyond that hip its
    // extrapolated slope would meet the parent well short of the ridge.
    if (reach<=.05 || p.rot || s.rect[1-k]<p.rect[1-k]-.1 || s.rect[3-k]>p.rect[3-k]+.1) return;
    const hip=s.type==='gable' && s.hip?s.hip.map((h,n)=>h && n!==(dir>0?1:0)):s.hip;
    const ridge=solid({...s,hip}),gap=t=>heightAt(ridge,...at(t))-top(others,...at(t));
    // Never use a roof extension to fill a notch of open ground.
    if (!within(p,...at(.02),.08) || gap(0)<=.01) return;
    let lo=0,hi=Math.min(.25,reach);
    while (hi<reach && gap(hi)>0) {lo=hi;hi=Math.min(reach,hi+.25);}
    if (gap(hi)>.04) return;
    // End just under the receiving plane, not one sample before it.
    for (let j=0;j<6;j++) {
      const t=(lo+hi)/2;
      if (gap(t)>0) lo=t;else hi=t;
    }
    const rect=s.rect.slice();rect[k+(dir>0?2:0)]=edge+dir*hi;
    const trial=current.slice();trial[i]=solid({...s,rect,hip,buried:toward});
    if (cost(trial,samples)<cost(current,samples)+.01) current=trial;
  });
  // A single slope of a large roof that ends in the open leaves a bare wall as high as its rise. Clerestories of a few feet are built so; a wall of a whole
  // storey and more is nearly always half of a pair of slopes, the other half lost under a tree or cut off by the outline.
  if (obs.large) current.forEach((s,i)=>{
    const high=plain(s) && s.type==='shed'?bareWall(current,i):0;
    if (high<BARE) return;
    const pair=bestPiece({...s,joins:[]},samples.filter(([u,v])=>within(s,u,v,-.05)),slopesIn(s),obs);
    if (!pair) return;
    const trial=current.slice();trial[i]=solid({...pair.s,buried:null});
    if (cost(trial,samples)<cost(current,samples)+.05*(high-BARE)+.02) current=trial;
  });
  else current=keepUnder(current,closeEnds(current,obs.dots?.length>30?obs.dots:samples,solids,slopesIn(current[0]),next),(obs.ridge ?? Infinity)+1.3);
  const order=current.map((s,i)=>i).filter(i=>current[i].walls && !current[i].decor);
  current=current.map((s,i)=>order.includes(i)?finish(solid({...s,hipped:s.type==='gable' && Boolean(s.hip?.[0] || s.hip?.[1])})):s);
  // Nothing that never shows.
  const walls=current.filter(s=>s.walls),shows=new Set(envelope(walls).map(q=>walls[q.solid]));
  if (current.every(s=>s.walls)) current=drop(current,shows);
  best=cost(current,samples);
  for (const q of crossGables(current,obs,showy)) {
    const g=runBack(current,q);
    if (!g) continue;
    const trial=[...current,g],k=cost(trial,samples);
    if (k<best*(g.side===showy?.992:.965) && current.length<14) {best=k;current=trial;}
  }
  if (front!==null && obs.dots) current=[...current,...pointGables(current,obs.dots,front).slice(0,Math.max(0,14-current.length)).map(g=>runBack(current,g)).filter(Boolean)];
  return {solids:current,before,after:best,shift};
}

// A hip end is a slope that faces out over that end. Where the survey found none there, a hip only stands in for something else
// (a short ridge, a tree, an outline that is off); where it found one on a wide roof, a gable there is as wrong, a blank triangle
// three storeys high. 0 (as seen) .. 1 per end.
export function unseenHips(s,axis,hip,planes) {
  let fee=0;
  for (const n of [0,1]) {
    const k=axis==='u'?0:1,sign=n?-1:1,span=s.rect[3-k]-s.rect[1-k],full=.25*span**2;
    if (!hip[n] && span<=11) continue;
    let area=0;
    for (const p of planes) {
      const along=(k?p.b:p.a)*sign,across=k?p.a:p.b;
      if (p.pitch<8 || along<=0 || Math.abs(across)>.45*along) continue;
      const c=centre(p.poly);
      if (within(s,c[0],c[1],.5) && (n?c[k]>(s.rect[k]+s.rect[k+2])/2:c[k]<(s.rect[k]+s.rect[k+2])/2)) area+=p.area;
    }
    const shown=Math.min(1,area/(.4*full));
    fee+=hip[n]?1-shown:shown*Math.max(0,Math.min(1,(span-11)/4));
  }
  return fee;
}
const HIP=.05;

// A single slope is the exception, unless the survey shows nothing over the piece that falls the other way: 0 (one slope seen) .. 1.
function against(under,rise) {
  const [du,dv]=SIDE[rise];
  let all=0,back=0;
  for (const p of under) {
    if (p.pitch<8) continue;
    const g=Math.hypot(p.a,p.b);
    all+=p.area;
    if ((p.a*du+p.b*dv)/g<.5) back+=p.area;
  }
  return all<4?1:Math.min(1,back/all*2);
}
// How much of a plane's outline box and a rectangle cover each other: the larger of the two shares.
function overlap(poly,r) {
  const u0=Math.min(...poly.map(q=>q[0])),u1=Math.max(...poly.map(q=>q[0])),v0=Math.min(...poly.map(q=>q[1])),v1=Math.max(...poly.map(q=>q[1]));
  const both=Math.max(0,Math.min(u1,r[2])-Math.max(u0,r[0]))*Math.max(0,Math.min(v1,r[3])-Math.max(v0,r[1]));
  return both/Math.max(1e-6,Math.min((u1-u0)*(v1-v0),(r[2]-r[0])*(r[3]-r[1])));
}
const plain=s=>s.walls && !s.decor && !s.porch && !s.brow && !s.dormer && !s.rot;
/** One rectangle over two that share a whole edge, or the outer one of two where one lies inside the other; else null. */
export function unionOf(r,q,e=.4) {
  const box=[Math.min(r[0],q[0]),Math.min(r[1],q[1]),Math.max(r[2],q[2]),Math.max(r[3],q[3])];
  const holds=(x,y)=>y[0]>=x[0]-e && y[1]>=x[1]-e && y[2]<=x[2]+e && y[3]<=x[3]+e;
  if (holds(r,q)) return r.slice();
  if (holds(q,r)) return q.slice();
  for (const k of [0,1]) {
    const o=1-k;
    if (Math.abs(r[o]-q[o])<e && Math.abs(r[o+2]-q[o+2])<e && (Math.abs(r[k+2]-q[k])<e || Math.abs(q[k+2]-r[k])<e)) return box;
  }
  return null;
}

function drop(solids,seen) {
  const keep=solids.map((s,i)=>i===0 || seen.has(s)),at=[];
  let n=0;
  for (const k of keep) at.push(k?n++:-1);
  return solids.filter((_,i)=>keep[i]).map(s=>s.parent>0?solid({...s,parent:at[s.parent]>=0?at[s.parent]:0}):s);
}

const BARE=2.1;
/** How far the wall under the high edge of a single slope stands above its own eave and above any roof beside it. */
export function bareWall(solids,i) {
  const s=solids[i],others=solids.filter((_,j)=>j!==i),k=s.rise%2,dir=s.rise<2?1:-1,edge=s.rect[k+(dir>0?2:0)];
  let sum=0;
  for (const t of [.2,.5,.8]) {
    const at=d=>{const q=[0,0];q[k]=edge+dir*d;q[1-k]=s.rect[1-k]+t*(s.rect[3-k]-s.rect[1-k]);return q;};
    sum+=Math.max(0,heightAt(s,...at(0))-Math.max(s.eave,top(others,...at(.15)),top(others,...at(-.15))));
  }
  return sum/3;
}

// The catalogue piece that suits one rectangle's own samples best; with `rise`, a single slope up toward that side is tried too.
function bestPiece(s,mine,slopes,obs,rise=null) {
  if (mine.length<5) return null;
  // Selection reorders the values. Keep a separate copy for accumulating each
  // score in survey order, and reuse both arrays across the entire catalogue.
  const [u0,v0,u1,v1]=s.rect,r=new Array(mine.length),scratch=new Array(mine.length);
  let best=null;
  const fees=new Map();
  for (const axis of ['u','v']) for (const hip of [[false,false],[true,true],[true,false],[false,true]]) fees.set(axis+hip,mine.length*HIP*unseenHips(s,axis,hip,obs.planes));
  for (const slope of slopes) for (const axis of ['u','v']) for (const hip of [[false,false],[true,true],[true,false],[false,true]]) {
    // Height over the eave is the slope times the distance to the nearest sloping side.
    const along=axis==='u';
    for (let i=0;i<mine.length;i++) {
      const q=mine[i],u=q[0],v=q[1];
      let d=along?Math.min(v-v0,v1-v):Math.min(u-u0,u1-u);
      if (hip[0]) d=Math.min(d,along?u-u0:v-v0);
      if (hip[1]) d=Math.min(d,along?u1-u:v1-v);
      r[i]=scratch[i]=q[2]-slope*d;
    }
    const eave=Math.max(1.9,Math.min(obs.ridge,median(scratch)));
    let sum=fees.get(axis+hip);
    for (const d of r) sum+=Math.min(CAP,Math.abs(d-eave));
    if (!best || sum<best.sum-.01) best={sum,axis,hip,slope,eave};
  }
  if (rise!==null) for (const slope of slopes) {
    for (let i=0;i<mine.length;i++) {
      const q=mine[i],d=rise===0?q[0]-u0:rise===1?q[1]-v0:rise===2?u1-q[0]:v1-q[1];
      r[i]=scratch[i]=q[2]-slope*d;
    }
    const eave=Math.max(1.9,Math.min(obs.ridge,median(scratch)));
    let sum=0;
    for (const d of r) sum+=Math.min(CAP,Math.abs(d-eave));
    if (sum<best.sum-.01) best={sum,slope,eave,rise};
  }
  const shape=best.rise!==undefined?{type:'shed',rise:best.rise,axis:s.axis,hip:[false,false]}:{type:'gable',rise:null,axis:best.axis,hip:best.hip};
  return {s:{...s,...shape,slope:best.slope,eave:best.eave},cost:best.sum/mine.length,n:mine.length};
}

// Pairs of opposing planes standing above the model become gables across a slope.
function crossGables(solids,obs,showy) {
  const out=[],left=obs.planes.filter(p=>p.pitch>=10 && p.area>3.5).map(p=>{
    const g=Math.hypot(p.a,p.b),[u,v]=centre(p.poly);
    const host=solids.findIndex(s=>s.walls && within(s,u,v,.1)),above=host<0?0:p.a*u+p.b*v+p.c-top(solids,u,v);
    return {p,g,du:p.a/g,dv:p.b/g,u,v,host,above};
  }).filter(q=>q.host>=0 && q.above>(showy===null?.28:.2));
  const used=new Set(),pairs=[];
  left.forEach((a,i)=>left.forEach((b,j)=>pairs.push([a,i,b,j])));
  // Of a small gable the survey often holds one slope only, its other side too short of points: the ridge is where that slope ends.
  if (showy!==null) left.forEach((a,i)=>{
    const h=solids[a.host],U=Math.abs(a.du)>.93,k=U?0:1,front=showy%2?1:0;
    if (h.rot || k===front || !U && Math.abs(a.dv)<.93 || h.axis!==(U?'u':'v')) return;
    const mid=(h.rect[front]+h.rect[front+2])/2;
    if ((front?a.v:a.u)>mid!==(showy<2)) return;
    const s=(U?a.du:a.dv)>0?1:-1,at=a.p.poly.map(q=>q[k]),ridge=s>0?Math.max(...at):Math.min(...at),turn=q=>k?[q[0],2*ridge-q[1]]:[2*ridge-q[0],q[1]],[u,v]=turn([a.u,a.v]);
    if (u<h.rect[0] || u>h.rect[2] || v<h.rect[1] || v>h.rect[3]) return;
    const p={...a.p,a:k?a.p.a:-a.p.a,b:k?-a.p.b:a.p.b,c:a.p.c+2*ridge*(k?a.p.b:a.p.a),poly:a.p.poly.map(turn)};
    pairs.push([a,i,{...a,p,u,v,du:U?-a.du:a.du,dv:U?a.dv:-a.dv},left.length+i]);
  });
  pairs.forEach(([a,i,b,j])=>{
    if (j<=i || used.has(i) || used.has(j) || a.du*b.du+a.dv*b.dv>-.9 || Math.abs(a.g-b.g)>.22) return;
    const h=solids[a.host];
    if (h.rot) return;
    // Uphill directions point at each other across the ridge.
    const alongU=Math.abs(a.du)>.93,alongV=Math.abs(a.dv)>.93;
    if (!alongU && !alongV) return;
    const all=[...a.p.poly,...b.p.poly];
    const u0=Math.min(...all.map(p=>p[0])),u1=Math.max(...all.map(p=>p[0])),v0=Math.min(...all.map(p=>p[1])),v1=Math.max(...all.map(p=>p[1]));
    const width=alongU?u1-u0:v1-v0,depth=alongU?v1-v0:u1-u0;
    if (width<1.4 || width>13 || Math.hypot(a.u-b.u,a.v-b.v)>width || depth<.8) return;
    if (alongU?h.axis!=='u':h.axis!=='v') return;
    const axis=alongU?'v':'u',r=h.rect,mid=(alongU?v0+v1:u0+u1)/2,hostMid=ridgeLine(h);
    const side=alongU?(mid>hostMid?1:3):(mid>hostMid?0:2),slope=snapSlope((a.g+b.g)/2);
    let rect=[u0,v0,u1,v1];
    // Reach back to the host ridge; stop flush at the wall when close to it.
    const wall=[r[2],r[3],r[0],r[1]][side],edge=[u1,v1,u0,v0][side],flush=Math.abs(wall-edge)<1.1;
    if (side===0) {rect[0]=hostMid;rect[2]=flush?wall:Math.min(wall-.3,u1);}
    else if (side===2) {rect[2]=hostMid;rect[0]=flush?wall:Math.max(wall+.3,u0);}
    else if (side===1) {rect[1]=hostMid;rect[3]=flush?wall:Math.min(wall-.3,v1);}
    else {rect[3]=hostMid;rect[1]=flush?wall:Math.max(wall+.3,v0);}
    if (alongU) {rect[0]=Math.max(r[0],rect[0]);rect[2]=Math.min(r[2],rect[2]);} else {rect[1]=Math.max(r[1],rect[1]);rect[3]=Math.min(r[3],rect[3]);}
    const w=alongU?rect[2]-rect[0]:rect[3]-rect[1],d=alongU?rect[3]-rect[1]:rect[2]-rect[0];
    if (w<1.3 || d<.8) return;
    const ridge=Math.max(a.p.a*(u0+u1)/2+a.p.b*a.v+a.p.c,b.p.a*(u0+u1)/2+b.p.b*b.v+b.p.c);
    const ridgeY=alongU?ridge:Math.max(a.p.a*a.u+a.p.b*(v0+v1)/2+a.p.c,b.p.a*b.u+b.p.b*(v0+v1)/2+b.p.c);
    const eave=Math.max(flush?h.eave:1.9,ridgeY-slope*w/2),over=[.3,.3,.3,.3];
    over[(side+2)%4]=0;
    out.push(solid({rect,eave,slope,axis,type:'gable',hip:[false,false],over,storeys:h.storeys,decor:true,dormer:!flush,parent:a.host,side,walls:true}));
    used.add(i);used.add(j);
  });
  return out;
}
export {SIDE,cost};
