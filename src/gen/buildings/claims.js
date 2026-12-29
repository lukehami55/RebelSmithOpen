// Who may stand where. Every piece on a wall, and every piece on the ground before one, claims its place here; what comes later asks first and
// shifts, takes a smaller size or stays away. One ledger per building (mesh.js: Sink.own), in world metres, so that kits with frames of their
// own (wings, outlines, town fronts) see each other's pieces. Openings claim by themselves (openings.js: pane). Pure.
//
//   sink.claims.free('patio',F,s,y,w,h,lo,hi)      the nearest place on the wall for an opening, or null
//   hang(sink,'lamp',F,[[s,y],...],on)             the first of the spots that is free, now taken, or null
//   sink.claims.way(F,s0,s1,o1,y)                  the way out that a landing, a flight or a porch would block, or null
//   sink.claims.narrow(F,s,half,o1,y)              how wide a landing may be before it reaches into another way
//   sink.claims.fit(F,s,y,w,h)                    how wide a window may be there
//   sink.claims.storey=k                          what is taken from here on opens on storey k of the kit (0 the ground storey, as every kit begins)
//   sink.claims.stand(F,s0,s1,o1,y)                a floor out of doors: every gallery, balcony, upper porch and slab that is no collider says so
//   sink.claims.crosses(F,s0,s1,o1,y,low,own)      what a landing with its flight would run into, or null
//   beside(lo,hi,garage,s)                         plan stage: a door and a garage door on one wall, without a ledger

import {inside} from './poly.js';

// side, up: bare wall a piece keeps about it (its casing, lintel, and a hand's breadth), m. before: the way out it keeps free, m.
export const RULES={
  garage:{side:.14,up:.17,before:2.4},door:{side:.15,up:.14,before:.9},patio:{side:.12,up:.1,before:.8},window:{side:.1,up:.1},shutter:{side:0,up:0},bay:{side:.1,up:.1},
  lamp:{side:.02,up:.02},letters:{side:.04,up:.03},hose:{side:.05,up:.03},dish:{side:.05,up:.05},flag:{side:.05,up:0},
};
/** What hangs on a wall: half its width, how far it reaches below and above its own point. */
export const HUNG={lamp:[.12,.26,.12],letters:[.19,.16,.12],hose:[.2,.25,.2],dish:[.12,.12,.12],flag:[.05,.08,.1]};
const rule=kind=>RULES[kind] ?? RULES.window,NEAR=.4;
/** Room over the head on a landing, m. */
const HEAD=2;

export class Claims {
  constructor() {this.wall=[];this.ground=[];this.floors=[];this.solid=[];this.storey=0;}
  /** Something to stand on that has no collider of its own: a slab, a ramp, the floor of a gallery; from s0 to s1, o1 out from the wall, its top at y. */
  stand(F,s0,s1,o1,y) {this.floors.push({ring:[[s0,0],[s1,0],[s1,o1],[s0,o1]].map(([s,o])=>{const q=F(s,y,o);return [q[0],q[2]];}),y0:F(s0,y-.25,0)[1],y1:F(s0,y,0)[1]});}
  /** Takes a rectangle of wall: s its middle, y its foot, in the frame F(s,y,out) of that wall. */
  take(kind,F,s,y,w,h) {
    const c=spot(kind,F,s,y,w,h),{before}=rule(kind);
    was.F=null;
    c.storey=this.storey;
    this.wall.push(c);
    if (before) this.ground.push({...c,of:c,out:before,y1:c.y0+.1});
    return c;
  }
  /** The claim that a piece would run into, or null. */
  clash(kind,F,s,y,w,h) {
    const c=spot(kind,F,s,y,w,h);
    return this.wall.find(o=>{
      const t=on(c,o);
      return t!==null && Math.abs(t)<c.half+o.half+rule(kind).side+rule(o.kind).side-1e-6 && c.y0<o.y1+rule(o.kind).up && o.y0<c.y1+rule(kind).up;
    }) ?? null;
  }
  /** The free middle nearest to s between lo and hi (the ends of the wall), or null. */
  free(kind,F,s,y,w,h,lo,hi) {
    const a=lo+w/2+rule(kind).side,b=hi-w/2-rule(kind).side,c=spot(kind,F,0,y,w,h),spots=[Math.max(a,Math.min(b,s))];
    if (a>b) return null;
    for (const o of this.wall) {
      const t=on(c,o),need=c.half+o.half+rule(kind).side+rule(o.kind).side+.001;
      if (t!==null) spots.push(t-need,t+need);
    }
    return spots.filter(t=>t>=a-1e-6 && t<=b+1e-6).sort((p,q)=>Math.abs(p-s)-Math.abs(q-s)).find(t=>!this.clash(kind,F,t,y,w,h)) ?? null;
  }
  /** How much of the width of an opening lies in a door or a garage door that is there already, m. */
  doors(F,s,y,w,h) {
    const c=spot('window',F,s,y,w,h);
    let most=0;
    for (const o of this.wall) if (o.kind==='door' || o.kind==='garage' || o.kind==='patio') {
      const t=on(c,o);
      if (t!==null && c.y0<o.y1-.04 && o.y0<c.y1-.04) most=Math.max(most,Math.min(c.half,t+o.half)-Math.max(-c.half,t-o.half));
    }
    return most;
  }
  /** How much of its width an opening may keep about s so that it stands in no other: w, less, or 0. */
  fit(F,s,y,w,h) {
    const c=spot('window',F,s,y,w,h);
    let half=c.half;
    for (const o of this.wall) {
      const t=o.kind==='shutter'?null:on(c,o);
      if (t!==null && c.y0<o.y1+.02 && o.y0<c.y1+.02 && Math.abs(t)<c.half+o.half+.03) half=Math.min(half,Math.abs(t)-o.half-.1);
    }
    return Math.max(0,half*2);
  }
  /** The way out of a door or a garage that a landing, a flight or a porch would block, or null: on the ground from s0 to s1, from the wall out
   *  to o1, its top at y. own: the middle of the door it belongs to. */
  way(F,s0,s1,o1,y,own=null) {
    const c={...spot('steps',F,(s0+s1)/2,y-1,s1-s0,1),out:o1};
    return this.ground.find(o=>c.y1>o.y1 && !(own!==null && Math.abs(on(spot('steps',F,own,y,0,0),o) ?? 9)<.05) && crossed(c,o)) ?? null;
  }
  /** Whether the door c opens on an upper floor: its kit says so, or there is another way in or out right under it. */
  upstairs(c) {
    return c.storey>0 || this.wall.some(o=>{const t=o!==c && rule(o.kind).before?on(c,o):null;return t!==null && Math.abs(t)<c.half+o.half-.1 && o.y1<c.y0+.5;});
  }
  /**
   * What a landing before the door `own` and the flight down from it would run into, or null: from s0 to s1 along the wall and out to o1, its top at
   * y, its foot at low. Another opening behind it, the way out of another door, a porch or a post, a floor too low overhead.
   */
  crosses(F,s0,s1,o1,y,low,own) {
    const c=spot('steps',F,(s0+s1)/2,low,s1-s0,y-low);
    const pane=this.wall.find(o=>{const t=o===own || o.kind==='shutter' || HUNG[o.kind]?null:on(c,o);return t!==null && Math.abs(t)<c.half+o.half-.02 && o.y0<y-.05 && o.y1>low+.1;});
    if (pane) return pane;
    const way=this.ground.find(o=>o.of!==own && y>o.y1 && crossed({...c,out:o1},o));
    if (way) return way;
    const at=(s,o)=>{const q=F(s,y,o);return [q[0],q[2]];},rect=[at(s0,.05),at(s1,.05),at(s1,o1),at(s0,o1)],n=Math.max(1,Math.ceil((s1-s0)/.4)),m=Math.max(1,Math.ceil(o1/.4)),spots=[];
    for (let i=0;i<=n;i++) for (let j=0;j<=m;j++) spots.push(at(s0+(s1-s0)*i/n,.05+(o1-.05)*j/m));
    return [...this.solid,...this.floors].find(o=>o.kind!=='building' && o.y1>low+.2 && o.y0<y+HEAD && (o.ring?spots.some(p=>inside(...p,o.ring)) || o.ring.some(p=>inside(...p,rect)):inside(o.x,o.z,rect))) ?? null;
  }
  /** Half the width of a landing about s, `half` at most, that leaves the ways beside it free. */
  narrow(F,s,half,o1,y) {
    let w=half;
    while (w>.2 && this.way(F,s-w,s+w,o1,y,s)) w-=.05;
    return w;
  }
}
/** The ground before what a building opened in its walls, for all who place something out of doors (world/clearance.js): the step and the way out of
 *  every door at the ground, the room a car takes before a garage, and the view of every low window from its sill up. */
export function groundClaims(space,claims,id,height) {
  for (const c of claims.wall) {
    const door=/^(door|patio|garage)$/.test(c.kind);
    if (!door && !/^(window|bay)$/.test(c.kind)) continue;
    const ox=-c.rz,oz=c.rx,x=c.x+ox*.5,z=c.z+oz*.5,y0=c.y0-height(x,z),y1=c.y1-height(x,z);
    if (!space.known(x,z) || y0>(door?1.6:2.2) || y1<.4) continue;
    const reach=c.kind==='garage'?3:door?1.5+Math.max(0,y0)*1.6:1.1,hv=c.half+(door?.1:0);
    space.claim(door?'door':'view',{x:c.x+ox*reach/2,z:c.z+oz*reach/2,ux:ox,uz:oz,hu:reach/2,hv},{id,owner:door?id:'',y0:door?-1:Math.max(.3,y0),y1:door?2.4:y1});
  }
}
// One opening is asked about several times over before it is taken (openings.js: pane): where its frame lies is worked out once.
const was={F:null,s:0,y:0,x:0,y0:0,z:0,rx:0,rz:0};
function spot(kind,F,s,y,w,h) {
  if (was.F!==F || was.s!==s || was.y!==y) {
    const [x,y0,z]=F(s,y,0),[a,,b]=F(s+1,y,0);
    was.F=F;was.s=s;was.y=y;was.x=x;was.y0=y0;was.z=z;was.rx=a-x;was.rz=b-z;
  }
  return {kind,x:was.x,z:was.z,y0:was.y0,y1:was.y0+h,half:w/2,rx:was.rx,rz:was.rz};
}
/** Where along the wall of c the claim o stands, from the middle of c; null on another wall. */
function on(c,o) {
  const x=o.x-c.x,z=o.z-c.z;
  return c.rx*o.rx+c.rz*o.rz>.95 && Math.abs(z*c.rx-x*c.rz)<NEAR?x*c.rx+z*c.rz:null;
}
/** Two pieces of ground, each a rectangle out from its wall. */
function crossed(a,b) {
  const corners=c=>[[-c.half,0],[c.half,0],[c.half,c.out],[-c.half,c.out]].map(([s,o])=>[c.x+c.rx*s-c.rz*o,c.z+c.rz*s+c.rx*o]),A=corners(a),B=corners(b);
  return [[a.rx,a.rz],[-a.rz,a.rx],[b.rx,b.rz],[-b.rz,b.rx]].every(([x,z])=>{
    const p=A.map(q=>q[0]*x+q[1]*z),q=B.map(v=>v[0]*x+v[1]*z);
    return Math.max(...p)>Math.min(...q)+.02 && Math.max(...q)>Math.min(...p)+.02;
  });
}

/** Hangs a piece on the first of the spots [s,y] that is free; stands(s): whether there is wall. -> the spot, now taken, or null */
export function hang(sink,kind,F,spots,stands=null) {
  const [half,below,above]=HUNG[kind],{claims}=sink;
  const at=spots.find(([s,y])=>(!stands || stands(s-half) && stands(s+half)) && !claims?.clash(kind,F,s,y-below,half*2,below+above));
  if (!at) return null;
  claims?.take(kind,F,at[0],at[1]-below,half*2,below+above);
  return at;
}

/** Between the jambs of a garage door and of a front door beside it: with room for a lamp, and the least there may be. */
const LAMP=.62,LEAST=RULES.garage.side+RULES.door.side+.05,DOOR=.5,END=.2;
/**
 * A front door and a garage door on one stretch of wall, lo to hi. garage: {s, w}; s: where the door was wanted. The door moves first, to the side
 * it is on or to the other; then the garage goes to its end of the wall; then it is for one car.
 * -> {s, garage:{s,w}}, garage null where the wall is too short for both
 */
export function beside(lo,hi,garage,s) {
  if (!garage) return {s,garage};
  const a=lo+END+DOOR,b=hi-END-DOOR,clear=(g,gap)=>g.w/2+gap+DOOR,first=s<garage.s?-1:1;
  if (Math.abs(s-garage.s)>=clear(garage,LEAST)) return {s,garage};
  for (const g of [garage,...[garage.w,2.74].flatMap(w=>[-1,1].map(k=>({s:k*first<0?lo+END+w/2:hi-END-w/2,w}))).filter(g=>g.w<=garage.w)]) for (const gap of [LAMP,LEAST]) for (const k of [first,-first]) {
    const t=g.s+k*clear(g,gap);
    if (t>=a && t<=b) return {s:k<0?Math.min(t,Math.max(a,s)):Math.max(t,Math.min(b,s)),garage:g};
  }
  return {s:Math.max(a,Math.min(b,s)),garage:null};
}
