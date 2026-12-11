// Fetches the road inputs of tiles around a place in node (Overture through plain fetch) and saves them as JSON,
// so the road network can be rebuilt in node many times without the network: node tools/roads/curves/load.mjs NAME lat,lon [radiusTiles]
import {writeFileSync,mkdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {frameOf} from '../../../src/data/frame.js';
import {MapSource} from '../../../src/data/sources.js';
import {loadVectors} from '../../../src/data/vectors.js';
import {geoBounds} from '../../../src/data/geography.js';
import {TILE,HALO,tileBounds} from '../../../src/data/tile-source.js';

const [name,at,r='1']=process.argv.slice(2);
const [lat,lon]=at.split(',').map(Number);
const {origin,home}=frameOf(lat,lon);
const map=new MapSource(()=>{});
const R=Number(r),cx=Math.floor(home.x/TILE),cz=Math.floor(home.z/TILE);
const dir=pathToFileURL(path.resolve(process.env.ROAD_PLACES ?? 'work/roads-a/places',name)+path.sep);
mkdirSync(dir,{recursive:true});
for (let dz=-R;dz<=R;dz++) for (let dx=-R;dx<=R;dx++) {
  const tx=cx+dx,tz=cz+dz,file=new URL(`${tx},${tz}.json`,dir);
  if (existsSync(file)) continue;
  const bounds=tileBounds(tx,tz),padded=[bounds[0]-HALO,bounds[1]-HALO,bounds[2]+HALO,bounds[3]+HALO];
  const context={signal:new AbortController().signal,count(){},allow:false};
  const t0=performance.now();
  const v=await loadVectors(map,bounds,padded,origin,geoBounds(padded,origin),context);
  const keep={tx,tz,bounds,padded,origin,home,roads:v.roads,buildings:v.buildings.map(b=>({area:b.area,box:b.box})),paths:v.paths.length,errors:v.errors};
  writeFileSync(file,JSON.stringify(keep));
  console.log(name,tx,tz,'roads',v.roads.length,'ms',Math.round(performance.now()-t0),v.errors.join(';'));
}
