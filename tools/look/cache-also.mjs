import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

export async function cacheAlso(context,also) {
  if (also) await context.route(url=>/^https/.test(url.protocol),async route=>{
    try {
      const request=route.request(),headers=await request.allHeaders(),key=createHash('sha1').update(request.url()+'|'+(headers.range ?? '')).digest('hex'),path=`${also}/${key.slice(0,2)}/${key}`;
      const meta=JSON.parse(await readFile(path+'.json','utf8'));
      await route.fulfill({status:meta.status,headers:meta.headers,body:await readFile(path)});
    } catch {await route.fallback().catch(()=>{});}
  });
}
