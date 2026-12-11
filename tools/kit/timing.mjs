// K1 round 5 opening cost: settled time with the kit off and on, N interleaved runs per place, medians.
// "off" is the game with Y3's ?roadlook=islands,wear (the kit's island path uses it), "on" adds ?roadkit=tiled.
// One unmeasured warm visit first; the order alternates every round (off,on / on,off) so neither side always runs second.
//   node tools/kit/timing.mjs <name>[,<name>...] [--runs 3] [--nobuild] [--plain]
import {chromium} from 'playwright';
import {build,preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {cacheRoutes} from './cache-route.mjs';
import {TOUR} from './places.mjs';
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const names=process.argv[2].split(','),runs=+arg('--runs',3),out=resolve('work/k1/timing');await mkdir(out,{recursive:true});
const outDir=resolve('work/dist-k1');
if (!process.argv.includes('--nobuild')) await build({logLevel:'error',build:{outDir,emptyOutDir:true}});
const server=await preview({logLevel:'error',build:{outDir},preview:{port:0,host:'127.0.0.1'}});
const url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const context=await browser.newContext({viewport:{width:1280,height:800}});
await cacheRoutes(context);
const V={off:process.argv.includes('--plain')?{}:{roadlook:'islands,wear'},on:{roadkit:'tiled',roadlook:'islands,wear'}};
const visit=async(lat,lon,extra)=>{
  const t0=Date.now(),page=await context.newPage();
  await page.goto(`${url}?${new URLSearchParams({at:`${lat},${lon}`,qa:'1',hour:'14',...extra})}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.rebel,null,{timeout:120000});
  await page.evaluate(()=>window.rebel.begin());
  let ok=true;await page.waitForFunction(()=>window.rebel.settled(),null,{timeout:240000,polling:250}).catch(()=>{ok=false;});
  const s=(Date.now()-t0)/1000;
  let kit=null;
  if (extra.roadkit) {const ms=[];for (const w of page.workers()) {const g=await w.evaluate(()=>JSON.stringify(globalThis.__kitMs ?? [])).catch(()=>null);if (g) ms.push(...JSON.parse(g));}
    kit={tiles:ms.length,mean:ms.length?Math.round(ms.reduce((a,b)=>a+b.plan+b.area,0)/ms.length):0,sum:ms.reduce((a,b)=>a+b.plan+b.area,0)};}
  await page.close();
  return {s,ok,kit};
};
const med=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length%2?b[b.length>>1]:(b[b.length/2-1]+b[b.length/2])/2;};
const rows=[];
for (const name of names) {
  const [lat,lon]=TOUR[name];
  await visit(lat,lon,V.off);   // warm
  const R={off:[],on:[]},K=[];
  for (let r=0;r<runs;r++) for (const v of r%2?['on','off']:['off','on']) {const x=await visit(lat,lon,V[v]);R[v].push(x.s);if (x.kit) K.push(x.kit);if (!x.ok) console.log(name,v,'not settled');}
  const row={name,off:R.off,on:R.on,medOff:med(R.off),medOn:med(R.on),delta:+(100*(med(R.on)/med(R.off)-1)).toFixed(1),kitMeanMs:med(K.map(k=>k.mean)),kitTiles:med(K.map(k=>k.tiles)),kitSumMs:med(K.map(k=>k.sum))};
  rows.push(row);console.log(JSON.stringify(row));
}
await writeFile(`${out}/timing-${Date.now()}.json`,JSON.stringify(rows,null,1));
await browser.close();await server.close();
