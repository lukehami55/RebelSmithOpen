// Drives bench/recreation.html in headless Chrome with a disk cache for national sources.
// node bench/recreation-shoot.mjs script.mjs   script exports default async ({page,open,shot,log,out})
import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createServer} from 'vite';

const script=(await import(pathToFileURL(resolve(process.argv[2])).href)).default;
const out=process.env.OUT ?? 'work/shots/recreation';
const cache=process.env.CACHE ?? resolve('work/recreation-cache');
await mkdir(out,{recursive:true});
await mkdir(cache,{recursive:true});
const server=await createServer({server:{port:0,host:'127.0.0.1',hmr:false,watch:null},logLevel:'error',cacheDir:'node_modules/.vite-recreation',
  optimizeDeps:{entries:['bench/recreation.html'],include:['three','three/addons/loaders/HDRLoader.js','three/addons/utils/BufferGeometryUtils.js','clipper-lib','earcut','geotiff','lerc','pmtiles','proj4']}});
await server.listen();
const base=`http://127.0.0.1:${server.httpServer.address().port}/bench/recreation.html`;
const args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11'];
try {
  const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
  const adapter=adapters.find(a=>a.vendor===(process.env.GPU==='radeon'?0x1002:0x10de) && !a.software);
  if (adapter) args.push(`--use-adapter-luid=${adapter.argument}`);
} catch (e) {console.log('adapter',e.message);}
const browser=await chromium.launch({channel:'chrome',headless:true,args});
const [width,height]=(process.env.SIZE ?? '1600x900').split('x').map(Number);
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
// National sources change rarely: answer repeats from disk.
await page.route(url=>!/127\.0\.0\.1/.test(url.host),async route=>{
  const request=route.request();
  if (request.method()!=='GET') return route.continue();
  const key=createHash('sha1').update(request.url()+'|'+(request.headers().range ?? '')).digest('hex'),file=`${cache}/${key}`;
  try {
    if (existsSync(file+'.json')) {
      const meta=JSON.parse(await readFile(file+'.json','utf8'));
      return await route.fulfill({status:meta.status,headers:meta.headers,body:await readFile(file)});
    }
    const response=await route.fetch({timeout:90000}),body=await response.body(),headers=response.headers();
    delete headers['content-encoding'];delete headers['content-length'];
    headers['access-control-allow-origin']='*';headers['access-control-expose-headers']='*';
    if ([200,206].includes(response.status()) && body.length) {
      await writeFile(file,body);
      await writeFile(file+'.json',JSON.stringify({status:response.status(),headers,url:request.url()}));
    }
    await route.fulfill({status:response.status(),headers,body});
  } catch (e) {await route.abort().catch(()=>{});}
});
const seen=new Set();
page.on('console',m=>{
  const t=m.text();
  if ((['error','warning'].includes(m.type()) || t.startsWith('#')) && !seen.has(t) && !/ReadPixels|GPU stall/.test(t)) {seen.add(t);console.log(m.type(),t.slice(0,1400));}
});
page.on('pageerror',e=>console.log('pageerror',e.message,e.stack));
const png=async(name,data)=>writeFile(`${out}/${name}`,Buffer.from(data.split(',')[1],'base64'));
try {
  await script({page,base,out,log:console.log,png,
    open:async query=>{await page.goto(base+query);await page.waitForFunction(()=>window.bench?.ready || window.bench?.failed,null,{timeout:240000});
      const f=await page.evaluate(()=>window.bench.failed);if (f) throw new Error(f);},
    shot:name=>page.screenshot({path:`${out}/${name}.png`,timeout:60000})});
} catch (e) {console.log('FAILED',e.stack);}
await browser.close();
await server.close();
process.exit(0);
