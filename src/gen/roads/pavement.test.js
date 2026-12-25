import test from 'node:test';
import assert from 'node:assert/strict';
import {asphaltLevel,asphaltTone,choosePavement,concreteOdds,farPavement} from './pavement.js';
import {CONCRETE_SHARE} from './pavement-table.js';
import {CHIPS,isOverlaid,roadFinish} from './surface.js';
import {readingStretch} from './network.js';

test('every state of the lower 48 has its shares, towns and country',()=>{
  assert.equal(Object.keys(CONCRETE_SHARE).length,50);
  for (const row of Object.values(CONCRETE_SHARE)) assert.ok(row.length===12 && row.every(v=>v>=0 && v<=100));
});

test('a pale street is concrete where its state pours concrete, and asphalt where it never does',()=>{
  assert.ok(concreteOdds({state:19,cls:'primary',light:175})>0);
  assert.ok(concreteOdds({state:25,cls:'primary',light:200})<0);
  assert.ok(concreteOdds({state:48,cls:'residential',light:195})>concreteOdds({state:48,cls:'residential',light:140}));
});

test('one answer along a street, whatever its pieces; what the map says stands',()=>{
  const imagery={color(x,z,c){c.fill(185);return c;}},tile={imagery,housing:{at:()=>({state:19})}};
  const edge=(id,x0,x1,surface)=>({id,cls:'secondary',name:'Main Street',length:x1-x0,points:[[x0,0],[x1,0]],reading:readingStretch([[x0,0],[x1,0]]),surface,a:{edges:[]},b:{edges:[]}});
  const edges=[edge('a',0,90),edge('b',90,200),edge('c',200,300,'paved'),edge('d',300,400,'asphalt'),edge('e',400,500,'gravel')];
  choosePavement(tile,edges);
  assert.deepEqual(edges.map(roadFinish),[3,3,3,0,1]);
});

test('asphalt runs from new to bleached, darker where the stone is dark',()=>{
  const names=Array.from({length:400},(_,i)=>`Street ${i}`),of=state=>names.map(name=>asphaltLevel({state,name,light:150})),mean=l=>l.reduce((a,b)=>a+b)/l.length;
  assert.ok(mean(of(53))<mean(of(29))-.15);
  const all=of(26);
  assert.ok(Math.min(...all)<.12 && Math.max(...all)>.88 && all.every(v=>v>=.02 && v<=.98));
  // From afar a street is as light as close up, within a step no one sees.
  const [far]=farPavement({at:()=>({state:53})},{cls:'residential',name:names[3],points:[[0,0],[9,0]]},150);
  assert.ok(Math.abs(far-asphaltTone(asphaltLevel({state:53,name:names[3],light:150})))<1e-9);
});

test('the inventory speaks where the map is silent: its concrete and its gravel, but "paved" denies gravel',()=>{
  const of=(stone,surface)=>roadFinish({surface,facts:{pave:{stone}}});
  assert.deepEqual([of(1),of(2),of(3),of(4),of(0)],[1,0,3,0,0]);
  assert.deepEqual([of(1,'paved'),of(3,'paved'),of(3,'asphalt'),of(2,'gravel')],[0,3,0,1]);
  assert.ok(isOverlaid({facts:{pave:{stone:4}}}) && !isOverlaid({surface:'concrete',facts:{pave:{stone:4}}}));
});

test('works of last year are near black, and quiet country roads of the plains wear chips, never a town street or a kerbed one',()=>{
  const level=year=>asphaltLevel({state:29,name:'Oak Road',light:150,pave:{stone:2,year}});
  assert.ok(level(2023)<level(2011)-.25 && level(2011)<=level(1990));
  const tile=town=>({imagery:{color(x,z,c){c.fill(120);return c;}},housing:{at:()=>({state:48}),town:()=>town}});
  const roads=curbed=>Array.from({length:200},(_,i)=>({id:`r${i}`,cls:'tertiary',name:`Road ${i}`,curbed,points:[[0,0],[90,0]],reading:readingStretch([[0,0],[90,0]]),surface:'asphalt'}));
  const share=(town,curbed)=>{const list=roads(curbed);choosePavement(tile(town),list);return list.filter(e=>roadFinish(e)===CHIPS).length/200;};
  assert.ok(share(false,false)>.45 && share(false,false)<.75);
  assert.equal(share(true,false)+share(false,true),0);
});
