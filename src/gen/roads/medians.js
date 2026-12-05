// What stands between the two carriageways of one road, decided along the pair and not piece by piece:
// a barrier down the middle of a freeway or expressway whose median is narrow (concrete in a paved middle, on the ground and over its bridges
// alike; high-tension cable in a wider grass one), or of the kind the survey or the federal inventory names; a raised
// concrete median where an arterial crosses a bridge. Raised medians of arterials on the ground are the
// streetscape kit's. Each carriageway builds its own half up to the line midway between them, so the two
// halves meet whichever tile or side makes them.
import {project,samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import * as clip from '../ground/clip.js';

const STEP=3,NARROW=5.2,HOLD=7,LEAST=30,BRIDGE=14,EASE=8,BACK=1.4;
// US practice (AASHTO Roadside Design Guide): a median barrier where the median, edge of travelled way to edge of travelled way, is under
// about 15 m (50 ft); concrete with the middle paved up to about 8 m (two inner shoulders and the barrier), cable in the grass beyond
// (built-up freeways of three lanes or more a side pave their wide inner shoulders and keep concrete).
export const WIDE=15,PAVED=8,LANE=3.66;
// barrier=* on mapped lines, and HPMS MEDIAN_TYPE 4 positive barrier (unspecified), 5 flexible, 6 semi-rigid, 7 rigid.
export const FORM={jersey_barrier:'barrier',concrete:'barrier',guard_rail:'guard',cable_barrier:'cable'},TYPED={4:'any',5:'cable',6:'guard',7:'barrier'};
export const TAPER=7;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/** Edges that carry one carriageway of a divided road, joined end to end. */
export function carriageways(edges) {
  const ways=edges.filter(e=>e.oneway && !e.link && !e.roundabout && e.rank>=5 && e.length>.5),set=new Set(ways);
  const along=(e,f,node)=>{
    const p=e.points.at(-1),q=e.points.at(-2),r=f.points[1],l=Math.hypot(p[0]-q[0],p[1]-q[1]) || 1,m=Math.hypot(r[0]-p[0],r[1]-p[1]) || 1;
    return ((p[0]-q[0])*(r[0]-p[0])+(p[1]-q[1])*(r[1]-p[1]))/(l*m);
  };
  const best=(e,node,out)=>{
    let held=null;
    for (const q of node.edges) {
      if (!set.has(q.edge) || q.out!==out || q.edge===e || q.edge.freeway!==e.freeway && q.edge.cls!==e.cls) continue;
      const c=out?along(e,q.edge):along(q.edge,e);
      if (c>.8 && (!held || c>held.c)) held={c,e:q.edge};
    }
    return held?.e ?? null;
  };
  const next=new Map(),prev=new Map();
  for (const e of ways) {const n=best(e,e.b,true);if (n && best(n,n.a,false)===e) {next.set(e,n);prev.set(n,e);}}
  const out=[],done=new Set();
  for (const e of ways) {
    if (done.has(e)) continue;
    let first=e;
    const seen=new Set([e]);
    while (prev.has(first) && !seen.has(prev.get(first))) {first=prev.get(first);seen.add(first);}
    const chain=[];
    for (let q=first;q && !done.has(q);q=next.get(q)) {chain.push(q);done.add(q);}
    out.push(chain);
  }
  return out;
}

/** Through lanes of one carriageway as the survey or the federal inventory counts them (never a photograph); else the network's. */
export function carriageLanes(e) {
  const t=e.facts?.tags ?? {},n=parseInt(t.lanes,10),h=e.facts?.hpms;
  if (n>0) return n;
  if (h?.lanes) return h.ft===2?h.dirLanes ?? Math.ceil(h.lanes/2):h.lanes;
  return Math.max(1,(e.lanes?.[0] ?? 1)+(e.lanes?.[1] ?? 0));
}
/** A road whose median gets a barrier when narrow: a freeway, or a divided expressway (trunk with access control or a 55 mph limit). */
export const barred=e=>Boolean(e.freeway) || e.cls==='trunk' && (e.facts?.hpms?.access<=2 || (e.facts?.speed ?? e.facts?.hpms?.speed ?? 0)>=24.5);
/**
 * What the median's barrier is: 'barrier' (concrete) | 'guard' | 'cable' | 'any' (a barrier, form by width) or null (none known), from mapped
 * barrier lines in the middle (guards: [{kind,points,box}]) or the inventory's median type.
 */
export function namedBarrier(p,guards,e,o) {
  const x=p.x+p.dz*o,z=p.z-p.dx*o,room=Math.max(1.5,(p.reach-p.half-p.other)/2+.5);
  for (const g of guards ?? []) {
    if (!FORM[g.kind] || x<g.box[0]-room || x>g.box[2]+room || z<g.box[1]-room || z>g.box[3]+room) continue;
    const q=project(g.points,x,z);
    if (q && q.distance<room && Math.abs(q.dx*p.dx+q.dz*p.dz)>.8) return FORM[g.kind];
  }
  return TYPED[e.facts?.hpms?.median] ?? TYPED[p.near?.facts?.hpms?.median] ?? null;
}

/** The carriageway across the median from a point of one: {edge,q,reach} with reach the distance between the two lines, or null. */
function across(p,edge,twins) {
  let best=null;
  for (const o of twins) {
    if (p.x<o.box[0]-36 || p.x>o.box[2]+36 || p.z<o.box[1]-36 || p.z>o.box[3]+36) continue;
    const q=project(o.points,p.x,p.z),left=(q.x-p.x)*p.dz-(q.z-p.z)*p.dx,ahead=(q.x-p.x)*p.dx+(q.z-p.z)*p.dz;
    if (left<=4 || left>36 || Math.abs(ahead)>Math.max(2,left*.2) || q.dx*p.dx+q.dz*p.dz>-.9) continue;
    if (!best || q.distance<best.reach) best={edge:o,q,reach:q.distance};
  }
  return best;
}

const ease=(list,key,n)=>{
  const raw=list.map(p=>p[key]);
  list.forEach((p,i)=>{let sum=0,k=0;for (let j=Math.max(0,i-n);j<=Math.min(list.length-1,i+n);j++) if (raw[j]!=null) {sum+=raw[j];k++;}if (k) p[key]=sum/k;});
};

/**
 * -> {runs:[{kind:'barrier'|'raised', list:[{x,z,dx,dz (of the carriageway),edge,s,o (offset of the middle, to the left),half,gap,in (metres from the run's end)}]}], strips:Map(edge -> [{s0,s1,list}])}
 */
export function planMedians(network,box=null,guards=null) {
  const chains=carriageways(network.edges),ways=chains.flat(),runs=[];
  for (const chain of chains) {
    if (box && !chain.some(e=>overlaps(e.box,box,40))) continue;
    const list=[];
    for (const e of chain) {
      if (box && !overlaps(e.box,box,90)) {list.push(null);continue;}
      const twins=ways.filter(o=>o!==e && overlaps(o.box,e.box,36) && o.freeway===e.freeway && Math.abs(o.rank-e.rank)<2),pts=samples(e.points,STEP),lanes=carriageLanes(e);
      pts.forEach((p,i)=>{
        if (i===0 && list.at(-1)) return; // the joint belongs to the piece before
        const t=twins.length?across(p,e,twins):null;
        // Decks of different levels are different bridges.
        const twin=t && !(e.bridge && t.edge.bridge && (e.level || 1)!==(t.edge.level || 1))?t:null;
        list.push({x:p.x,z:p.z,dx:p.dx,dz:p.dz,edge:e,s:p.s,reach:twin?twin.reach:null,half:e.half,other:twin?twin.edge.half:null,over:Boolean(e.bridge || twin?.edge.bridge),near:twin?.edge ?? null,
          travel:twin?LANE*(lanes+carriageLanes(twin.edge))/2:null,many:twin?Math.min(lanes,carriageLanes(twin.edge)):0});
      });
    }
    // Stretches with a twin; widths of both sides eased so the middle never jumps where a segment is read wider.
    for (let i=0;i<list.length;) {
      if (!list[i] || list[i].reach==null) {i++;continue;}
      let j=i;
      while (j+1<list.length && list[j+1] && list[j+1].reach!=null) j++;
      const part=list.slice(i,j+1);
      i=j+1;
      for (const key of ['half','other','reach']) ease(part,key,key==='reach'?1:EASE);
      // The median's width between the travelled ways, from the mapped lines and the counted lanes alone: the same in every mode.
      for (const p of part) {p.gap=p.reach-p.half-p.other;p.o=p.half+p.gap/2;p.width=p.reach-p.travel;p.named=barred(p.edge)?namedBarrier(p,guards,p.edge,p.o):null;}
      ease(part,'width',EASE);
      cut(part,runs,ways,network.edges);
    }
  }
  // Both sides build up to one line: where each put the middle a little differently, halfway between.
  const mids=runs.map(({list})=>list.map(p=>left(p,p.o))),boxes=mids.map(boxOf),moved=runs.map(({list},i)=>list.map((p,k)=>{
    const [x,z]=mids[i][k];
    let best=null;
    mids.forEach((line,m)=>{
      if (m===i || runs[m].kind!==runs[i].kind || line.length<2 || runs[m].list[0].edge===p.edge || x<boxes[m][0]-3 || x>boxes[m][2]+3 || z<boxes[m][1]-3 || z>boxes[m][3]+3) return;
      const q=project(line,x,z);
      if (q && q.distance<2.5 && q.dx*p.dx+q.dz*p.dz<-.8 && (!best || q.distance<best.distance)) best=q;
    });
    return best?((best.x-x)*p.dz-(best.z-z)*p.dx)/2:0;
  }));
  runs.forEach(({list},i)=>list.forEach((p,k)=>{p.o+=moved[i][k];}));
  // How far past its own edge each carriageway's pavement goes, for grading.
  for (const {kind,list} of runs) if (kind!=='cable' && kind!=='guard') for (const p of list) p.edge.middle=Math.max(p.edge.middle ?? 0,p.o-p.edge.half+.4);
  return {runs};
}

function cut(part,runs,ways,edges) {
  const freeway=part[0].edge.freeway,box=part.reduce((b,p)=>[Math.min(b[0],p.x),Math.min(b[1],p.z),Math.max(b[2],p.x),Math.max(b[3],p.z)],[Infinity,Infinity,-Infinity,-Infinity]);
  // Roads that pass through the middle: crossings at grade, ramps between the carriageways.
  const others=edges.filter(o=>!ways.includes(o) && o.cls!=='track' && o.service!=='driveway' && overlaps(o.box,box,30));
  const passed=p=>{
    const x=p.x+p.dz*p.o,z=p.z-p.dx*p.o;
    return others.some(o=>(o.bridge?p.over && (o.level || 1)===(p.edge.level || 1):!p.over) && x>o.box[0]-o.half-1.5 && x<o.box[2]+o.half+1.5 && z>o.box[1]-o.half-1.5 && z<o.box[3]+o.half+1.5 && project(o.points,x,z).distance<o.half+1.2);
  };
  let from=-1,kind=null;
  const barrier=barred(part[0].edge);
  // Unnamed: concrete in a narrow middle, where the two pavements all but meet, and in a built-up freeway of three lanes or more a side (paved
  // inner shoulders); cable in the grass otherwise.
  const paved=p=>p.width<PAVED+(kind==='barrier'?1:0) || p.gap<(kind==='barrier'?HOLD:NARROW);
  const form=p=>p.named && p.named!=='any'?p.named:paved(p) || p.many>=3 && !p.edge.rural?'barrier':'cable';
  // A barrier where the median is narrow or one is named; a raised median where an arterial's narrow middle crosses a bridge.
  const want=p=>{
    if (barrier && (p.named || p.width<WIDE+(from>=0?1.5:0) || paved(p))) {const k=form(p);return p.over && k!=='barrier'?null:k;}
    return !freeway && p.over && p.gap<(from>=0?HOLD:6)?'raised':null;
  };
  const flush=end=>{
    if (from<0) return;
    const list=part.slice(from,end),length=list.length*STEP,k=kind;
    from=-1;kind=null;
    if (length<(k==='raised'?BRIDGE:LEAST) || list.length<3) return;
    let run=0;
    list.forEach((p,i)=>{if (i) run+=Math.hypot(p.x-list[i-1].x,p.z-list[i-1].z);p.at=run;});
    for (const p of list) p.in=Math.min(p.at,run-p.at);
    runs.push({kind:k,list,length:run});
  };
  part.forEach((p,i)=>{
    const k=p.gap>-4 && !passed(p)?want(p):null;
    if (k!==kind) flush(i);
    if (k && from<0) {from=i;kind=k;}
  });
  flush(part.length);
}

const left=(p,o)=>[p.x+p.dz*o,p.z-p.dx*o];
/** Ground paved out to the middle, one half strip per carriageway. */
export function medianPavement(medians,box) {
  const rings=[];
  for (const {kind,list} of medians?.runs ?? []) if (kind==='barrier' || kind==='raised') for (const part of pieces(list,p=>!p.edge.bridge)) {
    const ring=strip(part);
    if (ring && (!box || overlaps(boxOf(ring),box,4))) rings.push({outer:ring});
  }
  return rings.length?clip.polygonRegion(rings):[];
}
/** The same over a bridge: Map(edge -> region to add to its deck). */
/** back(edge,end): how far a strip must run on past an abutment for the joint line to cut it. */
export function medianDecks(medians,back=null) {
  const out=new Map();
  for (const {kind,list} of medians?.runs ?? []) if (kind==='barrier' || kind==='raised') for (const part of pieces(list,p=>p.edge.bridge)) {
    const edge=part[0].edge,ring=strip(part,BACK,back?[back(edge,'a'),back(edge,'b')]:null);
    if (ring) out.set(edge,clip.union(out.get(edge) ?? [],clip.polygonRegion([{outer:ring}])));
  }
  return out;
}
/** Every half strip, on the ground or over a bridge: [{edge,ring,box}]. */
export function medianHalves(medians) {
  const out=[];
  for (const {kind,list} of medians?.runs ?? []) if (kind==='barrier' || kind==='raised') for (const bridge of [true,false]) for (const part of pieces(list,p=>Boolean(p.edge.bridge)===bridge)) {
    const ring=strip(part,bridge?BACK:0);
    if (ring) out.push({edge:part[0].edge,ring,box:boxOf(ring)});
  }
  return out;
}
function* pieces(list,test) {
  for (let i=0;i<list.length;) {
    if (!test(list[i])) {i++;continue;}
    let j=i;
    while (j+1<list.length && test(list[j+1]) && (!list[i].edge.bridge || list[j+1].edge===list[i].edge)) j++;
    // Out to the joint with whatever follows, so no slot is left between two pieces.
    const part=list.slice(Math.max(0,i-1),Math.min(list.length,j+2)).map(p=>p.edge===list[i].edge || !list[i].edge.bridge?p:{...p,edge:list[i].edge});
    if (part.length>1) yield part;
    i=j+1;
  }
}
function strip(list,back=0,ends=null) {
  const inner=[],outer=[];
  for (const p of list) {
    if (p.gap<.02) continue;
    inner.push(left(p,Math.min(p.half,p.edge.half)-.6));outer.push(left(p,p.o+.06));
  }
  if (inner.length<2) return null;
  if (back) for (const line of [inner,outer]) for (const [i,k] of [[0,1],[line.length-1,line.length-2]]) {
    const a=line[i],b=line[k],l=Math.hypot(a[0]-b[0],a[1]-b[1]) || 1,far=ends?.[i?1:0] ?? back,q=[a[0]+(a[0]-b[0])/l*far,a[1]+(a[1]-b[1])/l*far];
    if (i) line.push(q);else line.unshift(q);
  }
  return [...inner,...outer.reverse()];
}
const boxOf=r=>r.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);

/** How tall the barrier stands `d` metres from its end, 0..1: it rises out of the pavement. */
export const rise=d=>clamp(.16+.84*d/TAPER,.16,1);
export {left};
