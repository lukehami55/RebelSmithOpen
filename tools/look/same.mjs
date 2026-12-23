// Is one place one world? Loads it several times from cold and compares what every tile decided.
// node tools/look/same.mjs --place philly --loads 3 --dists A=dir,B=dir --out FILE.json
//   --net 50/40 | fast | live     --jitter 1 (default): the services answer in another order each time
//   --fail host=chance,...        some requests are refused, at random (emulated nets only)
//   --radius 384                  compare tiles this near the address   --limit 240 (s a load may take)
import {chromium} from 'playwright';
import {preview} from 'vite';
import os from 'node:os';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {serve} from './survey-server.mjs';
import {PLACES} from './route-places.mjs';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const dists=arg('dists','A=work/dist-look').split(',').map(p=>{const [name,dir]=p.split('=');return {name,dir:resolve(dir)};});
const names=arg('place','naperville').split('+'),loads=Number(arg('loads','3')),net=arg('net','50/40'),limit=Number(arg('limit','240')),radius=Number(arg('radius','384'));
const [mbps,rtt]=net.includes('/')?net.split('/').map(Number):[0,0];
const survey=net==='live'?null:await serve({mbps,rtt,think:net==='fast'?.05:1,jitter:arg('jitter','1')==='1',fail:arg('fail',''),slow:arg('slow','')});
if (survey && arg('boost','')) os.setPriority(survey.pid,os.constants.priority.PRIORITY_ABOVE_NORMAL);

// In the page: what each tile decided, as short text per subject.
function decisions(radius) {
  const r=window.rebel,out={};
  const hash=list=>{let h=2166136261;for (const t of list) for (let i=0;i<t.length;i++) {h^=t.charCodeAt(i);h=Math.imul(h,16777619);}return `${list.length}:${(h>>>0).toString(36)}`;};
  const at=v=>Number.isFinite(v)?(Math.round(v*5)/5).toFixed(1):'-',spot=(x,z)=>at(x)+','+at(z);
  const H=r.home ?? {x:0,z:0},gap=(tx,tz)=>Math.hypot(Math.max(tx*256-H.x,0,H.x-(tx+1)*256),Math.max(tz*256-H.z,0,H.z-(tz+1)*256));
  for (const t of r.world.tiles.values()) {
    if (gap(t.tx,t.tz)>radius) continue;
    const m=t.meta,say={};
    say.lanes=hash([...(m.lanes ?? []),...(m.links ?? [])].map(l=>`${l.id} ${l.control} ${l.points.map(p=>spot(p[0],p[2])).join(' ')}`).sort());
    say.lots=hash([`${m.stalls ?? ''}`,...t.packets.filter(p=>/^(lot|paint|driveAsphalt|driveConcrete)$/.test(p.material)).map(p=>p.material+p.index.length)]);
    say.buildings=hash(t.colliders.filter(c=>c.kind==='building' || /^b:/.test(c.id ?? '')).map(c=>c.ring?`${c.ring.map(p=>spot(...p)).join(' ')} ${at(c.y1-c.y0)}`:spot(c.x,c.z)).sort());
    say.recreation=hash(Object.entries(m.decisions ?? {}).map(([k,v])=>k+JSON.stringify(v)).sort());
    say.water=hash([JSON.stringify(m.waterBodies ?? null,(k,v)=>typeof v==='number'?Math.round(v*5)/5:ArrayBuffer.isView(v)?hash([Array.from(v,q=>Math.round(q*5)).join(' ')]):v) ?? '']);
    say.trees=hash(t.instances.filter(p=>p.kind.startsWith('veg:')).flatMap(p=>Array.from({length:p.count},(_,k)=>p.kind+spot(p.data[k*12],p.data[k*12+2]))).sort());
    say.pieces=hash(t.instances.filter(p=>!p.kind.startsWith('veg:')).flatMap(p=>Array.from({length:p.count},(_,k)=>p.kind+spot(p.data[k*12],p.data[k*12+2]))).sort());
    // Close detail is at rest (no arrays) until the player is near it: when it opens is no decision.
    say.ground=hash(t.packets.filter(p=>!p.fade).map(p=>`${p.material} ${p.index.length}`).sort());
    say.cover=hash([String(t.cover?.data?.reduce?.((a,b,i)=>(a+b*(i%251))%1e9,0))]);
    const kinds={};
    for (const p of t.instances) kinds[p.kind]=hash(Array.from({length:p.count},(_,k)=>Array.from(p.data.subarray(k*12,k*12+8),at).join(' ')).sort());
    for (const p of t.packets) if (!p.fade) kinds[`mesh ${p.material}`]=(kinds[`mesh ${p.material}`] ?? '')+' '+p.index.length;
    out[t.key]={say,kinds,counts:{lanes:(m.lanes ?? []).length,buildings:t.colliders.filter(c=>c.kind==='building').length,trees:t.instances.filter(p=>p.kind.startsWith('veg:')).reduce((a,p)=>a+p.count,0)},
      from:m.sources ?? {ground:m.dem,photos:'?',points:m.timing?.lidarError?`failed: ${m.timing.lidarError}`:'?',lacks:(m.errors ?? []).join('; ')}};
  }
  return {tiles:out,lanes:r.world.network.lanes.length,failed:[...r.world.failed].map(([k,f])=>[k,f.count,String(f.message).slice(0,90)])};
}

async function load(dist,at) {
  const server=await preview({logLevel:'error',build:{outDir:dist.dir},preview:{port:0,host:'127.0.0.1'}});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(survey?.args ?? [])]});
  try {
    const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage(),system=await browser.newBrowserCDPSession(),began=Date.now();
    if (arg('boost','')) for (const p of (await system.send('SystemInfo.getProcessInfo')).processInfo) try {os.setPriority(p.id,-7);} catch {/* gone */}
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/index.html?at=${at.join(',')}&qa=1&quality=balanced`,{waitUntil:'domcontentloaded'});
    if (arg('boost','')) for (const p of (await system.send('SystemInfo.getProcessInfo')).processInfo) try {os.setPriority(p.id,-7);} catch {/* gone */}
    await page.waitForFunction(()=>window.rebel?.state==='play',null,{timeout:limit*1000,polling:500}).catch(()=>{});
    const played=(Date.now()-began)/1000;
    // Everything asked for has come, or the time is up.
    await page.waitForFunction(radius=>{
      const w=window.rebel.world;
      const H=window.rebel.home ?? {x:0,z:0};
      for (const key of w.needed(H.x,H.z)) {const [tx,tz]=key.split(',').map(Number);if (Math.hypot(Math.max(tx*256-H.x,0,H.x-(tx+1)*256),Math.max(tz*256-H.z,0,H.z-(tz+1)*256))<=radius && !w.tiles.has(key)) return false;}
      return true;
    },radius,{timeout:Math.max(1000,limit*1000-(Date.now()-began)),polling:500}).catch(()=>{});
    return {played:+played.toFixed(1),...await page.evaluate(decisions,radius)};
  } finally {await browser.close();await server.close();}
}

/** Tiles and subjects on which the loads disagree, and which sources differ with them. */
function compare(list) {
  const keys=[...new Set(list.flatMap(l=>Object.keys(l.tiles)))].sort(),subjects={},differ=[];
  let missing=0;
  for (const key of keys) {
    const held=list.map(l=>l.tiles[key]);
    if (held.some(h=>!h)) {missing++;differ.push({key,what:['absent in '+held.map((h,i)=>h?'':i+1).filter(Boolean).join(',')],why:''});continue;}
    const what=Object.keys(held[0].say).filter(s=>new Set(held.map(h=>h.say[s])).size>1);
    for (const s of what) subjects[s]=(subjects[s] ?? 0)+1;
    const why=Object.keys(held[0].from).filter(s=>new Set(held.map(h=>h.from[s])).size>1).map(s=>`${s}: ${held.map(h=>h.from[s] || 'all').join(' | ')}`);
    const kinds=[...new Set(held.flatMap(h=>Object.keys(h.kinds)))].filter(k=>new Set(held.map(h=>h.kinds[k])).size>1);
    if (what.length) differ.push({key,what,kinds,values:Object.fromEntries(kinds.slice(0,12).map(k=>[k,held.map(h=>String(h.kinds[k]).slice(0,300))])),why:why.join('; ') || 'same sources',counts:held.map(h=>h.counts)});
  }
  return {tiles:keys.length,same:keys.length-differ.length,missing,subjects,differ};
}

const all=[];
for (const name of names) for (const dist of dists) {
  const at=PLACES[name] ?? name.split(',').map(Number),list=[];
  for (let i=0;i<loads;i++) list.push(await load(dist,at));
  const c=compare(list);
  all.push({place:name,dist:dist.name,loads:list.map(l=>({played:l.played,lanes:l.lanes,failed:l.failed})),...c});
  console.log(`${name} ${dist.name}: ${c.same} of ${c.tiles} tiles the same in ${loads} loads${c.missing?`, ${c.missing} absent in some`:''}; differ by ${JSON.stringify(c.subjects)}; lanes ${list.map(l=>l.lanes).join('/')}; playable ${list.map(l=>l.played).join('/')} s; still failing ${list.map(l=>l.failed.length).join('/')}`);
  for (const d of c.differ.slice(0,6)) console.log(`   ${d.key} ${d.what.join(',')} [${(d.kinds ?? []).slice(0,6).join(' ')}] <- ${d.why}${d.counts?' '+JSON.stringify(d.counts):''}`);
}
if (arg('out','')) {await mkdir(dirname(resolve(arg('out'))),{recursive:true});await writeFile(resolve(arg('out')),JSON.stringify(all,null,1));}
survey?.close();
process.exit(all.every(a=>a.same===a.tiles)?0:1);
