// A shop on a corner has two streets. Which walls count as street walls, how the corner itself is made (the wall cut off for a door behind an iron
// column, glass that meets at a slim post, or a pier), and the long wall down the second street of an old block: the shop's glass for one bay, then
// masonry with a window under each window above and a door to the flats. Never a blank wall on a pavement.
// The choice of the corner needs the plan alone (doors are laid out there); only what stands on the walk asks the ground.
import {box,polygon,post} from './mesh.js';
import {pane,casing,OPEN,shopPane} from './openings.js';
import {FINISH,scale} from './style.js';
import {shopOpening,shopGlass,shopSign,slant} from './storefront.js';
import {touchesWall} from './public-wall.js';
import {awning} from './retail.js';
import {shopSide} from './street-wall.js';

const PAINT=[FINISH.paint,0],PAVED=/^(sidewalk|hard|path|court|plaza)$/,STONE=[FINISH.concrete,0],CUT=1.5,STEP=[.3,.27,.23];
/** Fronts of before the war. */
export const oldLook=f=>/bracket|pier|front|stonefront/.test(f?.look ?? '');
/** Banks, offices and public counters have windows on their side street, not displays. */
const COUNTER=/\b(bank|credit u|post off|insur|financ|attorney|law |clinic|dent|library|museum|city hall|court|funeral)/;
const counter=p=>COUNTER.test(`${p.biz?.anchor?.place?.category} ${p.b.kind} ${p.b.name}`.replaceAll('_',' ').toLowerCase());

/** A wall another building stands against, or one without an opening. */
export const shut=(p,e)=>p.contacts?.[e.i]?.length || p.frontUses?.[e.i]==='closed';

/** Whether a mapped shop stands at that side of a building and not at its front: its pin lies nearer to it, close to the wall. */
function shopAt(p,i) {
  return (p.biz?.tenants ?? []).some(t=>{
    if (!t.text || !(t.place?.confidence>=.65)) return false;
    const [u0,v0,u1,v1]=p.reg.box,[u,v]=p.reg.frame.local(t.x,t.z),off=k=>[u1-u,v1-v,u-u0,v-v0][k],d=off(i);
    return Math.abs(d)<4 && d<off(p.front)-.75 && [0,1,2,3].every(k=>k===i || off(k)>-1);
  });
}
/** The sides whose shops go on round the corner. s: a side of the block face; own: the front's. The narrow
 *  old lot showed the second street a long brick wall unless a mapped shop stands there; a low shop, a block of two lots or
 *  more and one with three shops or more on the map are glazed on both. */
export function goesRound(p,s,own) {
  if (s.party>=s.len*.12 || s.lot) return false;
  const low=(p.massing.sized ?? p.massing.storeys)<2;
  // A street of shops says nothing about the long side of one old lot: two floors or more with one business keep the brick wall there.
  if (shopSide(s) && !counter(p) && !(own.width<=10 && !low && !(p.biz?.tenants?.length>1))) return true;
  if (s.street.weight>=1.1 && shopAt(p,s.side)) return true;
  if (counter(p)) return false;
  return s.street.weight>=1.1?low || own.width>14 || p.biz?.tenants?.length>2:low && s.street.weight>=.9 && s.width<24 && p.seed%10<6;
}

/** Paving o metres before a wall. */
export const paved=(tile,e,s,o)=>PAVED.test(tile.surfaceAt?.(...e.at(s,o)) ?? '');
/** Whether the walk comes up to the wall: a lawn between them makes it no shop wall. */
export function onWalk(p,e,tile) {
  if (!tile.surfaceAt) return true;
  const far=p.through?.includes(e.side)?4.2:2.7;
  return [.2,.5,.8].filter(f=>[1.6,far].some(o=>paved(tile,e,e.len*f,o))).length>1;
}
/** A wall beside or behind the front that looks on a street across a pavement. */
export const secondFront=(p,e,tile)=>(e.role==='side' || e.role==='rear') && e.len>4 && p.corner?.includes(e.side) && !shut(p,e) && onWalk(p,e,tile);

/** The wall round the corner at one end of a front (end 0: s=0, 1: s=len), where that is a street wall: its edge, or null. */
export function roundCorner(p,e,edges,end) {
  const q=edges[(e.i+(end?edges.length-1:1))%edges.length];
  return q && q.role==='side' && q.len>6 && p.corner?.includes(q.side) && !p.auditorium && !p.gallery && !shut(p,q) && !p.contacts?.[e.i]?.length &&
    Math.abs(q.nx*e.nx+q.nz*e.nz)<.17 && (q.nx*e.rx+q.nz*e.rz)*(end?1:-1)>0?q:null;
}
/** A corner that the outline itself cuts off: the short slanted wall between the front and a street wall beside it. -> the front's edge, or null */
export function cutFace(p,e,edges) {
  if (e.role!=='other' || e.len<2.7 || e.len>11 || shut(p,e)) return null;
  const [a,b]=[edges.at(e.i-1),edges[(e.i+1)%edges.length]],f=a.role==='front'?a:b,q=f===a?b:a;
  return f.role==='front' && q.role==='side' && p.corner?.includes(q.side) && f.nx*e.nx+f.nz*e.nz>.3 && q.nx*e.nx+q.nz*e.nz>.3?f:null;
}
/** How that corner is made: 'cut', 'glass' or 'pier'. w: the width of the shop on it; other: round it stands another shop, and a wall between the two. */
export function cornerPiece(p,e,edges,end,w,other=false) {
  const q=e.role==='front' && roundCorner(p,e,edges,end),f=p.finish.main?.fronts[0];
  if (!q || f?.look==='adobe') return null;
  const u=(p.seed*13+5)%100;
  // One door to a building stands on a corner.
  const kind=other || u>57 || counter(p)?'pier':oldLook(f) && p.massing.storeys>1 && w>=5 && u<38 && !(end && roundCorner(p,e,edges,0))?'cut':'glass';
  return {kind,end,edge:q};
}
/** An opening of a shop as the corner leaves it: glass up to the post, or up to the cut, where the door has gone. */
export function openToCorner(q,s0,s1,{kind,end,doorless=kind==='cut'}) {
  if (!q || kind==='pier' && !doorless) return q;
  const keep=kind==='cut'?CUT:kind==='glass'?.1:.44,in0=end?q.in0:s0+keep,in1=end?s1-keep:q.in1,o={...q,in0,in1,iw:in1-in0};
  if (doorless) Object.assign(o,{d:end?in1:in0,m0:0,m1:0,depth:0,plain:true});
  return in1-in0>1?o:q;
}
/** What the wall leaves open for it. */
export const cutTo=(q,s0,s1,piece)=>piece?.kind==='cut'?piece.end?[q.in0,s1]:[s0,q.in1]:[q.in0,q.in1];

/** The corner itself, once for its two walls, drawn from the front. */
export function drawCorner(sink,e,{kind,end,edge},{y0,low,head,wood,frame,k,tenant}) {
  const T=sink.buf('bldgTrim'),L=end?e.len:0,in_=end?-1:1,F=e.F;
  if (kind==='pier') return; // the wall itself
  if (kind==='glass') {box(T,F,L+(end?-.13:-.03),L+(end?.03:.13),low,head,-.13,.03,frame,PAINT,'bd');return;}
  // The point on the second wall, in the frame of the first.
  const [x,z]=edge.at(end?CUT:edge.len-CUT),dx=x-e.b[0],dz=z-e.b[1],far=[dx*e.rx+dz*e.rz,dx*e.nx+dz*e.nz],near=[L+in_*CUT,0],{F:G,len}=end?slant(F,near,far):slant(F,far,near);
  const gh=Math.min(head-.12,y0+3),dw=1.15,three=end?[near,[L,0],far]:[far,[L,0],near],flat=(y,c,x,flip)=>{const p=three.map(([s,o])=>F(s,y,o));polygon(T,flip?p.reverse():p,c,null,x);};
  polygon(T,[G(0,y0,0),G(len,y0,0),G(len,head,0),G(0,head,0)],wood,null,PAINT);
  flat(y0+.012,STEP,STONE);
  flat(head,scale(wood,1.3),PAINT,true);
  if (low<y0-.02) for (const i of [0,1]) {const [[a,b],[c,d]]=three.slice(i);polygon(T,[F(a,low,b),F(c,low,d),F(c,y0+.012,d),F(a,y0+.012,b)],STEP,null,STONE);}
  const display=shopPane(sink,G,y0,k&255,tenant?.food,tenant);
  display(len/2,y0+.02,dw,Math.min(2.45,gh-y0-.5),OPEN.entrance,scale(wood,.85),k&255,.1);
  if (gh-y0>2.8) display(len/2,y0+2.55,len-.3,gh-y0-2.6,OPEN.small,wood,k&255,.07);
  const [cx,,cz]=F(L+in_*.17,0,-.17);
  post(T,cx,cz,y0,head-.28,.12,.09,8,wood,PAINT,false);
  post(T,cx,cz,head-.28,head,.1,.2,8,wood,PAINT,false);
}

/** One window of such a wall, where nothing stands before it. */
function windowIn(sink,p,e,s,y,w,h,kind,ink,trim,k) {
  if (h<.7 || touchesWall(p,e,s-w/2,s+w/2) || sink.claims?.clash('window',e.F,s,y,w,h)) return false;
  pane(sink,e.F,s,y,w,h,kind,ink,k&255,.14);
  casing(sink,e.F,s,y,w,h,{kind:'sill',colour:trim});
  return true;
}
/**
 * The wall round the corner of a town front whose shops do not go on along it. level(s0,s1): the floor and the head of the shops there; shell(cut): draws
 * the wall. shop: the one on the corner ({t,k,piece}), or null where the corner is no shop's.
 */
export function returnWall(sink,p,e,f,{floor,top,seed,grade,open,storeys,long},{shop,level,shell,walk}) {
  const end=toFront(p,e),old=oldLook(f),rear=e.role==='rear',glazed=walk && !rear && !counter(p),reach=long?0:Math.min(1.1,open-.5);
  // The first bay belongs to the shop on the corner: its glass, its colours, its name again.
  const w1=Math.min(e.len,Math.max(3.4,Math.min(5.8,e.len*.34))),s0=end?e.len-w1:0,s1=s0+w1,at=level(s0,s1),piece={kind:shop?.piece?.kind ?? 'pier',end,doorless:true};
  const q=glazed && at.head-at.y0>=2.4 && !touchesWall(p,e,s0,s1) && openToCorner(shopOpening({s0,s1,s:(s0+s1)/2,width:1},{seed,old}),s0,s1,piece);
  const head=q?at.head:floor+Math.min(3.35,top-floor-1.35),low=q?Math.min(floor,at.y0):floor,from=q?w1+.1:.6,to=e.len-.6;
  shell(q?{open:[cutTo(q,s0,s1,piece)],low,head}:null,low);
  if (q) {
    const t=shop?.t ?? null,k=shop?.k ?? q.k,y0=at.y0;
    shopGlass(sink,e.F,{...q,k},{y0,low,head,old,seed,tenant:t,colour:f.shop,wall:scale(f.colour,.8)});
    shopSign(sink,e.F,{s0:s0+.15,s1:s1-.15,head,y1:storeys>1?head+.86:top-(f.look==='bracket'?1.05:.5),y0,t,seed,k,old,trim:f.trim,wall:f.colour,reach});
  }
  // Then the wall: a window under each window above, a door to the flats.
  const door=storeys>1 && e.len>9 && to-from>3 || !glazed,ink=scale(f.shop,.8);
  if (door && to-from>1.6) {
    const s=end?1.5:e.len-1.5,y=Math.max(floor-1,Math.min(floor+.02,grade(s)+.03));
    if (grade(s)<y+.3 && !touchesWall(p,e,s-.6,s+.6) && !sink.claims?.clash('door',e.F,s,y,1,2.15)) {
      pane(sink,e.F,s,y,1,2.15,rear?OPEN.service:OPEN.doorLite,ink,seed,.18);
      if (open>1.8 && !rear) box(sink.buf('bldgTrim','all',false),e.F,s-.75,s+.75,y+2.3,y+2.42,0,.7,f.trim,PAINT,'b');
    }
  }
  const n=Math.max(1,Math.round((e.len-.9)/3.1)),step=(e.len-.9)/n,shade=glazed && reach>.6 && seed%4<2;
  const [w,h,sill,pattern]=[[1.7,1.15,1.55,OPEN.punched],[1.25,1.8,.85,OPEN.hung],[2,1.75,.8,OPEN.store]][glazed?seed%3:1];
  for (let i=0;i<n;i++) {
    const s=.45+step*(i+.5),t=end?e.len-s:s,ww=Math.min(w,step-.7);
    if (t-ww/2<from+.15 || t+ww/2>to+.4 || ww<.7) continue;
    const y=Math.max(floor+sill,grade(s)+.6),hh=Math.min(h,head-.1-y);
    if (windowIn(sink,p,e,s,y,ww,hh,pattern,ink,f.trim,seed+i*7) && shade) awning(sink,e,s-ww/2-.12,s+ww/2+.12,Math.max(y+hh-.5,grade(s)+2.3),f.awning ?? f.shop,.62,.75);
  }
}
/** A few windows in the plain wall of a low building that a street looks at, between its piers and clear of its doors. */
export function sideWindows(sink,p,e,{floor,top,colour,seed,grade}) {
  const bays=Math.min(16,Math.ceil(e.len/6.6)),bay=(e.len-.38)/bays,w=Math.min(1.35,bay/2-.7),head=Math.min(floor+2.45,top-.6);
  if (w<.7) return;
  for (let i=0;i<bays*2;i++) {
    const s=.19+bay*(i+.5)/2,y=Math.max(floor+1.05,grade(s)+.7);
    if ((seed+i*3)%7) windowIn(sink,p,e,s,y,w,head-y,OPEN.punched,scale(colour,.5),colour,seed+i*5);
  }
}
/** Which end of a wall meets the front: 1 at s=len. */
export function toFront(p,e) {
  const v=[e.a,e.b].map(([x,z])=>{const [u,w]=p.reg.frame.local(x,z);return [u,w,-u,-w][p.front];});
  return v[0]>v[1]?1:0;
}
