// The fight itself: how strong the monster still is, what it does next and where it is open meanwhile, and what a hit is worth.
// It knows neither the world nor the creature: main.js tells it what was hit and how long things took, and draws what it says. Pure.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;

/** Its three parts: what it can take at the start of each, how long it rests in them, and what it does. It hurls pieces of the town from
 *  the first, to be struck in the air. In the first part it comes on and shows its other ways in besides; in the second it hurls between
 *  everything it does; in the last it runs at the player. */
export const TEMPER=[{from:100,rest:4.6,acts:['hurl','breath','lunge','swipe']},{from:66,rest:3.6,acts:['hurl','breath','hurl','swipe','hurl','lunge']},{from:33,rest:2.6,acts:['charge','breath','charge','lunge']}];
/** How long it takes to get there follows from its road: minutes from the first throw to the wall, if nothing brings it down. All else
 *  follows from that: how fast it walks (its stops made up for as it goes, so that it is there on time), how often it stops, and how
 *  much it can take. How the fight goes does the rest: for one who is behind a hit does more, the spots are larger and stay open
 *  longer; for one well ahead less of all three. */
export const USUAL=5;
export const minutesOf=m=>Number(m)>=1 && Number(m)<=30?Number(m):USUAL;
/** Metres it gets on in a minute, its stops and all; the shortest and the longest round there is. */
const PACE=152,SHORTEST=2,LONGEST=8;
export const minutesFor=length=>clamp(Math.round(length/PACE*2)/2,SHORTEST,LONGEST);
/** Minutes a hit's worth was measured for; the pace, m/s from start to wall, that its rests are; the fastest it walks at all. */
const MEASURED=4.9,EVEN=2.9,FASTEST=12.5;
const BODY=1.65,OPEN=4.8,BROKEN=2.6,LAST=150,LASTLY=40,REELS=30;
/** Seconds from the start of a hurl until the piece leaves its claw, and what is left of the act then. */
export const HURL=3.5;
/** The share of a hit at this many seconds between throws: the same minute is as good with one ball as with a pile of them. */
export const shareOf=interval=>clamp(interval/6,.15,1.6);
/** How long a spot stays open: always long enough to see it, pick up and throw. */
export const windowOf=interval=>clamp(interval*1.25+1.5,5,12);

/**
 * first: the order it shows its ways in, so that the first has something to break (giant.js opener).
 * emit(type,e) tells what happens: 'temper'{n} 'act'{name,seconds,...} 'stage'{name,stage} 'open'{id,seconds} 'shut'{id} 'break'{id}
 * 'hit'{...} 'reel' 'lane'{index} 'topple'{index} 'ruin' 'over'{result}.
 * fit(name): whether the player can see the way in that goes with an act from where they are; for a lunge which knee, 1 or -1. It does
 * something else otherwise, or walks on a little until it can be seen.
 */
export function createRound({length,minutes=USUAL,first=TEMPER[0].acts,fit=()=>true,emit=()=>{},random=Math.random,patience=0}) {
  const whole=minutesOf(minutes)*60,even=length/whole,rests=clamp((even/EVEN)**1.5,.7,2.4),restOf=n=>TEMPER[n].rest*rests;
  const r={state:'reveal',hp:100,temper:0,s:0,speed:0,clock:0,interval:7,act:null,spots:{chest:0,throat:0,kneeL:0,kneeR:0,back:0,rock:0},broken:new Set(),taught:new Set(),
    lane:0,laneClock:0,held:0,asked:null,throws:0,hits:0,opens:0,chances:0,best:0,result:null};
  let since=0,rest=0,last='',order=0,stun=0,sidestep=1,blind=0,decided=null,walks=clamp(.5*rests**.4,.4,.75),ease=0; // walks: the share of its time it gets on in; ease -1…1: how much the player is helped
  const set=state=>{r.state=state;};
  let shown=null;

  function open(id,seconds) {r.spots[id]=seconds;r.chances++;emit('open',{id,seconds,first:!r.taught.has(id)});}
  function shut(id) {if (r.spots[id]>0) {r.spots[id]=0;emit('shut',{id});}}
  const shutAll=()=>{for (const id in r.spots) shut(id);};

  function begin(name,more={}) {
    const seconds=windowOf(r.interval)*(1+(ease>0?.25:.15)*ease);
    r.act={name,stage:'open',t:0,seconds,...more};
    last=name;
    if (name==='breath') open('chest',seconds);
    else if (name==='swipe') open('back',seconds+1);
    else if (name==='lunge') {sidestep=Math.abs(r.fits)===1 && r.fits!==true?r.fits:-sidestep;r.act.side=sidestep;open(sidestep<0?'kneeR':'kneeL',seconds);}
    else if (name==='hurl') {const left=clamp(seconds,7.5,ease>0?9.5+1.5*ease:9.5);r.act.seconds=left;open('rock',left);}
    else if (name==='charge') {r.act.seconds=clamp(seconds,6,9);open('throat',r.act.seconds);}
    emit('act',{...r.act});
  }
  function end() {
    const a=r.act;
    r.act=null;rest=restOf(r.temper);
    shutAll();
    if (a) emit('done',{name:a.name});
  }
  function choose() {
    shown??=[...first];
    // The first time round it shows its ways in, one by one; after that, in the first part, whichever it did not just do.
    const all=r.temper?TEMPER[r.temper].acts:shown;
    // patience: so often it looks again for what it wants to begin with, half a second later, before it begins with something else.
    if (!r.temper && !order && patience>0 && !fit(all[0])) {patience--;rest=.5;return;}
    // At the last it does what shows most of it, seen or not.
    const fits=name=>blind>4?name!=='lunge':(r.fits=fit(name));
    if (order<all.length || r.temper) {
      for (let k=0;k<all.length;k++) if (fits(all[(order+k)%all.length])) {
        // What could not be seen now is not left out: it changes places with what can.
        const name=all[(order+k)%all.length];
        if (k && !r.temper && order<all.length) {const i=all.indexOf(name);if (i<order) continue;[all[i],all[order]]=[all[order],all[i]];order++;} else order+=k+1;
        blind=0;
        return begin(name);
      }
    } else {
      const some=all.filter(n=>n!==last),from=random()*some.length|0;
      for (let k=0;k<some.length;k++) if (fits(some[(from+k)%some.length])) {blind=0;return begin(some[(from+k)%some.length]);}
    }
    blind++;rest=.8;
  }
  function stagger(seconds,e) {
    stun=seconds;
    shutAll();r.act=null;rest=Math.max(1.2,restOf(r.temper)-seconds*.5);
    emit('stagger',{...e,seconds});
  }
  function anger(n) {
    r.temper=n;order=0;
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
    ease+=(behind()*(behind()>0?trying():1)-ease)*Math.min(1,dt/10);
    const want=pace(),got=v=>{walks=clamp(walks+(v/want-walks)*Math.min(1,dt/40),.22,1);};
    if (stun>0) {stun-=dt;got(0);return;}
    const a=r.act;
    if (a) {
      a.t+=dt;
      if (a.name==='lunge') r.speed=want*.62;
      if (a.name==='charge') r.speed=a.t>1?want*1.3:0;
      if (a.name==='breath' && a.stage==='open' && a.t>=a.seconds) {a.stage='fire';a.t=0;a.seconds=3;shut('chest');emit('stage',{name:a.name,stage:'fire',seconds:3});}
      else if (a.name==='hurl' && a.stage==='open' && a.t>=HURL) {a.stage='air';emit('stage',{name:a.name,stage:'air',seconds:a.seconds-HURL});}
      else if (a.t>=a.seconds) {
        // Nobody stopped it: the piece strikes home, the claws do.
        if (a.name==='hurl' || a.name==='charge') emit('stage',{name:a.name,stage:'home'});
        end();
      }
    } else {
      r.speed=want;
      if ((rest-=dt*(since>40?.5:1))<=0 && r.s<length-30 && whole-r.clock>15) choose(); // nothing it could not end in time
    }
    r.speed*=free;got(r.speed);
    r.s=Math.min(length,r.s+r.speed*dt);
    if ((r.s>length-LAST || whole-r.clock<LASTLY) && r.temper<2 && !r.act && whole-r.clock>6) anger(2);
    if (r.s>=length) {shutAll();r.act=null;set('ruin');emit('ruin',{});}
  }
  /** How far the fight lags behind the time, -1..1. It feels a hit more from one who is behind, and less from one well ahead: a close
   *  finish for most, though not for one who hardly hits it. */
  const behind=()=>clamp((r.s/length*1.16-(1-r.hp/100))/.2,-1,1);
  /** 0…1: whether they hit it now and then. One who never does, or has stopped throwing, is not helped. */
  const trying=()=>since>40?0:r.throws<4?1:clamp((r.hits/r.throws-.15)/.3,0,1);
  /** As fast as it must walk, with the stops it makes, to be there when its time is up. The last of the way it does not stop. */
  function pace() {
    const way=length-r.s;
    return clamp(way/Math.max(.8,whole-r.clock)/lerp(1,walks,clamp((way-30)/110,0,1)),whole-r.clock>5?even*.4:even,Math.max(FASTEST,even*1.6));
  }
  function reel(dt) {
    r.reeling+=dt;
    // A throw waits for the way it may fall: it staggers round to that one, and to no other before it.
    if (r.asked?.index===r.lane) r.asked=null;
    if (r.asked) {
      if ((r.asked.left-=dt)<=0) {r.laneClock=0;r.lane=r.asked.index;r.asked=null;emit('lane',{index:r.lane});}
      return;
    }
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
  Object.defineProperties(r,{
    /** Seconds until it is there: it stands still once the thing is decided. */
    left:{get:()=>r.state==='ruin' || r.s>=length?0:Math.max(0,whole-(decided ?? r.clock))},
    /** How large a spot is to a throw, and how much a near miss is helped. */
    aim:{get:()=>1+(ease>0?.32:.14)*ease},
  });
  return Object.assign(r,{
    length,minutes:whole/60,
    start() {set('walk');rest=2.2;},
    update,
    /** lanes: how many ways it may fall, best first is not asked: the game numbers them. */
    sway(lanes,from=0) {r.lanes=lanes;r.lane=from;r.laneClock=0;r.asked=null;},
    /** Something was thrown while it must not fall that way: in so many seconds it sways the way of this index, where it may. */
    ask(index,seconds=0) {if (r.state==='reel') r.asked??={index,left:seconds};},
    /** A shell leaves the hand: the way it would fall waits for it. waits: it does not leave yet (hold() when it does). */
    thrown(waits=false) {
      r.throws++;
      if (r.throws>1) r.interval=lerp(r.interval,clamp(since,.5,11),.45);
      since=0;
      if (!waits) this.hold(); // each shell in the air holds it: one that misses does not free the way for one still flying
    },
    hold() {if (r.state==='reel') r.held++;},
    missed() {r.held=Math.max(0,r.held-1);},
    /** It went wide while the player was thrown about and could not aim: that one does not count. */
    excuse() {r.throws=Math.max(r.hits,r.throws-1);},
    /** part: of its body; weak: the spot struck, when it was one. Returns {damage,kind:'body'|'open'|'broken'|'shrug'|'last',...}. */
    hit({part,weak=null,power=1}) {
      if (r.state==='reel') {
        r.hits++;r.held=0;
        topple(true);
        return {damage:0,kind:'last',great:true};
      }
      if (r.state!=='walk') return {damage:0,kind:'shrug',great:false};
      const roaring=r.act?.name==='roar',was=weak && r.spots[weak]>0?'open':weak && r.broken.has(weak)?'broken':'body';
      const worth=(was==='open'?OPEN:was==='broken'?BROKEN:BODY)*power*shareOf(r.interval)*(roaring?.35:1)*MEASURED/(whole/60)*rests**.35*(1+(behind()>0?2.4:.35)*behind()),floor=r.temper<2?TEMPER[r.temper+1].from:0,before=r.hp;
      r.hp=Math.max(floor,r.hp-worth);
      const damage=before-r.hp;
      r.hits++;r.best=Math.max(r.best,worth);
      const out={damage:worth,taken:damage,kind:roaring?'shrug':was,great:was==='open',weak,part,power};
      if (was==='open') {
        r.opens++;r.taught.add(weak);
        out.stopped=r.act?.name ?? null;
        const seen=(r.seen?.[weak] ?? 0)+1;
        (r.seen??={})[weak]=seen;
        if (seen===2 && weak!=='rock') {r.broken.add(weak);emit('break',{id:weak});}
      }
      emit('hit',out);
      if (r.hp<=0) {
        shutAll();r.act=null;r.reeling=0;r.held=0;decided=r.clock;
        set('reel');emit('reel',{});
      } else if (r.hp<=floor) anger(r.temper+1);
      else if (was==='open') stagger(weak==='back'?3.2:4.2,{weak,side:weak==='kneeR'?-1:1});
      return out;
    },
    /** The game has played the end out. */
    over(result) {if (r.result) return;r.result=result;set('over');emit('over',{result});},
  });
}

// --- what is left of the town ---------------------------------------------------
/** What must stand for the town to count as saved, and for a win to be better than a C: shares of its buildings. */
export const HALF=.5,QUARTER=.25;
/**
 * Letters as in the other games, by what the player has in hand: whether they hit it, whether they took the ways in, and where they let
 * it fall. The town that stands is a bonus, for how much lies on its road is the place's doing; but no letter says more than the town
 * does: with less than half of it standing a win is a B at most, with less than a quarter a C. Whoever hits with everything has as much
 * at least. fell 0…1: how kind the ground was that it fell on.
 */
export function gradeOf({won,hits=0,throws=0,opens=0,chances=0,fell=0,saved=0}) {
  const aim=throws?hits/throws:0;
  if (!won) return aim>=.6?'D':'E';
  const k=68*aim+14*Math.min(1,chances?opens/chances/.6:0)+10*fell+8*saved;
  const letter=k>=91?'S':k>=80?'A':k>=64?'B':k>=44?'C':'D',most=saved<QUARTER?'C':saved<HALF?'B':'S';
  return 'SABCD'.indexOf(letter)<'SABCD'.indexOf(most)?most:letter;
}
/** The card's headline. It speaks of the city only where the city's own share bears it out; else of the monster. */
export const verdictOf=({won,saved=0,crushed=false})=>crushed?'Building lost':won?saved<HALF?'Monster stopped':'City saved':saved<HALF?'City lost':'It got through';
/** The share of a town that stands, by its buildings, as the number of those lost beside it on the card. By floor space two towers
 *  could be all of it: "2 % standing" with two buildings of nine gone. */
export const savedOf=(lost,buildings)=>buildings?1-lost/buildings:1;
/** Which ways it may fall: the kindest, the cruellest and one between, well apart. costs: [{yaw,cost}] round the compass. */
export function lanesOf(costs,apart=.85) {
  const gap=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b))),sorted=[...costs].sort((a,b)=>a.cost-b.cost),best=sorted[0],out=[best];
  const worst=sorted.filter(c=>gap(c.yaw,best.yaw)>apart).at(-1);
  if (worst) out.push(worst);
  const mid=(best.cost+(worst?.cost ?? best.cost))/2,third=sorted.filter(c=>out.every(o=>gap(c.yaw,o.yaw)>apart)).sort((a,b)=>Math.abs(a.cost-mid)-Math.abs(b.cost-mid))[0];
  if (third) out.push(third);
  return out;
}
/** Which ways to take and which to wait out. kept: what is to be protected lies there, and that is never good. Else good is the clear one, or the one that costs least where none is clear, so that there is
 *  always one to wait for. fell 0…1: how well it would be chosen, against what there was to choose from. */
export function judge(lanes) {
  const costs=lanes.map(l=>l.kept?Infinity:l.under?l.cost:0),best=Math.min(...costs),worst=Math.max(best,...costs.filter(Number.isFinite));
  lanes.forEach((l,i)=>{l.good=!l.kept && costs[i]<=best;l.fell=l.good?1:l.kept?0:.8*(worst-costs[i])/(worst-best);});
  return lanes;
}
