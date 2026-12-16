// Repair EPT collection years without re-probing thousands of octrees.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createLazPerf} from 'laz-perf';
import {parseYear} from './index-format.mjs';
import {verticalUnit} from '../../src/data/lidar/coverage.js';

export const agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const WESM='https://index.nationalmap.gov/arcgis/rest/services/3DEPElevationIndex/MapServer/8/query';
const EPT='https://s3-us-west-2.amazonaws.com/usgs-lidar-public/';

async function cached(dir,name,url) {
  const path=resolve(dir,name);
  try {return await readFile(path);} catch (e) {if (e.code!=='ENOENT') throw e;}
  const response=await fetch(url,{headers:{'User-Agent':agent},signal:AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error(url+' HTTP '+response.status);
  const bytes=Buffer.from(await response.arrayBuffer());
  await writeFile(path,bytes);
  return bytes;
}

async function workUnits(dir) {
  const rows=[];
  for (;;) {
    const q=new URLSearchParams({f:'json',returnGeometry:false,where:'1=1',
      outFields:'workunit,collect_start,collect_end,vert_crs',orderByFields:'OBJECTID',
      resultOffset:rows.length,resultRecordCount:2000});
    const page=JSON.parse(await cached(dir,'wesm-'+rows.length+'.json',WESM+'?'+q));
    if (!page.features?.length) throw new Error('Empty USGS work unit catalogue page');
    rows.push(...page.features.map(f=>f.attributes));
    if (!page.exceededTransferLimit) return rows;
  }
}

// Legacy aggregate projects have no single WESM work unit. The root is a
// spatial sample of the whole collection. Use the most represented year of
// adjusted GPS time, ignoring zero, GPS week time and corrupt timestamps.
function flightYear(laz,bytes) {
  const src=laz._malloc(bytes.length),zip=new laz.LASZip(),counts=new Map();
  let record;
  try {
    laz.HEAPU8.set(bytes,src);
    zip.open(src,bytes.length);
    const format=zip.getPointFormat()&63;
    if (format===0 || format===2) return null;
    record=laz._malloc(zip.getPointLength());
    for (let i=0;i<zip.getCount();i++) {
      zip.getPoint(record);
      const t=new DataView(laz.HEAPU8.buffer).getFloat64(record+(format>=6?22:20),true);
      if (!(Math.abs(t)>604800 && Math.abs(t)<5e8)) continue;
      const year=new Date((315964800+1e9+t)*1000).getUTCFullYear();
      counts.set(year,(counts.get(year) ?? 0)+1);
    }
    const best=[...counts].sort((a,b)=>b[1]-a[1] || a[0]-b[0])[0];
    return best && best[1]>=100?best[0]:null;
  } finally {
    zip.delete();
    if (record) laz._free(record);
    laz._free(src);
  }
}

export async function surveyMetadata(projects,dir) {
  const rows=await workUnits(dir);
  let laz,units=0,corrected=0;
  for (const p of projects) {
    const key=p.name.replace(/^USGS_(?:LPC|Lidar_Point_Cloud)_/i,'').replace(/_LAS_\d{4}$/i,'').toUpperCase();
    const matches=rows.filter(r=>r.workunit.toUpperCase()===key);
    const unit=matches.length===1?matches[0]:null;
    p.verticalCrs=verticalUnit(unit?.vert_crs)?Number(unit.vert_crs):0;
    if (p.verticalCrs) units++;
    const named=parseYear(p.name);
    let year=unit?.collect_start && new Date(unit.collect_start).getUTCFullYear(),source='WESM';
    if (named) {
      // Contract years can precede flights. Prefer a dated interval wholly
      // within one year. Some legacy single dates are the LAS release day.
      const singleYear=year && unit.collect_end>unit.collect_start && new Date(unit.collect_end).getUTCFullYear()===year;
      p.year=singleYear?year:named;
      if (p.year!==named) corrected++;
      continue;
    }
    if (!year) {
      laz??=await createLazPerf();
      year=flightYear(laz,await cached(dir,p.name+'.laz',EPT+p.name+'/ept-data/0-0-0-0.laz'));
      source='EPT root GPS mode';
    }
    if (!year && key.endsWith('_FULLSTATE')) {
      // Untimed statewide cloud: require a unique legacy statewide survey.
      const statewide=rows.filter(r=>r.workunit.toUpperCase().startsWith(key.split('_')[0]+'_STATEWIDE_') && /^\w{2}_STATEWIDE_\d{4}$/i.test(r.workunit));
      if (statewide.length===1) {
        source=statewide[0].workunit;
        year=parseYear(source);
      }
    }
    if (!year) throw new Error('Missing collection year for '+p.name);
    p.year=year;
    console.log(p.name,year,source);
  }
  console.log(corrected,'name years replaced by single-year WESM flight intervals');
  console.log(units,'of',projects.length,'projects with a vertical unit hint');
}
