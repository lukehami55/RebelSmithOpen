import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from '../traffic/lanes.js';
import {approach,roadAt} from './guidance.js';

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
