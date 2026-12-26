// A formal entrance belongs to one exposed span. Use the same axis for the
// public walk, stair, centre doors, upper windows and the distant silhouette.
import {inside,segmentDistance} from './poly.js';
import {exposedWalls,raise,settleParts} from './parts-walls.js';
import {box,polygon} from './mesh.js';
import {column,panel,STONE} from './parts-emit.js';
import {pane,OPEN} from './openings.js';
import {FINISH,scale} from './style.js';
import {groundAt} from './site.js';

function pathScore(e,s,paths) {
  let best=0;
  for (const p of paths) {
    if (p.bridge || p.indoor || p.crosswalk || p.cls==='cycleway') continue;
    const points=p.points ?? [];
    for (let i=1;i<points.length;i++) {
      const [x,z]=points[i-1],[a,b]=points[i],dx=a-x,dz=b-z,len=Math.hypot(dx,dz);
      if (len<2 || Math.abs(dx*e.nx+dz*e.nz)<len*.84) continue;
      const d=segmentDistance(...e.at(s,7),points[i-1],points[i]);
      if (d<8) best=Math.max(best,(8-d)*.65);
    }
  }
  return best;
}

export function formalApproach(p,solids,body,tile) {
  if (body<10 || p.b.area<450 || p.b.passages?.length || solids.some(s=>s.steps || s.column)) return null;
  const dome=solids.filter(s=>s.shape==='dome' && s.round && s.round.r>4 && s.y1>body+3).sort((a,b)=>b.y1-a.y1)[0];
  if (!dome) return null;
  const {x,z,r}=dome.round,list=settleParts(raise(solids)),vectors=tile.vectors ?? {};
  let best=null;
  for (const w of exposedWalls(list)) {
    const e=w.edge,solid=list[w.solid];
    if (w.hole || e.len<10 || solid.y1<body*.76 || solid.round || solid.top.kind!=='flat') continue;
    const s=(x-e.b[0])*e.rx+(z-e.b[1])*e.rz,back=(e.b[0]-x)*e.nx+(e.b[1]-z)*e.nz;
    if (back<r*.7 || back>r*4.5 || Math.abs(s-e.len*.5)>e.len*.13) continue;
    const span=w.spans.find(q=>q.ground && q.s0<s-5 && q.s1>s+5 && Math.min(q.t0,q.t1)>9);
    if (!span) continue;
    const half=Math.min(15,r*1.2,s-span.s0-.35,span.s1-s-.35);
    if (half<4.8) continue;
    const [du,dv]=p.reg.frame.localDir(e.nx,e.nz),front=[du,dv,-du,-dv][p.front]>.85;
    const flanks=[-1,1].map(k=>[1.5,3,5].some(d=>inside(...e.at(s+k*(e.len*.5+2),d),solid.ring)));
    const recess=flanks.every(Boolean),path=pathScore(e,s,vectors.paths ?? []);
    if (!recess && path<1.5) continue;
    const rise=Math.min(3.9,body*.16),landing=Math.min(4.7,half*.48),reach=landing+rise*2.2;
    const [dx,dz]=e.at(s,reach);
    const nearby=q=>!q.box || q.box[0]<dx+35 && q.box[2]>dx-35 && q.box[1]<dz+35 && q.box[3]>dz-35;
    const neighbours=(vectors.nearBuildings ?? vectors.buildings ?? []).filter(q=>q.id!==p.id && q.outer && nearby(q));
    const roads=(vectors.roads ?? []).filter(q=>!q.bridge && !q.tunnel && nearby(q));
    const blocked=(v,o)=>{
      const [a,b]=e.at(v,o);
      if (list.some(q=>q.y0<4 && inside(a,b,q.ring) && !q.holes.some(h=>inside(a,b,h)))) return true;
      if (neighbours.some(q=>inside(a,b,q.outer))) return true;
      if (vectors.water?.some(q=>q.outer && inside(a,b,q.outer) && !q.holes?.some(h=>inside(a,b,h)))) return true;
      return roads.some(q=>q.points?.some((pt,i)=>i && segmentDistance(a,b,q.points[i-1],pt)<(q.half ?? 3)+.5));
    };
    let clear=true;
    for (let j=0;j<=6 && clear;j++) for (let i=-3;i<=3;i++) if (blocked(s+i*half/3,.5+(reach-.5)*j/6)) {clear=false;break;}
    if (!clear) continue;
    const score=path+(recess?6:0)+(front?1:0)-back/(r*2);
    if (!best || score>best.score) best={score,solid:w.solid,edge:e.i,s,half,rise,landing,reach,
      bays:half>8?5:3,door:{x:dx,z:dz,dirX:e.nx,dirZ:e.nz}};
  }
  return best;
}

// Treads meet the sampled grade at the outer end. Columns sit between
// openings, leaving the centre of each entrance bay unobstructed.
export function portico(sink,e,a,floor,top,stone,tile,far=false) {
  const {s,half,landing,reach,rise,bays}=a,y=floor+rise;
  const shade=scale(stone,.72),foot=groundAt(tile,...e.at(s,reach)),base=Math.min(foot,floor)-.65;
  const buf=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),extra=far?[0,0,0,0]:[FINISH.concrete,0];
  const slab=(l,r,low,high,start,end,c,skip='bd')=>box(buf,e.F,l,r,low,high,start,end,c,extra,skip);
  const hit=(l,r,start,end,h)=>sink.colliders.push({kind:'stairs',type:'prism',y0:base,y1:h,
    ring:[e.at(l,start),e.at(r,start),e.at(r,end),e.at(l,end)]});
  const width=half-.85,h=top-y,ent=Math.min(2,h*.14),out=landing-1.15,bay=width*2/bays,r=Math.min(.69,bay*.15,h/18);
  slab(s-half,s+half,base,far?y:y-.25,0,landing,shade,far?'bd':'bdu');
  if (!far) hit(s-half,s+half,0,landing,y);
  const n=far?3:Math.max(2,Math.min(36,Math.ceil((y-foot)/.17)));
  for (let i=0;i<n;i++) {
    const lo=landing+(reach-landing)*i/n,hi=landing+(reach-landing)*(i+1)/n,t=y+(foot-y)*(i+1)/(n+1);
    slab(s-half,s+half,base,t,lo,hi,stone);
    if (!far) hit(s-half,s+half,lo,hi,t);
  }
  for (let i=0;i<=bays;i++) {
    const at=s-width+i*bay,[x,z]=e.at(at,out);
    if (far) slab(at-r,at+r,y,top-ent,out-r,out+r,stone,'du');
    else {
      column(sink,x,z,y,top-ent,r,stone,10);
      sink.colliders.push({kind:'post',type:'cylinder',x,z,r,y0:y,y1:top-ent});
    }
  }
  slab(s-half-.28,s+half+.28,top-ent,top-.4,0,landing-.12,stone,'b');
  slab(s-half-.46,s+half+.46,top-.4,top+.18,0,landing+.18,stone,'b');
  if (!far) {
    slab(s-half,s+half,y-.25,y,0,landing+.08,stone);
    for (const k of [-1,1]) {
      const at=s+k*(half-.48);
      // A low sloping cheek returns into each end of the landing.
      const pts=[[landing,y+.66],[reach,foot+.6],[reach,base],[landing,base]];
      const side=d=>pts.map(([o,t])=>e.F(at+d,t,o));
      const l=side(-.42),r=side(.42);
      polygon(buf,l.slice().reverse(),stone,null,extra);
      polygon(buf,r,stone,null,extra);
      polygon(buf,[l[1],r[1],r[0],l[0]],stone,null,extra);
      polygon(buf,[l[2],r[2],r[1],l[1]],shade,null,extra);
    }
  }
}

export function porticoWall(sink,v,a,stone) {
  const {s,half,bays}=a,{e,y0,y1,seed,fin}=v,y=v.floor+a.rise;
  panel(sink,e,s-half,s+half,y0,y0,y1,y1,{code:STONE,colour:scale(v.wall.colour,.72)},v);
  const bay=(half-.85)*2/bays,head=y1-Math.min(2,(y1-y)*.14);
  const count=Math.max(1,Math.round((head-y)/7)),row=(head-y)/count;
  for (let i=0;i<bays;i++) for (let j=0;j<count;j++) {
    const at=s+(i-(bays-1)/2)*bay;
    if (!j && Math.abs(at-s)<bay*1.4) continue;
    pane(sink,e.F,at,y+j*row+row*.18,Math.min(2.1,bay*.54),row*.65,OPEN.punched,fin.frame,(seed+i*19+j*37)&255,.38);
  }
  v.sign?.({backing:stone,y:head+.38*(y1-head),o:a.landing-.07,s,w:half*1.7,h:(y1-head)*.46});
}
