// Whole frames (the game's work and the picture, waited for) while things are destroyed, the same scenes on any build:
//   node tools/look/damage-frames.mjs --dists base=DIR,mine=DIR --gpu radeon [--scenes house,houses,car,tower] [--out FILE]
// For each scene: ordinary frames before, then every frame from the blow on. Reports median, 95th and worst, and the worst
// over the ordinary median. Builds are run back to back, each in a fresh browser.
import {writeFile} from 'node:fs/promises';
process.on('unhandledRejection',()=>{}); // a cached request still in flight when the browser closes
import {arg,flag,launch,openGame} from './lib.mjs';
import {installDamage} from './damage-page.js';

const dists=arg('dists','mine=work/p4-destruction/dist').split(',').map(p=>p.split('=')),gpu=arg('gpu','radeon'),at=arg('at','45.0372,-93.4174').split(',').map(Number);
const scenes=arg('scenes','house,houses,car,tower').split(','),rounds=Number(arg('rounds','1')),result={};
async function measure(dir) {
  const session=await launch({gpu,dist:dir,width:1600,height:900,rebuild:false}); // never builds: each dist is measured as it was made
  const {page}=await openGame(session,at,{query:`quality=${arg('quality','balanced')}`,settle:260});
  await page.evaluate(`(${installDamage.toString()})()`);
  await page.waitForTimeout(3000);
  const cdp=arg('profile','')?await page.context().newCDPSession(page):null;
  if (cdp) {await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start');}
  const out=await page.evaluate(async ([scenes,watch])=>{
    const D=window.damage,r=window.rebel,g=r.game,gl=r.renderer.getContext(),px=new Uint8Array(4),stats=l=>{const q=l.slice().sort((a,b)=>a-b);return {median:+q[q.length>>1].toFixed(1),p95:+q[Math.floor(q.length*.95)].toFixed(1),worst:+q.at(-1).toFixed(1),n:q.length};};
    g.setPaused(true);r.setHour(15);
    for (let k=0;k<600 && g.world.solids.pending;k++) g.world.solids.update(0,0,true);
    g.destruct.warm?.();
    await new Promise(f=>setTimeout(f,3000));
    if (watch) {D.glWatch();D.spikeAt=90;}
    const spikes=[],made=[],p00=r.renderer.info.programs.length,mem0={...r.renderer.info.memory};
    const frames=(n,eye,look,act=null)=>{const list=[];for (let k=0;k<n;k++) {D.glTake?.();const t=performance.now(),p0=r.renderer.info.programs.length;if (k===0 && act) act();const t1=performance.now();D.sim(1/30);const t2=performance.now();D.view(eye,look);const t3=performance.now();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const t4=performance.now();list.push(t4-t);const names=r.renderer.info.programs.slice(p0).map(q=>(q.name || '?')+':'+String(q.cacheKey).slice(0,90));made.push(...names);if (t4-t>Number(window.damage.spikeAt ?? 150)) spikes.push({k,act:+(t1-t).toFixed(0),sim:+(t2-t1).toFixed(0),draw:+(t3-t2).toFixed(0),wait:+(t4-t3).toFixed(0),programs:names.length,names:names.join(' || ').slice(0,700),gl:D.glTake?.()});}return list;};
    const houses=[];
    for (const t of r.world.tiles.values()) for (const b of t.meta.buildings?.structures ?? []) {const a=(b.box[3]-b.box[0])*(b.box[5]-b.box[2]);if (b.material==='wood' && a>130 && a<420) houses.push(b);}
    const H=r.home ?? {x:0,z:0};
    houses.sort((a,b)=>Math.hypot(a.centre[0]-H.x,a.centre[2]-H.z)-Math.hypot(b.centre[0]-H.x,b.centre[2]-H.z));
    const out={};
    let used=0;
    for (const name of scenes) {
      const h=houses[used++];
      if (!h) break;
      const look=[h.centre[0],h.base+2,h.centre[2]],eye=[h.centre[0]+22,D.ground(h.centre[0]+22,h.centre[2]+20)+11,h.centre[2]+20];
      frames(20,eye,look);
      const before=frames(60,eye,look);
      let after;
      if (name==='house') after=frames(240,eye,look,()=>D.rocket([look[0]+6,look[1]+60,look[2]+4],look,true));
      else if (name==='houses') { // four, a second apart
        const more=houses.slice(used,used+3);used+=3;
        after=frames(30,eye,look,()=>D.rocket([look[0]+6,look[1]+60,look[2]+4],look,true));
        for (const b of more) {const l=[b.centre[0],b.base+2,b.centre[2]];after.push(...frames(30,eye,look,()=>D.rocket([l[0]+6,l[1]+60,l[2]+4],l,true)));}
        after.push(...frames(150,eye,look));
      } else if (name==='rockets') {
        after=[];
        for (let k=0;k<6;k++) after.push(...frames(25,eye,look,()=>D.rocket([look[0]+14,look[1]+1,look[2]+(k-3)*2],[look[0],look[1]+(k%2)*2.5,look[2]+(k-3)*1.5])));
        after.push(...frames(120,eye,look));
      } else if (name==='car') {
        let car=null;
        for (const t of r.world.tiles.values()) for (const p of t.instances) if (p.kind==='car.parked' && !car && p.count) car=[p.data[0],p.data[1]+.7,p.data[2]];
        if (!car) continue;
        const ce=[car[0]+9,car[1]+3,car[2]+8];
        frames(10,ce,car);
        after=frames(150,ce,car,()=>D.rocket([car[0]+7,car[1]+1.5,car[2]+6],car,false));
        out[name]={before:stats(frames(60,ce,car)),after:stats(after),spikes:spikes.splice(0)};
        continue;
      }
      out[name]={before:stats(before),after:stats(after),spikes:spikes.splice(0)};
    }
    out.made={programs:r.renderer.info.programs.length-p00,names:made,memory:[mem0,{...r.renderer.info.memory}],
      player:r.renderer.info.programs.filter(p=>p.name==='player').map(p=>String(p.cacheKey).split(',').slice(-2).join(',')+(p.diagnostics && !p.diagnostics.runnable?' FAILED':' ok'))};
    return out;
  },[scenes,flag('gl')]);
  if (cdp) { // where the time went, by function, while the scenes ran
    const {profile:p}=await cdp.send('Profiler.stop'),self=new Map(),byId=new Map(p.nodes.map(n=>[n.id,n]));
    p.samples.forEach((id,i)=>{const n=byId.get(id),f=n.callFrame,k=`${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber}`;self.set(k,(self.get(k) ?? 0)+(p.timeDeltas[i] ?? 0));});
    out.profile=[...self].sort((a,b)=>b[1]-a[1]).slice(0,40).map(([k,v])=>`${(v/1000).toFixed(0)}ms ${k}`);
  }
  await session.close();
  return out;
}
for (let k=0;k<rounds;k++) for (const [name,dir] of dists) {
  const o=await measure(dir);
  if (o.profile) {console.log(o.profile.join(String.fromCharCode(10)));delete o.profile;}
  console.log(name,'programs made in play',JSON.stringify(o.made));delete o.made;
  for (const [scene,v] of Object.entries(o)) {
    (result[name] ??={})[scene]??=[];
    result[name][scene].push({...v,ratio:+(v.after.worst/v.before.median).toFixed(1)});
    console.log(name,scene,JSON.stringify(v.after),'ordinary',JSON.stringify(v.before),JSON.stringify(v.spikes));
  }
}
await writeFile(arg('out','work/p4-destruction/frames-'+gpu+'.json'),JSON.stringify(result,null,1));
process.exit(0);
