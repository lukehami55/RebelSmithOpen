// Looks for visible change while moving: flies a straight path with time frozen
// and no traffic. Each frame is compared with the one before it, reprojected
// through depth, so parallax cancels and only genuine change remains.
// --strict forgives no neighbourhood: it measures crawl and sparkle too (compare two builds; its level is never 0).
// node tools/look/steady.mjs --at lat,lon [--path drive|fly] [--frames 160] [--step .6] [--strict] --out DIR
import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
import {build,preview} from 'vite';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];},flag=n=>process.argv.includes('--'+n);
const out=resolve(arg('out','work/steady'));
await mkdir(out,{recursive:true});
const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[arg('gpu','nvidia')]) && !a.software);
const outDir=resolve(arg('dist','work/dist-look'));
if (!flag('nobuild') && !existsSync(outDir+'/.frozen')) await build({logLevel:'error',build:{outDir,emptyOutDir:true}});
const server=await preview({logLevel:'error',build:{outDir},preview:{port:0,host:'127.0.0.1'}});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
const page=await browser.newPage({viewport:{width:1280,height:720}});
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/index.html?qa=1&at=${arg('at','45.0345,-93.4150')}&quality=${arg('quality','balanced')}`);
await page.waitForFunction(()=>window.rebel?.state==='play',null,{timeout:150000,polling:500});
const frames=Number(arg('frames','160')),stepSize=Number(arg('step','.6')),fly=arg('path','drive')==='fly';
const result=await page.evaluate(async({frames,stepSize,fly,control,speed,dump,strict})=>{
  const r=window.rebel,T=r.THREE,gl=r.renderer.getContext(),W=1280,H=720;
  window.freezeTime=1000;
  for (const o of r.scene.children) if (/traffic|fleet|people|vehicle|drone|character/i.test(o.name)) o.visible=false;
  if (r.game.fleet.group) r.game.fleet.group.visible=false;
  const lane=r.world.network.lanes.filter(l=>!l.from && !l.minor && l.points.length>1 && l.length>(stepSize*frames>200?60:150)).sort((a,b)=>Math.hypot(a.points[0][0]-(r.home?.x ?? 0),a.points[0][2]-(r.home?.z ?? 0))-Math.hypot(b.points[0][0]-(r.home?.x ?? 0),b.points[0][2]-(r.home?.z ?? 0)))[0];
  const a=lane.points[0],b=lane.points.at(-1),l=Math.hypot(b[0]-a[0],b[2]-a[2]),dx=(b[0]-a[0])/l,dz=(b[2]-a[2])/l;
  const target=()=>{
    const t=new T.WebGLRenderTarget(W,H,{type:T.UnsignedByteType,samples:4,colorSpace:T.SRGBColorSpace});
    t.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);
    return t;
  };
  let prev=target(),next=target();
  const diff=new T.WebGLRenderTarget(W/4,H/4),pass=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const U={now:{value:null},depth:{value:null},before:{value:null},beforeDepth:{value:null},inv:{value:new T.Matrix4()},last:{value:new T.Matrix4()},near:{value:.22},far:{value:16000}};
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D now,depth,before,beforeDepth;uniform mat4 inv,last;uniform float near,far;
      float lin(float z){float n=z*2.-1.;return 2.*near*far/(far+near-n*(far-near));}
      void main(){
        float best=1.,seen=0.;
        // Smallest residual in a 4 px neighbourhood: forgives edges and resampling.
        for (int j=0;j<${strict?1:4};j++) for (int i=0;i<${strict?1:4};i++) {
          vec2 q=v+(vec2(float(i),float(j))-${strict?'0.':'1.5'})/vec2(1280.,720.);
          float z=texture2D(depth,q).r;
          if (z>=1.) {continue;}
          vec4 w=inv*vec4(q*2.-1.,z*2.-1.,1.);w/=w.w;
          vec4 p=last*w;p/=p.w;
          vec2 s=p.xy*.5+.5;
          if (s.x<.01||s.y<.01||s.x>.99||s.y>.99) continue;
          float zb=lin(texture2D(beforeDepth,s).r),ze=lin(p.z*.5+.5);
          if (abs(zb-ze)>.04*ze+.05) continue;
          vec3 c=texture2D(now,q).rgb;
          float d=1.;
          for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++) {vec3 k=abs(c-texture2D(before,s+vec2(float(x),float(y))/vec2(1280.,720.)).rgb);d=min(d,(k.r+k.g+k.b)/3.);}
          seen+=1.;best=min(best,d);
        }
        gl_FragColor=vec4(seen>${strict?'.5':'6.'}?best:0.,seen/16.,0.,1.);
      }`}));
  pass.add(quad);
  const place=i=>{
    const x=a[0]+dx*i*stepSize,z=a[2]+dz*i*stepSize,g=r.world.groundAt(x,z);
    Object.assign(r.free,{on:true,x,z,y:(fly?a[1]+45:(g?g.y:a[1])+1.8),yaw:Math.atan2(-dx,-dz),pitch:fly?-.3:-.03});
  };
  const apply=()=>{r.camera.position.set(r.free.x,r.free.y,r.free.z);r.camera.rotation.set(r.free.pitch,r.free.yaw,0,'YXZ');r.camera.updateMatrixWorld();};
  const pv=new T.Matrix4(),last=new T.Matrix4(),px=new Uint8Array(W/4*H/4*4),C=16,cols=W/4/C*2,rows=Math.floor(H/4/C*2);
  const series=[],startedAt=performance.now(),skip=r.world.arrivals.length;
  for (let i=0;i<frames;i++) {
    place(i);
    if (control && i===(frames>>1)) {
      // A deliberate pop: tint one street-facing wall material slightly.
      r.scene.traverse(o=>{if (o.material?.name==='ground.ground') o.material.color.multiplyScalar(.8);});
    }
    await new Promise(requestAnimationFrame);
    // Hold the pace to a real one: --speed metres per second.
    if (speed) {const due=startedAt+i*stepSize/speed*1000;while (performance.now()<due) await new Promise(requestAnimationFrame);}
    apply();
    r.draw(); // updates shadows and level of detail exactly as in play
    r.renderer.setRenderTarget(next);
    const auto=r.renderer.shadowMap.autoUpdate;
    r.renderer.shadowMap.autoUpdate=false;
    r.renderer.render(r.scene,r.camera);
    r.renderer.shadowMap.autoUpdate=auto;
    if (dump && Math.abs(i-dump)<2) {const raw=new Uint8Array(W*H*4);r.renderer.readRenderTargetPixels(next,0,0,W,H,raw);(window.dumps ??= []).push([i,raw,r.free.y]);}
    pv.multiplyMatrices(r.camera.projectionMatrix,r.camera.matrixWorldInverse);
    if (i) {
      U.now.value=next.texture;U.depth.value=next.depthTexture;U.before.value=prev.texture;U.beforeDepth.value=prev.depthTexture;
      U.inv.value.copy(pv).invert();U.last.value.copy(last);
      r.renderer.setRenderTarget(diff);
      r.renderer.render(pass,flat);
      r.renderer.readRenderTargetPixels(diff,0,0,W/4,H/4,px);
      const d=new Float32Array(40*22),n=new Float32Array(40*22);
      for (let y=0;y<H/4;y++) for (let x=0;x<W/4;x++) {const k=Math.min(21,Math.floor(y/8.2))*40+Math.floor(x/8),o=(y*W/4+x)*4;d[k]+=px[o];n[k]++;}
      for (let k=0;k<d.length;k++) d[k]/=n[k];
      series.push(d);
    }
    r.renderer.setRenderTarget(null);
    last.copy(pv);
    [prev,next]=[next,prev];
  }
  // Steady texture noise has a level of its own per block; a pop stands far above it.
  const spikes=[];
  let sum=0;
  for (let i=0;i<series.length;i++) for (let k=0;k<880;k++) {
    const v=series[i][k];
    sum+=v;
    const around=[];
    for (let j=Math.max(0,i-4);j<=Math.min(series.length-1,i+4);j++) if (j!==i) around.push(series[j][k]);
    around.sort((p,q)=>p-q);
    if (v>4 && v>around[around.length>>1]*3+3) spikes.push({frame:i+1,x:(k%40)*32,y:720-Math.floor(k/40)*33,v:+v.toFixed(1),was:+around[around.length>>1].toFixed(1)});
  }
  const byFrame={};
  for (const s of spikes) byFrame[s.frame]=(byFrame[s.frame] ?? 0)+1;
  window.dumps=(window.dumps ?? []).map(([i,raw,y])=>{
    const c=document.createElement('canvas'),g=c.getContext('2d');c.width=W;c.height=H;
    const d=g.createImageData(W,H);
    for (let y=0;y<H;y++) d.data.set(raw.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);
    g.putImageData(d,0,0);
    return [i,c.toDataURL('image/png'),y];
  });
  const blocks=series.flatMap(s=>Array.from(s)).sort((p,q)=>p-q);
  return {frames,p95:+blocks[Math.floor(blocks.length*.95)].toFixed(2),p99:+blocks[Math.floor(blocks.length*.99)].toFixed(2),lane:lane.name,latency:r.world.latency,arrivals:r.world.arrivals.slice(skip).sort((p,q)=>p-q).slice(0,12),meanResidual:+(sum/series.length/880).toFixed(3),spikes:spikes.length,worstFrames:Object.entries(byFrame).sort((p,q)=>q[1]-p[1]).slice(0,8),top:spikes.sort((p,q)=>q.v-p.v).slice(0,14)};
},{frames,stepSize,fly,control:flag('control'),speed:Number(arg('speed','0')),dump:Number(arg('dump','0')),strict:flag('strict')});
for (const [i,url] of await page.evaluate(()=>window.dumps ?? [])) await writeFile(resolve(out,`frame-${i}.png`),Buffer.from(url.split(',')[1],'base64'));
await page.screenshot({path:resolve(out,`steady-${arg('path','drive')}.png`)});
await writeFile(resolve(out,`steady-${arg('path','drive')}.json`),JSON.stringify(result,null,1));
console.log(JSON.stringify(result));
await browser.close();await server.close();process.exit(0);
