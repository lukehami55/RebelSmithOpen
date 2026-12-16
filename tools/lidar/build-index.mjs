// Build the LiDAR coverage index from the public USGS 3DEP Entwine catalogue.
// node tools/lidar/build-index.mjs [--cache DIR] [--metadata-only | --units-only]
//
// Reads the catalogue once, then each project's ept.json and root hierarchy to learn the octree cube and the
// hierarchy step. At run time that lets the game skip the root hierarchy, which is over 1 MB for big projects.
import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {encodeIndex,parseYear,polygonCells,CELL} from './index-format.mjs';
import {decodeIndex} from '../../src/data/lidar/coverage.js';
import {surveyMetadata,agent} from './survey-metadata.mjs';
import {verifySources} from './source-units.mjs';

const ROOT=resolve(fileURLToPath(new URL('../../',import.meta.url)));
const CATALOGUE='https://raw.githubusercontent.com/hobuinc/usgs-lidar/master/boundaries/resources.geojson';
const BUCKET='https://s3-us-west-2.amazonaws.com/usgs-lidar-public/';
const MIN_DENSITY=.45;
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i<0?fallback:process.argv[i+1];};
const cacheDir=resolve(arg('cache',resolve(ROOT,'work/lidar-cache')));
await mkdir(cacheDir,{recursive:true});
const out=resolve(ROOT,'public/assets/lidar'),indexPath=resolve(out,'index.bin');
const unitsOnly=process.argv.includes('--units-only');
if (unitsOnly || process.argv.includes('--metadata-only')) {
  // Keep all coverage, density, order and hierarchy data exactly as released.
  const {projects,perDegree}=decodeIndex(await readFile(indexPath));
  if (perDegree!==1/CELL) throw new Error('Unexpected coverage resolution');
  if (!unitsOnly) await surveyMetadata(projects,cacheDir);
  await verifySources(projects,cacheDir);
  await writeFile(indexPath,encodeIndex(projects));
  process.exit(0);
}

async function text(url) {
  for (let attempt=0;;attempt++) {
    try {
      const response=await fetch(url,{headers:{'User-Agent':agent},signal:AbortSignal.timeout(90000)});
      if (response.status>=500) throw new Error(`HTTP ${response.status}`);
      return response.ok?await response.text():null;
    } catch (error) {
      if (attempt>3) return null;
      await new Promise(done=>setTimeout(done,600*(attempt+1)));
    }
  }
}

async function cached(name,read) {
  const file=resolve(cacheDir,name);
  try {return await readFile(file,'utf8');} catch {}
  const value=await read();
  if (value!=null) await writeFile(file,value);
  return value;
}

async function probe(url) {
  const ept=await text(url);
  if (!ept) return null;
  const {bounds,span,dataType,hierarchyType,srs,points}=JSON.parse(ept);
  const hierarchy=await text(url.replace(/ept\.json$/,'ept-hierarchy/0-0-0-0.json'));
  if (!hierarchy) return null;
  const nodes=JSON.parse(hierarchy);
  let step=Infinity,depth=0;
  for (const key in nodes) {
    const d=parseInt(key,10);
    depth=Math.max(depth,d);
    if (nodes[key]===-1) step=Math.min(step,d);
  }
  return {bounds,span,dataType,hierarchyType,horizontal:srs?.horizontal,points,step:Number.isFinite(step)?step:0,depth};
}

const catalogue=JSON.parse(await cached('resources.geojson',()=>text(CATALOGUE)));
const probes=JSON.parse(await cached('probes.json',async()=>{
  const queue=catalogue.features.map(f=>f.properties),out={};
  await Promise.all(Array.from({length:4},async()=>{
    while (queue.length) {
      const {name,url}=queue.pop();
      out[name]=await probe(url);
      const done=Object.keys(out).length;
      if (done%200===0) console.log('probed',done);
    }
  }));
  return JSON.stringify(out);
}));

const projects=[],skipped={};
const skip=(reason,name)=>(skipped[reason]??=[]).push(name);
for (const feature of catalogue.features) {
  const {name,url,count}=feature.properties,p=probes[name];
  if (url!==`${BUCKET}${name}/ept.json`) {skip('foreign url',name);continue;}
  if (!p) {skip('unreadable',name);continue;}
  if (p.dataType!=='laszip' || p.hierarchyType!=='json' || p.horizontal!=='3857') {skip('encoding',name);continue;}
  const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
  const {rows,area}=polygonCells(polygons);
  if (!rows.length || !(area>0)) {skip('no boundary',name);continue;}
  const density=count/area;
  if (density<MIN_DENSITY) {skip('sparse',name);continue;}
  projects.push({name,year:parseYear(name),density:Math.min(density,600),
    cube:[Math.floor(p.bounds[0]),Math.floor(p.bounds[1]),Math.floor(p.bounds[2]),Math.round(p.bounds[3]-p.bounds[0])],
    exact:p.bounds.slice(0,4).every(Number.isInteger),span:p.span,step:p.step,rows});
}
const usable=projects.filter(p=>p.exact || (skip('fractional cube',p.name),false));
await surveyMetadata(usable,cacheDir);
await verifySources(usable,cacheDir);
const bytes=encodeIndex(usable);
await mkdir(out,{recursive:true});
await writeFile(resolve(out,'index.bin'),bytes);
// The decoder ships beside the index so the worker loads it without a bundler-specific URL import.
await copyFile(resolve(ROOT,'node_modules/laz-perf/lib/worker/laz-perf.wasm'),resolve(out,'laz-perf.wasm'));
console.log(`${usable.length} projects, ${(bytes.length/1024).toFixed(0)} KB, ${CELL} degree cells`);
for (const [reason,names] of Object.entries(skipped)) console.log('skipped',reason,names.length,names.slice(0,6).join(' '));
