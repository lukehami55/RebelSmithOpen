// node bench/game-shoot.mjs script.mjs  - runs a play-test script in headless Chrome on the AMD adapter.
// The script exports default async ({page,open,shot,hold,state,log}).
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createServer} from 'vite';

const script=(await import(pathToFileURL(resolve(process.argv[2])).href)).default;
const out=process.env.OUT ?? 'work/shots/game';
await mkdir(out,{recursive:true});
const server=await createServer({server:{port:0,host:'127.0.0.1',hmr:false,watch:null,fs:{strict:false}},logLevel:'error',cacheDir:resolve(tmpdir(),'rebelsmith-game-vite'),optimizeDeps:{entries:['bench/game.html'],include:['three','three/addons/loaders/GLTFLoader.js','three/addons/loaders/KTX2Loader.js','three/addons/libs/meshopt_decoder.module.js','three/addons/utils/BufferGeometryUtils.js','three/addons/objects/Sky.js']}});
await server.listen();
const base=`http://127.0.0.1:${server.httpServer.address().port}/bench/game.html`;
const args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--autoplay-policy=no-user-gesture-required'];
try {
  const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
  const adapter=adapters.find(a=>a.vendor===(process.env.GPU==='nvidia'?0x10de:0x1002) && !a.software);
  if (adapter) args.push(`--use-adapter-luid=${adapter.argument}`);
} catch (e) {console.log('adapter',e.message);}
const browser=await chromium.launch({channel:'chrome',headless:true,args});
const [width,height]=(process.env.SIZE ?? '1600x900').split('x').map(Number);
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
const seen=new Set();
page.on('console',m=>{
  const t=m.text();
  if ((['error','warning'].includes(m.type()) || t.startsWith('#')) && !seen.has(t)) {seen.add(t);console.log(m.type(),t.slice(0,900));}
});
page.on('pageerror',e=>console.log('pageerror',e.message,e.stack));
page.on('requestfailed',r=>console.log('failed',r.url()));
try {
  await script({page,base,
    open:async query=>{await page.goto(base+query);await page.waitForFunction(()=>window.bench?.ready,null,{timeout:90000});},
    shot:name=>page.screenshot({path:`${out}/${name}.png`}),
    hold:async(keys,ms)=>{for (const k of keys) await page.keyboard.down(k);await page.waitForTimeout(ms);for (const k of keys) await page.keyboard.up(k);},
    state:()=>page.evaluate(()=>window.bench.state()),
    log:console.log});
} catch (e) {console.log('FAILED',e.stack);}
await browser.close();
await server.close();
process.exit(0);
