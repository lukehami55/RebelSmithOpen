import test from 'node:test';
import assert from 'node:assert/strict';
import {pitchedParts,unbuilt,unstepped,HALF} from './pitchparts.js';
import {wholeMass} from './masses.js';
import {frame as makeFrame,inside,area} from './poly.js';
import {measureRoof} from '../../data/lidar/roofs.js';
import {readRoof} from './read.js';
import {heightAt,ridgeOf,within} from './roof.js';

/** A record as the planner has it, of a building over an outline whose roof is `height` (u, v) over the ground, met by two returns a square metre. */
function record(ring,height,o={}) {
  const us=ring.map(p=>p[0]),vs=ring.map(p=>p[1]),box=[Math.min(...us),Math.min(...vs),Math.max(...us),Math.max(...vs)],size=Math.abs(area(ring)),X=[],Z=[],Y=[];
  for (let z=box[1]+.35;z<box[3];z+=.7) for (let x=box[0]+.35;x<box[2];x+=.7) if (inside(x,z,ring)) {X.push(x);Z.push(z);Y.push(100+height(x,z));}
  const n=X.length,all=v=>new Uint8Array(n).fill(v),points={x:X,z:Z,y:Y,hag:Y.map(y=>y-100),cls:all(6),rn:all(1),nr:all(1)};
  const b={id:'hall',outer:ring,holes:[],area:size,box,...o},frame=makeFrame((box[0]+box[2])/2,(box[1]+box[3])/2,0),local=ring.map(p=>frame.local(...p)),lu=local.map(p=>p[0]),lv=local.map(p=>p[1]);
  const obs=readRoof(measureRoof(points,X.map((_,i)=>i),b,100,{buildings:true}),frame,size);
  return {b,obs,kind:'school',f:{area:size,seed:5,height:obs.eave},reg:{ring,local,frame,orthogonal:true,box:[Math.min(...lu),Math.min(...lv),Math.max(...lu),Math.max(...lv)]}};
}
const gable=(eave,slope,half,mid)=>v=>eave+slope*(half-Math.abs(v-mid));
const drawn=(m,frame,x,z)=>{
  const s=m.solids.find(s=>inside(x,z,s.ring)),p=frame.local(x,z);
  return !s?null:s.pitch?Math.max(...s.pitch.solids.filter(w=>within(w,...p,.02)).map(w=>heightAt(w,...p))):s.y1-.55;
};

test('a tall hall and its low wing are two parts, each under its own gable, and nothing stands over what the survey met',()=>{
  const ring=[[0,0],[40,0],[40,16],[66,16],[66,28],[40,28],[40,40],[0,40]],tall=gable(12,.5,20,20),low=gable(4,.5,6,22),h=(x,z)=>x<40?tall(z):low(z),r=record(ring,h),got=pitchedParts(r,()=>12),m=got.done();
  assert.equal(m.solids.length,2);
  assert.ok(m.solids.every(s=>s.pitch),'both keep their slopes');
  assert.equal(got.lost,0);
  let sum=0,n=0;
  for (let x=2;x<65;x+=3) for (let z=2;z<39;z+=3) if (inside(x,z,ring) && Math.abs(x-40)>1.5) {sum+=Math.abs(drawn(m,r.reg.frame,x,z)-h(x,z));n++;}
  assert.ok(sum/n<.5,`${sum/n}`);
  const [a,b]=m.solids;
  assert.ok(Math.max(...a.pitch.solids.map(ridgeOf))<23.4 && Math.max(...b.pitch.solids.map(ridgeOf))<8.4);
  // The low roof ends at the tall wall: no overhang into it.
  const end=b.pitch.solids.find(s=>s.rect[0]<=20.5);
  assert.equal(end.over[2],0);
  assert.ok(end.over[0]>.2);
  assert.doesNotThrow(()=>structuredClone(m));
});
test('one long steep slope is never cut into bands',()=>{
  const ring=[[0,0],[60,0],[60,34],[0,34]];
  assert.equal(pitchedParts(record(ring,(x,z)=>gable(5,1.1,17,17)(z)),()=>5),null);
  assert.equal(pitchedParts(record(ring,(x,z)=>4+z*.8),()=>5),null);
});
test('a step of less than a storey, a strip and a hut on the roof make no parts',()=>{
  const ring=[[0,0],[60,0],[60,20],[0,20]],roof=gable(9,.4,10,10);
  assert.equal(pitchedParts(record(ring,(x,z)=>roof(z)-(x>40?2:0)),()=>9),null);
  assert.equal(pitchedParts(record(ring,(x,z)=>x<2?3:roof(z)),()=>9),null);
  assert.equal(pitchedParts(record(ring,(x,z)=>x>24 && x<30 && z>7 && z<13?16.5:roof(z)),()=>9),null);
});
test('a level part beside a sloped one stays level, and what slopes is told apart from what was lost',()=>{
  const ring=[[0,0],[36,0],[36,12],[70,12],[70,30],[36,30],[36,36],[0,36]],tall=gable(11,.6,18,18),r=record(ring,(x,z)=>x<36?tall(z):5),got=pitchedParts(r,()=>11),m=got.done();
  assert.deepEqual(m.solids.map(s=>Boolean(s.pitch)),[true,false]);
  assert.ok(Math.abs(m.solids[1].y1-5.55)<.2);
  assert.ok(got.kept>0 && got.lost===0 && got.is<got.was*.4);
});
test('a strip whose roof runs down along the tall wall gets no wedge along its whole length',()=>{
  const ring=[[0,0],[44,0],[44,20],[34,20],[34,26],[6,26],[6,20],[0,20]],tall=gable(14,.5,10,10),got=pitchedParts(record(ring,(x,z)=>z<20?tall(z):11-(x-6)*.25),()=>14);
  const strip=got?.done().solids.find(s=>Math.max(...s.ring.map(p=>p[1]))>25 && s.area<220);
  assert.ok(strip,'the strip is a part');
  assert.ok(!strip.pitch);
});
test('a tree that leans over the back of a roof is no tower',()=>{
  const ring=[[0,0],[60,0],[60,14],[24,14],[24,40],[0,40]],low=(x,z)=>x<24 && z>14?5:gable(11,.5,7,7)(z),crown=(x,z)=>x>40 && x<50 && z<8?17+9*Math.abs(Math.sin(Math.floor(x/2)*12.9+Math.floor(z/2)*78.2)*43758.5%1):0;
  const bare=pitchedParts(record(ring,low),()=>11),treed=pitchedParts(record(ring,(x,z)=>Math.max(low(x,z),crown(x,z))),()=>11),top=m=>Math.max(...m.done().solids.map(s=>s.y1));
  assert.ok(bare && treed);
  assert.equal(treed.parts.length,bare.parts.length);
  assert.ok(top(treed)<16,`${top(treed)}`);
});
test('a cut that loses slopes is still offered where it may gain a metre, but only in few parts of some size',()=>{
  // A level block of three storeys with a low wing under a lean roof too small a share to keep: its slope goes.
  const ring=[[0,0],[40,0],[40,30],[64,30],[64,44],[0,44]],h=(x,z)=>x<40?14:z<37?4+.25*(z-30):5.75-.25*(z-37),r=record(ring,h),none=()=>9;
  const all=pitchedParts(r,none,.5,.6,.15,1);
  assert.ok(all && all.few && all.was-all.is>=1);
  assert.equal(pitchedParts(r,()=>14,.5,.6,.15,1)?.was>=1,false,'no such cut where less than a metre is to be won');
  // Without that word a cut which leaves every part level is not weighed at all.
  const flat=record(ring,(x,z)=>x<40?14:4);
  assert.equal(pitchedParts(flat,none,.5,.6,.15),null);
  const bare=pitchedParts(flat,none,.5,.6,.15,1);
  assert.ok(bare.thin && bare.few && bare.is<.3);
});
test('no cut leaves what nobody builds: a long bare strip, or two roofs side by side at odds',()=>{
  const frame=makeFrame(0,0,0),part=(x0,x1,z0,z1,y1)=>({ring:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[],y1}),sloped=(s,eave)=>({...s,pitch:{eave,solids:[]}});
  // Under two metres over forty: a strip without a window. A storey more has its windows; a short strip is a parapet.
  assert.equal(unbuilt([part(0,40,0,20,11.9),part(0,40,20,40,10)],frame),'bare');
  assert.equal(unbuilt([part(0,40,0,20,15),part(0,40,20,40,10)],frame),'');
  assert.equal(unbuilt([part(0,12,0,20,12),part(0,12,20,40,10)],frame),'');
  // One roof is cut through where the eaves go on at one height but the ridges do not.
  assert.equal(unbuilt([sloped(part(0,20,0,15,18),11),sloped(part(20,40,0,15,15),10.5)],frame),'torn');
  assert.equal(unbuilt([sloped(part(0,20,0,15,18),11),sloped(part(20,40,0,15,18),11)],frame),'');
  assert.equal(unbuilt([sloped(part(0,20,0,15,18),11),sloped(part(20,40,0,15,11),6)],frame),'');
});
test('weighing stops early only where no cut could have won, and changes nothing where one does',()=>{
  const ring=[[0,0],[40,0],[40,30],[64,30],[64,44],[0,44]],L=[[0,0],[40,0],[40,16],[66,16],[66,28],[40,28],[40,40],[0,40]],tall=gable(12,.5,20,20),low=gable(4,.5,6,22);
  // Plant and gravel leave a deck uneven: what no cut can mend, so that the limits are met from both sides.
  const rough=h=>(x,z)=>h(x,z)+(x>3 && x<37 && Math.abs(Math.sin(x*12.9+z*78.2)*43758.5)%1<.47?2.3:0),box=(x,z)=>x<40?14:4;
  const halls=[[ring,(x,z)=>x<40?14:z<37?4+.25*(z-30):5.75-.25*(z-37)],[ring,box],[ring,rough(box)],[L,(x,z)=>x<40?tall(z):low(z)],[L,rough((x,z)=>x<40?tall(z):low(z))],[L,(x,z)=>x<40?tall(z):5]];
  let won=0,dropped=0;
  for (const hall of halls.map(h=>record(...h))) for (const now of [4,9,12,14,16]) for (const [least,part,loss] of [[.3,.75,1],[0,1,1],[.5,.6,.15]]) for (const worth of [1,Infinity]) {
    const wins=m=>Boolean(m && (!m.thin && m.was-m.is>least && m.is<m.was*part && m.lost<=loss*(m.kept+m.lost) || worth<9 && m.few && m.was-m.is>=worth && m.is<=m.was*HALF));
    const all=pitchedParts(hall,()=>now,0,Infinity,1,worth<9?0:Infinity),got=pitchedParts(hall,()=>now,least,part,loss,worth);
    if (!got) {dropped++;assert.ok(!wins(all),`${now} ${least} ${worth}`);continue;}
    if (wins(got)) {won++;assert.deepEqual(JSON.parse(JSON.stringify(got.done())),JSON.parse(JSON.stringify(all.done())));}
  }
  assert.ok(won>8 && dropped>8,`${won} ${dropped}`);
  // All level, 0.8 m off at best: offered where that gains 1.2 m, dropped where it gains 0.8.
  const level=now=>pitchedParts(record(ring,rough(box)),()=>now,.5,.6,.15,1);
  assert.ok(level(14)?.thin);
  assert.equal(level(16),null);
});
test('strips of one slope are one roof again, also where a corner of the outline is cut off in two slants',()=>{
  const ring=[[0,0],[28,0],[30,1],[31,3],[31,20],[0,20]],r=record(ring,(x,z)=>11-Math.abs(z-10)*.7),strip=(z0,z1,y1,i)=>({...wholeMass(ring.length && [[0,z0],[31,z0],[31,z1],[0,z1]],[],y1),id:`m${i}`});
  const m=unstepped(r,{solids:[strip(0,6,7.3,0),strip(6,14,10.5,1),strip(14,20,7.3,2)]});
  assert.equal(m.solids.length,1);
  assert.ok(m.solids[0].pitch && Math.abs(m.solids[0].y1-11)<1,String(m.solids[0].y1));
  // Decks at their own heights stay as they are.
  const flat=record(ring,(x,z)=>z<10?7:10),two={solids:[strip(0,10,7.5,0),strip(10,20,10.5,1)]};
  assert.equal(unstepped(flat,two),two);
});
