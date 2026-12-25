// What a house shows to someone walking past, by the years it was built in and the part of the country: how worn its walls are, the second
// door before its front door, a brick stoop or a poured one, a planter under the wide window, and the side wall where power, gas and
// telephone come in. Shapes are few boxes that dissolve by FADE.fine; only the gas meter and the plants are placed things.
import {hashPoint,rng} from '../../core/rng.js';
import {box,polygon} from './mesh.js';
import {FADE} from './shell.js';
import {FINISH,WALL,rgb,scale} from './style.js';
import {WALLS} from './palette.js';
import {OPEN} from './openings.js';

const own=(p,salt)=>rng(hashPoint(p.f?.seed ?? p.seed,p.seed,salt)),yearOf=p=>p.built?.year ?? 1975;

/** 0 (as built) to 1 (long past its last coat). Most owners paint, so age sets how far it may go and the house where it stands in that. */
export function wearOf(p) {
  const age=Math.max(0,Math.min(1,(2018-yearOf(p))/85));
  return p.kind==='mobilehome'?.35+.4*own(p,0x3a1)():Math.min(1,age*(.16+.84*own(p,0x3a1)()**2.4));
}

const STORM={northeast:[.62,.6,.55,.4,.14],midwest:[.6,.62,.56,.4,.12],northwest:[.3,.3,.24,.14,.05],south:[.34,.36,.3,.18,.06],texas:[.3,.34,.28,.12,.04],florida:[.3,.34,.3,.14,.06],california:[.24,.3,.28,.14,.04],desert:[.36,.44,.4,.24,.1]};
const AGES=[1940,1960,1980,2000],ageOf=y=>{const k=AGES.findIndex(v=>y<v);return k<0?4:k;};
/** The leaf before the front door: 0 none, 1 a glazed storm or screen door, 2 a steel security door (dry and hot states). */
export function stormDoor(p,unit=0) {
  const r=own(p,0x51+unit),g=p.district?.group,has=r()<(STORM[g] ?? STORM.midwest)[ageOf(yearOf(p))];
  return !has?0:/desert|california|texas/.test(g) && r()<.62?2:1;
}

/** Whether a brick wall is a face laid on a frame, with heads and sills of its own bricks, rather than a bearing wall with stone or poured ones. */
export const bareBrick=p=>yearOf(p)>=1940 || own(p,0x77)()<.45;

/** What the landing and steps are made of. */
export function stoopLook(p,style) {
  const r=own(p,0x91),year=yearOf(p),brick=style.code===WALL.brick || style.wainscot?.code===WALL.brick,dry=/desert|california|florida/.test(p.district?.group);
  if (r()<(year<1925?.12:year<1985?brick?.62:dry?.1:.3:brick?.35:.08)) return {finish:FINISH.brick,colour:scale(style.code===WALL.brick?style.wall:brick?style.wainscot.colour:WALLS.brick[Math.floor(r()*WALLS.brick.length)],.96)};
  return {finish:FINISH.concrete,colour:scale(style.skirt===WALL.brick?rgb('#8d8a84'):style.foundation,1.12)};
}

/**
 * A raised planter of brick along the wall under the wide front window, as built with ranches and split levels from the war to the seventies.
 * o: {p,place,F,face,w (the window),grade,style,entries}. Returns whether one was built.
 */
export function planter(sink,{p,F,w,grade,style,entries,place,face}) {
  const r=own(p,0xb3),year=yearOf(p);
  if (year<1948 || year>1979 || sink.planted===sink.owner || !(w.style===OPEN.triple || w.style===OPEN.pair) || w.w<1.7 || p.design.porch || r()>.4) return false;
  const half=w.w/2+.3+.5*r(),depth=.56,a=w.s-half,b=w.s+half,q=face.spans.find(v=>v.ground && a>v.s0+.05 && b<v.s1-.05);
  if (!q || entries.some(e=>e.F===F && Math.abs(e.s-w.s)<half+e.w/2+.35)) return false;
  const ground=[a,b].map(s=>grade(face,s,depth)),low=Math.min(...ground),top=Math.max(...ground)+.5;
  if (Math.max(...ground)-low>.4 || top>w.y-.22) return false;
  sink.planted=sink.owner;
  const brick=style.code===WALL.brick?style.wall:style.wainscot?.code===WALL.brick?style.wainscot.colour:WALLS.brick[Math.floor(r()*WALLS.brick.length)],t=sink.near('bldgTrim',FADE.trim),x=[FINISH.brick,FADE.trim],cap=[FINISH.soldier,FADE.trim];
  box(t,F,a,b,low-.15,top,depth-.1,depth,brick,x,'d');
  for (const [m,n] of [[a,a+.1],[b-.1,b]]) box(t,F,m,n,low-.15,top,0,depth-.1,brick,x,'dbf');
  box(t,F,a-.012,b+.012,top,top+.06,depth-.112,depth+.012,scale(brick,.92),cap,'d');
  polygon(t,[F(a+.1,top-.05,depth-.1),F(b-.1,top-.05,depth-.1),F(b-.1,top-.05,.01),F(a+.1,top-.05,.01)],[.05,.036,.025],null,[FINISH.concrete,FADE.trim]);
  const n=Math.max(2,Math.round((b-a)/.62)),bloom=Math.floor(r()*4);
  // The kit's potted plants, sunk to the rim.
  for (let k=0;k<n;k++) {const [X,Y,Z]=F(a+.1+(b-a-.2)*(k+.5)/n,top-.36,.25);sink.instance('home.pot',X,Y,Z,r()*6.28,.95,.95+.2*r(),.95,[5,3,14,12][(bloom+(k%2)) % 4]);}
  const l=face.line,ring=[[a,0],[b,0],[b,depth],[a,depth]].map(([s,o])=>place.frame.world(l.u+l.ru*s+l.nu*o,l.v+l.rv*s+l.nv*o));
  sink.colliders.push({type:'prism',ring,y0:place.floorY+low-.15,y1:place.floorY+top+.06,kind:'steps'});
  return true;
}

const GAS={northeast:.62,midwest:.88,northwest:.6,south:.5,texas:.62,florida:.08,california:.86,desert:.62},GREY=[.3,.31,.31];
/**
 * Round the electric meter at (s, g+1.35) on a side wall: a mast up to where the wire from the pole lands (until buried service became the
 * rule), the gas meter on its riser, the hoods of a dryer and a bath fan. free(s,half,y0,y1): the wall there is bare. o: {p,F,s,g,top,free,grade}.
 */
export function serviceWall(sink,{p,F,s,g,top,free,grade,yaw}) {
  const r=own(p,0xd7),year=yearOf(p),b=sink.near('bldgTrim',FADE.fine),metal=[FINISH.metal,FADE.fine],paint=[FINISH.paint,FADE.fine],group=p.district?.group;
  const head=Math.min(top-.42,g+5.4);
  if (year<1978 && head-g>2.6 && r()<.86) {
    box(b,F,s-.026,s+.026,g+2.4,head,.03,.082,GREY,metal,'bud');
    box(b,F,s-.055,s+.055,head,head+.12,.02,.17,scale(GREY,.85),metal,'b');
    // The loop the wire hangs in, so that rain runs off it and not in.
    polygon(b,[F(s-.012,head+.02,.16),F(s+.012,head+.02,.16),F(s+.06,head-.17,.3),F(s+.036,head-.17,.3)],[.03,.03,.03],null,metal);
    polygon(b,[F(s+.036,head-.17,.3),F(s+.06,head-.17,.3),F(s+.11,head+.1,.34),F(s+.086,head+.1,.34)],[.03,.03,.03],null,metal);
  }
  if (r()<(GAS[group] ?? .5)) {
    const at=[s+.85,s-.85,s+1.2,s-1.2].find(t=>free(t,.34,0,.95));
    if (at!==undefined) {const y=grade(at),[x,Y,z]=F(at,y,.02);sink.instance('home.gas',x,Y,z,yaw);}
  }
  for (const [chance,y,w] of [[.75,.42,.105],[.4,1.9,.085]]) {
    const pickAt=[1.9,-1.9,2.8,-2.8,3.7,-3.7][Math.floor(r()*6)],has=r()<chance,at=[s+pickAt,s-pickAt].find(t=>free(t,.2,y-.2,y+.3));
    if (!has || at===undefined || y<grade(at)+.18) continue;
    const c=year>1970 && r()<.7?rgb('#dcd9d0'):[.13,.085,.055];
    box(b,F,at-w,at+w,y-.02,y+.17,0,.05,c,paint,'b');
    // The flap leans out under its hood.
    polygon(b,[F(at-w,y-.03,.1),F(at+w,y-.03,.1),F(at+w,y+.15,.05),F(at-w,y+.15,.05)],scale(c,.8),null,paint);
    for (const k of [-1,1]) {const e=[F(at+k*w,y-.03,.1),F(at+k*w,y+.15,.05),F(at+k*w,y-.02,.05)];polygon(b,k>0?e.reverse():e,scale(c,.7),null,paint);}
  }
}
