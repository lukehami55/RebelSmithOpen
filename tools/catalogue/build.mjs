// Builds one self-contained catalogue page: node tools/catalogue/build.mjs [--out work/catalogue] [--only id,id] [--nothumbs]
// Also audits every entry: a preview that throws, names an unknown kind or ignores an option is reported.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];},flag=n=>process.argv.includes('--'+n);
const out=resolve(arg('out','work/catalogue'));
await mkdir(out,{recursive:true});
// Pieces dissolve by distance in the game; on the bench they must not.
const still={name:'still',setup(b) {b.onLoad({filter:/render[\\/]instancer\.js$/},async({path})=>{
  const s=await readFile(path,'utf8');
  return {contents:s.replace('export function withDissolve(material,range) {','export function withDissolve(material,range) {return material;'),loader:'js'};
});}};
// --entries FILE: another list in place of src/catalogue/index.js (the game's own shelves).
const swap={name:'swap',setup(b) {if (arg('entries','')) b.onLoad({filter:/catalogue[\\/]index\.js$/},async({path})=>/existing/.test(path)?null:{contents:await readFile(resolve(arg('entries')),'utf8'),resolveDir:resolve('src/catalogue'),loader:'js'});}};
const {outputFiles}=await build({entryPoints:['tools/catalogue/ui.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022',plugins:[still,swap],logLevel:'error',define:{'import.meta.url':'document.baseURI','import.meta.env.BASE_URL':'"./"'}});
const js=outputFiles[0].text.replace(/<\/script/gi,'<\\/script'),css=await readFile('tools/catalogue/page.css','utf8');
const assets={};
for (const n of ['bark-color.jpg','bark-normal.jpg']) assets[n]='data:image/jpeg;base64,'+(await readFile('public/assets/vegetation/'+n)).toString('base64');
const page=(thumbs,dead={})=>`<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RebelSmith build kits</title><style>${css}</style></head><body><div id="kit"></div><script>window.THUMBS=${JSON.stringify(thumbs)};window.DEAD=${JSON.stringify(dead)};window.ASSETS=${JSON.stringify(assets)}</script><script>${js}</script></body></html>`;
await writeFile(`${out}/bare.html`,page({}));
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const tab=await browser.newPage({viewport:{width:728,height:900}}),errors=[];
tab.on('console',m=>{if (m.type()==='error') errors.push(m.text().slice(0,300));});
tab.on('pageerror',e=>errors.push('page: '+String(e.stack).slice(0,400)));
await tab.goto(pathToFileURL(`${out}/bare.html`).href);
await tab.waitForFunction(()=>window.catalogue,null,{timeout:30000});
const only=arg('only','')?.split(',').filter(Boolean) ?? [];
const ids=await tab.evaluate(()=>window.catalogue.entries.map(e=>e.id)),thumbs={},report={};
const dupes=ids.filter((id,i)=>ids.indexOf(id)!==i);
for (const id of ids.filter(id=>!only.length || only.some(o=>id.startsWith(o)))) {
  report[id]=await tab.evaluate(async({id,shot})=>{
    const c=window.catalogue,e=c.entries.find(q=>q.id===id);
    if (!e.preview) return {none:true,options:(e.options ?? []).length};
    const out={options:(e.options ?? []).length,dead:[],bad:[]};
    try {
      const base=c.defaults(e);
      if (shot) {
        if (!window.shotStage) {const canvas=document.createElement('canvas');window.shotCanvas=canvas;window.shotStage=c.createStage(canvas,{size:1});window.shotStage.renderer.setClearColor('#cfd8da',1);}
        const s=window.shotStage;
        s.resize(320,240);
        const made=await s.show(e.preview(base));
        s.frame();s.render(1);s.render(1);
        const small=document.createElement('canvas');small.width=208;small.height=156;
        const g=small.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(window.shotCanvas,0,0,208,156);
        // An option must be seen to change the picture, from two sides, with the camera held still.
        const gl=s.renderer.getContext(),W=160,H=120,pix=async v=>{
          await s.show(e.preview(v));
          const px=[];
          for (const d of [[.62,.42,1],[-.8,.55,-.7]]) {s.renderer.setSize(W,H,false);s.camera.aspect=W/H;s.look(d);s.render(1);const a=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);px.push(a);}
          return px;
        };
        s.hold();
        const first=await pix(base),first2=await pix(base);
        const diff=(p,q)=>{let n=0;for (let k=0;k<p.length;k++) for (let i=0;i<p[k].length;i+=4) if (Math.abs(p[k][i]-q[k][i])+Math.abs(p[k][i+1]-q[k][i+1])+Math.abs(p[k][i+2]-q[k][i+2])>10) n++;return n;};
        const floor=diff(first,first2);
        for (const o of e.options ?? []) {
          const tries=o.type==='range'?[o.min,o.max]:o.type==='toggle'?[!base[o.key]]:(o.choices ?? []).map(q=>q.value).filter(v=>v!==base[o.key]);
          let best=0;
          for (const v of tries) {try {best=Math.max(best,diff(first,await pix({...base,[o.key]:v})));} catch (x) {out.bad.push(`${o.key}=${v}: ${x.message}`);}if (best>floor+40) break;}
          if (best<=floor+3) out.dead.push(o.key);
        }
        s.release();
        Object.assign(out,{thumb:small.toDataURL('image/webp',.74),triangles:made.triangles,pieces:made.pieces,missing:made.missing,size:made.box.max.toArray().map((v,i)=>Math.round((v-made.box.min.toArray()[i])*100)/100)});
      }
    } catch (x) {out.error=String(x.stack).slice(0,400);}
    return out;
  },{id,shot:!flag('nothumbs')});
  if (report[id].thumb) {thumbs[id]=report[id].thumb;delete report[id].thumb;}
}
await browser.close();
const dead=Object.fromEntries(Object.entries(report).filter(r=>r[1].dead?.length).map(([id,r])=>[id,r.dead]));
const html=page(thumbs,dead);
await writeFile(`${out}/index.html`,html);
await writeFile(`${out}/report.json`,JSON.stringify({dupes,errors:[...new Set(errors)],report},null,1));
const rows=Object.entries(report);
console.log(`${ids.length} entries, ${rows.filter(r=>r[1].none).length} without a model, page ${(html.length/1e6).toFixed(2)} MB`);
console.log('duplicates',dupes.join(' ') || 'none');
for (const [id,r] of rows) if (r.error || r.missing?.length || r.dead?.length || r.bad?.length) console.log(id,r.error ?? '',r.missing?.length?`missing ${r.missing}`:'',r.dead?.length?`dead ${r.dead}`:'',r.bad?.length?`bad ${r.bad}`:'');
for (const e of [...new Set(errors)].slice(0,10)) console.log('console:',e);
