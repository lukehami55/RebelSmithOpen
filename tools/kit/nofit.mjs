// The ledger's "no piece fit" list for a toured place: runs the kit on every tile input the tour dumped
// (work/k1/tour/<place>-blocks/*.json) and counts what the kit met and has no standard piece for, or left to the game.
// node tools/kit/nofit.mjs <place> [...]   -> work/k1/tour/<place>-nofit.json + a summary line per kind
import fs from 'node:fs';
import {kitBlock} from '../../src/gen/roads/kit/runtime.js';
for (const place of process.argv.slice(2)) {
  const dir=`work/k1/tour/${place}-blocks`,all=[];let ms=0,n=0;
  for (const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort()) {
    const I=JSON.parse(fs.readFileSync(`${dir}/${f}`,'utf8'));const t=performance.now();
    const R=kitBlock(I);ms+=performance.now()-t;n++;all.push(...R.nofit.map(x=>({...x,tile:f.slice(0,-5)})));
  }
  const by={};for (const x of all) {const k=x.what.replace(/\d+ vs lanes \d+/,'N vs lanes M');(by[k] ??= []).push(x);}
  fs.writeFileSync(`work/k1/tour/${place}-nofit.json`,JSON.stringify(all,null,1));
  console.log(`${place}: ${n} tiles, node mean ${(ms/n).toFixed(0)} ms/tile; no piece fit:`,Object.entries(by).sort((a,b)=>b[1].length-a[1].length).map(([k,v])=>`${k} x${v.length}`).join('; ')||'none');
}
