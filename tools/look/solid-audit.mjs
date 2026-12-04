// What passes through what: walker, drone, bumper and shots driven at every kind of placed piece, every solid mesh and
// every moving body near a place, measured against what is drawn (solid-page.js).
//   node tools/look/solid-audit.mjs --at lat,lon[;lat,lon...] --dist DIR [--gpu nvidia] [--out file.json] [--most 2]
import {readFile,writeFile} from 'node:fs/promises';
import {arg,launch,openGame} from './lib.mjs';

const places=arg('at','45.0512,-93.4443').split(';').map(p=>p.split(',').map(Number));
const session=await launch({rebuild:false});
const src=(await readFile(new URL('./solid-page.js',import.meta.url),'utf8')).replace('export function solidAudit','window.__audit=function');
const all={};
for (const at of places) {
  let opened=null;
  for (let k=0;k<3 && !opened;k++) opened=await openGame(session,at,{query:'quality=balanced&hour=14',free:false,settle:300}).catch(e=>{console.log('retry',at.join(','),String(e).slice(0,80));return null;});
  if (!opened) continue;
  const {page,logs}=opened;
  await page.waitForTimeout(4000);
  await page.evaluate(s=>{(0,eval)(s);},src);
  const res=await page.evaluate(o=>window.__audit(o),{most:Number(arg('most','2'))});
  all[at.join(',')]=res;
  const bad=(o,keys)=>Object.entries(o).filter(([,v])=>keys.some(k=>v[k]?.[0])).map(([k,v])=>`${k} ${keys.map(q=>v[q]?`${q} ${v[q].join('/')}`:'').join(' ')}`);
  console.log(at.join(','),'kinds',Object.keys(res.kinds).length,'meshes',Object.keys(res.meshes).length,'actors',Object.keys(res.actors).length);
  for (const l of [...bad(res.kinds,['walk','drone','shot','car']),...bad(res.meshes,['walk','drone','shot']).map(l=>'MESH '+l),...bad(res.actors,['walk','drone']).map(l=>'ACTOR '+l)]) console.log('  ',l);
  for (const l of logs) if (/error/i.test(l)) console.log('  LOG',l.slice(0,200));
  await page.close();
}
if (arg('out','')) await writeFile(arg('out'),JSON.stringify(all));
await session.close();
process.exit(0);
