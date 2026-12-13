import test from 'node:test';
import assert from 'node:assert/strict';
import {roadsAt,junctionTraffic,signalCase} from './signal-infer.js';
import {buildNetwork} from './network.js';
import {planControls} from './control.js';
import {addSurveyed,signalPoint} from '../../data/road-facts.js';

const arm=(name,dx,dz,extra={})=>({name,cls:'secondary',rank:6,link:false,oneway:false,enters:true,dir:[dx,dz],aadt:null,ft:2,...extra});

test('roads at a junction: by name, by carriageway, and straight on across a change of name',()=>{
  const r=roadsAt([arm('Main St',1,0,{aadt:20000}),arm('Main St',-1,0,{aadt:18000}),arm('1st Ave NW',0,-1,{aadt:4000,cls:'tertiary'}),arm('1st Ave NE',0,1,{aadt:3500,cls:'tertiary'})]);
  assert.equal(r.length,2);
  assert.equal(r[0].aadt,20000);
  assert.equal(r[1].aadt,4000,'a street named anew across the junction is still one road');
  const divided=roadsAt([arm('',1,0,{oneway:true}),arm('',.999,.04,{oneway:true}),arm('',-1,0,{oneway:true}),arm('',-.999,-.04,{oneway:true}),arm('Side',0,1,{cls:'residential',rank:4})]);
  assert.equal(divided.length,2,'two carriageways leaving side by side are one road');
  assert.equal(divided[1].aadt,500,'an uncounted street takes the ordinary volume of its class');
});

test('the warrant: volume on both roads, a counted crossing of a busy road, never a merge or a right-in right-out',()=>{
  const t=(arms)=>signalCase(junctionTraffic(arms));
  // The owner's junction: Bass Lake Rd (19.5k, divided) and Zachary Ln (4.8k).
  const major=[arm('Bass Lake',1,0,{oneway:true,aadt:19500,enters:false}),arm('Bass Lake',.999,.04,{oneway:true,aadt:19500}),arm('Bass Lake',-1,0,{oneway:true,aadt:19500,enters:false}),arm('Bass Lake',-.999,-.04,{oneway:true,aadt:19500})];
  assert.equal(t([...major,arm('Zachary',0,-1,{cls:'tertiary',rank:5,aadt:4800})]),'volume');
  assert.equal(t([...major,arm('Elm',0,-1,{cls:'residential',rank:4})]),null,'an uncounted tee off an arterial is left to its stop sign');
  assert.equal(t([...major,arm('Elm',0,-1,{cls:'tertiary',rank:5,aadt:900}),arm('Elm',0,1,{cls:'tertiary',rank:5,aadt:900})]),'crossing');
  assert.equal(t([...major.slice(0,1),...major.slice(2,3),arm('Zachary',0,-1,{cls:'tertiary',rank:5,aadt:4800})]),null,'one carriageway only: right in, right out');
  assert.equal(t([arm('',1,0,{cls:'motorway',rank:9,aadt:90000}),arm('',-1,0,{cls:'motorway',rank:9,aadt:90000}),arm('',0,1,{cls:'motorway',rank:9,link:true,aadt:9000})]),null);
  assert.equal(t([arm('Main',1,0,{aadt:9000}),arm('Main',-1,0,{aadt:9000}),arm('Out',0,1,{aadt:5000,oneway:true,enters:false})]),null,'nobody enters from a one-way street leaving');
});

const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const road=(id,points,extra={})=>({id,points,cls:'secondary',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'',box:box(points),...extra});
const hpms=aadt=>({facts:{hpms:{aadt,ft:2}}});

test('a divided road junction is one junction, also where its median link is mapped in two pieces, and is decided whole',()=>{
  // Two carriageways 14 m apart, a side street crossing both, its median piece split where its name changes.
  const roads=[
    road('n',[[-200,-7],[0,-7],[200,-7]],{oneway:1,name:'Big Rd',...hpms(24000)}),
    road('s',[[200,7],[0,7],[-200,7]],{oneway:1,name:'Big Rd',...hpms(24000)}),
    road('m1',[[0,-7],[0,0]],{cls:'tertiary',name:'Elm',...hpms(5000)}),
    road('m2',[[0,0],[0,7]],{cls:'tertiary',name:'Oak',...hpms(5000)}),
    road('up',[[0,-150],[0,-7]],{cls:'tertiary',name:'Elm',...hpms(5000)}),
    road('dn',[[0,7],[0,150]],{cls:'tertiary',name:'Oak',...hpms(5000)}),
  ];
  const plans=planControls(buildNetwork(roads),{signals:[],stops:[],paths:[],crossings:[]});
  const at=[...plans.values()].filter(p=>Math.abs(p.node.x)<1);
  assert.equal(at.length,2);
  assert.equal(new Set(at.map(p=>p.cluster)).size,1,'one junction');
  assert.ok(at.every(p=>p.type==='signal' && p.signal==='volume'));
  // A mapped stop sign on the side street wins.
  const stopped=planControls(buildNetwork(roads),{signals:[],stops:[{kind:'stop',point:[1.5,-14],tags:{}}],paths:[],crossings:[]});
  assert.ok([...stopped.values()].filter(p=>Math.abs(p.node.x)<1).every(p=>p.type==='stop'));
});

test('local junctions respect direct signals and corroborated crossing lights without borrowing nearby signals',()=>{
  const streets=[[-90,0],[90,0],[0,-90],[0,90]].map((p,i)=>road(String(i),[[0,0],p],{cls:'residential'}));
  const crossing=(x,z)=>({point:[x,z],tags:{highway:'crossing','crossing:signals':'yes'}});
  const at=(signals,stops=[])=>[...planControls(buildNetwork(streets),{signals,stops}).values()][0];
  assert.equal(at([{point:[1,0],tags:{highway:'traffic_signals'}}]).signal,'mapped');
  assert.equal(at([crossing(8,0),crossing(0,8)]).signal,'mapped');
  assert.equal(at([crossing(8,0),crossing(-8,0)]).type,'stop');
  assert.equal(at([crossing(8,0),crossing(8,0)]).type,'stop');
  assert.equal(at([{point:[20,0],tags:{highway:'traffic_signals'}}]).type,'stop');
  assert.equal(at([crossing(8,0),crossing(0,8)],[{point:[0,8],kind:'stop'}]).type,'stop');
});

test('surveyed points: signals from signal nodes and signalised crossings, not beacons; no point twice',()=>{
  assert.ok(signalPoint({highway:'traffic_signals'}));
  assert.ok(signalPoint({highway:'crossing',crossing:'traffic_signals'}));
  assert.ok(signalPoint({highway:'crossing','crossing:signals':'yes'}));
  assert.ok(!signalPoint({highway:'traffic_signals',traffic_signals:'blinker'}));
  const lists={signals:[{point:[0,0],kind:'traffic_signals',tags:{}}],stops:[],crossings:[]};
  addSurveyed(lists,[{x:.4,z:0,tags:{highway:'traffic_signals'}},{x:20,z:0,tags:{highway:'crossing',crossing:'traffic_signals'}},{x:40,z:0,tags:{highway:'stop'}}]);
  assert.equal(lists.signals.length,2);
  assert.equal(lists.crossings.length,1);
  assert.equal(lists.stops.length,1);
});

test('a mapped signal with mapped stop signs is a beacon over a stop; a roundabout is never signalised',()=>{
  const busy=hpms(9000);
  const cross=[road('w',[[-200,0],[0,0]],{name:'Main',...busy}),road('e',[[0,0],[200,0]],{name:'Main',...busy}),road('n',[[0,-200],[0,0]],{name:'Oak',...hpms(5000)}),road('s',[[0,0],[0,200]],{name:'Oak',...hpms(5000)})];
  const beacon=planControls(buildNetwork(cross),{signals:[{point:[0,0],kind:'traffic_signals',tags:{}}],stops:[{kind:'stop',point:[1.5,-12],tags:{}}],paths:[],crossings:[]});
  const at=[...beacon.values()].find(p=>Math.abs(p.node.x)<1 && Math.abs(p.node.z)<1);
  assert.equal(at.type,'stop');
  assert.ok(at.arms.filter(a=>a.enters).every(a=>a.control==='stop'),'every approach of the same class stops under a flashing red');
  // Junction tagged a roundabout: the volume warrant holds, but no signal.
  const ring=cross.map((r,i)=>i?r:{...r,facts:{...r.facts,tags:{junction:'roundabout'}}});
  const plans=planControls(buildNetwork(ring),{signals:[],stops:[],paths:[],crossings:[]});
  assert.ok([...plans.values()].every(p=>p.type!=='signal'));
});

test('a one-way street parting in two is not signalled by a signal mapped near it',()=>{
  // Denver's Lincoln St parts 19 m before 6th Ave's signal: the mapped signal is the junction's ahead, the parting has nothing to control.
  const roads=[
    road('in',[[0,200],[0,0]],{oneway:1,cls:'primary',name:'Lincoln'}),
    road('on',[[0,0],[0,-200]],{oneway:1,cls:'primary',name:'Lincoln'}),
    road('ne',[[0,0],[40,-30],[150,-150]],{oneway:1,cls:'primary'}),
  ];
  const net=buildNetwork(roads,null,[]),plans=planControls(net,{signals:[{point:[0,-19]}],stops:[],paths:[],crossings:[]});
  const node=[...net.nodes.values()].find(n=>Math.hypot(n.x,n.z)<1),plan=plans.get(node.key);
  assert.ok(plan,'the parting is planned');
  assert.ok(plan.arms.every(a=>a.control==='none'),plan.arms.map(a=>a.control).join());
});
