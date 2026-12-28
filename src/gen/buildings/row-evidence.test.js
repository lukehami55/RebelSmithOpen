import test from 'node:test';
import assert from 'node:assert/strict';
import {provesRow,rowShell,walkIn,keepAnchor,withoutCounters} from './row-evidence.js';

const pin=(text,x,category,confidence=.93)=>({text,x,z:10,place:{id:text,name:text,category,confidence}});
const meal=pin('Supper',7,'taco_restaurant'),goods=pin('Scarves',27,'clothing_store'),desk=pin('North',30,'medical_clinic');
const shell=()=>({kind:'apartment',b:{kind:'',outer:[[0,0],[40,0],[40,20],[0,20]]},f:{zone:{},area:800,len:40,wid:20,height:5}});

test('the majority is measured against all retained tenants',()=>{
  const r=shell();
  assert.ok(rowShell(r));
  assert.ok(provesRow(r,[meal,goods]));
  assert.ok(provesRow(r,[meal,goods,desk]));
  assert.ok(!provesRow(r,[meal,goods,desk,pin('Other',20,'')]));
  assert.ok(!provesRow(r,[meal,desk]));
  assert.ok(!provesRow(r,[meal,{...goods,x:8}]));
  assert.ok(!provesRow(r,[meal,{...goods,x:41}]));
  assert.ok(!provesRow(r,[meal,{...goods,text:meal.text}]));
});

test('unknown, office and industrial trades cannot outvote the building',()=>{
  for (const category of ['office','massage_therapy','photography_studio','medical_supply_store','clinic','roofing_contractor',
    'doctor','industrial_equipment_supplier','outpatient_care_facility','professional_service','food_bank','wholesale_store','']) {
    assert.equal(walkIn({category,kinds:['retail_store']}),false,category);
  }
  for (const category of ['bakery','mexican_restaurant','coffee_shop','pizza_restaurant','pharmacy','convenience_store',
    'hair_salon','nail_salon','laundromat','book_store','florist']) assert.ok(walkIn({category}),category);
});

test('use evidence and upper floors remain in force',()=>{
  for (const kind of ['residential','apartments','house','detached','office','industrial','warehouse','school','medical','hotel']) {
    const r=shell();r.b.kind=kind;
    assert.ok(!rowShell(r));
  }
  const tall=shell();tall.b.levels=4;
  assert.ok(!rowShell(tall));
  const high=shell();high.f.height=16;
  assert.ok(!rowShell(high));
  const clinic=shell();clinic.f.zone.medical=true;
  assert.ok(!rowShell(clinic));
});

test('inside concessions do not break up an anchored store or get doors or signs',()=>{
  const anchor=pin('Market',20,'grocery_store');
  const coffee=pin('Beans',6,'coffee_shop'),rx=pin('Remedies',34,'pharmacy');
  const tenants=[anchor,coffee,rx,meal],biz={anchor,tenants},r={...shell(),kind:'bigbox',biz};
  assert.ok(provesRow(r,tenants));
  assert.ok(keepAnchor(r,tenants,[]));
  assert.deepEqual(withoutCounters(biz).tenants,[anchor]);
  assert.equal(biz.tenants.length,4);
});

test('independent shops can share a box, with corroboration required for a pair',()=>{
  const first=pin('Coats',4,'clothing_store'),second=pin('Shoes',25,'shoe_store');
  const pair=[first,second],r={...shell(),kind:'bigbox',biz:{anchor:first,tenants:pair}};
  const points=pair.map(t=>({name:t.text,x:t.x,z:t.z}));
  assert.ok(keepAnchor(r,pair,[]));
  assert.ok(keepAnchor(r,pair,[points[0],{...points[1],x:6}]));
  assert.ok(keepAnchor(r,pair,[points[0],{...points[1],x:45}]));
  assert.ok(!keepAnchor(r,pair,points));
  assert.ok(!keepAnchor(r,[...pair,pin('Records',14,'music_store')],[]));
  r.kind='pad';
  assert.ok(keepAnchor(r,pair,[]));
  r.kind='retail';
  assert.ok(!keepAnchor(r,pair,[]));
});

test('a large department store keeps its frontage when only the anchor is mapped inside',()=>{
  const anchor=pin('Emporium',6,'department_store'),tenants=[anchor,goods,pin('Pearls',17,'jewelry_store')];
  const r={...shell(),kind:'bigbox',biz:{anchor,tenants}};
  r.f.area=3000;
  const points=[{x:5,z:10,name:'Emporium'}];
  assert.ok(keepAnchor(r,tenants,points));
  assert.ok(!keepAnchor(r,tenants,[...points,{x:25,z:10,name:'Scarves'}]));
});
