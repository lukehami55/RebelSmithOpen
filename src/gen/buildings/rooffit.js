// Chooses roof pieces for a set of wings so they agree with measured planes: ridge
// axis, gable or hip at each end, shed, pitch and eave from a small catalogue, then
// cross gables and dormers for what is still unexplained.
import {solid,heightAt,within,envelope,SIDE} from './roof.js';
import {roofSamples} from './read.js';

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
const snapSlope=t=>Math.max(2/24,Math.min(1.6,Math.round(t*24)/24));
function median(list) {
  if (!list.length) return null;
  list.sort((a,b)=>a-b);
  return list[list.length>>1];
}
const centre=poly=>{let u=0,v=0;for (const p of poly) {u+=p[0];v+=p[1];}return [u/poly.length,v/poly.length];};

/** -> {solids, before, after}. `finish(s)` resets overhangs once a piece has been chosen. */
export function fitRoofs(solids,obs,finish) {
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
    let pick=null;
    for (const k of [0,1]) {
      const lo=s.rect[k]+2.6,hi=s.rect[k+2]-2.6,tried=[];
      for (const p of obs.planes) for (const e of [Math.min(...p.poly.map(q=>q[k])),Math.max(...p.poly.map(q=>q[k]))]) {
        if (p.area<5 || e<lo || e>hi || tried.some(t=>Math.abs(t-e)<.7) || tried.length>6) continue;
        tried.push(e);
        const ra=s.rect.slice(),rb=s.rect.slice();
        ra[k+2]=e;rb[k]=e;
        const a=bestPiece(solid({...s,rect:ra}),mine.filter(q=>q[k]<e),slopes,obs),b=bestPiece(solid({...s,rect:rb}),mine.filter(q=>q[k]>=e),slopes,obs);
        if (!a || !b || a.n<6 || b.n<6) continue;
        const c=(a.cost*a.n+b.cost*b.n)/(a.n+b.n);
        if (whole && c<whole.cost*.75 && c<whole.cost-.09 && (!pick || c<pick.c)) pick={c,a,b,k};
      }
    }
    if (!pick) continue;
    // The larger part keeps the identity other pieces refer to.
    const big=pick.a.n>=pick.b.n?pick.a.s:pick.b.s,small=big===pick.a.s?pick.b.s:pick.a.s,after=big===pick.a.s;
    const trial=current.slice();
    // Two halves of one wall-to-wall roof at about one eave meet at the cut with no eave, gutter or hip there.
    const level=small.eave>=big.eave-.3,toSmall=pick.k?(after?1:3):(after?0:2),toBig=(toSmall+2)%4;
    trial[i]=level?solid({...big,joins:[...(big.joins ?? []),toSmall]}):big;
    trial.push(solid({...small,main:false,parent:i,side:toSmall,buried:level?null:toBig,joins:level?[toBig]:[]}));
    const k=cost(trial,samples);
    if (k<best-.04) {best=k;current=trial;}
  }
  const order=current.map((s,i)=>i).filter(i=>current[i].walls && !current[i].decor);
  for (let pass=0;pass<2;pass++) for (const i of order) {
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
    const others=current.filter((_,j)=>j!==i),rest=samples.map(([u,v])=>top(others,u,v)),own=samples.map(([u,v])=>within(s,u,v,.02));
    let total=0;
    for (const q of samples) total+=q[3];
    for (const o of options) {
      let c=solid({...s,hip:[false,false],...o,eave:0});
      const h=samples.map(([u,v],n)=>own[n]?heightAt(c,u,v):0),r=[];
      samples.forEach((q,n)=>{if (own[n]) r.push(q[2]-h[n]);});
      const eave=Math.max(1.9,Math.min(obs.ridge,median(r)));
      let sum=0;
      samples.forEach((q,n)=>{
        const t=own[n]?Math.max(rest[n],h[n]+eave):rest[n];
        sum+=q[3]*(t===-Infinity?CAP*.6:Math.min(CAP,Math.abs(q[2]-t)));
      });
      c=null;
      const k=sum/total+(o.type==='shed'?.06+(span>4.2?.05:0):0)+(o.hip && o.hip[0]!==o.hip[1]?.008:0);
      if (k<best-.004) {best=k;current=current.slice();current[i]=solid({...s,hip:[false,false],...o,eave});}
    }
  }
  current=current.map((s,i)=>order.includes(i)?finish(solid({...s,hipped:s.type==='gable' && Boolean(s.hip?.[0] || s.hip?.[1])})):s);
  // Nothing that never shows.
  const seen=new Set(envelope(current.filter(s=>s.walls)).map(q=>current.filter(s=>s.walls)[q.solid]));
  if (current.every(s=>s.walls)) current=drop(current,seen);
  for (const g of crossGables(current,obs)) {
    const trial=[...current,g],k=cost(trial,samples);
    if (k<best*.965 && current.length<14) {best=k;current=trial;}
  }
  return {solids:current,before,after:best};
}

function drop(solids,seen) {
  const keep=solids.map((s,i)=>i===0 || seen.has(s)),at=[];
  let n=0;
  for (const k of keep) at.push(k?n++:-1);
  return solids.filter((_,i)=>keep[i]).map(s=>s.parent>0?solid({...s,parent:at[s.parent]>=0?at[s.parent]:0}):s);
}

// The catalogue piece that suits one rectangle's own samples best.
function bestPiece(s,mine,slopes,obs) {
  if (mine.length<5) return null;
  let best=null;
  for (const slope of slopes) for (const axis of ['u','v']) for (const hip of [[false,false],[true,true],[true,false],[false,true]]) {
    // Height over the eave is the slope times the distance to the nearest sloping side.
    const [u0,v0,u1,v1]=s.rect,along=axis==='u',r=mine.map(([u,v,y])=>{
      let d=along?Math.min(v-v0,v1-v):Math.min(u-u0,u1-u);
      if (hip[0]) d=Math.min(d,along?u-u0:v-v0);
      if (hip[1]) d=Math.min(d,along?u1-u:v1-v);
      return y-slope*d;
    }),eave=Math.max(1.9,Math.min(obs.ridge,median(r.slice())));
    let sum=0;
    for (const d of r) sum+=Math.min(CAP,Math.abs(d-eave));
    if (!best || sum<best.sum-.01) best={sum,axis,hip,slope,eave};
  }
  return {s:solid({...s,type:'gable',rise:null,axis:best.axis,hip:best.hip,slope:best.slope,eave:best.eave}),cost:best.sum/mine.length,n:mine.length};
}

// Pairs of opposing planes standing above the model become gables across a slope.
function crossGables(solids,obs) {
  const out=[],left=obs.planes.filter(p=>p.pitch>=10 && p.area>3.5).map(p=>{
    const g=Math.hypot(p.a,p.b),[u,v]=centre(p.poly);
    const host=solids.findIndex(s=>s.walls && within(s,u,v,.1)),above=host<0?0:p.a*u+p.b*v+p.c-top(solids,u,v);
    return {p,g,du:p.a/g,dv:p.b/g,u,v,host,above};
  }).filter(q=>q.host>=0 && q.above>.28);
  const used=new Set();
  left.forEach((a,i)=>left.forEach((b,j)=>{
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
    const axis=alongU?'v':'u',r=h.rect,mid=(alongU?v0+v1:u0+u1)/2,hostMid=(alongU?r[1]+r[3]:r[0]+r[2])/2;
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
  }));
  return out;
}
export {SIDE,cost};
