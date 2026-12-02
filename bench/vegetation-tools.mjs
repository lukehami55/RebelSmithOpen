// Vegetation bench runner (headless Chrome on a chosen GPU).
//   node bench/vegetation-tools.mjs shoot --at lat,lon [--name x] [--out DIR] [--query "&far=80000"]
//   node bench/vegetation-tools.mjs transitions --at lat,lon [--height 1.6]
//   node bench/vegetation-tools.mjs dolly
//   node bench/vegetation-tools.mjs calibrate [--rounds 4]      rewrites src/gen/vegetation/calibration.js
// Common: --gpu radeon|nvidia (default radeon)  --size 1920x1080
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),command=process.argv[2];
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i<0?fallback:process.argv[i+1];};

async function launch(size) {
  const server=await createServer({root,configFile:resolve(root,'vite.config.js'),cacheDir:resolve(root,'node_modules/.vite-vegetation'),
    server:{port:0,host:'127.0.0.1',hmr:false,watch:null},logLevel:'error',optimizeDeps:{noDiscovery:true,
      include:['three','three/examples/jsm/loaders/HDRLoader.js','three/addons/loaders/HDRLoader.js','pmtiles','proj4','geotiff','lerc','earcut','clipper-lib']}});
  await server.listen();
  const adapters=JSON.parse(execFileSync('python',[resolve(root,'tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
  const adapter=adapters.find(a=>a.vendor==={radeon:0x1002,nvidia:0x10de}[arg('gpu','radeon')] && !a.software);
  const browser=await chromium.launch({channel:'chrome',headless:true,
    args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
  const open=async query=>{
    const page=await browser.newPage({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1});
    page.on('pageerror',e=>console.log('pageerror',e.message));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/bench/vegetation.html?qa=1${query}`);
    await page.waitForFunction(()=>window.bench?.ready,null,{timeout:300000});
    return page;
  };
  return {open,close:async()=>{await browser.close();await server.close();}};
}

// In the page: the leafiest residential road near the origin, and the longest one.
const findRoads=()=>{
  const all=[...bench.world.tiles.values()];
  let best={x:128,z:128,dx:1,dz:0},score=-1,path=[];
  for (const {tile} of all) for (const r of tile.vectors.roads) {
    if (!/residential|tertiary|secondary|unclassified|primary/.test(r.cls)) continue;
    const line=[];
    for (let i=1;i<r.points.length;i++) {
      const a=r.points[i-1],b=r.points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
      for (let s=0;s<l;s++) line.push([a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l]);
      if (l<14 || Math.max(Math.abs(x-128),Math.abs(z-128))>240) continue;
      let n=r.cls==='residential'?12:0;
      for (const t of all) for (const q of t.made.meta.list) if (Math.hypot(q.x-x,q.z-z)<40) n++;
      if (n>score) {score=n;best={x,z,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l};}
    }
    const near=line.filter(([x,z])=>Math.max(Math.abs(x-128),Math.abs(z-128))<300);
    if (near.length>path.length) path=near;
  }
  return {best,path:path.slice(0,220)};
};

const size=arg('size','1920x1080').split('x').map(Number);
if (command==='shoot') {
  const env=await launch(size),name=arg('name','place'),out=resolve(arg('out','work/vegetation'));
  mkdirSync(out,{recursive:true});
  const page=await env.open(`&at=${arg('at','45.0369,-93.4172')}&tiles=${arg('tiles','2')}${arg('query','')}`),{best:{x,z,dx,dz}}=await page.evaluate(findRoads);
  const views={car:{x,y:1.4,z,tx:x+dx*40,ty:2.5,tz:z+dz*40},back:{x,y:1.6,z,tx:x-dx*40,ty:2.5,tz:z-dz*40},
    eye:{x:x-dz*6.5,y:1.7,z:z+dx*6.5,tx:x-dz*14+dx*40,ty:3,tz:z+dx*14+dz*40},d30:{x:x-dx*45,y:30,z:z-dz*45,tx:x+dx*30,ty:0,tz:z+dz*30},
    d120:{x:x-dx*150,y:120,z:z-dz*150,tx:x+dx*60,ty:0,tz:z+dz*60},top:{x:128,y:420,z:128.1,tx:128,ty:0,tz:128}};
  for (const [view,pose] of Object.entries(views)) {
    const s=await page.evaluate(p=>{bench.pose(p);bench.frame();return bench.time(40);},pose);
    await page.screenshot({path:resolve(out,`${name}-${view}.png`)});
    console.log(name,view,`${s.ms.toFixed(1)} ms`,`${Math.round(s.tris/1000)}k tris`,`${s.draws} draws`,`lod ${s.lodMs.toFixed(2)} ms`,s.gpu);
  }
  await env.close();
} else if (command==='transitions') {
  const env=await launch([1280,720]),page=await env.open(`&at=${arg('at','45.0369,-93.4172')}&tiles=2${arg('query','')}`),{path}=await page.evaluate(findRoads);
  console.log(JSON.stringify(await page.evaluate(([path,y])=>bench.transitions({path,y}),[path,Number(arg('height','1.6'))]),(k,v)=>typeof v==='number'?+v.toFixed(2):v));
  await env.close();
} else if (command==='dolly') {
  const env=await launch([400,400]),page=await env.open('&zoo=1');
  for (const name of await page.evaluate(()=>Object.values(bench.prototypes.forms).filter(f=>f.group==='tree').map(f=>f.name))) {
    const r=await page.evaluate(n=>bench.dolly(n,{from:24}),name);
    console.log(name.padEnd(12),`largest step per metre: cover ${(r.cover*100).toFixed(1)}%, luminance ${(r.lum*100).toFixed(1)}%`);
  }
  await env.close();
} else if (command==='calibrate') {
  const file=resolve(root,'src/gen/vegetation/calibration.js'),text=readFileSync(file,'utf8'),rounds=Number(arg('rounds','4'));
  const table=JSON.parse(JSON.stringify((await import(pathToFileURL(file).href)).CALIBRATION));
  const save=()=>writeFileSync(file,text.replace(/export const CALIBRATION=[\s\S]*?;\nexport/,()=>'export const CALIBRATION={\n'+Object.entries(table).map(([k,v])=>
    `  ${k}:{${Object.entries(v).map(([t,a])=>`${t}:[${a.map(n=>+n.toFixed(3)).join(',')}]`).join(',')}},`).join('\n')+'\n};\nexport'));
  for (let round=0;round<=rounds;round++) {
    if (round) save();
    const env=await launch([512,512]),page=await env.open('&zoo=1');
    let cover=0,lum=0;
    for (const name of await page.evaluate(()=>Object.keys(bench.prototypes.forms))) {
      const views=[];
      for (const [elevation,azimuth] of [[.05,0],[.05,1.7],[.05,3.6],[.6,.8],[.6,3.9]]) views.push(await page.evaluate(([n,o])=>bench.measure(n,o),[name,{elevation,azimuth}]));
      const sum=t=>({cover:views.reduce((s,v)=>s+v[t].cover,0),rgb:[0,1,2].map(i=>views.reduce((s,v)=>s+v[t].rgb[i],0))}),near=sum('near');
      for (const tier of Object.keys(views[0]).slice(1)) {
        const q=sum(tier),c=q.cover/near.cover,gain=q.rgb.map((v,i)=>v/near.rgb[i]),old=(table[name]??={})[tier] ?? [1,1,1,1];
        cover=Math.max(cover,Math.abs(c-1));lum=Math.max(lum,Math.abs(gain[1]-1));
        table[name][tier]=[tier==='impostor'?1:Math.max(.6,Math.min(1.5,old[0]/c**.6)),...gain.map((v,i)=>Math.max(.45,Math.min(1.9,old[i+1]/v**.8)))];
      }
    }
    await env.close();
    console.log('round',round,'worst coverage error',cover.toFixed(3),'worst luminance error',lum.toFixed(3));
  }
} else console.log('commands: shoot, transitions, dolly, calibrate');
