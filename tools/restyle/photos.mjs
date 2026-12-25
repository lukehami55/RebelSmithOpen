// The photographs of the test places, as the public Mapillary viewer shows them. For comparison only: none goes into training or the game.
import {browser,arg} from './common.mjs';import {writeFileSync,mkdirSync,readFileSync,existsSync} from 'node:fs';
import {VectorTile} from '@mapbox/vector-tile';import Pbf from 'pbf';
const A=JSON.parse(readFileSync(arg('list','places.json'))),out='../ref/photos';mkdirSync(out,{recursive:true});
const b=await browser(),ua=(await (await b.newBrowserCDPSession()).send('Browser.getVersion')).userAgent.replace('HeadlessChrome','Chrome');
const c=await b.newContext({viewport:{width:1600,height:950},userAgent:ua,locale:'en-US'});
const M=(a,b)=>111320*Math.hypot(a.lat-b.lat,(a.lon-b.lon)*Math.cos(a.lat*Math.PI/180));
async function near(at,R) {
  const p=await c.newPage(),all=new Map(),wait=[];
  p.on('response',r=>{const m=new URL(r.url()).pathname.match(/\/maps\/vtp\/mly2\/2\/(\d+)\/(\d+)\/(\d+)/);if (!m) return;wait.push((async()=>{
    const [,z,x,y]=m.map(Number),l=new VectorTile(new Pbf(await r.body())).layers.image;if (!l) return;
    for (let i=0;i<l.length;i++) {const f=l.feature(i),g=f.toGeoJSON(x,y,z);if (g.geometry.type!=='Point') continue;const q=g.properties,[lon,lat]=g.geometry.coordinates,e={id:String(q.id),lat,lon,h:q.compass_angle,t:q.captured_at,pano:q.is_pano,q:+q.quality_score||0};e.d=M(at,e);if (e.d<R) all.set(e.id,e);}
  })().catch(()=>{}));});
  await p.goto(`https://www.mapillary.com/app/?lat=${at.lat}&lng=${at.lon}&z=17`,{waitUntil:'domcontentloaded'});await p.waitForTimeout(6500);await Promise.all(wait);await p.close();
  return [...all.values()];
}
async function take(id,name) {
  const p=await c.newPage();let big=null,meta=[];const w=[],all=new Map();
  p.on('response',r=>{const u=r.url();if (/fbcdn\.net\/m1/.test(u)) w.push(r.body().then(x=>{all.set(u.split('?')[0],x);}).catch(()=>{}));if (/graphql/.test(u)) w.push(r.text().then(t=>{if (t.includes(id)) meta.push(t);}).catch(()=>{}));});
  await p.goto(`https://www.mapillary.com/app/?pKey=${id}&focus=photo&z=17`,{waitUntil:'domcontentloaded'});await p.waitForTimeout(9000);await Promise.all(w);
  const text=await p.locator('body').innerText().catch(()=>'');await p.close();
  // The photograph itself, by the address its own record names; the page shows other pictures too.
  for (const t of meta) {const i=t.indexOf(`"id":"${id}"`),m=t.slice(i).match(/"thumb":\{[^}]*?"url":"([^"?]+)/);if (i>=0 && m) big ??=all.get(m[1].replaceAll('\\/','/')) ?? null;}
  if (big) writeFileSync(`${out}/${name}.jpg`,big);
  writeFileSync(`${out}/${name}.meta.json`,JSON.stringify({id,by:text.match(/(?:Image by|by)\s*\n?\s*(\S+)/)?.[1] ?? null,meta}));
  return big?.length;
}
const want=arg('only','').split(',').filter(Boolean);
for (const [k,a] of Object.entries(A)) {
  if (want.length && !want.includes(k)) continue;
  try {
    const at={lat:a.at[0],lon:a.at[1]};let list=await near(at,a.t?80:4000);const n=list.length;
    if (a.t) list=list.sort((x,y)=>Math.abs(x.t-a.t)-Math.abs(y.t-a.t)).slice(0,1);
    else list=list.filter(e=>{const h=((e.t/3600000+e.lon/15)%24+24)%24;return !e.pano && e.q>.55 && h>9.5 && h<17 && e.t>Date.UTC(2018,0);}).map(e=>({...e,r:Number(BigInt(e.id)*7919n%1000003n)})).sort((x,y)=>x.r-y.r).filter((e,i,l)=>l.findIndex(o=>M(o,e)<250)===i).slice(0,+arg('n','3'));
    console.log(k,n,'images');
    for (const [i,e] of list.entries()) {const name=k+(a.t?'':'_'+i),l=await take(e.id,name);writeFileSync(`${out}/${name}.json`,JSON.stringify(e));console.log(' ',name,l,JSON.stringify(e),new Date(e.t).toISOString());}
  } catch (e) {console.log(k,'failed',e.message.split('\n')[0]);}
}
await b.close();
