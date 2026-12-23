import test from 'node:test';
import assert from 'node:assert/strict';
import {match,rank,words} from './place-rank.js';
import {bearingTo,compass,metres,say} from '../game/nav/geo.js';

const here={lat:41.98,lon:-91.67};
const at=(title,detail,lat,lon,extra={})=>({title,detail,name:`${title}, ${detail}`,lat,lon,kind:'house',...extra});
const culvers=[at("Culver's",'6541 South Cicero Avenue, Chicago, IL',41.77,-87.74,{order:0}),at("Culver's",'Sussex, WI',43.13,-88.22,{order:1}),at("Culver's",'Blairs Ferry Road, Cedar Rapids, IA',42.035,-91.68,{order:2}),at('Culvers Drive','Orion, MI',42.78,-83.24,{kind:'street',order:3})];

test('nearby comes first among equals',()=>{
  assert.match(rank('culvers',culvers,here)[0].detail,/Cedar Rapids, IA/);
  assert.equal(rank('culvers',culvers,null)[0].detail,'6541 South Cicero Avenue, Chicago, IL');
});
test('a distant place named exactly is found first',()=>{
  const got=rank('culvers sussex wi',culvers,here)[0];
  assert.equal(got.detail,'Sussex, WI');
  const miami=[at('Miami Street','Cedar Rapids, IA',41.97,-91.69,{kind:'street',order:0}),at('Miami','FL',25.77,-80.19,{kind:'city',fame:1,order:0}),at('Miami','AZ',33.4,-110.87,{kind:'locality',fame:.2,order:5})];
  assert.equal(rank('miami',miami,here)[0].detail,'FL');
  assert.equal(rank('miami street',miami,here)[0].title,'Miami Street');
  assert.equal(rank('miami az',miami,here)[0].detail,'AZ');
});
test('a house number outweighs distance',()=>{
  const list=[at('300 Broadway','Marion, IA',42.03,-91.6,{exact:true}),at('400 Broadway','New York, NY',40.72,-74,{exact:true})];
  assert.equal(rank('400 broadway new york',list,here)[0].title,'400 Broadway');
});
test('abbreviations, accents and slips',()=>{
  assert.deepEqual(words("St. Mary's Café"),['st','marys','cafe']);
  assert.ok(match('main st',at('Main Street','Marion, IA',0,0))>.9);
  assert.ok(match('savanah',at('Savannah','GA',0,0))>.25);
  assert.ok(match('zebra',at('Savannah','GA',0,0))===0);
});
test('repeats of one door or street are one suggestion',()=>{
  const list=[at('Main Street','North Liberty, IA',41.75,-91.61,{kind:'street'}),at('Main Street','North Liberty, IA',41.751,-91.6,{kind:'street'}),at('A','1 X',42,-91,{door:'1 X Y'}),at('B','1 X',42,-91,{door:'1 X Y'})];
  assert.equal(rank('main street north liberty',list,here).length,2);
});
test('distance and direction are said plainly',()=>{
  const b={lat:41.98,lon:-91.47};
  assert.ok(Math.abs(metres(here,b)-16545)<60);
  assert.equal(compass(bearingTo(here,b)),'E');
  assert.deepEqual([say(40),say(250),say(1609),say(40000),say(2e6)],['130 ft','800 ft','1.0 mi','25 mi','1,243 mi']);
  assert.equal(say(420,'metric'),'420 m');
});
