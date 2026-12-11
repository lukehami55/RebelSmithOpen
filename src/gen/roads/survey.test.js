import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {buildLanes} from './lanes.js';
import {sectionAt} from './sections.js';
import {surveyedLanes} from './lane-count.js';
import {osmFacts} from '../../data/road-facts.js';

const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const road=(id,points,extra={})=>({id,points,cls:'primary',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'',box:box(points),...extra});
const facts=tags=>({...osmFacts(tags),tags});

test('a lane both ways is the shared turning lane; the inventory\'s turn code decides it where tags are silent',()=>{
  assert.deepEqual(surveyedLanes({oneway:0,facts:facts({lanes:'5','lanes:both_ways':'1'})}),{lanes:[2,2],centre:true,sure:1,source:'osm'});
  assert.equal(surveyedLanes({oneway:0,facts:{hpms:{lanes:4,ft:2,turnL:3}}}).centre,true);
  assert.equal(surveyedLanes({oneway:0,facts:{hpms:{lanes:4,ft:2,turnL:4}}}).centre,false);
});

test('sides follow the edge: a reversed one-way swaps left and right, and parking says where cars stand',()=>{
  const tags={highway:'secondary',lanes:'2',oneway:'-1','sidewalk:left':'yes','sidewalk:right':'no','parking:right':'lane'};
  const net=buildNetwork([road('a',[[0,0],[200,0]],{cls:'secondary',oneway:-1,facts:facts(tags)})]);
  const e=net.edges[0];
  assert.deepEqual(e.survey.walks,['no','yes']);
  assert.deepEqual(e.survey.parking,['parallel',undefined]);
  const two=buildNetwork([road('b',[[0,0],[200,0]],{facts:facts({highway:'primary',lanes:'2','parking:both':'no'})})]).edges[0];
  assert.ok(!sectionAt(two).parts.some(p=>p.kind==='parking'));
});

test('a median the inventory knows keeps the two ways apart on a street mapped as one line',()=>{
  const e=buildNetwork([road('m',[[0,0],[300,0]],{facts:{lanes:4,tags:{},hpms:{median:3,medianWidth:4.2,ft:2,lanes:4}}})]).edges[0];
  assert.equal(e.median.kind,'raised');
  const s=sectionAt(e),mid=s.parts.find(p=>p.kind==='median');
  assert.ok(mid && mid.to-mid.from>=4);
});

test('surveyed turn lanes say which lane turns where the mapped way ends',()=>{
  const t={highway:'primary',oneway:'yes',lanes:'3','turn:lanes':'left|through|through;right'};
  const net=buildNetwork([road('in',[[0,0],[200,0]],{oneway:1,osm:1,facts:facts(t)}),road('left',[[200,0],[200,-200]],{cls:'secondary',osm:2}),
    road('right',[[200,0],[200,200]],{cls:'secondary',osm:3}),road('on',[[200,0],[400,0]],{oneway:1,osm:4,facts:facts({highway:'primary',oneway:'yes',lanes:'2'})})]);
  const {lanes,links}=buildLanes(net,new Map(),[-500,-500,1000,500]);
  const into=lanes.filter(l=>l.edge.startsWith(net.edges.find(e=>e.osm===1).id)).sort((a,b)=>a.index-b.index);
  assert.deepEqual(into.map(l=>l.turns),[['left'],['through'],['through','right']]);
  const turns=i=>links.filter(k=>k.from===into[i].id).map(k=>k.turn).sort().join('');
  assert.equal(turns(0),'l');
  assert.equal(turns(1),'s');
  assert.equal(turns(2),'rs');
});

test('a short piece tagged fewer lanes than its street on both sides and the inventory takes their through count (Camelback, int3)',async ()=>{
  const {evenLaneTags}=await import('./lane-count.js');
  const h={lanes:6,ft:2};
  const way=(id,points,facts,oneway=1)=>({id,name:'Camelback',points,oneway,link:false,facts:{hpms:h,...facts}});
  // Eastbound: four lanes (a left turn and three through), then 84 m tagged two, then the two-way street it joins, three each way.
  const up=way('u',[[-200,0],[-84,0]],{lanes:4,turns:{forward:[['left'],['none'],['none'],['none']]}});
  const short=way('s',[[-84,0],[0,0]],{lanes:2});
  const two=way('t',[[0,0],[200,0]],{lanes:6},0);
  // Westbound twin, running the other way from the same node: not this street straight on.
  const wb=way('w',[[0,0],[-200,-14]],{lanes:3});
  const got=evenLaneTags([up,short,two,wb]);
  assert.equal(got.get(short),3);
  assert.equal(got.size,1);
  // Long enough to be its own stretch, or the inventory agreeing with the tag, or nothing beyond it: the tag stands.
  assert.equal(evenLaneTags([up,{...short,points:[[-84,0],[-42,100],[0,0]]},two]).size,0);
  assert.equal(evenLaneTags([up,{...short,facts:{hpms:{lanes:4,ft:2},lanes:2}},two]).size,0);
  assert.equal(evenLaneTags([up,short]).size,0);
});
