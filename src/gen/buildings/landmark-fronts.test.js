import test from 'node:test';
import assert from 'node:assert/strict';
import {theatreName,bayHall} from './landmark-fronts.js';
import {soleCounter} from './street-wall.js';

const at=(w,d)=>({ring:[[0,0],[w,0],[w,d],[0,d]],box:[0,0,w,d]});
const hall=(b={},o={})=>({kind:'mainstreet',seed:5,b:{name:'Bijou Theatre',kind:'entertainment',area:700,...b},reg:at(20,35),massing:{height:10,storeys:1},biz:null,...o});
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
