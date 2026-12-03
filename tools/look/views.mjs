// What a view is made of: draw calls and triangles by kind, and what the frame costs, at the same poses for several builds.
// node tools/look/views.mjs --at lat,lon --dists A=dir,B=dir --gpu radeon --poses street,avenue,above,fly [--rounds 4] [--kinds 1] [--shots DIR]
import {launch,openGame,arg} from './lib.mjs';
import {mkdir} from 'node:fs/promises';
const dists=arg('dists','A=work/dist-look').split(',').map(p=>p.split('=')),at=arg('at','45.0345,-93.4150').split(',').map(Number),rounds=Number(arg('rounds','1')),want=arg('poses','street,fly').split(',');
const out={};
for (let round=0;round<rounds;round++) for (const [name,dist] of round%2?[...dists].reverse():dists) {
  const session=await launch({dist,rebuild:false});
  try {
    const {page,logs}=await openGame(session,at,{settle:200});
    const poses=await page.evaluate(()=>{const p=rebel.poses();return {...p,fly:[0,0,55,80,-13],low:[0,0,3,80,-3]};});
    for (const key of want) {
      const pose=poses[key];
      if (!pose) continue;
      await page.evaluate(p=>rebel.go(...p),pose);
      await page.waitForTimeout(2500);
      const r=await page.evaluate(async()=>{
        const r=window.rebel,gl=r.renderer.getContext(),px=new Uint8Array(4),by={},saved=[];
        const kind=o=>{const p=o.userData.packet;if (p) return p.material+(p.fade?' (near)':'');for (let q=o;q;q=q.parent) {if (q===r.horizon.root) return 'far '+(o.material.customProgramCacheKey?.() ?? '');if (q===r.plants.group) return o.name.replace(/:-?\d.*$/,'');if (q===r.game.fleet?.group) return 'fleet';}for (const [k,v] of r.instancer.kinds) if (v.meshes.includes(o)) return 'i '+k;return o.name || o.parent?.name || o.type;};
        const count=o=>{const g=o.geometry,n=Math.min(g.drawRange.count,g.index?g.index.count:g.attributes.position.count)/3;return n*(o.isInstancedMesh?o.count:g.isInstancedBufferGeometry?g.instanceCount:1);};
        const add=(k,n)=>{const e=by[k] ??=[0,0];e[0]++;e[1]+=n;};
        r.scene.traverse(o=>{
          if (!o.isMesh) return;
          const a=o.onBeforeRender,b=o.onAfterShadow,k=kind(o);
          saved.push([o,a,b]);
          o.onBeforeRender=function(...v) {a?.apply(this,v);add(k,count(o));};
          o.onAfterShadow=function(...v) {b?.apply(this,v);add('shadow '+k,count(o));};
        });
        r.sun.update(r.camera.position,new r.THREE.Vector3(0,0,-1),true);
        r.draw();
        const info={calls:r.renderer.info.render.calls,tri:r.renderer.info.render.triangles};
        for (const [o,a,b] of saved) {o.onBeforeRender=a;o.onAfterShadow=b;}
        const t=[];
        for (let i=0;i<30;i++) {await new Promise(requestAnimationFrame);const s=performance.now();r.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t.push(performance.now()-s);}
        t.sort((a,b)=>a-b);
        return {...info,ms:+t[15].toFixed(1),low:+t[3].toFixed(1),by};
      });
      const list=(out[key] ??={});
      (list[name] ??=[]).push(r);
      if (arg('shots','')) {await mkdir(arg('shots',''),{recursive:true});await page.screenshot({path:`${arg('shots','')}/${key}-${name}-${round}.png`});}
      console.log(key,name,`round ${round}`,`${r.calls} calls ${(r.tri/1e6).toFixed(2)}M tri ${r.ms} ms (low ${r.low})`,[...logs].slice(0,2).join(' | '));
    }
  } catch (e) {console.log(name,String(e.message).slice(0,200));}
  finally {await session.close();}
}
for (const [key,list] of Object.entries(out)) {
  const med=l=>l.sort((a,b)=>a-b)[l.length>>1];
  for (const [name,rs] of Object.entries(list)) console.log(`${key} ${name}: ${med(rs.map(r=>r.ms))} ms (${Math.min(...rs.map(r=>r.ms))}..${Math.max(...rs.map(r=>r.ms))}), ${med(rs.map(r=>r.calls))} calls, ${(med(rs.map(r=>r.tri))/1e6).toFixed(2)}M`);
  if (!arg('kinds','')) continue;
  const names=Object.keys(list),kinds=new Set(names.flatMap(n=>Object.keys(list[n][0].by))),rows=[...kinds].map(k=>[k,...names.map(n=>list[n][0].by[k] ?? [0,0])]).sort((a,b)=>Math.max(...b.slice(1).map(v=>v[1]))-Math.max(...a.slice(1).map(v=>v[1])));
  for (const [k,...v] of rows.slice(0,45)) console.log('  ',k.padEnd(34),...v.map(([c,t])=>`${String(c).padStart(5)} ${(t/1e3).toFixed(0).padStart(7)}k`));
}
process.exit(0);
