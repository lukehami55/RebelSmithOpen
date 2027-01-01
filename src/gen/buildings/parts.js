// Buildings drawn as 3D parts: capitols, churches, stadiums, towers with setbacks. One recipe, one floor, one finish
// family, one id. plan -> {solids, style, finish}; buildParts draws it.
import {centroid,edgeDistance,frame as makeFrame,inside} from './poly.js';
import {courtPrisms} from './parts-roof.js';
import {readParts,partAngle,shapely} from './parts-read.js';
import {deckRim,exposedWalls,openDeck,raise,samples,settleParts,within} from './parts-walls.js';
import {partFinish,partStyle,roofFinish,wallFinish} from './parts-style.js';
import {column,facets,finial,grid,loft,panel,ribs,stairs,STONE,trim} from './parts-emit.js';
import {churchWall,classicalWall,drum,facadeWall} from './parts-dress.js';
import {piers,streetLevel,towerBalconies} from './highrise.js';
import {seats,stadiumParts} from './parts-stadium.js';
import {skylit,storeFronts,tinted} from './mall.js';
import {ringEdges,cap} from './flat.js';
import {emitPlant} from '../rooftop/plant.js';
import {gradeAlong,groundAt,neighbourClearance} from './site.js';
import {pane,OPEN} from './openings.js';
import {polygon,post} from './mesh.js';
import {FADE,emitRoof,placement} from './shell.js';
import {heightAt,ridgeOf,solid,within as roofed} from './roof.js';
import {gableWalls,pitchStyle} from './massroof.js';
import {attic,drawDormers,roofTops} from './campus-build.js';
import {against,lettering,ownName} from './signs.js';
import {crownSign} from './crown-sign.js';
import {nameBoard} from './civic.js';
import {planStation,stationFront} from './trades.js';
import {mansard} from '../brands/pieces.js';
import {soleFront} from './shopfront.js';
import {towerFinish} from './finishes.js';
import {roofSample,deckTone,FINISH,ROOF,WALL,mix,scale,rgb} from './style.js';
import {WALLS} from './palette.js';
import {box} from './mesh.js';
import {FREE,archEnd,campusBelow,campusLetters,drawCampusWall,campusRoof} from './campus-kit.js';
import {campusSpan,kindWall,lookOf,portal,shopRow,skinOf,useOf} from './parts-kinds.js';
import {storeysBelow} from './ground-storeys.js';
import {formalApproach,portico,porticoWall} from './parts-portico.js';
import {civicWing} from './civic-wing.js';
import {cross} from './worship-tops.js';
import {formalGrounds} from './formal-grounds.js';

const STONES=WALLS.stone.map(c=>mix(c,[.72,.69,.62],.35)),BRICKS=[...WALLS.brick,...WALLS.brickTan],SILVER=rgb('#c9cac6');
const HOMES=new Set(['house','mobilehome','townhouse','rowhouse','tripledecker','garage','shed','strip-garage','barn']);
const LOW=new Set(['strip','retail','bigbox','pad','mainstreet','warehouse']);
/** Parts of a building record, when they say more than its outline does: the read, or null. */
export function partsOf(b,frame,obs) {
  if (!b.parts?.length && !b.passages?.length || b.area<40 && !(b.minHeight>2.2)) return null;
  const f=makeFrame(frame.cx,frame.cz,partAngle(b)),read=readParts(b,f,{obs,surveyFrame:frame});
  return read && {...read,angle:f.angle,form:shapely(read,b)};
}
/** The kit is used where the parts change the form. Homes and plain shops keep the kits that know them. */
export function wantsParts(read,b,kind) {
  if (b.passages?.length || b.minHeight>2.2 || /^(stadium|grandstand)$/.test(b.kind)) return true;
  const {relief,raised,formed,crown,tower}=read.form,several=read.solids.filter(s=>s.area>b.area*.04 && s.y1>2.5).length>1;
  if (HOMES.has(kind) && b.area<700) return crown && tower>6 && b.area>260;
  if (/parking/.test(b.kind)) return false;
  if (kind==='canopy') return read.solids.length>2 && (raised || several);
  if (LOW.has(kind)) return relief>5 || crown || formed>.5 && several || raised && relief>3;
  if (kind==='apartment') return several && relief>3.2 || crown;
  return several || raised || crown || formed>.4;
}

/** Recipe of one building. p: the plan's record with reg, b, obs, kind, f. */
export function planParts(p,read,tile,mine) {
  const b=p.b,campus=p.campus?.age && !read.form.crown && (read.form.formed<.25 || !b.parts?.length),use=read.masses || campus?useOf(p):'',style=read.masses || use?(use?'plain':'tower'):partStyle(p,read,read.form),fin=read.masses || use?massFinish(p,partFinish(p,read,style,p.seen)):partFinish(p,read,style,p.seen),solids=read.solids.map(s=>({...s}));
  // Keep mapped wings and roof steps. An unpainted single-tenant shop
  // still wears the same cladding as its one-piece counterpart.
  if (style==='plain' && p.brand && p.finish.pal && !b.facadeMaterial && !b.facadeColor) {
    fin.wall={code:p.finish.pal.code,colour:p.finish.pal.wall};
    fin.trim=p.finish.pal.coping;
  }
  const alone=s=>!solids.some(q=>q!==s && q.y0>=s.y1-1.5 && q.area>.3 && inside(...centroid(q.ring),s.ring));
  for (const s of solids) {
    const H=s.y1-s.y0;
    s.wallF=wallFinish(s,fin);
    if (style==='classical' || style==='church') {
      // A small round turret over the roofs ends in a cap.
      if (s.shape==='flat' && s.round && s.round.r<5 && s.y0>read.body-1 && H>2 && alone(s)) {s.shape='dome';s.rh=Math.min(s.round.r,H*.35);}
    }
    if (s.area<4.5 && H>s.span*2.6 && s.y0>8 && alone(s)) s.finial=true;
    else if (s.y0<1 && s.area<5 && H>2.6 && s.span<2.3 && s.length<2.6) s.column=true;
    if (s.shape==='skillion' && s.y0<.5 && s.rh>H*.35 && s.y1<9.5 && s.y1<read.body*.6 && s.area>2 && s.rh/Math.max(.5,wedgeRun(s))>.2 && s.rh/Math.max(.5,wedgeRun(s))<2.2 && style!=='stadium') s.steps=true;
  }
  if (style==='church' && ['cross','spire'].includes(p.worship?.top)) naves(solids,b);
  if (style==='classical') approach(solids,read,b);
  for (const s of solids) {
    // A compact, raised crown over a tall office block has room for
    // screened cooling plant. Keep the mapped top as the silhouette.
    if (style==='tower' && !p.finish?.residential && read.top>=75 && s.y1===read.top && s.y0>30 && s.y1-s.y0>=10 &&
        s.area>340 && s.area<b.area*.55 && s.shape==='flat' && !s.holes.length && s.span>14) s.screen=true;
    const shaped=s.shape!=='flat' && s.rh>0;
    // Twins are roofed alike.
    const twin=shaped && solids.find(q=>q!==s && q.roofF && q.shape===s.shape && Math.abs(q.area-s.area)<s.area*.15 && Math.abs(q.y1-s.y1)<1.5 && q.roof===s.roof);
    // A skirt of slopes is roofed like the other steep roofs of its kind, a dome like a dome.
    s.roofF=s.pitch?null:s.cap && !s.cap.k && p.style?.roof?{colour:p.style.roof,code:p.style.roofCode ?? ROOF.shingle,metal:false}:twin?twin.roofF:shaped?roofFinish(s,fin,mine?roofSample(tile,s.ring,(x,z)=>inside(x,z,s.ring) && !solids.some(q=>q!==s && q.y0>s.y0+1 && inside(x,z,q.ring)),s.box):null):null;
    if (shaped && style==='plain' && p.brand && p.finish.tint && !s.roof && !s.roofMat)
      s.roofF={colour:p.finish.tint,code:ROOF.seam,metal:true};
    if (!shaped && s.roof) s.deckColour=roofFinish(s,fin).colour;
    // The wings of a school, a hospital or an office block were roofed in different years.
    else if (!shaped && mine && read.masses && solids.length>1 && s.area>300 && style!=='stadium')
      s.deckColour=deckTone(roofSample(tile,s.ring,(x,z)=>inside(x,z,s.ring) && !solids.some(q=>q!==s && q.y0>s.y0+1 && inside(x,z,q.ring)),s.box)) ?? undefined;
  }
  // A drive passage splits the walls, but its upper solid is still
  // one continuous roof. Do not pitch a mapped wing, a flat survey or
  // the underside of the passage. Leave the full clear height below it.
  const over=solids.filter(s=>s.over);
  if (style==='plain' && !b.parts?.length && over.length===1 && p.finish.form==='mansard' &&
      p.brand==='culvers' && p.tint?.hue===4 && p.tint.share>.08 && !over[0].holes.length &&
      over[0].y1-over[0].y0>1.2 && over[0].shape==='flat') over[0].skirt=true;
  const hall=style==='stadium' && stadiumParts(solids,p,tile) || null;
  if (style==='classical' && p.tint?.share>.3 && p.finish?.painted) fin.painted=p.finish.painted;
  const entry=style==='classical' && read.form.crown?formalApproach(p,solids,read.body,tile):null;
  return {style,hall,finish:fin,tower:style==='tower' || style==='plain'?towerOf(p,read,solids,fin):null,solids,body:read.body,top:read.top,angle:read.angle,use,masses:Boolean(read.masses || use),ground:read.masses?read.ground:null,approach:entry};
}
/** Masses are one building: they wear what its kind was given. */
function massFinish(p,fin) {
  const k=skinOf(p);
  return {...fin,brick:k.code===WALL.brick,wall:{code:k.code,colour:k.colour},trim:k.trim,flat:p.finish.roof?.colour ?? fin.flat};
}
function towerOf(p,read,solids,fin) {
  if (read.masses) return p.finish.floorH?p.finish:towerFinish({...p,massing:{...p.massing,height:read.top}});
  const f=towerFinish({...p,massing:{...p.massing,height:read.top}}),mat=`${p.b.facadeMaterial ?? ''} ${solids.map(s=>s.wallMat).join(' ')}`;
  if (!/glass|metal/.test(p.b.facadeMaterial ?? '') && stepped(solids)>3 && read.top>35) {
    const brick=/brick/.test(mat) || !/stone|concrete|limestone/.test(mat) && (p.f.seed&3)===0;
    Object.assign(f,{style:(p.f.seed&4) && read.top<160?0:4,clad:brick?1:3,bay:brick?2.6:2.9});
    f.colour=brick?fin.brick?fin.wall.colour:BRICKS[p.f.seed%BRICKS.length]:mix(STONES[p.f.seed%STONES.length],fin.wall.colour,.25);
  } else if (/metal|steel/.test(mat) && !/brick|stone|concrete/.test(mat) && solids.filter(s=>/metal|steel/.test(s.wallMat)).reduce((t,s)=>t+s.area*(s.y1-s.y0),0)>solids.reduce((t,s)=>t+s.area*(s.y1-s.y0),0)*.06) Object.assign(f,{clad:2,colour:SILVER});
  return f;
}
function wedgeRun(s) {
  const a=s.dir===null?null:s.dir*Math.PI/180;
  if (a===null) return s.span;
  const t=s.ring.map(([x,z])=>x*Math.sin(a)-z*Math.cos(a));
  return Math.max(...t)-Math.min(...t);
}
/** A nave somebody drew without its roof still has one. */
function naves(solids,b) {
  for (const s of solids) {
    if (s.shape!=='flat' || s.flatSaid || s.y0>1 || s.area<110 || s.span<7 || s.y1<6 || s.y1>s.span*3.2 || s.round || s.holes.length) continue;
    if (solids.some(q=>q!==s && q.shape!=='flat' && q.area>s.area*.6 && inside(...centroid(q.ring),s.ring))) continue;
    s.shape='gabled';s.rh=Math.min(s.span*.42,s.y1*.4,13);
  }
  void b;
}
/** Three or more storeys of setbacks: the form of masonry towers, not of curtain walls. */
function stepped(solids) {
  const tiers=solids.filter(s=>s.area>40 && s.shape==='flat' && s.y1>14).sort((p,q)=>q.area-p.area);
  let n=0,last=null;
  for (const s of tiers) if (!last || s.y1>last.y1+3 && inside(...centroid(s.ring),last.ring) && s.area<last.area*.93) {n++;last=s;}
  return n;
}
/** A low plain block against the raised main floor of a domed hall, twice as deep as it is high: a flight of stairs. */
function approach(solids,read,b) {
  if (!read.form.crown || read.body<14) return;
  const main=solids.filter(s=>s.y0<.5 && s.y1>read.body*.8);
  for (const s of solids) {
    if (s.shape!=='flat' || s.y0>.3 || !s.stated || s.y1<3 || s.y1>read.body*.46 || s.area<90 || s.area>b.area*.12 || s.round) continue;
    const [x,z]=centroid(s.ring);
    if (main.some(q=>inside(x,z,q.ring))) continue;
    const near=main.map(q=>({q,d:edgeDistance(x,z,q.ring)})).sort((m,n)=>m.d-n.d)[0];
    if (!near) continue;
    const e=ringEdges(near.q.ring).map(e=>({e,d:Math.abs((x-e.b[0])*e.nx+(z-e.b[1])*e.nz),s:(x-e.b[0])*e.rx+(z-e.b[1])*e.rz})).filter(q=>q.s>-2 && q.s<q.e.len+2 && (x-q.e.b[0])*q.e.nx+(z-q.e.b[1])*q.e.nz>0).sort((m,n)=>m.d-n.d)[0];
    if (!e) continue;
    const {nx,nz,b:o}=e.e,depth=s.ring.map(([px,pz])=>(px-o[0])*nx+(pz-o[1])*nz),far=Math.max(...depth),lo=Math.min(...depth);
    if (lo>1 || far/s.y1<1.5 || far/s.y1>3.2) continue;
    Object.assign(s,{shape:'skillion',dir:(Math.atan2(nx,-nz)*180/Math.PI+360)%360,rh:s.y1-.02,steps:true});
  }
}

/** One floor for every part. */
export function partFloor(p,tile) {
  const g=gradeAlong(tile,p.reg.ring),floor=p.parts.masses?Math.max(g.hi-1.5,entryGrade(p,tile) ?? -Infinity)+.05:Math.max(g.mean,g.hi-1.8)+.04;
  // Measured roofs keep their own height over the sea, wherever the floor comes to be.
  // A distant shell and a finished tile may have different ground. Never
  // bake one caller's floor into the surveyed recipe shared by both.
  let parts=p.parts;
  if (parts.masses) {
    const d=parts.ground==null?0:parts.ground-floor;
    parts={...parts,body:Math.max(2.9,parts.body+d),top:parts.top+d,
      solids:parts.solids.map(s=>s.pitch?lifted(s,d):{...s,surveyHeight:s.y1,y1:Math.max(2.9,s.y1+d)})};
  }
  return {floor,base:g.lo-.9,g,parts};
}
/** A part under its own sloped roof, d higher over the floor; no eave comes lower than a door. */
function lifted(s,d) {
  const solids=s.pitch.solids.map(w=>solid({...w,eave:Math.max(2.4,w.eave+d)})),eave=Math.min(...solids.map(w=>w.eave)),y1=Math.max(...solids.map(ridgeOf));
  return {...s,surveyHeight:s.y1,y1,rh:y1-eave,pitch:{...s.pitch,solids,eave}};
}
function entryGrade(p,tile) {
  return p.door?Math.min(tile.height(p.door.x+p.door.dirX*1.5,p.door.z+p.door.dirZ*1.5),Infinity):null;
}
function settled(parts,tile,floor) {
  // The front row stands just over the field, wherever the field lies.
  const solids=parts.solids.map(s=>{
    if (!s.seating || s.seating.low>=2 || !tile) return s;
    const [x,z]=centroid(s.seating.field);
    return {...s,seating:{...s.seating,low:Math.min(s.seating.low,groundAt(tile,x,z)-floor+1.5)}};
  });
  return settleParts(raise(solids));
}
// Where a flight of steps or the front of the plan meets a main wall: doors.
function doorsOf(p,list,walls) {
  const out=new Map(),add=(w,door)=>{if (!out.has(w)) out.set(w,[]);out.get(w).push(door);};
  const main=walls.filter(w=>!w.hole && list[w.solid].y1>3.2 && w.edge.len>3);
  const way=p.campus?.way;
  if (way) {
    // The mapped walk names the wall. It may have been cut, so ask which stretch holds the spot.
    const at=(way,main_)=>{
      for (const w of main) {
        const {edge:e}=w,s=(way.x-e.b[0])*e.rx+(way.z-e.b[1])*e.rz,o=(way.x-e.b[0])*e.nx+(way.z-e.b[1])*e.nz,q=Math.abs(o)<1.2 && w.spans.find(q=>q.ground && s>q.s0-1 && s<q.s1+1 && q.s1-q.s0>4);
        if (!q || e.nx*way.nx+e.nz*way.nz<.9) continue;
        add(w,{s:Math.max(q.s0+2,Math.min(q.s1-2,s)),y:.04,w:2.2,h:main_?3.1:2.4,main:main_,grand:way.grand});
        return true;
      }
      return false;
    };
    if (at(way,true)) {for (const m of way.more ?? []) at(m,false);return out;}
  }
  const a=p.parts.approach;
  if (a) {
    const w=main.find(w=>w.solid===a.solid && w.edge.i===a.edge);
    if (w) {
      const bay=(a.half-.85)*2/a.bays;
      for (let i=-1;i<=1;i++) add(w,{s:a.s+i*bay,y:a.rise+.02,w:Math.min(2.3,bay*.58),h:Math.min(4.5,(list[w.solid].y1-a.rise)*.55),main:i===0});
      return out;
    }
  }
  for (const s of list) {
    if (!s.steps || s.area<7 || Math.max(s.length,s.span)<3) continue;
    const pl=s.top.planes[0],g=Math.hypot(pl[0],pl[1]),d=[-pl[0]/g,-pl[1]/g],[cx,cz]=centroid(s.ring);
    let best=null;
    for (const w of main) {
      const {edge:e}=w;
      if (list[w.solid].steps || e.nx*d[0]+e.nz*d[1]<.8) continue;
      // Straight up the flight from its middle.
      const den=d[0]*e.nx+d[1]*e.nz,t=((cx-e.b[0])*e.nx+(cz-e.b[1])*e.nz)/den,hx=cx-d[0]*t,hz=cz-d[1]*t,at=(hx-e.b[0])*e.rx+(hz-e.b[1])*e.rz;
      if (t<-1 || t>26 || at<1.5 || at>e.len-1.5 || list[w.solid].y1<s.y1+3) continue;
      if (!best || t<best.t) best={t,w,at};
    }
    if (!best || out.get(best.w)?.some(q=>Math.abs(q.s-best.at)<6)) continue;
    let y=s.y1;
    for (const q of list) if (q!==s && q.y1<s.y1+5 && q.y1>y && q.y0<.5 && q.area<400 && [.25,.5,.75].some(k=>within(q,cx-d[0]*best.t*k,cz-d[1]*best.t*k))) y=Math.max(y,q.y1);
    const n=best.w.edge.len>12?3:1;
    for (let i=0;i<n;i++) add(best.w,{s:best.at+(i-(n-1)/2)*3.5,y:y+.02,w:2.1,h:3.6,main:i===(n>>1),stairs:true});
  }
  if (!out.size) {
    const front=main.filter(w=>w.spans.some(q=>q.ground) && list[w.solid].y0<.3).map(w=>{
      const [du,dv]=p.reg.frame.localDir(w.edge.nx,w.edge.nz),f=[du,dv,-du,-dv][p.front];
      return {w,score:f>.7?Math.min(w.edge.len,30)*(list[w.solid].area>60?1:.3):0};
    }).sort((m,n)=>n.score-m.score)[0];
    if (front?.score>2) {
      const n=front.w.edge.len>16 && p.parts.style==='classical'?3:1,len=front.w.edge.len;
      // A long public hall can be left at the back as well.
      if (p.campus?.age && p.f.len>38) {
        const back=main.filter(w=>w.edge.len>9 && w.spans.some(q=>q.ground && q.s0<w.edge.len/2-2 && q.s1>w.edge.len/2+2) && list[w.solid].y0<.3 && w.edge.nx*front.w.edge.nx+w.edge.nz*front.w.edge.nz<-.8).sort((a,b)=>b.edge.len-a.edge.len)[0];
        if (back) add(back,{s:back.edge.len/2,y:.04,w:2.2,h:2.4,main:false});
      }
      for (let i=0;i<n;i++) add(front.w,{s:len/2+(i-(n-1)/2)*3.5,y:.04,w:p.parts.style==='church'?2.6:2.2,h:p.parts.style==='church'?3.4:3.1,main:i===(n>>1)});
    }
  }
  return out;
}

/** Which side of the building a wall belongs to, and what that side is. */
function facing(p,e) {
  const [du,dv]=p.reg.frame.localDir(e.nx,e.nz),side=Math.abs(du)>Math.abs(dv)?(du>0?0:2):dv>0?1:3;
  return {side,role:Math.max(Math.abs(du),Math.abs(dv))<.75?'other':side===p.front?'front':side===(p.front+2)%4?'rear':'side'};
}

// Keep the stepped roof. Only a complete, exposed ground span can take
// the apron and the door. Plan from the shared solids before terrain lifts.
function bayWall(e,q) {
  return {...e,len:q.s1-q.s0,b:e.at(q.s0),a:e.at(q.s1),F:(t,y,d)=>e.F(t+q.s0,y,d),at:(t,d)=>e.at(t+q.s0,d)};
}
export function stationOnParts(p,sides) {
  if (p.parts.approach || p.parts.use==='mall' || p.parts.solids.length>24) return null;
  const list=settled(p.parts),edges=[];
  for (const w of exposedWalls(list)) {
    const s=list[w.solid],e=w.edge;
    if (w.hole || s.steps || s.column || s.finial || s.round) continue;
    const [du,dv]=p.reg.frame.localDir(e.nx,e.nz);
    for (const q of w.spans) {
      if (!q.ground || Math.max(q.b0,q.b1)>.1 || Math.min(q.t0,q.t1,s.top.eave)<4.05 || Math.max(q.t0,q.t1)>12) continue;
      edges.push({...bayWall(e,q),side:facing(p,e).side,facing:Math.max(Math.abs(du),Math.abs(dv)),part:{solid:w.solid,s0:q.s0,s1:q.s1}});
    }
  }
  return planStation(p,sides,edges);
}

/** The stretches of wall that are rows of shops: span -> its own edge. */
function shopRows(p,parts,walls,list) {
  const rows=new Map();
  if (parts.use==='mall' && p.finish.pal) for (const w of walls) for (const q of w.spans) {
    if (!q.ground || w.hole || list[w.solid].steps || Math.abs(q.b0-q.b1)>=.06 || Math.abs(q.t0-q.t1)>=.06) continue;
    const e=w.edge,{side,role}=facing(p,e),sub={...e,side,role,len:q.s1-q.s0,b:e.at(q.s0,0),a:e.at(q.s1,0),F:(t,y,d)=>e.F(t+q.s0,y,d),at:(t,d)=>e.at(t+q.s0,d)};
    if (shopRow(p,sub,role,sub.len,Math.min(q.t0,list[w.solid].top.eave)-Math.max(q.b0,0))) rows.set(q,{...sub,role:'front'});
  }
  return rows;
}

/** The street front that carries the entrance. */
function frontSpan(p,list,walls) {
  let best=null;
  for (const w of walls) for (const q of w.spans) if (q.ground && !w.hole && list[w.solid].y0<.3) {
    const [du,dv]=p.reg.frame.localDir(w.edge.nx,w.edge.nz),f=[du,dv,-du,-dv][p.front],score=f>.75?Math.min(40,q.s1-q.s0):0;
    if (score>(best?.score ?? 4)) best={q,score};
  }
  return best;
}
/** The eave of the one of a part's roofs that stands over a stretch of its wall, if that is a storey or more over the lowest. */
function eaveOver(roofs,frame,at,q,low) {
  const [u,v]=frame.local(...at);let best=null,top=-Infinity;
  for (const o of roofs) if (o.walls && roofed(o,u,v,.1)) {const y=heightAt(o,u,v);if (y>top) {top=y;best=o;}}
  const own=best?Math.min(best.eave,q.t0,q.t1):low;
  return own>low+2.4?own:low;
}
/** The straight wall behind a cap over a round end rises and falls with it: the level up to which most of it is upright, for its windows. */
function levelUnder(spans,eave) {
  let best=eave,most=0;
  for (const y of spans.map(q=>Math.min(q.t0,q.t1))) {const sum=spans.reduce((t,q)=>t+(Math.min(q.t0,q.t1)>y-.06?(q.s1-q.s0)*(y-Math.max(q.b0,q.b1)):0),0);if (sum>most) {most=sum;best=y;}}
  return Math.max(eave,best);
}
/**
 * The stretches of one side of a mass share its storeys: each is told how far the whole side runs. Where the roof rises over a wall, as an arch or
 * a gable, the pieces its slope cuts that wall into are one stretch up to the eave; caps: what stands over it, plain wall. Under several
 * roofs of their own heights each stretch has the eave of the one over it, a storey or more above the lowest: a hall behind a porch keeps its windows.
 */
export function campusSides(list,walls) {
  const sides=new Map(),huts=new Map();
  // One low storey all alone on a roof two storeys up or more: the room for the machines. Every wall of it knows.
  for (const w of walls) {
    const s=list[w.solid];
    if (s.top.kind!=='flat' || s.roofed || s.cap || s.seating || s.column || s.finial || !(s.area<600)) continue;
    const h=huts.get(s) ?? [Infinity,0,[]];huts.set(s,h);
    for (const q of w.spans) {h[0]=q.ground?0:Math.min(h[0],q.b0,q.b1,h[0]);h[1]=Math.max(h[1],q.t0,q.t1);h[2].push(q);}
  }
  for (const [lo,hi,spans] of huts.values()) if (lo>6 && hi-lo>2.2 && hi-lo<4.6) for (const q of spans) q.hut=true;
  for (const w of walls) {
    const s=list[w.solid],{eave}=s.top,{nx,nz}=w.edge;
    if (s.steps || s.seating || s.column || s.finial || s.skirt || s.cap?.whole) continue;
    if (s.roofed) for (const q of w.spans) q.roofed=true;
    if (s.top.kind!=='flat' && s.shape!=='skillion' && w.spans.some(q=>Math.max(q.t0,q.t1)>eave+.12)) {
      const out=[],roofs=s.pitch?.solids.some(o=>o.eave>eave+2.4)?s.pitch.solids:null,chord=s.cap && !s.round?levelUnder(w.spans,eave):0;
      for (const q of w.spans) {
        const last=out[out.length-1],own=chord || (roofs?eaveOver(roofs,s.top.frame,w.edge.at((q.s0+q.s1)/2,-.25),q,eave):eave);
        if (Math.max(q.t0,q.t1)<eave+.12) out.push(q);
        // Over a sloped lower roof its windows begin above the highest of that; feet: what stands below, plain wall.
        else if (Math.abs(q.b0-q.b1)>.06 && !q.ground && Math.min(q.t0,q.t1)>own-.06 && own-Math.max(q.b0,q.b1)>=FREE) {
          const foot=Math.max(q.b0,q.b1),on=last?.feet && Math.abs(last.s1-q.s0)<.05 && Math.abs(last.t0-own)<.3?last:null;
          if (on) {on.s1=q.s1;on.b0=on.b1=Math.max(on.b0,foot);on.caps.push(q);on.feet.push(q);}
          else out.push({...q,b0:foot,b1:foot,t0:own,t1:own,caps:[q],feet:[q],eave:own>eave?own:null});
        }
        // Over the roof of a lower wing there may be no wall left under the eave.
        else if (Math.abs(q.b0-q.b1)>.06 || Math.min(q.t0,q.t1)<own-.06 || own-q.b0<2.4) out.push({...q,plain:true});
        else if (last?.caps && !last.feet && Math.abs(last.s1-q.s0)<.05 && Math.abs(last.b0-q.b0)<.06 && last.ground===q.ground && Math.abs(last.t0-own)<.3) {last.s1=q.s1;last.caps.push(q);}
        else out.push({...q,t0:own,t1:own,caps:[q],eave:own>eave?own:null});
      }
      w.spans=out;
    }
    if (s.shape==='round') {
      let run=null;
      for (const q of w.spans) {
        q.arched=true;
        // Over low wings only the arch itself shows: its pieces make one end, from the higher of the eave and those roofs up.
        if (!q.plain || Math.max(q.t0,q.t1)<eave+.12) {run=null;continue;}
        if (run && Math.abs(run.caps[run.caps.length-1].s1-q.s0)<.05) run.caps.push(q);else q.end=run={caps:[q],base:0};
        run.base=Math.max(run.base,eave,q.b0,q.b1);
      }
    }
    const key=[w.solid,w.hole,Math.round(nx*12),Math.round(nz*12)].join();
    for (const q of w.spans) {
      const y0=Math.max(q.b0,q.b1),y1=Math.min(q.t0,q.t1),own=q.eave?`${key},${Math.round(q.eave)}`:key;
      if (y1-y0<2.4 || q.plain) continue;
      let side=sides.get(own);
      if (!side) sides.set(own,side={y0:Infinity,y1:0,ground:false,len:0});
      side.y0=Math.min(side.y0,y0);side.y1=Math.max(side.y1,y1);side.ground||=q.ground;side.len+=q.s1-q.s0;q.side=side;
    }
  }
}
const campusDecks=(list,floor,style)=>list.flatMap((s,i)=>s.top.kind!=='flat' || s.finial || s.column || s.seating?[]:openDeck(list,i).map(q=>({...q,area:s.area,y:floor+s.y1-deckRim(s,style)})));
export function buildParts(sink,p,tile,ctx) {
  const {floor,base,g,parts}=partFloor(p,tile),{seed}=p,{finish:fin,style}=parts,list=settled(parts,tile,floor),walls=exposedWalls(list),frame=makeFrame(p.reg.cx,p.reg.cz,parts.angle);
  if (parts.use==='campus') campusSides(list,walls);
  const doors=doorsOf(p,list,walls),budget={panes:1400,columns:170},stone=fin.brick?fin.trim:mix(fin.wall.colour,[.74,.72,.67],.25),slabs=[];
  if (parts.approach) formalGrounds(sink,p,walls,tile,stone,doors,floor);
  const crowned=s=>s.shape!=='skillion' && !s.steps;
  const drums=new Set();
  const mainSpan=frontSpan(p,list,walls);
  // Reserve one complete exposed ground-level span for the storefront.
  // Passages have already been cut out of these ground spans. Leave
  // elevated spans, stairs and partial-height openings alone.
  const front=mainSpan?.q,shop=style==='plain' && !parts.masses && p.brand && /^(pad|retail)$/.test(p.kind) &&
    (p.biz?.tenants?.length===1 || p.biz?.storefront) && front && mainSpan.score>6 && Math.abs(front.b0)<.12 && Math.abs(front.b1)<.12 &&
    Math.min(front.t0,front.t1)>3.7 && !list.some(s=>s.steps);
  const station=p.station,wing=station && walls.find(w=>!w.hole && w.solid===station.solid && w.edge.i===station.edge);
  const bay=wing?.spans.find(q=>q.ground && Math.abs(q.s0-station.s0)<.01 && Math.abs(q.s1-station.s1)<.01 && Math.min(q.t0,q.t1,list[wing.solid].top.eave)>=3.9);
  if (shop || bay || parts.hall) doors.clear();
  // The street fronts of a shopping centre: every shop has its own piece, whatever the roofs above do.
  const rows=shopRows(p,parts,walls,list);
  const fronts=[...rows.values()];
  // A mall's big stores and its hall: which stretch of wall carries whose doors.
  const mall=p.mall && parts.use==='mall'?{gates:[],stores:storeFronts(p,walls.flatMap(w=>w.hole?[]:w.spans.filter(q=>q.ground).map(q=>({...w.edge,...facing(p,w.edge),key:q,len:q.s1-q.s0,at:(t,d)=>w.edge.at(t+q.s0,d)}))))}:null;
  if (mall) for (const [b,e] of mall.stores) mall.stores.set(b,e.key);
  if (style==='classical') for (const s of list) {
    const H=Math.max(...walls.filter(w=>list[w.solid]===s).flatMap(w=>w.spans.map(q=>q.t0-Math.max(q.b0,0))),0);
    if (s.round && s.round.r>2.6 && H>3.2 && s.y1-s.rh>parts.body && !s.finial && !s.column) drums.add(s);
  }
  // The drum under a dome that stands on a hall.
  for (const s of list) if (s.cap && s.round) {const own=walls.filter(w=>list[w.solid]===s).flatMap(w=>w.spans);if (own.length && own.every(q=>q.b0>1) && s.top.eave-Math.max(...own.map(q=>q.b0))>2.2) drums.add(s);}
  for (const s of list) {
    if (s.finial) finial(sink,...centroid(s.ring),floor+s.foot,floor+s.y1,Math.sqrt(s.area/Math.PI)*.8,s.roofF?.colour ?? (s.wall?s.wallF.colour:style==='tower'?[.5,.52,.54]:scale(stone,.7)));
    else if (s.column) supportPost(sink,s,floor,tile,fin,style,stone);
    if (s.steps && s.top.planes) slabs.push(...stairs(sink,s,floor,(x,z)=>tile.height(x,z),mix(stone,[.6,.59,.56],.3)));
    if (s.posts) postsUnder(sink,s,list,floor,tile,fin,style,stone);
  }
  for (const w of walls) {
    const s=list[w.solid],e=w.edge;
    if (s.skirt) continue;
    if (s.seating && w.hole) {
      // The wall round the field.
      const [ax,az]=e.at(0),[bx,bz]=e.at(e.len),top=(x,z)=>Math.max(floor+s.top.at(x,z),groundAt(tile,x,z)+.25)+.02,y0=top(ax,az),y1=top(bx,bz),foot=Math.min(base,y0-2,y1-2);
      panel(sink,e,0,e.len,foot,foot,y0,y1,{code:WALL.concrete,colour:scale(s.wallF.colour,.8)},{floor,seed});
      continue;
    }
    if (s.finial || s.column) continue;
    if (s.cap?.whole) {underShell(sink,p,w,s,floor,base);for (const d of doors.get(w) ?? []) portal(sink,e,d,{p,floor,tile,skin:skinOf(p),top:floor+s.top.at(...e.at(d.s,-.1))});continue;}
    const n=s.ring.length,wall=s.wallF,round=Boolean(s.round);
    for (const q of w.spans) {
      const level=Math.abs(q.b0-q.b1)<.06 && Math.abs(q.t0-q.t1)<.06,y0=floor+Math.max(q.b0,q.b1),y1=floor+Math.min(q.t0,q.t1),under=q.eave ?? s.top.eave,eave=floor+Math.min(under,Math.min(q.t0,q.t1));
      // To the ground, however it falls. A row of shops lays its own foot.
      if (q.ground && parts.masses && !rows.has(q)) storeysBelow(sink,e,q.s0,q.s1,{base,floor:floor+Math.min(q.b0,q.t0),grade:t=>{const [x,z]=e.at(t,.5);return groundAt(tile,x,z);},look:parts.use==='campus'?campusBelow(p.campus,parts.body):parts.use?parts.use==='school' || parts.use==='terminal'?lookOf(parts.use,skinOf(p),seed):null:{floorH:parts.tower.floorH,bay:parts.tower.bay,style:parts.tower.style+parts.tower.clad*16,colour:parts.tower.colour},
        skin:parts.use?skinOf(p):{code:[WALL.eifs,WALL.brick,WALL.panel,WALL.concrete][parts.tower.clad],colour:parts.tower.style===3?scale(parts.tower.colour,.8):parts.tower.colour},seed,top:y1});
      else if (q.ground && !rows.has(q)) panel(sink,e,q.s0,q.s1,base,base,floor+Math.min(q.b0,q.t0),floor+Math.min(q.b1,q.t1),style==='tower' || style==='plain'?{code:WALL.concrete,colour:[.27,.26,.245]}:{code:STONE,colour:scale(fin.brick?fin.trim:wall.colour,.9)},{floor,seed});
      if (q===bay) {
        panel(sink,e,q.s0,q.s1,floor+q.b0,floor+q.b1,floor+q.t0,floor+q.t1,wall,{floor,seed});
        stationFront(sink,p,tile,bayWall(e,q),floor,eave,wall.colour,station);
        continue;
      }
      const o={e,s0:q.s0,s1:q.s1,y0,y1,ground:q.ground,floor,wall:wall.code===WALL.concrete && style!=='tower'?{...wall,code:STONE}:wall,fin,seed,budget,crown:crowned(s) && Math.abs(Math.min(q.t0,q.t1)-under)<.12,
        sign:q2=>{w.sign=q2;},temple:style==='classical' && s.y1>parts.body*.7 && e.len<46 && (doors.get(w)?.some(d=>d.stairs && d.s>q.s0 && d.s<q.s1) || pediment(list,e,q,s)),
        grade:t=>{const [x,z]=e.at(t,.5);return groundAt(tile,x,z);},main:q===mainSpan?.q,q,doors:doors.get(w)?.map(d=>({...d,y:floor+d.y}))};
      // Exposed walls start at the neighbouring parapet. The actual deck
      // is lower, so return the wall down to it along the foot of a setback.
      const reveal=deckReturn(list,e,q,style);
      if (reveal) panel(sink,e,q.s0,q.s1,y0-reveal,y0-reveal,y0,y0,{code:WALL.concrete,colour:scale(wall.colour,.72)},{floor,seed});
      if (s.steps || drums.has(s) && q.b0>1) {panel(sink,e,q.s0,q.s1,floor+q.b0,floor+q.b1,floor+q.t0,floor+q.t1,o.wall,{floor,seed});continue;}
      if (q.plain) {
        panel(sink,e,q.s0,q.s1,floor+q.b0,floor+q.b1,floor+q.t0,floor+q.t1,o.wall,{floor,seed});
        if (q.end) {const a=archEnd(p.campus,q.end.caps,q.end.base);drawCampusWall(sink,e,0,floor,a,seed);campusLetters(sink,e,0,floor,a.letters,p);}
        continue;
      }
      if (!level) {
        // Uneven below or above: the level middle is dressed, the rest is plain.
        const lo=floor+Math.max(q.b0,q.b1),hi=floor+Math.min(q.t0,q.t1);
        if (hi-lo>2.4) {
          if (Math.abs(q.b0-q.b1)>.06) panel(sink,e,q.s0,q.s1,floor+q.b0,floor+q.b1,lo,lo,o.wall,{floor,seed});
          dress(sink,{...o,y0:lo,y1:hi,crown:false,gable:Math.max(q.t0,q.t1)-Math.min(q.t0,q.t1)},s);
          if (Math.abs(q.t0-q.t1)>.06) panel(sink,e,q.s0,q.s1,hi,hi,floor+q.t0,floor+q.t1,o.wall,{floor,seed});
        } else panel(sink,e,q.s0,q.s1,floor+q.b0,floor+q.b1,floor+q.t0,floor+q.t1,o.wall,{floor,seed});
        continue;
      }
      if (round && style!=='classical' && style!=='church') {
        const N=Math.max(4,Math.round(Math.PI*2*s.round.r/(parts.tower?.bay ?? 3.4))),k=n-1-e.i;
        o.u0=k/n*N+(q.s0/e.len)*N/n;o.u1=k/n*N+(q.s1/e.len)*N/n;
      }
      dress(sink,{...o,y1:o.crown?eave:y1},s);
      for (const c of q.feet ?? []) panel(sink,e,c.s0,c.s1,floor+c.b0,floor+c.b1,y0,y0,o.wall,{floor,seed});
      for (const c of q.caps ?? []) panel(sink,e,c.s0,c.s1,eave,eave,floor+c.t0,floor+c.t1,o.wall,{floor,seed});
      if (!o.crown) continue;
      if (s.top.kind==='flat' && y1>eave+.05) panel(sink,e,q.s0,q.s1,eave,eave,y1,y1,o.wall,{floor,seed});
    }
    if (parts.use==='campus') continue;
    if (parts.masses && parts.use!=='mall') for (const d of doors.get(w) ?? []) portal(sink,e,d,{p,floor,tile,skin:parts.use?skinOf(p):{trim:parts.tower.frame,colour:parts.tower.colour},top:floor+list[w.solid].y1});
    else if (!parts.masses && !(style==='tower' && list[w.solid].y1>7.5)) for (const d of doors.get(w) ?? []) entrance(sink,e,d,floor,fin,style,stone,tile,list[w.solid]);
  }
  // A building of several masses has its name on the band under its highest parapet.
  if (!bay && parts.masses && parts.use!=='mall' && parts.use!=='campus') crownSign(sink,p,walls.flatMap(w=>w.hole || list[w.solid].top.kind!=='flat' || list[w.solid].seating?[]:w.spans.map(q=>({y0:floor+Math.max(q.b0,q.b1),y1:floor+Math.min(q.t0,q.t1),len:q.s1-q.s0,
    e:{...w.edge,...facing(p,w.edge),len:q.s1-q.s0,b:w.edge.at(q.s0),a:w.edge.at(q.s1),F:(t,y,d)=>w.edge.F(t+q.s0,y,d),at:(t,d)=>w.edge.at(t+q.s0,d)}}))),floor,parts.use?skinOf(p).colour:parts.tower.colour);
  for (const s of drums) {
    const own=walls.filter(w=>list[w.solid]===s).flatMap(w=>w.spans),y0=Math.max(...own.map(q=>q.b0));
    drum(sink,{c:s.round,y0:floor+y0,y1:floor+s.top.eave,floor,wall:{...s.wallF,code:STONE},fin,seed,sides:s.ring.length,edges:ringEdges(s.ring),bare:s.cap && p.campus?.age!=='old'});
  }
  function dress(to,o,s) {
    if (shop && o.main) {
      const {e,s0,s1}=o,sub={...e,len:s1-s0,b:e.at(s0),a:e.at(s1),F:(t,y,d)=>e.F(t+s0,y,d),at:(t,d)=>e.at(t+s0,d)};
      const door={s:sub.len/2};
      soleFront(to,{...p,door},sub,{floor,top:o.y1,pal:p.finish.pal,random:p.random,seed,primary:true,
        pitch:s.top.kind==='flat'?null:{},ground:Math.min(floor,o.grade((s0+s1)/2)),form:'',high:o.y1-floor});
      return;
    }
    if (s.seating) {seats.wall(to,{...o,s});return;}
    if (parts.use) {
      const {e}=o,{side,role}=facing(p,e),shops=rows.get(o.q);
      kindWall(to,o,{p,s,shops,fronts,mall,open:shops && neighbourClearance(ctx,p.id,...shops.at(shops.len/2),e.nx,e.nz,5),
        under:shops && ((a,b,y)=>panel(to,e,o.s0+a,o.s0+b,base,base,y,y,{code:WALL.concrete,colour:rgb('#8f8b84')},{floor,seed})),tile,use:parts.use,skin:skinOf(p),role,sub:{...e,side,role,key:o.q,b:e.at(o.s0,0),a:e.at(o.s1,0),len:o.s1-o.s0,F:(t,y,q)=>e.F(t+o.s0,y,q),at:(t,q)=>e.at(t+o.s0,q)},body:parts.body,main:o.main});
      return;
    }
    if (style==='classical') {
      const a=parts.approach;
      if (a && list[a.solid]===s && o.e.i===a.edge && o.ground && a.s>o.s0 && a.s<o.s1) {
        if (a.s-a.half>o.s0) classicalWall(to,{...o,s1:a.s-a.half});
        if (a.s+a.half<o.s1) classicalWall(to,{...o,s0:a.s+a.half});
        porticoWall(to,o,a,stone);
        portico(to,o.e,a,floor,o.y1,stone,tile);
      } else civicWing(to,{...o,formal:Boolean(a)});
    }
    else if (style==='church') churchWall(to,{...o,tower:s.y1-s.y0>s.span*1.9 && s.area<260});
    else if (style==='stadium') seats.wall(to,{...o,s});
    else towerWall(to,o,s,{...o,f:wallLook(parts.tower,s,style),bare:s.span<2.4 && s.area<16 || o.y1-o.y0<2.6 || s.kind==='roof' || s.length<9 && s.area<90 && s.y1-s.y0>s.span*9});
  }
  // Shops, lobbies and service doors along the ground; windows above.
  function towerWall(to,o,s,v) {
    const {e,f}=v,H=v.y1-v.y0,len=v.s1-v.s0,podium=v.ground && H>7.5 && !v.bare && !(parts.masses && v.grade((v.s0+v.s1)/2)<v.y0-3.2)?Math.min(5.2,H*.4):0;
    if (!podium) {facadeWall(to,v);return;}
    const {side,role}=facing(p,e);
    const same=(p.f.seed&2)>0 || f.use==='medical' && f.clad===1;
    const code=f.style===3?WALL.concrete:[WALL.eifs,WALL.brick,WALL.panel,WALL.concrete][f.clad],baseCode=same?code:WALL.concrete,baseColour=same && f.style!==3?f.colour:STONES[p.f.seed%STONES.length];
    // A tenant is projected from the start of this exposed span, not the
    // parent wall's hidden corner behind the adjoining wing.
    const sub={...e,side,role,len,b:e.at(v.s0,0),a:e.at(v.s1,0),F:(t,y,q)=>e.F(t+v.s0,y,q),at:(t,q)=>e.at(t+v.s0,q)};
    streetLevel({sink:to,p,e:sub,y0:v.y0,podium,baseCode,baseColour,random:p.random,seed,s:{...f,frame:f.frame ?? [.06,.06,.06]},main:o.main,tile,top:v.y1});
    trim(to,e,v.s0-.1,v.s1+.1,v.y0+podium-.18,v.y0+podium+.16,0,.16,mix(baseColour,[.6,.58,.54],.3));
    const up={...v,y0:v.y0+podium,ground:false};
    facadeWall(to,up);
    const fh=f.floorH,levels=Math.max(1,Math.round((H-podium-1)/fh));
    if (f.style===4 && len>4 && f.clad!==1) piers(to,{...sub},v.y0+podium,v.y1-1,{...f});
    if (f.residential && f.style===8 && len>6 && H<75) towerBalconies(to,sub,v.y0+podium,(H-podium-(o.crown?(H>14?1:.7):0))/levels,levels,f,p.random);
  }
  roofs(sink,{...p,parts},list,walls,floor,frame,tile);
  if (parts.use==='campus') campusRoof(sink,p,p.campus,campusDecks(list,floor,style),{base:floor});
  if (!bay) nameOver(sink,p,list,walls,doors,floor);
  colliders(sink,p,list,floor,g,slabs);
  void ctx;
}
/** Does a gable stand on this wall and face the same way? */
function pediment(list,e,q,s) {
  const [x,z]=e.at((q.s0+q.s1)/2,-.4),[x2,z2]=e.at((q.s0+q.s1)/2,-3);
  return list.some(g=>g!==s && g.shape==='gabled' && Math.abs(g.y0-s.y1)<1.2 && g.y1-g.y0<9 && (within(g,x,z) || within(g,x2,z2)) && Math.abs(g.top.at(x,z)-g.top.eave)>g.rh*.5);
}
const wallLook=(f,s,style)=>{
  let {style:k,clad,colour}=f;
  if (s.wallF.glass) {k=3;clad=2;}
  else if (s.wall && !/^$/.test(s.wall)) colour=s.wallF.colour;
  if (s.wallF.metal && k!==3) clad=2;
  return {...f,style:style==='plain' && k===3 && !s.wallF.glass?1:k,clad,colour:s.wallF.glass?s.wallF.colour:colour};
};

function deckReturn(list,e,q,style) {
  if (q.b0<.5 || Math.abs(q.b0-q.b1)>.01) return 0;
  const [x,z]=e.at((q.s0+q.s1)*.5,.14);
  const lower=list.find(s=>s.top.kind==='flat' && Math.abs(s.y1-q.b0)<.05 && within(s,x,z));
  return lower?deckRim(lower,style):0;
}

/** One open deck in its coverings: by the blocks of a mall, by the wings of a very large mass, else whole. */
function coverings(p,parts,s,q,deck) {
  const colour=s.screen?scale(deck.colour,.58):deck.colour;
  return p.mall || p.wings && parts.masses && !s.screen && s.area>6000?tinted(p,q.outer,q.holes,colour):[{outer:q.outer,holes:q.holes,colour}];
}

function deckFinish(s,parts) {
  const fin=parts.finish,formal=parts.style==='classical',warm=formal && fin.pitched.colour[0]>fin.pitched.colour[2]*1.4;
  const base=s.deckColour ?? fin.painted ?? (warm?fin.pitched.colour:fin.flat);
  return {colour:s.deckColour || s.y1===parts.body?base:scale(base,s.y1<parts.body?.82:1.09),
    code:warm || fin.painted?ROOF.seam:parts.style==='tower' || parts.style==='plain'?ROOF.gravel:ROOF.membrane};
}

function towerCross(sink,p,s,floor) {
  if (p.worship?.top!=='cross' || s.shape!=='pyramidal' || s.rh<=6) return;
  const [x,z]=centroid(s.ring);
  cross(sink,(u,h,o)=>[x+u,h,z+o],floor+s.y1);
}

function passageRoof(sink,p,s,floor) {
  const y0=floor+s.foot+.22,y1=floor+s.y1,tint=p.finish.tint,deck=p.finish.roof.colour;
  mansard(sink,{ring:s.ring,y0,y1,roofY:y1-.55,over:.55,inset:Math.min(1.1,(y1-y0)*.72),
    seed:p.seed,frame:p.reg.frame,trim:rgb('#e6e2d8'),tint,deck});
}

/** Height of the highest flat deck at a place, or null. */
const deckAt=(list,floor,style)=>(x,z)=>{let y=null;for (const s of list) if (s.top.kind==='flat' && !s.seating && within(s,x,z)) y=Math.max(y ?? -Infinity,floor+s.y1-deckRim(s,style));return y;};
function roofs(sink,p,list,walls,floor,frame,tile) {
  const {parts,seed}=p,plant=[];
  list.forEach((s,i)=>{
    if (s.skirt) return passageRoof(sink,p,s,floor);
    if (s.finial || s.column || s.steps) return;
    if (s.seating) {seats.bowl(sink,s,floor,seed,tile);return;}
    if (s.top.kind==='loft') {
      loft(sink,s,s.top,floor,{...s.roofF,smoothStone:!s.roofF.metal},seed);
      if (s.cap) {capTop(sink,s,floor,list);return;}
      if (s.round && s.round.r>4.5 && s.rh>s.round.r*.45 && s.shape!=='cone') ribs(sink,s,s.top,floor,mix(s.roofF.colour,[.8,.78,.72],.18),s.roofF.metal);
      if (parts.style!=='tower' && !list.some(q=>q!==s && q.y0>s.y1-3 && within(q,...s.top.centre))) finial(sink,...s.top.centre,floor+s.y1-.2,floor+s.y1+Math.max(1.2,Math.min(4,s.span*.18)),Math.max(.09,s.span*.012),s.roofF.colour);
    } else if (s.pitch) pitchOver(sink,p,s,floor,list,parts.body);
    else if (s.top.kind!=='flat') {
      facets(sink,s.top,floor,s.roofF,seed,frame);
      towerCross(sink,p,s,floor);
    } else {
      const rim=deckRim(s,parts.style);
      const deck=deckFinish(s,parts),y=floor+s.y1-rim;
      for (const q of openDeck(list,i)) {
        const buf=sink.buf('bldgRoof');
        for (const k of coverings(p,parts,s,q,deck)) cap(buf,k.outer,k.holes,y,k.colour,[deck.code*256+seed],true,frame);
        if (buf.readDecks && (s.roofMat==='glass' || /penthouse|plant_room/.test(s.kind))) buf.readDecks.at(-1).plantRoom=true;
        if (s.area>160 && (parts.style==='tower' || parts.style==='plain' || parts.style==='stadium')) plant.push({...q,y});
      }
      if (rim>.1) for (const w of walls) if (w.solid===i) for (const q of w.spans) if (Math.abs(q.t0-s.y1)<.05 && Math.abs(q.t1-s.y1)<.05) {
        const e=w.edge,y=floor+s.y1,x=[FINISH.concrete,0],c=mix(s.wallF.colour,[.6,.58,.54],.3);
        polygon(sink.buf('bldgTrim','all',false),[e.F(q.s0,y),e.F(q.s1,y),e.F(q.s1,y,-.32),e.F(q.s0,y,-.32)],c,null,x);
        polygon(sink.buf('bldgWall','all',false),[e.F(q.s1,y-rim,-.32),e.F(q.s0,y-rim,-.32),e.F(q.s0,y,-.32),e.F(q.s1,y,-.32)],scale(c,.85),(_,k)=>[k%3?1:0,k<2?0:rim],[2,WALL.concrete*256+seed]);
        if (s.screen && q.s1-q.s0>.65) {
          const buf=sink.buf('bldgTrim'),metal=[FINISH.metal,0],len=q.s1-q.s0,n=Math.ceil(len/3.4);
          for (const t of [.15,.55,.95]) box(buf,e.F,q.s0,q.s1,y-rim*t-.09,y-rim*t+.09,-.61,.16,c,metal,'d');
          for (let j=0;j<n;j++) {
            const at=q.s0+(j+.5)*len/n;
            box(buf,e.F,at-.11,at+.11,y-rim,y,-.78,-.31,c,metal,'d');
          }
        }
      }
    }
  });
  if (parts.style==='stadium') seats.fittings(sink,p,list,floor,tile);
  if (p.mall) p.roofGlass=skylit(sink,p,deckAt(list,floor,parts.style));
  let left=12;
  for (const d of plant.sort((a,b)=>b.y-a.y)) {
    left-=emitPlant(sink,p,d,frame,left);
    if (!left) break;
  }
  // Undersides of what stands clear of the ground.
  list.forEach((s,i)=>{
    if (s.foot<2 || s.finial) return;
    for (const q of openDeck(list,i,false)) cap(sink.buf('bldgTrim'),q.outer,q.holes,floor+s.foot,scale(s.wallF.colour,.62),[FINISH.concrete,0],false);
  });
  void tile;
}

/** Where a roof of a part stands over the next by a storey or more, the wall between has the windows of that side, from above the lower roof up to its own eave. */
function innerWall(sink,p,s,F,[nx,nz],s0,s1,lo,hi,floor,body) {
  const e={nx,nz,len:s1,F:(t,y,o=0)=>F(t,y-floor,o),at:(t,o=0)=>{const [x,,z]=F(t,0,o);return [x,z];}};
  const layout=campusSpan(p,{e,s0,s1,y0:floor+lo,y1:floor+hi,floor,ground:false,crown:true,doors:null,q:{side:{y0:0,y1:hi,ground:true,len:s1-s0},roofed:true}},{role:'side',body,main:false,s});
  if (!layout.fields.some(f=>f.style!=null)) return false;
  drawCampusWall(sink,e,s0,floor,layout,p.seed);
  return true;
}

/** The roof of a part that has one by the rules for whole buildings, with its boards and gutters; what its wings leave open of the outline is a low deck. */
export function pitchOver(sink,p,s,floor,list,body) {
  const {solids,eave}=s.pitch,{frame}=s.top,place=placement(frame,floor),seed=p.seed,main=!list.some(q=>q.pitch && q.area>s.area);
  // The small gables of an old hall, over the largest of its roofs, where no taller part stands before them.
  const dormers=main && p.parts.use==='campus'?attic(p,{solids}).filter(d=>{const o=(d.near+1)*(d.s<2?1:-1),[x,z]=frame.world(...(d.s%2?[d.c,o]:[o,d.c]));return !list.some(q=>q!==s && within(q,x,z) && q.top.at(x,z)>d.eave-1.6);}):[],all=[...solids,...dormers.map(d=>d.solid)];
  if (s.area-solids.reduce((n,w)=>n+(w.rect[2]-w.rect[0])*(w.rect[3]-w.rect[1]),0)>.5) cap(sink.buf('bldgRoof'),s.ring,s.holes,floor+eave-.04,[.4,.39,.37],[ROOF.membrane*256+p.seed],true,frame);
  emitRoof(sink,{place,solids:all,style:p.campus?p.style:pitchStyle(p),seed,fascia:.22,flush:true});
  // The walls of the outline are drawn with the parts; here only those where one of its own roofs stands over the next, and under small gables.
  if (all.length>1) gableWalls(sink,place,{solids:all,eave},{code:s.wallF.code,colour:s.wallF.colour,seed,roof:p.campus?p.style:pitchStyle(p)},(k,u,v)=>k>=solids.length || inside(...frame.world(u,v),s.ring),
    p.parts.use==='campus'?(k,line,s0,s1,lo,hi)=>k<solids.length && s1-s0>2.2 && innerWall(sink,p,s,place.face(line),frame.dir(line.nu,line.nv),s0,s1,lo,hi,floor,body):null);
  if (dormers.length) drawDormers(sink,p,floor,dormers);
  if (main && p.campus) roofTops(sink,p,floor,{solids,eave},frame,(x,z,y)=>!list.some(q=>q!==s && within(q,x,z) && q.top.at(x,z)>y));
}
/** The sides of a hall under one great shell: glass from a low sill up to the curve, and the edge of the shell over it. */
function underShell(sink,p,{edge:e,spans},s,floor,base) {
  const glass=p.campus?.glass ?? [.16,.2,.23],sill=.45,fh=2.9,x=[fh,20,1.6,3*256+p.seed],edge=mix(s.roofF.colour,[.75,.74,.7],.5);
  for (const q of spans) {
    const lo=floor+Math.max(q.b0,q.b1)+(q.ground?sill:0),n=Math.max(1,Math.round((q.s1-q.s0)/1.6)),t0=floor+q.t0,t1=floor+q.t1;
    panel(sink,e,q.s0,q.s1,q.ground?base:floor+q.b0,q.ground?base:floor+q.b1,Math.min(lo,t0),Math.min(lo,t1),{code:WALL.concrete,colour:[.5,.49,.46]},{floor,seed:p.seed});
    const pts=[[0,lo],[n,lo],[n,Math.max(lo,t1)],[0,Math.max(lo,t0)]];
    if (pts[2][1]-lo>.1 || pts[3][1]-lo>.1) polygon(sink.buf('bldgFacade'),pts.map(([u,y])=>e.F(q.s0+(q.s1-q.s0)*u/n,y)),glass,(_,i)=>[pts[i][0],pts[i][1]-floor],x);
    polygon(sink.buf('bldgTrim'),[e.F(q.s0,t0-.38,.5),e.F(q.s1,t1-.38,.5),e.F(q.s1,t1+.03,.5),e.F(q.s0,t0+.03,.5)],edge,null,[FINISH.concrete,0]);
    polygon(sink.buf('bldgTrim'),[e.F(q.s0,t0+.03,.5),e.F(q.s1,t1+.03,.5),e.F(q.s1,t1+.03,-.05),e.F(q.s0,t0+.03,-.05)],edge,null,[FINISH.concrete,0]);
  }
}
/** What stands on a cap: the lantern the survey met there, glazed under a little dome of the same roof; a band of stone at the foot of a dome. */
function capTop(sink,s,floor,list) {
  const {x,z,r,lantern,k}=s.cap,top=floor+s.y1,T=sink.buf('bldgTrim'),stone=[.78,.75,.68],colour=s.roofF.colour;
  // No band where a roof beside it reaches over the foot.
  if (k && s.round && !s.ring.some(([a,b])=>{const q=1+.5/r,u=x+(a-x)*q,v=z+(b-z)*q;return list.some(o=>o!==s && within(o,u,v) && o.top.at(u,v)>s.top.eave-.4);})) {const e=floor+s.top.eave;post(T,x,z,e-.5,e+.12,s.round.r+.28,s.round.r+.28,s.ring.length,stone,[FINISH.concrete,0],true);}
  if (!(lantern>s.y1+1)) return;
  const h=Math.min(6,floor+lantern-top),q=Math.min(1.9,Math.max(.8,r*.17)),hi=top+h*.66;
  post(T,x,z,top-.5,top+.25,q*1.15,q*1.15,12,stone,[FINISH.concrete,0],true);
  post(T,x,z,top+.25,hi,q*.86,q*.86,12,[.16,.19,.21],[FINISH.metal,0],false);
  for (let i=0;i<8;i++) {const a=i/8*TURN;post(T,x+Math.cos(a)*q*.95,z+Math.sin(a)*q*.95,top+.2,hi,.11,.11,5,stone,[FINISH.concrete,0],false);}
  post(T,x,z,hi,hi+.22,q*1.15,q*1.15,12,stone,[FINISH.concrete,0],true);
  post(T,x,z,hi+.22,floor+lantern,q,.06,12,colour,[s.roofF.metal?FINISH.metal:FINISH.concrete,0],true);
}
const TURN=Math.PI*2;
function supportPost(sink,s,floor,tile,fin,style,stone) {
  const [x,z]=centroid(s.ring),r=s.round?.r ?? Math.sqrt(s.area/Math.PI)*.9,y0=Math.min(floor+s.foot,tile.height(x,z))-.2;
  if (style==='classical' && s.span<2.2) column(sink,x,z,y0,floor+s.y1,Math.max(.22,r*.82),s.wall?s.wallF.colour:stone,12);
  else if (s.round) post(sink.buf('bldgTrim'),x,z,y0,floor+s.y1,r,r,14,s.wallF.colour,[FINISH.concrete,0],true);
  else for (const e of ringEdges(s.ring)) panel(sink,e,0,e.len,y0,y0,floor+s.y1,floor+s.y1,s.wallF,{floor,seed:7});
  if (!s.round) cap(sink.buf('bldgTrim'),s.ring,[],floor+s.y1,s.wallF.colour,[FINISH.concrete,0],true);
}
function postsUnder(sink,s,list,floor,tile,fin,style,stone) {
  const classical=style==='classical' || style==='church',H=s.y0,r=classical?Math.max(.3,Math.min(.62,H/17)):.3,done=[];
  for (const e of ringEdges(s.ring)) {
    if (e.len<1.2) continue;
    const n=Math.max(1,Math.round(e.len/(classical?3.6:6.5)));
    for (let i=0;i<=n;i++) {
      const [x,z]=e.at(Math.max(.5,Math.min(e.len-.5,e.len*i/n)),-.75);
      if (done.some(q=>Math.hypot(q[0]-x,q[1]-z)<1.6) || list.some(q=>q!==s && q.y0<1 && q.y1>2 && (within(q,x,z) || edgeDistance(x,z,q.ring)<.8))) continue;
      if (/road|parking|driveway/.test(tile.surfaceAt?.(x,z) ?? '')) continue;
      done.push([x,z]);
      const y0=tile.height(x,z)-.2;
      if (classical) column(sink,x,z,y0,floor+H,r,stone,12);
      else post(sink.buf('bldgTrim'),x,z,y0,floor+H,r,r,10,mix(s.wallF.colour,[.5,.49,.47],.5),[FINISH.concrete,0],false);
      sink.colliders.push({type:'cylinder',x,z,r,y0,y1:floor+H,kind:'post'});
    }
  }
}
function entrance(sink,e,d,floor,fin,style,stone,tile,s) {
  const y=floor+d.y,h=Math.min(d.h,s.y1-d.y-1);
  if (h<2.2) return;
  pane(sink,e.F,d.s,y,d.w,h,style==='church'?OPEN.entrance:OPEN.entrance,style==='church' || style==='classical'?fin.door:[.06,.06,.06],p255(d.s),.35);
  if (style==='tower' || style==='plain') {
    trim(sink,e,d.s-d.w*.9,d.s+d.w*.9,y+h+.1,y+h+.4,0,1.9,[.08,.08,.08],{finish:FINISH.metal});
    return;
  }
  for (const k of [-1,1]) trim(sink,e,d.s+k*(d.w/2+.22)-.2,d.s+k*(d.w/2+.22)+.2,y-.1,y+h+.1,0,.2,stone,{skip:'bd'});
  trim(sink,e,d.s-d.w/2-.6,d.s+d.w/2+.6,y+h+.08,y+h+.5,0,.4,stone);
}
const p255=v=>Math.abs(Math.round(v*31))&255;
function nameOver(sink,p,list,walls,doors,floor) {
  const name=ownName(p);
  if (!name || p.parts.style==='church' || p.parts.masses) return;
  for (const [w,ds] of doors) {
    const s=list[w.solid],d=ds.find(q=>q.main);
    if (w.sign) {
      // Carved along the frieze, on a smooth run of it.
      const q=w.sign;
      lettering(sink,w.edge.F,q.s,q.y+q.h*.12,q.h*.75,name,against(q.backing,[.13,.12,.11]),q.w,q.o,.1);return;
    }
    if (!d || w.edge.len<8 || s.y1-d.y-d.h<1.6) continue;
    nameBoard(sink,w.edge,{s:d.s,w:Math.max(3,d.w*1.8),y:floor+d.y+d.h+.38,o:1.9},name,[.08,.08,.085],.45);
    return;
  }
}
function colliders(sink,p,list,floor,g,slabs) {
  let n=0;
  for (const s of list) {
    if (s.steps || s.finial || s.area<.6 || n>150) continue;
    const ground=s.foot<.05,top=floor+(s.top.kind==='flat'?s.y1:s.top.eave+s.rh*(s.top.kind==='loft'?.6:.3));
    n++;
    if (s.seating) {seats.colliders(sink,s,floor,g);continue;}
    if (s.column && s.round) sink.colliders.push({type:'cylinder',x:s.round.x,z:s.round.z,r:s.round.r,y0:g.lo-1,y1:floor+s.y1,kind:'post'});
    else if (s.holes.length) for (const ring of courtPrisms(s.ring,s.holes)) sink.colliders.push({type:'prism',ring,y0:ground?g.lo-1:floor+s.foot,y1:top,kind:'building'});
    else if (s.top.kind==='loft') {
      // A dome narrows as it rises.
      const [cx,cz]=s.top.centre,body=ground?g.lo-1:floor+s.foot;
      sink.colliders.push({type:'prism',ring:s.ring.map(q=>q.slice()),y0:body,y1:floor+s.top.eave+s.rh*.45,kind:'building'});
      for (const [k,a,b] of [[.82,.45,.78],[.5,.78,.98]]) if (s.span*k>1) sink.colliders.push({type:'prism',ring:s.ring.map(([x,z])=>[cx+(x-cx)*k,cz+(z-cz)*k]),y0:floor+s.top.eave+s.rh*a,y1:floor+s.top.eave+s.rh*b,kind:'building'});
    }
    else sink.colliders.push({type:'prism',ring:s.ring.map(q=>q.slice()),y0:ground?g.lo-1:floor+s.foot,y1:top,kind:'building'});
  }
  for (const q of slabs) sink.colliders.push({type:'prism',ring:q.ring,y0:g.lo-1,y1:q.y,kind:'steps'});
}



export {samples,grid,FADE,STONE};
