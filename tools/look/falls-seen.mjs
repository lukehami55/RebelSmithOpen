// How well the end of the monster is seen: it is beaten at one place of its road after the other, falls each of its ways, lies there, and is watched
// again, as a player sees it and in the time that takes. What monster-view.mjs does not look at.
// node tools/look/falls-seen.mjs --at 40.7549,-73.9840 [--name x] [--monster talon] [--count 8] [--lane 0] (the way the first one goes) [--from .15 --to .9] (shares of its road) [--dist dir --nobuild] [--out dir] (pictures, one every --every 700 ms)
// Every tenth of a second: the share of its body that is in the picture with nothing before it. fall: until it strikes; down: until the card; way: from there to where it is seen again; again: Watch the fall.
// wall: the largest share of the picture that was ever a wall or a roof within 30 m; bare: of what was given back in the picture, if it could be seen.
// hidden: seconds with less than a quarter of it; long: the most of those on end. horns: how high the top of them stood in the picture (1: its edge);
// cut: seconds over .64, where the upper edge of the door stands as the helicopter leans.
import {mkdir} from 'node:fs/promises';
import {arg,flag,launch} from './lib.mjs';

const at=arg('at','40.7549,-73.9840').split(',').map(Number),name=arg('name',at.join(',')),count=Number(arg('count',8)),out=arg('out',''),every=Number(arg('every',700));
if (out) await mkdir(out,{recursive:true});
const session=await launch({width:960,height:540}),page=await session.context.newPage(),errors=[],rows=[];
page.on('pageerror',e=>errors.push(String(e.stack).slice(0,600)));
page.on('crash',()=>{console.log(name,'the page has crashed');process.exit(1);});
const state=()=>page.evaluate(()=>window.monster.state),until=(f,a,ms=60000)=>page.waitForFunction(f,a,{timeout:ms,polling:50});
let shots=0,shotAt=0;
const shoot=async label=>{if (!out || Date.now()-shotAt<every) return;shotAt=Date.now();await page.screenshot({path:`${out}/${String(shots++).padStart(3,'0')}-${label}.jpg`,quality:80});};
try {
  if (arg('monster','')) await page.addInitScript(id=>localStorage.setItem('rebelsmith.monster',JSON.stringify({monster:id})),arg('monster',''));
  await page.addInitScript(seed=>{
    window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>window.send=data=>f({data})}});
    let x=seed>>>0;Math.random=()=>{x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  },Number(arg('seed',1)));
  await page.goto(session.url.replace(/index\.html$/,'')+`simulator.html?mode=monster&qa&quality=${arg('quality','balanced')}`);
  await until(()=>window.monster?.setup.map,null,400000);
  await page.evaluate(([lat,lon])=>window.monster.setup.set('start',lat,lon),at);
  await page.waitForSelector('.play:enabled,.setup .bad',{timeout:400000});
  await page.click('.play',{timeout:400000});
  await until(()=>['choose','setup'].includes(window.monster.state),null,900000);
  await page.evaluate(()=>window.monster.start({minutes:0,skip:true}));
  await page.evaluate(()=>{
    const P=window.monster.stage.camera.position.clone();
    window.sees=()=>{
      const m=window.monster,c=m.stage.camera,e=c.position;let all=0,shown=0;const block={};
      for (const q of m.fight.creature.volumes()) if (!q.part.startsWith('tail')) for (const k of [0,.5,1]) {
        P.set(q.ax+(q.bx-q.ax)*k,q.ay+(q.by-q.ay)*k,q.az+(q.bz-q.az)*k);all+=q.r;
        const d=P.distanceTo(e),x=(P.x-e.x)/d,y=(P.y-e.y)/d,z=(P.z-e.z)/d;P.project(c);
        if (Math.abs(P.x)>1 || Math.abs(P.y)>1 || P.z>1) {block.out=(block.out ?? 0)+1;continue;}
        const h=m.view.raycast(e.x,e.y,e.z,x,y,z,d);
        if (h && h.t<d-q.r-1.5) {const c=h.collider,k=`${String(c?.id ?? h.kind).slice(0,10)}@${Math.round(h.t/10)*10}`;block[k]=(block[k] ?? 0)+1;
          window.what[k]??={type:c?.type,kind:c?.kind,gone:Boolean(c?.gone),part:c?.part,y:[c?.y0,c?.y1].map(Math.round),wide:c?.ring?Math.round(Math.max(...c.ring.flatMap(a=>c.ring.map(b=>Math.hypot(a[0]-b[0],a[1]-b[1]))))):c?.r,inside:Boolean(c?.ring && c.ring.reduce((n,[bx,bz],i)=>{const [ax,az]=c.ring.at(i-1);return bz>e.z!==az>e.z && e.x<(ax-bx)*(e.z-bz)/(az-bz)+bx?!n:n;},false)),eye:e.toArray().map(Math.round),at:[q.ax,q.ay,q.az].map(Math.round),...(()=>{let b=null;try {b=c && m.fight.destruct.build.buildingOf(c);} catch {} return b?{built:Object.fromEntries(Object.entries(b).filter(([,v])=>['boolean','number','string'].includes(typeof v)).slice(0,14).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(1):v]))}:{};})()};} else shown+=q.r*(m.state==='seeking' || m.state==='replay'?m.fight.effects.particles.through(c,q.ax+(q.bx-q.ax)*k,q.ay+(q.by-q.ay)*k,q.az+(q.bz-q.az)*k,q.r):1);
      }
      return [shown/all,Object.entries(block).sort((a,b)=>b[1]-a[1])[0]?.join(' x') ?? ''];
    };
    /** How high the top of its horns stands in the picture: 0 the middle, 1 the edge. */
    window.horns=()=>{const m=window.monster,h=m.fight.creature.volumes().find(v=>v.part==='head');if (!h) return -1;P.set((h.ax+h.bx)/2,Math.max(h.ay,h.by)+h.r+3.5,(h.az+h.bz)/2).project(m.stage.camera);return P.z<1?P.y:-1;};
    window.near=()=>{
      const m=window.monster,c=m.stage.camera,e=c.position;let n=0;
      for (const x of [-.8,-.4,0,.4,.8]) for (const y of [-.5,0,.5]) {P.set(x,y,.5).unproject(c).sub(e).normalize();const h=m.view.raycast(e.x,e.y,e.z,P.x,P.y,P.z,30);if (h && h.collider || leafy(m,e,P)) n++;}
      return n/15;
    };
    /** Is there a tree within 30 m along that line? (canopy.js) */
    function leafy(m,e,d) {
      const near=[];m.view.solids.crowns(e.x,e.z,44,near);
      return near.some(t=>{const g=t.gy ?? m.view.groundAt(t.x,t.z)?.y ?? 0,x=(e.x-t.x)/t.r,y=(e.y-g-t.h*.62)/(t.h*.4),z=(e.z-t.z)/t.r,u=d.x/t.r,v=d.y/(t.h*.4),w=d.z/t.r,k=Math.max(0,Math.min(30,-(x*u+y*v+z*w)/(u*u+v*v+w*w)));return (x+u*k)**2+(y+v*k)**2+(z+w*k)**2<1;});
    }
    window.what={};window.floor={}; // floor: tenths of a second it looks so steeply down that the picture is of the cabin's floor
    /** Throws at its middle. */
    window.strike=()=>{
      const m=window.monster,c=m.stage.camera,v=m.fight.creature.volumes().find(q=>q.part==='chest');c.updateMatrixWorld();P.set((v.ax+v.bx)/2,(v.ay+v.by)/2,(v.az+v.bz)/2).project(c);
      window.send({type:'shot',x:(P.x+1)/2,y:(P.y+1)/2,speed:16});
    };
    window.log=[];setInterval(()=>{
      const m=window.monster,f=m.fight,part=m.state==='replay'?'again':m.state==='seeking'?'way':/^(playing|ending)$/.test(m.state) && f.state==='fall'?f.giant.landing?'down':'fall':null;
      if (part) {window.floor[part]=(window.floor[part] ?? 0)+(f.stand.pitch<-.8?1:0);let q;try {q=window.sees();} catch (e) {q=[0,'the tool failed: '+e.message.slice(0,60)];} window.log.push([part,...q,window.near(),window.horns()]);}
    },100);
  });
  const length=await page.evaluate(()=>window.monster.way.length),a=Number(arg('from',.15)),b=Number(arg('to',.9));
  for (let n=0;n<count;n++) {
    await until(()=>window.monster.state==='playing');
    const s=length*(a+(b-a)*(count>1?n/(count-1):0));
    await page.evaluate(s=>{const r=window.monster.fight.round;Object.assign(r,{s,hp:.5,temper:2});window.log.length=0;},s);
    // To its place there, and the helicopter after it, as it would be in a round.
    await page.waitForTimeout(5000);
    await page.waitForFunction(()=>{const m=window.monster,e=m.stage.camera.position,g=m.fight.giant.at;p=m.way.at(m.fight.round.s);return !m.fight.stand.riding && Math.hypot(e.x-g.x,e.z-g.z)<200 && Math.hypot(p.x-g.x,p.z-g.z)<110;},null,{timeout:100000,polling:200}).catch(()=>console.log(name,"the helicopter did not come after it"));
    for (let k=0;k<40 && await page.evaluate(()=>window.monster.fight.round.state)==='walk';k++) {await page.evaluate(()=>{window.monster.fight.round.hp=Math.min(.5,window.monster.fight.round.hp);window.strike();});await page.waitForTimeout(1100);}
    const reel=await page.evaluate(()=>{const f=window.monster.fight;return f.round.state==='reel' && f.lanes.map(l=>({yaw:+l.yaw.toFixed(2),seen:+(l.seen ?? -1).toFixed(2),took:Math.round(f.lanes.took ?? 0),n:l.under,cost:Math.round(l.cost),high:Math.round(Math.max(0,...l.struck.map(e=>e.height))),good:l.good}));});
    if (!reel) {console.log(name,'at',Math.round(s),'it was not beaten');break;}
    // Each way in turn, not before the player could have waited for one.
    const lane=(n+Number(arg('lane',0)))%reel.length;let films=null;
    await page.waitForTimeout(4200);
    for (let k=0;k<200 && await page.evaluate(()=>window.monster.fight.round.state)==='reel';k++) {
      await shoot(`${n}-reel`);
      if (await page.evaluate(lane=>window.monster.fight.round.lane===lane,lane)) {films=await page.evaluate(()=>window.monster.fight.films.map(f=>f.best?{score:+f.best.score.toFixed(2),now:f.now===undefined?null:+f.now.toFixed(2),tried:f.tried,seen:f.lane.seen===undefined?null:+f.lane.seen.toFixed(2)}:null));await page.evaluate(()=>window.strike());await page.waitForTimeout(900);} else await page.waitForTimeout(120);
    }
    const fell=await page.evaluate(()=>window.monster.fight.lanes.findIndex(l=>l===window.monster.fight.lanes[window.monster.fight.round.lane]));
    for (let t=Date.now();await state()!=='finished' && Date.now()-t<60000;) {await shoot(`${n}-${await page.evaluate(()=>window.monster.fight.giant.landing?'down':'fall')}`);await page.waitForTimeout(80);}
    const rescue=await page.evaluate(()=>{const r=window.monster.fight.rescue;return {settle:r?.settle,flew:r?.flew,under:r?.under.map(e=>`${e.h}${e.gone?'':' stands'}`)};});
    await page.waitForTimeout(1500);
    await page.getByRole('button',{name:'Watch the fall'}).click();
    for (let t=Date.now();await state()!=='replay' && Date.now()-t<60000;) {await shoot(`${n}-way`);await page.waitForTimeout(60);}
    for (let t=Date.now();await state()==='replay' && Date.now()-t<40000;) {await shoot(`${n}-again`);await page.waitForTimeout(80);}
    const log=await page.evaluate(()=>window.log.splice(0)),floor=await page.evaluate(()=>{const f=window.floor;window.floor={};return f;}),row={at:Math.round(s),lane:fell,ways:reel,films,...rescue,bare:await page.evaluate(()=>window.monster.fight.rescue?.bare),veil:await page.evaluate(()=>window.monster.fight.rescue?.veil),film:await page.evaluate(()=>window.monster.fight.rescue?.film)};
    for (const part of ['fall','down','way','again']) {
      const list=log.filter(q=>q[0]===part);let on=0,long=0;const by={};
      for (const [,v,what] of list) {on=v<.25?on+1:0;long=Math.max(long,on);if (v<.25) by[what]=(by[what] ?? 0)+1;}
      row[part]={s:+(list.length/10).toFixed(1),wall:+Math.max(0,...list.map(q=>q[3] ?? 0)).toFixed(2),floor:(floor[part] ?? 0)/10,mean:+(list.reduce((t,q)=>t+q[1],0)/Math.max(1,list.length)).toFixed(2),hidden:+(list.filter(q=>q[1]<.25).length/10).toFixed(1),long:+(long/10).toFixed(1),horns:+Math.max(-1,...list.map(q=>q[4] ?? -1)).toFixed(2),cut:+(list.filter(q=>q[4]>.64).length/10).toFixed(1),by:Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,2).map(q=>q.join(' '))};
      // --why: what that is, where it stands and where it is looked from.
      if (flag('why')) for (const q of row[part].by) {const k=q.split(' ')[0],w=await page.evaluate(k=>window.what[k],k);if (w) console.log(' ',part,k,JSON.stringify(w));}
    }
    rows.push(row);console.log(JSON.stringify(row));
    if (n<count-1) await page.getByRole('button',{name:'Try again'}).last().click();
  }
  const sum=(part,key)=>+rows.reduce((t,r)=>t+r[part][key],0).toFixed(1);
  console.log(name,rows.length,'falls;',['fall','down','way','again'].map(p=>`${p}: wall ${Math.max(...rows.map(r=>r[p].wall))} hidden ${sum(p,'hidden')} of ${sum(p,'s')} s, steep ${sum(p,'floor')}, longest ${Math.max(...rows.map(r=>r[p].long))}, horns up to ${Math.max(...rows.map(r=>r[p].horns))}, cut ${sum(p,'cut')}`).join('; '));
  if (rows.length<count) process.exitCode=1;
} catch (error) {console.log(name,'failed',error.message.slice(0,500));process.exitCode=1;}
finally {
  for (const e of new Set(errors)) console.log(name,'error',e);
  if (errors.length && flag('strict')) process.exitCode=1;
  await page.close().catch(()=>{});await session.close();
}
