import fs from 'fs';
import {loadPlace} from './load.mjs';
import {buildNetwork} from '../../src/gen/roads/kit/network.js';
import {fitAlignment} from '../../src/gen/roads/kit/align.js';
import {refineAlignment} from '../../src/gen/roads/kit/solve.js';
const {ev,osm}=loadPlace(process.argv[2]);
const net=buildNetwork(osm,{bbox:[-60,-60,280,280]});
const cor=net.corridors.find(c=>c.id.includes(process.argv[3]||'northwest'));
const A0=fitAlignment(cor.pts,null,{mph:45});
const tg=[];global.K1TARGETS=tg;
const A=refineAlignment(ev,A0,45,[]);
console.log('A0',A0.describe(),'A',A.describe(),A.rms);
const samp=(A)=>{const o=[];for (let s=0;s<=A.len;s+=1) o.push(A.at(s).slice(0,2));return o;};
fs.writeFileSync('work/k1/dbg.json',JSON.stringify({lines:[{pts:cor.pts,col:[255,255,0]},{pts:samp(A0),col:[0,255,0]},{pts:samp(A),col:[255,0,0],w:2}],
  points:tg.map(t=>({p:t.p,col:t.kind==='island'?[0,255,255]:t.kind==='yellow'?[255,128,0]:[255,0,255],r:3}))}));
