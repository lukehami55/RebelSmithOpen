import test from 'node:test';
import assert from 'node:assert/strict';
import {match,rank,words} from './place-rank.js';
import {bearingTo,compass,metres,say} from '../game/nav/geo.js';

const here={lat:45.03,lon:-93.4};
const at=(title,detail,lat,lon,extra={})=>({title,detail,name:`${title}, ${detail}`,lat,lon,kind:'house',...extra});
const culvers=[at("Culver's",'6541 South Cicero Avenue, Chicago, IL',41.77,-87.74,{order:0}),at("Culver's",'Sussex, WI',43.13,-88.22,{order:1}),at("Culver's",'4335 Peony Lane, Plymouth, MN',45.035,-93.5,{order:2}),at('Culvers Drive','Orion, MI',42.78,-83.24,{kind:'street',order:3})];

test('nearby comes first among equals',()=>{
  assert.match(rank('culvers',culvers,here)[0].detail,/Plymouth, MN/);
  assert.equal(rank('culvers',culvers,null)[0].detail,'6541 South Cicero Avenue, Chicago, IL');
});
test('a distant place named exactly is found first',()=>{
  const got=rank('culvers sussex wi',culvers,here)[0];
  assert.equal(got.detail,'Sussex, WI');
  const miami=[at('Miami Street','Plymouth, MN',45.02,-93.42,{kind:'street',order:0}),at('Miami','FL',25.77,-80.19,{kind:'city',fame:1,order:0}),at('Miami','AZ',33.4,-110.87,{kind:'locality',fame:.2,order:5})];
  assert.equal(rank('miami',miami,here)[0].detail,'FL');
  assert.equal(rank('miami street',miami,here)[0].title,'Miami Street');
  assert.equal(rank('miami az',miami,here)[0].detail,'AZ');
});
test('a house number outweighs distance',()=>{
  const list=[at('300 Broadway','Robbinsdale, MN',45.03,-93.34,{exact:true}),at('400 Broadway','New York, NY',40.72,-74,{exact:true})];
  assert.equal(rank('400 broadway new york',list,here)[0].title,'400 Broadway');
});
test('abbreviations, accents and slips',()=>{
  assert.deepEqual(words("St. Mary's Café"),['st','marys','cafe']);
  assert.ok(match('main st',at('Main Street','Osseo, MN',0,0))>.9);
  assert.ok(match('plymoth',at('Plymouth','MN',0,0))>.25);
  assert.ok(match('zebra',at('Plymouth','MN',0,0))===0);
});
test('repeats of one door or street are one suggestion',()=>{
  const list=[at('Main Street','Maple Grove, MN',45.09,-93.44,{kind:'street'}),at('Main Street','Maple Grove, MN',45.091,-93.43,{kind:'street'}),at('A','1 X',45,-93,{door:'1 X Y'}),at('B','1 X',45,-93,{door:'1 X Y'})];
  assert.equal(rank('main street maple grove',list,here).length,2);
});
test('distance and direction are said plainly',()=>{
  const b={lat:45.03,lon:-93.2};
  assert.ok(Math.abs(metres(here,b)-15720)<60);
  assert.equal(compass(bearingTo(here,b)),'E');
  assert.deepEqual([say(40),say(250),say(1609),say(40000),say(2e6)],['130 ft','800 ft','1.0 mi','25 mi','1,243 mi']);
  assert.equal(say(420,'metric'),'420 m');
});
