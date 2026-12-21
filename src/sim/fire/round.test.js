import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlaze,lean,passes} from './blaze.js';
import {createRound,rate,verdict} from './round.js';
import {arcTo,createReach,fillOf,G,nudge,struck} from './aim.js';
import {rng} from '../../core/rng.js';

/** A street of wood houses 18 m apart, eight seats each, seen from stands that each face three of them. */
export function street(n=7) {
  return Array.from({length:n},(_,i)=>({id:'h'+i,seats:[[-4,2,0],[0,2,0],[4,2,0],[-3,4.6,0],[3,4.6,0],[-3,5.6,-3],[3,5.6,-3],[0,6.8,-5]].map(([x,y,z],k)=>({kind:k<3?'window':k<5?'eave':'roof',x:i*18+x,y,z}))}));
}
/** Plays a round with a bot. every: seconds between throws; miss: how far off they land (m); blind: share thrown anywhere. */
export function play({every=9,miss=1.2,blind=0,seed=1,n=7,amount=.95,radius=5,place=null}={}) {
  const R=rng(seed),units=place?place.units():street(n),log=[];
  let round;
  const blaze=createBlaze({units,emit:(type,e)=>log.push([type,e.unit.id])}),stands=place?place.stands(units):[0,2,4].filter(i=>i+2<n).map(i=>({view:units.slice(i,i+3).map(unit=>({unit,seats:unit.seats}))}));
  round=createRound({blaze,stands,random:R,emit:(type,e)=>{log.push([type,round?.time ?? 0]);if (type==='move') arrive=6;}});
  let arrive=0,clock=every*.6,last=-99,ran=0,idle=0,lull=0,longest=0;
  round.start();
  const dt=1/20;
  for (let i=0;i<20*600 && !round.over;i++) {
    if (arrive>0 && (arrive-=dt)<=0) round.arrived();
    round.update(dt);
    // How much of it passes with nothing to throw at, once it has begun and while the engine stands.
    if (round.phase!=='learn' && !round.moving) {ran+=dt;if (round.load<.3) {idle+=dt;longest=Math.max(longest,lull+=dt);} else lull=0;}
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
  return {round,blaze,log,...round.tally(),time:round.time,idle:idle/ran,longest};
}
const mean=(o,n=12)=>{const l=Array.from({length:n},(_,i)=>play({...o,seed:i+1}));return {share:l.reduce((s,q)=>s+q.saved/q.of,0)/n,met:l.reduce((s,q)=>s+q.met,0)/n,time:l.reduce((s,q)=>s+q.time,0)/n,idle:l.reduce((s,q)=>s+q.idle,0)/n,longest:Math.max(...l.map(q=>q.longest))};};
export {mean};

if (process.env.SHOW) for (const [name,o] of Object.entries({slow:{every:9},weak:{every:8,miss:3,blind:.2},wild:{every:6,miss:5,blind:.5},steady:{every:4},expert:{every:1.2,miss:.8},pile:{every:1.2,miss:4,blind:.4},idle:{every:60}})) {
  const r=mean(o);console.log(name.padEnd(8),'saved',r.share.toFixed(2),'of',r.met.toFixed(1),'time',r.time.toFixed(0));
}

test('heat passes to what is near, more above and downwind than below and upwind',()=>{
  assert.ok(passes(3,0)>passes(9,0) && passes(9,0)>passes(20,0));
  assert.equal(passes(40,0),0);
  assert.ok(passes(6,3)>passes(6,-3));
  const w={x:4,z:0};
  assert.ok(lean(5,0,w)>1 && lean(-5,0,w)<1);
  assert.equal(lean(5,0,{x:0,z:0}),1);
});
test('a fire grows, is put out by water near it, and wet walls do not light again for a while',()=>{
  const units=street(2),b=createBlaze({units}),s=units[0].seats[0];
  b.light(s,.3);
  for (let i=0;i<200;i++) b.update(.05,{spread:0});
  assert.ok(s.fire>.6);
  // Nearly three metres wide of it: an honest miss still takes a share.
  const was=s.fire,miss=b.douse(s.x+2.8,s.y,s.z,5,.95);
  assert.ok(miss.cooled>.2 && s.fire<was && s.fire>0);
  b.douse(s.x,s.y,s.z,5,.95);
  assert.equal(s.fire,0);
  assert.equal(b.settle(s,1),true);
  b.update(.05,{spread:0});
  assert.equal(s.ember,0);assert.equal(s.fire,0);
});
test('a brand glows for its warning before it takes, and not where it is wet',()=>{
  const units=street(2),b=createBlaze({units}),s=units[1].seats[7];
  b.settle(s,4);
  for (let i=0;i<75;i++) b.update(.05,{spread:0});
  assert.ok(s.ember>0 && s.fire===0);
  for (let i=0;i<10;i++) b.update(.05,{spread:0});
  assert.ok(s.fire>0);
});
test('whoever throws fast and well always has something to throw at, and still saves nearly all',()=>{
  for (const o of [{every:1.1,miss:1.5,blind:.3},{every:1.2,miss:.8},{every:1.2,miss:4,blind:.4}]) {
    const r=mean({...o,amount:.95},8);
    assert.ok(r.idle<.08 && r.longest<5 && r.share>.75,JSON.stringify(r));
  }
});
test('a home left to burn is lost once, and stays lost',()=>{
  const log=[],units=street(1),b=createBlaze({units,emit:t=>log.push(t)});
  units[0].seats.forEach(s=>b.light(s,.5));
  for (let i=0;i<20*120;i++) b.update(.05);
  assert.equal(units[0].lost,true);
  assert.equal(log.filter(t=>t==='lost').length,1);
  assert.equal(b.douse(0,3,0,9,1).killed,0);
});

test('the first fire waits for the first throw; nothing spreads before it',()=>{
  const r=play({every:1e9});
  assert.equal(r.round.phase,'learn');
  assert.equal(r.met,1);assert.equal(r.lost,0);assert.equal(r.of,7);assert.equal(r.saved,7,'a building the fire never came to stands, and counts');
});
test('a round lasts three to five minutes and every act comes in turn',()=>{
  for (const every of [2,5,10]) {
    const r=play({every,seed:4});
    assert.ok(r.time>170 && r.time<300,`${every}: ${r.time}`);
    if (r.round.over==='held') assert.equal(r.round.phase,'last');
  }
});
test('it is winnable slow and weak, better played better, and throwing at nothing is no use',()=>{
  const slow=mean({every:9}),weak=mean({every:8,miss:3,blind:.2}),wild=mean({every:6,miss:5,blind:.5}),expert=mean({every:1.2,miss:.8});
  assert.ok(slow.share>.45 && slow.share<.95,`slow ${slow.share}`);
  assert.ok(weak.share>.45,`weak ${weak.share}`);
  assert.ok(wild.share>.35 && wild.share<.9,`wild ${wild.share}`);
  // A perfect round is something to be proud of: not even the strongest arm has one every time.
  assert.ok(expert.share>.78 && expert.share<.999 && expert.share>=slow.share,`expert ${expert.share}`);
  assert.ok(expert.met>=4 && slow.met>=4);
});
test('nobody who throws waits long for something to hit',()=>{
  for (const every of [1.2,2.5,5.5]) {
    const r=mean({every,miss:1.2},10);
    assert.ok(r.longest<4,`${every}: ${r.longest}`);
  }
});
test('a home just lit again is never gone before anyone could turn to it',()=>{
  const units=street(1),b=createBlaze({units});
  units[0].damage=.97;units[0].seats.forEach(s=>b.light(s,.9));
  for (let i=0;i<20*8;i++) b.update(.05,{harm:9});
  assert.equal(units[0].lost,false);
  for (let i=0;i<20*4;i++) b.update(.05,{harm:9});
  assert.equal(units[0].lost,true);
});
test('whoever stops loses homes',()=>{
  const r=play({every:70,seed:3});
  assert.ok(r.lost>=2);
});
test('a tank that is wetted in time does not go',()=>{
  const log=[],units=street(3),blaze=createBlaze({units}),round=createRound({blaze,random:rng(2),emit:t=>log.push(t),hazards:[{kind:'gas',x:4,y:1,z:3}],stands:[{view:units.map(unit=>({unit,seats:unit.seats}))}]});
  round.start();round.thrown();
  for (let i=0;i<20*200 && !round.danger;i++) {if (i%160===0) round.thrown();round.update(.05);}
  assert.ok(round.danger);
  const at=round.danger;
  for (let i=0;i<3;i++) round.landed(blaze.douse(at.x,at.y,at.z,5,.6),at.x,at.y,at.z,5,.6);
  assert.equal(round.danger,null);
  assert.ok(log.includes('cooled') && !log.includes('boom'));
});
test('the mark rewards homes first',()=>{
  const stats={throws:20,helped:15,killed:8,embers:5,saves:1},all=rate({of:6,saved:6,harm:.05},stats),most=rate({of:6,saved:4,harm:.2},stats),none=rate({of:6,saved:0,harm:1},stats);
  assert.equal(all.grade,'S');
  assert.ok(all.mark>most.mark && most.mark>none.mark && all.points>most.points);
  assert.equal(none.grade,'D');
});

test('a soft thrower reaches what a strong one does, once known, and a harder throw is always faster',()=>{
  const soft=createReach(),hard=createReach();
  for (let i=0;i<4;i++) {soft.note(4.5);hard.note(22);}
  assert.ok(Math.abs(soft.launch(4.5)-hard.launch(22))<3);
  assert.ok(soft.launch(7)>soft.launch(4.5));
  const v=arcTo({x:0,y:9,z:0},{x:0,y:3,z:34},soft.launch(4));
  assert.equal(v.short,false);
});
test('water comes down on what it was sent at',()=>{
  for (const speed of [17,24,33]) for (const to of [{x:6,y:4,z:22},{x:-9,y:12,z:15},{x:0,y:0,z:30}]) {
    const from={x:0,y:9,z:0},v=arcTo(from,to,speed);
    if (v.short) continue;
    const t=Math.hypot(to.x,to.z)/Math.hypot(v.vx,v.vz);
    assert.ok(Math.abs(from.y+v.vy*t-G*t*t/2-to.y)<.35,`${speed} ${JSON.stringify(to)}`);
  }
});
test('help bends a near line a little and leaves a wide one alone',()=>{
  const mark={x:.5,y:.5},near=nudge({x:.53,y:.5},[mark],16/9),wide=nudge({x:.7,y:.5},[mark],16/9);
  assert.ok(near.x<.53 && near.x>.5 && near.mark===mark);
  assert.equal(wide.x,.7);assert.equal(wide.mark,null);
});
test('a shot without a screen point is read from its line',()=>{
  const p=struck({x:null,y:null,motion:[1,3,10]});
  assert.ok(p.x>.5 && p.y>.5);
  assert.deepEqual(struck({x:1.4,y:-.2,motion:null}),{x:1,y:0});
});
test('thrown from a pile each bomb is smaller, never nothing',()=>{
  assert.ok(fillOf(.5)>=.4 && fillOf(1.2)<fillOf(3) && fillOf(9)===1);
});
test('the end is called what it was',()=>{
  const said=(met,saved)=>verdict({of:met,saved,lost:met-saved}).result;
  assert.deepEqual([said(6,6),said(6,5),said(5,3),said(4,2),said(5,2),said(4,0),said(0,0)],['won','held','hard','lost','lost','lost','won']);
});
test('each act has a turn of its own: a move or a higher ladder, then an ember storm',()=>{
  for (const seed of [1,2,3,4]) {
    const {log}=play({every:5,seed}),from=log.findIndex(([t],i)=>t==='storm'),last=log.map(([t])=>t);
    assert.ok(from>0 && last.includes('flare') && (last.filter(t=>t==='move').length>=2 || last.includes('rise')),last.filter(t=>!/ember|lit|out/.test(t)).join(' '));
  }
});
