// Water that goes over a step: the thin sheet that leaves the crest and drops to the lower water, and the white water where it
// lands. Both are the water's own surface (surface.js), of its own material: no draw and no shader of their own.
import {fixedOf} from '../../core/fixed.js';
import {lengthOf,samples} from '../../core/line.js';
import {hashPoint} from '../../core/rng.js';
import {overlaps} from '../../data/geography.js';
import {brinksOf} from './brink.js';
import {cragOf,cragged,shoulder,thins} from './crag.js';
import {CUT,lineOf} from './steps.js';
import {whiteSeen} from './white.js';

const PIECE=2,LONGEST=1.8,LEAST=.35,LOW=4.5,BUILT=6,LONG=220,ROWS=[-.35,0,.3,.55,.8,1],BROKEN=[-.35,0,.1,.22,.36,.52,.68,.84,1],held=new WeakMap();
export const HALF={dam:2.6,weir:.7,lock_gate:.45};
/** Half the width of what is built along a mapped line. */
export const halfOf=f=>f.half ?? (f.width>1 && f.width<40?f.width/2:HALF[f.kind] ?? .7);

/**
 * The water beside a piece of a line: {high, low, o, spill}. o: 1 or -1, the side it falls to; spill: it runs over the top. Water stands
 * against both sides of a weir, and of a low dam that is run over; a bank of earth has dry ground on its lower side, and a long dam
 * across a great river has gates.
 */
export function stepAt(plan,f,x,z,dx,dz,over=runsOver(plan,f)) {
  const half=halfOf(f),side=o=>{const px=x-dz*o,pz=z+dx*o;return plan.distance(px,pz)<-.5?plan.level(px,pz):NaN;},a=side(half+1.5),b=side(-half-1.5),both=Number.isFinite(a) && Number.isFinite(b);
  const up=both?a:side(half+10),down=both?b:side(-half-10),levels=[up,down].filter(Number.isFinite);
  if (!levels.length) return null;
  const high=Math.max(...levels),low=Math.min(...levels);
  return {high,low,half,both,o:up>down?-1:1,spill:both && high-low>LEAST && over};
}

/** A line cut into stretches of about `step` metres, none of which runs across a corner of it. */
export function stretches(points,step) {
  const out=[];
  let run=[points[0]];
  for (let i=1;i<points.length;i++) {
    run.push(points[i]);
    if (i<points.length-1) {
      const [a,b,c]=[points[i-1],points[i],points[i+1]],ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];
      if (Math.abs(ux*vz-uz*vx)<.17*Math.hypot(ux,uz)*Math.hypot(vx,vz) && ux*vx+uz*vz>0) continue;
    }
    const list=lengthOf(run)>.2?samples(run,step):[];
    out.push(...(out.length?list.slice(1):list));
    if (list.length) run=[points[i]];
  }
  return out;
}

const kept=new WeakMap();
/** Is a mapped line one that water runs over? All of it or none: a dam that stands high anywhere does not. */
function runsOver(plan,f) {
  if (f.kind==='weir') return true;
  if (f.kind!=='dam' || f.width>6 || lengthOf(f.points)>=LONG) return false;
  if (!kept.has(plan)) kept.set(plan,new Map());
  const known=kept.get(plan),key=f.points;
  if (!known.has(key)) {
    const list=samples(f.points,4);
    let most=0;
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],l=Math.hypot(b.x-a.x,b.z-a.z),s=l>.2?stepAt(plan,f,(a.x+b.x)/2,(a.z+b.z)/2,(b.x-a.x)/l,(b.z-a.z)/l,true):null;
      if (s) most=Math.max(most,s.high-s.low);
    }
    known.set(key,most<LOW);
  }
  return known.get(key);
}

// Where a line bends, two pieces meet on the line that halves the corner. arms: how far along itself and out from itself an end goes, to a metre out from the line.
function mitre(a,b) {
  const same=1+a.dx*b.dx+a.dz*b.dz,bend=(a.dz*b.dx-a.dx*b.dz)*a.o;
  if (same<.15) return;
  const far=Math.min(1,LONGEST*Math.sqrt(same/2)),turn=bend/same*far; // a sharp corner is cut short
  a.arms[1]=[turn,far];b.arms[0]=[-turn,far];a.turn[1]=turn;b.turn[0]=-turn;a.free[1]=b.free[0]=false;
  // One crest and one foot where they meet.
  const near=a.wild?Infinity:Math.max(1.5,(a.high-a.low)*.4);
  if (Math.abs(a.high-b.high)<near && Math.abs(a.low-b.low)<near) {a.tops[1]=b.tops[0]=(a.high+b.high)/2;a.feet[1]=b.feet[0]=(a.low+b.low)/2;}
}
const pieceOf=(s,x,z,dx,dz,l)=>({x,z,dx,dz,l,...s,run:.68*Math.sqrt(s.high-s.low),turn:[0,0],arms:[[0,1],[0,1]],free:[true,true],tops:[s.high,s.high],feet:[s.low,s.low]});

/** Every piece of falling water in a tile's window: [{x,z,dx,dz,l,high,low,half,o,run,turn}]. run: how far out it lands. */
export function fallsOf(tile,plan) {
  if (held.has(plan)) return held.get(plan);
  const out=[],gates=[];
  held.set(plan,out);
  for (const w of tile.vectors.works ?? []) {
    const f=/^(dam|weir)$/.test(w.kind) && overlaps(w.box,tile.padded)?lineOf(w):null;
    if (!f) continue;
    const list=stretches(f.points,PIECE);
    let last=null;
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],l=Math.hypot(b.x-a.x,b.z-a.z),x=(a.x+b.x)/2,z=(a.z+b.z)/2;
      if (l<.2) continue;
      const s=stepAt(plan,f,x,z,(b.x-a.x)/l,(b.z-a.z)/l);
      // No weir is that high: it stands at the edge of a fall over rock.
      const piece=s?.spill?pieceOf(f.kind==='weir' && s.high-s.low>BUILT?{...s,wild:true}:s,x,z,(b.x-a.x)/l,(b.z-a.z)/l,l):null;
      if (piece) out.push(piece);else if (s?.both && s.high-s.low>1) gates.push(pieceOf(s,x,z,(b.x-a.x)/l,(b.z-a.z)/l,l));
      if (piece && last?.o===piece.o) mitre(last,piece);
      last=piece;
    }
  }
  // Where no line is mapped nothing is built either: the water goes over the rock.
  const key=p=>p.map(v=>Math.round(v*50)).join(),starts=new Map(),ends=new Map();
  for (const pair of plan.found ?? []) {
    let [a,b]=pair;
    const {slim}=pair,l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,s=stepAt(plan,{kind:'weir',width:0,half:.3},x,z,dx,dz,true);
    if (!s?.spill) continue;
    // All of them the same way round, the lower water on one side: so each finds the next by where it ends.
    const piece=pieceOf({...s,o:1,wild:true,slim},x,z,dx*s.o,dz*s.o,l);
    if (s.o<0) [a,b]=[b,a];
    out.push(piece);starts.set(key(a),piece);ends.set(key(b),piece);
  }
  const pairs=[...ends].filter(([k,a])=>starts.has(k) && starts.get(k)!==a).map(([k,a])=>[a,starts.get(k)]),level=new Map([...ends.values()].map(f=>[f,[[f.high],[f.low]]]));
  // Beside a cliff one reading in a few is of rock: each takes the middle of its own and its neighbours'.
  for (const [a,b] of pairs) for (const k of [0,1]) {const v=k?'low':'high';level.get(a)[k].push(b[v]);level.get(b)[k].push(a[v]);}
  for (const [f,both] of level) {
    const [high,low]=both.map(v=>v.sort((p,q)=>p-q)[v.length>>1]);
    if (both[0].length>2 && high-low>LEAST) Object.assign(f,{high,low,run:.68*Math.sqrt(high-low),tops:[high,high],feet:[low,low]});
  }
  // Beside a bank the level above runs down into the one below within a few metres. The edge of a fall does not.
  for (let k=0;k<2;k++) for (const [a,b] of pairs) for (const [f,g] of [[a,b],[b,a]]) {const y=g.high-.35*(f.l+g.l)/2;if (y>f.high && f.high>f.low) Object.assign(f,{high:y,run:.68*Math.sqrt(y-f.low),tops:[y,y]});}
  const brooks=new Map();
  for (const f of level.keys()) if (f.slim) brooks.set(f.slim,[...(brooks.get(f.slim) ?? []),f]);
  for (const [at,list] of brooks) cascade(tile,at,list);
  for (const [a,b] of pairs) mitre(a,b);
  // Past an open end: does water go down there too, or is it the bank?
  const rocky=out.filter(f=>f.wild);
  for (const f of rocky) {f.wet=[-1,1].map(k=>plan.distance(...endOf(f,k,f.half+1,2))<-1);f.bank=[-1,1].map(k=>Math.max(0,-plan.distance(...endOf(f,k,0))));}
  out.brinks=brinksOf([...out,...gates]);
  const full=rocky.length?fullness(whiteSeen(tile,plan),plan):null;
  for (const f of rocky) {f.full=full;f.crag=cragged(tile,f);}
  return out;
}
/** The rock behind a tile's falls, for the kit of cliffs (rock/index.js), or null. */
export const cragsOf=(tile,plan)=>cragOf(fallsOf(tile,plan).filter(f=>f.crag),f=>strands(f,tile.origin));

/**
 * A brook seldom falls free: it comes down over ledges. Those of the survey, down the middle of it; where that shows a steep slide, a few of its
 * height. All pieces across it take them: steps [{u, top, foot}], u metres out from the line.
 */
function cascade(tile,at,list) {
  const mid=k=>list.map(f=>f[k]).sort((a,b)=>a-b)[list.length>>1],high=mid('high'),low=mid('low'),f=list[0],vx=-f.dz*f.o,vz=f.dx*f.o;
  for (const q of list) Object.assign(q,{high,low,tops:[high,high],feet:[low,low],run:.68*Math.sqrt(Math.max(0,high-low))});
  if (!tile.rawHeight || high-low<1.5) return;
  const y=[];
  for (let u=-7;u<=12;u++) {
    let least=Infinity;
    for (let k=-1.5;k<=1.5;k+=.75) least=Math.min(least,tile.rawHeight(at.x+vx*u-vz*k,at.z+vz*u+vx*k));
    y.push(Math.min(y.at(-1) ?? high,high,Math.max(low,least)));
  }
  let a=0,b=y.length-1;
  while (a<b && y[a+1]>high-.35) a++;
  while (b>a && y[b-1]<low+.2) b--;
  const steps=[];
  for (let i=a;i<b;i++) {
    if (y[i]-y[i+1]<.8) continue;
    let j=i+1;
    while (j<b && y[j]-y[j+1]>=.8) j++;
    steps.push({u:i+(j-i)*.35-a,top:y[i],foot:y[j],slide:j-i>2 && y[i]-y[j]<(j-i)*1.5});i=j-1;
  }
  // A slide, or a few metres of it between two ledges: no survey of a metre shows how it is broken.
  const sheer=steps.reduce((s,q)=>s+(q.slide?0:q.top-q.foot),0),long=b-a;
  if (sheer<(high-low)*.6 && long>3) {
    // The steeper, the fewer; no two alike, and the same for whoever looks.
    const p=fixedOf(at.x,at.z,tile.origin),n=Math.max(2,Math.min(4,Math.round(long/(2+1.7*(high-low)/long)))),share=Array.from({length:n},(_,k)=>.35+1.9*noise([p[0]+k*23,p[1]],2.3,20)),sum=share.reduce((a,b)=>a+b,0);
    const read=v=>{const i=Math.min(y.length-2,Math.floor(v));return y[i]+(y[i+1]-y[i])*(v-i);};
    steps.length=0;
    let from=a;
    for (let k=0;k<n;k++) {
      const to=from+long*share[k]/sum,top=read(from),foot=read(to);
      if (top-foot>.35) steps.push({u:from-a,top,foot:top+(foot-top)*(.97-.35*noise([p[0],p[1]+k*23],2.3,21))});
      from=to;
    }
  }
  if (steps.length<2) return;
  steps[0].u=0;steps[0].top=high;steps.at(-1).foot=low;
  const last=steps.at(-1);
  for (const q of list) Object.assign(q,{steps,run:last.u+.68*Math.sqrt(Math.max(.1,last.top-last.foot))});
}

// The end (k: -1 or 1) of a piece, u metres out from its line.
const endOf=(f,k,u,more=0)=>{const [t,out]=f.arms?.[k<0?0:1] ?? [0,1],a=k*Math.max(0,f.l/2+k*u*t)+k*more,h=f.o*u*out;return [f.x-f.dz*h+f.dx*a,f.z+f.dx*h+f.dz*a];};
const lands=f=>f.half+f.run+3+Math.min(24,(f.high-f.low)*1.7);
// Over rock the water breaks up, and is white far down the river.
const carries=f=>f.wild?f.half+f.run+10+Math.min(50,(f.high-f.low)*5):lands(f),SPREAD=.2;
// A neighbour sees falls of the survey no more than this from its edge (steps.js RIM). Nearer that edge than this only what both know counts.
const KNOWN=24;
const shared=(at,of,lo,hi)=>{
  const knows=out=>Math.max(0,Math.min(1,(KNOWN-out)/8));
  if (of<lo) return knows(lo-of);
  if (of>hi) return knows(of-hi);
  return Math.min(Math.max(knows(of-lo),Math.min(1,Math.max(0,at-lo)/KNOWN)),Math.max(knows(hi-of),Math.min(1,Math.max(0,hi-at)/KNOWN)));
};
/** How white the water is at a point, for the shader's churn: most where a fall lands, spent some metres on. */
export function whiteAt(falls,x,z,[w,n,e,s]=[-1e9,-1e9,1e9,1e9]) {
  let most=0;
  for (const f of falls) {
    const px=x-f.x,pz=z-f.z,u=(pz*f.dx-px*f.dz)*f.o,a=px*f.dx+pz*f.dz,q=Math.abs(a)-f.l/2-(a>0?f.turn[1]:-f.turn[0])*Math.max(0,u),end=carries(f),soft=1.5+(f.wild?Math.max(0,u)*SPREAD:0);
    if (u<f.half || u>end || q>soft) continue;
    const boil=f.wild?3*Math.min(1,(f.high-f.low)/5)*(1-ease(.5,2.5+(f.high-f.low)*.13,Math.abs(u-f.half-f.run))):0; // where it strikes all is foam
    const v=Math.max(boil,2.6*(1-(u-f.half)/(end-f.half))**(f.wild?1.5:1)*Math.min(1,.5+(f.high-f.low)*.4)+boil*.9)*(1-Math.max(0,q)/soft)*(f.slim?.5:1); // (a brook has not the weight to churn its bed white)
    if (v>most) most=Math.max(most,f.wild?v*shared(x,f.x,w,e)*shared(z,f.z,n,s):v);
  }
  return most;
}
/** Rings of the ground a fall whitens, to be meshed fine. */
export const landings=falls=>falls.map(f=>[[-1,f.half],[1,f.half],[1,lands(f)],[-1,lands(f)]].map(([k,u])=>endOf(f,k,u,.05)));
/** Rings of the river below falls over rock as far as it is white. */
export const whites=falls=>falls.filter(f=>f.wild).map(f=>[[-1,0],[1,0],[1,carries(f)],[-1,carries(f)]].map(([k,u])=>endOf(f,k,u,1.5+u*SPREAD)));
/** The same round falls the survey alone shows: their line may break off in the river, and the slope past its end is steep. Fine and coarse meshes must meet on level water. */
export const around=falls=>falls.filter(f=>f.wild).map(f=>[[-1,-14],[1,-14],[1,Math.max(16,lands(f))],[-1,Math.max(16,lands(f))]].map(([k,u])=>[f.x-f.dz*f.o*u+f.dx*k*(f.l/2+18),f.z+f.dx*f.o*u+f.dz*k*(f.l/2+18)]));

/** The point a share t along a piece and u metres out: where two pieces meet, the same for both. */
const along=(f,t,u)=>{const a=endOf(f,-1,u),b=endOf(f,1,u);return [mix(a[0],b[0],t),mix(a[1],b[1],t)];};
const mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/** Smooth noise 0..1 on the Earth itself, `size` metres to a cell. */
function noise(p,size,salt) {
  const x=p[0]/size,z=p[1]/size,i=Math.floor(x),j=Math.floor(z),at=(a,b)=>(hashPoint(a,b,salt)&1023)/1023,u=ease(0,1,x-i),v=ease(0,1,z-j);
  return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v);
}
/**
 * How full of water a fall is at a point of its crest, 0 rock with a thread or two .. 1 closed: full(crest, landing, drop). As the photograph
 * shows it, at the crest or, where that leans out of the way, where the water lands. Where it tells nothing a high fall is closed, most
 * of all far from the banks.
 */
const fullness=(seen,plan)=>{
  const a=[0,0],b=[0,0],bank=p=>-plan.distance(...p);
  return Object.assign((crest,landing,drop)=>{
    seen(...crest,a);seen(...landing,b);
    const white=Math.max(a[0]*a[1],b[0]*b[1]),told=Math.max(a[1],b[1]),form=.5+.5*ease(5,14,drop)*(.45+.55*ease(4,16,-plan.distance(...crest)));
    return form+(white/Math.max(told,1e-3)-form)*told;
  },{bank});
};
/**
 * A high fall is seldom one sheet: its water leaves the lip where that lies lowest, in streams with dark wet rock between, and the less runs
 * there the farther apart. No survey shows the notches of a lip, and the photograph only that there is white. But a river much wider than its
 * fall is high runs over all of it, save near its banks: so out there, by the height of the fall, the streams part. out: metres from the bank.
 * Returns how full it is at a point on the Earth, a share t of the way down, where the gaps have begun to close.
 */
export function parted(p,t,drop,out,full) {
  const apart=ease(12,32,drop)*(1-ease(.25,.62,out/drop));
  if (apart<=0) return full;
  const n=noise(p,9.5,34)*.68+noise(p,3.4,35)*.32,edge=.56-.14*t;
  return mix(full,full*ease(edge-.09,edge+.07,n),apart);
}
// How full a piece is at a share t along it, `down` of the way down; p: its crest there on the Earth, d: how far it falls.
function fullAt(f,t,p,d,down) {
  if (!f.full) return f.slim?.515:.5;
  const a=along(f,t,0),b=along(f,t,f.half+f.run+Math.min(18,d*.25));
  if (f.slim) return .34+.35*f.full(a,b,d);
  // Nowhere does the edge of a dry place run straight down the rock, and a thread or two comes down there too.
  const q=[p[0]+down*d*.35,p[1]-down*d*.35],wide=8*Math.min(1,d/9),x=(noise(q,3.1,31)-.5)*wide,z=(noise(q,3.1,32)-.5)*wide;
  const full=f.full([a[0]+x,a[1]+z],[b[0]+x,b[1]+z],d),at=[p[0]+x,p[1]+z];
  return Math.max(parted(at,down,d,f.full.bank?.(a) ?? 99,full),.42*ease(.6,.74,noise(at,2.3,33)));
}
/**
 * Where a fall goes over rock, metre by metre along a piece: {k: -1..1 along it, tail: metres past its end, top, foot, lip: how far the edge juts out,
 * full: 0..1 how full of water the fall is there, much: 0..1 how thick the water runs, ledge: how far a step in the rock throws it out}. Two pieces have the same where they meet.
 * A brook (slim) comes down in threads a hand or two wide, thinnest at its sides (edge), with rock to be seen between them.
 */
function strands(f,origin) {
  if (f.strands) return f.strands;
  const drop=f.high-f.low,slim=f.slim,n=Math.max(3,Math.min(14,Math.round(f.l/(slim?.34:Math.max(.7,Math.min(1.6,drop*.14)))))),out=[];
  for (let i=0;i<=n;i++) {
    const t=i/n,k=t*2-1,p=fixedOf(f.x+f.dx*k*f.l/2,f.z+f.dz*k*f.l/2,origin),top=mix(f.tops[0],f.tops[1],t),foot=mix(f.feet[0],f.feet[1],t),d=Math.max(0,top-foot),size=Math.min(1,d/6);
    const wide=noise(p,slim?3.1:11,3),mid=noise(p,slim?1.3:3.7,4),fine=noise(p,slim?.6:1.5,5),full=fullAt(f,t,p,d,.4),raw=wide*.25+mid*.45+fine*.3+(full-.5)*.7,much=ease(.2,.47,raw);
    const rough=slim?.4:1,ends=[0,1].map(e=>{const a=f.free[e]?(e?1-t:t)*f.l:9;return slim?.3*(1-ease(0,.8,a)):f.wet?.[e]?.5*(1-ease(0,Math.min(3,f.l),a)):.3*(1-ease(0,Math.min(1.2,f.l),a));}); // (spent before the next piece begins)
    // The edge lies lowest in notches, and below those the water gathers: the further down, the more. Of a high fall more again, but not at its foot, where spray closes it.
    const notch=ease(.3,.7,noise(p,6.5,9)*.6+mid*.4);
    out.push({k,tail:0,much,raw,full,flow:down=>slim || f.steps?full:fullAt(f,t,p,d,down),p,fine,edge:Math.max(...ends),gather:slim?0:(notch-.5)*size*(1-.45*full),more:slim?0:.8*ease(12,45,d),lip:rough*size*(noise(p,5,6)*1.1+fine*.35),ledge:rough*size*1.1*ease(.45,.8,noise(p,4.3,7)),at:.35+.35*noise(p,7,8),foot,top:top-Math.min(.45,d*.07)*(slim?(1-much)*(.4+.6*mid):notch)});
  }
  return f.strands=out;
}
/**
 * The rows of a sheet over rock, from behind the edge to the foot: [{t, tau, u?, y?}]. t: the share of the fall, as time goes; tau: seconds since the
 * water left the edge; of a cascade u, metres out from the line, and y, its height.
 */
function rowsOf(f) {
  if (f.rows) return f.rows;
  const fell=d=>Math.sqrt(Math.max(.01,d)/4.9);
  if (!f.steps) {const all=fell(f.high-f.low);return f.rows=BROKEN.map(t=>({t,tau:Math.max(0,t)*all}));}
  const out=[{t:-.35,tau:0}],all=f.steps.length;
  let tau=0;
  f.steps.forEach((s,j)=>{
    const next=f.steps[j+1],d=s.top-s.foot,far=Math.min(.68*Math.sqrt(Math.max(0,d)),next?Math.max(.2,next.u-s.u-.3):9);
    for (const t of [0,.3,.55,.8,1]) out.push({t:(j+t)/all,tau:tau+t*fell(d),u:s.u+far*t,y:s.top-d*t*t,ledge:j>0 && t===0});
    tau+=fell(d)+(next?Math.max(0,next.u-s.u-far)/2.2:0);
  });
  return f.rows=out;
}
/** Where high falls of a tile's own throw spray, for the game (game/water/mist.js): [{x,y,z,dx,dz,l,drop,full}], where each lands; dx,dz along it, the water on its left. */
export function sprayAt(falls,bounds) {
  const out=[],cells=new Map();
  for (const f of falls) {
    const drop=f.high-f.low;
    if (!f.wild || drop<6 || !owns(f,bounds)) continue;
    const u=f.half+f.run,x=f.x-f.dz*f.o*u,z=f.z+f.dx*f.o*u,full=f.full?f.full([f.x,f.z],[x,z],drop):.5,key=`${Math.floor(x/12)},${Math.floor(z/12)}`,c=cells.get(key);
    // One place for some twelve metres of it.
    if (c) {const t=f.l/(c.l+f.l);for (const [k,v] of [['x',x],['y',f.low],['z',z],['drop',drop],['full',full]]) c[k]+=(v-c[k])*t;c.l+=f.l;}
    else {const s={x,y:f.low,z,dx:f.dx*f.o,dz:f.dz*f.o,l:f.l,drop,full};cells.set(key,s);out.push(s);}
  }
  return out;
}
// Metres a sheet stands out from its line at a share t of its fall.
const outAt=(f,c,t)=>f.half-.12+(c.lip ?? 0)*(1-t)+.68*Math.sqrt(Math.max(0,c.top-c.foot))*t+(c.ledge?c.ledge*ease(c.at-.12,c.at,t)*(1-t):0);
// Past an end that no other piece joins the sheet turns down into what lies beside it, water or bank, so that nobody looks in behind it. It
// thins out there to the wet rock.
function columnsOf(f,origin) {
  const own=f.wild?strands(f,origin):[-1,1].map((k,i)=>({k,tail:0,top:f.tops[i],foot:f.feet[i]})),tail=(c,d)=>({...c,tail:d}),free=f.free ?? [],far=e=>!f.wild?.9:f.crag && thins(f,e)?.8:3; // (short where no rock stands beside it)
  return [...(free[0]?[tail(own[0],far(0))]:[]),...own,...(free[1]?[tail(own.at(-1),far(1))]:[])];
}
const spot=(f,c,u,tail=c.tail)=>{const a=endOf(f,-1,u,c.k===-1?.03+tail:0),b=endOf(f,1,u,c.k===1?.03+tail:0),t=(c.k+1)/2;return [mix(a[0],b[0],t),mix(a[1],b[1],t)];};
const owns=(f,[w,n,e,s])=>f.x>=w && f.x<e && f.z>=n && f.z<s;
// Triangles of a grid of points: rows down the fall, columns along it.
function weave(index,o,rows,across,back) {
  for (let r=0;r<rows-1;r++) for (let c=0;c<across-1;c++) {const a=o+r*across+c,b=a+across;if (back) index.push(a,a+1,b,a+1,b+1,b);else index.push(a,b,a+1,a+1,b,b+1);}
}

/** The sheets of the falls a tile owns, as a part of its water: {p:[x,z], i, y, white, depth, flow, pour}. null where nothing falls. beside(x,z): what lies there, water or ground. */
export function fallSheets(falls,bounds,{origin=null,beside=()=>NaN}={}) {
  const p=[],y=[],white=[],flow=[],depth=[],pour=[],index=[];
  for (const f of falls) {
    if (!owns(f,bounds)) continue;
    const o=y.length,columns=columnsOf(f,origin),rows=f.wild?rowsOf(f):ROWS;
    const last=!f.wild?0:f.steps?Math.max(...f.steps.map(s=>Math.sqrt(Math.max(.01,s.top-s.foot)/4.9))):rows.at(-1).tau; // (of a cascade that of its highest ledge)
    for (const r of rows) for (const c of columns) {
      const t=f.wild?r.t:r,full=c.flow?.(Math.max(0,t));
      const fan=c.tail && f.slim?.3+Math.min(1.8,(f.high-f.low)*.12)*Math.max(0,t):c.tail; // (a brook spreads a little on its way down)
      const q=spot(f,c,t<0?-f.half-.4:r.u===undefined?outAt(f,c,t):f.half-.1+r.u+(r.ledge?.5*(c.fine-.5):0)+(c.lip ?? 0)*(1-t)*.5,fan),by=t===1 || c.tail?beside(...q):NaN;
      let h=t<0?(f.wild?mix(...f.tops,(c.k+1)/2):c.top)+.01:r.y===undefined?c.top+.02-(c.top-c.foot+.12)*t*t:r.y-.1*t+(t<1?(c.fine-.5)*.3:0);
      if (c.tail && Number.isFinite(by)) h=Math.min(h,Math.max(c.foot,by)-.25);
      // No foot hangs over the water it falls into.
      else if (by<h) h=by-.1;
      p.push(...q);y.push(h);
      white.push(t<0?.2:1.4+2.6*Math.min(1,t*2));
      depth.push(1);
      // What falls over rock is drawn by the shader (render/water.js): where its crest is, the seconds since it left that (past an end by how
      // far down it lies), how full it is there, and
      // the seconds to its foot. Nothing where that is NaN.
      const dry=c.tail && !f.wet?.[c.k<0?0:1];
      if (f.wild) pour.push(f.x+f.dx*(c.k*f.l/2+Math.sign(c.k)*c.tail),f.z+f.dz*(c.k*f.l/2+Math.sign(c.k)*c.tail),c.tail?Math.max(r.tau,Math.min(rows.at(-1).tau,Math.sqrt(Math.max(0,c.top-h)/4.9))):r.tau,c.tail && !f.slim || dry?-.35:(c.tail?Math.min(.3,full):full)+(c.raw-.5)*.8*(1-.7*full)+(c.gather ?? 0)*(.25+.75*Math.max(0,t))*(1+(c.more ?? 0)*(1-t*t))-(c.edge ?? 0)*1.6*(1-(f.slim?.8:.3)*Math.max(0,t)),last);
      else pour.push(NaN,0,0,0,0);
      flow.push(-f.dz*f.o*(1+t),f.dx*f.o*(1+t));
    }
    weave(index,o,rows.length,columns.length,f.o<0);
  }
  return index.length?{p,i:index,y,white,depth,flow,pour}:null;
}

// The rock's rows are the sheet's own, so that it lies behind the water all the way down, with two more to close it above.
const FACE=[[-.34,-1],[-.28,0],...BROKEN.slice(1).map(t=>[null,t])];
// Of a cascade: ledge after ledge, each face upright a little behind the water, each tread just under it. [u, t, y]
const faceOf=f=>f.steps?[[-.34,-1],[-.28,0],...f.steps.flatMap(({u,top,foot},j)=>[[u-.1,0,top-.12],[u-.3,.5,(top+foot)/2],[u-.05,1,foot-.35]].map(([a,t,y])=>[f.half+a,(j+t)/f.steps.length,y]))]:FACE;
/** The rock behind the falls of the survey that a tile owns, as part of the bed, which is cut along them: {position, normal, index}. under: how far the bed lies under the water. */
export function fallRock(falls,bounds,origin,beside=()=>NaN,under=.9) {
  const position=[],normal=[],index=[];
  for (const f of falls) {
    if (!f.wild || !owns(f,bounds)) continue;
    const o=position.length/3,columns=columnsOf(f,origin).map(c=>c.tail && f.crag && (thins(f,c.k<0?0:1) || shoulder(f,c.k<0?0:1))?{...c,tail:.4}:c),face=faceOf(f); // (no rock beside what thins out into the river; into a bank the kit's own goes on)
    const across=columns.length;
    for (const [u,t,level] of face) for (const c of columns) {
      const p=fixedOf(f.x+f.dx*c.k*f.l/2,f.z+f.dz*c.k*f.l/2,origin),d=c.top-c.foot,at=(size,salt)=>noise([p[0]+t*d*.7,p[1]-t*d*.7],size,salt),rough=at(2.6,11)*.6+at(1.1,12)*.4;
      // (In a brook it stands up through the edge where next to no water runs. A wide fall has one lip.)
      const stands=level!==undefined?Math.max(CUT+.02,u-.45*rough*(t%1?1:.4)):u ?? Math.max(CUT+.02,outAt(f,c,t)-.14-(.1+.75*rough)*Math.min(1,d/4)*(t<.02?.4:1)-(f.crag?2.2*Math.min(1,t*3):0)),out=c.tail && u!==-.34 && u!==-.28 && !f.wet?.[c.k<0?0:1]?CUT+.02+(stands-CUT-.02)*.3:stands, // (into the bank, where there is one)
        q=spot(f,c,out),high=c.top-.1-.12*rough-(f.crag && c.flow?.55*(1-ease(.15,.45,c.full)):0)+(f.slim && c.much<.1?.55*(1-c.much*10)*Math.min(1,d/5):0),by=t===1 || c.tail?beside(...q):NaN,y=level!==undefined && t<1?level-.25*rough:t<0?mix(...f.tops,(c.k+1)/2)-under-.05:t===1?Math.min(c.foot,Number.isFinite(by)?by:c.foot)-under-.3:high-(high-c.foot)*t*t;
      position.push(q[0],c.tail && Number.isFinite(by)?Math.min(y,Math.max(c.foot,by)-.4):y,q[1]);
    }
    // Lit as it is shaped.
    for (let r=0;r<face.length;r++) for (let c=0;c<across;c++) {
      const P=(a,b)=>{const k=(o+Math.max(0,Math.min(face.length-1,a))*across+Math.max(0,Math.min(across-1,b)))*3;return position.slice(k,k+3);},[a,b,g,h]=[P(r,c-1),P(r,c+1),P(r-1,c),P(r+1,c)],e=b.map((v,k)=>v-a[k]),w=h.map((v,k)=>v-g[k]);
      const n=[w[1]*e[2]-w[2]*e[1],w[2]*e[0]-w[0]*e[2],w[0]*e[1]-w[1]*e[0]],m=(n[0]*-f.dz+n[2]*f.dx)*f.o<0?-1:1,l=Math.hypot(...n) || 1;
      normal.push(...n.map(v=>v/l*m));
    }
    weave(index,o,face.length,columns.length,f.o<0);
  }
  return index.length?{position,normal,index}:null;
}
