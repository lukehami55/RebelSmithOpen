// Short films of the creature, frame by frame at 30 a second: node tools/creature/film.mjs <out dir> <street|turn|acts|walk> [--ffmpeg path] [--also cache,read-only] [--hour 19.5]
import {mkdir,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createServer} from 'vite';
import {arg,cache,launch} from '../look/lib.mjs';
import {cacheAlso} from '../look/cache-also.mjs';
import {fileURLToPath} from 'node:url';

const [out,what]=process.argv.slice(2),ENV=process.env.CREATURE_ENV ?? fileURLToPath(new URL('.venv',import.meta.url)),hour=arg('hour',what==='street'?'19.5':'11'),RATE=30;
const tmp=`${out}/_${what}`;
await mkdir(tmp,{recursive:true});
const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1'},cacheDir:ENV+'/vite-cache-street',optimizeDeps:{entries:['tools/creature/street.html','tools/creature/viewer.html']}});
await server.listen();
const session=await launch({url:server.resolvedUrls.local[0],cached:false,width:1280,height:720});
await cache(session.context,ENV+'/http-cache');
await cacheAlso(session.context,arg('also',''));
const page=await session.context.newPage();
page.on('pageerror',e=>console.log('pageerror',String(e.stack).slice(0,700)));
let n=0;
const shot=()=>page.screenshot({path:`${tmp}/${String(n++).padStart(5,'0')}.jpg`,type:'jpeg',quality:93});
if (what==='street') {
  await page.goto(`${session.url}tools/creature/street.html?at=${arg('at','44.975858,-93.26976')}&heading=${arg('heading','121')}&hour=${hour}&quality=high`);
  await page.waitForFunction(()=>window.street?.ready,null,{timeout:300000,polling:500});
  await page.evaluate(()=>{const s=window.street;s.place(235,-2);s.run(6,6.5);s.look([0,3,1.7],[190,0,26],44);});
  await page.waitForTimeout(12000);
  await page.evaluate(()=>window.street.hold(true));
  // it comes down the street past the eye's cross-roads, stops, roars, beats its tail and breathes fire's breath
  for (let i=0;i<RATE*34;i++) {
    await page.evaluate(([i,R])=>{
      const s=window.street,c=s.creature,t=i/R,go=t<15?6.5:Math.max(0,6.5-(t-15)*4);
      if (i===Math.round(18.5*R)) c.act('roar');
      if (i===Math.round(25*R)) c.act('swipe',{side:'L'});
      if (i===Math.round(29.5*R)) c.act('stomp',{side:'R'});
      const a=c.at,w=s.way,far=a.x*w.x+a.z*w.z;
      s.look([0,4,1.75],[far,0,Math.max(26,36-far*.05)],Math.min(48,36+Math.max(0,190-far)*.13));
      s.frame(1/R,go);
    },[i,RATE]);
    await shot();
  }
} else {
  await page.goto(`${session.url}tools/creature/viewer.html?still&hour=${hour}${what==='rough'?'&rough=1':''}`);
  await page.waitForFunction(()=>window.viewer?.ready,null,{timeout:120000});
  const frame=(eye,to,fov,speed=0,spin=0)=>page.evaluate(([e,t,f,v,w,h])=>{
    viewer.run(h,v,w,h/2);
    const c=viewer.creature.at;viewer.look([c.x+e[0],c.y+e[1],c.z+e[2]],[c.x+t[0],c.y+t[1],c.z+t[2]],f);viewer.draw();
  },[eye,to,fov,speed,spin,1/RATE]);
  if (what==='turn') for (let i=0;i<RATE*14;i++) {const a=i/RATE/14*2*Math.PI+.5;await frame([Math.sin(a)*112,24,Math.cos(a)*112-8],[0,28,-8],36);await shot();}
  else if (what==='walk' || what==='rough') {
    await page.evaluate(()=>viewer.run(6,6.5));
    for (const [e,t,f] of [[[120,12,-6],[0,27,-8],34],[[0,8,118],[0,29,0],32],[[-58,5,66],[0,28,0],44]]) for (let i=0;i<RATE*8;i++) {await frame(e,t,f,6.5);await shot();}
  } else {
    const list=[['roar',{},5],['swipe',{side:'L'},4],['swipe',{side:'R'},4],['stomp',{side:'L'},4],['tail',{side:'L'},4.6],['breath',{seconds:2.4,inhale:3},7],['shield',{seconds:1.6},4],['stagger',{side:'L',strength:1},3.2],['reel',{},8],['topple',{yaw:.6},7],['rise',{},8]];
    for (const [name,o,s] of list) {
      await page.evaluate(([name,o])=>viewer.creature.act(name,o),[name,o]);
      for (let i=0;i<RATE*s;i++) {await frame([84,17,98],name==='topple' || name==='rise'?[8,18,10]:[0,28,-4],name==='topple' || name==='rise'?46:38);await shot();}
      await page.evaluate(()=>viewer.creature.stop());
    }
  }
}
await session.close();await server.close();
execFileSync(arg('ffmpeg','ffmpeg'),['-y','-loglevel','error','-framerate',String(RATE),'-i',`${tmp}/%05d.jpg`,'-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',`${out}/${what}.mp4`]);
await rm(tmp,{recursive:true});
console.log(what,n,'frames');
process.exit(0);
