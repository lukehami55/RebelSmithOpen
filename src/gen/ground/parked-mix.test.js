import test from 'node:test';
import assert from 'node:assert/strict';
import {parkCars} from './parking.js';
import {demandRoll} from './parking-demand.js';
import {hashPoint} from '../../core/rng.js';
import {SPECS,TYPES,parkedBody} from '../../game/vehicles/specs.js';
const familyOf=t=>[...new Set(Array.from({length:200},(_,i)=>parkedBody(t,(i+.5)/200)))];

const stalls=Array.from({length:512},(_,i)=>({x:i%32*3,z:Math.floor(i/32)*7,fx:0,fz:1}));
const rows=(use,long)=>parkCars(stalls.map(p=>({...p,use,long})),[0,0,100,120],()=>0,1).instances[0].data;
test('kerb paints vary along a run and agree across independently generated tiles',()=>{
  const run=Array.from({length:28},(_,i)=>({curb:true,x:1,z:i*6.4,fx:0,fz:1}));
  const draw=(a,b)=>Array.from(parkCars(run,[0,a,2,b],()=>0,1).instances[0].data);
  const all=draw(0,200);
  assert.deepEqual(all,[...draw(0,90),...draw(90,200)]);
  for (let i=12;i<all.length;i+=12) assert.notDeepEqual(all.slice(i+8,i+11),all.slice(i-4,i-1));
});
test('land use changes the parked mix without changing who is present, paint or positions',()=>{
  const office=rows('office'),industrial=rows('warehouse'),lake=rows('launch');
  const count=(data,min)=>data.filter((v,i)=>i%12===7 && v>=min).length;
  assert.ok(count(industrial,3)>count(office,3)*2);
  assert.ok(count(lake,2)>count(office,2)*1.5);
  assert.deepEqual(office,rows('office'));
  assert.deepEqual(industrial.filter((_,i)=>i%12!==7),office.filter((_,i)=>i%12!==7));
  assert.equal(count(rows('warehouse',4.6),2),0);
});

test('parallel parking varies inside the bay even for the longest fleet substitution',()=>{
  const data=parkCars(stalls.map(p=>({...p,curb:true})),[0,0,100,120],()=>0,1).instances[0].data;
  let lateral=0,along=0;
  for (const [i,p] of stalls.entries()) {
    const j=i*12,body=data[j+7],da=data[j+3],x=data[j]-p.x,z=data[j+2]-p.z;
    lateral=Math.max(lateral,Math.abs(x));
    along=Math.max(along,Math.abs(z));
    for (const type of familyOf(TYPES[body])) {
      const s=SPECS[type];
      for (const a of [s.front,s.rear]) for (const b of [-s.width/2,s.width/2]) {
        assert.ok(Math.abs(a*Math.cos(da)-b*Math.sin(da)+z)<3.05);
        assert.ok(Math.abs(a*Math.sin(da)+b*Math.cos(da)+x)<1.15);
      }
    }
  }
  assert.ok(lateral>.11 && along>.45);
});

test('short parking runs share vacancies without changing expected demand',()=>{
  let present=0,pairs=0,together=0;
  for (let i=0;i<3000;i++) {
    let previous;
    for (let j=0;j<4;j++) {
      const x=i*32+j*6.6,now=demandRoll(hashPoint(x,0,47)/4294967296,x,0,32,104)<.68;
      present+=Number(now);
      if (j && previous) {pairs++;together+=Number(now);}
      previous=now;
    }
  }
  assert.ok(Math.abs(present/12000-.68)<.02);
  assert.ok(together/pairs>.73);
});
