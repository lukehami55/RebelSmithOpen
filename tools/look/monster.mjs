// Save the City end to end, with the launcher's own messages and a player of a chosen skill.
// node tools/look/monster.mjs --at 44.9778,-93.265 [--name "City Hall"] [--player usual|slow|weak|wild|expert|pile|none]
//   [--quality high] [--hour 18.6] [--out work/monster] [--until reveal|play|end|replay|retry] [--still 4] [--sheet 0.15 --from 3.6 --frames 24]
//   [--when shell|fire|swipe|buckle|hurl|air|charge|reel|falling|ruin|card|replay] (starts the sheet there) [--hp 4] (what the giant has left when play begins)
//   [--part 1] (the part it is in then, 0 to 2) [--at-s 300] (how far it has come)
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {arg,flag,launch} from './lib.mjs';
import {cacheAlso} from './cache-also.mjs';

const out=arg('out','work/monster'),at=arg('at','44.9772,-93.2654').split(',').map(Number),name=arg('name',flag('at')?'':'City Hall'),kind=arg('player','usual'),until=arg('until','end'),still=Number(arg('still',0)),sheet=Number(arg('sheet',0));
await mkdir(out,{recursive:true});
const video=flag('film')?out:'',session=await launch({width:Number(arg('width',1600)),height:Number(arg('height',900)),video});
await cacheAlso(session.context,arg('also',''));
const page=await session.context.newPage(),errors=[],notes=[];
page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
page.on('console',m=>{if (m.type()==='error' || m.type()==='warning') {const t=m.text().slice(0,300);if (!/X4122|X3595|GPU stall/.test(t)) {if (m.type()==='error') {if (!errors.includes(t)) console.log('error',t);errors.push(t);}notes.push(`${m.type()}: ${t}`);}}});
let shots=0;
const shoot=async label=>{const path=`${out}/${String(shots++).padStart(2,'0')}-${label}.jpg`;await page.screenshot({path,quality:90});return path;};
const state=()=>page.evaluate(()=>window.monster.state);

/** Plays in the page: aims as that player would, at what is on the picture. */
function player(kind) {
  const P={usual:{every:7,speed:[9,16],spread:.03,open:.75,react:1.3},slow:{every:10,speed:[6,10],spread:.035,open:.7,react:2},weak:{every:9,speed:[4,5.5],spread:.05,open:.5,react:1.8},
    wild:{every:4,speed:[6,24],spread:.16,open:.3,react:1},expert:{every:4.5,speed:[18,32],spread:.012,open:1,react:.8},pile:{every:1.1,speed:[10,18],spread:.035,open:.8,react:.5}}[kind];
  if (!P) return;
  let next=2.5,openSince=0,was=null;
  const R=Math.random,gauss=()=>(R()+R()+R()-1.5)*1.15;
  window.threw=[];
  setInterval(()=>{
    const m=window.monster;
    if (m.state!=='playing') return;
    next-=.1;
    const {fight}=m,r=fight.round,id=m.opened.id;
    if (id!==was) {was=id;openSince=0;}
    openSince+=.1;
    if (r.state==='reel' && window.lane>=0) {if (r.lane!==window.lane) return;} else if (r.state==='reel') {if (next<=0 && (r.lanes<2 || r.lane!==1 || r.reeling>22)) next=-1;else if (next<=0) return;}
    if (next>0) return;
    const V=m.stage.camera,e=V.matrixWorldInverse.elements,p=V.projectionMatrix.elements;
    let q=null;
    if (id && openSince>P.react && R()<P.open) q=id==='rock'?fight.hurled.spot:fight.creature.weak().find(w=>w.id===id);
    if (id && openSince<=P.react) return;
    if (!q) {const c=fight.creature.volumes().find(v=>v.part===['chest','belly','chest','head'][R()*4|0]) ?? fight.creature.volumes()[0];q={x:(c.ax+c.bx)/2,y:(c.ay+c.by)/2,z:(c.az+c.bz)/2};}
    const x=e[0]*q.x+e[4]*q.y+e[8]*q.z+e[12],y=e[1]*q.x+e[5]*q.y+e[9]*q.z+e[13],z=e[2]*q.x+e[6]*q.y+e[10]*q.z+e[14];
    const speed=P.speed[0]+(P.speed[1]-P.speed[0])*R(),shot={type:'shot',x:(1+x*p[0]/-z)/2+gauss()*P.spread*.6,y:(1+y*p[5]/-z)/2+gauss()*P.spread,speed};
    window.send(shot);window.threw.push({...shot,at:r.clock,id});
    next=P.every*(.8+.4*R());
  },100);
}
try {
  await page.addInitScript(()=>{
    const posts=[];
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage:m=>posts.push(m),addEventListener:(type,f)=>window.send=data=>f({data})}});
    window.posts=posts;
  });
  if (sheet) await page.clock.install();
  await page.goto(session.url.replace(/index\.html$/,'')+`simulator.html?mode=monster&qa&quality=${arg('quality','high')}${arg('hour','')?'&hour='+arg('hour'):''}${flag('click')?'&click':''}`);
  await page.waitForFunction(()=>window.monster?.setup.map,null,{timeout:60000});
  await page.evaluate(([[lat,lon],name])=>{const {setup}=window.monster;setup.map.fly({lat,lon},15.3);setup.set('start',lat,lon);if (name) setup.pins.start.name=name;},[at,name]);
  await page.waitForSelector('.play:enabled,.setup .bad',{timeout:60000});
  console.log('way',await page.locator('.setup .status').textContent());
  assert.ok(await page.locator('.play').isEnabled());
  await page.waitForTimeout(sheet?0:2500);
  await shoot('setup');
  await page.evaluate(name=>{if (name) window.monster.setup.pins.start.name=name;},name);
  const t0=Date.now();
  await page.click('.play');
  for (let k=1;!['reveal','playing','setup'].includes(await state()) && k<400;k++) {
    if (k%20===0) console.log('loading',((Date.now()-t0)/1000).toFixed(0)+' s',await page.evaluate(()=>{const {stage}=window.monster,p=document.querySelector('.arrival');return `${window.monster.state} ${p?.textContent.trim().replace(/\s+/g,' ').slice(0,120)} tiles ${stage?.world.tiles?.size} fresh ${stage?.world.fresh}`;}));
    await page.waitForTimeout(1000);
  }
  assert.notEqual(await state(),'setup',await page.locator('.setup .status').textContent());
  console.log('loaded',((Date.now()-t0)/1000).toFixed(1)+' s',await page.evaluate(()=>{const {fight,way}=window.monster;return {way:Math.round(way.length),town:fight.town.length,stands:fight.stand.stands.map(s=>[Math.round(s.x),Math.round(s.y),Math.round(s.z),+s.sight.toFixed(2)]),street:fight.stand.street && +fight.stand.street.score.toFixed(2)};}));
  assert.deepEqual(await page.evaluate(()=>window.posts),[]);
  await page.evaluate(player,kind);
  await page.evaluate(lane=>{window.lane=lane;},Number(arg('lane',-1))); // --lane n: throws only while that way is shown
  // Every frame's time, by what was going on, for the table at the end.
  await page.evaluate(()=>{const T=window.times={},S=window.smoke={};let last=0;(function tick(now){const m=window.monster,k=m.state==='playing'?(m.fight.round.act?.name ?? m.fight.round.state):m.state;if (last) (T[k] ??= []).push(now-last);last=now;if (m.fight?.effects) S[k]=Math.max(S[k] ?? 0,+m.fight.effects.particles.load.toFixed(2));requestAnimationFrame(tick);})(0);
    // What a frame that stops the picture was spent on, in the browser's own words.
    window.linked=[];const owner=({renderer,scene},q)=>{const names=new Set();scene.traverse(o=>{for (const m of [o.material,o.customDepthMaterial].flat()) if (m && (renderer.properties.get(m).currentProgram===q || [...renderer.properties.get(m).programs?.values() ?? []].includes(q))) names.add(`${o.parent?.name}/${o.name}:${o.type}:${m.name}`);});return [...names].join(' | ');};let known=null;setInterval(()=>{const m=window.monster,all=m.stage?.renderer.info.programs;if (!all || m.state!=='playing' && m.state!=='ending') return;if (known) for (const q of all) if (!known.has(q)) window.linked.push(`${m.fight.round.clock.toFixed(1)} s ${q.name} ${owner(m.stage,q)} ${q.cacheKey.slice(-160)}`);known=new Set(all);},200);
    window.stops=[];new PerformanceObserver(list=>{for (const e of list.getEntries()) if (e.duration>150) {const m=window.monster,r=m.fight.round;window.stops.push(`${Math.round(e.duration)} ms at ${r?.clock.toFixed(1)} s (${m.state} ${r?.act?.name ?? r?.state}): `+[...e.scripts].sort((a,b)=>b.duration-a.duration).slice(0,2).map(q=>`${q.invoker} ${q.sourceFunctionName} ${Math.round(q.duration)}`).join(', ')+` render ${Math.round(e.startTime+e.duration-e.renderStart)} programs ${m.stage.renderer.info.programs.length} geometries ${m.stage.renderer.info.memory.geometries} textures ${m.stage.renderer.info.memory.textures}${m.fight.stand.riding?' riding':''}`);}}).observe({type:'long-animation-frame'});});
  if (sheet) {
    const skip=Number(arg('from',0)),when=arg('when',''),hp=Number(arg('hp',0)),far=Number(arg('at-s',0)),part=Number(arg('part',2));
    if (when || hp || far) {
      await page.waitForFunction(()=>window.monster.state==='playing',null,{timeout:60000});
      await page.evaluate(([hp,far,part])=>{const r=window.monster.fight.round;if (hp) Object.assign(r,{hp,temper:part});if (far) r.s=far;},[hp,far,part]);
    }
    if (when) await page.waitForFunction(when=>{const f=window.monster.fight,r=f.round;return {card:window.monster.state==='finished',replay:window.monster.state==='finished',buckle:f.creature.action==='buckle',hurl:r.act?.name==='hurl',air:r.act?.stage==='air',charge:r.act?.name==='charge',shell:f.shells.flying && r.state==='walk',fire:f.creature.firing,swipe:f.creature.action==='swipe',reel:r.state==='reel',falling:r.state==='topple',ruin:r.state==='ruin'}[when];},when,{timeout:400000,polling:50});
    if (when==='replay') {await page.getByRole('button',{name:'Watch the fall'}).click();await page.waitForFunction(()=>window.monster.state==='replay',null,{timeout:30000,polling:30});}
    if (skip) await page.clock.runFor(skip*1000);
    await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+1500));
    for (let k=0;k<Number(arg('frames',24));k++) {await page.clock.runFor(sheet*1000);await page.screenshot({path:`${out}/f${String(k).padStart(3,'0')}.jpg`,quality:88});}
    throw Object.assign(new Error('done'),{done:true});
  }
  const seen=new Set(),began=Date.now();
  let lastStill=0;
  const mark=async(label,when)=>{if (when && !seen.has(label)) {seen.add(label);await shoot(label);}};
  for (;;) {
    const s=await page.evaluate(()=>{const m=window.monster,r=m.fight.round;return {state:m.state,act:r?.act?.name,stage:r?.act?.stage,t:r?.act?.t,hp:r?.hp,s:r?.s,round:r?.state,clock:r?.clock,firing:m.fight.creature.firing,landed:Boolean(m.fight.giant.landing),flying:m.fight.shells.flying,lane:r?.lane};});
    if (s.state==='reveal') {await mark('reveal-a',Date.now()-began>2500);await mark('reveal-b',Date.now()-began>6500);await mark('reveal-c',Date.now()-began>9500);}
    if (s.state==='playing' && until==='reveal') break;
    await mark('walk',s.state==='playing' && !s.act);await mark('shell',s.flying && s.state==='playing');
    await mark(`${s.act}-open`,s.act && s.t>2.2 && s.stage==='open');await mark('fire',s.firing && s.stage==='fire');
    for (const k of [0,1,2]) await mark(`fall-way-${k}`,s.round==='reel' && s.lane===k);
    await mark('falling',s.round==='topple' && !s.landed);await mark('down',s.landed);await mark('ruin',s.round==='ruin');
    if (still && s.state==='playing' && Date.now()-lastStill>still*1000) {lastStill=Date.now();await shoot(`t${Math.round(s.clock)}-hp${Math.round(s.hp)}-s${Math.round(s.s)}-${s.act ?? 'walk'}`);}
    if (s.state==='finished') break;
    if (until==='play' && s.clock>Number(arg('seconds',60))) break;
    await page.waitForTimeout(120);
  }
  if (!['reveal','play'].includes(until)) {
    await page.waitForTimeout(1700);await shoot('end');
    const r=await page.evaluate(()=>({...window.monster.fight.result,result:window.monster.fight.round.result,hp:window.monster.fight.round.hp,posts:window.posts}));
    console.log('result',r);
    for (let i=0;i<r.posts.length;i++) assert.equal(r.posts[i],i%2?'tracker:pause':'tracker:connect');
    if (r.result==='won' && until!=='retry') {
      await page.getByRole('button',{name:'Watch the fall'}).click();
      await page.waitForFunction(()=>window.monster.state==='replay',null,{timeout:20000});
      for (const t of [900,1700,1400,1600]) {await page.waitForTimeout(t);await shoot('replay');}
      await page.getByRole('button',{name:'End replay'}).click();
    }
    // The town whole again, and nothing loaded for it.
    const gone=()=>page.evaluate(()=>{let n=0;for (const t of window.monster.stage.world.tiles.values()) for (const c of t.colliders) if (c.gone || c.kind==='rubble') n++;return n;}),broken=await gone();
    const before=await page.evaluate(()=>({loaded:performance.getEntriesByType('resource').length,gone:window.monster.fight.result.lost}));
    const t=Date.now();
    await page.getByRole('button',{name:'Try again'}).last().click();
    await page.waitForFunction(()=>window.monster.state==='reveal',null,{timeout:20000});
    console.log('retry',Date.now()-t,'ms',before,await page.evaluate(()=>({loaded:performance.getEntriesByType('resource').length,gone:window.monster.fight.result.lost})));
    assert.equal(await page.evaluate(()=>window.monster.fight.result.lost),0);
    console.log('broken bodies',broken,'left after the retry',await gone());
    await page.waitForFunction(()=>window.monster.state==='playing',null,{timeout:30000});
    await page.waitForTimeout(800);await shoot('again');
    await page.keyboard.press('Escape');assert.equal(await state(),'paused');await shoot('paused');
  }
} catch (error) {if (!error.done) {console.error(error);process.exitCode=1;await shoot('error').catch(()=>{});}}
finally {
  console.log('frames',await page.evaluate(()=>Object.fromEntries(Object.entries(window.times ?? {}).map(([k,t])=>{t.sort((a,b)=>a-b);const at=q=>+t[Math.min(t.length-1,Math.floor(t.length*q))].toFixed(1);return [k,{n:t.length,p50:at(.5),p95:at(.95),p99:at(.99),worst:at(1)}];}))).catch(()=>null));
  console.log('smoke, most',await page.evaluate(()=>window.smoke).catch(()=>null));
  console.log('linked in play',await page.evaluate(()=>window.linked).catch(()=>null));
  console.log('stops',await page.evaluate(()=>window.stops).catch(()=>null));
  console.log('slow',await page.evaluate(()=>window.monster?.fight?.destruct.slow).catch(()=>null));
  for (const n of new Set(notes)) console.log(n);
  if (errors.length) process.exitCode=1;
  await page.close();await session.close();
}
