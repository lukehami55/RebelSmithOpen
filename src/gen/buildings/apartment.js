// Apartment buildings of two to seven floors: walk-ups, garden apartments, walks along the front, open stair bays, new blocks over a
// lobby or shops (flats.js says which, and how a wall is divided). Pitched or flat roofs.
import {courtyards,ringEdges,flatRoof,copingEdge,rooftopUnits} from './flat.js';
import {emitRoof,placement,wallPolygon,FADE,cornerBoards} from './shell.js';
import {pitchedSolids,raisedDecks,slopesSeen,flatMeasured} from './massroof.js';
import {mappedForm} from './roof.js';
import {wallFaces,runs} from './faces.js';
import {pane,casing,dripTrim,OPEN,MUNTIN} from './openings.js';
import {flatBays,flatRelief,lowerFloors,walkAt} from './flats.js';
import {cantedBay} from './fronts.js';
import {cornice} from './residential.js';
import {fireEscape} from './upstairs.js';
import {flight} from './stairs.js';
import {gradeAlong,neighbourClearance} from './site.js';
import {railing,steps} from './porch.js';
import {box,polygon} from './mesh.js';
import {WALL,FINISH,rgb,scale,mix,ROOF} from './style.js';
import {groundAtFront} from './retail.js';
import {offset,clip,inside} from './poly.js';

const STOREY=2.95;

/** Solids of a pitched roof over the wings, or null for a flat one. */
function pitched(p,eave) {
  const {reg,district,obs,finish}=p,span=Math.min(reg.box[2]-reg.box[0],reg.box[3]-reg.box[1]);
  const form=!obs?.good && mappedForm(p.b);
  if (obs?.good) {if (obs.flat) return null;}
  else if (form==='flat' || form && p.b.holes?.length) return null;
  else if (!form) {
    const flatChance={florida:.25,desert:.45,california:.45,texas:.2,south:.2,northeast:.55,northwest:.4,midwest:.42}[district.group];
    if (p.flats.type==='walkup' && p.flats.head==='cornice' || finish.flatChance<flatChance*({urban:3,breezeway:.35,corridor:.7,gallery:1.3}[p.flats.type] ?? 1) || p.massing.storeys>4 || span>26) return null;
  }
  const s=obs?.good && obs.pitch>6?Math.tan(Math.min(50,obs.pitch)*Math.PI/180):district.pitch;
  const solids=pitchedSolids(p,{eave:obs?.good?Math.max(2.5,obs.eave-p.lift+s*.2):eave,slope:s,hip:finish.hip,maxRise:obs?.good?9:3.4});
  // Wings that fit the outline only loosely: as far as the survey bears them out.
  return solids?.loose && !slopesSeen(p,{solids,eave:Math.min(...solids.map(q=>q.eave))},obs.ground+p.lift)?null:solids;
}

/** Massing of an apartment house that stands on `floor`. */
export function apartmentSolids(p,floor) {
  const good=p.obs?.good,wall=good?p.obs.flat?flatMeasured(p,floor):p.obs.eave-p.lift:0,storeys=p.massing.storeys,ST=good?Math.max(2.6,Math.min(3.5,(wall-.1)/storeys)):STOREY,H=storeys*ST;
  const eave=good && p.obs.flat?Math.max(2.8,wall):H+.15,solids=pitched(p,eave);
  return {solids,eave,ST,H,storeys,top:solids?eave:eave+.55};
}

const METAL=[FINISH.metal,0],CONC=[FINISH.concrete,0],PAINT=[FINISH.paint,0],WOOD=[FINISH.wood,0],TIMBER=rgb('#8c7a64'),SLAB=rgb('#9a968f'),STONE=rgb('#b8ad98');
// What is thin or lies deep in a stair hall goes at the distance where eaves lose their detail (sink.near).
const far=x=>[x[0],FADE.eave];
const cutLeft=(p,s)=>clip(p,1,0,-s),cutRight=(p,s)=>clip(p,-1,0,s);
/** A wall without its holes [{s0,s1,y0,y1}]: convex pieces. */
function around(pts,holes) {
  let parts=[pts];
  for (const h of holes) parts=parts.flatMap(p=>{
    const mid=cutRight(cutLeft(p,h.s0),h.s1);
    return [cutRight(p,h.s0),cutLeft(p,h.s1),clip(mid,0,1,-h.y1),clip(mid,0,-1,h.y0)].filter(q=>q.length>2);
  });
  return parts;
}
// Walls of a recess, from outside: the one that faces right, the one that faces left, the back.
const toRight=(F,s)=>(t,y,e=0)=>F(s+e,y,-t),toLeft=(F,s,d)=>(t,y,e=0)=>F(s-e,y,t-d),atBack=(F,d)=>(t,y,e=0)=>F(t,y,e-d);

export function buildApartment(sink,p,tile,ctx) {
  const {reg,style,random,seed,flats:look}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p);
  const floor=Math.max(groundAtFront(tile,edges,g)+.16,g.hi-.9),{solids,eave,ST,storeys}=apartmentSolids(p,floor),base=g.lo-.5;
  const {pal,roof}=p.finish,place=placement(reg.frame,floor),st={...style,roofCode:solids?style.roofCode:ROOF.membrane};
  const parapet=.55,top=solids?eave:eave+parapet,cut=lowerFloors(look,storeys),split=pal.lower===pal.upper?undefined:ST*cut-.08;
  const bands=(k=1)=>[{to:-.1,code:WALL.concrete,colour:style.foundation},{to:split,code:pal.lower.code,colour:scale(pal.lower.colour,k)},{code:pal.upper.code,colour:scale(pal.upper.colour,k)}];
  const runsList=[],faces=solids?wallFaces(solids):[];
  if (solids) for (const f of faces) for (const r of runs(f)) {
    const l=f.line,at=(s,o=0)=>reg.frame.world(l.u+l.ru*s+l.nu*o,l.v+l.rv*s+l.nv*o),[nx,nz]=reg.frame.dir(l.nu,l.nv);
    runsList.push({F:place.face(l),at,s0:r.s0,s1:r.s1,topAt:r.topAt,nx,nz,face:f,role:f.side===p.front?'front':f.side===(p.front+2)%4?'rear':'side'});
  }
  else for (const e of edges) runsList.push({F:(s,y,o=0)=>e.F(s,floor+y,o),at:e.at,s0:0,s1:e.len,topAt:()=>top,nx:e.nx,nz:e.nz,e,role:e.role==='other'?'side':e.role});
  for (const r of runsList) layout(r);

  if (solids) {
    for (const f of faces) {
      const F=place.face(f.line),holes=runsList.filter(r=>r.face===f).flatMap(r=>r.holes);
      for (const q of f.spans) {
        const b0=q.ground?base-floor:q.b0-.06,b1=q.ground?base-floor:q.b1-.06;
        const pts=[[q.s0,b0],[q.s1,b1],[q.s1,q.t1-.015],[q.s0,q.t0-.015]].filter((v,i,a)=>Math.hypot(v[0]-a[(i+3)%4][0],v[1]-a[(i+3)%4][1])>1e-4);
        for (const part of around(pts,holes)) wallPolygon(sink,F,part,t=>q.t0+(q.t1-q.t0)*(t-q.s0)/Math.max(1e-6,q.s1-q.s0),bands(),seed,f.line.u*f.line.ru+f.line.v*f.line.rv);
      }
    }
    emitRoof(sink,{place,solids,style:st,seed,fascia:.2});
    if (pal.upper.code===WALL.lap) cornerBoards(sink,place,faces,solids,style,{base:pal.lower===pal.upper?0:ST*cut});
  } else {
    flatRoof(sink,{ring,holes:p.b.holes ?? [],y:floor+eave,parapet,code:roof.code,colour:roof.colour,coping:rgb('#55504a'),seed,frame:reg.frame,inner:scale(pal.upper.colour,.8)});
    courtyards(sink,p.b.holes,{y0:base,floor,top:floor+eave,code:pal.upper.code,colour:pal.upper.colour,seed,facade:{floorH:ST,bay:3.2,style:0+(pal.upper.code===WALL.brick?16:0)}});
    rooftopUnits(sink,p,ring,floor+eave,random,{per:190,max:12,size:.75,avoid:p.b.part?[]:raisedDecks(sink,p,{y0:floor+eave,code:pal.upper.code,colour:pal.upper.colour,roof})});
    for (const r of runsList) {
      for (const part of around([[0,base-floor],[r.s1,base-floor],[r.s1,top],[0,top]],r.holes)) wallPolygon(sink,r.F,part,()=>top,bands(),seed,0);
      if (look.head==='cornice') cornice(sink,r.e,floor+top,r.role==='front',look.pattern?rgb('#6f6a5c'):style.trim,r.role!=='front');
      else copingEdge(sink,r.e,floor+top,look.type==='walkup'?STONE:rgb('#55504a'));
    }
    if (look.head==='mansard') mansard();
  }

  const brick=pal.lower.code===WALL.brick,frame=look.type==='urban'?rgb('#2b2d2f'):look.type==='garden' || look.type==='gallery' || look.type==='block'?(look.pattern?rgb('#5b5348'):[.62,.62,.6]):style.frame;
  const muntin=look.type==='walkup'?(look.pattern===1?MUNTIN:0):look.type==='breezeway' && look.near?MUNTIN:0;
  const railTone=look.rail==='wood'?(look.pattern?TIMBER:style.trim):look.type==='breezeway' && look.pattern?style.trim:rgb('#26282a');
  const wallAt=y=>split!==undefined && y>=split?pal.upper:pal.lower,trimOf=c=>c.code===WALL.brick || c.code===WALL.stone?['sill',[.5,.47,.42]]:c.code===WALL.stucco || c.code===WALL.eifs || c.code===WALL.panel?['none',style.trim]:['board',style.trim];
  for (const r of runsList) dress(r);
  sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:floor+top,kind:'building'});

  /** What stands in one stretch of wall, and which parts of it are open. */
  function layout(r) {
    const len=r.s1-r.s0;
    r.bays=[];r.holes=[];
    if (len<2.2) return;
    const m=r.at((r.s0+r.s1)/2);
    r.room=neighbourClearance(ctx,p.id,m[0],m[1],r.nx,r.nz,5);
    if (r.room<1.5) return;
    r.grade=(s,o=.4)=>{const [x,z]=r.at(s,o);return tile.height(x,z)-floor;};
    // Pitched wings use their own wall origins: the walk is projected on the stretch that shows.
    r.bays=flatBays(look,len,{role:r.role,at:r.role==='front'?walkAt(p,...m,r.nx,r.nz,len):null}).map(b=>({...b,s:b.s+r.s0,floors:floorsAt(r,b.s+r.s0)}));
    r.relief=solids || r.room<3?[]:flatRelief(look,r.bays.map(b=>({...b,s:b.s-r.s0})),len).map(q=>({...q,s0:q.s0+r.s0,s1:q.s1+r.s0}));
    const deep=(s,w,d)=>[-w/2,w/2].every(k=>{const [x,z]=r.at(s+k,-d-.5);return inside(x,z,ring) && !(p.b.holes ?? []).some(h=>inside(x,z,h));});
    for (const b of r.bays) {
      if (!b.floors) continue;
      const high=b.floors*ST-.4,low=r.grade(b.s);
      if (b.kind==='hall' && look.hall==='open' && low<.3) {
        const d=[4.3,1.6].find(v=>deep(b.s,b.w,v));
        if (d) r.holes.push(b.well={s0:b.s-b.w/2,s1:b.s+b.w/2,y0:-.02,y1:high,d,stairs:d>4});
      } else if (b.kind==='living' && look.balcony==='recess' && low<.3 && b.w>=2.9 && !(r.relief.some(q=>b.s>q.s0 && b.s<q.s1)) && deep(b.s,b.w,1.5)) {
        const w=Math.min(b.w-.5,3.4);
        r.holes.push(b.well={s0:b.s-w/2,s1:b.s+w/2,y0:look.shops?ST-.02:-.02,y1:high,d:1.45});
      }
    }
  }
  /** Floors with a wall over their windows here. */
  function floorsAt(r,s) {
    const h=Math.min(r.topAt(Math.max(r.s0,s-1)),r.topAt(Math.min(r.s1,s+1)));
    return Math.max(0,Math.min(storeys,Math.floor((h-2.25)/ST)+1));
  }

  function dress(r) {
    if (!r.bays.length) return;
    const walk=look.type==='gallery' && r.role==='front' && r.s1-r.s0>9 && r.room>=3 && storeys>1;
    if (walk) gallery(r);
    const out=r.relief.map(q=>({...q,F:(s,y,o=0)=>r.F(s,y,o+.55),finish:pal.accents?.[q.i%pal.accents.length] ?? pal.upper}));
    for (const q of out) project(r,q);
    for (const [i,b] of r.bays.entries()) {
      const relief=out.find(q=>b.s>q.s0 && b.s<q.s1);
      if (b.kind==='hall') {hall(r,b);continue;}
      if (b.well) {loggia(r,b,i);continue;}
      const low=r.grade(b.s),stack=b.kind==='living' && !walk && r.room>=3 && !relief && b.floors>1 && b.w>2.6?look.balcony ?? (look.type==='walkup' && r.role==='rear' && p.district.group==='midwest'?'stack':null):null;
      const sun=look.bay && b.kind==='living' && r.role==='front' && r.room>=3 && b.w>2.7 && low<1;
      if (sun) {sunporch(r,b);continue;}
      for (let k=0;k<b.floors;k++) {
        const y=k*ST+.02,F=relief && k>0?relief.F:r.F,wall=relief && k>0?relief.finish:wallAt(y+1),[trim,tone]=trimOf(wall),unit=(seed+i*29+k*67)&255,deep=wall.code===WALL.brick?.11:.07;
        if (low>y+.35) continue;
        sink.claims.storey=k;
        if (k===0 && look.shops && r.role==='front') {
          pane(sink,F,b.s,Math.max(.06,low+.05),b.w-.5,2.5,OPEN.store,frame,unit,.16);
          continue;
        }
        if (b.kind==='door') {
          pane(sink,F,b.s,y,.95,2.05,OPEN.door,look.pattern===1?rgb('#7a3a2c'):look.pattern?rgb('#39505a'):style.door,unit,.1);
          casing(sink,F,b.s,y,.95,2.05,{kind:trim==='board'?'board':'none',colour:tone,door:true});
          continue;
        }
        if (stack) {
          pane(sink,F,b.s,y,Math.min(2.3,b.w-.5),2.08,OPEN.patio,frame,unit,.1);
          casing(sink,F,b.s,y,Math.min(2.3,b.w-.5),2.08,{kind:trim==='board'?'board':'none',colour:tone,door:true});
          balcony(r,{s:b.s,y,k,w:Math.min(b.w*.96,3.9),wood:stack==='stack',last:k===b.floors-1});
          continue;
        }
        const q=look.window,small=b.kind==='bath',big=b.kind==='living',ww=small?(look.type==='walkup'?.72:.85):Math.min(b.w-.5,big?Math.max(q.w,look.type==='walkup'?1.9:2.2):q.w),hh=small?Math.min(1.05,q.h):q.h,yy=y+q.sill+(small?q.h-hh:0);
        if (low>yy-.2 || ww<.5) continue;
        const kind=small?OPEN.small:big?(look.type==='walkup'?OPEN.pair:look.type==='block'?OPEN.triple:OPEN[q.kind]):OPEN[q.kind];
        pane(sink,F,b.s,yy,ww,hh,kind+(small?0:muntin),frame,unit,deep);
        casing(sink,F,b.s,yy,ww,hh,{kind:trim,colour:tone});
        // The sleeve of the air conditioner under the window, in the walls of the fifties to the seventies.
        if (big && look.type==='block' && look.pattern===0 && low<y-.1) pane(sink,F,b.s,y+.24,.95,.42,OPEN.louver,[.42,.41,.38],unit,.03);
      }
      sink.claims.storey=0;
    }
    if (look.type==='walkup') old(r);
  }

  /** Stone at the foot of an old front and between its floors, and iron on the fire side. */
  function old(r) {
    if (r.role!=='front' || !brick) return;
    const b=sink.buf('bldgTrim'),free=r.bays.filter(q=>q.kind!=='hall'),len=r.s1-r.s0;
    for (const y of look.near?[ST-.42]:[ST-.42,(storeys-1)*ST+.42]) if (r.bays.every(q=>q.floors*ST>y+1.5)) box(b,r.F,r.s0,r.s1,y,y+.2,0,.05,STONE,CONC,'blr');
    if (p.district.group==='northeast' && storeys>2 && !look.bay && len>9 && free.length>2) {
      const q=free[look.seed%free.length];
      if (r.grade(q.s)<1) fireEscape(sink,(s,y,o)=>r.F(s,y,o),{s:q.s,width:Math.min(3.4,q.w),floors:q.floors-1,sill:j=>(j+1)*ST+look.window.sill,foot:ST*.6,seed});
    }
  }

  /** A stack of sun rooms before the wall, canted or square. */
  function sunporch(r,b) {
    const w=Math.min(b.w-.2,3.5),y1=b.floors*ST+(solids?-.12:.2),floors=Array.from({length:b.floors},(_,k)=>({y:k*ST,sill:.7,head:2.3}));
    if (look.bay==='canted') cantedBay({sink,F:r.F,s:b.s,w,depth:.85,y0:base-floor,top:y1,style:{...style,muntins:Boolean(muntin)},seed,floors,win:{tall:1.6,living:'triple'},roof:false,code:pal.lower.code,colour:pal.lower.colour});
    else {
      const q={s0:b.s-w/2,s1:b.s+w/2,y0:base-floor,y1,d:1.1,finish:pal.lower,F:(s,y,o=0)=>r.F(s,y,o+1.1)};
      project(r,q);
      for (const f of floors) {
        pane(sink,q.F,b.s,f.y+.72,w-.7,1.55,OPEN.triple+muntin,style.frame,(seed+f.y*9)&255,.11);
        casing(sink,q.F,b.s,f.y+.72,w-.7,1.55,{kind:'sill',colour:STONE});
        for (const G of [(t,y,e=0)=>r.F(q.s0-e,y,t),(t,y,e=0)=>r.F(q.s1+e,y,1.1-t)]) pane(sink,G,.55,f.y+.72,.66,1.55,OPEN.hung,style.frame,(seed+f.y*9)&255,.1);
      }
    }
    const b2=sink.buf('bldgTrim');
    for (const f of floors) box(b2,r.F,b.s-w*.2,b.s+w*.2,f.y+.42,f.y+.58,0,look.bay==='canted'?.9:1.15,STONE,CONC,'b');
  }

  /** A part of the front that stands before the rest: its face, two returns, a lid and a floor. */
  function project(r,{s0,s1,finish,d=.55,y0=ST-.12,y1=top+.4}) {
    const F=r.F,b=sink.buf('bldgTrim'),one=[{code:finish.code,colour:finish.colour}],face=(G,len)=>wallPolygon(sink,G,[[0,y0],[len,y0],[len,y1],[0,y1]],()=>y1,one,seed,0),back=y1>top?.3:0;
    face((t,y)=>F(s0+t,y,d),s1-s0);
    face((t,y)=>F(s0,y,t-back),d+back);face((t,y)=>F(s1,y,d-t),d+back);
    if (back) face((t,y)=>F(s1-t,y,-back),s1-s0);
    polygon(b,[F(s0,y0,0),F(s1,y0,0),F(s1,y0,d),F(s0,y0,d)],scale(finish.colour,.7),null,PAINT);
    polygon(b,[F(s0,y1,d),F(s1,y1,d),F(s1,y1,-back),F(s0,y1,-back)],scale(finish.colour,.8),null,METAL);
    // No collider of its own: it starts a storey up, and as a thing apart it would come down whole where a blast should bite a hole.
  }

  /** Hollow in the wall: two sides, a back and a ceiling. */
  function hollow(r,{s0,s1,y0,y1,d}) {
    const face=(G,len)=>wallPolygon(sink,G,[[0,y0],[len,y0],[len,y1],[0,y1]],()=>y1,bands(.92),seed,0);
    face(toRight(r.F,s0),d);face(toLeft(r.F,s1,d),d);face((t,y,e=0)=>atBack(r.F,d)(s0+t,y,e),s1-s0);
    polygon(sink.buf('bldgTrim'),[r.F(s0,y1,-d),r.F(s1,y1,-d),r.F(s1,y1,0),r.F(s0,y1,0)],scale(pal.upper.colour,.75),null,PAINT);
  }

  function hall(r,b) {
    const w=b.well;
    if (!w) {
      if (look.hall==='lobby' || look.hall==='none') {if (look.type!=='gallery' || storeys<2 || r.room<3) lobby({sink,r,s:b.s,grade:r.grade,style,seed,pal,floor});}
      else entrance(r,b);
      for (let k=1;k<b.floors;k++) {
        // The stair behind it is lit between the floors.
        const y=look.hall==='closed'?(k-.5)*ST+.95:k*ST+.77;
        if (r.grade(b.s)>y-.2 || y<2.75 && look.hall==='closed' && k===1 && ST<2.75) continue;
        pane(sink,r.F,b.s,y,look.type==='walkup'?1:1.35,1.35,look.type==='block'?OPEN.slider:OPEN.small,frame,(seed+k*31)&255,.08);
      }
      return;
    }
    const {s0,s1,d}=w,F=r.F,T=sink.buf('bldgTrim'),mid=(s0+s1)/2,N=sink.near('bldgTrim',FADE.eave),xn=[FINISH.concrete,FADE.eave],tone=rgb('#8f8b84');
    hollow(r,w);
    step(r,b.s,(s1-s0)/2-.05);
    polygon(T,[F(s0,0,0),F(s1,0,0),F(s1,0,-d),F(s0,0,-d)],SLAB,null,CONC);
    const land=w.stairs?1.25:d;
    for (let k=0;k<b.floors;k++) {
      const y=k*ST;
      sink.claims.storey=k;
      if (k) {box(T,F,s0,s1,y-.2,y,-d,land-d,SLAB,CONC,'blr');sink.claims.stand((s,h,o=0)=>F(s,h,o-d),s0,s1,land,y);}
      for (const [G,t] of [[toRight(F,s0),d-.62],[toLeft(F,s1,d),.62]]) {
        pane(sink,G,t,y+.01,.92,2.05,OPEN.door,style.door,(seed+k*7)&255,.06);
        casing(sink,G,t,y+.01,.92,2.05,{kind:'board',colour:style.trim,door:true});
      }
      sink.claims.storey=0;
      if (!w.stairs) {if (k) guard(r,s0,-.08,s1,-.08,y);continue;}
      if (k===b.floors-1) {guard(r,s0,land-d,s1,land-d,y,false);continue;}
      // Two flights a floor: up toward the street to a half landing in the opening, and back.
      const half=y+ST/2,o1=land-d,o0=-1.15,n=8,rise=ST/2/n,run=(o0-o1)/n;
      box(T,F,s0,s1,half-.18,half,o0,-.06,SLAB,CONC,'lr');
      guard(r,s0,-.1,s1,-.1,half);
      for (const [a,c,y0,up] of [[s0+.06,mid-.06,y,1],[mid+.06,s1-.06,half,-1]]) {
        const yo=o=>up>0?y0+(o-o1)/(o0-o1)*ST/2:y0+(o0-o)/(o0-o1)*ST/2;
        polygon(N,[F(a,yo(o1)-.28,o1),F(c,yo(o1)-.28,o1),F(c,yo(o0)-.28,o0),F(a,yo(o0)-.28,o0)],scale(tone,.7),null,xn);
        polygon(N,[F(a,yo(o0)-.02,o0),F(c,yo(o0)-.02,o0),F(c,yo(o1)-.02,o1),F(a,yo(o1)-.02,o1)],tone,null,xn);
        for (const [s,k2] of [[a,-1],[c,1]]) {const q=[F(s,yo(o1)-.28,o1),F(s,yo(o0)-.28,o0),F(s,yo(o0)+.04,o0),F(s,yo(o1)+.04,o1)];polygon(N,k2>0?q.reverse():q,scale(tone,.85),null,xn);}
        for (let i=0;i<n;i++) {
          const oa=up>0?o1+i*run:o0-i*run,ob=up>0?oa+run:oa-run,h=y0+(i+1)*rise;
          const lo=Math.min(oa,ob),hi=Math.max(oa,ob);
          polygon(N,[F(a,h,hi),F(c,h,hi),F(c,h,lo),F(a,h,lo)],SLAB,null,xn);
          polygon(N,up>0?[F(c,h-rise,oa),F(a,h-rise,oa),F(a,h,oa),F(c,h,oa)]:[F(a,h-rise,oa),F(c,h-rise,oa),F(c,h,oa),F(a,h,oa)],scale(SLAB,.85),null,xn);
        }
        // One raking rail in the middle, seen from the street as a slanted line.
        const s=up>0?c:a,x=[FINISH.metal,FADE.eave];
        for (const h of [.5,.95]) {const q=[F(s,yo(o1)+h,o1),F(s,yo(o0)+h,o0),F(s,yo(o0)+h+.05,o0),F(s,yo(o1)+h+.05,o1)];polygon(N,q,railTone,null,x);polygon(N,q.slice().reverse(),railTone,null,x);}
      }
    }
  }

  /** The door of a closed stair: old ones in a stone frame, later ones under a slab. */
  function entrance(r,b) {
    const s=b.s,y=Math.max(0,r.grade(s,1)+.02),T=sink.near('bldgTrim',FADE.eave),oldOne=look.type==='walkup',w=oldOne?1.25:1.7;
    pane(sink,r.F,s,y,w,2.2,oldOne?OPEN.doorLite:OPEN.sidelite,oldOne?style.door:frame,seed,.2);
    if (oldOne) {
      pane(sink,r.F,s,y+2.24,w,.45,OPEN.small,style.frame,seed,.16);
      for (const k of [-1,1]) box(T,r.F,s+k*(w/2+.2)-.2,s+k*(w/2+.2)+.2,y-.1,y+2.75,0,.13,STONE,far(CONC),'bd');
      dripTrim(T,r.F,s-w/2-.55,s+w/2+.55,y+2.75,y+3.05,.28,.02,STONE,far(CONC));
    } else dripTrim(sink.buf('bldgTrim'),r.F,s-1.5,s+1.5,y+2.36,y+2.52,1.25,.02,look.pattern?style.trim:SLAB,CONC);
    step(r,s,w/2+.35);
  }
  /** Landing and steps from a threshold down to the ground. */
  function step(r,s,half) {
    const g0=r.grade(s,1);
    if (!(-g0>.1)) return;
    const start=1.04,from=-.02,colour=scale(style.foundation,1.1),low=Math.min(g0,r.grade(s-half,start),r.grade(s+half,start))-.28;
    box(sink.near('bldgTrim',FADE.eave),r.F,s-half,s+half,low,from,0,start,colour,far(CONC),'bd');
    sink.colliders.push({type:'prism',ring:[[s-half,0],[s+half,0],[s+half,start],[s-half,start]].map(([a,o])=>r.at(a,o)),y0:floor+low,y1:floor+from,kind:'porch'});
    steps(sink,{F:r.F,s,half,from,to:o=>r.grade(s,o),start,colour,rail:-g0>.7});
  }

  /** Balconies set into the wall. */
  function loggia(r,b,i) {
    const {s0,s1,y0,d}=b.well,T=sink.buf('bldgTrim');
    hollow(r,b.well);
    for (let k=y0>1?1:0;k<b.floors;k++) {
      const y=k*ST,back=atBack(r.F,d),unit=(seed+i*29+k*67)&255;
      sink.claims.storey=k;
      if (k) {box(sink.near('bldgTrim',FADE.eave),r.F,s0,s1,y-.22,y,-d,.04,SLAB,far(CONC),'blr');sink.claims.stand(back,s0,s1,d+.04,y);}
      else polygon(T,[r.F(s0,y,0),r.F(s1,y,0),r.F(s1,y,-d),r.F(s0,y,-d)],SLAB,null,CONC);
      pane(sink,back,(s0+s1)/2-.35,y+.02,Math.min(2.1,s1-s0-1),2.08,OPEN.patio,frame,unit,.06);
      if (k || r.grade(b.s)<-.5) guard(r,s0,-.06,s1,-.06,y,false);
    }
    sink.claims.storey=0;
    if (y0>1) pane(sink,r.F,b.s,.06,b.w-.5,2.5,OPEN.store,frame,seed,.16);
  }

  /** A guard along a line, as this complex has them. */
  function guard(r,sa,oa,sb,ob,y,posts=false) {
    if (look.rail==='metal' || look.rail==='wood') return railing(sink,r.F,sa,oa,sb,ob,y,{colour:railTone,finish:look.rail==='wood'?FINISH.wood:FINISH.metal,posts,startPost:posts,endPost:posts});
    const b=sink.buf('bldgTrim','all',look.rail==='solid'),glass=look.rail==='glass',c=glass?[.17,.21,.21]:look.pattern?pal.upper.colour:TIMBER,x=glass?[FINISH.glass,0]:PAINT,q=[r.F(sa,y+.05,oa),r.F(sb,y+.05,ob),r.F(sb,y+1,ob),r.F(sa,y+1,oa)];
    polygon(b,q,c,null,x);polygon(b,q.slice().reverse(),c,null,x);
    if (glass) {const h=[r.F(sa,y+1,oa),r.F(sb,y+1,ob),r.F(sb,y+1.06,ob),r.F(sa,y+1.06,oa)];polygon(b,h,[.08,.09,.1],null,METAL);polygon(b,h.slice().reverse(),[.08,.09,.1],null,METAL);}
  }

  /** Balconies hung before the wall, or stacked on posts. */
  function balcony(r,{s,y,k,w,wood,last}) {
    const b=sink.buf('bldgTrim'),d=wood?1.75:1.5,a=s-w/2,c=s+w/2,tone=wood?TIMBER:SLAB;
    const posts=()=>{for (const q of [a+.09,c-.09]) box(sink.near('bldgTrim',FADE.eave),r.F,q-.09,q+.09,k===0?r.grade(q,d-.1)-.3:y-.1,y+(last?2.5:ST-.2),d-.2,d-.02,look.rail==='wood' && !look.pattern?style.trim:scale(tone,.85),far(WOOD),'ud');};
    if (k===0) {
      const g0=Math.min(r.grade(a,d),r.grade(c,d));
      if (r.grade(s,d)<y+.05) box(b,r.F,a,c,g0-.4,y-.04,0,d,rgb('#a39e95'),CONC,'bd');
      if (wood) posts();
      if (y-g0<.5) return;
    } else {dripTrim(b,r.F,a,c,y-.24,y-.03,d,.012,tone,wood?WOOD:CONC);sink.claims.stand(r.F,a,c,d,y-.03);}
    const l=a+.08,q=c-.08,o=d-.09,h=y-.04;
    guard(r,l,o,q,o,h);guard(r,l,0,l,o,h);guard(r,q,o,q,0,h);
    if (wood && k) posts();
    if (last && wood) dripTrim(b,r.F,a-.12,c+.12,y+2.5,y+2.66,d+.12,.05,style.trim,PAINT);
  }

  /** Walks along the front, a stair at the end, a door for every flat. */
  function gallery(r) {
    const T=sink.buf('bldgTrim'),{s0,s1,F}=r,len=s1-s0,d=1.5,n=Math.max(2,Math.round(len/4.6)),floors=Math.min(...r.bays.map(b=>b.floors)),roofY=Math.min(floors*ST,top-.25);
    if (floors<2) return;
    const L=Math.min(5.4,Math.ceil(ST/.185)*.28),stair=r.room>=4.2 && len>L+5,ends=stair?(len>38?[0,1]:[look.seed%2]):[],gaps=ends.map(e=>e?{hi:s1-.1,lo:s1-1.2,dir:-1}:{lo:s0+.1,hi:s0+1.2,dir:1});
    for (let k=1;k<=floors;k++) {
      const y=k===floors?roofY:k*ST;
      if (k===floors && solids) continue;
      box(T,F,s0,s1,y-.2,y-.01,0,k===floors?d+.35:d,k===floors?scale(style.trim,.85):SLAB,k===floors?PAINT:CONC,'b');
      if (k===floors) continue;
      sink.colliders.push({type:'prism',ring:[[s0,0],[s1,0],[s1,d],[s0,d]].map(([s,o])=>r.at(s,o)),y0:floor+y-.2,y1:floor+y,kind:'porch'});
      const free=[s0,...gaps.slice().sort((p1,p2)=>p1.lo-p2.lo).flatMap(q=>[q.lo,q.hi]),s1];
      for (let i=0;i<free.length;i+=2) if (free[i+1]-free[i]>.4) guard(r,free[i],d-.06,free[i+1],d-.06,y);
      for (const [q,t] of [[s0+.05,0],[s1-.05,1]]) if (t) guard(r,q,d-.06,q,0,y);else guard(r,q,0,q,d-.06,y);
    }
    for (let i=0;i<=n;i++) {const q=s0+.1+(len-.2)*i/n;box(sink.near('bldgTrim',FADE.eave),F,q-.07,q+.07,r.grade(q,d)-.3,roofY-.18,d-.16,d-.02,look.rail==='wood'?TIMBER:style.trim,far(look.rail==='wood'?WOOD:METAL),'ud');}
    for (const q of gaps) for (let k=0;k<floors-1;k++) {
      const yTop=(k+1)*ST-.02,foot=k*ST,s=q.dir>0?q.hi:q.lo,G=q.dir>0?(t,y,o=0)=>F(s+o,y,d+.6-t):(t,y,o=0)=>F(s-o,y,d+.6+t);
      box(T,F,q.lo,q.hi,yTop-.2,yTop,d,d+1.15,SLAB,CONC,'b');
      guard(r,q.lo,d+1.1,q.hi,d+1.1,yTop);
      if (k) box(T,F,...(q.dir>0?[s+L-.3,s+L+.9]:[s-L-.9,s-L+.3]),foot-.2,foot,d,d+1.15,SLAB,CONC,'b');
      flight(sink,{F:G,s:0,half:.52,from:yTop,to:o=>k?foot:r.grade(s+q.dir*o,d+.6),start:0,colour:rgb('#7d7a74'),rail:true,finish:FINISH.wood,open:true,railColour:railTone});
    }
  }

  /** The top floor of a flat-roofed block dressed as a steep roof of shingles. */
  function mansard() {
    const out=.62,low=ring.length<40?offset(ring,out):null,y0=floor+storeys*ST-.42,y1=floor+top+.3,R=sink.buf('bldgRoof'),T=sink.buf('bldgTrim');
    if (!low) return;
    const x=[ROOF.shingle*256+seed],h=Math.hypot(y1-y0,out),tone=style.roof;
    ring.forEach((a,i)=>{
      const j=(i+1)%ring.length,b=ring[j],A=low[i],B=low[j],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      // Seen from outside a wall runs from its second corner to its first.
      polygon(R,[[B[0],y0,B[1]],[A[0],y0,A[1]],[a[0],y1,a[1]],[b[0],y1,b[1]]],tone,(_,k)=>[[0,0],[len,0],[len,h],[0,h]][k],x);
      polygon(T,[[b[0],y0,b[1]],[a[0],y0,a[1]],[A[0],y0,A[1]],[B[0],y0,B[1]]],scale(style.trim,.8),null,PAINT);
      polygon(R,[[a[0],y1,a[1]],[b[0],y1,b[1]],[b[0],floor+eave,b[1]],[a[0],floor+eave,a[1]]],scale(tone,.8),(_,k)=>[[0,0],[len,0],[len,1],[0,1]][k],x);
    });
  }
}

function lobby({sink,r,s,grade,style,seed,pal,floor}) {
  const g=grade(s,1),y=Math.max(0,g+.02),b=sink.buf('bldgTrim');
  pane(sink,r.F,s,y,2.2,2.5,OPEN.entrance,[.06,.06,.06],seed,.14);
  dripTrim(b,r.F,s-1.9,s+1.9,y+2.75,y+3.02,1.7,.035,mix(pal.lower.colour,[.1,.1,.1],.5),[FINISH.metal,0]);
  for (const k of [-1,1]) box(b,r.F,s+k*1.65-.1,s+k*1.65+.1,grade(s+k*1.65,1.5)-.3,y+2.76,1.4,1.6,[.12,.12,.12],[FINISH.metal,0],'ud');
  if (y-g>.1) {
    // A full-depth landing closes the gap between the threshold and
    // the first tread. Posts remain outside the walk and the guard rails.
    const start=1.04,half=1.27,from=y-.02,colour=scale(style.foundation,1.1);
    const low=Math.min(g,grade(s-half,start),grade(s+half,start))-.28;
    box(b,r.F,s-half,s+half,low,from,0,start,colour,[FINISH.concrete,0],'bd');
    const ring=[[s-half,0],[s+half,0],[s+half,start],[s-half,start]].map(([at,d])=>r.at(at,d));
    sink.colliders.push({type:'prism',ring,y0:floor+low,y1:floor+from,kind:'porch'});
    steps(sink,{F:r.F,s,half,from,to:t=>grade(s,t),start,colour,rail:y-g>.7});
  }
}
