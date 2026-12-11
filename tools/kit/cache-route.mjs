// HTTP cache for headless game runs (shared with tools/kit/shoot.mjs's copy): data-source requests are answered from
// work/http-cache or the sibling worktrees' caches, and new answers are kept.
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
const RS=process.env.REBELSMITH_ROOT ?? resolve('..');   // the folder that holds the worktrees
const SOURCES=/nationalmap\.gov|arcgis\.com|overturemaps|openfreemap|elevation-tiles-prod|prd-tnm|usgs-lidar|entwine|panoramax|scinet\.usda|source\.coop/;
const SHARED=['roads-y3','pass4','roads-a','RebelSmithOpen','roads-x7','roads-l','roads-p','rel6','merge'].map(d=>`${RS}/${d}/work/http-cache`);
export async function cacheRoutes(context,own=resolve('work/http-cache')) {
  const stats={hits:0,misses:0};
  await context.route(url=>SOURCES.test(url.host),async route=>{
    const request=route.request();
    if (request.method()!=='GET') return route.continue();
    let headers;
    try {headers=await request.allHeaders();} catch {return;}
    const key=createHash('sha1').update(request.url()+'|'+(headers.range ?? '')).digest('hex');
    for (const dir of [own,...SHARED]) {
      const path=`${dir}/${key.slice(0,2)}/${key}`;
      try {const meta=JSON.parse(await readFile(path+'.json','utf8')),body=await readFile(path);stats.hits++;return await route.fulfill({status:meta.status,headers:meta.headers,body});} catch {/* not there */}
    }
    try {
      const response=await route.fetch({timeout:60000}),body=await response.body(),kept={...response.headers()};
      for (const k of ['content-encoding','content-length','transfer-encoding','connection']) delete kept[k];
      kept['access-control-allow-origin']='*';kept['access-control-expose-headers']='*';
      stats.misses++;
      if (response.status()===200 || response.status()===206) {
        const path=`${own}/${key.slice(0,2)}/${key}`;
        await mkdir(`${own}/${key.slice(0,2)}`,{recursive:true});
        const temp=path+'.'+process.pid+Math.random().toString(36).slice(2);
        await writeFile(temp,body);await rename(temp,path).catch(()=>{});
        await writeFile(path+'.json',JSON.stringify({url:request.url(),range:headers.range,status:response.status(),headers:kept}));
      }
      await route.fulfill({status:response.status(),headers:kept,body});
    } catch {await route.abort().catch(()=>{});}
  });
  return stats;
}
