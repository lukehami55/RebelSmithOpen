import test from 'node:test';
import assert from 'node:assert/strict';
import {ODDS,TYPE_NAMES,lookOf,porchSeen,typeOf,rowLook,rowYear} from './types.js';
import {solid,heightAt} from './roof.js';
import {whole} from './fronts.js';

const house=o=>({year:1920,group:'midwest',form:'two',storeys:2,wide:8,deep:11,area:88,across:null,hip:null,slope:null,clad:'lap',gable:false,...o});
const drawn=h=>{const seen=new Set();for (let i=0;i<400;i++) seen.add(typeOf(h,{seed:i*7919+3,key:i>>4,fix:[i*151,i*97]}));return seen;};

test('no type asks for a form the measured roof rules out',()=>{
  // A gable to the street has no ridge along it, and a full hip is neither.
  for (const t of ['homestead','colonial']) assert.ok(!drawn(house({across:true,hip:.05,slope:.8})).has(t),t);
  for (const t of ['gablefront','double']) assert.ok(!drawn(house({across:false,hip:.05,slope:.8})).has(t),t);
  for (const t of ['gablefront','double','homestead']) assert.ok(!drawn(house({across:true,hip:.95,slope:.5})).has(t),t);
  assert.ok(drawn(house({across:true,hip:.95,slope:.5})).has('foursquare'));
  assert.ok(!drawn(house({across:false,hip:.05,slope:.3})).has('tudor'));
});
test('a low house gets no two-storey type and a new one no old type',()=>{
  const low=drawn(house({form:'ranch',storeys:1,year:1958,wide:15,deep:9})),late=drawn(house({year:2006,wide:14}));
  for (const t of ['foursquare','garrison','plainbox','multigable','colonial']) assert.ok(!low.has(t),t);
  for (const t of ['foursquare','gablefront','queenanne','tudor','homestead','bungalow']) assert.ok(!late.has(t),t);
});
test('every type can be put together from any house and says the same twice',()=>{
  for (const type of TYPE_NAMES) for (const h of [house({}),house({year:1965,clad:'brick'}),house({form:'ranch',storeys:1,year:1995,clad:'stucco',group:'desert'})]) {
    assert.ok(Number.isFinite(Number(ODDS[type](h))),type);
    const o={seed:12345,fix:[4000,9000]};
    assert.deepEqual(lookOf(type,h,o),lookOf(type,h,o));
  }
});
test('a porch cut from under the main roof leaves the roof as it was',()=>{
  const o={rect:[0,0,8,11],eave:3,slope:.6,form:'gable',axis:'v',over:[.4,.4,.4,.4]},s=solid(o),cut=solid({...o,rect:[0,0,8,9],inset:[0,2,0,0]});
  for (const [u,v] of [[1,1],[4,5],[7,10]]) for (const t of [cut,whole(cut)]) assert.ok(Math.abs(heightAt(t,u,v)-heightAt(s,u,v))<1e-6);
  assert.equal(cut.box[3],9);
});
test('the survey says whether a row has porches, and says nothing where it saw little',()=>{
  const cols=80,reg={box:[-3,-6,3,6],frame:{world:(u,v)=>[u,v]}},grid=(tall,bare)=>{const g={bounds:[-40,-40,40,40],cols,rows:cols,tall:new Uint8Array(cols*cols),bare:new Uint8Array(cols*cols)};for (let c=0;c<cols;c++) for (const r of [46,47]) {g.tall[r*cols+c]=tall;g.bare[r*cols+c]=bare;}return g;};
  assert.equal(porchSeen(grid(1,1),reg,1),true);assert.equal(porchSeen(grid(0,1),reg,1),false);assert.equal(porchSeen(grid(0,0),reg,1),null);assert.equal(porchSeen(null,reg,1),null);
  assert.equal(porchSeen(grid(1,1),reg,3),null);
  for (const seen of [true,false]) assert.equal(rowLook(1920,'northeast',[5e6,2e6],{seen}).porch,seen);
});
test('a row the census calls 1938 was built before 1931, a late or a western one keeps its year',()=>{
  for (let i=0;i<200;i++) {
    const fix=[5e6+i*130,2e6],y=rowYear({state:36,year:1938},fix).year;
    assert.ok(y>=1865 && y<=1930,String(y));
  }
  for (const b of [{state:36,year:1975},{state:6,year:1938}]) assert.equal(rowYear(b,[5e6,2e6]),b);
});
test('eaves differ from house to house within what was measured, and moulded heads end with the first war',()=>{
  const of=(type,o)=>Array.from({length:300},(_,i)=>lookOf(type,house(o),{seed:i*7919+3,fix:[i*151,i*97]})),span=l=>{const s=l.map(q=>q.over).sort((a,b)=>a-b);return [s[0],s[15],s[284],s.at(-1)];};
  const ranch=span(of('ranch',{form:'ranch',storeys:1,year:1958})),cape=span(of('cape',{year:1948}));
  assert.ok(ranch[0]>=.1 && ranch[3]<=.88 && ranch[2]-ranch[1]>.4,ranch.join());
  assert.ok(cape[3]<=.35,cape.join());
  const share=(year,k)=>of('homestead',{year}).filter(q=>q[k]).length/300;
  assert.ok(share(1900,'hood')>.2 && share(1900,'hood')<.4);
  assert.equal(share(1925,'hood'),0);
  // The year the census table gives a street from before 1940.
  assert.ok(share(1938,'hood')>.2);
});
