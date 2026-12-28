// The new look timed against today's, in one hold: frame time while driving, and the card's time of its parts while standing still.
// All pages are open at once and driven in turn, forwards and backwards, so that what else the machine does meets them all alike.
//   node bench/hold/hold.mjs --dist DIR [--try] [--minutes 14] ...      (README.md)
import fs from 'node:fs';import http from 'node:http';import os from 'node:os';import {execFileSync} from 'node:child_process';import {join,resolve} from 'node:path';import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {serve} from './survey.mjs';

const O={dist:'',dist2:'',at:'39.981,-75.312',season:'.8',way:'drive',speed:'15',secs:'8',minutes:'14',cardminutes:'3.2',slow:'1',extra:'',cache:'',out:'out/hold',angle:process.platform==='darwin'?'metal':'d3d11',
  drive:'none all none+one',card:'none all all,-walls all,-flecks all,-camera'};
const argv=process.argv.slice(2);let quick=false;
for (let i=0;i<argv.length;i++) {
  const k=argv[i].replace(/^--/,'');
  if (k==='try') quick=true;
  else if (k in O && argv[i+1]!==undefined) O[k]=argv[++i];
  else {console.error('unknown: '+argv[i]);process.exit(1);}
}
if (!fs.existsSync(join(O.dist,'index.html'))) {console.error('--dist: a built game (npx vite build --outDir DIR)');process.exit(1);}
const here=fileURLToPath(new URL('.',import.meta.url)),out=resolve(O.out),until=Date.now()+(quick?30:+O.minutes)*6e4,left=()=>(until-Date.now())/6e4,words=s=>s.split(/\s+/).filter(Boolean);
fs.mkdirSync(out,{recursive:true});
const mid=a=>[...a].sort((x,y)=>x-y)[a.length>>1] ?? NaN;
/** Processor seconds every program but this one and its own has had so far. */
function others() {
  try {
    const rows=execFileSync('ps',['-A','-o','pid=,ppid=,time=,comm='],{stdio:['ignore','pipe','ignore']}).toString().trim().split('\n').map(l=>/^\s*(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/.exec(l)).filter(Boolean).map(m=>({pid:+m[1],up:+m[2],s:m[3].replace('-',':').split(':').reduce((t,v)=>t*60+ +v,0),name:m[4].split('/').pop()}));
    const own=new Set([process.pid]);for (let k=0;k<8;k++) for (const p of rows) if (own.has(p.up)) own.add(p.pid);
    return {t:Date.now(),by:new Map(rows.filter(p=>!own.has(p.pid)).map(p=>[p.pid+' '+p.name,p.s]))};
  } catch {return null;}
}
function busy(a,b) {
  if (!a || !b) return 'not known';
  const s=(b.t-a.t)/1000,l=[...b.by].map(([k,v])=>[k,(v-(a.by.get(k) ?? v))/s]).sort((x,y)=>y[1]-x[1]);
  return `${l.reduce((t,x)=>t+x[1],0).toFixed(2)} cores (${l.slice(0,3).map(([n,v])=>n+' '+v.toFixed(2)).join(', ')})`;
}
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',wasm:'application/wasm',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',glb:'model/gltf-binary',mp3:'audio/mpeg',woff2:'font/woff2'};
async function site(root) {
  const server=http.createServer((q,r)=>{
    let p=decodeURIComponent(q.url.split('?')[0]);if (p==='/') p='/index.html';
    const f=resolve(root,'.'+p),head={'content-type':TYPES[p.split('.').pop()] ?? 'application/octet-stream','cache-control':'no-store','cross-origin-opener-policy':'same-origin','cross-origin-embedder-policy':'credentialless'};
    if (!f.startsWith(resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {r.writeHead(404,head);r.end();return;}
    const {size}=fs.statSync(f),m=/bytes=(\d+)-(\d*)/.exec(q.headers.range ?? '');
    if (m) {const a=+m[1],b=Math.min(size-1,m[2]?+m[2]:size-1);r.writeHead(206,{...head,'content-range':`bytes ${a}-${b}/${size}`,'content-length':b-a+1,'accept-ranges':'bytes'});fs.createReadStream(f,{start:a,end:b}).pipe(r);return;}
    r.writeHead(200,{...head,'content-length':size,'accept-ranges':'bytes'});fs.createReadStream(f).pipe(r);
  });
  await new Promise(d=>server.listen(0,'127.0.0.1',d));
  return {url:`http://127.0.0.1:${server.address().port}/`,close() {server.closeAllConnections?.();server.close();}};
}
const survey=await serve({rtt:0,think:0,dir:join(out,'cache'),roots:words(O.cache).map(d=>resolve(d)),work:join(out,'tls'),ua:'timing-rig/1.0'}),open=[];
const end=async code=>{for (const s of open) await s.close().catch(()=>{});survey.close();process.exit(code);};
process.on('SIGINT',()=>end(1));process.on('SIGTERM',()=>end(1));
/** A page of the game in a browser of its own, standing still. name: look, or 2:look for the second build. */
async function page(name) {
  const second=name.startsWith('2:'),look=second?name.slice(2):name,web=await site(second?O.dist2:O.dist);
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle='+O.angle,'--enable-webgl-draft-extensions','--mute-audio','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-gpu-vsync','--disable-frame-rate-limit',...survey.args]});
  const context=await browser.newContext({viewport:{width:1920,height:1080}}),p=await context.newPage(),s={name,page:p,logs:[],async close() {await browser.close();web.close();}};
  open.push(s);
  p.on('pageerror',e=>s.logs.push(e.message.slice(0,300)));p.on('console',m=>{if (m.type()==='error') s.logs.push(m.text().slice(0,300));});
  await context.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>raf(t=>{if (window.hold) {(window.held ??=[]).push(f);return;}const s=window.sc;if (s && s.last!==t) {s.last=t;s.before?.(t);}try {f(t);} finally {if (s && s===window.sc) s.after?.();}});
  });
  await p.goto(`${web.url}?qa=1&at=${O.at}&name=Test&quality=high&season=${O.season}${look==='none'?'':'&look='+look}${O.extra}`,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.rebel?.state==='play',null,{timeout:6e5,polling:250});
  await p.waitForTimeout(4000);
  await p.addScriptTag({path:join(here,'page.js')});
  s.cdp=await context.newCDPSession(p);
  await s.cdp.send('Performance.enable',{timeDomain:'threadTicks'});
  if (+O.slow>1) await s.cdp.send('Emulation.setCPUThrottlingRate',{rate:+O.slow});
  s.timer=await p.evaluate(([k,v])=>ready(k,v),[O.way,+O.speed]);
  s.card=await p.evaluate(()=>{const gl=rebel.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'?';});
  return s;
}
const stamp=new Date().toISOString().slice(5,16).replace(/\D/g,''),file=join(out,`hold-${stamp}.json`),R={options:O,cpu:os.cpus()[0]?.model,drive:{},card:{}},keep=()=>fs.writeFileSync(file,JSON.stringify(R));
let code=0;
try {
  const ways=words(O.drive).map(name=>({name,look:name.replace(/\+one$/,''),one:name.endsWith('+one')})),looks=words(O.card),names=[...new Set([...ways.map(w=>w.look),...looks])],S=new Map();
  if (names.some(n=>n.startsWith('2:')) && !fs.existsSync(join(O.dist2,'index.html'))) throw new Error('a look of the second build, and no --dist2');
  for (let i=0;i<names.length;i+=2) {for (const s of await Promise.all(names.slice(i,i+2).map(page))) S.set(s.name,s);console.log([...S.keys()].join(' | '),'loaded, minutes left',left().toFixed(1));}
  {const s=S.get(names[0]);R.gpu=s.card;console.log(R.cpu,'|',s.card,'| card timer',s.timer?'yes':'no: only the clock below counts');}
  const metric=async s=>(await s.cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='TaskDuration').value,o0=others(),rows=ways.map(()=>[]);
  for (const s of S.values()) await s.page.evaluate(()=>fly(1.5));
  const reserve=looks.length?+O.cardminutes+.4:.3,N=ways.length;
  for (let k=0;N && (quick?k<1:left()>reserve);k++) for (let j=0;j<N;j++) {
    const i=k%2?N-1-(j+(k>>1))%N:(j+(k>>1))%N,w=ways[i],s=S.get(w.look);
    await s.page.evaluate(one=>{share(one);return fly(.6);},w.one); // the first pictures after a change are not counted
    const a=await metric(s),r=await s.page.evaluate(q=>fly(q),quick?1.5:+O.secs),b=await metric(s),f=r.F.length+1;
    rows[i].push({task:(b-a)*1000/f,frame:mid(r.F),longest:Math.max(...r.F),calls:r.calls,...Object.fromEntries(Object.entries(r.T).map(([q,v])=>['in '+q,v/f]))});
    R.drive[w.name]=rows[i];keep();
  }
  const n=Math.min(...rows.map(r=>r.length));
  if (N && n) for (let i=0;i<N;i++) {
    console.log(`== driving, ${ways[i].name}, ${n} rounds`);
    for (const q of Object.keys(rows[0][0])) {
      const x=rows[i].slice(0,n).map(r=>r[q] ?? 0),y=rows[0].slice(0,n).map(r=>r[q] ?? 0),d=x.map((v,j)=>v-y[j]),m=d.reduce((a,b)=>a+b,0)/n,e=Math.sqrt(d.reduce((a,b)=>a+(b-m)**2,0)/n/Math.max(1,n-1));
      if (mid(x)<.1) continue;
      console.log('  '+q.padEnd(12),mid(x).toFixed(2).padStart(8),i?`of ${ways[0].name} ${mid(x.map((v,j)=>v/y[j])).toFixed(3)}, more ${m.toFixed(2)} +-${e.toFixed(2)}`:'');
    }
  }
  if (looks.length) {
    for (const l of looks) await S.get(l).page.evaluate(()=>still());
    const {street,avenue}=await S.get(looks[0]).page.evaluate(()=>rebel.poses()),poses={street,avenue:avenue ?? street,'along the lawns':[street[0]+7,street[1]+7,1.6,street[3]+35,-8]},C=looks.map(()=>({}));
    for (const p of Object.values(poses)) for (const l of looks) await S.get(l).page.evaluate(p=>stand(p,4),p);
    for (let q=0;quick?q<1:left()>.35;q++) for (const [name,p] of Object.entries(poses)) for (let j=0;j<looks.length;j++) {
      const i=q%2?looks.length-1-j:j;(C[i][name]??=[]).push(await S.get(looks[i]).page.evaluate(p=>stand(p,16),p));
      R.card[looks[i]]=C[i];keep();
    }
    const low=a=>{a=a.filter(Number.isFinite).sort((x,y)=>x-y);return a[Math.floor(a.length*.25)] ?? NaN;};
    for (const by of ['timer','clock']) for (const name of Object.keys(poses)) for (let i=0;i<looks.length;i++) {
      const l=(C[i][name] ?? []).map(r=>r[by]),w=(C[0][name] ?? []).map(r=>r[by]),half=(h,x)=>low(x.filter((_,k)=>k%2===h));
      if (!l.some(Number.isFinite)) continue;
      console.log(`card by ${by}, ${name}`.padEnd(32),looks[i].padEnd(14),low(l).toFixed(2),`of ${looks[0]} ${(low(l)/low(w)).toFixed(3)}, by halves ${(half(0,l)/half(0,w)).toFixed(2)} ${(half(1,l)/half(1,w)).toFixed(2)}, rounds ${l.length}`);
    }
  }
  console.log('other programs:',busy(o0,others()));
  for (const s of S.values()) if (s.logs.length) console.log('errors in the log of',s.name,s.logs.length,s.logs[0]);
  console.log('all rounds in',file);
} catch (e) {code=1;console.log('FAILED',e.stack);for (const s of open) if (s.logs.length) console.log(s.name,s.logs.slice(0,3));}
await end(code);
