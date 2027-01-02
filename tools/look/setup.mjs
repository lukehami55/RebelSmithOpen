// The setups themselves, in a real page: node tools/look/setup.mjs [--url http://...] [--only trek,wreck] [--high 810,1080,2160] [--shots folder]
// Choosing, what Play needs, the pictures, the launcher's messages. With --shots a picture of each at each height.
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {arg} from './lib.mjs';
import {PROJECTILES} from '../../src/sim/projectiles.js';

const HERE={start:[40.74844,-73.98566],target:[40.7496,-73.9876],from:[40.7484,-73.9857]};
const GAMES={
  trek:{query:'',title:'Target Trek',pins:[HERE.start,HERE.target],ball:'golf'},
  wreck:{query:'mode=destruction',title:'Grow & Wreck',pins:[HERE.start],ball:'frisbee'},
  getaway:{query:'mode=chase',title:'Getaway',pins:[HERE.start,[40.7561,-73.9903]],way:true},
  city:{query:'mode=monster',title:'Save the City',pins:[[41.8789,-87.6359]],way:true},
  fire:{query:'mode=fire',title:'Fire Brigade',pins:[[39.9612,-82.9988]]},
  disc:{query:'mode=disc-golf',title:'Disc Golf USA',pins:[]},
};
const only=arg('only',Object.keys(GAMES).join()).split(','),highs=arg('high','810').split(',').map(Number),shots=arg('shots','');
const server=arg('url','')?null:await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false}});
await server?.listen();
const root=arg('url','') || `http://127.0.0.1:${server.httpServer.address().port}/`;
if (shots) await mkdir(shots,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--mute-audio']});
let bad=0;
/** The launcher as the page sees it. */
const launcher=()=>{
  globalThis.said=[];
  globalThis.rebelsmith={whole:true,balls:true};
  globalThis.chrome??={};globalThis.chrome.webview={addEventListener() {},postMessage:t=>globalThis.said.push(t)};
};
async function look(name,high) {
  const g=GAMES[name],page=await browser.newPage({viewport:{width:Math.round(high*16/9),height:high}}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if (m.type()==='error' && !/stac\.overturemaps/.test(m.location().url)) /* asked too often, the catalogue refuses: then the built-in release serves */ errors.push(m.text().slice(0,300));});
  await page.addInitScript(launcher);
  try {
    await page.goto(`${root}simulator.html?qa&quality=low${g.query?'&'+g.query:''}`);
    const api=()=>(window.first ?? window.sim ?? window.sandbox ?? window.chase ?? window.monster ?? window.fire)?.setup;
    await page.waitForFunction(`(${api})()?.map`,null,{timeout:60000});
    assert.equal(await page.locator('.rs-panel h1').textContent(),g.title);
    assert.equal(await page.locator('.play').isDisabled(),true,'Play waits for the choices');
    if (shots) {await page.waitForTimeout(1500);await page.screenshot({path:`${shots}/${name}-${high}-new.png`});}
    if (g.ball) {
      assert.equal(await page.locator('[aria-label=Ball] [aria-checked=true]').count(),0,'no ball is chosen for the player');
      assert.equal(await page.locator('[aria-label=Ball] .rs-card').count(),Object.keys(PROJECTILES).length);
    }
    for (const [i,p] of g.pins.entries()) await page.evaluate(`{const s=(${api})();s.set('${i?'target':'start'}',${p[0]},${p[1]});}`);
    if (g.pins.length) await page.evaluate(`(${api})().map.fly({lat:${(g.pins[0][0]+(g.pins[1]?.[0] ?? g.pins[0][0]))/2},lon:${(g.pins[0][1]+(g.pins[1]?.[1] ?? g.pins[0][1]))/2}},${name==='city'?15:name==='wreck' || name==='fire'?16.4:15.2},true)`);
    if (g.ball) {
      assert.equal(await page.locator('.play').isDisabled(),true,'pins alone are not enough');
      const box=await page.locator('.play').boundingBox();
      await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
      assert.equal(await page.locator('[aria-label=Ball].ask').count(),1,'the row that lacks a choice lights up');
      await page.click(`[aria-label=Ball] [aria-label="${{golf:'Golf',frisbee:'Frisbee'}[g.ball]}"]`);
      assert.ok((await page.evaluate(()=>window.said)).includes(`rs:ball:${g.ball}`));
    }
    if (name==='disc') {await page.fill('#place','Wabun');await page.waitForSelector('.suggest li');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');}
    await page.waitForSelector('.play:enabled',{timeout:45000}).catch(async()=>{throw new Error('no Play: '+await page.locator('.setup .status').textContent());});
    if (shots) {await page.mouse.move(5,5);await page.waitForTimeout(3200);await page.screenshot({path:`${shots}/${name}-${high}.png`});}
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.rs-panel img')].filter(i=>!i.naturalWidth).map(i=>i.src)),[],'every picture is there');
    // Nothing runs out of its place.
    const loose=await page.evaluate(()=>[...document.querySelectorAll('.rs-panel h1,.rs-panel h2,.rs-in b')].filter(n=>n.scrollWidth>n.clientWidth+1 && getComputedStyle(n).position!=='absolute' || n.matches('.rs-in b') && n.scrollWidth>n.clientWidth+1).map(n=>n.textContent));
    assert.deepEqual(loose,[],'no word is cut off');
    await page.waitForFunction(()=>/OpenStreetMap/.test(document.querySelector('.maplibregl-ctrl-attrib')?.textContent),null,{timeout:10000}).catch(()=>{}); // it comes with the map's first tiles
    const credit=await page.locator('.maplibregl-ctrl-attrib').textContent();
    assert.match(credit,/OpenStreetMap/);
    assert.deepEqual(errors,[]);
    console.log('ok  ',name,high,credit.trim());
  } catch (error) {bad++;console.error('BAD ',name,high,error.message.slice(0,500),errors.slice(0,4));}
  finally {await page.close();}
}
/** A place chosen while the map is still on its way: it is not lost, and the course that bears the name is found. */
async function early(name) {
  const g=GAMES[name],page=await browser.newPage({viewport:{width:1280,height:720}});
  await page.addInitScript(launcher);
  let free;const held=new Promise(done=>{free=done;});
  await page.route(/setup-map/,async route=>{await held;await route.continue().catch(()=>{});});
  try {
    await page.goto(`${root}simulator.html?qa&quality=low${g.query?'&'+g.query:''}`);
    const api=()=>(window.first ?? window.sim ?? window.sandbox ?? window.chase ?? window.monster ?? window.fire)?.setup;
    await page.waitForSelector('#place');
    await page.fill('#place',name==='disc'?'Wabun':'41.7508, -88.1535');
    if (name==='disc') await page.locator('.suggest li').first().click();else await page.locator('#place').press('Enter');
    await page.waitForTimeout(700);
    assert.equal(await page.evaluate(`Boolean((${api})()?.map)`),false,'the map is not there yet');
    free();
    if (name==='disc') await page.waitForSelector('.play:enabled',{timeout:20000}).catch(()=>{throw new Error('no Play');});
    else await page.waitForFunction(`(()=>{const c=(${api})()?.map?.centre();return c && Math.hypot(c.lat-41.7508,c.lon+88.1535)<.05;})()`,null,{timeout:20000}).catch(()=>{throw new Error('the map never went there');});
    console.log('ok  ',name,'chosen before the map came');
  } catch (error) {bad++;console.error('BAD ',name,'chosen before the map came:',error.message.split('\n')[0]);}
  finally {free();await page.close();}
}
for (const name of only) await early(name);
for (const high of highs) for (const name of only) await look(name,high);
await browser.close();await server?.close();
process.exitCode=bad?1:0;
