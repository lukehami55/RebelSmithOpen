import test from 'node:test';
import assert from 'node:assert/strict';
import {settledOdds,streetKerbs} from './street-kerbs.js';
import {buildNetwork} from './network.js';

const road=(id,name,a,b,cls='residential')=>({id,name,cls,points:[a,b],names:[a.join(),b.join()]});
const settle=(roads,kerbs,may=()=>true)=>streetKerbs(roads,{read:r=>kerbs[r.id]==null?null:{kerb:kerbs[r.id],band:-6},names:r=>r.names,may});

test('a doubtful piece of a kerbed street among kerbed streets is kerbed, and one among bare lanes is not',()=>{
  const a=road(1,'Oak',[0,0],[100,0]),b=road(2,'Oak',[100,0],[200,0]),c=road(3,'Elm',[100,0],[100,90]);
  assert.ok(settle([a,b,c],{1:.4,2:.95,3:.9})(a).kerb>.6);
  assert.ok(settle([a,b,c],{1:.6,2:.1,3:.1})(a).kerb<.2);
});

test('a piece with no neighbours that speak answers for itself',()=>{
  const a=road(1,'Oak',[0,0],[100,0]),b=road(2,'Oak',[100,0],[200,0]);
  const own=settle([a],{1:.95})(a);
  assert.equal(own.own,undefined);
  assert.ok(own.kerb>.5);
  assert.deepEqual(settle([a,b],{1:.95},r=>r!==b)(a),own,'one that may not speak changes nothing');
});

test('the same pieces settle the same way in whatever order they are held',()=>{
  const list=[road(1,'Oak',[0,0],[100,0]),road(2,'Oak',[100,0],[200,0]),road(3,'Oak',[200,0],[300,0]),road(4,'Elm',[200,0],[200,90],'tertiary')],kerbs={1:.3,2:.7,3:.8,4:.9};
  const one=list.map(settle(list,kerbs)),two=list.map(settle(list.toReversed(),kerbs));
  one.forEach((r,i)=>assert.ok(Math.abs(r.kerb-two[i].kerb)<1e-12));
});

test('a clear band of a walk helps, a lack of one does not settle it',()=>{
  assert.ok(settledOdds({alone:.45,band:16})>.75);
  assert.ok(settledOdds({alone:.97,band:-20})>.5);
});

test('turf standing above the pavement speaks for a kerb, a ditch and lush grass against one',()=>{
  const plain=settledOdds({alone:.5,step:0});
  assert.ok(settledOdds({alone:.5,step:.08,green:.1})>plain+.15);
  assert.ok(settledOdds({alone:.5,step:-.15,green:.1})<.25);
  assert.ok(settledOdds({alone:.5,step:0,green:.35})<plain-.3);
  assert.equal(settledOdds({alone:.5,step:-9}),settledOdds({alone:.5,step:-.25}),'a cliff beside a road counts as a ditch');
});

test('where the ground\'s step is not known a green verge never takes a kerb away',()=>{
  // A town street of 1992 with grass under trees behind its kerb, as it was read.
  const seen={alone:.472,meets:.582,band:5.155};
  assert.ok(Math.abs(settledOdds({...seen,step:null,green:.2})-.66)<.005);
  for (const green of [null,-.1,.1,.35,.6]) assert.equal(settledOdds({...seen,step:null,green}),settledOdds(seen));
});

// Two tiles side by side, 64 m of each in the other, and what each makes of a street both draw.
const way=(id,name,points)=>({id,segment:id,name,cls:'residential',link:false,oneway:0,level:0,service:'',points,read:points,box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],
  joints:[{i:0,key:points[0].join()},{i:points.length-1,key:points.at(-1).join()}]});
const picture={blocks:new Map(),color:()=>null,ndvi:()=>null};
const sides=(roads,odds,id)=>[[-64,-64,320,320],[192,-64,576,320]].map(box=>[...buildNetwork(roads.map(r=>({...r})),picture,[],box,null,null,[],road=>({kerb:odds[road.id],band:-6})).edges].find(e=>(e.road?.id ?? e.id)===id || e.name===id));

test('a street over the line between two tiles is settled alike by both',()=>{
  // Elm lies too far west for the eastern tile to know its houses.
  const roads=[way(1,'Oak',[[130,100],[262,100]]),way(2,'Elm',[[-10,100],[130,100]])],[west,east]=sides(roads,{1:.55,2:.05},'Oak');
  assert.ok(west && east);
  assert.equal(west.edging.kerb,east.edging.kerb);
  assert.equal(west.curbed,east.curbed);
});

test('a short piece at the line takes the same width and kerb from its street in both tiles',()=>{
  const houses=Array.from({length:9},(_,i)=>({box:[430+i*22,112,442+i*22,124],area:144,outer:[[430+i*22,112],[442+i*22,112],[442+i*22,124],[430+i*22,124]]}));
  const roads=[way(1,'Oak',[[285,100],[365,100]]),{...way(2,'Oak',[[365,100],[640,100]]),width:11.4},way(3,'Fir',[[285,100],[285,300]])];
  const [west,east]=[[-64,-64,320,320],[192,-64,576,320]].map(box=>buildNetwork(roads.map(r=>({...r})),picture,houses,box,null,null,[],()=>({kerb:.9,band:-6})).edges.find(e=>e.length<90));
  assert.deepEqual([west.half,west.curbed,west.rural],[east.half,east.curbed,east.rural]);
});
