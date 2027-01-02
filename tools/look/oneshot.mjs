// Save the City is one shot from the flight over the town to the end of the results: whole rounds, stepped a thirtieth of a second at a time,
// with the picture's place, direction and width read at every step. A jump in any of them, or a layer over the picture, fails.
// node tools/look/oneshot.mjs --at 44.9772,-93.2654 [--name x] [--dist dir --nobuild] [--out work/oneshot] [--quality balanced] [--seed 1] [--hasty] (skipped with win as well) [--calm] (less motion asked for) [--monster talon] [--view] (and how well the monster is seen in a further round; [--film 200,240,1]: with pictures of these seconds of it) [--width 1024 --height 768]
//   [--plan full|win|lose|skip] what is played: win: boarded in full, a piece not shot down, won, the fall watched, again; lose: skipped, not
//   stopped, lost, again; skip: skipped at --skip s after PLAY, only until play begins; full: win and then lose.
//   [--short] the lost round is set on to near its end: only to look at that (what is measured then has the jump in it)
//   [--shots 0.5] a picture every so many seconds of it [--only air,ending] in these phases alone [--from 0 --to 9] seconds of the phase
// Prints a line a phase: how long, the hardest pull and turn between two steps, how close the door's frame comes (1: the picture's edge),
// how long neither town nor monster was in the picture (empty),
// for how many seconds what is open (target) or the monster's mouth (head) was behind it; and every jump.
import {mkdir,writeFile} from 'node:fs/promises';
import {arg,flag,launch} from './lib.mjs';
import {cacheAlso} from './cache-also.mjs';
import {measure} from './view-measure.mjs';

const at=arg('at','44.9772,-93.2654').split(',').map(Number),name=arg('name',at.join(',')),out=arg('out','work/oneshot'),plan=arg('plan','full'),every=Number(arg('shots',0)),only=arg('only','')?arg('only').split(','):null,low=Number(arg('from',0)),high=Number(arg('to',1e9));
if (at.length!==2 || !at.every(Number.isFinite)) throw new Error('--at is no place: '+arg('at'));
await mkdir(out,{recursive:true});
const session=await launch({width:Number(arg('width',1280)),height:Number(arg('height',720))});await cacheAlso(session.context,arg('also',''));
const page=await session.context.newPage(),errors=[],tell=text=>console.error(`${name}: ${text}`);
if (flag('calm')) await page.emulateMedia({reducedMotion:'reduce'});
page.on('pageerror',e=>errors.push(String(e.stack).slice(0,500)));
page.on('console',m=>{if (m.type()==='error') errors.push(m.text().slice(0,300));});
let shots=0,bad=[];const phases=[],all=[];
try {
  if (arg('monster','')) await page.addInitScript(id=>localStorage.setItem('rebelsmith.monster',JSON.stringify({monster:id})),arg('monster',''));
  await page.addInitScript(seed=>{
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>window.send=data=>f({data})}});
    let x=seed>>>0;Math.random=()=>{x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
    // The page's frames come when they are asked for, once window.pump is set, and each is a thirtieth of a second.
    const next=window.requestAnimationFrame.bind(window);let list=[],clock=0;
    window.requestAnimationFrame=f=>{if (!window.pump) return next(now=>{clock=now;f(now);});list.push(f);return 0;};
    window.step=()=>{const todo=list;list=[];clock+=1000/30;for (const f of todo) f(clock);};
  },Number(arg('seed',1)));
  await page.goto(session.url.replace(/index\.html$/,'')+`simulator.html?mode=monster&qa&quality=${arg('quality','balanced')}${arg('hour','')?'&hour='+arg('hour'):''}`,{timeout:180000});
  await page.waitForFunction(()=>window.monster?.setup.map,null,{timeout:180000});
  await page.evaluate(([lat,lon])=>window.monster.setup.set('start',lat,lon),at);
  await page.waitForSelector('.play:enabled,.setup .bad',{timeout:400000});
  await page.click('.play',{timeout:400000}).catch(async()=>{throw new Error('no way: '+await page.locator('.setup .status').textContent());});
  await page.waitForFunction(()=>['choose','setup'].includes(window.monster.state),null,{timeout:1500000,polling:200});
  // How the loading screen opens into the shot: pictures as fast as they can be taken.
  if (every) for (let k=0;k<9 && !await page.evaluate(()=>document.querySelector('.arrival').hidden);k++) await page.screenshot({path:`${out}/open${k}.jpg`,quality:85});
  await page.waitForFunction(()=>document.querySelector('.arrival').hidden,null,{timeout:25000});
  tell('loaded '+await page.evaluate(()=>JSON.stringify({way:Math.round(window.monster.way.length),stands:window.monster.fight.stand.stands.length,legs:window.monster.fight.stand.legs.map(l=>[+l.seconds.toFixed(1),Math.round(l.lift),l.bow[0]]),...window.monster.fight.boarding.facts})));
  await page.evaluate(()=>{
    window.pump=true;
    const m=window.monster,{stage,fight}=m,c=stage.camera,draw=stage.draw,V=c.position.constructor,p=new V();
    stage.draw=dt=>{if (window.drawn) draw(dt);else {c.updateMatrixWorld();stage.scene.dispatchEvent({type:'viewdrawn',target:stage.scene,camera:c,secondary:false});}};
    const door={front:[1.03,1.5,.75],back:[1.03,1.5,-.95],high:[.88,2.22,-.1],low:[.97,.8,-.1]};
    const lost=[],seen=new Set();
    for (const t of window.monster.stage.world.tiles.values()) for (const q of t.colliders) if ((q.kind ?? 'building')==='building' && !q.gone && !seen.has(q.id)) {
      seen.add(q.id);const s=(t.meta?.buildings?.structures ?? []).find(e=>e.id===q.id),mine=t.colliders.filter(e=>e.id===q.id && !e.gone),n=[...(s?.box ?? []),s?.base ?? q.y0,s?.roof ?? q.y1,...(s?.box?[]:mine.flatMap(e=>e.ring?e.ring.flat():[e.x,e.z,e.r]))];
      if (!n.every(Number.isFinite)) lost.push({id:q.id,s:Boolean(s),box:s?.box?.map(String),base:String(s?.base),y0:String(q.y0),kinds:mine.map(e=>[e.type,e.kind,e.ring?.length,String(e.x),String(e.r)].join('/')).slice(0,5)});
    }
    if (lost.length) console.error('buildings of nowhere',lost.length,JSON.stringify(lost.slice(0,2)));
    // Nothing the town tells may be told of nowhere: a sound of it would stop the game.
    const events=fight.destruct.events,emit=events?.emit;
    if (emit) events.emit=(type,e)=>{if (['x','y','z','height','n','speed'].some(k=>e?.[k]!==undefined && !Number.isFinite(e[k])) || !Number.isFinite(c.position.x+c.position.y+c.position.z)) {const {x,y,z,height,n,speed}=e ?? {};console.error('told of nowhere',JSON.stringify({type,x:String(x),y:String(y),z:String(z),height,n,speed,eye:c.position.toArray().map(String)}));}return emit.call(events,type,e);};
    window.row=()=>{
      const e=c.matrixWorld.elements,o=fight.boarding.heli.object,seen={};
      if (o.visible && ['play','fall','ruin','replay','ready','over','away'].includes(fight.state)) for (const k in door) {p.set(...door[k]).applyMatrix4(o.matrixWorld).project(c);seen[k]=p.z<1?+(k==='front'?p.x:k==='back'?-p.x:k==='high'?p.y:-p.y).toFixed(2):9;}
      // Is what is open to be struck, or the head, behind the frame of the door?
      let hid=0;if (seen.front && fight.state==='play') for (const w of [m.opened.id==='rock'?fight.hurled.spot:fight.creature.weak().find(q=>q.id===m.opened.id && q.state==='open'),fight.creature.mouth]) if (w) {p.set(w.x,w.y,w.z).project(c);if (p.z<1 && Math.abs(p.x)<1 && Math.abs(p.y)<1 && (p.x>seen.front || p.x<-seen.back || p.y>seen.high)) hid|=w===fight.creature.mouth?2:1;}
      const s=getComputedStyle(document.getElementById('scene')),over=[];
      if (s.opacity!=='1' || s.filter!=='none' || s.transform!=='none') over.push(`scene ${s.opacity} ${s.filter} ${s.transform}`);
      if (!['finished','paused'].includes(m.state)) for (const [x,y] of [[.3,.45],[.5,.55],[.7,.45],[.5,.8]]) for (const q of document.elementsFromPoint(innerWidth*x,innerHeight*y)) {if (q.id==='scene') break;const g=getComputedStyle(q),a=/rgba?\(([^)]+)\)/.exec(g.backgroundColor)?.[1].split(/[ ,/]+/).map(Number)[3] ?? 1;if (g.backgroundColor!=='rgba(0, 0, 0, 0)' && a*Number(g.opacity)>.02 && q.clientWidth>innerWidth*.6 && q.clientHeight>innerHeight*.6) over.push(q.className || q.tagName);}
      const f=fight,r=f.round,b=f.stand;
      // Is there anything in the door but sky?
      let empty=0;if (fight.boarding.phase==='dash' || ['over','away','ready','replay'].includes(fight.state)) {
        const at=c.position;empty=1;
        for (const [a,b] of [[0,-.1],[-.5,-.2],[.5,-.2],[0,-.5],[-.75,-.4],[.75,-.4],[0,.3]]) {p.set(a,b,.5).unproject(c).sub(at).normalize();if (m.view.raycast(at.x,at.y,at.z,p.x,p.y,p.z,1500)) {empty=0;break;}}
        if (empty && fight.creature.volumes().some(v=>{p.set((v.ax+v.bx)/2,(v.ay+v.by)/2,(v.az+v.bz)/2).project(c);return p.z<1 && Math.abs(p.x)<.9 && Math.abs(p.y)<.9;})) empty=0;
      }
      // How near the eye is to its body: in it everything "shows".
      const at=c.position,off=fight.creature.object.visible?Math.min(99,...fight.creature.volumes().map(v=>{const ux=v.bx-v.ax,uy=v.by-v.ay,uz=v.bz-v.az,k=Math.max(0,Math.min(1,((at.x-v.ax)*ux+(at.y-v.ay)*uy+(at.z-v.az)*uz)/(ux*ux+uy*uy+uz*uz || 1)));return Math.hypot(at.x-v.ax-ux*k,at.y-v.ay-uy*k,at.z-v.az-uz*k)-v.r;})):99;
      return {off:+off.toFixed(1),hid,empty,s:m.state,f:f.state,ph:f.boarding.phase,act:r?.act?.name ?? r?.state,x:e[12],y:e[13],z:e[14],dx:-e[8],dy:-e[9],dz:-e[10],ux:e[4],uy:e[5],uz:e[6],fov:c.fov,seen,over,cuts:b.cuts,riding:b.riding?1:0,spin:+b.ship.spinning.toFixed(2),ship:[o.position.x,o.position.y,o.position.z],hp:r?.hp};
    };
    window.run=async n=>{const rows=[];for (let i=0;i<n;i++) {window.step();rows.push(window.row());if (i%4===3) await new Promise(r=>setTimeout(r,i%12===11?2:0));}return rows;};
    window.aim=()=>{const v=fight.creature.volumes().find(q=>q.part==='chest') ?? fight.creature.volumes()[0];p.set((v.ax+v.bx)/2,(v.ay+v.by)/2,(v.az+v.bz)/2).project(c);return {type:'shot',x:(p.x+1)/2,y:(p.y+1)/2,speed:14};};
  });
  /** One phase: steps until `done` (in the page) says so, most seconds at the longest; each: done in the page before every tenth of it. */
  async function phase(label,done,most,each=null,{gap=()=>every,batch=3,wall=240}={}) {
    const rows=[],t0=Date.now();let time=0,shot=0;const wanted=every && (!only || only.some(o=>label.includes(o)));
    while (time<most) {
      if (each) await page.evaluate(each);
      const now=wanted && time>=low && time<=high && time>=shot;
      if (now) await page.evaluate(()=>{window.drawn=true;});
      rows.push(...await page.evaluate(n=>window.run(n),now?1:Math.max(1,Math.min(batch,wanted?Math.ceil((shot-time)*30):batch))));time=rows.length/30;
      if (now) {shot=time-1/30+gap(time);await page.evaluate(()=>{window.drawn=false;});await page.screenshot({path:`${out}/${String(shots++).padStart(4,'0')}-${label}-${(time).toFixed(1)}.jpg`,quality:88});}
      if (await page.evaluate(done)) break;
      if (Date.now()-t0>wall*1000) {bad.push(`${label}: took too long`);break;}
    }
    if (time>=most) bad.push(`${label}: not over after ${most} s, ${JSON.stringify(await page.evaluate(()=>({state:window.monster.state,fight:window.monster.fight.state,riding:window.monster.fight.stand.riding,left:window.monster.fight.stand.left,gazing:window.monster.fight.stand.gazing,cleared:window.monster.fight.cleared})))}`);
    phases.push({label,from:all.length,n:rows.length});for (const r of rows) all.push({...r,label});
    tell(`${label} ${time.toFixed(1)} s`);
  }
  const click=text=>page.evaluate(text=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent && b.textContent.trim()===text).at(-1).click(),text),state=s=>`window.monster.state==='${s}'`;
  await phase('tour','false||window.toured||(window.toured=false,0)',Number(arg('tour',3)));bad=[];
  const board=async skipAt=>{
    await page.evaluate(()=>document.querySelector('.flyover .rs-play').click());
    if (skipAt!==null) {await phase('before-skip','0',skipAt);bad=bad.filter(b=>!b.startsWith('before-skip'));await page.waitForTimeout(950);await page.evaluate(()=>window.send({type:'shot',x:.5,y:.5,speed:12}));await phase('skip',state('playing'),30);}
    else await phase('boarding',state('playing'),70);
  };
  // The piece is let fly by, once near; then the monster is brought down.
  const win=async()=>{
    await phase('walk','window.monster.fight.round.act?.name==="hurl"',25);
    await phase('air','window.monster.fight.stand.ship.spinning>.2 || window.monster.fight.round.act?.name!=="hurl"',14,null,{gap:t=>t<7.4?every:.1});
    // In the middle of the spin a throw goes where the picture showed when it was made: at the chest, and it must strike.
    await page.evaluate(()=>{window.thrown={hits:window.monster.fight.round.hits,sent:0};});
    await phase('spin','window.monster.fight.stand.ship.spinning===0 && !window.monster.fight.hurled.passed && !window.monster.fight.shells.flying',9,()=>{const s=window.monster.fight.stand.ship.spinning,q=window.thrown;if (!q.sent && s>.2 && s<.95 && window.monster.fight.stand.ship.since>.5) {q.sent=s;window.send(window.aim());}},{gap:()=>.1});
    const spun=await page.evaluate(()=>({...window.thrown,now:window.monster.fight.round.hits}));
    console.log(name,'thrown in the spin at',spun.sent,spun.sent?spun.now>spun.hits?'struck':'MISSED':'not thrown: only a gust');
    if (spun.sent && spun.now<=spun.hits) bad.push('a throw made in the spin was lost');
    await page.evaluate(()=>{const r=window.monster.fight.round;Object.assign(r,{hp:3,temper:2});});
    await phase('last-hit','window.monster.fight.round.state==="reel"',40,()=>{window.t=(window.t ?? 0)+1;if (window.t%22===0) window.send(window.aim());});
    // Under the red lamp: the throw waits, leaves as the lamp turns green, and brings it down where it may fall.
    await phase('reel','window.monster.fight.lane.shown && !window.monster.fight.lane.good && window.monster.fight.round.reeling>3.2 || window.monster.fight.round.reeling>9',22);
    await page.evaluate(()=>{const f=window.monster.fight;window.last={red:!f.lane.good,at:f.round.reeling};window.send(window.aim());window.last.waits=f.waits;});
    await phase('fall',state('finished'),30,()=>{const f=window.monster.fight,q=window.last;q.left??=!f.waits && f.shells.flying?+(f.round.reeling-q.at).toFixed(2):undefined;q.green??=q.left!==undefined?f.lane.good:undefined;if (f.state==='fall') q.good??=Boolean(f.lanes[f.round.lane]?.good);if (f.state==='fall') q.struck??=+(f.round.reeling-q.at).toFixed(2);},{gap:t=>t<3?.2:every});
    const last=await page.evaluate(()=>window.last);console.log(name,'thrown under the red lamp',JSON.stringify(last));
    if (last.red && !(last.waits===1 && last.green && last.good && last.left<2 && last.struck<5)) bad.push('a throw under the red lamp did not wait for the green one');
    await phase('card','0',2);bad=bad.filter(b=>!b.startsWith('card'));
    if (await page.evaluate(()=>window.monster.fight.round.result)==='won') {
      await click('Watch the fall');await phase('to-replay',state('replay'),25);await phase('replay',state('finished'),30);await phase('card-again','0',1);bad=bad.filter(b=>!b.startsWith('card-again'));
    }
    await click('Try again');await phase('again',state('playing'),40);
  };
  const lose=async()=>{
    await phase('walk-on','0',4);bad=bad.filter(b=>!b.startsWith('walk-on'));
    // Nobody throws: it comes all its way at its own pace, and every step of that is looked at. (Set further on, it would take the picture along.)
    if (flag('short')) await page.evaluate(()=>{const m=window.monster,r=m.fight.round;r.s=Math.max(r.s,m.way.length-70);r.clock=Math.max(r.clock,r.minutes*60-24);});
    await phase('to-the-end',`window.monster.fight.state==='ruin'`,620,null,{gap:()=>6,batch:30,wall:1500});await phase('ruin',state('finished'),40,()=>{const w=window.monster.fight.wrecking,e=w.landmark(),standing=()=>[...window.monster.stage.world.tiles.values()].reduce((n,t)=>n+t.colliders.filter(c=>c.id===e?.id && !c.gone && (c.kind ?? 'building')==='building').length,0),q=window.fell ??= {clock:0,height:Math.round(e?.height ?? 0),area:Math.round(e?.area ?? 0),parts:standing()};q.clock+=.1;q.ready??=e?.fall?.ready?+q.clock.toFixed(1):undefined;q.left=standing();q.gone??=e && (q.left<q.parts || w.gone(e))?+q.clock.toFixed(1):undefined;});
    const fell=await page.evaluate(()=>window.fell);console.log(name,'what it was after',JSON.stringify(fell));if (fell.height && !fell.gone) bad.push('what it was after still stands at the end of a lost round');
    await phase('card-lost','0',1.5);bad=bad.filter(b=>!b.startsWith('card-lost'));
    await click('Try again');await phase('again-lost',state('playing'),40);
  };
  if (plan==='skip') await board(Number(arg('skip',1)));
  else {await board(plan==='lose' || flag('hasty')?Number(arg('skip',1)):null);if (plan!=='lose') await win();if (plan!=='win') await lose();}
  // One more round, not drawn: how well the monster is seen, as monster-view.mjs has it.
  if (flag('view')) {tell('measuring');const film=arg('film','')?arg('film').split(',').map(Number):null;let filmed=0;if (film) await page.exposeFunction('shot',label=>page.screenshot({path:`${out}/m${String(filmed++).padStart(3,'0')}-${label}.jpg`,quality:88}).then(()=>{}));console.log('view',JSON.stringify({name,...await page.evaluate(measure,{kind:'usual',most:Number(arg('seconds',420)),film})}));}
} catch (error) {bad.push(String(error.stack).slice(0,600));}
finally {
  // What a step may differ from the one before: the pull of the hardest flight and the shaking of a blow are within it, a cut is not.
  const jumps=[],angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.dx*b.dx+a.dy*b.dy+a.dz*b.dz))),table={};
  for (let i=3;i<all.length;i++) { // (the first step is not yet of the clock the others go by)
    const a=all[i-1],b=all[i],z=all[i-2] ?? a,row=table[b.label] ??= {seconds:0,off:99,pull:0,step:0,turn:0,turned:0,zoom:0,rides:0,cover:0,empty:0,target:0,head:0,steep:0};
    const pull=Math.hypot(b.x-2*a.x+z.x,b.y-2*a.y+z.y,b.z-2*a.z+z.z),step=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),turn=angle(a,b),turned=Math.hypot(b.dx-2*a.dx+z.dx,b.dy-2*a.dy+z.dy,b.dz-2*a.dz+z.dz),zoom=Math.abs(b.fov-a.fov);
    row.seconds+=1/30;row.rides+=b.riding/30;row.empty+=b.empty/30;if (-b.dy>.68) {row.steep+=1/30;if (Math.min(...Object.values(b.seen))<.62) row.shut=(row.shut ?? 0)+1/30;}if (b.hid&1) row.target+=1/30;if (b.hid&2) row.head+=1/30;for (const [k,v] of Object.entries({pull,step,turn,turned,zoom})) row[k]=Math.max(row[k],v);
    row.off=Math.min(row.off,b.off);
    for (const k in b.seen) row[k]=Math.min(row[k] ?? 9,b.seen[k]);
    if (b.over.length) row.cover++;
    if (pull>1.7 || turned>.075 || turn>.14 || zoom>2.2 || b.over.length) jumps.push(`${b.label} step ${i} (${b.s} ${b.f} ${b.ph} ${b.act}): pull ${pull.toFixed(2)} m, step ${step.toFixed(1)} m, turn ${turn.toFixed(3)}, turned ${turned.toFixed(3)}, zoom ${zoom.toFixed(1)} ${b.over.join(' ')}`);
  }
  for (const [k,r] of Object.entries(table)) console.log(name,k.padEnd(12),Object.entries(r).map(([a,b])=>`${a} ${+b.toFixed(a==='seconds'||a==='rides'?1:3)}`).join('  '));
  for (const [k,r] of Object.entries(table)) if (r.empty>(k==='skip'?.4:1.2)) bad.push(`${k}: nothing but sky in the door for ${r.empty.toFixed(1)} s`);
  for (const [k,r] of Object.entries(table)) if (r.off<6) bad.push(`${k}: the eye comes within ${r.off} m of its body`);
  for (const [k,r] of Object.entries(table)) if (!/^(tour|before-skip|skip|boarding)$/.test(k)) {
    // Between towers it has to pass over the monster once; more of that is a badly chosen way, and the cabin may not cover it then.
    if (r.steep>9) bad.push(`${k}: the picture is straight down for ${r.steep.toFixed(1)} s`);
    if (r.shut>.3) bad.push(`${k}: the cabin covers a picture straight down for ${r.shut.toFixed(1)} s`);
  }
  console.log(name,'steps',all.length,'jumps',jumps.length,'cuts',all.at(-1)?.cuts);for (const j of jumps.slice(0,14)) console.log(' ',j);
  for (const b of bad) console.log(name,'BAD',b);for (const e of new Set(errors)) console.log(name,'error',e);
  await writeFile(`${out}/rows.json`,JSON.stringify(all.map(r=>({...r,over:r.over.length?r.over:undefined}))));
  if (jumps.length || bad.length || errors.length || !all.length) process.exitCode=1;
  await page.close().catch(()=>{});await session.close();
}
