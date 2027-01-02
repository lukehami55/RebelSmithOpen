// How even the picture of Getaway is from the first moving view to half a minute into the chase.
// node tools/look/chase-frames.mjs [--at lat,lon --to lat,lon --seconds 30 --quality high --width 1600 --height 900 --out work/frames] [lib.mjs options]
// The graphics card's own time for a picture is asked for in every fourth one of the chase (card, ms).
// Every gap is told with what the game itself did in it: its own work (ms, in the page's thread), new shaders, shapes, textures, road sections.
// An empty page is timed for 15 s first: what gaps it has are the machine's, not the game's (--empty 0 to leave it out).
// --sound: with its sounds (the browser is mute), to see that they cost no gap.
// --profile: also who works in every stretch of more than 30 ms, from the browser's own samples (a build with --minify false has the names);
// 'missing' is time in it without a sample: the machine had taken the thread away.
// Prints the longest gaps between pictures with the moment and the state they fell in. A throw goes out every 2.5 seconds.
import {mkdir,writeFile} from 'node:fs/promises';
import {arg,flag,launch} from './lib.mjs';

const out=arg('out','work/frames'),at=arg('at','44.9778,-93.265'),to=arg('to','44.9715,-93.2595'),seconds=Number(arg('seconds','30'));
await mkdir(out,{recursive:true});
const session=await launch({width:Number(arg('width','1600')),height:Number(arg('height','900'))}),page=await session.context.newPage();
page.on('pageerror',e=>console.error('pageerror',e.message));
try {
  const quiet=Number(arg('empty','15'));
  if (quiet) {
    const p=await session.context.newPage();
    await p.setContent('<canvas width=1600 height=900></canvas>');
    const gaps=await p.evaluate(s=>new Promise(done=>{
      const gl=document.querySelector('canvas').getContext('webgl2'),g=[];let last=0,from=0;
      const tick=now=>{from||=now;if (last) g.push(now-last);last=now;gl.clearColor(Math.random(),0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);if (now-from<s*1000) requestAnimationFrame(tick);else done(g.sort((a,b)=>a-b));};
      requestAnimationFrame(tick);
    }),quiet);
    console.log('empty page',JSON.stringify({pictures:gaps.length,median:+gaps[gaps.length>>1].toFixed(1),p99:+gaps[Math.floor(gaps.length*.99)].toFixed(1),most:+gaps.at(-1).toFixed(0),over25:gaps.filter(x=>x>25).length,over50:gaps.filter(x=>x>50).length}));
    await p.close();
  }
  await page.addInitScript(()=>{
    // The page's own work, wherever it is asked for: pictures, timers and messages.
    let own=0,deep=0;
    const timed=f=>function(...a) {if (deep) return f.apply(this,a);deep++;const t=performance.now();try {return f.apply(this,a);} finally {own+=performance.now()-t;deep--;}};
    const raf=window.requestAnimationFrame.bind(window),late=window.setTimeout.bind(window);
    window.requestAnimationFrame=f=>raf(timed(f));
    window.setTimeout=(f,...a)=>late(typeof f==='function'?timed(f):f,...a);
    const on=Object.getOwnPropertyDescriptor(Worker.prototype,'onmessage');
    Object.defineProperty(Worker.prototype,'onmessage',{...on,set(f) {on.set.call(this,typeof f==='function'?timed(f):f);}});
    const listen=EventTarget.prototype.addEventListener;
    for (const kind of [Worker,MessagePort]) kind.prototype.addEventListener=function(type,f,...a) {return listen.call(this,type,type==='message' && typeof f==='function'?timed(f):f,...a);};
    window.longs=[];
    new PerformanceObserver(l=>{for (const e of l.getEntries()) window.longs.push([e.startTime,e.duration]);}).observe({entryTypes:['longtask']});
    window.work=()=>{const ms=own;own=0;const s=window.chase?.stage,i=s?.renderer?.info;return [ms,i?.programs?.length ?? 0,i?.memory.geometries ?? 0,i?.memory.textures ?? 0,s?.world?.tiles.size ?? 0];};
    const posts=[];
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage:m=>posts.push([performance.now(),m]),addEventListener:(type,f)=>window.send=data=>f({data})}});
    window.posts=posts;window.ticks=[];
    let last=0;
    const tick=now=>{const s=window.chase?.state;const w=window.work();if (last && s) window.ticks.push([now,now-last,s,...w]);last=now;raf(tick);};
    raf(tick);
  });
  await page.goto(session.url.replace(/index\.html$/,'')+'simulator.html?mode=chase&qa'+(flag('sound')?'':'&sound=off')+'&quality='+arg('quality','high'),{timeout:180000});
  await page.waitForFunction(()=>window.chase?.setup.map,null,{timeout:120000});
  await page.evaluate(([a,b])=>{
    window.chase.setup.map.fly({lat:a[0],lon:a[1]},15);
    window.chase.setup.set('start',...a);window.chase.setup.set('target',...b);
  },[at,to].map(s=>s.split(',').map(Number)));
  await page.waitForSelector('.play:enabled,.setup .bad',{timeout:60000});
  console.log('route',await page.locator('.setup .status').textContent());
  const pressed=await page.evaluate(()=>{document.querySelector('.play').click();return performance.now();});
  // Only what the player sees moving counts: from the first state after loading.
  await page.waitForFunction(()=>!['setup','building','loading'].includes(window.chase.state),null,{timeout:900000,polling:50});
  await page.waitForFunction(()=>window.chase.state==='playing',null,{timeout:60000,polling:50});
  await page.evaluate(()=>{
    const {stage}=window.chase,gl=stage.renderer.getContext(),X=gl.getExtension('EXT_disjoint_timer_query_webgl2'),draw=stage.draw,open=[];
    window.card=[];
    let n=0;
    if (X) stage.draw=dt=>{
      while (open.length && gl.getQueryParameter(open[0][0],gl.QUERY_RESULT_AVAILABLE)) {
        const [q,at]=open.shift();
        if (!gl.getParameter(X.GPU_DISJOINT_EXT)) window.card.push([at,gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6]);
        gl.deleteQuery(q);
      }
      if (n++%4 || open.length>5) return draw(dt);
      const q=gl.createQuery();
      gl.beginQuery(X.TIME_ELAPSED_EXT,q);
      try {draw(dt);} finally {gl.endQuery(X.TIME_ELAPSED_EXT);open.push([q,performance.now()]);}
    };
  });
  const cdp=flag('profile')?await session.context.newCDPSession(page):null;
  if (cdp) {await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});await cdp.send('Profiler.start');}
  await page.evaluate(()=>{window.thrower=setInterval(()=>window.send({type:'shot',x:.5,y:.4,speed:11}),2500);});
  await page.waitForFunction(n=>{const p=window.ticks.find(t=>t[2]==='playing');return performance.now()-p[0]>n*1000 || window.chase.game?.result;},seconds,{timeout:120000,polling:200});
  if (cdp) {
    const {profile}=await cdp.send('Profiler.stop'),nodes=new Map(profile.nodes.map(n=>[n.id,n])),up=new Map();
    for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c,n.id);
    const name=n=>`${n.callFrame.functionName || 'anonymous'}:${n.callFrame.lineNumber+1}`,idle=n=>/^\((idle|program|root)\)$/.test(n.callFrame.functionName);
    let run=null,t=0;const runs=[];
    profile.samples.forEach((id,i)=>{
      const n=nodes.get(id),d=profile.timeDeltas[i]/1000;t+=d;
      if (idle(n)) {if (run) runs.push(run);run=null;return;}
      run ??= {at:t,ms:0,missing:0,self:new Map(),total:new Map()};
      if (d>6) run.missing+=d;
      run.ms+=d;
      run.self.set(name(n),(run.self.get(name(n)) ?? 0)+Math.min(d,1));
      const seen=new Set();
      for (let k=id;k;k=up.get(k)) {const s=name(nodes.get(k));if (!seen.has(s)) {seen.add(s);run.total.set(s,(run.total.get(s) ?? 0)+Math.min(d,1));}}
    });
    const best=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>`${k} ${v.toFixed(0)}`).join(', ');
    for (const r of runs.filter(r=>r.ms>30)) console.log(`work ${(r.at/1000).toFixed(1)}s ${r.ms.toFixed(0)} ms, missing ${r.missing.toFixed(0)} | self ${best(r.self,6)} | in ${best(r.total,16)}`);
  }
  const {ticks,posts,card,size,longs}=await page.evaluate(()=>({longs:window.longs,ticks:window.ticks,posts:window.posts,card:window.card.map(c=>c[1]).sort((a,b)=>a-b),size:[window.chase.stage.renderer.domElement.width,window.chase.stage.renderer.domElement.height]}));
  const first=ticks.findIndex(t=>!['setup','building','loading'].includes(t[2])),seen=ticks.slice(first).filter(t=>!['finished','setup'].includes(t[2])),gaps=seen.map(t=>t[1]).sort((a,b)=>a-b);
  const q=k=>gaps[Math.min(gaps.length-1,Math.floor(gaps.length*k))].toFixed(1),zero=seen[0][0];
  const report={size:size.join('x'),card:card.length?{pictures:card.length,median:+card[card.length>>1].toFixed(1),p95:+card[Math.floor(card.length*.95)].toFixed(1)}:null,load:Math.round((zero-pressed)/100)/10,pictures:gaps.length,median:q(.5),p95:q(.95),p99:q(.99),most:q(1),
    over25:gaps.filter(g=>g>25).length,over50:gaps.filter(g=>g>50).length,over100:gaps.filter(g=>g>100).length,
    // Whose they are: the page's own thread was busy for most of it, or not.
    own50:seen.filter(t=>t[3]>50).length,own25:seen.filter(t=>t[3]>25).length,ownMost:Math.round(Math.max(...seen.map(t=>t[3]))),
    worst:seen.map((t,i)=>[t,seen[i-1] ?? t]).filter(([t])=>t[1]>50).map(([t,b])=>`${((t[0]-zero)/1000).toFixed(1)}s ${t[2]} ${Math.round(t[1])}ms | own ${Math.round(t[3])} task ${Math.round(Math.max(0,...longs.filter(l=>l[0]+l[1]>t[0]-t[1]-2 && l[0]<t[0]).map(l=>l[1])))} | shaders +${t[4]-b[4]} shapes +${t[5]-b[5]} textures +${t[6]-b[6]} roads +${t[7]-b[7]}`),
    states:[...new Set(seen.map(t=>t[2]))].map(s=>`${s} ${((seen.find(t=>t[2]===s)[0]-zero)/1000).toFixed(1)}s`),
    posts:posts.map(([t,m])=>`${((t-zero)/1000).toFixed(1)}s ${m}`)};
  console.log(JSON.stringify(report,null,1));
  await writeFile(out+'/frames.json',JSON.stringify({report,ticks:seen}));
} finally {await session.close();}
