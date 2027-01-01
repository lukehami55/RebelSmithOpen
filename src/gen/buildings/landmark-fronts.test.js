import test from 'node:test';
import assert from 'node:assert/strict';
import {theatreName,bankFront,bayHall} from './landmark-fronts.js';
import {soleCounter} from './street-wall.js';

const at=(w,d)=>({ring:[[0,0],[w,0],[w,d],[0,d]],box:[0,0,w,d]});
const hall=(b={},o={})=>({kind:'mainstreet',seed:5,b:{name:'Bijou Theatre',kind:'entertainment',area:700,...b},reg:at(20,35),massing:{height:10,storeys:1},biz:null,...o});
const bank=(b={},o={})=>({kind:'mainstreet',seed:5,b:{name:'Farmers Bank',kind:'',area:360,...b},reg:at(15,24),corner:[1],f:{year:0,lot:{parking:0},region:{biome:'midwest'}},massing:{height:10,storeys:2},biz:null,...o});
const tenant=(text,category,confidence=.9)=>({text,place:{name:text,category,confidence}});

test('a marquee is for a building with the name and the size of a hall',()=>{
  assert.equal(theatreName(hall()),'Bijou Theatre');
  assert.equal(theatreName(hall({name:'Bijou Lofts'})),'');
  assert.equal(theatreName(hall({area:200})),'');
  assert.equal(theatreName(hall({},{massing:{height:4.5,storeys:1}})),'','too low for a balcony');
  assert.equal(theatreName(hall({},{reg:at(20,20)})),'','too short for a hall');
  assert.equal(theatreName(hall({name:''},{biz:{tenants:[tenant('Bijou Theatre','theatre_venue')]}})),'Bijou Theatre');
  assert.equal(theatreName(hall({name:''},{biz:{tenants:[tenant('Theatre Supplies','retail')]}})),'');
});

test('the front of an old bank is for its own corner building of the right size',()=>{
  assert.match(bankFront(bank()),/^(brick|temple|deco)$/);
  assert.equal(bankFront(bank({},{f:{year:1912,lot:{},region:{}}})),'temple');
  assert.equal(bankFront(bank({},{f:{year:1890,lot:{},region:{}}})),'brick');
  for (const [why,p] of Object.entries({
    'newer':bank({},{f:{year:1972,lot:{},region:{}}}),'not on a corner':bank({},{corner:[]}),'a branch with lanes':bank({},{trade:'bank'}),'its own car park':bank({},{f:{year:0,lot:{parking:.5},region:{}}}),
    'too low':bank({},{massing:{height:4.6,storeys:1}}),'too large':bank({area:1500}),'not a shop row':bank({},{kind:'office'}),'a street of that name':bank({name:'Bank Street Lofts'}),'a block of shops of that name':bank({name:'Bank Block'}),
    'a name with shops in it':bank({},{biz:{tenants:[tenant('Books','bookstore'),tenant('Cuts','barber')]}}),
    'one tenant of several':bank({name:''},{biz:{tenants:[tenant('Cafe','cafe'),tenant('Farmers Bank','bank'),tenant('Books','bookstore')]}}),
    'an office over it':bank({name:''},{biz:{tenants:[tenant('Farmers Bank','bank'),tenant('Hale Law','attorney_or_law_firm')]}}),
  })) assert.equal(bankFront(p),'',why);
  assert.ok(bankFront(bank({name:''},{biz:{tenants:[tenant('Farmers Bank','bank')]}})));
});

test('a theatre among shops of one building has its marquee over its own bay',()=>{
  const p=hall({name:''});
  assert.equal(bayHall(p,tenant('Bijou Cinema','movie_theater')),'Bijou Cinema');
  assert.equal(bayHall(p,tenant('Cinema Nails','nail_salon')),'');
  assert.equal(bayHall(hall({area:200}),tenant('Bijou Cinema','movie_theater')),'','no room for a hall');
  assert.equal(bayHall(p,null),'');
});

test('the only business of a building in a row, where it is a bank or a clinic, has the whole front',()=>{
  const of=(...tenants)=>({b:{area:400},biz:{tenants}}),it=tenant('Farmers Bank','bank');
  assert.equal(soleCounter(of(it)),it);
  assert.ok(soleCounter(of(tenant('Elm Clinic','medical_clinic'))) || soleCounter(of(tenant('Elm Clinic','clinic'))));
  assert.equal(soleCounter(of(it,tenant('Books','bookstore'))),null);
  assert.equal(soleCounter(of(tenant('Books','bookstore'))),null,'others may be there whom nobody mapped');
  assert.equal(soleCounter({b:{area:2400},biz:{tenants:[it]}}),null);
  assert.equal(soleCounter({b:{area:400},biz:null}),null);
});
