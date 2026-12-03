// Contact sheets of a built page: node tools/catalogue/sheet.mjs page.html outPrefix [family regex]
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const [,,file,out,fam='.']=process.argv,b=await chromium.launch({channel:'chrome',headless:true}),p=await b.newPage({viewport:{width:1500,height:1000}});
await p.goto(pathToFileURL(resolve(file)).href);
await p.waitForFunction(()=>window.catalogue);
await p.addStyleTag({content:'.shelves{height:auto!important}.shelf h3{position:static!important}.grid{grid-template-columns:repeat(auto-fill,minmax(112px,1fr))!important}'});
await p.evaluate(f=>{for (const s of document.querySelectorAll('.shelf')) if (!new RegExp(f,'i').test(s.querySelector('h3').textContent)) s.remove();for (const i of document.images) i.loading='eager';},fam);
await p.waitForTimeout(800);
const h=await p.evaluate(()=>document.documentElement.scrollHeight);
for (let k=0,y=0;y<h;y+=1400,k++) await p.screenshot({path:`${out}-${k}.jpg`,type:'jpeg',quality:82,fullPage:true,clip:{x:0,y,width:1500,height:Math.min(1400,h-y)}});
console.log(h);
await b.close();
