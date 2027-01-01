// Campus buildings that are not cut into flat masses: halls under a measured pitched roof, ranges of greenhouses, bell towers.
import {ringEdges,courtyards} from './flat.js';
import {polygon,box,post} from './mesh.js';
import {gradeAlong} from './site.js';
import {hallFloor,mainFront,plinth} from './retail.js';
import {emitPitch,measuredPitch} from './massroof.js';
import {entranceSteps} from './civic.js';
import {decompose} from './wings.js';
import {campusDoor,campusSideDoor,campusWall,drawCampusWall,stockOf,wallFrom,glassEnd,shifted,streetWall} from './campus-kit.js';
import {FINISH,WALL,mix,rgb,scale} from './style.js';
import {rng} from '../../core/rng.js';
import {WALLS} from './palette.js';
import {segmentDistance} from './poly.js';
import {pane,OPEN} from './openings.js';
import {heightAt,ridgeLine,solid,within} from './roof.js';

/** Walls of a hall under a pitched roof, or null where the survey gives it none. The same for both shells. */
const laid=new WeakMap();
export function pitchedCampus(p,tile) {
  if (!laid.has(p)) laid.set(p,layPitched(p,tile));
  return laid.get(p);
}
function layPitched(p,tile) {
  const g=gradeAlong(tile,p.reg.ring),whole=ringEdges(p.reg.ring,p),floor=hallFloor(p,tile,whole,g),pitch=measuredPitch(p,floor);
  if (!pitch) return null;
  const dormers=attic(p,pitch);
  pitch.solids.push(...dormers.map(d=>d.solid));
  // Roofs of one hall can start at different heights: a wall goes up to the eave over it, not to the lowest of them, and one that a lower wing shares is laid in pieces.
  const roofs=pitch.solids.filter(s=>s.walls && !s.decor),eaveAt=(e,s)=>{const [u,v]=p.reg.frame.local(...e.at(s,-.3));return Math.max(pitch.eave,...roofs.filter(s=>within(s,u,v)).map(s=>s.eave));};
  const edges=whole.flatMap(e=>pieces(e,s=>eaveAt(e,s))),find=(i,s)=>edges.find(e=>e.i===i && s<=e.from+e.len+.01);
  const way=p.campus.way,main=mainFront(whole),front=way && whole[way.i]?find(way.i,way.s):main && edges.filter(e=>e.i===main.i).reduce((a,e)=>e.len>a.len?e:a),at=front && (way?way.s-front.from:front.len/2),look={...p.campus,pitched:true};
  const tops=new Map(edges.map(e=>[e,Math.min(...[.08,.3,.5,.7,.92].map(k=>eaveAt(e,e.len*k)))])),top=e=>tops.get(e)>pitch.eave+.5?tops.get(e):pitch.eave,body=Math.max(...edges.filter(e=>e.len>6).map(top),pitch.eave);
  const under=new Set();
  for (const {c,near,s,solid:d} of dormers) {const n=s<2?near:-near,q=p.reg.frame.world(...(s%2?[c,n]:[n,c])),far=e=>segmentDistance(...q,e.a,e.b),e=edges.reduce((a,e)=>far(e)<far(a)?e:a);d.foot=top(e);under.add(e.i);}
  // A long front with no window or gable in its roof has a middle that stands forward under a gable: with them one in eight of such halls, and 21 of 57 have one on photographs.
  // None where the roof already ends in a gable of its own over the middle of that front.
  const own=()=>{const [u,v]=p.reg.frame.local(...front.at(front.len/2,-.6));return Math.max(0,...roofs.filter(s=>within(s,u,v)).map(s=>heightAt(s,u,v)))>top(front)+1.2;};
  const middle=front && !under.has(front.i) && !own()?Math.max(.2,pitch.solids[0].slope):0;
  return {g,edges,find,floor,pitch,dormers,front,at,look,top,face:(e,o)=>top(e)>pitch.eave?shifted(e,o):e,span:e=>campusWall(look,{len:e.len,y0:0,y1:top(e),body,role:e.role,ground:true,crown:true,pitched:true,main:e===front,open:streetWall(p,e),door:e===front && e.len>4?at:null,long:p.f.len,middle:e===front?middle:0,bay:e===front && p.campus.bay?.i===e.i && p.campus.bay.deep,glassAt:glassEnd(look,e,0,e.len)})};
}
/** A wall in pieces where the eaves over it step by more than half a storey: rise(s) is their height at s. A short dip or a short peak starts no piece of its own. */
export function pieces(e,rise) {
  const n=Math.ceil(e.len),cuts=[[0,rise(.5*e.len/n)]];
  if (e.len>7) for (let i=1;i<n;i++) {
    const y=rise((i+.5)*e.len/n),s=i*e.len/n,like=()=>Math.abs(y-cuts.at(-1)[1])<1.7;
    if (like()) continue;
    if (s-cuts.at(-1)[0]<1.4) {if (cuts.length<2) {cuts[0][1]=y;continue;}cuts.pop();if (like()) continue;}
    if (e.len-s>1.4) cuts.push([s,y]);
  }
  return cuts.map(([a],i)=>{const b=cuts[i+1]?.[0] ?? e.len;return {...e,from:a,len:b-a,a:e.at(b),b:e.at(a),F:(s,y,o)=>e.F(s+a,y,o),at:(s,o)=>e.at(s+a,o)};});
}
export function buildPitchedCampus(sink,p,tile) {
  const m=pitchedCampus(p,tile);
  if (!m) return false;
  const {g,edges,floor,pitch,front,at,look}=m,{code,colour}=p.finish,top=floor+pitch.eave,seed=p.seed;
  emitPitch(sink,p,floor,pitch,{style:p.style,code,colour,seed});
  if (pitch.partial) courtyards(sink,p.b.holes,{y0:g.lo-.4,floor,top,code,colour,seed,facade:{floorH:pitch.eave/look.floors,bay:look.win.bay,style:look.win.style+16}});
  for (const e of edges) {
    plinth(sink,e,tile,g.lo-.6,floor,code,colour,seed,top);
    drawCampusWall(sink,m.face(e,.03),0,floor,m.span(e),seed);
  }
  const v=front?.len>4 && m.span(front).forward;
  if (front?.len>4) campusDoor(sink,front,{s:at,main:true},{p,arch:v?.arch,o:v?.o ?? 0,floor,tile,look,top:m.top(front),steps:(q,s,half,y)=>entranceSteps(sink,q,s,half,y,tile)});
  for (const {i,s,grand} of p.campus.way?.more ?? []) {
    const e=m.find(i,s),q=s-e?.from;
    if (e?.len>5 && !(e===front && Math.abs(q-at)<8)) (grand?campusDoor:campusSideDoor)(sink,e,grand?{s:q}:q,{p,floor,tile,look,top:pitch.eave,steps:(f,s,half,y)=>entranceSteps(sink,f,s,half,y,tile)});
  }
  drawDormers(sink,p,floor,m.dormers);
  roofTops(sink,p,floor,pitch);
  sink.colliders.push({type:'prism',ring:p.reg.ring.map(q=>q.slice()),y0:g.lo-1,y1:top,kind:'building'});
  return true;
}
/** The windows of those small gables. */
export function drawDormers(sink,p,floor,dormers) {
  const look=p.campus,{seed}=p;
  for (const {c,near,s,eave,w,gable} of dormers) {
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
}

/**
 * Attic windows of the years before the war: a row of small gables, hipped where the roof is, over both long walls of a steep roof. The survey is
 * too thin to show them; six in ten such halls have them.
 */
export function attic(p,pitch) {
  const main=pitch.solids[0],{age,use}=p.campus,out=[];
  if (age!=='old' || !/^(class|hall|main|lab|library|union)$/.test(use) || pitch.partial || main.rot || main.type!=='gable' || main.slope<.4) return out;
  const long=main.axis==='u'?0:1,[lo,hi]=[main.span[long],main.span[long+2]],deep=(main.span[3-long]-main.span[1-long])/2,w=1.9,set=.9,eave=main.eave+main.slope*set+1.45,slope=main.hipped?.55:.85;
  const sides=long?[0,2]:[1,3],ridge=main.eave+main.slope*deep,put=(s,c,w,set,eave,slope,hip,front,extra)=>{
    const edge=s===0?main.span[2]:s===1?main.span[3]:s===2?-main.span[0]:-main.span[1],near=edge-set,mid=edge-deep,o=s<2?[mid,near]:[-near,-mid],over=[.2,.2,.2,.2];
    over[(s+2)%4]=0;over[s]=front;
    if (p.campus.tower) {const [u,v]=p.reg.frame.local(p.campus.tower.x,p.campus.tower.z);if (Math.abs((long?v:u)-c)<p.campus.tower.w/2+w/2+.65) return;}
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
 * Chimneys of brick through the ridge, one to four by its length: every old hall was heated by fires or a boiler of its own. Three in five of those with a steep roof
 * still have them in the Northeast, one in four elsewhere (20 of 57 with a photograph; 2 of 39 flat ones). [u, v, half along u, half along v, foot, top] over the floor.
 */
export function chimneys(p,pitch) {
  const m=pitch.solids[0],{age,use,tower}=p.campus,out=[],{lat=40,lon=-90}=p.f.region ?? {};
  if (age!=='old' || !/^(class|hall|main|lab|library|union|museum)$/.test(use) || m.type!=='gable' || m.slope<.3 || rng((p.f.seed^0x2b47)>>>0)()>=(lat>39 && lon>-80.5?.6:.26)) return out;
  const a=m.axis==='u'?0:1,long=m.span[a+2]-m.span[a],deep=(m.span[3-a]-m.span[1-a])/2,over=ridgeLine(m),roofs=pitch.solids.filter(s=>s.walls && !s.decor);
  if (long<11 || deep<3.5) return out;
  // At the ends of the ridge: just inside the gables, or where the hips meet.
  const reach=Math.max(0,long/2-(m.hipped?deep+.4:1.1)),n=reach<3?1:long>46?4:2,w=.42,l=long>24?.85:.62;
  for (let i=0;i<n;i++) {
    const s=(m.span[a]+m.span[a+2])/2+(n>1?reach*(2*i/(n-1)-1):reach*.6),q=a?[over,s]:[s,over],u=q[0]*m.cos-q[1]*m.sin,v=q[0]*m.sin+q[1]*m.cos;
    if (tower) {const [x,y]=p.reg.frame.local(tower.x,tower.z);if (Math.hypot(u-x,v-y)<tower.w/2+1.2) continue;}
    // Out of the roof as it is there, not where the figures of the main one put its ridge.
    const top=Math.max(...roofs.filter(r=>within(r,u,v)).map(r=>heightAt(r,u,v)));
    if (top>m.eave+1) out.push([u,v,a?l:w,a?w:l,top-1.2,top+1.5]);
  }
  return out;
}
/** Chimneys and the tower: what stands over a pitched roof. clear(x, z, foot): whether no taller part of the hall is there. */
export function roofTops(sink,p,floor,pitch,frame=p.reg.frame,clear=null) {
  roofTower(sink,p,floor,pitch.eave);
  const T=sink.buf('bldgTrim'),wall=p.finish,brick=wall.code===WALL.brick,own=brick?scale(wall.colour,.92):BRICK,X=k=>[k,0];
  for (const [u,v,hu,hv,lo,hi] of chimneys(p,pitch)) {
    if (clear && !clear(...frame.world(u,v),lo)) continue;
    const B=(e,y0,y1,colour,k,skip)=>box(T,(a,y,b)=>{const [x,z]=frame.world(u+a,v+b);return [x,floor+y,z];},-hu-e,hu+e,y0,y1,-hv-e,hv+e,colour,X(k),skip);
    B(0,lo,hi,own,FINISH.brick,'ud');
    // Courses that step out, a cap of stone, and the dark of the flues.
    B(.07,hi-.42,hi-.12,own,FINISH.brick,'');B(.12,hi-.12,hi+.04,p.campus.stone,FINISH.concrete,'');B(-.16,hi+.04,hi+.07,SOOT,FINISH.concrete,'d');
  }
}
/** The tower a survey found over a pitched roof: brick up to an open belfry, a steep roof like the one below. */
export function roofTower(sink,p,floor,eave,far=null) {
  const t=p.campus.tower;
  if (!t) return;
  const T=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),h=t.w/2,top=p.obs.ground+t.top,rise=t.corner?h*.9:Math.min(h*1.7,(top-floor-eave)*.45),cap=t.corner?top:top-rise,peak=cap+rise,wall=p.finish,c=far?far(wall.code,wall.colour):wall.colour,x=k=>far?[0,0,0,0]:[k,0],[u,v]=p.reg.frame.local(t.x,t.z);
  const F=(s,y,o)=>{const [a,b]=p.reg.frame.world(u+s,v+o);return [a,y,b];},B=(a,lo,hi,colour,finish,skip='')=>box(T,F,-a,a,lo,hi,-a,a,colour,x(finish),skip),stone=p.campus.stone;
  B(h,t.corner?floor-.5:floor+Math.min(eave-1,2),cap,c,wall.code===WALL.brick?FINISH.brick:FINISH.concrete,'ud');
  if (!far) {
    B(h+.12,cap-.28,cap+.02,stone,FINISH.concrete);
    if (t.corner) {
      // A tall sash a floor on its free sides, three under the eaves, a string course between.
      const n=Math.max(2,Math.round((cap-floor-2.6)/3.9)),H=(cap-floor-2.9)/n;
      B(h+.08,cap-3.2,cap-2.95,stone,FINISH.concrete);B(h+.1,floor-.5,floor+.55,stone,FINISH.concrete,'d');
      for (let k=0;k<4;k++) {
        const q=k*Math.PI/2,co=Math.round(Math.cos(q)),si=Math.round(Math.sin(q)),G=(s,y,o)=>F(s*co+(h+o)*si,y,(h+o)*co-s*si);
        for (const s of [-1,0,1]) pane(sink,G,s*h*.5,cap-2.6,h*.32,1.75,OPEN.arched ?? OPEN.punched,p.style.trim ?? [.86,.84,.78],p.seed+k,.12);
        if (si*t.corner[0]+co*t.corner[1]>0) for (let i=0;i<n;i++) pane(sink,G,0,floor+H*i+1.1,h*.62,Math.min(2.2,H-1.7),OPEN.punched,p.style.trim ?? [.86,.84,.78],p.seed+i,.12);
      }
    } else if (cap-floor-eave>4) for (let k=0;k<4;k++) {
      const q=k*Math.PI/2,co=Math.cos(q),si=Math.sin(q),G=(s,y,o)=>F(s*co+(h+o)*si,y,(h+o)*co-s*si);
      for (const s of [-1,1]) pane(sink,G,s*h*.36,cap-3.1,h*.5,2.3,OPEN.louver,[.12,.11,.1],p.seed,.2);
    }
  }
  const e=h+.35,q=[[-e,-e],[e,-e],[e,e],[-e,e]].map(([a,b])=>F(a,cap,b)),apex=F(0,peak,0),r=far?far(wall.code,p.style.roof):p.style.roof;
  for (let i=0;i<4;i++) polygon(T,[q[(i+1)%4],q[i],apex],r,null,far?[0,0,0,2]:[FINISH.concrete,0]);
}

const BRICK=rgb('#7d4a3b'),SOOT=[.05,.05,.05],PANE=rgb('#c3d0d0'),FRAME=rgb('#dfe2de'),KERB=rgb('#a9a69d');
/** Greenhouses stand gutter to gutter: gables of glass seven or eight metres wide over the length of the house. */
export function buildGlasshouse(sink,p,tile,far=null) {
  const dec=p.reg.orthogonal?decompose(p.reg.local):null;
  if (!dec || dec.coverage<.85) return false;
  const g=gradeAlong(tile,p.reg.ring),floor=g.hi+.04,eave=p.f.area<120?2.2:Math.max(2.5,Math.min(4.2,(p.obs?.good?p.obs.eave:3)-.2)),T=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),glass=far?[0,0,0,2]:[FINISH.glass,0],bar=far?[0,0,0,0]:[FINISH.metal,0];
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
      if (far) continue;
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
      if (!far) for (let j=0,N=Math.max(2,Math.round(L/1.6));j<=N;j++) box(T,F,Math.max(0,L*j/N-.035),Math.min(L,L*j/N+.035),.7,eave,0,.05,FRAME,bar,'bud');
    }
    for (const [F,len] of [[(s,y,o)=>at(L-s,y,-o),L],[(s,y,o)=>at(s,y,W+o),L],[(s,y,o)=>at(-o,y,s),W],[(s,y,o)=>at(L+o,y,W-s),W]]) box(T,F,0,len,g.lo-floor-.4,.72,-.02,.06,KERB,far?[0,0,0,0]:[FINISH.concrete,0],'bd');
    if (!far) {const F=(s,y,o)=>at(-o,y,s);pane(sink,F,k*(Math.floor(n/2)+.5),.04,1.8,2.15,OPEN.doorLite,FRAME,p.seed,.05);}
  }
  sink.colliders.push({type:'prism',ring:p.reg.ring.map(q=>q.slice()),y0:g.lo-1,y1:floor+eave+1,kind:'building'});
  return true;
}

/** A campus's bell tower: a tall shaft, an open belfry between corner piers, a pyramid or a flat crown. */
export function buildBellTower(sink,p,tile,far=null) {
  const g=gradeAlong(tile,p.reg.ring),[u0,v0,u1,v1]=p.reg.box,cu=(u0+u1)/2,cv=(v0+v1)/2,foot=Math.min(u1-u0,v1-v0),half=Math.min(foot/2,4.4)*(foot>9?.8:.92);
  const seen=p.obs?.ridge ?? 0,H=Math.max(14,Math.min(62,p.b.height>10?p.b.height:seen>12?seen:half*2*6.2)),floor=g.hi+.05,stock=stockOf(p),wall=wallFrom(stock.kind>1 && p.seed%3?0:stock.kind,stock.shade);
  const T=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),stone=mix(WALLS.ashlar[1],[.7,.67,.6],.3),X=c=>far?[0,0,0,0]:[c,0],body=far?far(wall.code,wall.colour):wall.colour,shaft=X(wall.code===WALL.brick?FINISH.brick:FINISH.concrete);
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
  if (!end) sides(4,(slim+.25)*Q,0,top+.6,H,[rgb('#8a5844'),rgb('#7aa08c'),rgb('#4f4b47')][p.seed%3],far?[0,0,0,2]:[FINISH.metal,0]);
  else if (end===1) {
    const h=crown-.6,y=top+.6,r=slim*.86;
    sides(8,r*.72,r*.72,y,y+h*.55,[.06,.06,.065],X(FINISH.dark));
    if (!far) for (let i=0;i<8;i++) {const t=(i+.5)/8*Math.PI*2,q=F(Math.sin(t)*r*.82,y,Math.cos(t)*r*.82);post(T,q[0],q[2],q[1],q[1]+h*.55,.24,.2,6,stone,S,false);}
    sides(8,r*1.02,r*1.02,y+h*.55,y+h*.64,stone,S);
    sides(8,r*.94,r*.6,y+h*.64,y+h*.84,scale(stone,.94),S);sides(8,r*.6,0,y+h*.84,y+h,scale(stone,.94),S);
  } else for (const a of [-1,1]) for (const b of [-1,1]) box(T,F,a*slim*.86-.32,a*slim*.86+.32,top+.6,H,b*slim*.86-.32,b*slim*.86+.32,stone,S,'d');
  if (!far) {
    // Slits of light up the shaft, a door in a stone frame at its foot.
    const wallAt=y=>half+(slim-half)*(y-base)/(bell-base)+.02;
    for (let y=base+3;y<bell-3;y+=Math.max(5.2,H*.13)) for (const o of [-1,1]) for (const turn of [0,1]) pane(sink,(s,h,d)=>turn?F((wallAt(y)+d)*o,h,-s*o):F(s*o,h,(wallAt(y)+d)*o),0,y,.55,1.8,OPEN.punched,[.1,.1,.1],p.seed,.12);
    const k=half+.6;
    for (const s of [-1,1]) box(T,(u,h,d)=>F(u,h,k-.2+d),s*.95-.28,s*.95+.28,0,3.1,0,.4,scale(stone,1.05),S,'d');
    box(T,(u,h,d)=>F(u,h,k-.2+d),-1.4,1.4,3.1,3.7,0,.5,scale(stone,1.05),S,'');
    pane(sink,(s,h,d)=>F(s,h,k+d),0,.05,1.35,2.6,OPEN.service,[.12,.1,.08],p.seed,.06);
  }
  const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>p.reg.frame.world(cu+a*half,cv+b*half));
  sink.colliders.push({type:'prism',ring,y0:g.lo-1,y1:floor+top,kind:'building'});
}
