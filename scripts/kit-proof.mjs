import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {preview} from 'vite';

const sites={
  plymouthReference:{at:'45.0525669,-93.4426235',kind:'tennis'},
  bend:{at:'44.05820,-121.31530',kind:'marked crossing'},
};
const output=resolve(process.env.FIELDWORK_EVIDENCE ?? 'docs/fieldwork/kits');
await mkdir(output,{recursive:true});
const previewOptions={host:'127.0.0.1',port:0,open:false};
const current=await preview({preview:previewOptions});
const baseline=process.env.FIELDWORK_BASELINE_ROOT ?
  await preview({root:process.env.FIELDWORK_BASELINE_ROOT,preview:previewOptions}) : null;
const url=server=>`http://127.0.0.1:${server.httpServer.address().port}`;
const software=process.env.FIELDWORK_SOFTWARE==='1';
const proxy=process.env.FIELDWORK_PROXY;
const viewport={width:1120,height:680};
const evidence={software,viewport,sites:{}};
const save=()=>writeFile(resolve(output,'measurements.json'),JSON.stringify(evidence,null,2)+'\n');
const browser=await chromium.launch({headless:true,executablePath:process.env.FIELDWORK_CHROMIUM || undefined,args:[
  ...(software ? ['--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader'] : []),
  ...(proxy ? [`--proxy-server=${proxy}`,'--proxy-bypass-list=127.0.0.1;localhost'] : []),
]});

async function run(page,server,place,result,tag,poses=null) {
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{
    if (message.type()==='error' && /shader error|validate_status/i.test(message.text())) errors.push(message.text());
  });
  await page.goto(`${url(server)}/?qa=1&at=${place.at}`,{waitUntil:'domcontentloaded'});
  const gate=page.locator('#world-gate');
  await page.waitForFunction(()=>document.querySelector('#world-gate').hidden ||
    document.querySelector('#world-gate').dataset.phase!=='building',undefined,{timeout:65000});
  result.launch=await gate.evaluate(e=>e.hidden?'ready':e.dataset.phase);
  if (await gate.isVisible()) await page.locator('#open-map-only').click({timeout:16000});
  await page.waitForFunction(()=>fieldworkQA.snapshot().completedChunks>=9 &&
    fieldworkQA.snapshot().aerialInterpreted+fieldworkQA.snapshot().aerialUnavailable>=9,undefined,{timeout:90000});
  result.start=await page.evaluate(()=>fieldworkQA.snapshot());
  if (tag==='current') {
    const records=await page.evaluate(kind=>fieldworkQA.construction().filter(r=>r.kind===kind && r.point)
      .sort((a,b)=>Math.hypot(...a.point)-Math.hypot(...b.point)),place.kind);
    assert.ok(records.length,`No live mapped ${place.kind} was rendered`);
    result.target=records[0];
    result.closeRecords=records.filter(r=>Math.hypot(...r.point)<100).slice(0,15);
    const [x,z]=result.target.point;
    result.poses=poses={
      aerial:{x:x+34,z:z+56,agl:59,heading:Math.atan2(-34,56)*180/Math.PI,pitch:-44},
      eye:{x:x-13,z:z+13,agl:1.72,heading:45,pitch:-3},
    };
  }
  for (const [view,pose] of Object.entries(poses)) {
    await page.evaluate(pose=>fieldworkQA.pose(pose),pose);
    await page.evaluate(()=>new Promise(requestAnimationFrame));
    await page.screenshot({path:resolve(output,`${place.name}-${view}-${tag}.png`),timeout:30000});
  }
  await page.evaluate(()=>{
    fieldworkQA.pose({x:240,z:0,agl:70,heading:90,pitch:-25});
    const speed=document.getElementById('speed');speed.value=85;speed.dispatchEvent(new Event('input'));
    fieldworkQA.motionStatsReset();
  });
  await page.locator('#scene').focus();
  const time=Date.now();
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(()=>fieldworkQA.camera().x>300,undefined,{timeout:45000});
  } finally {
    await page.keyboard.up('w');
    result.crossing=await page.evaluate(()=>({camera:fieldworkQA.camera(),stats:fieldworkQA.snapshot()}));
    result.crossing.wallMs=Date.now()-time;
  }
  if (tag==='current' && place.name==='bend') {
    await page.getByRole('button',{name:'Open flight menu'}).click();
    await page.getByRole('tab',{name:'Location'}).click();
    await page.getByRole('button',{name:'Drop a pin'}).click();
    const map=page.locator('#pin-panel canvas');
    await map.waitFor();
    await page.waitForFunction(()=>Number(document.querySelector('#pin-panel').dataset.tiles)>0,undefined,{timeout:20000});
    await map.click({position:{x:142,y:91}});
    result.pin=(await page.locator('#pin-panel output').textContent()).trim();
    await page.getByRole('button',{name:'Fly here'}).click();
    await page.waitForFunction(old=>new URL(location.href).searchParams.get('at')!==old,place.at);
    assert.ok(await gate.isVisible());
  }
  assert.deepEqual(errors,[]);
  result.status='verified';
}

try {
  for (const [name,place] of Object.entries(sites)) {
    evidence.sites[name]={current:{}};
    const page=await browser.newPage({viewport});
    try {
      await run(page,current,{...place,name},evidence.sites[name].current,'current');
    } catch(error) {
      evidence.sites[name].current.error=error.message;
      process.exitCode=1;
    } finally { await page.close();await save(); }
    if (baseline && evidence.sites[name].current.poses) {
      const old=await browser.newPage({viewport});
      const report=evidence.sites[name].baseline={};
      try {
        await run(old,baseline,{...place,name},report,'baseline',evidence.sites[name].current.poses);
      } catch(error) {
        report.error=error.message;
        process.exitCode=1;
      } finally { await old.close();await save(); }
    }
    const result=evidence.sites[name].current;
    console.log(name,JSON.stringify({status:result.status,error:result.error,pin:result.pin,geometry:result.start?.kits,
      time:result.start?.firstFlyableMs,p95:result.crossing?.stats.frameP95Ms}));
  }
} finally {
  await browser.close();
  await new Promise(resolve=>current.httpServer.close(resolve));
  if (baseline) await new Promise(resolve=>baseline.httpServer.close(resolve));
}
