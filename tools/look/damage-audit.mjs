// The damage test: every class of object the kits generate at some places, against gunfire, a rocket, a car and fire.
//   node tools/look/damage-audit.mjs --sites playground,fuel --out DIR --dist DIR --nobuild [--baseline DIR/damage.json]
// Writes DIR/damage.json and damage.md: does it respond, is its body gone with it, is anything left in the air, is it
// heard, and is it still gone when its tile has left and come back.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {arg,launch,openGame} from './lib.mjs';
import {installDamage} from './damage-page.js';

const out=resolve(arg('out','work/damage'));
await mkdir(out,{recursive:true});
const all=JSON.parse(await readFile(new URL('./verify-sites.json',import.meta.url))).sites;
const sites=arg('at','')?{[arg('name','spot')]:{at:arg('at').split(',').map(Number)}}:Object.fromEntries(Object.entries(all).filter(([k,v])=>arg('sites','playground').split(',').some(q=>q===k || v.tags?.includes(q))));
const session=await launch({gpu:arg('gpu','nvidia')}),rows={},notes={};
for (const [name,site] of Object.entries(sites)) {
  const {page,logs}=await openGame(session,site.at,{query:'quality=balanced&radius='+arg('radius','384')});
  await page.evaluate(`(${installDamage.toString()})()`);
  const result=await page.evaluate(async limit=>{
    const D=window.damage,r=window.rebel,rows={},classes=D.classes(330);
    r.game.setPaused(true);
    for (let k=0;k<400 && r.game.world.solids.pending;k++) r.game.world.solids.update(0,0,true);
    const used=[],gone=[];
    const names=[...classes.keys()].sort((a,b)=>a.startsWith('body building')-b.startsWith('body building') || a.startsWith('mesh')-b.startsWith('mesh'));
    const started=performance.now();
    for (const cls of names) {
      if (/body (car|poolwall)|utility\.cover|lot\.accessible|lot\.arrow/.test(cls) || performance.now()-started>limit) continue;
      // Objects first at distances where nothing has been blown up yet.
      const list=classes.get(cls).map(q=>({q,d:Math.hypot(q.x-(r.home?.x ?? 0),q.z-(r.home?.z ?? 0))})).sort((a,b)=>a.d-b.d).map(o=>o.q),row=rows[cls]={count:list.length,tests:{}};
      for (const weapon of ['gun','car','fire','rocket']) {
        const q=list.find(s=>D.still(s) && !used.some(u=>Math.hypot(u[0]-s.x,u[1]-s.z)<(weapon==='rocket'?11:8)));
        if (!q) {row.tests[weapon]=null;continue;}
        used.push([q.x,q.z]);
        try {
          const t=D.test(q,weapon);
          row.tests[weapon]={broke:t.broke,hurt:t.hurt,fired:t.fired,floating:t.floating.length,hanging:t.floating.slice(0,5),heard:t.heard.length>0,body:t.after.empty<=t.before.empty,at:[+q.x.toFixed(1),+q.z.toFixed(1)]};
          if (t.broke) gone.push({cls,weapon,x:q.x,y:q.y,z:q.z,after:t.after});
        } catch (error) {row.tests[weapon]={error:String(error.stack ?? error).slice(0,300)};}
      }
    }
    const back=await D.reload();
    let kept=0;
    const lost=[];
    for (const s of gone) {
      const now=D.census(s.x,s.y,s.z);
      if (now.pieces<=s.after.pieces && now.tris<=s.after.tris*1.02+2 && now.bodies<=s.after.bodies) kept++; else {lost.push({cls:s.cls,weapon:s.weapon,was:s.after,now});rows[s.cls].lost=(rows[s.cls].lost ?? 0)+1;}
      rows[s.cls].kept=(rows[s.cls].kept ?? 0)+1;
    }
    return {rows,back,kept,of:gone.length,lost,state:r.game.destruct.state()};
  },Number(arg('limit','420'))*1000);
  for (const [cls,row] of Object.entries(result.rows)) {
    const o=rows[cls] ??= {count:0,tests:{},kept:0,lost:0,sites:[]};
    o.count+=row.count;o.sites.push(name);o.kept+=row.kept ?? 0;o.lost+=row.lost ?? 0;
    for (const [w,t] of Object.entries(row.tests)) if (t) (o.tests[w] ??=[]).push(t);
  }
  notes[name]={reload:result.back,kept:result.kept,of:result.of,lost:result.lost.slice(0,30),state:result.state,logs:[...logs].slice(0,12)};
  console.log(name,JSON.stringify(notes[name]).slice(0,600));
  await page.close();
}
await session.close();
const word=list=>{
  if (!list?.length) return '';
  if (list.some(t=>t.error)) return 'error';
  const broke=list.filter(t=>t.broke).length,hurt=list.filter(t=>t.hurt && !t.broke).length;
  return broke?`breaks${broke<list.length?` ${broke}/${list.length}`:''}`:hurt?'hurt':list.every(t=>!t.fired)?'n/a':'**no**';
};
const lines=['| class | n | gun | car | rocket | fire | floats | body cleared | heard | stays |','|---|---|---|---|---|---|---|---|---|---|'];
let silent=0,float=0,ghost=0,dead={gun:0,car:0,rocket:0,fire:0},tested={gun:0,car:0,rocket:0,fire:0};
for (const [cls,o] of Object.entries(rows).sort(([a],[b])=>a<b?-1:1)) {
  const t=Object.values(o.tests).flat().filter(q=>!q.error),broke=t.filter(q=>q.broke),fl=t.reduce((s,q)=>s+q.floating,0),gh=broke.filter(q=>!q.body).length;
  for (const w of Object.keys(dead)) if (o.tests[w]?.length) {tested[w]++;if (!o.tests[w].some(q=>q.broke || q.hurt)) dead[w]++;}
  if (fl) float++;
  if (gh) ghost++;
  const heard=broke.filter(q=>q.heard).length;
  if (broke.length && !heard) silent++;
  lines.push(`| ${cls} | ${o.count} | ${word(o.tests.gun)} | ${word(o.tests.car)} | ${word(o.tests.rocket)} | ${word(o.tests.fire)} | ${fl || ''} | ${broke.length?`${broke.length-gh}/${broke.length}`:''} | ${broke.length?`${heard}/${broke.length}`:''} | ${o.kept?`${o.kept-o.lost}/${o.kept}`:''} |`);
}
const sum={classes:Object.keys(rows).length,noResponse:dead,tested,classesWithFloating:float,classesWithGhostBody:ghost,silent,kept:Object.values(notes).reduce((s,n)=>s+n.kept,0),broken:Object.values(notes).reduce((s,n)=>s+n.of,0)};
await writeFile(out+'/damage.json',JSON.stringify({sum,rows,notes},null,1));
await writeFile(out+'/damage.md',`${JSON.stringify(sum)}\n\n${lines.join('\n')}\n`);
console.log(JSON.stringify(sum));
process.exit(0);
