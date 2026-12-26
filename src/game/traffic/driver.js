// Driving decisions along the lane graph: following, signals, stop signs, yielding,
// lane changes. Pure: no three, no rendering. One `car` per vehicle:
//   {lane,prev,next,s (front bumper),v,a,len,spec,lat,latV,turn,wait,stopped,...}
import {idm,stopping,worthChanging} from './idm.js';
import {approachState,clears} from './signals.js';
import {following} from './path.js';
import {railStop} from '../trains/traffic.js';
import {mayTake,outwaited} from './guest.js';

// Visibility and traction affect cruising speed even where a bend sets the limit.
export const trafficPace=(rain,night,snow)=>(1-.18*rain)*(1-.1*night)*(1-.16*snow);

const ROAD={a:1.7,b:2.2,T:1.3,s0:2.1},CITY={a:2.2,b:2.4,T:1.0,s0:1.8}; // town drivers close up and pull away briskly at lights
/** No two drive alike: one hangs back and pulls away slowly, the next sits close behind. Each keeps their own way of it, in town and out. */
export function mannerOf(car) {
  if (!car.town) {
    const h=Math.abs(Math.sin((car.id ?? 0)*12.9898)*43758.5453)%1,k=Math.abs(Math.sin((car.id ?? 0)*78.233)*12543.123)%1,of=d=>({a:d.a*(.82+.36*k),b:d.b,T:d.T*(.74+.6*h*h+.12*h),s0:d.s0*(.85+.55*h)}),
      // The same driver before a line, something in the way, a gap to close: kept, not made anew at every step.
      kept=d=>{const m=of(d);return Object.assign(m,{line:{...m,s0:1.5},shy:{...m,s0:2.6},nose:{...m,s0:.5},zip:{...m,T:1.1},beside:{...m,T:1}});};
    car.town=kept(CITY);car.open=kept(ROAD);
  }
  return car.lane.speed<17?car.town:car.open;
}
const p={x:0,y:0,z:0,dx:0,dz:0,i:0};

/** Does a street lead only into turns whose own street is not there, or is a stub that does? Then it ends at its line, where there is room to turn. */
export const noWay=(lane,deep=0)=>!lane.isLink && lane.nextLanes.every(o=>o.isLink && (!o.nextLanes?.length || deep<3 && o.nextLanes[0].length<20 && noWay(o.nextLanes[0],deep+1)));

export function chooseNext(car,random,via=car.prev) {
  let options=car.lane.nextLanes;
  if (!options?.length || noWay(car.lane)) return null;
  // Not into a turn that leads nowhere (its street is not made), while another way is open.
  const shut=o=>o.isLink?!o.nextLanes?.length || o.nextLanes[0].shut:o.shut;
  if (options.length>1 && options.some(shut)) {const open=options.filter(o=>!shut(o));if (open.length) options=open;}
  // Between the two carriageways of a divided street the map has a short piece of lane. Who has just turned left onto it
  // goes on across: a second left there is a way back nobody meant, and two who do it from both sides ring the box shut.
  // (heal.js makes the way across where the map has none; it is for them alone.)
  const over=car.lane.over,turned=via?.isLink && via.turn==='l';
  if (over && !turned && options.length>1) options=options.filter(o=>o!==over);
  if (options.length>1 && turned && !car.lane.isLink && car.lane.length<26) {const on=options.filter(o=>o.turn!=='l' && o.turn!=='u' && !shut(o));if (on.length) options=on;}
  // With no route feed, keep a bus on its corridor and beside the curb.
  if (car.type==='bus' && options.length>1) {
    const through=options.find(o=>o.turn==='s' && o.nextLanes.length && !o.nextLanes[0].right) ??
      options.find(o=>o.turn==='s' && o.nextLanes.length);
    if (through) return through;
  }
  if (!car.lane.isLink && options.some(o=>o.turn)) {
    // By the turn, and by how much traffic the street beyond takes at this hour.
    const on=o=>o.nextLanes[0],weight=o=>(o.nextLanes.length?on(o).nextLanes?.length?1:.05:.02)*(o.turn==='s'?5:o.turn==='r'?2.2:o.turn==='l'?1.8:o.turn==='u'?(options.length>1?.02:1):1)*((o.nextLanes[0]?.q ?? 60)+1);
    let r=random()*options.reduce((t,o)=>t+weight(o),0);
    for (const o of options) if ((r-=weight(o))<=0) return o;
  }
  return options[Math.floor(random()*options.length)];
}

/** Sort each lane's cars front first. */
const filled=new Set(),frontFirst=(a,b)=>b.s-a.s;
export function indexCars(cars) {
  // Every lane that held someone last time is emptied, not only those that hold someone now: a car that left a lane
  // nobody else is on would otherwise stay listed there, a ghost that holds up the junction behind it.
  for (const l of filled) l.cars.length=0;
  filled.clear();
  for (const c of cars) if (c.lane) c.lane.cars.length=0;
  for (const c of cars) if (c.lane && c.mode==='drive') {
    c.lane.cars.push(c);filled.add(c.lane);
    // Both streams must compare the same positions even when one has already advanced this frame.
    c.startLane=c.lane;c.startS=c.s;c.startNext=c.next;c.startV=c.v;
  }
  // Each lane once: a stable sort of a list already sorted leaves it as it is, so sorting again per car changed nothing.
  for (const l of filled) if (l.cars.length>1) l.cars.sort(frontFirst);
}

/** Leader ahead along the route: {gap,v} (gap bumper to bumper). */
export function leaderOf(car,lane=car.lane,s=car.s,next=car.next,reach=90) {
  let best=Infinity,v=0,who=null;
  for (const o of lane.cars) if (o!==car && o.lane===lane && o.s>s-.01 && o.s-o.len-s<best) {best=o.s-o.len-s;v=o.v;who=o;}
  if (best<Infinity) return {gap:best,v,who};
  let d=lane.length-s,at=next,entry=lane.entry ?? 0;
  for (let k=0;k<8 && at && d<reach;k++) {
    let found=false;
    for (const o of at.cars) if (o!==car && o.lane===at && o.s>=entry) {const g=d+o.s-entry-o.len;if (g<best) {best=g;v=o.v;who=o;found=true;}}
    // Cars already past into the lane after, whose tails are still behind.
    if (found) break;
    d+=at.length-entry;
    entry=at.entry ?? 0;
    at=following(car,at);
  }
  return {gap:best,v,who};
}

/** Who came to a stop first, at an all-way stop: by the clock, then by number, so that no three can each wait for the next. */
const earlier=(o,car,time)=>{const a=o.came ?? time-o.stopped,b=car.came ?? time-car.stopped;return a<b || a===b && o.id<car.id;};
/** May this car enter its junction link now? Returns true when it must wait at the line. */
/** Why the last car told to wait waits, and for whom. */
export const held={why:'',by:null};
const hold=(why,by=null)=>{held.why=why;held.by=by;return true;};
/** Is this driver let through a knot past this one (traffic.js unknot)? */
const past=(car,o)=>!!o && (o===car.force || !!car.force && car.forceAll && o.mode==='drive' && o.v<.3 && o.stuck>4);
/** Two who turn left from opposite sides of a divided street cross each other's way in the middle. Where the piece between
 *  the carriageways is too short to stand on, the second waits at its line until the first is through. */
function leftOpposite(car,link,index) {
  const mid=link.nextLanes[0];
  if (!mid || mid.isLink || mid.length>8 || car.plan?.lane!==mid || car.plan.next?.turn!=='l') return null;
  const c=mid.points[0],a=link.points[0],dx=c[0]-a[0],dz=c[2]-a[2];
  for (const l of index.nearby(c[0],c[2],12)) for (const o of l.cars) {
    if (o===car || o.lane!==l || !(l.isLink || l.length<8) || !((o.plan && o.plan.lane===l.nextLanes?.[0]?o.plan.next:o.next)?.turn==='l' || l.turn==='l' || o.next?.turn==='l')) continue;
    const p=l.points[0],q=l.points.at(-1);
    if (l.isLink && l.turn==='s'?(q[0]-p[0])*dx+(q[2]-p[2])*dz<0:Math.hypot(o.x-c[0],o.z-c[2])<7) return o;
  }
  return null;
}
const lineOf=lane=>Math.min(lane.stopAt || lane.length,lane.length);
const ruled=lane=>lane && (lane.control==='stop' || lane.control==='signal' || lane.control==='yield');
export function mustWait(car,link,index,time) {
  const lane=car.lane,control=lane.control,d=lineOf(lane)-car.s;
  if (control==='signal' && lane.signal) {
    const state=approachState(lane,time),c=lane.controller;
    // Who has waited through the green for a gap in the oncoming traffic turns as that traffic stops for the amber.
    const last=state==='yellow' && link.turn==='l' && car.wait>2.5;
    const red=state==='red' || state==='yellow' && !last && stopping(car.v,Math.max(.1,d))<(car.brave ?? 3.1);
    // No right on red through a protected turn, pedestrian lead or clearance.
    const right=link.turn==='r' && car.stopped>.9 && state==='red' &&
      (!c || !c.stage.left && c.color==='green' && time-c.since>=6);
    if (red && !right) return hold('red');
  }
  if (control==='stop' && car.stopped<.75) return hold('stop');
  // Don't block the box: in only when there is room for the whole car beyond it.
  const exit=link.nextLanes[0],full=exit && roomBeyond(car,link,exit);
  if (full) return hold('exit',full);
  const crossing=link.turn==='s' && leftOpposite(car,link,index);
  if (crossing && !(car.wait>25)) return hold('inside',crossing);
  // A clear patch of pavement ahead does not give priority over approaching
  // traffic. Patience breaks ties between stationary drivers only.
  const patience=car.wait>14;
  // Two who each stand because of the other would stand for ever: nobody waits for a car that waits for it.
  // Nor for one that has no room beyond the junction and is not going to go.
  const mine=o=>o.v<.3 && (o.by===car && (o.stuck ?? 0)>1.5 || o.waiting && o.why==='exit' && !o.lane.isLink);
  const first=(l,turn)=>clears(l)?-1:rank(turn),own=first(lane,link.turn);
  for (const {link:other,merge,till} of index.conflicts(link)) {
    if (merge && fastMerge(lane,other)) continue; // zipped in drive()
    for (const o of other.cars) {
      if (o===car || o.lane!==other || mine(o)) continue;
      if (merge?o.s<other.length+o.len:o.s-o.len<till) return hold('inside',o);
    }

    const inside=other.guest;
    if (inside && inside.s-inside.len<(till ?? other.length) && !outwaited(car,inside)) return hold('inside',inside.body);
    if (merge && exit) for (const o of exit.cars) if (o.prev===other && o.s-o.len<2) return hold('merged',o);
    const from=other.prevLanes[0];
    if (!from) continue;
    // The first of the lane's own cars, then the player (guest.js), who counts as any car does.
    for (let k=0;k<2;k++) {
      const guest=k===1,o=guest?from.guest:from.cars[0];
      if (!o || o===car || !guest && mine(o)) continue;
      if (guest && (outwaited(car,o) || !mayTake(o,from,other))) continue;
      if (o.lane===other) return hold('entered',o); // entered earlier in this same step
      const comes=guest || o.next===other,who=guest?o.body:o;
      if (comes && o.s>(from.stopAt || from.length)+.6 && !(o.waiting && o.v<.2)) return hold('committed',who); // past its line, committed
      if (!comes || patience && o.v<.5 && (control==='stop' && from.control==='stop'?earlier(car,o,time):car.wait>o.wait)) continue;
      const gap=from.length-o.s;
      let priority;
      if (from.control==='signal' && from.signal) {
        // Red: it stops. Yellow: it stops unless it is too close and quick to.
        const st=approachState(from,time);
        if (st==='red' || st==='yellow' && stopping(o.v,Math.max(.1,(from.stopAt || from.length)-o.s))<3.1) continue;
        const theirs=first(from,other.turn);
        priority=own<theirs;
        // Equals (two lanes into one, or two turns that cross): whoever is nearer goes first, the earlier on a tie.
        if (own===theirs) {const near=lane.length-car.s,far=from.length-o.s;priority=far<near-.5 || Math.abs(far-near)<=.5 && o.id<car.id;}
        if (control==='signal' && lane.signal && approachState(lane,time)==='red') priority=true;
      } else if (from.control==='stop') {
        if (control!=='stop') priority=false;
        else priority=earlier(o,car,time);
        if (!(o.stopped>.6)) priority=false;
      } else if (from.control==='yield' && !ruled(lane)) priority=false;
      else priority=control==='stop' || control==='yield' || lane.minor || rank(link.turn)<rank(other.turn);
      if (!priority) continue;
      const eta=gap/Math.max(o.v,2.2);
      if (from.control==='stop'?gap<6:eta<(merge?4.2:4.6)) return hold('yield',who);
    }
  }
  return false;
}
/** Another way out of this lane that has room beyond, for who has waited long at a street that stays full; or null. */
export const elsewhere=car=>car.lane.nextLanes.find(o=>o!==car.next && o!==car.lane.over && o.isLink && o.turn!=='u' && o.nextLanes[0]?.nextLanes?.length && !noWay(o.nextLanes[0]) && !roomBeyond(car,o,o.nextLanes[0])) ?? null;
/** The car that leaves no room beyond the junction for this one, or null. Counts those already on their way in. */
function roomBeyond(car,link,exit) {
  let tail=Infinity,last=null;
  for (const o of exit.cars) if (o!==car && o.lane===exit && o.s-o.len<tail) {tail=o.s-o.len;last=o;}
  if (!last || last.v>1) return null; // empty, or moving off
  let need=car.len+2;
  for (const via of exit.prevLanes) {
    for (const o of via.cars) if (o!==car && o.lane===via) need+=o.len+2;
    const from=via.isLink?via.prevLanes[0]:null;
    if (from) for (const o of from.cars) if (o!==car && o.next===via && o.s>(from.stopAt || from.length)-.5) need+=o.len+2;
  }
  return tail<need?last:null;
}
const rank=turn=>turn==='s'?2:turn==='r'?2:turn==='l'?1:0;
/** Two streams that meet at speed: they take turns by distance, nobody stops at a line. */
const fastMerge=(lane,other)=>{
  const from=other.prevLanes[0];
  return lane.speed>14 && (from?.speed ?? other.speed)>14 && !ruled(lane) && !ruled(from); // where lights rule, zipLeader does not: they take turns here
};

/** Metres to the start of lane `exit` for a car about to enter it through `via` (the lane or link that feeds it). */
function toExit(o,via) {
  const lane=o.startLane ?? o.lane,s=o.startS ?? o.s;
  if (lane===via) return via.length-s;
  if ((o.startNext ?? o.next)===via) return lane.length-s+via.length;
  return Infinity;
}
/** Compare progress up to two seconds ahead while parallel, then use actual distance near the merge. */
export function zipLeader(car,index) {
  const via=car.lane.isLink?car.lane:car.next?.isLink || car.next?.temp?car.next:null,exit=via?.nextLanes?.[0];
  if (!exit || exit.prevLanes.length<2 || via.entry!==undefined) return null;
  // Only where nobody is told to stop: signals and stop signs sort the rest.
  if (ruled(car.lane.isLink?via.prevLanes[0]:car.lane)) return null;
  const mine=toExit(car,via);
  if (!(mine<120)) return null;
  let best=null;
  for (const other of exit.prevLanes) {
    if (other===via || other.entry!==undefined || ruled(other.isLink?other.prevLanes[0]:other)) continue;
    for (const lane of [other,...other.prevLanes]) for (const o of lane.cars) {
      if (o===car) continue;
      const d=toExit(o,other);
      if (d===Infinity) continue;
      const horizon=Math.min(2,Math.max(0,(Math.min(d,mine)-15)/30));
      const v=o.startV ?? o.v,lead=mine-d+(v-(car.startV ?? car.v))*horizon;
      if (lead>0 || lead===0 && o.id<car.id) {
        // Side by side is exactly when a gap has to open. Fade out the
        // parallel portion of road as the two streams converge.
        const gap=Math.max(.1,mine-d-o.len+Math.max(0,d-5)*.25);
        if (!best || gap<best.gap) best={gap,v,who:o};
      }
    }
  }
  void index;
  return best;
}

const joint=l=>l?.temp && l.entry!==undefined && l.prevLanes.length>0;
/** Is anybody let into this lane from the side, or into one of the `on` after it? */
const joined=(l,on)=>!l.isLink && l.prevLanes.some(joint) || on>0 && l.nextLanes.some(o=>joined(o,on-1));
/** That nobody is, which is so of nearly all lanes, is worked out once for each that has a driver on it, until the lanes change. */
function alone(lane,index) {
  if (lane.aloneAt!==index.rebuilt) {lane.aloneAt=index.rebuilt;lane.alone=!joined(lane,2);}
  return lane.alone;
}
/** A lane that ends beside one that runs on (heal's bridge into the side of it): the two streams close like a zip, whoever is nearer
 *  the point where they meet goes first, and the one behind leaves the gap while they are still side by side. */
export function sideZip(car,index=null) {
  let via=null,mine=0;
  const lane=car.lane,next=car.next;
  if (joint(lane)) {via=lane;mine=lane.length-car.s;}
  else if (joint(next)) {via=next;mine=lane.length-car.s+next.length;}
  let best=null;
  const meet=(o,d)=>{
    if (o===car || !(d>-o.len) || d>mine || d===mine && o.id>car.id || o.waiting && d>o.len+3 || o.by===car && o.v<.3 && o.stuck>1.5) return;
    const gap=Math.max(.1,mine-d-o.len+Math.max(0,d-8)*.25);
    if (!best || gap<best.gap) best={gap,v:o.startV ?? o.v,who:o};
  };
  const from=(l,d,to)=>{for (const o of l.cars) if ((!to || (o.startNext ?? o.next)===to) && (o.startLane ?? o.lane)===l) meet(o,d-(o.startS ?? o.s));};
  if (via) {
    if (mine>70) return null;
    const exit=via.nextLanes[0],E=via.entry;
    from(exit,E);
    if (E<60) for (const a of exit.prevLanes) if (a.entry===undefined) {from(a,E+a.length);if (a.isLink) for (const b of a.prevLanes) from(b,E+a.length+b.length,a);}
    return best;
  }
  if (index && !lane.temp && alone(lane,index)) return null;
  for (let l=lane,d=-car.s,k=0;l && k<3 && d<60;k++) {
    if (!l.isLink) for (const a of l.prevLanes) if (joint(a) && a.entry+d>0) {
      mine=a.entry+d;
      if (mine>70) continue;
      from(a,a.length);for (const b of a.prevLanes) from(b,a.length+b.length,a);
    }
    d+=l.length;l=k?following(car,l):next;
  }
  return best;
}

/** A gap that is only too small for comfort is let grow gently: as hard as it takes to stay off the one ahead, and he may be braking
 *  himself, but no emergency stop for somebody who has just come in ahead at the same speed. */
export function gently(a,v,lead) {
  if (a>-3 || !(lead.gap<1e3)) return a;
  const gap=Math.max(.3,lead.gap-1),slows=-(lead.who?.a ?? 0);
  let need=v>lead.v?(v-lead.v)**2/(2*gap):0;
  if (slows>.5) need=Math.max(need,v*v/(2*(gap+lead.v**2/(2*slows))));
  return Math.max(a,-Math.max(3,need*1.5+.7));
}

/** Advance one car's longitudinal state. obstacle: {gap,v}|null from the world around it. */
export function drive(car,dt,index,time,random,obstacle,haste=1,moveDt=dt) {
  const DRIVER=mannerOf(car);
  const lane=car.lane;
  let v0=Math.min(lane.speed*car.style*haste,index.limitAt(lane,car.s)*(.85+.15*car.style));
  if (!car.next) car.next=chooseNext(car,random);
  const left=lane.length-car.s;
  // The bends ahead, past a link that has next to no length (where one piece of a street carries on another) to the lane after it.
  // The lane across the first half of a divided junction may be just a
  // metre long. Choose its movement now so a left turn can brake on approach.
  const beyond=car.next?.isLink?car.next.nextLanes[0]:null;
  if (beyond && beyond.length<60 && beyond.nextLanes.length>1 && left<120 &&
      (car.plan?.lane!==beyond || !beyond.nextLanes.includes(car.plan.next))) {
    car.plan={lane:beyond,next:chooseNext({lane:beyond,type:car.type},random,car.next)};
  }
  let stop=Infinity,turnBrake=0;
  for (let at=car.next,d=Math.max(0,left),k=0,entry=lane.entry ?? 0;at && k<12 && d<120;k++) {
    const target=index.limitAt(at,entry);
    v0=Math.min(v0,Math.sqrt(target**2+2*1.8*d));
    if (at.isLink && at.turn!=='s' && car.v**2>target**2+4*d) turnBrake=Math.min(turnBrake,(target**2-car.v**2)/(2*Math.max(1,d)));
    // A short approach may begin inside the braking distance. See the line
    // through the preceding pieces, without guessing a turn at a fork.
    if (at.control==='stop' || at.control==='signal' && at.signal && approachState(at,time)==='red') {
      stop=d+lineOf(at)-entry;
      break;
    }
    d+=at.length-entry;entry=at.entry ?? 0;at=following(car,at);
  }
  v0*=car.pace ?? 1;
  let lead=leaderOf(car);
  if (lead.who && lead.who===car.force) lead={gap:Infinity,v:0,who:null}; // let round it (traffic.js unknot)
  // Going round one that stands at the kerb (traffic.js passing): what matters is who is ahead of that.
  if (car.pass && car.past && lead.who===car.past && car.past.lane===lane) {const o=car.past,far=leaderOf(car,lane,o.s+.02);lead={gap:far.gap+o.s-car.s,v:far.v,who:far.who};}
  // Home is just ahead: slow enough to turn in.
  if (car.home) {const h=car.home,d=h.lane===lane?h.s-car.s:lane.length-car.s+(car.next?.nextLanes?.[0]===h.lane?car.next.length:0)+h.s;v0=Math.min(v0,Math.sqrt(3.1*3.1+2*1.5*Math.max(0,d-1)));}
  let a=gently(idm(car.v,v0,lead.gap,lead.v,DRIVER),car.v,lead),why=lead.gap<60?'lead':'',by=lead.who;
  // Let through a knot (traffic.js unknot): who it was held by does not hold it for a while.
  if (car.force && !((car.forceT-=dt)>0)) car.force=null;
  const least=(b,w,o=null)=>{if (b<a && !past(car,o)) {a=b;why=w;by=o;}};
  if (turnBrake<0) least(turnBrake,'turn');
  if (obstacle) least(idm(car.v,v0,obstacle.gap,obstacle.v,DRIVER.shy),'obstacle',obstacle.what);
  const zip=zipLeader(car,index);
  if (zip) least(gently(idm(car.v,v0,zip.gap,zip.v,DRIVER.zip),car.v,zip),'zip',zip.who);
  const beside=sideZip(car,index);
  if (beside) least(gently(idm(car.v,v0,beside.gap,beside.v,DRIVER.beside),car.v,beside),'zip',beside.who);
  // Junction line.
  car.waiting=false;
  if (stop<Math.max(26,car.v*car.v/3.4+8)) least(idm(car.v,v0,Math.max(.05,stop+1.4),0,DRIVER.line),'approach');
  // A walker or player car can appear inside braking distance. Never move
  // the front bumper through them in a coarse simulation step.
  let barrier=obstacle?.what?.walks || obstacle?.what?.isPlayer?car.s+Math.max(0,obstacle.gap-.4):Infinity;
  if (car.stop) {
    const d=car.stop.gap;
    least(idm(car.v,v0,Math.max(.05,d+1.4),0,DRIVER.line),'bus');
    if (car.stop.lane===lane) barrier=Math.min(barrier,car.stop.dwell?car.s:car.stop.s);
  }
  const rail=railStop(car,lead);
  if (rail<Infinity) {
    least(idm(car.v,v0,Math.max(.05,rail+1.4),0,DRIVER.line),'rail');
    barrier=Math.min(barrier,car.s+rail);
  }
  if (!lane.isLink && car.next?.isLink) {
    // Waiting for a gap at a stop sign, a driver noses out past the line to see.
    const line=lineOf(lane)+(lane.control==='stop' && car.wait>.8 && car.id%3?Math.min(.4,(car.wait-.8)*.2):0),d=line-car.s;
    if (d>-.6 && d<Math.max(26,car.v*car.v/3.4+8)) {
      if (mustWait(car,car.next,index,time) && !(held.why!=='red' && past(car,held.by))) {
        least(idm(car.v,v0,Math.max(.05,d+1.4),0,DRIVER.line),held.why,held.by);
        car.waiting=true;
        if (ruled(lane)) barrier=Math.min(barrier,Math.max(car.s,line));
        if (d<3.2 && car.v<.35) {if (!car.stopped) car.came=time;car.stopped+=dt;if (held.why!=='red') car.wait+=dt;} // a red light is no reason to lose patience
      }
    }
  } else if (lane.entry!==undefined && !lane.prevLanes.length && car.next && left<30) {
    // Out of a forecourt: wait for a gap in the street.
    for (const o of car.next.cars) if (o!==car && !(o.by===car && o.v<.3 && o.stuck>1.5) && o.s>lane.entry-14-o.v*3 && o.s-o.len<lane.entry+4) {least(idm(car.v,v0,Math.max(.05,left-.5),0,DRIVER.nose),'street',o);car.waiting=true;break;}
    const o=car.next.guest;
    if (o && !car.waiting && o.s>lane.entry-14-o.v*3 && o.s-o.len<lane.entry+4 && !(o.v<2.5 && car.stuck>5)) {least(idm(car.v,v0,Math.max(.05,left-.5),0,DRIVER.nose),'street',o.body);car.waiting=true;}
  } else if (!car.next && left<60 && !car.sink) {
    // Where a lane beside goes on, short of the end: there has to be room left to pull over into it.
    const on=[lane.left,lane.right].some(id=>{const o=id && index.byId.get(id);return o && !o.isLink && !noWay(o);});
    least(idm(car.v,v0,Math.max(.05,left-(on?5:0)),0,DRIVER),'end');
  } // road ends here (unless it only ends where the world does)
  a=Math.max(-8.5,a);
  car.a=a;car.why=why;car.by=by;
  car.v=Math.max(0,car.v+a*dt);
  if (car.v<.04 && a<0) car.v=0;
  car.s+=car.v*moveDt;
  if (car.s>barrier) {car.s=barrier;car.v=0;}
  car.latT=Math.max(0,car.latT-moveDt);
  // Bound traversal even if a corrupt chain of empty links cycles.
  for (let hops=0;car.s>car.lane.length && car.next && hops<32;hops++) {
    car.s-=car.lane.length;
    car.s+=car.lane.entry ?? 0; // a way in from off the street joins part way along
    // The lanes behind, nearest first, for the axles that trail the front over a joint (traffic.js pointBack).
    car.back=[car.lane,...(car.prev && car.back?.[0]===car.prev?car.back.slice(0,22):car.prev?[car.prev]:[])];
    car.prev=car.lane;car.lane=car.next;
    if (car.plan?.lane===car.lane) {car.next=following(car,car.lane) ?? chooseNext(car,random);car.plan=null;}
    else car.next=chooseNext(car,random);
    car.stopped=0;car.wait=0;
    // Re-check priority next frame if this step reached a line on a tiny lane.
    if (ruled(car.lane) && car.s>=lineOf(car.lane)) {car.s=lineOf(car.lane);break;}
  }
  if (car.s>car.lane.length) {car.s=car.lane.length;car.v=0;car.done=true;}
  changeLane(car,dt,index,v0,lead,random);
  car.turn=indicator(car);
  return car;
}

// Look through tile seams and the short median of a divided road. Cancel
// after the rear axle has cleared the turn, not when the nose reaches the exit.
const turnSide=l=>l?.turn==='l' || l?.turn==='u'?-1:l?.turn==='r'?1:0;
export function indicator(car) {
  if (car.stop?.gap<30) return car.stop.dwell?2:1;
  if (car.home?.lane===car.lane && car.home.s-car.s<38) return 1;
  if (car.past && car.pass) return -1;
  if (car.latT>0) return -Math.sign(car.latFrom);
  if (car.intent) return car.intent.side;
  if (car.lane.isLink && turnSide(car.lane)) return turnSide(car.lane);
  if (car.prev?.isLink && car.s<car.len*.8 && turnSide(car.prev)) return turnSide(car.prev);
  const reach=Math.min(60,Math.max(42,car.v*3.4));
  for (let l=car.next,d=car.lane.length-car.s,k=0;l && k<6 && d<reach;k++) {
    if (l.isLink && turnSide(l)) return turnSide(l);
    if (l.isLink && l.length>12) break;
    d+=l.length;l=following(car,l);
  }
  return 0;
}

function changeLane(car,dt,index,v0,lead,random) {
  if (car.stop || car.home) {car.intent=null;return;}
  const DRIVER=mannerOf(car);
  if (car.intent && car.intent.lane!==car.lane) car.intent=null;
  car.think-=dt;
  if (car.think>0 || car.lane.isLink || car.latT>0) return;
  const intent=car.intent;
  car.intent=null;
  car.think=.8+random()*1.4;
  const lane=car.lane,left=lane.length-car.s;
  // A lane that leads nowhere while one beside it goes on must be left in time.
  const over=l=>!l.nextLanes?.length || noWay(l) || l.nextLanes.length===1 && l.nextLanes[0].temp && l.nextLanes[0].entry!==undefined;
  const ends=over(lane),must=ends && left<260;
  if (!must && (left<38 || car.s<16) || car.v<3 && !must) return;
  const own=must?-3*(1-left/260):idm(car.v,v0,lead.gap,lead.v,DRIVER),fast=lane.speed>19;
  for (const id of [lane.right,lane.left]) {
    const other=id && index.byId.get(id);
    if (!other || other.isLink || must && over(other) || intent && intent.target!==other) continue;
    const toLeft=id===lane.left;
    if (car.heavy && toLeft && !must && fast) continue; // trucks keep right
    index.at(lane,car.s,p);
    const s=index.project?index.project(other,p.x,p.z,car.s/lane.length*other.length):car.s/lane.length*other.length;
    // A lane that ends beside one going on is left up to its last metres (the other may end at the same junction and carry on through it).
    if (s<car.len+1 || s>other.length-(must?.5:4)) continue;
    let ahead=Infinity,av=0,behind=Infinity,bv=0;
    for (const o of other.cars) {
      if (o.s>=s) {if (o.s-o.len-s<ahead) {ahead=o.s-o.len-s;av=o.v;}} else if (s-car.len-o.s<behind) {behind=s-car.len-o.s;bv=o.v;}
    }
    const room=must?2.5:4;
    // Stopped at the end of its lane, a car takes a gap a driver behind can brake for (worthChanging judges how hard).
    if (ahead<room || behind<room+Math.max(0,bv-car.v)*(must && car.v<1?.5:1.2)) continue;
    const target=idm(car.v,v0,ahead,av,DRIVER),follower=behind===Infinity?0:idm(bv,bv+2,behind,car.v,DRIVER);
    // Keep right unless passing: a small pull to the right lane, a cost to the left one.
    const bias=fast?(toLeft?.3:-.25):toLeft?.05:0;
    if (!worthChanging({own,target,followerAfter:follower,threshold:must?-9:.45+bias,safe:must?-4.5:-2.5})) continue;
    index.at(lane,car.s,p);
    const x=p.x,y=p.y,z=p.z,dx=p.dx,dz=p.dz;
    index.at(other,s,p);
    // Signed sideways distance, positive to the right of travel (-left).
    const side=(p.x-x)*-dz+(p.z-z)*dx;
    if (dx*p.dx+dz*p.dz<.9 || Math.abs(p.y-y)>2 || Math.abs(side)>6 || Math.abs(side)<1) continue;
    // Announce before moving. Repeat the gap and follower checks after
    // the warning interval, in case someone has entered the blind spot.
    if (!intent) {car.intent={lane,target:other,side:Math.sign(side)};car.think=.8;return;}
    car.lane=other;car.s=s;car.next=chooseNext(car,random);car.prev=null;car.back=null;car.plan=null;
    other.cars.push(car);other.cars.sort(frontFirst);filled.add(other);
    car.done=false;car.sink=false;
    car.latFrom=-side;car.latT=car.latTime=Math.min(4.5,Math.max(2.2,car.v*.13));
    return;
  }
}
/** Current sideways offset (right positive) during a lane change. */
export function lateral(car) {return lateralAt(car,car.latT);}
/** The same with latT time left of the change (traffic.js looks .05 s ahead without a copy of the car). */
export function lateralAt(car,latT) {
  if (!(latT>0)) return 0;
  const t=latT/car.latTime;
  return car.latFrom*t*t*t*(10+t*(6*t-15));
}
