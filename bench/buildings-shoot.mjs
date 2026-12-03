// Pictures of the buildings bench at a place, without the rest of the game.
//   node bench/buildings-shoot.mjs --at lat,lon | --site name  --views "x,z,h>tx,tz,th[@fov]; ..." --out DIR [--r 1] [--night 1] [--name n]
// h and th are metres over the ground. A view may also be "stand:<kind>:<index>:<d>:<h>" or "orbit:<kind>:<index>:<d>:<h>:<angle>".
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {arg,cache} from '../tools/look/lib.mjs';

const sites=JSON.parse(await readFile(new URL('../tools/look/verify-sites.json',import.meta.url))).sites;
const out=resolve(arg('out','work/buildings/shots'));
await mkdir(out,{recursive:true});
const root=resolve(arg('root','.'));
const server=await createServer({root,logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null},cacheDir:resolve('work/buildings/vite'),optimizeDeps:{entries:['bench/buildings.html']}});
await server.listen();
const base=`http://127.0.0.1:${server.httpServer.address().port}/bench/buildings.html`;
const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'})),adapter=adapters.find(a=>a.vendor===0x10de && !a.software);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
const context=await browser.newContext({viewport:{width:1280,height:720}});
await cache(context);
for (const job of arg('site',arg('at','')).split(';')) {
  const [name,views]=job.split('=');
  const at=sites[name]?.at ?? name.split(',').map(Number),page=await context.newPage();
  page.on('pageerror',e=>console.log('pageerror',String(e.stack).slice(0,600)));
  page.on('console',m=>{if (m.type()==='error') console.log('console',m.text().slice(0,300));});
  await page.goto(`${base}?at=${at.join(',')}&r=${arg('r','1')}&night=${arg('night','0')}${arg('query','')}`,{waitUntil:'domcontentloaded'});
  if (!await page.waitForFunction(()=>window.bench?.ready,null,{timeout:150000,polling:400}).catch(()=>null)) {console.log(name,'not ready');await page.close();continue;}
  const list=(views ?? arg('views','40,30,16>0,0,2')).split('|'),tag=sites[name]?name:arg('name','spot');
  for (const [i,v] of list.entries()) {
    await page.evaluate(v=>{
      const b=window.bench;
      if (/^(stand|orbit):/.test(v)) {
        const [mode,kind,index,d,h,a]=v.split(':'),p=b.find(kind,Number(index));
        if (!p) return;
        if (mode==='stand') b.stand(p,{d:Number(d || 14),h:Number(h || 1.7),s:Number(a || 0)});else b.orbit(p,{d:Number(d || 30),h:Number(h || 12),a:Number(a || 0)});
        return;
      }
      const [from,rest]=v.split('>'),[to,fov]=rest.split('@'),[x,z,h]=from.split(',').map(Number),[X,Z,H]=to.split(',').map(Number);
      b.look({eye:[x,b.heightAt(x,z)+h,z],target:[X,b.heightAt(X,Z)+H,Z],fov:Number(fov || 55)});
    },v);
    await page.waitForTimeout(500);
    await page.evaluate(()=>{for (let k=0;k<3;k++) window.bench.frame();});
    await writeFile(`${out}/${tag}${arg('suffix','')}-${i}.png`,await page.screenshot());
  }
  const stats=await page.evaluate(()=>({errors:[...new Set(window.bench.stats.errors)].slice(0,6),near:window.bench.stats.near,all:window.bench.stats.all,marks:window.bench.marks,timing:Object.fromEntries(Object.entries(window.bench.stats.timing).map(([k,v])=>[k,+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1)]))}));
  console.log(tag,JSON.stringify(stats));
  if (process.argv.includes('--roofs')) for (const line of await page.evaluate(()=>{
    const hex=c=>c?'#'+c.map(v=>Math.round(255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)).toString(16).padStart(2,'0')).join(''):'none';
    return window.bench.plans.filter(p=>p.f.area>90).slice(0,70).map(p=>`${p.kind} ${Math.round(p.center[0])},${Math.round(p.center[1])} seen ${hex(p.seen)} roof ${hex(p.design || !p.finish.roof?p.style.roof:p.finish.roof.colour)} code ${p.style.roofCode} wall ${hex(p.style.wall)} tint ${p.tint?hex(p.tint.colour)+' '+p.tint.share.toFixed(2):''}`);
  })) console.log(line);
  await page.close();
}
await browser.close();await server.close();
process.exit(0);
