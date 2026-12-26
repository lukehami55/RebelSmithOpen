import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clipRuns,osmOf,tagsOf} from './osm.js';
import {plannedSection,specOffsets,asPlanned} from './section.js';
import {specLines,specBands} from './lines.js';
import {loadEngine,runEngine} from './engine.js';
import {readPlan} from './plan.js';
import {computeWorldOrigin} from '../../data/geography.js';

const origin=computeWorldOrigin(45,-93);
const road=(id,points,extra={})=>({id,cls:'secondary',points,joints:[],box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],...extra});
const base={freeway:false,rural:false,curbed:true,survey:{parking:[undefined,undefined]},measuredHalf:null,room:Infinity,gap:0,density:20};

test('clipRuns keeps vertex indices and cuts at the box', () => {
  const runs=clipRuns([[-50,0],[0,0],[50,0]],[-10,-10,10,10]);
  assert.equal(runs.length,1);
  assert.deepEqual(runs[0].map(q=>q.i),[-1,1,-1]);
  assert.deepEqual(runs[0][0].p,[-10,0]);
});

test('tags: survey first, inventory lanes where silent, class and direction from the map', () => {
  const t=tagsOf(road('a',[[0,0],[1,0]],{oneway:-1,link:true,cls:'primary',facts:{tags:{'turn:lanes':'left|through',sidewalk:'both'},hpms:{lanes:4}}}));
  assert.equal(t.highway,'primary_link');assert.equal(t.oneway,'-1');assert.equal(t['turn:lanes'],'left|through');
  assert.equal(t.lanes,undefined);assert.equal(t.sidewalk,undefined);
  const h=tagsOf(road('b',[[0,0],[1,0]],{facts:{tags:{},hpms:{lanes:4,ft:2,turnL:3}}}));
  assert.equal(h.lanes,'5');assert.equal(h['lanes:both_ways'],'1');
});

test('white edge lines: always without a kerb; beside one only along a parking lane where the aerial shows paint', () => {
  const white=(curbed,kind,width,line=false)=>{
    const side=[kind,width];
    const spec=[{kind:'lane',dir:-1,from:-3.3,to:0},{kind:'lane',dir:1,from:0,to:3.3}];
    if (side.length) spec.push({kind:side[0],dir:1,from:3.3,to:3.3+side[1]});
    spec.unshift({kind:'shoulder',dir:-1,from:-3.9,to:-3.3});
    return specLines({cls:'secondary',rank:6,curbed,oneway:0,length:100,lanes:[1,1],half:6,laneWidth:3.3,facts:{},edging:{line}},spec).filter(l=>/left|right/.test(l.group) && !l.bare).map(l=>l.group);
  };
  assert.deepEqual(white(false,'shoulder',.6),['left','right']);
  assert.deepEqual(white(true,'shoulder',.6),[]);
  assert.deepEqual(white(true,'shoulder',2),[]);
  assert.deepEqual(white(true,'parking',2.4),[]);
  assert.deepEqual(white(true,'parking',2.4,true),['right']);
});

test('a planned section: one lane list, centred, kerb to kerb', () => {
  const lanes=[{kind:'lane',dir:-1,width:3},{kind:'centre',dir:0,width:3},{kind:'lane',dir:1,width:3},{kind:'bike',dir:1,width:1.5}];
  const s=plannedSection(road('c',[[0,0],[100,0]],{facts:{lanes:3,tags:{}}}),base,lanes);
  const edge={...s,points:[[0,0],[100,0]],length:100,a:{edges:[]},b:{edges:[]},cls:'secondary',oneway:false,rank:6};
  assert.ok(asPlanned(edge));
  assert.equal(s.lanes.join(),'1,1');
  assert.ok(Math.abs(s.laneSpec[0].from+s.half)<1e-9 && Math.abs(s.laneSpec.at(-1).to-s.half)<1e-9);
  const o=specOffsets(s.laneSpec);
  assert.equal(o.forward.length,1);assert.equal(o.backward.length,1);
  // Every painted line lies on a boundary between two lanes of the list, inside the pavement.
  for (const q of specLines(edge)) assert.ok(Math.abs(q.off)<s.half);
  const bands=specBands(edge);
  assert.equal(bands.length,1);assert.equal(bands[0].side,1);
  assert.ok(Math.abs(bands[0].inset)<1e-9);
});

test('a reversed one-way runs its lanes along the edge', () => {
  const s=plannedSection(road('d',[[0,0],[100,0]],{oneway:-1,cls:'tertiary',facts:{lanes:2,tags:{}}}),base,[{kind:'lane',dir:-1,width:3},{kind:'lane',dir:-1,width:3}]);
  assert.equal(s.lanes.join(),'2,0');
});

test('the engine plans a crossing from tags alone', async () => {
  await loadEngine(readFileSync(new URL('../../../public/assets/streets/osm2streets-251002.wasm',import.meta.url)));
  const j={i:1,key:'x'},a=road('a',[[-150,0],[0,0],[150,0]],{joints:[j],facts:{tags:{lanes:'4','turn:lanes:forward':'left|through'}}}),b=road('b',[[0,-150],[0,0],[0,150]],{cls:'residential',joints:[j],facts:{tags:{}}});
  const {xml,ring,ways}=osmOf([a,b],[-200,-200,200,200],origin);
  assert.equal(ways.size,2);
  const plan=readPlan(runEngine(xml,ring).json,origin);
  const main=plan.roads.filter(r=>ways.get(r.ways[0]).road.id==='a');
  assert.ok(main.length>=1);
  assert.equal(main[0].lanes.filter(l=>l.kind==='lane').length,4);
  const cross=[...plan.junctions.values()].find(q=>q.kind==='Intersection');
  assert.ok(cross && cross.ring.every(([x,z])=>Math.abs(x)<20 && Math.abs(z)<20));
});

// A block that made the engine panic (Woodstock VT, 2026-12-05): a road cut at the box's edge 6 mm from its vertex, a way of no length.
const BAD=`<?xml version="1.0" encoding="UTF-8"?><osm version="0.6"><bounds minlat="43.62128721" minlon="-72.53190281" maxlat="43.62877579" maxlon="-72.52161555"/><node id="1" lat="43.62245405" lon="-72.52161562"/><node id="2" lat="43.62245402" lon="-72.52161555"/><way id="1"><nd ref="2"/><nd ref="1"/><tag k="highway" v="residential"/></way></osm>`;
const BAD_RING=[[-72.53190281,43.62128721],[-72.52161555,43.62128721],[-72.52161555,43.62877579],[-72.53190281,43.62877579],[-72.53190281,43.62128721]];
test('a panicking block throws, and the engine plans the next block on a fresh instance', async () => {
  await loadEngine(readFileSync(new URL('../../../public/assets/streets/osm2streets-251002.wasm',import.meta.url)));
  assert.throws(()=>runEngine(BAD,BAD_RING),WebAssembly.RuntimeError);
  const j={i:1,key:'x'},a=road('a',[[-150,0],[0,0],[150,0]],{joints:[j],facts:{tags:{lanes:'2'}}}),b=road('b',[[0,-150],[0,0],[0,150]],{cls:'residential',joints:[j],facts:{tags:{}}});
  const {xml,ring}=osmOf([a,b],[-200,-200,200,200],origin);
  assert.ok(readPlan(runEngine(xml,ring).json,origin).roads.length>=2);
});
test('slivers cut at the box edge never reach the engine', () => {
  // The street ends 5 mm inside the box; its cut leaves a run of no length.
  const a=road('a',[[199.995,0],[260,0]],{facts:{tags:{}}}),b=road('b',[[0,-50],[150,-50]],{facts:{tags:{}}});
  const {ways,xml}=osmOf([a,b],[-200,-200,200,200],origin);
  assert.equal(ways.size,1);
  assert.ok(!/<way id="\d+"><nd ref="(\d+)"\/><nd ref="\1"\/>/.test(xml));
});
test('bike lanes are green only where the survey tags them green', async () => {
  const {bikeColour}=await import('./lines.js');
  assert.equal(bikeColour({'cycleway:right:surface:colour':'green'},1),'green');
  assert.equal(bikeColour({'cycleway:both:surface:colour':'Green'},-1),'green');
  assert.equal(bikeColour({'cycleway:right:surface:colour':'green'},-1),null);
  assert.equal(bikeColour({cycleway:'lane'},1),null);
});
test('bus lanes are red only where the survey tags them red', async () => {
  const {busRed}=await import('./lines.js');
  assert.ok(busRed({'colour:lanes':'||red'}));
  assert.ok(busRed({'busway:right:colour':'red'}));
  assert.ok(!busRed({'bus:lanes':'yes|yes|designated'}));
});
test('angled bays get their depth, or turn parallel where the street cannot hold them', () => {
  const lanes=[{kind:'parking',dir:-1,width:3,lt:{Parking:'Diagonal'}},{kind:'lane',dir:1,width:3},{kind:'parking',dir:1,width:3,lt:{Parking:'Parallel'}}];
  const r=road('m',[[0,0],[100,0]],{oneway:1,cls:'residential',facts:{lanes:1,tags:{lanes:'1'}}});
  const guess=plannedSection(r,{...base,half:4.1,measured:false,room:Infinity,survey:{parking:['diagonal','parallel']}},lanes);
  const bay=guess.laneSpec.find(l=>l.kind==='parking' && l.stand==='diagonal');
  assert.ok(bay && bay.to-bay.from>=5,'a guessed width grows to hold the angled stalls');
  assert.ok(guess.laneSpec.filter(l=>l.kind==='lane').every(l=>l.to-l.from>=3));
  // Walls 6.5 m from the line each side, less 2.4 m of walk: 8.2 m cannot hold 5 m of stalls, a 3 m lane and a parallel row: they turn parallel.
  const walled=plannedSection(r,{...base,half:4.1,measured:false,room:6.5,survey:{parking:['diagonal','parallel']}},lanes);
  assert.ok(!walled.laneSpec.some(l=>l.stand==='diagonal'));
});

test('a wide pavement read off the photograph leaves one row of cars outside bike lanes', () => {
  const two=(...outer)=>[...outer.map(kind=>({kind,dir:-1,width:1.5})),{kind:'lane',dir:-1,width:3.3},{kind:'lane',dir:1,width:3.3},...outer.map(kind=>({kind,dir:1,width:1.5}))];
  const wide=(lanes,more={})=>plannedSection(road('w',[[0,0],[100,0]],{facts:{tags:{}}}),{...base,edging:{},half:9,measured:true,...more},lanes),at=s=>s.laneSpec.reduce((n,l)=>n+(l.kind==='shoulder' || l.kind==='parking'?l.to-l.from:0),0);
  assert.ok(Math.abs(at(wide(two(),{wideRead:true}))-6.8)<.01);
  assert.ok(Math.abs(at(wide(two('bike'),{wideRead:true}))-4.4)<.01);
  assert.ok(Math.abs(at(wide(two()))-1.2)<.01);
});
