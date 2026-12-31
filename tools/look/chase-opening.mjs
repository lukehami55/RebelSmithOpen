// The opening of Getaway as strips of pictures at an even pace, whatever the machine takes over each: the clock stands between two of them.
// node tools/look/chase-opening.mjs --places philly,iowa [--step .4 --more 2 --throw 1.2 --end --out work/opening --quality low] [lib.mjs options]
// --cold: without the warm-up (only the picture counts here, not its pace, and that is minutes on a busy machine).
// --step: seconds between pictures; --more: seconds of the chase to go on for; --throw: a throw after so many seconds; --end: goes on to the last
// picture (with --health: caught); --chase: seconds at which the chase is looked at. Prints what was robbed and where the look came from.
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {arg,flag,launch} from './lib.mjs';
import {PLACES} from './route-places.mjs';

const out=resolve(arg('out','work/opening')),step=Number(arg('step','.4')),more=Number(arg('more','2')),thrown=Number(arg('throw','-1'));
// Where to: far enough for a chase, along whatever road there is.
const goals=[[.0075,.004],[-.0075,.004],[.003,.0105],[.003,-.0105],[0,.008],[.007,0],[-.004,-.009],[.012,.012],[-.012,-.012]];
await mkdir(out,{recursive:true});
const session=await launch(),names=arg('places','philly').split(',');
async function look(name) {
  const page=await session.context.newPage(),from=name.includes(':')?name.split(':').map(Number):PLACES[name],title=name.replace(/[^\w]+/g,'_');
  page.on('pageerror',e=>console.error(name,'pageerror',String(e.stack).slice(0,600)));
  page.on('console',m=>{if (m.type()==='error' || /rehearsal/.test(m.text())) console.error(name,m.text().slice(0,300));});
  try {
    await page.addInitScript(()=>{
      // The clock can be taken over: window.hold=true, then window.advance(seconds) runs frames of a sixtieth.
      const next=window.requestAnimationFrame.bind(window);let kept=[],now=0;
      window.requestAnimationFrame=f=>{if (window.hold) {kept.push(f);return 1;}return next(t=>{now=t;if (window.hold) kept.push(f);else f(t);});};
      window.advance=(seconds,rate=60)=>{for (let i=0,n=Math.max(1,Math.round(seconds*rate));i<n;i++) {now+=1000/rate;const todo=kept;kept=[];for (const f of todo) f(now);}};
      const posts=window.posts=[];
      window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage:m=>posts.push([window.chase?.state,m]),addEventListener:(type,f)=>window.send=data=>f({data})}});
    });
    await page.goto(session.url.replace(/index\.html$/,'')+'simulator.html?mode=chase&qa&sound=off&quality='+arg('quality','high')+(arg('hour','')?'&hour='+arg('hour',''):''),{timeout:180000});
    await page.waitForFunction(()=>window.chase?.setup.map,null,{timeout:120000});
    const wanted=arg('to','')?[arg('to','').split(',').map(Number)]:goals.map(([a,b])=>[from[0]+a,from[1]+b]);
    let ok=false,status='';
    for (const to of wanted) {
      await page.evaluate(([a,b])=>{window.chase.setup.map.fly({lat:a[0],lon:a[1]},15);window.chase.setup.set('start',...a);window.chase.setup.set('target',...b);},[from,to]);
      await page.waitForFunction(()=>document.querySelector('.play:enabled,.setup .bad'),null,{timeout:60000});
      status=await page.locator('.setup .status').textContent();
      ok=await page.evaluate(()=>Boolean(document.querySelector('.play:enabled')));
      if (ok) break;
    }
    if (!ok) {console.log(name,'no route:',status);return;}
    const t0=Date.now();
    await page.click('.play');
    if (flag('cold')) await page.waitForFunction(()=>window.chase.stage && (window.chase.stage.settle=()=>true),null,{timeout:200000});
    const tell=setInterval(()=>page.evaluate(()=>{window.failedLog=window.chase.stage?.world?.failedLog ?? window.failedLog;return [window.chase.state,JSON.stringify(window.chase.stage?.warmth),document.querySelector('.arrival .status')?.textContent,'failed '+(window.failedLog?.length ?? 0),'in hand '+(()=>{const l=(window.chase.stage?.renderer.info.programs ?? []).filter(p=>!p.isReady());return l.length+' '+[...new Set(l.map(p=>p.name))].slice(0,6);})(),'making '+[...(window.chase.stage?.world?.pending?.values() ?? [])].map(p=>p.key+' '+p.stage+' '+Math.round((performance.now()-p.at)/1000)).slice(0,4),(window.failedLog?.at(-1)?.message ?? '').slice(0,120)].join(' | ');}).then(s=>console.log('  ',name,Math.round((Date.now()-t0)/1000),s),()=>{}),15000);
    await page.waitForFunction(()=>{const s=window.chase.state;if (s==='opening') window.hold=true;return s==='opening' || s==='setup' || s==='arrival';},null,{timeout:900000,polling:'raf'}).catch(async e=>{console.log(name,'stuck in',await page.evaluate(()=>[window.chase.state,Boolean(window.chase.game),JSON.stringify(window.chase.stage?.warmth),document.querySelector('.arrival .status')?.textContent].join(' | ')));throw e;}).finally(()=>clearInterval(tell));
    const info=await page.evaluate(()=>{const {scene,opening,state,route,game}=window.chase;return state==='setup'?{state,why:document.querySelector('.setup .status').textContent,failed:window.failedLog?.slice(-6)}:{what:scene.what,kind:scene.kind,who:scene.who,s:Math.round(scene.s),side:+scene.side.toFixed(1),lead:Math.round(route.lead),run:Math.round(route.run),way:+scene.path.reduce((l,p,i,a)=>i?l+Math.hypot(p.x-a[i-1].x,p.z-a[i-1].z):0,0).toFixed(1),from:Object.fromEntries(['x','y','z'].map(k=>[k,Math.round(opening.first[k]-game.truck[k])]))};});
    console.log(name,Math.round((Date.now()-t0)/1000)+' s',JSON.stringify(info),status);
    if (info.state==='setup') return;
    // The mist of the loading picture has its own clock.
    if (!flag('mist')) await page.evaluate(()=>{document.querySelector('.arrival').style.display='none';});
    const shots=[];
    const take=async(note)=>{const at=`${out}/${title}-${String(shots.length).padStart(2,'0')}.jpg`;await page.screenshot({path:at,quality:90});shots.push([at,note]);};
    let time=0,done=false,chase=0;
    const state=()=>page.evaluate(()=>window.chase.state);
    await take('0');
    while (shots.length<44) {
      await page.evaluate(s=>window.advance(s),step);
      const was=time;time+=step;
      if (thrown>=0 && was<thrown && time>=thrown) await page.evaluate(()=>window.send({type:'shot',x:.5,y:.4,speed:11}));
      const s=await state();
      await take(`${time.toFixed(1)} ${s}`);
      if (s==='playing') {chase+=step;if (chase>=more) {done=true;break;}}
    }
    for (const at of arg('chase','').split(',').filter(Boolean).map(Number)) {
      await page.evaluate(async([to,k])=>{const g=window.chase;let t=window.gone ??= 0,n=0;while (t<to && g.state==='playing') {if (k && n++%30===29) window.send({type:'shot',x:.2+.6*Math.random(),y:.4,speed:11});window.advance(.1);t+=.1;if (n%5===0) await new Promise(r=>setTimeout(r));}window.gone=t;},[at,flag('throws')]);
      await take(`chase ${at} ${await state()}`);
    }
    if (flag('end')) {
      await page.evaluate(async lose=>{const g=window.chase;let n=0;while (g.state==='playing' && n<9000) {if (!lose && n++%14===13) window.send({type:'shot',x:.5,y:.4,speed:11});window.advance(.1);if (n%5===0 || lose) await new Promise(r=>setTimeout(r));}},flag('health'));
      for (let i=0;i<16;i++) {await take('end '+(i*step).toFixed(1)+' '+await state());await page.evaluate(s=>window.advance(s),step);}
    }
    await writeFile(`${out}/${title}.json`,JSON.stringify(shots));
    execFileSync('python',[resolve('tools/look/sheet.py'),`${out}/${title}.json`,`${out}/${title}.jpg`,arg('columns','4')]);
    console.log(name,'pictures',shots.length,done?'':'(still not in the bed)','posts',JSON.stringify(await page.evaluate(()=>window.posts)));
  } finally {await page.close();}
}
try {for (const name of names) await look(name).catch(e=>console.log(name,'failed',e.message.slice(0,300)));} finally {await session.close();}
process.exit(0);
