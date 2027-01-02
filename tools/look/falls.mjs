// Where the helicopter goes as the monster of Save the City falls, for many falls in one loaded place: it is brought down at many points of its
// road, each time toward another side, and in every picture from then to the results (and of every second replay) the eye has to keep off its body.
// node tools/look/falls.mjs --at 41.8786,-87.6359 [--name x] [--falls 12] [--least 8] [--film] (a picture of every second of each fall) [--out work/falls] [--dist dir --nobuild]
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
    window.go=async(done,most,each)=>{let near=99,when=0,lost=0,run=0,shots=0;const until=new Function('return '+done);let n=0;for (;n<most*30 && !until();n++) {each?.(n);window.step();const d=window.room();if (fight.creature.object.visible && d<near) {near=d;when=n/30;}if (window.film!==undefined && window.shot && fight.state==='fall' && shots<14 && ++window.fell%30===1) {shots++;window.drawn=true;window.step();window.drawn=false;await window.shot(`${window.film}-fall-${String(Math.round(window.fell/30)).padStart(2,'0')}`);}
      if (fight.state==='fall' && n%3===0) {run=window.shown()<.25?run+.1:0;lost=Math.max(lost,run);}if (n%4===3) await new Promise(r=>setTimeout(r,2));}return {near:+near.toFixed(1),lost:+lost.toFixed(1),when:+when.toFixed(1),seconds:+(n/30).toFixed(1)};};
    window.press=text=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent && b.textContent.trim()===text).at(-1).click();
  });
  const shot=async label=>{await page.evaluate(()=>{window.drawn=true;window.step();window.drawn=false;});await page.screenshot({path:`${out}/${name}-${label}.jpg`,quality:85});};
  await page.evaluate(()=>document.querySelector('.flyover .rs-play').click());await page.waitForTimeout(950);
  await page.evaluate(async()=>{await window.go('false',1);window.send({type:'shot',x:.5,y:.5,speed:12});await window.go("window.monster.state==='playing'",40);});
  for (let k=0;k<falls;k++) {
    const on=(k+.5)/falls,far=await page.evaluate(async([on,k])=>{
      window.film=String(k).padStart(2,'0');window.fell=0;const m=window.monster,f=m.fight,r=f.round;r.s=Math.max(r.s,m.way.length*on*.93);
      const way=await window.go('false',14);
      Object.assign(r,{hp:3,temper:2});
      const until=await window.go("window.monster.fight.round.state==='reel'",40,n=>{if (n%22===0) window.send(window.aim());});
      // Not at the same moment of its swaying each time: so it goes to one side here and to another there.
      const reel=await window.go(`window.monster.fight.round.reeling>${3.4+k%4*1.7}`,14);
      const fall=await window.go("window.monster.state==='finished'",40,n=>{if (n%20===0 && f.state==='play') window.send(window.aim());});
      const card=await window.go('false',3);
      return {s:Math.round(r.s),result:r.result,way,until,reel,fall,card};
    },[on,k]);
    await shot(`${String(k).padStart(2,'0')}-down`);
    if (k%2 && far.result==='won') far.replay=await page.evaluate(async()=>{window.press('Watch the fall');const a=await window.go("window.monster.state==='replay'",25),b=await window.go("window.monster.state==='finished'",40);return {near:Math.min(a.near,b.near),seconds:b.seconds};});
    // (Set on along its road it may come down on the helicopter, which flies off then: that way is no part of any round.)
    const near=Math.min(...Object.entries(far).map(([k,q])=>k==='way'?99:q?.near ?? 99)),wrong=near<least;if (wrong) bad++;if (far.fall.lost>1) blind++;
    console.log(name,String(k).padStart(2),`at ${far.s} m`,far.result,wrong?`BAD ${near} m from its body`:`${near} m`,far.fall.lost>1?`BAD out of sight for ${far.fall.lost} s of its fall`:`lost ${far.fall.lost} s`,Object.entries(far).filter(([,q])=>q?.near!==undefined).map(([k,q])=>`${k} ${q.near}`).join('  '));
    await page.evaluate(async()=>{window.press('Try again');await window.go("window.monster.state==='playing'",45);});
  }
} catch (error) {errors.push(String(error.stack).slice(0,500));}
finally {
  for (const e of new Set(errors)) console.log(name,'error',e);
  console.log(name,'falls',falls,'too near',bad,'out of sight',blind);
  if (bad || blind || errors.length) process.exitCode=1;
  await page.close().catch(()=>{});await session.close();
}
