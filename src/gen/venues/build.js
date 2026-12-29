// Builds a venue from what was read of it: rows of seats on their rakes, the walls between decks, suites and press boxes, roofs, the outer
// wall with its concourse and gates, boards and lamps. All of it stands on the rays of curve.js, a section of seats wide.
import earcut from 'earcut';
import {box,polygon,post} from '../buildings/mesh.js';
import {area,inside} from '../buildings/poly.js';
import {boundsOf,cut,grow} from '../recreation/geometry.js';
import {FINISH,ROOF,WALL,mix,rgb,scale} from '../buildings/style.js';
import {grid,panel} from '../buildings/parts-emit.js';
import {lettering} from '../buildings/signs.js';
import {structureOf} from '../buildings/structure.js';
import {hashString} from '../../core/rng.js';
import {along} from './curve.js';
import {venuesOf} from './find.js';
import {atRay,readVenue} from './read.js';
import {seatColours} from './colour.js';
import {homeCorners,readDiamond} from '../recreation/read-diamond.js';

const ROW=.8,CONCRETE=[.44,.43,.405],STEEL=[.56,.57,.575],ALU=[.63,.64,.65],GLASS=[.05,.065,.08],LIFT=.22,SHEET=[.3,.31,.32];
const C=[FINISH.concrete,0],M=[FINISH.metal,0],G=[FINISH.glass,0],P=[FINISH.paint,0];
const lerp=(a,b,t)=>a+(b-a)*t;

export function buildVenues(sink,tile) {
  const out=[];
  for (const v of venuesOf(tile)) if (v.own) {
    const id=`b:${v.stands.reduce((a,b)=>b.area>a.area?b:a).id}`,first=sink.colliders.length;
    sink.grade=null;
    sink.own(id,'concrete');
    const s=venue(sink,v,tile);
    sink.own('');
    const q=s && structureOf({reg:{ring:s.ring},kind:'stadium',parts:{body:s.top,finish:{}},finish:{colour:s.skin}},id,'concrete',sink.colliders.slice(first),[]);
    // It gives way deck by deck, not as one block.
    if (q) out.push({...q,floors:Math.max(2,Math.min(8,Math.round(s.top/5)))});
  }
  return out;
}

/** A bank that goes all the way round ends as high as it began. */
/** Home plate of a ballpark: as the photo shows it, else the square corner of the field. */
function plateOf(v,tile) {
  if (!/base|soft/.test(v.sport)) return null;
  const d=tile.imagery && readDiamond(tile,(tile.vectors.pitches ?? []).find(p=>p.id===v.id) ?? {id:v.id,sport:v.sport,outer:v.field});
  return d?.home?{x:d.home[0],z:d.home[1],bx:d.bx,bz:d.bz}:homeCorners(v.field)[0] ?? null;
}
const seam=(s,rays)=>{if (s.loop) rays.get(0).p.forEach((p,o)=>{const q=rays.get(s.list.length).p[o];p.y=q.y=Math.max(p.y,q.y);});};
function venue(sink,v,tile) {
  const cells=tile.lidar?.venues?.[v.id],read=readVenue(v,cells,cells?null:plateOf(v,tile)),c=read.curve,n=c.n,seed=hashString(v.id),height=groundOf(tile),level=field(v,height);
  if (!read.strips.length) return null;
  const ground=(x,z)=>{const y=height(x,z);return y===y && y!==undefined?y:level;};
  const at=(k,d)=>along(c,k,d),spot=(k,t,d)=>{const a=at(k,d),b=at(k+1,d);return [lerp(a[0],b[0],t),lerp(a[1],b[1],t)];};
  // Every bank at every ray: five points from its front row to its back row, never under the ground.
  const seats=read.strips.filter(s=>s.kind==='seat').map((s,i)=>{
    const rays=new Map();
    for (let i=0;i<=s.list.length;i++) {
      const k=(s.from+i)%n,q=atRay(s,s.from+i,n),L=q.d1-q.d0;
      rays.set(i,{k,L,d0:q.d0,p:[0,.25,.5,.75,1].map(u=>{const y=level+(u<.5?lerp(q.y0,q.ym,u*2):lerp(q.ym,q.y1,u*2-1));return {s:L*u,y:Math.max(y,ground(...at(k,q.d0+L*u))+LIFT)};})});
    }
    // Between those points and rays too: what rises there out of a bowl dug into a hill would grow through the seats. A tread lies up to
    // one row's rise under the slope, so the ground stays that far below it.
    for (let i=0;i<s.list.length;i++) {
      const a=rays.get(i),b=rays.get(i+1),m=Math.max(1,Math.ceil(Math.max(a.L,b.L)/1.5)),need=[[0,0,0,0,0],[0,0,0,0,0]];
      for (let j=0;j<=m;j++) for (const t of [0,.2,.4,.6,.8]) {
        const u=j/m,q=Math.min(3,Math.floor(u*4)),f=u*4-q,y=lerp(lerp(a.p[q].y,a.p[q+1].y,f),lerp(b.p[q].y,b.p[q+1].y,f),t),up=r=>Math.max(0,r.p[q+1].y-r.p[q].y)*4/(r.L || 1),low=ground(...spot(a.k,t,lerp(a.d0+a.L*u,b.d0+b.L*u,t)))+LIFT*.6+(j?Math.max(up(a),up(b))*ROW:0)-y;
        if (low>0) for (const [r,w] of [[0,1-t],[1,t]]) if (w) for (const [o,h] of [[q,1-f],[q+1,f]]) if (h>.05) need[r][o]=Math.max(need[r][o],low);
      }
      [a,b].forEach((r,j)=>r.p.forEach((p,o)=>{p.y+=need[j][o];}));
    }
    seam(s,rays);
    return {...s,i,rays};
  });
  const by=Array.from({length:n},()=>[]);
  for (const s of seats) for (let i=0;i<s.list.length;i++) by[(s.from+i)%n].push({s,i,a:s.rays.get(i),b:s.rays.get(i+1)});
  for (const l of by) l.sort((p,q)=>p.a.d0+p.b.d0-q.a.d0-q.b.d0);
  // Nor does it rise in the passage between two decks.
  for (const l of by) for (let i=1;i<l.length;i++) {
    const {a,b}=l[i-1],F=behindOf(l[i-1],l[i].a,l[i].b),need=[0,0];
    if (F[0]-a.d0-a.L<9) for (const t of [0,.25,.5,.75]) {
      const d=lerp(a.d0+a.L,b.d0+b.L,t),e=lerp(...F,t)+.4;
      let low=0;
      for (let m=0;m<4;m++) low=Math.max(low,ground(...spot(a.k,t,lerp(d,e,m/3)))+LIFT*.6-lerp(a.p[4].y,b.p[4].y,t));
      need[0]=Math.max(need[0],low);if (t) need[1]=Math.max(need[1],low);
    }
    [a,b].forEach((r,j)=>{r.p[4].y+=need[j];r.p[3].y+=need[j]*.6;});
  }
  for (const s of seats) seam(s,s.rays);
  const rest=read.strips.filter(s=>s.kind!=='seat'),most=Math.max(...seats.flatMap(s=>s.list.map(q=>q.y1)),4),big=by.reduce((t,l)=>t+l.reduce((u,q)=>u+(q.a.L+q.b.L)*6,0),0);
  const w={sink,v,tile,c,n,seed,level,ground,at,spot,read,seats,by,rest,most,big,small:most<9.5 && big<5200,light:most<9.5 && big<5200 && !rest.some(s=>s.kind==='roof'),skin:SKIN[seed%SKIN.length],look:seatColours(tile,v,c,by,seed,rest),...ways(by,n,at,ground)};
  // A small stand is climbed from its front walk: no gates, no way in under the rows.
  if (w.light) {w.tunnel.clear();w.over.clear();}
  w.flights=flights(w);
  for (let k=0;k<n;k++) by[k].forEach((q,i)=>bank(w,k,q,by[k][i-1],by[k][i+1]));
  for (const s of seats) if (!s.loop) for (const end of [0,s.list.length]) sideWall(w,s,end);
  for (const s of rest) if (s.kind==='roof') roof(w,s);else if (!(w.light && s.list.length<5 && s.list.reduce((t,q)=>t+q.d1-q.d0,0)/s.list.length<7)) mass(w,s);
  lookout(w);
  if (!w.light) for (const t of read.towers ?? []) spiral(w,t);
  if (!v.open) boards(w);
  masts(w);
  const rim=c.rays.map((_,k)=>at(k,Math.max(3,read.ends[k] ?? 0,read.ends[(k+n-1)%n] ?? 0)));
  annexes(w,rim);
  return {ring:area(rim)>0?rim:rim.reverse(),top:most,skin:w.skin.colour};
}
const SKIN=[['#b8b2a6',WALL.concrete],['#a9a49a',WALL.concrete],['#c6c0b4',WALL.concrete],['#8a4f3c',WALL.brick],['#7c4636',WALL.brick]].map(([c,code])=>({colour:rgb(c),code}));
/** The ground at any place of a venue. A tile's own samplers know it to their margin and repeat their edge beyond: past it the wider survey counts. */
const groundOf=tile=>{const p=tile.padded;return (x,z)=>p && tile.far && !(x>p[0] && x<p[2] && z>p[1] && z<p[3])?tile.far(x,z) ?? NaN:tile.height(x,z);};
/** The field lies level: its height is what most of the ground there has. */
function field(v,height) {
  const l=[];
  for (let j=1;j<8;j++) for (let i=1;i<8;i++) {const [w,n,e,s]=v.field.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[Infinity,Infinity,-Infinity,-Infinity]),y=height(w+(e-w)*i/8,n+(s-n)*j/8);if (y===y && y!==undefined) l.push(y);}
  return l.sort((a,b)=>a-b)[l.length>>1] ?? 0;
}
/** Which sections a way in goes through: under the seats where they stand above the ground, over the rim where they are dug into it. */
function ways(by,n,at,ground) {
  const tunnel=new Set(),over=new Set(),apart=Math.max(5,Math.round(n/6));
  let last=-99;
  for (let k=0;k<n;k++) {
    const l=by[k],q=l.at(-1),f=l[0];
    if (!q || k-last<apart) continue;
    const g=ground(...at(k,q.a.d0+q.a.L+3)),y=q.a.p[4].y;
    if (y-g<2.2) {over.add(k);last=k;}
    else if (f.a.L>9 && f.a.p[4].y-ground(...at(k,f.a.d0+f.a.L))>4.4 && !(by[(k+1)%n].length!==l.length)) {tunnel.add(k);last=k;}
  }
  return {tunnel,over};
}
/** At which rays a flight goes up from the field: between two sections whose fronts stand level and leave the aisle open; at a bank's end only where there is no other. */
function flights(w) {
  const {n,by}=w,out=new Map(),wide=k=>{const q=by[k][0];return Math.hypot(...[0,1].map(i=>w.at(k,q.a.d0)[i]-w.at(k+1,q.b.d0)[i]));},rise=(k,r)=>{const g=Math.min(...[.3,1.2,2.4].map(o=>w.ground(...w.at(k,r.d0-o))));return {g,h:r.p[0].y-g};};
  const near=(k,m)=>[...out.keys()].some(o=>Math.min((k-o+n)%n,(o-k+n)%n)<m);
  for (const pass of [0,1]) for (let k=0;k<n;k++) {
    const j=(k+n-1)%n,q=by[k][0],p=by[j][0],tall=q?rise(k,q.a):null;
    if (!q || tall.h>2.8 || near(k,pass?4:2)) continue;
    const beside=p && Math.abs(p.b.d0-q.a.d0)<.6 && Math.abs(p.b.p[0].y-q.a.p[0].y)<.5?p:null;
    if (pass?!beside && wide(k)>5:beside && Math.min(wide(k),wide(j))>4) out.set(k,{beside,g:tall.g});
  }
  return out;
}
/** A wall between two rays, seen from the field (in) or from outside. */
const span=(p,q,inward)=>{
  const [a,b]=inward?[p,q]:[q,p],len=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1e-6,ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  return {len,F:(s,y,o=0)=>[a[0]+ux*s-uz*o,y,a[1]+uz*s+ux*o]};
};
const yOf=(r,s)=>{const L=r.L || 1e-6,i=Math.min(3,Math.max(0,Math.floor(s/L*4))),a=r.p[i],b=r.p[i+1];return lerp(a.y,b.y,Math.max(0,Math.min(1,(s-a.s)/((b.s-a.s) || 1))));};
const wallIn=(w,k,da,db,ya0,yb0,ya1,yb1,colour,extra=C,inward=true,t0=0,t1=1)=>{
  if (Math.max(ya1-ya0,yb1-yb0)<.05) return;
  const [a,b]=[w.at(k,da),w.at(k+1,db)],m=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)],A=m(a,b,t0),B=m(a,b,t1),y=(p,q,t)=>lerp(p,q,t),f=[[A[0],y(ya0,yb0,t0),A[1]],[B[0],y(ya0,yb0,t1),B[1]],[B[0],y(ya1,yb1,t1),B[1]],[A[0],y(ya1,yb1,t0),A[1]]];
  polygon(w.sink.buf('bldgTrim'),inward?f:f.reverse(),colour,null,extra);
};

/** One section of one bank: q {s,i,a,b} between two rays; front and back are the banks before and behind it in this section. */
function bank(w,k,q,before,behind) {
  const {sink,level}=w,{a,b,s}=q,roof=sink.buf('bldgRoof'),tone=w.look.at(q.s.i,k),first=!before,tunnel=first && w.tunnel.has(k),W=Math.hypot(...[0,1].map(i=>w.at(k,a.d0)[i]-w.at(k+1,b.d0)[i])),aisle=Math.min(.16,.62/W);
  // A point of the sheet: t across, s metres back from the front row.
  const on=(t,m)=>{const d=lerp(a.d0,b.d0,t)+m,[x,z]=w.spot(k,t,d);return [x,lerp(yOf(a,m),yOf(b,m),t),z];},end=t=>lerp(a.L,b.L,t);
  // Head room for the way in under the seats.
  let clear=0;
  if (tunnel) {const g=w.ground(...w.at(k,a.d0+2));while (clear<Math.min(a.L,b.L)-2 && yOf(a,clear)<Math.max(g,w.ground(...w.at(k,a.d0+clear)))+3.3) clear+=ROW;}
  const parts=tunnel?[[0,aisle,0,1],[aisle,.32,0,0],[.32,.68,clear,0],[.68,1-aisle,0,0],[1-aisle,1,0,1]]:[[0,aisle,0,1],[aisle,1-aisle,0,0],[1-aisle,1,0,1]];
  for (const [t0,t1,from,stair] of parts) {
    const stops=[from];
    for (const u of [.25,.5,.75,1]) if (Math.max(a.L,b.L)*u>from+.3) stops.push(u);
    const S=(u,t)=>u===from && stops[0]===u?from:end(t)*u;
    for (let i=1;i<stops.length;i++) {
      const lo=i===1?t=>from:t=>S(stops[i-1],t),hi=t=>S(stops[i],t);
      const pts=[[t0,lo(t0)],[t1,lo(t1)],[t1,hi(t1)],[t0,hi(t0)]],u0=t0*W;
      polygon(roof,pts.map(([t,m])=>on(t,m)),stair?w.light?scale(ALU,.92):CONCRETE:tone,(_,j)=>[u0+(j===1 || j===2?(t1-t0)*W:0),pts[j][1]],[(stair?ROOF.membrane:ROOF.seats)*256+(w.look.bank(q.s.i).bench?0:128)+(k*7&127)]);
    }
  }
  rows(w,k,q,on,end,tone,aisle,clear);
  steps(w,k,q,clear,first);
  // The front: a wall at the field, or the face of an upper deck.
  const f0=a.p[0].y,f1=b.p[0].y,g=t=>w.ground(...w.at(k+t,(t?b:a).d0))-.4,rail=.95,pad=w.look.main;
  if (first) {
    for (const [t0,t1] of tunnel?[[aisle*1.4,.32],[.68,1-aisle*1.4]]:[[aisle*1.4,1-aisle*1.4]]) {
      // A low front is padded in the house colour; a high one is a plain wall with a painted band at the rail.
      const high=Math.min(f0-g(0),f1-g(1))>2.6,m0=high?f0-.35:g(0),m1=high?f1-.35:g(1);
      if (w.light) {rails(w,on(t0,.09),on(t1,.09),rail,true);const A=on(t0,0),B=on(t1,0);curb(w,...[A,B,on(t0,.18),on(t1,.18)].map(q=>[q[0],q[1]+rail,q[2]]),f0-1);continue;}
      wallIn(w,k,a.d0,b.d0,m0,m1,f0+rail,f1+rail,w.small?scale(STEEL,1.1):pad,w.small?M:P,true,t0,t1);
      if (high) wallIn(w,k,a.d0,b.d0,g(0),g(1),m0,m1,w.skin.code===WALL.brick?w.skin.colour:CONCRETE,C,true,t0,t1);
      wallIn(w,k,a.d0+.18,b.d0+.18,f0-.1,f1-.1,f0+rail,f1+rail,w.small?scale(STEEL,1.1):scale(pad,.8),w.small?M:P,false,t0,t1);
      const A=on(t0,0),B=on(t1,0),A1=on(t0,.18),B1=on(t1,.18);
      for (const r of [A,B,A1,B1]) r[1]+=rail;
      polygon(sink.buf('bldgTrim'),[A,B,B1,A1],STEEL,null,M);
      curb(w,A,B,A1,B1,f0-1);
    }
    const up1=w.flights.get(k);
    if (up1) flight(w,k,q,up1);
  } else {
    const drop=1.5,F=behindOf(before,a,b),lo0=yOf(before.a,before.a.L),lo1=yOf(before.b,before.b.L);
    wallIn(w,k,a.d0,b.d0,f0-drop,f1-drop,f0+rail,f1+rail,mix(pad,[.6,.6,.58],.45),P);
    wallIn(w,k,a.d0+.2,b.d0+.2,f0-.1,f1-.1,f0+rail,f1+rail,CONCRETE,C,false);
    // The underside of the deck, down to where the deck in front ends, and the glass front of the suites below it.
    const under=(r,d)=>yOf(r,Math.max(0,d-r.d0))-drop;
    if (F[0]>a.d0+.3 || F[1]>b.d0+.3) polygon(sink.buf('bldgTrim'),[[k,a.d0,f0-drop],[k,F[0],under(a,F[0])],[k+1,F[1],under(b,F[1])],[k+1,b.d0,f1-drop]].map(([r,d,y])=>{const [x,z]=w.at(r,d);return [x,y,z];}),scale(CONCRETE,.8),null,C);
    const e=span(w.at(k,F[0]),w.at(k+1,F[1]),true),y0=Math.max(lo0,lo1),y1=Math.min(under(a,F[0]),under(b,F[1]));
    const [A,B,D,E]=[w.at(k,before.a.d0+before.a.L),w.at(k+1,before.b.d0+before.b.L),w.at(k+1,F[1]),w.at(k,F[0])];
    polygon(sink.buf('bldgTrim'),[[A[0],lo0,A[1]],[B[0],lo1,B[1]],[D[0],lo1,D[1]],[E[0],lo0,E[1]]],CONCRETE,null,C);
    if (y1-y0>1.2) {
      wallIn(w,k,...F,lo0,lo1,under(a,F[0]),under(b,F[1]),scale(CONCRETE,.55));
      const m=Math.max(1,Math.round((y1-y0)/3.6)),h=(y1-y0)/m,T=sink.buf('bldgTrim','all',false);
      for (let i=0;i<m;i++) {
        polygon(T,[e.F(.3,y0+h*i+.9,.06),e.F(e.len-.3,y0+h*i+.9,.06),e.F(e.len-.3,y0+h*(i+1)-.5,.06),e.F(.3,y0+h*(i+1)-.5,.06)],GLASS,null,G);
        if (i) box(T,e.F,0,e.len,y0+h*i-.25,y0+h*i+.75,0,1.1,mix(CONCRETE,[.7,.7,.68],.5),C,'b');
      }
      for (let s=e.len/4;s<e.len-.5;s+=e.len/4) box(sink.near('bldgTrim',150),e.F,s-.06,s+.06,y0+.9,y1-.5,.02,.14,STEEL,M,'bud');
      sink.colliders.push({type:'prism',ring:up([e.F(0,0,0),e.F(e.len,0,0),e.F(e.len,0,-.4),e.F(0,0,-.4)]),y0,y1,kind:'building'});
    }
  }
  if (tunnel) mouth(w,k,q,on,clear);
  if (!behind) back(w,k,q);
  // Where a mouth opens among the seats, half way up a deep bank.
  if (!tunnel && !w.small && k%2 && Math.min(a.L,b.L)>17) {
    const m=Math.round(Math.min(a.L,b.L)*.45/ROW)*ROW,[x,y,z]=on(.5,m),r=span(w.at(k,a.d0),w.at(k+1,b.d0),true),o=on(.5,0),dx=(x-o[0])/m,dz=(z-o[2])/m,F=(s,h,out)=>[x+(r.F(1,0)[0]-r.F(0,0)[0])*s-dx*out,y+h,z+(r.F(1,0)[2]-r.F(0,0)[2])*s-dz*out],T=sink.buf('bldgTrim');
    box(T,F,-1.75,-1.45,-1.6,2.3,-3.6,1.4,CONCRETE,C,'d');box(T,F,1.45,1.75,-1.6,2.3,-3.6,1.4,CONCRETE,C,'d');box(T,F,-1.45,1.45,2.05,2.3,-3.6,0,CONCRETE,C,'d');
    polygon(T,[F(-1.45,-1,-.3),F(1.45,-1,-.3),F(1.45,2.05,-.3),F(-1.45,2.05,-.3)],[.018,.018,.02],null,C);
    polygon(T,[F(-1.45,-.02,1.4),F(1.45,-.02,1.4),F(1.45,.1,-.3),F(-1.45,.1,-.3)],scale(CONCRETE,.85),null,C);
  }
}
/** Steps from the field up to the first row, and on up the aisle: one tread for both sections beside it, between their rows (steps() leaves the room), so that nothing stands across the way. */
function flight(w,k,q,{beside,g}) {
  const {sink}=w,{a,b}=q,sides=beside?[a,beside.b]:[a],F=span(w.at(k,a.d0),w.at(k+1,b.d0),true).F,[l,r]=beside?[-.85,.85]:[.14,1.1],L=Math.min(...sides.map(s=>s.L)),grade=Math.max(.05,...sides.flatMap(s=>[1,2,3,4].map(i=>(s.p[i].y-s.p[i-1].y)/(s.p[i].s-s.p[i-1].s || 1)))),deep=Math.max(.3,Math.min(1.6,.37/grade));
  const tread=(f,y0,y1,o,e)=>sink.colliders.push({type:'prism',ring:up([f(l,0,o),f(r,0,o),f(r,0,e),f(l,0,e)]),y0,y1,kind:'step'});
  const high=e=>Math.max(...sides.map(s=>yOf(s,e))),first=high(deep),rise=first-g,m=Math.max(1,Math.ceil(rise/.36)-1);
  for (let i=0;i<m;i++) {
    const o=(m-i)*.32,y=Math.max(g+rise*(i+1)/(m+1),Math.min(first-.1,Math.max(...[l,r].map(t=>{const p=F(t,0,o);return w.ground(p[0],p[2]);}))+.03));
    box(sink.buf('bldgTrim'),F,l,r,w.light?y-.12:g-.4,y,w.light?o-.34:0,o,w.light?ALU:CONCRETE,w.light?M:C,'bd');
    tread(F,g-.5,y,o,0);
  }
  const O=F(0,0,0),X=F(1,0,0),tx=X[0]-O[0],tz=X[2]-O[2];
  for (let s=0;s<L;s+=deep) {
    const e=Math.min(L,s+deep),y=high(e),A=w.at(k,a.d0+s),B=w.at(k,a.d0+e);
    tread((t,_,o)=>{const p=o?B:A;return [p[0]+tx*t,0,p[1]+tz*t];},y-1.2,y,0,1);
  }
}
const behindOf=(p,a,b)=>[Math.max(p.a.d0+p.a.L+.4,a.d0+.6),Math.max(p.b.d0+p.b.L+.4,b.d0+.6)];
const up=pts=>{const r=pts.map(q=>[q[0],q[2] ?? q[1]]);return area(r)>0?r:r.reverse();};
/** What stops a walker at a rail. */
const curb=(w,A,B,A1,B1,y0)=>w.sink.colliders.push({type:'prism',ring:up([A,B,B1,A1]),y0,y1:Math.max(A[1],B[1]),kind:'building'});

/** Close by, the rows are what they are: steps, with a bench or a line of chairs on each. */
function rows(w,k,q,on,end,tone,aisle,clear) {
  const {a,b}=q,near=w.sink.near('bldgTrim',w.big>30000?95:120),L=Math.max(a.L,b.L),D=[w.light?FINISH.metal:FINISH.concrete,near.fade],plank=w.light?ALU:CONCRETE,bench=w.look.bank(q.s.i).bench,x=[bench?FINISH.metal:FINISH.seat,near.fade],Q=(p,c,e)=>polygon(near,p,c,null,e);
  for (let r=0;(r+1)*ROW<L;r++) {
    const s=r*ROW,e=s+ROW;
    let t0=aisle,t1=1-aisle;
    if (e>a.L) t0=Math.max(t0,(e-a.L)/(b.L-a.L));
    if (e>b.L) t1=Math.min(t1,(a.L-e)/(a.L-b.L));
    if (!(t1-t0>.08)) continue;
    for (const [u,v] of e>clear?[[t0,t1]]:[[t0,.32],[.68,t1]]) {
      if (v-u<.05) continue;
      const F=[on(u,s),on(v,s)],B=[on(u,e),on(v,e)],hi=(p,i,h=0)=>[p[0],B[i][1]+.015+h,p[2]],m=(i,f)=>[lerp(F[i][0],B[i][0],f),0,lerp(F[i][2],B[i][2],f)];
      Q([F[0],F[1],hi(F[1],1),hi(F[0],0)],scale(plank,.72),D);
      Q([hi(F[0],0),hi(F[1],1),hi(B[1],1),hi(B[0],0)],plank,D);
      // The seat, and behind it the back rest of a chair.
      const f=bench?.5:.46,g=bench?.88:.86,h=.43;
      Q([hi(m(0,f),0,h),hi(m(1,f),1,h),hi(m(1,g),1,h),hi(m(0,g),0,h)],tone,x);
      Q([hi(m(0,f),0,h-.07),hi(m(1,f),1,h-.07),hi(m(1,f),1,h),hi(m(0,f),0,h)],scale(tone,.8),x);
      if (!bench) {Q([hi(m(0,g),0,h-.12),hi(m(1,g),1,h-.12),hi(m(1,g+.1),1,h+.42),hi(m(0,g+.1),0,h+.42)],tone,x);Q([hi(m(1,g+.05),1,h-.12),hi(m(0,g+.05),0,h-.12),hi(m(0,g+.15),0,h+.42),hi(m(1,g+.15),1,h+.42)],scale(tone,.7),x);}
    }
    // Half steps down the aisles, with a pale nosing.
    for (const [u,v] of [[0,aisle],[1-aisle,1]]) if (e<=Math.min(a.L,b.L)) for (const z of [0,.5]) {
      const F=[on(u,s+z*ROW),on(v,s+z*ROW)],B=[on(u,s+(z+.5)*ROW),on(v,s+(z+.5)*ROW)],hi=(p,i)=>[p[0],B[i][1]+.02,p[2]];
      Q([F[0],F[1],hi(F[1],1),hi(F[0],0)],w.light?[.6,.585,.49]:[.62,.61,.57],D);Q([hi(F[0],0),hi(F[1],1),hi(B[1],1),hi(B[0],0)],scale(plank,w.light?.92:1.1),D);
    }
  }
}
/** What feet stand on: a step for every row, two where the rake is steep. Open below, so that the concourse under it stays free. */
function steps(w,k,q,clear,first) {
  const {a,b}=q,L=Math.min(a.L,b.L),most=Math.max(a.L,b.L),grade=Math.max(...[a,b].flatMap(r=>[1,2,3,4].map(i=>(r.p[i].y-r.p[i-1].y)/(r.p[i].s-r.p[i-1].s || 1)))),deep=Math.max(.3,Math.min(1.6,.37/Math.max(.05,grade))),m=Math.ceil(most/deep);
  for (let i=0;i<m;i++) {
    const s=i*deep,e=Math.min(most,s+deep);
    if (s>L+(most-L)*.6) break;
    // Room for the treads of a flight at either side.
    const W=Math.hypot(...[0,1].map(i=>w.spot(k,0,a.d0+s)[i]-w.spot(k,1,b.d0+s)[i])),end=(j,r)=>{const f=first && w.flights.get(j%w.n);return f && (r===a || f.beside) && s<Math.min(r.L,(r===a?f.beside?.b:w.by[j%w.n][0].a)?.L ?? r.L)?Math.min(.3,(f.beside?.8:1)/W):0;},l=end(k,a),r=1-end(k+1,b);
    for (const [u,v] of e<=clear?[[l,.32],[.68,r]]:[[l,r]]) {
      const P=(t,d)=>w.spot(k,t,lerp(a.d0,b.d0,t)+Math.min(d,lerp(a.L,b.L,t))),y=(lerp(yOf(a,e),yOf(b,e),u)+lerp(yOf(a,e),yOf(b,e),v))/2;
      const ring=up([P(u,s),P(v,s),P(v,e),P(u,e)]);
      if (area(ring)>.2) w.sink.colliders.push({type:'prism',ring,y0:y-1.2,y1:y,kind:'step'});
    }
  }
}
/** The way in under the seats, open to the sky where it nears the field. */
function mouth(w,k,q,on,clear) {
  const {sink}=w,{a,b}=q,T=sink.buf('bldgTrim'),far=Math.min(a.L,b.L)-.4,dark=scale(CONCRETE,.62);
  for (const [t,flip] of [[.32,false],[.68,true]]) for (let s=0;s<far;s+=4) {
    const e=Math.min(far,s+4),A=on(t,s),B=on(t,e),g=p=>w.ground(p[0],p[2])-.3,f=[[A[0],g(A),A[2]],[B[0],g(B),B[2]],B,A];
    for (const p of s<clear?[2,3]:[]) f[p]=[f[p][0],f[p][1]+(Math.abs(f[p][1])>0?.9:0),f[p][2]];
    polygon(T,flip?f:f.slice().reverse(),dark,null,C);polygon(T,flip?f.slice().reverse():f,dark,null,C);
    const [ax,,az]=A,[bx,,bz]=B,l=Math.hypot(bx-ax,bz-az) || 1,nx=-(bz-az)/l*.15,nz=(bx-ax)/l*.15;
    sink.colliders.push({type:'prism',ring:up([[ax-nx,az-nz],[bx-nx,bz-nz],[bx+nx,bz+nz],[ax+nx,az+nz]]),y0:Math.min(g(A),g(B)),y1:Math.min(f[2][1],f[3][1]),kind:'building'});
  }
  const A=on(.32,clear),B=on(.68,clear),low=(w.ground(A[0],A[2])+w.ground(B[0],B[2]))/2+2.7;
  polygon(T,[[A[0],low,A[2]],[B[0],low,B[2]],[B[0],B[1]+.95,B[2]],[A[0],A[1]+.95,A[2]]],w.look.main,null,P);
}
/** A pipe rail between two places at its foot: the top one is seen from afar, posts and the lower ones from near by. */
function rails(w,A,B,h,kick=false) {
  const T=w.sink.buf('bldgTrim'),near=w.sink.near('bldgTrim',140),x=[FINISH.metal,near.fade],l=Math.hypot(B[0]-A[0],B[2]-A[2]),m=Math.max(1,Math.round(l/2.2)),up=(p,y)=>[p[0],p[1]+y,p[2]],at=t=>[lerp(A[0],B[0],t),lerp(A[1],B[1],t),lerp(A[2],B[2],t)];
  if (l<.4) return;
  beam(T,up(A,h),up(B,h),.035,ALU,M);
  for (const y of [.33,.66]) beam(near,up(A,h*y),up(B,h*y),.022,ALU,x);
  for (let i=0;i<=m;i++) {const p=at(i/m);beam(near,up(p,-.35),up(p,h),.03,ALU,x);}
  // The board along the edge of the front walk.
  if (kick) beam(T,up(A,-.12),up(B,-.12),.13,ALU,M);
}
/** The end of a bank: its side is closed; that of a small stand is a rail over the ends of its planks. */
function sideWall(w,s,end) {
  const r=s.rays.get(end),{sink}=w,T=sink.buf('bldgTrim'),upper=r.p[0].y-w.ground(...w.at(r.k,r.d0))>6;
  for (let i=1;i<5;i++) {
    if (w.light) {const [a,b]=[r.p[i-1],r.p[i]].map(p=>{const q=w.at(r.k,r.d0+p.s);return [q[0],p.y,q[1]];});rails(w,a,b,1.05,true);}
    const [a,b]=[r.p[i-1],r.p[i]],[A,B]=[a,b].map(p=>w.at(r.k,r.d0+p.s)),low=p=>upper?r.p[0].y-1.5:w.small?-1:-.4;
    const y=[[a,A],[b,B]].map(([p,q])=>upper?r.p[0].y-1.5:w.ground(...q)-.4);
    if (w.small) y.forEach((_,j)=>{y[j]=Math.max(y[j],[a,b][j].y-.45);});
    const f=[[A[0],y[0],A[1]],[B[0],y[1],B[1]],[B[0],b.y+.95,B[1]],[A[0],a.y+.95,A[1]]],tone=w.small?STEEL:w.skin.code===WALL.brick && !upper?w.skin.colour:CONCRETE,x=w.small?M:C;
    if (!w.light) {polygon(T,f,tone,null,x);polygon(T,f.slice().reverse(),tone,null,x);}
    const l=Math.hypot(B[0]-A[0],B[1]-A[1]) || 1,nx=-(B[1]-A[1])/l*.12,nz=(B[0]-A[0])/l*.12;
    sink.colliders.push({type:'prism',ring:up([[A[0]-nx,A[1]-nz],[B[0]-nx,B[1]-nz],[B[0]+nx,B[1]+nz],[A[0]+nx,A[1]+nz]]),y0:Math.min(...y),y1:Math.max(a.y,b.y)+.9,kind:'building'});
  }
}
/** Behind the last row: the rail, and below it the outer wall, or the frame of a small stand. */
function back(w,k,q) {
  const {sink}=w,{a,b}=q,T=sink.buf('bldgTrim'),da=a.d0+a.L,db=b.d0+b.L,ya=a.p[4].y,yb=b.p[4].y,over=w.over.has(k),e=span(w.at(k,da+.3),w.at(k+1,db+.3),false),g=Math.min(w.ground(...w.at(k,da+2)),w.ground(...w.at(k+1,db+2)));
  const ring=(t0,t1)=>up([w.spot(k,t0,lerp(da,db,t0)+.05),w.spot(k,t1,lerp(da,db,t1)+.05),w.spot(k,t1,lerp(da,db,t1)+.35),w.spot(k,t0,lerp(da,db,t0)+.35)]),H=Math.min(ya,yb)-g;
  for (const [t0,t1] of over?[[0,.3],[.7,1]]:[[0,1]]) {
    if (w.light) {
      const P=t=>{const [x,z]=w.spot(k,t,lerp(da,db,t)+.12);return [x,lerp(ya,yb,t),z];};
      // Mesh would hide the sky: only the rails, as high as a man where the drop is deep.
      rails(w,P(t0),P(t1),H>2.5?1.35:1.05,true);
    } else wallIn(w,k,da+.05,db+.05,ya-.2,yb-.2,ya+1.1,yb+1.1,w.small?STEEL:CONCRETE,w.small?M:C,true,t0,t1);
    if (!w.light && (H<3 || w.small)) wallIn(w,k,da+.3,db+.3,w.small?ya-.5:g-.5,w.small?yb-.5:g-.5,ya+1.1,yb+1.1,w.small?STEEL:w.skin.colour,w.small?M:C,false,t0,t1);
    sink.colliders.push({type:'prism',ring:ring(t0,t1),y0:Math.min(ya,yb)-.5,y1:Math.min(ya,yb)+1.1,kind:'building'});
  }
  if (over) gate(w,k,e,g,'over');
  if (w.small) {(w.light?frame:posts)(w,k,q,g);return;}
  if (H<3) return;
  const way=w.tunnel.has(k);
  outside(w,e,g,yb+1.1,ya+1.1);
  if (way) gate(w,k,e,g,'under');
  for (const [t0,t1] of way?[[0,.32],[.68,1]]:[[0,1]]) sink.colliders.push({type:'prism',ring:ring(t0,t1),y0:g-1,y1:Math.min(ya,yb)-.5,kind:'building'});
}
/** An outer wall: a concourse of open bays at the foot between piers, plain wall above, a strong line at the head. e.F(0..len), ya at 0, yb at len. */
function outside(w,e,g,ya,yb) {
  const {sink}=w,T=sink.buf('bldgTrim'),H=Math.min(ya,yb)-g,seed=w.seed&255,body={colour:w.skin.colour,code:w.skin.code};
  if (H<3.2) {panel(sink,e,0,e.len,g-.5,g-.5,yb,ya,body,{floor:g,seed});return;}
  const bays=Math.max(1,Math.round(e.len/6.2)),open=Math.min(H*.62,H>16?13:H>9?8.4:4.4),floors=Math.max(1,Math.round(open/4.4));
  grid(sink,e,0,e.len,g-.3,g+open,{floorH:(open+.3)/floors,bay:e.len/bays,style:10+(w.skin.code===WALL.brick?16:48),colour:w.skin.colour,seed});
  panel(sink,e,0,e.len,g+open,g+open,yb,ya,body,{floor:g,seed});
  for (let i=0;i<bays;i++) box(T,e.F,e.len*i/bays-.42,e.len*i/bays+.42,g-.5,Math.min(ya,yb)-.35,0,.75,mix(CONCRETE,w.skin.colour,.35),C,'bd');
  box(T,e.F,0,e.len,g+open-.3,g+open+.5,0,.55,CONCRETE,C,'blr');
  polygon(T,[e.F(0,ya-.4,.4),e.F(e.len,yb-.4,.4),e.F(e.len,yb+.05,.4),e.F(0,ya+.05,.4)],mix(CONCRETE,[.7,.69,.66],.5),null,C);
}
/** Posts and braces under a small stand with a roof. */
function posts(w,k,q,g) {
  const T=w.sink.buf('bldgTrim'),{a}=q;
  for (let s=a.L;s>1.5;s-=3) {
    const [x,z]=w.at(k,a.d0+s-.1),y=yOf(a,s-.1);
    if (y-g>.8) post(T,x,z,w.ground(x,z)-.3,y-.1,.07,.07,5,STEEL,M,false);
  }
  const near=w.sink.near('bldgTrim',130),A=w.at(k,a.d0+a.L-.1),B=w.at(k,a.d0+Math.max(1.6,a.L-3.1)),x=[FINISH.metal,near.fade];
  beam(near,[A[0],g+.2,A[1]],[B[0],yOf(a,Math.max(1.5,a.L-3.1))-.2,B[1]],.04,STEEL,x);beam(near,[A[0],yOf(a,a.L)-.4,A[1]],[B[0],g+.2,B[1]],.04,STEEL,x);
}
/** What carries a small stand, open on all sides: bents of steel posts under sloping beams, braces, and the planks seen from below. */
function frame(w,k,q,g) {
  const T=w.sink.buf('bldgTrim'),near=w.sink.near('bldgTrim',150),x=[FINISH.metal,near.fade],{a,b}=q,W=Math.hypot(...[0,1].map(i=>w.at(k,a.d0)[i]-w.at(k+1,b.d0)[i])),m=Math.max(1,Math.round(W/4.2)),last=q.i===q.s.list.length-1;
  const on=(t,s)=>{const [px,pz]=w.spot(k,t,lerp(a.d0,b.d0,t)+s);return [px,lerp(yOf(a,s),yOf(b,s),t),pz];},drop=(p,y)=>[p[0],p[1]-y,p[2]];
  for (let i=0;i<m+(last?1:0);i++) {
    const t=Math.min(.995,Math.max(.005,i/m)),L=lerp(a.L,b.L,t);
    beam(T,drop(on(t,.1),.3),drop(on(t,L*.5),.3),.085,STEEL,M);beam(T,drop(on(t,L*.5),.3),drop(on(t,L-.05),.3),.085,STEEL,M);
    let was=null;
    for (let s=L-.15;s>1.2;s-=2.9) {
      const p=on(t,s),y=w.ground(p[0],p[2]);
      if (p[1]-y<.8) break;
      post(T,p[0],p[2],y-.3,p[1]-.3,.065,.065,5,STEEL,M,false);
      if (was) {beam(near,[was.p[0],was.y+.25,was.p[2]],drop(p,.45),.03,STEEL,x);if (p[1]-y>2) beam(near,drop(was.p,.5),[p[0],y+.25,p[2]],.03,STEEL,x);}
      was={p,y};
    }
  }
  // Crossed braces along the back, one bay in every section.
  if (Math.min(a.p[4].y,b.p[4].y)-g>1.6) {const A=on(.02,a.L-.15),B=on(1/m-.02,lerp(a.L,b.L,1/m)-.15);beam(near,[A[0],g+.2,A[2]],drop(B,.5),.035,STEEL,x);beam(near,drop(A,.5),[B[0],g+.2,B[2]],.035,STEEL,x);}
  // Planks from below: a strip under every row, light and shade by turns.
  for (const [u,v] of [[0,.25],[.25,.5],[.5,.75],[.75,1]]) polygon(w.sink.buf('bldgRoof'),[[0,v],[1,v],[1,u],[0,u]].map(([t,s])=>drop(on(t,lerp(a.L,b.L,t)*s),.1)),scale(ALU,.62),(_,i)=>[i===1 || i===2?W:0,[v,v,u,u][i]*a.L],[ROOF.seats*256+128]);
}
/** The press box of a small ground: a box of sheet metal with one row of windows, on legs behind the middle of its home stand. */
function lookout(w) {
  const {sink,by,n,level}=w;
  if (!w.light || w.v.open || /rodeo|racing/.test(w.v.sport) || w.big<330) return;
  // Home is the larger stand; where the survey sees something small stand on the back rows, that is the box.
  const seen=w.rest.filter(s=>s.kind==='mass' && s.list.length<5 && s.list[0].y0<16),s=w.seats.map(s=>({s,a:s.list.reduce((t,q)=>t+q.d1-q.d0,0)})).sort((p,q)=>q.a-p.a)[0]?.s;
  if (!s) return;
  const deep=s.list.reduce((t,q)=>t+q.d1-q.d0,0)/s.list.length;
  if (s.list.length<2 || deep<5) return;
  const m=s.list.length/2,i=Math.min(s.list.length-1,Math.floor(m)),k=(s.from+i)%n,t=m-i,r=by[k].at(-1),L=lerp(r.a.L,r.b.L,t),d=lerp(r.a.d0,r.b.d0,t)+L,back=lerp(r.a.p[4].y,r.b.p[4].y,t);
  const [x,z]=w.spot(k,t,d+1.75),[ox,oz]=w.spot(k,t,d-8),l=Math.hypot(ox-x,oz-z) || 1,nx=(ox-x)/l,nz=(oz-z)/l,F=(s,y,o)=>[x+nz*s+nx*o,y,z-nx*s+nz*o],g=w.ground(x,z),near=seen.find(q=>(k-q.from+n+3)%n<q.list.length+6);
  const W=Math.max(3.6,Math.min(9,s.list.length*12.5*.11+(deep>12?2:0))),y=Math.max(back+1.15,g+2.9),h=Math.max(2.5,Math.min(5.4,near?level+near.list[0].y0-y:2.6)),T=sink.buf('bldgTrim'),floors=h>4.6?2:1,tone=w.seed&1?mix(w.look.main,[.6,.6,.58],.25):[.66,.66,.63],N=sink.near('bldgTrim',220),X=[FINISH.metal,N.fade];
  box(T,F,-W,W,y,y+h,-1.5,1.5,tone,M,'');box(T,F,-W-.35,W+.35,y+h,y+h+.16,-1.8,2.3,ALU,M,'');
  for (let j=0;j<floors;j++) {
    const a=y+j*h/floors+.95,b=y+(j+1)*h/floors-.4;
    polygon(T,[F(-W+.25,a,1.53),F(W-.25,a,1.53),F(W-.25,b,1.53),F(-W+.25,b,1.53)],GLASS,null,G);
    const c=Math.round(W*2/1.5);for (let i=1;i<c;i++) {const s=-W+.25+(W*2-.5)*i/c;box(N,F,s-.04,s+.04,a,b,1.53,1.59,ALU,X,'bud');}
    for (const s of [-1,1]) polygon(T,(s<0?[[-W-.03,-.9],[-W-.03,1.1]]:[[W+.03,1.1],[W+.03,-.9]]).flatMap(([q,o],i)=>i?[[q,o,b],[q,o,a]]:[[q,o,a],[q,o,b]]).sort((p,q)=>p[2]-q[2]).map((p,i,l)=>[l[0],l[1],l[3],l[2]][i]).map(([q,o,h])=>F(q,h,o)),GLASS,null,G);
  }
  for (const s of [-W+.3,...W>5?[0]:[],W-.3]) for (const o of [-1.3,1.2]) {const p=F(s,0,o);post(T,p[0],p[2],w.ground(p[0],p[2])-.3,y,.09,.09,6,STEEL,M,false);}
  // Stairs up behind it.
  const R=y-g,run=Math.min(R*1.25,14),S=(u,h,o)=>F(W-u,h,o);
  for (const o of [-1.75,-2.65]) {beam(T,S(0,y,o),S(run,g+.1,o),.09,STEEL,M);beam(N,S(0,y+1,o),S(run,g+1.1,o),.025,ALU,X);}
  const c=Math.round(R/.2);for (let i=0;i<c;i++) {const u=run*(i+.5)/c;box(N,(s,h,q)=>S(u+s,h,q),-.13,.13,y-R*(i+1)/c+.02,y-R*(i+1)/c+.07,-2.62,-1.78,ALU,X,'');}
  box(T,F,W-1.2,W,y-.12,y,-2.7,-1.5,ALU,M,'');
  sink.colliders.push({type:'prism',ring:up([F(-W,0,-1.5),F(W,0,-1.5),F(W,0,1.5),F(-W,0,1.5)]),y0:y,y1:y+h,kind:'building'});
}
/** A gate: brick piers, a flat roof and its letter. */
function gate(w,k,e,g,kind) {
  const {sink}=w,T=sink.buf('bldgTrim'),m=e.len/2,W=e.len*.2+.5,y=kind==='over'?Math.max(g,w.ground(...w.spot(k,.5,w.by[k].at(-1).a.d0+w.by[k].at(-1).a.L+3))):g,letter=String.fromCharCode(65+([...w.over,...w.tunnel].sort((a,b)=>a-b).indexOf(k)%26));
  for (const s of [-1,1]) {box(T,e.F,m+s*W-.6,m+s*W+.6,y-.5,y+4.4,.2,3.4,w.skin.colour,w.skin.code===WALL.brick?[FINISH.brick,0]:C,'d');sink.colliders.push({type:'prism',ring:up([e.F(m+s*W-.6,0,.2),e.F(m+s*W+.6,0,.2),e.F(m+s*W+.6,0,3.4),e.F(m+s*W-.6,0,3.4)]),y0:y-1,y1:y+4.4,kind:'building'});}
  box(T,e.F,m-W-1.2,m+W+1.2,y+3.5,y+5.1,.1,3.9,w.look.main,P);
  if (kind==='under') polygon(T,[e.F(m-W+.6,y-.3,.12),e.F(m+W-.6,y-.3,.12),e.F(m+W-.6,y+3.5,.12),e.F(m-W+.6,y+3.5,.12)],[.025,.025,.027],null,C);
  lettering(sink,e.F,m,y+3.95,.72,`GATE ${letter}`,[.86,.85,.82],W*2,3.94,.2);
}

const profile=(w,s,i)=>atRay(s,s.from+i,w.n);
/** A roof over the seats: sheeting with a deep edge, on rafters from a row of masts behind. */
function roof(w,s) {
  const {sink,level}=w,R=sink.buf('bldgRoof'),T=sink.buf('bldgTrim'),tone=w.look.roof(s),at=(i,q,d,y,h=0)=>{const [x,z]=w.at(s.from+i,d);return [x,level+y+h,z];};
  for (let i=0;i<=s.list.length;i++) {
    const p=profile(w,s,i),m=(p.d0+p.d1)/2,k=s.from+i;
    if (i<s.list.length) {
      const q=profile(w,s,i+1),n=(q.d0+q.d1)/2,W=i*12.5,uv=v=>(_,j)=>[W+(j===1 || j===2?12.5:0),v[j]];
      for (const [d0,y0,d1,y1,e0,z0,e1,z1] of [[p.d0,p.y0,m,p.ym,q.d0,q.y0,n,q.ym],[m,p.ym,p.d1,p.y1,n,q.ym,q.d1,q.y1]]) {
        polygon(R,[at(i,p,d0,y0),at(i+1,q,e0,z0),at(i+1,q,e1,z1),at(i,p,d1,y1)],tone,uv([d0,e0,e1,d1]),[ROOF.seam*256+(w.seed&255)]);
        polygon(T,[at(i,p,d1,y1,-.45),at(i+1,q,e1,z1,-.45),at(i+1,q,e0,z0,-.45),at(i,p,d0,y0,-.45)],[.5,.51,.51],null,M);
      }
      polygon(T,[at(i,p,p.d0,p.y0,-1),at(i+1,q,q.d0,q.y0,-1),at(i+1,q,q.d0,q.y0,.35),at(i,p,p.d0,p.y0,.35)],mix(tone,w.look.main,.35),null,M);
      polygon(T,[at(i+1,q,q.d1,q.y1,-1.2),at(i,p,p.d1,p.y1,-1.2),at(i,p,p.d1,p.y1,.35),at(i+1,q,q.d1,q.y1,.35)],STEEL,null,M);
      polygon(T,[at(i+1,q,q.d0+.2,q.y0,-1),at(i,p,p.d0+.2,p.y0,-1),at(i,p,p.d0+.2,p.y0,-.4),at(i+1,q,q.d0+.2,q.y0,-.4)],STEEL,null,M);
      // The wall behind the last row, up to the roof.
      const l=w.by[(k+w.n)%w.n].at(-1),lo=l?Math.min(l.a.p[4].y,l.b.p[4].y):level;
      if (level+Math.min(p.y1,q.y1)-lo>2) wallIn(w,k,p.d1-1.2,q.d1-1.2,lo-.5,lo-.5,level+p.y1-2.2,level+q.y1-2.2,mix(tone,[.55,.56,.57],.4),M,false);
      const [a,b,c,d]=[w.at(k,p.d0),w.at(k+1,q.d0),w.at(k+1,q.d1),w.at(k,p.d1)],y=level+(p.y0+p.y1+q.y0+q.y1)/4;
      sink.colliders.push({type:'prism',ring:up([a,b,c,d]),y0:y-.6,y1:y+.1,kind:'building'});
    } else if (s.loop) break;
    const foot=w.at(k,p.d1-.8),y=ground=>Math.max(w.ground(...foot)-.4,-1e4),x=(d,h)=>{const [X,Z]=w.at(k,d);return [X,level+h,Z];};
    beam(T,[foot[0],y(),foot[1]],x(p.d1-.8,p.y1-.5),.42,STEEL,M);
    beam(T,x(p.d1-.8,p.y1-1.1),x(m,p.ym-1.2),.24,STEEL,M);beam(T,x(m,p.ym-1.2),x(p.d0+.5,p.y0-.7),.2,STEEL,M);
    beam(T,x(p.d1-.8,p.y1-6),x(m,p.ym-1.3),.2,STEEL,M);
    // The ribs show on top as well, and break the sheet into bays.
    const rib=mix(tone,STEEL,.45);beam(T,x(p.d1-.1,p.y1+.12),x(m,p.ym+.12),.2,rib,M);beam(T,x(m,p.ym+.12),x(p.d0+.1,p.y0+.12),.2,rib,M);
  }
}
/** A square bar from a to c. */
function beam(b,a,c,r,colour,x) {
  const d=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],L=Math.hypot(...d);
  if (L<.4) return;
  const w=d.map(v=>v/L),side=Math.abs(w[1])>.95?[1,0,0]:[w[2],0,-w[0]],n=Math.hypot(...side),u=side.map(v=>v/n*r),v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]],K=[[1,1],[-1,1],[-1,-1],[1,-1]],P=(o,[m,k])=>[o[0]+u[0]*m+v[0]*k,o[1]+u[1]*m+v[1]*k,o[2]+u[2]*m+v[2]*k];
  K.forEach((k,i)=>{const e=K[(i+1)%4];polygon(b,[P(a,k),P(a,e),P(c,e),P(c,k)],colour,null,x);});
}
/** A round ramp: a slab that winds up between an outer rail and a ring of columns. */
function spiral(w,{x,z,r,y}) {
  const {sink,level}=w,T=sink.buf('bldgTrim'),g=w.ground(x,z),H=level+y-g,turns=Math.max(2,Math.round(H/4.3)),N=20,inner=r*.46,at=(i,q)=>{const a=i/N*Math.PI*2;return [x+Math.cos(a)*q,z+Math.sin(a)*q];},Y=i=>g+.1+(H-1)*Math.min(1,i/(turns*N)),tone=mix(CONCRETE,w.skin.colour,.3);
  for (let i=0;i<turns*N;i++) {
    const [a,b,c,d]=[at(i,inner),at(i,r),at(i+1,r),at(i+1,inner)],y0=Y(i),y1=Y(i+1),P=(q,h)=>[q[0],h,q[1]];
    polygon(T,[P(a,y0),P(d,y1),P(c,y1),P(b,y0)],tone,null,C);polygon(T,[P(b,y0-.35),P(c,y1-.35),P(d,y1-.35),P(a,y0-.35)],scale(tone,.75),null,C);
    polygon(T,[P(c,y1-.55),P(b,y0-.55),P(b,y0+1.1),P(c,y1+1.1)],tone,null,C);polygon(T,[P(b,y0),P(c,y1),P(c,y1+1.1),P(b,y0+1.1)],scale(tone,.85),null,C);
    polygon(T,[P(a,y0-.35),P(d,y1-.35),P(d,y1+1.1),P(a,y0+1.1)],scale(tone,.9),null,C);polygon(T,[P(d,y1),P(a,y0),P(a,y0+1.1),P(d,y1+1.1)],scale(tone,.85),null,C);
    sink.colliders.push({type:'prism',ring:up([a,b,c,d]),y0:(y0+y1)/2-.35,y1:(y0+y1)/2,kind:'step'});
    const o=at(i,r+.2),e=at(i+1,r+.2);
    if (i>1) sink.colliders.push({type:'prism',ring:up([b,o,e,c]),y0:y0-.4,y1:y1+1.1,kind:'building'});
  }
  for (let i=0;i<N;i+=2) {const [px,pz]=at(i,inner-.4);post(T,px,pz,g-.5,level+y+.4,.35,.35,6,tone,C);}
}
const under=(w,k,d)=>{let b=w.ground(...w.at(k,d));for (const q of w.by[(k%w.n+w.n)%w.n]) if (d>q.a.d0 && d<q.a.d0+q.a.L+.5) b=Math.max(b,yOf(q.a,d-q.a.d0));return b;};
/** A mass as a board, or null: thin and tall over the back rows with nothing right behind it, or slender and higher than wide. */
function screen(w,s) {
  const n=s.list.length,deep=s.list.reduce((t,q)=>t+q.d1-q.d0,0)/n,y=s.list[0].y0,m=s.list[n>>1],mid=(s.from+(n>>1))%w.n,last=w.by[mid].at(-1),foot=under(w,s.from,s.list[0].d0-3),rise=w.level+y-foot,k=s.from+n/2;
  if (n<3 && deep<16 && rise>Math.max(14,n*11) && y>w.most+6) return {k,d:m.d0+1,y0:foot+3,y1:w.level+y,W:n*11};
  if (deep>(n>2?6.5:3.4) || y<11 || n>5 || rise<5 || last && m.d0>last.a.d0+last.a.L+(n>2?16:7) || w.rest.some(o=>o!==s && o.kind==='mass' && o.list.some((q,i)=>(o.from+i)%w.n===mid && q.y0>y-6 && q.d0<m.d1+5 && q.d1>m.d1+1))) return null;
  // A board is two to four times as wide as high; below it stands its frame.
  const W=Math.min(48,n*11);
  return {k,d:m.d0,y0:Math.max(foot+1.5,w.level+y-W*.42),y1:w.level+y,W};
}
/** Suites, press boxes, whole buildings between the stands: level roofs, glass in rows toward the field. */
function mass(w,s) {
  const {sink,level}=w,y=s.list[0].y0,T=sink.buf('bldgTrim'),R=sink.buf('bldgRoof'),n=s.list.length,deep=s.list.reduce((t,q)=>t+q.d1-q.d0,0)/n,top=level+y;
  if (s.list.reduce((t,q)=>t+(q.d1-q.d0)*12,0)<26) return;
  // What stands before it: rows of seats, or another block.
  const rest=(k,d)=>Math.max(under(w,k,d),...w.rest.map(o=>{const r=o!==s && o.kind==='mass' && ((k-o.from)%w.n+w.n)%w.n<o.list.length?o.list[((k-o.from)%w.n+w.n)%w.n]:null;return r && d>r.d0-.7 && d<r.d1+.7?level+r.y0:-1e4;}));
  const mid=(s.from+(n>>1))%w.n,m=s.list[n>>1],last=w.by[mid].at(-1),as=screen(w,s);
  // Boards stand about as high as the highest of them; what is lower is a stair or a lift.
  w.high??=Math.max(...w.rest.map(o=>o.kind==='mass' && screen(w,o)?o.list[0].y0:0));
  if (as && y>w.high-10) {w.board=(w.board ?? []).concat(as);return;}
  // A thin strip far behind the seats is the edge of something the outline does not hold.
  if (deep<4.6 && last && m.d0>last.a.d0+last.a.L+5) return;
  const deck=w.look.deck(s);
  for (let i=0;i<n;i++) {
    const p=profile(w,s,i),q=profile(w,s,i+1),k=s.from+i,A=w.at(k,p.d0),B=w.at(k+1,q.d0),D=w.at(k+1,q.d1),E=w.at(k,p.d1);
    polygon(R,[A,B,D,E].map(([x,z])=>[x,top,z]),deck,o=>[o[0],o[2]],[ROOF.membrane*256+(w.seed&255)]);
    const ring=up([A,B,D,E]);
    if (area(ring)<1) continue;
    const front=Math.min(top,rest(k,p.d0-.6)),g=Math.min(w.ground(...D),w.ground(...E))-.4,f=span(A,B,true),b=span(E,D,false);
    sink.colliders.push({type:'prism',ring,y0:g,y1:top,kind:'building'});
    // Toward the field two or three rows of glass under the roof, a plain wall below them; toward the street, bays of windows.
    const y0=Math.min(front,w.ground(...A))-.4,m=Math.max(1,Math.min(3,Math.round((top-front)/3.7))),H=Math.min(top-front,m*4),foot=top-H;
    polygon(T,[f.F(0,y0),f.F(f.len,y0),f.F(f.len,top+.5),f.F(0,top+.5)],mix(CONCRETE,[.62,.61,.58],.5),null,C);
    const rows=(f,foot,H,m)=>{for (let j=0;j<m;j++) {
      const a=foot+H*j/m,h=H/m;
      polygon(T,[f.F(.25,a+.8,.05),f.F(f.len-.25,a+.8,.05),f.F(f.len-.25,a+h-.35,.05),f.F(.25,a+h-.35,.05)],GLASS,null,G);
      box(T,f.F,0,f.len,a-.15,a+.35,0,.7,[.64,.63,.6],C,'blr');
      for (let s=f.len/4;s<f.len-.4;s+=f.len/4) box(sink.near('bldgTrim',170),f.F,s-.06,s+.06,a+.8,a+h-.35,.03,.12,STEEL,[FINISH.metal,170],'bud');
    }};
    if (H>3 && y>5.5) rows(f,foot,H,m);
    outside(w,b,g,top+.5,top+.5);
    // A press box nobody surveyed has its rows of glass at the back too, over the concourse.
    if (s.house && top-g>18) {const up=Math.min(top-g-14,8);if (up>3) rows({len:b.len,F:(t,h,o=0)=>b.F(t,h,o+.45)},top-up,up,Math.round(up/3.7));}
    // Where a neighbour is shallower or missing, the side shows.
    for (const [K,r,other,out] of [[k,p,s.list[i-1] ?? (s.loop?s.list[n-1]:null),false],[k+1,q,s.list[i+1] ?? (s.loop?s.list[0]:null),true]]) if (!other) {
      const u=w.at(K,r.d0),v=w.at(K,r.d1),e=span(...(out?[u,v]:[v,u]),true);
      panel(sink,e,0,e.len,g,g,top+.5,top+.5,{colour:w.skin.colour,code:w.skin.code},{floor:g,seed:w.seed&255});
    }
  }
}
/** What the outlines hold beyond the reach of the sections, halls and offices built onto the bowl: blocks as high as the survey has them. */
function annexes(w,rim) {
  const {sink,v,level}=w,g=w.tile.lidar?.venues?.[v.id];
  if (w.big<4000) return;
  for (const b of v.stands) for (const q of cut({outer:b.outer,holes:b.holes ?? []},{outer:rim,holes:[]}).flatMap(q=>grow(q,-3)).flatMap(q=>grow(q,3))) {
    const [x0,z0,x1,z1]=boundsOf(q.outer),l=[],spots=[];
    if (Math.abs(area(q.outer))<350) continue;
    for (let z=z0+1;z<z1;z+=3) for (let x=x0+1;x<x1;x+=3) if (inside(x,z,q.outer)) {spots.push([x,z]);if (!g) continue;const i=Math.floor((x-g.x0)/g.step),j=Math.floor((z-g.z0)/g.step),y=i>=0 && j>=0 && i<g.cols && j<g.rows?g.top[j*g.cols+i]:NaN;if (y===y) l.push(y);}
    l.sort((a,b)=>a-b);
    const ring=area(q.outer)>0?q.outer:[...q.outer].reverse(),base=Math.min(...ring.map(p=>w.ground(...p)))-.4,top=l.length>20?l[l.length>>1]:base+11;
    // A forecourt inside the outline is no building.
    if (top<base+3.5) continue;
    const holes=q.holes ?? [],all=[ring,...holes],flat=all.flat(),starts=[];holes.reduce((n,h)=>{starts.push(n);return n+h.length;},ring.length);
    const t=earcut(flat.flat(),starts,2),R=sink.buf('bldgRoof'),tone=w.look.over(spots);
    for (let i=0;i<t.length;i+=3) {const f=[flat[t[i]],flat[t[i+1]],flat[t[i+2]]];if (area(f)>0) f.reverse();polygon(R,f.map(([x,z])=>[x,top,z]),tone,o=>[o[0],o[2]],[ROOF.membrane*256+(w.seed&255)]);}
    ring.forEach((a,i)=>{const e=span(a,ring[(i+1)%ring.length],false);if (e.len>.3) outside(w,e,base,top+.5,top+.5);});
    sink.colliders.push({type:'prism',ring,y0:base,y1:top,kind:'building'});
  }
}
/** Boards: where the survey has one, else over the lower end. What they say fits the game. */
function boards(w) {
  const {sink,c,n,level}=w,T=sink.buf('bldgTrim'),ball=/base|soft/.test(w.v.sport),list=(w.board ?? []).slice(0,3);
  if (!list.length && w.big>900) {
    const f=axis(w.v.field),ends=[1,-1].map(s=>{const p=f.at(s*(f.hu+2),0),q=c.locate(...p);return {k:q.k+q.t,h:Math.max(...w.by[q.k].map(o=>o.a.p[4].y-level),0),d:w.by[q.k].reduce((m,o)=>Math.max(m,o.a.d0+o.a.L),0)};}).sort((a,b)=>a.h-b.h);
    // In a ballpark the board stands behind the outfield: opposite the most seats.
    if (ball) {const score=Array.from({length:n},(_,k)=>w.by[k].reduce((t,o)=>t+o.a.L,0)),sum=k=>[-3,-2,-1,0,1,2,3].reduce((t,o)=>t+score[(k+o+n)%n],0);let best=0;for (let k=1;k<n;k++) if (sum(k)<sum(best)) best=k;ends[0]={k:best+.5,h:Math.max(...w.by[best].map(o=>o.a.p[4].y-level),0),d:w.by[best].reduce((m,o)=>Math.max(m,o.a.d0+o.a.L),0)};}
    const W=Math.max(9,Math.min(36,Math.sqrt(w.big)*.17));
    for (const e of ends.slice(0,w.big>26000 && !ball?2:1)) {const d=e.d+(e.d?1.5:14),y=e.h>2.5?level+e.h+2:w.ground(...along(c,Math.round(e.k),d))+Math.max(4,W*.24);list.push({k:e.k,d,y0:y,y1:y+W*.44,W});}
  }
  for (const {k,d,y0,y1,W} of list) {
    const i=Math.floor(k),[x,z]=w.spot(i,k-i,d),[ox,oz]=w.spot(i,k-i,d-10),l=Math.hypot(ox-x,oz-z) || 1,nx=(ox-x)/l,nz=(oz-z)/l,F=(s,y,o)=>[x+nz*s+nx*o,y,z-nx*s+nz*o],g=w.ground(x,z),h=y1-y0;
    for (let q=-.4;q<.45;q+=W>22?.2:.8) box(T,F,q*W-.35,q*W+.35,g-.4,y0+.3,-1.6,-.9,STEEL,M,'ud');
    // Dark only toward the seats. The street sees sheet metal and the frame that carries it.
    box(T,F,-W/2,W/2,y0,y1,-.5,.1,[.045,.05,.055],M,'b');
    polygon(T,[F(W/2,y0,-.5),F(-W/2,y0,-.5),F(-W/2,y1,-.5),F(W/2,y1,-.5)],SHEET,null,M);
    const cols=Math.max(2,Math.round(W/6)),rows=Math.max(1,Math.round(h/4.5));
    for (let i=0;i<=cols;i++) box(T,F,(i/cols-.5)*W-.14,(i/cols-.5)*W+.14,y0,y1,-1.5,-1.2,STEEL,M,'fud');
    for (let i=0;i<=rows;i++) box(T,F,-W/2,W/2,y0+h*i/rows-.12,y0+h*i/rows+.12,-1.5,-.5,STEEL,M,'flr');
    box(T,F,-W/2-.5,W/2+.5,y1,y1+h*.17,-1.3,.25,w.look.main,P,'d');
    for (const q of [-1,1]) box(T,F,q*(W/2+.25)-.3,q*(W/2+.25)+.3,y0-.4,y1,-1.2,.3,w.look.main,P,'');
    const X=sink.buf('bldgTrim','all',false),L=(q,a,W1,e,col,f=G)=>polygon(X,[F(q-W1/2,a,.13),F(q+W1/2,a,.13),F(q+W1/2,a+e,.13),F(q-W1/2,a+e,.13)],col,null,f);
    const tall=h>W*1.2,B=tall?.86:.6;L(0,y0+h*.16,W*B,h*.76,[.05,.13,.2],P);L(0,y0+h*.16,W*B,h*.2,mix(w.look.main,[.05,.13,.2],.3),P);
    const put=(text,q,a,s,col,wide)=>lettering(sink,F,q,a,s,text,col,wide,.16,.1),white=[.86,.85,.81],amber=[.95,.62,.12];
    put((w.v.name || (ball?'HOME OF THE NINE':'WELCOME')).toUpperCase(),0,y1+h*.035,h*.1,white,W*.92);
    if (!tall) for (const [q,who,n] of [[-.4,ball?'VISITOR':'HOME',ball?'2':'21'],[.4,ball?'HOME':'GUEST',ball?'5':'14']]) {put(who,q*W,y0+h*.74,h*.09,white,W*.17);put(n,q*W,y0+h*.36,h*.28,amber,W*.17);}
    if (!tall && ball) put('1 2 3 4 5 6 7 8 9   R H E',0,y0+h*.04,h*.08,white,W*.56); else if (!tall) put('12:00',0,y0+h*.03,h*.1,amber,W*.3);
    sink.colliders.push({type:'prism',ring:up([F(-W/2,0,.1),F(W/2,0,.1),F(W/2,0,-1.4),F(-W/2,0,-1.4)]),y0,y1,kind:'building'});
  }
}
export function axis(field) {
  let ux=1,uz=0,most=0,[cx,cz]=[0,0];
  field.forEach((a,i)=>{const b=field[(i+1)%field.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);cx+=a[0]/field.length;cz+=a[1]/field.length;if (l>most) {most=l;ux=(b[0]-a[0])/l;uz=(b[1]-a[1])/l;}});
  const u=field.map(q=>(q[0]-cx)*ux+(q[1]-cz)*uz),v=field.map(q=>(q[1]-cz)*ux-(q[0]-cx)*uz),mu=(Math.max(...u)+Math.min(...u))/2,mv=(Math.max(...v)+Math.min(...v))/2;
  return {hu:Math.max(...u)-mu,hv:Math.max(...v)-mv,ux,uz,at:(a,b)=>[cx+ux*(a+mu)-uz*(b+mv),cz+uz*(a+mu)+ux*(b+mv)]};
}
/** Lamps: masts at the corners of a small ground, banks of lamps on the rim or under the roof's edge of a large one. */
function masts(w) {
  const {sink,c,n,level}=w,T=sink.buf('bldgTrim'),roofs=w.rest.filter(s=>s.kind==='roof'),count=w.big>16000?8:w.big>5000?6:4,near=sink.near('bldgTrim',420);
  if (roofs.reduce((t,s)=>t+s.list.length,0)>n*.4) return;
  const f=axis(w.v.field),spots=count===4?[[-.62,-1],[.62,-1],[-.62,1],[.62,1]]:count===6?[[-.8,-1],[0,-1],[.8,-1],[-.8,1],[0,1],[.8,1]]:[[-.9,-1],[-.32,-1],[.32,-1],[.9,-1],[-.9,1],[-.32,1],[.32,1],[.9,1]];
  for (const [u,v] of spots) {
    // Beside a race track only the stand's own side is ours to light.
    if (w.v.open && !w.by[c.locate(...f.at(u*f.hu,v*(f.hv+1)))?.k ?? 0]?.length) continue;
    const q=c.locate(...f.at(u*f.hu,v*(f.hv+1)));
    if (!q) continue;
    const l=w.by[q.k],top=l.length?Math.max(...l.map(o=>o.a.p[4].y)):0,edge=Math.max(w.read.ends[q.k] ?? 0,l.reduce((m,o)=>Math.max(m,o.a.d0+o.a.L),0)),d=l.length?edge+1.6:9,[x,z]=w.spot(q.k,q.t,d),g=w.ground(x,z),high=Math.max(g+(w.small?21:30),top+(w.small?9:13)),[ox,oz]=w.spot(q.k,q.t,-20),m=Math.hypot(ox-x,oz-z),nx=(ox-x)/m,nz=(oz-z)/m,F=(s,y,o)=>[x+nz*s+nx*o,y,z-nx*s+nz*o],k=w.small?.8:1.25,W=3*k;
    post(T,x,z,g-.4,high,.4*k,.22*k,9,[.5,.51,.52],M,false);
    for (let r=0;r<(w.small?2:4);r++) {
      const y=high-.5-r*.95*k;
      box(T,F,-W,W,y-.07,y+.07,.12,.3,[.32,.33,.34],M,'b');
      polygon(T,[F(-W,y+.1,.5),F(W,y+.1,.5),F(W,y+.62*k,.44),F(-W,y+.62*k,.44)],[.74,.74,.7],null,G);
      polygon(T,[F(W,y+.1,.3),F(-W,y+.1,.3),F(-W,y+.62*k,.3),F(W,y+.62*k,.3)],[.2,.2,.21],null,M);
      for (let i=0;i<7;i++) {const s=(i-3)*W/3.4;box(near,F,s-.34*k,s+.34*k,y+.04,y+.72*k,.3,.6,[.2,.2,.21],[FINISH.metal,near.fade],'bf');}
    }
    sink.colliders.push({type:'cylinder',x,z,r:.5*k,y0:g-.4,y1:high,kind:'post'});
  }
}
