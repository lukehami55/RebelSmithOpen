// How far a standing foot moves, in centimetres: node tools/creature/slide.mjs [out.json]
// The ball of each foot, from the moment its sole lies flat until it is lifted, over two minutes of walking at each speed.
import {readFileSync,writeFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Rig} from '../../src/sim/monster/creature/rig.js';
import {createMotion} from '../../src/sim/monster/creature/motion.js';

const file=readFileSync(new URL('../../public/assets/game/creature.glb',import.meta.url)),json=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString()),skin=json.skins[0],parent={},at={};
json.nodes.forEach((n,i)=>n.children?.forEach(c=>{parent[c]=i;}));
const bones=skin.joints.map(i=>{const p=parent[i];at[i]=json.nodes[i].translation.map((v,k)=>v+(at[p]?.[k] ?? 0));return {name:json.nodes[i].name,parent:p===undefined?null:json.nodes[p].name,at:at[i]};});
const GROUND={flat:()=>0,uneven:(x,z)=>z*.12+Math.sin(x*.07)*Math.cos(z*.09)*2},rows=[];
for (const [name,ground] of Object.entries(GROUND)) for (const speed of [3,6.5,10]) for (const spin of [0,.05]) {
  const rig=new Rig(bones),motion=createMotion(rig,{step() {},strike() {},land() {}}),want={x:0,z:0,yaw:0},slides=[],held={};
  let sink=0;
  motion.place(0,0,0,ground);
  for (let k=0;k<120*60;k++) {
    want.yaw+=spin/60;want.x+=Math.sin(want.yaw)*speed/60;want.z+=Math.cos(want.yaw)*speed/60;
    motion.update(1/60,want);
    if (k<300) continue;
    ['L','R'].forEach((m,i)=>{
      const f=motion.gait.feet[i],p=rig.carry(new Vector3(),'foot'+m,i?-9.4:9.4,.1,3.4).add(motion.origin);
      if (f.swing>=0 || f.since<.22) {if (held[m]) slides.push(held[m].far);held[m]=null;return;}
      held[m]??={p,far:0};
      held[m].far=Math.max(held[m].far,Math.hypot(p.x-held[m].p.x,p.z-held[m].p.z)*100);sink=Math.max(sink,(ground(p.x,p.z)-p.y)*100);
    });
  }
  slides.sort((a,b)=>a-b);
  rows.push({ground:name,speed,spin,steps:slides.length,median:+slides[slides.length>>1].toFixed(1),worst:+slides.at(-1).toFixed(1),sink:+sink.toFixed(1)});
}
console.table(rows);
if (process.argv[2]) writeFileSync(process.argv[2],JSON.stringify(rows,null,1));
