// roads-y3: matched driver and drone captures of the owner's road places, A/B by URL flag.
//   node tools/y3/shoot.mjs --out work/y3/shots/<tag> [--look islands,wear] [--places basslake,nwblvd,zachary] [--quality balanced]
// Poses are in the registered-aerial window frame of roads-t (x east, z south from the window's NW corner, metres), so the
// screenshots line up with the reference photos in roads-t/work/truth/reg/<place>/.
// Survey requests are answered from other worktrees' http caches (read only), then from our own (work/http-cache).
import {chromium} from 'playwright';
import {build,preview} from 'vite';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const RS=process.env.REBELSMITH_ROOT ?? resolve('..');   // the folder that holds the worktrees
export const PLACES={
  // the owner-spot places are kept off the timing branch
  phx:{at:[33.5093,-112.0652],size:220,name:'Central Ave & Camelback Rd, Phoenix',poses:{
    driver:{from:[133,205],to:[133,120],h:1.6,th:1.2},
    drone:{from:[128,215],to:[128,115],h:90,th:0}}},
};
// The game frame's linear map (roads-t common.py, src/data/frame.js).
function geo([lat0,lon0],size,x,z) {
  const p=(Math.floor(lat0)+.5)*Math.PI/180,mlat=111132.92-559.82*Math.cos(2*p)+1.175*Math.cos(4*p),mlon=111412.84*Math.cos(p)-93.5*Math.cos(3*p);
  return [lat0-(z-size/2)/mlat,lon0+(x-size/2)/mlon];
}
const SOURCES=/nationalmap\.gov|arcgis\.com|overturemaps|openfreemap|elevation-tiles-prod|prd-tnm|usgs-lidar|entwine|panoramax|scinet\.usda|source\.coop/;
const SHARED=['pass4','roads-a','RebelSmithOpen','roads-x7','roads-l','roads-p','rel6','merge'].map(d=>`${RS}/${d}/work/http-cache`);
async function cache(context,own=resolve('work/http-cache')) {
  const stats={hits:0,misses:0};
  await context.route(url=>SOURCES.test(url.host),async route=>{
    const request=route.request();
    if (request.method()!=='GET') return route.continue();
    let headers;
    try {headers=await request.allHeaders();} catch {return;}
    const key=createHash('sha1').update(request.url()+'|'+(headers.range ?? '')).digest('hex');
    for (const dir of [own,...SHARED]) {
      const path=`${dir}/${key.slice(0,2)}/${key}`;
      try {
        const meta=JSON.parse(await readFile(path+'.json','utf8')),body=await readFile(path);
        stats.hits++;
        return await route.fulfill({status:meta.status,headers:meta.headers,body});
      } catch {/* not held there */}
    }
    try {
      const response=await route.fetch({timeout:60000}),body=await response.body(),kept={...response.headers()};
      for (const k of ['content-encoding','content-length','transfer-encoding','connection']) delete kept[k];
      kept['access-control-allow-origin']='*';kept['access-control-expose-headers']='*';
      stats.misses++;
      if (response.status()===200 || response.status()===206) {
        const path=`${own}/${key.slice(0,2)}/${key}`;
        await mkdir(`${own}/${key.slice(0,2)}`,{recursive:true});
        const temp=path+'.'+process.pid+Math.random().toString(36).slice(2);
        await writeFile(temp,body);await rename(temp,path).catch(()=>{});
        await writeFile(path+'.json',JSON.stringify({url:request.url(),range:headers.range,status:response.status(),headers:kept}));
      }
      await route.fulfill({status:response.status(),headers:kept,body});
    } catch {await route.abort().catch(()=>{});}
  });
  return stats;
}

export async function session({width=1280,height=800}={}) {
  const outDir=resolve(arg('dist','work/dist-y3'));
  if (!process.argv.includes('--nobuild')) await build({logLevel:'error',build:{outDir,emptyOutDir:true}});
  const server=await preview({logLevel:'error',build:{outDir},preview:{port:0,host:'127.0.0.1'}});
  const url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
  const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
  const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[arg('gpu','nvidia')]) && !a.software);
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-unsafe-swiftshader=false',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
  const context=await browser.newContext({viewport:{width,height}});
  const stats=await cache(context);
  return {url,context,stats,async close() {await browser.close();await server.close();}};
}

export async function open(s,place,{look='',quality='balanced',hour=14,settle=240}={}) {
  const P=PLACES[place],page=await s.context.newPage(),logs=[];
  page.on('pageerror',e=>logs.push('pageerror: '+String(e.message).slice(0,300)));
  page.on('console',m=>{if (m.type()==='error') logs.push(m.text().slice(0,300));});
  const q=new URLSearchParams({at:P.at.join(','),qa:'1',hour:String(hour),quality,...(look?{roadlook:look}:{})});
  await page.goto(`${s.url}?${q}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.rebel,null,{timeout:120000}).catch(e=>{console.log(logs.join(' | '));throw e;});
  await page.evaluate(()=>window.rebel.begin());
  await page.waitForFunction(()=>window.rebel.settled(),null,{timeout:settle*1000,polling:500}).catch(()=>logs.push('not settled'));
  return {page,logs,P};
}
export async function pose(page,P,p) {
  const from=geo(P.at,P.size,...p.from),to=geo(P.at,P.size,...p.to);
  await page.evaluate(([f,t,h,th])=>{window.rebel.look(f,t,h,th);window.freezeTime=1;},[from,to,p.h,p.th]);
}
// Waits until no tile is building near the camera (stats settle), then a fixed extra time.
export async function still(page,ms=2500) {
  let last='',same=0;
  for (let i=0;i<60 && same<3;i++) {
    await page.waitForTimeout(500);
    const s=await page.evaluate(()=>JSON.stringify({t:window.rebel.world.stats()?.tiles,q:window.rebel.world.stats()?.queued}));
    same=s===last?same+1:0;last=s;
  }
  await page.waitForTimeout(ms);
}

if (import.meta.url===`file:///${process.argv[1].replace(/\\/g,'/')}`) {
  const out=resolve(arg('out','work/y3/shots/base'));
  await mkdir(out,{recursive:true});
  const s=await session();
  try {
    for (const place of arg('places','basslake,nwblvd,zachary').split(',')) {
      const t0=Date.now(),{page,logs,P}=await open(s,place,{look:arg('look',''),quality:arg('quality','balanced')});
      for (const [name,p] of Object.entries(P.poses)) {
        await pose(page,P,p);
        await still(page,Number(arg('wait','2500')));
        await page.screenshot({path:`${out}/${place}-${name}.png`});
      }
      console.log(place,((Date.now()-t0)/1000).toFixed(0)+'s',JSON.stringify(s.stats),logs.slice(0,6).join(' | '));
      await page.close();
    }
  } finally {await s.close();}
}
