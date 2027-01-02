// One cover along a whole street wall and round its corner, as many blocks have: a flat metal canopy, one long awning, or a little shingled roof.
import {box,polygon} from './mesh.js';
import {FADE} from './shell.js';
import {FINISH,rgb,scale} from './style.js';
import {coveredAt} from './covers.js';
import {cutFace,onWalk,shut} from './corner-shop.js';
import {bayHall} from './landmark-fronts.js';

// [share, kind, colour, depth, height of the front edge, rise to the wall, height of the lip]
const KINDS=[[5,'flat','#34363a',2.1,3.05,0,.3],[2,'flat','#8d9092',2.1,3.05,0,.34],[1,'flat','#d9d5ca',2.1,3.05,0,.4],[3,'slope','#2f4a3c',1.5,2.6,.72,.24],[2,'slope','#5b2b2c',1.5,2.6,.72,.24],[3,'slope','#2d3138',1.5,2.6,.72,.24],
  [1,'slope','#2b3f5c',1.5,2.6,.72,.24],[1,'slope','#c9bfa8',1.5,2.6,.72,.24],[2,'slope','#6b5444',1.4,2.62,.72,.14]];
/** How many street walls of three fronts or more have one, of 100. */
const SHARE=22;

/** -> {runs:[{e, a, b (how far its outer edge goes past either end)}], kind, colour, d, y, rise, lip} or null. */
export function longCover(p,edges,{floor,top},tile) {
  const main=p.finish.main,f=main.fronts[0],n=(p.seed*7+(p.f.seed>>>3))%100;
  if (n>=SHARE || p.gallery || p.auditorium || p.wharf || f.look==='adobe' || top-floor<4.4 || !tile.surfaceAt) return null;
  // The marquee of a theatre hangs where such a cover would.
  if (p.biz?.tenants?.some(t=>bayHall(p,t))) return null;
  const street=e=>e.len>2.6 && !shut(p,e) && (e.role==='front' || e.role==='side' && p.corner?.includes(e.side) && onWalk(p,e,tile) || cutFace(p,e,edges));
  const own=edges.filter(street);
  if (own.reduce((t,e)=>t+(e.role==='front'?e.len:0),0)<11) return null;
  let k=(p.f.seed>>>9)%20;
  const [,kind,colour,depth,up,rise,lip]=KINDS.find(q=>(k-=q[0])<0),y=floor+up;
  // As deep as the walk allows, all round, and high enough over it wherever it goes.
  const fits=d=>own.every(e=>[.06,.28,.5,.72,.94].every(t=>[d*.5,d+.45].every(o=>{const [x,z]=e.at(e.len*t,o);return !/^(building|road|curb|water)$/.test(tile.surfaceAt(x,z)) && y-lip-tile.height(x,z)>2.15;}) && !coveredAt(p,e,e.len*t)));
  const d=[depth,1.15].find(fits);
  if (!d) return null;
  const on=new Set(own.map(e=>e.i)),L=edges.length;
  // Where the wall turns, both outer edges run on to the line between them; a wall that turns inwards takes that much off.
  const past=(e,q,way)=>{if (!on.has(q.i)) return 0;const c=e.nx*q.nx+e.nz*q.nz,s=(q.nx*e.rx+q.nz*e.rz)*way;return c<-.2?0:d*Math.sign(s)*Math.sqrt(Math.max(0,(1-c)/(1+c)));};
  return {runs:own.map(e=>({e,a:past(e,edges[(e.i+1)%L],-1),b:past(e,edges[(e.i+L-1)%L],1),shutA:!on.has((e.i+1)%L),shutB:!on.has((e.i+L-1)%L)})),kind,colour:rgb(colour),d,y,rise,lip};
}

/** emit(points,colour): one flat piece. */
function pieces({runs,colour:c,d,y,rise,lip,kind},emit) {
  const flat=kind==='flat',yo=flat?y:y-lip,hi=flat?y+lip:y,wall=y+(flat?lip:rise);
  for (const {e:{F,len},a,b,shutA,shutB} of runs) {
    const l=-a,r=len+b;
    emit([F(l,hi,d),F(r,hi,d),F(len,wall,.03),F(0,wall,.03)],flat?scale(c,1.12):c);
    emit([F(l,yo,d),F(r,yo,d),F(r,hi,d),F(l,hi,d)],scale(c,.92));
    emit([F(r,yo,d),F(l,yo,d),F(0,flat?y:wall-.05,.02),F(len,flat?y:wall-.05,.02)],scale(c,.5));
    if (shutA) emit([F(0,yo,.02),F(0,yo,d),F(0,hi,d),F(0,wall,.02)],scale(c,.8));
    if (shutB) emit([F(len,yo,d),F(len,yo,.02),F(len,wall,.02),F(len,hi,d)],scale(c,.8));
  }
}
export function drawLongCover(sink,q) {
  const T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.trim),flat=q.kind==='flat';
  pieces(q,(pts,c)=>polygon(T,pts,c,null,[flat?FINISH.metal:FINISH.dark,0]));
  if (flat) for (const {e} of q.runs) for (let i=0,n=Math.max(2,Math.round(e.len/3.4));i<n;i++) {
    const s=.45+(e.len-.9)*i/(n-1),y=q.y+q.lip;
    box(N,e.F,s-.07,s+.07,y+1.06,y+1.22,0,.05,q.colour,[FINISH.metal,FADE.trim],'b');
    for (const m of [.02,-.02]) polygon(N,[e.F(s-m,y,q.d-.14),e.F(s+m,y,q.d-.14),e.F(s+m,y+1.16,.05),e.F(s-m,y+1.16,.05)],[.08,.08,.08],null,[FINISH.metal,FADE.trim]);
  }
}
