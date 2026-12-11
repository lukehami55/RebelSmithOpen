// K1 round 4 harness for the runtime kit (src/gen/roads/kit/runtime.js) on block inputs dumped from the game
// (tools/kit/dump-inputs.mjs): per-block cost, and the seam test.
//   node tools/kit/tiled.mjs <place> [--order] [--only bx,bz]
// Seam test: for every pair of neighbouring blocks, both blocks' records inside the shared strip (the boundary +-EDGE m,
// along the common edge) must be the same: pavement clipped to the strip (mm vertices, as rings sorted canonically) and
// paint triangles whose centroid lies in the strip. --order also builds every block a second time in reverse order and
// requires byte-identical records (no state carried between blocks).
import fs from 'fs';
import {kitBlock,EDGE} from '../../src/gen/roads/kit/runtime.js';
import {BLOCK} from '../../src/gen/streets2/block.js';
import * as clip from '../../src/gen/ground/clip.js';

const place=process.argv[2],dir=`work/k1/blocks/${place}`;
const only=(()=>{const i=process.argv.indexOf('--only');return i<0?null:process.argv[i+1];})();
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.json') && (!only || f===only+'.json')).sort();
let inputs=files.map(f=>JSON.parse(fs.readFileSync(`${dir}/${f}`)));
// --split: block inputs (512 m) as the game's tiles make them (256 m + the same halo); each tile its own window
// as in the game, a tile's points are the map's points within 64 m of it (pooled from every dumped block)
const pool=k=>{const m=new Map();for (const I of inputs) for (const p of I[k] ?? []) m.set(JSON.stringify(p),p);return [...m.values()];};
const ALL={signals:pool('signals'),stops:pool('stops'),xnodes:(()=>{const m=new Map();for (const I of inputs) for (const c of I.xnodes ?? []) m.set(JSON.stringify(c.p),c);return [...m.values()];})(),rail:pool('rail'),crossings:(()=>{const m=new Map();for (const I of inputs) for (const c of I.crossings) m.set(String(c.id),c);return [...m.values()];})()};
if (process.argv.includes('--split')) inputs=inputs.filter(I=>!I.core || I.core===BLOCK).flatMap(I=>[0,1].flatMap(i=>[0,1].map(j=>{
  const H=160,tx=I.bx*2+i,tz=I.bz*2+j,X0=tx*256-H,Z0=tz*256-H,size=256+2*H,box=[X0,Z0,X0+size,Z0+size];
  const inBox=p=>p[0]>=box[0] && p[0]<=box[2] && p[1]>=box[1] && p[1]<=box[3];
  const inPad=p=>p[0]>=tx*256-64 && p[0]<=tx*256+320 && p[1]>=tz*256-64 && p[1]<=tz*256+320;
  return {...I,bx:tx,bz:tz,core:256,halo:H,X0,Z0,size,roads:I.roads.filter(r=>r.points.some(inBox) || r.points.some((p,k)=>k && clip.rectRegion && segBox(r.points[k-1],p,box))),
    signals:ALL.signals.filter(inPad),stops:ALL.stops.filter(inPad),xnodes:ALL.xnodes.filter(c=>inPad(c.p)),rail:ALL.rail.filter(inPad),crossings:ALL.crossings.filter(c=>c.points.some(inPad))};
})));
// --wide: each tile reads its map points over its whole window, as the game does since round 6 (data/vectors.js
// kitPoints: the tile's wide fetch), pooled from every dumped tile
if (process.argv.includes('--wide')) inputs=inputs.map(I=>{const inW=p=>p[0]>=I.X0 && p[0]<=I.X0+I.size && p[1]>=I.Z0 && p[1]<=I.Z0+I.size,ord=(a,b)=>a[0]-b[0] || a[1]-b[1];
  return {...I,signals:ALL.signals.filter(inW).sort(ord),stops:ALL.stops.filter(inW).sort(ord),xnodes:ALL.xnodes.filter(c=>inW(c.p)).sort((a,b)=>ord(a.p,b.p))};});
function segBox(a,b,[x0,z0,x1,z1]) {return Math.max(a[0],b[0])>=x0 && Math.min(a[0],b[0])<=x1 && Math.max(a[1],b[1])>=z0 && Math.min(a[1],b[1])<=z1;}
const UNIT=inputs[0]?.core ?? BLOCK;
if (process.argv.includes('--dump')) {fs.mkdirSync(`${dir}-tiles`,{recursive:true});for (const I of inputs) fs.writeFileSync(`${dir}-tiles/${I.bx},${I.bz}.json`,JSON.stringify(I));}
const recs=new Map(),times=[];
const run=list=>{const out=new Map();for (const I of list) {const t=performance.now();const r=kitBlock(I);times.push({b:I.bx+','+I.bz,ms:performance.now()-t,roads:I.roads.length,...r.ms});delete r.plan;delete r.area;out.set(`${I.bx},${I.bz}`,r);}return out;};
const first=run(inputs);
for (const [k,v] of first) recs.set(k,v);
times.sort((a,b)=>b.ms-a.ms);
const tot=times.reduce((s,t)=>s+t.ms,0);
console.log(`${UNIT===BLOCK?'blocks':'tiles'} ${times.length}, total ${(tot/1000).toFixed(1)} s, mean ${(tot/times.length).toFixed(0)} ms, worst ${times.slice(0,3).map(t=>`${t.b} ${t.ms.toFixed(0)} ms (plan ${t.plan}, area ${t.area}, ${t.roads} roads)`).join('; ')}`);

const canon=region=>clip.toPolygons(region).map(p=>[p.outer,...p.holes].map(r=>r[0]?.X!=null?clip.fromRing(r):r).map(r=>{
  const s=r.map(([x,z])=>`${x.toFixed(3)},${z.toFixed(3)}`);let k=0;for (let i=1;i<s.length;i++) if (s[i]<s[k]) k=i;return s.slice(k).concat(s.slice(0,k)).join(' ');
}).join(' | ')).sort();
function strip(r,box) {
  const P=clip.intersect(clip.polygonRegion(r.pave),clip.rectRegion(box));
  const tri=[];for (const T of [r.white,r.yellow]) for (let i=0;i<T.length;i+=6) {
    const x=(T[i]+T[i+2]+T[i+4])/3,z=(T[i+1]+T[i+3]+T[i+5])/3;
    if (x>=box[0] && x<box[2] && z>=box[1] && z<box[3]) tri.push(Array.from(T.slice(i,i+6),v=>v.toFixed(3)).join(','));
  }
  return {pave:canon(P),paint:tri.sort()};
}
let pairs=0,same=0;const bad=[],jogs=[];
for (const [k,a] of recs) {
  const [bx,bz]=k.split(',').map(Number);
  for (const [dx,dz] of [[1,0],[0,1]]) {
    const b=recs.get(`${bx+dx},${bz+dz}`);if (!b) continue;
    const box=dx?[(bx+1)*UNIT-EDGE+1,bz*UNIT+1,(bx+1)*UNIT+EDGE-1,(bz+1)*UNIT-1]:[bx*UNIT+1,(bz+1)*UNIT-EDGE+1,(bx+1)*UNIT-1,(bz+1)*UNIT+EDGE-1];
    const A=strip(a,box),B=strip(b,box);pairs++;
    const pe=JSON.stringify(A.pave)===JSON.stringify(B.pave),te=JSON.stringify(A.paint)===JSON.stringify(B.paint);
    // visible jog: on the seam line and on lines 2 m either side of it, the covered intervals of each surface (white,
    // yellow paint: the union of its triangles' cuts; pavement and islands: even-odd over their rings); every interval end
    // is matched to the nearest end in the other tile (triangulation and polygon splitting do not count, geometry does)
    const lo=(dx?bz:bx)*UNIT,hi=lo+UNIT;
    const ivs=(r,line)=>{
      const cut=(p,q)=>{const ca=dx?p[0]-line:p[1]-line,cb=dx?q[0]-line:q[1]-line;/* half-open: a vertex on the line counts once */ if ((ca<0)===(cb<0)) return null;const t=ca/(ca-cb);return dx?p[1]+(q[1]-p[1])*t:p[0]+(q[0]-p[0])*t;};
      const merge=I=>{I.sort((x,y)=>x[0]-y[0]);const o=[];for (const v of I) {if (o.length && v[0]<=o.at(-1)[1]+0.001) o.at(-1)[1]=Math.max(o.at(-1)[1],v[1]);else o.push([...v]);}return o.filter(v=>v[1]-v[0]>=0.01);};   // a zero-length touch (a nose tip grazing the line) is no interval
      const out={};
      for (const [n,T] of [['w',r.white],['y',r.yellow]]) {const I=[];for (let i=0;i<T.length;i+=6) {const c=[];for (let e=0;e<3;e++) {const v=cut([T[i+2*e],T[i+2*e+1]],[T[i+(2*e+2)%6],T[i+(2*e+3)%6]]);if (v!=null) c.push(v);}
        if (c.length>=2) I.push([Math.min(...c),Math.max(...c)]);}out[n]=merge(I);}
      for (const [n,S] of [['p',r.pave],['i',r.islands||[]]]) {const I=[];for (const P of S) {const c=[];for (const ring of [P.outer,...P.holes]) for (let k=0;k<ring.length;k++) {const v=cut(ring[k],ring[(k+1)%ring.length]);if (v!=null) c.push(v);}
        c.sort((x,y)=>x-y);for (let k=0;k+1<c.length;k+=2) I.push([c[k],c[k+1]]);}out[n]=merge(I);}
      for (const n in out) out[n]=out[n].map(([a,b])=>[Math.max(a,lo),Math.min(b,hi)]).filter(([a,b])=>b-a>0.01);
      return out;};
    let jog=0;
    for (const off of [-2,0,2]) {const line=(dx?(bx+1)*UNIT:(bz+1)*UNIT)+off,IA=ivs(a,line),IB=ivs(b,line);
      for (const n of ['w','y','p','i']) {
        // an interval end's jog is the distance to the nearest end in the other tile, at most the interval's own length
        // (a piece present in one tile only is a difference of its own size, not of the distance to the next piece)
        const ends=I=>I.flatMap(([a,b])=>[[a,b-a],[b,b-a]]).filter(([v])=>v>lo+0.02 && v<hi-0.02);
        const ea=ends(IA[n]),eb=ends(IB[n]);
        for (const [X,Y] of [[ea,eb],[eb,ea]]) for (const [v,len] of X) {let d=len;for (const [w] of Y) d=Math.min(d,Math.abs(v-w));jog=Math.max(jog,d);}
      }}
    jogs.push(jog);if (jog>0.02) bad.push(`JOG ${(jog*100).toFixed(1)} cm at ${k} | ${bx+dx},${bz+dz}`);
    if (pe && te) same++;
    else {
      const sa=new Set(A.paint),sb=new Set(B.paint);
      bad.push(`${k} | ${bx+dx},${bz+dz}: pave ${pe?'same':`differs (${A.pave.length} vs ${B.pave.length} polys)`}, paint ${te?'same':`${A.paint.filter(x=>!sb.has(x)).length}+${B.paint.filter(x=>!sa.has(x)).length} of ${A.paint.length}/${B.paint.length} tris differ`}`);
    }
  }
}
jogs.sort((x,y)=>x-y);
const hist=[[0,0.02],[0.02,0.1],[0.1,0.5],[0.5,1e9]].map(([a,b])=>jogs.filter(j=>j>=a && j<b).length);
console.log(`seams ${pairs}, identical ${same}; worst jog where paint/pavement cross the seam: median ${(100*(jogs[jogs.length>>1]??0)).toFixed(1)} cm, max ${(100*(jogs.at(-1)??0)).toFixed(1)} cm, under 2 cm ${jogs.filter(j=>j<0.02).length}/${jogs.length}; histogram <2 cm ${hist[0]}, 2-10 cm ${hist[1]}, 10-50 cm ${hist[2]}, >50 cm ${hist[3]}`);
const jv=b=>b.startsWith('JOG')?-parseFloat(b.slice(4)):0;
for (const b of bad.sort((x,y)=>jv(x)-jv(y)).slice(0,14)) console.log('  ',b);
if (process.argv.includes('--order')) {
  const again=run(inputs.slice().reverse());let diff=0;
  for (const [k,v] of again) if (JSON.stringify({...v,ms:0,log:0})!==JSON.stringify({...recs.get(k),ms:0,log:0})) diff++;
  console.log(`order test: ${again.size} blocks rebuilt in reverse order, ${diff} differ`);
}
fs.writeFileSync(`${dir}/../${place}-records.json`,JSON.stringify([...recs].map(([k,v])=>({k,core:v.core,zone:v.zone,pave:v.pave,islands:v.islands,white:Array.from(v.white),yellow:Array.from(v.yellow)}))));
