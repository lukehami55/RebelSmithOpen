// A large building under sloped roofs at several heights: cut only where the survey's roof jumps by a storey, never along a slope,
// and every part roofed by the rules for a whole building (measuredPitch). Plain data in the form massParts gives.
import {area,cleanRing,clip,edgeDistance,inside} from './poly.js';
import {eased,heightAt,ridgeOf,solid,within} from './roof.js';
import {convexHull,segmentPlanes} from '../../data/lidar/roofs.js';
import {fromRing,offset,polygonRegion,toPolygons,union} from '../ground/clip.js';
import {measuredPitch} from './massroof.js';
import {BAY,STOREY,massesOf,regionIn,roofLattice,shapeParts,wholeMass} from './masses.js';
import {extentOf} from './regularize.js';
import {heightOf} from './capparts.js';

const WINDOW=2.3,CLERESTORY=1.3,COPING=.8,BARE=60,STEEP=9,PIECES=14,FAR=6,PLAIN=6;
export const HALF=.5;
const yOf=(p,u,v)=>p.a*u+p.b*v+p.c;

/**
 * Walls of the survey's roof: [{u, v, h}] where two cells with one between them stand a storey and more apart, though each side's own slope is
 * carried to the middle. What one plane explains on both sides is no wall, however steep.
 */
function jumps(lattice,{cols,rows,step},planes) {
  const grid=new Array(cols*rows),out=[];
  for (const p of lattice) if (p.seen) grid[p.index]=p;
  const lean=v=>Math.max(-1.2*step,Math.min(1.2*step,v)),on=(k,p)=>Math.abs(yOf(k,p.u,p.v)-p.y)<.8;
  for (const p of lattice) if (p.seen) {
    const i=p.index%cols,j=Math.floor(p.index/cols);
    for (const [n,room,d] of [[i,cols,1],[j,rows,cols]]) {
      const q=n+2<room?grid[p.index+2*d]:null;
      if (!q || Math.abs(q.y-p.y)<STOREY) continue;
      const m=grid[p.index+d],back=n>0?grid[p.index-d]:null,on2=n+3<room?grid[p.index+3*d]:null;
      let a=back?lean(p.y-back.y):null,b=on2?lean(on2.y-q.y):null;
      a??=b ?? 0;b??=a;
      const from=p.y+a,to=q.y-b;
      if (Math.min(Math.abs(to-from),Math.abs(q.y-p.y))<STOREY || planes.some(k=>on(k,p) && on(k,q))) continue;
      const t=!m?.5:Math.abs(m.y-from)<Math.abs(m.y-to)?.72:.28;
      out.push({u:p.u+(q.u-p.u)*t,v:p.v+(q.v-p.v)*t,h:Math.abs(to-from)});
    }
  }
  return out;
}

/** How much of a cut at `key`=q between lo and hi lies in the building, and along how much of that its roof jumps: [metres, metres, closeness]; nothing where fewer than `least` metres of wall stand near it. */
function along(points,walls,key,other,q,lo,hi,step,least=0) {
  const n=Math.max(1,Math.ceil((hi-lo)/step)),wall=new Float64Array(n),at=v=>Math.floor((v-lo)/step);
  let met=0;
  for (const w of walls) {const d=Math.abs(w[key]-q),k=at(w[other]);if (k>=0 && k<n && d<step) {if (!wall[k]) met++;wall[k]=Math.max(wall[k],1-d/step*.5);}}
  if (met*step<least) return [0,0,0];
  const side=[new Uint8Array(n),new Uint8Array(n)];
  for (const p of points) {const d=p[key]-q;if (Math.abs(d)>=1.6*step) continue;const k=at(p[other]);if (k>=0 && k<n) side[d<0?0:1][k]=1;}
  let inn=0,jump=0,close=0;
  for (let k=0;k<n;k++) if (side[0][k] && side[1][k]) {inn++;if (wall[k]) {jump++;close+=wall[k];}}
  return [inn*step,jump*step,close*step];
}
/** Straight cuts along those walls, then what no wall parts put together again: groups of rectangles in the building's frame, or null. */
function cutAt(points,walls,box,step,lines) {
  const todo=[box.slice()],done=[];
  while (todo.length) {
    const r=todo.pop(),mine=points.filter(p=>p.u>=r[0] && p.u<=r[2] && p.v>=r[1] && p.v<=r[3]),own=walls.filter(p=>p.u>=r[0] && p.u<=r[2] && p.v>=r[1] && p.v<=r[3]);
    let best=null;
    if (own.length>1 && done.length+todo.length<PIECES) for (const k of [0,1]) {
      const key=k?'v':'u',other=k?'u':'v',lo=r[k]+BAY,hi=r[k+2]-BAY,drawn=lines[key].filter(q=>q>lo && q<hi);
      const at=[...drawn.map(q=>[q,true]),...[...new Set(own.map(w=>Math.round(w[key]*2)/2))].filter(q=>q>lo && q<hi && !drawn.some(d=>Math.abs(d-q)<step*.8)).map(q=>[q,false])];
      for (const [q,wall] of at) {
        const [inn,jump,close]=along(mine,own,key,other,q,r[1-k],r[3-k],step,Math.max(BAY,2*step)),score=close*(wall?1.2:1);
        if (jump>=Math.max(BAY,2*step) && jump>inn*.3 && (!best || score>best.score)) best={score,k,q};
      }
    }
    if (!best) {done.push(r);continue;}
    const a=r.slice(),b=r.slice();
    a[best.k+2]=best.q;b[best.k]=best.q;
    todo.push(a,b);
  }
  const group=done.map((_,i)=>i);
  done.forEach((a,i)=>done.forEach((b,j)=>{
    for (const k of [0,1]) {
      const lo=Math.max(a[1-k],b[1-k]),hi=Math.min(a[3-k],b[3-k]);
      if (Math.abs(a[k+2]-b[k])>.01 || hi-lo<1) continue;
      const [inn,jump]=along(points,walls,k?'v':'u',k?'u':'v',b[k],lo,hi,step);
      if (inn<step || jump>=inn*.5) continue;
      const from=group[j],to=group[i];
      group.forEach((g,n)=>{if (g===from) group[n]=to;});
    }
  }));
  const all=[...new Set(group)].map(g=>done.filter((_,i)=>group[i]===g));
  return all.length>1?all:null;
}

const boxOf=poly=>poly.reduce((m,[u,v])=>[Math.min(m[0],u),Math.min(m[1],v),Math.max(m[2],u),Math.max(m[3],v)],[Infinity,Infinity,-Infinity,-Infinity]);
/** What the survey says of one part alone: its planes cut to it, fitted anew where they leave a good share of its cells unexplained. */
function seenOf(points,planes,step) {
  const cell=step*step,near=new Map(planes.map(p=>[p,[]])),rest=[];
  for (const q of points) {
    let best=null,least=Infinity;
    for (const p of planes) {const d=Math.abs(yOf(p,q.u,q.v)-q.y);if (d<least) {least=d;best=p;}}
    if (best && least<.35+.2*step*Math.hypot(best.a,best.b)) near.get(best).push(q);else rest.push(q);
  }
  const out=[],take=(p,own,poly)=>{
    if (own.length>=4 && own.length>points.length*.05 && poly.length>2 && Math.abs(area(poly))>2) out.push({a:p.a,b:p.b,c:p.c,pitch:Math.atan(Math.hypot(p.a,p.b))*180/Math.PI,area:own.length*cell,poly});
  };
  for (const [p,own] of near) if (own.length) {
    const [a,b,c,d]=boxOf(own.map(q=>[q.u,q.v])),e=step*.5;
    let poly=p.poly;
    for (const h of [[1,0,e-a],[-1,0,c+e],[0,1,e-b],[0,-1,d+e]]) if (poly.length>2) poly=clip(poly,...h);
    take(p,own,poly);
  }
  if (rest.length>=9 && rest.length>points.length*.25) {
    const x=Float64Array.from(rest,q=>q.u),z=Float64Array.from(rest,q=>q.v),y=Float64Array.from(rest,q=>q.y);
    for (const p of segmentPlanes(x,z,y,{seed:7,spacing:step,minPoints:5,maxPlanes:6,tolerance:.3})) take(p,p.members,convexHull(p.members.map(i=>[x[i],z[i]])));
  }
  return out.sort((p,q)=>q.area-p.area);
}
const steep=planes=>planes.reduce((n,p)=>n+(p.pitch>=STEEP?p.area:0),0),sum=planes=>planes.reduce((n,p)=>n+p.area,0);
const middle=list=>list.sort((a,b)=>a-b)[list.length>>1];
const high=(solids,u,v)=>{let h=-Infinity;for (const s of solids) if (s.walls && within(s,u,v,.02)) h=Math.max(h,heightAt(s,u,v));return h;};

/** r: a building's record. -> parts as massParts gives them, some with `pitch` {solids, eave, frame: [cx, cz, angle]} (a finished plan is plain data), or null where it stays as it is. now(u,v): height over the ground of what would be built else. least, part, loss: by how much (m) and to what share of itself the error must come down, and what share of the slopes may go, for any cut to be worth its making. worth: what a cut that loses more of them has to gain (m), to HALF of the error and with PLAIN parts at most. */
export function pitchedParts(r,now,least=0,part=1,loss=1,worth=Infinity) {
  const {b,reg,obs}=r,{frame}=reg,{cells,ground}=obs ?? {};
  if (!cells || !obs.good) return null;
  const lattice=roofLattice(cells,frame,b.outer,b.holes ?? []);
  if (!lattice) return null;
  for (const p of lattice) p.y-=ground;
  const {step}=cells,walls=jumps(lattice,cells,obs.planes);
  if (walls.length<3) return null;
  const lines={u:[],v:[]},R=reg.local;
  R.forEach((p,i)=>{
    const q=R[(i+1)%R.length];
    if (Math.abs(p[0]-q[0])<.4 && Math.abs(p[1]-q[1])>3) lines.u.push((p[0]+q[0])/2);
    if (Math.abs(p[1]-q[1])<.4 && Math.abs(p[0]-q[0])>3) lines.v.push((p[1]+q[1])/2);
  });
  // The walls were found in the smoothed roof; from here on a cell counts as the survey met it, else every ridge is blunt.
  const seen=lattice.filter(p=>p.seen).map(p=>({...p,y:cells.y[p.index]-ground,rim:edgeDistance(...frame.world(p.u,p.v),b.outer)<step*.6}));
  let groups=cutAt(seen,walls,reg.box,step,lines);
  if (!groups) return null;
  const inRects=(p,rects)=>rects.some(q=>p.u>=q[0] && p.u<=q[2] && p.v>=q[1] && p.v<=q[3]);
  // A hut, a lift house or a tower stands on the roof, or is drawn by itself: no part. Nor is what rises over the roof and lies on no plane: a tree.
  const tower=r.campus?.tower,spot=tower && frame.local(tower.x,tower.z),crowned=l=>tower && l.n*step*step<tower.w**2*2.2 && inRects({u:spot[0],v:spot[1]},l.rects);
  const levels=groups.map(rects=>{const own=seen.filter(p=>inRects(p,rects));return {rects,own,n:own.length,y:own.length?middle(own.map(p=>p.y)):0};}).filter(l=>l.n);
  const under=levels.slice().sort((p,q)=>q.n-p.n)[0],small=l=>l!==under && (crowned(l) || l.y>under.y+STOREY && sum(seenOf(l.own,obs.planes,step))<.4*l.n*step*step || l.y>under.y && under.y>8.5 && l.y-under.y<6 && l.n<seen.length*.12);
  for (const l of levels.filter(small)) under.rects=[...under.rects,...l.rects];
  groups=levels.filter(l=>!small(l));
  if (groups.length<2) return null;
  const all=polygonRegion([{outer:reg.ring,holes:b.holes ?? []}]),met=(ring,list)=>{const [a,c,d,e]=boxOf(ring.map(p=>frame.local(...p)));return list.filter(p=>p.u>a-.01 && p.u<d+.01 && p.v>c-.01 && p.v<e+.01 && inside(...frame.world(p.u,p.v),ring));};
  const solids=shapeParts(groups.map(l=>({y:l.y+ground,region:regionIn(all,frame,l.rects)})),ground,STOREY,q=>met(q.ring,seen).length>=met(q.ring,lattice).length*.5);
  if (!solids) return null;
  let was=0,is=0,count=0,kept=0,lost=0,slopes=0,steeps=0,gone=0;
  const list=[];
  for (const s of solids) {
    // Along the outline the survey met wall and roof in one cell: those say little of the roof.
    const all=met(s.ring,seen).filter(p=>!s.holes.some(h=>inside(...frame.world(p.u,p.v),h))),core=all.filter(p=>!p.rim),own=core.length<12?all:core;
    if (own.length<4) return null;
    const planes=seenOf(own,obs.planes,step),up=steep(planes),sloped=up>.45*sum(planes) && !s.holes.length;
    list.push({s,own,planes,up,sloped});
    steeps+=up;if (!sloped) gone+=up;
  }
  // Roofs are dear to fit: first whether there is anything to win.
  const thin=gone>loss*steeps || list.every(q=>!q.sloped),whole=list.reduce((n,q)=>n+q.s.area,0);
  const few=list.length<=PLAIN && list.every(q=>q.s.area>=.05*whole) && seen.length>=Math.max(60,.6*lattice.length);
  if (thin && !(few && worth<Infinity)) return null;
  for (const {own} of list) for (const p of own) {count++;was+=Math.min(FAR,Math.abs(now(p.u,p.v)-p.y));}
  if (was<=(thin?worth:least)*count) return null;
  // What stays level first: it costs nothing, and what it leaves wrong may settle the matter. Errors and lost slopes only grow.
  const most=thin?-1:Math.min(was-least*count,was*part),bold=few?Math.min(was-worth*count,was*HALF):-1;
  for (const {s,own,planes,up,sloped:may} of [...list.filter(q=>!q.sloped),...list.filter(q=>q.sloped)]) {
    if ((is>=most || lost>loss*steeps+1e-6) && is>bold+1e-6) return null;
    const deck=middle(own.map(p=>p.y));
    s.y1=Math.max(3,deck+.55);
    let top=()=>deck;
    if (may) {
      const found=formOf(r,s,planes,own);
      if (found) {
        const off=f=>own.reduce((n,p)=>n+Math.min(FAR,Math.abs(f(p.u,p.v)-p.y)),0),sloped=(u,v)=>Math.max(found.eave,high(found.solids,u,v));
        // A part all but wholly under slopes keeps them where a flat top is no nearer.
        if (off(sloped)<off(top)*(up>.6*sum(planes)?1:.8)) {
          top=sloped;slopes++;
          const ridge=Math.max(...found.solids.map(ridgeOf));
          Object.assign(s,{shape:'gabled',y1:ridge,rh:ridge-found.eave,pitch:{...found,frame:[frame.cx,frame.cz,frame.angle]},flatSaid:false,roofed:true});
        }
      }
    }
    if (s.pitch) kept+=up;else lost+=up;
    for (const p of own) is+=Math.min(FAR,Math.abs(top(p.u,p.v)-p.y));
  }
  return {parts:solids,was:was/count,is:is/count,kept,lost,slopes,thin,few,odd:()=>unbuilt(solids,frame),steep:steeps/list.reduce((n,q)=>n+sum(q.planes),1e-9),done:()=>massesOf(shut(solids,frame),frame.angle,ground)};
}
/** Flat parts side by side that are strips of one slope: together again under the one roof that fits them, where that is as near to the survey. m: what massParts gave. */
export function unstepped(r,m) {
  const {b,reg,obs}=r,{frame}=reg,{cells,ground}=obs,lattice=obs.good && roofLattice(cells,frame,b.outer,b.holes ?? []);
  if (!lattice) return m;
  const seen=lattice.filter(p=>p.seen).map(p=>({...p,y:cells.y[p.index]-ground,at:frame.world(p.u,p.v)})),met=s=>seen.filter(p=>inside(...p.at,s.ring) && !s.holes.some(h=>inside(...p.at,h)));
  const strip=m.solids.filter(s=>{
    const own=s.pitch || s.shape!=='flat'?[]:met(s),ys=own.map(p=>p.y).sort((p,q)=>p-q);
    if (own.length<6 || ys[Math.floor(ys.length*.9)]-ys[Math.floor(ys.length*.1)]<1.2) return false;
    const planes=seenOf(own,obs.planes,cells.step);
    return steep(planes)>.6*sum(planes) && sum(planes)>.5*own.length*cells.step**2;
  });
  if (strip.length<2) return m;
  const regionOf=s=>polygonRegion([{outer:s.ring,holes:s.holes}]);
  let out=m.solids;
  for (const q of toPolygons(offset(offset(union(...strip.map(regionOf)),.06,{round:false}),-.06,{round:false}))) {
    const ring=cleanRing(fromRing(q.outer),.05),was=strip.filter(s=>inside(...middleOf(s),ring));
    if (was.length<2 || q.holes.length || Math.max(...was.map(s=>s.y1))-Math.min(...was.map(s=>s.y1))>2*STOREY) continue;
    const s=wholeMass(ring,[],0),own=met(s),core=own.filter(p=>edgeDistance(...p.at,b.outer)>=cells.step*.6),planes=seenOf(core.length<12?own:core,obs.planes,cells.step),found=planes[0] && steep(planes)?formOf(r,s,planes,own):null;
    const off=f=>own.reduce((n,p)=>n+Math.min(FAR,Math.abs(f(p)-p.y)),0);
    if (!found || off(p=>Math.max(found.eave,high(found.solids,p.u,p.v)))>off(p=>(was.find(s=>inside(...p.at,s.ring))?.y1 ?? p.y+.55)-.55)) continue;
    const ridge=Math.max(...found.solids.map(ridgeOf));
    Object.assign(s,{shape:'gabled',y1:ridge,rh:ridge-found.eave,pitch:{...found,frame:[frame.cx,frame.cz,frame.angle]},flatSaid:false,roofed:true});
    out=[...out.filter(s=>!was.includes(s)),s];
  }
  return out===m.solids?m:massesOf(shut(out.sort((p,q)=>q.area-p.area).map((s,i)=>({...s,id:`m${i}`})),frame),frame.angle,ground);
}
/** A point well inside a part. */
const middleOf=s=>{const n=s.ring.length,c=[s.ring.reduce((t,p)=>t+p[0],0)/n,s.ring.reduce((t,p)=>t+p[1],0)/n];return inside(...c,s.ring)?c:[(s.ring[0][0]*3+c[0])/4,(s.ring[0][1]*3+c[1])/4];};
/**
 * An outline whose bays, cut corners, slight skews and small steps are drawn square, never smaller, so that one plain roof covers them; null
 * where that adds much, or leaves no outline.
 */
function squared(ring) {
  const plain=eased(area(ring)<0?ring.slice().reverse():ring,2,16),turn=Math.sign(area(plain)),walls=[];
  const wall=(k,v,n)=>{const w=walls.at(-1);if (w?.k===k && w.n===n) w.v=n>0?Math.max(w.v,v):Math.min(w.v,v);else walls.push({k,v,n});};
  plain.forEach((a,i)=>{
    const b=plain[(i+1)%plain.length],du=b[0]-a[0],dv=b[1]-a[1],n0=Math.sign(dv)*turn,n1=-Math.sign(du)*turn,flat=Math.min(Math.abs(du),Math.abs(dv))<Math.max(.4,.06*Math.max(Math.abs(du),Math.abs(dv)));
    const U=()=>wall(0,n0>0?Math.max(a[0],b[0]):Math.min(a[0],b[0]),n0),V=()=>wall(1,n1>0?Math.max(a[1],b[1]):Math.min(a[1],b[1]),n1);
    // A wall aslant becomes the corner outside it.
    if (flat) Math.abs(du)>Math.abs(dv)?V():U();else if (du*dv*turn>0) {V();U();} else {U();V();}
  });
  // Walls that face one way less than a wing's worth apart are one, the outer.
  for (const k of [0,1]) for (const n of [-1,1]) {
    const own=walls.filter(w=>w.k===k && w.n===n).sort((p,q)=>(q.v-p.v)*n);
    for (let i=0,j;i<own.length;i=j) for (j=i+1;j<own.length && Math.abs(own[j].v-own[i].v)<1.3;j++) own[j].v=own[i].v;
  }
  const kept=walls.filter((w,i)=>{const p=walls[(i+walls.length-1)%walls.length];return !(p.k===w.k && p.v===w.v);}),out=[];
  for (let i=0;i<kept.length;i++) {
    const p=kept[(i+kept.length-1)%kept.length],w=kept[i];
    if (p.k===w.k) return null;
    out.push(w.k?[p.v,w.v]:[w.v,p.v]);
  }
  // A corner cut off in two slants comes back as the same corner twice.
  const once=out.filter((p,i)=>{const a=out[(i+out.length-1)%out.length];return p[0]!==a[0] || p[1]!==a[1];});
  const all=once.filter((p,i)=>{const a=once[(i+once.length-1)%once.length],b=once[(i+1)%once.length];return !(a[0]===p[0] && p[0]===b[0] || a[1]===p[1] && p[1]===b[1]);}),size=Math.abs(area(ring));
  return all.length>3 && Math.abs(area(all))<size*1.15 && Math.abs(area(all))>size*.99?all:null;
}
/** A tall gable over the long side of a wing, or one slope down its whole length: on a part of a building a sign of a wrong reading. */
const across=s=>{const w=s.rect[2]-s.rect[0],d=s.rect[3]-s.rect[1],long=Math.max(w,d);return s.walls && (s.type==='gable' && !s.hip?.some(Boolean) && (s.axis==='u')!==(w>d) || s.type==='shed' && (s.rise%2===0)===(w>d)) && long>14 && long>Math.min(w,d)*1.6 && ridgeOf(s)-s.eave>1.5;};
/** The roof the rules for a whole building give one part, heights over the ground, or null. */
function formOf(r,s,planes,own) {
  const {reg,obs}=r,plain=s.ring.map(p=>reg.frame.local(...p)),drawn=squared(plain),local=drawn ?? plain,main=planes.filter(p=>p.pitch>=STEEP),ends=p=>p.poly.map(([u,v])=>yOf(p,u,v));
  const tall=own.map(p=>p.y).sort((a,b)=>a-b)[Math.floor(own.length*.98)]+.6;
  const seen={...obs,flat:false,good:true,planes,pitch:main[0].pitch,eave:Math.max(2,Math.min(...main.filter(p=>p.area>sum(planes)*.08 || p===main[0]).flatMap(ends))),ridge:Math.min(tall,Math.max(...main.flatMap(ends))),dots:null,levels:null};
  const found=measuredPitch({b:{holes:[]},f:{area:s.area,seed:r.f.seed},kind:r.kind,finish:{},massing:{storeys:Math.max(1,Math.round(seen.eave/3.6))},reg:{...reg,ring:s.ring,local,box:extentOf(local),orthogonal:Boolean(drawn)},obs:{...seen,ridge:Math.max(seen.ridge,seen.eave+.5)}},obs.ground,{over:.5,least:2.9});
  return found && !found.solids.some(across)?{solids:found.solids,eave:found.eave}:null;
}
/** Height of a part's roof over a place, without its parapet where it has none to speak of. */
export const topOf=(s,x,z,frame)=>s.cap?heightOf(s.cap,x,z):s.pitch?Math.max(s.pitch.eave,high(s.pitch.solids,...frame.local(x,z))):s.y1;
/**
 * What nobody builds in parts, however near they are to the survey, or ''. 'torn': two roofs side by side whose eaves are less than a storey apart and their ridges are not, one of
 * which ends half way against the other. 'bare': a wall over a neighbour's roof too low for windows (a row of low ones between two decks) that covers more than BARE m2.
 */
export function unbuilt(list,frame) {
  let odd='';
  for (const s of list) for (const q of list) if (s!==q) {
    let area=0,run=0,foot=-Infinity,head=Infinity;
    for (let i=0;i<s.ring.length;i++) {
      const a=s.ring[i],b=s.ring[(i+1)%s.ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l);
      for (let k=0;k<n;k++) {
        const t=(k+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,nx=(b[1]-a[1])/l*.5,nz=-(b[0]-a[0])/l*.5,out=inside(x+nx,z+nz,q.ring)?1:inside(x-nx,z-nz,q.ring)?-1:0;
        if (!out) continue;
        const up=topOf(s,x-nx*out,z-nz*out,frame),low=topOf(q,x+nx*out,z+nz*out,frame);
        run+=l/n;
        if (up-low<.8) continue;
        area+=(up-low)*l/n;foot=Math.max(foot,low);head=Math.min(head,s.pitch?Math.max(s.pitch.eave,Math.min(up,low+WINDOW)):up-COPING);
      }
    }
    if (area>BARE && head-foot<(s.pitch || q.pitch?WINDOW:CLERESTORY)-.01) odd='bare';
    if (run>=4 && s.pitch && q.pitch && Math.abs(s.pitch.eave-q.pitch.eave)<STOREY && s.y1-q.y1>1.5) return 'torn';
  }
  return odd;
}
/** A roof that runs into the wall of a taller part ends there: no overhang, board or gutter on that side. */
function shut(list,frame) {
  const top=(s,x,z)=>topOf(s,x,z,frame);
  for (const s of list) if (s.pitch) s.pitch.solids=s.pitch.solids.map(w=>{
    const [a,b,c,d]=w.rect,at=(u,v)=>frame.world(...(w.rot?[u*w.cos-v*w.sin,u*w.sin+v*w.cos]:[u,v]));
    const over=w.over.map((o,k)=>{
      const met=[.15,.4,.6,.85].filter(t=>{const p=at(k===0?c+.4:k===2?a-.4:a+(c-a)*t,k===1?d+.4:k===3?b-.4:b+(d-b)*t);return list.some(q=>q!==s && inside(...p,q.ring) && top(q,...p)>w.eave-.2);});
      return met.length>2?0:o;
    });
    return over.some((o,k)=>o!==w.over[k])?solid({...w,over}):w;
  });
  return list;
}
