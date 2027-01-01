// Small kits for places that are known by what stands in rows: manufactured homes with their carports, storage units,
// covered boat slips.
import {pane,OPEN} from './openings.js';
import {box,polygon,post} from './mesh.js';
import {cap,ringEdges} from './flat.js';
import {orientedBox,frame as makeFrame,inside} from './poly.js';
import {neighbourClearance,groundAt} from './site.js';
import {FADE} from './shell.js';
import {railing} from './porch.js';
import {flight} from './stairs.js';
import {hashPoint,rng} from '../../core/rng.js';
import {WALLS,rgb,nearest} from './palette.js';
import {ROOF,WALL,FINISH,scale,luminance,mappedWall} from './style.js';

const SHEET=['#d9d8d2','#c9c7be','#b9b7ae','#a39c8e','#8c8a84','#7a6d60','#6f7a74','#9a6f5c'].map(rgb),PALE=['#e6e2d6','#dcd6c6','#d3d6cf','#cfd6d8','#d8cdb8','#c9cbbd','#b9c4c4','#e3dccb','#c4b59e'].map(rgb);
/**
 * Its door is in a long side, and all the homes of a park open the same way: the long side that faces the park's own direction. A
 * long side to the street comes first.
 */
export function longFront(reg,f,street) {
  const [u0,v0,u1,v1]=reg.box,long=u1-u0>v1-v0?1:0;
  if (street%2===long) return street;
  const a=hashPoint(Math.floor(f.fix[0]/300),Math.floor(f.fix[1]/300),0x1f)%628/100,[x,z]=reg.frame.dir(long?0:1,long?1:0);
  return long+(x*Math.cos(a)+z*Math.sin(a)>0?0:2);
}
const STRIPE=['#6f5a45','#55685a','#4d6273','#8a5648','#8c7f5c','#6d6a66'].map(rgb),SHINGLES=['#4a4744','#5e564d','#6f675e','#54585c'].map(rgb);
/**
 * Finish of a manufactured home. Until about 1980 ribbed sheet in two tones under a sheet roof; since then boards of vinyl under
 * shingles. The skirting is panels of their own, white, grey or the wall's.
 */
export function mobileStyle(p,random) {
  // A colour the map states is the nearest of the pale factory finishes.
  const pick=PALE[Math.floor(random()*PALE.length)],seen=mappedWall(p.b)?.colour,wall=seen?nearest(PALE,seen):pick,roof=p.seen?nearest(SHEET,p.seen):SHEET[Math.floor(random()*4)];
  const year=(p.built?.year ?? 1980)+(random()-.5)*26,sheet=year<1983,stripe=sheet && random()<.62,skirt=random(),shingle=!sheet && random()<.75 && (!p.seen || luminance(p.seen)<.36);
  return {main:'lap',code:sheet?WALL.metal:WALL.lap,wall,accent:null,wainscot:stripe?{code:WALL.metal,colour:STRIPE[Math.floor(random()*STRIPE.length)],height:.95,round:true}:null,gable:null,
    roofCode:shingle?ROOF.shingle:ROOF.seam,roof:shingle?nearest(SHINGLES,p.seen ?? SHINGLES[Math.floor(random()*4)]):roof,shutters:!sheet && random()<.5?STRIPE[Math.floor(random()*STRIPE.length)]:null,
    skirt:skirt<.75?WALL.batten:WALL.block,foundation:skirt<.4?rgb('#d9d6cc'):skirt<.6?rgb('#a9a59b'):skirt<.75?scale(wall,.85):rgb('#8d8a84'),trim:random()<.6?rgb('#e9e6de'):scale(wall,.62),muntins:random()<.3};
}
const BOARDS=['#8c7a64','#7a6a58','#9a8d7a','#6f5d4a'].map(rgb);
/** The way up to its door: a landing with steps, or a deck of boards, often under an awning of sheet on posts. */
export function trailerDeck(sink,{p,tile,face,F,s,y,style,grade,floor}) {
  const r=rng((p.f.seed^0x4d1)>>>0),lo=Math.min(...face.spans.map(q=>q.s0))+.1,hi=Math.max(...face.spans.map(q=>q.s1))-.1,size=r(),open=o=>[lo+1,s,hi-1].every(t=>{const [x,,z]=F(Math.max(s-2.6,Math.min(s+2.6,t)),0,o);return !/road|water|building|parking/.test(tile.surfaceAt?.(x,z) ?? '');});
  const deck=size>.4 && hi-lo>7 && open(3.4),d=deck?2.1+.8*r():1.25,w=deck?3+2.6*r():1.7,k=r()<.5?.3:.7;
  let a=Math.max(lo,s-Math.max(.85,w*k)),b=Math.min(hi,a+w);
  a=Math.max(lo,Math.min(a,b-w));
  const T=sink.buf('bldgTrim'),wood=deck || r()<.6,c=wood?BOARDS[Math.floor(r()*BOARDS.length)]:[.42,.41,.39],x=[wood?FINISH.wood:FINISH.concrete,0],top=y-.03,g=Math.min(grade(face,a,d),grade(face,b,d),grade(face,s,.5));
  if (top-g<.12) return null;
  if (wood) {
    box(T,F,a,b,top-.17,top,0,d,c,x,'b');
    for (const t of [a+.07,b-.07]) box(T,F,t-.06,t+.06,grade(face,t,d)-.3,top-.17,d-.16,d-.04,c,x,'ud');
    // Nobody stores a mower in sight: boards or lattice close it.
    if (top-g>.35 && r()<.7) polygon(sink.near('bldgTrim',FADE.trim),[F(a,g-.2,d-.05),F(b,g-.2,d-.05),F(b,top-.17,d-.05),F(a,top-.17,d-.05)],scale(c,.6),null,[FINISH.wood,FADE.trim]);
  } else box(T,F,a,b,g-.4,top,0,d,c,x,'bd');
  const stair=Math.max(a+.6,Math.min(b-.6,s)),R={colour:wood?(r()<.4?style.trim:c):[.09,.09,.1],finish:wood?FINISH.wood:FINISH.metal},o=d-.07;
  if (top-g>.3) {
    railing(sink,F,a+.06,0,a+.06,o,top,{...R,endPost:false});railing(sink,F,b-.06,o,b-.06,0,top,{...R,startPost:false});
    railing(sink,F,a+.06,o,stair-.6,o,top,R);railing(sink,F,stair+.6,o,b-.06,o,top,R);
  }
  const roofed=r()<(deck?.6:.35),head=top+2.24,m=[FINISH.metal,0],sheet=r()<.5?style.trim:style.roof;
  if (roofed) {
    const f=(t,h,q)=>F(t,h-q*.05,q);
    box(T,f,a-.15,b+.15,head,head+.07,.02,d+.25,sheet,m,'b');
    for (const t of deck?[a+.08,b-.08]:[]) box(T,F,t-.05,t+.05,top,head-d*.05,d-.13,d-.03,style.trim,[FINISH.paint,0],'ud');
  }
  sink.colliders.push({type:'prism',ring:[[a,0],[b,0],[b,d],[a,d]].map(([t,q])=>{const v=F(t,0,q);return [v[0],v[2]];}),y0:floor+g-.4,y1:floor+top,kind:'porch'});
  flight(sink,{F,s:stair,half:.55,from:top,to:q=>grade(face,stair,q),start:d,colour:c,rail:top-g>.6,finish:wood?FINISH.wood:FINISH.concrete});
  return {a,b,depth:d,top,stair,arch:false,beam:roofed?head-d*.05:null};
}
/** A roof on posts along one long side, over the drive. */
export function carport(sink,p,tile,ctx) {
  const random=rng((p.f.seed^0x7c1)>>>0);
  if (random()<.22) return;
  const edges=ringEdges(p.reg.ring,p).filter(e=>e.len>6).sort((a,b)=>b.len-a.len).slice(0,3),open=edges.map(e=>({e,c:neighbourClearance(ctx,p.id,...e.at(e.len/2),e.nx,e.nz,5.5)})).filter(q=>q.c>4.2).sort((a,b)=>b.c-a.c || b.e.len-a.e.len);
  for (const {e} of open) {
    const w=3.1,l=Math.min(e.len-.6,5.6+random()*3),[fu,fv]=p.reg.frame.localDir(e.rx,e.rz),ahead=[fu,fv,-fu,-fv][p.front],s0=ahead>0?e.len-l-.2:.2,s1=s0+l;
    if ([[s0,w],[s1,w],[(s0+s1)/2,w*.5],[s0,.8],[s1,.8]].some(([s,o])=>/road|water|building/.test(tile.surfaceAt?.(...e.at(s,o)) ?? ''))) continue;
    let hi=-Infinity;
    for (const s of [s0,s1]) for (const o of [.3,w]) {const [x,z]=e.at(s,o);hi=Math.max(hi,tile.height(x,z));}
    const y=hi+2.35,T=sink.buf('bldgTrim'),x=[FINISH.metal,0],c=p.style.roof;
    box(T,e.F,s0,s1,y,y+.1,.02,w,c,x,'');
    box(T,e.F,s0-.04,s1+.04,y-.1,y+.12,w-.04,w+.05,p.style.trim,x,'b');
    for (const s of [s0+.15,(s0+s1)/2,s1-.15]) {
      const [px,pz]=e.at(s,w-.15),g=tile.height(px,pz);
      post(T,px,pz,g-.15,y,.045,.045,6,p.style.trim,x,false);
      sink.colliders.push({type:'cylinder',x:px,z:pz,r:.07,y0:g,y1:y,kind:'post'});
    }
    return;
  }
}

/** Rented units open along the long walls: a building walled up there by its neighbours, wall to wall in a row, has none. */
const walledUp=r=>r.face?.run>1 && r.face.sides.some(s=>s.width>r.f.len*.7 && s.party>s.len*.5);
/** Rows of rented units: low, long, alike, side by side. */
export function markStorage(records,places) {
  const row=r=>!walledUp(r) && r.f.len>24 && r.f.len/r.f.wid>2.6 && r.f.wid>3.5 && r.f.wid<24 && r.f.fill>.75 && (r.f.height===0 || r.f.height<4.6),known=places.filter(p=>/self_storage|storage_facility|mini_storage/.test([p.category,...(p.kinds ?? [])].join(' ')) || /\b(self|mini)[ -]?storage|storage units\b/i.test(p.name));
  const rows=records.filter(r=>!r.b.part && row(r) && ['warehouse','barn','strip','retail','house','shed','strip-garage','townhouse','apartment','civic','mainstreet'].includes(r.kind) && !/^(house|detached|apartments|school|church)$/.test(r.f.kind));
  for (const r of rows) {
    const alike=rows.filter(o=>o!==r && Math.hypot(o.f.x-r.f.x,o.f.z-r.f.z)<75 && Math.abs(o.f.wid-r.f.wid)<7 && Math.abs(Math.sin(o.reg.frame.angle-r.reg.frame.angle))*Math.abs(Math.cos(o.reg.frame.angle-r.reg.frame.angle))<.12).length;
    const said=known.some(p=>Math.hypot(p.x-r.f.x,p.z-r.f.z)<110+r.f.len/2),homes=r.f.near.houses ?? 0;
    if (said && (alike || r.f.len>40) || alike>=3 && !r.f.zone.residential && r.f.height>0 && r.f.height<4.2 && r.f.wid<13 && !homes && r.obs?.flat!==false) {r.kind='warehouse';r.storage=true;}
  }
}
const DOORS=['#b5532a','#2d4f8c','#2f6b4a','#8c2f2f','#c08a2a','#5a5f63'].map(rgb);
export function storageDoors(sink,p,e,{floor,top,grade,seed}) {
  if (e.len<12) return;
  const colour=DOORS[hashPoint(Math.floor(p.f.fix[0]/220),Math.floor(p.f.fix[1]/220),3)%DOORS.length],n=Math.floor((e.len-.8)/3.25),a=(e.len-n*3.25)/2;
  for (let i=0;i<n;i++) {const s=a+3.25*(i+.5),y=Math.max(floor-.6,Math.min(floor+.02,grade(s)+.03));const h=Math.min(2.2,top-y-.22);if (h>1.7) pane(sink,e.F,s,y,2.6,h,OPEN.garage,colour,seed+i&255,.1);}
}

/** Share of an outline that lies over mapped water. */
export function overWater(b,water) {
  const near=(water ?? []).filter(w=>w.box[0]<b.box[2] && w.box[2]>b.box[0] && w.box[1]<b.box[3] && w.box[3]>b.box[1]);
  if (!near.length) return 0;
  let n=0,hit=0;
  for (let j=0;j<6;j++) for (let i=0;i<6;i++) {
    const x=b.box[0]+(b.box[2]-b.box[0])*(i+.5)/6,z=b.box[1]+(b.box[3]-b.box[1])*(j+.5)/6;
    if (!inside(x,z,b.outer)) continue;
    n++;hit+=Number(near.some(w=>inside(x,z,w.outer) && !w.holes?.some(h=>inside(x,z,h))));
  }
  return n?hit/n:0;
}
/** A roof on posts over a walk and slips. */
export function buildSlips(sink,p,tile) {
  const ring=p.reg.ring,o=orientedBox(ring),f=makeFrame(o.cx,o.cz,o.angle),level=Math.max(...ring.map(([x,z])=>tile.waterLevel?.(x,z) ?? tile.rawHeight?.(x,z) ?? groundAt(tile,x,z))),deck=level+.55,y=level+Math.max(3.4,Math.min(5,(p.f.height || 4.4)-1));
  const T=sink.buf('bldgTrim'),x=[FINISH.metal,0],wood=[FINISH.wood,0],roof=nearest(SHEET,p.seen ?? [.5,.5,.5]),F=(s,h,q)=>{const [a,b]=f.world(s,q);return [a,h,b];},W=o.w/2,D=o.d/2,plank=rgb('#8a7f70');
  // Low double pitch.
  const R=sink.buf('bldgRoof'),ex=[ROOF.seam*256+p.seed],rise=Math.min(1.6,o.d*.08);
  for (const k of [-1,1]) {
    const pts=[F(-W-.3,y,k*(D+.3)),F(W+.3,y,k*(D+.3)),F(W+.3,y+rise,0),F(-W-.3,y+rise,0)];
    polygon(R,k>0?pts:pts.reverse(),roof,(_,i)=>[i%3?o.w:0,i<2?0:D],ex);
    box(T,F,-W-.3,W+.3,y-.25,y+.03,k>0?D+.24:-D-.3,k>0?D+.3:-D-.24,scale(roof,.8),x,'');
  }
  cap(T,[[-W,-D],[W,-D],[W,D],[-W,D]].map(([a,b])=>f.world(a,b)),[],y-.02,scale(roof,.55),x,false);
  for (const k of [-1,1]) polygon(sink.buf('bldgWall'),[F(k*W,y,-D),F(k*W,y,D),F(k*W,y+rise,0)].slice()[k>0?'slice':'reverse'](),scale(roof,.85),(_,i)=>[i,0],[1,WALL.metal*256+p.seed]);
  // Main walk down the middle, a finger between every two boats.
  box(T,F,-W,W,deck-.25,deck,-.9,.9,plank,wood,'');
  const n=Math.max(1,Math.round(o.w/4.6)),step=o.w/n;
  for (let i=0;i<=n;i++) {
    const s=-W+step*i;
    for (const k of [-1,1]) {
      if (D>3) box(T,F,Math.max(-W,s-.45),Math.min(W,s+.45),deck-.22,deck-.02,k>0?.9:-D,k>0?D:-.9,plank,wood,'');
      if (i%2===0 || i===n) {const [px,pz]=f.world(Math.max(-W+.15,Math.min(W-.15,s)),k*(D-.25));post(T,px,pz,level-1.2,y,.09,.09,8,rgb('#8f8d88'),x,false);sink.colliders.push({type:'cylinder',x:px,z:pz,r:.12,y0:level-1,y1:y,kind:'post'});}
    }
  }
  sink.colliders.push({type:'prism',ring:[[-W,-.9],[W,-.9],[W,.9],[-W,.9]].map(([a,b])=>f.world(a,b)),y0:level-.4,y1:deck,kind:'dock'});
  void luminance;void WALLS;void FADE;
}
