// Plays the simulator without a camera: a stand-in for the Windows launcher sends the tracker's messages.
//   node tools/look/sim.mjs --projectile golf --from lat,lon --to lat,lon --search "a place" --out work/sim [--dist work/dist --nobuild] [--also cache,read-only]
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {arg,launch} from './lib.mjs';
import {cacheAlso} from './cache-also.mjs';

const named=arg('projectile','golf'),projectile={frisbee:'frisbee',football:'football',soccer:'soccer'}[named.toLowerCase().split(/%20| |-/)[0]] ?? 'golf',out=arg('out','work/sim'),point=t=>t.split(',').map(Number);
const from=point(arg('from','41.72820,-88.19616')),to=point(arg('to','41.72817,-88.19423')),search=arg('search',''),want=Number(arg('shots','12'));
await mkdir(out,{recursive:true});
const session=await launch(),page=await session.context.newPage(),logs=[];
await cacheAlso(session.context,arg('also',''));
const check=(text,ok)=>{console.log(ok?'ok  ':'FAIL',text);if (!ok) process.exitCode=1;};
let n=0;
const shoot=name=>page.screenshot({path:`${out}/${String(++n).padStart(2,'0')}-${name}.png`});
page.on('console',m=>{if (m.type()==='error' || m.type()==='warning' && !/X4122|X3595/.test(m.text())) logs.push(`${m.type()}: ${m.text().slice(0,300)}`);});
page.on('pageerror',e=>logs.push(`pageerror: ${String(e.stack).slice(0,500)}`));
await page.addInitScript(()=>{
  const listeners=[];
  window.launcher={posts:[],send(data) {for (const f of listeners) f({data});}};
  window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage:m=>window.launcher.posts.push(m),addEventListener:(type,f)=>{if (type==='message') listeners.push(f);}}});
});
const root=session.url.replace(/index\.html$/,''),posts=()=>page.evaluate(()=>window.launcher.posts),state=()=>page.evaluate(()=>window.sim.state);
const send=shot=>page.evaluate(s=>window.launcher.send(s),shot),waitFor=(name,ms=60000)=>page.waitForFunction(s=>window.sim.state===s && !window.sim.follow?.blending,name,{timeout:ms,polling:100});
const info=()=>page.evaluate(()=>{const s=window.sim.play.state;return {x:s.x,y:s.y,z:s.z,mode:s.mode,end:s.end,carry:s.carry,bounces:s.bounces,surface:s.surface,shots:window.sim.shots,hit:window.sim.hit,target:window.sim.target,yaw:window.sim.yaw,eye:window.sim.stage.camera.position.toArray()};});
const shots={golf:{type:'shot',x:.53,y:-.025,speed:62,motion:[.2,7,61.6],depth:3.35,height:.11,contactX:.2},frisbee:{type:'shot',x:.5,y:.45,speed:16,motion:[.1,2.2,15.85],depth:3.35,height:1.5,contactX:0},
  football:{type:'shot',x:.5,y:.9,speed:20,motion:[.1,9.5,17.6],depth:3.35,height:3.2,contactX:0},soccer:{type:'shot',x:.5,y:.3,speed:24,motion:[-.2,6.5,23.1],depth:3.35,height:.95,contactX:0}};

try {
  await page.goto(`${root}simulator.html?projectile=${named}&qa=1`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.sim?.setup.map,null,{timeout:60000});
  check('opens on the setup screen with its ball',await page.evaluate(()=>!document.querySelector('.setup').hidden && document.querySelector('.setup h1').textContent==='Target Trek') && await page.evaluate(()=>window.sim.ball.id)===projectile);
  check('nothing is asked of the tracker yet',(await posts()).length===0);
  check('no test shot button under a launcher',await page.evaluate(()=>![...document.querySelectorAll('.key')].some(b=>/test/i.test(b.textContent))));
  await send(shots[projectile]);
  if (search) {
    await page.fill('#place',search);
    await page.waitForSelector('.suggest:not([hidden]) li',{timeout:20000}).catch(()=>{});
    await shoot('search');
    check(`finds "${search}"`,await page.locator('.suggest li').count()>0);
    await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
    await page.waitForTimeout(5000);
  }
  await page.evaluate(([a,b])=>window.sim.setup.map.fly({lat:(a[0]+b[0])/2,lon:(a[1]+b[1])/2},Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])>.004?14:16.6),[from,to]);
  await page.waitForTimeout(5500);
  const box=await page.locator('.setup-map').boundingBox();
  for (const p of [from,to]) {
    const [x,y]=await page.evaluate(p=>window.sim.setup.map.project({lat:p[0],lon:p[1]}),p);
    await page.mouse.click(box.x+x,box.y+y);
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(1500);
  await shoot('pins');
  check('two pins are down and Play is offered',await page.evaluate(()=>Boolean(window.sim.setup.pins.start && window.sim.setup.pins.target && !document.querySelector('.play').disabled)));
  await page.click('.play');
  await page.waitForSelector('.arrival.in .arrival-stage canvas');
  check('the shared arrival screen opens with the world progress bar',await page.locator('.arrival [role=progressbar]').isVisible());
  await page.getByRole('button',{name:'Choose another place'}).click();
  check('cancelling arrival returns to the two pins',await state()==='setup' && await page.locator('.play').isEnabled());
  await page.click('.play');
  await page.waitForTimeout(6000);
  await shoot('loading');
  check('still nothing asked of the tracker while building',(await posts()).length===0);
  await page.waitForFunction(()=>window.sim.state==='arriving' || window.sim.state==='ready',null,{timeout:240000});
  if (await state()==='arriving') check('tracker waits through the glide to the tee',(await posts()).length===0);
  await waitFor('ready',240000);
  await page.waitForTimeout(1500);
  await shoot('ready');
  check('the arrival model clears for the shot',await page.locator('.arrival').isHidden());
  check('tracker:connect once the first shot can be taken',JSON.stringify(await posts())==='["tracker:connect"]');
  let was=await info();
  console.log('     start',await page.evaluate(()=>{const {start:s,target:t,arena:a}=window.sim;return {moved:+Math.hypot(s.x,s.z).toFixed(1),target:+Math.hypot(t.x-s.x,t.z-s.z).toFixed(1),up:+(t.y-s.y).toFixed(1),...a.topAt(t.x,t.z)};}));
  check('no shots counted yet',was.shots===0);
  const forward=[Math.sin(was.yaw),Math.cos(was.yaw)],aim=Math.atan2(was.target.x-was.x,was.target.z-was.z);
  check('faces the target',Math.abs(aim-was.yaw)<1e-6 && (was.eye[0]-was.x)*forward[0]+(was.eye[2]-was.z)*forward[1]<0);
  for (const key of ['w','a','s','d','1','2','3','Tab','e','f','v','m','Space','Enter']) {await page.keyboard.down(key==='Space'?' ':key);await page.waitForTimeout(60);await page.keyboard.up(key==='Space'?' ':key);}
  await page.mouse.move(500,400);await page.mouse.down();await page.mouse.move(900,500,{steps:6});await page.mouse.up();await page.mouse.wheel(0,400);
  await page.waitForTimeout(300);
  if (await page.evaluate(()=>window.sim.paused)) await page.keyboard.press('Escape');
  const held=await info();
  check('no key or mouse moves anything',Math.hypot(held.x-was.x,held.z-was.z)<1e-6 && Math.hypot(held.eye[0]-was.eye[0],held.eye[1]-was.eye[1],held.eye[2]-was.eye[2])<.05 && !(await page.evaluate(()=>window.rebel)));

  for (const junk of [{type:'status',ok:true},'hello',null,{type:'shot'},{type:'shot',speed:'fast'}]) await send(junk);
  check('other messages do nothing',await state()==='ready');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await shoot('menu');
  await send(shots[projectile]);
  check('the menu pauses the tracker and takes no shots',(await posts()).at(-1)==='tracker:pause' && (await info()).shots===0);
  await page.keyboard.press('Escape');
  check('resuming connects again',(await posts()).at(-1)==='tracker:connect');

  await send(shots[projectile]);
  await send(shots[projectile]);
  check('a second shot while the ball moves is not counted',(await info()).shots===1);
  for (const ms of [200,500,700]) {await page.waitForTimeout(ms);await shoot('flight');}
  await page.waitForFunction(()=>window.sim.state!=='moving',null,{timeout:60000});
  await page.waitForTimeout(300);
  await shoot('rest');
  let s=await info();
  const gone=Math.hypot(s.x-was.x,s.z-was.z),along=(s.x-was.x)*forward[0]+(s.z-was.z)*forward[1];
  console.log('     shot 1',{gone:+gone.toFixed(1),along:+along.toFixed(1),carry:+s.carry.toFixed(1),bounces:s.bounces,surface:s.surface,end:s.end});
  check('it went down the line',s.hit || s.end==='water' || gone>1);
  if (!s.hit) {
    await waitFor('ready');
    const t=await info();
    check('the next shot is from where it stopped',t.shots===1 && (s.end==='water' || Math.hypot(t.x-s.x,t.z-s.z)<.05));
    await page.waitForTimeout(800);
    await shoot('next');
    await send({...shots[projectile],motion:null,height:projectile==='golf' || projectile==='soccer'?.6:1.9,speed:14});
    await page.waitForFunction(()=>window.sim.state!=='ready',null,{timeout:5000});
    await page.waitForFunction(()=>window.sim.state==='ready' && !window.sim.follow.blending || window.sim.state==='won',null,{timeout:60000,polling:100});
    s=await info();
    console.log('     shot 2, no motion',{moved:+Math.hypot(s.x-t.x,s.z-t.z).toFixed(1),end:s.end});
    check('a shot without motion plays too',s.shots===2 && Math.hypot(s.x-t.x,s.z-t.z)>1);
  }
  if (process.argv.includes('--stress')) console.log('     stress',JSON.stringify(await page.evaluate(()=>{
    // Many lies and shots in the real world, run at once: every ball must come to rest, above ground and out of the walls.
    const {play,arena,ball,start}=window.sim,keep={...play.state};
    let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const out={shots:0,unrested:0,under:0,inside:0,stuck:0,water:0,lost:0,roof:0,slowest:0,examples:[]};
    let at={x:start.x,y:start.y+ball.radius,z:start.z};
    for (let k=0;k<260;k++) {
      if (k%13===0) {const p=arena.openNear(start.x+(random()-.5)*260,start.z+(random()-.5)*260);at={x:p.x,y:p.y+ball.radius,z:p.z};}
      play.place(at.x,ball.ground?at.y:at.y+ball.release,at.z);
      const v=3+random()*(ball.id==='golf'?60:24),a=random()*Math.PI*2,e=random()*.9;
      play.launch({vx:Math.sin(a)*Math.cos(e)*v,vy:Math.sin(e)*v,vz:Math.cos(a)*Math.cos(e)*v},k);
      const t0=performance.now();
      let n=0;
      while (play.moving && n++<60*70) play.update(1/60);
      out.slowest=Math.max(out.slowest,(performance.now()-t0)/Math.max(1,n));
      const s=play.state,g=arena.view.groundAt(s.x,s.z,s.y),top=arena.topAt(s.x,s.z);
      out.shots++;
      const bad=why=>{out[why]++;if (out.examples.length<8) out.examples.push({why,k,v:+v.toFixed(1),from:[at.x,at.y,at.z].map(q=>+q.toFixed(2)),to:[s.x,s.y,s.z].map(q=>+q.toFixed(2)),ground:g && +g.y.toFixed(2),top:top && +top.y.toFixed(2),end:s.end,surface:s.surface,time:+s.time.toFixed(1)});};
      if (play.moving || s.time>=44.9) bad('unrested');
      if (s.end==='water') out.water++;
      else if (s.end==='lost') bad('lost');
      else if (g && s.y<g.y-.05) bad('under');
      else if (top?.roof && s.y<top.y-.5 && !arena.view.raycast(s.x,s.y+.05,s.z,0,1,0,60,{posts:false,ground:false})) bad('inside');
      else if (top?.roof && Math.abs(s.y-ball.radius-top.y)<.3) out.roof++;
      if (Math.hypot(s.x-at.x,s.z-at.z)<.5 && v>4) bad('stuck');
      at=s.end?{x:at.x,y:at.y,z:at.z}:{x:s.x,y:s.y,z:s.z};
      if (Math.hypot(at.x-start.x,at.z-start.z)>420) at={x:start.x,y:start.y+ball.radius,z:start.z};
    }
    play.place(keep.x,keep.y,keep.z);
    return out;
  }),null,1));
  // Then a steady hand: each shot sized to what is left, until the target is hit.
  let blocked=0;
  for (let k=0;k<want && !(await info()).hit;k++) {
    was=await info();
    const d=Math.hypot(was.target.x-was.x,was.target.z-was.z),up=projectile==='frisbee'?Math.min(.5,.1+blocked*.2):Math.min(1.25,.35+blocked*.3),v=Math.min(60,Math.max(3,Math.sqrt(d*9.81/Math.max(.3,Math.sin(2*up)))*(projectile==='frisbee'?.62:.8)*(1+blocked*.12)));
    await send({type:'shot',x:.5,y:.2,speed:v,motion:[0,v*Math.sin(up),v*Math.cos(up)],depth:3.35,height:projectile==='golf' || projectile==='soccer'?.9:1.6,contactX:0});
    await page.waitForTimeout(400);
    await page.waitForFunction(()=>window.sim.hit || window.sim.state==='ready' && !window.sim.follow.blending,null,{timeout:60000,polling:50});
    s=await info();
    blocked=Math.hypot(s.target.x-s.x,s.target.z-s.z)>d*.8?blocked+1:0;
    if (s.hit) {await shoot('hit');check('the hit pauses the tracker',(await posts()).at(-1)==='tracker:pause');}
    const g=await page.evaluate(()=>{const s=window.sim.play.state,g=window.sim.arena.view.groundAt(s.x,s.z,s.y);const near=[];for (let k=0;k<8;k++) {const a=k*Math.PI/4,h=window.sim.arena.env.solid(s.x,s.y,s.z,Math.sin(a),0,Math.cos(a),3);near.push(h?[+h.t.toFixed(2),h.kind,h.material,+h.ny.toFixed(2)].join('/'):'-');}for (const d of [1,-1]) {const h=window.sim.arena.env.solid(s.x,s.y,s.z,0,d,0,3);near.push((d>0?'up ':'down ')+(h?[+h.t.toFixed(3),h.kind,h.material,+h.ny.toFixed(2)].join('/'):'-'));}return {above:g?+(s.y-g.y).toFixed(3):null,surface:g?.surface,near};});
    if (process.argv.includes('--debug')) console.log(JSON.stringify(g));
    if (process.argv.includes('--why')) await shoot('why');
    if (process.argv.includes('--why')) console.log('why',JSON.stringify(await page.evaluate(()=>{
      const {play,target,arena}=window.sim,s=play.state,dx=target.x-s.x,dz=target.z-s.z,l=Math.hypot(dx,dz),out={lie:[s.x,s.y,s.z].map(v=>+v.toFixed(1)),left:+l.toFixed(1)};
      for (const h0 of [.3,1,2]) {const h=arena.view.raycast(s.x,s.y+h0,s.z,dx/l,0,dz/l,l,{});out['ray'+h0]=h && {t:+h.t.toFixed(1),kind:h.kind,material:h.material,c:h.collider?.kind};}
      out.fences=arena.view.colliders((s.x+target.x)/2,(s.z+target.z)/2,l/2+1).filter(c=>c.kind==='fence' && !c.gone).map(c=>[c.material,+(c.y1-s.y).toFixed(1)]).slice(0,6);
      out.plants=(arena.view.source.plants?.shrubs((s.x+target.x)/2,(s.z+target.z)/2,l/2+1) ?? []).filter(p=>p.height>.6).map(p=>[p.name,+p.height.toFixed(1)]).slice(0,8);
      return out;})));
    console.log('     shot',s.shots,{left:+d.toFixed(1),speed:+v.toFixed(1),then:+Math.hypot(s.target.x-s.x,s.target.z-s.z).toFixed(1),surface:s.surface,end:s.end,hit:s.hit});
  }
  s=await info();
  check('the target was hit',s.hit);
  if (s.hit) {
    await waitFor('won');
    await page.waitForTimeout(300);
    await shoot('won');
    check('the count is shown',await page.evaluate(()=>document.querySelector('[role=dialog] h1').textContent===`${window.sim.shots} ${window.sim.shots===1?'shot':'shots'}`));
    await page.click('text=Play again');
    await waitFor('ready');
    const a=await info(),b=await page.evaluate(()=>window.sim.start);
    check('playing again starts over from the first pin',a.shots===0 && !a.hit && Math.hypot(a.x-b.x,a.z-b.z)<1e-6 && (await posts()).at(-1)==='tracker:connect');
  }
  await page.keyboard.press('Escape');
  await page.click('text=New location');
  check('leaving pauses the tracker',(await posts()).at(-1)==='tracker:pause' && await state()==='setup');
  const p=await posts();
  check('connect and pause always alternate',p.every((m,i)=>m===(i%2?'tracker:pause':'tracker:connect')));
  // The same page, left while playing.
  await page.goto(`${root}index.html`,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('.sheet input[type=text]:visible',{timeout:60000});
  check('the ordinary entry still opens on its own start screen',await page.locator('.sheet input[type=text]:visible').count()===1);
} catch (error) {
  console.log('FAIL',error);process.exitCode=1;
  await shoot('error').catch(()=>{});
}
console.log([...new Set(logs)].slice(0,20).join('\n') || 'no console errors');
await session.close();
process.exit(process.exitCode ?? 0);
