import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const [,,file,out,id,width='728',...clicks]=process.argv;
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await b.newPage({viewport:{width:Number(width),height:760}});
p.on('pageerror',e=>console.log(e.stack));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,200)));
await p.goto(pathToFileURL(resolve(file)).href);
await p.waitForFunction(()=>window.catalogue);
if (id && id!=='-') {await p.evaluate(id=>window.catalogue.open(id),id);await p.waitForTimeout(2500);}
for (const c of clicks) {await p.click(c);await p.waitForTimeout(900);}
await p.screenshot({path:out});
await b.close();
