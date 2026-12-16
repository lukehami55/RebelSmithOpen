// EPT can reproject XY and either preserve or convert Z. Compare the same
// file before and after insertion, independently of any vertical offset.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {verticalUnit} from '../../src/data/lidar/coverage.js';
import {agent} from './survey-metadata.mjs';

async function json(url) {
  for (let attempt=0;;attempt++) {
    try {
      const r=await fetch(url,{headers:{'User-Agent':agent},signal:AbortSignal.timeout(45000)});
      if (r.ok) return await r.json();
      await r.body?.cancel();
      if (r.status===404 || r.status===403) return null;
      throw new Error('HTTP '+r.status);
    } catch (e) {
      if (attempt===3) throw e;
      await wait(600*2**attempt);
    }
  }
}

export async function sampleSources(name,read=json) {
  const base='https://s3-us-west-2.amazonaws.com/usgs-lidar-public/'+name+'/ept-sources/';
  const list=await read(base+'list.json');
  if (!Array.isArray(list) || list.length<3) return [];
  const samples=[],shards=new Map();
  for (const index of [0,Math.floor(list.length/2),list.length-1]) {
    const entry=list[index];
    if (entry?.status!=='inserted' || !entry.path || !Array.isArray(entry.bounds)) return [];
    const file=entry.path.split('/').pop();
    let source=await read(base+encodeURIComponent(file.replace(/\.[^.]+$/,''))+'.json');
    if (!source) {
      const shard=Math.floor(index/100);
      if (!shards.has(shard)) shards.set(shard,await read(base+shard+'.json'));
      source=shards.get(shard)?.[file];
    }
    if (source?.path!==entry.path) return [];
    const meta=source.metadata?.['readers.las'] ?? source.metadata;
    samples.push({index,file,low:entry.bounds[2],high:entry.bounds[5],min:meta?.minz,max:meta?.maxz,
      vertical:meta?.srs?.vertical,compound:meta?.comp_spatialreference});
  }
  return samples;
}

export function verifiedMetres(samples,unit) {
  if (!unit || samples.length!==3 || new Set(samples.map(s=>s.file)).size!==3) return false;
  return samples.every(({low,high,min,max,vertical,compound})=>{
    if (![low,high,min,max].every(Number.isFinite) || max<=min) return false;
    // A projected CRS also has a UNIT. Only accept an explicit vertical
    // clause, and reject disagreement between the two LAS WKT fields.
    const wkts=[vertical,compound].filter(wkt=>/\b(?:VERT_CS|VERTCRS)\s*\[/i.test(wkt));
    return wkts.length>0 && wkts.every(wkt=>{
      const factor=wkt.match(/\b(?:VERT_CS|VERTCRS)\s*\[.*?\b(?:LENGTH)?UNIT\s*\[\s*"[^"]*"\s*,\s*([\d.eE+-]+)\s*[,\]]/is)?.[1];
      return Math.abs(Number(factor)-unit)<1e-9;
    }) && Math.abs((high-low)/(max-min)/unit-1)<=.001;
  });
}

export async function verifySources(projects,dir) {
  const outside=/^(?:USGS_(?:LPC|Lidar_Point_Cloud)_)?(?:AK|HI|PR|GU|VI|AS|MP)_/i;
  for (const p of projects) p.verifiedMetres=false;
  const queue=projects.filter(p=>verticalUnit(p.verticalCrs) && !outside.test(p.name));
  let done=0,verified=0;
  await Promise.all(Array.from({length:4},async()=>{
    while (queue.length) {
      const p=queue.shift(),path=resolve(dir,p.name+'.sources.json');
      let samples;
      try {samples=JSON.parse(await readFile(path,'utf8'));} catch (e) {
        if (e.code!=='ENOENT') throw e;
        try {samples=await sampleSources(p.name);} catch (error) {
          console.warn(p.name,error.message);
          continue;
        }
        await writeFile(path,JSON.stringify(samples));
      }
      p.verifiedMetres=verifiedMetres(samples,verticalUnit(p.verticalCrs));
      if (p.verifiedMetres) verified++;
      if (++done%50===0) console.log(done,verified);
    }
  }));
  console.log(verified,'verified metre projects of',done,'checked');
}
