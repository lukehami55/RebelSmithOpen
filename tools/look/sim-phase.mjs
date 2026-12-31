// node tools/look/sim-phase.mjs --at lat,lon --out work/phase --dist work/dist --nobuild [--also cache,read-only]
import {mkdir,writeFile} from 'node:fs/promises';
import {arg,launch} from './lib.mjs';
import {cacheAlso} from './cache-also.mjs';
import {auditPhase} from './sim-phase-page.js';
import {closestOnTriangle} from '../../src/game/physics/solid.js';
import {PROJECTILES} from '../../src/sim/projectiles.js';
import {SPECIES} from '../../src/gen/vegetation/species.js';

const [lat,lon]=arg('at','41.7508,-88.1535').split(',').map(Number),out=arg('out','work/sim-phase'),shots=Number(arg('shots','150'));
const conifers=Object.keys(SPECIES).filter(k=>['spruce','fir','cypress'].includes(SPECIES[k][0]));
await mkdir(out,{recursive:true});
const session=await launch(),page=await session.context.newPage(),report={at:[lat,lon],world:null,results:{},errors:[]};
page.on('pageerror',e=>report.errors.push(String(e.stack).slice(0,600)));
page.on('console',m=>{if (m.type()==='error' && report.errors.length<50) report.errors.push(m.text().slice(0,300));});
await cacheAlso(session.context,arg('also',''));
try {
  const root=session.url.replace(/index\.html$/,'');
  await page.goto(`${root}simulator.html?projectile=golf&qa=1&quality=${arg('quality','balanced')}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.sim,null,{timeout:60000});
  await page.evaluate(([lat,lon])=>{void window.sim.open({start:{lat,lon,name:'Audit start'},target:{lat,lon:lon+.001}});},[lat,lon]);
  await page.waitForFunction(()=>window.sim.state==='ready',null,{timeout:260000,polling:400});
  await page.addScriptTag({content:'window.simClosest='+closestOnTriangle.toString()});
  report.world=await page.evaluate(()=>{
    const {arena,stage,start}=window.sim,w=stage.world;
    arena.view.solids.update(start.x,start.z,true);
    return {origin:[stage.origin.centerLat,stage.origin.centerLon],tiles:w.tiles.size,failed:w.failed.size,pending:arena.view.solids.pending,plants:w.plants.shrubs(start.x,start.z,160).length};
  });
  console.log('world',JSON.stringify(report.world));
  const write=()=>writeFile(`${out}/phase.json`,JSON.stringify(report,null,2)+'\n');
  for (const [id,p] of Object.entries(PROJECTILES)) {
    if (arg('projectile',id)!==id) continue;
    const {cd,...ball}=p;
    const results=report.results[id]={};
    for (const stress of [false,true]) for (const after of [false,true]) {
      const key=(stress?'stress':'phase')+(after?'After':'Before');
      results[key]=await page.evaluate(auditPhase,{id,ball,shots:stress?260:shots,conifers,after,stress});
      console.log(id,key,JSON.stringify(results[key]));
      await write();
    }
  }
} catch (e) {
  console.error(e);
  console.error('browser errors',report.errors.slice(0,20));
  process.exitCode=1;
} finally {await session.close();}
