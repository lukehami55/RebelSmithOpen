// What the kerbs of a planned street hold mid-block. Turn lanes shape only the last stretch before a junction; between corners a curbed
// street lined with walls keeps cars at its kerbs where the survey maps them, where the walls leave room for them, or in its kerb lane
// where the street carries few enough cars to spare it (the inventory's daily traffic against its through lanes).
import {offsetLine} from '../../core/line.js';

const PARK=2.6,LANE_MAX=3.65,APPROACH=30;

/** Through lanes one direction needs at the peak: a tenth of the day's cars, 55% of them one way on a two-way street, 800 an hour a lane at signals. */
export function lanesNeeded(edge) {
  const a=edge.aadt ?? edge.facts?.hpms?.aadt;
  return a>0?Math.max(1,Math.ceil(a*.1*(edge.oneway?1:.55)/800)):null;
}

/** The survey's turn words of each lane of a lane list (left to right along the edge, as lines.js reads them). */
export function turnsOf(edge,spec) {
  const out=new Map();
  for (const [dir,key] of [[1,'forward'],[-1,'backward']]) {
    const mine=spec.filter(l=>l.kind==='lane' && l.dir===dir),list=edge.turns?.[key];
    if (list?.length===mine.length) (dir>0?mine:mine.toReversed()).forEach((l,k)=>out.set(l,list[k]));
  }
  return out;
}
const turnOnly=(t,side)=>Boolean(t?.length) && !t.some(v=>/through|none/.test(v)) && t.every(v=>(side>0?/right/:/left|reverse/).test(v));

/** Index of the outermost part of a side that is not a shoulder. */
const kerbIndex=(parts,k)=>{let i=k>0?parts.length-1:0;while (parts[i]?.kind==='shoulder' && parts[i-k]) i-=k;return i;};

/**
 * A walled block of a planned street (streets/kerbs.js): parking lanes are added at kerbs that have none, the width grown for them up to
 * `limit` (the half the walls and walks leave); where it cannot grow, the kerb lane parks if the street can spare it: an inventory or class
 * count when the rest carry its traffic, a surveyed count only where that lane is a turn lane (its last stretch stays clear to turn from).
 * Sides the survey says 'no', and kerbs with a bike or bus lane, stay as they are. Returns true if changed.
 */
/** Through lanes one direction of the street has in the federal inventory (HPMS), or null. */
export function inventoryLanes(edge) {
  const h=edge.facts?.hpms;
  if (!(h?.lanes>0)) return null;
  return edge.oneway?(h.ft===2?h.dirLanes ?? Math.ceil(h.lanes/2):h.lanes):h.dirLanes ?? Math.ceil(h.lanes/2);
}
export function addParking(edge,limit,{trams=[false,false],shares=[0,0]}={}) {
  let parts=edge.laneSpec.map(l=>({...l}));
  const no=side=>edge.survey?.parking?.[side>0?1:0]==='no';
  // A kerb with a street-running track beside it is the track's lane; the other kerb, and the more walled one, park first.
  const sides=[1,-1].filter(k=>!no(k) && !/parking|bike|bus/.test(parts[kerbIndex(parts,k)]?.kind ?? ''))
    .sort((a,b)=>(trams[a>0?0:1]-trams[b>0?0:1]) || (shares[b>0?0:1]-shares[a>0?0:1]));
  if (!sides.length) return false;
  const outer=k=>k>0?parts.at(-1):parts[0],shoulder=k=>outer(k)?.kind==='shoulder'?outer(k).to-outer(k).from:0;
  const need=k=>Math.max(0,PARK-shoulder(k)),grows=list=>edge.half+list.reduce((n,k)=>n+need(k),0)/2;
  const grow=grows(sides)<=limit?sides:sides.filter(k=>grows([k])<=limit).slice(0,1);
  let changed=false;
  for (const k of grow) {
    const o=outer(k);
    // A shoulder at the kerb becomes the parking lane's own width.
    if (o?.kind==='shoulder') {Object.assign(o,{kind:'parking',stand:'parallel',mapped:true});const d=need(k);if (k>0) o.to+=d;else o.from-=d;}
    else if (k>0) parts.push({kind:'parking',dir:1,from:o.to,to:o.to+PARK,stand:'parallel',mapped:true});
    else parts.unshift({kind:'parking',dir:-1,from:o.from-PARK,to:o.from,stand:'parallel',mapped:true});
    changed=true;
  }
  const needed=lanesNeeded(edge),turns=turnsOf(edge,parts),approach=[null,null],inv=inventoryLanes(edge),given=new Map();
  for (const k of sides.filter(s=>!grow.includes(s))) {
    const i=kerbIndex(parts,k),l=parts[i];
    if (l?.kind!=='lane' || trams[k>0?0:1]) continue;
    // Lanes the survey counts or turns are travel lanes; an inventory or class count with no turn lanes gives one up. So does a surveyed
    // count the federal inventory puts lower (the survey's extra lane is a kerb lane), at most by the difference.
    const same=parts.filter(q=>q.kind==='lane' && q.dir===l.dir).length,turning=false,surveyed=/osm|twin/.test(edge.counted ?? '');
    const over=surveyed && inv?same-inv-(given.get(l.dir) ?? 0):0;
    const spare=!turns.size && same>=2 && same-1>=(needed ?? (edge.lanes[0]+edge.lanes[1]>=3?1:same)) && (!surveyed || over>0);
    if (!spare) continue;
    given.set(l.dir,(given.get(l.dir) ?? 0)+1);
    // The kerb lane parks; shoulders beyond it are its own; the street keeps its kerbs where the width was seen, else narrows to the bays.
    const outside=k>0?parts.slice(i+1):parts.slice(0,i),room=(l.to-l.from)+outside.reduce((n,q)=>n+q.to-q.from,0);
    parts=k>0?parts.slice(0,i+1):parts.slice(i);
    const kept=edge.measured || edge.facts?.width?room:PARK,lanes=parts.filter(q=>q.kind==='lane' || q.kind==='centre');
    // Width the bays do not need widens the lanes left (to 3.65 m), then the bays.
    let spareWidth=kept-PARK;
    const wid=[];
    for (const q of parts) {
      let w=q.to-q.from;
      if (q===l) w=PARK;
      else if (lanes.includes(q) && spareWidth>0) {const t=Math.min(spareWidth,Math.max(0,LANE_MAX-w));w+=t;spareWidth-=t;}
      wid.push(w);
    }
    wid[parts.indexOf(l)]+=Math.max(0,spareWidth);
    Object.assign(l,{kind:'parking',stand:'parallel',mapped:true});
    if (turning) approach[k>0?0:1]=l.dir>0?'b':'a';
    let at=0;
    parts.forEach((q,j)=>{q.from=at;q.to=at+=wid[j];});
    changed=true;
  }
  if (!changed) return false;
  const total=parts.at(-1).to-parts[0].from,shift=-(parts[0].from+total/2);
  for (const l of parts) {l.from+=shift;l.to+=shift;}
  parts.half=total/2;
  if (approach[0] || approach[1]) parts.approach=approach;
  edge.laneSpec=parts;edge.half=parts.half;
  edge.lanes=[parts.filter(q=>q.kind==='lane' && q.dir>0).length,parts.filter(q=>q.kind==='lane' && q.dir<0).length];
  return true;
}

/**
 * Angled bays where the survey is silent (streets/kerbs.js): on a slow walled street whose kerb room holds cars nose-in (4.8 m), as on
 * American main streets. Both kerbs if both hold them; else the kerb with more wall behind it (`shares` [right,left]) takes them and the
 * other keeps a parallel row if 2.4 m is left. The street's width is not changed. Returns true if changed.
 */
export function slantParking(edge,shares) {
  if (edge.freeway || edge.link) return false;
  // Angled only where the survey says so (parking:<side>:orientation=diagonal|perpendicular); else cars stand along the kerb.
  const s=edge.laneSpec,R=s.at(-1),L=s[0],angled=k=>/diagonal|perpendicular/.test(edge.survey?.parking?.[k>0?1:0] ?? '');
  const free=(l,k)=>l?.kind==='parking' && angled(k) && !/diag|perp/.test(l.stand ?? '')?l.to-l.from:0;
  const r=free(R,1),l=free(L,-1),SLANT=4.8,ROW=2.4;
  const pick=[];
  if (r>=SLANT && l>=SLANT) pick.push(R,L);
  else if (r || l) {
    const first=r && (!l || shares[0]>=shares[1])?1:-1,[a,b]=first>0?[R,L]:[L,R],wa=first>0?r:l,wb=b?.kind==='parking'?b.to-b.from:0;
    // The angled side takes the room it needs from the other kerb; that one keeps a row of parallel bays if it can.
    if (wa<SLANT) {
      if (!b || b.kind!=='parking' || wb-(SLANT-wa)<ROW) return false;
      const d=SLANT-wa;
      if (first>0) {a.from-=d;b.to-=d;for (const q of s) if (q!==a && q!==b) {q.from-=d;q.to-=d;}}
      else {a.to+=d;b.from+=d;for (const q of s) if (q!==a && q!==b) {q.from+=d;q.to+=d;}}
    }
    pick.push(a);
  }
  for (const q of pick) {q.stand='diagonal';q.mapped=true;}
  return pick.length>0;
}

/**
 * Downtown walks (streets/kerbs.js): on a walled side (shares[k] >= .5) the kerb stands at least WALK from the building line, room for a tree
 * grate 1 m off the kerb and a clear path past it; the walk then fills to the wall. The street gives up room at that kerb (shoulder, parking
 * wider than a row, buffer, bike lane over 1.5 m), then lane width down to 3 m; never a lane or a row of cars. The line moves so the lanes stay put.
 * Where both sides are walled and one walk is still short, the street moves across toward the other wall as far as that walk can spare
 * (giving up its own kerb room first): a mapped line is drawn a metre or two off the middle of its street more often than walls stand wrong.
 */
export const WALK=3.6;
export function fitWalks(edge,shares) {
  const s=edge.laneSpec.map(l=>({...l})),gaps=shares.gaps ?? [shares.gap,shares.gap],cut=[0,0],short=[0,0];
  const walled=i=>shares[i]>=.5 && gaps[i]<FAR_WALL,least={shoulder:0,buffer:.3,bike:1.5,parking:null};
  const outer=i=>(i===0?s.at(-1).to:-s[0].from)-cut[i];
  // Kerb room at side i (0 right, 1 left) given up, up to `over`: shoulders, buffers and wide bike lanes, then parking to a row; `lanes` then lanes to 3 m.
  const give=(i,over,lanes)=>{
    let t0=0;
    for (const l of i===0?s.toReversed():s) {
      if (over<=0 || l.kind==='lane' || l.kind==='centre' || l.kind==='median') break;
      const floor=l.kind==='parking'?(/diag|perp/.test(l.stand ?? '')?4.8:2.4):least[l.kind] ?? l.to-l.from,t=Math.min(over,Math.max(0,l.to-l.from-(l.cut ?? 0)-floor));
      l.cut=(l.cut ?? 0)+t;over-=t;cut[i]+=t;t0+=t;
    }
    if (over>0 && lanes) {
      const list=s.filter(l=>l.kind==='lane' || l.kind==='centre'),each=Math.min(over/list.length,Math.max(0,Math.min(...list.map(l=>l.to-l.from-(l.cut ?? 0)))-3));
      for (const l of list) {l.cut=(l.cut ?? 0)+each;cut[i]+=each;over-=each;}
    }
    return over;
  };
  [0,1].forEach(i=>{
    if (!walled(i)) return;
    const over=outer(i)-(gaps[i]-WALK);
    if (over>.05) short[i]=give(i,over,true);
  });
  // Still short on one walled side: the street moves toward the other wall, which gives up kerb room for it if it must.
  let move=0;
  for (const i of [0,1]) {
    const j=1-i;
    if (short[i]<=.05 || !walled(j)) continue;
    let spare=gaps[j]-WALK-outer(j);
    if (spare<short[i]) {give(j,short[i]-Math.max(0,spare),false);spare=gaps[j]-WALK-outer(j);}
    // Right (i 0) short: the street moves left (negative).
    const d=Math.max(0,Math.min(short[i],spare,2.5));
    move=i===0?-d:d;
  }
  if (cut[0]+cut[1]<.05 && Math.abs(move)<.05) return false;
  // Lay the list out again from the left kerb, then stand it about the moved line.
  let at=s[0].from+cut[1]+move;
  const kept=s.map(l=>({...l,width:l.to-l.from-(l.cut ?? 0)})).filter(l=>l.width>.05);
  for (const l of kept) {l.from=at;l.to=at+=l.width;delete l.width;delete l.cut;}
  const mid=(kept[0].from+kept.at(-1).to)/2;
  for (const l of kept) {l.from-=mid;l.to-=mid;}
  kept.half=(kept.at(-1).to-kept[0].from)/2;
  if (s.approach) kept.approach=s.approach;
  edge.points=offsetLine(edge.points,mid);
  edge.shift=(edge.shift ?? 0)+mid;
  edge.box=edge.points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
  edge.laneSpec=kept;edge.half=kept.half;
  return true;
}
const FAR_WALL=15;

/** Kerbside parking of a planned street (streets/kerbs.js): the survey's parking lanes always; parking room the width left only where walls
 *  line the block (`walled`). {right,left:'along'|'slant'|null,lanes,centre,approach?:[right,left end kept clear]} or null. */
export function specKerb(edge,walled) {
  const s=edge.laneSpec,side=l=>l?.kind==='parking' && (l.mapped || walled)?(/diag|perp/.test(l.stand ?? '')?'slant':'along'):null;
  const right=side(s.at(-1)),left=side(s[0]);
  return right || left?{right,left,lanes:edge.lanes.slice(),centre:edge.centre ?? 0,...(s.approach?{approach:s.approach}:{})}:null;
}
export {APPROACH};
