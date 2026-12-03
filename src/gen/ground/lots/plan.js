// Lot planner: rows seen in the picture first, then rows the map implies, then ordinary rows where
// neither says anything. Every stall keeps a clear aisle in front of it; every row ends at an island,
// a drive aisle or the lot's edge. Decisions reach at most 64 m, so tiles sharing a lot agree.
import {samples,project} from '../../../core/line.js';
import {insidePolygon,overlaps} from '../../../data/geography.js';
import {hashPoint} from '../../../core/rng.js';
import {isMinor} from '../../roads/network.js';
import {DEPTH} from './rows.js';
import {Bins,StallSet,collide,corners} from './stalls.js';
import {guessAisles,guessLots,guessPartners,guessWalls} from './guess.js';
import {readEvidence} from '../evidence.js';
import {dressForecourt,dressLane,planService} from './service.js';
import {planExits,planFireLanes} from './marks.js';

export const PITCH=2.75,AISLE=7.2;
const CLEAR=5;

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
  const nearEdges=(x,z,r)=>{const out=new Set();for (const p of edgeBins.near(x,z,r+4)) if (Math.hypot(p.x-x,p.z-z)<r+4) out.add(p.e);return out;};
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
      const d=project(e.points,p.x,p.z).distance,least=e.service==='lane'?DEPTH/2+1.5:e.service==='parking_aisle'?(seen?1.6:DEPTH/2+2.4):(seen?1.5:DEPTH/2+Math.min(e.half,3.2));
      if (d<least) return true;
    }
    return false;
  };
  const set=new StallSet();
  for (const s of read.stalls) if (carried(s)>.75 && !inLane(s,true)) set.offer({...s,ring:null,score:1+s.score,seen:true});
  set.settle(3);
  const seenBins=new Bins(24);
  for (const s of set.kept) if (!s.gone) seenBins.add(s);
  const context={tile,open,nearEdges,blocked,aisles,through,evidence,set,carried,inLane,raw:read.raw ?? (()=>1),
    seenList:([x0,z0,x1,z1],r)=>{const out=[];for (const s of set.kept) if (!s.gone && s.seen && s.x>x0-r && s.x<x1+r && s.z>z0-r && s.z<z1+r) out.push(s);return out;},
    // Mostly slanted rows hereabouts?
    slanted(x,z) {let n=0,a=0;for (const s of seenBins.near(x,z,42)) if (Math.hypot(s.x-x,s.z-z)<42) {n++;a+=s.angled?1:0;}return n>5 && a>n*.5;},
    seenNear:(x,z,r)=>{for (const s of seenBins.near(x,z,r)) if (Math.hypot(s.x-x,s.z-z)<r) return true;return false;}};
  for (const guess of [guessPartners,guessAisles,guessLots,guessWalls]) {
    guess(context,p=>{if (carried(p)>.95 && !inLane(p,false)) set.offer(p);});
    set.settle(4);
  }
  bridge(context);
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
    const u0=p.pitch/2+.12,ux=p.ux*k,uz=p.uz*k,h=p.depth/2,cx=p.x+ux*(u0+width/2),cz=p.z+uz*(u0+width/2);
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

/** Stalls nearest a door become accessible: two with a hatched aisle between them. */
export function planAccessible(plan,doors) {
  const {set}=plan;
  for (const d of doors) {
    if (set.list().some(p=>p.kind==='accessible' && Math.hypot(p.x-d.x,p.z-d.z)<26)) continue;
    let best=null;
    for (const p of set.bins.near(d.x,d.z,d.reach)) {
      if (p.gone || p.kind || p.angled) continue;
      const l=Math.hypot(p.x-d.x,p.z-d.z),a=set.beside(p,1),b=set.beside(p,-1);
      if (l<d.reach && a && b && !a.kind && !b.kind && (!best || l<best.l)) best={l,p,a,b};
    }
    if (!best) continue;
    best.p.kind='hatch';best.a.kind='accessible';best.b.kind='accessible';
    if (d.large) for (const side of [best.a,best.b]) {
      const from=best.p,k=Math.sign((side.x-from.x)*side.ux+(side.z-from.z)*side.uz) || 1,h=set.beside(side,k),o=h && set.beside(h,h.ux*side.ux+h.uz*side.uz<0?-k:k);
      if (h && o && !h.kind && !o.kind) {h.kind='hatch';o.kind='accessible';}
    }
  }
}

/** A cart corral takes a stall every twenty or so in a big shopping lot. */
export function planCorrals(plan,shop) {
  for (const p of plan.stalls) {
    if (p.kind || !p.seen || p.angled || hashPoint(p.x,p.z,61)%23 || !shop(p.x,p.z)) continue;
    const a=plan.set.beside(p,1),b=plan.set.beside(p,-1);
    if (!a || !b || a.kind || b.kind) continue;
    let around=0,other=false;
    for (const q of plan.set.bins.near(p.x,p.z,34)) if (!q.gone) {const d=Math.hypot(q.x-p.x,q.z-p.z);if (d<34) around++;if (d<30 && q.kind==='corral') other=true;}
    if (around>70 && !other) p.kind='corral';
  }
}

/** One lamp per 30 m cell of the world: on an island if the cell has one, else at a stall head. */
export function planLamps(plan) {
  const cells=new Map(),offer=(x,z,yaw,bonus)=>{
    const ci=Math.floor(x/30),cj=Math.floor(z/30),d=Math.hypot(x-(ci+.5)*30,z-(cj+.5)*30)-bonus,key=`${ci},${cj}`;
    if (!cells.has(key) || d<cells.get(key).d) cells.set(key,{d,x,z,yaw});
  };
  for (const p of plan.stalls) offer(p.x+p.fx*(p.depth/2+.25),p.z+p.fz*(p.depth/2+.25),Math.atan2(p.fx,p.fz),0);
  for (const i of plan.islands) if (i.planted) offer(i.x,i.z,Math.atan2(i.fx,i.fz),12);
  // A lamp base never stands where a nose comes from the other side or a door opens.
  return [...cells.values()].filter(l=>{for (const e of plan.nearEdges(l.x,l.z,4)) if (project(e.points,l.x,l.z).distance<2.9) return false;for (const q of plan.set.bins.near(l.x,l.z,5)) if (!q.gone && collide(q.ring,[[l.x-.3,l.z-.3],[l.x+.3,l.z-.3],[l.x+.3,l.z+.3],[l.x-.3,l.z+.3]])) return false;return true;});
}
export {insidePolygon};
