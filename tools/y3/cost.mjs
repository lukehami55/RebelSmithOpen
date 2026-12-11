// GPU cost of the roads-y3 layers, A/B inside one page: the main render pass is wrapped in a GPU timer query and the layer
// under test is shown and hidden in alternating blocks of frames (same view, same traffic, same tiles).
//   node tools/y3/cost.mjs [--places basslake,nwblvd] [--look islands,wear] [--blocks 12] [--frames 30] [--nobuild]
import {mkdir,writeFile} from 'node:fs/promises';
import {session,open,pose,still,PLACES} from './shoot.mjs';
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const out={};
const s=await session();
try {
  for (const place of arg('places','basslake,nwblvd,zachary').split(',')) {
    const {page,P}=await open(s,place,{look:arg('look','islands,wear')});
    for (const view of ['driver','drone']) {
      await pose(page,P,P.poses[view]);
      await still(page,1500);
      const r=await page.evaluate(async ({blocks,frames,aa})=>{
        const R=window.rebel,gl=R.renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
        if (!ext) return {error:'no timer query'};
        const layer=[];
        R.scene.traverse(o=>{if (o.isMesh && o.userData.packet?.material==='wear') layer.push(o);});
        const tris=layer.reduce((n,o)=>n+(o.geometry.index?.count ?? 0)/3,0);
        if (aa) layer.length=0; // A/A: the same alternation with nothing switched, for the noise floor
        const view=R.view,orig=view.render;
        let on=true;const pending=[],times={on:[],off:[]};
        // After each real frame: draw the layer alone K times into the same depth (its true overdraw and depth test), then the same
        // with nothing shown; the difference over K is the layer's own GPU time, free of whatever else the GPU is doing.
        const K=8,renderer=R.renderer;
        view.render=function(...a) {
          const res=orig.apply(this,a);
          const shown=[];
          R.scene.traverse(o=>{if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible) {shown.push(o);o.visible=false;}});
          const auto=renderer.autoClear,shadows=renderer.shadowMap.autoUpdate;
          renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;
          for (const state of [true,false]) {
            for (const o of layer) o.visible=state;
            const q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
            for (let k=0;k<K;k++) renderer.render(R.scene,R.camera);
            gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push({q,on:state,K});
          }
          renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadows;
          for (const o of shown) o.visible=true;
          for (const o of layer) o.visible=true;
          return res;
        };
        const poll=()=>{
          while (pending.length) {
            const {q,on:o,K:kk}=pending[0];
            if (!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)) break;
            if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) times[o?'on':'off'].push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6/kk);
            gl.deleteQuery(q);pending.shift();
          }
        };
        const frame=()=>new Promise(r=>requestAnimationFrame(()=>{poll();r();}));
        const calls={};
        for (let b=0;b<blocks*2;b++) {
          for (let f=0;f<frames;f++) {await frame();calls[on?'on':'off']=R.renderer.info.render.calls;}
        }
        for (let f=0;f<10;f++) await frame();
        view.render=orig;for (const o of layer) o.visible=true;
        const st=a=>{const v=[...a].sort((x,y)=>x-y),q=p=>v[Math.min(v.length-1,Math.floor(p*v.length))];return {n:v.length,median:+q(.5).toFixed(3),p90:+q(.9).toFixed(3),mean:+(v.reduce((x,y)=>x+y,0)/v.length).toFixed(3)};};
        const n=Math.min(times.on.length,times.off.length),pair=Array.from({length:n},(_,i)=>times.on[i]-times.off[i]);
        return {meshes:layer.length,triangles:tris,calls,on:st(times.on),off:st(times.off),pairs:st(pair)};
      },{blocks:Number(arg('blocks','12')),frames:Number(arg('frames','30')),aa:process.argv.includes('--aa')});
      if (r.on) r.delta={median:+(r.on.median-r.off.median).toFixed(3),mean:+(r.on.mean-r.off.mean).toFixed(3)};
      out[`${place}-${view}`]=r;
      console.log(place,view,JSON.stringify(r));
    }
    await page.close();
  }
} finally {await s.close();}
await mkdir('work/y3',{recursive:true});
await writeFile(`work/y3/cost-${arg('gpu','nvidia')}.json`,JSON.stringify(out,null,1));
