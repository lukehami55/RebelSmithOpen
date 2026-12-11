import test from 'node:test';
import assert from 'node:assert/strict';
import {readCover,weightMaps} from './cover.js';

// A green strip beside a road and another well back from it, both on dry soil.
// Break the first with a driveway. A 2 m shrub stands alone farther east.
const road=(x,z)=>z<0 || Math.abs(x)<3 && z<7;
function sample(w,{color=[74,92,52],ndvi=.34,arid=true}={}) {
  const green=(x,z)=>z>=0 && z<5 && x<12 || z>=13 && z<18 || x>=17 && x<19 && z>=2 && z<4;
  const imagery={
    color(x,z,out) {
      const c=green(x,z)?color:[172,151,120];
      for (let i=0;i<3;i++) out[i]=c[i];
      return out;
    },
    ndvi:(x,z)=>green(x,z)?ndvi:.02,
    nir:(x,z)=>green(x,z)?175:125,
  };
  const vectors={woods:[],farmland:[],wetland:[],sand:[],zones:[]};
  const tile={vectors,imagery,region:{arid},evidence:{tone:(x,z,out)=>{out.turf=-.08;}}};
  return readCover(tile,[w,-24,w+96,72],1,{taken:road,isRoad:road});
}

test('a watered verge survives a dry regional reading without changing placement or crossing the driveway',()=>{
  const view=w=>{
    const read=sample(w),at=(x,z)=>(z+24)*96+x-w;
    assert.ok(read.verge[at(-8,2)]>200);
    for (const [x,z] of [[0,2],[-8,-1],[-8,15],[18,2],[-8,6]]) assert.equal(read.verge[at(x,z)],0);
    const before=read.grid.data.slice(),dry=read.condition.slice();
    const maps=weightMaps(read,[-12,-4,12,20],24);
    assert.deepEqual(read.grid.data,before);
    assert.deepEqual(read.condition,dry);
    assert.ok(maps.a[4*(6*24+4)]>220 && maps.condition[6*24+4]>195);
    return maps;
  };
  assert.deepEqual(view(-32),view(-56));
});

test('shadows, straw, missing infrared, and a single green band are insufficient evidence',()=>{
  for (const options of [{color:[21,34,18]},{color:[160,145,98]},{ndvi:NaN},{ndvi:.06},{arid:false}]) {
    const {verge}=sample(-32,options);
    assert.ok(!verge || !verge.some(Boolean));
  }
});
