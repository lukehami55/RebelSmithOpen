import test from 'node:test';
import assert from 'node:assert/strict';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings} from './index.js';

function branch(kind,name,width,year) {
  const t=site(),b={...rectangle(width,14),kind,height:4.5,levels:1,minHeight:0,year_built:year,name};
  t.vectors.buildings=t.vectors.nearBuildings=[b];
  t.vectors.roads=[road([[-90,-20],[90,-20]])];
  t.vectors.places=[{id:'meeting',name:'Chess Club',category:'community_center',confidence:.96,x:0,z:0}];
  t.buildingPlan=planBuildings(t);
  return t;
}

test('a public branch keeps its mapped name when another group meets inside',()=>{
  for (const [kind,name] of [['library','Public Library'],['post_office','City Post Office']]) {
    const t=branch(kind,name,25,1974),out=generateBuildings(t);
    assert.deepEqual(out.meta.errors,[]);
    assert.deepEqual(out.meta.signs.map(q=>q.text),[name]);
  }
});
