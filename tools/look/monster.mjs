// Save the City end to end, with the launcher's own messages and a player of a chosen skill.
// node tools/look/monster.mjs --at 44.9778,-93.265 [--name "City Hall"] [--player usual|slow|weak|wild|expert|pile|none]
//   [--from lat,lon] (the start of its way dragged there) [--minutes n] (not what its way takes) [--skip] (a throw ends the way there) [--tour 12] (seconds of the flight before PLAY; --tour 0 for none)
//   [--quality high] [--hour 18.6] [--out work/monster] [--until choose|board|play|end|replay|retry] [--still 4] [--sheet 0.15 --from 3.6 --frames 24]
//   [--when choose|board|shell|fire|swipe|buckle|hurl|air|charge|reel|falling|ruin|card|replay] (starts the sheet there) [--hp 4] (what the giant has left when play begins)
//   [--part 1] (the part it is in then, 0 to 2) [--at-s 300] (how far it has come) [--seed 1] (the same chances every run)
//   [--trace] (every frame's cost by part, to out/trace.json) [--noshots] (no pictures: they stop the frames being timed) [--cover] (says what fills each picture from the charge on) [--ctrace a,b] (Chrome's trace from a to b s of play) [--q '&radius=640'] (more of the address) [--lane n] (the last throw only while that way is shown)
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {arg,flag,launch} from './lib.mjs';
import {cacheAlso} from './cache-also.mjs';
import {cover} from './cover.mjs';

const out=arg('out','work/monster'),at=arg('at','44.9772,-93.2654').split(',').map(Number),name=arg('name',flag('at')?'':'City Hall'),kind=arg('player','usual'),until=arg('until','end'),still=Number(arg('still',0)),sheet=Number(arg('sheet',0));
await mkdir(out,{recursive:true});
const video=flag('film')?out:'',session=await launch({width:Number(arg('width',1600)),height:Number(arg('height',900)),video});
await cacheAlso(session.context,arg('also',''));
const page=await session.context.newPage(),errors=[],notes=[];
page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
page.on('console',m=>{if (m.type()==='error' || m.type()==='warning') {const t=m.text().slice(0,300);if (!/X4122|X3595|GPU stall/.test(t)) {if (m.type()==='error') {if (!errors.includes(t)) console.log('error',t);errors.push(t);}notes.push(`${m.type()}: ${t}`);}}});
let shots=0;
const shoot=async label=>{if (flag('noshots')) return null;const path=`${out}/${String(shots++).padStart(2,'0')}-${label}.jpg`;await page.screenshot({path,quality:90});return path;};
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
  // --monster talon: that one's card is the one that was chosen last.
  if (arg('monster','')) await page.addInitScript(id=>localStorage.setItem('rebelsmith.monster',JSON.stringify({monster:id})),arg('monster',''));
  await page.addInitScript(()=>{
    const posts=[];
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage:m=>posts.push(m),addEventListener:(type,f)=>window.send=data=>f({data})}});
    window.posts=posts;
  });
  if (sheet) await page.clock.install();
  // --seed n: the same chances every run, so that a change is measured on the same round.
  if (flag('seed')) await page.addInitScript(seed=>{let x=seed>>>0;Math.random=()=>{x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};},Number(arg('seed',1)));
  await page.goto(session.url.replace(/index\.html$/,'')+`simulator.html?mode=monster&qa&quality=${arg('quality','high')}${arg('q','')}${arg('hour','')?'&hour='+arg('hour'):''}${flag('click')?'&click':''}`);
  await page.waitForFunction(()=>window.monster?.setup.map,null,{timeout:60000});
  await page.evaluate(([[lat,lon],name])=>{const {setup}=window.monster;setup.map.fly({lat,lon},15.3);setup.set('start',lat,lon);if (name) setup.pins.start.name=name;},[at,name]);
  await page.waitForSelector('.play:enabled,.setup .bad',{timeout:60000});
  if (arg('from','')) {
    // As a hand does it: the pin is taken hold of and let go of there.
    await page.waitForTimeout(1500);
    // Both places on the map and beside the panel, which lies over the right half: seen on the map itself, how far it has to go over.
    const beside=[];
    for (const by of [0,.0033,.0065]) {
      await page.evaluate(([lat,lon,by])=>{const {setup}=window.monster,[x,y]=setup.path[0];setup.map.fly({lat:(lat+y)/2,lon:(lon+x)/2+by},15,true);},[...arg('from','').split(',').map(Number),by]);await page.waitForTimeout(900);
      beside.push(await page.evaluate(([lat,lon])=>{const {setup}=window.monster,[x,y]=setup.path[0];return [setup.map.project({lat,lon}),setup.map.project({lat:y,lon:x})].map(p=>p.map(Math.round));},arg('from','').split(',').map(Number)));
      if (beside.at(-1).every(([x,y])=>x>60 && x<760 && y>130 && y<760)) break;
    }
    assert.ok(beside.at(-1).every(([x,y])=>x>60 && x<760 && y>130 && y<760),'both places are seen beside the panel: '+JSON.stringify(beside));
    const pin=await page.locator('.pin-target').boundingBox(),[x,y]=await page.evaluate(([lat,lon])=>window.monster.setup.map.project({lat,lon}),arg('from','').split(',').map(Number)),was=await page.locator('.setup-fact b').textContent();
    await shoot('map');
    await page.mouse.move(pin.x+pin.width/2,pin.y+pin.height*.4);await page.mouse.down();
    for (let k=1;k<=10;k++) {await page.mouse.move(pin.x+pin.width/2+(x-pin.x-pin.width/2)*k/10,pin.y+pin.height*.4+(y-pin.y-pin.height)*k/10);await page.waitForTimeout(60);}
    await shoot('dragging');await page.mouse.up();
    // While it still thinks about the last place the old way stands on the map, and can be played.
    await page.waitForSelector('.play:enabled:not(.busy),.setup .bad',{timeout:60000});
    const got=await page.evaluate(()=>window.monster.setup.path[0]);
    console.log('dragged',was,'->',await page.locator('.setup-fact b').textContent(),'start',got);
    assert.ok(Math.hypot((got[1]-Number(arg('from').split(',')[0]))*111320,(got[0]-Number(arg('from').split(',')[1]))*84000)<130,'the start is where it was put');
  }
  console.log('way',await page.locator('.setup-fact').textContent(),await page.locator('.setup .status').textContent());
  assert.match(await page.locator('.setup-fact b').textContent(),/^About \d+ min$/);
  if (until==='setup') {await shoot('setup');process.exitCode=0;throw Object.assign(Error('setup only'),{done:true});}
  // Every picture of the cards is there: a missing one is a failure, not a gap.
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.rs-card img')].filter(i=>!i.complete || !i.naturalWidth).map(i=>i.src)),[]);
  assert.ok(await page.locator('.play').isEnabled());
  await page.waitForTimeout(sheet?0:2500);
  await shoot('setup');
  await page.evaluate(name=>{if (name) window.monster.setup.pins.start.name=name;},name);
  const t0=Date.now();
  await page.click('.play');
  for (let k=1;!['choose','setup'].includes(await state()) && k<400;k++) {
    if (k%20===0) console.log('loading',((Date.now()-t0)/1000).toFixed(0)+' s',await page.evaluate(()=>{const {stage}=window.monster,p=document.querySelector('.arrival');return `${window.monster.state} ${p?.textContent.trim().replace(/\s+/g,' ').slice(0,120)} tiles ${stage?.world.tiles?.size} fresh ${stage?.world.fresh}`;}));
    await page.waitForTimeout(1000);
  }
  assert.notEqual(await state(),'setup',await page.locator('.setup .status').textContent());
  console.log('loaded',((Date.now()-t0)/1000).toFixed(1)+' s',await page.evaluate(()=>{const {fight,way}=window.monster;return {way:Math.round(way.length),town:fight.town.length,stands:fight.stand.stands.map(s=>[Math.round(s.x),Math.round(s.y),Math.round(s.z),+s.sight.toFixed(2)]),kept:fight.wrecking.kept.map(e=>[Math.round(e.height),Math.round(e.area)]),water:fight.giant.deep,rim:+fight.emerge.rim.toFixed(1),...fight.boarding.facts};}));
  assert.deepEqual(await page.evaluate(()=>window.posts),[]);
  await page.waitForFunction(()=>document.querySelector('.arrival').hidden,null,{timeout:10000});
  assert.ok(await page.locator('.flyover').isVisible());
  await shoot('choose');
  const strip=async()=>{ // a strip of frames, one every --sheet seconds
    await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+300));
    for (let k=0;k<Number(arg('frames',24));k++) {await page.clock.runFor(sheet*1000);await page.screenshot({path:`${out}/f${String(k).padStart(3,'0')}.jpg`,quality:88});}
    throw Object.assign(new Error('done'),{done:true});
  };
  if (sheet && arg('when','')==='choose') {if (arg('from',0)) await page.clock.runFor(Number(arg('from',0))*1000);await strip();}
  if (until==='choose') {for (let t=0;t<Number(arg('tour',12));t+=6) {await page.waitForTimeout(6000);await shoot('tour');}throw Object.assign(new Error('done'),{done:true});}
  if (!sheet) await page.waitForTimeout(Math.min(4000,Number(arg('tour',12))*1000));
  if (arg('minutes','')) await page.evaluate(minutes=>window.monster.start({minutes}),Number(arg('minutes')));
  else await page.locator('.flyover .rs-play').click();
  assert.equal(await state(),'boarding');
  assert.deepEqual(await page.evaluate(()=>window.posts),['tracker:connect']);
  if (sheet && arg('when','')==='board') {if (arg('from',0)) await page.clock.runFor(Number(arg('from',0))*1000);await strip();}
  if (flag('skip')) {await page.waitForTimeout(1500);await page.evaluate(()=>window.send({type:'shot',x:.5,y:.5,speed:12}));assert.ok(await page.evaluate(()=>window.monster.fight.boarding.hurried ?? true),'a throw ends the way there');}
  await page.evaluate(player,kind);
  await page.evaluate(lane=>{window.lane=lane;},Number(arg('lane',-1))); // --lane n: throws only while that way is shown
  // --trace: every frame of play, what it was spent on: CPU by part, GPU, what was made new, the smoke. Written to out/trace.json.
  if (flag('trace')) await page.evaluate(()=>{
    const m=window.monster,s=m.stage,f=m.fight,gl=s.renderer.getContext(),X=gl.getExtension('EXT_disjoint_timer_query_webgl2'),info=s.renderer.info;
    const rows=window.trace=[],pending=[];let cur=null,last=0,n=0;
    const wrap=(o,k,label)=>{const g=o?.[k];if (typeof g!=='function') return;o[k]=function(...a){const t=performance.now();try {return g.apply(this,a);} finally {if (cur) cur[label]=(cur[label] ?? 0)+performance.now()-t;}};};
    const tick=s.tick.bind(s);
    s.tick=now=>{
      while (pending.length && gl.getQueryParameter(pending[0][1],gl.QUERY_RESULT_AVAILABLE)) {const [row,q]=pending.shift();row.gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q);}
      const k=m.state==='playing'?(f.round.act?.name ?? f.round.state):m.state;
      cur={t:+(now/1000).toFixed(3),gap:last?now-last:0,k,clock:+(f.round?.clock ?? 0).toFixed(2),programs:info.programs?.length ?? 0,tex:info.memory.textures,geo:info.memory.geometries,smoke:+(f.effects?.particles.load ?? 0).toFixed(2),ao:+(s.view?.ao?.enabled?s.view.ao.configuration.intensity:0).toFixed(2),moving:f.destruct?.wreck?.moving ?? 0,ev:`${f.round?.throws ?? 0}/${f.round?.hits ?? 0} ${f.round?.act?.stage ?? ''} ${f.shells?.flying ?? 0} ${s.camera.position.x.toFixed(0)},${s.camera.position.z.toFixed(0)}`};
      last=now;rows.push(cur);return tick(now);
    };
    const draw=s.draw.bind(s);
    s.draw=(...a)=>{const q=X?gl.createQuery():null;if (q) gl.beginQuery(X.TIME_ELAPSED_EXT,q);const t=performance.now();const r=draw(...a);cur.draw=performance.now()-t;if (q) {gl.endQuery(X.TIME_ELAPSED_EXT);pending.push([cur,q]);}cur.calls=info.render.calls;cur.tris=info.render.triangles;return r;};
    wrap(f,'update','fight');wrap(s,'update','stream');wrap(s.world,'update','world');wrap(m.sound,'update','sound');wrap(s.view,'render','render');wrap(s.horizon,'update','horizon');wrap(s.fleet,'update','fleet');wrap(s.grass,'update','grass');
    for (const k of ['destruct','effects','wrecking','cars','giant','hurled','litter','stand','birds','shells','lane','creature']) wrap(f[k],'update',k);
    wrap(f.destruct,'work','work');wrap(f,'replay','fight');wrap(m.view?.solids,'update','solids');wrap(f.emerge,'show','emerge');wrap(f.boarding,'update','boarding');
    new PerformanceObserver(list=>{for (const e of list.getEntries()) if (e.duration>24) {const row=rows.findLast(r=>r.t*1000<=e.startTime+e.duration && r.t*1000>=e.startTime-2);(row ?? {}).loaf={d:Math.round(e.duration),block:Math.round(e.blockingDuration),render:Math.round(e.startTime+e.duration-e.renderStart),scripts:[...e.scripts].sort((a,b)=>b.duration-a.duration).slice(0,4).map(q=>`${q.invoker}|${q.sourceFunctionName}|${(q.sourceURL ?? '').split('/').pop()}:${q.sourceCharPosition} ${Math.round(q.duration)}`)};}}).observe({type:'long-animation-frame',buffered:false});
  });
  // Every frame's time, by what was going on, for the table at the end.
  // Every frame of the page (not only the scene's), with its state, and every long animation frame: for the card's arrival.
  await page.evaluate(()=>{const F=window.pageFrames=[],L=window.loafs=[];let last=0;(function tick(now){F.push([+now.toFixed(1),last?+(now-last).toFixed(1):0,window.monster.state]);last=now;requestAnimationFrame(tick);})(0);
    new PerformanceObserver(list=>{for (const e of list.getEntries()) if (e.duration>34) L.push({t:+e.startTime.toFixed(1),d:Math.round(e.duration),block:Math.round(e.blockingDuration),state:window.monster.state,scripts:[...e.scripts].sort((a,b)=>b.duration-a.duration).slice(0,3).map(q=>`${q.invoker}|${q.sourceFunctionName} ${Math.round(q.duration)}`)});}).observe({type:'long-animation-frame'});});
  await page.evaluate(()=>{const T=window.times={},S=window.smoke={};let last=0;(function tick(now){const m=window.monster,k=m.state==='playing'?(m.fight.round.act?.name ?? m.fight.round.state):m.state;if (last) {(T[k] ??= []).push(now-last);if (now-last>25) (window.late ??= []).push([k,+(m.fight?.round?.clock ?? 0).toFixed(1),+(now-last).toFixed(1),+(m.fight?.destruct?.wreck?.moving ?? 0),m.fight?.shells?.flying?'shell':'']);}last=now;if (m.fight?.effects) S[k]=Math.max(S[k] ?? 0,+m.fight.effects.particles.load.toFixed(2));requestAnimationFrame(tick);})(0);
    // What a frame that stops the picture was spent on, in the browser's own words.
    window.linked=[];const owner=({renderer,scene},q)=>{const names=new Set();scene.traverse(o=>{for (const m of [o.material,o.customDepthMaterial].flat()) if (m && (renderer.properties.get(m).currentProgram===q || [...renderer.properties.get(m).programs?.values() ?? []].includes(q))) names.add(`${o.parent?.name}/${o.name}:${o.type}:${m.name}`);});return [...names].join(' | ');};let known=null;setInterval(()=>{const m=window.monster,all=m.stage?.renderer.info.programs;if (!all || m.state!=='playing' && m.state!=='ending') return;if (known) for (const q of all) if (!known.has(q)) window.linked.push(`${m.fight.round.clock.toFixed(1)} s ${q.name} ${owner(m.stage,q)} ${q.cacheKey.slice(-160)}`);known=new Set(all);},200);
    window.stops=[];new PerformanceObserver(list=>{for (const e of list.getEntries()) if (e.duration>150) {const m=window.monster,r=m.fight.round;window.stops.push(`${Math.round(e.duration)} ms at ${r?.clock.toFixed(1)} s (${m.state} ${r?.act?.name ?? r?.state}): `+[...e.scripts].sort((a,b)=>b.duration-a.duration).slice(0,2).map(q=>`${q.invoker} ${q.sourceFunctionName} ${Math.round(q.duration)}`).join(', ')+` render ${Math.round(e.startTime+e.duration-e.renderStart)} programs ${m.stage.renderer.info.programs.length} geometries ${m.stage.renderer.info.memory.geometries} textures ${m.stage.renderer.info.memory.textures}${m.fight.stand.riding?' riding':''}`);}}).observe({type:'long-animation-frame'});});
  if (!sheet && (arg('hp',0) || arg('at-s',0))) {
    await page.waitForFunction(()=>window.monster.state==='playing',null,{timeout:90000});
    await page.evaluate(([hp,far,part])=>{const r=window.monster.fight.round;if (hp) Object.assign(r,{hp,temper:part});if (far) r.s=far;},[Number(arg('hp',0)),Number(arg('at-s',0)),Number(arg('part',2))]);
  }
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
  // --cover: at every picture of play from the first charge on, what fills most of it.
  const covering=async label=>{if (flag('cover') && /charge|fall|strike|lying|replay|end/.test(label)) for (const q of await page.evaluate(`(${cover})(window.monster.stage)`)) console.log('cover',label,JSON.stringify(q));};
  const seen=new Set(),began=Date.now(),window_={};let landedAt=0;
  const sees=()=>{
    const m=window.monster,c=m.stage.camera,v=m.view,parts=m.fight.creature.volumes(),e=c.position,P=new c.position.constructor();
    let all=0,shown=0,head=false;const block={};
    for (const q of parts) for (const k of [0,.5,1]) {
      P.set(q.ax+(q.bx-q.ax)*k,q.ay+(q.by-q.ay)*k,q.az+(q.bz-q.az)*k);const w=q.r;all+=w;
      const d=P.distanceTo(e),n=P.clone().project(c),inside=Math.abs(n.x)<.98 && Math.abs(n.y)<.98 && n.z<1;
      const h=v.raycast(e.x,e.y,e.z,(P.x-e.x)/d,(P.y-e.y)/d,(P.z-e.z)/d,d);const open=!h || h.t>d-q.r-1.5;
      if (inside && open) {shown+=w;if (q.part==='head') head=true;}
      else if (inside && h) {const k=`${h.kind}/${h.material ?? ''}${h.collider?.gone?'/gone':''}@${Math.round(h.t)}`;block[k]=(block[k] ?? 0)+1;}
    }
    return {rescue:m.fight.rescue,head,body:+(shown/all).toFixed(2),cam:[Math.round(e.x),Math.round(e.y-(v.groundAt(e.x,e.z)?.y ?? 0)),Math.round(e.z)],cuts:m.fight.stand.cuts,block};
  };
  let opening=null,lastStill=0,tracing=null,traced=false,profiling=null,profiled=false,profAt=0;
  const mark=async(label,when)=>{if (when && !seen.has(label)) {seen.add(label);await shoot(label);await covering(label);}};
  for (;;) {
    const s=await page.evaluate(()=>{const m=window.monster,r=m.fight.round;return {state:m.state,act:r?.act?.name,stage:r?.act?.stage,t:r?.act?.t,hp:r?.hp,s:r?.s,round:r?.state,clock:r?.clock,firing:m.fight.creature.firing,landed:Boolean(m.fight.giant.landing),flying:m.fight.shells.flying,lane:r?.lane};});
    if (s.state==='boarding' && Date.now()-(window_.at ?? 0)>1500) {window_.at=Date.now();await shoot(`board-${await page.evaluate(()=>window.monster.fight.boarding.phase || 'out')}`);}
    if (s.state==='playing' && !seen.has('play')) {seen.add('play');console.log('play after',((Date.now()-began)/1000).toFixed(1)+' s',await page.evaluate(()=>({throws:window.monster.fight.round.throws,posts:window.posts})));}
    // --ctrace a,b: the browser's own trace, every process, from a to b seconds of play (a<0: before it begins), to out/ctrace.json.
    if (flag('ctrace')) {
      const [a,b]=arg('ctrace','-3,8').split(',').map(Number),t=s.state==='playing'?s.clock:s.state==='boarding'?-1:-99;
      if (!tracing && !traced && t>=a) {tracing=await session.context.newCDPSession(page);await tracing.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline,gpu,viz,cc,blink,v8,toplevel,disabled-by-default-gpu.service',transferMode:'ReturnAsStream'});}
      if (tracing && !traced && t>=b) {
        traced=true;const done=new Promise(r=>tracing.once('Tracing.tracingComplete',r));await tracing.send('Tracing.end');const {stream}=await done;let text='';
        for (;;) {const {data,eof}=await tracing.send('IO.read',{handle:stream,size:1<<20});text+=data;if (eof) break;}
        const {writeFile}=await import('node:fs/promises');await writeFile(`${out}/ctrace.json`,text);console.log('ctrace',text.length);
      }
    }
    // --prof a,b: the JS sampled every 100 us from a to b seconds of play (a<0: from PLAY), to out/prof.cpuprofile (and the page's clock when it began).
    if (flag('prof')) {
      const [a,b]=arg('prof','200,300').split(',').map(Number),t=s.state==='playing'?s.clock:s.state==='boarding'?-1:-99;
      if (!profiling && !profiled && t>=a) {profiling=await session.context.newCDPSession(page);await profiling.send('Profiler.enable');await profiling.send('Profiler.setSamplingInterval',{interval:100});profAt=await page.evaluate(()=>performance.now());await profiling.send('Profiler.start');}
      if (profiling && !profiled && (t>=b || s.state==='finished' || s.round==='ruin' || landedAt && Date.now()-landedAt>4000)) {profiled=true;const {profile}=await profiling.send('Profiler.stop');const {writeFile}=await import('node:fs/promises');await writeFile(`${out}/prof.cpuprofile`,JSON.stringify({...profile,pageNowAtStart:profAt}));console.log('profile',profile.samples.length,'samples');}
    }
    if (s.state==='playing' && until==='board' && !(profiling && !profiled)) break;
    // What stands where it comes out of the ground is gone from the first moment, and is again at every try.
    if (s.state==='playing' && opening===null) opening=await page.evaluate(()=>window.monster.fight.result.lost);
    await mark('walk',s.state==='playing' && !s.act);await mark('shell',s.flying && s.state==='playing');
    await mark(`${s.act}-open`,s.act && s.t>2.2 && s.stage==='open');await mark('fire',s.firing && s.stage==='fire');
    for (const k of [0,1,2]) await mark(`fall-way-${k}`,s.round==='reel' && s.lane===k);
    await mark('falling',s.round==='topple' && !s.landed);
    // The head striking and the body lying, each with what of it shows from the camera: the head (in the picture and not behind
    // anything) and the share of the body's parts, by size, that do.
    if (s.landed && !seen.has('strike')) {landedAt=Date.now();console.log('strike',JSON.stringify(await page.evaluate(sees)));await mark('strike',true);}
    if (landedAt && Date.now()-landedAt>2500 && !seen.has('lying')) {console.log('lying',JSON.stringify(await page.evaluate(sees)));await mark('lying',true);if (until==='down') break;}
    await mark('ruin',s.round==='ruin');
    if (still && /^(playing|ending)$/.test(s.state) && Date.now()-lastStill>still*1000) {lastStill=Date.now();await shoot(`t${Math.round(s.clock)}-hp${Math.round(s.hp)}-s${Math.round(s.s)}-${s.act ?? 'walk'}`);}
    if (s.state==='finished') break;
    if (until==='play' && s.clock>Number(arg('seconds',60))) break;
    await page.waitForTimeout(120);
  }
  if (!['board','play','down'].includes(until)) {
    await page.waitForTimeout(1700);await shoot('end');
    const r=await page.evaluate(()=>({...window.monster.fight.result,result:window.monster.fight.round.result,hp:window.monster.fight.round.hp,posts:window.posts}));
    console.log('result',r);
    for (let i=0;i<r.posts.length;i++) assert.equal(r.posts[i],i%2?'tracker:pause':'tracker:connect');
    if (r.result==='won' && until!=='retry') {
      await page.getByRole('button',{name:'Watch the fall'}).click();
      await page.waitForFunction(()=>window.monster.state==='replay',null,{timeout:40000});
      for (const t of [900,1700,1400,1600]) {await page.waitForTimeout(t);await shoot('replay');}
      await page.getByRole('button',{name:'End replay'}).click();
    }
    // The town whole again, and nothing loaded for it.
    const gone=()=>page.evaluate(()=>{let n=0;for (const t of window.monster.stage.world.tiles.values()) for (const c of t.colliders) if (c.gone || c.kind==='rubble') n++;return n;}),broken=await gone();
    const before=await page.evaluate(()=>({loaded:performance.getEntriesByType('resource').length,gone:window.monster.fight.result.lost}));
    const t=Date.now();
    await page.getByRole('button',{name:'Try again'}).last().click();
    await page.waitForFunction(()=>window.monster.state==='playing',null,{timeout:45000});
    console.log('retry',Date.now()-t,'ms',before,await page.evaluate(()=>({loaded:performance.getEntriesByType('resource').length,gone:window.monster.fight.result.lost})));
    assert.ok(await page.evaluate(()=>window.monster.fight.result.lost)<=opening,'the town as it was at the first start');
    console.log('broken bodies',broken,'left after the retry',await gone());
    await page.waitForFunction(()=>window.monster.state==='playing',null,{timeout:30000});
    await page.waitForTimeout(800);await shoot('again');
    await page.keyboard.press('Escape');assert.equal(await state(),'paused');await shoot('paused');
    // The setup again, over the same town: nothing is loaded for it.
    await page.getByRole('button',{name:'Setup'}).first().click();await page.waitForFunction(()=>window.monster.state==='setup',null,{timeout:20000});await page.waitForTimeout(900);assert.ok(await page.locator('.play').isEnabled());await shoot('setup-again');
    const p=await page.evaluate(()=>window.posts);for (let i=0;i<p.length;i++) assert.equal(p[i],i%2?'tracker:pause':'tracker:connect');assert.equal(p.at(-1),'tracker:pause');
  }
} catch (error) {if (!error.done) {console.error(error);process.exitCode=1;await shoot('error').catch(()=>{});}}
finally {
  console.log('frames',await page.evaluate(()=>Object.fromEntries(Object.entries(window.times ?? {}).map(([k,t])=>{t.sort((a,b)=>a-b);const at=q=>+t[Math.min(t.length-1,Math.floor(t.length*q))].toFixed(1);return [k,{n:t.length,p50:at(.5),p95:at(.95),p99:at(.99),worst:at(1)}];}))).catch(()=>null));
  console.log('longer than 25 ms',JSON.stringify(await page.evaluate(()=>window.late ?? []).catch(()=>null)));
  console.log('card',JSON.stringify(await page.evaluate(()=>{const F=window.pageFrames ?? [],i=F.findIndex(f=>f[2]==='finished');if (i<0) return null;const t0=F[i][0],w=F.filter(f=>f[0]>t0-1500 && f[0]<t0+2500),g=w.map(f=>f[1]).sort((a,b)=>a-b);
    return {finishedAt:t0,frames:w.length,p50:g[g.length>>1],p95:g[Math.floor(g.length*.95)],worst:g[g.length-1],over25:w.filter(f=>f[1]>25).map(f=>[+(f[0]-t0).toFixed(0),f[1],f[2]]),long:(window.loafs ?? []).filter(l=>l.t>t0-1500 && l.t<t0+2500).map(l=>({...l,t:+(l.t-t0).toFixed(0)}))};}).catch(e=>String(e))));
  console.log('smoke, most',await page.evaluate(()=>window.smoke).catch(()=>null));
  console.log('linked in play',await page.evaluate(()=>window.linked).catch(()=>null));
  console.log('stops',await page.evaluate(()=>window.stops).catch(()=>null));
  console.log('slow',await page.evaluate(()=>window.monster?.fight?.destruct.slow).catch(()=>null));
  // --js file: a file's body run in the page at the end, its answer printed (what lies where, and why).
  if (arg('js','')) {const {readFile}=await import('node:fs/promises');console.log('js',JSON.stringify(await page.evaluate('(async()=>{'+await readFile(arg('js'),'utf8')+'})()').catch(e=>String(e))));}
  if (arg('js','') && flag('jsshot')) {await page.waitForTimeout(400);await shoot('js');} // what the script changed, as it shows
  if (flag('trace')) {const rows=await page.evaluate(()=>window.trace).catch(()=>null);if (rows) {const {writeFile}=await import('node:fs/promises');await writeFile(`${out}/trace.json`,JSON.stringify(rows));}}
  for (const n of new Set(notes)) console.log(n);
  if (errors.length) process.exitCode=1;
  await page.close();await session.close();
}
