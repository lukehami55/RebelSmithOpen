// Grid-independent late tiles for STRAIGHT routes (route.mjs / route2.mjs / speed.mjs json).
// The two builds lay their 256 m tiles on different grids (published: from the address; new: a fixed lattice), so "within 150 m"
// takes in one side row (published, ~20-40 m off) or two (new, ~90-170 m off). Here a tile is late if it was not shown by the time the
// path came within R of it, for R = 250 m: both builds' side rows on both sides are then inside the test.
// t_R comes from the recorded near (150 m) / view (400 m) times and the tile's least distance, on a straight path at constant speed.
// node tools/look/band.mjs FILE.json [--R 250] [--route iowa]
import {readFileSync} from 'node:fs';
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const R=Number(arg('R','250')),only=arg('route','');
const runs=JSON.parse(readFileSync(process.argv[2],'utf8'));
const rows={};
for (const x of runs) {
  if (only && x.route!==only) continue;
  if (x.route==='highway') continue; // a road, not straight
  const f=x.result.flight,v=x.speed ?? f.speed;
  let tiles=0,late=0,lateS=0;
  for (const t of f.tiles) {
    const d=t.least;
    if (d>=R) continue;
    let tR;
    if (d<150 && t.near!==null) tR=t.near-(Math.sqrt(R*R-d*d)-Math.sqrt(150*150-d*d))/v;
    else if (t.view!==null) tR=t.view+(Math.sqrt(400*400-d*d)-Math.sqrt(R*R-d*d))/v;
    else continue;
    if (!(tR>0.01)) continue; // already within R at the start
    tiles++;
    const shown=(t.first===undefined || t.first===null)?f.seconds+5:t.first;
    if (shown>tR) {late++;lateS+=shown-tR;}
  }
  const k=`${x.route ?? x.place} ${v} ${x.dist}`;
  (rows[k] ??=[]).push(`${late}/${tiles}${late?` (${lateS.toFixed(0)} s)`:''}`);
}
console.log(`late within ${R} m (sum of seconds late), per pass:`);
for (const [k,v] of Object.entries(rows)) console.log(`  ${k.padEnd(22)} ${v.join('  ')}`);
