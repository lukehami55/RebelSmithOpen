import test from 'node:test';
import assert from 'node:assert/strict';
import {createRound,minutesFor,gradeOf,judge,lanesOf,minutesOf,savedOf,shareOf,verdictOf,windowOf} from './round.js';
import {aimOf,arc,flightOf,meets,powerOf,strike,targetOf} from './throw.js';
import {lob} from './hurled.js';

const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
/** A whole round: one throw every `every` s at `speed`, which strikes the body with chance `body` and an open spot with chance `spot`. */
const TIMES=[2,3,5,8];
function play({every,speed,body,spot,seed=7,length=700,minutes=5}) {
  const random=seeded(seed),log=[],round=createRound({length,random,minutes,emit:(type,e)=>log.push({type,...e,at:round.clock})});
  round.start();
  let next=every;
  const flying=[];
  for (let t=0;t<1500 && !/over|topple|ruin/.test(round.state);t+=1/30) {
    if (round.state==='reel' && !round.lanes) round.sway(3);
    round.update(1/30);
    for (const f of flying) f.t-=1/30;
    if (flying[0]?.t<=0) {
      const at=Object.keys(round.spots).find(id=>round.spots[id]>0);
      if (at && random()<spot) round.hit({part:'chest',weak:at,power:powerOf(speed)});
      else if (random()<body) round.hit({part:'chest',power:powerOf(speed)});
      else round.missed();
      flying.shift();
    }
    if ((next-=1/30)<=0) {next=every*(.8+random()*.4);round.thrown();flying.push({t:flightOf(speed,190)});}
  }
  return {round,log};
}

test('a round lasts three to five minutes at one throw in eight seconds and can be won',()=>{
  for (const seed of [3,17,99]) {
    const {round}=play({every:8,speed:10,body:.75,spot:.4,seed});
    assert.equal(round.state,'topple');
    assert.ok(round.clock>195 && round.clock<330,String(round.clock));
  }
});
test('a child who throws gently still has a fight on their hands, not a lost cause',()=>{
  const won=[1,2,3,4,5,6,7,8].filter(seed=>play({every:9,speed:4.5,body:.7,spot:.3,seed:seed*31}).round.state==='topple').length;
  assert.ok(won>=5,String(won));
});
test('a pile of balls is no shortcut, and still no chore',()=>{
  const {round}=play({every:1,speed:25,body:.9,spot:.7});
  assert.equal(round.state,'topple');
  assert.ok(round.clock>150 && round.clock<330,String(round.clock));
});
test('one who hardly hits it loses the landmark in under seven minutes',()=>{
  const {round}=play({every:8,speed:10,body:.12,spot:.04});
  assert.equal(round.state,'ruin');
  assert.ok(round.clock>120 && round.clock<420,String(round.clock));
});
test('each way in is shown before any comes twice, and stays open long enough to throw at',()=>{
  const {log}=play({every:8,speed:10,body:.1,spot:0}),acts=log.filter(e=>e.type==='act');
  assert.deepEqual(acts.slice(0,4).map(a=>a.name),['hurl','breath','lunge','swipe']);
  assert.ok(acts.every(a=>a.seconds>=5));
  for (let i=4;i<acts.length;i++) assert.notEqual(acts[i].name,acts[i-1].name);
});
test('a hit in the open chest stops the fire',()=>{
  const log=[],round=createRound({length:700,emit:(type,e)=>log.push([type,e])});
  round.start();
  while (round.act?.name!=='breath') round.update(.05);
  round.thrown();
  const out=round.hit({part:'chest',weak:'chest'});
  assert.equal(out.stopped,'breath');
  assert.ok(out.great);
  assert.equal(round.act,null);
  for (let t=0;t<3;t+=.05) round.update(.05);
  assert.ok(!log.some(([type,e])=>type==='stage' && e.stage==='fire'));
});
test('its temper holds a blow: never past two at once, and the last blow is its own',()=>{
  const round=createRound({length:700});
  round.start();
  for (let i=0;i<60 && round.hp>66;i++) round.hit({part:'chest',power:1.3});
  assert.equal(round.hp,66);assert.equal(round.temper,1);
  while (round.state==='walk') {round.update(.5);round.hit({part:'belly',power:1.3});}
  assert.equal(round.state,'reel');
  round.sway(3);
  round.thrown();round.thrown();
  const lane=round.lane;
  for (let t=0;t<9;t+=.1) round.update(.1);
  assert.equal(round.lane,lane,'it waits for the shell in the air');
  round.missed();
  for (let t=0;t<9;t+=.1) round.update(.1);
  assert.equal(round.lane,lane,'and for the other still flying when the first misses');
  round.missed();
  for (let t=0;t<9;t+=.1) round.update(.1);
  assert.notEqual(round.lane,lane);
  assert.equal(round.hit({part:'head'}).kind,'last');
  assert.equal(round.state,'topple');
});
test('a throw it must wait for: it staggers round to where it may fall, to nowhere else, and waits there for the shell',()=>{
  const lanes=[],round=createRound({length:700,emit:(type,e)=>{if (type==='lane') lanes.push(e.index);}});
  round.start();
  while (round.state==='walk') {round.update(.5);round.hit({part:'belly',power:1.3});}
  round.sway(3,1);
  const throws=round.throws;
  round.thrown(true);round.ask(0,.6);round.ask(2,0); // the first one asks
  assert.equal(round.throws,throws+1);assert.equal(round.held,0,'nothing is in the air yet');
  for (let t=0;t<.5;t+=.1) round.update(.1);
  assert.deepEqual(lanes,[]);
  round.update(.2);
  assert.deepEqual(lanes,[0]);
  round.hold();
  for (let t=0;t<20;t+=.1) round.update(.1);
  assert.deepEqual(lanes,[0]);
  round.missed();
  for (let t=0;t<9;t+=.1) round.update(.1);
  assert.deepEqual(lanes.slice(0,2),[0,1],'and goes on swaying if that shell is lost after all');
  round.hit({part:'head'});
  assert.equal(round.state,'topple');
});
test('shares and windows',()=>{
  assert.equal(shareOf(6),1);assert.ok(shareOf(1)<.2);assert.equal(shareOf(60),1.6);
  assert.equal(windowOf(1),5);assert.equal(windowOf(20),12);
});
test('what is left, and its letter',()=>{
  assert.equal(savedOf(3,12),.75);assert.equal(savedOf(0,0),1);
  const all={won:true,throws:25,chances:12};
  assert.equal(gradeOf({...all,hits:25,opens:10,fell:1,saved:.95}),'S');
  // Who hits with everything has a B at least where half the town stands; who hardly hits has no more than a D.
  assert.equal(gradeOf({...all,hits:25,opens:0,fell:0,saved:.5}),'B');assert.ok('SAB'.includes(gradeOf({...all,hits:24,opens:9,fell:0,saved:.45})));
  assert.equal(gradeOf({...all,hits:13,opens:3,fell:.5,saved:.5}),'C');assert.equal(gradeOf({...all,hits:5,opens:1,fell:0,saved:.5}),'D');
  assert.equal(gradeOf({...all,won:false,hits:20}),'D');assert.equal(gradeOf({...all,won:false,hits:5}),'E');
});
test('letter and headline never say more than the town that stands',()=>{
  const best={won:true,hits:25,throws:25,opens:12,chances:12,fell:1},of=saved=>[verdictOf({...best,saved}),gradeOf({...best,saved})];
  assert.deepEqual(of(.8),['City saved','S']);assert.deepEqual(of(.5),['City saved','S']);
  assert.deepEqual(of(.49),['Monster stopped','B']);assert.deepEqual(of(.02),['Monster stopped','C']);
  // A town in ruins takes a letter from the best only: it never makes a win worse than its hits did.
  const poor={...best,hits:5,opens:0,fell:0};
  assert.equal(gradeOf({...poor,saved:0}),'D');assert.equal(gradeOf({...best,hits:14,opens:3,saved:.1}),'C');
  assert.equal(verdictOf({won:false,saved:.8}),'It got through');assert.equal(verdictOf({won:false,saved:.3}),'City lost');
});
test('the ways it may fall are the kindest, the cruellest and one between',()=>{
  const costs=Array.from({length:24},(_,k)=>({yaw:k/24*Math.PI*2,cost:k})),lanes=lanesOf(costs);
  assert.equal(lanes.length,3);assert.equal(lanes[0].cost,0);assert.ok(lanes[1].cost>=19);assert.ok(lanes[2].cost>6 && lanes[2].cost<18);
});
test('there is always a way worth waiting for, and it alone is green',()=>{
  const clear=judge([{under:0,cost:0},{under:3,cost:90},{under:1,cost:30}]),none=judge([{under:1,cost:20},{under:2,cost:100},{under:2,cost:60}]);
  for (const lanes of [clear,none]) {assert.deepEqual(lanes.map(l=>l.good),[true,false,false]);assert.equal(lanes[0].fell,1);assert.equal(lanes[1].fell,0);assert.ok(lanes[2].fell>0 && lanes[2].fell<.8);}
  assert.ok(judge([{under:1,cost:5},{under:1,cost:5}]).every(l=>l.good && l.fell===1));
  // Where the building it is about stands is never the way, and does not make the rest look better than they are.
  const kept=judge([{under:1,cost:20},{under:1,cost:1e8,kept:true},{under:2,cost:60}]);
  assert.deepEqual(kept.map(l=>l.good),[true,false,false]);assert.deepEqual(kept.map(l=>l.fell),[1,0,0]);
  assert.equal(verdictOf({won:false,saved:.9,crushed:true}),'Building lost');
});

// --- the throw ---
test('a thrown piece comes straight on: seen all the way, never out of the top of the picture',()=>{
  const a={x:0,y:45,z:0},b={x:4,y:22,z:110},T=5,dt=1/60;
  for (let left=T-dt;left>.05;left-=dt) {
    const v=lob(a,b,left);a.x+=v.x*dt;a.y+=v.y*dt-v.g/2*dt*dt;a.z+=v.z*dt;
    if (left>.25*T) assert.ok((a.y-19)/(110-a.z)<.5,`${left.toFixed(1)} s before: ${((a.y-19)/(110-a.z)).toFixed(2)}`);
  }
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<3);
});
test('the arc arrives where it was sent',()=>{
  const a={x:0,y:30,z:0},b={x:40,y:22,z:190},t=1.4,v=arc(a,b,t);
  assert.ok(Math.abs(a.x+v.vx*t-b.x)<1e-9 && Math.abs(a.y+v.vy*t-9.81*t*t/2-b.y)<1e-9 && Math.abs(a.z+v.vz*t-b.z)<1e-9);
});
test('slow ones take their time, hard ones do not, and all get there',()=>{
  assert.ok(flightOf(4,190)>2 && flightOf(4,190)<2.6);assert.ok(flightOf(45,190)<.9);
  assert.ok(powerOf(4)>=.75 && powerOf(60)<=1.36);
});
test('a message without a place is aimed at the middle',()=>{
  assert.deepEqual(aimOf({speed:8,x:null,y:null,contactX:null,height:null}),{x:.5,y:.5,speed:8});
  assert.equal(aimOf({speed:8,x:.25,y:.75}).x,.25);
});
test('a ray meets a capsule on its side, its ends, or not at all',()=>{
  const c={ax:0,ay:0,az:10,bx:0,by:10,bz:10,r:2},z={x:0,y:0,z:1};
  assert.ok(Math.abs(meets({x:0,y:5,z:0},z,c)-8)<1e-9);
  assert.ok(Math.abs(meets({x:0,y:12-1e-9,z:0},z,c)-10)<.01);
  assert.equal(meets({x:2.5,y:5,z:0},z,c),Infinity);
  assert.ok(Number.isFinite(meets({x:2.5,y:5,z:0},z,c,1)));
  assert.equal(meets({x:0,y:5,z:20},z,c),Infinity);
  assert.equal(strike({x:0,y:5,z:0},z,[{...c,part:'far',az:30,bz:30},{...c,part:'near'}]).part,'near');
});
test('help is small: beside an open spot it counts, well off it does not, and a house in the way is hit instead',()=>{
  const ray=x=>({o:{x,y:5,z:0},d:{x:0,y:0,z:1}}),body=[{part:'chest',ax:0,ay:0,az:100,bx:0,by:10,bz:100,r:8}],spot={id:'chest',x:0,y:5,z:92,r:3,state:'open'},none=()=>Infinity;
  assert.equal(targetOf(ray(1),body,[spot],none).weak,'chest');
  assert.equal(targetOf(ray(3.8),body,[spot],none).weak,'chest');
  assert.equal(targetOf(ray(6.5),body,[spot],none).weak,null);
  assert.equal(targetOf(ray(6.5),body,[spot],none).part,'chest');
  assert.equal(targetOf(ray(1),body,[{...spot,state:'armoured'}],none).weak,null);
  assert.equal(targetOf(ray(20),body,[spot],none).part,null);
  const held=targetOf(ray(1),body,[spot],()=>40);
  assert.equal(held.part,null);assert.equal(held.z,40);
});

// --- its three parts ---
test('each part is a fight of its own: it throws from the first and shows its ways in, then it throws more, then it charges',()=>{
  const {log}=play({every:7,speed:12,body:.9,spot:.6}),at=n=>log.find(e=>e.type==='temper' && e.n===n)?.at,names=(from,to)=>log.filter(e=>e.type==='act' && e.at>from && e.at<to).map(e=>e.name);
  assert.ok(at(1)>40 && at(2)>at(1)+45,`${at(1)} ${at(2)}`);
  assert.equal(names(0,at(1))[0],'hurl');assert.ok(!names(0,at(1)).includes('charge'));
  assert.equal(names(at(1),at(2))[0],'hurl');assert.ok(!names(at(1),at(2)).includes('charge'));
  assert.equal(names(at(2),1e9)[0],'charge');assert.ok(!names(at(2),1e9).includes('hurl'));
});
test('the first way in is the one the place has something for',()=>{
  const log=[],round=createRound({length:700,first:['swipe','breath','lunge'],emit:(type,e)=>log.push([type,e])});
  round.start();
  while (!round.act) round.update(.05);
  assert.equal(round.act.name,'swipe');
});
test('with patience it waits a little for what it wants to begin with, and not for ever',()=>{
  const began=(when,patience)=>{let name='',at=0;const r=createRound({length:700,patience,fit:n=>n!=='hurl' || r.clock>when,emit(type,e) {if (type==='act' && !name) {name=e.name;at=r.clock;}}});r.start();for (let t=0;t<20 && !name;t+=1/30) r.update(1/30);return [name,at];};
  assert.notEqual(began(4,0)[0],'hurl');
  assert.equal(began(4,8)[0],'hurl');
  const [name,at]=began(99,8);
  assert.ok(name!=='hurl' && at<8,`${name} after ${at.toFixed(1)} s`);
});
test('a piece thrown leaves its claw, and strikes home only when nobody stops it',()=>{
  for (const stop of [false,true]) {
    const log=[],round=createRound({length:700,emit:(type,e)=>log.push({type,...e})});
    round.start();round.hp=70;while (round.temper<1) {round.update(.05);round.hit({part:'chest'});}log.length=0;
    while (round.act?.name!=='hurl') round.update(.05);
    while (round.act?.stage!=='air') round.update(.05);
    const before=round.hp;
    if (stop) {assert.ok(round.hit({part:'rock',weak:'rock'}).great);assert.ok(round.hp<before-3);assert.ok(!round.broken.has('rock'));}
    for (let t=0;t<9;t+=.05) round.update(.05);
    assert.equal(log.some(e=>e.type==='stage' && e.stage==='home'),!stop);
  }
});
test('on a short road it takes its time',()=>{
  const speed=length=>{const r=createRound({length});r.start();r.update(.1);return r.speed;};
  assert.ok(speed(450)<speed(800)*.7);
});
test('it does nothing that cannot be seen from where the player is, and leaves nothing out for it',()=>{
  const seen=[],round=createRound({length:800,fit:name=>name==='lunge'?-1:round.clock>24 || name!=='breath',emit:(type,e)=>{if (type==='act') seen.push(e);}});
  round.start();
  for (let t=0;t<60;t+=.05) round.update(.05);
  assert.equal(seen[0].name,'hurl');assert.equal(seen[1].name,'lunge');assert.equal(seen[1].side,-1);
  assert.deepEqual(new Set(seen.slice(0,4).map(e=>e.name)),new Set(['hurl','breath','lunge','swipe']));
  // Nothing shows for long: it walks on, and in the end does what shows most of it.
  const blind=[],hid=createRound({length:800,fit:()=>false,emit:(type,e)=>{if (type==='act') blind.push(e);}});
  hid.start();
  for (let t=0;t<12;t+=.05) hid.update(.05);
  assert.equal(blind.length,1);assert.notEqual(blind[0].name,'lunge');
});
// --- the time it takes ---
const share=(minutes,who,length)=>{let won=0,at=0;for (let n=1;n<=24;n++) {const {round}=play({...who,minutes,length,seed:n*7919});if (round.state==='topple') {won++;at+=round.clock/minutes/60;}}return {won:won/24,at:at/won};};
test('whatever time is chosen, it can take as much as makes a fight of that time',()=>{
  const child={every:9,speed:4.5,body:.55,spot:.22},usual={every:8,speed:10,body:.75,spot:.4},good={every:7,speed:14,body:.85,spot:.6},poor={every:9,speed:10,body:.2,spot:.06};
  for (const minutes of TIMES) for (const length of [600,900]) {
    const of=who=>share(minutes,who,length),[c,u,g,p]=[child,usual,good,poor].map(of),say=`${minutes} min, ${length} m: ${JSON.stringify([c,u,g,p])}`;
    assert.ok(c.won>=.6,say);assert.ok(u.won>=.95 && u.at>.55 && u.at<.95,say);assert.ok(g.won===1 && g.at>.45 && g.at<=u.at,say);assert.ok(p.won<=.35,say);
  }
});
test('one who is behind is helped, one who is ahead is not, and nobody who does not try',()=>{
  const after=(hp,hits)=>{const r=createRound({length:800,minutes:5});r.start();for (let t=0;t<150;t+=.05) {if (Math.abs(t%8)<.05) {r.thrown();if (hits) r.hits++;}r.hp=hp;r.update(.05);}return r.aim;};
  assert.ok(after(95,true)>1.2);assert.ok(after(20,true)<.95);assert.ok(after(95,false)<1.1);
});
test('the shorter the time the sooner it walks on; a spot is always open long enough to throw at',()=>{
  const of=minutes=>{const {log,round}=play({every:7,speed:12,body:.5,spot:.3,minutes,length:800});return {rate:log.filter(e=>e.type==='act').length/round.clock,least:Math.min(...log.filter(e=>e.type==='open').map(e=>e.seconds))};},all=TIMES.map(of);
  assert.ok(all[0].rate<all[3].rate);assert.ok(all.every(l=>l.least>=4.2),JSON.stringify(all));
});
test('a time nobody knows is the usual one',()=>{assert.equal(minutesOf('odd'),5);assert.equal(createRound({length:700,minutes:undefined}).minutes,5);});
test('a spot is larger to one who is helped and smaller to one who is ahead',()=>{
  const ray=x=>({o:{x,y:5,z:0},d:{x:0,y:0,z:1}}),body=[{part:'chest',ax:0,ay:0,az:100,bx:0,by:10,bz:100,r:8}],spot={id:'chest',x:0,y:5,z:92,r:3,state:'open'},none=()=>Infinity;
  const widest=aim=>{let x=0;while (targetOf(ray(x),body,[spot],none,aim).weak) x+=.05;return x;};
  assert.ok(widest(1.35)>widest(1)*1.15);assert.ok(widest(.78)<widest(1)*.9);
});
test('a longer road takes longer, within what a round can be, and whatever road it is makes a fight',()=>{
  let last=0;
  for (let length=150;length<1600;length+=50) {const m=minutesFor(length);assert.ok(m>=last && m>=2 && m<=8,`${length} m: ${m}`);last=m;}
  assert.equal(minutesFor(760),5);
  const usual={every:8,speed:10,body:.75,spot:.4},poor={every:9,speed:10,body:.2,spot:.06};
  for (const length of [230,380,560,760,980]) {const minutes=minutesFor(length),u=share(minutes,usual,length),p=share(minutes,poor,length),say=`${length} m, ${minutes} min: ${JSON.stringify([u,p])}`;assert.ok(u.won>=.95 && u.at>.5 && u.at<.97,say);assert.ok(p.won<=.35,say);}
});
test('left alone it is there when its time is up, however long its road',()=>{
  for (const [minutes,length] of [...[3,5,8].flatMap(m=>[450,700,1000].map(l=>[m,l])),...[200,300,1300].map(l=>[minutesFor(l),l])]) {
    const round=createRound({length,minutes,random:seeded(5)});let fastest=0,held=0;
    round.start();
    // A house on its way holds it up now and then.
    while (round.state!=='ruin' && round.clock<900) {held=Math.floor(round.clock/9)%6===0?.12:1;round.update(1/20,held);fastest=Math.max(fastest,round.speed);if (round.clock<minutes*60-1) assert.ok(round.left>0);}
    assert.ok(Math.abs(round.clock-minutes*60)<6,`${minutes} min, ${length} m: ${round.clock.toFixed(1)} s`);
    assert.ok(fastest<17,`${minutes} min, ${length} m: ${fastest.toFixed(1)} m/s`);
  }
});
