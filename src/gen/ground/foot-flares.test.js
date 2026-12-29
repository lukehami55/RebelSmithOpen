import test from 'node:test';
import assert from 'node:assert/strict';
import * as clip from './clip.js';
import {flares} from './foot-flares.js';

const line=(points,half=1.5)=>({points,half,whole:points});
const added=lines=>{const f=flares(lines);return f.length?clip.areaOf(clip.subtract(clip.union(...f),...lines.map(l=>clip.corridor(l.points,l.half,{cap:'round'})))):0;};

test('corners of walks that meet are poured round',()=>{
  const cross=[line([[-20,0],[0,0],[20,0]]),line([[0,-20],[0,0],[0,20]])],r=2.6;
  // Four corners, and the finger's breadth they are laid over by.
  assert.ok(added(cross)>4*r*r*(1-Math.PI/4) && added(cross)<4*r*r*(1-Math.PI/4)+1.3,`${added(cross)}`);
  // A path no picture or ground speaks for keeps its corners.
  assert.equal(added(cross.map(l=>({...l,whole:undefined}))),0);
});

test('a strip of lawn between two walks side by side stays lawn',()=>{
  assert.equal(added([line([[-40,0],[40,0]]),line([[-40,5.5],[40,5.5]])]),0);
});
