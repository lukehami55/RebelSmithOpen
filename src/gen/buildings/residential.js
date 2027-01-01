// Homes whose plan is not a set of wings: odd outlines, flat-roofed desert houses,
// row houses and triple-deckers. Walls follow the footprint ring.
import {fitDoorNumber} from './house-joinery.js';
import earcut from 'earcut';
import {ringEdges,flatRoof,copingEdge,roofSpots,segmentDistance} from './flat.js';
import {placement,emitRoof,wallPolygon,FADE} from './shell.js';
import {polygonRoof,roofAlong} from './roof.js';
import {raisedDecks,flatMeasured} from './massroof.js';
import {pane,casing,dripTrim,OPEN,MUNTIN} from './openings.js';
import {houseFloor,gradeAlong,neighbourClearance,roomBefore} from './site.js';
import {lamp} from './house.js';
import {isSlab} from './plan.js';
import {steps,railing} from './porch.js';
import {layFlight,MAX_RISE} from './stairs.js';
import {box,polygon} from './mesh.js';
import {area} from './poly.js';
import {WALL,ROOF,FINISH,rgb,scale,mix} from './style.js';
import {against,lettering} from './signs.js';
import {STOREY} from './houseplan.js';
import {cantedBay} from './fronts.js';
import {rowOf} from './types.js';
import {hang} from './claims.js';
import {dressFront} from '../homefront/dress.js';

const triangulate=ring=>{
  const t=earcut(ring.flat(),null,2),out=[];
  for (let i=0;i<t.length;i+=3) out.push([ring[t[i]],ring[t[i+1]],ring[t[i+2]]]);
  return out;
};

/** Windows of one ring edge, floor by floor. */
export function edgeWindows(sink,e,o) {
  const {floor,floors,style,seed,random,topAt,grade,spacing,blocked=[],reveal,trim,trimColour,width=.95,muntin=0,kinds=[OPEN.hung],tall=1.35,skip=0}=o;
  if (e.len<1.6) return;
  const m=Math.min(.8,e.len*.16),n=Math.max(1,Math.round((e.len-2*m+.6)/spacing));
  const grades=[];
  for (let k=0;k<floors;k++) for (let i=0;i<n;i++) {
    const s=n===1?e.len/2:m+(e.len-2*m)*(i+.5)/n,kind=kinds[(i+k*3)%kinds.length];
    if (random()<skip) continue;
    const w=Math.min(e.len-.7,kind===OPEN.pair?1.8:kind===OPEN.triple?2.3:kind===OPEN.small?.65:width),h=kind===OPEN.small?.7:tall;
    const y=floor+k*o.storey+(2.1-h),top=Math.min(topAt(s-w/2),topAt(s+w/2))-.25;
    if (blocked.some(b=>k>=b.k0 && k<=b.k1 && s+w/2+.12>b.s0 && s-w/2-.12<b.s1)) continue;
    if (y+h>top || y<(grades[i]??=grade(s))+.3) continue;
    pane(sink,e.F,s,y,w,h,kind+(kind===OPEN.louver?0:muntin),style.frame,(seed+i*31+k*53)&255,reveal);
    o.laid?.push({F:e.F,s,y,w,h,floor:k,hung:kind===OPEN.hung});
    casing(sink,e.F,s,y,w,h,{kind:trim,colour:trimColour});
    if (o.stone) box(sink.near('bldgTrim',FADE.eave),e.F,s-w/2-.14,s+w/2+.14,y+h,y+h+.2,-.01,.03,trimColour,[FINISH.concrete,FADE.eave],'b');
  }
}

export function ringGrade(tile,e) {return (s,o=.35)=>{const [x,z]=e.at(s,o);return tile.height(x,z);};}

/** The roof of a home of an odd outline: a row is flat unless the survey shows a townhouse with slopes. */
export const ringRoof=p=>p.flat || p.kind==='rowhouse' || p.kind==='tripledecker' || p.kind==='townhouse' && !(p.obs?.good && !p.obs.flat)?'flat':'poly';
// Both models stand under the same roof: it is found once for a building.
const hips=new WeakMap();
export function ringHip(p,eave) {
  const {reg,district}=p,slope=Math.min(district.pitch,3.1/(Math.min(reg.box[2]-reg.box[0],reg.box[3]-reg.box[1])/2)),was=hips.get(p.f);
  let roof=was && was.slope===slope && was.over===district.over && was.ring===String(reg.ring)?was.roof:null;
  if (!roof) hips.set(p.f,{slope,over:district.over,ring:String(reg.ring),roof:roof=polygonRoof(reg.ring.map(q=>reg.frame.local(...q)),0,slope,district.over,triangulate)});
  return {...roof,planes:[[0,0,eave]],pieces:roof.pieces.map(q=>({...q,plane:[q.plane[0],q.plane[1],q.plane[2]+eave]}))};
}
/** Where the roof stands over the head of a wall of such a home, as the eave runs on over a step: [[s, s, height, height]...]. */
export function ringRise(p,roof,e,eave) {
  if (!roof) return [];
  const rise=roofAlong(roof,p.reg.frame.local(...e.at(0)),p.reg.frame.local(...e.at(e.len)));
  return rise.some(q=>Math.max(q[2],q[3])>eave+.1)?rise.map(([a,b,y,z])=>[a*e.len,b*e.len,Math.max(eave,y),Math.max(eave,z)]):[];
}
const floorsOf=p=>Math.max(1,Math.round(p.massing.storeys)),storeyOf=(p,measured)=>p.obs?.good && p.obs.flat?Math.max(2.5,(measured-.05)/floorsOf(p)):p.kind==='rowhouse' || p.kind==='tripledecker'?2.95:STOREY;
/** How far the walls of a flat-roofed home stand over its roof. */
export const flatParapet=p=>p.kind==='rowhouse'?.45:p.kind==='tripledecker'?.25:.5;
/** Top of those walls over the floor, the roof where the survey saw it: one rule for the kit that builds them and the one that sets things on the roof. */
export function flatTop(p,floor) {
  const measured=flatMeasured(p,floor);
  return measured>2.6?measured+flatParapet(p):floorsOf(p)*storeyOf(p,measured)+.35;
}
/** mode: 'poly' (hip over any outline), 'flat' (parapet). */
export function buildRingHouse(sink,p,tile,ctx,mode='poly') {
  const {reg,style,random,seed,district}=p,ring=reg.ring,slab=isSlab(tile.region),row=p.kind==='rowhouse',deck3=p.kind==='tripledecker';
  const site=houseFloor(tile,ring,p.door,slab && !row,p.raise),floor=site.floor,storeys=floorsOf(p),storey=storeyOf(p,mode==='flat'?flatMeasured(p,floor):p.obs?.good?p.obs.eave-p.lift:0);
  const eaveRel=mode==='flat'?flatTop(p,floor):storeys*storey+.02,base=site.lo-.5,edges=ringEdges(ring,p);
  const {code,colour,rowTrim}=p.finish;
  const masonry=code===WALL.brick || code===WALL.stone || Boolean(p.finish.smooth),stucco=code===WALL.stucco,reveal=masonry?.11:stucco?.13:.055;
  const trim=masonry?'sill':stucco?'none':'board',trimColour=p.finish.smooth?scale(colour,1.12):masonry?[.5,.47,.42]:style.trim,old=p.built?.year<1946,flats=!row && !deck3 && old && masonry && mode==='flat',shared=rowOf(p);
  let roof=null;
  if (mode==='poly') {
    roof=ringHip(p,eaveRel);
    emitRoof(sink,{place:placement(reg.frame,floor),solids:[roof],pieces:roof.pieces,style,seed,fascia:.18});
  }
  const onEdge=e=>p.door?segmentDistance(p.door.x,p.door.z,e.a,e.b):9;
  const front=edges.filter(e=>onEdge(e)<.05 && e.len>2).sort((a,b)=>b.len-a.len)[0] ?? edges.filter(e=>e.role==='front').sort((a,b)=>b.len-a.len)[0] ?? edges.slice().sort((a,b)=>b.len-a.len)[0];
  const G=p.ringGarage,garageOn=G && edges.find(e=>e.nx*G.dirX+e.nz*G.dirZ>.9 && segmentDistance(G.x,G.z,e.a,e.b)<.05);
  const parapet=flatParapet(p);
  if (mode==='flat') {
    const c=p.finish.roof.colour;
    flatRoof(sink,{ring,y:floor+eaveRel-parapet,parapet,thick:.22,code:p.finish.roof.code,colour:c,coping:stucco?mix(colour,[.5,.45,.4],.15):rgb('#57524b'),seed,frame:reg.frame,inner:scale(colour,.85)});
    // An upper floor over part of it, a roof room.
    if (!p.b.part) raisedDecks(sink,p,{y0:floor+eaveRel-parapet,code,colour,roof:p.finish.roof,facade:{floorH:2.95,bay:3.2,style:code===WALL.brick?16:0},home:true});
    for (const q of roofSpots(ring,reg.frame,random,{count:3,margin:1.6})) {const [x,z]=reg.frame.world(q.u,q.v);sink.instance('bldgPipe',x,floor+eaveRel-parapet,z,0,1.2,1.6,1.2);}
  }
  for (const e of edges) {
    const topAt=()=>floor+eaveRel,grade=ringGrade(tile,e),top=floor+eaveRel-.012;
    wallPolygon(sink,(s,y)=>e.F(s,y),[[0,base],[e.len,base],[e.len,top],[0,top]],topAt,[{to:floor-.12,code:WALL.concrete,colour:style.foundation},{code,colour}],seed,0);
    for (const [a,b,y,z] of ringRise(p,roof,e,eaveRel)) if (b-a>.02 && Math.max(y,z)>eaveRel+.02)
      wallPolygon(sink,(s,h)=>e.F(s,h),[[a,top],[b,top],[b,floor+z],[a,floor+y+.001]],s=>floor+y+(z-y)*(s-a)/(b-a),[{code,colour}],seed,0);
    const mid=e.at(e.len/2,0),gap=neighbourClearance(ctx,p.id,mid[0],mid[1],e.nx,e.nz,3);
    if (gap<.9) continue;
    const blocked=[],laid=[],lamps=[];
    let entry=null;
    if (e===garageOn) {
      const s=(G.x-e.b[0])*e.rx+(G.z-e.b[1])*e.rz,y=Math.max(grade(s),grade(s-2),grade(s+2))+.015;
      pane(sink,e.F,s,y,G.width,2.14,OPEN.garage+32*p.model.garage,style.garage,seed,.2);
      blocked.push({s0:s-G.width/2-.2,s1:s+G.width/2+.2,k0:0,k1:0});
      for (const k of [-1,1]) lamps.push([[s+k*(G.width/2+.36),y+1.8],[s+k*(G.width/2+.28),y+1.8]]);
    }
    if (e===front && e.len>2) entry=frontDoor({sink,tile,p,e,floor,storeys,storey,style,grade,seed,blocked,row,deck3,random,masonry,trimColour,topAt,code,colour,shared,lamps});
    if (entry && (row && shared.bay || flats) && !entry.porch) bayFront(entry);
    else if (e.role==='rear' && e.len>3.5 && !row) {
      const s=sink.claims.free('patio',e.F,e.len*(.3+.4*random()),floor,1.8,2.04,0,e.len),g=s===null?99:grade(s,1);
      if (g<floor+.2 && floor-g<1.2) {
        pane(sink,e.F,s,floor+.02,1.8,2.04,OPEN.patio,style.frame,seed,reveal);
        casing(sink,e.F,s,floor+.02,1.8,2.04,{kind:trim,colour:trimColour,door:true});
        blocked.push({s0:s-1,s1:s+1,k0:0,k1:0});
        if (floor-g>.25) steps(sink,{F:e.F,s,half:.9,from:floor-.05,to:o=>grade(s,o),start:.02,colour:style.foundation});
      }
    }
    // Cellar lights under the front rooms of a raised floor.
    if (e===front && old && entry && !entry.porch) for (const s of [e.len*.3,e.len*.7]) {
      if (Math.abs(s-entry.s)<1.3 || blocked.some(b=>b.k0===0 && s>b.s0-.5 && s<b.s1+.5 && b.k1>5) || floor-grade(s)<.72 || sink.claims.fit(e.F,s,floor-.62,.8,.42)<.8) continue;
      pane(sink,e.F,s,floor-.62,.8,.42,OPEN.small,style.frame,(seed+7)&255,.1);
    }
    edgeWindows(sink,e,{floor,floors:storeys,storey,style,seed,random,topAt,grade,spacing:row || deck3?(e===front?1.75:2.6):e===front?2.8:3.6,blocked,reveal,trim,trimColour,
      width:row?.92:1,tall:row?1.55:1.35,kinds:row?[OPEN.hung]:e===front?[OPEN.hung,OPEN.pair]:[OPEN.hung,OPEN.small,OPEN.hung],skip:e===front?0:.15,muntin:style.muntins?MUNTIN:0,laid,stone:masonry && e===front && (row?shared.stone:old)});
    for (const spots of lamps) {
      const at=hang(sink,'lamp',e.F,spots,s=>s>0 && s<e.len);
      if (at) {const [x,z]=e.at(at[0],.02);sink.instance('bldgLamp',x,at[1],z,Math.atan2(e.nx,e.nz));}
    }
    if (entry) dressFront({sink,p,tile,F:e.F,s:entry.s,y:floor,w:.96,g:grade(entry.s,.6),grade,porch:entry.porch,windows:laid,group:district.group,lawn:roomBefore(tile,...e.at(entry.s),e.nx,e.nz),
      walls:[{F:e.F,s0:.1,s1:e.len-.1,top:Math.min(topAt(.2),topAt(e.len-.2)),ground:t=>grade(t,.2)}]});
    if (mode==='flat') {
      if (row && e===front && shared.head==='pent') pent(e);
      else if (row && masonry && e===front && shared.crest) crest(e);
      else if (row || deck3) cornice(sink,e,floor+eaveRel,e===front,rowTrim?scale(style.trim,.8):scale(colour,.62),row && !rowTrim && shared.head!=='cornice');
      else copingEdge(sink,e,floor+eaveRel,scale(colour,.92),{h:.1,o:.02});
    }
  }
  sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:site.lo-1,y1:floor+eaveRel+(roof?.6:0),kind:'building'});

  // A strip of steep roof before the parapet, slate or tile, on a boxed eave: rows of 1905 to 1935.
  function pent(e) {
    const top=floor+eaveRel+.12,low=top-1.15,out=.62,b=sink.buf('bldgTrim'),R=sink.buf('bldgRoof'),tile=p.f.fix[0]%7<2,tone=tile?rgb('#8a4a35'):[.075,.08,.09],x=[(tile?ROOF.tile:ROOF.shingle)*256+seed];
    polygon(R,[e.F(0,low,out),e.F(e.len,low,out),e.F(e.len,top,.1),e.F(0,top,.1)],tone,(_,i)=>[i===1 || i===2?e.len:0,i<2?0:1.26],x);
    box(b,e.F,0,e.len,low-.2,low,0,out+.03,style.trim,[FINISH.paint,0],'');
    for (const [s,k] of [[0,1],[e.len,-1]]) polygon(b,k>0?[e.F(s,low,0),e.F(s,low,out),e.F(s,top,.1),e.F(s,top,0)]:[e.F(s,low,out),e.F(s,low,0),e.F(s,top,0),e.F(s,top,.1)],style.trim,null,[FINISH.paint,0]);
  }

  // A stepped parapet of the wall's own brick under stone, and the string of stone at the foot of it.
  function crest(e) {
    const b=sink.near('bldgTrim',FADE.eave),x=[code===WALL.brick?FINISH.brick:FINISH.paint,FADE.eave],stone=[FINISH.concrete,FADE.eave],top=floor+eaveRel-.03,mid=Math.min(2.3,e.len*.42)/2,tone=scale(colour,.94),cap=scale(trimColour,1.1);
    const block=(a,z,y,h)=>{box(b,e.F,a,z,y,y+h,-.24,.012,tone,x,'');box(b,e.F,a-.03,z+.03,y+h,y+h+.075,-.27,.05,cap,stone,'');};
    block(.02,.42,top,.26);block(e.len-.42,e.len-.02,top,.26);block(e.len/2-mid,e.len/2+mid,top,.3);block(e.len/2-mid*.6,e.len/2+mid*.6,top+.375,.2);
    box(b,e.F,0,e.len,top-.62,top-.5,0,.05,cap,stone,'');
  }

  // The bay of a row or a two-flat, through all its floors beside the door, and the stone that ties the windows together.
  function bayFront({s,e,blocked,topAt}) {
    const right=s<e.len/2,free=right?e.len-s-1:s-1,w=Math.min(flats?3.3:2.5,free-.35),c=right?e.len-w/2-.3:w/2+.3,depth=.75,from=row && shared.oriel && storeys>1?1:0,room=roomBefore(tile,...e.at(c),e.nx,e.nz);
    if (w<1.9 || room<2 || sink.claims.clash('bay',e.F,c,floor,w,2)) return;
    const top=Math.min(topAt(c-w/2),topAt(c+w/2))-(mode==='flat'?.75:.35);
    const foot=from?floor+storey-.2:base;
    cantedBay({sink,F:e.F,s:c,w,depth,y0:foot,top,zero:from?foot-9:floor,style,seed,floors:Array.from({length:storeys},(_,k)=>({y:floor+k*storey,sill:.6,head:2.2})).slice(from),win:{tall:1.6,living:'hung'},roof:false,code,colour});
    if (from) {
      // It hangs over the ground floor on a moulded foot.
      const b=sink.buf('bldgTrim');
      box(b,e.F,c-w/2+.12,c+w/2-.12,foot-.34,foot+.01,0,depth*.62,scale(style.trim,.8),[FINISH.paint,0],'b');
      polygon(b,[[c-w/2,0],[c+w/2,0],[c+w/2-Math.min(depth*1.05,w*.3),depth],[c-w/2+Math.min(depth*1.05,w*.3),depth]].map(([s,o])=>e.F(s,foot,o)),scale(style.trim,.62),null,[FINISH.paint,0]);
    }
    if (masonry) for (let k=from;k<=storeys;k++) {
      const y=k===storeys?top-.12:floor+k*storey+.42,cant=Math.min(depth*1.05,w*.3),b=sink.near('bldgTrim',FADE.eave),x=[FINISH.concrete,FADE.eave];
      box(b,e.F,c-w/2+cant-.02,c+w/2-cant+.02,y,y+.13,depth-.02,depth+.05,trimColour,x,'b');
    }
    sink.colliders.push({type:'prism',ring:[[c-w/2,0],[c+w/2,0],[c+w/2-.7,depth],[c-w/2+.7,depth]].map(([a,t])=>e.at(a,t)),y0:foot,y1:top,kind:'porch'});
    blocked.push({s0:c-w/2-.1,s1:c+w/2+.1,k0:from,k1:9});
  }
}

export function cornice(sink,e,top,main,colour,plain=false) {
  const b=sink.buf('bldgTrim','all',false),x=[FINISH.paint,0],o=main && !plain?.38:.16;
  dripTrim(b,e.F,-(main?o*.4:0),e.len+(main?o*.4:0),top-.2,top+.015,o,.012,colour,x);
  box(b,e.F,0,e.len,top-.52,top-.2,0,o*.35,scale(colour,.69),x,'bu');
  if (!main || plain) return;
  const f=sink.near('bldgTrim',FADE.fine),n=Math.max(2,Math.round(e.len/.62));
  // The consoles grow outward to carry the cap and seat into the frieze.
  const bracket=(s,h,d)=>e.F(s,h,d>0 && h<top-.3?o*.54:d);
  for (let i=0;i<n;i++) {const s=(i+.5)*e.len/n;box(f,bracket,s-.067,s+.067,top-.45,top-.2,0,o*.8,colour,[FINISH.paint,FADE.fine],'bu');}
}

function frontDoor(o) {
  const {sink,tile,p,e,floor,storeys,storey,style,grade,seed,blocked,row,deck3,random,masonry,trimColour,colour,code}=o;
  const flip=p.seed&1,s=row?(flip?e.len-1.05:1.05):deck3?(flip?e.len-1.2:1.2):p.ringDoor?Math.max(.8,Math.min(e.len-.8,(p.ringDoor.x-e.b[0])*e.rx+(p.ringDoor.z-e.b[1])*e.rz)):e.len*(.35+.3*random()),w=.96;
  pane(sink,e.F,s,floor,w,2.1,row && random()<.4?OPEN.door:OPEN.doorLite,style.door,seed,.14);
  casing(sink,e.F,s,floor,w,2.1,{kind:masonry?'none':'board',colour:style.trim,door:true,width:.12});
  // Leave the address plate and the casing head below the transom.
  if (row && e.len>3) pane(sink,e.F,s,floor+2.24,w,masonry?.32:.4,OPEN.small,style.frame,seed,.1);
  if (masonry) box(sink.near('bldgTrim',FADE.trim),e.F,s-.75,s+.75,floor+(row?2.62:2.16),floor+(row?2.82:2.36),0,.06,trimColour,[FINISH.concrete,FADE.trim],'b');
  blocked.push({s0:s-.75,s1:s+.75,k0:0,k1:0});
  const g=grade(s,1.2),drop=floor-g;
  if (deck3) return {s,porch:stackedPorch(o,s)};
  // A porch needs a yard to stand in.
  const yard=row?roomBefore(tile,...e.at(s),e.nx,e.nz):9;
  if (row && o.shared.porch && storeys>=2 && e.len>4 && yard>3.4) {
    // Full-width porch on brick piers, the Pittsburgh and Baltimore habit.
    const d=1.9,b=sink.buf('bldgTrim'),lo=Math.min(grade(.3,d),grade(e.len-.3,d),grade(e.len/2,d))-.5,ey=floor+2.6;
    box(b,e.F,.05,e.len-.05,lo,floor-.05,0,d,style.foundation,[FINISH.concrete,0],'bd');
    for (const c of [.28,e.len-.28]) {
      const W=sink.buf('bldgWall');
      for (const [a0,a1,oo] of [[c-.2,c+.2,d-.08]]) {
        polygon(W,[e.F(a0,floor-.05,oo),e.F(a1,floor-.05,oo),e.F(a1,floor+.95,oo),e.F(a0,floor+.95,oo)],colour,(_,i)=>[i%3?.4:0,i<2?0:1],[1,code*256+seed]);
        polygon(W,[e.F(a0,floor-.05,oo-.4),e.F(a0,floor-.05,oo),e.F(a0,floor+.95,oo),e.F(a0,floor+.95,oo-.4)],colour,(_,i)=>[i%3?.4:0,i<2?0:1],[1,code*256+seed]);
        polygon(W,[e.F(a1,floor-.05,oo),e.F(a1,floor-.05,oo-.4),e.F(a1,floor+.95,oo-.4),e.F(a1,floor+.95,oo)],colour,(_,i)=>[i%3?.4:0,i<2?0:1],[1,code*256+seed]);
      }
      box(b,e.F,c-.11,c+.11,floor+.9,ey-.15,d-.4,d-.16,style.trim,[FINISH.paint,0],'d');
    }
    const rf=sink.buf('bldgRoof'),x=[style.roofCode*256+seed];
    polygon(rf,[e.F(-.05,ey,d+.25),e.F(e.len+.05,ey,d+.25),e.F(e.len+.05,ey+.6,0),e.F(-.05,ey+.6,0)],style.roof,(_,i)=>[i%3?e.len:0,i<2?0:d],x);
    box(b,e.F,0,e.len,ey-.2,ey-.02,0,d+.2,style.trim,[FINISH.paint,0],'b');
    for (const [a,z] of [[.48,s-.8],[s+.8,e.len-.48]]) {
      if (z-a<.25) continue;
      // Brick porches have walls to lean on, wooden ones a rail.
      if (masonry && code===WALL.brick && o.shared.walls) {
        const near=sink.near('bldgTrim',FADE.eave);
        box(near,e.F,a,z,floor-.05,floor+.72,d-.3,d-.09,colour,[FINISH.brick,FADE.eave],'b');box(near,e.F,a,z,floor+.72,floor+.79,d-.34,d-.05,scale(trimColour,1.1),[FINISH.concrete,FADE.eave],'');
      } else railing(sink,e.F,a,d-.1,z,d-.1,floor-.05,{colour:style.trim});
    }
    blocked.push({s0:-1,s1:99,k0:9,k1:9});
    steps(sink,{F:e.F,s,half:.65,from:floor-.05,to:t=>grade(s,t),start:d,colour:scale(style.foundation,1.1),rail:drop>.7});
    sink.colliders.push({type:'prism',ring:[[0,0],[e.len,0],[e.len,d],[0,d]].map(([a,t])=>e.at(a,t)),y0:lo,y1:floor-.05,kind:'porch'});
    return {s,porch:{a:0,b:e.len,depth:d-.1,top:floor-.05,beam:ey-.2,stair:s}};
  }
  if (drop>.1) {
    compactStoop(sink,e,s,floor,grade,yard,scale(style.foundation,1.1),tile);
  }
  o.lamps.push([.78,-.78].map(k=>[s+k,floor+1.8]));
  if (p.number) lettering(sink,e.F,s+.75,floor+1.42,.13,p.number,against(colour,[.03,.03,.03]),.5,.02,.06);
  fitDoorNumber(sink);
  return {s,porch:null,e,blocked,topAt:o.topAt};
}

/** Fit a level landing and its actual downhill treads inside the setback. */
export function compactStoop(sink,e,s,floor,grade,yard,colour,tile) {
  const from=floor-.04,to=t=>grade(s,t),half=sink.claims?.narrow(e.F,s,Math.min(.85,s-.03,e.len-s-.03),2,floor) ?? Math.min(.85,s-.03,e.len-s-.03);
  if (half<.56) return;
  for (const start of [.95,.62]) {
    const layout=layFlight(from,to,start);
    if (layout.end+.12>=yard || layout.rise>MAX_RISE || from-layout.foot<.06) continue;
    const blocked=d=>[-half,0,half].some(k=>/road|curb|water|building|parking/.test(tile.surfaceAt?.(...e.at(s+k,d))));
    if (blocked(start) || layout.n && blocked(layout.end+.08)) continue;
    const low=Math.min(layout.foot,to(start))-.6,a=s-half,b=s+half;
    box(sink.buf('bldgTrim'),e.F,a,b,low,from,0,start,colour,[FINISH.concrete,0],'bd');
    sink.colliders.push({type:'prism',ring:[e.at(a,0),e.at(b,0),e.at(b,start),e.at(a,start)],y0:low,y1:from,kind:'porch'});
    steps(sink,{F:e.F,s,half:Math.min(.8,half),from,to,start,colour,rail:layout.n>=3,layout});
    return;
  }
}

// Three floors of wooden porches on the street front.
function stackedPorch({sink,e,floor,storeys,storey,style,grade,blocked,random,seed,p},s) {
  const d=1.9,w=Math.min(e.len-.3,Math.max(2.8,e.len*.62)),flip=s>e.len/2,a=flip?e.len-w-.1:.1,b=a+w,B=sink.buf('bldgTrim');
  const g=grade((a+b)/2,d),trim=style.trim,lo=Math.min(grade(a,d),grade(b,d))-.5;
  for (let k=0;k<storeys;k++) {
    const y=floor+k*storey-.05;
    box(B,e.F,a,b,y-.22,y,0,d,k?scale(trim,.95):rgb('#8f8a82'),[FINISH.paint,0],'b');
    railing(sink,e.F,a+.08,d-.1,k?b-.08:(flip?s-.65:a+.08),d-.1,y,{colour:trim});
    if (!k) railing(sink,e.F,flip?s+.65:s+.65,d-.1,b-.08,d-.1,y,{colour:trim});
    railing(sink,e.F,a+.08,.05,a+.08,d-.1,y,{colour:trim,posts:false});railing(sink,e.F,b-.08,d-.1,b-.08,.05,y,{colour:trim,posts:false});
    if (k) {
      sink.claims.stand(e.F,a,b,d,y);sink.claims.storey=k;
      pane(sink,e.F,s,floor+k*storey,.9,2.05,OPEN.doorLite,style.door,seed+k,.1);
      sink.claims.storey=0;
    }
    blocked.push({s0:s-.75,s1:s+.75,k0:k,k1:k});
  }
  const top=floor+storeys*storey-.1;
  box(B,e.F,a-.2,b+.2,top-.2,top,0,d+.25,trim,[FINISH.paint,0],'b');
  polygon(sink.buf('bldgRoof'),[e.F(a-.2,top+.01,d+.25),e.F(b+.2,top+.01,d+.25),e.F(b+.2,top+.12,0),e.F(a-.2,top+.12,0)],[.1,.1,.1],(_,i)=>[i%3?w:0,i<2?0:d],[ROOF.membrane*256+seed]);
  for (const c of [a+.12,b-.12,...(w>4?[(a+b)/2]:[])]) box(B,e.F,c-.08,c+.08,lo,top-.2,d-.2,d-.04,trim,[FINISH.paint,0],'ud');
  box(B,e.F,a+.05,b-.05,lo,floor-.27,.05,d-.15,scale(trim,.5),[FINISH.wood,0],'bud');
  steps(sink,{F:e.F,s,half:.6,from:floor-.05,to:t=>grade(s,t),start:d,colour:rgb('#9a958c'),finish:FINISH.wood,rail:floor-g>.5});
  sink.colliders.push({type:'prism',ring:[[a,0],[b,0],[b,d],[a,d]].map(([q,t])=>e.at(q,t)),y0:lo,y1:floor-.05,kind:'porch'});
  return {a,b,depth:d-.12,top:floor-.05,beam:storeys>1?floor+storey-.27:top-.2,stair:s};
}
export {area,gradeAlong,lamp};
