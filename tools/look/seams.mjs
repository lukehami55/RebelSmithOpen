// What differs where two tiles meet: decisions about one feature, the ground itself, and what is drawn.
//   node tools/look/seams.mjs --sites courts,lake --out DIR --dist work/p3-me/dist --nobuild
//   node tools/look/seams.mjs --at 41.75,-88.15 --name spot --radius 500 --worst 6 [--horizon] [--flaky .3]
// Per site: counts by kind (metres of seam that show a step), DIR/<site>-seams.json, and a close picture of each of the worst.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {arg,flag,launch,openGame} from './lib.mjs';
import {seamPage} from './seams-page.js';

const out=resolve(arg('out','work/seams'));
await mkdir(out,{recursive:true});
const all=JSON.parse(await readFile(new URL('./verify-sites.json',import.meta.url))).sites;
const picked=arg('at','')?{[arg('name','spot')]:{at:arg('at').split(',').map(Number)}}:
  Object.fromEntries(Object.entries(all).filter(([k,v])=>arg('sites','').split(',').some(q=>q===k || v.tags?.includes(q))));
const session=await launch(),report={};
// A survey service that does not always answer: what it withholds must not show at a tile's edge.
const flaky=Number(arg('flaky','0'));
if (flaky) await session.context.route(/imagery\.nationalmap/,route=>Math.random()<flaky?route.abort():route.fallback());
for (const [name,site] of Object.entries(picked)) {
  const {page,logs}=await openGame(session,site.at,{query:arg('query','quality=balanced'),settle:Number(arg('settle','240'))});
  try {
    const result=await page.evaluate(`(${seamPage.toString()})({radius:${Number(arg('radius','500'))},horizon:${flag('horizon')}})`);
    report[name]={...result.counts,seamMetres:result.metres};
    await writeFile(resolve(out,`${name}-seams.json`),JSON.stringify(result,null,1));
    console.log(name,JSON.stringify(report[name]));
    const seen=new Map();
    let shot=0;
    // Plants hide the ground: --plants keeps them.
    if (!flag('plants')) await page.evaluate(()=>{const r=window.rebel,off=o=>{if (o) Object.defineProperty(o,'visible',{get:()=>false,set() {}});};off(r.plants.group);off(r.grass.object);});
    for (const f of result.faults) {
      if (shot>=Number(arg('worst','6')) || (seen.get(f.kind) ?? 0)>=2 || f.x===undefined) continue;
      seen.set(f.kind,(seen.get(f.kind) ?? 0)+1);
      await page.evaluate(([x,z,along])=>{const H=window.rebel.home ?? {x:0,z:0};window.rebel.go(x-H.x+(along?9:-14),z-H.z+16,16,along?-30:35,-38);},[f.x,f.z,f.axis==='x']);
      await page.waitForTimeout(1100);
      await page.screenshot({path:resolve(out,`${name}-seam${shot++}-${f.kind.replace(/[^a-z0-9-]/gi,'_')}.png`)});
    }
  } catch (error) {report[name]={error:String(error.message).slice(0,400)};console.log(name,report[name].error);}
  if (logs.size) console.log([...logs].slice(0,4).join('\n'));
  await page.close();
}
await writeFile(resolve(out,'seams.json'),JSON.stringify(report,null,1));
console.log('cache',session.held?.hits,session.held?.misses);
await session.close();
process.exit(0);
