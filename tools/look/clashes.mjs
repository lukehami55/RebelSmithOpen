// Occupancy audit: generates the tiles round a place in a page without a renderer and reports every pair of things
// that intersect or violate a clearance (tools/look/clash-rules.js).
//   node tools/look/clashes.mjs --sites culvers,bay --out work/x [--code DIR] [--reach 1] [--draw]
//   node tools/look/clashes.mjs --at 41.75,-88.15 --name spot ...     --places list.json ({name:[lat,lon]})
// --code: another checkout of this project (src and public) to generate with. --reach n: (2n)x(2n) tiles round the place.
// --probe file.js: a module whose default export (tiles,tools) runs in the page; its result is written to <name>-probe.json.
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {arg,cache,flag} from './lib.mjs';
import {clashes} from './clash-rules.js';

const out=resolve(arg('out','work/clashes')),code=resolve(arg('code','.')),reach=Number(arg('reach','1'));
await mkdir(out,{recursive:true});
const all=JSON.parse(await readFile(new URL('./verify-sites.json',import.meta.url))).sites;
const picked=arg('at','')?{[arg('name','spot')]:arg('at').split(',').map(Number)}:arg('places','')?JSON.parse(await readFile(arg('places'))):
  Object.fromEntries(Object.entries(all).filter(([k,v])=>!arg('sites','') || arg('sites').split(',').some(q=>q===k || v.tags?.includes(q))).map(([k,v])=>[k,v.at]));
const server=await createServer({root:code,configFile:false,logLevel:'error',appType:'custom',cacheDir:resolve(arg('cachedir','work/p3-clearance/vite-'+(code===resolve('.')?'now':'old'))),
  server:{port:0,host:'127.0.0.1',hmr:false,watch:null,fs:{strict:false}},worker:{format:'es'},
  optimizeDeps:{include:['geotiff','lerc','pmtiles','proj4','clipper-lib','earcut','three','laz-perf'],entries:['src/world/worker.js']}});
server.middlewares.use((req,res,next)=>{if (req.url!=='/__audit') return next();res.setHeader('content-type','text/html');res.end('<!doctype html><title>audit</title><body></body>');});
await server.listen();
const base=`http://127.0.0.1:${server.httpServer.address().port}`;
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});
const context=await browser.newContext(),held=flag('nocache')?null:await cache(context);
const report={};
for (const [name,at] of Object.entries(picked)) {
  const file=resolve(out,`${name}.json`);
  if (flag('skip') && existsSync(file)) {report[name]=JSON.parse(await readFile(file));continue;}
  const page=await context.newPage(),logs=[],started=Date.now();
  page.on('pageerror',e=>logs.push(String(e.stack).slice(0,300)));
  page.on('console',m=>{if (m.type()==='error') logs.push(m.text().slice(0,300));});
  try {
    await page.goto(base+'/__audit');
    const probe=arg('probe','')?await readFile(arg('probe'),'utf8'):'';
    const result=await page.evaluate(async ({at,reach,rules,probe,draw})=>{
      const [{frameOf},{sampleSurface},{FORM_SIZE}]=await Promise.all([import('/src/data/frame.js'),import('/src/world/surface-index.js'),import('/src/gen/vegetation/species.js')]);
      const sizes={},kinds=async (path,make)=>{try {const m=await import(path),list=make(m);for (const [k,p] of Object.entries(list)) {
        const parts=p.parts ?? p.lods?.[0]?.parts ?? [p],b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
        for (const q of parts) {const g=q.geometry;if (!g) continue;g.computeBoundingBox();const {min,max}=g.boundingBox;[min.x,min.y,min.z].forEach((v,i)=>{b[i]=Math.min(b[i],v);});[max.x,max.y,max.z].forEach((v,i)=>{b[i+3]=Math.max(b[i+3],v);});}
        if (b[0]<Infinity) sizes[k]=b;
      }} catch (e) {(window.sizeErrors ??=[]).push(`${path}: ${e.message}`);}};
      await kinds('/src/render/props.js',m=>m.createProps().kinds);
      await kinds('/src/gen/buildings/prototypes.js',m=>m.createBuildingPrototypes());
      await kinds('/src/gen/recreation/pieces.js',m=>m.createRecreationPrototypes());
      await kinds('/src/gen/yards/pieces.js',m=>m.createYardPrototypes());
      await kinds('/src/gen/water/prototypes.js',m=>m.createWaterPrototypes({value:0}));
      for (const k of ['Rooftop','Industry','Rural','Streetscape']) await kinds(`/src/gen/${k.toLowerCase()}/pieces.js`,m=>m[`create${k}Prototypes`]({make:g=>({parts:[{geometry:g}]}),makeNet:g=>({parts:[{geometry:g}]})}));
      sizes['car.parked']=[-.92,0,-2.3,.92,1.5,2.3];
      // The game's frame (data/frame.js): tiles about the address's own tile.
      const {origin,home}=frameOf(at[0],at[1]),cx=Math.round(home.x/256),cz=Math.round(home.z/256),keys=[];
      for (let tz=cz-reach;tz<cz+reach;tz++) for (let tx=cx-reach;tx<cx+reach;tx++) keys.push([tx,tz]);
      const n=Math.min(3,Math.max(1,keys.length)),workers=Array.from({length:n},()=>new Worker('/src/world/worker.js?worker_file&type=module',{type:'module'}));
      const tiles=await new Promise((done,fail)=>{
        const got=[],tries=new Map();
        let left=keys.length;
        const timer=setTimeout(()=>done(got),240000);
        const finish=()=>{if (!--left) {clearTimeout(timer);done(got);}};
        workers.forEach((w,i)=>{
          w.onerror=e=>fail(new Error('worker '+e.message));
          w.postMessage({type:'reset',assetBase:location.origin+'/assets/'});
          w.onmessage=({data})=>{
            if (data.type==='tile') {got.push(data);finish();}
            else if (data.type==='failed') {
              const k=tries.get(data.key) ?? 0;
              tries.set(data.key,k+1);
              const [tx,tz]=data.key.split(',').map(Number);
              if (k<2) w.postMessage({type:'load',key:data.key,tx,tz,origin,epoch:1});else {(window.failed ??=[]).push(data.message);finish();}
            }
          };
        });
        keys.forEach(([tx,tz],i)=>workers[i%n].postMessage({type:'load',key:`${tx},${tz}`,tx,tz,origin,epoch:1}));
      });
      for (const t of tiles) t.packets=t.meshes;
      const byKey=new Map(tiles.map(t=>[t.key,t])),ground=(x,z,y)=>{const t=byKey.get(`${Math.floor(x/256)},${Math.floor(z/256)}`);return t?sampleSurface(t,x,z,y):null;};
      const pad=4,box=[(cx-reach)*256+pad,(cz-reach)*256+pad,(cx+reach)*256-pad,(cz+reach)*256-pad];
      const f=new Function('return '+rules)(),t0=performance.now(),r=f({tiles,ground,sizes,forms:FORM_SIZE,box});
      r.auditMs=Math.round(performance.now()-t0);
      r.tiles=tiles.length;
      const timing={};
      for (const t of tiles) for (const [k,v] of Object.entries(t.meta.timing)) (timing[k] ??=[]).push(v);
      r.timing=Object.fromEntries(Object.entries(timing).map(([k,v])=>[k,typeof v[0]==='number'?Math.round(v.reduce((a,b)=>a+b,0)/v.length):v.slice(0,2)]));
      r.kinds=[...new Set(tiles.flatMap(t=>t.instances.map(p=>p.kind)))];r.unsized=r.kinds.filter(k=>!sizes[k] && !k.startsWith('veg:'));
      r.colliderKinds={};for (const t of tiles) for (const c of t.colliders) r.colliderKinds[c.kind]=(r.colliderKinds[c.kind] ?? 0)+1;
      r.failed=window.failed ?? [];r.sizeErrors=window.sizeErrors ?? [];
      if (probe) {
        const m=await import(URL.createObjectURL(new Blob([probe],{type:'text/javascript'})));
        r.probe=await m.default(tiles,{ground,sizes,box,origin});
      }
      if (draw) {
        // A plan of the ground, solids and faults, 4 px a metre.
        const px=draw,W=(box[2]-box[0])*px,c=document.createElement('canvas');c.width=c.height=W;
        const g=c.getContext('2d'),img=g.createImageData(W,W),C={street:[70,72,78],gutter:[150,150,150],lot:[95,97,102],deck:[120,110,130],driveAsphalt:[110,108,104],driveConcrete:[176,172,164],sidewalk:[200,198,190],trail:[190,170,140],bed:[90,130,170],bedDeep:[70,110,150],recSurface:[150,130,170],curb:[225,225,225],ground:[128,150,96],ballast:[120,100,84]};
        for (let j=0;j<W;j++) for (let i=0;i<W;i++) {const q=ground(box[0]+(i+.5)/px,box[1]+(j+.5)/px),k=C[q?.surface] ?? [255,0,255];img.data.set([...k,255],(j*W+i)*4);}
        g.putImageData(img,0,0);
        const X=x=>(x-box[0])*px,Z=z=>(z-box[1])*px;
        for (const t of tiles) for (const k of t.colliders) {
          g.strokeStyle=g.fillStyle={building:'#7a4a3a',fence:'#552200',tree:'#1f4f14',car:'#1133aa',sign:'#ff00aa',dock:'#ffe08a',wall:'#000',deck:'#44f',pier:'#f0f'}[k.kind] ?? '#222';
          g.beginPath();
          if (k.type==='cylinder') g.arc(X(k.x),Z(k.z),Math.max(1.5,k.r*px),0,7);else {k.ring.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.closePath();}
          if (k.kind==='building') g.fill();else g.stroke();
        }
        g.strokeStyle='#f00';g.lineWidth=2;
        for (const k of r.faults) {g.beginPath();g.arc(X(k.x),Z(k.z),5,0,7);g.stroke();}
        r.picture=c.toDataURL('image/png');
      }
      for (const w of workers) w.terminate();
      return r;
    },{at,reach,rules:clashes.toString(),probe,draw:flag('draw')?Number(arg('draw','3')) || 3:0});
    if (result.picture) {await writeFile(resolve(out,`${name}.png`),Buffer.from(result.picture.split(',')[1],'base64'));delete result.picture;}
    if (result.probe!==undefined) {await writeFile(resolve(out,`${name}-probe.json`),JSON.stringify(result.probe,null,1));delete result.probe;}
    report[name]={at,...result,logs:logs.slice(0,6),seconds:Math.round((Date.now()-started)/1000)};
    await writeFile(file,JSON.stringify(report[name]));
    const total=result.faults.length;
    console.log(name,result.tiles,'tiles',total,'faults',`${report[name].seconds}s`,JSON.stringify(Object.fromEntries(Object.entries(result.counts).sort((a,b)=>b[1]-a[1]).slice(0,12))),result.failed[0]?.slice(0,200) ?? '',logs[0]?.slice(0,200) ?? '');
  } catch (error) {console.log(name,'ERROR',String(error.message).slice(0,500),logs.slice(0,3));}
  await page.close();
}
// Ranked over all places: how often, and at how many of them.
const rank={};
for (const r of Object.values(report)) for (const [k,n] of Object.entries(r.counts ?? {})) {const q=rank[k] ??={rule:k,count:0,places:0};q.count+=n;q.places++;}
const rows=Object.values(rank).sort((a,b)=>b.count-a.count),tiles=Object.values(report).reduce((n,r)=>n+(r.tiles ?? 0),0);
const md=`${Object.keys(report).length} places, ${tiles} tiles\n\n| rule | count | per tile | places |\n|---|---|---|---|\n`+rows.map(q=>`| ${q.rule} | ${q.count} | ${(q.count/tiles).toFixed(2)} | ${q.places} |`).join('\n');
await writeFile(resolve(out,'ranking.md'),md);
console.log(md,'\ncache',held?.hits,held?.misses);
await browser.close();
await server.close();
process.exit(0);
