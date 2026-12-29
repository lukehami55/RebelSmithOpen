import test from 'node:test';
import assert from 'node:assert/strict';
import * as clip from './clip.js';
import {flares,walkStrip} from './foot-flares.js';

const line=(points,half=1.5)=>({points,half,whole:points});
const added=lines=>{const f=flares(lines);return f.length?clip.areaOf(clip.subtract(clip.union(...f),...lines.map(l=>clip.corridor(l.points,l.half,{cap:'round'})))):0;};

test('corners of walks that meet are poured round',()=>{
  const cross=[line([[-20,0],[0,0],[20,0]]),line([[0,-20],[0,0],[0,20]])],r=2.6;
  // Four corners, and the finger's breadth they are laid over by.
  assert.ok(added(cross)>4*r*r*(1-Math.PI/4) && added(cross)<4*r*r*(1-Math.PI/4)+1.3,`${added(cross)}`);
  // A path no picture or ground speaks for keeps its corners.
  assert.equal(added(cross.map(l=>({...l,whole:undefined}))),0);
});

test('the tip of a lawn between two ways that part slowly is hardly rounded',()=>{
  const fork=a=>added([line([[-20,0],[0,0],[30,0]],1.3),line([[0,0],[Math.cos(a)*30,Math.sin(a)*30]],1.3)]);
  assert.ok(fork(.7)>0 && fork(.7)<2.2,`${fork(.7)}`);
});

test('a broad walk ends straight on a narrow one, and round where it goes on or joins its equal',()=>{
  const broad=line([[0,0],[20,0]],3),narrow=line([[20,-20],[20,20]],.8),beyond=(l,all)=>clip.areaOf(clip.intersect(walkStrip(l,all),clip.polygonRegion([{outer:[[20.8,-5],[30,-5],[30,5],[20.8,5]]}])));
  assert.ok(beyond(broad,[broad,narrow])<.2);
  const equal=line([[20,0],[40,9]],2.7);assert.ok(beyond(broad,[broad,equal])>8);
  const part={...broad,whole:[[0,0],[20,0],[40,2]]};assert.ok(beyond(part,[part,narrow])>8);
});

test('a strip of lawn between two walks side by side stays lawn',()=>{
  assert.equal(added([line([[-40,0],[40,0]]),line([[-40,5.5],[40,5.5]])]),0);
});
