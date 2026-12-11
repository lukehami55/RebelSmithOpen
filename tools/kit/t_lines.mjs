import {loadPlace} from './load.mjs';
import {buildPlan} from '../../src/gen/roads/kit/plan.js';
import {sampleCorridor,corridorLines} from '../../src/gen/roads/kit/render.js';
const {ev,osm}=loadPlace(process.argv[2]||'nwblvd');
const plan=buildPlan(ev,osm,{});
const c=plan.corridors.find(c=>c.id.includes(process.argv[3]||'northwest'));
const S=sampleCorridor(c,c.s0,c.s1);
for (const L of corridorLines(c,S,c.s0,c.s1)) console.log(L.id,L.kind,L.colour,L.pts[0][0].toFixed(1),'..',L.pts[L.pts.length-1][0].toFixed(1),'u',L.pts[0][1].toFixed(2),L.pts[L.pts.length-1][1].toFixed(2));
for (const s of [125,135,150,170,190]) {const r=S.rows.find(r=>Math.abs(r.s-s)<0.3);console.log(s,r.sec.kind,JSON.stringify(r.sec.B),[...r.sec.changing].join(','),r.bB.map(v=>v.toFixed(2)).join(' '));}
