// Which files the national 1 m surveys lie in, by 10 km cell: public/assets/ground/surveys-<date>.json, read by src/data/survey-index.js.
// The service that knows (tnmaccess.nationalmap.gov) takes from one second to half a minute, or answers with an error; the files' own names say it all.
// node tools/elevation/surveys.mjs OUT.json        about three minutes, some 3,000 small requests
import {writeFileSync} from 'node:fs';
import {fromUrl} from 'geotiff';

const HOST='https://prd-tnm.s3.amazonaws.com/',ROOT='StagedProducts/Elevation/1m/Projects/';
const pause=ms=>new Promise(done=>setTimeout(done,ms));
async function patiently(work) {for (let i=0;;i++) try {return await work();} catch (error) {if (i>5) throw error;await pause(400*2**i);}}
async function pool(list,size,work) {let next=0;await Promise.all(Array.from({length:size},async()=>{while (next<list.length) await work(list[next++]);}));}
async function listing(query,tag) {
  const out=[];
  for (let more=null;;) {
    const text=await patiently(async()=>{
      const response=await fetch(HOST+'?'+new URLSearchParams({'list-type':'2',...query,...(more?{'continuation-token':more}:{})}),{signal:AbortSignal.timeout(20000)});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    });
    for (const m of text.matchAll(tag)) out.push(m[1]);
    more=/<NextContinuationToken>([^<]+)/.exec(text)?.[1]?.replaceAll('&amp;','&');
    if (!more) return out;
  }
}
const zoneOf=(project,file)=>patiently(async()=>(await (await fromUrl(`${HOST}${ROOT}${project}/TIFF/${file}`,{},AbortSignal.timeout(20000))).getImage()).getGeoKeys().ProjectedCSTypeGeoKey%100);

const projects=(await listing({prefix:ROOT,delimiter:'/'},/<CommonPrefixes><Prefix>([^<]+)/g)).map(p=>p.slice(ROOT.length,-1)).sort();
const rows=[],left=[];
await pool(projects,8,async project=>{
  const prefix=`${ROOT}${project}/TIFF/`,files=(await listing({prefix},/<Key>([^<]+\.tif)<\/Key>/g)).map(k=>k.slice(prefix.length)),kinds=new Map();
  for (const file of files) {
    const m=/^USGS_(1M_(\d+)|one_meter|1m)_x(\d+)y(\d+)_(.+)\.tif$/.exec(file);
    if (!m || m[5]!==project) {left.push(file);continue;}
    const list=kinds.get(m[1]) ?? kinds.set(m[1],[]).get(m[1]);
    list.push({file,x:+m[3],y:+m[4],zone:+m[2] || 0});
  }
  for (const [kind,list] of kinds) {
    if (list[0].zone) {rows.push([project,kind,list[0].zone,list]);continue;}
    // An older name does not say the zone. A survey that crosses into the next one has cells at the far end of the one (x about 75) and
    // the near end of the other (x about 25): split at the widest gap, each side asked for its own.
    list.sort((a,b)=>a.x-b.x);
    let cut=0,gap=1;
    for (let i=1;i<list.length;i++) if (list[i].x-list[i-1].x>gap) {gap=list[i].x-list[i-1].x;cut=i;}
    const parts=gap>8?[list.slice(0,cut),list.slice(cut)]:[list];
    for (const part of parts) {
      const zones=await Promise.all([part[0],part.at(-1)].map(f=>zoneOf(project,f.file)));
      if (zones[0]===zones[1]) {rows.push([project,kind,zones[0],part]);continue;}
      // Not told apart by their places: every file is asked.
      const asked=new Map();
      await pool(part,8,async f=>{const z=await zoneOf(project,f.file);(asked.get(z) ?? asked.set(z,[]).get(z)).push(f);});
      for (const [zone,some] of asked) rows.push([project,kind,zone,some]);
    }
  }
});
rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[2]-b[2]);
const surveys=rows.map(([project,kind,zone,list])=>{
  const x0=Math.min(...list.map(f=>f.x)),y0=Math.min(...list.map(f=>f.y)),wide=Math.max(...list.map(f=>f.x))-x0+1,high=Math.max(...list.map(f=>f.y))-y0+1,bits=Buffer.alloc(Math.ceil(wide*high/8));
  for (const f of list) {const i=(f.y-y0)*wide+f.x-x0;bits[i>>3]|=1<<(i&7);}
  return [project,kind,zone,x0,y0,wide,bits.toString('base64')];
});
writeFileSync(process.argv[2],JSON.stringify({made:new Date().toISOString().slice(0,10),source:HOST+ROOT,surveys}));
console.log(`${projects.length} surveys, ${rows.reduce((n,r)=>n+r[3].length,0)} files; names not understood: ${left.length} ${left.slice(0,5).join(' ')}`);
