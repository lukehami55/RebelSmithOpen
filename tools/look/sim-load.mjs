// Compare Play to first control on a fixed build. Use the same survey cache,
// quality and pins for both runs. Example: --dist work/release/dist --nobuild
import assert from 'node:assert/strict';
import {arg,launch} from './lib.mjs';
import {TIERS} from '../../src/settings.js';

const quality=arg('quality','low'),modes=arg('modes','chase,golf,destruction').split(',');
const start=arg('at','44.9778,-93.265').split(',').map(Number);
const session=await launch();
try {
  for (const mode of modes) {
    const page=await session.context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const hits=session.held?.hits,misses=session.held?.misses;
    const destination=mode==='chase'?arg('to','44.973,-93.255'):arg('target','44.9768,-93.263');
    const sport=['golf','frisbee','football','soccer'].includes(mode);
    const choice=sport?'projectile':'mode';
    await page.goto(session.url.replace(/index\.html$/,'')+`simulator.html?qa&click&quality=${quality}&${choice}=${mode}${mode==='destruction'?'&projectile=frisbee':''}`,{timeout:180000});
    await page.waitForFunction(()=>(window.chase || window.sim || window.sandbox)?.setup.map,null,{timeout:120000});
    if (sport) assert.equal(await page.evaluate(()=>window.sim.ball.id),mode);
    await page.evaluate(({mode,start,end})=>{
      const {setup}=window.chase || window.sim || window.sandbox;
      setup.map.fly({lat:start[0],lon:start[1]},15);
      setup.set('start',...start);
      if (mode!=='destruction') setup.set('target',...end);
    },{mode,start,end:destination.split(',').map(Number)});
    await page.waitForSelector('.play:enabled,.setup [role=status].bad',{timeout:60000});
    assert.ok(await page.locator('.play').isEnabled(),await page.locator('.setup [role=status]').textContent());
    const timings=await page.evaluate(()=>new Promise((resolve,reject)=>{
      const sim=window.chase || window.sim || window.sandbox;
      const began=performance.now(),times={};
      document.querySelector('.play').click();
      function sample() {
        const ms=Math.round(performance.now()-began),world=sim.stage?.world;
        if (sim.state==='setup' || ms>600000) return reject(new Error('Failed to start '+document.title));
        if (world?.origin) {
          times.stage??=ms;
          if (world.tiles.size) times.firstTile??=ms;
          if (!times.near && [...world.needed(0,0)].every(key=>world.tiles.has(key))) times.near=ms;
          if (!times.route && world.reserved && [...world.reserved.keys()].every(key=>world.tiles.has(key))) times.route=ms;
        }
        if (sim.state==='arrival' || sim.state==='arriving') times.fade??=ms;
        if (sim.state==='playing' || sim.state==='ready') {
          resolve({...times,playable:ms,radius:world.radius,tiles:world.tiles.size});
        } else requestAnimationFrame(sample);
      }
      sample();
    }));
    assert.equal(timings.radius,TIERS[quality].radius);
    if (mode==='chase') assert.ok(timings.route<=timings.fade);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({mode,quality,...timings,hits:session.held?.hits-hits,misses:session.held?.misses-misses}));
    await page.close();
  }
} finally {await session.close();}
