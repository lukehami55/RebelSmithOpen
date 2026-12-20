// The fight itself: how strong the monster still is, what it does next and where it is open meanwhile, and what a hit is worth.
// It knows neither the world nor the creature: main.js tells it what was hit and how long things took, and draws what it says. Pure.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;

/** What it can take at the start of each of its three tempers, and how it walks in them (m/s). */
export const TEMPER=[{from:100,pace:6.4,rest:5.5},{from:66,pace:7.3,rest:4.2},{from:33,pace:8.2,rest:3.2}];
const BODY=2.75,OPEN=6.8,BROKEN=4.4,LAST=150,REELS=30;
/** The share of a hit at this many seconds between throws: the same minute is as good with one ball as with a pile of them. */
export const shareOf=interval=>clamp(interval/6,.15,1.6);
/** How long a spot stays open: always long enough to see it, pick up and throw. */
export const windowOf=interval=>clamp(interval*1.25+1.5,5,12);

/**
 * emit(type,e) tells what happens: 'temper'{n} 'act'{name,seconds,...} 'stage'{name,stage} 'open'{id,seconds} 'shut'{id} 'break'{id}
 * 'hit'{...} 'reel' 'lane'{index} 'topple'{index} 'ruin' 'over'{result}.
 */
export function createRound({length,emit=()=>{},random=Math.random}) {
  const r={state:'reveal',hp:100,temper:0,s:0,speed:0,clock:0,interval:7,act:null,spots:{chest:0,kneeL:0,kneeR:0,back:0},broken:new Set(),taught:new Set(),
    lane:0,laneClock:0,held:false,throws:0,hits:0,opens:0,best:0,result:null};
  let since=0,rest=0,last='',order=0,stun=0,sidestep=1;
  const set=state=>{r.state=state;};

  function open(id,seconds) {r.spots[id]=seconds;emit('open',{id,seconds,first:!r.taught.has(id)});}
  function shut(id) {if (r.spots[id]>0) {r.spots[id]=0;emit('shut',{id});}}
  const shutAll=()=>{for (const id in r.spots) shut(id);};

  function begin(name,more={}) {
    const seconds=windowOf(r.interval);
    r.act={name,stage:'open',t:0,seconds,...more};
    last=name;
    if (name==='breath') open('chest',seconds);
    else if (name==='swipe') open('back',seconds+1);
    else if (name==='lunge') {sidestep=-sidestep;r.act.side=sidestep;open(sidestep<0?'kneeL':'kneeR',seconds);}
    emit('act',{...r.act});
  }
  function end() {
    const a=r.act;
    r.act=null;rest=TEMPER[r.temper].rest;
    shutAll();
    if (a) emit('done',{name:a.name});
  }
  function choose() {
    // The first time round it shows its three ways in, one by one; after that whichever it did not just do.
    const all=['breath','lunge','swipe'];
    if (order<3) return begin(all[order++]);
    const some=all.filter(n=>n!==last);
    begin(some[random()*some.length|0]);
  }
  function stagger(seconds,e) {
    stun=seconds;
    shutAll();r.act=null;rest=Math.max(1.2,TEMPER[r.temper].rest-seconds*.5);
    emit('stagger',{...e,seconds});
  }
  function anger(n) {
    r.temper=n;
    shutAll();r.act={name:'roar',stage:'roar',t:0,seconds:3.6};
    emit('temper',{n});
  }

  /** free 0..1: how freely it may walk just now (a house in its way is still coming down). */
  function update(dt,free=1) {
    r.clock+=dt;since+=dt;
    for (const id in r.spots) if (r.spots[id]>0 && (r.spots[id]-=dt)<=0) {r.spots[id]=0;emit('shut',{id});}
    r.speed=0;
    if (r.state==='reel') {reel(dt);return;}
    if (r.state!=='walk') return;
    if (stun>0) {stun-=dt;return;}
    const a=r.act;
    if (a) {
      a.t+=dt;
      if (a.name==='lunge') r.speed=pace()*.62;
      if (a.name==='breath' && a.stage==='open' && a.t>=a.seconds) {a.stage='fire';a.t=0;a.seconds=3;shut('chest');emit('stage',{name:a.name,stage:'fire',seconds:3});}
      else if (a.t>=a.seconds) end();
    } else {
      r.speed=pace();
      if ((rest-=dt)<=0 && r.s<length-30) choose();
    }
    r.speed*=free;
    r.s=Math.min(length,r.s+r.speed*dt);
    if (r.s>length-LAST && r.temper<2 && !r.act) anger(2);
    if (r.s>=length) {shutAll();r.act=null;set('ruin');emit('ruin',{});}
  }
  /** How far the fight lags behind the road, -1..1. It comes on faster against a player well ahead of it, and waits a little and
   *  feels a hit more for one who is behind: a close finish for most, though not for one who hardly hits it. */
  const behind=()=>clamp((r.s/length-(1-r.hp/100))/.22,-1,1);
  function pace() {
    const k=behind();
    return TEMPER[r.temper].pace*(k>0?lerp(1,.62,k):lerp(1,1.2,-k));
  }
  function reel(dt) {
    r.reeling+=dt;
    if (r.held) return;
    r.laneClock+=dt;
    const still=clamp(1.2+.7*r.interval,3,6.5);
    if (r.laneClock>still+1.3) {r.laneClock=0;r.lane=(r.lane+1)%r.lanes;emit('lane',{index:r.lane});}
    if (r.reeling>REELS) topple(false);
  }
  function topple(struck) {
    if (r.state!=='reel') return;
    set('topple');emit('topple',{index:r.lane,struck});
  }
  return Object.assign(r,{
    length,
    start() {set('walk');rest=2.2;},
    update,
    /** lanes: how many ways it may fall, best first is not asked: the game numbers them. */
    sway(lanes,from=0) {r.lanes=lanes;r.lane=from;r.laneClock=0;},
    /** A shell leaves the hand: the way it would fall waits for it. */
    thrown() {
      r.throws++;
      if (r.throws>1) r.interval=lerp(r.interval,clamp(since,.5,11),.45);
      since=0;
      if (r.state==='reel') r.held=true;
    },
    missed() {r.held=false;},
    /** part: of its body; weak: the spot struck, when it was one. Returns {damage,kind:'body'|'open'|'broken'|'shrug'|'last',...}. */
    hit({part,weak=null,power=1}) {
      if (r.state==='reel') {
        r.hits++;r.held=false;
        topple(true);
        return {damage:0,kind:'last',great:true};
      }
      if (r.state!=='walk') return {damage:0,kind:'shrug',great:false};
      const roaring=r.act?.name==='roar',was=weak && r.spots[weak]>0?'open':weak && r.broken.has(weak)?'broken':'body';
      const worth=(was==='open'?OPEN:was==='broken'?BROKEN:BODY)*power*shareOf(r.interval)*(roaring?.35:1)*(1+(behind()>0?1.1:.3)*behind()),floor=r.temper<2?TEMPER[r.temper+1].from:0,before=r.hp;
      r.hp=Math.max(floor,r.hp-worth);
      const damage=before-r.hp;
      r.hits++;r.best=Math.max(r.best,worth);
      const out={damage:worth,taken:damage,kind:roaring?'shrug':was,great:was==='open',weak,part,power};
      if (was==='open') {
        r.opens++;r.taught.add(weak);
        out.stopped=r.act?.name ?? null;
        const seen=(r.seen?.[weak] ?? 0)+1;
        (r.seen??={})[weak]=seen;
        if (seen===2) {r.broken.add(weak);emit('break',{id:weak});}
      }
      emit('hit',out);
      if (r.hp<=0) {
        shutAll();r.act=null;r.reeling=0;r.held=false;
        set('reel');emit('reel',{});
      } else if (r.hp<=floor) anger(r.temper+1);
      else if (was==='open') stagger(weak==='back'?2.6:3.4,{weak,side:weak==='kneeL'?-1:weak==='kneeR'?1:0});
      return out;
    },
    /** The game has played the end out. */
    over(result) {if (r.result) return;r.result=result;set('over');emit('over',{result});},
  });
}

// --- what is left of the town ---------------------------------------------------
/** Letters as in the other games, by the share of the town that stands. */
export function gradeOf({won,saved,seconds}) {
  if (!won) return saved>.8?'D':'E';
  const k=saved*100-Math.max(0,seconds-300)*.02;
  return k>=93?'S':k>=85?'A':k>=74?'B':k>=60?'C':'D';
}
/** Shares of a town by what stands in it: floor space. list: [{value,lost}]. */
export function savedOf(list) {
  let all=0,lost=0;
  for (const b of list) {all+=b.value;if (b.lost) lost+=b.value;}
  return all?1-lost/all:1;
}
/** Which ways it may fall: the kindest, the cruellest and one between, well apart. costs: [{yaw,cost}] round the compass. */
export function lanesOf(costs,apart=.85) {
  const gap=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b))),sorted=[...costs].sort((a,b)=>a.cost-b.cost),best=sorted[0],out=[best];
  const worst=sorted.filter(c=>gap(c.yaw,best.yaw)>apart).at(-1);
  if (worst) out.push(worst);
  const mid=(best.cost+(worst?.cost ?? best.cost))/2,third=sorted.filter(c=>out.every(o=>gap(c.yaw,o.yaw)>apart)).sort((a,b)=>Math.abs(a.cost-mid)-Math.abs(b.cost-mid))[0];
  if (third) out.push(third);
  return out;
}
