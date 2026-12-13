// What kind of bridge stands here. Read: what the map says of the structure (truss, arch, lift, covered...), the shape of the
// ground beneath, what it carries. Plan: one form with its spans and piers, the same from every tile. Assembly: span-kit.js.
import {project} from '../../core/line.js';
import {insidePolygon,overlaps} from '../../data/geography.js';
import {hashString} from '../../core/rng.js';
import {WALK} from './deck-walks.js';

/** Paths of whole bridges: one way on, joined through pieces. {id,edges:[{edge,from,dir}],pts:[{x,z,dx,dz,s,y,ground}],length,left,right,foot,rank,twin} */
export function bridgePaths(structures) {
  const out=[],done=new Set();
  for (const first of structures.edges) {
    if (done.has(first)) continue;
    const next=(edge,node)=>{
      const on=node.edges.filter(({edge:o})=>o!==edge && o.bridge && structures.has(o) && o.cls===edge.cls && o.link===edge.link && o.oneway===edge.oneway && !done.has(o));
      return on.length===1 && node.edges.every(({edge:o})=>o===edge || o===on[0].edge || !o.bridge && o.rank<2)?on[0].edge:null;
    };
    done.add(first);
    const run=[{edge:first,dir:1}];
    for (let e=first,node=first.b,o;(o=next(e,node));) {done.add(o);run.push({edge:o,dir:o.a===node?1:-1});node=o.a===node?o.b:o.a;e=o;}
    for (let e=first,node=first.a,o;(o=next(e,node));) {done.add(o);run.unshift({edge:o,dir:o.b===node?1:-1});node=o.a===node?o.b:o.a;e=o;}
    // Named and measured from the same end whichever tile walks it.
    const head=run[0],tail=run.at(-1),a=head.dir>0?head.edge.a.key:head.edge.b.key,b=tail.dir>0?tail.edge.b.key:tail.edge.a.key;
    if (a>b) {run.reverse();for (const r of run) r.dir=-r.dir;}
    const pts=[],edges=[];
    let from=0;
    for (const {edge,dir} of run) {
      const list=structures.profiles.get(edge).list,total=list.at(-1).s,walk=dir>0?list:list.toReversed();
      edges.push({edge,from,dir});
      walk.forEach((p,i)=>{if (i || !pts.length) pts.push({x:p.x,z:p.z,dx:p.dx*dir,dz:p.dz*dir,s:from+(dir>0?p.s:total-p.s),y:p.y,ground:p.ground});});
      from+=edge.length;
    }
    const e=run[0].edge,half=Math.max(...run.map(r=>r.edge.half)),walk=side=>run.some(({edge,dir})=>edge.walks?.[dir>0?side:side==='left'?'right':'left'])?WALK:0;
    out.push({id:run.map(r=>r.edge.id).sort()[0],edges,pts,length:pts.at(-1).s,left:half+walk('left'),right:half+walk('right'),foot:Boolean(e.foot),rank:e.rank,oneway:e.oneway,cls:e.cls,level:e.level,
      box:run.reduce((q,r)=>[Math.min(q[0],r.edge.box[0]),Math.min(q[1],r.edge.box[1]),Math.max(q[2],r.edge.box[2]),Math.max(q[3],r.edge.box[3])],[Infinity,Infinity,-Infinity,-Infinity])});
  }
  return out;
}

/** What the map says of the bridge a path belongs to: {kind,structure,movable,covered,stretch:[s0,s1]|null}. */
export function readBridge(path,features) {
  const out={kind:'',structure:'',movable:'',covered:false,name:'',stretch:null};
  const line=path.pts.map(p=>[p.x,p.z]),every=path.pts.filter((_,i)=>i%2===0 || i===path.pts.length-1);
  for (const f of features ?? []) {
    if (!overlaps(f.box,path.box,4)) continue;
    let lo=Infinity,hi=-Infinity,n=0;
    if (f.outer) {for (const p of every) if (insidePolygon(p.x,p.z,f)) {n++;lo=Math.min(lo,p.s);hi=Math.max(hi,p.s);}}
    else {
      if (Boolean(f.foot)!==path.foot && !path.rail || Boolean(f.rail)!==Boolean(path.rail)) continue;
      for (const [x,z] of f.points) {const q=project(line,x,z);if (q.distance<3.5) {n++;lo=Math.min(lo,q.s);hi=Math.max(hi,q.s);}}
      if (n<f.points.length*.7) continue;
    }
    if (hi-lo<Math.min(12,path.length*.3)) continue;
    if (f.structure) out.structure||=f.structure;
    if (f.covered && !path.foot) out.covered=true;
    if (/movable/.test(f.kind) || f.movable) {
      out.movable||=f.movable || 'yes';
      // The piece that moves, where the map draws it apart.
      if (!f.outer && hi-lo<path.length*.9) out.stretch=[lo,hi];
    }
    if (/covered|trestle|cantilever|viaduct|aqueduct/.test(f.kind)) out.kind||=f.kind;
    out.name||=f.name ?? '';
  }
  return out;
}

/** The long low stretch beneath a path (the river), from the survey every tile shares. */
export function lowStretch(pts) {
  const known=pts.filter(p=>p.ground!=null);
  if (known.length<4) return [pts[0].s,pts.at(-1).s];
  const floor=Math.min(...known.map(p=>p.ground));
  let best=[0,0],from=null,last=0;
  for (const p of pts) {
    if (p.ground!=null && p.ground<floor+.9) {from??=p.s;last=p.s;}
    else if (from!==null && p.s-last>6) {if (last-from>best[1]-best[0]) best=[from,last];from=null;}
  }
  if (from!==null && last-from>best[1]-best[0]) best=[from,last];
  return best;
}

const spread=(a,b,size)=>{const n=Math.max(1,Math.round((b-a)/size));return Array.from({length:n},(_,k)=>[a+(b-a)*k/n,a+(b-a)*(k+1)/n]);};

// Cables carry the middle of a very long crossing only: no span is longer than such spans are built.
const hung=([a,b],most)=>{const c=(a+b)/2,h=Math.min(b-a,most)/2;return [c-h,c+h];};

/** {form,a,b,spans:[[s0,s1]],piers:[s]} for a path, or null for plain girders on bents. */
export function planForm(path,seen) {
  const L=path.length,[w0,w1]=lowStretch(path.pts),wet=w1-w0,wide=path.left+path.right,clear=Math.max(...path.pts.map(p=>p.y-(p.ground ?? p.y)));
  // Spans run from bank to bank, or over the low part of a long structure.
  const reach=grow=>L<grow?[0,L]:[Math.max(0,w0-12),Math.min(L,w1+12)];
  const made=(form,a,b,spans,piers=[...new Set(spans.flat())])=>({form,a,b,spans,piers:piers.filter(s=>s>6 && s<L-6)});
  const s=seen.structure;
  if ((seen.kind==='covered' || seen.covered) && !path.foot && !path.rail && wide<9 && L>8 && L<160) return made('covered',0,L,spread(0,L,40));
  if (seen.movable) {
    const how=/lift/.test(seen.movable)?'lift':/swing/.test(seen.movable)?'swing':'bascule';
    const mid=seen.stretch ?? (()=>{const c=wet>20?(w0+w1)/2:L/2,h=Math.min(L*.4,how==='swing'?34:28);return [c-h,c+h];})(),size=Math.min(mid[1]-mid[0],how==='bascule'?62:90),c=(mid[0]+mid[1])/2;
    if (size>14) return made(how,c-size/2,c+size/2,[[c-size/2,c+size/2]],how==='swing'?[c-size/2,c,c+size/2]:[c-size/2,c+size/2]);
  }
  if (/suspension/.test(s) && L>50) {const [a,b]=hung(L<600?[0,L]:[Math.max(0,w0-L*.18),Math.min(L,w1+L*.18)],1300/.56),m=(b-a)*.22;return made('suspension',a,b,[[a+m,b-m]],[a+m,b-m]);}
  if (/cable/.test(s) && L>60) {const [a,b]=hung(L<500?[0,L]:[Math.max(0,w0-L*.1),Math.min(L,w1+L*.1)],560/.48),m=(b-a)*.26;return made('cable',a,b,[[a+m,b-m]],[a+m,b-m]);}
  if (/arch|tied/.test(s) && L>24) {
    const [a,b]=reach(150),size=clear>18?110:140,spans=spread(a,b,Math.max(40,Math.min(size,b-a)));
    return made(clear>(spans[0][1]-spans[0][0])*.24 || wide>22 && clear>10?'deckArch':'arch',a,b,spans);
  }
  const chord=/lenticular/.test(s)?'lens':/bowstring|parker|camelback|pennsylvania/.test(s)?'bow':null;
  if (chord || /truss/.test(s) || seen.kind==='cantilever') {
    if (path.foot) return made('pony',0,L,spread(0,L,32));
    const [a,b]=reach(300),spans=spread(a,b,seen.kind==='cantilever'?95:58);
    if (wide>21 || clear>26 && wide>15) return clear>9?made('deckTruss',a,b,spans):null;
    const plan=made('truss',a,b,spans);
    if (chord) plan.chord=chord;
    return plan;
  }
  if (seen.kind==='trestle' || path.rail && !path.lifted && !/light_rail|tram|subway/.test(path.kind ?? '') && !path.over && !path.water && L>70 && wet<L*.25 && clear>3) return made('trestle',0,L,[[0,L]],[]);
  // Railways cross streets and creeks on deck girders; girderSpans gives a truss only to a span no bent can shorten.
  if (path.rail) return made('girder',0,L,[[0,L]],[]);
  // A branching elevated walk shares landings with its approaches.
  // Continuous side trusses would close the turn into the other branch.
  // Use the deck outline, which opens parapets at the shared landing.
  if (path.foot && (/(beam|slab|girder)/.test(s) ||
      path.edges?.some(({edge})=>edge.a.edges.length>2 || edge.b.edges.length>2))) return null;
  // Trails keep the light spans they were given.
  if ((path.foot || path.rank<2 && wide<5) && L>14 && wide<6.5 && !seen.covered) return made('pony',0,L,spread(0,L,30));
  return null;
}

/** Plans for every road and foot bridge over a window: {list:[{path,plan,color}], quiet(edge,s)}; quiet: no ordinary column stands there. */
export function planSpans(structures,features) {
  const list=[],quietly=new Map();
  if (!structures.edges.length) return {list,quiet:()=>false,light:()=>false};
  const paths=bridgePaths(structures);
  for (const path of paths) {
    const plan=planForm(path,path.seen=readBridge(path,features));
    if (!plan) continue;
    path.plan=plan;
    list.push({path,plan});
  }
  // Two carriageways on one structure: the first carries it, from outer side to outer side.
  for (const q of list) {
    if (q.gone || q.path.foot || /covered|pony|trestle/.test(q.plan.form)) continue;
    const {path}=q,line=path.pts.map(p=>[p.x,p.z]);
    for (const o of list) {
      if (o===q || o.gone || o.plan.form!==q.plan.form || !overlaps(o.path.box,path.box,20) || o.path.id<path.id) continue;
      let sum=0,n=0;
      for (const p of o.path.pts) {const h=project(line,p.x,p.z);if (h.distance<path.right+o.path.right+9 && h.distance>4 && Math.abs(h.dx*p.dx+h.dz*p.dz)>.95) {sum+=h.distance*h.side;n++;}}
      if (n<o.path.pts.length*.6) continue;
      const d=sum/n;
      if (d>0) path.right=Math.max(path.right,d+o.path.right);else path.left=Math.max(path.left,-d+o.path.right);
      o.gone=true;
    }
  }
  for (const {path,plan} of list) for (const {edge,from,dir} of path.edges) quietly.set(edge,s=>{
    if (/covered|pony/.test(plan.form) && path.length<34) return true;
    const at=from+(dir>0?s:edge.length-s);
    return at>plan.a-4 && at<plan.b+4;
  });
  const light=new Set(list.filter(({path,plan})=>/pony|covered/.test(plan.form) || path.foot && plan.form==='suspension').flatMap(({path})=>path.edges.map(e=>e.edge)));
  return {list:list.filter(q=>!q.gone),light:edge=>light.has(edge),quiet:(edge,s)=>quietly.get(edge)?.(s) ?? false};
}

/** Where the bents of a girder bridge stand. ground(s): 0 nothing may stand there (a street beneath), 1 dry, 2 in water.
 * [[a,b,form]] from end to end: 'deck' girders about `span` long, or 'truss' where the gap between places to stand is longer than `most`. */
export function girderSpans(L,ground,{span=18,most=GIRDER}={}) {
  const c=[{s:0,w:0}];
  for (let s=6;s<=L-6;s+=.5) {const g=ground(s);if (g) c.push({s,w:g===2?12:0});}
  c.push({s:L,w:0});
  const cost=d=>5+(d<=span+16?(d-span)**2*.04:6+(d-span-16)*.8)+(d>90?(d-90)*5:0),best=[0],from=[-1];
  for (let j=1;j<c.length;j++) {
    best[j]=Infinity;
    for (let i=j-1;i>=0;i--) {
      const d=c[j].s-c[i].s;
      if (d>120 && i<j-1) break;
      const v=best[i]+cost(d)+c[j].w;
      if (v<best[j]) {best[j]=v;from[j]=i;}
    }
  }
  const out=[];
  for (let j=c.length-1;j>0;j=from[j]) {const a=c[from[j]].s,b=c[j].s;out.unshift([a,b,b-a>most?'truss':'deck']);}
  return out;
}
const GIRDER=45;
/** A long viaduct's piers: about every `span` metres, each moved at most 8 m to where one may stand (stand(s) truthy), else left out (a longer
 *  span over what crosses there). Each pier is decided by its own ground alone, so every tile that sees it places it alike.
 *  [[a,b,form]] like girderSpans. */
export function viaductSpans(L,stand,{span=30,most=100}={}) {
  const n=Math.max(2,Math.round(L/span)),at=[0];
  for (let k=1;k<n;k++) {
    const s0=L*k/n;
    for (const d of [0,2,-2,4,-4,6,-6,8,-8]) if (stand(s0+d)) {at.push(s0+d);break;}
  }
  at.push(L);
  return at.slice(1).map((b,i)=>[at[i],b,b-at[i]>most?'truss':'deck']);
}

export const steelOf=(id,rail=false)=>(rail?[[.16,.13,.115],[.23,.22,.21],[.2,.13,.1]]:[[.2,.29,.25],[.36,.38,.39],[.24,.33,.42],[.28,.2,.16],[.42,.43,.42]])[hashString(id)%(rail?3:5)];
