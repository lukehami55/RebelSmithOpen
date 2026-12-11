// K1 round 4: open the game with ?roadkit=tiled at a place and save the road kit's block inputs (runtime.js kitInputs),
// as the worker saw them, to work/k1/blocks/<place>/<bx>,<bz>.json, for the node harness (tools/kit/tiled.mjs).
//   node tools/kit/dump-inputs.mjs <name> <lat>,<lon> [--nobuild]
import {chromium} from 'playwright';
import {build,preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const [name,at]=process.argv.slice(2);
const outDir=resolve('work/dist-k1');
if (!process.argv.includes('--nobuild')) await build({logLevel:'error',build:{outDir,emptyOutDir:true}});
const server=await preview({logLevel:'error',build:{outDir},preview:{port:0,host:'127.0.0.1'}});
const url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const context=await browser.newContext({viewport:{width:1280,height:800}});
const {cacheRoutes}=await import('./cache-route.mjs');
const stats=await cacheRoutes(context);
const page=await context.newPage(),logs=[];
page.on('pageerror',e=>logs.push('pageerror: '+String(e.message).slice(0,300)));
page.on('console',m=>{if (m.type()==='error' || /roadkit/i.test(m.text())) logs.push(m.text().slice(0,300));});
await page.goto(`${url}?${new URLSearchParams({at,qa:'1',hour:'14',roadkit:'tiled'})}`,{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.rebel,null,{timeout:120000});
await page.evaluate(()=>window.rebel.begin());
await page.waitForFunction(()=>window.rebel.settled(),null,{timeout:300000,polling:1000}).catch(()=>logs.push('not settled'));
const dir=resolve(`work/k1/blocks/${name}`);await mkdir(dir,{recursive:true});
let n=0;
for (const w of page.workers()) {
  const got=await w.evaluate(()=>globalThis.__kitIn ? JSON.stringify(globalThis.__kitIn) : null).catch(()=>null);
  if (!got) continue;
  for (const [key,I] of Object.entries(JSON.parse(got))) {await writeFile(`${dir}/${I.bx},${I.bz}.json`,JSON.stringify(I));n++;}
}
console.log(name,'blocks saved',n,JSON.stringify(stats),logs.slice(0,8).join(' | '));
await browser.close();await server.close();
