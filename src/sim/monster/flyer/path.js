// The ways the flyer flies: a stretch from where it is, as fast as it goes now, to a place and a pace there. Place, speed and push run on
// from one stretch to the next, so that nothing of it can jump. And how high it has to fly over the town along its road. Pure.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),AXES=['x','y','z'];

/** from {p,v,a}, to {p,v}: at(t,out) gives p, v and a, t seconds on. lift, aside: metres it goes higher in the middle than it would, and to the side. */
export function stretch(from,to,T,lift=0,aside=0) {
  const X=to.p.x-from.p.x,Z=to.p.z-from.p.z,L=Math.hypot(X,Z) || 1,sx=-Z/L*aside,sz=X/L*aside;
  const k=AXES.map(i=>{
    const p=from.p[i],v=from.v[i],a=from.a?.[i] ?? 0,q=to.p[i],w=to.v?.[i] ?? 0,h=q-p-v*T-a*T*T/2,g=(w-v-a*T)*T,c=-a*T*T;
    return [p,v,a/2,(10*h-4*g+c/2)/T**3,(-15*h+7*g-c)/T**4,(6*h-3*g+c/2)/T**5];
  });
  return {
    T,lift,aside,to,
    at(t,out={p:{},v:{},a:{}}) {
      const s=clamp(t,0,T),u=s/T,w=u*(1-u),e=1-2*u;
      AXES.forEach((i,n)=>{
        const [c0,c1,c2,c3,c4,c5]=k[n];
        out.p[i]=c0+s*(c1+s*(c2+s*(c3+s*(c4+s*c5))));
        out.v[i]=c1+s*(2*c2+s*(3*c3+s*(4*c4+s*5*c5)));
        out.a[i]=2*c2+s*(6*c3+s*(12*c4+s*20*c5));
      });
      // The rise over what stands between: nothing of it at either end, neither in height nor in speed.
      const b=64*w**3,bv=192*w*w*e/T,ba=64*(6*w*e*e-6*w*w)/T/T;
      out.p.y+=lift*b;out.v.y+=lift*bv;out.a.y+=lift*ba;
      if (aside) {out.p.x+=sx*b;out.p.z+=sz*b;out.v.x+=sx*bv;out.v.z+=sz*bv;out.a.x+=sx*ba;out.a.z+=sz*ba;}
      return out;
    },
  };
}

/** How far to the side it may go round something, and what a metre of that is worth in metres of height. */
const ASIDE=[0,18,-18,36,-36,58,-58],WIDER=[84,-84,112,-112],ROUND=.45;
/** The same, high enough: need(x,z): the least height there; down: the share of the way at its end on which it may come lower, up: at its
 *  beginning. Round a tower where that is less than over it; `toll`: what that came to. */
export function over(from,to,T,need,{down=0,up=0,most=160,wide=false}={}) {
  let best=null;
  for (const aside of wide?[...ASIDE,...WIDER]:ASIDE) {
    const plain=stretch(from,to,T,0,aside),lift=rise(plain,T,need,down,up),toll=lift+Math.abs(aside)*ROUND;
    if (!best || toll<best.toll) best={toll,lift,aside};
    if (toll<9) break;
  }
  return Object.assign(stretch(from,to,T,Math.min(most,best.lift),best.aside),{toll:best.toll});
}
/** The same for a way nothing waits for the end of: where a tower stands before it, it takes its time (up to `slack` times T) and swings out wider. */
export function round(from,to,T,need,{slack=1.9,...how}={}) {
  let path=over(from,to,T,need,how);
  for (const k of [1.35,slack]) {
    if (path.toll<30) break;
    const p=over(from,to,T*k,need,{...how,wide:true});
    if (p.toll<path.toll-4 || p.toll<path.toll+12 && p.lift+Math.abs(p.aside)>30) path=p; // as far, but not as hurried
  }
  return path;
}
function rise(plain,T,need,down,up) {
  const q={p:{},v:{},a:{}};let lift=0;
  for (let n=1;n<32;n++) {
    const u=n/32;
    if (u<up || u>1-down) continue;
    plain.at(u*T,q);
    const short=need(q.p.x,q.p.z)-q.p.y;
    if (short>0) lift=Math.max(lift,short/Math.max(.12,64*(u*(1-u))**3));
  }
  return lift;
}

/** The ways it may fall, of all there are (giant.js fallsFrom): it is no weight that brings a tower down, and between towers nobody would see it
 *  lie. So only over houses it can come down on, as long as that leaves two ways well apart and something to choose between. */
const LOWS=[30,45,62,90,130,190];
export function lowest(ways,apart=.85) {
  const wide=set=>set.some(a=>set.some(b=>Math.abs(Math.atan2(Math.sin(a.yaw-b.yaw),Math.cos(a.yaw-b.yaw)))>apart));let kept=null;
  for (const most of LOWS) {
    const set=ways.filter(w=>!(w.high>most));
    if (kept && most>62) break; // higher ones only where there is nothing else
    if (!wide(set)) continue;
    kept ??= set;
    if (set.some(w=>w.cost>0) && set.some(w=>w.cost!==set[0].cost)) return set;
  }
  return kept ?? ways;
}

/** And of those the ones the player sees it lie at the end of: see(yaw) 0..1, how much of it shows there. What there is to choose between is kept
 *  too: where every way in sight costs the same, the best seen of the others is added. Best seen first. */
export function sighted(ways,see,apart=.85) {
  const all=lowest(ways,apart);
  if (!see) return all;
  const gap=(a,b)=>Math.abs(Math.atan2(Math.sin(a.yaw-b.yaw),Math.cos(a.yaw-b.yaw))),list=all.map(w=>({...w,seen:see(w.yaw)})).sort((a,b)=>b.seen-a.seen);
  for (const least of [.6,.35]) {
    const set=list.filter(w=>w.seen>=least);
    if (!set.some(a=>set.some(b=>gap(a,b)>apart))) continue;
    const other=set.every(w=>w.cost===set[0].cost) && list.find(w=>w.cost!==set[0].cost && set.some(q=>gap(q,w)>apart));
    return other?[...set,other]:set;
  }
  return list;
}

/** Is that a choice: two ways well apart whose end the player sees? */
export const choice=(ways,least=.35,apart=.85)=>ways.some(a=>a.seen>=least && ways.some(b=>b.seen>=least && Math.abs(Math.atan2(Math.sin(a.yaw-b.yaw),Math.cos(a.yaw-b.yaw)))>apart));

/** Metres between two looks; how steeply its height may change along the road; the least height of its middle over the ground, and the most. */
const STEP=10,SLOPE=.28,LEAST=34,MOST=200;
/** Circles it can fly about its place on the road, metres; and how much height one metre less of it is worth. */
const RINGS=[38,28,18],WIDE=.8;
/** How far beside its road it may fly where the towers stand too close on it; what a metre of that is worth, and a metre more of it from one look to the next. */
const SIDES=[0,14,-14,28,-28,42,-42,56,-56],OFF=.35,TURNS=.6;

/**
 * How it flies along its road: for every stretch the height of its middle over the ground and how wide it may circle there, so that no roof
 * is in its way; how low it may hang there with its wings out; and how far beside the road all of that is (aside, to its x-dz). along(s) -> {x,z,dx,dz}, ground(x,z), top(x,z): metres. A generator.
 */
export function* profile(length,along,ground,top) {
  const count=Math.ceil(length/STEP)+3,high=new Float32Array(count),ring=new Float32Array(count),low=new Float32Array(count),aside=new Float32Array(count),looks=[];
  for (let i=0;i<count;i++) {
    const {x,z,dx=0,dz=1}=along(i*STEP),g=ground(x,z),row=[];
    for (const side of SIDES) {
      const px=x-dz*side,pz=z+dx*side,reach=[0,0,0,0,0]; // the highest within 12, 24, 36, 48 metres
      [[0,1],[12,6],[24,12],[36,18],[48,24]].forEach(([d,n],k)=>{for (let a=0;a<n;a++) reach[k]=Math.max(reach[k],top(px+Math.cos(a/n*6.283+k)*d,pz+Math.sin(a/n*6.283+k)*d)-g);if (k) reach[k]=Math.max(reach[k],reach[k-1]);});
      const within=d=>reach[Math.min(4,Math.ceil(d/12))],look={cost:Infinity,low:clamp(within(30)+12,26,MOST)};
      for (const r of RINGS) {const need=within(r+10)+12,h=clamp(need,LEAST,MOST),cost=h+Math.max(0,need-MOST)*3+(RINGS[0]-r)*WIDE+Math.abs(side)*OFF;if (cost<look.cost) Object.assign(look,{cost,high:h,ring:r});}
      row.push(look);
      yield;
    }
    looks.push(row);
  }
  // The cheapest line of all of them along the whole road, from its end back.
  const sum=looks.at(-1).map(q=>q.cost),next=[];
  for (let i=count-2;i>=0;i--) {
    const was=sum.slice();next[i]=[];
    SIDES.forEach((a,k)=>{let best=Infinity;SIDES.forEach((b,j)=>{const c=was[j]+Math.abs(a-b)*TURNS+(Math.abs(a-b)>15?1e4:0);if (c<best) {best=c;next[i][k]=j;}});sum[k]=looks[i][k].cost+best;});
  }
  for (let i=0,k=sum.indexOf(Math.min(...sum));i<count;k=next[i++]?.[k]) {const q=looks[i][k];high[i]=q.high;ring[i]=q.ring;low[i]=q.low;aside[i]=SIDES[k];}
  // It climbs before a tower, not at it.
  for (const h of [high,low]) for (let i=1;i<count;i++) {h[i]=Math.max(h[i],h[i-1]-SLOPE*STEP);const j=count-1-i;h[j]=Math.max(h[j],h[j+1]-SLOPE*STEP);}
  const read=list=>s=>{const k=clamp(s/STEP,0,count-1.001),i=Math.floor(k);return list[i]+(list[i+1]-list[i])*(k-i);};
  return {high:read(high),ring:read(ring),low:read(low),aside:read(aside)};
}
