import test from 'node:test';
import assert from 'node:assert/strict';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings,generateFarBuildings} from './index.js';
import {planStation} from './trades.js';
import {hydrate} from './plan.js';
import {OPEN} from './openings.js';

function station(w,d,extra={}) {
  const t=site(),b={...rectangle(w,d),kind:'fire_station',name:'Fire Station No. 5',height:5.1,levels:0,minHeight:0,...extra};
  t.vectors.buildings=t.vectors.nearBuildings=[b];
  t.vectors.roads=[road([[-80,-d/2-10],[80,-d/2-10]])];
  t.buildingPlan=planBuildings(t);
  return t;
}

// Compare the parapet and ridge, excluding equipment above the deck.
const peak=out=>Math.max(...out.meshes.filter(m=>['bldgWall','bldgRoof','bldgFar'].includes(m.material)).map(m=>m.bounds[4]));
test('fire halls keep the measured deck or mapped gable and the same outline at both distances',()=>{
  for (const pitched of [true,false]) {
    const t=station(24,18,pitched?{roofShape:'gabled',height:7.4,roofHeight:2.4}:{}),p=t.buildingPlan.buildings[0];
    assert.equal(p.trade,'fire');
    if (!pitched) {
      p.obs={good:true,flat:true,ground:0,ridge:5.1,eave:5.1,planes:[]};
      p.massing={...p.massing,seen:true,height:5.1};
    }
    const near=generateBuildings(t),far=generateFarBuildings(t);
    for (const out of [near,far]) {
      assert.deepEqual(out.meta.errors,[]);
      assert.ok(Math.abs(peak(out)-(pitched?7.46:5.1))<.1,peak(out));
    }
    assert.deepEqual(near.meta.structures[0].ring,p.reg.ring);
    assert.ok(near.meta.signs.some(s=>s.text===p.b.name));
    assert.ok(near.meshes.every(m=>m.parts?.some(q=>q.id==='b:sample')));
  }
});

test('the watch room door and engine bays fit even on the shortest front',()=>{
  for (const width of [7.8,11,18.6,24,35]) {
    const t=station(width,14),out=generateBuildings(t),p=t.buildingPlan.buildings[0];
    assert.deepEqual(out.meta.errors,[]);
    const m=out.meshes.find(q=>q.material==='bldgOpening'),v=m.position,a=m.extra.aOpen.array,spans=[];
    for (let i=0;i<v.length/3;i+=4) {
      const style=Math.floor(a[4*i+2]/256)%32;
      if (![OPEN.garageLite,OPEN.doorLite].includes(style)) continue;
      const x=v[i*3],end=v[(i+1)*3];
      spans.push([x,end]);
      if (style===OPEN.doorLite) assert.ok(Math.abs((x+end)/2-p.door.x)<.01);
    }
    assert.equal(spans.length,p.station.count+1);
    spans.sort((a,b)=>a[0]-b[0]);
    assert.ok(spans[0][0]>-width/2 && spans.at(-1)[1]<width/2);
    for (let i=1;i<spans.length;i++) assert.ok(spans[i][0]>spans[i-1][1]);
  }
});

test('a longer cross street wall does not move an adequate main entrance',()=>{
  const p=hydrate(station(21,38).buildingPlan.buildings[0]);
  const sides=Array.from({length:4},()=>({len:32,party:0,street:{weight:1,d:16}}));
  assert.equal(planStation(p,sides).side,p.front);
  sides[p.front].party=32;
  assert.notEqual(planStation(p,sides).side,p.front);
});
