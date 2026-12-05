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
