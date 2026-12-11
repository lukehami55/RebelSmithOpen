import fs from 'fs';
import {buildNetwork} from '../../src/gen/roads/kit/network.js';
import {fitAlignment} from '../../src/gen/roads/kit/align.js';
import {classOf} from '../../src/gen/roads/kit/standards.js';
const place=process.argv[2];
const osm=JSON.parse(fs.readFileSync(`work/k1/${place}/ev/osm.json`));
const ev=JSON.parse(fs.readFileSync(`work/k1/${place}/ev/ev.json`));
const net=buildNetwork(osm,{bbox:[-60,-60,ev.size+60,ev.size+60]});
for (const c of net.corridors) {
  const t0=Date.now();
  const A=fitAlignment(c.pts,null,{mph:classOf(c.cls).mph});
  console.log(c.id,c.cls,c.pts.length,c.parts.map(p=>`${p.dual?'D':p.oneway?'1':'2'}[${p.s0.toFixed(0)}-${p.s1.toFixed(0)}]`).join(' '),'|',A.describe(),'rms',A.rms.toFixed(2),Date.now()-t0,'ms');
}
for (const j of net.junctions) console.log(j.id,j.control,j.recs.map(r=>r.kind).join(','));
