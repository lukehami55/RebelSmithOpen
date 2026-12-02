// What each layer costs: time the same view with one thing removed at a time.
import {chromium} from 'playwright';
import {preview} from 'vite';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const adapters=JSON.parse(execFileSync('python',[resolve('tools/look/dxgi-adapters.py')],{encoding:'utf8'}));
const adapter=adapters.find(a=>a.vendor===({radeon:0x1002,nvidia:0x10de}[arg('gpu','radeon')]) && !a.software);
const server=await preview({logLevel:'error',build:{outDir:resolve(arg('dist','work/dist-look'))},preview:{port:0,host:'127.0.0.1'}});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',...(adapter?[`--use-adapter-luid=${adapter.argument}`]:[])]});
const page=await browser.newPage({viewport:{width:1600,height:900}});
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/index.html?at=${arg('at','45.0345,-93.4150')}&qa=1&quality=${arg('quality','balanced')}`);
await page.waitForFunction(()=>window.rebel?.state==='play',null,{timeout:150000,polling:500});
console.log(JSON.stringify(await page.evaluate(async()=>{
  const r=window.rebel,gl=r.renderer.getContext(),px=new Uint8Array(4),out={};
  r.go(0,0,1.7,30,-2);
  await new Promise(f=>setTimeout(f,1500));
  const time=()=>{const t=[];let last=performance.now();for (let i=0;i<24;i++) {r.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const n=performance.now();t.push(n-last);last=n;}t.sort((a,b)=>a-b);return +t[10].toFixed(1);};
  const without=(name,hide,show)=>{const base=time();hide();const v=time();show();out[name]=`${base} -> ${v}`;};
  const meshes=f=>{const list=[];r.scene.traverse(o=>{if (o.isMesh && f(o)) list.push(o);});return list;};
  const hideList=(name,f)=>{const list=meshes(f).filter(o=>o.visible);without(`${name} (${list.length})`,()=>list.forEach(o=>{o.visible=false;}),()=>list.forEach(o=>{o.visible=true;}));};
  hideList('horizon',o=>o.parent?.parent===r.horizon.root);
  const far=f=>o=>o.parent?.parent===r.horizon.root && f(o);
  for (const level of [0,1]) {
    const s=r.horizon.shared[level];
    hideList('far ribbon '+level,far(o=>o.material===s.ribbon));
    hideList('far blocks '+level,far(o=>o.material===s.block));
    hideList('far water '+level,far(o=>o.material===s.water));
    hideList('far terrain '+level,far(o=>o.renderOrder===4+level));
  }
  hideList('ground',o=>/^ground\.(ground)/.test(o.material.name));
  hideList('street',o=>/^ground\.(street|lot)/.test(o.material.name));
  hideList('building shells',o=>/^bldg/.test(o.userData.packet?.material ?? '') && o.userData.lod==='all');
  hideList('building near',o=>/^bldg/.test(o.userData.packet?.material ?? '') && o.userData.lod!=='all');
  hideList('vegetation',o=>{let q=o;while (q) {if (q===r.plants.group) return true;q=q.parent;}return false;});
  hideList('grass',o=>/^grass/.test(o.name));
  hideList('instanced',o=>o.isInstancedMesh);
  without('shadow draw',()=>{r.renderer.shadowMap.autoUpdate=false;},()=>{r.renderer.shadowMap.autoUpdate=true;});
  without('shadow lookups',()=>r.scene.traverse(o=>{if (o.receiveShadow) {o.userData.rs=1;o.receiveShadow=false;}}),()=>r.scene.traverse(o=>{if (o.userData.rs) o.receiveShadow=true;}));
  const env=r.scene.environment;
  without('environment',()=>{r.scene.environment=null;},()=>{r.scene.environment=env;});
  return out;
}),null,1));
await browser.close();await server.close();process.exit(0);
