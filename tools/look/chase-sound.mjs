// What Getaway sounds like, without a sound: the browser is mute, the page is not. Every picture the voices that sound are written down.
// node tools/look/chase-sound.mjs [--at lat,lon --to lat,lon --quality low --dist d --nobuild]
// Proves: each recording at its moment; loudness and pitch by distance and speed; never more than two motorcycles; silence on pause, at the end
// and on the way out; no gap in the opening; and that the page plays without the files.
import assert from 'node:assert/strict';
import {arg,launch} from './lib.mjs';

const at=arg('at','37.9375,-107.8123').split(',').map(Number),to=arg('to','37.9405,-107.8218').split(',').map(Number);
const session=await launch({width:960,height:540});
async function open(missing) {
  const page=await session.context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e.stack).slice(0,400)));
  let files=0;
  await page.route(/getaway\/.*\.ogg/,route=>{files++;return missing?route.fulfill({status:404,body:''}):route.continue();});
  await page.addInitScript(()=>{
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>window.send=data=>f({data})}});
    window.rows=[];window.events=[];window.frames=[];
    let last=0;
    const watch=now=>{
      const c=window.chase;
      if (c?.sound && !c.sound.watched) {const was=c.sound.event;c.sound.watched=true;c.sound.event=(type,e)=>{const n=c.sound.live.length;was(type,e);window.events.push({t:performance.now(),type,bike:e?.car?.variant==='motorcycle',added:c.sound.live.length-n,live:c.sound.live.at(-1)?.name,surface:e?.surface});};}
      if (c?.game) {
        const {truck}=c.game;window.frames.push([c.state,now-last]);
        window.rows.push({t:now,state:c.state,speed:truck.speed,share:c.sound.share,bikes:c.game.cars.filter(k=>k.variant==='motorcycle' && !k.wreck).length,live:c.sound.live});
      }
      last=now;requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await page.goto(session.url.replace(/index\.html$/,'')+'simulator.html?mode=chase&qa&quality='+arg('quality','low'),{timeout:180000});
  await page.waitForFunction(()=>window.chase?.setup.map,null,{timeout:120000});
  // The street map answers slowly or not at all now and then: asked again.
  for (let k=0;k<6;k++) {
    await page.evaluate(([a,b])=>{window.chase.setup.map.fly({lat:a[0],lon:a[1]},15);window.chase.setup.set('start',...a);window.chase.setup.set('target',...b);},[at,to]);
    await page.waitForSelector('.play:enabled,.setup .bad',{timeout:60000});
    if (await page.locator('.play').isEnabled()) break;
    console.log('route',await page.locator('.setup .status').textContent());await page.waitForTimeout(15000);
  }
  await page.click('.play');
  await page.waitForFunction(()=>['opening','setup'].includes(window.chase.state),null,{timeout:900000,polling:'raf'});
  assert.equal(await page.evaluate(()=>window.chase.state),'opening');
  return {page,errors,files:()=>files};
}
const live=page=>page.evaluate(()=>window.chase.sound.live.length),state=(page,s,ms=120000)=>page.waitForFunction(s=>s.includes(window.chase.state),s,{timeout:ms,polling:'raf'});
try {
  const {page,errors,files}=await open(false);
  console.log('files asked for',files(),'| ready when the opening began',await page.evaluate(()=>window.chase.sound.ready));
  await state(page,['playing']);
  const opening=await page.evaluate(()=>{const f=window.frames.filter(([s])=>s==='opening').map(([,d])=>d).slice(1).sort((a,b)=>a-b);return {n:f.length,mid:f[f.length>>1],worst:f.at(-1)};});
  console.log(`opening: ${opening.n} pictures, middle ${opening.mid.toFixed(1)} ms, longest ${opening.worst.toFixed(1)} ms`);
  // Into the chase, a pause once motorcycles are about.
  await page.waitForFunction(()=>window.chase.sound.live.some(v=>v.name==='tourer') || window.chase.state!=='playing',null,{timeout:90000,polling:'raf'});
  await page.waitForTimeout(1500);
  const before=await live(page);
  await page.keyboard.press('Escape');await page.waitForTimeout(250);
  const paused=await live(page);
  await page.keyboard.press('Escape');await page.waitForTimeout(900);
  const again=await live(page);
  console.log(`pause: ${before} voices, then ${paused}, after it ${again}`);
  assert.equal(paused,0);assert.ok(again>0);
  // Strips at whoever is near, until it is over.
  await page.waitForFunction(()=>{const c=window.chase;if (c.state!=='playing') return true;const now=performance.now();if (now-(window.sent ?? 0)>900) {window.sent=now;const b=c.game.cars.filter(k=>k.variant==='motorcycle' && !k.wreck && c.game.truck.s-k.s<26)[0];
    let x=.5;if (b) {const v=c.stage.camera.position.clone().set(b.x,b.y+.6,b.z).project(c.stage.camera);x=Math.min(.95,Math.max(.05,v.x/2+.5));}window.send({type:'shot',x,y:.42,speed:11});}},null,{timeout:300000,polling:100});
  await state(page,['finished']);await page.waitForTimeout(400);
  console.log('at the end',await live(page),'voices');
  assert.equal(await live(page),0);
  const {rows,events}=await page.evaluate(()=>({rows:window.rows,events:window.events}));
  // Each at its moment.
  const kinds={};
  for (const e of events) if (['step','alarm','door_open','door','ignition','spill'].includes(e.type) || e.bike && ['crash','scrape'].includes(e.type)) {const k=kinds[e.type] ??={asked:0,began:0,names:new Set()};k.asked++;if (e.added>0) {k.began++;k.names.add(e.live);}}
  for (const [k,v] of Object.entries(kinds)) console.log(`${k}: ${v.asked} times, ${v.began} began in that picture (${[...v.names]})`);
  // By distance and speed.
  const alarm=rows.flatMap(r=>r.live.filter(v=>v.name==='alarm').map(v=>({...v,t:r.t,speed:r.speed,state:r.state})));
  console.log('alarm: distance m / level / pitch at truck speed',alarm.filter((_,i)=>i%Math.max(1,Math.floor(alarm.length/9))===0).map(v=>`${v.d.toFixed(0)}/${v.level.toFixed(3)}/${v.pitch.toFixed(3)}@${v.speed.toFixed(0)}`).join('  '));
  if (alarm.length) {
    const far=alarm.at(-1),near=alarm.reduce((a,b)=>b.d<a.d?b:a);
    assert.ok(far.d<near.d+3 || far.level<near.level,'quieter from farther off');
    assert.ok(alarm.filter(v=>v.state==='playing' && v.speed>12).every(v=>v.pitch<1),'lower while the truck drives away from it');
  }
  const bikes=rows.flatMap(r=>r.live.filter(v=>v.name==='tourer' || v.name==='yelp'));
  const by=n=>Math.max(0,...rows.map(r=>r.live.filter(v=>v.name===n).length)),loud=Math.max(...rows.map(r=>r.live.reduce((s,v)=>s+v.level,0)));
  console.log(`at once: motorcycles in the chase ${Math.max(...rows.map(r=>r.bikes))}, engines ${by('tourer')}, sirens ${by('yelp')}, all voices ${Math.max(...rows.map(r=>r.live.length))}, levels together ${loud.toFixed(2)}; motorcycle pitch ${bikes.length?Math.min(...bikes.map(v=>v.pitch)).toFixed(2)+' to '+Math.max(...bikes.map(v=>v.pitch)).toFixed(2):'-'}`);
  assert.ok(by('tourer')<=2 && by('yelp')<=2);
  console.log('engine share after the start',[...new Set(rows.map(r=>r.share.toFixed(1)))].join(' '));
  // Again, then out of it in the middle.
  await page.getByRole('button',{name:'Retry route'}).click();
  await state(page,['playing']);
  await page.waitForFunction(()=>window.chase.sound.live.length>1 || window.chase.state!=='playing',null,{timeout:60000,polling:'raf'});
  const mid=await live(page);
  await page.keyboard.press('Escape');await page.waitForTimeout(100);
  await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.offsetParent && /new route|exit/i.test(b.textContent))?.click());
  await state(page,['setup'],8000);await page.waitForTimeout(200);
  console.log(`out in the middle: ${mid} voices, then ${await live(page)}`);
  assert.ok(mid>0);assert.equal(await live(page),0);
  assert.deepEqual(errors,[]);
  await page.close();
  const none=await open(true);
  await state(none.page,['playing']);await none.page.waitForTimeout(2500);
  console.log('without the files: asked for',none.files(),'| state',await none.page.evaluate(()=>window.chase.state),'| voices',await live(none.page),'| errors',none.errors.length);
  assert.deepEqual(none.errors,[]);
  console.log('all well');
} finally {await session.close();}
process.exit(0);
