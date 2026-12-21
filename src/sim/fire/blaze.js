// How a block burns. Every home is a unit with a few seats where fire can sit: windows, eaves, roof. A seat takes heat, lights, grows,
// heats what is near and downwind, and is put out or kept from lighting by water. Pure: metres, seconds, no drawing.
import {clamp} from '../../game/core/math.js';

// A seat left alone goes from a first flicker to full in about half a minute; a house with all its seats alight stands a little over a minute.
/** However hard it burns, no home is gone in less time than this rate takes: long enough to see it, to turn to it and to win. */
const RUSH=.026;
/** How much slower a home goes while water comes down on its fire, and for a few seconds after. */
const FOUGHT=.5;
/** Seconds a home has to have burned without a break before it can be lost. */
const GRACE=9;
const GROW=.16,BURNT=.021,DRY=.021,FIRST=.1;
/** Metres over which one home heats another. */
export const REACH=30;

/** How much of a seat's heat reaches a place d metres off, dy above it: falls with distance, better upward. */
export const passes=(d,dy)=>Math.max(0,1-d/REACH)**2/(1+(d/5.5)**2)*clamp(1+dy*.12,.45,1.6);

/** Downwind is far hotter than upwind. dx,dz: the way from the fire to the place, any length. */
export function lean(dx,dz,wind) {
  const d=Math.hypot(dx,dz),w=Math.hypot(wind.x,wind.z);
  if (d<.01 || w<.01) return 1;
  return clamp(1+(dx*wind.x+dz*wind.z)/(d*w)*Math.min(1.25,w*.16),.22,2.25);
}

/**
 * units: [{id,tough,seats:[{kind,x,y,z,...}]}]. emit(type,{unit,seat}): 'light','out','lost','threat'.
 */
export function createBlaze({units,emit=()=>{}}) {
  const seats=units.flatMap(u=>u.seats.map(s=>Object.assign(s,{unit:u}))),links=[];
  for (const u of units) u.norm=Math.max(3,u.seats.length*.72);
  // Who heats whom never changes, only how much: worked out once.
  for (const a of seats) for (const b of seats) {
    if (a===b) continue;
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,b.y-a.y,dz),same=a.unit===b.unit;
    if (d>REACH) continue;
    const k=passes(d,b.y-a.y)*(same?.5:1.5);
    if (k>.004) links.push({a,b,dx,dz,k,same});
  }
  function reset() {
    for (const u of units) Object.assign(u,{damage:0,lost:false,lostFor:0,touched:false,state:'safe',fire:0,fought:0,since:0});
    for (const s of seats) Object.assign(s,{fire:0,heat:0,wet:0,ember:0,char:0,gain:0,out:0});
  }
  reset();
  const touch=u=>{if (!u.touched) {u.touched=true;emit('threat',{unit:u});}};
  function light(s,k=FIRST) {
    if (s.fire>0 || s.unit.lost) return false;
    s.fire=k;s.heat=1;s.ember=0;
    touch(s.unit);
    emit('light',{unit:s.unit,seat:s});
    return true;
  }
  /** A brand has come down on a seat and glows there for `warn` seconds before it takes. */
  function settle(s,warn) {
    if (s.fire>0 || s.ember>0 || s.unit.lost) return false;
    s.ember=warn;s.emberFor=warn;
    touch(s.unit);
    return true;
  }
  /** pace(unit): how fast it burns; spread: how readily fire passes from one home to the next; harm: how fast a burning home is lost; catches: how readily anything that is not alight takes heat; dry: how fast wet walls dry;
   *  whole: how readily the rest of a home takes once a good part of it burns. */
  function update(dt,{wind={x:0,z:0},pace=()=>1,spread=1,harm=1,catches=1,dry=1,whole=1}={}) {
    for (const u of units) {u.step=dt*pace(u);u.eases=1-(1-whole)*clamp(((u.fire ?? 0)/u.seats.length-.3)/.3,0,1);}
    for (const s of seats) s.gain=0;
    for (const l of links) {
      const {a,b}=l;
      if (a.fire<.12 || b.fire>0 || b.unit.lost) continue;
      b.gain+=a.fire*(a.unit.lost?.45:1)*l.k*(l.same?b.unit.eases:lean(l.dx,l.dz,wind)*spread);
    }
    for (const s of seats) {
      const u=s.unit,step=u.step;
      s.wet=Math.max(0,s.wet-dt*DRY*dry*(1+1.4*Math.min(1,s.gain)));
      if (u.lost) { // what is left of it burns down to a glow
        s.fire+=((u.lostFor<9?.95:.22)-s.fire)*Math.min(1,dt*(u.lostFor<9?.9:.16));
        continue;
      }
      if (s.ember>0) {
        s.ember-=step;
        if (s.wet>.3) {s.ember=0;emit('out',{unit:u,seat:s,ember:true});}
        else if (s.ember<=0) light(s,.16);
      }
      if (s.fire>0) {
        s.fire=Math.min(1,s.fire+step*GROW*(.3+s.fire)*(1.12-s.fire)*Math.max(0,1-s.wet*1.15)*(u.tough ?? 1));
        s.char=Math.min(1,s.char+step*.032*(.3+s.fire));
        continue;
      }
      s.heat=clamp(s.heat+(s.gain*catches*.34*Math.max(0,1-s.wet*1.25)-s.heat*.045)*step,0,1);
      if (s.heat>.4 && !u.touched) touch(u);
      if (s.heat>=1) light(s);
    }
    for (const u of units) {
      u.fire=u.seats.reduce((t,s)=>t+s.fire,0);
      if (u.lost) {u.lostFor+=dt;continue;}
      const k=Math.min(1,u.fire/u.norm);
      u.fought=Math.max(0,u.fought-dt/6);
      // What is half gone goes the faster.
      u.damage+=u.step*Math.min(RUSH,harm*BURNT*Math.pow(k,1.25)*(u.tough ?? 1)*(.7+1.1*u.damage)*(1-FOUGHT*u.fought));
      u.state=u.fire>0?'burning':u.seats.some(s=>s.ember>0 || s.heat>.4)?'threatened':'safe';
      // One that was put out and has just lit again gives time to turn to it, however near the end it was.
      u.since=u.fire>0?u.since+dt:0;
      if (u.since<GRACE) u.damage=Math.min(u.damage,.985);
      if (u.damage>=1) {u.lost=true;u.lostFor=0;u.state='lost';emit('lost',{unit:u});}
    }
  }
  /**
   * Water comes down at a point. Returns what it did: {killed, cooled, wetted, embers, seats:[{seat,k}]}.
   * A near miss helps: the edge of the burst still takes a share.
   */
  function douse(x,y,z,radius,amount) {
    const done={killed:0,cooled:0,wetted:0,embers:0,seats:[]};
    for (const s of seats) {
      const d=Math.hypot(s.x-x,(s.y-y)*.8,s.z-z);
      if (d>=radius) continue;
      const k=Math.min(1,1.25*(1-(d/radius)**2))*amount,was=s.fire;
      s.wet=Math.min(1,s.wet+k*1.15);
      s.heat=Math.max(0,s.heat-k);
      if (s.ember>0 && k>.12) {s.ember=0;done.embers++;emit('out',{unit:s.unit,seat:s,ember:true});}
      if (was>0 && !s.unit.lost) {
        s.fire=was-k;
        if (s.fire<.07) {s.fire=0;done.killed++;emit('out',{unit:s.unit,seat:s});}
        done.cooled+=was-s.fire;s.unit.fought=1;
      } else if (!s.unit.lost && k>.15) done.wetted++;
      done.seats.push({seat:s,k});
    }
    return done;
  }
  /** Heat from something else that burns close by: a tree, a fence. */
  function warm(x,y,z,k) {for (const s of seats) if (s.fire<=0 && !s.unit.lost) {const d=Math.hypot(s.x-x,(s.y-y)*.6,s.z-z);if (d<6) s.heat=Math.min(1,s.heat+k*(1-d/6)*Math.max(0,1-s.wet*1.25));}}
  return {units,seats,links,reset,update,douse,light,settle,warm,
    /** Seats alight, and how strongly in all, in homes that still stand. */
    get alight() {return seats.reduce((n,s)=>n+(s.fire>0 && !s.unit.lost?1:0),0);},
    get heat() {return seats.reduce((n,s)=>n+(s.unit.lost?0:s.fire),0);}};
}
