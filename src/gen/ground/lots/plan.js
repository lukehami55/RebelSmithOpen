// Lot planner: rows seen in the picture first, then rows the map implies, then ordinary rows where
// neither says anything. Every stall keeps a clear aisle in front of it; every row ends at an island,
// a drive aisle or the lot's edge. Decisions reach at most 64 m, so tiles sharing a lot agree.
import {samples,project} from '../../../core/line.js';
import {insidePolygon,overlaps} from '../../../data/geography.js';
import {hashPoint} from '../../../core/rng.js';
import {fixedOf} from '../../../core/fixed.js';
import {isMinor} from '../../roads/network.js';
import {DEPTH} from './rows.js';
import {Bins,StallSet,collide,comesNear,corners} from './stalls.js';
import {guessAisles,guessEdges,guessLots,guessPartners,guessWalls} from './guess.js';
import {readEvidence} from '../evidence.js';
import {dressForecourt,dressLane,planService} from './service.js';
import {planExits,planFireLanes} from './marks.js';
import {extendRows,pairRows} from './lay.js';
import {rigLots} from './trucks.js';

export const PITCH=2.75,AISLE=7.2;
const CLEAR=5;
/** Math.hypot(...)<r, with the root left out where it is plain. */
const within=(p,x,z,r)=>{const dx=p.x-x,dz=p.z-z,d=dx*dx+dz*dz;return d<r*r*.999999 || d<r*r*1.000001 && Math.hypot(dx,dz)<r;};

/** Plans one window. blocked(x,z): through roads, buildings, water. paved(x,z): lot pavement. */
export function planLots(tile,network,blocked,paved) {
  const read=tile.lotRead ?? {stalls:[]},evidence=readEvidence(tile),through=[],aisles=[];
  for (const e of network.edges) {
    if (!isMinor(e) || e.bridge || !overlaps(e.box,tile.padded,12)) continue;
    if (e.service==='parking_aisle') aisles.push(e);
    else if (e.service!=='driveway' && e.cls!=='unknown' && e.cls!=='track') through.push(e);
  }
  const service=planService(tile);
  for (const l of service.lanes) through.push({points:l.points,half:l.half,box:l.box,service:'lane',cls:'service'});
  const edgeBins=new Bins(16);
  for (const e of [...through,...aisles]) for (const p of samples(e.points,4)) edgeBins.add({x:p.x,z:p.z,e});
  const nearEdges=(x,z,r)=>{const out=new Set();for (const p of edgeBins.near(x,z,r+4)) if (within(p,x,z,r+4)) out.add(p.e);return out;};
  const open=(x,z)=>paved(x,z) && !blocked(x,z);
  // Share of a stall (plus `ahead` metres of aisle) that really is lot pavement.
  const roofed=(x,z)=>service.forecourts.some(c=>insidePolygon(x,z,{outer:c.outer,holes:[]}));
  const carried=(p,f0=-.46,f1=.46)=>{
    // Rows are not read off canopy roofs.
    if (roofed(p.x,p.z)) return 0;
    let n=0,hit=0;
    for (const f of [f0,(f0+f1)/2,f1]) for (const r of [-.4,0,.4]) {n++;hit+=open(p.x+p.fx*p.depth*f+p.ux*p.pitch*r,p.z+p.fz*p.depth*f+p.uz*p.pitch*r)?1:0;}
    return hit/n;
  };
  const inLane=(p,seen)=>{
    for (const e of nearEdges(p.x,p.z,6)) {
      const least=e.service==='lane'?DEPTH/2+1.5:e.service==='parking_aisle'?(seen?1.6:DEPTH/2+2.4):(seen?1.5:DEPTH/2+Math.min(e.half,3.2));
      if (comesNear(e.points,p.x,p.z,least)) return true;
    }
    return false;
  };
  const set=new StallSet(),rows=read.rows ?? [];
  for (const s of read.solved ?? []) if (carried(s)>.7 && !inLane(s,true)) set.offer({...s,ring:null});
  for (const s of read.stalls) if (carried(s)>.75 && !inLane(s,true)) set.offer({...s,ring:null,score:1+s.score,seen:true});
  set.settle(3);
  // A reading no car could use says nothing about the lot round it.
  clearAisles(set,open);
  const seenBins=new Bins(24);
  for (const s of set.kept) if (!s.gone) seenBins.add(s);
  const context={tile,open,nearEdges,blocked,aisles,through,evidence,set,carried,inLane,raw:read.raw ?? (()=>1),decided:read.decided,shows:p=>read.shows?.(p,p) || occupied(p,evidence,tile.imagery)===1,
    seenList:([x0,z0,x1,z1],r)=>{const out=[];for (const s of set.kept) if (!s.gone && s.seen && s.x>x0-r && s.x<x1+r && s.z>z0-r && s.z<z1+r) out.push(s);return out;},
    // Mostly slanted rows hereabouts?
    slanted(x,z) {let n=0,a=0;for (const s of seenBins.near(x,z,42)) if (within(s,x,z,42)) {n++;a+=s.angled?1:0;}return n>5 && a>n*.5;},
    seenNear:(x,z,r)=>seenBins.some(x,z,r,s=>within(s,x,z,r))};
  const ways={solid:open,free:p=>set.free(corners(p,.22),p.x,p.z),offer:p=>set.offer({...p,ring:null}),
    fits:p=>carried(p)>.85 && !inLane(p,true),
    seen:(p,r)=>read.shows?.(p,r) ?? false};
  extendRows(rows,ways);
  set.settle(3);
  pairRows(rows,ways);
  set.settle(4);
  const near=new Bins(24);
  for (const s of set.kept) if (!s.gone && s.row) near.add(s);
  // Lots of truck stops and travel centres are laid out for rigs: only car rows the photograph shows are drawn there.
  const forRigs=rigLots(tile);
  for (const guess of [guessPartners,guessAisles,guessEdges,guessLots,guessWalls]) {
    guess(context,p=>{
      if (carried(p)<.95 || inLane(p,false)) return;
      if (forRigs.some(l=>p.x>l.box[0] && p.x<l.box[2] && p.z>l.box[1] && p.z<l.box[3] && insidePolygon(p.x,p.z,l))) return;
      // Where a lot's rows are known, others need a sign of their own.
      let known=0;
      for (const q of near.near(p.x,p.z,34)) if (within(q,p.x,p.z,34)) known++;
      if (known<16 || guess===guessEdges || read.shows?.(p,p)) set.offer(p);
    });
    set.settle(4);
  }
  bridge(context);
  matchHeads(set);
  // Reserve only the observed heavy-vehicle footprints, including their reach across a tile edge.
  let industryFree=()=>true;
  if (tile.industryStands?.length) {
    const stands=new Bins(20);
    let reach=0;
    for (const q of tile.industryStands) {stands.add(q);reach=Math.max(reach,Math.hypot(q.box[2]-q.box[0],q.box[3]-q.box[1])/2);}
    industryFree=(ring,x,z)=>{
      let r=0;
      for (const p of ring) r=Math.max(r,Math.abs(p[0]-x),Math.abs(p[1]-z));
      for (const q of stands.near(x,z,reach+r)) if (collide(ring,q.outer)) return false;
      return true;
    };
    for (const p of set.list()) if (!industryFree(p.ring,p.x,p.z)) p.gone=true;
  }
  clearAisles(set,open);
  const stalls=set.list();
  const islands=planIslands(set,stalls,open,nearEdges,evidence).filter(i=>industryFree(i.ring,i.x,i.z));
  for (const p of stalls) p.occupied=occupied(p,evidence,tile.imagery);
  const marks=planExits(tile,network,paved),furniture=[];
  for (const lane of service.lanes) {
    const free=(ring,x,z,r)=>set.free(ring,x,z,r) && industryFree(ring,x,z) && !islands.some(i=>Math.hypot(i.x-x,i.z-z)<r+4 && collide(i.ring,ring));
    const dress=dressLane(lane,open,free);
    islands.push(...dress.islands);furniture.push(...dress.furniture);marks.arrows.push(...dress.arrows);marks.words.push(...dress.words);
  }
  for (const court of service.forecourts) furniture.push(...dressForecourt(court,open,(x,z)=>open(x,z)?'parking':blocked(x,z)?'blocked':'ground'));
  marks.words.push(...planFireLanes(tile,open).filter(q=>{let n=0;for (const s of set.bins.near(q.x,q.z,30)) if (!s.gone && ++n>7) return true;return false;}).filter(q=>set.free([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[q.x+a,q.z+b]),q.x,q.z,6)));
  return {stalls,islands,set,open,nearEdges,marks,furniture,service};
}

/** Two rows nose to nose carry one set of lines: where their marks nearly meet, the less sure row moves onto the other's. */
function matchHeads(set) {
  const seen=new Set();
  for (const p of set.list().toSorted((a,b)=>a.score-b.score || a.x-b.x || a.z-b.z)) {
    if (seen.has(p)) continue;
    const run=[p];
    for (const k of [1,-1]) {let q=p,side=k;for (let i=0;i<60;i++) {const o=set.beside(q,side);if (!o || run.includes(o)) break;if (o.ux*q.ux+o.uz*q.uz<0) side=-side;run.push(o);q=o;}}
    for (const q of run) seen.add(q);
    const off=[],better=[];
    for (const q of run) for (const o of set.bins.near(q.x+q.fx*q.depth,q.z+q.fz*q.depth,2)) {
      if (o.gone || q.fx*o.fx+q.fz*o.fz>-.985 || Math.abs(o.pitch-q.pitch)>.09) continue;
      const dx=o.x-q.x,dz=o.z-q.z,u=dx*p.ux+dz*p.uz,v=dx*q.fx+dz*q.fz;
      if (Math.abs(v-q.depth)<.9 && Math.abs(u)<q.pitch*.5) {off.push(u);better.push(o.score-q.score);}
    }
    if (off.length<3 || off.length<run.length*.4) continue;
    const mean=off.reduce((a,b)=>a+b,0)/off.length,spread=Math.sqrt(off.reduce((a,b)=>a+(b-mean)**2,0)/off.length);
    if (Math.abs(mean)<.06 || Math.abs(mean)>p.pitch*.42 || spread>.3 || better.reduce((a,b)=>a+b,0)<0) continue;
    // Moved, a row may not lie over another.
    const moved=run.map(q=>({...q,x:q.x+p.ux*mean,z:q.z+p.uz*mean}));
    if (moved.some(m=>{for (const o of set.bins.near(m.x,m.z,9)) if (!o.gone && !run.includes(o) && collide(corners(m,.22),o.ring)) return true;return false;})) continue;
    run.forEach((q,i)=>{q.x=moved[i].x;q.z=moved[i].z;q.ring=corners(q,.22);});
  }
}

/** Breaks within a row: what stands between two ends of one line is stalls, unless something green stands there. */
function bridge({set,carried,evidence,raw}) {
  const veg=(x,z)=>evidence?.veg(x,z) ?? 0,made=[];
  for (const p of set.list()) for (const k of [1,-1]) {
    if (set.beside(p,k)) continue;
    let best=null;
    for (const q of set.bins.near(p.x+p.ux*k*20,p.z+p.uz*k*20,22)) {
      if (q.gone || q===p || p.fx*q.fx+p.fz*q.fz<.95 || Math.abs(p.angled-q.angled)) continue;
      const dx=q.x-p.x,dz=q.z-p.z,u=(dx*p.ux+dz*p.uz)*k,v=Math.abs(-dx*p.uz+dz*p.ux);
      if (u>p.pitch*1.2 && u<40 && v<.5+u*.04 && (!best || u<best.u)) best={u,q,dx,dz};
    }
    // Each break is filled once, from its western end.
    if (!best || p.x>best.q.x || p.x===best.q.x && p.z>best.q.z) continue;
    const n=Math.round(best.u/p.pitch)-1,step=best.u/(n+1);
    if (n<1 || step<2.3 || step>3.25) continue;
    for (let i=1;i<=n;i++) {
      const t=i/(n+1),s={...p,ring:null,kind:undefined,x:p.x+best.dx*t,z:p.z+best.dz*t,pitch:step,score:.5,seen:false};
      let green=0,hard=0;
      for (const f of [-.3,0,.3]) {const x=s.x+s.fx*s.depth*f,z=s.z+s.fz*s.depth*f;green+=veg(x,z)>.36?1:0;hard+=raw(x,z);}
      if (green<2 && hard>=1 && carried(s)>.9) made.push(s);
    }
  }
  for (const s of made) set.offer(s);
  set.settle(3);
}

// Front of each stall must be drivable and free of other stalls; otherwise it turns round, or goes.
function clearAisles(set,open) {
  const front=(p,k)=>{
    const ring=[[p.depth/2+.2,-.42],[p.depth/2+CLEAR,-.42],[p.depth/2+CLEAR,.42],[p.depth/2+.2,.42]].map(([f,u])=>[p.x-p.fx*f*k+p.ux*p.pitch*u,p.z-p.fz*f*k+p.uz*p.pitch*u]);
    let paved=0;
    for (const f of [.8,2.2,3.6,4.8]) for (const u of [-.35,.35]) paved+=open(p.x-p.fx*(p.depth/2+f)*k+p.ux*p.pitch*u,p.z-p.fz*(p.depth/2+f)*k+p.uz*p.pitch*u)?1:0;
    const cx=p.x-p.fx*k*(p.depth/2+CLEAR/2),cz=p.z-p.fz*k*(p.depth/2+CLEAR/2);
    let against=0;
    for (const q of set.bins.near(cx,cz,9)) if (q!==p && !q.gone && collide(ring,q.ring)) against=Math.max(against,q.score);
    return {ok:paved>=6,paved,against};
  };
  for (let pass=0;pass<3;pass++) {
    const list=set.list(),turn=new Map();
    for (const p of list) {
      const a=front(p,1),b=front(p,-1);
      // Positive: better as it is.
      turn.set(p,(a.ok?1:0)-(b.ok?1:0)+(b.against-a.against)*.8+(a.paved-b.paved)*.02+.15);
      p.faces=[a,b];
    }
    const drop=[];
    for (const p of list) {
      let sum=turn.get(p)*1.5;
      for (const k of [1,-1]) {
        let q=p,side=k;
        for (let i=0;i<4;i++) {const o=set.beside(q,side);if (!o) break;if (o.ux*q.ux+o.uz*q.uz<0) side=-side;sum+=turn.get(o) ?? 0;q=o;}
      }
      p.flip=sum<0;
    }
    for (const p of list) {
      const f=p.faces[p.flip?1:0];
      if (!f.ok || f.against>p.score+.001) drop.push(p);
      else if (f.against===p.score && false) drop.push(p);
    }
    for (const p of list) if (p.flip) {p.fx=-p.fx;p.fz=-p.fz;p.ring=corners(p,.22);}
    for (const p of drop) p.gone=true;
    const short=set.list().filter(p=>set.run(p,3)<3);
    for (const p of short) p.gone=true;
    if (!drop.length && !short.length) break;
  }
}

const roundRect=(x,z,fx,fz,ux,uz,f0,f1,u0,u1,r)=>{
  const ring=[],m=Math.min(r,(u1-u0)/2-.01,(f1-f0)/2-.01);
  for (const [f,u,a0] of [[f1-m,u1-m,0],[f0+m,u1-m,90],[f0+m,u0+m,180],[f1-m,u0+m,270]]) for (let k=0;k<=4;k++) {
    const a=(a0+k*22.5)*Math.PI/180,p=f+Math.cos(a)*m,q=u+Math.sin(a)*m;
    ring.push([x+fx*p+ux*q,z+fz*p+uz*q]);
  }
  return ring;
};

/** Islands at row ends that meet a cross aisle, and in short breaks within a row. */
function planIslands(set,stalls,open,nearEdges,evidence) {
  const out=[],bins=new Bins(12);
  const clearOfLanes=(x,z,least)=>{for (const e of nearEdges(x,z,5)) if (project(e.points,x,z).distance<(e.service==='parking_aisle'?2.7:Math.min(e.half,3.2)+.3)+least) return false;return true;};
  const add=(p,k,width)=>{
    const u0=p.pitch/2+.12,ux=p.ux*k,uz=p.uz*k,h=p.depth/2;
    // Both halves of a module share one island.
    let mate=null;
    for (const q of set.bins.near(p.x+p.fx*p.depth,p.z+p.fz*p.depth,2)) if (!q.gone && p.fx*q.fx+p.fz*q.fz<-.95 && Math.hypot(q.x-p.x-p.fx*p.depth,q.z-p.z-p.fz*p.depth)<1.3 && !set.beside(q,(q.ux*ux+q.uz*uz)>0?1:-1)) mate=q;
    if (mate) {
      if (p.x>mate.x || p.x===mate.x && p.z>mate.z) return;
      const x=(p.x+mate.x)/2,z=(p.z+mate.z)/2,cx=x+ux*(u0+width/2),cz=z+uz*(u0+width/2),H=Math.hypot(p.x-mate.x,p.z-mate.z)/2+h,ring=roundRect(x,z,p.fx,p.fz,ux,uz,-H+.35,H-.35,u0,u0+width,.9);
      if (!set.free(ring,cx,cz,12)) return;
      const island={x:cx,z:cz,ring,fx:p.fx,fz:p.fz,width,depth:H*2,planted:width>1.35};
      bins.add(island);out.push(island);
      return;
    }
    const cx=p.x+ux*(u0+width/2),cz=p.z+uz*(u0+width/2);
    for (const q of bins.near(cx,cz,3)) if (Math.hypot(q.x-cx,q.z-cz)<1.2) return;
    // Slanted rows: the island leans with the lines.
    const ring=roundRect(p.x,p.z,p.fx,p.fz,ux,uz,-h+.35,h+.02,u0,u0+width,.9);
    if (!set.free(ring,cx,cz,8)) return;
    const island={x:cx,z:cz,ring,fx:p.fx,fz:p.fz,width,depth:p.depth,planted:width>1.35};
    bins.add(island);
    out.push(island);
  };
  for (const p of stalls) for (const k of [1,-1]) {
    if (set.beside(p,k) || set.run(p,5)<5) continue;
    const at=(u,f)=>[p.x+p.ux*k*(p.pitch/2+u)+p.fx*f,p.z+p.uz*k*(p.pitch/2+u)+p.fz*f];
    const paved=u=>[-.4,0,.4].every(f=>open(...at(u,f*p.depth)));
    // Where does the next stall of this row begin?
    let gap=Infinity;
    for (let u=1;u<=8.5;u+=.5) {const [x,z]=at(u,0);for (const q of set.bins.near(x,z,2)) if (!q.gone && Math.hypot(q.x-x,q.z-z)<1.3 && Math.abs(p.fx*q.fx+p.fz*q.fz)>.8) gap=Math.min(gap,u-p.pitch/2);if (gap<9) break;}
    if (gap<5.2) {
      if (gap>1.1 && gap<4.4 && [.3,.6].every(t=>paved(gap*t)) && clearOfLanes(...at(gap/2,0),-.6) && (evidence?.veg(...at(gap/2,0)) ?? 1)>.2) add(p,k,gap-.25);
      continue;
    }
    // The row goes on a little to one side: no island in its middle.
    let on=false;
    for (let u=1.5;u<=9 && !on;u+=1.5) {const [x,z]=at(u,0);for (const q of set.bins.near(x,z,3)) if (!q.gone && Math.abs(p.fx*q.fx+p.fz*q.fz)>.7 && Math.hypot(q.x-x,q.z-z)<2.7) {on=true;break;}}
    if (on) continue;
    let run=0;
    while (run<8.5 && paved(run+.5)) run+=.5;
    if (run<7.2 || !clearOfLanes(...at(.95,0),.6)) continue;
    // The end of a single row is left open unless something stands there.
    let module=false;
    for (const q of set.bins.near(p.x+p.fx*p.depth,p.z+p.fz*p.depth,2)) if (!q.gone && p.fx*q.fx+p.fz*q.fz<-.95 && Math.hypot(q.x-p.x-p.fx*p.depth,q.z-p.z-p.fz*p.depth)<1.6) module=true;
    const green=Math.max(evidence?.veg(...at(.9,0)) ?? 0,evidence?.veg(...at(.9,.25*p.depth)) ?? 0);
    if (!(module && set.run(p,9)>=9 || green>.3)) continue;
    add(p,k,1.7);
  }
  return out;
}

/** Does the picture show a car here? Cars differ from the pavement between and around them. */
function occupied(p,evidence,imagery) {
  if (!evidence || !imagery) return null;
  const c=[0,0,0],read=(f,u)=>imagery.color(p.x+p.fx*f+p.ux*u,p.z+p.fz*f+p.uz*u,c)?[(c[0]+c[1]+c[2])/3,(Math.max(...c)-Math.min(...c))/Math.max(40,Math.max(...c))]:null;
  const inside=[],around=[];
  for (const f of [-1.3,-.6,0,.6,1.3]) for (const u of [-.4,.4]) {const v=read(f,u);if (v) inside.push(v);}
  for (const f of [p.depth/2+2,p.depth/2+3.2,p.depth/2+4.4]) for (const u of [-1,0,1]) {const v=read(-f,u);if (v) around.push(v[0]);}
  if (inside.length<6 || around.length<5) return null;
  around.sort((a,b)=>a-b);
  const base=around[around.length>>1],mean=inside.reduce((s,v)=>s+v[0],0)/inside.length,colour=inside.reduce((s,v)=>s+v[1],0)/inside.length;
  // Bodies differ from pavement; glass, roof and shade differ from one another.
  const busy=Math.sqrt(inside.reduce((s,v)=>s+(v[0]-mean)**2,0)/inside.length);
  return Math.abs(mean-base)/14+busy/13+Math.max(0,colour-.1)/.12>2?1:0;
}

/** How many accessible stalls a lot of n stalls must have (ADA 2010, table 208.2). */
export function accessibleCount(n) {
  if (n<=0) return 0;
  if (n<=100) return Math.ceil(n/25);
  if (n<=150) return 5;
  if (n<=200) return 6;
  if (n<=500) return 6+Math.ceil((n-200)/100);
  if (n<=1000) return Math.ceil(n*.02);
  return 20+Math.ceil((n-1000)/100);
}

/**
 * Accessible stalls by the doors: as many as the lot's size asks, nearest the entrances, two to each hatched access
 * aisle, the first of every six beside an aisle wide enough for a van.
 */
export function planAccessible(plan,doors) {
  const {set}=plan;
  for (const d of doors) {
    if (set.list().some(p=>p.kind==='accessible' && Math.hypot(p.x-d.x,p.z-d.z)<26)) continue;
    let lot=0,have=0;
    for (const p of set.bins.near(d.x,d.z,d.reach*2.5)) if (!p.gone && Math.hypot(p.x-d.x,p.z-d.z)<d.reach*2.5) {lot++;if (p.kind==='accessible') have++;}
    // One count for the lot, shared by its doors: what the doors nearby already have counts.
    const want=Math.min(d.large?12:6,accessibleCount(lot))-have;
    let made=0,vans=0;
    while (made+1<want || made===0 && want>0) {
      let best=null;
      for (const p of set.bins.near(d.x,d.z,d.reach)) {
        if (p.gone || p.kind || p.angled) continue;
        const l=Math.hypot(p.x-d.x,p.z-d.z),a=set.beside(p,1),b=set.beside(p,-1);
        if (l<d.reach && a && b && !a.kind && !b.kind && (!best || l<best.l)) best={l,p,a,b};
      }
      if (!best) break;
      best.p.kind='hatch';best.a.kind='accessible';best.b.kind='accessible';made+=2;
      // A van needs a wider aisle: a second hatched stall beside the first pair.
      if (made>=2 && vans*6<made) {
        const h=set.beside(best.a,1)===best.p?set.beside(best.a,-1):set.beside(best.a,1);
        if (h && !h.kind) {h.kind='hatch';vans++;}
      }
    }
  }
}

/** A cart corral takes a stall every twenty or so in a big shopping lot. */
export function planCorrals(plan,shop) {
  for (const p of plan.stalls) {
    if (p.kind || !p.seen || p.angled || hashPoint(...fixedOf(p.x,p.z,plan.origin),61)%23 || !shop(p.x,p.z)) continue;
    const a=plan.set.beside(p,1),b=plan.set.beside(p,-1);
    if (!a || !b || a.kind || b.kind) continue;
    let around=0,other=false;
    for (const q of plan.set.bins.near(p.x,p.z,34)) if (!q.gone) {const d=Math.hypot(q.x-p.x,q.z-p.z);if (d<34) around++;if (d<30 && q.kind==='corral') other=true;}
    if (around>70 && !other) p.kind='corral';
  }
}

/**
 * Lamps stand on planted islands, on the spine where two rows meet nose to nose, or behind the curb at the heads of a row: never
 * where a car drives or stands. Of those that could, each keeps its place unless a better one is near, so every tile agrees.
 */
export function planLamps(plan) {
  const list=[],bins=new Bins(24),add=(x,z,yaw,rank)=>{const l={x,z,yaw,key:rank+(hashPoint(...fixedOf(x,z,plan.origin),83)%1000)/1000};list.push(l);bins.add(l);};
  for (const i of plan.islands) if (i.planted) add(i.x,i.z,Math.atan2(i.fx,i.fz),i.depth>8?3:2);
  for (const p of plan.stalls) {
    if (hashPoint(...fixedOf(p.x,p.z,plan.origin),84)%3) continue;
    // On the line between two stalls, past their noses.
    const x=p.x+p.fx*(p.depth/2+.75)+p.ux*p.pitch/2,z=p.z+p.fz*(p.depth/2+.75)+p.uz*p.pitch/2;
    if (!plan.open(x,z) && !plan.open(x+p.fx*.5,z+p.fz*.5)) add(x,z,Math.atan2(p.fx,p.fz),1);
    else {
      const sx=p.x+p.fx*(p.depth/2+.02)+p.ux*p.pitch/2,sz=p.z+p.fz*(p.depth/2+.02)+p.uz*p.pitch/2;
      for (const q of plan.set.bins.near(p.x+p.fx*p.depth,p.z+p.fz*p.depth,2)) if (!q.gone && p.fx*q.fx+p.fz*q.fz<-.95 && Math.hypot(q.x-p.x-p.fx*p.depth,q.z-p.z-p.fz*p.depth)<.5) {add(sx,sz,Math.atan2(p.fx,p.fz),0);break;}
    }
  }
  const stands=l=>{
    for (const e of plan.nearEdges(l.x,l.z,4)) if (project(e.points,l.x,l.z).distance<(e.half ?? 3)*.8) return false;
    const foot=[[-.16,-.16],[.16,-.16],[.16,.16],[-.16,.16]].map(([a,b])=>[l.x+a,l.z+b]);
    for (const q of plan.set.bins.near(l.x,l.z,5)) if (!q.gone && collide(corners(q,.2),foot)) return false;
    return true;
  };
  const fit=list.filter(stands),ok=new Set(fit);
  // One post for a small lot, and 27 m between posts of a large one.
  return fit.filter(l=>{
    for (const o of bins.near(l.x,l.z,27)) if (o!==l && ok.has(o) && Math.hypot(o.x-l.x,o.z-l.z)<27 && (o.key>l.key || o.key===l.key && (o.x<l.x || o.x===l.x && o.z<l.z))) return false;
    let stalls=0;
    for (const q of plan.set.bins.near(l.x,l.z,30)) if (!q.gone && ++stalls>7) return true;
    return false;
  });
}
export {insidePolygon};
