// Does the road of Getaway carry the truck all the way? Walks the built route as the cars read it, and drives it, and tells where the height
// falls away: off a bridge, through a deck, into a hole.
// node tools/look/chase-road.mjs --places houghton,philly,40.4436:-80.0030:40.4475:-80.0045 [--quality low --dist d --nobuild]   (a place, or from:to)
import {arg,launch} from './lib.mjs';
import {PLACES} from './route-places.mjs';

const goals=[[.004,.002],[-.004,.002],[.0015,.005],[.0015,-.005],[0,.005],[.005,0],[-.003,-.006],[.008,.008],[-.008,-.008],[.012,-.012]];
const session=await launch({width:640,height:360});let bad=0,all=0;
async function look(name) {
  const page=await session.context.newPage(),spot=name.split(':').map(Number),from=name.includes(':')?spot.slice(0,2):PLACES[name],t0=Date.now();
  page.on('pageerror',e=>console.error(name,'pageerror',String(e.stack).slice(0,400)));
  try {
    await page.addInitScript(()=>{
      const next=window.requestAnimationFrame.bind(window);let kept=[],now=0;
      window.held=()=>kept.length;
      window.requestAnimationFrame=f=>{if (window.hold) {kept.push(f);return 1;}return next(t=>{now=t;if (window.hold) kept.push(f);else f(t);});};
      window.advance=(seconds,rate=60)=>{for (let i=0,n=Math.max(1,Math.round(seconds*rate));i<n;i++) {now+=1000/rate;const todo=kept;kept=[];for (const f of todo) f(now);}};
      window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>window.send=data=>f({data})}});
    });
    await page.goto(session.url.replace(/index\.html$/,'')+'simulator.html?mode=chase&qa&sound=off&quality='+arg('quality','low'),{timeout:180000});
    await page.waitForFunction(()=>window.chase?.setup.map,null,{timeout:120000});
    let ok=false,status='';
    for (let k=0;k<2 && !ok;k++) for (const [a,b] of goals) {
      await page.evaluate(([a,b])=>{window.chase.setup.map.fly({lat:a[0],lon:a[1]},15);window.chase.setup.set('start',...a);window.chase.setup.set('target',...b);},[from,spot.length===4?spot.slice(2):[from[0]+a,from[1]+b]]);
      await page.waitForFunction(()=>document.querySelector('.play:enabled,.setup .bad'),null,{timeout:60000});
      status=await page.locator('.setup .status').textContent();
      ok=await page.evaluate(()=>Boolean(document.querySelector('.play:enabled')));
      if (ok) break;
    }
    if (!ok) {console.log(name,'no route:',status);return;}
    const at=what=>console.log(`   ${name} ${Math.round((Date.now()-t0)/1000)} s ${what}`);
    at('route');
    const told=setInterval(async()=>at(await page.evaluate(()=>`${window.chase.state} | ${document.querySelector('.arrival .status')?.textContent ?? ''} | held ${window.held()}`).catch(()=>'page busy')),30000);
    page.on('close',()=>clearInterval(told));
    await page.click('.play');
    await page.waitForFunction(()=>window.chase.stage && (window.chase.stage.settle=()=>true),null,{timeout:200000});
    await page.waitForFunction(()=>{const s=window.chase.state;if (s==='opening') window.hold=true;return s==='opening' || s==='setup';},null,{timeout:600000,polling:'raf'});
    if (await page.evaluate(()=>window.chase.state)==='setup') {console.log(name,'did not load');return;}
    while (!await page.evaluate(()=>window.held())) await page.waitForTimeout(50);
    at('opening');
    const walk=await page.evaluate(()=>{
      const {route,arena,stage}=window.chase,falls=[];let missing=0,bridges=0,least=0;
      for (const side of [-2.2,0,2.2]) {
        let y;
        for (let s=0;s<=route.length;s+=.5) {
          const p=route.at(s),x=p.x-p.dz*side,z=p.z+p.dx*side;
          arena.prepare(x,z,s%8===0?6:0);
          if (!stage.world.tileAt(x,z)) missing++;
          const g=arena.view.groundAt(x,z,y===undefined?undefined:y+1),w=arena.view.waterAt(x,z);
          if (p.bridge) bridges++;
          if (!Number.isFinite(g?.y)) {falls.push({side,s,what:'nothing'});continue;}
          const under=w && w.y>g.y+.25;
          if (y!==undefined && Math.abs(g.y-y)>.6 || under && !falls.at(-1)?.under) falls.push({side,s,from:y===undefined?null:+y.toFixed(1),to:+g.y.toFixed(1),surface:g.surface,bridge:p.bridge,under:Boolean(under),width:p.width,top:+(arena.view.groundAt(x,z)?.y ?? NaN).toFixed(1),x:+x.toFixed(1),z:+z.toFixed(1)});
          y=g.y;least=Math.min(least,y);
        }
      }
      return {length:Math.round(route.length),missing,bridges:Math.round(bridges/6),falls:falls.length,first:falls.slice(0,8)};
    });
    at('walked');
    // And driven, in steps no longer than a slow machine's.
    await page.evaluate(()=>{window.send({type:'shot',x:.5,y:.4,speed:11});for (let i=0;i<400 && window.chase.state!=='playing';i++) window.advance(.05,20);});
    const drive=await page.evaluate(async()=>{
      const out=[];let y=null,n=0;
      while (window.chase.state==='playing' && n++<3000) {
        if (n%13===12) window.send({type:'shot',x:.5,y:.4,speed:11}); // (caught at once it would not get far)
        window.advance(.1,30);const {truck}=window.chase.game;
        if (y!==null && Math.abs(truck.y-y)>1.2) out.push({s:Math.round(truck.s),side:+truck.side.toFixed(1),from:+y.toFixed(1),to:+truck.y.toFixed(1)});
        y=truck.y;if (n%4===0) await new Promise(r=>setTimeout(r));
      }
      return {out:out.slice(0,6),to:Math.round(window.chase.game.truck.s),result:window.chase.game.result};
    });
    all++;if (walk.falls || drive.out.length) bad++;
    console.log(`${name}: ${walk.length} m, bridge ${walk.bridges} m, unbuilt ${walk.missing}; walked: ${walk.falls} falls ${JSON.stringify(walk.first)}; driven to ${drive.to} m (${drive.result}): ${JSON.stringify(drive.out)}; ${Math.round((Date.now()-t0)/1000)} s`);
  } finally {await page.close();}
}
try {for (const name of arg('places','houghton').split(',')) await look(name).catch(e=>console.log(name,'failed',e.message.slice(0,300)));} finally {await session.close();}
console.log(`${all} roads, ${bad} of them fall away somewhere`);
process.exit(0);
