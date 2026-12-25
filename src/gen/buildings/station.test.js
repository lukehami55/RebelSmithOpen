import test from 'node:test';
import assert from 'node:assert/strict';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings,generateFarBuildings} from './index.js';
import {planStation,stationName,stationShell} from './trades.js';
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

test('stepped fire halls keep their taller wing and put bays on an exposed ground span',()=>{
  const parts=[{...rectangle(24,18),id:'hall',height:5.1,roofShape:'flat'},
    {...rectangle(10,8,4,4),id:'wing',height:9,roofShape:'flat'}];
  const t=station(24,18,{parts}),p=t.buildingPlan.buildings[0];
  assert.ok(p.parts && p.station);
  const near=generateBuildings(t),far=generateFarBuildings(t);
  for (const out of [near,far]) {
    assert.deepEqual(out.meta.errors,[]);
    assert.ok(peak(out)>8.5);
  }
  const m=near.meshes.find(q=>q.material==='bldgOpening'),a=m.extra.aOpen.array;
  let bays=0;
  for (let i=0;i<a.length;i+=16) if (Math.floor(a[i+2]/256)%32===OPEN.garageLite) bays++;
  assert.equal(bays,p.station.count);
  assert.equal(near.meta.signs.filter(s=>s.text===p.b.name).length,1);
});

test('a wing that cuts the apparatus room short can turn the bays to a clear public street',()=>{
  const p=hydrate(station(24,32).buildingPlan.buildings[0]),other=(p.front+1)%4;
  const sides=Array.from({length:4},()=>({len:24,party:0,street:{weight:1,d:14}}));
  const wall=(side,len)=>({side,len,facing:1,at:s=>[s,0]});
  const edges=[wall(p.front,15),wall(other,24)];
  assert.equal(planStation(p,sides,edges).side,other);
  sides[other].street.weight=.22;
  assert.equal(planStation(p,sides,edges).side,p.front);
});

test('a fire company keeps Volunteer and the station number, and pitch alone does not repaint the wall',()=>{
  const p=hydrate(station(22,18,{name:'River Fire Department',roofShape:'gabled',height:7.2,roofHeight:2}).buildingPlan.buildings[0]);
  p.biz={anchor:{place:{name:'River Volunteer Fire Department'},text:'River Volunteer Fire'}};
  assert.equal(stationName(p),'River Volunteer Fire Department');
  p.b.name='River Fire Station 12';
  assert.equal(stationName(p),p.b.name);
  const pitched=stationShell(p,0);
  assert.ok(pitched.pitch);
  p.b.roofShape='flat';
  assert.deepEqual(stationShell(p,0).colour,pitched.colour);
});

test('a false front keeps the roof silhouette near and far and carries the full volunteer name',()=>{
  const t=station(20,15,{name:'River Volunteer Fire Department',height:7.2,roofShape:'gabled',roofHeight:2});
  const p=t.buildingPlan.buildings[0];
  p.frontScreen=true;
  p.obs={good:true,flat:false,pitch:36,ground:0,eave:4.9,ridge:10.35,planes:[]};
  const near=generateBuildings(t),far=generateFarBuildings(t);
  assert.deepEqual(near.meta.errors,[]);
  assert.deepEqual(far.meta.errors,[]);
  const sign=near.meta.signs.find(x=>x.text===p.b.name);
  assert.ok(sign);
  const edgeTop=(out,mat)=>{
    const v=out.meshes.filter(m=>m.material===mat).flatMap(m=>[...m.position]);
    let y=-Infinity;
    for(let i=0;i<v.length;i+=3) if (v[i+2]<-7.9 && v[i+2]>-7.94) y=Math.max(y,v[i+1]);
    return y;
  };
  const a=edgeTop(near,'bldgTrim'),b=edgeTop(far,'bldgFar');
  assert.ok(a>8.6 && a<9.4 && Math.abs(a-b)<.1,[a,b].join(' '));
});

test('the concrete apron follows the bay bank and refuses an obstructed crossing',async()=>{
  const {engineAccess}=await import('../ground/drives/plan.js');
  const t=station(24,16),f=t.buildingPlan.frontage[0],a=f.engineApron;
  const b=t.buildingPlan.buildings[0].station;
  assert.equal(a.width,b.count*b.step-.45);
  assert.ok(Math.abs(f.door.x-a.x)>a.width/2);
  const hit={x:a.x,z:a.z-13,distance:13,facing:1,edge:{half:4}};
  const field={cell:x=>x>a.x+5?1:0,blocked:[0,0]};
  assert.ok(engineAccess(a,hit,field));
  field.blocked[1]=1;
  assert.ok(!engineAccess(a,hit,field));
  assert.ok(!engineAccess(a,{...hit,facing:0},field));
});

test('only a kept fire hall opens the kerb across the bank of bays',async()=>{
  const {planDrives}=await import('../ground/drives/plan.js');
  const {Outline}=await import('../ground/drives/apron.js');
  const {corridor}=await import('../ground/clip.js');
  for (const kept of [true,false]) {
    const t=station(24,16),f=t.buildingPlan.frontage[0];
    if (!kept) t.buildingPlan.byId.delete(f.id);
    const edge={cls:'residential',points:[[-70,-18],[70,-18]],half:4,box:[-70,-22,70,-14],survey:{parking:['parallel','no']}};
    const {drives}=planDrives(t,[edge],new Outline(corridor(edge.points,4)));
    assert.equal(drives.length,Number(kept));
    if (kept) {
      assert.equal(drives[0].street,f.engineApron.width);
      assert.ok(drives[0].opening.length && drives[0].keepClear);
      assert.deepEqual(generateBuildings(t).meta.errors,[]);
    }
  }
});
