import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicRows,raisedEntry} from './town-fronts.js';
import {site,road,rectangle} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings,generateFarBuildings} from './index.js';

test('tall single rooms respect explicit floors and other uses',()=>{
  const p={kind:'civic',f:{},b:{kind:'library'}};
  assert.equal(publicRows(p,7.3,2),1);
  assert.equal(publicRows(p,9.5,3),3);
  assert.equal(publicRows({...p,f:{area:3000}},7.3,2),2);
  assert.equal(publicRows({...p,b:{kind:'library',levels:2}},7.3,2),2);
  assert.equal(publicRows({...p,b:{kind:'school'}},7.3,2),2);
  assert.equal(publicRows({...p,kind:'church'},7.3,2),1);
  assert.equal(publicRows({...p,parts:{}},7.3,2),2);
  assert.equal(publicRows({...p,b:{kind:'post_office'}},6.6,2),1);
});

test('a raised entrance needs independent support over both shoulders',()=>{
  const frame={local:(x,z)=>[x,z],localDir:(x,z)=>[x,z]};
  const edge={len:24,i:3,rx:0,rz:1,nx:1,nz:0,at:u=>[10,u]};
  const sample=(c,left=4,right=4)=>({eave:3.5,ridge:7,good:true,ground:120,
    dots:[...c.map((v,i)=>[9,10+i*.5,v]),[9,9,left],[9,8,left],[9,15,right],[9,16,right]]});
  const r=sample([6.6,6.7,6.9,7,7.4,7.9]);
  const tower=raisedEntry(r,frame,edge);
  assert.equal(tower.edge,3);
  assert.ok(tower.cap>126 && tower.cap<127);
  assert.ok(tower.peak>127 && tower.peak<=128);
  assert.equal(raisedEntry(sample([4,4,4,4,20]),frame,edge),undefined);
  assert.equal(raisedEntry(sample([7,7,7,7,7],6.5),frame,edge),undefined);
  for (const patch of [{good:false},{flat:true},{tree:.4},{dots:null},{ridge:10}])
    assert.equal(raisedEntry({...r,...patch},frame,edge),undefined);
});

function sample(kind,region='southeast') {
  const t=site(),b={...rectangle(14,26),kind,height:9,levels:0,minHeight:0};
  t.region.biome=region;
  t.vectors.buildings=t.vectors.nearBuildings=[b];
  t.vectors.roads=[road([[-80,-23],[80,-23]])];
  return t;
}

test('the raised volume follows the near and far building and leaves the door open',()=>{
  const t=sample('library'),b=t.vectors.buildings[0],dots=[];
  for (let z=-12.5;z<13;z++) for (let x=-6.5;x<7;x++)
    dots.push(x,z,z<-10 && Math.abs(x)<2.4?7:3.6);
  t.lidar={roofs:{sample:{ground:0,points:dots.length/3,eave:3.6,ridge:7,p95:7,flat:false,
    pitch:26,confidence:.9,axis:Math.PI/2,dots,planes:[]}}};
  const other=sample('museum');
  other.lidar=structuredClone(t.lidar);
  assert.equal(planBuildings(other).buildings[0].entryTower,undefined);
  t.buildingPlan=planBuildings(t);
  const p=t.buildingPlan.buildings[0];
  assert.ok(p.entryTower);
  assert.ok(!p.obs.dots);
  for (const generate of [generateBuildings,generateFarBuildings]) {
    const packet=generate(t);
    assert.deepEqual(packet.meta?.errors ?? [],[]);
    const tower=packet.meshes.find(m=>m.position.some((y,i)=>i%3===1 && Math.abs(y-p.entryTower.peak)<.001));
    assert.ok(tower);
    if (generate===generateBuildings) assert.ok(tower.parts.some(part=>part.id==='b:'+b.id));
    assert.ok(tower.position.every(Number.isFinite));
  }
});
