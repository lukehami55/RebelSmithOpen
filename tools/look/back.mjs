// Flies the drone away and back to the car by the player's own key: how long until the country round the car is there again.
// node tools/look/back.mjs --place naperville --km 1,3,8,20 --dists A=dir,B=dir --out FILE.json [--net 50/40|fast] [--cores 4] [--gpu radeon] [--hold s]
import {chromium} from 'playwright';
import {preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {exec,execFileSync} from 'node:child_process';
import {serve} from './survey-server.mjs';
import {PLACES} from './route-places.mjs';
import {confine,pretend} from './laptop.mjs';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const dists=arg('dists','A=work/dist-look').split(',').map(p=>{const [name,dir]=p.split('=');return {name,dir:resolve(dir)};});
const place=arg('place','naperville'),at=PLACES[place] ?? place.split(',').map(Number),kms=arg('km','1,3,8,20').split(',').map(Number),net=arg('net','50/40'),cores=Number(arg('cores','0'));
const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[arg('gpu','nvidia')]) && !a.software);
const [mbps,rtt]=net.includes('/')?net.split('/').map(Number):[0,0];
const survey=await serve({mbps,rtt,think:net==='fast'?0:1,work:arg('work','work/p4-stream')});

// In the page: out along +x at `speed`, hover, then wait for the key.
async function out({km,speed,hold}) {
  const r=window.rebel,raf=()=>new Promise(requestAnimationFrame),car=r.game.garage.active.state;
  r.game.setMode('fly');
  await new Promise(f=>setTimeout(f,600));
  const d=r.game.drone.state,x0=d.x,z0=d.z,far=km*1000,high=r.world.groundAt(d.x,d.z)?.y ?? 0;
  let gone=0,last=performance.now();
  while (gone<far) {
    await raf();
    const n=performance.now();
    gone=Math.min(far,gone+speed*Math.min(.1,(n-last)/1000));last=n;
    const x=x0+gone,z=z0,g=r.world.groundAt(x,z);
    Object.assign(d,{x,z,y:Math.max((g?.y ?? high)+80,d.y*.9+((g?.y ?? high)+80)*.1),vx:0,vz:0,vy:0});
  }
  const until=performance.now()+hold*1000;
  while (performance.now()<until) await raf();
  return {car:{x:car.x,y:car.y,z:car.z},tiles:r.world.tiles.size,shelf:r.world.shelf.size,heap:Math.round((performance.memory?.usedJSHeapSize ?? 0)/1e6),geometries:r.renderer.info.memory.geometries,textures:r.renderer.info.memory.textures,latency:+r.world.latency.toFixed(1)};
}
async function watch({limit}) {
  const r=window.rebel,{world,horizon}=r,raf=()=>new Promise(requestAnimationFrame),T=256;
  const began=performance.now(),at={},car=r.game.garage.active.state,y0=car.y,x=car.x,z=car.z,fade=[...document.querySelectorAll('div')].find(e=>/z-index: 9(;|$)/.test(e.style.cssText) && /opacity/.test(e.style.cssText));
  const gap=(tx,tz)=>Math.hypot(Math.max(tx*T-x,0,x-(tx+1)*T),Math.max(tz*T-z,0,z-(tz+1)*T)),set=[];
  for (let tz=Math.floor((z-world.radius)/T);tz<=Math.floor((z+world.radius)/T);tz++) for (let tx=Math.floor((x-world.radius)/T);tx<=Math.floor((x+world.radius)/T);tx++) if (gap(tx,tz)<=world.radius) set.push([`${tx},${tz}`,gap(tx,tz)]);
  const frames=[];
  let last=began,low=0,high=0,covered=null,arrived=null,missing=0;
  for (;;) {
    await raf();
    const n=performance.now(),t=Math.round(n-began);
    frames.push(Math.round(n-last));last=n;
    const there=(far)=>set.every(([k,g])=>g>far || world.tiles.get(k)?.shown);
    if (r.game.mode==='drive') {arrived??=t;low=Math.min(low,car.y-y0);high=Math.max(high,car.y-y0);}
    const dark=Number(fade?getComputedStyle(fade).opacity:0);
    // What the player is shown bare: frames after arrival, screen clear, with near tiles missing.
    if (arrived!==null && dark<.6) {at.clear??=t;if (!there(150)) missing++;}
    if (there(1)) at.under??=t;
    if (there(150)) at.near??=t;
    if (there(400)) at.mid??=t;
    if (there(world.radius)) at.all??=t;
    const patches=[...horizon.needed(x,z,2400)];
    if (patches.every(k=>horizon.patches.has(k))) at.far??=t;
    if (at.all!==undefined && at.far!==undefined && at.clear!==undefined || t>limit) break;
  }
  // Seen bare: frames with the screen clear and no finished ground within 150 m.
  return {...at,arrived,bareFrames:missing,low:+low.toFixed(2),high:+high.toFixed(2),worstFrame:Math.max(...frames.slice(1)),over50:frames.filter(f=>f>50).length,have:set.filter(([k])=>world.tiles.get(k)?.shown).length,of:set.length};
}
// Private memory of the game's own process and the graphics process, MB.
async function memory(system) {
  const {processInfo}=await system.send('SystemInfo.getProcessInfo'),out={};
  for (const type of ['renderer','GPU']) {
    const ids=processInfo.filter(p=>p.type===type).map(p=>p.id);
    out[type]=await new Promise(done=>exec(`powershell -NoProfile -Command "(Get-Process -Id ${ids.join(',')} -ErrorAction SilentlyContinue | Measure-Object PrivateMemorySize64 -Sum).Sum/1MB"`,(e,text)=>done(Math.round(Number(text) || 0))));
  }
  return out;
}
const all=[];
try {
  for (const dist of dists) {
    const server=await preview({logLevel:'error',build:{outDir:dist.dir},preview:{port:0,host:'127.0.0.1'}}),url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
    const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-precise-memory-info',...survey.args,...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
    try {
      const system=await browser.newBrowserCDPSession();
      await confine(system,cores);
      const context=await browser.newContext({viewport:{width:1600,height:900}}),page=await context.newPage();
      page.on('pageerror',e=>console.error(dist.name,String(e.stack).slice(0,300)));
      await pretend(page,cores);
      await page.goto(`${url}?at=${at.join(',')}&qa=1&quality=balanced`,{waitUntil:'domcontentloaded'});
      await confine(system,cores);
      await page.waitForFunction(()=>window.rebel?.state==='play',null,{timeout:400000,polling:200});
      await page.waitForTimeout(6000);
      for (const km of kms) {
        const away=await page.evaluate(out,{km,speed:km>3?150:58,hold:Number(arg('hold','8'))});
        away.memory=await memory(system);
        away.shelfMB=await page.evaluate(()=>{const w=window.rebel.world.shelf.weight;return w?{home:Math.round(w.home/1e6),passed:Math.round(w.passed/1e6)}:null;});
        await page.keyboard.press('Digit1');
        const back=await page.evaluate(watch,{limit:120000}),row={dist:dist.name,place,net,cores,km,away,back};
        all.push(row);
        console.log(JSON.stringify(row));
        if (arg('shot','')) await page.screenshot({path:`${resolve(arg('shot'))}-${dist.name}-${km}.png`});
        await page.waitForTimeout(5000);
      }
    } finally {await browser.close();await server.close();}
  }
} finally {
  if (arg('out','')) {await mkdir(dirname(resolve(arg('out'))),{recursive:true});await writeFile(resolve(arg('out')),JSON.stringify(all,null,1));}
  survey.close();
}
process.exit(0);
