// Browser smoke test. Select a real course, throw through the launcher bridge,
// then putt from a known lie on each hole to exercise progression and scoring.
import {launch,arg} from './lib.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const out='work/disc';
await mkdir(out,{recursive:true});
const session=await launch({width:1360,height:820,dist:arg('dist','work/disc-build')});
const page=await session.context.newPage(),errors=[];
page.on('pageerror',err=>{console.error(err);errors.push(err);});
const shot=name=>page.screenshot({path:out+'/'+name+'.png'});
await page.addInitScript(()=>{
  const listeners=[];
  window.launcher={posts:[],send(data){for (const f of listeners) f({data});}};
  window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage:m=>window.launcher.posts.push(m),addEventListener:(type,f)=>{if (type==='message') listeners.push(f);}}});
});
const ready=()=>page.waitForFunction(()=>window.sim.state==='ready',null,{timeout:160000,polling:200});
try {
  const root=session.url.replace(/index\.html$/,'');
  const list=page.waitForResponse(r=>r.url().endsWith('disc-courses.json'));
  await page.goto(root+'simulator.html?mode=disc-golf&projectile=frisbee&qa&quality=low&radius=170');
  await (await list).finished();
  await page.waitForSelector('[aria-label=Holes] .rs-card');
  await page.fill('#place','O\'Brien Park');
  await page.locator('.suggest li').filter({hasText:'Generated layout'}).first().click();
  await page.locator('[aria-label=Holes] [aria-label="18"]').click();
  await page.waitForSelector('.play:enabled',{timeout:120000}); // the number may be chosen while the course is laid out
  assert.equal(await page.locator('.tee-pin').count(),18);
  await page.waitForTimeout(1000);
  await shot('generated');
  await page.fill('#place','Wabun');
  await page.locator('.suggest li').filter({hasText:'mapped holes'}).first().click();
  await page.locator('[aria-label=Holes] [aria-label="3"]').click();
  await page.waitForTimeout(1700);
  await shot('preview');
  await page.waitForSelector('.play:enabled',{timeout:120000});
  assert.equal(await page.locator('.tee-pin').count(),3);
  await page.getByRole('button',{name:'Play',exact:true}).click();
  console.log('waiting for tee');
  await ready();
  await shot('tee');
  assert.equal(await page.evaluate(()=>window.sim.course.mapped),true);
  await page.evaluate(()=>window.launcher.send({type:'shot',motion:[0,2,16]}));
  await page.waitForFunction(()=>window.sim.shots===1);
  await ready();
  await shot('approach');
  for (let i=0;i<3;i++) {
    await ready();
    await page.selectOption('select[aria-label="Disc"]','putter');
    console.log(await page.evaluate(()=>{
      const {target,play,ball,yaw}=window.sim;
      play.place(target.x-1.4*Math.sin(yaw),target.y+ball.radius,target.z-1.4*Math.cos(yaw));
      window.launcher.send({type:'shot',motion:[0,0,7]});
      return {target,state:window.sim.state,shots:window.sim.shots};
    }));
    await page.waitForFunction(()=>window.sim.state==='won',null,{timeout:16000});
    if (i<2) await page.getByRole('button',{name:'Next hole'}).click();
  }
  await shot('scorecard');
  await page.getByRole('button',{name:'Courses',exact:true}).click();
  assert.equal(await page.locator('.setup').isVisible(),true);
  const {scores,posts}=await page.evaluate(()=>({scores:window.sim.scores,posts:window.launcher.posts}));
  assert.deepEqual(scores,[2,1,1]);
  assert.deepEqual(posts,Array(3).fill(['tracker:connect','tracker:pause']).flat());
  assert.equal(errors.length,0);
  console.log('Round passed',scores,posts);
} catch (e) {
  console.log(await page.evaluate(()=>({state:window.sim?.state,body:document.body.innerText.slice(-500),shot:window.sim?.shotReport})));
  await shot('error');
  throw e;
} finally {await session.close();}
