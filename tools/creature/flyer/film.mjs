// Strips of the flyer in the viewer: node tools/creature/flyer/film.mjs <out dir> <what,what> [--hour 15] [--n 12] [--every .12]
//   what: views, close, flap, glide, hover, turn, roar, snatch, fling, perch, swipe, stagger, recoil, stoop, lie, lieside, lietop, lieface, weak
import {mkdir,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {arg} from '../../look/lib.mjs';

const [out,what='views']=process.argv.slice(2),W=+arg('width','480'),H=+arg('height','360'),ENV=fileURLToPath(new URL('../.venv',import.meta.url));
await mkdir(out,{recursive:true});
const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',watch:null},cacheDir:ENV+'/vite-cache',optimizeDeps:{entries:['tools/creature/viewer.html']}});
await server.listen();
const adapter=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'})).find(a=>a.vendor===0x10de && !a.software);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
const page=await browser.newPage({viewport:{width:W,height:H}});
page.on('console',m=>{if (['error','warning'].includes(m.type()) && !/X4122|X3595|GPU stall/.test(m.text())) console.log(m.type(),m.text().slice(0,900));});
page.on('crash',()=>{console.log('the page has crashed (out of memory?)');process.exit(1);});
page.on('pageerror',e=>console.log('pageerror',String(e.stack).slice(0,900)));
await page.goto(`${server.resolvedUrls.local[0]}tools/creature/viewer.html?still&kind=flyer&hour=${arg('hour','15')}`,{timeout:120000});
await page.waitForFunction(()=>window.viewer?.ready,null,{timeout:120000});
const py=(...a)=>execFileSync(ENV+'/v/Scripts/python.exe',[resolve('tools/creature/sheet.py'),...a.map(String)],{stdio:'inherit'});

// how: what mover.js would ask for; v: metres a second ahead, spin: radians a second; act: what it does at the start; eye: from its middle
const AIR={y:60,how:{beat:.55,rate:.42},v:22},HOVER={y:60,how:{beat:1,rate:.72,pitch:46,legs:-.1,crest:.4},v:0},LIES={y:6.4,v:0,every:.3,how:{lie:1,beat:0,fold:0,foldL:.17,foldR:.05,legs:-.7,grip:.25,jaw:13,crest:0}},PERCH={y:14.6,how:{stand:1,fold:1,legs:0,grip:.8,pitch:24},v:0};
const SIDE=[96,8,0],FRONT=[-18,4,104],SEAT=[60,-6,84];
const FILMS={
  flap:{...AIR,eye:SEAT},flapside:{...AIR,eye:SIDE},glide:{...AIR,how:{beat:.04,rate:.4},eye:SEAT,every:.3},hover:{...HOVER,eye:SEAT},hoverside:{...HOVER,eye:SIDE},
  turn:{...AIR,spin:.42,how:{beat:.25,rate:.42,bank:-42},eye:[50,24,96],every:.25},roar:{...HOVER,act:['roar'],eye:SEAT,every:.28},
  snatch:{...AIR,v:18,act:['snatch'],eye:SEAT,every:.28},fling:{...HOVER,act:['fling'],eye:SEAT,every:.15},perch:{...PERCH,eye:[52,8,64],every:.5},perchside:{...PERCH,eye:[84,6,0],every:.5},perchback:{...PERCH,eye:[-40,16,-74],every:.5},
  land:{...HOVER,to:{at:.9,y:14.6,...PERCH},eye:SEAT,every:.18},swipe:{...PERCH,act:['swipe'],eye:[52,8,64],every:.26},stagger:{...HOVER,act:['stagger'],eye:SEAT,every:.35},recoil:{...HOVER,act:['recoil'],eye:SEAT},
  stoop:{...AIR,v:34,how:{beat:0,fold:.62,pitch:-38,legs:-1,crest:0,sweep:14},eye:SEAT},lie:{...LIES,eye:[70,30,70]},lieside:{...LIES,eye:[96,14,20]},lietop:{...LIES,eye:[6,120,12]},lieface:{...LIES,eye:[26,17,56]},
};
const frame=(eye,to=[0,0,0],fov=40)=>page.evaluate(([e,t,f])=>{const w=viewer.want,c=[w.x,w.y,w.z];viewer.near=viewer.camera.position.clone().set(...c);viewer.look(e.map((v,i)=>v+c[i]),t.map((v,i)=>v+c[i]),f);viewer.draw();},[eye,to,fov]);
const set=q=>page.evaluate(q=>{Object.assign(viewer.want,{y:q.y,how:{...q.how}});},q);
async function sheet(name,list,columns) {py(`${out}/${name}.jpg`,columns,...list);for (const f of list) await rm(f);}
for (const name of what.split(',')) {
  const list=[],shot=async()=>{const p=`${out}/_${name}_${String(list.length).padStart(2,'0')}.png`;await page.screenshot({path:p});list.push(p);};
  await page.evaluate(()=>{const c=viewer.creature;c.reset();for (const id of ['chest','throat','kneeL','kneeR','back']) c.setWeak(id,'armoured');Object.assign(viewer.want,{x:0,z:0,yaw:0,look:null});c.place(0,0,0);});
  if (name==='views' || name==='close' || name==='weak') {
    await set(name==='weak'?{...HOVER}:{...AIR,how:{beat:.02}});await page.evaluate(()=>viewer.run(3));
    const sets={views:[[[0,2,120]],[[110,4,-6]],[[40,-52,70]],[[60,50,72]],[[-50,24,-96]],[[4,110,-8]]],close:[[[20,3,48],[0,4,20],34],[[34,7,26],[0,5.5,22],34],[[-34,-10,30],[-4,-1,6],44],[[30,34,-22],[2,2,2],50],[[14,-14,8],[4,-13,-6],50],[[46,16,4],[24,3,-2],50]],
      weak:[[[0,-6,46],[0,0,8],40],[[16,8,44],[4,6,8],36],[[-12,24,-26],[0,6,0],44]]};
    for (const state of name==='weak'?['armoured','open','broken']:[null]) {
      if (state) await page.evaluate(s=>{for (const id of ['chest','throat','kneeL','kneeR','back']) viewer.creature.setWeak(id,s);viewer.run(2.5);},state);
      for (const v of sets[name]) {await frame(...v);await shot();}
    }
    await sheet(name,list,3);continue;
  }
  const f=FILMS[name],n=+arg('n','12'),every=+arg('every',String(f.every ?? .16));
  await set(f);await page.evaluate(([v,s])=>viewer.run(2.6,v,s),[f.v,f.spin ?? 0]);
  if (f.act) await page.evaluate(a=>viewer.creature.act(...a),f.act);
  for (let i=0;i<n;i++) {
    if (f.to && i*every>=f.to.at && !f.done) {f.done=true;await page.evaluate(q=>{Object.assign(viewer.want,{how:{...q.how}});},f.to);}
    if (f.done) await page.evaluate(y=>{viewer.want.goal=y;},f.to.y);
    await frame(f.eye);await shot();
    await page.evaluate(([e,v,s])=>viewer.run(e,v,s,1/60,w=>{if (w.goal!==undefined) w.y+=(w.goal-w.y)*.05;}),[every,f.v,f.spin ?? 0]);
  }
  await page.evaluate(()=>{delete viewer.want.goal;});
  await sheet(name,list,4);
}
await browser.close();
process.exit(0);
