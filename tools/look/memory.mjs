// Where the memory goes after a flight: every process, every worker's heap and array buffers, and the browser's own
// account (memory-infra) of the renderer.
// node tools/look/memory.mjs --place philly --speed 58 --seconds 180 --dists A=dir,B=dir --out FILE.json [--gpu nvidia] [--dump 1]
//   [--snapshot tile]  heap snapshots of the first worker of that kind are summed by constructor (slow)
import {chromium} from 'playwright';
import {preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {execFileSync,execSync} from 'node:child_process';
import {serve} from './survey-server.mjs';
import {PLACES} from './route-places.mjs';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const dists=arg('dists','A=work/dist-look').split(',').map(p=>{const [name,dir]=p.split('=');return {name,dir:resolve(dir)};});
const place=arg('place','philly'),at=PLACES[place] ?? place.split(',').map(Number),speed=Number(arg('speed','58')),seconds=Number(arg('seconds','180')),query=arg('query','quality=balanced');
const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[arg('gpu','nvidia')]) && !a.software);
const [mbps,rtt]=arg('net','50/40').split('/').map(Number);
const survey=await serve(arg('net','50/40')==='fast'?{mbps:0,rtt:0,think:0}:{mbps,rtt,think:1});

/** A line to the browser's own debugger: the page, and the workers under it. */
async function debug(port,pageUrl) {
  const {webSocketDebuggerUrl}=await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(),ws=new WebSocket(webSocketDebuggerUrl);
  await new Promise(r=>{ws.onopen=r;});
  let id=0;
  const waiting=new Map(),workers=new Map(),listeners=[];
  ws.onmessage=({data})=>{
    const m=JSON.parse(data);
    if (m.id) {waiting.get(m.id)?.(m);waiting.delete(m.id);return;}
    if (m.method==='Target.attachedToTarget' && m.params.targetInfo.type==='worker') {
      workers.set(m.params.sessionId,m.params.targetInfo);
      send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true},m.params.sessionId);
    }
    if (m.method==='Target.detachedFromTarget') workers.delete(m.params.sessionId);
    for (const f of listeners) f(m);
  };
  const send=(method,params={},sessionId)=>new Promise((done,fail)=>{const n=++id;waiting.set(n,m=>m.error?fail(new Error(method+': '+m.error.message)):done(m.result));ws.send(JSON.stringify({id:n,method,params,...(sessionId?{sessionId}:{})}));});
  let target=null;
  for (let k=0;k<40 && !target;k++) {
    target=(await send('Target.getTargets')).targetInfos.find(t=>t.type==='page' && t.url.startsWith(pageUrl.replace(/index\.html$/,'')));
    if (!target) await new Promise(r=>setTimeout(r,250));
  }
  const {sessionId:page}=await send('Target.attachToTarget',{targetId:target.targetId,flatten:true});
  await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true},page);
  return {send,page,workers,on:f=>listeners.push(f),close:()=>ws.close()};
}

async function infra(line) {
  const events=[];
  let over;
  const done=new Promise(r=>{over=r;});
  line.on(m=>{if (m.method==='Tracing.dataCollected') events.push(...m.params.value);if (m.method==='Tracing.tracingComplete') over();});
  await line.send('Tracing.start',{traceConfig:{includedCategories:['disabled-by-default-memory-infra'],excludedCategories:['*'],memoryDumpConfig:{triggers:[]}},transferMode:'ReportEvents'});
  await line.send('Tracing.requestMemoryDump',{levelOfDetail:'detailed'}).catch(e=>console.error(e.message));
  await line.send('Tracing.end');
  await done;
  const byPid=new Map(),names=new Map();
  for (const e of events) {
    if (e.name==='process_name') names.set(e.pid,e.args.name);
    const a=e.args?.dumps;
    if (!a) continue;
    const p=byPid.get(e.pid) ?? {pid:e.pid,allocators:{},totals:null};
    byPid.set(e.pid,p);
    if (a.process_totals) p.totals=a.process_totals;
    Object.assign(p.allocators,a.allocators);
  }
  for (const p of byPid.values()) p.name=names.get(p.pid);
  const size=d=>parseInt(d?.attrs?.effective_size?.value ?? d?.attrs?.size?.value ?? '0',16)/1e6;
  return [...byPid.values()].map(p=>({pid:p.pid,name:p.name,private:p.totals?.private_footprint_bytes?parseInt(p.totals.private_footprint_bytes,16)/1e6:null,
    list:Object.entries(p.allocators).map(([k,d])=>[k,Math.round(size(d)*10)/10]).filter(([k,v])=>v>=2 && !/pool|^global/.test(k)).sort((a,b)=>b[1]-a[1])}));
}

async function snapshot(line,session) {
  const chunks=[];
  line.on(m=>{if (m.method==='HeapProfiler.addHeapSnapshotChunk' && m.sessionId===session) chunks.push(m.params.chunk);});
  await line.send('HeapProfiler.enable',{},session);
  await line.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false,captureNumericValue:false},session);
  const s=JSON.parse(chunks.join('')),{node_fields:f,node_types:t,edge_fields:ef,edge_types:et}=s.snapshot.meta,n=f.length,e=ef.length,it=f.indexOf('type'),iname=f.indexOf('name'),is=f.indexOf('self_size'),ic=f.indexOf('edge_count'),count=s.nodes.length/n;
  const by=new Map(),from=new Int32Array(count).fill(-1),edge=new Int32Array(count),type=k=>t[0][s.nodes[k*n+it]],name=k=>s.strings[s.nodes[k*n+iname]];
  for (let k=0,q=0;k<count;k++) for (let c=s.nodes[k*n+ic];c--;q+=e) {
    const to=s.edges[q+2]/n;
    // Weak links keep nothing.
    if (et[0][s.edges[q]]==='weak' || from[to]>=0 && type(from[to])!=='synthetic') continue;
    from[to]=k;edge[to]=q;
  }
  const label=k=>{const q=edge[k],kind=et[0][s.edges[q]],v=s.edges[q+1];return kind==='element'?'[]':kind==='hidden'?'#':s.strings[v].replace(/^\d+$/,'#');},into=new Map();
  for (let k=0;k<count;k++) {
    const size=s.nodes[k*n+is],kind=type(k),label0=kind==='string' || kind==='concatenated string'?'(string)':kind==='array'?'(array)':kind==='code'?'(code)':kind==='number'?'(number)':name(k).slice(0,60),key=`${kind}:${label0}`,v=by.get(key) ?? [0,0];
    v[0]++;v[1]+=size;by.set(key,v);
    if (name(k)!=='system / JSArrayBufferData' || size<400) continue;
    const path=[];
    for (let up=k,d=0;d<11 && from[up]>=0;d++) {const l=label(up);up=from[up];if (d>1 && !/^(backing_store|buffer|#|elements|properties|table|context|value)$/.test(l)) path.push(l);if (path.length>6) break;}
    const p=(size<1400?'~1k ':'')+path.join(' < '),w=into.get(p) ?? [0,0];
    w[0]++;w[1]+=size;into.set(p,w);
  }
  const top=(m,c)=>[...m].sort((a,b)=>b[1][1]-a[1][1]).slice(0,c).map(([k,[q,b]])=>`${(b/1e6).toFixed(1)} MB ${q} ${k}`);
  return {kinds:top(by,25),arrays:top(into,40)};
}

async function fly(dist) {
  const server=await preview({logLevel:'error',build:{outDir:dist.dir},preview:{port:0,host:'127.0.0.1'}}),url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
  const port=9300+Math.floor(Math.random()*500);
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-precise-memory-info',`--remote-debugging-port=${port}`,...survey.args,...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
  const system=await browser.newBrowserCDPSession(),context=await browser.newContext({viewport:{width:1600,height:900}}),page=await context.newPage();
  const errors=new Map();
  page.on('pageerror',e=>errors.set(String(e.stack).slice(0,200),1));
  const memory=async()=>{
    const {processInfo}=await system.send('SystemInfo.getProcessInfo'),out={};
    for (const type of ['renderer','GPU','browser']) {
      const ids=processInfo.filter(p=>p.type===type).map(p=>p.id);
      out[type]=Math.round(Number(execSync(`powershell -NoProfile -Command "(Get-Process -Id ${ids.join(',')} -ErrorAction SilentlyContinue | Measure-Object PrivateMemorySize64 -Sum).Sum/1MB"`).toString()) || 0);
    }
    return out;
  };
  try {
    await page.goto(`${url}?at=${at.join(',')}&qa=1&${query}`,{waitUntil:'domcontentloaded'});
    const line=await debug(port,url);
    const began=Date.now();
    await page.waitForFunction(()=>window.rebel?.state==='play',null,{timeout:300000,polling:200});
    const playable=(Date.now()-began)/1000,track=[['open',await memory()]];
    if (seconds>0) {
      const done=page.evaluate(async({speed,seconds})=>{
        const r=window.rebel,x0=r.game.focus?.x ?? 0,z0=r.game.focus?.z ?? 0,began=performance.now(),frames=[];
        let ground=null,last=began;
        for (;;) {
          const t=(performance.now()-began)/1000;
          if (t>seconds) break;
          // Out and back on a wide oval, so the cached services' ground is enough.
          const R=1100,a=speed*t/R,x=x0+R*Math.sin(a),z=z0+R-R*Math.cos(a),g=r.world.groundAt(x,z);
          if (g) ground=ground===null?g.y:ground+(g.y-ground)*.2;
          Object.assign(r.free,{on:true,x,z,y:(ground ?? 0)+55,yaw:-a-Math.PI/2,pitch:-.22});
          await new Promise(requestAnimationFrame);
          const n=performance.now();frames.push(n-last);last=n;
        }
        return frames;
      },{speed,seconds});
      let over=false;
      done.finally(()=>{over=true;});
      while (!over) {await Promise.race([done,new Promise(r=>setTimeout(r,25000))]);track.push([Math.round((Date.now()-began)/1000),await memory()]);}
    }
    await page.waitForTimeout(4000);
    const result={dist:dist.name,place,playable,track,after:await memory(),isolates:[],stats:null};
    result.page=await page.evaluate(()=>{
      const r=window.rebel,by={},out={},add=(k,b)=>{out[k]=(out[k] ?? 0)+b/1e6;},seen=new Set();
      const bytes=(v,name,depth=0)=>{
        if (!v || typeof v!=='object' || seen.has(v) || depth>6) return;
        if (ArrayBuffer.isView(v)) {if (!seen.has(v.buffer)) {seen.add(v.buffer);add(name,v.buffer.byteLength);}return;}
        seen.add(v);
        if (v instanceof Map) {for (const x of v.values()) bytes(x,name,depth+1);return;}
        if (Array.isArray(v)) {if (v.length && typeof v[0]!=='object') return;for (const x of v) bytes(x,name,depth+1);return;}
        if (v.isObject3D || v.isMaterial || v.isTexture) return;
        for (const x of Object.values(v)) bytes(x,name,depth+1);
      };
      const tally=(list,name)=>{
        for (const t of list) {
          for (const m of t.meshes) {
            const part=`${name}:${m.material}${m.fade?' near '+m.fade[1]:''}`,size=a=>a?.byteLength ?? 0;
            (by[part] ??=[0,0,0])[0]+=size(m.position)/12;by[part][1]+=(size(m.position)+size(m.index))/1e6;by[part][2]+=(size(m.normal)+size(m.uv)+size(m.color)+Object.values(m.extra ?? {}).reduce((n,e)=>n+size(e.array),0))/1e6;
            bytes(m.position,name+'.position');bytes(m.normal,name+'.normal');bytes(m.uv,name+'.uv');bytes(m.color,name+'.color');bytes(m.extra,name+'.extra');bytes(m.index,name+'.index');bytes(m.parts,name+'.parts');
          }
          bytes(t.instances,name+'.instances');bytes(t.index,name+'.surface');bytes(t.cover,name+'.cover');bytes(t.meta,name+'.meta');
        }
      };
      tally([...r.world.tiles.values()].map(t=>t.made ?? {...t,meshes:t.packets}),'tile');
      tally(r.world.shelf?.values() ?? [],'shelf');
      tally(r.world.queue,'queue');
      const inst=r.instancer;
      if (inst) for (const k of inst.kinds.values()) {bytes(k.matrix.array,'instancer');bytes(k.color.array,'instancer');bytes(k.variant.array,'instancer');}
      for (const p of r.horizon.patches.values()) {p.group.traverse(o=>{if (o.geometry) for (const a of [...Object.values(o.geometry.attributes),o.geometry.index].filter(Boolean)) bytes(a.array,'horizon.geometry');});bytes(p.solids,'horizon.solids');bytes(p.ground,'horizon.geometry');bytes(p.texture.image,'horizon.cover');}
      const other=new Set();
      r.scene.traverse(o=>{if (o.geometry) for (const a of [...Object.values(o.geometry.attributes),o.geometry.index].filter(Boolean)) {const arr=a.array ?? a.data?.array;if (arr) bytes(arr,'scene.other');}if (o.instanceMatrix) bytes(o.instanceMatrix.array,'scene.instances');});
      const colliders=[...r.world.tiles.values()].reduce((n,t)=>n+t.colliders.length,0);
      return {arrays:Object.fromEntries(Object.entries(out).map(([k,v])=>[k,+v.toFixed(1)]).sort((a,b)=>b[1]-a[1])),by:Object.entries(by).sort((a,b)=>b[1][1]+b[1][2]-a[1][1]-a[1][2]).slice(0,24).map(([k,v])=>`${k} ${(v[0]/1e3).toFixed(0)}k v, pos+index ${v[1].toFixed(0)} MB, rest ${v[2].toFixed(0)} MB`),tiles:r.world.tiles.size,shelf:r.world.shelf?.size,patches:r.horizon.patches.size,colliders,info:{...r.renderer.info.memory,calls:r.renderer.info.render.calls,triangles:r.renderer.info.render.triangles},wire:r.world.wire?.memoryBytes,errors:[...r.world.failed].length};
    });
    for (const [session,info] of [[line.page,{url:'page'}],...line.workers]) {
      try {
        await line.send('Runtime.enable',{},session);
        const before=await line.send('Runtime.getHeapUsage',{},session);
        await line.send('HeapProfiler.collectGarbage',{},session);
        const h=await line.send('Runtime.getHeapUsage',{},session);
        const mb=v=>Math.round((v ?? 0)/1e6);
        const probe=await line.send('Runtime.evaluate',{expression:'globalThis.keeps?JSON.stringify(Object.fromEntries([...keeps].map(([k,v])=>[k,[v.size,+(v.bytes/1e6).toFixed(1)]]))):""',returnByValue:true},session).catch(()=>null);
        result.isolates.push({name:info.url.split('/').pop().slice(0,24),used:mb(before.usedSize),total:mb(before.totalSize),buffers:mb(before.backingStorageSize),usedAfterGc:mb(h.usedSize),buffersAfterGc:mb(h.backingStorageSize),held:probe?.result?.value?JSON.parse(probe.result.value):undefined});
      } catch (e) {result.isolates.push({name:info.url,error:e.message});}
    }
    result.afterGc=await memory();
    if (arg('dump','')) result.infra=await infra(line);
    if (arg('snapshot','')) {
      const order=[...line.workers.keys()].filter((s,i)=>result.isolates[i+1]?.name.startsWith('worker'));
      const rich=order.find((q,i)=>result.isolates.filter(x=>x.name?.startsWith('worker'))[i]?.held?.photographs?.[1]>20),pick=arg('snapshot','')==='page'?line.page:arg('snapshot','')==='tile'?rich ?? order[0]:order[Number(arg('snapshot','0')) || 0];
      result.snapshot=await snapshot(line,pick);
    }
    result.errors=[...errors.keys()];
    line.close();
    return result;
  } finally {await browser.close();await server.close();}
}
const all=[];
for (const dist of dists) {
  let r;
  try {r=await fly(dist);} catch (e) {console.log(dist.name,String(e.message).slice(0,200));continue;}
  all.push(r);
  const {infra:dump,snapshot:shot,...brief}=r;
  console.log(JSON.stringify(brief,null,0).replace(/\},\{/g,'},\n{'));
  if (shot) console.log([...shot.kinds,'--- arrays',...shot.arrays].join(String.fromCharCode(10)));
  // The game's own process, without the sums of sums.
  const game=(dump ?? []).sort((a,b)=>b.private-a.private).find(p=>p.name==='Renderer');
  if (game) console.log(Math.round(game.private),game.list.map(([k,v])=>[k.replace('/allocated_objects/partitions',''),v]).filter(([k])=>/^(malloc|partition_alloc\/[a-z_]+)\/(allocator\/)?buckets\/bucket_\d+$|^(v8|v8\/(main|workers)(\/(heap|global_handles|malloc))?|blink_gc.*|canvas|webgl|malloc|partition_alloc|partition_alloc\/[a-z_]+|cc|skia|web_cache)$/.test(k)).slice(0,45).map(([k,v])=>`${k}=${v}`).join(' '));
}
if (arg('out','')) {await mkdir(dirname(resolve(arg('out'))),{recursive:true});await writeFile(resolve(arg('out')),JSON.stringify(all));}
survey.close();
process.exit(0);
