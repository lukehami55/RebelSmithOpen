// Truth lines on a corridor: node tools/kit/truthon.mjs <place@epoch> <tag> <corridor-substring> [s0 s1]
import fs from 'node:fs';
import {Alignment} from '../../src/gen/roads/kit/align.js';
const [tagp,tag,sub,a,b]=process.argv.slice(2),place=tagp.split('@')[0];
const T=JSON.parse(fs.readFileSync(`../roads-t2/tools/truth/labels/v2/${tagp}.json`,'utf8'));
const P=JSON.parse(fs.readFileSync(`work/k1/${place}/${tag}/plan.json`,'utf8'));
const c=P.corridors.find(c=>c.id.includes(sub)),A=Alignment.fromRecord(c.align);
const s0=+(a??0),s1=+(b??A.len);
for (const o of T.objects) {
  if (!/line|bar/.test(o.type||'')) continue;
  const pts=[];for (const r of o.runs||[]) {if (r.line) pts.push(...r.line);for (const d of r.dashes||[]) pts.push(...d);}
  if (o.line) pts.push(...o.line);
  const pr=pts.map(p=>A.project(p)).filter(q=>Math.abs(q[1])<20 && q[0]>=s0 && q[0]<=s1);
  if (pr.length<2) continue;
  const ss=pr.map(q=>q[0]),us=pr.map(q=>q[1]);
  console.log(o.id,o.type,o.colour,o.pattern,'s',Math.min(...ss).toFixed(0)+'-'+Math.max(...ss).toFixed(0),'u',(us.reduce((x,y)=>x+y,0)/us.length).toFixed(2),'±',(Math.max(...us)-Math.min(...us)).toFixed(1));
}
