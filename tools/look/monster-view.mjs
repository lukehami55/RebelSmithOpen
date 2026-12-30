// How well the giant of Save the City is seen: whole rounds, stepped as fast as they go and never drawn, at one place.
// node tools/look/monster-view.mjs --at 44.9772,-93.2654 [--name x] [--player usual|none|weak] [--from lat,lon] [--minutes n] [--seed 1] [--dist dir --nobuild] [--seconds 300]
// Every quarter second of play: the share of its body (by size) that is in the picture with nothing before it, and whether its head is;
// and "in": the share of it that is inside something that stands, more than a metre deep (deep: the worst moment; long: seconds on end over 3 %).
import {arg,flag,launch} from './lib.mjs';

const at=arg('at','44.9772,-93.2654').split(',').map(Number),name=arg('name',at.join(',')),session=await launch({width:1280,height:720}),page=await session.context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(String(e.stack).slice(0,600)));
let heard=Infinity,memory=null;
page.on('crash',()=>{console.error(name,'the page has crashed (out of memory?)');console.log(name,'crashed');process.exit(1);});
const began=Date.now(),tell=text=>console.error(`${name} ${((Date.now()-began)/1000).toFixed(0)} s: ${text}`);
page.on('console',m=>{if (m.text().startsWith('at ')) {heard=Date.now();if (/of play/.test(m.text()) && memory) memory.send('Runtime.getHeapUsage').then(u=>tell(`${m.text()}, ${Math.round(u.usedSize/1e6)} MB of script and ${Math.round((u.backingStorageSize ?? 0)/1e6)} MB of arrays`),()=>{});else tell(m.text());}else if (m.type()==='error') errors.push(m.text().slice(0,900));});
try {
  await page.addInitScript(seed=>{
    // An error the page itself writes comes with where it came from, once each.
    const say=console.error,said=new Set();console.error=(...a)=>{const text=a.map(q=>q?.isBufferGeometry?`geometry ${q.name} ${q.type} ${Object.entries(q.attributes).map(([k,v])=>k+v.count).join(' ')} parent ${q.userData?.name ?? ''}`:String(q?.stack ?? q)).join(' ');if (said.has(text)) return;said.add(text);say(text+(new Error().stack ?? '').split('\n').slice(2,9).join(' < ').replace(/https?:\S+\/assets\//g,''));};
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>window.send=data=>f({data})}});
    let x=seed>>>0;Math.random=()=>{x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  },Number(arg('seed',1)));
  await page.goto(session.url.replace(/index\.html$/,'')+`simulator.html?mode=monster&qa&quality=${arg('quality','balanced')}`);
  await page.waitForFunction(()=>window.monster?.setup.map,null,{timeout:60000});
  await page.evaluate(([lat,lon])=>window.monster.setup.set('start',lat,lon),at);
  await page.waitForSelector('.play:enabled,.setup .bad',{timeout:60000});
  // --from lat,lon: the start of its way is put there.
  if (arg('from','')) {await page.evaluate(([lat,lon])=>window.monster.setup.pull(lat,lon),arg('from','').split(',').map(Number));await page.waitForSelector('.play:enabled,.setup .bad',{timeout:60000});}
  await page.click('.play',{timeout:90000}).catch(async()=>{throw new Error('no way: '+await page.locator('.setup .status').textContent());});
  await page.waitForFunction(()=>['reveal','choose','setup'].includes(window.monster.state) /* reveal: before there was a setup */,null,{timeout:600000,polling:300});
  memory=await session.context.newCDPSession(page);
  tell('loaded');
  if (await page.evaluate(()=>window.monster.state)==='choose') await page.evaluate(minutes=>window.monster.start({minutes,skip:true}),Number(arg('minutes',0)));
  // --prof file: the JS of it all, sampled every half millisecond.
  const cdp=arg('prof','')?await session.context.newCDPSession(page):null;
  if (cdp) {await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});await cdp.send('Profiler.start');}
  // --watch s: a page that says nothing for that long is stopped for a moment, and where it was is told; five times at most.
  if (arg('watch','')) {
    const dog=await session.context.newCDPSession(page);let stops=0;
    await dog.send('Debugger.enable');
    dog.on('Debugger.paused',async({callFrames})=>{
      tell('stuck: '+callFrames.slice(0,14).map(f=>`${f.functionName || '?'} ${f.url.split('/').pop()}:${f.location.lineNumber+1}`).join(' < '));
      if (stops===1) for (const f of callFrames.slice(0,5)) for (const s of f.scopeChain.slice(0,2)) if (s.type==='local' || s.type==='block') {
        const {result}=await dog.send('Runtime.getProperties',{objectId:s.object.objectId,ownProperties:true}).catch(()=>({result:[]}));
        console.error('   ',f.functionName,s.type,result.map(q=>`${q.name}=${q.value?.value ?? q.value?.description?.slice(0,40)}`).join(', ').slice(0,900));
      }
      await dog.send('Debugger.resume').catch(()=>{});
    });
    const every=Number(arg('watch',20))*1000,timer=setInterval(()=>{if (Date.now()-heard>every && stops<5) {stops++;heard=Date.now()-every+6000;dog.send('Debugger.pause').catch(()=>{});}},1500);timer.unref?.();
  }
  heard=Date.now();
  const out=await page.evaluate(async({kind,most})=>{
    const m=window.monster,{fight,stage,view}=m,c=stage.camera,P=new c.position.constructor(),N=new c.position.constructor(),R=Math.random,rows=[];
    // Not drawn, but what a drawn picture lets go of is let go of all the same.
    stage.draw=()=>{stage.scene.dispatchEvent({type:'viewdrawn',target:stage.scene,camera:c,secondary:false});};
    const every={usual:7,weak:9,none:1e9}[kind],spread={usual:.03,weak:.05,none:0}[kind];
    let block={};const veiled=[];
    const sees=()=>{
      block={};
      const e=c.position;let all=0,shown=0,head=false;
      for (const q of fight.creature.volumes()) if (!q.part.startsWith('tail')) for (const k of [0,.5,1]) {
        P.set(q.ax+(q.bx-q.ax)*k,q.ay+(q.by-q.ay)*k,q.az+(q.bz-q.az)*k);all+=q.r;
        const d=P.distanceTo(e);N.copy(P).project(c);
        if (Math.abs(N.x)>1 || Math.abs(N.y)>1 || N.z>1) continue;
        const h=view.raycast(e.x,e.y,e.z,(P.x-e.x)/d,(P.y-e.y)/d,(P.z-e.z)/d,d);
        if (h && h.t<d-q.r-1.5) {const k=`b ${h.collider?.id ?? h.kind}@${Math.round(h.t/10)*10}`.slice(0,46);block[k]=(block[k] ?? 0)+1;continue;}
        shown+=q.r;if (q.part==='head') head=true;
      }
      return [shown/all,head];
    };
    // How much of it is inside what stands.
    const gap=(ring,x,z)=>{let best=1e9,on=false;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i],ux=bx-ax,uz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1)));best=Math.min(best,Math.hypot(x-ax-ux*t,z-az-uz*t));if (bz>z!==az>z && x<(ax-bx)*(z-bz)/(az-bz)+bx) on=!on;}return on?best:-1;};
    const when=[],parts={},houses={},within=()=>{
      const at=fight.giant.at,near=view.colliders(at.x,at.z,70).filter(c=>!c.gone && (c.kind ?? 'building')==='building' && c.ring?.length>2);
      let all=0,inside=0;const now={};
      for (const q of fight.creature.volumes()) for (const k of [0,.25,.5,.75,1]) {
        const x=q.ax+(q.bx-q.ax)*k,y=q.ay+(q.by-q.ay)*k,z=q.az+(q.bz-q.az)*k,w=q.r*q.r;all+=w;
        const c=near.find(c=>y>c.y0 && y<c.y1-1 && gap(c.ring,x,z)>1);
        if (c) {inside+=w;const p=q.part.replace(/\d+$/,'');parts[p]=(parts[p] ?? 0)+1;houses[c.id]=(houses[c.id] ?? 0)+1;const e=(fight.town ?? []).find(e=>e.id===c.id),how=p.replace(/[LR]$/,'')+(e?.kept?' kept':e?.fall?e.fall.ready?e.fall.go?' going':' ready':' making':fight.destruct.build.state.get(c.id)?.coming?' coming':'');now[how]=(now[how] ?? 0)+1;}
      }
      if (inside/all>.03) when.push(`${clock.toFixed(1)} ${(inside/all*100).toFixed(0)}% ${fight.round.state}/${fight.round.act?.name ?? ''} ${Object.entries(now).map(q=>q.join(' ')).join(', ')} moving ${fight.destruct.wreck.moving} jobs ${fight.destruct.jobs?.length ?? '?'}`);
      return inside/all;
    };
    // Shapes that cannot be: corners at no number or kilometres off, triangles longer than any wall, pieces that would be stretched.
    const seenShapes=new WeakMap(),strange=new Map(),odd=()=>{
      const tell=(name,text)=>{if (strange.size<40 && !strange.has(name)) {strange.set(name,text);console.info(`at ${clock.toFixed(1)} s: strange ${name}: ${text}`);}};
      const D=fight.destruct,all=[];
      D.wreck.group.parent.traverse(o=>{if (o.isMesh && o.visible && /^(patch|fallen)/.test(o.name)) all.push(o);});
      for (const o of all) {
        const g=o.geometry,p=g.attributes.position,ix=g.index,n=Math.min(g.drawRange.count,ix?ix.count:p.count),was=seenShapes.get(p);
        if (was===n) continue;seenShapes.set(p,n);
        let far=0,long=0,at='';
        for (let t=was<n?was-was%3:0;t<n-2;t+=3) {
          const v=[0,1,2].map(k=>{const i=(ix?ix.array[t+k]:t+k)*3;return [p.array[i],p.array[i+1],p.array[i+2]];});
          if (v.some(q=>q.some(x=>!(Math.abs(x)<30000)))) {far++;at||=JSON.stringify(v);continue;}
          const e=Math.max(...[0,1,2].map(k=>Math.hypot(...v[k].map((x,i)=>x-v[(k+1)%3][i]))));
          if (e>260) {long++;at||=JSON.stringify(v.map(q=>q.map(x=>+x.toFixed(1))));}
        }
        if (far || long) tell(o.name+' '+o.id,`far ${far} long ${long} of ${n/3}: ${at}`);
      }
      for (const h of D.wreck.handles) if (!h.baked && h.page && !h.told) {
        const d=h.page.data;
        for (let k=h.at;k<h.at+h.count;k++) {
          const o=k*24,r=d.subarray(o,o+24);let bad='';
          if (r.some(x=>!Number.isFinite(x))) bad='no number';
          else if (r[19]!==0) {
            if (Math.abs(Math.hypot(r[8],r[9],r[10],r[11])-1)>.4) bad='not a turn';
            if (r[7]>40 || Math.abs(r[5])>3000 || Math.hypot(r[4]-r[0],r[6]-r[2])>600) bad='far flight';
          }
          if (bad) {h.told=true;tell('piece '+h.at,`${bad} ${k-h.at} of ${h.count} owner ${h.owner}: ${[...r].map(x=>+x.toPrecision(5)).join(' ')}`);break;}
        }
        const s=h.box.max.clone().sub(h.box.min);if (!(Math.max(s.x,s.y,s.z)<900)) tell('box '+h.at,JSON.stringify(h.box)+' owner '+h.owner);
      }
      for (const [k,q] of [['chest',fight.creature.group ?? fight.creature.root]]) if (q) {const e=q.matrixWorld.elements,s=Math.hypot(e[0],e[1],e[2]);if (!(s>.01 && s<100)) tell(k,'scale '+s);}
    };
    const deep=[];
    let next=2.5,clock=0,sample=0,probe=0;
    const from=performance.now();
    let told=0,looked=0;
    while (fight.state!=='over' && clock<most && performance.now()-from<260000) {
      for (let n=0;n<12;n++) {
        fight.update(1/30);clock+=1/30;
        if (fight.state!=='play') continue;
        const r=fight.round;
        if ((next-=1/30)<=0) {
          next=every*(.8+.4*R());c.updateMatrixWorld();
          const id=m.opened.id,w=id && R()<.6?id==='rock'?fight.hurled.spot:fight.creature.weak().find(q=>q.id===id):null,v=fight.creature.volumes().find(q=>q.part==='chest'),q=w ?? {x:(v.ax+v.bx)/2,y:(v.ay+v.by)/2,z:(v.az+v.bz)/2};
          N.set(q.x,q.y,q.z).project(c);
          fight.launch({x:(N.x+1)/2+(R()-.5)*spread*2,y:(N.y+1)/2+(R()-.5)*spread*2,speed:9+7*R(),contactX:null,height:null});
        }
        if ((probe-=1/30)<=0) {probe=.25;deep.push([+clock.toFixed(1),within()]);}
        if ((sample-=1/30)<=0 && r.state==='walk') {sample=.25;const [body,head]=sees();if (body<.35 && veiled.length<60) {const o=Object.entries(block).sort((a,b)=>b[1]-a[1])[0];veiled.push(`at ${clock.toFixed(1)} ${body.toFixed(2)} ${r.act?.name ?? 'walk'}/${r.act?.stage ?? ''} stand ${fight.stand.at?.join?.(',') ?? fight.stand.stands.indexOf(fight.stand.at)}${fight.stand.riding?' riding':''} eye ${[c.position.x,c.position.y-(view.groundAt(c.position.x,c.position.z)?.y ?? 0),c.position.z].map(v=>Math.round(v))} it ${Math.round(fight.giant.at.x)},${Math.round(fight.giant.at.z)} by ${o?.join(' x') ?? 'out of the picture'}`);}rows.push([+r.clock.toFixed(2),+body.toFixed(3),head?1:0,fight.stand.riding?1:0,r.act?.name ?? '']);}
      }
      if (clock>=looked) {looked+=2;odd();}
      if (clock>=told) {
        told+=10;const big={};
        D_:{const all=o=>{for (const c of o.children) {const g=c.geometry;if (g && !big[g.uuid]) {let n=0;for (const a of [g.index,...Object.values(g.attributes)]) n+=a?.array?.byteLength ?? 0;big[g.uuid]=[/^(patch|fallen|toppling)/.exec(c.name)?.[1] ?? 'rest',n];}all(c);}};all(stage.scene);}
        const sum={};for (const [k,n] of Object.values(big)) sum[k]=(sum[k] ?? 0)+n/1e6;
        console.info(`at ${clock.toFixed(0)} s of play, ${((performance.now()-from)/1000).toFixed(0)} s taken, ${fight.state} ${fight.round.state}, ${Object.entries(sum).map(([k,n])=>k+' '+n.toFixed(0)).join(' ')} MB`);
      }
      await new Promise(r=>setTimeout(r));
    }
    let run=0,longest=0;for (const [,b] of rows) {run=b<.35?run+.25:0;longest=Math.max(longest,run);}
    const share=f=>+(rows.filter(f).length/Math.max(1,rows.length)).toFixed(3),sorted=rows.map(r=>r[1]).sort((a,b)=>a-b);
    let on=0,long=0;for (const [,v] of deep) {on=v>.03?on+.25:0;long=Math.max(long,on);}
    const worst=[...deep].sort((a,b)=>b[1]-a[1]),town=fight.town ?? [];
    return {wait:+(fight.wrecking?.wait ?? 0).toFixed(2),in:{mean:+(deep.reduce((s,d)=>s+d[1],0)/Math.max(1,deep.length)).toFixed(4),deep:+(worst[0]?.[1] ?? 0).toFixed(3),at:worst.slice(0,4).map(d=>d[0]),share:+(deep.filter(d=>d[1]>.03).length/Math.max(1,deep.length)).toFixed(3),long,parts,houses:Object.entries(houses).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,n])=>{const e=town.find(e=>String(e.id)===id);return [id,n,e?Math.round(e.height)+' high '+Math.round(e.area)+(e.kept?' kept':''):'?'];})},down:town.filter(e=>e.c.gone).length,when:when.slice(0,40),veiled,slow:(fight.destruct?.slow ?? []).slice(-6),way:Math.round(m.way.length),from:m.route?.from,stands:fight.stand.stands.length,seconds:+(rows.length/4).toFixed(0),mean:+(sorted.reduce((s,v)=>s+v,0)/Math.max(1,sorted.length)).toFixed(3),p10:sorted[sorted.length*.1|0],
      hidden:share(r=>r[1]<.35),half:share(r=>r[1]<.6),noHead:share(r=>!r[2]),longest,cuts:fight.stand.cuts,acts:[...new Set(rows.map(r=>r[4]).filter(Boolean))],end:fight.round.state,result:fight.round.result,hp:Math.round(fight.round.hp),took:Math.round((performance.now()-from)/1000)};
  },{kind:arg('player','usual'),most:Number(arg('seconds',420))});
  if (cdp) {const {profile}=await cdp.send('Profiler.stop'),{writeFile}=await import('node:fs/promises');await writeFile(arg('prof'),JSON.stringify(profile));}
  console.log(JSON.stringify({name,...out}));
} catch (error) {console.error(name,error.message);process.exitCode=1;}
finally {
  for (const e of new Set(errors)) console.log(name,'error',e);
  if (errors.length && flag('strict')) process.exitCode=1;
  await page.close().catch(()=>{});await session.close();
}
