// Checks the generated world against real references, the same way every time.
//   node tools/look/verify.mjs --sites culvers,interchange --out DIR [--nobuild] [--only air|ground|rules]
//   node tools/look/verify.mjs --at 41.75,-88.15 --name spot --out DIR
// Each site gives, in DIR:
//   <site>-air.jpg     USDA photo | generated from straight above | agreement map (what each says is there)
//   <site>-bare.jpg    the same without vegetation, for the ground under the trees
//   <site>-ground.jpg  openly licensed street photo (Panoramax) beside the generated view from the same spot and heading
//   <site>-fault-*.png a close view of the worst rule violations
//   report.json / report.md   rule counts and agreement figures for every site
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {arg,flag,launch,openGame} from './lib.mjs';
import {auditPage} from './audit-page.js';
import {clashes} from './clash-rules.js';
import {FORM_SIZE} from '../../src/gen/vegetation/species.js';

const out=resolve(arg('out','work/verify'));
await mkdir(out,{recursive:true});
const all=JSON.parse(await readFile(new URL('./verify-sites.json',import.meta.url))).sites;
const picked=arg('at','')?{[arg('name','spot')]:{at:arg('at').split(',').map(Number),half:Number(arg('half','130'))}}:
  Object.fromEntries(Object.entries(all).filter(([k,v])=>!arg('sites','')?true:arg('sites').split(',').some(q=>q===k || v.tags?.includes(q))));
const only=arg('only',''),does=k=>!only || only.split(',').includes(k),SIZE=900;
const session=await launch(),report={};

// Straight down, no fog, at a fixed number of pixels per metre.
const above=(page,{x,z,half,bare,size})=>page.evaluate(async ({x,z,half,bare,size})=>{
  // x,z from the address (home); the world's own metres for the camera.
  const r=window.rebel,T=r.THREE,H=r.home ?? {x:0,z:0},X=x+H.x,Z=z+H.z,g=r.world.groundAt(X,Z)?.y ?? 0;
  r.go(x,z,half*2.2,0,-89.9);
  for (let i=0;i<14;i++) await new Promise(requestAnimationFrame);
  const cam=new T.OrthographicCamera(-half,half,half,-half,1,1200);
  cam.position.set(X,g+420,Z);cam.up.set(0,0,-1);cam.lookAt(X,g,Z);cam.updateMatrixWorld();
  const fog=r.scene.fog,hidden=[],hide=o=>{if (o?.visible) {o.visible=false;hidden.push(o);}};
  r.scene.fog=null;
  if (bare) {hide(r.plants.group);hide(r.grass.object);}
  if (r.game.fleet.group) hide(null);
  const target=new T.WebGLRenderTarget(size,size,{samples:4,colorSpace:T.SRGBColorSpace}),px=new Uint8Array(size*size*4);
  r.draw();
  const old=r.renderer.toneMapping;
  r.renderer.setRenderTarget(target);r.renderer.render(r.scene,cam);r.renderer.readRenderTargetPixels(target,0,0,size,size,px);r.renderer.setRenderTarget(null);
  r.renderer.toneMapping=old;r.scene.fog=fog;
  for (const o of hidden) o.visible=true;
  target.dispose();
  const c=document.createElement('canvas'),k=c.getContext('2d');c.width=c.height=size;
  const d=k.createImageData(size,size);
  for (let y=0;y<size;y++) d.data.set(px.subarray((size-1-y)*size*4,(size-y)*size*4),y*size*4);
  for (let i=3;i<d.data.length;i+=4) d.data[i]=255;
  k.putImageData(d,0,0);
  return c.toDataURL('image/png');
},{x,z,half,bare,size});

// What the world says is there, on a grid: r road/lot/drive/walk, b building, w water, t tree crown, g open ground.
const classes=(page,{x,z,half,n})=>page.evaluate(({x,z,half,n,forms})=>{
  const r=window.rebel,w=r.world,out=[],crowns=[],H=r.home ?? {x:0,z:0};
  x+=H.x;z+=H.z;
  for (const t of w.tiles.values()) for (const p of t.instances ?? []) if (/^veg:/.test(p.kind) && !/shrub|bush|hedge|flower/.test(p.kind)) for (let k=0;k<p.count;k++) {
    const q=p.data[k*12],v=p.data[k*12+2],s=p.data[k*12+5];
    if (Math.abs(q-x)<half+8 && Math.abs(v-z)<half+8) crowns.push([q,v,(p.data[k*12+4]+p.data[k*12+6])/2*(forms[p.kind.slice(4)]?.[1] ?? 1)]);
  }
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    const px=x-half+(i+.5)*half*2/n,pz=z-half+(j+.5)*half*2/n;
    if (w.colliders(px,pz,.1).some(c=>c.kind==='building' && inside(c,px,pz))) {out.push('b');continue;}
    if (crowns.some(c=>(c[0]-px)**2+(c[1]-pz)**2<c[2]*c[2])) {out.push('t');continue;}
    const g=w.groundAt(px,pz),s=g?.surface ?? '';
    out.push(/road|parking|driveway|sidewalk|path|dirt|sand|gravel/.test(s)?'r':s==='water' || w.waterAt?.(px,pz)?'w':g?'g':'?');
  }
  return out.join('');
  function inside(c,x,z) {
    if (c.type==='cylinder') return Math.hypot(c.x-x,c.z-z)<c.r;
    let v=false;const ring=c.ring;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) if ((ring[i][1]>z)!==(ring[j][1]>z) && x<(ring[j][0]-ring[i][0])*(z-ring[i][1])/(ring[j][1]-ring[i][1])+ring[i][0]) v=!v;
    return v;
  }
},{x,z,half,n,forms:FORM_SIZE});

async function naip(page,[lat,lon],half,bands='') {
  const dLat=half/111320,dLon=half/(111320*Math.cos(lat*Math.PI/180));
  const url=`https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox=${lon-dLon},${lat-dLat},${lon+dLon},${lat+dLat}&bboxSR=4326&imageSR=4326&size=${SIZE},${SIZE}&format=png&adjustAspectRatio=false&interpolation=RSP_BilinearInterpolation&f=image${bands?`&bandIds=${bands}`:''}`;
  for (let k=0;k<3;k++) {
    const body=await page.evaluate(async u=>{try {const q=await fetch(u,{signal:AbortSignal.timeout(45000)});if (!q.ok) return null;const b=new Uint8Array(await q.arrayBuffer());let s='';for (let i=0;i<b.length;i+=8192) s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);} catch {return null;}},url);
    if (body) return Buffer.from(body,'base64');
  }
  return null;
}
async function photos(page,[lat,lon],reach=120) {
  const d=reach/111320,e=d/Math.cos(lat*Math.PI/180);
  const data=await page.evaluate(async u=>{try {return await (await fetch(u,{signal:AbortSignal.timeout(20000)})).json();} catch {return null;}},`https://api.panoramax.xyz/api/search?bbox=${lon-e},${lat-d},${lon+e},${lat+d}&limit=60`);
  return (data?.features ?? []).map(f=>({lon:f.geometry.coordinates[0],lat:f.geometry.coordinates[1],heading:f.properties['view:azimuth'],fov:f.properties['pers:interior_orientation']?.field_of_view ?? 70,
    url:f.assets?.sd?.href ?? f.assets?.hd?.href,licence:f.properties.license ?? 'CC-BY-SA',by:f.providers?.at(-1)?.name ?? ''})).filter(p=>Number.isFinite(p.heading) && p.url && p.fov<200);
}

for (const [name,site] of Object.entries(picked)) {
  const half=site.half ?? 130,started=Date.now();
  const {page,logs}=await openGame(session,site.at,{query:arg('query','quality=balanced')});
  const entry=report[name]={at:site.at,note:site.note ?? '',logs:[...logs]};
  try {
    if (does('air')) {
      const photo=await naip(page,site.at,half),infra=await naip(page,site.at,half,'3,0,1');
      const full=await above(page,{x:0,z:0,half,bare:false,size:SIZE}),bare=await above(page,{x:0,z:0,half,bare:true,size:SIZE}),n=150;
      const save=async (k,url)=>writeFile(resolve(out,`${name}-${k}.png`),Buffer.from(url.split(',')[1],'base64'));
      await save('full',full);await save('bare',bare);
      if (photo) await writeFile(resolve(out,`${name}-photo.png`),photo);
      if (infra) await writeFile(resolve(out,`${name}-infra.png`),infra);
      await writeFile(resolve(out,`${name}-classes.txt`),await classes(page,{x:0,z:0,half,n}));
      const result=execFileSync('python',[resolve('tools/look/verify-air.py'),out,name,String(n)],{encoding:'utf8'});
      entry.air=JSON.parse(result.trim().split('\n').at(-1));
    }
    if (does('rules')) {
      const audit=await page.evaluate(`(${auditPage.toString()})(${Number(arg('radius','420'))},${JSON.stringify(clashes.toString())},${JSON.stringify(FORM_SIZE)})`);
      entry.rules=audit.counts;entry.totals=audit.totals;
      await writeFile(resolve(out,`${name}-faults.json`),JSON.stringify(audit.faults));
      // One close view per rule, at the fault nearest the middle.
      const seen=new Set(),H=await page.evaluate(()=>window.rebel.home ?? {x:0,z:0});
      for (const f of audit.faults.sort((a,b)=>Math.hypot(a.x-H.x,a.z-H.z)-Math.hypot(b.x-H.x,b.z-H.z))) {
        if (seen.has(f.rule) || seen.size>=Number(arg('faults','8'))) continue;
        seen.add(f.rule);
        await page.evaluate(([x,z])=>window.rebel.go(x+7,z+10,7,-35,-30),[f.x-H.x,f.z-H.z]);
        await page.waitForTimeout(900);
        await page.screenshot({path:resolve(out,`${name}-fault-${f.rule}.png`)});
      }
    }
    if (does('ground')) {
      const list=await photos(page,site.at,site.reach ?? 140);
      entry.photos=list.length;
      const views=(site.views ?? []).slice();
      const chosen=list.filter((p,i)=>i%Math.max(1,Math.floor(list.length/2))===0).slice(0,2);
      for (const [i,p] of chosen.entries()) {
        const body=await page.evaluate(async u=>{try {const b=new Uint8Array(await (await fetch(u)).arrayBuffer());let s='';for (let i=0;i<b.length;i+=8192) s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);} catch {return null;}},p.url);
        if (!body) continue;
        await writeFile(resolve(out,`${name}-street${i}-photo.jpg`),Buffer.from(body,'base64'));
        await page.evaluate(([lat,lon,heading])=>{
          const r=window.rebel,k=111320,x=(lon-r.geo(0,0)[1])*k*Math.cos(lat*Math.PI/180),z=(r.geo(0,0)[0]-lat)*k;
          r.go(x,z,2,heading,0);
        },[p.lat,p.lon,p.heading]);
        await page.waitForTimeout(1500);
        await page.screenshot({path:resolve(out,`${name}-street${i}-game.png`)});
        execFileSync('python',[resolve('tools/look/verify-air.py'),out,name,'street',String(i),`${p.by} ${p.licence}`]);
      }
      // Plain eye-level and low drone looks at the subject, whatever photos exist.
      const base=views.length?views:[[26,34,1.8,-38,0],[-34,26,9,52,-12],[40,-30,28,-127,-28]];
      for (const [i,v] of base.entries()) {
        await page.evaluate(v=>window.rebel.go(...v),v);
        await page.waitForTimeout(1300);
        await page.screenshot({path:resolve(out,`${name}-view${i}.png`)});
      }
    }
  } catch (error) {entry.error=String(error.message).slice(0,300);}
  entry.seconds=Math.round((Date.now()-started)/1000);
  console.log(name,JSON.stringify({...entry.air,...entry.rules,error:entry.error,s:entry.seconds}));
  await page.close();
}
const rules=[...new Set(Object.values(report).flatMap(r=>Object.keys(r.rules ?? {})))].sort();
const md=['| site | agreement | pavement | building | water | trees | '+rules.join(' | ')+' |','|'+'---|'.repeat(6+rules.length),
  ...Object.entries(report).map(([k,r])=>`| ${k} | ${r.air?.agreement ?? ''} | ${r.air?.pavement ?? ''} | ${r.air?.building ?? ''} | ${r.air?.water ?? ''} | ${r.air?.trees ?? ''} | ${rules.map(q=>r.rules?.[q] ?? 0).join(' | ')} |`)].join('\n');
await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,1));
await writeFile(resolve(out,'report.md'),md);
console.log(md);
console.log('cache',session.held?.hits,session.held?.misses);
await session.close();
process.exit(0);
