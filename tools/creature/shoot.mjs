// Pictures of the creature in the viewer: node tools/creature/shoot.mjs <out dir> <what,what> [--hour 15] [--size 900]
//   what: views, close, near, walk, walkfront, turn, roar, swipe, stomp, tail, breath, shield, stagger, recoil, buckle, topple, topple:<degrees>, rise,
//   weak (each place whole, open, broken), far (the same from 250 m), hurt (how it walks and looks at .3, .6, .9), scorch
import {existsSync} from 'node:fs';
import {mkdir,writeFile,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {arg} from '../look/lib.mjs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const [out,what='views']=process.argv.slice(2),hour=arg('hour','15'),W=+arg('width','640'),H=+arg('height','480'),ENV=process.env.CREATURE_ENV ?? fileURLToPath(new URL('.venv',import.meta.url));
await mkdir(out,{recursive:true});
const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1'},cacheDir:ENV+'/vite-cache',optimizeDeps:{entries:['tools/creature/viewer.html']}});
await server.listen();
const url=server.resolvedUrls.local[0];
const adapter=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'})).find(a=>a.vendor===0x10de && !a.software);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
const page=await browser.newPage({viewport:{width:W,height:H}});
page.on('console',m=>{if (['error','warning'].includes(m.type()) && !/X4122|X3595|GPU stall/.test(m.text())) console.log(m.type(),m.text().slice(0,600));});
page.on('pageerror',e=>console.log('pageerror',String(e.stack).slice(0,900)));
const open=async(extra='')=>{await page.goto(`${url}tools/creature/viewer.html?still&hour=${hour}${extra}`,{timeout:120000});await page.waitForFunction(()=>window.viewer?.ready,null,{timeout:120000});};
const frames=[];
async function shot(name) {const path=`${out}/_${name}.png`;await page.screenshot({path});frames.push(path);return path;}
const py=(...a)=>execFileSync(existsSync(ENV+'/v/Scripts/python.exe')?ENV+'/v/Scripts/python.exe':'python',[resolve('tools/creature/sheet.py'),...a.map(String)],{stdio:'inherit'});
async function sheet(name,columns) {py(`${out}/${name}.jpg`,columns,...frames);for (const f of frames.splice(0)) await rm(f);}
const look=(eye,to,fov,part)=>page.evaluate(([e,t,f,part])=>{const p=part && viewer.bone(part),c=p ?? viewer.creature.at;viewer.look([e[0]+c.x,e[1]+c.y,e[2]+c.z],[t[0]+c.x,t[1]+c.y,t[2]+c.z],f);viewer.draw();},[eye,to,fov,part]);
const run=(s,v=0,w=0)=>page.evaluate(([s,v,w])=>viewer.run(s,v,w),[s,v,w]);
const VIEWS={front:[[0,14,150],[0,28,0],28],side:[[150,20,-14],[0,27,-14],30],back:[[-45,42,-140],[0,28,-10],30],quarter:[[85,10,95],[0,28,-6],32],low:[[-20,2,62],[0,34,2],55],high:[[60,90,70],[0,28,-8],36]};
const CLOSE={head:[[22,0,26],[0,-.5,1.5],30,'head'],headside:[[38,1,2],[0,-.5,1],28,'head'],headfront:[[2,-4,36],[0,0,0],26,'head'],hand:[[24,4,16],[0,-3,2],30,'handL'],palm:[[-6,0,26],[0,-3,2],30,'handL'],foot:[[28,9,34],[8,4,1],26],back:[[34,62,-52],[0,42,-6],30],chest:[[14,36,52],[2,39,4],28],tail:[[42,26,-58],[0,12,-26],34]};
// from 25 m, as the nearest shot in play
const NEAR={chest25:[[15,27,40],[2,37,9],45],shoulder25:[[37,45,22],[11,40,4],45],face25:[[25,-1,27],[0,-1,8],45,'head'],lava25:[[-10,25,38],[0,36,9],26]};
const WEAK={chest:[[10,34,52],[0,38,8],26],throat:[[6,30,50],[0,43,12],26],kneeL:[[20,12,40],[9.5,12,5],26],back:[[10,44,-52],[0,38,-8],26]};
const FAR={chest:[60,30,240],throat:[-40,12,245],kneeL:[90,20,230],back:[-70,40,-238]};
const ACT={recoil:[2.2,{side:'L'}],buckle:[5.2,{side:'L'}],roar:[4.8],swipe:[3.6,{side:'L'}],swipeR:[3.6,{side:'R'},'swipe'],stomp:[3.6,{side:'L'}],tail:[4.2,{side:'L'}],breath:[5.6,{seconds:2.4}],inhale:[9.6,{inhale:6,seconds:1.8},'breath'],reel:[9],shield:[3.4,{seconds:1.4}],stagger:[3,{side:'L',strength:1}]};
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
  if (name==='weak' || name==='far') {
    const places=Object.keys(WEAK);
    for (const state of ['armoured','open','broken']) {
      await page.evaluate(([p,s])=>{for (const id of p) viewer.creature.setWeak(id,s);},[places,name==='weak'?state:'armoured']);await run(state==='broken'?.7:3);
      for (const id of places) {
        if (name==='far') {await page.evaluate(([id,s])=>viewer.creature.setWeak(id,s),[id,state]);await run(2.2);}
        await look(...(name==='weak'?WEAK[id]:[FAR[id],[0,26,-4],50]));await shot(state+id);
        if (name==='far') {await page.evaluate(id=>viewer.creature.setWeak(id,'armoured'),id);await run(2.2);}
      }
    }
    await sheet(name,4);
  } else if (name==='hurt') {
    for (const hurt of [.3,.6,.9]) {await page.evaluate(h=>{viewer.creature.hurt=h;},hurt);await run(6,5.5);for (let i=0;i<5;i++) {await look([66,14,92],[0,27,-4],36);await shot(`${hurt}_${i}`);await run(.42,5.5);}}
    await sheet(name,5);
  } else if (name==='scorch') {
    await run(1);
    const hit=(part,off,d,strength)=>page.evaluate(([part,off,d,strength])=>{const v=viewer.creature.volumes().find(v=>v.part===part),m=k=>(v['a'+k]+v['b'+k])/2,l=Math.hypot(...off);viewer.creature.hit({part,x:m('x')+off[0]/l*v.r,y:m('y')+off[1]/l*v.r,z:m('z')+off[2]/l*v.r,dx:d[0],dy:d[1],dz:d[2],strength});},[part,off,d,strength]);
    for (const [part,off,strength] of [['belly',[3,0,9],1],['chest',[6,-3,8],2],['thighL',[4,0,5],.5],['armL',[4,0,3],1],['head',[3,1,2],.6],['tail1',[4,2,0],1.5]]) {await hit(part,off,off.map(v=>-v),strength);await run(.25);}
    for (const t of [.3,2,5]) {await run(t);for (const [e,to,f] of [[[46,24,62],[2,32,2],34],[[16,28,40],[3,32,6],34]]) {await look(e,to,f);await shot(t+'_'+f+e[0]);}}
    await sheet(name,2);
  } else if (name==='views' || name==='close' || name==='near') {
    await run(2.4);
    for (const [k,v] of Object.entries(name==='views'?VIEWS:name==='near'?NEAR:CLOSE)) {await look(...v);await shot(k);if (arg('full','')) await page.screenshot({path:`${out}/${k}.png`});}
    await sheet(name,name==='views'?3:name==='near'?2:4);
  } else if (name==='view') {await run(2.4);if (arg('eval','')) console.log(await page.evaluate(arg('eval','')));await look(...(VIEWS[extra] ?? CLOSE[extra] ?? NEAR[extra]));await page.screenshot({path:`${out}/${extra}.png`});}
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
