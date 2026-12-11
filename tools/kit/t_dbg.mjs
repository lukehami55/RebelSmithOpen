// Debug overlay: per station evidence (peaks, ridges, kerbs) and the chosen section's boundaries.
import fs from 'fs';
import {loadPlace} from './load.mjs';
import {buildPlan} from '../../src/gen/roads/kit/plan.js';
import {observe} from '../../src/gen/roads/kit/solve.js';
import {sampleCorridor} from '../../src/gen/roads/kit/render.js';
const [place,key]=process.argv.slice(2);
const {ev,osm}=loadPlace(place);
const plan=buildPlan(ev,osm,{});
const c=plan.corridors.find(c=>c.id.includes(key));
const S=sampleCorridor(c,c.s0,c.s1);
const pts=[],lines=[];
for (let s=c.s0;s<=c.s1;s+=2) {
  const o=observe(ev,c.A,s);
  for (const p of o.peaks) pts.push({p:c.A.off(s,p.u),col:p.yel>0.3?[255,160,0]:p.fill>0.6?[255,255,255]:[160,160,255],r:p.q>0.5?2:1});
  for (const r of o.ridges) pts.push({p:c.A.off(s,r.u),col:[0,255,255],r:1});
  if (o.kerb) {pts.push({p:c.A.off(s,o.kerb.kL),col:[255,0,0],r:1});pts.push({p:c.A.off(s,o.kerb.kR),col:[255,0,0],r:1});}
}
const bl=(f)=>S.rows.map(r=>c.A.off(r.s,f(r)));
for (let k=0;k<7;k++) {lines.push({pts:bl(r=>r.bF[k]),col:k===0?[255,0,255]:k===6?[255,60,60]:[0,255,0]});lines.push({pts:bl(r=>r.bB[k]),col:k===0?[255,0,255]:k===6?[255,60,60]:[0,255,0]});}
lines.push({pts:bl(r=>0),col:[90,90,255]});
fs.writeFileSync('work/k1/dbg.json',JSON.stringify({lines,points:pts}));
