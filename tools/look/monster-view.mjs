// How well the giant of Save the City is seen: whole rounds, stepped as fast as they go and never drawn, at one place.
// node tools/look/monster-view.mjs --at 44.9772,-93.2654 [--name x] [--player usual|none|weak] [--from lat,lon] [--minutes n] [--seed 1] [--dist dir --nobuild] [--seconds 300] [--monster talon]
// --rounds n: that many rounds after one another over the same town, a line each: what it does in one is partly chance.
// Every quarter second of play: the share of its body (by size) that is in the picture with nothing before it, and whether its head is;
// and "in": the share of it that is inside something that stands, more than a metre deep (deep: the worst moment; long: seconds on end over 3 %).
// "up": how steeply the picture looks up, in degrees (half of the time, a tenth of it, the most); sky: the share of the time with nothing but sky about it.
import {arg,flag,launch} from './lib.mjs';
import {measure} from './view-measure.mjs';

const at=arg('at','44.9772,-93.2654').split(',').map(Number),name=arg('name',at.join(',')),session=await launch({width:1280,height:720}),page=await session.context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(String(e.stack).slice(0,600)));
let heard=Infinity,memory=null;
page.on('crash',()=>{console.error(name,'the page has crashed (out of memory?)');console.log(name,'crashed');process.exit(1);});
const began=Date.now(),tell=text=>console.error(`${name} ${((Date.now()-began)/1000).toFixed(0)} s: ${text}`);
page.on('console',m=>{if (m.text().startsWith('at ')) {heard=Date.now();if (/of play/.test(m.text()) && memory) memory.send('Runtime.getHeapUsage').then(u=>tell(`${m.text()}, ${Math.round(u.usedSize/1e6)} MB of script and ${Math.round((u.backingStorageSize ?? 0)/1e6)} MB of arrays`),()=>{});else tell(m.text());}else if (m.type()==='error') errors.push(m.text().slice(0,900));});
try {
  if (arg('monster','')) await page.addInitScript(id=>localStorage.setItem('rebelsmith.monster',JSON.stringify({monster:id})),arg('monster',''));
  await page.addInitScript(seed=>{
    // An error the page itself writes comes with where it came from, once each.
    const say=console.error,said=new Set();console.error=(...a)=>{const text=a.map(q=>q?.isBufferGeometry?`geometry ${q.name} ${q.type} ${Object.entries(q.attributes).map(([k,v])=>k+v.count).join(' ')} parent ${q.userData?.name ?? ''}`:String(q?.stack ?? q)).join(' ');if (said.has(text)) return;said.add(text);say(text+(new Error().stack ?? '').split('\n').slice(2,9).join(' < ').replace(/https?:\S+\/assets\//g,''));};
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>window.send=data=>f({data})}});
    let x=seed>>>0;Math.random=()=>{x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  },Number(arg('seed',1)));
  await page.goto(session.url.replace(/index\.html$/,'')+`simulator.html?mode=monster&qa&quality=${arg('quality','balanced')}`);
  await page.waitForFunction(()=>window.monster?.setup.map,null,{timeout:400000});
  await page.evaluate(([lat,lon])=>window.monster.setup.set('start',lat,lon),at);
  await page.waitForSelector('.play:enabled,.setup .bad',{timeout:400000});
  // --from lat,lon: the start of its way is put there.
  if (arg('from','')) {await page.evaluate(([lat,lon])=>window.monster.setup.pull(lat,lon),arg('from','').split(',').map(Number));await page.waitForSelector('.play:enabled,.setup .bad',{timeout:400000});}
  await page.click('.play',{timeout:400000}).catch(async()=>{throw new Error('no way: '+await page.locator('.setup .status').textContent());});
  await page.waitForFunction(()=>['reveal','choose','setup'].includes(window.monster.state) /* reveal: before there was a setup */,null,{timeout:4000000,polling:300});
  memory=await session.context.newCDPSession(page);
  tell('loaded');
  if (await page.evaluate(()=>window.monster.state)==='choose') await page.evaluate(minutes=>window.monster.start({minutes,skip:true}),Number(arg('minutes',0)));
  // --prof file: the JS of it all, sampled every half millisecond.
  const cdp=arg('prof','')?await session.context.newCDPSession(page):null;
  if (cdp) {await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});await cdp.send('Profiler.start');}
  // --watch s: a page that says nothing for that long is stopped for a moment, and where it was is told; five times at most.
  if (arg('watch','')) {
    const dog=await session.context.newCDPSession(page);let stops=0;
    await dog.send('Debugger.enable');
    dog.on('Debugger.paused',async({callFrames})=>{
      tell('stuck: '+callFrames.slice(0,14).map(f=>`${f.functionName || '?'} ${f.url.split('/').pop()}:${f.location.lineNumber+1}`).join(' < '));
      if (stops===1) for (const f of callFrames.slice(0,5)) for (const s of f.scopeChain.slice(0,2)) if (s.type==='local' || s.type==='block') {
        const {result}=await dog.send('Runtime.getProperties',{objectId:s.object.objectId,ownProperties:true}).catch(()=>({result:[]}));
        console.error('   ',f.functionName,s.type,result.map(q=>`${q.name}=${q.value?.value ?? q.value?.description?.slice(0,40)}`).join(', ').slice(0,900));
      }
      await dog.send('Debugger.resume').catch(()=>{});
    });
    const every=Number(arg('watch',20))*1000,timer=setInterval(()=>{if (Date.now()-heard>every && stops<5) {stops++;heard=Date.now()-every+6000;dog.send('Debugger.pause').catch(()=>{});}},1500);timer.unref?.();
  }
  heard=Date.now();
  const rounds=Number(arg('rounds',1));
  for (let k=1;k<rounds;k++) {
    console.log(JSON.stringify({name:`${name} ${k}`,...await page.evaluate(measure,{kind:arg('player','usual'),most:Number(arg('seconds',420))})}));
    heard=Date.now();
    // Try Again, as a player does it. The page's own loop goes on by itself meanwhile.
    await page.waitForFunction(()=>window.monster.state==='finished',null,{timeout:60000,polling:200});
    await page.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent && b.textContent.trim()==='Try again').at(-1).click());
    await page.waitForFunction(()=>window.monster.state==='playing',null,{timeout:120000,polling:200});
    tell(`round ${k+1}`);heard=Date.now();
  }
  const out=await page.evaluate(measure,{kind:arg('player','usual'),most:Number(arg('seconds',420))});
  if (cdp) {const {profile}=await cdp.send('Profiler.stop'),{writeFile}=await import('node:fs/promises');await writeFile(arg('prof'),JSON.stringify(profile));}
  console.log(JSON.stringify({name,...out}));
} catch (error) {console.error(name,error.message);process.exitCode=1;}
finally {
  for (const e of new Set(errors)) console.log(name,'error',e);
  if (errors.length && flag('strict')) process.exitCode=1;
  await page.close().catch(()=>{});await session.close();
}
