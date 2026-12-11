// node work/t_st2.mjs <place> <corridorKey> <x> <z> [cls]
import {loadPlace} from './load.mjs';
import {buildPlan} from '../../src/gen/roads/kit/plan.js';
import {observe,stationCosts,parseKey} from '../../src/gen/roads/kit/solve.js';
const [place,key,X,Z,cls]=process.argv.slice(2);
const {ev,osm}=loadPlace(place);
const plan=buildPlan(ev,osm,{});
const c=plan.corridors.find(c=>c.id.includes(key));const A=c.A;
let s=0,bd=1e9;for (let t=0;t<A.len;t+=0.5) {const [x,z]=A.at(t);const d=Math.hypot(x-X,z-Z);if (d<bd) {bd=d;s=t;}}
const o=observe(ev,A,s);
console.log('s',s,'axis',A.at(s).slice(0,4).map(v=>v.toFixed(2)),'kerb',o.kerb);
console.log('peaks',o.peaks.map(p=>`${p.u.toFixed(2)}(q${p.q.toFixed(2)} f${p.fill.toFixed(2)} y${p.yel.toFixed(2)})`).join(' '));
console.log('ridges',o.ridges.map(r=>`${r.u.toFixed(2)}(${r.h.toFixed(2)})`).join(' '));
const m=stationCosts(o,cls||c.cls,()=>0);
for (const [k,v] of [...m.entries()].sort((a,b)=>a[1].c-b[1].c).slice(0,10)) {const p=parseKey(k);console.log(k,p.kind,`F${p.F.n}${p.F.l?'L':''}${p.F.r?'R':''} B${p.B.n}${p.B.l?'L':''}${p.B.r?'R':''}`,v.c.toFixed(2),v.xB,v.xF);}
for (const k of (process.env.WANT||'C|4|4').split(',')) {const v=m.get(k);console.log('want',k,v?v.c.toFixed(2):'-',v?.xB,v?.xF);}
