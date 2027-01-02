// Where the helicopter goes as the monster of Save the City falls, for many falls in one loaded place: it is brought down at many points of its
// road, each time toward another side, and in every picture from then to the results (and of every second replay) the eye has to keep off its body.
// node tools/look/falls.mjs --at 41.8786,-87.6359 [--name x] [--monster talon] [--falls 12] [--least 8] [--only 10,11] (these of them alone) [--trace] (where both are, every half second) [--why] (where it was flown on to, and when; and in what it came near) [--film] (a picture of every second of each fall) [--out work/falls] [--dist dir --nobuild]
// Writes a picture of the end of each fall, and of the nearest moment's place the metres. Not one may come nearer than --least.
import {mkdir} from 'node:fs/promises';
import {arg,flag,launch} from './lib.mjs';

const at=arg('at','41.8786,-87.6359').split(',').map(Number),name=arg('name',at.join(',')),falls=Number(arg('falls',12)),least=Number(arg('least',8)),out=arg('out','work/falls');
await mkdir(out,{recursive:true});
const session=await launch({width:1280,height:720}),page=await session.context.newPage(),errors=[];let bad=0,blind=0;
page.on('pageerror',e=>errors.push(String(e.stack).slice(0,400)));
try {
  await page.addInitScript(()=>{
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>window.send=data=>f({data})}});
    let x=7;Math.random=()=>{x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
    const next=window.requestAnimationFrame.bind(window);let list=[],clock=0;
    window.requestAnimationFrame=f=>{if (!window.pump) return next(now=>{clock=now;f(now);});list.push(f);return 0;};
    window.step=()=>{const todo=list;list=[];clock+=1000/30;for (const f of todo) f(clock);};
  });
  if (arg('monster','')) await page.addInitScript(id=>localStorage.setItem('rebelsmith.monster',JSON.stringify({monster:id})),arg('monster',''));
  await page.goto(session.url.replace(/index\.html$/,'')+'simulator.html?mode=monster&qa&quality=balanced',{timeout:180000});
  await page.waitForFunction(()=>window.monster?.setup.map,null,{timeout:180000});
  // The roads are asked for at a service that does not always answer: then once more, and at last with what the screen says.
  for (let k=1;;k++) {
    await page.evaluate(([lat,lon])=>window.monster.setup.set('start',lat,lon),at);
    if (await page.waitForSelector('.play:enabled',{timeout:75000}).then(()=>true,()=>false)) break;
    const says=await page.locator('.setup .status').textContent().catch(()=>'nothing');console.error(name,'no way yet:',says);
    if (k===5) throw Error('no way: '+says);
  }
  await page.click('.play');
  await page.waitForFunction(()=>['choose','setup'].includes(window.monster.state),null,{timeout:1500000,polling:200});
  await page.waitForFunction(()=>document.querySelector('.arrival').hidden,null,{timeout:25000});
  if (flag('film')) await page.exposeFunction('shot',label=>page.screenshot({path:`${out}/${name}-${label}.jpg`,quality:85}).then(()=>{}));
  await page.evaluate(()=>{
    window.pump=true;
    const m=window.monster,{stage,fight}=m,c=stage.camera,draw=stage.draw,p=new c.position.constructor();
    stage.draw=dt=>{if (window.drawn) draw(dt);else {c.updateMatrixWorld();stage.scene.dispatchEvent({type:'viewdrawn',target:stage.scene,camera:c,secondary:false});}};
    window.room=()=>{const at=c.position;return Math.min(...fight.creature.volumes().map(v=>{const ux=v.bx-v.ax,uy=v.by-v.ay,uz=v.bz-v.az,k=Math.max(0,Math.min(1,((at.x-v.ax)*ux+(at.y-v.ay)*uy+(at.z-v.az)*uz)/(ux*ux+uy*uy+uz*uz || 1)));return Math.hypot(at.x-v.ax-ux*k,at.y-v.ay-uy*k,at.z-v.az-uz*k)-v.r;}));};
    // The share of it that is in the picture with no house before it (as view-measure.mjs has it).
    const B=p.clone();window.shown=()=>{let all=0,shown=0;const e=c.position;for (const q of fight.creature.volumes()) if (!q.part.startsWith('tail')) for (const k of [0,.5,1]) {
      B.set(q.ax+(q.bx-q.ax)*k,q.ay+(q.by-q.ay)*k,q.az+(q.bz-q.az)*k);all+=q.r;const d=B.distanceTo(e),x=(B.x-e.x)/d,y=(B.y-e.y)/d,z=(B.z-e.z)/d;B.project(c);
      if (Math.abs(B.x)>1 || Math.abs(B.y)>1 || B.z>1) continue;const h=m.view.raycast(e.x,e.y,e.z,x,y,z,d);if (!h || h.t>=d-q.r-1.5) shown+=q.r;}return shown/all;};
    window.aim=()=>{const v=fight.creature.volumes().find(q=>q.part==='chest') ?? fight.creature.volumes()[0];p.set((v.ax+v.bx)/2,(v.ay+v.by)/2,(v.az+v.bz)/2).project(c);return {type:'shot',x:(p.x+1)/2,y:(p.y+1)/2,speed:14};};
    /** So many steps, or until done(): the nearest the eye came to the body, and where. */
    window.go=async(done,most,each)=>{window.nearest=null;let near=99,when=0,lost=0,run=0,shots=0;const until=new Function('return '+done);let n=0;for (;n<most*30 && !until();n++) {const began=performance.now();each?.(n);window.step();const d=window.room();if (window.trace && n%15===0) {const g=fight.giant.at,e=c.position;window.trace.push([done.match(/reel'|reeling|finished|false/)?.[0] ?? '',+(n/30).toFixed(1),fight.round.state,Math.round(fight.round.s),[g.x,g.y,g.z].map(Math.round).join(),[e.x,e.y,e.z].map(Math.round).join(),Math.round(d),fight.stand.riding?'rides':'',fight.creature.mode ?? ''].join(' '));}if (fight.creature.object.visible && d<near) {near=d;when=n/30;if (d<14) window.nearest=`${d.toFixed(1)} m after ${when.toFixed(1)} s: ${fight.state} ${fight.round.state} ${fight.round.act?.name ?? ''}/${fight.round.act?.stage ?? ''} ${fight.giant.mode ?? ''} ${fight.giant.plan?.name ?? ''} ${fight.stand.riding?'the helicopter on its way':''} ${fight.creature.volumes().map(v=>{const ux=v.bx-v.ax,uy=v.by-v.ay,uz=v.bz-v.az,e=c.position,k=Math.max(0,Math.min(1,((e.x-v.ax)*ux+(e.y-v.ay)*uy+(e.z-v.az)*uz)/(ux*ux+uy*uy+uz*uz || 1)));return [v.part,Math.hypot(e.x-v.ax-ux*k,e.y-v.ay-uy*k,e.z-v.az-uz*k)-v.r];}).sort((a,b)=>a[1]-b[1])[0][0]}`;}if (window.film!==undefined && window.shot && fight.state==='fall' && shots<14 && ++window.fell%30===1) {shots++;window.drawn=true;window.step();window.drawn=false;await window.shot(`${window.film}-fall-${String(Math.round(window.fell/30)).padStart(2,'0')}`);}
      if (fight.state==='fall' && n%3===0) {run=window.shown()<.25?run+.1:0;lost=Math.max(lost,run);}// The fall takes as long as it does for a player: what it comes down on is taken apart meanwhile, and that takes its real time.
      if (fight.state==='fall') await new Promise(r=>setTimeout(r,Math.max(2,33-(performance.now()-began))));else if (n%4===3) await new Promise(r=>setTimeout(r,2));}return {near:+near.toFixed(1),...window.nearest && {in:window.nearest},lost:+lost.toFixed(1),when:+when.toFixed(1),seconds:+(n/30).toFixed(1)};};
    window.press=text=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent && b.textContent.trim()===text).at(-1).click();
  });
  if (flag('trace')) await page.evaluate(()=>{window.tracing=true;});
  const shot=async label=>{await page.evaluate(()=>{window.drawn=true;window.step();window.drawn=false;});await page.screenshot({path:`${out}/${name}-${label}.jpg`,quality:85});};
  await page.evaluate(()=>document.querySelector('.flyover .rs-play').click());await page.waitForTimeout(950);
  await page.evaluate(async()=>{await window.go('false',1);window.send({type:'shot',x:.5,y:.5,speed:12});await window.go("window.monster.state==='playing'",40);});
  for (let k=0;k<falls;k++) {
    if (arg('only','') && !arg('only','').split(',').includes(String(k))) continue;
    const on=(k+.5)/falls,far=await page.evaluate(async([on,k])=>{
      if (window.tracing) window.trace=[];window.film=String(k).padStart(2,'0');window.fell=0;const m=window.monster,f=m.fight,r=f.round;r.s=Math.max(r.s,m.way.length*on*.93);
      const way=await window.go('false',14);
      // What flies does not stand where its road was set on to: it ends what it is at, and flies there, and the helicopter after it. In a round
      // the three are never apart; beaten before they are together again it would come down from half a mile off, past the door.
      const there=f.giant.airy?await window.go("(f=>{const g=f.giant,p=g.along(g.s);return Math.hypot(g.at.x-p.x,g.at.z-p.z)<70 && Math.hypot(g.at.x-f.stand.position.x,g.at.z-f.stand.position.z)<200 && !f.stand.riding;})(window.monster.fight)",60):null;
      Object.assign(r,{hp:3,temper:2});
      const until=await window.go("window.monster.fight.round.state==='reel'",40,n=>{if (n%22===0) window.send(window.aim());});
      // Not at the same moment of its swaying each time: so it goes to one side here and to another there.
      const reel=await window.go(`window.monster.fight.round.reeling>${3.4+k%4*1.7}`,14);
      const fall=await window.go("window.monster.state==='finished'",40,n=>{if (n%20===0 && f.state==='play') window.send(window.aim());});
      const card=await window.go('false',3);const q=f.rescue;window.why=q && JSON.stringify({settle:q.settle,flew:q.flew,spare:q.spare});
      return {s:Math.round(r.s),result:r.result,way,...there && {there},until,reel,fall,card};
    },[on,k]);
    if (flag('why')) console.log('  why',await page.evaluate(()=>window.why));
    if (flag('why')) for (const [part,q] of Object.entries(far)) if (q?.in && !/^(way|there)$/.test(part)) console.log('  near in',part,q.in);
    if (flag('trace')) console.log((await page.evaluate(()=>window.trace.splice(0))).join('\n'));
    await shot(`${String(k).padStart(2,'0')}-down`);
    if (k%2 && far.result==='won') far.replay=await page.evaluate(async()=>{window.press('Watch the fall');const a=await window.go("window.monster.state==='replay'",25),b=await window.go("window.monster.state==='finished'",40);return {near:Math.min(a.near,b.near),seconds:b.seconds};});
    // (Set on along its road it may come down on the helicopter, which flies off then: that way is no part of any round.)
    const near=Math.min(...Object.entries(far).map(([k,q])=>k==='way' || k==='there'?99:q?.near ?? 99)),wrong=near<least;if (wrong) bad++;if (far.fall.lost>1) blind++;
    console.log(name,String(k).padStart(2),`at ${far.s} m`,far.result,wrong?`BAD ${near} m from its body`:`${near} m`,far.fall.lost>1?`BAD out of sight for ${far.fall.lost} s of its fall`:`lost ${far.fall.lost} s`,Object.entries(far).filter(([,q])=>q?.near!==undefined).map(([k,q])=>`${k} ${q.near}`).join('  '),far.there?`together after ${far.there.seconds} s`:'');
    await page.evaluate(async()=>{window.press('Try again');await window.go("window.monster.state==='playing'",45);});
  }
} catch (error) {errors.push(String(error.stack).slice(0,500));}
finally {
  for (const e of new Set(errors)) console.log(name,'error',e);
  console.log(name,'falls',falls,'too near',bad,'out of sight',blind);
  if (bad || blind || errors.length) process.exitCode=1;
  await page.close().catch(()=>{});await session.close();
}
