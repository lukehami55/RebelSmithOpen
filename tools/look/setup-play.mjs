// From the setup into the game and back, as a player with a launcher does it: choose a ball, play, return, take another ball, play again.
//   node tools/look/setup-play.mjs [--mode exploration|destruction] [--balls golf,soccer] [--dist work/dist --nobuild] [--out work/setup-play]
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {arg,launch} from './lib.mjs';

const mode=arg('mode','exploration'),wreck=mode==='destruction',out=arg('out','work/setup-play'),[first,second]=arg('balls',wreck?'frisbee,soccer':'golf,football').split(',');
const PINS=[['start',41.7282,-88.19616],...(wreck?[]:[['target',41.72817,-88.19423]])],NAMES={golf:'Golf',frisbee:'Frisbee',football:'Football',soccer:'Soccer',beanbag:'Bean Bag'};
await mkdir(out,{recursive:true});
const session=await launch({width:1440,height:810}),page=await session.context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(String(e.stack).slice(0,500)));
page.on('console',m=>{if (m.type()==='error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errors.push(m.text().slice(0,300));});
const shoot=name=>page.screenshot({path:`${out}/${mode}-${name}.jpg`,quality:88}),game=()=>page.evaluate(()=>{const g=window.sim ?? window.sandbox;return g && {state:g.state,ball:g.ball?.id ?? g.disc?.id,pins:g.setup.pins};});
// The launcher outlives the page: what it was told is kept here.
const said=[];
await page.exposeFunction('tellLauncher',t=>{said.push(t);});
await page.addInitScript(()=>{
  const listeners=[];
  globalThis.rebelsmith={whole:true,balls:true};
  globalThis.send=data=>{for (const f of listeners) f({data});};
  globalThis.chrome??={};globalThis.chrome.webview={addEventListener:(type,f)=>{if (type==='message') listeners.push(f);},postMessage:t=>{globalThis.tellLauncher(t);}};
});
const ready=()=>page.waitForFunction(()=>(window.sim ?? window.sandbox)?.state==='ready',null,{timeout:200000,polling:200});
try {
  await page.goto(`${session.url.replace(/index\.html$/,'')}simulator.html?${wreck?'mode=destruction&':''}build=7&qa&quality=low&radius=170`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.first?.setup.map,null,{timeout:60000});
  assert.equal(await game(),undefined,'no game is fetched before there is a ball');
  await page.click(`[aria-label="${NAMES[first]}"]`);
  await page.evaluate(list=>{for (const p of list) window.first.setup.set(...p);},PINS);
  await page.waitForSelector('.play:enabled',{timeout:20000});
  await page.click('.play');
  await ready();
  assert.deepEqual({ball:(await game()).ball,address:page.url().includes('projectile')},{ball:first,address:false});
  await page.waitForTimeout(700);await shoot('1-'+first);
  assert.ok(said.indexOf(`rs:ball:${first}`)<said.indexOf('tracker:connect'),'the launcher knows the ball before it looks for shots');
  console.log('ok   played with',first,said.join(' '));

  // Back to the setup: everything is as it was left.
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/New location|Setup|Choose another place|New place|Change/}).first().click({timeout:8000});
  await page.waitForFunction(()=>(window.sim ?? window.sandbox).state==='setup',null,{timeout:20000});
  await page.waitForTimeout(900);await shoot('2-again');
  assert.ok(await page.locator('.play').isEnabled(),'the same choices still stand');
  assert.equal(await page.locator('[aria-label=Ball] [aria-checked=true]').getAttribute('aria-label'),NAMES[first]);

  // Another ball: the page opens again with it, and goes straight on to the same place.
  said.length=0;
  const loads=[];page.on('framenavigated',f=>{if (f===page.mainFrame()) loads.push(f.url());});
  await page.click(`[aria-label=Ball] [aria-label="${NAMES[second]}"]`);
  await page.click('.play');
  await page.waitForFunction(id=>{const g=window.sim ?? window.sandbox;return g && (g.ball?.id ?? g.disc?.id)===id;},second,{timeout:60000});
  assert.equal(await page.locator('.setup').isVisible(),false,'the setup does not show again in between');
  await page.waitForTimeout(250);await shoot('3-between');
  await ready();
  const now=await game();
  assert.equal(now.ball,second);
  assert.ok(PINS.every(([which,lat,lon])=>Math.abs(now.pins[which].lat-lat)<1e-5 && Math.abs(now.pins[which].lon-lon)<1e-5),'the same pins');
  assert.equal(new URL(page.url()).hash,'','the pins are not left in the address');
  assert.equal(new URL(page.url()).searchParams.get('build'),'7');
  await page.waitForTimeout(700);await shoot('4-'+second);
  assert.ok(said.includes(`rs:ball:${second}`) && said.at(-1)==='tracker:connect',said.join(' '));
  console.log('ok   and with',second,said.join(' '),loads.join(' '));
  assert.deepEqual(errors,[]);
  console.log('PASS',mode);
} catch (error) {
  console.error('BAD ',mode,error.message.slice(0,900),errors.slice(0,4),JSON.stringify(await game().catch(()=>null)),said.join(' '));
  await shoot('error').catch(()=>{});process.exitCode=1;
} finally {await session.close();}
