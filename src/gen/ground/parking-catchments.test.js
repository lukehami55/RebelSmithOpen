import test from 'node:test';
import assert from 'node:assert/strict';
import {parkingCatchments} from './parking.js';

test('parking bins match an ordered full search, including ties and large properties',()=>{
  const x=805000,z=-402000;
  for (const radius of [60,320]) {
    const buildings=[{x:x+25,z,r:60},{x:x-25,z,r:60}];
    for (let i=0;i<150;i++) buildings.push({x:x+(i%15)*85-500,z:z+100+Math.floor(i/15)*70,r:i%3?60:radius});
    buildings.forEach((b,id)=>b.id=id);
    const index=parkingCatchments(buildings,1000);
    for (let i=0;i<2000;i++) {
      const a=x+(i*47%1700)-600,b=z+(i*29%1200)-400;
      let best=null,least=1.6;
      for (const q of buildings) {
        const d=Math.hypot(q.x-a,q.z-b)/q.r;
        if (d<least) {least=d;best=q;}
      }
      assert.equal(index(a,b)?.id,best?.id);
    }
    if (radius===60) assert.equal(index(x,z).id,0);
  }
});
