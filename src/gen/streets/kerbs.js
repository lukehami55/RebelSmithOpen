// Kerbside parking. A street whose blocks stand wall to wall along the walk has cars at its curbs: both sides where its
// pavement holds them, slanted where it is wide and slow. Judged block by block from the mapped outlines over the whole
// length of the block, so every tile that meets a block says the same.
import {offsetLine,pointAt,project,samples} from '../../core/line.js';
import {heading} from '../roads/network.js';
import {hashPoint,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {insidePolygon,overlaps} from '../../data/geography.js';
import {asPlanned} from '../streets2/section.js';
import {packed} from '../ground/parking-demand.js';
import {APPROACH,addParking,fitWalks,slantParking,specKerb} from '../streets2/kerbside.js';
import {planTapers} from '../roads/gores.js';
import {alignSplits,pairCarriageways} from '../roads/splits.js';

const CLASS=/^(residential|unclassified|living_street|tertiary|secondary|primary)$/,STEP=6,WALL=7.5,LANE=3.2,BAY=2.35,LONG=6.6,SLANT={angle:Math.PI/3,depth:5.3,pitch:3.1};

const FAR=15;
/** Share of a block's length with a wall close behind the curb, on its right and left; `gap`: how far off those walls stand. */
export function wallShares(edge,built) {
  const reach=Math.min(FAR,edge.half+WALL),walls=built.filter(b=>b.solid!==false && b.area>45 && overlaps(b.box,edge.box,reach)),hit=[0,0],n=[0,0],gaps=[],sides=[[],[]],hits=[[],[]];
  // The decision (shares, gaps) is read over the piece's middle 200 m only, which every tile that paints the piece holds the buildings of
  // (vectors.js keeps buildings 240 m past a tile's window): one street, one decision in every tile. Walls are found along all of it.
  const mid=edge.length/2,inMiddle=s=>Math.abs(s-mid)<=100;
  for (const p of samples(edge.points,STEP)) {
    if (p.s<10 || p.s>edge.length-10) continue;
    const counted=inMiddle(p.s);
    [1,-1].forEach((side,k)=>{
      if (counted) n[k]++;
      for (let d=3;d<=reach;d+=.5) {
        const x=p.x-p.dz*side*d,z=p.z+p.dx*side*d;
        if (walls.some(b=>x>b.box[0] && z>b.box[1] && x<b.box[2] && z<b.box[3] && (!b.outer || insidePolygon(x,z,{outer:b.outer,holes:[]})))) {if (counted) {hit[k]++;gaps.push(d);sides[k].push(d);}hits[k].push({s:p.s,x,z,ox:-p.dz*side,oz:p.dx*side});break;}
      }
    });
  }
  const low=list=>list.length?list.sort((a,b)=>a-b)[Math.floor(list.length*.15)]:Infinity;
  // `gaps`: the same, each side ([right,left]); `hits`: where each side's walls stand ({s, x,z on the wall, ox,oz outward}).
  return Object.assign(hit.map((v,k)=>n[k]?v/n[k]:0),{gap:low(gaps),gaps:sides.map(low),hits});
}

/** What a block's curbs hold: {right,left: 'along'|'slant'|null} or null; and the lanes that leaves. */
export function kerbPlan(edge,shares) {
  const plan=blockPlan(edge,shares);
  if (!plan) return null;
  const [left,right]=edge.survey?.parking ?? [];
  if (left==='no') plan.left=null;
  if (right==='no') plan.right=null;
  if (plan.right==='slant' && !/diagonal|perpendicular/.test(right)) plan.right='along';
  if (plan.left==='slant' && !/diagonal|perpendicular/.test(left)) plan.left='along';
  return plan.left || plan.right?plan:null;
}
function blockPlan(edge,shares) {
  if (!CLASS.test(edge.cls) || edge.link || edge.bridge || edge.freeway || edge.divided || !edge.curbed || edge.length<34) return null;
  const [r,l]=shares,most=Math.max(r,l),least=Math.min(r,l);
  if (most<.5 || r+l<.75) return null;
  const width=edge.half*2,slow=edge.rank<6,both=least>.2;
  if (edge.oneway) {
    if (width<LANE+BAY+.1) return null;
    const two=width>=LANE*.95+2*BAY;
    return {right:two || r>=l?'along':null,left:two || l>r?'along':null,lanes:[Math.max(1,Math.floor((width-(two?2:1)*BAY)/3)),0],centre:0,shift:two?0:r>=l?1:-1};
  }
  // Angled bays only where the survey says so (parking:<side>:orientation): else cars stand along the kerb.
  const angled=(edge.survey?.parking ?? []).some(v=>/diagonal|perpendicular/.test(v ?? ''));
  if (slow && both && angled && width>=2*(LANE+SLANT.depth)+.2) return {right:'slant',left:'slant',lanes:[1,1],centre:0};
  if (width>=2*(LANE+BAY)-.5) {
    const room=width-2*BAY,each=Math.max(1,Math.floor(room/2/3.05)),centre=edge.centre && room-each*2*3.05>=2.9?Math.min(edge.centre,room-each*2*3.05):0;
    return {right:'along',left:'along',lanes:[each,each],centre};
  }
  // One side, and drivers give way to one another.
  if (width>=2*2.7+BAY && edge.lanes[0]<2) return {right:r>=l?'along':null,left:r>=l?null:'along',lanes:edge.lanes,centre:0,tight:true};
  return null;
}
const fitLanes=edge=>{
  const each=edge.oneway?Math.max(1,Math.floor((edge.half*2-.6)/3)):Math.max(1,Math.floor((edge.half-(edge.centre ?? 0)/2-.2)/3));
  if (edge.centre && edge.half-edge.centre/2<3) edge.centre=0;
  edge.lanes=edge.lanes.map(n=>Math.min(n,each));
};
/** [right, left]: a tram or light rail track runs along the street near that kerb (its kerb lane is the track's). */
export function tramSides(edge,rails) {
  const out=[false,false],trams=(rails ?? []).filter(r=>/^(tram|light_rail)$/.test(r.kind ?? '') && overlaps(r.box,edge.box,edge.half+6));
  if (!trams.length) return out;
  for (const s of samples(edge.points,8)) for (const t of trams) {
    const q=project(t.points,s.x,s.z);
    if (!q || Math.abs(q.dx*s.dx+q.dz*s.dz)<.9) continue;
    const o=(q.x-s.x)*-s.dz+(q.z-s.z)*s.dx;
    if (Math.abs(o)>edge.half-3.6 && Math.abs(o)<edge.half+3) out[o>0?0:1]=true;
  }
  return out;
}
/**
 * The walk of a walled block's side runs from the kerb to the building line (downtown practice: no strip of other ground between), along
 * each run of walls the block's wall probe met (cut at alleys and open lots). Rings for the ground's walks (ground/regions.js).
 */
export function frontageWalks(edges,box) {
  const out=[];
  for (const edge of edges) {
    if (!edge.frontage || !overlaps(edge.box,box,edge.half+FAR)) continue;
    edge.frontage.forEach((list,k)=>{
      const side=k?-1:1;
      for (let i=0;i<list.length;) {
        let j=i;
        while (j+1<list.length && list[j+1].s-list[j].s<=STEP*1.5) j++;
        const run=list.slice(i,j+1);
        i=j+1;
        if (run.length<2) continue;
        const inner=[],outer=[],at=(s,h)=>{
          const q=pointAt(edge.points,Math.max(0,Math.min(edge.length,s))),o=edge.half-.05;
          inner.push([q.x-q.dz*o*side,q.z+q.dx*o*side]);
          // Out to the wall the probe met, and on under it (the footprint cuts the walk off at its face).
          const d=Math.hypot(h.x-q.x,h.z-q.z)+.8;
          outer.push([q.x-q.dz*d*side,q.z+q.dx*d*side]);
        };
        at(run[0].s-STEP/2,run[0]);
        for (const h of run) at(h.s,h);
        at(run.at(-1).s+STEP/2,run.at(-1));
        out.push({outer:[...inner,...outer.reverse()]});
      }
    });
  }
  return out;
}
/** Before lanes and paint: blocks with parked curbs keep their lanes off them. */
export function fitKerbs(network,tile) {
  // The carriageways of a divided stretch stand apart from the node where the map parts them (roads/splits.js).
  if (network.nodes) alignSplits(network);
  const built=tile.vectors.built ?? [];
  if (built.length) fitWalls(network,tile,built);
  // Carriageways of a painted median stand side by side whatever the map's line spacing (roads/splits.js).
  if (network.nodes) pairCarriageways(network,tile);
  // Widths changed here taper into their neighbours' as those set by the network do (no step from one piece to the next).
  if (network.nodes) planTapers(network.nodes);
}
function fitWalls(network,tile,built) {
  const before=new Map(),short=[];
  for (const edge of network.edges) {
    // A trunk through a town (a main street, not a freeway) planned by the engine keeps its kerbs too.
    if (!overlaps(edge.box,tile.padded,4) || !(CLASS.test(edge.cls) || edge.cls==='trunk' && !edge.freeway && asPlanned(edge)) || edge.half<2.7) continue;
    const shares=wallShares(edge,built);
    // Planned from the survey's tags (gen/streets2): its parking lanes are the bays, and its width already holds them.
    if (asPlanned(edge)) {
      if (edge.link || edge.bridge || edge.freeway) continue;
      before.set(edge,edge.laneSpec.map(l=>({...l})));
      // A short piece (split at a crossing or a bend) parks where the survey says, as its neighbours do.
      if (edge.length<SHORT) {const k=specKerb(edge,false);if (k) edge.kerb=k;short.push(edge);continue;}
      const walled=edge.curbed && !edge.divided && Math.max(...shares)>=.5 && shares[0]+shares[1]>=.75;
      // Cars stand at the kerbs of a walled block: the planned street makes room for them, as far as the walls and walks allow.
      if (walled && shares.gap<FAR) addParking(edge,Math.max(edge.half,shares.gap-(shares.gap<6?1.9:shares.gap<9?2.5:3.2)),{trams:tramSides(edge,tile.vectors.rails),shares});
      if (walled) slantParking(edge,shares);
      // A side lined with walls gets its downtown walk whatever the other side is (a garage, a plaza, a lot).
      if (edge.curbed && !edge.divided && Math.max(...shares)>=.5) {fitWalks(edge,shares);edge.frontage=shares.hits.map((h,k)=>shares[k]>=.5?h:[]);}
      const k=specKerb(edge,walled);
      if (k) edge.kerb=k;
      continue;
    }
    // Pavement seen from wall to wall is a street and its walks.
    if (edge.curbed && !edge.divided && shares[0]+shares[1]>=.75 && shares.gap<FAR) {
      const walk=shares.gap<6?1.9:shares.gap<9?2.5:3.2;
      // Homes shoulder to shoulder keep their cars in the street: both kerbs have room for them, and the walks give what that takes (to 1.6 m).
      const cars=edge.cls==='residential' && !edge.oneway && packed(edge.density)>.5?Math.min(4.25,Math.floor((shares.gap-1.6)*4)/4):0;
      edge.half=Math.min(edge.half,Math.max(edge.oneway?2.45:3,cars,Math.round((shares.gap-walk)*4)/4));
      fitLanes(edge);
    }
    const plan=kerbPlan(edge,shares);
    if (!plan) continue;
    edge.kerb=plan;
    edge.lanes=plan.lanes.slice();edge.centre=plan.centre;
  }
  carryKerbs(short,before);
}

// One street, one section: the short pieces a junction or a crossing splits off (never judged for walls) take what the street's long pieces
// either side of them made of the same lane list, so lanes and kerbs do not step 4-3-4 across a junction.
const SHORT=34,CHAIN=60;
const keyOf=s=>s.map(l=>`${l.kind}${l.dir ?? ''}${l.stand ?? ''}:${(l.to-l.from).toFixed(1)}`).join(' ');
const turned=s=>Object.assign(s.map(l=>({...l,from:-l.to,to:-l.from,...(l.dir?{dir:-l.dir}:{})})).reverse(),{half:s.half});
/** The long piece of the same street straight on past `end`, through short pieces planned alike: {o, flip (runs the other way)} or null. */
function beyond(edge,end,before) {
  const mine=keyOf(before.get(edge));
  let at=edge,side=end,flip=false,run=0;
  for (;;) {
    const node=at[side],u=heading(at,side);
    const on=(node?.edges ?? []).map(q=>q.edge).filter(o=>o!==at && before.has(o) && o.cls===edge.cls && o.oneway===edge.oneway && (edge.name?o.name===edge.name:o.osm===edge.osm)
      && (o.a===node || o.b===node) && (([x,z])=>u[0]*x+u[1]*z<-.8)(heading(o,o.a===node?'a':'b')));
    if (on.length!==1) return null;
    const o=on[0],same=side==='b'?o.a===node:o.b===node;
    if (!same && edge.oneway) return null;
    flip=flip!==!same;
    if (keyOf(flip?turned(before.get(o)):before.get(o))!==mine) return null;
    if (o.length>=SHORT) return {o,flip};
    if ((run+=o.length)>CHAIN) return null;
    at=o;side=o.a===node?'b':'a';
  }
}
function carryKerbs(short,before) {
  const takes=[];
  for (const edge of short) {
    const ends=['a','b'].map(end=>beyond(edge,end,before));
    if (!ends[0] || !ends[1]) continue;
    const specs=ends.map(({o,flip})=>flip?turned(o.laneSpec):o.laneSpec),key=keyOf(specs[0]);
    if (key!==keyOf(specs[1]) || key===keyOf(before.get(edge))) continue;
    takes.push([edge,specs[0],ends.reduce((n,{o,flip})=>n+(o.shift ?? 0)*(flip?-1:1),0)/2]);
  }
  // Read from the long pieces only, so the answer does not hang on the order of the short ones.
  for (const [edge,spec,shift] of takes) {
    const s=Object.assign(spec.map(({...l})=>l),{half:spec.half});
    edge.laneSpec=s;edge.half=s.half;
    edge.lanes=[s.filter(q=>q.kind==='lane' && q.dir>0).length,s.filter(q=>q.kind==='lane' && q.dir<0).length];
    const d=shift-(edge.shift ?? 0);
    if (Math.abs(d)>.01) {
      edge.points=offsetLine(edge.points,d);edge.shift=shift;
      edge.box=edge.points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
    }
    const k=specKerb(edge,true);
    if (k) edge.kerb=k;
  }
}

/** Parked cars, as stalls for parkCars. blocked(x,z,ox,oz): (x,z) is not roadway, or a drive opens behind it. crosswalks: mapped crossing
 *  lines; no car stands within 6 m of one (US practice: 20 ft clear at a crosswalk). */
export function kerbStalls(edges,bounds,blocked,origin=null,crosswalks=[]) {
  const out=[],near=(x,z)=>crosswalks.some(c=>x>c.box[0]-7 && x<c.box[2]+7 && z>c.box[1]-7 && z<c.box[3]+7 && project(c.points,x,z).distance<6);
  for (const edge of edges) if (edge.kerb && overlaps(edge.box,bounds,4)) for (const q of bays(edge)) {
    if (q.x<bounds[0]-3 || q.x>=bounds[2]+3 || q.z<bounds[1]-3 || q.z>=bounds[3]+3 || blocked(q.ox,q.oz,q.x,q.z) || near(q.x,q.z)) continue;
    const roll=rng(hashPoint(...fixedOf(q.x,q.z,origin),47))();
    out.push({x:q.x,z:q.z,fx:q.fx,fz:q.fz,ox:q.ox,oz:q.oz,occupancy:1,curb:q.kind==='along',roll,full:edge.rank<=4?packed(edge.density):0,slant:q.kind==='slant',...(q.long?{long:q.long}:{})});
  }
  return out;
}
// Where a side's bays run: clear of the corners, and of the last stretch where its kerb lane turns (`kerb.approach`).
// A joint where the street only carries on (two pieces of one street, no other street) needs no corner clearance.
const junction=node=>!node?.edges || node.edges.filter(q=>q.edge.service!=='driveway' && q.edge.cls!=='track').length>2;
const clear=(edge,end,turn)=>!junction(edge[end])?.5:Math.max((end==='a'?edge.trimA:edge.trimB)+(turn?APPROACH:8.5),9);
const runOf=(edge,k)=>{const end=edge.kerb.approach?.[k];return [clear(edge,'a',end==='a'),edge.length-clear(edge,'b',end==='b')];};
/** After ground/parking.js kerbsideClass: a bay by shops and offices (park 6) is taken nine times in ten before the hour's presence, one by homes
 *  about two in three (fewer angled), on a packed street four in five. */
export const kerbKept=p=>!('roll' in p) || p.roll<=(p.park===6?.9:p.slant?.6:.68+.12*(p.full ?? 0));
/** How deep a side's angled bays are: the planned parking lane's width at that kerb (5.0-5.2 m, section.js), else the kit's. */
export function slantDepth(edge,side) {
  const s=edge.laneSpec,l=s?.length?side>0?s.at(-1):s[0]:null;
  return l?.kind==='parking' && /diag|perp/.test(l.stand ?? '') && Math.abs(s.half-edge.half)<.05?Math.max(4.2,Math.min(SLANT.depth,l.to-l.from)):SLANT.depth;
}
// The same pitch, divider direction and depth must drive paint and vehicles.
function bayGeometry(edge,side,kind) {
  if (kind==='along') return {pitch:LONG,c:0,s:1,long:BAY};
  const square=edge.survey?.parking?.[side>0?1:0]==='perpendicular' ||
    (side>0?edge.laneSpec?.at(-1):edge.laneSpec?.[0])?.stand==='perpendicular';
  const s=square?1:Math.sin(SLANT.angle);
  return {pitch:square?2.7:SLANT.pitch,c:square?0:Math.cos(SLANT.angle),s,long:slantDepth(edge,side)/s};
}
export function bays(edge) {
  const out=[];
  for (const [kind,side] of [[edge.kerb.right,1],[edge.kerb.left,-1]]) {
    if (!kind || edge.survey?.parking?.[side>0?1:0]==='no') continue;
    const [from,to]=runOf(edge,side>0?0:1);
    const {pitch,c,s,long}=bayGeometry(edge,side,kind),n=Math.floor((to-from)/pitch),start=from+(to-from-n*pitch)/2;
    for (let i=0;i<n;i++) {
      const p=pointAt(edge.points,start+pitch*(i+.5)),way=edge.oneway?1:side,nx=-p.dz*side,nz=p.dx*side;
      if (kind==='along') out.push({kind,x:p.x+nx*(edge.half-1.2),z:p.z+nz*(edge.half-1.2),fx:p.dx*way,fz:p.dz*way,ox:p.x+nx*(edge.half+1.2),oz:p.z+nz*(edge.half+1.2)});
      else {
        // The stall's middle: its lines (paintKerbs) run back from the kerb along the car's heading, so half their length back from this
        // station's kerb point, not straight out from it (that stood each car across a line, by depth/2/tan(angle) = 1.5 m).
        // `long`: the stall's length along the car, so the car can be pulled up to the kerb (ground/parking.js parkCars).
        const fx=p.dx*side*c+nx*s,fz=p.dz*side*c+nz*s,t=long/2,d=edge.half-.15;
        out.push({kind,x:p.x+nx*d-fx*t,z:p.z+nz*d-fz*t,fx,fz,long,ox:p.x+nx*(edge.half+1.2),oz:p.z+nz*(edge.half+1.2)});
      }
    }
  }
  return out;
}
// Shops, food, banks and the like: what a street with meters has along it. A business run from a home says nothing of its street.
const TRADE=/retail|shop|store|restaurant|cafe|coffee|bakery|\bbar\b|pub|eat|food|bank|salon|barber|pharmacy|theat|cinema|hotel|laundr/i,MAIN=55,SHOPS=5;
/**
 * Are the stalls along this kerb painted? American home streets carry no stall marks; cars simply stand there. Marked are angled bays,
 * kerbs the survey says are marked, paid or timed, and stretches with shops: SHOPS of them within MAIN metres (inside every tile's margin,
 * so both sides of a seam agree). Returns (x,z)=>boolean.
 */
export function markedKerb(edge,side,kind,shops=[]) {
  if (kind==='slant') return ()=>true;
  const t=edge.facts?.tags ?? {},say=k=>t[`parking:${side>0?'right':'left'}:${k}`] ?? t[`parking:both:${k}`],m=say('markings');
  if (m) return ()=>m!=='no';
  if (/^(yes|interval)$/.test(say('fee') ?? '') || /ticket|disc/.test(say('authentication') ?? '')) return ()=>true;
  return (x,z)=>shops.reduce((n,p)=>n+(Math.hypot(p.x-x,p.z-z)<MAIN),0)>=SHOPS;
}
export const shopsOf=places=>(places ?? []).filter(p=>p.confidence>=.5 && TRADE.test([p.category,...(p.kinds ?? [])].join(' ')));
/** Stall marks: ticks along the curb, or slanted lines. places: the businesses near (vectors.places). */
export function paintKerbs(paint,edges,bounds,blocked,white,places=[]) {
  const shops=shopsOf(places);
  for (const edge of edges) {
    if (!edge.kerb || edge.kerb.tight || !overlaps(edge.box,bounds,4)) continue;
    for (const [kind,side] of [[edge.kerb.right,1],[edge.kerb.left,-1]]) {
      if (!kind || edge.rank<4 && kind!=='slant' || edge.survey?.parking?.[side>0?1:0]==='no') continue;
      const {pitch,c,s,long:l}=bayGeometry(edge,side,kind),[from,to]=runOf(edge,side>0?0:1),n=Math.floor((to-from)/pitch),start=from+(to-from-n*pitch)/2;
      if (n<1) continue;
      const marked=markedKerb(edge,side,kind,shops);
      for (let i=0;i<=n;i++) {
        const p=pointAt(edge.points,start+pitch*i),nx=-p.dz*side,nz=p.dx*side,x=p.x+nx*(edge.half-.6),z=p.z+nz*(edge.half-.6);
        if (!marked(x,z) || blocked(p.x+nx*(edge.half+1.2),p.z+nz*(edge.half+1.2),x,z)) continue;
        // Forward towards the curb, from the stall's mouth.
        const dx=p.dx*side*c+nx*s,dz=p.dz*side*c+nz*s,mx=p.x+nx*(edge.half-.15)-dx*l,mz=p.z+nz*(edge.half-.15)-dz*l;
        paint.polygon([mx,mz],dx,dz,[[0,-.05],[l-.1,-.05],[l-.1,.05],[0,.05]],white);
        if (kind==='along') paint.polygon([mx,mz],dx,dz,[[-.05,-.45],[.05,-.45],[.05,.45],[-.05,.45]],white);
      }
    }
  }
}
