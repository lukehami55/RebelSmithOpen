import test from 'node:test';
import assert from 'node:assert/strict';
import {PROJECTILES} from './projectiles.js';

const said=[];
globalThis.location=new URL('https://site.test/RebelSmithOpen/simulator.html?mode=destruction&quality=low&at=1,2');
globalThis.chrome={webview:{postMessage:t=>said.push(t)}};
const {BALLS,addressOf,offered,pinsFrom,tellBall}=await import('./balls.js');

test('every ball there is has a card; a launcher that chose the ball itself is given none',()=>{
  assert.deepEqual(BALLS.map(b=>b.id).toSorted(),Object.keys(PROJECTILES).toSorted());
  assert.equal(offered(),false);tellBall('golf');assert.deepEqual(said,[]);
  globalThis.rebelsmith={balls:true};
  assert.equal(offered(),true);tellBall('golf');assert.deepEqual(said,['rs:ball:golf']);
});

test('another ball begins with the same pins, and nothing of them is sent to a server',()=>{
  const pins={start:{lat:40.7484401,lon:-73.985664,name:'Rock & Roll, 5th; Ave #3'},target:{lat:40.75,lon:-73.98,name:null}};
  const url=new URL(addressOf('soccer',pins));
  assert.deepEqual(Object.fromEntries(url.searchParams),{mode:'destruction',quality:'low',projectile:'soccer'});
  assert.deepEqual(pinsFrom(url.hash),{start:{lat:40.74844,lon:-73.985664,name:pins.start.name},target:pins.target});
  assert.equal(pinsFrom(new URL(addressOf('soccer',{start:pins.start,target:null})).hash).target,null);
});
test('an address that holds no pins in the lower 48 is no address of a round',()=>{
  for (const hash of ['','#map','#go=','#go=1,2,','#go=40.7,-73.9,;91,0,','#go=x,y,']) assert.equal(pinsFrom(hash),null,hash);
});
