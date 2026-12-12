// Replay the same two-minute loop on each adapter. First visit uses a fresh
// browser profile, second reuses its origin. The HTTP survey cache is shared.
// node tools/look/route-replay.mjs --gpu radeon --dist work/dist --nobuild --out work/radeon
import {mkdir,writeFile} from 'node:fs/promises';
import {cacheAlso} from './cache-also.mjs';
import {arg,launch} from './lib.mjs';

const out=arg('out','work/route'),at=arg('at','44.976,-93.268'),duration=Number(arg('seconds','120'));
await mkdir(out,{recursive:true});
const session=await launch({width:1280,height:800}),page=await session.context.newPage();
await cacheAlso(session.context,arg('also',''));
const errors=[],report={at,duration,requested:arg('gpu','nvidia'),errors,visits:[]};
page.on('pageerror',e=>errors.push(String(e)));
page.on('console',m=>{if(m.type()==='error' && /shader|WebGL|ReferenceError|TypeError/i.test(m.text()))errors.push(m.text().slice(0,800));});
const save=()=>writeFile(out+'/route.json',JSON.stringify(report,null,2));
try {
  for (const visit of ['first','return']) {
    const start=Date.now(),hits=session.held?.hits,misses=session.held?.misses;
    await page.goto(session.url+'?at='+at+'&qa=1&quality=balanced&hour=14',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.rebel?.state==='play',null,{timeout:240000,polling:100});
    const entry=await page.evaluate(()=>{
      const r=window.rebel,gl=r.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
      return {gpu:ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),mode:r.game.rig.driveView,
        stream:r.stats().stream,position:[r.game.vehicle.state.x,r.game.vehicle.state.z],prepared:r.prepared()};
    });
    Object.assign(entry,{visit,ms:Date.now()-start,hits:session.held?.hits-hits,misses:session.held?.misses-misses});
    report.visits.push(entry);await save();
    console.log(visit,entry.gpu,entry.ms,entry.stream.atControl);
    await page.screenshot({path:out+'/'+visit+'.jpg'});
  }
  // Keep startup shader work out of the route sample. Use a second scale at
  // the end of the route to distinguish resolution pressure from scene cost.
  report.loop=await page.evaluate(async seconds=>{
    const r=window.rebel,frames=[],bins=[],frame=()=>new Promise(f=>requestAnimationFrame(f));
    r.begin();r.shell.arrival.cut();
    const {x,z}=r.home,y=(r.world.groundAt(x,z)?.y ?? 0)+185;
    function move(t) {
      const a=2*Math.PI*t;
      Object.assign(r.free,{x:x+375*Math.sin(a),y,z:z+245*(1-Math.cos(a)),yaw:-Math.PI/2-a,pitch:-.53});
    }
    move(0);await frame();
    let prev=await frame(),start=prev,programs=r.renderer.info.programs.length;
    while(prev-start<seconds*1000) {
      const now=await frame(),s=(now-start)/1000,dt=now-prev;
      const bin=bins[Math.floor(s/5)]??={frames:0,ms:0,over50:0,triangles:0,calls:0,newPrograms:0};
      const p=r.renderer.info.programs.length;
      bin.frames++;bin.ms+=dt;bin.over50+=Number(dt>50);bin.triangles+=r.renderer.info.render.triangles;
      bin.calls+=r.renderer.info.render.calls;bin.newPrograms+=Math.max(0,p-programs);
      programs=p;frames.push(dt);prev=now;move(Math.min(1,s/seconds));
    }
    frames.sort((a,b)=>a-b);
    return {frames:frames.length,fps:frames.length*1000/(prev-start),p95:frames[Math.ceil(.95*frames.length)-1],
      p99:frames[Math.ceil(.99*frames.length)-1],over50:frames.filter(x=>x>50).length,bins,
      stream:r.stats().stream,prepared:r.prepared()};
  },duration);
  await page.screenshot({path:out+'/loop.jpg'});
  report.resolution=await page.evaluate(async()=>{
    const r=window.rebel,renderer=r.renderer,ratio=renderer.getPixelRatio(),samples=[];
    const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    try {
      for (const scale of [1,.65,1]) {
        renderer.setPixelRatio(ratio*scale);
        for(let i=0;i<15;i++) await next();
        const start=await next();
        let now=start,n=0,triangles=0,calls=0;
        while(now-start<2500) {
          now=await next();n++;
          triangles+=renderer.info.render.triangles;
          calls+=renderer.info.render.calls;
        }
        samples.push({scale,width:renderer.domElement.width,height:renderer.domElement.height,
          fps:n*1000/(now-start),triangles:triangles/n,calls:calls/n});
      }
    } finally {renderer.setPixelRatio(ratio);}
    return samples;
  });
  await page.evaluate(()=>{
    const r=window.rebel,v=r.game.vehicle,{x,z}=v.state,a=v.heading(),h=r.home;
    r.setHour(22);
    r.go(x-h.x-5*Math.cos(a)-3*Math.sin(a),z-h.z+5*Math.sin(a)-3*Math.cos(a),1.7,
      Math.atan2(5*Math.cos(a)+3*Math.sin(a),5*Math.sin(a)-3*Math.cos(a))*180/Math.PI,-10);
  });
  await page.waitForTimeout(2000);
  await page.screenshot({path:out+'/lamps.jpg'});
  console.log(report.loop.fps,report.loop.p95,errors.length);
  if (errors.length) process.exitCode=1;
} finally {await save();await session.close();}
