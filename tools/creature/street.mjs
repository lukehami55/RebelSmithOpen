// The creature in real public streets: node tools/creature/street.mjs <out dir> [--sites id,id] [--hours 12,20.3,23] [--also cache,read-only] [--width --height]
// The places are those of tools/look/street-sites.json; answers of the survey services are kept in CREATURE_ENV/http-cache.
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'vite';
import {arg,cache,launch} from '../look/lib.mjs';
import {cacheAlso} from '../look/cache-also.mjs';
import {fileURLToPath} from 'node:url';

const out=process.argv[2],ENV=process.env.CREATURE_ENV ?? fileURLToPath(new URL('.venv',import.meta.url)),sites=JSON.parse(await readFile('tools/look/street-sites.json','utf8'));
await mkdir(out,{recursive:true});
const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1'},cacheDir:ENV+'/vite-cache-street',optimizeDeps:{entries:['tools/creature/street.html']}});
await server.listen();
const session=await launch({url:server.resolvedUrls.local[0],cached:false,width:+arg('width','1600'),height:+arg('height','900')});
await cache(session.context,ENV+'/http-cache');
await cacheAlso(session.context,arg('also',''));
// [name, where it stands along the street, aside, turned; eye (along, aside, up); aim; lens]
const SHOTS=JSON.parse(arg('shots','null')) ?? [
  ['street',[170,0,14],[0,3,1.7],[170,0,30],40],['near',[75,0,20],[12,5,1.7],[75,0,34],62],['far',[380,0,-20],[0,4,2.5],[380,0,24],24],['roof',[190,0,28],[60,-45,52],[190,0,30],45],
];
for (const id of arg('sites','minneapolis-skyway').split(',')) for (const hour of arg('hours','12').split(',')) {
  const s=sites.find(s=>s.id===id),page=await session.context.newPage();
  page.on('console',m=>{if (m.type()==='error' && !/404|Failed to load/.test(m.text())) console.log(m.text().slice(0,400));});
  page.on('pageerror',e=>console.log('pageerror',String(e.stack).slice(0,700)));
  await page.goto(`${session.url}tools/creature/street.html?at=${s.lat},${s.lon}&heading=${arg('heading',s.heading)}&hour=${hour}&quality=${arg('quality','high')}`);
  await page.waitForFunction(()=>window.street?.ready,null,{timeout:300000,polling:500}).catch(()=>console.log(id,'not settled'));
  for (const [name,at,eye,aim,fov] of SHOTS) {
    await page.evaluate(([at,eye,aim,fov])=>{const s=window.street;s.place(...at);s.run(2.4);s.look(eye,aim,fov);},[at,eye,aim,fov]);
    await page.waitForTimeout(+arg('wait','9000'));
    if (arg('say','')) console.log(name,await page.evaluate(()=>JSON.stringify({at:street.creature.at,seen:street.creature.object.visible,drawn:street.creature.object.getObjectByName('creature.body').geometry.drawRange,linking:street.linking,calls:street.renderer.info.render.calls,programs:street.renderer.info.programs.filter(p=>/creature/.test(p.cacheKey)).map(p=>p.isReady()),eye:street.stage.camera.position.toArray().map(Math.round)})));
    await page.screenshot({path:`${out}/${id}-${hour}-${name}.png`});
  }
  console.log(id,hour);
  await page.close();
}
await session.close();await server.close();
process.exit(0);
