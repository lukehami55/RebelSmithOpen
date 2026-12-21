// What the creature costs the card: node tools/creature/time.mjs <out.json> [--also cache,read-only] [--quality high] [--hour 12] [--turns 14] [--width 2560 --height 1440]
// Draws a public street with it walking there and without it, in turns, and takes the difference; its moving shadow is in it.
// `paired` is the mean of the differences between neighbouring turns and its standard error: what else runs on the card falls out of it.
import {writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {arg,cache,launch} from '../look/lib.mjs';
import {cacheAlso} from '../look/cache-also.mjs';
import {fileURLToPath} from 'node:url';

const out=process.argv[2],ENV=process.env.CREATURE_ENV ?? fileURLToPath(new URL('.venv',import.meta.url)),quality=arg('quality','high');
const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1'},cacheDir:ENV+'/vite-cache-street',optimizeDeps:{entries:['tools/creature/street.html']}});
await server.listen();
const session=await launch({url:server.resolvedUrls.local[0],cached:false,width:+arg('width','2560'),height:+arg('height','1440')});
await cache(session.context,ENV+'/http-cache');
await cacheAlso(session.context,arg('also',''));
const page=await session.context.newPage(),mid=(l,f=.5)=>+[...l].sort((a,b)=>a-b)[Math.floor(l.length*f)].toFixed(3),result={quality,size:page.viewportSize(),places:{}};
await page.goto(`${session.url}tools/creature/street.html?at=${arg('at','44.975858,-93.26976')}&heading=${arg('heading','121')}&hour=${arg('hour','12')}&quality=${quality}`);
await page.waitForFunction(()=>window.street?.ready,null,{timeout:300000,polling:500});
for (const [name,far] of [['near, 75 m',75],['far, 170 m',170]]) {
  await page.evaluate(far=>{const s=window.street;s.place(far,0,20);s.run(2);s.look([0,3,1.7],[far,0,28],far<100?62:40);},far);
  await page.waitForTimeout(12000);
  const r=await page.evaluate(n=>window.street.measure(n,60),+arg('turns','14'));
  const turn=45,pairs=[];
  for (let i=0;i+turn<=Math.min(r.with.length,r.without.length);i+=turn) pairs.push(mid(r.with.slice(i,i+turn))-mid(r.without.slice(i,i+turn)));
  const mean=pairs.reduce((a,b)=>a+b,0)/pairs.length,error=Math.sqrt(pairs.reduce((a,b)=>a+(b-mean)**2,0)/(pairs.length-1)/pairs.length);
  result.places[name]={paired:[+mean.toFixed(3),+error.toFixed(3)],gpuWith:mid(r.with),gpuWithout:mid(r.without),gpuCost:+(mid(r.with)-mid(r.without)).toFixed(3),gpuCostQuarter:+(mid(r.with,.25)-mid(r.without,.25)).toFixed(3),script:mid(r.script),script99:mid(r.script,.99),info:r.info,raw:{with:r.with,without:r.without}};
  const {raw,...said}=result.places[name];console.log(name,JSON.stringify(said));
}
result.card=await page.evaluate(()=>{const gl=window.street.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(e.UNMASKED_RENDERER_WEBGL);});
await writeFile(out,JSON.stringify(result));
await session.close();await server.close();
process.exit(0);
