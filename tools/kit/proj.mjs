// Project points onto the plan's corridor alignments: node tools/kit/proj.mjs <place> <tag> x,z [x,z ...]
import fs from 'node:fs';
import {Alignment} from '../../src/gen/roads/kit/align.js';
const [place,tag,...pts]=process.argv.slice(2);
const P=JSON.parse(fs.readFileSync(`work/k1/${place}/${tag}/plan.json`,'utf8'));
for (const q of pts) {
  const [x,z]=q.split(',').map(Number);
  for (const c of P.corridors) {
    const A=Alignment.fromRecord(c.align),[s,u,d]=A.project([x,z]);
    if (Math.abs(u)<25 && s>0 && s<A.len) console.log(q,c.id.split('#')[0],'s',s.toFixed(1),'u',u.toFixed(2));
  }
}
