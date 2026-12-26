import test from 'node:test';
import assert from 'node:assert/strict';
import {premisesOf,fullOfDesks,schoolHouse} from './premises.js';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings,generateFarBuildings} from './index.js';
import {shedFields} from './shedwall.js';

const box=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
const record=(kind,w,d,f={},b={})=>({kind,b:{id:'b1',kind:'',box:[0,0,w,d],...b},reg:{ring:box(0,0,w,d)},
  f:{area:w*d,len:Math.max(w,d),levels:0,height:0,near:{touching:0},zone:{},lot:{parking:0,aisles:0,apron:0},road:{cls:'residential',dist:20},...f}});
const place=(category,name,o={})=>({id:name,category,name,confidence:.9,x:6,z:6,kinds:[],...o});
const one=(r,...places)=>premisesOf([r],places).get(r) ?? null;

test('a sure record of a trade that fills its building decides what the building is',()=>{
  const main={road:{cls:'primary',dist:25}};
  assert.equal(one(record('house',20,14,main),place('fast_food_restaurant','Burger King')).kind,'pad','a chain on a main road');
  assert.equal(one(record('civic',36,30,{},{kind:'medical'}),place('pharmacy','CVS Pharmacy')).kind,'retail');
  assert.equal(one(record('mainstreet',40,12,{lot:{parking:.2}}),place('car_wash','Wheely Clean Car Wash'),place('dry_cleaning','A Cleaner')).type,'carwash');
  assert.equal(one(record('strip',60,14),place('motel','Rest Inn')).kind,'hotel');
});
test('a business run from home, a row of shops and another chain at the address change nothing',()=>{
  const main={road:{cls:'primary',dist:25}};
  assert.equal(one(record('house',14,10),place('car_wash','Clean Cars')),null,'a house on a quiet street');
  assert.equal(one(record('house',14,10,main),place('car_wash','Joe Mobile Detailing')),null);
  assert.equal(one(record('house',14,10,main,{kind:'house'}),place('fast_food_restaurant','Burger King')),null,'the map calls it a house');
  assert.equal(one(record('strip',60,14),place('bank','First Bank')),null);
  assert.equal(one(record('retail',16,14),place('gas_station','Speedway'),place('fast_food_restaurant','Jack in the Box')),null);
  assert.equal(one(record('mainstreet',14,20,{near:{touching:2}}),place('bank','First Bank')),null);
});
test('a pin on the lot goes to the one building beside it',()=>{
  const main={road:{cls:'primary',dist:25}},r=record('house',20,14,main),pin=place('fast_food_restaurant','KFC',{x:30,z:6});
  assert.equal(one(r,pin).kind,'pad');
  const other=record('retail',12,12,{},{id:'b2',box:[42,0,54,12]});other.reg.ring=box(42,0,12,12);
  assert.equal(premisesOf([r,other],[pin]).size,0,'about as near to the next building');
  assert.equal(one(r,{...pin,confidence:.8}),null);
});
test('the painted fields of a shed cover its wall once, whatever the scheme',()=>{
  const c=[.5,.5,.5];
  for (const kind of ['bands','blocks','plain','ribbed']) for (const [len,H] of [[12,5],[90,9.5],[30,4.2]]) for (const second of [null,c]) {
    const fields=shedFields({kind,wall:c,paint:c,dark:c,foot:c,second},len,H,3);
    assert.ok(Math.abs(fields.reduce((t,f)=>t+(f.b-f.a)*(f.hi-f.lo),0)-len*H)<1e-6,`${kind} ${len} ${H}`);
    assert.ok(fields.every(f=>f.hi>f.lo && f.b>f.a));
  }
});
test('a building full of firms is an office, one with shops among them is not',()=>{
  const r=record('bigbox',90,45,{},{kind:'commercial'}),firms=['accountant','attorney_or_law_firm','employment_agency','hospice','professional_service'].map((c,i)=>place(c,'Firm '+i,{x:8+i*9}));
  assert.equal(fullOfDesks(r,firms),true);
  assert.equal(fullOfDesks(r,firms.slice(1)),false);
  assert.equal(fullOfDesks(r,[...firms,place('shoe_store','Shoes'),place('pizza_restaurant','Pizza')]),false);
  assert.equal(fullOfDesks(record('mainstreet',30,20,{near:{touching:2}}),firms),false);
});
test('an untagged hall with a school recorded in it is a school, a music school in a shop row is not',()=>{
  const r=record('warehouse',90,50),pin=place('elementary_school','North Elementary School',{x:40,z:20,confidence:.93});
  assert.equal(schoolHouse(r,[pin]),true);
  assert.equal(schoolHouse(r,[{...pin,category:'music_school',name:'Great Lakes School of Music'}]),false);
  assert.equal(schoolHouse(r,[{...pin,x:120}]),false);
  assert.equal(schoolHouse(record('warehouse',90,50,{},{kind:'warehouse'}),[pin]),false);
});


test('a place with the whole footprint has a use even without a building tag',()=>{
  const sites=[
    ['library','Hill Public Library','library','civic'],
    ['dialysis_clinic','River Kidney Care','clinic','civic'],
    ['used_auto_dealer','North Auto Sales','dealer','retail'],
    ['car_wash','Main Car Wash','carwash','pad'],
    ['self_storage_facility','City Self Storage','storage','warehouse'],
  ];
  for (const [category,name,type,kind] of sites) {
    const r=record('warehouse',28,20),p=place(category,name);
    assert.deepEqual(one(r,p),{type,kind,place:p,...(type==='carwash'?{}:{inferred:true})});
    assert.equal(one(record('house',28,20,{},{kind:'house'}),p),null);
    assert.equal(one(r,{...p,confidence:.48}),null);
  }
});

test('a small untagged wash can take a nearby named pin',()=>{
  const p=place('car_wash','Main Car Wash',{x:-1});
  assert.deepEqual(one(record('house',12,11,{wid:11}),p),{type:'carwash',kind:'pad',place:p,inferred:true});
});

test('the premises and its occupants must agree',()=>{
  const r=record('strip',30,23),p=place('public_health_clinic','Ridge Health Clinic');
  const tenant=place('family_practice','Family Practice'),shop=place('grocery_store','Corner Foods');
  assert.equal(one(r,tenant,p).type,'clinic');
  assert.equal(one(r,tenant,p,shop),null);
  assert.equal(one(r,shop,p,tenant),null);
  assert.equal(one(r,place('library','Little Free Library')),null);
  assert.equal(one(record('office',22,22,{},{name:'Federal Archives'}),place('library','Downtown Library')),null);
  assert.equal(one(r,place('auto_dealer','East Auto Sales'),place('automotive_repair','Cedar Auto Repair'))?.type,'tyres');
  assert.equal(one(record('civic',20,20,{height:19}),p),null);
});

test('a displaced pin on a paved lot must pick one building unambiguously',()=>{
  const r=record('house',20,12,{lot:{parking:.2}}),p=place('library','Town Library',{x:22});
  const other=record('office',18,20,{},{id:'b2',box:[24,0,42,20]});
  other.reg.ring=box(24,0,18,20);
  assert.equal(one(r,p).type,'library');
  assert.equal(premisesOf([r,other],[p]).size,0);
  assert.equal(premisesOf([other,r],[p]).size,0);
  assert.equal(one(record('house',20,12,{zone:{residential:true}}),p),null);
  assert.equal(one({...r,parts:{solids:[{y0:5}]}},p),null);
});

test('the building takes the name of its main occupant, even with a separate service desk',()=>{
  for (const [category,name,len,w,tag] of [
    ['dialysis_clinic','River Kidney Care',42,18,''],
    ['auto_dealer','North Motors',50,26,'retail'],
    ['used_auto_dealer','North Auto Sales',20,10,''],
  ]) {
    const t=site(),b={...rectangle(len,w),kind:tag,height:4.5,levels:1,minHeight:0};
    t.vectors.buildings=t.vectors.nearBuildings=[b];
    t.vectors.roads=[road([[-90,-25],[90,-25]])];
    t.vectors.places=[place(category,name,{x:0,z:tag?-w/2-7:0,confidence:.94})];
    if (tag) t.vectors.places.push(place('automotive_repair','Tires & Service',{x:5,z:-3,confidence:.96}));
    t.buildingPlan=planBuildings(t);
    const p=t.buildingPlan.buildings[0],near=generateBuildings(t);
    if (category==='dialysis_clinic') assert.ok(p.kind==='civic' && p.clinic);
    else assert.ok(p.trade==='dealer' && p.premises==='dealer');
    assert.deepEqual(near.meta.signs.map(s=>s.text),[name]);
    assert.deepEqual(near.meta.errors,[]);
    assert.deepEqual(generateFarBuildings(t).meta.errors,[]);
  }
});
