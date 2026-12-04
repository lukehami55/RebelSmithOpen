// Frame cost along a fixed flight. node tools/look/perf.mjs [--gpu radeon] [--query ...] [--url ...]
import {chromium} from 'playwright';
import {build,preview} from 'vite';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[arg('gpu','radeon')]) && !a.software);
const outDir=resolve(arg('dist','work/dist-look'));
if (!process.argv.includes('--nobuild') && !existsSync(outDir+'/.frozen')) await build({logLevel:'error',build:{outDir,emptyOutDir:true}});
const server=await preview({logLevel:'error',build:{outDir},preview:{port:0,host:'127.0.0.1'}});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-gpu-vsync','--disable-frame-rate-limit',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
const page=await browser.newPage({viewport:{width:Number(arg('width','1600')),height:Number(arg('height','900'))}});
page.on('pageerror',e=>console.log('pageerror',e.message));
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${arg('page','index.html')}?at=${arg('at','45.0345,-93.4150')}&qa=1&${arg('query','')}`);
await page.waitForFunction(()=>window.rebel,null,{timeout:60000});
await page.evaluate(()=>window.rebel.begin?.());
await page.waitForFunction(()=>window.rebel?.state==='play',null,{timeout:150000,polling:500}).catch(()=>console.log('not settled'));
const result=await page.evaluate(async()=>{
  const out={},r=window.rebel,gl=r.renderer.getContext();
  const run=async(name,pose)=>{
    r.go(...pose);
    await new Promise(f=>setTimeout(f,1200));
    const times=[];
    let last=performance.now();
    const px=new Uint8Array(4);
    for (let i=0;i<30;i++) {
      r.draw();
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
      const n=performance.now();times.push(n-last);last=n;
    }
    times.sort((a,b)=>a-b);
    out[name]={ms:+times[15].toFixed(1),p95:+times[28].toFixed(1),calls:r.renderer.info.render.calls,tris:r.renderer.info.render.triangles};
  };
  await run('street',[0,0,1.7,30,-2]);
  await run('roof',[30,70,28,-20,-13]);
  await run('drone',[90,150,95,-28,-22]);
  return out;
});
console.log(JSON.stringify(result));
await browser.close();await server.close();process.exit(0);
