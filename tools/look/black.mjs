// Is there a picture at all when a simulator game on Best begins? On 1 January 2027 a whole round of Getaway was black: the light meter began from
// a store nothing had been drawn into, and only a leap of the eye or a held picture starts it afresh. Every game is loaded with an even and an
// odd number of pictures drawn behind the loading screen (the meter's two stores change places with each): one more is drawn right before the
// first one seen where the number is not the one wanted, with the eye and the count of turns put back as they were.
// node tools/look/black.mjs [--games chase,golf,destruction,fire,monster] [--ends even,odd] [--monster talon] [--stall] [--out work/black]
// --stall: then, in play, a page that stands for 3 s, one that is frozen for 4 s (a tab in the background), and graphics that are lost.
import {mkdir} from 'node:fs/promises';
import {arg,flag,launch} from './lib.mjs';

const out=arg('out','work/black'),games=arg('games',arg('modes','chase,golf,destruction,fire,monster')).split(','),ends=arg('ends','even,odd').split(','),quality=arg('quality','high');
await mkdir(out,{recursive:true});
const session=await launch();
session.context.setDefaultTimeout(120000); // a busy machine
const GAME='(window.chase || window.sim || window.sandbox || window.fire || window.monster)';
let black=0,unjudged=0,n=0;
async function bright(page,path) {
  const data=(await page.screenshot({path,quality:85})).toString('base64');
  return page.evaluate(async data=>{
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),image=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));
    const canvas=new OffscreenCanvas(64,36),g=canvas.getContext('2d');
    g.drawImage(image,0,image.height*.35,image.width,image.height*.4,0,0,64,36);
    const d=g.getImageData(0,0,64,36).data;let sum=0;
    for (let i=0;i<d.length;i+=4) sum+=(d[i]+d[i+1]+d[i+2])/3;
    return Math.round(sum/(d.length/4));
  },data);
}
/** In the page: counts the hidden pictures and makes their number even (0) or odd (1). */
function hook(want) {
  const log=window.blackLog=[];
  function look() {
    requestAnimationFrame(look);
    const g=window.chase || window.sim || window.sandbox || window.fire || window.monster,stage=g?.stage ?? g?.kit?.stage,view=stage?.view;
    if (!view || view.blackHook) return;
    view.blackHook=true;
    const {render,turn}=view,eye=stage.camera.position;
    let hidden=0,turns=0,at=null,first=0;
    view.turn=function() {turns++;return turn.call(this);};
    view.render=function(most=Infinity) {
      if (most<Infinity) {hidden++;turns=0;at=eye.clone();}
      else if (hidden) {
        const now=eye.clone(),extra=hidden%2!==want,missed=turns;
        log.push({hidden,extra,leap:Math.round(now.distanceTo(at)),turns});
        if (extra) {eye.copy(at);render.call(this,2);eye.copy(now);for (let i=0;i<missed;i++) turn.call(this);}
        hidden=0;
      }
      if (most===Infinity) {
        // What starts the meter afresh later on: a leap of the eye, or a picture that was held.
        if (at && log.length<12 && (eye.distanceTo(at)>=60 || turns>20)) log.push({later:Math.round(performance.now()-first),leap:Math.round(eye.distanceTo(at)),turns});
        first||=performance.now();turns=0;at=eye.clone();
      }
      return render.call(this,most);
    };
  }
  requestAnimationFrame(look);
}
try {
  for (const game of games) for (const end of ends) {
    const page=await session.context.newPage(),began=Date.now(),id=`${String(n++).padStart(2,'0')}-${game}-${end}`,errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(hook,end==='odd'?1:0);
    if (arg('monster','')) await page.addInitScript(id=>localStorage.setItem('rebelsmith.monster',JSON.stringify({monster:id})),arg('monster',''));
    const light=[],see=async what=>{const l=await bright(page,`${out}/${id}-${light.length}.jpg`);light.push(l);return `${what ?? await page.evaluate(`${GAME}.state`)} ${l}`;};
    try {
      await page.goto(session.url.replace(/index\.html$/,'')+`simulator.html?qa&click&quality=${quality}&${game==='golf'?'projectile':'mode'}=${game}${game==='destruction'?'&projectile=frisbee':''}${game==='fire'?'&at=41.7508,-88.1535':''}`,{timeout:180000});
      if (game!=='fire') {
        await page.waitForFunction(`${GAME}?.setup.map`,null,{timeout:120000});
        await page.evaluate(game=>{
          const {setup}=window.chase || window.sim || window.sandbox || window.monster;
          setup.map.fly({lat:44.9778,lon:-93.265},15);setup.set('start',44.9778,-93.265);
          if (game==='chase') setup.set('target',44.9759,-93.261);
          if (game==='golf') setup.set('target',44.9768,-93.263);
        },game);
        await page.waitForSelector('.play:enabled',{timeout:60000});
        await page.click('.play');
      }
      // (Only what is seen of the place itself: behind "building" and "loading" there is the loading screen. In Save the City that is the flight over the town.)
      await page.waitForFunction(`(()=>{const g=${GAME};return ['choose','opening','arrival','arriving','ready','playing','boarding'].includes(g?.state);})()`,null,{timeout:420000,polling:100});
      const said=[];
      for (let i=0;i<5;i++) {said.push(await see());await page.waitForTimeout(1100);}
      const dark=light.filter(l=>l<25).length>1;
      if (dark) black++;
      console.log(id,dark?'BLACK':'ok',said.join(' | '),JSON.stringify(await page.evaluate(()=>window.blackLog)),`${Math.round((Date.now()-began)/1000)} s`,errors.join('; '));
      if (flag('stall') && end===ends.at(-1)) {
        const play=()=>page.waitForFunction(`['playing','ready'].includes(${GAME}?.state)`,null,{timeout:30000});
        await play();
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>{const until=performance.now()+3000;while (performance.now()<until);done();})));
        const stood=[await see('after 3 s standing')];await page.waitForTimeout(1500);stood.push(await see('later'));
        const cdp=await page.context().newCDPSession(page);
        await cdp.send('Page.setWebLifecycleState',{state:'frozen'});await new Promise(done=>setTimeout(done,4000));
        await cdp.send('Page.setWebLifecycleState',{state:'active'});await page.waitForTimeout(300);
        stood.push(await see('after 4 s frozen'));await page.waitForTimeout(1500);stood.push(await see('later'));
        if (light.slice(-4).some(l=>l<25) && !dark) black++;
        console.log(id,'long frames in play:',stood.join(' | '));
        await page.evaluate(()=>{const g=window.chase || window.sim || window.sandbox || window.fire || window.monster,{renderer}=g.stage ?? g.kit.stage;renderer.forceContextLoss();});
        await page.waitForTimeout(1200);
        console.log(id,'graphics lost: then in',await page.evaluate(`${GAME}.state`),'|',(await page.locator('.setup [role=status],.setup .status').first().textContent().catch(()=>'')).slice(0,90));
      }
    } catch (error) {
      unjudged++;
      console.log(id,'not judged:',error.message.split('\n')[0],await page.evaluate(`${GAME}?.state`).catch(()=>''),errors.join('; '));
      await page.screenshot({path:`${out}/${id}-failed.jpg`,quality:80}).catch(()=>{});
    }
    await page.close();
  }
  console.log('black:',black,'not judged:',unjudged);
} finally {await session.close();}
// Black pictures are what the run is there to find, and its words say so; only what could not be judged is a failed run.
process.exitCode=unjudged?2:0;
