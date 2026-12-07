// Plays the destruction sandbox without a camera: a stand-in for the Windows launcher sends the tracker's messages.
//   node tools/look/destruction.mjs --at lat,lon --out work/destruction [--throws 6] [--film 2] [--size 8] [--also cache,read-only] [--dist work/dist --nobuild]
// --film n takes pictures through throw n; --size starts with a disc that many metres across.
import {appendFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {arg,flag,launch} from './lib.mjs';

const at=arg('at','45.02325,-93.47010'),out=arg('out','work/destruction'),want=Number(arg('throws','6')),film=Number(arg('film','0')),size=Number(arg('size','0')),also=arg('also',''),quality=arg('quality','balanced'),projectile=arg('projectile','frisbee');
// An ordinary shot of each: speed, climb (radians), height met.
const [PACE,UP,MET]={golf:[58,.1,.2],frisbee:[16,.07,1.2],football:[18,.22,2],soccer:[23,.16,.6]}[projectile];
await mkdir(out,{recursive:true});
const session=await launch(),page=await session.context.newPage(),logs=[],began=Date.now(),clips=[],clock=()=>+((Date.now()-began)/1000).toFixed(2);
if (also) await session.context.route(url=>/^https/.test(url.protocol),async route=>{ // what another checkout already holds, without writing there
  const request=route.request(),headers=await request.allHeaders(),key=createHash('sha1').update(request.url()+'|'+(headers.range ?? '')).digest('hex'),path=`${also}/${key.slice(0,2)}/${key}`;
  try {const meta=JSON.parse(await readFile(path+'.json','utf8'));await route.fulfill({status:meta.status,headers:meta.headers,body:await readFile(path)});}
  catch {await route.fallback();}
});
const check=(text,ok)=>{console.log(ok?'ok  ':'FAIL',text);if (!ok) process.exitCode=1;};
let n=0;
const shoot=name=>page.screenshot({path:`${out}/${String(++n).padStart(2,'0')}-${name}.png`});
page.on('console',m=>{if (m.type()==='error' || m.type()==='warning' && !/X4122|X3595/.test(m.text())) logs.push(`${m.type()}: ${m.text().slice(0,400)}`);});
page.on('pageerror',e=>logs.push(`pageerror: ${String(e.stack).slice(0,700)}`));
await page.addInitScript(()=>{
  const listeners=[];
  window.launcher={posts:[],send(data) {for (const f of listeners) f({data});}};
  window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage:m=>window.launcher.posts.push(m),addEventListener:(type,f)=>{if (type==='message') listeners.push(f);}}});
});
const root=session.url.replace(/index\.html$/,''),posts=()=>page.evaluate(()=>window.launcher.posts),send=shot=>page.evaluate(s=>window.launcher.send(s),shot);
const ready=(ms=60000)=>page.waitForFunction(()=>window.sandbox.state==='ready' && !window.sandbox.camera.blending,null,{timeout:ms,polling:100});
const last=()=>page.evaluate(()=>{const l=window.sandbox.log.at(-1);return {...l,chain:l.chain.map(({e,...c})=>c)};});
const round=v=>Number(v.toPrecision(3));
try {
  await page.goto(`${root}simulator.html?mode=destruction&projectile=${projectile}&quality=${quality}&qa=1${arg('load')?`&load=${arg('load')}`:''}${flag('setup')?'':`&at=${at}`}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.sandbox,null,{timeout:60000});
  if (flag('setup')) {
    await page.waitForFunction(()=>window.sandbox.setup.map,null,{timeout:60000});
    await shoot('setup');
    const p=at.split(',').map(Number);
    await page.evaluate(p=>window.sandbox.setup.map.fly({lat:p[0],lon:p[1]},16.6),p);
    await page.waitForTimeout(5500);
    const box=await page.locator('.map').boundingBox(),[x,y]=await page.evaluate(p=>window.sandbox.setup.map.project({lat:p[0],lon:p[1]}),p);
    await page.mouse.click(box.x+x,box.y+y);
    await page.waitForTimeout(1500);
    await shoot('pin');
    check('one pin is enough to play',await page.evaluate(()=>!document.querySelector('.play').disabled && document.querySelectorAll('.pinrow').length===1));
    await page.click('.play');
  }
  check('nothing is asked of the tracker while building',(await posts()).length===0);
  await ready(260000);
  await page.waitForTimeout(1500);
  await shoot('ready');
  if (flag('probe')) console.log('probe',JSON.stringify(await page.evaluate(()=>{
    const {stage,play,arena}=window.sandbox,c=stage.camera.position,s=play.state,dx=s.x-c.x,dy=s.y+.3-c.y,dz=s.z-c.z,l=Math.hypot(dx,dy,dz),out={eye:[c.x,c.y,c.z].map(v=>+v.toFixed(2)),ball:[s.x,s.y,s.z].map(v=>+v.toFixed(2))};
    for (const o of [{},{posts:false},{sheer:false,ground:false}]) {const h=arena.view.raycast(c.x,c.y,c.z,dx/l,dy/l,dz/l,l,o);out[JSON.stringify(o)]=h && {t:+h.t.toFixed(2),kind:h.kind,material:h.material,collider:h.collider && {kind:h.collider.kind,type:h.collider.type,y1:h.collider.y1}};}
    const near=arena.view.colliders(s.x,s.z,4).map(c=>[c.kind,c.type,c.material,+(c.y1-s.y).toFixed(1)]);out.near=near.slice(0,10);
    const soup=arena.view.solids.soup();arena.view.solids.gather(Math.min(c.x,s.x),Math.min(c.y,s.y),Math.min(c.z,s.z),Math.max(c.x,s.x),Math.max(c.y,s.y),Math.max(c.z,s.z),soup);out.tris=soup.count;
    out.indexed=arena.view.solids.indexed(s.x,s.z);
    const cam=window.sandbox.camera;out.stand=cam.stand;out.clearNow=cam.clear({x:s.x,y:s.y+1.2,z:s.z},{x:c.x,y:c.y,z:c.z},.3);out.yaw=window.sandbox.yaw;
    out.fenceHits=arena.view.colliders((s.x+c.x)/2,(s.z+c.z)/2,6).filter(q=>q.kind==='fence').map(q=>{const r=q.ring;return [q.y0-s.y,q.y1-s.y,r.length,r[0],r[1]].map(v=>Array.isArray(v)?v.map(n=>+n.toFixed(2)):+v.toFixed(2));});
    const tile=stage.world.tileAt(s.x,s.z),mats={};
    for (const m of tile.packets) {const p=m.position;let n=0;for (let k=0;k<p.length;k+=3) if (Math.abs(p[k]-(s.x+c.x)/2)<2 && Math.abs(p[k+2]-(s.z+c.z)/2)<2 && p[k+1]>s.y+.2 && p[k+1]<s.y+1.6) n++;if (n) mats[m.material]=[n,Boolean(m.fade),m.lod];}
    const hits=[];
    for (const t of stage.world.tiles.values()) {const ix=arena.view.solids.entry(t.key)?.index;for (const m of t.packets) {const P=m.position,I=m.index;if (!I) continue;for (let q=0;q<I.length;q+=3) {const a=I[q]*3,b=I[q+1]*3,d=I[q+2]*3;
      const e1=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],e2=[P[d]-P[a],P[d+1]-P[a+1],P[d+2]-P[a+2]],D=[dx/l,dy/l,dz/l],h=[D[1]*e2[2]-D[2]*e2[1],D[2]*e2[0]-D[0]*e2[2],D[0]*e2[1]-D[1]*e2[0]],det=e1[0]*h[0]+e1[1]*h[1]+e1[2]*h[2];if (Math.abs(det)<1e-12) continue;
      const f=1/det,S=[c.x-P[a],c.y-P[a+1],c.z-P[a+2]],u=f*(S[0]*h[0]+S[1]*h[1]+S[2]*h[2]);if (u<0 || u>1) continue;const Q=[S[1]*e1[2]-S[2]*e1[1],S[2]*e1[0]-S[0]*e1[2],S[0]*e1[1]-S[1]*e1[0]],v=f*(D[0]*Q[0]+D[1]*Q[1]+D[2]*Q[2]);if (v<0 || u+v>1) continue;const tt=f*(e2[0]*Q[0]+e2[1]*Q[1]+e2[2]*Q[2]);
      if (tt>0 && tt<l) {hits.push([t.key,m.material,+tt.toFixed(2),Boolean(m.fade),m.lod,ix?ix.meshes.includes(m):'noindex']);break;}}}}
    out.hits=hits;
    out.packets=mats;out.count=tile.packets.length;
    const e=arena.view.solids.entry(tile.key);out.meshes=e?.index?.meshes.length;
    out.instances=[];for (const q of tile.instances) {for (let k=0;k<q.count;k++) {const o=k*12;if (Math.hypot(q.data[o]-(s.x+c.x)/2,q.data[o+2]-(s.z+c.z)/2)<2.5) {out.instances.push(q.kind);break;}}}
    return out;
  })));
  check('tracker:connect once a throw can be taken',JSON.stringify(await posts())==='["tracker:connect"]');
  const census=await page.evaluate(()=>{
    const {field,start,limitOf,START}=window.sandbox,list=field.things(start.x,start.z,40),lim=limitOf(START),by={};
    for (const e of list) {const k=`${e.type}:${e.kind}`,o=by[k] ??={n:0,need:[]};o.n++;o.need.push(e.need);}
    return {moved:Math.hypot(start.x,start.z),breaks:start.breaks,beyond:start.beyond,things:list.length,small:list.filter(e=>e.need<=lim).length,small15:list.filter(e=>e.need<=lim && Math.hypot(e.x-start.x,e.z-start.z)<15).length,
      kinds:Object.entries(by).map(([k,o])=>[k,o.n,Math.min(...o.need).toFixed(2),Math.max(...o.need).toFixed(2)].join(' ')).sort()};
  });
  console.log('start',JSON.stringify({...census,kinds:undefined}));
  if (flag('kinds')) console.log(census.kinds.join('\n'));
  check('something an ordinary disc breaks stands within 40 m',census.small>0);
  if (size) {
    await page.evaluate(w=>{const s=window.sandbox;s.resize(w);const p=s.standing(s.play.state.x,s.play.state.z,0);s.play.place(p.x,p.y,p.z);s.discView.set(w);},size);
    await page.waitForTimeout(2500);
    await shoot('sized');
  }
  if (flag('phase')) {await page.addScriptTag({path:'tools/look/phase-page.js'});await page.evaluate(()=>{window.phase=window.watchPhase();});}
  if (flag('frames')) await page.evaluate(()=>{ // time spent in each part of a frame
    const x=window.sandbox,st=x.stage,w=st.world;window.cost={};
    const wrap=(o,k,name)=>{const f=o[k].bind(o);o[k]=(...a)=>{const t=performance.now();try {return f(...a);} finally {window.cost[name]=(window.cost[name] ?? 0)+performance.now()-t;}};};
    wrap(w,'install','install');wrap(w,'drop','drop');wrap(w,'plan','plan');wrap(w,'update','world');wrap(st.horizon,'update','horizon');wrap(st,'draw','draw');wrap(st.view,'render','render');wrap(x.arena,'prepare','solids');wrap(x.field.scatter,'update','scatter');wrap(x.destruct,'update','destruct');wrap(x.field,'flush','flush');wrap(w.plants,'update','plants');wrap(st.renderer,'render','gl');if (st.grass) wrap(st.grass,'update','grass');wrap(st.fleet,'update','fleet');
  });
  let grewMid=false,kept=true,trail=[],before=await page.evaluate(()=>window.sandbox.disc.diameter),slowest=0;
  // The picture as the game draws it, every frame, from the canvas itself (a screen recording drops most of them).
  let recStart=0;
  const record=flag('record'),pull=async()=>{const parts=await page.evaluate(async()=>{const r=window.rec,out=[];for (const b of r.chunks.splice(0)) out.push(await new Promise(done=>{const f=new FileReader();f.onload=()=>done(f.result.split(',')[1]);f.readAsDataURL(b);}));return out;});for (const p of parts) await appendFile(`${out}/game.webm`,Buffer.from(p,'base64'));};
  if (record) {
    await writeFile(`${out}/game.webm`,Buffer.alloc(0));
    console.log('     recording',await page.evaluate(()=>{const c=document.getElementById('scene'),stream=c.captureStream(60),type=['video/webm;codecs=h264','video/webm;codecs=vp9','video/webm;codecs=vp8'].find(t=>MediaRecorder.isTypeSupported(t)),r=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:16e6});window.rec={r,chunks:[]};r.ondataavailable=e=>{if (e.data.size) window.rec.chunks.push(e.data);};r.start(1000);return type;}));
    recStart=clock();
  }
  for (let k=1;k<=want;k++) {
    const wobble=(k%3-1)*.01,v=PACE-.5+(k%2);
    const now=await page.evaluate(()=>window.sandbox.disc.diameter);
    kept&&=Math.abs(now-before)<1e-9;
    if (arg('aim')) await page.waitForTimeout(Number(arg('aim'))*1000); // as long as a player takes to line one up
    const frames=page.evaluate(()=>new Promise(done=>{const dts=[];let t=performance.now(),n=0;window.frameLog=[];const f=()=>{const q=performance.now(),x=window.sandbox,w=x.stage.world;dts.push(q-t);const c=window.cost ?? {},programs=x.stage.renderer.info.programs ?? [];if (programs.length!==window.programs) {const seen=window.seenPrograms ??= new Set(programs.map(p=>p.id));const fresh=programs.filter(p=>!seen.has(p.id));for (const p of fresh) seen.add(p.id);c.programs=fresh.length*100;window.madeLog ??= [];for (const p of fresh) {const parts=String(p.cacheKey).split(','),same=programs.filter(o=>o!==p && o.name===p.name && String(o.cacheKey).split(',').at(-1)===parts.at(-1)),twin=(same.length?same:programs.filter(o=>o!==p && o.name===p.name)).map(o=>String(o.cacheKey).split(',')),diff=twin.length?twin.map(t=>parts.map((v,i)=>v!==t[i]?i+':'+String(t[i]).slice(0,30)+'>'+v.slice(0,30):null).filter(Boolean)).sort((a,b)=>a.length-b.length)[0]:['new'];const props=x.stage.renderer.properties,users=[];x.stage.scene.traverse(o=>{for (const m of [o.material,o.customDepthMaterial].flat()) if (m && props.get(m)?.currentProgram===p && users.length<3) users.push(`${o.type}:${o.name || o.parent?.name || '?'}:${m.type}:${m.name}`);});window.madeLog.push({frame:n,state:x.state,name:p.name,head:parts[0].slice(0,24),users,diff:diff.slice(0,8)});}if (fresh.length) c.made=fresh.map(p=>p.name).join('|').slice(0,160);window.programs=programs.length;}window.frameLog.push([+(q-t).toFixed(0),x.state,x.play.state.mode,+x.hold.toFixed(2),w.tiles.size,w.queue.length,w.pending.size,Object.fromEntries(Object.entries(c).filter(([,v])=>typeof v==='string' || v>4).map(([k,v])=>[k,typeof v==='string'?v:Math.round(v)])),++n,+(x.top ?? 1).toFixed(2)]);window.cost={};t=q;if (x.state==='ready' && dts.length>20) done(dts);else requestAnimationFrame(f);};requestAnimationFrame(f);}));
    // How near the eye comes to ground not shown yet, frame by frame in flight: [metres, lift, eye over disc, eye to disc].
    await page.evaluate(()=>{window.sight=[];window.nearest=new Map();window.since=performance.timeOrigin+performance.now();const T=256,f=()=>{const x=window.sandbox;if (x.state==='ready' && window.sight.length>5) return;if (x.state==='moving') {const w=x.stage.world,c=x.stage.camera,p=c.position,e=c.matrixWorld.elements,fx=-e[8],fz=-e[10],s=x.play.state,R=1200;let near=1e9;
      for (let tz=Math.floor((p.z-R)/T);tz<=Math.floor((p.z+R)/T);tz++) for (let tx=Math.floor((p.x-R)/T);tx<=Math.floor((p.x+R)/T);tx++) {const key=`${tx},${tz}`;if (w.tiles.get(key)?.shown || (w.failed.get(key)?.count ?? 0)>3) continue;if (((tx+.5)*T-p.x)*fx+((tz+.5)*T-p.z)*fz<-T*.75) continue;
        const gx=Math.max(tx*T-p.x,0,p.x-(tx+1)*T),gz=Math.max(tz*T-p.z,0,p.z-(tz+1)*T),g=x.arena.env.ground(p.x,p.z,p.y)?.y ?? s.y;near=Math.min(near,Math.hypot(gx,gz,p.y-g));}
      const gy=x.arena.env.ground(s.x,s.z,s.y)?.y ?? s.y;for (const t of w.tiles.values()) {if (!t.shown) continue;const gx=Math.max(t.tx*T-p.x,0,p.x-(t.tx+1)*T),gz=Math.max(t.tz*T-p.z,0,p.z-(t.tz+1)*T),d=Math.hypot(gx,gz,p.y-(x.arena.env.ground(p.x,p.z,p.y)?.y ?? s.y));window.nearest.set(t.key,Math.min(window.nearest.get(t.key) ?? 1e9,d));}
      window.sight.push([Math.round(near),Math.round(x.camera.lift ?? 0),Math.round(p.y-s.y),Math.round(Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z)),+x.hold.toFixed(2),(s.y-gy)/x.disc.width]);}
      requestAnimationFrame(f);};requestAnimationFrame(f);});
    const start=clock();
    await send({type:'shot',x:.5,y:.45,speed:v,motion:[wobble*v,v*Number(arg('up',String(UP))),v*.99],depth:3.35,height:MET,contactX:0});
    // A glancing blow, as it were: the way it goes turns this many degrees, this long after the throw.
    if (arg('veer') && k===Number(arg('veer').split('#')[1] ?? 1)) {const [deg,sec]=arg('veer').split('#')[0].split('@').map(Number);await page.waitForTimeout(sec*1000);console.log('     veer',await page.evaluate(a=>{const s=window.sandbox.play.state,c=Math.cos(a),q=Math.sin(a),vx=s.vx*c+s.vz*q,vz=-s.vx*q+s.vz*c;s.vx=vx;s.vz=vz;return {mode:s.mode,at:Math.round(Math.hypot(s.x,s.z))};},deg*Math.PI/180));}
    if (k===film) for (let i=0;i<Number(arg('shots','14'));i++) {await page.waitForTimeout(40);await shoot(`t${k}`);if (await page.evaluate(()=>window.sandbox.state!=='moving')) break;}
    await page.waitForFunction(()=>window.sandbox.state!=='moving',null,{timeout:Number(arg('wait','90'))*1000,polling:50});
    await page.waitForTimeout(350);
    if (k<=2 || k===want || k===film) await shoot(`rest${k}`);
    await ready();
    clips.push([k,start-recStart,clock()-recStart]);
    if (record) await pull();
    const l=await last(),broken=l.chain.filter(c=>!c.blocked),blocked=l.chain.filter(c=>c.blocked),beyond=broken.filter(c=>c.need>l.from*1.75),dts=(await frames).sort((a,b)=>b-a),worst=dts[0];
    if (beyond.length) grewMid=true;
    slowest=Math.max(slowest,worst);
    console.log(`     on the ground: slid ${(l.slid ?? 0).toFixed(0)} m, broke ${broken.filter(c=>c.mode==='roll').length}; in the air broke ${broken.filter(c=>c.mode!=='roll').length}`);
    console.log(`throw ${k}: ${round(l.from)} -> ${round(l.to)} m, ${l.total.toFixed(1)} m in ${l.time.toFixed(1)} s, ${broken.length} broken, ${beyond.length} too big at launch, end ${l.end || 'stopped'}, worst frames ${dts.slice(0,3).map(v=>v.toFixed(0)).join('/')} ms`);
    console.log('    ',broken.slice(0,12).map(c=>`${c.kind}(${round(c.need)}${c.need>l.from*1.75?'*':''})`).join(' '),blocked.length?'| stopped by '+blocked.slice(0,3).map(c=>`${c.kind}(${round(c.need)})`).join(' '):'');
    {const g=await page.evaluate(()=>window.sight),ok=await page.evaluate(()=>window.sandbox.stage.world.radius*.9),by=i=>g.map(r=>r[i]).sort((a,b)=>a-b),q=(l,k)=>l.length?l[Math.min(l.length-1,Math.floor(l.length*k))]:0;
      console.log(`     sight: rough ground nearer than ${Math.round(ok)} m in ${g.filter(r=>r[0]<ok).length} of ${g.length} flight frames, nearest ${q(by(0),0)} m (tenth ${q(by(0),.1)}), lift most ${q(by(1),1)} m, eye over disc median/most ${q(by(2),.5)}/${q(by(2),1)} m, eye to disc median/most ${q(by(3),.5)}/${q(by(3),1)} m`);
      const low=g.filter(r=>r[5]<3).map(r=>r[3]).sort((a,b)=>a-b),slow=g.filter(r=>r[4]<.9);
      const built=await page.evaluate(()=>{const x=window.sandbox,w=x.stage.world,s=x.play.state,T=256;return [...w.tiles.values()].filter(t=>t.trace?.asked>window.since).map(t=>[t.key,Math.round(window.nearest.get(t.key) ?? 1e9),Math.round(Math.hypot(Math.max(t.tx*T-s.x,0,s.x-(t.tx+1)*T),Math.max(t.tz*T-s.z,0,s.z-(t.tz+1)*T)))]);}),radius=ok/.9;
      console.log(`     built in this throw ${built.length} tiles; never nearer the eye in flight than ${Math.round(ok)} m and beyond the radius of where it stopped (built for nothing): ${built.filter(b=>b[1]>ok && b[2]>radius).length}; near where it stopped ${built.filter(b=>b[2]<=radius).length}`);
      console.log(`     low (disc within 3 widths of the ground): eye to disc median/most ${q(low,.5)}/${q(low,1)} m in ${low.length} frames; slow motion ${slow.length} frames, deepest ${Math.min(1,...g.map(r=>r[4]))}`);}
    if (flag('frames')) {const f=await page.evaluate(()=>window.frameLog),moving=f.filter(r=>r[1]==='moving');console.log(`     hitches over 50/100/250 ms: ${[50,100,250].map(t=>moving.filter(r=>r[0]>t).length).join('/')} of ${moving.length} frames in flight, waiting ${(moving.filter(r=>r[3]<.5).reduce((a,r)=>a+r[0],0)/1000).toFixed(1)} s of ${(moving.reduce((a,r)=>a+r[0],0)/1000).toFixed(1)} s`);}
    if (flag('frames')) {const f=(await page.evaluate(()=>window.frameLog)).filter(r=>r[1]==='moving'),h=f.map(r=>r[3]);if (h.length) {let low=h[0],rose=0;for (const v of h) {rose=Math.max(rose,v-low);low=Math.min(low,v);}const cap=Math.max(0,...f.map(r=>r[3]-r[9]));console.log(`     clock: at the hand ${h[0]}, slowest ${Math.min(...h)}, at the end ${h.at(-1)}, rose back by ${rose.toFixed(2)}, over its cap by ${cap.toFixed(2)}`);}}
    if (flag('frames')) console.log('     programs made in flight',JSON.stringify(await page.evaluate(()=>(window.madeLog ?? []).splice(0))));
    if (flag('frames')) console.log('     slowest [ms,state,mode,hold,tiles,queue,pending,{part ms},frame]',JSON.stringify(await page.evaluate(()=>[...window.frameLog].sort((a,b)=>b[0]-a[0]).slice(0,6))),'frames',await page.evaluate(()=>window.frameLog.length));
    if (flag('frames')) console.log('     tiles',JSON.stringify(await page.evaluate(()=>{ // what each tile asked for in this throw waited on
      const since=performance.timeOrigin+performance.now()-(window.frameLog.reduce((a,r)=>a+r[0],0)),list=[...window.sandbox.stage.world.tiles.values()].filter(t=>t.trace?.asked>since);
      const med=a=>a.length?Math.round(a.sort((x,y)=>x-y)[a.length>>1]):0,s=v=>+(v/1000).toFixed(1);
      const total=list.map(t=>(t.trace.done ?? t.trace.standing)-t.trace.asked),fetch=list.map(t=>t.meta?.timing?.fetch ?? 0),build=list.map(t=>Object.entries(t.meta?.timing ?? {}).filter(([k,v])=>k!=='fetch' && !k.startsWith('by ') && typeof v==='number').reduce((a,[,v])=>a+v,0));
      const by={};for (const t of list) for (const [k,v] of Object.entries(t.meta?.timing ?? {})) if (k.startsWith('by ') && typeof v==='number') by[k]=Math.max(by[k] ?? 0,v);
      return {n:list.length,asked2done:[s(med(total)),s(Math.max(0,...total))],fetch:[s(med(fetch)),s(Math.max(0,...fetch))],build:[s(med(build)),s(Math.max(0,...build))],slowestSource:Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,v])=>k+' '+s(v)),latency:+window.sandbox.stage.world.latency.toFixed(1)};
    })));
    if (flag('frames')) console.log('     notes',JSON.stringify(await page.evaluate(()=>JSON.parse(localStorage.getItem('rebelsmith-sandbox-log') ?? '[]').filter(n=>/foresee|veer/.test(n.event)).slice(-10))));
    before=l.to;
    trail.push(l);
  }
  await shoot('end');
  if (flag('reload')) { // loaded again mid-session: on from where it lay, as big as it was
    const was=await page.evaluate(()=>({x:window.sandbox.play.state.x,z:window.sandbox.play.state.z,size:window.sandbox.disc.diameter}));
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.sandbox,null,{timeout:60000});
    await ready(260000);
    const now=await page.evaluate(()=>({x:window.sandbox.play.state.x,z:window.sandbox.play.state.z,size:window.sandbox.disc.diameter,throws:window.sandbox.throws}));
    await shoot('reloaded');
    console.log('reload',JSON.stringify({was,now}));
    check('a reload goes on from where it lay, at its size',now.size===was.size && Math.hypot(now.x,now.z)<4);
  }
  if (flag('phase')) {const p=await page.evaluate(()=>window.phase.stop());console.log(`phase: something standing inside the disc in ${p.inside} of ${p.frames} frames`);for (const [k,o] of p.by.slice(0,24)) console.log(`      ${k}: ${o.things} things, ${o.frames} frames, ${o.most} at most`);}
  check('a throw broke something it could not break when it left the hand',grewMid);
  check('each throw starts at the size the last one ended with',kept);
  // The next one is from where the last one stopped: a trip, never back to the start.
  const moves=trail.slice(1).map((l,k)=>Math.hypot(l.tee.x-trail[k].rest.x,l.tee.z-trail[k].rest.z)),far=trail.length?Math.hypot(trail.at(-1).rest.x-trail[0].tee.x,trail.at(-1).rest.z-trail[0].tee.z):0;
  console.log(`trip: ${far.toFixed(0)} m from the start after ${trail.length}; each next ${trail.length>1?'one from':''} ${moves.map(m=>m.toFixed(1)).join(' ')} m from where the last stopped`);
  check('each throw starts where the last one stopped (moved only off water or a jammed lie)',moves.every((m,k)=>m<.5 || /water|lost/.test(trail[k].end) || m<12 && trail[k].total<3));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await shoot('menu');
  check('the menu pauses the tracker',(await posts()).at(-1)==='tracker:pause');
  await send({type:'shot',speed:15,motion:[0,1,15]});
  check('and takes no throws',await page.evaluate(n=>window.sandbox.throws===n && window.sandbox.state==='ready',want));
  await page.keyboard.press('Escape');
  check('resuming connects again',(await posts()).at(-1)==='tracker:connect');
  console.log('state',JSON.stringify(await page.evaluate(()=>({...window.sandbox.destruct.state(),waiting:window.sandbox.field.waiting,wrecks:window.sandbox.wrecks.list.length}))));
  console.log('floating',JSON.stringify(await page.evaluate(()=>{
    const {destruct,arena,stage,wrecks}=window.sandbox,out=[],add=(what,x,y,z,rest)=>{const g=arena.view.groundAt(x,z,y+1);if (!g || y-g.y>9) out.push([what,Math.round(x),Math.round(y),Math.round(z),g?+(y-g.y).toFixed(1):null,rest?'rest':'moving']);};
    for (const o of destruct.bodies.list) add('body '+o.pool.name,o.p.x,o.p.y-o.half.y,o.p.z,o.rest);
    for (const w of wrecks.list) add('car',w.x,w.y,w.z,w.rest);
    for (const m of stage.scene.children) if (/^debris/.test(m.name)) {const a=m.instanceMatrix.array;for (let k=0;k<m.count;k++) if (a[k*16] || a[k*16+1] || a[k*16+2]) add(m.name,a[k*16+12],a[k*16+13],a[k*16+14],false);}
    return {n:out.length,list:out.slice(0,14)};
  })));
  if (flag('nan')) console.log('nan ground',JSON.stringify(await page.evaluate(()=>{
    const {arena,stage,play}=window.sandbox,s=play.state,out=[];let n=0;
    for (let i=-160;i<=160;i++) for (let j=-160;j<=160;j++) for (const y of [undefined,s.y,s.y+20]) {const g=stage.world.groundAt(s.x+i*.5,s.z+j*.5,y);if (g && !Number.isFinite(g.y+g.nx+g.ny+g.nz)) {n++;if (out.length<8) out.push([s.x+i*.5,s.z+j*.5,y,{...g}]);}}
    return {at:[s.x,s.y,s.z],n,out};
  })));
  if (flag('setup')) {
    await page.keyboard.press('Escape');
    await page.click('text=Start over');
    check('starting over pauses the tracker',(await posts()).at(-1)==='tracker:pause');
    await ready(260000);
    check('and begins with an ordinary disc where nothing is broken',await page.evaluate(()=>window.sandbox.disc.diameter===window.sandbox.START && window.sandbox.destruct.state().gone===0 && window.sandbox.wrecks.list.length===0));
    await shoot('again');
    await page.keyboard.press('Escape');
    await page.click('text=New location');
    check('leaving goes back to setup',await page.evaluate(()=>window.sandbox.state==='setup' && !document.querySelector('.setup').hidden));
  }
  const p=await posts();
  check('connect and pause always alternate',p.every((m,i)=>m===(i%2?'tracker:pause':'tracker:connect')));
} catch (error) {
  console.log('FAIL',error);process.exitCode=1;
  await shoot('error').catch(()=>{});
}
console.log([...new Set(logs)].slice(0,20).join('\n') || 'no console errors');
if (flag('record')) await writeFile(`${out}/clips.json`,JSON.stringify({video:resolve(`${out}/game.webm`),clips}));
if (arg('video')) {const path=await page.video()?.path();await session.close();await writeFile(`${out}/clips.json`,JSON.stringify({video:path,clips}));console.log('video',path,JSON.stringify(clips));}
else await session.close();
process.exit(process.exitCode ?? 0);
