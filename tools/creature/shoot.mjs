// Pictures of the creature in the viewer: node tools/creature/shoot.mjs <out dir> <what,what> [--hour 15] [--size 900]
//   what: views, close, walk, walkfront, turn, roar, swipe, stomp, tail, breath, shield, stagger, topple, topple:<degrees>, rise, hits
import {mkdir,writeFile,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {arg} from '../look/lib.mjs';
import {resolve} from 'node:path';

const [out,what='views']=process.argv.slice(2),hour=arg('hour','15'),W=+arg('width','640'),H=+arg('height','480'),ENV=process.env.CREATURE_ENV ?? 'C:/Users/lmh20/creature-venv';
await mkdir(out,{recursive:true});
const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1'},cacheDir:ENV+'/vite-cache',optimizeDeps:{entries:['tools/creature/viewer.html']}});
await server.listen();
const url=server.resolvedUrls.local[0];
const adapter=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'})).find(a=>a.vendor===0x10de && !a.software);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
const page=await browser.newPage({viewport:{width:W,height:H}});
page.on('console',m=>{if (['error','warning'].includes(m.type()) && !/X4122|X3595|GPU stall/.test(m.text())) console.log(m.type(),m.text().slice(0,600));});
page.on('pageerror',e=>console.log('pageerror',String(e.stack).slice(0,900)));
const open=async(extra='')=>{await page.goto(`${url}tools/creature/viewer.html?still&hour=${hour}${extra}`);await page.waitForFunction(()=>window.viewer?.ready,null,{timeout:120000});};
const frames=[];
async function shot(name) {const path=`${out}/_${name}.png`;await page.screenshot({path});frames.push(path);return path;}
const py=(...a)=>execFileSync(ENV+'/v/Scripts/python.exe',[resolve('tools/creature/sheet.py'),...a.map(String)],{stdio:'inherit'});
async function sheet(name,columns) {py(`${out}/${name}.jpg`,columns,...frames);for (const f of frames.splice(0)) await rm(f);}
const look=(eye,to,fov,part)=>page.evaluate(([e,t,f,part])=>{const p=part && viewer.bone(part),c=p ?? viewer.creature.at;viewer.look([e[0]+c.x,e[1]+c.y,e[2]+c.z],[t[0]+c.x,t[1]+c.y,t[2]+c.z],f);viewer.draw();},[eye,to,fov,part]);
const run=(s,v=0,w=0)=>page.evaluate(([s,v,w])=>viewer.run(s,v,w),[s,v,w]);
const VIEWS={front:[[0,14,150],[0,28,0],28],side:[[150,20,-14],[0,27,-14],30],back:[[-45,42,-140],[0,28,-10],30],quarter:[[85,10,95],[0,28,-6],32],low:[[-20,2,62],[0,34,2],55],high:[[60,90,70],[0,28,-8],36]};
const CLOSE={head:[[22,0,26],[0,-.5,1.5],30,'head'],headside:[[38,1,2],[0,-.5,1],28,'head'],headfront:[[2,-4,36],[0,0,0],26,'head'],hand:[[24,4,16],[0,-3,2],30,'handL'],palm:[[-6,0,26],[0,-3,2],30,'handL'],foot:[[28,9,34],[8,4,1],26],back:[[34,62,-52],[0,42,-6],30],chest:[[14,36,52],[2,39,4],28],tail:[[42,26,-58],[0,12,-26],34]};
const ACT={roar:[4.8],swipe:[3.6,{side:'L'}],swipeR:[3.6,{side:'R'},'swipe'],stomp:[3.6,{side:'L'}],tail:[4.2,{side:'L'}],breath:[5.6,{seconds:2.4}],inhale:[9.6,{inhale:6,seconds:1.8},'breath'],reel:[9],shield:[3.4,{seconds:1.4}],stagger:[3,{side:'L',strength:1}]};
const EVERY={inhale:.35,reel:.3};
async function film(name,seconds,every,cams,before) {
  // each camera one sheet; frames `every` seconds apart
  const n=Math.ceil(seconds/every),lists=cams.map(()=>[]);
  for (let i=0;i<n;i++) {
    for (const [k,[e,t,f]] of cams.entries()) {await look(e,t,f);const p=`${out}/_${name}${k}_${String(i).padStart(3,'0')}.png`;await page.screenshot({path:p});lists[k].push(p);}
    await before(i,every);
  }
  for (const [k,l] of lists.entries()) {py(`${out}/${name}${cams.length>1?'-'+'abc'[k]:''}.jpg`,Math.min(8,Math.ceil(Math.sqrt(n*1.6))),...l);for (const f of l) await rm(f);}
}
for (const w of what.split(',')) {
  const [name,extra]=w.split(':');
  await open(name==='topple' && arg('slope','')?'&slope='+arg('slope'):arg('rough','')?'&rough='+arg('rough'):arg('query',''));
  if (name==='views' || name==='close') {
    await run(2.4);
    for (const [k,v] of Object.entries(name==='views'?VIEWS:CLOSE)) {await look(...v);await shot(k);if (arg('full','')) await page.screenshot({path:`${out}/${k}.png`});}
    await sheet(name,name==='views'?3:4);
  } else if (name==='view') {await run(2.4);if (arg('eval','')) console.log(await page.evaluate(arg('eval','')));await look(...(VIEWS[extra] ?? CLOSE[extra]));await page.screenshot({path:`${out}/${extra}.png`});}
  else if (name==='walk' || name==='walkfront') {
    await run(6,+arg('speed','6.5'));
    await film(name,+arg('seconds','4'),.15,[name==='walk'?[[120,16,-8],[0,26,-8],36]:[[0,14,125],[0,28,0],30]],(i,h)=>run(h,+arg('speed','6.5')));
  } else if (name==='turn') {await run(1);await film(name,6,.25,[[[70,30,95],[0,26,-4],36]],(i,h)=>run(h,0,.3));}
  else if (name==='topple') {
    await run(.6);await page.evaluate(a=>viewer.creature.act('topple',{yaw:a*Math.PI/180}),+(extra ?? 0));
    await film(name+(extra ?? ''),5,.2,[[[95,26,75],[0,16,12],48]],(i,h)=>run(h));
  } else if (name==='rise') {
    await page.evaluate(a=>viewer.creature.act('topple',{yaw:a*Math.PI/180}),+(extra ?? 30));await run(5);await page.evaluate(()=>viewer.creature.act('rise'));
    await film(name,7.4,.25,[[[95,26,75],[0,18,10],48]],(i,h)=>run(h));
  } else {
    const [s,o,real]=ACT[name] ?? [3];
    await run(.6);console.log(name,await page.evaluate(([n,o])=>viewer.creature.act(n,o),[real ?? name,o ?? {}]));
    await film(name,s,EVERY[name] ?? .15,arg('front','')?[[[-30,20,108],[0,28,0],34]]:[[[78,16,92],[0,28,-4],38]],(i,h)=>run(h));
    console.log('steps',await page.evaluate(()=>viewer.steps.slice(-4).map(e=>e.side+' '+e.t.toFixed(2)+' '+e.force.toFixed(2)).join(', ')),'strikes',await page.evaluate(()=>viewer.strikes.length));
  }
}
await browser.close();await server.close();
process.exit(0);
