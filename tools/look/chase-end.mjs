// The last look of Getaway in many places, as strips and as numbers: in how many of its pictures is the truck to be seen, and is the eye in the clear?
// node tools/look/chase-end.mjs --places philly,iowa [--quality high --out work/ends --dist d --nobuild]
// Each place twice: once nobody throws (mostly caught), then again with throws (mostly away). A picture counts if any of the points on the
// truck lies in it with neither wall, ground nor crown before it; and it is told from when on all of the cab is in it for good.
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {arg,launch} from './lib.mjs';
import {PLACES} from './route-places.mjs';

const out=resolve(arg('out','work/ends')),goals=[[.004,.002],[-.004,.002],[.0015,.005],[.0015,-.005],[0,.005],[.005,0],[-.003,-.006],[.008,.008],[-.008,-.008],[.012,-.012]];
await mkdir(out,{recursive:true});
const session=await launch({width:1280,height:720}),all=[];
async function look(name) {
  const page=await session.context.newPage(),from=name.includes(':')?name.split(':').map(Number):PLACES[name],title=name.replace(/[^\w]+/g,'_'),t0=Date.now();
  page.on('pageerror',e=>console.error(name,'pageerror',String(e.stack).slice(0,500)));
  try {
    await page.addInitScript(()=>{
      const next=window.requestAnimationFrame.bind(window);let kept=[],now=0;
      window.held=()=>kept.length;
      window.requestAnimationFrame=f=>{if (window.hold) {kept.push(f);return 1;}return next(t=>{now=t;if (window.hold) kept.push(f);else f(t);});};
      window.advance=(seconds,rate=60)=>{for (let i=0,n=Math.max(1,Math.round(seconds*rate));i<n;i++) {now+=1000/rate;const todo=kept;kept=[];for (const f of todo) f(now);}};
      window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>window.send=data=>f({data})}});
      window.measure=()=>{
        const {stage:{camera},game:{truck},arena}=window.chase,s=Math.sin(truck.yaw),c=Math.cos(truck.yaw),eye=camera.position,v=eye.clone(),e=camera.matrixWorldInverse.elements;
        let seen=0,n=0;
        for (const y of [.8,1.7]) for (const k of [-.85,.85]) for (const z of [-2.7,-1.4,0,1.3,2.5]) {
          if (y>1 && z>1.2) continue;
          n++;v.set(truck.x+k*c+z*s,truck.y+y,truck.z-k*s+z*c);
          const p=v.clone(),deep=-(e[2]*v.x+e[6]*v.y+e[10]*v.z+e[14]);v.project(camera);
          if (deep<.1 || Math.abs(v.x)>1 || Math.abs(v.y)>1) continue;
          const dx=p.x-eye.x,dy=p.y-eye.y,dz=p.z-eye.z,d=Math.hypot(dx,dy,dz);
          if (arena.view.raycast(eye.x,eye.y,eye.z,dx/d,dy/d,dz/d,d-.3,{ground:true})) continue;
          let leaf=false;for (let t=.5;t<d-.5;t+=.7) leaf ||=arena.env.leaves(eye.x+dx*t/d,eye.y+dy*t/d,eye.z+dz*t/d);
          if (!leaf) seen++;
        }
        const near=Math.min(...[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]].map(([x,y,z])=>arena.view.raycast(eye.x,eye.y,eye.z,x,y,z,3,{ground:false})?.t ?? 3));
        return {seen:seen/n,near,leaf:Boolean(arena.env.leaves(eye.x,eye.y,eye.z)),up:eye.y-truck.y};
      };
    });
    await page.goto(session.url.replace(/index\.html$/,'')+'simulator.html?mode=chase&qa&sound=off&quality='+arg('quality','high'),{timeout:180000});
    await page.waitForFunction(()=>window.chase?.setup.map,null,{timeout:120000});
    let ok=false,status='';
    for (const [a,b] of goals) {
      await page.evaluate(([a,b])=>{window.chase.setup.map.fly({lat:a[0],lon:a[1]},15);window.chase.setup.set('start',...a);window.chase.setup.set('target',...b);},[from,[from[0]+a,from[1]+b]]);
      await page.waitForFunction(()=>document.querySelector('.play:enabled,.setup .bad'),null,{timeout:60000});
      status=await page.locator('.setup .status').textContent();
      ok=await page.evaluate(()=>Boolean(document.querySelector('.play:enabled')));
      if (ok) break;
    }
    if (!ok) {console.log(name,'no route:',status);return;}
    await page.click('.play');
    await page.waitForFunction(()=>window.chase.stage && (window.chase.stage.settle=()=>true),null,{timeout:200000});
    await page.waitForFunction(()=>{const s=window.chase.state;if (s==='opening') {window.hold=true;window.said=document.querySelector('.arrival h1').textContent+' | '+document.querySelector('.arrival .lead').textContent;}return s==='opening' || s==='setup';},null,{timeout:600000,polling:'raf'});
    if (await page.evaluate(()=>window.chase.state)==='setup') {console.log(name,'did not load:',await page.locator('.setup .status').textContent());return;}
    const said=await page.evaluate(()=>window.said);
    // The page's own next frame has to have come under the clock first.
    while (!await page.evaluate(()=>window.held())) await page.waitForTimeout(50);
    await page.evaluate(()=>{window.send({type:'shot',x:.5,y:.4,speed:11});for (let i=0;i<400 && window.chase.state!=='playing';i++) window.advance(.05,20);});
    for (const throws of [false,true]) {
      if (throws) {
        await page.evaluate(()=>[...document.querySelectorAll('.chase-end button')].find(b=>b.textContent==='Retry route').click());
        for (let i=0;i<120 && await page.evaluate(()=>window.chase.state)!=='playing';i++) {await page.evaluate(()=>window.advance(.1,30));await page.waitForTimeout(80);}
      }
      await page.evaluate(async throws=>{let n=0;while (window.chase.state==='playing' && n++<3000) {if (throws && n%13===12) window.send({type:'shot',x:.5,y:.4,speed:11});window.advance(.1,30);if (n%4===0) await new Promise(r=>setTimeout(r));}},throws);
      if (await page.evaluate(()=>window.chase.state)!=='aftermath') {console.log(name,'no end:',await page.evaluate(()=>window.chase.state));return;}
      const result=await page.evaluate(()=>window.chase.game.result),shots=[],rows=[];
      for (let i=0;i<13;i++) {
        const at=`${out}/${title}-${result}-${String(i).padStart(2,'0')}.jpg`;
        await page.screenshot({path:at,quality:86});shots.push([at,`${name} ${result} ${(i*.4).toFixed(1)}`]);
        rows.push(...await page.evaluate(()=>{const a=[];for (let i=0;i<24;i++) {window.advance(1/60);a.push(window.measure());}return a;}));
      }
      await writeFile(`${out}/${title}-${result}.json`,JSON.stringify(shots));
      execFileSync('python',[resolve('tools/look/sheet.py'),`${out}/${title}-${result}.json`,`${out}/${title}-${result}.jpg`,'4']);
      let gap=0,run=0;for (const r of rows) {run=r.seen?0:run+1;gap=Math.max(gap,run);}
      const good=rows.filter(r=>r.seen).length,row={name,result,share:good/rows.length,least:Math.min(...rows.map(r=>r.seen)),gap:gap/60,near:Math.min(...rows.map(r=>r.near)),leaves:rows.filter(r=>r.leaf).length,low:Math.min(...rows.slice(90).map(r=>r.up))};
      all.push(row);
      const whole=(rows.length-[...rows].reverse().findIndex(r=>r.seen<.5))%(rows.length+1);
      console.log(`${name} (${said}) ${result}: truck seen in ${(row.share*100).toFixed(1)} % of ${rows.length} pictures, least ${(row.least*100).toFixed(0)} % of it, longest without ${row.gap.toFixed(2)} s, half of it or more from ${(whole/60).toFixed(1)} s on, nearest wall ${row.near.toFixed(1)} m, in leaves ${row.leaves}, lowest later ${row.low.toFixed(1)} m; ${Math.round((Date.now()-t0)/1000)} s`);
    }
  } finally {await page.close();}
}
try {for (const name of arg('places','philly').split(',')) await look(name).catch(e=>console.log(name,'failed',e.message.slice(0,300)));} finally {await session.close();}
console.log(`${all.length} ends, all of them seen throughout in ${all.filter(r=>r.share===1).length}; mean ${(all.reduce((s,r)=>s+r.share,0)/Math.max(1,all.length)*100).toFixed(1)} %`);
process.exit(0);
