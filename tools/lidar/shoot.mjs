// Capture the LiDAR bench. node tools/lidar/shoot.mjs --out DIR [--places "naperville;37.76,-122.43"] [--neighbour] [--chm] [--url BENCH]
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createServer} from 'vite';

const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i<0?fallback:process.argv[i+1];};
const places={naperville:'41.7508,-88.1535',chandler:'33.3062,-111.8413',boston:'42.33,-71.07',tampa:'28.06,-82.52',
  boulder:'40.015,-105.2797',nowhere:'30.0,-70.0'};
const out=resolve(arg('out','work/lidar'));
await mkdir(out,{recursive:true});
const given=arg('url','');
const server=given?null:await createServer({server:{port:0,host:'127.0.0.1'},logLevel:'error',cacheDir:resolve('work/vite-lidar')});
await server?.listen();
const url=given || `http://127.0.0.1:${server.httpServer.address().port}/bench/lidar.html`;
const browser=await chromium.launch({channel:'chrome',headless:true});
for (const name of arg('places',Object.keys(places).join(';')).split(';')) {
  const page=await browser.newPage({viewport:{width:2054,height:1140},deviceScaleFactor:1}),logs=[];
  page.on('console',m=>{if (['error','warning'].includes(m.type())) logs.push(m.text());});
  page.on('pageerror',e=>logs.push(e.stack));
  // Vite discovers the decoder on the first load and may reload the page once: give it a warm-up visit.
  await page.goto(`${url}?at=${places[name] ?? name}${process.argv.includes('--neighbour')?'&neighbour=1':''}${process.argv.includes('--chm')?'&chm=1':''}`);
  await page.waitForFunction(()=>window.lidarBench,null,{timeout:120000}).catch(e=>logs.push(e.message));
  await page.waitForTimeout(300);
  await page.screenshot({path:resolve(out,`${name}${process.argv.includes('--chm')?'-chm':''}.png`)});
  const bench=await page.evaluate(()=>window.lidarBench);
  await writeFile(resolve(out,`${name}.json`),JSON.stringify({bench,logs},null,1));
  const {summary,neighbour,error}=bench ?? {};
  console.log(name,JSON.stringify({error,...summary}),neighbour?'NEIGHBOUR '+JSON.stringify(neighbour):'',logs.slice(0,3).join(' | '));
  await page.close();
}
await browser.close();
await server?.close();
