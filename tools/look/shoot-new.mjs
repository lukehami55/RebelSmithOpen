// Captures the new game.
//   --sites            the shared comparison poses (tools/look/sites.json)
//   --places a,b       generic poses at varied places (tools/look/places.mjs)
// node tools/look/shoot-new.mjs --out DIR [--sites] [--places ...] [--gpu radeon|nvidia] [--poses ...] [--query a=b]
import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {build,preview} from 'vite';
import {places} from './places.mjs';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];},flag=n=>process.argv.includes('--'+n);
const out=resolve(arg('out','work/new'));
await mkdir(out,{recursive:true});
const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[arg('gpu','nvidia')]) && !a.software);
let server,url=arg('url','');
if (!url) {
  const outDir=resolve(arg('dist','work/dist-look'));
  if (!flag('nobuild') && !existsSync(outDir+'/.frozen')) await build({logLevel:'error',build:{outDir,emptyOutDir:true}});
  server=await preview({logLevel:'error',build:{outDir},preview:{port:0,host:'127.0.0.1'}});
  url=`http://127.0.0.1:${server.httpServer.address().port}/`;
}
const page0=arg('page',url.includes('127.0.0.1')?'index.html':'');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
const generic={drone:[90,150,95,-28,-22],roof:[30,70,28,-20,-13],high:[0,420,240,0,-24]};
const jobs=[];
if (flag('sites')) {
  const sites=JSON.parse(await readFile(new URL('./sites.json',import.meta.url)));
  jobs.push({name:'site',at:sites.center,poses:Object.entries(sites.poses)});
}
for (const name of (arg('places','') || '').split(',').filter(Boolean)) jobs.push({name,at:places[name]?.at ?? name.split('_').map(Number),generic:true});
for (const job of jobs) {
  const page=await browser.newPage({viewport:{width:Number(arg('width','1600')),height:Number(arg('height','900'))}});
  const logs=new Set();
  page.on('console',m=>{if (['error','warning'].includes(m.type())) logs.add(m.type()+': '+m.text().slice(0,900));});
  page.on('pageerror',e=>logs.add('pageerror: '+String(e.stack).slice(0,700)));
  try {
    await page.goto(`${url}${page0}?at=${job.at.join(',')}&qa=1${arg('query','')?'&'+arg('query',''):''}`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.rebel,null,{timeout:60000});
    await page.evaluate(()=>window.rebel.begin?.());
    await page.waitForFunction(()=>window.rebel.settled(),null,{timeout:Number(arg('settle','120'))*1000,polling:500}).catch(()=>logs.add('not settled'));
    if (job.poses) for (const [name,p] of job.poses) {
      const only=arg('poses','');
      if (only && !only.split(',').includes(name)) continue;
      await page.evaluate(p=>window.rebel.look(p.from,p.to,p.h,p.th),p);
      await page.waitForTimeout(Number(arg('wait','1500')));
      await page.screenshot({path:resolve(out,`${name}.png`)});
    }
    if (job.generic) {
      const poses=await page.evaluate(()=>window.rebel.poses?.() ?? {});
      for (const [name,p] of Object.entries({...generic,...poses})) {
        const only=arg('poses','');
        if (only && !only.split(',').includes(name)) continue;
        await page.evaluate(p=>window.rebel.go(...p),p);
        await page.waitForTimeout(Number(arg('wait','1500')));
        await page.screenshot({path:resolve(out,`${job.name}-${name}.png`)});
      }
    }
    // --spots play.,sport.hoop: the nearest few clusters of matching kit pieces.
    for (const prefix of (arg('spots','') || '').split(',').filter(Boolean)) {
      const spots=await page.evaluate(({prefix,max})=>{
        const at=[],H=window.rebel.home ?? {x:0,z:0};
        for (const list of window.rebel.instancer.tiles.values()) for (const p of list) if (p.kind.startsWith(prefix)) for (let k=0;k<p.count;k++) at.push([p.data[k*12]-H.x,p.data[k*12+2]-H.z]);
        at.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
        const out=[];
        for (const [x,z] of at) {
          const near=out.find(o=>Math.hypot(o.x-x,o.z-z)<26);
          if (near) near.n++;
          else if (out.length<40) out.push({x,z,n:1});
        }
        return out.sort((a,b)=>b.n-a.n).slice(0,max);
      },{prefix,max:Number(arg('max','3'))});
      console.log(prefix,JSON.stringify(spots));
      for (const [i,s] of spots.entries()) {
        await page.evaluate(([x,z,h])=>window.rebel.go(x+h*1.1,z+h*1.5,h,-36,-26),[s.x,s.z,Number(arg('height','11'))]);
        await page.waitForTimeout(Number(arg('wait','1500')));
        await page.screenshot({path:resolve(out,`${job.name}-${prefix.replace(/\W/g,'_')}${i}.png`)});
      }
    }
    const stats=await page.evaluate(()=>window.rebel.stats());
    await writeFile(resolve(out,`${job.name}.json`),JSON.stringify({logs:[...logs],stats},null,1));
    console.log(job.name,JSON.stringify(stats).slice(0,900));
  } catch (error) {console.log(job.name,'FAILED',error.message.slice(0,400));}
  for (const l of [...logs].slice(0,6)) console.log('  ',l.slice(0,500));
  await page.close();
}
await browser.close();
await server?.close();
process.exit(0);
