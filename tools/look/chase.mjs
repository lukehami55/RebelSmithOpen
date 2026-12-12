// End-to-end simulator check with the same WebView2 messages as the launcher.
// node tools/look/chase.mjs [--at 44.9778,-93.265 --to 44.9759,-93.261 --quality low]
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {arg,flag,launch} from './lib.mjs';

const out=arg('out','work/chase'),at=arg('at','44.9778,-93.265'),to=arg('to','44.9759,-93.261');
await mkdir(out,{recursive:true});
const session=await launch(),page=await session.context.newPage(),errors=[];
page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
page.on('console',m=>{if (m.type()==='error') console.error(m.text().slice(0,250));});
const shoot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:88});
const state=()=>page.evaluate(()=>window.chase.state);
async function checkRoute() {
  const coverage=await page.evaluate(()=>{
    const {stage:{world},route}=window.chase,sections=new Set(),outside=new Set();
    const initial=world.needed(0,0);
    for (let s=0;s<=Math.ceil(route.length);s++) {
      const {x,z}=route.at(s),tile=world.tileAt(x,z);
      if (!tile) throw new Error(`Missing road at ${s} m`);
      sections.add(tile.key);
      if (!initial.has(tile.key)) outside.add(tile.key);
    }
    return {metres:Math.round(route.length),sections:sections.size,outsideStart:outside.size};
  });
  console.log('Route coverage',coverage);
}
try {
  await page.addInitScript(()=>{
    const posts=[];
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage:m=>posts.push(m),addEventListener:(type,f)=>window.send=data=>f({data})}});
    window.posts=posts;
  });
  await page.goto(session.url.replace(/index\.html$/,'')+'simulator.html?mode=chase&qa&quality='+arg('quality','low'));
  await page.waitForFunction(()=>window.chase?.setup.map);
  await page.evaluate(([a,b])=>{
    const [lat,lon]=a;
    window.chase.setup.map.fly({lat,lon},15);
    window.chase.setup.set('start',...a);
    window.chase.setup.set('target',...b);
  },[at,to].map(s=>s.split(',').map(Number)));
  await page.waitForSelector('.play:enabled,.setup .bad',{timeout:60000});
  const status=await page.locator('.setup .status').textContent();
  console.log('route',status);
  assert.ok(await page.locator('.play').isEnabled(),status);
  await shoot('route');
  await page.click('.play');
  assert.deepEqual(await page.evaluate(()=>window.posts),[]);
  await page.waitForFunction(()=>['arrival','playing','setup'].includes(window.chase.state),null,{timeout:260000});
  assert.notEqual(await state(),'setup',await page.locator('.setup .status').textContent());
  await checkRoute();
  const start=await page.evaluate(()=>({s:window.chase.game.truck.s,speed:window.chase.game.truck.speed,posts:window.posts,phase:window.chase.state}));
  assert.ok(start.speed>0);
  if (start.phase==='arrival') assert.deepEqual(start.posts,[]);
  await page.waitForFunction(()=>window.chase.game.truck.s>10);
  await shoot('fade');
  await page.waitForFunction(()=>['playing','setup'].includes(window.chase.state),null,{timeout:260000});
  assert.equal(await state(),'playing',await page.locator('.setup .status').textContent());
  assert.ok(await page.evaluate(s=>window.chase.game.truck.s>s && window.chase.game.health===100,start.s));
  await page.waitForFunction(()=>window.chase.game.focus);
  await shoot('bed');
  await page.keyboard.press('Escape');
  assert.equal(await state(),'paused');
  assert.equal(await page.locator('.chase-end').isVisible(),false);
  await page.evaluate(()=>window.send({type:'shot',x:.5,y:.4,speed:11}));
  assert.equal(await page.evaluate(()=>window.chase.game.strips.length),0);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>window.chase.game.focus && window.chase.game.truck.s-window.chase.game.focus.s<18);
  await page.keyboard.press('Space');
  assert.ok(await page.evaluate(()=>window.chase.game.stats.throws===1));
  await page.waitForFunction(()=>{
    const {game}=window.chase;
    if (game.score || game.result) return true;
    if (game.ready && game.focus && game.truck.s-game.focus.s<18)
      window.send({type:'shot',x:.5,y:.4,speed:11});
  },null,{timeout:40000});
  assert.ok(await page.evaluate(()=>window.chase.game.score>0));
  await shoot('skid');
  // A pileup can clear all remaining pursuers on a sprint. Test the
  // simulator throw while the run is live, even if the lane is empty.
  await page.waitForFunction(()=>window.chase.game.ready || window.chase.game.result);
  const launched=await page.evaluate(()=>{
    const {game}=window.chase;
    if (game.result) return null;
    const before=game.stats.throws;
    window.send(JSON.stringify({type:'shot',x:.5,y:.42,speed:11}));
    return game.stats.throws===before+1 && game.strips.length>0;
  });
  if (launched!==null) {
    assert.ok(launched);
    await shoot('throw');
  }
  if (!flag('lose')) {
    await page.waitForFunction(()=>{
      const {game}=window.chase;
      if (game.result) return true;
      if (game.ready && game.focus && game.truck.s-game.focus.s<23)
        window.send({type:'shot',x:.5,y:.4,speed:11});
    },null,{timeout:240000});
  } else await page.waitForFunction(()=>window.chase.game.result,null,{timeout:240000});
  const ending=page.locator('.chase-end');
  await ending.waitFor({state:'visible'});
  await ending.evaluate(node=>Promise.all(node.getAnimations({subtree:true}).map(a=>a.finished)));
  assert.equal(await ending.locator('h1').textContent(),flag('lose')?'Busted':'Escaped');
  assert.equal(await ending.locator('img').evaluate(img=>img.complete && img.naturalWidth>0),true);
  assert.equal(await ending.locator('.chase-actions :focus').textContent(),'Retry route');
  assert.deepEqual(await ending.locator('.chase-totals b').allTextContents().then(v=>v.slice(1)),
    await page.evaluate(()=>[String(window.chase.game.score),Math.ceil(window.chase.game.health)+'%']));
  await shoot('result');
  const result=await page.evaluate(()=>{const {score,result,health}=window.chase.game;return {score,result,health,posts:window.posts};});
  console.log(result);
  assert.deepEqual(result.posts,['tracker:connect','tracker:pause','tracker:connect','tracker:pause']);
  assert.equal(result.result,flag('lose')?'lost':'won');
  await checkRoute();
  assert.match(await ending.locator('.chase-rating strong').textContent(),/^[SABCD]$/);
  const snapshot=await page.evaluate(()=>JSON.stringify(window.chase.game.stats));
  console.log('highlight',await page.evaluate(()=>({value:window.chase.clip?.value,frames:window.chase.clip?.frames.length,stats:window.chase.game.stats})));
  await page.getByRole('button',{name:'Watch replay'}).click();
  await page.waitForFunction(()=>window.chase.state==='replay');
  if (flag('roll')) {
    const motion=await page.evaluate(()=>{
      const {frames,subject}=window.chase.clip;
      const poses=frames.map(frame=>frame.cars.find(car=>car.id===subject)).filter(Boolean);
      const strike=poses.find(c=>c.struck),landed=poses.find(c=>c.landed);
      return {height:Math.max(...poses.map(c=>c.lift ?? 0)),rotation:Math.max(...poses.map(c=>Math.abs(c.roll))),
        groundTurn:Math.abs(landed?.roll-strike?.roll),blast:poses.some(c=>c.exploded),
        airburst:poses.some(c=>c.exploded && (!c.landed || c.lift>.12))};
    });
    console.log('roll',motion);
    assert.ok(motion.height>.8 && motion.rotation>5 && motion.groundTurn>.8 && !motion.airburst);
    await page.waitForTimeout(1600);
    await shoot('roll');
    await page.waitForTimeout(1200);
  } else await page.waitForTimeout(2900);
  await shoot('replay');
  await page.waitForFunction(()=>window.chase.state==='finished');
  assert.equal(await page.evaluate(()=>JSON.stringify(window.chase.game.stats)),snapshot);
  assert.deepEqual(await page.evaluate(()=>window.posts),result.posts);
  if (flag('retry')) {
    const epoch=await page.evaluate(()=>window.chase.stage.world.epoch);
    await page.getByRole('button',{name:'Retry route'}).click();
    await page.waitForFunction(()=>window.chase.state==='playing',null,{timeout:10000});
    assert.equal(await page.evaluate(()=>window.chase.stage.world.epoch),epoch);
    await checkRoute();
    await page.keyboard.press('Escape');
    assert.deepEqual(await page.evaluate(()=>[window.chase.game.score,window.chase.game.health]),[0,100]);
    assert.equal(await page.evaluate(()=>window.chase.game.stats.throws),0);
  }
  await page.getByRole('button',{name:'New route'}).click();
  assert.equal(await state(),'setup');
  assert.equal(await ending.isVisible(),false);
  assert.deepEqual(errors,[]);
} finally {
  console.log('Final state',await state().catch(()=>null),await page.locator('.arrival .status').textContent({timeout:1500}).catch(()=>null));
  await shoot('last').catch(()=>{});await session.close();
}
