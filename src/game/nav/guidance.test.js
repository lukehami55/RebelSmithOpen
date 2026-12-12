import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from '../traffic/lanes.js';
import {approach,roadAt,laneLabel,nextTurn,pinName} from './guidance.js';

const lane=(id,points,next=[],extra={})=>({id,edge:id,points,next,speed:25,freeway:true,...extra});
function roads(...lanes) {
  const index=createLaneIndex();
  index.refresh({lanes});
  return index;
}

test('a crossing ramp and the road beneath it are matched by interpolated height',()=>{
  const index=roads(lane('under',[[-35,0,0],[35,0,0]]),lane('ramp',[[2,3,-35],[2,11,35]]));
  const at=y=>roadAt(index,{x:0,y,z:0},0)?.lane.id;
  assert.equal(at(.7),'under');
  assert.equal(at(7.7),'ramp');
  assert.equal(at(18),undefined);
});

test('direction breaks a tie and a vehicle off the road gets no lane guidance',()=>{
  const index=roads(lane('north',[[-2,0,35],[-2,0,-35]]),lane('south',[[2,0,-35],[2,0,35]]));
  const hit=(x,yaw)=>roadAt(index,{x,y:.6,z:0},yaw);
  assert.equal(hit(0,0).lane.id,'south');
  assert.equal(hit(0,Math.PI).lane.id,'north');
  assert.equal(approach(hit(12,0),10),null);
});

test('fork distance includes the approach and ends before the first choice',()=>{
  const index=roads(lane('start',[[0,0,-10],[0,0,40]],['next']),
    lane('next',[[0,0,40],[0,0,100]],['left','right']),
    lane('left',[[0,0,100],[-5,0,107]],['west'],{junction:'fork'}),
    lane('right',[[0,0,100],[5,0,107]],['east'],{junction:'fork'}),
    lane('west',[[-5,0,107],[-35,0,125]]),lane('east',[[5,0,107],[35,0,125]]));
  const hit=roadAt(index,{x:0,y:.7,z:0},0);
  assert.equal(approach(hit,3).fork,null);
  const result=approach(hit,25);
  assert.equal(result.fork,100);
  assert.deepEqual(result.lanes.map(l=>l.id),['start','next']);
});

test('a missing link, temporary gap repair or different deck cannot continue the trace',()=>{
  const index=roads(lane('start',[[0,0,-10],[0,0,10]],['gap','above','missing']),
    lane('gap',[[0,0,10],[0,0,20]],[],{temp:true}),lane('above',[[0,6,10],[0,6,30]]));
  const hit=roadAt(index,{x:0,y:.7,z:0},0);
  assert.deepEqual(approach(hit,15).lanes.map(l=>l.id),['start']);
});

test('stacked ramps report the relative deck even with identical map layers and names',()=>{
  const index=roads(...[0,6,12].map(y=>lane('deck'+y,[[0,y,-30],[0,y,30]],[],
    {name:'Expressway',level:1,oneway:true,index:1,count:3})));
  for (const [y,text] of [[.6,'Lower'],[6.6,'Middle'],[12.6,'Upper']]) {
    const hit=roadAt(index,{x:0,y,z:0},0);
    assert.equal(laneLabel(hit),text+' · Lane 2/3');
    assert.equal(laneLabel(roadAt(index,{x:0,y,z:0},Math.PI)),'Wrong way');
    assert.equal(laneLabel(roadAt(index,{x:5,y,z:0},0)),'');
  }
});

test('map pin titles follow the beacon deck instead of the closest road below',()=>{
  const index=roads(lane('lower',[[0,0,-30],[0,0,30]],[],{name:'Street'}),
    lane('upper',[[-30,6,1],[30,6,1]],[],{name:'Viaduct'}));
  assert.equal(pinName(index,{x:0,z:0},{y:6}),'Viaduct');
  assert.equal(pinName(index,{x:0,z:0},{y:0}),'Street');
  assert.equal(pinName(index,{x:0,z:0},{y:15}),'');
});

test('a missed exit recomputes from the new branch, with no stale turn after a tile leaves',()=>{
  const lanes=[lane('start',[[0,0,-40],[0,0,50]],['ramp','through']),
    lane('ramp',[[0,0,50],[5,1,58]],['east'],{turn:'s',junction:'a'}),
    lane('through',[[0,0,50],[0,0,58]],['south'],{turn:'s',junction:'a'}),
    lane('east',[[5,1,58],[40,6,72],[70,6,72]],['join']),
    lane('south',[[0,0,58],[0,0,105]],['return']),
    lane('return',[[0,0,105],[10,0,115]],['across'],{turn:'l',junction:'b'}),
    lane('across',[[10,0,115],[60,5,115],[70,6,72]],['join']),
    lane('join',[[70,6,72],[120,6,72]]),
    lane('under',[[70,0,72],[120,0,72]])];
  const index=roads(...lanes),mark={x:103,z:72,sure:true,want:6};
  const at=(z,m=mark)=>approach(roadAt(index,{x:0,y:.6,z},0),20,index,m);
  const first=at(0);
  assert.equal(nextTurn(first,'metric'),'Keep left · 50 m');
  assert.deepEqual(first.lanes.map(l=>l.id),['start','ramp','east','join']);
  assert.deepEqual([first.start,first.end],[40,33]);
  const missed=at(75);
  assert.deepEqual(missed.lanes.map(l=>l.id),['south','return','across','join']);
  assert.equal(nextTurn(missed,'imperial'),'Left · 100 ft');
  for (const change of [{hidden:true},{sure:false},{want:0},{distance:2200}]) {
    assert.equal(nextTurn(at(0,{...mark,...change}),'metric'),'Fork in 50 m');
  }
  index.refresh({lanes:lanes.filter(l=>l.id!=='across')});
  assert.equal(at(75).end,undefined);
  assert.equal(nextTurn(at(75),'metric'),'');
});

test('holdout forks preserve physical side under rotation and reversed insertion order',()=>{
  for (const yaw of [.17,1.71,3.38,5.93]) for (const side of [-1,1]) {
    const c=Math.cos(yaw),s=Math.sin(yaw),p=(x,z)=>[300+x*c+z*s,9,-250+z*c-x*s];
    const index=roads(lane('start',[p(0,-35),p(0,41)],side===1?['right','left']:['left','right']),
      lane('left',[p(0,41),p(21,72),p(42,103)]),lane('right',[p(0,41),p(-21,72),p(-42,103)]));
    const [x,,z]=p(side*42,103),hit=roadAt(index,{x:300,y:9.7,z:-250},yaw);
    assert.equal(approach(hit,14,index,{x,z}).cue.action,side===1?'Keep left':'Keep right');
  }
});

test('temporary shortcuts, wrong decks and U-turns do not produce a route through a cycle',()=>{
  const index=roads(lane('start',[[0,0,-10],[0,0,10]],['loop','repair','above','reverse']),
    lane('loop',[[0,0,10],[8,0,0],[0,0,-10]],['start']),
    ...[['repair',{temp:true}],['above',{}],['reverse',{turn:'u'}]].map(([id,extra])=>
      lane(id,[[0,id==='above'?6:0,10],[0,0,60]],['end'],extra)),
    lane('end',[[0,0,60],[0,0,105]]));
  const hit=roadAt(index,{x:0,y:.6,z:0},0);
  assert.equal(approach(hit,20,index,{x:0,z:98}).end,undefined);
});
