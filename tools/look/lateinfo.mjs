// node tools/look/lateinfo.mjs route2.json: for tiles that pass within 250 m, per build and pass: asked, shown, came within 150 m.
import {readFileSync} from 'node:fs';
const q=(a,f)=>{a=a.filter(Number.isFinite).sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)*f)]:NaN;};
for (const r of JSON.parse(readFileSync(process.argv[2],'utf8'))) {
  const f=r.result?.flight ?? r.flight,t=f.tiles.filter(x=>x.least<250 && (x.near===null || x.near>0.5));
  const late=t.filter(x=>x.first==null || x.first<0 || x.first>(x.near ?? x.view));
  const make=t.filter(x=>x.first>0 && x.asked!=null).map(x=>x.first-x.asked);
  const row=x=>`${x.key}@${x.least}m asked ${x.asked?.toFixed?.(1)} shown ${x.first?.toFixed?.(1) ?? '-'} near ${x.near?.toFixed?.(1)}`;
  console.log(`${r.dist} ${r.pass}: ${t.length} tiles <250 m, late ${late.length}; asked->shown p50 ${q(make,.5).toFixed(1)} p90 ${q(make,.9).toFixed(1)} s; asked before near by p50 ${q(t.map(x=>(x.near ?? x.view)-(x.asked ?? NaN)),.5).toFixed(1)} s`);
  if (process.argv.includes('--list')) for (const x of late.slice(0,12)) console.log('   ',row(x));
}
