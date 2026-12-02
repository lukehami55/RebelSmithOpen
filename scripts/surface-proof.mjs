import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {preview} from 'vite';

const locations={plymouth:'site=plymouth',hoodRiver:'at=45.71757,-121.51639'};
const output=resolve(process.env.FIELDWORK_EVIDENCE ?? 'docs/fieldwork/surface-proof');
await mkdir(output,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:0,open:false}});
const app=`http://127.0.0.1:${server.httpServer.address().port}`;
const software=process.env.FIELDWORK_SOFTWARE==='1';
const proxy=process.env.FIELDWORK_PROXY;
const browser=await chromium.launch({headless:true,executablePath:process.env.FIELDWORK_CHROMIUM || undefined,args:[
  ...(software ? ['--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader'] : []),
  ...(proxy ? [`--proxy-server=${proxy}`,'--proxy-bypass-list=127.0.0.1;localhost'] : []),
]});
const report={};
try {
  for (const [name,query] of Object.entries(locations)) {
    const page=await browser.newPage({viewport:{width:1040,height:650}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    try {
      await page.goto(`${app}/?qa=1&${query}`);
      const gate=page.locator('#world-gate');
      await page.waitForFunction(()=>document.getElementById('world-gate').dataset.phase!=='building' ||
        document.getElementById('world-gate').hidden,undefined,{timeout:65000});
      if (await gate.isVisible()) await page.locator('#open-map-only').click({timeout:12000});
      await page.waitForFunction(()=>fieldworkQA.snapshot().completedChunks>=9 &&
        (fieldworkQA.snapshot().aerialUnavailable+fieldworkQA.snapshot().aerialInterpreted)>=9,undefined,{timeout:85000});
      const result=await page.evaluate(()=>{
        const evidence=fieldworkQA.surfacePatches().filter(p=>p.box.every(v=>Math.abs(v)<510));
        const size=({box:[w,n,e,s]})=>(e-w)*(s-n);
        const primary=evidence.sort((a,b)=>size(b)-size(a))[0];
        return {snapshot:fieldworkQA.snapshot(),primary,
          materialCounts:Object.fromEntries(Object.entries(Object.groupBy(evidence,p=>p.material)).map(([k,a])=>[k,a.length]))};
      });
      report[name]=result;
      assert.ok(result.primary,`No live NAIP ground evidence in ${name}`);
      const [w,n,e,s]=result.primary.box;
      const [x,z]=[(w+e)*.5,(n+s)*.5];
      for (const [angle,pose] of Object.entries({
        overhead:{x,z,agl:56,heading:0,pitch:-89.9},
        eye:{x:x-9,z:z+14,agl:1.72,heading:Math.atan2(9,14)*180/Math.PI,pitch:-12},
      })) {
        await page.evaluate(pose=>fieldworkQA.pose(pose),pose);
        for (const mode of ['base','refined']) {
          await page.keyboard.press('Escape');
          await page.getByRole('tab',{name:'Diagnostics'}).click();
          await page.locator(`[data-layer="${mode}"]`).click();
          await page.getByRole('button',{name:'Close flight menu'}).click();
          await page.evaluate(()=>new Promise(requestAnimationFrame));
          await page.screenshot({path:resolve(output,`${name}-surface-${angle}-${mode}.png`),timeout:22000});
        }
      }
      assert.deepEqual(errors,[]);
      console.log(name,JSON.stringify({materials:result.materialCounts,
        total:result.snapshot.inferredSurfaces,firstFlyableMs:result.snapshot.firstFlyableMs}));
    } catch (error) {
      report[name]={...report[name],error:error.message};
      process.exitCode=1;
      console.error(name,error.message);
    } finally {
      await writeFile(resolve(output,'measurements.json'),JSON.stringify(report,null,2)+'\n');
      await page.close();
    }
  }
} finally {
  await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
