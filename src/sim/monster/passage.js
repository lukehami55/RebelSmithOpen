// From where the helicopter is to where it wants to be, flown in one line: round what stands between or over it, whichever is the sooner, out
// of whatever motion it is in and to rest. Worked out before it is flown. Pure.
import {film,over} from './flight.js';

const lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** The bows that are tried: how far to the side, as a share of the way, and where along it the bow is widest; and last, for where all of
 *  those lose sight of it, how many metres higher than it has to be. */
export const BOWS=[[0,1],[.12,1],[-.12,1],[.28,1],[-.28,1],[.28,.6],[-.28,.6],[.28,1.6],[-.28,1.6],[.55,1],[-.55,1],[.9,1],[-.9,1],[0,1,15],[.28,1,15],[-.28,1,15],[0,1,32],[.28,1,32],[-.28,1,32],[.55,1,15],[-.55,1,15],[.55,1,40],[-.55,1,40],[.9,1,30],[-.9,1,30]];
/** No faster than this, m/s, and no harder a pull, m/s²: between two stands; when there is something to be in time for; and when the player wants to be there. */
export const PACES={ride:{most:34,hard:13},quick:{most:52,hard:26},dash:{most:210,hard:125}};

/** What a second at p costs with the monster at m, y: how high its shoulders are; seen: is it in sight? Nothing is as dear as losing it. Next comes
 *  being over its head: the picture is straight down then, and the cabin's floor before it. Last, looking down on it: it towers over the player. */
export const dearness=(p,m,y,seen)=>{const far=Math.hypot(p.x-m.x,p.z-m.z),down=(p.y-y)/Math.max(20,far);return (seen?0:7)+clamp((down-.25)*3,0,2.4)+(p.y>y?2.4*clamp((54-far)/18,0,1):0);};

/** What is left at t of the way it was already going, v m/s: it goes on that way, and comes round. 1 m/s at 0, nothing after `stop`. */
const coasts=(t,stop)=>t<stop?t*(1-t/stop)**3:0;

/**
 * from, to {x,y,z}; v {x,y,z}: how it moves now. need(x,z): the least height there; tight(x,z): the same close to either end, where it
 * stands between houses. worth(p,k)?: what a place on the way costs besides (the monster out of sight). A generator: one bow a step.
 * Returns {film,seconds,cost,lift,bow}.
 */
export function* passage({from,to,v=null,need,tight=need,worth=null,pace=PACES.ride,seconds=0,bows=BOWS,step=.1}) {
  const was=v && {x:v.x,y:v.y,z:v.z}; // as it is now: whoever asks may go on changing theirs, and the way would run off with it
  const dx=to.x-from.x,dz=to.z-from.z,flat=Math.hypot(dx,dz),px=flat?dz/flat:0,pz=flat?-dx/flat:0;
  let best=null;
  for (const [side,skew,rise=0] of flat<9?[[0,1]]:bows) {
    if (rise && bows.length>1 && !(best?.unseen>.4)) continue;
    const high=(from.y+to.y)/2+rise,clear=rise?(x,z)=>Math.max(need(x,z),high):need;
    const line=k=>{const w=side*flat*Math.sin(Math.PI*clamp(k,0,1)**skew);return [lerp(from.x,to.x,k)+px*w,lerp(from.z,to.z,k)+pz*w];};
    let metres=0,[ax,az]=line(0);for (let i=1;i<=24;i++) {const [x,z]=line(i/24);metres+=Math.hypot(x-ax,z-az);ax=x;az=z;}
    const {list,whole,top}=over({line,metres,y0:from.y,y1:to.y,clear,close:tight,seconds,...pace,step,near:18});
    let cost=whole+Math.max(0,top-Math.max(from.y,to.y))*.05+Math.abs(side)*1.2,unseen=0;
    if (worth && !(best && cost>=best.cost)) {const n=clamp(Math.round(whole*1.2),8,18);for (let i=1;i<n;i++) {const p=list[Math.round(i/n*(list.length-1))];unseen+=worth(p,i/n)*whole/(n-1);}}
    cost+=unseen;
    if (!best || cost<best.cost) best={list,cost,unseen,seconds:(list.length-1)*step,lift:top-Math.max(from.y,to.y),bow:rise?[side,skew,rise]:[side,skew]};
    yield;
  }
  const {list,...rest}=best,speed=was?Math.hypot(was.x,was.y,was.z):0,stop=Math.min(rest.seconds,clamp(speed*.16,1.2,3.6));
  // Its own way is a film; what is left of the way it was going is added as it is, so that the first moment has all of its speed.
  const way=film(list.map(p=>({x:p.x,y:p.y,z:p.z,yaw:0})),step);
  const flown={seconds:way.seconds,at(t) {const p=way.at(t),c=speed>.01?coasts(Math.max(0,t),stop):0;return {x:p.x+(was?.x ?? 0)*c,y:p.y+(was?.y ?? 0)*c,z:p.z+(was?.z ?? 0)*c};}};
  return {film:flown,to:{...to},...rest};
}
/** All of it at once. */
export function planned(options) {const g=passage(options);let r;do r=g.next(); while (!r.done);return r.value;}
