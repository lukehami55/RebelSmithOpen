// Street fronts: what lies between a street and the car park, forecourt or yard behind it. A real one is seldom open. It has a kerb, a
// strip of concrete, grass or planting, and driveways cut through it; the open ones are old garages, small-town stalls and gravel yards.
// The photograph is read behind each kerb, station by station, for such a strip; the map's aisles and drives say where one is certainly
// cut. What is laid is a standard piece: a strip of one of a few depths, and entrances with flared sides.
// All of it is read on the street's own stations and those of the same street just beyond its ends, so tiles that share a street agree.
import {pointAt,slice,walker} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {isMinor,heading} from '../roads/network.js';
import {isLoose} from '../roads/surface.js';
import {isDivided} from '../roads/marking-rules.js';
import {pixelReader} from '../ground/pixels.js';
import {kerbAt} from './sides.js';

const STREET=/^(trunk|primary|secondary|tertiary|unclassified|residential|living_street)$/;
export const STEP=2,FROM=-4,DS=.5,CELLS=29; // stations along the street; from 4 m inside the kerb to 10 m behind it
const cell=d=>Math.round((d-FROM)/DS);
const row=new Float32Array(24);
/** The middle value of a list. The short ones, asked for many times a station, are put in order in one place kept for it. */
const middle=(list,a=0,b=list.length)=>{
  const n=b-a;
  if (n>row.length) return Float32Array.from(list.slice(a,b)).sort()[n>>1];
  for (let i=0;i<n;i++) {const v=list[a+i];let j=i;while (j>0 && row[j-1]>v) {row[j]=row[j-1];j--;}row[j]=v;}
  return row[n>>1];
};

/** What the photograph shows across one kerb at s: brightness, warmth, greenness and NDVI from 4 m inside it to 10 m behind, or null. */
export function acrossKerb(edge,side,s,imagery,at=s=>pointAt(edge.points,s)) {
  const p=at(s),kerb=kerbAt(edge,s,side),L=new Float32Array(CELLS),W=new Float32Array(CELLS),G=new Float32Array(CELLS),V=new Float32Array(CELLS),look=pixelReader(imagery);
  for (let k=0;k<CELLS;k++) {
    // One reading a cell: the signs take three cells together and a front three stations, so more of them tell no more.
    const d=(kerb+FROM+k*DS)*side;
    if (!look.at(p.x-p.dz*d,p.z+p.dx*d) || Number.isNaN(look.v)) return null;
    const {r,g,b,v}=look;L[k]=.3*r+.59*g+.11*b;W[k]=r-b;G[k]=g-(r+b)/2;V[k]=v;
  }
  return {L,W,G,V};
}
/** The three signs of a strip behind the kerb: greener than the street, warmer (dirt, dry grass, brick), or a sharp edge in brightness. */
export function signs({L,W,V}) {
  const a=cell(-3.5),b=cell(-1),from=cell(0),to=cell(4.5);
  const v0=middle(V,a,b+1),w0=middle(W,a,b+1);
  let green=0,warm=0,edge=0;
  for (let k=from;k<=to;k++) {
    green=Math.max(green,(V[k-1]+V[k]+V[k+1])/3-v0);warm=Math.max(warm,(W[k-1]+W[k]+W[k+1])/3-w0);
    edge=Math.max(edge,Math.abs(L[k+1]-L[k-1])/2);
  }
  return [Math.min(green,.25)/.1,Math.min(warm,40)/15,Math.min(edge,24)/12];
}
// Fitted to 1,300 m of open and 3,300 m of closed fronts labelled from sharp aerials of twenty places, and tried on twenty more.
const OPEN={one:1.83,green:-1.69,warm:-.89,edge:-.92};
/** How plainly a station lies open to the street: over 0, more likely open than not. */
export const openness=([green,warm,edge])=>OPEN.one+OPEN.green*green+OPEN.warm*warm+OPEN.edge*edge;

const LOOK=6,GREEN=.15;                   // metres between looks, and the NDVI of grass and trees, where a side is asked only whether it is green
const REACH=30,READ=100;                  // metres read beyond an edge's ends, and either side of its middle for a walk: no more is sure to be seen from every tile
const CORNER=4;                           // kept clear of a crossing street's kerb
const DEPTHS=[1.5,2.5,4,6],PLAIN=1.5;     // depths of a strip, and the one laid where the photograph does not say
// Is a front open? One reading says little: dull concrete, a hedge's shadow or a parked van hides a strip for a car's length. A front keeps
// its state until the readings together are worth a change, as real kerbs do. Fitted to the labelled fronts of the tuning places.
const RUN={gain:1.5,kerb:.5,none:-.8,step:1,most:3,turn:4}; // what openness is worth (from where, on a kerbed street and on one without), the same for standing out from the closed ones around it, at most, and what a change costs
const NEAR=9;                             // stations either side a reading is compared with
/** The same street past the end of an edge: {edge, turn} (turn: its stations run the other way), or null at a corner or a dead end. */
function onward(edge,end) {
  const node=edge[end],[dx,dz]=heading(edge,end);let best=null,top=.8;
  for (const {edge:e,out} of node.edges) {
    if (e===edge || isMinor(e) || e.bridge || e.link || e.cls!==edge.cls || Math.abs(e.half-edge.half)>3) continue;
    const [hx,hz]=heading(e,out?'a':'b'),dot=-(dx*hx+dz*hz);
    if (dot>top) {top=dot;best={edge:e,turn:out===(end==='a')};}
  }
  return best;
}
const isFront=e=>STREET.test(e.cls) && !e.link && !e.freeway && !e.bridge && !e.tunnel && !e.roundabout && !isLoose(e);

/** Where the map cuts a side of an edge: aisles, drives and tracks that leave it there, [{s, half, edge, out}]. */
export function entrancesOf(edge,side) {
  const list=[];
  for (const end of ['a','b']) {
    const [dx,dz]=heading(edge,end),way=end==='a'?1:-1;
    for (const {edge:e,out} of edge[end].edges) {
      if (e===edge || !isMinor(e) || e.bridge || e.tunnel) continue;
      const [hx,hz]=heading(e,out?'a':'b');
      // Right of travel is (-dz, dx).
      const over=(-dz*hx+dx*hz)*way*side;
      if (over>.35) list.push({s:end==='a'?0:edge.length,half:Math.max(2.4,Math.min(6,e.half))/over,edge:e,out});
    }
  }
  return list;
}

/** Reads the fronts of one tile. of(edge, side) -> {n, step, state: Uint8Array (0 closed, 1 open), depth(i, j): metres, yard: is there paving behind, walk}. */
export function frontReader(tile) {
  const {imagery}=tile,read=new Map(),own=new Map();
  // An edge's own stations: signs and the profile behind the kerb, each read when first asked for.
  const stations=(edge,side)=>{
    const key=`${edge.id}/${side}`;let r=read.get(key);
    if (r) return r;
    const n=Math.max(1,Math.round(edge.length/STEP)),at=walker(edge.points);
    // Near a crossing street the strip belongs to the corner.
    const clear=['a','b'].map(end=>{
      let w=0;const on=onward(edge,end)?.edge;
      for (const {edge:e} of edge[end].edges) if (e!==edge && e!==on && !isMinor(e)) w=Math.max(w,e.half+CORNER);
      return w;
    });
    const known=[];
    r={n,at:k=>{
      if (known[k]) return known[k];
      const s=edge.length*k/n,corner=s<clear[0] || s>edge.length-clear[1],p=acrossKerb(edge,side,s,imagery,at);
      return known[k]={s,corner,p,z:p?openness(signs(p)):null};
    }};
    read.set(key,r);
    return r;
  };
  // Stations of the same street beyond one end, nearest first.
  const past=(edge,side,end)=>{
    const out=[];let e=edge,turn=false,far=0,k=end;
    for (let hop=0;hop<4 && far<REACH;hop++) {
      const next=onward(e,k);
      if (!next) break;
      turn=turn!==next.turn;
      const list=stations(next.edge,turn?-side:side),from=next.edge.a===e[k];
      for (let i=1;i<=list.n && far+next.edge.length*i/list.n<=REACH;i++) out.push(list.at(from?i:list.n-i));
      far+=next.edge.length;e=next.edge;k=from?'b':'a';
    }
    return out;
  };
  // Is it green behind the kerb all along, as before most houses? Then there is no paving for a strip to stand before.
  const green=(edge,side)=>{
    const at=walker(edge.points),n=Math.max(1,Math.round(edge.length/LOOK));
    for (let k=0;k<=n;k++) {
      const s=edge.length*k/n,p=at(s),kerb=kerbAt(edge,s,side);
      if (![5,7,9].every(d=>imagery.ndvi(p.x-p.dz*(kerb+d)*side,p.z+p.dx*(kerb+d)*side)>GREEN)) return false;
    }
    return true;
  };
  return {stations,past,plain:(edge,side)=>Boolean(imagery?.ndvi) && isFront(edge) && !own.get(`${edge.id}/${side}`) && green(edge,side),of(edge,side) {
    const key=`${edge.id}/${side}`;let f=own.get(key);
    if (f!==undefined) return f;
    if (!imagery?.color || !isFront(edge)) f=null;
    else {
      const line=stations(edge,side),mid=Array.from({length:line.n+1},(_,k)=>line.at(k)),before=past(edge,side,'a').reverse(),all=[...before,...mid,...past(edge,side,'b')];
      const m=all.length,from=before.length,cut=new Uint8Array(m);
      for (const e of entrancesOf(edge,side)) mid.forEach((q,i)=>{if (Math.abs(q.s-e.s)<e.half+.8) cut[from+i]=1;});
      const open=fronting(all.map((q,i)=>cut[i]?Infinity:q.corner?null:q.z),edge.curbed);
      const state=open.slice(from,from+mid.length);
      // How deep the strip is over stations i to j: as far as the closed ones about each stay greener, warmer or paler than the lot behind.
      const deep=[],deepAt=k=>{if (deep[k]===undefined) {const q=all[k];deep[k]=q?.p && !open[k] && !q.corner?depthOf(q.p):null;}return deep[k];};
      const depth=(i,j)=>{
        const list=[];
        for (let k=i;k<j;k++) {const near=[];for (let l=from+k-6;l<from+k+7;l++) {const d=deepAt(l);if (d!=null) near.push(d);}list.push(near.length?middle(near):PLAIN);}
        return middle(list);
      };
      const lots=all.map(q=>Boolean(q.p) && paved(q.p));let walk=null;
      f={n:mid.length-1,faces:lots.filter(Boolean).length*STEP>=16,step:edge.length/(mid.length-1),state,depth,yard:broad(lots).slice(from,from+mid.length),
        get walk() {return walk??=walkSeen(all.filter((q,i)=>q.p && !q.corner && !open[i] && (from>i || i>=from+mid.length || Math.abs(q.s-edge.length/2)<READ)));}};
    }
    own.set(key,f);
    return f;
  }};
}
/**
 * Closed (0) or open (1) at each station of a front, from its openness: null where nothing can be read, Infinity where the map cuts an
 * entrance. The one run of states that the readings speak for most, less what its changes cost (Viterbi's walk along the street).
 */
export function fronting(z,curbed) {
  const n=z.length,out=new Uint8Array(n),back=new Uint8Array(n*2),{gain,step,most,turn}=RUN;
  let shut=0,open=-turn/2;
  for (let i=0;i<n;i++) {
    let e=curbed?-.05:.05;
    if (z[i]===Infinity) e=30;
    else if (z[i]!=null) {
      const near=[];
      for (let k=Math.max(0,i-NEAR);k<=Math.min(n-1,i+NEAR);k++) if (z[k]!=null && z[k]<Infinity) near.push(z[k]);
      near.sort((a,b)=>a-b);
      e=Math.max(-most,Math.min(most,gain*(z[i]-(curbed?RUN.kerb:RUN.none))+step*Math.max(0,z[i]-near[near.length>>2]-1)));
    }
    const s=Math.max(shut,open-turn),o=Math.max(open,shut-turn);
    back[i*2]=open-turn>shut?1:0;back[i*2+1]=shut-turn>open?0:1;
    shut=s-e/2;open=o+e/2;
  }
  for (let i=n-1,at=open>shut?1:0;i>=0;at=back[i*2+at],i--) out[i]=at;
  return out;
}
/** Bare and grey six to nine metres behind the kerb: a lot, a forecourt or a yard, and not a lawn or a roofless field. */
const paved=({V,W,L})=>{const a=cell(5),b=cell(9);return middle(V,a,b+1)<.08 && middle(W,a,b+1)<26 && middle(L,a,b+1)<205;};
/** Only where it runs on for ten metres or more: a house drive is not a yard. */
function broad(list) {
  const out=new Array(list.length).fill(false);
  for (let i=0,j;i<list.length;i=j+1) {for (j=i;j<list.length && list[j];j++);if (j-i>=5) out.fill(true,i,j);}
  return out;
}
/**
 * The pale band of a walk in front of a lot, read over the closed stations of a front as roads/edge.js reads one over a whole street:
 * {score, at: metres from the kerb to its middle}. With a lot behind it, half the score is as sure as the whole is elsewhere.
 */
export function walkSeen(rows) {
  let best={score:-20,at:null,n:rows.length};
  if (rows.length<8) return best;
  const across=new Float32Array(rows.length);
  for (let k=cell(0);k<=cell(5.5);k++) {
    let hits=0;
    rows.forEach(({p:{L,G}},r)=>{
      const pale=(L[k]+L[k+1]+L[k+2])/3,green=(G[k]+G[k+1]+G[k+2])/3,inner=(L[k-2]+L[k-1])/2,outer=(L[k+4]+L[k+5])/2;
      const grass=Math.min((G[k-2]+G[k-1])/2,(G[k+4]+G[k+5])/2)-green;
      across[r]=pale<70?-15:Math.max(-15,Math.min(35,(pale-Math.max(inner,outer))*.6+Math.max(-10,Math.min(25,grass))*.8));
      if (across[r]>7) hits++;
    });
    const score=middle(across)+20*hits/rows.length;
    if (score>best.score) best={score,at:FROM+(k+1)*DS,n:rows.length};
  }
  return best;
}
/** Metres from the kerb to the back of the strip at one station, or null where nothing ends it. */
export function depthOf({L,W,V}) {
  const far=[cell(7),CELLS-1],l=middle(L,...far),w=middle(W,...far),v=middle(V,...far);
  const strip=k=>Math.max((V[k]-v)/.08,(W[k]-w)/14,Math.abs(L[k]-l)/16);
  let from=-1;
  for (let k=cell(.5);k<=cell(3);k++) if (strip(k)>1) {from=k;break;}
  if (from<0) return null;
  for (let k=from;k<=cell(7);k++) if (strip(k)<.6) return (k-cell(0))*DS;
  return null;
}
export const standardDepth=d=>DEPTHS.reduce((a,b)=>Math.abs(b-d)<Math.abs(a-d)?b:a);

const WALK={yard:6,plain:10.5},HALF=.8,LONG=16,FLARE=1.2,BACK=4,NEXT=30;
const said=v=>v==null || v===''?null:v!=='no' && v!=='none' && v!=='separate';
/**
 * The walks beside kerbed streets that the map does not draw and one look at the middle of the street misses (unmapped-walks.js), as
 * lines for the walk planner. The band is read over the closed stations alone, so entrances and corners do not hide it; before a car
 * park, where only a kerb, a bed or a walk can stand, a fainter band is sure enough.
 * `have` are the lines already found; box: only streets that come near it, with the next piece of each.
 */
export function frontWalks(edges,reader,have=[],box=null) {
  const off=new Map(have.map(w=>[w.id,w.off])),out=[],idOf=(e,side)=>`${e.id}/walk${side>0?1:0}`;
  for (const edge of edges) {
    if (!edge.curbed || !isFront(edge) || edge.length<4 || box && !overlaps(edge.box,box,NEXT)) continue;
    const turn=list=>list && (edge.streetReverse?list.toReversed():list),mapped=turn(edge.edging?.walks),tags=turn(edge.facts?.walks) ?? [];
    for (const side of [-1,1]) {
      const k=side>0?1:0,id=idOf(edge,side);
      if (off.has(id) || (mapped?.[k].share ?? 0)>.12 || said(tags[k])===false || isDivided(edge) && side<0) continue;
      const f=reader.of(edge,side);
      if (!f || f.walk.n<8) continue;
      if (f.walk.score>(f.faces?WALK.yard:WALK.plain)) {off.set(id,Math.max(HALF,f.walk.at));out.push({edge,side,id});}
    }
  }
  const next=(edge,side,end)=>{const n=onward(edge,end);return n && idOf(n.edge,n.turn?-side:side);};
  return out.map(({edge,side,id})=>{
    // Where two edges of a street meet, their walks do too.
    const own=off.get(id),ends=['a','b'].map(end=>{const o=off.get(next(edge,side,end));return o==null?own:(own+o)/2;});
    const n=Math.max(2,Math.round(edge.length/6)),points=[];
    for (let i=0;i<=n;i++) {
      const s=edge.length*i/n,p=pointAt(edge.points,s),d=(kerbAt(edge,s,side)+(i===0?ends[0]:i===n?ends[1]:own))*side;
      points.push([p.x-p.dz*d,p.z+p.dx*d]);
    }
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
    return {id,cls:'footway',sidewalk:true,crosswalk:false,unmapped:true,surface:'concrete',points,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
  });
}
/**
 * What is laid along the fronts of a tile: {strips, broad, cores, gaps, stubs}: lists of rings, and
 * stubs, the ends of the map's own aisles and drives ({points, half}). strips: kerb, turf or planting between the kerb and
 * what is paved behind it (broad: those before a lot
 * or a yard, not a house; cores: their first metre and a half, which no aisle beside the street may take); gaps: the entrances cut through
 * them, their sides flared at the kerb, and `back`, the ground each one must lead to.
 */
export function layFronts(edges,reader,box) {
  const strips=[],broad=[],cores=[],gaps=[],stubs=[];
  for (const edge of edges) {
    if (!isFront(edge) || !overlaps(edge.box,box,edge.half+12)) continue;
    for (const side of [-1,1]) {
      // On its left a carriageway of a divided street has the median (streetscape/medians.js).
      const cuts=entrancesOf(edge,side),f=isDivided(edge) && side<0 || !cuts.length && reader.plain(edge,side)?null:reader.of(edge,side);
      if (!f) continue;
      const across=s=>{
        const p=pointAt(edge.points,Math.max(0,Math.min(edge.length,s))),over=s<0?s:Math.max(0,s-edge.length),kerb=kerbAt(edge,s,side);
        return d=>{const r=(kerb+d)*side;return [p.x+p.dx*over-p.dz*r,p.z+p.dz*over+p.dx*r];};
      },at=(s,d)=>across(s)(d);
      const half=f.step/2,shut=[];
      for (let i=0,j;i<=f.n;i=j) {
        for (j=i;j<=f.n && f.state[j]===f.state[i];j++);
        // A run reaches half way to the next one, and past the edge's end by a hair, to meet the next edge's.
        const s0=i?i*f.step-half:-.3,s1=j<=f.n?(j-1)*f.step+half:edge.length+.3;
        if (!near(edge,s0,s1,box)) continue; // a long street runs far past the tile
        if (f.state[i]) {
          if (cuts.some(c=>c.s>=s0-2 && c.s<=s1+2) && s1-s0<LONG) continue; // the map's own: cut below, at its own place and width
          const deep=standardDepth(f.depth(i,j))+.5,n=Math.max(1,Math.ceil((s1-s0)/6)),back=[];
          for (const [d,way] of [[deep,1],[deep+BACK,-1]]) for (let k=0;k<=n;k++) back.push(at(s0+(s1-s0)*(way>0?k:n-k)/n,d));
          gaps.push({ring:mouth(at,s0,s1,deep),back,edge,side,s0,s1,yard:f.yard.slice(i,j).filter(Boolean).length*2>=j-i});
        } else shut.push([s0,s1,i,j]);
      }
      for (const [s0,s1,i,j] of shut) {
        const deep=standardDepth(f.depth(i,j)),n=Math.max(1,Math.ceil((s1-s0)/3)),inner=[],near=[],outer=[];
        for (let k=0;k<=n;k++) {const to=across(s0+(s1-s0)*k/n);inner.push(to(-.3));near.push(to(PLAIN));outer.push(to(deep));}
        const ring=[...inner,...outer.reverse()];
        strips.push(ring);cores.push([...inner,...near.reverse()]);
        if (f.yard.slice(i,j).filter(Boolean).length*2>j-i) broad.push(ring);
      }
      for (const c of cuts) if (near(edge,c.s-c.half,c.s+c.half,box)) {
        gaps.push({ring:mouth(at,c.s-c.half,c.s+c.half,2),edge,side,s0:c.s-c.half,s1:c.s+c.half,map:true});
        stubs.push({points:c.out?slice(c.edge.points,0,edge.half+14):slice(c.edge.points,c.edge.length-edge.half-14,c.edge.length),half:c.edge.half});
      }
    }
  }
  return {strips,broad,cores,gaps,stubs};
}
/** Does anything beside this stretch of a street come into the box? */
function near(edge,s0,s1,box) {
  const xs=[],zs=[];
  for (const [x,z] of slice(edge.points,Math.max(0,s0),Math.min(edge.length,s1))) {xs.push(x);zs.push(z);}
  return !xs.length || overlaps([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],box,edge.half+16);
}
/** An entrance through a strip from s0 to s1, out to `deep` metres: straight sides, flared over the first two metres. */
const mouth=(at,s0,s1,deep)=>[at(s0-FLARE,-.3),at(s0-FLARE,0),at(s0,Math.min(2,deep*.8)),at(s0,deep),at((s0+s1)/2,deep),at(s1,deep),at(s1,Math.min(2,deep*.8)),at(s1+FLARE,0),at(s1+FLARE,-.3),at((s0+s1)/2,-.3)];
