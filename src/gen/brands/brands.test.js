import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOGUE} from './catalogue.js';
import {assignPlaces,recipeFor,shareBays} from './match.js';
import {departmentOf,sameBusiness,signText,unfit} from './names.js';
import {WALL} from '../buildings/style.js';

const place=(name,x=0,z=0,o={})=>({id:name+x,name,brand:'',category:'restaurant',kinds:['food_and_drink','restaurant'],confidence:.9,x,z,...o});
const box=(id,kind,w,n,e,s,name='')=>({id,kind,ring:[[w,n],[e,n],[e,s],[w,s]],box:[w,n,e,s],area:(e-w)*(s-n),name});

test('recipes are complete and only use this kit\'s finishes',()=>{
  const ids=new Set();
  for (const r of CATALOGUE) {
    assert.ok(!ids.has(r.id),r.id);
    ids.add(r.id);
    for (const c of [r.ink,r.trim,r.accent,r.panel,r.panel2,r.tint,r.awning,r.wall[1],r.base?.[1],...(r.stripes ?? []),...Object.values(r.fuel ?? {})]) if (c!==undefined) assert.match(c,/^#[\da-f]{6}$/,`${r.id} ${c}`);
    assert.ok(WALL[r.wall[0]]!==undefined && (!r.base || WALL[r.base[0]]!==undefined),r.id);
    assert.ok(r.hotel || r.fit?.length===2,r.id);
    assert.ok(['parapet','mansard','hip'].includes(r.roof),r.id);
  }
  assert.ok(ids.size>90);
});

test('a brand needs its own name, not a word of it',()=>{
  assert.equal(recipeFor(place("Culver\u2019s",0,0,{brand:"Culver's"})).id,'culvers');
  assert.equal(recipeFor(place('Target',0,0,{category:'department_store'})).id,'target');
  assert.equal(recipeFor(place('Shell Knob Dental',0,0,{category:'dentist',kinds:['health_care']})),null);
  assert.equal(recipeFor(place('Safeway Driving School',0,0,{brand:'Safeway Driving School',category:'driving_school',kinds:['education']})),null);
  assert.equal(recipeFor(place('Chase Field',0,0,{category:'stadium',kinds:['sports']})),null);
});

test('names are lettered as signs carry them',()=>{
  assert.equal(signText(place('Alpine Staffing Inc')),'Alpine Staffing');
  assert.equal(signText(place('Bomberg, Hanson & Associates, LLC')),'Bomberg, Hanson & Associates');
  assert.equal(signText(place('Steve Riebel - State Farm Insurance Agent',0,0,{brand:'State Farm'})),'State Farm');
  assert.equal(signText(place('WALMART #001864')),'WALMART');
  assert.ok(!/\u2019/.test(signText(place('Nong\u2019s Thai Cuisine'))));
});

test('machines, departments and homes put no name on a building',()=>{
  for (const n of ['U.S. Bank ATM','Redbox','Amazon Locker - Ngo','Coinstar Kiosk','UPS Access Point location']) assert.ok(unfit(place(n)),n);
  const anchor=place('Walmart',0,0,{brand:'Walmart',category:'superstore'});
  assert.ok(departmentOf(place('Walmart Pharmacy'),anchor));
  assert.ok(sameBusiness(place('Flooring America'),place('Flooring America Floors of Distinction')));
  const out=assignPlaces([box('home','house',0,0,12,10)],[place('Better Traction',6,5,{category:'business_consulting'})]);
  assert.equal(out.size,0);
});

test('the surest fitting business names a lone building',()=>{
  const out=assignPlaces([box('a','pad',-12,-9,12,9)],[
    place('Flooring America',-3,8,{category:'flooring_store',kinds:['shopping'],confidence:.99}),
    place("Culver's",-2,-10,{brand:"Culver's",category:'burger_restaurant',confidence:.99})]);
  assert.equal(out.get('a').anchor.brand,'culvers');
});

test('a filling station names its canopy and its shop',()=>{
  const out=assignPlaces([box('roof','canopy',-10,-10,10,10),box('shop','pad',18,-8,36,8)],[place('Holiday Stationstores',0,2,{category:'convenience_store',kinds:['shopping'],confidence:.93}),place('Circle K',1,1,{brand:'Circle K',category:'convenience_store',confidence:.8})]);
  assert.equal(out.get('roof').fuel,true);
  assert.equal(out.get('shop').anchor.brand,out.get('roof').anchor.brand);
});

test('a station mapped in the shop keeps the forecourt and leaves unrelated buildings alone',()=>{
  const station=place('Holiday',24,1,{category:'gas_station'}),roof=box('roof','canopy',-10,-10,10,10);
  const list=[roof,box('shop','pad',18,-8,36,8),box('school','school',-26,-10,-11,10)];
  const out=assignPlaces(list,[station]);
  assert.equal(out.get('shop').fuel,true);
  assert.equal(out.get('roof').anchor.brand,out.get('shop').anchor.brand);
  const lone=assignPlaces([roof,list[2],box('clinic','retail',-10,12,10,24,'Medical Center'),box('walk','canopy',-12,11,12,13)],[{...station,x:0}]);
  assert.deepEqual([...lone.keys()],['roof']);
  const named=assignPlaces([roof,box('other','pad',12,-8,25,8),box('shop','pad',-28,-8,-16,8,'Holiday')],
    [{...station,name:'Holiday Stationstores',x:0}]);
  assert.equal(named.get('shop').fuel,true);
  assert.equal(named.has('other'),false);
});

test('tenants keep their order along a strip and share it evenly when their points coincide',()=>{
  const list=['a','b','c','d'].map((text,i)=>({item:{text},s:i*10+3}));
  assert.deepEqual(shareBays(list,4,40).map(q=>q.i),[0,1,2,3]);
  assert.deepEqual(shareBays(list.map(q=>({...q,s:20})),8,64).map(q=>q.i),[1,3,5,7]);
  const tight=shareBays([{item:{text:'a'},s:38},{item:{text:'b'},s:39},{item:{text:'c'},s:1}],4,40);
  assert.equal(new Set(tight.map(q=>q.i)).size,3);
  for (const q of tight) assert.ok(q.i>=0 && q.i<4);
  assert.equal(tight[0].item.text,'c');
});
