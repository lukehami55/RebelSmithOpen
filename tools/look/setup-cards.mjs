// The pictures on the cards of the setups, rendered from what the games draw: node tools/look/setup-cards.mjs [--out public/assets/setup] [--only ball-golf,holes-3]
// They are kept in the repository: run it again when those looks change.
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {arg} from './lib.mjs';

const out=resolve(arg('out','public/assets/setup')),server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false},optimizeDeps:{entries:['tools/look/setup-cards.html']}});
await server.listen();
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']}),page=await browser.newPage(),errors=[];
page.on('pageerror',e=>errors.push(String(e.stack).slice(0,600)));page.on('console',m=>{if (m.type()==='error') errors.push(m.text().slice(0,400));});
try {
  await mkdir(out,{recursive:true});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/look/setup-cards.html`);
  await page.waitForFunction(()=>window.cards,null,{timeout:60000});
  for (const name of await page.evaluate(()=>window.cards.names)) {
    if (!arg('only',name).split(',').includes(name)) continue;
    const data=Buffer.from(await page.evaluate(n=>window.cards.take(n),name),'base64');
    await writeFile(`${out}/${name}.webp`,data);console.log(name,data.length);
  }
} catch (error) {console.error(error.message);process.exitCode=1;}
finally {for (const e of new Set(errors)) {console.error(e);process.exitCode=1;}await browser.close();await server.close();}
