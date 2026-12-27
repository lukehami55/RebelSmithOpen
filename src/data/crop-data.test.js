import test from 'node:test';
import assert from 'node:assert/strict';
import {computeWorldOrigin} from './geography.js';
import {CropSource,majority,readSurvey,waitFor} from './crop-data.js';
import {abortableDelay} from './requests.js';

const field={outer:[[0,0],[640,0],[640,320],[0,320]],holes:[],box:[0,0,640,320]};
test('labels are counted over the whole field, and one unknown label makes the field unknown',()=>{
  assert.deepEqual(majority(field,x=>x<400?1:5),{crop:'corn',share:1});
  const half=majority(field,x=>x<256?5:176);
  assert.equal(half.crop,'soybean');assert.ok(half.share>.35 && half.share<.45);
  assert.equal(majority(field,x=>x>600?-1:1),null);
});
test('cancelling a tile during field discovery also handles every pending label rejection',async()=>{
  const crops=new CropSource(),controller=new AbortController(),labels=[];
  crops.cover=async()=>({farmed:true});
  crops.labelBlock=(i,j,origin,signal)=>{
    labels.push([i,j]);
    return abortableDelay(5000,signal);
  };
  crops.boundaries=async()=>{
    queueMicrotask(()=>controller.abort());
    await abortableDelay(5000,controller.signal);
  };
  const tile={bounds:[768,0,1024,256],vectors:{}};
  await assert.rejects(crops.evidence(tile,controller.signal),error=>error===controller.signal.reason);
  assert.deepEqual(labels,[[0,0],[1,0]]);
  // Leave a turn for node:test to report any orphaned rejections.
  await new Promise(setImmediate);
});
test('an early label error still reaches a tile that finishes field discovery',async()=>{
  const crops=new CropSource(),failure=new Error('label read failed');
  crops.cover=async()=>({farmed:true});
  crops.labelBlock=async()=>{throw failure;};
  crops.boundaries=async()=>{await new Promise(setImmediate);return {fields:[],lost:false};};
  const tile={bounds:[0,0,256,256],vectors:{}};
  await assert.rejects(crops.evidence(tile,new AbortController().signal),error=>error===failure);
});
test('a service that does not answer leaves fields unknown and never holds a tile back or throws',async()=>{
  const {fetch}=globalThis;
  globalThis.fetch=async()=>{throw new TypeError('down');};
  try {
    const map={theme:async()=>({tiles:[{land_cover:[{tags:{subtype:'crop'},geo:[-90,-180,90,180]}],land_use:[]}]}),range:async()=>{throw new TypeError('down');}};
    const crops=new CropSource(map,{coarse:async()=>null},{wholeShapes:async()=>new Map()}),origin=computeWorldOrigin(42,-93,'');
    const out=await crops.evidence({bounds:[0,0,256,256],origin,vectors:{farmland:[{id:'a',...field}]}},new AbortController().signal);
    assert.deepEqual(out.boundaries,[]);
    assert.equal(out.cdl.of(field),null);
  } finally {globalThis.fetch=fetch;}
});

test('crop labels are asked by year, and an empty block or the test pattern of the service is no survey',async()=>{
  const requests=[];
  const old=Uint8Array.of(75,75,69,75),empty=new Uint8Array(4);
  const retry=await readSurvey(async suffix=>{requests.push(suffix);return requests.length>1?old:empty;});
  assert.equal(retry,old);
  assert.deepEqual(requests,['&time=1672531200000','&time=1640995200000']);
  const partial=Uint8Array.of(0,0,111,0);
  assert.equal(await readSurvey(async suffix=>{assert.equal(suffix,'&time=1672531200000');return partial;}),partial);
  assert.equal(await readSurvey(async()=>empty),null);
  const pattern=Uint8Array.from({length:128*128},(_,k)=>((k%128)/25+Math.floor(k/128)/25|0)%2?254:1);
  assert.equal(await readSurvey(async()=>pattern),null);
  const corn=new Uint8Array(16).fill(1),barley=Uint8Array.of(1,254,254,121);
  assert.equal(await readSurvey(async()=>corn),corn);
  assert.equal(await readSurvey(async()=>barley),barley);
  assert.deepEqual(majority(field,x=>x<480?75:69),{crop:'orchard',orchardCode:75,share:1,woodyShare:.75});
});
test('woods ask for the land cover where nothing is farmed, and only for that',async()=>{
  const crops=new CropSource();
  crops.cover=async()=>({farmed:false,wooded:true});
  crops.labelBlock=async i=>i?null:new Uint8Array(128*128).fill(142);
  crops.boundaries=async()=>assert.fail('no fields here');
  const out=await crops.evidence({bounds:[700,0,956,256],origin:computeWorldOrigin(40,-105),vectors:{}},new AbortController().signal);
  assert.equal(out.cdl,null);
  assert.ok(out.evergreen(720,100)>.9);
  assert.equal(out.evergreen(1040,100),null,'unknown beyond the block that did not come');
  // Half scrub, half conifers: the trees in the scrub are conifers too. In town the land cover says nothing.
  crops.labelBlock=async()=>Uint8Array.from({length:128*128},(_,k)=>k%128<40?142:k%128<100?152:122);
  const mixed=await crops.evidence({bounds:[0,0,256,256],origin:computeWorldOrigin(40,-105),vectors:{}},new AbortController().signal);
  assert.ok(mixed.evergreen(100,100)>.9);
  assert.equal(mixed.evergreen(100+38*16,100),null);
  assert.ok(mixed.scrub(100+16*16,100) && !mixed.scrub(100+38*16,100),'and brush is told from the rest');
  crops.cover=async()=>({farmed:false,wooded:false});
  assert.equal((await crops.evidence({bounds:[700,0,956,256],vectors:{}},new AbortController().signal)).evergreen,null);
});

test('a thread at work does not take its own time for the silence of a service, and real silence still ends the wait',async()=>{
  const busy=ms=>{for (const t=performance.now();performance.now()-t<ms;);};
  let rang=false;
  const stop=waitFor(600,()=>{rang=true;}),answer=new Promise(done=>setTimeout(done,20));
  busy(900);await answer;await new Promise(done=>setTimeout(done,5));
  assert.equal(rang,false);stop();
  const began=performance.now();
  await new Promise(done=>waitFor(300,done));
  assert.ok(performance.now()-began>=280);
});
