import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlaze,lean,passes} from './blaze.js';
import {createRound,rate} from './round.js';
import {arcTo,createReach,fillOf,G,nudge,struck} from './aim.js';
import {rng} from '../../core/rng.js';

/** A street of wood houses 18 m apart, eight seats each, seen from stands that each face three of them. */
export function street(n=7) {
  return Array.from({length:n},(_,i)=>({id:'h'+i,seats:[[-4,2,0],[0,2,0],[4,2,0],[-3,4.6,0],[3,4.6,0],[-3,5.6,-3],[3,5.6,-3],[0,6.8,-5]].map(([x,y,z],k)=>({kind:k<3?'window':k<5?'eave':'roof',x:i*18+x,y,z}))}));
}
/** Plays a round with a bot. every: seconds between throws; miss: how far off they land (m); blind: share thrown anywhere. */
export function play({every=9,miss=1.2,blind=0,seed=1,n=7,amount=.95,radius=5}={}) {
  const R=rng(seed),units=street(n),log=[];
  let round;
  const blaze=createBlaze({units,emit:(type,e)=>log.push([type,e.unit.id])}),stands=[0,2,4].filter(i=>i+2<n).map(i=>({view:units.slice(i,i+3).map(unit=>({unit,seats:unit.seats}))}));
  round=createRound({blaze,stands,random:R,emit:(type,e)=>{log.push([type,round?.time ?? 0]);if (type==='move') arrive=6;}});
  let arrive=0,clock=every*.6,last=-99;
  round.start();
  const dt=1/20;
  for (let i=0;i<20*600 && !round.over;i++) {
    if (arrive>0 && (arrive-=dt)<=0) round.arrived();
    round.update(dt);
    if (Number.isFinite(every) && (clock-=dt)<=0 && !round.moving) {
      clock=every*(.7+.6*R());
      round.thrown();
      const seats=stands[round.stand].view.flatMap(v=>v.unit.lost?[]:v.seats),worth=s=>s.ember>0?1.5-s.ember*.05:s.fire>0?1-Math.abs(s.fire-.6):s.heat>.5?.4:-1;
      const s=R()<blind?seats[Math.floor(R()*seats.length)]:seats.slice().sort((a,b)=>worth(b)-worth(a))[0];
      if (s) {
        const x=s.x+(R()-.5)*2*miss,y=s.y+(R()-.5)*miss,z=s.z,fill=fillOf(round.time-last),k=amount*fill,r=radius*Math.cbrt(fill);
        round.landed(blaze.douse(x,y,z,r,k),x,y,z,r,k);
      }
      last=round.time;
    }
  }
  return {round,blaze,log,...round.tally(),time:round.time};
}
const mean=(o,n=12)=>{const l=Array.from({length:n},(_,i)=>play({...o,seed:i+1}));return {share:l.reduce((s,q)=>s+q.saved/q.met,0)/n,met:l.reduce((s,q)=>s+q.met,0)/n,time:l.reduce((s,q)=>s+q.time,0)/n};};
export {mean};

if (process.env.SHOW) for (const [name,o] of Object.entries({slow:{every:9},weak:{every:8,miss:3,blind:.2},wild:{every:6,miss:5,blind:.5},steady:{every:4},expert:{every:1.2,miss:.8},pile:{every:1.2,miss:4,blind:.4},idle:{every:60}})) {
  const r=mean(o);console.log(name.padEnd(8),'saved',r.share.toFixed(2),'of',r.met.toFixed(1),'time',r.time.toFixed(0));
}
