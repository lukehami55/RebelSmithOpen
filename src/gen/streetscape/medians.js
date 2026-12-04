// What lies between the two carriageways of a divided street: one body from nose to nose, bounded by the kerbs of the
// carriageways themselves, so its outline is as smooth as theirs. Its finish is chosen once per stretch of street from the
// photograph of that stretch; where it is too narrow to mow it is concrete. Map lines and pictures inside it are evidence
// for that choice, never surfaces of their own.
import {overlaps} from '../../data/geography.js';
import {project,samples} from '../../core/line.js';
import {decide} from '../../world/feature-evidence.js';
import * as clip from '../ground/clip.js';
import {colourClass,lightness} from '../recreation/palette.js';
import {kerbAt} from './sides.js';

const STEP=2,MOW=.8,REACH=36;
const twinOf=(p,others)=>{
  let best=null;
  for (const o of others) {
    if (p.x<o.box[0]-REACH || p.x>o.box[2]+REACH || p.z<o.box[1]-REACH || p.z>o.box[3]+REACH) continue;
    const q=project(o.points,p.x,p.z),left=(q.x-p.x)*p.dz-(q.z-p.z)*p.dx,ahead=(q.x-p.x)*p.dx+(q.z-p.z)*p.dz;
    if (left<=2 || left>REACH || Math.abs(ahead)>Math.max(1.5,left*.2) || q.dx*p.dx+q.dz*p.dz>-.86 || q.s<.5 || q.s>o.length-.5) continue;
    if (!best || q.distance<best.reach) best={edge:o,q,reach:q.distance};
  }
  return best;
};
const divided=e=>e.oneway && !e.link && !e.roundabout && !e.roundApproach && !e.freeway && !e.bridge && e.rank>=4 && e.cls!=='service';

const CHUNK=24;
/** What the photograph shows in the middle of the gap at one sample: votes by finish, or null. */
function votesAt(im,p,c=[0,0,0]) {
  if (!im || p.gap<1.6) return null;
  const v={grass:0,pavers:0,concrete:0,gravel:0,n:0};
  for (const f of [-.25,0,.25]) {
    const x=p.mx+p.nx*p.gap*f,z=p.mz+p.nz*p.gap*f;
    if (!im.color(x,z,c)) continue;
    const g=im.ndvi(x,z) ?? 0,hue=colourClass(c),l=lightness(c);
    v.n++;
    if (g>.16 || g>.07 && c[1]>=c[0]*.98) v.grass++;
    else if (/red|brown|orange/.test(hue)) v.pavers++;
    else if (l>140) v.concrete++;
    else if (/tan/.test(hue)) v.gravel++;
    else v.concrete+=.5;
  }
  return v.n?v:null;
}
/**
 * Finish of each 24 m of a carriageway, by the votes of it and the stretches either side: every tile that draws a stretch
 * (it meets the tile's own ground) holds the photograph of all three.
 */
function finishes(tile,list) {
  const chunks=new Map();
  for (const p of list) {
    if (!p) continue;
    const k=Math.floor(p.s/CHUNK),v=votesAt(tile.imagery,p);
    if (!chunks.has(k)) chunks.set(k,{grass:0,pavers:0,concrete:0,gravel:0,n:0,gap:0,m:0});
    const t=chunks.get(k);
    t.gap+=p.gap;t.m++;
    if (v) for (const key in v) t[key]+=v[key];
  }
  const out=new Map();
  for (const k of chunks.keys()) {
    const t={grass:0,pavers:0,concrete:0,gravel:0,n:0,gap:0,m:0};
    for (const [d,w] of [[-1,1],[0,2],[1,1]]) {const q=chunks.get(k+d);if (q) for (const key in t) t[key]+=q[key]*w;}
    let fill;
    if (t.n<9) fill=t.gap/t.m>4.5?'grass':'concrete';
    // Turf where it plainly grows; else the hard finish most of it shows. Shade and cars read as anything, so turf needs less.
    else if (t.grass>t.n*.42) fill='grass';
    else fill=['pavers','gravel'].find(key=>t[key]>t.n*.45) ?? 'concrete';
    out.set(k,fill);
  }
  return out;
}

/**
 * pavement: every street's pavement (region). -> [{outer,holes,box,fill,edge}] the bodies, less pavement, and
 * `whole`: their union, which nothing else may lay a surface in.
 */
export function medianBodies(tile,network,pavement) {
  const ways=network.edges.filter(e=>divided(e) && overlaps(e.box,tile.padded,REACH+8)),byFill=new Map(),out=[];
  for (const e of ways) {
    const others=ways.filter(o=>o!==e && overlaps(o.box,e.box,REACH));
    if (!others.length) continue;
    const list=[];
    for (const p of samples(e.points,STEP)) {
      const t=twinOf(p,others);
      // One side builds each stretch: the carriageway that sorts first.
      if (!t || t.edge.id<e.id) {list.push(null);continue;}
      const nx=p.dz,nz=-p.dx,mine=kerbAt(e,p.s,-1),theirs=kerbAt(t.edge,t.q.s,-1),a=mine-.4,b=t.reach-theirs+.4,gap=t.reach-mine-theirs;
      list.push({s:p.s,x:p.x+nx*a,z:p.z+nz*a,ox:p.x+nx*b,oz:p.z+nz*b,gap,mx:p.x+nx*(mine+gap/2),mz:p.z+nz*(mine+gap/2),nx,nz});
    }
    const kept=list.filter(Boolean);
    if (kept.length<3) continue;
    const fills=finishes(tile,list);
    for (const [k,f] of fills) decide(tile,'median',`${e.id}|${k}`,f);
    let fill=null;
    // Runs of samples with a twin: one strip each, out to beneath both kerbs.
    let run=[];
    const flush=()=>{
      if (run.length>=3) {
        const ring=[...run.map(q=>[q.x,q.z]),...run.map(q=>[q.ox,q.oz]).reverse()];
        if (!byFill.has(fill)) byFill.set(fill,[]);
        byFill.get(fill).push({outer:ring});
      }
      run=[];
    };
    for (const q of list) {
      const f=q && fills.get(Math.floor(q.s/CHUNK));
      if (q && q.gap>.3 && run.length && f===fill && Math.abs(q.gap-run.at(-1).gap)<4) {run.push(q);continue;}
      // A change of finish shares the sample it happens at.
      const last=f!==fill && q && run.length?run.at(-1):null;
      flush();
      fill=f;
      if (last) run.push(last);
      if (q && q.gap>.3) run.push(q);
    }
    flush();
  }
  let taken=[];
  for (const [fill,rings] of [...byFill].sort(([a],[b])=>a<b?-1:1)) {
    let body=clip.subtract(clip.polygonRegion(rings),pavement,taken);
    body=clip.dropSmall(clip.clean(body,.02),1.5);
    if (!body.length) continue;
    taken=clip.union(taken,body);
    // What a mower cannot reach is poured.
    const wide=fill==='grass'?clip.offset(clip.offset(body,-MOW,{round:true}),MOW+.02,{round:true}):body,narrow=clip.dropSmall(clip.subtract(body,wide),.4);
    for (const [region,finish] of [[clip.intersect(body,wide),fill],[narrow,'concrete']]) for (const p of clip.toPolygons(region)) {
      const outer=clip.fromRing(p.outer);
      out.push({outer,holes:p.holes.map(clip.fromRing),box:extent(outer),fill:finish});
    }
  }
  return {bodies:out,whole:taken};
}
const extent=ring=>ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
