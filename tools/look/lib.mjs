// Shared by the look tools: a browser on a chosen adapter, a disk cache in front of
// the survey services, and the game opened at a place.
import {chromium} from 'playwright';
import {build,preview} from 'vite';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {watch} from './watch.mjs';

export const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
export const flag=n=>process.argv.includes('--'+n);
const SOURCES=/nationalmap\.gov|arcgis\.com|overturemaps|openfreemap|elevation-tiles-prod|prd-tnm|usgs-lidar|entwine|panoramax|scinet\.usda|source\.coop/;

/** Answers survey requests from disk, filling it as they come. Keyed by address and byte range. */
export async function cache(context,dir=resolve('work/http-cache')) {
  await mkdir(dir,{recursive:true});
  let hits=0,misses=0;
  await context.route(url=>SOURCES.test(url.host),async route=>{
    const request=route.request();
    if (request.method()!=='GET') return route.continue();
    // A request still in flight when its browser closes is let go.
    let headers;
    try {headers=await request.allHeaders();} catch {return;}
    const key=createHash('sha1').update(request.url()+'|'+(headers.range ?? '')).digest('hex'),path=`${dir}/${key.slice(0,2)}/${key}`;
    try {
      const meta=JSON.parse(await readFile(path+'.json','utf8')),body=await readFile(path);
      hits++;
      return await route.fulfill({status:meta.status,headers:meta.headers,body});
    } catch {/* not held */}
    try {
      const response=await route.fetch({timeout:60000}),body=await response.body(),kept={...response.headers()};
      for (const k of ['content-encoding','content-length','transfer-encoding','connection']) delete kept[k];
      kept['access-control-allow-origin']='*';
      kept['access-control-expose-headers']='*';
      misses++;
      if (response.status()===200 || response.status()===206) {
        await mkdir(`${dir}/${key.slice(0,2)}`,{recursive:true});
        const temp=path+'.'+process.pid+Math.random().toString(36).slice(2);
        await writeFile(temp,body);await rename(temp,path).catch(()=>{});
        await writeFile(path+'.json',JSON.stringify({url:request.url(),range:headers.range,status:response.status(),headers:kept}));
      }
      await route.fulfill({status:response.status(),headers:kept,body});
    } catch {await route.abort().catch(()=>{});}
  });
  return {get hits() {return hits;},get misses() {return misses;}};
}

export async function launch({gpu=arg('gpu','nvidia'),dist=arg('dist','work/dist-look'),rebuild=!flag('nobuild'),url=arg('url',''),width=1600,height=900,cached=!flag('nocache'),video=arg('video','')}={}) {
  let server=null;
  if (!url) {
    const outDir=resolve(dist);
    // A folder holding `.frozen` is a fixed build to compare against: never rebuilt.
    if ((rebuild || !existsSync(outDir)) && !existsSync(outDir+'/.frozen')) await build({logLevel:'error',build:{outDir,emptyOutDir:true}});
    server=await preview({logLevel:'error',build:{outDir},preview:{port:0,host:'127.0.0.1'}});
    url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
  }
  const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
  const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[gpu]) && !a.software);
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
  const context=await browser.newContext({viewport:{width,height},...(video?{recordVideo:{dir:video,size:{width:1280,height:720}}}:{})});
  const watched=await watch(browser,context); // ends the tool when the game or the graphics are gone
  // --fps n: no more frames than that, on a machine somebody else is using.
  if (arg('fps',0)) await context.addInitScript(gap=>{
    const next=window.requestAnimationFrame.bind(window);let last=-1e9,list=[],asked=false,id=0;
    const run=now=>{if (now-last<gap-4) {next(run);return;}last=now;asked=false;const todo=list;list=[];for (const [,f] of todo) f(now);};
    window.requestAnimationFrame=f=>{list.push([++id,f]);if (!asked) {asked=true;next(run);}return id;};
    window.cancelAnimationFrame=n=>{list=list.filter(([k])=>k!==n);};
  },1000/Number(arg('fps')));
  const held=cached?await cache(context):null;
  return {browser,context,url,held,async close() {watched.stop();await browser.close();await server?.close();}};
}

/** Opens a place and waits until it plays. free:true detaches the camera. */
export async function openGame(session,at,{query='',settle=150,free=true}={}) {
  const page=await session.context.newPage(),logs=new Set();
  page.on('console',m=>{if (m.type()==='error' || m.type()==='warning' && !/X4122|X3595/.test(m.text())) logs.add(m.type()+': '+m.text().slice(0,400));});
  page.on('pageerror',e=>logs.add('pageerror: '+String(e.stack).slice(0,500)));
  await page.goto(`${session.url}?at=${at.join(',')}&qa=1${query?'&'+query:''}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.rebel,null,{timeout:60000});
  if (free) await page.evaluate(()=>window.rebel.begin());
  await page.waitForFunction(()=>window.rebel.settled(),null,{timeout:settle*1000,polling:400}).catch(()=>logs.add('not settled'));
  return {page,logs};
}
