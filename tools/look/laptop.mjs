// A two-core laptop on this machine: the browser's processes may run on `cores` logical processors only, and it is told so.
import {execFile} from 'node:child_process';

/** Call again after pages open: new processes inherit, but the graphics process may have started before. */
let warned=false;
export async function confine(system,cores) {
  if (!cores) return;
  // Processor affinity is Windows only (macOS has none): elsewhere the page is still told it has `cores`, but runs on all of them.
  if (process.platform!=='win32') {if (!warned) console.warn(`laptop.mjs: --cores ${cores} is not enforced on ${process.platform}: the page is told, the processes are not confined`);warned=true;return;}
  const {processInfo}=await system.send('SystemInfo.getProcessInfo'),mask=2**cores-1;
  await new Promise(done=>execFile('powershell',['-NoProfile','-Command',`Get-Process -Id ${processInfo.map(p=>p.id).join(',')} -ErrorAction SilentlyContinue | ForEach-Object { $_.ProcessorAffinity=${mask} }`],()=>done()));
}
/** The page believes it. */
export async function pretend(page,cores,memory=8) {
  if (cores) await page.addInitScript(({cores,memory})=>{
    Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>cores});
    Object.defineProperty(navigator,'deviceMemory',{get:()=>memory});
  },{cores,memory});
}
