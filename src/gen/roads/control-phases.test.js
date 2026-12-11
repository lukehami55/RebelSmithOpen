import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {planControls} from './control.js';
import {junctionTraffic,signalCase} from './signal-infer.js';

function divided() {
  const road=(id,name,points,aadt)=>({id,name,points,oneway:1,cls:'secondary',service:'',link:false,bridge:false,level:0,surface:'',
    box:[0,1].map(i=>Math.min(...points.map(p=>p[i]))).concat([0,1].map(i=>Math.max(...points.map(p=>p[i])))),
    facts:{hpms:{aadt,ft:2}}});
  return [
    road('n','Main',[[150,-8],[8,-8],[-8,-8],[-150,-8]],21000),
    road('s','Main',[[-150,8],[-8,8],[8,8],[150,8]],16000),
    road('w','Across',[[-8,-150],[-8,-8],[-8,8],[-8,150]],17000),
    road('e','Across',[[8,150],[8,8],[8,-8],[8,-150]],14000),
  ];
}

test('four corners share a phase axis for both mapped and inferred lights, in any tile order',()=>{
  for (const mapped of [true,false]) for (const reverse of [true,false]) {
    const roads=divided();
    if (reverse) roads.reverse();
    const plans=[...planControls(buildNetwork(roads),{signals:mapped?[{point:[8,8]}]:[]}).values()];
    assert.equal(plans.length,4);
    assert.equal(new Set(plans.map(p=>p.cluster)).size,1);
    assert.ok(plans.every(p=>p.signal===(mapped?'mapped':'volume')));
    const incoming=plans.flatMap(p=>p.arms.filter(a=>a.enters && !a.inner));
    assert.equal(incoming.length,4);
    for (const a of incoming) {
      assert.equal(a.control,'signal');
      assert.equal(a.phase,a.edge.name==='Main'?0:1);
    }
  }
});

test('a mapped stop on a divided approach vetoes the entire volume warrant',()=>{
  const plans=planControls(buildNetwork(divided()),{stops:[{point:[8,20],kind:'stop'}]});
  assert.equal(plans.size,4);
  assert.ok([...plans.values()].every(p=>p.type==='stop'));
  assert.ok([...plans.values()].some(p=>p.arms.some(a=>a.enters && a.control==='stop' && a.edge.name==='Across')));
});

test('a high-volume branch cannot turn an aligned fork, merge or freeway into a signal',()=>{
  const arm=(name,dir,aadt,enters)=>({name,dir,aadt,enters,cls:'secondary',oneway:true,ft:1});
  const main=[arm('Main',[-1,0],19000,true),arm('Main',[1,0],19000,false)];
  for (const enters of [true,false]) assert.equal(signalCase(junctionTraffic([...main,arm('Ramp',[enters?-.96:.96,.28],12000,enters)])),null);
  const side=arm('Side',[0,1],9000,true);
  assert.equal(signalCase(junctionTraffic([...main,side])),'volume','one-way tee');
  assert.equal(signalCase(junctionTraffic([...main.map(a=>({...a,cls:'motorway'})),side])),null);
  assert.equal(signalCase(junctionTraffic([...main.map(a=>({...a,access:1})),side])),null);
});
