// K1 round 4 coverage tour (no tuning): for each place, a drone view of the game today and with ?roadkit=tiled, a NAIP
// chip (USGS ImageServer, public domain) of the same ground, the worker's block timings and the block inputs (for the
// "no piece fit" list: tools/kit/nofit.mjs).
//   node tools/kit/tour.mjs <name>[,<name>...] [--nobuild]
import {chromium} from 'playwright';
import {build,preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {cacheRoutes} from './cache-route.mjs';
import {TOUR} from './places.mjs';
const names=process.argv[2].split(','),out=resolve('work/k1/tour');await mkdir(out,{recursive:true});
const outDir=resolve('work/dist-k1');
if (!process.argv.includes('--nobuild')) await build({logLevel:'error',build:{outDir,emptyOutDir:true}});
const server=await preview({logLevel:'error',build:{outDir},preview:{port:0,host:'127.0.0.1'}});
const url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const context=await browser.newContext({viewport:{width:1280,height:800}});
const stats=await cacheRoutes(context);
const cam=(()=>{const i=process.argv.indexOf('--cam');return i<0?[110,95]:process.argv[i+1].split(',').map(Number);})();
const mlat=111132,mlon=lat=>111320*Math.cos(lat*Math.PI/180);
for (const name of names) {
  const [lat,lon,label]=TOUR[name];
  // NAIP chip, 320 m square centred on the place
  const h=160,bb=[lon-h/mlon(lat),lat-h/mlat,lon+h/mlon(lat),lat+h/mlat];
  const naip=`https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?bbox=${bb.join(',')}&bboxSR=4326&imageSR=4326&size=900,900&format=jpg&f=image`;
  // the NAIP Plus service times out at some places; the plain NAIP service serves the same public-domain survey
  for (const u of [naip,naip.replace('USGSNAIPPlus','USGSNAIPImagery')]) try {const r=await fetch(u,{signal:AbortSignal.timeout(60000)});if (r.ok && /image/.test(r.headers.get('content-type') ?? '')) {await writeFile(`${out}/${name}-naip.jpg`,Buffer.from(await r.arrayBuffer()));break;}} catch {}
  const variants=[['before',{}],['kit',{roadkit:'tiled',roadlook:'islands,wear'}]];if (process.argv.includes('--kitfirst')) variants.reverse();
  // --warm: one unmeasured visit first, so neither measured visit pays for the cold network cache
  if (process.argv.includes('--warm')) variants.unshift(['warm',{}]);
  for (const [variant,extra] of variants) {
    const t0=Date.now(),page=await context.newPage(),logs=[];
    page.on('pageerror',e=>logs.push('pageerror: '+String(e.message).slice(0,200)));
    await page.goto(`${url}?${new URLSearchParams({at:`${lat},${lon}`,qa:'1',hour:'14',...extra})}`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.rebel,null,{timeout:120000});
    await page.evaluate(()=>window.rebel.begin());
    await page.waitForFunction(()=>window.rebel.settled(),null,{timeout:240000,polling:1000}).catch(()=>logs.push('not settled'));
    const settled=((Date.now()-t0)/1000).toFixed(1);
    const from=[lat-cam[0]/mlat,lon],to=[lat,lon];
    await page.evaluate(([f,t,h])=>{window.rebel.look(f,t,h,0);window.freezeTime=1;},[from,to,cam[1]]);
    let last='',same=0;for (let i=0;i<60 && same<3;i++) {await page.waitForTimeout(500);const s=await page.evaluate(()=>JSON.stringify(window.rebel.world.stats()?.tiles));same=s===last?same+1:0;last=s;}
    await page.waitForTimeout(2500);
    if (variant!=='warm') await page.screenshot({path:`${out}/${name}-drone-${variant}.png`});
    if (variant==='kit') {
      const ms=[],inputs={},ln={},lc={},mi={};
      for (const w of page.workers()) {
        const g=await w.evaluate(()=>JSON.stringify({ms:globalThis.__kitMs ?? [],in:globalThis.__kitIn ?? {},ln:globalThis.__kitLanes ?? null,lc:globalThis.__kitLanesCls ?? null,mi:globalThis.__kitMiss ?? null})).catch(()=>null);
        if (g) {const o=JSON.parse(g);ms.push(...o.ms);Object.assign(inputs,o.in);if (o.ln) for (const k in o.ln) ln[k]=(ln[k]??0)+o.ln[k];if (o.mi) for (const k in o.mi) mi[k]=(mi[k]??0)+o.mi[k];if (o.lc) for (const k in o.lc) {const c=(lc[k]??=[0,0]);c[0]+=o.lc[k][0];c[1]+=o.lc[k][1];}}
      }
      await mkdir(`${out}/${name}-blocks`,{recursive:true});
      for (const I of Object.values(inputs)) await writeFile(`${out}/${name}-blocks/${I.bx},${I.bz}.json`,JSON.stringify(I));
      await writeFile(`${out}/${name}-timing.json`,JSON.stringify(ms));
      const tot=ms.reduce((a,b)=>a+b.plan+b.area,0);
      console.log(name,'kit lanes',JSON.stringify(ln),'by class (lanes, on kit)',JSON.stringify(lc),'misses',JSON.stringify(mi),'| kit blocks solved',ms.length,'(all workers), mean',ms.length?(tot/ms.length).toFixed(0):0,'ms, max',Math.max(0,...ms.map(b=>b.plan+b.area)),'ms');
    }
    console.log(name,variant,'settled',settled+'s','total',((Date.now()-t0)/1000).toFixed(0)+'s',logs.slice(0,4).join(' | '));
    await page.close();
  }
}
console.log(JSON.stringify(stats));
await browser.close();await server.close();
