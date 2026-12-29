// node tools/motion/learn.mjs <folder of the CMU takes as BVH> : writes src/game/character/steps.js, the walks and runs the figures use.
// Takes: Carnegie Mellon University Motion Capture Database (mocap.cs.cmu.edu), BVH conversion by B. Hahne; free for all uses, commercial
// products included. What is kept is the average cycle of each group of takes as a short series of waves, not the takes.
import fs from 'node:fs';
import {CHANNELS as RAW,N,climbsOf,cyclesOf,mean} from './cycles.mjs';
const dir=process.argv[2],WAVES=10,D=180/Math.PI;
const CHANNELS=RAW.filter(c=>!['ty','tz'].includes(c));
// A wave that swaps sides every half cycle, or comes twice in one.
const ODD=new Set(['px','pyaw','proll','cyaw','croll','hyaw','hroll']),EVEN=new Set(['py','pz','ppitch','cpitch','hpitch']);
const r=(s,a,b)=>Array.from({length:b-a+1},(_,i)=>`${s}_${String(a+i).padStart(2,'0')}`);
const W35=r('35',1,12),W07=[...r('07',1,3),...r('07',6,8)],B08=[...r('08',1,3),...r('08',5,10)],B16=r('16',21,26),B07=r('07',9,11);
// down: when the heel meets the ground, after the foot is farthest ahead; duty: share of the cycle it stays there.
const GROUPS={
  slow:{takes:r('16',11,16),down:.02,duty:.62},
  walk:{takes:[...W35,...W07],down:.015,duty:.6},
  brisk:{takes:[...B08,...B16,...B07],down:.015,duty:.585},
  jog:{takes:r('16',35,40),down:.045,duty:.325},
  run:{takes:[...r('35',17,26),...r('09',1,11)],down:.06,duty:.31},
  easy:{takes:W35,down:.015,duty:.6},
  loose:{takes:W07,down:.015,duty:.6},
  quick:{takes:B08,down:.015,duty:.585},
};
/** Row at any phase, between the kept ones. */
const at=(rows,u,c)=>{const t=(u-Math.floor(u))*N,i=Math.floor(t),w=t-i;return rows[i%N][c]*(1-w)+rows[(i+1)%N][c]*w;};
const shift=(rows,by)=>rows.map((_,k)=>Object.fromEntries(CHANNELS.map(c=>[c,at(rows,k/N+by,c)])));
function sprint(run) {
  // Nobody was recorded at 6.6 m/s. A sprint is the run with what sprinting changes, as published (Mann & Hagy 1980; Novacheck 1998; Schache
  // et al. 2014): a quarter of the cycle on the ground, thigh to 60 degrees and more, heel to the seat (knee past 115), about 200 steps a minute.
  const duty=.245,warp=u=>u<duty?u/duty*run.duty:run.duty+(u-duty)/(1-duty)*(1-run.duty),rows=[];
  for (let k=0;k<N;k++) {
    const u=k/N,w=warp(u),o=Object.fromEntries(CHANNELS.map(c=>[c,at(run.row,w,c)]));
    const far=Math.hypot(o.ay,o.az),knee=2*Math.acos(Math.min(1,far)),thigh=Math.atan2(o.az,-o.ay)+knee/2;
    const T=thigh>.1?.1+(thigh-.1)*1.72:.1+(thigh-.1)*1.12,K=knee>.8?.8+(knee-.8)*1.24:knee,len=Math.cos(K/2),a=T-K/2;
    o.ay=-len*Math.cos(a);o.az=len*Math.sin(a);
    const mid=.5*(at(run.row,w,'uz')+at(run.row,w+.5,'uz'));
    // Arms: the hand from the hip to the chin, the elbow open behind.
    const swing=Math.atan2(o.uz,-o.uy),m=Math.atan2(mid,.92),S=m-.05+(swing-m)*2.05;
    const bend=Math.acos(Math.max(-1,Math.min(1,o.ux*o.fx+o.uy*o.fy+o.uz*o.fz)))+.12*Math.cos((swing-m)*2);
    o.uy=-Math.cos(S);o.uz=Math.sin(S);o.fy=-Math.cos(S+bend);o.fz=Math.sin(S+bend);
    for (const c of ['pyaw','cyaw']) o[c]*=1.15;
    o.cpitch+=.1;o.ppitch+=.05;rows.push(o);
  }
  return {v:6.6,leg:run.leg,time:.602,stride:6.6*.602/run.leg,duty,row:rows};
}
const made={};
for (const [name,g] of Object.entries(GROUPS)) {
  const all=g.takes.flatMap(t=>cyclesOf(`${dir}/${t}.bvh`)),mid=all.map(a=>a.v).sort((a,b)=>a-b)[all.length>>1],m=mean(all,a=>Math.abs(a.v/mid-1)<.15);
  made[name]={...m,duty:g.duty,row:shift(m.row,g.down)};
}
// The figures stand with level hips and eyes; the markers sat a little differently on each body.
const avg=(m,c)=>m.row.reduce((a,o)=>a+o[c],0)/N;
for (const m of Object.values(made)) {
  // Knees too: straight where a walker's is (4 degrees), 14 for a runner's.
  const knee=o=>2*Math.acos(Math.min(1,Math.hypot(o.ay,o.az))),bent=Math.min(...m.row.slice(0,Math.round(m.duty*N)).map(knee)),off=Math.max(0,Math.min(.17,bent-(m.duty<.5?.24:.07)));
  for (const o of m.row) {const k=knee(o),fade=m.duty<.5?Math.max(0,Math.min(1,(1.5-k)/.6)):1,K=Math.max(.02,k-off*fade),a=Math.atan2(o.az,-o.ay)+k/2-off*fade/2-K/2,l=Math.cos(K/2);o.ay=-l*Math.cos(a);o.az=l*Math.sin(a);}
  const flat=Math.min(...m.row.slice(Math.round(m.duty*.25*N),Math.round(m.duty*.5*N)).map(o=>o.foot)),head=avg(m,'hpitch'),run=m.duty<.5;
  const pelvis=run?avg(m,'ppitch')-.09:avg(m,'ppitch')-.02,chest=avg(m,'cpitch')-(run?.13:.045);
  for (const o of m.row) {o.foot-=flat;o.hpitch-=head;o.ppitch-=pelvis;o.cpitch-=chest;}
}
made.sprint=sprint(made.run);
// Up and down a stair, a foot a tread, told from the line of the stair: only steps from tread to tread, not those off the floor.
const STAIRS=[...r('13',35,38),...r('14',21,23)];
for (const [name,way,duty,early] of [['up',1,.63,-.02],['down',-1,.6,-.03]]) {
  const all=STAIRS.flatMap(t=>climbsOf(`${dir}/${t}.bvh`,way)).filter(c=>c.time<2.1 && (way<0 || Math.hypot(c.row[0].ay+c.slope*c.row[0].az,c.row[0].az)<.86)),m=mean(all);
  const row=shift(m.row,early),of=c=>row.reduce((a,o)=>a+o[c],0)/N,flat=Math.min(...row.slice(Math.round(.25*N),Math.round(.4*N)).map(o=>o.foot)),less={ppitch:of('ppitch')-(way>0?.09:.03),cpitch:of('cpitch')-(way>0?.13:.05),hpitch:of('hpitch'),foot:flat};
  for (const o of row) for (const c in less) o[c]-=less[c];
  made[name]={...m,duty,row};console.log(name,all.length,'steps, slope',(all.reduce((a,c)=>a+c.slope,0)/all.length).toFixed(2));
}
const fit=(row,c)=>{ // mean, then a cosine and a sine a wave
  const out=[row.reduce((a,o)=>a+o[c],0)/N];
  for (let h=1;h<=WAVES;h++) {let a=0,b=0;const skip=ODD.has(c)?h%2===0:EVEN.has(c)?h%2===1:false;
    if (!skip) row.forEach((o,k)=>{a+=o[c]*Math.cos(2*Math.PI*h*k/N);b+=o[c]*Math.sin(2*Math.PI*h*k/N);});
    out.push(2*a/N,2*b/N);}
  if (ODD.has(c)) out[0]=0;
  if (c==='py' || c==='pz') out[0]=0;
  return out;
};
let text='// Made by tools/motion/learn.mjs: do not edit. Average steps from the CMU Motion Capture Database (mocap.cs.cmu.edu; created with funding\n// from NSF EIA-0196217). Each channel: its mean, then a cosine and a sine for each of the waves, as 16 bit numbers of 1/8192.\n';
text+=`export const WAVES=${WAVES},CHANNELS=${JSON.stringify(CHANNELS)};\n/** v: metres a second; time: seconds of two steps; stride: metres of two steps for a leg of one metre; duty: share of it a foot is down. */\nexport const STEPS_DATA={\n`;
for (const [name,m] of Object.entries(made)) {
  const w=CHANNELS.flatMap(c=>fit(m.row,c)),b=Buffer.alloc(w.length*2);w.forEach((x,i)=>b.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(x*8192))),i*2));
  text+=`  ${name}:{v:${m.v.toFixed(3)},time:${m.time.toFixed(3)},stride:${m.stride.toFixed(3)},duty:${m.duty},waves:'${b.toString('base64')}'},\n`;
  const polar=m.row.map(o=>{const f=Math.min(1,Math.hypot(o.ay,o.az)),k=2*Math.acos(f);return [(Math.atan2(o.az,-o.ay)+k/2)*D,k*D];});
  console.log(name.padEnd(7),'v',m.v.toFixed(2),'steps/min',(120/m.time).toFixed(0),'stride',m.stride.toFixed(2),'thigh',Math.min(...polar.map(p=>p[0])).toFixed(0),Math.max(...polar.map(p=>p[0])).toFixed(0),'knee',polar[0][1].toFixed(0),'stance',Math.max(...polar.slice(0,Math.round(m.duty*.6*N)).map(p=>p[1])).toFixed(0),'swing',Math.max(...polar.map(p=>p[1])).toFixed(0));
}
fs.writeFileSync(new URL('../../src/game/character/steps.js',import.meta.url),text+'};\n');
console.log((text.length/1024).toFixed(1)+' KB');
