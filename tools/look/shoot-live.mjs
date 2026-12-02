// Captures the first published version at the shared poses, for comparison.
import {chromium} from 'playwright';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {computeWorldOrigin,toWorld} from '../../src/data/geography.js';
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const out=resolve(arg('out','work/live'));await mkdir(out,{recursive:true});
const sites=JSON.parse(await readFile(new URL('./sites.json',import.meta.url))),origin=computeWorldOrigin(...sites.center);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:1600,height:900}});
await page.goto(`https://lukehami55.github.io/RebelSmithOpen/?qa=1&at=${sites.center.join(',')}`);
await page.waitForFunction(()=>window.fieldworkQA,null,{timeout:60000});
await page.waitForFunction(()=>document.getElementById('world-gate').hidden || (document.querySelector('#open-map-only:not([hidden])')?.click(),false),null,{timeout:90000});
await page.waitForTimeout(30000);
await page.evaluate(()=>{document.querySelector('#flight-menu-button').style.display='none';document.querySelector('.touch-controls')?.remove();});
for (const [name,p] of Object.entries(sites.poses)) {
  const [x,z]=toWorld(...p.from,origin),[u,v]=toWorld(...p.to,origin);
  await page.evaluate(({x,z,h,u,v,th})=>{
    const q=window.fieldworkQA,a=q.height(x,z) ?? 0,b=q.height(u,v) ?? a;
    q.pose({x,z,agl:h,heading:Math.atan2(u-x,-(v-z))*180/Math.PI,pitch:Math.atan2(b+th-a-h,Math.hypot(u-x,v-z))*180/Math.PI});
  },{x,z,h:p.h,u,v,th:p.th});
  await page.waitForTimeout(6000);
  await page.screenshot({path:resolve(out,name+'.png')});
}
await browser.close();
