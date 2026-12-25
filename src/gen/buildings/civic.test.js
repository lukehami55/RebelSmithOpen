import test from 'node:test';
import assert from 'node:assert/strict';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings} from './index.js';
import {OPEN} from './openings.js';

function branch(kind,name,width,year) {
  const t=site(),b={...rectangle(width,14),kind,height:4.5,levels:1,minHeight:0,year_built:year,name};
  t.vectors.buildings=t.vectors.nearBuildings=[b];
  t.vectors.roads=[road([[-90,-20],[90,-20]])];
  t.vectors.places=[{id:'meeting',name:'Chess Club',category:'community_center',confidence:.96,x:0,z:0}];
  t.buildingPlan=planBuildings(t);
  return t;
}

test('a public branch keeps its own name and fits doors under a low lintel',()=>{
  for (const [kind,name] of [['library','Public Library'],['post_office','City Post Office']]) {
    for (const [width,year] of [[10,1937],[25,1974],[41,2007]]) {
      const t=branch(kind,name,width,year),out=generateBuildings(t),p=t.buildingPlan.buildings[0];
      assert.deepEqual(out.meta.errors,[]);
      assert.deepEqual(out.meta.signs.map(q=>q.text),[name]);
      const m=out.meshes.find(q=>q.material==='bldgOpening'),v=m.position,a=m.extra.aOpen.array;
      const spans=[];
      for (let i=0;i<v.length/3;i+=4) {
        if (v[i*3+2]>-7 || v[(i+1)*3+2]>-7) continue;
        spans.push([v[i*3],v[(i+1)*3],Math.floor(a[i*4+2]/256)%32]);
        assert.ok(v[(i+2)*3+1]<out.meta.structures[0].roof);
      }
      spans.sort((a,b)=>a[0]-b[0]);
      assert.equal(spans.filter(q=>q[2]===OPEN.entrance).length,1);
      assert.ok(spans.length>=3);
      assert.equal(spans[0][2],year<1948?OPEN.casement:OPEN.lobby);
      for (let i=1;i<spans.length;i++) assert.ok(spans[i][0]>spans[i-1][1]);
      assert.deepEqual(out.meta.structures[0].ring,p.reg.ring);
    }
  }
});
