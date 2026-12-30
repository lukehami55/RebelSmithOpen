// The pictures on the cards of Save the City's setup, rendered from the monster itself: node tools/look/monster-cards.mjs [--out public/assets/monster] [--only hard]
// They are kept in the repository: run it again when the monster's looks change.
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {arg} from './lib.mjs';

const out=resolve(arg('out','public/assets/monster')),server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false},optimizeDeps:{entries:['tools/look/monster-cards.html']}});
await server.listen();
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']}),page=await browser.newPage(),errors=[];
page.on('pageerror',e=>errors.push(String(e.stack).slice(0,600)));page.on('console',m=>{if (m.type()==='error') errors.push(m.text().slice(0,400));});
try {
  await mkdir(out,{recursive:true});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/look/monster-cards.html`);
  await page.waitForFunction(()=>window.cards,null,{timeout:60000});
  for (const name of await page.evaluate(()=>window.cards.names)) {
    if (arg('only',name)!==name) continue;
    const data=Buffer.from(await page.evaluate(n=>window.cards.take(n),name),'base64');
    await writeFile(`${out}/${name}.webp`,data);console.log(name,data.length);
  }
} catch (error) {console.error(error.message);process.exitCode=1;}
finally {for (const e of new Set(errors)) {console.error(e);process.exitCode=1;}await browser.close();await server.close();}
