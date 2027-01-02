import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseStands} from './stand-plan.js';

const place=(x,z,cost)=>({x,y:20,z,cost:Float32Array.from(cost)}),X=Infinity;

test('one place that shows the whole walk is kept',()=>{
  assert.deepEqual(chooseStands([place(0,0,[1,1,1,1]),place(50,0,[0,2,0,2])],4),[{place:0,from:0,to:3}]);
});
test('it moves on before the walk goes out of sight, and not to where it would be lost next',()=>{
  // The second is the best for the middle, but the way ends out of its sight and out of reach of any other.
  const plan=chooseStands([place(0,0,[0,0,24,24,X,X]),place(90,0,[X,0,0,0,24,24]),place(90,40,[X,X,3,3,3,3])],6);
  assert.deepEqual(plan.map(p=>p.place),[0,2]);
  assert.deepEqual([plan[0].from,plan.at(-1).to],[0,5]);
  for (let k=1;k<plan.length;k++) assert.equal(plan[k].from,plan[k-1].to+1);
});
test('a flight that is dear is not taken where another will do',()=>{
  const places=[place(0,0,[0,0,X,X]),place(60,0,[X,X,0,0]),place(70,0,[X,X,1,1])];
  assert.deepEqual(chooseStands(places,4).map(p=>p.place),[0,1]);
  assert.deepEqual(chooseStands(places,4,(a,b)=>b===places[1]?14:0).map(p=>p.place),[0,2]);
});
test('where every flight on is dear, the least dear is taken, and each is asked about at the moment it would be flown',()=>{
  const from=place(0,0,[0,0,0,X,X,X]),on=Array.from({length:50},(_,k)=>place(60+k,0,[X,X,X,0,0,0])),asked=[];
  const plan=chooseStands([from,...on],6,(a,b,i)=>{asked.push(i);return b===on[7]?40:300+b.x;});
  assert.equal(plan.length,2);assert.equal(plan[1].place,8);
  assert.ok(asked.every(i=>i===3));
});
test('where nothing shows a stretch it says so',()=>{
  assert.deepEqual(chooseStands([place(0,0,[0,X])],2),[]);assert.deepEqual(chooseStands([],3),[]);
});
