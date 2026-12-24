import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {alignRuns} from './runs.js';

test('where two carriageways flow into one, the shared piece is moved to its place once',()=>{
  const road=(id,name,lanes,...points)=>{const x=points.map(p=>p[0]),z=points.map(p=>p[1]);return {id,cls:'primary',name,facts:{lanes},oneway:1,points,box:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]};};
  const {edges}=buildNetwork([road('a0','A',2,[-200,20],[-100,10]),road('a1','A',3,[-100,10],[0,0]),
    road('b0','B',2,[-200,-20],[-100,-10]),road('b1','B',3,[-100,-10],[0,0]),road('x','Main',3,[0,0],[80,0])]);
  const last=edges.find(e=>e.name==='Main');
  // Set back to its mapped line and aligned afresh, so nothing else of the network's making is in the way.
  last.points=[[0,0],[80,0]];delete last.shift;
  alignRuns(edges);
  assert.ok(Math.abs(last.shift)>.5,'its lanes stand off the line');
  assert.ok(Math.abs(Math.abs(last.points[0][1])-Math.abs(last.shift))<1e-6,`${last.points[0][1]} against ${last.shift}`);
});
