// K1 harness: evidence -> plan -> area -> work/k1/<place>/kit/{kit.bin, zone.bin, plan.json}
//   node tools/kit/build.mjs <place> [tag]
import fs from 'fs';
import {loadPlace,ROOT} from './load.mjs';
import {buildPlan,describePlan} from '../../src/gen/roads/kit/plan.js';
import {assembleArea} from '../../src/gen/roads/kit/area.js';
import {triangulate} from '../../src/gen/roads/kit/geom.js';
import {NoEvidence} from '../../src/gen/roads/kit/runtime.js';
const place=process.argv[2],tag=process.argv[3]||'k1',TAGS=process.argv.includes('--tags');
const t0=Date.now();
const L=loadPlace(place),osm=L.osm,meta=L.meta,ev=TAGS?Object.assign(new NoEvidence(L.ev.N*L.ev.res),{N:L.ev.N,res:L.ev.res}):L.ev;
const plan=buildPlan(ev,osm,TAGS?{tags:true,noRefine:true,noTracks:true,noPieceRefine:true,localAlign:true}:{});
plan.osm=osm;
const t1=Date.now();
const area=assembleArea(plan,ev,TAGS?{tags:true}:{});
const t2=Date.now();
const out=`${ROOT}work/k1/${place}/${tag}`;fs.mkdirSync(out,{recursive:true});
const rec=[];
for (const [code,polys] of Object.entries(area.codes)) for (const t of triangulate(polys)) rec.push(...t,+code);
fs.writeFileSync(`${out}/kit.bin`,Buffer.from(new Float32Array(rec).buffer));
const zr=[];for (const t of triangulate(area.zone)) zr.push(...t);
fs.writeFileSync(`${out}/zone.bin`,Buffer.from(new Float32Array(zr).buffer));
const strip=c=>({id:c.id,name:c.name,cls:c.cls,align:c.A.toRecord(),describe:c.A.describe(),pieces:c.pieces.map(p=>({s0:+p.s0.toFixed(1),s1:+p.s1.toFixed(1),kind:p.kind,xB:p.xB,xF:p.xF,F:p.F,B:p.B,fallback:p.fallback})),junctions:c.junctions});
fs.writeFileSync(`${out}/plan.json`,JSON.stringify({place,corridors:plan.corridors.map(strip),
  junctions:area.jns.map(j=>({id:j.id,control:j.control,legs:j.legs.map(l=>({cor:l.cor.id,dir:l.dir,sJ:+l.sJ.toFixed(2),throat:+l.throat.toFixed(2),xw:l.xw,bar:l.bar})),corners:j.corners.map(c=>({R:c.R,da:+c.da.toFixed(2),db:+c.db.toFixed(2)}))})),
  lines:area.lineRuns.map(r=>({id:r.id,kind:r.kind,colour:r.colour,n:r.n,phase:r.phase}))},null,1));
fs.writeFileSync(`${out}/plan.txt`,describePlan(plan)+'\n'+plan.log.join('\n'));
console.log(describePlan(plan));
console.log(`plan ${t1-t0} ms, area ${t2-t1} ms, ${rec.length/7} tris -> ${out}`);
