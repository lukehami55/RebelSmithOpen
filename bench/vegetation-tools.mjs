// Vegetation bench runner (headless Chrome on a chosen GPU).
//   node bench/vegetation-tools.mjs shoot --at lat,lon [--name x] [--out DIR] [--query "&far=80000"]
//   node bench/vegetation-tools.mjs transitions --at lat,lon [--height 1.6]
//   node bench/vegetation-tools.mjs dolly
//   node bench/vegetation-tools.mjs approach [--only maple,oak]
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
    page.on('console',m=>{if (m.type()==='error') console.log('console',m.text().slice(0,1500));});
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/bench/vegetation.html?qa=1${query}`,{timeout:180000});
    await page.waitForFunction(()=>window.bench?.ready,null,{timeout:Number(arg('wait','300'))*1000});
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
  const page=await env.open(`&at=${arg('at','41.7508,-88.1535')}&tiles=${arg('tiles','2')}${arg('query','')}`),{best:{x,z,dx,dz}}=await page.evaluate(findRoads);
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
  const env=await launch([1280,720]),page=await env.open(`&at=${arg('at','41.7508,-88.1535')}&tiles=2${arg('query','')}`),{path}=await page.evaluate(findRoads);
  console.log(JSON.stringify(await page.evaluate(([path,y])=>bench.transitions({path,y}),[path,Number(arg('height','1.6'))]),(k,v)=>typeof v==='number'?+v.toFixed(2):v));
  await env.close();
} else if (command==='dolly') {
  const env=await launch([400,400]),page=await env.open('&zoo=1');
  for (const name of await page.evaluate(()=>Object.values(bench.prototypes.forms).filter(f=>f.group==='tree').map(f=>f.name))) {
    const r=await page.evaluate(n=>bench.dolly(n,{from:24}),name);
    console.log(name.padEnd(12),`largest step per metre: cover ${(r.cover*100).toFixed(1)}%, luminance ${(r.lum*100).toFixed(1)}%`);
  }
  await env.close();
} else if (command==='approach') {
  // Change of detail alone while flying at each tree: worst over the way in. shape = 1 - overlap of outlines.
  const env=await launch([360,360]),page=await env.open('&zoo=1'+arg('query','')),only=arg('only','').split(',').filter(Boolean),rows={};
  for (const name of await page.evaluate(()=>Object.values(bench.prototypes.forms).filter(f=>f.group==='tree').map(f=>f.name))) if (!only.length || only.includes(name)) {
    const sum={};
    for (const [elevation,azimuth] of [[.1,.9],[.45,3.1]]) {
      const r=await page.evaluate(([n,o])=>bench.approach(n,o),[name,{elevation,azimuth,step:Number(arg('step','4')),from:26}]);
      for (const [k,v] of Object.entries(r)) for (const m of ['shape','area','lum','tone']) {const q=(sum[k]??={shape:0,area:0,lum:0,tone:0,at:0});if (v[m]>q[m]) {q[m]=v[m];if (m==='shape') q.at=v.at;}}
    }
    rows[name]=sum;
    console.log(name.padEnd(12),Object.entries(sum).map(([k,v])=>`${k} m: shape ${(v.shape*100).toFixed(1)}% area ${(v.area*100).toFixed(1)}% light ${(v.lum*100).toFixed(1)}% tone ${(v.tone*100).toFixed(1)}% @${v.at}`).join(' | '));
  }
  if (arg('json','')) writeFileSync(resolve(arg('json','')),JSON.stringify(rows));
  await env.close();
} else if (command==='curve') {
  const env=await launch([360,360]),rows={};
  for (const name of arg('only','maple').split(',')) {
    const page=await env.open('&zoo=1'+arg('query',''));
    rows[name]=await page.evaluate(n=>bench.curve(n),name);
    const r=rows[name],a0=r[0][1],l0=r[0][2];
    console.log(name.padEnd(11),r.filter((_,i)=>i%2===0).map(([d,a,l])=>`${d}:${(a/a0*100).toFixed(0)}/${(l/l0*100).toFixed(0)}`).join(' '));
    await page.close();
  }
  if (arg('json','')) writeFileSync(resolve(arg('json','')),JSON.stringify(rows));
  await env.close();
} else if (command==='pair') {
  // The model and its impostor at the same distance, side by side, and their difference.
  const env=await launch([400,400]),out=resolve(arg('out','work/vegetation/pair'));
  mkdirSync(out,{recursive:true});
  for (const name of arg('only','maple').split(',')) for (const d of arg('at','80').split(',').map(Number)) for (const t of ['near','impostor']) {
    const page=await env.open('&zoo=1');
    await page.evaluate(([n,d,t,e])=>{bench.view(n,d,{elevation:e});bench.tier(t);bench.view(n,d,{elevation:e});},[name,d,t,Number(arg('elevation','.12'))]);
    await page.screenshot({path:resolve(out,`${name}-${d}-${t}.png`)});
    await page.close();
  }
  await env.close();
} else if (command==='strip') {
  // Pictures of one plant at several distances, each as large on screen as it would be at 26 m: shape changes show side by side.
  const env=await launch([300,300]),out=resolve(arg('out','work/vegetation/strip'));
  mkdirSync(out,{recursive:true});
  for (const name of arg('only','maple').split(',')) {
    const page=await env.open('&zoo=1'+arg('query',''));
    for (const d of arg('at','20,30,45,60,70,80,90,110').split(',').map(Number)) {
      await page.evaluate(([n,d,e,q])=>{bench.season(...q);bench.view(n,d,{elevation:e});},[name,d,Number(arg('elevation','.12')),arg('season','0,1,0').split(',').map(Number)]);
      await page.screenshot({path:resolve(out,`${name}-${String(d).padStart(3,'0')}.png`)});
    }
    await page.close();
  }
  await env.close();
} else if (command==='calibrate') {
  // Each plant flown at: its far cards grow and its far light is set to hold the area and light it has close by, and its impostor's cover and
  // light to those of the model where it takes over. Rewrites src/gen/vegetation/calibration.js.
  const file=resolve(root,'src/gen/vegetation/calibration.js'),rounds=Number(arg('rounds','3')),only=arg('only','').split(',').filter(Boolean);
  const {CALIBRATION:table}=JSON.parse(JSON.stringify({CALIBRATION:(await import(pathToFileURL(file).href+'?'+Date.now())).CALIBRATION}));
  const save=()=>{const text=readFileSync(file,'utf8').replaceAll('\r\n','\n');writeFileSync(file,text.replace(/export const CALIBRATION=[\s\S]*?\n};\n/,()=>'export const CALIBRATION={\n'+Object.entries(table).map(([k,v])=>
    `  ${k}:{${Object.entries(v).map(([t,a])=>`${t}:${Array.isArray(a)?`[${a.map(n=>+n.toFixed(3)).join(',')}]`:+a.toFixed(3)}`).join(',')}},`).join('\n')+'\n};\n'));};
  const avg=(rows,a,b)=>{const r=rows.filter(([d])=>d>=a && d<=b);return [1,2,3,4,5].map(k=>r.reduce((s,q)=>s+q[k],0)/r.length);};
  for (let round=0;round<rounds;round++) {
    // A fresh server each round: it must read the table just written.
    const env=await launch([360,360]),page=await env.open('&zoo=1');
    const forms=(await page.evaluate(()=>Object.values(bench.prototypes.forms).filter(f=>!f.tiers.some(t=>t.name==='far')).map(f=>[f.name,f.group,f.height,f.tiers.at(-1).range.z]))).filter(([n])=>!only.length || only.includes(n));
    let worst=0;
    for (const [name,group,height,out] of forms) {
      const tree=group==='tree',k=Math.min(1.3,Math.max(.5,height/(tree?12:2))),conifer=/spruce|fir|cypress/.test(name);
      // Model close by, model at its thinnest before the hand-over, impostor alone.
      const near=tree?[30*k,40*k]:[4*k,6*k],thin=tree?(conifer?[38*k,40*k]:[50*k,54*k]):[30*k,36*k];
      const rows=await page.evaluate(([n,o])=>bench.curve(n,o),[name,{from:near[0],to:thin[1],step:tree?2:1}]);
      const A=avg(rows,...near),B=avg(rows,...thin),c=table[name]??={};
      // Where the hand-over happens, the model alone and the impostor alone, the same view.
      const hand=conifer?[44*k,56*k]:[58*k,76*k],model=tree && avg(await page.evaluate(([n,o])=>bench.curve(n,o),[name,{from:hand[0],to:hand[1],step:3,tier:'near'}]),...hand);
      const alone=tree && avg(await page.evaluate(([n,o])=>bench.curve(n,o),[name,{from:hand[0],to:hand[1],step:3,tier:'impostor'}]),...hand);
      const [full,pow,least]=conifer?[19.5,1,.3]:tree?[17,1.6,.05]:[14,1.6,.16],keep=Math.max(least,(full/Math.max(thin[0]/k,full))**pow),progress=(1-keep)/(1-least);
      if (!/fanpalm|featherpalm|saguaro/.test(name)) c.grow=Math.max(0,Math.min(.8,(c.grow ?? (conifer?.25:.42))+Math.log(A[0]/B[0])/(-2*Math.log(keep))*.8));
      // Light: the whole plant at one framing, close by before a card has left. Read further out, where the gain is already coming in, it
      // would chase itself upwards. The colour balance still comes of the two views above.
      const still=tree?(await page.evaluate(([n,o])=>bench.dolly(n,o).rows,[name,{from:12,to:Math.round(thin[1]),step:4}])):null,mean=(a,b)=>{const r=still.filter(([d])=>d>=a && d<=b);return r.reduce((s,q)=>s+q[2],0)/r.length;};
      const level=still?mean(12,17)/mean(thin[0]-4,thin[1]):1,tilt=still?A[1]/B[1]:1;
      c.far=[1,...(c.far ?? [1,1,1,1]).slice(1).map((g,i)=>Math.max(.5,Math.min(1.8,g*(level*A[i+2]/B[i+2]/tilt)**(1/progress))))];
      worst=Math.max(worst,Math.abs(A[0]/B[0]-1),Math.abs((still?1/level:B[1]/A[1])-1));
      let line=`${name.padEnd(11)} thin: area ${(B[0]/A[0]*100).toFixed(0)}% light ${((still?1/level:B[1]/A[1])*100).toFixed(0)}%`;
      if (tree) {
        const M=model,C=alone,i=c.impostor ?? [1,1,1,1];
        c.impostor=[Math.max(.6,Math.min(1.6,i[0]*(M[0]/C[0])**.9)),...i.slice(1).map((g,j)=>Math.max(.5,Math.min(1.8,g*M[j+2]/C[j+2])))];
        worst=Math.max(worst,Math.abs(M[0]/C[0]-1),Math.abs(M[1]/C[1]-1));
        line+=` | impostor at the hand-over: area ${(C[0]/M[0]*100).toFixed(0)}% light ${(C[1]/M[1]*100).toFixed(0)}%`;
      }
      console.log(line);
    }
    await env.close();
    save();
    console.log('round',round,'worst',worst.toFixed(3));
  }
} else console.log('commands: shoot, transitions, dolly, calibrate');
