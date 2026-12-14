// Offline snapshot of public OSM data via the University of Freiburg's QLever.
// Keep the source rows in work for inspection. Only the compact index is shipped.
import {writeFile,readFile,mkdir} from 'node:fs/promises';
import {extent,insidePolygon,withinUsCoverage} from '../src/data/geography.js';

await mkdir('work/disc',{recursive:true});
async function survey(key,value) {
  const file='work/disc/'+value+'.json';
  if (process.argv.includes('--cached')) return JSON.parse(await readFile(file,'utf8'));
  const query=`PREFIX k: <https://www.openstreetmap.org/wiki/Key:>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>
SELECT ?id ?wkt ?name ?ref ?par WHERE {
?id k:${key} "${value}" ; geo:hasGeometry/geo:asWKT ?wkt .
OPTIONAL { ?id k:name ?name }
OPTIONAL { ?id k:ref ?ref }
OPTIONAL { ?id k:par ?par }
}`;
  const r=await fetch('https://qlever.dev/api/osm-planet?query='+encodeURIComponent(query),{headers:{Accept:'application/sparql-results+json'}});
  if (!r.ok) throw new Error(await r.text());
  const {results,meta}=await r.json();
  if (meta['result-size-total']!==results.bindings.length) throw new Error('Incomplete survey');
  const rows=[];
  for (const row of results.bindings) {
    const pts=Array.from(row.wkt.value.matchAll(/(-?[\d.]+) (-?[\d.]+)/g),m=>[+m[1],+m[2]]);
    if (!pts.length || !pts.every(([lon,lat])=>withinUsCoverage(lat,lon))) continue;
    rows.push({id:row.id.value.split('/').slice(-2).join('/'),name:row.name?.value,ref:row.ref?.value,par:row.par?.value,pts});
  }
  await writeFile(file,JSON.stringify(rows));
  console.log(value,rows.length);
  return rows;
}
const sites=await survey('leisure','disc_golf_course'),holes=await survey('disc_golf','hole');

// State names and the US border from the Census Bureau's 2010 cartographic boundaries.
const boundaries='work/disc/states.json';
if (!process.argv.includes('--cached')) {
  const response=await fetch('https://eric.clst.org/assets/wiki/uploads/Stuff/gz_2010_us_040_00_500k.json');
  if (!response.ok) throw new Error('Missing Census boundaries');
  await writeFile(boundaries,await response.text());
}
const states=JSON.parse(await readFile(boundaries,'utf8')).features.flatMap(({geometry:g,properties:p})=>
  (g.type==='Polygon'?[g.coordinates]:g.coordinates).map(([outer,...holes])=>({outer,holes,box:extent(outer),name:p.NAME})));
function state([x,y]) {
  return states.find(p=>x>=p.box[0] && x<=p.box[2] && y>=p.box[1] && y<=p.box[3] && insidePolygon(x,y,p))?.name;
}
const centre=pts=>{const [w,s,e,n]=extent(pts);return [(w+e)/2,(s+n)/2].map(n=>+n.toFixed(6));};
const distance=([x,y],[u,v])=>111320*Math.hypot((x-u)*Math.cos(y*Math.PI/180),y-v);
const courses=sites.map(p=>({...p,at:centre(p.pts),layout:new Map()}));
for (const {pts,ref,par,name} of holes) {
  const number=Number(ref ?? name?.match(/(?:#|hole\s*)(\d+)$/i)?.[1]),a=pts[0],b=pts.at(-1),length=distance(a,b);
  if (!Number.isInteger(number) || number<1 || number>36 || length<12 || length>450) continue;
  let best=null,score=Infinity;
  for (const c of courses) {
    const d=distance(c.at,a);
    if (d>1200) continue;
    const within=c.pts.length>3 && [a,b].every(p=>insidePolygon(...p,{outer:c.pts,holes:[]}));
    if (!within && d>400) continue;
    const rank=d-(within?1500:0);
    if (rank<score) {score=rank;best=c;}
  }
  if (!best) continue;
  // Pick one tee per numbered hole. Do not invent missing numbers or join gaps.
  const existing=best.layout.get(number);
  if (!existing || length>existing.length) best.layout.set(number,{length,path:pts,par:/^[2-7]$/.test(par)?+par:null});
}
const index=[];
for (const {at:[lon,lat],name,layout,id,pts} of courses) {
  const region=state([lon,lat]);
  if (!region) continue;
  const routes=[];
  for (let n=1;n<=36 && layout.has(n);n++) {
    const {path,par}=layout.get(n);
    if (routes.length && distance(routes.at(-1).path.at(-1),path[0])>400) break;
    routes.push({path,par});
  }
  if (!name && !routes.length && pts.length===1) continue;
  index.push({name:name || 'Disc golf course',region,lon,lat,id,routes,...(!routes.length && pts.length>3?{outline:pts}:{})});
}
index.sort((a,b)=>b.routes.length-a.routes.length || a.id.localeCompare(b.id));
if (!index.some(c=>c.routes.length>=18)) throw new Error('No full rounds found');
await writeFile('public/disc-courses.json','[\n'+index.map(c=>JSON.stringify(c)).join(',\n')+'\n]\n');
console.log(index.length,'sites',index.reduce((n,c)=>n+c.routes.length,0),'holes');
for (const n of [1,3,9,18]) console.log(n+'+',index.filter(c=>c.routes.length>=n).length);
