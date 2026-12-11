// K1 timing for the timing rig: settled time with the road kit off and on, N alternating runs per place, in native and
// laptop mode. "off" is the game as it is (no query); "on" adds ?roadkit=tiled. One unmeasured warm visit per place and
// mode first; the order alternates every round (off,on / on,off) so neither side always runs second.
//
//   node tools/kit/mactime.mjs [--places seattle,denver,cary,katy,iowa] [--runs 9] [--modes native,laptop]
//        [--cores 4] [--throttle 2] [--shim path/to/worker-shim.js] [--nobuild] [--cache work/http-cache]
//        [--channel chrome] [--look islands,wear]
//
// Laptop mode: the page is told it has `cores` processors, its main thread runs `throttle` times slower (CDP), and, given
// --shim, every module worker imports that file first. CDP cannot throttle dedicated workers, so the rig's calibrated
// worker-stretch shim is what makes the tile workers laptop-slow; without --shim only the main thread is slowed (say so
// when reporting). Always report both modes.
//
// Output: work/k1/mactime/<stamp>.json (every run) and .md (medians, quartiles, on/off change, kit ms per tile).
// Needs: npm install (playwright, vite) and a Chrome; data requests are kept in --cache (warm it with one pass first).
import {chromium} from 'playwright';
import {build,preview} from 'vite';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {cacheRoutes} from './cache-route.mjs';
import {TOUR} from './places.mjs';

const arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];};
const places=arg('--places','seattle,denver,cary,katy,iowa').split(','),runs=+arg('--runs',9);
const modes=arg('--modes','native,laptop').split(','),cores=+arg('--cores',4),throttle=+arg('--throttle',2);
const shimPath=arg('--shim',null),look=arg('--look','');
const out=resolve('work/k1/mactime'),outDir=resolve('work/dist-k1-time');
await mkdir(out,{recursive:true});
if (!process.argv.includes('--nobuild')) await build({logLevel:'error',build:{outDir,emptyOutDir:true}});
const server=await preview({logLevel:'error',build:{outDir},preview:{port:0,host:'127.0.0.1'}});
const url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
const gpu=process.platform==='win32'?['--use-angle=d3d11']:[];
const browser=await chromium.launch({channel:arg('--channel','chrome'),headless:true,args:['--enable-gpu','--ignore-gpu-blocklist',...gpu]});
const shim=shimPath?await readFile(resolve(shimPath),'utf8'):null;
const base=look?{roadlook:look}:{};
const V={off:{...base},on:{...base,roadkit:'tiled'}};

async function contextFor(mode) {
  const context=await browser.newContext({viewport:{width:1280,height:800}});
  await cacheRoutes(context,resolve(arg('--cache','work/http-cache')));
  if (mode==='laptop') {
    await context.addInitScript(n=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>n});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});},cores);
    if (shim) {
      // every module worker starts by importing the shim, then the real script (static imports run in order)
      await context.route(u=>u.pathname==='/__k1shim.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:'globalThis.__k1shimLoaded=true;'+String.fromCharCode(10)+shim}));
      await context.route(u=>/\/assets\/[^/]*worker[^/]*\.js$/.test(u.pathname) && !u.searchParams.has('k1real'),r=>{
        const real=new URL(r.request().url());real.searchParams.set('k1real','1');
        return r.fulfill({status:200,contentType:'text/javascript',body:`import '/__k1shim.js';\nimport ${JSON.stringify(real.pathname+real.search)};\n`});
      });
    }
  }
  return context;
}

async function visit(context,mode,lat,lon,extra) {
  const page=await context.newPage();
  if (mode==='laptop' && throttle>1) {const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:throttle});}
  const t0=Date.now();
  await page.goto(`${url}?${new URLSearchParams({at:`${lat},${lon}`,qa:'1',hour:'14',...extra})}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.rebel,null,{timeout:180000});
  await page.evaluate(()=>window.rebel.begin());
  let ok=true;
  await page.waitForFunction(()=>window.rebel.settled(),null,{timeout:420000,polling:250}).catch(()=>{ok=false;});
  const s=(Date.now()-t0)/1000;
  let kit=null;
  if (extra.roadkit) {
    const ms=[];
    for (const w of page.workers()) {const g=await w.evaluate(()=>JSON.stringify(globalThis.__kitMs ?? [])).catch(()=>null);if (g) ms.push(...JSON.parse(g));}
    kit={tiles:ms.length,mean:ms.length?Math.round(ms.reduce((a,b)=>a+b.plan+b.area,0)/ms.length):0,sum:ms.reduce((a,b)=>a+b.plan+b.area,0)};
  }
  // with a shim: how many workers really ran it (a shim that never loaded would leave laptop mode at full worker speed)
  let shimmed=null;
  if (mode==='laptop' && shim) {shimmed=0;for (const w of page.workers()) if (await w.evaluate(()=>!!globalThis.__k1shimLoaded).catch(()=>false)) shimmed++;}
  await page.close();
  return {s,ok,kit,shimmed};
}

const q=(a,p)=>{const b=a.slice().sort((x,y)=>x-y);if (!b.length) return NaN;const i=(b.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return b[lo]+(b[hi]-b[lo])*(i-lo);};
const rows=[],stamp=new Date().toISOString().replace(/[:.]/g,'-');
for (const mode of modes) {
  const context=await contextFor(mode);
  for (const name of places) {
    const [lat,lon]=TOUR[name];
    await visit(context,mode,lat,lon,V.off);   // warm (not measured)
    const R={off:[],on:[]},K=[],bad=[],S=[];
    for (let r=0;r<runs;r++) for (const v of r%2?['on','off']:['off','on']) {
      const x=await visit(context,mode,lat,lon,V[v]);
      R[v].push(+x.s.toFixed(2));if (x.kit) K.push(x.kit);if (!x.ok) bad.push(`${v}#${r}`);if (x.shimmed!=null) S.push(x.shimmed);
    }
    const row={mode,name,off:R.off,on:R.on,medOff:q(R.off,.5),medOn:q(R.on,.5),iqrOff:[q(R.off,.25),q(R.off,.75)],iqrOn:[q(R.on,.25),q(R.on,.75)],
      change:+(100*(q(R.on,.5)/q(R.off,.5)-1)).toFixed(1),kitMeanMs:q(K.map(k=>k.mean),.5),kitTiles:q(K.map(k=>k.tiles),.5),notSettled:bad,workersShimmed:S.length?Math.min(...S):null};
    rows.push(row);console.log(JSON.stringify(row));
    await writeFile(`${out}/${stamp}.json`,JSON.stringify({runs,cores,throttle,shim:shimPath,look,rows},null,1));
  }
  await context.close();
}
const f=v=>v.toFixed(1);
const md=[`# K1 kit timing (${stamp})`,'',`${runs} alternating runs per side; laptop = ${cores} cores, main thread x${throttle}${shimPath?`, worker shim ${shimPath}`:', NO worker shim (workers at full speed)'}.`,'',
  '| mode | place | off median s (IQR) | on median s (IQR) | on vs off | kit ms/tile | kit tiles | not settled | workers shimmed (min) |','|---|---|---|---|---|---|---|---|---|',
  ...rows.map(r=>`| ${r.mode} | ${r.name} | ${f(r.medOff)} (${f(r.iqrOff[0])}-${f(r.iqrOff[1])}) | ${f(r.medOn)} (${f(r.iqrOn[0])}-${f(r.iqrOn[1])}) | ${r.change>0?'+':''}${r.change} % | ${r.kitMeanMs} | ${r.kitTiles} | ${r.notSettled.join(' ') || '-'} | ${r.workersShimmed ?? '-'} |`)];
await writeFile(`${out}/${stamp}.md`,md.join('\n')+'\n');
console.log(md.join('\n'));
await browser.close();await server.close();
