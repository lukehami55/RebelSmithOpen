// One round at one block: what lights, when and where, so that it builds from a single small fire to a last stand in about four minutes,
// for a child who throws every ten seconds and for a strong arm with a pile beside it. It reads how often and how well water lands and
// gives each a little more fire than they can hold: where the street stands better than it should by now the fire runs faster and breaks
// out in more places, where it stands worse it slows. It never puts a fire out for them, and no home goes before it has burned a while. Pure.
import {clamp} from '../../game/core/math.js';
import {fillOf} from './aim.js';

export const PHASES=['learn','spread','turn','last'];
/** Seconds of each after the first; the first ends when its fire is out. */
export const LENGTH={spread:78,turn:80,last:58};
/** Seconds an ember can be seen glowing on a roof before it takes. */
export const WARN=8.5;
// Fire (seats fully alight) an ordinary slow thrower can just about hold, by phase: at its start and at its end.
const LOAD={learn:[1,1],spread:[2,3.5],turn:[3.5,5.5],last:[5,7]},EVERY={learn:99,spread:10,turn:7,last:6};

// How slowly it may burn when there is more of it than was wanted; what a steady slow thrower puts out, seats a second; how much more is asked of a stronger one.
const EASIEST=.35,STEADY=.17,RISE=.85,CROWD=1.3,FAIR=.7;
// Less than this in sight is nothing to throw at; how much more is asked each time someone has cleared it all, and at most.
const BARE=.3,STEP=1.12,PUSHED=1.9;
/**
 * The harm a block should have come to by the end, as a share of all of it, for a steady slow thrower and for the strongest; how much
 * that differs from round to round; how far off it has to be for the fire to run, or to hold back, as much as it may; and how much that is.
 */
const TOLL=[.55,.1],ONE=.7,LUCK=.6,OFF=.1,RUNS=4,HOLDS=.15,MOST=.5;
/** All of the fire in one home is more than it would ever take among several: how fast harm is done with one, two or more of them in view. */
/** How readily what is left of a home takes once a third of it burns, while somebody fights it: one home is never all of the round. */
const WHOLE=.15;
/** Most of the places in view that are ever wanted alight at once. */
const FULL=.6;
/** Seconds in which the fire takes heart, and in which it loses it. */
const RISES=14,FALLS=3;
const FEW=[.5,.5,.8,1];

/**
 * blaze: the fires; stands: [{view:[{unit,seats}]}]: what is seen from each place the engine stops; hazards: [{kind,x,y,z,unit}].
 * emit(type,e): phase, move, rise, ember, storm, wind, flare, hazard, boom, over.
 */
export function createRound({blaze,stands,hazards=[],random=Math.random,emit=()=>{},wind:first={x:2.2,z:.9}}) {
  // The more homes there are, the thinner the same fire is spread over them.
  const {units}=blaze,R=random,crowd=clamp((blaze.units.length-1)/5,1,CROWD),stats={throws:0,helped:0,killed:0,embers:0,cooled:0,saves:0};
  let phase='learn',t=0,total=0,stand=0,moving=false,next=0,gap=9,sinceThrow=99,worth=.9,pace=1,flared=false,stormed=false,danger=null,quiet=0,over=null,firstThrow=null,sinceMove=99,calm=0,moved=false,warned=false,lull=0,push=1,tide=0;
  // Among few homes a tenth of them is none at all: the strongest are always asked for the better part of one.
  const luck=1-LUCK/2+LUCK*R(),least=Math.min(TOLL[0]*.8,Math.max(TOLL[1],ONE/units.length));
  const wind={...first},toward={...first};
  let source=null;
  // Which home has the worst of it is another one every round.
  for (const u of units) u.fate=.9*R();
  const been=new Set([0]);

  const seen=i=>stands[i]?.view ?? [],inView=u=>seen(stand).some(v=>v.unit===u);
  const standing=list=>list.filter(v=>!v.unit.lost);
  /** As much is gone as anyone who still throws is made to lose. */
  const spent=()=>units.filter(u=>u.lost).length>=Math.max(1,Math.floor(units.length*MOST));
  /** How much this player can hold, 1 being a steady slow one. */
  const skill=()=>clamp(Math.pow(fillOf(gap)/gap*worth/STEADY,RISE),.72,7);
  const along=()=>phase==='learn'?0:clamp(t/LENGTH[phase],0,1);
  // Never more than most of what is in view: a street all alight is no longer a fight.
  const want=()=>{const [a,b]=LOAD[phase];return phase==='learn'?1:Math.min(Math.max(3,here().length*FULL),(a+(b-a)*along())*skill()*push*(1+(tide>0?.55:.3)*tide));};
  const passed=()=>phase==='learn'?0:Math.min(1,({spread:0,turn:LENGTH.spread,last:LENGTH.spread+LENGTH.turn}[phase]+t)/(LENGTH.spread+LENGTH.turn+LENGTH.last));
  /** Homes gone and homes hurt, as a share of the block, and what that should be by now for someone who throws like this. */
  const harmed=()=>units.reduce((n,u)=>n+(u.lost?1:u.damage),0)/units.length;
  const due=()=>{const strong=clamp(Math.log(skill())/Math.log(4.5),0,1);return (TOLL[0]+(least-TOLL[0])*strong)*luck*Math.pow(passed(),1.25);};
  const here=()=>seen(stand).flatMap(v=>v.unit.lost?[]:v.seats);
  const load=()=>here().reduce((n,s)=>n+(s.fire>0?.35+.65*s.fire:s.ember>0?.3:0),0);

  function go(name) {
    phase=name;t=0;next=2.5;
    emit('phase',{phase});
    // It had been in the walls all along: the home that was saved first breaks out again, and the one beside it with it.
    if (name==='spread') kindle(3,source);
    // Each act is fought from a place of its own: on down the street, back up it, or from higher on the same ladder.
    // The last is kept for one nobody has stood at; with only two, the middle act is fought from higher on the same ladder.
    const fresh=stands.filter((c,i)=>!been.has(i) && standing(seen(i)).length).length;
    if (name==='turn') {turnWind();if (fresh===1 && stands[stand].over) emit('rise',{stand});else if (sinceMove>24) move(false,.3);}
    if (name==='last' && !move(fresh>0,.2)) emit('rise',{stand});
  }
  /** On down the street to the stand from which there is most to do next; homes still whole there are what the next act is about. */
  function move(force=false,least=.6) {
    const score=i=>standing(seen(i)).reduce((n,v)=>n+Math.min(6,v.seats.length)*(v.unit.touched?.8:1.15)+(v.unit.fire>0?1.2:0),0);
    let best=stand,most=score(stand)*(force?0:least);
    const worth=i=>score(i)*(been.has(i)?.3:1)*(i>stand?1:.8);
    for (let i=0;i<stands.length;i++) if (i!==stand && (i>stand || force || least<.6) && worth(i)>most) {most=worth(i);best=i;}
    if (best===stand) return false;
    const from=stand;
    stand=best;moving=true;sinceMove=0;been.add(best);
    // Homes nobody has fought for yet do not pay for how well the last ones stood.
    tide=Math.min(tide,.2);
    // An ember nobody will see again goes out by itself.
    for (const u of units) if (!inView(u)) for (const s of u.seats) s.ember=0;
    // It is what called them there: something burns by the time they stand.
    kindle(Math.ceil(want()*.6-load()));
    emit('move',{from,to:stand});
    return true;
  }
  /** Fire breaks out of `n` places at once, close to one another: where it already was, then in the home nearest to that. Returns how many. */
  function kindle(n,from=null,dry=false) {
    const list=standing(seen(stand)),near=from ?? here().find(s=>s.fire>0) ?? here()[0];
    if (!near) return 0;
    // It does not break out again and again in a home that already burns in many places: that would be lost whatever anyone did.
    const full=u=>list.length>1 && (u.fire+u.seats.filter(s=>s.fire>0).length)/2>u.seats.length*.36;
    let open=list.flatMap(v=>v.seats).filter(s=>s.fire<=0 && s.ember<=0 && s.wet<.75 && !full(s.unit));
    // All of it soaked: what has had longest to dry.
    if (!open.length && dry) open=list.flatMap(v=>v.seats).filter(s=>s.fire<=0 && s.ember<=0).sort((a,b)=>a.wet-b.wet).slice(0,n);
    // The home that has suffered most is where it breaks out when the block is doing too well: that one has to be fought for.
    const mark=s=>(s.unit.fire>0?.5:0)+Math.max(0,tide)*Math.min(.5,s.unit.damage)*1.6+(s.unit.touched?.35:0)+(s.unit.fate ?? 0)+(s.kind==='window'?.4:0)-s.wet-Math.hypot(s.x-near.x,s.z-near.z)*.03+R()*.5;
    const out=open.map(s=>[s,mark(s)]).sort((a,b)=>b[1]-a[1]).slice(0,Math.max(0,n));
    for (const [s] of out) {s.wet=Math.min(s.wet,.4);blaze.light(s,.16);emit('kindled',{seat:s});}
    return out.length;
  }
  /** The wind goes round toward homes the fire has not reached. */
  function turnWind() {
    const hot=here().filter(s=>s.fire>0),from=hot[0] ?? here()[0],fresh=seen(stand).filter(v=>!v.unit.lost && !v.unit.fire).sort((a,b)=>a.unit.touched-b.unit.touched)[0];
    const speed=5.2;
    if (from && fresh) {
      const s=fresh.seats[0],d=Math.hypot(s.x-from.x,s.z-from.z) || 1;
      toward.x=(s.x-from.x)/d*speed;toward.z=(s.z-from.z)/d*speed;
    } else {const a=Math.atan2(wind.x,wind.z)+2;toward.x=Math.sin(a)*speed;toward.z=Math.cos(a)*speed;}
    emit('wind',{x:toward.x,z:toward.z});
  }
  /** A brand rides the wind from something alight to a roof or a wall that is not. Returns the seat. */
  function ember(warn=WARN) {
    const list=standing(seen(stand));
    const hot=list.flatMap(v=>v.seats).concat(units.flatMap(u=>u.seats)).filter(s=>s.fire>.2);
    const from=hot[Math.floor(R()*Math.min(6,hot.length))] ?? source;
    // A home that is not burning comes first, downwind before upwind, its roof before its walls.
    let best=null,most=-Infinity;
    for (const v of list) for (const s of v.seats) {
      if (s.fire>0 || s.ember>0 || s.wet>.5) continue;
      const dx=from?s.x-from.x:0,dz=from?s.z-from.z:0,d=Math.hypot(dx,dz) || 1,down=(dx*toward.x+dz*toward.z)/(d*(Math.hypot(toward.x,toward.z) || 1));
      const k=(v.unit.fire>0?0:1.6)+down*.9-Math.abs(d-20)*.022+(s.kind==='roof'?.8:s.kind==='eave'?.4:0)-s.wet*1.4-(v.unit===from?.unit?1.6:0)+R()*.9;
      if (k>most) {most=k;best=s;}
    }
    if (!best) return null;
    const flight=from?clamp(Math.hypot(best.x-from.x,best.z-from.z)/9,1.2,3.4):1.4;
    brands.push({seat:best,left:flight,warn});
    emit('ember',{seat:best,from,flight,warn});
    return best;
  }
  const brands=[];
  /** What is already alight jumps up: the two hottest, and what is beside them. */
  function flare() {
    const hot=here().filter(s=>s.fire>0).sort((a,b)=>b.fire-a.fire).slice(0,2);
    if (!hot.length) {ember(6.5);ember(8);return;}
    for (const s of hot) s.fire=Math.min(1,s.fire+.35);
    emit('flare',{seats:hot});
  }
  /** A tank or a car close to the fire has begun to vent: wet it before it goes. */
  function threaten() {
    if (danger || !hazards.length) return;
    const hot=here().filter(s=>s.fire>0),h=hazards.filter(h=>!h.spent && (h.stands?.includes(stand) ?? true)).sort((a,b)=>near(a,hot)-near(b,hot))[0];
    if (!h) return;
    h.spent=true;
    danger={...h,left:13,total:13,cool:0};
    emit('hazard',danger);
  }
  const near=(h,list)=>list.reduce((m,s)=>Math.min(m,Math.hypot(s.x-h.x,s.z-h.z)),60);

  /** The first fire: one small one, in plain sight from the first stand. */
  function start() {
    const list=seen(0).slice().sort((a,b)=>b.seats.length-a.seats.length),v=list.find(v=>v.first) ?? list[0];
    const s=v?.seats.find(s=>s.first) ?? v?.seats[0];
    if (!s) return null;
    blaze.light(s,.5);
    source=s;
    emit('phase',{phase});
    return s;
  }
  /** The engine stands again. */
  function arrived() {moving=false;next=Math.min(next,1.2);}
  /** Water came down: what blaze.douse said of it, and where, so that a tank in reach is cooled too. */
  function landed(done,x,y,z,radius,amount) {
    const helped=done.killed+done.embers+done.wetted>0 || done.cooled>.05;
    stats.cooled+=done.cooled;stats.killed+=done.killed;stats.embers+=done.embers;
    let cooled=false;
    if (danger) {
      const d=Math.hypot(danger.x-x,(danger.y-y)*.7,danger.z-z);
      if (d<radius*1.1) {
        cooled=true;
        danger.cool+=amount*(1-.5*d/radius);danger.left+=1.5;
        if (danger.cool>.55) {const h=danger;danger=null;stats.saves++;emit('cooled',h);}
      }
    }
    if (helped || cooled) stats.helped++;
    const did=clamp(done.cooled+done.embers*.6+Math.min(3,done.wetted)*.16+(cooled?.6:0),.12,2.6)*1.1;
    // With hardly anything left alight a small catch says nothing about the arm.
    if (did>worth || load()+done.cooled>want()*.45) worth+=(did-worth)*.22;
    return helped || cooled;
  }
  function thrown() {
    stats.throws++;
    if (firstThrow===null) firstThrow=total;
    else gap+=(clamp(sinceThrow,.8,16)-gap)*(stats.throws<5?.5:.24);
    sinceThrow=0;
  }
  function finish(result) {
    if (over) return;
    over=result;
    emit('over',{result});
  }
  function update(dt) {
    if (over) return;
    total+=dt;sinceThrow+=dt;sinceMove+=dt;
    // Someone who stopped throwing is not held to the pace they had.
    if (sinceThrow>gap*1.6 && firstThrow!==null) gap=Math.min(14,gap+dt*.12);
    const turn=1-Math.exp(-dt*.55);
    wind.x+=(toward.x-wind.x)*turn;wind.z+=(toward.z-wind.z)*turn;
    const off=clamp((due()-harmed())/OFF,-1,1);
    // It lets go sooner than it comes on, so that it is never felt as a wave sent on purpose.
    tide+=(off-tide)*Math.min(1,dt/(off<tide?FALLS:RISES));
    const now=load(),aim=want();
    // Behind what was wanted it burns a little quicker, beyond it slower: never stopped, never a rush. Left alone it does not wait.
    const alone=clamp((sinceThrow-13)/18,0,1);
    pace+=(clamp((aim/(now+.6))**1.5,EASIEST+(1-EASIEST)*alone,1.45*Math.max(1,Math.pow(skill(),.8)))-pace)*Math.min(1,dt*.7);
    const learning=phase==='learn';
    // Where homes stand wall to wall one lights the next in no time: at twice what was wanted nothing more catches by itself.
    const catches=clamp(2-now/aim,.03,1);
    for (let i=brands.length-1;i>=0;i--) if ((brands[i].left-=dt)<=0) {const b=brands.splice(i,1)[0];if (blaze.settle(b.seat,b.warn)) emit('settled',b);}
    // A strong arm is given more fire, and as much longer to fight it.
    blaze.update(dt,{wind,catches:catches+(1-catches)*alone*.5,spread:learning?0:phase==='spread'?.75:1,harm:FEW[Math.min(3,standing(seen(stand)).length)]*crowd/Math.pow(Math.max(1,skill()),FAIR)*(tide>0?Math.pow(RUNS,tide):Math.pow(HOLDS,-tide))*(spent()?1-.85*(1-alone):1),
      pace:u=>learning?(u.fire>.92?0:.8):moving?.22:inView(u)?pace:.03,dry:1+Math.min(2.5,(push-1)*1.6),whole:WHOLE+(1-WHOLE)*alone});
    if (danger && (danger.left-=dt)<=0) {
      const h=danger;danger=null;
      for (const s of blaze.seats) {const d=Math.hypot(s.x-h.x,s.y-h.y,s.z-h.z);if (d<12 && s.wet<.5 && R()<1.15-d/12) blaze.light(s,.3);}
      emit('boom',h);
    }
    const whole=units.filter(u=>!u.lost);
    if (!whole.length) {finish('lost');return;}
    if (learning) {
      // Held small until someone throws, and only the second fire starts the clock.
      if (firstThrow!==null && (blaze.alight===0 && (quiet+=dt)>1.6 || total-firstThrow>26)) go('spread');
      return;
    }
    t+=dt;
    if (moving) return;
    next-=dt;
    // Whoever has put out all there is gets a breath, about as long as their next throw takes, and then more than there was.
    if (now>aim) push=Math.max(1,push-dt*.02);
    if (now<BARE) {
      lull+=dt;
      if (lull>clamp(gap*.4,.7,2.4)) {lull=0;push=Math.min(PUSHED,push*STEP);
        // Soaked through, all of it: on to where there is something left to do, if there is still time to do it.
        if (!kindle(clamp(Math.round(aim*.4),1,5))) {
          if (sinceMove>22 && phase!=='last' && stands.some((c,i)=>!been.has(i)) && move(true)) return;
          kindle(2,null,true);
        }
      }
    } else lull=0;
    if (next<=0 && (now<aim*.92 || phase==='last' && now<aim*1.1)) {
      ember(phase==='last'?7.5:WARN);
      // A thrower who catches every ember still has something in front of them to put out.
      if (now<aim*.6) kindle((now<aim*.25?2:1)+(tide>.5?1:0));
      // More at once for a strong arm, each with its own warning.
      for (let k=skill();k>1.7;k-=1) ember(WARN+R()*2);
      next=EVERY[phase]/Math.pow(skill(),.8)*(.8+.4*R());
    }
    if (phase==='turn' && !flared && t>LENGTH.turn*.42) {flared=true;flare();threaten();}
    // The last act: something is about to blow, and then the wind brings it down on them all at once.
    if (phase==='last' && t>LENGTH.last*.16 && !danger && !warned) {warned=true;if (hazards.some(h=>!h.spent)) threaten();else flare();}
    if (phase==='last' && t>LENGTH.last*.5 && !stormed) {
      stormed=true;emit('storm',{});
      for (let k=clamp(Math.round(2+skill()),3,6);k>0;k--) ember(WARN+1+R()*3);
    }
    // Only where there are places to spare for the acts to come.
    if (phase==='spread' && t>LENGTH.spread*.46 && !moved) {moved=true;if (stands.length-been.size>2 && move()) return;}
    if (phase==='spread' && t>LENGTH.spread*.6 && hazards.length>1 && !hazards.some(h=>h.spent)) threaten();
    // Nothing left to do here while another stand has it: on.
    const left=standing(seen(stand));
    if (!left.length && sinceMove>4 && !move(true) && (calm+=dt)>4) {finish('held');return;}
    if (t<LENGTH[phase]) return;
    if (phase==='spread') go('turn');
    else if (phase==='turn') go('last');
    else {
      // The other crews are here. If the last home is nearly out it is worth a few seconds more to finish it.
      calm+=dt;
      if (now<.6 || calm>6) finish('held');
    }
  }
  /** Every building of the block, as the row of marks over the play shows them: how many stand, how many are gone; met: how many the fire came to. */
  function tally() {
    const saved=units.filter(u=>!u.lost);
    return {of:units.length,saved:saved.length,lost:units.length-saved.length,met:units.filter(u=>u.touched).length,harm:saved.length?saved.reduce((s,u)=>s+u.damage,0)/saved.length:1};
  }
  return {start,update,arrived,thrown,landed,tally,stats,wind,ember,
    get phase() {return phase;},get time() {return total;},get stand() {return stand;},get moving() {return moving;},get over() {return over;},
    get danger() {return danger;},get begun() {return firstThrow!==null;},get pace() {return pace;},get skill() {return skill();},get load() {return load();},get wanted() {return want();},get tide() {return tide;},
    /** Seconds until the other crews are here, once the last act has begun; null before. */
    get left() {return phase==='last'?Math.max(0,LENGTH.last-t):null;},
    /** 0..1 of the whole round. */
    get progress() {return passed();}};
}

/** What to call it, as it was: {result: won|held|hard|lost, title, detail}. Nobody who lost half the block is told it was held. Pure. */
export function verdict({of,saved,lost}) {
  const share=of?saved/of:1,gone=`${lost} lost. Everyone is safe. `;
  if (share===1) return {result:'won',title:'Block saved',detail:'Everyone is safe, and so is the whole block.'};
  if (share>=.75) return {result:'held',title:'Held the line',detail:gone+'Wet roofs downwind to save them all.'};
  if (share>.5) return {result:'hard',title:'Hard night',detail:gone+'Put out the biggest fire first.'};
  if (saved) return {result:'lost',title:share===.5?'Half lost':'The fire won',detail:gone+'Put out the biggest fire first.'};
  return {result:'lost',title:'Burnt out',detail:'Everyone is safe. Wet the next roof before it lights.'};
}
/** Letter and points for a round. Homes first, then how little harm came to them, then how many throws did something. */
export function rate({of,saved,harm},{throws,helped,killed,embers,saves}) {
  const share=of?saved/of:1,accuracy=throws?helped/throws:0,mark=Math.round(70*share+18*share*(1-harm)+12*Math.min(1,accuracy*1.15));
  const grade=share===1 && mark>=96?'S':mark>=80?'A':mark>=62?'B':mark>=42?'C':'D';
  return {grade,mark,accuracy:Math.round(accuracy*100),points:saved*1000+Math.round(share*(1-harm)*600)+killed*40+embers*60+saves*150};
}
