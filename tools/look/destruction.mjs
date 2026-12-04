// Plays the destruction sandbox without a camera: a stand-in for the Windows launcher sends the tracker's messages.
//   node tools/look/destruction.mjs --at lat,lon --out work/destruction [--throws 6] [--film 2] [--size 8] [--also cache,read-only] [--dist work/dist --nobuild]
// --film n takes pictures through throw n; --size starts with a disc that many metres across.
import {mkdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {arg,flag,launch} from './lib.mjs';

const at=arg('at','45.02325,-93.47010'),out=arg('out','work/destruction'),want=Number(arg('throws','6')),film=Number(arg('film','0')),size=Number(arg('size','0')),also=arg('also',''),quality=arg('quality','balanced'),projectile=arg('projectile','frisbee');
// An ordinary shot of each: speed, climb (radians), height met.
const [PACE,UP,MET]={golf:[58,.1,.2],frisbee:[16,.07,1.2],football:[18,.22,2],soccer:[23,.16,.6]}[projectile];
await mkdir(out,{recursive:true});
const session=await launch(),page=await session.context.newPage(),logs=[];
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
  await page.goto(`${root}simulator.html?mode=destruction&projectile=${projectile}&quality=${quality}&qa=1${flag('setup')?'':`&at=${at}`}`,{waitUntil:'domcontentloaded'});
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
  let grewMid=false,kept=true,before=await page.evaluate(()=>window.sandbox.disc.diameter),slowest=0;
  for (let k=1;k<=want;k++) {
    const wobble=(k%3-1)*.01,v=PACE-.5+(k%2);
    const now=await page.evaluate(()=>window.sandbox.disc.diameter);
    kept&&=Math.abs(now-before)<1e-9;
    const frames=page.evaluate(()=>new Promise(done=>{const dts=[];let t=performance.now();const f=()=>{const q=performance.now();dts.push(q-t);t=q;if (window.sandbox.state==='ready' && dts.length>20) done(dts);else requestAnimationFrame(f);};requestAnimationFrame(f);}));
    await send({type:'shot',x:.5,y:.45,speed:v,motion:[wobble*v,v*Number(arg('up',String(UP))),v*.99],depth:3.35,height:MET,contactX:0});
    if (k===film) for (let i=0;i<14;i++) {await page.waitForTimeout(40);await shoot(`t${k}`);if (await page.evaluate(()=>window.sandbox.state!=='moving')) break;}
    await page.waitForFunction(()=>window.sandbox.state!=='moving',null,{timeout:90000,polling:50});
    await page.waitForTimeout(350);
    if (k<=2 || k===want || k===film) await shoot(`rest${k}`);
    await ready();
    const l=await last(),broken=l.chain.filter(c=>!c.blocked),blocked=l.chain.filter(c=>c.blocked),beyond=broken.filter(c=>c.need>l.from*1.75),dts=(await frames).sort((a,b)=>b-a),worst=dts[0];
    if (beyond.length) grewMid=true;
    slowest=Math.max(slowest,worst);
    console.log(`throw ${k}: ${round(l.from)} -> ${round(l.to)} m, ${l.total.toFixed(1)} m in ${l.time.toFixed(1)} s, ${broken.length} broken, ${beyond.length} too big at launch, end ${l.end || 'stopped'}, worst frames ${dts.slice(0,3).map(v=>v.toFixed(0)).join('/')} ms`);
    console.log('    ',broken.slice(0,12).map(c=>`${c.kind}(${round(c.need)}${c.need>l.from*1.75?'*':''})`).join(' '),blocked.length?'| stopped by '+blocked.slice(0,3).map(c=>`${c.kind}(${round(c.need)})`).join(' '):'');
    before=l.to;
  }
  await shoot('end');
  if (flag('phase')) {const p=await page.evaluate(()=>window.phase.stop());console.log(`phase: something standing inside the disc in ${p.inside} of ${p.frames} frames`);for (const [k,o] of p.by.slice(0,24)) console.log(`      ${k}: ${o.things} things, ${o.frames} frames, ${o.most} at most`);}
  check('a throw broke something it could not break when it left the hand',grewMid);
  check('each throw starts at the size the last one ended with',kept);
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
await session.close();
process.exit(process.exitCode ?? 0);
