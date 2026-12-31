import test from 'node:test';
import assert from 'node:assert/strict';
import {GAP,sideLamps} from './side-lamps.js';

const nodes=new Map(),node=(x,z)=>{const k=x+','+z;if (!nodes.has(k)) nodes.set(k,{key:k,x,z});return nodes.get(k);};
const edge=(id,a,b,more={})=>({id,name:id.replace(/\d+$/,''),cls:'residential',rank:4,half:4,density:4,trimA:5,trimB:5,points:[a,b],a:node(...a),b:node(...b),
  length:Math.hypot(b[0]-a[0],b[1]-a[1]),box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],...more});
// Two streets that cross at 200,100, and one that ends on the first at 400,100.
const town=()=>[edge('Oak1',[0,100],[200,100]),edge('Oak2',[200,100],[400,100]),edge('Oak3',[400,100],[600,100]),
  edge('Elm1',[200,0],[200,100]),edge('Elm2',[200,100],[200,300]),edge('Ash1',[400,100],[400,300])];
const at=(list,x,z,r)=>list.filter(q=>Math.hypot(q.p.x-x,q.p.z-z)<r);

test('every junction has one lamp, just past the curve of the kerb',()=>{
  const list=sideLamps(town());
  assert.equal(at(list,200,100,16).length,1);
  assert.equal(at(list,400,100,16).length,1);
  // The street that goes on has it, not the one that ends there.
  assert.ok(at(list,400,100,16)[0].edge.name==='Oak');
  for (const q of list.filter(q=>q.corner)) assert.equal(Math.min(q.d,q.edge.length-q.d),8);
});
test('between two corners lamps stand evenly, about a step apart, and a short block has none but its corners',()=>{
  const list=sideLamps(town()).filter(q=>q.edge.id==='Oak2' && !q.corner).map(q=>q.d).sort((a,b)=>a-b);
  assert.equal(list.length,Math.round(200/GAP)-1);
  assert.ok(list.every((d,i)=>Math.abs(d-200*(i+1)/(list.length+1))<1e-9));
  const short=sideLamps([edge('Oak1',[0,100],[70,100]),edge('Elm1',[0,0],[0,100]),edge('Elm2',[0,100],[0,200]),edge('Fir1',[70,0],[70,100]),edge('Fir2',[70,100],[70,200])]);
  assert.equal(short.filter(q=>q.edge.id==='Oak1' && !q.corner).length,0);
});
test('a street has its lamps on one side, whichever way its pieces were drawn, and the order of the list does not matter',()=>{
  const turned=town().map(e=>e.id==='Oak2'?edge('Oak2',[400,100],[200,100]):e);
  for (const list of [sideLamps(town()),sideLamps(turned)]) {
    const oak=list.filter(q=>q.edge.name==='Oak').map(q=>Math.sign(q.p.dx)*q.side);
    assert.equal(new Set(oak).size,1);
  }
  const key=l=>l.map(q=>`${q.edge.id} ${q.d.toFixed(3)} ${q.side}`).sort().join();
  assert.equal(key(sideLamps(town())),key(sideLamps(town().reverse())));
});
test('main streets, freeways, drives and bridges are left to their own rules, but a corner on a main street is lit',()=>{
  const list=sideLamps([edge('Main1',[0,0],[200,0],{rank:6,cls:'secondary'}),edge('Main2',[200,0],[400,0],{rank:6,cls:'secondary'}),edge('Elm1',[200,0],[200,180]),
    edge('Drive1',[200,180],[260,180],{cls:'service',rank:1}),edge('Span1',[200,180],[200,400],{bridge:true})]);
  assert.ok(list.length && list.every(q=>q.edge.name==='Elm'));
  assert.equal(at(list,200,0,12).length,1);
});
