// route2.mjs: route.mjs + --mid (see the start line); kept in the repository by perfaudit A (from work/p4-finalq), with the --dists parser keeping a
// build's whole query (dir@a=b), a per-second log of what holds the workers' places (pendingLog), cancel reasons and failures, and no Windows-only calls off Windows.
// work/p4-finalq copy of work/p4-final/route.mjs: build order flips each pass. That file is a copy of tools/look/route.mjs: --heading DEG (compass) makes --road start on a lane heading that way, from the address itself,
// so two builds drive the same lanes. Otherwise identical.
// Flies or drives a fixed route in the real game and records when the ground ahead became usable.
// node tools/look/route.mjs --place philly --path straight --speed 58 --seconds 45 --dists A=dir,B=dir --out FILE.json
//   --net 50/40 (Mbit/s / ms round trip; default), --net live (real services), --net fast (disk, no delays)
//   --warm 1  flies it once unmeasured first, so every cache in the browser is full
//   --think 4  the photograph and elevation services at four times their usual slowness (a bad day)
//   --slow host=ms,...  --fail host=chance,...   make a service slow or failing (emulated nets only)
//   --boost 1  raises this browser's priority for the run: on a machine busy with other work the answers are then about the game
//   --gpu nvidia|radeon  --hover s (stand still first)  --arrive (stop after the world opens)  --passes N (A/B repeated)
//   --cores 4  the browser runs on four logical processors (a two-core laptop) and says so to the page
//   --road  the route follows the drivable network from the start (a freeway: start where one is) instead of a fixed shape
import {chromium} from 'playwright';
import {build,preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import {exec} from 'node:child_process';
import {serve} from './survey-server.mjs';
import {PLACES} from './route-places.mjs';
import {confine,pretend} from './laptop.mjs';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];},flag=n=>process.argv.includes('--'+n);
// A dist may carry its own query after '@' (A=dir@streets=old): one build, two modes.
const dists=arg('dists','A=work/dist-look').split(',').map(p=>{const i=p.indexOf('='),[name,spec]=[p.slice(0,i),p.slice(i+1)],[dir,extra='']=spec.split('@');return {name,dir:resolve(dir),extra};});
const place=arg('place','naperville'),at=PLACES[place] ?? place.split(',').map(Number),kind=arg('path','straight'),speed=Number(arg('speed',kind==='car'?'45':'58')),seconds=Number(arg('seconds','45'));
const net=arg('net','50/40'),passes=Number(arg('passes','1')),query=arg('query','quality=balanced');
// Which graphics adapter: DXGI is Windows only; elsewhere the browser picks.
const adapters=process.platform==='win32'?JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'})):[];
const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[arg('gpu','nvidia')]) && !a.software);
const [mbps,rtt]=net.includes('/')?net.split('/').map(Number):[0,0];
const survey=net==='live'?null:await serve({mbps,rtt,think:net==='fast'?0:Number(arg('think','1')),slow:arg('slow',''),fail:arg('fail',''),offline:flag('offline')});
if (survey && arg('boost','')) os.setPriority(survey.pid,os.constants.priority.PRIORITY_ABOVE_NORMAL);

async function fly(dist) {
  if (flag('build')) await build({logLevel:'error',build:{outDir:dist.dir,emptyOutDir:true}});
  const server=await preview({logLevel:'error',build:{outDir:dist.dir},preview:{port:0,host:'127.0.0.1'}}),url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-precise-memory-info','--js-flags=--expose-gc',...(survey?.args ?? []),...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
  const context=await browser.newContext({viewport:{width:1600,height:900}}),errors=new Map();
  const system=await browser.newBrowserCDPSession();
  await confine(system,Number(arg('cores','0')));
  // Processor seconds do not depend on how busy the machine is with other things.
  const cpu=async()=>{
    const {processInfo}=await system.send('SystemInfo.getProcessInfo');
    if (arg('boost','')) for (const p of processInfo) try {os.setPriority(p.id,os.constants.priority.PRIORITY_ABOVE_NORMAL);} catch {/* gone */}
    return Object.fromEntries(['renderer','GPU'].map(type=>[type,processInfo.filter(p=>p.type===type).reduce((a,p)=>a+p.cpuTime,0)]));
  };
  // Private memory of the game's own process and the graphics process, MB.
  const memory=async()=>{
    const {processInfo}=await system.send('SystemInfo.getProcessInfo'),out={};
    for (const type of ['renderer','GPU']) {
      const ids=processInfo.filter(p=>p.type===type).map(p=>p.id);
      out[type]=await new Promise(done=>exec(`powershell -NoProfile -Command "(Get-Process -Id ${ids.join(',')} -ErrorAction SilentlyContinue | Measure-Object PrivateMemorySize64 -Sum).Sum/1MB"`,(e,text)=>done(Math.round(Number(text) || 0))));
    }
    return out;
  };
  const less=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,+(a[k]-b[k]).toFixed(1)]));
  const open=async measured=>{
    const page=await context.newPage();
    await pretend(page,Number(arg('cores','0')));
    page.on('console',m=>{if (m.type()==='error') {const t=m.text().slice(0,160);errors.set(t,(errors.get(t) ?? 0)+1);}});
    page.on('pageerror',e=>{errors.set(String(e.stack).slice(0,300),1);});
    await survey?.reset();
    await page.goto(`${url}?at=${at.join(',')}&qa=1&${query}${dist.extra?'&'+dist.extra:''}`,{waitUntil:'domcontentloaded'});
    await confine(system,Number(arg('cores','0')));
    const began=Date.now(),cpu0=await cpu();
    await page.waitForFunction(()=>window.rebel,null,{timeout:60000});
    await page.waitForFunction(()=>window.rebel.state==='play',null,{timeout:600000,polling:100}).catch(()=>errors.set('never played',1));
    const arrival={ms:Date.now()-began,stats:await page.evaluate(()=>{const s=window.rebel.stats();return {sinceOpen:s.ms,tiles:s.tiles,patches:s.patches,latency:s.latency,timing:s.timing,arrival:null};}),net:await survey?.stats(),cpu:less(await cpu(),cpu0)};
    if (measured && flag('arrive')) {await page.close();return {arrival};}
    await page.waitForTimeout(Number(arg('hover','3'))*1000);
    await survey?.reset();
    const cpu1=await cpu(),used=[];
    let flying=true;
    (async()=>{while (flying && arg('memory','')) {used.push([Math.round((Date.now()-began)/1000),await memory().catch(()=>null)]);await new Promise(r=>setTimeout(r,20000));}})();
    const flight=await page.evaluate(route,{kind,speed,seconds,gl:flag('glerrors'),road:flag("road"),bearing:arg('heading','')===''?null:Number(arg('heading','')),mid:flag('mid')});
    flying=false;
    const out={arrival,flight,used,net:await survey?.stats(),cpu:less(await cpu(),cpu1),errors:[...errors]};
    if (measured && arg('shot','')) await page.screenshot({path:resolve(arg('shot','')+'-'+dist.name+'.png')});
    await page.close();
    return out;
  };
  try {
    if (arg('warm','')) await open(false);
    return await open(true);
  } finally {await browser.close();await server.close();}
}

// Runs in the page.
async function route({kind,speed,seconds,road,bearing,mid}) {
  const r=window.rebel,{world,horizon,renderer}=r,T=256,raf=()=>new Promise(requestAnimationFrame);
  const start0=bearing!==null?(r.home ?? {x:0,z:0}):r.game.focus?{x:r.game.focus.x,z:r.game.focus.z}:{x:0,z:0};
  // route2: --mid 1 starts at the address (home, or 0,0) moved to the middle of its tile row, so in every build the rows either side are 128 m off a straight path.
  const start=mid?{x:Math.floor((r.home?.x ?? 0)/T)*T+T/2,z:Math.floor((r.home?.z ?? 0)/T)*T+T/2}:start0,x0=start.x,z0=start.z;
  // Position at a time: same for every build. Heading east, north for the car's second leg.
  const legs={
    straight:t=>[speed*t,0],
    car:t=>[speed*t,40*Math.sin(t*speed/400)],
    turn:t=>{const R=420,a=speed*t/R,k=Math.floor(a/Math.PI),u=a-k*Math.PI;return [2*R*k+R*(1-Math.cos(u)),(k%2?1:-1)*R*Math.sin(u)];},
    reverse:t=>{const half=seconds*.45,d=t<half?speed*t:speed*Math.max(-half*.35,half-(t-half)*1);return [d,0];},
    uturn:t=>{const half=seconds*.4,R=60,turn=Math.PI*R/speed;if (t<half) return [speed*t,0];if (t<half+turn) {const a=(t-half)/turn*Math.PI;return [speed*half+R*Math.sin(a),R-R*Math.cos(a)];}return [speed*half-speed*(t-half-turn),2*R];},
    circle:t=>{const R=1100,a=speed*t/R;return [R*Math.sin(a),R-R*Math.cos(a)];},
    stopgo:t=>{const k=Math.floor(t/15),u=t-k*15;return [speed*(k*10+Math.min(10,u)),0];},
  };
  let path=legs[kind] ?? legs.straight;
  // Along the road: from the nearest fast lane, each next lane the straightest, laid as the tiles ahead arrive. Where the
  // network ahead is not here yet the route carries straight on, and bends back to the road when it comes.
  if (road) {
    const {byId}=world.network,heading=l=>{const [a,b]=l.points.slice(-2);return Math.atan2(b[2]-a[2],b[0]-a[0]);},start=l=>Math.atan2(l.points[1][2]-l.points[0][2],l.points[1][0]-l.points[0][0]);
    const toward=l=>bearing===null || Math.cos(start(l)-Math.atan2(-Math.cos(bearing*Math.PI/180),Math.sin(bearing*Math.PI/180)))>.7;
    let lane=world.network.lanes.filter(l=>l.points.length>1 && !l.from && l.speed>20 && toward(l)).sort((a,b)=>Math.hypot(a.points[0][0]-x0,a.points[0][2]-z0)-Math.hypot(b.points[0][0]-x0,b.points[0][2]-z0))[0];
    const pts=[],s=[];
    const add=(x,z)=>{const l=pts.at(-1);if (l && Math.hypot(x-l[0],z-l[1])<.5) return;s.push(l?s.at(-1)+Math.hypot(x-l[0],z-l[1]):0);pts.push([x,z]);};
    const grow=()=>{
      for (let k=0;lane && k<40;k++) {
        for (const p of lane.points) add(p[0],p[2]);
        const dir=heading(lane),nexts=lane.next.map(id=>byId.get(id)).filter(Boolean).map(l=>l.from?byId.get(l.next[0]) ?? l:l).filter(l=>l.points.length>1);
        if (!nexts.length) {lane=lane.next.length?lane:null;return;}
        const turn=l=>Math.abs(Math.atan2(Math.sin(start(l)-dir),Math.cos(start(l)-dir)));
        lane=nexts.sort((a,b)=>turn(a)-turn(b))[0];
      }
    };
    grow();
    const there=d=>{let i=1;while (i<s.length-1 && s[i]<d) i++;const k=Math.min(1,(d-s[i-1])/((s[i]-s[i-1]) || 1));return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*k,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*k];};
    if (pts.length>1) path=t=>{
      const d=speed*t;
      if (d>s.at(-1)-400 && lane) grow();
      if (d<=s.at(-1)) {const [a,b]=there(d);return [a-x0,b-z0];}
      const [a,b]=there(s.at(-1)),[c,e]=there(s.at(-1)-20),l=Math.hypot(a-c,b-e) || 1,x=a+(a-c)/l*(d-s.at(-1)),z=b+(b-e)/l*(d-s.at(-1));
      // Straight on into the unknown; the next lane found from there carries on.
      if (!lane) {const n=world.network.lanes.find(q=>q.speed>20 && !q.from && q.points.length>1 && Math.hypot(q.points[0][0]-x,q.points[0][2]-z)<40 && Math.cos(start(q)-Math.atan2(b-e,a-c))>.8);if (n) {lane=n;add(x,z);grow();}}
      return [x-x0,z-z0];
    };
  }
  const at=t=>{const [a,b]=path(t);return [x0+a,z0+b];};
  const low=kind==='car',events=new Map(),frames=[],long=[],asked=new Map(),under=[];
  const seen=key=>{if (!events.has(key)) events.set(key,{});return events.get(key);};
  // Everything already standing counts as ready from the start.
  for (const [key,tile] of world.tiles) {const e=seen(key);e.first=-1;if (tile.complete!==false) e.full=-1;}
  for (const key of horizon.patches.keys()) if (key.startsWith('0:')) seen('h'+key).first=-1;
  let began=performance.now();
  const now=()=>(performance.now()-began)/1000;
  const gapOf=(x,z,key)=>{const [tx,tz]=key.split(',').map(Number);return Math.hypot(Math.max(tx*T-x,0,x-(tx+1)*T),Math.max(tz*T-z,0,z-(tz+1)*T));};
  const off=world.onTile((what,tile)=>{
    if (what==='remove') return;
    const e=seen(tile.key),t=now(),[x,z]=at(t);
    if (e.first===undefined) {e.first=t;e.gap=Math.round(gapOf(x,z,tile.key));e.timing={...tile.meta?.timing};e.trace=tile.trace;}
    if (tile.complete!==false && e.full===undefined) {e.full=t;e.gapFull=Math.round(gapOf(x,z,tile.key));e.timing={...e.timing,...tile.meta?.timing};e.trace=tile.trace ?? e.trace;}
  });
  const watch=new PerformanceObserver(list=>{for (const e of list.getEntries()) long.push([+(((e.startTime-began)/1000).toFixed(2)),Math.round(e.duration)]);});
  try {watch.observe({type:'longtask'});} catch {/* unsupported */}
  const heap0=performance.memory?.usedJSHeapSize ?? 0,mem=[];
  let last=performance.now(),ground=null,cancelled=0;
  const c0A=world.cancels?.length ?? 0,f0A=world.failedLog?.length ?? 0;
  const pendingBefore=new Set();
  let pendingAt=null;const pendingLog=[];
  began=performance.now();
  for (;;) {
    const t=now();
    if (t>seconds) break;
    const [x,z]=at(t),[ax,az]=at(t+.25),g=world.groundAt(x,z);
    if (g) ground=ground===null?g.y:ground+(g.y-ground)*.2;
    const yaw=Math.hypot(ax-x,az-z)>.2?Math.atan2(-(ax-x),-(az-z)):r.free.yaw;
    Object.assign(r.free,{on:true,x,z,y:(ground ?? 0)+(low?2.2:55),yaw,pitch:low?-.03:-.22});
    const key=`${Math.floor(x/T)},${Math.floor(z/T)}`,tile=world.tiles.get(key),hk=`h0:${Math.floor(x/1024)},${Math.floor(z/1024)}`;
    under.push([tile?(tile.complete===false?1:2):0,g?1:0]);
    for (const k of horizon.patches.keys()) if (k.startsWith('0:') && !events.has('h'+k)) seen('h'+k).first=t;
    for (const [k,p] of world.pending) {if (!asked.has(k)) asked.set(k,t);pendingBefore.add(k);}
    for (const k of pendingBefore) if (!world.pending.has(k)) {pendingBefore.delete(k);if (!world.tiles.has(k) && !world.queue?.some(q=>q.key===k)) cancelled++;}
    await raf();
    const n=performance.now();
    frames.push(+(n-last).toFixed(1));last=n;
    // perfaudit A: what holds the workers' places, each second: [t, x, [[key, stage, worker, ahead m, aside m, way]...], wanted open count].
    if (t-(pendingAt ?? -9)>=1) {pendingAt=t;pendingLog.push([+t.toFixed(1),Math.round(x),[...world.pending.values()].map(p=>{const cx=(p.tx+.5)*T,cz=(p.tz+.5)*T;return [p.key,p.stage,p.worker,Math.round(((cx-x)*(ax-x)+(cz-z)*(az-z))/(Math.hypot(ax-x,az-z) || 1)),Math.round(Math.abs((cx-x)*(az-z)-(cz-z)*(ax-x))/(Math.hypot(ax-x,az-z) || 1)),p.way ?? null];})]);}
    if (frames.length%120===0) mem.push([+t.toFixed(1),Math.round((performance.memory?.usedJSHeapSize ?? 0)/1e6),renderer.info.memory.geometries,renderer.info.memory.textures,world.tiles.size]);
  }
  off();watch.disconnect();
  // When the route first reaches each tile, and how near it passes.
  const samples=[];
  for (let t=0;t<=seconds;t+=.05) samples.push([t,...at(t)]);
  const span=samples.reduce((b,[,x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
  const tiles=[];
  for (let tz=Math.floor((span[1]-400)/T);tz<=Math.floor((span[3]+400)/T);tz++) for (let tx=Math.floor((span[0]-400)/T);tx<=Math.floor((span[2]+400)/T);tx++) {
    const key=`${tx},${tz}`,e=events.get(key) ?? {};
    let enter=null,near=null,view=null,least=Infinity;
    for (const [t,x,z] of samples) {
      const gap=gapOf(x,z,key);
      least=Math.min(least,gap);
      if (gap===0) enter??=t;
      if (gap<150) near??=t;
      if (gap<400) view??=t;
    }
    if (least>400) continue;
    tiles.push({key,enter,near,view,least:Math.round(least),asked:asked.get(key),...e});
  }
  const gl=renderer.getContext(),glError=gl.getError();
  return {kind,speed,seconds,frames,long,under:{none:under.filter(u=>!u[0]).length/under.length,basic:under.filter(u=>u[0]===1).length/under.length,full:under.filter(u=>u[0]===2).length/under.length,nofloor:under.filter(u=>!u[1]).length/under.length},
    pendingLog,tiles,cancelled,cancels:(world.cancels ?? []).slice(c0A),failedLog:(world.failedLog ?? []).slice(f0A),latency:world.latency,heap0:Math.round(heap0/1e6),mem,glError,failed:[...world.failed].length,route:world.trace?.() ?? null,
    patches:[...events].filter(([k])=>k[0]==='h').length,installed:[...events].filter(([k,e])=>k[0]!=='h' && e.first>=0).length,completed:[...events].filter(([k,e])=>k[0]!=='h' && e.full>=0).length,
    timing:stages([...events].filter(([k,e])=>k[0]!=='h' && e.timing && e.full>0).map(([,e])=>e.timing))};
  function stages(list) {
    const by={};
    for (const t of list) for (const [k,v] of Object.entries(t)) if (typeof v==='number') (by[k] ??=[]).push(v);
    return Object.fromEntries(Object.entries(by).map(([k,v])=>{v.sort((a,b)=>a-b);return [k,{p50:v[v.length>>1],p90:v[Math.floor(v.length*.9)],mean:Math.round(v.reduce((a,b)=>a+b,0)/v.length)}];}));
  }
}

const q=(list,f)=>{const a=list.filter(Number.isFinite).sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(a.length*f))]:null;};
const one=v=>v===null?null:+v.toFixed(1);
function summary(result) {
  const {arrival,flight,net:wire}=result;
  const s={playable:one(arrival.ms/1000),arrivalMB:arrival.net?one(arrival.net.bytes/1e6):undefined,arrivalRequests:arrival.net?.requests,arrivalCpu:arrival.cpu};
  if (!flight) return s;
  // Seconds between a tile being ready and the route getting there. Never ready counts as the end of the run.
  const lead=(which,when)=>flight.tiles.filter(t=>t[when]!==null && t[when]>0.01).map(t=>t[when]-(t[which] ?? flight.seconds+5));
  const entered=lead('first','enter'),full=lead('full','enter'),near=lead('first','near'),nearFull=lead('full','near');
  const ahead=flight.tiles.filter(t=>t.first>=0 && t.enter!==null && t.enter>0);
  return Object.assign(s,{over:{nothing:one(flight.under.none*100),basic:one(flight.under.basic*100),complete:one(flight.under.full*100),noFloor:one(flight.under.nofloor*100)},
    enter:{tiles:entered.length,late:entered.filter(v=>v<0).length,p5:one(q(entered,.05)),p50:one(q(entered,.5)),lateFull:full.filter(v=>v<0).length,p50Full:one(q(full,.5))},
    near150:{tiles:near.length,late:near.filter(v=>v<0).length,p50:one(q(near,.5)),lateFull:nearFull.filter(v=>v<0).length,p50Full:one(q(nearFull,.5))},
    gapAtInstall:{p10:q(ahead.map(t=>t.gap),.1),p50:q(ahead.map(t=>t.gap),.5)},
    perSecond:{usable:one(flight.installed/flight.seconds),complete:one(flight.completed/flight.seconds)},cancelled:flight.cancelled,latency:one(flight.latency),
    frame:{p50:q(flight.frames,.5),p95:q(flight.frames,.95),p99:q(flight.frames,.99),over33:flight.frames.filter(f=>f>33.4).length,over100:flight.frames.filter(f=>f>100).length,n:flight.frames.length,worst:Math.max(...flight.frames)},
    long:{n:flight.long.length,ms:flight.long.reduce((a,b)=>a+b[1],0)},cpu:result.cpu,glError:flight.glError,failed:flight.failed,patches:flight.patches,
    net:wire?{MB:one(wire.bytes/1e6),requests:wire.requests,aborted:wire.aborted,failed:wire.failed,missed:wire.missed}:undefined,
    timing:Object.fromEntries(Object.entries(flight.timing).map(([k,v])=>[k,v.p50])),errors:result.errors});
}
const all=[];
try {
  for (let pass=0;pass<passes;pass++) for (const dist of (pass%2?[...dists].reverse():dists)) {
    const result=await fly(dist),s=summary(result);
    all.push({dist:dist.name,pass,place,kind,speed,net,summary:s,result});
    console.log(JSON.stringify({dist:dist.name,pass,place,kind,speed,net,...s}));
  }
} finally {
  if (arg('out','')) {await mkdir(dirname(resolve(arg('out'))),{recursive:true});await writeFile(resolve(arg('out')),JSON.stringify(all));}
  survey?.close();
}
process.exit(0);
