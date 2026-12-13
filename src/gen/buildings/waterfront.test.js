import test from 'node:test';
import assert from 'node:assert/strict';
import {frame} from './poly.js';
import {ringEdges} from './flat.js';
import {Sink} from './mesh.js';
import {wharves,wharfWall} from './waterfront.js';
import {namedBranch} from './plan.js';
import {OPEN} from './openings.js';
import {WALL} from './style.js';

const rect=(a,b,c,d)=>({box:[a,b,c,d],outer:[[a,b],[c,b],[c,d],[a,d]]});
const pier={...rect(0,-20,25,2),kind:'pier'};
const place={x:7,z:1,name:'River Tours',category:'boat_tour',confidence:.92};
function record() {
  const b={...rect(2,0,17,6),kind:'kiosk'};
  return {b,f:{x:9.5,z:3,area:90,zone:{}},kind:'shed',reg:{ring:b.outer,frame:frame(0,0,0)}};
}

test('a pier ticket office faces the public walk even on its short end',()=>{
  const read=(places,decks=[pier])=>{
    const r=record();
    wharves([r],{decks,places,paths:[{sidewalk:true,points:[[20,-2],[20,14]]}]});
    return r;
  };
  assert.equal(read([place]).front,0);
  assert.equal(read([place]).wharf,'tickets');
  assert.equal(read([place],[]).kind,'shed');
  assert.equal(read([place],[{...pier,holes:[rect(1,-2,22,3).outer]}]).kind,'shed');
  assert.equal(read([{...place,category:'marina'}]).kind,'shed');
  assert.equal(read([{...place,confidence:.5}]).kind,'shed');
  const a={...place,z:-.6},b={...a,x:12};
  assert.equal(read([a,b]).kind,'shed');
  assert.equal(read([a,{...b,name:'Island Ferry'}]).kind,'pad');
});

test('a bank counter inside a named footprint needs independent matching evidence',()=>{
  const r=record(),q={...place,category:'bank',name:'Bay Bank'};
  r.kind='house';r.b.kind='';r.b.name='Bay Bank, Inc.';
  assert.ok(namedBranch(r,[q]));
  for (const patch of [{category:'atm'},{x:-.2},{name:'Other Bank'},{confidence:.5}])
    assert.equal(namedBranch(r,[{...q,...patch}]),false);
  r.b.kind='residential';
  assert.equal(namedBranch(r,[q]),false);
});

// Face north, over a landing along the rear of a workshop.
const edge={...ringEdges(record().b.outer)[0],role:'rear',side:3};
function wall(surfaceAt,{p={},e={},t={},top=5,shell=false}={}) {
  const sink=new Sink(),tile={bounds:[-100,-100,100,100],height:()=>0,surfaceAt,...t};
  const used=wharfWall(sink,{id:'pier',wharf:'working',...p},{...edge,...e},tile,{floor:0,top,seed:1,code:WALL.batten,colour:[.4,.4,.4],shell});
  const {meshes,colliders}=sink.output();
  assert.equal(colliders.length,0);
  const a=meshes.find(m=>m.material==='bldgOpening')?.extra.aOpen.array;
  return {used,meshes,panes:a?Array.from({length:a.length/16},(_,i)=>[Math.floor(a[i*16+2]/256)%32,a[i*16]]):[]};
}
test('public upper storeys keep a single window grid above the dining room',()=>{
  const p={kind:'mainstreet',massing:{storeys:4},biz:{tenants:[{food:true}]}};
  const {panes,meshes}=wall(()=>'water',{p,top:14});
  assert.equal(meshes.find(m=>m.material==='bldgFacade').position.length,12);
  assert.ok(panes.length && panes.every(([kind,width])=>kind===OPEN.punched && width>2.2));
});
test('off-pier warehouse daylight needs substantial water, and a measured loading berth takes priority',()=>{
  const read=kind=>{
    const r=record();
    r.kind=r.b.kind='warehouse';
    wharves([r],{water:[{...rect(-100,-30,100,-2),kind}]});
    return r.wharf;
  };
  assert.equal(read('pond'),undefined);
  assert.equal(read('river'),'waterside');
  assert.ok(!wall(()=>'hard',{p:{wharf:'waterside'}}).used);
  const t={industryPlan:{parts:[{key:'reefer',slot:true,yaw:Math.PI,l:12,x:9,z:-7}]}};
  assert.ok(!wall(()=>'water',{t,shell:true}).used);
});
test('open water gets daylight only, while a continuous level pier can take a handcart shutter',()=>{
  const sea=()=>'water',wet=wall(sea);
  assert.ok(wet.used && wet.panes.length && wet.panes.every(([kind])=>kind===OPEN.punched));
  const t={water:{},vectors:{decks:[pier]},pierTops:[{d:pier,y:0}]};
  const dock=wall(sea,{t});
  assert.equal(dock.panes.length,1);
  assert.equal(dock.panes[0][0],OPEN.dock);
  assert.ok(dock.panes[0][1]<2);
  assert.ok(!wall((x,z)=>z< -2?'building':'water',{t}).used);
  assert.ok(!wall(sea,{t:{...t,pierTops:[{d:pier,y:2}]}}).used);
});
test('a service shutter needs dry pavement across the full approach and cannot replace a public frontage',()=>{
  const apron=(x,z)=>z< -5?'building':'hard';
  const works=wall(apron);
  assert.equal(works.panes[0][0],OPEN.dock);
  assert.ok(works.panes[0][1]>3);
  for (const opts of [{p:{wharf:'pier'}},{p:{corner:[3]}},{p:{biz:{tenants:[{food:true}]}}},{e:{role:'front'}}])
    assert.ok(!wall(apron,opts).used);
  assert.ok(!wall((x,z)=>z< -2?'sidewalk':'hard').used);
  assert.ok(!wall((x,z)=>x<4?'water':'sidewalk').used);
});
