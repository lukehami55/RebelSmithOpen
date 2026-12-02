// Captures the local reference game (read only) at the shared geographic poses.
// node tools/look/shoot-reference.mjs --game <dir> --out <dir> [--gpu radeon|nvidia]
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {mkdirSync,readFileSync} from 'node:fs';
import {resolve,extname} from 'node:path';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const game=resolve(arg('game')),out=resolve(arg('out','work/reference'));
mkdirSync(out,{recursive:true});
const sites=JSON.parse(readFileSync(new URL('./sites.json',import.meta.url)));
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.geojson':'application/geo+json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.webm':'video/webm','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=createServer(async (req,res)=>{
  try {
    const path=decodeURIComponent(new URL(req.url,'http://x').pathname);
    const body=await readFile(resolve(game,'.'+(path==='/'?'/index.html':path)));
    res.writeHead(200,{'Content-Type':types[extname(path).toLowerCase()] ?? (path==='/'?'text/html':'application/octet-stream')});
    res.end(body);
  } catch {res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
process.env.BASE_URL=`http://127.0.0.1:${server.address().port}/`;
process.env.ADAPTER=arg('gpu','radeon');
const qa=createRequire(import.meta.url)(resolve(game,'tools/qa/lib/qa-env.cjs'));
const browser=await qa.launch({heapMB:8000});
try {
  const page=await (await browser.newContext({viewport:{width:1600,height:900}})).newPage();
  const log={};
  qa.watchPage(page,log);
  await qa.hookMain(page);
  console.log('load',JSON.stringify(await qa.startDevArea(page,sites.area,{quality:arg('quality','balanced')})));
  await qa.installLook(page);
  for (const [name,pose] of Object.entries(sites.poses)) {
    const only=arg('poses','');
    if (only && !only.split(',').includes(name)) continue;
    const state=await page.evaluate(async ({pose,base})=>{
      const {toWorld}=await import(base+'js/geo.js');
      const a=toWorld(pose.from[1],pose.from[0]),b=toWorld(pose.to[1],pose.to[0]);
      return __look({x:a.x,z:a.z,h:pose.h,mode:pose.h>15?'drone':'walk'},{x:b.x,z:b.z,h:pose.th},40);
    },{pose,base:process.env.BASE_URL});
    await page.screenshot({path:resolve(out,name+'.png')});
    console.log(name,JSON.stringify(state));
  }
  console.log('errors',log.pageErrors?.length,log.failedRequests?.slice(0,4));
} finally {await browser.close();server.close();}
