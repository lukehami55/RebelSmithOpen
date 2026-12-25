import test from 'node:test';
import assert from 'node:assert/strict';
import {asphaltLevel,choosePavement,concreteOdds,farPavement} from './pavement.js';
import {CONCRETE_SHARE} from './pavement-table.js';
import {roadFinish} from './surface.js';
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
  assert.ok(Math.min(...all)<.18 && Math.max(...all)>.8 && all.every(v=>v>=.06 && v<=.94));
  // From afar a street is as light as close up, within a step no one sees.
  const [far]=farPavement({at:()=>({state:53})},{cls:'residential',name:names[3],points:[[0,0],[9,0]]},150);
  assert.ok(Math.abs(far-(.062+.166*asphaltLevel({state:53,name:names[3],light:150})))<1e-9);
});
