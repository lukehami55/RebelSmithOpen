// The survey services, replayed from disk over real sockets with a real network's shape: round trips, a shared
// line rate, connection limits and each service's own thinking time. Runs as its own process, so the browser is
// not slowed by the tool that drives it.
//   const net=await serve({rtt:40,mbps:50,think:1,slow:'imagery.nationalmap.gov=15000',fail:'host=.3'})
//   chromium args: net.args     net.stats()  net.set({...})  net.close()
import {statfsSync} from 'node:fs';
import http2 from 'node:http2';
import https from 'node:https';
import http from 'node:http';
import {createHash,X509Certificate} from 'node:crypto';
import {execFileSync,fork} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

// Object stores speak HTTP/1.1 only (six connections a host); the rest speak HTTP/2.
const PLAIN=['s3.amazonaws.com','*.s3.amazonaws.com','*.s3.us-west-2.amazonaws.com','s3.us-west-2.amazonaws.com','s3-us-west-2.amazonaws.com'];
const MODERN=['*.nationalmap.gov','*.geoplatform.gov','*.overturemaps.org','*.openfreemap.org','*.scinet.usda.gov','*.source.coop'];
// Thinking time in ms where none was recorded: [median, p90], measured from the live services.
const THINK=[[/imagery\.nationalmap.*bandIds/,[1200,3000]],[/imagery\.nationalmap/,[1500,4000]],[/elevation\.nationalmap/,[2000,6000]],[/basemap/,[60,130]],
  [/tnmaccess/,[700,1500]],[/overturemaps\.org|openfreemap/,[100,220]],[/amazonaws/,[150,400]],[/scinet\.usda/,[450,900]],[/source\.coop/,[200,450]],[/./,[80,200]]];

export async function serve(options={}) {
  const child=fork(fileURLToPath(import.meta.url),[],{env:{...process.env,SURVEY_SERVER:JSON.stringify(options)},stdio:['ignore','inherit','inherit','ipc']});
  const ready=await new Promise((done,fail)=>{child.once('message',done);child.once('exit',()=>fail(new Error('survey server did not start')));});
  const waiting=new Map();
  let n=0;
  child.on('message',m=>{waiting.get(m.id)?.(m.value);waiting.delete(m.id);});
  const call=(op,value)=>new Promise(done=>{const id=++n;waiting.set(id,done);child.send({id,op,value});});
  return {args:ready.args,pid:child.pid,ledger:()=>call('ledger'),stats:()=>call('stats'),reset:()=>call('reset'),set:value=>call('set',value),close:()=>{child.kill();}};
}

async function main(options) {
  const dir=resolve(options.dir),own=resolve(options.work);
  await mkdir(own,{recursive:true});
  const cert=`${own}/survey.crt`,key=`${own}/survey.key`;
  if (!existsSync(cert)) execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','900','-subj','/CN=survey.invalid','-keyout',key,'-out',cert],{stdio:'ignore',env:{...process.env,MSYS_NO_PATHCONV:'1'}});
  const tls={cert:await readFile(cert),key:await readFile(key)},spki=createHash('sha256').update(new X509Certificate(tls.cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
  let net={rtt:0,mbps:0,think:1,slow:'',fail:'',recorded:false,jitter:false,offline:false,...options};
  let stats,ledger=[];
  const reset=()=>{stats={requests:0,bytes:0,held:0,missed:0,aborted:0,failed:0,busy:0,hosts:{}};};
  reset();
  const memory=new Map();let memoryKept=0;
  let memoryBytes=0;
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  // One line shared by everything, in slices, so transfers overlap as they would.
  let lineAt=0;
  async function line(bytes) {
    if (!net.mbps) return;
    const now=performance.now(),cost=bytes*8/(net.mbps*1000);
    lineAt=Math.max(now,lineAt)+cost;
    const wait=lineAt-now;
    if (wait>1) await sleep(wait);
  }
  async function held(url,range) {
    url=url.replace(/^https:\/\/(usgs-lidar-public\.s3\.us-west-2\.amazonaws\.com|s3\.us-west-2\.amazonaws\.com\/usgs-lidar-public)\//,'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/');
    const id=createHash('sha1').update(url+'|'+range).digest('hex'),path=`${dir}/${id.slice(0,2)}/${id}`;
    if (memory.has(id)) return memory.get(id);
    let entry; const source=[dir,...options.roots ?? []].map(d=>d+'/'+id.slice(0,2)+'/'+id).find(p=>existsSync(p+'.json')&&existsSync(p));
    try {
      const meta=JSON.parse(await readFile(source+'.json','utf8'));
      entry={status:meta.status,headers:meta.headers,ms:meta.ms,body:await readFile(source),fresh:false};
      stats.held++;
    } catch {
      if (net.offline) {stats.missed++;return null;}
      const keep=statfsSync('.').bavail*statfsSync('.').bsize>10*2**30 && memoryKept<3e9; // else passed on, and kept in memory for this run alone
      stats.missed++;
      const began=performance.now(),response=await fetch(url,{headers:{...(range?{range}:{}),'user-agent':options.ua},signal:AbortSignal.timeout(60000)});
      const ms=Math.round(performance.now()-began),body=Buffer.from(await response.arrayBuffer()),kept=Object.fromEntries(response.headers);
      for (const k of ['content-encoding','content-length','transfer-encoding','connection','keep-alive']) delete kept[k];
      kept['access-control-allow-origin']='*';kept['access-control-expose-headers']='*';
      entry={status:response.status,headers:kept,ms,body};
      if (response.status>=200 && keep) {
        await mkdir(`${dir}/${id.slice(0,2)}`,{recursive:true});
        const temp=path+'.'+process.pid+Math.random().toString(36).slice(2);
        memoryKept+=body.length;await writeFile(temp,body);await rename(temp,path).catch(()=>{});
        await writeFile(path+'.json',JSON.stringify({url,range:range || undefined,status:response.status,headers:kept,ms}));
      } else if (response.status>=400) return entry;
    }
    memory.set(id,entry);memoryBytes+=entry.body.length;
    for (const [old,e] of memory) {if (memoryBytes<2.5e9) break;memory.delete(old);memoryBytes-=e.body.length;}
    return entry;
  }
  // The same request always takes the same time.
  function thinking(url,ms) {
    if (!net.think) return 0;
    const [median,p90]=THINK.find(([test])=>test.test(url))[1],u=net.jitter?Math.random():parseInt(createHash('md5').update(url).digest('hex').slice(0,6),16)/0xffffff;
    const drawn=median*Math.exp((u-.5)*2*Math.log(p90/median)*1.25);
    return Math.min(20000,(net.recorded && ms>5?Math.max(5,ms-40):drawn)*(/imagery|elevation\.n/.test(url)?net.think:1));
  }
  const rule=(text,host)=>{for (const part of String(text || '').split(',')) {const [name,v]=part.split('=');if (name && host.includes(name)) return Number(v);}return 0;};
  async function answer(request,response) {
    const host=request.headers[':authority'] ?? request.headers.host,url=`https://${host}${request.headers[':path'] ?? request.url}`,method=request.method;
    const name=host.split('.').slice(-3).join('.'),h=stats.hosts[host] ??={requests:0,bytes:0,aborted:0,ms:0};
    let gone=false;
    response.on('close',()=>{if (!response.writableFinished) {gone=true;stats.aborted++;h.aborted++;}});
    const cors={'access-control-allow-origin':'*','access-control-expose-headers':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-max-age':'600'};
    if (method==='OPTIONS') {await sleep(net.rtt);response.writeHead(204,cors);response.end();return;}
    stats.requests++;h.requests++;stats.busy++;
    const began=performance.now();
    try {
      // live: a pattern of addresses always asked of the real service, never kept or replayed (the photo servers' own speed).
      if (net.live && new RegExp(net.live).test(url)) {
        const stop=new AbortController();response.on('close',()=>stop.abort());
        const real=await fetch(url,{headers:request.headers.range?{range:request.headers.range}:{},signal:AbortSignal.any([stop.signal,AbortSignal.timeout(60000)])});
        const body=Buffer.from(await real.arrayBuffer()),kept=Object.fromEntries(real.headers);
        if (gone) return;
        response.writeHead(real.status,{...clean(kept),'access-control-allow-origin':'*','access-control-expose-headers':'*','timing-allow-origin':'*','content-length':body.length});
        stats.bytes+=body.length;h.bytes+=body.length;
        response.end(body);
        return;
      }
      await sleep(net.rtt);
      const stall=rule(net.slow,host);
      if (stall) await sleep(stall);
      if (gone) return;
      const chance=rule(net.fail,host);
      if (chance && Math.random()<chance) {stats.failed++;response.writeHead(503,cors);response.end('down');return;}
      const entry=await held(url,request.headers.range ?? '');
      if (!entry) {h.missed=(h.missed||0)+1;response.writeHead(504,cors);response.end();return;}
      if(entry.status>=400)h.errors=(h.errors||0)+1; const left=thinking(url,entry.ms)-(performance.now()-began)+net.rtt;
      if (left>1) await sleep(left);
      if (gone) return;
      // Seen by the page in resource timing too.
      response.writeHead(entry.status,{...clean(entry.headers),'access-control-allow-origin':'*','access-control-expose-headers':'*','timing-allow-origin':'*','content-length':entry.body.length});
      for (let i=0;i<entry.body.length && !gone;i+=65536) {
        const part=entry.body.subarray(i,i+65536);
        await line(part.length);
        stats.bytes+=part.length;h.bytes+=part.length;
        if (!gone && !response.write(part)) await new Promise(r=>{const go=()=>{response.off('drain',go);response.off('close',go);r();};response.on('drain',go);response.on('close',go);});
      }
      if (!gone) response.end();
    } catch (error) {
      stats.failed++;
      if (!response.headersSent) response.writeHead(502,cors);
      response.end();
    } finally {stats.busy--;h.ms+=performance.now()-began;}
  }
  const clean=headers=>{const out={};for (const [k,v] of Object.entries(headers)) if (!/^(connection|keep-alive|transfer-encoding|content-length|content-encoding|:status|alt-svc|strict-transport-security)$/i.test(k)) out[k]=v;return out;};
  const listen=s=>new Promise(done=>s.listen(0,'127.0.0.1',()=>done(s.address().port)));
  const modern=http2.createSecureServer({...tls,allowHTTP1:true,settings:{maxConcurrentStreams:100}},answer),plain=https.createServer(tls,answer);
  for (const s of [modern,plain]) {s.on('error',()=>{});s.on('sessionError',()=>{});s.on('tlsClientError',()=>{});}
  const [a,b]=[await listen(modern),await listen(plain)];
  process.on('message',({id,op,value})=>{
    if (op==='stats') process.send({id,value:stats});
    if (op==='ledger') {process.send({id,value:[...ledger,stats]});ledger=[];stats=undefined;reset();}
    if (op==='reset') {if(stats)ledger.push(stats);reset();process.send({id,value:true});}
    if (op==='set') {net={...net,...value};process.send({id,value:true});}
  });
  process.on('disconnect',()=>process.exit(0));
  process.on('uncaughtException',error=>{if (!/ECONNRESET|EPIPE|ABORT|stream/i.test(String(error.code)+error.message)) console.error('survey server',error.message);});
  const rules=[...PLAIN.map(h=>`MAP ${h} 127.0.0.1:${b}`),...MODERN.map(h=>`MAP ${h} 127.0.0.1:${options.h1?b:a}`)].join(', ');
  process.send({args:[`--host-resolver-rules=${rules}`,`--ignore-certificate-errors-spki-list=${spki}`]});
}
if (process.env.SURVEY_SERVER && process.send) main(JSON.parse(process.env.SURVEY_SERVER));
