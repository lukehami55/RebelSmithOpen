// Highest speed with no late tiles: flies/drives fixed routes at several speeds, cold and warm, and records for every tile where its
// time went (slot wait, sources, evidence, turn wait, build, install), what was given up, what each worker decoded, and the network log.
// Same page function, emulated line and laptop as route.mjs; builds alternate per speed (and their order flips each pass).
// node tools/look/speed.mjs --dists A=dir,B=dir --routes iowa,suburb,highway --speeds 26,45,58,80,100 --cache cold|warm --cores 4 --passes 2 --out FILE.json
//   --live REGEX: addresses always asked of the real service (e.g. the NAIP photo servers)
//   --settle 1 (default) start once nothing is being made; --boost 1 (default) above-normal priority on a busy machine
// Tables: node work/p4-stream3/table.mjs FILE.json; per tile and per stage: node work/p4-stream3/analyse.mjs FILE.json --tiles
import {chromium} from 'playwright';
import {preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import {serve} from './survey-server.mjs';
import {PLACES} from './route-places.mjs';
import {confine,pretend} from './laptop.mjs';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const dists=arg('dists','A=work/dist-look').split(',').map(p=>{const i=p.indexOf('='),[name,spec]=[p.slice(0,i),p.slice(i+1)],[dir,extra='']=spec.split('@');return {name,dir:resolve(dir),extra};});
const ROUTES={
  iowa:{at:PLACES.iowa,kind:'straight'},
  suburb:{at:PLACES.naperville,kind:'straight'},
  highway:{at:[41.7674,-88.2055],kind:'car',road:true,bearing:0},
  // On foot (eye 2.2 m, a gentle weave), for frame times at walking speed: --speeds 1.5
  walk:{at:PLACES.naperville,kind:'car'},
};
const routes=arg('routes','iowa').split(','),speeds=arg('speeds','26,45,58,80,100').split(',').map(Number),cache=arg('cache','cold'),passes=Number(arg('passes','1'));
const cores=Number(arg('cores','4')),net=arg('net','50/40'),query=arg('query','quality=balanced'),metres=Number(arg('metres','2600'));
const secondsAt=speed=>Number(arg('seconds',''))||Math.max(30,Math.min(60,metres/speed));
// Which graphics adapter: DXGI is Windows only; elsewhere the browser picks.
const adapters=process.platform==='win32'?JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'})):[];
const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[arg('gpu','radeon')]) && !a.software);
const [mbps,rtt]=net.split('/').map(Number);
const survey=await serve({mbps,rtt,think:Number(arg('think','1')),live:arg('live','')});
// --boost 1 (default): the browser and the line run above normal priority, so other work on this machine takes what the game leaves, as on a laptop running only it.
const boost=arg('boost','1')==='1';
if (boost) os.setPriority(survey.pid,os.constants.priority.PRIORITY_ABOVE_NORMAL);
const confined=async(system,cores)=>{
  await confine(system,cores);
  if (boost) for (const p of (await system.send('SystemInfo.getProcessInfo')).processInfo) try {os.setPriority(p.id,os.constants.priority.PRIORITY_ABOVE_NORMAL);} catch {/* gone */}
};

// Processor seconds of the game's process (all its workers) and the graphics process.
const cpu=async system=>{const {processInfo}=await system.send('SystemInfo.getProcessInfo');return Object.fromEntries(['renderer','GPU'].map(type=>[type,processInfo.filter(p=>p.type===type).reduce((a,p)=>a+p.cpuTime,0)]));};
const less=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,+(a[k]-b[k]).toFixed(1)]));
async function session(dist,fn) {
  const server=await preview({logLevel:'error',build:{outDir:dist.dir},preview:{port:0,host:'127.0.0.1'}}),url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-precise-memory-info',...survey.args,...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
  const system=await browser.newBrowserCDPSession();
  await confined(system,cores);
  try {return await fn({browser,system,url});} finally {await browser.close();await server.close();}
}
async function fly({browser,system,url},context,dist,route,speed,measured=true) {
  const page=await context.newPage(),errors=new Map(),seconds=secondsAt(speed);
  await pretend(page,cores);
  page.on('console',m=>{if (m.type()==='error') {const t=m.text().slice(0,160);errors.set(t,(errors.get(t) ?? 0)+1);}});
  page.on('pageerror',e=>{errors.set(String(e.stack).slice(0,300),1);});
  await survey.reset();
  // A build's own query comes first, so `dir@at=lat,lon` moves its start (the game reads the first at=): e.g. the same row of tiles in two frames.
  await page.goto(`${url}?${dist.extra?dist.extra+'&':''}at=${route.at.join(',')}&qa=1&${query}`,{waitUntil:'domcontentloaded'});
  await confined(system,cores);
  const began=Date.now();
  await page.waitForFunction(()=>window.rebel,null,{timeout:60000});
  await page.waitForFunction(()=>window.rebel.state==='play',null,{timeout:600000,polling:100}).catch(()=>errors.set('never played',1));
  const arrival={ms:Date.now()-began,net:await survey.stats()};
  // --settle 1 (default): the flight starts once nothing is being made (at most 60 s), so it measures what a steady flight sustains,
  // not which leftover tiles of the arrival happen to hold the workers at its start.
  if (arg('settle','1')==='1') await page.waitForFunction(()=>!window.rebel.world.pending.size && !window.rebel.world.queue.length,null,{timeout:60000,polling:250}).catch(()=>{});
  const settled=Date.now()-began-arrival.ms;
  await page.waitForTimeout(3000);
  await survey.reset();
  const cpu0=await cpu(system);
  const flight=await page.evaluate(path,{kind:route.kind,speed,seconds,road:Boolean(route.road),bearing:route.bearing ?? null,measured,alt:arg('alt','')});
  const out={arrival,settled,flight,cpu:less(await cpu(system),cpu0),net:await survey.stats(),errors:[...errors]};
  await page.close();
  return out;
}

// Runs in the page.
// --alt A,B (perfaudit A): the drone's height above ground goes from A to B over the flight (a descent), instead of 55 m.
async function path({kind,speed,seconds,road,bearing,measured,alt}) {
  const [altA,altB]=alt?alt.split(',').map(Number):[55,55];
  const r=window.rebel,{world,horizon}=r,T=256,raf=()=>new Promise(requestAnimationFrame);
  const start=bearing!==null?(r.home ?? {x:0,z:0}):r.game.focus?{x:r.game.focus.x,z:r.game.focus.z}:{x:0,z:0},x0=start.x,z0=start.z;
  const legs={straight:t=>[speed*t,0],car:t=>[speed*t,40*Math.sin(t*speed/400)]};
  let line=legs[kind] ?? legs.straight;
  if (road) {
    const {byId}=world.network,heading=l=>{const [a,b]=l.points.slice(-2);return Math.atan2(b[2]-a[2],b[0]-a[0]);},begin=l=>Math.atan2(l.points[1][2]-l.points[0][2],l.points[1][0]-l.points[0][0]);
    const toward=l=>bearing===null || Math.cos(begin(l)-Math.atan2(-Math.cos(bearing*Math.PI/180),Math.sin(bearing*Math.PI/180)))>.7;
    let lane=world.network.lanes.filter(l=>l.points.length>1 && !l.from && l.speed>20 && toward(l)).sort((a,b)=>Math.hypot(a.points[0][0]-x0,a.points[0][2]-z0)-Math.hypot(b.points[0][0]-x0,b.points[0][2]-z0))[0];
    const pts=[],s=[];
    const add=(x,z)=>{const l=pts.at(-1);if (l && Math.hypot(x-l[0],z-l[1])<.5) return;s.push(l?s.at(-1)+Math.hypot(x-l[0],z-l[1]):0);pts.push([x,z]);};
    const grow=()=>{
      for (let k=0;lane && k<40;k++) {
        for (const p of lane.points) add(p[0],p[2]);
        const dir=heading(lane),nexts=lane.next.map(id=>byId.get(id)).filter(Boolean).map(l=>l.from?byId.get(l.next[0]) ?? l:l).filter(l=>l.points.length>1);
        if (!nexts.length) {lane=lane.next.length?lane:null;return;}
        const turn=l=>Math.abs(Math.atan2(Math.sin(begin(l)-dir),Math.cos(begin(l)-dir)));
        lane=nexts.sort((a,b)=>turn(a)-turn(b))[0];
      }
    };
    grow();
    const there=d=>{let i=1;while (i<s.length-1 && s[i]<d) i++;const k=Math.min(1,(d-s[i-1])/((s[i]-s[i-1]) || 1));return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*k,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*k];};
    if (pts.length>1) line=t=>{
      const d=speed*t;
      if (d>s.at(-1)-400 && lane) grow();
      if (d<=s.at(-1)) {const [a,b]=there(d);return [a-x0,b-z0];}
      const [a,b]=there(s.at(-1)),[c,e]=there(s.at(-1)-20),l=Math.hypot(a-c,b-e) || 1,x=a+(a-c)/l*(d-s.at(-1)),z=b+(b-e)/l*(d-s.at(-1));
      if (!lane) {const n=world.network.lanes.find(q=>q.speed>20 && !q.from && q.points.length>1 && Math.hypot(q.points[0][0]-x,q.points[0][2]-z)<40 && Math.cos(begin(q)-Math.atan2(b-e,a-c))>.8);if (n) {lane=n;add(x,z);grow();}}
      return [x-x0,z-z0];
    };
  }
  const at=t=>{const [a,b]=line(t);return [x0+a,z0+b];};
  const low=kind==='car',events=new Map(),frames=[],asked=new Map(),under=[],netlog=[];
  const seen=key=>{if (!events.has(key)) events.set(key,{});return events.get(key);};
  for (const [key,tile] of world.tiles) {const e=seen(key);e.first=-1;}
  let began=performance.now();
  const now=()=>(performance.now()-began)/1000;
  const gapOf=(x,z,key)=>{const [tx,tz]=key.split(',').map(Number);return Math.hypot(Math.max(tx*T-x,0,x-(tx+1)*T),Math.max(tz*T-z,0,z-(tz+1)*T));};
  const off=world.onTile((what,tile)=>{
    if (what==='remove') return;
    const e=seen(tile.key),t=now(),[x,z]=at(t);
    if (e.first===undefined) {e.first=t;e.gap=Math.round(gapOf(x,z,tile.key));e.timing={...tile.meta?.timing};e.trace=tile.trace;e.worker=tile.work?.worker;e.shelf=!tile.trace?.fetch;}
  });
  world.netLog=list=>netlog.push(...list);
  world.net.postMessage({type:'log'});
  const poll=setInterval(()=>world.net.postMessage({type:'log'}),1000);
  // The published build (75447c7) has no instrumentation: it flies with empty lists.
  for (const k of ['cancels','decodes','lags']) world[k]??=[];
  world.wantedAt??=new Map();
  const c0=world.cancels.length,d0=world.decodes.length,l0=world.lags.length;
  // Tiles built in stages (perfaudit A): their stage-3 log from here on, and how many staged tiles stood.
  const s0=world.stages?.log.length ?? 0,m0=world.stages?.made ?? 0,f0=world.stages?.forced ?? 0,k0=world.stages?.skipped ?? 0;
  let ground=null,last=performance.now();
  began=performance.now();
  const t0=Math.round(performance.timeOrigin+began);
  for (;;) {
    const t=now();
    if (t>seconds) break;
    const [x,z]=at(t),[ax,az]=at(t+.25),g=world.groundAt(x,z);
    if (g) ground=ground===null?g.y:ground+(g.y-ground)*.2;
    const yaw=Math.hypot(ax-x,az-z)>.2?Math.atan2(-(ax-x),-(az-z)):r.free.yaw;
    Object.assign(r.free,{on:true,x,z,y:(ground ?? 0)+(low?2.2:altA+(altB-altA)*Math.min(1,t/seconds)),yaw,pitch:low?-.03:-.22});
    const tile=world.tiles.get(`${Math.floor(x/T)},${Math.floor(z/T)}`);
    under.push(tile?1:0);
    for (const [k] of world.pending) if (!asked.has(k)) asked.set(k,t);
    await raf();
    const n=performance.now();
    frames.push(+(n-last).toFixed(1));last=n;
  }
  off();clearInterval(poll);
  world.net.postMessage({type:'log'});
  await new Promise(r=>setTimeout(r,300));
  world.netLog=null;
  if (!measured) return null;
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
    // Still being made at the end: how far it had got.
    const p=world.pending.get(key);
    tiles.push({key,enter,near,view,least:Math.round(least),asked:asked.get(key),...e,pendingStage:p?.stage,wantedAt:world.wantedAt.has(key)?(world.wantedAt.get(key)-(began-0))/1000:undefined});
  }
  // Everything else made during the flight (beyond 400 m of the route): what held the workers.
  const listed=new Set(tiles.map(t=>t.key)),others=[...events].filter(([k,e])=>!listed.has(k) && e.first>0).map(([key,e])=>({key,first:e.first,gap:e.gap,trace:e.trace,worker:e.worker,shelf:e.shelf,cpu:['plan','ground','buildings','garages','rooftop','industry','rural','streetscape','recreation','yards','water','props','vegetation','index'].reduce((a,k)=>a+(e.timing?.[k] ?? 0),0)}));
  return {kind,speed,seconds,t0,others,frames,under:under.filter(u=>!u).length/under.length,tiles,cancels:world.cancels.slice(c0),decodesFlight:world.decodes.slice(d0),decodesAll:world.decodes.slice(),
    lags:world.lags.slice(l0),netlog,latency:world.latency,work:world.work,failed:[...world.failed].length,workers:world.workers.length,
    stages:world.stages?{log:world.stages.log.slice(s0),made:world.stages.made-m0,forced:world.stages.forced-f0,skipped:world.stages.skipped-k0,staged:[...world.tiles.values()].filter(t=>t.rest).map(t=>({key:t.key,rest:t.rest}))}:null};
}

const q=(list,f)=>{const a=list.filter(Number.isFinite).sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(a.length*f))]:null;};
const one=v=>v===null?null:+v.toFixed(1);
function summary({arrival,flight,net:wire}) {
  const lead=(when)=>flight.tiles.filter(t=>t[when]!==null && t[when]>0.01).map(t=>t[when]-(t.first ?? flight.seconds+5));
  const entered=lead('enter'),near=lead('near'),view=lead('view');
  return {playable:one(arrival.ms/1000),over:one(flight.under*100),enter:{tiles:entered.length,late:entered.filter(v=>v<0).length},near150:{tiles:near.length,late:near.filter(v=>v<0).length,p10:one(q(near,.1))},
    view400:{tiles:view.length,late:view.filter(v=>v<0).length},cancelled:flight.cancels.length,frame:{p50:q(flight.frames,.5),p95:q(flight.frames,.95),worst:Math.max(...flight.frames)},
    net:{MB:one(wire.bytes/1e6),missed:wire.missed},cpu:arguments[0].cpu,errors:arguments[0].errors.length};
}
const all=[],out=arg('out','work/speed.json');
const save=async()=>{await mkdir(dirname(resolve(out)),{recursive:true});await writeFile(resolve(out),JSON.stringify(all));};
try {
  for (let pass=0;pass<passes;pass++) for (const name of routes) {
    const route=ROUTES[name],order=pass%2?[...dists].reverse():dists;
    if (cache==='warm') {
      // One context per build: flown once unmeasured over the longest stretch, then each speed in a fresh page with every cache full.
      for (const dist of order) await session(dist,async s=>{
        const context=await s.browser.newContext({viewport:{width:1600,height:900}});
        await fly(s,context,dist,route,Math.max(...speeds),false);
        for (const speed of speeds) {
          const result=await fly(s,context,dist,route,speed),sum=summary(result);
          all.push({dist:dist.name,pass,route:name,speed,cache,summary:sum,result});
          console.log(JSON.stringify({dist:dist.name,pass,route:name,speed,cache,...sum}));
          await save();
        }
      });
    } else {
      for (const speed of speeds) for (const dist of order) await session(dist,async s=>{
        const context=await s.browser.newContext({viewport:{width:1600,height:900}});
        const result=await fly(s,context,dist,route,speed),sum=summary(result);
        all.push({dist:dist.name,pass,route:name,speed,cache,summary:sum,result});
        console.log(JSON.stringify({dist:dist.name,pass,route:name,speed,cache,...sum}));
        await save();
      });
    }
  }
} finally {
  await save();
  survey.close();
}
process.exit(0);
