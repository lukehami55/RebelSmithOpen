import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOSE_HOMES,LONG,sideLamps} from './side-lamps.js';

const nodes=new Map(),node=(x,z)=>{const k=x+','+z;if (!nodes.has(k)) nodes.set(k,{key:k,x,z});return nodes.get(k);};
const edge=(id,a,b,more={})=>({id,name:id.replace(/\d+$/,''),cls:'residential',rank:4,half:4,density:12,trimA:5,trimB:5,points:[a,b],a:node(...a),b:node(...b),
  length:Math.hypot(b[0]-a[0],b[1]-a[1]),box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],...more});
// Two streets that cross at 200,100, and one that ends on the first at 400,100.
const town=()=>[edge('Oak1',[0,100],[200,100]),edge('Oak2',[200,100],[400,100]),edge('Oak3',[400,100],[600,100]),
  edge('Elm1',[200,0],[200,100]),edge('Elm2',[200,100],[200,300]),edge('Ash1',[400,100],[400,300])];
const at=(list,x,z,r)=>list.filter(q=>Math.hypot(q.p.x-x,q.p.z-z)<r);

const lit=(list,x,z)=>at(list.filter(q=>q.corner),x,z,16).length;
// A row of streets that end on Oak from the south, so far apart.
const row=(step,n=4,more={})=>[edge('Oak0',[-200,0],[0,0],more),...Array.from({length:n},(_,i)=>edge(`Oak${i+1}`,[i*step,0],[(i+1)*step,0],more)),...Array.from({length:n},(_,i)=>edge(`${'ABCDEFGHIJ'[i]}st1`,[i*step,0],[i*step,300],more))];

test('where four ways meet stands one lamp, just past the curve of the kerb, whatever the age of the homes',()=>{
  for (const year of [1920,1985,2010,null]) {
    const list=sideLamps(town(),()=>year);
    assert.equal(lit(list,200,100),1);
    for (const q of list.filter(q=>q.corner)) assert.equal(Math.min(q.d,q.edge.length-q.d),8);
  }
  // The street that goes on has it, not the one that ends there.
  assert.ok(at(sideLamps(town()),400,100,16)[0].edge.name==='Oak');
});
test('corners of three ways: all lit among older homes; among newer ones only those that stand alone',()=>{
  const count=(step,year,more)=>{const list=sideLamps(row(step,6,more),()=>year);return Array.from({length:6},(_,i)=>lit(list,i*step,0)).reduce((a,b)=>a+b);};
  assert.equal(count(60,1940),6);
  assert.equal(count(60,null),6);
  assert.equal(count(60,1995),0);
  assert.equal(count(150,1995),6);
  // Hardly a home about.
  assert.equal(count(150,1940,{density:3}),0);
});
test('between two lit corners: none in a common block, one in a long one, more where homes stand close',()=>{
  const block=(length,density=12)=>sideLamps([edge('Oak1',[0,0],[length,0],{density}),edge('Elm1',[0,-90],[0,0]),edge('Elm2',[0,0],[0,90]),edge('Fir1',[length,-90],[length,0]),edge('Fir2',[length,0],[length,90])]).filter(q=>q.edge.id==='Oak1' && !q.corner).map(q=>q.d);
  assert.equal(block(LONG-5).length,0);
  assert.deepEqual(block(120),[60]);
  assert.equal(block(200).length,1);
  assert.equal(block(200,CLOSE_HOMES+2).length,2);
  for (const l of [95,140,210,300,420]) for (const density of [12,30]) {const d=[0,...block(l,density),l];for (let i=1;i<d.length;i++) assert.ok(d[i]-d[i-1]>=45,`${l}: ${d}`);}
});
test('a court has its lamp at the end; a short one has none',()=>{
  const court=l=>sideLamps([edge('Oak1',[-200,0],[0,0]),edge('Oak2',[0,0],[200,0]),edge('Elm1',[0,-90],[0,0]),edge('Court1',[0,0],[0,l])]).filter(q=>q.edge.id==='Court1' && !q.corner).map(q=>q.d);
  assert.deepEqual(court(70),[60]);
  assert.deepEqual(court(40),[]);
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
