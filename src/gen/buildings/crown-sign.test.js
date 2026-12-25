import test from 'node:test';
import assert from 'node:assert/strict';
import {crownSign,crownSpan} from './crown-sign.js';
import {ringEdges} from './flat.js';
import {Sink} from './mesh.js';

const ring=[[0,0],[30,0],[30,20],[0,20]],edge=ringEdges(ring)[0],span=(role,y1,len=30)=>({e:{...edge,role,len},y0:0,y1,len});
test('the name goes to the front of the tall mass, never to a low wing, a sliver or the back',()=>{
  assert.equal(crownSpan([span('front',9),span('side',30,6),span('rear',30)],0),null);
  assert.equal(crownSpan([span('front',16),span('side',40)],0).y1,40);
  assert.equal(crownSpan([span('front',40),span('side',40)],0).e.role,'front');
});
test('only a building with a name of its own is lettered',()=>{
  const p=(name,kind='office')=>({id:'a',kind,seed:3,brand:'',b:{name}}),put=q=>{const s=new Sink();crownSign(s,q,[span('front',30)],0,[.5,.4,.35]);return s.output().meshes.length;};
  assert.ok(put(p('Mercy Tower'))>=2);
  assert.equal(put(p('')),0);
  assert.equal(put(p('Oak Court','apartment')),0);
});
