// Where the tile workers' processor time goes while a place opens: a sampling profile of every tile worker, summed by function.
// node tools/look/profile.mjs --place naperville --dist DIR --out FILE.json [--top 40] [--net fast]
import {chromium} from 'playwright';
import {preview} from 'vite';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {serve} from './survey-server.mjs';
import {PLACES} from './route-places.mjs';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const place=arg('place','naperville'),at=PLACES[place] ?? place.split(',').map(Number),net=arg('net','fast');
const [mbps,rtt]=net.includes('/')?net.split('/').map(Number):[0,0];
const survey=await serve({mbps,rtt,think:net==='fast'?0:1,work:'work/p4-stream'});
const server=await preview({logLevel:'error',build:{outDir:resolve(arg('dist','work/dist-look'))},preview:{port:0,host:'127.0.0.1'}}),url=`http://127.0.0.1:${server.httpServer.address().port}/index.html`;
const port=9300+Math.floor(Math.random()*500);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',`--remote-debugging-port=${port}`,...survey.args]});
const context=await browser.newContext({viewport:{width:1600,height:900}}),page=await context.newPage();
// A line of our own to the browser: every worker the page starts is held at its first line until its profiler runs.
const {webSocketDebuggerUrl}=await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(),ws=new WebSocket(webSocketDebuggerUrl);
await new Promise(r=>{ws.onopen=r;});
let id=0;
const waiting=new Map(),results=new Map(),workers=[];
const send=(method,params={},sessionId)=>new Promise(done=>{const n=++id;waiting.set(n,done);ws.send(JSON.stringify({id:n,method,params,...(sessionId?{sessionId}:{})}));});
ws.onmessage=async ({data})=>{
  const m=JSON.parse(data);
  if (m.id) {waiting.get(m.id)?.(m.result ?? m.error);waiting.delete(m.id);return;}
  if (m.method==='Target.attachedToTarget') {
    const {sessionId,targetInfo}=m.params;
    await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true},sessionId);
    if (targetInfo.type==='worker' && /\/worker-/.test(targetInfo.url)) {workers.push(sessionId);await send('Profiler.enable',{},sessionId);await send('Profiler.setSamplingInterval',{interval:500},sessionId);await send('Profiler.start',{},sessionId);}
    await send('Runtime.runIfWaitingForDebugger',{},sessionId);
  }
};
const target=(await send('Target.getTargets')).targetInfos.find(t=>t.type==='page');
const {sessionId:pageSession}=await send('Target.attachToTarget',{targetId:target.targetId,flatten:true});
await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true},pageSession);
await page.goto(`${url}?at=${at.join(',')}&qa=1&quality=balanced`,{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.rebel?.state==='play',null,{timeout:600000,polling:200});
const stats=await page.evaluate(()=>({tiles:window.rebel.world.tiles.size,timing:window.rebel.stats().timing}));
for (const w of workers) {const r=await send('Profiler.stop',{},w);if (r?.profile) results.set(w,r.profile);}
// Self time by function and by file, across the tile workers.
const self=new Map(),files=new Map();
let total=0;
for (const profile of results.values()) {
  const byId=new Map(profile.nodes.map(n=>[n.id,n])),dt=new Map();
  for (let i=0;i<profile.samples.length;i++) dt.set(profile.samples[i],(dt.get(profile.samples[i]) ?? 0)+(profile.timeDeltas[i+1] ?? 0));
  for (const [id,us] of dt) {
    const f=byId.get(id).callFrame,name=`${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber+1}:${f.columnNumber+1}`;
    if (/\(idle\)|\(program\)|\(garbage collector\)/.test(f.functionName) && !f.url) {self.set(f.functionName,(self.get(f.functionName) ?? 0)+us);continue;}
    self.set(name,(self.get(name) ?? 0)+us);total+=us;
  }
}
const top=[...self].sort((a,b)=>b[1]-a[1]).slice(0,Number(arg('top','40'))).map(([k,v])=>[k,+(v/1000).toFixed(0)]);
console.log(JSON.stringify({place,workers:results.size,tiles:stats.tiles,busyMs:Math.round(total/1000),timing:stats.timing},null,0));
for (const [k,v] of top) console.log(String(v).padStart(7),k);
if (arg('out','')) await writeFile(resolve(arg('out')),JSON.stringify({stats,top,profiles:[...results.values()]}));
await browser.close();await server.close();survey.close();process.exit(0);
