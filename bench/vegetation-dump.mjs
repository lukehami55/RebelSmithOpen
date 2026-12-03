// Saves the evidence of a few tiles to disk so the vegetation and cover kits can be
// tuned and measured in Node, against LiDAR, without a browser.
//   node bench/vegetation-dump.mjs --sites a,b | --at lat,lon --name x   [--tiles 1|4] [--out work/plants/dump]
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {arg,cache} from '../tools/look/lib.mjs';

const out=resolve(arg('out','work/plants/dump'));
await mkdir(out,{recursive:true});
const all=JSON.parse(await readFile('tools/look/verify-sites.json')).sites;
const sites=arg('at','')?[[arg('name','spot'),arg('at').split(',').map(Number)]]:arg('sites','').split(',').map(k=>[k,all[k].at]);
const server=await createServer({root:resolve(arg('root','.')),cacheDir:resolve('work/plants/vite'),server:{port:0,host:'127.0.0.1',hmr:false,watch:null},logLevel:'error',optimizeDeps:{entries:[]}});
await server.listen();
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext();
await cache(context);

const dump=async ({at,tx,tz})=>{
  const {computeWorldOrigin}=await import('/src/data/geography.js'),{TileSource}=await import('/src/data/tile-source.js');
  const {LidarSource}=await import('/src/data/lidar/index.js'),{planBuildings}=await import('/src/gen/buildings/index.js'),{generateGround}=await import('/src/gen/ground/index.js');
  const origin=computeWorldOrigin(...at,'bench'),signal=AbortSignal.timeout(300000);
  const tile=await (window.source ??=new TileSource()).load(tx,tz,origin,signal);
  const lidar=window.lidar ??=new LidarSource({assetBase:location.origin+'/assets/'});
  tile.lidar=null;
  try {tile.lidar=await lidar.load(tile.bounds,origin,{signal,buildings:tile.vectors.nearBuildings,groundHeight:tile.rawHeight,debug:true});} catch (e) {console.log('lidar',e.message);}
  try {tile.buildingPlan=planBuildings(tile);} catch (e) {console.log('plan',e.message);tile.buildingPlan=null;}
  generateGround(tile);
  const PAD=26,[w,n,e,s]=tile.bounds,S=(e-w+2*PAD)*2,rgb=new Uint8Array(S*S*3),ndvi=new Int8Array(S*S),nir=new Uint8Array(S*S),c=[0,0,0];
  if (tile.imagery) for (let j=0,k=0;j<S;j++) for (let i=0;i<S;i++,k++) {
    const x=w-PAD+(i+.5)/2,z=n-PAD+(j+.5)/2;
    if (tile.imagery.color(x,z,c)) rgb.set(c,k*3);
    ndvi[k]=Math.round((tile.imagery.ndvi(x,z) ?? 0)*127);nir[k]=tile.imagery.nir(x,z) ?? 0;
  }
  const names=['ground','road','sidewalk','driveway','parking','path','water','building','curb','court','pool'];
  const R=16,Q=(e-w+2*R)*2,codes=new Uint8Array(Q*Q),clear=new Uint8Array(Q*Q),H=e-w+2*R,height=new Float32Array(H*H);
  for (let j=0,k=0;j<Q;j++) for (let i=0;i<Q;i++,k++) {
    const x=w-R+(i+.5)/2,z=n-R+(j+.5)/2;
    codes[k]=names.indexOf(tile.surfaceAt(x,z));clear[k]=Math.min(255,Math.round(tile.clearance(x,z)*20));
  }
  for (let j=0,k=0;j<H;j++) for (let i=0;i<H;i++,k++) height[k]=tile.height(w-R+i+.5,n-R+j+.5);
  const model=tile.lidar?.model,b64=a=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let t='';for (let i=0;i<b.length;i+=32768) t+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(t);};
  const v={};
  for (const k of ['roads','paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','treeRows','trees','buildings','nearBuildings']) v[k]=tile.vectors[k];
  return {json:{tx,tz,bounds:tile.bounds,padded:tile.padded,seed:tile.seed,region:tile.region,vectors:v,
    covers:tile.buildingPlan?.covers ?? null,frontage:tile.buildingPlan?.frontage ?? null,parking:tile.parking,
    lidar:tile.lidar && {project:tile.lidar.project,year:tile.lidar.year,canopies:tile.lidar.canopies,stats:tile.lidar.stats,
      model:{cols:model.cols,rows:model.rows,cell:model.cell,box:model.box}}},
    hasImagery:!!tile.imagery,rgb:b64(rgb),ndvi:b64(ndvi),nir:b64(nir),codes:b64(codes),clear:b64(clear),height:b64(height),model:model?b64(Float32Array.from(model.height)):null};
};
for (const [name,at] of sites) {
  const page=await context.newPage();
  page.on('console',m=>{if (/lidar|plan/.test(m.text())) console.log(name,m.text());});
  page.on('pageerror',e=>console.log('pageerror',e.message));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/bench/vegetation-empty.html`);
  const list=arg('tiles','4')==='1'?[[0,0]]:[[0,0],[-1,0],[0,-1],[-1,-1]];
  for (const [tx,tz] of list) {
    const t=Date.now();
    try {
      const {json,hasImagery,...bins}=await page.evaluate(dump,{at,tx,tz}),parts=[];
      json.hasImagery=hasImagery;json.bins={};
      let offset=0;
      for (const [k,d] of Object.entries(bins)) if (d) {const b=Buffer.from(d,'base64');json.bins[k]=[offset,b.length];offset+=b.length;parts.push(b);}
      const stem=`${out}/${name}_${tx}_${tz}`;
      await writeFile(stem+'.json',JSON.stringify(json));await writeFile(stem+'.bin',Buffer.concat(parts));
      console.log(name,tx,tz,json.lidar?`${json.lidar.project} ${json.lidar.canopies.length} crowns`:'no lidar',Math.round((Date.now()-t)/1000)+'s');
    } catch (e) {console.log(name,tx,tz,'failed',e.message.slice(0,300));}
  }
  await page.close();
}
await browser.close();await server.close();
process.exit(0);
