// What long frames are made of. Flies a route in the real game and times each part of every frame, the bytes sent to the
// card, shaders linked and shadow maps drawn; then says what the long frames had more of than the ordinary ones.
// node tools/look/frames.mjs --place philly --speed 58 --seconds 45 --dists A=dir,B=dir --gpu radeon --passes 4 --out FILE.json
//   --path straight|car|still   --net fast|50/40   --hover s
import {chromium} from 'playwright';
import {preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import {serve} from './survey-server.mjs';
import {PLACES} from './route-places.mjs';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const dists=arg('dists','A=work/dist-look').split(',').map(p=>{const [name,dir]=p.split('=');return {name,dir:resolve(dir)};});
const place=arg('place','philly'),at=PLACES[place] ?? place.split(',').map(Number),kind=arg('path','straight'),speed=Number(arg('speed','58')),seconds=Number(arg('seconds','45')),net=arg('net','fast');
const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[arg('gpu','radeon')]) && !a.software);
const [mbps,rtt]=net.includes('/')?net.split('/').map(Number):[0,0];
const survey=await serve({mbps,rtt,think:net==='fast'?0:1});
if (arg('boost','1')==='1') os.setPriority(survey.pid,os.constants.priority.PRIORITY_ABOVE_NORMAL);

// Runs in the page before the game: counts what is sent to the card.
function watchCard() {
  const c=window.card={buffer:0,texture:0,link:0,calls:0,allocs:0,big:0};
  const G=WebGL2RenderingContext.prototype,wrap=(name,f)=>{const was=G[name];G[name]=function(...a) {f(...a);return was.apply(this,a);};};
  wrap('bufferData',(t,d)=>{const n=typeof d==='number'?0:d?.byteLength ?? 0;c.buffer+=n;c.allocs++;c.big=Math.max(c.big,n);});
  wrap('bufferSubData',(t,o,d,s,l)=>{const n=l?l*(d.BYTES_PER_ELEMENT ?? 1):d?.byteLength ?? 0;c.buffer+=n;c.big=Math.max(c.big,n);});
  for (const n of ['texImage2D','texSubImage2D','texImage3D','texSubImage3D']) wrap(n,(...a)=>{const d=a.at(-1);c.texture+=d?.byteLength ?? (d?.width?d.width*d.height*4:0);});
  wrap('linkProgram',()=>{c.link++;});
  for (const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) wrap(n,()=>{c.calls++;});
}
async function route({kind,speed,seconds,hover}) {
  const r=window.rebel,{world,horizon,renderer,game,instancer,plants,grass,view,sun}=r,raf=()=>new Promise(requestAnimationFrame);
  const spent={},parts=[];
  const time=(o,f,name)=>{if (!o || typeof o[f]!=='function') return;parts.push(name);spent[name]=0;const was=o[f].bind(o);o[f]=(...a)=>{const t=performance.now(),v=was(...a);spent[name]+=performance.now()-t;return v;};};
  time(game,'update','game');time(world,'update','world');time(world,'install','install');time(world,'drop','drop');time(horizon,'update','horizon');time(horizon,'paintCover','cover');time(instancer,'update','instancer');
  time(plants,'update','plants');time(grass,'update','grass');time(view,'render','render');time(r.wildlife,'update','wildlife');time(r.life,'update','life');
  if (world.solids===undefined && game.world?.solids) time(game.world.solids,'update','solids');
  time(game.hud,'update','hud');time(game.traffic,'update','traffic');time(game.people,'update','people');time(game.garage,'update','garage');time(game.destruct,'update','destruct');
  if (renderer.shadowMap) time(renderer.shadowMap,'render','shadow');
  const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),queries=[];
  const start=game.focus?{x:game.focus.x,z:game.focus.z}:{x:0,z:0};
  await new Promise(f=>setTimeout(f,hover*1000));
  const frames=[],gpu=[],made=[],known=new Set(renderer.info.programs);
  let last=performance.now(),ground=null,began=last,n=0;
  const here=[];
  world.onTile((what,tile)=>{if (what==='add') setTimeout(()=>here.push(tile.trace?.here ?? []),500);});
  if (kind==='car') r.release?.();
  for (;;) {
    const t=(performance.now()-began)/1000;
    if (t>seconds) break;
    if (kind!=='car') {
      const x=start.x+(kind==='still'?0:speed*t),z=start.z,g=world.groundAt(x,z);
      if (g) ground=ground===null?g.y:ground+(g.y-ground)*.2;
      Object.assign(r.free,{on:true,x,z,y:(ground ?? 0)+(kind==='still'?1.7:55),yaw:-Math.PI/2,pitch:kind==='still'?-.03:-.22});
    }
    for (const p of parts) spent[p]=0;
    const was={...window.card},installs=world.tiles.size;
    let q=null;
    if (ext && queries.length<6) {q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);}
    await raf();
    if (q) {gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push({q,f:frames.length});}
    while (queries.length && gl.getQueryParameter(queries[0].q,gl.QUERY_RESULT_AVAILABLE)) {const e=queries.shift();if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) gpu.push(gl.getQueryParameter(e.q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(e.q);}
    const now=performance.now(),c=window.card;
    frames.push({dt:now-last,...spent,buffer:(c.buffer-was.buffer)/1e6,texture:(c.texture-was.texture)/1e6,allocs:c.allocs-was.allocs,link:c.link-was.link,calls:c.calls-was.calls,tiles:world.tiles.size-installs,tri:renderer.info.render.triangles/1e6});
    if (c.link!==was.link) for (const p of renderer.info.programs) if (!known.has(p)) {known.add(p);const who=new Set();r.scene.traverse(o=>{for (const m of [o.material ?? []].flat()) if (renderer.properties.get(m).currentProgram===p) {let q=o,path='';while (q && q!==r.scene) {path=(q.name || q.type)+(path?'/':'')+path;q=q.parent;}who.add(`${path}:${m.name || m.type}:${o.userData.packet?.material ?? ''}`);}});made.push([+t.toFixed(1),Math.round(now-last),p.name || p.type,p.type==='MeshDepthMaterial'?'nearest: '+[...known].filter(q=>q!==p && q.type===p.type).map(q=>{const a=p.cacheKey.split(','),b=q.cacheKey.split(',');return a.map((v,i)=>v===b[i]?'':`${i}/${a.length}:${b[i]}->${v}`).filter(Boolean).join(' ');}).sort((a,b)=>a.length-b.length).slice(0,3).join(' ; '):String(p.cacheKey).slice(0,50),[...who].slice(0,3).join(' ')]);}
    last=now;
  }
  const double=new Set();
  r.scene.traverse(o=>{if (o.isMesh && o.castShadow && !o.isInstancedMesh) for (const m of [o.material].flat()) if (m.side===2 && !m.map) double.add(`${o.name}/${o.parent?.name}/${m.name || m.type}/${o.userData.packet?.material ?? ''}/${o.customDepthMaterial?'own':''}`);});
  return {double:[...double].slice(0,20),here,made,frames,gpu,memory:renderer.info.memory};
}
const q=(list,f)=>{const a=[...list].sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(a.length*f))]:null;},mean=l=>l.reduce((a,b)=>a+b,0)/(l.length || 1),r1=v=>v===null?null:+v.toFixed(2);
function sum({frames,gpu}) {
  const dt=frames.map(f=>f.dt),long=frames.filter(f=>f.dt>q(dt,.97)),rest=frames.filter(f=>f.dt<=q(dt,.6)),of=k=>[r1(mean(rest.map(f=>f[k]))),r1(mean(long.map(f=>f[k])))];
  return {n:dt.length,p50:r1(q(dt,.5)),p95:r1(q(dt,.95)),p99:r1(q(dt,.99)),over50:dt.filter(v=>v>50).length,over100:dt.filter(v=>v>100).length,worst:r1(Math.max(...dt)),gpu50:r1(q(gpu,.5)),gpu95:r1(q(gpu,.95)),
    script:r1(q(frames.map(f=>f.game+f.world+f.horizon+f.instancer+f.plants+f.grass+f.render),.5)),parts:Object.fromEntries(Object.keys(frames[0]).filter(k=>k!=='dt').map(k=>[k,of(k)]))};
}
const all=[];
for (let pass=0;pass<Number(arg('passes','1'));pass++) for (const dist of pass%2?[...dists].reverse():dists) {
  const server=await preview({logLevel:'error',build:{outDir:dist.dir},preview:{port:0,host:'127.0.0.1'}}),url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-webgl-developer-extensions','--disable-gpu-vsync','--disable-frame-rate-limit',...survey.args,...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
  try {
    if (arg('boost','1')==='1') {const s=await browser.newBrowserCDPSession();for (const p of (await s.send('SystemInfo.getProcessInfo')).processInfo) try {os.setPriority(p.id,os.constants.priority.PRIORITY_ABOVE_NORMAL);} catch {/* gone */}}
    const page=await browser.newPage({viewport:{width:1600,height:900}});
    await page.addInitScript(watchCard);
    await page.goto(`${url}?at=${at.join(',')}&qa=1&quality=${arg('quality','balanced')}&${arg('query','')}`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.rebel?.state==='play',null,{timeout:300000,polling:200});
    if (arg('boost','1')==='1') {const s=await browser.newBrowserCDPSession();for (const p of (await s.send('SystemInfo.getProcessInfo')).processInfo) try {os.setPriority(p.id,os.constants.priority.PRIORITY_ABOVE_NORMAL);} catch {/* gone */}}
    const loaded=await page.evaluate(()=>({link:window.card.link,programs:window.rebel.renderer.info.programs.length})),result=await page.evaluate(route,{kind,speed,seconds,hover:Number(arg('hover','4'))}),s=sum(result);
    all.push({dist:dist.name,pass,place,kind,summary:s,frames:result.frames});
    console.log(JSON.stringify({dist:dist.name,pass,loaded,...s}));
    if (result.here.length) console.log('  tiles',result.here.length,'ms here (meshes, lanes, listeners): mean',[0,1,2].map(k=>r1(mean(result.here.map(h=>h[k] ?? 0)))).join(' '),'worst',[0,1,2].map(k=>r1(Math.max(...result.here.map(h=>h[k] ?? 0)))).join(' '));
    if (process.argv.includes('--double')) console.log(result.double.join('  '));
    for (const m of result.made) console.log('  program',...m);
  } catch (e) {console.log(dist.name,String(e.message).slice(0,200));}
  finally {await browser.close();await server.close();}
}
if (dists.length*Number(arg('passes','1'))>2) for (const d of dists) {
  const list=all.filter(a=>a.dist===d.name),med=k=>{const v=list.map(a=>a.summary[k]);return `${r1(q(v,.5))} (${r1(Math.min(...v))}..${r1(Math.max(...v))})`;};
  console.log(d.name,['p50','p95','p99','over50','over100','gpu50','script'].map(k=>`${k} ${med(k)}`).join('  '));
}
if (arg('out','')) {await mkdir(dirname(resolve(arg('out'))),{recursive:true});await writeFile(resolve(arg('out')),JSON.stringify(all));}
survey.close();
process.exit(0);
