// Shared: BUSY turn, static server, browser, http cache.
import {chromium} from 'playwright';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,rename,stat} from 'node:fs/promises';
import {existsSync,writeFileSync,rmSync,statSync,readFileSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {homedir} from 'node:os';
const B=(process.env.QA_HOME||homedir()+'/qa'),BUSY=B+'/BUSY';
export const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
export const flag=n=>process.argv.includes('--'+n);
const wait=ms=>new Promise(f=>setTimeout(f,ms));
export async function turn() {
  for (;;) {
    try {writeFileSync(BUSY,`x3-restyle ${process.pid} ${new Date().toISOString()}\n`,{flag:'wx'});break;}
    catch {
      const age=(Date.now()-statSync(BUSY).mtimeMs)/60000;
      const own=/^x3-restyle (\d+)/.exec(readFileSync(BUSY,'utf8'));
      let dead=false;if (own) try {process.kill(+own[1],0);} catch {dead=true;}
      if (dead) {rmSync(BUSY,{force:true});continue;}
      console.log('waiting for BUSY',age.toFixed(1),'min');await wait(10000);
    }
  }
  const free=()=>{try {if (readFileSync(BUSY,'utf8').startsWith('x3-restyle '+process.pid)) rmSync(BUSY);} catch {}};
  process.on('exit',free);process.on('SIGTERM',()=>process.exit(1));process.on('SIGINT',()=>process.exit(1));
  // At most 15 minutes each.
  setTimeout(()=>{console.log('15 minutes: leaving');process.exit(2);},14.5*60000).unref();
}
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.ktx2':'image/ktx2','.woff2':'font/woff2','.glb':'model/gltf-binary'};
export async function serve(dir) {
  const root=resolve(dir),server=http.createServer(async(q,r)=>{
    let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if (p.endsWith('/')) p+='index.html';
    const file=resolve(root,'.'+p);
    if (!file.startsWith(root)) {r.writeHead(403).end();return;}
    try {
      const b=await readFile(file),h={'content-type':TYPES[extname(file)] ?? 'application/octet-stream','accept-ranges':'bytes'},m=/bytes=(\d+)-(\d*)/.exec(q.headers.range ?? '');
      if (m) {const a=+m[1],e=m[2]?Math.min(+m[2],b.length-1):b.length-1;r.writeHead(206,{...h,'content-range':`bytes ${a}-${e}/${b.length}`}).end(b.subarray(a,e+1));}
      else r.writeHead(200,h).end(b);
    } catch {r.writeHead(404).end();}
  });
  await new Promise(f=>server.listen(0,'127.0.0.1',f));
  return {url:`http://127.0.0.1:${server.address().port}`,close:()=>server.close()};
}
const SOURCES=/nationalmap\.gov|arcgis\.com|overturemaps|openfreemap|elevation-tiles-prod|prd-tnm|usgs-lidar|entwine|panoramax|scinet\.usda|source\.coop/;
export async function cache(context,dir=resolve(B,'x3-restyle/http-cache')) {
  await context.route(url=>SOURCES.test(url.host),async route=>{
    const request=route.request();
    if (request.method()!=='GET') return route.continue();
    let headers;try {headers=await request.allHeaders();} catch {return;}
    const key=createHash('sha1').update(request.url()+'|'+(headers.range ?? '')).digest('hex'),path=`${dir}/${key.slice(0,2)}/${key}`;
    try {const meta=JSON.parse(await readFile(path+'.json','utf8'));return await route.fulfill({status:meta.status,headers:meta.headers,body:await readFile(path)});} catch {}
    try {
      const response=await route.fetch({timeout:60000}),body=await response.body(),kept={...response.headers()};
      for (const k of ['content-encoding','content-length','transfer-encoding','connection']) delete kept[k];
      kept['access-control-allow-origin']='*';kept['access-control-expose-headers']='*';
      if (response.status()===200 || response.status()===206) {
        await mkdir(`${dir}/${key.slice(0,2)}`,{recursive:true});
        const temp=path+'.'+process.pid+Math.random().toString(36).slice(2);
        await writeFile(temp,body);await rename(temp,path).catch(()=>{});
        await writeFile(path+'.json',JSON.stringify({status:response.status(),headers:kept}));
      }
      await route.fulfill({status:response.status(),headers:kept,body});
    } catch {await route.abort().catch(()=>{});}
  });
}
export const browser=()=>chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=metal','--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
