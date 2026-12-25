import test from 'node:test';
import assert from 'node:assert/strict';
import {PALM} from './palms.js';
import {FORM_SIZE,PALMS,SPECIES,palmOf,paletteFor,sizeOf} from './species.js';
import {buildForm} from './forms.js';
import {rng} from '../../core/rng.js';

test('every palm form is a stem several times as tall as its crown is wide, at the size the plans use',()=>{
  assert.deepEqual([...PALMS].sort(),Object.keys(PALM).sort());
  for (const form of PALMS) {
    const {near}=buildForm(form),[H,R]=FORM_SIZE[form],P=near.position;
    let top=0,low=Infinity;const reach=[];
    for (let i=0;i<P.length;i+=3) {
      top=Math.max(top,P[i+1]);
      if (near.data[i/3*4+3]>0) {low=Math.min(low,P[i+1]);reach.push(Math.hypot(P[i],P[i+2]));}
    }
    reach.sort((a,b)=>a-b);
    assert.ok(Math.abs(top-H)<.12*H,`${form} top ${top}`);
    assert.ok(reach[Math.floor(reach.length*.8)]<R*1.15 && reach.at(-1)>R*.9,`${form} reach ${reach.at(-1)}`);
    assert.ok(low>H*.35,`${form} is bare to ${low}`);
    assert.ok(near.triangles<1100,`${form} ${near.triangles}`);
  }
});
test('a measured height picks a palm that grows so tall, and a street does not stunt one',()=>{
  const palms=paletteFor({biome:'florida',lat:25.8,lon:-80.2}).palms,random=rng(5);
  let short=0;
  for (let i=0;i<400;i++) if (SPECIES[palmOf(palms,19,random)][4]<17) short++;
  assert.ok(short<40,`${short}`);
  const heights=Array.from({length:200},()=>sizeOf('fan',2,null,random,{limit:7}).height);
  assert.ok(Math.min(...heights)>=8 && Math.max(...heights)<=25);
  assert.equal(sizeOf('royal',3,18.5,random).height,18.5);
  for (const s of ['fan','desertfan','sabal','queen','royal','date','coconut']) {const q=sizeOf(s,9,10,random,{span:9}),[H,R]=FORM_SIZE[q.form];assert.ok(q.scaleXZ<2 && q.radius<R*2,`${s}`);}
});
