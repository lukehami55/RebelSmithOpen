// Matched facade survey. Run --pass before first to freeze the camera manifest.
import {build,preview} from 'vite';
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {arg,openGame} from '../tools/look/lib.mjs';

const dist=resolve('work/astra-houses/dist');
const out=resolve(arg('out','../shots/p2-astra/houses-r1'));
const pass=arg('pass','after'),folder=join(out,pass);
const sites=JSON.parse(await readFile('tools/look/verify-sites.json')).sites;
await mkdir(folder,{recursive:true});
if (!process.argv.includes('--nobuild')) await build({logLevel:'warn',build:{outDir:dist,emptyOutDir:false,rollupOptions:{input:[resolve('index.html'),resolve('bench/buildings.html')]}}});
if (pass==='before' && !process.argv.includes('--nobuild')) await copyFile(join(dist,'bench/buildings.html'),join(dist,'bench/buildings-before.html'));
const study=/^study[1-9]\d*$/.test(pass);
if (study && !process.argv.includes('--nobuild')) await copyFile(join(dist,'bench/buildings.html'),join(dist,'bench/houses-'+pass+'.html'));
if (process.argv.includes('--build-only')) process.exit(0);
const server=await preview({logLevel:'error',build:{outDir:dist},preview:{host:'127.0.0.1',port:0}});
const entry=arg('entry',pass==='before'?'buildings-before.html':study?'houses-'+pass+'.html':'buildings.html');
const base='http://127.0.0.1:'+server.httpServer.address().port+'/bench/'+entry;
let browser;
try {
  const adapters=JSON.parse(execFileSync('python',['tools/look/dxgi-adapters.py'],{encoding:'utf8'}));
  const adapter=adapters.find(a=>a.vendor===0x10de && !a.software);
  browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(adapter?['--use-adapter-luid='+adapter.argument]:[])]});
  const context=await browser.newContext({viewport:{width:1280,height:720}});
  // This review shares an existing cache with other workers; read it without changing it.
  await context.route(url=>/nationalmap\.gov|overturemaps|openfreemap|elevation-tiles-prod|prd-tnm|usgs-lidar|entwine|panoramax/.test(url.host),async route=>{
    const req=route.request(),headers=await req.allHeaders();
    const key=createHash('sha1').update(req.url()+'|'+(headers.range ?? '')).digest('hex'),path=join('work/http-cache',key.slice(0,2),key);
    try {
      const meta=JSON.parse(await readFile(path+'.json'));
      await route.fulfill({status:meta.status,headers:meta.headers,body:await readFile(path)});
     } catch {
      try {
        const remote=await route.fetch({timeout:35000}),body=await remote.body(),h=remote.headers();
        for (const k of ['content-encoding','content-length','transfer-encoding','connection']) delete h[k];
        await route.fulfill({status:remote.status(),headers:{...h,'access-control-allow-origin':'*','access-control-expose-headers':'*'},body});
      } catch {await route.abort().catch(()=>{});}
    }
  });
  if (process.argv.includes('--paired')) {
    const pages={},result={};
    for (const label of ['before','after']) {
      pages[label]=await context.newPage();
      const url=base.replace(/buildings(?:-before)?\.html$/,label==='before'?'buildings-before.html':'buildings.html');
      await pages[label].goto(url+'?at='+sites.suburb.at+'&r=0&odd');
      await pages[label].waitForFunction(()=>window.bench?.ready,null,{timeout:240000});
      result[label]={samples:[],houses:null,frames:[]};
    }
    const ids=page=>page.evaluate(()=>window.bench.plans.filter(p=>p.kind==='house' && p.design?.storeys===2).map(p=>p.id).sort());
    const older=await ids(pages.before),newer=await ids(pages.after),common=older.find(id=>newer.includes(id));
    if (!common) throw Error('No shared home for the frame timing camera');
    const camera=await pages.before.evaluate(id=>{
      const b=window.bench;b.stand(b.plans.find(p=>p.id===id),{d:12,s:1.6});
      return {eye:b.camera.position.toArray(),target:b.camera.getWorldDirection(new b.THREE.Vector3()).add(b.camera.position).toArray(),fov:b.camera.fov};
    },common);
    for (const page of Object.values(pages)) await page.evaluate(shot=>{window.bench.hour(10.2);window.bench.look(shot);},camera);
    // ABBA order distributes cache warmth, thermal drift and unrelated machine activity.
    for (const label of ['before','after','after','before','before','after','after','before']) {
      const p=await pages[label].evaluate(()=>window.bench.profile());
      result[label].samples.push(...p.samples);
      result[label].houses=p.houses;
      const frame=await pages[label].evaluate(()=>window.bench.time(15));
      result[label].frames.push(frame);
    }
    const before=Object.keys(result.before.houses),after=Object.keys(result.after.houses);
    result.sample={shared:before.filter(id=>after.includes(id)),beforeOnly:before.filter(id=>!after.includes(id)),afterOnly:after.filter(id=>!before.includes(id))};
    if (!result.sample.shared.length) throw Error('No common two-storey houses in the paired timing run');
    await writeFile(join(out,'paired-timing.json'),JSON.stringify(result,null,2)+'\n');
    for (const page of Object.values(pages)) await page.close();
  }
  for (const name of arg('sites','suburb,suburb4,suburb3,tulsa,oldcity').split(',').filter(Boolean)) {
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',msg=>{if (msg.type()==='error' && /shader|WebGLProgram/i.test(msg.text())) errors.push(msg.text());});
    // The Cary verification point is a warehouse campus. The nearest dense residential block is SW.
    const at=name==='suburb4'?[35.86549,-78.84997]:sites[name].at;
    await page.goto(base+'?at='+at+'&r=1');
    await page.waitForFunction(()=>window.bench?.ready,null,{timeout:240000});
    const benchErrors=await page.evaluate(()=>window.bench.stats.errors);
    if (benchErrors.length) throw Error(name+' '+benchErrors.join('\n').slice(0,1500));
    const file=join(out,name+'-cameras.json');
    let shots;
    if (pass==='before' && !process.argv.includes('--replay')) {
      shots=await page.evaluate(name=>{
        const b=window.bench, sun=b.scene.children.find(o=>o.isDirectionalLight);
        const dir=sun.position.clone().sub(sun.target.position).normalize();
        const all=b.plans.filter(p=>p.door && ['house','rowhouse','townhouse','tripledecker','mobilehome'].includes(p.kind));
        const score=p=>(name==='oldcity' && (p.era==='old' || ['tripledecker','rowhouse'].includes(p.kind))?8:0)+(p.garage?3:0)+(p.design?.storeys===2?2:0)+(p.design?.porch?1:0)
          +3*(p.door.dirX*dir.x+p.door.dirZ*dir.z)-Math.hypot(...p.center)/170;
        all.sort((a,b)=>score(b)-score(a) || String(a.id).localeCompare(String(b.id)));
        const picks=all.length?[all[0]]:[];
        const second=all.find(p=>p!==all[0] && p.design?.porch?.style!==all[0].design?.porch?.style) ?? all[1];
        if (second) picks.push(second);
        if (!picks.length) throw Error('No houses at '+name+' '+JSON.stringify([b.stats.classes,b.tiles.map(t=>t.vectors.errors)]));
        const shots=[];
        for (const [i,p] of picks.entries()) {
          const door=p.door,n=[door.dirX,door.dirZ],t=[-n[1],n[0]],c=p.center;
          const ground=(a,h)=>[a[0],b.heightAt(...a)+h,a[1]];
          const add=(tag,pos,target,h,th,fov,hour=10.2)=>shots.push({id:p.id,tag:(i+1)+'-'+tag,eye:ground(pos,h),target:ground(target,th),fov,hour});
          const offset=(a,d,s=0)=>[a[0]+n[0]*d+t[0]*s,a[1]+n[1]*d+t[1]*s],a=[door.x,door.z];
          const breadth=Math.max(18,Math.sqrt(p.f.area)*1.7);
          add('curb',offset(a,breadth,4),c,1.7,3,55);
          add('12m',offset(a,12,1.6),a,1.68,2.1,63);
          add('5m',offset(a,5,.55),a,1.6,1.65,64);
          add('door',offset(a,2.65,.48),a,1.48,1.35,56);
          if (p.garage) {
            const g=p.garage,pt=[g.x,g.z];
            add('garage',[g.x+g.dirX*5-g.dirZ*.8,g.z+g.dirZ*5+g.dirX*.8],pt,1.5,1.25,55);
          }
          add('side',offset(c,3,breadth*.78),c,2.2,2.5,64);
          add('rear',offset(c,-breadth,-3),c,2.1,2.5,57);
          if (i===0 && name==='suburb') {
            add('150m',offset(a,150),c,19,4,22);
            add('dusk',offset(a,8,1),a,1.6,1.8,63,19.9);
            add('night',offset(a,5,1),a,1.6,1.65,63,22);
          }
        }
        return shots;
      },name);
    } else shots=JSON.parse(await readFile(file));
    if (name==='oldcity' && !shots.some(s=>s.tag.endsWith('-garage'))) {
      const extra=await page.evaluate(()=>{
        const b=window.bench;
        return b.plans.filter(p=>p.garage && p.kind==='house').sort((a,c)=>Math.hypot(...a.center)-Math.hypot(...c.center)).slice(0,2).map((p,i)=>{
          const g=p.garage,x=g.x+g.dirX*5-g.dirZ*.8,z=g.z+g.dirZ*5+g.dirX*.8;
          return {id:p.id,tag:(i+1)+'-garage',eye:[x,b.heightAt(x,z)+1.5,z],target:[g.x,b.heightAt(g.x,g.z)+1.25,g.z],hour:10.2,fov:55};
        });
      });
      shots.push(...extra);

    }
    if (pass==='before' && (!process.argv.includes('--replay') || process.argv.includes('--reframe'))) {
      shots=await page.evaluate(shots=>{
        const b=window.bench;
        const footprints=b.plans.map(p=>{
          const ring=p.reg.ring,x=ring.map(v=>v[0]),z=ring.map(v=>v[1]);
          return {id:p.id,ring,box:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]};
        });
        function inside(x,z,{ring,box}) {
          if (x<box[0] || z<box[1] || x>box[2] || z>box[3]) return false;
          let value=false;
          for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
            const [a,c]=ring[i],[d,e]=ring[j];
            if ((c>z)!==(e>z) && x<(d-a)*(z-c)/(e-c)+a) value=!value;
          }
          return value;
        }
        for (const s of shots) {
          const tag=s.tag.split('-')[1];
          if (!['curb','side','rear'].includes(tag)) continue;
          const p=b.plans.find(p=>p.id===s.id),[cx,cz]=p.center,d=p.door,w=Math.max(18,Math.sqrt(p.f.area)*1.7);
          const nearby=footprints.filter(f=>f.box[0]<cx+2*w && f.box[2]>cx-2*w && f.box[1]<cz+2*w && f.box[3]>cz-2*w);
          const others=nearby.filter(f=>f.id!==p.id);
          let best=-Infinity,chosen=null;
          const shifts=tag==='side'?[1,-1]:[1];
          for (const sign of shifts) for (const reach of [1,.82,.67,1.18,.54,.43]) for (const slide of [.13,-.13,0,.3,-.3,.52,-.52]) {
            const front=tag==='curb',f=front?reach:tag==='rear'?-reach:slide,k=tag==='side'?reach*.85*sign:slide;
            const x=(front?d.x:cx)+(d.dirX*f-d.dirZ*k)*w,z=(front?d.z:cz)+(d.dirZ*f+d.dirX*k)*w;
            if (nearby.some(poly=>[[0,0],[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]].some(([a,b])=>inside(x+a,z+b,poly)))) continue;
            const len=Math.hypot(cx-x,cz-z),rx=(cz-z)/len,rz=(x-cx)/len;
            let visible=0;
            for (const aim of [0,2.8,-2.8,5,-5]) {
              let clear=true;
              for (let t=0;t<=1;t+=.8/len) {
                const dx=(cx+rx*aim-x)*t,dz=(cz+rz*aim-z)*t;
                if (others.some(poly=>inside(x+dx,z+dz,poly))) {clear=false;break;}
              }
              if (clear) visible+=aim===0?8:1;
            }
            const tile=b.tiles.find(t=>x>=t.bounds[0] && x<t.bounds[2] && z>=t.bounds[1] && z<t.bounds[3]);
            const street=front && ['road','curb','sidewalk'].includes(tile?.surfaceAt(x,z));
            const score=visible*10+Number(street)*4-Math.abs(1-reach)*2-Math.abs(slide-.13);
            if (score>best) {best=score;chosen=[x,b.heightAt(x,z)+(front?1.7:2.15),z];}
          }
          if (chosen) s.eye=chosen;
        }
        return shots;
      },shots);
      await writeFile(file,JSON.stringify(shots,null,2)+'\n');
    }
    if (process.argv.includes('--extra')) {
      const extra=await page.evaluate(shots=>{
        const b=window.bench,base=shots.find(s=>s.tag==='1-12m'),p=b.plans.find(p=>p.id===base.id);
        const a=p.door,n=[a.dirX,a.dirZ],t=[a.dirZ,-a.dirX];
        const pose=(tag,d,side,h,hour=10.2)=>{
          const x=a.x+n[0]*d+t[0]*side,z=a.z+n[1]*d+t[1]*side;
          return {...base,tag,eye:[x,b.heightAt(x,z)+h,z],hour};
        };
        const sight=new b.THREE.Raycaster(),target=new b.THREE.Vector3(...base.target);
        const shells=b.groups.filter(g=>g.userData.kind==='near').flatMap(g=>g.children.filter(m=>m.userData.packet?.lod==='all'));
        let best=-Infinity,distant;
        for (const degrees of [0,12,-12,24,-24,36,-36,48,-48,60,-60]) {
          const angle=degrees*Math.PI/180,shot=pose('1-60m',60*Math.cos(angle),60*Math.sin(angle),2.9);
          const eye=new b.THREE.Vector3(...shot.eye);
          let clear=0;
          for (const off of [0,2,-2,4,-4]) {
            const point=target.clone().add(new b.THREE.Vector3(t[0]*off,0,t[1]*off));
            const line=point.sub(eye);
            sight.set(eye,line.clone().normalize());sight.far=line.length()-2.5;
            if (!sight.intersectObjects(shells,false).length) clear++;
          }
          const score=clear-Math.abs(degrees)*.001;
          if (score>best) {best=score;distant=shot;}
          if (clear===5) break;
        }
        const extra=[distant,pose('1-oblique',6,7,1.75),pose('1-shade',12,1.6,1.68,17.5),
          {...shots.find(s=>s.tag==='1-curb'),tag:'1-curb-night',hour:22},
          {...shots.find(s=>s.tag==='2-curb'),tag:'2-curb-dusk',hour:19.9}];
        for (let i=0;i<6;i++) extra.push(pose('1-motion-'+i,8,i*.08,1.75));
        return {extra,joints:b.jointViews()};
      },shots);
      shots.push(...extra.extra);
      extra.joints.forEach((q,i)=>shots.push(...q.shots.map(s=>({...s,tag:(i?'slope-':'flat-')+s.tag}))));
      await writeFile(join(folder,name+'-survey.json'),JSON.stringify(extra,null,2)+'\n');
    }
    const track={};
    let hour;
    for (const shot of shots.filter(s=>new RegExp(arg('views','.*')).test(s.tag))) {
      await page.evaluate(({shot,change})=>{
        const b=window.bench;
        if (change) b.hour(shot.hour);
        b.look(shot);
      },{shot,change:hour!==shot.hour});
      hour=shot.hour;
      if (shot.tag.includes('-motion-')) track[shot.tag]=await page.evaluate(id=>window.bench.glassSamples(id),shot.id);
      await page.screenshot({path:join(folder,name+'-'+shot.tag+'.png')});
      if (shot.tag.endsWith('-150m')) {
        // Expose the individual house at the same range without a nearer house hiding it.
        await page.evaluate(id=>{
          const b=window.bench;
          for (const g of b.groups.filter(g=>g.userData.kind==='near')) for (const m of g.children) {
            const p=m.userData.packet,part=p.parts?.find(q=>q.id==='b:'+id);
            if (m.isInstancedMesh) {m.userData.restoreCount=m.count;m.count=0;}
            else m.geometry.setDrawRange(part?.start ?? 0,part?.count ?? 0);
          }
          b.frame();
        },shot.id);
        await page.screenshot({path:join(folder,name+'-'+shot.tag+'-isolated.png')});
        await page.evaluate(()=>{
          const b=window.bench;
          for (const g of b.groups.filter(g=>g.userData.kind==='near')) for (const m of g.children) {
            if (!m.isInstancedMesh && m.userData.packet?.fade?.[1]<=110) m.geometry.setDrawRange(0,0);
          }
          b.frame();
        });
        await page.screenshot({path:join(folder,name+'-'+shot.tag+'-without-fine.png')});
        await page.evaluate(()=>{
          const b=window.bench;
          for (const g of b.groups.filter(g=>g.userData.kind==='near')) for (const m of g.children) {
            if (m.isInstancedMesh) m.count=m.userData.restoreCount;
            else m.geometry.setDrawRange(0,Infinity);
          }
        });
      }
    }
    if (Object.keys(track).length) await writeFile(join(folder,name+'-tracks.json'),JSON.stringify(track));
    if (errors.length) throw Error(errors.join('\n').slice(0,5000));
    if (process.argv.includes('--extra') || process.argv.includes('--budget')) {
      const metrics=await page.evaluate(()=>{
        const b=window.bench,ids=new Set(b.plans.filter(p=>p.kind==='house').map(p=>'b:'+p.id)),houses={};
        for(const g of b.groups.filter(g=>g.userData.kind==='near')) for (const m of g.children) {
          const p=m.userData.packet;
          for (const part of p.parts ?? []) if (ids.has(part.id)) {
            const h=houses[part.id] ??= {all:0,near:0,materials:{}};
            h[p.lod]+=part.count/3;
            if (p.material==='bldgOpening') for (let i=part.start;i<part.start+part.count;i+=6) {
              const code=Math.round(p.extra.aOpen.array[p.index[i]*4+2]);
              if (Math.floor(code/256)%32===9) h.garageLites=code%8===0?'lit':'dark';
            }
            const bucket=p.material+'-'+p.castShadow+'-'+(p.fade?.[1] ?? 0);
            h.materials[bucket]=(h.materials[bucket] ?? 0)+part.count/3;
          }
        }
        for (const p of b.plans) if (houses['b:'+p.id]) Object.assign(houses['b:'+p.id],{mode:p.parts?'parts':p.design?'design':'ring',solids:p.design?.solids.length,porch:p.design?.porch?.style,storeys:p.design?.storeys});
        return houses;
      });
      await writeFile(join(folder,name+'-triangles.json'),JSON.stringify(metrics,null,2)+'\n');
    }
    if (name==='suburb' && !process.argv.includes('--quick')) {
      const profile=await page.evaluate(()=>window.bench.profile());
      await writeFile(join(folder,'profile.json'),JSON.stringify(profile,null,2)+'\n');
    }
    console.log(pass,name,shots.length);
    await page.close();
  }
  if (process.argv.includes('--game')) {
    const session={context,url:base.replace(/bench\/buildings(?:-before)?\.html$/,'index.html')};
    for (const name of ['suburb','tulsa']) {
      const {page,logs}=await openGame(session,sites[name].at,{query:'radius=1',settle:240});
      try {
        const shot=JSON.parse(await readFile(join(out,name+'-cameras.json'))).find(s=>s.tag==='1-12m');
        const ready=await page.evaluate(()=>window.rebel.settled());
        if (!ready) throw Error(name+' game did not settle: '+[...logs].join(' ').slice(0,350));
        await page.evaluate(s=>{
          const r=window.rebel,[x,y,z]=s.eye,[cx,cy,cz]=s.target;
          r.setHour(s.hour);
          Object.assign(r.free,{on:true,x,y,z,yaw:Math.atan2(x-cx,z-cz),pitch:Math.atan2(cy-y,Math.hypot(cx-x,cz-z))});
          r.camera.fov=s.fov;r.camera.updateProjectionMatrix();
        },shot);
        await page.waitForFunction(id=>[...window.rebel.world.tiles.values()].some(t=>t.packets?.some(p=>p.parts?.some(q=>q.id==='b:'+id))),shot.id,{timeout:100000});
        await page.waitForTimeout(900);
        if ([...logs].some(s=>/shader error|WebGLProgram: Shader Error|pageerror:/i.test(s))) throw Error([...logs].join(' ').slice(0,700));
        await page.evaluate(fov=>{
          // The driving camera eases its FOV every frame, even in QA freecam.
          // Hold the survey lens for this capture in this disposable page.
          const r=window.rebel;
          Object.defineProperty(r.camera,'fov',{configurable:true,get:()=>fov,set:()=>{}});
          r.camera.updateProjectionMatrix();r.draw();
        },shot.fov);
        await page.screenshot({path:join(folder,name+'-game.png')});
        const state=await page.evaluate(id=>{const r=window.rebel;return {id,state:r.state,
          eye:r.camera.position.toArray(),fov:r.camera.fov,tiles:r.world.tiles.size,
          targetLoaded:[...r.world.tiles.values()].some(t=>t.packets?.some(p=>p.parts?.some(q=>q.id==='b:'+id)))};
        },shot.id);
        await writeFile(join(folder,name+'-game.json'),JSON.stringify(state,null,2)+'\n');
      } finally {await page.close();}
    }
  }
} finally {await browser?.close();await server.close();}
