// node shoot.mjs --only A05,.. --set main|views|walk --out DIR : the game's pictures at the photographs' poses, with depth and kinds.
import {turn,serve,cache,browser,arg} from './common.mjs';
import {writeFileSync,readFileSync,mkdirSync,existsSync} from 'node:fs';import {gzipSync} from 'node:zlib';import os from 'node:os';
const POSE=JSON.parse(readFileSync('../ref/pose.json')),sets=arg('set','main').split(','),outs=arg('out','../game'),query=arg('query',''),only=arg('only','').split(',').filter(Boolean);
try{os.setPriority(10)}catch{}
const PATCH=arg('patch','')?JSON.parse(readFileSync(arg('patch'))):[],ratio=+arg('ratio','0'),run=arg('eval',''),nokd=process.argv.includes('--nokd');
// Every fragment program can also give out its kind, its distance and what it is painted, on asking (no change to the game).
const HOOK=patches=>{
  const P=WebGL2RenderingContext.prototype,src=P.shaderSource,use=P.useProgram,locs=new WeakMap();
  window.qa3={mode:0,kind:0};
  window.qaHits={};
  P.shaderSource=function(s,t) {
    for (const [a,b] of patches) if (t.includes(a)) {t=t.replaceAll(a,b);qaHits[a]=(qaHits[a]??0)+1;}
    if (this.getShaderParameter(s,this.SHADER_TYPE)===this.FRAGMENT_SHADER && /out highp vec4 pc_fragColor/.test(t) && /void\s+main\s*\(\s*(void)?\s*\)/.test(t)) {
      t=t.replace(/void\s+main\s*\(\s*(void)?\s*\)/,'uniform highp float qa3mode;uniform highp float qa3kind;\nvoid qa3main()')+
        '\nvoid main(){qa3main();if(qa3mode>.5){if(pc_fragColor.a<.5)discard;pc_fragColor=vec4(qa3kind,1./gl_FragCoord.w,gl_FragCoord.z,1.);}}\n';
    }
    return src.call(this,s,t);
  };
  let now=null;P.useProgram=function(p) {now=p;return use.call(this,p);};
  for (const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']) {
    const f=P[n];P[n]=function(...a) {
      if (now) {
        let l=locs.get(now);if (!l) {l=[this.getUniformLocation(now,'qa3mode'),this.getUniformLocation(now,'qa3kind'),0];locs.set(now,l);}
        if (l[0] && (qa3.mode || l[2]!==qa3.mode)) {this.uniform1f(l[0],qa3.mode);this.uniform1f(l[1],qa3.kind);l[2]=qa3.mode;}
        if (qa3.mode && l[0]) {this.disable(this.BLEND);this.disable(this.SAMPLE_ALPHA_TO_COVERAGE);}
      }
      return f.apply(this,a);
    };
  }
};
const GRAB=()=>{
  const {renderer:r,scene,camera,THREE}=rebel,w=1600,h=900;
  qa3.names ??=[];
  if (!qa3.wrapped) {
    qa3.wrapped=1;const f=r.renderBufferDirect;
    r.renderBufferDirect=function(cam,sc,g,m,o,gr) {
      if (qa3.mode) {let n=(m.name||m.type)+'|'+(o.name||o.parent?.name||'');let i=qa3.names.indexOf(n);if (i<0) i=qa3.names.push(n)-1;qa3.kind=i+1;}
      return f.call(this,cam,sc,g,m,o,gr);
    };
    qa3.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  }
  const auto=r.shadowMap.autoUpdate,was=r.getRenderTarget(),cc=r.getClearColor(new THREE.Color()),ca=r.getClearAlpha();
  r.shadowMap.autoUpdate=false;r.setRenderTarget(qa3.rt);r.setClearColor(0,0);qa3.mode=1;
  const bg=scene.background;scene.background=null;r.clear();r.render(scene,camera);
  qa3.mode=0;scene.background=bg;r.setClearColor(cc,ca);r.setRenderTarget(was);r.shadowMap.autoUpdate=auto;
  const b=new Float32Array(w*h*4);r.readRenderTargetPixels(qa3.rt,0,0,w,h,b);
  const o=new Float32Array(w*h*2);for (let i=0;i<w*h;i++) {o[i*2]=b[i*4];o[i*2+1]=b[i*4+1];}
  let s='';const u=new Uint8Array(o.buffer);for (let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));
  return {data:btoa(s),names:qa3.names};
};
await turn();const T0=Date.now();
const s=await serve(arg('dist','../dist')),b=await browser(),ua=(await (await b.newBrowserCDPSession()).send('Browser.getVersion')).userAgent.replace('HeadlessChrome','Chrome');
const c=await b.newContext({viewport:{width:1600,height:900},deviceScaleFactor:1,userAgent:ua});await cache(c);await c.addInitScript(HOOK,PATCH);
// Other ground pictures in place of the game's, by file name.
if (arg('swap','')) await c.route('**/assets/ground/*',r=>{const f=arg('swap')+'/'+new URL(r.request().url()).pathname.split('/').pop();return existsSync(f)?r.fulfill({path:f,contentType:'image/webp'}):r.continue();});
const wait=ms=>new Promise(f=>setTimeout(f,ms));
for (const [k,p] of Object.entries(POSE)) {
  if (only.length && !only.includes(k)) continue;
  if (existsSync(`${outs}/${sets.at(-1)}/${k}${sets.at(-1)==='main'?'':sets.at(-1)==='walk'?'_23':'_04'}.png`)) continue;
  if (Date.now()-T0>10*60000) {console.log('turn over, more to do');process.exit(3);}
  const page=await c.newPage(),t0=Date.now();page.on('pageerror',e=>console.log('error',String(e).slice(0,200)));
  await page.goto(`${s.url}/index.html?at=${p.lat.toFixed(6)},${p.lon.toFixed(6)}&qa=1&quality=high&season=${p.season}&hour=${p.hour}&sky=${p.sky}&name=Test${query}`);
  await page.waitForFunction(()=>window.rebel?.settled(),null,{timeout:200000,polling:400}).catch(()=>console.log(k,'not settled'));
  await page.evaluate(()=>{rebel.begin();{let q=null;rebel.scene.traverse(o=>{if (/^body Paint/.test(o.name)) q??=o;});while (q && q.parent && q.parent!==rebel.scene && q.parent.name!=='game') q=q.parent;if (q) {Object.defineProperty(q,'visible',{get:()=>false,set(){}});window.qaHid=q.name||q.type;}}const st=document.createElement('style');st.textContent='body>*:not(#scene):not(:has(#scene)){visibility:hidden!important}';document.head.append(st);
    const R=rebel.camera.rotation,f=R.set.bind(R);R.set=(x,y,z,o)=>f(x,y,z || (rebel.free.on?window.qaRoll||0:0),o);
    qa3.tick=0;const loop=()=>{qa3.tick++;requestAnimationFrame(loop);};loop();});
  if (ratio) await page.evaluate(r=>{rebel.renderer.setPixelRatio(r);dispatchEvent(new Event('resize'));},ratio);
  if (run) await page.evaluate(run);
  const ready=Date.now()-t0;
  for (const set of sets) {
  const out=outs+'/'+set;mkdirSync(out,{recursive:true});
  const views=set==='main'?[[0,0,1.5,0,0]]:set==='walk'?Array.from({length:24},(_,i)=>[0,i*.12,1.5,i*.15,0]):
    [[0,6,1.6,180,0],[2,-8,1.6,60,0],[-2,14,2.4,-55,0],[0,30,1.6,8,0],[1,-25,6,-15,-9]];
  for (const [i,v] of views.entries()) {
    await page.evaluate(([p,v,first])=>{
      const [x,z]=((la,lo)=>{const g=rebel.geo(0,0);return [0,0];})();
      const a=(p.heading)*Math.PI/180,V0=v[0]+(p.side||0),X=x+Math.cos(a)*V0+Math.sin(a)*v[1],Z=z+Math.sin(a)*V0-Math.cos(a)*v[1];
      window.qaRoll=-p.roll*Math.PI/180*(first?1:0);
      rebel.go(X,Z,v[2],p.heading+v[3],(first?p.pitch:0)+v[4]);
      const cam=rebel.camera;cam.fov=p.vfov;if (first) cam.setViewOffset(p.full[0],p.full[1],p.full[2],p.full[3],1600,900);else {cam.clearViewOffset();cam.fov=Math.max(34,Math.min(58,p.vfov));}
      cam.aspect=first?p.full[0]/p.full[1]:16/9;cam.updateProjectionMatrix();
    },[p,v,set!=='views']);
    await wait(i && set==='walk'?250:i?3500:9000);
    await page.evaluate(()=>{window.freezeTime ??=performance.now()/1000;});await wait(200);
    const n=`${out}/${k}${set==='main'?'':'_'+String(i).padStart(2,'0')}`;
    if (ratio) {const u=await page.evaluate(()=>new Promise(f=>{rebel.draw();document.getElementById('scene').toBlob(b=>{const r=new FileReader();r.onload=()=>f(r.result.split(',')[1]);r.readAsDataURL(b);},'image/png');}));writeFileSync(n+'.big.png',Buffer.from(u,'base64'));}
    await page.screenshot({path:n+'.png'});if (nokd) continue;
    const g=await page.evaluate(GRAB);writeFileSync(n+'.kd.gz',gzipSync(Buffer.from(g.data,'base64'),{level:4}));writeFileSync(n+'.names.json',JSON.stringify(g.names));
    if (set!=='walk') await page.evaluate(()=>{window.freezeTime=undefined;});
  }}
  console.log(k,JSON.stringify(await page.evaluate(()=>Object.entries(qaHits).map(([a,n])=>[a.slice(0,24),n]))),'ready',ready,'done',Date.now()-t0);await page.close();
}
await b.close();s.close();process.exit(0);
