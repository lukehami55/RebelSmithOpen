// Campus buildings that are not cut into flat masses: halls under a measured pitched roof, ranges of greenhouses, bell towers.
import {ringEdges,courtyards} from './flat.js';
import {polygon,box,post} from './mesh.js';
import {gradeAlong} from './site.js';
import {hallFloor,mainFront,plinth} from './retail.js';
import {decksBetween,emitPitch,measuredPitch} from './massroof.js';
import {entranceSteps} from './civic.js';
import {decompose} from './wings.js';
import {campusDoor,campusSideDoor,campusWall,drawCampusWall,stockOf,wallFrom,glassEnd,shifted,streetWall} from './campus-kit.js';
import {FINISH,WALL,mix,rgb,scale} from './style.js';
import {WALLS} from './palette.js';
import {pane,OPEN} from './openings.js';
import {heightAt,mappedForm,solid,within} from './roof.js';
import {inside} from './poly.js';
import {setCap} from './capparts.js';
import {raise} from './parts-walls.js';
import {loft,panel,STONE} from './parts-emit.js';
import {drum} from './parts-dress.js';
import {roofFinish} from './parts-style.js';
import {capTop} from './parts.js';

/** Walls of a hall under a pitched roof, or null where the survey gives it none. */
const laid=new WeakMap();
export function pitchedCampus(p,tile) {
  if (!laid.has(p)) laid.set(p,layPitched(p,tile));
  return laid.get(p);
}
/** Whether roof ends are turned to the hips the surveyed heights show (weighedEnds). Off: on photographs of halls it was not set on 13 of 19 ends were right, 16 of 20 were asked for. */
export const HIPS_SEEN=false;
function layPitched(p,tile) {
  const g=gradeAlong(tile,p.reg.ring),edges=ringEdges(p.reg.ring,p),floor=hallFloor(p,tile,edges,g),pitch=measuredPitch(p,floor);
  if (!pitch) return null;
  const partial=pitch.partial;
  if (HIPS_SEEN) pitch.solids=weighedEnds(p,pitch.solids,floor);
  if (partial) pitch.decks=decksBetween(p,pitch.solids,floor,pitch.eave);
  const towers=p.campus.tower?[p.campus.tower]:towersOver(p,pitch.solids,floor).filter(t=>!(p.campus.dome && Math.hypot(t.x-p.campus.dome.x,t.z-p.campus.dome.z)<p.campus.dome.r+2)),dormers=attic(p,pitch,towers);
  pitch.solids.push(...dormers.map(d=>d.solid));
  const way=p.campus.way,front=edges[way?.i] ?? mainFront(edges),at=front && (way?way.s:front.len/2),look={...p.campus,pitched:true};
  // Roofs of one hall can start at different heights: a wall goes up to the eave over it, not to the lowest of them.
  const roofs=pitch.solids.filter(s=>s.walls && !s.decor),over=(e,s)=>{
    const [u,v]=p.reg.frame.local(...e.at(s,-.3));
    return Math.max(pitch.eave,...roofs.filter(s=>within(s,u,v,.15)).map(s=>s.eave),...(pitch.decks ?? []).filter(q=>inside(u,v,q.outer)).map(q=>q.y));
  },tops=new Map(edges.map(e=>{
    const runs=eaveRuns(e.len,s=>over(e,s),e===front?at:null);
    return [e,(runs.length>1?runs:[{s0:0,s1:e.len,y:Math.min(...[.08,.3,.5,.7,.92].map(k=>over(e,e.len*k)))}]).map(r=>({...r,y:r.y>pitch.eave+.5?r.y:pitch.eave}))];
  })),body=Math.max(...[...tops.values()].flat().filter(r=>r.s1-r.s0>6).map(r=>r.y),pitch.eave);
  // The stretches of a wall, each with its layout; a door belongs to the one it stands in.
  const spans=e=>tops.get(e).map(({s0,s1,y})=>{
    const len=s1-s0,door=e===front && e.len>4 && at>=s0 && at<=s1?at-s0:null;
    return {s0,s1,y,door,face:y>pitch.eave?shifted(e,.03):e,wall:campusWall(look,{len,y0:0,y1:y,body,role:e.role,ground:true,crown:true,pitched:true,main:e===front,open:streetWall(p,e),door,long:p.f.len,glassAt:glassEnd(look,e,s0,s1)})};
  });
  return {g,edges,floor,pitch,dormers,towers,front,at,look,spans,topAt:(e,s)=>(tops.get(e).find(r=>s<=r.s1) ?? tops.get(e).at(-1)).y};
}
/**
 * The stretches of a wall that roofs of one height stand over: [{s0, s1, y}]. over: the eave at a place along it; door: the way in, which has one wall about it.
 * A short piece under a higher roof goes with the lower wall beside it, as a wall may end below its eave but not above it.
 */
export function eaveRuns(len,over,door=null) {
  const n=Math.max(1,Math.round(len)),step=len/n,ys=Array.from({length:n},(_,i)=>over((i+.5)*step)),runs=[];
  if (door!=null) {
    const by=ys.flatMap((_,i)=>Math.abs((i+.5)*step-door)<3?[i]:[]),low=Math.min(...by.map(i=>ys[i]));
    for (const i of by) ys[i]=low;
  }
  const put=r=>{const l=runs.at(-1);if (l && Math.abs(l.y-r.y)<.5) {l.s1=r.s1;l.y=Math.min(l.y,r.y);} else runs.push({...r});};
  ys.forEach((y,i)=>put({s0:i*step,s1:(i+1)*step,y}));
  for (;;) {
    const i=runs.findIndex((r,i)=>r.s1-r.s0<4 && [runs[i-1],runs[i+1]].some(q=>q && q.y<r.y));
    if (i<0) return runs;
    runs[i].y=Math.max(...[runs[i-1],runs[i+1]].filter(q=>q && q.y<runs[i].y).map(q=>q.y));
    for (const r of runs.splice(0)) put(r);
  }
}
/**
 * The ends of a hall's roofs that are drawn as a gable and that the surveyed heights show as a hip; the map's word where the heights are even.
 * The planes the survey traced say little of an end: a hip is the smallest slope of a roof and often has none. A hip that was traced stays:
 * against aerial photographs 23 of 25 ends turned to a hip were right, and 1 of 4 turned to a gable. Of a hall of today 4 of 5 were wrong, in two rounds: what
 * falls away there is mostly a strip of slopes about a level middle. Its ends stay.
 */
export function weighedEnds(p,solids,floor) {
  const {obs,b,reg}=p,c=obs?.good && p.campus?.age!=='new' && obs.cells;
  if (!c) return solids;
  const said=mappedForm(b),cells=[];
  for (let n=0;n<c.y.length;n++) {
    const y=c.y[n]-floor;
    if (y>2) cells.push([...reg.frame.local(c.x0+(n%c.cols+.5)*c.step,c.z0+(Math.floor(n/c.cols)+.5)*c.step),y]);
  }
  return solids.map(s=>{
    if (!s.walls || s.decor || s.type!=='gable') return s;
    const k=s.axis==='u'?0:1,half=(s.rect[3-k]-s.rect[1-k])/2,others=solids.filter(o=>o!==s && o.walls && !o.decor),hip=[0,1].map(e=>Boolean(s.hip?.[e]));
    if (half<3 || s.rect[k+2]-s.rect[k]<half*2.2) return s;
    const mine=cells.filter(([u,v])=>within(s,u,v,-c.step*.4)),now=hip.slice();
    // How far off the heights are under a gable and under a hip at each end, where the two differ and nothing else stands.
    const free=[2,0].map(side=>s.buried!==side+k && !s.joins?.includes(side+k)),ends=free.map((ok,e)=>{
      if (!ok || hip[e]) return null;
      const [gable,hipped]=[false,true].map(h=>solid({...s,hip:hip.map((q,i)=>i===e?h:q)}));
      let n=0,a=0,d=0;
      for (const [u,v,y] of mine) {
        const g=heightAt(gable,u,v),h=heightAt(hipped,u,v);
        if (g-h<1 || others.some(o=>within(o,u,v) && heightAt(o,u,v)>h+.3)) continue;
        n++;a+=Math.min(6,Math.abs(y-g));d+=Math.min(6,Math.abs(y-h));
      }
      return n<5?null:{a:a/n,d:d/n};
    });
    ends.forEach((q,e)=>{if (q && (q.a-q.d>.5 && q.d<1.25 || said==='hip' && Math.abs(q.a-q.d)<.25)) now[e]=true;});
    // And an end in the open that says nothing goes with one that turned.
    const open=e=>{
      const q=[0,0],c=s.rot?s.cos:1,n=s.rot?s.sin:0;
      q[k]=e?s.rect[k+2]+.6:s.rect[k]-.6;q[1-k]=(s.rect[1-k]+s.rect[3-k])/2;
      return free[e] && !others.some(o=>within(o,q[0]*c-q[1]*n,q[0]*n+q[1]*c));
    };
    for (const e of [0,1]) if (now[e] && !hip[e] && !now[1-e] && !(ends[1-e]?.d-ends[1-e]?.a>.25) && open(1-e)) now[1-e]=true;
    return now.every((h,e)=>h===hip[e])?s:solid({...s,hip:now,hipped:now[0] || now[1]});
  });
}
export function buildPitchedCampus(sink,p,tile) {
  const m=pitchedCampus(p,tile);
  if (!m) return false;
  const {g,edges,floor,pitch,front,at,look}=m,{code,colour}=p.finish,top=floor+pitch.eave,seed=p.seed;
  emitPitch(sink,p,floor,pitch,{style:p.style,code,colour,seed});
  if (pitch.partial) courtyards(sink,p.b.holes,{y0:g.lo-.4,floor,top,code,colour,seed,facade:{floorH:pitch.eave/look.floors,bay:look.win.bay,style:look.win.style+16}});
  for (const e of edges) {
    plinth(sink,e,tile,g.lo-.6,floor,code,colour,seed,top);
    for (const q of m.spans(e)) drawCampusWall(sink,q.face,q.s0,floor,q.wall,seed);
  }
  const v=front?.len>4 && m.spans(front).find(q=>q.door!=null)?.wall.forward;
  if (front?.len>4) campusDoor(sink,front,{s:at,main:true},{p,arch:v?.arch,o:v?.o ?? 0,floor,tile,look,top:m.topAt(front,at),steps:(q,s,half,y)=>entranceSteps(sink,q,s,half,y,tile)});
  for (const q of p.campus.way?.more ?? []) if (edges[q.i]?.len>5 && !(edges[q.i]===front && Math.abs(q.s-at)<8)) (q.grand?campusDoor:campusSideDoor)(sink,edges[q.i],q.grand?{s:q.s}:q.s,{p,floor,tile,look,top:pitch.eave,steps:(f,s,half,y)=>entranceSteps(sink,f,s,half,y,tile)});
  for (const {c,near,s,eave,w,gable} of m.dormers) {
    // F runs along the wall below: its middle, up, and out.
    const F=(a,y,o)=>{const u=s%2?c+a*(s===1?1:-1):(near+o)*(s?-1:1),v=s%2?(near+o)*(s===1?1:-1):c-a*(s===0?1:-1),[x,z]=p.reg.frame.world(u,v);return [x,floor+y,z];};
    if (gable) {
      // The cornice it stands on, over the edge of the roof, and a pair of small windows in a frame of stone.
      const T=sink.buf('bldgTrim'),X=[FINISH.concrete,0],up=eave+.45;
      box(T,F,-w/2-.25,w/2+.25,eave-.5,eave+.1,-.45,.36,look.stone,X,'b');
      box(T,F,-.95,.95,up-.14,up+1.36,-.05,.07,look.stone,X,'b');
      for (const k of [-1,1]) pane(sink,(a,y,o)=>F(a,y,o+.08),k*.42,up,.68,1.2,OPEN.hung,[.86,.84,.78],seed,.1);
      continue;
    }
    pane(sink,F,0,eave-1.32,w*.62,1.22,OPEN.hung,[.86,.84,.78],seed,.08);
  }
  const doors=[...(front?.len>4?[front.at(at,0)]:[]),...(p.campus.way?.more ?? []).filter(q=>edges[q.i]).map(q=>edges[q.i].at(q.s,0))];
  for (const t of m.towers) roofTower(sink,p,floor,pitch.eave,t,{doors,storey:pitch.eave/look.floors});
  if (p.campus.dome) domeOver(sink,p,floor,pitch);
  sink.colliders.push({type:'prism',ring:p.reg.ring.map(q=>q.slice()),y0:g.lo-1,y1:top,kind:'building'});
  return true;
}
/** A dome the survey met over the sloped roofs of a hall: its drum from the roof up, as over halls of several blocks, and the dome. */
function domeOver(sink,p,floor,pitch) {
  const lift=p.obs.ground-floor,cap={...p.campus.dome,eave:p.campus.dome.eave+lift},[q]=setCap([],cap,p.reg.ring) ?? [];
  if (!q?.round) return;
  const [s]=raise([q]),roofs=pitch.solids.filter(o=>o.walls && !o.decor),at=(x,z)=>{const [u,v]=p.reg.frame.local(x,z);return Math.max(pitch.eave,...roofs.filter(o=>within(o,u,v)).map(o=>heightAt(o,u,v)));};
  const wall=p.finish,edges=ringEdges(s.ring),foot=Math.max(...s.ring.map(c=>at(...c))),eave=s.top.eave;
  s.roofF=roofFinish(s,wall,p.campus.dome.tone);
  for (const e of edges) panel(sink,e,0,e.len,floor+Math.min(at(...e.a),at(...e.b))-.4,floor+Math.min(at(...e.a),at(...e.b))-.4,floor+eave,floor+eave,{code:STONE,colour:wall.colour},{floor,seed:p.seed});
  if (eave-foot>2.2) drum(sink,{c:s.round,y0:floor+foot,y1:floor+eave,floor,wall:{colour:wall.colour,code:STONE},fin:{...wall,trim:p.campus.stone,frame:p.style.trim,brick:wall.code===WALL.brick,seed:p.seed},seed:p.seed,sides:s.ring.length,edges,bare:p.campus.age!=='old'});
  loft(sink,s,s.top,floor,{...s.roofF,smoothStone:!s.roofF.metal},p.seed);
  capTop(sink,s,floor,[]);
  sink.colliders.push({type:'cylinder',x:cap.x,z:cap.z,r:s.round.r,y0:floor,y1:floor+eave+s.rh*.6,kind:'building'});
}

/**
 * Attic windows of the years before the war: a row of small gables, hipped where the roof is, over both long walls of a steep roof. The survey is
 * too thin to show them; six in ten such halls have them.
 */
function attic(p,pitch,towers) {
  const main=pitch.solids[0],{age,use}=p.campus,out=[];
  if (age!=='old' || !/^(class|hall|main|lab|library|union)$/.test(use) || pitch.partial || main.rot || main.type!=='gable' || main.slope<.4) return out;
  const long=main.axis==='u'?0:1,[lo,hi]=[main.span[long],main.span[long+2]],deep=(main.span[3-long]-main.span[1-long])/2,w=1.9,set=.9,eave=main.eave+main.slope*set+1.45,slope=main.hipped?.55:.85;
  const sides=long?[0,2]:[1,3],ridge=main.eave+main.slope*deep,put=(s,c,w,set,eave,slope,hip,front,extra)=>{
    const edge=s===0?main.span[2]:s===1?main.span[3]:s===2?-main.span[0]:-main.span[1],near=edge-set,mid=edge-deep,o=s<2?[mid,near]:[-near,-mid],over=[.2,.2,.2,.2];
    over[(s+2)%4]=0;over[s]=front;
    if (towers.some(t=>Math.abs(p.reg.frame.local(t.x,t.z)[long?1:0]-c)<(long?t.d ?? t.w:t.w)/2+w/2+.65)) return;
    out.push({c,near,s,eave,w,...extra,solid:solid({rect:long?[o[0],c-w/2,o[1],c+w/2]:[c-w/2,o[0],c+w/2,o[1]],eave,slope,axis:long?'u':'v',type:'gable',rise:null,hip:hip?[s>1,s<2]:[false,false],hipped:Boolean(hip),over,storeys:main.storeys,decor:true,dormer:true,parent:0,side:s,walls:true})});
  };
  // Half of the longer ones break the eaves with a gable over the middle of both long walls, or one towards each end, on a cornice of stone.
  const gw=Math.min(9,(hi-lo)*.24,(ridge-main.eave)*2/Math.max(main.slope,.62)-1.2),middle=(lo+hi)/2;
  if (hi-lo>24 && gw>4.4 && deep>4.5 && (p.seed>>>4)%10<5) for (const s of sides) for (const k of hi-lo>52 && !main.hipped?[-1,1]:[0]) put(s,middle+k*(hi-lo)*.3,gw,-.3,main.eave+.06,Math.max(main.slope,.62),false,.35,{gable:true});
  const gables=out.slice();
  if (p.seed%10>5 || main.slope<.5 || deep<4.5 || eave+slope*w/2>ridge-.5) return out;
  const reach=(hi-lo)/2-(main.hipped?deep*.55:2.4),n=Math.max(0,Math.min(5,Math.floor(reach*2/6.5)));
  for (const s of sides) for (let k=0;k<n;k++) {
    const c=middle+(k-(n-1)/2)*reach*2/n;
    if (!gables.some(g=>g.s===s && Math.abs(g.c-c)<gw/2+w/2+.5)) put(s,c,w,set,eave,slope,main.hipped,.2);
  }
  return out;
}

/**
 * The towers the survey met over the sloped roofs of an old hall, where not one of them stands far over all the rest (towerOver finds that one): what rises steeply out of
 * the roof drawn there by more than a floor, no wider than a tower is, with heights that agree as those of trees do not.
 * -> [{x, z, w, d, top, flat, out: [whether it stands at the wall on +v, +u, -v, -u]}], the largest first.
 */
export function towersOver(p,solids,floor) {
  const {obs,reg,b}=p,c=obs?.good && !(obs.tree>.25) && p.campus.age==='old' && !p.campus.greek && obs.cells,out=[];
  if (!c) return out;
  const area=c.step*c.step,roofs=solids.filter(s=>s.walls && !s.decor),at=new Map(),far=new Set();
  for (let n=0;n<c.y.length;n++) {
    const y=c.y[n]-floor,x=c.x0+(n%c.cols+.5)*c.step,z=c.z0+(Math.floor(n/c.cols)+.5)*c.step;
    if (!(y>2) || !inside(x,z,b.outer)) continue;
    const [u,v]=reg.frame.local(x,z);
    at.set(n,[u,v,y]);
    if (y>4+Math.max(0,...roofs.filter(s=>within(s,u,v)).map(s=>heightAt(s,u,v)))) far.add(n);
  }
  // The roof without them, but for its last strays: a tower stands clear of all of it, a stair head or a lift house does not.
  const rest=[...at].filter(([n])=>!far.has(n)).map(([,q])=>q[2]).sort((a,b)=>a-b),ridge=rest[Math.floor(rest.length*.97)] ?? Infinity;
  const around=n=>[-1,0,1].flatMap(j=>[-1,0,1].map(i=>n+j*c.cols+i)).filter(q=>q!==n && Math.abs(q%c.cols-n%c.cols)<2);
  for (const n of far) {
    const lump=[n];
    far.delete(n);
    for (const q of lump) for (const k of around(q)) if (far.delete(k)) lump.push(k);
    const own=new Set(lump),beside=[...new Set(lump.flatMap(around))].filter(k=>!own.has(k) && at.has(k)).map(k=>at.get(k)[2]).sort((a,b)=>a-b),roof=beside[beside.length>>1];
    // A cell of the roof beside it is none of its own.
    const q=lump.map(k=>at.get(k)).filter(k=>k[2]>roof+3),ys=q.map(k=>k[2]).sort((a,b)=>b-a);
    if (beside.length<4 || q.length<4 || !ys.some((y,i)=>y-ys[i+3]<1)) continue;
    const [u0,u1,v0,v1]=[0,1].flatMap(k=>[Math.min(...q.map(o=>o[k]))-c.step*.4,Math.max(...q.map(o=>o[k]))+c.step*.4]),w=u1-u0,d=v1-v0;
    if (Math.min(w,d)<3 || Math.max(w,d)>15 || Math.max(w,d)>Math.min(w,d)*1.9 || q.length*area<w*d*.5) continue;
    const top=ys[Math.min(2,ys.length-1)];
    if (ys[ys.length>>1]-roof<3.5 || top<ridge+3) continue;
    // A tower near a wall stands in it.
    const m=[(u0+u1)/2,(v0+v1)/2],half=[w/2,d/2],o=[false,false,false,false];
    for (const [side,k,s] of [[0,1,1],[1,0,1],[2,1,-1],[3,0,-1]]) for (let t=half[k]*.5;t<half[k]+1.7;t+=.1) {
      const e=[m[0],m[1]];e[k]+=s*t;
      if (!inside(...reg.frame.world(...e),reg.ring)) {o[side]=t;break;}
    }
    // A tree leans over a wall, never over the middle of a roof: its crown has hardly two places of one height beside each other, a tower's stages have.
    if (o.some(t=>t!==false) && q.filter(a=>q.some(b=>b!==a && Math.abs(a[2]-b[2])<.5 && Math.hypot(a[0]-b[0],a[1]-b[1])<c.step*1.5)).length<q.length*.6) continue;
    const [hv,hu,lv,lu]=o.map((t,i)=>t===false?half[i%2?0:1]:t+.55),[x,z]=reg.frame.world(m[0]+(hu-lu)/2,m[1]+(hv-lv)/2);
    out.push({x,z,w:hu+lu,d:hv+lv,top:top+floor-obs.ground,flat:ys.filter(y=>top-y<1).length>=ys.length*.6,out:o.map(t=>t!==false)});
  }
  return out.sort((a,b)=>b.w*b.d-a.w*a.d).slice(0,4);
}

/** A tower the survey found over a pitched roof: brick up to an open belfry, a steep roof like the one below or a level one. doors: the ways in, which a tower at the wall stands over; storey: of the hall's walls, which its rows of windows follow. */
export function roofTower(sink,p,floor,eave,t=p.campus.tower,{doors=[],storey=0}={}) {
  if (!t) return;
  const T=sink.buf('bldgTrim'),h=t.w/2,d=(t.d ?? t.w)/2,thin=Math.min(h,d),top=p.obs.ground+t.top,rise=t.flat?0:t.corner?h*.9:Math.min(thin*1.7,(top-floor-eave)*.45),cap=t.corner?top:top-rise,peak=cap+rise,wall=p.finish,c=wall.colour,x=k=>[k,0],[u,v]=p.reg.frame.local(t.x,t.z);
  const F=(s,y,o)=>{const [a,b]=p.reg.frame.world(u+s,v+o);return [a,y,b];},B=(a,lo,hi,colour,finish,skip='')=>box(T,F,-h-a,h+a,lo,hi,-d-a,d+a,colour,x(finish),skip),stone=p.campus.stone,skin=wall.code===WALL.brick?FINISH.brick:FINISH.concrete;
  const wallOut=t.out?.some(Boolean),over=wallOut && doors.some(([x,z])=>{const [a,b]=p.reg.frame.local(x,z);return Math.abs(a-u)<h+1.8 && Math.abs(b-v)<d+1.8;}),foot=t.corner || wallOut && !over?floor-.5:over?Math.min(floor+5.2,floor+eave):floor+Math.min(eave-1,2);
  B(0,foot,cap,c,skin,over?'u':'ud');
  B(.12,cap-.28,cap+.02,stone,FINISH.concrete);
  const face=(k,G)=>{const q=k*Math.PI/2,co=Math.round(Math.cos(q)),si=Math.round(Math.sin(q)),[a,b]=k%2?[h,d]:[d,h];return G((s,y,o)=>F(s*co+(a+o)*si,y,(a+o)*co-s*si),b,co,si);};
  const sash=(G,s,y,w,tall,k)=>pane(sink,G,s,y,w,tall,OPEN.punched,p.style.trim ?? [.86,.84,.78],p.seed+k,.12);
  if (t.corner) {
    // A tall sash a floor on its free sides, three under the eaves, a string course between.
    const n=Math.max(2,Math.round((cap-floor-2.6)/3.9)),H=(cap-floor-2.9)/n;
    B(.08,cap-3.2,cap-2.95,stone,FINISH.concrete);B(.1,floor-.5,floor+.55,stone,FINISH.concrete,'d');
    for (let k=0;k<4;k++) face(k,(G,b,co,si)=>{
      for (const s of [-1,0,1]) pane(sink,G,s*h*.5,cap-2.6,h*.32,1.75,OPEN.arched ?? OPEN.punched,p.style.trim ?? [.86,.84,.78],p.seed+k,.12);
      if (si*t.corner[0]+co*t.corner[1]>0) for (let i=0;i<n;i++) sash(G,0,floor+H*i+1.1,h*.62,Math.min(2.2,H-1.7),i);
    });
  } else if (cap-floor-eave>4) for (let k=0;k<4;k++) face(k,(G,b)=>{
    const n=b>4?3:2;
    for (let i=0;i<n;i++) pane(sink,G,n>2?(i-1)*b*.58:(i*2-1)*b*.36,cap-3.1,n>2?b*.36:b*.5,2.3,OPEN.louver,[.12,.11,.1],p.seed,.2);
  });
  if (wallOut) {
    // At the wall it is a part of the front: a string course under the belfry and a sash a floor below it.
    const to=cap-floor-eave>4?cap-3.9:cap-1.2,from=foot<floor?floor:foot+.3,even=storey>2.8 && storey<5.2,n=Math.max(1,even?Math.floor((to-from+.3)/storey):Math.round((to-from)/3.9)),H=even && foot<floor?storey:(to-from)/n;
    B(.1,to,to+.25,stone,FINISH.concrete);
    if (foot<floor) B(.1,floor-.5,floor+.55,stone,FINISH.concrete,'d');
    for (let k=0;k<4;k++) if (t.out[k]) face(k,(G,b)=>{for (let i=0;i<n;i++) for (const s of b>3?[-.42,.42]:[0]) sash(G,s*b,from+H*i+.95,Math.min(1.5,b*.5),Math.min(2.2,H-1.6),i);});
  }
  if (t.flat) return cover(T,F,h+.12,d+.12,cap+.02,stone);
  const e=h+.35,g=d+.35,q=[[-e,-g],[e,-g],[e,g],[-e,g]].map(([a,b])=>F(a,cap,b)),apex=F(0,peak,0),r=p.style.roof;
  for (let i=0;i<4;i++) polygon(T,[q[(i+1)%4],q[i],apex],r,null,[FINISH.concrete,0]);
}
const cover=(T,F,a,b,y,colour)=>{polygon(T,[F(-a,y,b),F(a,y,b),F(a,y,-b),F(-a,y,-b)],colour,null,[FINISH.concrete,0]);};

const PANE=rgb('#c3d0d0'),FRAME=rgb('#dfe2de'),KERB=rgb('#a9a69d');
/** Greenhouses stand gutter to gutter: gables of glass seven or eight metres wide over the length of the house. */
export function buildGlasshouse(sink,p,tile) {
  const dec=p.reg.orthogonal?decompose(p.reg.local):null;
  if (!dec || dec.coverage<.85) return false;
  const g=gradeAlong(tile,p.reg.ring),floor=g.hi+.04,eave=p.f.area<120?2.2:Math.max(2.5,Math.min(4.2,(p.obs?.good?p.obs.eave:3)-.2)),T=sink.buf('bldgTrim'),glass=[FINISH.glass,0],bar=[FINISH.metal,0];
  for (const w of dec.wings) {
    const [u0,v0,u1,v1]=w.rect,long=u1-u0>=v1-v0,L=long?u1-u0:v1-v0,W=long?v1-v0:u1-u0,n=Math.max(1,Math.round(W/7.6)),k=W/n,rise=Math.min(2.3,k*.29);
    const at=(a,y,b)=>{const [x,z]=long?p.reg.frame.world(u0+a,v0+b):p.reg.frame.world(u0+b,v1-a);return [x,floor+y,z];},quad=(pts,c,x)=>polygon(T,pts,c,null,x);
    for (let i=0;i<n;i++) {
      const b0=k*i,b1=b0+k,m=b0+k/2;
      quad([at(0,eave,b1),at(L,eave,b1),at(L,eave+rise,m),at(0,eave+rise,m)],PANE,glass);
      quad([at(L,eave,b0),at(0,eave,b0),at(0,eave+rise,m),at(L,eave+rise,m)],PANE,glass);
      for (const [a,s] of [[0,1],[L,-1]]) {
        const l=s>0?b0:b1,r=s>0?b1:b0;
        quad([at(a,.7,l),at(a,.7,r),at(a,eave,r),at(a,eave+rise,m),at(a,eave,l)],PANE,glass);
      }
      // Bars down the slopes, a gutter between houses, a door in each gable.
      const N=Math.max(2,Math.round(L/3.1));
      for (let j=0;j<=N;j++) for (const [s,q] of [[b0,m],[m,b1]]) {
        const a=Math.max(.05,Math.min(L-.05,L*j/N)),y0=s===b0?eave:eave+rise,y1=s===b0?eave+rise:eave;
        quad([at(a+.04,y0+.05,s),at(a-.04,y0+.05,s),at(a-.04,y1+.05,q),at(a+.04,y1+.05,q)],FRAME,bar);
      }
      box(T,(s,y,o)=>at(s,y,o),0,L,eave-.1,eave+.07,b0-.12,b0+.12,FRAME,bar,'');
      box(T,(s,y,o)=>at(s,y,o),0,L,eave+rise-.02,eave+rise+.12,m-.1,m+.1,FRAME,bar,'d');
    }
    for (const [a,b,F] of [[0,L,(s,y,o)=>at(L-s,y,-o)],[0,L,(s,y,o)=>at(s,y,W+o)]]) {
      quad([F(a,.7,0),F(b,.7,0),F(b,eave,0),F(a,eave,0)],PANE,glass);
      for (let j=0,N=Math.max(2,Math.round(L/1.6));j<=N;j++) box(T,F,Math.max(0,L*j/N-.035),Math.min(L,L*j/N+.035),.7,eave,0,.05,FRAME,bar,'bud');
    }
    for (const [F,len] of [[(s,y,o)=>at(L-s,y,-o),L],[(s,y,o)=>at(s,y,W+o),L],[(s,y,o)=>at(-o,y,s),W],[(s,y,o)=>at(L+o,y,W-s),W]]) box(T,F,0,len,g.lo-floor-.4,.72,-.02,.06,KERB,[FINISH.concrete,0],'bd');
    const F=(s,y,o)=>at(-o,y,s);pane(sink,F,k*(Math.floor(n/2)+.5),.04,1.8,2.15,OPEN.doorLite,FRAME,p.seed,.05);
  }
  sink.colliders.push({type:'prism',ring:p.reg.ring.map(q=>q.slice()),y0:g.lo-1,y1:floor+eave+1,kind:'building'});
  return true;
}

/** A campus's bell tower: a tall shaft, an open belfry between corner piers, a pyramid or a flat crown. */
export function buildBellTower(sink,p,tile) {
  const g=gradeAlong(tile,p.reg.ring),[u0,v0,u1,v1]=p.reg.box,cu=(u0+u1)/2,cv=(v0+v1)/2,foot=Math.min(u1-u0,v1-v0),tall=p.b.height>10?Math.min(110,p.b.height):0,half=Math.min(foot/2,4.4*Math.max(1,tall/62))*(foot>9?.8:.92);
  const seen=p.obs?.ridge ?? 0,H=Math.max(14,tall || Math.min(62,seen>12?seen:half*2*6.2)),floor=g.hi+.05,stock=stockOf(p),wall=wallFrom(stock.kind>1 && p.seed%3?0:stock.kind,stock.shade);
  const T=sink.buf('bldgTrim'),stone=mix(WALLS.ashlar[1],[.7,.67,.6],.3),X=c=>[c,0],body=wall.colour,shaft=X(wall.code===WALL.brick?FINISH.brick:FINISH.concrete);
  // Three ways to end one: a pyramid, a lantern of eight sides under a small dome, a flat crown between pinnacles.
  const end=p.seed%5<2?0:p.seed%5<4?1:2,base=Math.min(7,H*.14),crown=end?end===1?Math.min(9,H*.17):1.4:Math.min(8,half*2.2),top=H-crown,bell=top-Math.min(8,H*.17),slim=half*(H>half*8?.84:.94);
  const F=(s,y,o)=>{const [x,z]=p.reg.frame.world(cu+s,cv+o);return [x,floor+y,z];},B=(a,lo,hi,c,x,skip='')=>box(T,F,-a,a,lo,hi,-a,a,c,x,skip),S=X(FINISH.concrete);
  // Four or eight sides that lean in.
  const sides=(n,r0,r1,lo,hi,c,x,turn=0)=>{for (let i=0;i<n;i++) {
    const at=(k,r)=>{const t=(k-.5)/n*Math.PI*2+turn;return [Math.sin(t)*r,-Math.cos(t)*r];},[a,b]=at(i,r0),[d,e]=at(i+1,r0),[f,g]=at(i+1,r1),[h,j]=at(i,r1);
    polygon(T,r1>.02?[F(d,lo,e),F(a,lo,b),F(h,hi,j),F(f,hi,g)]:[F(d,lo,e),F(a,lo,b),F(0,hi,0)],c,null,x);
  }},Q=Math.SQRT2;
  B(half+.95,g.lo-floor-.4,.7,scale(stone,.9),S,'d');
  sides(4,(half+.6)*Q,(half+.35)*Q,.7,base,stone,S);
  B(half+.6,base-.5,base,stone,S);
  sides(4,half*Q,slim*Q,base,bell,body,shaft);
  B(slim+.32,bell-.55,bell,stone,S);
  // The belfry: corner piers about a dark chamber, a tall opening between them on every side.
  B(slim-.6,bell,top,[.05,.05,.055],X(FINISH.dark),'ud');
  for (const a of [-1,1]) for (const b of [-1,1]) box(T,F,a*(slim-.5)-.5,a*(slim-.5)+.5,bell,top,b*(slim-.5)-.5,b*(slim-.5)+.5,end?stone:body,end?S:shaft,'ud');
  B(slim,top-1.1,top,end?stone:body,end?S:shaft,'');
  B(slim+.34,top,top+.6,stone,S,'');
  if (!end) sides(4,(slim+.25)*Q,0,top+.6,H,[rgb('#8a5844'),rgb('#7aa08c'),rgb('#4f4b47')][p.seed%3],[FINISH.metal,0]);
  else if (end===1) {
    const h=crown-.6,y=top+.6,r=slim*.86;
    sides(8,r*.72,r*.72,y,y+h*.55,[.06,.06,.065],X(FINISH.dark));
    for (let i=0;i<8;i++) {const t=(i+.5)/8*Math.PI*2,q=F(Math.sin(t)*r*.82,y,Math.cos(t)*r*.82);post(T,q[0],q[2],q[1],q[1]+h*.55,.24,.2,6,stone,S,false);}
    sides(8,r*1.02,r*1.02,y+h*.55,y+h*.64,stone,S);
    sides(8,r*.94,r*.6,y+h*.64,y+h*.84,scale(stone,.94),S);sides(8,r*.6,0,y+h*.84,y+h,scale(stone,.94),S);
  } else for (const a of [-1,1]) for (const b of [-1,1]) box(T,F,a*slim*.86-.32,a*slim*.86+.32,top+.6,H,b*slim*.86-.32,b*slim*.86+.32,stone,S,'d');
  // Slits of light up the shaft, a door in a stone frame at its foot.
  const wallAt=y=>half+(slim-half)*(y-base)/(bell-base)+.02;
  for (let y=base+3;y<bell-3;y+=Math.max(5.2,H*.13)) for (const o of [-1,1]) for (const turn of [0,1]) pane(sink,(s,h,d)=>turn?F((wallAt(y)+d)*o,h,-s*o):F(s*o,h,(wallAt(y)+d)*o),0,y,.55,1.8,OPEN.punched,[.1,.1,.1],p.seed,.12);
  const k=half+.6;
  for (const s of [-1,1]) box(T,(u,h,d)=>F(u,h,k-.2+d),s*.95-.28,s*.95+.28,0,3.1,0,.4,scale(stone,1.05),S,'d');
  box(T,(u,h,d)=>F(u,h,k-.2+d),-1.4,1.4,3.1,3.7,0,.5,scale(stone,1.05),S,'');
  pane(sink,(s,h,d)=>F(s,h,k+d),0,.05,1.35,2.6,OPEN.service,[.12,.1,.08],p.seed,.06);
  const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>p.reg.frame.world(cu+a*half,cv+b*half));
  sink.colliders.push({type:'prism',ring,y0:g.lo-1,y1:floor+top,kind:'building'});
}
