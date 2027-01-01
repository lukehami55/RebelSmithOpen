import test from 'node:test';
import assert from 'node:assert/strict';
import {asphaltLevel,asphaltTone,choosePavement,concreteOdds,farPavement,pavementState,STATE} from './pavement.js';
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
  assert.ok(mean(of(53))<mean(of(29))-.1);
  // A country road is a whole step paler than a town's street.
  assert.ok(mean(names.map(name=>asphaltLevel({state:26,name,light:150,rural:true})))>mean(of(26))+.12);
  const all=of(26);
  assert.ok(Math.min(...all)<.12 && all.every(v=>v>=.02 && v<=.66));
  // The palest country road stands near .65, and even there no two need be alike.
  const open=names.map(name=>asphaltLevel({state:46,name,light:180,rural:true}));
  assert.ok(Math.max(...open)<.66 && Math.max(...open)-Math.min(...open)>.05);
  // Poured concrete keeps its own shade, from afar as well.
  const slab=farPavement({at:()=>({state:46}),town:()=>false},{cls:'primary',surface:'concrete',name:'',points:[[0,0],[9,0]]},180)[0];
  assert.ok(Math.abs(slab-(.215+.06*.82))<1e-9);
  // From afar a street is as light as close up, within a step no one sees.
  const [far]=farPavement({at:()=>({state:53})},{cls:'residential',name:names[3],points:[[0,0],[9,0]]},150);
  assert.ok(Math.abs(far-.967*asphaltTone(asphaltLevel({state:53,name:names[3],light:150})))<1e-9);
});

test('the inventory speaks where the map is silent: its concrete and its gravel, but "paved" denies gravel',()=>{
  const of=(stone,surface)=>roadFinish({surface,facts:{pave:{stone}}});
  assert.deepEqual([of(1),of(2),of(3),of(4),of(0)],[1,0,3,0,0]);
  assert.deepEqual([of(1,'paved'),of(3,'paved'),of(3,'asphalt'),of(2,'gravel')],[0,3,0,1]);
  assert.ok(isOverlaid({facts:{pave:{stone:4}}}) && !isOverlaid({surface:'concrete',facts:{pave:{stone:4}}}));
});

test('works of last year are near black, and quiet country roads of the plains wear chips, never a town street or a kerbed one',()=>{
  const level=year=>asphaltLevel({state:29,name:'Oak Road',light:150,pave:{stone:2,year}});
  assert.ok(level(2023)<level(2011)-.2 && level(2011)<=level(1990));
  const tile=town=>({imagery:{color(x,z,c){c.fill(120);return c;}},housing:{at:()=>({state:48}),town:()=>town}});
  const roads=curbed=>Array.from({length:200},(_,i)=>({id:`r${i}`,cls:'tertiary',name:`Road ${i}`,curbed,points:[[0,0],[90,0]],reading:readingStretch([[0,0],[90,0]]),surface:'asphalt'}));
  const share=(town,curbed)=>{const list=roads(curbed);choosePavement(tile(town),list);return list.filter(e=>roadFinish(e)===CHIPS).length/200;};
  assert.ok(share(false,false)>.45 && share(false,false)<.75);
  assert.equal(share(true,false)+share(false,true),0);
});

test('streets break up as those of the photographs: most are sound, dark ones all but always, and what the inventory calls worn never',()=>{
  const names=Array.from({length:900},(_,i)=>`Street ${i}`),of=(state,pave)=>names.map(name=>pavementState({state,name,cls:'secondary',pave}));
  const share=(list,test)=>list.filter(test).length/list.length,all=[25,39,48,6,29].flatMap(state=>of(state));
  assert.ok(Math.abs(share(all,s=>s.cracked===STATE.sound)-.66)<.08);
  const torn=share(all,s=>s.cracked===STATE.broken);assert.ok(torn>.01 && torn<.05,`${torn}`);
  assert.equal(share(of(27,{stone:2,year:0,worn:1}),s=>s.cracked===STATE.sound),0);
  assert.ok(share(of(27,{stone:2,year:2024,worn:0}),s=>s.cracked===STATE.sound)>.95);
  const numbered=Array.from({length:12},(_,i)=>asphaltLevel({state:27,name:`${i+4}th Street`}));
  assert.ok(Math.max(...numbered)-Math.min(...numbered)>.2);
  // Loop after loop of tar: on four of 185 streets, on none of the great roads. Neighbouring streets differ, and only towns cut theirs to pieces.
  const loops=share(all,s=>s.cracked===STATE.sealed);assert.ok(loops>.008 && loops<.04,`${loops}`);
  assert.ok(share(all,s=>s.patched)>.02 && share(all,s=>s.patched)<.12);
  const trunk=names.map(name=>pavementState({state:42,name,cls:'motorway',rural:true}));
  assert.ok(trunk.every(s=>s.cracked!==STATE.sealed && !s.patched) && share(trunk,s=>s.cracked===STATE.broken)<.05);
  assert.equal(new Set(Array.from({length:600},(_,i)=>pavementState({state:27,way:i,cls:'tertiary',rural:true}).cracked)).size,4);
  // Paint is half gone only where the inventory calls the road worn.
  assert.ok(all.every(s=>s.faded>=0 && s.faded<=.5) && share(of(27,{stone:2,year:0,worn:1}),s=>s.faded>.5)>.15);
});

test('asphalt over concrete is taken for bare only where the aerial shows it pale and even, and never against the map or fresh works',()=>{
  const lay=(shade,{state=31,year=2009,surface}={})=>{
    const tile={imagery:{color(x,z,c){c.fill(shade(x));return c;}},housing:{at:()=>({state}),town:()=>true}};
    const edge={id:'a',cls:'primary',name:'',surface,points:[[0,0],[160,0]],reading:readingStretch([[0,0],[160,0]]),facts:{pave:{stone:4,year}}};
    choosePavement(tile,[edge]);return [roadFinish(edge),isOverlaid(edge)];
  };
  assert.deepEqual(lay(()=>195),[3,false]);
  for (const other of [lay(()=>150),lay(x=>x%80<40?195:120),lay(()=>195,{state:25}),lay(()=>195,{year:2024}),lay(()=>195,{surface:'asphalt'})]) assert.deepEqual(other,[0,true]);
});
