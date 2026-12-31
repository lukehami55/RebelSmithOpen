// Fire Brigade end to end, with the same WebView2 messages as the launcher: a whole round thrown by a bot, its ending, the replay and a
// retry, with pictures on the way.
// node tools/look/fire.mjs [--at 41.7508,-88.1535] [--bot slow|weak|wild|expert|pile|idle] [--quality low] [--hour 12] [--until 60] [--strip 5] [--also cache]
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {arg,flag,launch} from './lib.mjs';
import {cacheAlso} from './cache-also.mjs';

const out=arg('out','work/fire'),at=arg('at','41.7508,-88.1535'),bot=arg('bot','slow'),until=Number(arg('until',0)),every=Number(arg('every',12)),strip=Number(arg('strip',0));
const BOTS={slow:{gap:9,speed:8,miss:.035,blind:.2},weak:{gap:8,speed:4.5,miss:.06,blind:.35},wild:{gap:5,speed:14,miss:.14,blind:.5},expert:{gap:4,speed:16,miss:.015,blind:0},pile:{gap:1.1,speed:9,miss:.05,blind:.3},idle:{gap:1e9,speed:9,miss:0,blind:0}};
await mkdir(out,{recursive:true});
const width=Number(arg('width',1600)),height=Number(arg('height',900)),session=await launch({width,height,dist:arg('dist','work/dist-fire')}),errors=[];
await cacheAlso(session.context,arg('also',''));
const page=await session.context.newPage();
page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
page.on('console',m=>{if (m.type()==='error') {console.error(m.text().slice(0,300));if (!/ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text());}});
const shoot=name=>page.screenshot({path:`${out}/${name}.jpg`,quality:90}),state=()=>page.evaluate(()=>window.fire.state);
/** What a player would throw at: an ember or a tank before it goes, else the strongest fire on a home still worth saving. */
const play=o=>{
  const a=window.auto={thrown:0,misses:0,log:[]};
  let next=2;
  a.step=()=>{
    const {game,state}=window.fire;
    if (state!=='playing' || game.clock<next) return;
    const {round,blaze}=game,noise=()=>(Math.random()+Math.random()+Math.random()-1.5)*2*o.miss,list=[];
    const add=(p,w)=>{const q=window.fire.seen(p.x,p.y+.3,p.z);if (q) list.push({...q,w});};
    for (const s of blaze.seats) if (!s.unit.lost) {
      if (s.ember>0) add(s,Math.random()<o.blind?.1:2.2);
      else if (s.fire>0) add(s,.3+s.fire*(1-s.unit.damage*.6)+(s.unit.seats.filter(q=>q.fire>0).length<3?.4:0));
    }
    if (round.danger) add(round.danger,Math.random()<o.blind?.1:2.6);
    const t=list.sort((p,q)=>q.w-p.w)[0];
    if (!t) {next=game.clock+.4;return;}
    next=game.clock+o.gap*(.75+.5*Math.random());
    const x=t.x+noise()*.6,y=t.y+noise(),speed=o.speed*(.8+.4*Math.random());
    a.thrown++;
    window.send({type:'shot',x,y,speed,motion:[(x-.5)*speed*.3,speed*.12,speed*.95],depth:3.35,height:y*2.4,contactX:(x-.5)*4});
  };
  setInterval(a.step,50);
};
const status=()=>page.evaluate(()=>{const g=window.fire.game;if (!g) return {state:window.fire.state};const {round:r,blaze:b}=g;return {state:window.fire.state,phase:r.phase,t:Math.round(r.time),stand:r.stand,mode:g.ride.mode,load:+r.load.toFixed(1),want:+r.wanted.toFixed(1),skill:+r.skill.toFixed(2),pace:+r.pace.toFixed(2),alight:b.alight,tally:r.tally(),stats:r.stats,fps:Math.round(1000/(window.frameMs || 1))};});
try {
  await page.addInitScript(()=>{
    const posts=[];
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage:m=>posts.push(m),addEventListener:(type,f)=>window.send=data=>f({data})}});
    window.posts=posts;window.frames=[];
    let was=0;
    const tick=now=>{requestAnimationFrame(tick);if (was) {window.frames.push(now-was);window.frameMs=(window.frameMs ?? 16)*.95+(now-was)*.05;}was=now;};
    requestAnimationFrame(tick);
  });
  const began=Date.now();
  await page.goto(`${session.url.replace(/index\.html$/,'')}simulator.html?mode=fire&qa&at=${at}&quality=${arg('quality','high')}${arg('hour','')?'&hour='+arg('hour',''):''}`);
  await page.waitForFunction(()=>window.fire,null,{timeout:120000});
  await page.waitForFunction(()=>['arrival','playing','setup'].includes(window.fire.state),null,{timeout:600000,polling:200});
  assert.notEqual(await state(),'setup',await page.locator('.setup .status').textContent());
  // Asked together: a slow machine may be playing already by the next question.
  assert.ok(await page.evaluate(()=>window.fire.state==='playing' || !window.posts.length),'shots are asked for before play');
  console.log('loaded',((Date.now()-began)/1000).toFixed(1)+' s',await page.evaluate(()=>{const p=window.fire.game.plan;return {units:p.units.map(u=>`${u.kind}/${u.b.material} h${u.b.height.toFixed(0)} a${Math.round(u.b.area)} ${u.seats.map(s=>s.kind[0]).join('')}`),stands:p.stands.map(s=>({s:Math.round(s.s),high:s.high,out:s.out,view:s.view.length})),hazards:p.hazards.map(h=>h.kind),hydrants:p.hydrants.length};}));
  await page.waitForTimeout(900);await shoot('00-arrival');
  await page.waitForFunction(()=>window.fire.state==='playing',null,{timeout:30000});
  assert.deepEqual(await page.evaluate(()=>window.posts),['tracker:connect']);
  await page.waitForTimeout(1500);await shoot('01-start');
  await page.evaluate(play,BOTS[bot]);
  await page.evaluate(()=>{window.frames.length=0;});
  const start=Date.now();let next=0,n=2;
  if (strip) {
    for (let k=0;k<strip;k++) {
      await page.waitForFunction(c=>window.auto.thrown>c,k,{timeout:40000,polling:16});
      for (let i=0;i<16;i++) {await shoot(`strip${k}-${String(i).padStart(2,'0')}`);await page.waitForTimeout(20);}
    }
  }
  while (await state()==='playing' && !(until && (Date.now()-start)/1000>until)) {
    const s=(Date.now()-start)/1000;
    if (s>=next) {next+=every;await shoot(`${String(n++).padStart(2,'0')}-t${Math.round(s)}`);console.log(JSON.stringify(await status()));}
    await page.waitForTimeout(200);
  }
  const frames=await page.evaluate(()=>window.frames.slice().sort((a,b)=>a-b));
  const ms={frames:frames.length,median:frames[frames.length>>1],p95:frames[Math.floor(frames.length*.95)],p99:frames[Math.floor(frames.length*.99)],worst:frames.at(-1)};
  console.log('frames',ms);
  if (!until) {
    await page.waitForTimeout(2500);await shoot('80-after');
    await page.waitForFunction(()=>window.fire.state==='finished',null,{timeout:30000});
    await page.waitForTimeout(2200);await shoot('81-end');
    const result=await page.evaluate(()=>window.fire.game.result);
    console.log('result',result);
    assert.deepEqual(await page.evaluate(()=>window.posts),['tracker:connect','tracker:pause']);
    if (await page.locator('.fire-actions .btn:visible').nth(1).textContent()==='Watch best save') {
      await page.locator('.fire-actions .btn').nth(1).click();
      await page.waitForFunction(()=>window.fire.state==='replay',null,{timeout:10000});
      for (let i=0;i<10;i++) {await shoot('82-replay'+i);await page.waitForTimeout(260);}
      await page.waitForFunction(()=>window.fire.state==='finished',null,{timeout:20000});
    }
    await page.locator('.fire-actions .btn.primary').click();
    const again=Date.now();
    await page.waitForFunction(()=>window.fire.state==='playing',null,{timeout:60000});
    console.log('retry',((Date.now()-again)/1000).toFixed(1)+' s');
    await page.waitForTimeout(1500);await shoot('90-retry');
    assert.equal(await page.evaluate(()=>window.fire.game.blaze.units.some(u=>u.lost || u.b.gone)),false);
    await page.keyboard.press('Escape');await page.waitForTimeout(400);await shoot('91-pause');
    assert.equal(await state(),'paused');
    await page.keyboard.press('Escape');assert.equal(await state(),'playing');
    const posts=await page.evaluate(()=>window.posts);
    posts.forEach((p,i)=>assert.equal(p,i%2?'tracker:pause':'tracker:connect'));
    await writeFile(`${out}/result.json`,JSON.stringify({at,bot,ms,result},null,1));
  }
  assert.deepEqual(errors,[]);
  console.log('ok');
} finally {await session.close();}
