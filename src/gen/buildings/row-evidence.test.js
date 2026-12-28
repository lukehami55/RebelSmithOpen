import test from 'node:test';
import assert from 'node:assert/strict';
import {provesRow,rowShell,walkIn} from './row-evidence.js';

const pin=(text,x,category,confidence=.93)=>({text,x,z:10,place:{category,confidence}});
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