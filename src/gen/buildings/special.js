// Small kits for places that are known by what stands in rows: manufactured homes with their carports, storage units,
// covered boat slips.
import {pane,OPEN} from './openings.js';
import {box,polygon,post} from './mesh.js';
import {cap,ringEdges} from './flat.js';
import {orientedBox,frame as makeFrame,inside} from './poly.js';
import {neighbourClearance,groundAt} from './site.js';
import {FADE} from './shell.js';
import {hashPoint,rng} from '../../core/rng.js';
import {WALLS,rgb,nearest} from './palette.js';
import {ROOF,WALL,FINISH,scale,luminance,mappedWall} from './style.js';

const SHEET=['#d9d8d2','#c9c7be','#b9b7ae','#a39c8e','#8c8a84','#7a6d60','#6f7a74','#9a6f5c'].map(rgb),PALE=['#e6e2d6','#dcd6c6','#d3d6cf','#cfd6d8','#d8cdb8','#c9cbbd','#b9c4c4','#e3dccb','#c4b59e'].map(rgb);
/** Finish of a manufactured home: painted sheet walls and roof, skirting to the ground. */
export function mobileStyle(p,random) {
  // A colour the map states is the nearest of the pale factory finishes.
  const pick=PALE[Math.floor(random()*PALE.length)],seen=mappedWall(p.b)?.colour,wall=seen?nearest(PALE,seen):pick,roof=p.seen?nearest(SHEET,p.seen):SHEET[Math.floor(random()*4)];
  return {main:'lap',code:random()<.35?WALL.metal:WALL.lap,wall,accent:null,wainscot:null,gable:null,roofCode:ROOF.seam,roof,shutters:null,foundation:scale(wall,random()<.5?.8:.92),trim:random()<.6?rgb('#e9e6de'):scale(wall,.62),muntins:random()<.3};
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

/** Rows of rented units: low, long, alike, side by side. */
export function markStorage(records,places) {
  const row=r=>r.f.len>24 && r.f.len/r.f.wid>2.6 && r.f.wid>3.5 && r.f.wid<24 && r.f.fill>.75 && (r.f.height===0 || r.f.height<4.6),known=places.filter(p=>/self_storage|storage_facility|mini_storage/.test([p.category,...(p.kinds ?? [])].join(' ')) || /\b(self|mini)[ -]?storage|storage units\b/i.test(p.name));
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
