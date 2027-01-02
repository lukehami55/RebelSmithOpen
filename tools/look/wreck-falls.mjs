// The same throw at an ordinary house and at a tower in Grow & Wreck, on any build: a film from the side, what hangs in the air by itself,
// or (--time) how long the frames take while they come down.
//   node tools/look/wreck-falls.mjs --dist DIR --nobuild --out DIR [--at lat,lon] [--time] [--only house,tower] [--quality balanced]
import {mkdir,writeFile} from 'node:fs/promises';
import {arg,flag,launch} from './lib.mjs';

const out=arg('out','work/falls'),at=arg('at','41.9110,-87.6330'),timed=flag('time'),only=arg('only','house,tower').split(','),TIMES=[-.1,.5,1,2,3,4.5,6.5,9];
await mkdir(out,{recursive:true});
const session=await launch({width:1280,height:720}),page=await session.context.newPage(),report={};
page.on('pageerror',e=>{console.log('ERROR',e.message);process.exitCode=1;});
await page.addInitScript(()=>{
  const listeners=[];
  window.launcher={send(data) {for (const f of listeners) f({data});}};
  window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>{if (type==='message') listeners.push(f);}}});
  // The same dice on every build.
  let a=77;Math.random=()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  // Frames by hand, a thirtieth of a second each, once window.pump is set.
  const next=window.requestAnimationFrame.bind(window);let list=[],clock=0;
  window.requestAnimationFrame=f=>{if (!window.pump) return next(now=>{clock=now;f(now);});list.push(f);return 0;};
  window.step=()=>{const todo=list;list=[];clock+=1000/30;for (const f of todo) f(clock);};
});
try {
  await page.goto(`${session.url.replace(/index\.html$/,'')}simulator.html?mode=destruction&quality=${arg('quality','balanced')}&qa=1&at=${at}`,{waitUntil:'domcontentloaded',timeout:180000});
  await page.waitForFunction(()=>window.sandbox?.state==='ready' && !window.sandbox.camera.blending,null,{timeout:600000,polling:200});
  await page.waitForTimeout(6000);
  for (const what of only) {
    const spot=await page.evaluate(what=>{
      const S=window.sandbox,{stage,field,arena,limitOf}=S,s=S.play.state,near=field.things(s.x,s.z,230).filter(e=>e.type==='building' && !e.b.gone && (what==='tower'?e.b.height>45 && e.b.area<2600:e.b.height>5 && e.b.height<12 && e.b.area>70 && e.b.area<320));
      near.sort((p,q)=>Math.hypot(p.x-s.x,p.z-s.z)-Math.hypot(q.x-s.x,q.z-s.z));
      const e=near[0];
      if (!e) return null;
      const b=e.b,width=e.need/limitOf(1)*1.2,tall=b.height;
      // Thrown from the side with the most room in front of it, and seen from across that way, where nothing stands between.
      const clear=(ax,ay,az,bx,by,bz)=>{const l=Math.hypot(bx-ax,by-ay,bz-az),h=arena.view.raycast(ax,ay,az,(bx-ax)/l,(by-ay)/l,(bz-az)/l,l);return h?h.t/l:1;},g=(x,z)=>arena.view.groundAt(x,z)?.y ?? b.base,run=e.reach+width*.55+7;
      let from=null,eye=null;
      for (let k=0;k<16;k++) {const a=k*Math.PI/8,x=b.x-Math.sin(a)*run,z=b.z-Math.cos(a)*run,score=clear(x,g(x,z)+Math.max(2,width*.6),z,b.x,b.base+Math.min(tall*.5,width+2),b.z);if (!from || score>from.score+.01) from={score,a,x,z};}
      for (const side of [1,-1]) for (const off of [1.2,1.55,.9,1.9]) for (const up of [.55,.9,1.3]) {
        const a=from.a+side*off,far=tall*1.25+e.reach*1.6+14,x=b.x+Math.sin(a)*far,z=b.z+Math.cos(a)*far,y=Math.max(g(x,z)+3,b.base+tall*up+4);
        const score=clear(x,y,z,b.x,b.base+tall*.8,b.z)+clear(x,y,z,b.x,b.base+tall*.25+2,b.z)*1.5-up*.1;
        if (!eye || score>eye.score+.01) eye={score,x,y,z};
      }
      window.target=e;window.eye=eye;
      S.resize(width);const p=S.standing(from.x,from.z,0);S.play.place(p.x,p.y,p.z);S.discView.set(width);S.yaw=Math.atan2(b.x-p.x,b.z-p.z);
      return {height:+tall.toFixed(1),area:Math.round(b.area),material:b.material,width:+width.toFixed(1),from:Math.round(Math.hypot(p.x-b.x,p.z-b.z)),eye:+eye.score.toFixed(2)};
    },what);
    if (!spot) {console.log(what,'none here');process.exitCode=1;continue;}
    console.log(what,JSON.stringify(spot));
    await page.waitForTimeout(5000);
    // Low and flat: the height it leaves the hand at grows with it, and an ordinary throw of a disc as wide as a house goes over the house.
    const throwIt=()=>page.evaluate(()=>(window.thrown=window.sandbox.throws,window.launcher.send({type:'shot',x:.5,y:.2,speed:16,motion:[0,-.3,16],depth:3.35,height:.1,contactX:0})));
    if (timed) {
      await page.evaluate(()=>{const S=window.sandbox;window.log=[];let was=0;window.logging=true;const f=now=>{if (was) window.log.push([+(now-was).toFixed(1),window.target.b.gone?1:0,S.destruct.wreck.clock]);was=now;if (window.logging) requestAnimationFrame(f);};requestAnimationFrame(f);});
      await page.waitForTimeout(1500);await throwIt();
      // Short of it: the next one from where that one lies, as a player does.
      for (let n=0;n<4;n++) {
        const how=await page.waitForFunction(()=>window.target.b.gone?'down':window.sandbox.state==='ready' && window.sandbox.throws>window.thrown?'again':null,null,{timeout:25000,polling:50}).then(h=>h.jsonValue()).catch(()=>'none');
        if (how!=='again') break;
        await throwIt();
      }
      await page.waitForTimeout(12000);
      const log=await page.evaluate(()=>{window.logging=false;return window.log;}),q=(l,k)=>l.sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*k))],fell=log.filter(r=>r[1]).map(r=>r[0]),stood=log.filter(r=>!r[1]).map(r=>r[0]);
      report[what]={...spot,broke:fell.length>0,before:[q(stood,.5),q(stood,.95),q(stood,1)],falling:[q(fell,.5),q(fell,.95),q(fell,.99),q(fell,1)],over25:fell.filter(v=>v>25).length,over50:fell.filter(v=>v>50).length,frames:fell.length};
      console.log(what,'ms',JSON.stringify(report[what]));
    } else {
      await page.evaluate(()=>{
        window.pump=true;
        const S=window.sandbox,{stage}=S,c=stage.camera,draw=window.truly ??=stage.draw.bind(stage);
        stage.draw=dt=>{if (!window.drawn) return;const p=c.position.clone(),q=c.quaternion.clone(),f=c.fov,{x,y,z}=window.eye,b=window.target.b;c.position.set(x,y,z);c.fov=58;c.updateProjectionMatrix();c.lookAt(b.x,b.base+b.height*.42,b.z);c.updateMatrixWorld();draw(dt);c.position.copy(p);c.quaternion.copy(q);c.fov=f;c.updateProjectionMatrix();c.updateMatrixWorld();};
        // Where each piece is, as MOVE in wreck.js has it, and what holds it: those in the air with next to nothing under or beside them.
        window.lone=()=>{
          const W=S.destruct.wreck,now=W.clock,b=window.target.b,list=[];
          for (const h of W.handles) if (!h.baked && h.page) {
            const D=h.page.data,at=(i,k)=>D.subarray((i*6+k)*4,(i*6+k)*4+4);
            for (let n=0;n<h.count;n++) {
              const i=h.at+n,a=at(i,0),e=at(i,1),s=at(i,3),f=at(i,4);
              if (e[3]===0 && f[0]<0 && !e[0]) continue;
              let x=a[0],y=a[1],z=a[2];const t=now-a[3];
              if (f[0]>=0) {const j=Math.round(f[0]),p=at(j,0),A=at(j,1),g=at(j,2),w=at(j,3),T=Math.min(now,a[3])-p[3];
                if (T>0) {const m=Math.min(T,w[1]),th=g[3]*(Math.cosh(A[3]*m)-1)+w[0]/A[3]*Math.sinh(A[3]*m)+(T-m)*(g[3]*A[3]*Math.sinh(A[3]*m)+w[0]*Math.cosh(A[3]*m)),dx=a[0]-p[0],dy=a[1]-p[1],dz=a[2]-p[2],co=Math.cos(th),si=Math.sin(th),d=(A[0]*dx+A[1]*dy+A[2]*dz)*(1-co);
                  x=p[0]+dx*co+(A[1]*dz-A[2]*dy)*si+A[0]*d+g[0]*T*T/2;y=p[1]+dy*co+(A[2]*dx-A[0]*dz)*si+A[1]*d+g[1]*T*T/2;z=p[2]+dz*co+(A[0]*dy-A[1]*dx)*si+A[2]*d+g[2]*T*T/2;}}
              if (t>0) {const T=Math.max(e[3],.01),u=Math.min(t,T)/T,F=u*T;if (u>=1) continue;x+=(e[0]-x)*u;z+=(e[2]-z)*u;y=y+s[3]*F-4.905*F*F;}
              if (Math.hypot(x-b.x,z-b.z)<b.height+60) list.push([x,y-b.base,z]);
            }
          }
          const air=list.filter(p=>p[1]>Math.max(4,b.height*.1)),alone=air.filter(p=>air.filter(q=>q!==p && Math.hypot(q[0]-p[0],q[2]-p[2])<14 && q[1]<p[1]-3 && q[1]>p[1]-22).length<2);
          return {air:air.length,alone:alone.length,highest:air.length?Math.round(air.reduce((m,p)=>Math.max(m,p[1]),0)):0};
        };
      });
      const run=drawn=>page.evaluate(async drawn=>{window.drawn=drawn;window.step();window.drawn=false;await new Promise(r=>setTimeout(r,1));return [window.target.b.gone,window.sandbox.destruct.wreck.clock];},drawn);
      const shoot=async t=>{await run(true);await page.screenshot({path:`${out}/${what}-${String(TIMES.indexOf(t)).padStart(2,'0')}.jpg`,quality:90});};
      await run(false);await shoot(TIMES[0]);await throwIt();
      let gone=null,n=0,k=1,tries=1;const rows=[];
      const where=()=>page.evaluate(()=>{const S=window.sandbox,s=S.play.state,b=window.target.b;return `${S.state} ${S.throws} thrown, ${Math.round(Math.hypot(s.x-b.x,s.z-b.z))} m from it, ${Math.round(s.y-b.base)} m up`;});
      while (n++<4000 && k<TIMES.length) {
        if (gone===null && n%150===1) console.log('    ',await where());
        const [down,clock]=await run(false);
        if (down && gone===null) gone=clock;
        // Short of it: the next one from where that one lies, as a player does.
        if (gone===null && tries<5 && n%30===0 && await page.evaluate(()=>window.sandbox.state==='ready' && window.sandbox.throws>window.thrown)) {tries++;await throwIt();}
        if (gone!==null && clock-gone>=TIMES[k]) {const l=await page.evaluate(()=>window.lone());rows.push([TIMES[k],l]);console.log(what,TIMES[k]+' s',JSON.stringify(l));await shoot(TIMES[k++]);}
      }
      report[what]={...spot,broke:gone!==null,rows};
      if (gone===null) {console.log('FAIL',what,'was not struck');process.exitCode=1;}
      await page.evaluate(()=>{window.pump=false;window.sandbox.stage.draw=window.truly;window.step();});
    }
    await page.waitForFunction(()=>window.sandbox.state==='ready' && !window.sandbox.camera.blending,null,{timeout:120000,polling:100}).catch(()=>{});
  }
} catch (error) {console.log('FAILED',String(error.stack).slice(0,500));process.exitCode=1;}
finally {await writeFile(`${out}/${timed?'time':'film'}.json`,JSON.stringify(report,null,1));await page.close().catch(()=>{});await session.close();}
process.exit(process.exitCode ?? 0);
